"""Trees, bushes and hedges that grow: limbs reach for separate masses of leaves, and every leaf card knows how much light gets to it from every side.   python3 grow.py OUTDIR [KIND.NUMBER ...]    (after leaves.py, whose sheet must lie in OUTDIR)
plants.bin   every corner of every plant: four 32 bit numbers each, in rows of 1024 (gzip). plants.json says where each plant begins.
   leaves: x y (16 bits each, -2 to 2) | z, u, v | thickness of the leaves around: middle, x, y, z | picture, color, openness, stiffness      nine corners a card near by, seven farther away
   wood:   x y | z, v (16 bits, 1/256 of a length) | normal x y z, openness | u, bark, stiffness, 0      two rings a piece
Height 1 and crown radius 1: the laser survey says how tall and wide each tree really is.
plantfarc.jpg, plantfara.png, plantfart.jpg   every tree from eight sides, for far away: color, what is cut out, and the same thickness numbers, so that near and far trees take the light in the same way"""
import sys, json, pathlib, gzip, numpy as np, cv2
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent)); from leaves import LIB, F, raster, unit, COLS, ROWS, CELL
import ctypes
OUT = pathlib.Path(sys.argv[1]); ONLY = sys.argv[2:]; KEEP = pathlib.Path('/tmp/plant_trees'); KEEP.mkdir(exist_ok=True); CELLS = {int(k): v for k, v in json.loads((OUT / 'leaf.json').read_text()).items()}; UP = np.array([0, 1., 0])
DIR = (lambda n: np.array([[np.sqrt(1 - (1 - 2 * (i + .5) / n) ** 2) * np.cos(i * 2.399963), 1 - 2 * (i + .5) / n, np.sqrt(1 - (1 - 2 * (i + .5) / n) ** 2) * np.sin(i * 2.399963)] for i in range(n)]))(80)
NEAR, MID, FAR_ = 310, 104, 58; WOOD = [((10, 44), (6, 110), (4, 150)), ((6, 26), (4, 60)), ((4, 34),)]          # cards a tree, and pieces of wood with so many sides, for the three levels
BNEAR, BMID, BFAR = 150, 58, 20; TA, TB = 6., 5.
def smoothline(p, k=3):
    p = p.copy()
    for _ in range(k): p[1:-1] = p[1:-1] * .5 + (p[:-2] + p[2:]) * .25
    return p
def reach(r, S, att, stems):
    """limbs grow step by step toward the nearest leaves that nobody has reached yet"""
    H, step = S['H'], .042 * S['H']; N, par, frozen = [], [], []
    for st in stems:
        p0 = -1
        for j, q in enumerate(st['p']): N.append(q); par.append((st['on'] if st['on'] is not None else -1) if j == 0 else len(N) - 2); frozen.append(q[1] < st['open'])
    N = np.array(N); par = list(par); frozen = list(frozen); alive = np.ones(len(att), bool); last = np.tile(UP, (len(N), 1))
    for _ in range(140):
        if not alive.any(): break
        A = att[alive]; T = N.copy(); T[np.array(frozen)] = 1e6; D = ((A[:, None] - T[None]) ** 2).sum(2); k = D.argmin(1); new, np_, nl = [], [], []
        for n in np.unique(k): m = k == n; d = unit(unit(A[m] - N[n]).mean(0) + last[n] * .35 + UP * S.get('rise', .10) + r.normal(0, .09, 3)); q = N[n] + d * step; new.append(q); np_.append(int(n)); nl.append(d)
        new = np.array(new); ok = np.sqrt(((new[:, None] - N[None]) ** 2).sum(2)).min(1) > step * .45
        if not ok.any(): alive[np.where(alive)[0][:3]] = False; continue
        N = np.concatenate([N, new[ok]]); par += [p for p, o in zip(np_, ok) if o]; last = np.concatenate([last, np.array(nl)[ok]]); frozen += [False] * int(ok.sum()); alive &= ((att[:, None] - N[None]) ** 2).sum(2).min(1) > (step * 1.3) ** 2
        if len(N) > 2600: break
    return N, np.array(par)
class Plant:
    def __init__(s, S): s.S = S; s.leaf = [[], [], []]; s.wood = [[[] for _ in b] for b in WOOD]; s.sc = np.array([1 / S['R'], 1 / S['H'], 1 / S['R']])
    def card(s, lod, c, N, up, size, cell, tint, bend, r, stiff=0., wide=1.):
        """a card of leaves, bent like a shallow umbrella and turned a little at every corner"""
        J = CELLS[cell]; h = np.array(J['h8' if lod == 0 else 'h6']); mid = h.mean(0); N = unit(N); up = unit(up - N * np.dot(up, N)); right = np.cross(up, N); uv = np.concatenate([h, mid[None]]); q = np.stack([uv[:, 0] - .5, .5 - uv[:, 1]], 1); q[:, 0] *= wide; d2 = ((q - [q[-1, 0], q[-1, 1]]) ** 2).sum(1) * 4; z = -bend * d2 * .30 + r.normal(0, .035, len(q)) * (np.arange(len(q)) < len(q) - 1) - bend * .36 * np.clip(q[:, 1] + .5, 0, 1) ** 2; flip = r.random() < .5; q2 = q * [-1 if flip else 1, 1]; P = c + (q2[:, :1] * right + q2[:, 1:] * up + z[:, None] * N) * size; lo = s.S['H'] * s.S.get('low', -1) * (.74 if lod else .66); P[:, 1] += max(0, lo - P[:, 1].min()) if lo > 0 else 0; s.leaf[lod].append((P, uv, cell, tint, stiff, N, up, size * size * J['cover'] * wide))
    def tube(s, P, R, bark, lods, v0=0., lobes=None, stiff=(0, 0), circ=None):
        """wood along a line. R: how thick at each point"""
        P = np.asarray(P, float); R = np.array(R, float); R[-1] *= .30 if bark < 4 else 1; d = unit(np.gradient(P, axis=0)); e = unit(np.cross(d[0], [.3, .1, 1.])); E = []; circ = circ or max(1, round(2 * np.pi * R[0] / .62)); L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]) + v0
        for i in range(len(P)): e = unit(e - d[i] * np.dot(e, d[i])); E.append(e)
        E = np.array(E); G = np.cross(d, E)
        for lod in lods:
            for i in range(len(P) - 1): s.wood[lod][-1].append(dict(P=P[i:i + 2], E=E[i:i + 2], G=G[i:i + 2], R=R[i:i + 2], v=L[i:i + 2], u=circ, bark=bark, lobes=lobes))
def pieces(s, lod):
    """the thickest pieces of wood get the most sides"""
    W = sorted(s.wood[lod][-1], key=lambda w: -w['R'].max() - (5 if w['lobes'] is not None else 0)); out = []; k = 0
    for n, m in WOOD[lod]: out.append((n, m, W[k:k + m])); k += m
    return out
def wood_corners(s, lod):
    """-> list of (n, m, positions, normals, u, v, bark) for each bucket"""
    out = []
    for n, m, W in pieces(s, lod):
        a = np.linspace(0, 2 * np.pi, n + 1); P, N, U, V, B = [], [], [], [], []
        for w in W:
            for j in range(2):
                c, sn = np.cos(a)[:, None], np.sin(a)[:, None]; rr = np.full(n + 1, w['R'][j])
                if w['lobes'] is not None: y = w['P'][j][1]; k, f = w['lobes']; rr = rr * (1 + .95 * np.exp(-max(y, 0) / (.22 + w['R'][j] * .7)) * (.45 + .55 * np.cos(a * k + f)) + .06 * np.cos(a * 3 + f * 2 + y * 1.3) + .05 * np.cos(a * 2 + y * .8)); rr[-1] = rr[0]
                o = c * w['E'][j] + sn * w['G'][j]; P.append(w['P'][j] + o * rr[:, None]); N.append(o + (0 if w['lobes'] is None else UP * .5 * np.exp(-max(w['P'][j][1], 0) / .4))); U.append(np.linspace(0, w['u'], n + 1)); V.append(np.full(n + 1, w['v'][j])); B.append(np.full(n + 1, w['bark']))
        e = np.zeros; out.append((n, m, np.concatenate(P) if W else e((0, 3)), unit(np.concatenate(N)) if W else e((0, 3)), np.concatenate(U) if W else e(0), np.concatenate(V) if W else e(0), np.concatenate(B) if W else e(0)))
    return out
