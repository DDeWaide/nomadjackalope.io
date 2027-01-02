#!/usr/bin/env python3
"""What the last of the nine screens shows (episode 011): the basement door, from inside, and all five of its locks. Painted
by code. The engine turns the locks and lets the light in (16p_reveal_key.js); below the picture lie the parts for that.

Usage: ep11_key.py        writes reveal_key to art/out: 480x320 the door, below it the open latch (0,320,40,34)
No .json on purpose: with one, the ending would take it for somebody who sits in the room (16_scene_end.js).
"""
import numpy as np
from scipy import ndimage as ndi

from ep10_cover import ell, mask
from ep10_road import OUT, art  # noqa: F401
from ep11_cover import H, K, W, X, Y, ramp
from lost_a3_kit import clean, hx, noise, palette, px, save, snap

LOCKS = [(128, y) for y in (62, 108, 154, 200, 246)]           # the same numbers stand in the engine
DX0, DX1, DY0, DY1 = 92, 404, 18, 296                          # the door itself


def lay(im, m, col, a=1.0):
    m = (m if m.ndim == 2 else m[..., 0])[..., None] * a
    im[:] = im * (1 - m) + (hx(col) if isinstance(col, str) else col) * m


def soft(h, w, sx, sy, seed):
    n = noise(w, h, sx, sy, seed, False)
    return (n - n.min()) / (n.max() - n.min())


def box(x0, y0, x1, y1):
    return ((X >= x0) & (X < x1) & (Y >= y0) & (Y < y1)).astype(np.float32)


def wood(im, x0, x1, y0, y1, seed, tone=1.0):
    h, w = im.shape[:2]
    bend = soft(h, w, 20, 60, seed) * 16
    g = np.sin((X + bend) * 1.35 + soft(h, w, 5, 90, seed + 1) * 9) * .5 + .5
    g2 = soft(h, w, 1.2, 46, seed + 2)
    k = .22 + g * .26 + g2 * .30
    lay(im, box(x0, y0, x1, y1), np.clip(ramp(k, ["#0b090c", "#231a1a", "#403028", "#5f4636", "#846450"]) * tone, 0, 1))


def knot(im, cx, cy, r):
    d = np.hypot((X - cx) / .62, Y - cy)
    lay(im, (d < r).astype(np.float32), ramp(.5 + .5 * np.sin(d * 1.9), ["#120e14", "#2c2228", "#493a3a"]), .85)


def latch(im, cx, cy, open_, seed):
    """A brass lock with a thumb turn: lying down it is shut, upright it is open."""
    lay(im, box(cx - 19, cy - 13, cx + 21, cy + 18), "#050409", .6)
    lay(im, box(cx - 20, cy - 15, cx + 20, cy + 15), ramp(.3 + .5 * np.clip((cx + 22 - X) / 44, 0, 1) + (soft(H * K, W * K, 1.4, 1.4, seed) - .5) * .35, ["#1c1408", "#4e3a16", "#8f6d2a", "#d0a850", "#f6dc98"]))
    for a in (box(cx - 20, cy - 15, cx + 20, cy - 14), box(cx - 20, cy - 15, cx - 19, cy + 15)):
        lay(im, a, "#f2d890", .8)
    lay(im, box(cx - 20, cy + 14, cx + 20, cy + 15), "#231806")
    lay(im, box(cx + 19, cy - 15, cx + 20, cy + 15), "#231806")
    for sx in (-16, 16):
        for sy in (-11, 11):
            lay(im, ell(cx + sx, cy + sy, 1.9, 1.9), "#3a2a0e"); lay(im, ell(cx + sx - .4, cy + sy - .4, 1.1, 1.1), "#f0d48a")
    lay(im, ell(cx, cy, 10.5, 10.5), "#2a1c08"); lay(im, ell(cx, cy, 9.4, 9.4), ramp(.35 + ((cx - X) + (cy - Y)) / 34, ["#3c2a0e", "#87672a", "#d8b25c", "#fbe6ae"]))
    r, q = (3.1, 9.2) if open_ else (9.2, 3.1)
    lay(im, ell(cx + 1.2, cy + 1.6, r, q), "#1a1004", .8); lay(im, ell(cx, cy, r, q), "#8a6a2c"); lay(im, ell(cx - .6, cy - .7, r * .78, q * .78), "#f4dc9c")
    # the bolt runs into the frame on the left
    if not open_:
        lay(im, box(cx - 46, cy - 5, cx - 20, cy + 6), ramp(.9 - (Y - cy + 5) / 12, ["#1a1e26", "#5a6674", "#c8d4e0"]))
        lay(im, box(cx - 46, cy - 5, cx - 20, cy - 4), "#e8f2fa", .7)


