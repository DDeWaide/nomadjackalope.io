# a contact sheet of finished parts: python3 preview.py OUT.png id id ...   (or --logos OUT.png)
import sys, os, json, subprocess
from PIL import Image, ImageDraw
LAB = os.environ.get('LAB', '/tmp/lab')
out, ids = sys.argv[1], sys.argv[2:]; ims = [(i, Image.open(f"{LAB}/parts/{i.replace(':', '_')}.png")) for i in ids]; W = int(os.environ.get('W', 1500)); x = y = rh = 0; pos = []
for i, im in ims:
    if x + im.width > W: x = 0; y += rh + 6; rh = 0
    pos.append((x, y)); x += im.width + 6; rh = max(rh, im.height)
S = Image.new('RGB', (max(p[0] + im.width for p, (_, im) in zip(pos, ims)), y + rh), '#555')
for p, (_, im) in zip(pos, ims): S.paste(im, p)
S.save(out)
