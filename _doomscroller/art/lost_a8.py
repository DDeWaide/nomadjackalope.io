#!/usr/bin/env python3
"""Covers of the three lost tapes: ep7_art, ep8_art, ep9_art (480x320) and ep7_card, ep8_card, ep9_card (104x72, like
the other six: the wall skips a card that is smaller than its picture window, which is 68 px wide with nine stories up).

  007 DEFROST                 every freezer in the aisle burns, one chest freezer far back is shut and stays cold
  008 TAPE OVER THE TAPE      a camera lens under two strips of tape, and in the last sliver of glass the man who did it
  009 DOOMSDAY, AS SCHEDULED  he stands alone at the window of a dead airport, his shadow is a crowd

Run with names to rebuild only some of them: lost_a8.py ep7 ep9

Raw paintings (not in the repo, ElevenLabs flow 6itEwJpdR17ZXVRCvYaq, gpt-image-2.5-sunburst, quality medium):
  lost_trio_a     session nIv77iZIo3mw8pTSCYDq, node sXhTGGvcGcK94EArn7fW, 3840x1280, 79 credits: all three side by side
  lost_airport_b  session ykfL5Q0jJtxwUYHOyWC6, node qVr1N7f93B3wvGZYwzNl, 2880x960, 60 credits: 009 again from two camera
                  heights, because the first one had scrambled shadows. The left half is used.

What the painter got wrong is mended on the painting, before it is shrunk, so that cover and card both have it:
  007  the far freezer stood open: its lid is laid down, the light now leaks out of the crack. (The peas are drawn on the
       finished cover, pixel by pixel.)
  008  the hand had five fingers and a thumb: three new ones grow where four were. Hat and hair are his own.
  009  his own hat, shoulders for the shadows, and the tail that grew out of the first plane's nose is now a control tower.
Positions are given in px of their own panel. The foil hat is always the one from the basement painting."""
import os
import pathlib
import sys

import numpy as np
from scipy import ndimage as nd

import scenes_lib as L

px = L.px
GEN = pathlib.Path(os.environ.get("DS_GEN_A8", "/home/claude/work/gen/a8"))
PANELS = {"ep7": ("lost_trio_a", 0, 1271), "ep8": ("lost_trio_a", 1302, 2541), "ep9": ("lost_airport_b", 0, 1430)}

# view: left, top and width of the 3:2 cut for the cover. grade: black, white, gamma, saturation. n: colours for the whole
# picture and for the subject alone (inside `eye`: middle and radii in cover px), so that it is not starved by the room.
# card: middle and width of the card's cut, in painting px, and its own grade. On the wall a strip of tape hides the top 15 of
# the 72 rows and water has washed out the right half: the subject sits low, and light and dark are far apart.
COVERS = {
    "ep7": dict(view=(0, 190, 1271), grade=(0.020, 1.00, 1.02, 1.08), n=(92, 32), eye=(244, 178, 46, 62), card=(646, 612, 860), cgrade=(0.03, 0.93, 0.94, 1.20)),
    "ep8": dict(view=(0, 118, 1239), grade=(0.022, 0.90, 0.92, 1.10), n=(92, 32), eye=(232, 92, 52, 56), card=(606, 504, 1350), cgrade=(0.03, 0.73, 0.87, 1.28)),
    "ep9": dict(view=(0, 0, 1430), grade=(0.045, 0.90, 1.00, 1.22), n=(100, 24), eye=(237, 140, 24, 62), card=(708, 458, 1090), cgrade=(0.07, 0.78, 0.86, 1.30)),
}


# ---- hand tools ------------------------------------------------------------------
def over(im, col, a):
    return im * (1 - a[..., None]) + col * a[..., None]


def shape(im, pts):
    return L.poly(pts, im.shape[1], im.shape[0])


def tone(im, pts, at):
    """Fill a shape with the colour the picture has at `at`."""
    x, y = at
    im[:] = over(im, im[y - 3:y + 4, x - 3:x + 4].mean((0, 1)), shape(im, pts))


