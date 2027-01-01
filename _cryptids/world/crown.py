"""Crowns as real trees have them: a few big limbs that end in masses of leaves, on every mass smaller ones, on those the shoots, in layers with dark gaps between them, and on the shoots single leaves.
masses(r, S)            where the leaves stand: middles, sizes, the place where the limb comes in, which big mass it belongs to
shoots(r, S, M, n, L)   branch ends on them: where each begins, where it points, which way its upper side looks, how long it is
leaves(r, S, Q)         every single leaf of them, for the pictures of the far trees and for the light (grow.py)"""
import numpy as np
UP = np.array([0, 1., 0]); unit = lambda v: v / np.maximum(1e-9, np.linalg.norm(v, axis=-1, keepdims=True))


def apart(X, n, r, first=None, wide=None, odd=.14, stop=0.):
    """n of the points X, each as far as possible from the others (wide: how much room each one wants)"""
    D = np.full(len(X), 1e9); i = int(r.integers(len(X))) if first is None else first; out = []
    for _ in range(n):
        out.append(i); D = np.minimum(D, np.linalg.norm(X - X[i], axis=1)); w = D / (wide if wide is not None else 1.) * r.uniform(1 - odd, 1 + odd, len(X)); i = int(w.argmax())
        if stop and D[i] < stop: break
    return np.array(out)


def masses(r, S):
    H, R, low = S['H'], S['R'], S['low']; prof = S['prof']; ch = H * (1 - low); fl = S.get('flat', .60); w = r.uniform(0, 6.283, 6); lu = S.get('lump', .24)
    lump = lambda a, t: 1 + lu * (np.sin(a * 2 + w[0] + t * 2.6) + .8 * np.sin(a * 3 + w[1] - t * 4.) + .55 * np.sin(a * 5 + w[2] + t * 7)) / 1.3; lean = r.normal(0, S.get('lean', .04), 2) * ch; mid = lambda y: np.stack([lean[0] * np.clip((y - H * low) / ch, 0, 1) ** 1.5, y, lean[1] * np.clip((y - H * low) / ch, 0, 1) ** 1.5], -1)
    n = 6000; t = r.uniform(0, 1, n); a = r.uniform(0, 6.283, n); pr = np.array([prof(x) for x in t]); k = r.random(n) < (pr + .12) / (pr.max() + .12); t, a, pr = t[k], a[k], pr[k]; r1 = S.get('mass', .34) * R * (.72 + .36 * pr); env = np.maximum(pr * R * lump(a, t) - .30 * r1 - .45 * S.get('len', 1.05), .1)
    q = np.maximum(env - r1 * .86, 0) * r.uniform(.66, 1., len(t)) ** .5; y = np.clip(H * low + ch * t, H * low + r1 * fl * .50, H - r1 * fl * .92); X = np.stack([q * np.cos(a), y, q * np.sin(a)], 1) + mid(y) * [1, 0, 1]
    area = 2 * np.pi * np.trapezoid([prof(x) * R for x in np.linspace(0, 1, 40)], dx=ch / 39) + np.pi * R * R; m = max(5, int(round(S.get('full', .48) * area / (np.pi * float((r1 ** 2).mean()) * fl ** .5)))); top = int((y - .4 * np.hypot(X[:, 0], X[:, 2])).argmax()); X[top, 1] -= r1[top] * fl * .30; i = apart(X * [1, 1.12, 1], m, r, top, r1); A, ra = X[i], r1[i] * np.exp(r.normal(0, .15, len(i)))
    C, rc, own = [], [], []
    for j, (c, q) in enumerate(zip(A, ra)):          # every mass is made of smaller ones that sit on its outer and upper side
        of = unit((c - mid(c[1])) * [1, 0, 1] + 1e-6); o = unit(r.normal(0, 1, (500, 3))); o = o[(o @ of > -.45) & (o[:, 1] > -.55)]; P = c + o * q * [1, fl + .18, 1] * .66; e = apart(P, S.get('small', 5), r, None, None, .2); C.append(P[e]); rc.append(q * S.get('part', .51) * np.exp(r.normal(0, .18, len(e)))); own.append(np.full(len(e), j))
    C, rc, own = np.concatenate(C), np.concatenate(rc), np.concatenate(own); d = np.linalg.norm(C[:, None] - A[None], axis=2) / ra[None]; d[np.arange(len(C)), own] = 9; keep = d.min(1) > .52; C, rc, own = C[keep], rc[keep], own[keep]; C[:, 1] = np.clip(C[:, 1], H * low + rc * fl * .4, H - rc * fl * .9); ax = mid(C[:, 1]); of = unit((C - ax) * [1, 0, 1] + 1e-6)
    return dict(area=float(area), C=C, rc=rc, own=own, A=A, ra=ra, of=of, root=C - of * rc[:, None] * .80 - UP * (rc * fl * .55)[:, None], mid=mid, flat=fl)


