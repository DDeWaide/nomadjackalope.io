"""Cars for the street, made from numbers.   python3 things.py OUTDIR [car ...]
A car is a smooth solid (side, hood, roof, nose and tail surfaces melted together), cut along lines drawn in the side, front, rear and top view (doors, windows, lamps, wheel arches), made coarse in three levels without losing those lines, fitted with wheels, lamps, mirrors and seats, and shaded by rays (how much sky each corner sees).
Out: things.bin, things.json, things.png. A corner is 12 bytes: place 3 x int16 (/8192 m), normal 3 x int8, openness uint8, skin uint8, 1 if it lies on the smooth solid (then things.png knows the direction of the surface there better than the corners do). The designs are made up; no real model is copied.   Shapes and numbers of each car: things_cars.py. Fast parts in C: things_fast.c"""
import sys, json, hashlib, pathlib, subprocess, ctypes, time, tempfile, numpy as np
from scipy.interpolate import CubicSpline, PchipInterpolator
from skimage.measure import marching_cubes
from shapely.geometry import Polygon
HERE = pathlib.Path(__file__).resolve().parent; SO = pathlib.Path(tempfile.gettempdir()) / 'things' / 'things_fast.so'; SO.parent.mkdir(exist_ok=True)
if not SO.exists() or SO.stat().st_mtime < (HERE / 'things_fast.c').stat().st_mtime: subprocess.run(['gcc', '-O3', '-march=native', '-shared', '-fPIC', str(HERE / 'things_fast.c'), '-o', str(SO), '-lm'], check=True)
C = ctypes.CDLL(str(SO)); dp, ip, up = ctypes.POINTER(ctypes.c_double), ctypes.POINTER(ctypes.c_int), ctypes.POINTER(ctypes.c_ubyte); D = lambda a: a.ctypes.data_as(dp)
C.coarse.argtypes = [ctypes.c_int, dp, dp, ctypes.c_int, ip, ip, dp, ctypes.c_int] + [ctypes.c_double] * 4 + [up, dp]; C.flips.argtypes = [ctypes.c_int, dp, dp, ctypes.c_int, ip, ip, ctypes.c_int]; C.dist.argtypes = [ctypes.c_int, dp, dp, ctypes.c_int, dp, ctypes.c_int, dp, dp]
unit = lambda v: v / np.maximum(1e-12, np.linalg.norm(v, axis=-1, keepdims=True))
def line(P, kind='c'):
    """a smooth curve through points (a, value), straight beyond its ends"""
    if np.isscalar(P): return lambda x: np.full(np.shape(x), float(P))
    P = sorted(P); a, b = np.array([p[0] for p in P], float), np.array([p[1] for p in P], float)
    if len(P) == 1: return lambda x: np.full(np.shape(x), b[0])
    if len(P) == 2: return lambda x: b[0] + (b[1] - b[0]) * np.clip((np.asarray(x) - a[0]) / (a[1] - a[0]), 0, 1)
    f = CubicSpline(a, b, bc_type='natural') if kind == 'c' else PchipInterpolator(a, b); s0, s1 = f(a[0], 1), f(a[-1], 1); return lambda x: np.where(np.asarray(x) < a[0], b[0] + s0 * (np.asarray(x) - a[0]), np.where(np.asarray(x) > a[-1], b[-1] + s1 * (np.asarray(x) - a[-1]), f(np.clip(x, a[0], a[-1]))))
def hold(P):
    """a strength along the car: never below 0, constant beyond its ends"""
    if np.isscalar(P): return lambda x: np.full(np.shape(x), float(P))
    P = sorted(P); a, b = np.array([p[0] for p in P], float), np.array([p[1] for p in P], float); f = PchipInterpolator(a, b); return lambda x: np.maximum(f(np.clip(x, a[0], a[-1])), 0)
