#!/usr/bin/env python3
"""Pictures for the wall of screens (episode 008, level 3): python3 art/lost_e5.py [asleep] [parts]

  reveal_asleep   what the last screen shows: him in bed, 480x320; the quilt lies on a layer of its own, so that it can breathe
  boss_screens    parts: a strip of tape for each of the nine screens, the three heroes from behind and from above,
                  and for each of their 27 frames a little square that takes the hat off
Raw art used: the painter's portraits (cast/faces.png), the basement (scenes/duo_basement_a.png), the cover with the
taped lens (a8/lost_trio_a.png). The bed, the quilt, the pillow, the shelf and the clock are computed here.
"""
import json
import pathlib
import sys

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi

HERE = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "tools"))
from pixelize import (OUT, from_oklab, grade, hard_alpha, load, oklab, outline, palette, save, shrink, snap, to_img)  # noqa: E402

GEN = pathlib.Path("/home/claude/work/gen")
K = 3                                                    # everything is computed at three times its size
RNG = np.random.default_rng(307)


def rgb(h):
    return np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)], np.float32)


def noise(h, w, s, seed, sx=None):
    """Smooth noise, mean 0, about -1..1. s: size of its features in px; sx: size across, if not the same."""
    r = np.random.default_rng(seed)
    n = ndi.gaussian_filter(r.standard_normal((h, w)).astype(np.float32), (s, sx or s), mode="wrap")
    return n / (np.abs(n).max() + 1e-6)


def over(base, top, x, y):
    """Paste an RGBA picture on an RGB one."""
    h, w = top.shape[:2]
    H, W = base.shape[:2]
    x0, y0, x1, y1 = max(0, x), max(0, y), min(W, x + w), min(H, y + h)
    if x1 <= x0 or y1 <= y0:
        return
    t = top[y0 - y:y1 - y, x0 - x:x1 - x]
    a = t[..., 3:]
    base[y0:y1, x0:x1] = base[y0:y1, x0:x1] * (1 - a) + t[..., :3] * a


# ------------------------------------------------------------------ the bed
W, H = 480 * K, 320 * K
MOON, NIGHT, CLOCK = rgb("b4c8ff"), rgb("1b2547"), rgb("ff3a34")


def wall():
    """The clippings above his bed, in the dark."""
    src = load(GEN / "scenes" / "duo_basement_a.png")[..., :3]
    band = src[40:392, 6:1264]
    pic = np.asarray(Image.fromarray((band * 255).astype(np.uint8)).resize((W, int(352 * W / 1258)), Image.LANCZOS), np.float32) / 255
    out = np.zeros((H, W, 3), np.float32)
    h = pic.shape[0]
    out[:h] = pic
    row = pic[h - 30:h].mean((0, 1))
    out[h:] = row
    f = np.clip((np.arange(H) - h + 90) / 90, 0, 1)[:, None, None]
    grain = 1 + 0.16 * noise(H, W, 5, 3)[..., None] + 0.1 * noise(H, W, 40, 4)[..., None]
    out = out * (1 - f) + (row * grain) * f
    lab = oklab(np.clip(out, 0, 1))
    lab[..., 0] = np.clip(lab[..., 0] * 0.96, 0, 1)
    out = from_oklab(lab).astype(np.float32)
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    beam = np.exp(-(((xx - 150 * K) + (yy - 60 * K) * 0.9) / (120 * K)) ** 2)            # moonlight from a high window on the left
    lum = out.mean(-1, keepdims=True)
    red = np.clip((out[..., :1] - out[..., 1:2]) * 3.2 - 0.1, 0, 1)
    lit = lum * (0.5 + 1.25 * beam[..., None]) * MOON * 1.25 + red * rgb("ff3b4e") * (0.22 + 0.42 * beam[..., None])
    return np.clip(lit, 0, 1).astype(np.float32)


def soft_poly(pts, blur=0):
    im = Image.new("L", (W, H), 0)
    ImageDraw.Draw(im).polygon([(x * K, y * K) for x, y in pts], fill=255)
    a = np.asarray(im, np.float32) / 255
    return ndi.gaussian_filter(a, blur * K) if blur else a


def shade(n, col, warm=None, amb=0.16, gain=1.0):
    """n: normals (x right, y up, z to us). Moon from the upper left, a little from behind; the red clock from the upper right."""
    l = np.array([-0.46, 0.78, 0.36], np.float32); l /= np.linalg.norm(l)
    d = np.clip((n * l).sum(-1), 0, 1)
    out = col * (NIGHT * amb * 4.2 + MOON * (d[..., None] ** 1.25) * 1.02 * gain)
    if warm is not None:
        out = out + col * CLOCK * warm[..., None]
    return out


def clock_light(xx, yy, nx, ny, depth):
    """How much of the clock's red falls on a point (final px) with this normal. The clock hangs at 398, 92."""
    dx, dy = 398 - xx, yy - 96
    r = np.sqrt(dx * dx + dy * dy + 700)
    return np.clip((nx * dx + ny * dy + 14) / r, 0, 1) * np.clip(1.25 - r / 230, 0, 1) ** 1.6 * depth


def pillow(head_mask):
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32) / K
    cx, cy, rx, ry = 112, 222, 124, 47
    wob = noise(H, W, 26 * K, 11) * 0.035
    u, v = (xx - cx) / rx, (yy - cy) / ry
    pinch = 1 + 0.12 * np.clip(np.abs(u), 0, 1.1) ** 5 * np.clip(np.abs(v), 0, 1.1) ** 2          # four corners that stick out
    d = np.clip((np.abs(u) ** 3.1 + np.abs(v) ** 2.6) ** (1 / 2.8) / pinch + wob, 0, None)
    z = np.sqrt(np.clip(1 - d ** 3, 0, 1)) * 40
    press = ndi.gaussian_filter(head_mask, 9 * K)                             # his head sinks in, and the cloth runs toward it
    z = z - press * 13
    ang = np.arctan2(yy - 190, xx - 118)
    rr = np.hypot((xx - 118) / 1.35, yy - 190)
    folds = np.sin(ang * 17 + noise(H, W, 34 * K, 12) * 6) * np.exp(-((rr - 60) / 30) ** 2) * (1.6 + noise(H, W, 40 * K, 15))
    z = z + folds + noise(H, W, 10 * K, 13) * 1.5 + noise(H, W, 30 * K, 14) * 3
    gy, gx = np.gradient(z, 1.0 / K)
    n = np.dstack([-gx, gy, np.ones_like(z) * 1.05]); n /= np.linalg.norm(n, axis=-1, keepdims=True)
    a = np.clip((1 - d) * 60, 0, 1) * (xx < 262)
    line = np.abs(((xx * 0.96 + yy * 0.26 + z * 0.3) / 11) % 1 - 0.5) < 0.11
    col = np.where(line[..., None], rgb("8ea0d6"), rgb("ece7da"))
    lit = shade(n, col, clock_light(xx, yy, n[..., 0], n[..., 1], 0.3), 0.2, 0.92)
    contact = ndi.gaussian_filter(np.roll(head_mask, (8 * K, 4 * K), (0, 1)), 6 * K)
    lit *= (1 - 0.62 * np.clip(contact * 1.2, 0, 1))[..., None]
    lit *= (1 - 0.55 * np.clip((yy - 232) / 36, 0, 1))[..., None]
    return np.dstack([lit, a]).astype(np.float32)