def broad(name, seed, S):
    r = np.random.default_rng(seed); H, R, low = S['H'], S['R'], S['low']; prof = S['prof']; ch = H * (1 - low); p = Plant(S); y_of = lambda t: H * low + ch * t
    # masses of leaves, apart from each other
    C = []; cand = []; lean = r.normal(0, .05, 2)
    while len(cand) < 2500: t = r.uniform(.05, .95); q = np.sqrt(r.uniform(.12 if not S.get('core') else 0, 1)) * .80; a = r.uniform(0, 6.283); w = prof(t) * R; cand.append((q * w * np.cos(a) + lean[0] * ch * t, y_of(t), q * w * np.sin(a) + lean[1] * ch * t, t, q))
    cand = np.array(cand); pick = np.array([r.normal(0, .08) * R, y_of(.90), r.normal(0, .08) * R, .90, 0]); C.append(pick); F_ = np.array([1, S.get('gap', 1.15), 1])
    while len(C) < S['n']: D = np.min([np.linalg.norm((cand[:, :3] - c[:3]) * F_, axis=1) for c in C], 0) * (.55 + (.75 if not S.get('core') else .3) * cand[:, 4]) * r.uniform(.80, 1.2, len(cand)); C.append(cand[D.argmax()])
    C = np.array(C); rc = np.array([.93 * S['size'] * R * r.uniform(.74, 1.26) * (.72 + .36 * prof(c[3])) for c in C]); fl = S.get('flat', .78)
    # the points that the limbs want to reach
    att = []
    for c, q in zip(C, rc):
        o = unit(r.normal(0, 1, (int(46 * (q / rc.mean()) ** 2) + 8, 3))); o[:, 1] = np.where(o[:, 1] < -.35, -o[:, 1], o[:, 1]); att.append(c[:3] + o * [1, fl, 1] * q * r.uniform(.35, .92, (len(o), 1)))
    att = np.concatenate(att); att = att[att[:, 1] > H * low * .86]
    # stems
    stems = []; tr = .006 * H + .040 * R if 'trunk' not in S else S['trunk']; step = .042 * H; base = 0
    for k in range(S.get('stems', 1)):
        a = r.uniform(0, 6.283) + k * 2.2; o = np.array([np.cos(a), 0, np.sin(a)]) * (.16 + .10 * k) * (S.get('stems', 1) > 1); dr = unit(UP + o * r.uniform(.55, .9) + r.normal(0, .035, 3) * [1, 0, 1]); top = H * S.get('lead', low * S.get('fork', .92)) * r.uniform(.92, 1.04); q = o + [0, -.35, 0]; line = [q.copy()]; w = r.normal(0, 1, 2)
        while line[-1][1] < top: t = line[-1][1] / H; line.append(line[-1] + unit(dr * (1 - .5 * t) + UP * .35 * t + np.array([np.sin(t * 9 + w[0] * 3), 0, np.sin(t * 7 + w[1] * 3)]) * S.get('wave', .05)) * step)
        stems.append(dict(p=np.array(line), on=None, open=H * low * .80)); end = base + len(line) - 1; base += len(line)
        for j in range(S.get('forks', 0)):
            b = r.uniform(0, 1) + j / max(1, S['forks']) * 6.283; d = unit(UP + np.array([np.cos(b), 0, np.sin(b)]) * S.get('open', .75) * r.uniform(.7, 1.25)); on = end - (j % 3); q = line[on - end - 1] + d * step * .8; seg = [q.copy()]
            for i in range(int(S.get('limb', .20) * H / step)): d = unit(d + UP * .05 + r.normal(0, .07, 3)); seg.append(seg[-1] + d * step)
            stems.append(dict(p=np.array(seg), on=on, open=-9)); base += len(seg)
    N, par = reach(r, S, att, stems); n = len(N); kids = [[] for _ in range(n)]; [kids[q].append(i) for i, q in enumerate(par) if q >= 0]; tips = np.zeros(n)
    for i in range(n - 1, -1, -1): tips[i] = sum(tips[k] for k in kids[i]) if kids[i] else 1
    roots = [i for i in range(n) if par[i] < 0]; rad = np.zeros(n); r0 = .010
    for rt in roots:
        e = np.log(max(2, tips[rt])) / np.log(tr * (1 if len(roots) == 1 else .72) / r0); todo = [rt]
        while todo: i = todo.pop(); rad[i] = r0 * tips[i] ** (1 / e); todo += kids[i]
    # smooth lines from every fork to its end
    pos = N.copy(); todo = [(rt, None) for rt in roots]; skel = []
    while todo:
        a, frm = todo.pop(0); ch_ = [a]
        while kids[ch_[-1]]: ks = sorted(kids[ch_[-1]], key=lambda k: -tips[k]); ch_.append(ks[0]); todo += [(k, ch_[-2]) for k in ks[1:]]
        L = np.array([pos[frm]] + [pos[i] for i in ch_]) if frm is not None else np.array([pos[i] for i in ch_]); G = smoothline(L, 3); ids = ([frm] if frm is not None else []) + ch_; [pos.__setitem__(i, g) for i, g in zip(ch_, G[1 if frm is not None else 0:])]; rr = np.array([min(rad[ch_[0]] * 1.12, rad[frm])] + [rad[i] for i in ch_]) if frm is not None else np.array([rad[i] for i in ch_]); keep = rr > .017; m = max(2, int(keep.sum()))
        if rr[min(1, len(rr) - 1)] < .017 or len(L) < 2: continue
        G, rr = G[:m], rr[:m]; skel.append((G, rr)); lob = (S.get('lobes', 5), r.uniform(0, 6)) if frm is None else None; bark = S['bark'] if rr[0] > .05 or S['bark'] != 2 else 0
        if frm is None:                              # the foot of the trunk: more rings where it widens
            yy = [-.35, 0, .12, .30, .60, 1.1]; f = lambda y: np.array([np.interp(y, G[:, 1], G[:, i]) for i in range(3)]); low_ = np.array([f(y) for y in yy]); k = int(np.searchsorted(G[:, 1], 1.5)); G2 = np.concatenate([low_, G[k:]]); r2 = np.concatenate([np.interp(yy, G[:, 1], rr), rr[k:]]); r2[:len(yy)] = rr[k] * (1.10 - .02 * np.arange(len(yy))); p.tube(G2, r2, bark, (0,), lobes=lob); p.tube(np.concatenate([G2[[0, 3]], G[k::2], G[-1:]]), np.concatenate([r2[[0, 3]] * [1.45, 1.05], rr[k::2], rr[-1:]]), bark, (1,)); p.tube(np.concatenate([G2[[0, 3]], G[k::4], G[-1:]]), np.concatenate([r2[[0, 3]] * [1.3, 1], rr[k::4], rr[-1:]]), bark, (2,))
        else:
            p.tube(G, rr, bark, (0,)); m1 = int((rr > S.get('fine', .030)).sum()); m2 = int((rr > S.get('fine', .030) * 1.8).sum())
            if m1 >= 2: g = np.unique(np.r_[0:m1:2, m1 - 1]); p.tube(G[g], rr[g], bark, (1,))
            if m2 >= 2: g = np.unique(np.r_[0:m2:3, m2 - 1]); p.tube(G[g], rr[g], bark, (2,))
    # cards of leaves on the skin of every mass
    small, big = S['cells']; cen = np.array([0, y_of(.42), 0]); w = rc ** 2 / (rc ** 2).sum()
    def cards(lod, total, cells, fr, th, bend, scale):
        cnt = np.maximum(1, np.floor(w * total)).astype(int)
        while cnt.sum() < total: cnt[r.choice(len(cnt), p=w)] += 1
        while cnt.sum() > total: cnt[cnt.argmax()] -= 1
        for c, q, m in zip(C, rc, cnt):
            of = unit(np.array([c[0], (c[1] - cen[1]) * .8, c[2]]) + 1e-6); g0 = r.uniform(0, 6.283)
            for i in range(m):
                for _ in range(20):
                    u = 1 - 2 * (i + r.uniform(.1, .9)) / m; a = g0 + i * 2.399963 + r.normal(0, .25); o = np.array([np.sqrt(max(0, 1 - u * u)) * np.cos(a), u, np.sqrt(max(0, 1 - u * u)) * np.sin(a)]); keep = 1 - .75 * max(0, -o[1] - .1) - .55 * max(0, -np.dot(o, of) - .15)
                    if r.random() < keep: break
                    i = r.uniform(0, m * .7)
                pt = c[:3] + o * [1, fl, 1] * q * r.uniform(*fr); out = unit(o * .9 + of * .45 + UP * .18); t = unit(np.cross(out, unit(r.normal(0, 1, 3)))); an = np.clip(r.normal(*th), .05, 1.35); NN = unit(out * np.cos(an) + t * np.sin(an)); k = ((pos - pt) ** 2).sum(1).argmin(); g = unit(unit(pt - pos[k]) * .8 + o + of * .3 + np.array([0, -S.get('droop', .12), 0])); cell = cells[r.integers(len(cells))]; size = CELLS[cell]['size'] * scale * S.get('leaf', 1.) * r.uniform(.82, 1.16)
                if abs(np.dot(g, NN)) > .92: g = unit(np.cross(NN, r.normal(0, 1, 3)))
                p.card(lod, pt, NN, g, size, cell, np.clip(r.normal(.5, .17), 0, 1), bend * r.uniform(.6, 1.5), r)
    a_ = S.get('cards', 1.); cards(0, int(NEAR * a_), small, (.50, 1.0), (.62, .30), .24, 1.); cards(1, int(MID * a_ * S.get('mid', 1)), [big], (.30, .80), (.60, .28), .26, .98 * S.get('big', 1.) * (1 if S.get('mid', 1) < 1.2 else .80)); cards(2, int(FAR_ * a_ * S.get('mid', 1)), [big], (.20, .66), (.70, .28), .26, 1.05 * S.get('big', 1.)); return p
