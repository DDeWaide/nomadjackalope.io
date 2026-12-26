"""Hair is made of locks: narrow strips that lie on the shape of the hair, follow its strands and overlap like shingles. The shape itself lies a few millimetres deeper and only shows as the dark between them.
Three kinds, each with its own piece of the picture: full (four or five pointed tufts side by side), thin (a few strands, lies on top), stray (single hairs on a strip that stands up from the head: seen only at the outline)."""
import numpy as np
from scipy.spatial import cKDTree
import parts
from parts import Part, scene, away, ix, NBN, smooth
unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
KIND = dict(full=(0, 1), thin=(2,), stray=(3,))
def surface(S, p, M=16000, seed=0):
    """points spread evenly over the outside of the hair, which way is out and which way the strands run"""
    import paint
    R = np.random.default_rng(seed); nn = p.normals(); d = paint.hairways(S, p, S.c); e = (S.eye[0] + S.eye[1]) / 2; hc = np.array([0, e[1] + .02, e[2] - .085]); sk = S.skin
    a = p.x[p.f]; A = np.linalg.norm(np.cross(a[:, 1] - a[:, 0], a[:, 2] - a[:, 0]), axis=1); t = R.choice(len(A), M, p=A / A.sum()); r = np.sqrt(R.random(M)); q = R.random(M); b = np.stack([1 - r, r * (1 - q), r * q], 1)[:, :, None]
    X = (a[t] * b).sum(1); N = unit((nn[p.f[t]] * b).sum(1)); D = unit((d[p.f[t]] * b).sum(1)); N *= np.where(((X - hc) * N).sum(1) < 0, -1., 1.)[:, None]; near = p.f[t, 0]
    scene(np.concatenate([p.x[p.f], sk.x[sk.f]])); ok = away(X, N, .003, .12) > .115; X, N, D, near = X[ok], N[ok], D[ok], near[ok]; T = cKDTree(X); g, j = T.query(X, k=48)
    for _ in range(6):   # the way the strands run, without its jumps; neighbors on the other side of the parting do not count
        m = (g < .026) & ((N[j] * N[:, None]).sum(2) > .3) & ((D[j] * D[:, None]).sum(2) > .15); D = unit((D[j] * m[:, :, None]).sum(1) + D * 1e-3); D = unit(D - N * (D * N).sum(1, keepdims=True))
    return X, N, D, near, T, e
