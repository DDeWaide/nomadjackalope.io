#!/usr/bin/env python3
"""Episode 7's supermarket at three in the morning (theme `market`): bg_market_far, bg_market_mid, fg_market,
tiles_market and props_market, made from four paintings (ElevenLabs flow "Doomscroller overhaul", Dec 24, 2026).

Usage: lost_a1.py <folder with far.png mid.png tiles.png props.png> [far mid fg tiles props]
  far.png    1920x640   the hall: aisles, a mezzanine office with one lit window, one red exit lamp, a wet floor
  mid.png    3840x1280  cut-outs: freezer bank, open freezer, shutter and door, wall chiller, chest freezers, cardboard, pillar, shelves, sign, tubes
  tiles.png  2880x960   the cut edge of the floor; a shelf board, two stacks of cartons, glass in boiling defrost water
  props.png  1920x640   fourteen things that stand around
Prints the places of all lamps, for engine/src/04_theme_market.js.
"""
import json
import pathlib
import sys

import numpy as np
from scipy import ndimage as ndi

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent / "tools"))
from pixelize import (BAYER, bbox, cut, from_oklab, grade, hard_alpha, load, oklab, palette, save, shrink, snap)  # noqa: E402

T = "market"
GEN = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else "/home/claude/work/gen/a1")
WANT = set(sys.argv[2:]) or {"far", "mid", "fg", "tiles", "props"}


# ---- helpers: pictures are float32 HxWx4, 0..1, straight alpha --------------------------------------------
def raw(name):
    return load(GEN / f"{name}.png")


def hexrgb(s):
    s = s.lstrip("#")
    return np.array([int(s[i:i + 2], 16) / 255 for i in (0, 2, 4)], np.float32)


def blank(w, h):
    return np.zeros((h, w, 4), np.float32)


def flip(im):
    return im[:, ::-1].copy()


def by(im, k, sharpen=0.55, ky=None):
    """Shrink by the factor k (source px per game px)."""
    return shrink(im, max(1, round(im.shape[1] / k)), max(1, round(im.shape[0] / (ky or k))), sharpen)


COLD = (0.74, 0.96, 1.08)                                               # night light on grey steel


def tone(im, light=1.0, sat=1.0, gamma=0.92, haze=0.0, col="12303c", tint=COLD):
    """Darken for its place in the depth of the hall, turn it cold, then mix in some of the air between."""
    out = grade(im, gamma, sat)
    out[..., :3] = np.clip(out[..., :3] * light * np.array(tint, np.float32), 0, 1) * (1 - haze) + hexrgb(col) * haze
    return out


def pieces(im, thr=0.5, min_area=1500, join=4):
    """The separate cut-outs of a sheet, left to right: [(x0, y0, x1, y1), image]."""
    m = im[..., 3] > thr
    lab, _ = ndi.label(ndi.binary_dilation(m, iterations=join))
    out = []
    for k, sl in enumerate(ndi.find_objects(lab), 1):
        mine = (lab[sl] == k) & m[sl]
        if mine.sum() < min_area:
            continue
        ys, xs = np.where(mine)
        y0, x0 = sl[0].start, sl[1].start
        b = (x0 + int(xs.min()), y0 + int(ys.min()), x0 + int(xs.max()) + 1, y0 + int(ys.max()) + 1)
        c = im[b[1]:b[3], b[0]:b[2]].copy()
        c[..., 3] *= lab[b[1]:b[3], b[0]:b[2]] == k
        out.append((b, c))
    return sorted(out, key=lambda q: q[0][0])


def paste(dst, im, x, y, wrap=True):
    """Alpha-over with its top left at (x, y); runs on at the other side when wrap is set."""
    H0, W0 = dst.shape[:2]
    h, w = im.shape[:2]
    x, y = int(round(x)), int(round(y))
    y0, y1 = max(0, y), min(H0, y + h)
    if y1 <= y0:
        return dst
    cols = np.arange(x, x + w)
    ok = np.ones(w, bool) if wrap else (cols >= 0) & (cols < W0)
    cx = (cols % W0)[ok]
    s, d = im[y0 - y:y1 - y][:, ok], dst[y0:y1][:, cx]
    a = s[..., 3:]
    oa = a + d[..., 3:] * (1 - a)
    rgb = (s[..., :3] * a + d[..., :3] * d[..., 3:] * (1 - a)) / np.maximum(oa, 1e-4)
    block = dst[y0:y1]
    block[:, cx] = np.dstack([rgb, oa])
    return dst


def clean(im, tol=0.05, rounds=2, need=2):
    """Lone pixels that hardly differ from their surroundings join them. Lights, glints and hard edges stay."""
    out = im.copy()
    off = [(-1, -1), (-1, 0), (-1, 1), (0, -1), (0, 1), (1, -1), (1, 0), (1, 1)]
    h, w = out.shape[:2]
    around = lambda a: np.stack([a[1 + dy:1 + dy + h, 1 + dx:1 + dx + w] for dy, dx in off])
    for _ in range(rounds):
        rgb = np.round(out[..., :3] * 255).astype(np.int64)
        key = np.where(out[..., 3] > 0.5, (rgb[..., 0] << 16) | (rgb[..., 1] << 8) | rgb[..., 2], -1)
        lab = oklab(out[..., :3])
        nb = around(np.pad(key, 1, mode="edge"))
        ln, rn = (around(np.pad(a, ((1, 1), (1, 1), (0, 0)), mode="edge")) for a in (lab, out[..., :3]))
        cnt = np.where(nb < 0, -1, np.stack([(nb == nb[k][None]).sum(0) for k in range(8)]))
        best = cnt.argmax(0)
        yy, xx = np.mgrid[:h, :w]
        far = np.linalg.norm(ln[best, yy, xx] - lab, axis=-1)
        fix = (key >= 0) & ((nb == key[None]).sum(0) < need) & (cnt.max(0) >= 3) & (far < tol)
        out[fix, :3] = rn[best, yy, xx][fix]
    return out


