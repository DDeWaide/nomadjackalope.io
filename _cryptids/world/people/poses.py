"""What people do with their hands while they stand. For each of the ten bodies, in its clothes, it is measured where a hand meets the hip, slips into the pocket, lies on the other arm ... The page (60_people.js) bends the arms there anew in every picture, so a hand stays on the hip when the hip moves.
A pose of one arm: what it holds on to (0 pelvis, 1 chest, 2 the shoulder itself: hanging), where the wrist is from there, how the hand is turned, where the elbow points (seen from the chest), three shares for the fingers (open, closed, spread), the shoulder up and forward (radians).
The things people hold (a cup, a phone) are part of the body's shape, fixed to the right hand, and folded away while nobody holds them."""
import numpy as np
from parts import *
import moves as mv, drape as dr, raster
rnd = lambda a, n=4: [round(float(v), n) for v in a]
def raster_normals(x, pid, f): n = int(pid.max()) + 1; Y = np.zeros((n, 3)); Y[pid] = x; return raster.normals(Y, pid[f])[pid]
def turned(S, name='stand', f=0):
    """the bones of this person in a move: turns D (away from the T-pose), 3 x 3 matrices, places"""
    m = mv_data(); i = [p['name'] for p in m['who']].index(S.c['name']); A = np.array(m['people'][i]['fit']).reshape(-1, 4); q = m['moves'][name]['q'][f].reshape(-1, 4) / 32767.; q = q / np.linalg.norm(q, axis=1, keepdims=True); D = np.zeros((NBN, 4)); W = np.zeros((NBN, 4)); P = np.zeros((NBN, 3))
    for b in range(NBN): a = dr.PB[b]; D[b] = D[a] if b >= len(q) else q[b] if a < 0 else mv.mul(D[a], q[b]); W[b] = mv.mul(D[b], A[b]); P[b] = S.J[0] if a < 0 else P[a] + dr.mats(W[a]) @ (S.J[b] - S.J[a])
    return D, dr.mats(W), P, A
_m = {}
def mv_data():
    if not _m: import pickle; from cast import CAST; _m.update(pickle.load(open(dr.MOVES, 'rb'))); _m['who'] = CAST
    return _m
