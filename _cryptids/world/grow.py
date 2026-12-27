"""Trees, bushes and hedges that grow: limbs reach for separate masses of leaves, and every leaf card knows how much light gets to it from every side.   python3 grow.py OUTDIR [KIND.NUMBER or KIND ... | -]    (after leaves.py, whose sheets must lie in OUTDIR)
Closed crowns (maple, oak, ash) come from full(): boughs side by side on a full outline, leaves laid evenly over them, so many that they cover it whatever its size, and inside a dark core that nobody looks through. broad() makes the birches, vase() the bare ones. A number in the list is also the name of that tree: data/brookside_cards.json can ask for it ("form", and "turn" for how it stands); one with own=1 stands nowhere else. -: only puts together what is already grown. QUICK=1: the far pictures stay as they are. PLANTS=folder: where grown plants are kept between runs (/tmp/plant_trees)
plants.bin   every corner of every plant: four 32 bit numbers each, in rows of 1024 (gzip). plants.json says where each plant begins.
   leaves: x y (16 bits each, -2 to 2) | z, u, v | thickness of the leaves around: middle, x, y, z | picture, color, openness, stiffness      seven corners a card, the last one its middle
   wood:   x y | z, v (16 bits, 1/256 of a length) | normal x y z, openness | u, bark, stiffness, 0      two rings a piece
Height 1 and crown radius 1: the laser survey says how tall and wide each tree really is.
plantfarc.jpg, plantfara.png, plantfart.jpg   every tree from eight sides, for far away: color, what is cut out, and the same thickness numbers, so that near and far trees take the light in the same way"""
import sys, json, pathlib, gzip, numpy as np, cv2
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent)); from leaves import LIB, F, raster, unit, COLS, ROWS, CELL
import ctypes; cv2.setNumThreads(1)
OUT = pathlib.Path(sys.argv[1]); ONLY = sys.argv[2:]; KEEP = pathlib.Path(__import__('os').environ.get('PLANTS', '/tmp/plant_trees')); KEEP.mkdir(exist_ok=True); CELLS = {int(k): v for k, v in json.loads((OUT / 'leaf.json').read_text()).items()}; UP = np.array([0, 1., 0])
DIR = (lambda n: np.array([[np.sqrt(1 - (1 - 2 * (i + .5) / n) ** 2) * np.cos(i * 2.399963), 1 - 2 * (i + .5) / n, np.sqrt(1 - (1 - 2 * (i + .5) / n) ** 2) * np.sin(i * 2.399963)] for i in range(n)]))(80)
NEAR, MID, FAR_ = 800, 450, 130; WOOD = [((10, 46), (6, 84), (4, 70)), ((8, 22), (4, 34)), ((7, 8), (4, 14))]          # cards a tree, and pieces of wood with so many sides, for the three levels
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
        J = CELLS[cell]; h = np.array(J['m6' if lod else 'h6']); mid = h.mean(0); N = unit(N); up = unit(up - N * np.dot(up, N)); right = np.cross(up, N); uv = np.concatenate([h, mid[None]]); q = np.stack([uv[:, 0] - .5, .5 - uv[:, 1]], 1); q[:, 0] *= wide; d2 = ((q - [q[-1, 0], q[-1, 1]]) ** 2).sum(1) * 4; z = -bend * d2 * .30 + r.normal(0, .035, len(q)) * (np.arange(len(q)) < len(q) - 1) - bend * .36 * np.clip(q[:, 1] + .5, 0, 1) ** 2; flip = r.random() < .5; q2 = q * [-1 if flip else 1, 1]; P = c + (q2[:, :1] * right + q2[:, 1:] * up + z[:, None] * N) * size; lo = s.S['H'] * s.S.get('low', -1) * (.74 if lod else .66); P[:, 1] += max(0, lo - P[:, 1].min()) if lo > 0 else 0; s.leaf[lod].append((P, uv, cell, tint, stiff, N, up, size * size * J['mcover' if lod else 'cover'] * wide))
    def tube(s, P, R, bark, lods, v0=0., lobes=None, stiff=(0, 0), circ=None):
        """wood along a line. R: how thick at each point"""
        P = np.asarray(P, float); R = np.array(R, float); R[-1] *= .30 if bark < 4 else 1; d = unit(np.gradient(P, axis=0)); e = unit(np.cross(d[0], [.3, .1, 1.])); E = []; circ = circ or max(1, round(2 * np.pi * R[0] / .62)); L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]) + v0
        for i in range(len(P)): e = unit(e - d[i] * np.dot(e, d[i])); E.append(e)
        E = np.array(E); G = np.cross(d, E)
        for lod in lods:
            for i in range(len(P) - 1): s.wood[lod][-1].append(dict(P=P[i:i + 2], E=E[i:i + 2], G=G[i:i + 2], R=R[i:i + 2], v=L[i:i + 2], u=circ, bark=bark, lobes=lobes))
    def core(s, rad, ys, axis, lod, bark=9):
        """the dark inside of a closed crown: rad(angles, height) says how far it reaches. It lies under the leaves on all sides, so that nobody looks through, and what is behind it need not be drawn"""
        n = WOOD[lod][0][0]; a = np.linspace(0, 2 * np.pi, n + 1); Q = [np.stack([axis(y)[0] + rad(a, y) * np.cos(a), np.full(n + 1, y), axis(y)[2] + rad(a, y) * np.sin(a)], 1) for y in ys]
        for i in range(len(ys) - 1): s.wood[lod][-1].append(dict(ring=(Q[i], Q[i + 1]), P=np.array([axis(ys[i]), axis(ys[i + 1])]), R=np.array([9., 9.]), v=np.array(ys[i:i + 2]) / s.S['H'], u=8., bark=bark, lobes=None))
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
            if 'ring' in w:
                q0, q1 = w['ring']; du = np.gradient(q0, axis=0) + np.gradient(q1, axis=0); du[0] = du[-1] = du[0] + du[-1]; nn = unit(np.cross(q1 - q0 + 1e-6 * UP, du)); nn *= np.sign((nn * (q0 + q1 - w['P'].sum(0))).sum()); [(P.append(q), N.append(nn), U.append(np.linspace(0, w['u'], n + 1)), V.append(np.full(n + 1, w['v'][j])), B.append(np.full(n + 1, w['bark']))) for j, q in enumerate((q0, q1))]; continue
            for j in range(2):
                c, sn = np.cos(a)[:, None], np.sin(a)[:, None]; rr = np.full(n + 1, w['R'][j])
                if w['lobes'] is not None: y = w['P'][j][1]; k, f = w['lobes']; rr = rr * (1 + .95 * np.exp(-max(y, 0) / (.22 + w['R'][j] * .7)) * (.45 + .55 * np.cos(a * k + f)) + .06 * np.cos(a * 3 + f * 2 + y * 1.3) + .05 * np.cos(a * 2 + y * .8)); rr[-1] = rr[0]
                o = c * w['E'][j] + sn * w['G'][j]; P.append(w['P'][j] + o * rr[:, None]); N.append(o + (0 if w['lobes'] is None else UP * .5 * np.exp(-max(w['P'][j][1], 0) / .4))); U.append(np.linspace(0, w['u'], n + 1)); V.append(np.full(n + 1, w['v'][j])); B.append(np.full(n + 1, w['bark']))
        e = np.zeros; out.append((n, m, np.concatenate(P) if W else e((0, 3)), unit(np.concatenate(N)) if W else e((0, 3)), np.concatenate(U) if W else e(0), np.concatenate(V) if W else e(0), np.concatenate(B) if W else e(0)))
    return out
def limbs(p, r, S, att):
    """trunk and limbs that reach for all points of att"""
    H, R, low = S['H'], S['R'], S['low']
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
        L = np.array([pos[frm]] + [pos[i] for i in ch_]) if frm is not None else np.array([pos[i] for i in ch_]); G = smoothline(L, 3); ids = ([frm] if frm is not None else []) + ch_; [pos.__setitem__(i, g) for i, g in zip(ch_, G[1 if frm is not None else 0:])]; rr = np.array([min(rad[ch_[0]] * 1.12, rad[frm])] + [rad[i] for i in ch_]) if frm is not None else np.array([rad[i] for i in ch_]); thin = S.get('thin', .017); keep = rr > thin; m = max(2, int(keep.sum()))
        if rr[min(1, len(rr) - 1)] < thin or len(L) < 2: continue
        G, rr = G[:m], rr[:m]; skel.append((G, rr)); lob = (S.get('lobes', 5), r.uniform(0, 6)) if frm is None else None; bark = S['bark'] if rr[0] > .05 or S['bark'] != 2 else 0
        if frm is None:                              # the foot of the trunk: more rings where it widens
            yy = [-.35, 0, .12, .30, .60, 1.1]; f = lambda y: np.array([np.interp(y, G[:, 1], G[:, i]) for i in range(3)]); low_ = np.array([f(y) for y in yy]); k = int(np.searchsorted(G[:, 1], 1.5)); G2 = np.concatenate([low_, G[k:]]); r2 = np.concatenate([np.interp(yy, G[:, 1], rr), rr[k:]]); r2[:len(yy)] = rr[k] * (1.10 - .02 * np.arange(len(yy))); p.tube(G2, r2, bark, (0,), lobes=lob); p.tube(np.concatenate([G2[[0, 3]], G[k::2], G[-1:]]), np.concatenate([r2[[0, 3]] * [1.45, 1.05], rr[k::2], rr[-1:]]), bark, (1,)); p.tube(np.concatenate([G2[[0, 3]], G[k::4], G[-1:]]), np.concatenate([r2[[0, 3]] * [1.3, 1], rr[k::4], rr[-1:]]), bark, (2,))
        else:
            p.tube(G, rr, bark, (0,)); m1 = int((rr > S.get('fine', .030)).sum()); m2 = int((rr > S.get('fine', .030) * 1.8).sum())
            if m1 >= 2: g = np.unique(np.r_[0:m1:2, m1 - 1]); p.tube(G[g], rr[g], bark, (1,))
            if m2 >= 2: g = np.unique(np.r_[0:m2:3, m2 - 1]); p.tube(G[g], rr[g], bark, (2,))
