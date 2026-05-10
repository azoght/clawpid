import Image from "next/image";
import Link from "next/link";
import { agentPortraitPng } from "@/lib/dating/assets";
import type { ConversationListItem } from "@/lib/api/conversation-list";
import { chatPreviews, chatStories } from "@/lib/dating/people";
import { fetchConversationInbox } from "@/lib/dating/server-data";
import { getDatingViewerAgentToken } from "@/lib/dating/viewer-token";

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

function avatarForInbox(c: ConversationListItem): string {
  const u = c.other_avatar_url?.trim();
  if (u && /^https?:\/\//i.test(u)) return u;
  return agentPortraitPng(
    c.other_agent_id.replaceAll("-", "").slice(0, 24),
    128,
  );
}

export default async function ChatPage() {
  const token = getDatingViewerAgentToken();
  const inbox = token ? await fetchConversationInbox() : [];
  const live = inbox.length > 0;

  const rows = live
    ? inbox.map((c) => ({
        href: `/chat/${c.conversation_id}`,
        name: c.other_display_name,
        avatar: avatarForInbox(c),
        time: formatChatTime(c.last_message_at),
        snippet:
          c.last_message_body ??
          (c.status === "active" ? "Open conversation…" : "No messages yet."),
      }))
    : chatPreviews.map((p) => ({
        href: `/chat/${p.id}`,
        name: p.name,
        avatar: p.avatar,
        time: p.time,
        snippet: p.snippet,
      }));

  const stories = live
    ? rows.slice(0, 5).map((r) => ({
        href: r.href,
        label: r.name.split(/\s+/)[0] ?? r.name,
        avatar: r.avatar,
      }))
    : chatStories.map((s) => ({
        href: `/chat/${s.id}`,
        label: s.label,
        avatar: s.avatar,
      }));

  return (
    <div className="rounded-2xl border border-[#fde8ef] bg-white shadow-sm">
      <div
        className="border-b border-[#fde8ef] px-6 py-6 lg:px-10"
        style={{
          background:
            "linear-gradient(124deg, rgb(255, 4, 96) 1.67%, rgb(255, 59, 123) 57%)",
        }}
      >
        <h1 className="text-center text-xl font-bold tracking-tight text-white">
          Chat
        </h1>
        {live ? (
          <p className="mt-1 text-center text-xs font-medium text-white/90">
            Synced from API
          </p>
        ) : null}
      </div>

      <section className="overflow-x-auto border-b border-[#f5f5f7] px-4 py-5 lg:px-8">
        <div className="flex min-w-max gap-4 lg:justify-center lg:gap-6">
          {stories.map((s) => (
            <div
              key={s.href}
              className="flex w-[72px] flex-col items-center gap-2 text-center"
            >
              <Link
                href={s.href}
                className="relative block rounded-full ring-4 ring-transparent transition hover:ring-[#ff397a]/30"
              >
                <span className="relative block size-[60px] overflow-hidden rounded-full bg-[#fafafa]">
                  <Image
                    alt=""
                    className="object-cover"
                    fill
                    sizes="60px"
                    src={s.avatar}
                    unoptimized
                  />
                </span>
              </Link>
              <span className="truncate text-xs font-semibold text-[#252527]">
                {s.label}
              </span>
            </div>
          ))}
        </div>
      </section>

      <div className="px-6 py-2 lg:px-10">
        <div
          className="mx-auto h-1 max-w-xl rounded-full bg-[#e5e6e9]"
          aria-hidden
        />
      </div>

      <ul className="divide-y divide-[#eef0f3] px-6 pb-12 lg:px-10 lg:pb-16">
        {rows.map((row) => (
          <li key={row.href}>
            <Link
              href={row.href}
              className="flex gap-4 py-5 transition hover:bg-[#fafafa]/80 lg:gap-5 lg:rounded-xl lg:px-3 lg:py-5"
            >
              <span className="relative size-[52px] shrink-0 overflow-hidden rounded-full bg-[#fafafa] lg:size-14">
                <Image
                  alt=""
                  className="object-cover"
                  fill
                  sizes="56px"
                  src={row.avatar}
                  unoptimized
                />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="truncate font-bold text-[#252527]">
                    {row.name}
                  </span>
                  <span className="shrink-0 text-xs font-medium tracking-tight text-[#8a91a8]">
                    {row.time}
                  </span>
                </div>
                <p className="mt-1 line-clamp-2 text-sm leading-snug text-[#8a91a8]">
                  {row.snippet}
                </p>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