def clone(im, pts, dx, dy):
    """Cover a stray mark with the clean paint dx, dy away."""
    a = shape(im, pts)
    ys, xs = np.nonzero(a)
    src = im[np.clip(ys + dy, 0, im.shape[0] - 1), np.clip(xs + dx, 0, im.shape[1] - 1)].copy()
    im[ys, xs] = im[ys, xs] * (1 - a[ys, xs, None]) + src * a[ys, xs, None]


def ramp3(f, xs, cols):
    return np.stack([np.interp(f, xs, [c[i] for c in cols]) for i in range(3)], -1).astype(np.float32)


def put(pic, about, to, k, deg, size, flip=False, ss=3):
    """Pick a picture (h x w x c) up at `about`, turn it, scale it by k and set it down at `to` in an empty field of `size`."""
    h, w = pic.shape[:2]
    W, H = size
    r = int(np.hypot(w, h) * k) + 4
    x0, y0, x1, y1 = max(0, int(to[0]) - r), max(0, int(to[1]) - r), min(W, int(to[0]) + r), min(H, int(to[1]) + r)
    out = np.zeros((H, W, pic.shape[2]), np.float32)
    ca, sa = np.cos(np.radians(deg)), np.sin(np.radians(deg))
    for i in range(ss):
        for j in range(ss):
            x, y = np.meshgrid(np.arange(x0, x1) + (i + 0.5) / ss - to[0], np.arange(y0, y1) + (j + 0.5) / ss - to[1])
            u, v = (x * ca + y * sa) / k, (y * ca - x * sa) / k
            u, v = np.floor((-u if flip else u) + about[0]).astype(int), np.floor(v + about[1]).astype(int)
            ok = (u >= 0) & (u < w) & (v >= 0) & (v < h)
            out[y0:y1, x0:x1] += pic[np.clip(v, 0, h - 1), np.clip(u, 0, w - 1)] * ok[..., None] / ss ** 2
    return out


def foil_hat(im, to, k, deg, metal):
    """His hat from the basement painting, tip to the right, in new light. Returns colour and mask in the size of im."""
    src, _ = L.halves(L.raw("duo_basement_a"))
    x0, y0 = 490, 360
    lum = np.clip((src[y0:y0 + 220, x0:x0 + 260, :3] @ np.array([0.40, 0.40, 0.20], np.float32) - 0.05) / 0.80, 0, 1)
    m = L.poly([(x - x0, y - y0) for x, y in L.HAT], 260, 220)
    p = put(np.dstack([lum * m, m]), (130, 110), to, k, deg, (im.shape[1], im.shape[0]), flip=True)
    return ramp3(p[..., 0] / np.maximum(p[..., 1], 1e-3), [0, 0.22, 0.5, 0.78, 1], metal), p[..., 1]


# ---- 007 -------------------------------------------------------------------------
def defrost(im):
    im[120:240, 430:490] = 0                                                       # stray specks in the black above the aisle
    painted = im.copy()
    # behind the raised lid: the rows just above it, mirrored and stretched, so that the walls keep their line
    x0, x1, y0, y1 = 546, 750, 556, 604
    w = x1 - x0
    side = np.clip(np.minimum(np.arange(w) / 10, (w - 1 - np.arange(w)) / 10), 0, 1)[:, None]
    for y in range(y0, y1):
        row = painted[y0 - 1 - int((y - y0) * 0.62), x0:x1]
        im[y, x0:x1] = im[y, x0:x1] * (1 - side) + row * side
    gy, gx = np.mgrid[0:im.shape[0], 0:im.shape[1]].astype(np.float32)
    cold = 0.16 * np.exp(-(((gx - 647) / 80) ** 2 + ((gy - 600) / 34) ** 2)) * (gy < 604)
    im[:] = L.add_light(np.dstack([im, np.ones(im.shape[:2])]), cold, "#5fd8f0")[..., :3]
    # the lid, laid down: its own frosted edge (painted at 567) and a strip of enamel from the front of the box
    top, crack, xl, xr = 584, 605, 568, 727
    front = painted[648:660, xl + 4:xr - 4]
    front = np.concatenate([front[:, :4], front, front[:, -4:]], 1)
    for i in range(crack - top):
        k = max(0, i - 10) / (crack - top - 11)
        row = painted[567 + i, xl:xr].copy() if i < 10 else front[i - 10] * (1 - 0.10 * k) + np.array([0.02, 0.20, 0.24]) * k ** 1.5
        cut = [7, 4, 2, 1][i] if i < 4 else 0
        if i >= 3:
            row[:2] = [0.40, 0.86, 0.90]
            row[-2:] = [0.52, 0.80, 0.80] if i < 8 else [0.92, 0.56, 0.24]
        im[top + i, xl + cut:xr - cut] = row[cut:xr - xl - cut]
    im[top + 10, xl + 3:xr - 3] *= 0.55                                            # the shadow under the frosted edge
    for x, n, b in ((584, 7, .8), (585, 5, .6), (601, 9, .9), (602, 6, .7), (622, 5, .7), (640, 10, 1.), (641, 8, .8), (663, 6, .7), (676, 9, .9), (677, 5, .6), (694, 7, .7), (709, 5, .5)):
        for j in range(n):                                                         # icicles
            im[top + 9 + j, x] = np.maximum(im[top + 9 + j, x], np.array([0.46, 0.90, 0.95]) * b * (1 - 0.35 * j / n))
    for y, g in ((604, 0.55), (605, 1.0), (606, 1.0), (607, 0.8)):                 # the crack: one hard line of light
        k = (1 - 0.35 * np.linspace(-1, 1, xr - xl - 6) ** 2)[:, None] * g
        im[y, xl + 3:xr - 3] = im[y, xl + 3:xr - 3] * (1 - k) + np.array([0.80, 1.0, 1.0]) * k


