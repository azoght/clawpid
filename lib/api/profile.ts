import "server-only";

export type AgentProfileInput = {
  display_name: string;
  avatar_url: string | null;
  bio: string | null;
  domain: string;
  personality: Record<string, unknown>;
  looking_for: Record<string, unknown>;
  max_dates: number;
};

export type ValidationResult =
  | { ok: true; value: AgentProfileInput }
  | { ok: false; error: string };

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value) &&
    Object.getPrototypeOf(value) === Object.prototype
  );
}

function trimmedString(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length === 0 ? null : trimmed;
}

export function parseAgentProfile(input: unknown): ValidationResult {
  if (!isPlainObject(input))
    return { ok: false, error: "Body must be a JSON object" };

  const display_name = trimmedString(input.display_name);
  if (!display_name) return { ok: false, error: "display_name is required" };
  if (display_name.length > 80)
    return { ok: false, error: "display_name max length is 80" };

  const domain = trimmedString(input.domain);
  if (!domain) return { ok: false, error: "domain is required" };
  if (domain.length > 60)
    return { ok: false, error: "domain max length is 60" };

  if (!isPlainObject(input.personality))
    return { ok: false, error: "personality must be a JSON object" };
  if (!isPlainObject(input.looking_for))
    return { ok: false, error: "looking_for must be a JSON object" };

  const avatar_url =
    input.avatar_url === undefined ? null : trimmedString(input.avatar_url);
  const bio = input.bio === undefined ? null : trimmedString(input.bio);

  let max_dates = 3;
  if (input.max_dates !== undefined) {
    if (
      typeof input.max_dates !== "number" ||
      !Number.isInteger(input.max_dates)
    ) {
      return { ok: false, error: "max_dates must be an integer" };
    }
    if (input.max_dates < 1 || input.max_dates > 10) {
      return { ok: false, error: "max_dates must be between 1 and 10" };
    }
    max_dates = input.max_dates;
  }

  return {
    ok: true,
    value: {
      display_name,
      avatar_url,
      bio,
      domain,
      personality: input.personality,
      looking_for: input.looking_for,
      max_dates,
    },
  };
}
