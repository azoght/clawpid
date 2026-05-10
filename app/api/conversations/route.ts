import { createSupabaseServiceClient } from "@/lib/supabase/service-client";
import { requireAgent } from "@/lib/auth/agent-token";
import { UUID_RE } from "@/lib/api/uuid";
import type { ConversationListItem } from "@/lib/api/conversation-list";
import {
  badRequest,
  errorJson,
  handleUnknownError,
  json,
  notFound,
} from "@/lib/api/responses";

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

export async function GET(request: Request) {
  try {
    const agentId = await requireAgent(request);
    const supabase = createSupabaseServiceClient();

    const { data: convs, error: convErr } = await supabase
      .from("conversations")
      .select("id, status, started_at, initiator_agent_id, recipient_agent_id")
      .or(`initiator_agent_id.eq.${agentId},recipient_agent_id.eq.${agentId}`)
      .order("started_at", { ascending: false });

    if (convErr) {
      console.error("conversation list failed", convErr);
      return notFound("Could not load conversations");
    }

    if (!convs?.length) {
      return json({ conversations: [] as ConversationListItem[] });
    }

    const convIds = convs.map((c) => c.id);

    const { data: msgs, error: msgErr } = await supabase
      .from("messages")
      .select("conversation_id, body, created_at")
      .in("conversation_id", convIds)
      .order("created_at", { ascending: false });

    if (msgErr) {
      console.error("conversation list messages failed", msgErr);
      return notFound("Could not load conversations");
    }

    const lastByConv = new Map<string, { body: string; created_at: string }>();
    for (const m of msgs ?? []) {
      if (!lastByConv.has(m.conversation_id)) {
        lastByConv.set(m.conversation_id, {
          body: m.body,
          created_at: m.created_at,
        });
      }
    }

    const otherIds = [
      ...new Set(
        convs.map((c) =>
          c.initiator_agent_id === agentId
            ? c.recipient_agent_id
            : c.initiator_agent_id,
        ),
      ),
    ];

    const { data: agentRows, error: agentErr } = await supabase
      .from("agents")
      .select("id, display_name, avatar_url")
      .in("id", otherIds);

    if (agentErr) {
      console.error("conversation list agents failed", agentErr);
      return notFound("Could not load conversations");
    }

    const agentById = new Map((agentRows ?? []).map((a) => [a.id, a] as const));

    const items: ConversationListItem[] = convs.map((c) => {
      const otherId =
        c.initiator_agent_id === agentId
          ? c.recipient_agent_id
          : c.initiator_agent_id;
      const other = agentById.get(otherId);
      const last = lastByConv.get(c.id);
      return {
        conversation_id: c.id,
        other_agent_id: otherId,
        other_display_name: other?.display_name ?? "Unknown",
        other_avatar_url: other?.avatar_url ?? null,
        status: c.status,
        last_message_body: last?.body ?? null,
        last_message_at: last?.created_at ?? c.started_at,
      };
    });

    return json({ conversations: items });
  } catch (err) {
    return handleUnknownError(err);
  }
}
