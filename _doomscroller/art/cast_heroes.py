#!/usr/bin/env python3
"""The three heroes and their 14 outfits: hero_*.png + .json (cell 80x72, feet on 40,66, facing right).

Source: the approved character sheet (gen/hero_test.png), one painted run cycle and one painted pose sheet per hero.
Every source pixel gets a material number first (robe, trousers, foil ...). A game pixel is made of one material
only, cloth and foil are drawn with short colour ramps, and an outfit is the same drawing with other ramps.
Run:  python3 cast_heroes.py [a] [b] [c] [--view]
"""
import sys

from cast_lib import *  # noqa: F403

CELL, ANC = (80, 72), (40, 66)
FPS = {"idle": (5, True), "run": (14, True), "jump": (12, False), "fall": (8, True), "land": (12, False), "toss": (18, False),
       "hurt": (10, False), "die": (9, False), "win": (6, True)}
ORDER = ["idle", "run", "jump", "fall", "land", "toss", "hurt", "die", "win"]

# material numbers
SKIN, HAIR, FOIL, COAT, LEGS, WHITE, RED, DARK, CAP, HOOD, SHOE, STRAP, HEAD = range(1, 14)


# ------------------------------------------------------------------ hero A, the theorist
# heads of the approved sheet: outline, eye (reference point), middle of the neck, hat outline
HEADS = {
    1: dict(pts=[(144, 125), (156, 125), (172, 140), (192, 156), (207, 175), (211, 192), (215, 202), (215, 218), (207, 222), (209, 238), (202, 244),
                 (197, 242), (195, 252), (188, 263), (176, 263), (166, 257), (158, 253), (148, 262), (128, 262), (129, 240), (122, 234), (116, 225),
                 (105, 216), (107, 206), (116, 196), (118, 189), (124, 196), (130, 178), (138, 160), (146, 146)], eye=(175, 211), neck=(138, 256),
            hat=[(143, 124), (157, 124), (173, 140), (193, 156), (208, 175), (210, 194), (200, 190), (184, 190), (170, 195), (152, 199), (124, 200), (130, 178), (138, 160), (146, 146)]),
    2: dict(pts=[(533, 146), (553, 146), (576, 165), (601, 195), (613, 212), (620, 221), (616, 232), (612, 245), (616, 262), (602, 266), (601, 272),
                 (597, 284), (588, 289), (574, 288), (566, 281), (556, 279), (546, 287), (529, 288), (534, 273), (537, 263), (526, 255), (514, 243),
                 (506, 236), (505, 222), (516, 214), (524, 216), (530, 190), (535, 165)], eye=(579, 235), neck=(538, 284),
            hat=[(533, 146), (553, 146), (576, 165), (601, 195), (610, 212), (600, 212), (580, 214), (565, 219), (545, 225), (522, 223), (530, 190), (535, 165)]),
    3: dict(pts=[(836, 56), (847, 56), (863, 70), (881, 85), (896, 105), (902, 122), (907, 132), (903, 150), (896, 156), (899, 172), (890, 176),
                 (887, 183), (881, 192), (868, 194), (856, 189), (849, 185), (843, 196), (823, 196), (823, 172), (818, 165), (808, 152), (798, 152),
                 (797, 135), (808, 124), (816, 126), (820, 108), (830, 90), (838, 78)], eye=(866, 143), neck=(833, 190),
            hat=[(836, 56), (847, 56), (863, 70), (881, 85), (896, 105), (901, 124), (890, 122), (872, 121), (856, 126), (840, 131), (815, 132), (820, 108), (830, 90), (838, 78)]),
    4: dict(pts=[(1073, 167), (1085, 167), (1093, 184), (1105, 196), (1117, 212), (1121, 226), (1130, 228), (1130, 242), (1123, 250), (1125, 262),
                 (1119, 267), (1115, 272), (1117, 284), (1111, 297), (1100, 301), (1090, 306), (1074, 303), (1068, 284), (1060, 280), (1052, 274),
                 (1042, 268), (1029, 268), (1029, 250), (1033, 238), (1041, 238), (1041, 222), (1049, 204), (1063, 192), (1068, 178)], eye=(1091, 242), neck=(1083, 298),
            hat=[(1073, 167), (1085, 167), (1093, 184), (1105, 196), (1117, 212), (1121, 228), (1110, 220), (1095, 221), (1082, 229), (1068, 237), (1040, 243), (1041, 222), (1049, 204), (1063, 192), (1068, 178)]),
    5: dict(pts=[(1473, 133), (1485, 133), (1513, 152), (1531, 172), (1544, 198), (1549, 208), (1547, 224), (1539, 234), (1543, 246), (1538, 251),
                 (1530, 250), (1527, 258), (1524, 267), (1515, 272), (1502, 269), (1496, 266), (1494, 286), (1462, 286), (1461, 268), (1464, 253),
                 (1455, 244), (1448, 241), (1440, 239), (1439, 208), (1450, 203), (1457, 206), (1459, 190), (1469, 165), (1474, 150)], eye=(1509, 220), neck=(1478, 280),
            hat=[(1473, 133), (1485, 133), (1513, 152), (1531, 172), (1544, 198), (1544, 207), (1532, 201), (1515, 199), (1500, 204), (1480, 210), (1457, 212), (1459, 190), (1469, 165), (1474, 150)]),
    6: dict(pts=[(1771, 126), (1783, 126), (1801, 146), (1819, 166), (1831, 186), (1833, 202), (1837, 210), (1831, 222), (1825, 226), (1828, 240),
                 (1825, 247), (1814, 247), (1812, 257), (1804, 267), (1794, 267), (1782, 260), (1776, 254), (1770, 258), (1758, 254), (1758, 238),
                 (1748, 232), (1738, 226), (1728, 222), (1729, 204), (1740, 195), (1748, 200), (1752, 180), (1762, 162), (1770, 148)], eye=(1797, 215), neck=(1768, 252),
            hat=[(1771, 126), (1783, 126), (1801, 146), (1819, 166), (1831, 186), (1832, 204), (1822, 196), (1805, 195), (1788, 197), (1765, 202), (1746, 203), (1752, 180), (1762, 162), (1770, 148)]),
}
# the head painted on the run sheet (cell coordinates of frame 0) comes off before the approved head goes on
ERASE = [(200, -60), (460, -60), (460, 120), (405, 142), (390, 150), (384, 160), (350, 160), (338, 155), (326, 150), (314, 141), (298, 138),
         (284, 131), (268, 127), (262, 112), (200, 100)]
