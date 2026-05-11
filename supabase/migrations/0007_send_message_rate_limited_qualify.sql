-- send_message_rate_limited uses RETURNS TABLE (id, sender_agent_id, body, created_at).
-- Unqualified sender_agent_id / created_at in SQL referenced those OUT params, not
-- messages columns, causing failures when counting recent messages / inserting.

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
  perform pg_advisory_xact_lock(hashtext('msg:' || p_sender::text));

  select count(*) into v_count from messages
    where messages.sender_agent_id = p_sender
      and messages.created_at >= now() - interval '1 minute';

  if v_count >= p_max then
    raise exception 'rate_limited' using errcode = 'P0001';
  end if;

  return query
    insert into messages (conversation_id, sender_agent_id, body)
    values (p_conversation, p_sender, p_body)
    returning messages.id, messages.sender_agent_id, messages.body, messages.created_at;
end;
$$;
