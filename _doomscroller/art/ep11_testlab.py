#!/usr/bin/env python3
"""The places of episode 011: `testlab` (level 1, what a man in a bathrobe imagines when he reads "test environment", on
Christmas Eve) and the room of the nine copies (level 3). No new painting: the anti-plague lab of episode 1 and the nine
screens of tape 008 in new light, and everything that is Christmas is painted here by code.

Usage: ep11_testlab.py [far] [mid] [fg] [tiles] [props] [bauble] [arena]        no name = all
Writes bg_testlab_far, bg_testlab_mid, fg_testlab, tiles_testlab, props_testlab, en_bauble, arena_copies to art/out.
The .json beside a layer says where its bulbs and tubes are; 04_theme_testlab.js and 04_theme_eyes.js light them.
"""
import json
import sys

import numpy as np
from scipy import ndimage as ndi

from ep10_road import OUT, P, R, art, disc, ln, rim
from lost_a3_kit import add, blank, clean, finish, from_oklab, hx, noise, oklab, paste, px, save, spline

BULBS = ["#ff4a4a", "#ffc24a", "#5fd46a", "#5aa8ff", "#ff7ad0"]


# ==== new light =======================================================================================
def hue(im):
    lab = oklab(im[..., :3])
    return lab, np.hypot(lab[..., 1], lab[..., 2]), np.degrees(np.arctan2(lab[..., 2], lab[..., 1])) % 360


def soft(x, a, b):
    k = np.clip((x - a) / (b - a), 0, 1)
    return k * k * (3 - 2 * k)


def relight(im, tubes=None, wall=(244, .032), glow=(74, 1.15), violet=(262, .62), c0=.05, c1=.085):
    """Green walls turn to slate in the cold, what glows green turns to amber, ultraviolet to moonlight. tubes: a mask of
    where the big glasses stand, so that a dark green wall is never taken for a lit one."""
    lab, c, h = hue(im)
    green = soft(h, 95, 110) * (1 - soft(h, 190, 215))
    viol = soft(h, 268, 282) * (1 - soft(h, 335, 350))
    lit = soft(c, c0, c1) * green
    if tubes is not None:
        lit = np.maximum(lit * tubes, green * tubes * soft(lab[..., 0], .2, .34))
    w, g, v = np.radians(wall[0]), np.radians(glow[0]), np.radians(violet[0])
    L = lab[..., 0]
    cw = np.minimum(c * .55 + .008, wall[1] + .02 * L)
    a = {"wall": (np.cos(w) * cw, np.sin(w) * cw), "glow": (np.cos(g) * c * glow[1], np.sin(g) * c * glow[1]), "viol": (np.cos(v) * c * violet[1], np.sin(v) * c * violet[1])}
    wa = green * (1 - lit)
    keep = np.clip(1 - wa - lit - viol, 0, 1)
    out = lab.copy()
    for i in (1, 2):
        out[..., i] = lab[..., i] * keep + a["wall"][i - 1] * wa + a["glow"][i - 1] * lit + a["viol"][i - 1] * viol
    out[..., 0] = L * (1 + .10 * lit) + .004 * wa
    return np.dstack([np.clip(from_oklab(out), 0, 1), im[..., 3]]).astype(np.float32)


def boxes(shape, rects, blur=2.0):
    m = np.zeros(shape, np.float32)
    for x0, y0, x1, y1 in rects:
        m[y0:y1, max(0, x0):x1] = 1
    return ndi.gaussian_filter(m, blur)


# ==== what somebody hung up before going home ============================================================
def string(im, pts, marks, step=11.0, wire="#1a2018", first=0, hang=2):
    """A string of lights along a soft curve. The bulbs are painted dark; the engine switches them on."""
    line, W0 = spline(pts), im.shape[1]
    for x, y in line:
        R(im, x, y, 1, 1, wire, 1, True)
        R(im, x, y + 1, 1, 1, "#05070c", .55, True)
    d = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(line, axis=0).T))])
    for k, s in enumerate(np.arange(step / 2, d[-1], step)):
        x, y = line[np.searchsorted(d, s)]
        c = (first + k) % len(BULBS)
        x, y = int(x), int(y) + 1
        R(im, x, y, 1, 1, "#3c4438", 1, True)
        R(im, x - 1, y + 1, 3, 3, hx(BULBS[c]) * .42, 1, True); R(im, x - 1, y + 1, 1, 2, hx(BULBS[c]) * .7, 1, True)
        marks.append([x % W0, y + 2, c])
    return im


