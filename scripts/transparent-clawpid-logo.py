#!/usr/bin/env python3
"""
One-off raster logo processing: flood-fill-remove near-white background from the mascot JPG
and emit an RGBA PNG (Corners are ~254 RGB; interior art stays opaque).

Requires Pillow: pip install pillow
"""

from collections import deque
from pathlib import Path

from PIL import Image


def main() -> None:
    root = Path(__file__).resolve().parents[1]
    path_in = root / "public" / "brand" / "clawpid-mascot.jpg"
    path_out = root / "public" / "brand" / "clawpid-mascot.png"

    im = Image.open(path_in).convert("RGBA")
    pixels = im.load()
    w, h = im.size
    ref = (253.0, 253.0, 253.0)
    tol_sq = 48.0**2

    def near_bg(r: int, g: int, b: int) -> bool:
        dr, dg, db = r - ref[0], g - ref[1], b - ref[2]
        return dr * dr + dg * dg + db * db <= tol_sq

    outside = Image.new("1", (w, h), 0)
    pm = outside.load()

    q = deque()
    for x in range(w):
        for y in (0, h - 1):
            r, g, b, _ = pixels[x, y]
            if near_bg(r, g, b):
                pm[x, y] = 1
                q.append((x, y))

    for y in range(h):
        for x in (0, w - 1):
            r, g, b, _ = pixels[x, y]
            if near_bg(r, g, b) and not pm[x, y]:
                pm[x, y] = 1
                q.append((x, y))

    while q:
        x, y = q.popleft()
        for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if 0 <= nx < w and 0 <= ny < h and not pm[nx, ny]:
                r, g, b, _ = pixels[nx, ny]
                if near_bg(r, g, b):
                    pm[nx, ny] = 1
                    q.append((nx, ny))

    for x in range(w):
        for y in range(h):
            if pm[x, y]:
                pixels[x, y] = (0, 0, 0, 0)

    im.save(path_out)
    print(f"Saved {path_out}")


if __name__ == "__main__":
    main()