# far trouser leg in the eight run frames: as dark as the robe, so it is marked by hand
FAR = [[(118, 310), (162, 306), (172, 318), (196, 338), (212, 344), (212, 352), (130, 360), (116, 340)],
       [(150, 312), (163, 316), (182, 332), (198, 342), (214, 330), (226, 318), (232, 340), (228, 346), (150, 346)],
       [(182, 347), (190, 345), (212, 325), (222, 316), (230, 332), (224, 351), (184, 351)],
       [(126, 366), (170, 338), (185, 346), (203, 350), (216, 343), (240, 322), (236, 344), (222, 354), (158, 400), (132, 378)],
       [(112, 320), (158, 316), (172, 328), (198, 346), (212, 350), (206, 356), (120, 366), (111, 340)],
       [(150, 317), (164, 322), (184, 340), (204, 350), (222, 334), (236, 322), (245, 350), (150, 352)],
       [(232, 266), (242, 285), (238, 330), (214, 322), (206, 334), (212, 352), (226, 372), (226, 414), (172, 407), (184, 360), (197, 346), (206, 330), (226, 300)],
       [(126, 368), (172, 342), (186, 350), (202, 354), (216, 346), (244, 322), (240, 342), (226, 354), (156, 402), (132, 386)]]
# The foil hat, pixel by pixel, because it is his trademark. Columns are relative to the eye pixel, first column = -6, last row = -2.
FOILPX = {"W": "ffffff", "L": "e8eef6", "M": "c9d2de", "G": "a9b4c4", "D": "7d889b", "K": "566074", "X": "39424f"}
HAT = ["...GW......",
       "..KDW......",
       "...KGWL....",
       "...DGLWW...",
       "..KDKGLWL..",
       "..KGLKDGWW.",
       ".KDGWLKKGLW",
       ".KKDGLWLDKL",
       "KDGKDGLWWLG",
       "KGMLKDX...."]
HAT_DX = -6
# glints that wander over the hat while he stands (frame -> pixels that turn white, pixels that turn dark)
GLINT = [([(-1, -7), (2, -5)], []), ([(0, -6), (-3, -4)], [(2, -5)]), ([(1, -4), (3, -4)], [(-1, -7)]), ([(-2, -9), (-4, -3)], [(1, -4)])]
SILVER = ["2b3344", "566074", "7f8ba0", "a9b4c4", "cbd4e0", "e8eef6", "ffffff"]


# near trouser leg of the run frames: its shaded edge is as dark as the robe
_N0 = [(283, 262), (320, 255), (345, 300), (400, 400), (380, 425), (330, 410), (290, 330), (268, 295)]
_N1 = [(262, 262), (310, 262), (335, 310), (300, 400), (240, 402), (262, 335), (280, 315), (250, 295)]
_N3 = [(290, 245), (420, 240), (425, 345), (350, 345), (345, 300), (290, 290)]
NEAR = [_N0, _N1, [(225, 262), (262, 258), (285, 325), (250, 400), (190, 402), (228, 330)], _N3, [(x, y + 5) for x, y in _N0], [(x, y + 5) for x, y in _N1],
        [(245, 262), (300, 275), (318, 300), (305, 330), (250, 350), (232, 338), (228, 322), (262, 305), (236, 295)], [(x, y + 5) for x, y in _N3]]
IDLE_LEGS = [(50, 470), (92, 480), (100, 470), (104, 395), (128, 395), (130, 500), (128, 520), (40, 520), (44, 500)]


def rgb(h):
    return [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]


