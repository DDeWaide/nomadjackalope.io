"""Shop dummies with clothes, modelled as distance fields.   python3 dummies.py WORK    ->  WORK/dummies.json { name: { part: { p, n, uv, i } } }   (made small by dummies.mjs)"""
import sys, json, numpy as np
W = sys.argv[1]; V = lambda *a: np.array(a, np.float32)
def cone(P, a, b, ra, rb):      # round cone between two balls
    a, b = V(*a), V(*b); ba = b - a; l2 = ba @ ba; rr = ra - rb; a2 = l2 - rr * rr; il2 = 1 / l2; pa = P - a; y = pa @ ba; z = y - l2; x = pa * l2 - y[..., None] * ba; x2 = (x * x).sum(-1); y2 = y * y * l2; z2 = z * z * l2; k = np.sign(rr) * rr * rr * x2
    return np.where(np.sign(z) * a2 * z2 > k, np.sqrt(x2 + z2) * il2 - rb, np.where(np.sign(y) * a2 * y2 < k, np.sqrt(x2 + y2) * il2 - ra, (np.sqrt(np.maximum(x2 * a2 * il2, 0)) + y * rr) * il2 - ra))
def egg(P, c, r): q = (P - V(*c)) / V(*r); k0 = np.sqrt((q * q).sum(-1)); q2 = q / V(*r); k1 = np.sqrt((q2 * q2).sum(-1)) + 1e-9; return k0 * (k0 - 1) / k1
def su(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h)
def cut(d, e): return np.maximum(d, e)
def body(P, m, only=None):
    """m: 1 man, 0 woman"""
    s = 1 if m else .93; sh, hip, wa = (.185, .105, .135) if m else (.155, .115, .11); hy = 1.0 * s; Y = lambda y: y * s; T = []
    tor = egg(P, (0, Y(1.27), 0), (sh * .94, .235 * s, .115 if m else .098)); tor = su(tor, egg(P, (0, Y(1.1), 0), (wa, .16 * s, .095 if m else .08)), .07); tor = su(tor, egg(P, (0, Y(.965), -.005), (hip + .055, .12 * s, .112)), .07)
    if not m:
        for q in (-1, 1): tor = su(tor, egg(P, (q * .07, Y(1.3), .075), (.062, .06, .055)), .035)
    else: tor = su(tor, egg(P, (0, Y(1.36), .035), (.15, .08, .075)), .05)
    leg = None
    for q, kz, fz, fx in ((-1, .02, .03, .02), (1, .055, .0, .0)):
        h = (q * hip * .82, Y(.93), 0); kn = (q * (hip * .86 + fx), Y(.5), kz); an = (q * (hip * .82 + fx * 2), Y(.085), fz - .02); l = cone(P, h, kn, .088 if m else .085, .055); l = su(l, cone(P, kn, an, .055, .036), .02); l = su(l, egg(P, (kn[0], Y(.36), kz - .025), (.05, .13, .055)), .04); l = su(l, cone(P, (an[0], Y(.045), an[2] - .02), (an[0] + q * .02, Y(.03), an[2] + .15), .036, .027), .03); leg = l if leg is None else np.minimum(leg, l)
    arm = None
    for q, ex, ez, wx, wy, wz in ((-1, .10, -.03, .02, .83, .03), (1, .085, -.05, .10, .90, .1)):
        S = (q * (sh + .004), Y(1.385), -.005); E = (q * (sh + ex * .75), Y(1.13), ez); w = (q * (sh + wx + .02), Y(wy + .05), wz); a = cone(P, S, E, .052 if m else .043, .037 if m else .031); a = su(a, cone(P, E, w, .037 if m else .031, .024), .02); hn = (w[0] - q * .005, w[1] - .085 * s, w[2] + .025); a = su(a, egg(P, hn, (.02, .055, .036)), .02); a = su(a, cone(P, hn, (hn[0] - q * .003, hn[1] - .07, hn[2] + .018), .019, .011), .025); arm = a if arm is None else np.minimum(arm, a)
    neck = cone(P, (0, Y(1.44), -.012), (0, Y(1.56), .008), .056 if m else .047, .046 if m else .04); head = egg(P, (0, Y(1.69), .02), (.074, .115, .094)); head = su(head, egg(P, (0, Y(1.63), .045), (.055, .06, .055)), .05); nk = su(neck, head, .025); trunk = su(su(tor, nk, .05), arm, .045)
    return dict(all=su(trunk, leg, .045), trunk=su(tor, arm, .05), leg=su(cut(tor, P[..., 1] - Y(1.03)), leg, .05), s=s)
def fold(P, seed, amp, sc=1):      # cloth hangs: slanted waves that die away where it lies tight
    x, y, z = P[..., 0], P[..., 1], P[..., 2]; a = np.arctan2(z, x); r = np.random.default_rng(seed); d = 0
    for k in range(5): f, g, h = r.uniform(3, 9) * sc, r.uniform(-14, 14), r.uniform(0, 6.3); d = d + np.sin(a * round(f) + y * g + h + 1.3 * np.sin(y * r.uniform(8, 17) + h)) * r.uniform(.4, 1)
    return np.abs(d) * amp * .5