def arms(S):
    D, R, P, A = turned(S); k = S.height / 1.75; L1 = np.linalg.norm(S.J[ix['lowerarm_l']] - S.J[ix['upperarm_l']]); L2 = np.linalg.norm(S.J[ix['hand_l']] - S.J[ix['lowerarm_l']]); X = {}; T = []; AR = [ix[q + s] for q in ('upperarm_', 'lowerarm_', 'hand_', 'forearm_', 'shoulder_') for s in 'lr'] + [i for i, b in enumerate(B) if any(z in b for z in ('thumb', 'index', 'middle', 'ring', 'pinky'))]
    for p in S.P:
        if p.cls in (0, 1, 2, 3) and p.name not in ('glasses', 'prop'): x = dr.placed(S, p.x, p.w / p.w.sum(1, keepdims=True), R, P)[0]; X[id(p)] = x; f = p.lod[0]; f = f[p.w[f][:, :, AR].sum(2).max(1) < .35]; T.append(x[f])
    V_, N_ = [], []   # the outside of the clothed trunk, as points with a way out
    for p in S.P:
        if id(p) in X and p.cls in (0, 1, 2): x = X[id(p)]; f = p.lod[0]; pid = p.pid; n_ = raster_normals(x, pid, f); u = np.unique(f); u = u[p.w[u][:, AR].sum(1) < .30]; V_.append(x[u]); N_.append(n_[u])
    V_, N_ = np.concatenate(V_), np.concatenate(N_); tree = cKDTree(V_)
    def off(q):
        """how far a point is from the trunk; inside: less than 0"""
        g, j = tree.query(q, k=8); w = 1 / (g + .004) ** 2; return (((q[:, None] - V_[j]) * N_[j]).sum(2) * w).sum(1) / w.sum(1)
    scene(np.concatenate(T)); hip, ch = ix['pelvis'], ix['spine_03']; sh = {s: P[ix['upperarm_' + s]] for s in 'lr'}; G = dict(l=1., r=-1.)
    def hit(o, d, reach=.8): o, d = np.asarray(o, float), dr.unit(np.asarray(d, float)); t = away(o[None], d[None], 0., reach)[0]; return o + d * t, t < reach * .999
    def norm(o, d, e=.018):
        """the way out of the cloth where a ray meets it, from three rays side by side"""
        d = dr.unit(np.asarray(d, float)); a = dr.unit(np.cross(d, [0, 1., 0])); b = np.cross(a, d); q = [hit(np.asarray(o) + a * i * e + b * j * e, d)[0] for i, j in ((-1, -1), (1, -1), (0, 1))]; n = dr.unit(np.cross(q[1] - q[0], q[2] - q[0])); return n if n @ d < 0 else -n
    F0 = {s: dr.unit(mv.RP['middle_01_' + s] - mv.RP['hand_' + s]) for s in 'lr'}; S0 = {s: dr.unit(mv.RP['index_01_' + s] - mv.RP['pinky_01_' + s]) for s in 'lr'}
    def free(s, W, pole, push, end):
        """the wrist is moved away a little, then the elbow turned, until the arm clears the clothes. end: how much of the lower arm counts (a hand in a pocket is meant to go in)"""
        h = sh[s]; W0 = np.asarray(W, float); best = None
        for turn in ((0, 8, -8, 16, -16), (24, -24, 34, -34, 46, -46)):
            for i in range(10 if end == 1 else 1):
                W = W0 + np.asarray(push, float) * .006 * i; d = W - h; r = min(np.linalg.norm(d), (L1 + L2) * .997); d = dr.unit(d); x = (L1 ** 2 - L2 ** 2 + r * r) / (2 * r); c = np.sqrt(max(L1 ** 2 - x * x, 0)); p0 = np.asarray(pole, float); p0 = dr.unit(p0 - d * (p0 @ d)); q0 = np.cross(d, p0)
                for a in turn:
                    p = p0 * np.cos(np.radians(a)) + q0 * np.sin(np.radians(a)); e = h + d * x + p * c; t = np.linspace(0, end, 9)[:, None]; pts = np.concatenate([h + (e - h) * np.array([.74, .88])[:, None], e + (h + d * r - e) * t]); rad = np.r_[.040, .038, .037 - .010 * t[:, 0]] * k; m = (off(pts) - rad).min()
                    if best is None or m > best[0] + .004: best = (m, p, W)
                    if m > -.006: return W, p
        return best[2], best[1]
    def put(s, to, W, fwd, palm, pole, fing, clav=(0, 0), push=None, end=1):
        """W: the wrist, fwd: where the fingers point, palm: where the palm looks, all in the room"""
        if push is not None: W, pole = free(s, W, pole, push, end)
        g = G[s]; fwd = dr.unit(np.asarray(fwd, float)); H = mv.mul(mv.frm(fwd, dr.unit(g * np.cross(palm, fwd))), mv.inv(mv.frm(F0[s], S0[s]))); one = np.array([0, 0, 0, 1.]); a = {0: D[hip], 1: D[ch], 2: one}[to]; o = {0: P[hip], 1: P[ch], 2: sh[s]}[to]; far = np.linalg.norm(W - sh[s]) / (L1 + L2)
        if far > .999: print(f"      {S.c['name']}: an arm cannot reach ({far:.2f})", to, fwd)
        return [to] + rnd(mv.rot(mv.inv(a), W - o)) + rnd(mv.mul(mv.inv(a), H)) + rnd(mv.rot(mv.inv(D[ch]), np.asarray(pole, float)), 3) + list(fing) + list(clav)
    out = {'l': {}, 'r': {}}; yh = P[ix['thigh_l']][1]; el = {}
    for s in 'lr':
        g = G[s]; h = sh[s]; o = out[s]
        # hanging: as close to the body as the clothes let it
        for a in np.arange(.02, .40, .01):
            u = dr.unit(np.array([g * np.sin(a), -np.cos(a), .015])); l = dr.unit(np.array([g * (np.sin(a) * .55 - .035), -np.cos(a), .235])); e = h + u * L1; w = e + l * L2; hd = w + dr.unit(np.array([g * -.02, -1, .14])) * .085 * k; bad = 0
            for q, r in ((h + u * L1 * .55, .050), (h + u * L1 * .8, .046), (e, .042), (e + l * L2 * .5, .037), (w, .027), (hd, .023)): t, ok = hit([g * .7, q[1], q[2]], [-g, 0, 0]); bad = max(bad, (t[0] * g if ok else -9) + r * k - q[0] * g)
            if bad < .002: break
        el[s] = e; o['hang'] = put(s, 2, w, [g * -.03, -1, .15], [-g * .86, 0, -.50], [g * .30, 0, -1], (.0, .10, 0.)); S.hang = getattr(S, 'hang', {}); S.hang[s] = round(float(a), 2)
        # the hand in the trouser pocket, or in the one on the belly
        if 'hood' in S.c:
            sw = [p for p in S.P if p.name == 'sweat'][0]; x = X[id(sw)]; lo = np.percentile(sw.x[:, 1], .5); fr = sw.x[:, 2] > S.J[ix['spine_01'], 2] + .02; at = lambda u, v: x[np.nonzero(fr)[0][np.argmin(np.hypot(sw.x[fr, 0] - g * u, sw.x[fr, 1] - lo - v))]]
            a, b = at(.118, .165), at(.035, .115); na, nb = norm(a + [0, 0, .3], [-g * .3, 0, -1]), norm(b + [0, 0, .3], [0, 0, -1]); w = a + na * .016 + np.array([g * .040, .012, 0]); o['pocket'] = put(s, 0, w, b - nb * .030 - w, -na, [g * .8, -.3, -.6], (.2, .25, 0.), (0, .05))
        elif S.c['name'] in ('grandma', 'dress'): pass
        else:
            wd = max(abs(hit([g * .7, yh + .06 * k, P[hip][2]], [-g, 0, 0])[0][0]), .12); d = dr.unit(np.array([-g * .62, 0, -.78])); q = lambda y, x: np.array([g * x, y, P[hip][2] + .03]) - d * .45; tops = [X[id(p)] for p, w_ in zip([p for p in S.P if p.cls in (1, 2) and p.name not in ('cap', 'hood')], S.c['wear']) if w_.get('part') == 'top']; y1 = yh + .050 * k
            if tops: t = tops[0]; t = t[(np.abs(t[:, 0] - g * wd * .62) < .05) & (t[:, 2] > P[hip][2])]; y1 = float(np.clip(t[:, 1].min() - .022, yh - .012 * k, y1)) if len(t) else y1   # below the hem of the shirt
            while np.linalg.norm(hit(q(y1, wd * .60), d)[0] - h) > .985 * (L1 + L2): y1 += .01
            a, b = hit(q(y1, wd * .60), d)[0], hit(q(y1 - .085 * k, wd * .56), d)[0]; na, nb = norm(q(y1, wd * .60), d), norm(q(y1 - .085 * k, wd * .56), d); w = a + na * .004 + np.array([g * .004, -.006 * k, 0]); o['pocket'] = put(s, 0, w, b - nb * .034 - w, -(na + nb), [g * .62, 0, -.80], (.1, .30, 0.), (.02, -.03), push=(g * .5, 0, .5), end=.62)
        # the hand on the hip
        y = yh + .125 * k; a = hit([g * .7, y, P[hip][2] + .010], [-g, 0, 0])[0]; o['hip'] = put(s, 0, a + np.array([g * .030, .012, -.040 * k]), [-g * .26, -.46, .85], [-g * .95, -.22, -.17], [g * .96, .05, -.42], (.42, .0, 0.), (.06, .0))
    fz = lambda x, y: hit([x, y, .8], [0, 0, -1])[0][2]
    y = (sh['l'][1] + sh['r'][1]) / 2 - .262 * k; fem = S.c['body']['sex'] == 'female'; y = y - .012 * k * fem; c = max(fz(x, y + .01) for x in (-.09 * k, 0, .09 * k)); r = .036 * k
    # arms crossed: the left one below, its hand under the right arm; the right one over it, its hand on the left arm
    out['l']['cross'] = put('l', 1, np.array([-.070 * k, y - .004, c + r]), [-.93, .02, -.36], [.30, 0, -.95], [.62, -.72, .10], (.35, .05, 0.), (.03, .10), push=(0, 0, 1)); out['r']['cross'] = put('r', 1, np.array([.080 * k, y + .034 * k, c + r * 2.35]), [.90, .20, -.40], [-.35, 0, -.93], [-.72, -.62, .16], (.30, .05, 0.), (.04, .12), push=(0, 0, 1))
    # hands folded in front, and behind the back
    y = P[hip][1] + .058 * k; c = max(fz(x, q) for x in (-.05, 0, .05) for q in (y - .03, y + .03)); out['r']['front'] = put('r', 0, np.array([-.066 * k, y + .035 * k, c + .030]), [.70, -.70, .05], [.05, -.05, -1], [-.86, 0, -.42], (.0, .16, 0.), (0, .06), push=(0, 0, 1)); out['l']['front'] = put('l', 0, np.array([.064 * k, y + .048 * k, c + .055]), [-.76, -.64, -.02], [-.05, -.05, -1], [.86, 0, -.42], (.0, .20, 0.), (0, .06), push=(0, 0, 1))
    y = yh + .080 * k; c = min(hit([x, q, -.8], [0, 0, 1])[0][2] for x in (-.05, 0, .05) for q in (y - .03, y + .03)); out['l']['back'] = put('l', 0, np.array([.068 * k, y + .040 * k, c - .026]), [-.80, -.58, -.05], [0, .05, -1], [.66, 0, -.75], (.1, .12, 0.), (0, -.10), push=(0, 0, -1)); out['r']['back'] = put('r', 0, np.array([-.062 * k, y + .042 * k, c - .055]), [.74, -.66, .05], [0, .05, -1], [-.66, 0, -.75], (0., .30, 0.), (0, -.10), push=(0, 0, -1))
    for s, q in (('l', 'r'), ('r', 'l')):
        g = G[s]; h = sh[s]; e = el[q]; c = max(fz(g * x * k, e[1] + .02) for x in (-.12, -.06, 0, .06)); o = out[s]
        # one arm across the belly, its hand holds the other one at the elbow, which hangs
        o['hold'] = put(s, 1, np.array([-g * (abs(e[0]) - .080 * k), e[1] + .012, max(e[2] + .052, c + .034 * k)]), [-g * .92, .06, -.40], [-g * .30, 0, -.95], [g * .72, -.62, .10], (.0, .28, 0.), (.0, .10), push=(0, 0, 1))
        # a phone, read; a cup, held; a small gesture while talking
        o['phone'] = put(s, 1, h + np.array([-g * .070, -.245, .225]) * k, [-g * .90, .13, .42], [-g * .17, .77, -.61], [g * .42, -.86, -.25], (.0, HOLD, 0.), (0, .06), push=(0, 0, 1)); o['cup'] = put(s, 1, h + np.array([-g * .030, -.262, .225]) * k, [-g * .52, .10, .84], [-g * .85, 0, -.52], [g * .40, -.88, -.25], (.0, .40, .0), (0, .04), push=(0, 0, 1)); o['say'] = put(s, 1, h + np.array([g * .010, -.275, .245]) * k, [-g * .30, .16, .94], [-g * .72, .66, .10], [g * .42, -.86, -.30], (.55, .0, .25), (.02, .04), push=(0, 0, 1))
    ref = {}
    return out
