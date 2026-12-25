#!/usr/bin/env python3
"""scene_checkout, scene_poly, scene_tower: the second levels of the three lost tapes (episodes 007 to 009).
Each is a painted room with quiet areas the engine draws on; the areas are listed in the json beside the picture.
Run with names to rebuild only some of them: lost_a7.py checkout tower   (DS_LOOK=<folder> also writes them 3x enlarged)

Beside the rects the json says:
  checkout  period: the belt repeats every 15 px. quads.mouth: the opening of the bin, to clip what falls in.
            rects.tube: the lamp, to be drawn again over whatever passes under it.
  poly      period: the grid of the paper repeats every 40 px. pens: x of the pivots, then the rows of the four pens. The arms
            are NOT painted: draw them from the pivot to about x = tip, then copy hub (x, y from the pen's row, w, h) back over
            their ends. dials: middle and radius of the white faces; the needle turns 4 px below the middle.
  tower     panes: the glass as outlines, an outline inside another is a hole (for lights that move behind it).

Raw paintings (not in the repo, ElevenLabs flow 6itEwJpdR17ZXVRCvYaq, gpt-image-2.5-sunburst, medium, 2880x960, 60 credits each):
  duo_checkout_poly_a  session baTLDahPsFTflceVDSy6
  duo_tower_a          session uAaEmT60xgxcJf9m9142 (two arrangements of the cab: the left one is used, the right one is a spare)"""
import json
import os
import pathlib
import sys

import numpy as np

import scenes_lib as L
import pixelize as px

GEN = pathlib.Path(os.environ.get("DS_GEN_A7", "/home/claude/work/gen/a7"))
X, Y = L.grid()


# ---- helpers --------------------------------------------------------------------
def raw(name):
    return px.load(GEN / f"{name}.png")


def tab(*points):
    """Piecewise linear map from final px to painting px: (final, painting), ..."""
    a, b = np.array(points, np.float64).T
    return lambda t: np.interp(t, a, b)


def span(x, a, b, A, B):
    """The straight piece of a map that takes final a..b to painting A..B (A and B may change from row to row)."""
    return A + (x - a) / (b - a) * (B - A)


def box(x0, y0, x1, y1):
    """Mask of a rectangle, 1 inside."""
    return ((X >= x0) & (X < x1) & (Y >= y0) & (Y < y1)).astype(np.float32)


def over(a, b, m):
    """b over a with mask m."""
    m = m[..., None]
    return np.dstack([a[..., :3] * (1 - m) + b[..., :3] * m, np.ones(a.shape[:2], np.float32)]).astype(np.float32)


def rgb(h):
    return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], np.float32) / 255


def flat(c):
    return np.ones((L.H, L.W, 4), np.float32) * np.append(rgb(c), 1).astype(np.float32)


def bridge(im, x0, y0, x1, y1, m):
    """Paint something out of a painting: blend from the m rows above the box to the m rows below it."""
    a, b = im[y0 - m:y0, x0:x1].mean(0), im[y1:y1 + m, x0:x1].mean(0)
    t = np.linspace(0, 1, y1 - y0)[:, None, None]
    im[y0:y1, x0:x1] = a[None] * (1 - t) + b[None] * t


def accents(im, where, n, extra, dither, fixed=()):
    """One palette for the room and a few colours of their own for the small bright things inside the mask;
    fixed = colours that must be there however small the thing is (a beacon is two pixels wide)."""
    small = im.copy()
    small[..., 3] = where
    pal = [px.palette([im], n), px.palette([small], extra)]
    if fixed:
        pal.append(px.oklab(np.array([[rgb(c) for c in fixed]]))[0])
    return px.snap(im, np.concatenate(pal), dither)


def put(im, name, meta):
    L.save(im, name)
    (px.OUT / f"{name}.json").write_text(json.dumps(dict({"type": "scene"}, **meta), separators=(",", ":")), encoding="utf-8")
    if os.environ.get("DS_LOOK"):
        px.view(px.OUT / f"{name}.png", pathlib.Path(os.environ["DS_LOOK"]) / f"{name}.png")


