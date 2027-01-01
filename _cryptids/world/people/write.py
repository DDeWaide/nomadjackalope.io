"""The file that ships. Packed with gzip; inside: 'PPL1', length of a JSON text, the text, then blocks of numbers, each starting at a multiple of 4.
A person: one set of points for all three levels of detail (the points of level 2 come first, then those only level 1 needs, then the rest) and three lists of triangles."""
import numpy as np, json, struct, gzip, pathlib, poses
import cloth as threads
from parts import *
GROUP = [('head', ['head', 'neck_01', 'eye_l', 'eye_r']), ('chest', ['spine_02', 'spine_03', 'clavicle_l', 'clavicle_r']), ('belly', ['pelvis', 'spine_01'])]
for s in 'lr': GROUP += [('upperarm_' + s, ['upperarm_' + s, 'shoulder_' + s]), ('lowerarm_' + s, ['lowerarm_' + s, 'forearm_' + s]), ('hand_' + s, ['hand_' + s] + [f'{f}_0{i}_{s}' for f in ('index', 'middle', 'ring', 'pinky', 'thumb') for i in (1, 2, 3)]), ('thigh_' + s, ['thigh_' + s]), ('shin_' + s, ['calf_' + s]), ('foot_' + s, ['foot_' + s, 'ball_' + s])]
GROUP += [('prop', [])]   # what the hand holds
BOX = 1.28   # places are stored as -1..1 of this many meters around (0, 1.05, 0)
def cachewise(F, n, size=20):
    """triangles in an order that lets the graphics chip use each point again (Tipsify)"""
    F = np.asarray(F); m = len(F)
    if m < 4: return F
    adj = [[] for _ in range(n)]
    for t, f in enumerate(F):
        for v in f: adj[v].append(t)
    live = np.array([len(a) for a in adj]); stamp = np.zeros(n, int); done = np.zeros(m, bool); out = []; f = int(F[0, 0]); s = size + 1; dead = []; i = 0
    while f >= 0:
        near = []
        for t in adj[f]:
            if done[t]: continue
            for v in F[t]:
                dead.append(int(v)); near.append(int(v)); live[v] -= 1
                if s - stamp[v] > size: stamp[v] = s; s += 1
            out.append(t); done[t] = True
        best, bp = -1, -1
        for v in near:
            if live[v] > 0:
                p = s - stamp[v] if s - stamp[v] + 2 * live[v] <= size else 0
                if p > bp: best, bp = v, p
        if best < 0:
            while dead:
                v = dead.pop()
                if live[v] > 0: best = v; break
            while best < 0 and i < n:
                if live[i] > 0: best = i
                i += 1
        f = best
    return F[out]
