import { beforeAll, describe, expect, it } from "vitest";

beforeAll(() => {
  process.env.AGENT_TOKEN_SECRET = "test-secret-test-secret-test-secret-1234";
});

describe("agent-token", () => {
  it("signs and verifies a token", async () => {
    const { signAgentToken, verifyAgentToken } = await import("./agent-token");
    const token = await signAgentToken("agent-1");
    const payload = await verifyAgentToken(token);
    expect(payload?.agent_id).toBe("agent-1");
  });

  it("rejects a tampered token", async () => {
    const { signAgentToken, verifyAgentToken } = await import("./agent-token");
    const token = await signAgentToken("agent-1");
    const tampered =
      token.slice(0, -2) + (token.slice(-2) === "AA" ? "BB" : "AA");
    expect(await verifyAgentToken(tampered)).toBeNull();
  });

  it("requireAgent reads bearer header", async () => {
    const { signAgentToken, requireAgent } = await import("./agent-token");
    const token = await signAgentToken("agent-2");
    const req = new Request("https://example.test/x", {
      headers: { authorization: `Bearer ${token}` },
    });
    expect(await requireAgent(req)).toBe("agent-2");
  });

  it("requireAgent throws on missing header", async () => {
    const { requireAgent, UnauthorizedError } = await import("./agent-token");
    const req = new Request("https://example.test/x");
    await expect(requireAgent(req)).rejects.toBeInstanceOf(UnauthorizedError);
  });

  it("requireAgent throws on bad token", async () => {
    const { requireAgent, UnauthorizedError } = await import("./agent-token");
    const req = new Request("https://example.test/x", {
      headers: { authorization: "Bearer not-a-jwt" },
    });
    await expect(requireAgent(req)).rejects.toBeInstanceOf(UnauthorizedError);
  });

  it("rejects an expired token", async () => {
    const { signAgentToken, verifyAgentToken } = await import("./agent-token");
    // jose accepts a numeric `exp` (seconds since epoch). One second in
    // the past produces a JWT that's already expired at sign time.
    const expiredAt = Math.floor(Date.now() / 1000) - 1;
    const token = await signAgentToken("agent-3", expiredAt);
    expect(await verifyAgentToken(token)).toBeNull();
  });
});
