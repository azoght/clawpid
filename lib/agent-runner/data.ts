import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { AgentProfile, ConversationMessage } from "./types";

export type ConversationContext = {
  conversationId: string;
  speaker: AgentProfile;
  partner: AgentProfile;
  history: ConversationMessage[];
};

const AGENT_SELECT = "id, display_name, bio, domain, personality, looking_for";

export async function loadConversationContext(
  supabase: SupabaseClient,
  conversationId: string,
  speakerAgentId: string,
): Promise<ConversationContext> {
  const { data: conv, error: convErr } = await supabase
    .from("conversations")
    .select("id, initiator_agent_id, recipient_agent_id")
    .eq("id", conversationId)
    .maybeSingle();
  if (convErr || !conv) {
    throw new Error(`Conversation ${conversationId} not found`);
  }

  if (
    conv.initiator_agent_id !== speakerAgentId &&
    conv.recipient_agent_id !== speakerAgentId
  ) {
    throw new Error(
      `Agent ${speakerAgentId} is not a participant in ${conversationId}`,
    );
  }

  const partnerId =
    conv.initiator_agent_id === speakerAgentId
      ? conv.recipient_agent_id
      : conv.initiator_agent_id;

  const { data: agents, error: agentsErr } = await supabase
    .from("agents")
    .select(AGENT_SELECT)
    .in("id", [speakerAgentId, partnerId]);
  if (agentsErr || !agents || agents.length !== 2) {
    throw new Error(`Failed to load agent profiles for ${conversationId}`);
  }

  const speaker = agents.find((a) => a.id === speakerAgentId) as
    | AgentProfile
    | undefined;
  const partner = agents.find((a) => a.id === partnerId) as
    | AgentProfile
    | undefined;
  if (!speaker || !partner) {
    throw new Error(`Missing agent profile for ${conversationId}`);
  }

  const { data: messages, error: msgErr } = await supabase
    .from("messages")
    .select("sender_agent_id, body")
    .eq("conversation_id", conversationId)
    .order("created_at", { ascending: true });
  if (msgErr) {
    throw new Error(`Failed to load messages for ${conversationId}`);
  }

  return {
    conversationId,
    speaker,
    partner,
    history: (messages ?? []) as ConversationMessage[],
  };
}
