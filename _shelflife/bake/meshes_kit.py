"""Mesh toolkit. Everything in centimetres, y up, front towards +z. See notes/MESHES.md for the format."""
import sys; sys.path.insert(0, '/home/claude/mpy')
import numpy as np, ctypes as C, math
from math import pi, sin, cos, tau, sqrt
import mapbox_earcut as earcut
_k = C.CDLL('/home/claude/mpy/libkit.so'); _mo = C.CDLL('/home/claude/mpy/libmeshopt.so'); _mo.meshopt_simplifyWithAttributes.restype = C.c_size_t; _mo.meshopt_simplifySloppy.restype = C.c_size_t; _mo.meshopt_optimizeVertexFetchRemap.restype = C.c_size_t
fp = lambda a: a.ctypes.data_as(C.c_void_p)
LABEL, C1, C2, C3, CLEAR, METAL, RUB, WOOD, CLOTH, SKIN, LENS, LIQ, WHITE, CARD, CLOTH3, SOIL, LEAF, CHROME = range(18)
LAYERS = ['apple_orange', 'lemon_avocado', 'tomato_pepper', 'potato_sweet', 'onion_garlic', 'carrot_cucumber', 'banana_mushroom', 'broccoli', 'lettuce', 'corn', 'pumpkin_melon', 'pineapple', 'grape_straw', 'meat', 'leafA', 'leafB', 'leafC', 'cloth', 'fleece', 'card', 'wood', 'woodend', 'soil', 'bark', 'grain', 'rope', 'paper', 'mesh', 'fur', 'metal']
LY = {n: i for i, n in enumerate(LAYERS)}
TILE = {'cloth': 12., 'fleece': 12., 'card': 40., 'wood': 60., 'woodend': 12., 'soil': 24., 'bark': 30., 'grain': 20., 'rope': 6., 'paper': 14., 'mesh': 4., 'fur': 9.}  # cm covered by one repeat
DEFLAY = {WOOD: 'wood', CLOTH: 'cloth', CLOTH3: 'cloth', CARD: 'card', SOIL: 'soil'}
SHAPES = {}
class NOW: BIG = False; TOL = 1.; L = 0; VAR = 0; FIN = 0  # the lod and the variation (0, 1, 2) being built
# how a surface takes the light, vertex byte 6: 0 as the material says, 1 crinkled film, 2 uncoated paper, 3 coated carton, 4 paper label on a hard thing, 5 foil, 6 rough moulded plastic, 7 polished
FILM, PAPER, CARTON, STICKER, FOIL, ROUGH, POLISH = 1, 2, 3, 4, 5, 6, 7
def shape(name, fam='none', dims=None, **kw):
    def deco(f): SHAPES[name] = dict(f=f, fam=fam, dims=dims, **kw); return f
    return deco
V = lambda *a: np.array(a, float)
def lerp(a, b, t): return a + (b - a) * t
def sstep(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def rng(s): return np.random.default_rng(s)

class M:
    def __init__(s): s.c = []; s.flame = s.lens = s.liq = None; s.pt = {}
    def add(s, P, T, uv=None, mat=C1, part=0, ao=1., lay=None, crease=40., N=None, tile=None, grain=None, rep=None, nob=False, fin=0):
        """nob: throws no shade on the rest. uv None + a layer: boxed projection at true scale. uv given with a tiling layer: uv in cm. uv given with a fruit layer or label: as is (0..1, u may run past 1)"""
        P = np.asarray(P, float).reshape(-1, 3); T = np.asarray(T, int).reshape(-1, 3)
        if len(T) == 0: return s
        mat = np.broadcast_to(np.asarray(mat), len(T)).copy(); part = np.broadcast_to(np.asarray(part), len(T)).copy(); ao = np.broadcast_to(np.asarray(ao, float), len(P)).copy()
        s.c.append(dict(P=P, T=T, uv=None if uv is None else np.asarray(uv, float).copy(), mat=mat, part=part, ao=ao, lay=lay, crease=crease, N=None if N is None else np.asarray(N, float).copy(), tile=tile, grain=grain, rep=rep, nob=nob, fin=fin)); return s
    def __iadd__(s, o): s.c += o.c; s.flame = s.flame or o.flame; s.lens = s.lens or o.lens; s.liq = s.liq or o.liq; s.pt = {**o.pt, **s.pt}; return s
    def copy(s): m = M(); m.c = [{k: (v.copy() if isinstance(v, np.ndarray) else v) for k, v in c.items()} for c in s.c]; return m
    def lin(s, A, t=(0, 0, 0)):
        A = np.asarray(A, float); flip = np.linalg.det(A) < 0; iA = np.linalg.inv(A).T
        for c in s.c:
            c['P'] = c['P'] @ A.T + np.asarray(t, float)
            if c['N'] is not None: n = c['N'] @ iA.T; c['N'] = n / (np.linalg.norm(n, axis=1, keepdims=True) + 1e-12)
            if flip: c['T'] = c['T'][:, ::-1]
        return s
    def mv(s, x=0, y=0, z=0): return s.lin(np.eye(3), (x, y, z))
    def sc(s, x, y=None, z=None): return s.lin(np.diag([x, x if y is None else y, x if z is None else z]))
    def rx(s, a): a = math.radians(a); return s.lin([[1, 0, 0], [0, cos(a), -sin(a)], [0, sin(a), cos(a)]])
    def ry(s, a): a = math.radians(a); return s.lin([[cos(a), 0, sin(a)], [0, 1, 0], [-sin(a), 0, cos(a)]])
    def rz(s, a): a = math.radians(a); return s.lin([[cos(a), -sin(a), 0], [sin(a), cos(a), 0], [0, 0, 1]])
    def warp(s, f):
        for c in s.c: c['P'] = f(c['P']); c['N'] = None
        return s
    def set(s, **kw):
        for c in s.c:
            for k, v in kw.items():
                if k in ('mat', 'part'): c[k][:] = v
                elif k == 'ao': c['ao'] *= v
                else: c[k] = v
        return s
    def tris(s): return sum(len(c['T']) for c in s.c)
    def box(s, skip2=True):
        Q = [c['P'][c['T'][(c['part'] != 2) if skip2 else slice(None)]].reshape(-1, 3) for c in s.c]; Q = np.concatenate(Q); return Q.min(0), Q.max(0)

def merge(*ms):
    m = M()
    for a in ms: m += a
    return m

# ---------- curves ----------
def fil(pts, n=3, closed=False):
    """polyline with rounded corners: points (x, y[, radius])"""
    pts = [tuple(p) + (0,) * (3 - len(p)) for p in pts]; out = []; N = len(pts)
    for i, (x, y, r) in enumerate(pts):
        p = V(x, y)
        if r <= 0 or n < 1 or (not closed and i in (0, N - 1)): out.append(p); continue
        a, b = V(*pts[i - 1][:2]), V(*pts[(i + 1) % N][:2]); da, db = a - p, b - p; la, lb = np.linalg.norm(da), np.linalg.norm(db)
        if la < 1e-9 or lb < 1e-9: out.append(p); continue
        da /= la; db /= lb; c = np.clip(da @ db, -1, 1); ang = math.acos(c)
        if ang > pi - .02 or ang < .02: out.append(p); continue
        t = min(r / math.tan(ang / 2), la * .499, lb * .499); r = t * math.tan(ang / 2); m = da + db; m /= np.linalg.norm(m); ce = p + m * (r / math.sin(ang / 2)); s, e = p + da * t - ce, p + db * t - ce
        a0 = math.atan2(s[1], s[0]); d = math.atan2(e[1], e[0]) - a0; d = (d + pi) % tau - pi
        for k in range(n + 1): q = a0 + d * k / n; out.append(ce + V(cos(q), sin(q)) * r)
    q = [out[0]]
    for p in out[1:]:
        if np.linalg.norm(p - q[-1]) > 1e-6: q.append(p)
    return np.array(q)
def spline(pts, n):
    """Catmull-Rom through points, n steps in all"""
    P = np.asarray(pts, float); k = len(P) - 1; E = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]]); t = np.linspace(0, k, n + 1); i = np.minimum(t.astype(int), k - 1); f = (t - i)[:, None]; a, b, c, d = E[i], E[i + 1], E[i + 2], E[i + 3]
    return .5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f ** 2 + (3 * b - a - 3 * c + d) * f ** 3)