def spruce(name, seed, S, dense=False):
    """a closed cone down to the ground: branches at any height, of any length, over a dark inside. hang: how much the twigs hang (Norway spruce)"""
    r = np.random.default_rng(seed); H, R = S['H'], S['R']; p = Plant(S); wob = lambda y: np.array([np.sin(y * .5 + seed) * .03, 0, np.cos(y * .43 + seed) * .03]) * min(1, max(0, y)); ys = np.array([-.35, 0, .15, .4, .9, *np.linspace(1.8 * H / 8, H * .91, 15)]); tr = lambda y: (.011 * H + .05) * max(0, 1 - y / H) ** 1.15 + .006; G = np.array([[0, y, 0] + wob(y) for y in ys]); rr = np.array([tr(max(0, y)) for y in ys]); p.tube(G, rr, 3, (0,), lobes=(5, 1.)); p.tube(G[[0, 3, 6, 9, 12, 15, 19]], rr[[0, 3, 6, 9, 12, 15, 19]], 3, (1,)); p.tube(G[[0, 6, 12, 19]], rr[[0, 6, 12, 19]], 3, (2,)); cell = S['cells'][0]; hang = S.get('hang', 0.); low = S['low']
    shape = lambda t: (1.02 - t) ** .88 * (.86 + .14 * min(1, t * 5)) * (1 + .05 * np.sin(t * 17 + seed))
    skin = 7 if cell == 11 else 8; inner = lambda lod, st, k: p.tube(np.array([[0, H * (low + .01 + (.97 - low) * t), 0] + wob(H * t) for t in st]), np.array([R * shape(t) * k for t in st]) * np.r_[.86, np.ones(len(st) - 2), .12], skin, (lod,), circ=8)
    if dense: inner(0, [0, .10, .24, .40, .56, .72, .86], .42); return thick(p, r, shape, wob)
    inner(0, [0, .10, .24, .40, .56, .72, .86], .56 - .10 * hang); inner(1, [0, .14, .32, .52, .72, .93], .74); inner(2, [0, .35, .93], .80)
    for lod, (nb, wide) in enumerate(((139, 1.08),)):
        for i in range(nb):
            u = (i + r.uniform(.15, .85)) / nb; t = 1 - (1 - u) ** (.66 if lod == 0 else .74); an = i * 2.399963 + r.normal(0, .32); y = H * (low + (.985 - low) * t) + r.normal(0, .014) * H; full = R * shape(t); L = full * r.uniform(.80, 1.17) + .08; d0 = np.array([np.cos(an), 0, np.sin(an)]); side = np.array([-np.sin(an), 0, np.cos(an)]); sag = S['sag'] * (1 - 1.15 * t) * r.uniform(.6, 1.4) - .75 * t ** 2.4 + r.normal(0, .06); y = max(y, sag * L * .8 + .04 * H); r0 = .34 * (1 - t * .6)
            for g in (0, 1):
                J = CELLS[cell]; h = np.array(J['h8' if lod == 0 else 'h6']); uv = np.concatenate([h, h.mean(0)[None]]); x = uv[:, 0] - .5; q = .99 - uv[:, 1]; l = L * (1 - r0) + .10; w = l * wide * r.uniform(.86, 1.18); o = L * r0 + q * l; f = o / L; fall = -sag * L * (f * 1.30 - .45 * f ** 3) + r.uniform(.0, .10) * L * f ** 3
                if g == 0: fold = r.uniform(.45, .95) + .25 * hang; roll = r.normal(0, .30); P = o[:, None] * d0 + (x * w * np.cos(fold * .7))[:, None] * side + (fall - np.abs(x) * w * np.sin(fold) * (.35 + .65 * q) + x * w * np.sin(roll))[:, None] * UP
                elif i % 2 or (lod and i % 3):       # the hanging end of a branch, seen from outside
                    f_ = r.uniform(.60, .80); c = np.array([0, y, 0]) + wob(y) + d0 * L * f_ - UP * sag * L * (f_ * 1.30 - .45 * f_ ** 3); c[1] = max(c[1], l * .30); p.card(lod, c, unit(d0 + UP * r.uniform(.10, .55) + side * r.normal(0, .30)), unit(-UP * (.75 + .5 * hang) + d0 * r.uniform(.25, .7) + side * r.normal(0, .35)), l * [1.05, 1.42, 1.62][lod] * r.uniform(.85, 1.15), cell, np.clip(r.normal(.5, .20), 0, 1), .30, r, .3); P_ = p.leaf[lod][-1][0]; P_[:, 1] = np.maximum(P_[:, 1], -.02 * H); continue
                else: tilt = r.normal(0, .55); wv = w * (.74 + .35 * hang); P = o[:, None] * d0 + (x * wv * np.sin(tilt))[:, None] * side + (fall + (x - .10 - .22 * hang) * wv * np.cos(tilt))[:, None] * UP
                P = P + np.array([0, y, 0]) + wob(y) + r.normal(0, .016 * l, (len(q), 3)); P[:, 1] = np.maximum(P[:, 1], -.02 * H); p.leaf[lod].append((P, uv, cell, np.clip(r.normal(.5, .20), 0, 1), .3, unit(UP * .8 + d0 * .6), d0, l * w * J['cover']))
        for i in range(28):                          # the slim top: small twigs close together, and one shoot
            t = .74 + .25 * (i + r.uniform(.2, .8)) / 28; an = i * 2.399963 + r.normal(0, .3); d0 = np.array([np.cos(an), 0, np.sin(an)]); side = np.array([-np.sin(an), 0, np.cos(an)]); L = R * shape(t) * r.uniform(.95, 1.2) + .02 * H; c = np.array([0, H * (low + (.99 - low) * t), 0]) + wob(H * t) + d0 * L * .50; p.card(lod, c, unit(d0 * .35 + UP * .5 + side * r.normal(0, .8)), unit(d0 + UP * r.uniform(-.05, .40)), L * 1.05, cell, np.clip(r.normal(.55, .14), 0, 1), .15, r, .3, wide=.72)
        for i in range(3): an = i * 1.05 + r.uniform(0, 1); d = np.array([np.cos(an), 0, np.sin(an)]); s = .085 * H; p.card(lod, np.array([0, H - s * .46, 0]) + wob(H), d, UP, s, cell, .5, .02, r, wide=.28)
    for lod, total in ((1, 101), (2, 48)): tiers(p, r, shape, wob, lod, total)
    return p
