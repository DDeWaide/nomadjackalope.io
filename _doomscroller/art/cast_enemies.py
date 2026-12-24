#!/usr/bin/env python3
"""All small enemies (en_*). Painted frames are used where the painter got the motion right; walks he got wrong
(bird legs, robot legs, wheels, marmot feet) are rebuilt here from cut-out parts or set pixel by pixel.
Run:  python3 cast_enemies.py [name ...]
"""
import sys

from cast_lib import *  # noqa: F403
from pixelize import grade

_c = {}


def sheet_cells(name, cols, rows):
    if name not in _c:
        _c[name] = cells(name, cols, rows)
    return _c[name]


def rgb(h, a=1.0):
    return np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)] + [a], np.float32)


def px(im, x, y, h, a=1.0):
    x, y = int(round(x)), int(round(y))
    if 0 <= x < im.shape[1] and 0 <= y < im.shape[0]:
        if a >= 1:
            im[y, x] = rgb(h)
        else:
            o = im[y, x].copy()
            na = a + o[3] * (1 - a)
            im[y, x, :3] = (rgb(h)[:3] * a + o[:3] * o[3] * (1 - a)) / na
            im[y, x, 3] = na


def seg(im, x0, y0, x1, y1, h, w=1):
    n = int(max(abs(x1 - x0), abs(y1 - y0), 1) * 2)
    for i in range(n + 1):
        x, y = x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n
        for d in range(w):
            px(im, x + d, y, h)


def front(im, over_):
    out = im.copy()
    m = over_[..., 3] > 0.5
    out[m] = over_[m]
    return out


def crop_poly(im, p, pts):
    m = polygon(im.shape, [(p + x, p + y) for x, y in pts])
    f = im.copy()
    f[~m] = 0
    return f


def finish(frames, n=24, gamma=0.85, sat=1.1, light="9fe4ff", rimp=0.38, gain=1.0):
    """One palette for all frames of an enemy, clean outline, cold light from the upper right."""
    fr = snap_all([grade(f, gamma, sat, gain) for f in frames], n)[0]
    return [rim(lone_edges(f), light, rimp) for f in fr]


# ------------------------------------------------------------------ walkers, cell 56x44, feet on 28,40
WC, WA = (56, 44), (28, 40)


TAIL = [["..dmmd......", ".dmllmmd....", "dmllmlmmmd..", "dmmlmmlmmmmm", ".dmmmmmmmmmm", "..dmdmmmmmmm", "....d.ddmmmm"],       # raised
        ["............", "..dmmmd.....", ".dmllmmmdmmm", "dmlmlmmmmmmm", "dmmlmmlmmmmm", ".dmmmmmmmmmm", "..dmd.dmmmmm"],
        ["............", "........dmmm", "...dmmdmmmmm", ".dmmllmmmmmm", "dmllmmlmmmmm", "dmmlmmmmmmmm", ".ddmmdmd.dmm"]]       # low


def fur(g, bob, x1, seed=5):
    """Short strokes of darker and lighter hair, combed towards the tail. They ride with the body, so they never swim."""
    rng = np.random.default_rng(seed)
    lab = oklab(g[..., :3])
    for row in range(14):
        for col in range(9):
            x, y = 13 + col * 4 + (row % 2) * 2 + int(rng.integers(0, 2)), 13 + row * 2 + int(rng.integers(0, 2))
            up = rng.random() < 0.45
            pts = [(x, y), (x - 1, y + 1)] if up else [(x, y), (x - 1, y + 1), (x - 2, y + 1)]
            for X, Y in pts:
                Y -= bob
                if not (0 <= X < min(x1, 56) and 0 <= Y < 37) or g[Y, X, 3] < 0.5 or X + 1 >= 56 or g[Y, X + 1, 3] < 0.5 or g[Y - 1, X, 3] < 0.5:
                    continue
                q = lab[Y, X].copy()
                q[0] = np.clip(q[0] + (0.055 if up else -0.060), 0, 1)
                g[Y, X, :3] = np.clip(from_oklab(q[None])[0], 0, 1)
    return g