def circ(r, n, y=0, a0=0): a = np.arange(n + 1) * tau / n + a0; return np.stack([r * np.sin(a), np.full(n + 1, float(y)), r * np.cos(a)], 1)

# ---------- grids ----------
def gridT(k, n, off=0):
    """k rows, n columns of points: up x across, faces u x v"""
    j, i = np.meshgrid(np.arange(k - 1), np.arange(n - 1), indexing='ij'); a = (j * n + i).ravel() + off; return np.stack([np.stack([a, a + 1, a + n + 1], 1), np.stack([a, a + n + 1, a + n], 1)], 1).reshape(-1, 3)
def grid(m, G, uv=None, mat=C1, **kw):
    """G rows x cols x 3, mat per row allowed"""
    k, n = G.shape[:2]; T = gridT(k, n); P = G.reshape(-1, 3); mt = np.asarray(mat)
    if mt.ndim: mt = np.repeat(mt, (n - 1) * 2)
    A = P[T]; ok = np.linalg.norm(np.cross(A[:, 1] - A[:, 0], A[:, 2] - A[:, 0]), axis=1) > 1e-9
    if mt.ndim: mt = mt[ok]
    pt = np.asarray(kw.pop('part', 0))
    if pt.ndim: pt = np.repeat(pt, (n - 1) * 2)[ok]
    return m.add(P, T[ok], None if uv is None else uv.reshape(-1, 2), mt, pt, **kw)
def lathe(prof, seg, mat=C1, label=None, mats=None, lay=None, tile=None, uvk=None, **kw):
    """prof (r, y) from the bottom middle, out, up. label (y0, y1): that band of the outside carries the print. mats: f(r, y, i) -> mat"""
    prof = np.asarray(prof, float)
    if label:
        for y in label:
            k = [i for i in range(len(prof) - 1) if (prof[i][1] - y) * (prof[i + 1][1] - y) < -1e-9 and prof[i + 1][1] > prof[i][1]]
            if k: i = k[0]; a, b = prof[i], prof[i + 1]; t = (y - a[1]) / (b[1] - a[1]); prof = np.insert(prof, i + 1, a + (b - a) * t, 0)
    mid = (prof[1:] + prof[:-1]) / 2; mt = np.full(len(mid), mat)
    if mats: mt = np.array([mats(r, y, i) for i, (r, y) in enumerate(mid)])
    if NOW.L and len(prof) > 5 and not any(isinstance(q, np.ndarray) for q in kw.values()):  # far away: fewer rings, never fewer sides
        cut = [0] + [i for i in range(1, len(mid)) if mt[i] != mt[i - 1] or (label and min(abs(prof[i][1] - y) for y in label) < 1e-6)] + [len(mid)]; tol = min(np.ptp(prof, axis=0).max() * (.009 if NOW.L == 1 else .03) * NOW.TOL, prof[:, 0].max() * (.03 if NOW.L == 1 else .1)); keep = set(cut)
        def rdp(i, j):
            if j - i < 2: return
            p, q = prof[i], prof[j]; e = q - p; n = np.linalg.norm(e); w = prof[i + 1:j] - p; t = np.clip(w @ e / max(n * n, 1e-9), 0, 1); d = np.linalg.norm(w - t[:, None] * e, axis=1); k = int(d.argmax())
            if d[k] > tol: k += i + 1; keep.add(k); rdp(i, k); rdp(k, j)
        for i, j in zip(cut[:-1], cut[1:]): rdp(i, j)
        K = sorted(keep); mt = mt[K[:-1]]; prof = prof[K]
    u = np.arange(seg + 1) / seg; a = (u - .25) * tau; G = np.stack([np.outer(prof[:, 0], np.sin(a)), np.repeat(prof[:, 1:2], seg + 1, 1), np.outer(prof[:, 0], np.cos(a))], 2); mid = (prof[1:] + prof[:-1]) / 2; up = np.diff(prof[:, 1])
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(prof, axis=0), axis=1))]; m = M(); U = np.repeat(u[None], len(prof), 0)
    if label:
        y0, y1 = label; on = (mid[:, 1] > y0) & (mid[:, 1] < y1) & (up > 1e-6); on &= mid[:, 0] > prof[:, 0].max() * .4; mt[on] = LABEL; v = np.clip((prof[:, 1] - y0) / (y1 - y0), 0, 1)
        return grid(m, G, np.stack([U, np.repeat(v[:, None], seg + 1, 1)], 2), mt, **kw)
    if lay in TILE or (lay is None and mat in DEFLAY): R = prof[:, 0].max(); uw = [U * tau * R, np.repeat(s[:, None], seg + 1, 1)]; return grid(m, G, np.stack(uw[::-1] if (lay or DEFLAY.get(mat)) in ('wood', 'bark') else uw, 2), mt, lay=lay or DEFLAY[mat], tile=tile, **kw)
    if lay: v0, v1 = uvk or (0, 1); return grid(m, G, np.stack([U, np.repeat((v0 + (v1 - v0) * s / s[-1])[:, None], seg + 1, 1)], 2), mt, lay=lay, **kw)
    return grid(m, G, None, mt, **kw)