def broad(name, seed, S):
    r = np.random.default_rng(seed); H, R, low = S['H'], S['R'], S['low']; prof = S['prof']; ch = H * (1 - low); p = Plant(S); y_of = lambda t: H * low + ch * t
    # masses of leaves: shelves at the ends of limbs, apart from each other, on a lumpy outline. The room under the crown stays open
    C = []; cand = []; lean = r.normal(0, .05, 2); w1 = r.uniform(0, 6.283, 4); lu = S.get('lump', .17); lump = lambda a, t: 1 + lu * (np.sin(a * 2 + w1[0] + t * 3) + .8 * np.sin(a * 3 + w1[1] - t * 5) + .5 * np.sin(a * 5 + w1[2] + t * 8)) / 1.3
    while len(cand) < 3000:
        t = r.uniform(.02, .96); q = np.sqrt(r.uniform(.10, 1)) * .80; a = r.uniform(0, 6.283)
        if t < S.get('room', .42) and q < .52 or t < .72 and q < .30: continue
        w = prof(t) * R * lump(a, t); cand.append((q * w * np.cos(a) + lean[0] * ch * t, y_of(t), q * w * np.sin(a) + lean[1] * ch * t, t, q))
    cand = np.array(cand); C.append(np.array([r.normal(0, .10) * R, y_of(.86), r.normal(0, .10) * R, .86, 0])); F_ = np.array([1, S.get('gap', 1.15), 1])
    while len(C) < S['n']: D = np.min([np.linalg.norm((cand[:, :3] - c[:3]) * F_, axis=1) for c in C], 0) * (.55 + .70 * cand[:, 4]) * r.uniform(.74, 1.26, len(cand)); C.append(cand[D.argmax()])
    C = np.array(C); rc = np.array([S['size'] * R * np.exp(r.normal(0, .24)) * (.72 + .36 * prof(c[3])) for c in C]); fl = S.get('flat', .62)
    for _ in range(3):                               # nothing floats by itself
        for i in range(len(C)): d = np.linalg.norm((C[:, :3] - C[i, :3]) * [1, 1 / max(fl, .5), 1], axis=1); d[i] = 1e9; k = int((d - rc).argmin()); over = d[k] - .80 * (rc[i] + rc[k]); C[i, :3] += (C[k, :3] - C[i, :3]) * max(0, over) / max(d[k], 1e-6)
    for _ in range(14):                              # no window through the whole crown: the biggest one is closed by one more shelf
        big_ = None
        for a in np.arange(5) * np.pi / 5:
            e = np.array([np.cos(a), 0, np.sin(a)]); U, V = np.meshgrid(np.arange(-1.2 * R, 1.2 * R, .22), np.arange(H * low, H, .22)); u = C[:, :3] @ e; cov = (((U[..., None] - u) / (rc * .92)) ** 2 + ((V[..., None] - C[:, 1]) / (rc * (.25 + .72 * fl))) ** 2 < 1).any(-1); f = lambda x, ax: np.maximum.accumulate(x, ax); ins = f(cov, 1) & f(cov[:, ::-1], 1)[:, ::-1] & f(cov, 0) & f(cov[::-1], 0)[::-1] & ~cov; n_, lab, st, ce = cv2.connectedComponentsWithStats(ins.astype(np.uint8), connectivity=4)
            for q in range(1, n_):
                if big_ is None or st[q, 4] > big_[0]: big_ = (st[q, 4], e, U[0, 0] + ce[q][0] * .22, V[0, 0] + ce[q][1] * .22)
        if big_ is None or big_[0] * .0484 < S.get('window', .75): break
        side = np.array([-big_[1][2], 0, big_[1][0]]); c = big_[1] * big_[2] + side * r.normal(0, .25) * R + UP * big_[3]; C = np.concatenate([C, [[*c, (big_[3] - H * low) / ch, .5]]]); rc = np.append(rc, np.clip(.8 * np.sqrt(big_[0] * .0484), .55 * rc.mean(), 1.05 * rc.mean()))
    OF = unit(np.array([[c[0], 0, c[2]] for c in C]) + 1e-6); AX = unit(UP + OF * (S.get('tip', .45) * (1 - C[:, 3:4]) + .10) + r.normal(0, .10, (len(C), 3))); SD = unit(np.cross(AX, unit(r.normal(0, 1, (len(C), 3))))); ST = r.uniform(-.15, .55, len(C)); loose = S.get('loose', .16); ell = lambda k, o: o - AX[k] * (o @ AX[k])[..., None] * (1 - fl) + SD[k] * (o @ SD[k])[..., None] * ST[k]
    # the points that the limbs want to reach
    att = []
    for k, (c, q) in enumerate(zip(C, rc)):
        o = unit(r.normal(0, 1, (int(40 * (q / rc.mean()) ** 2) + 8, 3))); o[:, 1] = np.where(o[:, 1] < -.35, -o[:, 1], o[:, 1]); att.append(c[:3] + ell(k, o) * q * r.uniform(.25, .85, (len(o), 1)))
    att = np.concatenate(att); att = att[att[:, 1] > H * low * .86]
    limbs(p, r, S, att)
    # cards of leaves: branch ends that cover the upper side of every shelf, and single shoots that stand out of it
    small, shoot, big = S['cells']; cen = np.array([0, y_of(.42), 0]); w = rc ** 1.9 / (rc ** 1.9).sum(); one = lambda c: c[r.integers(len(c))] if isinstance(c, tuple) else c
    def cards(lod, total, cells, share, fr, bend, scale, long):
        cnt = np.maximum(1, np.floor(w * total)).astype(int)
        while cnt.sum() < total: cnt[r.choice(len(cnt), p=w)] += 1
        while cnt.sum() > total: cnt[cnt.argmax()] -= 1
        for k, (c, q, m) in enumerate(zip(C, rc, cnt)):
            of = unit(np.array([c[0], (c[1] - cen[1]) * .7, c[2]]) + 1e-6); g0 = r.uniform(0, 6.283); ns = int(np.floor(m * share + r.random())); nb = m - ns; root = c[:3] - OF[k] * q * .75 - UP * q * fl * .45
            for i in range(m):
                sh = i >= nb; cell = 27 if sh and c[3] > .45 and r.random() < S.get('snag', 0) * 2 else one(shoot) if sh else one(cells); size = CELLS[cell]['size'] * S.get('leaf', 1.) * r.uniform(.80, 1.18) * (long if sh else scale)
                if sh:                               # a shoot: starts in the shelf, ends outside
                    o = unit(of * .62 + OF[k] * .30 + UP * S.get('up', .34) + r.normal(0, .62, 3)); g = unit(o * .85 + of * .30 + UP * S.get('up', .34) + r.normal(0, .20, 3)); pt = c[:3] + ell(k, o) * q * r.uniform(.62, .92) + g * size * .37; NN = UP * .45 + o * .25 + r.normal(0, .60, 3); NN = unit(NN - g * (NN @ g))
                else:
                    for _ in range(24):
                        u = 1 - 2 * (r.uniform(0, nb) if _ else i + r.uniform(.1, .9)) / nb; a = g0 + i * 2.399963 + r.normal(0, .3); o = np.array([np.sqrt(max(0, 1 - u * u)) * np.cos(a), u, np.sqrt(max(0, 1 - u * u)) * np.sin(a)])
                        if r.random() < 1 - .92 * max(0, -(o @ AX[k]) + .12) - .55 * max(0, -(o @ of) - .10): break
                    pt = c[:3] + ell(k, o) * q * r.uniform(*fr) + r.normal(0, loose, 3) * q; out = unit(o * .75 + of * .40 + UP * .34); t = unit(np.cross(out, unit(r.normal(0, 1, 3)))); an = np.clip(r.normal(.60, .30), .05, 1.35); NN = unit(out * np.cos(an) + t * np.sin(an)); g = unit(unit(pt - root) * .9 + o * .4 + of * .2 + np.array([0, -S.get('droop', .10), 0]) + r.normal(0, .16, 3))
                    if abs(g @ NN) > .90: g = unit(np.cross(NN, r.normal(0, 1, 3)))
                p.card(lod, pt, NN, g, size, cell, np.clip(r.normal(.5, .20), 0, 1), bend * r.uniform(.5, 1.5), r, stiff=0. if sh else .15)
    a_ = S.get('cards', 1.); m_ = S.get('mid', 1); g_ = S.get('big', 1.); cards(0, int(NEAR * a_), small, S.get('shoots', .32), (.45, 1.), .22, 1., 1.); cards(1, int(MID * a_ * m_), big, .38, (.35, .92), .22, 1.06 * g_, 1.26); cards(2, int(FAR_ * a_ * m_), big, .34, (.25, .80), .22, 1.45 * g_, 1.75); return measured(p)