smax = lambda a, b, k: np.maximum(a, b) + np.maximum(k - np.abs(a - b), 0) ** 2 / (4 * k); smin = lambda a, b, k: -smax(-a, -b, k); sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def slope(f, x, h=.004): return (f(x + h) - f(x - h)) / (2 * h)
class Body:
    """the solid: f(x, y, z) < 0 inside, about a distance in meters. x >= 0 only, the other half is its mirror"""
    def __init__(s, q):
        s.q = q; g = lambda k, d=0: line(q.get(k, d)); s.top, s.crown, s.W, s.yU, s.tU, s.hU, s.yL, s.tL, s.hL, s.bot = [g(k, d) for k, d in (('top', 1), ('crown', .03), ('W', .9), ('yU', .72), ('tU', .08), ('hU', .25), ('yL', .6), ('tL', .07), ('hL', .4), ('bottom', .19))]
        s.ws, s.bl, s.roof, s.gb, s.gt = [g(k) for k in ('ws', 'bl', 'roof', 'gb', 'gt')]; s.zf, s.zr = [line(q[k], q.get('ends', 'c')) for k in ('front', 'rear')]; s.pf, s.pr = q['planF'], q['planR']; s.k = dict(dict(top=.07, front=.12, rear=.12, nose=.07, tail=.05, bot=.05, roof=.10, side=.08, join=.022, bl=.09), **q.get('k', {}))
        s.cr = [(line(c['y']), hold(c['h']), c.get('up', .1), c.get('dn', .06), c.get('r', .004)) for c in q.get('crease', [])]; s.hc = [(line(c['x']), hold(c['h']), c.get('w', .08), c.get('r', .005)) for c in q.get('hood', [])]
        s.fe = [(line(c['y']), hold(c['h']), c.get('up', .05), c.get('dn', .05), c.get('r', .006)) for c in q.get('fcrease', [])]; s.re = [(line(c['y']), hold(c['h']), c.get('up', .05), c.get('dn', .05), c.get('r', .006)) for c in q.get('rcrease', [])]
    @staticmethod
    def ridge(d, up, dn, r): a = np.sqrt(d * d + r * r) - r; return np.exp(-a / np.where(d > 0, up, dn))
    def side(s, z, y):
        x = s.W(z) - s.tL(z) * np.clip((s.yL(z) - y) / s.hL(z), 0, 1.6) ** 2.2 - s.tU(z) * np.clip((y - s.yU(z)) / s.hU(z), 0, 1.7) ** 2.2
        for yc, h, a, b, r in s.cr: x = x + h(z) * s.ridge(y - yc(z), a, b, r)
        q = s.q
        for zw in (q['zf'], q['zr']): r = np.hypot(z - zw, y - q['yw']); fl = q.get('flare', (.012, .06)); R = q['arch']; x = x + fl[0] * np.exp(-(np.maximum(r - R - q.get('lip', .012), 0) / fl[1]) ** 2) * (1 if q.get('flat', 0) else 1)
        return x
    def H(s, z, x):
        y = s.top(z) - s.crown(z) * (x / .8) ** 2
        for xc, h, w, r in s.hc: y = y + h(z) * s.ridge(x - xc(z), w, w, r)
        return y
    def nose(s, x, y):
        a, p, x0 = s.pf[:3]; z = s.zf(y) - a * np.abs(x / x0) ** p
        for yc, h, u, d, r in s.fe: z = z + h(x) * s.ridge(y - yc(x), u, d, r)
        return z
    def tail(s, x, y):
        a, p, x0 = s.pr[:3]; z = s.zr(y) + a * np.abs(x / x0) ** p
        for yc, h, u, d, r in s.re: z = z - h(x) * s.ridge(y - yc(x), u, d, r)
        return z
    def G(s, z, y): q = s.q; yb, yt = line(q['yb'])(z), line(q['yt'])(z); t = (y - yb) / (yt - yb); return s.gb(z) + (s.gt(z) - s.gb(z)) * t + q.get('bulge', .02) * 4 * np.clip(t, -.2, 1.2) * (1 - np.clip(t, -.2, 1.2))
    def low(s, x, y, z, S=None, Hh=None, F=None, R=None):
        k = s.k; S = s.side(z, y) if S is None else S; Hh = s.H(z, x) if Hh is None else Hh; F = s.nose(x, y) if F is None else F; R = s.tail(x, y) if R is None else R
        a, p, x0 = s.pf[:3]; nf = 1 / np.sqrt(1 + (a * p / x0 * np.abs(x / x0) ** (p - 1)) ** 2 + slope(s.zf, y) ** 2); a, p, x0 = s.pr[:3]; nr = 1 / np.sqrt(1 + (a * p / x0 * np.abs(x / x0) ** (p - 1)) ** 2 + slope(s.zr, y) ** 2); nh = 1 / np.sqrt(1 + slope(s.top, z) ** 2)
        f = smax(x - S, (y - Hh) * nh, k['top']); f = smax(f, (z - F) * nf, np.where(y > s.q.get('ynose', .6), k['nose'], k['front']) if False else k['front']); f = smax(f, (R - z) * nr, k['rear']); return smax(f, s.bot(z) - y, k['bot'])
    def gh(s, x, y, z, G=None):
        q, k = s.q, s.k; G = s.G(z, y) if G is None else G; w = (z - s.ws(y) + q.get('cw', .16) * x * x) / np.sqrt(1 + slope(s.ws, y) ** 2 + (2 * q.get('cw', .16) * x) ** 2); r = (y - s.roof(z) + q.get('cr', .10) * x * x) / np.sqrt(1 + slope(s.roof, z) ** 2); b = (s.bl(y) + q.get('cb', .12) * x * x - z) / np.sqrt(1 + slope(s.bl, y) ** 2 + (2 * q.get('cb', .12) * x) ** 2)
        f = smax(smax(w, r, k['roof']), b, k['bl']); return np.maximum(smax(f, (x - G) * .96, k['side']), line(q['yb'])(z) - .14 - y)
    def f(s, x, y, z): return smin(s.low(x, y, z), s.gh(x, y, z), s.k['join'])
    def grad(s, P, h=.0015): x, y, z = P.T; return np.stack([s.f(x + h, y, z) - s.f(x - h, y, z), s.f(x, y + h, z) - s.f(x, y - h, z), s.f(x, y, z + h) - s.f(x, y, z - h)], 1) / (2 * h)
    def snap(s, P, n=3):
        mid = P[:, 0] <= 1e-6
        for _ in range(n): g = s.grad(P); g[mid, 0] = 0; P = P - g * (s.f(*P.T) / np.maximum(1e-6, (g * g).sum(1)))[:, None]; P[mid, 0] = 0; P[:, 0] = np.maximum(P[:, 0], 0)
        return P
    def normals(s, P): g = s.grad(P); g[P[:, 0] <= 1e-6, 0] = 0; return unit(g)
    def mesh(s, h=.016):
        q = s.q; x = np.arange(0, q['size'][0] + .06, h); y = np.arange(.02, q['size'][1] + .06, h); z = np.arange(-q['size'][2] - .06, q['size'][2] + .06, h); X, Y, Z = np.meshgrid(x, y, z, indexing='ij'); Zy, Yy = np.meshgrid(z, y); S, G = s.side(Zy, Yy)[None], s.G(Zy, Yy)[None]; Xz, Zx = np.meshgrid(x, z, indexing='ij'); Hh = s.H(Zx, Xz)[:, None]; Xy, Yx = np.meshgrid(x, y, indexing='ij'); F, R = s.nose(Xy, Yx)[:, :, None], s.tail(Xy, Yx)[:, :, None]
        V = smin(s.low(X, Y, Z, S, Hh, F, R), s.gh(X, Y, Z, G), s.k['join']); V = np.concatenate([V[1:2], V], 0); v, t, _, _ = marching_cubes(V.astype(np.float32), 0); v = v * h + [x[0] - h, y[0], z[0]]; return s.clip0(v, t)
    def clip0(s, v, t):
        """cut away what lies beyond the middle plane"""
        d = -v[:, 0]; d[np.abs(d) < 5e-4] = 0; M = Mesh(v, t, np.zeros(len(t), int)); M.cut(d); k = d.__len__(); keep = M.v[M.t].mean(1)[:, 0] > 0; M.t, M.g = M.t[keep], M.g[keep]; M.v[np.abs(M.v[:, 0]) < 1e-3, 0] = 0; M.tidy(); M.v = s.snap(M.v.astype(float)); return M
SEEN = dict(S=(1, 0, 0), X=(1, 0, 0), T=(0, 1, 0), F=(0, 0, 1), R=(0, 0, 1), A=(1 / 2 ** .5, 0, 1 / 2 ** .5), B=(1 / 2 ** .5, 0, -1 / 2 ** .5))
class Mesh:
    def __init__(s, v, t, g): s.v, s.t, s.g = np.asarray(v, float), np.asarray(t, int), np.asarray(g, int)
    def tidy(s): u, i = np.unique(s.t, return_inverse=True); s.v = s.v[u]; s.t = i.reshape(-1, 3)
    def cut(s, d, where=None, snap=None, eps=.12):
        """split the faces along d = 0 (d: one number per corner). snap: puts new corners onto the true surface. gives back d with the new corners"""
        d = d.copy(); T = s.t; E = np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]); a, b = d[E[:, 0]], d[E[:, 1]]; c = (a * b < 0); m = np.abs(a) + np.abs(b); w0 = E[c & (np.abs(a) < eps * m)][:, 0]; w1 = E[c & (np.abs(b) < eps * m)][:, 1]; d[w0] = 0; d[w1] = 0
        q = d[T]; mix = (q.min(1) < 0) & (q.max(1) > 0)
        if where is not None: mix &= where
        idx = np.nonzero(mix)[0]
        if not len(idx): return d
        ed = np.concatenate([T[idx][:, [0, 1]], T[idx][:, [1, 2]], T[idx][:, [2, 0]]]); ed.sort(1); c = d[ed[:, 0]] * d[ed[:, 1]] < 0; ue = np.unique(ed[c], axis=0); a, b = d[ue[:, 0]], d[ue[:, 1]]; w = (a / (a - b))[:, None]; nv = s.v[ue[:, 0]] * (1 - w) + s.v[ue[:, 1]] * w; nv = snap(nv) if snap else nv; base = len(s.v); s.v = np.concatenate([s.v, nv]); d = np.concatenate([d, np.zeros(len(nv))]); K = {(int(p), int(r)): base + i for i, (p, r) in enumerate(ue)}; out, og = [], []
        for i in idx:
            t = [int(x) for x in T[i]]; e = [d[x] for x in t]
            for r in range(3):
                if e[r] == 0 and e[(r + 1) % 3] * e[(r + 2) % 3] < 0: p, q_, r_ = t[r], t[(r + 1) % 3], t[(r + 2) % 3]; n = K[(min(q_, r_), max(q_, r_))]; out += [(p, q_, n), (p, n, r_)]; og += [s.g[i]] * 2; break
                if e[r] * e[(r + 1) % 3] < 0 and e[r] * e[(r + 2) % 3] < 0: p, q_, r_ = t[r], t[(r + 1) % 3], t[(r + 2) % 3]; n, m_ = K[(min(p, q_), max(p, q_))], K[(min(p, r_), max(p, r_))]; out += [(p, n, m_)] + ([(n, q_, r_), (n, r_, m_)] if np.sum((s.v[n] - s.v[r_]) ** 2) < np.sum((s.v[q_] - s.v[m_]) ** 2) else [(n, q_, m_), (q_, r_, m_)]); og += [s.g[i]] * 3; break
        keep = np.ones(len(T), bool); keep[idx] = False; s.t = np.concatenate([T[keep], np.array(out, int)]); s.g = np.concatenate([s.g[keep], np.array(og, int)]); return d
    def coarse(s, n, target, wt=None, err=1e30, wb=.6, wn=2e-3, wl=1e-7, lock=None, asp=None):
        T, G = s.t.astype(np.int32).copy(), s.g.astype(np.int32).copy(); P = np.ascontiguousarray(s.v); N = np.ascontiguousarray(n); w = None if wt is None else np.ascontiguousarray(wt.astype(float)); m = C.coarse(len(P), D(P), D(N), len(T), T.ctypes.data_as(ip), G.ctypes.data_as(ip), None if w is None else D(w), int(target), err, wb, wn, wl, None if lock is None else lock.astype(np.uint8).ctypes.data_as(up), None if asp is None else D(asp)); T, G = T[:m].copy(), G[:m].copy(); C.flips(len(P), D(P), D(N), m, T.ctypes.data_as(ip), G.ctypes.data_as(ip), 6); return Mesh(P, T, G)
