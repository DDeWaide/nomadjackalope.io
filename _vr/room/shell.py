"""The room. Origin on the floor under the chest, metres. x -2.75..2.75, z -2.55..2.35, ceiling at 2.72."""
import numpy as np, math
from geo import *
from chest import quad, nails, offset, XR, YR, ZR
from table import book, shroom
import carve as cv
from carve import Cv, bez, ss

X, ZF, ZB_, CE = 2.75, -2.55, 2.35, 2.72
WIN = (1.40, 1.02, 2.44, 2.14)       # the window in the far wall: x0 y0 x1 y1
WD = .40                             # how deep it sits in the wall
PINE = (0, .16, 0); FLAT = (0, 0, 3); BR = (1., .7, 2)
DCAND = (-.17, .20)                  # candles on the dresser
STOVE = (-1.96, -1.74, math.radians(33)); FIRE = (-.17, .43, .17, .80)      # on the stove's front face
LAMP = (0., 2.18, 1.02); SCONCE = (-2.575, 1.24, -.18); LANTERN = (2.52, 1.535, -.42)
rng = np.random.default_rng(1777)
PLATE = path([(0, .0105), (.030, .0105), (.066, .0100), (.078, .0120), (.092, .0170), (.128, .0255), (.131, .0275)])[::-1]      # half a plate, from the rim to the middle. The painting in mats.plate counts along it
WREATH = (2.530, .716, -.52)      # on the chest of drawers
def tone(a=.82, b=1.18): k = rng.uniform(a, b); return (k, k * rng.uniform(.96, 1.03), k * rng.uniform(.90, 1.04))

def wall(L, hole=None, d=1., rich=True):
    """panelling, seen from the front: x 0..L, y up, facing +z"""
    o = []; k = dict(mat='pine', rt=PINE, dens=d); H1 = .96
    def field(x0, x1, y0, y1):
        c = tone(); f = .030; g = .020; dp = -.020; Q = [((x0, y0, 0), (x1, y0, 0), (x1, y1, 0), (x0, y1, 0)), ((x0 + f * .4, y0 + f * .4, dp), (x1 - f * .4, y0 + f * .4, dp), (x1 - f * .4, y1 - f * .4, dp), (x0 + f * .4, y1 - f * .4, dp))]
        P = path([(0, 0), (.004, .004), (.010, .003), (.016, -.012), (.020, dp)]); e = sweep(P * [-1, 1], rectpath(x1 - x0, y1 - y0), True, col=c, **k); move(e, (x0 + x1) / 2, (y0 + y1) / 2); r = [e]; w, h = x1 - x0 - .040, y1 - y0 - .040; b = sweep(np.array([(0., dp), (-.045, -.004)]), rectpath(w, h), True, col=c, **k); move(b, (x0 + x1) / 2, (y0 + y1) / 2); f_ = quad((x0 + .065, y0 + .065, -.004), (w - .09, 0, 0), (0, h - .09, 0), col=c, gv=h > w, **k); return e + b + f_
    n = max(1, round(L / .62)); st = .085; pw = (L - st) / n
    for a, b, w, h in ((0, .0, L, .16), (0, H1 - .10, L, .10)): o += quad((a, b, 0), (w, 0, 0), (0, h, 0), col=tone(.9, 1.05), **k)
    for i in range(n + 1): o += quad((i * pw, .16, 0), (st, 0, 0), (0, H1 - .26, 0), gv=True, col=tone(.9, 1.08), **k)
    for i in range(n): o += field(i * pw + st, (i + 1) * pw, .16, H1 - .10)
    base = extrude(np.array([(0, 0), (.022, 0), (.022, .105), (.014, .125), (.0, .135)])[::1], L, 0, closed=False, sharp=50, **k); axes(base, XR, ZR, YR) if False else None
    def run(prof, y, **kk): # a straight moulding along the wall: prof (out, up), walked upward
        g = [q for q in _run(np.array(prof, float), L, {**k, **kk})]; return move(g, y=y)
    o += run([(.022, 0), (.022, .105), (.012, .122), (.0, .128)], 0, col=(.8, .8, .8)); o += run([(.0, 0), (.012, .006), (.016, .018), (.034, .026), (.036, .040), (.030, .046), (.0, .050)], H1 - .012, col=(.95, .95, .95))
    # above: wide boards with a strip over every joint
    y0, y1 = H1 + .03, 2.36; m = round(L / .27); bw = L / m; B = [(i * bw, (i + 1) * bw) for i in range(m)]
    for a, b in B:
        c = tone(); seg = [(y0, y1)]
        if hole and b > hole[0] and a < hole[2]:
            seg = [(y0, hole[1]), (hole[3], y1)]
            if a < hole[0]: o += quad((a, hole[1], 0), (hole[0] - a, 0, 0), (0, hole[3] - hole[1], 0), gv=True, col=c, **k)
            if b > hole[2]: o += quad((hole[2], hole[1], 0), (b - hole[2], 0, 0), (0, hole[3] - hole[1], 0), gv=True, col=c, **k)
        for p, q in seg:
            if q - p > .01: o += quad((a, p, 0), (b - a, 0, 0), (0, q - p, 0), gv=True, col=c, **k)
    for i in range(m + 1):
        x = i * bw; seg = [(y0, y1)]
        if hole and hole[0] - .02 < x < hole[2] + .02: seg = [(y0, hole[1]), (hole[3], y1)]
        for p, q in seg:
            if q - p < .05: continue
            s = _run(np.array([(-.019, .0), (-.015, .011), (0, .014), (.015, .011), (.019, .0)])[::-1] * [1, 1], q - p, {**k, 'col': tone(.85, 1.0), 'dens': d * .7}); axes(s, YR, ZR, XR) if False else None
            for g in s: P = g.P.copy(); N = g.N.copy(); g.P = np.stack([x + P[:, 2], p + P[:, 0], P[:, 1]], 1) if False else np.stack([x + g.raw[:, 0], p + P[:, 0], g.raw[:, 1]], 1); g.N = np.stack([g.rawn[:, 0], 0 * N[:, 0], g.rawn[:, 1]], 1)
            o += fixwind(s)
    o += quad((0, y1, .004), (L, 0, 0), (0, .20, 0), col=(.85, .85, .85), **k); o += run([(.004, 0), (.014, .004), (.016, .020), (.004, .026)], y1 - .012, col=(.9, .9, .9)); o += run([(.004, 0), (.018, .008), (.024, .030), (.060, .080), (.100, .118), (.105, .150), (.100, .172)], CE - .172, col=(.8, .8, .8), dens=d * .8)
    return o
def _run(prof, L, k):
    """push an open outline (out, up) along x; the outside is on the right of the walk"""
    out = []
    for P2, N2, S in runs(prof, False, 50):
        P = np.array([[(x, b, a) for a, b in P2] for x in (0, L)]); N = np.array([[(0, b, a) for a, b in N2]] * 2); g = grid(P, N, np.array([0., L]), S, **k); g.raw = np.concatenate([P2, P2]); g.rawn = np.concatenate([N2, N2]); out.append(g)
    return fixwind(wood(out, 'x'))
def walls():
    o = []; W = 2 * X; D = ZB_ - ZF
    a = wall(W, (WIN[0] + X, WIN[1], WIN[2] + X, WIN[3]), 1.15); move(a, -X, 0, ZF); o += put(a, tag='far')
    a = wall(D, None, 1.0); axes(a, (0, 0, -1), YR, XR); move(a, -X, 0, ZB_); o += a
    a = wall(D, None, 1.0); axes(a, (0, 0, 1), YR, (-1, 0, 0)); move(a, X, 0, ZF); o += a
    a = wall(W, None, .78); axes(a, (-1, 0, 0), YR, (0, 0, -1)); move(a, X, 0, ZB_); o += a
    return o
def floor_ceiling():
    o = quad((-X, 0, ZB_), (2 * X, 0, 0), (0, 0, ZF - ZB_), 5, 5, mat='floor', rt=(0, .22, 0), dens=.85); o += quad((-X, CE, ZF), (2 * X, 0, 0), (0, 0, ZB_ - ZF), 2, 2, mat='ceil', rt=PINE, dens=.50)
    for z in (-1.42, -.20, 1.02, 2.20):
        b = .022; w, h = .17, .19; pr = np.array([(-w / 2, 0), (-w / 2, -h + b), (-w / 2 + b, -h), (w / 2 - b, -h), (w / 2, -h + b), (w / 2, 0)]); q = []
        for P2, N2, S in runs(pr[::-1], False, 50): q.append(grid(np.array([[(x, CE + v, z + u) for u, v in P2] for x in (-X, X)]), np.array([[(0, nv, nu) for nu, nv in N2]] * 2), np.array([0, 2 * X]), S, mat='pine', rt=PINE, dens=.6, col=(.62, .60, .58)))
        for g in q:
            if (g.N.mean(0)[1]) > .3: g.N = -g.N
        ctr = np.array([0, CE - .06, z])
        for g in q:
            d = g.P - ctr; d[:, 0] = 0
            if (d * g.N).sum() < 0: g.N = -g.N
        o += fixwind(wood(q, 'x'))
    # a carved rose on the middle beam
    c = Cv(.15, .15, 900); cv.medal(c, (.075, .075), .070, 1.1); c.hole = np.hypot(*(np.meshgrid(np.arange(c.nx) / 900 - .075, np.arange(c.ny) / 900 - .075))) > .0705; m = relief(c.H, 900, 90, hole=c.hole, step=.002, edge=.05, cut=[(.075, .075, 26, 0)], mat='pinecarve', rt=PINE, dens=1.8); axes(m, XR, (0, 0, 1), (0, -1, 0)); move(m, .52, CE - .19, -.20 - .075); o += m; m = clone(m); move(m, -1.04 - .15, 0, 0); o += m
    return o