def full(name, seed, S):
    """a street tree in June: a full, rounded crown that starts low. Boughs lie side by side on the outline like the bumps of a cloud, the leaves lie evenly on all of them, and inside is a dark core"""
    r = np.random.default_rng(seed); H, R, low = S['H'], S['R'], S['low']; prof = S['prof']; ch = H * (1 - low); p = Plant(S); y_of = lambda t: H * low + ch * t; fl = S.get('flat', .47); size = S['size'] * R * S.get('big_', .66)
    w1 = r.uniform(0, 6.283, 6); lu = S.get('lump', .17); lump = lambda a, t: 1 + lu * (np.sin(a * 2 + w1[0] + t * 2.6) + .8 * np.sin(a * 3 + w1[1] - t * 4.) + .55 * np.sin(a * 5 + w1[2] + t * 7) + .5 * np.sin(t * 9 + w1[3])) / 1.3; lean = r.normal(0, S.get('lean', .05), 2) * ch; axis = lambda y: np.array([lean[0], 0, lean[1]]) * np.clip((y - H * low) / ch, 0, 1) ** 1.5 + UP * y
    # boughs: middles on the outline, one bough deep inside it, evenly apart
    n = 5000; t = r.uniform(0, 1, n); a = r.uniform(0, 6.283, n); pr = np.array([prof(x) for x in t]); k = r.random(n) < (pr + .18) / (pr.max() + .18); t, a, pr = t[k], a[k], pr[k]; rs = size * (.80 + .30 * pr); y = y_of(t); rad = np.maximum(pr * R * lump(a, t) - rs * .86, 0) * np.sqrt(r.uniform(.72, 1., len(t))); y = np.clip(y + ch * S.get('uneven', .15) * (1 + np.sin(a * 2 + w1[4]) + .6 * np.sin(a * 3 + w1[5])) * .5 * (1 - t) ** 3, H * low + rs * fl * .55, H - rs * fl * .80); X = np.stack([rad * np.cos(a), y, rad * np.sin(a)], 1) + np.array([axis(v) * [1, 0, 1] for v in y]); C = [np.array([*(axis(H)[:1] * .8), H - size * fl * .86, axis(H)[2] * .8])]; T_ = [1.]; RC = [size * .92]; fa = np.array([1, 1.18 / max(fl, .4) * .74, 1]); D = np.full(len(X), 1e9)
    while len(C) < round(S['n'] * S.get('few', 1.7)): D = np.minimum(D, np.linalg.norm((X - C[-1]) * fa, axis=1) / rs); i = (D * r.uniform(.86, 1.14, len(D))).argmax(); C.append(X[i]); T_.append(t[i]); RC.append(rs[i] * np.exp(r.normal(0, S.get('odd', .22))))
    C, rc, T_ = np.array(C), np.array(RC), np.array(T_); ax = np.array([axis(v) for v in C[:, 1]]); OF = unit((C - ax) * [1, 0, 1] + 1e-6)
    # no ball: every third bough stands out of the outline, smaller than its neighbors, the upper ones upward too
    z_ = np.random.default_rng(seed + 900); so = (z_.random(len(C)) < S.get('reach', .25)); so[0] = z_.random() < .5; C = C + so[:, None] * rc[:, None] * (OF * z_.uniform(.20, .62, len(C))[:, None] * (1.1 - .7 * T_[:, None]) + UP * (z_.uniform(-.10, .50, len(C)) * T_ ** 1.5 * fl)[:, None]); rc = rc * np.where(so, z_.uniform(.66, .92, len(C)), 1.); mid = axis(H * low + ch * .42); AX = unit(UP + OF * S.get('tip', .42) * (1 - .75 * T_[:, None]) + r.normal(0, .09, C.shape)); ell = lambda k, o: o - AX[k] * (o * AX[k]).sum(-1, keepdims=True) * (1 - fl)
    inside = lambda P, f: np.min(((lambda d, u: ((d - AX * u[..., None]) ** 2).sum(-1) + (u / fl) ** 2)(P[:, None] - C[None], ((P[:, None] - C[None]) * AX).sum(-1))) / (rc * f) ** 2, 1)            # under 1: in a bough
    # the surface that one sees: points on the boughs that lie in no other bough and do not look at the trunk
    K = r.choice(len(C), 9000, p=rc ** 2 / (rc ** 2).sum()); o = unit(r.normal(0, 1, (len(K), 3))); P = C[K] + ell(K, o) * rc[K, None]; nn = unit(o - AX[K] * (o * AX[K]).sum(1, keepdims=True) * (1 - 1 / fl)); ot = unit((P - mid) * [1, 1.15, 1]); keep = (inside(P, .93) > 1)  & ((nn * ot).sum(1) > -.20) & (P[:, 1] > H * low * .80); P, nn, ot, K = P[keep], nn[keep], ot[keep], K[keep]; p.boughs = (C, rc)
    # the core: from the axis out to a little under that surface
    ts = np.linspace(.02, 1, 60); yy = np.linspace(H * low * .9, H, 40); aa = np.arange(24) / 24 * 2 * np.pi; G = np.zeros((40, 24))
    for i, v in enumerate(yy): Q = axis(v) + np.stack([np.cos(aa), 0 * aa, np.sin(aa)], 1)[None] * (ts[:, None, None] * R * 1.35); q = (inside(Q.reshape(-1, 3), .97) < 1).reshape(60, 24); G[i] = np.where(q.any(0), ts[59 - q[::-1].argmax(0)] * R * 1.35, 0)
    dy = yy[1] - yy[0]; area = float((G * (2 * np.pi / 24) * np.hypot(dy, np.gradient(G, axis=0))).sum())          # how much there is to cover
    G = np.minimum(G, cv2.erode(np.hstack([G] * 3).astype(np.float32), np.ones((3, 3)))[:, 24:48] * .4 + G * .6); G = cv2.GaussianBlur(np.hstack([G] * 3).astype(np.float32), (5, 5), 1.)[:, 24:48]; inset = S.get('inset', .24) * R + .12; G = np.maximum(G - inset, .02); ok = np.nonzero(G.max(1) > .25 * G.max())[0]; ya, yb = yy[ok[0]] + inset * 1.5, yy[ok[-1]] - inset * .35
    m9 = 2600; i9, a9 = r.integers(max(1, ok[0]), ok[-1] + 1, m9), r.integers(0, 24, m9); q9 = np.stack([np.cos(aa[a9]), 0 * a9, np.sin(aa[a9])], 1); P9 = np.array([axis(yy[i]) for i in i9]) + q9 * (G[i9, a9] + .22 * rc.mean())[:, None] + r.normal(0, .10 * size, (m9, 3)); k9 = inside(P9, .80) > 1; P9, q9 = P9[k9], q9[k9]; own = len(P); P = np.concatenate([P, P9]); nn = np.concatenate([nn, unit(q9 + UP * .35)]); ot = np.concatenate([ot, unit((P9 - mid) * [1, 1.15, 1])]); K = np.concatenate([K, np.linalg.norm(P9[:, None] - C[None], axis=2).argmin(1)])          # and in the gaps between them
    def rad_(a, y): i = np.clip((y - yy[0]) / (yy[1] - yy[0]), 0, 38.999); j = (np.asarray(a) / (2 * np.pi) * 24) % 24; i0, j0 = int(i), np.floor(j).astype(int); u, w = i - i0, j - j0; g = lambda b: G[b, j0 % 24] * (1 - w) + G[b, (j0 + 1) % 24] * w; return (g(i0) * (1 - u) + g(i0 + 1) * u) * np.sqrt(np.clip((yb - y) / (.20 * (yb - ya)), .002, 1)) * np.clip((y - yc) / ((.10 if S.get('shut') else .26) * (yb - yc)) + (.10 if S.get('shut') else .06), .02, 1)
    yc = ya + (0 if S.get('shut') else .05) * (yb - ya)          # below it closes like a funnel around the limbs, or it would show under the crown as a black hole
    for lod, m in ((0, 9), (1, 7), (2, 5)): S.get('core') and p.core(rad_, yc + (yb - yc) * (np.linspace(0, 1, m) ** .92), axis, lod, S['core'])
    p.inside = lambda Q: (lambda q, i, j: (np.hypot(q[:, 0], q[:, 2]) < G[i, j]) & (Q[:, 1] > ya) & (Q[:, 1] < yb))(*(lambda q: (q, np.clip(((Q[:, 1] - yy[0]) / (yy[1] - yy[0]) + .5).astype(int), 0, 39), ((np.arctan2(q[:, 2], q[:, 0]) % 6.2832) / 6.2832 * 24 + .5).astype(int) % 24))(Q - np.stack([lean[0] * np.clip((Q[:, 1] - H * low) / ch, 0, 1) ** 1.5, 0 * Q[:, 1], lean[1] * np.clip((Q[:, 1] - H * low) / ch, 0, 1) ** 1.5], 1)))
    # limbs reach for the boughs
    att = []; [att.append(c + ell(k, unit(r.normal(0, 1, (int(22 * (q / rc.mean()) ** 2) + 6, 3)))) * q * r.uniform(.15, .75, (int(22 * (q / rc.mean()) ** 2) + 6, 1))) for k, (c, q) in enumerate(zip(C, rc))]; att = np.concatenate(att); att = att[att[:, 1] > H * low * .86]; limbs(p, r, S, att)
    # cards, evenly over the surface; single shoots that stand out of it make the outline ragged
    small, shoot, big = S['cells']; one = lambda c: c[r.integers(len(c))] if isinstance(c, tuple) else c; g_ = S.get('big', 1.); vis = np.clip(.30 + .55 * nn[:, 1] + .55 * (nn * ot).sum(1), .35, 1.) ** .5; vis[own:] *= S.get('fill', .45); p.even = True; root = C[K] - OF[K] * rc[K, None] * .75 - UP * rc[K, None] * fl * .45
    def lay(lod, total, cells, scale, share, long, deep, leaf):
        scale *= S.get('cover', 1.); J_ = [CELLS[k] for k in (cells if isinstance(cells, tuple) else (cells,))]; one_ = np.mean([(q['msize'] if lod else q['size']) ** 2 * q['mcover' if lod else 'cover'] for q in J_]) * leaf ** 2; aim = .74 if S.get('many') else (1.18, 1.22, 1.75)[lod]; total = int(np.clip(scale * area / (one_ * aim ** 2) / (1 - share) / (1 - S.get('heart', .07)), total * .34, 2200 if S.get('many') else total)); heart = int(total * S.get('heart', .07)); total -= heart; begin = len(p.leaf[lod]); D = np.full(len(P), 1e9); ns = int(total * share); i = r.integers(len(P)); w = vis * r.uniform(.90, 1.10, len(P)); scale = np.sqrt(scale * area / ((total - ns) * one_)); p.scale = getattr(p, 'scale', []) + [round(float(scale), 2)]          # scale: how many leaves lie over each other on the average, whatever the size of the crown
        for j in range(total - ns):
            q = np.linalg.norm(P - P[i], axis=1) + .25 * size * (1 - nn @ nn[i]); D = np.minimum(D, q); cell = one(cells); J = CELLS[cell]; sz = (J['msize'] if lod else J['size']) * leaf * scale * r.uniform(.84, 1.16); out = unit(nn[i] * .80 + ot[i] * .35 + UP * .22); t = unit(np.cross(out, r.normal(0, 1, 3))); an = np.clip(r.normal(S.get('tilt', .92), S.get('tilts', .40)), .02, 1.50); N = unit(out * np.cos(an) + t * np.sin(an)); g = unit(unit(P[i] - root[i]) * .8 + ot[i] * .45 + np.array([0, -S.get('droop', .10), 0]) + r.normal(0, .22, 3))
            if abs(g @ N) > .90: g = unit(np.cross(N, r.normal(0, 1, 3)))
            p.card(lod, P[i] - nn[i] * rc[K[i]] * r.uniform(*deep), N, g, sz, cell, np.clip(r.normal(.5, .15), 0, 1), .20 * r.uniform(.5, 1.5), r, stiff=.15); i = (D * w).argmax()
        E = np.nonzero((nn[:, 1] > -.15) & (np.arange(len(nn)) < own))[0]; D = np.full(len(E), 1e9); i = E[r.integers(len(E))]
        for j in range(ns): D = np.minimum(D, np.linalg.norm(P[E] - P[i], axis=1)); cell = one(shoot) if not lod else S['lone']; J = CELLS[cell]; sz = (J['msize'] if lod else J['size']) * leaf * long * r.uniform(.75, 1.15); g = unit(nn[i] * .75 + ot[i] * .25 + UP * S.get('up', .45) + r.normal(0, .28, 3)); N = unit(np.cross(g, r.normal(0, 1, 3))); p.card(lod, P[i] + g * sz * (r.uniform(*S.get('out', (.06, .52))) + (r.random() < .16) * r.uniform(.05, .22)), N, g, sz, cell, np.clip(r.normal(.5, .15), 0, 1), .15, r, wide=S.get('slim', .72) * r.uniform(.85, 1.2)); i = E[(D * r.uniform(.8, 1.2, len(E))).argmax()]
        for j in range(heart):       # and leaves in the middle of the crown, dark because of all the others: nobody looks through, and a gap shows depth
            k = int(j * 7.3) % len(C); u = r.uniform(.12, .72); c = axis(C[k, 1]) * (1 - u) + C[k] * u + r.normal(0, .30, 3) * size; c[1] = max(c[1], H * low + .12 * ch); cell = one(cells); J = CELLS[cell]; sz = (J['msize'] if lod else J['size']) * leaf * scale * r.uniform(1.05, 1.35); N = unit(r.normal(0, 1, 3) * [1, .7, 1]); g = unit(np.cross(N, r.normal(0, 1, 3))); p.card(lod, c, N, g, sz, cell, .35, .1, r, stiff=.4)
        key = [(i + .5) / max(1, n_) for n_ in (total - ns, ns, heart) for i in range(n_)]; p.leaf[lod][begin:] = [p.leaf[lod][begin + i] for i in np.argsort(key, kind='stable')]       # in such an order that the first half of them is a whole crown too: a Quest 2 draws only so many
    a_ = 1.; lf = S.get('leaf', 1.)
    if S.get('many'): lay(0, 2200, small, 1.30 * S.get('close', .54) * 1.12, S.get('share', .56), S.get('long', 1.22) * .80, (.02, .30), lf); return measured(p)       # for the far pictures: the same boughs, twice as many sprays, each with leaves of three quarters of the size
    sh_, lo_, co_ = S.get('share', .56), S.get('long', 1.22), S.get('close', .54); lay(0, int(NEAR * a_), small, 1.30 * co_, sh_, lo_, (.02, .30), lf); lay(1, int(MID * a_), big, 1.40 * co_, sh_, lo_ * .98, (.04, .28), lf); lay(2, int(FAR_ * a_), big, 1.0 * co_, sh_ * .9, lo_ * 1.35, (.08, .30), lf); return measured(p)
def vase(name, seed, S):
    """a bare tree: a short trunk, limbs that rise and spread like a fan, and on every limb finer ones that turn upward again"""
    r = np.random.default_rng(seed); H, R, low = S['H'], S['R'], S['low']; p = Plant(S); p.lines = []; cell = S['cells'][0]; tr = S['trunk']
    def grow(b, d, L, rad, order):
        n = (7, 6, 4, 3)[order]; q = [b]; bow = r.normal(0, .05, 3)
        for i in range(n): d = unit(d + bow + UP * (.0, .045, .10, .13)[order] + r.normal(0, (.03, .05, .07, .10)[order], 3)); q.append(q[-1] + d * L / n)
        q = np.array(q); rr = rad * (1 - .82 * np.linspace(0, 1, n + 1)) + .004; p.lines.append((q, rr, order))
        if order == 3: return
        m = (0, S.get('twigs', 9), 7)[order]
        for j in range(m): t = .20 + .76 * (j + r.uniform(.2, .8)) / m; k = min(int(t * n), n - 1); f = t * n - k; b_ = q[k] * (1 - f) + q[k + 1] * f; along = unit(q[k + 1] - q[k]); e = unit(np.cross(along, UP + .01)); g = np.cross(e, along); a = j * 2.399963 + r.uniform(-.5, .5) + order; grow(b_, unit(along * .84 + (e * np.cos(a) + g * np.sin(a)) * .56 + UP * .06), L * (1 - .70 * t) * r.uniform(.38, .62), (rr[k] * (1 - f) + rr[k + 1] * f) * .52, order + 1)
    y0 = H * low; yy = np.array([-.35, 0, .12, .30, .60, y0]); lean = r.normal(0, .03, 2); G = np.stack([lean[0] * yy, yy, lean[1] * yy], 1); rr = np.array([1.12, 1.08, 1.05, 1.02, 1., .92]) * tr; p.lines.append((G, rr, 0)); p.tube(G, rr, S['bark'], (0,), lobes=(4, r.uniform(0, 6))); p.tube(G[[0, 2, 5]], rr[[0, 2, 5]], S['bark'], (1, 2)); n0 = S.get('limbs', 7); a0 = r.uniform(0, 6)
    for i in range(n0):
        an = a0 + i * 2.399963; tilt = (.03 + .85 * (i / (n0 - 1)) ** .9) * r.uniform(.9, 1.1); y = y0 * (1 - .22 * i / n0 * r.uniform(0, 1.6)); d = np.array([np.sin(tilt) * np.cos(an), np.cos(tilt), np.sin(tilt) * np.sin(an)]); L = min((H - y) / max(.30, np.cos(tilt)) * (1.0 - .06 * i / n0), (H - y) * 1.02, R * 1.10 / max(.12, np.sin(tilt))); grow(np.array([lean[0] * y, y, lean[1] * y]), d, L, tr * (.56 - .16 * i / n0), 1)
    for q, w, o in p.lines[1:]:
        if o == 1: p.tube(q, w, S['bark'], (0,)); p.tube(q[[0, 2, 4, 6]], w[[0, 2, 4, 6]], S['bark'], (1,)); p.tube(q[[0, 3, 6]], w[[0, 3, 6]], S['bark'], (2,))
        if o == 2: p.tube(q[[0, 2, 4]], w[[0, 2, 4]], S['bark'], (0,)); w[0] > .013 and p.tube(q[[0, 4]], w[[0, 4]], S['bark'], (1,))
    for k, (q, w, o) in enumerate(p.lines):          # the finest twigs are drawn on cards that lie along the finer limbs
        if o != 2 and not (o == 1): continue
        ends = [(q[-1], unit(q[-1] - q[-2]), 1.)] + ([(q[2], unit(q[3] - q[1]), .8)] if o == 2 else [(q[4], unit(q[5] - q[3]), 1.)])
        for lod, big in ((0, 1.), (1, 1.25), (2, 1.9)):
            for b_, d, f in ends[:2 if lod == 0 else 1]:
                if lod == 2 and k % 3: continue
                sz = np.linalg.norm(q[-1] - q[0]) * (.95 if o == 2 else .42) * f * big + .25; p.card(lod, b_ + d * sz * .30, np.cross(d, r.normal(0, 1, 3)), d, sz, cell, np.clip(r.normal(.5, .12), 0, 1), .1, r)
    return p
