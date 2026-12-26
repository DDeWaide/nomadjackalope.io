#!/usr/bin/env python3
"""The floor and the furniture of the place `watch` (see lost_a3.py, which runs this): tiles_watch and props_watch.
Everything here is painted by code; only the concrete under the floor comes from the lab's raw painting.

Some props have an opening (a lit screen, a mirror, a water bottle, two holes in a box). It is cut out of the sheet, and what
shows in it is drawn by the engine from behind, so that he can walk past in front of it: "open" in props_watch.json says
[part to draw there, x, y, w, h].
"""
import numpy as np
from scipy import ndimage as ndi

from lost_a3_kit import bbox, blank, cable, clean, crop, crt, edge_box, flip, hard_alpha, hx, mul, noise, palette, paste, poly, q, rect, remap, save, snap


def R(im, x, y, w, h, col, a=1.0):
    rect(im, x, y, w, h, col, a, False)


def B(im, x, y, w, h, face, lit, dark):
    edge_box(im, x, y, w, h, face, lit, dark, 1.0, False)


def px_(im, x, y, col):
    im[y, x] = [*hx(col), 1]


# ==== the ground: 256x224, laid out as every tile sheet =====================================================
def under():
    """Rows 16..143: old concrete with a duct in it, and the hall's cables growing out of the duct like roots."""
    r, W = np.random.default_rng(5), 256
    body = blank(W, 144)
    c = q(crop('envA/lab_ground', 200, 330, 1900, 640), 5.4)[:, :300]
    k = np.clip((np.arange(44) - 22) / 10 + .5, 0, 1)[None, :, None]             # looped: its end fades over its beginning
    c = np.concatenate([c[:, 256:] * (1 - k) + c[:, :44] * k, c[:, 44:256]], 1)
    c = remap(c, [(0, '#0a0710'), (.15, '#130e1a'), (.3, '#2a222e'), (.45, '#463b44'), (1, '#75676c')])
    con = np.stack([c[min(c.shape[0] - 1, int(y * c.shape[0] / 150))] for y in range(128)])
    con[..., 3] = 1
    con = con * .55 + blank(W, 128, '#241c28') * .45
    con = mul(con, 1 + noise(W, 128, 1, 1, 1) * .05 + noise(W, 128, 9, 5, 2) * .10 + noise(W, 128, 1.5, 16, 3) * .06)
    con[..., :3] *= np.interp(np.arange(128), [0, 16, 32, 64, 100, 127], [.55, .85, .95, .66, .38, .2])[:, None, None]
    body[16:] = con
    for y, a in ((58, .9), (100, .7)):
        R(body, 0, y, W, 1, '#07050b', a); R(body, 0, y + 1, W, 1, '#5a4d55', a * .35)
    for x, y0, y1 in ((38, 59, 100), (150, 59, 100), (222, 59, 100), (90, 101, 144), (186, 101, 144)):
        R(body, x, y0, 1, y1 - y0, '#07050b', .8); R(body, x + 1, y0, 1, y1 - y0, '#5a4d55', .28)
    R(body, 0, 31, W, 17, '#0b0811')
    for j, g in enumerate(np.interp(np.arange(17), [0, 5, 16], [.95, .5, .12])):
        R(body, 0, 31 + j, W, 1, '#4d1b3a', float(g) * .5)
    lay = blank(W, 144)
    for y, thick, kind in ((45, 1.5, 'plum'), (42, 2.6, 'ink'), (37, 1.9, 'grey'), (47, 2.2, 'ink'), (40, 1.4, 'plum'), (44, 2.4, 'ink')):
        ph, am = r.random() * 6, 1 + r.random() * 1.6
        cable(lay, [(x, y + am * np.sin(x * 2 * np.pi / 128 + ph) + .8 * np.sin(x * 2 * np.pi / 64 + ph * 2)) for x in range(-32, W + 33, 16)], thick, kind=kind, dim=.95)
    for i in range(15):
        x, ln, s, w = (i + .5) / 15 * W + r.normal() * 6, 26 + r.random() * 62, r.normal() * 16, r.normal(size=4) * 3.2
        pts = [(x, 40), (x + w[0], 50), (x + s * .3 + w[1], 48 + ln * .35), (x + s * .7 + w[2], 48 + ln * .7), (x + s, 48 + ln)]
        cable(lay, pts, 1.0 + r.random() * 1.3, .45, ['ink', 'ink', 'grey', 'plum'][int(r.integers(0, 4))], dim=.62)
        if r.random() < .75:
            f, d = pts[2], np.sign(s)
            cable(lay, [f, (f[0] - d * 8, 48 + ln * .55), (x + s * .3 - d * (11 + r.random() * 9), 48 + ln * .8)], .9, .4, 'ink', dim=.6)
    row = np.arange(144)
    m = lay[..., 3:] * np.interp(row, [0, 100, 140], [1, 1, .4])[:, None, None]
    body[..., :3] = body[..., :3] * (1 - m) + lay[..., :3] * np.interp(row, [0, 44, 60, 100, 140], [1, 1, .85, .5, .25])[:, None, None] * m
    body[31:, :, 3] = 1
    for x in (30, 94, 158, 222):                                                 # brackets in the duct
        B(body, x, 31, 7, 16, '#3a313b', '#8a7b7c', '#0c0912'); R(body, x + 3, 36, 2, 2, '#a2928f'); R(body, x + 3, 38, 2, 1, '#0c0912')
    return body


