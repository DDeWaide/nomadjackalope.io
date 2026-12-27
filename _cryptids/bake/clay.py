"""The workshop for the creatures. Bodies are bones and muscles as cones and eggs that melt into each other (the clay of the Badlands' animals,
_badlands/bake/sculpt.py), with a skin drawn over them. What has to be thin or sharp is made straight away: horns, claws, teeth, wings, feathers, tufts of hair.
A creature stands at the origin, looks along +z, y is up, lengths in metres. All of it ends up in one net with one skeleton, so it is one draw."""
import json, pathlib, sys
import numpy as np
from numba import njit, prange
from skimage.measure import marching_cubes
import pyfqmr
ROOT = pathlib.Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / '_badlands' / 'bake')); from sculpt import one, dist, grid, raster   # noqa: E402

# surfaces: the layer of the detail picture each one looks up (bake/skins.py draws them in this order)
MAT = {n: i for i, n in enumerate('plain fur scales hide cloth metal stone feather wood brick earth plaster bark paint sand leaves'.split())}
NF = 24     # one shape: kind, a, b, r0 r1 r2, melt | bone, colour, surface, gloss, lie of the hair, hair, glow, -, -

@njit(parallel=True, fastmath=True)
def skin(S, P, nb, reach):
    n = P.shape[0]; N = np.empty((n, 3)); Wt = np.zeros((n, nb)); C = np.zeros((n, 3)); M = np.zeros(n); G = np.zeros(n); F = np.zeros((n, 3)); H = np.zeros(n); L = np.zeros(n); A = np.empty(n); UV = np.zeros((n, 2)); e = reach * .003
    for v in prange(n):
        x, y, z = P[v]; gx = gy = gz = 0.
        for it in range(3):
            d0 = dist(S, x, y, z, False); gx = dist(S, x + e, y, z, False) - dist(S, x - e, y, z, False); gy = dist(S, x, y + e, z, False) - dist(S, x, y - e, z, False); gz = dist(S, x, y, z + e, False) - dist(S, x, y, z - e, False); l = np.sqrt(gx * gx + gy * gy + gz * gz) + 1e-12; gx /= l; gy /= l; gz /= l; q = min(max(d0, -e * 4), e * 4); x -= gx * q; y -= gy * q; z -= gz * q
        P[v, 0] = x; P[v, 1] = y; P[v, 2] = z; N[v, 0] = gx; N[v, 1] = gy; N[v, 2] = gz; sw = 0.; sc = 0.; su = 0.; best = 1e9
        for i in range(S.shape[0]):
            s = S[i]
            if s[0] >= 2: continue
            d = max(0., one(s, x, y, z)); w = np.exp(-d / (.30 * s[10] + .008 * reach)); c = np.exp(-d / (.13 * s[10] + .0018 * reach)); Wt[v, int(s[11])] += w; sw += w; sc += c
            for k in range(3): C[v, k] += c * s[12 + k]; F[v, k] += c * s[17 + k]
            G[v] += c * s[16]; H[v] += c * s[20]; L[v] += c * s[21]
            if d < best: best = d; M[v] = s[15]
            # where on the shape: how far round it, folded at the front and at the back so that no seam shows, and how far along it
            if s[0] == 0: ax = s[4] - s[1]; ay = s[5] - s[2]; az = s[6] - s[3]; rm = .5 * (s[7] + s[8]); ox = s[1]; oy = s[2]; oz = s[3]
            else: ax = s[17]; ay = s[18]; az = s[19]; rm = (s[4] + s[5] + s[6]) / 3.; ox = s[1]; oy = s[2]; oz = s[3]
            l = np.sqrt(ax * ax + ay * ay + az * az) + 1e-9; ax /= l; ay /= l; az /= l; px = x - ox; py = y - oy; pz = z - oz; t = px * ax + py * ay + pz * az
            if abs(az) < .92: rx = -az * ax; ry = -az * ay; rz = 1. - az * az
            else: rx = -ay * ax; ry = 1. - ay * ay; rz = -ay * az
            l = np.sqrt(rx * rx + ry * ry + rz * rz) + 1e-9; rx /= l; ry /= l; rz /= l; bx = ay * rz - az * ry; by = az * rx - ax * rz; bz = ax * ry - ay * rx
            th = abs(np.arctan2(px * bx + py * by + pz * bz, px * rx + py * ry + pz * rz)); cu = np.exp(-d / (.0011 * reach)) + 1e-12; su += cu; UV[v, 0] += cu * th * rm; UV[v, 1] += cu * t
        for k in range(nb): Wt[v, k] /= sw
        for k in range(3): C[v, k] /= sc
        G[v] /= sc; H[v] /= sc; L[v] /= sc; UV[v, 0] /= su; UV[v, 1] /= su; fn = F[v, 0] * gx + F[v, 1] * gy + F[v, 2] * gz; F[v, 0] -= fn * gx; F[v, 1] -= fn * gy; F[v, 2] -= fn * gz; l = np.sqrt((F[v] ** 2).sum()) + 1e-9
        for k in range(3): F[v, k] /= l
        a = 0.
        for t, w in ((.015, .28), (.04, .28), (.09, .24), (.18, .20)): r = t * reach; a += w * min(1., max(0., dist(S, x + gx * r, y + gy * r, z + gz * r, False) / r))
        A[v] = a
    return N, Wt, C, M, G, F, H, L, A, UV

