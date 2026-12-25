#!/usr/bin/env python3
"""Two boss rooms of the lost tapes, put together from ONE painting:

  arena_eyes      episode 008, level 3: a control room, nine screens in steel frames, cables like veins, one magenta lamp
  arena_gatehall  episode 009, level 3: a departure hall at night under a black split-flap board, planes in the fog

Run with names to rebuild only some: lost_a6.py eyes gatehall tiles

The painting (2880x960, both rooms side by side, 60 credits) is not in the repo. It lives in $DS_GEN_A6 (default
/home/claude/work/gen/a6/arenas.png) and in the ElevenLabs flow 6itEwJpdR17ZXVRCvYaq: model gpt-image-2.5-sunburst,
quality medium, session HudjlLpxhQlMS6OBl1qu, node v2vObX2GZnWelq7u5ABG (fetch it as scenes_sources.py says).

The painter kept the screens and the board flatter than the fight needs, and made the furniture too big for a hero of
56 px. So nothing is simply shrunk: walls, floor and ground keep their scale, the screens and the board are drawn out to
exact rectangles, and the desk, the lamp, the chair, the planes, the posts and the counter are cut out and set in smaller.
Positions in the painting are given in px of their own half (left half x 0..1423, right half x 0..1423 after the bar).
"""
import json
import os
import pathlib
import sys

import numpy as np

import scenes_lib as L

px = L.px
SRC = pathlib.Path(os.environ.get("DS_GEN_A6", "/home/claude/work/gen/a6")) / "arenas.png"
W, H = 480, 320
X, Y = L.grid()
_raw = {}


def half(k):
    if not _raw:
        im = px.load(SRC)
        _raw["l"], _raw["r"] = im[:, :1424], im[:, 1456:]
    return _raw[k].copy()


def hx(s):
    return np.array([int(s[i:i + 2], 16) / 255 for i in (0, 2, 4)], np.float32)


def pieces(points):
    """Piecewise linear map from final px to painting px: [(final, painting), ...]."""
    a, b = np.array(points, np.float64).T
    return lambda t: np.interp(t, a, b)


def warp(im, xs, ys, w=W, h=H, ss=8):
    """Rebuild with two separate maps, one per axis. ss x ss samples per final pixel."""
    fx, fy = pieces(xs), pieces(ys)
    return L.remap(im, lambda x, y: (fx(x), fy(y)), w, h, ss)


def sharp(im, k=0.45):
    return L.sharpen(im, k)


def lum(im):
    return im[..., :3] @ np.array([0.3, 0.59, 0.11], np.float32)


def over(dst, src, x, y, a=1.0):
    """Alpha-composite src on dst in place, top left at x, y."""
    h, w = src.shape[:2]
    x0, y0, x1, y1 = max(0, x), max(0, y), min(dst.shape[1], x + w), min(dst.shape[0], y + h)
    if x1 <= x0 or y1 <= y0:
        return dst
    s, d = src[y0 - y:y1 - y, x0 - x:x1 - x], dst[y0:y1, x0:x1]
    k = s[..., 3:] * a
    d[..., :3] = d[..., :3] * (1 - k) + s[..., :3] * k
    d[..., 3:] = np.maximum(d[..., 3:], k)
    return dst


def cutout(im, points, scale, box, thr=0.5, sharpen=0.5, scale_y=None):
    """A thing cut out along a polygon (painting px) and shrunk with hard edges."""
    x0, y0, x1, y1 = box
    m = L.poly([(x - x0, y - y0) for x, y in points], x1 - x0, y1 - y0)
    c = im[y0:y1, x0:x1].copy()
    c[..., 3] = m
    return px.hard_alpha(px.shrink(c, round((x1 - x0) * scale), round((y1 - y0) * (scale_y or scale)), sharpen), thr)


def rgb(im, y0, y1, x0, x1, col, a=1.0):
    im[y0:y1, x0:x1, :3] = im[y0:y1, x0:x1, :3] * (1 - a) + hx(col) * a


def noise(w, h, seed, cx, cy):
    """Smooth value noise 0..1 with cells of cx x cy px."""
    r = np.random.default_rng(seed)
    g = r.random((int(h / cy) + 3, int(w / cx) + 3)).astype(np.float32)
    ys, xs = np.arange(h) / cy, np.arange(w) / cx
    y0, x0 = ys.astype(int), xs.astype(int)
    ty, tx = (ys - y0)[:, None], (xs - x0)[None]
    ty, tx = ty * ty * (3 - 2 * ty), tx * tx * (3 - 2 * tx)
    a = g[y0][:, x0] * (1 - tx) + g[y0][:, x0 + 1] * tx
    b = g[y0 + 1][:, x0] * (1 - tx) + g[y0 + 1][:, x0 + 1] * tx
    return a * (1 - ty) + b * ty


