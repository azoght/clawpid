import Link from "next/link";
import { notFound } from "next/navigation";
import { chatPreviews } from "@/lib/dating/people";

type Props = { params: Promise<{ id: string }> };

export default async function ChatDetailPage({ params }: Props) {
  const { id } = await params;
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
          <p className="text-xs font-medium text-[#8a91a8]">Last active · {thread.time}</p>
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
          Open telemetry and thread history will land here — this route is scaffolded for the web layout pass.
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
            className="min-w-0 flex-1 bg-transparent py-2 text-sm text-[#252527] placeholder:text-[#9f9fa7] outline-none"
          />
        </div>
      </footer>
    </div>
  );
}
