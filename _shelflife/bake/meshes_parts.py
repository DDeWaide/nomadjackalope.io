"""Shared pieces: caps, necks, bags, printed boxes, tags, heaps."""
from meshes_kit import *
def q3(L, a, b, c): return (a, b, c)[L]
def cap(r, h, L, mat=C3, y=0, ribs=30, part=1, dome=.0, tamper=True, r1=None, crease=30):
    """screw cap with grip ribs, its lower ring stays on the bottle"""
    r1 = r1 or r; m = M(); n = q3(L, ribs * 2, 12, 6)
    if L: return lathe([(0, y), (r, y), (r1, y + h), (0, y + h + dome)], n, mat, part=part, crease=40)
    e = min(.12, h * .15); prof = fil([(r - .1, y + (h * .2 if tamper else 0)), (r, y + (h * .22 if tamper else .02)), (r1, y + h - e * 1.4), (r1 - e, y + h, e * .5), (r1 * .55, y + h + dome * .7), (0, y + h + dome)], 1); u = np.arange(n + 1); a = (u / n - .25) * tau; k = np.where(u % 2 == 0, 1., 1 - min(.07 / r, .05)); G = []
    for i, (rr_, yy) in enumerate(prof): kk = k if 0 < i < len(prof) - 3 else np.ones(n + 1); G.append(np.stack([rr_ * kk * np.sin(a), np.full(n + 1, yy), rr_ * kk * np.cos(a)], 1))
    grid(m, np.array(G), None, mat, part=part, crease=crease)
    if tamper: m += lathe(fil([(r - .15, y), (r * 1.01, y, .05), (r * 1.01, y + h * .17, .05), (r - .15, y + h * .17)], 1), 24, mat)
    return m
def neck(r, y0, y1, L, mat, inside=True, seg=None, r0=None, thread=True):
    """bottle mouth with thread, open at the top and dark inside"""
    if L == 2: return M()
    s = seg or q3(L, 24, 10, 6); h = y1 - y0; p = [(r0 or r, y0)]
    if thread and L == 0: p += [(r, y0 + h * .2), (r * 1.07, y0 + h * .3), (r, y0 + h * .4), (r, y0 + h * .5), (r * 1.07, y0 + h * .6), (r, y0 + h * .7)]
    p += [(r, y1), (r * .84, y1)]
    if inside: p += [(r * .8, y0), (0, y0 - .02)]
    return lathe(p, s, mat, crease=50, part=2)
def tagsize(P):
    T = dict(bagbedding=(240, 180), folded=(90, 130), hanging=(60, 90), beanie=(50, 80), gloves=(90, 70), pillowbed=(260, 140), tarp=(240, 120), rugroll=(160, 160), tentbag=(200, 120), sleepingbag=(160, 110), matroll=(130, 130), cordcoil=(180, 90), ropecoil=(150, 90), wirecoil=(100, 60), hosecoil=(300, 160), petbed=(90, 120), teddy=(50, 60), firewood=(300, 140), cooler=(180, 60), tote=(160, 100), trashcan=(110, 140), barrel=(220, 160), compostbin=(220, 130), aquarium=(200, 110), foodbox=(150, 80), pitcher=(90, 60), solarpanel=(120, 60), tire=(180, 60), extensions=(90, 90))
    t = T.get(P['shape']) or (min(120, max(40, round(P['w'] * 1000 * .45))), min(60, max(22, round(min(P['h'] * 1000, 400) * .3)))); return t[0] / 10, t[1] / 10
def tag(w, h, back=True, nx=1, ny=1, curl=0, hole=False):
    """printed card or sticker standing in the x-y plane, middle at 0, front to +z"""
    m = M(); xs = np.linspace(-w / 2, w / 2, nx + 1); ys = np.linspace(-h / 2, h / 2, ny + 1); X, Y = np.meshgrid(xs, ys); Z = curl * ((X / w * 2) ** 2 + (Y / h * 2) ** 2 * .3); G = np.stack([X, Y, -Z], 2); U = np.stack([(X / w + .5) * .496 + .001, Y / h + .5], 2); grid(m, G, U, LABEL)
    if back: G2 = G[:, ::-1] - V(0, 0, .04); U2 = np.stack([.5 + (.5 - X[:, ::-1] / w) * .5, Y / h + .5], 2); grid(m, G2, U2, LABEL)
    return m
