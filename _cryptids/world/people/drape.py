"""Clothes that hang: a garment of the library fits the body like a second skin. Here it gets the room that sewn cloth has, falls, and comes to rest on a body that stands the way people mostly stand; then it is turned back into the pose in which it is stored.
The body stands as in the first picture of the move 'stand' (moves.py must have run once; without it the clothes stay as they are)."""
import numpy as np, ctypes, pickle, pathlib
from scipy.spatial import cKDTree
import mh, parts
from parts import B, ix, NBN, smooth, lib, f4, i4
MOVES = pathlib.Path('/tmp/people/moves.pkl')
unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
def mul(a, b): ax, ay, az, aw = np.moveaxis(a, -1, 0); bx, by, bz, bw = np.moveaxis(b, -1, 0); return np.stack([aw * bx + ax * bw + ay * bz - az * by, aw * by - ax * bz + ay * bw + az * bx, aw * bz + ax * by - ay * bx + az * bw, aw * bw - ax * bx - ay * by - az * bz], -1)
def mats(q): x, y, z, w = np.moveaxis(q, -1, 0); return np.stack([np.stack([1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], -1), np.stack([2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], -1), np.stack([2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)], -1)], -2)
PB = [B.index(p) if (p := {**{b: mh.RIG[b]['parent'] for b in mh.BONES}, **{f'forearm_{s}': f'lowerarm_{s}' for s in 'lr'}, **{f'shoulder_{s}': f'clavicle_{s}' for s in 'lr'}, **{f'eye_{s}': 'head' for s in 'lr'}}[b]) in B else -1 for b in B]
def stance(S):
    """every bone in the standing pose: how it is turned (3 x 3) and where its joint is"""
    from cast import CAST
    M = pickle.load(open(MOVES, 'rb')); A = np.array(M['people'][[c['name'] for c in CAST].index(S.c['name'])]['fit']).reshape(-1, 4); q = M['moves']['stand']['q'][0].reshape(-1, 4) / 32767.; q = q / np.linalg.norm(q, axis=1, keepdims=True); nm = len(q); D = np.zeros((NBN, 4)); P = np.zeros((NBN, 3)); W = np.zeros((NBN, 4))
    for i in range(NBN):
        a = PB[i]; D[i] = D[a] if i >= nm else q[i] if a < 0 else mul(D[a], q[i]); W[i] = mul(D[i], A[i]); P[i] = S.J[0] if a < 0 else P[a] + mats(W[a]) @ (S.J[i] - S.J[a])
    return mats(W), P
def placed(S, x, w, R, P):
    """points in the standing pose, and for each the matrix that got it there"""
    m = np.einsum('ij,jkl->ikl', w, R); t = np.einsum('ij,jk->ik', w, P - np.einsum('jkl,jl->jk', R, S.J)); return np.einsum('ikl,il->ik', m, x) + t, m, t
def finer(p):
    """every triangle becomes four"""
    f = p.f; E = np.sort(np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]), 1); u, inv = np.unique(E, axis=0, return_inverse=True); n, m = len(p.x), len(f); inv = inv.ravel(); a, b, c = inv[:m] + n, inv[m:2 * m] + n, inv[2 * m:] + n; pe = np.sort(p.pid[u], 1); np_ = int(p.pid.max()) + 1; pid = np.unique(pe, axis=0, return_inverse=True)[1].ravel() + np_
    for z in parts.Part.KEYS:
        A = getattr(p, z)
        if z == 'pid': p.pid = np.concatenate([p.pid, pid])
        else: setattr(p, z, np.concatenate([A, (A[u[:, 0]] + A[u[:, 1]]) * .5]))
    p.f = np.concatenate([np.stack([f[:, 0], a, c], 1), np.stack([a, f[:, 1], b], 1), np.stack([c, b, f[:, 2]], 1), np.stack([a, b, c], 1)]); return p
def round_(X, y, m, step=.012):
    """how far it is around a garment at each height: heights, lengths"""
    Y, C = [], []
    for h in np.arange(y[m].min(), y[m].max(), step):
        k = m & (np.abs(y - h) < step)
        if k.sum() < 12: continue
        q = X[k][:, [0, 2]]; c = (q.min(0) + q.max(0)) / 2; a = np.arctan2(*(q - c).T); r = np.linalg.norm(q - c, axis=1); bins = np.linspace(-np.pi, np.pi, 25); rr = [np.median(r[(a >= bins[i]) & (a < bins[i + 1])]) for i in range(24) if ((a >= bins[i]) & (a < bins[i + 1])).any()]; Y.append(h); C.append(np.mean(rr) * 2 * np.pi)
    return np.array(Y), np.array(C)