def window():
    x0, y0, x1, y1 = WIN; w, h = x1 - x0, y1 - y0; cx, cy = (x0 + x1) / 2, (y0 + y1) / 2; o = []; ix, iy = .11, .07      # the reveal narrows outward
    a0, b0, a1, b1 = x0 + ix, y0 + .03, x1 - ix, y1 - iy; z0, z1 = ZF, ZF - WD; A = [(x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0)]; B = [(a0, b0, z1), (a1, b0, z1), (a1, b1, z1), (a0, b1, z1)]
    for i in range(4):
        j = (i + 1) % 4; P = np.array([[np.array(A[i]) + (np.array(B[i]) - A[i]) * t for t in (0, .5, 1)], [np.array(A[j]) + (np.array(B[j]) - A[j]) * t for t in (0, .5, 1)]]); n = nrm(np.cross(P[1, 0] - P[0, 0], P[0, 2] - P[0, 0])); c = np.array([cx, cy, (z0 + z1) / 2]); n = n if n @ (c - P[0, 0]) > 0 else -n; L = np.linalg.norm(P[1, 0] - P[0, 0]); o += fixwind([grid(P, np.broadcast_to(n, P.shape), np.array([0, L]), np.array([0, WD / 2, WD]), mat='plaster', rt=FLAT, dens=1.0)])
    # sill board, carved frame round the opening, a small shelf above it
    o += move(box(w + .16, .032, .20, .006, 'x', mat='pine', rt=(0, .3, 0), dens=1.7, col=(1.1, 1.1, 1.1)), cx, y0 - .010, ZF + .02); P = path([(.0, .0), (.0, .018)], arc(.012, .018, .012, 180, 90, 2), [(.030, .022)], arc(.050, .020, .016, 180, 0, 5), [(.076, .016), (.082, .0)]); f = sweep(P[::-1] * [1, 1], rectpath(w, h), True, mat='pine', rt=(0, .3, 0), dens=1.5, col=(1.05, 1.0, .95)); move(f, cx, cy, ZF); o += fixn(f, None); hd = box(w + .26, .030, .10, .006, 'x', mat='pine', rt=(0, .3, 0), dens=1.5); move(hd, cx, y1 + .105, ZF + .045); o += hd
    # the casement: two wings of six panes
    zc = z1 + .035; k = dict(mat='pine', rt=(0, .25, 0), col=(.75, .74, .72), dens=1.5); fw, fh = a1 - a0, b1 - b0
    for x in (a0 + .022, cx - .022, cx + .022, a1 - .022): o += move(box(.044, fh, .040, .005, 'y', **k), x, (b0 + b1) / 2, zc)
    for y in (b0 + .024, b1 - .022):
        for s in (-1, 1): o += move(box(fw / 2 - .088, .046, .038, .005, 'x', **k), cx + s * fw / 4, y, zc)
    for s in (-1, 1):
        for i in (1, 2): o += move(box(fw / 2 - .088, .016, .024, .004, 'x', **k), cx + s * fw / 4, b0 + .047 + i * (fh - .092) / 3, zc)
        o += move(box(.016, fh - .092, .024, .004, 'y', **k), cx + s * fw / 4, (b0 + b1) / 2, zc)
    # snow that lies on the bars outside
    for s in (-1, 1):
        for i in range(3):
            for t in (-1, 1): q = b0 + .047 + i * (fh - .092) / 3; ww = fw / 4 - .052; x = cx + s * fw / 4 + t * (ww / 2 + .010); u = np.linspace(-1, 1, 6); hh = (.016 + .012 * (i == 0)) * (.5 + .5 * np.abs(u) ** 1.7) * rng.uniform(.7, 1.3); P = np.stack([np.stack([x + u * ww / 2, np.full(6, q), np.full(6, zc - .010)], 1), np.stack([x + u * ww / 2, q + hh, np.full(6, zc - .016)], 1), np.stack([x + u * ww / 2, q + hh * .9, np.full(6, zc - .040)], 1)], 1); N = np.broadcast_to(np.array([(0, .2, 1), (0, .8, .6), (0, 1, 0)]), (6, 3, 3)); o += fixwind([grid(P, nrm(N), (u + 1) * ww / 2, np.array([0, .03, .06]), mat='snow', rt=FLAT, dens=1.2)])
    # linen curtains, tied back
    for s in (-1, 1):
        def f(u, v): # u across, v down
            t = v; pinch = 1 - .62 * np.exp(-((t - .62) / .20) ** 2); wd = .30 * pinch; xx = cx + s * (w / 2 + .085 - wd * (u) - .0) ; fold = .020 * np.sin(u * 2 * np.pi * 4.5 + .4 * np.sin(t * 5)) * (.6 + .4 * pinch); return xx, y1 + .085 - t * (h + .062), ZF + .066 + fold + .010 * np.sin(t * 3)
        c = surf(f, 26, 6, .52, h + .062, mat='linen', rt=FLAT, dens=1.1, gv=True)
        for p in c:
            if p.N[:, 2].mean() < 0: p.N = -p.N
        o += fixwind(c)
    def v(u, t): return cx - w / 2 - .11 + u * (w + .22), y1 + .090 - t * (.17 + .030 * np.abs(np.sin(u * np.pi * 7))), ZF + .075 + .014 * np.sin(u * 2 * np.pi * 15) * (.4 + .6 * t)
    c = surf(v, 46, 2, w + .5, .20, mat='linen', rt=FLAT, dens=1.0)
    for p in c:
        if p.N[:, 2].mean() < 0: p.N = -p.N
    o += fixwind(c); o += tube([(cx - w / 2 - .15, y1 + .088, ZF + .070), (cx + w / 2 + .15, y1 + .088, ZF + .070)], .008, 6, mat='brass', rt=BR, dens=.8)
    # on the sill: a jar of dried mushrooms and a small carved reindeer
    o += move(jar(.052, .135, 'shroom'), x1 - .22, y0 + .006, ZF - .14); o += move(deer(.16), x0 + .30, y0 + .006, ZF - .10)
    return o
def fixn(ps, c):
    for p in ps:
        if p.N[:, 2].mean() < 0: p.N = -p.N
    return fixwind(ps)

def jar(r, h, what='shroom', seg=8):
    """a glass jar shown as what is in it, with a cork lid tied down"""
    col = {'shroom': (.36, .060, .022), 'herb': (.10, .115, .045), 'honey': (.42, .16, .02), 'berry': (.20, .015, .02), 'bone': (.45, .36, .24)}[what]; g = lathe(path([(r * .90, 0), (r, h * .06), (r, h * .74), (r * .92, h * .84), (r * .70, h * .90), (r * .70, h * .96)]), seg, sharp=60, mat='jar', rt=(0, 1., 3), col=col, dens=2.0); l = lathe(path([(r * .86, h * .90), (r * .82, h * 1.0), (r * .70, h * 1.035), (0, h * 1.04)]), seg, sharp=60, mat='cloth', rt=FLAT, col=(.30, .23, .14), dens=1.4); return g + l
def deer(s, col=(.16, .085, .04)):
    """a small carved reindeer, side on"""
    k = dict(mat='pinecarve', rt=(0, .3, 0), dens=2.0); o = tube(np.array([(-.40, .52, 0), (-.30, .56, 0), (0, .53, 0), (.24, .57, 0), (.34, .60, 0)]) * s, np.array([.05, .105, .10, .115, .06]) * s, 7, flat=(.8, 1.1), **k); o += tube(np.array([(.27, .60, 0), (.38, .74, 0), (.44, .86, 0)]) * s, np.array([.085, .062, .055]) * s, 6, **k); o += tube(np.array([(.40, .87, 0), (.52, .84, 0), (.63, .78, 0)]) * s, np.array([.058, .055, .034]) * s, 6, **k)
    for x, z in ((-.30, .06), (-.27, -.06), (.24, .06), (.27, -.06)): o += tube(np.array([(x, .50, z), (x + .02, .25, z), (x, .02, z)]) * s, np.array([.042, .026, .024]) * s, 5, **k)
    for z in (-1, 1):
        o += tube(np.array([(.40, .90, .03 * z), (.33, 1.02, .10 * z), (.38, 1.16, .16 * z), (.46, 1.24, .15 * z)]) * s, np.array([.020, .017, .013, .006]) * s, 5, mat='horn', rt=(0, .3, 3), dens=1.4)
        for a, b in (((.34, 1.02, .095), (.46, 1.06, .12)), ((.36, 1.12, .14), (.29, 1.22, .15))): o += tube(np.array([(a[0], a[1], a[2] * z), (b[0], b[1], b[2] * z)]) * s, np.array([.013, .005]) * s, 4, mat='horn', rt=(0, .3, 3), dens=1.2, cap=False)
    o += move(box(.95 * s, .05 * s, .34 * s, .008 * s, 'x', **k), -.02 * s, .0, 0); return move(o, y=.025 * s)

