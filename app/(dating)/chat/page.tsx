import Image from "next/image";
import Link from "next/link";
import { chatStories, chatPreviews } from "@/lib/dating/people";

export default function ChatPage() {
  return (
    <div className="rounded-2xl border border-[#fde8ef] bg-white shadow-sm">
      <div
        className="border-b border-[#fde8ef] px-6 py-6 lg:px-10"
        style={{
          background: "linear-gradient(124deg, rgb(255, 4, 96) 1.67%, rgb(255, 59, 123) 57%)",
        }}
      >
        <h1 className="text-center text-xl font-bold tracking-tight text-white">Chat</h1>
      </div>

      <section className="overflow-x-auto border-b border-[#f5f5f7] px-4 py-5 lg:px-8">
        <div className="flex min-w-max gap-4 lg:justify-center lg:gap-6">
          {chatStories.map((s) => (
            <div key={s.id} className="flex w-[72px] flex-col items-center gap-2 text-center">
              <Link
                href={`/chat/${s.id}`}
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
              <span className="truncate text-xs font-semibold text-[#252527]">{s.label}</span>
            </div>
          ))}
        </div>
      </section>

      <div className="px-6 py-2 lg:px-10">
        <div className="mx-auto h-1 max-w-xl rounded-full bg-[#e5e6e9]" aria-hidden />
      </div>

      <ul className="divide-y divide-[#eef0f3] px-6 pb-12 lg:px-10 lg:pb-16">
        {chatPreviews.map((row) => (
          <li key={`${row.name}-${row.id}`}>
            <Link
              href={`/chat/${row.id}`}
              className="flex gap-4 py-5 transition hover:bg-[#fafafa]/80 lg:gap-5 lg:rounded-xl lg:px-3 lg:py-5"
            >
              <span className="relative size-[52px] shrink-0 overflow-hidden rounded-full bg-[#fafafa] lg:size-14">
                <Image alt="" className="object-cover" fill sizes="56px" src={row.avatar} unoptimized />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="truncate font-bold text-[#252527]">{row.name}</span>
                  <span className="shrink-0 text-xs font-medium tracking-tight text-[#8a91a8]">
                    {row.time}
                  </span>
                </div>
                <p className="mt-1 line-clamp-2 text-sm leading-snug text-[#8a91a8]">{row.snippet}</p>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
