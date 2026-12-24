"""Mesh building blocks. Everything is a list of patches; a patch is a piece of surface with its own flat chart (in metres).
Axes are the game's: x right, y up, z toward the player. No Blender in here."""
import bpy, numpy as np, math      # bpy only for mathutils
from mathutils.geometry import tessellate_polygon
from mathutils import Vector
from scipy.spatial import Delaunay
from scipy import ndimage as ndi

RNG = np.random.default_rng(1763)

class Patch:
    """P points, N normals, UV chart coordinates in metres, F triangles, w h chart size.
    mat: name of the Cycles material. rt: (metal, gloss, detail kind) for the game's shader. gv: the grain runs along v.
    hi: a finer version of the same patch, used only for baking (same chart). K: per point (cavity, height, mask, random)."""
    def __init__(s, P, N, UV, F, w, h, mat='walnut', rt=(0, .3, 0), dens=1., gv=False, col=(1, 1, 1), hi=None, W=None, K=None):
        s.P = np.asarray(P, np.float64).reshape(-1, 3); s.N = np.asarray(N, np.float64).reshape(-1, 3); s.UV = np.asarray(UV, np.float64).reshape(-1, 2); s.F = np.asarray(F, np.int64).reshape(-1, 3)
        s.w = float(w); s.h = float(h); s.mat = mat; s.rt = tuple(rt); s.dens = dens; s.gv = gv; s.col = tuple(col); s.hi = hi; s.W = W; s.K = K; s.part = 0; s.leg = 0.; s.share = None; s.rnd = float(RNG.random()); s.extra = None; s.holes = []; s.lo = True; s.tag = ''
    def copy(s):
        o = Patch.__new__(Patch); o.__dict__.update(s.__dict__)
        for k in ('P', 'N', 'UV', 'F'): setattr(o, k, getattr(s, k).copy())
        o.W = None if s.W is None else s.W.copy(); o.K = None if s.K is None else s.K.copy(); o.hi = None if s.hi is None else s.hi.copy(); o.rnd = float(RNG.random()); return o

def nrm(v):
    v = np.asarray(v, float); return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)

# ---------- moving things ----------
def each(ps, fn):
    for p in ps:
        fn(p)
        if p.hi is not None: fn(p.hi)
    return ps
def move(ps, x=0, y=0, z=0):
    d = np.array([x, y, z], float)
    def f(p): p.P = p.P + d
    return each(ps, f)
def mat3(ps, M):
    """rotate or mirror; a mirror also turns the triangles round"""
    M = np.asarray(M, float); d = np.linalg.det(M); Ni = np.linalg.inv(M).T
    def f(p):
        p.P = p.P @ M.T; p.N = nrm(p.N @ Ni.T)
        if d < 0: p.F = p.F[:, ::-1].copy()
    return each(ps, f)
def rotx(a): c, s = math.cos(a), math.sin(a); return np.array([[1, 0, 0], [0, c, -s], [0, s, c]])
def roty(a): c, s = math.cos(a), math.sin(a); return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])
def rotz(a): c, s = math.cos(a), math.sin(a); return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]])
def rot(ps, axis, a): return mat3(ps, {'x': rotx, 'y': roty, 'z': rotz}[axis](a))
def axes(ps, X, Y, Z):
    """local x, y, z go to these directions"""
    return mat3(ps, np.array([X, Y, Z], float).T)
def scale(ps, k): return mat3(ps, np.diag([k, k, k]) if np.isscalar(k) else np.diag(k))
def clone(ps): return [p.copy() for p in ps]
def mirror(ps): return mat3(clone(ps), np.diag([-1., 1, 1]))
def put(ps, **k):
    for p in ps:
        for a, b in k.items(): setattr(p, a, b)
        if p.hi is not None:
            for a, b in k.items():
                if a in ('mat', 'col', 'rnd'): setattr(p.hi, a, b)
    return ps
def shared(ps, key):
    """all copies of this thing use one place in the picture"""
    for i, p in enumerate(ps): p.share = (key, i)
    return ps
def wood(ps, axis='x', same=True):
    """freeze the solid-wood coordinates now, before the piece is moved into place. axis = grain direction"""
    o = RNG.uniform(-40, 40, 3); q = {'x': [0, 1, 2], 'y': [1, 2, 0], 'z': [2, 0, 1]}[axis]
    def f(p): p.W = p.P[:, q] + o
    return each(ps, f)
