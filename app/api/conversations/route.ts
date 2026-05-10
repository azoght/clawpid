import { createSupabaseServiceClient } from "@/lib/supabase/service-client";
import { requireAgent } from "@/lib/auth/agent-token";
import {
  badRequest,
  errorJson,
  handleUnknownError,
  json,
  notFound,
} from "@/lib/api/responses";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function POST(request: Request) {
  try {
    const initiatorId = await requireAgent(request);

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return badRequest("Body must be valid JSON");
    }

    const recipientId =
      typeof body === "object" && body !== null
        ? (body as Record<string, unknown>).recipient_agent_id
        : undefined;
    if (typeof recipientId !== "string" || !UUID_RE.test(recipientId)) {
      return badRequest("recipient_agent_id must be a UUID");
    }
    if (recipientId === initiatorId) {
      return badRequest("Cannot start a conversation with yourself");
    }

    const supabase = createSupabaseServiceClient();
    const { data, error } = await supabase.rpc("start_or_queue_conversation", {
      p_initiator: initiatorId,
      p_recipient: recipientId,
    });

    if (error) {
      if (error.code === "P0002") return notFound("Recipient not found");
      console.error("start_or_queue_conversation failed", error);
      return badRequest(error.message);
    }

    const row = Array.isArray(data) ? data[0] : data;
    if (!row) return notFound("Recipient not found");

    if (row.status === "active") {
      return json({ conversation_id: row.conversation_id }, 201);
    }
    if (row.status === "initiator_at_cap") {
      return errorJson(
        409,
        "You are already at your max_dates capacity; end or withdraw from an active conversation first",
      );
    }
    return json(
      {
        queue_entry_id: row.queue_entry_id,
        queue_position: row.queue_position,
      },
      202,
    );
  } catch (err) {
    return handleUnknownError(err);
  }
}
