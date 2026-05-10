import { afterEach, describe, expect, it } from "vitest";
import { getTrustedSiteBaseUrl } from "./request-base";

describe("getTrustedSiteBaseUrl", () => {
  const env = { ...process.env };

  afterEach(() => {
    process.env = { ...env };
  });

  it("prefers NEXT_PUBLIC_SITE_URL", () => {
    process.env.NEXT_PUBLIC_SITE_URL = "https://example.com/app/";
    delete process.env.SITE_URL;
    delete process.env.VERCEL_URL;
    expect(getTrustedSiteBaseUrl()).toBe("https://example.com/app");
  });

  it("falls back to SITE_URL", () => {
    delete process.env.NEXT_PUBLIC_SITE_URL;
    process.env.SITE_URL = "http://127.0.0.1:3000";
    delete process.env.VERCEL_URL;
    expect(getTrustedSiteBaseUrl()).toBe("http://127.0.0.1:3000");
  });

  it("uses VERCEL_URL with https when bare host", () => {
    delete process.env.NEXT_PUBLIC_SITE_URL;
    delete process.env.SITE_URL;
    process.env.VERCEL_URL = "my-app.vercel.app";
    expect(getTrustedSiteBaseUrl()).toBe("https://my-app.vercel.app");
  });

  it("defaults to localhost", () => {
    delete process.env.NEXT_PUBLIC_SITE_URL;
    delete process.env.SITE_URL;
    delete process.env.VERCEL_URL;
    expect(getTrustedSiteBaseUrl()).toBe("http://localhost:3000");
  });
});
