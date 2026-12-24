#!/usr/bin/env python3
"""props_core: pickups, evidence crate, spring, lift, checkpoint, exit, moon rover and the HUD icons.

Big things come from the painted prop sheet (props.png), tiny things (icons, paper ball, coil, lift) are set pixel by pixel here.
Run:  python3 cast_props.py [name ...]
"""
import sys

from cast_lib import *  # noqa: F403
from pixelize import grade

_cache = {}


def prop(k):
    if "p" not in _cache:
        _cache["p"] = cells("props", 6, 2)
    fr, p = _cache["p"]
    return fr[k], p


def rgb(h, a=1.0):
    return np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)] + [a], np.float32)


def art(rows, pal, w=None, h=None, ox=0, oy=0):
    """Letters to pixels. '.' = empty."""
    w, h = w or max(map(len, rows)), h or len(rows)
    im = np.zeros((h, w, 4), np.float32)
    for y, r in enumerate(rows):
        for x, c in enumerate(r):
            if c not in ". ":
                im[y + oy, x + ox] = rgb(pal[c])
    return im


def over(dst, src, x=0, y=0):
    """Alpha blend a small picture onto another one."""
    out = dst.copy()
    H, W = dst.shape[:2]
    h, w = src.shape[:2]
    x0, y0, x1, y1 = max(0, x), max(0, y), min(W, x + w), min(H, y + h)
    if x1 <= x0 or y1 <= y0:
        return out
    s, d = src[y0 - y:y1 - y, x0 - x:x1 - x], out[y0:y1, x0:x1]
    a = s[..., 3:]
    na = a + d[..., 3:] * (1 - a)
    d[..., :3] = np.where(na > 0, (s[..., :3] * a + d[..., :3] * d[..., 3:] * (1 - a)) / np.maximum(na, 1e-4), 0)
    d[..., 3:] = na
    return out


def dot(im, x, y, h, a=1.0):
    if 0 <= x < im.shape[1] and 0 <= y < im.shape[0]:
        im[y, x] = over(im[y:y + 1, x:x + 1], rgb(h, a)[None, None])[0, 0]


def star(im, x, y, big=True, col="ffffff", arm="bfe9ff"):
    """A four-pointed twinkle."""
    for d in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        dot(im, x + d[0], y + d[1], arm)
        if big:
            dot(im, x + 2 * d[0], y + 2 * d[1], arm, 0.55)
    dot(im, x, y, col)


def halo(w, h, cx, cy, r, col, p):
    """Soft glow in a few flat steps."""
    im = np.zeros((h, w, 4), np.float32)
    yy, xx = np.mgrid[0:h, 0:w]
    d = np.hypot(xx - cx, yy - cy) / r
    a = np.where(d < 0.45, p, np.where(d < 0.72, p * 0.55, np.where(d < 1.0, p * 0.25, 0)))
    im[..., :3] = rgb(col)[:3]
    im[..., 3] = a
    return im


def one_palette(frames, n):
    solid_ = [hard_alpha(f, 0.5) for f in frames]
    return [np.dstack([snap(f, PAL)[..., :3], f[..., 3]]).astype(np.float32) for PAL in [palette(solid_, n)] for f in frames]


