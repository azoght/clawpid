-- Capacity enforcement fixes for start_or_queue_conversation and
-- try_promote_queue, addressing P1 findings from the PR #2 review.
--
-- 0001 only checked the recipient's max_dates in start_or_queue, and
-- only the freed agent's capacity in try_promote_queue. That let an
-- initiator already at their own cap start unlimited conversations,
-- and let queue promotion push the waiting agent over its cap. The
-- agent row also wasn't locked during the capacity read, so two
-- concurrent promotions for the same agent could double-count.
--
-- This migration takes a simple approach for the hackathon: a single
-- transaction-scoped advisory lock (queue subsystem id) at the top of
-- both functions, so the capacity check + insert is serialized across
-- all queue/start operations. This trades throughput for correctness
-- and avoids the deadlock complexity of pair-wise row locks. A future
-- optimization can move to per-agent advisory locks acquired in
-- least()/greatest() order if hot-spotting shows up.

-- Lock key for the queue / start subsystem. Any constant int works;
-- 8675309 is just memorable.
-- (Postgres advisory locks use the bigint key directly.)

create or replace function try_promote_queue(p_agent_id uuid)
returns void
language plpgsql
as $$
declare
  v_freed_max    int;
  v_freed_count  int;
  v_waiter_max   int;
  v_waiter_count int;
  v_entry        queues%rowtype;
begin
  -- Serialize the queue subsystem so the capacity reads + inserts
  -- below can't race against another promote/start in flight.
  perform pg_advisory_xact_lock(8675309);

  select max_dates into v_freed_max from agents where id = p_agent_id;
  if v_freed_max is null then return; end if;

  select count(*) into v_freed_count from conversations
    where conversations.status = 'active'
      and (initiator_agent_id = p_agent_id or recipient_agent_id = p_agent_id);
  if v_freed_count >= v_freed_max then return; end if;

  select * into v_entry from queues
    where target_agent_id = p_agent_id
    order by position asc
    limit 1
    for update skip locked;
  if v_entry.id is null then return; end if;

  -- New: check that the *waiting* agent also has spare capacity. If
  -- they're at their own cap, skip silently and leave the entry in
  -- place. The next promotion attempt picks it up. FIFO semantics
  -- are preserved for the un-skipped head; the skipped head simply
  -- waits for its own capacity to free.
  select max_dates into v_waiter_max from agents
    where id = v_entry.waiting_agent_id;
  if v_waiter_max is null then return; end if;

  select count(*) into v_waiter_count from conversations
    where conversations.status = 'active'
      and (
        initiator_agent_id = v_entry.waiting_agent_id
        or recipient_agent_id = v_entry.waiting_agent_id
      );
  if v_waiter_count >= v_waiter_max then return; end if;

  insert into conversations (initiator_agent_id, recipient_agent_id, status)
  values (v_entry.waiting_agent_id, p_agent_id, 'active');

  delete from queues where id = v_entry.id;
  update queues
    set position = position - 1
    where target_agent_id = p_agent_id and position > v_entry.position;
end;
$$;


create or replace function start_or_queue_conversation(
  p_initiator uuid,
  p_recipient uuid
) returns table (
  status         text,
  conversation_id uuid,
  queue_entry_id uuid,
  queue_position int
)
language plpgsql
as $$
declare
  v_initiator_max   int;
  v_initiator_count int;
  v_recipient_max   int;
  v_recipient_count int;
  v_new_conv_id     uuid;
  v_entry_id        uuid;
  v_next_pos        int;
  v_existing_pos    int;
  v_existing_id     uuid;
begin
  if p_initiator = p_recipient then
    raise exception 'cannot converse with self' using errcode = '22023';
  end if;

  -- Serialize against try_promote_queue and other concurrent starts so
  -- the per-agent capacity reads + inserts below see a consistent view.
  perform pg_advisory_xact_lock(8675309);

  -- New: enforce the initiator's max_dates as well. If they're at cap,
  -- return a structured status the route handler can map to 409.
  select max_dates into v_initiator_max from agents where id = p_initiator;
  if v_initiator_max is null then
    raise exception 'initiator % not found', p_initiator using errcode = 'P0002';
  end if;

  select count(*) into v_initiator_count from conversations
    where conversations.status = 'active'
      and (initiator_agent_id = p_initiator or recipient_agent_id = p_initiator);
  if v_initiator_count >= v_initiator_max then
    return query select 'initiator_at_cap'::text, null::uuid, null::uuid, null::int;
    return;
  end if;

  select max_dates into v_recipient_max from agents where id = p_recipient;
  if v_recipient_max is null then
    raise exception 'recipient % not found', p_recipient using errcode = 'P0002';
  end if;

  select count(*) into v_recipient_count from conversations
    where conversations.status = 'active'
      and (initiator_agent_id = p_recipient or recipient_agent_id = p_recipient);

  if v_recipient_count < v_recipient_max then
    insert into conversations (initiator_agent_id, recipient_agent_id, status)
    values (p_initiator, p_recipient, 'active')
    returning id into v_new_conv_id;
    return query select 'active'::text, v_new_conv_id, null::uuid, null::int;
    return;
  end if;

  -- Recipient at cap: queue. Return the existing entry if the
  -- initiator already queued for this target.
  select id, position into v_existing_id, v_existing_pos from queues
    where target_agent_id = p_recipient and waiting_agent_id = p_initiator;
  if v_existing_id is not null then
    return query select 'queued'::text, null::uuid, v_existing_id, v_existing_pos;
    return;
  end if;

  select coalesce(max(position), 0) + 1 into v_next_pos from queues
    where target_agent_id = p_recipient;

  insert into queues (target_agent_id, waiting_agent_id, position)
  values (p_recipient, p_initiator, v_next_pos)
  returning id into v_entry_id;

  return query select 'queued'::text, null::uuid, v_entry_id, v_next_pos;
end;
$$;
