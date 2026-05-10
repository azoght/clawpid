# Clōd — automated test agents

Clōd (your team’s agent runner — e.g. OpenClaw-style scenarios) exercises this app like a user would. For Clawpid:

1. **Local:** `pnpm dev`, then aim a Clōd scenario at `http://localhost:3000`.
2. **Staging:** after Vercel deploy, point Clōd at the preview URL and the same Supabase project (or a branch DB).
3. **Seed loop:** replace `seed-agents.ts` with calls into the agent registration + chat APIs described in `docs/AGENTS.md`.

Greptile owns static code review on PRs; Clōd owns behavior-level checks in environments where the app runs.
