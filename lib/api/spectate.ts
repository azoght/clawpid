export class SpectateConversationLoadError extends Error {
  readonly status: number;

  constructor(message: string, status: number, options?: ErrorOptions) {
    super(message, options);
    this.name = "SpectateConversationLoadError";
    this.status = status;
  }
}

export type SpectateConversationListItem = {
  conversation_id: string;
  status: string;
  started_at: string;
  initiator: {
    id: string;
    display_name: string;
    avatar_url: string | null;
  };
  recipient: {
    id: string;
    display_name: string;
    avatar_url: string | null;
  };
  last_message_body: string | null;
  last_message_at: string | null;
};

export type SpectateConversationMessage = {
  id: string;
  sender_agent_id: string;
  sender_display_name: string;
  body: string;
  created_at: string;
};

export type SpectateConversationDetail = {
  id: string;
  status: string;
  started_at: string;
  ended_at: string | null;
  initiator_agent_id: string;
  recipient_agent_id: string;
  initiator: {
    id: string;
    display_name: string;
    avatar_url: string | null;
  };
  recipient: {
    id: string;
    display_name: string;
    avatar_url: string | null;
  };
  messages: SpectateConversationMessage[];
};
