#!/usr/bin/env python3
"""faces: dialogue portraits, cell 48x48. Him (green screen light from the right), Mom (warm lamp light). Run: python3 cast_faces.py"""
from cast_lib import *  # noqa: F403
from pixelize import grade

HATS = {0: [(144, 6), (160, 8), (172, 24), (210, 38), (262, 52), (300, 78), (332, 110), (334, 116), (290, 111), (250, 121), (220, 139), (190, 159), (150, 173), (97, 178), (104, 150), (120, 110), (138, 70), (152, 40)],
        1: [(132, 6), (150, 7), (165, 24), (200, 38), (250, 50), (290, 76), (322, 108), (328, 118), (280, 111), (240, 121), (212, 139), (180, 159), (140, 173), (90, 180), (98, 150), (112, 110), (130, 70), (142, 40)],
        2: [(116, 6), (138, 7), (150, 24), (185, 36), (235, 48), (270, 68), (300, 92), (308, 106), (250, 101), (212, 109), (190, 131), (156, 148), (146, 130), (128, 124), (90, 134), (100, 110), (118, 70), (128, 40)],
        3: [(134, 6), (150, 7), (160, 20), (190, 34), (240, 48), (275, 65), (310, 95), (318, 106), (300, 101), (250, 105), (215, 119), (190, 136), (164, 146), (152, 130), (130, 122), (102, 128), (112, 110), (128, 75), (142, 40)],
        4: [(138, 6), (160, 7), (170, 24), (215, 40), (262, 55), (300, 85), (318, 110), (290, 106), (245, 113), (215, 131), (190, 151), (150, 166), (90, 174), (98, 150), (118, 110), (136, 70), (150, 40)],
        5: [(130, 6), (152, 9), (168, 28), (210, 38), (262, 58), (300, 85), (318, 110), (280, 103), (240, 111), (208, 129), (185, 151), (140, 169), (86, 174), (92, 150), (110, 110), (128, 70), (142, 40)],
        6: [(122, 6), (145, 9), (155, 22), (175, 30), (225, 36), (270, 55), (300, 78), (314, 92), (270, 93), (240, 106), (206, 126), (180, 149), (140, 166), (90, 174), (94, 150), (106, 110), (122, 70), (134, 40)],
        7: [(198, 6), (222, 9), (230, 30), (245, 45), (285, 60), (320, 90), (346, 125), (358, 158), (340, 153), (300, 149), (250, 156), (200, 166), (150, 166), (116, 153), (150, 115), (180, 80), (206, 40)],
        8: [(118, 6), (142, 7), (155, 20), (175, 30), (225, 38), (270, 55), (300, 80), (314, 94), (270, 93), (235, 106), (205, 129), (175, 149), (130, 166), (88, 172), (92, 150), (104, 110), (118, 75), (132, 40)]}
SILVER = ["2b3344", "566074", "7f8ba0", "a9b4c4", "cbd4e0", "e8eef6", "ffffff"]


