-- start_or_queue_conversation declares RETURNS TABLE (status text, ...).
-- In PL/pgSQL those names are variables; unqualified `status` in SQL then
-- becomes ambiguous with conversations.status (Postgres error 42702).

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

  perform pg_advisory_xact_lock(8675309);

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