# ------------------------------------------------------------------ pickups
def pick_clue():
    f, p = prop(0)
    L, C, H = lch(f[..., :3], 0.8)
    pin = polygon(L.shape, [(p + x, p + y) for x, y in ((262, 60), (372, 60), (372, 186), (320, 190), (302, 220), (286, 216), (286, 178), (262, 150))])
    pin &= (f[..., 3] > 0.5) & (((H < 45) & (C > 0.10)) | (L < 0.42))
    pin = ndi.binary_closing(pin, iterations=3) & (f[..., 3] > 0.5)
    paper = f.copy()
    hole = pin & polygon(L.shape, [(p + 280, p + 160), (p + 330, p + 160), (p + 330, p + 224), (p + 280, p + 224)])
    paper[pin & ~hole] = 0
    paper[..., :3] = np.where(hole[..., None], rgb("b89a70")[:3], paper[..., :3])
    pinim = f.copy()
    pinim[~pin] = 0
    s, piv = 0.0535, (p + 300, p + 206)
    out = []
    for i, (deg, wide) in enumerate(((0, 1.0), (8, 0.97), (9, 0.92), (1, 1.0), (-7, 0.96), (-8, 0.92))):
        g = np.zeros_like(f)
        # the paper swings from the pin and turns a little in the draught
        q = np.asarray(Image.fromarray((paper * 255).astype(np.uint8), "RGBA").resize((round(paper.shape[1] * wide), paper.shape[0]), Image.BICUBIC)).astype(np.float32) / 255
        g = paste(g, q, (piv[0] * wide, piv[1]), piv, 1.0, deg)
        cellim = place(solid(g), piv[0], piv[1], s, (28, 28), (14.6, 9.6), 0.8, 0.45)
        cellim = grade(cellim, 0.86, 1.05)
        pm = place(solid(pinim), piv[0], piv[1], s * 1.12, (28, 28), (14.6, 9.6), 0.5, 0.45)
        pm = grade(pm, 0.8, 1.15)
        out.append((cellim, pm))
    pal = palette([a for a, _ in out], 12)
    pal2 = palette([b for _, b in out], 7)
    res = []
    for i, (a, b) in enumerate(out):
        a, b = hard_alpha(snap(a, pal), 0.5), hard_alpha(snap(b, pal2), 0.5)
        pulse = (0.30, 0.42, 0.55, 0.62, 0.50, 0.36)[i]
        ys, xs = np.where(b[..., 3] > 0.5)
        cx, cy = xs.mean() + 0.3, ys.min() + 1.6
        g = halo(28, 28, cx, cy, 6.5, "ff3b4e", pulse)
        g = over(over(g, a), b)
        dot(g, int(cx) + (0 if i % 3 else 1), ys.min() + 1, "ffd9d9" if i in (2, 3, 4) else "ff9aa0")
        res.append(g)
    write("pick_clue", {"idle": (res, 9, True)}, (28, 28), (14, 14), 6)


def shine(im, t, col="ffffff", p=0.7, width=3):
    """A diagonal band of light at x + y = t."""
    H, W = im.shape[:2]
    yy, xx = np.mgrid[0:H, 0:W]
    d = np.abs(xx + yy * 0.8 - t)
    w = np.where(d < width * 0.5, p, np.where(d < width, p * 0.4, 0)) * (im[..., 3] > 0.5)
    out = im.copy()
    out[..., :3] = im[..., :3] * (1 - w[..., None]) + rgb(col)[:3] * w[..., None]
    return out


def pick_ice():
    f, p = prop(1)
    b = box(f)
    base = grade(place(f, (b[0] + b[2]) / 2, (b[1] + b[3]) / 2, 0.0505, (28, 28), (14, 14), 0.8), 0.9, 1.15)
    base = snap_all([base], 12)[0][0]
    res = []
    for i in range(6):
        g = shine(base, (4, 12, 20, 28, 36, 60)[i], p=0.75)
        g = over(halo(28, 28, 14, 14, 13, "5fb8ff", (0.16, 0.20, 0.26, 0.30, 0.26, 0.20)[i]), g)
        if i in (1, 2):
            star(g, 11, 3, i == 2)
        if i in (3, 4):
            star(g, 20, 12, i == 3)
        if i == 5:
            star(g, 12, 22, False)
        res.append(g)
    write("pick_ice", {"idle": (res, 9, True)}, (28, 28), (14, 14), 6)


STEAM = [["....a......", "...a..b....", "...a..b....", "....a..b...", "....a..b...", "...a..b....", "...a..b....", "....a.b...."],
         ["...a.......", "...a...b...", "....a..b...", "....a.b....", "...a..b....", "...a...b...", "....a..b...", "....a.b...."],
         ["......b....", "....a..b...", "....a..b...", "...a..b....", "...a..b....", "....a..b...", "....a..b...", "...a..b...."],
         ["...a..b....", "....a.b....", "....a..b...", "...a...b...", "...a..b....", "....a.b....", "....a..b...", "....a..b..."]]


def pick_cocoa():
    f, p = prop(2)
    b = box(f)
    base = grade(place(f, (b[0] + b[2]) / 2, b[3], 0.0505, (28, 28), (14, 26), 0.7), 0.82, 1.2)
    base = snap_all([base], 16)[0][0]
    res = []
    for i in range(4):
        g = np.zeros((28, 28, 4), np.float32)
        for y, r in enumerate(STEAM[i]):
            for x, c in enumerate(r):
                if c != ".":
                    fade = (0.18, 0.30, 0.42, 0.55, 0.66, 0.76, 0.84, 0.9)[y]
                    dot(g, x + 6, y, "f3ead2" if c == "a" else "c9d2de", fade)
        g = over(g, base)
        res.append(g)
    write("pick_cocoa", {"idle": (res, 7, True)}, (28, 28), (14, 14), 4)