# ---- the room with nine screens --------------------------------------------------------
SCREENS = [[98 + c * 100, 34 + r * 63, 84, 54] for r in range(3) for c in range(3)]
# outlines in the painting (left half)
LAMP = [(224, 461), (238, 461), (243, 468), (243, 474), (252, 480), (268, 497), (268, 503), (237, 515), (231, 512), (231, 480), (226, 478),
        (200, 506), (199, 514), (203, 520), (212, 557), (222, 557), (238, 561), (238, 568), (228, 572), (204, 572), (193, 568), (193, 561),
        (206, 557), (197, 521), (189, 515), (189, 508), (194, 504), (222, 473), (221, 465)]
CHAIR = [(930, 522), (1012, 522), (1018, 529), (1017, 588), (1025, 594), (1025, 605), (1018, 606), (1016, 640), (1008, 648), (966, 651), (966, 674),
         (985, 680), (1009, 684), (1015, 692), (1015, 703), (1000, 705), (996, 694), (980, 692), (986, 702), (984, 709), (970, 709), (968, 697),
         (958, 690), (940, 696), (930, 698), (928, 708), (915, 709), (913, 698), (897, 699), (896, 687), (905, 682), (938, 680), (946, 674),
         (946, 652), (918, 648), (893, 640), (889, 630), (889, 622), (897, 618), (897, 606), (885, 600), (884, 590), (895, 588), (912, 592), (918, 584), (924, 530)]


def eyes_plate():
    """The painting without what is set in anew: the lamp and the cup off the cables, the chair away from the desk."""
    s = half("l")
    for y in range(454, 543):                              # the cables run on behind the lamp: mirrored from right above it
        k = 453 - (y - 454)
        s[y, 168:281] = s[k, 168:281]
    s[540:588, 902:1034] = s[540:588, 1036:1168]           # the desk top behind the chair's back
    dark = s[588:712, 853:879]
    for i, x in enumerate(range(879, 1046)):               # the dark under the desk
        j = i % 52
        s[588:712, x] = dark[:, 25 - j if j < 26 else j - 26]
    s[683:768, 868:1046] = s[683:768, 690:868]             # and the floor in front of it
    s[505:540, 912:1024] = s[505:540, 612:724]             # the frame above it, from the monitor next door
    s[0:3, 344:376] = s[4:7, 344:376]                      # a stray stroke at the top
    return s


def lift(im, k=0.7, sat=1.2):
    """Open the shadows on OKLab lightness: the middle tones rise, black stays black, lamps stay what they are."""
    lab = px.oklab(im[..., :3])
    v = np.clip(lab[..., 0], 0, 1)
    lab[..., 0] = v * (1 + k * (1 - v) ** 2)
    lab[..., 1:] *= sat
    return np.dstack([np.clip(px.from_oklab(lab), 0, 1), im[..., 3]]).astype(np.float32)


def spots(im, box, thr, col=None, most=12):
    """Little lamps in a finished picture: [[x, y, w, h, '#rrggbb'], ...], so that the engine can let them blink."""
    x0, y0, x1, y1 = box
    v = im[y0:y1, x0:x1, :3].max(-1)
    todo, out = v > thr, []
    while todo.any() and len(out) < most:
        ys, xs = np.where(todo)
        y, x = ys[0], xs[0]
        w = h = 1
        while x + w < todo.shape[1] and todo[y, x + w]:
            w += 1
        while y + h < todo.shape[0] and todo[y + h, x:x + w].all():
            h += 1
        todo[y:y + h, x:x + w] = False
        c = (im[y0 + y:y0 + y + h, x0 + x:x0 + x + w, :3].reshape(-1, 3).max(0) * 255).astype(int)
        out.append([int(x0 + x), int(y0 + y), int(w), int(h), col or "#%02x%02x%02x" % tuple(c)])
    return out


def glass(im, r):
    """A dead tube: near black, a shade under the upper edge, the ghost of a reflection across it."""
    x, y, w, h = r
    im[y:y + h, x:x + w, :3] = hx("08070e")
    yy, xx = np.mgrid[0:h, 0:w]
    d = xx + yy * 0.8
    for a, b in ((14, 30), (34, 38)):
        im[y:y + h, x:x + w, :3][(d >= a) & (d < b) & (yy > 1) & (yy < h * 0.62)] = hx("0d0b15")
    im[y, x:x + w, :3] = im[y:y + h, x, :3] = hx("040308")
    im[y + h - 1, x + 1:x + w, :3] = hx("120f1b")
    im[y + 1:y + h, x + w - 1, :3] = hx("0e0c17")


