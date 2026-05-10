import "server-only";

export type SupabaseServiceConfig = {
  url: string;
  serviceRoleKey: string;
};

export function requireSupabaseServiceConfig(): SupabaseServiceConfig {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !serviceRoleKey) {
    throw new Error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY",
    );
  }
  return { url, serviceRoleKey };
}
