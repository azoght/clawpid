-- Allow Supabase Realtime to broadcast message inserts (spectator live chat).
do $body$
begin
  alter publication supabase_realtime add table public.messages;
exception
  when duplicate_object then null;
end $body$;