def frame(im, r, glow, seed):
    """The steel round one screen, 6 px at the sides and 4 above and below: plain plate, clean lit edges.
    glow(x, y) says how much of the magenta lamp a spot gets. The light comes from above, so each row is a little darker."""
    x, y, w, h = r
    X0, X1, Y0, Y1 = x - 6, x + w + 5, y - 4, y + h + 3
    dim = 1.06 - 0.13 * ((y - 34) / 63)

    def put(xa, xb, ya, yb, col, lamp):
        yy, xx = np.mgrid[ya:yb, xa:xb]
        k = np.clip(glow(xx, yy), 0, 1)[..., None] * lamp
        k = np.round(k * 6) / 6                            # in steps, or it would not be pixel art
        im[ya:yb, xa:xb, :3] = hx(col) * dim * (1 - k) + hx("ff6fb4") * k
    put(X0, X1 + 1, Y0, Y1 + 1, "2b2633", 0.10)
    put(X0 + 1, X1, Y0 + 1, Y1, "322c3b", 0.12)
    r2 = np.random.default_rng(40 + seed)
    for _ in range(26):                                    # scuffs in the paint
        cx, cy, n = int(r2.integers(X0 + 1, X1 - 3)), int(r2.integers(Y0 + 1, Y1)), int(r2.integers(1, 4))
        put(cx, cx + n, cy, cy + 1, "3d3648" if r2.random() < 0.6 else "26212d", 0.12)
    put(X0, X1 + 1, Y0, Y0 + 1, "7f7393", 0.45)            # lit from above
    put(X0, X0 + 1, Y0, Y1 + 1, "6b5a72", 0.75)
    put(X1, X1 + 1, Y0 + 1, Y1 + 1, "14111a", 0.0)
    put(X0, X1 + 1, Y1, Y1 + 1, "110e17", 0.25)
    put(X0 + 4, X1 - 3, Y0 + 3, Y0 + 4, "0a080f", 0.0)     # the lip round the glass
    put(X0 + 5, X0 + 6, Y0 + 3, Y1 - 2, "0a080f", 0.0)
    put(X0 + 4, X0 + 5, Y0 + 3, Y1 - 2, "4c4257", 0.45)
    put(X0 + 4, X1 - 3, Y1 - 3, Y1 - 2, "61546f", 0.65)
    put(X1 - 5, X1 - 4, Y0 + 4, Y1 - 3, "544962", 0.40)
    for cx, cy in ((X0 + 2, Y0 + 2), (X1 - 2, Y0 + 2), (X0 + 2, Y1 - 1), (X1 - 2, Y1 - 1)):
        im[cy, cx, :3] = hx("8d82a0")                      # screws
        im[cy, cx + 1, :3] = hx("16121d")
    for i in range(9):                                     # a vent, two buttons, the standby light
        im[Y1 - 1, X0 + 12 + i, :3] = hx("15121b" if i % 2 else "3d3548")
    im[Y1 - 1, X1 - 17, :3] = im[Y1 - 1, X1 - 14, :3] = hx("6e6480")
    im[Y1 - 1, X1 - 10, :3], im[Y1 - 1, X1 - 9, :3] = hx("d2608f"), hx("5a2440")