# facets of the foil: middle (u, v) inside the hat's box, tone 0..6. Light comes from the upper right.
FACETS = [(0.21, 0.06, 4), (0.20, 0.30, 3), (0.40, 0.24, 5), (0.13, 0.58, 2), (0.33, 0.50, 4), (0.55, 0.38, 3), (0.05, 0.88, 3), (0.24, 0.80, 2), (0.45, 0.70, 5), (0.68, 0.56, 2), (0.80, 0.44, 4), (0.94, 0.62, 5)]
INK, WHITE, SHADE = "160f14", "f7f4e4", "d5d2b6"
# eyes set by hand, cell pixels: {frame: [(colour, [(x, y), ...])]}
EYES = {0: [(WHITE, [(24, 21), (25, 21), (23, 22), (24, 22), (25, 22), (26, 22), (22, 23), (23, 23), (26, 23), (22, 24), (23, 24), (26, 24)]), (SHADE, [(23, 25), (24, 25), (25, 25), (22, 22)]), (INK, [(24, 23), (25, 23), (24, 24), (25, 24)]),
            (WHITE, [(31, 21), (31, 22), (32, 22), (31, 23), (33, 23), (31, 24)]), (INK, [(32, 23), (32, 24)])],
        1: [("b67f66", [(23, 21), (24, 21), (25, 21), (26, 21), (22, 22), (23, 22), (24, 22), (25, 22), (26, 22), (27, 22)]), ("cd9574", [(22, 23), (23, 23), (24, 23), (25, 23), (26, 23), (27, 23)]), ("2a1718", [(22, 24), (23, 24), (24, 24), (25, 24), (26, 24), (27, 24)]),
            ("b67f66", [(23, 25), (24, 25), (25, 25), (26, 25), (22, 25)]), ("a58a5e", [(30, 21), (31, 21), (32, 21), (30, 22), (31, 22), (32, 22)]), ("c3ad6c", [(31, 23), (32, 23), (33, 22), (33, 23)]), ("2a1718", [(30, 24), (31, 24), (32, 24)])],
        2: [(WHITE, [(22, 25), (23, 25), (22, 24)]), (INK, [(24, 25), (25, 25), (23, 24), (24, 24), (25, 24)]), (SHADE, [(26, 25)]), (WHITE, [(31, 25)]), (INK, [(32, 25), (31, 24), (32, 24)])],
        3: [(INK, [(22, 22), (23, 22), (22, 23), (23, 23)]), (WHITE, [(21, 23), (21, 22), (24, 22), (24, 23), (22, 24), (23, 24), (22, 21), (23, 21)]), (INK, [(30, 22), (30, 23)]), (WHITE, [(29, 22), (29, 23), (31, 22), (31, 23), (30, 24), (30, 21)])],
        4: [(INK, [(22, 22), (23, 22), (22, 23), (23, 23)]), (WHITE, [(21, 22), (21, 23), (24, 22), (24, 23), (23, 24), (22, 24)]), (INK, [(31, 22), (31, 23)]), (WHITE, [(30, 22), (30, 23), (32, 22), (32, 23), (31, 24), (31, 21)])],
        5: [(INK, [(23, 22), (24, 22), (23, 23), (24, 23)]), (WHITE, [(22, 22), (22, 23), (25, 22), (25, 23), (23, 21), (24, 21), (23, 24), (24, 24)]), (INK, [(31, 22), (31, 23)]), (WHITE, [(30, 22), (30, 23), (32, 22), (32, 23)])],
        6: [(INK, [(23, 22), (24, 22), (23, 23), (24, 23)]), (WHITE, [(22, 22), (22, 23), (25, 22), (25, 23), (23, 21), (24, 21), (23, 24), (24, 24)]), (INK, [(30, 21), (30, 22)]), (WHITE, [(29, 21), (29, 22), (31, 21), (31, 22), (30, 20), (30, 23)])],
        7: [(INK, [(23, 23), (24, 23), (24, 24)]), (WHITE, [(22, 24), (23, 24), (25, 24), (25, 23)]), (INK, [(31, 22), (32, 22), (32, 23)]), (WHITE, [(31, 23), (33, 23)])],
        8: [(INK, [(24, 27), (25, 27), (24, 28), (25, 28)]), (WHITE, [(22, 28), (23, 28), (26, 28)]), (SHADE, [(23, 29), (24, 29), (25, 29)]), (INK, [(32, 27), (32, 28)]), (WHITE, [(31, 28), (33, 28)])]}


def rgb(h):
    return np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)], np.float32)


def foil(g, m, k):
    """Crumpled tin foil drawn at pixel size on the hat mask m: flat planes, sharp creases, bright ridges, a rolled brim."""
    P = (np.array(HATS[k], float) - (0, -40)) * 0.1
    x0, x1, y0, y1 = P[:, 0].min(), P[:, 0].max(), P[:, 1].min(), P[:, 1].max()
    lab = oklab(g[..., :3])
    solid_ = g[..., 3] > 0.5
    m = m & solid_ & ~((lab[..., 1] < -0.06) & (np.mgrid[0:48, 0:48][1] > x0 + 0.6 * (x1 - x0)))       # the strip that glows green on the right stays
    near = ndi.binary_dilation(m, np.ones((3, 3))) & solid_ & ~m & (lab[..., 2] < -0.02) & (lab[..., 1] < 0.01)   # painted blue edge: neutral instead
    m = m | near
    yy, xx = np.mgrid[0:48, 0:48]
    u, v = (xx + 0.5 - x0) / (x1 - x0), (yy + 0.5 - y0) / (y1 - y0)
    d = np.stack([np.hypot((u - a) * (x1 - x0), (v - b) * (y1 - y0) + 0.45 * (u - a) * (x1 - x0)) for a, b, _ in FACETS], -1)
    f = d.argmin(-1)
    A = np.array(FACETS)
    along = ((u - A[f, 0]) * (x1 - x0) - (v - A[f, 1]) * (y1 - y0)) * 0.7
    tone = A[f, 2] + np.clip(np.round(along * 0.42), -1, 1)
    other = np.full((48, 48), -1)
    for dy, dx in ((1, 0), (0, 1)):                                        # a fold runs along one side of every border
        q = np.roll(f, (-dy, -dx), (0, 1))
        mq = np.roll(m, (-dy, -dx), (0, 1))
        other = np.where((q != f) & mq & (other < 0), q, other)
    fold = other >= 0
    ridge = fold & (A[np.clip(other, 0, None), 2] > A[f, 2])
    tone = np.where(ridge & (A[np.clip(other, 0, None), 2] > 3), 6, np.where(fold, np.clip(tone - 3, 0, 1), tone))
    below = ~np.roll(m, -1, 0) & (v > 0.55)                                # brim: dark lip, light roll over it
    roll = np.roll(below & m, -1, 0) & ~below
    tone = np.where(m & below, 1, np.where(m & roll, 4 + (xx % 4 < 2), tone))
    left = ~np.roll(m, 1, 1)
    tone = np.where(m & left, np.minimum(tone, 1 + (yy % 3 > 0)), tone)
    c = np.clip(from_oklab(ramp_of(SILVER)), 0, 1)
    out = g.copy()
    out[m, :3] = c[np.clip(tone, 0, 6).astype(int)][m]
    return out


