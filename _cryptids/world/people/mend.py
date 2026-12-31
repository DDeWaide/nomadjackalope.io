"""Small things put right after everything is fitted, just before the file is written (write.py, pack). Only places, bones and triangles change, never where something lies in the picture.
   joints: a knee and a hip bend at one place, not over a hand's breadth, or a leg that is bent far looks like a hose
   belly: under a shirt that rides up, on somebody who lies or is held, there is skin and no hole: a band of it from the hips to the ribs, a little under the body's own surface
   tufts: a tuft of hair that stands alone beside the hairline is a black dot on the skin: it goes
   seat: tight curls grow out of the hair below them, none hangs in the air over it
   hands: near by a hand has some 690 triangles, so that every finger is round and has its knuckles; all else stays as it was"""
import numpy as np
from parts import *
from scipy.spatial import cKDTree
def smooth_(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def joints(S, skirts):
    for p in S.P:
        if p.cls > 2: continue
        w = p.w.astype(np.float64)
        for s in 'lr':
            t, c = ix['thigh_' + s], ix['calf_' + s]; both = w[:, t] + w[:, c]; m = both > .02
            if p.name not in skirts: k = np.where(m, w[:, c] / np.maximum(both, 1e-6), 0); k = smooth_(.13, .87, k); w[m, c] = (both * k)[m]; w[m, t] = (both * (1 - k))[m]
            h = ix['pelvis']; both = w[:, t] + w[:, h]; m = (both > .02) & (w[:, c] < .02)
            if p.name not in skirts: k = np.where(m, w[:, t] / np.maximum(both, 1e-6), 0); k = smooth_(.08, .92, k); w[m, t] = (both * k)[m]; w[m, h] = (both * (1 - k))[m]
        p.w = w.astype(np.float32)
def belly(S, na=28, ny=6):
    import mh   # the whole body, also what lies under the clothes
    sk = S.skin; J = S.J; y0, y1 = J[ix['pelvis'], 1] - .035, J[ix['spine_02'], 1] + .02; X = S.X[:mh.NB]; W = np.zeros((mh.NB, NBN)); W[:, :mh.BW.shape[1]] = mh.BW[:mh.NB]; k_ = W[:, [i for i, b in enumerate(B) if any(q in b for q in ('upperarm', 'lowerarm', 'hand', 'forearm', 'shoulder', 'index', 'middle', 'ring', 'pinky', 'thumb'))]].sum(1) < .15; X = X[k_]; W = W[k_]; zc = J[ix['spine_01'], 2]
    ys = np.linspace(y0, y1, ny); ang = np.arange(na) / na * 2 * np.pi; P = np.zeros((ny, na, 3)); D = np.c_[np.sin(ang), np.cos(ang)]
    for j, y in enumerate(ys):
        m = np.abs(X[:, 1] - y) < .022; q = X[m][:, [0, 2]] - [0, zc]; a = np.arctan2(q[:, 0], q[:, 1]); r = np.linalg.norm(q, axis=1); R = np.zeros(na)
        for i, t in enumerate(ang): d = np.abs((a - t + np.pi) % (2 * np.pi) - np.pi); k = d < .16; R[i] = np.median(r[k]) if k.sum() > 1 else np.nan
        ok = ~np.isnan(R); R = np.interp(np.arange(na), np.nonzero(ok)[0], R[ok], period=na); R = R - .009 - .010 * (1 - j / (ny - 1)); P[j] = np.c_[D[:, 0] * R, np.full(na, y), D[:, 1] * R + zc]
    P = P.reshape(-1, 3); n = np.c_[np.repeat(D[None], ny, 0).reshape(-1, 2)[:, 0], np.zeros(len(P)), np.repeat(D[None], ny, 0).reshape(-1, 2)[:, 1]]; k = cKDTree(X).query(P, k=6)[1]; w = W[k].mean(1); keep = [ix[b] for b in ('pelvis', 'spine_01', 'spine_02', 'spine_03')]; v = np.zeros_like(w); v[:, keep] = w[:, keep]; v[:, ix['pelvis']] += w.sum(1) - v.sum(1); w = v / v.sum(1, keepdims=True)   # the trousers go with the hips there, not with the thighs
    # its color: a place on the neck that is painted
    nk = np.nonzero((np.abs(sk.x[:, 1] - (J[ix['neck_01'], 1] + .01)) < .02) & (sk.x[:, 2] > J[ix['neck_01'], 2]) & np.isin(np.arange(len(sk.x)), sk.lod[0]))[0]; at = np.median(sk.at[nk], 0) if len(nk) else sk.at[sk.lod[0][0, 0]]; at = sk.at[nk[np.argmin(np.linalg.norm(sk.at[nk] - at, axis=1))]] if len(nk) else at
    N = len(P); f = []
    for j in range(ny - 1):
        for i in range(na): a, b = j * na + i, j * na + (i + 1) % na; f += [(a, b, a + na), (b, b + na, a + na)]
    f = np.array(f); g = np.cross(P[f[:, 1]] - P[f[:, 0]], P[f[:, 2]] - P[f[:, 0]]); f = f if (g * n[f[:, 0]]).sum() > 0 else f[:, ::-1]; f2 = []
    for j in range(0, ny - 1, 5):
        for i in range(0, na, 2): a, b = j * na + i, j * na + (i + 2) % na; c = min(j + 5, ny - 1) * na; f2 += [(a, b, c + i), (b, c + (i + 2) % na, c + i)]
    f2 = np.array(f2); g = np.cross(P[f2[:, 1]] - P[f2[:, 0]], P[f2[:, 2]] - P[f2[:, 0]]); f2 = f2 if (g * n[f2[:, 0]]).sum() > 0 else f2[:, ::-1]
    p = type('Band', (), {})(); p.name = 'belly'; p.cls = 0; p.x = P; p.n = n; p.tan = np.c_[n[:, 2], np.zeros(N), -n[:, 0]]; p.tw = np.ones(N); p.at = np.tile(at, (N, 1)); p.w = w.astype(np.float32); p.spec = {}; p.pid = np.arange(N); p.f = f; p.rects = []
    for q in ('wet', 'thick', 'fear', 'blink', 'smile'): setattr(p, q, np.zeros((N,) + getattr(sk, q).shape[1:], np.float32))
    p.thick[:] = .25   # skin without any light behind it is drawn as the inside of a mouth: a dark red gap at the waist
    p.lod = [f, f2, f[:0]]; S.P.append(p); return len(f)
def tufts(S):
    out = 0
    for p in S.P:
        if p.name != 'locks' or not hasattr(S, 'scalp'): continue
        sk = S.skin; tr = cKDTree(sk.x)
        for i in (0, 1):
            f = p.lod[i]
            if not len(f): continue
            # cards: triangles that share corners
            import scipy.sparse as sp, scipy.sparse.csgraph as cg; n = len(p.x); c = cg.connected_components(sp.coo_matrix((np.ones(len(f) * 2), (np.r_[f[:, 0], f[:, 1]], np.r_[f[:, 1], f[:, 2]])), (n, n)), False)[1]; L = c[f[:, 0]]; ids, inv = np.unique(L, return_inverse=True); mid = np.stack([np.bincount(inv, p.x[f].mean(1)[:, k]) / np.bincount(inv) for k in range(3)], 1); d, j = tr.query(mid); hair = S.scalp[j] if S.scalp.ndim == 1 else S.scalp[j].max(1); near = cKDTree(mid).query(mid, k=min(5, len(mid)))[0][:, -1]; med = np.median(near); bad = (near > 1.55 * med) & (hair < .45)
            if S.c['name'] in ('dress', 'hoodie', 'bigman'): p.lod[i] = f[~bad[inv]]; out += int(bad.sum())
    return out
def hands(S, most=1380, more=20.):
    """both hands together get so many triangles at the nearest level. Every point of that level outside of the hands stays, and none comes in"""
    sk = S.skin; hv = sk.w[:, [i for i, b in enumerate(B) if any(q in b for q in ('hand', 'index', 'middle', 'ring', 'pinky', 'thumb'))]].sum(1) > .5; old = sk.lod[0]; had = int(hv[old].all(1).sum())
    if had >= most: return had
    lock = np.zeros(len(sk.x), np.int8); u = np.unique(old); lock[u[~hv[u]]] = 1; was, imp = getattr(sk, 'lock', None), sk.imp; sk.lock = lock; sk.imp = imp * np.where(hv, more, 1.); sk.lod[0] = fewer(sk, [len(old) + most - had], True)[0]; sk.imp = imp; sk.lock = was; return int(hv[sk.lod[0]].all(1).sum())
def seat(S, deep=.18, grow=.0045):
    """tight curls (afro): the shape below them comes out a little, less toward the hairline, and each tuft sits in it: its middle no higher over the shape than a share of its own width. So one never looks through between them"""
    if not S.c['hair'].get('afro') or S.c['hair'].get('sink') is None: return 0, 0
    h = [p for p in S.P if p.name == 'hair']; l = [p for p in S.P if p.name == 'locks' and p.spec.get('paint') == 'curl']
    if not h or not l: return 0, 0
    h, l = h[0], l[0]; d = cKDTree(S.skin.x).query(h.x)[0]; h.x = h.x + h.n * (grow * smooth_(.006, .015, d))[:, None]; f = h.lod[0]; a, b, c = h.x[f[:, 0]], h.x[f[:, 1]], h.x[f[:, 2]]; g = np.cross(b - a, c - a); ar = np.linalg.norm(g, axis=1); R = np.random.default_rng(7); t = R.choice(len(f), 60000, p=ar / ar.sum()); u = R.random((60000, 2)); m = u.sum(1) > 1; u[m] = 1 - u[m]; X = a[t] + (b - a)[t] * u[:, :1] + (c - a)[t] * u[:, 1:]; N = (g / np.maximum(ar, 1e-12)[:, None])[t]
    q = l.x.reshape(-1, 4, 3); C = q.mean(1); w = np.linalg.norm(q[:, 1] - q[:, 0], axis=1); j = cKDTree(X).query(C)[1]; up = ((C - X[j]) * N[j]).sum(1); to = np.clip(up, -.10 * w, deep * w); q = q + (N[j] * (to - up)[:, None])[:, None]; l.x = q.reshape(-1, 3); d, k = cKDTree(S.skin.x).query(q.mean(1)); sc = S.scalp[k] if S.scalp.ndim == 1 else S.scalp[k].max(1); bad = (d < .012) & (sc < .65)   # a tuft at the hairline whose larger half lies on bare skin is a dark dot there: it goes
    for i in (0, 1): f = l.lod[i]; l.lod[i] = f[~bad[f[:, 0] // 4]] if len(f) else f
    return int((up > deep * w).sum()), int(bad.sum())
def mend(S, skirts=()): t = tufts(S); seat(S); joints(S, skirts); return 0 if S.c['name'] == 'dress' else belly(S), t

def teeth(p):
    """where along the row of teeth a point lies, in teeth (a gap at every whole number, one of them in the middle), an eighth of it, as the place on a cloth (aC): the shader draws the gaps"""
    x = p.x; a = np.arctan2(x[:, 0], x[:, 2] - (x[:, 2].max() - .030)); return np.c_[np.clip(a * .0275 / .0078, -9, 9) / 8, np.zeros(len(x))]
