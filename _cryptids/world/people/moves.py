"""Moves for the ten people. The motion comes from recordings of real people (CMU, read by record.py) and is turned here into moves for our bones: loops are closed, walks are turned along +z and their way taken out, fright and looking around are bent on top in code. Who stands, stands as upright() says: of the recording only the small living movements stay (the people in the recordings stand with bent knees and hold their arms away).
Every bone keeps one turn a frame, as seen from its parent, for a body whose bones all lie as in a T-pose (rest-pose.glb of Mesh2Motion, CC0). What each person's own bones need to get there is worked out per person (the 'fit').
python3 moves.py writes /tmp/people/moves.pkl; write.py puts it into people.bin."""
import sys, pathlib, json, struct, pickle
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import numpy as np
import mh, assemble
from parts import B, ix, NBN
from cast import CAST
CLIP = pathlib.Path('/home/claude/work/anim/mesh2motion-app/static/assets/human/animations')
# ---------------------------------------------------------------- turning things. A rotation is x y z w
def mul(a, b): ax, ay, az, aw = np.moveaxis(a, -1, 0); bx, by, bz, bw = np.moveaxis(b, -1, 0); return np.stack([aw * bx + ax * bw + ay * bz - az * by, aw * by - ax * bz + ay * bw + az * bx, aw * bz + ax * by - ay * bx + az * bw, aw * bw - ax * bx - ay * by - az * bz], -1)
def inv(a): return a * np.array([-1, -1, -1, 1.])
def rot(q, v): u = q[..., :3]; t = 2 * np.cross(u, v); return v + q[..., 3:] * t + np.cross(u, t)
def nrm(q): return q / np.maximum(np.linalg.norm(q, axis=-1, keepdims=True), 1e-12)
def axis(a, x): a = np.asarray(a, float); a = a / np.linalg.norm(a); x = np.asarray(x, float) / 2; return np.concatenate([np.multiply.outer(np.sin(x), a), np.cos(x)[..., None]], -1)
def arc(a, b): a = nrm(a); b = nrm(b); return nrm(np.concatenate([np.cross(a, b), 1 + (a * b).sum(-1, keepdims=True)], -1))
def frm(x, y):
    """the rotation whose x axis is x and whose y axis is close to y"""
    x = nrm(x); z = nrm(np.cross(x, y)); y = np.cross(z, x); m = np.stack([x, y, z], -1); t = np.trace(m); q = np.array([m[2, 1] - m[1, 2], m[0, 2] - m[2, 0], m[1, 0] - m[0, 1], 1 + t]) if t > -.99 else None
    if q is None or q[3] < 1e-3:
        i = int(np.argmax(np.diag(m))); j, k = (i + 1) % 3, (i + 2) % 3; q = np.zeros(4); q[i] = 1 + m[i, i] - m[j, j] - m[k, k]; q[j] = m[j, i] + m[i, j]; q[k] = m[k, i] + m[i, k]; q[3] = m[k, j] - m[j, k]
    return nrm(q)
def slerp(a, b, t): b = np.where((a * b).sum(-1, keepdims=True) < 0, -b, b); return nrm(a * (1 - t) + b * t)
def part(q, ax, k): """a share of the turn of q around the axis ax"""; p = (q[..., :3] * ax).sum(-1); a = 2 * np.arctan2(p, q[..., 3]); a = (a + np.pi) % (2 * np.pi) - np.pi; s = np.sin(a * k / 2); return np.concatenate([ax * s[..., None], np.cos(a * k / 2)[..., None]], -1)