def eyes():
    raw, s = half("l"), eyes_plate()
    # side walls and gutters: the cables run downward anyway, so they are drawn out until they reach the lower desk
    ys = [(0, 0), (30, 22), (34, 40), (88, 162), (92, 183), (93, 194), (97, 212), (151, 334), (155, 356), (156, 365), (160, 383), (214, 505), (219, 527),
          (220, 540), (228, 572), (231, 588), (248, 683), (249, 726), (256, 767), (257, 771), (320, 960)]
    side = [(0, 0), (220, 540), (228, 572), (231, 588), (248, 683), (249, 726), (256, 767), (257, 771), (320, 960)]
    xs = [(0, 0), (92, 281), (98, 304), (182, 536), (188, 558), (192, 581), (198, 604), (282, 836), (288, 858), (292, 881), (298, 904), (382, 1134), (388, 1158), (480, 1424)]
    im, wall = warp(s, xs, ys), warp(s, xs, side)
    at_side = (X < 92) | (X >= 388)
    im = np.where(at_side[..., None], wall, im)
    im = lift(sharp(im), 0.92, 1.18)
    # violet haze: it hangs in the room, so it lies over the walls and thins out toward the middle, where he fights
    drift = 0.4 + 0.6 * noise(W, H, 5, 70, 22)
    ends = np.clip(np.abs(X - 240) / 240, 0, 1) ** 2
    fog = (0.002 + 0.013 * ends * np.exp(-((Y - 212) / 34) ** 2) + 0.007 * np.exp(-Y / 22)) * drift * (Y < 256)
    im = L.add_light(im, fog.astype(np.float32), "#8a5cff")
    im = L.add_light(im, (0.075 * np.exp(-(((X - 86) / 26) ** 2 + ((Y - 212) / 17) ** 2)) * (Y < 229)).astype(np.float32), "#ff4fa0")
    im = L.add_light(im, (0.022 * np.exp(-(((X - 82) / 40) ** 2 + ((Y - 236) / 20) ** 2)) * (Y < 256)).astype(np.float32), "#ff4fa0")
    wall_light = sum(np.exp(-(((X - c) / 38) ** 2)) for c in (140, 240, 340)) * np.where(Y < 229, 0.9, 0.35) * np.exp(-((Y - 224) / 14.0) ** 2) * (Y >= 219) * (Y < 256)
    im = L.add_light(im, (0.016 * wall_light).astype(np.float32), "#8fa0ff")
    # the furniture, at the size it has next to him
    lamp = px.outline(lift(sharp(cutout(raw, LAMP, 0.25, (184, 456, 276, 576), thr=0.3), 0.2), 1.25, 1.1), "07050c")
    chair = px.outline(lift(sharp(cutout(raw, CHAIR, 0.2, (880, 516, 1032, 714)), 0.2), 0.95, 1.5), "07050c")
    # the cables: smoothed along their length, so that the palette does not fray them
    soft = im.copy()
    soft[1:-1, :, :3] = (im[:-2, :, :3] + 2 * im[1:-1, :, :3] + im[2:, :, :3]) / 4
    cab = (((X >= 28) & (X < 92)) | ((X >= 388) & (X < 453))) & (Y > 1) & (Y < 219)
    im = np.where(cab[..., None], soft, im)
    # the edge of the raised floor, and less light on what lies below it
    y = 256
    im[y, :, :3] = im[y, :, :3] * 0.25 + hx("c4bbea") * 0.75 * (0.8 + 0.2 * noise(W, 1, 9, 24, 1).T[:, :1])
    im[y + 1:, :, :3] *= np.linspace(1.0, 0.72, H - y - 1)[:, None, None]
    leds = spots(im, (0, 60, 30, 240), 0.62) + spots(im, (453, 60, 480, 247), 0.62) + spots(im, (398, 230, 416, 247), 0.5)
    for r in SCREENS:
        glass(im, r)
    pal = px.palette([im, lamp, chair], 132, 7)
    im = px.snap(im, pal, 0.05)
    lamp_at = lambda x, y: np.exp(-(((x - 84) / 40) ** 2 + ((y - 214) / 34) ** 2))
    for i, r in enumerate(SCREENS):                        # drawn last, untouched by the palette: nine times the same
        frame(im, r, lamp_at, i)
        glass(im, r)
    for x in (188, 288):                                   # two cables run down between the columns
        rgb(im, 24, 220, x, x + 4, "0b0912")
        rgb(im, 24, 220, x + 1, x + 2, "6a4f9c"), rgb(im, 24, 220, x + 2, x + 3, "33254f")
        for y in (29, 92, 155, 218):
            rgb(im, y - 1, y + 2, x, x + 4, "2f2938"), rgb(im, y - 1, y, x, x + 4, "6f6483")
    over(im, px.snap(lamp, pal), 64, 227 - lamp.shape[0] + 1)
    over(im, px.snap(chair, pal), 306, 213)
    im[..., 3] = 1
    save("arena_eyes", im, {"s%d" % i: r for i, r in enumerate(SCREENS)}, leds=leds, standby=[[r[0] + r[2] - 5, r[1] + r[3] + 2] for r in SCREENS], lamp=[86, 210])
    return im


def save(name, im, rects, **more):
    L.save(im, name, {"type": "scene", "rects": {k: [int(v) for v in r] for k, r in rects.items()}, **more})
    meta = json.loads((px.OUT / f"{name}.json").read_text())
    (px.OUT / f"{name}.json").write_text(json.dumps(meta, separators=(",", ":")), encoding="utf-8")


# ---- the departure hall ------------------------------------------------------------------
# Both are fixed: 08j_board_sim.js and 16l_boss_board.js count on them to the pixel. The clock is a box of its own, set into the lower
# edge of the board (120 x 44 with its frame), so the flaps behind it are hidden.
BOARD, CLOCK = [40, 22, 400, 150], [184, 154, 112, 36]
SILL, FLOOR = 233, 237                                     # the beam under the windows, and where the floor begins
MULLIONS = [(10, 11), (20, 25), (99, 103), (174, 178), (244, 248), (312, 317), (382, 387), (450, 455)]
PILLAR = 460
LAMPS = [40 + (x - 101) * 400 / 1210 for x in (198, 414, 616, 811, 1018, 1220)]
OUT_K = 0.24                                               # the airfield is painted smaller than the hall
DUSK = np.array([0.80, 0.84, 0.84], np.float32)            # and darker: he fights in front of it, in a blue robe
# outlines in the painting (right half)
PLANE = [(349, 418), (366, 416), (378, 420), (390, 440), (400, 454), (412, 469), (420, 481), (428, 494), (437, 500), (447, 506), (459, 510), (700, 509), (720, 510),
         (734, 512), (746, 515), (757, 521), (765, 530), (773, 539), (781, 548), (781, 556), (771, 561), (753, 565), (751, 583), (742, 583), (742, 567),
         (642, 567), (647, 562), (641, 574), (641, 583), (600, 583), (600, 575), (593, 572), (588, 567), (567, 567), (567, 583), (538, 583), (537, 567),
         (460, 566), (430, 560), (410, 554), (396, 550), (376, 542), (360, 538), (352, 531), (350, 523), (330, 518), (313, 514), (313, 512), (332, 514),
         (350, 517), (366, 514), (371, 511), (369, 503), (364, 480), (359, 455), (353, 432)]