def en_marmot():
    fr, p = sheet_cells("en_walkers", 6, 4)
    src = fr[0]
    # a marmot's tail is short and bushy: the painted one (a beaver's) comes off, TAIL goes on
    body = src.copy()
    body[polygon(body.shape, [(p + x, p + y) for x, y in ((60, 140), (205, 140), (201, 190), (196, 235), (203, 262), (60, 280))])] = 0
    body[p + 270:] = 0                                                  # painted feet off
    body[polygon(body.shape, [(p + x, p + y) for x, y in ((495, 203), (540, 203), (540, 220), (495, 220))])] = 0      # shorter teeth
    out = []
    # feet: (x at mid-step, near?) ; the diagonal pairs swing against each other
    steps = [(3, 0), (1, 0), (-1, 0), (-3, 0), (-1, 2), (2, 2)]
    for i in range(6):
        bob = (0, 1, 1, 0, 1, 1)[i]
        g = np.zeros((WC[1], WC[0], 4), np.float32)
        k = (1, 0, 0, 1, 2, 2)[i]
        for y, r in enumerate(TAIL[k]):
            for x, c in enumerate(r + ("mmmmm" if r[-1] != "." else "")):          # runs on behind the body
                if c != ".":
                    px(g, 7 + x, 25 + y - bob + (k == 2), {"d": "3b281f", "m": "614433", "l": "8f6a4c"}[c])
        b = place(body, p + 330, p + 293, 0.095, (WC[0], WC[1]), (WA[0], WA[1] - bob), 0.7)
        feet = np.zeros_like(b)
        for x0, ph, near in ((-8, 3, False), (10, 0, False), (-4, 0, True), (7, 3, True)):
            dx, up = steps[(i + ph) % 6]
            c = ("6d4b37", "4b3226", "2f1f19") if near else ("3b2820", "2b1c17", "1d1310")
            x, y = 28 + x0 + dx, 39 - up
            lay = feet if near else g
            for k in range(6):
                px(lay, x + k - 2, y, c[1] if k < 5 else c[2])
            for k in range(5):
                px(lay, x + k - 2, y - 1, c[0])
            for k in range(4):
                for j in range(3 + up):
                    px(lay, x + k - 2, y - 2 - j, c[1])
        q = front(front(g, feet), b)
        # near feet stay visible in front of the belly line
        for y in range(37, 40):
            m = feet[y, :, 3] > 0.5
            q[y, m] = feet[y, m]
        out.append(q)
    out = [fur(g, (0, 1, 1, 0, 1, 1)[i], 39) for i, g in enumerate(finish(out, 26))]
    for i, g in enumerate(out):                                        # the sick eye
        e = np.where((g[..., 0] > 0.75) & (g[..., 1] > 0.62) & (g[..., 2] < 0.35))
        if len(e[0]):
            y, x = int(np.median(e[0][e[1] > 36])), int(np.median(e[1][e[1] > 36]))
            px(g, x, y, "fbff9a")
            px(g, x - 1, y, "d8ff3e")
            px(g, x, y + 1, "a6e62a")
            px(g, x - 1, y + 1, "6fae1e")
    write("en_marmot", {"walk": (out, 10, True)}, WC, WA, 6)


