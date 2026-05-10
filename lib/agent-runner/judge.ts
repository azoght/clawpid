import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getClodConfig } from "@/lib/env";
import { getClodClient } from "./client";
import { loadConversationContext } from "./data";
import { buildJudgeMessages } from "./prompt";

export type Ranking = { score: number; rationale: string | null };

export type JudgeArgs = {
  supabase: SupabaseClient;
  conversationId: string;
  judgeAgentId: string;
};

const JSON_OBJECT_RE = /\{[\s\S]*\}/;

export function parseJudgement(text: string): Ranking | null {
  const match = text.match(JSON_OBJECT_RE);
  if (!match) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(match[0]);
  } catch {
    return null;
  }
  if (typeof parsed !== "object" || parsed === null) return null;
  const obj = parsed as Record<string, unknown>;
  const score = obj.score;
  if (
    typeof score !== "number" ||
    !Number.isInteger(score) ||
    score < 1 ||
    score > 10
  ) {
    return null;
  }
  let rationale: string | null = null;
  if (typeof obj.rationale === "string") {
    const trimmed = obj.rationale.trim();
    rationale = trimmed.length === 0 ? null : trimmed.slice(0, 500);
  }
  return { score, rationale };
}

export async function judgeConversation({
  supabase,
  conversationId,
  judgeAgentId,
}: JudgeArgs): Promise<Ranking> {
  const ctx = await loadConversationContext(
    supabase,
    conversationId,
    judgeAgentId,
  );
  const messages = buildJudgeMessages(ctx.speaker, ctx.partner, ctx.history);
  const { judgeModel } = getClodConfig();
  const client = getClodClient();

  for (let attempt = 0; attempt < 2; attempt++) {
    const completion = await client.chat.completions.create({
      model: judgeModel,
      messages,
      max_completion_tokens: 200,
      temperature: 0.2,
    });
    const text = completion.choices[0]?.message?.content ?? "";
    const parsed = parseJudgement(text);
    if (parsed) return parsed;
  }

  throw new Error("Judge returned unparseable output twice");
}
