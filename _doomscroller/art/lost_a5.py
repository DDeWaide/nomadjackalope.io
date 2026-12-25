#!/usr/bin/env python3
"""Episode 007, level 3 (WALK-IN): the chest freezer, the lasagna in it, the cold store around it.

Two paintings (freezer.png, walkin.png in work/gen/a5) become
  freezer  boss_freezer.png    sprite sheet, cell 176x144, feet on (88, 138), seen from its front and a little from the left.
                               The front is one and the same in all pictures; ears, cord, display, icicles and steam are drawn here.
                               Its json also names the glass of the display in every picture (display: x, y, w, h, tilt)
  lasagna  reveal_lasagna.png  'idle' = 'big' (120 px wide) and 'small' (48 px), with a blank strip of tape (json: label)
  room     arena_walkin.png and arena_walkin_warm.png, the same room frozen and thawed, line for line, and walkin_fans.png
Run: lost_a5.py [freezer] [lasagna] [room]      (nothing = all)
"""
import json
import sys

from cast_lib import *  # noqa: F403
from pixelize import grade

RAW5 = pathlib.Path("/home/claude/work/gen/a5")


def hx(s):
    return np.array([int(s[i:i + 2], 16) / 255 for i in (0, 2, 4)], np.float32)


def dot(im, x, y, col, a=1.0):
    x, y = int(round(x)), int(round(y))
    if 0 <= x < im.shape[1] and 0 <= y < im.shape[0]:
        im[y, x, :3] = hx(col)
        im[y, x, 3] = max(im[y, x, 3], a)


# ============================================================ the freezer: cutting the painting apart
CELL, AN = (176, 144), (88, 138)
SX, SY = 0.25, 0.278                    # it is painted a little too flat
MID, BASE, SHEAR = 358, 451, 0.022      # middle and foot of the box in the painting; the shear lays rim and bottom level
OFF = [(0, 16), (1, 16), (8, 16), (13, 16), (0, 0)]         # where the five poses sit against the fifth: closed, ajar, open, jammed, dark
FRONT = [(60, 226), (96, 240), (112, 258), (124, 271), (140, 277), (380, 272), (500, 268), (622, 263), (690, 262), (690, 490), (60, 490)]
SS = 4
PAD = 220


def line_y(pts, w):
    return np.interp(np.arange(w) - PAD, [q[0] for q in pts], [q[1] for q in pts]) + PAD


def poses():
    """The five freezers in one common place, all with the very same front (the one with the round dent)."""
    fr, p = cells(load(RAW5 / "freezer.png"), 4, 2)
    assert p == PAD
    out = []
    for (ox, oy), f in zip(OFF, fr[:5]):
        out.append(np.roll(np.roll(solid(f), -oy, 0), -ox, 1))
    m = polygon(out[0].shape, [(PAD + x, PAD + y) for x, y in FRONT])
    for f in out[:4]:
        f[m] = out[4][m]
    return out


def moved(f, dx=0.0, dy=0.0):
    return np.stack([ndi.shift(f[..., i], (dy, dx), order=1) for i in range(4)], -1)


def put(dst, src):
    a = (src[..., 3:] > 0.5).astype(np.float32)
    return dst * (1 - a) + src * a


def closed(P, up=0.0):
    """Lid shut. up > 0: it rattles, a dark slit opens."""
    f = P[0].copy()
    if up <= 0:
        return f
    seam = line_y([(60, 214), (95, 222), (128, 258), (142, 261), (380, 256), (622, 250), (700, 249)], f.shape[1])
    yy = np.arange(f.shape[0])[:, None]
    lid = f * (yy < seam[None])[..., None]
    body = f * (yy >= seam[None])[..., None]
    slit = (yy >= seam[None] - up - 2) & (yy < seam[None] + 3) & (P[0][..., 3] > 0.5)
    body[slit] = [*hx("0b1018"), 1]
    return put(body, moved(lid, 0, -up))


def ajar(P, up, inside):
    """Lid up by a hand: the front edge rises, the top of the lid is seen flatter. inside = what one sees through the gap."""
    f = P[1]
    h, w = f.shape[:2]
    seam = line_y([(60, 196), (90, 212), (97, 218), (135, 246), (150, 250), (380, 246), (622, 239), (700, 237)], w)
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    lid = f * (yy < seam[None])[..., None]
    back, brow = PAD + 170, PAD + 213                    # far edge of the lid, upper edge of its front lip
    k = 1 - up / (brow - back)
    src = np.where(yy < brow - up, np.where(yy < back, yy, back + (yy - back) / max(k, 0.05)), yy + up)
    lid = np.stack([ndi.map_coordinates(lid[..., i], [src, xx], order=1, mode="constant") for i in range(4)], -1)
    return put(inside, lid)


def behind(P):
    """The freezer from behind, lid shut: no display, the dents on the other side."""
    f = P[0].copy()
    y0, y1 = PAD + 274, PAD + 352
    clean = f[y0:y1, PAD + 196:PAD + 302].copy()
    f[y0:y1, PAD + 334:PAD + 440] = np.where(f[y0:y1, PAD + 334:PAD + 440, 3:] > 0.5, clean, f[y0:y1, PAD + 334:PAD + 440])
    a, b = PAD + 150, PAD + 600
    m = np.zeros(f.shape[:2], bool)
    m[PAD + 280:PAD + 438, a:b] = True
    f = np.where(m[..., None], np.concatenate([f[:, :a], f[:, a:b][:, ::-1], f[:, b:]], 1), f)
    top = [int(np.where(f[:, PAD + x, 3] > 0.5)[0][0]) for x in (128, 225, 430, 525)]          # the hinges are on this side now: off with the far ones
    for x0, x1, a, b in ((132, 222, top[0], top[1]), (434, 522, top[2], top[3])):
        for x in range(x0, x1):
            f[:int(round(a + (b - a) * (x - x0) / (x1 - x0))), PAD + x] = 0
    return f