def en_pheasant():
    fr, p = sheet_cells("en_walkers", 6, 4)
    src = fr[6].copy()
    src[polygon(src.shape, [(p + x, p + y) for x, y in ((340, 243), (372, 243), (384, 250), (420, 254), (436, 250), (470, 243), (520, 243), (520, 320), (340, 320))])] = 0
    head = [(462, 0), (600, 0), (600, 140), (532, 150), (500, 140), (462, 108)]
    hd = crop_poly(src, p, head)
    body = src.copy()
    body[polygon(body.shape, [(p + x, p + y) for x, y in [(462, 0), (600, 0), (600, 140), (534, 146), (505, 128), (468, 100)]])] = 0
    out = []
    S = 0.10
    path = [(6, 0), (3, 0), (0, 0), (-4, 0), (-3, 3), (2, 4)]           # foot of one leg over the stride
    for i in range(6):
        nod = (0, 8, 10, 0, 8, 10)[i]
        bob = (0, 0, 1, 0, 0, 1)[i]
        g = front(body, paste(np.zeros_like(body), hd, (p + 500, p + 120), (p + 500 + nod - 4, p + 120 + (0, 2, 4, 0, 2, 4)[i]), 1.0))
        q = place(g, p + 340, p + 305, S, WC, (WA[0], WA[1] - bob), 0.7)
        legs = np.zeros_like(q)
        for ph, near in ((3, False), (0, True)):
            fx, up = path[(i + ph) % 6]
            c, k = ("e0b98a", "8f6a48") if near else ("7a5a42", "523a2c")
            hx, hy = 34 + (0 if near else 2), 34 - bob
            x, y = hx + 1 + fx, 39 - up
            kx, ky = (hx + x) / 2 - 2.2, (hy + y) / 2 + 0.6             # the joint of a bird leg points backwards
            seg(legs, hx, hy - 1, kx, ky, k, 2)
            seg(legs, kx, ky, x, y, c, 1)
            seg(legs, x, y, x + 3, y, c, 1)
            px(legs, x - 1, y, k)
        out.append(front(legs, q))
    out = finish(out, 28, 0.82, 1.15)
    for g in out:                                                      # furious eye
        r = np.where((g[..., 0] > 0.55) & (g[..., 1] < 0.25) & (g[..., 2] < 0.3))
        x, y = int(np.median(r[1][r[1] > 40])), int(np.median(r[0][r[1] > 40]))
        px(g, x, y, "ffd35a")
        px(g, x + 1, y, "fff3c4")
        px(g, x, y - 1, "2a0c10")
        px(g, x + 1, y - 1, "2a0c10")
    write("en_pheasant", {"walk": (out, 11, True)}, WC, WA, 6)


def wheel(ph, r=5.0, n=9):
    """A knobbly metal wheel, eight times too big and averaged down. ph turns the treads and the notch in the hub."""
    N = 12
    yy, xx = np.mgrid[0:N * n, 0:N * n]
    u, v = (xx + 0.5) / n - N / 2, (yy + 0.5) / n - N / 2
    d, a = np.hypot(u, v), np.arctan2(v, u)
    knob = r - 0.35 + 0.55 * (np.cos(a * 9 + ph * 9) > 0)
    im = np.zeros((N * n, N * n, 4), np.float32)
    light = np.clip(0.55 + (u - v) / (2 * r) * 0.75, 0, 1)[..., None]
    tyre = rgb("20212a")[:3] * (1 - light) + rgb("8b93a6")[:3] * light
    im[..., :3], im[..., 3] = tyre, d < knob
    hub = d < 2.5
    gold = rgb("8a5a18")[:3] * (1 - light) + rgb("ffd670")[:3] * light
    im[hub, :3] = gold[hub]
    im[(d >= 2.5) & (d < 3.1), :3] = rgb("14141b")[:3]
    bx, by = 1.45 * np.cos(-ph), 1.45 * np.sin(-ph)
    im[np.hypot(u - bx, v - by) < 0.62, :3] = rgb("3b2a12")[:3]
    im[..., :3] *= im[..., 3:]
    g = np.stack([np.asarray(Image.fromarray(im[..., i]).resize((N, N), Image.BOX)) for i in range(4)], -1)
    g[..., :3] = np.clip(g[..., :3] / np.maximum(g[..., 3:], 1e-3), 0, 1)
    return hard_alpha(g.astype(np.float32), 0.5)


