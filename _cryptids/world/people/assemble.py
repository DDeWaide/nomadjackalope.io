"""Puts one person together: shape, clothes, hair, eyes; hides what lies under cloth; three levels of detail. The result is kept in /tmp/people/cache."""
import sys, pathlib, pickle, hashlib, time
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import numpy as np, mh
from parts import *
from cast import CAST
G = lambda n: np.concatenate([np.arange(a, b + 1) for a, b in _grp[n]]); import json; _grp = json.load(open(mh.DATA / 'mesh_metadata/basemesh_vertex_groups.json'))
FING = [ix[f'{f}_0{i}_{s}'] for f in ('thumb', 'index', 'middle', 'ring', 'pinky') for i in (1, 2, 3) for s in 'lr']
CLOSE = {f'eye-{s}-closure': 1. for s in ('left', 'right')}
FEAR = {**{f'eye-{s}-opened-up': 1.0 for s in ('left', 'right')}, **{f'eyebrows-{s}-up': .75 for s in ('left', 'right')}, **{f'eyebrows-{s}-inner-up': .8 for s in ('left', 'right')}, 'mouth-open': .58, 'mouth-retraction': .45, 'mouth-depression': .25}
import cv2
_u = np.zeros((len(mh.BV), 2)); _u[mh.BODY[:, :, 0].ravel()] = mh.BT[mh.BODY[:, :, 1].ravel()]; _l = cv2.imread(str(mh.DATA / 'textures/mpfb_lips.jpg'), 0); LIPS = np.nonzero((_l[np.clip(((1 - _u[:, 1]) * _l.shape[0]).astype(int), 0, _l.shape[0] - 1), np.clip((_u[:, 0] * _l.shape[1]).astype(int), 0, _l.shape[1] - 1)] > 128) & (np.arange(len(_u)) < mh.NB))[0]
def units(V, E, k=1.):
    V = V.copy()
    for n, w in E.items():
        t = mh.target('expression/units/caucasian/' + n)
        if t is None: print('no unit', n); continue
        V[t[0]] += t[1] * w * k
    return V
def shape(c):
    S = Person(); S.c = c; V = mh.body(**c['body']); V = units(V, {'mouth-corner-puller': c.get('smile', 0) * .8, 'mouth-compression': .45, 'eye-left-slit': c.get('smile', 0) * .25, 'eye-right-slit': c.get('smile', 0) * .25}); S.V, S.Vb, S.Vf = V, units(V, CLOSE), units(V, FEAR)
    soles = [mh.fit(mh.garment(*w['g']), V)[:, 1].min() for w in c['wear'] if w['cls'] == 3]; S.low = min(soles + [V[:mh.NB, 1].min()]); off = np.array([0, S.low, 0]); S.M = lambda v: (v - off) * .1; S.X = S.M(V); h, t = mh.joints(V); h = S.M(h); t = S.M(t)
    S.eye = [S.X[G(f'helper-{s}-eye')] for s in 'lr']; S.eyeR = float(np.mean([np.linalg.norm(e - e.mean(0), axis=1).max() for e in S.eye])); S.eye = [(e.min(0) + e.max(0)) / 2 for e in S.eye]
    L = {b: i for i, b in enumerate(mh.BONES)}; J = list(h); T = list(t)
    for s in 'lr': J.append(h[L['lowerarm_' + s]]); T.append(t[L['lowerarm_' + s]])
    for s in 'lr': J.append(h[L['upperarm_' + s]]); T.append(t[L['upperarm_' + s]])
    for e in S.eye: J.append(e); T.append(e + [0, 0, .03])
    S.J = np.array(J); S.T = np.array(T); S.wide = float((S.X[:mh.NB][np.abs(S.X[:mh.NB, 1] - S.J[ix['neck_01'], 1]) < .015][:, 0].max()) / .062) if False else 1.; S.height = S.X[:mh.NB, 1].max(); return S
