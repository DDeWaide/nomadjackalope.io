"""Small things put right after everything is fitted, just before the file is written (write.py, pack). Only places, bones and triangles change, never where something lies in the picture.
   joints: a knee and a hip bend at one place, not over a hand's breadth, or a leg that is bent far looks like a hose
   belly: under a shirt that rides up, on somebody who lies or is held, there is skin and no hole: a band of it from the hips to the ribs, a little under the body's own surface
   tufts: a tuft of hair that stands alone beside the hairline is a black dot on the skin: it goes
   seat: tight curls grow out of the hair below them, none hangs in the air over it
   hands: near by a hand has some 690 triangles, so that every finger is round and has its knuckles; all else stays as it was
   faces: what a face does in fear (brows as one piece each, lids that slide over the ball, a mouth with teeth and a tongue), and the form from 7 m on, whose brows, lids, lips, straps and collars keep their points
   insteps: a foot or a sock in every shoe"""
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
    x = p.x; a = np.arctan2(x[:, 0], x[:, 2] - (x[:, 2].max() - .019)); return np.c_[np.clip(a * .0275 / .0078, -9, 9) / 8, np.zeros(len(x))]

# ---- faces ----
SCARE = {'mouth-open': .50, 'mouth-retraction': .42, 'mouth-upward-retraction': .42, 'mouth-depression': .12, 'mouth-part-later': .25, 'neck-platysma': .30, 'nose-left-dilatation': .8, 'nose-right-dilatation': .8}
def brows(S, X, full=1.75, lid=None):
    """how a frightened forehead moves, for points X: the whole brow goes up as one piece, its inner end highest, and both come closer together. Only the skin between brow and lid and the forehead above give way, so no brow gets thick or torn. lid: how far a point goes when the eye shuts: what belongs to the lid is left alone. full: the share (uFace.z) at which all of it is reached"""
    import mh
    g = mh.garment(mh.SYS / 'eyebrows' / S.c['brow']); v = (mh.fit(g, S.V) - [0, S.low, 0]) * .1; E = (S.eye[0] + S.eye[1]) / 2; ax = np.abs(v[:, 0] - E[0]); a0, a1 = np.percentile(ax, 4), np.percentile(ax, 96); bins = np.linspace(a0, a1, 8); mid = [(c, np.percentile(v[m, 1], 12), np.percentile(v[m, 1], 88)) for c, m in ((c, np.abs(ax - c) < .005) for c in bins) if m.sum() > 2]; mid = np.array(mid); q = X - E; x = np.abs(q[:, 0]); lo = np.interp(x, mid[:, 0], mid[:, 1]) - E[1] - .0015; hi = np.interp(x, mid[:, 0], mid[:, 2]) - E[1] + .0015
    t = np.clip((x - a0) / (a1 - a0), 0, 1); up = (.0100 * (1 - t) + .0052 * t + .0012 * np.sin(np.pi * t)) * smooth_(a1 + .022, a1, x); w = smooth_(np.minimum(lo - .0115, .0135), lo, q[:, 1]) * (1 - smooth_(hi + .002, hi + .034, q[:, 1])) * smooth_(-.045, -.025, q[:, 2]); inn = .0024 * (1 - smooth_(0, .45, t)) * smooth_(.0, .006, x)
    if lid is not None: w = w * (1 - smooth_(.0004, .0022, lid))
    return np.c_[-np.sign(q[:, 0]) * inn, up, -.0006 * np.ones(len(x))] * (w / full)[:, None]