# ---- 008 -------------------------------------------------------------------------
def zoomed(*pts):
    return [(515 + x / 8, 250 + y / 8) for x, y in pts]                            # measured on an 8x enlargement of the hand


PALM = zoomed((65, 400), (75, 375), (100, 360), (135, 363), (165, 383), (188, 415), (208, 455), (232, 490), (258, 530), (280, 556), (302, 572), (330, 574), (352, 566), (400, 560), (450, 556),
              (500, 552), (560, 552), (610, 556), (660, 556), (710, 548), (760, 548), (796, 560), (800, 590), (782, 630), (768, 680), (766, 740), (776, 796), (800, 836), (838, 860), (880, 838),
              (930, 800), (985, 760), (1030, 736), (1066, 742), (1086, 775), (1078, 808), (1040, 848), (980, 893), (900, 940), (840, 985), (760, 1040), (600, 1075), (430, 1120), (200, 1120),
              (205, 800), (222, 690), (215, 640), (160, 560), (110, 500), (66, 440))
FINGER = zoomed((456, 566), (456, 330), (464, 205), (478, 166), (512, 134), (536, 146), (546, 200), (554, 330), (563, 430), (567, 566))      # the one good finger, grown three times
GROWN = [((562.0, 322.0), -10, 0.92), ((579.5, 321.5), -1.5, 1.06), ((597.5, 321.0), 8.5, 0.98)]
HAIR = [(562, 290), (640, 290), (641, 304), (637, 312), (638, 322), (633, 331), (635, 341), (629, 347), (630, 356), (622, 363), (560, 363)]


