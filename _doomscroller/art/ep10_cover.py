#!/usr/bin/env python3
"""The cover of episode 010 and its card for the wall, painted by code: a plate camera has found a parked car, and the car's
plate is wrapped in foil. Paper strips come down like snow, and far away somebody already celebrates.

Usage: ep10_cover.py        writes ep10_art (480x320) and ep10_card (104x72) to art/out
A painting may replace it later: same names, same sizes.
"""
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi

from ep10_road import OUT, P, R, art, disc, grad, ln
from lost_a3_kit import blank, clean, hx, noise, palette, px, save, snap

W, H, K = 480, 320, 3                                       # painted three times as large, then shrunk to true pixels
r = np.random.default_rng(1010)


def smooth(h, w, sx, sy, seed):
    n = noise(w, h, sx, sy, seed, False)
    return (n - n.min()) / (n.max() - n.min())


def big(pts):
    return [(x * K, y * K) for x, y in pts]


def mask(pts, soft=0):
    m = Image.new("L", (W * K, H * K), 0)
    ImageDraw.Draw(m).polygon(big(pts), fill=255)
    m = np.asarray(m, np.float32) / 255
    return ndi.gaussian_filter(m, soft) if soft else m


def lay(im, m, col, a=1.0):
    m = m[..., None] * a
    im[:] = im * (1 - m) + (hx(col) if isinstance(col, str) else col) * m


def ell(cx, cy, rx, ry, soft=0):
    y, x = np.mgrid[:H * K, :W * K] / K
    d = np.hypot((x - cx) / rx, (y - cy) / ry)
    return np.clip((1 - d) * min(rx, ry) * K / max(1, soft), 0, 1) if soft else (d < 1).astype(np.float32)


