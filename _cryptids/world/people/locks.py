"""Hair. Its mass is the shape of the hair itself, painted strand by strand along the way the hair runs (paint.py). On it lie cards: strips that follow the strands, one long side sunk into the shape and the other a little above it, so that no gap opens between a card and the hair below it. They carry what a closed shape cannot: strands that end one by one, a soft outline, a fringe.
Kinds, each with its own piece of the picture: full (close strands with ragged ends), thin (loose strands, lies on top), fuzz (a few soft hairs that stand off the outline). Light falls on cards and shape by the same smooth normals: so a card never shows as a thing of its own."""
import numpy as np
from scipy.spatial import cKDTree
import parts
from parts import Part, scene, away, ix, NBN, smooth
unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
KIND = dict(full=(0, 1), thin=(2,), fuzz=(3,))
def surface(S, p, M=16000, seed=0):
    """points spread evenly over the outside of the hair: which way is out, which way the strands run, the nearest point of the shape, and the smooth way out by which light falls"""
    import paint
    R = np.random.default_rng(seed); nn = p.normals(); d = paint.hairways(S, p, S.c); e = (S.eye[0] + S.eye[1]) / 2; hc = np.array([0, e[1] + .02, e[2] - .085]); sk = S.skin
    a = p.x[p.f]; A = np.linalg.norm(np.cross(a[:, 1] - a[:, 0], a[:, 2] - a[:, 0]), axis=1); t = R.choice(len(A), M, p=A / A.sum()); r = np.sqrt(R.random(M)); q = R.random(M); b = np.stack([1 - r, r * (1 - q), r * q], 1)[:, :, None]
    X = (a[t] * b).sum(1); N = unit((nn[p.f[t]] * b).sum(1)); D = unit((d[p.f[t]] * b).sum(1)); N *= np.where(((X - hc) * N).sum(1) < 0, -1., 1.)[:, None]; near = p.f[t, 0]
    scene(np.concatenate([p.x[p.f], sk.x[sk.f]])); ok = away(X, N, .003, .12) > .115; X, N, D, near = X[ok], N[ok], D[ok], near[ok]; T = cKDTree(X); g, j = T.query(X, k=48)
    for _ in range(6):   # the way the strands run, without its jumps; neighbors on the other side of the parting do not count
        m = (g < .026) & ((N[j] * N[:, None]).sum(2) > .3) & ((D[j] * D[:, None]).sum(2) > .15); D = unit((D[j] * m[:, :, None]).sum(1) + D * 1e-3); D = unit(D - N * (D * N).sum(1, keepdims=True))
    return X, N, D, near, T, e
def even(S, X, N, T, e):
    """the smooth way out: the mean of what lies two centimeters around, drawn a little toward a round head (below the ears: toward an upright column)"""
    g, j = T.query(X, k=200); m = (g < .024) & ((N[j] * N[:, None]).sum(2) > 0); n = unit((N[j] * m[:, :, None]).sum(1)); c = np.stack([np.zeros(len(X)), np.minimum(X[:, 1], e[1] + .02), np.full(len(X), e[2] - .085)], 1); return unit(n * .72 + unit(X - c) * .28)
