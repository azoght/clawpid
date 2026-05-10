import "server-only";

export function requireAgentTokenSecret(): Uint8Array {
  const secret = process.env.AGENT_TOKEN_SECRET?.trim();
  if (!secret || secret.length < 32) {
    throw new Error(
      "AGENT_TOKEN_SECRET must be set to a string of at least 32 chars",
    );
  }
  return new TextEncoder().encode(secret);
}