def scene():
    h, w = H * K, W * K
    Y, X = np.mgrid[:h, :w].astype(np.float32) / K
    HOR = 150.0
    # --- sky: the same low clouds as in the level, larger
    n = smooth(h, w, 150, 21, 5) * .55 + smooth(h, w, 60, 11, 6) * .3 + smooth(h, w, 22, 5, 7) * .15
    c = np.clip((n - .5) * 3 + .5, 0, 1)
    v = np.clip(Y / HOR, 0, 1)
    cold = np.stack([np.interp(c, [0, .4, .75, 1], [hx(s)[i] for s in ("#04061a", "#0b1032", "#1a2050", "#30386c")]) for i in range(3)], -1)
    under = np.clip((c - np.roll(c, -7 * K, 0)) * 2.6, 0, 1)
    warm = np.stack([np.interp(np.clip(c * .6 + under * .8, 0, 1), [0, .4, .7, 1], [hx(s)[i] for s in ("#1a1230", "#4a2840", "#96503c", "#f2a65c")]) for i in range(3)], -1)
    k = np.clip(v ** 2.6 * (.35 + .75 * np.exp(-((X - 175) / 130) ** 2)) * (.6 + c * .6), 0, .95)[..., None]
    im = cold * (1 - k) + warm * k
    # --- the firework, far too early
    fx, fy = 118, 62
    im += hx("#ffb45a") * (np.exp(-np.hypot(X - fx, Y - fy) / 26) * .42)[..., None]
    for i in range(46):
        a, l = i * 2.399, r.uniform(13, 33)
        for t in np.linspace(.25, 1, 26):
            x, y = fx + np.cos(a) * l * t, fy + np.sin(a) * l * t * .92 + 7 * t * t
            q = 1.1 if t > .93 else .5
            im[int((y - q) * K):int((y + q) * K) + 1, int((x - q) * K):int((x + q) * K) + 1] = hx("#fff3c8" if t > .86 else "#ffb45a") * (.35 + .65 * t)
    # --- hills, woods, the town
    for d, (base, amp, col) in enumerate(((HOR - 8, 12, "#241a36"), (HOR - 1, 7, "#15132a"))):
        e = ndi.gaussian_filter1d(r.normal(size=w), 60 - d * 25)
        e = base - np.abs(e / e.std()) * amp * .5 - (ndi.gaussian_filter1d(r.normal(size=w), 4) * 3 if d else 0)
        im[Y > e[None, :]] = hx(col)
    for x in np.arange(20, 300, 7.3):
        q = r.uniform(5, 10)
        lay(im, mask([(x, HOR + 3), (x, HOR - q), (x + 4, HOR - q - 4), (x + 8, HOR - q), (x + 8, HOR + 3)]), "#0f0e20")
        if r.random() < .55:
            x0, y0 = int((x + 2 + r.integers(3)) * K), int((HOR - q + 3) * K)
            im[y0:y0 + 6, x0:x0 + 5] = hx("#ffc06a")
    lay(im, mask([(226, HOR + 2), (230, HOR - 26), (244, HOR - 26), (248, HOR + 2)]), "#100f22", .9); lay(im, ell(237, HOR - 34, 13, 11), "#15132a"); lay(im, mask([(224, HOR - 40), (237, HOR - 49), (250, HOR - 40)]), "#1d1a34")
    im[int((HOR - 52) * K):int((HOR - 50) * K), 236 * K:238 * K] = hx("#ff4a4a")
    # --- the ground: a shoulder of gravel, the wet road that runs to the town
    g = np.clip((Y - HOR) / (H - HOR), 0, 1)[..., None]
    land = hx("#141226") * (1 - g) + hx("#07070f") * g
    im = np.where((Y > HOR + 2)[..., None], land * (1 + (smooth(h, w, 40, 6, 9)[..., None] - .5) * .5), im)
    road = mask([(196, HOR + 2), (206, HOR + 2), (560, H + 8), (150, H + 8)])
    gl = np.exp(-((X - (201 + (Y - HOR) * .87)) / (6 + (Y - HOR) * .42)) ** 2) * np.clip(1.1 - g[..., 0], 0, 1)
    tex = smooth(h, w, 30, 2, 12)
    col = hx("#12132a") * (1 - g) + hx("#0b0b16") * g
    lay(im, road, np.clip(col + (hx("#d8803c") * (gl * (tex > .5) * .42)[..., None]) + (tex[..., None] - .5) * .03, 0, 1))
    for off in (-.022, .022):                                # the double yellow line
        lay(im, mask([(201 + off * 20, HOR + 3), (201.6 + off * 20, HOR + 3), (352 + off * 260 + 4, H + 4), (352 + off * 260 - 2, H + 4)]), "#b8862e", .85)
    # --- pines, power poles
    for (x, b, s) in ((286, 178, 74), (318, 190, 96), (352, 196, 84), (12, 196, 88), (-8, 204, 120), (448, 214, 150), (478, 224, 190)):
        for j in range(9):
            t = j / 9
            ww = s * .24 * (t + .12)
            y0 = b - s * (1 - t)
            lay(im, mask([(x, y0 - s * .05), (x + ww, y0 + s * .15), (x + ww * .3, y0 + s * .12), (x - ww * .3, y0 + s * .12), (x - ww, y0 + s * .15)]), "#080914")
    for x, t, b in ((262, 86, 172), (58, 70, 200)):
        q = (b - t) / 60
        lay(im, mask([(x - q, t), (x + q, t), (x + q * 1.3, b), (x - q * 1.3, b)]), "#0b0a18"); lay(im, mask([(x - 13 * q, t + 5 * q), (x + 13 * q, t + 5 * q), (x + 13 * q, t + 7 * q), (x - 13 * q, t + 7 * q)]), "#0b0a18")
    # --- the beam: red, hard at its edges, thick with mist
    LX, LY = 352, 92                                         # the lens
    A, B = (18, 262), (158, 286)
    bm = mask([(LX - 3, LY - 5), A, (A[0] + 30, 292), B, (LX + 4, LY + 6)], 3)
    dist = np.hypot(X - LX, Y - LY)
    fog = smooth(h, w, 26, 9, 15) * .6 + smooth(h, w, 9, 4, 16) * .4
    ray = np.sin(np.arctan2(Y - LY, X - LX) * 74 + 1.3) * .5 + .5
    beam = bm * np.clip(1.15 - dist / 420, .3, 1) * (.42 + fog * .62) * (.78 + ray * .3)
    im = im * (1 - beam[..., None] * .5) + hx("#ff2c38") * (beam * .72)[..., None] + hx("#ff9a78") * (np.exp(-dist / 38) * bm * .8)[..., None]
    spot = ell(92, 276, 84, 17, 40)
    im += hx("#ff3a34") * (spot * .42 * (.7 + tex * .5))[..., None]
    return im, X, Y, (LX, LY)


