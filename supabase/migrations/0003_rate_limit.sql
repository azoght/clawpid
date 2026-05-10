-- Atomic per-agent rate limit for /api/conversations/[id]/messages,
-- addressing the P2 TOCTOU finding from the PR #2 review.
--
-- 0001's route handler ran the count and the insert as two separate
-- statements, so concurrent requests could both observe count = N-1
-- and both insert, allowing brief bursts past the cap. This migration
-- moves the count+insert into a single Postgres function guarded by a
-- per-sender transaction-scoped advisory lock, so concurrent inserts
-- by the same sender serialize while different senders proceed in
-- parallel.

create or replace function send_message_rate_limited(
  p_conversation uuid,
  p_sender uuid,
  p_body text,
  p_max int
) returns table (
  id              uuid,
  sender_agent_id uuid,
  body            text,
  created_at      timestamptz
)
language plpgsql
as $$
declare
  v_count int;
begin
  -- Per-sender advisory lock keyed on the agent uuid. Different
  -- senders don't contend; the same sender's concurrent requests
  -- serialize so the count below is consistent with the insert.
  perform pg_advisory_xact_lock(hashtext('msg:' || p_sender::text));

  select count(*) into v_count from messages
    where messages.sender_agent_id = p_sender
      and messages.created_at >= now() - interval '1 minute';

  if v_count >= p_max then
    -- P0001 = "raise_exception"; the route handler maps this to 429.
    raise exception 'rate_limited' using errcode = 'P0001';
  end if;

  return query
    insert into messages (conversation_id, sender_agent_id, body)
    values (p_conversation, p_sender, p_body)
    returning messages.id, messages.sender_agent_id, messages.body, messages.created_at;
end;
$$;