def locks(S, p, fam, seed=0, brow=.030, temple=False, top=9., root=.0, up=.0062):
    """fam: kind, how many, how long, how wide, how far the tip stands off, how far it reaches past the edge, rows of points; rim: share of the cards that start at the edge. brow: none hangs lower than this over the eyes; temple: none in front of the ear (short hair there is only painted); top: none above this height over the eyes (under a cap); up: how far a card may stand off at the crown"""
    part = S.c['hair'].get('part'); tidy = S.c['hair'].get('back') or part; R = np.random.default_rng(seed + 7); X, N, D, near, T, e = surface(S, p, seed=seed); L_ = even(S, X, N, T, e); cnt_ = T.query_ball_point(X, .009, return_length=True); rare_ = cnt_ < .72 * np.median(cnt_); sk = S.skin; st = cKDTree(sk.x); sn = sk.normals(); h = .006
    def out(x, m=.0025):   # never into the skin
        g, j = st.query(x); k = ((x - sk.x[j]) * sn[j]).sum(); return x + sn[j] * (m - k) if g < .03 and k < m else x
    def way(x, n0, d0, L, over, back=False):
        P, Q, G, free, s = [x], [n0], [T.query(x)[1]], 0., 0.; d_ = d0
        while s < L:
            y = P[-1] + d_ * (-h if back else h); g, j = T.query(y)
            if back and part and D[j] @ d_ < .30: break   # here the strands run the other way: the parting
            if g < .008: r_ = y - X[j]; r_ = r_ - N[j] * (r_ @ N[j]); y = X[j] + r_ * min(1., .004 / max(np.linalg.norm(r_), 1e-6)); m = N[j]; d_ = unit(d_ * .70 + D[j] * .30); d_ = unit(d_ - m * (d_ @ m))
            else:
                if back: break
                free += h
                if free > over or P[-1][1] > e[1] + .045 or tidy and (y[1] > e[1] - .030 and y[2] > e[2] - .095 or y[1] > e[1] - .125 and y[2] > e[2] - .060): break   # past the edge only where hair hangs, not at the crown, and not onto a bare forehead or temple
                d_ = unit(d_ + np.array([0, -.16, 0])); m = Q[-1]; j = G[-1]; y = out(y)
            if y[1] > e[1] + top or temple and y[2] > e[2] - .080 and y[1] < e[1] + .036: break
            if y[2] > e[2] - .012 and abs(y[0]) < .062 and y[1] < e[1] + brow and not back: break   # not into the eyes
            P.append(y); Q.append(m); G.append(j); s += h
        return P, Q, G
    edge = np.nonzero(T.query(X + D * .013)[0] > .0085)[0]; edge = edge[X[edge, 2] < e[2] + .035]; bad = (X[:, 1] > e[1] + top) | (temple & (X[:, 2] > e[2] - .082) & (X[:, 1] < e[1] + .040) & (np.abs(X[:, 0]) > .045)); edge = edge[~bad[edge]]; U = np.nonzero(~bad)[0]; first_ = np.nonzero((T.query(X - D * .010)[0] > .0065) & ~bad & (X[:, 1] > e[1] + .02))[0]; C = []
    def pick(I, gap, count):
        while True:
            o = []
            for i in R.permutation(I):
                if len(o) >= count: break
                if not o or np.linalg.norm(X[o] - X[i], axis=1).min() > gap: o.append(i)
            if len(o) >= count * .95 or gap < .002: return o
            gap *= .84
    for kind, n, long, wide, lift, over, K, rim in fam:
        nr, nf = int(n * rim), int(n * root) if len(first_) > 40 and kind != 'fuzz' else 0
        for a, i in enumerate(pick(edge, wide * .8, nr) + pick(first_, wide * .8, nf) + pick(U, wide * (1.6 if kind != 'fuzz' else .9), n - nr - nf)):
            L = long * R.uniform(.62, 1.08); b = R.uniform(.70, 1.) if a < nr else 0. if a < nr + nf else R.uniform(.15, .65); P, Q, G = way(X[i], N[i], D[i], L * b, 0, True); P, Q, G = P[::-1], Q[::-1], G[::-1]; d0 = unit(unit(P[-1] - P[-2]) + D[i]) if len(P) > 1 else D[i]; P2, Q2, G2 = way(X[i], N[i], d0, L * (1 - b) + over, over * R.uniform(.1, 1.)); C.append((P + P2[1:], Q + Q2[1:], G + G2[1:], wide * R.uniform(.80, 1.25), lift, kind, K))
    x, uv, f, w, nrm, tan, tone, tip, first, fr = [], [], [], [], [], [], [], [], [], []; o = 0; low = np.random.default_rng(seed + 3).normal(size=(6, 3)) * 70; ph = R.random(6) * 6.28
    for c, (P, Q, G, wd, lf, kind, K) in enumerate(C):
        if len(P) < 4: continue
        P, Q = np.array(P), np.array(Q)
        for _ in range(9): P[1:-1] = P[1:-1] * .5 + (P[:-2] + P[2:]) * .25; Q[1:-1] = unit(Q[1:-1] * .5 + (Q[:-2] + Q[2:]) * .25)
        s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]
        if s[-1] < .016 or np.linalg.norm(P[-1] - P[0]) < .78 * s[-1]: continue   # too short, or it runs in a circle where the strands part ways
        if part and rare_[G[0]] and abs(P[0][0]) > .036 and P[0][1] > e[1] - .05 and P[0][2] > e[2] - .095: continue   # parted hair falls past the temple, no strand of it begins there
        crown = P[-1][1] > e[1] + .030; u = np.linspace(0, 1, K); P = np.stack([np.interp(u * s[-1], s, P[:, i]) for i in range(3)], 1); Q = unit(np.stack([np.interp(u * s[-1], s, Q[:, i]) for i in range(3)], 1)); G = np.array(G)[np.minimum(np.round(u * (len(s) - 1)).astype(int), len(s) - 1)]; t_ = unit(np.gradient(P, axis=0)); sd = unit(np.cross(Q, t_)); v = int(R.choice(KIND[kind])); lay = R.random(); sg = R.choice([-1., 1.])
        if kind == 'fuzz': W = np.full(K, wd); A, Z = P - Q * .003, P + Q * (lf * (.55 + .75 * lay) * np.sin(np.pi * (.12 + .80 * u)))[:, None] + sd * (sg * wd * .35)   # a strip that stands on the hair like a fin: only at the outline one looks at it from the side
        else:
            W = wd * (.82 + .18 * np.sin(np.pi * np.clip(u * 1.05 + .12, 0, 1))) * (1 - .22 * u ** 2); face = (P[:, 1] > e[1] - .135) & (P[:, 2] > e[2] - .105) & bool(tidy); half = []
            for z_ in (sg, -sg):   # beside the face a card is only as wide as the hair under it: its side never lies on bare skin
                ok, lim = np.ones(K, bool), np.full(K, .10)
                for share in (.25, .5, .75, 1.): ok &= T.query(P + sd * (z_ * W / 2 * share)[:, None])[0] < (.0050 if kind == 'full' else .0085); lim[ok] = share
                lim = np.where(face, lim, 1.); lim = np.minimum(lim, np.r_[lim[1:], lim[-1]] + .3); half.append(W / 2 * np.minimum(lim, np.r_[lim[0], lim[:-1]] + .3))
            hi = .0006 + (.35 + 1.1 * lay) * (min(lf * 1.2 + .0014, up) if crown else lf) * (.35 + .65 * u ** 1.3) * smooth(0, .12, u); A, Z = P + (sg * sd) * half[0][:, None] - Q * (.0016 - .0010 * u)[:, None], P - (sg * sd) * half[1][:, None] + Q * (hi * np.minimum(1, .35 + half[1] / np.maximum(W / 2, 1e-6)))[:, None]
        x.append(np.stack([A, Z], 1).reshape(-1, 3)); fr.append(np.repeat(P + L_[G] * .007, 2, 0)); a0 = .012 + v * .25; uv.append(np.stack([np.tile([a0, a0 + .226], K), np.repeat(u, 2) * .97 + .015], 1)); k = np.arange(K - 1) * 2 + o; f.append(np.concatenate([np.stack([k, k + 1, k + 2], 1), np.stack([k + 1, k + 3, k + 2], 1)])); o += 2 * K
        wave = np.sin(P @ low.T + ph).mean(1)   # neighbors are nearly as light as each other
        w.append(p.w[near[np.repeat(G, 2)]]); nrm.append(np.repeat(L_[G], 2, 0)); tan.append(np.repeat(t_, 2, 0)); tone.append(np.clip(.5 + .22 * np.repeat(wave, 2) + .10 * (lay - .5) + R.normal(0, .045), .05, 1)); tip.append(np.repeat(u, 2)); first.append(np.full(2 * (K - 1), c if kind == 'full' else c * 3 + 1))
    x = np.concatenate(x); f = np.concatenate(f); g = np.cross(x[f[:, 1]] - x[f[:, 0]], x[f[:, 2]] - x[f[:, 0]]); nrm = np.concatenate(nrm); b = (g * nrm[f[:, 0]]).sum(1) < 0; f[b] = f[b][:, ::-1]
    z = Part('locks', x, np.concatenate(uv), np.arange(len(x)), f, np.concatenate(w), cls=4, k=.24, spec=dict(paint='lock', seed=seed), bud=(len(f), 0, 0), dir=None); z.nfix, z.tfix, z.tone, z.tip, z.first, z.free = nrm, np.concatenate(tan), np.concatenate(tone), np.concatenate(tip), np.concatenate(first), np.concatenate(fr); return z   # free: a place above the shape, where it is asked how much light comes in