def solid_mask(m, mn):
    cc, n = ndi.label(m, np.ones((3, 3)))
    if not n:
        return m
    keep = np.zeros(n + 1, bool)
    keep[1:] = ndi.sum(m, cc, range(1, n + 1)) >= mn
    return keep[cc]


def hand_shine(lab, a, big=1400):
    """Bright spots inside a hand are skin, not cloth."""
    cc, n = ndi.label(lab == WHITE)
    if not n:
        return lab
    out = lab.copy()
    for i, sl in enumerate(ndi.find_objects(cc), 1):
        y0, x0 = max(0, sl[0].start - 6), max(0, sl[1].start - 6)
        c = cc[y0:sl[0].stop + 6, x0:sl[1].stop + 6]
        l2 = lab[y0:sl[0].stop + 6, x0:sl[1].stop + 6]
        m = c == i
        if m.sum() > big:
            continue
        ring = ndi.binary_dilation(m, iterations=5) & ~m
        v = l2[ring]
        if len(v) and (v == SKIN).mean() > 0.4:
            out[y0:sl[0].stop + 6, x0:sl[1].stop + 6][m] = SKIN
    return out


def label_a(im, thr, far=None, head=None, hat=None, no_legs=None, legs=None, coat=None):
    """Materials of the theorist. The robe is more saturated for its brightness than the trousers: surely robe below thr[0],
    surely trousers above thr[1], anything between goes with its nearest sure neighbour."""
    a = im[..., 3] > 0.5
    L, C, H = lch(im[..., :3], 1.6)
    Ls, Cs, _ = lch(im[..., :3], 5)
    T = Ls - 2.2 * Cs
    lab = np.zeros(a.shape, np.uint8)
    blue = (C > 0.02) & (H > 215) & (H < 290)
    lab[a & blue & (T <= thr[0]) & (L > 0.16)] = COAT
    lab[a & blue & (T > thr[1])] = LEGS
    lab[a & (C > 0.045) & (H < 62) & (L > 0.3)] = SKIN
    lab[a & (C > 0.09) & (H < 38) & (L < 0.62)] = RED
    lab[a & (C < 0.085) & (H >= 60) & (H < 115) & (L > 0.40)] = WHITE
    lab[a & (C < 0.02) & (L > 0.62)] = WHITE
    if no_legs is not None:
        m = polygon(a.shape, no_legs)
        lab[m & (lab == LEGS)] = COAT
    if far is not None:
        m = polygon(a.shape, far) & a & (blue | (L < 0.3))
        lab[m] = LEGS
    for zone, k in ((legs, LEGS), (coat, COAT)):              # corners the colours cannot decide, marked by hand
        if zone is not None:
            lab[polygon(a.shape, zone) & a & (blue | (L < 0.34)) & (lab != SKIN) & (lab != WHITE)] = k
    # thin blue bands are outlines and rim light of a leg or a slipper, not robe
    coat = lab == COAT
    wide = ndi.binary_opening(coat, iterations=7)
    wide = ndi.binary_dilation(wide, iterations=4) & coat
    lab[coat & ~wide] = 0
    red = ndi.binary_dilation(lab == RED, iterations=2) & a & ((C > 0.06) | (L < 0.3))      # the yarn keeps to its own colour
    lab[lab == RED] = 0
    lab = hand_shine(lab, a)
    white0 = ndi.binary_dilation(lab == WHITE, iterations=6)
    lab = drop_small(lab, a, {SKIN: 420, WHITE: 380, LEGS: 900, COAT: 260})
    far_white = (lab == WHITE) & ~white0                       # dark robe lining next to the undershirt is robe
    lab[far_white] = 0
    seeds = np.where(lab == WHITE, 0, lab)
    lab = np.where(far_white, fill_unknown(seeds, a), lab).astype(np.uint8)
    lab[red & solid_mask(red, 330)] = RED
    if head is not None:
        lab[head & a] = HEAD
    if hat is not None:
        lab[hat & a] = FOIL
    return lab


def approved():
    """Poses of the approved sheet as separate pictures, plus their head and hat masks."""
    im = solid(load("/home/claude/work/gen/hero_test.png"), 0.5)
    xs = [(22, 215), (239, 654), (666, 907), (952, 1308), (1328, 1633), (1669, 1900)]
    out = {}
    for k, (a, b) in enumerate(xs, 1):
        f = np.zeros_like(im)
        f[:, a:b] = im[:, a:b]
        a_ = f[..., 3] > 0.5
        out[k] = (f, polygon(im.shape, HEADS[k]["pts"]) & a_, polygon(im.shape, HEADS[k]["hat"]) & a_)
    return out


def head_cut(ap, k):
    f, hm, hat = ap[k]
    g = f.copy()
    g[~hm] = 0
    x0, y0, x1, y1 = box(g)
    lab = np.where(hat, FOIL, np.where(hm, HEAD, 0)).astype(np.uint8)
    return g[y0:y1, x0:x1], lab[y0:y1, x0:x1], (HEADS[k]["eye"][0] - x0, HEADS[k]["eye"][1] - y0), (HEADS[k]["neck"][0] - x0, HEADS[k]["neck"][1] - y0)


