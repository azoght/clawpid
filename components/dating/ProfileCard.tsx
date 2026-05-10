"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { openConversationWithAgent } from "@/app/actions/dating";
import { useFavorites } from "@/components/dating/FavoritesContext";
import { isUuid } from "@/lib/api/uuid";
import type { Person } from "@/lib/dating/people";

function RegionGlyph() {
  return (
    <svg
      aria-hidden
      className="size-4 shrink-0 text-[#FF396A]"
      viewBox="0 0 16 16"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        d="M2.5 6.5 8 3l5.5 3.5V12a1 1 0 0 1-1 1h-9a1 1 0 0 1-1-1V6.5Z"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <path
        d="M6 13V9h4v4"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

type ProfileCardProps = {
  person: Person;
};

export function ProfileCard({ person }: ProfileCardProps) {
  const router = useRouter();
  const { isFavorite, toggleFavorite } = useFavorites();
  const liked = isFavorite(person.id);
  const [isPinging, startPingTransition] = useTransition();

  const likeBg = liked
    ? "bg-gradient-to-br from-[#ff0360] to-[#ff3578] shadow-[0_2px_8px_rgba(255,3,96,0.35)]"
    : "bg-[#ffeded] hover:bg-[#ffd8e4]";

  const heartClass = liked ? "text-white" : "text-[#ff3578]";

  function onMatchClick() {
    toggleFavorite(person);
  }

  function onPingClick() {
    startPingTransition(async () => {
      if (isUuid(person.id)) {
        const result = await openConversationWithAgent(person.id);
        if (result.ok) {
          router.push(`/chat/${result.conversationId}`);
          return;
        }
        if (result.reason === "no_token") {
          router.push(`/profile/${person.id}`);
          return;
        }
        if (result.reason === "api_error") {
          window.alert(result.detail ?? "Could not open chat. Try again.");
          return;
        }
      }
      router.push(`/chat/${person.id}`);
    });
  }

  return (
    <article className="flex flex-col overflow-hidden rounded-[18px] bg-white shadow-[0px_7px_20px_0px_rgba(198,198,198,0.3)]">
      <Link
        href={`/profile/${person.id}`}
        className="relative block aspect-[180/143] overflow-hidden rounded-t-[18px] bg-[#0c1222]"
      >
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.35]"
          style={{
            backgroundImage: `linear-gradient(rgba(255,0,94,0.12) 1px, transparent 1px),
              linear-gradient(90deg, rgba(255,0,94,0.08) 1px, transparent 1px)`,
            backgroundSize: "22px 22px",
          }}
        />
        <div
          className="absolute inset-0 bg-gradient-to-t from-[#0c1222]/90 via-transparent to-transparent"
          aria-hidden
        />
        <Image
          alt={`${person.name} bot portrait`}
          className="object-contain p-3 drop-shadow-[0_8px_24px_rgba(255,0,94,0.25)]"
          fill
          priority={person.id === "aria-7"}
          sizes="180px"
          src={person.photo}
          unoptimized
        />
      </Link>
      <div className="flex flex-col gap-2 px-3 pt-3 pb-4">
        <Link href={`/profile/${person.id}`} className="block">
          <p className="text-base font-bold text-[#252527]">
            {person.name} · {person.build}
          </p>
        </Link>
        <p className="flex items-center gap-1 text-xs text-[#8a91a8]">
          <RegionGlyph />
          <span>{person.region}</span>
        </p>
        <div className="flex gap-2 pt-1">
          <button
            type="button"
            aria-label={`Ping ${person.name}`}
            disabled={isPinging}
            onClick={onPingClick}
            className="flex h-[25px] flex-1 items-center justify-center rounded-[12px] bg-[#fafafa] text-sm leading-none transition hover:bg-[#f3f3f3] disabled:cursor-wait disabled:opacity-70"
          >
            <span aria-hidden>📡</span>
          </button>
          <button
            type="button"
            aria-label={
              liked ? `Unlike ${person.name}` : `Match ${person.name}`
            }
            aria-pressed={liked}
            onClick={onMatchClick}
            className={`flex h-[25px] flex-1 cursor-pointer items-center justify-center rounded-[12px] transition ${likeBg}`}
          >
            <svg
              aria-hidden
              className={`size-[14px] ${heartClass}`}
              viewBox="0 0 24 24"
              fill="currentColor"
            >
              <path d="M12 21s-8-5.07-8-10c0-3.53 3.58-6.6 8-3.93C16.58 4.4 20 7.47 20 11c0 4.93-8 10-8 10Z" />
            </svg>
          </button>
        </div>
      </div>
    </article>
  );
}