def coil(im, b):
    """The black grid on its back, two plates that hold the lid, a label nobody can read."""
    x0, y0 = [int(round(v)) for v in b.at(47, 96)]
    x1, y1 = [int(round(v)) for v in b.at(139, 129)]
    for x in range(x0 + 2, x1 - 1, 5):                                          # thin wires, with the shade they throw
        im[y0:y1, x + 1, :3] = im[y0:y1, x + 1, :3] * 0.80
        im[y0:y1, x, :3] = hx("4c4e59")
    rows = list(range(y0 + 1, y1 - 1, 5))
    for i, y in enumerate(rows):                                                # one long tube, back and forth
        im[y + 2, x0:x1, :3] = im[y + 2, x0:x1, :3] * 0.72
        im[y, x0:x1, :3] = hx("5d606d")
        im[y + 1, x0:x1, :3] = hx("1d1e26")
        if i + 1 < len(rows):
            x = x1 - 2 if i % 2 == 0 else x0
            im[y:rows[i + 1] + 1, x:x + 2, :3] = hx("1d1e26")
            im[y:rows[i + 1] + 1, x, :3] = hx("4a4d59")
    X, Y = [int(round(v)) for v in b.at(121, 99)]
    im[Y:Y + 9, X:X + 14, :3] = hx("8b8f9b"); im[Y, X:X + 14, :3] = hx("c7ccd6"); im[Y + 8, X:X + 14, :3] = hx("4a4d58")
    for k, n in ((2, 9), (4, 7), (6, 10)):
        im[Y + k, X + 2:X + 2 + n, :3] = hx("666a77")
    for cx in (45, 119):                                                        # the plates of the two hinges, now on our side
        X, Y = [int(round(v)) for v in b.at(cx, 74)]
        X1, Y1 = [int(round(v)) for v in b.at(cx + 10, 93)]
        im[Y - 1:Y1 + 1, X - 1:X1 + 1, :3] = hx("15141c")
        im[Y:Y1, X:X1, :3] = hx("69707d")
        im[Y:Y1, X, :3] = hx("a5adba"); im[Y, X:X1, :3] = hx("c2cad6"); im[Y:Y1, X1 - 1, :3] = hx("474c58")
        m = [int(round(v)) for v in b.at(cx, 81)][1]
        im[m, X:X1, :3] = hx("23242c"); im[m + 1, X:X1, :3] = hx("9aa2b0"); im[m + 2, X:X1, :3] = hx("565b68"); im[m + 3, X:X1, :3] = hx("23242c")          # the pin they turn on
        for sy_ in (Y1 - 5,):
            im[sy_, X + 4:X + 6, :3] = hx("2b2830"); im[sy_ - 1, X + 4, :3] = hx("9a6240")


def cellar(P):
    """The open box without its lid."""
    f = P[2].copy()
    m = polygon(f.shape, [(PAD + x, PAD + y) for x, y in ((112, -40), (640, -40), (640, 190), (600, 200), (128, 203), (112, 190))])
    f[m] = 0
    return f


def warm(f, lo=0.30, hi=0.98):
    """The same light, but from an oven: whatever is icy blue takes the colour of a kitchen window."""
    lab = oklab(f[..., :3])
    ramp = ramp_of(["2a1410", "4e2414", "80381a", "ad5a20", "cf7a2e", "e39a44", "eeb05c", "f4c27a"])          # not up to white: the scene adds its own light
    w = np.clip((-lab[..., 1] - lab[..., 2] * 0.6 - 0.012) / 0.035, 0, 1) * (f[..., 3] > 0.5)
    m = polygon(f.shape, [(PAD + x, PAD + y) for x, y in ((140, 258), (128, 214), (150, 200), (584, 198), (604, 214), (606, 246), (380, 256))])
    w = np.maximum(w, ndi.gaussian_filter((m & (lab[..., 0] > 0.62)).astype(np.float64), 2.0))
    lid = polygon(f.shape, [(PAD + x, PAD + y) for x, y in ((130, 190), (132, 20), (600, 22), (596, 192))])
    down = np.clip((np.mgrid[0:f.shape[0], 0:f.shape[1]][0] - PAD - 20) / 170, 0, 1)
    w = np.maximum(w, lid * (0.30 + 0.35 * down) * (lab[..., 0] > 0.45))
    w = ndi.gaussian_filter(w, 1.0)
    t = np.clip((lab[..., 0] - lo) / (hi - lo), 0, 1) * (len(ramp) - 1)
    a, b = np.floor(t).astype(int), np.minimum(np.floor(t).astype(int) + 1, len(ramp) - 1)
    c = ramp[a] * (1 - (t - a)[..., None]) + ramp[b] * (t - a)[..., None]
    out = f.copy()
    out[..., :3] = np.clip(from_oklab(lab * (1 - w[..., None]) + c * w[..., None]), 0, 1)
    return out


def turned(P, i, poly, pivot, deg, scale=(1, 1)):
    """The lid of pose i, turned round a point of the painting."""
    f = P[i]
    m = polygon(f.shape, [(PAD + x, PAD + y) for x, y in poly])
    lid, rest = f * m[..., None], f * ~m[..., None]
    h, w = f.shape[:2]
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    t = np.radians(deg)
    dx, dy = xx - PAD - pivot[0], yy - PAD - pivot[1]
    sx, sy = (dx * np.cos(t) - dy * np.sin(t)) / scale[0] + PAD + pivot[0], (dx * np.sin(t) + dy * np.cos(t)) / scale[1] + PAD + pivot[1]
    lid = np.stack([ndi.map_coordinates(lid[..., k], [sy, sx], order=1, mode="constant") for k in range(4)], -1)
    return put(rest, lid)


LID_JAM = [(150, 188), (170, 160), (220, -20), (680, 60), (640, 120), (600, 196), (586, 206), (380, 188), (196, 182), (180, 192)]