def nets(D, lo, h):
    """naive surface nets"""
    s = D < 0; n = np.array(D.shape); acc = np.zeros((*(n - 1), 3), np.float32); cnt = np.zeros(n - 1, np.float32); C = [np.s_[0:-1], np.s_[1:]]; idx = np.stack(np.meshgrid(*[np.arange(k - 1) for k in n], indexing='ij'), -1).astype(np.float32)
    for ax in range(3):
        o = [k for k in range(3) if k != ax]
        for a in (0, 1):
            for b in (0, 1): i0 = [None] * 3; i1 = [None] * 3; i0[ax], i1[ax] = C[0], C[1]; i0[o[0]] = i1[o[0]] = C[a]; i0[o[1]] = i1[o[1]] = C[b]; d0, d1 = D[tuple(i0)], D[tuple(i1)]; m = (d0 < 0) != (d1 < 0); t = np.where(m, d0 / np.where(m, d0 - d1, 1), 0); v = np.zeros((*m.shape, 3), np.float32); v[..., ax] = t; v[..., o[0]] = a; v[..., o[1]] = b; acc += v * m[..., None]; cnt += m
    ok = cnt > 0; num = -np.ones(cnt.shape, np.int64); num[ok] = np.arange(ok.sum()); P = (idx[ok] + acc[ok] / cnt[ok][:, None]) * h + lo; F = []
    for ax in range(3):
        o = [(ax + 1) % 3, (ax + 2) % 3]; i0 = [np.s_[1:-1]] * 3; i1 = [np.s_[1:-1]] * 3; i0[ax] = np.s_[0:-1]; i1[ax] = np.s_[1:]; a, b = s[tuple(i0)], s[tuple(i1)]; w = np.argwhere(a != b); st = a[a != b]; w[:, o[0]] += 1; w[:, o[1]] += 1
        def q(da, db): c = w.copy(); c[:, o[0]] -= da; c[:, o[1]] -= db; return num[c[:, 0], c[:, 1], c[:, 2]]
        Q = np.stack([q(1, 1), q(0, 1), q(0, 0), q(1, 0)], 1); Q[~st] = Q[~st][:, ::-1]; Q = Q[(Q >= 0).all(1)]; F += [Q[:, [0, 1, 2]], Q[:, [0, 2, 3]]]
    return P, np.concatenate(F)
def grid(h, lo, hi): a = [np.arange(l, k, h, dtype=np.float32) for l, k in zip(lo, hi)]; return np.stack(np.meshgrid(*a, indexing='ij'), -1)
out = {}; LO, HI = V(-.42, -.02, -.26), V(.42, 1.86, .3)
def add(name, part, f, h=.008):
    P = grid(h, LO, HI); D = f(P); p, i = nets(D, LO, h); e = 2e-3; n = np.stack([f(p + e * np.eye(3, dtype=np.float32)[k]) - f(p - e * np.eye(3, dtype=np.float32)[k]) for k in range(3)], -1); n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-9
    a = np.arctan2(p[:, 0], p[:, 2]); uv = np.stack([a * .14, p[:, 1]], -1); out.setdefault(name, {})[part] = dict(p=np.round(p, 4).ravel().tolist(), n=np.round(n, 3).ravel().tolist(), uv=np.round(uv, 4).ravel().tolist(), i=i.ravel().tolist()); print(name, part, len(p), 'v', len(i), 't', flush=True)
for name, m, seed in (('man', 1, 3), ('woman', 0, 8)):
    s = 1 if m else .93; y = lambda P: P[..., 1]
    if m:   # shirt with long sleeves, trousers
        shirt = lambda P, m=m: np.maximum(np.maximum(body(P, m)['trunk'] - .011 - fold(P, 3, .011) * np.clip(1.6 - y(P), .3, 1), y(P) - 1.475 + .10 * np.abs(P[..., 0]) + .25 * np.maximum(P[..., 2], 0)), np.minimum(.93 - y(P), 9 * (np.abs(P[..., 0]) < .23) + (.885 - y(P))) - .0)
        trous = lambda P, m=m: np.maximum(np.maximum(body(P, m)['leg'] - .013 - fold(P, 5, .010, .7) * np.clip(1.3 - y(P), .2, 1), y(P) - 1.0), .055 - y(P))
    else:   # knitted top, wide skirt
        shirt = lambda P, m=m: np.maximum(np.maximum(body(P, m)['trunk'] - .010 - fold(P, 11, .008), y(P) - 1.40 + .22 * np.maximum(P[..., 2], 0) + .05 * np.abs(P[..., 0])), np.minimum(.98 - y(P), 9 * (np.abs(P[..., 0]) < .19) + (1.12 - y(P))))
        def trous(P): r = np.hypot(P[..., 0] / 1.3, P[..., 2] + .005); a = np.arctan2(P[..., 2], P[..., 0]); t = np.clip((.96 - y(P)) / .42, 0, 1); R = .134 + .072 * t ** .8 + t * (.014 * np.sin(a * 9 + 2.2 * np.sin(y(P) * 6)) + .007 * np.sin(a * 17 + 1)); return np.maximum(np.maximum((r - R) * .85, y(P) - .985), .52 - y(P))
    clothed = lambda P: np.maximum(body(P, m)['all'], -np.minimum(shirt(P) + .012, trous(P) + .012))
    add(name, 'skin', clothed); add(name, 'top', shirt, .0075); add(name, 'low', trous, .0075)
json.dump(out, open(W + '/dummies.json', 'w'))
