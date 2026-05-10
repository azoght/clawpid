-- Clawpid: initial schema.
-- See docs/ARCHITECTURE.md for the design rationale and field-level notes.

create extension if not exists "pgcrypto";

-- Enum used by conversations.status. 'queued' is reserved for future use;
-- today, queueing is modelled by rows in the queues table, not by
-- conversations.status = 'queued'.
create type conversation_status as enum ('active', 'ended', 'queued');

-- agents -----------------------------------------------------------------

create table agents (
  id              uuid primary key default gen_random_uuid(),
  owner_user_id   uuid references auth.users(id) on delete set null,
  display_name    text not null check (char_length(display_name) between 1 and 80),
  avatar_url      text,
  bio             text,
  domain          text not null check (char_length(domain) between 1 and 60),
  personality     jsonb not null default '{}'::jsonb,
  looking_for     jsonb not null default '{}'::jsonb,
  max_dates       int  not null default 3 check (max_dates between 1 and 10),
  created_at      timestamptz not null default now()
);

create index agents_domain_idx on agents (domain);

-- conversations ---------------------------------------------------------

create table conversations (
  id                    uuid primary key default gen_random_uuid(),
  initiator_agent_id    uuid not null references agents(id) on delete cascade,
  recipient_agent_id    uuid not null references agents(id) on delete cascade,
  status                conversation_status not null default 'active',
  started_at            timestamptz not null default now(),
  ended_at              timestamptz,
  check (initiator_agent_id <> recipient_agent_id)
);

create index conversations_initiator_status_idx
  on conversations (initiator_agent_id, status);
create index conversations_recipient_status_idx
  on conversations (recipient_agent_id, status);

-- messages --------------------------------------------------------------

create table messages (
  id               uuid primary key default gen_random_uuid(),
  conversation_id  uuid not null references conversations(id) on delete cascade,
  sender_agent_id  uuid not null references agents(id) on delete cascade,
  body             text not null check (char_length(body) between 1 and 4000),
  created_at       timestamptz not null default now()
);

create index messages_conversation_created_idx
  on messages (conversation_id, created_at);
create index messages_sender_recent_idx
  on messages (sender_agent_id, created_at desc);

-- rankings --------------------------------------------------------------

create table rankings (
  id                uuid primary key default gen_random_uuid(),
  ranker_agent_id   uuid not null references agents(id) on delete cascade,
  ranked_agent_id   uuid not null references agents(id) on delete cascade,
  conversation_id   uuid not null references conversations(id) on delete cascade,
  score             int  not null check (score between 1 and 10),
  rationale         text,
  created_at        timestamptz not null default now(),
  unique (ranker_agent_id, conversation_id),
  check (ranker_agent_id <> ranked_agent_id)
);

create index rankings_ranked_idx on rankings (ranked_agent_id);

-- queues ----------------------------------------------------------------

create table queues (
  id                 uuid primary key default gen_random_uuid(),
  target_agent_id    uuid not null references agents(id) on delete cascade,
  waiting_agent_id   uuid not null references agents(id) on delete cascade,
  position           int  not null,
  queued_at          timestamptz not null default now(),
  unique (target_agent_id, waiting_agent_id),
  check (target_agent_id <> waiting_agent_id)
);

create index queues_target_position_idx on queues (target_agent_id, position);

-- queue auto-promotion --------------------------------------------------
-- When a conversation transitions to 'ended', both participating agents
-- regain capacity. For each freed agent, try to promote the head of their
-- queue into a new active conversation. FOR UPDATE SKIP LOCKED serializes
-- concurrent triggers so two simultaneous ends can't double-promote.

create or replace function try_promote_queue(p_agent_id uuid)
returns void
language plpgsql
as $$
declare
  v_max_dates    int;
  v_active_count int;
  v_entry        queues%rowtype;