def bounds(ps): a = np.concatenate([p.P for p in ps]); return a.min(0), a.max(0)
def ntri(ps): return sum(len(p.F) for p in ps)

# ---------- outlines ----------
def arc(cx, cy, r, a0, a1, n, ry=None):
    a = np.radians(np.linspace(a0, a1, n + 1)); return np.stack([cx + r * np.cos(a), cy + (ry or r) * np.sin(a)], 1)
def path(*parts):
    """join points and arcs into one outline, dropping doubles"""
    a = np.concatenate([np.asarray(p, float).reshape(-1, 2) for p in parts]); k = np.ones(len(a), bool); k[1:] = np.linalg.norm(np.diff(a, axis=0), axis=1) > 1e-7; return a[k]
def runs(pts, closed, sharp=50.):
    """an outline as smooth runs: (points, normals, length along). Corners sharper than `sharp` degrees split it. The normal is to the right of the direction of travel."""
    pts = np.asarray(pts, float); n = len(pts); m = n if closed else n - 1
    d = np.array([pts[(i + 1) % n] - pts[i] for i in range(m)]); L = np.linalg.norm(d, axis=1); t = d / np.maximum(L, 1e-12)[:, None]; nn = np.stack([t[:, 1], -t[:, 0]], 1)
    s0 = np.concatenate([[0], np.cumsum(L)]); cut = math.cos(math.radians(sharp)); out = []; cur = None
    def vn(i, j): v = nn[i] * L[i] ** 2 + nn[j] * L[j] ** 2; return v / max(np.linalg.norm(v), 1e-15)
    brk = [False] * n
    for i in range(n):
        if not closed and i in (0, n - 1): brk[i] = True
        else: brk[i] = float(t[i - 1] @ t[i % m]) < cut
    start = next((i for i in range(n) if brk[i]), None) if closed else 0
    if start is None: # a smooth closed outline
        P = np.concatenate([pts, pts[:1]]); N = np.array([vn(i - 1, i % m) for i in range(n)] + [vn(-1, 0)]); return [(P, N, s0)]
    i = start; done = 0; P = [pts[i]]; N = [nn[i % m]]; S = [s0[i]]
    while done < m:
        j = (i + 1) % n; e = s0[i] + L[i % m]
        if brk[j] or (done == m - 1): P.append(pts[j]); N.append(nn[i % m]); S.append(e); out.append((np.array(P), np.array(N), np.array(S))); P = [pts[j]]; N = [nn[j % m]]; S = [s0[j]]
        else: P.append(pts[j]); N.append(vn(i % m, j % m)); S.append(e)
        i = j; done += 1
    return out
def rrect(w, h, b, n=1):
    """rectangle with cut (n=1) or rounded corners, walked against the clock (a to the right, b up), so that the normal, on the right of the walk, points out"""
    x, y = w / 2, h / 2; q = []
    for cx, cy, a0 in ((-x + b, -y + b, 270), (-x + b, y - b, 180), (x - b, y - b, 90), (x - b, -y + b, 0)): q.append(arc(cx, cy, b, a0, a0 - 90, n))
    return path(*q)[::-1]

# ---------- surfaces ----------
def grid(P, N, u, v, flip=False, **k):
    """P[i, j]: i along u, j along v"""
    nu, nv = P.shape[:2]; U, V = np.meshgrid(u - u[0], v - v[0], indexing='ij'); id = np.arange(nu * nv).reshape(nu, nv); a, b, c, d = id[:-1, :-1].ravel(), id[1:, :-1].ravel(), id[1:, 1:].ravel(), id[:-1, 1:].ravel()
    F = np.concatenate([np.stack([a, b, c], 1), np.stack([a, c, d], 1)]); 
    if flip: F = F[:, ::-1]
    return Patch(P, N, np.stack([U, V], -1), F, u[-1] - u[0], v[-1] - v[0], **k)
def fixwind(ps):
    """make every triangle face the way its normals say"""
    for p in ps:
        for q in (p, p.hi):
            if q is None: continue
            a = q.P[q.F]; g = np.cross(a[:, 1] - a[:, 0], a[:, 2] - a[:, 0]); bad = (g * q.N[q.F].sum(1)).sum(1) < 0; q.F[bad] = q.F[bad][:, ::-1]
            ar = np.linalg.norm(np.cross(q.P[q.F][:, 1] - q.P[q.F][:, 0], q.P[q.F][:, 2] - q.P[q.F][:, 0]), axis=1); q.F = q.F[ar > 1e-12]
    return ps
