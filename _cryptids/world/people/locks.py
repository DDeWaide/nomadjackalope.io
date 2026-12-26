"""Locks of hair: narrow strips that lie on the hair, follow its strands and have gaps between them. Many start under the parting and end past the rim, a few stand off loosely. They take away the hard edge and the even surface of the hair below."""
import numpy as np
from scipy.spatial import cKDTree
import parts
from parts import Part, scene, away, ix, NBN
unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
def locks(S, p, n=80, long=.11, wide=.012, lift=.004, over=.022, loose=8, K=5, rim=.5, seed=0, stay=0.):
    """p: the hair below. n locks as long and as wide as said, tips stand off by lift and reach past the rim by over; loose: single thin ones that stand off more; rim: share of the locks that hang over the edge"""
    import paint
    R = np.random.default_rng(seed + 7); nn = p.normals(); d = paint.hairways(S, p, S.c); e = (S.eye[0] + S.eye[1]) / 2; hc = np.array([0, e[1] + .02, e[2] - .085]); sk = S.skin; M = 14000
    a = p.x[p.f]; A = np.linalg.norm(np.cross(a[:, 1] - a[:, 0], a[:, 2] - a[:, 0]), axis=1); t = R.choice(len(A), M, p=A / A.sum()); r = np.sqrt(R.random(M)); q = R.random(M); b = np.stack([1 - r, r * (1 - q), r * q], 1)[:, :, None]
    X = (a[t] * b).sum(1); N = unit((nn[p.f[t]] * b).sum(1)); D = unit((d[p.f[t]] * b).sum(1)); N *= np.where(((X - hc) * N).sum(1) < 0, -1., 1.)[:, None]; near = p.f[t, 0]
    scene(np.concatenate([p.x[p.f], sk.x[sk.f]])); ok = away(X, N, .003, .12) > .115; X, N, D, near = X[ok], N[ok], D[ok], near[ok]; T = cKDTree(X); st = cKDTree(sk.x); sn = sk.normals(); h = .006
    g, j = T.query(X, k=48)
    for _ in range(5):   # the way the strands run, without its jumps; neighbors on the other side of the parting do not count
        m = (g < .026) & ((N[j] * N[:, None]).sum(2) > .3) & ((D[j] * D[:, None]).sum(2) > .15); D = unit((D[j] * m[:, :, None]).sum(1) + D * 1e-3); D = unit(D - N * (D * N).sum(1, keepdims=True))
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
            if y[2] > e[2] - .012 and abs(y[0]) < .062 and y[1] < e[1] + .030 and not back: break   # not into the eyes
            P.append(y); Q.append(m); G.append(j); s += h
        return P, Q, G
    edge = np.nonzero(T.query(X + D * .013)[0] > .0085)[0]; edge = edge[X[edge, 2] < e[2] + .035]; got, C = [], []
    def pick(I, gap, count):
        o = []
        for i in R.permutation(I):
            if len(o) >= count: break
            if all(np.linalg.norm(X[i] - X[j]) > gap for j in o): o.append(i)
        return o
    nr = int(n * rim); area = A[ok[np.arange(len(ok))].argsort()[:0]].sum() if False else 0; gap = wide * .95
    while True:
        E = pick(edge, gap, nr)
        if len(E) >= nr * .9 or gap < wide * .3: break
        gap *= .8
    g2 = wide * 2.2; U = np.arange(len(X))
    while True:
        F = pick(U, g2, n - len(E))
        if len(F) >= (n - len(E)) * .95 or g2 < wide * .4: break
        g2 *= .85
    for i in E:
        L = long * R.uniform(.55, 1.05); P, Q, G = way(X[i], N[i], D[i], L, 0, True); P, Q, G = P[::-1], Q[::-1], G[::-1]; d0 = unit(P[-1] - P[-2]) if len(P) > 1 else D[i]; P2, Q2, G2 = way(X[i], N[i], unit(d0 + D[i]), over + .012, over * R.uniform(.25, 1.)); C.append((P + P2[1:], Q + Q2[1:], G + G2[1:], wide * R.uniform(.75, 1.25), lift * R.uniform(.2, 1.), 0))
    for i in F: L = long * R.uniform(.5, 1.); P, Q, G = way(X[i], N[i], D[i], L, over * R.uniform(.2, .8)); C.append((P, Q, G, wide * R.uniform(.7, 1.2), lift * R.uniform(.3, 1.3), 0))
    for i in pick(np.concatenate([edge, U[::7]]), wide * 2, loose): L = long * R.uniform(.5, .9); P, Q, G = way(X[i], N[i], D[i], L * .5, 0, True); P, Q, G = P[::-1], Q[::-1], G[::-1]; P2, Q2, G2 = way(X[i], N[i], D[i], L * .6, over * 1.3); C.append((P + P2[1:], Q + Q2[1:], G + G2[1:], wide * R.uniform(.5, .8), lift * R.uniform(2., 3.4) + .003, 1))
    x, uv, f, w, nrm, tan, tone, tip, first = [], [], [], [], [], [], [], [], []; o = 0
    for c, (P, Q, G, wd, lf, thin) in enumerate(C):
        if len(P) < 4: continue
        P, Q = np.array(P), np.array(Q)
        for _ in range(4): P[1:-1] = P[1:-1] * .5 + (P[:-2] + P[2:]) * .25; Q[1:-1] = unit(Q[1:-1] * .5 + (Q[:-2] + Q[2:]) * .25)
        if P[-1][1] > e[1] + .025: lf = min(lf, .0018)   # at the crown nothing stands up
        s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]
        if s[-1] < .018: continue
        u = np.linspace(0, 1, K); P = np.stack([np.interp(u * s[-1], s, P[:, i]) for i in range(3)], 1); Q = unit(np.stack([np.interp(u * s[-1], s, Q[:, i]) for i in range(3)], 1)); G = np.array(G)[np.minimum(np.round(u * (len(s) - 1)).astype(int), len(s) - 1)]
        t_ = unit(np.gradient(P, axis=0)); sd = unit(np.cross(Q, t_)); ro = np.radians(R.uniform(-13, 13)); sd = sd * np.cos(ro) + Q * np.sin(ro); W = wd * (.62 + .38 * np.sin(np.pi * np.clip(u * 1.05 + .12, 0, 1))) * (1 - .30 * u ** 2); H = .0010 + .0010 * R.random() + lf * u ** 1.6; v = R.integers(4)
        x.append(np.stack([P + sd * W[:, None] / 2 + Q * H[:, None], P - sd * W[:, None] / 2 + Q * H[:, None]], 1).reshape(-1, 3)); a0 = .012 + v * .25; uv.append(np.stack([np.tile([a0, a0 + .226], K), np.repeat(u, 2) * .97 + .015], 1)); k = np.arange(K - 1) * 2 + o; f.append(np.concatenate([np.stack([k, k + 1, k + 2], 1), np.stack([k + 1, k + 3, k + 2], 1)])); o += 2 * K
        w.append(p.w[near[np.repeat(G, 2)]]); nrm.append(unit(np.repeat(Q, 2, 0) + np.repeat(sd, 2, 0) * np.tile([.34, -.34], K)[:, None])); tan.append(np.repeat(t_, 2, 0)); tone.append(np.full(2 * K, np.clip(R.normal(.5, .20), 0, 1))); tip.append(np.repeat(u, 2)); first.append(np.full(2 * (K - 1), c))
    x = np.concatenate(x); f = np.concatenate(f); g = np.cross(x[f[:, 1]] - x[f[:, 0]], x[f[:, 2]] - x[f[:, 0]]); nrm = np.concatenate(nrm); b = (g * nrm[f[:, 0]]).sum(1) < 0; f[b] = f[b][:, ::-1]
    z = Part('locks', x, np.concatenate(uv), np.arange(len(x)), f, np.concatenate(w), cls=4, k=.17, spec=dict(paint='lock', seed=seed), bud=(len(f), 0, 0), dir=None); z.nfix, z.tfix, z.tone, z.tip, z.first = nrm, np.concatenate(tan), np.concatenate(tone), np.concatenate(tip), np.concatenate(first); return z