HOLD = .50   # how far the fingers close around a phone
def grip(S, L=.074, B_=.0360, T_=.0042, ph=24):
    """where a phone lies in the right hand of this person: over the hollow of the hand, its long side across the fingers, which reach around the far edge; the place where nothing of the hand cuts through it and it still lies on. Gives its middle and its three axes, seen along the fingers, toward the index finger and out of the palm"""
    A = mv.fit(S.J, S.T); H = mv.hands(); HB = H['bones'][15:]; q4 = lambda k: np.array(H[k]).reshape(-1, 4)[15:]; h = ix['hand_r']; sk = S.skin; f0 = dr.unit(mv.RP['middle_01_r'] - mv.RP['hand_r']); s0 = mv.RP['index_01_r'] - mv.RP['pinky_01_r']; s0 = dr.unit(s0 - f0 * (s0 @ f0)); n = -np.cross(f0, s0)
    u = np.unique(sk.f[(sk.w[sk.f][:, :, [h] + list(HB)].sum(2) > .6).all(1)]); w = sk.w[u]; W, D, P = {h: A[h]}, {h: np.array([0, 0, 0, 1.])}, {h: S.J[h]}; Q = q4('relax') * (1 - HOLD) + q4('fist') * HOLD; Q /= np.linalg.norm(Q, axis=1, keepdims=True)
    for i, b in enumerate(HB): a = dr.PB[b]; D[b] = mv.mul(D[a], Q[i]); W[b] = mv.mul(D[b], A[b]); P[b] = P[a] + dr.mats(W[a]) @ (S.J[b] - S.J[a])
    y = sum(w[:, b:b + 1] * (P[b] + (sk.x[u] - S.J[b]) @ dr.mats(W[b]).T) for b in W) / sum(w[:, b:b + 1] for b in W) - S.J[h]; y = np.stack([y @ f0, y @ s0, y @ n], 1); tips = w[:, [HB[i] for i in (2, 5, 8, 11)]].sum(1) > .6 * w.sum(1); k = S.height / 1.75; best = None; t = np.radians(ph); d1 = np.array([np.sin(t), np.cos(t), 0]); d2 = np.array([np.cos(t), -np.sin(t), 0])
    for ta in (4, 10, 16):
        e2 = d2 * np.cos(np.radians(ta)) + np.array([0, 0, np.sin(np.radians(ta))]); e3 = np.cross(d1, e2); e3 = e3 if e3[2] > 0 else -e3
        for cf in np.arange(.060, .092, .004) * k:
            for cs in (-.01, .005, .02):
                r = y - [cf, cs, 0]; a, b, z = r @ d1, r @ e2, r @ e3; m = (np.abs(a) < L + .001) & (np.abs(b) < B_ + .001)
                for cn in np.arange(.030, .060, .002):
                    q = z - cn * e3[2]; cut = (m & (np.abs(q) < T_ + .0012)).sum(); low = m & (q < -T_); gap = -(q[low].max() + T_) if low.any() else .05; over = (tips & (q > T_) & (np.abs(b) < B_ + .016) & (np.abs(a) < L)).sum(); v = cut + max(gap - .002, 0) * 900 - min(over, 40) * .12 + abs(cf / k - .072) * 30
                    if best is None or v < best[0]: best = (v, np.array([cf, cs, 0]) + np.array([0, 0, cn]), d1, e2, e3, cut)
    print(f"      {S.c['name']}: phone at {np.round(best[1], 3)}, points of the hand inside: {best[5]}"); return best[1:5]