def paste_lab(im, lab, src, slab, ref, at, k, rot=0.0):
    """paste() for a picture and its material map together."""
    out = paste(im, src, ref, at, k, rot)
    mark = np.dstack([np.repeat((slab / 20.0)[..., None], 3, -1), src[..., 3]]).astype(np.float32)
    h2 = nearest_paste(np.zeros(im.shape[:2], np.float32), mark, ref, at, k, rot)
    hit = np.abs(out - im).max(-1) > 0
    new = np.round(h2 * 20).astype(np.uint8)
    return out, np.where((new > 0) & (hit | (out[..., 3] > 0.5)), new, lab)


def nearest_paste(dst, src, ref, at, k, rot):
    H, W = dst.shape
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    th = np.radians(rot)
    c, s = np.cos(th) / k, np.sin(th) / k
    dx, dy = xx + 0.5 - at[0], yy + 0.5 - at[1]
    sx = np.floor(ref[0] + c * dx - s * dy).astype(int)
    sy = np.floor(ref[1] + s * dx + c * dy).astype(int)
    ok = (sx >= 0) & (sy >= 0) & (sx < src.shape[1]) & (sy < src.shape[0])
    out = dst.copy()
    ii = np.where(ok)
    v = src[sy[ii], sx[ii]]
    out[ii] = np.where(v[:, 3] > 0.5, v[:, 0], 0)
    return out


def on_grid(at, ax, ay, s, phase=(0.5, 0.5)):
    """Move a source position so that it falls on the same spot inside a game pixel every time: the head is then pixel-identical in all frames."""
    f = lambda v, a, p: a + (np.round((v - a) * s - p) + p) / s
    return f(at[0], ax, phase[0]), f(at[1], ay, phase[1])


def warp(im, lab, hip, foot, foot_dx=0.0, sink=0.0):
    """Below the hip line the legs lean so that the soles move by foot_dx; everything above sinks by `sink` pixels."""
    H, W = lab.shape
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    t = np.clip((yy - hip - sink) / max(foot - hip - sink, 1), 0, 1.2)
    sx = xx - foot_dx * t
    sy = np.where(yy < hip + sink, yy - sink, hip + t * (foot - hip))
    out = np.stack([ndi.map_coordinates(im[..., i], [sy, sx], order=1, mode="constant") for i in range(4)], -1)
    out[..., 3] = out[..., 3] > 0.5
    out[..., :3] *= out[..., 3:]
    l2 = ndi.map_coordinates(lab, [sy, sx], order=0, mode="constant")
    return out.astype(np.float32), np.where(out[..., 3] > 0.5, l2, 0).astype(np.uint8)


