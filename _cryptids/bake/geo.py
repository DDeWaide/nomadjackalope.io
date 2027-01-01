"""Everything that stands still: a heap of triangles with colour, surface and, later, its place in the picture of the light. Metres; an alcove is built
in front of its creature: the creature stands at the origin and looks along +z, the visitor stands at z > 1.55, the painted wall is at z = -1.75."""
import numpy as np
from clay import Beast, MAT, lin, nor, euler, ico, nor_rows
V = lambda *a: np.array(a, float)
class Geo:
    def __init__(s, seed=1): s.P = []; s.M = np.eye(4); s.k = 0; s.R = np.random.default_rng(seed); s.L = []; s.ref = {}; s.fence = None
    def at(s, phi, r, k): c, q = np.cos(phi), np.sin(phi); s.k = k; s.M = np.array([[c, 0, -q, q * r], [0, 1, 0, 0], [q, 0, c, -c * r], [0, 0, 0, 1.]])
    def add(s, v, f, n, uv, c, mat, gloss=.05, glow=0., flat=False, two=False, light=True):
        v = np.asarray(v, float); v = v if s.fence is None else s.fence(v); f = np.asarray(f, int); n = np.asarray(n, float); k = len(v); c = np.asarray(c, float); c = np.broadcast_to(c, (k, 3)).copy() if c.ndim == 1 else c; mt = np.full(k, MAT[mat] if isinstance(mat, str) else mat) if np.ndim(mat) == 0 else np.asarray(mat); R = s.M[:3, :3]
        s.P.append(dict(v=v @ R.T + s.M[:3, 3], f=f, n=nor_rows(n @ R.T), uv=np.asarray(uv, float), c=c, m=mt, g=np.broadcast_to(np.asarray(gloss, float), (k,)).copy(), l=np.broadcast_to(np.asarray(glow, float), (k,)).copy(), k=s.k, flat=flat, two=two, light=light))
    def lin(s, c, j=0.): c = np.array(lin(c)); return c * (1 + (s.R.random() - .5) * 2 * j)
    def quad(s, a, b, c, d, col, mat='plain', j=0., off=None, **k):
        """a b c d run round the face the way a clock does not, seen from in front"""
        p = np.array([a, b, c, d], float); n = nor(np.cross(p[1] - p[0], p[3] - p[0])); u = nor(p[1] - p[0]); w = np.cross(n, u); o = off if off is not None else p[0]; q = p - o; s.add(p, [[0, 1, 2], [0, 2, 3]], np.tile(n, (4, 1)), np.stack([q @ u, q @ w], 1), s.lin(col, j), mat, **k)
    def box(s, c, z, col, mat='wood', turn=(0, 0, 0), bev=.008, j=.08, grain=1, **k):
        """a box with rounded edges: middle, size. grain: the way the wood runs (0 x, 1 y, 2 z)"""
        c = V(*c); h = V(*z) / 2; Q = euler(turn); b = min(bev, h.min() * .49); i = h - b; vv = []; nn = []; uu = []; F = []; col = s.lin(col, j); off = s.R.random(2) * 3
        def put(ps, ns, t): z0 = len(vv); vv.extend(ps); nn.extend(ns); uu.extend(t); return z0
        for ax in range(3):
            for sg in (-1, 1):
                a, e = [q for q in range(3) if q != ax]; P = []; N = []; U = []
                for sa, se in ((-1, -1), (1, -1), (1, 1), (-1, 1)): p = np.zeros(3); p[ax] = sg * h[ax]; p[a] = sa * i[a]; p[e] = se * i[e]; m = np.zeros(3); m[ax] = sg; P.append(p); N.append(m); g = grain if grain != ax else (grain + 1) % 3; o = [q for q in range(3) if q not in (ax, g)][0]; U.append((p[o] + off[0] + ax, p[g] + off[1]))
                z0 = put(P, N, U); T = [[0, 1, 2], [0, 2, 3]]; flip = np.dot(np.cross(P[1] - P[0], P[3] - P[0]), N[0]) < 0; F += [[z0 + q for q in (t[::-1] if flip else t)] for t in T]
        for ax in range(3):         # the twelve edges
            a, e = [q for q in range(3) if q != ax]
            for sa in (-1, 1):
                for se in (-1, 1):
                    P = []; N = []; U = []
                    for t, w in ((-1, 0), (1, 0), (1, 1), (-1, 1)): p = np.zeros(3); m = np.zeros(3); p[ax] = t * i[ax]; p[a] = sa * (h[a] if not w else i[a]); p[e] = se * (i[e] if not w else h[e]); m[a if not w else e] = sa if not w else se; P.append(p); N.append(m); U.append((w * b * 2 + off[0], p[ax] + off[1]))
                    z0 = put(P, N, U); flip = np.dot(np.cross(P[1] - P[0], P[3] - P[0]), N[0] + N[2]) < 0; F += [[z0 + q for q in (t[::-1] if flip else t)] for t in ([0, 1, 2], [0, 2, 3])]
        s.add(np.array(vv) @ Q.T + c, F, np.array(nn) @ Q.T, uu, col, mat, **k)
    def plank(s, a, b, w, t, col, mat='wood', up=(0, 1, 0), **k):
        """a board from a to b, w wide and t thick"""
        a, b = V(*a), V(*b); d = b - a; L = np.linalg.norm(d); y = d / L; z = nor(V(*up) - y * np.dot(up, y)) if abs(np.dot(nor(up), y)) < .98 else nor(np.cross(y, (1, 0, .2))); x = np.cross(y, z); Q = np.stack([x, y, z], 1); m = s.M.copy(); s.M = m @ np.vstack([np.hstack([Q, ((a + b) / 2)[:, None]]), [0, 0, 0, 1]]); s.box((0, 0, 0), (w, L, t), col, mat, **k); s.M = m
    def lathe(s, prof, col, mat='stone', sides=20, c=(0, 0, 0), flute=0, depth=.0, cap=False, a0=0., a1=2 * np.pi, smooth=True, **k):
        """a profile of (radius, height) turned round an upright axis"""
        p = np.array(prof, float); m = len(p); A = np.linspace(a0, a1, sides + 1); t = np.gradient(p, axis=0) if smooth else None; run = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]); vv = []; nn = []; uu = []; F = []; al = p[:, 0].max()
        segs = [(0, m)] if smooth else [(i, i + 2) for i in range(m - 1)]
        for lo, hi in segs:
            z0 = len(vv); q = p[lo:hi]; tt = t[lo:hi] if smooth else np.tile(q[1] - q[0], (2, 1)); n2 = nor_rows(np.stack([tt[:, 1], -tt[:, 0]], 1))
            for i in range(hi - lo):
                for a in A: r = q[i, 0] * (1 - depth * (abs(np.sin(a * flute / 2)) if flute else 0)); vv.append((np.sin(a) * r, q[i, 1], np.cos(a) * r)); nn.append((np.sin(a) * n2[i, 0], n2[i, 1], np.cos(a) * n2[i, 0])); uu.append((a * al, run[lo + i]))
            w = sides + 1; F += [t_ for i in range(hi - lo - 1) for j in range(sides) for t_ in ([z0 + i * w + j, z0 + i * w + j + 1, z0 + (i + 1) * w + j + 1], [z0 + i * w + j, z0 + (i + 1) * w + j + 1, z0 + (i + 1) * w + j])]
        s.add(np.array(vv) + V(*c), F, nn, uu, s.lin(col, k.pop('j', .04)), mat, **k)
        if cap: i = -1 if cap is True or cap > 0 else 0; r, y = p[i]; s.disc((c[0], c[1] + y, c[2]), r, col, mat, sides=sides, up=1 if i else -1)
    def disc(s, c, r, col, mat='stone', sides=24, up=1, r0=0., **k): A = np.linspace(0, 2 * np.pi, sides + 1); v = [(np.sin(a) * q, 0, np.cos(a) * q) for q in (r0, r) for a in A]; w = sides + 1; F = [t for j in range(sides) for t in ([j, w + j, w + j + 1], [j, w + j + 1, j + 1])]; F = [t if up > 0 else t[::-1] for t in F]; s.add(np.array(v) + V(*c), F, np.tile((0, up, 0), (len(v), 1)), [(x, z) for x, _, z in v], s.lin(col), mat, **k)
    def tube(s, pts, r, col, mat='wood', sides=7, cap=True, j=.05, **k): b = Beast('t', [('o', None, (0, 0, 0))]); b.lumps.clear(); b.tube(pts, r, 'o', col, sides=sides, cap=cap); s.beast(b, mat=mat, j=j, **k)
    def rock(s, c, z, col, seed=0, fine=2, rough=.25, mat='stone', turn=(0, 0, 0), j=.08, flatten=None, **k):
        v, f = ico(fine); r = np.random.default_rng(seed); d = sum(a * np.sin((v @ (r.random((3, 3)) * 2 - 1).T * q + r.random(3) * 6).sum(1)) for q, a in ((2.2, .5), (4.1, .33), (7.7, .2), (13., .1))); p = v * (1 + rough * d[:, None]) * V(*z); Q = euler(turn); p = p @ Q.T
        if flatten is not None: p[:, 1] = np.maximum(p[:, 1], flatten - c[1])
        g = np.cross(p[f[:, 1]] - p[f[:, 0]], p[f[:, 2]] - p[f[:, 0]]); n = np.zeros_like(p); [np.add.at(n, f[:, q], g) for q in range(3)]; s.add(p + V(*c), f, n, np.stack([np.arctan2(np.abs(v[:, 0]), v[:, 2]) * np.mean(z), p[:, 1]], 1), s.lin(col, j), mat, **k)
    def beast(s, b, mat=None, col=None, M=None, j=0., gloss=None, arr=None, **k):
        """something made with the tools for creatures, standing still"""
        m = arr if arr is not None else b.build(); v, n = m['v'], m['n']
        if M is not None: v = v @ M[:3, :3].T + M[:3, 3]; n = n @ M[:3, :3].T
        c = m['c'] if col is None else np.tile(lin(col), (len(v), 1)) * (.8 + .4 * m['c'].mean(1, keepdims=True) / max(1e-6, m['c'].mean())); s.add(v, m['f'], n, m['uv'], c * (1 + (s.R.random() - .5) * 2 * j), m['m'] if mat is None else mat, gloss=m['g'] if gloss is None else gloss, glow=m['l'], **k)
    def grass(s, n, where, h=.22, col=(84, 96, 48), tip=None, w=.012, lean=.35, vary=.3):
        """blades: three points each, lit as one"""
        c = np.array(lin(col)); e = np.array(lin(tip if tip is not None else col)); v = []; F = []; N = []; C = []; U = []
        for i in range(n):
            p = V(*where(s.R)); a = s.R.random() * 6.28; H = h * (.55 + .8 * s.R.random()); d = V(np.cos(a), 0, np.sin(a)); l = V(*(s.R.random(3) - .5)) * 2 * lean * H; l[1] = 0; t = 1 + (s.R.random() - .5) * 2 * vary; z = len(v); v += [p - d * w, p + d * w, p + V(0, H, 0) + l]; F.append([z, z + 1, z + 2]); N += [(-d[2] * .4, .9, d[0] * .4)] * 3; C += [c * t * .6, c * t * .6, e * t * 1.15]; U += [(0, 0), (.02, 0), (.01, H)]
        s.add(v, F, N, U, np.clip(C, 0, 1), 'plain', flat=True, two=True)
    def leaves(s, n, where, size=.05, cols=((92, 60, 32), (110, 78, 36), (70, 52, 34)), up=.9):
        v = []; F = []; N = []; C = []; U = []
        for i in range(n): p = V(*where(s.R)); m = nor(V(*(s.R.random(3) - .5)) * (1 - up) * 2 + V(0, 1, 0) * up); a = nor(np.cross(m, V(*(s.R.random(3) - .5)))); b = np.cross(m, a); z = len(v); l = size * (.6 + .8 * s.R.random()); v += [p - a * l, p + b * l * .42 + m * l * .12, p + a * l, p - b * l * .42 + m * l * .12]; F += [[z, z + 1, z + 2], [z, z + 2, z + 3]]; N += [m] * 4; c = np.array(lin(cols[s.R.integers(len(cols))])) * (.7 + .6 * s.R.random()); C += [c] * 4; U += [(0, 0), (l, l), (2 * l, 0), (l, -l)]
        s.add(v, F, N, U, np.clip(C, 0, 1), 'plain', flat=True, two=True)
    def lamp(s, p, col, power, r=.05, group=None, aim=None, cone=(.55, .85), key=False, name=None):
        """a light. aim: a spotlight; key: the one the creature is lit by"""
        q = s.M @ np.append(V(*p), 1); d = s.M[:3, :3] @ nor(V(*aim) - V(*p)) if aim is not None else V(0, 0, 0); s.L.append(dict(p=q[:3], c=np.array(lin(col)) * power, r=r, g=s.k if group is None else group, d=d, cone=cone if aim is not None else (-2, -3), key=key, name=name))

def pose(b, turns, arr=None):
    """bends a creature's bones (euler angles by name) and returns its net, for statues"""
    m = {k: v.copy() for k, v in (arr or b.build()).items()}; n = len(b.B); R = [None] * n; P = [None] * n; J = np.array([b.J[q] for q in b.B])
    for i, q in enumerate(b.B): r = euler(turns.get(q, (0, 0, 0))); p = b.P[i]; R[i] = r if p < 0 else R[p] @ r; P[i] = J[i] + V(*turns.get('move', (0, 0, 0))) if p < 0 else P[p] + R[p] @ (J[i] - J[p])
    v = np.zeros_like(m['v']); w = np.zeros_like(v)
    for k in range(4):
        for i in range(n):
            t = m['b'][:, k] == i
            if t.any(): v[t] += m['w'][t, k:k + 1] * ((m['v'][t] - J[i]) @ R[i].T + P[i]); w[t] += m['w'][t, k:k + 1] * (m['n'][t] @ R[i].T)
    m['v'] = v; m['n'] = nor_rows(w); return m