lin = lambda c: tuple((np.clip(np.asarray(c, float), 0, 255) / 255) ** 2.2)
nor = lambda v: np.asarray(v, float) / (np.linalg.norm(v) + 1e-12)

class Beast:
    """one creature: bones, clay, and whatever is added by hand"""
    def __init__(s, name, bones, step=.014, tris=5200):
        s.name = name; s.step = step; s.tris = tris; s.B = []; s.I = {}; s.J = {}; s.P = []; s.lumps = []; s.cur = None; s.parts = []; s.R = np.random.default_rng(sum(map(ord, name))); s.tufts = []; s.meta = {}
        for n, par, j in bones: s.bone(n, par, j)
        s.clay()
    # ---------- bones ----------
    def bone(s, n, par, j):
        s.I[n] = len(s.B); s.B.append(n); s.P.append(s.I[par] if par else -1); s.J[n] = np.array(j, float); return n
    def pair(s, n, par, j):
        """a bone and its mirror image: name ends in L (x > 0) and R"""
        s.bone(n, par, j); q = s_mirror(par) if par else par; s.bone(s_mirror(n), q if q in s.I else par, (-j[0], j[1], j[2]))
    # ---------- clay ----------
    def clay(s, step=None, tris=None, tuft=None, over=False):
        """starts a new lump: its own fineness, melted only into itself"""
        s.cur = dict(S=[], step=step or s.step, tris=tris or s.tris, tuft=tuft, over=over); s.lumps.append(s.cur)
    def _add(s, t, a, b, r, melt, bone, col, mat='hide', gloss=0., flow=None, hair=0., glow=0.):
        if flow is None: flow = np.subtract(b, a) if t in (0, 3) else (0, -1, 0)
        f = nor(flow); s.cur['S'].append([t, *a, *b, *(list(r) + [0, 0, 0])[:3], melt, s.I[bone] if bone is not None else 0, *lin(col), MAT[mat], gloss, *f, hair, glow, 0, 0])
    def cone(s, a, b, r0, r1, melt, bone, col, **k): s._add(0, a, b, (r0, r1), melt, bone, col, **k)
    def egg(s, c, r, melt, bone, col, turn=(0, 0, 0), **k): s._add(1, c, r, turn, melt, bone, col, **k)
    def cut(s, c, r, melt, turn=(0, 0, 0)): s._add(2, c, r, turn, melt, None, (0, 0, 0))
    def cutc(s, a, b, r0, r1, melt): s._add(3, a, b, (r0, r1), melt, None, (0, 0, 0))
    def both(s, f):
        """what f adds, and its mirror image on the bones of the other side"""
        n = len(s.cur['S']); m = len(s.parts); f(); X = 2 * getattr(s, 'midx', 0.); mirror = {s.I[a]: s.I[s_mirror(a)] for a in s.B if s_mirror(a) in s.I}
        for q in [list(q) for q in s.cur['S'][n:]]:
            q[1] = X - q[1]; q[11] = mirror.get(q[11], q[11]); q[17] = -q[17]
            if q[0] in (0, 3): q[4] = X - q[4]
            else: q[8] = -q[8]; q[9] = -q[9]
            s.cur['S'].append(q)
        for p in [dict(p) for p in s.parts[m:]]:
            p['v'] = p['v'] * [-1, 1, 1] + [X, 0, 0]; p['n'] = p['n'] * [-1, 1, 1]; p['f'] = p['f'][:, ::-1]; p['b'] = np.array([[mirror.get(int(b), int(b)) for b in r] for r in p['b']]); p['ph'] = (p['ph'] + .37) % 1.; s.parts.append(p)
    # ---------- made by hand ----------
    def part(s, v, f, bones, col, mat='plain', gloss=0., glow=0., ao=1., n=None, uv=None, sway=0., phase=None, w=None):
        """bones: one name, a name for each point, or (points x 4 numbers) with w their shares"""
        v = np.asarray(v, float); f = np.asarray(f, int); k = len(v); full = lambda a, d: np.broadcast_to(np.asarray(a, float), (k, d) if d > 1 else (k,)).copy()
        if n is None:
            g = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]); n = np.zeros_like(v)
            for q in range(3): np.add.at(n, f[:, q], g)
            n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-12
        if isinstance(bones, str): b = np.zeros((k, 4), int); b[:, 0] = s.I[bones]; w = np.tile([1., 0, 0, 0], (k, 1))
        elif w is None: b = np.zeros((k, 4), int); b[:, 0] = [s.I[q] for q in bones]; w = np.tile([1., 0, 0, 0], (k, 1))
        else: b = np.asarray(bones, int); w = np.asarray(w, float)
        c = np.asarray(col, float); c = np.array([lin(q) for q in c]) if c.ndim == 2 else full(lin(c), 3)
        s.parts.append(dict(v=v, f=f, n=np.asarray(n, float), b=b, w=w, c=c, m=np.full(k, MAT[mat]), g=full(gloss, 1), l=full(glow, 1), a=full(ao, 1), uv=np.zeros((k, 2)) if uv is None else np.asarray(uv, float), s=full(sway, 1), ph=full(s.R.random() if phase is None else phase, 1))); return s.parts[-1]
    def ball(s, c, r, bone, col, fine=1, turn=None, **k):
        v, f = ico(fine); r = np.broadcast_to(r, 3).astype(float); n = v / r; n /= np.linalg.norm(n, axis=1, keepdims=True); p = v * r
        if turn is not None: Q = euler(turn); p = p @ Q.T; n = n @ Q.T
        return s.part(p + c, f, bone, col, n=n, uv=np.stack([np.abs(np.arctan2(v[:, 0], v[:, 2])) * r.mean(), v[:, 1] * r[1]], 1), **k)
    def tube(s, pts, rad, bones, col, sides=7, cap=True, flat=1., up=(0, 0, 1), **k):
        """a hose along points: a radius, a bone (or two with a share) and a colour for each of them"""
        p = np.asarray(pts, float); m = len(p); rad = np.broadcast_to(rad, m).astype(float); t = np.gradient(p, axis=0); t /= np.linalg.norm(t, axis=1, keepdims=True) + 1e-12; e = nor(np.asarray(up, float) - t[0] * np.dot(up, t[0])) if abs(np.dot(nor(up), t[0])) < .97 else nor(np.cross(t[0], (1, 0, .3))); V = []; N = []; U = []; run = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))])
        for i in range(m):
            e = nor(e - t[i] * np.dot(e, t[i])); q = np.cross(t[i], e)
            for j in range(sides): a = 2 * np.pi * j / sides; d = e * np.cos(a) * flat + q * np.sin(a); V.append(p[i] + d * rad[i]); N.append(nor(d)); U.append((abs(a if a <= np.pi else 2 * np.pi - a) * rad.mean(), run[i]))
        F = [[i * sides + j, i * sides + (j + 1) % sides, (i + 1) * sides + (j + 1) % sides] for i in range(m - 1) for j in range(sides)] + [[i * sides + j, (i + 1) * sides + (j + 1) % sides, (i + 1) * sides + j] for i in range(m - 1) for j in range(sides)]
        if cap:
            for i, o in ((0, -1), (m - 1, 1)): V.append(p[i] + t[i] * rad[i] * .35 * o); N.append(t[i] * o); U.append((0, run[i])); z = len(V) - 1; F += [[z, i * sides + (j + 1) % sides, i * sides + j][::-o] for j in range(sides)]
        ring = np.array([i for i in range(m) for _ in range(sides)] + ([0, m - 1] if cap else [])); c = np.array([col(i / (m - 1), 2 * np.pi * j / sides) for i in range(m) for j in range(sides)] + ([col(0, 0), col(1, 0)] if cap else []), float) if callable(col) else np.asarray(col, float); c = c[ring] if c.ndim == 2 and not callable(col) else c
        if isinstance(bones, str): b, w = bones, None
        elif isinstance(bones[0], str): b, w = [bones[i] for i in ring], None
        else: b = np.zeros((len(ring), 4), int); w = np.zeros((len(ring), 4)); b[:, :2] = [[s.I[bones[i][0]], s.I[bones[i][1]]] for i in ring]; w[:, 0] = [1 - bones[i][2] for i in ring]; w[:, 1] = [bones[i][2] for i in ring]
        for q in ('gloss', 'glow', 'ao', 'sway'):
            if q in k and np.ndim(k[q]) == 1: k[q] = np.asarray(k[q], float)[ring]
        return s.part(V, F, b, c, n=N, uv=U, w=w, **k)
    def spike(s, a, b, r, bone, col, sides=5, tip=None, bend=None, **k):
        """a claw, a tooth, a horn: bend is where its middle is pulled to"""
        a = np.asarray(a, float); b = np.asarray(b, float); q = (a + b) / 2 + (np.asarray(bend, float) if bend is not None else 0); t = [0, .35, .7, 1] if bend is not None else [0, 1]; p = [a * (1 - u) ** 2 + 2 * q * u * (1 - u) + b * u * u for u in t]; c = np.asarray(col, float); d = np.asarray(tip if tip is not None else col, float); return s.tube(p, [r * (1 - .97 * u ** 1.2) for u in t], bone, [c + (d - c) * u for u in t], sides=sides, cap=False, **k)
    def sheet(s, rows, bones, w, col, twist=True, **k):
        """a skin between rows of points (rows x columns x 3). Drawn from both sides"""
        g = np.asarray(rows, float); m, n = g.shape[:2]; i = np.arange((m - 1) * n).reshape(m - 1, n)[:, :-1].ravel(); F = np.concatenate([np.stack([i, i + n, i + 1], 1), np.stack([i + 1, i + n, i + n + 1], 1)]); c = np.asarray(col, float); c = c.reshape(-1, 3) if c.ndim == 3 else c
        run = np.linalg.norm(np.diff(g, axis=1), axis=2).cumsum(1); run = np.concatenate([np.zeros((m, 1)), run], 1); down = np.concatenate([np.zeros((1, n)), np.linalg.norm(np.diff(g, axis=0), axis=2).cumsum(0)], 0)
        for q in ('gloss', 'glow', 'ao', 'sway', 'phase'):
            if q in k and np.ndim(k[q]) == 2: k[q] = np.asarray(k[q], float).ravel()
        return s.part(g.reshape(-1, 3), F, np.asarray(bones).reshape(-1, 4), c, w=np.asarray(w, float).reshape(-1, 4), uv=np.stack([run.ravel(), down.ravel()], 1), **k)
    def feather(s, a, b, wide, up, bone, col, tip=None, curl=.0, **k):
        """one feather from a to b: a narrow leaf with a ridge"""
        a = np.asarray(a, float); b = np.asarray(b, float); d = b - a; L = np.linalg.norm(d); d = d / L; up = nor(np.asarray(up, float) - d * np.dot(up, d)); r = np.cross(d, up); V = []; C = []; c = np.asarray(col, float); e = np.asarray(tip if tip is not None else col, float); U = []
        for u, h in ((0, .28), (.45, 1.), (.82, .82), (1., .10)):
            m = a + d * L * u - up * curl * L * u * u
            for q in (-1, 0, 1): V.append(m + r * wide * h * q * .5 + up * (.10 * wide * h if q == 0 else 0)); C.append(c + (e - c) * u ** 1.5 * (1 if q else .7)); U.append((q * wide * .5 * h, u * L))
        F = [q for i in range(3) for j in range(2) for q in ([i * 3 + j, i * 3 + j + 1, i * 3 + j + 4], [i * 3 + j, i * 3 + j + 4, i * 3 + j + 3])]; k.setdefault('mat', 'feather'); return s.part(V, F, bone, C, uv=U, **k)
    def touch(s, p, d, lump=0, sink=.004, far=.6):
        """the place where a finger coming from p along d touches the clay"""
        S = np.array(s.lumps[lump]['S'], np.float64); p = np.array(p, float); d = nor(d); t = 0.
        for _ in range(60):
            q = dist(S, *(p + d * t), False)
            if q < .0008 or t > far: break
            t += q * .8
        return p + d * (t + sink)
    def outside(s, p, away, margin=.012, lumps=(0,)):
        """moves points along `away` until they are clear of the clay under them"""
        p = np.asarray(p, float).copy(); S = [np.array(s.lumps[i]['S'], np.float64) for i in lumps if s.lumps[i]['S']]
        for i in range(len(p)):
            for _ in range(24):
                d = min(dist(q, *p[i], False) for q in S)
                if d >= margin: break
                p[i] += away[i] * max(.002, (margin - d) * .9)
        return p
    # ---------- the finished net ----------
    def build(s):
        out = []
        for L in s.lumps:
            if not L['S']: continue
            S = np.array(L['S'], np.float64); add = S[S[:, 0] < 2]; co = (add[:, 0] == 0)[:, None]; ext = np.where(co, np.maximum(add[:, 7], add[:, 8])[:, None], add[:, 4:7].max(1)[:, None]); pad = L['step'] * 3
            lo = np.minimum(add[:, 1:4] - ext, np.where(co, add[:, 4:7] - ext, add[:, 1:4] - ext)).min(0) - pad; hi = np.maximum(add[:, 1:4] + ext, np.where(co, add[:, 4:7] + ext, add[:, 1:4] + ext)).max(0) + pad; reach = float((hi - lo).max()); st = L['step']; n = np.ceil((hi - lo) / st).astype(int) + 1
            D = grid(S, lo, st, *n, False); v, f, _, _ = marching_cubes(D, 0., spacing=(st,) * 3); v = v + lo; q = pyfqmr.Simplify(); q.setMesh(v, f); q.simplify_mesh(target_count=L['tris'], aggressiveness=4, preserve_border=False, verbose=False); a, b, _ = q.getMesh(); a = np.ascontiguousarray(a, np.float64); b = np.asarray(b, int); N, W, C, M, G, F, H, G2, A, UV = skin(S, a, len(s.B), reach); g = np.cross(a[b[:, 1]] - a[b[:, 0]], a[b[:, 2]] - a[b[:, 0]]); ok = np.linalg.norm(g, axis=1) > 1e-12; b = b[ok]; g = g[ok]
            if (g * N[b].mean(1)).sum() < 0: b = b[:, ::-1]
            o = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, o, 1)
            if o.shape[1] < 4: o = np.pad(o, ((0, 0), (0, 4 - o.shape[1]))); w = np.pad(w, ((0, 0), (0, 4 - w.shape[1])))
            w = w / w.sum(1, keepdims=True); m = dict(v=a, f=b, n=N, b=o, w=w, c=C, m=M.astype(int), g=G, l=G2, a=A, uv=UV, s=np.zeros(len(a)), ph=np.zeros(len(a))); out.append(m)
            m['_over'] = L['over']; m['_S'] = S
            if L['tuft']: out.append(s.hair(m, F, H, **L['tuft']))
        cloth = [m for m in out if m.get('_over')]
        for m in out:
            if '_S' not in m or m['_over']: continue
            for c in cloth:
                for i, p in enumerate(m['v']):
                    d = dist(c['_S'], *p, False)
                    if d < .014 and d > -.05: m['v'][i] = p - m['n'][i] * min(.030, max(0., d + .007))
        for m in out: m.pop('_over', 0); m.pop('_S', 0)
        out += s.parts; t = 0; M = {k: [] for k in out[0]}
        for p in out:
            for k in M: M[k].append(p[k] + t if k == 'f' else p[k])
            t += len(p['v'])
        s.M = {k: np.concatenate(q) for k, q in M.items()}; return s.M
    def hair(s, m, flow, hair, n=1400, wide=.34, lift=.42, vary=.30, sway=.0):
        """tufts: thin leaves that stand on the skin, each lying the way the hair lies there and as long as it is there"""
        f = m['f']; v = m['v']; ar = np.linalg.norm(np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]), axis=1); h = hair[f].mean(1); p = ar * np.where(h > .004, np.clip(h, .012, .2) ** -.6, 0); p /= p.sum(); t = s.R.choice(len(f), n, p=p); r1 = np.sqrt(s.R.random(n)); r2 = s.R.random(n); B = np.stack([1 - r1, r1 * (1 - r2), r1 * r2], 1)[:, :, None]
        mix = lambda a: (a[f[t]] * (B if a.ndim == 2 else B[:, :, 0])).sum(1); P = mix(v); N = mix(m['n']); N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-9; D = mix(flow); D -= N * (D * N).sum(1, keepdims=True); D /= np.linalg.norm(D, axis=1, keepdims=True) + 1e-9; X = np.cross(N, D); L = mix(hair) * (.7 + .6 * s.R.random(n)); turn = (s.R.random(n) - .5) * .9; D = D * np.cos(turn)[:, None] + X * np.sin(turn)[:, None]; X = np.cross(N, D); tone = 1 + (s.R.random(n) - .5) * 2 * vary; C = mix(m['c']) * tone[:, None]
        a = P - N * .004; e = P + (D + N * lift) * (L / np.sqrt(1 + lift * lift))[:, None]; k = (L * wide)[:, None] * .5; V = np.stack([a - X * k, a + X * k, e], 1).reshape(-1, 3); near = f[t, np.argmax(B[:, :, 0], 1)]; q = np.repeat
        return dict(v=V, f=np.arange(3 * n).reshape(-1, 3), n=q(nor_rows(N + D * .25), 3, 0), b=q(m['b'][near], 3, 0), w=q(m['w'][near], 3, 0), c=(q(C, 3, 0) * np.tile([.72, .72, 1.18], n)[:, None]), m=q(m['m'][near], 3), g=q(m['g'][near], 3), l=q(mix(m['l']), 3), a=q(mix(m['a']), 3) * np.tile([.55, .55, 1.], n), uv=np.stack([q(s.R.random(n), 3), np.tile([0., 0., .2], n)], 1), s=np.tile([0, 0, 1.], n) * sway, ph=q(s.R.random(n), 3))
    def pack(s, scale):
        """32 bytes a point: place and shade, facing and gloss, colour and glow, four bones, their shares, place on the surface, surface and sway"""
        m = s.M; n = len(m['v']); w = np.round(m['w'] / m['w'].sum(1, keepdims=True) * 255).astype(int); w[:, 0] += 255 - w.sum(1); k = np.flatnonzero(w[:, 0] < 0); w[k, w[k].argmax(1)] += w[k, 0]; w[k, 0] = 0; d = np.dtype([('p', '<i2', 3), ('a', '<i2'), ('n', 'i1', 3), ('g', 'i1'), ('c', 'u1', 3), ('l', 'u1'), ('b', 'u1', 4), ('w', 'u1', 4), ('u', '<i2', 2), ('x', 'u1', 4)]); q = np.zeros(n, d); one8 = lambda a: np.round(np.clip(a, 0, 1) * 255)
        q['p'] = np.round(m['v'] / scale * 32767); q['a'] = np.round(np.clip(m['a'], 0, 1) * 32767); q['n'] = np.round(m['n'] / (np.linalg.norm(m['n'], axis=1, keepdims=True) + 1e-9) * 127); q['g'] = np.round(np.clip(m['g'], 0, 1) * 127); q['c'] = one8(np.clip(m['c'], 0, 1) ** (1 / 2.2)); q['l'] = one8(m['l']); q['b'] = m['b']; q['w'] = w; q['u'] = np.clip(np.round(m['uv'] * 4096), -32767, 32767); q['x'][:, 0] = m['m']; q['x'][:, 1] = one8(m['s']); q['x'][:, 2] = one8(m['ph'] % 1.)
        f = m['f']; own = m['b'][np.arange(n), np.argmax(m['w'], 1)][f]; hands = {}
        # what belongs to a hand comes last in the list of triangles, so it can be drawn by itself when a player wears it
        order = np.zeros(len(f), int)
        for k, side in enumerate(('L', 'R'), 1):
            ids = [s.I[b] for b in s.meta.get('hand' + side, []) if b in s.I]
            if ids: order[np.isin(own, ids).sum(1) >= 2] = k
        f = f[np.argsort(order, kind='stable')]; c = np.bincount(order, minlength=3); assert n < 65536; return q.tobytes(), n, f.astype('<u2').tobytes(), f.size, dict(L=[int(c[0]) * 3, int(c[1]) * 3], R=[int(c[0] + c[1]) * 3, int(c[2]) * 3])