def bare(ft):
    """how much of the height is naked trunk, as the far pictures show it: such a tree belongs into a wood, not alone into a meadow"""
    v = []
    for _, a, _ in ft: f = (a > .5).sum(1); y = np.nonzero(f)[0]; full = np.nonzero(f > .38 * np.percentile(f[y[0]:y[-1] + 1], 90))[0]; v.append((y[-1] - full[-1]) / (y[-1] - y[0]))
    return round(float(np.mean(v)), 2)
def measured(p):
    """how tall and wide the tree has really become, shoots and all: that is what the laser survey measures. And no card floats: whoever stands alone is pulled to its neighbors"""
    for L in p.leaf:
        for _ in range(3):
            M = np.array([l[0][-1] for l in L]); ext = np.array([np.linalg.norm(l[0] - l[0][-1], axis=1).max() for l in L])
            for i in range(len(L)): d = np.linalg.norm(M - M[i], axis=1); d[i] = 1e9; k = np.argsort(d)[:3]; over = d[k[1]] - .82 * ext[i]; over > 0 and (L[i][0].__iadd__((M[k[:2]].mean(0) - M[i]) * min(.8, over / max(d[k[1]], 1e-6))), M.__setitem__(i, L[i][0][-1]))
    X = np.concatenate([l[0] for l in p.leaf[0]]); q = np.hypot(X[:, 0], X[:, 2]); R = max(np.quantile(q, .985) / 1.05, q.max() / 1.23); H = X[:, 1].max() / 1.01; p.S = dict(p.S, R=float(R), H=float(H)); p.sc = np.array([1 / R, 1 / H, 1 / R]); return p
def spruce(name, seed, S, dense=False):
    """a closed cone down to the ground: branches at any height, of any length, over a dark inside. hang: how much the twigs hang (Norway spruce)"""
    r = np.random.default_rng(seed); H, R = S['H'], S['R']; p = Plant(S); wob = lambda y: np.array([np.sin(y * .5 + seed) * .03, 0, np.cos(y * .43 + seed) * .03]) * min(1, max(0, y)); ys = np.array([-.35, 0, .15, .4, .9, *np.linspace(1.8 * H / 8, H * .91, 15)]); tr = lambda y: (.011 * H + .05) * max(0, 1 - y / H) ** 1.15 + .006; G = np.array([[0, y, 0] + wob(y) for y in ys]); rr = np.array([tr(max(0, y)) for y in ys]); p.tube(G, rr, 3, (0,), lobes=(5, 1.)); p.tube(G[[0, 3, 6, 9, 12, 15, 19]], rr[[0, 3, 6, 9, 12, 15, 19]], 3, (1,)); p.tube(G[[0, 6, 12, 19]], rr[[0, 6, 12, 19]], 3, (2,)); cell = S['cells'][0]; hang = S.get('hang', 0.); low = S['low']
    shape = lambda t: (1.02 - t) ** .88 * (.86 + .14 * min(1, t * 5)) * (1 + .05 * np.sin(t * 17 + seed))
    skin = 7 if cell == 11 else 8; inner = lambda lod, st, k: p.tube(np.array([[0, H * (low + .01 + (.97 - low) * t), 0] + wob(H * t) for t in st]), np.array([R * shape(t) * k for t in st]) * np.r_[.86, np.ones(len(st) - 2), .12], skin, (lod,), circ=8)
    if dense: inner(0, [0, .10, .24, .40, .56, .72, .86], .42); return thick(p, r, shape, wob)
    inner(0, [0, .10, .24, .40, .56, .72, .86], .50 - .10 * hang); inner(1, [0, .14, .32, .52, .72, .93], .74); inner(2, [0, .35, .93], .80)
    for lod, (nb, wide) in enumerate(((139, 1.08),)):
        for i in range(nb):
            u = (i + r.uniform(.15, .85)) / nb; t = 1 - (1 - u) ** (.66 if lod == 0 else .74); W_ = S.get('whorls', 13); t = min(.985, (np.floor(t * W_) + .55 + r.normal(0, S.get('blur', .13))) / W_) if t < .80 else t; an = i * 2.399963 + np.floor(t * W_) * 1.13 + r.normal(0, .24);          # every whorl turned against the one below, or the gaps would stand in a line
            y = H * (low + (.985 - low) * t) + r.normal(0, .014) * H; full = R * shape(t); L = full * r.uniform(.80, 1.17) + .08; d0 = np.array([np.cos(an), 0, np.sin(an)]); side = np.array([-np.sin(an), 0, np.cos(an)]); sag = S['sag'] * (1 - 1.15 * t) * r.uniform(.6, 1.4) - .75 * t ** 2.4 + r.normal(0, .06); y = max(y, sag * L * .8 + .04 * H); r0 = .34 * (1 - t * .6)
            for g in (0, 1):
                J = CELLS[cell]; h = np.array(J['h6']); uv = np.concatenate([h, h.mean(0)[None]]); x = uv[:, 0] - .5; q = .99 - uv[:, 1]; l = L * (1 - r0) + .10; w = l * wide * r.uniform(.86, 1.18); o = L * r0 + q * l; f = o / L; fall = -sag * L * (f * 1.30 - .45 * f ** 3) + r.uniform(.0, .10) * L * f ** 3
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
    S = p.S; H, R, low = S['H'], S['R'], S['low']; cell = S['cells'][0]; hang = S.get('hang', 0.); J = CELLS[cell]; h = np.array(J['h6']); uv = np.concatenate([h, h.mean(0)[None]]); x = uv[:, 0] - .5; q = .99 - uv[:, 1]; big = 1. if lod == 1 else 1.45
    for i in range(total):
        u = (i + r.uniform(.2, .8)) / total; t = min(.97, 1 - (1 - u) ** .62); an = i * 2.399963 + r.normal(0, .22); y = H * (low + (.985 - low) * t) + r.normal(0, .008) * H; L = R * shape(t) * r.uniform(.90, 1.14) + .05; d0 = np.array([np.cos(an), 0, np.sin(an)]); side = np.array([-np.sin(an), 0, np.cos(an)]); sag = (S['sag'] * (1 - 1.05 * t) + .10) * r.uniform(.7, 1.3) - .55 * t ** 2.2; tint = np.clip(r.normal(.5, .16), 0, 1)
        if i % 5 < 3: f_ = r.uniform(.74, .92); s = L * r.uniform(.62, .84) * big + .06; c = np.array([0, y, 0]) + wob(y) + d0 * L * f_ - UP * (sag * L * (f_ * 1.30 - .45 * f_ ** 3) + .05 * L); c[1] = max(c[1], s * .40); p.card(lod, c, unit(d0 + UP * r.uniform(.20, .65) + side * r.normal(0, .30)), unit(-UP * (.60 + .5 * hang) + d0 * .5 + side * r.normal(0, .65)), s, cell, tint, .25, r, .3); P = p.leaf[lod][-1][0]
        else: r0 = .45; l = L * (1 - r0) * 1.12; w = l * r.uniform(.60, .85) * big; o = L * r0 + q * l; f = o / L; P = o[:, None] * d0 + (x * w * r.normal(0, .30))[:, None] * side + (-sag * L * (f * 1.30 - .45 * f ** 3) + r.uniform(.08, .20) * L * f ** 4 + (x - .12 - .15 * hang) * w)[:, None] * UP + np.array([0, y, 0]) + wob(y) + r.normal(0, .010 * l, (len(q), 3)); p.leaf[lod].append((P, uv, cell, tint, .3, unit(d0 + UP * .4), d0, l * w * J['cover']))
        P[:, 1] = np.maximum(P[:, 1], -.02 * H)
    for i in range(3): an = i * 1.05 + r.uniform(0, 1); d = np.array([np.cos(an), 0, np.sin(an)]); s = .105 * H; p.card(lod, np.array([0, H - s * .46, 0]) + wob(H), d, UP, s, cell, .5, .02, r, wide=.34)
def thick(p, r, shape, wob):
    """many more boughs than a headset could draw, for the pictures of the far trees: whorls close together, their ends a little up"""
    S = p.S; H, R, low = S['H'], S['R'], S['low']; cell = S['cells'][0]; hang = S.get('hang', 0.); J = CELLS[cell]; h = np.array(J['h6']); t = 0.
    gappy = S.get('gappy', 0.); turn_ = 0
    while t < .985:
        turn_ += 1; n = int(round(12 - 6.5 * t)); g0 = r.uniform(0, 6.283); tier = r.uniform(.90 - .12 * gappy, 1.08 + .10 * gappy) * (1 - .34 * gappy * (turn_ % 2))
        for ring, (m, len_, up) in enumerate(((n, 1., 0.), (n, .80, .45))):
            for i in range(m):
                an = g0 + (i + ring * .5 + r.normal(0, .12)) / m * 6.283; tt = np.clip(t + up * .040 + r.normal(0, .004), 0, .985); y = H * (low + (.99 - low) * tt); L = R * shape(tt) * tier * len_ * r.uniform(.84, 1.17) + .04; d0 = np.array([np.cos(an), 0, np.sin(an)]); side = np.array([-np.sin(an), 0, np.cos(an)]); sag = (S['sag'] * (1 - 1.05 * tt) + .10) * r.uniform(.7, 1.3) - .50 * tt ** 2.2; y = max(y, sag * L * .85 + .02 * H); uv = np.concatenate([h, h.mean(0)[None]]); x = uv[:, 0] - .5; q = .99 - uv[:, 1]; r0 = .22; l = L * (1 - r0) * 1.05; w = 2 * np.pi * L * .72 / m * 1.55 * r.uniform(.9, 1.2); o = L * r0 + q * l; f = o / L; fall = -sag * L * (f * 1.30 - .45 * f ** 3) + r.uniform(.08, .20) * L * f ** 4
                for g in (0, 1):
                    if g == 0: fold = r.uniform(.30, .60) + .25 * hang; Y = fall - np.abs(x) * w * np.sin(fold) * (.35 + .65 * q) + x * w * np.sin(r.normal(0, .16)); X = x * w * np.cos(fold * .7)
                    else: wv = w * (.42 + .22 * hang); Y = fall + (x - .22 - .16 * hang) * wv; X = x * wv * r.normal(0, .35)
                    P = o[:, None] * d0 + X[:, None] * side + Y[:, None] * UP + np.array([0, y, 0]) + wob(y) + r.normal(0, .008 * l, (len(q), 3)); P[:, 1] = np.maximum(P[:, 1], -.015 * H); p.leaf[0].append((P, uv, cell, np.clip(r.normal(.5, .15), 0, 1), .3, unit(UP * .8 + d0 * .6), d0, l * w * J['cover']))
                f_ = r.uniform(.52, .90); c = np.array([0, y, 0]) + wob(y) + d0 * L * f_ - UP * (sag * L * (f_ * 1.30 - .45 * f_ ** 3) + .04 * L); s = l * r.uniform(.42, .62); c[1] = max(c[1], s * .42); p.card(0, c, unit(d0 + UP * r.uniform(.15, .6) + side * r.normal(0, .35)), unit(-UP * (.55 + .5 * hang) + d0 * .5 + side * r.normal(0, .75)), s, cell, np.clip(r.normal(.55, .15), 0, 1), .25, r, .3)      # its end, for whoever stands before it
        t += .043 * (.42 + .58 * (1 - t)) * (1 + .22 * gappy)
    for i in range(3): an = i * 1.05; d = np.array([np.cos(an), 0, np.sin(an)]); s = .085 * H; p.card(0, np.array([0, H - s * .46, 0]) + wob(H), d, UP, s, cell, .5, .02, r, wide=.26)
    return p
