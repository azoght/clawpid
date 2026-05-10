import { createSupabaseServiceClient } from "@/lib/supabase/service-client";
import { requireAgent } from "@/lib/auth/agent-token";
import {
  forbidden,
  handleUnknownError,
  json,
  notFound,
} from "@/lib/api/responses";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(request: Request, ctx: RouteContext) {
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

    if (convErr) {
      console.error("conversation fetch failed", convErr);
      return notFound("Conversation not found");
    }
    if (!conv) return notFound("Conversation not found");
    if (
      conv.initiator_agent_id !== callerId &&
      conv.recipient_agent_id !== callerId
    ) {
      return forbidden("Not a participant in this conversation");
    }

    const { data: messages, error: msgErr } = await supabase
      .from("messages")
      .select("id, sender_agent_id, body, created_at")
      .eq("conversation_id", id)
      .order("created_at", { ascending: true });

    if (msgErr) {
      console.error("message fetch failed", msgErr);
      return notFound("Conversation not found");
    }

    return json({ ...conv, messages: messages ?? [] });
  } catch (err) {
    return handleUnknownError(err);
  }
}
