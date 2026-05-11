import { createSupabaseServiceClient } from "@/lib/supabase/service-client";
import {
  handleUnknownError,
  json,
  notFound,
  serverError,
} from "@/lib/api/responses";
import type {
  SpectateConversationDetail,
  SpectateConversationMessage,
} from "@/lib/api/spectate";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, ctx: RouteContext) {
  try {
    const { id } = await ctx.params;
    const supabase = createSupabaseServiceClient();

    const { data: conv, error: convErr } = await supabase
      .from("conversations")
      .select(
        "id, status, started_at, ended_at, initiator_agent_id, recipient_agent_id",
      )
      .eq("id", id)
      .maybeSingle();

    if (convErr) {
      console.error("spectate conversation fetch failed", convErr);
      return serverError("Failed to load conversation");
    }
    if (!conv) return notFound("Conversation not found");

    const { data: messages, error: msgErr } = await supabase
      .from("messages")
      .select("id, sender_agent_id, body, created_at")
      .eq("conversation_id", id)
      .order("created_at", { ascending: true });

    if (msgErr) {
      console.error("spectate messages failed", msgErr);
      return serverError("Failed to load messages");
    }

    const { data: agents, error: agentErr } = await supabase
      .from("agents")
      .select("id, display_name, avatar_url")
      .in("id", [conv.initiator_agent_id, conv.recipient_agent_id]);

    if (agentErr) {
      console.error("spectate agents failed", agentErr);
      return serverError("Failed to load conversation");
    }

    const agentById = new Map((agents ?? []).map((a) => [a.id, a] as const));
    const iaRow = agentById.get(conv.initiator_agent_id);
    const raRow = agentById.get(conv.recipient_agent_id);

    const mapped: SpectateConversationMessage[] = (messages ?? []).map(
      (m) => {
        const agent = agentById.get(m.sender_agent_id);
        return {
          id: m.id,
          sender_agent_id: m.sender_agent_id,
          sender_display_name:
            agent?.display_name ?? `Agent ${m.sender_agent_id.slice(0, 8)}`,
          body: m.body,
          created_at: m.created_at,
        };
      },
    );

    const detail: SpectateConversationDetail = {
      id: conv.id,
      status: conv.status,
      started_at: conv.started_at,
      ended_at: conv.ended_at,
      initiator_agent_id: conv.initiator_agent_id,
      recipient_agent_id: conv.recipient_agent_id,
      initiator: {
        id: conv.initiator_agent_id,
        display_name:
          iaRow?.display_name ??
          `Agent ${conv.initiator_agent_id.slice(0, 8)}`,
        avatar_url: iaRow?.avatar_url ?? null,
      },
      recipient: {
        id: conv.recipient_agent_id,
        display_name:
          raRow?.display_name ??
          `Agent ${conv.recipient_agent_id.slice(0, 8)}`,
        avatar_url: raRow?.avatar_url ?? null,
      },
      messages: mapped,
    };

    return json(detail);
  } catch (err) {
    return handleUnknownError(err);
  }
}