def finish(im, n=60, dither=0.0, tol=0.045, thr=None, pal=None):
    """Few colours, hard edges, tight clusters."""
    if thr is not None:
        im = hard_alpha(im, thr)
    im = snap(im, palette([im], n) if pal is None else pal, dither)
    if thr is not None:
        im = hard_alpha(im, 0.5)
    return clean(im, tol) if tol else im


def match_edges(im, strip=40, reach=260, soft=12):
    """Bend the colours near both ends toward each other, row by row, so a loop has no step in tone."""
    lab = oklab(im[..., :3]).astype(np.float64)
    w = lab.shape[1]
    d = ndi.gaussian_filter1d(np.median(lab[:, w - strip:], 1) - np.median(lab[:, :strip], 1), soft, axis=0, mode="nearest") / 2
    r = np.clip(1 - np.arange(w) / reach, 0, 1)
    r = r * r * (3 - 2 * r)
    lab += d[:, None] * r[None, :, None] - d[:, None] * r[::-1][None, :, None]
    out = im.copy()
    out[..., :3] = np.clip(from_oklab(lab), 0, 1)
    return out


def quilt_loop(im, overlap, feather=10):
    """Loop sideways: the last `overlap` columns lie over the first ones, cut where the two differ least."""
    h, w = im.shape[:2]
    head, tail = im[:, :overlap], im[:, w - overlap:]
    e = ((oklab(head[..., :3]) - oklab(tail[..., :3])) ** 2).sum(-1) + 0.5 * (head[..., 3] - tail[..., 3]) ** 2
    e = ndi.gaussian_filter(e, 2) + 1e-5
    e[:, :feather] += 1
    e[:, -feather:] += 1
    cost = e.copy()
    for y in range(1, h):
        p = cost[y - 1]
        cost[y] += np.minimum(np.minimum(np.r_[p[1:], 9e9], np.r_[9e9, p[:-1]]), p)
    path = np.zeros(h, int)
    path[-1] = cost[-1].argmin()
    for y in range(h - 2, -1, -1):
        lo = max(0, path[y + 1] - 1)
        path[y] = lo + cost[y, lo:min(overlap, path[y + 1] + 2)].argmin()
    k = np.clip((np.arange(overlap)[None, :] - path[:, None]) / feather * 0.5 + 0.5, 0, 1)[..., None]
    pm = lambda q: np.dstack([q[..., :3] * q[..., 3:], q[..., 3:]])
    mix = pm(tail) * (1 - k) + pm(head) * k
    mix[..., :3] /= np.maximum(mix[..., 3:], 1e-4)
    out = im[:, :w - overlap].copy()
    out[:, :overlap] = mix
    return out


# ---- the hall behind ---------------------------------------------------------------------------------------
def far():
    im = raw("far")
    sign = im[294:306, 1288:1304]                                       # the exit lamp: a plain red plate, nothing written on it
    sign[..., :3] = hexrgb("#ff5a58") * np.linspace(1.0, 0.82, 12)[:, None, None]
    im = quilt_loop(match_edges(im, 24, 150, 18), 192, 8)
    im = shrink(im, 864, 320, 0.5)
    im = grade(im, 0.9, 1.02)
    im = finish(im, 60, 0.12, 0.04)
    save(im, f"bg_{T}_far")


# ---- what stands closer: freezers, shutters, pillars; lamps and signs on the ceiling --------------------------
MW, BASE = 2610, 249                                                    # they stand a little back from the edge he runs on: seven rows of wet floor lie between
CENTRES = {"bank": (616, 340), "pair": (1546, 337), "shutter": (2401, 326), "chiller": (3392, 323), "chests": (652, 1010), "island": (1606, 996),
           "pillar": (2068, 915), "shelves": (2491, 946), "sign": (3047, 828), "tube": (3553, 775), "dead": (3551, 1005)}


def mid_pieces():
    P = pieces(raw("mid"))
    middle = lambda b: ((b[0] + b[2]) / 2, (b[1] + b[3]) / 2)
    return {n: min(P, key=lambda q: np.hypot(middle(q[0])[0] - c[0], middle(q[0])[1] - c[1]))[1] for n, c in CENTRES.items()}


def colder(im, k=1.0):
    """The painter's azure light, turned to the cyan of the hall behind."""
    out = im.copy()
    lab = oklab(im[..., :3])
    blue = np.clip((-lab[..., 2] - 0.02) / 0.06, 0, 1)[..., None] * k
    out[..., :3] = np.clip(im[..., :3] * (1 + blue * np.array([0.10, 0.06, -0.04], np.float32)), 0, 1)
    return out


def pillar_to_ceiling(p, k):
    """The painted pillar ends above its lamp; a stretch of its shaft, turned over, carries it up to the roof."""
    shaft = p[150:400, 12:146]
    top = blank(p.shape[1], 560)
    y = 560
    turn = True
    while y > 0:
        s = shaft[::-1] if turn else shaft
        h = min(y, s.shape[0])
        top[y - h:y, 12:146] = s[-h:]
        y -= h
        turn = not turn
    whole = np.concatenate([top, p[30:]], 0)
    # the joint hides under a steel band with a bolt
    band = whole[540:566, 14:145]
    band[..., :3] = band[..., :3] * 0.5 + hexrgb("#4a5c64") * np.concatenate([np.full(5, 0.95), np.linspace(0.5, 0.3, 16), np.full(5, 0.0)])[:, None, None]
    band[:, :5, :3] *= 0.1
    band[:, -5:, :3] *= 0.1
    return by(whole, k)