POST = [(135, 565), (139, 562), (147, 562), (151, 566), (151, 581), (149, 583), (149, 688), (158, 690), (167, 694), (170, 697), (170, 702), (160, 706), (142, 708),
        (124, 706), (114, 703), (113, 697), (119, 693), (130, 690), (135, 688), (135, 583), (133, 580)]
COUNTER = [(1232, 489), (1236, 487), (1302, 487), (1305, 491), (1305, 534), (1302, 538), (1281, 538), (1281, 543), (1290, 548), (1424, 548), (1424, 717), (1303, 717),
           (1282, 710), (1228, 693), (1196, 693), (1165, 683), (1165, 666), (1161, 664), (1161, 562), (1157, 562), (1156, 550), (1160, 547), (1251, 547),
           (1260, 543), (1260, 538), (1234, 538), (1232, 533)]


def aircraft(src, k, flip, mist, fog):
    """One parked plane, k = final px per painted px, sunk into the mist by 0..1. Returns the picture and where its three beacons are."""
    s = src.copy()
    for a, b in ((512, 530), (720, 737)):                  # the window bars that stood in front of it
        t = np.linspace(0, 1, b - a, dtype=np.float32)[None, :, None]
        s[405:590, a:b, :3] = s[405:590, a - 2:a - 1, :3] * (1 - t) + s[405:590, b + 1:b + 2, :3] * t
    s[414:446, 346:396, :3] = s[446:478, 372:373, :3].mean((0, 1))              # beacons out: the game lights them
    s[506:512, 455:470, :3] = s[513:514, 455:470, :3]
    s[537:549, 556:578, :3] = s[550:551, 556:578, :3]
    p = cutout(s, PLANE, k, (310, 410, 786, 586), thr=0.45, sharpen=0.7)
    spots3 = [((367 - 310) * k, (419 - 410) * k), ((462 - 310) * k, (512 - 410) * k), ((566 - 310) * k, (546 - 410) * k)]
    p[..., :3] = p[..., :3] * (1 - mist) + np.array(fog, np.float32) * mist
    if flip:
        p, spots3 = p[:, ::-1], [(p.shape[1] - 1 - x, y) for x, y in spots3]
    return p, spots3


def airfield(raw, near):
    """What stands outside, in the strip of window under the board: mist, trees, planes, masts. Rows up to SILL.
    The planes also go into the near layer, half clear: so they stay dark in drifting fog, and against the sunrise of the ending."""
    rows = np.clip(605 - (234 - np.arange(H)) / OUT_K, 0, 604)
    clear = np.median(raw[:, 846:916, :3], axis=1)         # a pane with nothing in it, row by row
    clear = np.where(np.arange(960)[:, None] < 372, np.median(raw[372:392, 846:916, :3], axis=(0, 1)), clear) * DUSK
    out = np.zeros((H, W, 4), np.float32)
    out[..., 3] = 1
    out[..., :3] = np.stack([np.interp(rows, np.arange(960), clear[:, c]) for c in range(3)], -1)[:, None]
    mist = clear[530:542].mean(0)
    out[222:234, :, :3] = np.linspace(1, 0.90, 12)[:, None, None] * mist
    r = np.random.default_rng(11)
    top = 224.5 - 3.2 * noise(W, 1, 21, 17, 1)[0] - 1.8 * noise(W, 1, 22, 5, 1)[0]
    trees = (Y >= top[None]) & (Y < 228)
    out[trees, :3] = mist * 0.78
    near[trees] = 0.35
    for _ in range(46):                                    # the terminal on the far side, and the edge of the runway
        x, y = int(r.integers(0, W)), 226 + int(r.integers(0, 2))
        out[y, x, :3] = hx(["8c7c66", "7f8aa0", "a08a68"][int(r.integers(0, 3))]) * 0.9
    beacons = []
    for x, y, h in ((151, 187, 41), (71, 199, 29), (405, 190, 38)):             # light masts
        out[y:228, x, :3] = mist * 0.70
        out[y, x - 1:x + 2, :3] = hx("e9eef6")
        out = L.add_light(out, (0.30 * np.exp(-np.hypot(X - x, (Y - y) * 1.1) / (h * 0.14)) * (Y < 230)).astype(np.float32), "#b8c8e0")
    for k, flip, x, ground, m in ((0.075, True, 96, 227, 0.74), (0.075, False, 196, 227, 0.76), (0.075, False, 336, 227, 0.76), (0.13, True, 129, 229, 0.55), (0.12, False, 402, 229, 0.60),
                                  (0.17, True, 204, 230, 0.38), (0.20, True, 297, 231, 0.20), (0.24, False, 28, 232, 0.0)):
        p, lights = aircraft(raw, k, flip, m, mist)
        p[..., :3] *= 0.80 + 0.20 * m                      # the nearer, the darker
        y = ground - p.shape[0] + 1
        out[ground:ground + 2, x + 4:x + p.shape[1] - 6, :3] *= 0.80            # it stands on wet ground
        over(out, p, x, y)
        w = min(p.shape[1], W - x)
        near[y:y + p.shape[0], x:x + w] = np.maximum(near[y:y + p.shape[0], x:x + w], p[:, :w, 3] * (0.82 - 0.75 * m))
        beacons += [[int(round(x + bx)), int(round(y + by)), i, round(1 - m, 2)] for i, (bx, by) in enumerate(lights)]
    return out, beacons


