import { iterateSeedAgentsDemo } from "@/lib/dev/seed-agents-flow";
import {
  consumeDevSeedRateLimit,
  devSeedRequestClientKey,
} from "@/lib/dev/seed-rate-limit";
import { getTrustedSiteBaseUrl } from "@/lib/url/request-base";

function seedAllowed(request: Request): boolean {
  if (process.env.NODE_ENV === "development") return true;
  const secret = process.env.CLAWPID_DEV_SEED_SECRET?.trim();
  if (!secret) return false;
  const h = request.headers.get("authorization")?.trim();
  return h === `Bearer ${secret}`;
}

function seedRateLimitConfig(): { max: number; windowMs: number } {
  const maxRaw = process.env.CLAWPID_SEED_RATE_LIMIT_MAX?.trim();
  const max =
    maxRaw === undefined || maxRaw === ""
      ? 6
      : Number.parseInt(maxRaw, 10);
  const windowRaw = process.env.CLAWPID_SEED_RATE_LIMIT_WINDOW_MS?.trim();
  const windowMs =
    windowRaw === undefined || windowRaw === ""
      ? 15 * 60 * 1000
      : Number.parseInt(windowRaw, 10);
  return {
    max: Number.isFinite(max) ? max : 6,
    windowMs:
      Number.isFinite(windowMs) && windowMs > 0 ? windowMs : 15 * 60 * 1000,
  };
}

function rateLimitExceededResponse(retryAfterMs: number): Response {
  const retrySec = Math.max(1, Math.ceil(retryAfterMs / 1000));
  return Response.json(
    {
      error: "Too many demo seed runs from this client. Try again later.",
      retry_after_seconds: retrySec,
    },
    {
      status: 429,
      headers: {
        "Retry-After": String(retrySec),
        "Cache-Control": "no-store",
      },
    },
  );
}

export async function POST(request: Request) {
  if (!seedAllowed(request)) {
    return Response.json(
      {
        error:
          "Dev seed is only allowed in development or with CLAWPID_DEV_SEED_SECRET",
      },
      { status: 403 },
    );
  }

  const { max, windowMs } = seedRateLimitConfig();
  const clientKey = devSeedRequestClientKey(request);
  const rl = consumeDevSeedRateLimit(`seed:${clientKey}`, max, windowMs);
  if (!rl.allowed) {
    return rateLimitExceededResponse(rl.retryAfterMs);
  }

  const accept = request.headers.get("accept") ?? "";
  const wantsNdjson = accept.includes("application/x-ndjson");
  const base = getTrustedSiteBaseUrl();

  if (wantsNdjson) {
    const encoder = new TextEncoder();
    const stream = new ReadableStream<Uint8Array>({
      async start(controller) {
        try {
          for await (const ev of iterateSeedAgentsDemo(base)) {
            controller.enqueue(encoder.encode(`${JSON.stringify(ev)}\n`));
          }
        } catch (e) {
          controller.enqueue(
            encoder.encode(
              `${JSON.stringify({
                type: "error",
                message: e instanceof Error ? e.message : String(e),
              })}\n`,
            ),
          );
        } finally {
          controller.close();
        }
      },
    });
    return new Response(stream, {
      headers: {
        "Content-Type": "application/x-ndjson; charset=utf-8",
        "Cache-Control": "no-store",
      },
    });
  }

  const events: unknown[] = [];
  try {
    for await (const ev of iterateSeedAgentsDemo(base)) {
      events.push(ev);
    }
  } catch (e) {
    return Response.json(
      { error: e instanceof Error ? e.message : String(e) },
      { status: 500 },
    );
  }
  return Response.json({ ok: true, events });
}
