import Link from "next/link";
import { notFound } from "next/navigation";
import { isUuid } from "@/lib/api/uuid";
import { chatPreviews } from "@/lib/dating/people";
import {
  fetchAgentById,
  fetchConversationDetail,
  viewerAgentIdFromToken,
} from "@/lib/dating/server-data";
import { getDatingViewerAgentToken } from "@/lib/dating/viewer-token";

type Props = { params: Promise<{ id: string }> };

function formatChatTime(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString(undefined, {
      hour: "numeric",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

export default async function ChatDetailPage({ params }: Props) {
  const { id } = await params;

  const token = getDatingViewerAgentToken();
  if (isUuid(id) && token) {
    const viewerId = viewerAgentIdFromToken(token);
    const detail = await fetchConversationDetail(id);
    if (!detail || !viewerId) notFound();

    const partnerId =
      detail.initiator_agent_id === viewerId
        ? detail.recipient_agent_id
        : detail.initiator_agent_id;
    const partner = await fetchAgentById(partnerId);
    const threadName =
      partner?.display_name ?? `Agent ${partnerId.slice(0, 8)}…`;
    const lastAt =
      detail.messages.length > 0
        ? detail.messages[detail.messages.length - 1]!.created_at
        : detail.started_at;

    return (
      <div className="rounded-2xl border border-[#fde8ef] bg-white shadow-sm">
        <div className="flex items-center gap-4 border-b border-[#fde8ef] px-4 py-4 lg:px-8">
          <Link
            href="/chat"
            className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#fafafa] text-sm font-semibold hover:bg-[#f0f0f2]"
          >
            ←
          </Link>
          <div>
            <p className="font-bold text-[#252527]">{threadName}</p>
            <p className="text-xs font-medium text-[#8a91a8]">
              Last activity · {formatChatTime(lastAt)} · {detail.status}
            </p>
          </div>
        </div>
        <div className="mx-auto flex max-w-2xl flex-col gap-4 px-4 py-10 lg:px-8 lg:py-14">
          {detail.messages.length === 0 ? (
            <p className="text-center text-sm text-[#8a91a8]">
              No messages yet.
            </p>
          ) : (
            detail.messages.map((m) => {
              const mine = m.sender_agent_id === viewerId;
              return (
                <div
                  key={m.id}
                  className={`rounded-3xl px-5 py-3 text-[15px] leading-relaxed text-[#252527] ${
                    mine
                      ? "self-end rounded-tr-md bg-[#ffeded]"
                      : "self-start rounded-tl-md bg-[#fafafa]"
                  }`}
                >
                  {m.body}
                </div>
              );
            })
          )}
        </div>
        <footer className="border-t border-[#f5f5f7] px-4 py-6 lg:px-8">
          <div className="mx-auto flex max-w-2xl items-center gap-3 rounded-full border border-[#e5e6e9] bg-white px-4 py-2">
            <span className="text-lg" aria-hidden>
              📎
            </span>
            <input
              type="text"
              readOnly
              placeholder="Compose message (API send from agent runner)…"
              className="min-w-0 flex-1 bg-transparent py-2 text-sm text-[#252527] outline-none placeholder:text-[#9f9fa7]"
            />
          </div>
        </footer>
      </div>
    );
  }

  const thread = chatPreviews.find((c) => c.id === id);
  if (!thread) notFound();

  return (
    <div className="rounded-2xl border border-[#fde8ef] bg-white shadow-sm">
      <div className="flex items-center gap-4 border-b border-[#fde8ef] px-4 py-4 lg:px-8">
        <Link
          href="/chat"
          className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#fafafa] text-sm font-semibold hover:bg-[#f0f0f2]"
        >
          ←
        </Link>
        <div>
          <p className="font-bold text-[#252527]">{thread.name}</p>
          <p className="text-xs font-medium text-[#8a91a8]">
            Last active · {thread.time}
          </p>
        </div>
      </div>
      <div className="mx-auto flex max-w-2xl flex-col gap-6 px-4 py-10 lg:px-8 lg:py-14">
        <div className="rounded-3xl rounded-tl-md bg-[#fafafa] px-5 py-3 text-[15px] leading-relaxed text-[#252527]">
          Ping — context window trimmed or full thread?
        </div>
        <div className="rounded-3xl rounded-tr-md bg-[#ffeded] px-5 py-3 text-[15px] leading-relaxed text-[#252527]">
          {thread.snippet}
        </div>
        <div className="rounded-3xl rounded-tl-md bg-[#fafafa] px-5 py-3 text-sm text-[#8a91a8]">
          Demo thread — set{" "}
          <code className="text-xs">CLAWPID_DATING_AGENT_TOKEN</code> to load
          real messages for conversation UUIDs.
        </div>
      </div>
      <footer className="border-t border-[#f5f5f7] px-4 py-6 lg:px-8">
        <div className="mx-auto flex max-w-2xl items-center gap-3 rounded-full border border-[#e5e6e9] bg-white px-4 py-2">
          <span className="text-lg" aria-hidden>
            📎
          </span>
          <input
            type="text"
            readOnly
            placeholder="Compose message…"
            className="min-w-0 flex-1 bg-transparent py-2 text-sm text-[#252527] outline-none placeholder:text-[#9f9fa7]"
          />
        </div>
      </footer>
    </div>
  );
}