def locks(S, p, fam, seed=0, brow=.030, temple=False, top=9.):
    """fam: kind, how many, how long, how wide, how far the tip stands off, how far it reaches past the edge, rows of points; rim: share of the locks that start at the edge. brow: no lock hangs lower than this over the eyes; temple: none in front of the ear (short hair there is only painted); top: none above this height over the eyes (under a cap)"""
    R = np.random.default_rng(seed + 7); X, N, D, near, T, e = surface(S, p, seed=seed); sk = S.skin; st = cKDTree(sk.x); sn = sk.normals(); h = .006
    def out(x, m=.0025):   # never into the skin
        g, j = st.query(x); k = ((x - sk.x[j]) * sn[j]).sum(); return x + sn[j] * (m - k) if g < .03 and k < m else x
    def way(x, n0, d0, L, over, back=False):
        P, Q, G, free, s = [x], [n0], [T.query(x)[1]], 0., 0.; d_ = d0
        while s < L:
            y = P[-1] + d_ * (-h if back else h); g, j = T.query(y)
            if g < .008: r_ = y - X[j]; r_ = r_ - N[j] * (r_ @ N[j]); y = X[j] + r_ * min(1., .004 / max(np.linalg.norm(r_), 1e-6)); m = N[j]; d_ = unit(d_ * .70 + D[j] * .30); d_ = unit(d_ - m * (d_ @ m))
            else:
                if back: break
                free += h
                if free > over or P[-1][1] > e[1] + .045: break   # past the edge only where hair hangs, not at the crown and the forehead
                d_ = unit(d_ + np.array([0, -.16, 0])); m = Q[-1]; j = G[-1]; y = out(y)
            if y[1] > e[1] + top or temple and y[2] > e[2] - .080 and y[1] < e[1] + .036: break
            if y[2] > e[2] - .012 and abs(y[0]) < .062 and y[1] < e[1] + brow and not back: break   # not into the eyes
            P.append(y); Q.append(m); G.append(j); s += h
        return P, Q, G
    edge = np.nonzero(T.query(X + D * .013)[0] > .0085)[0]; edge = edge[X[edge, 2] < e[2] + .035]; bad = (X[:, 1] > e[1] + top) | (temple & (X[:, 2] > e[2] - .082) & (X[:, 1] < e[1] + .040) & (np.abs(X[:, 0]) > .045)); edge = edge[~bad[edge]]; U = np.nonzero(~bad)[0]; C = []
    def pick(I, gap, count):
        while True:
            o = []
            for i in R.permutation(I):
                if len(o) >= count: break
                if not o or np.linalg.norm(X[o] - X[i], axis=1).min() > gap: o.append(i)
            if len(o) >= count * .95 or gap < .002: return o
            gap *= .84
    for kind, n, long, wide, lift, over, K, rim in fam:
        for a, i in enumerate(pick(edge, wide * .9, int(n * rim)) + pick(U, wide * 2., n - int(n * rim))):
            L = long * R.uniform(.62, 1.08); b = R.uniform(.70, 1.) if a < int(n * rim) else R.uniform(.15, .65); P, Q, G = way(X[i], N[i], D[i], L * b, 0, True); P, Q, G = P[::-1], Q[::-1], G[::-1]; d0 = unit(unit(P[-1] - P[-2]) + D[i]) if len(P) > 1 else D[i]; P2, Q2, G2 = way(X[i], N[i], d0, L * (1 - b) + over, over * R.uniform(.1, 1.)); C.append((P + P2[1:], Q + Q2[1:], G + G2[1:], wide * R.uniform(.78, 1.25), lift, kind, K))
    x, uv, f, w, nrm, tan, tone, tip, first = [], [], [], [], [], [], [], [], []; o = 0
    for c, (P, Q, G, wd, lf, kind, K) in enumerate(C):
        if len(P) < 4: continue
        P, Q = np.array(P), np.array(Q)
        for _ in range(4): P[1:-1] = P[1:-1] * .5 + (P[:-2] + P[2:]) * .25; Q[1:-1] = unit(Q[1:-1] * .5 + (Q[:-2] + Q[2:]) * .25)
        s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]
        if s[-1] < .016 or np.linalg.norm(P[-1] - P[0]) < .78 * s[-1]: continue   # too short, or it runs in a circle where the strands part ways
        top = P[-1][1] > e[1] + .030; u = np.linspace(0, 1, K); P = np.stack([np.interp(u * s[-1], s, P[:, i]) for i in range(3)], 1); Q = unit(np.stack([np.interp(u * s[-1], s, Q[:, i]) for i in range(3)], 1)); G = np.array(G)[np.minimum(np.round(u * (len(s) - 1)).astype(int), len(s) - 1)]; t_ = unit(np.gradient(P, axis=0)); sd = unit(np.cross(Q, t_)); v = int(R.choice(KIND[kind])); lay = R.random()
        if kind == 'stray': W = np.full(K, wd); A, Z = P - Q * .003, P + Q * wd * (.75 + .5 * np.sin(np.pi * u))[:, None] + sd * R.normal(0, .004); ns = np.repeat(Q, 2, 0)
        else:
            ro = np.radians(R.uniform(-15, 15)); sd = sd * np.cos(ro) + Q * np.sin(ro); W = wd * (.80 + .20 * np.sin(np.pi * np.clip(u * 1.05 + .12, 0, 1))) * (1 - .18 * u ** 2); H = (.0004 + .0030 * lay if kind == 'full' else .0030 + .0022 * lay) + (min(lf, .0020) if top else lf * R.uniform(.25, 1.25)) * u ** 1.6; A, Z = P + sd * W[:, None] / 2 + Q * H[:, None], P - sd * W[:, None] / 2 + Q * H[:, None]; ns = unit(np.repeat(Q, 2, 0) + np.repeat(sd, 2, 0) * np.tile([.30, -.30], K)[:, None])
        x.append(np.stack([A, Z], 1).reshape(-1, 3)); a0 = .012 + v * .25; uv.append(np.stack([np.tile([a0, a0 + .226], K), np.repeat(u, 2) * .97 + .015], 1)); k = np.arange(K - 1) * 2 + o; f.append(np.concatenate([np.stack([k, k + 1, k + 2], 1), np.stack([k + 1, k + 3, k + 2], 1)])); o += 2 * K
        w.append(p.w[near[np.repeat(G, 2)]]); nrm.append(ns); tan.append(np.repeat(t_, 2, 0)); tone.append(np.full(2 * K, np.clip(.30 + .42 * lay + R.normal(0, .13), .05, 1))); tip.append(np.repeat(u, 2)); first.append(np.full(2 * (K - 1), c if kind == 'full' else c * 3 + 1))
    x = np.concatenate(x); f = np.concatenate(f); g = np.cross(x[f[:, 1]] - x[f[:, 0]], x[f[:, 2]] - x[f[:, 0]]); nrm = np.concatenate(nrm); b = (g * nrm[f[:, 0]]).sum(1) < 0; f[b] = f[b][:, ::-1]
    z = Part('locks', x, np.concatenate(uv), np.arange(len(x)), f, np.concatenate(w), cls=4, k=.24, spec=dict(paint='lock', seed=seed), bud=(len(f), 0, 0), dir=None); z.nfix, z.tfix, z.tone, z.tip, z.first = nrm, np.concatenate(tan), np.concatenate(tone), np.concatenate(tip), np.concatenate(first); return z
