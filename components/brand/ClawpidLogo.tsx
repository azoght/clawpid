import Image from "next/image";
import Link from "next/link";

const MASCOT = "/brand/clawpid-mascot.png";

const ALT =
  "Clawpid mascot: a friendly red crab as Cupid, with halo, wings, bow, and heart-shaped arrow";

type ClawpidLogoProps = {
  variant?: "bar" | "hero" | "badge";
  className?: string;
  priority?: boolean;
};

export function ClawpidLogo({
  variant = "bar",
  className = "",
  priority = false,
}: ClawpidLogoProps) {
  if (variant === "hero") {
    return (
      <div
        className={`relative mx-auto w-full max-w-[min(420px,100%)] px-4 ${className}`}
      >
        <div
          className="pointer-events-none absolute inset-[-8%_-20%_40%_-20%] rounded-full bg-[radial-gradient(circle,rgba(255,0,94,0.22)_0%,rgba(255,61,124,0.08)_42%,transparent_72%)] blur-2xl"
          aria-hidden
        />
        <div className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-[#fff0f6] via-white to-[#ffeded] p-8 shadow-[0_20px_56px_-24px_rgba(255,0,94,0.45)] ring-2 ring-[#ff397a]/15">
          <Image
            alt={ALT}
            className="h-auto w-full object-contain"
            height={1024}
            priority={priority}
            sizes="(max-width: 430px) 90vw, 420px"
            src={MASCOT}
            width={1024}
          />
        </div>
      </div>
    );
  }

  if (variant === "badge") {
    return (
      <div
        className={`relative size-11 shrink-0 overflow-hidden rounded-xl bg-gradient-to-br from-[#ffeded] to-white shadow-[0_6px_18px_-6px_rgba(255,0,94,0.4)] ring-2 ring-[#ff397a]/20 ${className}`}
      >
        <Image
          alt={ALT}
          className="object-cover object-top p-px"
          fill
          priority={priority}
          sizes="44px"
          src={MASCOT}
        />
      </div>
    );
  }

  return (
    <Link
      aria-label="Clawpid home"
      className={`relative flex h-[48px] w-[148px] items-center justify-center rounded-2xl bg-gradient-to-b from-[#fffafc] via-white to-[#ffeded] px-3 shadow-[0_8px_28px_-12px_rgba(255,0,94,0.35)] ring-2 ring-[#ff397a]/12 transition hover:ring-[#ff005e]/35 ${className}`}
      href="/"
    >
      <span className="relative h-[40px] w-full">
        <Image
          alt={ALT}
          className="object-contain"
          fill
          priority={priority}
          sizes="148px"
          src={MASCOT}
        />
      </span>
    </Link>
  );
}