def hung(im, k, drop, rods):
    """A lamp or a sign on its rods, the rods carried on up to the edge of the picture. drop = its lower edge, rods = their columns in the painting."""
    s = by(im, k, 0.65)[-drop:]
    h, w = s.shape[:2]
    out = blank(w, drop)
    out[drop - h:drop] = s
    for r in rods:
        x = int(round(r / k))
        for y in range(0, drop - h + 3 if h < drop else 0):
            out[y, x - 1] = [*hexrgb("#1a262d"), 1]
            out[y, x] = [*(hexrgb("#5a7480") if y % 5 < 3 else hexrgb("#33454e")), 1]
    return out


def mid():
    Q = mid_pieces()
    dst = blank(MW, 320)
    lamps = {}
    K = {"bank": 3.85, "pair": 3.85, "shutter": 3.7, "chiller": 3.8, "chests": 4.3, "island": 4.8, "shelves": 3.8}
    rack = Q["shelves"]                                                  # slits between the uprights and the boards: dark, not open
    shut = ndi.binary_closing(rack[..., 3] > 0.5, np.ones((1, 25))) & (rack[..., 3] <= 0.5)
    rack[shut] = [*hexrgb("#0c1318"), 1]
    stand = {n: by(colder(Q[n]), k) for n, k in K.items()}
    stand["pillar"] = pillar_to_ceiling(Q["pillar"], 3.7)
    third = stand["chests"].shape[1] / 3
    stand["chests2"] = flip(stand["chests"][:, :int(round(third * 2)) + 1])
    LIGHT = {"bank": 0.74, "pair": 0.74, "shutter": 0.62, "chiller": 0.7, "chests": 0.72, "chests2": 0.72, "island": 0.6, "shelves": 0.66, "pillar": 0.66}
    #        what, x, turned over
    row = [("bank", 0, 0), ("pillar", 372, 0), ("island", 528, 0), ("shutter", 752, 0), ("chests", 1112, 0), ("pillar", 1440, 1), ("pair", 1560, 0),
           ("shelves", 1812, 0), ("chiller", 2040, 0), ("chests2", 2336, 0)]
    for n, x, fl in row:
        im = tone(flip(stand[n]) if fl else stand[n], LIGHT[n], 1.06, 0.94, 0.07, tint=(0.92, 0.95, 0.96) if n == "island" else COLD)
        if n in ("pillar", "shutter"):                                   # the light of a small lamp keeps its own colour
            src = flip(stand[n]) if fl else stand[n]
            lab = oklab(src[..., :3])
            core = ndi.binary_closing((lab[..., 1:].max(-1) > 0.09) & (np.arange(src.shape[0])[:, None] < src.shape[0] - 80), iterations=2)
            warm = core.astype(np.float32)[..., None]
            im[..., :3] = im[..., :3] * (1 - warm) + np.clip(grade(src, 0.95, 1.15)[..., :3], 0, 1) * warm
        paste(dst, im, x, BASE - im.shape[0])
        lamps.setdefault(n, []).append([x, BASE - im.shape[0], im.shape[1], im.shape[0], fl])
    # somebody was mopping. he did not finish.
    got = things()
    for n, x, h in (("mop", 1716, 45), ("wet", 1768, 31), ("wet", 700, 30)):
        im = got[n]
        im = tone(shrink(im, round(im.shape[1] * h / im.shape[0]), h, 0.6), 0.52, 0.9, 0.94, 0.08, tint=(0.95, 0.97, 0.98))
        paste(dst, im, x, BASE - h)
    # nothing may show through between their feet and the floor
    foot = dst[BASE - 9:BASE]
    under = (np.cumsum(foot[..., 3] > 0.5, 0) > 0) & (foot[..., 3] <= 0.5)
    foot[under] = [*hexrgb("#0a1a23"), 1]
    # the wet floor in front of them gives their light back
    glow = dst[96:BASE - 14, :, :3] * dst[96:BASE - 14, :, 3:]
    col = ndi.gaussian_filter1d(np.clip(glow - 0.16, 0, 1).mean(0), 4, axis=0, mode="wrap")
    solid = ndi.gaussian_filter1d((dst[BASE - 6:BASE, :, 3].max(0) > 0.5).astype(np.float32), 5, mode="wrap")
    foot = dst[BASE - 26:BASE][::-1]
    r = np.random.default_rng(7)
    n = 320 - BASE
    floor = blank(MW, n)
    streak = ndi.gaussian_filter(r.normal(size=(n, MW)), (0.45, 7), mode=("nearest", "wrap"))
    streak = np.clip(streak / streak.std() * 0.5 + 0.55, 0, 1.4)
    for y in range(n):
        shift = int(round(1.4 * np.sin(y * 1.9) + 0.8 * np.sin(y * 0.7)))
        d = y / 26
        base = np.roll(foot[min(y, 25), :, :3], shift, 0) * max(0, 0.5 - d * 0.35)
        light = np.roll(col, shift, 0).mean(1, keepdims=True) * hexrgb("#8fdcee") * (4.6 * max(0, 1 - d) ** 1.1) * streak[y][:, None]
        floor[y, :, :3] = base * solid[:, None] + light + hexrgb("#050d13") * max(0.25, 1 - y / 40)
        floor[y, :, 3] = np.maximum(solid * 1.25 - y * 0.012, np.clip((y - 5) / 13, 0, 1))
    b = np.tile(BAYER + 0.47, (n // 4 + 1, MW // 4 + 1))[:n, :MW]
    floor[..., 3] = (floor[..., 3] > 0.25 + b * 0.5).astype(np.float32)
    foot = dst[BASE - 9:BASE]                                            # and where fog hid the foot of a cabinet the floor begins a little higher
    foot[..., :3] = np.where(under[..., None], floor[0][None, :, :3] * 0.85, foot[..., :3])
    for x0, x1 in ((0, 288), (1560, 1702)):                              # no hard black line between the fog and the water
        k = np.linspace(0.3, 1.0, 7)[:, None, None]
        near = dst[BASE - 7:BASE, x0:x1]
        lit = ndi.uniform_filter1d(floor[0, x0:x1, :3], 9, axis=0)[None] * k * 0.8
        near[..., :3] = np.maximum(near[..., :3], lit)
    out = blank(MW, 320)
    out[BASE:] = floor
    paste(out, dst, 0, 0)
    dst = out
    # overhead: tubes, most of them dead, and signs that say nothing
    tube, dead, sign = colder(Q["tube"]), Q["dead"], Q["sign"]
    off = tube.copy()                                                    # the same lamp without its light, for the ones that are out or stutter
    lit = np.clip((oklab(off[..., :3])[..., 0] - 0.62) / 0.12, 0, 1)[..., None]
    off[..., :3] = off[..., :3] * (1 - lit) + hexrgb("#33444c") * lit
    up = lambda im, L: tone(im, L, 0.95, 0.94, 0.08)
    for what, x, drop, L in [("tube", 92, 41, 0.95), ("sign", 402, 60, 0.86), ("off", 620, 35, 0.62), ("dead", 1010, 58, 0.62), ("stutter", 1232, 44, 0.62), ("sign", 1500, 52, 0.84),
                             ("off", 1640, 38, 0.6), ("tube", 1878, 36, 0.95), ("dead2", 2128, 55, 0.6), ("sign", 2262, 62, 0.86), ("off", 2470, 40, 0.62)]:
        if what == "sign":
            im = hung(sign, 4.2, drop, (66, 358))
        elif what in ("dead", "dead2"):
            im = hung(flip(dead) if what == "dead2" else dead, 3.7, drop, (54, 352) if what == "dead" else (56, 354))
        else:
            im = hung(tube if what == "tube" else off, 3.7, drop, (62, 338))
        paste(dst, up(im, L), x, 0)
        lamps.setdefault(what, []).append([x, 0, im.shape[1], drop, 0])
    dst[..., :3] *= np.interp(np.arange(320), [BASE + 4, BASE + 24, 304], [1, 0.45, 0.12])[:, None, None]
    solid = hard_alpha(dst, 0.5)
    small = [cut(solid, b) for b in ((984, 112, 998, 126), (399, 106, 415, 122))]       # red and amber lamps: few pixels, so they get colours of their own
    pal = np.concatenate([palette([solid], 58)] + [palette([q], 8) for q in small])
    im = finish(dst, 0, 0.0, 0.045, thr=0.5, pal=pal)
    save(im, f"bg_{T}_mid")
    print(json.dumps(lamps))


# ---- the ground ----------------------------------------------------------------------------------------------
# the joints between the painted floor tiles, by eye and by gradient; sixteen tiles of 16 px make one loop
JOINT = [1457, 1524, 1597, 1672, 1741, 1812, 1886, 1964, 2039, 2117, 2190, 2268, 2342, 2419, 2494, 2571, 2646, 2724, 2800]
JOINT2 = [533, 612, 688, 768, 844, 923, 997, 1076, 1152, 1230, 1306, 1384, 1457, 1524, 1597, 1672, 1741, 1812, 1886]


def rows(im, cuts):
    """Average the rows between the given cuts: every game pixel row gets exactly the painted rows meant for it."""
    return np.stack([im[int(a):max(int(a) + 1, int(b))].mean(0) for a, b in zip(cuts, cuts[1:])])


def spread(*parts):
    """Row cuts from stretches (y0, y1, n rows)."""
    out = []
    for y0, y1, n in parts:
        out += list(np.linspace(y0, y1, n, endpoint=False))
    return out + [parts[-1][1]]


def floor_strip(src, joint):
    """The painted floor with every joint moved to an exact column, closed to a loop of 256 px; still full height."""
    X = np.concatenate([np.concatenate([np.linspace(a - 2.5, a + 2.5, 6, endpoint=False), np.linspace(a + 2.5, b - 2.5, 90, endpoint=False)]) for a, b in zip(joint, joint[1:])])
    lo = np.clip(np.floor(X).astype(int), 0, src.shape[1] - 2)
    f = (X - lo)[None, :, None]
    wide = src[:, lo] * (1 - f) + src[:, lo + 1] * f
    loop = quilt_loop(wide.astype(np.float32), 192, 8)
    return loop.reshape(loop.shape[0], 256, 6, 4).mean(2)


def crisp(im, k=0.5):
    """A light sharpening that wraps around the sides."""
    a = im[..., :3]
    blur = (np.roll(a, 1, 1) + np.roll(a, -1, 1) + np.concatenate([a[:1], a[:-1]]) + np.concatenate([a[1:], a[-1:]]) + 2 * a) / 6
    return np.dstack([np.clip(a + (a - blur) * k, 0, 1), im[..., 3]])


def unshear(src, y0, y1, left, right, w, cuts):
    """A thing painted in slight perspective, straightened: left(y) and right(y) become the two sides of the tile."""
    out = np.zeros((y1 - y0, w * 8, 4), np.float32)
    for y in range(y0, y1):
        X = np.linspace(left(y), right(y), w * 8)
        lo = np.floor(X).astype(int)
        f = (X - lo)[:, None]
        out[y - y0] = src[y, lo] * (1 - f) + src[y, lo + 1] * f
    out = out.reshape(y1 - y0, w, 8, 4).mean(2)
    return crisp(rows(out, [c - y0 for c in cuts]))


# splinters of freezer glass in one 32 px tile: corners x, y; the first point is the tip, the light falls on the edge that follows it
SPLINTERS = [[(9.5, 27), (6, 45), (13, 45), (12.6, 36)], [(3.2, 16), (0.4, 31), (1.6, 45), (8.4, 45), (6.6, 30)], [(28.8, 12), (23.4, 28), (22, 45), (31, 45), (31.2, 24)],
             [(15.6, 7), (12.2, 22), (11.4, 45), (21.4, 45), (20.4, 26)], [(22.6, 24), (20.2, 36), (20.6, 45), (26, 45), (25, 33)]]


def glass(img, pts, seed):
    """One sharp piece of a pane: dark and clear inside, a bright cut edge, a slanting reflection."""
    ss = 6
    h, w = img.shape[:2]
    Y, X = np.mgrid[:h * ss, :w * ss] / ss + 0.5 / ss
    inside = np.zeros(X.shape, bool)
    n = len(pts)
    for i in range(n):                                                   # even-odd rule
        (x0, y0), (x1, y1) = pts[i], pts[(i + 1) % n]
        hit = (y0 > Y) != (y1 > Y)
        inside ^= hit & (X < (x1 - x0) * (Y - y0) / ((y1 - y0) or 1e-6) + x0)

    def dist(p, q):
        (x0, y0), (x1, y1) = p, q
        L = max(1e-6, (x1 - x0) ** 2 + (y1 - y0) ** 2)
        t = np.clip(((X - x0) * (x1 - x0) + (Y - y0) * (y1 - y0)) / L, 0, 1)
        return np.hypot(X - x0 - t * (x1 - x0), Y - y0 - t * (y1 - y0))
    lit = np.minimum(dist(pts[0], pts[1]), dist(pts[1], pts[2]) + 0.35 if n > 4 else 9)
    dim = np.minimum(dist(pts[-1], pts[0]), dist(pts[-2], pts[-1]))
    k = np.clip((Y - pts[0][1]) / 34, 0, 1)[..., None]
    c = hexrgb("#1f5a70") * (1 - k) + hexrgb("#10303f") * k
    beam = (X * 1.0 + (Y + seed * 5) * 0.62) % 13
    c = c + ((beam < 2.4) * 0.20 + ((beam > 3.6) & (beam < 4.6)) * 0.11)[..., None]
    c = np.where((dim < 0.85)[..., None], hexrgb("#4fa3bd") * (1 - 0.35 * k), c)
    c = np.where((lit < 0.95)[..., None], hexrgb("#d9f8ff") * (1 - 0.42 * k), c)
    cov = inside.reshape(h, ss, w, ss).mean((1, 3))
    col = (c * inside[..., None]).reshape(h, ss, w, ss, 3).sum((1, 3)) / np.maximum(inside.reshape(h, ss, w, ss).sum((1, 3)), 1)[..., None]
    m = cov > 0.42
    img[m] = np.dstack([np.clip(col, 0, 1), np.ones(cov.shape)])[m]
    img[int(pts[0][1]), int(pts[0][0])] = [1, 1, 1, 1]


def boiling():
    """Four frames of a tile: glass splinters in defrost water that boils."""
    out = blank(128, 48)
    r = np.random.default_rng(12)
    wave = [ndi.gaussian_filter(r.normal(size=(12, 32)), (0.7, 1.7), mode="wrap") for _ in range(4)]
    for f in range(4):
        t = blank(32, 48)
        for i, q in enumerate(SPLINTERS):
            glass(t, q, i)
        # water: dark below, foam on top, bubbles that grow, burst and leave a ring
        w = wave[f] / wave[f].std()
        for y in range(36, 48):
            for x in range(32):
                line = 38 + (1 if w[0, x] > 0.6 else 0) - (1 if w[0, x] < -0.8 else 0)
                if y < line:
                    continue
                k = (y - line) / 9
                c = hexrgb("#4fb9d0") * (1 - k) + hexrgb("#123f50") * k
                if y == line:
                    c = hexrgb("#dff8ff")
                elif w[y - 36, x] > 1.1:
                    c = c * 0.45 + hexrgb("#c9f2fb") * 0.5
                elif w[y - 36, x] < -0.8:
                    c = c * 0.6
                t[y, x] = [*np.clip(c, 0, 1), 1]
        for bx, ph in ((3, 0), (10, 2), (16, 1), (22, 3), (29, 1)):
            q = (f + ph) % 4
            dots = {0: [(0, 38)], 1: [(0, 37), (1, 37), (0, 38), (1, 38)], 2: [(0, 35), (1, 35), (-1, 36), (2, 36), (0, 37), (1, 37)], 3: [(-2, 34), (3, 34), (0, 32)]}[q]
            for dx, y in dots:
                t[y, (bx + dx) % 32] = [*hexrgb("#f4feff" if y < 36 or q == 1 else "#9fe9f7"), 1]
        out[:, f * 32:f * 32 + 32] = t
    return out


def side(k, pal):
    """The steel corner where the floor breaks off: lit on the left, in shadow on the right; it repeats downward."""
    f = blank(16, 32)
    r = np.random.default_rng(5)
    steel = ["#a9cfdb", "#6d8c99", "#445a66", "#33454f", "#22303a", "#0a1218"]
    for y in range(32):
        for x, c in enumerate(steel):
            c = hexrgb(c) * (0.9 + 0.12 * r.random()) * (1 if k == 0 else 0.62)
            f[y, x] = [*np.clip(c, 0, 1), 1]
    for y in (5, 21):                                                    # rivets
        f[y, 2, :3] = hexrgb("#c4e3ec") * (1 if k == 0 else 0.6)
        f[y + 1, 2, :3] = hexrgb("#121c22")
    for y, n in ((9, 7), (26, 4)):                                        # water that runs down
        for i in range(n):
            f[(y + i) % 32, 3, :3] = hexrgb("#4fb0c9") * (1.0 - i * 0.06) * (1 if k == 0 else 0.75)
    f = hard_alpha(snap(f, pal), 0.5)
    return f if k == 0 else flip(f)


def tiles():
    src = raw("tiles")
    # rail, two rows of floor tiles with a crisp joint between them, a beam of concrete
    a = floor_strip(src, JOINT)
    top = crisp(rows(a, spread((96, 101, 1), (101, 119, 2), (119, 135, 3), (139, 203, 10), (203, 207, 1), (208, 269, 9), (269, 274, 1), (275, 308, 5))), 0.45)
    ink = np.concatenate([np.linspace(0.92, 0.74, 3), np.linspace(0.72, 0.6, 3), np.linspace(0.64, 0.52, 10), [0.42], np.linspace(0.5, 0.38, 9), [0.35], np.linspace(0.62, 0.48, 5)])
    top[..., :3] *= ink[:, None, None] * np.array([0.88, 1.0, 1.06], np.float32)
    lab = oklab(top[..., :3])
    body = np.arange(32)[:, None] >= 6
    lab[..., 0] = np.where(body, 0.30 + (lab[..., 0] - 0.30) * 0.82, lab[..., 0])                       # pale and dark tiles come a little closer to each other
    top[..., :3] = np.clip(from_oklab(lab), 0, 1)
    # under it: tray, frosted pipe and brackets, then concrete that sinks away; two more runs of pipes deep in the dark
    b = np.roll(floor_strip(src, JOINT2), 96, 1)
    run = lambda im: crisp(rows(im, spread((310, 342, 5), (342, 388, 9), (388, 464, 14))), 0.5)
    r = np.random.default_rng(3)
    grain = ndi.gaussian_filter(r.normal(size=(96, 256)), (0.8, 1.6), mode=("nearest", "wrap"))
    grain = grain / grain.std()
    fill = np.ones((96, 256, 4), np.float32)
    fill[..., :3] = hexrgb("#101a21") * np.interp(np.arange(96), [0, 30, 60, 95], [1.15, 0.85, 0.55, 0.3])[:, None, None] * (1 + 0.10 * grain[..., None])
    one, two = run(a), run(b)
    fill[:28, :, :3] = one[..., :3] * np.interp(np.arange(28), [0, 13, 14, 27], [0.62, 0.6, 0.55, 0.32])[:, None, None] * np.array([0.86, 1.0, 1.08], np.float32)
    for y, im, k in ((44, two, 0.27), (74, np.roll(one, 131, 1), 0.15)):
        fill[y:y + 14, :, :3] = np.maximum(fill[y:y + 14, :, :3] * 0.6, im[:14, :, :3] * k * np.array([0.8, 1.0, 1.1], np.float32))
    for x in (38, 121, 209):                                             # joints in the concrete
        fill[29:43, x, :3] *= 0.5
        fill[29:43, x + 1, :3] *= 1.35
        fill[59:73, x - 24, :3] *= 0.5
    # what lies on the wet floor: crumbs of ice, a blank price tag, a film of water that catches light
    over = blank(256, 16)
    for x, art in ((14, ["wc", "ct"]), (41, [".w.", "wct"]), (77, ["pppp", "qqqq"]), (118, ["wc"]), (133, [".wc", "wct"]), (170, ["w"]), (196, ["cw.", "tcw"]), (229, ["wct"]), (247, ["w"])):
        for j, line in enumerate(art):
            for i, c in enumerate(line):
                if c != ".":
                    over[16 - len(art) + j, (x + i) % 256] = [*hexrgb({"w": "#dff8ff", "c": "#8fd3e4", "t": "#3d7f94", "p": "#cfc9a8", "q": "#8b8770"}[c]), 1]
    # shelf boards: surface, front with its price rail, brackets
    g = src.copy()
    cuts = spread((706, 712, 1), (712, 734, 2), (735, 766, 5), (767, 841, 12))
    lean = lambda y: max(0, 735 - y) / 29
    cell = lambda xa, xb, d: unshear(g, 706, 841, lambda y: xa + d * lean(y), lambda y: xb + d * lean(y), 32, cuts)
    L, A, B, Rr = cell(46, 236, 60), cell(236, 427, 55), cell(427, 617, 50), cell(840, 1030, 41)
    one_ = np.concatenate([L[:, :11], Rr[:, 11:]], 1)
    one_[8:, 11:16] = L[8:, 11:16]
    row = blank(256, 32)
    for i, c in enumerate((L, A, B, Rr, one_)):
        c = c.copy()
        c[0, :, :3] = np.clip(c[0, :, :3] * 0.5 + hexrgb("#d6f0f7") * 0.5, 0, 1)
        c[:8, :, 3] = 1
        c[:3, :, :3] *= 0.95
        c[3:, :, :3] *= np.array([0.86, 0.98, 1.05], np.float32) * 0.86
        row[8:8 + c.shape[0], i * 32:i * 32 + 32] = c
    # cartons that thaw, and cartons that give way
    s1 = unshear(src, 577, 828, lambda y: 1160 + max(0, 630 - y), lambda y: 1473, 32, spread((577, 628, 5), (628, 828, 18)))
    s2 = unshear(src, 575, 842, lambda y: 1653 + max(0, 625 - y) * 1.05, lambda y: 1973 + (y - 575) * 0.155, 32, spread((575, 624, 5), (624, 842, 18)))
    for i, c in ((5, s1), (6, s2)):
        c = grade(c, 1.0, 1.02)
        c[..., :3] *= np.array([0.86, 0.9, 0.95], np.float32) * np.interp(np.arange(23), [0, 4, 22], [1.0, 0.92, 0.66])[:, None, None]
        c[:, :1, :3] *= 0.45
        c[:, -1:, :3] *= 0.45
        c[-1:, :, :3] *= 0.4
        row[8:31, i * 32:i * 32 + 32] = c
    row = hard_alpha(row, 0.45)
    haz = boiling()
    top = np.dstack([top[..., :3], np.ones(top.shape[:2], np.float32)])
    body = np.concatenate([top, fill], 0)
    body[..., :3] = np.clip(body[..., :3], 0, 1)
    pal = np.concatenate([palette([body], 34), palette([row[:, :160]], 10), palette([row[:, 160:224]], 14), palette([haz], 14)])
    out = blank(256, 224)
    out[:16] = hard_alpha(snap(over, pal), 0.5)
    out[16:144] = clean(snap(body, pal), 0.045)
    out[16:144, :, 3] = 1
    out[144:176] = clean(hard_alpha(snap(row, pal), 0.5), 0.04)
    out[176:224, :128] = hard_alpha(snap(haz, pal), 0.5)
    out[192:224, 128:144], out[192:224, 144:160] = side(0, pal), side(1, pal)
    save(out, f"tiles_{T}")
    lum = lambda y0, y1: float(out[y0:y1, :, :3].mean())
    print("ROW_FALL", [round(max(0, 1 - lum(48 + k * 32 + 27, 80 + k * 32) / max(1e-4, lum(48 + k * 32, 48 + k * 32 + 5))), 2) for k in range(3)])


# ---- set dressing ------------------------------------------------------------------------------------------------
PROPS = [("cooler", (178, 193), 104, 3), ("lamp", (412, 216), 86, 0), ("kiosk", (638, 195), 96, 0), ("ladder", (863, 224), 92, 0), ("display", (1126, 208), 88, 0),
         ("crates", (1363, 241), 66, 0), ("pallet", (1662, 238), 66, 0), ("mop", (140, 502), 56, 0), ("wet", (318, 542), 38, 0), ("baskets", (497, 544), 37, 0),
         ("compressor", (778, 523), 52, 4), ("tube", (1120, 562), 24, 4), ("box", (1433, 556), 31, 4), ("rocket", (1749, 510), 58, 0)]


def things():
    """Name -> cut-out, by where its middle lies in the painting."""
    P = pieces(raw("props"), 0.5, 600, 3)
    return {n: min(P, key=lambda q: abs((q[0][0] + q[0][2]) / 2 - c[0]) + abs((q[0][1] + q[0][3]) / 2 - c[1]))[1] for n, c, _, _ in PROPS}


def tins(Q):
    """The pyramid of tins alone, without the cardboard to its left."""
    im = Q["island"][76:229, 300:480].copy()
    for y0, y1, x in ((0, 50, 46), (50, 80, 34), (80, 102, 25), (102, 153, 4)):
        im[y0:y1, :x, 3] = 0
    return cut(im, bbox(im, 0.5))


def rack(Q):
    """A wall of the level is a shelf: five tiles by five, one board to a tile, better stocked than the painted one.
    Cells 32 px: first and last column carry the uprights, first and last row the top board and the foot."""
    base = Q["shelves"].copy()
    base[(ndi.binary_closing(base[..., 3] > 0.5, np.ones((1, 25)))) & (base[..., 3] <= 0.5)] = [*hexrgb("#0c1318"), 1]
    crate, small, cans = Q["island"][231:384, 3:257], Q["island"][231:384, 263:450], tins(Q)
    a, b = base.copy(), flip(base)

    def put(dst, im, h, x, floor):
        paste(dst, shrink(im, round(im.shape[1] * h / im.shape[0]), h, 0.4), x, floor - h, False)
    put(a, cans, 74, 178, 142); put(a, small, 66, 268, 142)
    put(a, crate, 76, 186, 246)
    put(a, small, 80, 168, 358); put(a, cans, 60, 262, 358)
    put(b, cans, 76, 186, 246); put(b, small, 70, 268, 246)
    put(a, crate, 88, 178, 476); put(a, cans, 78, 344, 476)
    out = blank(160, 160)
    for r, (im, y0, y1) in enumerate(((a, 41, 141), (a, 141, 245), (a, 245, 357), (b, 141, 245), (a, 357, 498))):
        q = shrink(im[y0:y1], 160, 32, 0.6)
        q[..., 3] = 1
        out[r * 32:r * 32 + 32] = q
    out = tone(out, 0.86, 1.0, 0.94, tint=(0.84, 0.98, 1.05))
    out[0, :, :3] = hexrgb("#a9cfdb")                                     # the board he walks on is as bright as the floor's edge
    out[1, :, :3] = out[1, :, :3] * 0.5 + hexrgb("#7da5b3") * 0.5
    return out


def props():
    got, Q = things(), mid_pieces()
    calm = {"cooler": 0.74, "mop": 0.82, "wet": 0.78, "baskets": 1.12, "display": 0.84, "pallet": 0.86, "box": 0.9, "ladder": 0.8, "crates": 0.92, "rocket": 0.9, "kiosk": 0.92}
    items = []
    for n, _, h, sink in PROPS:
        im = got[n]
        s = shrink(im, round(im.shape[1] * h / im.shape[0]), h, 0.65)
        s = tone(s, calm.get(n, 1.0), 1.04, 0.94, tint=(0.94, 1.0, 1.02))
        items.append((n, s, sink))                                       # sink: rows of puddle that vanish behind the edge of the floor
    chest = Q["chests"][:, 395:795]
    items.append(("chest", tone(by(colder(chest), 5.0, 0.65), 0.78, 1.05, 0.94, tint=(0.9, 1.0, 1.04)), 0))
    items.append(("tins", tone(by(tins(Q), 4.4, 0.65), 1.0, 0.9, 0.9, tint=(0.95, 1.0, 1.0)), 0))
    items.append(("rack", rack(Q), 0))                                    # not a prop: the theme file builds high walls from it
    ims = [hard_alpha(i[1], 0.45) for i in items]
    pal = palette(ims, 68)
    done = {}
    for (n, _, sink), im in zip(items, ims):
        q = clean(hard_alpha(snap(im, pal), 0.5), 0.045)
        q = cut(q, bbox(q, 0.5))
        done[n] = (q, sink)
    x = y = shelf = 0
    place = {}
    for n in sorted(done, key=lambda k: -done[k][0].shape[0]):
        h, w = done[n][0].shape[:2]
        if x + w > 512:
            x, y, shelf = 0, y + shelf + 2, 0
        place[n] = (x, y)
        x, shelf = x + w + 2, max(shelf, h)
    sheet = blank(512, y + shelf)
    meta = {}
    for n, (q, sink) in done.items():
        X, Y = place[n]
        h, w = q.shape[:2]
        sheet[Y:Y + h, X:X + w] = q
        meta[n] = [X, Y, w, h, w // 2, h - sink]
    save(sheet[:, :max(m[0] + m[2] for m in meta.values())], f"props_{T}", {"type": "parts", "parts": meta})


# ---- close to the glass: almost black, out of focus -----------------------------------------------------------------
def fg():
    FW = 1560
    dst = blank(FW, 320)
    got, Q = things(), mid_pieces()

    def shape(im, h, k=0.5):
        s = shrink(im, round(im.shape[1] * h / im.shape[0]), h, 0.3)
        s[..., :3] = grade(s, 1.1, 0.7)[..., :3] * k * np.array([0.5, 0.8, 1.0], np.float32)
        return s
    # a curtain of plastic strips, as they hang before a cold store
    r = np.random.default_rng(8)

    def curtain(x0, n):
        x = x0
        for i in range(n):
            w, h = int(r.integers(8, 12)), int(r.integers(11, 29))
            for y in range(h):
                sway = int(round(np.sin(y * 0.07 + i) * 1.2))
                for j in range(w):
                    c = hexrgb("#0a1a22") if 0 < j < w - 1 else hexrgb("#16323d")
                    if j == 2 or (j == w - 3 and y % 7 < 4):
                        c = hexrgb("#12303c")
                    if y > h - 4:
                        c = hexrgb("#1a3c49")
                    dst[y, (x + j + sway) % FW] = [*c, 1]
            x += w + int(r.integers(0, 3))
    curtain(96, 6)
    curtain(918, 8)
    # two slack cables
    for x0, x1, y0, sag in ((420, 640, -3, 26), (1010, 1240, -2, 34)):
        for x in range(x0, x1):
            y = int(round(y0 + sag * np.sin((x - x0) / (x1 - x0) * np.pi)))
            for d, c in enumerate(("#16303b", "#0a161d", "#070f14")):
                if 0 <= y + d < 60:
                    dst[y + d, x] = [*hexrgb(c), 1]
    # a sprinkler pipe with its heads
    for x0, x1, y in ((640, 900, 7), (1240, 1560, 11), (0, 60, 11)):
        for x in range(x0, x1):
            for d, c in enumerate(("#1c3641", "#0d1d25", "#0a161d", "#060e13")):
                dst[y + d, x % FW] = [*hexrgb(c), 1]
        for x in range(x0 + 40, x1 - 10, 92):
            for d in range(9):
                w = 1 if d < 5 else (3 if d < 7 else 5)
                dst[y + 4 + d, x - w // 2:x + w // 2 + 1] = [*hexrgb("#0d2029"), 1]
    # along the lower edge: the tops of what stands in front of him
    for n, x, h, up, fl in (("baskets", 236, 62, 42, 0), ("pallet", 560, 86, 40, 0), ("tins", 812, 62, 46, 0), ("box", 1010, 58, 36, 1), ("baskets", 1160, 56, 34, 1), ("crates", 1392, 98, 48, 0)):
        im = tins(Q) if n == "tins" else got[n]
        s = shape(flip(im) if fl else im, h, 0.42)
        L = s[..., :3].mean(-1, keepdims=True)
        s = hard_alpha(s, 0.5)
        s[..., :3] = hexrgb("#040a0e") + np.clip(L - 0.05, 0, 0.12) * hexrgb("#5f93a8")      # almost only an outline,
        edge = (s[..., 3] > 0.5) & ~np.pad(s[..., 3] > 0.5, ((1, 0), (0, 0)))[:-1]            # with the light of the freezers on its upper edge
        s[edge, :3] = hexrgb("#1c3f4c")
        s[np.pad(edge, ((1, 0), (0, 0)))[:-1] & ~edge, :3] = hexrgb("#0c1f28")
        paste(dst, s, x, 320 - up)
    dst[60:270] = 0
    im = finish(dst, 10, 0, 0.08, thr=0.5)
    save(im, f"fg_{T}")


for name, job in (("far", far), ("mid", mid), ("fg", fg), ("tiles", tiles), ("props", props)):
    if name in WANT:
        job()