def polygon(pts, z=0., up=1, **k):
    """flat piece in the x-y plane, normal +z (up=1) or -z"""
    pts = np.asarray(pts, float); T = tessellate_polygon([[Vector((a, b, 0)) for a, b in pts]]); P = np.concatenate([pts, np.full((len(pts), 1), z)], 1); mn = pts.min(0); mx = pts.max(0)
    return fixwind([Patch(P, np.tile([0, 0, float(up)], (len(pts), 1)), pts - mn, np.array(T), *(mx - mn), **k)])
def extrude(prof, L, bev=0., closed=True, caps=(True, True), sharp=50., cuts=1, shrink=None, **k):
    """prof (a, b) in the y-z plane, pushed along x from 0 to L. The outline's normal must point out. bev: cut edges at the ends"""
    out = []; xs = np.linspace(bev, L - bev, cuts + 1); k = dict(k)
    c = prof.mean(0); lo = prof.min(0); hi = prof.max(0)
    ins = shrink(prof) if shrink else c + (prof - c) * np.maximum(0, (hi - lo) / 2 - bev) / np.maximum((hi - lo) / 2, 1e-9)
    for P2, N2, S in runs(prof, closed, sharp):
        n = len(P2); X = list(xs); rows = [(x, P2, N2, None) for x in X]
        if bev: j = np.array([np.argmin(np.linalg.norm(prof - q, axis=1)) for q in P2]); rows = [(0., ins[j], None, -1)] + rows + [(L, ins[j], None, 1)]
        P = np.array([[(x, a, b) for a, b in q] for x, q, _, _ in rows]); N = np.array([[(0, a, b) for a, b in q] if q is not None else [(s, 0, 0)] * n for _, _, q, s in rows]); u = np.array([r[0] for r in rows])
        out.append(grid(P, N, u, S, **k))
    if closed:
        q = ins if bev else prof
        for e, x, s in ((0, 0., -1), (1, L, 1)):
            if not caps[e]: continue
            c_ = polygon(q, 0, 1, **{**k, 'gv': False}); axes(c_, (0, 1, 0), (0, 0, 1), (1, 0, 0)); move(c_, x=x)
            for p in c_: p.N[:] = (s, 0, 0)
            out += c_
    return fixwind(out)
def box(sx, sy, sz, bev=.002, axis='x', n=1, faces=None, **k):
    """a board with cut edges, centred; the grain follows axis"""
    d = {'x': (sx, sy, sz), 'y': (sy, sz, sx), 'z': (sz, sx, sy)}[axis]; b = min(bev, min(d) * .45); ps = extrude(rrect(d[1], d[2], b, n), d[0], bev=b, sharp=46 if n == 1 else 50, **k)
    if n == 1: # let the cut edges take the light: normals of the flat faces, blended over the cut
        for p in ps:
            pass
    move(ps, x=-d[0] / 2); wood(ps, 'x')
    if axis == 'y': axes(ps, (0, 1, 0), (0, 0, 1), (1, 0, 0))
    if axis == 'z': axes(ps, (0, 0, 1), (1, 0, 0), (0, 1, 0))
    return ps
def sweep(prof, pts, closed=False, sharp=50., cap=False, **k):
    """a moulding along a path on the floor plan. pts (x, y): walked so that the outside is on the right. prof (a, b): a = distance outward, b = height (z). Corners are mitred"""
    pts = np.asarray(pts, float); n = len(pts); m = n if closed else n - 1; out = []; d = np.array([nrm(pts[(i + 1) % n] - pts[i]) for i in range(m)]); nn = np.stack([d[:, 1], -d[:, 0]], 1)
    def mit(i):
        if not closed and i == 0: return nn[0]
        if not closed and i == n - 1: return nn[-1]
        a, b = nn[(i - 1) % m], nn[i % m]; v = a + b; return v / max(1e-9, (v @ a))
    M = np.array([mit(i) for i in range(n)])
    for i in range(m):
        j = (i + 1) % n; L = np.linalg.norm(pts[j] - pts[i])
        for P2, N2, S in runs(prof, False, sharp):
            P = np.zeros((2, len(P2), 3)); N = np.zeros_like(P); U = np.zeros((2, len(P2)))
            for e, q in ((0, i), (1, j)):
                xy = pts[q] + P2[:, :1] * M[q]; P[e, :, :2] = xy; P[e, :, 2] = P2[:, 1]; N[e, :, :2] = N2[:, :1] * nn[i]; N[e, :, 2] = N2[:, 1]; U[e] = (xy - pts[i]) @ d[i]
            g = grid(P, N, np.array([0., 1.]), S, **k); g.UV[:, 0] = (U - U.min()).ravel(); g.w = float(U.max() - U.min()); W = np.stack([U.ravel(), np.tile(P2[:, 0], 2), np.tile(P2[:, 1], 2)], 1); g.W = W + RNG.uniform(-40, 40, 3); out.append(g)
    return fixwind(out)