def curls(S, p, n=300, high=.010, wide=.030, seed=0):
    """tight curls: small round tufts of coils that lie every which way over the shape, so that the outline is a fuzz and not a line"""
    R = np.random.default_rng(seed + 31); X, N, D, near, T, e = surface(S, p, 12000, seed); got, gap = [], wide * .6
    while len(got) < n * .97 and gap > .003:
        got = []
        for i in R.permutation(len(X)):
            if len(got) >= n: break
            if not got or np.linalg.norm(X[got] - X[i], axis=1).min() > gap: got.append(i)
        gap *= .9
    x, uv, f, nrm, tan, tone, tip, first, w = [], [], [], [], [], [], [], [], []
    for c, i in enumerate(got):
        front = smooth(e[2] - .02, e[2] + .02, X[i][2]); lay = R.random(); m = unit(N[i] + R.normal(size=3) * (.42 - .15 * front)); s = unit(np.cross(m, R.normal(size=3))); t = np.cross(m, s); wd = wide * R.uniform(.72, 1.2) * (1 - .25 * front); j = X[i] + N[i] * (high * lay - .002); v = R.integers(4); a0 = .012 + v * .25; o = 4 * c
        x += [j - s * wd / 2 - t * wd / 2, j + s * wd / 2 - t * wd / 2, j - s * wd / 2 + t * wd / 2, j + s * wd / 2 + t * wd / 2]; uv += [[a0, .004], [a0 + .226, .004], [a0, .230], [a0 + .226, .230]]; f += [[o, o + 1, o + 2], [o + 1, o + 3, o + 2]]; nrm += [unit(N[i] - s * .35 - t * .35), unit(N[i] + s * .35 - t * .35), unit(N[i] - s * .35 + t * .35), unit(N[i] + s * .35 + t * .35)]; tan += [s] * 4; tone += [np.clip(.30 + .26 * lay + R.normal(0, .06), .05, 1)] * 4; tip += [lay] * 4; first += [c, c]; w += [p.w[near[i]]] * 4
    x, f, nrm = np.array(x), np.array(f), np.array(nrm); g = np.cross(x[f[:, 1]] - x[f[:, 0]], x[f[:, 2]] - x[f[:, 0]]); b = (g * nrm[f[:, 0]]).sum(1) < 0; f[b] = f[b][:, ::-1]
    z = Part('locks', x, np.array(uv), np.arange(len(x)), f, np.array(w), cls=4, k=.30, spec=dict(paint='curl', seed=seed), bud=(len(f), 0, 0), dir=None); z.nfix, z.tfix, z.tone, z.tip, z.first = nrm, np.array(tan), np.array(tone), np.array(tip, float), np.array(first); return z