def shoots(r, S, M, n, L, fr=(.50, 1.02)):
    """n shoots of about the length L, in layers on the masses"""
    C, rc, of, fl = M['C'], M['rc'], M['of'], M['flat']; w = rc ** 2 / (rc ** 2).sum(); k = r.choice(len(C), n * 7, p=w); o = unit(r.normal(0, 1, (len(k), 3))); f = r.uniform(*fr, len(k)) ** .6; e = o * [1, fl, 1] * (rc[k] * f)[:, None]
    lay = S.get('layer', .62); q9 = r.uniform(0, 6.283, len(C)); h = e[:, 1] + (S.get('slope', .30) + .35 * np.sin(q9[k] * 3)) * np.hypot(e[:, 0], e[:, 2]) + .25 * (e[:, 0] * np.sin(q9[k]) + e[:, 2] * np.cos(q9[k])) + k * .37; e[:, 1] += S.get('layers', .22) * lay / 6.283 * np.sin(h * 6.283 / lay)          # shoots gather in layers that fall off toward the outside, on every mass in another way
    ok = ((o * of[k]).sum(1) > -.55) & (o[:, 1] > -.70); e, k, o, f = e[ok], k[ok], o[ok], f[ok]; P = C[k] + e; b9 = unit((P - M['mid'](P[:, 1] * .0 + C[:, 1].mean())) * [1, 1.1, 1]); i = apart(P, n, r, None, None, .22); P, o, k, b9 = P[i], o[i], k[i], b9[i]
    g = unit(unit(P - M['root'][k]) * .75 + o * .35 + of[k] * .30 + UP * S.get('up', .10) + r.normal(0, .22, P.shape)); g[:, 1] -= S.get('droop', .18) * (1 - np.clip(o[:, 1], 0, 1)); g = unit(g); N = unit(UP * S.get('plate', .62) + b9 * .66 + o * .30 + r.normal(0, S.get('wild', .40), P.shape)); N = unit(N - g * (N * g).sum(1, keepdims=True)); l = L * r.uniform(.72, 1.22, len(P))
    if len(P) > 60:          # no shoot hangs in the air by itself: with fewer shoots, farther off, it would be a loose leaf in the sky
        from scipy.spatial import cKDTree; d = cKDTree(P).query(P, k=4)[0][:, 3]; j = d < 1.55 * np.median(d); P, g, N, l, k = P[j], g[j], N[j], l[j], k[j]
    return dict(b=P - g * l[:, None] * .52, g=g, N=N, L=l, k=k)