def dist(u, v, poly, closed=True, along=False):
    q = np.ascontiguousarray(np.array(poly, float)); u, v = np.ascontiguousarray(u, float), np.ascontiguousarray(v, float); o, a = np.empty(len(u)), np.empty(len(u)); C.dist(len(u), D(u), D(v), len(q), D(q), int(closed), D(o), D(a)); return (o, a) if along else o
def round_(P, r=.03, n=6):
    """a polygon with round corners"""
    p = Polygon(P); p = p if p.is_valid else p.buffer(0); q = p.buffer(-r, quad_segs=n).buffer(2 * r, quad_segs=n).buffer(-r, quad_segs=n) if r else p; q = q if q.geom_type == 'Polygon' else max(q.geoms, key=lambda g: g.area); return np.array(q.exterior.coords)[:-1]
def grow(P, r, n=6): q = Polygon(P).buffer(r, quad_segs=n); q = q if q.geom_type == 'Polygon' else max(q.geoms, key=lambda g: g.area); return np.array(q.exterior.coords)[:-1]
def curve(P, n=8):
    """a smooth open or closed line through points"""
    P = np.array(P, float); t = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; f = CubicSpline(t, P, bc_type='natural') if len(P) > 2 else (lambda x: P[0] + (P[1] - P[0]) * (np.asarray(x) / t[-1])[:, None]); return f(np.linspace(0, t[-1], n * (len(P) - 1) + 1))
R2 = 2 ** .5
VIEW = {'S': (lambda p: (p[:, 2], p[:, 1]), lambda p, n: (np.abs(n[:, 0]) > .30) & (p[:, 0] > .3)), 'F': (lambda p: (p[:, 0], p[:, 1]), lambda p, n: (n[:, 2] > .15) & (p[:, 2] > 0)), 'R': (lambda p: (p[:, 0], p[:, 1]), lambda p, n: (n[:, 2] < -.05) & (p[:, 2] < 0)), 'T': (lambda p: (p[:, 0], p[:, 2]), lambda p, n: n[:, 1] > .2),
        'A': (lambda p: ((p[:, 0] - p[:, 2]) / R2, p[:, 1]), lambda p, n: (n[:, 2] + n[:, 0] > .02) & (p[:, 2] > 0)), 'B': (lambda p: ((p[:, 0] + p[:, 2]) / R2, p[:, 1]), lambda p, n: (n[:, 0] - n[:, 2] > .02) & (p[:, 2] < 0)), 'X': (lambda p: (p[:, 2], p[:, 1]), lambda p, n: p[:, 0] > .52), 'E': (lambda p: (p[:, 2], p[:, 1]), lambda p, n: np.ones(len(p), bool))}
# ---------- skins: color as seen, layer, kind, a, b, c (see 05_build.js). kind 4: b = how much of the glass one looks through ----------
SKIN = dict(paint=(255, 255, 255, 5, 3, 12, 70, 255), gloss=(9, 9, 10, 5, 3, 22, 0, 0), seal=(13, 13, 14, 5, 0, 0, 0, 0), plastic=(30, 30, 31, 5, 0, 0, 0, 0), gap=(52, 52, 52, 5, 3, 90, 1, 255), under=(17, 17, 17, 5, 0, 1, 0, 0), well=(12, 12, 12, 5, 0, 1, 0, 0), glass=(9, 12, 11, 5, 4, 0, 125, 0), tint=(5, 6, 6, 5, 4, 0, 60, 0), frit=(5, 5, 6, 5, 4, 0, 0, 0), chrome=(214, 216, 219, 5, 5, 64, 0, 0), satin=(150, 152, 155, 5, 5, 95, 0, 0), alloy=(176, 178, 181, 5, 3, 60, 170, 0), disc=(74, 75, 78, 5, 5, 130, 0, 0), alloyd=(64, 66, 69, 5, 3, 60, 110, 0), steel=(120, 122, 125, 5, 5, 120, 0, 0), rust=(92, 62, 44, 5, 0, 0, 0, 0), tire=(41, 40, 39, 5, 0, 1, 0, 0), tread=(37, 36, 35, 5, 0, 1, 0, 0), groove=(14, 14, 14, 5, 0, 1, 0, 0),
            lens=(120, 126, 130, 5, 4, 0, 190, 0), bulb=(255, 252, 240, 5, 5, 40, 0, 0), bowl=(205, 208, 212, 5, 5, 45, 0, 0), house=(134, 138, 144, 5, 3, 50, 170, 0), housel=(190, 193, 198, 5, 5, 60, 0, 0), box=(16, 16, 17, 5, 0, 1, 0, 0), back=(46, 47, 49, 5, 0, 0, 0, 0), rimfar=(98, 99, 101, 5, 3, 90, 60, 0), amber=(150, 58, 8, 5, 3, 30, 0, 0), red=(168, 10, 12, 5, 4, 0, 92, 0), redin=(150, 14, 14, 5, 3, 70, 120, 0), redd=(150, 9, 11, 5, 4, 0, 0, 0), white=(214, 216, 216, 5, 3, 40, 0, 0), plate=(172, 177, 182, 5, 3, 110, 0, 0), cloth=(62, 59, 56, 5, 0, 0, 0, 0), tan=(112, 98, 80, 5, 0, 0, 0, 0), dash=(28, 28, 30, 5, 0, 0, 0, 0), mirror=(112, 117, 122, 5, 5, 4, 0, 0), mesh=(8, 8, 9, 5, 0, 1, 0, 0), bed=(90, 88, 85, 5, 0, 0, 0, 0), lampf=(150, 154, 158, 5, 4, 0, 0, 0), far=(14, 17, 18, 5, 4, 0, 0, 0), lampd=(44, 47, 50, 5, 4, 0, 0, 0), wood=(150, 120, 80, 5, 0, 0, 0, 0), bedd=(68, 67, 64, 5, 0, 0, 0, 0), bedl=(120, 117, 111, 5, 0, 0, 0, 0), barrel=(70, 72, 76, 5, 3, 70, 120, 0), rear=(150, 152, 156, 5, 3, 50, 120, 0), redr=(86, 5, 7, 5, 4, 0, 0, 0))