# ---- 007: the checkout ------------------------------------------------------------
def checkout():
    src = raw("duo_checkout_poly_a")[:, :1427]
    # The painted belt narrows with distance. Here its sides stand upright on whole pixels, 214 px apart, and every
    # slat of it is 15 px deep, so the engine can roll it by copying it down.
    L0, L1 = (lambda y: 493 - 0.0745 * y), (lambda y: 525.5 - 0.0695 * y)
    R1, R0 = (lambda y: 1040 + 0.068 * y), (lambda y: 1071.5 + 0.0745 * y)
    top, slats = 33, [(55, 98), (98, 143), (143, 181), (181, 219), (219, 258), (258, 298), (298, 338), (422, 465), (465, 507), (507, 551), (551, 594), (594, 638)]
    pts = [(-0.01, 458), (18, 507.5), (18.01, 507.5), (top, 551)]                     # behind the lamp the belt comes out of the dark
    for k, (s, e) in enumerate(slats):
        pts += [(top + 0.51 + 15 * k, s + 0.5), (top + 0.5 + 15 * (k + 1), e + 0.5)]
    fy = tab(*pts, (217, 648), (226, 674), (320, 960))

    def middle(x, y):
        v = fy(y)
        a, b, c, d = L0(v), L1(v), R1(v), R0(v)
        return np.select([x < 130, x < 344], [span(x, 116, 130, a, b), span(x, 130, 344, b, c)], span(x, 344, 358, c, d)), v
    pic = L.remap(src, middle)

    # the bin and the freezer: one map for the whole left column, pressed together a little
    by = tab((0, 0), (52, 160), (226, 735), (320, 960))

    def left(x, y):
        v = by(y)
        return span(x, 0, 116, 34, L0(v) - 3), v

    def wall(x, y):                                       # what stands behind the lamp, without the lamp
        v = tab((0, 62), (52, 158))(y)
        return span(x, 0, 116, 34, L0(v) - 3), v
    lft, bare = L.remap(src, left), L.remap(src, wall)
    lft = over(lft, bare, (1 - L.ramp(Y, 44, 51)) * L.ramp(X, 33, 37))

    # right: the display, the bags and the cup each keep their own shape
    dy = tab((0, 57), (33, 100.5), (108, 318))

    def display(x, y):
        v = dy(y)
        return np.where(x < 372, span(x, 358, 372, R0(v) + 3, 1113), span(x, 372, 480, 1113, 1426)), v

    def bags(x, y):
        v = tab((108, 318), (192, 558), (216, 650))(y)
        return np.where(x < 371, span(x, 358, 371, R0(v) + 3, 1131), span(x, 371, 480, 1131, 1426)), v

    def cup(x, y):
        v = tab((216, 650), (320, 960))(y)
        return 1426 - (480 - x) * 2.98, v

    def counter(x, y):                                    # bare wet counter from the other side of the belt
        return 170 + (x - 358) * 2.98, tab((216, 742), (320, 952))(y)
    rgt = over(L.remap(src, display), L.remap(src, bags), (Y >= 108).astype(np.float32))
    fill, item = L.remap(src, counter), L.remap(src, cup)
    fill = L.mul(fill, item[222:316, 392:400, :3].mean() / fill[222:316, 386:398, :3].mean())
    low = over(fill, item, L.ramp(X, 388, 402))
    rgt = over(rgt, low, (Y >= 216).astype(np.float32))

    pic = over(over(pic, lft, (X < 116).astype(np.float32)), rgt, (X >= 358).astype(np.float32))
    # the lamp hangs below the clock on two cables, a paper's breadth of dark above it
    tube = L.remap(src, lambda x, y: (777.5 + (x - 240) * 2.9, 11 + (y - 19.5) * (43 / 14)))
    pic = L.mul(pic, 1 - 0.80 * (1 - L.ramp(Y, 6, 36)) * L.ramp(X, 26, 44))
    pic = over(pic, tube, box(70, 20, 411, 33))
    for x in (74, 405):
        pic[0:21, x, :3], pic[0:21, x + 1, :3] = rgb("#22282b"), rgb("#07090c")

    # the scanner's glass: only the red that comes up through it, so that a laser can be drawn on it; its frame loses
    # the painted sparks and gets an even red spill instead
    gx, gy, gw, gh = 170, 243, 132, 55
    ring = box(153, 229, 319, 314) * (1 - box(gx, gy, gx + gw, gy + gh))
    lum = (pic[..., :3] @ np.array([0.34, 0.5, 0.16], np.float32))[..., None]
    pic = over(pic, np.dstack([np.minimum(lum, 0.52) * rgb("#dfe8e4") * 1.12, np.ones_like(X)]), ring)
    red = (ring * np.clip(1.05 - np.hypot((X - 235.5) / 104, (Y - 298) / 70), 0, 1) ** 1.4)[..., None]
    pic[..., :3] = np.clip(pic[..., :3] * (1 + red * np.array([0.60, -0.14, -0.10])) + red * np.array([0.045, 0.004, 0.009]), 0, 1)
    u, v = (X - gx - gw / 2 + 0.5) / (gw / 2), (Y - gy) / gh
    glass = rgb("#0d0407") + np.clip(1.25 - np.hypot(u * 1.02, (v - 1.02) * 1.25), 0, 1)[..., None] ** 1.7 * (rgb("#8c1020") - rgb("#0d0407"))
    pic = over(pic, np.dstack([glass, np.ones_like(X)]) * 0.78 + pic * 0.22, box(gx, gy, gx + gw, gy + gh))

    pic = L.sharpen(pic, 0.45)
    pic = L.curve(pic, black=0.015, gamma=0.99, sat=1.08)
    pic = accents(pic, np.maximum(box(392, 262, 480, 320), box(0, 0, 60, 300)), 92, 40, 0.2)
    put(pic, "scene_checkout", {
        "rects": {"paper": [118, 84, 244, 146], "belt": [130, 33, 214, 180], "shredder": [36, 60, 66, 111], "file": [386, 110, 94, 80], "floor": [0, 228, 114, 92],
                  "scanner": [gx, gy, gw, gh], "display": [396, 53, 67, 18], "tube": [70, 20, 341, 13]},
        "quads": {"mouth": [[36, 60], [104, 60], [102, 171], [15, 171]]},          # the opening of the bin; what falls in is clipped to it
        "period": 15, "lamps": [[240, 27, "#d8ffe4"]]})


