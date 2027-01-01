#!/usr/bin/env python3
"""The place `road` (episode 010, level 1): an American road at three in the morning, the week after Christmas. Painted by
code on the real pixels, without a new painting; the house, the pines, the oak and the water tower are taken from
bg_farm_mid.png, in new light.

Usage: ep10_road.py [far] [mid] [fg] [tiles] [props]        no name = all five
Writes bg_road_far, bg_road_mid (each with a .json: where its lights are), fg_road, tiles_road and props_road to art/out.
04_theme_road.js brings the lights to life and hangs the plate cameras on their poles.
"""
import json
import sys

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi

from lost_a3_kit import blank, cable, clean, finish, hard_alpha, hx, marks, noise, oklab, palette, paste, px, remap, save, snap

OUT = px.OUT
H = 320


# ==== small tools ====================================================================================
def art(name):
    return px.load(OUT / f"{name}.png")


def R(im, x, y, w, h, col, a=1.0, wrap=False):
    x, y, w, h = int(round(x)), int(round(y)), int(round(w)), int(round(h))
    if w <= 0 or h <= 0:
        return
    s = np.zeros((h, w, 4), np.float32)
    s[..., :3], s[..., 3] = hx(col), 1
    paste(im, s, x, y, wrap, a)


def grad(im, x, y, w, h, top, bot, a=1.0, wrap=False, side=None):
    k = np.linspace(0, 1, h)[:, None, None]
    s = np.zeros((h, w, 4), np.float32)
    s[..., :3] = hx(top) * (1 - k) + hx(bot) * k
    if side is not None:
        s[..., :3] *= np.linspace(side[0], side[1], w)[None, :, None]
    s[..., 3] = 1
    paste(im, np.clip(s, 0, 1), x, y, wrap, a)


def P(im, pts, col, a=1.0, edge=None):
    """A filled polygon with hard edges; edge = colour of its upper left rim."""
    h, w = im.shape[:2]
    m = Image.new("L", (w, h), 0)
    ImageDraw.Draw(m).polygon([(float(x), float(y)) for x, y in pts], fill=255)
    m = np.asarray(m) > 127
    im[m, :3] = im[m, :3] * (1 - a) + hx(col) * a
    im[m, 3] = 1
    if edge:
        up = m & ~np.roll(m, 1, 0)
        im[up, :3] = hx(edge)
    return m


