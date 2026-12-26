#!/usr/bin/env python3
"""The boss room of episode 010: a cellar full of records on New Year's Eve, under the black board of 16l_boss_board.js.
Painted by code on the real pixels, without a new painting; the filing cabinets come from arena_office.png.

Usage: ep10_records.py [room] [parts] [tiles]        no name = all three
  arena_records        480x320  walls, shelves, the frame of the board, the belt he runs on
  arena_records_near   480x256  what hangs in front of the cellar windows: bars, garland (the sky behind them is drawn live)
  arena_records_parts  balloons, a bale of paper, the shredder's rollers
  tiles_records        tiles_gatehall in this light
The board has to sit where the fight expects it: opening [40, 22, 400, 150], clock [184, 154, 112, 36], floor on row 256.
"""
import sys

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi

import scenes_lib as L

px = L.px
W, H, BASE = 480, 320, 238                                  # BASE: where the wall meets the floor
X, Y = L.grid()
BOARD, CLOCK = [40, 22, 400, 150], [184, 154, 112, 36]
PANES = [[47 + i * 32, 180, 28, 24] for i in range(4)] + [[309 + i * 32, 180, 28, 24] for i in range(4)]          # the cellar windows, under the board
LAMPS = [[96, 214], [398, 209]]                              # desk lamps: where their light comes from
R = np.random.default_rng(10)


def hx(s):
    s = s.lstrip("#")
    return np.array([int(s[i:i + 2], 16) / 255 for i in (0, 2, 4)], np.float32)