# ---- 008: the lie detector --------------------------------------------------------
CHART = (92, 138, 272, 84)                                # the paper
PENS = (391, 151, 170, 189, 208)                          # x of the pivots, and the four rows
DIALS = ((109, 256, 12), (158, 256, 12), (206, 256, 12), (254, 256, 12))


def poly():
    src = raw("duo_checkout_poly_a")[:, 1440:]
    # Painting rows to picture rows. The four pens end up exactly 19 px apart, the paper 84 px high.
    base = tab((128, 440), (138, 457), (151.5, 492.5), (170.5, 546.5), (189.5, 602.5), (208.5, 657.5), (222, 684), (228, 712), (283, 875), (287, 888), (320, 960))
    head = tab((0, 28), (8, 62), (18, 183), (34, 232), (116, 403), (128, 440))
    xl, xr = (lambda y: 71 - 0.17 * (y - 128)), (lambda y: 405 + 0.15 * (y - 128))      # the sides of the base in the picture
    sl, sr = (lambda v: 290 - 0.283 * (v - 440)), (lambda v: 1150 + 0.3235 * (v - 440))   # and in the painting

    def machine(x, y):                                    # the top plate: roller, paper, pens
        v = base(y)
        pl, pr, h = 383 - 0.105 * (v - 457), 970 + 0.05 * (v - 457), 1118 + 0.17 * (v - 492)
        a, b = xl(y), xr(y)
        c = [x < 92, x < 364, x < 370, x < 383, x < 399]
        return np.select(c, [span(x, a, 92, sl(v), pl), span(x, 92, 364, pl, pr), span(x, 364, 370, pr, pr + 20), span(x, 370, 383, pr + 20, h - 24), span(x, 383, 399, h - 24, h + 24)],
                         span(x, 399, b, h + 24, sr(v))), v

    def front(x, y):                                      # dials, table and what lies beside the machine: one wide map
        return tab((0, 14), (54, 213), (420, 1238), (480, 1426))(x), base(y)

    def lid(x, y):                                        # the housing of the screen; its side panels are left out
        return tab((74, 299), (81, 321), (81.01, 361), (88, 382), (392, 1062), (399, 1083), (399.01, 1123), (406, 1145))(x), head(y)

    def left(x, y):
        v = np.where(y < 128, head(y), base(y))
        a, b = np.where(y < 128, 74, xl(y)), np.where(y < 128, 299, sl(v))
        return 14 + x / a * (b - 14), v

    def right(x, y):
        v = np.where(y < 110, 301.3 - (110 - y) * 2.97, tab((110, 301.3), (146, 479.7), (151.5, 492.5), (170.5, 546.5), (189.5, 602.5), (208.5, 657.5), (222, 684), (228, 712))(y))
        far = 1426 - (480 - x) * 2.97
        k = np.where(x < 432, span(x, xr(y), 432, sr(v), 1283.4), far)
        return np.where(y < 128, far, k), v
    # the painted pen arms go: the engine draws them, because they have to move
    for y in (492, 546, 602, 657):
        bridge(src, 968, y - 13, 1088, y + 20, 4)
    pic = L.remap(src, front)
    top = over(L.remap(src, left), L.remap(src, right), (X >= 240).astype(np.float32))
    pic = over(pic, top, (Y < 228).astype(np.float32))
    pic = over(pic, L.remap(src, lambda x, y: (720 + (x - 240) * 2.97, head(y))), ((Y < 18) & (X < 372)).astype(np.float32))
    edge = ((X + 0.5 >= xl(Y + 0.5)) & (X + 0.5 < xr(Y + 0.5)) & (Y >= 128) & (Y < 228)).astype(np.float32)
    pic = over(pic, L.remap(src, machine), edge)
    pic = over(pic, L.remap(src, lid), box(74, 18, 406, 128))
    pic = L.sharpen(pic, 0.45)

    # one hard cone of light, with the machine standing in it: its edge shows beside the housing, its pool on the table
    behind = 1 - np.maximum(box(74, 18, 406, 128), (edge > 0) | (box(54, 228, 420, 287) > 0))
    u = np.abs(X - 239.5) / (34 + 1.42 * Y)
    pic = L.add_light(pic, 0.011 * (0.24 + 0.76 * np.clip(1 - u, 0, 1)) * (u < 1) * L.ramp(Y, 4, 40) * (Y < 143) * behind, "#ffdca0")
    d = np.hypot((X - 239.5) / 250, (Y - 214) / 96)
    table = (Y >= 143) * behind
    pic = L.mul(pic, 1 - table * np.where(d < 1, 0.10 + 0.14 * d, 0.46))
    pic = L.mul(pic, 1 - 0.34 * L.ramp(Y, 296, 318) * np.clip(np.abs(X - 240) / 200, 0.25, 1))

    # glass and paper are drawn: flat, on whole pixels, and the grid repeats every 40 px so that the paper can run
    pic = over(pic, flat("#070b0e"), box(88, 34, 392, 116))
    pic[34, 88:392, :3], pic[34:116, 88, :3] = rgb("#020304"), rgb("#030506")
    cx, cy, cw, ch = CHART
    sheet = np.ones((ch, cw, 3), np.float32) * rgb("#b9ad90")
    for x in range(4, cw, 8):
        sheet[:, x] = rgb("#8f866f") if x % 40 == 20 else rgb("#a99e83")
    for y in (0, 7, 19, 26, 38, 45, 57, 64, 76, 83):
        sheet[y] = np.minimum(sheet[y], rgb("#ae9d81"))
    for y in PENS[1:]:
        sheet[y - cy] = np.minimum(sheet[y - cy] * 0.96, rgb("#a87362"))
    pic[cy:cy + ch, cx:cx + cw, :3] = sheet
    for y, k in ((222, 1.05), (223, 0.86), (224, 0.60), (225, 0.36)):                # where it bends over the front roller
        pic[y, cx:cx + cw, :3] = np.clip(rgb("#b9ad90") * k, 0, 1)
    pic[cy - 1, cx:cx + cw, :3] = rgb("#2a2820")

    # four dials: a plain face, a few ticks, a red end, one needle at rest
    for q in DIALS:
        dial(pic, *q)
    # the lamp on the thing they are questioning is all but out
    m = np.clip(1 - np.hypot(X - 442, (Y - 45) * 0.9) / 13, 0, 1)[..., None]
    pic[..., :3] *= 1 - 0.52 * np.minimum(m * 2.2, 1)
    pic = L.curve(pic, black=0.012, gamma=1.0, sat=1.12)
    keep = np.maximum(box(cx, cy, cx + cw, cy + ch), box(434, 36, 452, 60))
    pic = accents(pic, keep, 92, 14, 0.18)
    put(pic, "scene_poly", {
        "rects": {"screen": [88, 34, 304, 82], "chart": list(CHART), "pens": list(PENS), "grille": [412, 58, 48, 48], "lamp": [438, 40, 9, 9]},
        "dials": [list(q) for q in DIALS], "period": 40, "tip": 340, "hub": [384, -9, 16, 18], "lamps": [[240, 2, "#ffe2a4"]]})