def curls(S, p, n=300, high=.010, wide=.030, seed=0, stand=.45, rim=.72):
    """tight curls: small round tufts of coils. Some lie on the shape, the others stand on it and look every which way: so the outline is a fuzz and not a line"""
    R = np.random.default_rng(seed + 31); X, N, D, near, T, e = surface(S, p, 12000, seed); L_ = even(S, X, N, T, e); short = getattr(p, 'edge', None) is not None; bare = np.nonzero(R.random(len(X)) < smooth(.25, .95, p.edge[near]))[0] if short else np.arange(len(X))   # on very short hair ever fewer toward its thin edge
    sd_ = cKDTree(S.skin.x).query(X)[0]; near_ = (sd_ < .017) & (X[:, 2] > e[2] - .11) & (not short); flat_ = near_ & ((sd_ < .0062) | (R.random(len(X)) < smooth(.0100, .0062, sd_) * .8)); cnt_ = T.query_ball_point(X, .0115, return_length=True); rare_ = cnt_ < rim * np.median(cnt_); got, gap = [], wide * .6; low = R.normal(size=(6, 3)) * 80; ph = R.random(6) * 6.28
    # sd_: how near the skin. At the hairline the tufts are small and lie flat, and there are many of them: no single one is seen as a bead
    while len(got) < n * .97 and gap > .003:
        got = []
        for i in R.permutation(bare):
            if len(got) >= n: break
            if near_[i] or rare_[i]: continue   # rare: at the very rim of the shape, a tuft would lie on bare skin
            if not got or np.linalg.norm(X[got] - X[i], axis=1).min() > gap: got.append(i)
        gap *= .9
    if near_.any():
        few = []
        for i in R.permutation(np.nonzero(near_ & ~flat_ & ~rare_)[0]):   # none where the shape lies flat on the skin: it would be a dot on the forehead
            if len(few) < 210 and (not few or np.linalg.norm(X[few] - X[i], axis=1).min() > .0062): few.append(i)
        got += few
    x, uv, f, nrm, tan, tone, tip, first, w = [], [], [], [], [], [], [], [], []
    for c, i in enumerate(got):
        front = smooth(e[2] - .02, e[2] + .02, X[i][2]); rim_ = smooth(.016, .007, sd_[i]) * (not short); lay = R.random(); up = R.random() < stand * (1 - rim_); m = unit(N[i] + R.normal(size=3) * (.42 - .15 * front) * (1 - .75 * rim_)) if not up else unit(np.cross(N[i], R.normal(size=3))); s = unit(np.cross(m, R.normal(size=3))); t = np.cross(m, s); wd = wide * R.uniform(.72, 1.2) * (1 - .25 * front) * (1 - .35 * rim_) if not near_[i] else wide * R.uniform(.42, .62) * smooth(.004, .013, sd_[i] + .004); j = X[i] + N[i] * (high * lay - .002 if not up else high * .25 * lay - (.0024 + .0012 * R.random() if short else .001)); v = R.integers(4); a0 = .012 + v * .25; o = 4 * c
        x += [j - s * wd / 2 - t * wd / 2, j + s * wd / 2 - t * wd / 2, j - s * wd / 2 + t * wd / 2, j + s * wd / 2 + t * wd / 2]; uv += [[a0, .004], [a0 + .226, .004], [a0, .230], [a0 + .226, .230]]; f += [[o, o + 1, o + 2], [o + 1, o + 3, o + 2]]; nrm += [L_[i]] * 4; tan += [s] * 4; tone += [np.clip(.46 + .16 * np.sin(low @ X[i] + ph).mean() + .12 * (lay - .5) + R.normal(0, .04), .05, 1)] * 4; tip += [lay] * 4; first += [c, c]; w += [p.w[near[i]]] * 4
    x, f, nrm = np.array(x), np.array(f), np.array(nrm); g = np.cross(x[f[:, 1]] - x[f[:, 0]], x[f[:, 2]] - x[f[:, 0]]); b = (g * nrm[f[:, 0]]).sum(1) < 0; f[b] = f[b][:, ::-1]
    z = Part('locks', x, np.array(uv), np.arange(len(x)), f, np.array(w), cls=4, k=.30, spec=dict(paint='curl', seed=seed), bud=(len(f), 0, 0), dir=None); z.nfix, z.tfix, z.tone, z.tip, z.first, z.free = nrm, np.array(tan), np.array(tone), np.array(tip, float), np.array(first), np.repeat(X[got] + L_[got] * .007, 4, 0); return z
