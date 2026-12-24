#!/usr/bin/env python3
"""Two repairs to finished boss rooms, painted by code. Run each once after the arenas are rebuilt from the paintings.

  arena_fixes.py doors     episode 2 hangs on the blast doors being gone, but the painting had both leaves standing open:
                           the night outside runs on to the frame, and only torn hinges are left (arena_bunker.png)
  arena_fixes.py clock     the wall clock hung right behind the fourth foil hat of the health bar: it hangs lower now (arena_office.png)
"""
import pathlib
import sys

from PIL import Image

OUT = pathlib.Path(__file__).resolve().parent / "out"


def clock():
    P = OUT / "arena_office.png"
    im = Image.open(P).convert("RGB")
    src, px = im.copy(), im.load()
    s = src.load()
    cx, cy, r, drop = 61, 30, 20, 21
    for y in range(cy - r, cy + r + 1):                            # the planks run on where it hung
        for x in range(cx - r, cx + r + 1):
            px[x, y] = s[x, 51 + (y * 5 + x // 9) % 12]
    for y in range(cy - r, cy + r + 1):                            # and it goes up again further down
        for x in range(cx - r, cx + r + 1):
            if (x - cx) ** 2 + (y - cy) ** 2 <= 18.6 ** 2:
                px[x, y + drop] = s[x, y]
    im.save(P)
    print("the clock hangs lower")


def doors():
    P = OUT / "arena_bunker.png"
    im = Image.open(P).convert("RGB")
    px = im.load()
    src = im.copy().load()
    L0, L1, R0, R1, TOP, BOT = 183, 200, 281, 298, 116, 207          # the leaves, and the old opening between them
    for y in range(TOP, BOT + 1):
        for x in range(L0, L1 + 1):
            px[x, y] = src[2 * L1 - x + 2, y]                         # what is outside, mirrored into the gap
        for x in range(R0 - 1, R1):
            px[x, y] = src[2 * (R0 - 1) - x - 2, y]
    for y in range(109, TOP):                                         # the lintel runs straight across now
        for x in list(range(L0 - 2, L1 + 2)) + list(range(R0 - 2, R1 + 2)):
            px[x, y] = src[214 + (x * 7) % 9, y] if y > 110 else src[x, y]
    DARK, EDGE, LIT = (16, 15, 20), (52, 54, 66), (122, 138, 170)
    for y in range(TOP - 1, BOT + 3):                                 # bare concrete jambs, lit on the side of the night
        k = 0.42 + 0.58 * max(0.0, (y - 170) / 38) if y > 170 else 0.42     # brightest where the fog glows
        chip = 0.55 if (y * 7) % 23 < 3 else 1.0
        lit, mid = tuple(int(v * k * chip) for v in LIT), tuple(int(v * (0.55 + 0.45 * k)) for v in (70, 74, 90))
        for x, c in ((L0 - 3, DARK), (L0 - 2, EDGE), (L0 - 1, mid), (L0, lit)):
            px[x, y] = c
        for x, c in ((R1 + 2, DARK), (R1 + 1, EDGE), (R1, mid), (R1 - 1, lit)):
            px[x, y] = c
    for x in range(L0, R1):                                           # under the lintel
        px[x, TOP - 1] = (40, 42, 54)
        px[x, TOP] = (50, 57, 78) if (x * 5) % 7 else (38, 42, 58)
    RUST, RUST2, HOLE = (92, 58, 42), (54, 35, 30), (10, 9, 13)
    for y0 in (126, 158, 189):                                        # three hinges a side, nothing hanging from them
        for side in (0, 1):
            for dy in range(7):
                for dx in range(5):
                    x = L0 + dx if side == 0 else R1 - 1 - dx
                    if dy in (0, 6) and dx > 2:
                        continue
                    px[x, y0 + dy] = HOLE if (dx, dy) == (1, 3) else (RUST if dy < 3 else RUST2)
            for k in range(4):                                        # the torn plate, bent outward
                x = L0 + 5 + k if side == 0 else R1 - 6 - k
                px[x, y0 + 4 + k // 2] = RUST2 if k < 3 else RUST
    im.save(P)
    print("doors are gone")


if __name__ == "__main__":
    for name in sys.argv[1:]:
        {"doors": doors, "clock": clock}[name]()
