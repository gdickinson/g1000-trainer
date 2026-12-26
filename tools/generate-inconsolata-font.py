#!/usr/bin/env python3
"""Generate app/font-inconsolata.js, the package's optional second face.

Glyph SHAPES come only from Inconsolata outlines (SIL OFL 1.1, see
licenses/OFL-Inconsolata.txt), width 75, weight 500, set on the pixel grid:
each letter is fitted to its cap height and ink width, and its strokes are
thickened to whole pixels, so stems stay even at every size. No glyph is
copied or traced from a picture. Advance widths, line and cap heights are
the ones in generate-public-font.py, so no layout moves.

Usage: python3 tools/generate-inconsolata-font.py Inconsolata[wdth,wght].ttf [out.js]
The variable font is at github.com/google/fonts, ofl/inconsolata.
"""
import json
import os
import re
import sys

from PIL import Image, ImageDraw, ImageFont

if len(sys.argv) < 2:
    sys.exit(__doc__)
OUT = sys.argv[2] if len(sys.argv) > 2 else "app/font-inconsolata.js"
EM = 1000
font = ImageFont.truetype(sys.argv[1], EM)
font.set_variation_by_axes([500, 75])  # weight, width

here = os.path.dirname(os.path.abspath(__file__))
with open(os.path.join(here, "generate-public-font.py")) as f:
    METRICS = json.loads(re.search(r'json\.loads\(r"""(.*?)"""\)', f.read(), re.S)[1])

# pix: ink width of a capital, stroke, in pixels
SIZES = {8: (5, 1), 10: (6, 1), 14: (8, 2), 15: (8, 2), 17: (9, 2), 19: (11, 3), 20: (11, 3), 25: (14, 3)}
BASE = 1200  # baseline in the working image
FINE = 16    # samples in a pixel, each way


def outline(ch):
    """The glyph as a mask cropped to its ink, and its left, bottom and top."""
    im = Image.new("L", (1600, 1800), 0)
    ImageDraw.Draw(im).text((300, BASE), ch, font=font, fill=255, anchor="ls")
    im = im.point(lambda p: 255 if p >= 128 else 0)
    x0, y0, x1, y1 = im.getbbox()
    return im.crop((x0, y0, x1, y1)), BASE - y1, BASE - y0


CAPITAL = outline("H")[2]
NATURAL = outline("O")[0].width


def strokes():
    """How thick the font's own strokes are, upright and across."""
    e = outline("E")[0]
    px = e.load()
    upright = sum(px[x, round(e.height * 0.75)] > 0 for x in range(e.width))
    x = e.width // 2 + 40
    across = sum(px[x, y] > 0 for y in range(round(e.height * 0.7), e.height))
    return upright, across


UPRIGHT, ACROSS = strokes()


def pixels(ch, cap, ink, stroke):
    """(width, top above the baseline, rows as integers, first pixel high)"""
    if ch in "-_":
        top = (cap + stroke) // 2 if ch == "-" else 0
        return ink - 1, top, [2 ** (ink - 1) - 1] * stroke
    im, low, high = outline(ch)
    w, h = im.size
    wide = max(1, round(w * ink / NATURAL))
    if re.match(r"[A-Z0-9%#@&]", ch):
        wide = ink
    if ch == "1":
        wide = round(ink * 0.62)
    if ch == "I":
        wide = ink - (3 if stroke == 3 or ink % 2 else 2)
    if ch in "TIYV" and (wide - stroke) % 2:
        wide -= 1  # the middle stroke in the middle
    if ch in "!|'":
        wide = stroke
    if ch in ".:":
        wide = stroke + (1 if stroke > 1 else 0)
    near = lambda v, to: abs(v - to) <= CAPITAL * 0.05
    foot = 0 if near(low, 0) else round(low / CAPITAL * cap)
    top = cap if near(high, CAPITAL) else round(high / CAPITAL * cap)
    tall = max(1, top - foot)
    nx, ny = wide * FINE, tall * FINE
    more_x = max(0, round((stroke - UPRIGHT * wide / w) * FINE))
    more_y = max(0, round((stroke - ACROSS * tall / h) * FINE))
    small = im.resize((nx - more_x, ny - more_y), Image.NEAREST).load()
    # Rows of samples as integers, thickened to the right and upwards.
    fine = [0] * ny
    for y in range(ny - more_y):
        bits = 0
        for x in range(nx - more_x):
            if small[x, y]:
                bits |= 1 << (nx - 1 - x)
        spread = bits
        for k in range(1, more_x + 1):
            spread |= bits >> k
        for k in range(more_y + 1):
            fine[y + more_y - k] |= spread
    rows = []
    for r in range(tall):
        row = 0
        for c in range(wide):
            mask = ((1 << FINE) - 1) << (nx - (c + 1) * FINE)
            lit = sum(bin(fine[r * FINE + y] & mask).count("1") for y in range(FINE))
            row = row * 2 + (1 if lit * 2 >= FINE * FINE else 0)
        rows.append(row)
    return wide, foot + tall, rows


def glyph(ch, pix, adv, line):
    """Rows of the whole cell, `adv` bits each."""
    cell = [0] * line
    if ch != " ":
        cap = pix - 2
        wide, top, rows = pixels(ch, cap, *SIZES[pix])
        shift = adv - (adv - wide) // 2 - wide
        for i, row in enumerate(rows):
            y = 2 + cap - top + i
            if 0 <= y < line:
                cell[y] = row << shift if shift >= 0 else row >> -shift
    while cell and cell[-1] == 0:
        cell.pop()
    return cell


faces = []
for pix, m in sorted((int(p), m) for p, m in METRICS.items()):
    faces.append({"pix": pix, "line": m["line"],
                  "g": {ch: [adv, *glyph(ch, pix, adv, m["line"])] for ch, adv in m["adv"].items()}})

HEADER = '''"use strict";
// Optional second face for the package (createG1000({font:"inconsolata"})):
// 1bpp glyphs generated from Inconsolata outlines (SIL OFL 1.1,
// licenses/OFL-Inconsolata.txt) by tools/generate-inconsolata-font.py, on
// the same advance widths and heights as font-public.js.
// g: character -> [advance, ...rows from the top, `advance` bits each].
'''
RUNTIME = '''
function setFont(name){
 if(name==="noto")return; // font-public.js as it is
 if(name!=="inconsolata")throw new TypeError("font: unknown font "+name+" (noto inconsolata)");
 FONT_LIST.splice(0,FONT_LIST.length,...FONT_INCONSOLATA.map(f=>({pix:f.pix,line:f.line,g:Object.fromEntries(
  Object.entries(f.g).map(([ch,[adv,...rows]])=>[ch,[adv,Array.from({length:f.line},(_,i)=>(rows[i]||0).toString(2).padStart(adv,"0"))]]))})));
}
// Chosen before the textures are made: the compass card has letters in it.
if(typeof PKG_FONT!=="undefined"&&PKG_FONT)setFont(PKG_FONT);
'''
with open(OUT, "w") as f:
    f.write(HEADER + "const FONT_INCONSOLATA="
            + json.dumps(faces, separators=(",", ":"), ensure_ascii=False) + ";" + RUNTIME)
print("wrote", OUT, os.path.getsize(OUT), "bytes")