# frames of the painted pose sheet: old head to take off, where the eye of the new head goes, which head, quarter turns, what lies in front
POSE_A = {
    "jump1": dict(i=1, eye=(212, 194), h=5, thr=(0.27, 0.385), off=[(136, 82), (192, 82), (206, 112), (224, 124), (238, 138), (248, 152), (249, 168), (251, 195), (259, 214), (257, 229), (240, 227), (237, 250), (226, 263), (205, 259), (190, 246), (176, 232), (160, 224), (148, 214), (145, 190), (148, 165), (158, 140), (170, 122), (160, 112), (138, 114)]),
    "fall1": dict(i=3, eye=(150, 203), h=4, thr=(0.27, 0.385), off=[(70, 98), (110, 98), (135, 112), (150, 122), (175, 138), (193, 160), (195, 172), (193, 190), (198, 205), (202, 233), (187, 239), (183, 250), (177, 268), (160, 273), (140, 269), (128, 262), (112, 250), (100, 239), (84, 222), (80, 200), (88, 185), (92, 165), (100, 150), (118, 138), (112, 122), (90, 126), (74, 130)]),
    "fall2": dict(i=4, eye=(184, 226), h=4, thr=(0.27, 0.385), off=[(96, 126), (140, 123), (165, 138), (180, 148), (205, 162), (227, 188), (228, 200), (227, 222), (234, 250), (234, 261), (215, 263), (213, 275), (201, 291), (185, 289), (165, 285), (156, 274), (144, 262), (130, 262), (118, 258), (112, 240), (110, 222), (120, 205), (122, 190), (132, 170), (144, 160), (140, 148), (120, 149), (98, 156)]),
    "land": dict(i=5, eye=(256, 376), h=3, thr=(0.27, 0.385), off=[(188, 252), (235, 252), (250, 278), (275, 290), (298, 315), (307, 335), (306, 365), (308, 406), (297, 412), (286, 402), (283, 425), (275, 439), (262, 439), (245, 431), (236, 420), (226, 408), (214, 392), (200, 388), (184, 378), (178, 360), (192, 345), (198, 330), (206, 310), (222, 295), (230, 285), (222, 272), (190, 278)]),
    "toss2": dict(i=7, eye=(268, 247), h=5, thr=(0.27, 0.385), off=[(200, 130), (238, 130), (262, 158), (290, 172), (312, 195), (321, 210), (319, 225), (315, 245), (319, 262), (312, 268), (290, 271), (262, 276), (240, 279), (210, 284), (199, 270), (197, 240), (208, 225), (212, 205), (225, 185), (238, 172), (232, 158), (205, 162)],
                  front=[(190, 285), (250, 279), (300, 267), (362, 254), (460, 232), (480, 300), (370, 306), (330, 318), (250, 332), (190, 332)]),
    "toss3": dict(i=8, eye=(318, 268), h=3, thr=(0.27, 0.385), off=[(255, 155), (300, 155), (320, 185), (345, 200), (365, 225), (371, 238), (367, 255), (369, 300), (358, 309), (346, 301), (342, 318), (332, 333), (318, 333), (302, 322), (292, 300), (280, 290), (270, 280), (262, 270), (249, 262), (249, 245), (262, 232), (266, 212), (285, 195), (300, 185), (292, 172), (258, 178)]),
    "die1": dict(i=10, eye=(118, 184), h=4, thr=(0.27, 0.385), rot=22, off=[(3, 110), (45, 107), (70, 113), (100, 113), (125, 121), (143, 135), (147, 148), (155, 160), (156, 172), (174, 178), (178, 190), (168, 196), (168, 232), (155, 243), (142, 241), (130, 236), (118, 236), (104, 241), (88, 243), (68, 232), (55, 222), (45, 208), (45, 180), (47, 160), (52, 135), (40, 128), (8, 153)]),
    "die2": dict(i=11, eye=(92, 443), h=4, thr=(0.27, 0.385), quarter=1, off=[(3, 430), (25, 414), (55, 399), (85, 393), (99, 399), (101, 412), (118, 403), (143, 413), (143, 424), (130, 436), (146, 445), (153, 460), (150, 475), (135, 482), (118, 492), (90, 501), (60, 505), (40, 490), (13, 470), (3, 455)]),
    "die3": dict(i=12, eye=(92, 450), h=6, thr=(0.27, 0.385), quarter=1, off=[(3, 440), (20, 420), (60, 407), (98, 409), (104, 421), (128, 411), (135, 425), (141, 440), (151, 460), (148, 478), (130, 490), (100, 500), (62, 506), (30, 490), (10, 470)]),
    "die4": dict(i=13, eye=(126, 474), h=6, thr=(0.27, 0.385), quarter=1, slip=2, off=[(8, 520), (50, 495), (50, 470), (43, 445), (60, 427), (85, 431), (105, 417), (120, 421), (140, 419), (165, 417), (173, 432), (161, 445), (179, 455), (183, 475), (171, 490), (166, 505), (166, 536), (130, 543), (95, 539), (70, 526), (55, 529), (12, 532)]),
    "win1": dict(i=14, coat=[(318, 245), (345, 245), (345, 300), (352, 370), (362, 472), (352, 472), (338, 400), (330, 330), (318, 270)], eye=(272, 196), h=5, thr=(0.27, 0.385), grin=1, off=[(185, 100), (225, 98), (250, 111), (280, 119), (305, 137), (319, 155), (319, 165), (317, 185), (331, 205), (330, 213), (315, 213), (319, 228), (316, 248), (301, 257), (280, 255), (262, 249), (246, 238), (228, 251), (213, 241), (205, 215), (209, 200), (211, 180), (217, 155), (229, 140), (227, 128), (205, 131), (188, 139)]),
    "win2": dict(i=15, coat=[(258, 215), (275, 220), (283, 290), (300, 370), (313, 405), (300, 426), (290, 405), (278, 400), (278, 340), (268, 290), (258, 250)], eye=(208, 156), h=5, thr=(0.27, 0.385), grin=2, off=[(125, 60), (165, 60), (190, 74), (215, 84), (240, 101), (251, 118), (251, 140), (263, 158), (272, 165), (260, 176), (255, 182), (253, 195), (241, 211), (222, 219), (205, 215), (190, 206), (174, 209), (157, 203), (145, 181), (143, 160), (149, 140), (151, 120), (164, 100), (169, 90), (160, 84), (128, 97)]),
}
# pixels touched up on the small heads: (dx, dy from the eye pixel, colour)
EYES = {1: [(0, 0, "ffffff"), (0, 1, "d8c6c2"), (1, 0, "17131d")], 2: [(0, 0, "ffffff"), (0, 1, "d8c6c2"), (1, 0, "17131d")],
        3: [(0, 0, "ffffff"), (0, 1, "d8c6c2"), (1, 0, "17131d")], 4: [(0, 0, "ffffff"), (-1, 0, "f3e9e4"), (0, 1, "e6d8d2"), (1, 0, "17131d"), (4, 0, "f3e9e4")],
        5: [(0, 0, "ffffff"), (0, 1, "d8c6c2"), (1, 0, "17131d")], 6: []}
