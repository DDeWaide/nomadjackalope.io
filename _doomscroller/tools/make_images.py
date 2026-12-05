#!/usr/bin/env python3
"""Share-preview image and icons from a 240x160 title-screen frame, scaled with hard pixels.

Usage: make_images.py <title_frame.png> <output dir>
"""
import pathlib
import sys

from PIL import Image

frame = Image.open(sys.argv[1]).convert("RGB")
out = pathlib.Path(sys.argv[2])
out.mkdir(parents=True, exist_ok=True)
assert frame.size == (240, 160), frame.size

# Share preview, 1200x630. Crop above the "NEW: EPISODE ..." line so the image never goes stale.
art = frame.crop((0, 0, 240, 134)).resize((960, 536), Image.NEAREST)
bg = frame.getpixel((1, 1))
og = Image.new("RGB", (1200, 630), bg)
og.paste(art, ((1200 - 960) // 2, (630 - 536) // 2))
og.save(out / "og.png", optimize=True)

# Icons: the hero's foil hat and face.
head32 = frame.crop((100, 60, 132, 92))
head32.resize((64, 64), Image.NEAREST).save(out / "icon.png", optimize=True)
frame.crop((98, 58, 134, 94)).resize((180, 180), Image.NEAREST).save(out / "apple-touch-icon.png", optimize=True)

for f in ("og.png", "icon.png", "apple-touch-icon.png"):
    p = out / f
    print(f, Image.open(p).size, f"{p.stat().st_size:,} bytes")