def dial(pic, cx, cy, r):
    """Face of a gauge, drawn on whole pixels: a few ticks, a red end, the needle at rest. r = radius of the white part."""
    d = np.hypot(X - cx, Y - cy)
    light = np.clip(1.02 - 0.018 * (Y - cy + r), 0, 1.05)[..., None]
    disc = d <= r + 0.25
    face = np.where(disc[..., None], rgb("#b4ab92") * light, pic[..., :3])
    pic[..., :3] = np.where((disc & (Y > cy + r * 0.45))[..., None], rgb("#6f6a5c"), face)
    for k in range(9):
        a = np.radians(-150 + 15 * k)
        for q in ((r - 1,) if k % 4 else (r - 1, r - 2)):
            x, y = int(round(cx + np.cos(a) * q)), int(round(cy + np.sin(a) * q))
            pic[y, x, :3] = rgb("#9c2430") if k > 6 else rgb("#2a261f")
    a = np.radians(-128)
    for q in np.arange(0, r - 2.4, 0.5):
        pic[int(round(cy + 4 + np.sin(a) * q)), int(round(cx + np.cos(a) * q)), :3] = rgb("#17130f")
    pic[cy + 3:cy + 6, cx - 1:cx + 2, :3] = rgb("#17130f")
    pic[cy + 3, cx, :3] = rgb("#8f8a7c")


