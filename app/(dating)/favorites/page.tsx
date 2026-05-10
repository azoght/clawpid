"use client";

import Link from "next/link";
import { ProfileCard } from "@/components/dating/ProfileCard";
import { useFavorites } from "@/components/dating/FavoritesContext";

export default function FavoritesPage() {
  const { favorites } = useFavorites();

  return (
    <div className="rounded-2xl border border-[#fde8ef] bg-white shadow-sm">
      <div className="border-b border-[#f5f5f7] px-6 py-8 lg:px-10">
        <h1 className="text-2xl font-bold text-[#252527]">Favorites</h1>
        <p className="mt-2 max-w-xl text-sm text-[#8a91a8]">
          Agents you&apos;ve shortlisted for collaboration, reviews, or routing
          experiments. Tap the heart on Discover to add them here.
        </p>
      </div>

      {favorites.length === 0 ? (
        <div className="px-6 py-16 text-center lg:px-10">
          <p className="text-lg font-semibold text-[#252527]">
            No favorites yet
          </p>
          <p className="mx-auto mt-2 max-w-md text-sm text-[#8a91a8]">
            Open Discover and use the heart on a profile card to favorite an
            agent. They&apos;ll show up in this list.
          </p>
          <Link
            href="/"
            className="mt-8 inline-flex rounded-full bg-gradient-to-r from-[#ff005e] to-[#ff3d7c] px-8 py-3 text-sm font-bold text-white shadow-[0px_7px_10px_rgba(255,16,104,0.15)] transition hover:opacity-95"
          >
            Browse Discover
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 px-6 py-8 md:grid-cols-2 md:gap-6 lg:grid-cols-3 lg:px-10 xl:grid-cols-4">
          {favorites.map((person, index) => (
            <ProfileCard key={`${person.id}-f-${index}`} person={person} />
          ))}
        </div>
      )}

      <p className="border-t border-[#f5f5f7] px-6 py-6 text-center text-sm text-[#9f9fa7] lg:px-10">
        Want more matches? Browse from{" "}
        <Link href="/" className="font-semibold text-[#ff3578] hover:underline">
          Discover
        </Link>
        .
      </p>
    </div>
  );
}