def car(im, X, Y):
    """The back of a station wagon, seen from behind: wood, chrome, a dusty window, and a plate nobody will ever read."""
    cx, b = 92, 280
    def q(pts, col, a=1.0, s=0):
        lay(im, mask([(cx + x, b + y) for x, y in pts], s), col, a)
    q([(-66, 4), (66, 4), (74, 9), (-74, 9)], "#050409", .85, 5)
    for s in (-1, 1):                                        # tires
        q([(s * 58, -14), (s * 42, -14), (s * 42, 5), (s * 57, 5)], "#07060c")
        for j in range(-12, 5, 4):
            q([(s * 57, j), (s * 43, j), (s * 43, j + 1), (s * 57, j + 1)], "#1c1822")
    q([(-46, -86), (46, -86), (55, -52), (-55, -52)], "#2a1a26"); q([(-46, -86), (46, -86), (47, -83), (-47, -83)], "#8a4a50")
    q([(-62, -52), (62, -52), (65, -16), (-65, -16)], "#4a2a34"); q([(-62, -52), (62, -52), (62.5, -49), (-62.5, -49)], "#e07a68")
    # roof rack
    q([(-40, -92), (40, -92), (40, -90), (-40, -90)], "#1a121c"); [q([(x, -92), (x + 2, -92), (x + 2, -86), (x, -86)], "#1a121c") for x in (-38, -14, 12, 36)]
    q([(-40, -92), (40, -92), (40, -91.4), (-40, -91.4)], "#c85a54")
    # the window: the beam looks in, and somebody has written nothing in the dust
    q([(-41, -81), (41, -81), (49, -55), (-49, -55)], "#100b18")
    q([(-10, -81), (14, -81), (-12, -55), (-40, -55)], "#b83a40", .5, 2); q([(22, -81), (29, -81), (8, -55), (-1, -55)], "#b83a40", .4, 2)
    q([(-30, -64), (-14, -64), (-12, -55), (-33, -55)], "#0a0710"); q([(16, -62), (30, -62), (33, -55), (14, -55)], "#0a0710")
    # wood
    m = mask([(cx - 60, b - 46), (cx + 60, b - 46), (cx + 62, b - 24), (cx - 62, b - 24)])
    g = np.sin((Y - b) * 2.3 + smooth(H * K, W * K, 34, 3, 31) * 9 + X * .03) * .5 + .5
    lay(im, m, hx("#6b3324") * (1 - g[..., None]) + hx("#a85636") * g[..., None])
    q([(-60, -46), (60, -46), (60, -44.6), (-60, -44.6)], "#f0a06a"); q([(-62, -25), (62, -25), (62, -23.6), (-62, -23.6)], "#c86a48")
    for s in (-1, 1):                                        # tail lights, dark: nobody is home
        q([(s * 63, -48), (s * 53, -48), (s * 54, -22), (s * 65, -22)], "#5a0f18"); q([(s * 62, -47), (s * 55, -47), (s * 55.5, -39), (s * 62.6, -39)], "#c42a34"); q([(s * 61, -46), (s * 57, -46), (s * 57, -44), (s * 61, -44)], "#ff9a8a")
    # bumper
    q([(-68, -20), (68, -20), (68, -9), (-68, -9)], "#5a3a42"); q([(-68, -20), (68, -20), (68, -17.4), (-68, -17.4)], "#ffb8a0"); q([(-68, -11), (68, -11), (68, -9), (-68, -9)], "#22141c")
    q([(-2, -33), (30, -33), (30, -31), (-2, -31)], "#d8806a", .0)
    # the plate: a parcel of crumpled foil, and it throws the light back
    x0, y0, x1, y1 = -21, -41, 21, -19
    pts = [(x0 - 1, y0 + 1), (x0 + 6, y0 - 1), (-5, y0 + .5), (7, y0 - 1.5), (x1, y0), (x1 + 1.5, y0 + 6), (x1, y1 - 4), (x1 + 1, y1), (4, y1 - 1), (-8, y1 + 1), (x0 + 1, y1), (x0 - 1.5, y1 - 7)]
    q([(x + 1.5, y + 2) for x, y in pts], "#1a0c14", .8, 2)
    F = mask([(cx + x, b + y) for x, y in pts])
    s = np.random.default_rng(77)
    P0 = np.stack([s.uniform(cx + x0 - 3, cx + x1 + 3, 30), s.uniform(b + y0 - 3, b + y1 + 3, 30)], 1)
    T = s.random(30)
    ys, xs = np.where(F > 0)
    d = np.stack([np.hypot(X[ys, xs] - p[0], (Y[ys, xs] - p[1]) * 1.3) for p in P0], 1)
    o = d.argsort(1)
    near = np.take_along_axis(d, o[:, :2], 1)
    t = T[o[:, 0]]
    col = np.stack([np.interp(t, [0, .3, .62, .86, 1], [hx(c)[i] for c in ("#6a5468", "#a8848e", "#d8b4b0", "#f6dcd2", "#ffffff")]) for i in range(3)], -1)
    k = np.clip((xs / K - cx - x0) / (x1 - x0) * .5 + (ys / K - b - y0) / (y1 - y0) * .5, 0, 1)[:, None]          # one sheet, bent: lighter where the beam comes from
    col = col * (.78 + .34 * k)
    ridge = (near[:, 1] - near[:, 0]) < .5
    col[ridge & (T[o[:, 0]] > .4)] = hx("#fffaf4"); col[ridge & (T[o[:, 0]] <= .4)] = hx("#7a5f70")
    im[ys, xs] = col
    return cx, b


