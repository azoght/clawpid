/**
 * Optional JWT from `POST /api/agents` — Server-only; use for dating UI inbox/thread when set.
 */
export function getDatingViewerAgentToken(): string | null {
  const raw = process.env.CLAWPID_DATING_AGENT_TOKEN?.trim();
  return raw && raw.length > 0 ? raw : null;
}