def tiers(p, r, shape, wob, lod, total):
    """the middle form: bough ends that hang and face outward, and upright profiles that stick out at the edge. What lies between them is painted on the inner cone"""
    S = p.S; H, R, low = S['H'], S['R'], S['low']; cell = S['cells'][0]; hang = S.get('hang', 0.); J = CELLS[cell]; h = np.array(J['h8' if lod == 0 else 'h6']); uv = np.concatenate([h, h.mean(0)[None]]); x = uv[:, 0] - .5; q = .99 - uv[:, 1]; big = 1. if lod == 1 else 1.45
    for i in range(total):
        u = (i + r.uniform(.2, .8)) / total; t = min(.97, 1 - (1 - u) ** .62); an = i * 2.399963 + r.normal(0, .22); y = H * (low + (.985 - low) * t) + r.normal(0, .008) * H; L = R * shape(t) * r.uniform(.90, 1.14) + .05; d0 = np.array([np.cos(an), 0, np.sin(an)]); side = np.array([-np.sin(an), 0, np.cos(an)]); sag = (S['sag'] * (1 - 1.05 * t) + .10) * r.uniform(.7, 1.3) - .55 * t ** 2.2; tint = np.clip(r.normal(.5, .16), 0, 1)
        if i % 5 < 3: f_ = r.uniform(.74, .92); s = L * r.uniform(.62, .84) * big + .06; c = np.array([0, y, 0]) + wob(y) + d0 * L * f_ - UP * (sag * L * (f_ * 1.30 - .45 * f_ ** 3) + .05 * L); c[1] = max(c[1], s * .40); p.card(lod, c, unit(d0 + UP * r.uniform(.20, .65) + side * r.normal(0, .30)), unit(-UP * (.60 + .5 * hang) + d0 * .5 + side * r.normal(0, .65)), s, cell, tint, .25, r, .3); P = p.leaf[lod][-1][0]
        else: r0 = .45; l = L * (1 - r0) * 1.12; w = l * r.uniform(.60, .85) * big; o = L * r0 + q * l; f = o / L; P = o[:, None] * d0 + (x * w * r.normal(0, .30))[:, None] * side + (-sag * L * (f * 1.30 - .45 * f ** 3) + r.uniform(.08, .20) * L * f ** 4 + (x - .12 - .15 * hang) * w)[:, None] * UP + np.array([0, y, 0]) + wob(y) + r.normal(0, .010 * l, (len(q), 3)); p.leaf[lod].append((P, uv, cell, tint, .3, unit(d0 + UP * .4), d0, l * w * J['cover']))
        P[:, 1] = np.maximum(P[:, 1], -.02 * H)
    for i in range(3): an = i * 1.05 + r.uniform(0, 1); d = np.array([np.cos(an), 0, np.sin(an)]); s = .105 * H; p.card(lod, np.array([0, H - s * .46, 0]) + wob(H), d, UP, s, cell, .5, .02, r, wide=.34)
def thick(p, r, shape, wob):
    """many more boughs than a headset could draw, for the pictures of the far trees: whorls close together, their ends a little up"""
    S = p.S; H, R, low = S['H'], S['R'], S['low']; cell = S['cells'][0]; hang = S.get('hang', 0.); J = CELLS[cell]; h = np.array(J['h8']); t = 0.
    while t < .985:
        n = int(round(12 - 6.5 * t)); g0 = r.uniform(0, 6.283); tier = r.uniform(.90, 1.08)
        for ring, (m, len_, up) in enumerate(((n, 1., 0.), (n, .80, .45))):
            for i in range(m):
                an = g0 + (i + ring * .5 + r.normal(0, .12)) / m * 6.283; tt = np.clip(t + up * .040 + r.normal(0, .004), 0, .985); y = H * (low + (.99 - low) * tt); L = R * shape(tt) * tier * len_ * r.uniform(.84, 1.17) + .04; d0 = np.array([np.cos(an), 0, np.sin(an)]); side = np.array([-np.sin(an), 0, np.cos(an)]); sag = (S['sag'] * (1 - 1.05 * tt) + .10) * r.uniform(.7, 1.3) - .50 * tt ** 2.2; y = max(y, sag * L * .85 + .02 * H); uv = np.concatenate([h, h.mean(0)[None]]); x = uv[:, 0] - .5; q = .99 - uv[:, 1]; r0 = .22; l = L * (1 - r0) * 1.05; w = 2 * np.pi * L * .72 / m * 1.55 * r.uniform(.9, 1.2); o = L * r0 + q * l; f = o / L; fall = -sag * L * (f * 1.30 - .45 * f ** 3) + r.uniform(.08, .20) * L * f ** 4
                for g in (0, 1):
                    if g == 0: fold = r.uniform(.30, .60) + .25 * hang; Y = fall - np.abs(x) * w * np.sin(fold) * (.35 + .65 * q) + x * w * np.sin(r.normal(0, .16)); X = x * w * np.cos(fold * .7)
                    else: wv = w * (.42 + .22 * hang); Y = fall + (x - .22 - .16 * hang) * wv; X = x * wv * r.normal(0, .35)
                    P = o[:, None] * d0 + X[:, None] * side + Y[:, None] * UP + np.array([0, y, 0]) + wob(y) + r.normal(0, .008 * l, (len(q), 3)); P[:, 1] = np.maximum(P[:, 1], -.015 * H); p.leaf[0].append((P, uv, cell, np.clip(r.normal(.5, .15), 0, 1), .3, unit(UP * .8 + d0 * .6), d0, l * w * J['cover']))
                f_ = r.uniform(.52, .90); c = np.array([0, y, 0]) + wob(y) + d0 * L * f_ - UP * (sag * L * (f_ * 1.30 - .45 * f_ ** 3) + .04 * L); s = l * r.uniform(.42, .62); c[1] = max(c[1], s * .42); p.card(0, c, unit(d0 + UP * r.uniform(.15, .6) + side * r.normal(0, .35)), unit(-UP * (.55 + .5 * hang) + d0 * .5 + side * r.normal(0, .75)), s, cell, np.clip(r.normal(.55, .15), 0, 1), .25, r, .3)      # its end, for whoever stands before it
        t += .043 * (.42 + .58 * (1 - t))
    for i in range(3): an = i * 1.05; d = np.array([np.cos(an), 0, np.sin(an)]); s = .085 * H; p.card(0, np.array([0, H - s * .46, 0]) + wob(H), d, UP, s, cell, .5, .02, r, wide=.26)
    return p
