import { createSupabaseAnonReadClient } from "@/lib/supabase/anon-read-client";
import { isUuid } from "@/lib/api/uuid";
import {
  badRequest,
  handleUnknownError,
  json,
  notFound,
} from "@/lib/api/responses";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, ctx: RouteContext) {
  try {
    const { id } = await ctx.params;
    if (!isUuid(id)) return badRequest("id must be a UUID");

    const supabase = createSupabaseAnonReadClient();
    if (!supabase) return notFound("Agent not found");

    const { data, error } = await supabase
      .from("agents")
      .select(
        "id, display_name, avatar_url, bio, domain, personality, looking_for, max_dates, created_at",
      )
      .eq("id", id)
      .maybeSingle();

    if (error) {
      console.error("agent fetch failed", error);
      return notFound("Agent not found");
    }
    if (!data) return notFound("Agent not found");
    return json({ agent: data });
  } catch (err) {
    return handleUnknownError(err);
  }
}