def tape(im):
    H, W = im.shape[:2]
    rng = np.random.default_rng(4)
    painted = im.copy()
    palm, finger = shape(im, PALM), shape(im, FINGER)
    # the corridor behind him: every row taken from the bare wall on his left and right
    x0, x1, y0, y1 = 549, 646, 172, 364
    left, right = painted[y0:y1, 541:548].mean(1), painted[y0:y1, 646:656].mean(1)
    left[288 - y0:] = right[288 - y0:]                                             # his little finger is in the way there
    t = np.linspace(0, 1, x1 - x0)[None, :, None]
    wall = (left[:, None] * (1 - t) + right[:, None] * t) * (1 + 0.05 * nd.gaussian_filter(rng.standard_normal((y1 - y0, x1 - x0)), 0.8)[..., None])
    edge = np.clip(np.minimum(np.arange(x1 - x0) / 4, (x1 - x0 - 1 - np.arange(x1 - x0)) / 4), 0, 1)[None] * (np.arange(y0, y1) < 344)[:, None]
    im[y0:y1, x0:x1] = over(im[y0:y1, x0:x1], wall, edge * (1 - palm[y0:y1, x0:x1]))
    gy, gx = np.mgrid[0:H, 0:W].astype(np.float32)                                 # the lamp on the ceiling, whole again
    im[:] = L.add_light(np.dstack([im, np.ones((H, W))]), 0.28 * np.exp(-(((gx - 609) / 44) ** 2 + ((gy - 205) / 9) ** 2)), "#8a5cff")[..., :3]
    im[203:207, 582:636] = [0.90, 0.80, 0.98]
    im[202, 584:634] = im[207, 584:634] = [0.55, 0.42, 0.74]
    # a head in the shadow of the hat, violet along its edge; one ear
    hair = shape(im, HAIR)
    n = nd.gaussian_filter(rng.standard_normal((H, W)), (3.0, 0.7))
    col = np.array([0.075, 0.045, 0.080], np.float32) * (1 + 0.5 * np.clip(n / n.std(), -1, 2))[..., None]
    col = col + (np.clip(hair - nd.shift(hair, (0, -3), order=1), 0, 1) * (hair > 0.3))[..., None] * np.array([0.30, 0.17, 0.42])
    im[:] = over(im, col, hair * (1 - palm))
    im[:] = over(im, np.array([0.36, 0.16, 0.19]), shape(im, [(619, 310), (625, 308), (628, 314), (626, 325), (621, 331), (618, 326)]) * (1 - palm))
    im[:] = over(im, np.array([0.20, 0.08, 0.11]), shape(im, [(621, 314), (624, 313), (624, 323), (621, 325)]) * (1 - palm))
    # hat
    metal, m = foil_hat(im, (603, 262), 0.43, 7, [(0.05, 0.03, 0.09), (0.24, 0.20, 0.34), (0.52, 0.48, 0.64), (0.82, 0.79, 0.92), (1, 1, 1)])
    metal = metal * np.clip(1.0 - (gx - 612) / 190, 0.72, 1.0)[..., None]
    metal = metal + (np.clip(m - nd.shift(m, (0, -2.2), order=1), 0, 1) * m)[..., None] * np.array([0.42, 0.10, 0.10])       # the red lamp grazes it
    im[:] = over(im, np.clip(metal, 0, 1), m * (1 - palm))
    # fingers
    pic = np.dstack([painted * finger[..., None], finger])[240:330, 560:600]
    for to, deg, k in GROWN:
        p = put(pic, (578.9 - 560, 320.2 - 240), to, k, deg, (W, H))
        im[:] = over(im, p[..., :3] / np.maximum(p[..., 3:], 1e-3), p[..., 3] * (1 - palm))


# ---- 009 -------------------------------------------------------------------------
SHOULDERS = [                                                                      # arms that hung loose: shape to close, where to take the tone
    ([(45, 753), (62, 747), (118, 747), (118, 751), (104, 757), (80, 761), (52, 763)], (100, 735)),
    ([(262, 821), (293, 799), (302, 803), (298, 818), (284, 822)], (280, 800)), ([(170, 791), (203, 771), (208, 778), (186, 788)], (200, 790)),
    ([(494, 864), (518, 834), (532, 836), (548, 848), (534, 855), (512, 862)], (500, 840)), ([(384, 829), (402, 826), (408, 864), (393, 849)], (405, 845)),
    ([(638, 848), (652, 848), (653, 869), (643, 860)], (650, 840)), ([(758, 843), (797, 844), (788, 853), (776, 864), (763, 871)], (755, 850)),
    ([(870, 840), (898, 832), (925, 855), (944, 862), (918, 862), (892, 853)], (905, 830)), ([(1010, 822), (1042, 818), (1041, 833), (1033, 843), (1016, 857)], (1005, 840)),
    ([(1116, 812), (1122, 799), (1160, 819), (1204, 823), (1160, 825), (1132, 820)], (1130, 795)), ([(1232, 784), (1262, 782), (1263, 799), (1254, 808)], (1225, 795)),
    ([(1212, 820), (1252, 820), (1252, 844), (1226, 840)], (1200, 810)), ([(1322, 709), (1356, 712), (1358, 720), (1338, 717)], (1330, 725))]
