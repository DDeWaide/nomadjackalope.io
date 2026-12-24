"""Finds a place in the picture for every chart (rectangles, tightly packed, may be turned), and writes the meshes the game loads."""
import numpy as np, math, json
from geo import *

class Bin:
    """free space kept as the largest empty rectangles"""
    def __init__(s, W, H): s.F = np.array([[0, 0, W, H]], np.int32); s.W = W; s.H = H
    def add_free(s, x, y, w, h): s.F = np.concatenate([s.F, [[x, y, w, h]]])
    def put(s, w, h):
        F = s.F; best = None
        for r, (a, b) in enumerate(((w, h), (h, w))):
            ok = (F[:, 2] >= a) & (F[:, 3] >= b)
            if not ok.any() or (r and w == h): continue
            i = np.flatnonzero(ok); q = F[i]; sc = np.minimum(q[:, 2] - a, q[:, 3] - b) * 4096. + np.maximum(q[:, 2] - a, q[:, 3] - b); j = sc.argmin()
            if best is None or sc[j] < best[0]: best = (sc[j], int(q[j, 0]), int(q[j, 1]), a, b, r)
        if best is None: return None
        _, x, y, a, b, r = best; hit = (F[:, 0] < x + a) & (F[:, 0] + F[:, 2] > x) & (F[:, 1] < y + b) & (F[:, 1] + F[:, 3] > y); H = F[hit]; new = [F[~hit]]
        for c in ((H[:, 0], H[:, 1], x - H[:, 0], H[:, 3]), (np.full(len(H), x + a), H[:, 1], H[:, 0] + H[:, 2] - x - a, H[:, 3]), (H[:, 0], H[:, 1], H[:, 2], y - H[:, 1]), (H[:, 0], np.full(len(H), y + b), H[:, 2], H[:, 1] + H[:, 3] - y - b)): c = np.stack(c, 1); new.append(c[(c[:, 2] > 2) & (c[:, 3] > 2)])
        N = np.unique(np.concatenate(new), axis=0); x0, y0, x1, y1 = N[:, 0], N[:, 1], N[:, 0] + N[:, 2], N[:, 1] + N[:, 3]; n = len(N); inside = (x0[:, None] >= x0[None]) & (y0[:, None] >= y0[None]) & (x1[:, None] <= x1[None]) & (y1[:, None] <= y1[None]); inside[np.arange(n), np.arange(n)] = False; s.F = N[~inside.any(1)]; return x, y, a, b, r

