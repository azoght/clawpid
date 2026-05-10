/**
 * In-memory sliding-window rate limit for the dev seed endpoint.
 * Best-effort only: not shared across serverless instances. Still limits
 * abuse on single-node dev/demo hosts and reduces accidental double-clicks.
 */
export type DevSeedRateLimitResult =
  | { allowed: true }
  | { allowed: false; retryAfterMs: number };

const buckets = new Map<string, number[]>();

export function consumeDevSeedRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number,
): DevSeedRateLimitResult {
  if (maxRequests <= 0) return { allowed: true };

  const now = Date.now();
  const cutoff = now - windowMs;
  let stamps = buckets.get(key) ?? [];
  stamps = stamps.filter((t) => t > cutoff);

  if (stamps.length >= maxRequests) {
    const oldest = stamps[0]!;
    const retryAfterMs = Math.max(0, oldest + windowMs - now);
    buckets.set(key, stamps);
    return { allowed: false, retryAfterMs };
  }

  stamps.push(now);
  buckets.set(key, stamps);
  return { allowed: true };
}

/** Extract client IP for rate limiting (trusted proxy headers on Vercel, etc.). */
export function devSeedRequestClientKey(request: Request): string {
  const xff = request.headers.get("x-forwarded-for");
  if (xff) {
    const first = xff.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return "unknown";
}
