#!/usr/bin/env python3
"""Generate 1200x630 OG image from public-branch trainer screenshots.
Original redraw assets only (public PFD screenshot). Usage:
  python3 tools/generate-og-image.py [pfd.png] [out.png]
Defaults: ~/workspace/your_files/g1000-public-pfd.png -> deploy-public/og.png
"""
import sys, os
from PIL import Image, ImageDraw, ImageFont

src = sys.argv[1] if len(sys.argv) > 1 else os.path.expanduser("~/workspace/your_files/g1000-public-pfd.png")
out = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(__file__), "..", "deploy-public", "og.png")

W, H = 1200, 630
img = Image.new("RGB", (W, H), (17, 17, 17))
d = ImageDraw.Draw(img)
# subtle sky/ground accent strip (attitude colours, original drawing)
d.rectangle([0, 0, W, 10], fill=(0, 76, 255))
d.rectangle([0, 10, W, 14], fill=(84, 54, 10))

def font(size, bold=True):
    for p in ["/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf" if bold else "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"]:
        if os.path.exists(p):
            return ImageFont.truetype(p, size)
    return ImageFont.load_default()

# PFD screenshot right side, cropped to display area-ish, rounded feel via border
pfd = Image.open(src).convert("RGB")
# crop centre display from unit shot
w, h = pfd.size
pfd = pfd.crop((int(w*0.13), int(h*0.04), int(w*0.90), int(h*0.86)))
pfd.thumbnail((620, 520))
x, y = W - pfd.width - 48, (H - pfd.height)//2 + 14
d.rounded_rectangle([x-8, y-8, x+pfd.width+8, y+pfd.height+8], 16, fill=(42, 42, 42), outline=(85, 85, 85), width=2)
img.paste(pfd, (x, y))

tx = 56
d.text((tx, 92), "CESSNA 172S · 182T · LEGACY G1000", font=font(19), fill=(0, 200, 120))
d.text((tx, 132), "G1000 Trainer,", font=font(58), fill=(255, 255, 255))
d.text((tx, 198), "Right in the", font=font(58), fill=(255, 255, 255))
d.text((tx, 264), "Browser", font=font(58), fill=(255, 255, 255))
lines = ["Programmable PFD + MFD, flight plan,", "procedures, radios, autopilot, charts", "and datalink weather. No install."]
for i, line in enumerate(lines):
    d.text((tx, 356 + i*34), line, font=font(24, False), fill=(204, 204, 204))
d.rounded_rectangle([tx, 478, tx+300, 532], 10, fill=(0, 160, 80))
d.text((tx+24, 492), "Start training  →", font=font(26), fill=(255, 255, 255))
d.text((tx, 560), "Unofficial · training only · not for navigation", font=font(17, False), fill=(150, 150, 150))
img.save(out, optimize=True)
print(out, img.size, os.path.getsize(out))