GRIN = [(0, 4, "fff6df"), (1, 4, "fff6df"), (2, 4, "f1e2bd"), (3, 3, "f1e2bd"), (0, 5, "5a1a1c"), (1, 5, "7a2426"), (2, 5, "5a1a1c")]


def small_heads(ap):
    """The approved heads at game size with the hand-made foil hat. {number: (image, labels, eye x, eye y)}"""
    raw = {}
    for k in ap:
        src, slab, eye, _ = head_cut(ap, k)
        im, lab = np.zeros((420, 420, 4), np.float32), np.zeros((420, 420), np.uint8)
        im, lab = paste_lab(im, lab, src, slab, eye, on_grid((200, 200), 200, 300, 0.13), 1.0)
        raw[k] = place_mat(im, lab, 200, 300, 0.13, (32, 32), (16, 29))      # eye pixel: 16, 15 or 16
        ey = int((on_grid((200, 200), 200, 300, 0.13)[1] - 300) * 0.13 + 29)
        ex = int((on_grid((200, 200), 200, 300, 0.13)[0] - 200) * 0.13 + 16)
        raw[k] += (ex, ey)
    pal = palette([np.dstack([v[0][..., :3], (v[1] == HEAD).astype(np.float32)]) for v in raw.values()], 16)
    out = {}
    for k, (im, lab, ex, ey) in raw.items():
        g = hard_alpha(snap(im, pal), 0.5)
        m = lab == FOIL
        g[m], lab = 0, np.where(m, 0, lab)
        for dx, dy, c in EYES[k]:
            g[ey + dy, ex + dx] = rgb(c) + [1]
        out[k] = (g, lab.astype(np.uint8), ex, ey)
    return out


def hat_on(im, lab, ex, ey, shift=(0, 0), glint=None):
    im, lab = im.copy(), lab.copy()
    for j, row in enumerate(HAT):
        for i, c in enumerate(row):
            if c != ".":
                y, x = ey - 1 - len(HAT) + j + shift[1], ex + HAT_DX + i + shift[0]
                im[y, x], lab[y, x] = rgb(FOILPX[c]) + [1], FOIL
    if glint is not None:
        for dx, dy in GLINT[glint][0]:
            im[ey + dy, ex + dx] = [1, 1, 1, 1]
        for dx, dy in GLINT[glint][1]:
            im[ey + dy, ex + dx] = rgb(FOILPX["K"]) + [1]
    return im, lab


def turn(im, lab, ex, ey, deg):
    """Turn a small sprite: 8 times nearest, rotate, take the most common colour of each block (keeps hard pixels)."""
    n = 8
    big = np.kron(np.dstack([im, lab[..., None] / 20.0]), np.ones((n, n, 1), np.float32))
    H, W = big.shape[:2]
    cy, cx = (ey + 0.5) * n, (ex + 0.5) * n
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    th = np.radians(deg)
    c, s = np.cos(th), np.sin(th)
    sx = np.clip(cx + c * (xx - cx) - s * (yy - cy), 0, W - 1).astype(int)
    sy = np.clip(cy + s * (xx - cx) + c * (yy - cy), 0, H - 1).astype(int)
    r = big[sy, sx]
    h, w = im.shape[:2]
    out, l2 = np.zeros_like(im), np.zeros_like(lab)
    for y in range(h):
        for x in range(w):
            b = r[y * n:(y + 1) * n, x * n:(x + 1) * n].reshape(-1, 5)
            if (b[:, 3] > 0.5).mean() < 0.5:
                continue
            b = b[b[:, 3] > 0.5]
            u, cnt = np.unique(np.round(b, 3), axis=0, return_counts=True)
            out[y, x], l2[y, x] = u[cnt.argmax()][:4], int(round(u[cnt.argmax()][4] * 20))
    out[..., 3] = out[..., 3] > 0.5
    return out, l2


def compose(body, blab, head, hx, hy, front=None):
    """Put a small head with its eye pixel on (hx, hy); `front` marks body pixels that stay in front of it."""
    him, hlab, ex, ey = head
    out, lab = body.copy(), blab.copy()
    H, W = lab.shape
    for y, x in zip(*np.where(hlab > 0)):
        Y, X = hy + y - ey, hx + x - ex
        if 0 <= Y < H and 0 <= X < W and not (front is not None and front[Y, X] and body[Y, X, 3] > 0.5):
            out[Y, X], lab[Y, X] = him[y, x], hlab[y, x]
    return out, lab