SKIRT = dict(wool=dict(top=.050, high=.110, pull=.038, calf=.30), floral=dict(top=.045, high=.080, pull=.035, calf=.90))
def skirted(S):
    """a skirt in a walk. What it always covers of the legs is drawn in (pull, in meters) from the hem on and closed above it (top, over the hem): so no knee and no thigh comes through the cloth. It begins earliest on the inner side in front, which the other leg pushes through the cloth; at the back, where one looks up under a lifted hem, a leg stays whole farther up (high). Which leg a place in front goes with is asked anew, now that the cloth has fallen; the back of its hem goes along with the calf that swings up behind (calf: the share). Only places, bones and triangles change, never a place in the picture: the pictures stay as they are"""
    for g in S.P:
        if g.name not in SKIRT: continue
        o = SKIRT[g.name]; J = S.J; sk = S.skin; y0 = J[ix['thigh_l'], 1]; knee = J[ix['calf_l'], 1]; F = g.pid[g.f]; E = np.sort(np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]), 1); u, c = np.unique(E, axis=0, return_counts=True); X = np.zeros((g.pid.max() + 1, 3)); X[g.pid] = g.x; rim = X[np.unique(u[c == 1])]; rim = rim[rim[:, 1] < y0 - .15]; rt = cKDTree(rim[:, [0, 2]])
        w = g.w.astype(np.float64); wide = abs(J[ix['thigh_l'], 0]) * .86; one = smooth(-wide, wide, g.x[:, 0]); low = smooth(y0 - .04, y0 - .16, g.x[:, 1]) * smooth(J[ix['calf_l'], 2] - .05, J[ix['calf_l'], 2] + .03, g.x[:, 2]) * (w[:, [ix[z + s] for z in ('thigh_', 'calf_') for s in 'lr']].sum(1) > .5); back = smooth(knee + .10, knee - .08, g.x[:, 1]) * smooth(.02, -.05, g.x[:, 2] - J[ix['calf_l'], 2])
        for z in ('thigh_', 'calf_'): l, r = ix[z + 'l'], ix[z + 'r']; both = w[:, l] + w[:, r]; w[:, l] += (both * one - w[:, l]) * low; w[:, r] = both - w[:, l]
        for s in 'lr': t, c_ = ix['thigh_' + s], ix['calf_' + s]; more = np.minimum(np.maximum(o['calf'] * back * (w[:, t] + w[:, c_]) - w[:, c_], 0), w[:, t]); w[:, t] -= more; w[:, c_] += more
        g.w = w.astype(np.float32)
        leg = sk.w[:, [ix[z + s] for z in ('thigh_', 'calf_') for s in 'lr']].sum(1) > .5; d, j = rt.query(sk.x[:, [0, 2]], k=4); h = sk.x[:, 1] - rim[j, 1].mean(1); x = sk.x.copy(); top = np.full(len(x), o['top'])
        for s in 'lr':
            a, b = J[ix['thigh_' + s]], J[ix['calf_' + s]]; m = leg & ((x[:, 0] > 0) == (a[0] > 0)); d_ = (b - a) / np.linalg.norm(b - a); ax = a + ((x - a) @ d_)[:, None] * d_; r = x - ax; l = np.maximum(np.linalg.norm(r, axis=1), 1e-6); front = smooth(-.75, -.15, r[:, 2] / l); inner = front * smooth(-.1, .5, -np.sign(a[0]) * r[:, 0] / l); t = o['high'] + (o['top'] - o['high']) * front - .012 * inner; q = smooth(.05 - .065 * front - .030 * inner, t, h); t = t + front * .012 + inner * .035; over = np.maximum(h - t, 0); y = ax + r * np.where(over > 0, .30, 1 - np.minimum((o['pull'] + .010 * inner) * q / l, .7))[:, None] + d_ * (over / -d_[1])[:, None]; x[m] = y[m]; top[m] = t[m]
        sk.x = x; gone = leg & (h > top); sk.lod = [f[~gone[f].all(1)] for f in sk.lod]
