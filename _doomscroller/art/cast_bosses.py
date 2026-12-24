#!/usr/bin/env python3
"""boss_coat and boss_corn (cell 136x148, feet on 68,142, facing LEFT) and what falls out of them (reveal_*).

Two painted sheets per boss. The censor bar is redrawn on every frame so that it is always a clean black rectangle with a
cold lit edge, the wandering lumps under the coat, the worried eyes and the dizzy stars are added here.
Run:  python3 cast_bosses.py [boss_coat] [boss_corn] [reveal_marmots] [reveal_corn]
"""
import sys

from cast_lib import *  # noqa: F403
from pixelize import grade

BC, BA = (136, 148), (68, 142)


def rgb(h, a=1.0):
    return np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)] + [a], np.float32)


def px(im, x, y, h):
    x, y = int(round(x)), int(round(y))
    if 0 <= x < im.shape[1] and 0 <= y < im.shape[0]:
        im[y, x] = rgb(h)


def bar(im, p, e, lit=True):
    """The censor bar from end to end, drawn at source size: black, cold light on the edge that looks up and on the end that looks right."""
    x0, y0, x1, y1, h = e
    a, b = np.array([p + x0, p + y0], float), np.array([p + x1, p + y1], float)
    u = (b - a) / np.linalg.norm(b - a)
    n = np.array([u[1], -u[0]])                                         # points up for a bar that runs left to right
    if n[1] > 0:
        n = -n
    H = h / 2

    def quad(s0, s1, t0, t1, col):
        q = [a + u * s0 + n * t0, a + u * s1 + n * t0, a + u * s1 + n * t1, a + u * s0 + n * t1]
        m = polygon(im.shape, q)
        im[m] = rgb(col)
    ln = np.linalg.norm(b - a)
    quad(0, ln, -H, H, "06050c")
    if lit:
        quad(0, ln, H - 4.2, H, "4b5680")
        quad(ln - 4.2, ln, -H, H, "7f8fc4")
        quad(ln - 12, ln, H - 4.2, H, "c3d2ff")
    return im


def bulge(im, cx, cy, r, amp):
    """Something moves under the cloth."""
    H, W = im.shape[:2]
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    dx, dy = xx - cx, yy - cy
    d = np.hypot(dx, dy) / r
    k = np.where(d < 1, 1 - amp * (1 - d * d) ** 2, 1)
    out = np.stack([ndi.map_coordinates(im[..., i], [cy + dy * k, cx + dx * k], order=1, mode="constant") for i in range(4)], -1)
    out[..., 3] = out[..., 3] > 0.5
    out[..., :3] *= out[..., 3:]
    return out.astype(np.float32)


def tilt(im, cx, cy, deg):
    return solid(paste(np.zeros_like(im), im, (cx, cy), (cx, cy), 1.0, deg))


def match(src, ref, sel):
    """Shift the cloth colour of one sheet onto the other one."""
    A = np.concatenate([oklab(f[f[..., 3] > 0.5][:, :3]) for f in src])
    B = np.concatenate([oklab(f[f[..., 3] > 0.5][:, :3]) for f in ref])
    d = B[sel(B)].mean(0) - A[sel(A)].mean(0)
    out = []
    for f in src:
        lab = oklab(f[..., :3])
        m = sel(lab.reshape(-1, 3)).reshape(lab.shape[:2])
        w = ndi.gaussian_filter(m.astype(np.float32), 1.5)[..., None]
        g = f.copy()
        g[..., :3] = np.clip(from_oklab(lab + d * w), 0, 1) * f[..., 3:]
        out.append(g.astype(np.float32))
    return out