def en_minirover():
    """Three wheels on the side we see. The front axle is bare: he counts them."""
    fr, p = sheet_cells("en_walkers", 6, 4)
    src = fr[12].copy()
    src[p + 199:] = 0
    src[polygon(src.shape, [(p + x, p + y) for x, y in ((140, 192), (232, 186), (236, 210), (140, 210))])] = 0
    mast = [(400, 0), (520, 0), (520, 92), (462, 92), (452, 118), (425, 118), (430, 90), (400, 80)]
    hd = crop_poly(src, p, mast)
    body = src.copy()
    body[polygon(body.shape, [(p + x, p + y) for x, y in mast])] = 0
    out, S = [], 0.098
    for i in range(6):
        ph = i * 2 * np.pi / 9 / 6 * 3                                  # the tread pattern repeats after three frames of a third
        rock = (0, 0, 1, 1, 0, 0)[i]
        nod = (0, 0, 0, 1, 1, 1)[i]
        g = front(body, paste(np.zeros_like(body), hd, (p + 440, p + 110), (p + 440, p + 110 + nod * 6), 1.0, (0, -2, -4, -3, 0, 1)[i]))
        q = place(g, p + 340, p + 290, S, WC, (WA[0], WA[1] - 1 - rock), 0.8)
        low = np.zeros_like(q)
        hubs = [(-14, 34.5), (-4, 34.5), (6, 34.5), (16, 33.5)]
        for k, (x, y) in enumerate(hubs):                               # rocker arms
            j = 28 + (-9 if k < 2 else 9)
            seg(low, j, 30 - rock, 28 + x, y, "9aa6b8", 1)
            seg(low, j, 31 - rock, 28 + x, y + 1, "4b556a", 1)
        for k, (x, y) in enumerate(hubs[:3]):
            w = wheel(ph + k * 0.4)
            X, Y = 28 + x - 6, 34 - 6 + 1 - (1 if (i + k) % 6 == 2 else 0)
            m = w[..., 3] > 0.5
            low[Y:Y + 12, X:X + 12][m] = w[m]
        x, y = 28 + 16, 33                                              # the bare axle: bright steel stub, a loose nut, a torn wire
        for dx, dy, c in ((-1, -1, "39424f"), (0, -1, "8b96a8"), (1, -1, "b9c4d2"), (2, -1, "566074"), (-1, 0, "6b7688"), (0, 0, "1c202c"), (1, 0, "ffffff"), (2, 0, "a9b4c4"),
                          (-1, 1, "566074"), (0, 1, "cfd8e4"), (1, 1, "1c202c"), (2, 1, "7d889b"), (-1, 2, "2a303c"), (0, 2, "566074"), (1, 2, "566074"), (2, 2, "2a303c")):
            px(low, x + dx, y + dy, c)
        px(low, x + 1, y + 3, "ff5a4a")
        px(low, x + 1 + (i % 3 == 1), y + 4, "a8182a")
        if i in (1, 4):
            px(low, x + 3, y + 2, "ffe9a0")
        out.append(front(low, q))
        lm = low[..., 3] > 0.5                                          # wheels in front of the body
        lm[:29] = False
        out[-1][lm] = low[lm]
    out = finish(out, 30, 0.84, 1.15)
    for g in out:
        e = np.where((g[..., 2] > 0.8) & (g[..., 0] < 0.55) & (g[..., 1] > 0.6))
        e = [v[(e[1] > 38) & (e[0] < 20)] for v in e]
        if len(e[0]):
            x, y = int(np.median(e[1])), int(np.median(e[0]))
            px(g, x, y, "ffffff")
            px(g, x, y - 1, "b8fbff")
    write("en_minirover", {"walk": (out, 12, True)}, WC, WA, 6)