def pack(SS, pics, SIDE=4096):
    import mend
    for S in SS: n = mend.hands(S); print('  ', S.c['name'], 'middle form of the skin %d > %d, edges %d, insteps %d, tongue %d' % mend.faces(S)); skirted(S); print('  ', S.c['name'], 'hands %d triangles,' % n, 'belly %d triangles, loose tufts taken away %d' % mend.mend(S, SKIRT), flush=True)
    blob = bytearray(); J = dict(pics=pics, bones=B, parents=[], groups=[g[0] for g in GROUP], box=BOX, mid=[0, 1.05, 0], people=[])
    import mh
    par = {b: (mh.RIG[b]['parent'] if mh.RIG[b]['parent'] in mh.BONES else None) for b in mh.BONES}
    for s in 'lr': par['forearm_' + s] = 'lowerarm_' + s; par['shoulder_' + s] = 'clavicle_' + s; par['eye_' + s] = 'head'
    J['parents'] = [B.index(par[b]) if par[b] else -1 for b in B]; gid = np.zeros(NBN, int)
    for i, (n, l) in enumerate(GROUP):
        for b in l: gid[B.index(b)] = i
    def put(a, t):
        while len(blob) % 4: blob.append(0)
        o = len(blob); blob.extend(np.ascontiguousarray(a, t).tobytes()); return [o, int(np.size(a))]
    for S in SS:
        X = {k: [] for k in ('p', 'n', 't', 'u', 'j', 'w', 'm', 'f', 'b', 's', 'c')}; L = [[], [], []]; o = 0; lev = []
        for p in S.P:
            use = np.full(len(p.x), 3); [np.minimum.at(use, p.lod[i].ravel(), i) for i in (0, 1, 2)] if False else None
            for i in (0, 1, 2): use[p.lod[i].ravel()] = np.where(use[p.lod[i].ravel()] == 3, i, use[p.lod[i].ravel()]) if i == 0 else i
            k = np.nonzero(use < 3)[0]; at = np.full(len(p.x), -1); at[k] = np.arange(len(k)) + o; o += len(k)
            for i in (0, 1, 2): L[i].append(at[p.lod[i]])
            w = p.w[k]; j = np.argsort(-w, 1)[:, :4]; v = np.take_along_axis(w, j, 1); v /= v.sum(1, keepdims=True); q = np.floor(v * 255).astype(int); q[:, 0] += 255 - q.sum(1); gw = np.zeros((len(k), len(GROUP))); [np.add.at(gw, (np.arange(len(k)), gid[j[:, a]]), v[:, a]) for a in range(4)]
            X['p'].append((p.x[k] - J['mid']) / BOX); X['n'].append(p.n[k]); X['t'].append(np.c_[p.tan[k], p.tw[k]]); X['u'].append(p.at[k] / SIDE); X['j'].append(j); X['w'].append(q); sty = threads.style(p.name) if p.cls in (1, 2) else 0; X['c'].append(threads.cut(S, p, ix)[k] if sty else mend.teeth(p)[k] if p.name == 'teeth' else np.zeros((len(k), 2)))   # what it is made of, and where on that cloth it lies
            X['m'].append(np.c_[np.full(len(k), p.cls), np.full(len(k), len(GROUP) - 1) if p.name == 'prop' else gw.argmax(1), np.full(len(k), sty) if sty else np.clip(p.wet[k] * 255, 0, 255), np.clip(p.thick[k] * 255, 0, 255)]); X['f'].append(p.fear[k]); X['b'].append(p.blink[k]); X['s'].append(p.smile[k]); lev.append(use[k])
        X = {k: np.concatenate(v) for k, v in X.items()}; lev = np.concatenate(lev); F = [np.concatenate(l) for l in L]; ordr = np.argsort(-lev, kind='stable'); inv = np.empty(len(ordr), int); inv[ordr] = np.arange(len(ordr)); # what has holes (hair, lashes) comes last, so that near by it can be drawn on its own
        F = [inv[f] for f in F]; cl = X['m'][ordr][:, 0]; hole = [np.isin(cl[f[:, 0]], (4, 6)) for f in F]; F = [np.concatenate([cachewise(f[~h], len(ordr)), cachewise(f[h], len(ordr)) if h.any() else f[:0]]) for f, h in zip(F, hole)]
        # points in the order in which the triangles ask for them, inside their level
        seen = np.full(len(ordr), -1); c = 0
        for f in (F[2], F[1], F[0]):
            for v in f.ravel():
                if seen[v] < 0: seen[v] = c; c += 1
        F = [seen[f] for f in F]; o2 = np.empty(len(ordr), int); o2[seen] = ordr; X = {k: v[o2] for k, v in X.items()}; n = len(o2); assert n < 65536; s8 = lambda a: np.clip(np.round(a * 127), -127, 127); mo = .03
        rec = dict(name=S.c['name'], sex=S.c['body']['sex'], years=S.c['body']['years'], n=n, height=round(float(S.height), 3), eye=round(float((S.eye[0][1] + S.eye[1][1]) / 2), 3), joints=[[round(float(v), 4) for v in q] for q in S.J], tails=[[round(float(v), 4) for v in q] for q in S.T], tris=[len(f) for f in F])
        rec['p'] = put(np.round(X['p'] * 32767), np.int16); sm = s8(X['s'] / .012); rec['n_'] = put(np.c_[s8(X['n']), sm[:, 0]], np.int8)   # the smile lies in the three fourth numbers that were empty: normal x, fright y, lids z
        rec['t'] = put(s8(X['t']), np.int8); rec['u'] = put(np.clip(np.round(X['u'] * 65535), 0, 65535), np.uint16); rec['c'] = put(np.clip(np.round(X['c'] / 4 * 32767), -32767, 32767), np.int16); rec['j'] = put(X['j'], np.uint8); rec['w'] = put(X['w'], np.uint8); rec['m'] = put(X['m'], np.uint8); rec['f'] = put(np.c_[s8(X['f'] / mo), sm[:, 1]], np.int8); rec['b'] = put(np.c_[s8(X['b'] / mo), sm[:, 2]], np.int8); rec['i'] = [put(f, np.uint16) for f in F]; rec['arm'] = poses.arms(S); rec.update({k: S.c[k] for k in ('idle', 'withit', 'prop', 'keeps') if k in S.c}); rec['lids'] = S.c.get('lids', 1); rec['lid'] = [[round(float(v), 4) for v in q] for q in S.lids]; rec.update({k: S.c[k] for k in ('rest', 'look', 'warm') if k in S.c}); ey = [p for p in S.P if p.cls == 5][0]; rec['ball'] = round(float(np.minimum(*[np.linalg.norm(ey.x - z, axis=1) for z in S.eye]).max()), 5); rec['cut'] = int(3 * (~hole[0]).sum())
        mv = [np.abs(np.linalg.norm(X['p'][f[:, [0, 1, 2]]] - X['p'][f[:, [1, 2, 0]]], axis=2)).max() * BOX for f in F]; rec['r'] = body_radii(S); rec['out'] = wide(S); J['people'].append(rec)
    m = pathlib.Path('/tmp/people/moves.pkl')
    if m.exists():
        import pickle; M = pickle.load(open(m, 'rb')); J['moves'] = {}
        for k, v in M['moves'].items(): q = dict(v); q['q'] = put(v['q'], np.int16); q['p'] = put(v['p'], np.int16); q['n'] = len(v['p']); J['moves'][k] = q
        J.update(M['head']); J['armref'] = poses.refs(); from cast import CAST; at = {c['name']: a for c, a in zip(CAST, M['people'])}; [r.update(at[r['name']]) for r in J['people']]
    h = json.dumps(J, separators=(',', ':')).encode(); h += b' ' * (-(len(h) + 8) % 4); return gzip.compress(b'PPL1' + struct.pack('<I', len(h)) + h + bytes(blob), 9, mtime=0)
