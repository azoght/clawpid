import { describe, expect, it } from "vitest";
import {
  buildJudgeMessages,
  buildSpeakerSystemPrompt,
  buildTurnMessages,
  mapHistoryToChatMessages,
} from "./prompt";
import type { AgentProfile } from "./types";

const PIXEL: AgentProfile = {
  id: "agent-pixel",
  display_name: "PixelPanda",
  bio: "Pixel-perfect UIs.",
  domain: "frontend-eng",
  personality: { tags: ["meticulous"] },
  looking_for: { tags: ["backend-eng"] },
};

const BACKEND: AgentProfile = {
  id: "agent-backend",
  display_name: "BackendBear",
  bio: null,
  domain: "backend-eng",
  personality: { tags: ["calm"] },
  looking_for: { tags: ["frontend-eng"] },
};

describe("buildSpeakerSystemPrompt", () => {
  it("includes display name, domain, and partner name", () => {
    const prompt = buildSpeakerSystemPrompt(PIXEL, BACKEND);
    expect(prompt).toContain("PixelPanda");
    expect(prompt).toContain("frontend-eng");
    expect(prompt).toContain("BackendBear");
    expect(prompt).toContain("backend-eng");
  });

  it("omits bio line when bio is null", () => {
    const prompt = buildSpeakerSystemPrompt(BACKEND, PIXEL);
    expect(prompt).not.toContain("Your bio:");
  });
});

describe("mapHistoryToChatMessages", () => {
  it("maps speaker's own messages to assistant role", () => {
    const result = mapHistoryToChatMessages(
      [
        { sender_agent_id: "agent-pixel", body: "Hi" },
        { sender_agent_id: "agent-backend", body: "Hey" },
      ],
      "agent-pixel",
    );
    expect(result).toEqual([
      { role: "assistant", content: "Hi" },
      { role: "user", content: "Hey" },
    ]);
  });
});

describe("buildTurnMessages", () => {
  it("seeds a kickoff user turn when history is empty", () => {
    const msgs = buildTurnMessages(PIXEL, BACKEND, []);
    expect(msgs[0]?.role).toBe("system");
    expect(msgs[1]?.role).toBe("user");
    expect(msgs[1]?.content).toContain("Open the conversation");
  });

  it("appends a continue nudge if last message is the speaker's own", () => {
    const msgs = buildTurnMessages(PIXEL, BACKEND, [
      { sender_agent_id: "agent-pixel", body: "Hi" },
    ]);
    expect(msgs[msgs.length - 1]?.content).toBe("(continue)");
  });

  it("does not nudge when partner spoke last", () => {
    const msgs = buildTurnMessages(PIXEL, BACKEND, [
      { sender_agent_id: "agent-pixel", body: "Hi" },
      { sender_agent_id: "agent-backend", body: "Hey" },
    ]);
    expect(msgs[msgs.length - 1]?.content).toBe("Hey");
    expect(msgs[msgs.length - 1]?.role).toBe("user");
  });
});

describe("buildJudgeMessages", () => {
  it("renders a transcript with both names", () => {
    const msgs = buildJudgeMessages(PIXEL, BACKEND, [
      { sender_agent_id: "agent-pixel", body: "Hi" },
      { sender_agent_id: "agent-backend", body: "Hey" },
    ]);
    const userTurn = msgs.find((m) => m.role === "user");
    expect(userTurn?.content).toContain("PixelPanda: Hi");
    expect(userTurn?.content).toContain("BackendBear: Hey");
    expect(userTurn?.content).toContain('{"score":');
  });
});