def build(c):
    S = shape(c); P = []; J = S.J; dele = set(); knee = (J[ix['calf_l'], 1] + J[ix['calf_r'], 1]) / 2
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
            e = p.clip(p.x[:, 1] - (knee + w['shorts'])); p.hem(e, lambda x: np.tile([0., 1, 0], (len(x), 1)), .024, .0025, True)
        for key, turn in (('rolled', True), ('short', False)):
            if key in w:
                for s in 'lr':
                    a, b, h = J[ix['upperarm_' + s]], J[ix['lowerarm_' + s]], J[ix['hand_' + s]]; o, e2 = (b, h) if key == 'rolled' else (a, b); L = np.linalg.norm(e2 - o); d = (e2 - o) / L; arm = p.w[:, [ix[q + s] for q in ('upperarm_', 'lowerarm_', 'hand_', 'forearm_', 'shoulder_')]].sum(1) > .35; t = (p.x - o) @ d
                    if key == 'rolled': q = smooth(-.02, .06, t) * arm; ax = o + t[:, None] * d; p.x += (p.x - ax) * (q * .13)[:, None]
                    e = p.clip(np.where(arm, w[key] * L - t, .1)); p.hem(e, lambda x: np.tile(-d, (len(x), 1)), .034 if turn else .015, .0042, turn)
        P.append(p); dele |= set(g['dele'].tolist())
    if len(P) > 1 and c['wear'][1].get('part') == 'bottom' and 'short' not in c['wear'][0]:   # trousers do not reach up under a loose shirt farther than one can see
        t_, b_ = P[0], P[1]; scene(t_.x[t_.f]); o_ = np.minimum(away(b_.x, b_.normals(), -.012, .08), away(b_.x, b_.normals(), -.03, .08) * 1.0); hem = np.percentile(t_.x[t_.w[:, [ix[q + s] for q in ('upperarm_', 'lowerarm_', 'hand_', 'forearm_', 'shoulder_') for s in 'lr']].sum(1) < .2, 1], .5); un = (o_ < .06) & (b_.x[:, 1] > hem + .035); b_.x -= b_.normals() * (.0085 * smooth(hem - .035, hem + .004, b_.x[:, 1]))[:, None]; b_.take(~un[b_.f].all(1))
    if 'cap' in c: P.append(cap(S, name='cap', cls=1, k=.30, spec=dict(paint='cap', base=c['cap'][0], trim=c['cap'][1]), bud=(420, 150, 44), dir=None) if False else cap(S, cls=1, k=.30, spec=dict(paint='cap', base=c['cap'][0], trim=c['cap'][1], rough=.9), bud=(420, 150, 44), dir=None))
    if 'hood' in c: P.append(hood(S, P[0], cls=1, k=.22, spec=dict(paint='sweat', base=c['hood'], heather=.6, rough=.95), bud=(420, 140, 40), dir=None))
    # hair
    h = c['hair']
    if 'g' in h:
        g = mh.garment(*h['g']); p = cloth(g, S, 'hair', cls=4, k=.27, spec=h, bud=h['bud'], dir=g['dir']); p.widen(); hw = np.zeros(NBN, np.float32); hw[ix['head']] = 1; low = smooth(J[ix['head'], 1] - .10, J[ix['head'], 1] - .02, p.x[:, 1])[:, None]; p.w = p.w * (1 - low) + hw * low
        if h.get('under'):
            e = (S.eye[0] + S.eye[1]) / 2; back = np.clip((e[2] - p.x[:, 2]) / .16, 0, 1); p.clip(e[1] + .040 - .012 * back - p.x[:, 1]); p.x[:, [0, 2]] = p.x[:, [0, 2]]
        P.append(p)
    # the skin: what cloth covers goes
    a, b, F = join(None, mh.BODY[:, :, 0], mh.BT, mh.BODY[:, :, 1]); sk = Part('skin', S.X[a], mh.BT[b], np.unique(a, return_inverse=True)[1], F, twist(mh.BW[a], S.X[a], J), cls=0, k=.75, spec=dict(paint='skin'), bud=None, dir=None); sk.blink = (S.M(S.Vb) - S.X)[a]; sk.fear = (S.M(S.Vf) - S.X)[a]; sk.base = a
    if 'shell' in h:   # very short hair: a thin coat over the scalp
        e = (S.eye[0] + S.eye[1]) / 2; hd = sk.w[:, ix['head']] > .9; ears = np.zeros(len(a), bool); q = sk.x - e; line = np.where(q[:, 2] > -.035, .062, np.where(q[:, 2] > -.075, .062 - (-.035 - q[:, 2]) * 1.0, .02 - .055 * smooth(-.085, -.16, q[:, 2]))); d = q[:, 1] - line; d[~hd] = -.1; keep = (d[F] > -.02).all(1); import copy; p = copy.deepcopy(sk); p.name = 'hair'; p.cls = 4; p.k = .30; p.spec = dict(h, paint='shell'); p.bud = h['bud']; d2 = d.copy(); p.take(keep); d2 = d2[np.unique(F[keep])]; n = p.normals(); d2 = np.minimum(d2, .03); p.x += n * (h['shell'] * smooth(-.004, .022, d2) + .0006)[:, None]; p.edge = None; p.wet = smooth(-.002, .016, d2); p.clip(d2 + .002); p.edge = p.wet.copy(); p.wet[:] = 0; P.append(p)
    occl = [p for p in P if p.cls in (1, 2, 3)]; scene(np.concatenate([p.x[p.f] for p in occl])); n = sk.normals(); out = away(sk.x, n, -.006, .09); out2 = away(sk.x, n, -.016, .09); tr = cKDTree(np.concatenate([p.x[np.unique(p.f)] for p in occl])); cd = tr.query(sk.x)[0]; d = np.zeros(len(sk.x), bool); d[np.isin(a, list(dele))] = True; hid = (d & ((out < .089) | (cd < .035))) | (out < .030) | (out2 < .034); foot = sk.w[:, [ix[q + s] for q in ('foot_', 'ball_') for s in 'lr']].sum(1) > .5; hid |= foot & (sk.x[:, 1] < .075); hid[sk.w[:, ix['head']] > .5] = False
    for w in c['wear']:   # under a skirt the legs begin a little above the hem
        if w['paint'] in ('floral', 'wool'): q_ = [p for p in P if p.name == w['paint']][0]; lo_ = np.percentile(q_.x[np.unique(q_.f)][:, 1], 2); hid |= (sk.x[:, 1] > lo_ + (.20 if w['paint'] == 'floral' else .10)) & (sk.x[:, 1] < J[ix['thigh_l'], 1] + .1) & (sk.w[:, [ix[z + s] for z in ('thigh_', 'calf_') for s in 'lr'] + [ix['pelvis']]].sum(1) > .6)
    k = ~hid[F].all(1); v = np.zeros(len(a), bool); v[F[k].ravel()] = True; k = v[F].any(1) & ~(hid[F].all(1) & (out[F] < .022).all(1)) if False else k; nb = sk.base; sk.take(k); u = np.unique(F[k]); sk.base = nb[u]
    q = sk.x; e = (S.eye[0] + S.eye[1]) / 2; hd = sk.w[:, ix['head']]; face = hd * smooth(-.075, -.03, q[:, 2] - e[2]) * smooth(.075, .055, q[:, 1] - e[1]); eyes = np.minimum(*[np.linalg.norm(q - z, axis=1) for z in S.eye]); sk.imp = 1 + 5 * face + 14 * hd * smooth(.024, .016, eyes); mouth = S.X[LIPS].mean(0); sk.imp += 5 * hd * smooth(.040, .024, np.linalg.norm((q - mouth) * [1, 1.3, .8], axis=1)); hands = sk.w[:, [i for i, b in enumerate(B) if any(z in b for z in ('hand', 'thumb', 'index', 'middle', 'ring', 'pinky'))]].sum(1); sk.imp += 2.2 * hands
    mix_ = 1 - sk.w.max(1); sk.imp *= 1 + .8 * smooth(.1, .45, mix_); hid2 = smooth(.0, -.012, q[:, 1] - 0)
    inside = (hd > .9) & (np.linalg.norm((q - mouth) * [1, 1, .55], axis=1) < .045); nn = sk.normals(); deep = inside & (away(q, nn, .0015, .05) < .03) & (q[:, 2] < mouth[2] - .010); sk.imp[deep] = .12; S.deep = None; sk.deep = deep.astype(float)
    ear = hd * smooth(.058, .068, np.abs(q[:, 0])) * smooth(.045, .02, np.abs(q[:, 1] - e[1] + .02)) * smooth(.02, .05, e[2] - q[:, 2]); sk.imp += 2.5 * ear; tip = q[(hd > .9)][np.argmax(q[hd > .9][:, 2])]; nose = smooth(.030, .008, np.linalg.norm(q - tip, axis=1)); sk.imp += 5 * nose; sk.thick = np.clip(.10 + .85 * ear + .45 * nose + .35 * hands, 0, 1); S.tip, S.mouth, S.earmask = tip, mouth, ear; bare = sk.x[:, 1] < knee; sk.bud = (2500 + int(min(1500, len(sk.f) * .045)), 860, 290); P.insert(0, sk); S.skin = sk
    if 'cap' in c: top_ = q[:, 1] > e[1] + .050 - .016 * np.clip((e[2] - q[:, 2]) / .16, 0, 1) ** 1.5; keep = ~(top_[sk.f].all(1) & (hd[sk.f] > .9).all(1)); u0 = np.unique(sk.f[keep]); [setattr(sk, z, getattr(sk, z)[u0]) for z in ('base', 'deep')]; sk.take(keep)
    for p in [z for z in P if z.cls == 4 and 'g' in c['hair']]:   # the edge at the forehead, to be frayed
        
        F_ = p.pid[p.f]; E_ = np.sort(np.concatenate([F_[:, [0, 1]], F_[:, [1, 2]], F_[:, [2, 0]]]), 1); u_, c_ = np.unique(E_, axis=0, return_counts=True); rim = np.zeros(p.pid.max() + 1); rim[u_[c_ == 1].ravel()] = 1; dn = cKDTree(sk.x[np.unique(sk.f)]).query(p.x)[0]; p.rim = rim[p.pid] * smooth(.020, .009, dn) * smooth(e[2] - .10, e[2] - .07, p.x[:, 2]) * smooth(e[1] - .02, e[1] + .01, p.x[:, 1])
    if c.get('glasses'): P.append(glasses(S, cls=3, k=.02, spec=dict(paint='wire', base=c['glasses']), bud=(330, 90, 0), dir=None))
    if 'locks' in h: import locks as lk; P.append((lk.curls if h.get('afro') else lk.locks)(S, [p for p in P if p.cls == 4][0], **h['locks']))
    # what swings: long hair and wide skirts lag behind the body
    for p in P:
        if p.cls == 4: p.thick = smooth(J[ix['head'], 1] + .02, J[ix['head'], 1] - .22, p.x[:, 1]) * (1. if c['name'] in ('jogger', 'longhair') else .45); p.thick = np.maximum(p.thick, .34 * p.tip ** 2) if p.name == 'locks' else p.thick; p.wet = p.tone if p.name == 'locks' else np.full(len(p.x), .5)
        elif p.name in ('floral', 'wool'): y1 = J[ix['thigh_l'], 1]; lo = p.x[:, 1].min(); p.thick = smooth(y1 - .02, lo, p.x[:, 1]) * (1. if p.name == 'floral' else .25) * (p.w[:, ix['spine_03']] < .1)
        elif p.cls in (1, 2, 3): p.thick[:] = 0
    # eyes, lashes, teeth
    g = mh.garment(mh.SYS / 'eyes/low-poly'); p = cloth(g, S, 'eyes', cls=5, k=.10, spec=dict(paint='eye'), bud=(130, 56, 0), dir=g['dir']); side = p.x[:, 0] > 0; p.w[:] = 0; p.w[side, ix['eye_l']] = 1; p.w[~side, ix['eye_r']] = 1; p.blink[:] = 0; p.fear[:] = 0; c0 = np.where(side[:, None], S.eye[0], S.eye[1]); fr = (p.x - c0)[:, 2] > -.35 * S.eyeR; p.take(fr[p.f].all(1)); P.append(p); p.wet[:] = 1
    g = mh.garment(mh.SYS / 'eyelashes' / c['lash']); p = cloth(g, S, 'lash', cls=6, k=.10, spec=dict(paint='lash'), bud=(150, 0, 0), dir=g['dir']); hw = np.zeros(NBN, np.float32); hw[ix['head']] = 1; p.w[:] = hw; q2 = p.pieces(p.pid); ey = np.where(p.x[:, 0] > 0, S.eye[0][1], S.eye[1][1]); upq = np.array([p.x[q2 == i, 1].mean() - ey[q2 == i].mean() for i in range(q2.max() + 1)]) > 0; kk = upq[q2[p.f[:, 0]]] if .2 < upq[q2[p.f[:, 0]]].mean() < .8 else (p.x[p.f][:, :, 1].mean(1) - ey[p.f[:, 0]]) > .0005; p.take(kk); P.append(p)
    te = np.concatenate([G('helper-upper-teeth'), G('helper-lower-teeth')]); isT = np.zeros(len(S.X), bool); isT[te] = True; tf = mh.BF[isT[mh.BF[:, :, 0]].all(1)]; a, b, F = join(None, tf[:, :, 0], mh.BT, tf[:, :, 1]); p = Part('teeth', S.X[a], mh.BT[b], np.unique(a, return_inverse=True)[1], F, twist(mh.BW[a], S.X[a], J), cls=7, k=.05, spec=dict(paint='teeth'), bud=(192, 0, 0), dir=None); p.w[:] = hw; p.tid = a; p.fear = (S.M(S.Vf) - S.X)[a]; tc = p.x.mean(0); p.x = tc + (p.x - tc) * [.86, .94, .90]; p.x[:, 2] += min(S.X[LIPS][:, 2].mean() - .0115 - p.x[:, 2].max(), -.006); low_ = np.isin(p.tid, G('helper-lower-teeth')); lp = LIPS[S.X[LIPS][:, 1] < S.X[LIPS][:, 1].mean() - .003]; p.fear = np.where(low_[:, None], (S.M(S.Vf) - S.X)[lp].mean(0) * .98, 0.); P.append(p)
    # occlusion for every point
    for p in P: p.n = p.normals() if p.name != 'locks' else p.nfix
    solid = [p for p in P if p.cls not in (4, 5, 6)]; hairp = [p for p in P if p.cls == 4 and p.name != 'locks']; scene(np.concatenate([p.x[p.f] for p in solid])); bareao = [occ(p.x, p.n) for p in P]; scene(np.concatenate([p.x[p.f] for p in solid + hairp])); full = [occ(p.x, p.n) for p in P]
    for p, a, b in zip(P, bareao, full): p.ao = .55 * a + .45 * b if p.cls != 4 else .25 + .75 * (.4 * a + .6 * b)
    for p in P:
        if p.name == 'teeth': p.ao[:] = np.maximum(p.ao, .42)
        if p.name == 'locks': p.ao = np.clip(p.ao * (.80 + .30 * p.tip), 0, 1); p.lod = [p.f, p.f[p.first % 3 == 0], p.f[:0]]; continue
        p.lod = fewer(p, [min(b, len(p.f)) for b in p.bud])
        if p.bud[2] and p.cls != 4:   # far away only the outline counts, not the eyelids: the coarsest shape is cut on its own
            keep = p.imp.copy(); p.imp = np.where(p.imp < .5, .02, 1. + (3.2 * np.clip((p.imp - 1) / 5, 0, 1) * (p.w[:, ix['head']] > .5) if p.name == 'skin' else 0)) * (1 - .55 * (p.w[:, FING].sum(1) > .5)); p.lod[2] = fewer(p, [p.bud[2]])[0]; p.imp = keep
        for i, b in enumerate(p.bud):   # strands that cannot get any simpler: the smallest go
            f = p.lod[i]
            if len(f) > b * 1.15 + 4:
                q = p.pieces(p.pid); A = np.linalg.norm(np.cross(p.x[f[:, 1]] - p.x[f[:, 0]], p.x[f[:, 2]] - p.x[f[:, 0]]), axis=1); k = q[f[:, 0]]; area = np.bincount(k, A); cnt = np.bincount(k); o = np.argsort(-area / np.maximum(cnt, 1)); s = np.cumsum(cnt[o]); ok = np.zeros(len(area), bool); ok[o[s <= max(b, cnt[o[0]])]] = True; p.lod[i] = f[ok[k]]
    S.P = P; return S
def get(c, force=False):
    src = b''.join((pathlib.Path(__file__).parent / f).read_bytes() for f in ('mh.py', 'parts.py', 'assemble.py', 'locks.py', 'tools.c')) + repr({k: v for k, v in c.items()}).encode(); f = pathlib.Path('/tmp/people/cache') / f"{c['name']}-{hashlib.md5(src).hexdigest()[:10]}.pkl"; f.parent.mkdir(parents=True, exist_ok=True)
    if f.exists() and not force: return pickle.load(open(f, 'rb'))
    t = time.time(); S = build(c); S.M = None; S.tree = None; [o.unlink() for o in f.parent.glob(c['name'] + '-*.pkl')]; pickle.dump(S, open(f, 'wb')); print(f"{c['name']:12s} {time.time() - t:5.1f} s  height {S.height:.2f}  " + '  '.join(f"{p.name} {len(p.f)}>" + '/'.join(str(len(l)) for l in p.lod) for p in S.P), ' = ' + '/'.join(str(sum(len(p.lod[i]) for p in S.P)) for i in range(3)), flush=True); return S
if __name__ == '__main__':
    for c in CAST:
        if len(sys.argv) < 2 or c['name'] in sys.argv[1:]: get(c)