FAB = ["a4485a", "b98a3a", "38787a", "c9bda4", "44548f", "68824f", "a4603a", "74507f", "b3aac0", "506c9a"]


def quilt(breath):
    """The blanket over him, drawn from the wall toward us: a height field, one patch of cloth after the other. breath 0..1."""
    X = np.arange(W, dtype=np.float32) / K
    pic = np.zeros((H, W, 3), np.float32); alpha = np.zeros((H, W), np.float32)
    # how high he is under it, along his body: chest, belly, hip
    chest = np.exp(-((X - 292) / 56) ** 2) * (47 + 7.5 * breath)
    belly = np.exp(-((X - 392) / 74) ** 2) * (37 + 3.0 * breath)
    legs = 1 / (1 + np.exp(-(X - 430) / 16)) * 30
    ridge = np.maximum(np.maximum(chest, belly), legs) * 0.55 + (chest ** 3 + belly ** 3 + legs ** 3) ** (1 / 3) * 0.45
    ridge *= 1 / (1 + np.exp(-(X - 214) / 9)) * 0.55 + 0.45
    wide = 30 + ridge * 0.42
    N1 = noise(700, W, 16, 21, 34 * K / 2); N2 = noise(700, W, 7, 22, 12 * K / 2); N3 = noise(700, W, 26, 23, 70 * K / 2)
    drop = noise(700, W, 60, 24, 8 * K)
    pitch = 0.36                                                              # we look down on the bed a little
    Zb, Zf = -58.0, 62.0
    steps = 1500
    lastu = None
    for i in range(steps):
        s = i / steps
        if s < 0.62:                                                          # on top of the bed
            Z = Zb + (Zf - Zb) * s / 0.62
            q = min(699, int(s / 0.62 * 500))
            wr = N1[q] * 3.1 + N2[q] * 1.1 + N3[q] * 4.0
            Y = ridge * np.exp(-np.abs(Z / wide) ** 2.3) + wr * (0.45 + 0.55 * np.clip((Z + 20) / 60, 0, 1))
            round_ = np.clip((Z - Zf + 13) / 13, 0, 1)
            Y = Y - round_ ** 2 * 7
            v = Z
        else:                                                                 # and down the side
            f = (s - 0.62) / 0.38
            q = min(699, 500 + int(f * 199))
            wr = N1[499] * 3.1 + N2[499] * 1.1 + N3[499] * 4.0
            Y = (ridge * np.exp(-np.abs(Zf / wide) ** 2.3) + wr) * (1 - f) ** 2 - 7 - f * 92
            Z = Zf + 3 + drop[q] * (2 + 9 * f) + np.sin(X * 0.115 + drop[q] * 1.6) * (1 + 5.5 * f)
            v = Zf + 4 + f * 92
        sy = (230 - Y * 0.93 + (Z if np.ndim(Z) else np.full(W, Z, np.float32)) * pitch) * K
        # normal by differences along the body and toward us
        Yx = np.gradient(np.asarray(Y, np.float32), 1.0 / K)
        if s < 0.62:
            if lastu is None:
                Yz = np.zeros(W, np.float32)
            else:
                Yz = (Y - lastu) / ((Zf - Zb) / (0.62 * steps))
            n = np.stack([-Yx, np.ones(W, np.float32), -Yz], -1)
        else:
            Zx = np.gradient(Z, 1.0 / K)
            n = np.stack([-Zx, np.full(W, 0.16, np.float32), np.ones(W, np.float32)], -1)
        lastu = np.asarray(Y, np.float32)
        # the cloth: patches as large as a hand, seams between them
        edge = 236 - 34 * min(1, s / 0.55) + 5 * np.sin(s * 11)               # where the blanket ends: open toward his chin
        U = X - edge + ridge * 0.35
        size = 33.0
        pu, pv = (U - 26) / size, (v + 70) / size
        iu, iv = np.floor(pu).astype(int), int(np.floor(pv))
        fu, fv = pu - iu, pv - iv
        k = (iu * 7 + iv * 13 + (iu * iv) % 5 * 3) % len(FAB)
        col = np.array([rgb(c) for c in FAB])[k]
        kind = (iu * 5 + iv * 3) % 5
        pat = np.zeros(W, np.float32)
        pat = np.where(kind == 1, ((fu * 6).astype(int) % 2 == 0) * 0.5, pat)                                                   # stripes
        pat = np.where(kind == 2, (((fu * 5) % 1 - 0.5) ** 2 + ((fv * 5) % 1 - 0.5) ** 2 < 0.07) * 0.75, pat)                  # dots
        pat = np.where(kind == 3, (((fu * 5).astype(int) % 2 == 0) * 0.3 + (int(fv * 5) % 2 == 0) * 0.3), pat)                 # check
        pat = np.where(kind == 4, (np.abs(((fu + fv) * 4) % 1 - 0.5) < 0.14) * 0.6, pat)                                       # diagonal
        col = col * (1 - pat[:, None] * 0.55) + rgb("f2ead8") * pat[:, None] * 0.55
        seam = np.minimum(np.minimum(fu, 1 - fu), min(fv, 1 - fv))
        puff = np.clip(seam * 7, 0, 1)
        n[:, 0] += np.where(fu < 0.16, -1, np.where(fu > 0.84, 1, 0)) * (1 - puff) * 0.75
        if s < 0.62:
            n[:, 2] += (-1 if fv < 0.16 else (1 if fv > 0.84 else 0)) * (1 - puff) * 0.75
        else:
            n[:, 1] += (1 if fv < 0.16 else (-1 if fv > 0.84 else 0)) * (1 - puff) * 0.6
        col = col * (0.42 + 0.58 * puff)[:, None]
        # the sheet, folded back over the blanket
        cuff = (U > 0) & (U < 27)
        roll = np.clip(np.sin(np.clip(U / 27, 0, 1) * np.pi), 0, 1)
        col = np.where(cuff[:, None], rgb("efeade") * (0.72 + 0.28 * roll)[:, None], col)
        n[:, 0] = np.where(cuff, n[:, 0] - np.cos(np.clip(U / 27, 0, 1) * np.pi) * 0.85, n[:, 0])
        n /= np.linalg.norm(n, axis=-1, keepdims=True)
        ys = np.broadcast_to(np.asarray(sy, np.float32), (W,))
        warm = clock_light(X, ys / K, n[:, 0], n[:, 1], 1.0)
        g = col.mean(-1, keepdims=True); col = g + (col - g) * 0.72                # colours tire at night
        lit = shade(n, col.astype(np.float32) * 0.78, warm, 0.13, 1.0 if s < 0.62 else 1 - 0.4 * min(1, f * 5))
        if s >= 0.62:
            lit *= (1 - 0.5 * f)
        yi = np.clip(np.round(ys).astype(int), 0, H - 1)
        ok = (U > 0) & (ys < H) & (ys >= 0)
        xi = np.where(ok)[0]
        for dy in (0, 1, 2):
            yk = np.minimum(yi[xi] + dy, H - 1)
            pic[yk, xi] = lit[xi]; alpha[yk, xi] = 1
    a = ndi.binary_closing(alpha > 0.5, np.ones((5, 3)))
    hole = a & (alpha < 0.5)
    if hole.any():
        idx = ndi.distance_transform_edt(alpha < 0.5, return_distances=False, return_indices=True)
        pic[hole] = pic[idx[0][hole], idx[1][hole]]
    return np.dstack([np.clip(pic, 0, 1), a.astype(np.float32)]).astype(np.float32)



