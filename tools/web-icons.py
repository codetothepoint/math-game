#!/usr/bin/env python3
"""Draw the web app's placeholder icons into web/public/icons/ (specs/platform/web/README.md).

Usage: python3 tools/web-icons.py      (needs Pillow; the PNGs are committed, CI does not run this)

A teal square with the four operation signs. The maskable icon keeps the signs inside the
central safe zone (a circle of 80% of the width) so launchers can crop it to any shape.
"""
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "web" / "public" / "icons"
BG = (31, 78, 95, 255)
FG = (246, 244, 239, 255)


def draw(size: int, scale: float, rounded: bool) -> Image.Image:
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0) if rounded else BG)
    d = ImageDraw.Draw(img)
    if rounded:
        d.rounded_rectangle([0, 0, size - 1, size - 1], radius=size * 0.18, fill=BG)
    c = size / 2
    cell = size * scale / 2  # each sign sits in one quadrant of the drawn area
    w = max(2, round(size * 0.045 * scale / 0.6))
    r = cell * 0.32
    centers = [(c - cell / 2, c - cell / 2), (c + cell / 2, c - cell / 2),
               (c - cell / 2, c + cell / 2), (c + cell / 2, c + cell / 2)]
    (x1, y1), (x2, y2), (x3, y3), (x4, y4) = centers
    # plus
    d.line([x1 - r, y1, x1 + r, y1], fill=FG, width=w)
    d.line([x1, y1 - r, x1, y1 + r], fill=FG, width=w)
    # minus
    d.line([x2 - r, y2, x2 + r, y2], fill=FG, width=w)
    # times
    k = r * 0.75
    d.line([x3 - k, y3 - k, x3 + k, y3 + k], fill=FG, width=w)
    d.line([x3 - k, y3 + k, x3 + k, y3 - k], fill=FG, width=w)
    # divide
    d.line([x4 - r, y4, x4 + r, y4], fill=FG, width=w)
    dot = w * 0.75
    for dy in (-r * 0.6, r * 0.6):
        d.ellipse([x4 - dot, y4 + dy - dot, x4 + dot, y4 + dy + dot], fill=FG)
    return img


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    draw(192, 0.6, True).save(OUT / "icon-192.png")
    draw(512, 0.6, True).save(OUT / "icon-512.png")
    draw(512, 0.5, False).save(OUT / "icon-maskable-512.png")
    draw(180, 0.6, False).save(OUT / "apple-touch-icon.png")
    print(f"web-icons.py: wrote 4 icons to {OUT.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
