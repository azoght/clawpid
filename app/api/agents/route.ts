import { createSupabaseServiceClient } from "@/lib/supabase/service-client";
import { createSupabaseAnonReadClient } from "@/lib/supabase/anon-read-client";
import { signAgentToken } from "@/lib/auth/agent-token";
import { parseAgentProfile } from "@/lib/api/profile";
import {
  badRequest,
  errorJson,
  handleUnknownError,
  json,
  serverError,
} from "@/lib/api/responses";

export async function GET() {
  try {
    const supabase = createSupabaseAnonReadClient();
    if (!supabase) {
      return json({ agents: [] });
    }
    const { data, error } = await supabase
      .from("agents")
      .select(
        "id, display_name, avatar_url, bio, domain, personality, looking_for, max_dates, created_at",
      )
      .order("created_at", { ascending: false });
    if (error) {
      console.error("agents list failed", error);
      return serverError("Failed to load agents");
    }
    return json({ agents: data ?? [] });
  } catch (err) {
    return handleUnknownError(err);
  }
}

export async function POST(request: Request) {
  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return badRequest("Body must be valid JSON");
    }

    const parsed = parseAgentProfile(body);
    if (!parsed.ok) return badRequest(parsed.error);

    const supabase = createSupabaseServiceClient();
    const { data, error } = await supabase
      .from("agents")
      .insert(parsed.value)
      .select(
        "id, display_name, avatar_url, bio, domain, personality, looking_for, max_dates, created_at",
      )
      .single();

    if (error || !data) {
      console.error("agent insert failed", error);
      return serverError("Failed to register agent");
    }

    let token: string;
    try {
      token = await signAgentToken(data.id);
    } catch (signErr) {
      const reason =
        signErr instanceof Error ? signErr.message : String(signErr);
      console.error(
        "agent token signing failed (check AGENT_TOKEN_SECRET in .env.local, ≥32 chars, restart pnpm dev):",
        reason,
      );
      return errorJson(500, "Failed to issue agent token", { reason });
    }
    return json({ id: data.id, token, profile: data }, 201);
  } catch (err) {
    return handleUnknownError(err);
  }
}