def en_robodog():
    fr, p = sheet_cells("en_walkers", 6, 4)
    src = fr[18]
    body = src.copy()
    keep = polygon(body.shape, [(p + x, p + y) for x, y in ((190, 0), (580, 0), (580, 118), (470, 118), (440, 108), (385, 104), (376, 136), (330, 139), (298, 130), (284, 104), (262, 104), (240, 104), (198, 92))])
    body[~keep] = 0
    thigh = crop_poly(src, p, [(196, 44), (232, 34), (264, 56), (264, 100), (246, 112), (212, 156), (180, 162), (146, 158), (142, 138), (152, 126), (180, 112), (196, 84)])
    shin = crop_poly(src, p, [(141, 136), (150, 126), (176, 132), (180, 150), (176, 168), (177, 222), (202, 244), (200, 262), (150, 262), (150, 222), (147, 166)])
    Hp, K, F = np.array([p + 223.0, p + 72.0]), np.array([p + 160.0, p + 149.0]), np.array([p + 174.0, p + 254.0])
    l1, l2 = np.linalg.norm(K - Hp), np.linalg.norm(F - K)
    a1, a2 = np.degrees(np.arctan2(*(K - Hp)[::-1])), np.degrees(np.arctan2(*(F - K)[::-1]))

    def leg(im, hip, foot, dark=1.0):
        d = foot - hip
        D = min(np.linalg.norm(d), l1 + l2 - 1)
        base = np.arctan2(d[1], d[0])
        k = np.arccos(np.clip((l1 ** 2 + D ** 2 - l2 ** 2) / (2 * l1 * D), -1, 1))
        t1 = base + k                                                   # the knee points backwards
        kn = hip + l1 * np.array([np.cos(t1), np.sin(t1)])
        t2 = np.arctan2(foot[1] - kn[1], foot[0] - kn[0])
        s2, s1 = shin.copy(), thigh.copy()
        s1[..., :3] *= dark
        s2[..., :3] *= dark
        im = paste(im, s2, tuple(K), tuple(kn), 1.0, -(np.degrees(t2) - a2))
        return paste(im, s1, tuple(Hp), tuple(hip), 1.0, -(np.degrees(t1) - a1))
    path = [(46, 0), (4, 0), (-40, 0), (-52, 22), (-8, 38), (40, 20)]
    out = []
    for i in range(6):
        bob = (0, 5, 3, 0, 5, 3)[i]
        g = np.zeros_like(src)
        for hx, ph, near in ((252, 3, False), (430, 0, False)):
            dx, up = path[(i + ph) % 6]
            hip = np.array([p + hx, p + 74.0 + bob])
            g = leg(g, hip, np.array([p + hx + dx, p + 250.0 - up]), 0.62)
        b = np.zeros_like(body)
        b[bob:] = body[:-bob or None]
        g = front(g, b)
        for hx, ph in ((223, 0), (402, 3)):
            dx, up = path[(i + ph) % 6]
            hip = np.array([p + hx, p + 72.0 + bob])
            g = leg(g, hip, np.array([p + hx + dx, p + 254.0 - up]))
        out.append(place(g, p + 345, p + 256, 0.095, WC, WA, 0.8))
    out = finish(out, 24, 0.78, 1.1)
    for i, g in enumerate(out):                                        # the sensor bar scans
        e = np.where((g[..., 0] > 0.75) & (g[..., 1] < 0.55) & (g[..., 2] < 0.35))
        if len(e[0]):
            x0, x1, y = e[1].min(), e[1].max(), int(np.median(e[0]))
            for x in range(x0, x1 + 1):
                px(g, x, y, "ff3b2e")
            px(g, x0 + (i % (x1 - x0 + 1)), y, "ffe0a0")
    write("en_robodog", {"walk": (out, 11, True)}, WC, WA, 6)


# ------------------------------------------------------------------ floaters, cell 48x48, anchor 24,40
FC, FA = (48, 48), (24, 40)


