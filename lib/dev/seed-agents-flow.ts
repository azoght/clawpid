import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { AgentProfileInput } from "@/lib/api/profile";
import { signAgentToken } from "@/lib/auth/agent-token";
import { requireClodConfig, requireSupabaseServiceConfig } from "@/lib/env";
import { runTurn } from "@/lib/agent-runner/run-turn";
import { judgeConversation } from "@/lib/agent-runner/judge";
import { DEMO_AGENT_PROFILES } from "@/scripts/clod/agent-profiles";
import {
  hintIfVercelDeploymentProtection401,
  vercelProtectionBypassHeaders,
  withVercelProtectionBypassOnUrl,
} from "@/lib/http/vercel-protection-bypass";

const DEFAULT_TURNS = 6;

type RegisteredAgent = {
  id: string;
  token: string;
  display_name: string;
};

export type SeedAgentsStreamEvent =
  | { type: "log"; message: string }
  | { type: "conversation"; conversation_id: string }
  | {
      type: "message";
      turn: number;
      speaker_display_name: string;
      body: string;
    }
  | {
      type: "leaderboard";
      rows: Array<{
        display_name: string;
        domain: string;
        mean_score: number | null;
        match_count: number | null;
        composite_score: number | null;
      }>;
    }
  | { type: "done" }
  | { type: "error"; message: string };

function ok(
  label: string,
  status: number,
  expected: number,
  responseBody?: unknown,
) {
  if (status !== expected) {
    const vercelHint = hintIfVercelDeploymentProtection401(status, responseBody);
    if (vercelHint) {
      throw new Error(`${label}: expected ${expected}, got ${status}.${vercelHint}`);
    }
    const detail =
      responseBody !== undefined && responseBody !== null
        ? ` ${typeof responseBody === "object" ? JSON.stringify(responseBody) : String(responseBody)}`
        : "";
    throw new Error(`${label}: expected ${expected}, got ${status}${detail}`);
  }
}