def rr(w, d, r, nc=3, mid=True):
    """rounded rectangle from the middle of the left side through the front (+z): points (x, z) and their u"""
    r = min(r, w / 2 - 1e-4, d / 2 - 1e-4); hw, hd = w / 2 - r, d / 2 - r; P = [(-w / 2, 0)]
    for cx, cz, a0 in ((-hw, hd, -90), (hw, hd, 0), (hw, -hd, 90), (-hw, -hd, 180)):
        if a0 == 90: P.append((w / 2, 0))
        for k in range(nc + 1): a = math.radians(a0 + 90 * k / max(nc, 1)) if nc else math.radians(a0 + 45); P.append((cx + r * sin(a) * (1 if nc else 1.4142), cz + r * cos(a) * (1 if nc else 1.4142)))
        if a0 == -90 and mid: P.append((0, d / 2))
        if a0 == 90 and mid: P.append((0, -d / 2))
    P.append((-w / 2, 0)); P = np.array(P, float); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; return P, s / s[-1]
def sq(w, d, n, e=2.):
    """superellipse ring (x, z), u: even steps of angle from the left through the front"""
    u = np.arange(n + 1) / n; a = (u - .25) * tau; s, c = np.sin(a), np.cos(a); k = (np.abs(s) ** e + np.abs(c) ** e) ** (-1 / e); P = np.stack([s * k * w / 2, c * k * d / 2], 1); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; return P, L / L[-1]
