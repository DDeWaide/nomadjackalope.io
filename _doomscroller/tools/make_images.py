#!/usr/bin/env python3
"""The share picture and the icons, cut from the title and basement paintings with hard pixels.

Usage: make_images.py <output dir>        normally: make_images.py doomscroller   (from the repo root)
They carry no episode name, so they only need remaking when art/out/scene_title.png, scene_basement.png or logo.png change.
The front page shows the same icon: copy icon.png to home/apps/doomscroller.png.
"""
import pathlib
import sys

from PIL import Image

ART = pathlib.Path(__file__).resolve().parent.parent / "art" / "out"
out = pathlib.Path(sys.argv[1])
out.mkdir(parents=True, exist_ok=True)

# Share picture, 1200x630: 480x252 of the title at two and a half times its size (five times up, then halved, so every edge stays even).
title, logo = Image.open(ART / "scene_title.png").convert("RGB"), Image.open(ART / "logo.png").convert("RGBA")
card = title.crop((0, 34, 480, 286))
card.paste(logo, (72, 5), logo)
card.resize((2400, 1260), Image.NEAREST).resize((1200, 630), Image.BOX).save(out / "og.png", optimize=True)

# Icons: the hat, the eye, the glow.
title.crop((198, 121, 262, 185)).save(out / "icon.png", optimize=True)
Image.open(ART / "scene_basement.png").convert("RGB").crop((112, 92, 202, 182)).resize((180, 180), Image.NEAREST).save(out / "apple-touch-icon.png", optimize=True)

for f in ("og.png", "icon.png", "apple-touch-icon.png"):
    print(f, Image.open(out / f).size, f"{(out / f).stat().st_size:,} bytes")
