"""A part is one thing on a person (skin, shirt, shoes, hair ...): points, their place in a picture, bones, and how it is to be painted. Here: making parts, cutting them, hems, the cap and the hood."""
import numpy as np, ctypes
from scipy.spatial import cKDTree
import mh, raster
B = mh.BONES + ['forearm_l', 'forearm_r', 'shoulder_l', 'shoulder_r', 'eye_l', 'eye_r']; NBN = len(B); ix = {b: i for i, b in enumerate(B)}
lib = ctypes.CDLL('/tmp/people/tools.so'); f4 = lambda a: a.ctypes.data_as(ctypes.POINTER(ctypes.c_float)); f8 = lambda a: a.ctypes.data_as(ctypes.POINTER(ctypes.c_double)); i4 = lambda a: a.ctypes.data_as(ctypes.POINTER(ctypes.c_int32))
def smooth(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
class Person: pass
class Part:
    def __init__(s, name, x, uv, pid, f, w, **k):
        s.name, s.x, s.uv, s.pid, s.f, s.w = name, x, uv, pid, f, w; n = len(x); s.blink = np.zeros((n, 3)); s.fear = np.zeros((n, 3)); s.imp = np.ones(n); s.wet = np.zeros(n); s.thick = np.full(n, .1); s.__dict__.update(k)
    KEYS = ('x', 'uv', 'pid', 'w', 'blink', 'fear', 'imp', 'wet', 'thick')
    def take(s, keep):
        """only these triangles; points nobody uses go"""
        s.f = s.f[keep]; u, q = np.unique(s.f, return_inverse=True); s.f = q.reshape(-1, 3)
        for k in Part.KEYS: setattr(s, k, getattr(s, k)[u])
        s.pid = np.unique(s.pid, return_inverse=True)[1]; return s
    def normals(s):
        n = int(s.pid.max()) + 1; X = np.zeros((n, 3)); X[s.pid] = s.x; return raster.normals(X, s.pid[s.f])[s.pid]
    def pieces(s, by=None):
        """which points hang together: by = s.pid (in space) or None (in the picture)"""
        import scipy.sparse as sp, scipy.sparse.csgraph as cg
        f = s.f if by is None else by[s.f]; n = f.max() + 1; e = np.concatenate([f[:, [0, 1]], f[:, [1, 2]]]); c = cg.connected_components(sp.coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (n, n)), False)[1]; return c if by is None else c[by]
    def clip(s, d):
        """cuts along d = 0 and keeps d > 0. Returns the new points on the cut"""
        f = s.f; k = d[f] > 0; c = k.sum(1); keep = f[c == 3]; new, made, P, pp = [], {}, len(s.x), {}; add = {q: [] for q in Part.KEYS}; np_ = int(s.pid.max()) + 1
        def mid(a, b):
            nonlocal P, np_
            q = (min(a, b), max(a, b))
            if q not in made:
                t = d[q[0]] / (d[q[0]] - d[q[1]])
                for z in Part.KEYS:
                    if z == 'pid':
                        r = tuple(sorted((int(s.pid[q[0]]), int(s.pid[q[1]]))))
                        if r not in pp: pp[r] = np_; np_ += 1
                        add[z].append(pp[r])
                    else: A = getattr(s, z); add[z].append(A[q[0]] * (1 - t) + A[q[1]] * t)
                made[q] = P; P += 1
            return made[q]
        edges = []
        for t, kk in zip(f[(c > 0) & (c < 3)], k[(c > 0) & (c < 3)]):
            r = int(np.argmax(kk)) if kk.sum() == 1 else int((np.argmin(kk) + 1) % 3); a, b, e = t[r], t[(r + 1) % 3], t[(r + 2) % 3]
            if kk.sum() == 1: m, n = mid(a, b), mid(a, e); new.append([a, m, n]); edges.append((m, n, a))
            else: m, n = mid(b, e), mid(e, a); new += [[a, b, m], [a, m, n]]; edges.append((m, n, a))
        for z in Part.KEYS:
            if add[z]: setattr(s, z, np.concatenate([getattr(s, z), np.array(add[z])]))
        s.f = np.concatenate([keep, np.array(new, int).reshape(-1, 3)]); return edges
    def hem(s, edges, up, wide=.022, out=.0035, turn=False):
        """a turned-up edge along the cut: it gives the cloth thickness. up: direction into the cloth for a point (n x 3)"""
        n = s.normals(); C = {}
        for a, b, c in edges:
            for v in (a, b): C.setdefault(v, []).append(c)
        V = list(C); at = {v: i for i, v in enumerate(V)}; V = np.array(V); u = up(s.x[V]); N = n[V]; u = u - N * (u * N).sum(1, keepdims=True); u /= np.maximum(np.linalg.norm(u, axis=1, keepdims=True), 1e-6)
        g = np.zeros((len(V), 2))
        for i, v in enumerate(V):
            q = C[v][0]; l = np.linalg.norm(s.x[q] - s.x[v]); g[i] = (s.uv[q] - s.uv[v]) / max(l, 1e-4)
        R = [(-.012, -.0022, .006), (0., -.001, 0.), (0., out, 0.), (wide, out + .0008, wide), (wide + .002, .0006, wide + .002)] if turn else [(.012, -.0035, .008), (.0, -.0028, .0), (-.0005, .0004, .0)]
        o, np_ = len(s.x), int(s.pid.max()) + 1; up_ = np.unique(s.pid[V], return_inverse=True)[1]; k = len(V); nu = up_.max() + 1; X = {z: [] for z in Part.KEYS}
        for j, (a, b, l) in enumerate(R):
            for z in Part.KEYS: X[z].append(s.x[V] + u * a + N * b if z == 'x' else np.clip(s.uv[V] + g * l, 0, 1) if z == 'uv' else up_ + np_ + j * nu if z == 'pid' else getattr(s, z)[V])
        for z in Part.KEYS: setattr(s, z, np.concatenate([getattr(s, z)] + X[z]))
        F = []
        for a, b, c in edges:
            i, j = at[a], at[b]
            for r in range(len(R) - 1): p, q, x, y = o + r * k + i, o + r * k + j, o + (r + 1) * k + i, o + (r + 1) * k + j; F += [[p, x, q], [q, x, y]]
        F = np.array(F)
        # which way round: the outside must look away from the cloth
        nn = np.cross(s.x[F[:, 1]] - s.x[F[:, 0]], s.x[F[:, 2]] - s.x[F[:, 0]]); r = len(F) // len(edges); k2 = np.arange(len(F)) % r; m = (k2 // 2) == (len(R) - 3 if turn else len(R) - 2); m = (k2 // 2) == (2 if turn else 0); s1 = (nn[m] * np.repeat(N[[at[e[0]] for e in edges]], 2, 0)).sum()
        if (s1 < 0) == bool(turn): F = F[:, ::-1]
        s.f = np.concatenate([s.f, F]); return s