def loft(rings, u=None, mat=C1, label=None, cap0=None, cap1=None, capmat=None, lay=None, uvk=None, **kw):
    """rings: list of (y or None, points n x 2 (x, z)) or n x 3. label (y0, y1)"""
    R = np.array([np.asarray(p, float) if np.asarray(p).shape[1] == 3 else np.stack([p[:, 0], np.full(len(p), float(y)), p[:, 1]], 1) for y, p in rings]); m = M(); k, n = R.shape[:2]; u = np.arange(n) / (n - 1) if u is None else u; mt = np.full(k - 1, mat) if np.ndim(mat) == 0 else np.asarray(mat).copy(); y = R[:, :, 1].mean(1); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(R, axis=0), axis=2).mean(1))]
    if label: y0, y1 = label; md = (y[1:] + y[:-1]) / 2; mt[(md > y0) & (md < y1) & (np.diff(y) > 1e-6)] = LABEL; v = np.clip((y - y0) / (y1 - y0), 0, 1); uv = np.stack([np.repeat(u[None], k, 0), np.repeat(v[:, None], n, 1)], 2); grid(m, R, uv, mt, **kw)
    elif lay in TILE or (lay is None and np.ndim(mat) == 0 and mat in DEFLAY): per = np.linalg.norm(np.diff(R[k // 2], axis=0), axis=1).sum(); uw = [np.repeat(u[None] * per, k, 0), np.repeat(s[:, None], n, 1)]; grid(m, R, np.stack(uw[::-1] if (lay or DEFLAY.get(int(mt[0]))) in ('wood', 'bark') else uw, 2), mt, lay=lay or DEFLAY[mat], **kw)
    elif lay: v0, v1 = uvk or (0, 1); grid(m, R, np.stack([np.repeat(u[None], k, 0), np.repeat((v0 + (v1 - v0) * s / s[-1])[:, None], n, 1)], 2), mt, lay=lay, **kw)
    else: grid(m, R, None, mt, **kw)
    kw.pop('crease', 0)
    for c, i, up in ((cap0, 0, False), (cap1, -1, True)):
        if c: m += capf(R[i], up, capmat if capmat is not None else (mt[i] if mt[i] != LABEL else C1), **kw)
    return m
def capf(ring, up=True, mat=C1, lay=None, dome=0, **kw):
    """flat lid over a convex ring (closed, first point repeated)"""
    P = ring[:-1] if np.allclose(ring[0], ring[-1]) else ring; n = len(P); c = P.mean(0) + V(0, dome, 0); i = np.arange(n); T = np.stack([i, (i + 1) % n, np.full(n, n)], 1); T = T if up else T[:, ::-1]; return M().add(np.vstack([P, c]), T, None, mat, lay=lay, **kw)
def frames(P, up=None, closed=False):
    P = np.asarray(P, float); T = np.gradient(P, axis=0) if not closed else np.roll(P, -1, 0) - np.roll(P, 1, 0)
    T /= np.linalg.norm(T, axis=1, keepdims=True) + 1e-12; a = V(*(up if up is not None else ((0, 1, 0) if abs(T[0][1]) < .9 else (0, 0, 1)))); N = []; n = a - T[0] * (a @ T[0]); n /= np.linalg.norm(n)
    for t in T: n = n - t * (n @ t); n /= np.linalg.norm(n) + 1e-12; N.append(n.copy())
    N = np.array(N); return T, N, np.cross(T, N)
def sweep(P, r, seg=8, mat=C1, caps='flat', closed=False, up=None, sec=None, lay=None, twist=0, tile=None, uvk=None, **kw):
    """tube along P. r: number, one per point, or (a, b) for an oval. sec: own cross-section n x 2 (normal, binormal), closed, counter-clockwise"""
    P = np.asarray(P, float); K = len(P); T, N, B = frames(P, up, closed)
    if isinstance(r, tuple): r = np.stack([np.broadcast_to(np.asarray(q, float), K) for q in r], 1)
    else: r = np.repeat(np.broadcast_to(np.asarray(r, float), K)[:, None], 2, 1)
    if sec is None: a = np.arange(seg + 1) * tau / seg; S = np.stack([np.cos(a), np.sin(a)], 1)
    else: S = np.vstack([sec, sec[:1]])
    G = []
    for i in range(K): a = twist * i / max(K - 1, 1); c, s = cos(a), sin(a); X = S[:, 0] * r[i, 0]; Y = S[:, 1] * r[i, 1]; G.append(P[i] + np.outer(X * c - Y * s, N[i]) + np.outer(X * s + Y * c, B[i]))
    G = np.array(G)
    if closed: G = np.vstack([G, G[:1]])
    L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(G.mean(1), axis=0), axis=1))]; per = np.linalg.norm(np.diff(G[len(G) // 2], axis=0), axis=1).sum(); n = G.shape[1]; w = np.linspace(0, 1, n); uv = None; m = M()
    if lay in TILE or (lay is None and np.ndim(mat) == 0 and mat in DEFLAY): lay = lay or DEFLAY[mat]; uv = np.stack([np.repeat(L[:, None], n, 1), np.repeat(w[None] * per, len(G), 0)], 2)
    elif lay: v0, v1 = uvk or (0, 1); uv = np.stack([np.repeat(w[None], len(G), 0), np.repeat((v0 + (v1 - v0) * L / L[-1])[:, None], n, 1)], 2)
    grid(m, G, uv, mat, lay=lay, tile=tile, **kw)
    if not closed and caps:
        for i, s in ((0, -1), (-1, 1)):
            R = G[i][:-1]; k = len(R); j = np.arange(k); cm = mat if np.ndim(mat) == 0 else np.asarray(mat)[i]
            if caps == 'round':
                c = G[i].mean(0); rad = np.linalg.norm(G[i] - c, axis=1).mean(); rows = [G[i]] + [c + (G[i] - c) * cos(q) + T[i] * s * rad * sin(q) for q in (pi / 6, pi / 3)] + [np.repeat((c + T[i] * s * rad)[None], n, 0)]; Q = np.array(rows if s > 0 else rows[::-1]); grid(m, Q, None if uv is None else np.zeros(Q.shape[:2] + (2,)) + uv[i][None], cm, lay=lay, tile=tile, **kw)
            else: c = R.mean(0); F = np.stack([j, (j + 1) % k, np.full(k, k)], 1); m.add(np.vstack([R, c]), F if s > 0 else F[:, ::-1], None if uv is None else np.vstack([uv[i][:-1], uv[i].mean(0)]), cm, lay=lay, tile=tile, **kw)
    return m
def rod(a, b, r, seg=8, mat=C1, caps='flat', n=1, **kw): a, b = V(*a), V(*b); return sweep([a + (b - a) * t for t in np.linspace(0, 1, n + 1)], r, seg, mat, caps, **kw)
def cyl(r, h, seg=16, mat=C1, bev=0, nb=1, y=0, **kw):
    """upright cylinder with bevelled rims, base at y"""
    b = min(bev, r * .5, h * .49); return lathe(fil([(0, y), (r, y, b), (r, y + h, b), (0, y + h)], nb if b else 0), seg, mat, **kw)
def rbox(w, h, d, r=.3, n=2, mat=C1, nc=None, y=0, box=False, r2=None, **kw):
    """box with rounded edges on its base at y. box=True: printed carton, uv of the box family. r2: rounding of top and bottom edges"""
    r = min(r, w * .499, d * .499); r2 = min(r if r2 is None else r2, h * .499); nc = n if nc is None else nc; Q = []
    for k in range(n + 1): a = pi / 2 * k / max(n, 1); Q.append((r2 * (1 - sin(a)), r2 * (1 - cos(a))))
    if not n: Q = [(0, 0)]
    rows = [(y + b, a) for a, b in Q] + [(y + h - b, a) for a, b in Q[::-1]]; R = []
    for yy, ins in rows: p, u = rr(w - 2 * ins, d - 2 * ins, max(r - ins, .001), nc, False); R.append((yy, p))
    lay = kw.pop('lay', None); m = loft(R, u, C1); top = [np.stack([q[:, 0], np.full(len(q), yy), q[:, 1]], 1) for yy, q in (R[0], R[-1])]
    P = m.c[0]['P']; T = m.c[0]['T']; c0, c1 = capf(top[0], False), capf(top[1], True); T = np.vstack([T, c0.c[0]['T'] + len(P), c1.c[0]['T'] + len(P) + len(c0.c[0]['P'])]); P = np.vstack([P, c0.c[0]['P'], c1.c[0]['P']]); m = M()
    if box: Q2, T2, uv = boxuv(P, T, w, h, d, y); return m.add(Q2, T2, uv, LABEL, **kw)
    return m.add(P, T, None, mat, lay=lay, **kw)
def facen(P, T): A = P[T]; n = np.cross(A[:, 1] - A[:, 0], A[:, 2] - A[:, 0]); return n / (np.linalg.norm(n, axis=1, keepdims=True) + 1e-12)
def boxuv(P, T, w, h, d, y=0):
    n = facen(P, T); a = np.abs(n) * V(1.05, .95, 1.1); k = a.argmax(1); Q = P[T].reshape(-1, 3); X, Y, Z = Q[:, 0] / w, (Q[:, 1] - y) / h, Q[:, 2] / d; ax = np.repeat(k, 3); s = np.repeat(np.sign(n[np.arange(len(n)), k]), 3); u = np.zeros(len(Q)); v = np.zeros(len(Q))
    f = (ax == 2) & (s > 0); u[f] = .4 * (X + .5)[f]; b = (ax == 2) & (s < 0); u[b] = .5 + .4 * (.5 - X)[b]; r = (ax == 0) & (s > 0); u[r] = .4 + .1 * (.5 - Z)[r]; l = (ax == 0) & (s < 0); u[l] = .9 + .1 * (.5 + Z)[l]; q = ax != 1; v[q] = .8 * Y[q]; t = (ax == 1) & (s > 0); u[t] = .4 * (X + .5)[t]; v[t] = .8 + .2 * (.5 - Z)[t]; t = (ax == 1) & (s < 0); u[t] = .4 * (X + .5)[t]; v[t] = .8 + .2 * (.5 + Z)[t]
    e = .002; lo = np.select([f, r, b, l], [0, .4, .5, .9], 0) + e; hi = np.select([f, r, b, l], [.4, .5, .9, 1.], .4) - e; u = np.clip(u, lo, hi); v = np.where(ax == 1, np.clip(v, .8 + e, 1 - e), np.clip(v, e, .8 - e)); return Q, np.arange(len(Q)).reshape(-1, 3), np.stack([u, v], 1)
def tri2(loops):
    P = np.vstack(loops); ends = np.cumsum([len(l) for l in loops]).astype(np.uint32); return P, earcut.triangulate_float64(np.asarray(P, np.float64), ends).reshape(-1, 3).astype(int)
def area2(L): x, y = L[:, 0], L[:, 1]; return .5 * np.sum(x * np.roll(y, -1) - np.roll(x, -1) * y)
def inset(L, r):
    """move a loop to its left (inwards when counter-clockwise)"""
    a, b = np.roll(L, 1, 0), np.roll(L, -1, 0); e0, e1 = L - a, b - L; e0 = e0 / (np.linalg.norm(e0, axis=1, keepdims=True) + 1e-12); e1 = e1 / (np.linalg.norm(e1, axis=1, keepdims=True) + 1e-12); n0, n1 = np.stack([-e0[:, 1], e0[:, 0]], 1), np.stack([-e1[:, 1], e1[:, 0]], 1); m = n0 + n1; k = np.maximum((m * n0).sum(1, keepdims=True), .5); return L + m / k * r
def plate(loops, t, bev=0, mat=C1, nb=1, back=True, **kw):
    """flat outline(s) in x, y pressed out along z (-t/2 .. t/2) with bevelled edges. First loop outside, others holes"""
    L = loops if isinstance(loops, (list, tuple)) and np.ndim(loops[0]) == 2 else [loops]; L = [np.asarray(l, float) for l in L]; L = [l if (area2(l) > 0) == (i == 0) else l[::-1] for i, l in enumerate(L)]; bev = min(bev, t * .499); P = []; T = []; off = 0; st = [(0, t / 2 - bev)] + ([(bev * (1 - cos(a)), t / 2 - bev + bev * sin(a)) for a in np.linspace(0, pi / 2, nb + 1)[1:]] if bev > 0 else [])
    lev = [(-z, i) for i, z in reversed(st)] + [(z, i) for i, z in st]
    for l in L:
        n = len(l)
        for z, i in lev: q = inset(l, i) if i else l; P.append(np.c_[q, np.full(n, z)])
        for k in range(len(lev) - 1): j = np.arange(n); a = off + k * n + j; b = off + k * n + (j + 1) % n; T += [np.stack([a, b, b + n], 1), np.stack([a, b + n, a + n], 1)]
        off += n * len(lev)
    I = [inset(l, bev) if bev else l for l in L]; Q, F = tri2(I); P.append(np.c_[Q, np.full(len(Q), t / 2)]); T.append(orient(Q, F) + off); off += len(Q)
    if back: P.append(np.c_[Q, np.full(len(Q), -t / 2)]); T.append(orient(Q, F)[:, ::-1] + off)
    return M().add(np.vstack(P), np.vstack(T), None, mat, **kw)
def orient(Q, F): A = Q[F]; s = (A[:, 1, 0] - A[:, 0, 0]) * (A[:, 2, 1] - A[:, 0, 1]) - (A[:, 1, 1] - A[:, 0, 1]) * (A[:, 2, 0] - A[:, 0, 0]); F = F.copy(); F[s < 0] = F[s < 0][:, ::-1]; return F
def ell(rx, ry, n, cx=0, cy=0, a0=0, a1=360): a = np.radians(np.linspace(a0, a1, n + 1)); a = a[:-1] if a1 - a0 >= 360 else a; return np.stack([cx + rx * np.cos(a), cy + ry * np.sin(a)], 1)
def ball(r, nu=16, nv=10, mat=C1, f=None, lay=None, uvk=(0, 1), **kw):
    """sphere grid; f(theta, phi, G) may push the points. phi 0 at the bottom"""
    r = V(r, r, r) if np.ndim(r) == 0 else V(*r); u = np.arange(nu + 1) / nu; ph = np.linspace(0, pi, nv + 1); A, F = np.meshgrid((u - .25) * tau, ph); G = np.stack([np.sin(F) * np.sin(A) * r[0], -np.cos(F) * r[1], np.sin(F) * np.cos(A) * r[2]], 2)
    if f is not None: G = f(A, F, G)
    G[0] = G[0].mean(0); G[-1] = G[-1].mean(0); G[:, -1] = G[:, 0]; uv = None
    if lay in TILE: uv = np.stack([np.repeat(u[None], nv + 1, 0) * tau * r[0], np.repeat(ph[:, None], nu + 1, 1) * r[1]], 2)
    elif lay: uv = np.stack([np.repeat(u[None], nv + 1, 0), uvk[0] + (uvk[1] - uvk[0]) * np.repeat(ph[:, None] / pi, nu + 1, 1)], 2)
    return grid(M(), G, uv, mat, lay=lay, **{'crease': 80, **kw})
def leafquad(P, uv, lay, mat=LEAF, both=True, crease=80, **kw):
    """grid of points rows x cols x 3 with uv: a leaf seen from both sides"""
    m = grid(M(), P, uv, mat, lay=lay, crease=crease, **kw)
    if both: c = m.copy(); c.c[0]['T'] = c.c[0]['T'][:, ::-1]; m += c
    return m

# ---------- noise ----------
def vnoise(P, s=0):
    """smooth value noise, -1 .. 1, P n x 3"""
    P = np.asarray(P, float); i = np.floor(P).astype(np.int64); f = P - i; f = f * f * f * (f * (f * 6 - 15) + 10); r = np.zeros(P.shape[:-1])
    for dx in (0, 1):
        for dy in (0, 1):
            for dz in (0, 1):
                h = ((i[..., 0] + dx) * 374761393 + (i[..., 1] + dy) * 668265263 + (i[..., 2] + dz) * 2147483647 + s * 1274126177) & 0xffffffff; h = ((h ^ (h >> 13)) * 1274126177) & 0xffffffff; h = (h ^ (h >> 16)) & 0xffffffff
                r = r + (h / 4294967296. * 2 - 1) * (f[..., 0] if dx else 1 - f[..., 0]) * (f[..., 1] if dy else 1 - f[..., 1]) * (f[..., 2] if dz else 1 - f[..., 2])
    return r
def fbm(P, o=4, s=0): P = np.asarray(P, float); return sum(vnoise(P * 2 ** k, s + k * 7) * .5 ** (k + 1) for k in range(o))

# ---------- solids from distance functions ----------
def smin(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h)
def smax(a, b, k): return -smin(-a, -b, k)
def dcap(p, a, b, r, r2=None): a, b = V(*a), V(*b); ab = b - a; t = np.clip(((p - a) @ ab) / (ab @ ab), 0, 1); return np.linalg.norm(p - a - t[..., None] * ab, axis=-1) - (r if r2 is None else r + (r2 - r) * t)
def dell(p, c, r): q = (p - V(*c)) / V(*r); k = np.linalg.norm(q, axis=-1); return (k - 1) * min(r)
def dbox(p, c, h, r=0): q = np.abs(p - V(*c)) - V(*h) + r; return np.linalg.norm(np.maximum(q, 0), axis=-1) + np.minimum(q.max(-1), 0) - r
def dcyl(p, c, r, hh, ax=1, e=0): q = p - V(*c); o = [i for i in range(3) if i != ax]; a = np.hypot(q[..., o[0]], q[..., o[1]]) - r + e; b = np.abs(q[..., ax]) - hh + e; return np.minimum(np.maximum(a, b), 0) + np.hypot(np.maximum(a, 0), np.maximum(b, 0)) - e
def dtor(p, c, R, r, ax=1): q = p - V(*c); o = [i for i in range(3) if i != ax]; return np.hypot(np.hypot(q[..., o[0]], q[..., o[1]]) - R, q[..., ax]) - r
def solid(f, lo, hi, res, tris, mat=C1, lay=None, crease=None, matf=None, uvf=None, **kw):
    """march f over a box, thin it out to about `tris`, normals from the function (or creased when crease is given)"""
    from skimage.measure import marching_cubes
    lo, hi = V(*lo), V(*hi); n = np.maximum(((hi - lo) / res).astype(int) + 2, 4); ax = [lo[i] + np.arange(n[i]) * res for i in range(3)]; G = np.stack(np.meshgrid(*ax, indexing='ij'), -1); D = f(G)
    for i in range(3): S = [slice(None)] * 3; S[i] = [0, -1]; D[tuple(S)] = np.maximum(D[tuple(S)], res * .1)
    P, T, _, _ = marching_cubes(D, 0); P = P * res + lo; A = P[T]; vol = np.einsum('ij,ij->i', A[:, 0], np.cross(A[:, 1], A[:, 2])).sum(); T = T if vol > 0 else T[:, ::-1]
    _, w = np.unique(np.round(P / res * 500), axis=0, return_inverse=True); w = w.reshape(-1); Q = np.zeros((w.max() + 1, 3)); Q[w] = P; P = Q; T = w[T]; T = T[(T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 0] != T[:, 2])]
    P, T = simp(P, T, tris); e = res * .4; N = np.stack([f(P + V(*[(e if j == i else 0) for j in range(3)])) - f(P - V(*[(e if j == i else 0) for j in range(3)])) for i in range(3)], 1); N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-9
    mt = matf(P[T].mean(1)) if matf else mat; return M().add(P, T, None if uvf is None else uvf(P), mt, N=None if crease else N, lay=lay, crease=crease or 60, **kw)
def simp(P, T, tris):
    if len(T) <= tris: return P, T
    s = np.ptp(P, axis=0).max(); T = simp_idx((P - P.min(0)) / s, T, tris, np.zeros((len(P), 1)), [0.], 0); k, j = np.unique(T, return_inverse=True); return P[k], j.reshape(-1, 3)

# ---------- what is in a clear vessel ----------
INSIDE = dict(bottle=(LIQ, 0), bottlewide=(LIQ, 0), bottlebig=(LIQ, 0), bottletall=(LIQ, 0), bottleround=(LIQ, 0), bottlepump=(LIQ, 0), spraybottle=(LIQ, None), jugclear=(LIQ, -.06), jarclear=(LIQ, 0), pitcher=(LIQ, -.1), bottlesmall=(C1, 0), jar=(None, 0), jarwide=(C1, 0))
q3 = lambda L, a, b, c: (a, b, c)[L]
def inside(m, w, L, mat, x0, y0, y1, k=.955):
    """a solid body inside the wall (part 8 = part 0, never simplified): the wall is measured by rays from the axis, rings all the way up so that liquid can be clamped to its level"""
    T = np.concatenate([c['P'][c['T'][c['part'] == 0]] for c in m.c]); n = q3(L, 24, 14, 8); a = np.arange(n) / n * tau; D = np.stack([np.sin(a), 0 * a, np.cos(a)], 1); R = []
    if x0 is None: q = T[np.abs(T[..., 1].mean(1) - y1 * .5) < y1 * .4].reshape(-1, 3); x0 = (q[:, 0].min() + q[:, 0].max()) / 2 / w
    O0 = V(x0 * w, 0, 0); E1, E2 = T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]; last = np.full(n, .5)
    t = q3(L, np.r_[0, .035, .09, np.linspace(.2, 1, 9)], np.array([0, .06, .3, .55, .78, 1.]), np.array([0, 1.])); ys = y0 + (y1 - y0) * t; ys[0] = max(y0, .12)
    for y in ys:
        s = O0 + V(0, y + 1e-4, 0) - T[:, 0]; Qv = np.cross(s, E1); r = np.full(n, np.inf)
        for i in range(n):
            h = np.cross(D[i], E2); de = (E1 * h).sum(1); ok = np.abs(de) > 1e-9; f = 1 / np.where(ok, de, 1); u = f * (s * h).sum(1); v = f * (Qv @ D[i]); d = f * (E2 * Qv).sum(1); hit = d[ok & (u > -1e-4) & (v > -1e-4) & (u + v < 1.0001) & (d > .05)]
            if len(hit): r[i] = hit.min()
        r = np.where(np.isfinite(r), r, last); r = np.minimum(r, np.median([np.roll(r, q) for q in range(-2, 3)], 0) * 1.03); r = np.minimum(r, last) if x0 == -.06 and y > ys[-1] * .6 else r; last = r; R.append(np.maximum(r * k - .04, .1))
    R[0] = R[0] * .9; P = np.array([O0 + D * r[:, None] + V(0, y, 0) for r, y in zip(R, ys)]); g = np.concatenate([P, P[:, :1]], 1); c0 = np.repeat((O0 + V(0, ys[0], 0))[None, None], n + 1, 1); c1 = np.repeat((O0 + V(0, ys[-1], 0))[None, None], n + 1, 1)
    return grid(M(), np.concatenate([c0, g, c1]), None, mat, part=8, crease=70)
def weld(P, T, N, A, lim):
    """corners that differ only a little in their normal become one vertex (a quarter less to store)"""
    k = np.concatenate([np.round(P * 16000), A], 1).astype(np.int64); _, g = np.unique(k, axis=0, return_inverse=True); g = g.reshape(-1); o = np.argsort(g, kind='stable'); m = np.empty(len(P), int); NN = []; keep = []; i = 0
    while i < len(o):
        j = i
        while j < len(o) and g[o[j]] == g[o[i]]: j += 1
        cl = []
        for v in o[i:j]:
            for c in cl:
                if N[v] @ c[0] > lim: c[1] += N[v]; m[v] = c[2]; break
            else: cl.append([N[v], N[v].copy(), len(keep)]); m[v] = len(keep); keep.append(v)
        NN += [c[1] / np.linalg.norm(c[1]) for c in cl]; i = j
    return m[T], np.array(NN).reshape(-1, 3), np.array(keep, int)
# ---------- finishing ----------
VT = np.dtype([('p', '<i2', 3), ('s', '<i2'), ('n', 'i1', 3), ('mat', 'u1'), ('uv', '<u2', 2), ('ao', 'u1'), ('part', 'u1'), ('lay', 'u1'), ('rep', 'u1')])
def bake(m, dims, lim=None, rays=40):
    """-> vertices (structured, 20 bytes), indices, facts. dims (w, h, d) cm: the box is fitted to it exactly"""
    lo, hi = m.box(); ce = (lo + hi) / 2; ex = np.maximum(hi - lo, 1e-6); fit = np.array(dims) / ex; Pa, Na, UV, MT, PT, AO, LA, RE, FI = [], [], [], [], [], [], [], [], []; blk = []
    for c in m.c:
        P = (c['P'] - V(ce[0], lo[1], ce[2])) * fit; T = c['T']; A_ = P[T]; ok_ = np.linalg.norm(np.cross(A_[:, 1] - A_[:, 0], A_[:, 2] - A_[:, 0]), axis=1) > 1e-6
        if not ok_.any(): continue
        if not ok_.all(): c = {**c, 'T': T[ok_], 'mat': c['mat'][ok_], 'part': c['part'][ok_]}; T = c['T']
        nt = len(T); q = P[T].reshape(-1, 3)
        if not c.get('nob'): k_ = ~np.isin(c['mat'], (CLEAR, LIQ, LENS)); blk.append((q.reshape(-1, 9)[k_], c['part'][k_]))
        if c['N'] is None: _, w = np.unique(np.round(q, 4), axis=0, return_inverse=True); w = w.reshape(-1); nw = w.max() + 1; WP = np.zeros((nw, 3), np.float32); WP[w] = q; W = w.astype(np.int32); cc = np.full(nt, cos(math.radians(c['crease'])), np.float32); N = np.zeros((nt * 3, 3), np.float32); _k.corners(fp(W), nt, int(nw), fp(WP), fp(cc), fp(N))
        else: N = (c['N'] / fit)[T].reshape(-1, 3); N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-12
        w0 = np.linalg.norm(N, axis=1) < .9
        if w0.any(): N = N.copy(); N[w0] = np.repeat(facen(P, T), 3, 0)[w0]
        mat, part, lay, uv = c['mat'], c['part'], c['lay'], c['uv']; lay = lay or (DEFLAY.get(int(mat[0])) if (mat == mat[0]).all() else None); L = np.full(nt, 255); rep = np.ones(nt)
        if lay:
            tile = c['tile'] or TILE.get(lay)
            if tile:
                if uv is None:
                    n = np.abs(facen(P, T)); ax = n.argmax(1); g = c['grain'] if c['grain'] is not None else int(np.argmax(P.max(0) - P.min(0))); o = np.array([[(1, 2), (0, 2), (0, 1)][a] for a in ax]); fl = o[:, 1] == g; o[fl] = o[fl][:, ::-1]; Q = P[T]; r_ = np.arange(nt); uv3 = np.stack([Q[r_, :, o[:, 0]], Q[r_, :, o[:, 1]]], 2); L[:] = LY[lay]; tl = np.full(nt, tile)
                    if lay in ('wood', 'bark'): e = ax == g; L[e] = LY['woodend']; tl[e] = TILE['woodend']
                    uv3 = uv3 / tl[:, None, None]
                else: uv3 = uv[T] / tile; L[:] = LY[lay]
                uv3 = uv3 - np.floor(uv3.reshape(-1, 2).min(0))
            else: uv3 = uv[T] if uv is not None else np.zeros((nt, 3, 2)); L[:] = LY[lay]; uv3 = uv3 - np.minimum(0, np.floor(uv3.reshape(-1, 2).min(0) + 1e-6))
            R = min(max(1, int(np.ceil(uv3.max() - 1e-6))), 255); rep[:] = R; uv3 = uv3 / R; L[mat == LABEL] = 255
        else: uv3 = uv[T] if uv is not None else np.zeros((nt, 3, 2))
        Pa.append(q); Na.append(N); UV.append(uv3.reshape(-1, 2)); MT.append(np.repeat(mat, 3)); PT.append(np.repeat(part, 3)); AO.append(c['ao'][T].reshape(-1)); LA.append(np.repeat(L, 3)); RE.append(np.repeat(rep, 3)); fi = c.get('fin') or 0; FI.append(np.repeat(np.where(mat == LABEL, fi or NOW.FIN, fi), 3))
    P, N, UV, MT, PT, AO, LA, RE, FI = map(np.concatenate, (Pa, Na, UV, MT, PT, AO, LA, RE, FI)); D = np.array(dims, float)
    key = np.concatenate([np.round(P / D * 16000), np.round(N * 60), np.round(UV * 8000), MT[:, None], PT[:, None], LA[:, None], RE[:, None], FI[:, None], np.round(AO * 20)[:, None]], 1).astype(np.int32); _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); T = inv.reshape(-1, 3); T = T[(T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 0] != T[:, 2])]; P, N, UV, MT, PT, AO, LA, RE, FI = [a[first] for a in (P, N, UV, MT, PT, AO, LA, RE, FI)]
    def thin(T, lim):
        """fewer triangles of T, about lim"""
        if len(T) <= lim: return T
        s = D.max(); at = np.c_[N * .5, UV, (MT * 3.7 % 5) * .5, PT * 1.]; wt = [.3, .3, .3, 1.2, 1.2, .4, .4] if lim > 500 else [.12, .12, .12, 1.2, 1.2, .4, .4]
        best = None; ar = None
        for th in (0, .0005, .001, .002, .004, .008, .015, .03, .06, .1):  # when loose bits stop it, leave the smallest out
            if th == 0: Tk = T
            else:
                if ar is None: A = P[T]; ar = np.linalg.norm(np.cross(A[:, 1] - A[:, 0], A[:, 2] - A[:, 0]), axis=1); ci = pieces(P, T); sz = np.bincount(ci, ar)
                Tk = T[sz[ci] >= th * ar.sum()]
                if len(Tk) < 8: break
            for opt in (0, 32) if lim < 500 else (0,):
                R = simp_idx(P / s, Tk, lim, at, wt, opt); q = abs(math.log(max(len(R), 1) / lim)) + (1 if len(R) < 4 else 0) + th
                if best is None or q < best[0] - .02: best = (q, R)
            if len(best[1]) <= lim * (1.25 if (PT[T[0, 0]] != 2) else 1.7): break
        return best[1]
    if lim:
        if NOW.VAR: T = T[PT[T[:, 0]] != 2]
        q8 = PT[T[:, 0]] == 8; TK = T[q8]; T = T[~q8]; q2 = PT[T[:, 0]] == 2; T3 = np.vstack([TK, thin(T[~q2], lim), thin(T[q2], int(lim * .5) if lim < 600 else 1000 if NOW.BIG else 640)]) if lim > 120 else np.vstack([TK, thin(T[~q2], lim)])
        k, j = np.unique(T3, return_inverse=True); T = j.reshape(-1, 3); P, N, UV, MT, PT, AO, LA, RE, FI = [a[k] for a in (P, N, UV, MT, PT, AO, LA, RE, FI)]
    PT = np.where(PT == 8, 0, PT)
    T, N, vk = weld(P / D, T, N, np.concatenate([np.round(UV * 4000), MT[:, None], PT[:, None], LA[:, None], RE[:, None], FI[:, None], np.round(AO * 10)[:, None]], 1), cos(math.radians((25, 38, 45)[NOW.L]))); P, UV, MT, PT, AO, LA, RE, FI = [a[vk] for a in (P, UV, MT, PT, AO, LA, RE, FI)]
    ao = np.ones(len(P), np.float32); BT = np.concatenate([b[0] for b in blk]) if blk else np.zeros((0, 9)); tp = np.concatenate([b[1] for b in blk]) if blk else np.zeros(0); far = float(np.clip(D.max() * .5, 3, 40)); eps = float(D.max() * .002 + .01)
    for vs, bl in ((PT != 2, tp != 2), (PT == 2, tp != 1)):
        if vs.any() and bl.any(): Q = np.ascontiguousarray(P[vs], np.float32); NN = np.ascontiguousarray(N[vs], np.float32); B = np.ascontiguousarray(BT[bl], np.float32); o = np.zeros(len(Q), np.float32); _k.ao(fp(Q), fp(NN), len(Q), fp(B), len(B), C.c_float(far), rays, C.c_float(eps), fp(o)); ao[vs] = o
    ao = np.where(MT == LEAF, .5 + .5 * ao, ao); ao = np.clip(ao * 1.06, .12, 1) * AO; q2 = PT[T[:, 0]] == 2; O = []
    for Tq in (T[~q2], T[q2]):  # what shows only when open comes last: md['nc'] indices draw the closed thing
        if len(Tq): I = np.ascontiguousarray(Tq.reshape(-1), np.uint32); o_ = np.zeros_like(I); _mo.meshopt_optimizeVertexCache(fp(o_), fp(I), C.c_size_t(len(I)), C.c_size_t(len(P))); O.append(o_)
    O = np.concatenate(O); nc = int((~q2).sum()) * 3; rm = np.zeros(len(P), np.uint32); nu = _mo.meshopt_optimizeVertexFetchRemap(fp(rm), fp(O), C.c_size_t(len(O)), C.c_size_t(len(P))); O = rm[O]
    X = np.zeros(nu, dtype=VT); ok = rm != 0xffffffff; r = rm[ok]; q = P / D; q[:, 1] = np.clip(q[:, 1], 0, 1)
    X['p'][r] = np.round(np.clip(q[ok], -1, 1) * 32767); X['n'][r] = np.round(np.clip(N[ok], -1, 1) * 127); X['mat'][r] = MT[ok]; X['uv'][r] = np.round(np.clip(UV[ok], 0, 1) * 65535); X['ao'][r] = np.round(np.clip(ao[ok], 0, 1) * 255); X['part'][r] = PT[ok]; X['lay'][r] = LA[ok]; X['rep'][r] = RE[ok]; X['s'][r] = FI[ok]
    assert nu < 65535; tr = lambda p: None if p is None else [round(float(v), 4) for v in ((V(*p) - V(ce[0], lo[1], ce[2])) * fit / D)]
    return X, O.astype('<u2'), dict(nc=nc, flame=tr(m.flame), lens=tr(m.lens), pt={k: tr(v) for k, v in m.pt.items()}, liq=None if m.liq is None else [round(float((y - lo[1]) / ex[1]), 4) for y in m.liq], off=[round(float(v), 2) for v in fit])