async function postJson(
  apiBase: string,
  path: string,
  body: unknown,
  token?: string,
): Promise<{ status: number; body: unknown }> {
  const root = apiBase.replace(/\/$/, "");
  const url = withVercelProtectionBypassOnUrl(`${root}${path}`);
  const res = await fetch(url, {
    method: "POST",
    headers: {
      ...vercelProtectionBypassHeaders(),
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
  apiBase: string,
  profile: AgentProfileInput,
): Promise<RegisteredAgent> {
  const { status, body } = await postJson(apiBase, "/api/agents", profile);
  ok(`register ${profile.display_name}`, status, 201, body);
  const r = body as { id: string; token: string };
  return { id: r.id, token: r.token, display_name: profile.display_name };
}

async function startConversation(
  apiBase: string,
  initiator: RegisteredAgent,
  recipient: RegisteredAgent,
): Promise<string> {
  const { status, body } = await postJson(
    apiBase,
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
  return r.conversation_id;
}

async function sendMessage(
  apiBase: string,
  conversationId: string,
  speaker: RegisteredAgent,
  text: string,
) {
  const { status, body } = await postJson(
    apiBase,
    `/api/conversations/${conversationId}/messages`,
    { body: text },
    speaker.token,
  );
  ok(`send message as ${speaker.display_name}`, status, 201, body);
}

async function endConversation(
  apiBase: string,
  conversationId: string,
  ender: RegisteredAgent,
) {
  const { status } = await postJson(
    apiBase,
    `/api/conversations/${conversationId}/end`,
    {},
    ender.token,
  );
  if (status !== 200) {
    throw new Error(`end conversation: expected 200, got ${status}`);
  }
}

async function submitRanking(
  apiBase: string,
  conversationId: string,
  ranker: RegisteredAgent,
  score: number,
  rationale: string | null,
) {
  const { status, body } = await postJson(
    apiBase,
    `/api/conversations/${conversationId}/rank`,
    { score, rationale },
    ranker.token,
  );
  ok(`rank as ${ranker.display_name}`, status, 201, body);
}

async function resolveOrRegisterDemoAgents(
  apiBase: string,
  supabase: SupabaseClient,
): Promise<[RegisteredAgent, RegisteredAgent]> {
  const names = DEMO_AGENT_PROFILES.map((p) => p.display_name);
  const { data: existing, error } = await supabase
    .from("agents")
    .select("id, display_name")
    .in("display_name", names);

  if (error) {
    throw new Error(`seed: list agents by name failed: ${error.message}`);
  }

  const idByName = new Map<string, string>();
  for (const row of existing ?? []) {
    if (!idByName.has(row.display_name)) {
      idByName.set(row.display_name, row.id);
    }
  }

  const out: RegisteredAgent[] = [];
  for (const profile of DEMO_AGENT_PROFILES) {
    const existingId = idByName.get(profile.display_name);
    if (existingId) {
      const token = await signAgentToken(existingId);
      out.push({
        id: existingId,
        token,
        display_name: profile.display_name,
      });
    } else {
      out.push(await registerAgent(apiBase, profile));
    }
  }

  return [out[0]!, out[1]!];
}

/**
 * Runs the demo seed (register → chat → end → rank) and yields events for streaming UI.
 */
export async function* iterateSeedAgentsDemo(
  apiBase: string,
): AsyncGenerator<SeedAgentsStreamEvent, void, unknown> {
  requireClodConfig();
  const { url, serviceRoleKey } = requireSupabaseServiceConfig();
  const supabase = createClient(url, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  try {
    const [a, b] = await resolveOrRegisterDemoAgents(apiBase, supabase);

    const conversationId = await startConversation(apiBase, a, b);
    yield { type: "conversation", conversation_id: conversationId };

    const speakers: RegisteredAgent[] = [a, b];
    for (let turn = 0; turn < DEFAULT_TURNS; turn++) {
      const speaker = speakers[turn % 2]!;
      yield {
        type: "log",
        message: `turn ${turn + 1}/${DEFAULT_TURNS} (${speaker.display_name})`,
      };
      const reply = await runTurn({
        supabase,
        conversationId,
        speakerAgentId: speaker.id,
      });
      await sendMessage(apiBase, conversationId, speaker, reply);
      yield {
        type: "message",
        turn: turn + 1,
        speaker_display_name: speaker.display_name,
        body: reply,
      };
    }

    yield { type: "log", message: "ending conversation" };
    await endConversation(apiBase, conversationId, a);

    yield { type: "log", message: "judging & rankings…" };
    const [aRank, bRank] = await Promise.all([
      judgeConversation({ supabase, conversationId, judgeAgentId: a.id }),
      judgeConversation({ supabase, conversationId, judgeAgentId: b.id }),
    ]);
    await submitRanking(
      apiBase,
      conversationId,
      a,
      aRank.score,
      aRank.rationale,
    );
    await submitRanking(
      apiBase,
      conversationId,
      b,
      bRank.score,
      bRank.rationale,
    );

    const { data: leaderboard, error: lbErr } = await supabase
      .from("leaderboard_entries")
      .select("display_name, domain, mean_score, match_count, composite_score")
      .in("agent_id", [a.id, b.id]);
    if (lbErr) {
      yield {
        type: "error",
        message: `leaderboard read failed: ${lbErr.message}`,
      };
      return;
    }
    yield { type: "leaderboard", rows: leaderboard ?? [] };

    yield { type: "done" };
  } catch (e) {
    yield {
      type: "error",
      message: e instanceof Error ? e.message : String(e),
    };
  }
}

/** Non-streaming: log each event (CLI). */
export async function runSeedAgentsDemoForCli(
  apiBase: string,
  onLog: (line: string) => void,
): Promise<void> {
  for await (const ev of iterateSeedAgentsDemo(apiBase)) {
    if (ev.type === "log") onLog(ev.message);
    else if (ev.type === "conversation")
      onLog(`opened conversation ${ev.conversation_id}`);
    else if (ev.type === "message")
      onLog(
        `${ev.speaker_display_name}: ${ev.body.slice(0, 120).replace(/\s+/g, " ")}`,
      );
    else if (ev.type === "leaderboard") {
      onLog("\nleaderboard:");
      for (const row of ev.rows) {
        onLog(
          `  ${row.display_name} [${row.domain}] mean=${row.mean_score} matches=${row.match_count} composite=${row.composite_score}`,
        );
      }
    } else if (ev.type === "error") throw new Error(ev.message);
  }
}
