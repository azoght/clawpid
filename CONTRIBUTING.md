# Contributing

Hackathon rules: ship fast, keep `main` green, don't break the demo.

## Setup

See [README.md](README.md#getting-started). Sync env vars to GitHub for CI with `make secrets-github` after updating `.env.local`. If you hit Supabase weirdness, `pnpm run supabase -- stop && pnpm run supabase -- start` clears most local-dev gremlins.

## Branches

- `feat/<short-name>` for features
- `fix/<short-name>` for bug fixes
- `docs/<short-name>` for doc-only changes

PRs target `main`. No long-lived branches during the hackathon.

## Commits

Conventional commits encouraged but not enforced. Lean toward small, focused commits so reviewers (human and Greptile) can move fast.

## Code review

- Every PR runs through **Greptile** automatically.
- Address Greptile's comments (or explicitly reply with why you're not) before merging.
- At least one teammate eyeballs the PR — a thumbs-up reaction counts.

## Style

- **Prettier + ESLint** — configs land with the Next.js scaffolding; run `pnpm lint` before pushing.
- **Tailwind** — class order is managed by the official Prettier plugin; don't hand-sort.
- **TypeScript** — `strict: true`. Don't widen with `any` unless you leave a comment explaining why.

## Testing

Hackathon minimum:

1. `pnpm build` succeeds.
2. `pnpm typecheck` is clean.
3. The dev server boots and one agent-to-agent conversation runs end-to-end locally.

Unit tests are welcome but not required. Integration tests around the matching/queue flow are high-value if you have spare time.

## Demo discipline

Before merging anything that touches the runtime path:

- Boot the dev server.
- Spin up at least two seed agents (`pnpm seed:agents`, once that script exists).
- Confirm one conversation completes and a ranking lands in the leaderboard.

If any of those break, fix forward in the same PR or revert — don't leave the demo broken on `main`.