def tile(s, r=2):
    """a dished stove tile: flat rim, round hollow"""
    u = np.linspace(-1, 1, 2 * (r // 2) + 3); U, V = np.meshgrid(u, u, indexing='ij'); d = np.clip(np.hypot(U, V) / .84, 0, 1); z = -.030 * np.cos(d * np.pi / 2) ** .8 * (d < 1); e = 1e-3
    def zf(a, b): d = np.clip(np.hypot(a, b) / .84, 0, 1); return -.030 * np.maximum(np.cos(d * np.pi / 2), 0) ** .8
    nx = -(zf(U + e, V) - zf(U - e, V)) / (2 * e * s / 2); ny = -(zf(U, V + e) - zf(U, V - e)) / (2 * e * s / 2); P = np.stack([U * (s / 2), V * (s / 2), z], -1); return [grid(P, nrm(np.stack([nx, ny, np.ones_like(nx)], -1)), (u + 1) * s / 2, (u + 1) * s / 2, mat='tile', rt=(0, 1., 3), dens=1.35)]
def stove():
    o = []; k = dict(mat='glaze', rt=(0, 1., 3))
    def block(w, d, y0, y1, nx, ny, nz, skip=()):
        q = []; sx = w / nx; sy = (y1 - y0) / ny; sz = d / nz
        def add(t, a, b): 
            for p in t: p.P[:, 0] *= a / .2; p.P[:, 1] *= b / .2
            return t
        for i in range(nx):
            for j in range(ny):
                if (i, j) in skip: continue
                q += move(add(tile(.2), sx, sy), -w / 2 + (i + .5) * sx, y0 + (j + .5) * sy, d / 2)
        for i in range(nz):
            for j in range(ny): t = add(tile(.2), sz, sy); axes(t, (0, 0, -1), YR, XR); move(t, w / 2, y0 + (j + .5) * sy, d / 2 - (i + .5) * sz); q += t
        q += quad((-w / 2, y0, -d / 2), (0, 0, d), (0, y1 - y0, 0), dens=.35, **k); q += quad((w / 2, y0, -d / 2), (-w, 0, 0), (0, y1 - y0, 0), dens=.2, **k); return q
    def cornice(w, d, y, P, **kk): c = sweep(np.array(P, float), rectpath(w, d), True, sharp=48, dens=.9, **{**k, **kk}); axes(c, XR, (0, 0, -1), YR); return move(c, y=y)
    w, d = 1.04, 1.00; fx0, fy0, fx1, fy1 = FIRE; ny = 5; y0, y1 = .20, 1.12; nx = 5; sx, sy = w / nx, (y1 - y0) / ny; skip = [(i, j) for i in (1, 2, 3) for j in (1, 2, 3)]
    o += cornice(w, d, 0, path([(.030, 0), (.030, .13)], arc(.012, .150, .020, -20, 90, 3), [(0, .20)]), mat='plaster', rt=FLAT); o += block(w, d, y0, y1, nx, ny, 5, skip)
    # the fire place: an iron front with an arched mouth, a black chamber behind it
    a0, a1 = -w / 2 + sx, -w / 2 + 4 * sx; b0, b1 = y0 + sy, y0 + 4 * sy; zf = d / 2; c = Cv(a1 - a0, b1 - b0, 700); ww, hh = a1 - a0, b1 - b0; Xg, Yg = np.meshgrid(np.arange(c.nx) / 700, np.arange(c.ny) / 700); mx = ww / 2; rr = (fx1 - fx0) / 2; ay = fy1 - rr - b0; inside = ((np.abs(Xg - mx) < rr) & (Yg > fy0 - b0) & (Yg < ay)) | (np.hypot(Xg - mx, Yg - ay) < rr) & (Yg >= ay); sd = np.where(Yg < ay, np.abs(Xg - mx) - rr, np.hypot(Xg - mx, Yg - ay) - rr); sd = np.where(Yg < fy0 - b0, np.maximum(sd, fy0 - b0 - Yg), sd); c.H = .010 + .010 * np.exp(-((sd - .016) / .010) ** 2) + .004 * np.exp(-((sd - .042) / .005) ** 2); e = np.minimum(np.minimum(Xg, ww - Xg), np.minimum(Yg, hh - Yg)); c.H += .008 * ss(.022, .010, e); cv.sprig(c, (.055, .06), math.pi / 2, .30, .0045, 9, .008, -.2); cv.sprig(c, (ww - .055, .06), math.pi / 2, .30, .0045, 9, .008, .2); c.star((mx, hh - .055), .040, 8, .42, .016, base=.006); c.hole = inside; fr = relief(c.H, 700, 270, hole=inside, step=.003, edge=.06, cut=[(mx, ay - .05, 34, 1)], full=True, rim=.004, mat='iron', rt=(.6, .45, 2), dens=1.6); move(fr, a0, b0, zf - .008); o += fr
    dp = .36; pts = [(-rr, fy0), (rr, fy0), (rr, fy1 - rr)] + [(rr * math.cos(t), fy1 - rr + rr * math.sin(t)) for t in np.radians(np.linspace(20, 160, 7))] + [(-rr, fy1 - rr)]; n = len(pts); P = np.array([[(x, y, zf + .002 - dp * t) for t in (0, .4, 1)] for x, y in pts + pts[:1]]); cc = np.array([0, (fy0 + fy1) / 2]); N = np.array([[(*(nrm(cc - np.array(p))), 0)] * 3 for p in pts + pts[:1]]); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(np.array(pts + pts[:1]), axis=0), axis=1))]; o += fixwind([grid(P, N, L, np.array([0, .4 * dp, dp]), mat='soot', rt=FLAT, dens=.9)]); b = polygon(np.array(pts), 0, 1, mat='soot', rt=FLAT, dens=.8); move(b, z=zf - dp); o += b
    # logs in the fire
    for (p, q, r) in (((-.13, fy0 + .055, zf - .13), (.12, fy0 + .070, zf - .19), .030), ((-.10, fy0 + .060, zf - .25), (.14, fy0 + .050, zf - .12), .027), ((-.09, fy0 + .110, zf - .19), (.10, fy0 + .118, zf - .16), .026)): t = np.linspace(0, 1, 5)[:, None]; o += tube(np.array(p) * (1 - t) + np.array(q) * t, r * np.array([.92, 1.02, .97, 1.03, .9]), 7, mat='char', rt=FLAT, dens=1.6)
    o += move(box(.40, .012, .085, .003, 'x', mat='iron', rt=(.6, .4, 2), dens=1.4), 0, fy0 - .010, zf + .030)
    # cornices, the upper tower and its crown
    o += cornice(w, d, y1, path([(0, 0), (.012, .004)], arc(.020, .026, .022, -90, 60, 4), [(.030, .050), (.022, .062), (.0, .070), (-.10, .070)])); w2, d2 = .80, .78; o += block(w2, d2, 1.19, 2.09, 4, 5, 4); o += cornice(w2, d2, 1.19 - .002, path([(.028, 0)], arc(.012, .010, .016, -20, 90, 3), [(0, .034)])); o += cornice(w2, d2, 2.09, path([(0, 0), (.010, .005)], arc(.018, .032, .026, -90, 40, 4), [(.050, .062), (.054, .084), (.040, .094), (-.02, .100)])); o += cornice(w2 - .10, d2 - .10, 2.19, path([(.02, 0), (.005, .035), (-.06, .080), (-.16, .110), (-.30, .122)])); c = lathe(path([(.05, 0), (.028, .02), (.034, .045), (.055, .075), (.050, .110), (.024, .135), (0, .145)]), 10, sharp=70, dens=1.2, **k); move(c, 0, 2.31, 0); o += c
    # a warming bench along the front, with logs under it
    o += move(box(1.36, .045, .34, .008, 'x', mat='pine', rt=(0, .35, 0), dens=1.5, col=(1.05, 1.05, 1.05)), .04, .40, zf + .235) if False else []
    a, x, z = STOVE[2], STOVE[0], STOVE[1]; rot(o, 'y', a); move(o, x, 0, z)
    # a wood basket in front, to its right
    bk = lathe(path([(0, .012), (.135, .012), (.150, .02), (.185, .24), (.195, .25), (.200, .235), (.165, .0)][::-1]), 16, sharp=80, mat='wicker', rt=FLAT, dens=1.4); bl = []
    for i, (x_, z_, y_, a_) in enumerate(((-.07, -.05, .17, .1), (.05, -.06, .18, .5), (-.02, .06, .19, -.3), (.075, .05, .16, .9), (.0, -.0, .25, .25))): t = np.linspace(-.17, .17, 3); bl += tube(np.stack([x_ + t * math.cos(a_), y_ + t * .10, z_ + t * math.sin(a_)], 1), .036, 7, mat='bark', rt=FLAT, dens=1.4)
    b = bk + bl; move(b, -1.42, 0, -.86); o += b
    # poker and shovel
    return o

def mask():
    """a carved mask with real horns: a height picture for the face, tubes for the horns"""
    w, h, px = .30, .40, 1400; c = Cv(w, h, px); X_, Y_ = np.meshgrid(np.arange(c.nx) / px - w / 2, np.arange(c.ny) / px - h * .52); r = (X_ / (.118 - .030 * ss(.0, -.19, Y_) + .008 * ss(0, .1, Y_))) ** 2 + (Y_ / .185) ** 2; H = .070 * np.sqrt(np.clip(1 - r, 0, 1)); H0 = H.copy(); g = lambda x, y, sx, sy, a=0.: np.exp(-(((X_ - x) * math.cos(a) + (Y_ - y) * math.sin(a)) / sx) ** 2 - ((-(X_ - x) * math.sin(a) + (Y_ - y) * math.cos(a)) / sy) ** 2)
    for s in (-1, 1): H += .030 * g(s * .046, .058, .040, .0125, s * .42) - .034 * g(s * .043, .024, .024, .016, s * .25) + .021 * g(s * .062, -.030, .026, .022, s * .5) - .012 * g(s * .080, -.075, .012, .040, s * -.3) + .012 * g(s * .050, -.066, .0085, .040, s * .55); H += .014 * g(s * .020, -.026, .0125, .0105)
    H += .036 * g(0, .012, .0125, .042) + .030 * g(0, -.020, .0165, .018); H -= .042 * g(0, -.093, .046, .024) ; H += .017 * np.exp(-((np.hypot(X_ / .056, (Y_ + .093) / .033) - 1) / .20) ** 2); H += .018 * g(0, -.152, .030, .022)
    for i, y in enumerate((.088, .103, .118)): H += .0045 * np.exp(-((Y_ - y - .10 * np.abs(X_) + .006 * np.cos(X_ * 70)) / .0036) ** 2) * ss(.085, .05, np.abs(X_))
    a = np.arctan2(Y_ - .02, X_); H += .0030 * np.sin(a * 46 + r * 9) * ss(.55, .95, r); c.H = np.where(r < 1, np.maximum(H, .0), 0) * ss(1.0, .93, r); c.hole = r > .985; c.hand(.0006, 9, .010); f = relief(c.H, px, 560, hole=c.hole, step=.0016, edge=.03, cut=[(w / 2, h * .52, 44, 0)], rim=.003, mat='maskwood', rt=(0, .35, 0), dens=2.6, floor=0); move(f, -w / 2, -h * .52, 0); o = f
    for s in (-1, 1):
        o += move(ball(.0150, 8, 5, mat='enamel', rt=(0, .9, 3), col=(.62, .44, .14), dens=2.), s * .043, .022, .038); o += move(ball(.0062, 6, 3, mat='enamel', rt=(0, .9, 3), col=(.02, .01, .01), dens=1.5), s * .042, .021, .0505)
        t = np.linspace(0, 1, 15); A = np.stack([s * (.050 + .085 * np.sin(t * 2.3) + .020 * t), .125 + .275 * t ** .85, .020 - .115 * np.sin(t * 2.2) + .10 * t ** 2], 1); rad = .0245 * (1 - t) ** .75 + .0030; rad = rad * (1 + .055 * np.cos(t * 2 * np.pi * 7)); o += tube(A, rad, 9, mat='horn', rt=(0, .55, 3), dens=2.4)
        ear = lambda u, v, s=s: (s * (.100 + .085 * u), .058 + .020 * np.sin(u * 2.4) + (v - .5) * .060 * np.sin(np.pi * np.clip(u * .92 + .06, 0, 1)) ** .7, .012 + .016 * np.cos((v - .5) * np.pi) * (1 - u) - .02 * u); e = surf(ear, 5, 3, .09, .06, mat='maskwood', rt=(0, .3, 0), dens=2.)
        for p in e:
            if p.N[:, 2].mean() < 0: p.N = -p.N
        o += fixwind(e)
    for i, x in enumerate(np.linspace(-.036, .036, 7)): L = .016 + .010 * (i in (1, 5)); o += tube(np.array([(x, -.0755 - .0008 * abs(i - 3) * 0, .033), (x, -.0755 - L * .6, .036), (x * .98, -.0755 - L, .036)]), np.array([.0054, .0046, .0010]), 5, mat='bone', rt=(0, .6, 3), dens=1.6, cap=False)
    for i, x in enumerate(np.linspace(-.030, .030, 6)): L = .012 + .010 * (i in (0, 5)); o += tube(np.array([(x, -.112, .030), (x, -.112 + L * .6, .033), (x, -.112 + L, .033)]), np.array([.0050, .0042, .0010]), 5, mat='bone', rt=(0, .6, 3), dens=1.6, cap=False)
    def tg(u, v): return (u - .5) * .040 * (1 - .35 * v ** 3) , -.098 - .118 * v, .040 + .028 * np.sin(v * 2.2) - .006 * np.cos((u - .5) * np.pi * 2) * -1 - .012 * v
    t = surf(tg, 4, 7, .045, .13, mat='enamel', rt=(0, .7, 3), col=(.30, .018, .012), dens=2.)
    for p in t:
        if p.N[:, 2].mean() < 0: p.N = -p.N
    o += fixwind(t)
    # shaggy fur round the face
    for i in range(40):
        a = math.radians(-62 + 304 * i / 39) if False else math.radians(200 + 140 * (i % 23) / 22 + rng.uniform(-3, 3)) if i < 23 else math.radians(rng.uniform(-35, 215)); R = np.array([.108 * math.cos(a), .172 * math.sin(a) + .0]); L = rng.uniform(.05, .10) if math.sin(a) < 0 else rng.uniform(.03, .05); d = np.array([math.cos(a) * .55, math.sin(a) - .35]); d /= np.linalg.norm(d); p = np.array([(R[0], R[1], .010), (*(R + d * L * .55), .018 + rng.uniform(-.005, .008)), (R[0] + d[0] * L * .9, R[1] + d[1] * L * .8 - .02, .006)]); o += tube(p, np.array([.013, .010, .0012]), 4, mat='fur', rt=FLAT, dens=1.4, cap=False)
    return o