def pine(name, seed, S):
    """an old pine among other trees: tiers of plumes that hang a little, open between them, down to half the trunk; below them bare limbs and stubs"""
    r = np.random.default_rng(seed); H, R, low = S['H'], S['R'], S['low']; p = Plant(S); a0 = r.uniform(0, 6); wob = lambda y: np.array([np.cos(a0), 0, np.sin(a0)]) * .40 * np.sin(max(0, y) / H * 2.4 + seed) ** 2 * min(1, max(0, y) / 3); ys = np.array([-.35, 0, .15, .4, 1.0, *np.linspace(2.2, H * .96, 17)]); rr = np.array([S.get('trunk', .17) * (1 - max(0, y) / H) ** .62 + .014 for y in ys]); G = np.array([[0, y, 0] + wob(y) for y in ys]); p.tube(G, rr, 5, (0,), lobes=(4, 1.)); k = [0, 3, 6, 9, 12, 15, 18, 21]; p.tube(G[k], rr[k], 5, (1,)); k = [0, 6, 12, 17, 21]; p.tube(G[k], rr[k], 5, (2,)); B = []; bare = r.uniform(0, 6.283)
    for i in range(16): y = H * r.uniform(.20, low + .10); an = r.uniform(0, 6.283); d = np.array([np.cos(an), r.uniform(-.35, .15), np.sin(an)]); b = np.array([0, y, 0]) + wob(y); l = r.uniform(.3, 1.6) * (.4 + y / H); p.tube([b, b + d * l * .5, b + d * l + UP * r.uniform(-.2, .1) * l], np.array([.022, .014, .006]), 6, (0,))
    y = low; tier = 0
    while y < .955:
        u = (y - low) / (1 - low); n = int(np.clip(round(r.normal(4.6 - 1.6 * u, .8)), 2, 6)); g0 = r.uniform(0, 6.283); L0 = R * S['prof'](u) * r.uniform(.72, 1.20)
        for i in range(n):
            an = g0 + (i + r.normal(0, .16)) / n * 6.283; L = L0 * r.uniform(.60, 1.22) * (1 - .45 * S.get('side', 0) * max(0, np.cos(an - bare))) + .25; d = np.array([np.cos(an), 0, np.sin(an)]); yy = H * y + r.normal(0, .10); b = np.array([0, yy, 0]) + wob(yy); rise = .10 + .62 * u ** 1.5 + r.normal(0, .07); sag = S.get('sag', .20) * (1 - u); q = lambda t, b=b, d=d, L=L, rise=rise, sag=sag: b + d * L * t + UP * L * (rise * t - (sag + rise * .3) * t * t + .16 * t ** 4); B.append((q, L, d, u)); p.tube([q(t) for t in (0, .33, .66, 1.)], np.array([.050, .036, .022, .010]) * (.55 + .5 * (1 - u)) * (.7 + L / R * .4), 5, (0,)); i % 2 or p.tube([q(t) for t in (0, .55, 1.)], np.array([.045, .028, .010]), 5, (1,))
        y += r.uniform(.036, .066) * (1.15 - .45 * u); tier += 1
    w = np.array([b[1] ** 1.5 for b in B]); w = w / w.sum(); cell = S['cells'][0]; sz = CELLS[cell]['size']
    for lod, (m, sc) in enumerate(((250, .50), (84, .84), (46, 1.14))):
        for i in range(m): q, L, d, u = B[int(np.searchsorted(np.cumsum(w), (i + r.uniform(.05, .95)) / m * .9999))]; side = np.array([-d[2], 0, d[0]]); f = 1.04 - .74 * r.random() ** 1.5; e = r.normal(0, .30) * (1.1 - f * .5) * L * .55; c = q(f) + side * e + UP * r.uniform(-.04, .12) * sc ** .5; g = unit(d * (.9 if f > .6 else .5) + side * np.sign(e) * r.uniform(.2, 1.) * (1.2 - f) + UP * r.uniform(-.10, .45)); N = unit(UP * .85 + d * .2 + r.normal(0, .38, 3)); p.card(lod, c, N, g, sz * sc * r.uniform(.75, 1.22), cell, np.clip(r.normal(.5, .18), 0, 1), .20, r, .2)
        for i in range(5 if lod < 2 else 3): c = np.array([0, H * r.uniform(.94, .985), 0]) + wob(H) + r.normal(0, .12, 3) * [1, .3, 1]; d = unit(r.normal(0, 1, 3) * [1, 0, 1]); p.card(lod, c, d, unit(UP + d * .3), sz * sc * .72, cell, .5, .1, r, .2)
    return measured(p)
def bush(name, seed, S):
    r = np.random.default_rng(seed); H, R = S['H'], S['R']; p = Plant(S); kind = S['kind']; cells = S['cells']; box = kind == 'hedge'
    def skin(u, a):                                    # a point on the outside and which way it looks
        q = np.sqrt(max(0, 1 - u * u)); o = np.array([q * np.cos(a), u, q * np.sin(a)])
        if box: k = 1 / max(abs(o[0]), abs(o[2]) , abs(o[1])); f = o * k; n = unit(np.sign(o) * np.abs(f) ** 7); return f * [R * .92, H * .48, R * .92] + [0, H * .50, 0], n
        lum = 1 + (.10 + S.get('wild', 0.) * .10) * np.sin(a * 3 + seed) + (.07 + S.get('wild', 0.) * .09) * np.sin(a * 5 + u * 4 + seed * 2); return o * [R * .84 * lum, H * .62 * lum, R * .84 * lum] + [0, H * .34, 0], unit(o / [R, H * .7, R])
    bark = {12: 14, 20: 14, 13: 13, 14: 15}.get(cells[0], 4)
    if kind != 'flower':                               # a dark core, so that nobody looks through
        k = .56 if not box else .70; B_ = sorted(S.get('parts', [(0, 0, 1, 1)]), key=lambda q: -q[2] * q[3])
        for lod in range(3):
            ys = [-.05, .26, .54, .70] if not box else [-.05, .4, .74, .76]; w = [.72, .98, .72, .10] if not box else [.92, 1, .98, .02]
            if len(B_) < 3 or lod == 2: p.tube(np.array([[0, y * H, 0] for y in ys]), np.array(w) * R * k * (1 if len(B_) < 3 else .82), bark, (lod,), circ=8)
            else: [p.tube(np.array([[q[0] * R * f, y * H * q[3], q[1] * R * f] for y, f in ((-.05, .8), (.40, 1), (.70, 1.05))]), np.array([.80, 1., .14]) * R * q[2] * .66, bark, (lod,), circ=8) for q in B_[:3]]
    for lod, (m, sc, fr) in enumerate(((S.get('m', BNEAR), 1., (.80, 1.02)), (int(BMID * S.get('m', BNEAR) / BNEAR), 1.55, (.74, .95)), ((BFAR if S.get('m', BNEAR) > 90 else 9) if kind != 'flower' else 7, 2.2, (.60, .80)))):
        for i in range(m):
            cell = cells[r.integers(len(cells))]; J = CELLS[cell]
            if kind == 'flower':
                q = np.sqrt((i + .5) / m) * .82; a = i * 2.399963; sz = min(J['size'] * [1.0, 1.15, 1.3][lod], H * [1.2, 1.28, 1.36][lod]) * r.uniform(.84, 1.12); c = np.array([q * R * np.cos(a), sz * .47 - .02, q * R * np.sin(a)]); f = r.uniform(0, 6.283); NN = unit(np.array([np.cos(f), .22, np.sin(f)])); p.card(lod, c, NN, UP, sz, cell, np.clip(r.normal(.5, .15), 0, 1), .22, r, stiff=1.); continue
            pt = S['parts'][i % len(S['parts'])] if 'parts' in S else None
            u = 1 - 1.52 * (i + r.uniform(.1, .9)) / m if not box else 1 - 1.80 * (i + r.uniform(.1, .9)) / m; a = i * 2.399963 + r.normal(0, .2); c, o = skin(u, a); mid = np.array([0, H * .4, 0]); shoot_ = not box and (i * 7 + 3) % 23 < 4 and u > -.15 and S.get('wild', 0) > 0; c = mid + (c - mid) * (r.uniform(*fr) if not shoot_ else r.uniform(1.0, 1.15)); c = c if pt is None else c * [pt[2], pt[3], pt[2]] + np.array([pt[0] * R, 0, pt[1] * R]); t = unit(np.cross(o, unit(r.normal(0, 1, 3)))); an = np.clip(r.normal(.50 if not box else .30, .22), .05, 1.1); NN = unit(o * np.cos(an) + t * np.sin(an)); g = unit(o * .8 + UP * (.55 if not shoot_ else 1.) + r.normal(0, .3, 3)); NN = NN if not shoot_ else unit(np.cross(g, r.normal(0, 1, 3))); g = unit(np.cross(NN, r.normal(0, 1, 3))) if abs(np.dot(g, NN)) > .93 else g; p.card(lod, c, NN, g, J['size'] * S.get('leaf', 1.) * sc * r.uniform(.85, 1.15) * (.74 if shoot_ else 1), cell, np.clip(r.normal(.5, .15), 0, 1), .40 if not shoot_ else .1, r, stiff=.4, wide=.7 if shoot_ else 1.); Q = p.leaf[lod][-1][0]; Q[:, 1] += max(0, -.04 * H - Q[:, 1].min())
    return p
def alike(q, p): q.S, q.sc = p.S, p.sc; return q
TIER = float(__import__('os').environ.get('TIER', '.52'))
def finish(p, tree=True, like=None):
    """light: how thick the leaves stand toward every side of every corner, put into four numbers. Then pack"""
    S = p.S; H, R = S['H'], S['R']; s = max(H / 62, R / 20, .17) if tree else max(H, R) / 14; lo = np.array([-1.5 * R, -.1 * H, -1.5 * R]) - s * 2; n = np.ceil((np.array([1.5 * R, 1.15 * H, 1.5 * R]) + s * 2 - lo) / s).astype(int); G = np.zeros(n, np.float32)
    for P, uv, cell, tint, st, N, up, area in (like or p).leaf[0]:
        k = len(P) - 1; T = np.concatenate([P[-1:] * (1 - f) + P[:k] * f for f in (.3, .6, .9)] + [P[-1:]]); i = np.clip(((T - lo) / s).astype(int), 0, n - 1); np.add.at(G, tuple(i.T), area / len(T) / s ** 3 * .5)
    if hasattr(like or p, 'inside'): X = np.stack(np.meshgrid(*[np.arange(k) for k in n], indexing='ij'), -1).reshape(-1, 3) * s + lo + s * .5; G.reshape(-1)[(like or p).inside(X)] += S.get('leafy', .40)          # a closed crown is full of leaves and twigs inside, too
    G *= 1. if tree else .48; G = cv2.GaussianBlur(G.reshape(n[0], -1), (1, 5), 0).reshape(n); G = np.stack([cv2.GaussianBlur(G[i], (5, 5), 0) for i in range(n[0])]).astype(np.float32); G = np.ascontiguousarray(G)
    def light(P):
        P = np.ascontiguousarray(P, np.float32); D = np.ascontiguousarray(DIR, np.float32); o = np.zeros((len(P), len(D)), np.float32); lo_ = np.ascontiguousarray(lo, np.float32); LIB.through(F(P), len(P), F(D), len(D), F(G), *[int(x) for x in n], F(lo_), ctypes.c_float(s), ctypes.c_float(s * .8), F(o)); t = np.minimum(o, 4.5); A = np.concatenate([np.ones((len(D), 1)), DIR], 1); q = np.linalg.lstsq(A, t.T, rcond=None)[0].T; w = np.clip(DIR[:, 1] * .85 + .25, 0, 1) if tree else np.clip(DIR[:, 1] * .7 + .42, 0, 1); return q, (np.exp(-o * .85) * w).sum(1) / w.sum()
    out = []; p.fit = []
    for lod in range(1 if like else 3):
        L = p.leaf[lod]; P = np.concatenate([l[0] for l in L]); q, ao = light(P)
        if getattr(like or p, 'even', False): k7 = np.arange(len(P)) // 7 * 7 + 6; q = q * .42 + q[k7] * .58; ao = ao * .42 + ao[k7] * .58          # a card takes most of its light from its middle, so that no card stands out by itself
        B_ = getattr(like or p, 'boughs', None)
        TI = S.get('tier', TIER)
        if B_ is not None and TI > 0:            # a bough is light on top and dark below, and so one bough stands out from the next
            C_, rc_ = B_; c = P[6::7]; fl_ = S.get('flat', .47); d = c[:, None] - C_[None]; k = ((d[..., 0] ** 2 + d[..., 2] ** 2 + (d[..., 1] / max(fl_, .4)) ** 2) / rc_ ** 2).argmin(1); up_ = np.clip((c[:, 1] - C_[k, 1]) / (rc_[k] * max(fl_, .4)), -1.5, 1.2); up_ = np.where(up_ < 0, up_ * 1.25, up_)
            v_ = P.reshape(-1, 7, 3)[..., 1] - c[:, None, 1]; f7 = (up_[:, None] + .5 * v_ / (rc_[k] * max(fl_, .4))[:, None]).ravel(); ao = np.clip(ao * np.exp(TI * f7), 0, 1); q = q.copy(); q[:, 0] = np.maximum(q[:, 0] - TI * 1.3 * f7, 0)
        p.fit.append((q, ao)); W = []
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
    J['R'], J['H'] = p.S['R'], p.S['H']; return np.concatenate(rows).astype(np.uint32), J
