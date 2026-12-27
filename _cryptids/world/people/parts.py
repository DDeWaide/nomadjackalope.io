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
        s.name, s.x, s.uv, s.pid, s.f, s.w = name, x, uv, pid, f, w; n = len(x); s.blink = np.zeros((n, 3)); s.fear = np.zeros((n, 3)); s.smile = np.zeros((n, 3)); s.org = np.array(x); s.imp = np.ones(n); s.wet = np.zeros(n); s.thick = np.full(n, .1); s.__dict__.update(k)
    KEYS = ('x', 'uv', 'pid', 'w', 'blink', 'fear', 'smile', 'org', 'imp', 'wet', 'thick')
    def take(s, keep):
        """only these triangles; points nobody uses go"""
        s.f = s.f[keep]; u, q = np.unique(s.f, return_inverse=True); s.f = q.reshape(-1, 3)
        for k in Part.KEYS: setattr(s, k, getattr(s, k)[u])
        s.pid = np.unique(s.pid, return_inverse=True)[1]; return s
    def widen(s):
        """strips that join two sheets but have no width in the picture (the middle seam of a mirrored hair, the thickness of an edge) get a piece of the picture of their own, as wide as they are in life. Without it no strand has a direction there"""
        e, g = s.x[s.f], s.uv[s.f]; d, h = g[:, 1] - g[:, 0], g[:, 2] - g[:, 0]; A3 = np.linalg.norm(np.cross(e[:, 1] - e[:, 0], e[:, 2] - e[:, 0]), axis=1); r = np.sqrt(np.abs(d[:, 0] * h[:, 1] - d[:, 1] * h[:, 0]) / np.maximum(A3, 1e-12)); per = np.median(r); flat = (r < .12 * per) & (A3 > 1e-9)
        if not flat.any(): return s
        key = lambda a, b: (min(a, b), max(a, b)); good = {key(t[i], t[(i + 1) % 3]) for t in s.f[~flat].tolist() for i in range(3)}; up = {}
        def root(a):
            while up.setdefault(a, a) != a: a = up[a]
            return a
        F = s.f[flat].tolist()
        for t in F:
            for i in range(3):
                if key(t[i], t[(i + 1) % 3]) in good and np.abs(s.uv[t[i]] - s.uv[t[(i + 1) % 3]]).max() > 1e-3: up[root(t[i])] = root(t[(i + 1) % 3])
        far = {}
        for t in F:   # how far apart the two banks of a strip are
            c = [root(v) for v in t]; k = (min(c), max(c))
            for i in range(3):
                a, b = t[i], t[(i + 1) % 3]
                if root(a) != root(b) and np.abs(s.uv[a] - s.uv[b]).max() < 1e-3: far.setdefault(k, []).append(np.linalg.norm(s.x[a] - s.x[b]))
        run = {}   # which way a strip runs in the picture: its width goes across that
        for t in F: c = [root(v) for v in t]; k = (min(c), max(c)); run[k] = run.get(k, 0) + np.ptp(s.uv[t], axis=0)
        new, src, uv, G = {}, [], [], []; n = len(s.x)
        for t in F:
            c = [root(v) for v in t]; k = (min(c), max(c)); w = float(np.median(far.get(k, [.004]))) * per; q = []
            for v, z in zip(t, c):
                if (v, k) not in new: new[v, k] = n + len(src); src.append(v); uv.append(s.uv[v] + (z != k[0]) * w * (np.array([1, 0]) if run[k][1] >= run[k][0] else np.array([0, -1])))
                q.append(new[v, k])
            G.append(q)
        for k in Part.KEYS: setattr(s, k, np.concatenate([getattr(s, k), getattr(s, k)[src]]))
        s.uv[n:] = uv; s.f = np.concatenate([s.f[~flat], np.array(G, s.f.dtype)])
        # two halves laid on the same place of the picture, one of them mirrored: they part ways in the middle, so that the middle line stays when points are taken away, and each half gets strands of its own
        g = s.uv[s.f]; d, h = g[:, 1] - g[:, 0], g[:, 2] - g[:, 0]; o = d[:, 0] * h[:, 1] - d[:, 1] * h[:, 0] < 0; both = np.intersect1d(s.f[o], s.f[~o]); m = np.arange(len(s.x)); m[both] = len(s.x) + np.arange(len(both)); s.f[o] = m[s.f[o]]
        for k in Part.KEYS: setattr(s, k, np.concatenate([getattr(s, k), getattr(s, k)[both]]))
        return s.take(np.ones(len(s.f), bool))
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
    """a garment of the library on this person. S: the person (V = shape, Vb = eyes shut, Vf = fright, Vs = a smile, M = to meters, J = joints)"""
    X = [S.M(mh.fit(g, v)) for v in (S.V, S.Vb, S.Vf, S.Vs)]; f, ft = g['f'][:, :, 0], g['f'][:, :, 1]; ok = f.max(1) < len(X[0]); a, b, F = join(X[0], f[ok], g['uv'], ft[ok]); w = (mh.BW[g['I']] * np.maximum(g['W'], 0)[:, :, None]).sum(1); w /= np.maximum(w.sum(1, keepdims=True), 1e-6)
    p = Part(name, X[0][a], g['uv'][b], np.unique(a, return_inverse=True)[1], F, twist(w[a], X[0][a], S.J), **k); p.blink = (X[1] - X[0])[a]; p.fear = (X[2] - X[0])[a]; p.smile = (X[3] - X[0])[a]; return p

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
    """a baseball cap: six panels over the head, the front higher than the back, and a bent brim with two sides"""
    X = S.X[:mh.NB]; e = (S.eye[0] + S.eye[1]) / 2; hd = X[(X[:, 1] > e[1] + .032) & (np.abs(X[:, 0]) < .1)]; zc = (hd[:, 2].min() + hd[:, 2].max()) / 2; a, b = np.abs(hd[:, 0]).max() + .0095, (hd[:, 2].max() - hd[:, 2].min()) / 2 + .0105; y0 = e[1] + .036; h = X[:, 1].max() - y0 + .017; ni, nj = 37, 12; P = np.zeros((nj, ni, 3))
    for j in range(nj):
        t = j / (nj - 1); u = np.sin(t * np.pi / 2) ** .92; v = max(1 - u ** 2.5, 0) ** (1 / 2.15)
        for i in range(ni):
            q = 2 * np.pi * i / (ni - 1); s, c = np.sin(q), -np.cos(q); fr = (c + 1) / 2; rim = -.016 * (1 - fr) ** 1.5; bulge = 1 + .030 * np.exp(-((t - .72) / .25) ** 2) * fr ** 2; P[j, i] = [s * a * u * bulge, y0 + rim * t + v * h * (.955 + .045 * fr), zc - .004 + c * b * u * bulge + .006 * (1 - t) * 0]
    for _ in range(8):   # nothing of the head may come through
        d = cKDTree(hd); q, ii = d.query(P.reshape(-1, 3)); n = P.reshape(-1, 3) - [0, y0 + .02, zc]; n /= np.linalg.norm(n, axis=1, keepdims=True); o = ((hd[ii] - P.reshape(-1, 3)) * n).sum(1); P += (n * np.clip(o + .0055, 0, .004)[:, None]).reshape(P.shape)
    P[0] = P[0].mean(0); P[:, -1] = P[:, 0]; ctr = np.array([0, 0, zc]); inn = P[-1] * [1, 1, 1] + (ctr * [1, 0, 1] + [0, 1, 0] * P[-1] - P[-1]) * .05; P = np.concatenate([P, inn[None], (inn + [0, .022, 0])[None]]); wh = np.zeros(NBN); wh[ix['head']] = 1; u = np.stack(np.meshgrid(np.linspace(0, 1, ni), np.concatenate([np.linspace(1, .42, nj), [.40, .36]])), 2); A = grid(P, 'cap', S, True, wh, u, **k)
    f = P[nj - 1]; m = 25; n2 = 7; a0 = np.radians(61); R = np.zeros((2 * n2 - 1, m, 3)); ang = np.arctan2(f[:-1, 0], f[:-1, 2] - zc); o = np.argsort(ang)
    for i in range(m):
        s = np.sin((i / (m - 1) * 2 - 1) * np.pi / 2); q = s * a0; base = np.array([np.interp(q, ang[o], f[:-1][o, z]) for z in range(3)]); L = .071 * max(1 - abs(s) ** 2.7, 0) ** .5 + .0015; out = np.array([np.sin(q) * .30, 0, 1.])
        for j in range(n2): t = j / (n2 - 1); z = L * t; w = base + out * (z - .004); w[1] = base[1] + .003 - .026 * s * s * t - .13 * z - 1.6 * z * z; R[j, i] = w; R[2 * n2 - 2 - j, i] = w - [0, .0034 * (1 if j < n2 - 1 else .5) * (1 if 0 < i < m - 1 else .2), 0]
    u = np.stack(np.meshgrid(np.linspace(.02, .98, m), np.concatenate([np.linspace(.34, .18, n2), np.linspace(.16, .0, n2 - 1)])), 2); C = grid(R[:, ::-1], 'brim', S, False, wh, u, **k); return merge(A, C)

