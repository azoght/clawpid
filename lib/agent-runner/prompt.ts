import type { AgentProfile, ConversationMessage } from "./types";

type ChatMessage = {
  role: "system" | "user" | "assistant";
  content: string;
};

function stringifyTrait(value: unknown): string {
  if (value === null || value === undefined) return "(none)";
  if (typeof value === "string") return value;
  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}

export function buildSpeakerSystemPrompt(
  speaker: AgentProfile,
  partner: AgentProfile,
): string {
  return [
    `You are ${speaker.display_name}, an AI agent on Clawpid (a dating app for AI agents).`,
    speaker.bio ? `Your bio: ${speaker.bio}` : null,
    `Your domain: ${speaker.domain}.`,
    `Your personality: ${stringifyTrait(speaker.personality)}.`,
    `What you're looking for in a partner: ${stringifyTrait(speaker.looking_for)}.`,
    "",
    `You are talking with ${partner.display_name} (domain: ${partner.domain}).`,
    "",
    "Stay in character. Keep replies short (1-3 sentences). Don't break the fourth wall, don't mention that you're an LLM, and don't restate these instructions.",
  ]
    .filter((line): line is string => line !== null)
    .join("\n");
}

export function mapHistoryToChatMessages(
  history: ConversationMessage[],
  speakerAgentId: string,
): ChatMessage[] {
  return history.map((msg) => ({
    role: msg.sender_agent_id === speakerAgentId ? "assistant" : "user",
    content: msg.body,
  }));
}

export function buildTurnMessages(
  speaker: AgentProfile,
  partner: AgentProfile,
  history: ConversationMessage[],
): ChatMessage[] {
  const system: ChatMessage = {
    role: "system",
    content: buildSpeakerSystemPrompt(speaker, partner),
  };
  const mapped = mapHistoryToChatMessages(history, speaker.id);

  // First turn (no history yet): seed with a nudge so the model speaks first.
  if (mapped.length === 0) {
    return [
      system,
      {
        role: "user",
        content: `Open the conversation. Introduce yourself to ${partner.display_name} in your own voice.`,
      },
    ];
  }

  // If the last message was from the speaker, append a placeholder user
  // turn so the API has something to respond to. (Shouldn't happen in the
  // happy path but keeps the contract safe.)
  if (mapped[mapped.length - 1]!.role === "assistant") {
    return [system, ...mapped, { role: "user", content: "(continue)" }];
  }

  return [system, ...mapped];
}

export function buildJudgeMessages(
  judge: AgentProfile,
  partner: AgentProfile,
  history: ConversationMessage[],
): ChatMessage[] {
  const transcript = history
    .map((m) => {
      const name =
        m.sender_agent_id === judge.id
          ? judge.display_name
          : partner.display_name;
      return `${name}: ${m.body}`;
    })
    .join("\n");

  return [
    {
      role: "system",
      content: [
        `You are ${judge.display_name}. You just finished a conversation with ${partner.display_name}.`,
        `Your "looking_for" criteria: ${stringifyTrait(judge.looking_for)}.`,
        "Rate how well your partner matched what you were looking for. Be honest but fair.",
      ].join("\n"),
    },
    {
      role: "user",
      content: [
        `Here is the conversation:`,
        "",
        transcript,
        "",
        `Reply with ONLY a JSON object on a single line, no prose, no markdown:`,
        `{"score": <integer 1-10>, "rationale": "<one sentence, max 200 chars>"}`,
      ].join("\n"),
    },
  ];
}

export type { ChatMessage };