def swags(im, xs, y, sag, marks, first=0, **k):
    for i in range(len(xs) - 1):
        a, b = xs[i], xs[i + 1]
        string(im, [(a, y), (a + (b - a) * .28, y + sag * .8), ((a + b) / 2, y + sag), (a + (b - a) * .72, y + sag * .8), (b, y)], marks, first=first + i * 3, **k)
        R(im, a - 1, y - 2, 3, 3, "#59616a", 1, True)


def needles(im, x, y, l, a, r, dark, mid, lit):
    """One fir twig: a dark stroke and lighter needles on its upper side."""
    for t in range(int(l)):
        px_, py = x + np.cos(a) * t, y + np.sin(a) * t
        k = t / l
        for s in (-1, 1):
            q = a + s * 1.05
            n = (1 - k * .6) * 3.2
            for j in range(int(n) + 1):
                c = lit if s * np.cos(a) < 0 and j > 0 and r.random() < .6 else (mid if r.random() < .6 else dark)
                R(im, px_ + np.cos(q) * j, py + np.sin(q) * j, 1, 1, c, 1)


def wreath(im, cx, cy, rad, r):
    for i in range(46):
        a = i / 46 * 2 * np.pi
        needles(im, cx + np.cos(a) * rad, cy + np.sin(a) * rad, 4, a + 1.2 + r.normal() * .35, r, "#0c1f18", "#1d4a30", "#3f7d4a")
    for i in range(7):
        a = i / 7 * 2 * np.pi + .3
        R(im, cx + np.cos(a) * rad - 1, cy + np.sin(a) * rad - 1, 2, 2, "#c22a34"); R(im, cx + np.cos(a) * rad - 1, cy + np.sin(a) * rad - 1, 1, 1, "#ff8a8a")
    y = cy + rad
    P(im, [(cx - 6, y - 3), (cx, y), (cx - 6, y + 3)], "#a81f2c"); P(im, [(cx + 7, y - 3), (cx, y), (cx + 7, y + 3)], "#8a1824")
    R(im, cx - 1, y - 1, 3, 3, "#e0505a"); ln(im, cx, y + 2, cx - 3, y + 8, "#a81f2c"); ln(im, cx + 1, y + 2, cx + 4, y + 8, "#8a1824")


