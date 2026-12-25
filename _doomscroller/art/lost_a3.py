#!/usr/bin/env python3
"""The place `watch`: the data hall that watches itself (episode 008, level 1). Made without one new painting, from pieces of
this morning's raw art (server hall, freight bay, lab, cover of episode 5) and from things painted here by code.

Usage: lost_a3.py [far] [mid] [fg] [tiles] [props]        no name = all five
Writes bg_watch_far, bg_watch_mid (each with a .json: where its eyes, screens and lights are), fg_watch, tiles_watch and
props_watch to art/out. The engine brings the listed places to life in 04_theme_watch.js.
The kit is lost_a3_kit.py, the floor and the furniture are in lost_a3_props.py. Same numbers in, same pictures out.
"""
import sys

import numpy as np
from scipy import ndimage as ndi

from lost_a3_kit import (add, blank, cable, crop, crt, dome, edge_box, finish, flip, hx, marks, mix, mul, noise, oklab, paste, poly, q, rect, remap, save,
                         shrink, tone, wrapdx)

H = 320


# ==== the far wall ===================================================================================
FW, FLOOR = 1200, 214
BAYS = [(16, 6), (188, 6), (564, 6), (736, 6), (1116, 3)]                       # left edge, windows side by side
ROWS, WW, WH, PITCH = [68, 98, 128, 158, 188], 17, 14, 26
PILLARS = (0, 172, 344, 548, 720, 892, 1100)
FAR_TUBES = [(55, 30), (133, 30), (227, 30), (305, 30), (603, 30), (681, 30), (775, 30), (853, 30), (1003, 40), (1155, 30)]      # middle, length
CABINETS = ((22, 4), (196, 4), (584, 3), (742, 4), (1112, 3))


def window(im, x, y, w, h, lid, tone_, r):
    """One of the small windows. lid 0..1 = how far its blind is down, like an eyelid. The eye itself is drawn by the engine."""
    rect(im, x - 3, y - 2, w + 7, h + 7, '#110c19', .5)                          # the shadow of the frame on the wall
    edge_box(im, x - 2, y - 2, w + 4, h + 4, '#433a45', '#75676c', '#17111d')
    k = np.linspace(0, 1, h)[:, None, None]
    g = np.zeros((h, w, 4), np.float32)
    g[..., 3] = 1
    g[..., :3] = (hx('#3c3150') * (1 - k) + hx('#75667a') * k) * tone_
    g[..., :3] *= 1 + (r.random((h, w, 1)) - .5) * .06
    for i in range(w):                                                          # light from the hall slides over the glass
        for j in range(h):
            if (i + j - (x * 7) % 40) % 40 < 3:
                g[j, i, :3] = g[j, i, :3] * .86 + .06
    g[:, 0, :3] *= .7
    g[:, w - 1, :3] *= .85
    n = int(round(lid * h))
    for j in range(n):
        g[j, :, :3] = hx('#6b5d64' if j % 2 == 0 else '#2c2433') * (.75 + .25 * tone_)
    if n < h:
        g[max(0, n - 1), :, :3] = hx('#8c7d82') * .9 if n else hx('#19121f')
        g[n:min(h, n + 2), :, :3] *= .55
    paste(im, g, x, y)
    rect(im, x - 3, y + h + 2, w + 6, 1, '#86767a', .95)
    rect(im, x - 2, y + h + 3, w + 4, 1, '#0e0a14', .85)