def scared(S):
    """the face of fear, worked out anew: mouth and nose from the library's single movements, the lids as they were, the brows from brows(). Lashes and the lower teeth go along"""
    import mh, assemble as A
    sk = S.skin; old = sk.fear.copy(); d = lambda E: ((A.units(S.V, E) - S.V) * .1)[sk.base]; hd = (sk.w[:, ix['head']] > .3)[:, None]; E = (S.eye[0] + S.eye[1]) / 2; top = smooth_(-.030, -.020, sk.x[:, 1] - E[1])[:, None]
    mood = S.c.get('mood', {}); less = lambda K, k: A.both({z: -v * k for z, v in mood.items() if z in K}); sad = {**SCARE, **less(('mouth-corner-puller', 'mouth-compression', 'mouth-pursing'), .9)}   # who smiles at rest does not smile at this
    lid = d({**{f'eye-{s}-opened-up': 1. for s in ('left', 'right')}, **less(('eye-slit', 'eye-left-slit'), .5)}) * 1.75
    for z in S.eye:   # a lid slides up over the ball: it keeps its distance from it, or one would see its dark inside
        q = sk.x - z; l = np.linalg.norm(q, axis=1); q1 = q + lid; k = (1 - smooth_(S.eyeR + .0035, S.eyeR + .008, l))[:, None]; q1 = q1 * (1 + (l / np.maximum(np.linalg.norm(q1, axis=1), 1e-6) - 1)[:, None] * k); m = (sk.x[:, 0] - E[0]) * (z[0] - E[0]) > 0; lid[m] = (q1 - q)[m]
    sk.fear = d(sad) * (1 - top) + (lid / 1.75 + d(less(('eyebrows-down', 'eyebrows-left-down', 'eyebrows-right-down'), .5)) + brows(S, sk.x, lid=np.linalg.norm(sk.blink, axis=1)) * hd) * top; tr = cKDTree(sk.x)
    for p in S.P:
        if p.name in ('lash', 'hair') and np.abs(p.fear).max() > 1e-5: g, j = tr.query(p.x, k=3); k = 1 / (g + 5e-4); k /= k.sum(1, keepdims=True); p.fear = p.fear + ((sk.fear - old)[j] * k[:, :, None]).sum(1)
        if p.name == 'teeth': low = np.isin(p.tid, A.G('helper-lower-teeth')); lp = A.LIPS[S.X[A.LIPS][:, 1] < S.X[A.LIPS][:, 1].mean() - .003]; m = ((A.units(S.V, sad) - S.V) * .1)[lp].mean(0); p.fear = np.where(low[:, None], m - [0, .0016, .0005], 0.)
def extra(S, name, cls, x, f, n, at, w, lods, thick=.25, fear=None, imp=None):
    """one more piece of skin or cloth in a color that is there in the picture already (at). lods: how many triangles at each level"""
    N = len(x); p = type('Extra', (), {})(); p.name = name; p.cls = cls; p.x = x; p.n = n; ax = np.where(np.abs(n[:, :1]) < .8, [[1., 0, 0]], [[0., 0, 1]]); p.tan = ax - n * (ax * n).sum(1, keepdims=True); p.tan /= np.linalg.norm(p.tan, axis=1, keepdims=True); p.tw = np.ones(N); p.at = np.tile(at, (N, 1)) if np.ndim(at) == 1 else at; p.w = w.astype(np.float32); p.spec = {}; p.pid = np.arange(N); p.f = f; p.rects = []; p.wet = np.zeros(N, np.float32); p.thick = np.full(N, thick, np.float32); p.fear = np.zeros((N, 3)) if fear is None else fear; p.blink = np.zeros((N, 3)); p.smile = np.zeros((N, 3)); p.imp = np.ones(N) if imp is None else imp; p.lod = [fewer(p, [min(k, len(f))])[0] if k else f[:0] for k in lods]; S.P.append(p); return p
def compact(V, F): u, f = np.unique(F, return_inverse=True); return u, f.reshape(-1, 3)
def along(shoe, x, w):
    """what lies in a shoe goes with the bones of the shoe, and toward the ankle with its own"""
    u = np.unique(shoe.lod[0]); d, j = cKDTree(shoe.x[u]).query(x, k=5); k = 1 / (d + .002); v = (shoe.w[u][j] * k[:, :, None]).sum(1); v /= np.maximum(v.sum(1, keepdims=True), 1e-6); w = w / np.maximum(w.sum(1, keepdims=True), 1e-6); t = smooth_(.050, .085, x[:, 1])[:, None]; return v * (1 - t) + w * t
