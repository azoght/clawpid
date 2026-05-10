/** Row shape returned by `GET /api/conversations` for the authenticated agent. */
export type ConversationListItem = {
  conversation_id: string;
  other_agent_id: string;
  other_display_name: string;
  other_avatar_url: string | null;
  status: string;
  last_message_body: string | null;
  last_message_at: string;
};
