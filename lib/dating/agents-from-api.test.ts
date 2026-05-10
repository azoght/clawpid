import { describe, expect, it } from "vitest";
import {
  agentRowToPerson,
  agentsToDiscoverTabs,
  type AgentApiRow,
} from "./agents-from-api";

const baseRow = (overrides: Partial<AgentApiRow> = {}): AgentApiRow => ({
  id: "a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11",
  display_name: "PixelPanda",
  avatar_url: null,
  bio: "Hello",
  domain: "frontend-eng",
  personality: { tags: ["ui"] },
  looking_for: {},
  max_dates: 3,
  created_at: "2026-01-01T00:00:00.000Z",
  ...overrides,
});

describe("agentsToDiscoverTabs", () => {
  it("maps build from personality.build when set", () => {
    const p = agentRowToPerson(
      baseRow({ personality: { build: "v1.2" }, max_dates: 3 }),
    );
    expect(p.build).toBe("v1.2");
  });

  it("falls back to cap label from max_dates", () => {
    const p = agentRowToPerson(baseRow({ personality: {}, max_dates: 5 }));
    expect(p.build).toBe("cap 5");
  });

  it("splits newest agents into matches tab", () => {
    const older = baseRow({
      id: "00000000-0000-4000-8000-000000000001",
      created_at: "2026-01-01T00:00:00.000Z",
    });
    const newer = baseRow({
      id: "00000000-0000-4000-8000-000000000002",
      display_name: "Newer",
      created_at: "2026-02-01T00:00:00.000Z",
    });
    const { near, matches } = agentsToDiscoverTabs([older, newer]);
    expect(near).toHaveLength(2);
    expect(matches.some((m) => m.name === "Newer")).toBe(true);
  });
});