# ============================================================ from the painting to the cell
class Bend:
    """How the whole box sits in the cell: moved, squashed, tilted round the middle of its foot (degrees, clockwise)."""

    def __init__(self, dx=0, dy=0, sx=1.0, sy=1.0, rot=0.0, pivot=0):
        self.dx, self.dy, self.sx, self.sy, self.rot, self.pivot = dx, dy, sx, sy, rot, pivot

    def to_src(self, x, y):
        u, v = x - AN[0] - self.dx - self.pivot, y - AN[1] - self.dy
        t = np.radians(self.rot)
        u, v = u * np.cos(t) + v * np.sin(t), -u * np.sin(t) + v * np.cos(t)
        X = (u + self.pivot) / (SX * self.sx) + MID
        return X, v / (SY * self.sy) + BASE - SHEAR * (X - 130)

    def at(self, x, y):
        """Where a point of the resting cell ends up."""
        u, v = (x - AN[0]) * self.sx - self.pivot, (y - AN[1]) * self.sy
        t = np.radians(self.rot)
        return u * np.cos(t) - v * np.sin(t) + AN[0] + self.dx + self.pivot, u * np.sin(t) + v * np.cos(t) + AN[1] + self.dy


def render(f, b, cut=True):
    W, H = CELL[0] * SS, CELL[1] * SS
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    X, Y = b.to_src((xx + 0.5) / SS, (yy + 0.5) / SS)
    pm = f.copy()
    pm[..., :3] *= pm[..., 3:]
    big = np.stack([ndi.map_coordinates(pm[..., i], [Y + PAD - 0.5, X + PAD - 0.5], order=1, mode="constant") for i in range(4)], -1)
    q = big.reshape(CELL[1], SS, CELL[0], SS, 4).mean((1, 3))
    a = q[..., 3]
    rgb = np.where(a[..., None] > 0.02, q[..., :3] / np.maximum(a[..., None], 1e-3), 0)
    k = np.array([[0, 1, 0], [1, 2, 1], [0, 1, 0]], np.float32)
    den = ndi.convolve(a, k, mode="constant")[..., None]
    blur = np.where(den > 1e-3, np.stack([ndi.convolve(rgb[..., i] * a, k, mode="constant") for i in range(3)], -1) / np.maximum(den, 1e-3), rgb)
    rgb = np.where(a[..., None] > 0.02, rgb + (rgb - blur) * 0.5, rgb)
    out = hard_alpha(np.dstack([np.clip(rgb, 0, 1), a]).astype(np.float32), 0.5)
    if cut:
        out[AN[1]:] = 0                                                        # the floor hides what sinks into it
    return out


# ============================================================ what is drawn on the finished pixels: ears, cord, display, icicles, steam
def spot(X, Y, b=None):
    """A point of the painting, in the cell."""
    x, y = (X - MID) * SX + AN[0], (Y + SHEAR * (X - 130) - BASE) * SY + AN[1]
    return b.at(x, y) if b else (x, y)


def stamp(im, mask, col, a=1.0):
    im[mask, :3] = hx(col)
    im[mask, 3] = np.maximum(im[mask, 3], a)


def area(pts, ss=4):
    """Polygon in cell px -> its pixels (more than half covered)."""
    m = Image.new("L", (CELL[0] * ss, CELL[1] * ss), 0)
    ImageDraw.Draw(m).polygon([(x * ss, y * ss) for x, y in pts], fill=255)
    return np.asarray(m.resize(CELL, Image.BOX)) > 127


def grow1(m):
    n = m.copy()
    n[1:] |= m[:-1]; n[:-1] |= m[1:]; n[:, 1:] |= m[:, :-1]; n[:, :-1] |= m[:, 1:]
    return n


def ear(im, x, y, deg, ln=9.0, w=10.0, front=False):
    """A hinge that stands up behind the edge of the lid like a small ear. deg: how far it leans to the right."""
    t = np.radians(deg)
    ux, uy, vx, vy = np.sin(t), -np.cos(t), np.cos(t), np.sin(t)

    def q(u, v):
        return x + ux * u + vx * v, y + uy * u + vy * v

    def shape(g):
        h = w / 2 + g
        return area([q(-3, -h * 0.9), q(ln * 0.35, -h)] + [q(ln * 0.35 + (ln * 0.65 + g) * np.sin(k), -h * np.cos(k)) for k in np.linspace(0, np.pi, 9)] + [q(ln * 0.35, h), q(-3, h * 0.9)])
    lay = np.zeros_like(im)
    stamp(lay, shape(1.0), "15141c")
    body = shape(0)
    stamp(lay, body, "69707d")
    yy, xx = np.mgrid[0:CELL[1], 0:CELL[0]]
    cx, cy = q(ln * 0.4, 0)
    lit = (xx + 0.5 - cx) * -0.66 + (yy + 0.5 - cy) * -0.75                    # the bulb hangs up on the left
    stamp(lay, body & (lit > 1.9), "8d95a3")
    stamp(lay, body & (lit > 3.5), "c2cad6")
    stamp(lay, body & (lit < -2.0), "474c58")
    pin = area([q(ln * 0.42 + 1.7 * np.cos(k), 1.7 * np.sin(k)) for k in np.linspace(0, 6.28, 9)])
    stamp(lay, pin & body, "2b2830")
    dot(lay, cx - 0.5, cy - 0.5, "9a6240")
    m = lay[..., 3:] > 0.5
    im[:] = np.where(m & (True if front else im[..., 3:] < 0.5), lay, im)