def s_mirror(n):
    """armL1 <-> armR1, handL <-> handR"""
    import re
    return re.sub(r'L(?=\d*$)', 'R', n) if n else n
def nor_rows(a): return a / (np.linalg.norm(a, axis=1, keepdims=True) + 1e-9)
def euler(t): a, b, c = t; X = np.array([[1, 0, 0], [0, np.cos(a), -np.sin(a)], [0, np.sin(a), np.cos(a)]]); Y = np.array([[np.cos(b), 0, np.sin(b)], [0, 1, 0], [-np.sin(b), 0, np.cos(b)]]); Z = np.array([[np.cos(c), -np.sin(c), 0], [np.sin(c), np.cos(c), 0], [0, 0, 1]]); return Y @ X @ Z
_ico = {}
def ico(fine):
    if fine in _ico: return _ico[fine]
    t = (1 + 5 ** .5) / 2; v = nor_rows(np.array([[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]], float)); f = np.array([[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]])
    for _ in range(fine):
        m = {}; V = list(v); F = []
        def half(a, b):
            k = (min(a, b), max(a, b))
            if k not in m: m[k] = len(V); V.append(nor(V[a] + V[b]))
            return m[k]
        for a, b, c in f: x, y, z = half(a, b), half(b, c), half(c, a); F += [[a, x, z], [b, y, x], [c, z, y], [x, y, z]]
        v = np.array(V); f = np.array(F)
    _ico[fine] = (v, f); return v, f