def barefoot(S, X, W, shoe, lods=(130, 72)):
    """the back of the foot in a shoe that is cut low, from the heel to where the toes begin, smoothed and a little under the real skin"""
    import mh, raster
    F = mh.BODY[:, :, 0]; m = (X[F][:, :, 1] < .096).all(1) & (W[F][:, :, [ix[z + s] for z in ('foot_', 'ball_', 'calf_') for s in 'lr']].sum(2) > .5).all(1); u, f = compact(X, F[m]); x = X[u].copy(); n0 = raster.normals(x, f); E = np.unique(np.sort(np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]), 1), axis=0); deg = np.bincount(E.ravel(), None, len(x))[:, None]; top = x[:, 1] > .088
    for _ in range(8): y = np.zeros_like(x); np.add.at(y, E[:, 0], x[E[:, 1]]); np.add.at(y, E[:, 1], x[E[:, 0]]); x = np.where(top[:, None], x, .5 * x + .5 * y / deg)
    n = raster.normals(x, f); x = x - n * (.0030 - .0024 * smooth_(.060, .084, x[:, 1]))[:, None]; k = (n[f][:, :, 1].mean(1) > -.25) & (x[f][:, :, 1] > .016).all(1) & (x[f][:, :, 2].max(1) < x[:, 2].max() - .019); o, g = compact(x, f[k]); near_ = np.unique(S.skin.lod[0]); at = S.skin.at[near_[cKDTree(S.skin.x[near_]).query([S.J[ix['foot_l']] + [0, .03, .03]])[1][0]]]; w = along(shoe, x[o], W[u[o]]); return len(extra(S, 'instep', 0, x[o], g, n[o], at, w, lods + (0,)).lod[0])
def insteps(S, lods=(110, 60, 0)):
    """a shoe is no longer empty: what one can see of the foot through its opening is there, bare in a flat shoe, a sock in the others"""
    import mh, raster
    shoe = [p for p in S.P if p.cls == 3 and p.name in ('leather', 'sneaker')]
    if not shoe: return 0
    shoe = shoe[0]; X = S.X[:mh.NB]; F = mh.BODY[:, :, 0]; W = np.zeros((mh.NB, NBN)); W[:, :mh.BW.shape[1]] = mh.BW[:mh.NB]; flat = S.c['name'] in ('dress', 'grandma', 'denimshorts'); 
    if flat: return barefoot(S, X, W, shoe)
    m = (X[F][:, :, 1] < .135).all(1) & (W[F][:, :, [ix[z + s] for z in ('foot_', 'ball_', 'calf_') for s in 'lr']].sum(2) > .5).all(1); u, f = compact(X, F[m]); x = X[u]; n = raster.normals(x, f); x = x + n * .0008; N = len(x)
    scene(np.concatenate([p.x[p.lod[0]] for p in S.P if p.cls == 3 and p.name != 'glasses'])); held = (away(x, np.tile([0., -1, 0], (N, 1)), .0005, .15) < .149) & (away(x, np.tile([0., -1, 0], (N, 1)) + n * [.35, 0, .35], .0005, .15) < .149)   # the sole is under it, also a little farther out: else it would come through the side of the shoe
    scene(np.concatenate([p.x[p.lod[0]] for p in S.P if p.cls in (1, 2, 3) and p.name != 'glasses'])); seen = np.zeros(N)
    for el in (.5, .9, 1.25):
        for a in np.arange(10) / 10 * 2 * np.pi: d = np.array([np.cos(el) * np.sin(a), np.sin(el), np.cos(el) * np.cos(a)]); seen += (away(x, np.tile(d, (N, 1)), .0005, .10) > .0995) & (n @ d > .1)
    ok = (held | (x[:, 1] > .072)) & (x[:, 1] > .022); k = (seen[f] > 1).any(1) & ok[f].all(1); v = np.zeros(N, bool); v[f[k].ravel()] = True; k = v[f].any(1) & ok[f].all(1)
    if not k.any(): return 0
    o, g = compact(x, f[k]); hi = np.nonzero(shoe.x[:, 1] > np.percentile(shoe.x[:, 1], 90))[0]; at = shoe.at[hi[np.argmax(shoe.ao[hi])]]   # the sock where the light falls on it
    w = along(shoe, x[o], W[u[o]]); return len(extra(S, 'instep', 3, x[o], g, n[o], at, w, lods).lod[0])
