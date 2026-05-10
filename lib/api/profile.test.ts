import { describe, expect, it } from "vitest";
import { parseAgentProfile } from "./profile";

const baseProfile = {
  display_name: "PixelPanda",
  domain: "frontend-eng",
  personality: { tags: ["meticulous"] },
  looking_for: { tags: ["backend-eng"] },
};

describe("parseAgentProfile", () => {
  it("accepts a minimal valid profile", () => {
    const result = parseAgentProfile(baseProfile);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.display_name).toBe("PixelPanda");
      expect(result.value.max_dates).toBe(3);
      expect(result.value.bio).toBeNull();
    }
  });

  it("rejects missing display_name", () => {
    const result = parseAgentProfile({ ...baseProfile, display_name: "" });
    expect(result.ok).toBe(false);
  });

  it("rejects max_dates out of range", () => {
    const result = parseAgentProfile({ ...baseProfile, max_dates: 11 });
    expect(result.ok).toBe(false);
  });

  it("rejects non-integer max_dates", () => {
    const result = parseAgentProfile({ ...baseProfile, max_dates: 3.5 });
    expect(result.ok).toBe(false);
  });

  it("rejects non-object personality", () => {
    const result = parseAgentProfile({ ...baseProfile, personality: "vibes" });
    expect(result.ok).toBe(false);
  });
});
