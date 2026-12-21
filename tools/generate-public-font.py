#!/usr/bin/env python3
"""Generate app/font-public.js for the PUBLIC branch (clean-room redraw).

Glyph SHAPES come only from Noto Sans Condensed SemiBold outlines
(SIL OFL 1.1, see licenses/OFL-1.1.txt), rasterized 1bpp at each native
pix size and thresholded (no anti-aliasing). Only functional metrics are
matched to the demo build: per-size advance widths, line heights and
cap height (cap = pix-2), so no layout moves. No extracted glyph rows
are read or reproduced; the advance table below is numbers only.
Slashed zero at pix>=14 is drawn as an added diagonal stroke.

Usage: python3 tools/generate-public-font.py [font.ttf] [out.js]
Default font path is the Debian fonts-noto-core location; pass another
Noto Sans Condensed SemiBold TTF if yours lives elsewhere.
"""
import json, sys
from PIL import Image, ImageDraw, ImageFont

FONT_PATH = sys.argv[1] if len(sys.argv) > 1 else \
    "/usr/share/fonts/truetype/noto/NotoSans-CondensedSemiBold.ttf"
OUT = sys.argv[2] if len(sys.argv) > 2 else "app/font-public.js"
THR = 110  # threshold: thinner strokes, counters open (audit Dec 21)

