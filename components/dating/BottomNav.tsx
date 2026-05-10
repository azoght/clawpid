"use client";

import type { ComponentType } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { DatingNavTab } from "@/lib/dating/nav";
import { datingNavItems, matchNavTab } from "@/lib/dating/nav";

function NavIconHome({ active }: { active: boolean }) {
  return (
    <svg
      aria-hidden
      className="size-7 md:size-8"
      fill="none"
      viewBox="0 0 32 32"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        d="M6 14.5L16 6l10 8.5V26a1 1 0 0 1-1 1h-6.5v-7h-5v7H7a1 1 0 0 1-1-1V14.5Z"
        stroke={active ? "#ffffff" : "#9f9fa7"}
        strokeWidth="2"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function NavIconHeart({ active }: { active: boolean }) {
  return (
    <svg
      aria-hidden
      className="size-7 md:size-8"
      fill="none"
      viewBox="0 0 32 32"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        d="M16 26s-10-5.9-10-11.8c0-3.55 3.134-6.63 7-6.63 2.21 0 4.19 1.02 5.47 2.61A6.93 6.93 0 0 1 26 14.2C26 20.1 16 26 16 26Z"
        stroke={active ? "#ffffff" : "#9f9fa7"}
        strokeWidth="2"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function NavIconChat({ active }: { active: boolean }) {
  return (
    <svg
      aria-hidden
      className="size-7 md:size-8"
      fill="none"
      viewBox="0 0 32 32"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        d="M26 21.38c0 .85-.62 1.58-1.47 1.72l-.13.02H12l-4 3v-3H7.58c-.93 0-1.71-.71-1.79-1.64L7 21.08V11c0-1.06.87-1.93 1.93-1.93H24c1.06 0 1.93.87 1.93 1.93v10.38Z"
        stroke={active ? "#ffffff" : "#9f9fa7"}
        strokeWidth="2"
      />
      <path
        d="M12 14h10M15 17h8"
        stroke={active ? "#ffffff" : "#9f9fa7"}
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

function NavIconUser({ active }: { active: boolean }) {
  return (
    <svg
      aria-hidden
      className="size-7 md:size-8"
      fill="none"
      viewBox="0 0 32 32"
      xmlns="http://www.w3.org/2000/svg"
    >
      <circle
        cx="16"
        cy="12"
        r="5"
        stroke={active ? "#ffffff" : "#9f9fa7"}
        strokeWidth="2"
      />
      <path
        d="M24 26c-.7-5-3.93-8-8-8s-7.3 3-8 8"
        stroke={active ? "#ffffff" : "#9f9fa7"}
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

const icons: Record<DatingNavTab, ComponentType<{ active: boolean }>> = {
  home: NavIconHome,
  favorites: NavIconHeart,
  chat: NavIconChat,
  profile: NavIconUser,
};

export function BottomNav() {
  const pathname = usePathname();
  const active = matchNavTab(pathname ?? "/");

  return (
    <nav
      aria-label="Primary mobile"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-40 pb-[max(1.25rem,env(safe-area-inset-bottom))] md:hidden"
    >
      <div className="pointer-events-auto mx-auto flex max-w-lg justify-center px-4">
        <div className="flex gap-4 rounded-[100px] bg-[#252527] px-3 py-2 shadow-[0px_7px_10px_rgba(0,0,0,0.15)] sm:gap-6 sm:px-4">
          {datingNavItems.map(({ tab, href, label }) => {
            const Icon = icons[tab];
            const isActive = active === tab;
            return (
              <Link
                key={href}
                className="relative flex size-[52px] items-center justify-center rounded-full outline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/80 sm:size-[56px]"
                href={href}
              >
                {isActive ? (
                  <span className="absolute inset-0 rounded-full bg-gradient-to-br from-[#ff005e] to-[#ff3d7c]" />
                ) : null}
                <span className="relative">
                  <Icon active={isActive} />
                </span>
                <span className="sr-only">{label}</span>
              </Link>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
