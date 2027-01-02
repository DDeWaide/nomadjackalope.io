"""Puts one person together: shape, clothes, hair, eyes; hides what lies under cloth; three levels of detail. The result is kept in /tmp/people/cache."""
import sys, pathlib, pickle, hashlib, time, os
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import numpy as np, mh, raster
from parts import *
from cast import CAST
G = lambda n: np.concatenate([np.arange(a, b + 1) for a, b in _grp[n]]); import json; _grp = json.load(open(mh.DATA / 'mesh_metadata/basemesh_vertex_groups.json'))
FING = [ix[f'{f}_0{i}_{s}'] for f in ('thumb', 'index', 'middle', 'ring', 'pinky') for i in (1, 2, 3) for s in 'lr']
CLOSE = {f'eye-{s}-closure': 1. for s in ('left', 'right')}
FEAR = {**{f'eye-{s}-opened-up': 1.0 for s in ('left', 'right')}, **{f'eyebrows-{s}-up': .75 for s in ('left', 'right')}, **{f'eyebrows-{s}-inner-up': .8 for s in ('left', 'right')}, 'mouth-open': .58, 'mouth-retraction': .45, 'mouth-depression': .25}
import cv2
_u = np.zeros((len(mh.BV), 2)); _u[mh.BODY[:, :, 0].ravel()] = mh.BT[mh.BODY[:, :, 1].ravel()]; _l = cv2.imread(str(mh.DATA / 'textures/mpfb_lips.jpg'), 0); LIPS = np.nonzero((_l[np.clip(((1 - _u[:, 1]) * _l.shape[0]).astype(int), 0, _l.shape[0] - 1), np.clip((_u[:, 0] * _l.shape[1]).astype(int), 0, _l.shape[1] - 1)] > 128) & (np.arange(len(_u)) < mh.NB))[0]
def _inner():
    """the points inside the mouth: walked to over the mesh, the lips are the border"""
    import scipy.sparse as sp, scipy.sparse.csgraph as cg
    F = mh.BODY[:, :, 0]; lips = np.zeros(mh.NB, bool); lips[LIPS] = True; E = np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]); E = E[~lips[E].any(1)]; c = cg.connected_components(sp.coo_matrix((np.ones(len(E)), (E[:, 0], E[:, 1])), (mh.NB, mh.NB)), False)[1]; m = mh.BV[LIPS].mean(0); i = np.argmin(np.linalg.norm(mh.BV[:mh.NB] - m + [0, 0, .5], axis=1) + 9 * lips); return np.nonzero((c == c[i]) & ~lips)[0]
INNER = _inner()
def units(V, E, k=1.):
    V = V.copy()
    for n, w in E.items():
        t = mh.target('expression/units/caucasian/' + n)
        if t is None: print('no unit', n); continue
        V[t[0]] += t[1] * w * k
    return V
def main(p, least):
    """the triangles of the pieces that hold at least this share of all; of two alike only the first (tight curls: one ball, without the single wires around it)"""
    q = p.pieces(p.pid)[p.f[:, 0]]; a = p.x[p.f]; A = np.bincount(q, np.linalg.norm(np.cross(a[:, 1] - a[:, 0], a[:, 2] - a[:, 0]), axis=1)); return np.isin(q, [np.argmax(A)] if least >= .5 else np.nonzero(A > A.sum() * least)[0])
def one_pid(p, v): o = np.zeros(int(p.pid.max()) + 1); np.maximum.at(o, p.pid, v); return o[p.pid]
def rounder(p):
    """every triangle becomes four, and the new points lie on a round shape instead of the flat one"""
    f = p.f; n = p.normals(); E = np.sort(np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]), 1); u, inv = np.unique(E, axis=0, return_inverse=True); inv = inv.ravel(); m = len(f); o = len(p.x); a, b, c = inv[:m] + o, inv[m:2 * m] + o, inv[2 * m:] + o; A, C_ = p.x[u[:, 0]], p.x[u[:, 1]]; q = (A + C_) / 2; pa = q - n[u[:, 0]] * ((q - A) * n[u[:, 0]]).sum(1, keepdims=True); pb = q - n[u[:, 1]] * ((q - C_) * n[u[:, 1]]).sum(1, keepdims=True); q = q * .3 + (pa + pb) * .35; pe = np.sort(p.pid[u], 1); np_ = int(p.pid.max()) + 1; pid = np.unique(pe, axis=0, return_inverse=True)[1].ravel() + np_; p.d2 = np.concatenate([p.d2, (p.d2[u[:, 0]] + p.d2[u[:, 1]]) / 2])
    for z in Part.KEYS: V = getattr(p, z); setattr(p, z, np.concatenate([p.pid, pid]) if z == 'pid' else np.concatenate([V, q if z == 'x' else (V[u[:, 0]] + V[u[:, 1]]) * .5]))
    p.f = np.concatenate([np.stack([f[:, 0], a, c], 1), np.stack([a, f[:, 1], b], 1), np.stack([c, b, f[:, 2]], 1), np.stack([a, b, c], 1)]); return p
def rimpoints(p):
    """the points on the free edges of a garment"""
    F = p.pid[p.f]; E = np.sort(np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]), 1); u, c = np.unique(E, axis=0, return_counts=True); X = np.zeros((p.pid.max() + 1, 3)); X[p.pid] = p.x; return X[np.unique(u[c == 1])]
def both(E):
    """'eye-slit' means both eyes, 'eye-left-slit' only one"""
    o = {}
    for k, w in E.items():
        a, _, b = k.partition('-')
        for n in ([k] if a in ('mouth', 'neck') or 'left' in k or 'right' in k or k in ('nose-compression', 'nose-depression') else [f'{a}-left-{b}', f'{a}-right-{b}']): o[n] = o.get(n, 0) + w
    return o
