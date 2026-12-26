#!/usr/bin/env python3
"""The room of lost_a5.py: one painting that shows the cold store twice, frozen and thawed, becomes arena_walkin.png,
arena_walkin_warm.png and the turning fans. Started by: lost_a5.py room"""
from cast_lib import *  # noqa: F403
from pixelize import grade

RAW5 = pathlib.Path("/home/claude/work/gen/a5")


def hx(s):
    return np.array([int(s[i:i + 2], 16) / 255 for i in (0, 2, 4)], np.float32)


RX = 480 / 1409
# (row of the painting, row of the screen): the ceiling comes ten rows down so that the health bar has it, fans and porthole keep their shape,
# plain wall and floor give way, and the edge of the floor lies on row 256
KNOTS = np.array([(0, 44 - 100 * RX), (130, 44 + 30 * RX), (250, 44 + 150 * RX), (335, 68 + 150 * RX), (420, 68 + 235 * RX), (791, 256), (960, 319.4)])
FANS = ((903.2, 186.2), (1013.7, 185.8))                                       # middle of the two fans in the cut panel
FANBOX = (290, 57, 74, 33)


def panels():
    im = load(RAW5 / "walkin.png")[..., :3]
    return im[:, 15:1424].copy(), im[:, 1455:2864].copy()                       # the painter hit the same lines twice, 15 px apart


def rows(P, a=0, b=320):
    """Rows a to b of the screen, area averaged from the painting."""
    pic = [Image.fromarray(P[..., i]) for i in range(3)]
    out = np.zeros((b - a, 480, 3), np.float32)
    for y in range(a, b):
        u, v = np.interp([y, y + 1], KNOTS[:, 1], KNOTS[:, 0])
        v = min(960, max(v, u + 1.5))
        for i in range(3):
            out[y - a, :, i] = np.asarray(pic[i].resize((480, 1), Image.BOX, box=(0, v - max(1.5, v - u), 1409, v)))[0]
    return out