def birch(n=15):
    """a bundle of birch switches, tied with red"""
    o = []
    for i in range(n):
        a = rng.uniform(0, 6.28); q = rng.uniform(.2, 1); L = rng.uniform(.62, .80); s = np.linspace(0, 1, 5); sx = math.cos(a) * q; sz = math.sin(a) * q; p = np.stack([sx * (.010 + .085 * s ** 1.6) + .02 * np.sin(s * 3 + i) * s, -L * s, .016 + sz * (.008 + .030 * s) + .012], 1); o += tube(p, np.linspace(.0042, .0012, 5), 4, mat='bark', rt=FLAT, dens=1.3, cap=False, col=(.5, .32, .25))
        for j in (2, 3): d = rng.uniform(-.05, .05); o += tube(np.array([p[j], p[j] + (d, -.07, rng.uniform(-.01, .02)), p[j] + (d * 1.8, -.16, .0)]), np.array([.0018, .0014, .0006]), 3, mat='bark', rt=FLAT, dens=1., cap=False, col=(.5, .32, .25))
    o += lathe(path([(.014, -.135), (.0185, -.128), (.0185, -.092), (.014, -.085)]), 8, sharp=80, mat='cloth', rt=FLAT, col=(.30, .015, .012), dens=1.6) ; move(o[-3:], z=.028)
    for s in (-1, 1): t = np.linspace(0, 1, 6); P = np.stack([s * (.006 + .045 * np.sin(t * 2.6)), -.108 - .16 * t, .045 + .010 * np.sin(t * 6)], 1); w = np.array([.011, 0, .004]); g = grid(np.stack([P - w, P + w], 1), np.tile([0, 0, 1.], (6, 2, 1)), t * .18, np.array([0, .022]), mat='cloth', rt=FLAT, col=(.30, .015, .012), dens=1.6); o += fixwind([g])
    return o
def cowbell(s=1.):
    b = lathe(path([(.050, 0), (.053, .003), (.052, .012), (.045, .016), (.041, .050), (.038, .082), (.030, .098), (.012, .104), (0, .105)]), 14, sharp=60, mat='brass', rt=BR, dens=2.2); b += move(ball(.010, 6, 4, mat='iron', rt=(.5, .4, 2), dens=1.), y=-.006); t = np.linspace(0, np.pi, 9); a, r = np.stack([.105 * np.cos(t) * .62, .100 + .15 * np.sin(t) ** .8, 0 * t], 1), .024; w = np.array([0, 0, r]); n = nrm(np.stack([np.cos(t), np.sin(t), 0 * t], 1)); P = np.stack([a - w, a + w], 1); st = [grid(P, np.stack([n, n], 1), t * .13, np.array([0, .048]), mat='hide', rt=(0, .3, 3), col=(.16, .045, .018), dens=1.8), grid(P - n[:, None] * .004, np.stack([-n, -n], 1), t * .13, np.array([0, .048]), mat='hide', rt=(0, .2, 3), col=(.08, .03, .014), dens=.6)]; st += [grid(np.stack([P[:, e], (P - n[:, None] * .004)[:, e]], 1), np.tile([0, 0, 1. if e else -1.], (9, 2, 1)), t * .13, np.array([0, .004]), mat='hide', rt=(0, .2, 3), col=(.12, .035, .015), dens=1.) for e in (0, 1)]; b += fixwind(st); return scale(b, s) if s != 1 else b
def bellstrap(L=.95, n=11):
    """a reindeer's strap of round bells, hanging in a swag between two pegs"""
    t = np.linspace(0, 1, 17); x = (t - .5) * L * .72; y = -.30 * (1 - (2 * t - 1) ** 2); C = np.stack([x, y, 0 * t + .012], 1); d = nrm(np.gradient(C, axis=0)); up = np.stack([-d[:, 1], d[:, 0], 0 * t], 1); P = np.stack([C - up * .021, C + up * .021], 1); o = fixwind([grid(P, np.tile([0, 0, 1.], (17, 2, 1)), t * L, np.array([0, .042]), mat='hide', rt=(0, .35, 3), col=(.20, .022, .014), dens=1.8)])
    for i in range(n): u = (i + .5) / n; p = [np.interp(u, t, C[:, j]) for j in range(3)]; b = ball(.0190, 7, 5, mat='brass', rt=BR, dens=1.8); move(b, p[0], p[1], p[2] + .012); o += shared(b, 'jingle')
    return o
def shelf(L, d=.20, **k): return box(d, .026, L, .004, 'z', mat='pine', rt=(0, .3, 0), dens=1.3, col=tone(.95, 1.15), **k)
def curios():
    """right wall: three boards of things that have been collected"""
    o = []; x = X - .115; z0, z1 = -1.42, .26; zc = (z0 + z1) / 2; L = z1 - z0; Y_ = (1.22, 1.52, 1.86)
    for y in Y_: o += move(shelf(L), x + .005, y, zc)
    for z in (z0 + .04, zc, z1 - .04):
        for y in Y_: b = np.array([(0, 0), (.0, -.13), (-.02, -.13), (-.05, -.07), (-.15, -.022), (-.15, 0)]); q = polygon(b, 0, 1, mat='pine', rt=PINE, dens=1.) + polygon(b, -.022, -1, mat='pine', rt=PINE, dens=.8); e = np.concatenate([b, b[:1]]); P = np.array([[(a, c, 0), (a, c, -.022)] for a, c in e]); N = np.array([[(*nrm((e[min(i + 1, 6)][1] - e[max(i - 1, 0)][1], -(e[min(i + 1, 6)][0] - e[max(i - 1, 0)][0]))), 0)] * 2 for i in range(7)]); g = fixwind([grid(P, -N, np.r_[0, np.cumsum(np.linalg.norm(np.diff(e, axis=0), axis=1))], np.array([0, .022]), mat='pine', rt=PINE, dens=.6)]); q += g; move(q, X, y - .013, z + .011); o += q
    s = Y_[0] + .013; o += move(jar(.050, .150, 'shroom'), x, s, -1.28); o += move(jar(.042, .120, 'herb'), x + .01, s, -1.16); o += move(jar(.055, .170, 'berry'), x, s, -1.02); q = deer(.20); rot(q, 'y', math.pi / 2 + .25); o += move(q, x - .01, s, -.78)
    for i, (h, t, c) in enumerate(((.21, .034, (.10, .022, .014)), (.23, .042, (.022, .034, .024)), (.19, .028, (.12, .070, .030)), (.215, .038, (.050, .016, .030)), (.20, .030, (.018, .024, .040)))): o += move(upbook(h, t, c, .0 if i < 4 else .18), x + .005, s, -.52 + sum((.034, .042, .028, .038, .030)[:i]) + i * .003 + (.012 if i == 4 else 0))
    b = book(.20, .035, .15, (.09, .030, .016)); rot(b, 'y', -math.pi / 2 + .2); o += move(b, x, s, .02); m = shroom(.050, .080, 9, (.40, .035, .018), (.60, .50, .36), dens=2.); o += move(m, x, s + .036, .02)
    s = Y_[1] + .013; o += move(jar(.046, .130, 'honey'), x, s, -1.30); o += move(jar(.050, .140, 'bone'), x, s, -1.17)
    for i, (h, t, c) in enumerate(((.20, .036, (.06, .012, .010)), (.22, .030, (.03, .040, .030)), (.185, .040, (.11, .060, .022)))): o += move(upbook(h, t, c), x + .005, s, -1.02 + i * .040)
    g = lathe(path([(.050, 0), (.052, .008), (.018, .020), (.012, .040), (.018, .052)]), 12, sharp=60, mat='walnut', rt=(0, .5, 0), dens=1.8) + move(ball(.062, 10, 7, mat='globe', rt=(0, .6, 3), dens=2.0), y=.122); o += move(g, x, s, -.80); o += move(jar(.040, .115, 'shroom'), x + .01, s, -.18); o += move(jar(.048, .150, 'herb'), x, s, -.06); o += move(jar(.044, .125, 'berry'), x, s, .08)
    s = Y_[2] + .013; pl = scale(lathe(PLATE, 18, sharp=181, mat='plate', rt=(0, .62, 3), dens=2., col=(.050, .100, .050)), .90)
    for z in (-1.22, -.92, -.62): q = clone(pl); axes(q, (0, 0, -1), (-1, 0, 0), (0, 1, 0)); rot(q, 'z', -.16); o += move(shared(q, 'plate'), X - .020, s + .118, z)
    j = lathe(path([(0, .0), (.060, 0), (.066, .012), (.058, .10), (.050, .145), (.056, .160), (.052, .160), (.045, .145)]), 14, sharp=60, mat='pewter', rt=(.8, .6, 2), dens=1.6); o += move(j, x, s, -.32); o += move(jar(.052, .160, 'honey'), x, s, -.10); o += move(jar(.046, .135, 'bone'), x, s, .06)
    # pegs under the lowest board: a strap of bells and a cow bell
    for z in (-1.30, -.60, -.02): p = tube(np.array([(X, 1.09, z), (X - .05, 1.095, z), (X - .075, 1.105, z)]), np.array([.010, .008, .011]), 6, mat='pine', rt=PINE, dens=1.); o += p
    q = bellstrap(); axes(q, (0, 0, 1), YR, (-1, 0, 0)); o += move(q, X - .045, 1.10, -.95); q = cowbell(1.15); rot(q, 'y', math.pi / 2); o += move(q, X - .065, .845, -.02)
    # a low chest of drawers under it
    k = dict(mat='pine', rt=(0, .3, 0)); w, h, d = 1.30, .70, .40; zz = -.62; b = []
    b += move(box(w + .05, .032, d + .04, .006, 'x', dens=1.1, col=(1.05, 1., .95), **k), 0, h, d / 2); b += quad((-w / 2, .06, d), (w, 0, 0), (0, h - .06, 0), dens=.9, col=(.8, .8, .8), **k); b += quad((-w / 2, 0, 0), (0, 0, d), (0, h, 0), dens=.6, col=(.8, .8, .8), **k); b += quad((w / 2, 0, d), (0, 0, -d), (0, h, 0), dens=.6, col=(.8, .8, .8), **k); b += move(box(w + .03, .07, d + .02, .008, 'x', dens=.7, col=(.7, .7, .7), **k), 0, .035, d / 2)
    for i in range(2):
        for j in range(3):
            c = ((i - .5) * w / 2, .175 + j * .195, d + .002); q = sweep(np.array([(0., .0), (0., .010), (-.012, .014), (-.026, .006)]), rectpath(w / 2 - .035, .170), True, dens=1.1, col=tone(.95, 1.1), **k); b += move(q, *c); b += move(quad((-w / 4 + .0435, -.059, .006), (w / 2 - .087, 0, 0), (0, .118, 0), dens=1.1, col=tone(.95, 1.1), **k), *c)
            for s in (-1, 1): b += move(ball(.013, 7, 4, mat='brass', rt=BR, dens=1.2), c[0] + s * .17, c[1], d + .022)
    axes(b, (0, 0, 1), YR, (-1, 0, 0)); o += move(b, X - .002, 0, zz); return o