def shape(c):
    S = Person(); S.c = c; V = mh.body(**c['body']); S.V0 = units(V, {'mouth-compression': .5, 'mouth-elevation': .06}); V = units(V, both({'mouth-compression': .5, 'mouth-elevation': .06, **c.get('mood', {})})); S.V, S.Vb, S.Vf, S.Vs = V, units(V, CLOSE), units(V, FEAR), units(V, {'mouth-corner-puller': .62 - .75 * c.get('mood', {}).get('mouth-corner-puller', 0), 'eye-left-slit': .22, 'eye-right-slit': .22, 'mouth-retraction': .10})
    soles = [mh.fit(mh.garment(*w['g']), V)[:, 1].min() for w in c['wear'] if w['cls'] == 3]; S.low = min(soles + [V[:mh.NB, 1].min()]); off = np.array([0, S.low, 0]); S.M = lambda v: (v - off) * .1; S.X = S.M(V); h, t = mh.joints(V); h = S.M(h); t = S.M(t)
    S.eye = [S.X[G(f'helper-{s}-eye')] for s in 'lr']; S.eyeR = float(np.mean([np.linalg.norm(e - e.mean(0), axis=1).max() for e in S.eye])); S.eye = [(e.min(0) + e.max(0)) / 2 for e in S.eye]
    for k, E in zip(('left', 'right'), S.eye):   # a lid that the mood pulls over the ball lies on it, not in it
        i_ = mh.target(f'expression/units/caucasian/eye-{k}-closure')[0]; i_ = i_[i_ < mh.NB]
        for A in (S.V, S.Vs): d_ = S.M(A[i_]) - E; l_ = np.linalg.norm(d_, axis=1); f_ = np.where((l_ < S.eyeR + .0008) & (d_[:, 2] > 0), (S.eyeR + .0008) / np.maximum(l_, 1e-6), 1.); A[i_] = (E + d_ * f_[:, None]) * 10 + off
    S.X = S.M(S.V)
    L = {b: i for i, b in enumerate(mh.BONES)}; J = list(h); T = list(t)
    for s in 'lr': J.append(h[L['lowerarm_' + s]]); T.append(t[L['lowerarm_' + s]])
    for s in 'lr': J.append(h[L['upperarm_' + s]]); T.append(t[L['upperarm_' + s]])
    for e in S.eye: J.append(e); T.append(e + [0, 0, .03])
    S.J = np.array(J); S.T = np.array(T); S.wide = float((S.X[:mh.NB][np.abs(S.X[:mh.NB, 1] - S.J[ix['neck_01'], 1]) < .015][:, 0].max()) / .062) if False else 1.; S.height = S.X[:mh.NB, 1].max(); return S
MOST = dict(cap=(2360, 625), jogger=(2397, 596), dress=(2362, 554), workshirt=(2419, 605), grandma=(2403, 592), grandpa=(2472, 599), hoodie=(2570, 634), denimshorts=(2418, 742), bigman=(2113, 580), longhair=(2596, 612))   # triangles from 7.5 m and from 24 m on
def sewn(p): return len(getattr(p, 'loose', ())) == len(p.x)
def coarse(p, b, i):
    """a shape for farther away, cut on its own. i = 2: only the outline counts, not the eyelids; the seams of cloth may part again (they cannot get simpler otherwise), only the front stays closed where that is cheap"""
    imp, f, pid = p.imp, p.f, p.pid; was = imp; skin = p.name == 'skin'; p.f = p.outer if skin else f
    if skin: p.imp = imp = p.imp0
    if i == 2 and skin and any((w.get('hang') or {}).get('kind') == 'legs' and 'shorts' not in w for w in CUR.c['wear']): p.f = p.f[(p.x[p.f][:, :, 1] > .33).any(1)]   # long trousers: no shin may come through
    if i == 2 and skin and hasattr(CUR, 'below'): p.f = p.f[~((np.abs(p.x[p.f][:, :, 0]) < .10) & (p.x[p.f][:, :, 1] > CUR.below[0] - .03) & (p.x[p.f][:, :, 1] < CUR.below[1] + .03) & (p.w[p.f][:, :, FING].sum(2) < .1)).all(1)]   # what is worn below the shirt: not seen from there
    if i == 2: p.imp = np.where(imp < .5, .02, 1. + (3.2 * np.clip((imp - 1) / 5, 0, 1) * (p.w[:, ix['head']] > .5) if skin else 0)) * (1 - .55 * (p.w[:, FING].sum(1) > .5))
    if i == 2 and sewn(p): p.pid = p.front; r = fewer(p, [b])[0]; p.pid = p.loose
    if i < 2 or not sewn(p) or len(r) > b * 1.2: r = fewer(p, [b])[0]
    p.imp, p.f, p.pid = was, f, pid; return r
CUR = None
unit_ = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
def unroll(P):
    """the lower edge of a shirt does not roll in: a point of it that lies higher than the cloth beside it is let down to just below that; what lies in the light again is no longer dark"""
    import scipy.sparse as sp, scipy.sparse.csgraph as cg
    for p in P:
        if p.cls != 1 or not isinstance(p.spec, dict) or p.spec.get('part') != 'top': continue
        F = p.pid[p.f]; E = np.sort(np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]), 1); u, c = np.unique(E, axis=0, return_counts=True); u, c = u[u[:, 0] != u[:, 1]], c[u[:, 0] != u[:, 1]]; e = u[c == 1]; n = int(p.pid.max()) + 1; X = np.zeros((n, 3)); X[p.pid] = p.x; ao = np.zeros(n); ao[p.pid] = p.ao
        k = cg.connected_components(sp.coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (n, n)), False)[1]; rings = [q for q in (np.unique(e[k[e[:, 0]] == g]) for g in np.unique(k[e[:, 0]])) if len(q) > 40 and abs(X[q, 0].mean()) < .06]
        if not rings: continue
        q = min(rings, key=lambda r: X[r, 1].mean()); on = np.zeros(n, bool); on[q] = True; moved = np.zeros(n, bool); A = sp.coo_matrix((np.ones(len(u)), (u[:, 0], u[:, 1])), (n, n)).tocsr(); A = A + A.T
        for _ in range(3):
            for i in q:
                N = A.indices[A.indptr[i]:A.indptr[i + 1]]; N = N[~on[N]]
                if len(N) and X[N, 1].min() < X[i, 1] + .003: j = N[np.argmin(X[N, 1])]; X[i] = X[j] - [0, .006, 0]; moved[i] = True
        if moved.sum() < 20: continue   # only where a longer piece has rolled in
        near = moved | (np.asarray(A @ moved.astype(float)).ravel() > 0); r = A[q][:, q]; w = near[q]; y = X[q, 1]
        for _ in range(3): y = np.where(w, .5 * y + .5 * np.asarray(r @ y).ravel() / np.maximum(np.asarray(r.sum(1)).ravel(), 1), y)
        X[q, 1] = np.where(w, np.minimum(y, X[q, 1] + .004), X[q, 1]); ao = np.where(near, np.maximum(ao, np.median(ao[q])), ao); p.x = X[p.pid].astype(p.x.dtype); p.ao = ao[p.pid].astype(p.ao.dtype); p.rolled = int(moved.sum())
RIMS = ('floral', 'tee', 'sport', 'stripes', 'sweat', 'sprig', 'check', 'plaid')
def rims(p):
    """the free edges of a garment, each as a closed row of points: neck, sleeve ends, hem"""
    F = p.pid[p.f]; E = np.sort(np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]), 1); u, c = np.unique(E, axis=0, return_counts=True); e = u[(c == 1) & (u[:, 0] != u[:, 1])]; nb = {}; out = []; left = set()
    for a, b in e.tolist(): nb.setdefault(a, []).append(b); nb.setdefault(b, []).append(a); left |= {a, b}
    while left:
        q = [left.pop()]
        while True:
            n = [b for b in nb[q[-1]] if b in left]
            if not n: break
            q.append(n[0]); left.discard(n[0])
        if len(q) > 24 and q[0] in nb[q[-1]] and all(len(nb[a]) == 2 for a in q): out.append(np.array(q))
    return out
