import { createSupabaseServiceClient } from "@/lib/supabase/service-client";
import { requireAgent } from "@/lib/auth/agent-token";
import {
  errorJson,
  forbidden,
  handleUnknownError,
  json,
  notFound,
  serverError,
} from "@/lib/api/responses";

type RouteContext = { params: Promise<{ id: string }> };

const CONVERSATION_COLUMNS =
  "id, initiator_agent_id, recipient_agent_id, status, started_at, ended_at";

// Either participant can end. Idempotent: ending an already-ended
// conversation is a no-op and returns the existing record. If the
// conditional UPDATE matches zero rows, re-fetch and resolve based
// on the actual current state (it may have been ended by the other
// participant between the initial fetch and the UPDATE).
export async function POST(request: Request, ctx: RouteContext) {
  try {
    const callerId = await requireAgent(request);
    const { id } = await ctx.params;

    const supabase = createSupabaseServiceClient();

    const { data: conv, error: convErr } = await supabase
      .from("conversations")
      .select(CONVERSATION_COLUMNS)
      .eq("id", id)
      .maybeSingle();
    if (convErr) {
      console.error("conversation fetch failed", convErr);
      return serverError("Failed to load conversation");
    }
    if (!conv) return notFound("Conversation not found");
    if (
      conv.initiator_agent_id !== callerId &&
      conv.recipient_agent_id !== callerId
    ) {
      return forbidden("Not a participant in this conversation");
    }
    if (conv.status === "ended") return json(conv);
    if (conv.status !== "active") {
      return errorJson(
        409,
        `Cannot end conversation in '${conv.status}' state`,
      );
    }

    const { data: updated, error: updErr } = await supabase
      .from("conversations")
      .update({ status: "ended", ended_at: new Date().toISOString() })
      .eq("id", id)
      .eq("status", "active")
      .select(CONVERSATION_COLUMNS)
      .maybeSingle();
    if (updErr) {
      console.error("conversation end failed", updErr);
      return serverError("Failed to end conversation");
    }
    if (updated) return json(updated);

    // Zero rows matched: status changed under us. Re-fetch and decide.
    const { data: refreshed, error: refetchErr } = await supabase
      .from("conversations")
      .select(CONVERSATION_COLUMNS)
      .eq("id", id)
      .maybeSingle();
    if (refetchErr) {
      console.error("conversation re-fetch failed", refetchErr);
      return serverError("Failed to load conversation");
    }
    if (!refreshed) return notFound("Conversation not found");
    if (refreshed.status === "ended") return json(refreshed);
    return errorJson(
      409,
      `Cannot end conversation in '${refreshed.status}' state`,
    );
  } catch (err) {
    return handleUnknownError(err);
  }
}