def lantern():
    x, y, z = LANTERN; k = dict(mat='brass', rt=BR); o = move(box(.120, .014, .120, .003, 'x', dens=1.6, **k), 0, .007, 0) + move(box(.120, .010, .120, .003, 'x', dens=1.4, **k), 0, .200, 0)
    for a in (-1, 1):
        for b in (-1, 1): o += move(box(.007, .180, .007, .0015, 'y', dens=1.2, **k), a * .052, .104, b * .052)
    o += lathe(path([(.070, .204), (.044, .232), (.022, .240), (.022, .252), (.0, .262)]), 8, sharp=60, dens=1.5, **k); t = np.linspace(0, np.pi, 9); o += tube(np.stack([0 * t, .262 + .040 * np.sin(t), .034 * np.cos(t)], 1), .0026, 4, dens=.8, cap=False, **k); o += lathe(path([(.013, .014), (.013, .062), (.008, .066), (0, .064)]), 8, sharp=80, mat='wax', rt=(0, .3, 3), dens=1.6); return move(o, x, y, z)
def stovept(x, y, z): c, s = math.cos(STOVE[2]), math.sin(STOVE[2]); return [round(STOVE[0] + x * c + z * s, 4), round(y, 4), round(STOVE[1] - x * s + z * c, 4)]
def glow():
    """surfaces with a light of their own. tag: 0 the night in the window, 1 embers, 2 lamp glass, 3 the white inside of the shade"""
    x0, y0, x1, y1 = WIN; a0, b0, a1, b1 = x0 + .11, y0 + .03, x1 - .11, y1 - .07; w = quad((a0, b0, ZF - WD + .020), (a1 - a0, 0, 0), (0, b1 - b0, 0), mat='glow'); put(w, tag=0); r = np.random.default_rng(4); n = 13; h = r.random((n + 1, n + 1)) * .030
    def f(u, v): i = np.clip(np.round(u * n).astype(int), 0, n); j = np.clip(np.round(v * n).astype(int), 0, n); e = np.minimum(np.minimum(u, 1 - u), np.minimum(v, 1 - v)); return (u - .5) * .318, FIRE[1] + .006 + (h[i, j] + .034) * np.clip(e * 5, 0, 1) ** .6, .5 - .035 - v * .300
    g = [grid(np.stack(np.broadcast_arrays(*f(*np.meshgrid(np.linspace(0, 1, n + 1), np.linspace(0, 1, n + 1), indexing='ij'))), -1), np.zeros((n + 1, n + 1, 3)), np.linspace(0, .318, n + 1), np.linspace(0, .3, n + 1), mat='glow')]; p = g[0]; A = p.P[p.F]; fn = np.cross(A[:, 1] - A[:, 0], A[:, 2] - A[:, 0]); fn *= np.where(fn[:, 1:2] < 0, -1, 1); N = np.zeros_like(p.P)
    for i in range(3): np.add.at(N, p.F[:, i], fn)
    p.N = nrm(N); fixwind(g); rot(g, 'y', STOVE[2]); move(g, STOVE[0], 0, STOVE[1]); put(g, tag=1); x, y, z = LAMP; c = lathe(path([(.022, .0), (.031, .030), (.030, .060), (.020, .100), (.018, .165)]), 12, sharp=80, mat='glow'); move(c, x, y, z); put(c, tag=2); e = lathe(path([(.1985, .0540), (.115, .1062), (.030, .1590)]), 22, sharp=80, mat='glow'); put(e, tag=3); [setattr(p, 'N', -p.N) for p in e if p.N[:, 1].mean() > 0]; fixwind(e); return w + g + c + move(e, x, y, z)
def fires():
    """flames in the room: place, kind (0 candle, 1 halo, 3 log fire), which light it follows (10 fire, 11 lamp), its own beat, size"""
    o = []; y = FIRE[1]; o += [[stovept(-.075, y + .040, .34), 3, 10, .13, 1.15], [stovept(.010, y + .055, .31), 3, 10, .47, 1.55], [stovept(.080, y + .040, .35), 3, 10, .81, 1.05], [stovept(-.030, y + .035, .40), 3, 10, .29, .80], [stovept(.045, y + .035, .42), 3, 10, .63, .70], [stovept(.0, y + .13, .47), 1, 10, .5, 4.2]]; x, y, z = SCONCE; o += [[[x, y + .062, z], 0, 10, .37, 1.15], [[x, y + .078, z], 1, 10, .37, 1.7]]; x, y, z = LANTERN; o += [[[x, y + .068, z], 0, 10, .71, 1.05], [[x, y + .084, z], 1, 10, .71, 1.4]]; o += [q for x in DCAND for q in ([[x, .998 + .192, ZF + .272], 0, 10, x + .5, 1.1], [[x, .998 + .208, ZF + .272], 1, 10, x + .5, 1.6])]; o += [q for i, (x, y, z) in enumerate(treecandles()) for q in ([[round(x, 4), round(y + .051, 4), round(z, 4)], 0, 10, round(i * .37 % 1, 2), .72], [[round(x, 4), round(y + .062, 4), round(z, 4)], 1, 10, round(i * .37 % 1, 2), 1.15])]; x, y, z = WREATH; o += [q for i, (dx, dz, h) in enumerate(wcandles()) for q in ([[round(x + dx, 4), round(y + h + .003, 4), round(z + dz, 4)], 0, 10, round(.17 + i * .29, 2), 1.05], [[round(x + dx, 4), round(y + h + .018, 4), round(z + dz, 4)], 1, 10, round(.17 + i * .29, 2), 1.5])]; x, y, z = LAMP; o += [[[x, y + .012, z], 0, 11, .2, 1.5], [[x, y + .05, z], 1, 11, .2, 2.6]]; return o
def upbook(h, t, c, lean=0.):
    """a book standing on a shelf, its back to the room (facing -x)"""
    a = np.radians(np.linspace(-90, 90, 5)); o = [grid(np.array([[(-.055 - .010 * math.cos(q), y, t / 2 * math.sin(q)) for q in a] for y in (0, h)]), np.array([[(-math.cos(q), 0, math.sin(q) * .6) for q in a]] * 2), np.array([0, h]), (a - a[0]) * t * .6, mat='hide', rt=(0, .35, 3), col=c, dens=2.)]; o = fixwind(o); o += quad((-.055, h, -t / 2), (0, 0, t), (.13, 0, 0), mat='pages', rt=FLAT, dens=.8); o += quad((-.055, 0, t / 2), (.13, 0, 0), (0, h, 0), mat='hide', rt=(0, .3, 3), col=c, dens=.7); o += quad((.075, 0, -t / 2), (-.13, 0, 0), (0, h, 0), mat='hide', rt=(0, .3, 3), col=c, dens=.7)
    for y in (.16, .34, .66, .84): o += fixwind([grid(np.array([[(-.055 - .0125 * math.cos(q), h * y + dy, (t / 2 + .001) * math.sin(q)) for q in a] for dy in (-.003, .003)]), np.array([[(-math.cos(q), 0, math.sin(q) * .6) for q in a]] * 2), np.array([0, .006]), (a - a[0]) * t * .6, mat='gold', rt=(1, .6, 1), dens=1.)])
    return rot(o, 'x', lean) if lean else o
