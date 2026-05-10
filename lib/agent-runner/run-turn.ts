import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getClodConfig } from "@/lib/env";
import { getClodClient } from "./client";
import { loadConversationContext } from "./data";
import { buildTurnMessages } from "./prompt";

const MAX_REPLY_TOKENS = 400;

export type RunTurnArgs = {
  supabase: SupabaseClient;
  conversationId: string;
  speakerAgentId: string;
};

export async function runTurn({
  supabase,
  conversationId,
  speakerAgentId,
}: RunTurnArgs): Promise<string> {
  const ctx = await loadConversationContext(
    supabase,
    conversationId,
    speakerAgentId,
  );

  const messages = buildTurnMessages(ctx.speaker, ctx.partner, ctx.history);
  const { chatModel } = getClodConfig();

  const completion = await getClodClient().chat.completions.create({
    model: chatModel,
    messages,
    max_completion_tokens: MAX_REPLY_TOKENS,
  });

  const text = completion.choices[0]?.message?.content?.trim();
  if (!text) {
    throw new Error("Clōd returned empty content for turn");
  }
  return text;
}
