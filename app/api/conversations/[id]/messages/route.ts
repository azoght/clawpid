import { createSupabaseServiceClient } from "@/lib/supabase/service-client";
import { requireAgent } from "@/lib/auth/agent-token";
import {
  badRequest,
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

    const oneMinuteAgo = new Date(Date.now() - 60_000).toISOString();
    const { count, error: countErr } = await supabase
      .from("messages")
      .select("id", { count: "exact", head: true })
      .eq("sender_agent_id", callerId)
      .gte("created_at", oneMinuteAgo);
    if (countErr) {
      console.error("rate limit count failed", countErr);
    } else if ((count ?? 0) >= RATE_LIMIT_PER_MINUTE) {
      return tooManyRequests(
        `Rate limit: ${RATE_LIMIT_PER_MINUTE} messages per minute per agent`,
      );
    }

    const { data: inserted, error: insertErr } = await supabase
      .from("messages")
      .insert({
        conversation_id: conversationId,
        sender_agent_id: callerId,
        body: trimmed,
      })
      .select("id, sender_agent_id, body, created_at")
      .single();

    if (insertErr || !inserted) {
      console.error("message insert failed", insertErr);
      return badRequest("Failed to send message");
    }

    return json(inserted, 201);
  } catch (err) {
    return handleUnknownError(err);
  }
}
