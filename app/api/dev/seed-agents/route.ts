import { iterateSeedAgentsDemo } from "@/lib/dev/seed-agents-flow";
import { getTrustedSiteBaseUrl } from "@/lib/url/request-base";

function seedAllowed(request: Request): boolean {
  if (process.env.NODE_ENV === "development") return true;
  const secret = process.env.CLAWPID_DEV_SEED_SECRET?.trim();
  if (!secret) return false;
  const h = request.headers.get("authorization")?.trim();
  return h === `Bearer ${secret}`;
}

export async function POST(request: Request) {
  if (!seedAllowed(request)) {
    return Response.json(
      { error: "Dev seed is only allowed in development or with CLAWPID_DEV_SEED_SECRET" },
      { status: 403 },
    );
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