def thing(S, kind):
    """a paper cup with a lid, or a phone: its shape at the right hand, in the pose in which the body is stored"""
    A = mv.fit(S.J, S.T); s = 'r'; f0 = dr.unit(mv.RP['middle_01_' + s] - mv.RP['hand_' + s]); s0 = mv.RP['index_01_' + s] - mv.RP['pinky_01_' + s]; s0 = dr.unit(s0 - f0 * (s0 @ f0)); n = -np.cross(f0, s0); k = S.height / 1.75; back = mv.inv(A[ix['hand_' + s]]); w = np.zeros(NBN, np.float32); w[ix['hand_' + s]] = 1; x, uv, f = [], [], []
    if kind == 'cup':
        c = f0 * .080 * k + n * .050 * k; m = 12
        for h, r, v in ((-.058, .0270, .02), (-.058, .0290, .05), (.044, .0385, .62), (.045, .0410, .66), (.050, .0410, .72), (.052, .0345, .80), (.052, .0, .97)):
            for i in range(m + 1): a = i / m * 2 * np.pi; x.append(c + s0 * h + (f0 * np.cos(a) + n * np.sin(a)) * r); uv.append([i / m, v])
        for j in range(6):
            for i in range(m): p, q = j * (m + 1) + i, (j + 1) * (m + 1) + i; f += [[p, p + 1, q], [q, p + 1, q + 1]]
        f = [t for t in f if np.linalg.norm(np.cross(x[t[1]] - x[t[0]], x[t[2]] - x[t[0]])) > 1e-9]
    else:
        L, H, t = .074, .0360, .0042; M_ = np.stack([f0, s0, n]); c, d1, d2, n = [v @ M_ for v in grip(S, L, H, t)]
        for sg, v0 in ((1, 0.), (-1, .5)):   # the glass, then the back
            for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1)): x.append(c + d1 * L * a + d2 * H * b + n * t * sg); uv.append([.04 + (a + 1) * .23 + v0, .04 + (b + 1) * .46])
            o = len(x) - 4; f += [[o, o + 1, o + 2], [o, o + 2, o + 3]]
        for a in range(4): b = (a + 1) % 4; f += [[a, b, 4 + a], [b, 4 + b, 4 + a]]
    x = S.J[ix['hand_' + s]] + mv.rot(np.broadcast_to(back, (len(x), 4)), np.array(x)); f = np.array(f); q = x[f]; m_ = np.cross(q[:, 1] - q[:, 0], q[:, 2] - q[:, 0]); o_ = q.mean(1) - x.mean(0); fl = (m_ * o_).sum(1) < 0; f[fl] = f[fl][:, ::-1]
    p = Part('prop', x, np.array(uv), np.unique(np.round(x, 6), axis=0, return_inverse=True)[1].ravel() if kind == 'cup' else np.arange(len(x)), f, np.repeat(w[None], len(x), 0), cls=3, k=.05, spec=dict(paint=kind, base='#ffffff'), bud=(len(f), len(f), 0), dir=None); p.thick[:] = 0; return p.take(np.ones(len(p.f), bool))
def refs():
    """what the page needs to turn an arm: the reference turns of upper and lower arm, and which way they point in the T-pose"""
    o = []
    for b in ('upperarm_', 'lowerarm_'):
        for s in 'lr': o += rnd(mv.inv(mv.frm(mv.DS[b + s], np.cross(mv.DS['upperarm_' + s], [0, 0, 1.]))), 5)
    for b in ('upperarm_', 'lowerarm_'):
        for s in 'lr': o += rnd(mv.DS[b + s], 5) + [0]
    return o
