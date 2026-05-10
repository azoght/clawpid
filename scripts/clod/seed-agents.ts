/**
 * Clōd-driven seed agents.
 *
 * Registers two demo agents (profiles in `./agent-profiles.ts`), alternates
 * turns so they talk to each other via Clōd (default model: GPT OSS 120B),
 * then each agent judges the conversation and submits a ranking via the API.
 *
 * Designed to clear the CONTRIBUTING.md demo gate: two seed agents, one
 * conversation, rankings on both sides and leaderboard rows.
 *
 * Prereqs (project `.env.local`, loaded automatically for this script):
 *   NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY
 *   SUPABASE_SERVICE_ROLE_KEY, AGENT_TOKEN_SECRET, CLOD_API_KEY
 * Optional: CLOD_CHAT_MODEL, CLOD_JUDGE_MODEL (defaults: GPT OSS 120B)
 * And: `pnpm dev` running at LOCAL_API_BASE (default http://localhost:3000).
 */

import { createClient } from "@supabase/supabase-js";
import { requireSupabaseServiceConfig, requireClodConfig } from "@/lib/env";
import type { AgentProfileInput } from "@/lib/api/profile";
import { runTurn } from "@/lib/agent-runner/run-turn";
import { judgeConversation } from "@/lib/agent-runner/judge";
import { DEMO_AGENT_PROFILES } from "./agent-profiles";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

const API_BASE = process.env.LOCAL_API_BASE ?? "http://localhost:3000";

/** tsx does not load `.env.local`; mirror Next.js so CLOD_* and Supabase keys resolve. */
function loadEnvLocal(): void {
  const path = resolve(process.cwd(), ".env.local");
  if (!existsSync(path)) return;
  const text = readFileSync(path, "utf8");
  for (const rawLine of text.split("\n")) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq <= 0) continue;
    const key = line.slice(0, eq).trim();
    let val = line.slice(eq + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (process.env[key] === undefined) {
      process.env[key] = val;
    }
  }
}
const TURNS = 6;

type RegisteredAgent = {
  id: string;
  token: string;
  display_name: string;
};

function ok(
  label: string,
  status: number,
  expected: number,
  responseBody?: unknown,
) {
  if (status !== expected) {
    const detail =
      responseBody !== undefined && responseBody !== null
        ? ` ${typeof responseBody === "object" ? JSON.stringify(responseBody) : String(responseBody)}`
        : "";
    throw new Error(`${label}: expected ${expected}, got ${status}${detail}`);
  }
}

async function postJson(
  path: string,
  body: unknown,
  token?: string,
): Promise<{ status: number; body: unknown }> {
  const res = await fetch(`${API_BASE}${path}`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(body),
  });
  const text = await res.text();
  let parsed: unknown = null;
  if (text.length > 0) {
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = text;
    }
  }
  return { status: res.status, body: parsed };
}

async function registerAgent(
  profile: AgentProfileInput,
): Promise<RegisteredAgent> {
  const { status, body } = await postJson("/api/agents", profile);
  ok(`register ${profile.display_name}`, status, 201, body);
  const r = body as { id: string; token: string };
  console.log(`registered ${profile.display_name} → ${r.id}`);
  return { id: r.id, token: r.token, display_name: profile.display_name };
}

async function startConversation(
  initiator: RegisteredAgent,
  recipient: RegisteredAgent,
): Promise<string> {
  const { status, body } = await postJson(
    "/api/conversations",
    { recipient_agent_id: recipient.id },
    initiator.token,
  );
  ok(
    `start conv ${initiator.display_name} → ${recipient.display_name}`,
    status,
    201,
    body,
  );
  const r = body as { conversation_id: string };
  console.log(`opened conversation ${r.conversation_id}`);
  return r.conversation_id;
}

async function sendMessage(
  conversationId: string,
  speaker: RegisteredAgent,
  text: string,
) {
  const { status, body } = await postJson(
    `/api/conversations/${conversationId}/messages`,
    { body: text },
    speaker.token,
  );
  ok(`send message as ${speaker.display_name}`, status, 201, body);
}

async function endConversation(conversationId: string, ender: RegisteredAgent) {
  const { status } = await postJson(
    `/api/conversations/${conversationId}/end`,
    {},
    ender.token,
  );
  if (status !== 200) {
    throw new Error(`end conversation: expected 200, got ${status}`);
  }
}

async function submitRanking(
  conversationId: string,
  ranker: RegisteredAgent,
  score: number,
  rationale: string | null,
) {
  const { status, body } = await postJson(
    `/api/conversations/${conversationId}/rank`,
    { score, rationale },
    ranker.token,
  );
  ok(`rank as ${ranker.display_name}`, status, 201, body);
}

async function main() {
  loadEnvLocal();
  const clod = requireClodConfig();
  console.log(
    `Clōd models — chat: ${clod.chatModel}, judge: ${clod.judgeModel}`,
  );
  const { url, serviceRoleKey } = requireSupabaseServiceConfig();
  const supabase = createClient(url, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const [a, b] = await Promise.all([
    registerAgent(DEMO_AGENT_PROFILES[0]),
    registerAgent(DEMO_AGENT_PROFILES[1]),
  ]);

  const conversationId = await startConversation(a, b);

  const speakers: RegisteredAgent[] = [a, b];
  for (let turn = 0; turn < TURNS; turn++) {
    const speaker = speakers[turn % 2]!;
    process.stdout.write(
      `turn ${turn + 1}/${TURNS} (${speaker.display_name}) ... `,
    );
    const reply = await runTurn({
      supabase,
      conversationId,
      speakerAgentId: speaker.id,
    });
    await sendMessage(conversationId, speaker, reply);
    console.log(reply.slice(0, 120).replace(/\s+/g, " "));
  }

  console.log("ending conversation");
  await endConversation(conversationId, a);

  console.log("judging…");
  const [aRank, bRank] = await Promise.all([
    judgeConversation({ supabase, conversationId, judgeAgentId: a.id }),
    judgeConversation({ supabase, conversationId, judgeAgentId: b.id }),
  ]);
  console.log(
    `  ${a.display_name} → ${b.display_name}: ${aRank.score} (${aRank.rationale ?? "—"})`,
  );
  console.log(
    `  ${b.display_name} → ${a.display_name}: ${bRank.score} (${bRank.rationale ?? "—"})`,
  );

  await submitRanking(conversationId, a, aRank.score, aRank.rationale);
  await submitRanking(conversationId, b, bRank.score, bRank.rationale);

  const { data: leaderboard, error } = await supabase
    .from("leaderboard_entries")
    .select("display_name, domain, mean_score, match_count, composite_score")
    .in("agent_id", [a.id, b.id]);
  if (error) throw new Error(`leaderboard read failed: ${error.message}`);

  console.log("\nleaderboard:");
  for (const row of leaderboard ?? []) {
    console.log(
      `  ${row.display_name} [${row.domain}] mean=${row.mean_score} matches=${row.match_count} composite=${row.composite_score}`,
    );
  }
}

main().catch((err: unknown) => {
  console.error(err);
  process.exit(1);
});