def floor(body):
    """Rows 0..30: steel plates with warning stripes, half worn off by a thousand rounds, and what lies on them. He walks on y 16."""
    W = 256
    n1, n2 = noise(W, 16, 1, .8, 7), noise(W, 16, 8, 3, 8)
    for y in range(16, 31):
        j = y - 16
        base = hx({16: '#d3c3c8', 17: '#a7979d', 18: '#83757c', 19: '#75676f', 20: '#1a141f'}.get(y, '#4d434b'))
        body[y, :, :3], body[y, :, 3] = np.clip(base * (1 + n1[j] * .055 + n2[j] * .07)[:, None], 0, 1), 1
        if 21 <= y < 30:
            for x in range(W):
                if (x // 64) % 2 == 0:
                    wear = n1[j, x] * .5 + n2[j, (x * 3) % W] * .9
                    stripe = hx('#b3a28f') * (1.02 - (y - 21) * .035) if (x + y - 21) % 16 < 8 else hx('#1c1622')
                    body[y, x, :3] = stripe if wear < 1.05 else hx('#594d53')
                else:
                    body[y, x, :3] = hx('#5d5158') * (1.06 - (y - 21) * .045) * (1 + n1[j, x] * .05)
    R(body, 0, 21, W, 1, '#8f8084', .55); R(body, 0, 29, W, 1, '#120d1a', .75); R(body, 0, 30, W, 1, '#07050b')
    for x in (0, 64, 128, 192):                                                 # joints between the plates
        R(body, x, 17, 1, 13, '#120d1a'); R(body, x + 1, 17, 1, 13, '#b5a6a4', .5)
    for x in (68, 122, 196, 250):
        R(body, x, 24, 2, 2, '#a59490'); R(body, x, 26, 2, 1, '#1a141f')
    for x in range(78, 114, 4):                                                 # a slot to breathe through, and a longer one
        R(body, x, 23, 2, 4, '#17111d')
    R(body, 206, 24, 37, 3, '#17111d'); R(body, 207, 25, 35, 1, '#6d3a5c')
    for x0, x1 in ((6, 58), (134, 186)):                                          # the service light under the lip
        R(body, x0, 31, x1 - x0, 1, '#ff7dbd'); R(body, x0 + 2, 31, x1 - x0 - 4, 1, '#ffd9ec'); R(body, x0 - 1, 32, x1 - x0 + 2, 1, '#a8346f')
        for j in range(7):
            R(body, x0 - 4, 33 + j, x1 - x0 + 8, 1, '#c02f7a', .34 - j * .045)
    top = blank(W, 144)
    cable(top, [(80, 18), (86, 12), (96, 9), (106, 12), (112, 18)], 1.6); cable(top, [(88, 18), (94, 13), (104, 12), (116, 18)], 1.2, kind='plum')
    cable(top, [(228, 18), (234, 13), (243, 13), (248, 18)], 1.4, kind='grey')
    top[17:] = 0
    paste(body, top, 0, 0)
    for x, y, w, c in ((24, 15, 9, '#b9aca4'), (27, 14, 4, '#d6cac0'), (170, 15, 6, '#b9aca4'), (142, 15, 3, '#5d5158'), (205, 15, 2, '#8f8084')):
        R(body, x, y, w, 1, c)                                                   # strips of tape, torn off
    return body


def ledges():
    """One-way pieces: a steel walk with a service light under it. Cells of 32 px: left end, two middles, right end, single.
    Then a block that will not last, an old monitor on its back, whole and broken."""
    row, r, n1 = blank(256, 32), np.random.default_rng(12), noise(160, 32, 1, .8, 21, False)

    def piece(x, left, right, alt):
        for j, c in enumerate(('#dccdd2', '#b0a0a6', '#8a7b82', '#776a71', '#6a5d65', '#5a4e56', '#3f353f')):
            row[8 + j, x:x + 32, :3], row[8 + j, x:x + 32, 3] = np.clip(hx(c) * (1 + n1[j, x:x + 32] * .05)[:, None], 0, 1), 1
        for i in range(3 if left else 1, 32 - (3 if right else 0), 4):
            R(row, x + i, 11, 2, 3, '#1a141f')
        R(row, x, 15, 32, 1, '#0a0710')
        a, b = 5 if left else 0, 27 if right else 32
        for j, c in enumerate(('#ff8cc3', '#a8346f', '#4d1536')):
            R(row, x + a, 16 + j, b - a, 1, c)
        k = x + (7 if alt else 15)
        B(row, k, 16, 5, 7, '#40363f', '#8a7b7c', '#0c0912'); R(row, k + 2, 19, 1, 1, '#a2928f')
        for i in range(4 if left else 0, 28 if right else 32):                   # a cable that hangs along below
            s = int(round(20 + 2.4 * np.sin((i / 32 + (.5 if alt else 0)) * np.pi) ** 2))
            R(row, x + i, s, 1, 2, '#241c2e'); R(row, x + i, s, 1, 1, '#51475a')
        for on, dx, corner in ((left, 0, 0), (right, 27, 31)):
            if on:
                B(row, x + dx, 8, 5, 13, '#51474f', '#b5a6a4', '#130e1a')
                R(row, x + dx, 8, 5, 1, '#dccdd2'); R(row, x + dx + 1, 13, 3, 3, '#1a1024'); R(row, x + dx + 1, 13, 2, 2, '#d9b8ff')
                row[20, x + corner, 3] = 0
    piece(0, True, False, False); piece(32, False, False, True); piece(64, False, False, False); piece(96, False, True, True); piece(128, True, True, False)
    for x, broken in ((160, False), (192, True)):
        B(row, x, 8, 32, 23, '#5b5054', '#d3c3c8', '#17111d'); R(row, x, 9, 32, 1, '#9d8d93'); R(row, x + 2, 11, 28, 16, '#0f0b15')
        yy, xx = np.mgrid[:14, :26]
        k = np.clip(1.1 - np.hypot((xx - 9) / 22, (yy - 3) / 14), 0, 1)[..., None]
        s = np.dstack([hx('#2c2140') * (1 - k) + hx('#9a83c9') * k, np.ones((14, 26))]).astype(np.float32)
        s[::3, :, :3] *= .86
        s[r.random((14, 26)) < .10, :3] *= 1.35
        for i in range(15):
            s[1 + i // 7, 3 + i, :3] = hx('#e6d9ff')
        if broken:
            s[..., :3] *= .62
            for a, ln in ((.3, 13), (1.35, 10), (2.5, 12), (3.5, 11), (4.4, 9), (5.6, 14)):
                cx, cy = 14., 7.
                for t in range(ln):
                    a += r.normal() * .16
                    cx, cy = cx + np.cos(a), cy + np.sin(a) * .8
                    if 0 <= int(cy) < 14 and 0 <= int(cx) < 26:
                        s[int(cy), int(cx), :3] = hx('#fff0fa' if t < ln * .7 else '#c9a9e6')
            s[5:9, 12:16, :3], s[6, 13, :3] = hx('#07050b'), hx('#ff8cc3')
        paste(row, s, x + 3, 12, False)
        for i in range(4):
            R(row, x + 4 + i * 4, 28, 2, 1, '#241c28')
        R(row, x + 26, 28, 2, 1, '#ff8cc3' if broken else '#c9a3d6')
        row[8, x, 3] = row[8, x + 31, 3] = 0
        if broken:                                                              # it has let go on one side
            row[8:12, x + 19:x + 23, 3] = 0
            R(row, x + 18, 12, 6, 1, '#d3c3c8'); R(row, x + 8, 30, 3, 2, '#8a7b82')
    return row


SHARDS = [((1, 47), (5, 27), (9, 47)), ((6, 47), (13, 15), (17, 47)), ((15, 47), (19, 30), (23, 47)), ((21, 47), (27, 19), (31, 47)), ((11, 47), (15, 36), (20, 47)), ((0, 47), (2, 37), (6, 47)), ((25, 47), (29, 35), (32, 47))]
GLASS = [('#6a4f9c', '#2e2150'), ('#8d73c4', '#3a2a62'), ('#5a4288', '#241a44'), ('#8068b8', '#33255a'), ('#a58bdc', '#51407f'), ('#5a4288', '#2a1e4a'), ('#6a4f9c', '#2e2150')]
CASE = [38, 38, 39, 39, 38, 40, 41, 41, 40, 39, 39, 38, 38, 39, 41, 42, 41, 40, 40, 39, 38, 38, 39, 40, 40, 41, 40, 39, 38, 38, 39, 39]
JUMPS = [(13, 16, 27, 21), (5, 28, 13, 17), (27, 20, 19, 31), (13, 17, 5, 29)]


def hazard():
    """Broken monitors with their glass standing up like teeth. The picture is still running in it. Four frames."""
    out = blank(128, 48)
    for f in range(4):
        b, r, rb = blank(32, 48), np.random.default_rng(40 + f), np.random.default_rng(77)
        for i, s in enumerate(SHARDS):
            o = blank(32, 48)
            ins = poly(o, s, *GLASS[i], '#f4e9ff')
            line = ndi.binary_dilation(ins) & ~ins
            b[line, :3], b[line, 3] = hx('#0c0714'), 1
            for y, x in zip(*np.where(ins)):                                     # lines that roll, and snow
                if o[y, x, 0] < .9 and (y * 3 + f * 5 + i * 7) % 9 == 0:
                    o[y, x, :3] = np.clip(o[y, x, :3] * 1.55 + .04, 0, 1)
                elif o[y, x, 0] < .9 and r.random() < .05:
                    o[y, x, :3] = hx('#ffb9da' if r.random() < .5 else '#d9ccff')
            b[ins] = o[ins]
        for _ in range(5):
            x, y = int(r.integers(2, 30)), int(r.integers(12, 30))
            px_(b, x, y, '#ffffff' if r.random() < .5 else '#ff8cc3')
        x0, y0, x1, y1 = JUMPS[f]                                                # a spark jumps from glass to glass
        ax, ay = x0, y0
        for t in range(1, 7):
            wob = [r.normal() * 1.8, r.normal() * 2.2] if t < 6 else [0, 0]
            bx, by = x0 + (x1 - x0) * t / 6 + wob[0], y0 + (y1 - y0) * t / 6 + wob[1]
            m = int(max(abs(bx - ax), abs(by - ay), 1))
            for u in range(m + 1):
                X, Y = int(round(ax + (bx - ax) * u / m)), int(round(ay + (by - ay) * u / m))
                if 0 <= X < 32 and 0 <= Y < 47:
                    px_(b, X, Y, '#fff4fb')
                    if b[Y + 1, X, 3] < .5:
                        px_(b, X, Y + 1, '#e0508f')
            ax, ay = bx, by
        for x in range(32):                                                      # the case it stood in, broken open
            for y in range(CASE[x], 48):
                b[y, x] = [*(hx('#a2928f') if y == CASE[x] else (hx('#120d1a') if y == 47 or x == 31 else hx('#51474f') * (1.12 - (y - CASE[x]) * .055))), 1]
        R(b, 3, 43, 9, 1, '#120d1a'); R(b, 3, 45, 9, 1, '#120d1a'); R(b, 25, 44, 2, 1, '#ff8cc3' if f % 2 else '#7d2455')
        for _ in range(7):
            x, y = int(rb.integers(0, 30)), int(rb.integers(37, 41))
            R(b, x, y, 2, 1, ['#8d73c4', '#e6d9ff', '#6a4f9c'][int(rb.integers(0, 3))])
        out[:, f * 32:f * 32 + 32] = b
    return out


def tiles():
    out, r = blank(256, 224), np.random.default_rng(9)
    out[:144], out[144:176], out[176:224, :128] = floor(under()), ledges(), hazard()
    side = blank(16, 32)                                                         # the bare side of a wall: a steel edge with bolts
    for y in range(32):
        for x, c in enumerate(('#a2928f', '#5d525a', '#4a4048', '#3a313b', '#120d1a')):
            side[y, x] = [*np.clip(hx(c) * (1 + r.normal() * .05), 0, 1), 1]
    for y in (6, 22):
        R(side, 2, y, 2, 2, '#a2928f'); R(side, 2, y + 2, 2, 1, '#120d1a')
    R(side, 0, 15, 5, 1, '#120d1a'); R(side, 0, 16, 5, 1, '#8a7b7c')
    out[192:224, 128:144] = side
    out[192:224, 144:160] = flip(side) * np.array([.62, .62, .62, 1], np.float32)
    a = out[..., 3:].copy()
    s = snap(out, palette([hard_alpha(out, .5)], 62))
    s[:144] = clean(np.dstack([s[:144, :, :3], a[:144]]), .04)
    s[..., 3] = a[..., 0] >= .5
    s[..., :3] *= s[..., 3:]
    save(s, 'tiles_watch')


# ==== the furniture ============================================================================================
INSIDE, OPENINGS = {}, {}


def hole(im, x, y, w, h, prop, picture, name):
    im[y:y + h, x:x + w, 3] = 0
    INSIDE[name], OPENINGS[prop] = picture, [name, x, y, w, h]


def grain(im, seed, k=.05):
    h, w = im.shape[:2]
    return mul(im, 1 + noise(w, h, .9, .8, seed, False) * k + noise(w, h, 5, 4, seed + 1, False) * k * .9)


def disc(im, cx, cy, r, fn):
    """A disc coloured by fn(u, v, d): how far right, down and out, 0..1."""
    yy, xx = np.mgrid[:im.shape[0], :im.shape[1]]
    d = np.hypot(xx - cx, yy - cy)
    m = d <= r
    im[m, :3], im[m, 3] = fn(((xx - cx)[m] / r)[:, None], ((yy - cy)[m] / r)[:, None], (d[m] / r)[:, None]), 1


def ball(col, spread=.5, gain=1.3):
    return lambda u, v, d: np.clip(hx(col) * (gain - spread * (u + v)), 0, 1)


def wheel(im, cx, cy, r=3.6, hub=.35, gain=1.35):
    disc(im, cx, cy, r, lambda u, v, d: np.where(d < hub, hx('#8f8084'), ball('#2b232f', .5, gain)(u, v, d)))


def oval(im, cx, cy, rx, ry, col=None):
    """Paints an oval, or cuts it out when no colour is given."""
    yy, xx = np.mgrid[:im.shape[0], :im.shape[1]]
    m = ((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2 <= 1
    if col is None:
        im[m, 3] = 0
    else:
        im[m, :3], im[m, 3] = hx(col), 1


def roll(im, cx, cy, r, light=1.0, thick=0):
    """A roll of grey tape."""
    r -= .45
    if thick:
        oval(im, cx + thick, cy, r, r, '#4c434a')
    disc(im, cx, cy, r, lambda u, v, d: np.where(d < .42, hx('#1a141f'), np.where(d < .58, hx('#6d5a4c'), np.clip(hx('#968a92') * light * (1.12 - .26 * (u + v)), 0, 1))))


def hallway(w, h, dark, light):
    """What runs on a monitor that is on: an empty corridor in lilac, floor, side walls and a door at the far end."""
    s, c, hy = blank(w, h), int(w * .58), int(h * .40)
    yy, xx = np.mgrid[:h, :w]
    k = np.clip(1.15 - np.hypot((xx - w * .5) / (w * .62), (yy - h * .45) / (h * .8)), 0, 1)[..., None]
    s[..., :3], s[..., 3] = hx(dark) * (1 - k) + hx(light) * k, 1
    for i in range(h):
        s[i, :, :3] *= 1 - .16 * (i % 2)
        for x in range(w):
            if i > hy and abs(x - c) < (i - hy) / (h - hy) * w * .62 + 3:
                s[i, x, :3] = np.clip(s[i, x, :3] * 1.22, 0, 1)
            else:
                s[i, x, :3] *= .62 if i <= hy - 4 and abs(x - c) < (hy - i) / hy * w * .5 else .80
    R(s, c - 2, hy - 4, 5, 6, '#2a1e42'); R(s, c - 1, hy - 3, 1, 5, '#6d5a9c'); R(s, 2, h - 3, 7, 1, '#f4e9ff', .8)
    return s


def feed():
    """The same corridor on the small screens: pale and flat, so that a man of twelve pixels can be seen in it."""
    s = blank(26, 18)
    yy, xx = np.mgrid[:18, :26]
    k = np.clip(1.1 - np.hypot((xx - 13) / 20, (yy - 9) / 15), 0, 1)[..., None]
    s[..., :3], s[..., 3] = hx('#655a8c') * (1 - k) + hx('#a899d6') * k, 1
    for i in range(18):
        if i > 10:
            s[i, np.abs(np.arange(26) - 13) < 5 + (i - 10) * 1.9, :3] = hx('#cbbcf2') * (.86 + .02 * (i - 10))
        s[i, :, :3] *= 1 - .10 * (i % 2)
    R(s, 11, 6, 5, 5, '#54497a'); R(s, 12, 7, 1, 4, '#8a7cb8')
    return s


def desk():
    """The guard's desk: two monitors, a note, a coffee gone cold, the log nobody writes in."""
    im, y = blank(112, 66), 31
    B(im, 5, y + 5, 30, 28, '#544a51', '#8a7b7c', '#1a141f'); B(im, 77, y + 5, 30, 28, '#4c434a', '#7f7174', '#17111d')
    for x, c in ((5, '#5d5259'), (77, '#544a51')):
        for k in range(3):
            yy = y + 7 + k * 8
            B(im, x + 2, yy, 26, 7, c, '#8f8084', '#231b28'); R(im, x + 11, yy + 3, 8, 1, '#c9b9bf'); R(im, x + 11, yy + 4, 8, 1, '#120d1a')
    R(im, 35, y + 5, 42, 19, '#2b232f'); R(im, 35, y + 5, 42, 3, '#0f0b15', .8); R(im, 36, y + 23, 40, 1, '#5d5259'); R(im, 35, y + 24, 42, 1, '#0f0b15')
    B(im, 1, y, 110, 6, '#7a6c70', '#d9cbc8', '#2b232f'); R(im, 2, y + 1, 108, 1, '#a59694')
    for x in (6, 30, 78, 102):
        R(im, x, 64, 4, 2, '#120d1a')
    im = grain(im, 3, .045)
    m, s = crt(33, 27, np.random.default_rng(2), 1.25, 0)
    paste(im, m, 8, y - 27, False)
    hole(im, 8 + s[0], y - 27 + s[1], s[2], s[3], 'desk', hallway(s[2], s[3], '#5b4a86', '#cbb6ff'), 'desk_on')
    paste(im, crt(28, 23, np.random.default_rng(4), 1.15, 2)[0], 44, y - 23, False)
    R(im, 64, y - 21, 5, 5, '#d9c98f'); R(im, 64, y - 21, 5, 1, '#efe3b8'); R(im, 65, y - 18, 3, 1, '#8f805a')
    B(im, 77, y - 9, 9, 9, '#cbbfb9', '#f7efe8', '#7d7074'); R(im, 85, y - 7, 3, 1, '#cbbfb9'); R(im, 87, y - 6, 1, 3, '#a3958d'); R(im, 85, y - 4, 2, 1, '#a3958d')
    R(im, 78, y - 9, 7, 1, '#3a2622'); R(im, 78, y - 5, 7, 1, '#8f5a72', .7)
    R(im, 91, y - 3, 17, 3, '#d9cdc2'); R(im, 91, y - 3, 17, 1, '#f2e6de'); R(im, 107, y - 3, 1, 3, '#a3958d')
    R(im, 92, y - 5, 15, 2, '#4a3142'); R(im, 92, y - 5, 15, 1, '#8f6a86'); R(im, 96, y - 6, 9, 1, '#b5a6a4')
    return im


def ladder():
    """A rolling ladder, with a roll of tape somebody hung on it."""
    im = blank(46, 128)
    for y in range(14, 120, 10):
        R(im, 6, y, 34, 3, '#4a4048'); R(im, 6, y, 34, 1, '#a59694'); R(im, 6, y + 2, 34, 1, '#1a141f'); R(im, 18, y, 10, 1, '#cbbfb9')
    for x, c in ((4, 1.0), (37, .82)):
        for k, cc in enumerate(('#3a313b', '#b5a6a4', '#7f7174', '#544a51', '#1a141f')):
            R(im, x + k - 1, 6, 1, 114, hx(cc) * c)
        B(im, x - 1, 0, 6, 8, '#6d6066', '#cbbfb9', '#1a141f'); R(im, x + 1, 2, 2, 3, '#1a141f')
    for x in (3, 36):
        B(im, x, 116, 7, 5, '#5d5259', '#a59694', '#1a141f')
        wheel(im, x + 3, 123, 3.6, .3, 1.3)
    roll(im, 27, 42, 6)
    R(im, 27, 34, 1, 3, '#1a141f')
    return grain(im, 8, .04)


def carton(w, h, seed, top, c):
    im = blank(w, h)
    R(im, 0, top, w, h - top, c)
    im[top:, :, :3] *= np.linspace(1.08, .74, h - top)[:, None, None]
    R(im, 0, 0, w, top, hx(c) * 1.32); R(im, 0, 0, w, 1, '#d6bfa8'); R(im, 0, top, w, 1, '#4f3d38', .9); R(im, 0, top + 1, w, 1, '#b89c86', .7)
    R(im, 0, 0, 1, h, '#b89c86', .7); R(im, w - 1, 0, 1, h, '#3b2c2e', .9); R(im, 0, h - 1, w, 1, '#2b2024')
    for y in range(top + 3, h - 1, 2):
        R(im, 0, y, w, 1, '#5d4a42', .10)
    return grain(im, seed, .05)


def tapes():
    """Two boxes of tape, the upper one open and full to the brim."""
    im = blank(60, 62)
    paste(im, carton(50, 27, 11, 5, '#8a7263'), 3, 35, False)
    R(im, 23, 35, 9, 27, '#b0a3a8', .85); R(im, 23, 35, 9, 1, '#efe6e8'); R(im, 31, 35, 1, 27, '#6d6066')
    b = carton(40, 22, 13, 3, '#7f6759')
    for x, y, c in ((14, 15, .95), (24, 13, .8), (35, 15, 1.02), (19, 10, .9), (30, 9, 1.05)):
        roll(im, x, y, 7, c)
    paste(im, b, 7, 15, False)
    poly(im, [(7, 15), (0, 20), (1, 23), (8, 18)], '#9a8070'); poly(im, [(46, 15), (55, 19), (54, 22), (46, 18)], '#6b564b')
    R(im, 7, 15, 40, 3, '#2b2024'); R(im, 7, 17, 40, 1, '#d6bfa8')
    roll(im, 53, 55, 6.4, 1.0, 1)
    R(im, 40, 48, 10, 6, '#d9cdc2'); R(im, 40, 48, 10, 1, '#f2e6de'); R(im, 42, 50, 6, 1, '#8f8084'); R(im, 42, 52, 4, 1, '#8f8084')
    return im


def plant():
    """It has not been watched over. Dead for a while."""
    im = blank(44, 66)
    for s in ([(21, 47), (20, 30), (17, 16), (9, 9), (4, 14)], [(22, 47), (24, 28), (29, 14), (36, 12), (39, 20)], [(21, 47), (18, 34), (10, 27), (5, 32), (4, 40)], [(22, 47), (26, 36), (33, 30), (38, 36)], [(21, 47), (22, 26), (21, 10), (24, 3)]):
        cable(im, s, .95, .4, 'stem', False, .95)
    for x, y, a, l, c in ((4, 15, 2.0, 9, 0), (9, 10, 2.6, 8, 1), (15, 14, 2.5, 7, 0), (39, 21, 1.4, 10, 1), (35, 12, .9, 9, 0), (28, 16, .7, 7, 1), (4, 40, 1.7, 8, 0), (7, 29, 2.4, 7, 1), (38, 36, 1.3, 8, 0), (32, 31, 1.0, 6, 1), (24, 4, .5, 8, 0), (21, 12, 2.7, 6, 1)):
        lit, dark = (('#8a6a50', '#4b3630'), ('#6f5648', '#3a2a2a'))[c]          # leaves: where, which way, how long
        for t in range(l):
            w, X, Y = int(round(2.4 * np.sin((t + .7) / l * np.pi))), x + np.cos(a) * t, y + np.sin(a) * t
            for u in range(-w, w + 1):
                R(im, int(round(X - np.sin(a) * u * .7)), int(round(Y + np.cos(a) * u * .7)), 1, 1, '#b08f6d' if u == -w and t < l - 2 else (lit if u <= 0 else dark))
    poly(im, [(10, 47), (33, 47), (30, 65), (13, 65)], '#7d5650', hx('#7d5650') * .55)
    B(im, 9, 45, 25, 4, '#8f645b', '#c99a88', '#2b1c20'); R(im, 11, 46, 21, 1, '#2b1c20')
    for x, y, w in ((3, 64, 5), (36, 63, 6), (31, 65, 4), (9, 65, 3)):
        R(im, x, y, w, 1, '#8a6a50'); R(im, x + 1, y - 1, max(1, w - 3), 1, '#b08f6d')
    return grain(im, 21, .05)


def box():
    """A cardboard box. Somebody cut two holes in it, not quite level. The engine puts the eyes in."""
    im = blank(52, 38)
    paste(im, carton(46, 34, 31, 6, '#8d7565'), 3, 3, False)
    R(im, 22, 3, 8, 34, '#b0a3a8', .8); R(im, 22, 3, 8, 1, '#efe6e8'); R(im, 29, 3, 1, 34, '#6d6066')
    for x, d in ((12, 0), (32, 1)):
        oval(im, x + 3.5, 18.5 + d, 4.6, 4.2, '#2b1c20'); R(im, x + 1, 23 + d, 6, 1, '#c9ab92')
    poly(im, [(3, 34), (0, 38), (12, 38), (12, 34)], '#6b564b'); poly(im, [(37, 34), (39, 38), (52, 38), (49, 34)], '#5a463e')
    B(im, 36, 27, 9, 5, '#d9cdc2', '#f2e6de', '#8f8084')
    for x, d in ((12, 0), (32, 1)):
        oval(im, x + 3.5, 19 + d, 3.7, 3.4)
    OPENINGS['box'] = ['', 10, 15, 32, 9]
    return im


def lamp():
    """A service light on a stand."""
    im = blank(54, 104)
    for k, c in enumerate(('#1a141f', '#b5a6a4', '#6d6066', '#2b232f')):
        R(im, 25 + k, 12, 1, 76, c)
    B(im, 24, 40, 7, 5, '#5d5259', '#b5a6a4', '#1a141f'); B(im, 24, 70, 7, 5, '#5d5259', '#b5a6a4', '#1a141f')
    for s in (-1, 1):
        cable(im, [(27.5, 84), (27.5 + s * 9, 93), (27.5 + s * 18, 102)], 1.6, 1.3, 'grey', False)
    cable(im, [(27.5, 84), (27.5, 102)], 1.5, 1.2, 'grey', False)
    cable(im, [(30, 24), (37, 40), (33, 58), (37, 72), (34, 88), (42, 102)], .8, .7, 'ink', False, 1.1)
    B(im, 0, 0, 54, 6, '#4c434a', '#a59694', '#17111d'); R(im, 2, 6, 50, 9, '#17111d')
    R(im, 5, 7, 44, 7, '#e0508f'); R(im, 5, 8, 44, 5, '#ff7dbd'); R(im, 6, 9, 42, 3, '#ffe3f2'); R(im, 7, 10, 40, 1, '#ffffff')
    for x in (1, 49):
        B(im, x, 5, 4, 11, '#5d5259', '#b5a6a4', '#17111d')
    for x in (16, 27, 38):
        R(im, x, 6, 1, 10, '#2b232f')
    R(im, 2, 15, 50, 1, '#4c434a')
    return im


def tvcart():
    """The set from a classroom, on its trolley, with a recorder and three boxes of tapes. It is on."""
    im = blank(54, 92)
    for x in (4, 47):
        for k, c in enumerate(('#b5a6a4', '#7f7174', '#2b232f')):
            R(im, x + k, 33, 1, 54, c)
    for y in (37, 59, 81):
        B(im, 2, y, 51, 4, '#6d6066', '#cbbfb9', '#231b28'); R(im, 7, y + 4, 40, 2, '#0f0b15', .55)
    wheel(im, 6, 88); wheel(im, 48, 88)
    B(im, 9, 50, 36, 9, '#3a313b', '#7f7174', '#120d1a'); R(im, 12, 53, 17, 3, '#07050b'); R(im, 32, 53, 9, 3, '#1a1024'); R(im, 33, 54, 5, 1, '#c9a3d6'); R(im, 42, 54, 1, 1, '#ff8cc3')
    for x, w, c in ((10, 14, '#7a6456'), (25, 11, '#4b3a48'), (37, 9, '#5d5259')):
        B(im, x, 70, w, 11, c, hx(c) * 1.5, '#17111d'); R(im, x + 3, 73, w - 6, 4, '#b5a6a4')
    m, s = crt(46, 38, np.random.default_rng(8), 1.25, 0)
    paste(im, m, 4, -1, False)
    R(im, 14, 36, 2, 2, '#1a141f'); R(im, 40, 36, 2, 2, '#1a141f')
    cable(im, [(45, 30), (53, 40), (51, 52), (46, 55)], 1.0, 1.0, 'ink', False, 1.1)
    im = grain(im, 41, .03)
    hole(im, 4 + s[0], s[1] - 1, s[2], s[3], 'tvcart', hallway(s[2], s[3], '#4f4078', '#bda6f2'), 'tv_on')
    return im


def mirror():
    """A round mirror for blind corners. There are no blind corners."""
    im, c = blank(42, 106), 20.5
    for k, col in enumerate(('#1a141f', '#cbbfb9', '#7f7174', '#2b232f')):
        R(im, 19 + k, 36, 1, 64, col)
    B(im, 9, 99, 25, 6, '#5d5259', '#b5a6a4', '#17111d'); B(im, 14, 95, 15, 5, '#4c434a', '#8f8084', '#17111d'); B(im, 17, 44, 8, 5, '#5d5259', '#b5a6a4', '#17111d')
    disc(im, c, c, 20.4, lambda u, v, d: np.where(d > .97, hx('#120d1a'), np.where(d > .86, np.clip(hx('#a59694') * (1.1 - .34 * (u + v)), 0, 1), np.clip(hx('#2c2338') * (1.45 - .6 * v - .5 * d), 0, 1))))
    yy, xx = np.mgrid[:106, :42]
    d = np.hypot(xx - c, yy - c) / 20.4
    im[(d < .84) & (np.abs(np.hypot(xx - c, yy - 44) - 35) < 1.0) & (np.abs(xx - c) < 9), :3] = hx('#ff8cc3')          # a tube, bent
    m = (d < .84) & (yy > 27)                                                    # the floor, and its edges running away
    im[m, :3] = hx('#4a3e52') * np.clip(1.2 - (yy[m] - 27) / 16, .45, 1.2)[:, None]
    for s in (-1, 1):
        for t in range(12):
            x, y = int(round(c + s * (2.5 + t * 1.2))), 27 + t
            if np.hypot(x - c, y - c) / 20.4 < .82:
                im[y, x, :3] = hx('#1a141f')
    im[(np.abs(np.hypot(xx - c, yy - c) - 14.5) < .8) & (xx < 14) & (yy < 16), :3] = hx('#e6d9ff')
    m = d < .86
    INSIDE['mirror_in'] = im[3:38, 3:38].copy()
    INSIDE['mirror_in'][..., 3] = m[3:38, 3:38]
    im[m, 3] = 0
    OPENINGS['mirror'] = ['mirror_in', 3, 3, 35, 35]
    return im


def chair():
    im = blank(40, 60)
    c1, c2, c3 = '#5a3d52', '#8f6a82', '#2a1b2a'
    B(im, 6, 2, 25, 24, c1, c2, c3); R(im, 8, 4, 21, 2, c2, .45)
    im[2, 6, 3] = im[2, 30, 3] = im[25, 6, 3] = im[25, 30, 3] = 0
    for y in (9, 16):
        R(im, 8, y, 21, 1, c3, .7); R(im, 8, y + 1, 21, 1, c2, .35)
    for x, y, w in ((21, 11, 5), (22, 12, 6), (23, 13, 4)):                       # the foam comes out
        R(im, x, y, w, 1, '#d9c7a8')
    R(im, 17, 26, 4, 10, '#1f1824'); R(im, 17, 26, 1, 10, '#7f7174')
    B(im, 2, 34, 33, 7, c1, c2, c3); R(im, 3, 41, 31, 2, '#17111d')
    im[34, 2, 3] = im[34, 34, 3] = 0
    for x, ax in ((3, -2), (32, 28)):
        R(im, x, 24, 3, 11, '#2b232f'); R(im, x, 24, 1, 11, '#7f7174'); B(im, ax, 22, 11, 3, '#3a313b', '#8f8084', '#120d1a')
    R(im, 17, 43, 4, 9, '#4c434a'); R(im, 18, 43, 1, 9, '#b5a6a4')
    R(im, 5, 53, 28, 3, '#4c434a'); R(im, 5, 53, 28, 1, '#a59694'); R(im, 5, 55, 28, 1, '#17111d'); R(im, 14, 51, 10, 3, '#5d5259'); R(im, 14, 51, 10, 1, '#b5a6a4')
    for x in (4, 13, 21, 30):
        B(im, x, 56, 4, 4, '#2b232f', '#7f7174', '#0f0b15')
    return grain(im, 51, .05)


def files():
    """A filing cabinet. One drawer stands open, full of tapes."""
    im = blank(50, 92)
    B(im, 2, 8, 36, 82, '#5a4f56', '#a59694', '#17111d'); R(im, 34, 9, 4, 80, '#2b232f', .55); R(im, 4, 90, 6, 2, '#120d1a'); R(im, 30, 90, 6, 2, '#120d1a')
    for y in (11, 51, 71):
        B(im, 4, y, 31, 18, '#665a61', '#a59694', '#2b232f'); R(im, 13, y + 4, 12, 4, '#d9cdc2'); R(im, 13, y + 4, 12, 1, '#f7efe8'); R(im, 12, y + 11, 14, 2, '#cbbfb9'); R(im, 12, y + 13, 14, 1, '#17111d')
    R(im, 4, 31, 31, 18, '#07050b')
    for i, x in enumerate(range(6, 44, 5)):
        h = 7 + (i * 5) % 4
        B(im, x, 41 - h, 5, h + 4, ('#2e2530', '#40303c', '#1f1826')[i % 3], ('#7f7174', '#8f6a82', '#5d5259')[i % 3], '#0f0b15'); R(im, x + 1, 43 - h, 3, 3, '#cbbfb9')
    B(im, 5, 40, 43, 17, '#74676d', '#cbbfb9', '#2b232f'); R(im, 18, 44, 14, 4, '#d9cdc2'); R(im, 18, 44, 14, 1, '#f7efe8'); R(im, 17, 51, 16, 2, '#cbbfb9'); R(im, 17, 53, 16, 1, '#17111d'); R(im, 5, 57, 43, 3, '#0f0b15', .6)
    for y, w, c in ((6, 30, '#8a7263'), (4, 26, '#6d6066'), (2, 28, '#9a8070')):
        R(im, 5, y, w, 2, c); R(im, 5, y, w, 1, hx(c) * 1.45)
    return grain(im, 61, .04)


def waste():
    """A wire basket, full of paper."""
    im = blank(34, 36)
    for x, y, rr, c in ((11, 9, 5, 1), (18, 7, 5.4, 1.05), (22, 11, 4.4, .85), (14, 12, 4.6, .9)):
        disc(im, x, y, rr, lambda u, v, d, c=c: np.clip(hx('#b9aca4') * c * (1.05 - .25 * (u + v) - .18 * ((np.round(u * 5) + np.round(v * 4)) % 2)), 0, 1))
    poly(im, [(4, 12), (28, 12), (25, 35), (7, 35)], '#2b232f', hx('#2b232f') * .7)
    for y in range(14, 34, 3):
        for x in range(4, 29):
            if im[y, x, 3] > 0:
                im[y, x, :3] = hx('#6d6066') * (1.1 - x * .02)
    for k in range(5):
        for t in range(22):
            R(im, int(round(6 + k * 5 + (2.6 - k) * t / 22)), 13 + t, 1, 1, '#7f7174')
    B(im, 3, 11, 26, 3, '#7f7174', '#d9cbc8', '#231b28'); R(im, 7, 34, 19, 2, '#17111d')
    disc(im, 31, 33, 2.4, ball('#a59a94', .3, 1.1))
    return im


def cooler():
    im = blank(28, 72)
    B(im, 3, 28, 22, 42, '#8f8186', '#d9cbc8', '#3a313b'); R(im, 20, 29, 5, 40, '#4c434a', .5); R(im, 4, 70, 20, 2, '#120d1a')
    B(im, 6, 36, 14, 12, '#2b232f', '#120d1a', '#8f8084'); R(im, 8, 38, 3, 4, '#c9b3f0'); R(im, 14, 38, 3, 4, '#ff8cc3'); R(im, 7, 46, 12, 1, '#6d6066')
    for y in (54, 58, 62):
        R(im, 6, y, 14, 1, '#5d5259')
    poly(im, [(8, 24), (20, 24), (18, 29), (10, 29)], '#8f7fb8'); R(im, 5, 5, 18, 20, '#6f5f9c'); R(im, 7, 2, 14, 3, '#5d4f86')
    im[5:25, 5:23, :3] *= np.linspace(1.25, .75, 18)[None, :, None]
    R(im, 5, 5, 18, 1, '#b9a6ea'); R(im, 5, 9, 18, 1, '#d9ccff'); R(im, 5, 14, 18, 1, '#5d4f86', .6); R(im, 5, 19, 18, 1, '#5d4f86', .6); R(im, 7, 6, 2, 17, '#e6d9ff', .8)
    for a, b in ((5, 5), (5, 22), (2, 7), (2, 20)):
        im[a, b, 3] = 0
    B(im, 8, 0, 12, 3, '#cbbfb9', '#f7efe8', '#6d6066')
    im = grain(im, 71, .03)
    hole(im, 6, 7, 16, 18, 'cooler', im[7:25, 6:22].copy(), 'cooler_in')
    return im


def printer():
    """It is still printing the log."""
    im = blank(56, 64)
    for x in (8, 42):
        R(im, x, 34, 3, 28, '#3a313b'); R(im, x, 34, 1, 28, '#8f8084'); R(im, x - 1, 61, 5, 2, '#17111d')
    R(im, 9, 50, 35, 2, '#4c434a'); R(im, 9, 50, 35, 1, '#8f8084')
    B(im, 2, 14, 50, 21, '#7a6c70', '#d9cbc8', '#231b28'); B(im, 5, 8, 44, 7, '#5d5259', '#a59694', '#231b28'); R(im, 8, 20, 34, 5, '#120d1a')
    B(im, 43, 19, 6, 8, '#4c434a', '#8f8084', '#17111d'); R(im, 45, 21, 2, 1, '#ff8cc3'); R(im, 45, 24, 2, 1, '#c9b3f0')
    R(im, 14, 0, 22, 10, '#cbbfb9'); R(im, 14, 0, 22, 1, '#f2e6de'); R(im, 17, 3, 12, 1, '#8f8084'); R(im, 17, 6, 9, 1, '#8f8084')
    R(im, 13, 24, 24, 26, '#d9cdc2'); R(im, 13, 24, 24, 1, '#5d5259'); R(im, 36, 24, 1, 26, '#a3958d')
    for y, w in zip(range(27, 50, 3), (15, 11, 16, 7, 13, 15, 9, 12)):
        R(im, 17, y, w, 1, '#8f8084')
    for x, ys, c in ((15, range(1, 9, 3), '#5d5259'), (34, range(1, 9, 3), '#5d5259'), (14, range(25, 50, 3), '#6d6066'), (35, range(25, 50, 3), '#6d6066')):
        for y in ys:                                                             # the holes along the edges
            R(im, x, y, 1, 1, c)
    for i, y in enumerate(range(50, 63, 2)):                                      # and it piles up on the floor
        x = 11 + (i % 2) * 3
        R(im, x, y, 26, 2, '#cbbfb9' if i % 2 else '#e6dad0'); R(im, x, y + 1, 26, 1, '#8f8084')
    R(im, 36, 61, 13, 2, '#cbbfb9'); R(im, 36, 61, 13, 1, '#efe3da')
    return grain(im, 81, .03)


def crts():
    """Three dead ones. One taped over, one hit by something."""
    im, r = blank(66, 64), np.random.default_rng(14)
    (a, sa), (b, _), (c, sc) = crt(35, 29, r, 1.2, 1), crt(30, 26, r, 1.15, 2), crt(33, 27, r, 1.25, 0)
    paste(im, a, 0, 34, False); paste(im, b, 35, 36, False)
    for d in range(-9, 10):
        for g in (1, -1):
            X, Y = sa[0] + sa[2] // 2 + d, 34 + sa[1] + sa[3] // 2 + int(round(g * d * .6))
            R(im, X, Y, 2, 3, '#b0a3a8'); R(im, X, Y, 2, 1, '#d9cbd0')
    paste(im, c, 14, 8, False)
    cable(im, [(44, 30), (56, 34), (60, 46), (58, 60), (65, 63)], 1.3, 1.0, 'ink', False, 1.1); cable(im, [(16, 30), (6, 33), (3, 46), (5, 62)], 1.1, .9, 'plum', False)
    x0, y0 = 14 + sc[0], 8 + sc[1]
    for a0, ln in ((.2, 8), (1.3, 7), (2.4, 9), (3.6, 7), (4.6, 6), (5.5, 8)):
        x, y = x0 + 14, y0 + 8
        for t in range(ln):
            x, y = x + np.cos(a0), y + np.sin(a0) * .8
            if x0 <= int(x) < x0 + sc[2] and y0 <= int(y) < y0 + sc[3]:
                R(im, int(x), int(y), 1, 1, '#b9a6d9' if t < 5 else '#6d5f86')
    R(im, x0 + 13, y0 + 7, 3, 3, '#07050b')
    return im


def knot():
    """A floor box that has taken root."""
    im, r = blank(84, 44), np.random.default_rng(23)
    for i in range(15):
        s = (i + .5) / 15 * 2 - 1 + r.normal() * .05
        e, y = s * (22 + 18 * r.random()), 40 + r.random() * 3
        cable(im, [(42 + s * 9, 22), (42 + s * 15, 27 + r.random() * 4), (42 + s * 21, 35), (42 + e, y - 2), (42 + e + np.sign(s) * 5, y)], 1.3 + r.random() * .9, .5, ('ink', 'grey', 'plum', 'ink', 'pink')[i % 5], False)
    B(im, 28, 3, 29, 22, '#665a61', '#b5a6a4', '#17111d'); B(im, 31, 6, 23, 15, '#4c434a', '#1a141f', '#8f8084'); R(im, 33, 8, 9, 3, '#120d1a')
    R(im, 34, 9, 1, 1, '#ff8cc3'); R(im, 37, 9, 1, 1, '#c9b3f0'); R(im, 40, 9, 1, 1, '#c9b3f0')
    for x in (33, 38, 43, 48):
        R(im, x, 14, 3, 5, '#17111d'); R(im, x, 14, 3, 1, '#7f7174')
    for x, y in ((30, 5), (54, 5), (30, 21), (54, 21)):
        R(im, x, y, 1, 1, '#d9cbc8')
    return im


def props():
    items = [(f.__name__, f()) for f in (desk, ladder, tapes, plant, box, lamp, tvcart, mirror, chair, files, waste, cooler, printer, crts, knot)]
    items += list(INSIDE.items()) + [('feed', feed())]
    ims = [hard_alpha(im, .5) for _, im in items]
    pal, done, place = palette(ims, 62), {}, {}
    for (name, _), im in zip(items, ims):
        s = hard_alpha(snap(im, pal), .5)
        x0, y0, x1, y1 = bbox(s, .5)
        done[name] = s[y0:y1, x0:x1]
        if name in OPENINGS:
            OPENINGS[name][1] -= x0
            OPENINGS[name][2] -= y0
    x = y = shelf = 0
    for name in sorted(done, key=lambda n: -done[n].shape[0]):
        h, w = done[name].shape[:2]
        if x + w > 512:
            x, y, shelf = 0, y + shelf + 2, 0
        place[name] = [x, y, w, h, w // 2, h]
        x, shelf = x + w + 2, max(shelf, h)
    out = blank(512, y + shelf)
    for name, (x, y, w, h, _, _) in place.items():
        out[y:y + h, x:x + w] = done[name]
    save(out, 'props_watch', {'type': 'parts', 'parts': {n: place[n] for n, _ in items}, 'open': OPENINGS})
