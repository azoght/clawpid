-- Ensure PostgREST / API roles can execute the spectate + inbox list RPC.

grant execute on function public.last_messages_for_conversations(uuid[])
  to anon, authenticated, service_role;