def small(k, s, cell, anc, mid=None, base=None, sharpen=0.8):
    fr, p = sheet_cells("en_small", 8, 4)
    b = box(fr[k])
    ax = (b[0] + b[2]) / 2 if mid is None else p + mid
    return place(fr[k], ax, base if base is not None else (b[1] + b[3]) / 2 + 12.5 / s, s, cell, anc, sharpen)


def en_germ():
    out = finish([small(k, 0.128, FC, FA) for k in range(4)], 20, 0.8, 1.2)
    for g in out:                                                      # whites of the eyes whiter, a black pupil in each
        lab = oklab(g[..., :3])
        white = (lab[..., 0] > 0.70) & (np.hypot(lab[..., 1], lab[..., 2]) < 0.075) & (g[..., 3] > 0.5)
        cc, n = ndi.label(ndi.binary_closing(white, iterations=1))
        size = sorted(((cc == i).sum(), i) for i in range(1, n + 1))[-2:]
        for _, i in size:
            m = cc == i
            g[m & white, :3] = rgb("f6f7e2")[:3]
            y, x = [int(round(v)) for v in ndi.center_of_mass(m)]
            px(g, x + 1, y, "10240c")
            px(g, x, y, "10240c")
            px(g, x + 1, y + 1, "2c4a1c")
    write("en_germ", {"float": (out, 7, True)}, FC, FA, 4)


def en_dust():
    out = finish([small(k, 0.128, FC, FA) for k in range(4, 8)], 18, 0.8, 1.15)
    write("en_dust", {"float": (out, 6, True)}, FC, FA, 4)


def en_orb():
    out = []
    for i, k in enumerate((8, 9, 10, 11)):
        fr, p = sheet_cells("en_small", 8, 4)
        b = box(fr[k])
        out.append(small(k, 0.13, FC, FA, b[0] - p + 95, b[1] + 93 + 12.5 / 0.13))      # the ball sits on the hit box, the cable hangs below
    out = finish(out, 22, 0.78, 1.1)
    res = []
    for i, g in enumerate(out):                                        # the light ring breathes
        L = oklab(g[..., :3])[..., 0]
        ring = (L > 0.86) & (g[..., 3] > 0.5)
        h = g.copy()
        h[ring, :3] = rgb(("ffffff", "e6f2ff", "ffffff", "f3f9ff")[i])[:3]
        lab = oklab(g[..., :3])
        iris = (lab[..., 2] < -0.02) & (L > 0.25) & (L < 0.62) & ndi.binary_dilation(ring, iterations=5) & ~ring
        h[iris, :3] = np.clip(h[iris, :3] * np.array([0.9, 1.35, 1.75]) + np.array([0.02, 0.05, 0.12]), 0, 1)
        gl = ndi.binary_dilation(ring, iterations=1) & ~ring & (g[..., 3] > 0.5) & (L < 0.45)
        h[gl, :3] = h[gl, :3] * 0.6 + rgb("7fc4ff")[:3] * 0.4
        res.append(h)
    write("en_orb", {"float": (res, 5, True)}, FC, FA, 4)


# ------------------------------------------------------------------ hoppers, cell 44x44, feet on 22,40
HC, HA = (44, 44), (22, 40)


def hopper(name, first, s, base, n=24, gamma=0.84, sat=1.15, mids=(None,) * 4):
    fr, p = sheet_cells("en_small", 8, 4)
    out = finish([small(first + i, s, HC, HA, mids[i], p + base) for i in range(4)], n, gamma, sat)
    write(name, {"sit": (out[:2], 4, True), "hop": (out[2:], 8, False)}, HC, HA, 4)


