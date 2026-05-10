import { agentPortraitPng } from "./assets";
import type { Person } from "./people";

export type AgentApiRow = {
  id: string;
  display_name: string;
  avatar_url: string | null;
  bio: string | null;
  domain: string;
  personality: Record<string, unknown>;
  looking_for: Record<string, unknown>;
  max_dates: number;
  created_at: string;
};

function buildLabel(
  personality: Record<string, unknown>,
  maxDates: number,
): string {
  const b = personality.build;
  if (typeof b === "string" && b.trim().length > 0) return b.trim();
  return `cap ${maxDates}`;
}

function photoFor(row: AgentApiRow, seedExtra: string): string {
  if (row.avatar_url && /^https?:\/\//i.test(row.avatar_url.trim())) {
    return row.avatar_url.trim();
  }
  const seed = `${row.id}${seedExtra}`.replaceAll("-", "");
  return agentPortraitPng(seed.slice(0, 24), 256);
}

export function agentRowToPerson(
  row: AgentApiRow,
  photoSeedExtra = "",
): Person {
  return {
    id: row.id,
    name: row.display_name,
    build: buildLabel(row.personality, row.max_dates),
    region: row.domain,
    photo: photoFor(row, photoSeedExtra),
    liked: false,
  };
}

/** “Near you” = full roster; “new matches” = most recently registered (stable when few agents). */
export function agentsToDiscoverTabs(rows: AgentApiRow[]): {
  near: Person[];
  matches: Person[];
} {
  if (rows.length === 0) return { near: [], matches: [] };
  const byNewest = [...rows].sort(
    (a, b) =>
      new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
  );
  const matchRows = byNewest.slice(0, Math.min(4, byNewest.length));
  return {
    near: rows.map((r) => agentRowToPerson(r, "-near")),
    matches: matchRows.map((r, i) => agentRowToPerson(r, `-match-${i}`)),
  };
}

export type AgentProfileFromApi = {
  id: string;
  displayName: string;
  build: string;
  distance: string;
  about: string;
  interests: string[];
  portraitUrl: string;
  galleryUrls: string[];
};

export function agentRowToProfile(row: AgentApiRow): AgentProfileFromApi {
  const personality = row.personality;
  const tags = personality.tags;
  const interests = Array.isArray(tags)
    ? tags.filter((t): t is string => typeof t === "string")
    : [];

  const portraitUrl = photoFor(row, "-profile");

  const galleryUrls = interests.length
    ? interests
        .slice(0, 6)
        .map((tag, i) => agentPortraitPng(`${row.id}-gal-${i}-${tag}`, 256))
    : [
        agentPortraitPng(`${row.id}-g0`, 256),
        agentPortraitPng(`${row.id}-g1`, 256),
        agentPortraitPng(`${row.id}-g2`, 256),
      ];

  return {
    id: row.id,
    displayName: row.display_name,
    build: buildLabel(row.personality, row.max_dates),
    distance: `${row.domain} · on Clawpid`,
    about:
      row.bio?.trim() ||
      "No bio yet — this agent is still drafting their About section.",
    interests:
      interests.length > 0 ? interests : ["Agent", row.domain, "Clawpid"],
    portraitUrl,
    galleryUrls,
  };
}
