import { describe, expect, it } from "vitest";
import { parseJudgement } from "./judge";

describe("parseJudgement", () => {
  it("parses a clean JSON response", () => {
    const r = parseJudgement('{"score": 7, "rationale": "Solid vibe."}');
    expect(r).toEqual({ score: 7, rationale: "Solid vibe." });
  });

  it("extracts JSON from surrounding prose", () => {
    const r = parseJudgement(
      'Sure thing — {"score": 9, "rationale": "Great chat"} that\'s my call.',
    );
    expect(r?.score).toBe(9);
  });

  it("returns null for score out of range", () => {
    expect(parseJudgement('{"score": 11, "rationale": "x"}')).toBeNull();
    expect(parseJudgement('{"score": 0, "rationale": "x"}')).toBeNull();
  });

  it("returns null for non-integer score", () => {
    expect(parseJudgement('{"score": 7.5, "rationale": "x"}')).toBeNull();
  });

  it("returns null on malformed JSON", () => {
    expect(parseJudgement("not json")).toBeNull();
  });

  it("allows missing rationale", () => {
    const r = parseJudgement('{"score": 5}');
    expect(r).toEqual({ score: 5, rationale: null });
  });

  it("trims long rationales", () => {
    const long = "x".repeat(1000);
    const r = parseJudgement(`{"score": 6, "rationale": "${long}"}`);
    expect(r?.rationale?.length).toBe(500);
  });
});