# ------------------------------------------------------------------ drone, cell 64x40, anchor 32,28
def en_drone():
    fr, p = sheet_cells("en_small", 8, 4)
    DC, DA = (64, 40), (32, 28)
    out, S = [], 0.15
    for i, k in enumerate((28, 29, 28, 29, 31)):
        f = fr[k]
        b = box(f)
        out.append(place(f, p + 236, p + (150, 146, 150, 146, 148)[i] + 18, S, DC, (32, 24 + (0, 0, -1, 0, 0)[i]), 0.8))
    out = finish(out, 22, 0.70, 1.1)
    res = []
    for i, g in enumerate(out):
        h = g.copy()
        a = g[..., 3] > 0.5
        ys, xs = np.where(a)
        # spinning rotors: two bright flat discs that change length from frame to frame
        left = xs < xs.min() + 9
        rx, ry = xs[left].min() + 3, ys[left].min() - 1
        right = (xs > 32) & (ys < ys.min() + 4)
        qx, qy = int(xs[right].mean()), ys[right].min() - 1
        for cx, cy, w0 in ((rx, ry, 7), (qx, qy, 9)):
            w = w0 - (0, 3, 1, 4, 2)[i]
            for x in range(cx - w0, cx + w0 + 1):
                d = abs(x - cx)
                px(h, x, cy, "cfe9ff" if d <= w else "8fb6d8", 0.85 if d <= w else 0.35)
                if d < w0 - 2 and (x + i) % 2:
                    px(h, x, cy + 1, "8fb6d8", 0.4)
        # the bar it carries is as black as the night: give it a lit edge
        if i < 4:
            low = np.where(a & (np.mgrid[0:40, 0:64][0] >= ys.max() - 5))
            x0, x1, y0, y1 = low[1].min(), low[1].max(), ys.max() - 5, ys.max()
            for y in range(y0, y1 + 1):
                m = np.where(a[y])[0]
                for x in m:
                    px(h, x, y, "0c0b14")
                if len(m):
                    px(h, m.max(), y, "5b6484")
            for x in range(x0, x1 + 1):
                c = np.where(a[y0:, x])[0]
                if len(c):
                    px(h, x, y0 + c[0], "8d97bd")
        res.append(h)
    write("en_drone", {"fly": (res[:4], 14, True), "drop": (res[4:], 1, False)}, DC, DA, 5)


# ------------------------------------------------------------------ ink sprayers, cell 72x68, feet on 36,64
MC, MA = (72, 68), (36, 64)
MEN = {  # row, scale of the walk sheet, scale of the spray sheet, middle of the walk cells, middles of the three spray cells, palette, gamma, saturation
    "en_suit": dict(row=0, s=0.146, s2=0.142, mids=[(155, 196), (176, 172), (168, 172), (182, 172), (155, 196), (176, 172), (168, 172), (182, 172)], n=26, gamma=0.60, sat=1.0),
    "en_hazmat": dict(row=1, s=0.137, s2=0.147, mids=None, n=26, gamma=0.80, sat=1.05),
    "en_guard": dict(row=2, s=0.134, s2=0.138, mids=None, n=30, gamma=0.68, sat=1.12),
}


def man(name):
    o = MEN[name]
    walk, p = sheet_cells("walk_men", 8, 3)
    act, q = sheet_cells("en_sprayers", 9, 3)
    r = o["row"]
    w = walk[r * 8:r * 8 + 8]
    ground = max(box(f)[3] for f in w)
    hx = [head_x(f) for f in w]                                         # the head stays put, the legs do the walking
    out = []
    for i, f in enumerate(w):
        b = box(f)
        lift = (0, 0, 0, 1)[i % 4]
        out.append(place(f, hx[i] - 8, b[3] + lift / o["s"], o["s"], MC, MA, 0.8))
    a = act[r * 9 + 6:r * 9 + 9]
    ha = [head_x(f) for f in a]
    for i, f in enumerate(a):
        b = box(f)
        out.append(place(f, ha[i] + (-8, 14, 34)[i], b[3], o["s2"], MC, MA, 0.8))
    out = finish(out, o["n"], o["gamma"], o["sat"], rimp=0.5)
    out = [MARK[name](g, i) for i, g in enumerate(out)]
    write(name, {"walk": (out[:8], 10, True), "wind": (out[8:10], 6, False), "spray": (out[10:], 1, False)}, MC, MA, 6)