def join(v, f, t, ft):
    """places and picture places joined to points"""
    q = np.stack([f.ravel(), ft.ravel()], 1); u, i = np.unique(q, axis=0, return_inverse=True); return u[:, 0], u[:, 1], i.reshape(-1, 3)

def twist(w, x, J):
    """the arms get helper bones, so that skin does not wring at the wrist and the shoulder"""
    W = np.zeros((len(w), NBN), np.float32); W[:, :w.shape[1]] = w
    for s in 'lr':
        a, b, c = J[ix['upperarm_' + s]], J[ix['lowerarm_' + s]], J[ix['hand_' + s]]; t = ((x - b) @ (c - b)) / ((c - b) @ (c - b)); q = smooth(.12, .92, t); i = ix['lowerarm_' + s]; W[:, ix['forearm_' + s]] += W[:, i] * q; W[:, i] *= 1 - q
        t = ((x - a) @ (b - a)) / ((b - a) @ (b - a)); q = 1 - smooth(.0, .6, t); i = ix['upperarm_' + s]; W[:, ix['shoulder_' + s]] += W[:, i] * q; W[:, i] *= 1 - q
    return W

def cloth(g, S, name, **k):
    """a garment of the library on this person. S: the person (V = shape, Vb = eyes shut, Vf = fright, M = to meters, J = joints)"""
    X = [S.M(mh.fit(g, v)) for v in (S.V, S.Vb, S.Vf)]; f, ft = g['f'][:, :, 0], g['f'][:, :, 1]; ok = f.max(1) < len(X[0]); a, b, F = join(X[0], f[ok], g['uv'], ft[ok]); w = (mh.BW[g['I']] * np.maximum(g['W'], 0)[:, :, None]).sum(1); w /= np.maximum(w.sum(1, keepdims=True), 1e-6)
    p = Part(name, X[0][a], g['uv'][b], np.unique(a, return_inverse=True)[1], F, twist(w[a], X[0][a], S.J), **k); p.blink = (X[1] - X[0])[a]; p.fear = (X[2] - X[0])[a]; return p

