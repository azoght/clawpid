/** DiceBear 9.x style slug is `bottts`; `bots` returns 404. PNG max 256×256 per API docs. */
const DICEBEAR_BASE = "https://api.dicebear.com/9.x/bottts/png";

/**
 * Deterministic robot portraits (DiceBear “Bottts”) — tech-themed, not human photos.
 */
export function agentPortraitPng(seed: string, size = 256) {
  const safe = Math.min(256, Math.max(1, size));
  const params = new URLSearchParams({
    seed,
    size: String(safe),
  });
  return `${DICEBEAR_BASE}?${params.toString()}`;
}