def curve(pts, n=16):
    """Catmull-Rom through the points."""
    P = [np.array(p, float) for p in pts]
    P = [2 * P[0] - P[1]] + P + [2 * P[-1] - P[-2]]
    out = []
    for i in range(1, len(P) - 2):
        a, b, c, d = P[i - 1], P[i], P[i + 1], P[i + 2]
        for k in range(n):
            t = k / n
            out.append(0.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return np.array(out + [P[-2]])


def cord(im, pts):
    """The old white cable, its tail, with the plug as the tip. The body is drawn over its root."""
    q = curve([(x, y + AN[1] - 134) for x, y in pts], 24)
    core = np.zeros(im.shape[:2], bool)
    for x, y in q:
        for dx in (0, 1):
            for dy in (0, 1):
                X, Y = int(np.floor(x)) + dx, int(np.floor(y)) + dy
                if 0 <= X < CELL[0] and 0 <= Y < CELL[1]:
                    core[Y, X] = True
    d = q[-1] - q[-9]
    u = d / max(1e-6, np.hypot(*d))
    v = np.array([-u[1], u[0]])
    e = q[-1]

    def at(a, b):
        return tuple(e + u * a + v * b)
    plug = area([at(-1, -2.2), at(1.4, -3.3), at(5.6, -3.3), at(5.6, 3.3), at(1.4, 3.3), at(-1, 2.2)])
    pins = np.zeros_like(core)
    for s_ in (-1.7, 1.7):
        for a in np.arange(5.6, 9.6, 0.4):
            X, Y = [int(np.floor(c)) for c in at(a, s_)]
            if 0 <= X < CELL[0] and 0 <= Y < CELL[1]:
                pins[Y, X] = True
    lay = np.zeros_like(im)
    stamp(lay, grow1(core | plug) | pins, "15141c")
    stamp(lay, core, "8f8b80")
    up = np.zeros_like(core); up[1:] = core[:-1]
    stamp(lay, core & ~up, "ded9cb")
    stamp(lay, pins, "aeb6c2")
    stamp(lay, plug, "b9b4a6")
    up = np.zeros_like(plug); up[1:] = plug[:-1]
    lf = np.zeros_like(plug); lf[:, 1:] = plug[:, :-1]
    stamp(lay, plug & (~up | ~lf), "f0ecdf")
    dn = np.zeros_like(plug); dn[:-1] = plug[1:]
    stamp(lay, plug & ~dn, "7f7b70")
    a = lay[..., 3:] > 0.5
    im[:] = np.where(im[..., 3:] > 0.5, im, np.where(a, lay, im))           # behind the box


GLASS = (78, 93, 34, 13)                # the black glass of the display in the resting cell


def display(im, b):
    x, y, w, h = GLASS

    def quad(m, n):
        return area([b.at(*q) for q in ((x - m, y - n), (x + w + m, y - n), (x + w + m, y + h + n), (x - m, y + h + n))])
    o, i = quad(2, 2), quad(0, 0)
    stamp(im, quad(3, 3), "77716a")                                           # a shallow recess in the enamel
    stamp(im, o, "2b2c36")
    if abs(b.rot) < 0.1:
        X0, Y0 = [int(round(v)) for v in b.at(x - 2, y - 2)]
        X1, Y1 = [int(round(v)) for v in b.at(x + w + 2, y + h + 2)]
        im[Y0, X0:X1, :3] = hx("6b6e7c"); im[Y0:Y1, X0, :3] = hx("565966")
        im[Y1 - 1, X0:X1, :3] = hx("14141b"); im[Y0:Y1, X1 - 1, :3] = hx("1b1b23")
    stamp(im, i, "07070d")
    gx, gy = b.at(x + w - 9, y + 1)
    for k in range(5):                                                        # a tired reflection in one corner
        dot(im, gx + k, gy, "1d202c"); dot(im, gx + k + 3, gy + 1, "151722")
    cx, cy = b.at(x + w / 2, y + h / 2)
    if abs(b.rot) < 0.1:
        X0, Y0 = [int(round(v)) for v in b.at(x, y)]
        X1, Y1 = [int(round(v)) for v in b.at(x + w, y + h)]
        return [X0, Y0, X1 - X0, Y1 - Y0, 0]
    return [round(float(cx - w * b.sx / 2), 1), round(float(cy - h * b.sy / 2), 1), round(w * b.sx, 1), round(h * b.sy, 1), b.rot]


TEETH = [(146, 5), (160, 9), (172, 4), (214, 3), (226, 6), (287, 4), (300, 8), (313, 5), (415, 5), (428, 10), (441, 6), (453, 3), (520, 4), (533, 7), (584, 5), (597, 9)]


def icicles(im, b, up=0.0):
    """Small ones in tufts along the lip of the lid. With the lid ajar they look like teeth, but nobody said so."""
    for X, ln in TEETH:
        Y = np.interp(X, (142, 380, 622), (254, 249, 242)) - up
        x, y = [int(round(float(v))) for v in spot(X, Y, b)]
        dot(im, x - 1, y, "d7e9f4"), dot(im, x, y, "f4fbff"), dot(im, x + 1, y, "a5c8dd"), dot(im, x + 2, y, "5e8aa8")
        for j in range(1, ln):
            fat = j < ln * 0.55
            dot(im, x, y + j, "f0f9fe" if j < ln * 0.45 else ("cfe7f5" if j < ln - 1 else "9cc8e0"))
            dot(im, x + 1, y + j, "7fb0cd" if fat else "4d7c9b")
            if fat:
                dot(im, x + 2, y + j, "44708e")


def lip_light(im, b, up, col="7fe6ff"):
    """What shines out of the gap catches the lower edge of the lid."""
    level = spot(380, 246 - up, b)[1]
    for X in range(150, 618, 2):
        Y = np.interp(X, (150, 380, 622), (250, 246, 239)) - up
        x, y = spot(X, Y, b)
        dot(im, x, (level if b.rot == 0 else y) - 0.6, col)


def steam(im, i, n=4):
    """Hot air: soft puffs that climb out of the box, swell and thin out. Loops in n pictures. It is a grey veil, not a light:
    the glow of the oven behind it does the rest."""
    top, foot = 4, AN[1] - 56
    lay = np.zeros((CELL[1], CELL[0]), np.float32)
    yy, xx = np.mgrid[0:CELL[1], 0:CELL[0]] + 0.5
    rng = np.random.default_rng(4)
    for k in range(10):
        ph = ((k * 0.618 + i / n) % 1.0)
        x0 = 42 + (k * 37 % 92)
        y = foot - ph * (foot - top) * (0.72 + 0.28 * rng.random())
        x = x0 + np.sin(ph * 5 + k * 1.7) * 5 + ph * 8
        r = 3.5 + 7.5 * ph ** 0.7
        for dx, dy, q in ((0, 0, 1), (-0.75, 0.35, 0.72), (0.7, 0.45, 0.66), (0.15, -0.6, 0.6)):         # one puff is four lumps
            d = np.hypot(xx - x - dx * r, (yy - y - dy * r) * 1.1) / (r * q)
            lay = np.maximum(lay, np.clip((1 - d) * 2.4, 0, 1) * (1 - ph) ** 0.75 * min(1, ph * 6 + 0.25))
    dith = np.tile(np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16.0, (CELL[1] // 4, CELL[0] // 4))
    lev = np.floor(lay * 3 + dith) / 3                                          # three steps of thickness, woven where they meet
    q = np.clip((foot - yy) / (foot - top), 0, 1)[..., None]
    col = hx("c3ab94") * (1 - q) + hx("a3a7b8") * q
    a = (lev * 0.5)[..., None]
    oa = im[..., 3:]
    na = a + oa * (1 - a)
    im[..., :3] = np.where(na > 0, (col * a + im[..., :3] * oa * (1 - a)) / np.maximum(na, 1e-4), 0)
    im[..., 3:] = na


def rubble(im, k):
    """What the tipped box leans on: a heap of its own ice, pushed under the right corner."""
    base = AN[1]
    rocks = (((118, 0), (121, -7), (129, -9), (134, -4), (135, 0)), ((130, 0), (133, -8), (141, -12), (149, -9), (152, 0)), ((146, 0), (150, -5), (156, -6), (160, -2), (161, 0)), ((108, 0), (112, -4), (118, -4), (121, 0)))
    for r in rocks:
        pts = [(x, base + y * k) for x, y in r]
        m = area(pts)
        if not m.any():
            continue
        cx, cy = np.mean(pts, 0)
        yy, xx = np.mgrid[0:CELL[1], 0:CELL[0]]
        lit = (cx - xx) * 0.5 + (cy - yy)
        lay = np.zeros_like(im)
        stamp(lay, grow1(m) & (yy < base + 1), "141a26")
        stamp(lay, m, "6f9cb8")
        stamp(lay, m & (lit > 0.2), "a9d0e4")
        stamp(lay, m & (lit > 2.4), "e6f5fc")
        stamp(lay, m & (lit < -2.6), "3d617c")
        a = lay[..., 3:] > 0.5
        im[:] = np.where(im[..., 3:] > 0.5, im, np.where(a, lay, im))


def unbump(im, rounds=2):
    """Single pixels that stick out of an edge go: only corners and lines stay."""
    out = im.copy()
    for _ in range(rounds):
        a = out[..., 3] > 0.5
        n = ndi.convolve(a.astype(int), np.array([[0, 1, 0], [1, 0, 1], [0, 1, 0]]), mode="constant")
        out[a & (n <= 1)] = 0
    return out


def drops(im, b, i, n=4):
    """Melt water runs down the front."""
    for k, (x, y0, ln) in enumerate(((44, 89, 34), (58, 89, 22), (123, 89, 40), (133, 89, 28), (71, 89, 44))):
        ph = ((k * 0.37 + i / n) % 1.0)
        y = y0 + ph * ph * ln
        X, Y = b.at(x, y)
        for j in range(int(3 + ph * 4)):
            dot(im, X, Y - j, ("e8f6ff", "a9c9dc", "93aebf", "93aebf", "9a9a98", "9a9a98", "9a9a98")[min(j, 6)])
        dot(im, X + 1, Y, "5d6f7d")


# ============================================================ all frames
def freezer():
    P = poses()
    cold = cellar(P)
    hot_open = warm(P[2])
    hot = cellar([None, None, hot_open])
    frames, info = [], []

    def add(f, b, ears, tail, teeth=None, lip=None, on=True, post=None):
        g = render(f, b, cut=b.dy == 0 or b.dy == 2 or b.rot == 0)
        frames.append(g)
        info.append((b, ears, tail, teeth, lip, on, post))
        return len(frames) - 1

    lidback = [(172, 171), (479, 168)]                                       # roots of the ears: lid down
    stand = [(249, 6), (487, 4)]                                             # lid standing
    askew = [(300, 16), (560, 61)]                                           # lid askew
    dark = [(300, 29), (560, 61)]

    def swing(at, deg, pivot=(582, 200)):
        t = np.radians(-deg)
        return [((x - pivot[0]) * np.cos(t) - (y - pivot[1]) * np.sin(t) + pivot[0], (x - pivot[0]) * np.sin(t) + (y - pivot[1]) * np.cos(t) + pivot[1]) for x, y in at]

    def E(at, l, r, ln=(10, 10), dy=0):
        return [(at[0][0], at[0][1] + dy, l, ln[0]), (at[1][0], at[1][1] + dy, r, ln[1])]
    rest = [(150, 124), (156, 132), (162, 133), (167, 128)]
    A = {}
    # shivering: most of the time it stands still, then a fit runs through it
    i0 = add(closed(P), Bend(), E(lidback, -14, 14), rest, 0)
    i1 = add(closed(P), Bend(dx=-1), E(lidback, -20, 10), [(150, 124), (156, 132), (162, 132), (166, 125)], 0)
    i2 = add(closed(P, 4), Bend(), E(lidback, -10, 10, (11, 11), -3), [(150, 124), (156, 132), (162, 134), (167, 130)], 4)
    i3 = add(closed(P), Bend(dx=1), E(lidback, -10, 20), [(150, 124), (157, 132), (163, 132), (168, 126)], 0)
    A["idle"] = ([i0, i0, i0, i0, i0, i0, i1, i3, i1, i3, i2, i0, i0, i2, i0, i0], 12, True)
    # hop: it gathers itself, goes up with its ears back, comes down with its lid flying
    h0 = add(closed(P), Bend(sx=1.05, sy=0.88), E(lidback, -48, 48, (9, 9)), [(154, 126), (161, 133), (168, 131), (169, 124)], 0)
    h1 = add(closed(P), Bend(sx=0.96, sy=1.05, rot=-4, dy=-1), E(lidback, -30, -4, (11, 11)), [(148, 122), (154, 129), (160, 135), (164, 138)], 0)
    h2 = add(ajar(P, 7, cold), Bend(rot=3, sy=1.02, dy=-2), E(lidback, 6, 30, (12, 12), -2), [(149, 122), (158, 118), (165, 108), (167, 98)], 7)
    A["hop"] = ([h0, h1, h2], 7, False)
    l0 = add(closed(P, 5), Bend(sx=1.1, sy=0.78), E(lidback, -60, 60, (9, 9), -4), [(156, 124), (163, 118), (167, 109), (168, 101)], 5)
    l1 = add(closed(P), Bend(sx=1.03, sy=0.94), E(lidback, -36, 36), [(152, 125), (160, 129), (168, 128), (171, 121)], 0)
    A["land"] = ([l0, l1], 9, False)
    # the lid goes up by a hand
    o0 = add(ajar(P, 2, cold), Bend(), E(lidback, -8, 8, (11, 11)), [(150, 124), (158, 128), (165, 123), (167, 115)], 2, 2)
    o1 = add(ajar(P, 13, cold), Bend(), E(lidback, -2, 2, (11, 11), 1), [(150, 124), (159, 125), (165, 117), (166, 108)], 13, 13)
    o2 = add(ajar(P, 22, cold), Bend(sy=1.02), E(lidback, 4, -4, (12, 12), 2), [(150, 124), (159, 122), (165, 113), (165, 103)], 22, 22)
    A["open"] = ([o0, o1, o2], 14, False)
    big = [(110, 210), (110, -40), (660, -40), (660, 188), (607, 200), (380, 204), (128, 205)]
    s0 = add(turned(P, 2, big, (360, 203), 0, (1.0, 1.05)), Bend(sx=1.04, sy=0.95), E(stand, -26, 26, (11, 11), -12), [(152, 124), (160, 121), (167, 117), (170, 110)])
    s1 = add(P[2], Bend(), E(stand, -12, 12), [(150, 124), (159, 125), (166, 120), (169, 112)])
    s2 = add(turned(P, 2, big, (360, 203), -0.9), Bend(), E(stand, -18, 6), [(150, 124), (159, 126), (166, 122), (170, 115)])
    A["spit"] = ([s0, s1, s2, s1], 10, False)
    # it has overdone it: one hinge gone, an oven inside
    J = []
    for i, (deg, gain) in enumerate(((0, 1.0), (1.3, 1.05), (0.4, 0.96), (1.0, 1.02))):
        f = turned(P, 3, LID_JAM, (582, 200), deg)
        J.append(add(f, Bend(), E(swing(askew, deg), -4 + deg * 3, 58 + deg * 6, (10, 9)), [(150, 124), (155, 132), (160, 135), (165, 134 - (i % 2))], post=("jam", i)))
    A["jam"] = (J, 8, True)
    u0 = add(turned(P, 3, LID_JAM, (582, 200), 4), Bend(rot=5, sx=0.98, sy=0.97, dx=3, pivot=62), E(swing(askew, 4), 20, 76, (11, 10)), [(150, 121), (156, 113), (161, 121), (167, 113)], post=("hurt", 0))
    u1 = add(turned(P, 3, LID_JAM, (582, 200), -1), Bend(rot=-3, sx=1.03, sy=0.95, pivot=-62), E(swing(askew, -1), -24, 44), [(152, 126), (157, 121), (163, 128), (168, 121)], post=("hurt", 1))
    A["hurt"] = ([u0, u1], 9, False)
    # switched off, one corner on a lump of its own ice
    d0 = add(P[4], Bend(sy=0.99), E(dark, -30, 80, (9, 8)), [(150, 124), (155, 132), (160, 135), (165, 135)], on=False)
    d1 = add(P[4], Bend(rot=-2.6, pivot=-52), E(dark, -44, 86, (9, 8)), [(150, 122), (155, 131), (160, 135), (165, 135)], on=False, post=("ice", 0.45))
    d2 = add(P[4], Bend(rot=-5.5, pivot=-52, dy=2), E(dark, -62, 92, (8, 8)), [(150, 120), (154, 129), (159, 135), (165, 135)], on=False, post=("ice", 1))
    A["dead"] = ([d0, d1, d2], 7, False)
    # offended: it has turned its back on him, ears flat
    B = behind(P)
    near = [(206, 222), (502, 216)]
    k0 = add(B, Bend(sy=0.96, sx=1.01), E(near, -42, 42, (9, 9)), [(147, 118), (152, 126), (158, 134), (165, 133)], on=False, post=("back", 0))
    k1 = add(B, Bend(sy=0.93, sx=1.02), E(near, -56, 56, (9, 9)), [(148, 119), (153, 127), (159, 134), (166, 130)], on=False, post=("back", 1))
    A["sulk"] = ([k0, k1], 1.6, True)
    # the end: the lid rises by itself, and it is warm in there
    w0 = add(ajar(P, 2, hot), Bend(), E(lidback, -14, 14), rest, None, (2, "ffd58a"))
    w1 = add(ajar(P, 13, hot), Bend(), E(lidback, -10, 10, (10, 10), 1), rest, None, (13, "ffd58a"))
    w2 = add(ajar(P, 24, hot), Bend(), E(lidback, -6, 6, (10, 10), 2), rest, None, (24, "ffe2a8"))
    w3 = add(hot_open, Bend(), E(stand, -12, 12), rest)
    A["warm"] = ([w0, w1, w2, w3], 5, False)
    fr = [grade(g, 1.06, 1.12, 0.885) for g in frames]                          # the tube makes white paint glow: it has to be painted darker than it looks
    fr, pal = snap_all(fr, 60)
    fr = [rim(unbump(lone_edges(despeckle(g, 0.075))), "a9e6ff", 0.42) for g in fr]
    disp = []
    for g, (b, ears, tail, teeth, lip, on, post) in zip(fr, info):
        if lip is not None:
            up, col = lip if isinstance(lip, tuple) else (lip, "8fecff")
            lip_light(g, b, up, col)
        back = post and post[0] == "back"
        if back:
            coil(g, b)
        for X, Y, deg, ln in ears:
            x, y = spot(X, Y, b)
            ear(g, x, y, deg + b.rot, ln, front=back)
        disp.append(None if back else display(g, b))
        if teeth is not None:
            icicles(g, b, teeth)
        cord(g, tail)
        if post:
            k, v = post
            if k == "jam":
                drops(g, b, v); steam(g, v)
            elif k == "ice":
                rubble(g, v)
    write("boss_freezer", {k: ([fr[i] for i in f], fps, loop) for k, (f, fps, loop) in A.items()}, CELL, AN, 8)
    # what the fight needs to know, in px of the cell: the glass of the display in every picture (x, y, w, h, tilt in degrees; null = seen from behind),
    # the upper edge of the front rim (whatever rises out of the box is hidden below it), the middle of the opening, the closed box
    order, seen = [], set()
    for f, _, _ in A.values():
        for q in f:
            if q not in seen:
                seen.add(q); order.append(q)
    p = OUT / "boss_freezer.json"
    meta = json.loads(p.read_text())
    meta.update({"display": [disp[q] for q in order], "rim": int(round(spot(380, 259)[1])), "mouth": [90, int(round(spot(380, 236)[1]))], "body": [22, int(round(spot(380, 206)[1])), 155, AN[1]],
                 "frames": {"hop": "gather, up, down", "land": "flat, half way back", "open": "how far the lid is up", "spit": "thrown open, standing, trembling", "dead": "level, tipping, on its ice",
                            "warm": "the lid rises by itself (0 to 2), standing (3)", "sulk": "seen from behind"}})
    p.write_text(json.dumps(meta), encoding="utf-8")
    return fr


# ============================================================ what was in it
LC, LA = (136, 72), (68, 68)


def shrink_to(f, x0, y0, x1, y1, w, h, sharpen=0.5, thr=0.5):
    """Area average of a box of the painting to w x h px, hard edges."""
    p = 60
    pm = np.pad(f, ((p, p), (p, p), (0, 0))).copy()
    pm[..., :3] *= pm[..., 3:]
    ch = [np.asarray(Image.fromarray(pm[..., i]).resize((w, h), Image.BOX, box=(x0 + p, y0 + p, x1 + p, y1 + p))) for i in range(4)]
    a = np.clip(ch[3], 0, 1)
    rgb = np.where(a[..., None] > 0.02, np.stack(ch[:3], -1) / np.maximum(a[..., None], 1e-3), 0)
    k = np.array([[0, 1, 0], [1, 2, 1], [0, 1, 0]], np.float32)
    den = ndi.convolve(a, k, mode="constant")[..., None]
    blur = np.where(den > 1e-3, np.stack([ndi.convolve(rgb[..., i] * a, k, mode="constant") for i in range(3)], -1) / np.maximum(den, 1e-3), rgb)
    rgb = np.where(a[..., None] > 0.02, rgb + (rgb - blur) * sharpen, rgb)
    return hard_alpha(np.dstack([np.clip(rgb, 0, 1), a]).astype(np.float32), thr)


def tape(im, x0, y0, w, h, seed=3):
    """A strip of masking tape: a little darker at its rims, torn at both ends, with folds of the foil showing through."""
    rng = np.random.default_rng(seed)
    l = np.clip(np.cumsum(rng.integers(-1, 2, h)), -1, 1) + 1
    r = np.clip(np.cumsum(rng.integers(-1, 2, h)), -1, 1) + 1
    for j in range(h):
        for i in range(-1, w + 1):
            if i < l[j] - 1 or i > w - r[j]:
                continue
            edge = i in (l[j] - 1, w - r[j]) or False
            c = hx("cfc097")                                                    # darker than it will look: the tube lifts pale paper to white
            if j == 0:
                c = hx("e2d6b0")
            elif j == h - 1:
                c = hx("937f54")
            elif j == h - 2:
                c = hx("b8a87c")
            elif rng.random() < 0.07:
                c = hx("c3b388")
            if i % 17 == 9 and 0 < j < h - 1:
                c = c * 0.955
            if edge:
                c = hx("a8976a")
            im[y0 + j, x0 + i, :3] = c
            im[y0 + j, x0 + i, 3] = 1
    for i in range(1, w):                                                       # the shade it throws on the foil
        im[y0 + h, x0 + i, :3] = im[y0 + h, x0 + i, :3] * 0.6


def calm(f, r):
    """Paint without the hairs: blurred inside its own outline."""
    a = f[..., 3]
    d = np.maximum(ndi.gaussian_filter(a, r), 1e-3)
    return np.dstack([np.stack([ndi.gaussian_filter(f[..., i] * a, r) / d for i in range(3)], -1) * (a[..., None] > 0.5), a]).astype(np.float32)


def frost(im, pts):
    """Ice crystals: a white heart, cold arms."""
    for x, y, r in pts:
        for d in range(1, r + 1):
            c = "d6ecf8" if d < r else "93bdd6"
            for dx, dy in ((d, 0), (-d, 0), (0, d), (0, -d)) if r > 1 else ((d, 0), (-d, 0)):
                if 0 <= y + dy < im.shape[0] and im[y + dy, x + dx, 3] > 0.5:
                    dot(im, x + dx, y + dy, c)
        dot(im, x, y, "ffffff")


def ruffle(im, pts, thick=1):
    """The wavy edge of a sheet of pasta along some points: pale, golden, with its shade under it."""
    q = curve(pts, 40)
    n = len(q)
    seen = set()
    for i, (x, y) in enumerate(q):
        X = int(round(x))
        if X in seen:
            continue
        seen.add(X)
        w = np.sin(X * 0.95) * 1.25
        Y = int(round(y + w))
        for k in range(thick):                                                  # the sheet itself, sinking into the sauce
            dot(im, X, Y + 1 + k, "e2b067" if k < thick - 1 else "bd7a3a")
        dot(im, X, Y + 1 + thick, "5e2212")
        dot(im, X, Y, "f8e0a2" if w <= 0.3 else "edc67c")
        if w < -0.6:
            dot(im, X, Y - 1, "fff2ca")


def lasagna():
    fr, p = cells(load(RAW5 / "freezer.png"), 4, 2)
    f = solid(fr[5])
    x0, y0, x1, y1 = box(f)
    out, labels = [], {}
    for name, w, h, tw, th in (("big", 120, 49, 92, 15), ("small", 48, 21, 32, 6)):
        big = name == "big"
        L, T = LA[0] - w // 2, LA[1] - h
        k = 631 / w                                                             # painting px in one game px
        foil, food = [np.zeros((LC[1], LC[0], 4), np.float32) for _ in range(2)]
        foil[T:LA[1], L:L + w] = shrink_to(calm(f, k * 0.24), x0, y0, x1, y1, w, h, 1.1)
        food[T:LA[1], L:L + w] = shrink_to(calm(f, k * 0.62), x0, y0, x1, y1, w, h, 0.9)
        lab, lf = oklab(food[..., :3]), oklab(foil[..., :3])
        yy = np.arange(LC[1])[:, None]
        m = (lab[..., 1] > 0.022) & (food[..., 3] > 0.5) & (yy < LA[1] - h * 0.5)
        m = ndi.binary_opening(ndi.binary_closing(m, iterations=2), iterations=1)
        lit = np.clip((lab[..., 0] - 0.5) / 0.2, 0, 1)                           # cheese is golden, sauce is red
        lab[..., 1] *= 1.45 - 0.75 * lit
        lab[..., 2] = lab[..., 2] * (1.3 + 0.55 * lit) + 0.02 * lit
        lab[..., 0] = np.clip((lab[..., 0] - 0.55) * 1.25 + 0.485, 0, 1)
        lf[..., 1:] = np.array([-0.006, -0.016])                                # the foil is cold
        lf[..., 0] = np.clip((lf[..., 0] - 0.5) * 1.25 + 0.52, 0, 1)
        flat = oklab(np.stack([ndi.gaussian_filter(foil[..., i], 2.2) / np.maximum(ndi.gaussian_filter(foil[..., 3], 2.2), 1e-3) for i in range(3)], -1))[..., 0]
        front = (foil[..., 3] > 0.5) & (yy >= LA[1] - round(h * 0.475)) & ~m
        fold = np.array([0.075, 0.02, -0.085, -0.02])[np.arange(LC[1] * 0 + LC[0]) % 4][None] * np.ones((LC[1], 1))
        lf[..., 0] = np.where(front, np.clip((flat - 0.5) * 1.5 + 0.5 + fold, 0.16, 0.95), lf[..., 0])          # pressed folds instead of glitter
        g = foil.copy()
        g[..., :3] = np.where(m[..., None], np.clip(from_oklab(lab), 0, 1), np.clip(from_oklab(lf), 0, 1)) * g[..., 3:]
        A, B = g * m[..., None], g * ~m[..., None]
        A, B = [despeckle(snap_all([q], c)[0][0], 0.12) for q, c in ((A, 12 if big else 8), (B, 12 if big else 8))]
        g = np.where(m[..., None], A, B)
        g = lone_edges(g)
        if big:
            ruffle(g, [(17, 42), (40, 42), (66, 42), (92, 42), (118, 42)])
            for x in (30, 58, 59, 86, 109, 110):                                # not one long sheet: gaps where the sauce comes through
                g[39:44, x, :3] = hx("7a2a16")
            ruffle(g, [(23, 27), (30, 25), (37, 25), (44, 28)], 4); ruffle(g, [(87, 23), (97, 22), (106, 23), (112, 27)], 4); ruffle(g, [(57, 33), (66, 31), (75, 32), (80, 35)], 3)
            rng = np.random.default_rng(8)
            for cx, cy, rx, ry in ((48, 30, 9, 3), (80, 34, 11, 3), (100, 30, 6, 2), (30, 37, 7, 2), (66, 24, 8, 2)):          # hoarfrost, thin enough to see the cheese
                for y in range(cy - ry, cy + ry + 1):
                    for x in range(cx - rx, cx + rx + 1):
                        d = ((x - cx) / rx) ** 2 + ((y - cy) / max(ry, 1)) ** 2
                        if d < 1 and m[y, x] and rng.random() > 0.25 + d * 0.6:
                            g[y, x, :3] = g[y, x, :3] * 0.42 + hx("dcecf6") * 0.58
            frost(g, [(35, 34, 2), (50, 28, 1), (62, 38, 1), (71, 26, 2), (83, 36, 2), (98, 32, 1), (106, 37, 1), (45, 38, 1), (90, 28, 1), (13, 41, 1), (122, 38, 1), (28, 20, 1), (79, 19, 1)])
            for x, y, c in ((40, 46, "2f343f"), (41, 45, "4a515e"), (42, 46, "e9f3fa"), (99, 46, "2f343f"), (100, 45, "4a515e"), (101, 46, "e9f3fa"), (20, 30, "2f343f"), (19, 31, "f4fbff")):
                dot(g, x, y, c)                                                 # dents in the rim
        else:
            for x in range(50, 88):
                w_ = np.sin(x * 1.25)
                dot(g, x, 56 + (1 if w_ > 0.2 else 0), "f3d491" if w_ > 0.2 else "d99f58")
            frost(g, [(57, 52, 1), (69, 51, 1), (79, 53, 1), (46, 57, 1)])
        g = rim(g, "a9e6ff", 0.4)
        ty = LA[1] - 2 - th - (2 if big else 1)
        tape(g, LA[0] - tw // 2, ty, tw, th)
        labels[name] = [LA[0] - tw // 2, ty, tw, th]
        out.append(g)
    write("reveal_lasagna", {"idle": ([out[0]], 2, True), "big": ([out[0]], 2, True), "small": ([out[1]], 2, True)}, LC, LA, 2)
    p = OUT / "reveal_lasagna.json"
    meta = json.loads(p.read_text())
    x, y, w, h = labels["big"]
    meta["label"] = [x - LA[0], y - LA[1], w, h]                                # the blank tape for the handwriting, px from the foot of the big dish
    x, y, w, h = labels["small"]
    meta["label_small"] = [x - LA[0], y - LA[1], w, h]
    p.write_text(json.dumps(meta), encoding="utf-8")
    return out


# ============================================================ the cold store, twice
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


ALL = {"freezer": freezer, "lasagna": lasagna, "room": room}
if __name__ == "__main__":
    for name in (sys.argv[1:] or ALL):
        ALL[name]()