def turns_(X): d = unit_(np.roll(X, -1, 0) - X); return np.degrees(np.arccos(np.clip((d * np.roll(d, 1, 0)).sum(1), -1, 1)))
def even_rims(p):
    """an edge that was cut and has fallen is a zigzag: here it becomes an even line again, and the cloth next to it follows half of the way"""
    n = int(p.pid.max()) + 1; X = np.zeros((n, 3)); X[p.pid] = p.x; D = np.zeros((n, 3)); W = np.zeros(n); F = p.pid[p.f]; on = np.zeros(n, bool)
    for q in rims(p):
        Y = X[q].copy()
        if turns_(Y).mean() > 30: continue   # the folds of a wide skirt stay
        for i in range(40): Y = Y + (.5 if i % 2 == 0 else -.525) * ((np.roll(Y, 1, 0) + np.roll(Y, -1, 0)) / 2 - Y)
        D[q] = Y - X[q]; on[q] = True
    S_ = np.zeros((n, 3)); m = on[F]
    for k in range(3):
        for j in range(3): t = m[:, k] & ~m[:, j]; np.add.at(S_, F[t, j], D[F[t, k]]); np.add.at(W, F[t, j], 1)
    X += D + S_ / np.maximum(W, 1)[:, None] * .5; p.x = X[p.pid].astype(p.x.dtype)
def keep_rims(p):
    """which points of the edges must stay in the near form: one every 13 mm at neck and arms, one every 24 mm at the hem"""
    n = int(p.pid.max()) + 1; X = np.zeros((n, 3)); X[p.pid] = p.x; L = np.zeros(n, bool); low = p.x[:, 1].min()
    for q in rims(p):
        Y = X[q]
        if turns_(Y).mean() > 30: continue
        l = np.linalg.norm(np.roll(Y, -1, 0) - Y, axis=1); gap = .024 if Y[:, 1].mean() < low + .10 else .013; m = max(int(l.sum() / gap), 12); s = np.r_[0, np.cumsum(l)[:-1]]; L[q[np.unique(np.searchsorted(s, np.arange(m) * l.sum() / m).clip(0, len(q) - 1))]] = True
    return L[p.pid]
def flaps(P):
    """what has rolled in under the hem of a shirt is not drawn: seen from outside it would be small teeth"""
    for p in P:
        if p.cls != 1 or not isinstance(p.spec, dict) or p.spec.get('part') != 'top': continue
        body = p.w[:, [ix[q + s] for q in ('upperarm_', 'lowerarm_', 'hand_', 'forearm_', 'shoulder_') for s in 'lr']].sum(1) < .3; lo = np.percentile(p.x[body, 1], .5); m = p.x[body & (p.x[:, 1] < lo + .05)]
        for i in range(3):
            f = p.lod[i]; q = p.x[f]; N = np.cross(q[:, 1] - q[:, 0], q[:, 2] - q[:, 0]); c = q.mean(1); r = c - [0, 0, m[:, 2].mean()]; r[:, 1] = 0; d = (N * unit_(r)).sum(1) / np.maximum(np.linalg.norm(N, axis=1), 1e-12); on = body[f].all(1); d = d * np.sign(np.median(d[(c[:, 1] < lo + .2) & on])); p.lod[i] = f[~((c[:, 1] < lo + .035) & on & (d < .12))]
def far(P):
    """the form from 24 m on, once more: every part gets as many triangles as it needs to keep its surface, so that no sleeve, trouser leg, shoe or side of the hair goes missing (some 900 a person instead of 600)"""
    area = lambda p, f: np.linalg.norm(np.cross(p.x[f[:, 1]] - p.x[f[:, 0]], p.x[f[:, 2]] - p.x[f[:, 0]]), axis=1).sum()
    for p in P:
        if p.name in ('prop', 'locks') or not p.bud[2]: continue
        if p.name == 'skin': p.lod[2] = coarse(p, 380, 2); continue
        need, full, top = .84 if p.cls == 3 else .975 if p.cls == 1 else .93, area(p, p.lod[1]), len(p.lod[1])
        for k in (1.2, 1.5, 1.9, 2.4, 3., 3.8):
            r = coarse(p, int(p.bud[2] * k), 2) if p.cls != 4 else fewer(p, [int(p.bud[2] * k)])[0]
            if area(p, r) >= need * full: break
        p.lod[2] = r if len(r) < top and area(p, r) >= .8 * full else p.lod[1]