def left():
    """left wall: the horned mask over a small light, switches, a bell, the door"""
    o = []; q = mask(); scale(q, 1.12); rot(q, 'x', .10); axes(q, (0, 0, -1), YR, XR); o += move(q, -X + .016, 1.74, -.18)
    q = birch(); axes(q, (0, 0, -1), YR, XR); o += move(q, -X + .02, 1.86, .30); o += tube(np.array([(-X, 1.84, .30), (-X + .055, 1.845, .30), (-X + .075, 1.86, .30)]), np.array([.010, .008, .011]), 6, mat='pine', rt=PINE, dens=1.)
    q = cowbell(1.3); rot(q, 'y', math.pi / 2); o += move(q, -X + .075, 1.50, .62); o += tube(np.array([(-X, 1.80, .62), (-X + .06, 1.805, .62), (-X + .085, 1.82, .62)]), np.array([.010, .008, .011]), 6, mat='pine', rt=PINE, dens=1.)
    # the wall light: a brass plate that throws the light back, one candle
    x, y, z = SCONCE; k = lathe(path([(.0635, .007), (.0610, .0125), (.0545, .0105), (.0500, .0045), (.0300, .0070), (0, .0085)]), 20, sharp=181, mat='brass', rt=(1., .60, 2), dens=2.); scale(k, (1, 1, 1.86)); axes(k, (0, 0, -1), XR, (0, -1, 0)); o += move(k, -X + .016, y - .02, z); o += lathe_at(path([(.004, 0), (.034, .010), (.038, .016), (.030, .012), (.012, .010), (.013, .030), (.010, .030)]), x, y - .030, z, 'brass', BR); o += tube(np.array([(-X + .015, y - .02, z), (-X + .07, y - .055, z), (x, y - .022, z)]), .0045, 6, mat='brass', rt=BR, dens=1.2, cap=False); o += lathe_at(path([(.0095, 0), (.0095, .058), (.006, .062), (0, .060)]), x, y - .002, z, 'wax', (0, .3, 3))
    # the door, with long iron hinges
    k = dict(mat='pine', rt=(0, .25, 0)); zc, w, h = 1.55, .92, 2.00; b = quad((-w / 2, 0, .02), (w, 0, 0), (0, h, 0), dens=.8, gv=True, col=(.72, .70, .68), **k); fr = sweep(path([(0, .0), (0, .036), (.014, .044), (.080, .040), (.092, .030), (.095, 0)])[::-1], [(w / 2, 0), (w / 2, h), (-w / 2, h), (-w / 2, 0)], False, dens=.8, col=(.85, .85, .85), **k); b += fixn(fr, None)
    for x_ in (-.23, .0, .23): b += quad((x_ - .003, .01, .0215), (.006, 0, 0), (0, h - .02, 0), mat='soot', rt=FLAT, dens=.2)
    for y_ in (.32, 1.66): b += move(box(.62, .045, .008, .002, 'x', mat='iron', rt=(.6, .4, 2), dens=1.), -.13, y_, .026); b += move(ball(.018, 6, 3, mat='iron', rt=(.6, .4, 2), dens=.8), .17, y_, .028)
    b += move(box(.10, .16, .012, .003, 'x', mat='iron', rt=(.6, .4, 2), dens=1.), .36, 1.02, .028); t = np.linspace(0, 2 * np.pi, 10); b += tube(np.stack([.36 + .032 * np.sin(t), 1.0 + .032 * np.cos(t) - .02, .045 + 0 * t], 1), .005, 5, cap=False, mat='iron', rt=(.6, .4, 2), dens=.8); axes(b, (0, 0, -1), YR, XR); o += move(b, -X, 0, zc); return o
def lathe_at(pr, x, y, z, mat, rt, seg=8, dens=2., **k): return move(lathe(pr, seg, sharp=60, mat=mat, rt=rt, dens=dens, **k), x, y, z)

def dresser():
    """far wall, behind the chest: a dresser with plates, a clock, puppets' heads and books. Hidden by the open lid, on show at the title"""
    o = []; k = dict(mat='pine', rt=(0, .3, 0)); w, d, h = 1.70, .44, .98; b = []; b += move(box(w + .06, .036, d + .05, .007, 'x', dens=1.4, col=(1.05, 1., .95), **k), 0, h, d / 2); b += quad((-w / 2, 0, d), (w, 0, 0), (0, h, 0), dens=.8, col=(.85, .85, .85), **k); b += quad((-w / 2, 0, 0), (0, 0, d), (0, h, 0), dens=.5, **k); b += quad((w / 2, 0, d), (0, 0, -d), (0, h, 0), dens=.5, **k)
    for i in range(3): x = (i - 1) * w / 3; q = sweep(np.array([(0., .0), (.0, .012), (-.014, .016), (-.030, .004)]), rectpath(w / 3 - .05, .66), True, dens=1.1, col=tone(.9, 1.1), **k); b += move(q, x, .50, d); b += quad((x - w / 6 + .055, .20, d + .004), (w / 3 - .11, 0, 0), (0, .60, 0), dens=1.2, gv=True, col=tone(.9, 1.1), **k); b += move(ball(.014, 7, 4, mat='brass', rt=BR, dens=1.2), x + w / 6 - .045, .52, d + .022)
    ys = (1.36, 1.70); H = 2.06; dd = .24
    for x in (-w / 2 + .012, w / 2 - .012): b += move(box(.028, H - h, dd, .004, 'y', dens=1., **k), x, (H + h) / 2, dd / 2)
    for y in ys: b += move(box(w - .05, .024, dd, .004, 'x', dens=1.3, col=tone(.95, 1.1), **k), 0, y, dd / 2)
    cr = sweep(path([(0, 0), (.010, .006), (.022, .030), (.050, .055), (.056, .075), (.0, .080)]), [(-w / 2 - .004, -dd), (w / 2 + .004, -dd), (w / 2 + .004, 0)][::1], False, dens=1.2, **k); axes(cr, XR, (0, 0, -1), YR); b += move(cr, 0, H, 0) ; b += quad((-w / 2, H, dd), (0, 0, -dd), (w, 0, 0), dens=.4, **k) ; b += quad((-w / 2 - .004, H, 0), (0, 0, dd), (0, .08, 0), dens=.6, **k)
    pl = lathe(PLATE, 18, sharp=181, mat='plate', rt=(0, .62, 3), dens=2., col=(.040, .075, .190))
    for x in (-.66, -.36, .36, .66): q = clone(pl); axes(q, XR, ZR, (0, -1, 0)); rot(q, 'x', -.13); b += move(shared(q, 'plate2'), x, ys[1] + .146, .045)
    # a small clock in the middle
    c = move(box(.20, .26, .10, .008, 'y', mat='walnut', rt=(0, .5, 0), dens=1.8), 0, .13, 0) + move(box(.24, .030, .13, .006, 'x', mat='walnut', rt=(0, .5, 0), dens=1.8), 0, .015, 0) + move(box(.23, .024, .12, .006, 'x', mat='walnut', rt=(0, .5, 0), dens=1.6), 0, .272, 0); f = lathe(path([(0, .004), (.070, .004), (.078, .010), (.083, .008), (.085, .0)][::-1]), 18, sharp=50, mat='clock', rt=(0, .8, 3), dens=2.4); axes(f, XR, ZR, (0, -1, 0)); c += move(f, 0, .145, .050); c += [q for a, l in ((2.05, .040), (.52, .058)) for q in move(rot(move(box(l, .0040, .0016, .0004, 'x', mat='iron', rt=(0, .3, 2), dens=1.5), l * .42, 0, 0), 'z', a), 0, .145, .0560)]; g = move(lathe(path([(.012, 0), (.020, .012), (.012, .03), (0, .036)]), 8, mat='brass', rt=BR, dens=1.2), 0, .284, 0); b += move(c + g, 0, ys[0] + .012, .12)
    s = ys[0] + .012; x = -.74
    for i, (hh, t, cc) in enumerate(((.22, .040, (.07, .018, .012)), (.24, .036, (.024, .032, .022)), (.21, .046, (.10, .055, .022)), (.23, .030, (.045, .014, .026)), (.20, .038, (.018, .022, .036)), (.235, .042, (.085, .030, .014)))): q = upbook(hh, t, cc); rot(q, 'y', math.pi / 2); x += t / 2; b += move(q, x, s, .14); x += t / 2 + .003
    b += move(jar(.050, .150, 'shroom'), .30, s, .13); b += move(jar(.044, .125, 'herb'), .42, s, .14); q = deer(.22); rot(q, 'y', .2); b += move(q, .63, s, .13)
    s = h + .018; b += move(jar(.060, .185, 'berry'), -.62, s, .22); b += move(jar(.054, .160, 'honey'), -.47, s, .25); q = book(.24, .042, .17, (.06, .016, .012)); rot(q, 'y', .2); b += move(q, .52, s, .24); q = book(.21, .034, .15, (.020, .028, .020)); rot(q, 'y', -.15); b += move(q, .52, s + .043, .24); m = lathe(path([(.050, 0), (.055, .010), (.012, .030), (.010, .085), (.030, .095), (.034, .110), (.022, .112), (.0, .100)]), 12, sharp=60, mat='brass', rt=BR, dens=1.8); 
    for x in DCAND: b += move(clone(m) + move(lathe(path([(.0105, 0), (.0105, .085), (.007, .090), (0, .088)]), 8, sharp=80, mat='wax', rt=(0, .3, 3), dens=1.6), 0, .100, 0), x + .02, s, .27)
    return move(b, -.02, 0, ZF + .002)
TREE = (2.10, -1.62, .3)
def treecandles():
    """feet of the candles on the fir, in the room"""
    o = []; H = 1.12; y0 = .30; c, s = math.cos(TREE[2]), math.sin(TREE[2])
    for i, a in enumerate((118, 172, 92, 146, 196, 122, 160, 104, 138)): t = (i + .55) / 9.3; R = (.44 * (1 - t) ** .85 + .045) * .86; x, z = math.cos(math.radians(a)) * R, math.sin(math.radians(a)) * R; o.append((TREE[0] + x * c + z * s, y0 + .115 + (H - .20) * t - .13 * R * .55, TREE[1] - x * s + z * c))
    return o
