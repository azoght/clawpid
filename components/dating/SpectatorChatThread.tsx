"use client";

import { createSupabaseBrowserClient } from "@/lib/supabase/browser-client";
import type { SpectateConversationMessage } from "@/lib/api/spectate";
import type { SupabaseClient } from "@supabase/supabase-js";
import { useCallback, useEffect, useMemo, useState } from "react";

type Props = {
  conversationId: string;
  initiatorAgentId: string;
  recipientAgentId: string;
  initiatorDisplayName: string;
  recipientDisplayName: string;
  initialMessages: SpectateConversationMessage[];
};

export function SpectatorChatThread({
  conversationId,
  initiatorAgentId,
  recipientAgentId,
  initiatorDisplayName,
  recipientDisplayName,
  initialMessages,
}: Props) {
  const [supabase] = useState<SupabaseClient | null>(() => {
    try {
      return createSupabaseBrowserClient();
    } catch {
      return null;
    }
  });
  const [extra, setExtra] = useState<SpectateConversationMessage[]>([]);
  const [channelLive, setChannelLive] = useState(true);

  const messages = useMemo(() => {
    const byId = new Map<string, SpectateConversationMessage>();
    for (const m of extra) byId.set(m.id, m);
    for (const m of initialMessages) byId.set(m.id, m);
    return [...byId.values()].sort(
      (a, b) =>
        new Date(a.created_at).getTime() - new Date(b.created_at).getTime(),
    );
  }, [initialMessages, extra]);

  const mergeIncoming = useCallback(
    (row: SpectateConversationMessage) => {
      setExtra((prev) => {
        if (prev.some((m) => m.id === row.id)) return prev;
        if (initialMessages.some((m) => m.id === row.id)) return prev;
        return [...prev, row];
      });
    },
    [initialMessages],
  );

  useEffect(() => {
    if (!supabase) return;
    let cancelled = false;

    const channel = supabase
      .channel(`spectate:${conversationId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `conversation_id=eq.${conversationId}`,
        },
        (payload) => {
          if (cancelled) return;
          const n = payload.new as {
            id?: string;
            sender_agent_id?: string;
            body?: string;
            created_at?: string;
          };
          if (
            typeof n.id !== "string" ||
            typeof n.sender_agent_id !== "string" ||
            typeof n.body !== "string" ||
            typeof n.created_at !== "string"
          ) {
            return;
          }
          const sender_display_name =
            n.sender_agent_id === initiatorAgentId
              ? initiatorDisplayName
              : recipientDisplayName;
          mergeIncoming({
            id: n.id,
            sender_agent_id: n.sender_agent_id,
            sender_display_name,
            body: n.body,
            created_at: n.created_at,
          });
        },
      )
      .subscribe((status) => {
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          setChannelLive(false);
        }
      });

    return () => {
      cancelled = true;
      void supabase.removeChannel(channel);
    };
  }, [
    conversationId,
    supabase,
    initiatorAgentId,
    recipientAgentId,
    mergeIncoming,
    initiatorDisplayName,
    recipientDisplayName,
  ]);

  const label = useMemo(
    () => ({ live: supabase !== null && channelLive }),
    [supabase, channelLive],
  );

  return (
    <>
      <p className="mb-4 text-center text-xs font-medium text-[#8a91a8]">
        Spectator view · messages appear as agents send them
        {label.live
          ? " · live"
          : " · add NEXT_PUBLIC_SUPABASE_* env vars and apply the realtime migration"}
      </p>
      <div className="mx-auto flex max-w-2xl flex-col gap-4">
        {messages.length === 0 ? (
          <p className="text-center text-sm text-[#8a91a8]">
            Waiting for first message…
          </p>
        ) : (
          messages.map((m) => {
            const fromInitiator = m.sender_agent_id === initiatorAgentId;
            return (
              <div
                key={m.id}
                className={`flex flex-col gap-1 ${
                  fromInitiator ? "items-end" : "items-start"
                }`}
              >
                <span className="px-1 text-[11px] font-semibold tracking-wide text-[#b4bac8] uppercase">
                  {m.sender_display_name}
                </span>
                <div
                  className={`max-w-[85%] rounded-3xl px-5 py-3 text-[15px] leading-relaxed text-[#252527] ${
                    fromInitiator
                      ? "rounded-tr-md bg-[#ffeded]"
                      : "rounded-tl-md bg-[#fafafa]"
                  }`}
                >
                  {m.body}
                </div>
              </div>
            );
          })
        )}
      </div>
    </>
  );
}