def head_x(f):
    b = box(f)
    top = f[b[1]:b[1] + 70, :, 3] > 0.5
    return float(np.median(np.where(top)[1]))


def can(g, i, y0=0, y1=34):
    """The spray can in the outstretched hand: steel edge, red cap, so that you see what is coming."""
    if i < 9:
        return g
    a = g[..., 3] > 0.5
    xs = np.where(a[y0:y1].any(0))[0]
    x1 = xs.max()
    ys = np.where(a[y0:y1, x1 - 3:x1 + 1].any(1))[0] + y0
    t, bt = ys.min(), ys.max()
    x = x1 - 3
    for yy in range(t + 1, bt + 1):
        for k, c in enumerate(("12131c", "2b3044", "8f9cb8")):
            px(g, x + k, yy, c)
    for k, c in enumerate(("8f9cb8", "cfd9ea", "ffffff")):
        px(g, x + k, t + 1, c)
    px(g, x + 1, t, "ff3b4e")
    px(g, x + 1, t - 1, "a8182a")
    g[t:bt + 1, x1] = 0
    return g


INK = ["0a0b12", "161925", "242a3c", "384058", "525d7c", "7f8db0"]


def mark_suit(g, i):
    """Black cloth in cold light, and the bar over his eyes: pure black, wider than the face, with a lit edge."""
    lab = oklab(g[..., :3])
    L, C = lab[..., 0], np.hypot(lab[..., 1], lab[..., 2])
    a = g[..., 3] > 0.5
    yy = np.mgrid[0:g.shape[0], 0:g.shape[1]][0]
    cloth = a & (C < 0.045) & (L < 0.60) & (yy > a.any(1).argmax() + 11)
    g = map_ramp(g, cloth.astype(np.uint8), 1, ramp_of(INK), 0.14, 0.56, 0.9)
    top = a.any(1).argmax()
    head = np.zeros_like(a)
    head[top:top + 12] = True
    dark = np.where(head & a & (L < 0.2) & (np.abs(np.mgrid[0:a.shape[0], 0:a.shape[1]][1] - np.median(np.where(a[top:top + 5])[1])) < 10))
    y = int(round(np.median(dark[0]))) if len(dark[0]) >= 6 else top + 6
    hc = np.median(np.where(a[top:top + 5])[1])                         # look at the head only, not at the outstretched arm
    face = np.where(a[y + 2])[0]
    x1 = face[np.abs(face - hc) < 9].max()
    for k in range(-5, 3):
        for d in (-1, 0, 1):
            px(g, x1 + k, y + d, "040308")
    for k in range(-5, 3):
        px(g, x1 + k, y - 1, "323a56")
    px(g, x1 + 2, y - 1, "9fb4e0")
    px(g, x1 + 2, y, "5a6690")
    return can(g, i)


def mark_plain(g, i):
    return can(g, i)


MARK = {"en_suit": mark_suit, "en_hazmat": mark_plain, "en_guard": mark_plain}
ALL = {"en_suit": lambda: man("en_suit"), "en_hazmat": lambda: man("en_hazmat"), "en_guard": lambda: man("en_guard"), "en_marmot": en_marmot, "en_pheasant": en_pheasant, "en_minirover": en_minirover, "en_robodog": en_robodog,
       "en_germ": en_germ, "en_dust": en_dust, "en_orb": en_orb,
       "en_flea": lambda: hopper("en_flea", 12, 0.125, 280), "en_kernel": lambda: hopper("en_kernel", 16, 0.132, 242, mids=(230, 222, 232, 232)),
       "en_rock": lambda: hopper("en_rock", 20, 0.115, 262, 20), "en_can": lambda: hopper("en_can", 24, 0.115, 281, mids=(228, 214, 240, 226)), "en_drone": en_drone}
if __name__ == "__main__":
    for n in (sys.argv[1:] or ALL):
        ALL[n]()
