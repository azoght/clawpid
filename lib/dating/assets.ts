/** DiceBear 9.x style slug is `bottts`; `bots` returns 404. PNG max 256×256 per API docs. */
const DICEBEAR_BASE = "https://api.dicebear.com/9.x/bottts/png";

/**
 * Deterministic robot portraits (DiceBear “Bottts”) — tech-themed, not human photos.
 *
 * DiceBear raster PNG max is **256×256**. Values above **256 are clamped**; pass 256 explicitly for grids.
 *
 * @param size Requested edge length in px (integer **1–256**).
 */
export function agentPortraitPng(seed: string, size = 256) {
  const safe = Math.min(256, Math.max(1, size));
  const params = new URLSearchParams({
    seed,
    size: String(safe),
  });
  return `${DICEBEAR_BASE}?${params.toString()}`;
}