def bent(w, h, R, n=8, cx=0, cz=0, y=0, ax='y', off=.03):
    """sticker on a round body of radius R (upright): front u 0 .. .5, middle at +z"""
    a = np.linspace(-w / 2 / R, w / 2 / R, n + 1); ys = np.linspace(y - h / 2, y + h / 2, 2); G = np.array([np.stack([cx + (R + off) * np.sin(a), np.full(n + 1, yy), cz + (R + off) * np.cos(a)], 1) for yy in ys]); U = np.stack([np.repeat(np.linspace(.002, .498, n + 1)[None], 2, 0), np.repeat(V(0.002, .998)[:, None], n + 1, 1)], 2); return grid(M(), G, U, LABEL)
def lumps(rx, rz, y, amp, sc, mat, L, seed=1, part=2, n=None, sag=0, lay=None, rect=False, **kw):
    """an uneven surface (food, grain, powder) that fills an opening"""
    if L == 2: return M()
    n = n or q3(L, 14, 5, 2); t = np.linspace(-1, 1, n + 1); X, Z = np.meshgrid(t, -t)
    if not rect: r = np.maximum(np.abs(X), np.abs(Z)); k = np.hypot(X, Z) + 1e-9; X, Z = X * r / k, Z * r / k
    X, Z = X * rx, Z * rz; Q = np.stack([X, np.zeros_like(X), Z], 2); Y = y + amp * fbm(Q / sc, 2, seed) * 2 - sag * ((X / rx) ** 2 + (Z / rz) ** 2); return grid(M(), np.stack([X, Y, Z], 2), None, mat, part=part, crease=80, lay=lay, **kw)
def ticks(w, r, n, k):
    """grid lines for one side of a rounded box: k steps in each rounded edge, n in the flat between"""
    r = min(r, w * .49); a = np.sin(np.linspace(0, pi / 2, k + 1)) if k else V(0); e = [-w / 2 + r * (1 - cos(t)) for t in np.linspace(pi / 2, 0, k + 1)] if k else []; e = [-w / 2 + r * i / k for i in range(k + 1)] if k else [-w / 2]
    m = list(np.linspace(e[-1], -e[-1], n + 1)); return np.array(e[:-1] + m + [-x for x in e[:-1]][::-1])
def gbox(w, h, d, r=.4, n=(4, 4, 4), k=1, f=None, mats=None, uv='box', skip=(), y=0, **kw):
    """printed box with a grid on every face, r rounding, f(P) bends the points. mats: {'front' ...: mat}"""
    tx, ty, tz = ticks(w, r, n[0], k), ticks(h, r, n[1], k), ticks(d, r, n[2], k); m = M(); inner = np.maximum(V(w, h, d) / 2 - r, 0); e = .0015
    F = dict(front=(tx, ty, lambda a, b: (a, b, 0 * a + d / 2)), back=(-tx, ty, lambda a, b: (a, b, 0 * a - d / 2)), right=(-tz, ty, lambda a, b: (0 * a + w / 2, b, a)), left=(tz, ty, lambda a, b: (0 * a - w / 2, b, a)), top=(tx, -tz, lambda a, b: (a, 0 * a + h / 2, b)), bottom=(tx, tz, lambda a, b: (a, 0 * a - h / 2, b)))
    span = dict(front=(0, .4, 0, .8), right=(.4, .5, 0, .8), back=(.5, .9, 0, .8), left=(.9, 1, 0, .8), top=(0, .4, .8, 1), bottom=(0, .4, .8, 1)) if uv == 'box' else dict(front=(0, .496, 0, 1), back=(.504, 1, 0, 1), right=(.49, .496, 0, 1), left=(.0, .006, 0, 1), top=(0, .496, .985, .999), bottom=(0, .496, .001, .015))
    if uv == 'flatedge': span = dict(front=(0, .479, 0, 1), back=(.504, 1, 0, 1), right=(.482, .498, 0, 1), left=(.482, .498, 0, 1), top=(.482, .498, 0, 1), bottom=(.482, .498, 0, 1))
    for name, (A, B, g) in F.items():
        if name in skip: continue
        a, b = np.meshgrid(A, B); G = np.stack(g(a, b), 2); q = np.clip(G, -inner, inner); v = G - q; l = np.linalg.norm(v, axis=2, keepdims=True); G = np.where(l > 1e-9, q + v / np.maximum(l, 1e-9) * r, G) if r > 0 else G; G[..., 1] += h / 2 + y
        u0, u1, v0, v1 = span[name]; s = np.linspace(0, 1, 2); U = np.stack([u0 + e + (u1 - u0 - 2 * e) * np.abs(a - A[0]) / abs(A[-1] - A[0]), v0 + e + (v1 - v0 - 2 * e) * np.abs(b - B[0]) / abs(B[-1] - B[0])], 2)
        if uv == 'flatedge' and name in ('top', 'bottom'): fa, fb = np.abs(a - A[0]) / abs(A[-1] - A[0]), np.abs(b - B[0]) / abs(B[-1] - B[0]); U = np.stack([u0 + e + (u1 - u0 - 2 * e) * fb, v0 + e + (v1 - v0 - 2 * e) * fa], 2)
        if f is not None: G = f(G)
        mt = (mats or {}).get(name, LABEL); o = {**kw}
        if isinstance(mt, tuple): mt, o['lay'] = mt; U = None
        elif mt != LABEL: U = None
        grid(m, G, U, mt, **o)
    c = M()
    for l in set((q['lay'], q['uv'] is None) for q in m.c):  # one chunk per kind, so that normals run round the edges
        S = [q for q in m.c if (q['lay'], q['uv'] is None) == l]; o = np.cumsum([0] + [len(q['P']) for q in S]); c.add(np.vstack([q['P'] for q in S]), np.vstack([q['T'] + o[i] for i, q in enumerate(S)]), None if S[0]['uv'] is None else np.vstack([q['uv'] for q in S]), np.concatenate([q['mat'] for q in S]), np.concatenate([q['part'] for q in S]), lay=l[0], crease=S[0]['crease'])
    return c