def charts(ps):
    """one chart per patch, one for all copies of a shared thing (the middle copy is the one that gets baked)"""
    out = []; sh = {}
    for p in ps:
        p.bake = p.share is None
        if p.share is None: out.append([p])
        else: sh.setdefault(p.share, []).append(p)
    for k, v in sh.items(): v[len(v) // 2].bake = True; out.append([v[len(v) // 2]] + [q for i, q in enumerate(v) if i != len(v) // 2])
    return out
def pack(ps, R=2048, pad=3, lo=60., hi=4000., name=''):
    """largest scale (pixels per metre at dens 1) at which everything fits"""
    G = charts(ps)
    def attempt(S):
        B = Bin(R, R); items = []
        for g in G: p = g[0]; items.append((max(2, math.ceil(p.w * p.dens * S)), max(2, math.ceil(p.h * p.dens * S)), g))
        items.sort(key=lambda t: (-max(t[0], t[1]), -min(t[0], t[1]))); res = []
        if sum((a + 2 * pad) * (b + 2 * pad) for a, b, _ in items) > R * R * 1.0 + 1e9: return None
        for a, b, g in items:
            q = B.put(a + 2 * pad, b + 2 * pad)
            if q is None: return None
            res.append((g, q))
            for hx, hy, hw, hh in getattr(g[0], 'gap', []):     # the empty middle of a frame holds other pieces
                x, y, w, h, r = q; e = g[0]; px = [hx * e.dens * S, hy * e.dens * S, hw * e.dens * S, hh * e.dens * S]
                if r: px = [px[1], (e.w * e.dens * S) - px[0] - px[2], px[3], px[2]]
                B.add_free(int(x + pad + px[0] + 2), int(y + pad + px[1] + 2), int(px[2]) - 4, int(px[3]) - 4)
        return res
    a, b, best, bs = lo, hi, None, 0
    for _ in range(9):
        S = math.sqrt(a * b); r = attempt(S)
        if r is None: b = S
        else: a = S; best = r; bs = S
    used = 0
    for g, (x, y, w, h, r) in best:
        used += w * h
        for p in g: p.rect = ((x + pad) / R, (y + pad) / R, (w - 2 * pad) / R, (h - 2 * pad) / R, r)
    print(name, 'charts', len(best), 'scale', round(bs, 1), 'px per metre, filled', round(used / R / R, 3), flush=True); return bs
def uv(p, q=None):
    q = q or p; r = p.rect; a = q.UV / np.array([max(p.w, 1e-9), max(p.h, 1e-9)]); a = np.stack([a[:, 1], 1 - a[:, 0]], 1) if r[4] else a; return np.array(r[:2]) + a * np.array(r[2:4])

def cache_order(F, nv):
    """triangles in an order that lets the graphics chip reuse points"""
    import collections
    adj = collections.defaultdict(list)
    for i, t in enumerate(F):
        for v in t: adj[int(v)].append(i)
    done = np.zeros(len(F), bool); out = []; Q = collections.deque(); nxt = 0
    while len(out) < len(F):
        while Q and done[Q[0]]: Q.popleft()
        if Q: i = Q.popleft()
        else:
            while done[nxt]: nxt += 1
            i = nxt
        done[i] = True; out.append(i)
        for v in F[i]:
            for j in adj[int(v)]:
                if not done[j]: Q.append(j)
        if len(Q) > 64: Q = collections.deque(list(Q)[-64:])
    F = F[np.array(out)]; first = {}; 
    for v in F.ravel():
        if int(v) not in first: first[int(v)] = len(first)
    re = np.array([first.get(i, -1) for i in range(nv)]); keep = np.argsort(np.where(re < 0, 1 << 30, re))[:len(first)]; return re[F], keep
def gather(ps, aux):
    """points of all patches in one list. aux(p) -> the fourth number of a position"""
    P = np.concatenate([p.P for p in ps]); N = np.concatenate([p.N for p in ps]); U = np.concatenate([uv(p) for p in ps]); D = np.concatenate([(p.UV[:, ::-1] if p.gv else p.UV) + np.array([p.rnd * 5.3 % 3 - 1.5, p.rnd * 91.7 % 3 - 1.5]) for p in ps]); M_ = np.concatenate([np.tile([*p.rt, p.rnd * 3], (len(p.P), 1)) for p in ps]); A = np.concatenate([np.broadcast_to(aux(p), (len(p.P),)) for p in ps]); b = 0; F = []
    for p in ps: F.append(p.F + b); b += len(p.P)
    F, keep = cache_order(np.concatenate(F), len(P)); return dict(P=P[keep], N=N[keep], U=U[keep], D=D[keep], M=M_[keep], A=A[keep], F=F)
def write(groups, path):
    """small whole numbers instead of floats: position 16 bit in the box of the mesh, uv 16 bit, normal 8 bit"""
    raw = bytearray(); idx = {}
    def add(a): 
        while len(raw) % 4: raw.append(0)
        o = len(raw); raw.extend(a.tobytes()); return [o, int(a.size)]
    for n, g in groups.items():
        P = g['P']; lo, hi = P.min(0), P.max(0); s = np.maximum((hi - lo), 1e-6); q = np.zeros((len(P), 4), np.int16); q[:, :3] = np.round((P - lo) / s * 65534 - 32767); q[:, 3] = np.round(g['A'] * g.get('ak', 1)); nn = np.zeros((len(P), 4), np.int8); nn[:, :3] = np.round(np.clip(g['N'], -1, 1) * 127); nn[:, 3] = np.round(np.clip(g.get('X', np.zeros(len(P))), 0, 1) * 127)
        d = dict(n=len(P), t=len(g['F']), lo=[round(float(v), 6) for v in lo], s=[round(float(v), 6) for v in s], pos=add(q), nrm=add(nn), uv=add(np.round(np.clip(g['U'], 0, 1) * 65535).astype(np.uint16)), det=add(np.round(np.clip(g['D'], -8, 8) * 4000).astype(np.int16)), mat=add(np.round(np.clip(np.c_[g['M'][:, :2], g['M'][:, 2] / 3, g['M'][:, 3] / 3], 0, 1) * 255).astype(np.uint8)), idx=add(g['F'].astype(np.uint16).ravel())); assert len(P) < 65536; idx[n] = d
    open(path, 'wb').write(bytes(raw)); return idx, len(raw)