def pick_yarn():
    f, p = prop(3)
    b = box(f)
    c = (p + 235, p + 345)
    res = []
    for deg in (0, 6, 0, -6):
        g = paste(np.zeros_like(f), f, c, c, 1.0, deg)
        res.append(grade(place(solid(g), (b[0] + b[2]) / 2, (b[1] + b[3]) / 2, 0.0505, (28, 28), (14, 14), 1.0), 0.8, 1.2))
    res = snap_all(res, 12)[0]
    out = []
    for i, g in enumerate(res):
        g = g.copy()
        dot(g, 8 + (i % 2), 7, "ffd0c8")
        dot(g, 9 + (i % 2), 6, "ff9a94")
        out.append(over(halo(28, 28, 11, 14, 13, "ff3b4e", (0.10, 0.16, 0.20, 0.14)[i]), g))
    write("pick_yarn", {"idle": (out, 7, True)}, (28, 28), (14, 14), 4)


PAPERTONE = ["4d4844", "7b7469", "a8a192", "cdc6b5", "e8e3d5", "f7f4ea", "ffffff"]


def paper(seed=77):
    """A crumpled ball of paper, tumbling: a small faceted solid, turned a quarter each frame, flat shaded, lit from the upper right."""
    from scipy.spatial import ConvexHull
    rng = np.random.default_rng(seed)
    n = 30
    i = np.arange(n) + 0.5
    ph, th = np.arccos(1 - 2 * i / n), np.pi * (1 + 5 ** 0.5) * i
    V = np.stack([np.cos(th) * np.sin(ph), np.sin(th) * np.sin(ph), np.cos(ph)], 1)
    tri = ConvexHull(V).simplices
    V = V * rng.uniform(0.78, 1.14, (n, 1)) + rng.uniform(-0.12, 0.12, (n, 3))
    light = np.array([0.52, 0.62, 0.59])
    axis = np.array([0.45, 0.25, 0.86])
    axis /= np.linalg.norm(axis)
    fr = []
    for k in range(4):
        w = -k * np.pi / 2
        K = np.array([[0, -axis[2], axis[1]], [axis[2], 0, -axis[0]], [-axis[1], axis[0], 0]])
        P = V @ (np.eye(3) + np.sin(w) * K + (1 - np.cos(w)) * K @ K).T * 6.7
        yy, xx = np.mgrid[0:16, 0:16]
        X, Y = xx + 0.5 - 8, 8 - yy - 0.5
        depth, tone, face = np.full((16, 16), -99.0), np.full((16, 16), -1), np.full((16, 16), -1)
        for j, t in enumerate(tri):
            A, B, C = P[t]
            nv = np.cross(B - A, C - A)
            if nv @ (A + B + C) < 0:
                nv = -nv
            if nv[2] <= 0:
                continue
            nv = nv / np.linalg.norm(nv)
            det = (B[1] - C[1]) * (A[0] - C[0]) + (C[0] - B[0]) * (A[1] - C[1])
            if abs(det) < 1e-6:
                continue
            l1 = ((B[1] - C[1]) * (X - C[0]) + (C[0] - B[0]) * (Y - C[1])) / det
            l2 = ((C[1] - A[1]) * (X - C[0]) + (A[0] - C[0]) * (Y - C[1])) / det
            z = l1 * A[2] + l2 * B[2] + (1 - l1 - l2) * C[2]
            on = (l1 >= 0) & (l2 >= 0) & (l1 + l2 <= 1) & (z > depth)
            depth[on] = z[on]
            tone[on] = int(np.clip(round(1.0 + 5.3 * max(0.0, float(nv @ light)) ** 1.25), 1, 6))
            face[on] = j
        m = tone >= 0
        fold = m & (np.roll(m, 1, 0)) & (np.roll(face, 1, 0) != face) & (np.roll(tone, 1, 0) > tone + 1)     # a sharp crease under a lit plane
        tone = np.where(fold, np.maximum(tone - 1, 1), tone)
        edge = m & ~(np.roll(m, -1, 0) & np.roll(m, 1, 1))                  # a darker lower left edge, so it sits on bright rooms too
        tone = np.where(edge, np.maximum(tone - 2, 0), tone)
        c = np.zeros((16, 16, 4), np.float32)
        pal = np.array([rgb(t)[:3] for t in PAPERTONE], np.float32)
        c[m, :3], c[m, 3] = pal[tone[m]], 1
        fr.append(c)
    write("paper", {"spin": (fr, 16, True), "idle": (fr, 16, True)}, (16, 16), (8, 8), 4)


# ------------------------------------------------------------------ evidence crate
QM = ["..#####..", ".#######.", "###...###", "##.....##", ".......##", "......###", "....####.", "...###...", "...##....", ".........", "...##....", "...##...."]