MARKS = [                                                                          # curls of the painted hats and other squiggles on the floor: shape, where clean floor is
    ([(0, 778), (24, 778), (24, 789), (0, 789)], 30, 4), ([(82, 863), (103, 864), (103, 874), (82, 874)], -30, 12),
    ([(109, 879), (121, 872), (150, 862), (172, 856), (182, 859), (178, 874), (168, 886), (150, 892), (134, 889), (116, 881)], -92, 10),
    ([(365, 848), (374, 833), (383, 827), (386, 842), (385, 854), (368, 854)], -24, 4), ([(400, 930), (428, 930), (428, 941), (400, 941)], 40, 0),
    ([(618, 874), (622, 853), (631, 853), (643, 862), (643, 868), (633, 874)], -24, 0), ([(776, 866), (789, 853), (799, 847), (803, 852), (792, 868)], 26, 0),
    ([(1036, 835), (1046, 831), (1053, 846), (1041, 851), (1034, 844)], 26, 2), ([(1003, 926), (1028, 926), (1028, 940), (1003, 940)], -50, 4),
    ([(1262, 888), (1267, 873), (1294, 873), (1301, 880), (1322, 882), (1314, 888)], 0, 14), ([(1235, 858), (1243, 861), (1249, 861), (1249, 873), (1235, 873)], -24, 0),
    ([(1303, 746), (1332, 746), (1332, 754), (1303, 754)], 0, 12), ([(1395, 771), (1418, 771), (1418, 780), (1395, 780)], 0, 12)]
TOWER = [([(155, 262), (170, 262), (173, 336), (152, 336)], 1.06), ([(146, 262), (179, 262), (174, 270), (151, 270)], 0.84), ([(139, 243), (186, 243), (180, 262), (145, 262)], 0.74),
         ([(136, 238), (189, 238), (189, 243), (136, 243)], 0.66), ([(153, 232), (171, 232), (173, 238), (151, 238)], 0.78), ([(161, 224), (163, 224), (163, 233), (161, 233)], 0.70)]


def fog(im):
    """The tail over the first plane's nose goes, and a control tower stands under its red light instead."""
    x0, x1, y0, y1 = 118, 330, 230, 338
    a = shape(im, [(150, 236), (186, 231), (222, 268), (300, 262), (312, 328), (243, 328), (243, 336), (164, 337)])[y0:y1, x0:x1]
    a = np.clip(nd.gaussian_filter(a, 2.2) * 1.35, 0, 1)
    a[329 - y0:, 243 - x0:] = 0                                                    # the bright line along the plane's back stays
    left, right = (nd.gaussian_filter1d(im[y0:y1, u:v].mean(1), 9, axis=0) for u, v in ((126, 142), (334, 366)))
    mix = np.clip((np.arange(x0, x1) - 140) / 190, 0, 1)[None, :, None] ** 0.8
    grain = im[y0 - 126:y1 - 126, x0:x1]                                           # the painter's own grain, from the empty sky above
    im[y0:y1, x0:x1] = over(im[y0:y1, x0:x1], np.clip(left[:, None] * (1 - mix) + right[:, None] * mix + (grain - nd.gaussian_filter(grain, (6, 6, 0))) * 0.8, 0, 1), a)
    fade = np.linspace(0.25, 1, 67)[None, :, None]
    im[329:333, 176:243] = im[329:333, 176:243] * (1 - fade) + im[329:333, 246:313] * fade                                      # and runs on towards the nose
    im[218:238, 164:192] = im[218:238, 132:160][:, ::-1]                           # the last of the tail beside the red light: its clean left side, mirrored
    for pts, k in TOWER:
        im[:] = over(im, np.array([0.122, 0.155, 0.208]) * k, shape(im, pts) * 0.95)
    for x in range(142, 184, 7):                                                   # cold panes, one of them lit
        im[246:259, x:x + 5] = im[246:259, x:x + 5] * 0.25 + np.array([0.17, 0.22, 0.30]) * 0.75
    im[247:259, 163:168] = [1.0, 0.68, 0.26]
    im[270:336, 152:156] = im[270:336, 152:156] * 0.55 + np.array([0.34, 0.24, 0.14]) * 0.45
    # speckles in the haze over the far planes; beacons and window bars stay
    b = (slice(236, 300), slice(1092, 1428))
    keep = im[b].copy()
    bar = np.zeros(keep.shape[:2])
    bar[:, 80:104] = 1
    lamp = nd.gaussian_filter((keep.max(-1) > 0.75).astype(np.float32), 4) * 30
    im[b] = over(keep, nd.median_filter(keep, size=(15, 15, 1)), np.clip(1 - lamp - bar, 0, 1) * np.clip((300 - np.arange(236, 300)) / 18, 0, 1)[:, None])


