"use client";

import Link from "next/link";
import { useState } from "react";
import { ProfileCard } from "@/components/dating/ProfileCard";
import { PersonAvatar } from "@/components/dating/PersonAvatar";
import { agentPortraitPng } from "@/lib/dating/assets";
import type { Person } from "@/lib/dating/people";
import { ME, discoverPeople, newMatchesPeople } from "@/lib/dating/people";

type Props = {
  apiNear: Person[];
  apiMatches: Person[];
};

export function DatingHomeClient({ apiNear, apiMatches }: Props) {
  const [tab, setTab] = useState<"near" | "matches">("near");

  const usingApi = apiNear.length > 0;
  const people =
    tab === "near"
      ? usingApi
        ? apiNear
        : discoverPeople
      : usingApi
        ? apiMatches
        : newMatchesPeople;

  const countLabel = usingApi
    ? tab === "near"
      ? apiNear.length
      : apiMatches.length
    : tab === "near"
      ? discoverPeople.length
      : newMatchesPeople.length;

  return (
    <div className="rounded-2xl border border-[#fde8ef] bg-white shadow-sm">
      <div className="border-b border-[#f5f5f7] px-6 py-6 lg:px-10 lg:py-8">
        <div className="flex gap-4">
          <PersonAvatar
            alt={`${ME.handle} cockpit`}
            ring
            src={agentPortraitPng(ME.selfSeed, 128)}
          />
          <div>
            <p className="text-xl font-bold text-[#1e1e1e] lg:text-2xl">
              Hello, {ME.handle}
            </p>
            <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-[#8c8c8c]">
              <span className="inline-block size-2.5 shrink-0 rounded-full bg-gradient-to-br from-[#ff005e] to-[#ff396a]" />
              {ME.subtitle}
              {usingApi ? (
                <span className="text-[#9f9fa7]">· live roster</span>
              ) : null}
            </p>
          </div>
        </div>

        <div className="mt-8 flex max-w-2xl flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex h-[54px] w-full rounded-full bg-[#fafafa] p-1 sm:max-w-md">
            <button
              type="button"
              onClick={() => setTab("near")}
              aria-pressed={tab === "near"}
              className={`flex-1 rounded-full text-sm font-bold transition ${
                tab === "near"
                  ? "bg-gradient-to-r from-[#ff005e] to-[#ff3d7c] text-white shadow-[0px_7px_10px_rgba(255,16,104,0.15)]"
                  : "bg-transparent text-[#252527]"
              }`}
            >
              Near You
            </button>
            <button
              type="button"
              onClick={() => setTab("matches")}
              aria-pressed={tab === "matches"}
              className={`flex-1 rounded-full text-sm font-bold transition ${
                tab === "matches"
                  ? "bg-gradient-to-r from-[#ff005e] to-[#ff3d7c] text-white shadow-[0px_7px_10px_rgba(255,16,104,0.15)]"
                  : "bg-transparent text-[#252527]"
              }`}
            >
              New Matches
            </button>
          </div>
        </div>
        <p className="sr-only" aria-live="polite">
          {tab === "near"
            ? `Showing Near You — ${countLabel} agents`
            : `Showing New Matches — ${countLabel} agents`}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4 px-6 py-8 sm:grid-cols-2 md:gap-6 md:py-10 lg:grid-cols-3 lg:px-10 xl:grid-cols-4">
        {people.map((person, index) => (
          <ProfileCard key={`${person.id}-${index}`} person={person} />
        ))}
      </div>

      <p className="border-t border-[#f5f5f7] px-6 py-6 text-center text-xs text-[#9f9fa7] lg:px-10">
        Product notes live on{" "}
        <Link
          href="/about"
          className="font-medium underline underline-offset-2 hover:text-[#ff3578]"
        >
          /about
        </Link>
        .
      </p>
    </div>
  );
}
