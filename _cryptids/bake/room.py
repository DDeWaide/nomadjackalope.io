"""The museum: a round hall with 24 alcoves, twelve for cryptids behind plywood and posts, twelve for Greek myth between columns, and a table in the middle."""
import numpy as np
from clay import Beast, MAT, lin, nor, euler, ico
from geo import Geo, V, pose
import beasts
R0 = 10.2; RC = R0 + 1.55; N = 24; HT = 3.7
ORDER = 'mothman jersey vanmeter bray hodag chupacabra bigfoot flatwoods lizard frogman worm fresno medusa minotaur cyclops hydra cerberus chimera harpy siren talos circe arachne poseidon'.split()
phi = lambda k: -(k + .5) * np.pi / 12 if k < 12 else (k - 12 + .5) * np.pi / 12
X0, X1 = 1.17, 1.63      # half the width in front and at the back
half = lambda z: X0 + (X1 - X0) * (1.55 - z) / 3.3
OAK = (104, 74, 50); DARK = (62, 45, 34); PINE = (150, 112, 74); STONE = (150, 146, 136); MARBLE = (206, 200, 186); BRONZE = (158, 108, 58); IRON = (62, 60, 62)

def mural(g, k, z=-1.72, w=1.60, h=3.72, y=0., curve=.40):
    n = 14; v = []; uv = []; nn = []; F = []
    for i in range(n + 1):
        s = -1 + 2 * i / n
        for t in (0, 1): v.append((s * w, y + t * h, z + curve * abs(s) ** 5)); uv.append((((s + 1) / 2 * .996 + .002 + k % 4) / 4, (k // 4 + .002 + .996 * (1 - t)) / 6)); nn.append(nor(V(-s ** 5 * .9, 0, 1)))
        if i < n: a = 2 * i; F += [[a, a + 2, a + 3], [a, a + 3, a + 1]]
    g.add(v, F, nn, uv, (.8, .8, .8), 16, gloss=.02)

def floor(g, col, mat='wood', y=0., z0=-1.75, z1=1.56, **k): g.quad((-half(z1), y, z1), (half(z1), y, z1), (half(z0), y, z0), (-half(z0), y, z0), col, mat, off=V(0, 0, 0), **k)
def field(g, h, col, mat, n=26, m=26, z0=-1.75, z1=1.56, hole=None, tint=None, **k):
    """uneven ground: h(x, z) is its height"""
    zz = np.linspace(z1, z0, m + 1); v = []; F = []; C = []; U = []; c0 = g.lin(col)
    for z in zz:
        for s in np.linspace(-1, 1, n + 1): x = s * half(z); v.append((x, h(x, z), z)); U.append((x, z)); C.append(c0 if tint is None else np.array(lin(tint(x, z))))
    w = n + 1
    for i in range(m):
        for j in range(n):
            a = i * w + j; c = (np.array(v[a]) + np.array(v[a + w + 1])) / 2
            if hole and hole(c[0], c[2]): continue
            F += [[a, a + 1, a + w + 1], [a, a + w + 1, a + w]]
    v = np.array(v); F = np.array(F); q = np.cross(v[F[:, 1]] - v[F[:, 0]], v[F[:, 2]] - v[F[:, 0]]); nn = np.zeros_like(v); [np.add.at(nn, F[:, i], q) for i in range(3)]; g.add(v, F, nn, U, np.array(C), mat, **k)
def fence(v):
    """nothing in an alcove goes through its side walls"""
    v = v.copy(); m = v[:, 2] < 1.5; w = half(v[:, 2]) - .006; v[:, 0] = np.where(m, np.clip(v[:, 0], -w, w), v[:, 0]); return v
def wall(g, x, col, mat, z0=-1.75, z1=1.56, y0=0., y1=HT, off=0., up=False, **k):
    s = np.sign(x); a, b = (s * (half(z1) - off), z1), (s * (half(z0) - off), z0); p = [(a[0], y0, a[1]), (b[0], y0, b[1]), (b[0], y1, b[1]), (a[0], y1, a[1])]; p = p if s < 0 else [p[1], p[0], p[3], p[2]]; g.quad(*(p[1:] + p[:1] if up else p), col, mat, **k)
def shell(g, k, sides=None, mat=None, ceil=None, back=True):
    ply = k < 12; c = sides or ((86, 64, 46) if ply else (128, 118, 104)); m = mat or ('wood' if ply else 'plaster'); g.fence = None; zf = 1.68; R = np.random.default_rng(k + 5)
    for s in (-1, 1):
        if m == 'wood':      # boards, stood on end
            zz = [-1.75]
            while zz[-1] < zf - .16: zz.append(zz[-1] + .19 + .09 * R.random())
            zz[-1] = zf
            for i in range(len(zz) - 1): d = 1 + (R.random() - .5) * .5; lap = .05 * (i % 2 == 0); wall(g, s, tuple(int(v * d) for v in c), m, max(-1.75, zz[i] - lap), min(zf, zz[i + 1] + lap), -.06, off=.004 * (i % 2), up=True, gloss=.16)
        elif mat is None:    # painted plaster: a dark foot, a red band with a running key
            dk = tuple(int(v * .52) for v in c); red = (122, 48, 36); lt = tuple(min(255, int(v * 1.35)) for v in c); wall(g, s, dk, m, y0=-.06, y1=.80, z1=zf); wall(g, s, red, m, y0=.80, y1=.86, z1=zf, off=-.0); wall(g, s, c, m, y0=.86, y1=2.36, z1=zf); wall(g, s, red, m, y0=2.36, y1=2.60, z1=zf); wall(g, s, c, m, y0=2.60, y1=HT, z1=zf); U = .20; h = .15; y = 2.405; t = .022
            for i in range(17):
                z = -1.72 + i * U
                for u0, u1, v0, v1 in ((0, U, 0, t), (0, t, t, h), (t, U * .80, h - t, h), (U * .80 - t, U * .80, h * .36, h - t), (U * .42, U * .80 - t, h * .36, h * .36 + t)): wall(g, s, lt, m, z0=z + u0, z1=z + u1, y0=y + v0, y1=y + v1, off=.004)
        else: wall(g, s, c, m, y0=-.06, z1=zf)
    g.quad((-half(-1.75), HT, -1.75), (half(-1.75), HT, -1.75), (half(1.56), HT, 1.56), (-half(1.56), HT, 1.56), ceil or (tuple(int(v * .6) for v in c)), m)
    if back: mural(g, k)
    if k in (12, 16, 18, 20, 21): floor(g, (58, 54, 50), 'stone', y=-.012, z1=1.80)
    g.fence = fence
def trunk(g, x, z, r, h=HT, col=(74, 58, 46), lean=(0, 0), seed=0, roots=True, sides=10):
    R = np.random.default_rng(seed); n = 9; pts = [(x + lean[0] * u + .03 * np.sin(u * 5 + seed), h * u - .04, z + lean[1] * u + .03 * np.cos(u * 4 + seed)) for u in np.linspace(0, 1, n)]; g.tube(pts, [r * (1.55 if i == 0 else 1.14 if i == 1 else 1 - .25 * i / n) * (1 + .07 * np.sin(i * 2.3 + seed)) for i in range(n)], col, 'bark', sides=sides, cap=False)
    if roots: [g.tube([(x + np.sin(a) * r * .8, .16, z + np.cos(a) * r * .8), (x + np.sin(a) * r * 1.9, .05, z + np.cos(a) * r * 1.9), (x + np.sin(a) * r * 3.0, -.03, z + np.cos(a) * r * 3.0)], [r * .42, r * .28, r * .10], col, 'bark', sides=6, cap=False) for a in R.random() * 6 + np.arange(4) * 1.6]
def column(g, x, z, r, h, col=MARBLE, y=0., broken=False, mat='stone', sides=20, dark=None):
    b = r * 1.45; g.box((x, y + .05, z), (b * 2, .10, b * 2), col, mat); g.lathe([(r * 1.36, y + .10), (r * 1.42, y + .14), (r * 1.30, y + .18), (r * 1.10, y + .21)], col, mat, c=(x, 0, z), sides=sides); top = y + h - (0 if broken else .24); g.lathe([(r, y + .21), (r * .99, y + h * .35), (r * .93, y + h * .7), (r * .86, top)], col, mat, c=(x, 0, z), sides=sides * 2, flute=20, depth=.10)
    if broken: g.rock((x, top, z), (r * .84, r * .28, r * .84), col, seed=int(x * 100) % 97, fine=2, rough=.3)
    else: g.lathe([(r * .86, top), (r * .98, top + .03), (r * 1.32, top + .10), (r * 1.36, top + .13)], col, mat, c=(x, 0, z), sides=sides); g.box((x, y + h - .055, z), (r * 2.85, .11, r * 2.85), col, mat)
def shingles(g, a, b, u, rows, n, col, seed=0):
    """rows of shingles on a slope from the eave edge a-b up along u"""
    a, b, u = V(*a), V(*b), V(*u); R = np.random.default_rng(seed); w = np.linalg.norm(b - a) / n; e = nor(b - a); d = nor(u); nrm = np.cross(e, d); L = np.linalg.norm(u) / rows
    for i in range(rows):
        for j in range(-1, n): p = a + e * (w * (j + .5 * (i % 2))) + d * L * i + nrm * .012; q = w * .95; x0 = max(0, np.dot(p - a, e)); x1 = min(np.linalg.norm(b - a), np.dot(p - a, e) + q); c = tuple(np.array(col) * (.75 + .5 * R.random())); p = a + e * x0 + d * L * i; q = x1 - x0; t = .020 + .012 * R.random(); (g.quad(p + nrm * t, p + e * q + nrm * t, p + e * q + d * L * 1.15 + nrm * .003, p + d * L * 1.15 + nrm * .003, c, 'wood', off=V(R.random(), R.random(), 0)), g.quad(p, p + e * q, p + e * q + nrm * t, p + nrm * t, tuple(np.array(c) * .6), 'wood')) if q > .02 else None

SETS = []
def place(f): SETS.append(f); return f

@place
def mothman(g):
    shell(g, 0); floor(g, (58, 58, 62), 'earth', gloss=.18); g.box((-.86, .06, -.1), (.52, .12, 3.2), (122, 120, 114), 'plaster', bev=.02); g.tube([(-.80, 0, -.62), (-.80, 1.2, -.62), (-.80, 1.80, -.62), (-.62, 2.02, -.56), (-.25, 2.10, -.44), (-.06, 2.10, -.38)], [.062, .052, .048, .044, .040, .040], (96, 104, 100), 'metal', gloss=.55); g.lathe([(.12, .02), (.12, .10), (.075, .22), (.066, .34)], (96, 104, 100), 'metal', c=(-.80, .10, -.62), sides=10, gloss=.5)
    b = Beast('head', [('o', None, (0, 0, 0))], step=.014, tris=700); b.egg((0, 2.105, -.33), (.26, .060, .165), .04, 'o', (104, 112, 106), mat='metal', gloss=.6); b.egg((-.18, 2.10, -.36), (.10, .05, .075), .03, 'o', (104, 112, 106), mat='metal', gloss=.6); g.beast(b); g.ball = None
    v, f = ico(2); g.add(v * V(.19, .045, .115) + V(.03, 2.062, -.33), f, v, v[:, :2], (1., .82, .52), 'plain', gloss=.9, glow=1.); [g.box((x, .36, -1.12), (.07, .74, .09), (110, 104, 96), 'wood') for x in (-1.2, 0, 1.2)]; [g.tube([(-1.5, y, -1.06 + z_), (1.5, y, -1.06 + z_)], .030, (150, 150, 146), 'metal', gloss=.6) for y, z_ in ((.52, .0), (.60, .03), (.68, .0))]; g.disc((.55, .004, .55), .34, (26, 28, 34), 'plain', gloss=1.); g.grass(420, lambda R: (R.random() * 3 - 1.5, 0, -1.2 - .45 * R.random()), .30, (70, 80, 48)); g.leaves(70, lambda R: (R.random() * 2.4 - 1.2, .008, R.random() * 2.6 - 1.2))
    g.lamp((.03, 1.98, -.33), (255, 214, 142), 2.6, .06, aim=(.03, 0, -.25), cone=(.05, .75), key=True, name='street'); g.lamp((.95, 3.35, 1.25), (160, 184, 228), 2.6, .15, name='moon')

@place
def jersey(g):
    shell(g, 1); shingles(g, (-1.32, .0, 1.38), (1.32, 0, 1.38), (0, .80, -2.6), 13, 12, (96, 74, 62), 3); [g.quad((s * 1.32, 0, 1.38), (s * 1.75, 0, 1.38), (s * 1.75, .80, -1.22), (s * 1.32, .80, -1.22), (40, 32, 28), 'wood') if s > 0 else g.quad((s * 1.75, 0, 1.38), (s * 1.32, 0, 1.38), (s * 1.32, .80, -1.22), (s * 1.75, .80, -1.22), (40, 32, 28), 'wood') for s in (-1, 1)]; g.quad((-1.7, .80, -1.22), (1.7, .80, -1.22), (1.7, .3, -1.75), (-1.7, .3, -1.75), (60, 48, 42), 'wood')
    B = (142, 74, 58); w, d, y0, y1 = .50, .42, .25, 1.62; c = V(0, 0, -.62); q = lambda sx, sz, y, k=1.: (c[0] + sx * w * k, y, c[2] + sz * d * k)
    for (a, b) in (((-1, 1), (1, 1)), ((1, 1), (1, -1)), ((1, -1), (-1, -1)), ((-1, -1), (-1, 1))): g.quad(q(*a, y0), q(*b, y0), q(*b, y1), q(*a, y1), B, 'brick'); g.quad(q(*b, y0, .74), q(*a, y0, .74), q(*a, y1 + .10, .74), q(*b, y1 + .10, .74), (18, 14, 13), 'brick'); m = (V(*q(*a, y1)) + V(*q(*b, y1))) / 2; ln = np.linalg.norm(V(*q(*a, 0)) - V(*q(*b, 0))); tn = 0 if a[1] == b[1] else np.pi / 2; [g.box((c[0] + (m[0] - c[0]) * (1.0 + .06 * i), y1 + .035 + .068 * i, c[2] + (m[2] - c[2]) * (1.0 + .06 * i)), (ln + .06 + .06 * i, .066, .12), (128, 66, 52), 'brick', turn=(0, tn, 0)) for i in range(2)]
    g.quad(q(-1, 1, .9, .72), q(1, 1, .9, .72), q(1, -1, .9, .72), q(-1, -1, .9, .72), (6, 5, 5), 'plain'); [g.box((c[0] + s * .38, y1 + .16, c[2] + .30 * t), (.13, .06, .20), B, 'brick', turn=(0, s * .4 + t, .1)) for s, t in ((1, 1), (-1, -1), (1, -1))]; [g.box((x, .22 + .3 * z_, .9 - z_), (.20, .064, .10), B, 'brick', turn=(-.3, r, 0)) for x, z_, r in ((.7, .2, .5), (-.6, .5, 1.2), (.3, .9, .2), (-.95, 1.3, 2.))]
    g.box((-1.28, 1.9, .2), (.10, 3.8, .10), DARK); g.tube([(.80, HT, .75), (.80, 2.72, .75)], .008, IRON, 'metal', sides=5); g.lamp((.80, 2.45, .75), (255, 190, 104), 2.6, .05, key=True, name='lantern'); g.lamp((-.7, 3.3, 1.2), (236, 214, 160), 1.5, .2, aim=(0, 1.8, -.6), cone=(.70, .90), name='moon')

@place
def vanmeter(g):
    shell(g, 2, (62, 54, 48), 'stone'); K = (70, 62, 56); hx, za, zb = .74, .42, -1.02; [g.quad(*p, K, 'earth', off=V(0, 0, 0)) for p in (((-half(1.56), 0, 1.56), (half(1.56), 0, 1.56), (half(za), 0, za), (-half(za), 0, za)), ((-half(za), 0, za), (-hx, 0, za), (-hx, 0, zb), (-half(zb), 0, zb)), ((hx, 0, za), (half(za), 0, za), (half(zb), 0, zb), (hx, 0, zb)), ((-half(zb), 0, zb), (half(zb), 0, zb), (half(-1.75), 0, -1.75), (-half(-1.75), 0, -1.75)))]
    for a, b in (((-hx, za), (-hx, zb)), ((-hx, zb), (hx, zb)), ((hx, zb), (hx, za)), ((hx, za), (-hx, za))): g.quad((a[0], -2.9, a[1]), (b[0], -2.9, b[1]), (b[0], 0, b[1]), (a[0], 0, a[1]), (58, 50, 46), 'stone')
    T = (112, 84, 58); [g.plank(a, b, .17, .15, T) for a, b in (((-hx - .06, .07, za + .22), (-hx - .06, .07, zb - .22)), ((hx + .06, .07, za + .22), (hx + .06, .07, zb - .22)), ((-hx - .2, .09, za + .06), (hx + .2, .09, za + .06)), ((-hx - .2, .09, zb - .06), (hx + .2, .09, zb - .06)))]; [g.plank((s * 1.12, 0, -.35), (s * .98, 3.1, -.35), .20, .20, T) for s in (-1, 1)]; g.plank((-1.35, 3.12, -.35), (1.35, 3.12, -.35), .24, .22, T, up=(0, 0, 1)); [g.plank((s * 1.05, 2.35, -.35), (s * .55, 3.0, -.35), .11, .10, T) for s in (-1, 1)]
    g.lathe([(.05, -.05), (.17, -.05), (.17, -.035), (.14, -.02), (.14, .02), (.17, .035), (.17, .05), (.05, .05)], IRON, 'metal', c=(.45, 2.78, -.35), sides=18, gloss=.6); g.tube([(.45, 2.94, -.35), (.45, 3.02, -.35)], .02, IRON, 'metal'); g.tube([(.31, 2.78, -.35), (.31, 1.2, -.36), (.30, -1.6, -.35)], .012, (150, 126, 86), 'wood', sides=5, cap=False); [g.tube([(s * .30, .05, 1.55), (s * .30, .05, .62)], .022, IRON, 'metal', gloss=.6) for s in (-1, 1)]; [g.box((0, .02, z), (.86, .05, .11), DARK) for z in (1.45, 1.15, .85)]
    R = np.random.default_rng(5); [g.rock((s * (half(z) - .10), y, z), (.30 + .25 * R.random(), .28 + .25 * R.random(), .30 + .2 * R.random()), (74, 66, 60), seed=i, rough=.22) for i, (s, y, z) in enumerate((s, y, z) for s in (-1, 1) for y in (.1, .75, 1.5, 2.3, 3.1) for z in (-1.4, -.6, .3, 1.15))]; [g.rock((R.random() * 2.2 - 1.1, .04, 1.0 + .5 * R.random()), (.07, .05, .07), (84, 76, 68), seed=40 + i, fine=1) for i in range(12)]
    g.lamp((0, -.9, -.3), (214, 236, 255), 3.4, .10, key=True, name='shaft'); g.lamp((-1.0, 2.55, .15), (255, 178, 96), 1.0, .05, name='pit'); g.lamp((.6, 3.3, 1.3), (170, 180, 200), .55, .2, name='fill')

@place
def bray(g):
    shell(g, 3); floor(g, (54, 54, 58), 'earth', gloss=.15); [g.quad((-.055, .004, z + .42), (.055, .004, z + .42), (.055, .004, z), (-.055, .004, z), (206, 164, 52), 'paint') for z in (-1.6, -.86, .85)]; [g.quad((s * 1.02, .010, 1.56), (s * 1.7, .010, 1.56), (s * 1.7, .010, -1.75), (s * 1.22, .010, -1.75), (92, 80, 62), 'earth') if s > 0 else g.quad((s * 1.7, .010, 1.56), (s * 1.02, .010, 1.56), (s * 1.22, .010, -1.75), (s * 1.7, .010, -1.75), (92, 80, 62), 'earth') for s in (-1, 1)]
    g.grass(900, lambda R: ((lambda s, z: (s * (half(z) - .02 - .32 * R.random() ** 1.6), .01, z))(R.choice((-1, 1)), R.random() * 3.2 - 1.7)), .42, (120, 108, 56), (168, 150, 84)); [g.tube([(s * 1.28, 0, z), (s * 1.28, 1.02, z)], .045, (118, 104, 86), 'wood') for s in (-1, 1) for z in (-1.2, -.1)]; [g.tube([(s * 1.28, y, -1.7), (s * 1.28, y + .01, -.1), (s * 1.27, y - .02, 1.0)], .004, (120, 118, 112), 'metal', sides=4) for s in (-1, 1) for y in (.45, .72, .95)]
    g.tube([(-1.02, 0, -.75), (-1.02, 2.05, -.75)], .028, (120, 122, 120), 'metal'); g.box((-1.02, 2.02, -.72), (.52, .52, .012), (226, 172, 42), 'paint', turn=(0, .12, np.pi / 4), gloss=.3); g.box((-1.02, 2.02, -.713), (.045, .30, .012), (24, 22, 20), 'plain', turn=(0, .12, 0)); [g.tube([(-1.02, 2.10 - .02, -.705), (-1.02 + s * .11, 2.02, -.705)], .012, (24, 22, 20), 'plain', sides=4) for s in (-1, 1)]
    # what it is eating: a deer the cars left
    b = Beast('deer', [('o', None, (0, 0, 0))], step=.013, tris=2200); D = (134, 96, 64); W = (206, 190, 164); RD = (126, 18, 16); b.cur['tuft'] = None; b.egg((.02, .17, .62), (.44, .17, .20), .08, 'o', D, mat='fur'); b.egg((-.05, .13, .72), (.30, .10, .13), .05, 'o', W, mat='fur'); b.cone((.36, .20, .60), (.66, .16, .82), .11, .065, .06, 'o', D, mat='fur'); b.egg((.74, .13, .92), (.11, .068, .062), .03, 'o', D, turn=(0, -.7, 0), mat='fur'); b.cone((.78, .12, .97), (.88, .08, 1.05), .044, .026, .02, 'o', D, mat='fur')
    [b.cone(p, q, r, r * .7, .03, 'o', D, mat='fur') or b.cone(q, e, r * .62, .018, .02, 'o', D, mat='fur') for p, q, e, r in (((-.32, .15, .74), (-.42, .06, 1.02), (-.30, .03, 1.26), .062), ((-.34, .20, .56), (-.62, .12, .80), (-.72, .03, 1.05), .066), ((.26, .12, .78), (.22, .05, 1.02), (.34, .03, 1.24), .046), ((.30, .16, .76), (.40, .06, 1.04), (.52, .03, 1.24), .046))]; b.cut((-.06, .27, .74), (.20, .11, .11), .03); b.egg((-.06, .16, .70), (.17, .07, .09), .02, 'o', RD, mat='hide', gloss=.9); g.beast(b)
    [g.tube([(-.20 + .055 * i, .13, .60), (-.20 + .055 * i, .285, .63), (-.20 + .055 * i, .305, .72), (-.20 + .055 * i, .24, .80)], [.010, .011, .010, .005], (222, 208, 180), 'plain', sides=5, gloss=.5) for i in range(6)]; g.disc((.0, .006, .86), .46, (84, 8, 8), 'plain', gloss=.95); g.disc((-.42, .007, 1.12), .15, (84, 8, 8), 'plain', gloss=.95, sides=12); g.disc((.42, .0065, 1.18), .10, (84, 8, 8), 'plain', gloss=.95, sides=10); [g.tube([(.64 + s * .02, .20, .90), (.60 + s * .10, .34, .86), (.66 + s * .18, .46, .84)], [.012, .010, .003], (176, 150, 112), 'wood', sides=5) for s in (-1, 1)]
    g.lamp((-.9, 3.3, 1.25), (186, 202, 236), 3.8, .12, key=True, name='moon'); g.lamp((1.0, .55, 1.45), (255, 206, 140), 1.0, .06, aim=(0, .5, .2), cone=(.55, .8), name='headlight')

@place
def hodag(g):
    shell(g, 4); field(g, lambda x, z: .04 * np.sin(x * 3) * np.cos(z * 2.3) - .02 + .16 * max(0, -z - .8), (112, 92, 60), 'leaves'); L = (118, 88, 62)
    g.tube([(-1.45, .20, -.75), (1.5, .24, -1.02)], .20, (96, 74, 56), 'bark', sides=14, cap=False); g.lathe([(0, 0), (.20, 0), (.205, -.02)], L, 'wood', c=(0, 0, 0)) if False else None; [trunk(g, x, z, r, seed=i) for i, (x, z, r) in enumerate(((-1.25, -1.30, .17), (1.22, -.55, .14), (.55, -1.50, .12), (-.55, -1.56, .10)))]
    for x, z, r, h in ((-1.02, .55, .21, .34), (1.10, .72, .17, .24)): g.tube([(x, -.02, z), (x, h * .5, z), (x, h, z)], [r * 1.25, r * 1.04, r], (92, 72, 56), 'bark', sides=16, cap=False); g.disc((x, h, z), r, (190, 148, 98), 'wood', sides=18)
    c = (164, 58, 40); x, z = -1.02, .55; g.box((.98, .17, -.12), (.40, .30, .30), (152, 116, 76), 'wood', turn=(0, -.35, 0)); [g.box((.98, .17 + y, -.12), (.42, .035, .32), (124, 92, 60), 'wood', turn=(0, -.35, 0)) for y in (-.12, .13)]; [g.tube([(.90 + .055 * i, .325, -.16 + .02 * i), (.96 + .055 * i, .335, .04 + .02 * i)], .022, c, 'paint', sides=8) for i in range(4)]; g.box((.93, .175, .040), (.26, .15, .006), (176, 52, 38), 'paint', turn=(0, -.35, 0))
    g.tube([(-1.02, .33, .55), (-.90, .80, .42)], [.018, .016], (150, 112, 72), 'wood', sides=6); g.box((-1.015, .355, .555), (.05, .10, .17), (120, 124, 128), 'metal', turn=(.3, .3, .2), gloss=.8); g.grass(520, lambda R: ((R.random() * 2 - 1) * 1.35, 0, R.random() * 2.9 - 1.5), .20, (66, 84, 40)); g.leaves(260, lambda R: ((R.random() * 2 - 1) * 1.2, .025, R.random() * 2.8 - 1.3)); [g.rock((x, .05, z), (.17, .12, .14), (112, 108, 100), seed=i) for i, (x, z) in enumerate(((.75, 1.25), (-.7, 1.32), (.35, -.55)))]
    g.lamp((.85, 3.3, 1.2), (255, 218, 170), 2.9, .15, key=True, name='sunset'); g.lamp((-1.0, 2.6, -.6), (255, 150, 90), .8, .2, name='rim')

@place
def chupacabra(g):
    shell(g, 5, (92, 66, 46), 'wood'); floor(g, (150, 124, 74), 'sand'); [g.box((s * 1.28, HT / 2, z), (.16, HT, .16), DARK) for s in (-1, 1) for z in (-1.4, .1)]; [g.plank((-1.6, 3.18, z), (1.6, 3.18, z), .20, .16, DARK, up=(0, 0, 1)) for z in (-1.3, -.1, 1.05)]; g.plank((0, 3.30, -1.7), (0, 3.30, 1.5), .16, .14, DARK); H = (188, 156, 84)
    for i, (x, y, z, t) in enumerate(((-1.02, .20, -1.12, .1), (-1.06, .58, -1.10, -.08), (1.12, .20, -1.16, .2))): g.box((x, y, z), (.78, .38, .44), H, 'bark', turn=(0, t, 0), bev=.04, grain=0); [g.tube([(x + d, y - .19, z + .232), (x + d, y + .197, z + .232), (x + d, y + .197, z - .22)], .006, (120, 84, 50), 'plain', sides=4) for d in (-.2, .2)]
    g.grass(900, lambda R: ((R.random() * 2 - 1) * 1.35, 0, R.random() * 3.0 - 1.5), .11, (190, 160, 90), (214, 186, 116), lean=1.6); g.box((1.0, .20, .55), (.34, .10, .82), (112, 82, 56)); [g.box((1.0 + s * .17, .27, .55), (.035, .20, .86), (122, 90, 62)) for s in (-1, 1)]; [g.box((1.0, .08, .55 + s * .32), (.30, .16, .06), (100, 72, 50)) for s in (-1, 1)]; g.tube([(-1.18, .55, .1), (-1.0, .30, .35), (-.70, .10, .62)], .010, (176, 146, 96), 'wood', sides=5); [g.plank((-1.20, 1.1 + .22 * i, .1), (-1.20, 1.1 + .22 * i, .12), .02, .02, IRON, 'metal') for i in range(2)]; g.tube([(-1.19, 1.9, .22), (-1.17, 1.05, .30), (-1.13, .72, .26)], [.016, .014, .012], (150, 108, 70), 'wood', sides=6); [g.tube([(-1.13 + .03 * i, .72, .26), (-1.13 + .05 * i, .50, .27)], .006, IRON, 'metal', sides=4, gloss=.6) for i in (-1, 0, 1)]
    g.lamp((-.95, 2.55, .95), (255, 198, 124), 2.8, .05, key=True, name='lantern'); g.tube([(-.95, 3.18, .95), (-.95, 2.74, .95)], .006, IRON, 'metal', sides=4); g.lathe([(.055, 2.42), (.075, 2.44), (.075, 2.46), (.058, 2.48)], IRON, 'metal', c=(-.95, 0, .95), sides=12); g.lathe([(.058, 2.48), (.066, 2.55), (.050, 2.64)], (255, 196, 110), 'plain', c=(-.95, 0, .95), sides=12, glow=.85, gloss=.9); g.lathe([(.056, 2.64), (.060, 2.66), (.030, 2.72), (.008, 2.75)], IRON, 'metal', c=(-.95, 0, .95), sides=12); g.lamp((.5, 2.2, -1.5), (150, 176, 236), .9, .15, name='moon')

@place
def bigfoot(g):
    shell(g, 6, (60, 66, 56), 'plaster'); field(g, lambda x, z: .05 * np.sin(x * 2.4 + 1) * np.cos(z * 2) + .12 * max(0, -z - .9), (96, 84, 56), 'leaves'); [trunk(g, x, z, r, seed=i + 20, col=c) for i, (x, z, r, c) in enumerate(((-1.10, .20, .17, (84, 64, 50)), (1.05, .05, .20, (78, 60, 48)), (-.72, -.95, .16, (72, 58, 48)), (.66, -1.05, .15, (72, 58, 48)), (-1.28, -1.30, .14, (64, 54, 46)), (1.35, -1.35, .13, (64, 54, 46)), (.0, -1.55, .13, (60, 52, 46))))]
    [g.rock((x, y, z), s, (106, 112, 94), seed=i, rough=.2) for i, (x, y, z, s) in enumerate(((-.95, .10, 1.05, (.30, .20, .24)), (1.0, .08, .95, (.24, .18, .22)), (.72, .05, 1.28, (.13, .10, .12)), (-.55, .04, -.25, (.16, .12, .15))))]
    for x, z, n_, L_ in ((-.80, .62, 13, .52), (.86, .55, 13, .50), (-.38, -.75, 11, .46), (.38, -.70, 11, .44), (1.22, 1.20, 11, .42), (-1.22, .75, 11, .44)):
        for i in range(n_):
            a = i / n_ * 6.28 + x; d = V(np.sin(a), 0, np.cos(a)); up = .75 + .25 * np.sin(i * 2.2); q = [V(x, .02, z) + d * L_ * u + V(0, L_ * up * (u * 1.5 - 1.35 * u * u), 0) for u in np.linspace(0, 1, 7)]; s_ = np.cross((0, 1, 0), d); v = []; F = []; C = []
            for j in range(6): w = L_ * .17 * np.sin(np.pi * (j + .7) / 6.7); m = (q[j] + q[j + 1]) / 2; k = len(v); v += [q[j], m + s_ * w + V(0, -.02, 0), q[j + 1], q[j], q[j + 1], m - s_ * w + V(0, -.02, 0)]; F += [[k, k + 1, k + 2], [k + 3, k + 4, k + 5]]; c = np.array(lin((62, 92, 44))) * (.7 + .5 * g.R.random()); C += [c] * 6
            g.add(v, F, [(0, 1, 0)] * len(v), [(p[0], p[2]) for p in v], C, 'plain', flat=True, two=True)
    g.leaves(320, lambda R: ((R.random() * 2 - 1) * 1.25, .03, R.random() * 2.9 - 1.3)); g.grass(300, lambda R: ((R.random() * 2 - 1) * 1.3, 0, R.random() * 2.9 - 1.4), .16, (74, 92, 46)); g.lamp((.55, 3.55, .85), (232, 238, 204), 4.6, .10, key=True, name='sun'); g.lamp((-1.0, 2.9, -1.1), (150, 190, 180), 1.6, .25, name='mist')

@place
def flatwoods(g):
    shell(g, 7); h = lambda x, z: .10 * max(0, 1.55 - z) ** 1.15 * .8 + .05 * np.sin(x * 2 + z); field(g, h, (70, 82, 48), 'earth', tint=lambda x, z: tuple(np.array((76, 88, 50)) * (1 - .72 * np.exp(-((x / .75) ** 2 + ((z + .1) / .62) ** 2) ** 2)))); g.grass(1500, lambda R: (lambda x, z: (x, h(x, z), z))(*(lambda x, z: (x * half(z) * .98, z))(R.random() * 2 - 1, R.random() * 3.1 - 1.6)), .21, (72, 92, 46), (122, 138, 74)); trunk(g, -1.18, -.62, .17, col=(66, 54, 48), seed=4); R = np.random.default_rng(1)
    [g.tube([(-1.16, y, -.6), (-.86, y + .35, -.4 + .2 * i), (-.42, y + .52, -.15 + .28 * i)], [.065, .042, .016], (66, 54, 48), 'bark', sides=6) for i, y in enumerate((2.2, 2.65))]; g.leaves(420, lambda R: (-.85 + R.normal() * .42, 3.12 + R.normal() * .20, -.15 + R.normal() * .42), .085, ((58, 74, 38), (74, 90, 44), (88, 96, 48)), up=.4)
    [g.box((x, .55 + h(x, .95), .95), (.09, .95, .07), (128, 108, 84), turn=(.05 * i, 0, .08 * (i - 1))) for i, x in enumerate((-1.18, 1.16))]; g.plank((.62, .52, .97), (1.25, .60, .98), .10, .03, (128, 108, 84), up=(0, 0, 1)); g.plank((-1.22, .72, 1.0), (-.68, .22, 1.08), .10, .03, (128, 108, 84), up=(0, 0, 1)); g.rock((.72, h(.72, -.95) + .02, -.95), (.24, .15, .20), (70, 34, 28), seed=8, rough=.3, glow=.10); [g.rock((.72 + .3 * np.sin(a), h(.72, -.95) + .02, -.95 + .3 * np.cos(a)), (.06, .05, .06), (60, 30, 26), seed=30 + i, fine=1, glow=.05) for i, a in enumerate(np.arange(0, 6, 1.1))]
    g.lamp((.72, .75, -.95), (255, 84, 40), 3.0, .12, key=False, name='ember'); g.lamp((.8, 3.35, 1.25), (176, 196, 206), 2.4, .15, key=True, name='moon')

@place
def lizard(g):
    shell(g, 8, (58, 66, 52), 'plaster'); field(g, lambda x, z: -.05 + .07 * np.sin(x * 3.1 + .5) * np.cos(z * 2.2) + .22 * max(0, abs(x) - 1.0), (74, 66, 46), 'earth', gloss=.5)
    # an old coupe, nose to the visitor, sunk in the mud
    b = Beast('car', [('o', None, (0, 0, 0))], step=.030, tris=4200); P = (44, 92, 96); k = dict(mat='paint', gloss=.75); b.egg((0, .62, -.55), (.80, .34, 1.55), .10, 'o', P, **k); b.cone((-.52, .62, .62), (.52, .62, .62), .20, .20, .12, 'o', P, **k); b.cone((-.50, .60, -.3), (.50, .60, -.3), .30, .30, .12, 'o', P, **k); b.egg((0, 1.10, -1.10), (.56, .33, .78), .08, 'o', P, **k); b.both(lambda: (b.egg((.66, .55, .42), (.24, .27, .44), .08, 'o', P, **k), b.cut((.80, .30, .40), (.16, .29, .30), .03), b.cut((.64, 1.13, -1.02), (.16, .15, .46), .03))); b.cut((0, 1.16, -.28), (.48, .16, .24), .03, turn=(-.55, 0, 0)); g.beast(b)
    G_ = (20, 26, 28); g.quad((-.43, 1.03, -.17), (.43, 1.03, -.17), (.38, 1.31, -.48), (-.38, 1.31, -.48), G_, 'plain', gloss=1.); g.tube([(-.72, .44, .80), (-.40, .44, .90), (.40, .44, .90), (.72, .44, .80)], .052, (186, 188, 186), 'metal', gloss=.95); [g.box((s * .30, .46, .93), (.07, .17, .07), (186, 188, 186), 'metal', gloss=.95, bev=.02) for s in (-1, 1)]; [g.tube([(-.34, .62 + .035 * i, .84 - .008 * i), (.34, .62 + .035 * i, .84 - .008 * i)], .009, (176, 178, 176), 'metal', sides=5, gloss=.9) for i in range(4)]
    for s in (-1, 1): g.lathe([(.0, .02), (.075, .015), (.092, .0), (.098, -.03)], (232, 226, 196), 'plain', c=(0, 0, 0), sides=16, gloss=1.) if False else None; v, f = ico(2); g.add(v * V(.095, .095, .055) + V(s * .62, .68, .84), f, v, v[:, :2], (.62, .60, .50), 'plain', gloss=1., glow=.22 if s < 0 else 0.); A = np.linspace(0, 6.28, 17); g.tube([(s * .62 + np.sin(a) * .102, .68 + np.cos(a) * .102, .85) for a in A], .014, (190, 192, 190), 'metal', sides=6, cap=False, gloss=.95); g.tube([(s * .80, .20, .42 - .08), (s * .80, .20, .42 + .08)], .26, (26, 25, 25), 'plain', sides=18) if False else None; b = Beast('w', [('o', None, (0, 0, 0))]); b.lumps.clear(); b.tube([(s * .72, .22, .40), (s * .89, .22, .40)], [.27, .27], 'o', (30, 29, 29), sides=20, up=(0, 1, 0)); b.tube([(s * .885, .22, .40), (s * .905, .22, .40)], [.15, .12], 'o', (170, 172, 170), sides=16, up=(0, 1, 0), gloss=.8, mat='metal'); g.beast(b)
    for i, (x, z, r) in enumerate(((-1.25, -.9, .20), (1.32, -.35, .17), (-1.2, .75, .10))): trunk(g, x, z, r, seed=60 + i, col=(78, 74, 60)); [g.lathe([(.055, 0), (.045, .14), (.028, .26 + .1 * j), (.004, .32 + .1 * j)], (84, 76, 58), 'bark', c=(x + np.sin(j * 2 + i) * .34, -.03, z + np.cos(j * 2 + i) * .34), sides=8) for j in range(4)]
    g.grass(520, lambda R: (lambda s, z: (s * (half(z) - .03 - .30 * R.random()), -.05, z))(R.choice((-1, 1)), R.random() * 3.1 - 1.6), .62, (84, 98, 48), (142, 146, 78), w=.010, lean=.25); [g.tube([(x, HT, z), (x + .03, HT - .5, z + .02), (x - .02, HT - 1.0 - .3 * np.sin(x * 9), z)], [.030, .022, .003], (96, 104, 78), 'bark', sides=5) for x, z in ((-1.0, .3), (-.75, -.6), (.9, -.8), (1.1, .5), (-.2, -1.3), (.45, -1.2))]
    g.lamp((-.85, 3.3, 1.2), (212, 226, 168), 3.4, .12, key=True, name='swamp'); g.lamp((-.62, .70, 1.05), (255, 232, 170), .55, .05, aim=(-.8, .1, 2.6), cone=(.6, .9), name='headlight')

@place
def frogman(g):
    shell(g, 9); field(g, lambda x, z: -.10 + .20 * max(0, abs(x) - .82) + .03 * np.sin(x * 7) * np.cos(z * 6), (78, 76, 70), 'earth', gloss=.5); S = (132, 126, 116); n = 15; r0, r1, cy, z0, z1 = .92, 1.22, .42, -1.10, -.45
    for i in range(n): a0 = np.pi * i / n; a1 = np.pi * (i + 1) / n; am = (a0 + a1) / 2; g.box((np.cos(am) * (r0 + r1) / 2, cy + np.sin(am) * (r0 + r1) / 2, (z0 + z1) / 2), (r1 - r0, (r0 + r1) / 2 * np.pi / n * .98, z1 - z0 + (.05 if i % 2 else 0)), S, 'stone', turn=(0, 0, am), bev=.018, j=.16)
    R = np.random.default_rng(2)
    for j in range(9):
        y = .02 + .21 * j; x = -1.62 + .1 * (j % 2)
        while x < 1.6:
            w = .26 + .16 * R.random(); c = x + w / 2; ((g.box((c, y + .10, (z0 + z1) / 2 - .02), (w * .97, .20, z1 - z0 - .04), S, 'stone', bev=.016, j=.18)) if np.hypot(c, y + .1 - cy) > r1 + .10 or (y < cy - .1 and abs(c) > r1 + .08) else None); x += w
    [g.box((x, 2.02, (z0 + z1) / 2), (.40, .16, .82), (150, 144, 132), 'stone', bev=.02) for x in np.arange(-1.4, 1.5, .42)]; g.rock((0, -.02, .28), (.46, .15, .36), (112, 110, 102), seed=3, rough=.10, flatten=-.1); [g.rock((x, -.03, z), (s, s * .7, s), (104, 102, 96), seed=20 + i, rough=.18) for i, (x, z, s) in enumerate(((-.75, .75, .18), (.82, .95, .20), (-1.0, 1.25, .22), (.62, 1.36, .11), (1.1, .25, .22), (-1.05, .15, .24)))]
    g.grass(460, lambda R: (lambda s, z: (s * (half(z) - .02 - .28 * R.random()), -.02, z))(R.choice((-1, 1)), -.35 + R.random() * 1.8), .66, (74, 92, 50), (122, 132, 74), w=.011, lean=.22); [(g.tube([(x, 0, z), (x + .02, .78, z), (x + .03, 1.02, z)], [.006, .005, .003], (96, 108, 60), 'plain', sides=4), g.tube([(x + .02, .78, z), (x + .026, .94, z)], .020, (92, 62, 40), 'fur', sides=6)) for x, z in ((-1.18, .72), (-1.08, .92), (1.16, .62), (1.2, 1.0), (1.06, .44))]
    g.lamp((.9, 3.2, 1.25), (164, 190, 240), 2.4, .12, key=True, name='moon'); g.lamp((-1.1, 1.9, -.2), (255, 200, 120), .7, .06, name='bridge')

@place
def worm(g):
    shell(g, 10); h = lambda x, z: .07 * np.sin(x * 2.2 + z * 1.3) + .035 * np.sin(z * 5 + x) + .16 * max(0, -z - .6) + .20 * np.exp(-((np.hypot(x, z + .15) - .62) / .20) ** 2) - .75 * np.exp(-(np.hypot(x, z + .15) / .36) ** 4); field(g, h, (206, 156, 98), 'sand', n=44, m=48); B = (222, 208, 176)
    for i in range(6): z = .15 - .24 * i; [g.tube([(.92, .08, z), (.92 + s * .20, .20 + .30 * np.sin((i + 1.5) / 7 * 3.1), z), (.92 + s * .22, .40 + .30 * np.sin((i + 1.5) / 7 * 3.1), z + .02), (.92 + s * .10, .60 + .25 * np.sin((i + 1.5) / 7 * 3.1), z + .03)], [.020, .019, .016, .006], B, 'plain', sides=6, gloss=.35) for s in (-1, 1)]
    b = Beast('skull', [('o', None, (0, 0, 0))], step=.010, tris=900); b.egg((-.92, .12, .82), (.10, .09, .12), .03, 'o', B, mat='plain', gloss=.3); b.cone((-.92, .11, .88), (-.86, .06, 1.10), .060, .036, .03, 'o', B, mat='plain', gloss=.3); [b.cut((-.92 + s * .07 + .02, .14, .90), (.035, .030, .034), .01) for s in (-1, 1)]; [b.cut((-.86 + s * .018, .075, 1.12), (.010, .014, .03), .005) for s in (-1, 1)]; g.beast(b); [g.tube([(-.92 + s * .06, .19, .76), (-.92 + s * .22, .30, .72), (-.92 + s * .30, .44, .78)], [.026, .020, .003], (150, 130, 100), 'wood', sides=6) for s in (-1, 1)]
    [g.rock((x, h(x, z) + .02, z), (s * 1.3, s * .7, s), (156, 104, 70), seed=i, rough=.2) for i, (x, z, s) in enumerate(((-1.1, -.35, .22), (-1.25, -.9, .30), (1.25, .95, .20), (.5, 1.28, .10), (-.3, 1.32, .07)))]; g.grass(120, lambda R: (lambda x, z: (x, h(x, z), z))(-.55 + R.normal() * .10, 1.18 + R.normal() * .08), .30, (150, 132, 78), (186, 168, 104), lean=.8); g.lamp((-.95, 2.6, 1.25), (255, 196, 128), 3.2, .15, key=True, name='sun'); g.lamp((.9, 3.3, -.9), (214, 140, 190), .8, .25, name='dusk')

@place
def fresno(g):
    shell(g, 11, (96, 110, 88), 'plaster', ceil=(170, 164, 148)); [g.quad((-half(1.56), .0, 1.56 - .14 * i), (half(1.56), .0, 1.56 - .14 * i), (half(1.56) + .02, .0, 1.56 - .14 * i - .137), (-half(1.56) - .02, .0, 1.56 - .14 * i - .137), (128, 86, 54), 'wood', j=.14, off=V(.3 * i, 0, 0), gloss=.45) for i in range(24)] if False else floor(g, (126, 84, 54), 'wood', gloss=.45); [g.disc((0, .006 + .002 * i, .42), .98 - .16 * i, c, 'cloth', sides=36) for i, c in enumerate(((112, 44, 40), (196, 168, 120), (112, 44, 40), (62, 82, 82), (196, 168, 120)))]
    W = (118, 74, 44); g.box((0, .56, -1.12), (1.06, .82, .52), W, 'wood', bev=.03, gloss=.55, grain=0); [g.tube([(s * .44, .16, -1.12 + t * .18), (s * .48, 0, -1.12 + t * .21)], [.026, .016], (88, 54, 34), 'wood') for s in (-1, 1) for t in (-1, 1)]; g.box((-.12, .60, -.862), (.72, .60, .03), (30, 28, 27), 'plain', bev=.012, gloss=.5); A = [(-.12 + .325 * np.sign(np.cos(t)) * abs(np.cos(t)) ** .35, .60 + .262 * np.sign(np.sin(t)) * abs(np.sin(t)) ** .35, -.838) for t in np.linspace(0, 6.283, 41)]; g.tube(A, .016, (196, 166, 96), 'metal', sides=6, cap=False, gloss=.9)
    [g.lathe([(0, .02), (.030, .02), (.034, .0)], (206, 182, 120), 'metal', c=(.38, .78 - .12 * i, -.85), sides=12, gloss=.9) if False else g.tube([(.38, .78 - .13 * i, -.86), (.38, .78 - .13 * i, -.82)], [.036, .030], (206, 182, 120), 'metal', sides=12, gloss=.9) for i in range(2)]; [g.box((.38, .44 - .028 * i, -.858), (.15, .010, .012), (46, 34, 26), 'plain') for i in range(7)]; [g.tube([(.05 * s, .98, -1.12), (.34 * s, 1.52, -1.14)], [.006, .003], (190, 190, 186), 'metal', sides=5, gloss=.9) for s in (-1, 1)]; g.lathe([(.10, .97), (.09, .99), (.035, 1.02), (.0, 1.03)], (44, 38, 34), 'plain', c=(0, 0, -1.12), sides=14, gloss=.5)
    g.tube([(-1.16, .02, -.72), (-1.16, 1.42, -.72)], .014, (186, 156, 88), 'metal', gloss=.9); g.lathe([(.16, 0), (.15, .02), (.03, .035)], (186, 156, 88), 'metal', c=(-1.16, 0, -.72), sides=20, gloss=.9); g.lathe([(.23, 1.36), (.12, 1.68)], (255, 214, 150), 'cloth', c=(-1.16, 0, -.72), sides=22, glow=.55); g.lathe([(.119, 1.68), (.229, 1.36)], (255, 220, 160), 'cloth', c=(-1.16, 0, -.72), sides=22, glow=.75)
    b = Beast('chair', [('o', None, (0, 0, 0))], step=.022, tris=1700); C = (92, 104, 62); k = dict(mat='cloth'); M = np.eye(4); q = -.55; M[:3, :3] = euler((0, q, 0)); M[:3, 3] = (1.06, 0, .10); b.egg((0, .36, 0), (.36, .13, .34), .06, 'o', C, **k); b.cone((-.24, .62, -.30), (.24, .62, -.30), .13, .13, .06, 'o', C, **k); b.cone((-.24, .84, -.35), (.24, .84, -.35), .12, .12, .06, 'o', C, **k); [b.cone((s * .36, .48, -.26), (s * .36, .50, .26), .085, .085, .05, 'o', C, **k) for s in (-1, 1)]; [b.cone((s * .36, .28, -.26), (s * .36, .28, .26), .09, .09, .05, 'o', C, **k) for s in (-1, 1)]; b.egg((0, .22, 0), (.38, .10, .34), .05, 'o', C, **k); g.beast(b, M=M); g.lamp((-1.16, 1.50, -.60), (255, 206, 136), 1.9, .10, key=True, name='lamp'); g.lamp((-.12, .62, -.55), (176, 206, 255), .9, .22, name='screen'); g.lamp((.8, 3.3, 1.2), (206, 196, 176), .9, .2, name='fill')

@place
def medusa(g):
    shell(g, 12, (112, 116, 102)); [g.box((x, -.03, z), (.60, .06, .60), (168, 164, 148) if (i + j) % 2 else (132, 134, 122), 'stone', bev=.006, j=.10, gloss=.25) for i, x in enumerate(np.arange(-1.5, 1.6, .61)) for j, z in enumerate(np.arange(-1.5, 1.6, .61)) if abs(x) < half(z) + .1]; column(g, -1.14, -.62, .19, 3.55); column(g, 1.10, -1.02, .19, 1.55, broken=True); g.box((.1, .10, -1.35), (2.6, .20, .62), (170, 166, 150), 'stone', bev=.02); s = beasts.make('sailor'); arr = s.build(); G = (162, 162, 152)
    # two who looked: one shields his eyes, one had turned to run
    a = pose(s, dict(armL1=(-1.5, -.4, .35), armL2=(-1.7, .5, .2), armR1=(-1.1, .3, -.3), armR2=(-.9, -.3, 0), spine=(-.16, .22, 0), chest=(-.12, .15, 0), head=(-.10, .35, .1), legL1=(-.35, 0, .05), legL2=(.35, 0, 0), legR1=(.28, 0, -.05), legR2=(.25, 0, 0)), arr); M = np.eye(4); M[:3, :3] = euler((0, 1.05, 0)) * .97; M[:3, 3] = (-.98, 0, .38); g.beast(s, 'stone', G, M, arr=a, gloss=.08)
    a = pose(s, dict(armL1=(-1.9, .2, .1), armL2=(-.5, 0, 0), armR1=(.6, 0, -.1), armR2=(-1.1, 0, 0), spine=(.22, -.3, 0), chest=(.10, -.3, 0), neck=(0, -.4, 0), head=(-.2, -.6, 0), legL1=(-.75, 0, 0), legL2=(.9, 0, 0), legR1=(.55, 0, 0), legR2=(.35, 0, 0), move=(0, -.06, 0)), arr); M = np.eye(4); M[:3, :3] = euler((0, 1.9, 0)) * .97; M[:3, 3] = (1.12, 0, -.05); g.beast(s, 'stone', G, M, arr=a, gloss=.08)
    [g.rock((x, .02, z), (r_, r_ * .7, r_), (150, 148, 136), seed=i, rough=.25) for i, (x, z, r_) in enumerate(((.82, -.62, .12), (1.3, -.55, .10), (.6, -.9, .07), (-.55, -.95, .09), (.35, 1.32, .05), (-.4, 1.38, .06)))]; g.leaves(130, lambda R: (-1.14 + R.normal() * .22, R.random() * 3.0, -.48 + R.normal() * .10), .055, ((58, 84, 46), (72, 98, 52)), up=.1); g.lamp((.75, 3.35, 1.2), (206, 226, 190), 2.7, .13, key=True, name='sky'); g.lamp((-1.0, 2.3, -.25), (255, 176, 104), .8, .08, name='torch')

@place
def minotaur(g):
    shell(g, 13, (150, 110, 74)); floor(g, (176, 142, 98), 'sand'); S = (186, 160, 120); H = .46; T = .17
    def run(x0, z0, x1, z1):
        L_ = np.hypot(x1 - x0, z1 - z0); n = max(1, round(L_ / .34)); a = np.arctan2(x1 - x0, z1 - z0)
        for i in range(n):
            u = (i + .5) / n; [g.box((x0 + (x1 - x0) * u + (.0), .115 + .23 * j, z0 + (z1 - z0) * u), (T, .226, L_ / n * .985), S, 'stone', turn=(0, a, 0), bev=.012, j=.16) for j in range(2)]
    [run(*q) for q in ((-1.25, -1.2, 1.3, -1.2), (-1.25, -1.2, -1.15, 1.30), (1.3, -1.2, 1.12, .55), (1.12, .95, 1.10, 1.32), (-1.15, 1.32, -.52, 1.32), (.55, 1.32, 1.10, 1.32), (-.75, -.80, .85, -.80), (-.75, -.80, -.72, .30), (.85, -.80, .80, -.10))]
    for s in (-1, 1): column(g, s * 1.36, -1.38, .15, 3.6, (168, 62, 42), mat='paint'); g.box((s * 1.36, 3.40, -1.38), (.48, .12, .48), (34, 30, 30), 'paint'); g.tube([(s * 1.38, 1.62, .15), (s * 1.24, 1.74, .15)], .018, IRON, 'metal', sides=6); g.lathe([(.02, 1.62), (.045, 1.80), (.060, 1.90), (.045, 1.90)], (96, 66, 42), 'wood', c=(s * 1.22, 0, .15), sides=10)
    B = (220, 206, 176); [g.tube([p, q], [r_, r_ * .8], B, 'plain', sides=6, gloss=.3) for p, q, r_ in (((.45, .02, .25), (.66, .03, .42), .018), ((.52, .03, .40), (.70, .03, .22), .016), ((-.95, .02, .62), (-.92, .03, .88), .018))]; v, f = ico(2); g.add(v * V(.075, .085, .095) + V(-.95, .085, 1.02), f, v, v[:, :2], g.lin(B), 'plain', gloss=.3); [g.add(v * V(.019, .021, .012) + V(-.95 + s * .030, .095, 1.108), f, v, v[:, :2], g.lin((20, 16, 14)), 'plain') for s in (-1, 1)]; [g.lamp((s * 1.20, 2.10, .15), (255, 178, 108), 2.0, .06, key=s > 0, name='torch%d' % (s > 0)) for s in (-1, 1)]; g.lamp((0, 3.4, 1.3), (255, 228, 196), 1.5, .2, name='fill')

@place
def cyclops(g):
    shell(g, 14, (112, 100, 86), 'stone', back=False); floor(g, (140, 116, 78), 'earth'); S = (134, 124, 110); R = np.random.default_rng(3); zc = -.98; hx, y0, y1 = .92, .86, 2.42
    for j in range(13):
        y = .145 + .29 * j; x = -1.72 + .16 * (j % 2)
        while x < 1.62:
            w = .34 + .26 * R.random(); a, b = x, x + w; x = b
            if y + .14 > y0 and y - .14 < y1:
                if a < -hx < b: b = -hx
                elif a < hx < b: a = hx
                elif a >= -hx and b <= hx: continue
            if b - a > .05: g.box(((a + b) / 2, y, zc), (b - a - .012, .28, .40 + .05 * R.random()), S, 'stone', bev=.03, j=.18)
    g.plank((-1.12, y1 + .09, zc + .02), (1.12, y1 + .09, zc + .02), .46, .17, (96, 70, 48), up=(0, 1, 0)); g.box((0, y0 - .05, zc + .04), (2.1, .10, .56), (150, 140, 122), 'stone', bev=.02)
    # outside: night, a hill, and room for the one who looks in
    for a, b in (((-1.7, -1.2), (-4.6, -6.6)), ((4.6, -6.6), (1.7, -1.2))): g.quad((a[0], -1.5, a[1]), (b[0], -1.5, b[1]), (b[0], 7, b[1]), (a[0], 7, a[1]), (16, 20, 34), 'plaster')
    mural(g, 14, z=-6.6, w=4.4, h=7.2, y=-1.2, curve=1.); g.quad((-4.6, -1.4, -1.2), (4.6, -1.4, -1.2), (4.6, -1.2, -6.6), (-4.6, -1.2, -6.6), (38, 44, 36), 'earth'); g.box((.88, .52, .42), (.62, .05, .92), (118, 84, 56), 'wood', grain=2, turn=(0, .08, 0)); [g.box((.88 + s * .25, .25, .42 + t * .38), (.06, .50, .06), (98, 70, 46)) for s in (-1, 1) for t in (-1, 1)]; [g.lathe([(0, .62), (.12, .62), (.135, .60), (.135, .56), (.12, .545)][::-1], (222, 196, 130), 'plaster', c=(x, y, z), sides=20) for x, y, z in ((.80, 0, .60), (.98, 0, .30), (.81, .085, .58))]; g.lathe([(.05, .545), (.09, .60), (.10, .70), (.07, .78), (.085, .82)], (150, 88, 58), 'plaster', c=(.98, 0, .72), sides=16)
    [g.plank((-1.32, y, -.62), (-.92, y, 1.2), .075, .03, (126, 98, 68), up=(1, 0, 0)) for y in (.22, .46)]; [g.box((-1.32 + .4 * u, .30, -.62 + 1.82 * u), (.06, .62, .06), (106, 80, 54)) for u in (0, .5, 1)]; g.grass(600, lambda R: ((R.random() * 2 - 1) * 1.2, 0, R.random() * 2.2 - .7), .10, (186, 156, 90), (210, 182, 116), lean=1.6); g.lamp((.35, 2.75, .75), (255, 200, 136), 3.0, .06, key=True, name='lamp'); g.tube([(.35, HT, .75), (.35, 2.86, .75)], .006, IRON, 'metal', sides=4); g.lathe([(.0, 2.70), (.09, 2.72), (.105, 2.78), (.06, 2.84)], BRONZE, 'metal', c=(.35, 0, .75), sides=14, gloss=.7); g.lamp((-1.8, 3.6, -1.9), (150, 176, 230), 3.6, .3, name='moon')

@place
def hydra(g):
    shell(g, 15, (72, 86, 76), 'stone'); floor(g, (66, 72, 62), 'stone', gloss=.6); n = 17; R = np.random.default_rng(9)
    for i in range(n): a = -1.62 + 3.24 * i / (n - 1); r = 1.22; x, z = np.sin(a) * r * .92, np.cos(a) * r * .98 - .05; g.box((x, .17, z), (.24, .36 + .05 * R.random(), .20), (124, 128, 112), 'stone', turn=(0, a, 0), bev=.03, j=.2)
    g.disc((0, .03, -.2), 1.2, (28, 44, 40), 'earth'); [g.rock((s * (half(z) - .08), y, z), (.28 + .2 * R.random(), .26 + .25 * R.random(), .30), (86, 98, 86), seed=i, rough=.24, gloss=.35) for i, (s, y, z) in enumerate((s, y, z) for s in (-1, 1) for y in (.15, .85, 1.65, 2.5, 3.3) for z in (-1.35, -.55, .3))]; [g.lathe([(.10, HT), (.06, HT - .25), (.02, HT - .5 - .3 * R.random()), (.002, HT - .7 - .3 * R.random())][::-1], (96, 106, 92), 'stone', c=(x, 0, z), sides=9, gloss=.5) for x, z in ((-.9, -.9), (-.4, -1.2), (.3, -1.3), (.8, -.8), (1.1, .1), (-1.1, .3), (.1, -.5), (.55, .6))]
    g.grass(380, lambda R: (lambda a: (np.sin(a) * 1.32, .02, np.cos(a) * 1.25 - .05))(R.choice((-1, 1)) * (1.0 + R.random() * 1.0)), .60, (74, 100, 62), (120, 146, 86), w=.010, lean=.3); g.lamp((-.8, 3.2, 1.25), (186, 236, 206), 2.8, .12, key=True, name='cave'); g.lamp((.9, 1.0, -1.1), (90, 200, 170), .9, .2, name='pool')

@place
def cerberus(g):
    shell(g, 16, (44, 46, 58), 'stone'); [g.box((x, -.03, z), (.70, .06, .70), (70, 72, 86), 'stone', bev=.01, j=.22, gloss=.5) for x in np.arange(-1.4, 1.5, .71) for z in np.arange(-1.4, 1.6, .71)]; [column(g, s * 1.12, -1.22, .20, 3.6, (74, 76, 92)) for s in (-1, 1)]; I_ = (58, 60, 68); [g.tube([(x, 0, -1.40), (x, 2.7 + .35 * np.cos(x * 1.5), -1.40)], .018, I_, 'metal', sides=6, gloss=.6) for x in np.arange(-.88, .9, .16)]; [g.tube([(-.92, y, -1.40), (.92, y, -1.40)], .020, I_, 'metal', sides=6, gloss=.6) for y in (.35, 1.4, 2.5)]; [g.lathe([(.024, 0), (.030, .03), (.004, .13)], I_, 'metal', c=(x, 2.7 + .35 * np.cos(x * 1.5), -1.40), sides=6, gloss=.7) for x in np.arange(-.88, .9, .16)]
    for s in (-1, 1): x, z = s * 1.06, .86; [g.tube([(x + np.sin(a) * .20, 0, z + np.cos(a) * .20), (x + np.sin(a) * .07, .50, z + np.cos(a) * .07), (x + np.sin(a) * .14, .92, z + np.cos(a) * .14)], .014, IRON, 'metal', sides=5, gloss=.6) for a in (0, 2.1, 4.2)]; g.lathe([(.02, .88), (.12, .90), (.18, .97), (.19, 1.02), (.165, 1.0), (.10, .93), (0, .92)], IRON, 'metal', c=(x, 0, z), sides=18, gloss=.6)
    B = (206, 196, 170); R = np.random.default_rng(4); [(lambda x, z, a: g.tube([(x, .03, z), (x + np.sin(a) * .28, .035, z + np.cos(a) * .28)], [.026, .024], B, 'plain', sides=6, gloss=.3))((R.random() * 2 - 1) * .95, .75 + .7 * R.random(), R.random() * 6) for _ in range(9)]; [g.lamp((s * 1.06, 1.30, .86), (140, 188, 255), 2.8, .08, key=s > 0, name='fire%d' % (s > 0)) for s in (-1, 1)]; g.lamp((0, 3.4, 1.2), (186, 192, 214), 2.6, .2, name='fill'); g.lamp((0, 1.2, -1.62), (90, 150, 255), 1.5, .3, name='gate')

@place
def chimera(g):
    shell(g, 17, (74, 50, 42), 'stone'); field(g, lambda x, z: .05 * np.sin(x * 4) * np.cos(z * 3.3) + .10 * max(0, abs(x) - .9), (64, 48, 44), 'stone'); R = np.random.default_rng(6); [g.rock((s * (half(z) - .06), y, z), (.30 + .22 * R.random(), .30 + .25 * R.random(), .32), (84, 60, 52), seed=i, rough=.28) for i, (s, y, z) in enumerate((s, y, z) for s in (-1, 1) for y in (.12, .8, 1.6, 2.5, 3.3) for z in (-1.3, -.5, .35, 1.15) if not (z > 1 and 1 < y < 3))]
    for q in ([(-1.2, -.9), (-.7, -.55), (-.62, .1), (-.9, .7), (-.75, 1.45)], [(1.3, -.5), (.86, -.1), (.92, .55), (.70, .95), (.82, 1.5)], [(-.3, 1.3), (.1, 1.18), (.45, 1.36)]): v = []; F = []; pts = np.array(q); [v.extend([(p[0] - .035 - .02 * np.sin(i * 3), .062, p[1]), (p[0] + .035 + .02 * np.cos(i * 2), .062, p[1] + .02)]) for i, p in enumerate(pts)]; [F.extend([[2 * i, 2 * i + 2, 2 * i + 3], [2 * i, 2 * i + 3, 2 * i + 1]]) for i in range(len(pts) - 1)]; g.add(v, F, [(0, 1, 0)] * len(v), [(p[0], p[2]) for p in v], (1., .30, .05), 'earth', glow=1., two=True); g.lamp((float(pts[len(pts) // 2][0]), .16, float(pts[len(pts) // 2][1])), (255, 104, 30), .55, .15, name='lava')
    x, z = 1.02, .92; g.tube([(x, 0, z), (x, 1.15, z)], .024, (88, 62, 42), 'wood', sides=7); g.lathe([(.03, 1.12), (.075, 1.22), (.080, 1.30), (.055, 1.30)], IRON, 'metal', c=(x, 0, z), sides=12, gloss=.5); g.lamp((-.8, 3.3, 1.2), (255, 190, 140), 3.0, .12, key=True, name='volcano'); g.lamp((.6, 2.7, -1.3), (255, 90, 40), 1.2, .25, name='rim')

@place
def harpy(g):
    shell(g, 18, (120, 124, 124)); [g.box((x, -.03, z), (.56, .06, .56), (150, 150, 144) if (i + j) % 2 else (124, 126, 124), 'stone', bev=.006, j=.1, gloss=.2) for i, x in enumerate(np.arange(-1.5, 1.6, .57)) for j, z in enumerate(np.arange(-1.55, 1.6, .57)) if abs(x) < half(z) + .1]; column(g, 0, -.98, .26, 1.32, broken=False); column(g, -1.22, -1.22, .17, 3.6); column(g, 1.24, -1.22, .17, 2.1, broken=True); W = (118, 82, 54); g.box((0, .70, .92), (2.0, .06, .62), W, 'wood', grain=0); [g.box((s * .86, .34, .92 + t * .22), (.08, .68, .08), (98, 68, 46)) for s in (-1, 1) for t in (-1, 1)]
    G_ = [[V(x, .735 if abs(q) < .24 else .735 - (abs(q) - .24) * 1.05, .92 + np.clip(q, -.24, .24) * 1.0 + np.sign(q) * (.012 * np.sin(x * 17) + .02) * (abs(q) >= .24)) for x in np.linspace(-.72, .72, 25)] for q in np.linspace(-.46, .46, 13)]; b = Beast('cl', [('o', None, (0, 0, 0))]); b.lumps.clear(); b.sheet(G_, np.zeros((325, 4), int), np.tile([1., 0, 0, 0], (325, 1)), (204, 196, 178), mat='cloth'); g.beast(b); [g.tube([(x, .20, z), (x, .44, z)], [.15, .17], (128, 92, 62), 'wood', sides=12) for x, z in ((-.62, 1.38), (.60, 1.40))]
    g.lamp((.85, 3.3, 1.25), (206, 216, 232), 2.8, .13, key=True, name='storm'); g.lamp((-1.1, 2.4, -.4), (255, 186, 116), .8, .1, name='torch')

@place
def siren(g):
    shell(g, 19, (52, 78, 90), 'plaster'); floor(g, (26, 48, 56), 'sand', y=-.12); [g.rock((x, y, z), s, (92, 98, 96), seed=i, fine=3, rough=.17, gloss=.45) for i, (x, y, z, s) in enumerate(((0, .22, -.35, (.62, .46, .50)), (-.62, .08, -.65, (.42, .34, .38)), (.62, .06, -.72, (.44, .30, .40)), (-1.15, .10, .55, (.30, .28, .30)), (1.12, .05, .75, (.30, .22, .28)), (-.80, 0, 1.25, (.18, .12, .16)), (.45, -.04, .98, (.20, .12, .18)), (1.35, .3, -1.2, (.42, .8, .4)), (-1.42, .4, -1.1, (.40, 1.0, .4))))]
    g.plank((-1.15, -.1, .2), (-.70, 1.75, -1.35), .11, .10, (104, 80, 60)); g.plank((-1.22, .95, -.85), (-.35, 1.22, -.75), .07, .06, (104, 80, 60)); [g.tube([(-.80, 1.45, -1.12), (x, .55, z)], .008, (150, 130, 96), 'wood', sides=4) for x, z in ((-1.35, -.2), (-.3, -1.4))]
    for x, y, z, r in ((.50, .42, -.10, .055), (-.42, .40, .02, .045), (.95, .20, .58, .05)): b = Beast('star', [('o', None, (0, 0, 0))], step=.006, tris=260); [b.cone((x, y, z), (x + np.sin(a) * r * 1.6, y - .02, z + np.cos(a) * r * 1.6), r * .34, r * .14, r * .3, 'o', (206, 92, 60), mat='scales') for a in np.arange(5) * 1.2566]; g.beast(b)
    [g.rock((.12 + .5 * np.sin(i * 2.4), .47 + .02 * np.cos(i), -.28 + .34 * np.cos(i * 2.4)), (.030, .022, .030), (70, 66, 76), seed=70 + i, fine=1, gloss=.6) for i in range(16)]; g.lamp((-.75, 3.3, 1.2), (206, 226, 240), 2.8, .13, key=True, name='moon'); g.lamp((.9, .5, -1.2), (70, 190, 200), 1.0, .25, name='sea')

@place
def talos(g):
    shell(g, 20, (176, 164, 140)); [g.box((x, -.03, z), (.50, .06, .50), (190, 176, 148) if (i + j) % 2 else (150, 92, 66), 'stone', bev=.005, j=.08, gloss=.3) for i, x in enumerate(np.arange(-1.52, 1.6, .505)) for j, z in enumerate(np.arange(-1.52, 1.6, .505)) if abs(x) < half(z) + .1]; [g.box((0, .06 + .11 * i, -.12), (1.36 - .16 * i, .12, 1.12 - .14 * i), (196, 186, 164), 'stone', bev=.012) for i in range(3)]; g.box((0, .17, .335), (.62, .10, .01), (150, 112, 62), 'metal', gloss=.7)
    for s in (-1, 1): g.lathe([(.05, .0), (.075, .02), (.05, .07), (.17, .30), (.20, .46), (.15, .62), (.065, .70), (.055, .82), (.085, .86), (.070, .87)], (172, 96, 58), 'plaster', c=(s * 1.12, 0, .78), sides=22, gloss=.25); [g.lathe([(r_, y), (r_ * 1.002, y + .03)], (44, 34, 30), 'plain', c=(s * 1.12, 0, .78), sides=22) for r_, y in ((.198, .40), (.193, .52), (.150, .25))]; [g.tube([(s * 1.12 + q * .060, .80, .78), (s * 1.12 + q * .15, .76, .78), (s * 1.12 + q * .165, .60, .78)], .014, (172, 96, 58), 'plaster', sides=6) for q in (-1, 1)]; column(g, s * 1.30, -1.22, .17, 3.6, (214, 204, 182))
    g.lamp((.85, 3.35, 1.2), (255, 236, 196), 2.9, .13, key=True, name='sun'); g.lamp((-1.0, 2.8, -.9), (150, 200, 230), .9, .25, name='sea')

@place
def circe(g):
    shell(g, 21, (118, 84, 92)); [g.box((x, -.03, z), (.42, .06, .42), (176, 150, 132) if (i + j) % 2 else (96, 62, 74), 'stone', bev=.004, j=.08, gloss=.4) for i, x in enumerate(np.arange(-1.6, 1.65, .425)) for j, z in enumerate(np.arange(-1.6, 1.6, .425)) if abs(x) < half(z) + .1]; b = Beast('rug', [('o', None, (0, 0, 0))]); b.lumps.clear(); g.quad((-.85, .008, 1.15), (.85, .008, 1.15), (.85, .008, -.75), (-.85, .008, -.75), (112, 34, 56), 'cloth'); [g.quad((-x, .010, z1), (x, .010, z1), (x, .010, z0), (-x, .010, z0), (196, 150, 82), 'cloth') for x, z0, z1 in ((.80, 1.04, 1.10), (.80, -.70, -.64))]
    g.lathe([(.04, 0), (.16, .02), (.06, .08), (.05, .55), (.30, .66), (.34, .68), (.34, .71), (0, .71)], (130, 88, 58), 'wood', c=(1.02, 0, -.42), sides=26, gloss=.4); [g.lathe([(.02, .71), (r_, .75), (r_ * 1.1, .71 + h_ * .5), (r_ * .5, .71 + h_ * .85), (r_ * .6, .71 + h_)], c, 'plain', c=(1.02 + dx, 0, -.42 + dz), sides=14, gloss=.95) for dx, dz, r_, h_, c in ((-.12, .10, .045, .20, (60, 130, 90)), (.10, .12, .038, .15, (150, 60, 130)), (.02, -.10, .05, .26, (180, 130, 50)), (.18, -.05, .034, .13, (50, 90, 160)))]
    x, z = -1.06, -.62; [g.tube([(x + np.sin(a) * .26, 0, z + np.cos(a) * .26), (x + np.sin(a) * .20, .38, z + np.cos(a) * .20)], .018, IRON, 'metal', sides=6) for a in (0, 2.1, 4.2)]; g.lathe([(.02, .24), (.17, .28), (.26, .42), (.255, .58), (.22, .66), (.27, .70), (.25, .71), (.20, .66), (.21, .60)], (72, 60, 56), 'metal', c=(x, 0, z), sides=24, gloss=.5); g.disc((x, .62, z), .215, (150, 70, 190), 'plain', glow=.6, gloss=1.); [g.rock((x + np.sin(a) * .12, .06, z + np.cos(a) * .12), (.06, .04, .06), (120, 40, 20), seed=i, fine=1, glow=.45) for i, a in enumerate(np.arange(0, 6, 1.0))]
    for s in (-1, 1): G_ = [[V(s * (1.16 + .03 * np.sin(j * 1.9) + .10 * (1 - u) ** 2) + .0, 3.55 - 3.5 * u, .15 - 1.3 * j / 16 + .05 * np.sin(j * 1.9 + 1)) for j in range(17)] for u in np.linspace(0, 1, 9)]; b = Beast('cu', [('o', None, (0, 0, 0))]); b.lumps.clear(); b.sheet(G_ if s < 0 else [r[::-1] for r in G_], np.zeros((153, 4), int), np.tile([1., 0, 0, 0], (153, 1)), (124, 36, 66), mat='cloth'); g.beast(b, M=np.array([[1, 0, 0, s * .16], [0, 1, 0, 0], [0, 0, 1, -.45], [0, 0, 0, 1.]]), two=True)
    g.lamp((-.75, 3.2, 1.2), (255, 206, 168), 2.6, .12, key=True, name='lamp'); g.lamp((x, .95, z), (190, 110, 235), .7, .15, name='brew'); g.lamp((1.02, 1.6, -.2), (255, 176, 96), .8, .08, name='candle')

@place
def arachne(g):
    shell(g, 22, (62, 52, 66)); floor(g, (74, 60, 62), 'wood', gloss=.2); W = (92, 66, 50); [g.plank((s * 1.05, 0, 1.02), (s * .98, 2.55, .70), .10, .10, W) for s in (-1, 1)]; g.plank((-1.25, 2.56, .70), (1.25, 2.56, .70), .10, .10, W, up=(0, 0, 1)); g.plank((-1.12, .34, .98), (1.12, .34, .98), .06, .06, W, up=(0, 0, 1)); thread = lambda a, b, r=.0024, c=(196, 192, 204): g.add(*(lambda a, b: (lambda d: ([a - d, a + d, b + d, b - d], [[0, 1, 2], [0, 2, 3]], [(0, .4, .9)] * 4, [(0, 0), (.01, 0), (.01, 1), (0, 1)]))(nor(np.cross(b - a, (.1, .2, 1))) * r))(V(*a), V(*b)), g.lin(c), 'plain', flat=True, two=True, gloss=.5)
    # corners full of web, two bundles hanging
    for cx, cy, cz, sx in ((-1.15, 3.55, 1.0, 1), (1.15, 3.55, 1.0, -1), (-1.42, 3.5, -.7, 1), (1.42, 3.5, -.7, -1)):
        A = [V(cx, cy, cz) + V(sx * np.cos(a), -np.sin(a), .25 * np.sin(a * 2)) * 1.05 for a in np.linspace(.05, 1.5, 7)]; [thread((cx, cy, cz), p) for p in A]; [thread(V(cx, cy, cz) + (A[i] - V(cx, cy, cz)) * u - V(0, .012, 0) * u, V(cx, cy, cz) + (A[i + 1] - V(cx, cy, cz)) * u - V(0, .012, 0) * u, .0018) for u in np.linspace(.16, 1, 9) for i in range(6)]
    for x, y, z, k_ in ((1.02, 2.35, -.35, 1.), (-1.12, 2.05, -.62, .8)): b = Beast('co', [('o', None, (0, 0, 0))], step=.014, tris=500); b.egg((x, y, z), (.135 * k_, .33 * k_, .13 * k_), .05, 'o', (190, 184, 196), mat='cloth'); b.egg((x, y - .22 * k_, z), (.10 * k_, .12 * k_, .10 * k_), .05, 'o', (190, 184, 196), mat='cloth'); g.beast(b); thread((x, y + .3 * k_, z), (x + .02, HT, z), .004); [thread((x - .13 * k_ * np.cos(t), y + t * .09 * k_, z + .13 * k_), (x + .13 * k_ * np.cos(t), y + t * .09 * k_ + .06, z + .13 * k_), .003) for t in np.linspace(-2.6, 2.6, 9)]
    [thread((np.sin(i) * 1.4, HT, np.cos(i * 2.) * 1.2 - .3), (np.sin(i * 3.1) * 1.5, .6 + 2.2 * abs(np.sin(i * 1.7)), -1.5 * abs(np.cos(i))), .0016) for i in range(16)]; [g.lathe([(.02, 0), (.055, .01), (.05, .06), (.052, .12), (.02, .13)], c, 'cloth', c=(x, 0, z), sides=12) for x, z, c in ((-.92, 1.30, (150, 40, 50)), (-.78, 1.36, (60, 80, 140)), (.90, 1.32, (190, 160, 70)))]; g.lamp((-.75, 3.2, 1.25), (214, 210, 236), 7.2, .12, key=True, name='moon'); g.lamp((1.05, 1.2, 1.2), (255, 160, 90), 1.1, .07, name='candle')

@place
def poseidon(g):
    shell(g, 23, (44, 112, 122)); h = lambda x, z: .05 * np.sin(x * 2.4 + z) + .03 * np.sin(z * 6 + x * 2); field(g, h, (176, 166, 128), 'sand'); C = (120, 158, 150); column(g, -1.18, -.95, .19, 2.1, C, broken=True); column(g, 1.20, -1.15, .19, 3.55, C); M = g.M.copy(); g.tube([(.62, .20, .78), (1.02, .16, .20)], .17, C, 'stone', sides=18); R = np.random.default_rng(8)
    def coral(p, d, r, n, c):
        e = V(*p) + V(*d); g.tube([p, tuple((V(*p) + e) / 2 + V(*(R.random(3) - .5)) * .03), tuple(e)], [r, r * .85, r * .7], c, 'plaster', sides=5, cap=n == 0); [coral(tuple(e), tuple(V(*d) * .78 + V(*(R.random(3) - .5)) * .13), r * .68, n - 1, c) for _ in range(2 + (n > 1))] if n else None
    [coral((x, h(x, z) - .02, z), (0, .13, 0), .024, 3, c) for x, z, c in ((-.92, .92, (206, 84, 74)), (.98, 1.12, (220, 150, 80)), (-1.22, .10, (186, 76, 130)))]; [g.rock((x, h(x, z), z), (s, s * .7, s), (104, 126, 120), seed=i, rough=.22) for i, (x, z, s) in enumerate(((-1.1, .55, .22), (1.15, .75, .20), (-.62, 1.28, .10), (.5, -1.1, .18), (-.5, -1.2, .15)))]; [g.lathe([(0, .02), (.03, .035), (.055, .015), (.058, 0)][::-1], (226, 196, 176), 'scales', c=(x, h(x, z), z), sides=10, gloss=.7) for x, z in ((.30, 1.25), (-.28, 1.12), (.75, .52), (-.75, .35))]
    for x, z, n_ in ((-1.3, -.35, 6), (1.32, -.2, 6), (-.72, -1.3, 5), (.8, -1.4, 5)):
        for i in range(n_): L_ = 1.2 + 1.2 * R.random(); dx, dz, w_ = (R.random() - .5) * .3, (R.random() - .5) * .3, R.random() * 6; v = []; F = []; [v.extend([(x + dx + .10 * np.sin(u * 5 + w_) - .035 * (1 - u * .7), h(x, z) + L_ * u, z + dz + .06 * np.cos(u * 4 + w_)), (x + dx + .10 * np.sin(u * 5 + w_) + .035 * (1 - u * .7), h(x, z) + L_ * u, z + dz + .06 * np.cos(u * 4 + w_) + .02)]) for u in np.linspace(0, 1, 11)]; [F.extend([[2 * j, 2 * j + 1, 2 * j + 3], [2 * j, 2 * j + 3, 2 * j + 2]]) for j in range(10)]; g.add(v, F, [(0, .3, 1)] * len(v), [(p[0], p[1]) for p in v], g.lin((44, 92, 56), .3), 'hide', two=True, gloss=.5)
    g.lamp((.4, 3.5, .9), (176, 246, 240), 3.2, .15, key=True, name='surface'); g.lamp((-1.0, 1.6, -1.2), (60, 180, 190), 1.0, .3, name='deep')

def tabletop(g, y, r, col, n=9):
    for i in range(n):
        x0, x1 = -r + 2 * r * i / n, -r + 2 * r * (i + 1) / n; xs = np.linspace(x0, x1, 7); zt = np.sqrt(np.maximum(0, r * r - xs * xs)); v = [(x, y, z) for x, z in zip(xs, -zt)] + [(x, y, z) for x, z in zip(xs, zt)]; f = [t for j in range(6) for t in ([j, 7 + j, 8 + j], [j, 8 + j, j + 1])]; g.add(np.array(v), f, [(0, 1, 0)] * 14, [(z + i * .37, x) for x, _, z in v], g.lin(col, .22), 'wood', gloss=.55)

def hall(g):
    g.fence = None; g.M = np.eye(4); g.k = 24; P = lambda r, a, y=0.: (np.sin(a) * r, y, -np.cos(a) * r); R = np.random.default_rng(12); H1 = 3.30
    # the floor: worn boards on one side, stone in rings on the other, a brass line between
    seams = []
    for i in range(int(2 * R0 / .24) + 1):
        z = -R0 - .04 + .24 * i; w = np.sqrt(max(0, (R0 + .06) ** 2 - max(abs(z), abs(z + .24)) ** 2)); x = -w
        while x < -.03: L_ = min(-.02 - x, 1.4 + 1.6 * R.random()); (g.quad((x, 0, z + .24), (x + L_, 0, z + .24), (x + L_, 0, z), (x, 0, z), (116, 82, 56), 'wood', j=.24, off=V(0, 0, 0), gloss=.42), seams.append((x, z, L_))) if L_ > .05 else None; x += L_
    m = 17
    for i in range(m):
        ra, rb = max(.02, R0 * i / m), R0 * (i + 1) / m; n = max(2, int(round(np.pi * (ra + rb) / 2 / .62)))
        for j in range(n):
            a, b = np.pi * j / n, np.pi * (j + 1) / n; c = (176, 168, 150) if (i + j) % 2 else (128, 118, 108); c = (112, 52, 44) if i in (5, 15) else c; ns = max(1, int(np.ceil((b - a) / .085))); aa = np.linspace(a, b, ns + 1); q = [P(ra, t) for t in aa] + [P(rb, t) for t in aa]; w_ = ns + 1; f = [t for i_ in range(ns) for t in ([i_, i_ + 1, w_ + i_ + 1], [i_, w_ + i_ + 1, w_ + i_])]; g.add(np.array(q), f, [(0, 1, 0)] * len(q), [(p[0], p[2]) for p in q], g.lin(c, .08), 'stone', gloss=.5)
    g.quad((-.03, .003, R0), (.03, .003, R0), (.03, .003, -R0), (-.03, .003, -R0), (186, 146, 76), 'metal', gloss=.85)
    # a sill all round, where the hall meets the alcoves
    for i in range(96):
        a, b = 2 * np.pi * i / 96, 2 * np.pi * (i + 1) / 96; west = i >= 48; r0, r1 = R0 - .13, R0 + .08; g.quad(P(r0, a, .005), P(r0, b, .005), P(r1, b, .005), P(r1, a, .005), (62, 42, 30) if west else (104, 96, 86), 'wood' if west else 'stone', off=V(0, 0, 0), gloss=.5); g.quad(P(r0, a, -.002), P(r0, b, -.002), P(r0, b, .005), P(r0, a, .005), (62, 42, 30) if west else (104, 96, 86), 'wood' if west else 'stone', off=V(0, 0, 0))
    # posts on one side, columns on the other; boards and a frieze above them
    for k in range(24):
        a = k * np.pi / 12; g.at(a, R0 + .02, 24); west = 12 < k < 24
        if k in (0, 12): g.box((-.10, H1 / 2, 0), (.20, H1, .30), OAK, 'wood'); column(g, .11, 0, .10, H1, MARBLE)
        elif west: g.box((0, H1 / 2, 0), (.30, H1, .26), OAK, 'wood', bev=.015); g.box((0, .14, .02), (.38, .28, .32), DARK, 'wood', bev=.012); g.box((0, H1 - .10, .02), (.42, .20, .32), DARK, 'wood', bev=.012); [g.box((s * .11, y, .135), (.018, .018, .012), IRON, 'metal') for s in (-1, 1) for y in (.2, H1 - .1)]
        else: column(g, 0, 0, .165, H1, MARBLE); g.box((0, H1 / 2, -.20), (.30, H1, .10), (150, 138, 120), 'plaster')
    for k in range(24):
        a = (k + .5) * np.pi / 12; g.at(a, R0 + .02, 24); W = 2 * (R0) * np.tan(np.pi / 24) + .02
        if k >= 12: [g.box((0, H1 + .10 + .205 * i, .0), (W, .20, .10 + .012 * (i % 2)), (112, 80, 54), 'wood', grain=0, j=.16) for i in range(5)]; g.box((0, H1 + 1.06, .06), (W, .09, .26), DARK, 'wood', grain=0)
        else:
            g.box((0, H1 + .11, .02), (W, .22, .28), MARBLE, 'stone'); g.box((0, H1 + .46, .0), (W, .48, .20), (184, 176, 160), 'stone'); [(g.box((x, H1 + .46, .115), (.22, .44, .05), MARBLE, 'stone'), [g.box((x + d, H1 + .46, .138), (.022, .40, .02), (150, 144, 132), 'stone') for d in (-.065, 0, .065)]) for x in (-1.02, 1.02)]; g.box((0, H1 + .76, .08), (W, .12, .42), MARBLE, 'stone'); g.box((0, H1 + .88, .13), (W, .12, .54), (214, 206, 190), 'stone'); g.box((0, H1 + 1.02, .06), (W, .16, .40), MARBLE, 'stone')
    # the roof: rafters and boards meet a coffered vault under one round window
    H2 = H1 + 1.10; rt, yt = 1.7, 6.7; prof = lambda u: (R0 + .1 - (R0 + .1 - rt) * u, H2 + (yt - H2) * np.sin(u * np.pi / 2) ** .9)
    for k in range(48):
        a0, a1 = k * np.pi / 24, (k + 1) * np.pi / 24; west = k >= 24
        for i in range(8):
            (r0, y0), (r1, y1) = prof(i / 8), prof((i + 1) / 8); q = [V(*P(r0, a0, y0)), V(*P(r1, a0, y1)), V(*P(r1, a1, y1)), V(*P(r0, a1, y0))]; n_ = nor(np.cross(q[1] - q[0], q[3] - q[0])); n_ = n_ if n_[1] < 0 else -n_
            if west: g.M = np.eye(4); g.add(q, [[0, 3, 2], [0, 2, 1]] if np.dot(np.cross(q[3] - q[0], q[2] - q[0]), n_) > 0 else [[0, 2, 3], [0, 1, 2]], [n_] * 4, [(a0 * r0, i * 1.1), (a0 * r1, i * 1.1 + 1.1), (a1 * r1, i * 1.1 + 1.1), (a1 * r0, i * 1.1)], g.lin((96, 70, 50), .14), 'wood', gloss=.08)
            else:
                g.M = np.eye(4); c = sum(q) / 4; s = [c + (p - c) * .66 - n_ * .16 for p in q]; cc = g.lin((186, 172, 150), .05); tri = lambda p: [[0, 1, 2], [0, 2, 3]] if np.dot(np.cross(p[1] - p[0], p[2] - p[0]), n_) > 0 else [[0, 2, 1], [0, 3, 2]]; g.add(s, tri(s), [n_] * 4, [(p @ (1, 0, 0), p @ (0, 0, 1)) for p in s], cc * .85, 'plaster')
                for j in range(4): e = [q[j], q[(j + 1) % 4], q[j] * .16 + (c + (q[j] - c) * .72) * .84, q[(j + 1) % 4] * .16 + (c + (q[(j + 1) % 4] - c) * .72) * .84]; f = [e[0], e[1], e[3], e[2]]; g.add(f, tri(f), [n_] * 4, [(p @ (1, 0, 0), p @ (0, 0, 1)) for p in f], cc, 'plaster'); w = [e[2], e[3], s[(j + 1) % 4], s[j]]; nw = nor(np.cross(w[1] - w[0], w[2] - w[0])); nw = nw if np.dot(nw, c - n_ * .1 - w[0]) > 0 else -nw; t_ = [[0, 1, 2], [0, 2, 3]] if np.dot(np.cross(w[1] - w[0], w[2] - w[0]), nw) > 0 else [[0, 2, 1], [0, 3, 2]]; g.add(w, t_, [nw] * 4, [(p[1], p[0]) for p in w], cc * .92, 'plaster')
    for k in range(13): a = np.pi + k * np.pi / 12; g.M = np.eye(4); q = [V(*P(prof(u)[0], a, prof(u)[1] - .10)) for u in np.linspace(0, 1, 7)]; [g.plank(q[i], q[i + 1], .13, .20, DARK, up=(0, 1, 0), bev=.012) for i in range(6)]
    A = np.linspace(0, 2 * np.pi, 49); g.tube([P(rt, a, yt - .02) for a in A], .11, (150, 116, 66), 'metal', sides=8, cap=False, gloss=.7); g.disc((0, yt + 1.2, 0), 2.6, (20, 28, 60), 'plain', up=-1, glow=.35, light=False); g.lathe([(rt, yt), (rt + .05, yt + 1.2)][::-1], (60, 50, 46), 'plaster', sides=40); [g.add(np.array([(x - s, yt + 1.15, z), (x, yt + 1.15, z + s), (x + s, yt + 1.15, z), (x, yt + 1.15, z - s)]), [[0, 1, 2], [0, 2, 3]], [(0, -1, 0)] * 4, [(0, 0)] * 4, (1, 1, .92), 'plain', glow=1., two=True, light=False) for x, z, s in [(np.sin(t) * r_, np.cos(t) * r_, .008 + .014 * R.random()) for t, r_ in zip(R.random(70) * 6.28, 2.2 * R.random(70) ** .5)]]; g.disc((.55, yt + 1.16, -.5), .26, (246, 238, 206), 'plain', up=-1, glow=1., light=False); [g.plank(P(rt, a, yt), P(rt, a + np.pi, yt), .05, .06, (120, 92, 54), 'metal') for a in (0, np.pi / 2)]
    # lights: strings of bulbs between the posts, oil lamps on the columns
    for k in range(12): a0, a1 = np.pi + k * np.pi / 12, np.pi + (k + 1) * np.pi / 12; q = [V(*P(R0 - .24, a0 + (a1 - a0) * u, H1 - .02 - .30 * np.sin(np.pi * u))) for u in np.linspace(0, 1, 9)]; g.tube(q, .007, (28, 26, 26), 'plain', sides=4, cap=False); v, f = ico(1); [g.add(v * V(.024, .034, .024) + q[i] - V(0, .045, 0), f, v, v[:, :2], (1., .74, .42), 'plain', glow=1., gloss=.6) for i in (1, 3, 5, 7)]; [g.lamp(tuple(q[i] - V(0, .06, 0)), (255, 210, 150), .46, .04, group=24, name='bulb') for i in (2, 6)]
    for k in range(1, 12): a = k * np.pi / 12; g.at(a, R0 + .02, 24); g.tube([(0, 2.05, .15), (0, 2.02, .30), (0, 2.10, .34)], .012, BRONZE, 'metal', sides=6, gloss=.7); g.lathe([(.01, 2.08), (.045, 2.10), (.060, 2.14), (.040, 2.15)], BRONZE, 'metal', c=(0, 0, .34), sides=12, gloss=.8); g.lamp((0, 2.26, .36), (255, 196, 124), .70, .05, name='oil')
    # the table in the middle, its hanging lamp, a tall mirror
    g.M = np.eye(4); W = (110, 70, 44); g.lathe([(0, 0), (.52, 0), (.52, .05), (.44, .10), (.16, .18), (.13, .30), (.17, .50), (.12, .66), (.30, .80), (.34, .84)][1:], W, 'wood', sides=36, gloss=.55); g.lathe([(.34, .84), (1.02, .855), (1.075, .87), (1.09, .89), (1.075, .91), (1.05, .915)], W, 'wood', sides=56, gloss=.6); tabletop(g, .915, 1.052, W); A = np.linspace(0, 2 * np.pi, 65); g.tube([P(1.092, a, .89) for a in A], .012, (196, 152, 78), 'metal', sides=6, cap=False, gloss=.95); g.box((0, .924, 0), (1.24, .02, 1.24), (84, 52, 34), 'wood', bev=.006, gloss=.6); [g.box((s * .63 * (1 - t), .936, s * .63 * t), (.03 + 1.29 * t, .030, .03 + 1.29 * (1 - t)), (190, 146, 74), 'metal', bev=.008, gloss=.95) for s in (-1, 1) for t in (0, 1)]
    g.tube([(0, yt, 0), (0, 2.42, 0)], .010, (120, 92, 54), 'metal', sides=5); g.lathe([(.40, 2.06), (.36, 2.17), (.20, 2.31), (.06, 2.39), (.03, 2.43)], (36, 86, 62), 'paint', sides=36, gloss=.9); g.lathe([(.03, 2.42), (.06, 2.38), (.20, 2.30), (.355, 2.165), (.395, 2.06)], (236, 226, 200), 'paint', sides=36, glow=.42); v, f = ico(2); g.add(v * .055 + V(0, 2.20, 0), f, v, v[:, :2], (1., .90, .70), 'plain', glow=1.); g.lamp((0, 2.16, 0), (255, 228, 192), 10.5, .10, aim=(0, 0, 0), cone=(-.02, .30), name='table')
    g.lamp((1.2, 7.2, -1.0), (150, 172, 226), 16., .6, aim=(-.3, 0, .3), cone=(.93, .975), name='moonlight'); g.lamp((0, 4.6, 0), (255, 220, 182), 6.5, .5, name='glow')
    ph = 2.06; g.at(ph, 3.7, 24); Y = (176, 130, 64); g.M = g.M @ np.array([[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1.]]); g.ref['mirror'] = [g.M[:3, 3].tolist(), float(ph)]
    for s in (-1, 1): g.plank((s * .60, .16, 0), (s * .60, 2.30, 0), .10, .07, Y, 'wood', gloss=.7, bev=.02); g.box((s * .60, .05, 0), (.13, .10, .62), Y, 'wood', gloss=.7, bev=.02); g.lathe([(.03, 2.30), (.05, 2.33), (.055, 2.37), (.03, 2.42), (.0, 2.45)][:-1] + [(.002, 2.45)], Y, 'metal', c=(s * .60, 0, 0), sides=12, gloss=.9)
    q = [(-.55 + 1.10 * u, 2.18 + .16 * np.sin(np.pi * u), 0) for u in np.linspace(0, 1, 11)]; g.tube(q, .045, Y, 'wood', sides=8, gloss=.8); g.plank((-.56, .22, 0), (.56, .22, 0), .09, .07, Y, 'wood', up=(0, 0, 1), gloss=.7); g.quad((.55, .22, -.03), (-.55, .22, -.03), (-.55, 2.22, -.03), (.55, 2.22, -.03), (70, 50, 36), 'wood')

def build(only=None):
    g = Geo()
    for k in range(24):
        if only is None or k in only: g.at(phi(k), RC, k); g.R = np.random.default_rng(100 + k); SETS[k](g)
    if only is None or 24 in only: hall(g)
    return g
