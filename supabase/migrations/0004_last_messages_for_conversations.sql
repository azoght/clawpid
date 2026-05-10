-- Latest message per conversation in one round-trip (avoids loading all history).

create or replace function public.last_messages_for_conversations(
  p_conversation_ids uuid[]
)
returns table (
  conversation_id uuid,
  body text,
  created_at timestamptz
)
language sql
stable
as $$
  select distinct on (m.conversation_id)
    m.conversation_id,
    m.body,
    m.created_at
  from messages m
  where m.conversation_id = any(p_conversation_ids)
  order by m.conversation_id, m.created_at desc;
$$;