def box_q():
    f, p = prop(4)
    b = box(f)
    src = f[b[1]:b[3], b[0]:b[2]]
    base = np.dstack([np.asarray(Image.fromarray(src[..., i]).resize((32, 32), Image.BOX)) for i in range(4)])
    base[..., 3] = 1
    base[..., :3] = np.clip(base[..., :3], 0, 1)
    base = grade(base, 0.84, 1.1)
    k = np.array([[0, 1, 0], [1, 2, 1], [0, 1, 0]]) / 6.0
    bl = np.stack([ndi.convolve(base[..., i], k, mode="nearest") for i in range(3)], -1)
    base[..., :3] = np.clip(base[..., :3] + (base[..., :3] - bl) * 0.8, 0, 1)
    base = snap_all([base], 20)[0][0]
    for x, y in ((0, 0), (31, 0), (0, 31), (31, 31)):
        base[y, x] = 0
    for x in range(1, 31):                                              # light along the top edge
        base[0, x, :3] = base[0, x, :3] * 0.45 + rgb("dfe9f5")[:3] * 0.55
    m = np.zeros((32, 32), bool)
    for y, r in enumerate(QM):
        for x, c in enumerate(r):
            m[10 + y, 11 + x] = c == "#"
    dist = ndi.distance_transform_edt(~m)
    res = []
    for i in range(4):
        g = base.copy()
        core, glow_, a = (("ffb347", "ff9a2e", 0.30), ("ffd35a", "ffab3a", 0.45), ("fff3c4", "ffc04a", 0.62), ("ffd35a", "ffab3a", 0.45))[i]
        inner = np.zeros((32, 32), bool)
        inner[6:26, 6:26] = True
        w = np.where(inner & ~m, np.clip(1 - dist / 5.5, 0, 1) ** 1.4 * a, 0)[..., None]
        g[..., :3] = g[..., :3] * (1 - w) + rgb(glow_)[:3] * w
        g[m] = rgb(core)
        lit = m & ~np.roll(m, 1, 0)
        g[lit] = rgb("fff8e0" if i else "ffd35a")
        res.append(g)
    sp = grade(base, 1.25, 0.55, 0.86)
    sp[m] = rgb("2b303d")
    sp[m & ~np.roll(m, 1, 0)] = rgb("1b1f2a")
    for x, y in ((8, 9), (9, 10), (9, 11), (10, 12), (24, 22), (23, 21), (23, 20)):          # cracks in the dead glass
        sp[y, x] = rgb("5d6577")
    write("box_q", {"idle": (res, 6, True), "spent": ([sp], 1, False)}, (32, 32), (16, 32), 5)