def bars(im, near, bright=1.0):
    """The steel of the window: mullions, the beam at their foot. Clean columns, lit on the side of the masts."""
    for a, b in MULLIONS:
        thin = b - a < 3
        im[0:SILL, a:b, :3] = hx("111823")
        im[0:SILL, a, :3] = hx("33455c") if not thin else hx("2c3c50")
        if not thin:
            im[0:SILL, a + 1, :3] = hx("0b0f17")
            im[0:SILL, b - 1, :3] = hx("1d2836")
        near[0:SILL, a:b] = 1
    im[SILL, :, :3], im[SILL + 1:FLOOR, :, :3], im[FLOOR - 1, :, :3] = hx("42566f"), hx("121924"), hx("090c12")
    near[SILL:FLOOR] = 1


def plate(im, near, r, b, lamps=0.0):
    """A flat black board in a steel frame b px wide: r is the black, exact to the pixel."""
    x, y, w, h = r
    X0, X1, Y0, Y1 = x - b, x + w + b - 1, y - b, y + h + b - 1
    warm = lambda q: np.clip(sum(np.exp(-((q - lx) / 9.0) ** 2) for lx in LAMPS), 0, 1) * lamps

    def row(yy, xa, xb, col, k=0.0):
        q = np.round(warm(np.arange(xa, xb)) * k * 5)[:, None] / 5
        im[yy, xa:xb, :3] = hx(col) * (1 - q) + hx("ffcf94") * q
    for yy in range(Y0, Y1 + 1):
        row(yy, X0, X1 + 1, "2c343f" if yy < y else "262d37", 0.42 if yy < y else 0)
    row(Y0, X0, X1 + 1, "5d6b7e", 0.95)
    row(Y0 + 1, X0 + 1, X1, "39434f", 0.62)
    im[Y0:Y1 + 1, X0, :3], im[Y0 + 1:Y1, X0 + 1, :3] = hx("4a5666"), hx("343d49")
    im[Y0:Y1 + 1, X1, :3] = hx("12161c")
    row(Y1, X0, X1 + 1, "0c0f14"), row(Y1 - 1, X0 + 1, X1, "1c222a")
    im[y - 1:y + h + 1, x - 1, :3] = hx("6b6863")          # the lit lip, then black
    im[y - 1:y + h + 1, x + w, :3] = hx("5a5a5c")
    row(y + h, x - 1, x + w + 1, "857d71"), row(y - 1, x - 1, x + w + 1, "06080b")
    for cx in ((X0 + 2, X1 - 2) if b < 5 else (X0 + 2, X0 + 102, X0 + 205, X0 + 307, X1 - 2)):
        im[Y0 + 2, cx, :3] = im[Y1 - 2, cx, :3] = hx("7b8797")                  # rivets
    im[y:y + h, x:x + w, :3] = hx("07080b")
    near[Y0:Y1 + 1, X0:X1 + 1] = 1


