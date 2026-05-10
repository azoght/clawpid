/**
 * Trusted origin for server-side same-origin HTTP calls (server actions,
 * RSC data loaders).
 *
 * Never derive this from `Host`, `X-Forwarded-Host`, or `X-Forwarded-Proto`
 * on inbound requests — those headers can be spoofed, causing SSRF and
 * exfiltration of secrets sent on outbound fetches (e.g. Bearer tokens).
 */
export function getTrustedSiteBaseUrl(): string {
  const explicit = (
    process.env.NEXT_PUBLIC_SITE_URL ??
    process.env.SITE_URL ??
    ""
  ).trim();
  if (explicit) {
    return explicit.replace(/\/$/, "");
  }

  const vercel = process.env.VERCEL_URL?.trim();
  if (vercel) {
    const host = vercel.replace(/\/$/, "");
    return host.startsWith("http://") || host.startsWith("https://")
      ? host
      : `https://${host}`;
  }

  return "http://localhost:3000";
}