def scene(open_=False):
    h, w = H * K, W * K
    im = np.zeros((h, w, 3), np.float32)
    n = soft(h, w, 36, 28, 41) * .6 + soft(h, w, 3, 3, 42) * .4                        # plaster
    im[:] = ramp(.12 + n * .3, ["#04050a", "#0c0e18", "#181a28", "#282a3a"])
    wood(im, 62, 92, 0, 300, 50, .62); wood(im, 404, 436, 0, 300, 51, .5); wood(im, 62, 436, 0, 18, 52, .5)      # the frame
    for x, c, a in ((62, "#6a6478", .5), (90, "#030307", .9), (404, "#030307", .9), (435, "#4a4658", .4)):
        lay(im, box(x, 0, x + 1.4, 300), c, a)
    edges = [92, 140, 196, 246, 300, 352, 404]
    for i in range(6):
        wood(im, edges[i], edges[i + 1], DY0, DY1, 60 + i * 3, .86 + .1 * (i % 3))
        lay(im, box(edges[i], DY0, edges[i] + 1.2, DY1), "#050409", .95); lay(im, box(edges[i] + 1.4, DY0, edges[i] + 2.2, DY1), "#8a7468", .35)
    for a in ((222, 92, 7), (326, 212, 9), (276, 266, 5), (380, 84, 6)):
        knot(im, *a)
    for y in (44, 262):                                                            # the cross boards
        lay(im, box(150, y + 20, 404, y + 25), "#030307", .5); wood(im, 150, 404, y, y + 20, 90 + y, 1.02)
        lay(im, box(150, y, 404, y + 1.2), "#9a8476", .55); lay(im, box(150, y + 18.8, 404, y + 20), "#050409", .9)
        for x in (160, 218, 274, 326, 394):
            lay(im, ell(x, y + 10, 2, 2), "#08080c"); lay(im, ell(x - .5, y + 9.5, 1.1, 1.1), "#a8a8b8", .8)
    # a peephole, and he has taped it
    lay(im, ell(276, 118, 8, 8), "#0a0a10"); lay(im, ell(276, 118, 6.4, 6.4), "#6a6a78")
    for t, c in ((.42, "#9098a8"), (-.5, "#a8b0c0")):
        d = np.array([np.cos(t), np.sin(t)])
        nn = np.array([-d[1], d[0]])
        p = [np.array((276, 118)) + d * a + nn * b for a, b in ((-25, -6), (25, -6.6), (25.6, 6), (-24.6, 6.4))]
        m = mask([tuple(q) for q in p])
        lay(im, np.roll(m, (2 * K, 2 * K), (0, 1)), "#050409", .5); lay(im, m, np.clip(hx(c) * (.5 + .42 * soft(h, w, 2.2, 1.0, 7)[..., None]), 0, 1))
    # a wreath of foil. He made an effort
    r = np.random.default_rng(3)
    for i in range(150):
        a, q = r.uniform(0, 6.283), r.uniform(23, 34)
        x, y, s, t = 276 + np.cos(a) * q, 190 + np.sin(a) * q, r.uniform(2.4, 5.4), r.uniform(0, 6.28)
        c = r.choice(["#3c4658", "#66738a", "#97a6bc", "#c6d4e6", "#f2f8ff"], p=[.22, .26, .24, .18, .10])
        lay(im, mask([(x + np.cos(t) * s, y + np.sin(t) * s), (x + np.cos(t + 2) * s, y + np.sin(t + 2) * s), (x + np.cos(t + 4) * s * .8, y + np.sin(t + 4) * s * .8)]), str(c), .95)
    for a, c in ((.3, "#b8242e"), (1.9, "#2f7a44"), (3.3, "#b8242e"), (4.8, "#c8922e")):
        x, y = 276 + np.cos(a) * 29, 190 + np.sin(a) * 29
        lay(im, ell(x, y, 3.3, 3.3), c); lay(im, ell(x - 1, y - 1, 1, 1), "#ffffff", .9)
    for i, (x, y) in enumerate(LOCKS):
        latch(im, x, y, open_, 100 + i)
    lay(im, box(0, 296, W, H), ramp(.5 - (Y - 296) / 50, ["#020206", "#0c0c14", "#24222c"]))                # the sill and the first step
    lay(im, box(0, 296, W, 297.2), "#5a5260", .5)
    lay(im, box(DX0, 292, DX1, 296), "#020205")
    # his screen lights it from below on the left; everything else is night
    k = .38 + .95 * np.exp(-np.hypot((X - 130) / 190, (Y - 190) / 190) ** 2)
    im = im * (k[..., None] * hx("#c4dcf0") + hx("#101820") * .12)
    return np.clip(im, 0, 1)


def main():
    shut, op = (np.dstack([s, np.ones(s.shape[:2], np.float32)]).astype(np.float32) for s in (scene(), scene(True)))
    a, b = (px.grade(px.shrink(s, W, H, .7), 1.0, 1.08) for s in (shut, op))
    pal = palette([a, b], 72)
    a, b = (clean(snap(s, pal, .18), .03, 1) for s in (a, b))
    out = np.zeros((H + 5 * 36, W, 4), np.float32)
    out[:H] = a
    for i, (x, y) in enumerate(LOCKS):                          # each lock open: 72 wide from the frame to its right edge
        out[H + i * 36:H + i * 36 + 36, 0:72] = b[y - 18:y + 18, x - 48:x + 24]
    out[..., 3] = (out[..., 3] > 0)
    save(out, "reveal_key")


if __name__ == "__main__":
    main()