def rectpath(w, h): return np.array([(-w / 2, -h / 2), (w / 2, -h / 2), (w / 2, h / 2), (-w / 2, h / 2)])
def lathe(prof, seg=16, a0=0., a1=360., sharp=40., rs=None, **k):
    """prof (r, y) walked from bottom to top, turned round the y axis"""
    out = []; A = np.radians(np.linspace(a0, a1, seg + 1)); k.setdefault('gv', True)
    for P2, N2, S in runs(prof, False, sharp):
        c, s = np.cos(A)[:, None], np.sin(A)[:, None]; r, y = P2[:, 0][None], P2[:, 1][None]; P = np.stack([r * c, np.repeat(y, len(A), 0), -r * s], -1); N = np.stack([N2[:, 0][None] * c, np.repeat(N2[:, 1][None], len(A), 0), -N2[:, 0][None] * s], -1); rr = rs or max(1e-4, np.average(P2[:, 0]) * .7 + P2[:, 0].max() * .3)
        out.append(grid(P, N, A * rr, S, **k))
    return fixwind(wood(out, 'y'))
def tube(pts, rad, seg=8, flat=None, up=None, cap=True, **k):
    """a round thing along a path. rad: number or one per point. flat: (kx, ky) to squash it"""
    pts = np.asarray(pts, float); n = len(pts); rad = np.broadcast_to(np.asarray(rad, float), (n,)); t = nrm(np.gradient(pts, axis=0)); s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(pts, axis=0), axis=1))])
    u = np.array(up, float) if up is not None else (np.array([0, 1., 0]) if abs(t[0][1]) < .9 else np.array([1., 0, 0])); fx, fy = flat or (1, 1); P = np.zeros((n, seg + 1, 3)); N = np.zeros_like(P); A = np.linspace(0, 2 * np.pi, seg + 1); dr = np.gradient(rad, np.maximum(s, np.arange(n) * 1e-9)) if n > 2 else np.zeros(n)
    for i in range(n):
        u = nrm(u - t[i] * (u @ t[i])); w = np.cross(t[i], u)
        d = np.cos(A)[:, None] * w * fx + np.sin(A)[:, None] * u * fy; P[i] = pts[i] + d * rad[i]; q = nrm(np.cos(A)[:, None] * w / fx + np.sin(A)[:, None] * u / fy); N[i] = nrm(q - t[i] * dr[i])
    k.setdefault('gv', False); g = grid(P, N, s, A * max(rad.mean(), 1e-4), **k); out = [g]
    if cap:
        for e, sg in ((0, -1), (n - 1, 1)):
            if rad[e] < 1e-5: continue
            c = P[e, :-1]; cc = np.concatenate([c, [pts[e]]]); F = [[len(c), i, (i + 1) % len(c)] for i in range(len(c))]; w = np.cross(t[e], u); uv = np.stack([(cc - pts[e]) @ u, (cc - pts[e]) @ w], 1); uv -= uv.min(0); kk = {**k, 'gv': False}; out.append(Patch(cc, np.tile(t[e] * sg, (len(cc), 1)), uv, F, *(uv.max(0) + 1e-6), **kk))
    return fixwind(wood(out, 'x') if False else out)
