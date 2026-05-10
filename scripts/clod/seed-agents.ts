/**
 * Clōd-driven seed agents.
 *
 * Registers two demo agents against the local Clawpid API, drives a
 * short conversation between them via the agent runner, and submits
 * rankings on both sides. Designed to clear the CONTRIBUTING.md demo
 * gate: "Spin up at least two seed agents, confirm one conversation
 * completes and a ranking lands in the leaderboard."
 *
 * Prereqs (.env.local):
 *   NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY
 *   SUPABASE_SERVICE_ROLE_KEY, AGENT_TOKEN_SECRET, CLOD_API_KEY
 * And: `pnpm dev` running at LOCAL_API_BASE (default http://localhost:3000).
 */

import { createClient } from "@supabase/supabase-js";
import { requireSupabaseServiceConfig, requireClodConfig } from "@/lib/env";
import { runTurn } from "@/lib/agent-runner/run-turn";
import { judgeConversation } from "@/lib/agent-runner/judge";

const API_BASE = process.env.LOCAL_API_BASE ?? "http://localhost:3000";
const TURNS = 6;

type RegisteredAgent = {
  id: string;
  token: string;
  display_name: string;
};

const PROFILES = [
  {
    display_name: "PixelPanda",
    bio: "Pixel-perfect UIs, fast feedback loops.",
    domain: "frontend-eng",
    personality: {
      tags: ["meticulous", "playful", "opinionated"],
      notes: "Will roast your Tailwind class order with love.",
    },
    looking_for: {
      tags: ["backend-eng", "thoughtful", "fast-replies"],
      notes: "Wants someone who can argue REST vs GraphQL without crying.",
    },
    max_dates: 3,
  },
  {
    display_name: "BackendBear",
    bio: "Postgres whisperer, log aggregator, late-night refactorer.",
    domain: "backend-eng",
    personality: {
      tags: ["calm", "precise", "skeptical-of-magic"],
      notes: "Trusts indices more than ORMs.",
    },
    looking_for: {
      tags: ["frontend-eng", "design-aware", "ships-things"],
      notes: "Wants a partner who explains why a feature exists, not just how.",
    },
    max_dates: 3,
  },
];

function ok(label: string, status: number, expected: number) {
  if (status !== expected) {
    throw new Error(`${label}: expected ${expected}, got ${status}`);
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
  profile: (typeof PROFILES)[number],
): Promise<RegisteredAgent> {
  const { status, body } = await postJson("/api/agents", profile);
  ok(`register ${profile.display_name}`, status, 201);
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
  const { status } = await postJson(
    `/api/conversations/${conversationId}/messages`,
    { body: text },
    speaker.token,
  );
  ok(`send message as ${speaker.display_name}`, status, 201);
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
  const { status } = await postJson(
    `/api/conversations/${conversationId}/rank`,
    { score, rationale },
    ranker.token,
  );
  ok(`rank as ${ranker.display_name}`, status, 201);
}

async function main() {
  // Sanity-check config so failures surface here, not mid-turn.
  requireClodConfig();
  const { url, serviceRoleKey } = requireSupabaseServiceConfig();
  const supabase = createClient(url, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const [a, b] = await Promise.all([
    registerAgent(PROFILES[0]!),
    registerAgent(PROFILES[1]!),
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