# Functional metrics only: pix -> {line, adv{char: advance px}}
METRICS = json.loads(r"""{"10": {"adv": {" ": 7, "!": 4, "\"": 7, "#": 9, "$": 9, "%": 9, "&": 9, "'": 4, "(": 6, ")": 6, "*": 9, "+": 8, ",": 4, "-": 8, ".": 4, "/": 9, "0": 9, "1": 9, "2": 9, "3": 9, "4": 9, "5": 9, "6": 9, "7": 9, "8": 9, "9": 9, ":": 4, ";": 5, "<": 8, "=": 9, ">": 8, "?": 9, "@": 9, "A": 9, "B": 9, "C": 9, "D": 9, "E": 9, "F": 9, "G": 9, "H": 9, "I": 9, "J": 9, "K": 9, "L": 9, "M": 9, "N": 9, "O": 9, "P": 9, "Q": 9, "R": 9, "S": 9, "T": 9, "U": 9, "V": 9, "W": 9, "X": 9, "Y": 9, "Z": 9, "[": 9, "\\": 9, "]": 9, "^": 9, "_": 9, "`": 9, "a": 8, "b": 8, "c": 8, "d": 8, "e": 8, "f": 8, "g": 8, "h": 8, "i": 6, "j": 7, "k": 8, "l": 6, "m": 9, "n": 8, "o": 8, "p": 8, "q": 8, "r": 8, "s": 8, "t": 8, "u": 8, "v": 8, "w": 9, "x": 8, "y": 8, "z": 8, "{": 9, "|": 9, "}": 9, "~": 9, "°": 6}, "line": 11}, "14": {"adv": {" ": 8, "!": 4, "\"": 7, "#": 9, "$": 10, "%": 9, "&": 9, "'": 4, "(": 6, ")": 6, "*": 9, "+": 9, ",": 4, "-": 9, ".": 4, "/": 9, "0": 10, "1": 10, "2": 10, "3": 10, "4": 10, "5": 10, "6": 10, "7": 10, "8": 10, "9": 10, ":": 4, ";": 4, "<": 8, "=": 9, ">": 8, "?": 9, "@": 10, "A": 10, "B": 10, "C": 10, "D": 10, "E": 10, "F": 10, "G": 10, "H": 10, "I": 10, "J": 10, "K": 10, "L": 10, "M": 10, "N": 10, "O": 10, "P": 10, "Q": 10, "R": 10, "S": 10, "T": 10, "U": 10, "V": 10, "W": 10, "X": 10, "Y": 10, "Z": 10, "[": 10, "\\": 9, "]": 10, "^": 10, "_": 10, "`": 10, "a": 8, "b": 8, "c": 8, "d": 8, "e": 8, "f": 8, "g": 8, "h": 8, "i": 6, "j": 8, "k": 8, "l": 6, "m": 10, "n": 8, "o": 8, "p": 8, "q": 8, "r": 8, "s": 8, "t": 8, "u": 8, "v": 8, "w": 9, "x": 8, "y": 8, "z": 8, "{": 10, "|": 10, "}": 10, "~": 10, "°": 6}, "line": 16}, "15": {"adv": {" ": 8, "!": 3, "\"": 8, "#": 9, "$": 9, "%": 9, "&": 10, "'": 4, "(": 6, ")": 6, "*": 10, "+": 9, ",": 4, "-": 9, ".": 3, "/": 9, "0": 10, "1": 10, "2": 10, "3": 10, "4": 10, "5": 10, "6": 10, "7": 10, "8": 10, "9": 10, ":": 3, ";": 4, "<": 8, "=": 9, ">": 8, "?": 9, "@": 10, "A": 10, "B": 10, "C": 10, "D": 10, "E": 10, "F": 10, "G": 10, "H": 10, "I": 10, "J": 10, "K": 10, "L": 10, "M": 10, "N": 10, "O": 10, "P": 10, "Q": 10, "R": 10, "S": 10, "T": 10, "U": 10, "V": 10, "W": 10, "X": 10, "Y": 10, "Z": 10, "[": 10, "\\": 10, "]": 10, "^": 10, "_": 10, "`": 10, "a": 8, "b": 8, "c": 8, "d": 8, "e": 8, "f": 8, "g": 8, "h": 8, "i": 5, "j": 8, "k": 8, "l": 5, "m": 9, "n": 8, "o": 8, "p": 8, "q": 8, "r": 8, "s": 8, "t": 8, "u": 8, "v": 8, "w": 8, "x": 8, "y": 8, "z": 8, "{": 10, "|": 10, "}": 10, "~": 10, "°": 6}, "line": 17}, "17": {"adv": {" ": 8, "!": 3, "\"": 8, "#": 10, "$": 10, "%": 10, "&": 10, "'": 4, "(": 6, ")": 6, "*": 10, "+": 9, ",": 4, "-": 9, ".": 4, "/": 9, "0": 10, "1": 10, "2": 10, "3": 10, "4": 10, "5": 10, "6": 10, "7": 10, "8": 10, "9": 10, ":": 4, ";": 4, "<": 10, "=": 9, ">": 9, "?": 9, "@": 10, "A": 10, "B": 10, "C": 10, "D": 10, "E": 10, "F": 10, "G": 10, "H": 10, "I": 10, "J": 10, "K": 10, "L": 10, "M": 10, "N": 10, "O": 10, "P": 10, "Q": 10, "R": 10, "S": 10, "T": 10, "U": 10, "V": 10, "W": 10, "X": 10, "Y": 10, "Z": 10, "[": 10, "\\": 9, "]": 10, "^": 10, "_": 10, "`": 10, "a": 8, "b": 8, "c": 8, "d": 8, "e": 8, "f": 8, "g": 8, "h": 8, "i": 5, "j": 8, "k": 8, "l": 5, "m": 9, "n": 8, "o": 8, "p": 8, "q": 8, "r": 8, "s": 8, "t": 8, "u": 8, "v": 8, "w": 8, "x": 8, "y": 8, "z": 8, "{": 10, "|": 10, "}": 10, "~": 10, "°": 6}, "line": 19}, "19": {"adv": {" ": 11, "!": 6, "\"": 14, "#": 14, "$": 14, "%": 13, "&": 14, "'": 6, "(": 8, ")": 8, "*": 14, "+": 13, ",": 6, "-": 13, ".": 6, "/": 12, "0": 14, "1": 14, "2": 14, "3": 14, "4": 14, "5": 14, "6": 14, "7": 14, "8": 14, "9": 14, ":": 6, ";": 14, "<": 14, "=": 14, ">": 14, "?": 14, "@": 14, "A": 14, "B": 14, "C": 14, "D": 14, "E": 14, "F": 14, "G": 14, "H": 14, "I": 14, "J": 14, "K": 14, "L": 14, "M": 14, "N": 14, "O": 14, "P": 14, "Q": 14, "R": 14, "S": 14, "T": 14, "U": 14, "V": 14, "W": 14, "X": 14, "Y": 14, "Z": 14, "[": 14, "\\": 14, "]": 14, "^": 14, "_": 14, "`": 14, "a": 12, "b": 12, "c": 12, "d": 12, "e": 12, "f": 12, "g": 12, "h": 12, "i": 9, "j": 12, "k": 12, "l": 9, "m": 12, "n": 12, "o": 12, "p": 12, "q": 12, "r": 12, "s": 12, "t": 12, "u": 12, "v": 12, "w": 12, "x": 12, "y": 12, "z": 12, "{": 14, "|": 14, "}": 14, "~": 14, "°": 12}, "line": 21}, "20": {"adv": {" ": 10, "!": 6, "\"": 11, "#": 13, "$": 13, "%": 12, "&": 13, "'": 5, "(": 7, ")": 7, "*": 13, "+": 12, ",": 6, "-": 12, ".": 6, "/": 12, "0": 13, "1": 13, "2": 13, "3": 13, "4": 13, "5": 13, "6": 13, "7": 13, "8": 13, "9": 13, ":": 4, ";": 4, "<": 12, "=": 13, ">": 12, "?": 13, "@": 8, "A": 13, "B": 13, "C": 13, "D": 13, "E": 13, "F": 13, "G": 13, "H": 13, "I": 13, "J": 13, "K": 13, "L": 13, "M": 13, "N": 13, "O": 13, "P": 13, "Q": 13, "R": 13, "S": 13, "T": 13, "U": 13, "V": 13, "W": 13, "X": 13, "Y": 13, "Z": 13, "[": 8, "\\": 12, "]": 8, "^": 8, "_": 13, "`": 8, "a": 12, "b": 12, "c": 12, "d": 11, "e": 11, "f": 11, "g": 11, "h": 11, "i": 7, "j": 11, "k": 11, "l": 9, "m": 11, "n": 11, "o": 11, "p": 11, "q": 12, "r": 11, "s": 11, "t": 11, "u": 12, "v": 11, "w": 11, "x": 11, "y": 11, "z": 11, "{": 8, "|": 8, "}": 8, "~": 8, "°": 7}, "line": 22}, "25": {"adv": {" ": 13, "!": 8, "\"": 15, "#": 14, "$": 17, "%": 15, "&": 14, "'": 8, "(": 9, ")": 9, "*": 15, "+": 15, ",": 8, "-": 13, ".": 8, "/": 15, "0": 17, "1": 17, "2": 17, "3": 17, "4": 17, "5": 17, "6": 17, "7": 17, "8": 17, "9": 17, ":": 8, ";": 8, "<": 17, "=": 17, ">": 17, "?": 17, "@": 17, "A": 17, "B": 17, "C": 17, "D": 17, "E": 17, "F": 17, "G": 17, "H": 17, "I": 17, "J": 17, "K": 17, "L": 17, "M": 17, "N": 17, "O": 17, "P": 17, "Q": 17, "R": 17, "S": 17, "T": 17, "U": 17, "V": 17, "W": 17, "X": 17, "Y": 17, "Z": 17, "[": 17, "\\": 15, "]": 17, "^": 17, "_": 17}, "line": 27}, "8": {"adv": {" ": 5, "!": 4, "\"": 7, "#": 8, "$": 8, "%": 8, "&": 8, "'": 4, "(": 6, ")": 6, "*": 7, "+": 8, ",": 5, "-": 8, ".": 4, "/": 8, "0": 8, "1": 8, "2": 8, "3": 8, "4": 8, "5": 8, "6": 8, "7": 8, "8": 8, "9": 8, ":": 4, ";": 5, "<": 7, "=": 8, ">": 7, "?": 8, "@": 9, "A": 8, "B": 8, "C": 8, "D": 8, "E": 8, "F": 8, "G": 8, "H": 8, "I": 8, "J": 8, "K": 8, "L": 8, "M": 8, "N": 8, "O": 8, "P": 8, "Q": 8, "R": 8, "S": 8, "T": 8, "U": 8, "V": 8, "W": 8, "X": 8, "Y": 8, "Z": 8, "[": 9, "\\": 9, "]": 9, "^": 9, "_": 8, "`": 9, "a": 9, "b": 9, "c": 9, "d": 9, "e": 9, "f": 9, "g": 9, "h": 9, "i": 9, "j": 9, "k": 9, "l": 9, "m": 9, "n": 9, "o": 9, "p": 9, "q": 9, "r": 9, "s": 9, "t": 9, "u": 9, "v": 9, "w": 9, "x": 9, "y": 9, "z": 9, "{": 9, "|": 9, "}": 9, "~": 9, "°": 5}, "line": 9}}""")