SKIN['paint#'] = SKIN['paint']; NAMES = list(SKIN)
class Out:
    """what a car is made of: pieces with a part name and a skin"""
    def __init__(s): s.p = []
    def add(s, part, skin, v, n, t, both=False, ao=None):
        t = np.asarray(t, int).reshape(-1, 3); u, i = np.unique(t, return_inverse=True); v, n, t = np.asarray(v, float)[u], unit(np.asarray(n, float)[u]), i.reshape(-1, 3)
        if len(t): s.p.append((part.replace('*', 'L') if both else part, skin, v, n, t, ao))
        if both and len(t): s.p.append((part.replace('*', 'R'), skin, v * [-1, 1, 1], n * [-1, 1, 1], t[:, ::-1], ao))
    def tris(s): return sum(len(p[4]) for p in s.p)
    def move(s, f): s.p = [(a, b, *f(v, n), t, ao) for a, b, v, n, t, ao in s.p]; return s
    def join(s, o): s.p += o.p; return s
def flatn(v, t): return unit(np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]))
def facet(v, t): t = np.asarray(t, int).reshape(-1, 3); n = flatn(np.asarray(v, float), t); return np.asarray(v, float)[t].reshape(-1, 3), np.repeat(n, 3, 0), np.arange(len(t) * 3).reshape(-1, 3)
def grid(P, flip=False, wrap=False):
    """points [j][i] to a smooth skin; seen from outside, i runs to the right and j up"""
    P = np.asarray(P, float); nj, ni = P.shape[:2]; du = np.gradient(P, axis=1) if not wrap else np.concatenate([P[:, 1:2] - P[:, -2:-1], P[:, 2:] - P[:, :-2], P[:, 1:2] - P[:, -2:-1]], 1); dv = np.gradient(P, axis=0); n = np.cross(du, dv); l = np.linalg.norm(n, axis=2); bad = l < 1e-12
    if bad.any(): n[bad] = np.nan; m = np.nanmean(n, axis=1, keepdims=True); n = np.where(np.isnan(n), np.broadcast_to(m, n.shape), n)
    j, i = np.meshgrid(np.arange(nj - 1), np.arange(ni - 1), indexing='ij'); a = (j * ni + i).ravel(); t = np.concatenate([np.stack([a, a + 1, a + ni + 1], 1), np.stack([a, a + ni + 1, a + ni], 1)]); n = unit(np.nan_to_num(n).reshape(-1, 3)); return P.reshape(-1, 3), -n if flip else n, t[:, ::-1] if flip else t
def spin(prof, n, sharp=None):
    """turned around the x axis; prof: (along x, radius), going from the outer face (large x) backward. returns skin that faces away from the axis"""
    w = np.arange(n + 1) / n * 2 * np.pi; prof = np.array(prof, float); return grid(np.stack([np.stack([np.full(n + 1, a), np.cos(w) * r, np.sin(w) * r], 1) for a, r in prof]), flip=True, wrap=True)
def tube(P, r, n=6, cap=True):
    P = np.array(P, float); T = unit(np.gradient(P, axis=0)); N = np.array([0, 1, 0.]) if abs(T[0][1]) < .9 else np.array([1., 0, 0]); R = []; r = np.broadcast_to(r, len(P))
    for p, t, q in zip(P, T, r): N = unit(N - t * (N @ t)); B = np.cross(t, N); w = np.arange(n + 1) / n * 2 * np.pi; R.append(p + (np.cos(w)[:, None] * N + np.sin(w)[:, None] * B) * q)
    v, m, t = grid(np.array(R), wrap=True)
    if cap:
        for k, e in ((0, -1), (len(P) - 1, 1)): c = len(v); v = np.concatenate([v, R[k][:-1]]); m = np.concatenate([m, np.repeat([T[k] * e], n, 0)]); f = np.array([[c, c + i, c + i + 1] for i in range(1, n - 1)]); t = np.concatenate([t, f if e > 0 else f[:, ::-1]])
    return v, m, t
def soft(c, s, b=.02, rot=None, taper=None, flat=True):
    """a box with round edges, middle c, size s, 44 faces"""
    s = np.array(s, float) / 2; b = np.minimum(b, s * .95); V, N, id_ = [], [], {}
    for x in (-1, 1):
        for y in (-1, 1):
            for z in (-1, 1):
                for a in range(3): p = np.array([x, y, z]) * (s - b); p[a] = (x, y, z)[a] * s[a]; n = np.array([x, y, z]) * .18; n[a] = (x, y, z)[a]; id_[(x, y, z, a)] = len(V); V.append(p); N.append(n)
    T = []; q = lambda a, b, c, d: T.extend([(a, b, c), (a, c, d)])
    for a in range(3):
        b1, c1 = (a + 1) % 3, (a + 2) % 3
        for e in (-1, 1):
            k = []
            for u, w in ((-1, -1), (1, -1), (1, 1), (-1, 1)): g = [0, 0, 0]; g[a], g[b1], g[c1] = e, u, w; k.append(id_[(*g, a)])
            q(*(k if e > 0 else k[::-1]))
        for u in (-1, 1):
            for w in (-1, 1):
                k = []
                for e, o in ((-1, b1), (1, b1), (1, c1), (-1, c1)): g = [0, 0, 0]; g[a], g[b1], g[c1] = e, u, w; k.append(id_[(*g, o)])
                q(*(k if u * w < 0 else k[::-1]))
    for x in (-1, 1):
        for y in (-1, 1):
            for z in (-1, 1): k = [id_[(x, y, z, a)] for a in range(3)]; T.append(k if x * y * z > 0 else k[::-1])
    V, N, T = np.array(V), unit(np.array(N)), np.array(T)
    if taper is not None: V = taper(V)
    if rot is not None: V, N = V @ rot.T, N @ rot.T
    n = flatn(V, T); bad = (n * N[T].mean(1)).sum(1) < 0; T[bad] = T[bad][:, ::-1]; return V + np.array(c), N, T
