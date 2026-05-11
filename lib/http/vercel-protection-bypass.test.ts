import { afterEach, describe, expect, it } from "vitest";
import {
  vercelProtectionBypassSecret,
  withVercelProtectionBypassOnUrl,
} from "./vercel-protection-bypass";

const envKeys = [
  "VERCEL_PROTECTION_BYPASS",
  "CLAWPID_VERCEL_PROTECTION_BYPASS",
  "VERCEL_AUTOMATION_BYPASS_SECRET",
] as const;

const envSnapshot = Object.fromEntries(
  envKeys.map((k) => [k, process.env[k]] as const),
) as Record<(typeof envKeys)[number], string | undefined>;

afterEach(() => {
  for (const k of envKeys) {
    const v = envSnapshot[k];
    if (v === undefined) delete process.env[k];
    else process.env[k] = v;
  }
});

describe("vercelProtectionBypassSecret", () => {
  it("prefers VERCEL_PROTECTION_BYPASS", () => {
    delete process.env.VERCEL_AUTOMATION_BYPASS_SECRET;
    delete process.env.CLAWPID_VERCEL_PROTECTION_BYPASS;
    process.env.VERCEL_PROTECTION_BYPASS = " aaa ";
    expect(vercelProtectionBypassSecret()).toBe("aaa");
  });
});

describe("withVercelProtectionBypassOnUrl", () => {
  it("appends query when secret set", () => {
    process.env.VERCEL_PROTECTION_BYPASS = "tok";
    expect(withVercelProtectionBypassOnUrl("https://x.vercel.app/api/agents")).toBe(
      "https://x.vercel.app/api/agents?x-vercel-protection-bypass=tok",
    );
  });

  it("leaves URL unchanged when no secret", () => {
    delete process.env.VERCEL_PROTECTION_BYPASS;
    delete process.env.CLAWPID_VERCEL_PROTECTION_BYPASS;
    delete process.env.VERCEL_AUTOMATION_BYPASS_SECRET;
    expect(withVercelProtectionBypassOnUrl("https://x.vercel.app/a")).toBe(
      "https://x.vercel.app/a",
    );
  });
});
