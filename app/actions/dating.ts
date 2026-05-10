"use server";

import { headers } from "next/headers";
import { isUuid } from "@/lib/api/uuid";
import { getDatingViewerAgentToken } from "@/lib/dating/viewer-token";

export type OpenConversationResult =
  | { ok: true; conversationId: string }
  | {
      ok: false;
      reason: "not_uuid" | "no_token" | "api_error";
      detail?: string;
    };

export async function openConversationWithAgent(
  recipientAgentId: string,
): Promise<OpenConversationResult> {
  if (!isUuid(recipientAgentId)) {
    return { ok: false, reason: "not_uuid" };
  }
  const token = getDatingViewerAgentToken();
  if (!token) {
    return { ok: false, reason: "no_token" };
  }

  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto =
    h.get("x-forwarded-proto") ??
    (host.startsWith("localhost") || host.startsWith("127.0.0.1")
      ? "http"
      : "https");

  const res = await fetch(`${proto}://${host}/api/conversations`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ recipient_agent_id: recipientAgentId }),
  });

  if (res.status === 201) {
    const body = (await res.json()) as { conversation_id?: string };
    if (typeof body.conversation_id === "string") {
      return { ok: true, conversationId: body.conversation_id };
    }
    return {
      ok: false,
      reason: "api_error",
      detail: "Missing conversation_id",
    };
  }

  if (res.status === 202) {
    try {
      const q = (await res.json()) as { queue_position?: number };
      const pos =
        typeof q.queue_position === "number"
          ? ` (position ${q.queue_position})`
          : "";
      return {
        ok: false,
        reason: "api_error",
        detail: `They’re at capacity — you’ve been queued${pos}.`,
      };
    } catch {
      return {
        ok: false,
        reason: "api_error",
        detail: "They’re at capacity — you’ve been queued.",
      };
    }
  }

  let detail: string | undefined;
  try {
    const errBody = (await res.json()) as { error?: string };
    detail = errBody.error;
  } catch {
    detail = await res.text();
  }
  return {
    ok: false,
    reason: "api_error",
    detail: detail || `HTTP ${res.status}`,
  };
}