def near(S, x, k=6):
    """bones for things of our own: taken from the skin next to them"""
    if not hasattr(S, 'tree'): S.tree = cKDTree(S.X[:mh.NB])
    d, i = S.tree.query(x, k=k); q = 1 / (d + 1e-3) ** 2; q /= q.sum(1, keepdims=True); w = (mh.BW[i] * q[:, :, None]).sum(1); return twist(w / w.sum(1, keepdims=True), x, S.J)

def grid(P, name, S, close=False, w=None, uv=None, **k):
    """a patch of rows of points (nj x ni x 3) as a part"""
    nj, ni = P.shape[:2]; x = P.reshape(-1, 3); i, j = np.meshgrid(np.arange(ni), np.arange(nj)); u = np.stack([i / (ni - 1), 1 - j / (nj - 1)], 2).reshape(-1, 2) if uv is None else uv.reshape(-1, 2); a = np.arange(nj * ni).reshape(nj, ni); pid = a.copy()
    if close: pid[:, -1] = pid[:, 0]
    q = np.stack([a[:-1, :-1], a[:-1, 1:], a[1:, 1:], a[1:, :-1]], 2).reshape(-1, 4); f = np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]]); W = near(S, x) if w is None else np.repeat(w[None], len(x), 0); p = Part(name, x, u, np.unique(pid.ravel(), return_inverse=True)[1], f, W.astype(np.float32), **k); return p