def lattice(w, h, cell, seed):
    """Soft noise, 0..1."""
    g = np.random.default_rng(seed).random((h // cell + 3, w // cell + 3))
    y, x = np.mgrid[0:h, 0:w] / cell
    y0, x0 = y.astype(int), x.astype(int)
    fy, fx = y - y0, x - x0
    fy, fx = fy * fy * (3 - 2 * fy), fx * fx * (3 - 2 * fx)
    return (g[y0, x0] * (1 - fx) + g[y0, x0 + 1] * fx) * (1 - fy) + (g[y0 + 1, x0] * (1 - fx) + g[y0 + 1, x0 + 1] * fx) * fy


def retouch(A, frozen):
    lab = oklab(A)
    L = lab[..., 0]
    yy, xx = np.mgrid[0:320, 0:480].astype(np.float32)
    # the lamp on the ceiling goes: the light of this room is a bare bulb, and the theme swings it
    x0, x1 = 206, 274
    for y in range(8, 24):
        t = np.linspace(0, 1, x1 - x0)[:, None]
        base = lab[y, x0 - 8:x0].mean(0) * (1 - t) + lab[y, x1:x1 + 8].mean(0) * t
        fine = lab[y, x0 - 68:x1 - 68] - ndi.uniform_filter1d(lab[y, x0 - 68:x1 - 68], 15, axis=0)
        k = np.clip((23 - y) / 4, 0, 1) * np.clip((34 - np.abs(np.arange(x0, x1) - 240)) / 10, 0, 1)[:, None]
        lab[y, x0:x1] = lab[y, x0:x1] * (1 - k) + (base + fine) * k
    top = lab[11:15].mean(0)
    top = ndi.gaussian_filter1d(top, 9, axis=0)
    n = lattice(480, 12, 5, 3)
    for y in range(12):                                                         # above the painting: ceiling, going dark
        lab[y] = top * (0.42 + 0.045 * y) + ((n[y] - 0.5) * 0.03)[:, None] * np.array([1, 0, 0])
    # quiet behind the health bar, and no glare on the pipes
    m = np.clip(1.25 - np.hypot((xx - 240) / 150, (yy - 18) / 26), 0, 1)
    lab[..., 0] *= 1 - 0.34 * np.minimum(1, m * 1.6)
    pool = np.exp(-(((xx - 240) / 74) ** 2 + ((yy - 66) / 30) ** 2))
    lab[..., 0] *= 1 - (0.20 if frozen else 0.10) * pool
    if frozen:                                                                  # hoarfrost on the upper walls: thick under the ceiling, in the corners, and along the seams
        run = np.random.default_rng(11)
        n = np.zeros((320, 480))
        for x in range(480):                                                    # it grows down from the pipes in threads of unequal length, and up from the skirting
            n[:, x] = run.random()
        n = ndi.gaussian_filter1d(n, 0.8, axis=1)
        n = (n - n.min()) / (n.max() - n.min())
        slow = lattice(480, 320, 40, 12)
        reach = 58 + 62 * (0.35 * n + 0.65 * slow) + 16 * np.clip((np.abs(xx - 240) - 60) / 120, 0, 1)
        w = np.clip((reach - yy) / 26, 0, 1) * (yy > 53)
        w = w * (0.72 + 0.5 * (lattice(480, 320, 2, 13) - 0.5))
        w = np.clip(w + 0.35 * np.clip(ndi.gaussian_filter((L - ndi.gaussian_filter(L, 5)).clip(0, 1), 1.2) * 14, 0, 1) * (yy > 53) * (yy < 118), 0, 1)
        w *= np.clip((xx - 79) / 26, 0, 1) * np.clip((401 - xx) / 26, 0, 1) * np.clip((yy - 52) / 8, 0, 1) * ~((xx > 285) & (xx < 366) & (yy > 54) & (yy < 97))          # the walls, not the racks and not the cooler
        frost_ = oklab(hx("aac4ee")[None])[0]
        lab = lab * (1 - 0.36 * w[..., None]) + frost_ * 0.36 * w[..., None]
    # where he runs it is calmer: the plastic strips lose some of their glitter
    m = (np.clip((xx - 250) / 5, 0, 1) * np.clip((373 - xx) / 5, 0, 1) * np.clip((yy - 104) / 6, 0, 1) * np.clip((206 - yy) / 4, 0, 1))
    mean = ndi.gaussian_filter(lab[..., 0], 7)
    lab[..., 0] = lab[..., 0] * (1 - m) + (mean + (lab[..., 0] - mean) * 0.62 - 0.018) * m
    lab[..., 0] -= 0.02 * np.clip((yy - 104) / 10, 0, 1) * np.clip((250 - yy) / 10, 0, 1)
    out = np.clip(from_oklab(lab), 0, 1).astype(np.float32)
    # the edge he stands on: one clean line of light, the slab under it, then nothing much
    edge = hx("9db9ee" if frozen else "b98f5c")
    k = (0.62 + 0.38 * np.exp(-((xx[0] - 240) / 120) ** 2))[:, None]
    grain = (0.86 + 0.14 * lattice(480, 1, 6, 21)[0])[:, None]
    out[256] = edge * k * grain
    out[257] = out[257] * 0.45 + edge * 0.30 * k
    out[258:] *= np.linspace(0.95, 0.55, 62)[:, None, None]
    return out


def blades(P, a, frozen):
    """The painting with four blades behind each grille, turned by a (radians)."""
    out = P.copy()
    Lp = oklab(P)[..., 0]
    for k, (cx, cy) in enumerate(FANS):
        x0, y0, r = int(cx) - 46, int(cy) - 46, 40.0
        yy, xx = np.mgrid[y0:y0 + 93, x0:x0 + 93].astype(np.float32)
        d, t = np.hypot(xx - cx, yy - cy), np.arctan2(yy - cy, xx - cx)
        sub = Lp[y0:y0 + 93, x0:x0 + 93]
        spoke = ndi.gaussian_filter((sub > (0.40 if frozen else 0.30)).astype(np.float32), 0.7) > 0.4
        hole = (d < r) & (d > 11) & ~spoke
        ph = np.mod((t - a - 0.5 * k - d * 0.012) / (np.pi / 2), 1)
        lit = np.clip(1 - np.abs(ph - 0.28) / 0.28, 0, 1)
        dark, light = (hx("050916"), hx("2f4f86")) if frozen else (hx("060505"), hx("4a382a"))
        c = dark + (light - dark) * ((0.25 + 0.75 * lit) * (ph < 0.56))[..., None] * np.clip(d / r, 0.35, 1)[..., None]
        q = out[y0:y0 + 93, x0:x0 + 93]
        q[hole] = c[hole]
    return out


def room():
    cold, hot = panels()
    names, pals = ("arena_walkin", "arena_walkin_warm"), []
    for n, P, frozen in zip(names, (cold, hot), (True, False)):
        a = retouch(rows(blades(P, 0, frozen)), frozen)
        a = np.dstack([a, np.ones(a.shape[:2])]).astype(np.float32)
        a = grade(a, 0.97, 1.04)
        pal = palette([a], 76)
        pals.append(pal)
        out = snap(a, pal, 0.22)
        out[..., 3] = 1
        save(out, n)
    # the fans, turning: six pictures each, cut from the very same place
    x, y, w, h = FANBOX
    N = 6
    sh = np.zeros((h * 2, w * N, 4), np.float32)
    parts = {}
    for j, (P, frozen) in enumerate(((cold, True), (hot, False))):
        for i in range(N):
            a = retouch_strip(blades(P, i / N * np.pi / 2, frozen), frozen, y, y + h)[:, x:x + w]
            q = snap(np.dstack([a, np.ones(a.shape[:2])]).astype(np.float32), pals[j], 0.0)
            yy, xx = np.mgrid[y:y + h, x:x + w] + 0.5
            disc = np.zeros((h, w), bool)
            for cx, cy in FANS:                                                 # only what is inside the two rings: the wall around them thaws with the picture
                disc |= np.hypot(xx - cx * RX, yy - np.interp(cy, KNOTS[:, 0], KNOTS[:, 1])) < 13.8
            q[..., 3] = disc
            q[..., :3] *= q[..., 3:]
            sh[j * h:(j + 1) * h, i * w:(i + 1) * w] = q
            parts[("cold%d" if frozen else "warm%d") % i] = [i * w, j * h, w, h, 0, 0]
    save(sh, "walkin_fans", {"type": "parts", "at": [x, y], "parts": parts})


def retouch_strip(P, frozen, a, b):
    full = rows(P)
    return grade(np.dstack([retouch(full, frozen), np.ones((320, 480))]).astype(np.float32), 0.97, 1.04)[a:b, :, :3]