def sleeper(jaw):
    """His head from the portrait: green screen light becomes moonlight, then he is laid down. jaw 0..1: how far the mouth closes."""
    im = load(GEN / "cast" / "faces.png")[480:960, 960:1440].copy()
    a = im[..., 3] >= 0.5
    lab, n = ndi.label(a)
    a = lab == (np.argmax(ndi.sum(a, lab, range(1, n + 1))) + 1)
    im[..., 3] = a
    if jaw:                                                                   # the lower lip and the chin come up; everything below follows
        h, w = a.shape
        yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
        side = np.clip(1 - np.abs(xx - 285) / 95, 0, 1); side = side * side * (3 - 2 * side)
        lift = 26 * jaw * side * np.clip((yy - 285) / 55, 0, 1) * np.clip((480 - yy) / 90, 0, 1)
        for c in range(4):
            im[..., c] = ndi.map_coordinates(im[..., c], [yy + lift, xx], order=1, mode="nearest")
        im[..., 3] = im[..., 3] >= 0.5
    m = Image.new("L", (480, 480), 0)                                         # the far shoulder would stick up behind the blanket
    ImageDraw.Draw(m).polygon([(334, 345), (352, 372), (330, 430), (318, 480), (480, 480), (480, 330), (345, 325)], fill=255)
    im[..., 3] *= np.asarray(m) < 128
    m = Image.new("L", (480, 480), 0)
    ImageDraw.Draw(m).polygon([(112, 5), (128, 5), (150, 24), (225, 36), (290, 66), (322, 92), (270, 93), (235, 106), (205, 129), (175, 149), (130, 170), (88, 180), (94, 140), (118, 75)], fill=255)
    hat = ndi.gaussian_filter(np.asarray(m, np.float32) / 255, 1.5)[..., None]
    p = im[..., :3]
    p = p * (1 - hat) + np.clip((p - 0.42) * 1.5 + 0.56, 0, 1) * hat
    lum = (p @ np.array([0.3, 0.59, 0.11], np.float32))[..., None]
    green = np.clip((p[..., 1:2] - np.maximum(p[..., :1], p[..., 2:3])) * 5 - 0.05, 0, 1)
    cyan = np.clip((np.minimum(p[..., 1:2], p[..., 2:3]) - p[..., :1]) * 4 - 0.3, 0, 1) * (lum > 0.25)
    m = np.clip(green + cyan * 0.6, 0, 1)
    p = p * (1 - m) + (lum * 1.75 + 0.06) * MOON * m
    im[..., :3] = np.clip(p, 0, 1)
    return im


def lay(im, scale, deg):
    pic = Image.fromarray((np.dstack([im[..., :3] * im[..., 3:], im[..., 3]]) * 255).astype(np.uint8), "RGBA")
    w, h = pic.size
    pic = pic.resize((round(w * scale), round(h * scale)), Image.LANCZOS).rotate(deg, Image.BICUBIC, expand=True)
    q = np.asarray(pic, np.float32) / 255
    q = np.dstack([q[..., :3] / np.maximum(q[..., 3:], 1e-3), q[..., 3]])
    return np.clip(q, 0, 1).astype(np.float32)


def night_head(q, x0, y0):
    """Night falls on him: cooler, darker below, and a little red from the clock on what looks to the right."""
    h, w = q.shape[:2]
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    X, Y = (xx + x0) / K, (yy + y0) / K
    p = q[..., :3]
    lum = (p @ np.array([0.3, 0.59, 0.11], np.float32))[..., None]
    cool = p * 0.62 + lum * MOON * 0.42
    top = np.clip(1.22 - (Y - 100) / 190, 0.45, 1.2)[..., None]
    out = cool * top * np.array([0.92, 0.95, 1.12], np.float32)
    r = np.sqrt((398 - X) ** 2 + (Y - 96) ** 2)
    out = out + p * CLOCK * (np.clip(1.15 - r / 330, 0, 1) ** 2 * np.clip((X - 70) / 150, 0, 1) * 0.6)[..., None]
    return np.dstack([np.clip(out, 0, 1), q[..., 3]]).astype(np.float32)


def shelf(out):
    """A board on the wall, his clock radio on it, a mug, a roll of tape."""
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32) / K
    def box(x0, y0, x1, y1, col, top=None, soft=0):
        m = (xx >= x0) & (xx < x1) & (yy >= y0) & (yy < y1)
        g = 1 - 0.45 * (yy - y0) / max(1, y1 - y0)
        out[m] = (rgb(col) * g[..., None])[m]
        if top:
            t = m & (yy < y0 + 1.4); out[t] = rgb(top)
    # the shadow it throws, the board, two brackets
    m = soft_poly([(322, 128), (480, 128), (480, 170), (346, 170)], 7); out[:] = out * (1 - 0.65 * m[..., None])
    box(318, 118, 480, 127, "3d3040", "8f86b8"); box(336, 127, 342, 146, "1c1826"); box(456, 127, 462, 146, "1c1826")
    # the clock radio: a dark box with rounded corners and a window
    body = soft_poly([(352, 72), (356, 68), (440, 68), (444, 72), (444, 116), (441, 118), (355, 118), (352, 116)])
    g = 1 - 0.55 * (yy - 68) / 50
    grain = 1 + 0.08 * noise(H, W, 2, 41)
    out[:] = out * (1 - body[..., None]) + (rgb("353048") * (g * grain)[..., None]) * body[..., None]
    box(355, 68, 441, 70, "a9b6ea"); box(352, 73, 353.4, 114, "6d78ad")
    box(360, 76, 436, 110, "0a0408"); box(360, 76, 436, 77.4, "000000"); box(360, 109, 436, 110.4, "5a3a52")
    for x in range(358, 440, 6):
        box(x, 112.4, x + 3.4, 114.4, "17131f")
    box(372, 63.6, 388, 68, "5a5478", "b9c4f0"); box(394, 64.6, 402, 68, "4a4466", "8f9ad0"); box(406, 64.6, 414, 68, "4a4466", "8f9ad0")
    # a roll of tape lying on its side, and the mug
    for cx, cy, r, hole in [(462, 107, 11.4, 5.4)]:
        d = np.hypot(xx - cx, yy - cy)
        ring = (d < r) & (d > hole)
        s = 0.55 + 0.45 * np.clip((-(xx - cx) - (yy - cy)) / r, -1, 1)
        band = 1 - 0.12 * (np.round(d) % 2)
        out[ring] = (rgb("9aa2ba") * (s * band)[..., None])[ring]; out[(d <= hole)] = rgb("0c0a14"); out[(d <= hole) & (d > hole - 1.4)] = rgb("7a5a3a")
        out[(np.abs(d - r) < 0.9)] = out[(np.abs(d - r) < 0.9)] * 0.35 + rgb("c9d4ff") * 0.45 * ((yy < cy)[..., None])[(np.abs(d - r) < 0.9)]
    box(327, 96, 345, 118, "b9b4c8", "e9ecff"); box(343, 101, 349, 112, "a29cb8"); box(343.6, 103.4, 346.6, 109.6, "2a2238"); box(329, 97.4, 343, 99, "2a1a18")
    return out