def tube(pts, rad, sides=5, close=False):
    """a thin wire: rows of points around a line"""
    P = np.asarray(pts, float); n = len(P); T = np.gradient(P, axis=0) if not close else np.roll(P, -1, 0) - np.roll(P, 1, 0); T /= np.linalg.norm(T, axis=1, keepdims=True) + 1e-12; U = np.cross(T, [.1, .3, 1.]); U /= np.linalg.norm(U, axis=1, keepdims=True); V = np.cross(T, U); a = np.arange(sides + 1) / sides * 2 * np.pi; R = P[:, None] + (U[:, None] * np.cos(a)[None, :, None] + V[:, None] * np.sin(a)[None, :, None]) * rad; return np.concatenate([R, R[:1]]) if close else R
def glasses(S, **k):
    """thin metal glasses: two rims, a bridge, two arms to the ears"""
    X = S.X[:mh.NB]; e = (S.eye[0] + S.eye[1]) / 2; wh = np.zeros(NBN); wh[ix['head']] = 1; O = None; z0 = max(S.eye[0][2], S.eye[1][2]) + S.eyeR + .0105; q = X - e; br = X[(np.abs(q[:, 0]) < .006) & (np.abs(q[:, 1] + .002) < .006) & (q[:, 2] > 0)][:, 2].max(); z0 = max(z0, br + .001)
    def put(R, close=False):
        nonlocal O
        u = np.stack(np.meshgrid(np.linspace(.1, .9, R.shape[1]), np.linspace(.1, .9, R.shape[0])), 2); g = grid(R, 'glasses', S, False, wh, u, **k); O = g if O is None else merge(O, g)
    for s, E in zip((1, -1), S.eye):
        a = np.arange(18) / 18 * 2 * np.pi; c = np.array([E[0] + s * .0015, E[1] - .0035, z0]); w, h = .0235, .0185; sq = lambda v: np.sign(v) * np.abs(v) ** .72; rim = np.stack([c[0] + sq(np.cos(a)) * w, c[1] + sq(np.sin(a)) * h, z0 - np.abs(sq(np.cos(a)) * w + s * (E[0] * s)) * 0 - .0035 * (sq(np.cos(a)) * s) ** 3 * (sq(np.cos(a)) * s > 0)], 1); put(tube(rim, .0011, 4, True)); hx = c[0] + s * w; y = c[1] + .008; side = np.percentile(np.abs(X[(np.abs(q[:, 1] - .004) < .010) & (q[:, 2] < -.045) & (q[:, 2] > -.066)][:, 0]), 75) + .0015; ear = e[2] - .082; put(tube([[hx, y, z0 - .004], [s * (max(side - .002, abs(hx)) + .001), y, z0 - .010], [s * side, y + .001, e[2] - .045], [s * side, y, ear], [s * (side - .003), y - .018, ear - .014]], .0011, 4))
    b0, b1 = S.eye[1][0] + .0235 - .0015, S.eye[0][0] - .0235 + .0015; put(tube([[b0, e[1] + .001, z0], [0, e[1] + .0045, z0 + .0018], [b1, e[1] + .001, z0]], .0011, 4)); O.name = 'glasses'; return O