def single(S, p, kind, sleeves=True):
    """hems in the library are doubled inward; two layers that lie on each other tear in the fall. The inner one goes"""
    import scipy.sparse as sp, scipy.sparse.csgraph as cg
    q = cKDTree(p.x).query_pairs(6e-4, output_type='ndarray'); q = np.concatenate([q, np.stack([np.arange(len(p.x)), np.unique(p.pid, return_index=True)[1][np.unique(p.pid, return_inverse=True)[1]]], 1)]); p.pid = cg.connected_components(sp.coo_matrix((np.ones(len(q)), (q[:, 0], q[:, 1])), (len(p.x),) * 2), False)[1]   # corners that lie on each other are one
    c = p.x[p.f].mean(1); g, j = cKDTree(S.X[:mh.NB]).query(c); out = unit(c - S.X[j]); arm = p.w[:, [ix[q + s] for q in ('upperarm_', 'lowerarm_', 'hand_', 'forearm_', 'shoulder_') for s in 'lr']].sum(1)[p.f].mean(1); lo = p.x[:, 1].min(); fn = unit(np.cross(p.x[p.f[:, 1]] - p.x[p.f[:, 0]], p.x[p.f[:, 2]] - p.x[p.f[:, 0]])); way = (fn * out).sum(1); way = way * (1 if np.median(way) > 0 else -1); zone = ((arm > .5) & sleeves) | (c[:, 1] < lo + .09) if kind == 'top' else c[:, 1] < lo + .09; parts.scene(p.x[p.f]); cut = (way < -.05) & (parts.away(c, out, .0010, .016) < .0155) & zone & (S.J[ix['neck_01'], 1] - c[:, 1] > .08)   # what lies inside faces the skin
    if cut.any() and cut.mean() < .5: p.take(~cut)
    for _ in range(3):   # teeth left at the edge: triangles with two free sides
        F = p.pid[p.f]; k = np.sort(np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]), 1); _u, i, m = np.unique(k, axis=0, return_inverse=True, return_counts=True); free = (m[i.ravel()] == 1).reshape(3, -1).sum(0); lone = (free > 1) & ((p.x[p.f].mean(1)[:, 1] < lo + .12) | (arm[:len(free)] > .5 if len(arm) == len(free) else False))
        if not lone.any(): break
        p.take(~lone); arm = p.w[:, [ix[q + s] for q in ('upperarm_', 'lowerarm_', 'hand_', 'forearm_', 'shoulder_') for s in 'lr']].sum(1)[p.f].mean(1)
    sleeves and even(p, 14, lambda X: (np.abs(X[:, 0]) > .20) & (X[:, 1] > lo + .12) if kind == 'top' else X[:, 1] < lo + .10); kind == 'top' and even(p, 10, lambda X: (X[:, 1] < lo + .12) & (np.abs(X[:, 0]) < .30))
    q = p.pieces(p.pid); n = np.bincount(q[p.f[:, 0]]); ok = n[q[p.f[:, 0]]] > 24   # crumbs
    if not ok.all(): p.take(ok)
def even(p, times, ok):
    """free edges run smoothly: every point of an edge moves toward the middle of its two neighbors"""
    F = p.pid[p.f]; k = np.sort(np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]), 1); u, c = np.unique(k, axis=0, return_counts=True); u = u[c == 1]; n = int(p.pid.max()) + 1
    if not len(u): return
    X = np.zeros((n, 3)); X[p.pid] = p.x; X0 = X.copy(); deg = np.bincount(u.ravel(), None, n); go = (deg == 2) & ok(X)
    for _ in range(times): s = np.stack([np.bincount(u[:, 0], X[u[:, 1], a], n) + np.bincount(u[:, 1], X[u[:, 0], a], n) for a in range(3)], 1); X[go] = X[go] * .4 + s[go] / 2 * .6
    m = (X - X0)[p.pid]; p.x = p.x + m; p.org = p.org + m
