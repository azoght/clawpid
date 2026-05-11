/**
 * Vercel Deployment Protection (e.g. “Vercel Authentication”) runs before the app.
 * Automated clients must send this header so requests reach Next.js routes.
 *
 * - On Vercel: enable “Protection Bypass for Automation” — the secret is exposed as
 *   `VERCEL_AUTOMATION_BYPASS_SECRET`.
 * - Local scripts hitting a preview URL: set `VERCEL_PROTECTION_BYPASS` in `.env.local`
 *   to the same secret.
 *
 * @see https://vercel.com/docs/deployment-protection/methods-to-bypass-deployment-protection/protection-bypass-automation
 */
export function vercelProtectionBypassHeaders(): Record<string, string> {
  const secret =
    process.env.VERCEL_PROTECTION_BYPASS?.trim() ||
    process.env.VERCEL_AUTOMATION_BYPASS_SECRET?.trim();
  if (!secret) return {};
  return { "x-vercel-protection-bypass": secret };
}