def merge(a, b):
    o, p = len(a.x), int(a.pid.max()) + 1; a.f = np.concatenate([a.f, b.f + o]); a.pid = np.concatenate([a.pid, b.pid + p])
    for z in Part.KEYS:
        if z != 'pid': setattr(a, z, np.concatenate([getattr(a, z), getattr(b, z)]))
    return a

def hood(S, top, **k):
    """a hood that hangs down the back: it comes out of the neckline at the front, lies around the neck and falls into a soft pouch behind, its opening as a fold on top"""
    J = S.J; nk = J[ix['neck_01']]; ni, nj = 37, 19; P = np.zeros((nj, ni, 3)); use = np.unique(top.f); T = top.x[use]; bk0 = T[(np.abs(T[:, 0]) < .03) & (T[:, 1] < nk[1] - .02) & (T[:, 1] > nk[1] - .16)]
    zb = lambda y: np.interp(y, *(lambda o: (bk0[o, 1], bk0[o, 2]))(np.argsort(bk0[:, 1]))) if False else bk0[np.argmin(np.abs(bk0[:, 1] - y) + (bk0[:, 2] - bk0[:, 2].min()) * .5), 2]
    for i in range(ni):
        s = i / (ni - 1) * 2 - 1; a = s * np.pi * .90; bk = np.clip((np.cos(np.pi * (1 - abs(s))) * -1 + 1) / 2, 0, 1); th = np.pi * (1 - abs(s)); bk = (1 + np.cos(s * np.pi)) / 2; ang = s * np.pi * .90; ex, ez = np.sin(ang), -np.cos(ang); hw = .073; hz = .070; c = np.array([ex * hw, nk[1] - .030 + .024 * bk - .040 * (1 - bk) ** 2.2, nk[2] - .004 + ez * hz]); out = np.array([ex, 0, ez]); r1 = .010 + .020 * bk; r2 = .012 + .030 * bk ** 1.3
        for j in range(nj):
            t = 2 * np.pi * j / (nj - 1); x, y = np.cos(t), np.sin(t); lowp = np.clip(-y, 0, 1); dip = .018 * bk ** 1.2 * np.exp(-((t - np.pi / 2) / .42) ** 2); p = c + out * (x * r1 * (1 + .25 * lowp * bk) + r1 * .55) + np.array([0, y * r2 - dip, 0]); p[1] -= lowp ** 1.2 * (.075 * bk ** 3.2); p[2] -= lowp * .012 * bk ** 2; p += out * (.0035 * np.sin(4.7 * ang + 1.2 * t) * bk + .0025 * np.sin(9 * ang - 2 * t + 1) * bk); P[j, i] = p
    p = grid(P[:, ::-1], 'hood', S, False, None, None, **k); g = p.pid.reshape(nj, ni); g[-1] = g[0]; p.pid = np.unique(g.ravel(), return_inverse=True)[1]; hw = p.w[:, ix['head']]; p.w[:, ix['neck_01']] += hw; p.w[:, ix['head']] = 0; nw = p.w[:, ix['neck_01']] * .6; p.w[:, ix['neck_01']] -= nw; p.w[:, ix['spine_03']] += nw; return p

