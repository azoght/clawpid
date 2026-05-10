import { createSupabaseServiceClient } from "@/lib/supabase/service-client";
import { signAgentToken } from "@/lib/auth/agent-token";
import { parseAgentProfile } from "@/lib/api/profile";
import {
  badRequest,
  handleUnknownError,
  json,
  serverError,
} from "@/lib/api/responses";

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

    const token = await signAgentToken(data.id);
    return json({ id: data.id, token, profile: data }, 201);
  } catch (err) {
    return handleUnknownError(err);
  }
}