def seam(a, b, w=.08, n=(0, 1, 0), ao=.35, mat=LABEL, uv=None, **kw):
    """a dark thin line on a surface with normal n"""
    a, b, n = V(*a), V(*b), V(*n); t = b - a; t /= np.linalg.norm(t); s = np.cross(n, t) * w / 2; P = np.array([a - s, a + s, b + s, b - s]) + n * .012; T = [[0, 1, 2], [0, 2, 3]] if np.cross(P[1] - P[0], P[2] - P[0]) @ n > 0 else [[0, 2, 1], [0, 3, 2]]; return M().add(P, T, None if uv is None else np.repeat([uv], 4, 0), mat, ao=ao, **kw)
def carton(w, h, d, L, r=None, open=True, content=None, seams=True):
    """printed folding carton. The top comes off as part 1, below it flaps, walls and the goods as part 2"""
    r = r or min(.22, min(w, h, d) * .06)
    if L == 2: return rbox(w, h, d, 0.01, 0, box=True) if False else gbox(w, h, d, 0, (1, 1, 1), 0)
    k = q3(L, 2, 1, 0); m = gbox(w, h, d, r, (1, 1, 1), k, skip=('top',) if open else ()); 
    if not open: return m
    top = gbox(w, h, d, r, (1, 1, 2) if L == 0 else (1, 1, 1), k, skip=('front', 'back', 'left', 'right', 'bottom')); top.set(part=1); m += top
    if L == 0 and seams:
        s = r * .6; uvd = (.2, .9); y = h; m += seam((-w / 2 + s, y, d * .18), (w / 2 - s, y, d * .18), .07, uv=uvd, part=1)
        for x in (-1, 1): m += seam((x * w / 2, h - r * 1.05, -d / 2 + s), (x * w / 2, h - r * 1.05, d / 2 - s), .06, (x, 0, 0), .45, uv=(.45 if x > 0 else .95, .78))
        m += seam((-w / 2 + s, 0, d * .18), (w / 2 - s, 0, d * .18), .07, (0, -1, 0), uv=uvd)
    dp = min(h * .8, float(np.clip(h * .22, 1.3, 4.))); iw, id_ = w - .16, d - .16; I = [(0, 1), (1, 0)]
    R, u = rr(iw, id_, r * .6, 1, False); wall = [np.stack([R[:, 0], np.full(len(R), y), R[:, 1]], 1) for y in (h - .02, h - dp)]; m += loft([(None, wall[0]), (None, wall[1])], None, CARD, part=2, crease=30)
    fh = min(d * .48, h * .7)
    for sx, sz, wd in ((0, 1, w), (0, -1, w), (1, 0, d), (-1, 0, d)):  # flaps, hanging outside
        f = min(fh, h * .8); a = .28; P0 = V(sx * (w / 2 + .05), h, sz * (d / 2 + .05)); t = V(sz, 0, -sx) * wd / 2 * .97; o = V(sx, 0, sz); G = np.array([[P0 - t + o * x + V(0, -y, 0), P0 + t + o * x + V(0, -y, 0)] for x, y in ((f * a, f * .96), (f * .06, f * .3 * .3), (0, 0))]); m += leafquad(G, None, 'card', CARD, crease=50, part=2)
    if content: m += content(iw, id_, h - dp)
    else: m += lumps(iw / 2, id_ / 2, h - dp + .3, min(1., d * .08), 3., WHITE, L, 3, rect=True)
    return m