def simp_idx(P, T, tris, attr, w, opt):
    if len(T) <= tris: return np.asarray(T)
    P4 = np.ascontiguousarray(P, np.float32); I = np.ascontiguousarray(T.reshape(-1), np.uint32); D = np.zeros_like(I); A = np.ascontiguousarray(attr, np.float32); W = np.asarray(w, np.float32); e = C.c_float()
    n = _mo.meshopt_simplifyWithAttributes(fp(D), fp(I), C.c_size_t(len(I)), fp(P4), C.c_size_t(len(P4)), C.c_size_t(12), fp(A), C.c_size_t(4 * A.shape[1]), fp(W), C.c_size_t(A.shape[1]), None, C.c_size_t(int(tris) * 3), C.c_float(1e9), C.c_uint(opt), C.byref(e)); return D[:n].astype(int).reshape(-1, 3)
def pieces(P, T):
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    _, w = np.unique(np.round(P, 3), axis=0, return_inverse=True); W = w.reshape(-1)[T]; n = W.max() + 1; g = coo_matrix((np.ones(len(W) * 2), (np.r_[W[:, 0], W[:, 1]], np.r_[W[:, 1], W[:, 2]])), (n, n)); return connected_components(g, False)[1][W[:, 0]]
def sloppy(P, T, tris):
    P4 = np.ascontiguousarray(P, np.float32); I = np.ascontiguousarray(T.reshape(-1), np.uint32); D = np.zeros_like(I); e = C.c_float(); n = _mo.meshopt_simplifySloppy(fp(D), fp(I), C.c_size_t(len(I)), fp(P4), C.c_size_t(len(P4)), C.c_size_t(12), None, C.c_size_t(int(tris) * 3), C.c_float(1e9), C.byref(e)); return D[:n].astype(int).reshape(-1, 3)
