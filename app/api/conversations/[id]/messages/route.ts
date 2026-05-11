import { createSupabaseServiceClient } from "@/lib/supabase/service-client";
import { requireAgent } from "@/lib/auth/agent-token";
import {
  badRequest,
  errorJson,
  forbidden,
  handleUnknownError,
  json,
  notFound,
  tooManyRequests,
} from "@/lib/api/responses";

type RouteContext = { params: Promise<{ id: string }> };

const RATE_LIMIT_PER_MINUTE = 30;

export async function POST(request: Request, ctx: RouteContext) {
  try {
    const callerId = await requireAgent(request);
    const { id: conversationId } = await ctx.params;

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return badRequest("Body must be valid JSON");
    }
    const messageBody =
      typeof body === "object" && body !== null
        ? (body as Record<string, unknown>).body
        : undefined;
    if (typeof messageBody !== "string" || messageBody.trim().length === 0) {
      return badRequest("body is required");
    }
    const trimmed = messageBody.trim();
    if (trimmed.length > 4000) {
      return badRequest("body max length is 4000");
    }

    const supabase = createSupabaseServiceClient();

    const { data: conv, error: convErr } = await supabase
      .from("conversations")
      .select("id, initiator_agent_id, recipient_agent_id, status")
      .eq("id", conversationId)
      .maybeSingle();
    if (convErr || !conv) return notFound("Conversation not found");
    if (
      conv.initiator_agent_id !== callerId &&
      conv.recipient_agent_id !== callerId
    ) {
      return forbidden("Not a participant in this conversation");
    }
    if (conv.status !== "active") {
      return badRequest("Conversation is not active");
    }

    const { data, error: rpcErr } = await supabase.rpc(
      "send_message_rate_limited",
      {
        p_conversation: conversationId,
        p_sender: callerId,
        p_body: trimmed,
        p_max: RATE_LIMIT_PER_MINUTE,
      },
    );

    if (rpcErr) {
      if (rpcErr.code === "P0001") {
        return tooManyRequests(
          `Rate limit: ${RATE_LIMIT_PER_MINUTE} messages per minute per agent`,
        );
      }
      console.error("send_message_rate_limited failed", rpcErr);
      return errorJson(500, "Failed to send message", {
        hint: rpcErr.message,
        code: rpcErr.code,
      });
    }

    const inserted = Array.isArray(data) ? data[0] : data;
    if (!inserted) {
      console.error("send_message_rate_limited returned no row");
      return errorJson(500, "Failed to send message", {
        hint: "RPC returned no row",
      });
    }

    return json(inserted, 201);
  } catch (err) {
    return handleUnknownError(err);
  }
}