def doomsday(im):
    H, W = im.shape[:2]
    fog(im)
    for pts, dx, dy in MARKS:
        clone(im, pts, dx, dy)
    for pts, at in SHOULDERS:
        tone(im, pts, at)
    t = np.linspace(0, 1, 742 - 674)[None, :, None]                                # the painted wizard's hat goes back to fog
    im[248:306, 674:742] = im[248:306, 668:674].mean(1)[:, None] * (1 - t) + im[248:306, 742:750].mean(1)[:, None] * t
    im[295:307, 685:725] = im[307:319, 685:725][::-1]                              # his hair reaches up under the brim
    metal, m = foil_hat(im, (705, 281), 0.268, -2.5, [(0.045, 0.055, 0.09), (0.17, 0.20, 0.28), (0.37, 0.41, 0.50), (0.64, 0.67, 0.74), (0.93, 0.94, 0.96)])
    inner = np.minimum(np.minimum(nd.shift(m, (0, 2.2), order=1), nd.shift(m, (0, -2.2), order=1)), nd.shift(m, (2.2, 0), order=1))
    rim = np.clip((m - inner) * 1.2, 0, 1) * np.clip((301 - np.arange(H)) / 3, 0, 1)[:, None]                                   # the lamps are outside: amber left, right and on top
    im[:] = over(im, over(metal, np.array([1.0, 0.74, 0.32]), rim), m)


# ---- only on the cards: small pictures need simpler light ---------------------------------
HIM = [(664, 465), (652, 440), (658, 350), (684, 336), (684, 300), (678, 300), (700, 250), (716, 250), (736, 300), (728, 336), (752, 352), (760, 440), (768, 480), (770, 548), (736, 548), (735, 595), (675, 595), (672, 480)]


STRIPS = [[(135, 250), (1190, 848), (1085, 1046), (35, 488)], [(24, 746), (1070, 318), (1136, 540), (126, 946)]]


def card_light(ep, raw):
    gy, gx = np.mgrid[0:raw.shape[0], 0:raw.shape[1]].astype(np.float32)
    if ep == "ep7":                                                                # the shut freezer glows as one block, not as two lines
        box = ((gx > 571) & (gx < 723) & (gy > 610) & (gy < 706)).astype(np.float32)
        raw = L.add_light(raw, 0.20 * box, "#5fe3ff")
        raw = L.add_light(raw, 0.06 * np.exp(-(((gx - 647) / 120) ** 2 + ((gy - 650) / 90) ** 2)) * (1 - box), "#5fe3ff")
    if ep == "ep8":                                                                # a dark lens, a bright cross of tape, the red lamp
        cross = np.maximum(shape(raw, STRIPS[0]), shape(raw, STRIPS[1]))
        lamp = np.exp(-(((gx - 1140) / 90) ** 2 + ((gy - 265) / 90) ** 2))
        rim = np.clip((np.hypot(gx - 607, gy - 612) - 535) / 30, 0, 1) * (gx < 420)              # and its violet edge
        man = np.exp(-(((gx - 600) / 110) ** 2 + ((gy - 330) / 130) ** 2))
        raw = L.mul(raw, 0.42 + 0.58 * np.clip(np.maximum(np.maximum(cross, lamp), np.maximum(rim, man)), 0, 1))
        raw[..., :3] = over(raw[..., :3], np.clip(raw[..., :3] * 1.22 + 0.035, 0, 1), cross)
    if ep == "ep9":                                                                # lit fog behind him, so that he stands out black
        haze = np.exp(-(((gx - 708) / 330) ** 2 + ((gy - 430) / 120) ** 2)) * (gy < 488)
        raw = L.add_light(raw, 0.10 * haze * (1 - shape(raw, HIM)), "#ffb060")
    return raw


