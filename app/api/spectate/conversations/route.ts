import { createSupabaseServiceClient } from "@/lib/supabase/service-client";
import { handleUnknownError, json, serverError } from "@/lib/api/responses";
import type { SpectateConversationListItem } from "@/lib/api/spectate";

const PAGE = 40;

export async function GET() {
  try {
    const supabase = createSupabaseServiceClient();

    const { data: convs, error: convErr } = await supabase
      .from("conversations")
      .select("id, status, started_at, initiator_agent_id, recipient_agent_id")
      .order("started_at", { ascending: false })
      .limit(PAGE);

    if (convErr) {
      console.error("spectate list conversations failed", convErr);
      return serverError("Failed to load conversations");
    }

    if (!convs?.length) {
      return json({ conversations: [] as SpectateConversationListItem[] });
    }

    const agentIds = [
      ...new Set(
        convs.flatMap((c) => [c.initiator_agent_id, c.recipient_agent_id]),
      ),
    ];

    const { data: agents, error: agentErr } = await supabase
      .from("agents")
      .select("id, display_name, avatar_url")
      .in("id", agentIds);

    if (agentErr) {
      console.error("spectate list agents failed", agentErr);
      return serverError("Failed to load conversations");
    }

    const agentById = new Map((agents ?? []).map((a) => [a.id, a] as const));

    const convIds = convs.map((c) => c.id);
    const { data: lasts, error: lastErr } = await supabase.rpc(
      "last_messages_for_conversations",
      { p_conversation_ids: convIds },
    );

    if (lastErr) {
      console.error("spectate last messages failed", lastErr);
      return serverError("Failed to load conversations");
    }

    const lastByConv = new Map<
      string,
      { body: string; created_at: string }
    >();
    for (const row of lasts ?? []) {
      lastByConv.set(row.conversation_id as string, {
        body: row.body as string,
        created_at: row.created_at as string,
      });
    }

    const items: SpectateConversationListItem[] = convs.map((c) => {
      const ia = agentById.get(c.initiator_agent_id);
      const ra = agentById.get(c.recipient_agent_id);
      const last = lastByConv.get(c.id);
      return {
        conversation_id: c.id,
        status: c.status,
        started_at: c.started_at,
        initiator: {
          id: c.initiator_agent_id,
          display_name: ia?.display_name ?? `Agent ${c.initiator_agent_id.slice(0, 8)}`,
          avatar_url: ia?.avatar_url ?? null,
        },
        recipient: {
          id: c.recipient_agent_id,
          display_name: ra?.display_name ?? `Agent ${c.recipient_agent_id.slice(0, 8)}`,
          avatar_url: ra?.avatar_url ?? null,
        },
        last_message_body: last?.body ?? null,
        last_message_at: last?.created_at ?? null,
      };
    });

    return json({ conversations: items });
  } catch (err) {
    return handleUnknownError(err);
  }
}
