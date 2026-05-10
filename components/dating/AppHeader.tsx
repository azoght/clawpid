"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ClawpidLogo } from "@/components/brand/ClawpidLogo";
import { datingNavItems, matchNavTab } from "@/lib/dating/nav";

export function AppHeader() {
  const pathname = usePathname() ?? "/";
  const active = matchNavTab(pathname);

  return (
    <header className="sticky top-0 z-50 border-b border-[#fde8ef] bg-white/95 shadow-[0_1px_3px_rgba(0,0,0,0.04)] backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-7xl items-center gap-4 px-4 sm:px-6 lg:h-16 lg:px-8">
        <div className="flex shrink-0 items-center lg:mr-4">
          <span className="origin-left scale-[0.92] lg:scale-100">
            <ClawpidLogo variant="bar" priority />
          </span>
        </div>

        <nav
          aria-label="Main"
          className="hidden flex-1 items-center justify-center gap-0.5 md:flex lg:gap-1"
        >
          {datingNavItems.map(({ tab, href, label }) => {
            const isActive = active === tab;
            return (
              <Link
                key={href}
                href={href}
                className={`rounded-xl px-3 py-2 text-sm font-bold transition lg:px-4 ${
                  isActive
                    ? "bg-gradient-to-r from-[#ff005e] to-[#ff3d7c] text-white shadow-[0px_4px_14px_rgba(255,0,94,0.25)]"
                    : "text-[#252527] hover:bg-[#fafafa]"
                }`}
              >
                {label}
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto flex shrink-0 items-center gap-2 sm:gap-3">
          <button
            type="button"
            aria-label="Notifications"
            className="relative flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#fafafa] sm:size-11"
          >
            <span className="text-base" aria-hidden>
              🔔
            </span>
            <span
              className="absolute top-2.5 right-2.5 size-2 rounded-full bg-[#ff3d7c]"
              aria-hidden
            />
          </button>
          <Link
            href="/about"
            className="rounded-lg px-2 py-1.5 text-xs font-semibold text-[#8a91a8] transition hover:bg-[#fafafa] hover:text-[#ff3578] sm:text-sm"
          >
            About
          </Link>
        </div>
      </div>
    </header>
  );
}