def build(c):
    global CUR; S = CUR = shape(c); P = []; J = S.J; dele = set(); knee = (J[ix['calf_l'], 1] + J[ix['calf_r'], 1]) / 2
    for w in c['wear']:
        g = mh.garment(*w['g']); p = cloth(g, S, w['paint'], cls=w['cls'], k=w['k'], spec=w, bud=w['bud'], dir=g['dir']); part = w.get('part', 'all')
        if part != 'all':
            q = p.pieces(p.pid); q = p.pieces() if q.max() == 0 else q; hip = J[ix['pelvis'], 1]; ym = np.array([p.x[q == i, 1].mean() for i in range(q.max() + 1)]); lo = np.array([p.x[q == i, 1].min() for i in range(q.max() + 1)]); hi = np.array([p.x[q == i, 1].max() for i in range(q.max() + 1)]); foot = hi < knee * .55; low = (ym < hip + .03) & ((hi - lo > .15) | (hi < hip + .13)) & ~foot; keep = (~low & ~foot) if part == 'top' else low; p.take(keep[q[p.f[:, 0]]])
        if w['paint'] in ('floral', 'wool'):   # a skirt hangs from the hips and is pushed by both legs together, without a gap between them
            y0 = J[ix['thigh_l'], 1]; y = p.x[:, 1]; s_ = smooth(y0 + .07, y0 - .10, y) * (p.w[:, [ix[q + z] for q in ('hand_', 'lowerarm_', 'forearm_') for z in 'lr']].sum(1) < .1); wide = np.abs(J[ix['thigh_l'], 0]) * .86; l_ = smooth(-wide, wide, p.x[:, 0]); share = .97; kn = smooth(knee + .10, knee - .12, y) * .30 * smooth(.02, -.06, p.x[:, 2] - J[ix['calf_l'], 2]); N_ = np.zeros_like(p.w); N_[:, ix['pelvis']] = 1 - share
            for z, k_ in (('l', l_), ('r', 1 - l_)): N_[:, ix['thigh_' + z]] = share * k_ * (1 - kn); N_[:, ix['calf_' + z]] = share * k_ * kn
            p.w = (p.w * (1 - s_[:, None]) + N_ * s_[:, None]).astype(np.float32)
        if w['cls'] == 3 and w['g'][1] in ('shoes01', 'shoes02') and not any('shorts' in z for z in c['wear']):   # socks under long trousers: short and close to the leg
            q = p.pieces(p.pid); so = np.isin(q, [i for i in range(q.max() + 1) if p.x[q == i, 1].max() > .16 * .1 / .1 and p.x[q == i, 1].min() > .02]); p.x -= p.normals() * (.007 * smooth(.05, .10, p.x[:, 1]) * so)[:, None]; p.clip(np.where(so, .135 - p.x[:, 1], .1))
        if w.get('puff'): p.x += p.normals() * w['puff'] * smooth(0, .05, p.x[:, 1] - p.x[:, 1].min())[:, None]
        if 'shorts' in w:
            for s in 'lr':
                a, b = J[ix['thigh_' + s]], J[ix['calf_' + s]]; m = (p.x[:, 0] > 0) == (a[0] > 0); t = ((p.x - a) @ (b - a)) / ((b - a) @ (b - a)); ax = a + t[:, None] * (b - a); r = p.x - ax; q = smooth(.12, .9, t) * w['loose'] * m; inner = np.sign(-a[0]) * r[:, 0] > 0; p.x += r * (q * np.where(inner, .35, 1))[:, None]
            e = p.clip(p.x[:, 1] - (knee + w['shorts'])); 'hang' in w or p.hem(e, lambda x: np.tile([0., 1, 0], (len(x), 1)), .024, .0025, True)
        for key, turn in (('rolled', True), ('short', False)):
            if key in w:
                for s in 'lr':
                    a, b, h = J[ix['upperarm_' + s]], J[ix['lowerarm_' + s]], J[ix['hand_' + s]]; o, e2 = (b, h) if key == 'rolled' else (a, b); L = np.linalg.norm(e2 - o); d = (e2 - o) / L; arm = p.w[:, [ix[q + s] for q in ('upperarm_', 'lowerarm_', 'hand_', 'forearm_', 'shoulder_')]].sum(1) > .35; t = (p.x - o) @ d
                    if key == 'rolled': q = smooth(-.02, .06, t) * arm; ax = o + t[:, None] * d; p.x += (p.x - ax) * (q * .13)[:, None]
                    e = p.clip(np.where(arm, w[key] * L - t, .1)); 'hang' in w and 'cuff' not in w['hang'] or p.hem(e, lambda x: np.tile(-d, (len(x), 1)), .034 if turn else .015, .0042, turn)
        P.append(p); dele |= set(g['dele'].tolist())
    if any('hang' in w for w in c['wear']):   # cloth that hangs: trousers first, then what falls over them
        import drape as dr
        if dr.MOVES.exists():
            R_, P_ = dr.stance(S); a_, _, bf = join(None, mh.BODY[:, :, 0], mh.BT, mh.BODY[:, :, 1]); bw_ = twist(mh.BW[a_], S.X[a_], J).astype(np.float64); bx = dr.placed(S, S.X[a_], bw_, R_, P_)[0]; body = [(bx, raster.normals(np.stack([np.bincount(a_, bx[:, k], len(S.X)) / np.maximum(np.bincount(a_, None, len(S.X)), 1) for k in range(3)], 1), a_[bf])[a_], bw_)]
            for w, p in sorted(zip(c['wear'], P), key=lambda q: dict(shoe=0, legs=1, skirt=1).get((q[0].get('hang') or {}).get('kind', 'shoe' if q[0]['cls'] == 3 else 'top'), 2)):
                if 'hang' in w: body.append(dr.drape(S, p, body, R_, P_, body, w['hang']['kind'], w['hang']))
                elif w['cls'] == 3 or w.get('part') == 'bottom': u_ = np.unique(p.f); wx = p.w[u_].astype(np.float64); wx /= wx.sum(1, keepdims=True); body.append((dr.placed(S, p.x[u_], wx, R_, P_)[0], p.normals()[u_], wx))
    if len(P) > 1 and c['wear'][1].get('part') == 'bottom' and 'short' not in c['wear'][0]:   # trousers do not reach up under a loose shirt farther than one can see
        t_, b_ = P[0], P[1]; scene(t_.x[t_.f]); o_ = np.minimum(away(b_.x, b_.normals(), -.012, .08), away(b_.x, b_.normals(), -.03, .08) * 1.0); hem = np.percentile(t_.x[t_.w[:, [ix[q + s] for q in ('upperarm_', 'lowerarm_', 'hand_', 'forearm_', 'shoulder_') for s in 'lr']].sum(1) < .2, 1], .5); un = (o_ < .06) & (b_.x[:, 1] > hem + .095); b_.x -= b_.normals() * (.0045 * smooth(hem - .035, hem + .004, b_.x[:, 1]))[:, None]; b_.take(~un[b_.f].all(1))
    if 'cap' in c: P.append(cap(S, cls=1, k=.30, spec=dict(paint='cap', base=c['cap'][0], trim=c['cap'][1], rough=.9), bud=(680, 150, 44), dir=None))
    if 'cap' in c: v_ = P[-1].uv[:, 1]; P[-1].imp = 1. + 11 * ((v_ > .29) & (v_ < .48))   # where crown and brim meet no gap may open
    if 'hood' in c: P.append(hood(S, P[0], cls=1, k=.22, spec=dict(paint='sweat', base=c['hood'], heather=.6, rough=.95), bud=(420, 140, 40), dir=None))
    # hair
    h = c['hair']
    if 'g' in h:
        g = mh.garment(*h['g']); p = cloth(g, S, 'hair', cls=4, k=h.get('k', .27), spec=h, bud=h['bud'], dir=g['dir']); keep_ = main(p, .5 if h.get('afro') else .05) if 'locks' in h else None; p.take(keep_) if keep_ is not None else None; p.widen() if not h.get('afro') else None; nq_ = p.normals()[p.f].mean(1); lowq = p.x[p.f][:, :, 1].mean(1) < J[ix['head'], 1]; nq_ *= np.where(((p.x[p.f].mean(1) - [0, 0, J[ix['head'], 2] + .02]) * nq_ * [1, 0, 1]).sum(1) < 0, -1., 1.)[:, None]; p.take(~((np.abs(nq_[:, 1]) > .62) & lowq)) if h.get('open') else None; p.clip(np.where((p.x[:, 1] < J[ix['head'], 1] + .01) & (p.x[:, 2] > J[ix['head'], 2] + .01), np.abs(p.x[:, 0]) - h['open'], .1)) if h.get('open') else None; hw = np.zeros(NBN, np.float32); hw[ix['head']] = 1; low = smooth(J[ix['head'], 1] - .10, J[ix['head'], 1] - .02, p.x[:, 1])[:, None]; p.w = p.w * (1 - low) + hw * low
        if h.get('under'):
            e = (S.eye[0] + S.eye[1]) / 2; back = np.clip((e[2] - p.x[:, 2]) / .16, 0, 1); p.clip(e[1] + .040 - .012 * back - p.x[:, 1]); p.x[:, [0, 2]] = p.x[:, [0, 2]]
        if h.get('cut'):   # a fringe that would hang over an eye is cut above the brows
            e = (S.eye[0] + S.eye[1]) / 2; q = p.x - e; front = smooth(-.045, -.015, q[:, 2]) * smooth(.075, .055, np.abs(q[:, 0])); p.clip(q[:, 1] - (h['cut'] + .010 * np.abs(q[:, 0]) / .05) * front - (-1. * (1 - front)))
        P.append(p)
    if h.get('locks', {}).get('temple'):   # short hair in front of the ear is only painted
        p = [z for z in P if z.cls == 4][0]; e = (S.eye[0] + S.eye[1]) / 2; q = p.x[p.f].mean(1) - e; p.take(~((q[:, 2] > -.080) & (q[:, 1] < .036) & (np.abs(q[:, 0]) > .045)))
    # the skin: what cloth covers goes
    a, b, F = join(None, mh.BODY[:, :, 0], mh.BT, mh.BODY[:, :, 1]); sk = Part('skin', S.X[a], mh.BT[b], np.unique(a, return_inverse=True)[1], F, twist(mh.BW[a], S.X[a], J), cls=0, k=.75, spec=dict(paint='skin'), bud=None, dir=None); sk.blink = (S.M(S.Vb) - S.X)[a]; sk.fear = (S.M(S.Vf) - S.X)[a]; sk.smile = (S.M(S.Vs) - S.X)[a]; sk.base = a
    if 'shell' in h:   # very short hair: a thin coat over the scalp
        e = (S.eye[0] + S.eye[1]) / 2; hd = sk.w[:, ix['head']] > .9; ears = np.zeros(len(a), bool); q = sk.x - e; line = np.where(q[:, 2] > -.035, .062, np.where(q[:, 2] > -.075, .062 - (-.035 - q[:, 2]) * 1.0, .02 - .055 * smooth(-.085, -.16, q[:, 2]))); d = q[:, 1] - line; d[~hd] = -.1; keep = (d[F] > -.02).all(1); import copy; p = copy.deepcopy(sk); p.name = 'hair'; p.cls = 4; p.k = .30; p.spec = dict(h, paint='shell'); p.bud = h['bud']; d2 = d.copy(); p.take(keep); d2 = d2[np.unique(F[keep])]; n = p.normals(); d2 = np.minimum(d2, .05); p.x += n * (h['shell'] * smooth(.002, .040, d2) + .0006)[:, None]; p.d2 = d2; rounder(p); d2 = p.d2; p.edge = None; p.wet = smooth(.0, .034, d2); S.fade = np.zeros(len(mh.BV)); np.maximum.at(S.fade, a, smooth(-(.007 + .027 * smooth(-.03, -.07, q[:, 2])), .012, d) * hd); p.wet = smooth(.0, .034, d2); p.clip(d2 + .002); p.edge = p.wet.copy(); q_ = p.pieces(p.pid); n_ = np.bincount(q_[p.f[:, 0]]); k_ = n_[q_[p.f[:, 0]]] > 60; e_ = p.edge; u_ = np.unique(p.f[k_]); p.take(k_); p.edge = e_[u_]; p.wet[:] = 0; P.append(p)
    [even_rims(p) for p in P if p.cls == 1 and p.spec.get('paint') in RIMS]; occl = [p for p in P if p.cls in (1, 2, 3)]; scene(np.concatenate([p.x[p.f] for p in occl])); n = sk.normals(); out = away(sk.x, n, -.006, .09); out2 = away(sk.x, n, -.016, .09); tr = cKDTree(np.concatenate([p.x[np.unique(p.f)] for p in occl])); cd = tr.query(sk.x)[0]; d = np.zeros(len(sk.x), bool); d[np.isin(a, list(dele))] = True; hid = (d & ((out < .089) | (cd < .035))) | (out < .030) | (out2 < .034); foot = sk.w[:, [ix[q + s] for q in ('foot_', 'ball_') for s in 'lr']].sum(1) > .5; hid |= foot & (sk.x[:, 1] < .075); hid[sk.w[:, ix['head']] > .5] = False; ar_ = sk.w[:, [ix[q + s] for q in ('lowerarm_', 'forearm_', 'upperarm_') for s in 'lr']].sum(1) > .5; rm_ = [rimpoints(p) for p in P if p.cls == 1]; rd_ = cKDTree(np.concatenate(rm_)).query(sk.x)[0]; hid[ar_ & (rd_ < .042)] = False; in_ = one_pid(sk, (smooth(.004, .016, rd_) * .0065 + smooth(.007, .024, rd_) * np.where(sk.w[:, [ix['upperarm_l'], ix['upperarm_r']]].sum(1) > .5, .011, .002)) * ar_ * (out < .06)); sk.x = sk.x - sk.normals() * in_[:, None]   # a bent elbow draws the lower arm out of its sleeve: some more skin stays under the cuff, drawn in a little so that it does not come through the sleeve
    if (c['wear'][0].get('hang') or {}).get('collar') and not c['wear'][0]['hang'].get('tuck'):   # between the tails of a shirt one sees what is worn below it
        lo_ = np.percentile(P[0].x[np.unique(P[0].f)][:, 1], 1); wb = P[1].x[np.unique(P[1].f)]; wb = wb[(np.abs(wb[:, 0]) < .05) & (wb[:, 2] > J[ix['spine_01'], 2] + .02)][:, 1].max(); S.below = (wb - .006, lo_ + .19, c['wear'][0].get('below', c['wear'][0]['base'])); hid[(np.abs(sk.x[:, 0]) < .085) & (sk.x[:, 1] > S.below[0]) & (sk.x[:, 1] < S.below[1]) & (sk.x[:, 2] > J[ix['spine_01'], 2] + .02)] = False
    for w in c['wear']:   # under a skirt the legs begin a little above the hem
        if w['paint'] in ('floral', 'wool'): q_ = [p for p in P if p.name == w['paint']][0]; lo_ = np.percentile(q_.x[np.unique(q_.f)][:, 1], 2); hid |= (sk.x[:, 1] > lo_ + (.20 if w['paint'] == 'floral' else .10)) & (sk.x[:, 1] < J[ix['thigh_l'], 1] + .1) & (sk.w[:, [ix[z + s] for z in ('thigh_', 'calf_') for s in 'lr'] + [ix['pelvis']]].sum(1) > .6)
    k = ~hid[F].all(1); v = np.zeros(len(a), bool); v[F[k].ravel()] = True; k = v[F].any(1) & ~(hid[F].all(1) & (out[F] < .022).all(1)) if False else k; nb = sk.base; sk.take(k); u = np.unique(F[k]); sk.base = nb[u]
    q = sk.x; e = (S.eye[0] + S.eye[1]) / 2; hd = sk.w[:, ix['head']]; face = hd * smooth(-.075, -.03, q[:, 2] - e[2]) * smooth(.075, .055, q[:, 1] - e[1]); eyes = np.minimum(*[np.linalg.norm(q - z, axis=1) for z in S.eye]); sk.imp = 1 + 5 * face + 14 * hd * smooth(.024, .016, eyes); mouth = S.X[LIPS].mean(0); sk.imp += 13 * hd * smooth(.040, .022, np.linalg.norm((q - mouth) * [1, 1.3, .8], axis=1)); hands = sk.w[:, [i for i, b in enumerate(B) if any(z in b for z in ('hand', 'thumb', 'index', 'middle', 'ring', 'pinky'))]].sum(1); sk.imp += 1.1 * hands
    mix_ = 1 - sk.w.max(1); sk.imp *= 1 + .8 * smooth(.1, .45, mix_); hid2 = smooth(.0, -.012, q[:, 1] - 0)
    # inside the mouth little counts; the line where the lips meet and its corners count most: nothing may open there
    q0 = S.M(S.V0)[sk.base]; m0 = S.M(S.V0)[LIPS].mean(0); sk.x = q0; nn = sk.normals(); sk.x = q; scene(q0[sk.f][(hd[sk.f] > .9).all(1)]); deep = np.isin(sk.base, INNER); pull_ = (deep * smooth(.003, .014, m0[2] - q0[:, 2]))[:, None]; one_p = np.zeros(int(sk.pid.max()) + 1); np.maximum.at(one_p, sk.pid, pull_[:, 0]); pull_ = one_p[sk.pid][:, None]; sk.x = sk.x + (mouth - sk.x) * np.array([.22, .05, 0]) * pull_ - [0, 0, .003] * pull_; q = sk.x; sk.imp0 = sk.imp.copy(); sk.imp0[deep] = .12; sk.imp += 44 * hd * smooth(.0255, .0205, eyes); sk.imp[deep] = .12; lip_ = np.isin(sk.base, LIPS); near_ = cKDTree(q[lip_]).query(q)[0] < .004; meet = near_ & ~deep & (away(q0, nn, .0008, .02) < .010); cx = np.abs(q[:, 0] - mouth[0]); far_ = near_ & (cx > np.percentile(cx[lip_], 93)); sk.imp[meet | far_] = 34; cor_ = [q[lip_][np.argmax(q[lip_][:, 0])], q[lip_][np.argmin(q[lip_][:, 0])]]; sk.lock = np.minimum(*[np.linalg.norm(q - z, axis=1) for z in cor_]) < .0062;   # the corners of the mouth keep every point: there a coarse shape would tear open
    S.deep = None; sk.deep = deep.astype(float)
    ear = hd * smooth(.058, .068, np.abs(q[:, 0])) * smooth(.045, .02, np.abs(q[:, 1] - e[1] + .02)) * smooth(.02, .05, e[2] - q[:, 2]); sk.imp += 2.5 * ear; tip = q[(hd > .9)][np.argmax(q[hd > .9][:, 2])]; nose = smooth(.030, .008, np.linalg.norm(q - tip, axis=1)); sk.imp += 15 * nose; sk.thick = np.clip(.10 + .85 * ear + .45 * nose + .35 * hands, 0, 1) * (1 - deep); S.tip, S.mouth, S.earmask = tip, mouth, ear; bare = sk.x[:, 1] < knee; sk.bud = (3700 + int(min(1500, len(sk.f) * .045)) - 100 * ('shell' in h), 860, 290); P.insert(0, sk); S.skin = sk
    if 'cap' in c: top_ = q[:, 1] > e[1] + .050 - .016 * np.clip((e[2] - q[:, 2]) / .16, 0, 1) ** 1.5; keep = ~(top_[sk.f].all(1) & (hd[sk.f] > .9).all(1)); u0 = np.unique(sk.f[keep]); [setattr(sk, z, getattr(sk, z)[u0]) for z in ('base', 'deep', 'imp0', 'lock')]; sk.take(keep)
    for p in [z for z in P if z.cls == 4 and ('g' in c['hair'] or 'locks' in c['hair'])]:   # which way the strands run on the shape of the hair, and the smooth way out by which light falls on it and on its cards
        import locks as lk; X_, N_, D_, _, T_, _ = lk.surface(S, p); L_ = lk.even(S, X_, N_, T_, e); g_, j_ = T_.query(p.x, k=8); q_ = 1 / (g_ + .001); n_ = p.normals(); p.flow = unit_((D_[j_] * q_[:, :, None]).sum(1)); p.nfix = unit_(unit_((L_[j_] * q_[:, :, None]).sum(1)) * .75 + n_ * np.where((n_ * L_[j_[:, 0]]).sum(1) < 0, -.25, .25)[:, None]); S.flow = (X_, D_)
    if c.get('glasses'): P.append(glasses(S, cls=3, k=.02, spec=dict(paint='wire', base=c['glasses']), bud=(330, 90, 0), dir=None))
    if 'locks' in h:   # the cards; under all hair the scalp has the color of the hair, drawn along the way it runs; the shape itself lies a little deeper than its cards
        base = [p for p in P if p.cls == 4][0]; P.append((lk.curls if h.get('afro') or 'shell' in h else lk.locks)(S, base, **h['locks'])); scene(base.x[base.f]); u_ = away(sk.x, sk.normals(), -.002, .045); eyes_ = np.minimum(*[np.linalg.norm(sk.x - z, axis=1) for z in S.eye]); k_ = smooth(.036, .018, u_) * (sk.w[:, ix['head']] > .5) * np.maximum(smooth(-.020, -.045, sk.x[:, 2] - e[2]), smooth(.050, .062, sk.x[:, 1] - e[1])) * (eyes_ > .028) * np.maximum(smooth(-.050, -.030, sk.x[:, 1] - e[1]), smooth(-.100, -.118, sk.x[:, 2] - e[2])); ex_ = sk.x - e; er_ = smooth(.060, .067, np.abs(ex_[:, 0])) * smooth(.052, .034, np.abs(ex_[:, 1] + .02)) * smooth(-.074, -.082, ex_[:, 2]); k_ = np.maximum(k_, .96 * smooth(-.040, -.054, ex_[:, 2]) * smooth(-.034, -.014, ex_[:, 1]) * smooth(.046, .054, np.abs(ex_[:, 0])) * (1 - er_) * (ex_[:, 2] > -.105) * (sk.w[:, ix['head']] > .5)) if h['locks'].get('temple') else k_; g_, j_ = cKDTree(sk.x).query(sk.x, k=24);   # short hair in front of the ear is only painted
        q_ = np.exp(-(g_ / .006) ** 2); S.scalp = np.clip((k_[j_] * q_).sum(1) / q_.sum(1) * 1.2, 0, 1) * (eyes_ > .024); on_ = (k_[j_] * q_).sum(1) / q_.sum(1) > .5; hd_ = sk.w[:, ix['head']] > .5; S.hairedge = np.where(on_, cKDTree(sk.x[~on_ & hd_]).query(sk.x)[0], -cKDTree(sk.x[on_]).query(sk.x)[0]) - .003; g_, j_ = cKDTree(S.flow[0]).query(sk.x, k=6); S.scalpway = unit_(S.flow[1][j_].sum(1)); g_, j_ = cKDTree(sk.x).query(sk.x, k=90); q_ = np.exp(-(g_ / .010) ** 2); in_ = smooth(.80, .985, (k_[j_] * q_).sum(1) / q_.sum(1)); low_ = np.zeros(int(sk.pid.max()) + 1); np.maximum.at(low_, sk.pid, in_); sk.x = sk.x - sk.normals() * (.0055 * low_[sk.pid])[:, None]
        bn = base.normals(); bn *= np.where(((base.x - [0, S.eye[0][1] + .02, S.eye[0][2] - .085]) * bn).sum(1) < 0, -1., 1.)[:, None]; bd = cKDTree(sk.x).query(base.x)[0]; base.x = base.x - bn * (np.minimum(h.get('sink', .0018), np.maximum(bd - .0025, 0)))[:, None]
    if hasattr(S, 'fade'): S.scalp = S.fade[sk.base] * (np.minimum(*[np.linalg.norm(sk.x - z, axis=1) for z in S.eye]) > .028)
    # what swings: long hair and wide skirts lag behind the body
    for p in P:
        if p.cls == 4: p.thick = smooth(J[ix['head'], 1] + .02, J[ix['head'], 1] - .22, p.x[:, 1]) * (1. if c['name'] in ('jogger', 'longhair') else .45); p.thick = np.maximum(p.thick, .30 * p.tip ** 2) if p.name == 'locks' and not h.get('afro') else p.thick; p.wet = p.tone.copy() if p.name == 'locks' else np.full(len(p.x), .5)
        elif p.name in ('floral', 'wool'): y1 = J[ix['thigh_l'], 1]; lo = p.x[:, 1].min(); p.thick = smooth(y1 - .02, lo, p.x[:, 1]) * (1. if p.name == 'floral' else .25) * (p.w[:, ix['spine_03']] < .1)
        elif p.cls in (1, 2, 3): p.thick[:] = 0
    # eyes, lashes, teeth
    g = mh.garment(mh.SYS / 'eyes/low-poly'); p = cloth(g, S, 'eyes', cls=5, k=.10, spec=dict(paint='eye'), bud=(130, 56, 0), dir=g['dir']); side = p.x[:, 0] > 0; p.w[:] = 0; p.w[side, ix['eye_l']] = 1; p.w[~side, ix['eye_r']] = 1; p.blink[:] = 0; p.fear[:] = 0; p.smile[:] = 0; c0 = np.where(side[:, None], S.eye[0], S.eye[1]); fr = (p.x - c0)[:, 2] > -.35 * S.eyeR; p.take(fr[p.f].all(1)); P.append(p); p.wet[:] = 1
    g = mh.garment(mh.SYS / 'eyelashes' / c['lash']); p = cloth(g, S, 'lash', cls=6, k=.10, spec=dict(paint='lash'), bud=(150, 0, 0), dir=g['dir']); hw = np.zeros(NBN, np.float32); hw[ix['head']] = 1; p.w[:] = hw; q2 = p.pieces(p.pid); import copy as cp; S0 = cp.copy(S); S0.V = S.V0; y0_ = cloth(g, S0, 'lash', cls=6, k=.10, spec={}, bud=None, dir=None).x[:, 1]; ey = np.where(p.x[:, 0] > 0, S.eye[0][1], S.eye[1][1]); upq = np.array([y0_[q2 == i].mean() - ey[q2 == i].mean() for i in range(q2.max() + 1)]) > 0; kk = upq[q2[p.f[:, 0]]] if .2 < upq[q2[p.f[:, 0]]].mean() < .8 else (y0_[p.f].mean(1) - ey[p.f[:, 0]]) > .0005; p.take(kk); P.append(p)
    te = np.concatenate([G('helper-upper-teeth'), G('helper-lower-teeth')]); isT = np.zeros(len(S.X), bool); isT[te] = True; tf = mh.BF[isT[mh.BF[:, :, 0]].all(1)]; a, b, F = join(None, tf[:, :, 0], mh.BT, tf[:, :, 1]); p = Part('teeth', S.X[a], mh.BT[b], np.unique(a, return_inverse=True)[1], F, twist(mh.BW[a], S.X[a], J), cls=7, k=.05, spec=dict(paint='teeth'), bud=(192, 0, 0), dir=None); p.w[:] = hw; p.tid = a; p.fear = (S.M(S.Vf) - S.X)[a]; tc = p.x.mean(0); p.x = tc + (p.x - tc) * [.76, .92, .84]; p.x[:, 2] += min(S.X[LIPS][:, 2].mean() - .0115 - p.x[:, 2].max(), -.006); low_ = np.isin(p.tid, G('helper-lower-teeth')); lp = LIPS[S.X[LIPS][:, 1] < S.X[LIPS][:, 1].mean() - .003]; p.fear = np.where(low_[:, None], (S.M(S.Vf) - S.X)[lp].mean(0) * .98, 0.); P.append(p)
    # how far the lids leave each eye open: two curves an eye (height over width, one = the radius of the ball), for the shade under the lid, the wet line and the point of light
    f0_ = sk.f[(sk.w[sk.f][:, :, ix['head']] > .5).all(1) & (np.minimum(*[np.linalg.norm(sk.x[sk.f].mean(1) - z, axis=1) for z in S.eye]) < .03)]; scene(sk.x[f0_]); S.lids = []
    for E in S.eye:
        gx, gy = np.meshgrid(np.linspace(-.95, .95, 77), np.linspace(-.9, .9, 145)); zz = np.sqrt(np.maximum(1 - gx ** 2 - gy ** 2, 0)); ok_ = zz > .15; P_ = E + S.eyeR * 1.012 * np.stack([gx, gy, zz], 2)[ok_]; op = np.zeros(gx.shape, bool); op[ok_] = away(P_, np.tile([0, 0, 1.], (len(P_), 1)), .0002, .02) > .0199; import cv2; n_, lab = cv2.connectedComponents(op.astype(np.uint8), connectivity=4); mid_ = np.where(op, np.hypot(gx, gy + .15), 9.); op = lab == lab.ravel()[np.argmin(mid_)]; col = [(gx[0, i], gy[op[:, i], 0]) for i in range(77) if op[:, i].sum() > 2]; X_ = np.array([q[0] for q in col]); wt = np.array([np.ptp(q[1]) for q in col]); S.lids += [np.polyfit(X_, [q[1].max() for q in col], 2, w=wt).tolist(), np.polyfit(X_, [q[1].min() for q in col], 2, w=wt).tolist()]
    if c.get('prop'): import poses; P.append(poses.thing(S, c['prop']))
    # occlusion for every point
    for p in P: p.n = p.normals() if not hasattr(p, 'nfix') else p.nfix
    solid = [p for p in P if p.cls not in (4, 5, 6) and p.name != 'prop']; hairp = [p for p in P if p.cls == 4 and p.name != 'locks']; scene(np.concatenate([p.x[p.f] for p in solid])); at_ = lambda p: p.free if p.name == 'locks' else p.x; bareao = [occ(at_(p), p.n) for p in P]; scene(np.concatenate([p.x[p.f] for p in solid + hairp])); full = [occ(at_(p), p.n) for p in P]
    for p, a, b in zip(P, bareao, full): p.ao = .55 * a + .45 * b if p.cls != 4 else .25 + .75 * (.4 * a + .6 * b)
    for p in P:
        if p.name == 'skin': p.ao = np.maximum(p.ao, .70 * smooth(.0008, .0035, np.linalg.norm(p.blink, axis=1)))   # a lid is folded away while the eye is open: shut, it lies in the light
        if p.name == 'teeth': p.ao[:] = np.maximum(p.ao, .42)
        if p.name == 'prop': p.ao[:] = 1.; p.lod = [p.f, fewer(p, [min(len(p.f), 44)])[0], p.f[:0]]; continue
        if p.name == 'locks': p.wet = np.clip(p.wet * (.88 + .12 * smooth(0, .35, p.tip)), 0, 1); p.ao = np.maximum(p.ao, .52); p.lod = [p.f, p.f[p.first % 6 == 0], p.f[:0]]; continue   # how light each lock is: its own tone, how deep it lies, darker at the root
        p.lod = fewer(p, [min(b, len(p.f)) for b in p.bud], p.name == 'skin')
        if p.cls == 1 and p.spec.get('paint') in RIMS: p.lock = keep_rims(p); p.lod[0] = fewer(p, [min(p.bud[0], len(p.f))], True)[0]
        if p.name == 'skin':   # near by half of the skin's triangles belong to the head: a mouth and a nose need them, a shin does not
            hv, im_, lo, hi = p.w[:, ix['head']] > .5, p.imp, .05, 80.
            for _ in range(7):
                kf = np.sqrt(lo * hi); p.imp = im_ * np.where(hv, kf, 1.); r_ = fewer(p, [p.bud[0]], True)[0]; many = (hv[r_].sum(1) > 1).sum() > (2050 if 'cap' in c else 2300); lo, hi = (lo, kf) if many else (kf, hi)
            p.lod[0] = r_; p.imp = im_
        if p.name == 'skin': p.outer = p.f[(p.deep[p.f] < .5).all(1)]; p.lod[1] = coarse(p, p.bud[1], 1)   # from a few meters on nobody looks into a mouth: without its dark inside no smudge shows on a coarse face
        if p.bud[2] and p.cls != 4: p.lod[2] = coarse(p, p.bud[2], 2)
        for i, b in enumerate(p.bud):   # what cannot get any simpler: the smallest pieces go, of cloth and hair never the main one
            f = p.lod[i]
            if len(f) > b * 1.15 + 4:
                q = p.pieces(p.loose if i == 2 and sewn(p) else p.pid); A = np.linalg.norm(np.cross(p.x[f[:, 1]] - p.x[f[:, 0]], p.x[f[:, 2]] - p.x[f[:, 0]]), axis=1); k = q[f[:, 0]]; area = np.bincount(k, A); cnt = np.bincount(k); ok = np.zeros(len(area), bool)
                if p.cls == 3: o = np.argsort(-area / np.maximum(cnt, 1)); s = np.cumsum(cnt[o]); ok[o[s <= max(b, cnt[o[0]])]] = True
                else: o = np.argsort(-area); s = np.cumsum(cnt[o]); had = np.cumsum(area[o]) / area.sum(); ok[o[(s <= b) | (np.r_[0, had[:-1]] < .6)]] = True
                p.lod[i] = f[ok[k]]
    for i, most in zip((1, 2), MOST[c['name']]):   # a person far away never costs more than this: first locks go, then the skin gets coarser
        n = lambda: sum(len(p.lod[i]) for p in P) - most
        for p in P:
            if i == 1 and p.name == 'locks' and n() > 0: r_ = p.first[p.first % 6 == 0]; u_, c_ = np.unique(r_, return_counts=True); drop = u_[np.cumsum(c_) - c_ < n()]; p.lod[1] = p.f[(p.first % 6 == 0) & ~np.isin(p.first, drop)]
        for _ in range(3):
            if n() > 0: P[0].lod[i] = coarse(P[0], len(P[0].lod[i]) - n() - 1, i)
    unroll(P); far(P); flaps(P); S.P = P; return S