def noise(w, h, cell, seed):
    g = np.random.default_rng(seed).random((h // cell + 3, w // cell + 3))
    y, x = np.mgrid[0:h, 0:w] / cell
    y0, x0 = y.astype(int), x.astype(int)
    fy, fx = y - y0, x - x0
    fy, fx = fy * fy * (3 - 2 * fy), fx * fx * (3 - 2 * fx)
    return ((g[y0, x0] * (1 - fx) + g[y0, x0 + 1] * fx) * (1 - fy) + (g[y0 + 1, x0] * (1 - fx) + g[y0 + 1, x0 + 1] * fx) * fy).astype(np.float32)


GRAIN = (np.random.default_rng(3).random((H, W)) - 0.5).astype(np.float32)
SMUT = noise(W, H, 13, 21) * 0.6 + noise(W, H, 5, 22) * 0.4


def rect(c, x, y, w, h, col, a=1.0):
    x0, y0, x1, y1 = max(0, x), max(0, y), min(c.shape[1], x + w), min(c.shape[0], y + h)
    if x1 > x0 and y1 > y0:
        c[y0:y1, x0:x1] = c[y0:y1, x0:x1] * (1 - a) + (hx(col) if isinstance(col, str) else col) * a


def poly(c, pts, col, a=1.0):
    m = L.poly(pts, c.shape[1], c.shape[0])[..., None] * a
    c[:] = c * (1 - m) + (hx(col) if isinstance(col, str) else col) * m


def shadow(c, x, y, w, h, k):
    x0, y0, x1, y1 = max(0, x), max(0, y), min(c.shape[1], x + w), min(c.shape[0], y + h)
    if x1 > x0 and y1 > y0:
        c[y0:y1, x0:x1] *= k


# ---- things, in their own colours, before any light --------------------------------------------------
KRAFT = ["8d7a5c", "7e6c50", "97835f", "6f6350", "857657", "76716a", "8a6f52"]


def box(c, x, y, w, h, r, lid=True):
    """An archive box from the front: lid, label with two lines of ink, a hole to pull it by."""
    k = hx(KRAFT[r.integers(len(KRAFT))]) * (0.86 + 0.24 * r.random())
    g = np.linspace(1.04, 0.80, h)[:, None, None] * np.linspace(1.05, 0.88, w)[None, :, None]
    w = min(w, c.shape[1] - x)
    c[y:y + h, x:x + w] = (k * g)[:, :w]
    rect(c, x + w - 1, y, 1, h, k * 0.5)
    rect(c, x, y + h - 1, w, 1, k * 0.45)
    if lid:
        q = max(3, h // 4)
        rect(c, x - 1, y, w + 2, q, k * 1.10)
        rect(c, x - 1, y, w + 2, 1, k * 1.42)
        rect(c, x - 1, y + q, w + 2, 1, k * 0.42)
        y0 = y + q + 2
    else:
        rect(c, x, y, w, 1, k * 1.3)
        y0 = y + 2
    if w > 12 and h > 11:
        lw = min(w - 6, 9 + int(r.integers(4)))
        lx = x + (w - lw) // 2 - int(r.integers(2))
        rect(c, lx, y0, lw, 5, "cfc7ae")
        rect(c, lx, y0 + 4, lw, 1, "a39a80")
        rect(c, lx + 1, y0 + 1, lw - 3 - int(r.integers(3)), 1, "4a4238")
        rect(c, lx + 1, y0 + 3, lw - 4 - int(r.integers(3)), 1, "6d6353")
        if h > 15:
            rect(c, x + w // 2 - 3, y + h - 5, 6, 2, k * 0.25)
    if r.random() < 0.16:                                   # a red tab: this one is due
        rect(c, x + 1, y0, 2, 5, "a83a34")


def files(c, x, y, w, h, r):
    """Loose files, spine by spine."""
    i = x
    while i < x + w:
        b = int(r.integers(2, 5))
        hh = h - int(r.integers(0, max(2, h // 3)))
        col = hx(["6b7a73", "8a8168", "5e6660", "a59b80", "7a5148", "4f625f", "b8ae94"][r.integers(7)]) * (0.75 + 0.3 * r.random())
        b = min(b, x + w - i)
        rect(c, i, y + h - hh, b, hh, col)
        rect(c, i, y + h - hh, b, 1, col * 1.3)
        rect(c, i + b - 1, y + h - hh, 1, hh, col * 0.45)
        if b > 2 and hh > 7:
            rect(c, i, y + h - hh + 2, b - 1, 2, "c9c0a6")
        i += b


def shelf(c, x, y, w, levels, r, dark="1b2a2b", post=3):
    """Steel shelving: levels = rows of the boards, top to bottom."""
    top = levels[0]
    rect(c, x, y, w, levels[-1] - y + 1, "10191b")
    prev = y
    for b in levels:
        room = b - prev - 1
        i = x + post
        while i < x + w - post - 5:
            q = r.random()
            if q < 0.12:
                i += int(r.integers(5, 11))
                continue
            if q < 0.3 or room < 11:
                bw = min(int(r.integers(9, 20)), x + w - post - i)
                files(c, i, b - max(6, room - 3), bw, max(6, room - 3), r)
            else:
                bw = min(int(r.integers(17, 25)), x + w - post - i)
                bh = min(room - 1, int(r.integers(13, 19)))
                if bw > 10:
                    box(c, i, b - bh, bw - 1, bh, r)
                    if room - bh > 9 and r.random() < 0.6:   # another one on top of it
                        box(c, i + 2, b - bh - (room - bh - 1), bw - 5, room - bh - 1, r)
            i += bw
        shadow(c, x + post, prev + 1, w - 2 * post, 3, 0.45)          # the board above throws its shadow
        shadow(c, x + post, prev + 4, w - 2 * post, 2, 0.75)
        prev = b + 2
        rect(c, x, b, w, 1, "7d918e")
        rect(c, x, b + 1, w, 2, "34474a")
        rect(c, x, b + 3, w, 1, "0b1213")
    for u in (x, x + w - post):
        rect(c, u, y - 2, post, levels[-1] - y + 4, "42575a")
        rect(c, u, y - 2, 1, levels[-1] - y + 4, "718583")
        rect(c, u + post - 1, y - 2, 1, levels[-1] - y + 4, "142022")
        for q in range(y, levels[-1], 5):
            rect(c, u + 1, q, 1, 2, "0a1011")


def cabinets(c, x, y, r):
    """The steel drawers of arena_office, straightened, two high."""
    src = px.load(px.OUT / "arena_office.png")[..., :3]
    cell = src[86:112, 24:41]
    cell = cell / cell.mean() * 0.36
    for j in range(2):
        for i in range(4):
            q = cell * (0.85 + 0.25 * r.random())
            h, w = q.shape[:2]
            g = q.mean(2, keepdims=True) * np.array([0.92, 1.05, 1.0], np.float32)
            c[y + j * (h - 1):y + j * (h - 1) + h, x + i * w:x + i * w + w] = np.clip(g, 0, 1)
            rect(c, x + i * w, y + j * (h - 1), w, 1, "8fa3a0", 0.8)
            rect(c, x + i * w + w - 1, y + j * (h - 1), 1, h, "0b1213")
            rect(c, x + i * w + 5, y + j * (h - 1) + 6, 7, 4, "bdb59d")
            rect(c, x + i * w + 6, y + j * (h - 1) + 7, 5, 1, "4b453a")
            rect(c, x + i * w + 5, y + j * (h - 1) + 15, 7, 2, "96a7a4")
            rect(c, x + i * w + 5, y + j * (h - 1) + 17, 7, 1, "0c1415")


def desk(c, x, y, w):
    rect(c, x, y, w, 2, "a58156")
    rect(c, x, y, w, 1, "d0a673")
    rect(c, x, y + 2, w, 1, "2c2016")
    rect(c, x + 2, y + 3, w - 4, BASE - y - 3, "0f1515")
    for q in (x + 1, x + w - 15):
        rect(c, q, y + 3, 14, BASE - y - 3, "6e5539")
        rect(c, q, y + 3, 1, BASE - y - 3, "8d6f4c")
        rect(c, q + 13, y + 3, 1, BASE - y - 3, "2b2017")
        for j in range(2):
            rect(c, q + 1, y + 3 + j * 6, 12, 1, "3a2b1d")
            rect(c, q + 5, y + 6 + j * 6, 4, 1, "d9b77f")


def pile(c, x, y, w, h, r, n=None):
    """A heap of shredded paper: thin pale curls over a dark heart. y is the ground."""
    xs = np.arange(w)
    top = h * np.sin(np.pi * np.clip((xs + 0.5) / w, 0, 1)) ** 0.8 * (0.86 + 0.28 * noise(w, 1, 4, int(r.integers(999)))[0])
    for i in xs:
        t = int(round(top[i]))
        if t > 0 and 0 <= x + i < W:
            rect(c, x + int(i), y - t, 1, t, "4e5350")
    for _ in range(n or w * h // 5):
        i = int(r.integers(w))
        t = int(round(top[i]))
        if t < 1:
            continue
        j = y - 1 - int(r.integers(t))
        k = 0.62 + 0.5 * r.random()
        ln = int(r.integers(2, 7))
        col = np.clip(hx(["d9d2bd", "c4bfae", "e6e0cc", "a9b2a8"][r.integers(4)]) * k, 0, 1)
        sl = [-1, 0, 0, 1][r.integers(4)]
        for q in range(ln):
            yy, xx = j + (sl if q > ln // 2 else 0), x + i + q
            if 0 <= xx < W and 0 <= yy < y and i + q < w and y - yy <= top[min(w - 1, i + q)] + 1:
                c[yy, xx] = col * (1.0 if q else 0.8)
    for i in xs:                                             # dark underneath
        if 0 <= x + i < W:
            shadow(c, x + int(i), y - 2, 1, 2, 0.72)


def shredder(c, flip):
    """An industrial shredder against the left wall (mirrored for the right). Its mouth faces the hall; the rollers are drawn live."""
    q = np.zeros((90, 44, 3), np.float32)
    a = np.zeros((90, 44), np.float32)

    def put(x, y, w, h, col, k=1.0):
        rect(q, x, y, w, h, col)
        a[max(0, y):y + h, max(0, x):x + w] = k
    # hopper on top: the paper comes down into it
    for i in range(12):
        put(1 + i // 2, 4 + i, 33 - i // 2 * 2, 1, hx("5d6f6c") * (1.15 - i * 0.05))
    put(0, 2, 36, 2, "93a5a1")
    put(0, 4, 36, 1, "26302f")
    put(4, 5, 28, 2, "0a0f10")
    put(8, 16, 22, 4, "2b3938")
    # the body
    put(0, 20, 37, 70, "4b6460")
    g = np.linspace(0.72, 1.18, 37)[None, :, None] * np.linspace(1.1, 0.72, 70)[:, None, None]
    q[20:90, 0:37] *= g
    put(0, 20, 37, 2, "9db1ac")
    put(35, 22, 2, 68, "8ba09b")
    put(0, 40, 37, 1, "1b2524")
    put(0, 41, 37, 1, "7c908c")
    for i in range(7):                                       # hazard stripes across its shoulder
        poly(q, [(i * 6 - 4, 33), (i * 6 - 1, 33), (i * 6 - 6, 39), (i * 6 - 9, 39)], "c79a3a")
        poly(q, [(i * 6 - 1, 33), (i * 6 + 2, 33), (i * 6 - 3, 39), (i * 6 - 6, 39)], "1a1c1b")
    rect(q, 35, 33, 9, 7, "000000")
    rect(q, 0, 33, 35, 1, "d9b04a", 0.35)
    put(0, 39, 35, 1, "15191a")
    # panel: a dial, two lights
    put(3, 24, 19, 7, "1a2423")
    put(4, 25, 5, 5, "c9c2aa")
    rect(q, 6, 26, 1, 3, "7a1f22")
    put(12, 26, 3, 3, "5f1d1f")
    put(17, 26, 3, 3, "214b38")
    for y0 in (23, 86):
        for x0 in (1, 32):
            put(x0, y0, 1, 1, "c1cfca")
    # the mouth: a black opening with a lip, open to the hall
    put(14, 45, 25, 41, "8ea39e")
    put(15, 46, 25, 39, "121a1a")
    put(17, 48, 24, 36, "050809")
    put(14, 86, 26, 2, "2c3a39")
    for j in range(5):
        rect(q, 4, 48 + j * 7, 7, 2, "1a2625")
        rect(q, 4, 50 + j * 7, 7, 1, "7d918d")
    a[45:86, 39:41] = 1
    if flip:
        q, a = q[:, ::-1], a[:, ::-1]
    x = 436 if flip else 0
    y = 166
    m = a[..., None]
    c[y:y + 90, x:x + 44] = c[y:y + 90, x:x + 44] * (1 - m) + q * m
    # its shadow on the wall
    return x


def frame(c, x, y, w, h, t, brass=True):
    """A heavy steel frame around the opening x, y, w, h."""
    rect(c, x - t - 1, y - t - 1, w + 2 * t + 2, h + 2 * t + 2, "050809")
    rect(c, x - t, y - t, w + 2 * t, h + 2 * t, "3b4e4f")
    rect(c, x - t, y - t, w + 2 * t, 1, "8aa19d")
    rect(c, x - t, y - t, 1, h + 2 * t, "6a807d")
    rect(c, x - t, y + h + t - 1, w + 2 * t, 1, "121b1c")
    rect(c, x + w + t - 1, y - t, 1, h + 2 * t, "1a2526")
    rect(c, x - 1, y - 1, w + 2, h + 2, "0a0f10")
    if brass:
        rect(c, x - 1, y + h, w + 2, 1, "b08d4c")
        rect(c, x - 1, y, 1, h, "8a6f3e")
        rect(c, x + w, y, 1, h, "8a6f3e")
    rect(c, x, y, w, h, "08070a")


def garland(c, a, pts, r, n):
    """A paper chain between two nails, ring by ring."""
    (x0, y0), (x1, y1), sag = pts
    cols = ["b8433c", "d2a13e", "3f8f86", "d9cfb4"]
    k = 0
    last = None
    for i in range(n + 1):
        t = i / n
        x, y = x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + sag * 4 * t * (1 - t)
        if last is None:
            last = (x, y)
            continue
        cx, cy = int(round((x + last[0]) / 2)), int(round((y + last[1]) / 2))
        col = hx(cols[k % 4])
        k += 1
        up = k % 2 == 0
        w, h = (5, 5) if up else (6, 3)
        for img, v in ((c, None), (a, 1)):
            if v is None:
                rect(img, cx - w // 2, cy - h // 2, w, h, col)
                rect(img, cx - w // 2, cy - h // 2, w, 1, np.clip(col * 1.35, 0, 1))
                rect(img, cx - w // 2, cy + h // 2, w, 1, col * 0.55)
                rect(img, cx - w // 2 + 1, cy - h // 2 + 1, w - 2, max(1, h - 2), col * 0.32)
            else:
                img[max(0, cy - h // 2):cy - h // 2 + h, max(0, cx - w // 2):cx - w // 2 + w] = 1
        last = (x, y)


# ---- the light --------------------------------------------------------------------------------------------
def lamp_light(x, y, r, squash=1.0):
    d = np.hypot(X - x, (Y - y) * squash)
    return np.clip(1 - d / r, 0, 1) ** 1.8


def light():
    """What falls on the room before the game's own lamps: petrol gloom, cold panes, two desk lamps, two red eyes."""
    amb = 0.34 + 0.12 * SMUT
    amb = amb * (1 - 0.35 * L.ramp(np.abs(X - 240), 150, 260))
    out = amb[..., None] * np.array([0.62, 0.95, 0.94], np.float32)
    for g in (0, 4):                                        # light falls from the windows, fans out, and dies on the floor
        x0, x1 = PANES[g][0], PANES[g + 3][0] + 28
        d = np.clip((Y - 196) / 60, 0, 1)
        s = 10 * d
        e = L.ramp(X, x0 - s - 6, x0 - s + 8) * (1 - L.ramp(X, x1 + s - 8, x1 + s + 6))
        k = e * L.ramp(Y, 178, 206) * (1 - 0.75 * d) * 0.52
        out += k[..., None] * np.array([0.42, 0.86, 0.82], np.float32)
    for x, y in LAMPS:
        k = lamp_light(x, y, 92, 1.0) * 1.25 + lamp_light(x, y, 34) * 0.9
        k = k * np.where(Y < y - 6, 0.35, 1.0)              # the shade keeps it down
        out += k[..., None] * np.array([1.05, 0.62, 0.25], np.float32)
    for x in (18, 462):
        out += (lamp_light(x, 84, 120, 0.7) * 0.34)[..., None] * np.array([0.8, 0.95, 0.8], np.float32)
        out += (lamp_light(x, 160, 60) * 0.5)[..., None] * np.array([1.0, 0.16, 0.14], np.float32)
    out += (np.clip(1 - np.abs(Y - 8) / 26, 0, 1) * 0.16)[..., None] * np.array([0.9, 0.75, 0.5], np.float32)
    return out


def room():
    c = np.zeros((H, W, 3), np.float32)
    # the wall: old glazed bricks up to the ceiling, stained
    c[:] = hx("55706b")
    for y in range(0, BASE, 8):
        o = 9 if (y // 8) % 2 else 0
        for x in range(-18 + o, W, 18):
            k = 0.84 + 0.26 * R.random()
            rect(c, x, y, 17, 7, hx("55706b") * k)
            rect(c, x, y, 17, 1, hx("7f9a93") * k)
        rect(c, 0, y + 7, W, 1, "24312f")
        for x in range(-18 + o, W, 18):
            rect(c, x + 17, y, 1, 7, "24312f")
    c *= (0.72 + 0.45 * SMUT)[..., None]
    # pipes along the ceiling
    rect(c, 0, 0, W, 17, "121b1c")
    for y, h, col in ((1, 5, "6d807c"), (8, 3, "8a6a48"), (13, 3, "4d6160")):
        g = np.sin(np.linspace(0.35, 2.9, h))[:, None, None]
        c[y:y + h, :] = hx(col) * (0.45 + 0.75 * g)
        for x in range(int(R.integers(20, 60)), W, 74):
            rect(c, x, y - 1, 5, h + 1, hx(col) * 0.62)
            rect(c, x, y - 1, 5, 1, hx(col) * 1.35)
    # the tall shelves at the sides, behind everything
    r = np.random.default_rng(31)
    shelf(c, 0, 18, 36, [44, 70, 96, 122, 148, 174], r)
    shelf(c, 445, 18, 35, [44, 70, 96, 122, 148, 174], r)
    # under the windows: low shelves, cabinets, two desks
    r = np.random.default_rng(47)
    shelf(c, 126, 211, 50, [236], r)
    shelf(c, 306, 211, 62, [236], r)
    cabinets(c, 206, 186, r)
    shelf(c, 178, 199, 27, [216, 236], r)
    shelf(c, 276, 199, 28, [216, 236], r)
    desk(c, 66, 221, 58)
    desk(c, 370, 221, 56)
    # on the desks: lamps, paper, a mug, a bottle and two glasses for midnight
    rect(c, 72, 217, 13, 4, "cfc7ae")
    rect(c, 72, 219, 13, 1, "8e8670")
    rect(c, 73, 215, 11, 2, "ded6bd")
    rect(c, 112, 215, 5, 6, "8c3a34")
    rect(c, 117, 216, 2, 3, "8c3a34")
    rect(c, 378, 210, 5, 11, "2d5a3c")
    rect(c, 379, 205, 3, 5, "2d5a3c")
    rect(c, 379, 204, 3, 2, "d2a13e")
    rect(c, 378, 213, 5, 4, "d9cfb4")
    for x in (412, 418):
        rect(c, x, 212, 4, 4, "a9c2bd")
        rect(c, x + 1, 216, 1, 4, "7f9793")
        rect(c, x, 220, 3, 1, "7f9793")
    # skirting, floor
    rect(c, 0, BASE - 2, W, 2, "0d1415")
    for y in range(BASE, 256):
        t = (y - BASE) / (256 - BASE)
        c[y] = hx("5b6f6b") * (0.78 + 0.3 * t) * (0.86 + 0.28 * SMUT[y][:, None])
    for y in (BASE + 4, BASE + 10):
        c[y] *= 0.66
    for x0, dx in ((40, -16), (120, -10), (206, -4), (276, 4), (362, 10), (440, 16)):
        for y in range(BASE, 256):
            i = int(round(x0 + dx * (y - BASE) / 18))
            c[y, max(0, min(W - 1, i))] *= 0.62
    mirror = c[2 * BASE - 256:BASE][::-1].copy()             # what stands there, upside down in the damp
    k = np.linspace(0.42, 0.08, 256 - BASE)[:, None, None]
    c[BASE:256] = c[BASE:256] * (1 - k) + mirror * k
    r = np.random.default_rng(53)
    for _ in range(90):                                      # strips that got away
        x, y, n = int(r.integers(40, 440)), int(r.integers(BASE + 2, 255)), int(r.integers(2, 7))
        rect(c, x, y, n, 1, hx("cfc9b6") * (0.55 + 0.5 * r.random()))
    lit = c * light()
    # depth: under the board, behind the shelves, along the skirting
    ao = np.ones((H, W), np.float32)
    ao *= 1 - 0.55 * np.clip(1 - (Y - 176) / 7, 0, 1) * (Y >= 176) * (np.abs(X - 240) < 206)
    ao *= 1 - 0.5 * np.clip(1 - np.abs(Y - BASE) / 5, 0, 1)
    ao *= 1 - 0.45 * np.clip(1 - (X - 36) / 9, 0, 1) * (X >= 35) * (Y > 176) * (Y < BASE)
    ao *= 1 - 0.45 * np.clip(1 - (444 - X) / 9, 0, 1) * (X <= 444) * (Y > 176) * (Y < BASE)
    lit *= ao[..., None]
    lit *= (1 + 0.10 * GRAIN)[..., None]
    # windows: a deep frame, and in it night; the bars go to the near layer
    for g in (0, 4):
        x0, x1 = PANES[g][0] - 4, PANES[g + 3][0] + 32
        rect(lit, x0 - 1, 177, x1 - x0 + 2, 30, "070c0d")
        rect(lit, x0, 178, x1 - x0, 28, "3e5452")
        rect(lit, x0, 205, x1 - x0, 1, "a8c4bc")
        rect(lit, x0 - 2, 206, x1 - x0 + 4, 2, "68807a")
        rect(lit, x0 - 2, 208, x1 - x0 + 4, 1, "0c1213")
        for q in PANES[g:g + 4]:
            n = np.linspace(0, 1, q[3])[:, None, None]
            lit[q[1]:q[1] + q[3], q[0]:q[0] + q[2]] = hx("0b1a22") * (1 - n) + hx("1c3a40") * n
    frame(lit, *BOARD, 5)
    for x in range(48, 440, 28):
        for y in (19, 174):
            if not (178 < x < 302 and y > 100):
                rect(lit, x, y, 1, 1, "b9cbc5")
    frame(lit, *CLOCK, 4)
    for x in (182, 297):
        for y in (152, 191):
            rect(lit, x, y, 1, 1, "cfdcd6")
    # the desk lamps stand before the window sills
    for x, y, d in ((96, 214, 1), (398, 209, -1)):
        rect(lit, x + d * 9 - 4, 219, 9, 2, "2e3d3c")
        poly(lit, [(x + d * 9 - 1, 219), (x + d * 9 + 1, 219), (x + d * 12 + 1, 207), (x + d * 12 - 1, 207)], "a58a4e")
        poly(lit, [(x + d * 12 - 1, 208), (x + d * 12, 206), (x + d * 2, y - 8), (x + d * 2 - 1, y - 6)], "a58a4e")
        poly(lit, [(x - 4, y - 9), (x + 4, y - 9), (x + 8, y - 2), (x - 8, y - 2)], "2f6a58")
        rect(lit, x - 4, y - 9, 8, 1, "7fc0a4")
    im = np.dstack([np.clip(lit, 0, 1), np.ones((H, W), np.float32)]).astype(np.float32)
    # shredders stand before all that; they bring some light of their own
    c2 = im[..., :3].copy()
    for f in (False, True):
        shredder(c2, f)
    lm = light() * 1.25 + 0.18
    m = np.any(np.abs(c2 - im[..., :3]) > 1e-6, axis=2)
    c2[m] = np.clip(c2[m] * lm[m], 0, 1)
    r = np.random.default_rng(71)
    pile(c2, 38, 256, 34, 11, r)
    pile(c2, 410, 256, 32, 9, r)
    m2 = np.any(np.abs(c2 - im[..., :3]) > 1e-6, axis=2) & ~m
    c2[m2] = np.clip(c2[m2] * (light()[m2] * 1.2 + 0.12), 0, 1)
    im[..., :3] = c2
    under(im)
    im[..., :3] = np.clip(im[..., :3], 0, 1)
    im = px.grade(im, 0.95, 1.08)
    pal = px.palette([im], 84)
    out = px.snap(im, pal, 0.22)
    out[..., 3] = 1
    L.dots(out, [(5, 191, "#ff5a4a"), (13, 193, "#ff5a4a")])
    L.save_scene(out, "arena_records", {"board": BOARD, "clock": CLOCK, **{f"pane{i}": q for i, q in enumerate(PANES)}, "lamp0": LAMPS[0] + [1, 1], "lamp1": LAMPS[1] + [1, 1]})
    near(pal)
    return out


def under(im):
    """What he runs on: the belt that takes the paper to the shredders. Its marks, rollers and teeth are drawn live over it."""
    c = im[..., :3]
    c[256:] = hx("0a1112")
    rect(c, 0, 256, W, 1, "a9c4bb")
    rect(c, 0, 257, W, 1, "4a5f5b")
    rect(c, 0, 258, W, 5, "1b2726")
    rect(c, 0, 263, W, 1, "070b0c")
    # the girder in front of the rollers
    for y, col in ((276, "5d726e"), (277, "2c3b3a"), (278, "243231"), (279, "1c2827"), (280, "172120"), (281, "0a0f10")):
        rect(c, 0, y, W, 1, col)
    for x in range(12, W, 24):
        rect(c, x, 278, 2, 2, "6f8580")
        rect(c, x + 1, 279, 1, 1, "0a0f10")
    # below: bales of what has been, pressed, tied, stacked up into the dark
    r = np.random.default_rng(83)
    y = 283
    while y < H:
        x = -int(r.integers(0, 30))
        while x < W:
            w = int(r.integers(38, 58))
            k = (0.62 + 0.3 * r.random()) * (1 - 0.55 * (y - 283) / 40)
            for j in range(16):
                if y + j >= H:
                    break
                run = np.random.default_rng(int(r.integers(1 << 30)))
                row = hx("6b7a72") * k * (0.42 + 0.72 * np.repeat(run.random((w // 5 + 2, 1)) ** 1.3, 5, 0)[run.integers(5):][:w - 2])
                x0, x1 = max(0, x), min(W, x + w - 2)
                if x1 > x0:
                    c[y + j, x0:x1] = row[x0 - x:x1 - x]
            rect(c, x, y, w - 2, 1, hx("a8b5a9") * k)
            for t in (w // 4, 3 * w // 4):
                rect(c, x + t, y, 1, 16, hx("20302e") * k)
                rect(c, x + t + 1, y, 1, 16, hx("9a7f4a") * k)
            x += w
        y += 18
    c[281:] *= np.linspace(0.92, 0.42, H - 281)[:, None, None]


def near(pal):
    n = np.zeros((256, W, 3), np.float32)
    a = np.zeros((256, W), np.float32)
    for g in (0, 4):
        for q in PANES[g:g + 4]:                              # one bar across each pane, dirt in its corners, snow on the sill
            x, y, w, h = q
            rect(n, x + w // 2, y, 1, h, "2c403e")
            a[y:y + h, x + w // 2] = 1
            rect(n, x, y + 9, w, 1, "2c403e")
            a[y + 9, x:x + w] = 1
            for i in range(w):
                t = int(round(1.4 + 2.4 * noise(W, 1, 7, 90 + g)[0][x + i]))
                rect(n, x + i, y + h - t, 1, t, "9fbdb8")
                rect(n, x + i, y + h - t, 1, 1, "d8ebe4")
                a[y + h - t:y + h, x + i] = 1
    r = np.random.default_rng(97)
    garland(n, a, ((44, 175), (180, 180), 9), r, 30)
    garland(n, a, ((300, 180), (396, 176), 8), r, 21)
    garland(n, a, ((396, 176), (405, 205), 1), r, 7)            # the last nail gave way
    im = np.dstack([n, a]).astype(np.float32)
    k = (light()[:256] * 0.9 + 0.42)
    g = np.zeros((256, W), bool)
    g[:] = a > 0
    im[..., :3] = np.clip(im[..., :3] * np.where((Y[:256] > 172)[..., None], np.clip(k, 0, 1.25), 1), 0, 1) * g[..., None]
    out = px.snap(im, np.concatenate([px.palette([im], 40), pal]), 0)
    out[..., 3] = a
    out[..., :3] *= a[..., None]
    L.save(out, "arena_records_near")


# ---- small things ---------------------------------------------------------------------------------------------
def disc(n, fn):
    y, x = np.mgrid[0:n, 0:n] + 0.5
    return fn(x, y)


def balloon(w, h, slack):
    """Gold, and losing heart: the more slack, the more wrinkles and the lower the light on it."""
    im = np.zeros((h + 5, w, 4), np.float32)
    y, x = np.mgrid[0:h + 5, 0:w] + 0.5
    u, v = (x - w / 2) / (w / 2), (y - h * 0.46) / (h * 0.5)
    v = np.where(v > 0, v * (1 - 0.10 * slack), v)
    wide = np.where(v > 0, 1 - 0.34 * v ** 2 * (1 + slack * 0.4), 1.0)
    d = np.hypot(u / wide, v)
    m = d < 0.98
    li = np.clip(1.02 - np.hypot(u + 0.38, v + 0.42) * 0.72, 0, 1)
    if slack:
        li = li * (0.8 + 0.2 * np.sin(u * 9 + v * 5 * slack)) - 0.06
    ramp = np.array([hx("3a2410"), hx("7c5318"), hx("b9862c"), hx("e2b54a"), hx("fbe08a"), hx("fff6cc")])
    q = np.clip(li * 5.2, 0, 4.99)
    i = q.astype(int)
    im[..., :3] = ramp[i] * (1 - (q - i))[..., None] + ramp[np.minimum(5, i + 1)] * (q - i)[..., None]
    im[..., 3] = m
    k = w // 2
    im[h - 1:h + 2, k - 1:k + 2] = [*hx("7c5318"), 1]
    im[h + 1, k - 2:k + 3] = [*hx("b9862c"), 1]
    im[..., :3] *= im[..., 3:] * (0.80 - 0.10 * slack) * np.array([1.0, 0.97, 0.88], np.float32)
    return px.outline(im, "140c08")


def bale(n=30):
    """A round bale of shredded logs, tied twice. It rolls."""
    r = np.random.default_rng(5)
    y, x = np.mgrid[0:n, 0:n] + 0.5
    dx, dy = x - n / 2, y - n / 2
    d, t = np.hypot(dx, dy), np.arctan2(dy, dx)
    im = np.zeros((n, n, 4), np.float32)
    rough = n / 2 - 0.6 - 0.9 * noise(64, 1, 4, 4)[0][((t + np.pi) / (2 * np.pi) * 63).astype(int)]
    ring = 0.5 + 0.5 * np.sin(d * 2.4 + t * 1.0 + 0.9 * np.sin(t * 3))
    k = 0.52 + 0.42 * ring + 0.22 * (r.random((n, n)) - 0.5)
    im[..., :3] = hx("dcd4bd") * k[..., None]
    im[..., 3] = d < rough
    for _ in range(26):                                       # single strips stand out
        a, q = r.random() * 6.28, 3 + r.random() * (n / 2 - 5)
        for s in np.linspace(0, 0.7, 7):
            i, j = int(n / 2 + np.cos(a + s) * q), int(n / 2 + np.sin(a + s) * q)
            im[j, i, :3] = hx("fbf6e4") if _ % 3 else hx("6d6a5c")
    for a in (0.5, 2.6):                                      # twine
        for q in np.arange(-n / 2, n / 2, 0.5):
            i, j = int(n / 2 + np.cos(a) * q - np.sin(a) * 2), int(n / 2 + np.sin(a) * q + np.cos(a) * 2)
            if 0 <= i < n and 0 <= j < n and im[j, i, 3] > 0:
                im[j, i, :3] = hx("9a4038")
    edge = d > n / 2 - 2.6
    im[edge, :3] *= 0.62
    im[..., :3] = np.clip(im[..., :3], 0, 1) * im[..., 3:]
    return px.outline(im, "0b0f10")


def roller(n, turn):
    """A roller of the mouth seen from the end: eight hooked teeth around a hub. turn 0..1 = one tooth further."""
    im = np.zeros((n, n, 4), np.float32)
    k = 8
    pts = []
    m = Image.new("L", (n * 8, n * 8))
    dr = ImageDraw.Draw(m)
    c0, R0, R1 = n * 4, n * 4 - 4, n * 4 * 0.62
    for i in range(k):
        a = (i + turn) / k * 2 * np.pi
        for da, q in ((0, R1), (0.10, R0), (0.34, R1 * 1.06)):
            pts.append((c0 + np.cos(a + da) * q, c0 + np.sin(a + da) * q))
    dr.polygon(pts, fill=255)
    al = np.asarray(m.resize((n, n), Image.BOX), np.float32) / 255
    y, x = np.mgrid[0:n, 0:n] + 0.5
    d = np.hypot(x - n / 2, y - n / 2)
    li = np.clip(0.75 - ((x - n / 2) + (y - n / 2)) / n * 0.8, 0.2, 1.2)
    im[..., :3] = hx("a9bdb8") * li[..., None]
    out = d > n / 2 * 0.72
    im[out, :3] = np.clip(im[out, :3] * 1.35, 0, 1)
    hub = d < n * 0.26
    im[hub, :3] = hx("2a3837") * li[hub][:, None]
    im[d < n * 0.10, :3] = hx("c79a3a")
    im[..., 3] = al > 0.45
    im[..., :3] = np.clip(im[..., :3], 0, 1) * im[..., 3:]
    return px.outline(im, "060a0b")


def parts():
    items = {"gold": balloon(19, 23, 0), "gold2": balloon(17, 20, 0.8), "flat": balloon(16, 13, 1.7), "bale": bale()}
    for i in range(4):
        items[f"roll{i}"] = roller(19, i / 4)
    pal = px.palette(list(items.values()), 60)
    pos, x, y, row, w = {}, 0, 0, 0, 180
    for n, im in items.items():
        h, ww = im.shape[:2]
        if x + ww > w:
            x, y, row = 0, y + row + 1, 0
        ax, ay = {"gold": (ww // 2, h - 1), "gold2": (ww // 2, h - 1), "flat": (ww // 2, h - 1)}.get(n, (ww // 2, h // 2))
        pos[n] = [x, y, ww, h, ax, ay]
        x, row = x + ww + 1, max(row, h)
    sh = np.zeros((y + row, w, 4), np.float32)
    for n, im in items.items():
        q = px.snap(im, pal, 0)
        q[..., :3] *= q[..., 3:]
        a, b, ww, h = pos[n][:4]
        sh[b:b + h, a:a + ww] = q
    L.save(sh, "arena_records_parts", {"type": "parts", "parts": pos})


def tiles():
    src = px.load(px.OUT / "tiles_gatehall.png")
    lab = px.oklab(src[..., :3])
    lab[..., 1] = lab[..., 1] * 0.4 - 0.022
    lab[..., 2] = lab[..., 2] * 0.4 - 0.002
    out = np.dstack([np.clip(px.from_oklab(lab), 0, 1), src[..., 3]]).astype(np.float32)
    L.save(out, "tiles_records")


if __name__ == "__main__":
    todo = sys.argv[1:] or ["room", "parts", "tiles"]
    for t in todo:
        {"room": room, "parts": parts, "tiles": tiles}[t]()