def fir():
    """a small fir on a stool, with straw stars. Boughs are toothed strips, no cut-out pictures"""
    o = []; H = 1.12; y0 = .30; k = dict(mat='needle', rt=FLAT, dens=1.0); o += tube(np.array([(0, y0 - .02, 0), (.01, y0 + H * .5, 0), (0, y0 + H, 0)]), np.array([.022, .014, .004]), 6, mat='bark', rt=FLAT, dens=.8, cap=False); n = 12
    for i in range(n):
        t = i / (n - 1); y = y0 + .10 + (H - .16) * t; R = .44 * (1 - t) ** .85 + .045; m = max(5, int(round(11 - 5 * t))); off = rng.uniform(0, 6.28)
        for j in range(m):
            a = off + j * 2 * math.pi / m + rng.uniform(-.12, .12); L = R * rng.uniform(.86, 1.08); d = np.array([math.cos(a), 0, math.sin(a)]); s = np.array([-d[2], 0, d[0]]); nt = max(5, int(L / .034)); P = []; F = []; U = []; N = []
            def pt(u, w, lift=0.): return np.array([0, y, 0]) + d * L * u + np.array([0, .05 * math.sin(u * 2.6) * L / .4 - .13 * L * u * u + lift, 0]) + s * w
            for q in range(nt):      # each tooth: a small roof of two triangles either side of the twig
                u0, u1, u2 = q / nt, (q + 1.0) / nt, min(1.12, (q + 2.3) / nt); wd = L * .27 * (1 - (q / nt) ** 1.6 * .72) * rng.uniform(.85, 1.1)
                for sg in (-1, 1):
                    b = len(P); P += [pt(u0, 0, .006), pt(u1, 0, .006), pt(u2, sg * wd, -.022)]; F.append([b, b + 1, b + 2] if sg < 0 else [b, b + 2, b + 1]); nn = nrm(np.array([0, 1., 0]) + s * sg * .45 + d * .25); N += [nn] * 3; U += [(u0 * L, .10), (u1 * L, .10), (u2 * L, .10 + sg * .09)]
            b = len(P); P += [pt(.86, -.018, .004), pt(.86, .018, .004), pt(1.10, 0, .010)]; F.append([b, b + 2, b + 1]); N += [nrm(np.array([0, 1., 0]) + d * .4)] * 3; U += [(L * .86, .06), (L * .86, .14), (L * 1.1, .10)]; o += [Patch(P, N, U, F, L * 1.14, .20, **k)]
    for q in range(3): p = np.array([(0, y0 + H * .96, 0), (.0, y0 + H * 1.0, 0), (0, y0 + H * 1.10, 0)])
    o += tube(p, np.array([.014, .012, .002]), 5, mat='needle', rt=FLAT, dens=1., cap=False)
    def straw(r):  # an eight-pointed straw star
        q = []
        for i in range(4): a = i * math.pi / 4; dx, dy = math.cos(a), math.sin(a); w = .0042; q += fixwind([grid(np.array([[(dx * u * r - dy * v * w * (1.7 if abs(u) == 1 else 1), dy * u * r + dx * v * w * (1.7 if abs(u) == 1 else 1), .001 * i) for v in (-1, 1)] for u in (-1, 0, 1)]), np.tile([0, 0, 1.], (3, 2, 1)), np.array([0, r, 2 * r]), np.array([0, 2 * w]), mat='straw', rt=(0, .3, 3), dens=1.6)])
        return q + mat3(clone(q), np.diag([1, 1, -1.]))
    for i in range(13):
        t = (i + .5) / 13; y = y0 + .10 + (H - .18) * t; R = .44 * (1 - t) ** .85 + .035; a = math.pi * .5 + math.pi * .25 + i * 2.05; a = math.radians(95 + (i * 73) % 170); q = straw(.036 * (1 - .25 * t)); rot(q, 'y', math.pi / 2 - a); o += move(shared(q, 'straw'), math.cos(a) * R * .93, y - .055, math.sin(a) * R * .93)
    for i in range(11):
        t = (i + .35) / 11; y = y0 + .08 + (H - .24) * t; R = .44 * (1 - t) ** .85 + .02; a = math.radians(70 + (i * 101) % 215); q = ball(.0225, 6, 4, ry=.0205, mat='enamel', rt=(0, .8, 3), col=(.34, .022, .014), dens=1.8); o += move(shared(q, 'apple'), math.cos(a) * R * .90, y - .075, math.sin(a) * R * .90)
    q = straw(.070); rot(q, 'y', -.62); o += move(q, 0, y0 + H * 1.10, 0)
    st = lathe(path([(.115, 0), (.120, .01), (.140, .16), (.148, .165), (.150, .185), (.135, .186), (.130, .170)]), 14, sharp=60, mat='pine', rt=PINE, dens=1.3, col=(.8, .8, .8)); move(st, 0, .14, 0); o += st; o += fixwind(polyd(.134, .312)); o += move(box(.36, .030, .36, .008, 'x', mat='pine', rt=PINE, dens=1.1), 0, .125, 0)
    for a in range(4): q = np.array([(.13 * (1 if a in (0, 1) else -1), .115, .13 * (1 if a in (0, 2) else -1))]); e = q[0] * [1.25, 0, 1.25]; o += tube(np.array([q[0], e]), np.array([.018, .014]), 6, mat='pine', rt=PINE, dens=.8)
    rot(o, 'y', TREE[2]); move(o, TREE[0], 0, TREE[1]); cd = lathe(path([(.013, 0), (.0062, .004), (.0060, .048), (.0040, .051), (0, .050)]), 6, sharp=70, mat='wax', rt=(0, .3, 3), dens=1.4)
    for x, y, z in treecandles(): o += move(shared(clone(cd), 'treecandle'), x, y, z)
    return o
def polyd(r, y): a = np.linspace(0, 2 * np.pi, 13)[:-1]; q = polygon(np.stack([r * np.cos(a), r * np.sin(a)], 1), 0, 1, mat='soot', rt=FLAT, dens=.6); axes(q, XR, (0, 0, -1), YR); return move(q, y=y)
def side(pts, z0, z1, sg):
    """the narrow wall round a shaped board (sg 1) or round a hole in it (-1)"""
    p = np.concatenate([pts, pts[:1]]); t = nrm(np.gradient(p, axis=0)); n = np.stack([t[:, 1], -t[:, 0], 0 * t[:, 0]], 1) * sg; L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]; return fixwind([grid(np.stack([np.c_[p, np.full(len(p), z0)], np.c_[p, np.full(len(p), z1)]], 1), np.stack([n, n], 1), L, np.array([0, z1 - z0]), mat='pine', rt=PINE, dens=.7)])
def chair():
    """a farmhouse chair: a carved back with a heart cut through it"""
    o = []; k = dict(mat='pine', rt=(0, .35, 0), col=(.95, .9, .85)); o += move(box(.44, .038, .42, .010, 'x', dens=1.4, **k), 0, .44, 0)
    for sx in (-1, 1):
        for sz in (-1, 1): o += tube(np.array([(sx * .15, .43, sz * .14), (sx * .19, .21, sz * .175), (sx * .215, 0, sz * .20)]), np.array([.020, .017, .013]), 6, dens=1., **k)
    c = Cv(.40, .47, 500); Xg, Yg = np.meshgrid(np.arange(c.nx) / 500 - .20, np.arange(c.ny) / 500); edge = .105 + .085 * ss(.0, .30, Yg) + .012 * np.cos(Yg / .47 * np.pi * 6) - .30 * np.maximum(Yg - .36, 0) ** 1.0 * 1.2; e = np.minimum(edge - np.abs(Xg), .47 - Yg - .10 * (np.abs(Xg) / .2) ** 2 * 1.4); hx, hy = np.abs(Xg) / .040, (Yg - .275) / .040; heart = ((hx * 1.15) ** 2 + hy ** 2 - 1) ** 3 - (hx * 1.15) ** 2 * hy ** 3 < 0; c.H = .012 * np.clip(np.minimum(e / .010, 1), 0, 1) ** .5; dh = ndi.distance_transform_edt(~heart) / 500; c.H += .004 * np.exp(-((dh - .014) / .004) ** 2)
    for s in (-1, 1): cv.scroll(c, (.20 + s * .070, .155), .036, math.pi / 2, s, .0050, 1.1, 1.2, 4, .010, 'rose'); cv.sprig(c, (.20 + s * .040, .345), math.pi / 2 - s * .7, .085, .0040, 6, .010, -.2 * s)
    c.hole = (e < 0) | heart; f = relief(c.H, 500, 260, hole=c.hole, step=.003, edge=.05, cut=[(.20, .21, 60, 0, e < 0), (.20, .272, 24, 1, heart)], rim=.004, mat='pinecarve', rt=(0, .35, 0), dens=1.7); q = f; q += side(trace(e < 0, 500, (.20, .21), 60) / 500, -.0200, .0008, 1) + side(trace(heart, 500, (.20, .272), 24, True) / 500, -.0240, .0110, -1); move(q, -.20, .455, 0); rot(q, 'x', -.17); move(q, 0, .030, -.165); o += q; return o
def lamp():
    """an oil lamp on a chain over the table"""
    x, y, z = LAMP; o = []; k = dict(mat='brass', rt=BR); o += lathe(path([(0, -.120), (.012, -.116), (.020, -.100), (.055, -.085), (.075, -.060), (.070, -.040), (.030, -.026), (.030, -.012), (.022, .0)]), 16, sharp=60, dens=1.8, **k); o += lathe(path([(.030, .160), (.200, .055), (.206, .050), (.200, .060), (.032, .170)]), 22, sharp=70, mat='enamel', rt=(0, .8, 3), col=(.030, .060, .040), dens=1.2)
    for a in range(3): t = a * 2 * math.pi / 3 + .4; o += tube(np.array([(.066 * math.cos(t), -.050, .066 * math.sin(t)), (.205 * math.cos(t), .02, .205 * math.sin(t)), (.150 * math.cos(t), .20, .150 * math.sin(t)), (.0, CE - .19 - y, 0)]), .0035, 5, dens=.7, cap=False, **k)
    o += lathe(path([(.0, CE - .24 - y), (.030, CE - .235 - y), (.045, CE - .19 - y)]), 10, dens=1., **k); return move(o, x, y, z)
def backwall():
    """behind the player: simple things"""
    o = []; k = dict(mat='pine', rt=(0, .25, 0)); b = quad((-.50, 0, .30), (1.0, 0, 0), (0, 1.95, 0), dens=.5, gv=True, col=(.7, .7, .7), **k); b += quad((-.50, 0, 0), (0, 0, .30), (0, 1.95, 0), dens=.4, **k); b += quad((.50, 0, .30), (0, 0, -.30), (0, 1.95, 0), dens=.4, **k); b += quad((-.50, 1.95, .30), (1., 0, 0), (0, 0, -.30), dens=.3, **k)
    for s in (-1, 1): b += move(sweep(np.array([(0., .0), (.0, .012), (-.016, .016), (-.034, .004)]), rectpath(.40, 1.55), True, dens=.6, col=tone(), **k), s * .24, .98, .30)
    axes(b, (-1, 0, 0), YR, (0, 0, -1)); o += move(b, 1.35, 0, ZB_)
    for x in (-.86, -.35, .10): o += tube(np.array([(x, 1.70, ZB_), (x, 1.705, ZB_ - .06), (x, 1.725, ZB_ - .085)]), np.array([.011, .009, .012]), 6, mat='pine', rt=PINE, dens=.8)
    return o + clothes()
