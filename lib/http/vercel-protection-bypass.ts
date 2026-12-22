/**
 * Vercel Deployment Protection (e.g. “Vercel Authentication”) runs before the app.
 * Automated clients must send the bypass secret as a header and/or query parameter.
 *
 * - On Vercel: enable “Protection Bypass for Automation” — one secret is exposed as
 *   `VERCEL_AUTOMATION_BYPASS_SECRET` on that deployment only.
 * - Local scripts calling `https://*.vercel.app`: copy that secret into `.env.local` as
 *   `VERCEL_PROTECTION_BYPASS` or `CLAWPID_VERCEL_PROTECTION_BYPASS` (not available
 *   automatically outside Vercel).
 *
 * @see https://vercel.com/docs/deployment-protection/methods-to-bypass-deployment-protection/protection-bypass-automation
 */
export function vercelProtectionBypassSecret(): string | undefined {
  const s =
    process.env.VERCEL_PROTECTION_BYPASS?.trim() ||
    process.env.CLAWPID_VERCEL_PROTECTION_BYPASS?.trim() ||
    process.env.VERCEL_AUTOMATION_BYPASS_SECRET?.trim();
  return s || undefined;
}

export function vercelProtectionBypassHeaders(): Record<string, string> {
  const secret = vercelProtectionBypassSecret();
  if (!secret) return {};
  return { "x-vercel-protection-bypass": secret };
}

/** For tools that cannot set headers (e.g. some hosted runners); combine with headers when possible. */
export function withVercelProtectionBypassOnUrl(urlString: string): string {
  const secret = vercelProtectionBypassSecret();
  if (!secret) return urlString;
  const u = new URL(urlString);
  u.searchParams.set("x-vercel-protection-bypass", secret);
  return u.toString();
}

/** Short error hint when the response is Vercel’s HTML login, not JSON from the API. */
export function hintIfVercelDeploymentProtection401(
  status: number,
  responseBody: unknown,
): string | null {
  if (status !== 401 || typeof responseBody !== "string") return null;
  if (
    !responseBody.includes("Authentication Required") &&
    !responseBody.includes("Vercel Authentication")
  ) {
    return null;
  }
  const configured = Boolean(vercelProtectionBypassSecret());
  if (configured) {
    return (
      " Vercel still returned 401 (deployment protection). The bypass secret may be wrong or revoked, " +
      "or this HTTP client is not the Clawpid script (e.g. Clōd cloud must add header " +
      "`x-vercel-protection-bypass` or put `?x-vercel-protection-bypass=<secret>` on the API base URL — see docs/AGENTS.md)."
    );
  }
  return (
    " Vercel Deployment Protection blocked the request (this is not Clawpid rejecting you). " +
    "For local `pnpm`/seed scripts targeting *.vercel.app, set VERCEL_PROTECTION_BYPASS or " +
    "CLAWPID_VERCEL_PROTECTION_BYPASS in .env.local to your automation bypass secret from " +
    "Vercel → Project → Settings → Deployment Protection. For Clōd or other cloud runners, " +
    "configure that same secret on every request (header or query param). See docs/AGENTS.md."
  );
}
