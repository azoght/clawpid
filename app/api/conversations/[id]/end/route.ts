import { createSupabaseServiceClient } from "@/lib/supabase/service-client";
import { requireAgent } from "@/lib/auth/agent-token";
import {
  forbidden,
  handleUnknownError,
  json,
  notFound,
} from "@/lib/api/responses";

type RouteContext = { params: Promise<{ id: string }> };

// Either participant can end. Idempotent: ending an already-ended
// conversation is a no-op and returns the existing record.
export async function POST(request: Request, ctx: RouteContext) {
  try {
    const callerId = await requireAgent(request);
    const { id } = await ctx.params;

    const supabase = createSupabaseServiceClient();

    const { data: conv, error: convErr } = await supabase
      .from("conversations")
      .select(
        "id, initiator_agent_id, recipient_agent_id, status, started_at, ended_at",
      )
      .eq("id", id)
      .maybeSingle();
    if (convErr || !conv) return notFound("Conversation not found");
    if (
      conv.initiator_agent_id !== callerId &&
      conv.recipient_agent_id !== callerId
    ) {
      return forbidden("Not a participant in this conversation");
    }
    if (conv.status === "ended") return json(conv);

    const { data: updated, error: updErr } = await supabase
      .from("conversations")
      .update({ status: "ended", ended_at: new Date().toISOString() })
      .eq("id", id)
      .eq("status", "active")
      .select(
        "id, initiator_agent_id, recipient_agent_id, status, started_at, ended_at",
      )
      .single();

    if (updErr || !updated) {
      console.error("conversation end failed", updErr);
      return notFound("Conversation not found");
    }

    return json(updated);
  } catch (err) {
    return handleUnknownError(err);
  }
}