TW, TH, VIEWS = 168, 256, 6; FX, FY0, FY1 = 1.26, -.02, 1.05
def sheet_level(k):
    """the leaf sheet, smaller, for the far pictures"""
    c = cv2.imread(str(OUT / 'leafc.jpg')).astype(np.float32)[..., ::-1] / 255; a = cv2.imread(str(OUT / 'leafa.png'), 0).astype(np.float32) / 255; c = np.where(c < .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4); n = CELL >> k; f = lambda x: cv2.resize(x.astype(np.float32), (COLS * n, ROWS * n), interpolation=cv2.INTER_AREA); a2 = f(a); c2 = f(c * a[..., None]) / np.maximum(a2[..., None], 1e-3); c2 = np.where(a2[..., None] > .01, c2, f(c)); return np.dstack([c2, a2, np.zeros((*a2.shape, 2))]).astype(np.float32)
BARKS = np.array([(.034, .034, .028), (.026, .025, .020), (.24, .235, .21), (.026, .023, .018), (.022, .036, .014), (.080, .064, .056), (.105, .100, .090), (.030, .046, .040), (.020, .034, .019), (.010, .019, .005), (.008, .014, .004), (.011, .020, .005), (.010, .018, .006)])
def far(p, tex, views=None, turn=.72, soft=None, green=0, bare_=False, tips=False):
    """the whole tree from some sides, straight on"""
    SS = 4; w, h = TW * SS, TH * SS; S = p.S; views = views or S.get('views', VIEWS); L, P, q, ao, W = p.out[0]; T = []; V = np.concatenate([(l[1] + [l[2] % COLS, l[2] // COLS]) / [COLS, ROWS] for l in L]); tint = np.repeat([l[3] for l in L], [len(l[0]) for l in L]); T = np.concatenate([np.array([[i * 7 + 6, i * 7 + j, i * 7 + (j + 1) % 6] for j in range(6)]) for i in range(len(L))]); col = (1 + (tint[:, None] - .5) * np.array([.20, .15, .07])) * (1.13 - .46 * np.concatenate([l[1] for l in L])[:, 1:2] if tips else 1); res = []; white = np.dstack([np.ones((2, 2, 4)), np.zeros((2, 2, 2))]).astype(np.float32)
    for v in range(views):
        a = v / views * 2 * np.pi; right, toward = np.array([np.cos(a), 0, -np.sin(a)]), np.array([np.sin(a), 0, np.cos(a)]); Z = np.full((h, w), -1e9, np.float32); O = np.zeros((h, w, 7 + 7), np.float32); pr = lambda X: np.stack([(X @ right / S['R'] / FX * .5 + .5) * w, (FY1 - X[:, 1] / S['H']) / (FY1 - FY0) * h, X @ toward], 1)
        for n_, m, wp, wn, wu, wv, wb, fq, wo in W:
            if len(wp): k = len(wp) // (2 * (n_ + 1)); t = np.concatenate([np.array([[i * 2 * (n_ + 1) + j, i * 2 * (n_ + 1) + j + 1, i * 2 * (n_ + 1) + n_ + 1 + j] for j in range(n_)] + [[i * 2 * (n_ + 1) + j + 1, i * 2 * (n_ + 1) + n_ + 2 + j, i * 2 * (n_ + 1) + n_ + 1 + j] for j in range(n_)]) for i in range(k)]); b = fq.copy(); b[:, 1:] = b[:, 1:] * .5 - wn * .8; raster(pr(wp), np.tile([[0, 0, 1.]], (len(wp), 1)), np.full((len(wp), 2), .5), np.concatenate([BARKS[wb.astype(int)], b], 1), t, white, .5, Z, O)
        if bare_ and hasattr(p, 'lines'):            # its limbs and twigs as lines: thinner than a dot of the picture they would break into dots
            g3 = np.zeros((h, w), np.uint8); px = h / (FY1 - FY0) / S['H']
            for l9, r9, o9 in p.lines:
                X9 = np.round(pr(l9)[:, :2] * 8).astype(np.int32)
                for i in range(len(l9) - 1): cv2.line(g3, tuple(X9[i].tolist()), tuple(X9[i + 1].tolist()), 1, int(max((1.6, 1.25, .8, .5)[o9] * SS, (r9[i] + r9[i + 1]) * px) + .5), 8, 3)
            O[g3 > 0, 3] = 1; O[g3 > 0, :3] = 1; O[g3 > 0, 7:10] = S.get('tint', (.060, .054, .049)); O[g3 > 0, 10:14] = (.35, 0, .2, 0); Z[g3 > 0] = 99
        elif bare_:
            k3 = np.ones((3, 3), np.uint8); w3 = (O[..., 3] > 0).astype(np.uint8); g3 = cv2.dilate(w3, k3); r3 = np.random.default_rng(7); ends = [q for q in p.wood[0][-1] if q['R'].max() < .09 and q['P'][1][1] > S['H'] * .3]
            for _ in range(330):                     # its twigs, drawn as lines
                e5 = ends[r3.integers(len(ends))]['P']; b5 = e5[0] + (e5[1] - e5[0]) * r3.random(); d = unit(unit(e5[1] - e5[0]) * .7 + unit(b5 * [1, 0, 1] + 1e-6) * .35 + UP * .45 + r3.normal(0, .45, 3)); l = r3.uniform(.6, 1.9) * S["R"] / 5; line = [b5]
                for _ in range(4): d = unit(d + UP * .08 + r3.normal(0, .16, 3)); line.append(line[-1] + d * l / 4)
                X9 = np.round(pr(np.array(line))[:, :2] * 8).astype(np.int32); cv2.polylines(g3, [X9], False, 1, 2 if r3.random() < .35 else 1, 8, 3)
                for t9 in (1, 2, 3): e9 = unit(d + r3.normal(0, .6, 3)); Y9 = np.round(pr(np.array([line[t9], line[t9] + e9 * l * .4]))[:, :2] * 8).astype(np.int32); cv2.polylines(g3, [Y9], False, 1, 1, 8, 3)
            O[(g3 > 0) & (w3 == 0), 3] = 1; O[g3 > 0, :3] = 1; O[g3 > 0, 7:10] = (.050, .056, .044); O[g3 > 0, 10:14] = (.4, 0, .3, 0); Z[g3 > 0] = 99          # a bare tree: thin branches a little thicker, or they would be gone at this size
        # the same turn toward the eye as in the page's shader, so that no card shows its edge
        Pc = P.reshape(-1, 7, 3); uc = np.concatenate([l[1] for l in L]).reshape(-1, 7, 2); mid = Pc[:, 6]; e1, e2 = Pc[:, 0] - mid, Pc[:, 2] - mid; u1, u2 = uc[:, 0] - uc[:, 6], uc[:, 2] - uc[:, 6]; dt = (u1[:, 0] * u2[:, 1] - u2[:, 0] * u1[:, 1])[:, None]; dt = np.where(np.abs(dt) < 1e-5, 1e-5, dt); X = unit((e1 * u2[:, 1:] - e2 * u1[:, 1:]) / dt); Y = -unit((e2 * u1[:, :1] - e1 * u2[:, :1]) / dt); Zc = unit(np.cross(X, Y)); cz = Zc @ toward; sg = np.where(cz < 0, -1., 1.); c0 = np.abs(cz); c1 = turn + (1 - turn) * c0; s0, s1 = np.sqrt(np.maximum(0, 1 - c0 ** 2)), np.sqrt(np.maximum(0, 1 - c1 ** 2)); cd, sd = (c0 * c1 + s0 * s1)[:, None], (s0 * c1 - c0 * s1)[:, None]; Zs = Zc * sg[:, None]; tw = (toward - Zs * c0[:, None]) / np.maximum(s0, .02)[:, None]; Zn, tn = Zs * cd + tw * sd, tw * cd - Zs * sd; off = Pc - mid[:, None]; off = off + (off * Zs[:, None]).sum(2, keepdims=True) * (Zn - Zs)[:, None] + (off * tw[:, None]).sum(2, keepdims=True) * (tn - tw)[:, None]; k_ = np.clip(c0 / .13, 0, 1); P2 = (mid[:, None] + off * (k_ * k_ * (3 - 2 * k_))[:, None, None]).reshape(-1, 3)
        raster(pr(P2), np.tile([[0, 0, 1.]], (len(P), 1)), V, np.concatenate([col * (.55 if bare_ else 1), q], 1), T if not bare_ else T[:0], tex, .42, Z, O); c = O[..., :3] * O[..., 7:10]; m = O[..., 3]
        if soft:                                     # shade between the tiers, but the tree as a whole stays as light as it was
            z0 = np.where(m > 0, Z, 0).astype(np.float32); occ = np.zeros((h, w), np.float32)
            for rad, k9 in ((.05, .8), (.16, 1.), (.42, .8)): s9 = rad / S['H'] * h / (FY1 - FY0); w9 = cv2.GaussianBlur(m, (0, 0), s9); b9 = cv2.GaussianBlur(z0 * m, (0, 0), s9) / np.maximum(w9, 1e-3); occ += k9 * np.clip((b9 - z0) / (rad * 1.5) + .12, 0, 1.3) * np.clip(w9 * 1.4 - .2, 0, 1)
            a9 = np.exp(-occ * soft); a9 = a9 / ((a9 * m).sum() / max(1, m.sum())); c = c * (np.dstack([a9 * np.minimum(a9, 1) ** .7, a9, a9 * np.minimum(a9, 1) ** .4]) if green else a9[..., None])      # green: the shade between yellow leaves is green, not brown
        g = lambda x: cv2.resize(x.astype(np.float32), (TW, TH), interpolation=cv2.INTER_AREA); a0 = g(m); a0 = a0 if bare_ else np.maximum(a0, .85 * cv2.morphologyEx(a0, cv2.MORPH_CLOSE, np.ones((3, 3), np.uint8)) * (a0 > .12)); mm = m[..., None]; C = g(c * mm) / np.maximum(a0[..., None], 1e-3); w9 = cv2.GaussianBlur(a0, (0, 0), 1.3); C = np.where(a0[..., None] > .2, np.clip(C + .75 * (C - cv2.GaussianBlur(C * a0[..., None], (0, 0), 1.3) / np.maximum(w9, 1e-3)[..., None]), C * .45, C * 1.9), C); a_ = np.clip(a0 + 1.1 * (a0 - w9), 0, 1) if not bare_ else np.clip(a0 * 1.12 - .02, 0, 1); B = g(O[..., 10:14] * mm) / np.maximum(a0[..., None], 1e-3); w_ = (a_ > .3).astype(np.float32); o2, have = np.dstack([C, B]) * w_[..., None], w_.copy(); s0 = np.dstack([C, B]) * w_[..., None]; o3 = o2.copy()
        for s in (1.2, 3, 8, 24, 60):
            q1 = cv2.GaussianBlur(w_, (0, 0), s); b1 = np.dstack([cv2.GaussianBlur(s0[..., :4], (0, 0), s), cv2.GaussianBlur(s0[..., 4:], (0, 0), s)]) / np.maximum(q1, 1e-4)[..., None]; t = (have < .5) & (q1 > .01); o3[t] = b1[t]; have[t] = 1
        o3[have < .5] = s0.sum((0, 1)) / max(1, w_.sum()); res.append((o3[..., :3], a_, o3[..., 3:]))
    return res
oval = lambda wide, top=.9, bot=.8: (lambda t: float(np.clip(((t / wide) ** bot if t < wide else ((1 - t) / (1 - wide)) ** top), 0, 1) ** .5 * 1.0))
NORWAY = dict(cells=((0,), 1, 2), bark=0, flat=.62); SILVER = dict(cells=((9,), 9, 9), big=1.35, bark=0, flat=.70, droop=.30, shoots=.40, tip=.60); OAK = dict(cells=((3,), 4, 5), big=1.24, bark=1, flat=.48, gap=1.45, wave=.09, rise=.02, tip=.25, up=.16, lump=.22); ASH = dict(cells=((6,), 6, 7), bark=0, flat=.60, droop=.22, shoots=.50, gap=1.25, tip=.60, lump=.24, loose=.36)
only = dict(only=1, views=2)       # these stand so far away that nobody ever gets near them: two pictures each
dome = lambda wide, top=.55, foot=.70: (lambda t: float(np.clip(foot + (1 - foot) * np.sin(min(t / wide, 1) * np.pi / 2) if t < wide else (1 - ((t - wide) / (1 - wide)) ** 2.0) ** top, 0, 1)))          # the outline of a full crown: wide low down, round on top
MAPLE = dict(cells=((0, 0, 1), 2, (0, 1, 2)), long=1.05, lone=15, bark=0); SILVERY = dict(cells=((9,), 2, 9), long=1.10, lone=18, bark=0, droop=.35, up=.30); OAKS = dict(cells=((3, 3, 4), 5, (3, 4, 5)), lone=16, bark=1, wave=.09, rise=.02, tip=.25, up=.20, lump=.16); ASHES = dict(cells=((6,), 7, (6, 7)), lone=17, bark=0, droop=.22, tip=.55)
TREES = [
 ('maple', 1, full, dict(MAPLE, H=12., R=6.2, low=.13, prof=dome(.34), n=54, size=.245, forks=4, open=1.0, limb=.22)),
 ('maple', 2, full, dict(SILVERY, H=11., R=5.8, low=.14, prof=dome(.42, .50), n=48, size=.255, forks=5, open=1.1, limb=.24, lump=.16)),
 ('maple', 3, full, dict(MAPLE, H=14., R=5.4, low=.15, prof=dome(.34, .62), n=56, size=.260, forks=4, open=.8, limb=.22)),
 ('maple', 4, full, dict(MAPLE, H=6., R=3.6, low=.18, prof=dome(.36, .58), n=34, size=.290, forks=3, open=.9, limb=.20, cards=.62, leaf=.80, trunk=.10)),
 ('maple', 5, full, dict(SILVERY, H=17., R=4.8, low=.17, prof=dome(.50, .55, .62), n=58, size=.300, forks=4, open=.60, limb=.26, lump=.17)),
 ('maple', 6, full, dict(MAPLE, H=19., R=3.6, low=.24, prof=dome(.45, .55, .62), n=54, size=.370, forks=2, open=.45, limb=.20, cards=.92, lump=.16)),
 ('maple', 7, full, dict(MAPLE, H=9., R=3.2, low=.16, prof=dome(.26, .85, .72), n=40, size=.310, stems=1, lead=.80, limb=.18, cards=.70, up=.62, trunk=.11)),
 ('oak', 8, full, dict(OAKS, H=15., R=6.4, low=.17, prof=dome(.46, .46, .62), n=54, size=.245, forks=4, open=1.25, limb=.24, lump=.18)),
 ('oak', 9, full, dict(OAKS, H=17., R=4.3, low=.20, prof=dome(.48, .55, .60), n=54, size=.315, forks=3, open=.80, limb=.22)),
 ('oak', 10, full, dict(OAKS, H=20., R=3.7, low=.28, prof=dome(.50, .52, .62), n=52, size=.370, forks=2, open=.55, limb=.20, cards=.95)),
 ('oak', 11, full, dict(OAKS, H=18., R=7., low=.19, prof=dome(.52, .44, .60), n=62, size=.230, lump=.20, forks=3, open=1.0, limb=.30)),
 ('ash', 12, full, dict(ASHES, H=14., R=4.2, low=.18, prof=dome(.50, .55, .58), n=52, size=.290, forks=3, open=.60, limb=.24, cards=.92)),
 ('ash', 13, full, dict(ASHES, H=18., R=3.6, low=.26, prof=dome(.52, .52, .60), n=52, size=.370, forks=2, open=.42, limb=.26, cards=.90)),
 ('ash', 14, full, dict(ASHES, H=17., R=6.8, low=.19, prof=dome(.52, .46, .56), n=60, size=.235, forks=3, open=.85, limb=.34, lump=.18)),
 ('ash', 26, full, dict(ASHES, H=10.5, R=3.0, low=.17, prof=dome(.20, 1.05, .62), n=46, size=.31, stems=1, lead=.86, limb=.18, trunk=.12, up=.55, few=.70)),
 ('maple', 27, full, dict(MAPLE, H=8., R=3.1, low=.32, bare_=.1, prof=dome(.30, .80, .66), n=44, size=.29, stems=1, lead=.80, limb=.20, trunk=.12, up=.55, few=.70)),
 ('oak', 28, full, dict(OAKS, H=13.5, R=5.6, low=.36, prof=dome(.40, .50, .46), n=50, size=.27, forks=3, open=1.25, limb=.26, trunk=.36, bare_=.1)),
 ('maple', 29, full, dict(MAPLE, H=12.5, R=5.2, low=.31, prof=dome(.36, .55, .50), n=50, size=.265, forks=4, open=1., limb=.24, trunk=.25, bare_=.1)),
 ('spruce', 51, spruce, dict(H=11., R=3.5, low=.015, sag=.40, hang=.35, gappy=1., whorls=11, blur=.20, cells=(10,), bark=3, views=4)),
 ('locust', 52, full, dict(H=12.5, R=6.2, low=.15, prof=dome(.50, .40, .62), n=60, size=.215, few=1.3, big_=.74, reach=.15, out=(.05, .34), share=.40, long=.95, forks=4, open=1.1, limb=.28, wave=.07, fine=.022, cells=((23,), 23, 23), lone=23, bark=0, cards=.95, cover=.95, trunk=.17, tip=.22, lump=.12, droop=.05, up=.25)),
 ('maple', 53, full, dict(MAPLE, own=1, H=12.5, R=5.6, low=.24, prof=dome(.52, .45, .42), n=40, size=.235, few=1.5, fill=.30, out=(.14, .74), share=.60, lump=.26, lean=.12, cover=.84, forks=3, open=1.35, limb=.26, trunk=.27, wave=.08)),
 ('maple', 56, full, dict(MAPLE, H=15.5, R=4.4, low=.12, prof=dome(.46, .60, .60), n=42, size=.285, few=1.5, fill=.30, out=(.14, .74), share=.60, lump=.27, cover=.86, forks=3, open=.8, limb=.26, trunk=.20)),
 ('maple', 58, full, dict(MAPLE, H=9.1, R=3.0, low=.09, prof=dome(.30, .74, .72), n=54, size=.235, few=1.8, big_=.64, lump=.07, reach=.22, out=(.10, .60), share=.60, cover=1.12, stems=1, lead=.52, limb=.18, trunk=.11, up=.62)),
 ('maple', 72, full, dict(MAPLE, H=17., R=6.1, low=.025, prof=dome(.17, .66, .95), n=92, size=.195, lump=.06, lean=.012, uneven=.02, fill=.6, lead=.20, forks=4, open=.6, limb=.34)),
 ('ash', 81, full, dict(ASHES, H=10.6, R=3.2, low=.09, prof=dome(.30, .66, .72), n=50, size=.255, few=1.7, lump=.17, lean=.03, out=(.12, .62), stems=1, lead=.50, limb=.20, trunk=.12, up=.5)),
 ('ash', 84, full, dict(ASHES, H=10.6, R=3.2, low=.09, prof=dome(.30, .66, .72), n=50, size=.255, few=1.7, lump=.17, lean=.03, out=(.12, .62), stems=1, lead=.50, limb=.20, trunk=.12, up=.5)),
 ('oak', 54, full, dict(OAKS, own=1, H=13., R=5.3, low=.37, prof=dome(.40, .46, .66), n=60, size=.230, lump=.15, forks=4, open=1.35, limb=.26, trunk=.42, lean=.10)),
 ('oak', 55, full, dict(OAKS, H=12.3, R=4.0, low=.15, prof=dome(.50, .50, .52), n=40, size=.270, few=1.4, fill=.25, out=(.14, .74), share=.60, lump=.30, cover=.80, forks=3, open=1.0, limb=.25, trunk=.20)),
 ('locust', 57, full, dict(own=1, H=16.5, R=5.4, low=.31, prof=dome(.50, .46, .52), n=62, size=.210, few=1.4, big_=.72, reach=.12, out=(.10, .50), share=.50, long=1.0, forks=2, open=.75, limb=.30, wave=.06, fine=.022, cells=((23,), 23, 23), lone=23, bark=1, cards=.95, cover=.90, trunk=.27, tip=.25, lump=.08, droop=.0, up=.55, tier=.24)),
 ('locust', 15, full, dict(H=9., R=5., low=.20, prof=dome(.52, .44, .50), n=58, size=.180, forks=4, open=1.1, limb=.28, wave=.07, fine=.022, cells=((23,), 23, 23), lone=23, bark=0, cards=.92, cover=.82, trunk=.15, tip=.22, lump=.18, droop=.0, up=.35, few=1.2, big_=.80, out=(.06, .40), share=.40, long=.95)),
 ('birch', 16, broad, dict(H=12., R=3.2, low=.24, prof=oval(.40, 1.05), n=30, size=.27, flat=1.05, stems=3, lead=.74, wave=.05, cells=((8,), 8, 8), big=1.35, bark=2, cards=.62, droop=.75, trunk=.15, lobes=3, up=-.1, views=4)),
 ('birch', 17, broad, dict(H=14., R=3.0, low=.28, prof=oval(.42, 1.05), n=28, size=.29, flat=1.1, stems=1, lead=.84, wave=.05, cells=((8,), 8, 8), big=1.35, bark=2, cards=.60, droop=.75, trunk=.17, lobes=3, up=-.1, views=4)),
 ('spruce', 18, spruce, dict(H=6.5, R=2.5, low=.0, sag=.30, whorls=11, blur=.20, cells=(11,), bark=3, views=4)),
 ('spruce', 19, spruce, dict(H=9., R=2.8, low=.0, sag=.34, whorls=13, blur=.18, cells=(11,), bark=3, views=4)),
 ('spruce', 20, spruce, dict(H=16., R=4.3, low=.01, sag=.50, hang=1., whorls=14, blur=.12, cells=(10,), bark=3, views=4)),
 ('spruce', 21, spruce, dict(H=19., R=3.5, low=.04, sag=.72, hang=1., gappy=1., whorls=14, blur=.10, cells=(10,), bark=3, views=4)),
 ('pine', 22, pine, dict(H=18., R=3.2, low=.42, prof=lambda u: .62 + 1.15 * u - 1.62 * u * u, sag=.26, cells=(24,), bark=5, views=4)),
 ('pine', 23, pine, dict(H=20., R=2.7, low=.36, prof=lambda u: .80 + .55 * u - 1.18 * u * u, sag=.38, side=.8, cells=(24,), bark=5, views=4)),
 ('pine', 24, pine, dict(H=16., R=3.6, low=.48, prof=lambda u: .55 + 1.65 * u - 1.95 * u * u, sag=.14, side=.6, cells=(24,), bark=5, views=4)),
 ('dead', 93, vase, dict(H=9., R=4.4, low=.17, limbs=8, twigs=9, trunk=.13, cells=(27,), bark=0, views=4)),
 ('dead', 60, vase, dict(H=11., R=3.9, low=.24, limbs=7, twigs=9, trunk=.15, cells=(27,), bark=0, views=4)),
 ('maple', 40, full, dict({**SILVERY, **only}, H=15., R=6.6, low=.05, prof=dome(.36, .50, .80), n=58, size=.235, forks=4, open=1.1, limb=.24, lump=.22)),
 ('maple', 41, full, dict({**MAPLE, **only}, H=12., R=3.8, low=.04, prof=dome(.30, .66, .84), n=46, size=.310, forks=2, open=.6, limb=.2, lump=.20)),
 ('maple', 42, full, dict({**SILVERY, **only}, H=17., R=6.2, low=.04, prof=dome(.46, .50, .74), n=62, size=.240, forks=3, open=.7, limb=.34, lump=.24)),
 ('oak', 43, full, dict({**OAKS, **only}, H=14., R=7., low=.07, prof=dome(.44, .46, .72), n=58, size=.225, forks=4, open=1.3, limb=.26, lump=.24)),
 ('oak', 44, full, dict({**OAKS, **only}, H=16., R=5., low=.04, prof=dome(.46, .52, .72), n=54, size=.285, forks=3, open=.8, limb=.30, lump=.24)),
 ('ash', 45, full, dict({**ASHES, **only}, H=15., R=4.6, low=.04, prof=dome(.44, .52, .74), n=52, size=.290, forks=3, open=.7, limb=.32, lump=.22)),
 ('ash', 46, full, dict({**ASHES, **only}, H=13., R=5., low=.06, prof=dome(.42, .52, .74), n=50, size=.270, forks=3, open=.9, limb=.24, lump=.22)),
 ('ash', 47, full, dict({**ASHES, **only}, H=18., R=4.0, low=.05, prof=dome(.42, .55, .74), n=56, size=.330, forks=2, open=.5, limb=.30, lump=.22)),
 ('spruce', 48, spruce, dict(only, H=14., R=3.4, low=.02, sag=.40, hang=.6, gappy=.6, cells=(10,), bark=3)),
 ('locust', 49, full, dict(only, H=13., R=5., low=.06, prof=dome(.46, .50, .66), n=46, size=.24, forks=3, open=.8, limb=.32, wave=.07, cells=((23,), 23, 23), lone=23, bark=0, cards=.8, cover=1., trunk=.17, lump=.26, droop=.05))]
BUSHES = [
 ('round', 21, bush, dict(H=1.05, R=.75, kind='round', cells=(12,), wild=.5, parts=[(0, .05, .74, .96), (.36, -.16, .56, .78), (-.34, .22, .54, .84), (-.10, -.42, .50, .66)])), ('round', 22, bush, dict(H=1.5, R=1.0, kind='round', cells=(13,), wild=.6, parts=[(.05, 0, .68, .98), (-.42, .10, .54, .72), (.38, .30, .52, .82), (.10, -.46, .50, .64)])), ('round', 23, bush, dict(H=1.0, R=.95, kind='round', cells=(14,), leaf=1.05)), ('round', 31, bush, dict(H=1.0, R=.95, kind='round', cells=(12, 20, 20), wild=.8, leaf=1.0, parts=[(0, 0, .66, .98), (.44, .18, .52, .74), (-.42, .26, .54, .86), (-.16, -.46, .50, .66), (.34, -.40, .46, .58)])),
 ('shrub', 30, bush, dict(H=2.5, R=2.0, kind='round', cells=(13,), leaf=1.0, wild=1., m=BNEAR, parts=[(.06, .02, .58, 1.0), (.46, .24, .46, .74), (-.44, .30, .50, .84), (-.30, -.42, .46, .62), (.36, -.44, .44, .80), (.02, .62, .38, .52)])), ('shrub', 32, bush, dict(H=1.2, R=.9, kind='round', cells=(13, 12), leaf=.9, wild=.8, parts=[(-.08, .04, .64, .98), (.44, .10, .50, .70), (-.40, -.32, .48, .60), (.12, .48, .46, .80)])), ('shrub', 35, bush, dict(H=2.2, R=1.5, kind='round', cells=(13, 12), leaf=1., wild=1., parts=[(-.20, .10, .56, 1.0), (.34, -.14, .52, .86), (.10, .50, .44, .60), (-.46, -.36, .42, .54), (.52, .36, .36, .46)])),
 ('hedge', 24, bush, dict(H=1.4, R=.6, kind='hedge', cells=(12,), leaf=.95)), ('hedge', 25, bush, dict(H=1.6, R=.6, kind='hedge', cells=(14,), leaf=1.0)), ('juniper', 33, bush, dict(H=.8, R=3.0, kind='round', cells=(25,), leaf=.74, wild=1., parts=[(0, 0, .60, .90), (.50, .12, .52, .78), (-.46, .28, .54, 1.02), (-.18, -.50, .52, .72), (.30, -.46, .50, .88), (.10, .52, .48, .68)])),
 ('flower', 26, bush, dict(parts=[(-.40, .10, .62, .90), (.42, -.22, .56, 1.05), (.08, .46, .52, .66), (.05, -.50, .46, .74)], H=.55, R=.50, kind='round', cells=(19,), m=54, leaf=.74, wild=1.)), ('flower', 27, bush, dict(parts=[(-.34, -.20, .66, 1.0), (.44, .16, .58, .78), (-.05, .52, .48, .60)], H=.60, R=.55, kind='round', cells=(20,), m=54, leaf=.80, wild=1.)), ('flower', 28, bush, dict(parts=[(-.42, .16, .58, .84), (.36, .30, .54, 1.05), (.12, -.44, .56, .70)], H=.50, R=.48, kind='round', cells=(21,), m=50, leaf=.72, wild=1.)), ('flower', 34, bush, dict(parts=[(-.38, .22, .58, .75), (.38, .20, .60, 1.0), (-.02, -.44, .50, .62)], H=.50, R=.45, kind='round', cells=(26, 26, 19), m=50, leaf=.70, wild=1.)), ('flower', 29, bush, dict(H=.60, R=.60, kind='flower', cells=(22,), m=12))]
def made(k):
    """grows one plant and puts it aside"""
    import pickle, time; name, seed, f, S = (TREES + BUSHES)[k]; tag = f'{name}.{seed}'; tree = f is not bush; TRY = json.loads(__import__('os').environ.get('TRY', '{}')); S = dict(S, **{**(TRY.get('*', {}) if f is full else {}), **TRY.get(tag, {})}); t0 = time.time(); tex = sheet_level(2) if tree else None; p = finish(f(name, seed, S), tree); d, J = pack(p)
    if S.get('only'): d, J = d[:0], dict(R=J['R'], H=J['H'], leaf=[[0, 0]] * 3, wood=[[[0, 0]] * len(b) for b in WOOD])
    old = KEEP / (tag + '.pkl'); quick = __import__('os').environ.get('QUICK') and old.exists()
    ft = pickle.load(open(old, 'rb'))[2] if quick else None if not tree else far(finish(spruce(name, seed, S, True), True, p), tex, turn=.38, soft=.52) if f is spruce else far(finish(alike(f(name, seed, dict(S, many=1)), p), True, p), sheet_level(1), soft=SOFT, green=name == 'locust', tips=True) if f is full else far(p, sheet_level(0) if name == 'dead' else tex, soft=.30, green=name == 'locust', bare_=name == 'dead'); pickle.dump((d, J, ft), open(KEEP / (tag + '.pkl'), 'wb')); q, ao = p.fit[0]
    return f"{tag} cards {[len(l) for l in p.leaf]} wood {[[len(b[2]) for b in pieces(p, k)] for k in range(3)]} of {len(p.wood[0][-1])} H {p.S['H']:.1f} R {p.S['R']:.1f} scale {getattr(p, 'scale', '')} thick {q[:, 0].mean():.2f} open {ao.mean():.2f} {time.time() - t0:.1f} s"
SOFT = .42       # how much shade the boughs throw on each other in the far pictures
def join(all_=True):
    """puts all plants that are there into the files of the page"""
    import pickle; ALL = []; tiles = []
    for name, seed, f, S in TREES + BUSHES:
        file = KEEP / f'{name}.{seed}.pkl'
        if all_ or file.exists(): d, J, ft = pickle.load(open(file, 'rb')); ALL.append((name, seed, S, d, J, ft))
    at = 0; J2 = dict(cells=[COLS, ROWS], near=NEAR, mid=MID, far=FAR_, wood=WOOD, ta=TA, tb=TB, tile=[TW, TH, 1, FX, FY0, FY1], trees={}, bushes={}, bush=[BNEAR, BMID, BFAR]); rows = []; tiles = []
    for name, seed, S, d, J, ft in ALL:
        e = dict(H=round(J.get('H', S['H']), 3), R=round(J.get('R', S['R']), 3), leaf=[[a + at, n] for a, n in J['leaf']], wood=[[[a + at, n] for a, n in w] for w in J['wood']], **({'tile': len(tiles), 'views': len(ft), 'bare': S.get('bare_', bare(ft))} if ft else {}), **({k: 1 for k in ('only', 'own') if S.get(k)}), **({'id': seed} if ft else {})); rows.append(d); at += len(d); (J2['trees'] if ft else J2['bushes']).setdefault(name, []).append(e)
        if ft: tiles += ft
    d = np.concatenate(rows); h = -(-len(d) // 1024); d = np.concatenate([d, np.zeros((h * 1024 - len(d), 4), np.uint32)]); J2['size'] = [1024, h]; nx = 12; ny = -(-len(tiles) // nx); J2['sheet'] = [nx, ny]; C, A, B = [np.zeros((ny * TH, nx * TW, c), np.float32) for c in (3, 1, 4)]
    for i, (c, a, b) in enumerate(tiles): y, x = i // nx * TH, i % nx * TW; C[y:y + TH, x:x + TW] = c; A[y:y + TH, x:x + TW, 0] = a; B[y:y + TH, x:x + TW] = b
    def save(name, im, *o): t = OUT / ('.new_' + name); cv2.imwrite(str(t), im, list(o)); t.rename(OUT / name)
    enc = lambda x: np.where(x < .0031308, x * 12.92, 1.055 * np.maximum(x, 1e-9) ** (1 / 2.4) - .055); full = [cv2.IMWRITE_JPEG_QUALITY, 85, cv2.IMWRITE_JPEG_SAMPLING_FACTOR, cv2.IMWRITE_JPEG_SAMPLING_FACTOR_444]; h2 = lambda x: cv2.resize(x.astype(np.float32), (x.shape[1] // 2, x.shape[0] // 2), interpolation=cv2.INTER_AREA); b8 = lambda x: (np.clip(x, 0, 1) * 255 + .5).astype(np.uint8); save('plantfarc.jpg', b8(enc(C))[..., ::-1], *full); q = h2(B); save('plantfart.jpg', b8(q[..., 1:] / TB * .5 + .5)[..., ::-1], *full); save('plantfard.jpg', b8(q[..., 0] / TA), cv2.IMWRITE_JPEG_QUALITY, 90); save('plantfara.png', b8(A[..., 0]), cv2.IMWRITE_PNG_COMPRESSION, 9)
    (OUT / '.new_plants.bin').write_bytes(gzip.compress(d.astype('<u4').tobytes(), 9)); (OUT / '.new_plants.json').write_text(json.dumps(J2, separators=(',', ':'))); (OUT / '.new_plants.bin').rename(OUT / 'plants.bin'); (OUT / '.new_plants.json').rename(OUT / 'plants.json'); print({f.name: f.stat().st_size // 1024 for f in sorted(OUT.glob('plant*'))}, 'corners', at)
    f = A; b = enc(C) * f + np.array([.77, .80, .83]) * (1 - f); pathlib.Path('/tmp/plants').mkdir(exist_ok=True); cv2.imwrite('/tmp/plants/far.jpg', (b[..., ::-1] * 255).clip(0, 255).astype(np.uint8), [1, 90])
if __name__ == '__main__':
    import multiprocessing; PART = '-' in ONLY; L_ = [] if PART else [k for k, (name, seed, f, S) in enumerate(TREES + BUSHES) if not (KEEP / f'{name}.{seed}.pkl').exists() or not ONLY or f'{name}.{seed}' in ONLY or name in ONLY]          # -: only what is already grown
    with multiprocessing.Pool(2) as pool:
        for t in pool.imap_unordered(made, L_): print(t, flush=True)
    join(not PART)