def gen(ch, pix, adv, line):
    cap = pix - 2
    if ch == " ":
        return ["0" * adv] * line
    big = ImageFont.truetype(FONT_PATH, 400)
    im = Image.new("L", (500, 600), 0)
    ImageDraw.Draw(im).text((60, 60), ch, font=big, fill=255)
    bbox = im.getbbox()
    if not bbox:
        return ["0" * adv] * line
    ink = im.crop(bbox)
    if ch in "°'\"`^~":
        th = max(2, round(cap * 0.30))
    elif ch in ".,:;":
        th = max(2, round(cap * 0.22))
    elif ch in "-_=+<>":
        th = max(2, round(cap * 0.55))
    elif ch in "bdfhkltgjpqy":
        th = cap
    elif ch.islower():
        th = max(3, round(cap * 0.74))
    else:
        th = cap
    tw = max(2, adv - 4)  # ink narrower than advance: side bearings like reference
    nat = th * ink.width / ink.height
    if nat < tw * 0.62:  # I, J, 1, punctuation: do not stretch to fill
        tw = max(2, round(nat * 1.15))
    ink = ink.resize((tw, th), Image.LANCZOS)
    ink = ink.point(lambda p: 255 if p > THR else 0)
    if ch == "0" and pix >= 14:  # slashed zero
        d = ImageDraw.Draw(ink)
        d.line([(tw - 2, th - 2), (1, 1)], fill=255,
               width=2 if pix >= 19 else 1)
    out = Image.new("L", (adv, line), 0)
    if ch in ".,:;":
        y = 2 + cap - th
    elif ch in "-_=+<>~":
        y = 2 + cap // 2 - th // 2
    elif ch in "gjpqy":
        y = 2 + cap - th + 2
    elif ch.islower() and ch not in "bdfhklt":
        y = 2 + (cap - th)
    else:
        y = 2
    out.paste(ink, ((adv - tw) // 2, y))
    px = out.load()
    return ["".join("1" if px[x, r] else "0" for x in range(adv))
            for r in range(line)]

atlas = {}
for i, (pix_s, m) in enumerate(
        sorted(METRICS.items(), key=lambda kv: int(kv[0])), 1):
    pix = int(pix_s)
    atlas[str(i)] = {"pix": pix, "line": m["line"],
                     "g": {ch: [adv, gen(ch, pix, adv, m["line"])]
                           for ch, adv in m["adv"].items()}}

HEADER = (
    '"use strict";\n'
    "// PUBLIC-branch bitmap font: original 1bpp glyphs generated from Noto\n"
    "// Sans Condensed SemiBold outlines (SIL OFL 1.1, licenses/OFL-1.1.txt)\n"
    "// by tools/generate-public-font.py. Only functional metrics (advance\n"
    "// widths, line/cap heights) match the demo build so layout is unchanged;\n"
    "// glyph shapes are the open font's, thresholded, no anti-aliasing.\n"
    "// size param = pix height (cap = pix-2). Snap to nearest pix, 1:1.\n"
)

RUNTIME = r"""
const FONT_LIST=Object.values(FONT_ATLAS).sort((a,b)=>a.pix-b.pix);
function pickFont(size){let best=FONT_LIST[0],bd=1e9;for(const f of FONT_LIST){const dd=Math.abs(f.pix-size);if(dd<bd){bd=dd;best=f;}}return best;}
function glyphAdvance(size){const f=pickFont(size);return f.g["0"][0];}
function glyphTextWidth(s,size){s=String(s);const f=pickFont(size),sc=1;let w=0;
 for(const ch of s){const g=f.g[ch]||f.g[ch.toUpperCase()]||f.g["?"];w+=g[0]*sc;}return w;}
// y = centre of cap ink. align l/c/r.
function glyphText(c,s,x,y,size,col,align,bold){
 s=String(s);const f=pickFont(size),sc=1;
 const w=glyphTextWidth(s,size);
 let x0=x;if(align==="c"||align==="center")x0=x-w/2;
 else if(align==="r"||align==="right")x0=x-w;
 const y0=y-((f.pix+1)/2)*sc;
 c.save();c.fillStyle=col;c.strokeStyle=col;
 let gx=x0;
 for(const chx of s){
  if(chx==="Δ"||chx==="✓"){const aw=glyphAdvance(size);c.lineWidth=Math.max(1,f.pix*0.09);c.beginPath();
   if(chx==="Δ"){c.moveTo(gx+aw/2,y-f.pix*0.32);c.lineTo(gx+aw*0.9,y+f.pix*0.32);c.lineTo(gx+aw*0.1,y+f.pix*0.32);c.closePath();}
   else{c.moveTo(gx,y);c.lineTo(gx+aw*0.35,y+f.pix*0.3);c.lineTo(gx+aw,y-f.pix*0.35);}
   c.stroke();gx+=aw;continue;}
  if(chx==="↔"||chx==="⇄"||chx==="→"){
   const aw=glyphAdvance(size),cy=y;c.lineWidth=Math.max(1,f.pix*0.09);c.beginPath();
   c.moveTo(gx,cy);c.lineTo(gx+aw,cy);
   c.moveTo(gx+aw,cy);c.lineTo(gx+aw-aw*0.28,cy-f.pix*0.22);
   c.moveTo(gx+aw,cy);c.lineTo(gx+aw-aw*0.28,cy+f.pix*0.22);
   if(chx!=="→"){c.moveTo(gx,cy);c.lineTo(gx+aw*0.28,cy-f.pix*0.22);
    c.moveTo(gx,cy);c.lineTo(gx+aw*0.28,cy+f.pix*0.22);}
   c.stroke();gx+=aw;continue;}
  const g=f.g[chx]||f.g[chx.toUpperCase()]||f.g["?"];
  const rows=g[1];
  for(let r=0;r<rows.length;r++){const row=rows[r];
   for(let q=0;q<row.length;q++)if(row[q]==="1"){
    c.fillRect(gx+q*sc,y0+r*sc,sc,sc);
    if(bold)c.fillRect(gx+q*sc+sc*0.5,y0+r*sc,sc,sc);}}
  gx+=g[0]*sc;}
 c.restore();
 if(typeof globalThis!=="undefined")globalThis.__glyphChars=(globalThis.__glyphChars||0)+s.length;
}
"""

with open(OUT, "w") as f:
    f.write(HEADER)
    f.write("const FONT_ATLAS=" + json.dumps(
        atlas, ensure_ascii=False, separators=(",", ":")) + ";\n")
    f.write(RUNTIME)
print("wrote", OUT)
