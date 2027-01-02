"""Reads the motion recordings of Carnegie Mellon University (BVH files, free for research and commercial use, see SOURCES.md) as turns of our bones. Own reader."""
import numpy as np, pathlib, moves as mv
from parts import B, ix, NBN
CMU = pathlib.Path('/home/claude/work/anim/cmu-mocap/data')
NAME = dict(pelvis='Hips', spine_01='LowerBack', spine_02='Spine', spine_03='Spine1', neck_01='Neck1', head='Head')
for s, S in (('l', 'Left'), ('r', 'Right')): NAME.update({f'clavicle_{s}': S + 'Shoulder', f'upperarm_{s}': S + 'Arm', f'lowerarm_{s}': S + 'ForeArm', f'hand_{s}': S + 'Hand', f'thigh_{s}': S + 'UpLeg', f'calf_{s}': S + 'Leg', f'foot_{s}': S + 'Foot', f'ball_{s}': S + 'ToeBase'})
def read(name):
    a, b = name.split('_'); L = open(CMU / f'{int(a):03d}' / f'{name}.bvh').read().split('\n'); J, st, i, ch = [], [], 0, 0; end = False
    while not L[i].startswith('MOTION'):
        q = L[i].split(); i += 1
        if not q: continue
        if q[0] in ('ROOT', 'JOINT'): J.append(dict(name=q[1], par=st[-1] if st else -1, off=None, ch=[])); st.append(len(J) - 1); end = False
        elif q[0] == 'End': st.append(-9); end = True
        elif q[0] == 'OFFSET' and st[-1] >= 0: J[st[-1]]['off'] = np.array([float(x) for x in q[1:4]])
        elif q[0] == 'OFFSET': J[st[-2]]['tip'] = np.array([float(x) for x in q[1:4]])
        elif q[0] == 'CHANNELS': J[st[-1]]['ch'] = [(ch + k, c) for k, c in enumerate(q[2:])]; ch += int(q[1])
        elif q[0] == '}': st.pop()
    dt = float(L[i + 2].split()[2]); D = np.array([[float(x) for x in l.split()] for l in L[i + 3:] if l.strip()]); return J, D, dt
def turns(name, t0=0., t1=None, fps=20):
    """our bones frame by frame, the way of the pelvis in the size of our clips' skeleton"""
    J, D, dt = read(name); T = D[0]; D = D[1:]; n = len(D); t1 = n * dt if t1 is None else min(t1, (n - 1) * dt); m = int(round((t1 - t0) * fps)) + 1; f = np.linspace(t0 / dt, min(t1 / dt, n - 1), m); a = np.floor(f).astype(int); b = np.minimum(a + 1, n - 1); u = (f - a)[:, None]
    def world(X):
        W, P = [], []
        for q in J:
            r = np.tile([0., 0, 0, 1], (len(X), 1)); p = np.tile(q['off'], (len(X), 1))
            for c, k in q['ch']:
                if k.endswith('rotation'): r = mv.mul(r, mv.axis(np.eye(3)['XYZ'.index(k[0])], np.radians(X[:, c])))
                else: p[:, 'XYZ'.index(k[0])] = X[:, c]
            if q['par'] >= 0: W.append(mv.mul(W[q['par']], r)); P.append(P[q['par']] + mv.rot(W[q['par']], p))
            else: W.append(r); P.append(p)
        return np.array(W), np.array(P)
    Wa, Pa = world(D[a]); Wb, Pb = world(D[b]); W = np.array([mv.slerp(x, y, u) for x, y in zip(Wa, Wb)]); P = Pa * (1 - u) + Pb * u; W0, P0 = world(T[None]); at = {q['name']: i for i, q in enumerate(J)}; k = {b: at[v] for b, v in NAME.items() if v in at}
    leg = np.linalg.norm(P0[k['calf_l'], 0] - P0[k['thigh_l'], 0]) + np.linalg.norm(P0[k['foot_l'], 0] - P0[k['calf_l'], 0]); mine = np.linalg.norm(mv.RP['calf_l'] - mv.RP['thigh_l']) + np.linalg.norm(mv.RP['foot_l'] - mv.RP['calf_l']); sc = mine / leg; S = {b: np.array([0, 0, 0, 1.]) for b in B}
    for s in 'lr':
        p = np.array([0, 0, 0, 1.])
        for b, c in ((f'thigh_{s}', f'calf_{s}'), (f'calf_{s}', f'foot_{s}')): d = mv.nrm(P0[k[c], 0] - P0[k[b], 0]); p = mv.mul(mv.arc(mv.rot(p, mv.DS[b]), d), p); S[b] = p
        d = P0[k[f'ball_{s}'], 0] - P0[k[f'foot_{s}'], 0]; g = mv.RP[f'ball_{s}'] - mv.RP[f'foot_{s}']; S[f'foot_{s}'] = S[f'ball_{s}'] = mv.arc(np.array([g[0], 0, g[2]]), np.array([d[0], 0, d[2]])); p = np.array([0, 0, 0, 1.])
        for b, c in ((f'upperarm_{s}', f'lowerarm_{s}'), (f'lowerarm_{s}', f'hand_{s}')): d = mv.nrm(P0[k[c], 0] - P0[k[b], 0]); p = mv.mul(mv.arc(mv.rot(p, mv.DS[b]), d), p); S[b] = p
        S[f'hand_{s}'] = p
    O = np.zeros((m, NBN, 4)); O[..., 3] = 1
    for b, i in k.items(): O[:, ix[b]] = mv.mul(mv.mul(W[i], mv.inv(W0[i])), S[b])
    for s in 'lr':
        h = ix['hand_' + s]
        for i in mv.under('hand_' + s)[1:]: O[:, i] = O[:, h]
        mv.curl(O, s, 17); mv.twist(O, s)
    O[:, ix['eye_l']] = O[:, ix['eye_r']] = O[:, ix['head']]; r = P[k['pelvis']] * sc; r = r - [0, P0[k['pelvis'], 0, 1] * sc, 0]; return O, r, t1 - t0