def picture(M, w=420, h=460, views=(0, 40, 90, 180), pad=1.06, bg=(.30, .31, .35), box=None):
    """a quick look from a few sides"""
    out = []; v = M['v']; lo, hi = (v.min(0), v.max(0)) if box is None else box; c = (lo + hi) / 2; r = np.ptp(np.stack([lo, hi]), 0); r = max(r[1] / h * w, r[0], r[2]) / 2 * pad
    for a in views:
        t = np.radians(a); R = np.array([[np.cos(t), 0, -np.sin(t)], [0, 1, 0], [np.sin(t), 0, np.cos(t)]]); p = (v - c) @ R.T; n = M['n'] @ R.T; q = np.stack([w / 2 + p[:, 0] / r * w / 2, h / 2 - p[:, 1] / r * w / 2, p[:, 2]], 1); img = np.ones((h, w, 3)) * np.array(bg); F = np.asarray(M['f'], np.int64); N = np.where((n[:, 2:] < 0) & (M['m'][:, None] == MAT['feather']), -n, n); raster(q, F, N, M['c'] * (1 + 3 * M['l'][:, None]), M['a'], w, h, img, np.full((h, w), -1e9)); out.append((np.clip(img, 0, 1) ** (1 / 2.2) * 255).astype(np.uint8))
    return np.hstack(out)