def clothes():
    """on the pegs: a loden coat, a felt hat with a feather, a red scarf"""
    o = []; x0, y0, L, Z = -.35, 1.712, 1.06, ZB_; k = dict(mat='cloth', rt=FLAT, dens=1.25); loden = (.050, .064, .044); trim = (.016, .034, .020); red = (.24, .020, .014)
    hw = lambda v: np.interp(v, (0, .03, .075, .13, .25, .50, 1.02), (.040, .070, .150, .190, .182, .198, .275)); dp = lambda v: np.interp(v, (0, .05, .14, .5, 1.02), (.030, .055, .085, .088, .105))
    def body(u, v, lift=0.):
        a = (u - .5) * 2; f = np.clip((v - .12) / .6, 0, 1) ** 1.3; r = np.sqrt(np.clip(1 - (a * .985) ** 2, 0, 1)); q = f * (.019 * np.cos(a * 7.9 + .5 + .8 * v) + .012 * np.cos(a * 14.3 - 1.2) + .008 * np.cos(a * 3.7 + 2.1 + 2. * v)) + .006 * np.cos(v * 23. + a * 3.) * np.clip(1 - np.abs(v - .42) / .2, 0, 1)
        return x0 + a * hw(v), y0 - v * L - .014 * np.cos(a * 7.9 + .5) * v ** 2, Z - .022 - dp(v) * r - q * np.sqrt(r) - lift
    def cloth(fn, nu, nv, w, h, col): c = surf(fn, nu, nv, w, h, col=col, **k); [setattr(p, 'N', -p.N) for p in c if p.N[:, 2].mean() > 0]; return fixwind(c)
    o += cloth(body, 20, 10, .60, 1.10, loden); o += cloth(lambda u, v: body(.525 + u * .050, .07 + v * .90, .004), 1, 10, .035, .95, trim)
    for u0 in (.17, .66): o += cloth(lambda u, v: body(u0 + u * .17, .585 + v * .055, .007), 3, 1, .09, .06, trim)
    o += cloth(lambda u, v: (x0 + (.056 + .020 * (1 - v)) * np.sin((u - .5) * 3.7), y0 + .034 - .075 * v, Z - .036 - (.046 + .022 * (1 - v)) * np.cos((u - .5) * 3.7)), 8, 1, .20, .075, trim)
    for i in range(5): q = ball(.0125, 6, 3, ry=.007, mat='bone', rt=(0, .35, 3), dens=1.6); axes(q, XR, ZR, (0, -1, 0)); o += move(shared(q, 'button'), *[float(c) for c in body(np.array(.550), np.array(.135 + i * .148), .007)])
    for s in (-1, 1):
        p = np.array([(s * .150, -.100, -.066), (s * .202, -.215, -.082), (s * .234, -.40, -.094), (s * .248, -.58, -.088), (s * .252, -.69, -.082)]) + [x0, y0, Z]; o += tube(p, np.array([.056, .060, .054, .047, .046]), 8, col=loden, **k); o += tube(p[-1] + np.array([(-s * .001, .055, -.002), (0, -.012, 0)]), .0505, 8, col=trim, cap=False, **k)
    # the hat hangs by its crown, its top to the room
    h = lathe(path([(.158, .016), (.140, .003), (.094, .004), (.085, .014), (.080, .066), (.060, .100), (0, .092)]), 16, sharp=75, col=(.075, .058, .040), **k) + lathe(path([(.0870, .013), (.0905, .019), (.0865, .026)]), 14, sharp=181, mat='gold', rt=(1, .5, 1), dens=1.2)
    f = surf(lambda u, v: (.086 + .010 * v + .030 * v * v, .018 + .150 * v, (u - .5) * .030 * np.sin(np.pi * np.clip(v * .93 + .05, 0, 1)) ** .7 + .045 * v * v), 2, 6, .03, .16, col=(.42, .33, .22), **k); b = clone(f); [setattr(p, 'N', -p.N) for p in b]; h += fixwind(f) + fixwind(b); axes(h, (-1, 0, 0), (0, .34, -.94), (0, -.94, -.34)); o += move(h, .12, 1.735, Z - .040)
    for s, l, w in ((-1, .66, .125), (1, .53, .115)): o += cloth(lambda u, v: (-.86 + s * .040 + (u - .5) * w * (1 - .45 * np.exp(-v * 7.)) + s * .010 * v, 1.735 - l * v, Z - .050 - .034 * np.exp(-((v - .02) / .10) ** 2) - .012 * np.cos((u - .5) * 11. + s) * (.4 + .6 * v) - .010 * (s > 0)), 6, 8, w, l, red)
    return o
def skis():
    """a pair of old ash skis and a pole, leaning on the right wall"""
    o = []; L = 1.95; s = np.r_[0, .05, .55, 1.05, 1.50, np.linspace(1.62, L, 7)]; w = np.interp(s, (0, .05, .55, 1.05, 1.62, 1.80, 1.92, L), (.056, .076, .071, .069, .084, .072, .030, .006)) / 2; t = np.clip((s - 1.60) / .35, 0, 1); z = .014 + .130 * t ** 2.1; y = s - .035 * t ** 3; n = nrm(np.stack([0 * s, -np.gradient(z), np.gradient(y)], 1)); k = dict(mat='pine', rt=(0, .45, 0), col=(3.3, 3.4, 2.9), dens=1.1)      # pale ash
    c = np.stack([0 * s, y, z], 1); X_ = np.array([1., 0, 0]); q = [grid(np.stack([c - X_ * w[:, None], c + X_ * w[:, None]], 1), np.stack([n, n], 1), s, np.array([0, .08]), **k)]
    for a in (-1, 1): e = c + X_ * a * w[:, None]; q += [grid(np.stack([e, e - n * .014], 1), np.tile(X_ * a, (len(s), 2, 1)), s, np.array([0, .014]), **k)]
    a = np.linspace(0, np.pi, 7); q += [grid(np.stack([np.stack([-.041 * np.cos(a), np.full(7, h), .014 + .052 * np.sin(a)], 1) for h in (.90, .945)], 1), np.stack([np.stack([-np.cos(a), 0 * a, np.sin(a)], 1)] * 2, 1), a * .046, np.array([0, .045]), mat='hide', rt=(0, .3, 3), col=(.10, .040, .018), dens=1.3)]; fixwind(q); wood(q, 'y')
    for r, zz, dx in ((.010, .60, .215), (-.022, .735, .235)): b = shared(clone(q), 'ski'); rot(b, 'z', r); rot(b, 'x', -math.atan((dx - .045) / 1.72)); axes(b, ZR, YR, (-1, 0, 0)); o += move(b, X - dx, .004, zz)
    p0, p1 = np.array([X - .30, .012, .925]), np.array([X - .035, 1.40, .875]); d = p1 - p0; o += tube(np.array([p0, p0 + d * .86]), np.array([.009, .0115]), 6, mat='pine', rt=PINE, col=(3.6, 3.8, 3.0), dens=1.); o += tube(np.array([p0 + d * .86, p1]), .0145, 6, mat='hide', rt=(0, .3, 3), col=(.10, .040, .018), dens=1.2)
    u = nrm(np.cross(d, [0, 0, 1.])); v = nrm(np.cross(d, u)); g = p0 + d * .085; a = np.linspace(0, 2 * np.pi, 11); o += tube(np.stack([g + .058 * (math.cos(b) * u + math.sin(b) * v) for b in a]), .0052, 4, mat='hide', rt=(0, .3, 3), col=(.20, .11, .05), dens=.9, cap=False)
    for e in (u, v): f = nrm(np.cross(e, d)); P = np.array([[g + e * .058 * i + f * .0055 * j for j in (-1, 1)] for i in (-1, 1)]); o += fixwind([grid(P, np.tile(nrm(d), (2, 2, 1)), np.array([0, .116]), np.array([0, .011]), mat='hide', rt=FLAT, col=(.12, .05, .024), dens=.9)])
    return o
def wcandles(): R = .148; return [(R * math.cos(a), R * math.sin(a), .040 + h) for a, h in zip(np.radians((20, 112, 205, 290)), (.074, .062, .086, .050))]
def wreath():
    """an Advent wreath on the chest of drawers. On Christmas Eve all four candles burn"""
    x, y, z = WREATH; R = .148; k = dict(mat='needle', rt=FLAT); a = np.linspace(0, 2 * np.pi, 15); o = tube(np.stack([R * np.cos(a), .030 + 0 * a, R * np.sin(a)], 1), .027, 6, dens=1.1, cap=False, **k); Q = np.random.default_rng(24); n = 40
    for i in range(n):      # twigs that follow the ring, some out, some up, some in
        t = i * 2 * np.pi / n + Q.uniform(-.05, .05); f = math.radians((-18, 62, 20, 128)[i % 4] + Q.uniform(-10, 10)); out = np.array([math.cos(t), 0, math.sin(t)]); tan = np.array([-out[2], 0, out[0]]); up = np.array([0, 1., 0]); nn = nrm(out * math.cos(f) + up * math.sin(f)); b = out * R + up * .030 + nn * .020; d = nrm(tan * .80 + nn * .48); s = nrm(np.cross(nn, d)); l = Q.uniform(.082, .105); P, N, U, F = [], [], [], []; pt = lambda u, w: b + d * l * u + s * w + nn * (.010 * math.sin(u * 2.5) - abs(w) * .35)
        for q in range(4):
            u0, u1, u2 = q / 4, (q + 1.) / 4, min(1.12, (q + 2.4) / 4); wd = l * .30 * (1 - (q / 4) ** 1.6 * .7)
            for sg in (-1, 1): j = len(P); P += [pt(u0, 0), pt(u1, 0), pt(u2, sg * wd)]; F.append([j, j + 1, j + 2]); N += [nrm(nn + s * sg * .45)] * 3; U += [(u0 * .1, .035), (u1 * .1, .035), (u2 * .1, .035 + sg * .031)]
        o += shared(fixwind([Patch(P, N, U, F, .114, .070, dens=1.1, **k)]), 'twig')
    for g in np.radians((66, 158, 248, 335)): e = np.array([-math.sin(g), 0, math.cos(g)]); c = np.array([R * math.cos(g), .030, R * math.sin(g)]); q = tube(np.array([c - e * .017, c + e * .017]), .0315, 7, mat='cloth', rt=FLAT, col=(.30, .018, .012), dens=1.1, cap=False); o += shared(q, 'ribbon')
    for dx, dz, h in wcandles(): q = lathe(path([(.0128, .035), (.0125, .092), (.0085, .0965), (0, .0945)]), 8, sharp=80, mat='wax', rt=(0, .3, 3), dens=1.6); scale(q, (1, h / .0945, 1)); o += move(shared(q, 'wcandle'), dx, 0, dz)
    return move(o, x, y, z)
def rug():
    o = quad((-1.75, .009, 1.12), (3.5, 0, 0), (0, 0, -2.2), 6, 4, mat='rug', rt=FLAT, dens=1.05); return o
def build():
    """the building itself: one picture"""
    return walls() + floor_ceiling() + backwall() + rug()
def props():
    """everything that stands or hangs in it: another picture"""
    c = chair(); rot(c, 'y', 1.05); move(c, -1.95, 0, .42); return window() + stove() + curios() + left() + dresser() + fir() + lamp() + lantern() + skis() + wreath() + c
PARTS = [walls, floor_ceiling, window, stove, curios, left, dresser, fir, chair, lamp, backwall, rug, skis, wreath]
if __name__ == '__main__':
    import time
    for f in PARTS: t = time.time(); p = f(); a, b = bounds(p); print(f.__name__, len(p), 'tris', ntri(p), 'verts', sum(len(q.P) for q in p), np.round(a, 2), np.round(b, 2), 'area', round(sum(q.w * q.h * q.dens ** 2 for q in p), 2), round(time.time() - t, 1))