# ---- 009: the control tower --------------------------------------------------------
SCOPE, PANEL, BAND = (11, 53, 112, 112), (142, 24, 208, 109), (64, 195, 352, 24)


def tower():
    src = raw("duo_tower_a")[:, :1430]
    src[362:383, 1362:1392, :3] = src[362:383, 1392:1395, :3].mean((0, 1)) * 0.5 + src[355:361, 1376:1386, :3].mean((0, 1)) * 0.5      # no marks on the tail
    Z = 2.975                                             # one plain zoom for the room; scope, display and band are set into it a little larger
    pic = L.remap(src, lambda x, y: (x * Z, y * Z))
    pic = lights(pic, src, Z, box(0, 7, 480, 176))

    # the radar scope with its housing, grown from its lower right corner
    k = 0.39

    def grown(x, y):
        return 385.5 - (129.5 - x) / k, 523.5 - (176 - y) / k
    m = L.poly([(56, 217), (74, 193), (374, 193), (385, 205), (386, 518), (379, 526), (64, 526), (56, 518)], 1430, 960)
    shape = L.remap(np.repeat(m[..., None], 4, 2), grown)[..., 0]
    pic = over(pic, L.remap(src, grown), (shape > 0.5).astype(np.float32))

    # the display: the frame keeps its width, the glass grows to 208 x 109
    x, y, w, h = PANEL
    fx, fy = tab((x - 6, 408), (x, 427), (x + w, 1034), (x + w + 6, 1051)), tab((y - 6, 91), (y, 107), (y + h, 362), (y + h + 6, 380))
    pic = over(pic, L.remap(src, lambda a, b: (fx(a), fy(b))), box(x - 6, y - 6, x + w + 6, y + h + 6))
    # the tuning band
    x, y, w, h = BAND
    gx, gy = tab((x - 7, 171), (x, 190), (x + w, 1233), (x + w + 7, 1252)), tab((y - 5, 573), (y, 588), (y + h, 648), (y + h + 5, 663))
    pic = over(pic, L.remap(src, lambda a, b: (gx(a), gy(b))), box(x - 7, y - 5, x + w + 7, y + h + 5))
    pic = L.sharpen(pic, 0.5)

    # what the engine draws on is flat and lies on whole pixels
    x, y, w, h = SCOPE
    d = np.hypot(X - x - w / 2 + 0.5, Y - y - h / 2 + 0.5)
    pic = over(pic, flat("#02060a"), (d < w / 2 + 1.6).astype(np.float32))
    pic = over(pic, flat("#05180f"), (d < w / 2).astype(np.float32))
    x, y, w, h = PANEL
    pic = over(pic, flat("#090e16"), box(x, y, x + w, y + h))
    pic[y, x:x + w, :3], pic[y:y + h, x, :3] = rgb("#03050a"), rgb("#04070c")
    x, y, w, h = BAND
    glow = np.clip(1 - np.abs((Y - y - 10.5) / 15) ** 2.2, 0, 1) * (0.80 + 0.20 * np.clip(1.25 - np.abs(X - x - w / 2 + 0.5) / 150, 0, 1))
    amber = rgb("#3a200c") + glow[..., None] * (rgb("#cf8a30") - rgb("#3a200c"))
    pic = over(pic, np.dstack([amber, np.ones_like(X)]), box(x, y, x + w, y + h))
    pic[y, x:x + w, :3], pic[y + h - 1, x:x + w, :3] = rgb("#241306"), rgb("#1c0f06")
    for q in range(x + 7, x + w - 4, 13):                 # tick marks, 27 to the band, every fourth one longer
        n = 6 if (q - x - 7) % 52 == 0 else 3
        pic[y + h - 2 - n:y + h - 1, q, :3] = rgb("#1c0f06")

    pic = L.curve(pic, black=0.004, gamma=0.985, sat=1.08)
    pic = accents(pic, box(352, 60, 480, 160), 100, 14, 0.2, ("#ff3a3a", "#8c1f2a", "#2f74ff", "#7db4ff", "#59d07a", "#ffd58a"))
    put(pic, "scene_tower", {
        "rects": {"scope": list(SCOPE), "panel": list(PANEL), "band": list(BAND), "knob": [218, 230, 50, 50], "port": [358, 8, 122, 168],
                  "panes": [[[0, 8], [18, 8], [28, 46], [0, 46]], [[37, 8], [441, 8], [403, 175], [130, 175], [130, 46], [46, 46]],
                            [[462, 8], [480, 8], [480, 178], [420, 178]], [[136, 18], [356, 18], [356, 139], [136, 139]]]}})


def lights(pic, src, z, where):
    """Lamps far below are one or two painted dots wide. Averaging would drown them, so the brightest dot of each
    pixel's patch is mixed back in where it stands out."""
    n = 5
    xs = np.clip(((np.arange(480 * n) + 0.5) / n * z), 0, src.shape[1] - 1).astype(int)
    ys = np.clip(((np.arange(320 * n) + 0.5) / n * z), 0, src.shape[0] - 1).astype(int)
    big = src[ys][:, xs, :3].reshape(320, n, 480, n, 3).transpose(0, 2, 1, 3, 4).reshape(320, 480, n * n, 3)
    lum = big @ np.array([0.33, 0.45, 0.33], np.float32)
    top = np.take_along_axis(big, lum.argmax(2)[..., None, None], 2)[:, :, 0]
    k = np.clip((lum.max(2) - lum.mean(2) - 0.09) / 0.12, 0, 1) * where * 0.7
    return over(pic, np.dstack([top, np.ones(k.shape, np.float32)]), k)


if __name__ == "__main__":
    for name in sys.argv[1:] or ["checkout", "poly", "tower"]:
        globals()[name]()