SEG = {"0": "abcdef", "3": "abgcd", "7": "abc", "1": "bc", "2": "abged", "4": "fgbc", "5": "afgcd", "6": "afgedc", "8": "abcdefg", "9": "abcdfg"}


def digits(out, colon):
    """3:07 in red segments, with the ghosts of the ones that are off."""
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32) / K
    on = np.zeros((H, W), np.float32); off = np.zeros((H, W), np.float32)
    def seg(x, y, w, h, s):
        t = 4.0; m = h / 2
        P = {"a": (x + 1.2, y, x + w - 1.2, y + t), "g": (x + 1.2, y + m - t / 2, x + w - 1.2, y + m + t / 2), "d": (x + 1.2, y + h - t, x + w - 1.2, y + h),
             "f": (x, y + 1.2, x + t, y + m - 0.8), "b": (x + w - t, y + 1.2, x + w, y + m - 0.8), "e": (x, y + m + 0.8, x + t, y + h - 1.2), "c": (x + w - t, y + m + 0.8, x + w, y + h - 1.2)}[s]
        return (xx - (yy - y - h) * -0.0 >= P[0]) & (xx < P[2]) & (yy >= P[1]) & (yy < P[3])
    for ch, x in (("3", 365), ("0", 397), ("7", 416)):
        for s in "abcdefg":
            (on if s in SEG[ch] else off)[seg(x, 80, 15.4, 26, s)] = 1
    if colon:
        for y in (87, 97):
            on[(xx >= 386.4) & (xx < 390.8) & (yy >= y) & (yy < y + 4)] = 1
    halo = ndi.gaussian_filter(on, 5 * K) * 0.9 + ndi.gaussian_filter(on, 16 * K) * 1.0
    out[:] = np.clip(out + off[..., None] * rgb("3a0a10") * 0.6 + halo[..., None] * CLOCK * 0.55, 0, 1)
    out[on > 0.5] = rgb("ff3a30")
    core = ndi.binary_erosion(on > 0.5, iterations=3); out[core] = rgb("ff8468")
    return out


def mattress(out):
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32) / K
    top = 252 + 3 * np.sin(xx * 0.03) + noise(H, W, 12 * K, 31) * 2
    m = (yy > top) & (xx < 262)
    f = np.clip((yy - top) / 40, 0, 1)
    fold = noise(H, W, 5 * K, 32, 16 * K)
    c = rgb("cfcad6") * (0.36 * (1 - f) + 0.12 + fold * 0.05)[..., None] * np.array([0.72, 0.82, 1.2], np.float32)
    out[m] = c[m]
    r = m & (yy < top + 1.6); out[r] = rgb("6a78b8")
    rail = (yy > 296) & (xx < 480)
    w = 1 + 0.35 * noise(H, W, 1.4 * K, 33, 40 * K)
    out[rail & (xx < 262)] = (rgb("2a1c22") * w[..., None])[rail & (xx < 262)]
    out[(yy > 296) & (yy < 297.4) & (xx < 262)] = rgb("5a4a66")
    return out


def asleep():
    """The picture in layers, all at three times the size: everything but the quilt (once per state of his mouth), and the quilt."""
    base = mattress(wall())
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32) / K
    wood = 1 + 0.3 * noise(H, W, 30 * K, 51, 1.6 * K)                         # the headboard
    top = 128 + 5 * np.cos(np.clip(xx / 20, 0, 1) * 1.57)
    hb = (xx < 20) & (yy > top); base[hb] = (rgb("33263a") * (wood * (0.5 + 0.5 * (xx / 20)) * (1.15 - 0.5 * np.clip((yy - 130) / 170, 0, 1)))[..., None])[hb]
    base[hb & (xx > 18.4)] = rgb("6f6ca0"); base[hb & (yy < top + 1.6)] = rgb("8f8cc4"); base[hb & (np.abs(xx - 9) < 0.7) & (yy > 146)] = rgb("1a1420")
    base = digits(shelf(base), True)
    HX, HY, SC, DEG = 12, 74, 0.46 * K, 76
    heads = [lay(sleeper(j), SC, DEG) for j in (0, 0.5, 1)]
    q = heads[0]
    tmp = np.zeros((H, W, 3), np.float32)
    over(tmp, np.dstack([np.ones(q.shape[:2] + (3,), np.float32), q[..., 3]]), HX * K, HY * K)
    hm = tmp[..., 0]; hm[:, 210 * K:] = 0
    pil = pillow(hm)
    blanket = quilt(0)
    out = []
    for q in heads:
        pic = base.copy()
        over(pic, pil, 0, 0)
        head = night_head(q, HX * K, HY * K)
        over(pic, np.dstack([np.zeros(head.shape[:2] + (3,), np.float32), ndi.gaussian_filter(head[..., 3], 4 * K) * 0.5]), (HX + 3) * K, (HY + 5) * K)
        over(pic, head, HX * K, HY * K)
        side = (yy > 258 + 2 * np.sin(xx * 0.07)) & (xx > 158)                # the edge of the bed hides the shoulder below it
        f = np.clip((yy - 258) / 38, 0, 1)
        fold = noise(H, W, 5 * K, 32, 16 * K)
        cloth = rgb("8f94b8") * (0.4 * (1 - f) + 0.1 + fold * 0.05)[..., None] * np.array([0.72, 0.84, 1.15], np.float32)
        low = side & (yy < 296); pic[low] = cloth[low]; pic[low & (yy < 260 + 2 * np.sin(xx * 0.07))] = rgb("55639c")
        rail = side & (yy >= 296); pic[rail] = base[rail]
        over(pic, np.dstack([np.zeros((H, W, 3), np.float32), np.clip(ndi.gaussian_filter(blanket[..., 3], 5 * K) * 0.75, 0, 1)]), -5 * K, 2 * K)
        out.append(pic)
    return out, blanket