def bag(w, h, d, L, crimp=(1.2, 1.2), ex=2.2, fill=None, wr=.25, seed=0, n=None, pinch=.05, mat=LABEL, low=0, lay=None, fold=0, back=True, serr=True, sag=0, lump=0, lsc=2., gus=0, tdepth=None):
    """filled bag standing in the x-y plane: two printed sheets, sealed edges. low: belly towards the bottom, fill: height profile"""
    nx, ny = n or q3(L, (18, 20), (6, 6), (2, 3)); m = M(); c0, c1 = crimp; t = np.linspace(0, 1, ny - (2 if L < 2 else 0) + 1); vs = c0 / h + t * (1 - (c0 + c1) / h); vs = np.unique(np.r_[0, vs, 1]) if L < 2 else np.r_[0, vs[1:-1], 1]
    if L < 2 and c0 <= 0: vs = vs[vs >= 0]
    X, Y = np.meshgrid(np.linspace(-1, 1, nx + 1), vs); inn = np.clip((Y - c0 / h) / (1 - (c0 + c1) / h), 0, 1)
    env = (1 - np.abs(X) ** ex) ** (1 / 1.7); b = np.clip(inn * (1 - inn) * 4, 0, 1) ** .55 if fill is None else fill(inn); T = env * b; T = T / max(T.max(), 1e-6)
    if low: T *= 1 + low * (.5 - inn)
    T /= T.max(); xx = X * w / 2 * (1 - pinch * T.max(1, keepdims=True) * 1.0); yy = Y * h
    for s in (1, -1):
        Q = np.stack([xx, yy, np.full_like(xx, s * 7.)], 2); z = T * d / 2
        if L < 2 and wr:
            e0, e1 = np.exp(-np.abs(Y * h - c0) / (h * .13)), np.exp(-np.abs((1 - Y) * h - c1) / (h * .13)); nz = vnoise(np.stack([X * w / 2 / (w * .055), Y * h / (h * .35), 0 * X + s * 3.3 + seed], 2), seed) * (e0 + e1) * 1.2 + fbm(np.stack([X * w / 12, Y * h / 8, 0 * X + s + seed], 2), 3, seed) * .8; ed = np.exp(-(1 - np.abs(X)) * 7) * vnoise(np.stack([X * 3, Y * h / 1.6, 0 * X + s + seed * 3], 2), seed + 5) * 1.1; z = z + wr * (nz + ed) * np.clip(T * 6, 0, 1)
        if lump and L < 2: z = z + lump * vnoise(Q / lsc, seed + 9) * np.clip(T * 3, 0, 1)
        if serr and L == 0: cr = (Y * h < c0 - 1e-6) | (Y * h > h - c1 + 1e-6); z = np.where(cr, .06 * (np.arange(nx + 1) % 2 * 2 - 1) * 0 + .035, np.maximum(z, .035))
        else: z = np.maximum(z, .03)
        if gus: z = np.maximum(z, 0)
        G = np.stack([xx, yy, s * z], 2); u = (X + 1) / 4 * .992 + .001; U = np.stack([u, Y], 2)
        if s < 0: U = np.stack([.503 + (1 - X) / 4 * .992, Y], 2); G = G[:, ::-1]; U = U[:, ::-1]
        if mat == LABEL: grid(m, G, U, mat, crease=80)
        else: grid(m, G, None, mat, crease=80, lay=lay)
    c = m.c; P = np.vstack([c[0]['P'], c[1]['P']]); T2 = np.vstack([c[0]['T'], c[1]['T'] + len(c[0]['P'])]); r = M().add(P, T2, np.vstack([c[0]['uv'], c[1]['uv']]) if c[0]['uv'] is not None else None, mat, crease=75, lay=lay)
    if L == 0 and serr:  # embossed ribs of the seals
        for y0, y1 in (((0, c0),) if c0 > .5 else ()) + (((h - c1, h),) if c1 > .5 else ()):
            for i in range(1, 4): y = y0 + (y1 - y0) * i / 4
            for s in (1, -1):
                k = 5; ys = np.linspace(y0 + .12, y1 - .12, k * 2 + 1); xs = V(-1, 1) * s * w / 2 * .985; G = np.array([[(x, yy_, s * (.045 + (.05 if j % 2 else 0))) for x in xs] for j, yy_ in enumerate(ys)]); U = np.array([[((x / w + .5) * .49 if s > 0 else .505 + (.5 - x / w) * .49, yy_ / h) for x in xs] for yy_ in ys]); r += grid(M(), G, U if mat == LABEL else None, mat, crease=20, lay=lay)
    return r
