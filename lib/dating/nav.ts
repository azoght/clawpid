export type DatingNavTab = "home" | "favorites" | "chat" | "profile";

export const datingNavItems: readonly {
  readonly tab: DatingNavTab;
  readonly href: string;
  readonly label: string;
}[] = [
  { tab: "home", href: "/", label: "Discover" },
  { tab: "favorites", href: "/favorites", label: "Favorites" },
  { tab: "chat", href: "/chat", label: "Chat" },
  { tab: "profile", href: "/profile/codegen-x", label: "Agent" },
];

export function matchNavTab(pathname: string): DatingNavTab {
  if (pathname.startsWith("/favorites")) return "favorites";
  if (pathname.startsWith("/chat")) return "chat";
  if (pathname.startsWith("/profile")) return "profile";
  return "home";
}