def pine(name, seed, S):
    """red pine: a bare straight trunk, green only in the upper third"""
    r = np.random.default_rng(seed); H, R, low = S['H'], S['R'], S['low']; p = Plant(S); a0 = r.uniform(0, 6); wob = lambda y: np.array([np.cos(a0), 0, np.sin(a0)]) * .35 * np.sin(max(0, y) / H * 2.4) ** 2; ys = np.array([-.35, 0, .15, .4, 1.0, *np.linspace(2.2, H * .975, 17)]); rr = np.array([.150 * (1 - max(0, y) / H) ** .62 + .016 for y in ys]); G = np.array([[0, y, 0] + wob(y) for y in ys]); p.tube(G, rr, 5, (0,), lobes=(4, 1.)); k = [0, 3, 6, 9, 12, 15, 18, 21]; p.tube(G[k], rr[k], 5, (1,)); k = [0, 6, 12, 17, 21]; p.tube(G[k], rr[k], 5, (2,)); B = []
    for i in range(9): y = H * r.uniform(.30, low); an = r.uniform(0, 6.283); d = np.array([np.cos(an), r.uniform(-.1, .3), np.sin(an)]); b = np.array([0, y, 0]) + wob(y); p.tube([b, b + d * r.uniform(.25, .9)], np.array([.018, .008]), 6, (0,))
    for i in range(27): u = (i + r.uniform(.1, .9)) / 27; y = H * (low + (.975 - low) * u); L = R * 1.05 * (.50 + 1.25 * u - 1.70 * u * u) * r.uniform(.72, 1.18) + .25; an = i * 2.399963 + r.normal(0, .3); d = unit(np.array([np.cos(an), .12 + .75 * u + r.normal(0, .08), np.sin(an)])); b = np.array([0, y, 0]) + wob(y); mid, end = b + d * L * .5 + UP * .02 * L, b + d * L * .92 + UP * .10 * L; B.append((b, mid, end, L, d)); p.tube([b, mid, end], np.array([.040, .026, .014]) * (.6 + .5 * (1 - u)), 5, (0,)); i % 2 or p.tube([b, end], np.array([.036, .012]), 5, (1,))
    w = np.array([b[3] for b in B]); w = w / w.sum(); cell = S['cells'][0]; sz = CELLS[cell]['size']
    for lod, (m, sc) in enumerate(((190, .60), (64, 1.02), (34, 1.42))):
        for i in range(m): b, mid, end, L, d = B[int(np.searchsorted(np.cumsum(w), (i + r.uniform(.05, .95)) / m * .9999))]; f = r.uniform(.42, 1.06); c = b + (end - b) * f + r.normal(0, .17 * sc ** .5, 3); o = unit(d * [1, .2, 1]); N = unit(UP * .75 + o * .5 + r.normal(0, .42, 3)); g = unit(o + UP * .45 + r.normal(0, .35, 3)); p.card(lod, c, N, g, sz * sc * r.uniform(.82, 1.18), cell, np.clip(r.normal(.5, .18), 0, 1), .30, r, .2)
    return p
def bush(name, seed, S):
    r = np.random.default_rng(seed); H, R = S['H'], S['R']; p = Plant(S); kind = S['kind']; cells = S['cells']; box = kind == 'hedge'
    def skin(u, a):                                    # a point on the outside and which way it looks
        q = np.sqrt(max(0, 1 - u * u)); o = np.array([q * np.cos(a), u, q * np.sin(a)])
        if box: k = 1 / max(abs(o[0]), abs(o[2]) , abs(o[1])); f = o * k; n = unit(np.sign(o) * np.abs(f) ** 7); return f * [R * .92, H * .48, R * .92] + [0, H * .50, 0], n
        lum = 1 + (.10 + S.get('wild', 0.) * .10) * np.sin(a * 3 + seed) + (.07 + S.get('wild', 0.) * .09) * np.sin(a * 5 + u * 4 + seed * 2); return o * [R * .84 * lum, H * .62 * lum, R * .84 * lum] + [0, H * .34, 0], unit(o / [R, H * .7, R])
    if kind != 'flower':                               # a dark core, so that nobody looks through
        k = .56 if not box else .70
        for lod in range(3): ys = [-.05, .26, .54, .70] if not box else [-.05, .4, .74, .76]; w = [.72, .98, .72, .10] if not box else [.92, 1, .98, .02]; p.tube(np.array([[0, y * H, 0] for y in ys]), np.array(w) * R * k, 4, (lod,))
    for lod, (m, sc, fr) in enumerate(((S.get('m', BNEAR), 1., (.80, 1.02)), (int(BMID * S.get('m', BNEAR) / BNEAR), 1.55, (.74, .95)), ((BFAR if S.get('m', BNEAR) > 90 else 9) if kind != 'flower' else 7, 2.2, (.60, .80)))):
        for i in range(m):
            cell = cells[r.integers(len(cells))]; J = CELLS[cell]
            if kind == 'flower':
                q = np.sqrt((i + .5) / m) * .82; a = i * 2.399963; sz = min(J['size'] * [1.0, 1.15, 1.3][lod], H * [1.2, 1.28, 1.36][lod]) * r.uniform(.84, 1.12); c = np.array([q * R * np.cos(a), sz * .47 - .02, q * R * np.sin(a)]); f = r.uniform(0, 6.283); NN = unit(np.array([np.cos(f), .22, np.sin(f)])); p.card(lod, c, NN, UP, sz, cell, np.clip(r.normal(.5, .15), 0, 1), .22, r, stiff=1.); continue
            pt = S['parts'][i % len(S['parts'])] if 'parts' in S else None
            u = 1 - 1.52 * (i + r.uniform(.1, .9)) / m if not box else 1 - 1.80 * (i + r.uniform(.1, .9)) / m; a = i * 2.399963 + r.normal(0, .2); c, o = skin(u, a); mid = np.array([0, H * .4, 0]); c = mid + (c - mid) * r.uniform(*fr); c = c if pt is None else c * [pt[2], pt[3], pt[2]] + np.array([pt[0] * R, 0, pt[1] * R]); t = unit(np.cross(o, unit(r.normal(0, 1, 3)))); an = np.clip(r.normal(.50 if not box else .30, .22), .05, 1.1); NN = unit(o * np.cos(an) + t * np.sin(an)); g = unit(o * .8 + UP * .55 + r.normal(0, .3, 3)); g = unit(np.cross(NN, r.normal(0, 1, 3))) if abs(np.dot(g, NN)) > .93 else g; p.card(lod, c, NN, g, J['size'] * S.get('leaf', 1.) * sc * r.uniform(.85, 1.15), cell, np.clip(r.normal(.5, .2), 0, 1), .40, r, stiff=.4); Q = p.leaf[lod][-1][0]; Q[:, 1] += max(0, -.04 * H - Q[:, 1].min())
    return p
def finish(p, tree=True, like=None):
    """light: how thick the leaves stand toward every side of every corner, put into four numbers. Then pack"""
    S = p.S; H, R = S['H'], S['R']; s = max(H / 46, R / 13) if tree else max(H, R) / 14; lo = np.array([-1.5 * R, -.1 * H, -1.5 * R]) - s * 2; n = np.ceil((np.array([1.5 * R, 1.15 * H, 1.5 * R]) + s * 2 - lo) / s).astype(int); G = np.zeros(n, np.float32)
    for P, uv, cell, tint, st, N, up, area in (like or p).leaf[0]:
        k = len(P) - 1; T = np.concatenate([P[-1:] * (1 - f) + P[:k] * f for f in (.3, .6, .9)] + [P[-1:]]); i = ((T - lo) / s).astype(int); np.add.at(G, tuple(i.T), area / len(T) / s ** 3 * .5)
    G *= 1. if tree else .48; G = cv2.GaussianBlur(G.reshape(n[0], -1), (1, 5), 0).reshape(n); G = np.stack([cv2.GaussianBlur(G[i], (5, 5), 0) for i in range(n[0])]).astype(np.float32); G = np.ascontiguousarray(G)
    def light(P):
        P = np.ascontiguousarray(P, np.float32); D = np.ascontiguousarray(DIR, np.float32); o = np.zeros((len(P), len(D)), np.float32); lo_ = np.ascontiguousarray(lo, np.float32); LIB.through(F(P), len(P), F(D), len(D), F(G), *[int(x) for x in n], F(lo_), ctypes.c_float(s), ctypes.c_float(s * .8), F(o)); t = np.minimum(o, 4.5); A = np.concatenate([np.ones((len(D), 1)), DIR], 1); q = np.linalg.lstsq(A, t.T, rcond=None)[0].T; w = np.clip(DIR[:, 1] * .7 + .42, 0, 1); return q, (np.exp(-o * .85) * w).sum(1) / w.sum()
    out = []; p.fit = []
    for lod in range(1 if like else 3):
        L = p.leaf[lod]; P = np.concatenate([l[0] for l in L]); q, ao = light(P); p.fit.append((q, ao)); W = []
        for n_, m, wp, wn, wu, wv, wb in wood_corners(p, lod): fq, wo = light(wp) if len(wp) else (np.zeros((0, 4)), np.zeros(0)); W.append((n_, m, wp, wn, wu, wv, wb, fq, wo))
        out.append((L, P, q, ao, W))
    p.out = out; p.grid = float(G.max()); return p