def frames_a():
    """Every frame of the theorist as {name: (body picture, labels, ax, ay, scale, head number, eye (source), options)}."""
    ap = approved()
    heads = small_heads(ap)
    fr = {}
    # run: painted cycle. The torso stays put; the soles are nudged so that they travel evenly (no sliding), the body sinks on the weight frame
    cyc, p = cells("run_a2", 4, 2)
    S = 0.127
    for i, f in enumerate(cyc):
        dx, dy = find_shift(cyc[0], f, (p + 305, p + 30, p + 400, p + 130))
        g = f.copy()
        g[polygon(f.shape, [(p + x + dx, p + y + dy) for x, y in ERASE])] = 0
        lab = label_a(g, (0.38, 0.47), [(p + x, p + y) for x, y in FAR[i]], no_legs=[(p, p - 60), (p + 480, p - 60), (p + 480, p + 225), (p + 250, p + 235), (p, p + 330)],
                      legs=[(p + x, p + y) for x, y in NEAR[i]])
        foot = box(f)[3]
        g, lab = warp(g, lab, p + 262 + dy, foot, (0, 30, -30, 0)[i % 4], (0, 8, 0, 0)[i % 4])
        lift = (8, 0, 0, 8)[i % 4]
        fr[f"run{i}"] = (g, lab, p + 232 + dx, foot + lift, S, 2, (p + 366 + dx, p + 110 + dy + (0, 8, 0, 0)[i % 4]), {})
    # approved poses that are used whole
    for name, k, ax, base, lift in (("idle", 1, 100, 559, 0), ("jump2", 3, 790, 416, 62), ("toss1", 5, 1478, 561, 0), ("hurt", 6, 1790, 561, 0)):
        f, hm, _ = ap[k]
        g = f.copy()
        g[hm] = 0
        fr[name] = (g, label_a(g, (0.31, 0.44), legs=IDLE_LEGS if name == "idle" else None), ax, base + lift, 0.13, k, HEADS[k]["eye"], {})
    # painted poses with a new head
    ps, p = cells("poses_a", 8, 2)
    S = 0.1167
    place_at = {"jump1": (198, 592, 0), "fall1": (160, 590, 0), "fall2": (190, 590, 0), "land": (172, 596, 0), "toss2": (190, 594, 0), "toss3": (205, 546, 0),
                "die1": (190, 540, 0), "die2": (180, 558, 0), "die3": (200, 558, 0), "die4": (262, 560, 0), "win1": (258, 561, 0), "win2": (205, 561, 22)}
    for name, o in POSE_A.items():
        f = ps[o["i"]]
        g = f.copy()
        g[polygon(f.shape, [(p + x, p + y) for x, y in o["off"]])] = 0
        g = solid(g, 0.5, 200)
        lab = label_a(g, o["thr"], coat=[(p + x, p + y) for x, y in o["coat"]] if "coat" in o else None)
        ax, base, lift = place_at[name]
        fr[name] = (g, lab, p + ax, p + base + lift, 0.111 if name.startswith("win") else S, o["h"], (p + o["eye"][0], p + o["eye"][1]), o)
    return fr, heads, p


# ------------------------------------------------------------------ colours
SKIN_R = ["43201b", "74402f", "a3644a", "cb8b67", "e9b48b", "fbd8b0"]
RAMPS_A = {COAT: ["0e1527", "1b2740", "273b5c", "35537c", "4a6f9b", "7199bf"], LEGS: ["33425f", "566b8d", "7b92b4", "9fb6d3", "c3d6ea", "e3eef8"],
           RED: ["4a0a14", "8f1524", "d42a3a", "ff5a5f"], SKIN: SKIN_R, WHITE: ["57483d", "8c7a68", "bfad93", "e3d4b6", "f7efda", "ffffff"]}
# brightness range of each material in the three source pictures
RANGE_A = {"ap": {COAT: (0.18, 0.50), LEGS: (0.33, 0.80), RED: (0.18, 0.52), SKIN: (0.25, 0.82), WHITE: (0.36, 0.95)},
           "run": {COAT: (0.18, 0.57), LEGS: (0.27, 0.83), RED: (0.18, 0.52), SKIN: (0.22, 0.78), WHITE: (0.32, 0.92)},
           "ps": {COAT: (0.18, 0.46), LEGS: (0.27, 0.78), RED: (0.14, 0.42), SKIN: (0.25, 0.78), WHITE: (0.30, 0.82)}}


def shrink_all(fr):
    """{name: (picture, labels)} at game size, heads still missing."""
    return {n: place_mat(f[0], f[1], f[2], f[3], f[4], CELL, ANC) for n, f in fr.items()}


def colour(im, lb, ramps, rng, pals):
    g = im
    for k in np.unique(lb):
        if k in ramps:
            g = map_ramp(g, lb, k, ramp_of(ramps[k]), *rng[k])
        elif k in pals:
            s = snap(np.dstack([im[..., :3], np.ones(im.shape[:2], np.float32)]), pals[k])
            g = np.where((lb == k)[..., None], np.dstack([s[..., :3], im[..., 3]]), g)
    return g.astype(np.float32)


