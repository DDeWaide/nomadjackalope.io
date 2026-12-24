#!/usr/bin/env python3
"""The way out of episode 6's first level: art/out/exit_hatch.png from the painting hatch.png (ElevenLabs flow, Dec 24, 2026).

Usage: exit_hatch.py <hatch.png>      sheet of four frames, 148x100, the middle of the opening above the anchor; the light breathes and sparks rise
"""
import pathlib
import sys

import numpy as np

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent / "tools"))
from pixelize import cut, fit, hard_alpha, load, oklab, palette, save, sheet, shrink, snap  # noqa: E402

im = load(sys.argv[1])
im = cut(im, (20, 62, 1004, 748))                                  # without the slab of lawn below: the ground tiles carry on there
# the lawn's lower edge is grass, not a ruler line: blades of uneven length
h, w = im.shape[:2]
rng = np.random.default_rng(4)
edge = np.repeat(rng.integers(0, 34, w // 9 + 1), 9)[:w]
for x in range(w):
    im[h - edge[x]:, x, 3] = 0
    d = max(0, 60 - min(x, w - 1 - x))                             # and it thins out at both ends
    if d:
        im[h - min(h, d + edge[x]):, x, 3] = 0
W, H, CW, CH = 134, round(686 * 134 / 984), 148, 100
small = hard_alpha(shrink(im, W, H, 0.55), 0.42)
pal = palette([small], 44)
lab = oklab(small[..., :3])
warm = np.clip((lab[..., 2] - 0.05) / 0.09, 0, 1) * np.clip((lab[..., 0] - 0.45) / 0.3, 0, 1)
frames = []
for k, g in enumerate((0.0, 0.10, 0.03, 0.14)):
    f = small.copy()
    f[..., :3] = np.clip(f[..., :3] * (1 + g * warm[..., None]), 0, 1)
    f = snap(f, pal)
    cell = fit(f, CW, CH, ax=round(CW / 2 + W / 2 - (522 - 20) * W / 984), ay=CH - 3)
    top = CH - 3 - H + round((590 - 62) * W / 984)                  # sparks above the rim
    for j in range(6):
        x = CW // 2 - 26 + (j * 23 + k * 11) % 54
        y = top - 5 - (j * 13 + k * 9) % 34
        if cell[y, x, 3] < 0.5:
            cell[y, x] = (1.0, 0.86 if (j + k) % 2 else 0.72, 0.42, 1)
    frames.append(cell)
save(sheet(frames, 4), "exit_hatch", {"type": "sprite", "cell": [CW, CH], "cols": 4, "anchor": [CW // 2, CH - 4], "anims": {"idle": {"f": [0, 1, 2, 3], "fps": 6, "loop": True}}})