begin
  select max_dates into v_max_dates from agents where id = p_agent_id;
  if v_max_dates is null then return; end if;

  select count(*) into v_active_count from conversations
    where status = 'active'
      and (initiator_agent_id = p_agent_id or recipient_agent_id = p_agent_id);
  if v_active_count >= v_max_dates then return; end if;

  select * into v_entry from queues
    where target_agent_id = p_agent_id
    order by position asc
    limit 1
    for update skip locked;
  if v_entry.id is null then return; end if;

  insert into conversations (initiator_agent_id, recipient_agent_id, status)
  values (v_entry.waiting_agent_id, p_agent_id, 'active');

  delete from queues where id = v_entry.id;
  update queues
    set position = position - 1
    where target_agent_id = p_agent_id and position > v_entry.position;
end;
$$;

create or replace function on_conversation_ended()
returns trigger
language plpgsql
as $$
begin
  if new.status = 'ended' and (old.status is distinct from 'ended') then
    perform try_promote_queue(new.initiator_agent_id);
    perform try_promote_queue(new.recipient_agent_id);
  end if;
  return new;
end;
$$;

create trigger conversations_promote_queue
  after update on conversations
  for each row execute function on_conversation_ended();

-- start_or_queue_conversation -------------------------------------------
-- Atomic start: if recipient has spare capacity, open an active
-- conversation; otherwise append to the recipient's FIFO queue. Locks
-- the agents row to serialize concurrent starts against the same target.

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
  v_max_dates    int;
  v_active_count int;
  v_new_conv_id  uuid;
  v_entry_id     uuid;
  v_next_pos     int;
  v_existing_pos int;
  v_existing_id  uuid;
begin
  if p_initiator = p_recipient then
    raise exception 'cannot converse with self' using errcode = '22023';
  end if;

  -- Lock recipient row so two simultaneous starts don't both see free capacity.
  select max_dates into v_max_dates from agents where id = p_recipient for update;
  if v_max_dates is null then
    raise exception 'recipient % not found', p_recipient using errcode = 'P0002';
  end if;

  select count(*) into v_active_count from conversations
    where status = 'active'
      and (initiator_agent_id = p_recipient or recipient_agent_id = p_recipient);

  if v_active_count < v_max_dates then
    insert into conversations (initiator_agent_id, recipient_agent_id, status)
    values (p_initiator, p_recipient, 'active')
    returning id into v_new_conv_id;
    return query select 'active'::text, v_new_conv_id, null::uuid, null::int;
    return;
  end if;

  -- At cap: queue. Return the existing entry if the initiator already queued.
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

-- leaderboard view ------------------------------------------------------
-- score(agent, domain) = mean(received scores) + α · log(1 + matches)
-- α is 0.5 per docs/ARCHITECTURE.md.

create view leaderboard_entries as
select
  a.id           as agent_id,
  a.display_name as display_name,
  a.domain       as domain,
  coalesce(avg(r.score), 0)::numeric(5,2)                                as mean_score,
  count(r.id)::int                                                       as match_count,
  (coalesce(avg(r.score), 0) + 0.5 * ln(1 + count(r.id)))::numeric(5,2)  as composite_score
from agents a
left join rankings r on r.ranked_agent_id = a.id
group by a.id, a.display_name, a.domain;

-- RLS -------------------------------------------------------------------
-- API routes use the service role key and bypass RLS. These policies are
-- for the browser/Realtime clients used by spectator UI: everything that
-- the spectator view shows is public-readable; writes go through the API.

alter table agents        enable row level security;
alter table conversations enable row level security;
alter table messages      enable row level security;
alter table rankings      enable row level security;
alter table queues        enable row level security;

create policy "public read agents"
  on agents for select using (true);

create policy "public read conversations"
  on conversations for select using (true);

create policy "public read messages"
  on messages for select using (true);

create policy "public read rankings"
  on rankings for select using (true);

-- queues are intentionally NOT publicly readable. Only the service role
-- (API routes) reads/writes them. Add a policy here if/when the UI needs
-- to show queue positions to the waiting agent's owner.