i16 = lambda v: np.clip(np.round(v * 16384), -32768, 32767).astype(np.int64) & 65535; u8 = lambda v: np.clip(np.round(v * 255), 0, 255).astype(np.int64); s8 = lambda v, k: np.clip(np.round(v / k * 127 + 128), 0, 255).astype(np.int64)
def pack(p):
    """-> rows of four 32 bit numbers, and where the parts begin"""
    rows, J, at = [], dict(leaf=[], wood=[]), 0; sc = p.sc
    for lod, (L, P, q, ao, W) in enumerate(p.out):
        Q = P * sc; uv = np.concatenate([l[1] for l in L]); k = [len(l[0]) for l in L]; rep = lambda f: np.repeat([f(l) for l in L], k); d = np.zeros((len(P), 4), np.int64); d[:, 0] = i16(Q[:, 0]) | i16(Q[:, 1]) << 16; d[:, 1] = i16(Q[:, 2]) | u8(uv[:, 0]) << 16 | u8(uv[:, 1]) << 24; d[:, 2] = u8(q[:, 0] / TA) | s8(q[:, 1], TB) << 8 | s8(q[:, 2], TB) << 16 | s8(q[:, 3], TB) << 24; d[:, 3] = rep(lambda l: l[2]) | u8(rep(lambda l: l[3])) << 8 | u8(ao) << 16 | u8(rep(lambda l: l[4])) << 24; rows.append(d); J['leaf'].append([at, len(L)]); at += len(d); jw = []
        for n_, m, wp, wn, wu, wv, wb, fq, wo in W:
            d = np.zeros((len(wp), 4), np.int64)
            if len(wp): Q = wp * sc; d[:, 0] = i16(Q[:, 0]) | i16(Q[:, 1]) << 16; d[:, 1] = i16(Q[:, 2]) | (np.clip(np.round(wv * 256), 0, 65535).astype(np.int64)) << 16; d[:, 2] = s8(wn[:, 0], 1) | s8(wn[:, 1], 1) << 8 | s8(wn[:, 2], 1) << 16 | u8(wo) << 24; d[:, 3] = np.clip(np.round(wu / 8 * 255), 0, 255).astype(np.int64) | wb.astype(np.int64) << 8
            rows.append(d); jw.append([at, len(d) // (2 * (n_ + 1))]); at += len(d)
        J['wood'].append(jw)
    return np.concatenate(rows).astype(np.uint32), J
TW, TH, VIEWS = 168, 256, 8; FX, FY0, FY1 = 1.26, -.02, 1.05
def sheet_level(k):
    """the leaf sheet, smaller, for the far pictures"""
    c = cv2.imread(str(OUT / 'leafc.jpg')).astype(np.float32)[..., ::-1] / 255; a = cv2.imread(str(OUT / 'leafa.png'), 0).astype(np.float32) / 255; c = np.where(c < .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4); n = CELL >> k; f = lambda x: cv2.resize(x.astype(np.float32), (COLS * n, ROWS * n), interpolation=cv2.INTER_AREA); a2 = f(a); c2 = f(c * a[..., None]) / np.maximum(a2[..., None], 1e-3); c2 = np.where(a2[..., None] > .01, c2, f(c)); return np.dstack([c2, a2, np.zeros((*a2.shape, 2))]).astype(np.float32)
BARKS = np.array([(.034, .034, .028), (.026, .025, .020), (.24, .235, .21), (.026, .023, .018), (.022, .036, .014), (.080, .064, .056), (.105, .100, .090), (.030, .046, .040), (.020, .034, .019)])
def far(p, tex, views=VIEWS, turn=.72, soft=None, green=0):
    """the whole tree from eight sides, straight on"""
    SS = 4; w, h = TW * SS, TH * SS; S = p.S; L, P, q, ao, W = p.out[0]; T = []; V = np.concatenate([(l[1] + [l[2] % COLS, l[2] // COLS]) / [COLS, ROWS] for l in L]); tint = np.repeat([l[3] for l in L], [len(l[0]) for l in L]); T = np.concatenate([np.array([[i * 9 + 8, i * 9 + j, i * 9 + (j + 1) % 8] for j in range(8)]) for i in range(len(L))]); col = (1 + (tint[:, None] - .5) * np.array([.62, .42, .20])); res = []; white = np.dstack([np.ones((2, 2, 4)), np.zeros((2, 2, 2))]).astype(np.float32)
    for v in range(views):
        a = v / views * 2 * np.pi; right, toward = np.array([np.cos(a), 0, -np.sin(a)]), np.array([np.sin(a), 0, np.cos(a)]); Z = np.full((h, w), -1e9, np.float32); O = np.zeros((h, w, 7 + 7), np.float32); pr = lambda X: np.stack([(X @ right / S['R'] / FX * .5 + .5) * w, (FY1 - X[:, 1] / S['H']) / (FY1 - FY0) * h, X @ toward], 1)
        for n_, m, wp, wn, wu, wv, wb, fq, wo in W:
            if len(wp): k = len(wp) // (2 * (n_ + 1)); t = np.concatenate([np.array([[i * 2 * (n_ + 1) + j, i * 2 * (n_ + 1) + j + 1, i * 2 * (n_ + 1) + n_ + 1 + j] for j in range(n_)] + [[i * 2 * (n_ + 1) + j + 1, i * 2 * (n_ + 1) + n_ + 2 + j, i * 2 * (n_ + 1) + n_ + 1 + j] for j in range(n_)]) for i in range(k)]); b = fq.copy(); b[:, 1:] = b[:, 1:] * .5 - wn * .8; raster(pr(wp), np.tile([[0, 0, 1.]], (len(wp), 1)), np.full((len(wp), 2), .5), np.concatenate([BARKS[wb.astype(int)], b], 1), t, white, .5, Z, O)
        # the same turn toward the eye as in the page's shader, so that no card shows its edge
        Pc = P.reshape(-1, 9, 3); uc = np.concatenate([l[1] for l in L]).reshape(-1, 9, 2); mid = Pc[:, 8]; e1, e2 = Pc[:, 0] - mid, Pc[:, 3] - mid; u1, u2 = uc[:, 0] - uc[:, 8], uc[:, 3] - uc[:, 8]; dt = (u1[:, 0] * u2[:, 1] - u2[:, 0] * u1[:, 1])[:, None]; dt = np.where(np.abs(dt) < 1e-5, 1e-5, dt); X = unit((e1 * u2[:, 1:] - e2 * u1[:, 1:]) / dt); Y = -unit((e2 * u1[:, :1] - e1 * u2[:, :1]) / dt); Zc = unit(np.cross(X, Y)); cz = Zc @ toward; sg = np.where(cz < 0, -1., 1.); c0 = np.abs(cz); c1 = turn + (1 - turn) * c0; s0, s1 = np.sqrt(np.maximum(0, 1 - c0 ** 2)), np.sqrt(np.maximum(0, 1 - c1 ** 2)); cd, sd = (c0 * c1 + s0 * s1)[:, None], (s0 * c1 - c0 * s1)[:, None]; Zs = Zc * sg[:, None]; tw = (toward - Zs * c0[:, None]) / np.maximum(s0, .02)[:, None]; Zn, tn = Zs * cd + tw * sd, tw * cd - Zs * sd; off = Pc - mid[:, None]; off = off + (off * Zs[:, None]).sum(2, keepdims=True) * (Zn - Zs)[:, None] + (off * tw[:, None]).sum(2, keepdims=True) * (tn - tw)[:, None]; k_ = np.clip(c0 / .13, 0, 1); P2 = (mid[:, None] + off * (k_ * k_ * (3 - 2 * k_))[:, None, None]).reshape(-1, 3)
        raster(pr(P2), np.tile([[0, 0, 1.]], (len(P), 1)), V, np.concatenate([col, q], 1), T, tex, .42, Z, O); c = O[..., :3] * O[..., 7:10]; m = O[..., 3]
        if soft:                                     # shade between the tiers, but the tree as a whole stays as light as it was
            z0 = np.where(m > 0, Z, 0).astype(np.float32); occ = np.zeros((h, w), np.float32)
            for rad, k9 in ((.05, .8), (.16, 1.), (.42, .8)): s9 = rad / S['H'] * h / (FY1 - FY0); w9 = cv2.GaussianBlur(m, (0, 0), s9); b9 = cv2.GaussianBlur(z0 * m, (0, 0), s9) / np.maximum(w9, 1e-3); occ += k9 * np.clip((b9 - z0) / (rad * 1.5) + .12, 0, 1.3) * np.clip(w9 * 1.4 - .2, 0, 1)
            a9 = np.exp(-occ * soft); a9 = a9 / ((a9 * m).sum() / max(1, m.sum())); c = c * (np.dstack([a9 * np.minimum(a9, 1) ** .7, a9, a9 * np.minimum(a9, 1) ** .4]) if green else a9[..., None])      # green: the shade between yellow leaves is green, not brown
        g = lambda x: cv2.resize(x.astype(np.float32), (TW, TH), interpolation=cv2.INTER_AREA); a0 = g(m); mm = m[..., None]; C = g(c * mm) / np.maximum(a0[..., None], 1e-3); w9 = cv2.GaussianBlur(a0, (0, 0), 1.3); C = np.where(a0[..., None] > .2, np.clip(C + .75 * (C - cv2.GaussianBlur(C * a0[..., None], (0, 0), 1.3) / np.maximum(w9, 1e-3)[..., None]), C * .45, C * 1.9), C); a_ = np.clip(a0 + 1.1 * (a0 - w9), 0, 1); B = g(O[..., 10:14] * mm) / np.maximum(a0[..., None], 1e-3); w_ = (a_ > .3).astype(np.float32); o2, have = np.dstack([C, B]) * w_[..., None], w_.copy(); s0 = np.dstack([C, B]) * w_[..., None]; o3 = o2.copy()
        for s in (1.2, 3, 8, 24, 60):
            q1 = cv2.GaussianBlur(w_, (0, 0), s); b1 = np.dstack([cv2.GaussianBlur(s0[..., :4], (0, 0), s), cv2.GaussianBlur(s0[..., 4:], (0, 0), s)]) / np.maximum(q1, 1e-4)[..., None]; t = (have < .5) & (q1 > .01); o3[t] = b1[t]; have[t] = 1
        o3[have < .5] = s0.sum((0, 1)) / max(1, w_.sum()); res.append((o3[..., :3], a_, o3[..., 3:]))
    return res
oval = lambda wide, top=.9, bot=.8: (lambda t: float(np.clip(((t / wide) ** bot if t < wide else ((1 - t) / (1 - wide)) ** top), 0, 1) ** .5 * 1.0))
TREES = [
 ('maple', 1, broad, dict(H=12., R=6.2, low=.19, prof=oval(.40, .85), n=28, size=.30, flat=.80, forks=4, open=1.0, limb=.22, cells=((0, 0, 1), 2), bark=0)),
 ('maple', 2, broad, dict(H=10., R=5.8, low=.18, prof=oval(.42, .75), n=25, size=.32, flat=.74, forks=5, open=1.2, limb=.22, cells=((0, 1), 2), bark=0, cards=.92)),
 ('maple', 3, broad, dict(H=14., R=5.4, low=.22, prof=oval(.42, .9), n=26, size=.33, flat=.82, forks=4, open=.8, limb=.22, cells=((1, 1, 0), 2), bark=0)),
 ('maple', 4, broad, dict(H=6., R=3.7, low=.20, prof=oval(.42, .8), n=16, size=.36, flat=.80, forks=3, open=.9, limb=.20, cells=((0, 1), 2), bark=0, cards=.56, leaf=.80, trunk=.10)),
 ('maple', 5, broad, dict(H=17., R=4.4, low=.27, prof=oval(.40, 1.), n=25, size=.37, flat=.85, forks=3, open=.55, limb=.22, cells=((0, 1, 1), 2), bark=0, cards=.95)),
 ('maple', 6, broad, dict(H=19., R=3.3, low=.36, prof=oval(.50, .9), n=21, size=.44, flat=.95, forks=2, open=.45, limb=.20, cells=((0, 1), 2), bark=0, cards=.80)),
 ('oak', 7, broad, dict(H=15., R=6.4, low=.24, prof=oval(.52, .7, .6), n=26, size=.32, flat=.64, forks=4, open=1.25, limb=.22, wave=.09, rise=.02, cells=((3, 4), 5), bark=1)),
 ('oak', 8, broad, dict(H=17., R=4.0, low=.30, prof=oval(.50, .8), n=21, size=.40, flat=.74, forks=3, open=.75, limb=.20, wave=.08, cells=((3, 4), 5), bark=1, cards=.88)),
 ('oak', 9, broad, dict(H=21., R=3.5, low=.38, prof=oval(.52, .8), n=20, size=.43, flat=.85, forks=2, open=.55, limb=.20, wave=.07, cells=((3, 4), 5), bark=1, cards=.80)),
 ('ash', 10, broad, dict(H=14., R=3.9, low=.27, prof=oval(.50, .8), n=22, size=.35, flat=.95, forks=3, open=.55, limb=.22, cells=((6,), 7), bark=0, cards=.66, droop=.2)),
 ('ash', 11, broad, dict(H=18., R=3.4, low=.34, prof=oval(.52, .8), n=20, size=.40, flat=1.0, forks=2, open=.4, limb=.24, cells=((6,), 7), bark=0, cards=.64, droop=.2)),
 ('locust', 12, broad, dict(H=9., R=5., low=.27, prof=oval(.52, .7, .65), n=44, size=.225, flat=.44, gap=1.9, core=1, forks=4, open=1.1, limb=.26, wave=.07, fine=.022, cells=((23,), 23), leaf=.82, big=1.62, mid=1.25, bark=0, cards=.92, droop=.10, trunk=.15)),
 ('birch', 13, broad, dict(H=12., R=3.2, low=.24, prof=oval(.40, 1.05), n=26, size=.32, flat=1.15, stems=3, lead=.74, wave=.05, cells=((8,), 9), bark=2, cards=.86, droop=.75, trunk=.15, lobes=3)),
 ('birch', 14, broad, dict(H=14., R=3.0, low=.28, prof=oval(.42, 1.05), n=24, size=.34, flat=1.2, stems=1, lead=.84, wave=.05, cells=((8,), 9), bark=2, cards=.84, droop=.75, trunk=.17, lobes=3)),
 ('spruce', 15, spruce, dict(H=6.5, R=2.5, low=.0, sag=.30, cells=(11,), bark=3)),
 ('spruce', 16, spruce, dict(H=9., R=2.8, low=.0, sag=.34, cells=(11,), bark=3)),
 ('spruce', 17, spruce, dict(H=16., R=4.3, low=.01, sag=.50, hang=1., cells=(10,), bark=3)),
 ('pine', 18, pine, dict(H=18., R=3.0, low=.64, cells=(24,), bark=5)),
 ('dead', 19, broad, dict(H=13., R=4.6, low=.28, prof=oval(.52, .8), n=22, size=.34, flat=.95, forks=3, open=.75, limb=.24, wave=.07, cells=((27,), 27), big=1.45, mid=.62, fine=.017, bark=6, cards=.50, droop=-.1, trunk=.17))]
BUSHES = [
 ('round', 21, bush, dict(H=1.05, R=.75, kind='round', cells=(12,))), ('round', 22, bush, dict(H=1.5, R=1.0, kind='round', cells=(13,))), ('round', 23, bush, dict(H=1.0, R=.95, kind='round', cells=(14,), leaf=1.05)), ('round', 31, bush, dict(H=1.0, R=.95, kind='round', cells=(12, 20, 20), wild=.8, leaf=1.0)),
 ('shrub', 30, bush, dict(H=2.5, R=2.0, kind='round', cells=(13,), leaf=1.1)), ('shrub', 32, bush, dict(H=1.2, R=.9, kind='round', cells=(13, 12), leaf=.9, wild=.6)),
 ('hedge', 24, bush, dict(H=1.4, R=.6, kind='hedge', cells=(12,), leaf=.95)), ('hedge', 25, bush, dict(H=1.6, R=.6, kind='hedge', cells=(14,), leaf=1.0)), ('juniper', 33, bush, dict(H=.8, R=3.0, kind='round', cells=(25,), leaf=.74, wild=1., parts=[(0, 0, .60, .90), (.50, .12, .52, .78), (-.46, .28, .54, 1.02), (-.18, -.50, .52, .72), (.30, -.46, .50, .88), (.10, .52, .48, .68)])),
 ('flower', 26, bush, dict(parts=[(-.40, .10, .62, .90), (.42, -.22, .56, 1.05), (.08, .46, .52, .66), (.05, -.50, .46, .74)], H=.55, R=.50, kind='round', cells=(19,), m=54, leaf=.74, wild=1.)), ('flower', 27, bush, dict(parts=[(-.34, -.20, .66, 1.0), (.44, .16, .58, .78), (-.05, .52, .48, .60)], H=.60, R=.55, kind='round', cells=(20,), m=54, leaf=.80, wild=1.)), ('flower', 28, bush, dict(parts=[(-.42, .16, .58, .84), (.36, .30, .54, 1.05), (.12, -.44, .56, .70)], H=.50, R=.48, kind='round', cells=(21,), m=50, leaf=.72, wild=1.)), ('flower', 34, bush, dict(parts=[(-.38, .22, .58, .75), (.38, .20, .60, 1.0), (-.02, -.44, .50, .62)], H=.50, R=.45, kind='round', cells=(26, 26, 19), m=50, leaf=.70, wild=1.)), ('flower', 29, bush, dict(H=.60, R=.60, kind='flower', cells=(22,), m=12))]
if __name__ == '__main__':
    import pickle, time; tex = sheet_level(2); ALL = []; tiles = []
    for name, seed, f, S in TREES + BUSHES:
        tag = f'{name}.{seed}'; tree = f is not bush; file = KEEP / (tag + '.pkl')
        if not file.exists() or not ONLY or tag in ONLY or name in ONLY:
            t0 = time.time(); p = finish(f(name, seed, S), tree); d, J = pack(p); ft = far(finish(broad(name, seed, dict(S, cards=1.35, leaf=.84)), True, p), tex, soft=.15, green=1) if name == 'locust' else far(p, tex) if tree and f is not spruce else far(finish(spruce(name, seed, S, True), True, p), tex, turn=.38, soft=.52) if tree else None; pickle.dump((d, J, ft), open(file, 'wb')); q, ao = p.fit[0]; print(tag, 'cards', [len(l) for l in p.leaf], 'wood', [[len(b[2]) for b in pieces(p, k)] for k in range(3)], 'of', len(p.wood[0][-1]), 'thick %.2f' % q[:, 0].mean(), 'open %.2f' % ao.mean(), 'fit', np.round(np.polyfit(q[:, 0], np.log(ao + 1e-3), 1), 2), '%.1f s' % (time.time() - t0), flush=True)
        d, J, ft = pickle.load(open(file, 'rb')); ALL.append((name, S, d, J, ft))
    at = 0; J2 = dict(cells=[COLS, ROWS], near=NEAR, mid=MID, far=FAR_, wood=WOOD, ta=TA, tb=TB, tile=[TW, TH, VIEWS, FX, FY0, FY1], trees={}, bushes={}, bush=[BNEAR, BMID, BFAR]); rows = []; tiles = []
    for name, S, d, J, ft in ALL:
        e = dict(H=S['H'], R=S['R'], leaf=[[a + at, n] for a, n in J['leaf']], wood=[[[a + at, n] for a, n in w] for w in J['wood']], **({'tile': len(tiles) // VIEWS} if ft else {})); rows.append(d); at += len(d); (J2['trees'] if ft else J2['bushes']).setdefault(name, []).append(e)
        if ft: tiles += ft
    d = np.concatenate(rows); h = -(-len(d) // 1024); d = np.concatenate([d, np.zeros((h * 1024 - len(d), 4), np.uint32)]); J2['size'] = [1024, h]; nx = 12; ny = -(-len(tiles) // nx); J2['sheet'] = [nx, ny]; C, A, B = [np.zeros((ny * TH, nx * TW, c), np.float32) for c in (3, 1, 4)]
    for i, (c, a, b) in enumerate(tiles): y, x = i // nx * TH, i % nx * TW; C[y:y + TH, x:x + TW] = c; A[y:y + TH, x:x + TW, 0] = a; B[y:y + TH, x:x + TW] = b
    def save(name, im, *o): t = OUT / ('.new_' + name); cv2.imwrite(str(t), im, list(o)); t.rename(OUT / name)
    enc = lambda x: np.where(x < .0031308, x * 12.92, 1.055 * np.maximum(x, 1e-9) ** (1 / 2.4) - .055); full = [cv2.IMWRITE_JPEG_QUALITY, 85, cv2.IMWRITE_JPEG_SAMPLING_FACTOR, cv2.IMWRITE_JPEG_SAMPLING_FACTOR_444]; h2 = lambda x: cv2.resize(x.astype(np.float32), (x.shape[1] // 2, x.shape[0] // 2), interpolation=cv2.INTER_AREA); b8 = lambda x: (np.clip(x, 0, 1) * 255 + .5).astype(np.uint8); save('plantfarc.jpg', b8(enc(C))[..., ::-1], *full); q = h2(B); save('plantfart.jpg', b8(q[..., 1:] / TB * .5 + .5)[..., ::-1], *full); save('plantfard.jpg', b8(q[..., 0] / TA), cv2.IMWRITE_JPEG_QUALITY, 90); save('plantfara.png', b8(A[..., 0]), cv2.IMWRITE_PNG_COMPRESSION, 9)
    (OUT / '.new_plants.bin').write_bytes(gzip.compress(d.astype('<u4').tobytes(), 9)); (OUT / '.new_plants.json').write_text(json.dumps(J2, separators=(',', ':'))); (OUT / '.new_plants.bin').rename(OUT / 'plants.bin'); (OUT / '.new_plants.json').rename(OUT / 'plants.json'); print({f.name: f.stat().st_size // 1024 for f in sorted(OUT.glob('plant*'))}, 'corners', at)
    f = A; b = enc(C) * f + np.array([.77, .80, .83]) * (1 - f); cv2.imwrite('/tmp/plants/far.jpg', (b[..., ::-1] * 255).clip(0, 255).astype(np.uint8), [1, 90])