def tongue(S, lods=(80, 20, 0)):
    """a mouth that is torn open has a tongue in it. It goes along with the lower jaw"""
    import mh, assemble as A, raster
    sk = S.skin; i = A.G('helper-tongue'); on = np.zeros(len(S.X), bool); on[i] = True; F = mh.BF[on[mh.BF[:, :, 0]].all(1)][:, :, 0]; u, f = compact(S.X, F); x = S.X[u]; c = x.mean(0); x = c + (x - c) * [.84, .66, .88]; n = raster.normals(x, f); te = [p for p in S.P if p.name == 'teeth'][0]; x[:, 2] += min(te.x[:, 2].max() - .006 - x[:, 2].max(), 0); low = np.isin(te.tid, A.G('helper-lower-teeth')); mv = te.fear[low].mean(0); t = smooth_(x[:, 2].min(), x[:, 2].max(), x[:, 2])[:, None]; lp = A.LIPS[np.argmin(np.linalg.norm(S.X[A.LIPS] - S.X[A.LIPS].mean(0) - [0, -.006, .004], axis=1))]; at = sk.at[np.argmin(np.linalg.norm(sk.x - S.X[lp], axis=1))]; w = np.zeros((len(x), NBN)); w[:, ix['head']] = 1; p = extra(S, 'tongue', 0, x, f, n, at, w, lods, thick=.040, fear=mv * (.45 + .50 * t) - np.array([0, .0035, 0]) * t); p.wet[:] = .62; return len(p.lod[0])
def spread(x, on, gap):
    """points of a surface that lie at least so far apart (gap, for each its own), the closest-set first. Flat skin costs a simpler shape nothing, but a picture is drawn on it, and it moves: so it needs its points all the same"""
    o = []
    for g in np.unique(gap[on]):
        for i in np.nonzero(on & (gap == g))[0]:
            if not o or ((x[o] - x[i]) ** 2).sum(1).min() > g * g: o.append(i)
    return np.array(o, int)
def middle(S, most=1190, bag=64):
    """the shape from 7 m on: until now its face had some 150 triangles, far too few for a brow or a mouth that moves. Cut anew from the full shape while it is half frightened, with brows, lids, nose and lips held, the dark inside of the mouth and the rows of teeth"""
    sk = S.skin; x = sk.x; hv = sk.w[:, ix['head']] > .5; old = len(sk.lod[1]); E = (S.eye[0] + S.eye[1]) / 2; q = x - E; M = brows(S, x); b = np.abs(M[:, 1]) / np.abs(M[:, 1]).max(); front = smooth_(-.05, -.02, q[:, 2]); eyes = np.minimum(*[np.linalg.norm(x - z, axis=1) for z in S.eye])
    sk.x = x + sk.fear * .9; was = sk.imp; im = np.minimum(was, 40.) * np.where(hv, 2.2, .7) + hv * front * (110 * b * smooth_(.05, .03, np.abs(q[:, 0])) + 90 * smooth_(.032, .014, np.linalg.norm(x - S.tip, axis=1)) + 60 * smooth_(.0250, .0205, eyes)); import assemble as A; lips = cKDTree(S.X[A.LIPS]).query(x)[0]; im += hv * 70 * smooth_(.0075, .0035, lips); im[sk.deep > .5] = .9; im *= np.where(hv & (front < .2), .35, 1.); sk.imp = im   # what lies under the hair counts little
    # face and mouth are cut apart, and the row of points where they meet stays: no triangle runs from a lip into the dark and smears it over the skin
    F, lk = sk.f, getattr(sk, 'lock', None); inside = (sk.deep[F] > .5).any(1); ring = np.zeros(int(sk.pid.max()) + 1, np.int8); ring[np.intersect1d(sk.pid[F[inside]], sk.pid[F[~inside]])] = 1; ring[sk.pid[spread(x, hv & (front > .5) & (sk.deep < .5) & (sk.ao > .25), np.where(lips < .0055, .0062, np.where((b > .45) & (np.abs(q[:, 0]) < .055) | (eyes > .0215) & (eyes < .030), .0078, np.where(np.linalg.norm(x - S.mouth, axis=1) < .034, .0095, .017))))]] = 1; sk.lock = ring[sk.pid]; sk.f = F[~inside]; a = fewer(sk, [most], True)[0]; sk.f = F[inside]; b = fewer(sk, [bag], True)[0]; sk.f, sk.lock = F, lk; sk.lod[1] = np.concatenate([a, b]); sk.x = x; sk.imp = was
    for p in S.P:
        if p.name == 'teeth': i_, f, p.imp = p.imp, p.f, np.ones(len(p.x)); y = p.x; p.f = f[~np.isin(p.tid[f], A.G('helper-lower-teeth')).any(1)]; p.x = y + p.fear; p.lod[1] = fewer(p, [40])[0]; p.x = y; p.imp = i_; p.f = f   # the upper row alone
    return old, len(sk.lod[1])