rx = lambda a: np.array([[1, 0, 0], [0, np.cos(a), -np.sin(a)], [0, np.sin(a), np.cos(a)]]); ry = lambda a: np.array([[np.cos(a), 0, np.sin(a)], [0, 1, 0], [-np.sin(a), 0, np.cos(a)]]); rz = lambda a: np.array([[np.cos(a), -np.sin(a), 0], [np.sin(a), np.cos(a), 0], [0, 0, 1]])
# ---------- a wheel: axis along x, face toward +x, middle at 0 ----------
def wheel(R, w, rr, style, lv, skin='alloy'):
    o = Out(); h = w / 2; n = [26, 12, 8][lv]
    if lv == 2: o.add('wheel', 'tire', *spin([(h * .95, rr), (h, R * .97), (-h, R)], n)); v = np.array([[h * .9, 0, 0]] + [[h * .9, np.cos(a) * rr, np.sin(a) * rr] for a in np.arange(n) / n * 2 * np.pi]); o.add('wheel', 'rimfar', v, np.tile([1., 0, 0], (n + 1, 1)), [(0, i + 1, (i + 1) % n + 1) for i in range(n)]); return o
    if lv == 1: o.add('wheel', 'tire', *spin([(h * .84, rr), (h, (rr + R) / 2), (h * .9, R * .985), (-h * .9, R)], n)); o.add('wheel', 'back', *spin([(h * .3, .03), (h * .3, rr * .98)], n))
    else: s = R - rr; o.add('wheel', 'tire', *spin([(h * .82, rr + .003), (h * .97, rr + s * .28), (h * .985, rr + s * .70), (h * .82, R - .002)], n)); o.add('wheel', 'tread', *spin([(h * .82, R - .002), (h * .26, R)], n)); o.add('wheel', 'groove', *spin([(h * .26, R - .002), (h * .16, R - .002)], n)); o.add('wheel', 'tread', *spin([(h * .16, R), (-h * .9, R - .004)], n))
    inner = lambda pr, k, sk: o.add('wheel', sk, *(lambda v, m, t: (v, -m, t[:, ::-1]))(*spin(pr, k)))
    if style == 'steel' or style == 'cap':
        # a pressed steel wheel or a plastic cap with openings
        m = 10 if style == 'cap' else 8; f = h * .80; sk = 'alloy' if style == 'cap' else 'steel'; o.add('wheel', sk, *spin([(f, .004), (f + .004, rr * .20), (f - .004, rr * .30), (f - .016, rr * .60), (f - .010, rr * .84), (f + .008, rr * .97), (f - .002, rr + .004)] if lv == 0 else [(f, .004), (f - .012, rr * .5), (f, rr + .003)], n))
        for i in range(m):
            a = i / m * 2 * np.pi; c, s_ = np.cos(a), np.sin(a); q = [(rr * .66, -.030), (rr * .80, -.036), (rr * .80, .036), (rr * .66, .030)] if style == 'cap' else [(rr * .62, -.022), (rr * .76, -.026), (rr * .76, .026), (rr * .62, .022)]; v = np.array([[f - .008 + (.004 if lv else .002), c * r - s_ * t, s_ * r + c * t] for r, t in q]); o.add('wheel', 'groove', v, np.tile([1., 0, 0], (4, 1)), [(0, 1, 2), (0, 2, 3)])
        return o
    f = h * .74; NS, twin, wd = {'five': (5, 0, .40), 'twin': (5, 1, .23), 'ten': (10, 0, .185), 'six': (6, 0, .40), 'seven': (7, 0, .29), 'split': (8, 0, .23)}[style]
    if lv == 0:
        o.add('wheel', skin, *(lambda a: (a[0], a[1] * [-1, 1, 1] if a[1][:, 0].mean() < 0 else a[1], a[2]))(spin([(h * .80, rr - .022), (h * .87, rr - .012), (h * .82, rr + .005)], n))); inner([(h * .80, rr - .022), (-h * .5, rr - .034)], n, 'alloyd')
        o.add('wheel', 'disc', *spin([(h * .12, rr * .30), (h * .12, rr * .84)], 16)); o.add('wheel', 'box', *spin([(-h * .1, .02), (-h * .1, rr * .98)], 10)); o.add('wheel', 'box', *facet(np.array([[x, y, z] for x in (0, h * .14 + .035) for y in (-rr * .25, rr * .25) for z in (-.035, .035)]) @ rx(.55).T + rx(.55) @ [0, rr * .60, -rr * .30], [(4, 6, 7), (4, 7, 5), (2, 3, 7), (2, 7, 6), (1, 5, 7), (1, 7, 3), (0, 2, 6), (0, 6, 4)]))
        o.add('wheel', skin, *spin([(f + .006, .004), (f + .004, rr * .13), (f - .007, rr * .17), (f - .010, rr * .30)], 10))
    else: o.add('wheel', skin, *spin([(h * .80, rr * .88), (h * .86, rr * .95), (h * .82, rr + .004)], n)); o.add('wheel', skin, *spin([(f, .004), (f - .004, rr * .27)], 6))
    rows = [(.20, 1.30, -.010), (.55, .90, .000), (.93, 1.55, .008)] if lv == 0 else [(.2, 1.3, 0), (.92, 1.45, 0)]
    for i in range(NS):
        for j in ((-1, 1) if twin else (0,)):
            L = []
            for rho, wk, dx in rows:
                c0 = i / NS * 2 * np.pi + j * (.17 if twin else 0) * (.75 + .4 * rho); hw = wd * wk * rr * .5 * (.55 + .45 * rho if not twin else .8); r = rho * rr; e = np.array([np.cos(c0), np.sin(c0)]); t = np.array([-np.sin(c0), np.cos(c0)]); t_ = (-t, t); P = lambda s_, x: [x, *(e * r + t * s_)]
                L.append([P(-hw, f + dx - .032), P(-hw * .95, f + dx - .003), P(0, f + dx + .003), P(hw * .95, f + dx - .003), P(hw, f + dx - .032)] if lv == 0 else [P(-hw, f + dx), P(hw, f + dx)])
            L = np.array(L)
            for c, d in ([(1, 4), (0, 2), (3, 5)] if lv == 0 else [(0, 2)]): v, m, t = grid(L[:, c:d]); s_ = m[:, 0].mean() > -1e-9 if c == 1 or lv else (m @ [0, *t_[0 if c == 0 else 1]]).mean() > 0; o.add('wheel', skin if c == 1 or lv else 'alloyd', v, m if s_ else -m, t if s_ else t[:, ::-1])
    return o
# ---------- a car: cut, made coarse, fitted ----------
def cutbody(q, lv, M, B):
    """lines and areas drawn onto the skin. q['ops']: (what, view, outline, ...)"""
    M = Mesh(M.v.copy(), M.t.copy(), M.g.copy()); L = [('body', 'paint')]; ix = {L[0]: 0}
    def name(k):
        if k not in ix: ix[k] = len(L); L.append(k)
        return ix[k]
    def where(view): c = M.v[M.t].mean(1); n = unit(M.nn[M.t].mean(1)); return VIEW[view][1](c, n), c
    def split(d, view): w, _ = where(view); m = len(M.v); d = M.cut(d, w, B.snap); M.nn = np.concatenate([M.nn, B.normals(M.v[m:])]) if len(M.v) > m else M.nn; return d
    M.nn = B.normals(M.v); wide = [.0056, .0085, 0][lv]
    for op in q['ops']:
        what, view, P = op[:3]; o = op[3] if len(op) > 3 else {}
        if lv > o.get('lv', 2) or lv < o.get('from', 0): continue
        uv = VIEW[view][0]
        if what == 'fill':
            d = split(dist(*uv(M.v), P), view); w, c = where(view); inn = (d[M.t].sum(1) < 0) & w
            if 'x' in o: inn &= (c[:, 0] > o['x'][0]) & (c[:, 0] < o['x'][1])
            if 'z' in o: inn &= (c[:, 2] > o['z'][0]) & (c[:, 2] < o['z'][1])
            if 'y' in o: inn &= (c[:, 1] > o['y'][0]) & (c[:, 1] < o['y'][1])
            for g in np.unique(M.g[inn]):
                p, s = L[g]
                if 'only' in o and s not in o['only']: continue
                if 'not' in o and s in o['not']: continue
                M.g[inn & (M.g == g)] = name((o.get('part', p), o.get('skin', s)))
        elif what in ('gap', 'slit'):
            hw = o.get('w', wide) / 2; cl = what == 'gap'; f = lambda: dist(*uv(M.v), P, cl)
            slim = lambda n: hw * np.clip(np.abs(n @ np.array(SEEN[view])), .12, 1)   # as wide on the skin as on paper, also where the skin turns away
            if hw > 0: d = split(f() - slim(M.nn), view); d = split(f() + slim(M.nn), view)
            elif cl: d = split(f(), view)
            else: continue
            w, c = where(view); e = dist(*uv(c), P, cl, not cl); e, al = e if not cl else (e, None); hc = slim(unit(M.nn[M.t].mean(1))); band = w & (np.abs(e) < hc); inn = w & (e <= -hc) if cl else np.zeros(len(w), bool)
            if not cl: band &= (al > o.get('from_', 0)) & (al < o.get('to', 1))
            if 'z' in o: band &= (c[:, 2] > o['z'][0]) & (c[:, 2] < o['z'][1]); inn &= (c[:, 2] > o['z'][0]) & (c[:, 2] < o['z'][1])
            if 'y' in o: band &= (c[:, 1] > o['y'][0]) & (c[:, 1] < o['y'][1]); inn &= (c[:, 1] > o['y'][0]) & (c[:, 1] < o['y'][1])
            for g in np.unique(M.g[band | inn]):
                p, s = L[g]
                if 'not' in o and s in o['not']: continue
                M.g[band & (M.g == g)] = name((p, o.get('skin', 'gap')))
                if 'part' in o: M.g[inn & (M.g == g)] = name((o['part'], s))
        elif what == 'hole': d = split(dist(*uv(M.v), P), view); w, c = where(view); inn = (d[M.t].sum(1) < 0) & w; inn &= (c[:, 1] > o['y'][0]) & (c[:, 1] < o['y'][1]) if 'y' in o else True; M.t, M.g = M.t[~inn], M.g[~inn]
        elif what == 'edge':   # a line that must stay sharp: only cuts, both sides keep their skin
            if lv < 2: d = split(dist(*uv(M.v), P, False), view); w, c = where(view); e = dist(*uv(c), P, False); up_ = w & (e > 0); [M.g.__setitem__(up_ & (M.g == g), name((L[g][0] + "'", L[g][1]))) for g in np.unique(M.g[up_])]
        elif what == 'below': yb = P; d = split(M.v[:, 1] - yb(M.v[:, 2]), 'E'); w, c = where('E'); inn = c[:, 1] < yb(c[:, 2]); [M.g.__setitem__(inn & (M.g == g), name((L[g][0], o['skin']))) for g in np.unique(M.g[inn]) if 'only' not in o or L[g][1] in o['only']]
    return M, L