def build_a(ramps=None, breathe=True):
    fr, heads, _ = frames_a()
    small = shrink_all(fr)
    ramps = ramps or RAMPS_A
    pals = {WHITE: palette([np.dstack([v[0][..., :3], (v[1] == WHITE).astype(np.float32)]) for v in small.values()], 8)}
    done = {}
    for n, (im, lb) in small.items():
        src = "run" if n.startswith("run") else ("ps" if n in POSE_A else "ap")
        g = colour(im, lb, ramps, RANGE_A[src], pals)
        _, _, ax, ay, s, hk, eye, o = fr[n]
        hx, hy = int(np.floor((eye[0] - ax) * s + ANC[0])), int(np.floor((eye[1] - ay) * s + ANC[1]))
        him, hlab, ex, ey = heads[hk]
        him, hlab = hat_on(him, hlab, ex, ey, shift=(0, o.get("slip", 0)))
        if o.get("grin"):
            for dx, dy, c in GRIN:
                him[ey + dy, ex + dx] = rgb(c) + [1]
        if o.get("quarter"):
            him, hlab = turn(him, hlab, ex, ey, 90)
        elif o.get("rot"):
            him, hlab = turn(him, hlab, ex, ey, o["rot"])
        front = None
        if "front" in o:
            m = polygon(fr[n][0].shape, [(220 + x, 220 + y) for x, y in o["front"]]).astype(np.float32)
            front = place(np.dstack([np.ones(m.shape + (3,), np.float32), m]), ax, ay, s, CELL, ANC, 0)[..., 3] > 0.5
        done[n] = compose(g, lb, (him, hlab, ex, ey), hx, hy, front) + ((hx, hy),)
    return done


def breath(im, lab, waist, up, hem=0, coat=(COAT,), hem_y=52):
    """Everything above the waist row rises by `up` pixels; the hem of the coat swings back by `hem` pixels."""
    g, l2 = im.copy(), lab.copy()
    if up:
        g[:waist - up], l2[:waist - up] = im[up:waist], lab[up:waist]
        g[waist - up:waist], l2[waist - up:waist] = im[waist - 1:waist], lab[waist - 1:waist]
    if hem:
        for y in range(hem_y, g.shape[0]):
            xs = np.where(np.isin(l2[y], coat))[0]
            if len(xs) and xs[0] > 1:
                x0 = xs[0]
                g[y, x0 - hem:x0], l2[y, x0 - hem:x0] = g[y, x0:x0 + 1], l2[y, x0:x0 + 1]
    return g, l2


def finish(im, lab, light="a9e6ff", p=0.30):
    """Clean the outline and add the thin cold light from the upper right."""
    im = lone_edges(im)
    return rim(im, light, p)


# the bunny slippers look where they are going: eye and nose pixels on the frames that show them from the side
BUNNY = {"idle": [(46, 62, 0), (49, 63, 1), (39, 62, 0), (42, 63, 1)], "run1": [(53, 63, 0), (55, 63, 1)], "run5": [(53, 63, 0), (55, 63, 1)], "run2": [(42, 63, 0), (44, 63, 1)], "run6": [(41, 63, 0), (44, 63, 1)],
         "run3": [(58, 53, 0), (61, 53, 1)], "run7": [(57, 53, 0), (60, 54, 1)], "toss1": [(56, 62, 0), (58, 63, 1)], "toss2": [(54, 62, 0), (57, 63, 1)], "toss3": [(53, 62, 0), (56, 63, 1)], "win1": [(51, 62, 0), (54, 63, 1), (37, 62, 0), (39, 63, 1)]}


def bunny(im, n):
    for x, y, nose in BUNNY.get(n, []):
        if im[y, x, 3] > 0.5:
            im[y, x, :3] = rgb("e0787c" if nose else "2a1c20")
    return im


def sheet_a(name, ramps):
    d = build_a(ramps)
    im, lab, (hx, hy) = d["idle"]
    idle = []
    for i, (up, hem, look) in enumerate(((0, 0, 0), (1, 0, 0), (1, 1, 1), (0, 1, 1))):
        g, l2 = hat_on(im, lab, hx, hy, glint=i)
        if look:                                                    # the eyes dart back over the shoulder
            g[hy, hx], g[hy, hx + 1] = rgb("17131d") + [1], rgb("ffffff") + [1]
        idle.append(bunny(finish(*breath(g, l2, 44, up, hem)), "idle"))
    f = lambda n: bunny(finish(*d[n][:2]), n)
    an = {"idle": idle, "run": [f(f"run{i}") for i in range(8)], "jump": [f("jump1"), f("jump2")], "fall": [f("fall1"), f("fall2")], "land": [f("land")],
          "toss": [f("toss1"), f("toss2"), f("toss3")], "hurt": [f("hurt")], "die": [f(f"die{i}") for i in (1, 2, 3, 4)], "win": [f("win1"), f("win2")]}
    write(name, {k: (an[k],) + FPS[k] for k in ORDER}, CELL, ANC, 8)
    return an


GREEN = ["0c1a17", "16312a", "234c3c", "35694f", "4f8c66", "7db58a"]
if __name__ == "__main__":
    want = [a for a in sys.argv[1:] if a in "abc"] or ["a", "b", "c"]
    if "a" in want:
        sheet_a("hero_researcher", RAMPS_A)
        sheet_a("hero_lurker", {**RAMPS_A, COAT: GREEN})
    if "b" in want or "c" in want:
        import cast_heroes_bc
        for k in want:
            if k != "a":
                cast_heroes_bc.sheets(k)