KIND = dict(maple=dict(size=.135, twigs=8, on=4, tip=5, side=.92, long=.46), oak=dict(size=.150, twigs=7, on=4, tip=6, side=.90, long=.44), ash=dict(size=.300, twigs=5, on=2, tip=4, side=.85, long=.40), locust=dict(size=.135, twigs=11, on=5, tip=6, side=1.0, long=.42))
def leaves(r, S, Q, kind='maple', leaf=1., fall=1.):
    """-> where each blade begins, where it points, which way it faces, its size, tint and shoot, and the twigs. fall: how much of their weight the leaves feel (0: a shoot laid flat, for its picture)"""
    K = dict(KIND[kind], **S.get('more', {})); b, g, N, L = Q['b'], Q['g'], Q['N'], Q['L']; n = len(b); s = np.cross(N, g); m, o, e = K['twigs'], K['on'], K['tip']; sag = S.get('sag', .16) * fall
    t = np.clip((np.arange(m) + .5) / m * .88 + .08 + r.normal(0, .03, (n, m)), .05, .98); sg = np.where((np.arange(m) + r.integers(0, 2, (n, 1))) % 2, 1., -1.); an = K['side'] * r.uniform(.75, 1.25, (n, m)); axis = lambda t: b[:, None] + g[:, None] * (L[:, None] * t)[..., None] - UP * (sag * L[:, None] * t ** 2)[..., None]
    d = unit(g[:, None] * np.cos(an)[..., None] + s[:, None] * (sg * np.sin(an))[..., None] + N[:, None] * r.normal(0, .20, (n, m, 1)) - UP * .10 * fall); l = L[:, None] * K['long'] * (1.05 - .62 * t) * r.uniform(.7, 1.25, (n, m)); u = (np.arange(o) + .7) / (o - .1); a = axis(t); p = a[:, :, None] + d[:, :, None] * (l[..., None] * u)[..., None]; tw = np.repeat(d[:, :, None], o, 2); sh = np.repeat(np.arange(n)[:, None, None], m, 1).repeat(o, 2); far = np.broadcast_to(np.clip(t[..., None] * .6 + u * .4, 0, 1), p.shape[:3]); NN = np.broadcast_to(N[:, None, None], p.shape)
    t2 = np.linspace(.35, 1., e)[None].repeat(n, 0); p2 = axis(t2); d2 = np.broadcast_to(g[:, None], p2.shape); P = np.concatenate([p.reshape(-1, 3), p2.reshape(-1, 3)]); D = np.concatenate([tw.reshape(-1, 3), d2.reshape(-1, 3)]); F = np.concatenate([NN.reshape(-1, 3), np.broadcast_to(N[:, None], p2.shape).reshape(-1, 3)]); I = np.concatenate([sh.reshape(-1), np.arange(n)[:, None].repeat(e, 1).reshape(-1)]); T = np.concatenate([far.reshape(-1), t2.reshape(-1)])
    D = unit(D * .75 + r.normal(0, .42, P.shape) - UP * S.get('hang', .22) * fall); F = unit(F * .80 + UP * .18 * fall + r.normal(0, S.get('flutter', .50), P.shape)); F = unit(F - D * (F * D).sum(1, keepdims=True)); z = K['size'] * leaf * r.uniform(.72, 1.25, len(P)); tint = np.exp(r.normal(0, S.get('odd', .13), len(P)))[:, None] * (1 + S.get('young', .30) * (T ** 3)[:, None] * np.array([1.0, .62, .05]))
    A = np.concatenate([a.reshape(-1, 3), axis(np.linspace(0, .75, 4)[None].repeat(n, 0)).reshape(-1, 3)]); B = np.concatenate([(a + d * l[..., None] * .96).reshape(-1, 3), axis(np.linspace(.25, 1., 4)[None].repeat(n, 0)).reshape(-1, 3)])
    return dict(P=P, D=D, N=F, z=z, tint=tint, shoot=I, twigs=(A, B, np.concatenate([np.full(n * m, .006), np.tile([.012, .010, .008, .006], n)])))
X0, X1, Y0, Y1 = -.72, .72, -.16, 1.06
def quads(F, bend=.18):
    """the leaves as four corners each, as leaves.py cuts them out: -> corners, places in the picture, faces, triangles"""
    m = len(F['P']); e = np.cross(F['D'], F['N']); z = F['z'][:, None]; P = np.stack([F['P'] + e * z * x + F['D'] * z * y - F['N'] * z * bend * (x * x * 1.4 + max(y, 0) ** 2 * .8) for x, y in ((X0, Y0), (X1, Y0), (X1, Y1), (X0, Y1))], 1).reshape(-1, 3)
    return P, np.tile([[0, 1], [1, 1], [1, 0], [0, 0]], (m, 1)).astype(np.float32), np.repeat(F['N'], 4, 0), (np.arange(m)[:, None, None] * 4 + np.array([[0, 1, 2], [0, 2, 3]])).reshape(-1, 3)
AREA = dict(maple=.42, oak=.36, ash=.22, locust=.34)          # how much of its square a leaf covers