def surf(fn, nu, nv, w, h, **k):
    """fn(u, v) -> point, for u, v in 0..1; normals from the surface itself"""
    u = np.linspace(0, 1, nu + 1); v = np.linspace(0, 1, nv + 1); U, V = np.meshgrid(u, v, indexing='ij'); P = np.stack(np.broadcast_arrays(*fn(U, V)), -1); e = 1e-4; du = np.stack(np.broadcast_arrays(*fn(U + e, V)), -1) - np.stack(np.broadcast_arrays(*fn(U - e, V)), -1); dv = np.stack(np.broadcast_arrays(*fn(U, V + e)), -1) - np.stack(np.broadcast_arrays(*fn(U, V - e)), -1)
    N = nrm(np.cross(du, dv)); return [grid(P, N, u * w, v * h, **k)]
def ball(r, seg=10, rings=6, ry=None, y0=-90, y1=90, **k):
    ry = ry or r; a = np.radians(np.linspace(y0, y1, rings + 1)); return lathe(np.stack([np.maximum(r * np.cos(a), 0), ry * np.sin(a)], 1), seg, sharp=181, **k)

# ---------- carved panels ----------
def tin(H, px, n, hole=None, edge=.03, keep=None, err0=0., rim=0.):
    """a height picture as few triangles as possible: start coarse, then add points where the error is largest.
    H[row, col], row 0 at y = 0. px per metre. hole: True where there is nothing. Returns (points in metres, triangles)"""
    ny, nx = H.shape; st = max(1, int(round(px / 1000.)), int(math.sqrt(H.size / 260000.))); gy, gx = np.mgrid[0:ny:st, 0:nx:st]; hx, hy = (nx - 1), (ny - 1); pts = []
    kx = max(1, int(round(hx / px / edge))); ky = max(1, int(round(hy / px / edge)))
    pts += [(x, y) for x in np.linspace(0, hx, kx + 1) for y in (0, hy)] + [(x, y) for y in np.linspace(0, hy, ky + 1) for x in (0, hx)]
    if keep is not None: pts += [tuple(p) for p in keep]
    pts = np.unique(np.round(np.array(pts, float)), axis=0); ok = np.ones(gx.shape, bool) if hole is None else ~ndi.binary_dilation(hole[::st, ::st], iterations=max(1, int(round(rim * px / st)))); Q = np.stack([gx.ravel(), gy.ravel()], 1).astype(float); HQ = H[::st, ::st]
    for it in range(60):
        D = Delaunay(pts + 1e-7 * np.random.default_rng(1).normal(size=pts.shape)); si = D.find_simplex(Q); si = np.maximum(si, 0); T = D.transform[si]; b = np.einsum('ijk,ik->ij', T[:, :2], Q - T[:, 2]); b = np.c_[b, 1 - b.sum(1)]; zi = H[pts[:, 1].astype(int), pts[:, 0].astype(int)]; est = (zi[D.simplices[si]] * b).sum(1).reshape(HQ.shape); E = np.abs(est - HQ) * ok
        if len(pts) >= n or E.max() < err0: break
        add = min(n - len(pts), max(12, len(pts) // 3)); r = max(2, int(math.sqrt(HQ.size / max(len(pts), 1)) * .45)); mx = ndi.maximum_filter(E, size=r) == E; c = np.argwhere(mx & (E > err0)); o = np.argsort(-E[c[:, 0], c[:, 1]])[:add]; c = c[o]
        if not len(c): break
        new = np.stack([c[:, 1] * st, c[:, 0] * st], 1).astype(float); pts = np.unique(np.concatenate([pts, new]), axis=0)
    F = D.simplices
    if hole is not None: c = pts[F].mean(1); F = F[~hole[np.clip(np.round(c[:, 1]).astype(int), 0, ny - 1), np.clip(np.round(c[:, 0]).astype(int), 0, nx - 1)]]
    a = pts[F]; p, q = a[:, 1] - a[:, 0], a[:, 2] - a[:, 0]; A = p[:, 0] * q[:, 1] - p[:, 1] * q[:, 0]; F = F[np.abs(A) > 1e-6]; return pts, F, float(E.max())
def cavity(H, px, r=.004):
    """1 = stands proud, 0 = lies in a groove, .5 = flat"""
    s = r * px; d = H - ndi.gaussian_filter(H, s, mode='nearest'); return np.clip(.5 + d / (r * 1.3), 0, 1)
def trace(hole, px, c, n, inner=False):
    """the outline of a shape as seen from a point inside it (or, inner, of a hole from a point inside the hole)"""
    ny, nx = hole.shape; o = []
    for a in np.linspace(0, 2 * np.pi, n + 1)[:-1] + .001:
        r = np.arange(0, 1.5 * max(ny, nx), .5); x = c[0] * px + np.cos(a) * r; y = c[1] * px + np.sin(a) * r; ok = (x >= 0) & (y >= 0) & (x <= nx - 1) & (y <= ny - 1); x, y = x[ok], y[ok]; h = hole[y.round().astype(int), x.round().astype(int)]; e = ~h if inner else h; i = int(np.argmax(e)) if e.any() else len(x); i = max(i - 1, 0); o.append((x[i], y[i]))
    return np.array(o)
def outlined(hole, px, spec, full=False):
    """clean edges for a shaped piece: spec = [(x, y, points, inner)]. Gives the points and a mask that ends exactly on them"""
    from PIL import Image, ImageDraw
    ny, nx = hole.shape; m = Image.new('L', (nx, ny), 1 if full else 0); d = ImageDraw.Draw(m); keep = []
    for x, y, n, inner, *own in sorted(spec, key=lambda t: t[3]): p = trace(own[0] if own else hole, px, (x, y), n, inner); keep.append(p); d.polygon([tuple(q) for q in p], fill=0 if inner else 1)
    return np.concatenate(keep), np.asarray(m) == 0
def relief(H, px, n, hole=None, mask=None, step=None, edge=.03, keep=None, floor=None, W=None, err=.0009, ground=None, rim=0., cut=None, full=False, **k):
    """a carved panel in the x-y plane, facing +z, lower left corner at 0. H in metres"""
    ny, nx = H.shape; w, h = (nx - 1) / px, (ny - 1) / px; Hs = ndi.gaussian_filter(H, .0004 * px, mode='nearest'); gy, gx = np.gradient(Hs, 1 / px); NN = nrm(np.stack([-gx, -gy, np.ones_like(gx)], -1)); cav = cavity(H, px); lo_, hi_ = (H.min() if floor is None else floor), H.max(); hg = np.clip((H - lo_) / max(hi_ - lo_, 1e-6), 0, 1); hg = hg if ground is None else np.where(ground, 0., np.maximum(hg, .2)); mask = np.zeros_like(H) if mask is None else mask
    lh = hole
    if cut: q, lh = outlined(hole, px, cut, full); keep = q if keep is None else np.concatenate([np.array(keep, float), q]); rim = rim or .0025
    pts, F, e = tin(H, px, n, lh, edge, keep, err, rim); xi, yi = pts[:, 0].astype(int), pts[:, 1].astype(int); P = np.stack([pts[:, 0] / px, pts[:, 1] / px, H[yi, xi]], 1); K = np.stack([cav[yi, xi], hg[yi, xi], mask[yi, xi], np.zeros(len(xi))], 1); lo = Patch(P, NN[yi, xi], P[:, :2], F, w, h, K=K, **k)
    s = max(1, int(round((step or .001) * px))); ys = np.unique(np.r_[np.arange(0, ny, s), ny - 1]); xs = np.unique(np.r_[np.arange(0, nx, s), nx - 1]); G = Hs[np.ix_(ys, xs)]; X, Y = np.meshgrid(xs / px, ys / px); a, b = len(ys), len(xs); id = np.arange(a * b).reshape(a, b); q = np.stack([id[:-1, :-1], id[:-1, 1:], id[1:, 1:], id[1:, :-1]], -1).reshape(-1, 4)
    if hole is not None: cx = ((xs[:-1] + xs[1:]) / 2).astype(int); cy = ((ys[:-1] + ys[1:]) / 2).astype(int); q = q[~hole[np.ix_(cy, cx)].ravel()]
    Fh = np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]]); Ph = np.stack([X.ravel(), Y.ravel(), G.ravel()], 1); S = np.ix_(ys, xs); Kh = np.stack([cav[S].ravel(), hg[S].ravel(), mask[S].ravel(), np.zeros(a * b)], 1); used = np.zeros(a * b, bool); used[Fh.ravel()] = True; re = np.cumsum(used) - 1
    lo.hi = Patch(Ph[used], NN[S].reshape(-1, 3)[used], Ph[used][:, :2], re[Fh], w, h, K=Kh[used], **{**k}); lo.hi.rnd = lo.rnd; lo.err = e; fixwind([lo]); return wood([lo], 'y' if k.get('gv') else 'x')