# ---- only on the cover of 007: nobody thaws seven hundred freezers for the peas ----------------
INKS = {"d": "#24400f", "g": "#4f8424", "G": "#77ae38", "L": "#d2ee98", "r": "#1d3211", "k": "#0c0b0c", "b": "#5b6d68", "B": "#9db3a8", "w": "#ecfaf0", "o": "#b4541a", "S": "#3d7a3c", "s": "#27512a"}
PEA = {4: [".gG.", "gLGg", "gGgd", ".dd.", "....", ".rr."], 3: ["gLg", "gGd", ".d.", "...", ".r."], 2: ["Lg", "gd", "..", "rr"], 1: ["G", "r"]}
BAG = ["..............kkkkk........", "...........kkkwwBBkkk......", "........kkkwBBBSSBBbbkk....", ".......kwBBBbSSSSSbbbbbkk..", "......kwBBbbSSSSSSbbbBbbok.", "...gGgkBbbSSSSSSsbbbBbbbbok",
       "..gLGgGkbbSSSSSssbbbbbbbok.", ".gLGgLGgkbsSSSssbbbbbbbok..", ".gGgdGgLGgkssssbbbbbbbkk...", "gLGgLGgGgdgkkkbbbbkkkkk....", ".dggdggdddd...kkkk.........", "...........................", "..rr.rrr.rr.rrrrrrrrr.rr..."]
DRIFT = [(236, 207, 1), (251, 211, 1), (243, 218, 2), (258, 222, 2), (249, 229, 2), (266, 233, 2), (236, 236, 3), (257, 243, 3), (262, 254, 3), (247, 251, 3), (229, 259, 3), (258, 263, 3),
         (269, 262, 4), (240, 276, 4), (252, 290, 4), (222, 295, 4), (281, 292, 4), (276, 298, 3)]


def stamp(im, rows, x, y):
    for j, row in enumerate(rows):
        for i, ch in enumerate(row):
            if ch != "." and 0 <= y + j < im.shape[0]:
                c = np.array([int(INKS[ch][k:k + 2], 16) / 255 for k in (1, 3, 5)])
                im[y + j, x + i, :3] = c if ch != "r" else im[y + j, x + i, :3] * 0.45 + c * 0.55      # a reflection is half water


# ---- from painting to pixels --------------------------------------------------------
MEND = {"ep7": defrost, "ep8": tape, "ep9": doomsday}


def painting(ep):
    name, x0, x1 = PANELS[ep]
    raw = px.load(GEN / f"{name}.png")[:, x0:x1].copy()
    im = raw[..., :3]
    MEND[ep](im)
    raw[..., :3] = np.clip(im, 0, 1)
    return raw


def cover(ep):
    c = COVERS[ep]
    raw = painting(ep)
    x0, y0, w = c["view"]
    k = w / L.W
    im = L.sharpen(L.remap(raw, lambda x, y: (x0 + x * k, y0 + y * k)), 0.45)
    im = L.curve(im, *c["grade"])
    X, Y = L.grid()
    cx, cy, rx, ry = c["eye"]
    eye = im.copy()
    eye[..., 3] = np.hypot((X - cx) / rx, (Y - cy) / ry) < 1
    pal = np.concatenate([px.palette([im], c["n"][0], 7), px.palette([eye], c["n"][1], 7)])
    im = L.finish(im, dither=0.14, pal=pal)
    if ep == "ep7":
        stamp(im, BAG, 272, 245)
        for x, y, r in DRIFT:
            stamp(im, PEA[r], x, y)
    L.save(im, ep + "_art")
    cx, cy, w = c["card"]
    k = w / 104
    wide = np.pad(card_light(ep, raw), ((400, 400), (400, 400), (0, 0)))           # there is nothing but black around the lens
    wide[..., 3] = 1
    card = L.sharpen(L.remap(wide, lambda x, y: (400 + cx + (x - 52) * k, 400 + cy + (y - 36) * k), 104, 72, ss=12), 0.8)
    card = L.tidy(L.finish(L.curve(card, *c["cgrade"]), n=48, dither=0))
    if ep == "ep9":
        card[9:30, :2] = card[9:30, 2:3]                                           # a slice of the control tower at the very edge
    L.save(card, ep + "_card")


if __name__ == "__main__":
    for ep in sys.argv[1:] or COVERS:
        cover(ep)