def curls(S, p, n=170, high=.011, wide=.024, seed=0):
    """tight curls: small tufts that stand up from the surface, so that the outline is a fuzz and not a line"""
    R = np.random.default_rng(seed + 31); nn = p.normals(); e = (S.eye[0] + S.eye[1]) / 2; hc = np.array([0, e[1] + .02, e[2] - .085]); sk = S.skin; M = 9000; a = p.x[p.f]; A = np.linalg.norm(np.cross(a[:, 1] - a[:, 0], a[:, 2] - a[:, 0]), axis=1); t = R.choice(len(A), M, p=A / A.sum()); r = np.sqrt(R.random(M)); q = R.random(M); b = np.stack([1 - r, r * (1 - q), r * q], 1)[:, :, None]
    X = (a[t] * b).sum(1); N = unit((nn[p.f[t]] * b).sum(1)); N *= np.where(((X - hc) * N).sum(1) < 0, -1., 1.)[:, None]; near = p.f[t, 0]; scene(np.concatenate([p.x[p.f], sk.x[sk.f]])); ok = away(X, N, .003, .12) > .115; X, N, near = X[ok], N[ok], near[ok]; got = []; gap = wide * .8
    while len(got) < n * .97 and gap > .003:
        got = []
        for i in R.permutation(len(X)):
            if len(got) >= n: break
            if not got or np.linalg.norm(X[got] - X[i], axis=1).min() > gap: got.append(i)
        gap *= .9
    x, uv, f, nrm, tan, tone, tip, first, w = [], [], [], [], [], [], [], [], []
    for c, i in enumerate(got):
        m = N[i]; s = unit(np.cross(m, R.normal(size=3))); h = high * R.uniform(.6, 1.25); wd = wide * R.uniform(.7, 1.2); lean = unit(m + R.normal(size=3) * .22); v = R.integers(4); a0 = .012 + v * .25; j = X[i] - m * .002; o = 4 * c
        x += [j - s * wd / 2, j + s * wd / 2, j - s * wd / 2 + lean * h, j + s * wd / 2 + lean * h]; uv += [[a0, .004], [a0 + .226, .004], [a0, .118], [a0 + .226, .118]]; f += [[o, o + 1, o + 2], [o + 1, o + 3, o + 2]]; nrm += [unit(m * .9 + s * -.35), unit(m * .9 + s * .35)] * 2; tan += [s] * 4; tone += [np.clip(R.normal(.5, .2), 0, 1)] * 4; tip += [0, 0, 1, 1]; first += [c, c]; w += [p.w[near[i]]] * 4
    z = Part('locks', np.array(x), np.array(uv), np.arange(len(x)), np.array(f), np.array(w), cls=4, k=.30, spec=dict(paint='curl', seed=seed), bud=(len(f), 0, 0), dir=None); z.nfix, z.tfix, z.tone, z.tip, z.first = np.array(nrm), np.array(tan), np.array(tone), np.array(tip, float), np.array(first); return z