def gatehall():
    raw = half("r")
    raw[771:792, 833:905] = raw[771:792, 761:833][:, ::-1]                      # a reflection had run over the edge of the floor
    near = np.zeros((H, W), np.float32)
    out, beacons = airfield(raw, near)
    # the panes above the strip keep the painted sky, without the painted board and its lamps
    bare = raw.copy()
    bare[70:380, 76:1336] = raw[70:380, 74:84].mean(1, keepdims=True)
    for x in (198, 414, 616, 811, 1018, 1220):
        bare[0:80, x - 26:x + 26] = raw[0:80, x - 40:x - 28].mean(1, keepdims=True)
    sky = L.mul(warp(bare, [(0, 0), (480, 1424)], [(0, 0), (178, 372), (234, 605), (320, 960)]), 1.0)
    sky[..., :3] *= DUSK
    im = np.where(((Y < 178))[..., None], sky, out)
    bars(im, near)
    pil = warp(raw, [(0, 0), (480, 1424)], [(0, 0), (FLOOR, 546), (320, 960)])  # the round pillar at the right
    im[:FLOOR, PILLAR:] = pil[:FLOOR, PILLAR:]
    near[:FLOOR, PILLAR:] = 1
    # floor: the painted stone without its reflections, then what really stands there, upside down
    st = raw[612:770].copy()
    st[:, :180] = st[:, 180:360]
    st[:, 1090:] = st[:, 756:1090][:, :334]
    med = np.stack([np.median(st[:, max(0, x - 90):x + 90, :3], axis=1) for x in range(0, 1424, 8)], 1).repeat(8, 1)[:, :1424]
    odd = (np.abs(lum(st) - lum(med)) > 0.05) | (st[..., 0] > st[..., 2] * 1.02)
    odd = np.pad(odd, 4)[:, :]
    odd = sum(np.roll(odd, d, 1) for d in range(-4, 5))[4:-4, 4:-4] > 0
    st[..., :3] = np.where(odd[..., None], med, st[..., :3])
    f = warp(st, [(0, 0), (480, 1424)], [(0, 0), (FLOOR, 2), (247, 128), (256, 157), (320, 157)])
    jig = np.round((noise(24, H, 31, 6, 1.0) - 0.5) * 2.4).astype(int)
    for y in range(FLOOR, 256):
        t = (y - FLOOR) / (256 - FLOOR)
        m = im[int(232 - (y - FLOOR) * 1.55), :, :3]
        m = np.roll(m, jig[y, 0], 0) * 0.5 + np.roll(m, jig[y, 1], 0) * 0.5
        k = 0.62 - 0.34 * t
        im[y, :, :3] = (f[y, :, :3] * (1 - k) + m * k) * (0.86 + 0.14 * t)
    for y, a in ((240, 0.30), (244, 0.34), (250, 0.42)):   # joints between the slabs
        im[y, :, :3] *= 1 - a
    for x0, dx in ((36, -14), (128, -9), (226, -2), (330, 5), (420, 11)):
        for y in range(FLOOR, 256):
            x = int(round(x0 + dx * (y - FLOOR) / 19))
            im[y, x, :3] *= 0.70
    r = np.random.default_rng(5)
    for x, a in ((151, 1.0), (71, 0.5), (405, 0.8)):       # the masts in the wet floor
        for y in range(FLOOR + 1, 256):
            w = int(r.integers(0, 3))
            if w:
                im[y, x - w // 2:x - w // 2 + w, :3] = im[y, x - w // 2:x - w // 2 + w, :3] * (1 - 0.42 * a) + hx("b9c6d8") * 0.42 * a
    # the cut through the floor
    g = warp(raw, [(0, 0), (480, 1424)], [(0, 0), (256, 768), (257, 772), (320, 960)])
    im[256:] = g[256:]
    im = lift(sharp(im, 0.25), 0.62, 1.10)
    im[256, :, :3] = im[256, :, :3] * 0.3 + hx("aab4c6") * 0.7 * (0.82 + 0.18 * noise(W, 1, 9, 24, 1)[0][:, None])
    im[257:, :, :3] *= np.linspace(0.95, 0.70, H - 257)[:, None, None]
    # lamps over the board, as painted: a rod, a steel shade, and the light that spills out of it
    lamp = [(-3, 0), (4, 0), (4, 37), (8, 38), (12, 41), (12, 46), (17, 62), (20, 66), (20, 78), (-20, 78), (-20, 66), (-17, 62), (-12, 46), (-12, 41), (-8, 38), (-3, 37)]
    lm = raw.copy()
    lm[..., 3] = 0
    for x in (198, 414, 616, 811, 1018, 1220):
        lm[0:78, x - 30:x + 31, 3] = L.poly([(q + 30, r) for q, r in lamp], 61, 78)
    lm = lift(sharp(warp(lm, [(0, -20), (40, 101), (440, 1311), (480, 1432)], [(0, 27.6), (17, 78), (18, 81), (320, 960)]), 0.6), 0.9, 1.15)
    lm = px.outline(px.hard_alpha(lm[:17], 0.5), "0a0e15")[1:18, 1:-1]
    over(im, lm, 0, 0)
    near[:17] = np.maximum(near[:17], lm[..., 3])
    return finish_hall(im, near, raw, beacons)


def finish_hall(im, near, raw, beacons):
    post = px.outline(lift(sharp(cutout(raw, POST, 0.22, (110, 558, 174, 711), thr=0.4), 0.3), 0.7, 1.0), "06080d")
    desk = px.outline(lift(sharp(cutout(raw, COUNTER, OUT_K, (1150, 482, 1424, 720), thr=0.45), 0.3), 0.62, 1.05), "06080d")[:, :-1]
    pal = px.palette([im, post, desk], 128, 7)
    im = px.snap(im, pal, 0.12)
    im[..., 3] = 1
    plate(im, near, BOARD, 5, 1.0)
    plate(im, near, CLOCK, 4)
    ys = 253
    for x in (47, 91):                                     # contact shadows, then the posts and the counter
        k = np.clip(1 - np.hypot((X - x) / 11, (Y - ys + 1) / 2.6), 0, 1)
        im = L.mul(im, 1 - 0.55 * k)
    k = np.clip((X - 410) / 8, 0, 1) * np.clip(1 - np.abs(Y - 253) / 3, 0, 1)
    im = L.mul(im, 1 - 0.6 * k)
    sag = lambda x0, x1, y0, d: [(x, y0 + d * (1 - ((x - (x0 + x1) / 2) / ((x1 - x0) / 2)) ** 2)) for x in range(x0, x1 + 1)]
    for pts in (sag(-34, 46, 227, 9), sag(49, 89, 227, 7)):
        for x, y in pts:
            if 0 <= x < W:
                y = int(round(y))
                for d, c in ((-1, "0a0a10"), (0, "6b3a46"), (1, "47232f"), (2, "2c151f"), (3, "0a0a10")):
                    im[y + d, x, :3] = hx(c)
                near[y - 1:y + 4, x] = 1
    for x in (47, 91):
        q = px.snap(post, pal)
        over(im, q, x - q.shape[1] // 2, ys - q.shape[0] + 1)
        over(near[..., None].repeat(4, -1), q, 0, 0)
        y0, x0 = ys - q.shape[0] + 1, x - q.shape[1] // 2
        near[y0:ys + 1, x0:x0 + q.shape[1]] = np.maximum(near[y0:ys + 1, x0:x0 + q.shape[1]], q[..., 3])
    q = px.snap(desk, pal)
    y0, x0 = 255 - q.shape[0], W - q.shape[1]
    over(im, q, x0, y0)
    near[y0:255, x0:] = np.maximum(near[y0:255, x0:], q[..., 3])
    im[..., 3] = 1
    show = [b for b in beacons if near[b[1], b[0]] < 0.95]
    save("arena_gatehall", im, {"board": BOARD, "clock": CLOCK}, beacons=show, masts=[[151, 187], [71, 199], [405, 190]], lamps=[[int(round(x)), 15] for x in LAMPS])
    n = im[:256].copy()                                    # what stands in front of the glass: the game lets fog drift behind it
    n[..., 3] = np.round(near[:256] * 16) / 16             # few steps, or it would not fit a palette
    n[..., :3] *= n[..., 3:] > 0
    L.save(n, "arena_gatehall_near")
    return im


# ---- ledges, should a floor plan ask for any ------------------------------------------------
def tiles():
    """Both rooms take the steel of the server hall in their own light: tiles_servers, recoloured hue by hue."""
    src = px.load(px.OUT / "tiles_servers.png")
    lab = px.oklab(src[..., :3])
    c, h = np.hypot(lab[..., 1], lab[..., 2]), np.arctan2(lab[..., 2], lab[..., 1])
    warm = np.cos(h - 1.0) > 0.5                           # the orange cables
    for name, cold_to, cold_c, warm_to, warm_c, lamp_to, gain in (("tiles_eyes", -1.02, 1.0, -0.18, 0.95, -0.42, 0.96), ("tiles_gatehall", -1.75, 0.55, 0.35, 0.55, 1.15, 1.0)):
        lamp = ~warm & (c > 0.085) & (lab[..., 0] > 0.5)   # the lit ends of a ledge
        to = np.where(warm, warm_to, np.where(lamp, lamp_to, cold_to))
        k = np.where(warm, warm_c, np.where(lamp, 1.15, cold_c))
        out = lab.copy()
        out[..., 0] *= gain
        out[..., 1], out[..., 2] = np.cos(to) * c * k, np.sin(to) * c * k
        im = np.dstack([np.clip(px.from_oklab(out), 0, 1), src[..., 3]]).astype(np.float32)
        top = im[152, :160, :3]                            # the line he stands on has to be found at a glance
        im[152, :160, :3] = top * 0.45 + hx("d9cdf2" if name == "tiles_eyes" else "dfe6f0") * 0.55
        if name == "tiles_eyes":                           # a thin grating without its brackets: the magenta lamp burns right under it
            q = im[144:176, :160].copy()
            im[144:176, :160] = 0
            for to_row, from_row in enumerate((8, 9, 10, 12, 13, 14, 20, 21)):
                im[152 + to_row, :160] = q[from_row]
            im[159, :160, :3] = hx("0b0912")
            im[158, :160, :3] = im[158, :160, :3] * 0.6 + hx("b04f86") * 0.4 * im[158, :160, 3:]          # its light from below
        im[..., :3] *= im[..., 3:]
        L.save(im, name)


if __name__ == "__main__":
    todo = sys.argv[1:] or ["eyes", "gatehall", "tiles"]
    for name in todo:
        globals()[name]()