# ------------------------------------------------------------------ mattress spring
def spring():
    f, p = prop(5)
    b = box(f)
    cush = f[b[1]:p + 262, b[0]:b[2]]
    cb = box(cush)
    cush = cush[cb[1]:cb[3], cb[0]:cb[2]]

    def cushion(w, h):
        g = np.dstack([np.asarray(Image.fromarray((cush[..., i] * (cush[..., 3] if i < 3 else 1)).astype(np.float32)).resize((w, h), Image.BOX)) for i in range(4)])
        g[..., :3] = np.clip(g[..., :3] / np.maximum(g[..., 3:], 1e-3), 0, 1)
        return hard_alpha(grade(g.astype(np.float32), 0.8, 1.15), 0.5)

    def coil(top, bottom, turns=3, cx=19.5, rx=8.6, wire=1.15, n=8):
        """A steel helix seen from the side, drawn eight times too big (near strands over far ones), then averaged down."""
        W, H = 40 * n, 32 * n
        im = np.zeros((H, W, 4), np.float32)
        z = np.full((H, W), -9.0, np.float32)
        yy, xx = np.mgrid[0:H, 0:W]
        th = np.linspace(0, 2 * np.pi * turns, 260 * turns)
        h = bottom - top
        for t in th:
            x, y, dz = (cx + rx * np.cos(t)) * n, (top + h * t / th[-1] + 0.9 * np.sin(t)) * n, np.sin(t)
            r = wire * n
            x0, x1, y0, y1 = int(x - r), int(x + r + 2), max(0, int(y - r)), min(H, int(y + r + 2))
            u, v = (xx[y0:y1, x0:x1] - x) / r, (yy[y0:y1, x0:x1] - y) / r
            q = u * u + v * v
            nz = np.sqrt(np.clip(1 - q, 0, 1))
            hit = (q < 1) & (dz + nz * 0.1 > z[y0:y1, x0:x1])
            lum = np.clip(0.20 + 0.55 * np.clip(0.45 * u - 0.70 * v + 0.45 * nz, 0, 1), 0, 1) * (1.0 if dz > 0 else 0.42) + (0.10 if dz > 0 else 0.0)
            c = rgb("e9dfd6")[:3] * lum[..., None] ** 0.9 + rgb("3a2a2c")[:3] * (1 - lum[..., None]) * 0.35
            im[y0:y1, x0:x1][hit] = np.dstack([c, np.ones_like(lum)])[hit]
            z[y0:y1, x0:x1][hit] = (dz + nz * 0.1)[hit]
        g = np.stack([np.asarray(Image.fromarray(im[..., i]).resize((40, 32), Image.BOX)) for i in range(4)], -1)
        g[..., :3] = np.clip(g[..., :3] / np.maximum(g[..., 3:], 1e-3), 0, 1)
        return hard_alpha(g.astype(np.float32), 0.42)

    frames = {}
    for name, (cw, chh, ch, turns) in {"rest": (30, 11, 14, 3), "down": (32, 9, 6, 2), "up": (28, 12, 20, 3)}.items():
        top = 32 - 2 - ch
        g = coil(top, 30, turns)
        for x in range(9, 31):                                           # base ring
            g[30, x], g[31, x] = rgb("cdbfb6" if x > 20 else "8d7d76"), rgb("3a302f")
        q = cushion(cw, chh)
        g = over(g, q, 20 - cw // 2, top - chh + 2)
        frames[name] = g
    pal = palette(list(frames.values()), 22)
    fr = {k: hard_alpha(snap(v, pal), 0.5) for k, v in frames.items()}
    write("spring", {k: ([v], 1, False) for k, v in fr.items()}, (40, 32), (20, 32), 3)


# ------------------------------------------------------------------ lift platform (parts sheet)
def lift():
    W, H = 96, 20
    im = np.zeros((H, W, 4), np.float32)
    rng = np.random.default_rng(4)
    for x in range(W):
        im[0, x] = rgb("dfe8f2" if (x // 3) % 5 else "aeb9c8")            # lit walking edge
        im[1, x] = rgb("9aa6b8")
        im[2, x] = rgb("6f7b90" if x % 8 not in (3, 4) else "8c98ac")      # chequer plate
        im[3, x] = rgb("4b556a")
        im[4, x] = rgb("232838")
        for y in range(5, 14):
            on = ((x + y) // 7) % 2 == 0
            c = ("ffc93c", "f0a828", "c57f1e") if on else ("2a2c38", "1f212c", "15161f")
            im[y, x] = rgb(c[0 if y < 7 else (1 if y < 11 else 2)])
        im[14, x] = rgb("12131c")
        im[15, x] = rgb("6a768b")
        im[16, x] = rgb("4b556a")
        im[17, x] = rgb("343c50")
        im[18, x] = rgb("1d2130")
    for _ in range(46):                                                  # scratches: bare steel through the paint
        x, y, n = int(rng.integers(4, 90)), int(rng.integers(5, 14)), int(rng.integers(1, 4))
        for i in range(n):
            im[y, min(91, x + i)] = rgb("8b8f9a" if rng.random() < 0.5 else "4a4e5c")
    for x0 in (0, 91):                                                   # end caps
        im[1:19, x0:x0 + 5] = rgb("5b667c")
        im[1:19, x0] = rgb("7f8ba2")
        im[1:19, x0 + 4] = rgb("2b3244")
        im[1, x0:x0 + 5] = rgb("dfe8f2")
        im[8:12, x0 + 1:x0 + 4] = rgb("3a0d12")
        im[9:11, x0 + 1:x0 + 4] = rgb("ff3b4e")
        im[9, x0 + 2] = rgb("ffc0c0")
    for x in range(12, 90, 14):                                          # bolts
        im[16, x], im[16, x + 1], im[17, x], im[17, x + 1] = rgb("c3ccd9"), rgb("8c98ac"), rgb("6f7b90"), rgb("20263a")
    im[19, 6:90] = rgb("0f111a")
    im[0, 0] = im[0, 95] = 0
    save(im, "lift", {"type": "parts", "parts": {"lift": [0, 0, W, H]}})


# ------------------------------------------------------------------ checkpoint
def checkpoint():
    f, p = prop(6)
    b = box(f)
    s = 59 / (b[3] - b[1])
    base = place(f, (b[0] + b[2]) / 2, b[3], s, (44, 64), (21.5, 60), 0.9, 0.42)
    base = grade(base, 0.84, 1.1, 0.93)
    base = snap_all([base], 30)[0][0]
    yy, xx = np.mgrid[0:64, 0:44]
    lx, ly = 33, 11                                                     # lamp mouth
    off = grade(base, 1.05, 0.6, 0.78)
    res = []
    for i in range(4):
        k = (1.0, 0.88, 1.0, 0.94)[i]
        g = base.copy()
        dx, dy = xx - lx, yy - ly
        ang = np.degrees(np.arctan2(dy, -dx))                            # light falls down and to the left over the board
        cone = np.clip(1.25 - np.abs(ang - 58) / 36, 0, 1) * np.clip(1.2 - np.hypot(dx, dy) / 46, 0, 1)
        w = np.clip(np.round(cone * 5) / 4, 0, 1)[..., None] * k
        lit = np.clip(g[..., :3] * np.array([1.30, 1.18, 0.95]) + rgb("ffb347")[:3] * 0.07, 0, 1)
        g[..., :3] = g[..., :3] * (1 - w) + lit * w
        beam = np.zeros_like(g)
        beam[..., :3] = rgb("ffd98a")[:3]
        beam[..., 3] = np.clip(cone, 0, 1) * 0.16 * k * (g[..., 3] < 0.5)
        beam[..., 3] = np.floor(beam[..., 3] * 24) / 24
        g = over(beam, g)
        for x, y in ((lx - 2, ly), (lx - 1, ly + 1), (lx, ly + 1), (lx - 1, ly), (lx, ly)):
            dot(g, x, y, "fff6d8" if i != 1 else "ffe3a0")
        res.append(rim(g, "8fdcff", 0.35))
    off = rim(off, "8fdcff", 0.25)
    write("checkpoint", {"off": ([off], 1, False), "on": (res, 7, True)}, (44, 64), (22, 60), 5)


# ------------------------------------------------------------------ exit: a door made of screen light
def exit_():
    W, H = 64, 80
    f, p = prop(7)
    b = box(f)
    s = 71 / (p + 548 - b[1])
    fr = place(f, (b[0] + b[2]) / 2, p + 548, s, (W, H), (32, 76), 0.4, 0.5)
    yy, xx = np.mgrid[0:H, 0:W]
    L, C, Hh = lch(fr[..., :3], 0)
    a = fr[..., 3] > 0.5
    x0, x1, y0, y1 = 15, 48, 9, 76                                       # the pane inside the frame
    res = []
    rng = np.random.default_rng(3)
    motes = [(int(rng.integers(18, 46)), int(rng.integers(0, 60)), rng.random()) for _ in range(9)]
    for i in range(4):
        g = np.zeros((H, W, 4), np.float32)
        # glow round the frame, flat steps, hyperlink blue
        d = np.hypot(np.maximum(np.maximum(x0 - 3 - xx, xx - (x1 + 3)), 0), np.maximum(np.maximum(y0 - 2 - yy, yy - 74), 0))
        k = (1.0, 0.9, 1.0, 1.1)[i]
        dith = ((xx + yy) % 2) * 0.9
        ring = np.digitize(d + dith, [0.5, 3.0, 5.5, 8.0, 10.5])
        g[..., :3] = rgb("2f6bff")[:3]
        g[..., 3] = np.array([0.55, 0.42, 0.28, 0.17, 0.08, 0.0])[ring] * k * (yy < 77)
        # dark frame from the painting, cooled down
        fm = a & ((L < 0.42) | (xx < x0) | (xx > x1) | (yy < y0))
        q = grade(fr, 1.0, 0.8)
        g = over(g, np.dstack([np.clip(q[..., :3] * np.array([0.75, 0.85, 1.15]), 0, 1), fm.astype(np.float32)]))
        # the pane: white core, cyan, then link blue at the rim, thin rows that run down
        ex = np.minimum(xx - x0, x1 - xx) / 16.0
        ey = np.minimum((yy - y0) / 20.0, 1.0)
        v = np.clip(np.minimum(ex * 1.35, 1) * 0.70 + ey * 0.24, 0, 0.93)
        row = ((yy - i * 2) % 8)
        v = v + np.where(row == 0, 0.10, np.where(row == 4, -0.10, 0))
        sweep = np.abs(((yy - y0) - (i * 17 + 6)) % 68 - 0)
        v = v + np.where(sweep < 2, 0.22, 0)
        steps = np.array([rgb(c)[:3] for c in ("1f4fe0", "2f6bff", "4f93ff", "7dbcff", "b4deff", "def3ff", "ffffff")])
        idx = np.clip((v * 6.4).astype(int), 0, 6)
        for x in (x0 - 1, x1 + 1):                                       # lit inner edge of the frame
            g[y0:77, x] = rgb("8fb8ff")
        g[y0 - 1, x0 - 1:x1 + 2] = rgb("8fb8ff")
        pane = (xx >= x0) & (xx <= x1) & (yy >= y0) & (yy < y1)
        g[pane] = np.dstack([steps[idx], np.ones((H, W))]).astype(np.float32)[pane]
        for mx, my, ph in motes:                                         # letters of light float up and out
            yy_ = int((my - i * 15 / 4 * (1 + ph)) % 60) + 12
            dot(g, mx, yy_, "2f6bff", 0.9)
            if ph > 0.5:
                dot(g, mx + 1, yy_, "2f6bff", 0.9)
        for x in range(x0 - 4, x1 + 5):                                  # light spilling on the floor
            t = 1 - abs(x - 31.5) / 21
            dot(g, x, 76, "b4deff" if t > 0.35 else "4f93ff", 0.85 * t + 0.1)
            dot(g, x, 77, "4f93ff", 0.5 * t)
        res.append(g)
    write("exit", {"idle": (res, 8, True)}, (W, H), (32, 76), 4)


# ------------------------------------------------------------------ rover
def rover():
    f, p = prop(8)
    b = box(f)
    s = 92 / (b[2] - b[0])
    base = grade(place(f, (b[0] + b[2]) / 2, b[3], s, (96, 72), (48, 69), 0.9, 0.42), 0.78, 1.15)
    # second drawing: the dish nods
    dish = polygon(f.shape, [(p + x, p + y) for x, y in ((222, -10), (470, -10), (470, 190), (356, 186), (336, 168), (222, 150))])
    g2 = f.copy()
    g2[dish] = 0
    d = f.copy()
    d[~dish] = 0
    g2 = paste(g2, d, (p + 345, p + 170), (p + 345, p + 172), 1.0, -4)
    second = grade(place(solid(g2), (b[0] + b[2]) / 2, b[3], s, (96, 72), (48, 69), 0.9, 0.42), 0.78, 1.15)
    fr = snap_all([base, second], 34)[0]
    fr = [lone_edges(x) for x in fr]
    for i, g in enumerate(fr):                                          # one lamp still blinks
        dot(g, 49, 38, "ff3b4e" if i == 0 else "5a1a22")
        dot(g, 50, 38, "ff9aa0" if i == 0 else "5a1a22")
    write("rover", {"idle": (fr, 2, True)}, (96, 72), (48, 68), 2)


# ------------------------------------------------------------------ HUD icons, set by hand
FOILPAL = {"W": "ffffff", "L": "e8eef6", "M": "c9d2de", "G": "a9b4c4", "D": "7d889b", "K": "566074", "X": "39424f", "x": "272d3b", "y": "363f50", "z": "465164"}
HP_ON = ["....KGW.........",
         "....KDLW........",
         ".....KMWW.......",
         "....KGLKWW......",
         "....DLWKGLW.....",
         "...KGWKDGMKW....",
         "...DLWKGMLKGW...",
         "..KGLKWWLKDGLW..",
         "..DMKGLWKWWMKW..",
         ".KGWWKMKGLWWMKW.",
         ".LMKDKKDGMKKLWL.",
         ".MWWLMKKKKMLWWM.",
         "..DMWWWWWWWWMD..",
         "....KDDKKDDK...."]
HP_OFF = [r.translate(str.maketrans("WLMGDKX", "zyyxxxx")) for r in HP_ON]
HP_OFF[10], HP_OFF[11], HP_OFF[12] = ".zyxxxxxxxxxxyz.", ".yzzyxxxxxxyzzy.", "..xyzzzzzzzzyx.."
CLUEPAL = {"R": "ff3b4e", "r": "a8182a", "P": "ffc2c4", "C": "f3ead2", "c": "e2d2ae", "e": "b99f74", "G": "8b867c", "D": "4c4a4c", "l": "9a8f7c"}
CLUE = [".....RRR......", "....RPRRr.....", "....RRRrr.....", ".CCCCrrrCCCCC.", ".CcccrrcccccCe", ".CcGGGGGGcccCe", ".CcGDDDGGcllCe", ".CcGDDDDGcccCe", ".CcGGDDGGcllCe", ".CccccccccccCe",
        ".CcllllllllcCe", ".CccccccccccCe", ".CclllllcCCCee", "..eeeeeeeee..."]
FACTPAL = {"W": "ffffff", "w": "dfe6ee", "g": "a7b2c2", "e": "7c889c", "k": "3d9a55", "K": "8dff9e", "d": "1f5a34", "f": "eef3f8"}
FACT = [".WWWWWWWWw....", ".WffffffWgw...", ".WgggggfWegw..", ".WffffffWWWWe.", ".WggggggggfWe.", ".WfffffffffWe.", ".WggggffkkkkkK", ".WfffffkkdddkK", ".WgggfkkdddKKk", ".WffffkdKdKKdk",
        ".WgggfkddKKddk", ".WfffffkddddkK", ".WWWWWWWkkkkk.", "..eeeeeee....."]
STARPAL = {"W": "fff6d0", "Y": "ffd35a", "O": "f0a52c", "o": "b8701c", "k": "5e3812", "x": "343a4c", "y": "4a5268", "z": "232838"}
STAR_ON = [".......WY.......", ".......WY.......", "......WYYO......", "......WYYO......", ".....WYYYYO.....", "WWWWWYYYYYYYYYYO", ".WYYYYYYYYYYYOO.", "..OYYYWYYYYYOo..", "...OYWYYYYYOo...", "...OYYYYYYYOo...",
           "...YYYYYYYYYo...", "..OYYYYYOYYYOo..", "..YYYYOoooYYYo..", ".OYYOok..koOYOo.", ".OOok......koOo.", ".kk..........kk."]
STAR_OFF = ["".join({"W": "y", "Y": "z", "O": "x", "o": "x", "k": "x", ".": "."}[c] for c in r) for r in STAR_ON]


def ink_cloud():
    """A burst of printer's ink: nearly black, but with a cold edge of light so that it shows on dark ground."""
    W = 28
    yy, xx = np.mgrid[0:W, 0:W].astype(float)
    blobs = [(13.5, 14, 7.6), (7.5, 11, 4.4), (20, 11.5, 4.6), (9, 19, 4.6), (18.5, 19.5, 4.8), (14, 7, 4.0), (24, 16.5, 2.4), (3.8, 16, 2.2)]
    f = np.max([r - np.hypot(xx - x, yy - y) for x, y, r in blobs], 0)
    a = f > 0
    gy, gx = np.gradient(ndi.gaussian_filter(f, 0.8))
    im = np.zeros((W, W, 4), np.float32)
    lit = gx * -0.7 + gy * 0.7                                          # slopes that look to the upper right
    tone = np.where(f < 1.2, 0.55, 0.2) + lit * 0.45
    pal = ["07060d", "100e1a", "1b1930", "2f2c4e", "57557f", "9391b8"]
    idx = np.clip((tone * 5.4).round().astype(int), 0, 5)
    for i, h in enumerate(pal):
        im[a & (idx == i)] = rgb(h)
    for x, y, h in ((1, 8, "1b1930"), (2, 7, "2f2c4e"), (25, 6, "57557f"), (26, 6, "2f2c4e"), (25, 7, "100e1a"), (5, 25, "1b1930"), (6, 25, "2f2c4e"), (22, 26, "1b1930"), (23, 25, "57557f"), (26, 23, "2f2c4e"), (10, 1, "2f2c4e"), (11, 2, "1b1930")):
        im[y, x] = rgb(h)
    return im


def censor_bar():
    im = np.zeros((12, 28, 4), np.float32)
    im[1:11, 1:27] = rgb("0a0912")
    im[1, 1:27] = rgb("6a6f8c")
    im[2, 2:26] = rgb("23243a")
    im[1:11, 26] = rgb("4a4e6a")
    im[10, 1:27] = rgb("030308")
    im[1:11, 1] = rgb("1a1a2a")
    im[4, 4:11] = rgb("191a2b")
    im[7, 14:23] = rgb("191a2b")
    im[1, 24:27] = rgb("aab4d6")
    im[1:3, 26] = rgb("aab4d6")
    return im


def hud():
    parts = {"hp_on": art(HP_ON, FOILPAL), "hp_off": art(HP_OFF, FOILPAL), "clue": art(CLUE, CLUEPAL), "fact": art(FACT, FACTPAL),
             "star_on": art(STAR_ON, STARPAL), "star_off": art(STAR_OFF, STARPAL), "ink": ink_cloud(), "bar": censor_bar()}
    pos, x = {}, 0
    W = sum(v.shape[1] + 2 for v in parts.values())
    im = np.zeros((28, W, 4), np.float32)
    for n, v in parts.items():
        h, w = v.shape[:2]
        im[:h, x:x + w] = v
        pos[n] = [x, 0, w, h, 0, 0]                                      # icons are placed by their top left corner
        x += w + 2
    save(im, "hud", {"type": "parts", "parts": pos})


ALL = {"hud": hud, "pick_clue": pick_clue, "pick_ice": pick_ice, "pick_cocoa": pick_cocoa, "pick_yarn": pick_yarn, "paper": paper, "box_q": box_q, "spring": spring,
       "lift": lift, "checkpoint": checkpoint, "exit": exit_, "rover": rover}
if __name__ == "__main__":
    for n in (sys.argv[1:] or ALL):
        ALL[n]()