def uneven(X, W, y, k):
    """the lower edge of a shirt is no straight line: up here, down there, now off the body, now on it"""
    import paint
    arm = W[:, [ix[q + s] for q in ('upperarm_', 'lowerarm_', 'hand_', 'forearm_', 'shoulder_') for s in 'lr']].sum(1); lo = np.percentile(y[arm < .2], .5); m = smooth(lo + .13, lo, y) * (arm < .3); a = np.arctan2(X[:, 0], X[:, 2] - X[:, 2].mean()); q = np.stack([np.sin(a), np.cos(a), np.zeros(len(a))], 1).astype(np.float32); n1, n2 = paint.noise(q, 1.7, 2), paint.noise(q + 4.4, 3.1, 2); out = unit(np.stack([X[:, 0], np.zeros(len(X)), X[:, 2] - X[:, 2].mean()], 1)); return X + np.array([0, 1., 0]) * (m * n1 * k * 1.6)[:, None] + out * (m * n2 * k * .9)[:, None]
def drape(S, p, under, R, P, body, kind, o):
    """kind: top, legs, skirt, dress. o: ease (room around the chest or the legs), hang (0 follows the waist, 1 falls straight from the chest), sleeve (room at its end), cuff (from there on the sleeve stays as it was sewn: 0 shoulder, 1 hand; -1 the whole sleeve), long (extra length of leg or sleeve), stiff"""
    single(S, p, kind, 'cuff' not in o); big = []
    while len(p.f) < 9000: g_ = p.pid[p.f]; big.append(np.unique(np.sort(np.concatenate([g_[:, [0, 1]], g_[:, [1, 2]], g_[:, [2, 0]]]), 1), axis=0)); finer(p)
    J = S.J; n = int(p.pid.max()) + 1; one = np.zeros(n, int); one[p.pid] = np.arange(len(p.x)); X0 = p.x[one]; W = p.w[one].astype(np.float64); W /= W.sum(1, keepdims=True); F = p.pid[p.f]; F = F[(F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])]; E = np.unique(np.sort(np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]), 1), axis=0)
    arm = W[:, [ix[q + s] for q in ('upperarm_', 'lowerarm_', 'hand_', 'forearm_', 'shoulder_') for s in 'lr']].sum(1); y = X0[:, 1]; d = X0[E[:, 1]] - X0[E[:, 0]]; mid = (X0[E[:, 1]] + X0[E[:, 0]]) / 2; L0 = np.linalg.norm(d, axis=1); fx = np.ones(len(E)); fy = np.ones(len(E)); ax = np.tile([0., 1, 0], (len(E), 1)); ea = arm[E].mean(1); top = float(y.max())
    if kind in ('top', 'dress'):
        body_ = arm < .25; Y, C = round_(X0, y, body_); pit = J[ix['spine_03'], 1] + .02; ch = C[(Y > pit - .14) & (Y < pit)].max(); wst = J[ix['spine_01'], 1] if kind == 'dress' else -9; want = np.maximum(C * o['ease'], ch * o['ease'] * o['hang']); want = np.where(Y < pit, want, C * o['ease']); want = want if kind == 'top' else np.where(Y > wst + .03, want, C * o.get('skirt', 1.)); f_ = np.interp(mid[:, 1], Y, want / C); lo = y[body_].min()
        if o.get('band'): f_ = np.where(mid[:, 1] < lo + .045, o['band'], f_); fy[(mid[:, 1] > lo + .05) & (mid[:, 1] < lo + .30)] = 1.06
        fx = np.where(ea < .5, f_, 1.)
        if o.get('drop'): fy = np.where((ea < .5) & (mid[:, 1] < lo + .25), o['drop'], fy)   # a tucked shirt blouses a little over the belt
        for s in 'lr':
            a, b, h = J[ix['upperarm_' + s]], J[ix['lowerarm_' + s]], J[ix['hand_' + s]]; m = (ea >= .5) & ((mid[:, 0] > 0) == (a[0] > 0)); t = ((mid - a) @ (h - a)) / ((h - a) @ (h - a)); end = np.percentile(t[m], 98) if m.any() else 1; k = np.clip(t / end, 0, 1); lowr = t > .52; dr = np.where(lowr[:, None], unit(h - b), unit(b - a)); ax[m] = dr[m]; fx[m] = (1. + (o['sleeve'] - 1.) * k)[m]; fy[m] = o.get('long', 1.)
            if o.get('band'): c_ = m & (t > end - .10); fx[c_] = .98; fy[c_] = 1.
    elif kind == 'legs':
        for s in 'lr':
            a, b, h = J[ix['thigh_' + s]], J[ix['calf_' + s]], J[ix['foot_' + s]]; m = (mid[:, 0] > 0) == (a[0] > 0); t = (a[1] - mid[:, 1]) / (a[1] - h[1]); k = smooth(.05, .55, t); fx[m] = (1. + (o['ease'] - 1.) * k)[m]; fy[m] = (1. + (o.get('long', 1.) - 1.) * smooth(.25, .6, t))[m]
    else: hp = J[ix['thigh_l'], 1]; k = smooth(hp + .05, hp - .12, mid[:, 1]); fx = 1. + (o['ease'] - 1.) * k
    if o.get('crumple'):   # worn cloth is nowhere quite even: here a little too long, there a little too wide. At the waist and under the arms it gathers from that into folds that run slantwise
        import paint; q_ = mid * np.array([1., .8, 1.]); q_[:, 0] += .35 * mid[:, 1] * np.sign(mid[:, 0]); wst_ = J[ix['spine_01'], 1]; wt_ = .35 + np.exp(-((mid[:, 1] - wst_ - .02) / .09) ** 2) + .8 * np.exp(-((mid[:, 1] - J[ix['spine_03'], 1]) / .07) ** 2) * smooth(.06, .14, np.abs(mid[:, 0])); m1, m2 = paint.noise(q_.astype(np.float32), 21., 2), paint.noise(q_.astype(np.float32) + 7.7, 34., 2); fy = fy * (1 + o['crumple'] * wt_ * (.35 + 1.5 * m1)); fx = fx * (1 + o['crumple'] * .55 * wt_ * (.2 + 1.4 * m2))
    al = (d * ax).sum(1); ac = np.sqrt(np.maximum(L0 ** 2 - al ** 2, 0)); L = np.sqrt((al * fy) ** 2 + (ac * fx) ** 2)
    # threads across each edge hold the cloth a little flat
    fe = np.sort(np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]), 1); op = np.concatenate([F[:, 2], F[:, 0], F[:, 1]]); od = np.lexsort((fe[:, 1], fe[:, 0])); fe, op = fe[od], op[od]; same = (fe[1:] == fe[:-1]).all(1); Bn = np.stack([op[:-1][same], op[1:][same]], 1); Bn = Bn[Bn[:, 0] != Bn[:, 1]]; db = X0[Bn[:, 1]] - X0[Bn[:, 0]]; key = cKDTree(mid); ei = key.query((X0[Bn[:, 0]] + X0[Bn[:, 1]]) / 2)[1]; ab = (db * ax[ei]).sum(1); LB = np.sqrt((ab * fy[ei]) ** 2 + (np.maximum((db ** 2).sum(1) - ab ** 2, 0)) * fx[ei] ** 2)
    BG = np.concatenate(big) if big else np.zeros((0, 2), int); BG = BG[BG[:, 0] != BG[:, 1]]; dg = X0[BG[:, 1]] - X0[BG[:, 0]]; ei = key.query((X0[BG[:, 0]] + X0[BG[:, 1]]) / 2)[1]; ag = (dg * ax[ei]).sum(1); LG = np.sqrt((ag * fy[ei]) ** 2 + np.maximum((dg ** 2).sum(1) - ag ** 2, 0) * fx[ei] ** 2) * .985
    u_, c_ = np.unique(fe, axis=0, return_counts=True); rim = np.unique(u_[c_ == 1]); import scipy.sparse as sp, scipy.sparse.csgraph as cg; comp = cg.connected_components(sp.coo_matrix((np.ones(len(E)), (E[:, 0], E[:, 1])), (n, n)), False)[1]; tr = cKDTree(X0); g_, j_ = tr.query(X0[rim], k=24); r_ = np.repeat(rim, 24); j_ = j_.ravel(); g_ = g_.ravel(); ok = (g_ < .016) & (comp[r_] != comp[j_]) if kind == 'top' else np.zeros(len(r_), bool); ST = np.stack([r_[ok], j_[ok]], 1)
    if len(rim): re_ = u_[c_ == 1]; at_ = np.full(n, -1); at_[rim] = np.arange(len(rim)); G = sp.coo_matrix((np.ones(len(re_)), (at_[re_[:, 0]], at_[re_[:, 1]])), (len(rim),) * 2).tocsr(); G = ((G + G.T + sp.eye(len(rim))) > 0).astype(np.int32); H = G; [H := ((H @ G) > 0).astype(np.int32) for _ in range(8)]; pr = cKDTree(X0[rim]).query_pairs(.018 if o.get('collar') else .012, output_type='ndarray'); pr = pr[np.asarray(H[pr[:, 0], pr[:, 1]]).ravel() == 0] if len(pr) else pr; pr = pr[np.argsort(np.linalg.norm(X0[rim[pr[:, 0]]] - X0[rim[pr[:, 1]]], axis=1))] if len(pr) else pr; pr = pr[np.unique(pr[:, 0], return_index=True)[1]] if len(pr) else pr; sewn = np.stack([rim[pr[:, 0]], rim[pr[:, 1]]], 1) if len(pr) else np.zeros((0, 2), int)
    else: sewn = np.zeros((0, 2), int)
    first = np.unique(ST[:, 0], return_index=True)[1]; ST = ST[first]; shut = np.sign(X0[ST[:, 0], 0]) != np.sign(X0[ST[:, 1], 0]); ST = np.concatenate([sewn, ST]); shut = np.r_[np.ones(len(sewn), bool), shut]; is_sewn = np.r_[np.ones(len(sewn), bool), np.zeros(len(ST) - len(sewn), bool)]; LS = np.where(shut, 0, np.linalg.norm(X0[ST[:, 0]] - X0[ST[:, 1]], axis=1))
    x, m_, t_ = placed(S, X0, W, R, P); im = np.ones(n, np.float32)
    # what holds the garment: the collar, the waistband, the straps
    if kind == 'top': nk = J[ix['neck_01']]; r = np.hypot(X0[:, 0], (X0[:, 2] - nk[2]) * 1.05); im = np.where((r < .105) & (y > nk[1] - .075) & (arm < .5), 0, 1).astype(np.float32); im[(r < .125) & (y > nk[1] - .10) & (y > nk[1] - .075 - (r - .105) * 3) & (arm < .5) & (o.get('collar', 0) > 0)] = 0; im[np.isin(np.arange(n), rim) & (y < lo + .13) & (arm < .3) & bool(o.get('tuck'))] = 0; im[(y < lo + .022) & (arm < .3) & bool(o.get('tuck'))] = 0
    elif kind == 'dress': im = (y < J[ix['spine_03'], 1] + .045).astype(np.float32); im[np.abs(y - J[ix['spine_01'], 1]) < .02] = .4
    else: im = (y < top - .045).astype(np.float32)
    held = np.isin(comp, np.unique(comp[im == 0])); lo_ = np.nonzero(~held)[0]   # a piece that hangs on nothing (a turned-up hem) holds on to what it lies on
    if len(lo_) and held.any(): hb = np.nonzero(held)[0]; g_, j_ = cKDTree(X0[hb]).query(X0[lo_], k=3); ST = np.concatenate([ST, np.stack([np.repeat(lo_, 3), hb[j_].ravel()], 1)]); LS = np.r_[LS, g_.ravel()]; shut = np.r_[shut, np.zeros(len(lo_) * 3, bool)]; is_sewn = np.r_[is_sewn, np.zeros(len(lo_) * 3, bool)]
    CT = np.concatenate([b[0] for b in body]); CN = np.concatenate([b[1] for b in body]); CW = np.concatenate([b[2] for b in body]); side = np.where(X0[:, 0] > 0, 0, 1)   # who meets whom: the shirt does not know the arms, a trouser leg knows its own leg only
    own = (arm > .5).astype(int) if kind in ('top', 'dress') else side if kind == 'legs' else np.zeros(n, int); LG_ = [CW[:, [ix[q + s] for q in ('thigh_', 'calf_', 'foot_', 'ball_')]].sum(1) for s in 'lr']; AR = CW[:, [ix[q + s] for q in ('upperarm_', 'lowerarm_', 'hand_', 'forearm_', 'shoulder_') for s in 'lr'] + parts_fing].sum(1); keep = [AR < .35, AR > -1] if kind in ('top', 'dress') else [LG_[1] < .5, LG_[0] < .5] if kind == 'legs' else [AR < .35]; trees = [(np.nonzero(own == i)[0], np.nonzero(k)[0]) for i, k in enumerate(keep)]; trees = [(a, b, cKDTree(CT[b])) for a, b in trees if len(a)]
    x00 = x.copy(); xx = np.ascontiguousarray(x, np.float32); v = np.zeros_like(xx); ee = np.ascontiguousarray(np.concatenate([E, Bn, BG, ST]), np.int32); LL = np.ascontiguousarray(np.r_[L, LB, -LG, LS], np.float32); kk = np.r_[np.full(len(L), .95), np.full(len(LB), o.get('stiff', .06)), np.full(len(LG), o.get('broad', .10)), np.full(len(LS), .9)].astype(np.float32); c_ = ctypes.c_float; perm = np.random.default_rng(1).permutation(len(ee)); ee, LL, kk = np.ascontiguousarray(ee[perm]), np.ascontiguousarray(LL[perm]), np.ascontiguousarray(kk[perm]); N = 70
    im = np.where((arm > .5) & (o.get('cuff', 9) < np.where(X0[:, 0] > 0, ((X0 - J[ix['upperarm_l']]) @ (J[ix['hand_l']] - J[ix['upperarm_l']])) / ((J[ix['hand_l']] - J[ix['upperarm_l']]) ** 2).sum(), ((X0 - J[ix['upperarm_r']]) @ (J[ix['hand_r']] - J[ix['upperarm_r']])) / ((J[ix['hand_r']] - J[ix['upperarm_r']]) ** 2).sum())), 0, im)   # cuffs with buttons stay as they were sewn
    im = np.ascontiguousarray(im, np.float32)
    for i in range(N):
        g, j = np.zeros((n, 5)), np.zeros((n, 5), int)
        for a_, b_, tr_ in trees: g_, j_ = tr_.query(xx[a_], k=5); g[a_], j[a_] = g_, b_[j_]
        q = 1 / (g + .002) ** 2; q /= q.sum(1, keepdims=True); at = np.ascontiguousarray((CT[j] * q[:, :, None]).sum(1), np.float32); ou = np.ascontiguousarray(unit((CN[j] * q[:, :, None]).sum(1)), np.float32); lib2.cloth(n, f4(xx), f4(v), f4(im), len(ee), i4(ee), f4(LL), f4(kk), f4(at), f4(ou), c_(o.get('off', .0045)), c_(.35), 4, 6 if i < N - 10 else 16, c_(1 / 170), c_(o.get('g', 2.6)), c_(.985 if i < N * .7 else .93))
    pose = xx.astype(np.float64); sh_ = ST[shut & (is_sewn | (X0[ST[:, 0], 0] > 0))]; one_ = cg.connected_components(sp.coo_matrix((np.ones(len(sh_)), (sh_[:, 0], sh_[:, 1])), (n, n)), False)[1]; cnt = np.bincount(one_); mid_ = lambda A: np.stack([np.bincount(one_, A[:, a]) / cnt for a in range(3)], 1)[one_]; pose = mid_(pose); nx = np.linalg.solve(m_, (pose - t_)[:, :, None])[:, :, 0]; far = np.linalg.norm(nx - X0, axis=1); nx = mid_(np.where((far < .25)[:, None], nx, X0)); nx = uneven(nx, W, y, o['hem']) if o.get('hem') else nx; p.x = nx[p.pid]; p.loose = p.pid.copy(); fr_ = sh_[(np.abs(X0[sh_[:, 0], 0]) < .05) & (X0[sh_[:, 0], 2] > J[ix['spine_02'], 2])]; c1 = cg.connected_components(sp.coo_matrix((np.ones(len(fr_)), (fr_[:, 0], fr_[:, 1])), (n, n)), False)[1]; p.front = np.unique(c1[p.pid], return_inverse=True)[1]; p.pid = np.unique(one_[p.pid], return_inverse=True)[1]   # what is sewn together is one from here on, so that no seam opens in a coarser shape
   
    nk = J[ix['neck_01']]; even(p, 4, lambda X: ~((np.hypot(X[:, 0], X[:, 2] - nk[2]) < .17) & (X[:, 1] > nk[1] - .22)) & ~((np.abs(X[:, 0]) < .03) & bool(o.get('collar'))) & ~((np.abs(X[:, 0]) > .22) & ('cuff' in o)))
    print(f"   {S.c['name']} {p.name}: {len(p.f)} pieces, moved {np.median(np.linalg.norm(pose - x00, axis=1)) * 100:.1f} cm ({np.median(far) * 100:.1f}), down {np.median(x00[:, 1] - pose[:, 1]) * 100:.1f}, hem {(np.percentile(x00[:, 1], 1) - np.percentile(pose[:, 1], 1)) * 100:.1f}, threads off by {np.median(np.abs(np.linalg.norm(xx[E[:, 1]] - xx[E[:, 0]], axis=1) / L - 1)) * 100:.1f} %", flush=True); return pose, parts.raster.normals(pose, F), W
lib2 = lib; parts_fing = [i for i, b in enumerate(B) if any(z in b for z in ('thumb', 'index', 'middle', 'ring', 'pinky'))]