def disc(im, cx, cy, rx, ry, col, a=1.0):
    h, w = im.shape[:2]
    yy, xx = np.mgrid[:h, :w] + 0.5
    m = ((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2 <= 1
    im[m, :3] = im[m, :3] * (1 - a) + hx(col) * a
    im[m, 3] = 1
    return m


def ln(im, x0, y0, x1, y1, col, a=1.0, wrap=False):
    n = int(max(abs(x1 - x0), abs(y1 - y0))) + 1
    for i in range(n):
        k = i / max(1, n - 1)
        R(im, x0 + (x1 - x0) * k, y0 + (y1 - y0) * k, 1, 1, col, a, wrap)


def rim(im, col="#07070f"):
    """A dark line around a thing, one pixel, so it stands off whatever is behind it."""
    out = np.pad(im, ((1, 1), (1, 1), (0, 0)))
    m = out[..., 3] > 0.5
    ring = ndi.binary_dilation(m) & ~m
    out[ring, :3], out[ring, 3] = hx(col), 1
    return out


def grain(im, k=0.07, seed=1):
    r = np.random.default_rng(seed).random(im.shape[:2])
    im[..., :3] = np.clip(im[..., :3] * (1 + (r[..., None] - 0.5) * k), 0, 1)
    return im


NIGHT = [(0, "#05060f"), (.12, "#0b0d1c"), (.22, "#141730"), (.34, "#232643"), (.48, "#3d3d58"), (.62, "#6a6270"), (.78, "#a08f84"), (1, "#ffe0ac")]


def night(im, warm=0.12, ramp=NIGHT):
    """Any finished piece in this place's light. What glowed before still glows."""
    lab = oklab(im[..., :3])
    hot = (lab[..., 2] > 0.075) & (lab[..., 0] > 0.42) & (lab[..., 1] > -0.02)
    out = remap(im, ramp, keep=warm)
    out[hot, :3] = im[hot, :3]
    return out


def grab(name, x0, y0, x1, y1, open_=4):
    """A piece of a finished layer without the wires that run through it."""
    s = art(name)[y0:y1, x0:x1].copy()
    m = s[..., 3] > 0.5
    if open_:
        core = ndi.binary_opening(m, np.ones((open_, 1), bool)) & ndi.binary_opening(m, np.ones((1, 2), bool))
        m &= ndi.binary_dilation(core, np.ones((3, 3), bool), iterations=1)
    s[~m] = 0
    s[..., 3] = m
    return s


# ==== the sky and the sleeping town ==================================================================
FW, HOR = 864, 206


def far():
    r = np.random.default_rng(41)
    im = blank(FW, H, "#05060f")
    y = np.arange(H)[:, None]
    # low clouds, lit from below: soft decks that loop sideways, thin at the top, and what faces down catches the light
    n = sum(noise(FW, 214, q[0], q[1], 200 + i) * q[2] for i, q in enumerate(((58, 9, 1.0), (24, 5, .62), (9, 2.6, .34), (4, 1.4, .16))))
    c = np.clip((n - n.mean()) / n.std() * .24 + .46 + np.linspace(-.13, .13, 214)[:, None], 0, 1)
    under = np.clip((c - np.roll(c, -5, 0)) * 3.2, -.35, .6)                      # thick here, thinner five rows below: an underside
    under[-6:] = 0
    c, under = (np.vstack([q, np.repeat(q[-1:], H - 214, 0)]) for q in (c, ndi.gaussian_filter(under, 1.1)))
    v = np.clip(y / HOR, 0, 1)
    cold = np.stack([np.interp(c, [0, .35, .7, 1], [hx(s)[i] for s in ("#060818", "#0e1430", "#1d2348", "#333664")]) for i in range(3)], -1)
    warm = np.stack([np.interp(np.clip(c * .8 + under, 0, 1), [0, .3, .6, 1], [hx(s)[i] for s in ("#191228", "#3c2438", "#82493c", "#d8935a")]) for i in range(3)], -1)
    # the town throws its light on them: two pools of it
    x = np.arange(FW)[None, :]
    pool = 0.6 * np.exp(-(((x - 250 + FW / 2) % FW - FW / 2) / 190.0) ** 2) + 0.45 * np.exp(-(((x - 660 + FW / 2) % FW - FW / 2) / 140.0) ** 2)
    k = np.clip(v ** 2.0 * (0.42 + pool * .92) * (.55 + c * .75) + under * .22 * v, 0, .96)[..., None]
    im[..., :3] = cold * (1 - k) + warm * k
    # stars in the holes
    for _ in range(70):
        sx, sy = int(r.integers(FW)), int(r.integers(6, 110))
        if c[sy, sx] < 0.32:
            im[sy, sx, :3] = np.clip(im[sy, sx, :3] + hx("#9aa6d8") * r.uniform(.35, .9), 0, 1)
    M = {"win": [], "beacon": [], "road": []}
    # hills and woods, three deep
    for d, (base, amp, col, lit) in enumerate(((HOR - 12, 9, "#2c2238", "#5a3a44"), (HOR - 3, 6, "#1b1930", "#3f3044"))):
        n = noise(FW, 1, 38 - d * 14, 1, 60 + d)[0] * amp * .5 + noise(FW, 1, 3, 1, 70 + d)[0] * 1.3
        for i in range(FW):
            t = int(base - max(0, n[i] + amp * .4))
            im[t:, i, :3] = hx(col)
            im[t, i, :3] = hx(lit)
    # houses, a church, a mill: silhouettes against the glow
    def house(x0, w, h, roof, col="#151428"):
        b = HOR + 2
        R(im, x0, b - h, w, h, col, 1, True)
        for j in range(roof):
            q = int(round((roof - j) / roof * (w / 2 + 1)))
            R(im, x0 + w // 2 - q, b - h - roof + (roof - j) - 1 - (roof - j - 1) * 0, 1, 1, col, 0, True)
            R(im, x0 + w // 2 - (j * (w // 2 + 1)) // roof, b - h - roof + j, 2 * ((j * (w // 2 + 1)) // roof) + 1, 1, col, 1, True)
        R(im, x0 - 1, b - h, w + 2, 1, "#46364a", 1, True)
        for wx in range(x0 + 2, x0 + w - 3, 4):
            if r.random() < .33:
                R(im, wx, b - h + 3, 2, 2, "#ffb45a", 1, True)
                M["win"].append([wx % FW, b - h + 3, 2, 2])
    x0 = 6
    while x0 < FW - 20:
        w = int(r.integers(10, 23))
        if r.random() < .72:
            house(x0, w, int(r.integers(5, 10)), int(r.integers(3, 7)))
        x0 += w + int(r.integers(1, 12))
    for (sx, sh) in ((214, 34), (596, 27)):                                     # steeples
        R(im, sx, HOR - sh + 12, 9, sh - 8, "#131226"); R(im, sx, HOR - sh + 12, 1, sh - 8, "#5a3f46")
        for j in range(16):
            R(im, sx + 4 - j // 4, HOR - sh - 4 + j, 1 + 2 * (j // 4), 1, "#131226")
        R(im, sx + 4, HOR - sh - 9, 1, 6, "#3a2c3c"); R(im, sx + 3, HOR - sh - 7, 3, 1, "#3a2c3c")
        R(im, sx + 4, HOR - sh + 17, 1, 4, "#ffb45a"); M["win"].append([sx + 4, HOR - sh + 17, 1, 4])
    tw = night(grab("bg_farm_mid", 1329, 14, 1420, 255), 0)
    tw = px.shrink(tw, 24, 62, .5)
    tw = hard_alpha(tw, .4)
    tw[..., :3] = tw[..., :3] * .55 + hx("#1a1830") * .45
    paste(im, tw, 334, HOR - 58, True); M["beacon"].append([346, HOR - 59, 0])
    for mx, mh in ((92, 78), (742, 96)):                                         # masts with a red light: something up there listens
        for j in range(mh):
            w = 1 + (j > mh * .55) * 2
            R(im, mx - w // 2, HOR - mh + j, w, 1, "#1a1830" if j % 4 else "#3c3046")
        for j in range(3):
            R(im, mx - 3, HOR - mh + 6 + j * 5, 7, 1, "#2a2440")
        M["beacon"].append([mx, HOR - mh - 1, 1]); M["beacon"].append([mx, HOR - mh // 2, 1])
    # a highway in front of the town, on low pillars: its traffic is drawn live
    R(im, 0, HOR + 1, FW, 4, "#241f36"); R(im, 0, HOR + 1, FW, 1, "#6b4a48"); R(im, 0, HOR + 5, FW, 1, "#0b0b18")
    for i in range(0, FW, 27):
        R(im, i, HOR + 5, 3, 6, "#15142a")
    for i in range(13, FW, 54):                                                  # its lamps, very small
        R(im, i, HOR - 6, 1, 7, "#2b2438"); R(im, i, HOR - 7, 3, 1, "#ffc06a"); M["road"].append([i + 1, HOR - 7])
    # fields, then nothing
    g = np.clip((y - HOR - 6) / 60.0, 0, 1)[..., None]
    fld = hx("#1b1a30") * (1 - g) + hx("#05060f") * g
    n = noise(FW, H, 9, 1.0, 5)[..., None]
    m = (np.arange(H) > HOR + 10)[:, None, None]
    im[..., :3] = np.where(m, np.clip(fld * (1 + n * .09), 0, 1), im[..., :3])
    im[:HOR - 14, :, :3] *= .88
    out = snap(im, palette([im], 60), .5)
    for q in M["win"]:
        R(out, q[0], q[1], q[2], q[3], "#ffb45a")
    out[..., 3] = 1
    marks("bg_road_far", out, M)


# ==== across the road ================================================================================
MW, BASE = 1728, 240                                        # the far curb; between it and him lies the wet road
POLES = [(186, 104), (628, 98), (930, 106), (1512, 100)]   # x, height of the cross arm


def wires(im):
    n = len(POLES)
    for i in range(n):
        (x0, y0), (x1, y1) = POLES[i], POLES[(i + 1) % n]
        if x1 < x0:
            x1 += MW
        for dy, off, sag in ((0, -13, 17), (0, 13, 20), (22, 3, 14)):
            for x in range(int(x0 + off), int(x1 + off) + 1):
                k = (x - x0 - off) / (x1 - x0)
                yy = (y0 + dy) * (1 - k) + (y1 + dy) * k + sag * 4 * k * (1 - k)
                R(im, x, yy, 1, 1, "#07070f", 1, True)


def pole(im, x, y):
    grad(im, x - 3, y - 9, 6, BASE - y + 9, "#2b2430", "#14121f", side=(1.35, .6))
    for k in range(y + 14, BASE, 23):
        R(im, x - 3, k, 5, 1, "#0d0c17", .7)
    R(im, x - 16, y - 1, 33, 3, "#1e1a28"); R(im, x - 16, y - 1, 33, 1, "#5b4a4c")
    for d in (-14, -8, 7, 13):
        R(im, x + d, y - 5, 2, 4, "#8f8a94"); R(im, x + d, y - 5, 1, 4, "#c9c2c4")
    grad(im, x + 5, y + 14, 9, 19, "#5a5562", "#24222f", side=(1.2, .6)); R(im, x + 5, y + 14, 9, 1, "#8f8790"); R(im, x + 7, y + 10, 1, 4, "#0b0b16"); R(im, x + 11, y + 10, 1, 4, "#0b0b16")


def gas(im, M):
    """A filling station with all its lights on and nobody there."""
    x, top = 268, 134
    # the shop behind
    grad(im, x + 176, 172, 118, BASE - 172, "#4b4658", "#23212f"); R(im, x + 174, 168, 122, 6, "#1b1a28"); R(im, x + 174, 168, 122, 1, "#a34a3c"); R(im, x + 174, 170, 122, 2, "#7a2f30")
    for i in range(4):
        wx = x + 184 + i * 26
        grad(im, wx, 182, 22, 40, "#fff1c4", "#d9a663"); R(im, wx, 182, 22, 1, "#1a1724"); R(im, wx + 11, 182, 1, 40, "#6e5540")
        for s in range(3):                                                       # shelves, a coffee machine, bags of something
            R(im, wx + 1, 194 + s * 10, 20, 1, "#8a6a48")
            for q in range(5):
                R(im, wx + 2 + q * 4, 190 + s * 10, 3, 4, ["#b8583c", "#4c7a78", "#e8d29a", "#7a4a5a", "#c98a3a"][(q * 3 + s * 2 + i) % 5], .85)
        M["win"].append([wx, 182, 22, 40])
    R(im, x + 262, 184, 1, 55, "#15131f")
    grad(im, x + 268, 216, 20, 24, "#6b7f8c", "#39434f"); R(im, x + 268, 216, 20, 1, "#c4d3da")          # the ice box
    # the canopy
    grad(im, x, top, 214, 17, "#e9e2cf", "#a89c8c"); R(im, x, top, 214, 1, "#fffbe8"); R(im, x, top + 5, 214, 5, "#b03c34"); R(im, x, top + 5, 214, 1, "#e06a4e"); R(im, x, top + 16, 214, 2, "#2a2530")
    R(im, x + 6, top + 18, 202, 2, "#6d6258")
    for i in range(6):                                                           # the lamps under it
        lx = x + 16 + i * 34
        R(im, lx, top + 18, 14, 2, "#fffdf0"); M["tube"].append([lx + 7, top + 19])
    for cx in (x + 30, x + 176):
        grad(im, cx, top + 20, 7, BASE - top - 20, "#cfc6b8", "#6d6670", side=(1.1, .7)); R(im, cx, BASE - 26, 7, 26, "#b03c34", .8)
    # pumps on their islands
    for i, bx in enumerate((x + 58, x + 98, x + 138)):
        R(im, bx - 6, BASE - 5, 32, 5, "#8d8478"); R(im, bx - 6, BASE - 5, 32, 1, "#d8cdb6")
        grad(im, bx, 193, 19, 42, "#d9d2c2", "#7d7680", side=(1.1, .72)); R(im, bx, 193, 19, 7, "#b03c34"); R(im, bx, 193, 19, 1, "#f08a68")
        R(im, bx + 3, 203, 13, 8, "#10141c"); R(im, bx + 4, 204, 7, 2, "#7fe3c0"); M["lcd"].append([bx + 4, 204, 7, 2])
        R(im, bx + 4, 214, 11, 5, "#a49a90"); R(im, bx + 18, 206, 2, 13, "#1a1822"); cable(im, [(bx + 19, 208), (bx + 24, 218), (bx + 22, 230), (bx + 18, 226)], .8, kind="sil", wrap=False, line=False)
    # its light on the wall of the night behind it, painted in as a haze by the engine
    R(im, x - 10, BASE - 2, 320, 2, "#a08c70", .8)
    # the price sign: four empty panels, brightly lit. Nobody decided on a price
    sx = 236
    grad(im, sx - 2, 92, 4, BASE - 92, "#5a5560", "#2a2733")
    R(im, sx - 19, 62, 38, 56, "#16151f"); R(im, sx - 19, 62, 38, 1, "#8a7f80")
    for j in range(4):
        grad(im, sx - 16, 65 + j * 13, 32, 11, "#fff6da", "#e7c793"); M["sign"].append([sx - 16, 65 + j * 13, 32, 11])
        R(im, sx - 16, 65 + j * 13, 8, 11, ["#b03c34", "#2f6f6c", "#a87a2e", "#3a3a48"][j])


def home(im, M):
    s = night(grab("bg_farm_mid", 925, 112, 1076, 255), .08)
    s[..., :3] = np.clip(s[..., :3] * 1.28, 0, 1)
    x = 706
    paste(im, s, x, BASE + 1 - s.shape[0], False)
    # Christmas is over, the lights are not: along the gable, the porch and the eaves
    for (x0, y0, x1, y1) in ((x + 26, 53 + 97, x + 85, 5 + 97), (x + 85, 5 + 97, x + 146, 53 + 97), (x + 1, 88 + 97, x + 149, 88 + 97)):
        n = int(np.hypot(x1 - x0, y1 - y0) / 8)
        for i in range(n + 1):
            k = i / n
            M["xmas"].append([int(x0 + (x1 - x0) * k), int(y0 + (y1 - y0) * k + (1.6 if i % 2 else 0))])
    # a fence, a drive, a dark tree behind
    for i in range(14):
        fx = x - 58 + i * 8 if i < 7 else x + 152 + (i - 7) * 8
        R(im, fx, BASE - 17, 4, 17, "#8a8390"); R(im, fx, BASE - 17, 1, 17, "#bdb3b4"); R(im, fx + 1, BASE - 19, 2, 2, "#8a8390")
    for fx, w in ((x - 60, 58), (x + 150, 58)):
        R(im, fx, BASE - 13, w, 2, "#6b6574"); R(im, fx, BASE - 6, w, 2, "#6b6574")


def board(im, M):
    """A billboard with nothing on it but a pair of eyes behind spectacles. The paper is old, the eyes are not."""
    x, y, w, h = 962, 66, 168, 84
    for lx in (x + 22, x + 82, x + 142):
        grad(im, lx, y + h, 6, BASE - y - h, "#3a3440", "#16141f", side=(1.2, .7))
    for a, b in ((x + 25, x + 82), (x + 85, x + 142)):
        ln(im, a, y + h + 6, b, BASE - 8, "#1f1c29"); ln(im, b, y + h + 6, a, BASE - 8, "#1f1c29")
    R(im, x - 4, y - 4, w + 8, h + 8, "#14131d"); R(im, x - 4, y - 4, w + 8, 1, "#6e6266")
    g = np.zeros((h, w, 4), np.float32)
    yy, xx = np.mgrid[:h, :w]
    k = np.clip(1.08 - yy / h * .5, 0, 1)[..., None]
    paper = hx("#b3a27c") * k
    n = noise(w, h, 7, 5, 91, False)[..., None]
    g[..., :3] = np.clip(paper * (1 + n * .045), 0, 1)
    for sx in range(28, w, 28):                                                  # the sheets it was pasted from
        g[:, sx, :3] *= .8
    g[42, :, :3] *= .84
    g[..., 3] = 1
    paste(im, g, x, y, False)
    for cx in (x + 47, x + 121):                                                 # the eyes; their irises are drawn live
        disc(im, cx, y + 42, 33, 26, "#b08a5c", .55)
        P(im, [(cx - 27, y + 43), (cx - 15, y + 31), (cx, y + 27), (cx + 15, y + 31), (cx + 27, y + 43), (cx + 14, y + 54), (cx, y + 57), (cx - 14, y + 54)], "#d9ceb4")
        for q in range(-26, 27):
            t = 1 - (q / 27) ** 2
            R(im, cx + q, y + 43 - round(16 * t), 1, 2, "#33262a"); R(im, cx + q, y + 43 + round(13 * t), 1, 1, "#8a6248")
        for q in range(-3, 4):
            ln(im, cx + q * 7, y + 27 + abs(q) * 2, cx + q * 8, y + 22 + abs(q) * 2, "#33262a")
        yy2, xx2 = np.mgrid[:H, :im.shape[1]] + .5
        d = np.hypot((xx2 - cx) / 35, (yy2 - y - 42) / 29)
        ring = (d < 1.03) & (d > .93)
        im[ring, :3] = hx("#c0852c")
        im[ring & (yy2 < y + 34), :3] = hx("#ffd27a")
        M["eye"].append([cx, y + 43])
    R(im, x + 80, y + 38, 8, 3, "#c0852c"); R(im, x + 80, y + 38, 8, 1, "#ffd27a"); R(im, x + 6, y + 36, 8, 2, "#a06c22"); R(im, x + 154, y + 36, 8, 2, "#a06c22")
    P(im, [(x + w - 26, y + h), (x + w, y + h - 20), (x + w, y + h)], "#3a3430"); P(im, [(x + w - 26, y + h - 1), (x + w - 1, y + h - 20), (x + w - 15, y + h - 13)], "#f6ecd0")          # a corner hangs loose
    P(im, [(x, y), (x + 13, y), (x, y + 17)], "#4a4038")
    for lx in (x + 28, x + 84, x + 140):                                         # three lamps look up at it
        ln(im, lx, y + h + 4, lx, y + h + 12, "#5a5058"); R(im, lx - 6, y + h + 10, 13, 4, "#2a2630"); R(im, lx - 5, y + h + 9, 11, 1, "#ffe7b0"); M["up"].append([lx, y + h + 8])
    R(im, x - 6, y + h + 4, w + 12, 2, "#2c2833"); R(im, x - 6, y + h + 4, w + 12, 1, "#6e6266")


def motel(im, M):
    x, y, w = 1196, 176, 296
    grad(im, x, y, w, BASE - y, "#4a4454", "#262433"); R(im, x - 7, y - 7, w + 14, 9, "#16151f"); R(im, x - 7, y - 7, w + 14, 1, "#77626a"); R(im, x - 7, y - 1, w + 14, 1, "#b8455e")
    n = noise(w, BASE - y, 5, 1, 12, False)[..., None]
    a = im[y + 2:BASE, x:x + w, :3]
    a[:] = np.clip(a * (1 + n[2:] * .05), 0, 1)
    for i in range(6):
        dx = x + 12 + i * 48
        on = i in (1, 4)
        grad(im, dx, y + 14, 15, 48, "#7d3f4e", "#4a2634", side=(1.1, .8)); R(im, dx, y + 14, 15, 1, "#b8748a"); R(im, dx + 12, y + 39, 2, 2, "#e8c070")
        R(im, dx + 19, y + 16, 22, 21, "#12121c")
        if on:
            grad(im, dx + 20, y + 17, 20, 19, "#ffc873", "#c97c3c"); M["win"].append([dx + 20, y + 17, 20, 19])
            for q in range(0, 20, 3):
                R(im, dx + 20 + q, y + 17, 1, 19, "#b06a38", .6)
        else:
            grad(im, dx + 20, y + 17, 20, 19, "#2c3048", "#181a2a")
            ln(im, dx + 22, y + 34, dx + 33, y + 18, "#4b5070")
        R(im, dx + 19, y + 38, 22, 2, "#6d6272")
        R(im, dx + 5, y + 6, 5, 4, "#ffd98a"); M["porch"].append([dx + 7, y + 9])
    R(im, x, BASE - 3, w, 3, "#6b6370")
    # its sign: a moon, a star, and an arrow made of bulbs that insists
    sx = 1180
    grad(im, sx - 2, 62, 5, BASE - 62, "#4a4552", "#1f1d2a", side=(1.2, .7))
    R(im, sx - 30, 48, 62, 40, "#191826"); R(im, sx - 30, 48, 62, 1, "#6a5f74"); R(im, sx - 30, 87, 62, 1, "#0a0a14")
    M["moon"] = [sx - 10, 68]
    pts = [(sx - 34, 98), (sx + 18, 98), (sx + 18, 92), (sx + 40, 104), (sx + 18, 116), (sx + 18, 110), (sx - 34, 110)]
    P(im, pts, "#2a2030", edge="#8a6a72")
    for i in range(7):
        M["bulb"].append([sx - 30 + i * 8, 104])
    M["bulb"] += [[sx + 26, 104], [sx + 33, 104]]


def mid():
    im = blank(MW, H)
    M = {k: [] for k in ("win", "tube", "lcd", "sign", "xmas", "eye", "up", "porch", "bulb")}
    # what stands behind everything, dark
    for name, box, x, k in (("oak", (678, 60, 891, 255), 500, .55), ("oak", (678, 60, 891, 255), 1532, .5)):
        s = night(grab("bg_farm_mid", *box, open_=3), 0)
        s[..., :3] *= k
        paste(im, s, x, BASE + 1 - s.shape[0], True)
    pines = night(grab("bg_farm_mid", 1070, 138, 1181, 255), .0)
    for x, f, k in ((40, 0, .7), (118, 1, .6), (596, 1, .85), (860, 0, .8), (1628, 1, .7), (1488, 0, .55)):
        s = pines[:, ::-1].copy() if f else pines.copy()
        s[..., :3] *= k
        paste(im, s, x, BASE + 1 - s.shape[0], True)
    for i in range(0, MW, 1):                                                    # a hedge or weeds along the far curb, uneven
        n = int(3 + 3 * abs(np.sin(i * .37)) * abs(np.sin(i * .113 + 1)) + 2 * (np.sin(i * 1.9) > .4))
        R(im, i, BASE - n, 1, n, "#0c0d1a", 1, True)
    wires(im)
    gas(im, M); home(im, M); board(im, M); motel(im, M)
    for x, y in POLES:
        pole(im, x, y)
    # the curb over there, and the wet road: its reflections are drawn live
    R(im, 0, BASE, MW, 2, "#5d5562", 1, True); R(im, 0, BASE, MW, 1, "#8d7f7c", 1, True); R(im, 0, BASE + 2, MW, 1, "#07070f", 1, True)
    g = np.linspace(0, 1, H - BASE - 3)[:, None, None]
    road = hx("#1a1b2c") * (1 - g ** .5) + hx("#07080f") * g ** .5
    n = noise(MW, H - BASE - 3, 11, .8, 33)[..., None]
    im[BASE + 3:, :, :3] = np.clip(road * (1 + n * .12), 0, 1)
    im[BASE + 3:, :, 3] = 1
    for x in range(0, MW, 48):                                                   # the line in the middle of it, foreshortened
        R(im, x, BASE + 8, 26, 1, "#8f7a3c", 1, True)
    lights = im.copy()
    out = finish(im, 72, 0, .035, .5)
    for key in ("win", "sign"):                                                  # what glows keeps its own colours
        for x, y, w, h in M[key]:
            out[y:y + h, x:x + w] = lights[y:y + h, x:x + w]
    out = np.where(out[..., 3:] > .5, out, 0).astype(np.float32)
    marks("bg_road_mid", out, M)


# ==== right in front of the glass ====================================================================
def fg():
    W = 1536
    im = blank(W, H)
    r = np.random.default_rng(8)
    ink, lit = "#04050c", "#1d1c2c"
    for x0, n in ((40, 3), (620, 2), (1080, 4)):                                 # guard rails
        for i in range(n):
            x = x0 + i * 64
            R(im, x + 8, 292, 7, 28, ink, 1, True)
            for yy, c in ((288, lit), (289, ink), (292, "#10111d"), (294, ink), (297, lit), (298, ink)):
                R(im, x, yy, 64, 4, c, 1, True)
            R(im, x + 6, 290, 3, 3, "#7a2f30", 1, True)
    for x in (330, 392, 860, 952, 1420, 1482):                                    # dead weeds, bent by whatever went past
        for k in range(9):
            a = r.uniform(-.7, .7)
            l = r.uniform(14, 36)
            ln(im, x + k * 2 - 8, 320, x + k * 2 - 8 + np.sin(a) * l, 320 - np.cos(a) * l, ink, 1, True)
            if r.random() < .5:
                R(im, x + k * 2 - 9 + np.sin(a) * l, 319 - np.cos(a) * l, 2, 3, ink, 1, True)
    for x in (470, 1370):                                                        # a cone somebody forgot
        for j in range(26):
            w = 3 + j * .55
            R(im, x - w / 2, 290 + j, w, 1, "#1c1018" if 8 < j < 15 else ink, 1, True)
        R(im, x - 13, 315, 26, 5, ink, 1, True)
    save(finish(im, 10, 0, 0, .5), "fg_road")


# ==== the ground ======================================================================================
def tiles():
    src = art("tiles_plant")
    t = blank(256, 224)
    # the ground itself: sidewalk, rubble, clay, with the town's pipes and one new cable in it
    g = src[:144].copy()
    RAMP = [(0, "#05060d"), (.12, "#0d0d19"), (.24, "#1a1827"), (.36, "#2d2838"), (.5, "#4f4752"), (.64, "#7d7172"), (.8, "#b09f90"), (1, "#f0dcb6")]
    g = remap(g, RAMP, keep=.1)
    r = np.random.default_rng(3)
    for x in range(256):                                                         # the slab, new: brushed concrete, a lit edge, a joint every 64 px
        joint = x % 64 in (0, 1)
        for y in range(16, 37):
            k = (y - 16) / 21
            c = hx("#8e8482") * (1 - k) + hx("#4b4552") * k
            c = c * (1 + (r.random() - .5) * .10) * (.42 if joint else (1.12 if x % 64 == 2 else 1))
            g[y, x, :3], g[y, x, 3] = c, 1
        g[16, x, :3] = hx("#f2dfba") if not joint else hx("#6a5f62")
        g[17, x, :3] = hx("#c0b0a0") if not joint else hx("#3a343f")
        g[36, x, :3] = hx("#1a1826")
    for x0, y0, seg in ((22, 18, 9), (101, 17, 13), (171, 18, 8), (214, 17, 11)):        # cracks
        x, y = x0, y0
        for _ in range(seg):
            R(g, x, y, 1, 2, "#35303c")
            x += int(r.integers(-1, 2)); y += 1
    for x0 in (52, 146):                                                         # chewing gum, the only thing here that lasts
        R(g, x0, 21, 3, 1, "#5f5760"); R(g, x0 + 9, 25, 2, 1, "#5f5760")
    for yy, c0, c1, c2, h in ((70, "#0a0a14", "#4a4650", "#7b7478", 7), (118, "#07070f", "#2c2834", "#443e4a", 6)):          # water pipes
        R(g, 0, yy, 256, h, c0); R(g, 0, yy + 1, 256, h - 2, c1); R(g, 0, yy + 1, 256, 1, c2)
        for x in range(20, 256, 64):
            R(g, x, yy - 1, 7, h + 2, c0); R(g, x + 1, yy, 5, h, c1); R(g, x + 1, yy, 5, 1, c2)
    for x in range(256):                                                         # the new cable: orange, thin, going everywhere
        y = 88 + 3 * np.sin(x / 256 * 2 * np.pi * 2) + 1.5 * np.sin(x / 256 * 2 * np.pi * 5)
        R(g, x, y - 1, 1, 4, "#0a0810"); R(g, x, y, 1, 2, "#b8612a"); R(g, x, y, 1, 1, "#ff9a48")
    fade = np.interp(np.arange(144), [0, 37, 48, 80, 112, 143], [1, 1, .95, .72, .5, .34])[:, None, None]
    g[..., :3] = np.where(g[..., 3:] > .5, np.clip(g[..., :3] * fade, 0, 1), g[..., :3])
    g[:16] = 0
    for x0, n in ((14, 4), (78, 3), (133, 5), (199, 3), (232, 4)):               # what grows in the joints
        for k in range(n):
            a, l = r.uniform(-.8, .8), r.uniform(3, 9)
            ln(g, x0 + k, 15, x0 + k + np.sin(a) * l, 15 - np.cos(a) * l, "#6d6a4a" if k % 2 else "#94875a")
    paste(t, g, 0, 0, False)
    # one-way platforms: the backs of green highway signs on a steel gantry. Whatever they said, it is painted over
    for i in range(5):
        x, left, right = i * 32, i in (0, 4), i in (3, 4)
        R(t, x, 152, 32, 3, "#c9c3c6"); R(t, x, 152, 32, 1, "#fff4d8"); R(t, x, 154, 32, 1, "#4b4754")
        grad(t, x, 155, 32, 12, "#1f7a58", "#124a3b"); R(t, x, 155, 32, 1, "#39a57a"); R(t, x, 157, 32, 1, "#cfe6d4"); R(t, x, 164, 32, 1, "#a9c6b6"); R(t, x, 166, 32, 1, "#0a2a24")
        R(t, x + 9, 159, 14, 3, "#2f8a66", .55)
        for k in (6, 22):
            R(t, x + k, 167, 4, 3, "#2f2c38"); R(t, x + k, 167, 4, 1, "#6a6470")
        if left:
            R(t, x, 155, 1, 12, "#0a2a24"); R(t, x + 2, 157, 1, 8, "#cfe6d4"); R(t, x + 1, 156, 1, 1, "#39a57a")
        if right:
            R(t, x + 31, 155, 1, 12, "#0a2a24"); R(t, x + 29, 157, 1, 8, "#cfe6d4")
    # vanishing block: a road works board, and the same one giving way
    for i in range(2):
        x = 160 + i * 32
        R(t, x, 152, 32, 20, "#0b0a12")
        for yy in range(153, 171):
            for xx in range(x + 1, x + 31):
                s = ((xx - x + (yy - 153)) // 7) % 2
                t[yy, xx, :3] = (hx("#ff8a2e") if s else hx("#f4e6cc")) * (1.05 - (yy - 153) / 18 * .4)
        R(t, x + 1, 153, 30, 1, "#ffe2b0"); R(t, x + 1, 160, 30, 2, "#0b0a12"); R(t, x + 13, 150, 6, 3, "#ffb13b"); R(t, x + 14, 149, 4, 1, "#fff0b8")
        if i:
            cx = x + 13
            for yy in range(152, 172):
                R(t, cx, yy, 2, 1, "#0b0a12"); cx += int(r.integers(-2, 3))
            t[165:172, x + 20:x + 32] = 0
            t[152:155, x:x + 5] = 0
            t[149:152, x:x + 32] = 0
    # hazard: the strip that ruins tires, four pictures, breathing
    for i in range(4):
        x = i * 32
        R(t, x, 214, 32, 10, "#14131d"); R(t, x, 214, 32, 1, "#77707a"); R(t, x, 216, 32, 3, "#c4a53a")
        for k in range(0, 32, 8):
            R(t, x + k, 216, 4, 3, "#1a1822")
        up = (0, 1, 2, 1)[i]
        for k in range(4):
            bx, h = x + k * 8 + 1, 17 + up + (2 if k % 2 else 0)
            P(t, [(bx, 214), (bx + 5, 214 - h), (bx + 6, 214)], "#8f8a98"); P(t, [(bx + 3, 214), (bx + 5, 214 - h), (bx + 6, 214)], "#4a4654")
            R(t, bx + 5, 214 - h, 1, 3, "#ffffff"); R(t, bx + 1, 211, 5, 1, "#c43a34"); ln(t, bx, 213, bx + 4, 214 - h + 1, "#d6d0d6")
        gl = (i * 9 + 5) % 28
        R(t, x + gl, 214 - 14, 1, 3, "#ffffff"); R(t, x + gl - 1, 214 - 13, 3, 1, "#ffffff")
    # cliffs
    c = src[192:224, 128:160].copy()
    paste(t, remap(c, RAMP), 128, 192, False)
    a = t.copy()
    out = finish(t, 64, 0, .03, .5)
    out[192:224, 128:160] = np.where(a[192:224, 128:160, 3:] > 0, a[192:224, 128:160], 0)
    save(out, "tiles_road")


# ==== what stands along it ===========================================================================
def lamp():
    s = blank(44, 178)
    grad(s, 8, 20, 5, 150, "#6a6672", "#2c2a38", side=(1.35, .6))
    grad(s, 5, 150, 11, 28, "#5a5562", "#22202c", side=(1.3, .6)); R(s, 5, 150, 11, 1, "#99909a"); R(s, 7, 157, 5, 9, "#191722"); R(s, 7, 157, 5, 1, "#0a0912")
    cable(s, [(10, 24), (11, 10), (20, 5), (31, 6)], 1.7, 1.4, "grey", False, 1.0, True)
    P(s, [(27, 3), (40, 5), (43, 10), (42, 12), (27, 10)], "#57525f", edge="#a59ca4"); R(s, 30, 11, 11, 3, "#ffb04a"); R(s, 31, 11, 9, 1, "#fff0c0")
    for y in (58, 98):
        R(s, 7, y, 7, 2, "#24222e"); R(s, 7, y, 7, 1, "#7a737e")
    return s, 10


def signal():
    """Traffic lights at the end of an arm. Their three lamps are lit by the engine."""
    s = blank(64, 170)
    grad(s, 6, 6, 5, 156, "#54505e", "#23212d", side=(1.35, .6)); grad(s, 3, 150, 11, 20, "#4b4754", "#1c1a26", side=(1.3, .6)); R(s, 3, 150, 11, 1, "#8d858e")
    grad(s, 8, 14, 46, 4, "#5b5664", "#2b2935"); R(s, 8, 14, 46, 1, "#99919a")
    for bx, lay in ((42, True),):
        R(s, bx, 10, 17, 46, "#0c0b14"); grad(s, bx + 1, 11, 15, 44, "#c08a26", "#7a5418", side=(1.1, .75)); R(s, bx + 1, 11, 15, 1, "#ffd27a")
        for j in range(3):
            y = 14 + j * 14
            disc(s, bx + 8.5, y + 6, 6, 6, "#17141c"); disc(s, bx + 8.5, y + 6, 4.6, 4.6, ["#3a1216", "#3a2a10", "#0f2e20"][j]); R(s, bx + 3, y - 1, 11, 1, "#3a2a14"); R(s, bx + 6, y + 3, 2, 1, "#8a7a6a")
    R(s, 2, 92, 9, 17, "#1a1822"); R(s, 2, 92, 9, 1, "#8d858e"); R(s, 4, 95, 5, 5, "#c43a2e"); R(s, 4, 103, 5, 3, "#4a4552")          # the button that does nothing
    return s, 8


def wagon():
    """Mom's car, or one like it: twenty feet of station wagon, wood on its sides, the plate wrapped in foil."""
    s = blank(150, 56)
    body, lit, dark = "#4d5a5e", "#93a5a2", "#232a31"
    P(s, [(4, 30), (6, 26), (12, 25), (22, 9), (30, 6), (92, 6), (108, 23), (138, 26), (146, 30), (147, 43), (3, 43)], body)
    P(s, [(12, 25), (22, 9), (30, 6), (92, 6), (108, 23), (108, 25)], "#3a4449")
    R(s, 29, 5, 64, 2, lit); R(s, 30, 3, 60, 1, "#15181e"); R(s, 34, 3, 2, 3, "#6d7a7c"); R(s, 84, 3, 2, 3, "#6d7a7c")          # the rack on the roof
    for a in ([(16, 24), (24, 11), (42, 11), (42, 24)], [(46, 24), (46, 11), (67, 11), (67, 24)], [(71, 24), (71, 11), (89, 11), (101, 24)]):
        P(s, a, "#141927");
    for x0 in (22, 52, 77):
        ln(s, x0, 23, x0 + 9, 12, "#56658a"); ln(s, x0 + 3, 23, x0 + 12, 12, "#35405c")
    R(s, 5, 25, 140, 1, lit)
    grad(s, 10, 28, 112, 11, "#9a6a3c", "#5f3d24"); R(s, 10, 28, 112, 1, "#d6a76a"); R(s, 10, 38, 112, 1, "#c99a5c")          # the wood
    r = np.random.default_rng(6)
    for _ in range(26):
        x, y, w = int(r.integers(11, 108)), int(r.integers(30, 38)), int(r.integers(5, 14))
        R(s, x, y, w, 1, "#6b4527")
    for x in (44, 69, 104):
        R(s, x, 26, 1, 16, "#1d2329")
    R(s, 52, 27, 5, 1, "#dfe6e2"); R(s, 77, 27, 5, 1, "#dfe6e2")
    grad(s, 3, 41, 144, 4, "#b8bcbc", "#5e646a"); R(s, 3, 41, 144, 1, "#f2efe2")          # chrome
    R(s, 141, 29, 5, 7, "#e9d8a6"); R(s, 141, 29, 5, 1, "#fff6d8"); R(s, 2, 29, 4, 9, "#7d1f28"); R(s, 2, 29, 4, 2, "#e0484a")
    R(s, 6, 45, 136, 3, "#0c0d15")
    for cx in (30, 119):
        disc(s, cx, 44, 13, 12, "#0a0b12"); disc(s, cx, 44, 10.5, 10.5, "#1d1d28"); disc(s, cx, 44, 6.2, 6.2, "#8b8f94"); disc(s, cx, 44, 4, 4, "#4c5158"); R(s, cx - 1, 41, 2, 2, "#f2efe2")
    # the foil: crumpled, bright, impossible to miss
    R(s, 0, 36, 5, 8, "#8f98a6"); R(s, 0, 36, 5, 1, "#ffffff"); R(s, 1, 38, 2, 1, "#ffffff"); R(s, 3, 40, 1, 2, "#eef3fa"); R(s, 0, 42, 3, 1, "#5a6270")
    return s, 75


def stop_sign():
    s = blank(30, 88)
    grad(s, 13, 26, 4, 62, "#7a737c", "#34313d", side=(1.2, .7))
    P(s, [(9, 1), (21, 1), (29, 9), (29, 20), (21, 28), (9, 28), (1, 20), (1, 9)], "#e8ddc8"); P(s, [(10, 3), (20, 3), (27, 10), (27, 19), (20, 26), (10, 26), (3, 19), (3, 10)], "#b52f30")
    P(s, [(10, 3), (20, 3), (24, 7), (5, 8), (3, 10)], "#d9504a")
    R(s, 7, 13, 16, 3, "#e8ddc8", .9)                                             # whatever it says, he does not
    return s, 15


def mailbox():
    s = blank(34, 50)
    grad(s, 3, 12, 28, 30, "#35539a", "#1c2c5c", side=(1.2, .7)); disc(s, 17, 13, 14, 11, "#35539a"); disc(s, 15, 11, 10, 7, "#5474bd", .6); R(s, 3, 14, 28, 1, "#7f9ada")
    R(s, 7, 17, 20, 3, "#101830"); R(s, 7, 17, 20, 1, "#0a0f22"); R(s, 7, 20, 20, 1, "#8fa8e0"); R(s, 9, 26, 16, 9, "#dcd6c6"); R(s, 10, 28, 10, 1, "#6a6670"); R(s, 10, 31, 13, 1, "#9a948e")
    for x in (5, 26):
        R(s, x, 42, 4, 8, "#15203f")
    return s, 17


def hydrant():
    s = blank(20, 32)
    grad(s, 5, 9, 10, 19, "#c0443a", "#6b2028", side=(1.25, .7)); disc(s, 10, 8, 6, 5, "#d65a48"); R(s, 9, 1, 3, 3, "#a8342f"); R(s, 3, 9, 14, 2, "#e07a5c"); R(s, 1, 14, 5, 6, "#a8342f"); R(s, 14, 14, 5, 6, "#8a2a2c"); R(s, 1, 14, 5, 1, "#f09a78")
    R(s, 3, 27, 14, 5, "#7a262a"); R(s, 3, 27, 14, 1, "#d65a48"); R(s, 9, 15, 3, 4, "#f0c08a")
    return s, 10


def tree():
    """Somebody's Christmas, out on the curb since yesterday morning."""
    s = blank(76, 32)
    r = np.random.default_rng(12)
    for i in range(420):
        k = r.random()
        x = 6 + k * 62
        w = (1 - k) * 13 + 1.5
        y = 18 + r.uniform(-w, w) * (.95 if r.random() < .8 else 1.15)
        l = r.uniform(3, 7)
        a = r.uniform(-.5, .5) + (0.9 if y > 18 else -0.9)
        c = ["#1c3a34", "#27503f", "#16302c", "#3a6a4a", "#0f2422"][int(r.integers(5))]
        ln(s, x, y, x - np.cos(a) * l * .5, y + np.sin(a) * l * .6, c)
    R(s, 68, 16, 8, 4, "#5a4030"); R(s, 68, 16, 8, 1, "#a07850")
    for x, y in ((14, 12), (25, 22), (33, 11), (43, 21), (52, 15), (20, 18)):
        R(s, x, y, 2, 2, ["#ffcf5a", "#e0484a", "#5aa0e0"][(x + y) % 3])
    for i in range(18):                                                           # tinsel that nobody bothered to take off
        x = 8 + i * 3.2
        R(s, x, 15 + 5 * np.sin(i * .9), 2, 1, "#dfe6f2" if i % 2 else "#8f98a6")
    P(s, [(1, 14), (4, 18), (8, 18), (5, 21), (7, 25), (3, 22), (0, 25), (1, 20)], "#ffcf5a")
    return s, 38


def snowman():
    """An inflatable, still plugged in, half out of breath."""
    s = blank(44, 60)
    disc(s, 21, 44, 18, 15, "#e7dcc6"); disc(s, 17, 40, 11, 9, "#fff6e0", .8); disc(s, 23, 24, 12, 11, "#e7dcc6"); disc(s, 20, 21, 7, 6, "#fff6e0", .8)
    P(s, [(14, 15), (32, 12), (33, 15), (15, 18)], "#2a2834"); P(s, [(18, 14), (17, 4), (29, 2), (30, 12)], "#2a2834", edge="#6a6674"); R(s, 18, 10, 12, 3, "#b03c34")
    R(s, 17, 22, 2, 3, "#1a1822"); R(s, 25, 21, 2, 3, "#1a1822"); P(s, [(21, 25), (32, 27), (21, 28)], "#ff8a2e"); R(s, 18, 31, 9, 1, "#5a4a44")
    P(s, [(10, 32), (34, 31), (34, 35), (10, 37)], "#b03c34"); R(s, 28, 35, 5, 12, "#8f2e2c"); R(s, 10, 32, 24, 1, "#e06a4e")
    for y in (41, 48):
        R(s, 20, y, 3, 3, "#1a1822")
    R(s, 6, 56, 31, 4, "#8d8478"); cable(s, [(36, 58), (41, 57), (43, 59)], .8, kind="sil", wrap=False, line=False)
    return s, 21


def bins():
    s = blank(52, 44)
    for x, c0, c1, l in ((1, "#2f5a4c", "#16302b", "#5f9a80"), (27, "#3a4252", "#1b202c", "#7a859c")):
        P(s, [(x, 9), (x + 23, 9), (x + 20, 40), (x + 3, 40)], c0); P(s, [(x + 15, 9), (x + 23, 9), (x + 20, 40), (x + 15, 40)], c1)
        R(s, x - 1, 6, 25, 4, c0); R(s, x - 1, 6, 25, 1, l); disc(s, x + 5, 40, 3.5, 3.5, "#0b0b14"); R(s, x + 6, 18, 9, 1, l, .5)
    R(s, 6, 1, 13, 6, "#d8cdb6"); R(s, 6, 1, 13, 1, "#fff4d8"); R(s, 17, 3, 7, 4, "#b03c34"); R(s, 34, 3, 10, 4, "#dfe6f2")          # wrapping paper that did not fit
    return s, 26


def busstop():
    s = blank(104, 88)
    R(s, 3, 5, 98, 6, "#25232f"); R(s, 3, 5, 98, 1, "#a59ca4"); R(s, 3, 11, 98, 1, "#0b0a14"); R(s, 28, 12, 48, 3, "#dff3ff"); R(s, 28, 14, 48, 1, "#8fb6cc")
    g = np.zeros((66, 90, 4), np.float32)
    yy, xx = np.mgrid[:66, :90]
    k = np.clip(1 - np.hypot((xx - 45) / 62, yy / 74), 0, 1)[..., None]
    g[..., :3] = hx("#1b2234") * (1 - k) + hx("#6f8a9c") * k
    g[..., 3] = 1
    paste(s, g, 7, 15, False)
    for x0 in (16, 24, 62):
        ln(s, x0, 78, x0 + 26, 18, "#9fbccc", .5)
    for x in (4, 36, 68, 97):
        grad(s, x, 11, 3, 77, "#6d6874", "#2a2833"); R(s, x, 11, 1, 77, "#a59ca4", .7)
    R(s, 42, 24, 21, 30, "#1a1824"); grad(s, 43, 25, 19, 28, "#e8dcc0", "#b89a70"); disc(s, 52, 35, 5, 6, "#8a6a58"); P(s, [(44, 52), (47, 43), (57, 43), (61, 52)], "#4a5a78"); R(s, 46, 27, 13, 2, "#b03c34")          # missing: somebody. The face is only a thumb of ink
    R(s, 16, 63, 74, 4, "#8a5f3c"); R(s, 16, 63, 74, 1, "#d6a76a"); R(s, 16, 69, 74, 3, "#6b4527"); R(s, 20, 72, 3, 15, "#2a2833"); R(s, 83, 72, 3, 15, "#2a2833")
    return s, 52


def newsbox():
    s = blank(26, 44)
    grad(s, 2, 2, 22, 27, "#c98a2c", "#7a4e18", side=(1.15, .75)); R(s, 2, 2, 22, 1, "#ffd27a"); R(s, 5, 6, 16, 13, "#141522"); R(s, 6, 7, 14, 11, "#e8dcc0"); R(s, 7, 8, 12, 2, "#2a2630"); R(s, 7, 12, 5, 5, "#8a8088"); R(s, 13, 12, 6, 1, "#6a6068"); R(s, 13, 14, 6, 1, "#6a6068"); R(s, 5, 22, 16, 2, "#5a3a14")
    for x in (4, 19):
        R(s, x, 29, 3, 15, "#2a2833")
    R(s, 3, 41, 20, 2, "#3a3642")
    return s, 13


def sedan():
    """Traffic on the far side: small, dark, on its way somewhere."""
    s = blank(74, 22)
    P(s, [(1, 11), (5, 8), (16, 7), (25, 1), (46, 1), (55, 7), (69, 9), (73, 13), (72, 18), (1, 18)], "#1b1d2c", edge="#565a74")
    P(s, [(20, 7), (27, 2), (35, 2), (35, 7)], "#0a0c16"); P(s, [(37, 7), (37, 2), (45, 2), (52, 7)], "#0a0c16"); ln(s, 24, 6, 28, 3, "#4a5474"); ln(s, 40, 6, 43, 3, "#4a5474")
    R(s, 1, 11, 71, 1, "#3a3d54"); R(s, 71, 11, 2, 3, "#fff0c0"); R(s, 0, 10, 2, 4, "#d8303a")
    for cx in (15, 58):
        disc(s, cx, 18, 5, 4, "#07070f"); disc(s, cx, 18, 2.4, 2, "#4a4c5e")
    return s, 37


def head():
    """The top of a camera pole: solar panel, battery box, the arm. The camera itself is rule_cams, hung on it by the theme."""
    s = blank(64, 46)
    P(s, [(4, 13), (46, 1), (52, 9), (9, 23)], "#16203c", edge="#9fb4d8");
    for k in range(1, 5):
        ln(s, 4 + 42 * k / 5, 13 - 12 * k / 5, 9 + 43 * k / 5, 23 - 14 * k / 5, "#3a5484")
    ln(s, 6, 18, 49, 5, "#3a5484"); ln(s, 9, 23, 52, 9, "#0a0c16"); ln(s, 9, 24, 52, 10, "#5a5a68")
    ln(s, 14, 15, 24, 11, "#cfe0ff"); ln(s, 15, 16, 22, 13, "#7f9ac8")
    grad(s, 28, 15, 4, 31, "#4a4756", "#1c1b26", side=(1.4, .6))
    grad(s, 32, 26, 9, 13, "#3a3745", "#1a1924", side=(1.2, .7)); R(s, 32, 26, 9, 1, "#8a8494"); R(s, 34, 29, 2, 1, "#5affa0")
    return s, 30


def pack(parts, width=520):
    pos, x, y, rowh, place = {}, 0, 0, 0, []
    for n, (im, ax) in sorted(parts.items(), key=lambda q: -q[1][0].shape[0]):
        h, w = im.shape[:2]
        if x + w > width:
            x, y, rowh = 0, y + rowh + 1, 0
        place.append((im, x, y)); pos[n] = [x, y, w, h, ax, h]
        x += w + 1; rowh = max(rowh, h)
    s = blank(width, y + rowh)
    for im, x, y in place:
        s[y:y + im.shape[0], x:x + im.shape[1]] = im
    return s, pos


def props():
    parts = {}
    for n, f in dict(lamp=lamp, signal=signal, wagon=wagon, stop=stop_sign, mail=mailbox, hydrant=hydrant, tree=tree, snowman=snowman, bins=bins, bus=busstop, news=newsbox, sedan=sedan, head=head).items():
        im, ax = f()
        im = rim(grain(im, .06, len(n)))
        parts[n] = (im, ax + 1)
    # road works from the ammunition plant, in this light
    m = json.loads((OUT / "props_plant.json").read_text(encoding="utf-8"))["parts"]
    src = art("props_plant")
    for n in ("barrier", "blink"):
        x, y, w, h, ax = m[n][:5]
        parts[n] = (src[y:y + h, x:x + w].copy(), ax)
    # his post: a piece to repeat, and its foot
    post = blank(6, 24); grad(post, 1, 0, 4, 24, "#33313f", "#33313f", side=(1.5, .55)); R(post, 0, 0, 1, 24, "#07070f"); R(post, 5, 0, 1, 24, "#07070f")
    foot = blank(16, 12); R(foot, 1, 6, 14, 6, "#2a2834"); R(foot, 1, 6, 14, 1, "#8a8494"); R(foot, 5, 0, 6, 7, "#33313f"); R(foot, 5, 0, 1, 7, "#6a6676"); R(foot, 3, 8, 2, 2, "#a59ca4"); R(foot, 11, 8, 2, 2, "#a59ca4")
    parts["post"] = (post, 3); parts["foot"] = (rim(foot), 9)
    s, pos = pack(parts)
    s = finish(s, 88, 0, .025, .5)
    save(s, "props_road", {"type": "parts", "parts": pos})


if __name__ == "__main__":
    for n in (sys.argv[1:] or ["far", "mid", "fg", "tiles", "props"]):
        globals()[n]()
        print(n)