def lie(m): return m.rx(-90)
def seamring(m): return m
def helix(R, y0, y1, turns, n, a0=0): t = np.linspace(0, 1, n + 1); a = a0 + t * turns * tau; return np.stack([R * np.cos(a), y0 + (y1 - y0) * t, R * np.sin(a)], 1)
def coilshell(w, h, inner, r, L, mat, lay=None, seg=None, seed=2, jit=.35, tile=None):
    """many turns of rope or hose laid up as a ring: only the skin of the bundle, one ridge per turn"""
    R0, R1 = w / 2 * inner + r, w / 2 - r; H0, H1 = r, h - r; nh = max(2, int(round((H1 - H0) / (1.86 * r)))) if L == 0 else 3; nr = max(1, int(round((R1 - R0) / (1.86 * r)))) if L == 0 else 1; C_ = [(lerp(R0, R1, i / nr), H0, 0, -1) for i in range(nr)] + [(R1, H0, .7, -.7)] + [(R1, lerp(H0, H1, i / nh), 1, 0) for i in range(1, nh)] + [(R1, H1, .7, .7)] + [(lerp(R1, R0, i / nr), H1, 0, 1) for i in range(1, nr)] + [(R0, H1, -.7, .7)] + [(R0, lerp(H1, H0, i / nh), -1, 0) for i in range(1, nh)] + [(R0, H0, -.7, -.7)]
    s = seg or q3(L, 26, 12, 8); a = np.arange(s + 1) / s * tau; P = []; g = rng(seed); n = len(C_)
    for i in range(n):
        x, y, nx, ny = C_[i]; x2, y2, mx, my = C_[(i + 1) % n]; an = np.stack([np.cos(a) * 1.3, np.sin(a) * 1.3, 0 * a + i * 3.7], 1); jr, jh = r * jit * vnoise(an, seed), r * jit * vnoise(an + 9.3, seed)
        if L == 0: P.append((x + nx * r + jr, y + ny * r + jh)); gx, gy = (x + x2) / 2 + (nx + mx) / 2 * r * .3, (y + y2) / 2 + (ny + my) / 2 * r * .3; P.append((gx + 0 * a, gy + 0 * a))
        else: P.append((x + nx * r + 0 * a, y + ny * r + 0 * a))
    P.append(P[0]); G = np.array([np.stack([np.sin(a) * p[0], np.maximum(p[1], 0), np.cos(a) * p[0]], 1) for p in P]); v = np.arange(len(P)) * r * .95; U = np.stack([np.repeat((a * w / 2)[None], len(P), 0), np.repeat(v[:, None], s + 1, 1)], 2); ao = np.array([1. if i % 2 == 0 or L else .55 for i in range(len(P))]); return grid(M(), G, U if lay else None, mat, lay=lay, crease=85 if mat != METAL else 38, tile=tile, ao=np.repeat(ao, s + 1))
def coil(R0, R1, r, layers, per, L, mat, lay=None, seg=6, jitter=.1, seed=2, tail=True, steps=22, turn_y=0):
    """a rope or hose laid up in rings, one strand"""
    g = rng(seed); P = []; k = 0
    for j in range(layers):
        for i in (range(per) if j % 2 == 0 else range(per - 1, -1, -1)):
            R = R0 + (R1 - R0) * i / max(per - 1, 1)
            for s in range(steps): a = tau * s / steps; q = 0 if s < steps - 3 else (s - steps + 3) / 3; P.append((R * cos(a) * (1 + g.normal() * jitter * .02), r + j * r * 1.75 + g.normal() * jitter * r * .4, R * sin(a) * (1 + g.normal() * jitter * .02)))
    return sweep(P, r, seg, mat, 'flat', lay=lay, crease=80, up=(0, 1, 0))