def main_asleep():
    pics, cloth = asleep()
    solid = lambda im: np.dstack([np.clip(im, 0, 1), np.ones(im.shape[:2], np.float32)]).astype(np.float32)
    small = [grade(shrink(solid(q), 480, 320, 0.6), 0.94, 1.1) for q in pics]
    over_ = grade(hard_alpha(shrink(cloth, 480, 320, 0.6), 0.5), 0.94, 1.06)
    pal = palette([small[0], over_], 84)
    small = [snap(q, pal, 0.35) for q in small]
    over_ = hard_alpha(snap(over_, pal, 0.35), 0.5)
    ys, xs = np.where(over_[..., 3] > 0.5)
    qx, qy = xs.min(), ys.min()
    part = over_[qy:, qx:]
    diff = np.abs(small[0] - small[2]).max(-1) > 0.02                         # where the mouth moves
    ys, xs = np.where(diff)
    jx, jy, jw, jh = xs.min(), ys.min(), xs.max() - xs.min() + 1, ys.max() - ys.min() + 1
    print("quilt", qx, qy, part.shape, "jaw", jx, jy, jw, jh)
    w = 480
    h2 = max(part.shape[0], jh * 2 + 1)
    sheet = np.zeros((321 + h2, w, 4), np.float32)
    sheet[:320] = small[0]
    sheet[321:321 + part.shape[0], :part.shape[1]] = part
    x = part.shape[1] + 1
    for k in (1, 2):
        sheet[321 + (k - 1) * (jh + 1):321 + (k - 1) * (jh + 1) + jh, x:x + jw] = small[k][jy:jy + jh, jx:jx + jw]
    save(sheet, "reveal_asleep", {"type": "parts", "at": {"quilt": [int(qx), int(qy)], "jaw": [int(jx), int(jy)], "colon": [386, 87, 5, 14]},
                                  "parts": {"room": [0, 0, 480, 320, 0, 0], "quilt": [0, 321, int(part.shape[1]), int(part.shape[0]), 0, 0],
                                            "jaw1": [int(x), 321, int(jw), int(jh), 0, 0], "jaw2": [int(x), int(322 + jh), int(jw), int(jh), 0, 0]}})
    v = small[0].copy(); m = over_[..., 3] > 0.5; v[m] = over_[m]
    to_img(v).save("/tmp/e5art/asleep_0.png")


# ------------------------------------------------------------------ tape, backs, tops, bare heads
HEROES = ("lurker", "unplugger", "patcher")
TILT = (-24, 20, -14, 27, -19, 15, 24, -17, 21)                           # degrees: how crooked he tapes, screen by screen


def ramp(cols, t):
    """Colours along a ramp, t 0..1."""
    c = np.array([rgb(q) for q in cols])
    t = np.clip(t, 0, 1) * (len(cols) - 1)
    k = np.minimum(t.astype(int), len(cols) - 2)
    f = (t - k)[..., None]
    return c[k] * (1 - f) + c[k + 1] * f


def tape_strip():
    """The long strip from the painted lens, laid straight, freed of its coloured light. RGBA, about 1240 x 262."""
    src = load(GEN / "a8" / "lost_trio_a.png")[..., :3]
    ox, oy = 880 * 3840 / 2576, 140 * 3840 / 2576
    a, b = np.array([78.0, 160.0]), np.array([1128.0, 739.0])
    L = np.hypot(*(b - a)); d = (b - a) / L; q = np.array([-d[1], d[0]])
    h, w = 250, int(L) + 6
    v, u = np.mgrid[0:h, 0:w].astype(np.float32)
    x = ox + a[0] + d[0] * u + q[0] * (v - h / 2); y = oy + a[1] + d[1] * u + q[1] * (v - h / 2)
    im = np.dstack([ndi.map_coordinates(src[..., c], [y, x], order=1) for c in range(3)])
    lum = im.max(-1) * 0.5 + im.mean(-1) * 0.5
    flat = ndi.gaussian_filter(lum, 90, mode="nearest")
    t = np.clip(0.52 + (lum - flat) * 2.1, 0, 1)
    t = t * (0.92 + 0.16 * np.cos((v / h - 0.32) * 3.0))                      # it lies a little curved: light above the middle
    rim = np.minimum(v, h - 1 - v); t = np.where(rim < 9, t * 0.4 + 0.52, t)          # the bright edges of a cut roll
    col = ramp(["2e2d3b", "565666", "80818f", "a7a9b4", "ccced6", "eff0f4"], t)
    r = np.random.default_rng(5)
    al = np.ones((h, w), np.float32)
    for side in (0, 1):                                                       # torn, not cut
        z = ndi.gaussian_filter1d(r.standard_normal(h), 3) * 34 + np.abs(((np.arange(h) / 27) % 1) - 0.5) * 34 + 6
        z = np.clip(z, 0, 60)[:, None]
        al *= np.where((u if side == 0 else w - 1 - u) < z, 0, 1)
    return np.dstack([col, al]).astype(np.float32)


