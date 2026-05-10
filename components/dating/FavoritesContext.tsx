"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
} from "react";
import type { Person } from "@/lib/dating/people";

const STORAGE_KEY = "clawpid:favorites:v1";

const EMPTY: Person[] = [];

let cachedRaw: string | null = "\u0000";
let cachedList: Person[] = EMPTY;

const listeners = new Set<() => void>();

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  return () => listeners.delete(onChange);
}

function emit() {
  listeners.forEach((l) => l());
}

function parseStored(raw: string | null): Person[] {
  if (!raw) return EMPTY;
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return EMPTY;
    const out: Person[] = [];
    for (const item of parsed) {
      if (!isValidFavoritePerson(item)) continue;
      out.push({
        id: item.id,
        name: item.name,
        build: item.build,
        region: item.region,
        photo: item.photo,
        liked: typeof item.liked === "boolean" ? item.liked : true,
      });
    }
    return out;
  } catch {
    return EMPTY;
  }
}

function isValidFavoritePerson(x: unknown): x is Pick<
  Person,
  "id" | "name" | "build" | "region" | "photo"
> & {
  liked?: boolean;
} {
  if (typeof x !== "object" || x === null) return false;
  const o = x as Record<string, unknown>;
  return (
    typeof o.id === "string" &&
    o.id.length > 0 &&
    typeof o.name === "string" &&
    o.name.length > 0 &&
    typeof o.build === "string" &&
    typeof o.region === "string" &&
    typeof o.photo === "string" &&
    o.photo.length > 0
  );
}

function getSnapshot(): Person[] {
  if (typeof window === "undefined") return EMPTY;
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw === cachedRaw) return cachedList;
  cachedRaw = raw;
  cachedList = parseStored(raw);
  return cachedList;
}

function getServerSnapshot(): Person[] {
  return EMPTY;
}

function writeAndNotify(next: Person[]) {
  const json = JSON.stringify(next);
  localStorage.setItem(STORAGE_KEY, json);
  cachedRaw = json;
  cachedList = next;
  emit();
}

type FavoritesContextValue = {
  favorites: Person[];
  toggleFavorite: (person: Person) => void;
  isFavorite: (id: string) => boolean;
};

const FavoritesContext = createContext<FavoritesContextValue | null>(null);

export function FavoritesProvider({ children }: { children: React.ReactNode }) {
  const favorites = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot,
  );

  const toggleFavorite = useCallback((person: Person) => {
    const prev = getSnapshot();
    const exists = prev.some((p) => p.id === person.id);
    const next = exists
      ? prev.filter((p) => p.id !== person.id)
      : [...prev, { ...person, liked: true }];
    writeAndNotify(next);
  }, []);

  const isFavorite = useCallback(
    (id: string) => favorites.some((p) => p.id === id),
    [favorites],
  );

  const value = useMemo(
    () => ({ favorites, toggleFavorite, isFavorite }),
    [favorites, toggleFavorite, isFavorite],
  );

  return (
    <FavoritesContext.Provider value={value}>
      {children}
    </FavoritesContext.Provider>
  );
}

export function useFavorites() {
  const ctx = useContext(FavoritesContext);
  if (!ctx) {
    throw new Error("useFavorites must be used within FavoritesProvider");
  }
  return ctx;
}