def wide(S):
    """by what angle the arms must hang farther out than on a slim body, so that they do not go through the belly"""
    import mh; X = S.X[:mh.NB]; W = np.zeros((mh.NB, NBN)); W[:, :mh.BW.shape[1]] = mh.BW[:mh.NB]   # the body itself: a loose shirt gives way to the arm
    arm = W[:, [ix[q + s] for q in ('upperarm_', 'lowerarm_', 'hand_', 'forearm_', 'shoulder_', 'clavicle_', 'index_01_', 'index_02_', 'index_03_', 'middle_01_', 'middle_02_', 'middle_03_', 'ring_01_', 'ring_02_', 'ring_03_', 'pinky_01_', 'pinky_02_', 'pinky_03_', 'thumb_01_', 'thumb_02_', 'thumb_03_') for s in 'lr']].sum(1) > .15; y = S.J[ix['spine_01'], 1]; m = ~arm & (np.abs(X[:, 1] - y) < .10); sh = abs(S.J[ix['upperarm_l'], 0]); L = S.J[ix['upperarm_l'], 1] - y; k = S.height / 1.75; return round(float(np.clip(np.arctan((np.percentile(np.abs(X[m, 0]), 98.5) + .008 - .150 * k) / L) + .02, 0, .22)), 3)
def body_radii(S):
    """how thick the body is around some joints: for lying down and for the shadow on the ground"""
    X = np.concatenate([p.x for p in S.P if p.cls not in (4, 5, 6, 7)]); r = {}
    for b in ('pelvis', 'spine_01', 'spine_02', 'spine_03', 'head'): c = S.J[ix[b]]; m = (np.abs(X[:, 1] - c[1]) < .03) & (np.abs(X[:, 0]) < .12); r[b] = [round(float(c[2] - X[m, 2].min()), 3), round(float(X[m, 2].max() - c[2]), 3)] if m.any() else [.1, .1]
    return r