def tapes():
    s = tape_strip()
    out = []
    for i, deg in enumerate(TILT):
        q = s
        if i % 2: q = q[:, ::-1]
        if i % 3 == 1: q = q[::-1]
        length = 100 + (i * 7) % 11
        pic = Image.fromarray((np.dstack([q[..., :3] * q[..., 3:], q[..., 3]]) * 255).astype(np.uint8), "RGBA")
        f = 8 * length / pic.width
        pic = pic.resize((round(pic.width * f), round(pic.height * f)), Image.LANCZOS).rotate(-deg, Image.BICUBIC, expand=True)
        w, h = (pic.width + 15) // 8 * 8 + 16, (pic.height + 15) // 8 * 8 + 16
        big = Image.new("RGBA", (w, h)); big.paste(pic, ((w - pic.width) // 2, (h - pic.height) // 2))
        a = np.asarray(big, np.float32) / 255
        a = np.dstack([a[..., :3] / np.maximum(a[..., 3:], 1e-3), a[..., 3]])
        t = hard_alpha(shrink(np.clip(a, 0, 1), w // 8, h // 8, 0.9), 0.5)
        out.append(t)
    pal = palette(out, 14)
    done = []
    for t in out:
        t = hard_alpha(snap(t, pal), 0.5)
        m = np.pad(t[..., 3], 3)                                              # its shadow on the glass
        c = np.zeros(m.shape + (4,), np.float32)
        c[3:-3, 3:-3] = t
        sh = np.clip(ndi.gaussian_filter(np.roll(m, (2, 1), (0, 1)), 1.1) * 0.75, 0, 0.7)
        c[..., 3] = np.where(m > 0.5, 1, np.round(sh * 5) / 5)
        c[m <= 0.5, :3] = rgb("05040a")
        done.append(c)
    return done


def ball(shape, cx, cy, rx, ry, cols, light=(-0.35, -0.75, 0.55), rough=0.0, seed=1, low=1.0):
    """A shaded ellipsoid as RGBA."""
    yy, xx = np.mgrid[0:shape[0], 0:shape[1]].astype(np.float32)
    u, v = (xx - cx) / rx, (yy - cy) / ry
    d = u * u + v * v
    z = np.sqrt(np.clip(1 - d, 0, 1))
    l = np.array(light); l = l / np.linalg.norm(l)
    t = np.clip(u * l[0] + v * l[1] + z * l[2], 0, 1) * 0.9 + 0.08
    if rough: t = t + noise(shape[0], shape[1], 5, seed) * rough
    a = ((d < 1) & (v < low)).astype(np.float32)
    return np.dstack([ramp(cols, t), a]).astype(np.float32)


def stack(shape, layers):
    out = np.zeros(shape + (4,), np.float32)
    for q in layers:
        a = q[..., 3:]
        out[..., :3] = out[..., :3] * (1 - a) + q[..., :3] * a
        out[..., 3:] = np.maximum(out[..., 3:], a)
    return out


def mask(shape, pts):
    im = Image.new("L", (shape[1], shape[0]), 0)
    ImageDraw.Draw(im).polygon([tuple(q) for q in pts], fill=255)
    return np.asarray(im, np.float32) / 255


COATS = {"lurker": ["071510", "12291d", "1d4430", "2c6a49", "4a9468", "8fd0a6"], "unplugger": ["08090e", "14171f", "222836", "343d50", "56627e", "8d9bbd"], "patcher": ["0b1428", "16284f", "264685", "3f6cc0", "6f9ee6", "bcd8ff"]}
SILVER = ["1c2230", "3f485c", "6f7b90", "a3aec0", "d5dce8", "ffffff"]
HAIR = ["120b0a", "2a1a14", "4a3022", "6e4a32", "94694a", "b98d68"]
STEEL = ["16171a", "34363a", "5a5c5c", "86877f", "b5b4a6", "ecebdc"]
SKIN = ["3a1f1a", "6e4030", "a06448", "c98a66", "e8b48c", "ffdcb8"]


def backs():
    """Head and shoulders from behind, lit by the wall in front of him."""
    src = load(GEN / "a8" / "lost_trio_a.png")[380:780, 3060:3270, :3]
    big = np.asarray(Image.fromarray((src * 255).astype(np.uint8)).resize((210 * 4, 400 * 4), Image.LANCZOS), np.float32) / 255
    lum = big.mean(-1)
    body = [(326, 440), (346, 432), (452, 432), (472, 440), (486, 482), (540, 508), (564, 535), (580, 600), (594, 680), (608, 760), (612, 830), (616, 960), (176, 960), (182, 800), (192, 730), (206, 650), (220, 580), (236, 530), (262, 505), (316, 484)]
    hat = [(400, 98), (414, 130), (421, 180), (433, 230), (448, 280), (463, 330), (484, 372), (471, 385), (430, 400), (370, 402), (328, 392), (312, 378), (328, 340), (345, 300), (362, 250), (375, 200), (387, 130)]
    shp = lum.shape
    out = []
    for hero in HEROES:
        bm = mask(shp, body)
        t = np.clip(lum * 3.0 + 0.05, 0, 1)
        t = np.clip((t - 0.1) * 1.35 + 0.14, 0, 0.8)
        coat = np.dstack([ramp(COATS[hero], t), bm]).astype(np.float32)
        L = [coat]
        if hero == "lurker":
            hm = mask(shp, hat)
            foil = np.clip(lum * 1.7 + 0.16 + noise(shp[0], shp[1], 5, 8) * 0.24 + noise(shp[0], shp[1], 13, 9) * 0.2, 0, 1)
            L.insert(0, ball(shp, 398, 398, 76, 62, HAIR, rough=0.3, seed=4)); L.append(np.dstack([ramp(SILVER, foil), hm]).astype(np.float32))
        elif hero == "unplugger":
            hood = ball(shp, 398, 462, 118, 50, COATS[hero], rough=0.1, seed=6)
            head = ball(shp, 398, 372, 84, 104, HAIR, rough=0.5, seed=7)
            cap = ball(shp, 398, 348, 92, 118, ["0c0e15", "1c212e", "313a4e", "4c5a76", "7f90b2", "b6c4e2"], low=0.02)
            band = np.dstack([np.broadcast_to(rgb("1a1f2b"), shp + (3,)), mask(shp, [(308, 340), (488, 340), (486, 356), (310, 356)])]).astype(np.float32)
            gap = ball(shp, 398, 352, 34, 26, HAIR, rough=0.4, seed=12, low=0.1); knob = ball(shp, 398, 232, 13, 9, ["1c212e", "4c5a76", "b6c4e2"])
            L += [hood, head, cap, band, gap, knob]
        else:
            head = ball(shp, 398, 380, 88, 96, SKIN, rough=0.1, seed=3)
            strap = np.dstack([np.broadcast_to(rgb("241712"), shp + (3,)), np.maximum(mask(shp, [(312, 380), (398, 424), (484, 380), (484, 402), (398, 448), (312, 402)]), mask(shp, [(388, 330), (408, 330), (408, 440), (388, 440)]))]).astype(np.float32)
            pot = ball(shp, 398, 350, 104, 112, STEEL, rough=0.12, seed=2, low=0.0)
            yy, xx = np.mgrid[0:shp[0], 0:shp[1]]
            holes = (((xx - 398) % 34 - 17) ** 2 + ((yy - 250) % 30 - 15) ** 2 < 22) & (pot[..., 3] > 0.5) & (yy > 262) & (yy < 330)
            pot[holes, :3] *= 0.45
            brim = np.dstack([ramp(STEEL, np.clip(0.75 - (yy - 346) / 40, 0, 1)), mask(shp, [(286, 346), (510, 346), (514, 362), (282, 362)])]).astype(np.float32)
            L += [head, strap, pot, brim]
        im = stack(shp, L)
        im = im[90:640, 150:646]
        k = 0.098
        q = hard_alpha(shrink(im, round(im.shape[1] * k), round(im.shape[0] * k), 0.7), 0.5)
        a = q[..., 3] > 0.5                                                   # the light of nine screens on every upper edge
        up = a & ~np.roll(a, 1, 0); up[0] = a[0]
        side = a & (~np.roll(a, 1, 1) | ~np.roll(a, -1, 1))
        q[side, :3] = np.clip(q[side, :3] * 0.55 + rgb("8f86e8") * 0.5, 0, 1); q[up, :3] = np.clip(q[up, :3] * 0.4 + rgb("d6cfff") * 0.7, 0, 1)
        ys, xs = np.where(a); q = q[ys.min():, xs.min():xs.max() + 1]
        out.append(q)
    return out


def tops():
    """From the ceiling, facing right, two steps of a walk each."""
    out = []
    n = 26 * 8
    shp = (n, n)
    c = n / 2
    for hero in HEROES:
        for k in (0, 1):
            f = 1 if k else -1
            shoe = {"lurker": ["6a5648", "b9a690", "f3e8d4"], "unplugger": ["5a6070", "b4bccb", "ffffff"], "patcher": ["2a1a12", "6e4630", "b98a5c"]}[hero]
            L = [ball(shp, c + 44 * f, c - 26, 26, 15, shoe), ball(shp, c - 44 * f, c + 26, 26, 15, shoe)]
            wide = 88 if hero != "patcher" else 96
            L.append(ball(shp, c - 10, c, 46 if hero != "patcher" else 60, wide, COATS[hero], rough=0.14, seed=30 + k))
            L += [ball(shp, c + 26 * -f, c - 74, 34, 17, COATS[hero]), ball(shp, c + 26 * f, c + 74, 34, 17, COATS[hero])]
            hand = SKIN if hero != "patcher" else ["1a0f0a", "3a2418", "6a4630"]
            L += [ball(shp, c - 58 * f, c - 74, 13, 12, hand), ball(shp, c + 58 * f, c + 74, 13, 12, hand)]
            yy, xx = np.mgrid[0:n, 0:n].astype(np.float32)
            if hero == "lurker":
                L.append(ball(shp, c + 6, c, 55, 52, HAIR, rough=0.4, seed=5)); L.append(ball(shp, c + 48, c, 17, 11, SKIN))
                h = ball(shp, c + 4, c, 47, 47, SILVER)
                a = np.arctan2(yy - c, xx - c - 4); r = np.hypot(yy - c, xx - c - 4)
                t = 0.62 + 0.3 * np.sign(np.sin(a * 5 + r * 0.05)) - 0.12 * (r / 47) + 0.18 * (-(xx - c) - (yy - c)) / 60
                h[..., :3] = ramp(SILVER, np.clip(t, 0, 1)); L.append(h); L.append(ball(shp, c - 6, c - 8, 13, 11, ["8f9bb0", "ffffff", "ffffff"]))
            elif hero == "unplugger":
                L.append(ball(shp, c + 2, c, 50, 48, HAIR, rough=0.4, seed=5))
                visor = ball(shp, c + 44, c, 38, 34, ["0c0e15", "232a3a", "3f4b64"]); L.append(visor)
                L.append(ball(shp, c + 4, c, 45, 45, ["141823", "2c3547", "4c5a76", "7f90b2", "b6c4e2"])); L.append(ball(shp, c + 4, c, 8, 8, ["4c5a76", "dfe8fa"]))
            else:
                L += [ball(shp, c + 56, c, 26, 20, ["1c1c10", "4a4a26", "8a8a4a"]), ball(shp, c + 44, c, 20, 34, ["0a0a0c", "1c1e22", "3c4046"])]
                L.append(ball(shp, c + 2, c, 56, 56, STEEL)); L.append(ball(shp, c + 2, c, 41, 41, STEEL, light=(-0.6, -0.7, 0.4)))
            q = hard_alpha(shrink(stack(shp, L), 26, 26, 0.7), 0.5)
            out.append(outline(q, "07060c"))
    return out


# Hats that colour alone does not find: outlined by hand in a few frames (cell pixels), found again in the others.
OUTLINES = {"patcher": {0: [(31, 25), (31, 22), (33, 18), (36, 15), (40, 13), (44, 14), (47, 16), (50, 18), (50, 21), (41, 21), (38, 22), (36, 24), (34, 25)],
                        4: [(37, 23), (38, 21), (40, 18), (42, 16), (43, 14), (47, 14), (51, 16), (53, 18), (54, 20), (54, 21), (50, 21), (48, 22), (46, 22), (43, 24), (37, 24)],
                        12: [(34, 15), (35, 12), (37, 10), (38, 8), (40, 5), (46, 5), (49, 8), (51, 11), (46, 11), (42, 12), (38, 12), (36, 15)],
                        16: [(38, 36), (38, 34), (40, 32), (42, 30), (44, 28), (49, 28), (52, 30), (53, 34), (55, 37), (52, 37), (49, 37), (42, 37), (40, 36)],
                        19: [(44, 27), (46, 25), (48, 22), (50, 21), (53, 18), (55, 18), (58, 20), (60, 23), (62, 27), (60, 27), (52, 27), (46, 28)],
                        20: [(27, 29), (28, 27), (29, 24), (30, 21), (32, 18), (34, 16), (38, 16), (40, 18), (43, 18), (42, 20), (39, 21), (36, 23), (34, 24), (32, 27), (30, 29)],
                        26: [(38, 18), (39, 15), (41, 13), (43, 11), (46, 11), (48, 13), (49, 16), (50, 17), (50, 18), (41, 18), (40, 19), (38, 20)]}}


def find_outline(cells, hero, f):
    """Slides every outlined hat over frame f and takes the one that fits best."""
    best = (1e9, None)
    pad = np.pad(cells[f], ((8, 8), (8, 8), (0, 0)))
    for k, pts in OUTLINES[hero].items():
        m = Image.new("L", (80, 72), 0); ImageDraw.Draw(m).polygon(pts, fill=255)
        m = np.asarray(m) > 0
        if k == f: return m
        ys, xs = np.where(m); t = cells[k][ys, xs]
        y0, x0 = ys.min(), xs.min()
        for dy in range(-y0 - 4, 72 - ys.max()):
            for dx in range(-x0 - 4, 80 - xs.max()):
                q = pad[ys + dy + 8, xs + dx + 8]
                e = np.abs(q - t).mean()
                if e < best[0]: best = (e, (k, dx, dy, ys, xs))
    k, dx, dy, ys, xs = best[1]
    m = np.zeros((72, 80), bool); y, x = ys + dy, xs + dx
    ok = (y >= 0) & (y < 72) & (x >= 0) & (x < 80); m[y[ok], x[ok]] = True
    return m


def head_box(fr, hero, figure):
    """The hat of one frame of a hero: its pixels, or None."""
    p = fr[..., :3]; a = fr[..., 3] > 0.5
    mx, mn = p.max(-1), p.min(-1)
    lab = oklab(p)
    chroma = np.hypot(lab[..., 1], lab[..., 2]); L = lab[..., 0]
    if hero == "lurker": m = a & (chroma < 0.052) & (L > 0.42) & (lab[..., 2] < 0.012)
    elif hero == "unplugger": m = a & (lab[..., 2] < -0.008) & (L > 0.16) & (chroma < 0.07)
    else: m = a & (chroma < 0.045) & (L > 0.36)
    return m


def bare():
    """Every head without its hat. Per hero 27 little squares that replace what is there, and where they go; also where his face is."""
    N = 26
    rows, meta = [], {}
    for hero in HEROES:
        sh = load(OUT / f"hero_{hero}.png")
        info = json.loads((OUT / f"hero_{hero}.json").read_text())
        skin = {"lurker": ["7a4a36", "a86c4e", "cf9670", "efc49c"], "unplugger": ["4a2f22", "6b4632", "8f6244", "b98a62"], "patcher": ["8a5a48", "bd8468", "e2ad8a", "ffdcbc"]}[hero]
        cells, at, face = [], [], []
        every = [sh[(f // 8) * 72:(f // 8) * 72 + 72, (f % 8) * 80:(f % 8) * 80 + 80] for f in range(27)]
        seen = {}
        order = list(range(27)) if hero != "unplugger" else [f for f in range(27) if f not in (12, 22, 26)] + [12, 22, 26]
        done = {}
        for f in order:
            x0, y0 = (f % 8) * 80, (f // 8) * 72
            fr = sh[y0:y0 + 72, x0:x0 + 80].copy()
            m = head_box(fr, hero, None)
            lab, n = ndi.label(m, np.ones((3, 3)))
            best, bs = None, -1e9
            a = fr[..., 3] > 0.5
            p = fr[..., :3]
            dark = oklab(p)[..., 0]
            for k in range(1, n + 1):
                ys, xs = np.where(lab == k)
                size = len(ys)
                if size < 22 or size > 130: continue
                cy, cx = ys.mean(), xs.mean()
                w, h = xs.max() - xs.min() + 1, ys.max() - ys.min() + 1
                if w > 22 or h > 20: continue
                # below a hat there is a face: warm pixels
                warm = 0
                for yy in range(int(cy), min(72, int(ys.max()) + 9)):
                    for xx in range(max(0, xs.min() - 2), min(80, xs.max() + 4)):
                        if a[yy, xx] and lab[yy, xx] != k and p[yy, xx, 0] > p[yy, xx, 2] * 1.25 and dark[yy, xx] > 0.35: warm += 1
                s = min(warm, 40) * (0.4 if hero == "patcher" else 1.0) - cy * 0.55 + min(size, 60) * 0.35
                if s > bs: bs, best = s, k
            if hero in OUTLINES: hat = find_outline(every, hero, f)
            elif best is None or (hero == "unplugger" and f == 22):          # a cap that touches a sleeve: look for the shape of another frame's
                k0 = 14 if f != 22 else 24
                e0, bestd = 1e9, None
                if k0 not in seen: print(hero, f, "no hat"); k0 = 0
                ys0, xs0 = np.where(seen[k0]); t0 = every[k0][ys0, xs0]
                for dy in range(-ys0.min(), 72 - ys0.max()):
                    for dx in range(-xs0.min(), 80 - xs0.max()):
                        e = np.abs(every[f][ys0 + dy, xs0 + dx] - t0).mean()
                        if e < e0: e0, bestd = e, (dy, dx)
                hat = np.zeros((72, 80), bool); hat[ys0 + bestd[0], xs0 + bestd[1]] = True
            else: hat = lab == best
            seen[f] = hat
            ys, xs = np.where(hat)
            bx0, bx1, by0, by1 = xs.min(), xs.max(), ys.min(), ys.max()
            near = ndi.binary_dilation(hat, np.ones((3, 3))) & a & ~hat & (dark < 0.36) & (np.mgrid[0:72, 0:80][0] <= by1 - 1)          # its dark outline goes too
            gone = hat | near
            if hero == "patcher":                                             # and the cold light on its edge
                glint = ndi.binary_dilation(hat, np.ones((3, 3)), iterations=2) & a & (p[..., 2] > p[..., 0] + 0.08) & (dark > 0.4) & (np.mgrid[0:72, 0:80][0] < by1 - 5)
                gone |= glint
            cx = (bx0 + bx1) / 2 + {"lurker": -0.5, "unplugger": -1.0, "patcher": -0.5}[hero]
            hw = {"lurker": 5.2, "unplugger": 4.8, "patcher": 7.0}[hero]
            out = fr.copy(); out[gone] = 0
            col = [rgb(c) for c in skin]
            for x in range(int(cx - hw - 1), int(cx + hw + 2)):
                yb = [y for y in range(72) if gone[y, x]] if 0 <= x < 80 else []
                low = max(yb) if yb else by1
                u = (x + 0.0 - cx) / hw
                if abs(u) >= 1: continue
                top = int(round(by1 - {"lurker": 6.2, "unplugger": 6.4, "patcher": 7.4}[hero] * np.sqrt(1 - u * u) ** 0.8))
                for y in range(top, low + 1):
                    if y < 0 or out[y, x, 3] > 0.5: continue
                    v = (y - top) / max(1, low - top)
                    k = 2 if u > -0.35 else 1
                    if v < 0.45 and -0.15 < u < 0.55: k = 3
                    if u < -0.7: k = 0
                    if hero == "unplugger": k = [1, 2, 1, 3, 2, 1, 0, 2][(x * 3 + y * 2) % 8] if v < 0.75 else 0          # he has hair, and it has been under a cap since 1998
                    out[y, x, :3] = col[k]; out[y, x, 3] = 1
            if hero == "unplugger":
                for dx, dy in ((-4, -1), (-2, -2), (1, -2), (3, -1)):
                    y, x = int(by1 - 6 + dy), int(cx + dx)
                    if 0 <= y < 72 and 0 <= x < 80 and out[y, x, 3] < 0.5: out[y, x, :3] = col[1]; out[y, x, 3] = 1
            else:                                                             # three hairs that would not leave
                for dx, dy in (((-1, -7), (1, -8), (2, -7)) if hero == "lurker" else ((0, -8), (2, -9), (3, -8))):
                    y, x = int(round(by1 + dy)), int(round(cx + dx))
                    if 0 <= y < 72 and 0 <= x < 80 and out[y, x, 3] < 0.5: out[y, x, :3] = rgb("4a3022"); out[y, x, 3] = 1
            q = ndi.binary_dilation(out[..., 3] > 0.5, np.array([[0, 1, 0], [1, 1, 1], [0, 1, 0]])) & (out[..., 3] < 0.5) & (np.mgrid[0:72, 0:80][0] < by1) & (np.abs(np.mgrid[0:72, 0:80][1] - cx) < hw + 1.6)
            out[q, :3] = rgb("1a1210"); out[q, 3] = 1
            X, Y = int(np.clip(round(cx) - N // 2, 0, 80 - N)), int(np.clip(by1 - N + 8, 0, 72 - N))
            done[f] = (out[Y:Y + N, X:X + N], [X, Y], [int(round(cx + 3)), int(by1 + 1)])
        for f in range(27): cells.append(done[f][0]); at.append(done[f][1]); face.append(done[f][2])
        rows.append(np.concatenate(cells, 1)); meta[hero] = {"at": at, "face": face}
    return N, rows, meta


def pack(items, width):
    """Shelf-pack named pictures: name -> (image, ax, ay)."""
    order = sorted(items, key=lambda n: -items[n][0].shape[0])
    x = y = rowh = 0; pos = {}
    for n in order:
        h, w = items[n][0].shape[:2]
        if x + w > width: x = 0; y += rowh + 1; rowh = 0
        pos[n] = (x, y); x += w + 1; rowh = max(rowh, h)
    out = np.zeros((y + rowh, width, 4), np.float32); parts = {}
    for n, (im, ax, ay) in items.items():
        h, w = im.shape[:2]; px, py = pos[n]
        out[py:py + h, px:px + w] = im
        parts[n] = [int(px), int(py), int(w), int(h), int(ax), int(ay)]
    return out, parts


def main_parts():
    items = {}
    for i, t in enumerate(tapes()): items[f"tape{i}"] = (t, t.shape[1] // 2, t.shape[0] // 2)
    b = backs(); pal = palette(b, 40)
    for h, q in zip(HEROES, b): q = hard_alpha(snap(q, pal), 0.5); items[f"back_{h}"] = (q, q.shape[1] // 2, q.shape[0])
    t = tops(); pal = palette(t, 40)
    for i, q in enumerate(t): q = hard_alpha(snap(q, pal), 0.5); items[f"top_{HEROES[i // 2]}{i % 2}"] = (q, q.shape[1] // 2, q.shape[0] // 2)
    N, rows, meta = bare()
    for h, q in zip(HEROES, rows): items[f"bare_{h}"] = (q, 0, 0)
    out, parts = pack(items, 27 * 26)
    save(out, "boss_screens", {"type": "parts", "parts": parts, "tilt": list(TILT), "bare": N, "heads": meta})
    bg = np.zeros((out.shape[0], out.shape[1], 3), np.float32) + rgb("4a3f60"); over(bg, out, 0, 0)
    to_img(np.dstack([bg, np.ones(bg.shape[:2], np.float32)]).astype(np.float32)).resize((out.shape[1] * 2, out.shape[0] * 2), Image.NEAREST).save("/tmp/e5art/parts.png")


if __name__ == "__main__":
    what = sys.argv[1:] or ["asleep", "parts"]
    pathlib.Path("/tmp/e5art").mkdir(exist_ok=True)
    if "asleep" in what:
        main_asleep()
    if "parts" in what:
        main_parts()