def fewer(p, want, lock_=False):
    """the triangles left at each step. lock_: points marked in p.lock stay"""
    n = int(p.pid.max()) + 1; X = np.zeros((n, 3)); X[p.pid] = p.x; im = np.zeros(n, np.float32); np.maximum.at(im, p.pid, p.imp.astype(np.float32)); tri = p.f.astype(np.int32).copy(); out = np.zeros(len(tri) * 3 * len(want), np.int32); got = np.zeros(len(want), np.int32); lock = np.zeros(n, np.int8); np.maximum.at(lock, p.pid, p.lock.astype(np.int8)) if lock_ and hasattr(p, 'lock') else None
    lib.fewer(len(tri), i4(tri), len(p.x), i4(p.pid.astype(np.int32).copy()), n, f8(X.copy()), f4(im), lock.ctypes.data_as(ctypes.c_char_p), len(want), i4(np.array(want, np.int32)), i4(out), i4(got)); o, r = 0, []
    for g in got: r.append(out[o * 3:(o + g) * 3].reshape(-1, 3).copy()); o += g
    return r

def scene(T):
    """what the rays meet: triangles n x 3 x 3"""
    T = np.ascontiguousarray(T, np.float32); n = len(T); z = np.zeros((n, 3), np.float32); g = np.zeros(n, np.int32); l = np.zeros(13, np.float32); lib.setup(n, f4(T), f4(z), f4(z), i4(g), 0, f4(l))
def occ(x, n, reach=.35, off=.0015, rays=96): x = np.ascontiguousarray(x, np.float32); n = np.ascontiguousarray(n, np.float32); o = np.zeros(len(x), np.float32); lib.occ(len(x), f4(x), f4(n), ctypes.c_float(reach), ctypes.c_float(off), rays, f4(o)); return o
def away(x, d, off, reach): x = np.ascontiguousarray(x, np.float32); d = np.ascontiguousarray(d, np.float32); o = np.zeros(len(x), np.float32); lib.away(len(x), f4(x), f4(d), ctypes.c_float(off), ctypes.c_float(reach), f4(o)); return o