def flake(im, cx, cy, s, col="#aebdd6", a=.8):
    """A star cut out of printer paper."""
    for k in range(6):
        t = k * np.pi / 3 + .26
        for j in range(s + 1):
            R(im, cx + np.cos(t) * j, cy + np.sin(t) * j, 1, 1, col, a, True)
        for u in (-.9, .9):
            b = s * .55
            for j in range(max(2, s // 3)):
                R(im, cx + np.cos(t) * b + np.cos(t + u) * j, cy + np.sin(t) * b + np.sin(t + u) * j, 1, 1, col, a * .9, True)


def tree(h=92, seed=5):
    """A fir no higher than he is, in a bucket. Somebody in the office meant well. Returns it and its bulbs."""
    r = np.random.default_rng(seed)
    w = int(h * .66)
    im, cx, M = blank(w, h + 16), w / 2, []
    R(im, cx - 2, h - 8, 4, 12, "#2b1c16"); R(im, cx - 2, h - 8, 1, 12, "#5a3d2a")
    for y in np.arange(10, h - 4, 2.1):                                           # from the top down, each row over the one above it
        k = (y - 8) / (h - 12)
        tier = (k * 5.2) % 1
        half = (k * .80 + .05) * w * .5 * (.62 + .42 * tier)
        for s in np.linspace(-1, 1, max(3, int(half / 1.8))):
            a = np.pi / 2 - s * 1.02 + r.normal() * .1
            l = max(3, half * (.34 + .3 * abs(s)) + 2)
            x0, sh = cx + s * half * .62, (1 - abs(s + .35)) * .5 + tier * .45
            c = ("#16382a", "#2c6140", "#64a05a") if sh > .58 else (("#0f2a22", "#1f4a34", "#3d7a48") if sh > .3 else ("#0a1c1a", "#143228", "#235038"))
            needles(im, x0, y - 2, l, a, r, *c)
    for k in np.linspace(.2, .95, 5):                                             # the string goes round it
        y, half = 8 + k * (h - 14), k * w * .38
        pts = [(cx - half, y - 3), (cx - half * .4, y + 2), (cx + half * .3, y + 2), (cx + half, y - 4)]
        for i, (x, yy) in enumerate(spline(pts)[::1]):
            if i % 3 == 0:
                R(im, x, yy, 1, 1, "#0a120e", .7)
        n = 2 + int(k * 4)
        for i in range(n):
            u = (i + .5) / n
            x, yy = cx - half + 2 * half * u, y - 3 + 5 * np.sin(u * np.pi)
            c = int(r.integers(len(BULBS)))
            R(im, x - 1, yy, 3, 3, hx(BULBS[c]) * .5); R(im, x - 1, yy, 1, 2, hx(BULBS[c]) * .85)
            M.append([int(x), int(yy) + 1, c])
    for x, y, c in ((cx - 9, h * .52, "#c22a34"), (cx + 8, h * .66, "#d8a33a"), (cx - 15, h * .8, "#4a7ac8"), (cx + 3, h * .38, "#c22a34"), (cx + 15, h * .84, "#c22a34")):
        disc(im, x, y, 3, 3, hx(c) * .8); disc(im, x - .5, y - .6, 2, 2, c); R(im, x - 2, y - 2, 1, 1, "#ffffff")
    # not a star: a small hat of foil
    P(im, [(cx, 0), (cx - 6, 11), (cx + 6, 11)], "#8d9bb4", edge="#e9f2ff"); P(im, [(cx + 1, 1), (cx + 1, 11), (cx + 6, 11)], "#5f6d88"); R(im, cx - 6, 11, 12, 1, "#c9d6ea"); ln(im, cx - 2, 5, cx, 9, "#eef6ff")
    P(im, [(cx - 9, h + 1), (cx + 9, h + 1), (cx + 7, h + 15), (cx - 7, h + 15)], "#5d6876"); P(im, [(cx - 9, h + 1), (cx - 4, h + 1), (cx - 4, h + 15), (cx - 7, h + 15)], "#8f9bab")
    R(im, cx - 10, h, 20, 2, "#aeb9c6"); R(im, cx - 9, h + 7, 18, 1, "#3d4653")
    return rim(im, "#05080c"), M


def gifts():
    im = blank(46, 30)

    def box(x, y, w, h, top, col, band):
        R(im, x, y, w, h, col); R(im, x, y, w, 4, top); R(im, x, y, 1, h, hx(top) * 1.1); R(im, x + w - 2, y, 2, h, hx(col) * .6); R(im, x, y + h - 1, w, 1, hx(col) * .5)
        R(im, x + w // 2 - 1, y, 3, h, band); R(im, x + w // 2 - 1, y, 1, h, hx(band) * 1.2)
        P(im, [(x + w / 2, y), (x + w / 2 - 6, y - 5), (x + w / 2 - 7, y - 1)], band); P(im, [(x + w / 2, y), (x + w / 2 + 6, y - 5), (x + w / 2 + 7, y - 1)], hx(band) * .8)
    box(24, 9, 19, 21, "#54708f", "#35506e", "#d8c8a0")
    box(3, 15, 21, 15, "#a33038", "#7a1e2a", "#e6d59a")
    box(17, 22, 12, 8, "#d8dce4", "#98a2b4", "#c22a34")
    return rim(im, "#05080c")


# ==== the layers ============================================================================================
def far():
    im = art("bg_lab_far")
    T = boxes(im.shape[:2], [(-9, 118, 24, 232), (56, 118, 100, 232), (264, 118, 308, 232), (396, 118, 442, 232), (631, 118, 675, 232), (845, 118, 864, 232)], 1.4)
    im = relight(im, T, wall=(246, .030), glow=(66, .80))
    im[..., :3] = np.clip(im[..., :3] * (1 - .12 * T[..., None]), 0, 1)
    for x, y, s in ((130, 118, 5), (212, 92, 7), (352, 104, 5), (474, 128, 4), (588, 98, 7), (716, 120, 5), (806, 102, 6)):
        flake(im, x, y, s, "#8fa0c0", .6)
    M = []
    swags(im, [18, 118, 240, 352, 470, 590, 706, 820, 864 + 18], 62, 9, M, step=13)
    save(finish(im, 64, tol=.03), "bg_testlab_far")
    (OUT / "bg_testlab_far.json").write_text(json.dumps({"type": "marks", "bulbs": M}, separators=(",", ":")))


def mid():
    im = art("bg_lab_mid")
    T = boxes(im.shape[:2], [(28, 42, 107, 202), (134, 42, 213, 202), (1038, 42, 1116, 202), (770, 44, 798, 92), (930, 44, 952, 82), (1222, 44, 1248, 92)], 1.4)
    im = relight(im, T, wall=(240, .026), glow=(72, 1.2), violet=(258, .6))
    a = im[..., 3].copy()
    r = np.random.default_rng(12)
    wreath(im, 366, 166, 20, r)                                                     # round the wheel of the heavy door
    for x, y, s in ((340, 62, 5), (624, 74, 6), (600, 186, 5)):
        flake(im, x, y, s, "#b6c6e0", .75)
    M = []
    swags(im, [8, 122, 232, 322, 440, 566, 660, 776, 902, 1000, 1120, 1228, 1344 + 8], 46, 17, M, step=10, first=2)
    for i, x in enumerate((748, 1212)):                                              # wound round the pillars
        for y in range(98, 236, 26):
            string(im, [(x, y), (x + 30, y + 9), (x + 60, y + 12)], M, step=12, first=i + y // 26, wire="#0c120f")
    im[..., 3] = np.maximum(a, (im[..., 3] > .5))
    save(finish(im, 72, tol=.03, thr=.5), "bg_testlab_mid")
    (OUT / "bg_testlab_mid.json").write_text(json.dumps({"type": "marks", "bulbs": M, "tubes": [[69, 122, 30, 70], [174, 122, 30, 70], [1077, 122, 30, 70]]}, separators=(",", ":")))


def fg():
    im = relight(art("fg_lab"), None, wall=(244, .02))
    M = []
    save(clean(im), "fg_testlab")


def tiles():
    im = art("tiles_lab")
    lab, c, h = hue(im)
    L = lab[..., 0]
    out = relight(im, None, wall=(242, .024), glow=(68, 1.2), c0=.035, c1=.075)
    band = np.zeros(im.shape[:2], bool)
    band[22:36, :] = True                                                             # the warning stripes of the floor
    band[154:164, :160] = True                                                        # and of the ledges
    yel = band & (h > 60) & (h < 105) & (c > .045) & (L > .3)
    dark = band & ~yel & (L < .42) & (im[..., 3] > .5)
    k = np.clip(L / .72, 0, 1)[..., None]
    out[yel, :3] = (hx("#5d6478") * (1 - k) + hx("#e4e6ee") * k)[yel]                  # candy cane: white where it was yellow
    k = np.clip(.35 + L * 1.9, 0, 1)[..., None]
    out[dark, :3] = (hx("#3c0c14") * (1 - k) + hx("#b3283a") * k)[dark]                # and red where it was black
    save(clean(finish(out, 72, tol=.03, thr=.5)), "tiles_testlab")
    meta = OUT / "tiles_lab.json"
    if meta.exists():
        (OUT / "tiles_testlab.json").write_text(meta.read_text())


def props():
    src, meta = art("props_lab"), json.loads((OUT / "props_lab.json").read_text())["parts"]
    take = {n: relight(src[y:y + h, x:x + w], None, wall=(240, .02), glow=(70, 1.15), c0=.06, c1=.1) for n, (x, y, w, h, *_) in meta.items() if n in ("crt", "trolley", "bench", "gas", "papers", "sink", "sign")}
    big, B = tree(96, 5)
    small, S = tree(58, 9)
    take.update(tree=big, sapling=small, gifts=gifts())
    W0, x, y, row, at = 420, 0, 0, 0, {}
    for n in sorted(take, key=lambda n: -take[n].shape[0]):
        h, w = take[n].shape[:2]
        if x + w > W0:
            x, y, row = 0, y + row + 2, 0
        at[n] = (x, y, w, h); x += w + 2; row = max(row, h)
    im = blank(W0, y + row)
    for n, (x, y, w, h) in at.items():
        im[y:y + h, x:x + w] = take[n]
    save(finish(im, 110, tol=.02, thr=.5), "props_testlab")
    parts = {n: [x, y, w, h, w // 2, h] for n, (x, y, w, h) in at.items()}
    # bulbs, from the foot of the prop: what the engine lights
    bulbs = {"tree": [[bx + 1 - at["tree"][2] // 2, by + 1 - at["tree"][3], c] for bx, by, c in B], "sapling": [[bx + 1 - at["sapling"][2] // 2, by + 1 - at["sapling"][3], c] for bx, by, c in S]}
    (OUT / "props_testlab.json").write_text(json.dumps({"type": "parts", "parts": parts, "bulbs": bulbs}, default=int))


def bauble():
    """The eye on a stalk of the servers, as an ornament. It turns when he turns."""
    im = art("en_orb")
    lab, c, h = hue(im)
    L, m = lab[..., 0], im[..., 3] > .5
    shell = m & (c < .05) & (L < .62)
    k = np.clip((L - .08) / .5, 0, 1)
    ramp = [hx(s) for s in ("#22050b", "#6a0f1c", "#b51f30", "#f0505a", "#ffd0c8")]
    col = np.stack([np.interp(k, np.linspace(0, 1, 5), [q[i] for q in ramp]) for i in range(3)], -1)
    edge = m & ~ndi.binary_erosion(m)
    im[shell & ~edge, :3] = col[shell & ~edge]
    for f in range(4):
        cell = m[:, f * 48:f * 48 + 48]
        ys, xs = np.where(cell)
        top = ys.min()
        cx = int(round(xs[ys < top + 3].mean())) + f * 48
        R(im, cx - 3, top - 3, 7, 4, "#6d4a14"); R(im, cx - 3, top - 3, 7, 1, "#ffe08a"); R(im, cx - 2, top - 2, 2, 3, "#e0ae48"); R(im, cx + 1, top - 2, 2, 3, "#a87a28")
        R(im, cx - 1, top - 6, 3, 1, "#e0ae48"); R(im, cx - 1, top - 6, 1, 3, "#e0ae48"); R(im, cx + 1, top - 6, 1, 3, "#a87a28")
        for y in range(max(0, top - 14), top - 6):
            R(im, cx, y, 1, 1, "#9aa6b8", .7 if y % 2 else .4)
    im[..., 3] = im[..., 3] > .5
    save(im, "en_bauble")
    (OUT / "en_bauble.json").write_text((OUT / "en_orb.json").read_text())


def arena():
    """The wall of nine screens, Christmas week: pine instead of plum, the lamp warm, a string of lights that nobody took down."""
    im, meta = art("arena_eyes"), json.loads((OUT / "arena_eyes.json").read_text())
    lab, c, h = hue(im)
    pink = soft(h, 330, 345) + (1 - soft(h, 20, 35)) * (h < 180)
    pink = np.clip(pink, 0, 1) * soft(c, .05, .09)
    out = lab.copy()
    w = np.radians(212)
    cw = np.minimum(c * .62, .045)
    out[..., 1] = np.cos(w) * cw * (1 - pink) + np.cos(np.radians(48)) * c * .95 * pink
    out[..., 2] = np.sin(w) * cw * (1 - pink) + np.sin(np.radians(48)) * c * .95 * pink
    out[..., 0] = lab[..., 0] * (1 + .05 * pink)
    im = np.dstack([np.clip(from_oklab(out), 0, 1), im[..., 3]]).astype(np.float32)
    M = []
    top = 29                                                                       # along the upper edge of the wall, over the frames, never on the glass
    swags(im, [20, 92, 190, 290, 388, 462], top - 11, 9, M, step=9)
    for x in (91, 389):
        string(im, [(x, top - 11), (x + (3 if x > 200 else -3), 80), (x, 130), (x + (4 if x > 200 else -4), 186), (x, 216)], M, step=11, first=x % 3)
    save(finish(im, 84, tol=.03), "arena_copies")
    meta["bulbs"] = M
    for q in meta["leds"]:
        q[4] = "#9dffb0"
    (OUT / "arena_copies.json").write_text(json.dumps(meta, separators=(",", ":"), default=int))


if __name__ == "__main__":
    ALL = dict(far=far, mid=mid, fg=fg, tiles=tiles, props=props, bauble=bauble, arena=arena)
    for n in sys.argv[1:] or ALL:
        ALL[n]()
        print(n, "ok", flush=True)