def camera(im, X, Y, L):
    LX, LY = L
    px_ = 404
    def q(pts, col, a=1.0, s=0):
        lay(im, mask(pts, s), col, a)
    # pole
    q([(px_ - 6, 60), (px_ + 6, 60), (px_ + 8, H + 4), (px_ - 8, H + 4)], "#0a0912"); q([(px_ - 6, 60), (px_ - 4, 60), (px_ - 5.6, H + 4), (px_ - 8, H + 4)], "#b8403c", .8); q([(px_ + 3, 60), (px_ + 6, 60), (px_ + 8, H + 4), (px_ + 4, H + 4)], "#1c2040", .9)
    for y in (150, 226):
        q([(px_ - 9, y), (px_ + 9, y), (px_ + 9, y + 6), (px_ - 9, y + 6)], "#12111c"); q([(px_ - 9, y), (px_ + 9, y), (px_ + 9, y + 1), (px_ - 9, y + 1)], "#5a4458")
    # solar panel, tilted toward a sun that is not there
    pan = [(330, 40), (462, 8), (476, 27), (342, 62)]
    q([(x + 1, y + 5) for x, y in pan], "#05050c"); q(pan, "#101a3c")
    a, b_, c, d = [np.array(p, float) for p in pan]
    for i in range(1, 8):
        u, v = a + (b_ - a) * i / 8, d + (c - d) * i / 8
        q([tuple(u), tuple(u + [1, 0]), tuple(v + [1, 0]), tuple(v)], "#4a68a8")
    for i in range(1, 3):
        u, v = a + (d - a) * i / 3, b_ + (c - b_) * i / 3
        q([tuple(u), tuple(v), tuple(v + [0, .8]), tuple(u + [0, .8])], "#4a68a8")
    q([tuple(a), tuple(b_), tuple(b_ + [0, 1.4]), tuple(a + [0, 1.4])], "#b8ccf4"); q([(352, 41), (382, 34), (372, 53), (354, 57)], "#8fb0ec", .28)
    # battery and arm
    q([(px_ + 6, 78), (px_ + 27, 78), (px_ + 27, 112), (px_ + 6, 112)], "#12111d"); q([(px_ + 6, 78), (px_ + 27, 78), (px_ + 27, 79.4), (px_ + 6, 79.4)], "#5a6090"); q([(px_ + 20, 84), (px_ + 23, 84), (px_ + 23, 87), (px_ + 20, 87)], "#5affa0")
    q([(px_ - 4, 66), (378, 64), (378, 70), (px_ - 4, 73)], "#1a1826"); q([(px_ - 4, 66), (378, 64), (378, 65.4), (px_ - 4, 67.4)], "#6a5a72")
    # the camera: a fat black bullet, looking down at the car
    ax = np.array([LX - 400.0, LY - 56.0]); ax /= np.hypot(*ax); nx = np.array([-ax[1], ax[0]])
    def C(u, v):
        p = np.array([LX, LY]) - ax * u + nx * v
        return float(p[0]), float(p[1])
    q([C(60, -15), C(4, -18), C(4, 18), C(60, 15)], "#17151f")
    q([C(60, -15), C(-9, -20), C(-9, -15), C(60, -9)], "#2c2836"); q([C(60, -15), C(-9, -20), C(-9, -18.4), C(60, -13.6)], "#8a7c94")          # the hood that keeps the rain off
    q([C(60, 10), C(4, 13), C(4, 18), C(60, 15)], "#0a0910"); q([C(60, 14), C(6, 17), C(6, 18), C(60, 15)], "#8f2e34")
    for u in (18, 40):
        q([C(u, -17), C(u + 1.4, -17), C(u + 1.4, 16), C(u, 16)], "#07060c")
    q([C(66, -10), C(60, -13), C(60, 13), C(66, 10)], "#0c0b13")
    for rad, col in ((17, "#07060c"), (15, "#2a1018"), (12, "#6a0f1c"), (9, "#e0202e"), (5.6, "#ff7a6a"), (2.8, "#fff2e4")):
        t = np.linspace(0, 2 * np.pi, 40)
        q([(LX + ax[0] * 2 + nx[0] * np.cos(a_) * rad + ax[0] * np.sin(a_) * rad * .5, LY + ax[1] * 2 + nx[1] * np.cos(a_) * rad + ax[1] * np.sin(a_) * rad * .5) for a_ in t], col)
    d = np.hypot(X - LX, Y - LY)
    im += hx("#ff2a34") * (np.exp(-d / 15) * .75 + np.exp(-d / 52) * .22)[..., None]
    im += hx("#ff8a7a") * (np.exp(-np.abs(Y - LY) / .9) * np.exp(-np.abs(X - LX) / 34) * .7)[..., None]


