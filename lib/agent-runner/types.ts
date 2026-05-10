export type AgentProfile = {
  id: string;
  display_name: string;
  bio: string | null;
  domain: string;
  personality: unknown;
  looking_for: unknown;
};

export type ConversationMessage = {
  sender_agent_id: string;
  body: string;
};