def cap(S, hair=None, **k):
    """a baseball cap: the shell follows the head (and the hair under it), the brim is a bent sheet with two sides"""
    X = S.X[:mh.NB]; top = X[:, 1].max(); hd = X[X[:, 1] > S.J[ix['head'], 1] + .03]; e = (S.eye[0] + S.eye[1]) / 2; c = np.array([0, e[1] + .035, (hd[:, 2].min() + hd[:, 2].max()) / 2 - .004]); pts = hd - c; r = np.linalg.norm(pts, axis=1); d = pts / r[:, None]; T = cKDTree(d); ni, nj = 37, 11; P = np.zeros((nj, ni, 3))
    for j in range(nj):
        for i in range(ni):
            a = 2 * np.pi * i / (ni - 1); el = np.radians(90 - j / (nj - 1) * 96); q = np.array([np.sin(a) * np.cos(el), np.sin(el), -np.cos(a) * np.cos(el)]); dd, ii = T.query(q, k=14); P[j, i] = c + q * (np.percentile(r[ii], 80) + .0085 + .012 * smooth(.5, .0, np.array(j / (nj - 1))) - .004 * smooth(.3, .6, np.array(j / (nj - 1))) * (1 - smooth(.8, 1., np.array(j / (nj - 1)))))
    for _ in range(5): Q = P.copy(); Q[1:-1, 1:-1] = (P[1:-1, 1:-1] * 2 + P[1:-1, :-2] + P[1:-1, 2:] + P[:-2, 1:-1] + P[2:, 1:-1]) / 6; Q[1:-1, 0] = Q[1:-1, -1] = (P[1:-1, 0] * 2 + P[1:-1, 1] + P[1:-1, -2] + P[:-2, 0] + P[2:, 0]) / 6; P = Q
    P[0] = P[0].mean(0); inn = P[-1] + (c * [1, 0, 1] + [0, P[-1, 0, 1], 0] - P[-1]) * .045; P = np.concatenate([P, inn[None], (inn + [0, .02, 0])[None]]); wh = np.zeros(NBN); wh[ix['head']] = 1; u = np.stack(np.meshgrid(np.linspace(0, 1, ni), np.concatenate([np.linspace(1, .42, nj), [.40, .36]])), 2); A = grid(P, 'cap', S, True, wh, u, **k)
    # brim
    f = P[nj - 1]; m = 15; n2 = 7; front = c * [1, 0, 1]; a0 = np.radians(58); R = np.zeros((2 * n2 - 1, m, 3)); ang = np.arctan2(f[:-1, 0], f[:-1, 2] - c[2]); o = np.argsort(ang); rr = np.hypot(f[:-1, 0], f[:-1, 2] - c[2])
    for i in range(m):
        s = i / (m - 1) * 2 - 1; a = s * a0; r0 = np.interp(a, ang[o], rr[o]); b = np.array([np.sin(a) * r0, f[0, 1] + .006, c[2] + np.cos(a) * r0]); L = .068 * np.sqrt(max(1 - abs(s) ** 2.4, 0)) + .002; y = f[len(f) // 2, 1]
        for j in range(n2): t = j / (n2 - 1); z = L * t; q = b + np.array([np.sin(a) * z * .35, 0, z]); q[1] = y + .004 - .030 * s * s * (.4 + .6 * t) - .20 * z - 1.0 * z * z; R[j, i] = q; R[2 * n2 - 2 - j, i] = q - [0, .0032 * (1 if j < n2 - 1 else .5), 0]
    u = np.stack(np.meshgrid(np.linspace(.02, .98, m), np.concatenate([np.linspace(.34, .18, n2), np.linspace(.16, .0, n2 - 1)])), 2); C = grid(R[:, ::-1], 'brim', S, False, wh, u, **k); return merge(A, C)

def merge(a, b):
    o, p = len(a.x), int(a.pid.max()) + 1; a.f = np.concatenate([a.f, b.f + o]); a.pid = np.concatenate([a.pid, b.pid + p])
    for z in Part.KEYS:
        if z != 'pid': setattr(a, z, np.concatenate([getattr(a, z), getattr(b, z)]))
    return a

def hood(S, top, **k):
    """a hood that hangs down the back: a thick roll around the neck, deep behind. top: the sweater it belongs to"""
    J = S.J; nk = J[ix['neck_01']]; T = cKDTree(top.x); ni, nj = 33, 15; P = np.zeros((nj, ni, 3)); hw = .088 * S.wide
    for i in range(ni):
        s = i / (ni - 1) * 2 - 1; a = s * np.pi * .93; bk = (1 - np.cos(a - np.pi * np.sign(s) if s else np.pi)) / 2 if False else (np.cos(a) + 1) / 2; cx, cz = np.sin(a) * hw * 1.02, nk[2] - .012 - np.cos(a) * hw * .86; y0 = nk[1] - .032 + .040 * bk - .055 * (1 - bk) ** 2; out = np.array([np.sin(a), 0, -np.cos(a)]); r1 = .017 + .022 * bk; r2 = .016 + .050 * bk ** 1.5
        for j in range(nj):
            t = 2 * np.pi * j / (nj - 1); x = np.cos(t) * r1; y = np.sin(t) * r2; drop = -.050 * bk ** 1.5 * (.5 - .5 * np.sin(t)); P[j, i] = np.array([cx, y0 + y * .9 + drop, cz]) + out * (x + r1 * .6 + .018 * bk * (.5 - .5 * np.sin(t)) + .006 * np.sin(5 * a + t) * bk)
    p = grid(P[:, ::-1], 'hood', S, False, None, None, **k); g = p.pid.reshape(nj, ni); g[-1] = g[0]; p.pid = np.unique(g.ravel(), return_inverse=True)[1]; return p

def fewer(p, want):
    """the triangles left at each step"""
    n = int(p.pid.max()) + 1; X = np.zeros((n, 3)); X[p.pid] = p.x; im = np.zeros(n, np.float32); np.maximum.at(im, p.pid, p.imp.astype(np.float32)); tri = p.f.astype(np.int32).copy(); out = np.zeros(len(tri) * 3 * len(want), np.int32); got = np.zeros(len(want), np.int32); lock = np.zeros(n, np.int8)
    lib.fewer(len(tri), i4(tri), len(p.x), i4(p.pid.astype(np.int32).copy()), n, f8(X.copy()), f4(im), lock.ctypes.data_as(ctypes.c_char_p), len(want), i4(np.array(want, np.int32)), i4(out), i4(got)); o, r = 0, []
    for g in got: r.append(out[o * 3:(o + g) * 3].reshape(-1, 3).copy()); o += g
    return r

def scene(T):
    """what the rays meet: triangles n x 3 x 3"""
    T = np.ascontiguousarray(T, np.float32); n = len(T); z = np.zeros((n, 3), np.float32); g = np.zeros(n, np.int32); l = np.zeros(13, np.float32); lib.setup(n, f4(T), f4(z), f4(z), i4(g), 0, f4(l))
def occ(x, n, reach=.35, off=.0015, rays=96): x = np.ascontiguousarray(x, np.float32); n = np.ascontiguousarray(n, np.float32); o = np.zeros(len(x), np.float32); lib.occ(len(x), f4(x), f4(n), ctypes.c_float(reach), ctypes.c_float(off), rays, f4(o)); return o
def away(x, d, off, reach): x = np.ascontiguousarray(x, np.float32); d = np.ascontiguousarray(d, np.float32); o = np.zeros(len(x), np.float32); lib.away(len(x), f4(x), f4(d), ctypes.c_float(off), ctypes.c_float(reach), f4(o)); return o