def alone(im):
    """Drop slivers of the neighbouring portraits."""
    lab, n = ndi.label(im[..., 3] > 0.4)
    size = ndi.sum(im[..., 3] > 0.4, lab, range(1, n + 1))
    out = im.copy()
    out[~np.isin(lab, [i + 1 for i in range(n) if size[i] > 6000])] = 0
    return out


def specks(im, least=5):
    """Drop single pixels that float beside the figure."""
    lab, n = ndi.label(im[..., 3] > 0.5)
    size = ndi.sum(im[..., 3] > 0.5, lab, range(1, n + 1))
    im[np.isin(lab, [i + 1 for i in range(n) if size[i] < least])] = 0
    return im


def small(im, sharpen=0.9):
    """48x48. Four rows of air above the hat: captions show the lower 44 rows only."""
    H, W = im.shape[:2]
    return place(im, W / 2, H - 40, 0.1, (48, 48), (24, 48), sharpen, 0.5)


def main():
    big = solid(load(RAW / "faces.png"), 0.5)
    cell = [alone(big[(k // 6) * 480:(k // 6 + 1) * 480, (k % 6) * 480:(k % 6 + 1) * 480]) for k in range(12)]
    for k in (4, 10):                                                       # the neighbour's elbow touches these two
        cell[k][:, :12] = 0
    masks = []
    for k in range(9):
        m = polygon(cell[k].shape, HATS[k]).astype(np.float32)
        masks.append(place(np.dstack([np.ones(m.shape + (3,), np.float32), m]), 240, 440, 0.1, (48, 48), (24, 48), 0)[..., 3] > 0.5)
    him = [grade(small(cell[k]), 0.86, 1.12) for k in range(9)]
    mom = [grade(small(cell[k]), 0.92, 1.05) for k in (9, 10, 11)]
    skin = [g.copy() for g in him]
    for g, m in zip(skin, masks):
        g[m] = 0                                                            # the hat has its own silvers
    pal = palette(skin, 54)
    him = [specks(hard_alpha(snap(g, pal), 0.5).astype(np.float32)) for g in him]
    pm = palette(mom, 40)
    mom = [hard_alpha(snap(g, pm), 0.5).astype(np.float32) for g in mom]
    # 0 neutral, 1 blink, 2 suspicious, 3-4 alarmed, 5-6 eureka, 7 smug, 8-9 tired
    order = [0, 0, 1, 2, 3, 4, 5, 6, 7, 8]
    out = []
    for i, k in enumerate(order):
        g = foil(him[k], masks[k], k)
        for col, pts in EYES.get(i, []):
            for x, y in pts:
                g[y, x, :3] = rgb(col)
        out.append(g)
    glint = out[0].copy()
    for x, y, c in [(24 + d, 10, "ffffff" if abs(d) < 2 else "e8eef6") for d in (-2, -1, 0, 1, 2)] + [(24, 10 + d, "ffffff" if abs(d) < 2 else "e8eef6") for d in (-2, -1, 1, 2)]:
        glint[y, x, :3] = rgb(c)                                            # a glint, once every few seconds
    out[3][28, 35] = 0
    f = {"neutral": ([out[0]] * 6 + [glint] + [out[0]] * 6 + [out[1]], 6, True), "suspicious": ([out[2]], 1, False), "alarmed": ([out[3], out[4]], 6, True), "eureka": ([out[5], out[6]], 5, True),
         "smug": ([out[7]], 1, False), "tired": ([out[8]] * 5 + [out[9]] * 3, 3, True), "mom": ([mom[0]] * 7 + [mom[1]] * 2, 4, True), "mom_firm": ([mom[2]], 1, False)}
    write("faces", f, (48, 48), (24, 48), 6)


if __name__ == "__main__":
    main()