def eyes(g, pts, look=-1, big=True):
    """Two round frightened eyes: they are the moment to hit him."""
    for k, (x, y) in enumerate(pts):
        x, y = int(round(x)), int(round(y))
        rows = ("..WW..", ".WWWW.", "WWWWWW", "WWWWWW", ".WWWW.", "..WW..") if big else (".WW.", "WWWW", "WWWW", ".WW.")
        n = len(rows)
        for j, r in enumerate(rows):
            for i, c in enumerate(r):
                if c == "W":
                    px(g, x - n // 2 + i, y - n // 2 + j, "fffbe8" if j < n - 2 else "d9d0b8")
        o = look
        for j, i in ((0, 0), (0, 1), (1, 0), (1, 1)) if big else ((0, 0),):
            px(g, x - 1 + i + o + (0 if big else 1), y - 1 + j + (0 if big else 1), "14101c")
    return g


def stars(g, cx, cy, i, rx=17, ry=5.0):
    """Three little stars circle over his hat."""
    order = sorted(range(3), key=lambda k: np.sin(2 * np.pi * (k / 3 + i / 12)))
    for k in order:                                                     # far ones first
        t = 2 * np.pi * (k / 3 + i / 12)
        x, y = int(round(cx + rx * np.cos(t))), int(round(cy + ry * np.sin(t)))
        near = np.sin(t) > -0.3
        c = ("fffbe0", "ffd35a", "f0a52c") if near else ("ffd35a", "c98a24", "8a5a18")
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            px(g, x + dx, y + dy, c[1])
            if near:
                px(g, x + 2 * dx, y + 2 * dy, c[2])
        px(g, x, y, c[0])
    return g


BOSS = {
    "boss_coat": dict(
        a="boss_coat1", b="boss_coat2", s=122 / 446, base=(460, 457, 459, 446), n=44,
        ax=(212, 207, 212, 223, 212, 205, 225, 215, 285, 245, 235, 225, 235, 240, 228, 205),
        bars=((152, 60, 220, 43, 18), (129, 60, 197, 43, 18), (153, 60, 221, 43, 18), (143, 60, 211, 43, 18), (152, 60, 220, 43, 18), (225, 32, 291, 56, 18),
              (18, 83, 86, 55, 18), (160, 60, 229, 45, 18), (248, 66, 322, 52, 18), (128, 182, 196, 148, 18), (296, 104, 364, 136, 17), (312, 113, 327, 186, 18),
              (290, 82, 362, 66, 18), (170, 184, 221, 132, 18), (196, 200, 272, 180, 19), (358, 436, 434, 418, 19)),
        wipe={12: [(355, 0), (470, 0), (470, 98), (375, 98)], 13: [(185, 40), (290, 40), (290, 112), (185, 112)]},
        eyes={10: ((313, 72), (336, 84)), 11: ((279, 81), (298, 95))},
        cloth=lambda l: (l[:, 0] > 0.35) & (l[:, 0] < 0.8) & (l[:, 2] > 0.05) & (l[:, 1] < 0.05), lumps=((190, 235, 62), (246, 300, 62), (228, 128, 52))),
    "boss_corn": dict(
        a="boss_corn1", b="boss_corn2", s=122 / 453, base=(464, 458, 467, 462), n=48,
        ax=(213, 207, 214, 240, 207, 225, 250, 235, 255, 235, 240, 245, 215, 222, 215, 240),
        bars=((158, 68, 228, 50, 17), (133, 67, 203, 49, 17), (157, 66, 227, 48, 17), (169, 65, 239, 47, 17), (150, 67, 220, 49, 17), (232, 46, 302, 66, 17),
              (54, 126, 124, 104, 17), (172, 68, 242, 50, 17), (276, 56, 346, 80, 17), (118, 162, 182, 118, 17), (255, 106, 246, 171, 23), (141, 147, 122, 214, 23),
              (290, 78, 354, 99, 20), (240, 52, 262, 118, 20), (232, 143, 268, 203, 22), (280, 442, 350, 452, 20)),
        wipe={}, eyes={10: ((270, 58), (287, 65)), 11: ((166, 89), (151, 98))},
        cloth=lambda l: (l[:, 0] > 0.3) & (l[:, 0] < 0.7) & (l[:, 2] > 0.035) & (l[:, 1] < -0.005), lumps=((200, 230, 60), (250, 270, 60), (232, 130, 52))),
}


def boss(name):
    o = BOSS[name]
    A, p = cells(o["a"], 4, 2)
    B, _ = cells(o["b"], 4, 2)
    B = match(B, A, o["cloth"])
    fr = A + B
    s = o["s"]
    src = []
    for i, f in enumerate(fr):
        f = f.copy()
        if i in o["wipe"]:
            f[polygon(f.shape, [(p + x, p + y) for x, y in o["wipe"][i]])] = 0
        if name == "boss_coat" and i == 10:                             # the painted bar still covers the eyes: take it off, the face is a black hole
            f[polygon(f.shape, [(p + x, p + y) for x, y in ((286, 44), (306, 44), (314, 56), (300, 84), (286, 70))])] = 0
            f[polygon(f.shape, [(p + x, p + y) for x, y in ((346, 126), (372, 104), (372, 134), (350, 134))])] = 0
        lab = oklab(f[..., :3])                                         # deep blacks lifted a little towards violet, so that only the bar is really black
        dark = np.clip((0.20 - lab[..., 0]) / 0.20, 0, 1)[..., None] * f[..., 3:]
        f[..., :3] = f[..., :3] * (1 - dark * 0.75) + rgb("1f1929")[:3] * dark * 0.75
        src.append(f)

    def put(i, f=None, dx=0, dy=0, eye=None, look=-1):
        f = src[i] if f is None else f
        base = p + o["base"][i // 4]
        g = place(bar(f.copy(), p, o["bars"][i]), p + o["ax"][i] - dx / s, base - dy / s, s, BC, BA, 0.7)
        return g

    def spot(i, x, y, dx=0, dy=0):
        return (x - o["ax"][i]) * s + BA[0] + dx, (y - o["base"][i // 4]) * s + BA[1] + dy
    l1, l2, l3 = o["lumps"]
    idle = [put(0), put(0, bulge(src[0], p + l1[0], p + l1[1], l1[2], 0.34)), put(0, bulge(src[0], p + l2[0], p + l2[1], l2[2], 0.30)), put(0, bulge(src[0], p + l3[0], p + l3[1], l3[2], 0.26))]
    for k in (1, 2):                                                    # he breathes: everything above the belt rises by a pixel
        g = idle[k]
        g[:70] = np.vstack([g[1:70], g[69:70]])
    walk = [put(1, dy=0), put(2, dy=-1), put(3), put(4, dy=-1)]
    dz = []
    for k, (i, deg, dx) in enumerate(((10, 0, 0), (10, -2.5, 1), (11, 0, 0), (11, 2.5, -1))):
        base = p + o["base"][2]
        f = bar(src[i].copy(), p, o["bars"][i])
        f = tilt(f, p + o["ax"][i], base, deg) if deg else f
        dz.append((place(f, p + o["ax"][i], base, s, BC, BA, 0.7), i, deg))
    coll = [put(13), put(14), put(15)]
    f = src[15]
    H = f.shape[0]
    yb = p + o["base"][3]
    yy, xx = np.mgrid[0:H, 0:f.shape[1]].astype(np.float32)
    sq = np.stack([ndi.map_coordinates(f[..., i], [yb + (yy - yb) / 0.88, p + o["ax"][15] + (xx - p - o["ax"][15]) / 1.03], order=1, mode="constant") for i in range(4)], -1).astype(np.float32)
    coll.append(put(15, solid(sq)))
    frames = idle + walk + [put(5), put(6), put(7), put(8), put(9)] + [d[0] for d in dz] + [put(12, dy=-4)] + coll
    frames = snap_all([grade(g, 0.84, 1.08) for g in frames], o["n"])[0]
    frames = [rim(lone_edges(g), "a9e6ff", 0.42) for g in frames]
    # eyes and stars are set on the finished pixels
    for k, (_, i, deg) in enumerate(dz):
        g = frames[13 + k]
        pts = []
        for x, y in o["eyes"][i]:
            X, Y = spot(i, x, y)
            t = np.radians(-deg)
            rx, ry = X - BA[0], Y - BA[1]
            pts.append((BA[0] + rx * np.cos(t) - ry * np.sin(t), BA[1] + rx * np.sin(t) + ry * np.cos(t)))
        eyes(g, pts, (-1, 0, -1, 0)[k], True)
        top = np.where(g[..., 3].any(1))[0][0]
        cx = np.median(np.where(g[top:top + 4, :, 3])[1])
        stars(g, cx, top - 2, k)
    a = {"idle": (frames[0:4], 5, True), "walk": (frames[4:8], 7, True), "shout": (frames[8:10], 6, False), "jump": (frames[10:11], 1, False),
         "stomp": (frames[11:13], 6, False), "dizzy": (frames[13:17], 7, True), "hurt": (frames[17:18], 1, False), "collapse": (frames[18:22], 7, False)}
    write(name, a, BC, BA, 6)


# ------------------------------------------------------------------ what was inside
RC, RA = (136, 72), (68, 68)


def reveal(k, s, dx=0):
    f = cells("props", 6, 2)[0][k]
    b = box(f)
    return place(f, (b[0] + b[2]) / 2 + dx / s, b[3], s, RC, RA, 0.7)


def reveal_marmots():
    """First they stare, then they surrender."""
    fr, p = cells("reveal_m", 2, 1)
    s = 129 / 902
    out = [place(f, p + 480, p + 524, s, RC, RA, 0.8) for f in fr]
    fr = snap_all([grade(g, 0.80, 1.05) for g in out], 44)[0]
    fr = [rim(lone_edges(g), "a9e6ff", 0.40) for g in fr]
    L = [oklab(g[..., :3]) for g in fr]
    for g, lab in zip(fr, L):                                           # clean whites and one hard pupil per eye
        w = (lab[..., 0] > 0.80) & (np.hypot(lab[..., 1], lab[..., 2]) < 0.045) & (g[..., 3] > 0.5)
        cc, n = ndi.label(ndi.binary_closing(w, iterations=1), np.ones((3, 3)))
        for i in range(1, n + 1):
            m = cc == i
            if m.sum() < 7:
                continue
            g[m, :3] = rgb("fffbe8")[:3]
            y, x = ndi.center_of_mass(m)
            px(g, x, y, "14101c")
            if m.sum() > 16:
                px(g, x + 1, y, "14101c")
    for i, (x0, y0, x1, y1) in enumerate(((36, 44, 48, 50), (30, 62, 46, 70))):       # the censor bar they were hiding behind stays black
        g, lab = fr[i], L[i]
        for y in range(y0, y1):
            for x in range(x0, x1):
                if g[y, x, 3] > 0.5 and (lab[y, x, 0] < 0.42 or lab[y, x, 2] < 0.01):
                    up = lab[y, x, 2] < 0.01 and lab[y, x, 0] > 0.36
                    px(g, x, y, "55618c" if up else ("0a0912" if lab[y, x, 0] < 0.34 else "1c1d30"))
    write("reveal_marmots", {"idle": (fr, 1.6, True)}, RC, RA, 2)


def reveal_corn():
    a = reveal(11, 0.172)
    fr = snap_all([grade(a, 0.84, 1.1)], 36)[0]
    g = rim(lone_edges(fr[0]), "a9e6ff", 0.40)
    write("reveal_corn", {"idle": ([g], 2, True)}, RC, RA, 1)


ALL = {"reveal_marmots": reveal_marmots, "reveal_corn": reveal_corn, "boss_coat": lambda: boss("boss_coat"), "boss_corn": lambda: boss("boss_corn")}
if __name__ == "__main__":
    for n in (sys.argv[1:] or ALL):
        ALL[n]()
