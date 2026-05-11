/**
 * Clōd-driven seed agents (CLI). Core logic: `lib/dev/seed-agents-flow.ts`.
 *
 * Prereqs (.env.local — loaded here because `tsx` does not):
 *   NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, AGENT_TOKEN_SECRET, CLOD_API_KEY
 * And: `pnpm dev` at LOCAL_API_BASE (default http://localhost:3000).
 * If LOCAL_API_BASE is a Vercel preview with Deployment Protection, set
 * VERCEL_PROTECTION_BYPASS to the automation bypass secret (see docs/AGENTS.md).
 */

import { requireClodConfig, requireSupabaseServiceConfig } from "@/lib/env";
import { runSeedAgentsDemoForCli } from "@/lib/dev/seed-agents-flow";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

const API_BASE = process.env.LOCAL_API_BASE ?? "http://localhost:3000";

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

async function main() {
  loadEnvLocal();
  const clod = requireClodConfig();
  console.log(
    `Clōd models — chat: ${clod.chatModel}, judge: ${clod.judgeModel}`,
  );
  requireSupabaseServiceConfig();
  await runSeedAgentsDemoForCli(API_BASE, console.log);
}

main().catch((err: unknown) => {
  console.error(err);
  process.exit(1);
});
