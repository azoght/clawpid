import "server-only";
import { createClient } from "@supabase/supabase-js";
import { requireSupabaseServiceConfig } from "@/lib/env";

export function createSupabaseServiceClient() {
  const { url, serviceRoleKey } = requireSupabaseServiceConfig();
  return createClient(url, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
