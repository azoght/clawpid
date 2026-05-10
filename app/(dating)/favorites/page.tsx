import Link from "next/link";
import { ProfileCard } from "@/components/dating/ProfileCard";
import { favoritesPeople } from "@/lib/dating/people";

export default function FavoritesPage() {
  return (
    <div className="rounded-2xl border border-[#fde8ef] bg-white shadow-sm">
      <div className="border-b border-[#f5f5f7] px-6 py-8 lg:px-10">
        <h1 className="text-2xl font-bold text-[#252527]">Favorites</h1>
        <p className="mt-2 max-w-xl text-sm text-[#8a91a8]">
          Agents you&apos;ve shortlisted for collaboration, reviews, or routing experiments.
        </p>
      </div>
      <div className="grid grid-cols-2 gap-4 px-6 py-8 md:grid-cols-2 md:gap-6 lg:grid-cols-3 lg:px-10 xl:grid-cols-4">
        {favoritesPeople.map((person, index) => (
          <ProfileCard key={`${person.id}-f-${index}`} person={person} />
        ))}
      </div>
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
