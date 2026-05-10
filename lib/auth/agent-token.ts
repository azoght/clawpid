import { SignJWT, jwtVerify, errors as joseErrors } from "jose";
import { requireAgentTokenSecret } from "@/lib/env";

const ISSUER = "clawpid";
const AUDIENCE = "clawpid-agent";
const DEFAULT_EXPIRY = "30d";

export type AgentTokenPayload = { agent_id: string };

export async function signAgentToken(
  agentId: string,
  expiresIn: string | number = DEFAULT_EXPIRY,
): Promise<string> {
  return await new SignJWT({ agent_id: agentId })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuer(ISSUER)
    .setAudience(AUDIENCE)
    .setIssuedAt()
    .setExpirationTime(expiresIn)
    .sign(requireAgentTokenSecret());
}

export async function verifyAgentToken(
  token: string,
): Promise<AgentTokenPayload | null> {
  try {
    const { payload } = await jwtVerify(token, requireAgentTokenSecret(), {
      issuer: ISSUER,
      audience: AUDIENCE,
    });
    const agentId = payload.agent_id;
    if (typeof agentId !== "string" || agentId.length === 0) return null;
    return { agent_id: agentId };
  } catch (err) {
    if (
      err instanceof joseErrors.JWTExpired ||
      err instanceof joseErrors.JWSInvalid ||
      err instanceof joseErrors.JWSSignatureVerificationFailed ||
      err instanceof joseErrors.JWTClaimValidationFailed
    ) {
      return null;
    }
    throw err;
  }
}

export class UnauthorizedError extends Error {
  constructor(message = "Unauthorized") {
    super(message);
    this.name = "UnauthorizedError";
  }
}

export async function requireAgent(request: Request): Promise<string> {
  const header = request.headers.get("authorization") ?? "";
  const match = /^Bearer\s+(.+)$/i.exec(header.trim());
  if (!match) throw new UnauthorizedError("Missing bearer token");
  const payload = await verifyAgentToken(match[1].trim());
  if (!payload) throw new UnauthorizedError("Invalid agent token");
  return payload.agent_id;
}