def one_(pid, v): o = np.zeros(int(pid.max()) + 1); np.maximum.at(o, pid, v.astype(float)); return o[pid]
def straps(S, more=130):
    """narrow straps keep their edges in the middle form, too: some points less than near by, but all of them on the edge"""
    for p in S.P:
        if p.name != 'floral': continue
        import assemble as A
        n = int(p.pid.max()) + 1; X = np.zeros((n, 3)); X[p.pid] = p.x; L = np.zeros(n, bool); low = S.J[ix['spine_01'], 1]
        for q in A.rims(p):
            Y = X[q]
            if Y[:, 1].mean() < low: continue
            l = np.linalg.norm(np.roll(Y, -1, 0) - Y, axis=1); s = np.r_[0, np.cumsum(l)[:-1]]; m = max(int(l.sum() / .027), 10); L[q[np.unique(np.searchsorted(s, np.arange(m) * l.sum() / m).clip(0, len(q) - 1))]] = True
        sk = S.skin; cov = cKDTree(p.x).query(sk.x)[0]; cov = one_(sk.pid, (cov < .014) & (sk.ao < .42) & (sk.x[:, 1] > low)); sk.x = sk.x - sk.n * (.0065 * cov)[:, None]   # the shoulder under a strap lies a little deeper, or its dark skin comes through where both are coarse
        was = getattr(p, 'lock', None); p.lock = L[p.pid]; p.lod[1] = fewer(p, [len(p.lod[1]) + more], True)[0]; p.lock = was; return len(p.lod[1])
    return 0
def collars(S):
    """the same for a collar (it shrank, and the dark under it lay open) and for the hem of a trouser leg, and no single lock on a bare temple"""
    import assemble as A; out = 0; ny = S.J[ix['neck_01'], 1]
    for p in S.P:
        if p.name in ('plaid', 'sprig', 'check'): on = (p.x[:, 1] > ny - .075) & (np.abs(p.x[:, 0]) < .13); L = np.zeros(len(p.x), bool); L[spread(p.x, on, np.where(p.x[:, 1] > ny - .05, .016, .022))] = True; more = 110; n = int(p.pid.max()) + 1; X = np.zeros((n, 3)); X[p.pid] = p.x; K = np.zeros(n, bool); [K.__setitem__(q[spread(X[q], X[q, 1] > ny - .11, np.full(len(q), .013))], True) for q in A.rims(p)]; L |= K[p.pid]
        elif p.name == 'khaki':
            n = int(p.pid.max()) + 1; X = np.zeros((n, 3)); X[p.pid] = p.x; K = np.zeros(n, bool); more = 50
            for q in A.rims(p):
                if X[q, 1].mean() < .25: K[q[spread(X[q], np.ones(len(q), bool), np.full(len(q), .020))]] = True
            L = K[p.pid]
        elif p.name == 'locks' and S.c['name'] == 'jogger' and len(p.lod[1]): c = p.x[p.lod[1]].mean(1); p.lod[1] = p.lod[1][~((c[:, 2] > S.eye[0][2] - .085) & (c[:, 1] < S.eye[0][1] + .075))]; continue
        else: continue
        was = getattr(p, 'lock', None); p.lock = L; p.lod[1] = fewer(p, [len(p.lod[1]) + more], True)[0]; p.lock = was; out += more
    return out
def faces(S):
    scared(S); a, b = middle(S); n = straps(S) + collars(S); return a, b, n, insteps(S), tongue(S)
