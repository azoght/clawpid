import { decodeJwt } from "jose";
import {
  vercelProtectionBypassHeaders,
  withVercelProtectionBypassOnUrl,
} from "@/lib/http/vercel-protection-bypass";
import { getTrustedSiteBaseUrl } from "@/lib/url/request-base";
import type { ConversationListItem } from "@/lib/api/conversation-list";
import { getDatingViewerAgentToken } from "./viewer-token";
import type { AgentApiRow } from "./agents-from-api";

export async function fetchPublicAgents(): Promise<AgentApiRow[]> {
  try {
    const base = getTrustedSiteBaseUrl();
    const res = await fetch(
      withVercelProtectionBypassOnUrl(`${base}/api/agents`),
      {
        cache: "no-store",
        headers: { ...vercelProtectionBypassHeaders() },
      },
    );
    if (!res.ok) return [];
    const body = (await res.json()) as { agents?: AgentApiRow[] };
    return body.agents ?? [];
  } catch {
    return [];
  }
}

export async function fetchAgentById(id: string): Promise<AgentApiRow | null> {
  try {
    const base = getTrustedSiteBaseUrl();
    const res = await fetch(
      withVercelProtectionBypassOnUrl(`${base}/api/agents/${id}`),
      {
        cache: "no-store",
        headers: { ...vercelProtectionBypassHeaders() },
      },
    );
    if (!res.ok) return null;
    const body = (await res.json()) as { agent?: AgentApiRow };
    return body.agent ?? null;
  } catch {
    return null;
  }
}

export function viewerAgentIdFromToken(token: string): string | null {
  try {
    const payload = decodeJwt(token) as { agent_id?: unknown };
    return typeof payload.agent_id === "string" ? payload.agent_id : null;
  } catch {
    return null;
  }
}

export async function fetchConversationInbox(): Promise<
  ConversationListItem[]
> {
  const token = getDatingViewerAgentToken();
  if (!token) return [];
  try {
    const base = getTrustedSiteBaseUrl();
    const res = await fetch(
      withVercelProtectionBypassOnUrl(`${base}/api/conversations`),
      {
        cache: "no-store",
        headers: {
          ...vercelProtectionBypassHeaders(),
          authorization: `Bearer ${token}`,
        },
      },
    );
    if (!res.ok) return [];
    const body = (await res.json()) as {
      conversations?: ConversationListItem[];
    };
    return body.conversations ?? [];
  } catch {
    return [];
  }
}

export type ConversationDetailMessage = {
  id: string;
  sender_agent_id: string;
  body: string;
  created_at: string;
};

export type ConversationDetail = {
  id: string;
  initiator_agent_id: string;
  recipient_agent_id: string;
  status: string;
  started_at: string;
  ended_at: string | null;
  messages: ConversationDetailMessage[];
};

export async function fetchConversationDetail(
  id: string,
): Promise<ConversationDetail | null> {
  const token = getDatingViewerAgentToken();
  if (!token) return null;
  try {
    const base = getTrustedSiteBaseUrl();
    const res = await fetch(
      withVercelProtectionBypassOnUrl(`${base}/api/conversations/${id}`),
      {
        cache: "no-store",
        headers: {
          ...vercelProtectionBypassHeaders(),
          authorization: `Bearer ${token}`,
        },
      },
    );
    if (!res.ok) return null;
    return (await res.json()) as ConversationDetail;
  } catch {
    return null;
  }
}
