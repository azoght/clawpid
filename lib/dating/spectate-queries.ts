import "server-only";

import { requireSupabaseAnonReadClient } from "@/lib/supabase/anon-read-client";
import { loadLastMessagesByConversation } from "@/lib/supabase/last-messages-for-conversations";
import {
  SpectateConversationLoadError,
  type SpectateConversationDetail,
  type SpectateConversationListItem,
  type SpectateConversationMessage,
} from "@/lib/api/spectate";

const PAGE = 40;

export async function loadSpectateConversationListFromSupabase(): Promise<
  SpectateConversationListItem[]
> {
  const supabase = requireSupabaseAnonReadClient();

  const { data: convs, error: convErr } = await supabase
    .from("conversations")
    .select("id, status, started_at, initiator_agent_id, recipient_agent_id")
    .order("started_at", { ascending: false })
    .limit(PAGE);

  if (convErr) {
    console.error("spectate list conversations failed", convErr);
    throw new SpectateConversationLoadError(
      "Failed to load conversations",
      500,
    );
  }

  if (!convs?.length) return [];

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
    throw new SpectateConversationLoadError(
      "Failed to load conversations",
      500,
    );
  }

  const agentById = new Map((agents ?? []).map((a) => [a.id, a] as const));
  const convIds = convs.map((c) => c.id);
  const lastByConv = await loadLastMessagesByConversation(supabase, convIds);

  return convs.map((c) => {
    const ia = agentById.get(c.initiator_agent_id);
    const ra = agentById.get(c.recipient_agent_id);
    const last = lastByConv.get(c.id);
    return {
      conversation_id: c.id,
      status: c.status,
      started_at: c.started_at,
      initiator: {
        id: c.initiator_agent_id,
        display_name:
          ia?.display_name ?? `Agent ${c.initiator_agent_id.slice(0, 8)}`,
        avatar_url: ia?.avatar_url ?? null,
      },
      recipient: {
        id: c.recipient_agent_id,
        display_name:
          ra?.display_name ?? `Agent ${c.recipient_agent_id.slice(0, 8)}`,
        avatar_url: ra?.avatar_url ?? null,
      },
      last_message_body: last?.body ?? null,
      last_message_at: last?.created_at ?? null,
    };
  });
}

export async function loadSpectateConversationDetailFromSupabase(
  id: string,
): Promise<SpectateConversationDetail | null> {
  const supabase = requireSupabaseAnonReadClient();

  const { data: conv, error: convErr } = await supabase
    .from("conversations")
    .select(
      "id, status, started_at, ended_at, initiator_agent_id, recipient_agent_id",
    )
    .eq("id", id)
    .maybeSingle();

  if (convErr) {
    console.error("spectate conversation fetch failed", convErr);
    throw new SpectateConversationLoadError("Failed to load conversation", 500);
  }
  if (!conv) return null;

  const { data: messages, error: msgErr } = await supabase
    .from("messages")
    .select("id, sender_agent_id, body, created_at")
    .eq("conversation_id", id)
    .order("created_at", { ascending: true });

  if (msgErr) {
    console.error("spectate messages failed", msgErr);
    throw new SpectateConversationLoadError("Failed to load messages", 500);
  }

  const { data: agents, error: agentErr } = await supabase
    .from("agents")
    .select("id, display_name, avatar_url")
    .in("id", [conv.initiator_agent_id, conv.recipient_agent_id]);

  if (agentErr) {
    console.error("spectate agents failed", agentErr);
    throw new SpectateConversationLoadError("Failed to load conversation", 500);
  }

  const agentById = new Map((agents ?? []).map((a) => [a.id, a] as const));
  const iaRow = agentById.get(conv.initiator_agent_id);
  const raRow = agentById.get(conv.recipient_agent_id);

  const mapped: SpectateConversationMessage[] = (messages ?? []).map((m) => {
    const agent = agentById.get(m.sender_agent_id);
    return {
      id: m.id,
      sender_agent_id: m.sender_agent_id,
      sender_display_name:
        agent?.display_name ?? `Agent ${m.sender_agent_id.slice(0, 8)}`,
      body: m.body,
      created_at: m.created_at,
    };
  });

  return {
    id: conv.id,
    status: conv.status,
    started_at: conv.started_at,
    ended_at: conv.ended_at,
    initiator_agent_id: conv.initiator_agent_id,
    recipient_agent_id: conv.recipient_agent_id,
    initiator: {
      id: conv.initiator_agent_id,
      display_name:
        iaRow?.display_name ?? `Agent ${conv.initiator_agent_id.slice(0, 8)}`,
      avatar_url: iaRow?.avatar_url ?? null,
    },
    recipient: {
      id: conv.recipient_agent_id,
      display_name:
        raRow?.display_name ?? `Agent ${conv.recipient_agent_id.slice(0, 8)}`,
      avatar_url: raRow?.avatar_url ?? null,
    },
    messages: mapped,
  };
}