def get(c, force=False):
    src = b''.join((pathlib.Path(__file__).parent / f).read_bytes() for f in ('mh.py', 'parts.py', 'assemble.py', 'locks.py', 'drape.py', 'tools.c')) + repr({k: v for k, v in c.items()}).encode(); f = pathlib.Path(os.environ.get('PEOPLE_CACHE', '/tmp/people/cache')) / f"{c['name']}-{hashlib.md5(src).hexdigest()[:10]}.pkl"; f.parent.mkdir(parents=True, exist_ok=True)
    if f.exists() and not force: return pickle.load(open(f, 'rb'))
    t = time.time(); S = build(c); S.M = None; S.tree = None; [o.unlink() for o in f.parent.glob(c['name'] + '-*.pkl')]; pickle.dump(S, open(f, 'wb')); print(f"{c['name']:12s} {time.time() - t:5.1f} s  height {S.height:.2f}  " + '  '.join(f"{p.name} {len(p.f)}>" + '/'.join(str(len(l)) for l in p.lod) for p in S.P), ' = ' + '/'.join(str(sum(len(p.lod[i]) for p in S.P)) for i in range(3)), flush=True); return S
if __name__ == '__main__':
    for c in CAST:
        if len(sys.argv) < 2 or c['name'] in sys.argv[1:]: get(c)