def cabinets(im, x, n, base, leds, r):
    """A row of black cabinets on the hall floor, seen from the front. Returns the box they hide."""
    c = remap(q(crop('envb/s_far', 584, 130, 756, 440), 5.4), [(0, '#07050b'), (.1, '#0f0b17'), (.2, '#191322'), (.3, '#2a2231'), (.5, '#4a3f4c'), (1, '#6f6270')])
    h, w = c.shape[:2]
    for i in range(n):
        a = x + i * w
        paste(im, flip(c) if i % 2 else c, a, base - h)
        rect(im, a, base - h, w, 1, '#75686f', .9)
        rect(im, a, base - h + 1, w, 1, '#3d333f', .8)
        for d in (0, w // 3, 2 * w // 3):                                        # three doors each
            rect(im, a + d, base - h + 2, 1, h - 4, '#06040a', .9)
            rect(im, a + d + 1, base - h + 2, 1, h - 5, '#4a3f4c', .55)
            rect(im, a + d + w // 3 - 3, base - h // 2 - 3, 1, 6, '#6f6270', .8)
            for j in range(5):
                rect(im, a + d + 3, base - 8 - j * 2, w // 3 - 6, 1, '#3a313d', .6)
        for cx in (5, w - 6):
            for y in range(base - h + 6, base - 6, 4):
                if r.random() < .62:
                    leds.append([a + cx, y])
                    r.random()
    rect(im, x - 1, base - 1, n * w + 2, 2, '#07050b', .8)
    return x, base - h, n * w


def aisle(im):
    """The gate in the wall and the aisle behind it, which runs on for ever: half of episode 5's cover, mirrored. Returns its lamps."""
    a = crop('scenes/ep5_a', 120, 0, 505, 622)
    s = shrink(np.concatenate([a, a[:, ::-1]], 1), 172, 139, .6)
    L = oklab(s[..., :3])[..., 0]
    g = remap(s, [(0, '#0d0915'), (.12, '#1a1326'), (.25, '#30263d'), (.4, '#51435a'), (.6, '#8f8092'), (.85, '#dccde6'), (1, '#fff4ff')])
    yy, xx = np.mgrid[:139, :172]
    lamp = (np.abs(xx - 85.5) < 17) & (yy < 88) & (L > .5)
    g[lamp, :3] = hx('#ff8fc6') * np.clip(L[lamp] * 1.3, .6, 1)[:, None] + .06
    lamps = [[368 + s[1].start, FLOOR - 139 + s[0].start, s[1].stop - s[1].start, s[0].stop - s[0].start] for s in ndi.find_objects(ndi.label(lamp)[0])]
    edge_box(im, 358, 56, 192, FLOOR - 56, '#3f3640', '#7a6b6e', '#120d19')
    paste(im, g, 368, FLOOR - 139)
    rect(im, 368, FLOOR - 139, 172, 3, '#08060d', .6)
    rect(im, 368, 75, 2, 139, '#08060d', .5)
    for x in range(366, 546, 12):
        rect(im, x, 64, 2, 2, '#8c7d82'); rect(im, x, 66, 2, 1, '#15101c')
    return [p for p in lamps if p[2] > 3]


def booth(im):
    """The guards' booth, high on the wall. The lights are on and nobody sits in it."""
    for x in range(908, 1100, 48):
        rect(im, x, 40, 1, FLOOR - 40, '#17111d', .8); rect(im, x + 1, 40, 1, FLOOR - 40, '#5a4d54', .5)
    for y in (66, 112, 160):
        rect(im, 908, y, 192, 1, '#17111d', .8); rect(im, 908, y + 1, 192, 1, '#5a4d54', .5)
    b = remap(q(crop('envb/s_mid', 1375, 70, 2190, 485), 5.4), [(0, '#0d0915'), (.15, '#1c1527'), (.3, '#40354c'), (.45, '#75657a'), (.6, '#b49ea9'), (.8, '#ead9dc'), (1, '#fff3f3')])
    foot = 76 + b.shape[0]
    rect(im, 924, 80, 160, 84, '#0e0a14', .4)
    paste(im, b, 928, 76)
    for x in (944, 1056):
        edge_box(im, x, foot, 6, FLOOR - foot, '#3f3640', '#7a6b6e', '#120d19')
    rect(im, 1009, foot, 1, 60, '#8c7d82', .8); rect(im, 1021, foot, 1, 60, '#5a4d54')
    for y in range(158, FLOOR, 6):
        rect(im, 1010, y, 11, 1, '#8c7d82', .8); rect(im, 1010, y + 1, 11, 1, '#0e0a14', .7)


def reflect(im):
    """The floor is polished: the whole wall stands in it upside down, the tubes as long thin streaks."""
    top, h2 = FLOOR + 10, H - FLOOR - 10
    f = np.stack([im[max(60, int(FLOOR + 9 - d * 2.1))] for d in range(h2)])
    f[..., :3] = ndi.gaussian_filter(f[..., :3], (3.2, 1.0, 0), mode=('nearest', 'wrap', 'nearest'))
    row = np.arange(h2)
    k = np.interp(row, [0, 6, 40, 70], [.75, .62, .30, .1])[:, None, None]
    f[..., :3] = f[..., :3] * k + hx('#1b1423') * (1 - k) * np.interp(row, [0, 45, 90], [.8, .4, .16])[:, None, None]
    f = mul(f, 1 + noise(FW, h2, 9, .6, 6) * .09)
    fy, fx = np.mgrid[:h2, :FW].astype(np.float32)
    for tx, tw in FAR_TUBES:
        p = np.exp(-(wrapdx(fx, tx, FW) / (tw * .34 + fy * .05)) ** 4) * np.interp(fy, [0, 6, 34, 66], [.5, 1, .45, 0])
        f = add(f, '#b0407f', p * np.clip(.55 + noise(FW, h2, 2.2, .7, tx) * .5, 0, 1.4) * .30)
    im[top:] = f


def far():
    r = np.random.default_rng(8)
    im = mul(blank(FW, H, '#37303a'), 1 + noise(FW, H, 1.0, .8, 1) * .04 + noise(FW, H, 14, 9, 2) * .06 + noise(FW, H, 1.2, 30, 3) * .05)
    eyes, leds = [], []
    for bx, n in BAYS:
        for y in ROWS:
            rect(im, bx, y - 7, n * PITCH, 3, '#120d19', .45)                    # one storey, and the ledge it ends with
            rect(im, bx, y + 20, n * PITCH, 1, '#7a6b6e', .85); rect(im, bx, y + 21, n * PITCH, 2, '#40363f'); rect(im, bx, y + 23, n * PITCH, 1, '#0f0a15', .9)
            for c in range(n):
                x, u = bx + 5 + c * PITCH, r.random()
                lid = 1.0 if u < .13 else (.5 if u < .27 else (.29 if u < .5 else .15))
                window(im, x, y, WW, WH, lid, .62 + .5 * r.random() if r.random() > .12 else .36, r)
                shut = int(round(lid * WH))
                if lid < .9:
                    eyes.append([x + WW // 2, y + shut + (WH - shut) // 2, WH - shut])
    for x in PILLARS:                                                           # with the conduits they carry
        edge_box(im, x, 30, 16, FLOOR - 30, '#3f3640', '#7a6b6e', '#120d19')
        for dx, w in ((4, 3), (9, 2)):
            rect(im, x + dx, 30, w, FLOOR - 30, '#1b1424', .95); rect(im, x + dx, 30, 1, FLOOR - 30, '#5d5059', .9)
        for y in range(62, FLOOR, 30):
            edge_box(im, x + 2, y, 12, 4, '#5a4e55', '#95858a', '#120d19')
    lamps = aisle(im)
    booth(im)
    # light: violet dusk, and what the service tubes throw on the wall
    yy, xx = np.mgrid[:H, :FW].astype(np.float32)
    lit = np.interp(yy, [0, 40, 60, 120, 214], [.5, .7, 1.04, .86, .62])[..., None] * np.array([.93, .88, 1.06])
    for tx, tw in FAR_TUBES:
        dx, dy = np.maximum(0, np.abs(wrapdx(xx, tx, FW)) - tw / 2), yy - 57
        p = np.where(dy >= 0, np.exp(-(dx / (12 + dy * .55)) ** 2) * np.exp(-dy / 40), np.exp(-(dx / 12) ** 2 - (dy / 7) ** 2))
        lit += p[..., None] * np.array([1.30, .36, .98]) * .80
    im[..., :3] = np.clip(im[..., :3] * lit, 0, 1)
    hides = [cabinets(im, x, n, 224, leds, r) for x, n in CABINETS]
    haze = np.interp(yy, [30, 60, 150, 214, 224], [.05, .10, .16, .26, .2]) * (1 + .25 * noise(FW, H, 40, 10, 5))
    im = mix(im, '#4b3f5c', np.clip(haze, 0, .4))
    reflect(im)
    for tx, tw in FAR_TUBES:                                                    # tubes last: they are their own light
        a = tx - tw // 2
        rect(im, a - 2, 54, tw + 4, 2, '#1b1424'); rect(im, a, 56, tw, 2, '#ff7dbd'); rect(im, a + 2, 56, tw - 4, 1, '#ffe3f2'); rect(im, a, 58, tw, 1, '#b03a7c', .8)
    eyes = [e for e in eyes if not any(e[1] + 4 > y and (e[0] + 8 - x) % FW < w + 16 for x, y, w in hides)]
    im = tone(im, [0, 60, 90, 130, 214, 320], [.9, .9, .78, .62, .5, .6], [1, 1, 1, .95, .88, 1])
    marks('bg_watch_far', finish(im, 60, .12, .04), {'eyes': eyes, 'leds': leds, 'lamps': lamps})


# ==== the nearer things ================================================================================
MW, BASE = 2400, 264
TUBES = [196, 640, 958, 1262, 1538, 1774, 2178]
DOMES = [70, 330, 500, 806, 1120, 1392, 1656, 2030, 2330]
GALLERIES = ((20, 3, 112), (1420, 4, 118))                                      # left edge, panes, how wide one is
STEEL = [(0, '#07050b'), (.12, '#120d1a'), (.22, '#211a2b'), (.32, '#362d3c'), (.45, '#544a53'), (.6, '#7f7274'), (.8, '#b5a6a1'), (1, '#f2e6de')]
RACK = [(0, '#06040a'), (.1, '#0e0a14'), (.2, '#1c1524'), (.3, '#322a37'), (.42, '#51474f'), (.6, '#7b6d74'), (.8, '#a99bab'), (1, '#e8daf0')]
TALL = ((66, 40, 1235, 485), [0, 164, 328, 492, 661, 823, 987, 1169], 3.0, (1, 4))      # where in the raw picture, cuts between the racks, scale, racks with a door
OPEN = ((90, 555, 772, 910), [0, 166, 335, 504, 682], 2.72, ())


def pick(r, *names):
    return names[int(r.integers(0, len(names)))]


def tree(dst, x0, r, n, spread, top=44, wy=150, ww=7, floor=262):
    """Cables come down a pillar in one trunk and spread over the floor like roots."""
    for i in r.permutation(n):
        s = (i + .5) / n * 2 - 1 + r.normal() * .08
        a, e = s * 9 + r.normal() * 5, s * spread * (.55 + .45 * r.random())
        yb, w, g = floor - 2 + r.random() * 5, s * ww + r.normal() * ww * .3, r.normal(size=6) * 2.2
        pts = [(x0 + a * 1.3, top - 12), (x0 + a + g[0], top + 22), (x0 + (a + w) / 2 + g[1], (top + wy) / 2 + 8), (x0 + w, wy), (x0 + w * .9 + g[2], wy + 30),
               (x0 + s * 15 + g[3], wy + 62), (x0 + s * 24 + g[4], wy + 82), (x0 + e * .52, yb - 9 - 6 * r.random()), (x0 + e * .78, yb - 1), (x0 + e, yb)]
        if abs(e) > 40:
            k = np.sign(e)
            pts += [(x0 + e + k * 9, yb - 2 - r.random() * 3), (x0 + e + k * 18, yb + 1)]
        cable(dst, pts, 1.6 + r.random() * 1.3, .55, pick(r, 'ink', 'ink', 'ink', 'grey', 'plum'), dim=.9 * (.8 + .3 * r.random()))
    for y, w in ((top + 26, 13), (wy + 2, ww + 6)):                             # steel straps that hold the trunk together
        edge_box(dst, x0 - w, y, w * 2, 6, '#5d5258', '#a59490', '#130e1a')
        rect(dst, x0 - 2, y + 2, 3, 2, '#17111d')


def vines(dst, x0, x1, top, n, r, drop=62):
    """Single cables that have found their own way: down from the trunk, over the edge of whatever stands there, and on."""
    for i in range(n):
        a = x0 + (x1 - x0) * (i + r.random()) / n
        b, l, k = a + r.normal() * 24, 10 + drop * r.random() ** 1.6, r.normal(size=5) * 3
        pts = [(a, 38), (a + k[0], 62), ((a + b) / 2 + k[1], (62 + top) / 2 + 6), (b, top - 1), (b + k[2], top + l * .45), (b + k[3], top + l * .8), (b + k[3] + k[4], top + l)]
        cable(dst, pts, 1.0 + r.random() * .9, .5, pick(r, 'ink', 'ink', 'grey', 'plum'), dim=.82)


def gallery(im, x, panes, pw, r, screens):
    """Long glass panes. Behind them rows of monitors look out, all switched off. Their screens are listed for the engine."""
    y0, W = 122, panes * pw + 8
    back = mul(blank(W, BASE - y0, '#2a2233'), 1 + noise(W, BASE - y0, 2, 1.6, x, False) * .03)
    back[..., :3] *= np.interp(np.arange(BASE - y0), [0, 20, 80, 130], [1.5, 1.35, .95, .7])[:, None, None]
    for k in range(0, W, 53):
        rect(back, k, 14, 1, 120, '#171120', .7, False); rect(back, k + 1, 14, 1, 120, '#4a3e4e', .5, False)
    for ri, (w, h, foot, light_) in enumerate(((24, 20, 60, .74), (28, 23, 92, .86), (33, 27, 127, 1.0))):
        rect(back, 0, foot, W, 2, hx('#6d6066') * light_, wrap=False); rect(back, 0, foot + 2, W, 3, hx('#251d2b') * light_, wrap=False); rect(back, 0, foot + 5, W, 5, '#0f0b15', .55, False)
        k = 4 - (ri % 2) * w // 2
        while k < W:
            m, s = crt(w, h - int(r.integers(0, 2)), r, light_ * (.92 + .16 * r.random()), int(r.integers(0, 3)))
            mx, my = k + int(r.integers(0, 2)), foot - m.shape[0] + 2
            paste(back, m, mx, my, False)
            if r.random() < .09:                                                 # somebody has been here with tape
                for d in range(-s[2] // 2 + 1, s[2] // 2 - 1):
                    for sg in (1, -1):
                        X, Y = mx + s[0] + s[2] // 2 + d, my + s[1] + s[3] // 2 + int(round(sg * d * .55))
                        if 0 <= X < W:
                            back[Y:Y + 2, X, :3] = hx('#9a8c88') * light_
            else:                                                                # the part of the screen that no post covers
                a, b = max(8, mx + s[0]), min(W - 8, mx + s[0] + s[2])
                for p in range(panes + 1):
                    c, d = p * pw - 1, p * pw + 9
                    if a < d and b > c:
                        a, b = (a, c) if c - a > b - d else (d, b)
                if b - a > 8:
                    screens.append([x + a, y0 + my + s[1], b - a, s[3]])
            k += w + 3 + int(r.integers(0, 2))
    paste(im, back, x, y0)
    beam = remap(q(crop('envb/s_mid', 1390, 84, 2172, 110), 2.95), STEEL)        # the frame
    sill = remap(q(crop('envb/s_mid', 1388, 448, 2180, 480), 2.95), STEEL)
    for k in range(0, W, 250):
        paste(im, beam[:, :min(250, W - k)], x + k, y0); paste(im, sill[:, :min(250, W - k)], x + k, BASE - sill.shape[0])
    edge_box(im, x - 3, y0 - 4, W + 6, 6, '#5a4f56', '#a59490', '#18121e')
    rect(im, x, y0 + 9, W, 4, '#0c0912', .6)
    edge_box(im, x - 4, BASE - 13, W + 8, 5, '#544a51', '#93847f', '#18121e')
    rect(im, x - 4, BASE - 8, W + 8, 8, '#1f1826'); rect(im, x - 4, BASE - 8, W + 8, 1, '#0c0912')
    for i in range(panes + 1):
        mx = x + i * pw
        edge_box(im, mx, y0 + 1, 8, BASE - 13 - y0, '#443a45', '#83757a', '#100c17')
        rect(im, mx + 8, y0 + 9, 2, BASE - 22 - y0, '#0c0912', .5)
        for y in (y0 + 5, BASE - 20):
            rect(im, mx + 3, y, 2, 2, '#a2928f'); rect(im, mx + 3, y + 2, 2, 1, '#120d1a')


def glass(im, x, panes, pw, r):
    """What the panes throw back: long slanting streaks and a line of the tube outside."""
    y0, y1 = 135, BASE - 14
    for i in range(panes):
        a, b = x + i * pw + 8, x + (i + 1) * pw
        for st, w, p in ((18 + int(r.integers(0, 30)), 13, .075), (40 + int(r.integers(0, 30)), 4, .10)):
            for y in range(y0, y1):
                k = a + st + int((y1 - y) * .42)
                u0, u1 = max(a, k), min(b, k + w)
                if u1 > u0:
                    rect(im, u0, y, u1 - u0, 1, '#d9c4e6', p * (1 - (y - y0) / (y1 - y0) * .55))
        rect(im, a, y0, b - a, 1, '#c9a9c4', .28); rect(im, a, y0, 1, y1 - y0, '#c9a9c4', .22)


def racks(im, x, r, kind, i0, i1, leds):
    src, cuts, k, doors = kind
    s = remap(q(crop('envb/s_mid', *src)[:, cuts[i0]:cuts[i1]], k), RACK, .12, 60)
    top = BASE + 2 - s.shape[0]
    paste(im, s, x, top)
    for i in range(i0, i1):
        bx, bw = x + (cuts[i] - cuts[i0]) / k, (cuts[i + 1] - cuts[i]) / k
        if i in doors:
            continue
        for y in range(top + 18, top + s.shape[0] - 26, 6):
            for lx in range(int(bx + 11), int(bx + bw - 9), 7):
                if r.random() < .31:
                    leds.append([lx + int(r.integers(0, 2)), y, int(r.choice([0, 0, 0, 1, 2]))])


def pillar(im, x, w, r):
    p = mul(blank(w, BASE, '#4a4048'), 1 + noise(w, BASE, 1, 1, x, False) * .05 + noise(w, BASE, 7, 9, x + 1, False) * .08 + noise(w, BASE, 1.3, 30, x + 2, False) * .06)
    p[..., :3] *= np.interp(np.arange(w), [0, 2, 5, w * .6, w - 1], [1.35, 1.2, 1.05, .8, .42])[None, :, None]
    for y in (74, 158, 236):
        rect(p, 0, y, w, 1, '#120d1a', .8, False); rect(p, 0, y + 1, w, 1, '#8c7d7c', .5, False)
    for y in (82, 150, 166, 228):
        for k in (5, w - 8):
            rect(p, k, y, 2, 2, '#1a141f', .9, False)
    for y in range(196, 220):                                                   # a band of worn stripes
        for k in range(w):
            if y in (196, 219):
                p[y, k, :3] = hx('#120d1a')
            elif r.random() > .08:
                p[y, k, :3] = hx('#a08f80' if ((k + y) // 7) % 2 == 0 else '#1a141f') * np.interp(k, [0, 4, w], [1.1, .95, .5])
    paste(im, p, x, 0)


def reel(col):
    """A reel of tape in its can, 16 px."""
    yy, xx = np.mgrid[:16, :16]
    rr, c = np.hypot(xx - 7.5, yy - 7.5), blank(16, 16)
    c[..., 3], c[..., :3] = rr < 8, col * (1.18 - .035 * (yy + xx))[..., None]
    c[rr > 7, :3] *= .5
    c[(rr > 6) & (rr <= 7), :3] *= 1.5
    c[rr < 1.6, :3] = hx('#0c0912')
    for t in range(3):
        a = t * 2.094 + .5
        c[np.hypot(xx - 7.5 - 3.7 * np.cos(a), yy - 7.5 - 3.7 * np.sin(a)) < 1.45, :3] = hx('#130e1a')
    return c


def archive(im, x, r, w=236, h=136):
    """Shelves of old tapes, one spine beside the other, and two rows of reels."""
    y0, ph = BASE - h, (h - 10) / 6
    rect(im, x, y0, w, h, '#100c16')
    for i in range(6):
        yb, dim, k = int(y0 + 6 + (i + 1) * ph) - 3, np.interp(i, [0, 5], [1.05, .72]), x + 6
        rect(im, x, yb - int(ph) + 3, w, 6, '#07050b', .55)
        while k < x + w - 9:
            u = r.random()
            if i in (1, 4) and u < .62 and k < x + w - 24:
                paste(im, reel(hx(pick(r, '#4d4249', '#3d3442', '#584a4c')) * dim), k, yb - 16)
                k += 17
            elif u < .07:                                                        # one is missing
                k += int(r.integers(5, 14))
            elif u < .15 and k < x + w - 26:                                     # a box, lid on
                bw = int(r.integers(16, 23))
                edge_box(im, k, yb - 13, bw, 13, hx('#5e4f4a') * dim, hx('#8f7c72') * dim, '#1b141d')
                rect(im, k, yb - 10, bw, 1, '#2b2128', .8); rect(im, k + bw // 2 - 3, yb - 8, 7, 4, hx('#b3a494') * dim)
                k += bw + 1
            else:
                sw, sh = int(r.integers(4, 7)), int(r.integers(13, 16))
                c = hx(pick(r, '#241c2b', '#2e2530', '#1c1623', '#3b2f3a', '#40303c')) * dim * 1.15
                rect(im, k, yb - sh, sw, sh, c); rect(im, k, yb - sh, 1, sh, c * 1.7, .8); rect(im, k + sw - 1, yb - sh, 1, sh, '#07050b', .7); rect(im, k, yb - sh, sw, 1, c * 1.9, .8)
                if r.random() < .8:                                              # its label
                    ly, lh = int(r.integers(3, 6)), int(r.integers(3, 6))
                    rect(im, k + 1, yb - sh + ly, sw - 2, lh, hx(pick(r, '#a89a8e', '#8f8288', '#b59aa8')) * dim * .9)
                k += sw
        rect(im, x, yb, w, 1, hx('#8c7d7c') * dim); rect(im, x, yb + 1, w, 2, hx('#40363f') * dim)
    for k in (x, x + w // 2 - 2, x + w - 6):
        edge_box(im, k, y0 - 2, 6, h + 2, '#4a4048', '#8f8084', '#130e1a')
    edge_box(im, x - 2, y0 - 5, w + 4, 6, '#564b52', '#a2928f', '#130e1a')
    rect(im, x - 2, BASE - 5, w + 4, 5, '#1b1522')


def door(im, x):
    """The freight bay's steel door. Its yellow stripes have turned to bone: yellow light belongs to the cameras here."""
    src = q(crop('modes_b/bay_duo', 408, 36, 1060, 704), 4.62)
    s = remap(src, [(0, '#07050b'), (.12, '#17111f'), (.2, '#2b2331'), (.3, '#453a43'), (.42, '#6a5d62'), (.6, '#93847f'), (1, '#e8dccf')])
    h, w = s.shape[:2]
    stripe = oklab(shrink(crop('modes_b/bay_duo', 408, 36, 1060, 704), w, h)[..., :3])[..., 2] > .035
    s[stripe, :3] = s[stripe, :3] * .6 + hx('#a08f80') * .42
    paste(im, s, x, BASE - h + 1)
    rect(im, x, BASE - h + 1, w, 1, '#a2928f', .8)


def mesh(im, x, w, y0):
    """A cage of diamond wire in front of whatever stands there."""
    for y in range(y0, BASE - 4):
        for k in range(w):
            u, v = (k + y) % 8, (k - y) % 8
            if u == 0 or v == 0:
                c = '#8f8084' if u == v else ('#5d525c' if u == 0 else '#40363f')
                im[y, (x + k) % MW, :3], im[y, (x + k) % MW, 3] = hx(c) * np.interp(y, [y0, BASE], [1.0, .7]), 1
    for k in (0, 68, 135, 203, w):
        edge_box(im, x + k - 2, y0 - 4, 5, BASE - y0 + 4, '#51474f', '#a2928f', '#130e1a')
    edge_box(im, x - 2, y0 - 4, w + 5, 5, '#5a4f56', '#a59490', '#130e1a')
    edge_box(im, x - 2, BASE - 7, w + 5, 5, '#40363f', '#75676c', '#130e1a')
    edge_box(im, x + 80, 196, 9, 11, '#6d6066', '#b5a6a1', '#1a141f')             # the padlock
    rect(im, x + 83, 200, 3, 4, '#130e1a'); rect(im, x + 82, 191, 5, 1, '#a2928f'); rect(im, x + 82, 192, 1, 4, '#a2928f'); rect(im, x + 86, 192, 1, 4, '#a2928f')


def overhead(im):
    """The cable trunk that runs through the whole hall, its hangers, the service tubes and the domes. Returns the domes' lights."""
    rect(im, 0, 0, MW, 9, '#1b1522'); rect(im, 0, 8, MW, 1, '#5a4e55'); rect(im, 0, 9, MW, 2, '#0a0710')
    trunk = shrink(crop('modes_b/near', 120, 488, 1803, 618), MW // 4, round(130 * MW / (1683 * 4)), .6)
    trunk = remap(trunk, [(0, '#07050b'), (.12, '#120d1a'), (.22, '#211a2b'), (.32, '#392f3e'), (.45, '#5a4e56'), (.6, '#8a7b7c'), (.8, '#bdaea8'), (1, '#f2e6de')])
    for i in range(4):
        paste(im, trunk, i * MW // 4, 9)
    for x in range(0, MW, 150):
        rect(im, x - 1, 0, 3, 14, '#2a222f'); rect(im, x - 1, 0, 1, 14, '#6d6066')
    holder = remap(shrink(crop('envA/lab_strips', 1100, 122, 1372, 166), 92, 15, .5), [(0, '#07050b'), (.2, '#1f1826'), (.35, '#40363f'), (.6, '#7b6d74'), (1, '#d9ccd0')])
    holder[:, 14:78, 3] = 0                                                      # only its two ends; the tube between them is painted here
    for x in TUBES:
        for d in (-34, 33):
            rect(im, x + d, 48, 2, 18, '#2a222f'); rect(im, x + d, 48, 1, 18, '#6d6066')
        paste(im, holder, x - 46, 62)
        edge_box(im, x - 36, 61, 72, 5, '#3a313d', '#7b6d74', '#130e1a')
        rect(im, x - 32, 66, 64, 1, '#7d2455'); rect(im, x - 32, 67, 64, 6, '#e0508f'); rect(im, x - 32, 73, 64, 1, '#8f2b62')
        rect(im, x - 31, 68, 62, 4, '#ff7dbd'); rect(im, x - 30, 69, 60, 2, '#ffeaf5')
    return [list(dome(im, x, 60)) for x in DOMES]


def tubelight(im):
    """Bright under the ceiling, calm and dark where he runs, magenta on what stands right under a tube."""
    yy, xx = np.mgrid[:H, :MW].astype(np.float32)
    lit = np.interp(yy, [0, 50, 90, 126, 150, 200, 240, 264], [.62, .8, 1.02, 1.0, .88, .70, .58, .46])[..., None] * np.array([.97, .90, 1.06])
    for tx in TUBES:
        dx, dy = np.maximum(0, np.abs(wrapdx(xx, tx, MW)) - 30), yy - 70
        p = np.where(dy >= 0, np.exp(-(dx / (16 + dy * .6)) ** 2) * np.exp(-dy / 44), np.exp(-(dx / 26) ** 2 - (dy / 15) ** 2) * .75)
        lit = lit + p[..., None] * np.array([1.25, .30, .85])
    im[..., :3] = np.clip(im[..., :3] * lit, 0, 1)


def mid():
    r, im = np.random.default_rng(21), blank(MW, H)
    screens, leds = [], []
    for x, panes, pw in GALLERIES:
        gallery(im, x, panes, pw, r, screens)
    pillar(im, 372, 44, r); pillar(im, 1920, 44, r)
    racks(im, 556, r, TALL, 0, 3, leds); racks(im, 2056, r, OPEN, 0, 4, leds); racks(im, 1096, r, TALL, 5, 6, leds)
    archive(im, 842, r); door(im, 1192); mesh(im, 2046, 270, 120)
    tubelight(im)
    tree(im, 394, r, 20, 110); tree(im, 1942, r, 22, 120)
    for x, panes, pw in GALLERIES:
        glass(im, x, panes, pw, r)
    r = np.random.default_rng(77)
    for x0, x1, top, n in ((556, 664, 126, 5), (850, 1070, 123, 4), (1096, 1146, 126, 2), (1200, 1330, 120, 3), (1640, 1890, 118, 4), (2060, 2310, 116, 5), (30, 150, 118, 2)):
        vines(im, x0, x1, top, n, r)
    for a, b, y0, y1, s in ((416, 556, 58, 128, 22), (1964, 2050, 62, 118, 14), (1330, 1424, 56, 120, 18)):
        cable(im, [(a + (b - a) * k, y0 + (y1 - y0) * k + np.sin(k * np.pi) * s) for k in np.linspace(0, 1, 7)], 1.7, 1.2, 'ink', dim=.85)
    domes = overhead(im)
    out = blank(MW, H)                                                          # behind the ground line everything sinks into the dark
    out[BASE:, :, :3], out[BASE:, :, 3] = hx('#0d0914'), 1
    paste(out, im, 0, 0, False)
    out[..., :3] *= np.interp(np.arange(H), [256, 268, 300], [1, .6, .15])[:, None, None]
    out = tone(out, [0, 60, 120, 150, 200, 264], [1, .95, .82, .66, .56, .5])
    marks('bg_watch_mid', finish(out, 62, 0, .04, thr=.5), {'mons': screens, 'leds': leds, 'domes': domes, 'tubes': TUBES})


# ==== what passes in front ===============================================================================
def bullet(im, x, y, ang, s, face=1):
    """A camera on an arm, close to us and out of focus."""
    c, n = np.cos(ang), np.sin(ang)

    def at(*uv):
        return [(x + face * (u * c - v * n) * s, y + (u * n + v * c) * s) for u, v in uv]
    rect(im, x - 3, 0, 6, y, '#0a0711'); rect(im, x - 3, 0, 1, y, '#17111f'); rect(im, x - 9, 0, 18, 4, '#0a0711')
    yy, xx = np.mgrid[:im.shape[0], :im.shape[1]]
    m = np.hypot(xx - x, yy - y) < 7 * s
    im[m, :3], im[m, 3] = hx('#0c0913'), 1
    poly(im, at((-16, 2), (24, 2), (24, 17), (-16, 15)), '#0a0711')
    poly(im, at((-18, -1), (32, -1), (32, 3), (-18, 3)), '#130e1b')
    poly(im, at((24, 4), (28, 4), (28, 15), (24, 15)), '#0f0b16')
    poly(im, at((-18, -1), (32, -1), (32, .2), (-18, .2)), '#2a2033')


def fg():
    im = blank(1700, H)

    def sag(x0, y0, x1, y1, s, rr):
        cable(im, [(x0 + (x1 - x0) * k, y0 + (y1 - y0) * k + np.sin(k * np.pi) * s) for k in np.linspace(0, 1, 9)], rr, kind='sil')

    def loom(x, w, l, n, seed):                                                 # an end of the trunk, hanging down like a root
        r = np.random.default_rng(seed)
        for i in range(n):
            s = (i + .5) / n * 2 - 1 + r.normal() * .1
            e = l * (.55 + .45 * r.random()) * (1 - .35 * abs(s))
            cable(im, [(x + s * w * .5, -10), (x + s * w * .42 + r.normal() * 3, e * .35), (x + s * w * .7 + r.normal() * 4, e * .75), (x + s * w + r.normal() * 5, e)], 3.4 + r.random() * 2.4, 1.0, 'sil')

    def monitor(x, w, h):                                                       # a dead one, seen from behind
        y = H - h
        poly(im, [(x, 322), (x + 5, 320 - h * .5), (x + w * .16, y), (x + w * .84, y), (x + w - 5, 320 - h * .5), (x + w, 322)], '#0c0913')
        poly(im, [(x + w * .16, y), (x + w * .84, y), (x + w * .84 + 1, y + 1.4), (x + w * .16 - 1, y + 1.4)], '#2e2438')
        for k in range(5):
            rect(im, x + w * .3, y + 6 + k * 4, w * .4, 1, '#1a1323')
        cable(im, [(x + w * .16 - 1, y), (x + 5, 320 - h * .5), (x + 1, 321)], .8, .8, 'sil', line=False)

    def crawl(x, w, h, n, seed):                                                # roots along the lower edge, low and wide
        r = np.random.default_rng(seed)
        for _ in range(n):
            a = x + r.random() * w
            l = (46 + r.random() * 70) * (1 if r.random() < .5 else -1)
            t = 318 - h * (.3 + .7 * r.random())
            cable(im, [(a, 330), (a + l * .15, (t + 322) / 2), (a + l * .4, t), (a + l * .7, t + 6), (a + l, 330)], 2.4 + r.random() * 1.8, 1.4, 'sil')
    for a in ((-60, -4, 250, -6, 28, 2.6), (230, -8, 610, -4, 40, 3.2), (300, -6, 560, -4, 22, 2.0), (600, -6, 930, -8, 26, 2.6), (930, -6, 1330, -4, 42, 3.2), (1000, -4, 1240, -6, 22, 2.0), (1320, -6, 1650, -6, 30, 2.6)):
        sag(*a)
    for a in ((238, 26, 58, 9, 1), (604, 20, 50, 7, 2), (940, 30, 60, 10, 3), (1326, 22, 52, 8, 4)):
        loom(*a)
    bullet(im, 430, 16, .34, .9); bullet(im, 1130, 14, .30, .95, -1); bullet(im, 1540, 15, .36, .85)
    monitor(210, 118, 34); crawl(290, 120, 18, 5, 5); monitor(842, 96, 30); crawl(1180, 170, 22, 7, 7); monitor(1452, 112, 36); crawl(1420, 60, 16, 3, 8)
    im[60:270] = 0                                                              # the band where he runs stays free
    save(finish(im, 9, 0, .05, thr=.5), 'fg_watch')


if __name__ == '__main__':
    from lost_a3_props import props, tiles
    jobs = {'far': far, 'mid': mid, 'fg': fg, 'tiles': tiles, 'props': props}
    for name in sys.argv[1:] or jobs:
        jobs[name]()