def edges(t):
    """open edges of a set of faces, in the direction of the faces"""
    e = np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]); k = np.sort(e, 1); _, i, c = np.unique(k, axis=0, return_index=True, return_counts=True); return e[i[c == 1]]
def skirt(v, t, off, drop=None):
    """walls from the edge of an area down to its moved copy"""
    e = edges(t); e = e if drop is None else e[~drop(v[e].mean(1))]; a, b = v[e[:, 0]], v[e[:, 1]]; c, d = a + off[e[:, 0]], b + off[e[:, 1]]; q = np.stack([a, b, d, c], 1); n = -unit(np.cross(q[:, 1] - q[:, 0], q[:, 3] - q[:, 0])); V = q.reshape(-1, 3); N = np.repeat(n, 4, 0); k = np.arange(len(e))[:, None] * 4; return V, N, np.concatenate([k + [0, 2, 1], k + [0, 3, 2]])
def car(q, lv, cache={}):
    key = q['name']
    if key not in cache: B = Body(q); cache[key] = (B, B.mesh(q.get('h', .017)))
    B, M0 = cache[key]; M, L = cutbody(q, lv, M0, B); c = M.v[M.t].mean(1); wt = np.array([dict(under=.25, gap=.6, house=.4, redin=.4, seal=.5, mesh=.3).get(L[g][1], 1) for g in M.g]); m = M.coarse(M.nn, q.get('faces', [2500, 700, 165])[lv] + 60 * (lv == 2), wt, err=[1e30, 1e30, 7e-3][lv], wb=[3., 2.5, 1.6][lv], wn=[4.5e-3, 1.5e-3, 4e-4][lv]); O = Out(); mid = lambda e: np.abs(e[:, 0]) < 2e-3
    for g in np.unique(m.g):
        part, skin = L[g]; part = part.rstrip("'"); t = m.t[m.g == g]; both = '*' in part; p = part
        if skin == 'none': continue
        put = lambda sk, v, n, t_, a=None: O.add(p if both else p, sk, v, n, t_, True, a)
        ins = q.get('inset', {}).get((part.replace('*', ''), skin)) or q.get('inset', {}).get(skin)
        if ins and lv < 2: deep, wall, front = ins; off = -M.nn * deep if np.isscalar(deep) else np.tile(np.array(deep, float), (len(M.v), 1)); put(skin, M.v + off, M.nn, t); put(wall, *skirt(M.v, t, off, mid)); front and put(front, M.v, M.nn, t)
        else: put(skin, M.v, M.nn, t)
    # wheel houses: a lip in the color of the car, then a dark barrel
    for zw, r, nm in ((q['zf'], q['arch'], 'F'), (q['zr'], q.get('archr', q['arch']), 'R')):
        if lv == 2: O.add('body', 'well', *(lambda V: (V, np.tile([1., 0, 0], (len(V), 1)), [(0, i, i + 1) for i in range(1, len(V) - 1)]))(np.array([[q['wellx'] + .16, q['yw'], zw]] + [[q['wellx'] + .16, q['yw'] + np.sin(a) * r * 1.04, zw + np.cos(a) * r * 1.04] for a in np.linspace(-.3, np.pi + .3, 7)])), True); continue
        out = q.get('archf', lambda z, y, r_: np.stack([z, y], 1)); e = edges(np.concatenate([m.t])); c = M.v[e].mean(1); P = q['arches'][nm]; near = (np.abs(dist(c[:, 2], c[:, 1], P)) < .02) & (c[:, 0] > q['wellx'] + .05); e = e[near]; a, b = M.v[e[:, 0]], M.v[e[:, 1]]; mv = lambda p: np.stack([p[:, 0] - .028, p[:, 1], p[:, 2]], 1); Q = np.stack([a, b, mv(b), mv(a)], 1); n = np.stack([np.zeros(len(e)), q['yw'] - c[near][:, 1], zw - c[near][:, 2]], 1); fl = np.array([[0, 1, 2], [0, 2, 3]]) if len(e) and (np.cross(Q[0, 1] - Q[0, 0], Q[0, 2] - Q[0, 0]) @ n[0]) > 0 else np.array([[0, 2, 1], [0, 3, 2]]); k = np.arange(len(e))[:, None, None] * 4 + fl[None]; O.add('body', q.get('lipskin', 'paint'), Q.reshape(-1, 3), np.repeat(unit(n), 4, 0), k.reshape(-1, 3), True)
        r2 = r + .010; a0 = np.arcsin(np.clip((float(B.bot(np.array([zw]))[0]) + .035 - q['yw']) / r2, -.95, .9)); ns = [14, 8][lv]; ang = np.linspace(a0, np.pi - a0, ns + 1); xs = [q['side0'](zw) - .012, q['wellx']]; ring = lambda x: np.array([[x, q['yw'] + np.sin(a) * r2 * q.get('archk', 1), zw + np.cos(a) * r2] for a in ang]); v, n, t = grid(np.array([ring(x) for x in xs])); s_ = (n[len(ang) // 2] @ [0, 1, 0]) > 0; O.add('body', 'well', v, -n if s_ else n, t[:, ::-1] if s_ else t, True); w = ring(xs[1]); O.add('body', 'well', np.concatenate([[[xs[1], q['yw'], zw]], w]), np.tile([1., 0, 0], (len(w) + 1, 1)), [(0, i + 1, i + 2) if (np.cross(w[i] - [xs[1], q['yw'], zw], w[i + 1] - [xs[1], q['yw'], zw])[0] > 0) else (0, i + 2, i + 1) for i in range(len(w) - 1)], True)
    for zw, nm in ((q['zf'], 'F'), (q['zr'], 'R')):
        for sd, S in ((1, 'L'), (-1, 'R')):
            W = wheel(q['tire'][0], q['tire'][1], q['tire'][2], q['rim'], lv, q.get('rimskin', 'alloy')); a = {'FL': .3, 'FR': 1.1, 'RL': 2.0, 'RR': .7}[nm + S]; st = q.get('steer', .06) * (nm == 'F'); r = ry(st) if sd > 0 else ry(np.pi + st); W.move(lambda v, n: (v @ rx(a).T @ r.T + [sd * q['track'], q['tire'][0], zw], n @ rx(a).T @ r.T)); W.p = [('wheel' + nm + S, *p[1:]) for p in W.p]; O.join(W)
    q['fit'](q, B, O, lv); O.B, O.M, O.lv = B, M0, lv; return O
def shade(O, floor=True, rays=192):
    """how much of the sky and of the lit ground each corner sees. the ground under the car is dark itself"""
    import embreex.rtcore_scene as rs; from embreex.mesh_construction import TriangleMesh
    V = np.concatenate([p[2] for p in O.p]); N = np.concatenate([p[3] for p in O.p]); S = np.concatenate([[p[1]] * len(p[2]) for p in O.p]); o = 0; T = []
    for p in O.p:
        if p[1] not in ('lens', 'glass', 'tint', 'red') and p[5] is None and not (p[1] == 'plate' or (len(O.p) and O.lv and p[0].startswith('mirror'))): T.append(p[4] + o)
        o += len(p[2])
    T = np.concatenate(T); sc = rs.EmbreeScene(); TriangleMesh(sc, V[T].astype(np.float32)); g = np.random.default_rng(1); i = np.arange(rays) + .5; ph = i * 2.399963; ct = np.sqrt(1 - i / rays); st = np.sqrt(i / rays); H = np.stack([np.cos(ph) * st, np.sin(ph) * st, ct], 1)
    def look(P, M, far=6.):
        a = np.where(np.abs(M[:, :1]) < .9, [[1., 0, 0]], [[0, 1., 0]]); t = unit(np.cross(a, M)); b = np.cross(M, t); w = g.random(len(P)) * 6.283; c, s = np.cos(w)[:, None], np.sin(w)[:, None]; t, b = t * c + b * s, b * c - t * s; dirs = (H[None, :, 0:1] * t[:, None] + H[None, :, 1:2] * b[:, None] + H[None, :, 2:3] * M[:, None]).reshape(-1, 3); org = np.repeat(P + M * .004, rays, 0); d = np.full(len(org), 1e9, np.float32); h = sc.run(org.astype(np.float32), dirs.astype(np.float32), query='DISTANCE'); return org, dirs, np.asarray(h)
    # the ground first: a picture of how open it lies
    ex = np.abs(V).max(0) + .7; gx, gz = np.arange(-ex[0], ex[0] + .01, .08), np.arange(-ex[2], ex[2] + .01, .08); X, Z = np.meshgrid(gx, gz); P = np.stack([X.ravel(), np.full(X.size, .002), Z.ravel()], 1); _, _, h = look(P, np.tile([0, 1., 0], (len(P), 1))); G = np.minimum(1, (h.reshape(-1, rays) > 5).mean(1)).reshape(X.shape); O.ground = (G, ex)
    org, dirs, h = look(V, N); open_ = (h > 5).astype(float); down = dirs[:, 1] < -.01; tt = np.where(down, -org[:, 1] / np.minimum(dirs[:, 1], -.01), 1e9); hitg = down & (tt < h); q = org + dirs * np.minimum(tt, 50)[:, None]; iz = np.clip(np.round((q[:, 2] + ex[2]) / .08).astype(int), 0, len(gz) - 1); ixx = np.clip(np.round((q[:, 0] + ex[0]) / .08).astype(int), 0, len(gx) - 1); inside = (np.abs(q[:, 0]) < ex[0]) & (np.abs(q[:, 2]) < ex[2]); open_ = np.where(hitg, np.where(inside, G[iz, ixx], 1), open_); ao = open_.reshape(-1, rays).mean(1); ao = ao ** .9; ao = np.where(np.isin(S, ['house', 'housel', 'bowl', 'bulb', 'redin']), np.maximum(ao, .8), ao); ao = np.where(S == 'paint#', np.maximum(ao, .74), ao); ao = np.where(np.isin(S, ['bed', 'bedd', 'bedl', 'rear', 'barrel']), np.maximum(ao, .5), ao); O.ao = ao; return O
MAP = dict(w=416, h=176, sw=352, sh=112, eh=88, z=3.04, y=2.0, x=1.08)   # one car in things.png: its side (above, sw x sh), the top (below it, sw wide), at the right front and rear (each eh high); z meters from the middle, y high, x to the side
def maps(q, B, M, ss=3):
    """which way the smooth solid faces, looked up from the side, from above, from the front and from behind: so that what the paint mirrors runs calmly over the panels and does not follow the triangles. Two numbers a point (their roots, finer near 0) and how open it lies: dark along the gaps between the panels"""
    import embreex.rtcore_scene as rs; from embreex.mesh_construction import TriangleMesh; from scipy.ndimage import distance_transform_edt
    m = MAP; V = np.concatenate([M.v, M.v * [-1, 1, 1]]); T = np.concatenate([M.t, M.t[:, ::-1] + len(M.v)]); sc = rs.EmbreeScene(); TriangleMesh(sc, V[T].astype(np.float32)); O = np.zeros((m['h'], m['w'], 3), np.uint8); at = lambda n: (np.arange(n * ss) + .5) / (n * ss)
    def view(w, h, org, d, two):
        a, b = np.meshgrid(at(w), at(h)); P = org(a.ravel(), b.ravel()).astype(float); t = np.asarray(sc.run(P.astype(np.float32), np.tile(np.array(d, np.float32), (len(P), 1)), query='DISTANCE')); ok = t < 50; Q = P[ok] + np.array(d) * t[ok][:, None]; Q[:, 0] = np.maximum(Q[:, 0], 1e-4); Q = B.snap(Q, 2); N = B.normals(np.where(Q[:, :1] < 1e-3, Q + [1e-3, 0, 0], Q)); dark = np.zeros(len(Q))
        for v, L, closed, o in q.get('lines', []):
            if o.get('skin', 'gap') not in ('gap', 'seal'): continue
            y, z = o.get('y', (0, 9)), o.get('z', (-9, 9)); on = VIEW[v][1](Q, N) & (Q[:, 1] > y[0]) & (Q[:, 1] < y[1]) & (Q[:, 2] > z[0]) & (Q[:, 2] < z[1]); e = np.abs(dist(*VIEW[v][0](Q), L, closed)) / np.clip(np.abs(N @ np.array(SEEN[v])), .3, 1); dark = np.maximum(dark, on * (.42 * np.exp(-(e / .006) ** 2) + .12 * np.exp(-(e / .028) ** 2)) * (.5 if o.get('skin') == 'seal' else 1))
        F = np.zeros((h * ss * w * ss, 4)); F[ok, :3] = N; F[ok, 3] = 1 - dark; k = ok.reshape(h * ss, w * ss); i = distance_transform_edt(~k, return_distances=False, return_indices=True); F = F.reshape(h * ss, w * ss, 4)[i[0], i[1]].reshape(h, ss, w, ss, 4).mean((1, 3)); n = unit(F[..., :3])[..., two]; e = np.sign(n) * np.sqrt(np.abs(n)); return np.dstack([np.round(e * 127) + 128, np.round(F[..., 3:] * 255)]).astype(np.uint8)
    c = lambda x, y, z: np.stack([np.broadcast_to(k, x.shape if np.ndim(x) else y.shape) for k in (x, y, z)], 1); X, Y, Z = m['x'], m['y'], m['z']
    O[:m['sh'], :m['sw']] = view(m['sw'], m['sh'], lambda a, b: np.stack([a * 0 + 1.6, b * Y, (a * 2 - 1) * Z], 1), (-1, 0, 0), [1, 2]); O[m['sh']:, :m['sw']] = view(m['sw'], m['h'] - m['sh'], lambda a, b: np.stack([b * X, a * 0 + 2.6, (a * 2 - 1) * Z], 1), (0, -1, 0), [0, 2])
    for k, sg in ((0, 1), (1, -1)): O[k * m['eh']:(k + 1) * m['eh'], m['sw']:] = view(m['w'] - m['sw'], m['eh'], lambda a, b: np.stack([a * X, b * Y, a * 0 + sg * 3.6], 1), (0, 0, -sg), [0, 1])
    return O
def pack(O):
    """equal corners once, faces sorted by part"""
    names = sorted({p[0] for p in O.p}); V, N, A, S, T, P = [], [], [], [], [], []; at = 0; vv = np.cumsum([0] + [len(p[2]) for p in O.p]); parts = {}
    for nm in names:
        st = sum(len(t) for t in T)
        for i, p in enumerate(O.p):
            if p[0] != nm: continue
            V.append(p[2]); N.append(p[3]); A.append(O.ao[vv[i]:vv[i + 1]]); S.append(np.full(len(p[2]), NAMES.index(p[1]))); T.append(p[4] + at); at += len(p[2])
        parts[nm] = [st * 3, (sum(len(t) for t in T) - st) * 3]
    V, N, A, S, T = [np.concatenate(x) for x in (V, N, A, S, T)]; d = np.zeros(len(V), np.dtype([('p', '<i2', 3), ('n', 'i1', 3), ('a', 'u1'), ('s', 'u1'), ('z', 'u1')])); d['p'] = np.round(np.clip(V, -3.99, 3.99) * 8192); d['n'] = np.round(N * 127); d['a'] = np.round(np.clip(A, 0, 1) * 255); d['s'] = S; H = V * np.where(V[:, :1] < 0, [[-1, 1, 1]], [[1, 1, 1]]); d['z'] = (np.abs(O.B.f(*H.T)) < .0016) & ((O.B.normals(H) * np.where(V[:, :1] < 0, [[-1, 1, 1]], [[1, 1, 1]]) * N).sum(1) > .985) & (N[:, 1] > -.6)
    pid = np.zeros(len(V), int); k = 0
    # the shade of near equal corners is evened out, then they become one
    key = np.stack([d['p'][:, 0], d['p'][:, 1], d['p'][:, 2], d['n'][:, 0], d['n'][:, 1], d['n'][:, 2], d['s'], d['z']], 1).astype(int); u, i, r = np.unique(key, axis=0, return_index=True, return_inverse=True); r = r.ravel(); a = np.bincount(r, A) / np.bincount(r); D_ = d[i]; D_['a'] = np.round(np.clip(a, 0, 1) * 255); T = r[T]; used, inv = np.unique(T, return_inverse=True); D_ = D_[used]; T = inv.reshape(-1, 3); order = np.full(len(D_), -1); c = 0
    fl = T.ravel(); _, fi = np.unique(fl, return_index=True); order[fl[np.sort(fi)]] = np.arange(len(D_)); E = np.empty_like(D_); E[order] = D_; return E.tobytes(), order[T].astype('<u2').tobytes(), len(E), len(T), parts
# ---------- all of it ----------
def main():
    out = pathlib.Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True); import things_cars; want = sys.argv[2:] or list(things_cars.CARS); old = json.loads((out / 'things.json').read_text()) if (out / 'things.json').exists() and sys.argv[2:] else dict(cars={}); blob = (out / 'things.bin').read_bytes() if old['cars'] else b''; data = {}; import cv2; names = list(things_cars.CARS); sheet = np.zeros((MAP['h'] * len(names), MAP['w'], 3), np.uint8)
    if old['cars'] and (out / 'things.png').exists(): was = cv2.imread(str(out / 'things.png')); sheet = was[..., ::-1].copy() if was is not None and was.shape == sheet.shape else sheet
    for k, c in old['cars'].items(): data[k] = (c, [(blob[l['v'][0]:l['v'][0] + l['v'][1] * 12], blob[l['i'][0]:l['i'][0] + l['i'][1] * 2]) for l in c['levels']], blob[c['ground'][0]:c['ground'][0] + c['ground'][1] * c['ground'][2]])
    for k in want:
        t0 = time.time(); q = things_cars.CARS[k](); lev, raw = [], []
        for lv in range(3):
            O = shade(car(q, lv), rays=[160, 128, 96][lv]); v, i, nv, nt, parts = pack(O); lev.append(dict(v=[0, nv], i=[0, nt * 3], parts=parts)); raw.append((v, i)); lv == 0 and data.__setitem__(k, [dict(size=[round(2 * float(np.abs(O.p[0][2][:, 0]).max()), 3)] + [round(float(x), 3) for x in (max(p[2][:, 1].max() for p in O.p), max(p[2][:, 2].max() for p in O.p) - min(p[2][:, 2].min() for p in O.p))], ground=[0, *O.ground[0].shape, *[round(float(x), 3) for x in O.ground[1]]]), None, np.round(np.clip(O.ground[0], 0, 1) * 255).astype(np.uint8).tobytes()])
        n = names.index(k); sheet[n * MAP['h']:(n + 1) * MAP['h']] = maps(q, O.B, O.M); data[k][0]['levels'] = lev; data[k][0]['map'] = n; data[k][1] = raw; print(k, 'triangles', [l['i'][1] // 3 for l in lev], 'corners', [l['v'][1] for l in lev], f'{time.time() - t0:.1f} s', flush=True)
    b = bytearray(); J = dict(skins=[list(SKIN[k]) for k in NAMES], names=NAMES, cars={})
    for k in [c for c in things_cars.CARS if c in data]:
        c, raw, g = data[k]
        for l, (v, i) in zip(c['levels'], raw): l['v'][0] = len(b); b += v; l['i'][0] = len(b); b += i; b += bytes(-len(b) % 4)
        c['ground'][0] = len(b); b += g; b += bytes(-len(b) % 4); J['cars'][k] = c
    J['map'] = MAP; J['bytes'] = len(b); png = cv2.imencode('.png', sheet[..., ::-1], [cv2.IMWRITE_PNG_COMPRESSION, 9])[1].tobytes(); (out / 'things.png').write_bytes(png); J['png'] = hashlib.sha1(png).hexdigest()[:8]; (out / 'things.bin.new').write_bytes(b); (out / 'things.json.new').write_text(json.dumps(J, separators=(',', ':'))); (out / 'things.bin.new').replace(out / 'things.bin'); (out / 'things.json.new').replace(out / 'things.json'); print('things.bin', len(b) // 1024, 'KB, things.json', (out / 'things.json').stat().st_size // 1024, 'KB, things.png', (out / 'things.png').stat().st_size // 1024, 'KB')
if __name__ == '__main__': main()