def strips(im, X, Y, front):
    """What used to be a log."""
    s = np.random.default_rng(5 if front else 6)
    LX, LY = 352, 92
    for _ in range(26 if front else 120):
        x, y, a = s.uniform(-5, 485), s.uniform(-5, 318), s.uniform(-1.3, 1.3)
        l, w = (s.uniform(11, 19), 2.2) if front else (s.uniform(4, 9), 1.05)
        if front and 300 < x < 470 and y < 130:
            continue
        if front and 20 < x < 165 and 185 < y < 285:
            continue
        dx, dy = np.cos(a) * l / 2, np.sin(a) * l / 2
        nx, ny = -np.sin(a) * w / 2, np.cos(a) * w / 2
        # in the beam it glows, outside it is only paper at night
        t = (y - LY) / 190
        inside = 0 < t < 1.05 and abs(x - (LX - 262 * t)) < 8 + 62 * t
        c = "#ffd9cc" if inside else ("#8f93b4" if front else "#6a6e96")
        e = "#ff5a50" if inside else "#3c4068"
        lay_local(im, [(x - dx - nx, y - dy - ny), (x + dx - nx, y + dy - ny), (x + dx + nx, y + dy + ny), (x - dx + nx, y - dy + ny)], c, e if front else None)


def lay_local(im, pts, col, edge):
    p = np.array(pts) * K
    x0, y0 = np.maximum(np.floor(p.min(0)).astype(int) - 2, 0)
    x1, y1 = np.minimum(np.ceil(p.max(0)).astype(int) + 3, [W * K, H * K])
    if x1 <= x0 or y1 <= y0:
        return
    m = Image.new("L", (int(x1 - x0), int(y1 - y0)), 0)
    ImageDraw.Draw(m).polygon([(float(a - x0), float(b - y0)) for a, b in p], fill=255)
    m = np.asarray(m) > 127
    im[y0:y1, x0:x1][m] = hx(col)
    if edge:
        low = m & ~np.roll(m, -2, 0)
        im[y0:y1, x0:x1][low] = hx(edge)


def main():
    im, X, Y, L = scene()
    strips(im, X, Y, False)
    car(im, X, Y)
    camera(im, X, Y, L)
    strips(im, X, Y, True)
    vig = np.clip(1.12 - (((X - 240) / 330) ** 2 + ((Y - 165) / 240) ** 2) * .42, .45, 1)[..., None]
    im = np.clip(im * vig, 0, 1).astype(np.float32)
    full = np.dstack([im, np.ones(im.shape[:2], np.float32)])
    a = px.grade(px.shrink(full, W, H, .7), .95, 1.08)
    out = clean(snap(a, palette([a], 72), .28), .035, 1)
    out[..., 3] = 1
    save(out, "ep10_art")
    # the card for the wall: closer, the camera and what it found
    x0, y0, x1, y1 = 26, 14, 478, 14 + int(452 * 72 / 104)
    c = px.grade(px.shrink(full[y0 * K:y1 * K, x0 * K:x1 * K], 104, 72, .9), .92, 1.12)
    c = snap(c, palette([c], 40), .15)
    c[..., 3] = 1
    save(c, "ep10_card")


if __name__ == "__main__":
    main()
