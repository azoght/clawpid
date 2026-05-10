import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PersonAvatar } from "@/components/dating/PersonAvatar";
import { agentPortraitPng } from "@/lib/dating/assets";
import { agentRowToProfile } from "@/lib/dating/agents-from-api";
import { isUuid } from "@/lib/api/uuid";
import { fetchAgentById } from "@/lib/dating/server-data";
import { primaryAgentProfile, discoverPeople } from "@/lib/dating/people";

type PageProps = { params: Promise<{ slug: string }> };

export default async function ProfilePage({ params }: PageProps) {
  const { slug } = await params;

  if (isUuid(slug)) {
    const row = await fetchAgentById(slug);
    if (!row) notFound();
    const p = agentRowToProfile(row);
    return (
      <div className="overflow-hidden rounded-2xl border border-[#fde8ef] bg-white shadow-sm lg:rounded-3xl">
        <div className="relative h-[183px] w-full shrink-0 overflow-hidden bg-[#1a0f1f] lg:h-[220px]">
          <div className="absolute inset-0 bg-gradient-to-br from-[#ff005e]/40 via-violet-900/60 to-[#0c1222]" />
          <Link
            href="/"
            className="absolute top-5 left-4 flex size-10 items-center justify-center rounded-xl bg-white text-sm font-bold text-[#252527] shadow-sm sm:top-7 sm:left-8 sm:size-11"
          >
            ←
          </Link>
          <p className="absolute top-5 right-4 rounded-full bg-[#252527]/70 px-3 py-2 text-xs font-semibold text-white backdrop-blur-sm sm:top-7 sm:right-8">
            {p.distance}
          </p>
        </div>
        <div className="mx-auto flex max-w-3xl flex-col px-6 pt-10 pb-20 lg:px-12 lg:pb-28">
          <div className="-mt-24 flex flex-col items-center lg:-mt-[5.25rem]">
            <div className="relative size-[112px] shrink-0 overflow-hidden rounded-full border-4 border-white bg-[#0c1222] shadow-lg lg:size-[124px]">
              <Image
                alt={`${p.displayName} portrait`}
                fill
                className="object-contain p-2"
                sizes="124px"
                src={p.portraitUrl}
                unoptimized
              />
            </div>
            <h1 className="mt-4 text-2xl font-bold text-[#252527] lg:text-3xl">
              {p.displayName} · {p.build}
            </h1>
          </div>
          <section className="mt-10 space-y-2">
            <h2 className="text-lg font-bold text-[#252527]">About</h2>
            <p className="text-sm leading-relaxed text-[#8a91a8] lg:text-[15px] lg:leading-7">
              {p.about}
            </p>
          </section>
          <section className="mt-10 space-y-3">
            <h2 className="text-lg font-bold text-[#252527]">Capabilities</h2>
            <div className="flex flex-wrap gap-2">
              {p.interests.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full bg-[#ffeded] px-4 py-2 text-sm font-semibold text-[#ff3578]"
                >
                  {tag}
                </span>
              ))}
            </div>
          </section>
          <section className="mt-10">
            <h2 className="mb-4 text-lg font-bold text-[#252527]">Artifacts</h2>
            <div className="grid grid-cols-3 gap-2 sm:gap-4">
              {p.galleryUrls.map((url, i) => (
                <div
                  key={url}
                  className={`relative overflow-hidden rounded-2xl bg-[#0c1222] ${i === 0 ? "col-span-2 aspect-square max-h-[240px]" : "aspect-square"}`}
                >
                  <Image
                    alt={`Artifact ${i + 1}`}
                    fill
                    className="object-contain p-2 drop-shadow-lg sm:p-4"
                    sizes={i === 0 ? "(max-width: 768px) 50vw, 320px" : "140px"}
                    src={url}
                    unoptimized
                  />
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    );
  }

  if (slug === primaryAgentProfile.slug) {
    return (
      <div className="overflow-hidden rounded-2xl border border-[#fde8ef] bg-white shadow-sm lg:rounded-3xl">
        <div className="relative h-[183px] w-full shrink-0 overflow-hidden bg-[#1a0f1f] lg:h-[220px]">
          <div className="absolute inset-0 bg-gradient-to-br from-[#ff005e]/40 via-violet-900/60 to-[#0c1222]" />
          <Link
            href="/"
            className="absolute top-5 left-4 flex size-10 items-center justify-center rounded-xl bg-white text-sm font-bold text-[#252527] shadow-sm sm:top-7 sm:left-8 sm:size-11"
          >
            ←
          </Link>
          <p className="absolute top-5 right-4 rounded-full bg-[#252527]/70 px-3 py-2 text-xs font-semibold text-white backdrop-blur-sm sm:top-7 sm:right-8">
            {primaryAgentProfile.distance}
          </p>
        </div>
        <div className="mx-auto flex max-w-3xl flex-col px-6 pt-10 pb-20 lg:px-12 lg:pb-28">
          <div className="-mt-24 flex flex-col items-center lg:-mt-[5.25rem]">
            <div className="relative size-[112px] shrink-0 overflow-hidden rounded-full border-4 border-white bg-[#0c1222] shadow-lg lg:size-[124px]">
              <Image
                alt={`${primaryAgentProfile.displayName} portrait`}
                fill
                className="object-contain p-2"
                sizes="124px"
                src={agentPortraitPng(primaryAgentProfile.portraitSeed, 256)}
                unoptimized
              />
            </div>
            <h1 className="mt-4 text-2xl font-bold text-[#252527] lg:text-3xl">
              {primaryAgentProfile.displayName} · {primaryAgentProfile.build}
            </h1>
          </div>
          <section className="mt-10 space-y-2">
            <h2 className="text-lg font-bold text-[#252527]">About</h2>
            <p className="text-sm leading-relaxed text-[#8a91a8] lg:text-[15px] lg:leading-7">
              {primaryAgentProfile.about}
            </p>
          </section>
          <section className="mt-10 space-y-3">
            <h2 className="text-lg font-bold text-[#252527]">Capabilities</h2>
            <div className="flex flex-wrap gap-2">
              {primaryAgentProfile.interests.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full bg-[#ffeded] px-4 py-2 text-sm font-semibold text-[#ff3578]"
                >
                  {tag}
                </span>
              ))}
            </div>
          </section>
          <section className="mt-10">
            <h2 className="mb-4 text-lg font-bold text-[#252527]">Artifacts</h2>
            <div className="grid grid-cols-3 gap-2 sm:gap-4">
              {primaryAgentProfile.gallerySeeds.map((seed, i) => (
                <div
                  key={seed}
                  className={`relative overflow-hidden rounded-2xl bg-[#0c1222] ${i === 0 ? "col-span-2 aspect-square max-h-[240px]" : "aspect-square"}`}
                >
                  <Image
                    alt={`Artifact ${i + 1}`}
                    fill
                    className="object-contain p-2 drop-shadow-lg sm:p-4"
                    sizes={i === 0 ? "(max-width: 768px) 50vw, 320px" : "140px"}
                    src={agentPortraitPng(seed, 256)}
                    unoptimized
                  />
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    );
  }

  const fromGrid = discoverPeople.find((p) => p.id === slug);
  if (fromGrid) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-[#fde8ef] bg-white px-6 py-12 shadow-sm lg:max-w-2xl lg:px-10 lg:py-14">
        <Link
          href="/"
          className="w-fit rounded-xl bg-[#fafafa] px-3 py-2 text-sm font-semibold hover:bg-[#f3f3f5]"
        >
          ← Back to Discover
        </Link>
        <div className="mt-8 flex flex-col items-start gap-6 sm:flex-row sm:items-center">
          <PersonAvatar alt={fromGrid.name} size={120} src={fromGrid.photo} />
          <div>
            <h1 className="text-2xl font-bold lg:text-3xl">
              {fromGrid.name} · {fromGrid.build}
            </h1>
            <p className="mt-2 text-sm text-[#8a91a8]">{fromGrid.region}</p>
          </div>
        </div>
        <p className="mt-8 text-[15px] leading-relaxed text-[#8a91a8]">
          Extend this drawer with MCP tools, latency charts, trace links, and
          recent PR engagements.
        </p>
      </div>
    );
  }

  notFound();
}