# ---------------------------------------------------------------- the packed clips (glTF with EXT_meshopt_compression, attribute mode), read by hand from the format's description
def unpack(b, count, stride, filt):
    """numbers packed in groups of 16 differences, byte plane by byte plane"""
    ver = b[0] & 15; assert b[0] >> 4 == 10 and ver == 0, b[0]; out = np.zeros((count, stride), np.uint8); size = min((8192 // stride) & ~15, 256); last = np.frombuffer(b[len(b) - stride:], np.uint8).copy(); o = 1; at = 0
    while at < count:
        n = min(size, count - at); g = (n + 15) // 16; block = np.zeros((g * 16, stride), np.uint8)
        for k in range(stride):
            head = b[o:o + (g + 3) // 4]; o += (g + 3) // 4
            for i in range(g):
                m = head[i // 4] >> (i % 4 * 2) & 3
                if m == 0: continue
                if m == 3: block[i * 16:i * 16 + 16, k] = np.frombuffer(b[o:o + 16], np.uint8); o += 16; continue
                bits = 2 if m == 1 else 4; raw = b[o:o + 2 * bits]; o += 2 * bits; full = (1 << bits) - 1
                for j in range(16):
                    v = raw[j * bits // 8] >> (8 - bits - j * bits % 8) & full
                    if v == full: v = b[o]; o += 1
                    block[i * 16 + j, k] = v
        d = block[:n].astype(np.int32); d = np.where(d & 1, -(d >> 1) - 1, d >> 1); c = (np.cumsum(d, 0) + last) & 255; out[at:at + n] = c; last = c[-1].astype(np.uint8); at += n
    if filt == 'QUATERNION':
        q = out.reshape(-1, 8).copy().view(np.int16).astype(np.float64); s = np.array(q[:, 3], int); one = (s | 3).astype(float); xyz = q[:, :3] / one[:, None] / np.sqrt(2); w = np.sqrt(np.maximum(0, 1 - (xyz ** 2).sum(1))); r = np.zeros((len(q), 4)); m = s & 3
        for i in range(3): r[np.arange(len(q)), (m + 1 + i) % 4] = xyz[:, i]
        r[np.arange(len(q)), m] = w; return r
    if filt == 'EXPONENTIAL': q = out.reshape(-1).copy().view(np.int32); e = q >> 24; m = (q << 8) >> 8; return (m.astype(np.float64) * np.exp2(e.astype(np.float64))).reshape(count, stride // 4)
    return out
def clip(name):
    b = (CLIP / (name + '.glb')).read_bytes(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); bn = b[28 + n:]; V = []
    for v in j['bufferViews']:
        e = v.get('extensions', {}).get('EXT_meshopt_compression')
        if e: V.append((unpack(bn[e.get('byteOffset', 0):e.get('byteOffset', 0) + e['byteLength']], e['count'], e['byteStride'], e.get('filter')), e['byteStride'], e.get('filter')))
        else: V.append((np.frombuffer(bn[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']], np.uint8), None, None))
    def acc(i):
        a = j['accessors'][i]; d, st, f = V[a['bufferView']]; k = {'SCALAR': 1, 'VEC3': 3, 'VEC4': 4}[a['type']]
        if f == 'QUATERNION': o = a.get('byteOffset', 0) // 8; return d[o:o + a['count']]
        if f == 'EXPONENTIAL': o = a.get('byteOffset', 0) // st; return d[o:o + a['count'], :k]
        t = {5126: np.float32, 5122: np.int16, 5120: np.int8}[a['componentType']]; q = d.reshape(-1).tobytes(); o = a.get('byteOffset', 0); s = st or k * np.dtype(t).itemsize; r = np.array([np.frombuffer(q[o + s * i:o + s * i + k * np.dtype(t).itemsize], t) for i in range(a['count'])], np.float64); return r / {5122: 32767, 5120: 127}.get(a['componentType'], 1) if a.get('normalized') else r
    N = j['nodes']; par = {c: i for i, q in enumerate(N) for c in q.get('children', [])}; T = {}; R = {}; A = j['animations'][0]; end = max(j['accessors'][s['input']]['max'][0] for s in A['samplers'])
    for c in A['channels']:
        s = A['samplers'][c['sampler']]; t = acc(s['input'])[:, 0]; v = acc(s['output']); (T if c['target']['path'] == 'translation' else R if c['target']['path'] == 'rotation' else {})[c['target']['node']] = (t, v)
    return N, par, T, R, end
def play(name, fps=20, warp=1.):
    """rotations of all source bones in the room, frame by frame, and where they are"""
    N, par, T, R, end = clip(name); m = max(2, int(round(end * fps / warp)) + 1); ts = np.linspace(0, end, m); W, P = {}, {}
    def key(D, i, d, k):
        if i not in D: return np.tile(np.array(d, float), (m, 1))
        t, v = D[i]; h = np.clip(np.searchsorted(t, ts, 'right') - 1, 0, max(len(t) - 2, 0)); g = np.minimum(h + 1, len(t) - 1); f = np.clip((ts - t[h]) / np.maximum(t[g] - t[h], 1e-9), 0, 1)[:, None]; return slerp(v[h], v[g], f) if k == 4 else v[h] * (1 - f) + v[g] * f
    def go(i):
        if i in W: return
        q, p = nrm(key(R, i, N[i].get('rotation', [0, 0, 0, 1]), 4)), key(T, i, N[i].get('translation', [0, 0, 0]), 3)
        if i in par: go(par[i]); u = par[i]; W[i] = mul(W[u], q); P[i] = P[u] + rot(W[u], p)
        else: W[i], P[i] = q, p
    [go(i) for i in range(len(N))]; nm = {N[i].get('name'): i for i in range(len(N))}; return {k: W[i] for k, i in nm.items()}, {k: P[i] for k, i in nm.items()}, end / warp, m
_r = play('rest-pose'); RW = {k: v[0] for k, v in _r[0].items()}; RP = {k: v[0] for k, v in _r[1].items()}

PB = [B.index(p) if (p := {**{b: mh.RIG[b]['parent'] for b in mh.BONES}, **{f'forearm_{s}': f'lowerarm_{s}' for s in 'lr'}, **{f'shoulder_{s}': f'clavicle_{s}' for s in 'lr'}, **{f'eye_{s}': 'head' for s in 'lr'}}[b]) in B else -1 for b in B]
FIN = ('thumb', 'index', 'middle', 'ring', 'pinky'); FPS = 20
KID = {**{f'thigh_{s}': f'calf_{s}' for s in 'lr'}, **{f'calf_{s}': f'foot_{s}' for s in 'lr'}, **{f'upperarm_{s}': f'lowerarm_{s}' for s in 'lr'}, **{f'lowerarm_{s}': f'hand_{s}' for s in 'lr'}, **{f'{f}_0{i}_{s}': f'{f}_0{i + 1}_{s}' if i < 3 else f'{f}_04_leaf_{s}' for f in FIN for i in (1, 2, 3) for s in 'lr'}}
DS = {b: nrm(RP[k] - RP[b]) for b, k in KID.items()}                      # where every limb points in the rest pose of the clips
under = lambda b: [i for i in range(NBN) if _up(i, ix[b])]
def _up(i, r):
    while i >= 0:
        if i == r: return True
        i = PB[i]
    return False
def turns(name, fps=FPS, warp=1.):
    """a clip as turns of our bones away from the rest pose: frames x bones x 4, and where the pelvis goes"""
    W, P, end, m = play(name, fps, warp); D = np.zeros((m, NBN, 4)); D[..., 3] = 1
    for b, i in ix.items():
        if b in W: D[:, i] = mul(W[b], inv(RW[b]))
    for s in 'lr': twist(D, s)
    D[:, ix['eye_l']] = D[:, ix['eye_r']] = D[:, ix['head']]; return D, P['pelvis'] - RP['pelvis'], end
def twist(D, s):
    """the turn of the hand is spread along the lower arm, the roll of the upper arm fades toward the shoulder"""
    a = DS['lowerarm_' + s]; u, l, h = (D[..., ix[q + s], :].copy() for q in ('upperarm_', 'lowerarm_', 'hand_')); D[..., ix['lowerarm_' + s], :] = mul(l, part(mul(inv(u), l), a, -.8)); D[..., ix['forearm_' + s], :] = mul(l, part(mul(inv(l), h), a, .85)); c = D[..., ix['clavicle_' + s], :]; D[..., ix['shoulder_' + s], :] = mul(u, part(mul(inv(c), u), DS['upperarm_' + s], -.7))
def bend(D, b, ax, a):
    """turns a bone and all that hangs on it around an axis of the room. a: degrees, one number or one a frame"""
    q = axis(ax, np.radians(np.broadcast_to(np.asarray(a, float), D.shape[:1])))
    for i in under(b): D[:, i] = mul(q, D[:, i])
    return D
def fk(D, root, J, A):
    """places of all joints"""
    W = mul(D, A[None]); P = np.zeros(D.shape[:2] + (3,)); P[:, 0] = J[0] + root
    for i in range(1, NBN): u = PB[i]; P[:, i] = P[:, u] + rot(W[:, u], np.broadcast_to(J[i] - J[u], P[:, i].shape))
    return W, P
def reach(D, s, P0, hand, pole, L=(None, None)):
    """arm: the hand goes to a place, the elbow toward pole. All in the skeleton of the clips. hand, pole: frames x 3"""
    a = RP['upperarm_' + s]; l1 = np.linalg.norm(RP['lowerarm_' + s] - a); l2 = np.linalg.norm(RP['hand_' + s] - RP['lowerarm_' + s]); sh = P0; d = hand - sh; r = np.linalg.norm(d, axis=1, keepdims=True); r = np.clip(r, .12, (l1 + l2) * .995); d = nrm(d); x = (l1 ** 2 - l2 ** 2 + r ** 2) / (2 * r); h = np.sqrt(np.maximum(l1 ** 2 - x ** 2, 0)); k = pole - (pole * d).sum(1, keepdims=True) * d; e = sh + d * x + nrm(k) * h; w = sh + d * r
    for f in range(len(D)):
        u, l = nrm(e[f] - sh[f]), nrm(w[f] - e[f]); n = np.cross(u, l); n = nrm(n) if np.linalg.norm(n) > 1e-4 else nrm(np.cross(u, [0, 0, 1.]))
        for b, v in (('upperarm_', u), ('lowerarm_', l)): D[f, ix[b + s]] = mul(frm(v, n), inv(frm(DS[b + s], np.cross(DS['upperarm_' + s], [0, 0, 1.]))))
    return D
def hold(D, s, fwd, side):
    """the hand: fingers point along fwd, from little finger to index along side (frames x 3 or 3)"""
    f0 = nrm(RP['middle_01_' + s] - RP['hand_' + s]); s0 = nrm(RP['index_01_' + s] - RP['pinky_01_' + s]); fwd = np.broadcast_to(fwd, (len(D), 3)); side = np.broadcast_to(side, (len(D), 3)); q = np.array([mul(frm(a, b), inv(frm(f0, s0))) for a, b in zip(fwd, side)]); old = D[:, ix['hand_' + s]].copy(); D[:, ix['hand_' + s]] = q
    for i in under('hand_' + s)[1:]: D[:, i] = mul(q, mul(inv(old), D[:, i]))
def curl(D, s, a, spread=0.):
    """fingers bend by a degrees at each joint (thumb less)"""
    n = len(D)
    for f in FIN:
        for i in (1, 2, 3):
            ax = np.cross(DS[f'middle_01_{s}'], [0, 1., 0]) if f != 'thumb' else np.array([0, 1., 0]) * (1 if s == 'l' else -1); h = D[:, ix['hand_' + s]]; base = h if i == 1 else D[:, ix[f'{f}_0{i - 1}_{s}']]; k = (a * (.9 if i == 1 else 1.1 if i == 2 else .8)) if f != 'thumb' else a * .35; D[:, ix[f'{f}_0{i}_{s}']] = mul(base, axis(ax, np.radians(np.broadcast_to(-k, (n,)))))
def hands():
    """finger poses, each finger bone seen from its parent. The reference pose spreads the fingers like a fan; here they lie side by side, bend more toward the little finger, and the thumb rests beside the index finger.
    bends: knuckle, middle joint, last joint in degrees; fan: sideways, toward the thumb is plus; thumb: where its three bones point, along the palm, toward the thumb's side, out of the palm"""
    K = dict(relax=dict(index=(25, 34, 20, .6), middle=(32, 40, 24, 0.), ring=(37, 45, 27, -.2), pinky=(41, 47, 28, -1.), thumb=((.80, .47, .37), (.94, .17, .30), (.97, .02, .24))),
             open=dict(index=(4, 12, 7, 4.), middle=(9, 15, 9, 0.), ring=(14, 20, 11, -3.), pinky=(17, 24, 13, -7.), thumb=((.74, .60, .30), (.86, .46, .22), (.90, .41, .14))),
             fist=dict(index=(46, 66, 34, 0.), middle=(52, 72, 38, 0.), ring=(56, 74, 40, 0.), pinky=(58, 72, 38, -1.), thumb=((.80, .40, .45), (.88, .05, .47), (.80, -.32, .51))),
             spread=dict(index=(-4, 18, 12, 9.), middle=(2, 20, 13, 1.), ring=(5, 22, 14, -7.), pinky=(6, 24, 14, -15.), thumb=((.66, .70, .26), (.74, .64, .20), (.80, .58, .14))))
    out = {}
    for nm, k in K.items():
        o = []
        for s in 'lr':
            fwd = nrm(RP['middle_01_' + s] - RP['hand_' + s]); side = RP['index_01_' + s] - RP['pinky_01_' + s]; side = nrm(side - fwd * (side @ fwd)); palm = np.cross(fwd, side) * (1 if s == 'l' else -1); assert palm[1] < -.5, palm
            for f in FIN:
                last = np.array([0, 0, 0, 1.]); sm = 0.
                for i in (1, 2, 3):
                    d = DS[f'{f}_0{i}_{s}']
                    if f == 'thumb': v = k[f][i - 1]; q = arc(d, fwd * v[0] + side * v[1] + palm * v[2])
                    else: t = np.radians(k[f][3]); t = fwd * np.cos(t) + side * np.sin(t); sm += k[f][i - 1]; q = mul(axis(np.cross(t, palm), np.radians(sm)), arc(d, t))
                    o.append(mul(inv(last), q)); last = q
        out[nm] = np.round(nrm(np.array(o)), 4).ravel().tolist()
    return dict(bones=[ix[f'{f}_0{i}_{s}'] for s in 'lr' for f in FIN for i in (1, 2, 3)], **out)
def srcjoints(D, root):
    J = np.array([RP[b] if b in RP else np.zeros(3) for b in B]); 
    for s in 'lr': J[ix['forearm_' + s]] = J[ix['lowerarm_' + s]]; J[ix['shoulder_' + s]] = J[ix['upperarm_' + s]]; J[ix['eye_' + s]] = J[ix['head']]
    A = np.zeros((NBN, 4)); A[:, 3] = 1; return fk(D, root, J, A)[1]
def mirror(D, r):
    """left and right change places"""
    o = np.array([ix[b[:-2] + ('_r' if b.endswith('_l') else '_l')] if b.endswith(('_l', '_r')) else i for i, b in enumerate(B)]); q = D[:, o] * [1, -1, -1, 1]; return q, r * [-1, 1, 1]
def loop(D, root, k):
    """the last k frames run into the first, so that the move can go round"""
    n = len(D) - k; t = (np.arange(k) + 1) / (k + 1); t = t * t * (3 - 2 * t); D2 = D[:n].copy(); r = root[:n].copy()
    for i in range(k): D2[i] = slerp(D[n + i], D[i], t[i]); r[i] = root[n + i] * (1 - t[i]) + root[i] * t[i]
    return D2, r
def many(D, root, times): return np.concatenate([D[:-1]] * times + [D[-1:]]), np.concatenate([root[:-1]] * times + [root[-1:]])
def wave(n, *q):
    """slow wandering that comes back to its start: (how strong, how many times)"""
    t = np.arange(n) / n * 2 * np.pi; return sum(a * np.sin(t * k + p) for a, k, p in q)

# ---------------------------------------------------------------- each person's own bones
def fit(J, T):
    A = np.zeros((NBN, 4)); A[:, 3] = 1; Jt = {b: J[ix[b]] for b in B}
    for s in 'lr':
        for b in ('thigh_', 'calf_'): p = A[ix['thigh_' + s]] if b == 'calf_' else np.array([0, 0, 0, 1.]); d = nrm(Jt[KID[b + s]] - Jt[b + s]); A[ix[b + s]] = mul(arc(rot(p, d), DS[b + s]), p)
        f, g = Jt['ball_' + s] - Jt['foot_' + s], RP['ball_' + s] - RP['foot_' + s]; y = arc(np.array([f[0], 0, f[2]]), np.array([g[0], 0, g[2]])); A[ix['foot_' + s]] = A[ix['ball_' + s]] = y
        p = np.array([0, 0, 0, 1.])
        for b in ('upperarm_', 'lowerarm_'): d = nrm(Jt[KID[b + s]] - Jt[b + s]); p = mul(arc(rot(p, d), DS[b + s]), p); A[ix[b + s]] = p
        A[ix['shoulder_' + s]] = A[ix['upperarm_' + s]]; h = mul(frm(RP['middle_01_' + s] - RP['hand_' + s], RP['index_01_' + s] - RP['pinky_01_' + s]), inv(frm(Jt['middle_01_' + s] - Jt['hand_' + s], Jt['index_01_' + s] - Jt['pinky_01_' + s]))); A[ix['hand_' + s]] = h; a = DS['lowerarm_' + s]; A[ix['forearm_' + s]] = mul(part(mul(h, inv(p)), a, .85), p)
        for f in FIN:
            p = h
            for i in (1, 2, 3): b = f'{f}_0{i}_{s}'; d = nrm((Jt[f'{f}_0{i + 1}_{s}'] if i < 3 else T[ix[b]]) - Jt[b]); p = mul(arc(rot(p, d), DS[b]), p); A[ix[b]] = p
    return A
LEG = sum(np.linalg.norm(RP[a] - RP[b]) for a, b in (('thigh_l', 'calf_l'), ('calf_l', 'foot_l'))) + RP['foot_l'][1]
def soles(W, P, J):
    """heel, ball and toe of both feet"""
    o = []
    for s in 'lr':
        a, b = ix['foot_' + s], ix['ball_' + s]
        for i, v in ((a, [0, -J[a, 1], -.050]), (a, [J[b, 0] - J[a, 0], -J[a, 1], J[b, 2] - J[a, 2]]), (b, [0, -J[b, 1], .075])): o.append(P[:, i] + rot(W[:, i], np.broadcast_to(np.array(v, float), P[:, i].shape)))
    return np.stack(o, 1)

def mean(Q):
    """the turn in the middle of many (frames x 4)"""
    return nrm((Q * np.sign((Q * Q[:1]).sum(-1, keepdims=True) + 1e-12)).sum(0))
def deg(*a):
    """forward, to the left side, around: degrees"""
    X, Y, Z = np.eye(3); return mul(axis(Y, np.radians(a[2])), mul(axis(X, np.radians(a[0])), axis(Z, -np.radians(a[1]))))
def legs(D, root, feet, knee=.9985):
    """both legs from the hips to the places where the feet stand. feet: for l and r the ankle (x, z) and by how many degrees the foot is turned out"""
    P = srcjoints(D, root)
    for s, (x, z, out) in zip('lr', feet):
        a = np.radians(out) * (1 if s == 'l' else -1); H = P[:, ix['thigh_' + s]]; A = np.array([x, RP['foot_' + s][1], z]); l1, l2 = np.linalg.norm(RP['calf_' + s] - RP['thigh_' + s]), np.linalg.norm(RP['foot_' + s] - RP['calf_' + s]); d = A - H; r = np.linalg.norm(d, axis=1, keepdims=True); d = d / r; r = np.minimum(r, (l1 + l2) * .9995); k = np.array([np.sin(a * .8), 0, np.cos(a * .8)]); k = nrm(k - (d @ k)[:, None] * d); q = (l1 ** 2 - l2 ** 2 + r ** 2) / (2 * r); h = np.sqrt(np.maximum(l1 ** 2 - q ** 2, 0)); u = nrm(d * q + k * h); l = nrm(d * r - u * l1); n = np.cross(k, d)
        for b, v in (('thigh_', u), ('calf_', l)): D[:, ix[b + s]] = np.array([mul(frm(v[f], n[f]), inv(frm(DS[b + s], np.array([1., 0, 0])))) for f in range(len(D))])
        D[:, ix['foot_' + s]] = D[:, ix['ball_' + s]] = axis([0, 1, 0], a)
    return D
def upright(D, root, feet, live=.6, trunk=(1.5, -2.5, -2., .5, 1.5, 0.), roll=0., sway=(.007, .006), seed=1, knee=.9992):
    """somebody who stands at ease: the trunk over the feet, the knees all but straight, the feet a little turned out, the arms hanging. Of the recording only the small movements stay (live: the share)"""
    n = len(D); D = D.copy(); t = np.arange(n) / (n - 1) * 2 * np.pi; R = np.random.default_rng(seed); w = lambda a: sum(a / (k + 1) * np.sin(t * (k + 1) + R.random() * 6.28) for k in range(4)); arm = [ix[b + s] for s in 'lr' for b in ('clavicle_', 'shoulder_', 'upperarm_', 'lowerarm_', 'forearm_', 'hand_')]; c0 = D[:, ix['spine_03']].copy()
    for b, f in zip(('pelvis', 'spine_01', 'spine_02', 'spine_03', 'neck_01', 'head'), trunk):
        q = D[:, ix[b]]; m = mean(q); one = np.array([0, 0, 0, 1.]); v = mul(q, inv(m)); v = v * np.sign(v[:, 3:] + 1e-12); D[:, ix[b]] = mul(slerp(np.broadcast_to(one, v.shape), v, live), deg(f, roll * (b == 'pelvis'), 0))
    D[:, ix['eye_l']] = D[:, ix['eye_r']] = D[:, ix['head']]; root = np.stack([w(sway[0]), np.zeros(n), w(sway[1])], 1); fx = np.mean([f[0] for f in feet]); fz = np.mean([f[1] for f in feet]) - RP['foot_l'][2]; root = root + [fx, 0, fz]; P = srcjoints(D, root); low = 9
    for s, (x, z, o) in zip('lr', feet): L = np.linalg.norm(RP['calf_' + s] - RP['thigh_' + s]) + np.linalg.norm(RP['foot_' + s] - RP['calf_' + s]); H = P[:, ix['thigh_' + s]]; low = np.minimum(low, RP['foot_' + s][1] + np.sqrt((L * knee) ** 2 - (H[:, 0] - x) ** 2 - (H[:, 2] - z) ** 2) - H[:, 1])
    root[:, 1] += np.convolve(np.r_[low[-9:], low, low[:9]], np.ones(9) / 9, 'same')[9:-9]; legs(D, root, feet)
    c = D[:, ix['spine_03']]   # the arms: hanging, elbows a little bent, the hands turned in; what each person really does with them is worked out in the page
    for s, g in (('l', 1), ('r', -1)):
        for b in ('clavicle_',): D[:, ix[b + s]] = mul(c, deg(0, g * -2., 0))
        u, l = nrm(np.array([g * .15, -1., -.03])), nrm(np.array([g * .04, -1., .26])); q = mul(axis([0, 1, 0], 0), np.array([0, 0, 0, 1.])); ny = nrm(np.cross(u, l))
        for b, v in (('upperarm_', u), ('lowerarm_', l)): D[:, ix[b + s]] = mul(frm(v, ny), inv(frm(DS[b + s], np.cross(DS['upperarm_' + s], [0, 0, 1.]))))
        hold(D, s, nrm(np.array([g * -.02, -1., .20])), nrm(np.array([g * -.35, .15, .9])))
        for i in under('hand_' + s)[1:]: D[:, i] = D[:, ix['hand_' + s]]
        curl(D, s, 20); twist(D, s)
    return D, root
# where the feet stand: (sideways, ahead, turned out) for the left and the right one
STEP = dict(a=((.092, -.052, 9), (-.112, -.002, 25)), b=((.112, -.002, 25), (-.092, -.052, 9)), c=((.140, -.050, 14), (-.140, -.044, 15)), d=((.100, -.075, 12), (-.125, .020, 21)), e=((.120, -.012, 20), (-.096, -.050, 10)))

# ---------------------------------------------------------------- the moves
M = {}
def add(name, D, root, end, kind, ground='feet', **k): M[name] = dict(D=D, root=root, end=float(end), kind=kind, ground=ground, **k)
def gait(name, src, warp=1., **k): D, r, e = turns(src, 24, warp); r = r - [r[:, 0].mean(), 0, 0]; add(name, D, r * [1, 1, 0], e, 'loop', gait=1, **k)
def make():
    import record as rc
    Y, X, Z = np.array([0, 1., 0]), np.array([1., 0, 0]), np.array([0, 0, 1.])
    # walking and running: one round out of a recording, turned along +z, the way itself taken out
    for nm, src, lo, hi in (('walk', '35_01', .9, 1.35), ('walk2', '07_01', .9, 1.35), ('walk3', '104_19', .9, 1.4), ('walk4', '105_31', .9, 1.4), ('jog', '35_17', .55, .9), ('jog2', '16_35', .55, .9), ('run', '09_03', .5, .85)):
        f = 30; D, r, e = rc.turns(src, fps=f); w = min(len(D), 120); s = max(range(0, max(1, len(D) - w + 1), 15), key=lambda s: np.hypot(*(r[s + w - 1] - r[s])[[0, 2]])); D, r, v = rc.straight(D[s:s + w], r[s:s + w]); E, a, b = rc.cycle(D, r, lo, hi, f); k = min(6, len(D) - b - 1); D, r = loop(D[a:b + k], r[a:b + k], k) if k > 1 else (D[a:b], r[a:b]); D, r = np.concatenate([D, D[:1]]), np.concatenate([r, r[:1]]); add(nm, D, r - [r[:, 0].mean(), 0, r[:, 2].mean()], (len(D) - 1) / f, 'loop', gait=1)
    def still(src, t0, t1, lo, hi, turn=True, blend=10):
        """a stretch of standing that can go round"""
        D, r, e = rc.turns(src, t0, t1, FPS); E, a, b = rc.cycle(D, r, lo, hi, FPS); k = min(blend, len(D) - b - 1); D, r = loop(D[a:b + k], r[a:b + k], k) if k > 1 else (D[a:b], r[a:b]); fw = rot(D[:, ix['spine_02']], Z).mean(0); q = axis(Y, -np.arctan2(fw[0], fw[2])) if turn else np.array([0, 0, 0, 1.]); D = mul(q, D); r = rot(q, r); r = r - [r[:, 0].mean(), 0, r[:, 2].mean()]; D, r = np.concatenate([D, D[:1]]), np.concatenate([r, r[:1]]); print(f'   {src} {t0:.1f}-{t1:.1f}: loop {(b - a) / FPS:.1f} s, seam {E:.3f}'); return D, r, (len(D) - 1) / FPS
    def level(D, want=0.):
        """the head looks straight ahead on the whole"""
        f = rot(D[:, ix['head']], Z); a = np.degrees(np.arcsin(np.clip(f[:, 1].mean(), -1, 1))); bend(D, 'neck_01', X, (a - want) * .4); bend(D, 'head', X, (a - want) * .6); return D
    def calm(D, k):
        """the head keeps only a share of what it does against the chest, and looks ahead on the whole"""
        c = D[:, ix['spine_03']].copy(); one = np.array([0, 0, 0, 1.]); n0, h0 = mul(inv(c), D[:, ix['neck_01']]), mul(inv(c), D[:, ix['head']]); n1 = slerp(np.broadcast_to(one, n0.shape), n0 * np.sign(n0[:, 3:] + 1e-9), k); h1 = slerp(np.broadcast_to(one, h0.shape), h0 * np.sign(h0[:, 3:] + 1e-9), k); D[:, ix['neck_01']] = mul(c, n1); D[:, ix['head']] = mul(c, h1); f = rot(D[:, ix['head']], Z).mean(0); y = np.degrees(np.arctan2(f[0], f[2])); bend(D, 'neck_01', Y, -y * .4); bend(D, 'head', Y, -y * .6); D[:, ix['eye_l']] = D[:, ix['eye_r']] = D[:, ix['head']]; return level(D, -2)
    for g in ('walk', 'walk2', 'walk3', 'walk4', 'jog', 'jog2', 'run'): level(M[g]['D'], -4)
    D, r, e = still('113_21', .5, 11.3, 7, 10.5); calm(D, .22); D3, r3 = mirror(D, r); D3 = np.concatenate([D3[90:], D3[1:91]]); add('stand', *upright(D, r, STEP['a']), e, 'loop'); add('stand3', *upright(D3, r3, STEP['b'], seed=2), e, 'loop')
    D, r, e = still('111_28', 2.55, 8.4, 4.7, 5.4, blend=8); add('stand2', *upright(calm(D, .4), r, STEP['c'], live=.5, seed=3), e, 'loop')
    D, r, e = still('113_21', .5, 11.3, 7, 10.5); D, r = upright(calm(D, .15), r, STEP['d'], seed=4); n = len(D); t = np.arange(n) / (n - 1); K = [0, .05, .20, .27, .33, .47, .55, .63, .78, .88, 1]; yw = np.interp(t, K, [0, 40, 46, 16, -34, -58, -52, -8, 14, 0, 0]); ease = lambda y: np.convolve(np.r_[np.repeat(y[:1], 9), y, np.repeat(y[-1:], 9)], np.hanning(21)[1:-1] / np.hanning(21).sum(), 'valid'); yw = ease(yw); up = ease(np.interp(t, K, [0, -3, 5, -6, 1, -9, 4, -3, -10, 0, 0]))
    for b, k in (('spine_02', .12), ('spine_03', .14), ('neck_01', .30), ('head', .44)): bend(D, b, Y, yw * k)
    bend(D, 'head', X, up); add('look', D, r, e, 'loop')
    D, r, e = still('19_08', 1.5, 16.5, 9, 14); add('talk', *upright(calm(D, .6), r, STEP['e'], live=.7, seed=5), e, 'loop')
    D, r, e = still('18_08', .5, 10., 6, 9); add('listen', *upright(calm(D, .5), r, STEP['c'], live=.6, seed=6), e, 'loop')
    # fright: hands come up to the chest (recorded), the face goes up to the sky and the body leans away
    D, r, e = rc.turns('79_73', 1.2, 5.6, FPS); D, r = D[::1], r[::1]; n = len(D); t = np.arange(n) / FPS * 2.1; keep = t < 1.9; idx = np.minimum((np.arange(n)[keep]), n - 1); g = np.arange(0, 1.75, 1 / FPS) * 2.0 * FPS; g = np.concatenate([g, g[-1] + np.arange(1, 50) * .55]); g = g[g < n - 1]; a = np.floor(g).astype(int); D = slerp(D[a], D[a + 1], (g - a)[:, None, None]); r = r[a]; n = len(D); fw = rot(D[:4, ix['spine_02']], Z).mean(0); q = axis(Y, -np.arctan2(fw[0], fw[2])); D = mul(q, D); r = rot(q, r); r = r - [r[0, 0], 0, r[0, 2]]; calm(D, .25); t = np.arange(n) / FPS; on = np.clip(t / .42, 0, 1); on = on * on * (3 - 2 * on); tr = np.sin(t * 41) * .5 + np.sin(t * 57 + 1) * .5
    bend(D, 'spine_01', X, -4 * on); bend(D, 'spine_02', X, -6 * on); bend(D, 'spine_03', X, -7 * on + tr * .4 * on); bend(D, 'neck_01', X, -13 * on); bend(D, 'head', X, -17 * on + tr * .5 * on); bend(D, 'head', Y, np.sin(t * 1.25) * 6 * on); add('fright', D, r, (n - 1) / FPS, 'hold', fear=1., back=(int(n * .55), n))
    # down, with the arms over the head (recorded)
    D, r, e = rc.turns('139_09', 1.35, 4.2, FPS); fw = rot(D[:4, ix['spine_02']], Z).mean(0); q = axis(Y, -np.arctan2(fw[0], fw[2])); D = mul(q, D); r = rot(q, r); r = r - [r[0, 0], 0, r[0, 2]]; low = srcjoints(D, r)[:, ix['head'], 1]; c = int(np.argmin(low)); a = max(0, c - 22); h = np.arange(a, c + 1); D1, r1 = D[h], r[h]; k = 44; t = np.arange(1, k + 1) / FPS; H = np.repeat(D1[-1:], k, 0); tr = np.sin(t * 43) * .5 + np.sin(t * 61 + 1) * .5; [bend(H, b, X, tr * s + np.sin(t * 2.2) * .8) for b, s in (('spine_02', .5), ('spine_03', .7), ('head', 1.0))]; D = np.concatenate([D1, H]); r = np.concatenate([r1, np.repeat(r1[-1:], k, 0)]); add('duck', D, r, (len(D) - 1) / FPS, 'hold', fear=.9, back=(len(D1) + 1, len(D)))
    # falling is getting up, played backwards and fast; so lying and getting up go on from there without a jump
    for nm, src, t0, t1, fast in (('', '139_16', .9, 3.75, 2.05), ('2', '140_08', 1.2, 4.6, 2.2)):
        D, r, e = rc.turns(src, t0, t1, 30); fw = rot(D[-6:, ix['spine_02']], Z).mean(0); q = axis(Y, -np.arctan2(fw[0], fw[2])); D = mul(q, D); r = rot(q, r); r = r - [r[-1, 0], 0, r[-1, 2]]; n = len(D); add('getup' + nm, D[::1], r[::1], (n - 1) / 30 / 1.15, 'once', 'body', fear=.25)
        g = np.linspace(0, 1, int(n / fast * 24 / 30) + 1); g = g ** 1.25 * .93 + g * .07; f = (1 - g) * (n - 1); a = np.minimum(np.floor(f).astype(int), n - 2); F = slerp(D[a], D[a + 1], (f - a)[:, None, None]); u = (f - a)[:, None]; add('fall' + nm, F, r[a] * (1 - u) + r[a + 1] * u, (len(F) - 1) / 24, 'once', 'body', fear=.8)
        k = 60; t = np.arange(k) / k * 2 * np.pi; H = np.repeat(D[:1], k, 0); bend(H, 'spine_02', X, np.sin(t) * .9); bend(H, 'spine_03', X, np.sin(t - .4) * .7); bend(H, 'head', X, np.sin(t) * -.8); H = np.concatenate([H, H[:1]]); add('lie' + nm, H, np.repeat(r[:1], k + 1, 0), 3.4, 'loop', 'body', fear=.1, eyes=1. if nm else .8)
    # for those who meet something out of a legend (67_fear.js): creeping with the hands before the chest (recorded; run backward it is backing away), kneeling behind something and running for one's life (Mesh2Motion, CC0)
    f = 30; D, r, e = rc.turns('142_17', 22.8, 25.6, fps=f); D, r, v = rc.straight(D, r); E, a, b = rc.cycle(D, r, .9, 1.9, f); k = min(6, len(D) - b - 1); D, r = loop(D[a:b + k], r[a:b + k], k); D, r = np.concatenate([D, D[:1]]), np.concatenate([r, r[:1]]); level(D, 4); add('creep', D, r - [r[:, 0].mean(), 0, r[:, 2].mean()], (len(D) - 1) / f, 'loop', gait=1); print(f'   creep: loop {(b - a) / f:.2f} s, seam {E:.3f}')
    for nm, src in (('sprint', 'sprint'), ('sprint2', 'run-female')): gait(nm, src); level(M[nm]['D'], -4)
    D, r, e = turns('crouch-idle', 20); level(D, 6); add('crouch', D, r - [r[:, 0].mean(), 0, r[:, 2].mean()], e, 'loop')
    return M
if __name__ == '__main__':
    make(); SS = [assemble.get(c) for c in CAST]; people = []
    for S in SS:
        A = fit(S.J, S.T); leg = np.mean([np.linalg.norm(S.J[ix['calf_' + s]] - S.J[ix['thigh_' + s]]) + np.linalg.norm(S.J[ix['foot_' + s]] - S.J[ix['calf_' + s]]) + S.J[ix['foot_' + s], 1] for s in 'lr']); k = leg / LEG; sp = {}
        for nm, m in M.items():
            if not m.get('gait'): continue
            W, P = fk(m['D'][:-1], m['root'][:-1] * k, S.J, A); F = soles(W, P, S.J); y = F[..., 1].min(1, keepdims=True); n = len(F); v = (np.roll(F[..., 2], -1, 0) - np.roll(F[..., 2], 1, 0)) / (2 * m['end'] / n); vy = np.abs(np.roll(F[..., 1], -1, 0) - np.roll(F[..., 1], 1, 0)) / (2 * m['end'] / n); c = (F[..., 1] < y.min() + .03) & (vy < .5); c = c if c.sum() > 3 else F[..., 1] < y.min() + .03; sp[nm] = float(np.median(-v[c])); m.setdefault('slip', []).append(float(np.percentile(np.abs(v[c] + sp[nm]), 60)))
        people.append(dict(fit=np.round(A, 5).ravel().tolist(), k=round(float(k), 4), speed={a: round(b, 3) for a, b in sp.items()}))
    mv = {}; tot = 0
    for nm, m in M.items():
        D = m['D']; L = D.copy()
        for i in range(NBN):
            if PB[i] >= 0: L[:, i] = mul(inv(D[:, PB[i]]), D[:, i])
        L = nrm(L[:, :56]); 
        for f in range(1, len(L)): s = (L[f] * L[f - 1]).sum(-1) < 0; L[f][s] *= -1
        src = srcjoints(D, m['root']); J0 = np.array([RP.get(b, np.zeros(3)) for b in B]); A0 = np.zeros((NBN, 4)); A0[:, 3] = 1; W, P = fk(D, m['root'], J0, A0); low = soles(W, P, J0)[..., 1].min(1); lift = np.maximum(low - low.min() - .010, 0) if nm in ('jog', 'jog2', 'run', 'sprint', 'sprint2') else np.zeros(len(low)); root = np.c_[m['root'], lift]; q = {k: v for k, v in m.items() if k in ('kind', 'ground', 'fear', 'back', 'eyes')}; q.update(sec=round(m['end'], 4), q=np.round(L * 32767).astype(np.int16), p=np.round(root * 8000).astype(np.int16)); mv[nm] = q; tot += len(L)
        print(f"{nm:8s} {m['end']:5.2f} s {len(L):4d} frames" + (f"  speed {people[0]['speed'][nm]:.2f} m/s, slips {np.mean(m['slip']):.2f} m/s" if m.get('gait') else ''))
    pickle.dump(dict(moves=mv, people=people, head=dict(mb=56, hands=hands())), open('/tmp/people/moves.pkl', 'wb')); print(tot, 'frames', tot * 56 * 8 / 1e6, 'MB')
