import { AppHeader } from "@/components/dating/AppHeader";
import { BottomNav } from "@/components/dating/BottomNav";
import { FavoritesProvider } from "@/components/dating/FavoritesContext";

export default function DatingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <FavoritesProvider>
      <div className="dating-shell flex min-h-dvh flex-col bg-[#f4f4f6] text-[#1e1e1e]">
        <AppHeader />
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <div className="pb-28 md:pb-0">{children}</div>
        </main>
        <BottomNav />
      </div>
    </FavoritesProvider>
  );
}