def straight(D, r):
    """walks along +z: turned into the way it goes, and the way itself taken out. Returns also the speed"""
    n = len(r); t = np.arange(n); v = np.polyfit(t, r[:, [0, 2]], 1)[0]; q = mv.axis([0, 1., 0], -np.arctan2(v[0], v[1])); D = mv.mul(q, D); r = mv.rot(q, r); p = np.polyfit(t, r, 1); r = r - np.outer(t, [p[0][0], 0, p[0][2]]) ; r[:, [0, 2]] -= r[:, [0, 2]].mean(0); return D, r, p[0][2]
def cycle(D, r, lo, hi, fps):
    """the best place to close a loop between lo and hi seconds long"""
    n = len(D); best = (1e9, 0, 0); w = np.ones(NBN); w[[i for i, b in enumerate(B) if any(z in b for z in ('thumb', 'index', 'middle', 'ring', 'pinky', 'eye'))]] = 0; w[[ix[b] for b in ('thigh_l', 'thigh_r', 'calf_l', 'calf_r', 'foot_l', 'foot_r')]] = 2
    for a in range(1, n - int(lo * fps) - 1):
        for b in range(a + int(lo * fps), min(a + int(hi * fps), n - 1)):
            e = 0
            for o in (-1, 0, 1): e += ((1 - np.abs((D[a + o] * D[b + o]).sum(1))) * w).sum() + 4 * ((r[a + o] - r[b + o]) ** 2).sum()
            if e < best[0]: best = (e, a, b)
    return best
def sheet(names, out, cols=14, view='side', H=150, wd=95):
    import cv2
    rows = []
    for nm in names:
        try: D, r, e = turns(nm, fps=10)
        except Exception as x: print(nm, x); continue
        P = mv.srcjoints(D, r); im = np.full((H, wd * cols, 3), 235, np.uint8); f = np.linspace(0, len(D) - 1, cols).astype(int); yaw = 0
        for j, q in enumerate(f):
            X = P[q] - [P[q, 0, 0], 0, P[q, 0, 2]]; fw = mv.rot(D[q, 0], np.array([0, 0, 1.])); a = np.arctan2(fw[0], fw[2]) if view != 'raw' else 0; a -= np.radians(60 if view == 'side' else 20); c, s = np.cos(a), np.sin(a); x = X[:, 0] * c - X[:, 2] * s; pt = np.stack([wd * j + wd / 2 + x * 74, H - 12 - X[:, 1] * 74], 1)
            for i in range(1, 56):
                u = mv.PB[i]; cv2.line(im, tuple(int(v) for v in pt[u]), tuple(int(v) for v in pt[i]), (60, 60, 200) if B[i].endswith('_l') else (200, 90, 40) if B[i].endswith('_r') else (30, 30, 30), 2, cv2.LINE_AA)
            cv2.circle(im, tuple(int(v) for v in pt[ix['head']] + [0, -6]), 7, (30, 30, 30), 2, cv2.LINE_AA)
        cv2.line(im, (0, H - 12), (im.shape[1], H - 12), (170, 170, 170), 1); cv2.putText(im, f'{nm} {e:.1f}s', (4, 12), 0, .42, (0, 0, 0), 1, cv2.LINE_AA); rows.append(im)
    cv2.imwrite(out, np.concatenate(rows))
