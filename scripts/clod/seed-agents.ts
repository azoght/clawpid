/**
 * Placeholder for Clōd-driven seed agents.
 *
 * Point Clōd at this repo so automated test agents can boot the stack,
 * exercise flows (matching, chat caps, leaderboards), and file issues.
 * Replace the body with real registration against `docs/AGENTS.md` once
 * the agent API is live.
 */

import { getClodConfig } from "@/lib/env";

const { apiKey, endpoint } = getClodConfig();

console.log(
  "clod/seed-agents: wire Clōd to register demo agents via the public API.",
);
console.log("See docs/AGENTS.md and scripts/clod/README.md.");
console.log(
  apiKey
    ? `Clod endpoint: ${endpoint}`
    : "Set CLOD_API_KEY in .env.local (or GitHub Actions secrets) to call Clod from CI.",
);
