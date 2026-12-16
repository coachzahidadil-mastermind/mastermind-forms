#!/usr/bin/env python3
"""Rebuild app/seal.png with the word «معتمد» upright.

The approved seal artwork was drawn outside this repo, so there was no generator to
re-run, and the small word under the monogram came out rotated 180 degrees (the
letters upside down, the diacritics below the line). Everything else on the seal is
correct and stays untouched: this script clears that one word and sets it again,
shaped properly right-to-left, in the same ink on the same gold.

    python3 scripts/make-seal.py     # rewrites app/seal.png in place
"""
from PIL import Image, ImageDraw, ImageFont

SRC = "app/seal.png"
WORD = "مُعتمد"
FONT = "/usr/share/fonts/truetype/noto/NotoKufiArabic-SemiBold.ttf"
# measured on the 800x800 artwork: the ink box of the old word and its centre
INK_BOX = (361, 534, 439, 557)          # x0, y0, x1, y1
CLEAR_BOX = (350, 524, 450, 567)        # a little wider, so no edge of the old ink survives
TARGET_W = INK_BOX[2] - INK_BOX[0]      # 78 px
TARGET_H = INK_BOX[3] - INK_BOX[1]      # 23 px


def ink_and_paper(im):
    px = im.load()
    ink = min((px[x, y] for x in range(*INK_BOX[0::2]) for y in range(*INK_BOX[1::2])),
              key=lambda p: p[0] + p[1] + p[2])
    paper = px[CLEAR_BOX[0] + 3, CLEAR_BOX[3] - 3]
    return ink[:3] + (255,), paper


def fitted_font():
    best = None
    for size in range(14, 46):
        f = ImageFont.truetype(FONT, size)
        box = f.getbbox(WORD, direction="rtl", language="ar")
        w, h = box[2] - box[0], box[3] - box[1]
        score = abs(w - TARGET_W) + abs(h - TARGET_H) * 2
        if best is None or score < best[0]:
            best = (score, f, box)
    return best[1], best[2]


def clear_box(im):
    """Wipe the old word by running the gold in from just above and just below it,
    column by column, so the flat gold gradient of the seal stays unbroken."""
    px = im.load()
    x0, y0, x1, y1 = CLEAR_BOX
    top, bottom = y0 - 3, y1 + 3
    for x in range(x0, x1):
        a, b = px[x, top], px[x, bottom]
        span = bottom - top
        for y in range(y0, y1):
            t = (y - top) / span
            px[x, y] = tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(4))


def main():
    im = Image.open(SRC).convert("RGBA")
    ink, paper = ink_and_paper(im)
    d = ImageDraw.Draw(im)
    clear_box(im)
    font, box = fitted_font()
    cx = (INK_BOX[0] + INK_BOX[2]) // 2
    cy = (INK_BOX[1] + INK_BOX[3]) // 2
    ox = cx - (box[2] + box[0]) // 2
    oy = cy - (box[3] + box[1]) // 2
    d.text((ox, oy), WORD, font=font, fill=ink, direction="rtl", language="ar")
    im.save(SRC, optimize=True)
    print("wrote", SRC, im.size, "font", font.size, "ink", ink[:3], "paper", paper[:3])


if __name__ == "__main__":
    main()
