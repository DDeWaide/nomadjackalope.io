"""Sprays of leaves for the trees, bushes and flowers, and blades of grass: every leaf is a small bent surface that lies on others.   python3 leaves.py OUTDIR [cell ...]
leafc.jpg: color of 28 pictures of 512 pixels, four in a row, going on under the cut-out edges   leafa.png: what is cut out   leafn.jpg: which way each single leaf faces (half the size)
leaf.json: for every picture how wide it is in meters and an outline of eight and of six corners around it, so that little empty space gets drawn. /tmp/plant_cells holds the finished pictures between runs
leafmc.jpg, leafma.png: the same 28 places again, 320 pixels each, for trees that stand 15 to 60 meters away: every one a part of a crown (piece(), with the shoots of crown.py) or, for bushes and birches, a cluster of many sprays, so that a big card still shows leaves of their real size (leaf.json: m6, msize, mcover)"""
import sys, pathlib, json, ctypes, subprocess, numpy as np, cv2
HERE = pathlib.Path(__file__).resolve().parent; KEEP = pathlib.Path(__import__('os').environ.get('CELLS', '/tmp/plant_cells')); KEEP.mkdir(exist_ok=True)
subprocess.run(['gcc', '-O3', '-march=native', '-ffast-math', '-shared', '-fPIC', str(HERE / 'plant_raster.c'), '-o', '/tmp/plant_raster.so', '-lm'], check=True); LIB = ctypes.CDLL('/tmp/plant_raster.so'); FP = ctypes.POINTER(ctypes.c_float); F = lambda a: a.ctypes.data_as(FP)
unit = lambda v: v / np.maximum(1e-9, np.linalg.norm(v, axis=-1, keepdims=True)); SS, CELL = 4, 512; K = SS * CELL; COLS, ROWS = 4, 7
def raster(P, N, V, A, T, tex, cut, Z, out):
    P, N, V, A, tex = [np.ascontiguousarray(a, np.float32) for a in (P, N, V, A, tex)]; T = np.ascontiguousarray(T, np.int32); LIB.raster(F(P), F(N), F(V), F(A), A.shape[1], T.ctypes.data_as(ctypes.POINTER(ctypes.c_int)), len(T), F(tex), tex.shape[1], tex.shape[0], ctypes.c_float(cut), F(Z), F(out), Z.shape[1], Z.shape[0])
# ---------- one leaf, flat: x from -.72 to .72, y from the stalk (0) to the tip (1) ----------
X0, X1, Y0, Y1 = -.72, .72, -.16, 1.06
both = lambda h: np.array(h + [(-x, y) for x, y in h[::-1]], float)
NORWAY = [(0, .02), (.09, -.03), (.23, -.07), (.31, -.02), (.47, -.04), (.40, .07), (.43, .13), (.63, .19), (.56, .26), (.69, .40), (.53, .40), (.45, .46), (.35, .43), (.27, .50), (.31, .58), (.36, .65), (.25, .66), (.21, .77), (.12, .78), (0, 1.02)]
SILVER = [(0, .05), (.08, .02), (.20, .0), (.36, -.06), (.31, .06), (.22, .13), (.34, .16), (.54, .20), (.48, .28), (.62, .42), (.44, .39), (.31, .37), (.17, .36), (.12, .43), (.19, .55), (.31, .62), (.21, .67), (.23, .77), (.11, .79), (0, 1.02)]
WHITEOAK = [(0, 0), (.04, .07), (.12, .13), (.17, .18), (.12, .24), (.09, .29), (.18, .34), (.29, .39), (.27, .45), (.14, .47), (.12, .51), (.24, .56), (.37, .61), (.36, .68), (.22, .69), (.16, .72), (.25, .78), (.28, .85), (.18, .90), (.10, .95), (0, 1)]
REDOAK = [(0, 0), (.05, .08), (.16, .11), (.25, .15), (.15, .22), (.10, .27), (.24, .33), (.40, .37), (.34, .43), (.16, .46), (.13, .51), (.28, .57), (.42, .63), (.33, .67), (.17, .69), (.15, .74), (.27, .82), (.16, .85), (.09, .92), (0, 1.02)]
BIRCH = [(0, .02), (.10, .0), (.20, .05), (.31, .12), (.33, .17), (.38, .23), (.36, .28), (.37, .35), (.32, .40), (.31, .47), (.25, .53), (.23, .60), (.17, .66), (.14, .74), (.08, .82), (0, 1.02)]
OVAL = [(0, 0), (.10, .06), (.19, .18), (.24, .34), (.235, .50), (.19, .66), (.12, .82), (.05, .93), (0, 1)]; SMALL = [(0, 0), (.13, .06), (.24, .22), (.28, .45), (.25, .68), (.15, .88), (.05, .97), (0, 1)]
HEART = [(0, .03), (.12, -.03), (.29, .03), (.38, .18), (.36, .24), (.37, .36), (.31, .42), (.29, .54), (.22, .62), (.18, .72), (.10, .82), (0, 1.03)]; LANCE = [(0, 0), (.06, .06), (.12, .22), (.145, .42), (.12, .64), (.07, .84), (0, 1)]
HOSTA = [(0, 0), (.16, .02), (.32, .14), (.40, .34), (.36, .56), (.24, .78), (.10, .93), (0, 1.02)]; PETAL = [(0, 0), (.10, .10), (.24, .40), (.30, .70), (.22, .92), (.08, .98), (0, .94)]
def blade(half, veins, col, vein=(1.5, 1.35, 1.2), px=224, pillow=.35, second=5, edge=None):
    """a leaf's picture: color, what is cut out, and the lean of its skin between the veins"""
    n = px * 4; q = both(half); to = lambda p: np.stack([(p[..., 0] - X0) / (X1 - X0) * n, (Y1 - p[..., 1]) / (Y1 - Y0) * n], -1); I = lambda p, k=16: tuple(np.round(to(np.array(p, float)) * k).astype(int).tolist()); m = np.zeros((n, n), np.float32); cv2.fillPoly(m, [np.round(to(q) * 16).astype(np.int32)], 1., cv2.LINE_AA, 4); v = np.zeros((n, n), np.float32); ln = lambda a, b, w, s: cv2.line(v, I(a), I(b), s, w, cv2.LINE_AA, 4)
    for a, b in veins:
        a, b = np.array(a, float), np.array(b, float); d = b - a; e = np.array([-d[1], d[0]])
        for t in np.linspace(.16, .84, second):
            for g in (1, -1): o = a + d * t; w = o + (d * .62 + e * g * .62) * .42 * (1.05 - t); ln(o, w, 3, .45)
        for i in range(6): ln(a + d * i / 6 * .97, a + d * (i + 1) / 6 * .97, [11, 10, 8, 7, 5, 4][i], 1.)
    if half is not PETAL: ln((0, 0), (0, -.15), 9, 1.); cv2.line(m, I((0, .04)), I((0, -.15)), 1., 8, cv2.LINE_AA, 4)
    h = -cv2.GaussianBlur(v, (0, 0), 9) * 1.6 - cv2.GaussianBlur(v, (0, 0), 26) * 1.8; gx, gy = cv2.Sobel(h, cv2.CV_32F, 1, 0, ksize=5) / 128 * n / 26, cv2.Sobel(h, cv2.CV_32F, 0, 1, ksize=5) / 128 * n / 26; r = np.random.default_rng(1); s = cv2.GaussianBlur(r.standard_normal((n, n)).astype(np.float32), (0, 0), 30); s /= s.std(); c = np.array(col)[None, None] * (1 + .07 * s[..., None]); c = c * (1 + v[..., None] * (np.array(vein) - 1) * .75)
    if edge is not None: d = cv2.distanceTransform((m > .5).astype(np.uint8), cv2.DIST_L2, 5) / n; k = np.clip((.045 + .012 * s - d) / .012, 0, 1)[..., None]; c = c * (1 - k) + np.array(edge) * k
    f = lambda a: cv2.resize(a.astype(np.float32), (px, px), interpolation=cv2.INTER_AREA); w = f(m); o = f(c * m[..., None]) / np.maximum(w[..., None], 1e-3); o = np.where(w[..., None] > .02, o, np.array(col)); return np.dstack([o, w, f(np.clip(-gx * pillow, -.7, .7)), f(np.clip(gy * pillow, -.7, .7))]).astype(np.float32)
def compound(half, n, col):
    """ash: leaflets on both sides of one stalk and one at its end"""
    one = blade(half, [((0, 0), (0, 1))], col, px=112); px = 288; Z = np.full((px, px), -9., np.float32); o = np.zeros((px, px, 7), np.float32); r = np.random.default_rng(3); at = [((0, .60 if n < 6 else .88), 0, .42 if n < 6 else .14)] + [((0, .06 + (.54 if n < 6 else .82) * (i + .5) / n), g * (1.02 - .22 * i / n) if n < 6 else g * 1.25, .36 + .07 * np.sin(i / max(1, n - 1) * 3.1) if n < 6 else .19 + .04 * np.sin(i / (n - 1) * 3.1)) for i in range(n) for g in (1, -1)]
    for i, (p, a, l) in enumerate(at):
        a += r.normal(0, .07); d, e = np.array([np.sin(a), np.cos(a)]), np.array([np.cos(a), -np.sin(a)]); c = np.array([np.array(p) + e * x * l + d * y * l for x, y in ((X0, Y0), (X1, Y0), (X1, Y1), (X0, Y1))]); P = np.stack([(c[:, 0] - X0) / (X1 - X0) * px, (Y1 - c[:, 1]) / (Y1 - Y0) * px, np.full(4, i * .1)], 1); raster(P, np.tile([[.22 * np.sin(i * 2.4), .2 * np.cos(i * 1.7), 1.]], (4, 1)), np.array([[0, 1], [1, 1], [1, 0], [0, 0]]), np.zeros((4, 1)), [[0, 1, 2], [0, 2, 3]], one, .4, Z, o) if False else raster(P, np.tile([[.22 * np.sin(i * 2.4), .2 * np.cos(i * 1.7), 1.]], (4, 1)), np.array([[0, 1], [1, 1], [1, 0], [0, 0]]), np.zeros((4, 0)), [[0, 1, 2], [0, 2, 3]], one, .4, Z, o)
    w = o[..., 3]; s = np.zeros((px, px), np.float32); cv2.line(s, (px // 2, int((Y1 - .60) / (Y1 - Y0) * px)), (px // 2, px - 2), 1., 3, cv2.LINE_AA); k = np.maximum(w, s); c = np.where(w[..., None] > 0, o[..., :3], np.array(col) * 1.5); return np.dstack([c, k, o[..., 4] * w, -o[..., 5] * w]).astype(np.float32)
def feather(n, col):
    """honey locust: a thin stalk with many tiny leaflets on both sides, light between them"""
    px, k = 160, 6; m, nx, c = np.zeros((px * k, px * k), np.float32), np.zeros((px * k, px * k, 2), np.float32), np.zeros((px * k, px * k), np.float32); to = lambda x, y: np.array([(x - X0) / (X1 - X0) * px * k, (Y1 - y) / (Y1 - Y0) * px * k]); r = np.random.default_rng(n)
    for i in range(n):
        for g in (1, -1):
            y = .02 + .94 * (i + .5) / n; l = .155 * (1 - .35 * abs(2 * y - .9) ** 2) * r.uniform(.85, 1.12); a = 1.18 - .30 * y + r.normal(0, .07); d, e = np.array([np.sin(a) * g, np.cos(a)]), np.array([np.cos(a) * g, -np.sin(a)]); o = np.array([0, y]); w = l * .20; q = np.array([to(*(o + d * l * t + e * w * v)) for t, v in ((.02, 0), (.22, .8), (.5, 1), (.8, .75), (1, 0), (.8, -.75), (.5, -1), (.22, -.8))]); q = np.round(q * 16).astype(np.int32); v = r.uniform(.82, 1.15)
            for A, z in ((m, 1.), (c, float(v)), (nx, (float(.30 * g * r.uniform(.3, 1.2)), float(r.normal(0, .15))))): cv2.fillPoly(A, [q], z, cv2.LINE_AA, 4)
    a, b = [tuple(np.round(to(0, y) * 16).astype(int).tolist()) for y in (-.10, .97)]; cv2.line(m, a, b, 1., 6, cv2.LINE_AA, 4); cv2.line(c, a, b, 1.35, 6, cv2.LINE_AA, 4); f = lambda x: cv2.resize(x, (px, px), interpolation=cv2.INTER_AREA); w = f(m); return np.dstack([np.array(col)[None, None] * (f(c) / np.maximum(w, .02)).clip(.6, 1.6)[..., None], w, f(nx)]).astype(np.float32)
def needles(col, tip, n=420, w=.135, flat=False, seed=1):
    """a finger of needles: x and y as in blade, but thin"""
    r = np.random.default_rng(seed); px, k = 224, 4; im, m, nx = np.zeros((px * k, px * k, 3), np.float32), np.zeros((px * k, px * k), np.float32), np.zeros((px * k, px * k, 2), np.float32); to = lambda x, y: (int((x - X0) / (X1 - X0) * px * k * 16), int((Y1 - y) / (Y1 - Y0) * px * k * 16)); cv2.line(m, to(0, -.14), to(0, .97), 1., 9, cv2.LINE_AA, 4); cv2.line(im, to(0, -.14), to(0, .97), (.075, .052, .034), 9, cv2.LINE_AA, 4)
    for i in range(n):
        y = r.uniform(0, 1) ** .9 * .97; a = r.uniform(-1.25, 1.25) if not flat else r.choice([-1, 1]) * r.uniform(.75, 1.25); l = w * r.uniform(.8, 1.2) * (1 if y < .9 else .8); q = i / n; c = np.array(col) * (.45 + .75 * q) * r.normal(1, .14); t = np.clip((y - .70) / .16, 0, 1); c = c * (1 - t) + np.array(tip) * (.6 + .5 * q) * t; x1 = np.sin(a) * l * (.35 + .65 * q if not flat else 1); y1 = y + np.cos(a) * l * .9
        for A, v in ((im, c.tolist()), (m, 1.), (nx, (float(np.sin(a) * .75), .15))): cv2.line(A, to(0, y), to(x1, y1), v, 7 if not flat else 10, cv2.LINE_AA, 4)
    f = lambda a: cv2.resize(a, (px, px), interpolation=cv2.INTER_AREA); w_ = f(m); c = f(im) / np.maximum(w_[..., None], .02); return np.dstack([c, np.clip(w_ * 1.25, 0, 1), f(nx)]).astype(np.float32)
# ---------- many leaves on twigs ----------
class Heap:
    def __init__(s): s.G = {}; s.n = 0
    def put(s, name, P, N, V, A, T): g = s.G.setdefault(name, [[], [], [], [], [], 0]); [g[i].append(a) for i, a in enumerate((P, N, V, A))]; g[4].append(np.asarray(T) + g[5]); g[5] += len(P)
    def leaf(s, name, at, d, n, L, tint, fold=.35, curl=.5, droop=.25, nu=4, nv=5, width=1., twist=0.):
        """at: where the blade begins, d: toward its tip, n: which way its face looks"""
        d = unit(np.array(d, float)); n = unit(np.array(n, float) - d * np.dot(n, d)); r = np.cross(d, n); U, Vv = np.meshgrid(np.linspace(X0, X1, nu + 1), np.linspace(Y0, Y1, nv + 1)); t = np.clip(Vv, 0, 1.1); a = curl * t; big = abs(curl) > 1e-3; y = (np.sin(a) / curl if big else t) + np.minimum(Vv, 0); z = -((1 - np.cos(a)) / curl if big else 0) + np.abs(U) * np.sin(fold) - droop * U ** 2 + twist * U * t; x = U * np.cos(fold) * width; P = (x[..., None] * r + y[..., None] * d + z[..., None] * n) * L + at; N = unit(np.cross(np.gradient(P, axis=1), np.gradient(P, axis=0))); N *= np.sign((N * n).sum(-1).mean() + 1e-9); k = np.arange((nv + 1) * (nu + 1)).reshape(nv + 1, nu + 1); a_, b_, c_, d_ = k[:-1, :-1].ravel(), k[:-1, 1:].ravel(), k[1:, 1:].ravel(), k[1:, :-1].ravel()
        s.put(name, P.reshape(-1, 3), N.reshape(-1, 3), np.stack([(U.ravel() - X0) / (X1 - X0), (Y1 - Vv.ravel()) / (Y1 - Y0)], 1), np.tile([*tint, float(n[2] < 0)], (k.size, 1)), np.concatenate([np.stack([a_, b_, c_], 1), np.stack([a_, c_, d_], 1)])); s.n += 1
    def rod(s, pts, w0, w1, col):
        """a twig: a strip that always faces us, round by its shading"""
        p = np.array(pts, float); d = unit(np.gradient(p, axis=0)); e = unit(np.stack([d[:, 1], -d[:, 0], np.zeros(len(p))], 1)); w = np.linspace(w0, w1, len(p))[:, None] / 2; P = np.stack([p - e * w, p + np.array([0, 0, 1.]) * w, p + e * w], 1).reshape(-1, 3); N = np.stack([-e + [0, 0, .3], np.tile([0, 0, 1.], (len(p), 1)), e + [0, 0, .3]], 1).reshape(-1, 3); t = []; [t.extend([[i * 3 + j, i * 3 + j + 1, i * 3 + j + 4], [i * 3 + j, i * 3 + j + 4, i * 3 + j + 3]]) for i in range(len(p) - 1) for j in (0, 1)]; s.put('plain', P, unit(N), np.full((len(P), 2), .5), np.tile([*col, 0], (len(P), 1)), t)
def soft(a, s):
    """a wide blur, done small"""
    f = max(1, int(s / 5)); h, w = a.shape[:2]
    return cv2.GaussianBlur(a, (0, 0), s) if f < 2 else cv2.resize(cv2.GaussianBlur(cv2.resize(a, (max(4, w // f), max(4, h // f)), interpolation=cv2.INTER_AREA), (0, 0), s / f, borderType=cv2.BORDER_REPLICATE), (w, h), interpolation=cv2.INTER_LINEAR)
def draw(k, H, tex, deep=.62, fit=.985, under=(1.9, 1.6, 2.2), reach=(.012, .04, .12), size=None, relief=0.):
    """the heap seen straight on: color with the shade that leaves throw on each other, cut-out, lean"""
    tex = dict(tex, plain=np.dstack([np.ones((2, 2, 4)), np.zeros((2, 2, 2))]).astype(np.float32)); allP = np.concatenate([p for g in H.G.values() for p in g[0]]); lo, hi = allP[:, :2].min(0), allP[:, :2].max(0); span = size or max(hi - lo) / fit; mid = np.array([(lo[0] + hi[0]) / 2, lo[1] + span * fit / 2]) if hi[1] - lo[1] < span * .97 else (lo + hi) / 2; Z = np.full((K, K), -1e9, np.float32); O = np.zeros((K, K, 11), np.float32); px = K / span
    for name, g in H.G.items(): P = np.concatenate(g[0]).astype(float) * [px, -px, px] + [K / 2 - mid[0] * px, K / 2 + mid[1] * px, 0]; raster(P, np.concatenate(g[1]) * [1, -1, 1], np.concatenate(g[2]), np.concatenate(g[3]), np.concatenate(g[4]), tex[name], .5, Z, O)
    Z = Z / px; m = O[..., 3]; c = O[..., :3] * O[..., 7:10]; ud = O[..., 10:11]; c = c * (1 - ud) + ud * (c * np.array(under) + .012); h = 1024; f = lambda a: cv2.resize(a.astype(np.float32), (h, h), interpolation=cv2.INTER_AREA); m1 = f(m); z = f(np.where(m > 0, Z, 0)) / np.maximum(m1, 1e-3); occ = np.zeros((h, h), np.float32)
    for r in reach: s = r / span * h; w = soft(m1, s); b, b2 = [soft(q * m1, s) / np.maximum(w, 1e-3) for q in (z, z * z)]; sd = np.sqrt(np.maximum(b2 - b * b, 0)); occ += np.clip((b + sd * .5 - z) / (r * 1.6), 0, 1.4) * np.clip(w * 1.3, 0, 1)
    if relief:                                       # which way the clusters face: up is light, down is dark
        for r, k9 in ((.018, .7), (.042, 1.), (.095, .7)): s = r / span * h; w = soft(m1, s) + 1e-3; b = soft(z * m1, s) / w; gy = -(np.roll(b, -2, 0) - np.roll(b, 2, 0)) / 4 / (span / h); occ += relief * k9 * np.clip(gy / np.sqrt(1 + gy * gy), -.75, .9) * np.clip(w * 1.6 - .3, 0, 1)
    ao = cv2.resize(np.exp(-np.clip(occ * deep, -.75, 3.2)), (K, K), interpolation=cv2.INTER_LINEAR); c = c * ao[..., None]; g = lambda a, n: cv2.resize(a.astype(np.float32), (n, n), interpolation=cv2.INTER_AREA); a = g(m, CELL); col = g(c * m[..., None], CELL) / np.maximum(a[..., None], 1e-3); nr = g(O[..., 4:6] * [1, -1] * m[..., None], CELL // 2) / np.maximum(g(m, CELL // 2)[..., None], 1e-3)
    # under the cut-out edges the color goes on, or every leaf would get a dark rim far away
    w = (a > .35).astype(np.float32); out, have = col * w[..., None], w.copy()
    for s in (1.5, 4, 12, 40, 120): b, q = soft(col * w[..., None], s), soft(w, s); t = (have < .5) & (q > .02); out[t] = (b / np.maximum(q, 1e-4)[..., None])[t]; have[t] = 1
    out[have < .5] = (col * w[..., None]).sum((0, 1)) / w.sum(); np.savez(KEEP / f'{k}.npz', c=out.astype(np.float32), a=a.astype(np.float32), n=nr.astype(np.float32), size=span); print(k, 'leaves', H.n, 'wide %.2f m' % span, 'covered %.2f' % a.mean(), 'mean', np.round(((c * m[..., None]).sum((0, 1)) / m.sum()), 3), flush=True)
def polyline(r, a, d, l, n, bend, zslope, wob=.06):
    p = [np.array(a, float)]; ang = np.arctan2(d[0], d[1]); b = bend / n
    for i in range(n): ang += b + r.normal(0, wob); p.append(p[-1] + np.array([np.sin(ang), np.cos(ang), zslope]) * l / n)
    return np.array(p)
def at(p, t): s = np.clip(t, 0, 1) * (len(p) - 1); i = min(int(s), len(p) - 2); f = s - i; return p[i] * (1 - f) + p[i + 1] * f, unit(p[i + 1] - p[i])
turn = lambda d, a, g: np.array([d[0] * np.cos(a) + d[1] * np.sin(a) * g, d[1] * np.cos(a) - d[0] * np.sin(a) * g])
def tree(r, S, sides, side_l, side_a, subs, sub_l, wide=1., top=.62, bend=.35, zs=.35):
    """a branch end that lies in the picture: main twig, side twigs, theirs. Returns (points, thickness, order)"""
    M = polyline(r, (r.normal(0, .02) * S, -.49 * S, 0), (r.normal(0, .10), 1), S * (.49 + top * .5), 9, r.normal(0, bend), .02, .05); T = [(M, .0075 * S, 0)]
    for i in range(sides):
        t = .02 + .96 * (i + r.uniform(.1, .9)) / sides; o, d = at(M, t); g = 1 if i % 2 else -1; l = S * side_l * (.66 + 1.15 * t - 1.35 * t * t) * r.uniform(.78, 1.2) * wide; B = polyline(r, o, turn(d, side_a * r.uniform(.8, 1.2) * (1.30 - .62 * t), g), l, 6, r.normal(-g * .25, .25), r.normal(0, zs)); T.append((B, .0042 * S, 1))
        for j in range(subs): t2 = .22 + .66 * (j + r.uniform(.2, .8)) / subs; o2, d2 = at(B, t2); T.append((polyline(r, o2, turn(d2, side_a * r.uniform(.7, 1.2), 1 if j % 2 else -1), l * sub_l * r.uniform(.7, 1.2) * (1.1 - .5 * t2), 5, r.normal(0, .3), r.normal(0, zs)), .0028 * S, 2))
    return T
def spray(k, seed, S, L, tex, stem, gap, sides=9, side_l=.46, side_a=.95, subs=3, sub_l=.55, spread=1.0, tilt=.55, fold=(.15, .5), curl=(.1, .8), droop=.3, stalk=.35, young=.35, wide=1., flip=.10, deep=.62, hang=0., var=.13, warm=.08, pair=2, under=(1.9, 1.6, 2.2), top=.62, bend=.35, bloom=None, zs=.35):
    r = np.random.default_rng(seed); H = Heap(); names = list(tex); TW = []
    for P, w, o in tree(r, S, sides, side_l, side_a, subs, sub_l, wide, top, bend, zs):
        TW.append((P, o)); H.rod(P, w * 1.5 + .002, w * .6 + .0015, np.array(stem) * r.uniform(.8, 1.2)); ln = np.linalg.norm(np.diff(P, axis=0), axis=1).sum(); n = max(1, round(ln / gap)); st = .06 if o == 0 else .10
        for i in range(n + 1):
            t = st + (1 - st) * i / max(1, n); p, d = at(P, t)
            for g in ((0,) if i == n else ((1, -1) if pair == 2 else ((1,) if i % 2 else (-1,)))):
                a = np.arctan2(d[0], d[1]) + g * spread * r.uniform(.7, 1.25) + r.normal(0, .22); l = L * r.uniform(.70, 1.18) * (.82 if i == n else 1); q = unit(np.array([np.sin(a), np.cos(a) - hang, r.normal(.0, .28)])); e = p + q * l * stalk * r.uniform(.6, 1.3) + [0, 0, r.uniform(0, .06)]; H.rod([p, (p + e) / 2 + [0, 0, .01], e], .0022, .0016, np.array(stem) * .6 + np.array([.05, .06, .02]) * .6)
                nn = np.array([r.normal(0, tilt), r.normal(.12, tilt), 1.]); nn *= -1 if r.random() < flip else 1; y = young * t ** 3 * r.uniform(.3, 1.2) if o else young * .4 * t; c = np.exp(r.normal(0, var)) * np.array([1 + y * .9 + r.normal(0, warm), 1 + y * .62, 1 + y * .1 - r.normal(0, warm) * .5]); H.leaf(names[r.integers(len(names))], e, unit(q + np.array([0, -hang * .5, -r.uniform(0, .5)])), nn, l, c, r.uniform(*fold), r.uniform(*curl), droop * r.uniform(.4, 1.5), twist=r.normal(0, .18))
    if bloom:                                        # heads: how many; each: blossoms in one; size of a petal; spread of a head; lift: how far above the leaves
        T_ = [t for t in TW if t[1]]; top_ = max(p[..., 2].max() for g in H.G.values() for p in g[0])
        for i in range(bloom['heads']):
            P, o = T_[r.integers(len(T_))]; p, d = at(P, r.uniform(.45, 1.05) if bloom.get('spike') is None else r.uniform(.8, 1)); c = np.array(bloom['cols'][r.integers(len(bloom['cols']))]) * np.exp(r.normal(0, .10)); base = np.array([p[0], p[1], top_ * r.uniform(.35, 1.) + .01])
            for j in range(bloom['each']):
                if bloom.get('spike'): u = j / bloom['each']; q = base + np.array([d[0] * u + r.normal(0, .0045), d[1] * u + r.normal(0, .003), .004 * r.random()]) * [bloom['spike'], bloom['spike'], 1]; f = unit(np.array([r.normal(0, .8), r.normal(0, .5), 1.])); sz = bloom['petal'] * (1.15 - .7 * u)
                else: a = r.uniform(0, 6.283); u = np.sqrt(r.random()) * bloom['spread']; q = base + np.array([np.cos(a) * u, np.sin(a) * u, .3 * (bloom['spread'] - u)]); f = unit(np.array([np.cos(a) * u * 14, np.sin(a) * u * 14, 1.]) + r.normal(0, .25, 3)); sz = bloom['petal'] * r.uniform(.8, 1.15)
                e = unit(np.cross(f, [.1, 1, .2])); g_ = np.cross(f, e); a0 = r.uniform(0, 6)
                for m in range(5): a = a0 + m * 1.2566; dd = e * np.cos(a) + g_ * np.sin(a); H.leaf('petal', q, dd + f * .25, f - dd * .25, sz, c * r.uniform(.86, 1.1), .1, .3, .1, 1, 2, width=1.5)
                if bloom.get('eye'): H.leaf('grain', q + f * .001, [0, 1, .2], f, sz * .5, bloom['eye'], 0, 0, 0, 1, 1)
        tex = dict(tex, petal=blade(PETAL, [], (1, 1, 1), px=32), grain=blade(SMALL, [], (1, 1, 1), px=32))
    draw(k, H, tex, deep, under=under)
def tufts(k, seed, S, col, tip, stem, sides=11, L=.15):
    """red pine: every twig ends in a brush of long needles"""
    r = np.random.default_rng(seed); H = Heap(); px, q = 224, 4
    def brush(n, sd):
        g = np.random.default_rng(sd); im, m, nx = np.zeros((px * q, px * q, 3), np.float32), np.zeros((px * q, px * q), np.float32), np.zeros((px * q, px * q, 2), np.float32); to = lambda x, y: (int((x - X0) / (X1 - X0) * px * q * 16), int((Y1 - y) / (Y1 - Y0) * px * q * 16))
        for i in range(n):
            y0 = g.uniform(-.12, .42); a = g.normal(0, .62) * (1 - .4 * max(0, y0)); l = g.uniform(.42, .72); u = i / n; c = (np.array(col) * (1 - .5 * g.random()) + np.array(tip) * .5 * g.random()) * (.45 + .8 * u); e = to(np.clip(np.sin(a) * l, -.7, .7), min(1.04, y0 + np.cos(a) * l))
            for A, v in ((im, c.tolist()), (m, 1.), (nx, (float(np.sin(a) * .6), .2))): cv2.line(A, to(0, y0), e, v, 6, cv2.LINE_AA, 4)
        f = lambda a: cv2.resize(a, (px, px), interpolation=cv2.INTER_AREA); w = f(m); return np.dstack([f(im) / np.maximum(w[..., None], .02), np.clip(w * 1.3, 0, 1), f(nx)]).astype(np.float32)
    for P, w, o in tree(r, S, sides, .56, .85, 3, .5, 1., .62, .35, .35):
        H.rod(P, w * 1.6 + .004, w * .8 + .003, np.array(stem) * r.uniform(.8, 1.2))
        for t in ((.55, .8, 1.) if o else (.5, .7, .9, 1.)):
            p, d = at(P, t)
            for j in range(3): a = np.arctan2(d[0], d[1]) + (r.normal(0, .75) if t < 1 else r.normal(0, .4)); H.leaf('ab'[r.integers(2)], p + [0, 0, r.uniform(0, .05)], [np.sin(a), np.cos(a), r.normal(.1, .3)], [r.normal(0, .5), r.normal(.2, .4), 1], L * r.uniform(.8, 1.2), np.exp(r.normal(0, .15)) * np.array([1 + r.normal(0, .06), 1, 1]), .15, .2, 0, 2, 3)
    draw(k, H, dict(a=brush(150, 1), b=brush(130, 2)), .7, reach=(.012, .04, .10))
def twigs(k, seed, S, stem):
    """what is left of a dead ash: few long twigs, and theirs. A dense heap of them turns into fog from afar"""
    r = np.random.default_rng(seed); H = Heap()
    for P, w, o in tree(r, S, 8, .80, .58, 3, .46, 1., .66, .4, .3):
        c = np.array(stem) * r.uniform(.65, 1.15); H.rod(P, w * 1.5 + .005, w * .7 + .0050, c)
        if o:
            for j in range(2 if o == 1 else 1): t = r.uniform(.35, .95); p, d = at(P, t); q = polyline(r, p, turn(d, r.uniform(.40, .80), 1 if j % 2 else -1), r.uniform(.10, .24) * S / 1.4, 4, r.normal(0, .3), r.normal(0, .3)); H.rod(q, .0062, .0046, c * r.uniform(.8, 1.1))
    draw(k, H, {}, .35, reach=(.01, .04))
def bough(k, seed, S, tex, stem, tl, sides=26, wide=.40, sub=.055, drop=.0, deep=.75, ang=.98, lace=0.):
    """spruce: a flat fishbone of needled fingers"""
    r = np.random.default_rng(seed); H = Heap(); M = polyline(r, (0, -.49 * S, 0), (r.normal(0, .04), 1), S * .97, 10, r.normal(0, .12), .0, .02); H.rod(M, .012 * S, .003 * S, stem); names = list(tex)
    def finger(p, d, l, z): H.leaf(names[r.integers(len(names))], p + np.array([0, 0, z]), [d[0], d[1], r.normal(0, .12)], [r.normal(0, .5), r.normal(0, .3), 1], l, np.exp(r.normal(0, .16)) * np.array([1 + r.normal(0, .05), 1, 1 + r.normal(0, .07)]), 0, r.normal(.1, .25), 0, 2, 4)
    for i in range(sides * 2):
        t = .05 + .95 * (i / (sides * 2)); o, d = at(M, t); g = 1 if i % 2 else -1; l = S * wide * min(1, .52 + 1.6 * t) * (1.03 - t) ** .72 * r.uniform(.70, 1.22) + tl * .7; B = polyline(r, o, turn(d, ang * r.uniform(.86, 1.14) * (1.08 - .30 * t), g), l, 6, -g * r.uniform(.0, .45), r.normal(-drop, .12), .05); H.rod(B, .004 * S, .002 * S, stem); n = max(1, int(l / sub))
        for j in range(n):
            u = (j + r.uniform(.2, .8)) / n; p, e = at(B, u)
            if r.random() > lace: finger(p, turn(e, .72 * r.uniform(.7, 1.3), 1 if j % 2 else -1), min(tl * r.uniform(.8, 1.35) * (1.1 - .35 * u), l * .6 + .05), r.uniform(-.02, .03))
        finger(at(B, .55)[0], at(B, .6)[1], tl * 1.2, .02); finger(at(B, .92)[0], at(B, 1.)[1], tl * 1.05, .02)
    [finger(at(M, t)[0], at(M, t)[1], tl * 1.3, .03) for t in np.linspace(.1, .97, 12)]; draw(k, H, tex, deep, reach=(.01, .03, .09))
def grass(k, seed, S, n, h, w, cols, spread, bend, heads=0, clover=0, base=.30, weeds=0, tall=1., strip=0, bloom=.16, trio=0):
    """blades that stand in a tuft"""
    r = np.random.default_rng(seed); H = Heap(); one = np.ones(3)
    for i in range(n):
        x, z = (r.uniform(-.44, .44) if strip else r.normal(0, spread)) * S, r.uniform(-1, 1) * S * .16; l = h * r.uniform(.55, 1.1) * S * (1 - .45 * strip * abs(x / S * 2) ** 3); a = r.normal(0, .24) + x / S * .9 * (1 - strip); b = r.normal(0, bend) + a * .7; m = 9; p = [np.array([x, 0, z])]; c = np.array(cols[r.integers(len(cols))]) * np.exp(r.normal(0, .14)); zt = r.normal(0, .25)
        if trio: k3 = i % 3 - 1; u3 = r.normal(0, 1); x = (k3 * .325 + u3 * .030) * S; z = r.uniform(-1, 1) * S * .05; p = [np.array([x, 0, z])]; l = h * S * r.uniform(.40, 1.08) * (1 - .10 * abs(u3)); a = u3 * .34 + r.normal(0, .16); b = u3 * .45 + r.normal(0, .55)      # three small tussocks side by side
        for j in range(m): p.append(p[-1] + np.array([np.sin(a), max(-.25, np.cos(a)), zt]) * l / m); a += b / m * (.4 + 1.4 * j / m)
        p = np.array(p); d = unit(np.gradient(p, axis=0)); e = unit(np.stack([d[:, 1], -d[:, 0], np.full(len(p), r.normal(0, .6))], 1)); t = np.linspace(0, 1, m + 1); wd = (w * r.uniform(.7, 1.3) * np.minimum(1, 1.05 - t ** 2.2) * np.minimum(1, .6 + t * 2))[:, None] / 2; P = np.stack([p - e * wd, p + e * wd], 1).reshape(-1, 3); nn = np.cross(e, d); nn *= np.sign(nn[:, 2:3] + 1e-9); N = unit(nn + np.array([0, 0, .25])); N = np.stack([N - e * .3, N + e * .3], 1).reshape(-1, 3); g = (base + (1 - base) * np.clip(t * 1.7, 0, 1) ** .8) * (1 + .25 * t); A = np.repeat(np.concatenate([c[None] * g[:, None], np.zeros((len(p), 1))], 1), 2, 0); T = []; [T.extend([[2 * j, 2 * j + 1, 2 * j + 3], [2 * j, 2 * j + 3, 2 * j + 2]]) for j in range(m)]; H.put('plain', P, unit(N), np.full((len(P), 2), .5), A, T)
        if r.random() < heads:
            o, dd = p[-2], d[-1]; hc = np.array([(.26, .20, .10), (.20, .17, .085), (.17, .15, .10), (.22, .14, .10)][r.integers(4)]) * r.uniform(.8, 1.2); ln = r.uniform(.07, .16) * tall; sd = np.array([dd[1], -dd[0], 0])
            for q in range(26): u = r.random(); g_ = r.choice([-1, 1]); H.leaf('grain', o + dd * ln * u + sd * g_ * (1 - u) ** .7 * .030 * tall * r.uniform(.2, 1) + [0, 0, r.normal(0, .01)], dd + sd * g_ * .5, [r.normal(0, .5), 0, 1], .013 * tall, hc * r.uniform(.7, 1.3), 0, 0, 0, 1, 1)
    for i in range(clover):
        x = (r.uniform(-.42, .42) if strip else r.normal(0, spread * 1.5)) * S; y = r.uniform(.05, h * .55) * S; o = np.array([x + r.normal(0, .02) * S, y, r.uniform(0, .2) * S]); H.rod([[x, 0, 0], [(x + o[0]) / 2, y * .6, o[2] / 2], o], .0011, .0009, (.05, .08, .02)); y0 = r.uniform(0, 6)
        for g in range(3): a = y0 + g * 2.094; H.leaf('clover', o, [np.sin(a), np.cos(a) * .55, .2], [r.normal(0, .2), .5, 1], .0135 * r.uniform(.8, 1.2), np.exp(r.normal(0, .12)) * one, .2, .2, .0, 2, 2)
        if r.random() < bloom:
            q = o + [r.normal(0, .01), .018, .01]
            for g in range(22): a, b = r.uniform(0, 6.28), r.uniform(-.4, 1.3); H.leaf('floret', q, [np.cos(a) * np.cos(b), np.sin(b), np.sin(a) * np.cos(b)], [0, 0, 1], .008, np.array([.62, .60, .55]) * r.uniform(.7, 1.1), 0, 0, 0, 1, 1)
    for i in range(weeds):
        x = r.normal(0, spread * 1.2) * S; hh = S * h * r.uniform(.55, .95); M = polyline(r, (x, 0, .05), (r.normal(0, .12), 1), hh, 8, r.normal(0, .3), 0); H.rod(M, .005, .002, (.055, .085, .025)); u0 = r.random()
        for t in np.linspace(.08, .92, 11): p, d = at(M, t); a = r.uniform(-1.5, 1.5); H.leaf('weed', p, [np.sin(a), .55, .3], [0, .4, 1], .085 * (1.15 - t) * r.uniform(.8, 1.3), np.exp(r.normal(0, .15)) * one, .3, .7, .1)
        if u0 < .22:
            for g in range(60): a = r.uniform(0, 6.28); q = np.sqrt(r.random()) * .035; H.leaf('floret', M[-1] + np.array([np.cos(a) * q, .012 + r.normal(0, .003) - q * q * 6, np.sin(a) * q * .7]), [r.normal(0, 1), 1, 0], [0, .3, 1], .008, np.array([.66, .65, .58] if u0 < .14 else [.62, .42, .05]) * r.uniform(.75, 1.1), 0, 0, 0, 1, 1)
    draw(k, H, dict(grain=blade(LANCE, [], (1, 1, 1), px=32), clover=blade(HEART, [((0, 0), (0, 1))], (.045, .095, .022), px=64), floret=blade(SMALL, [], (1, 1, 1), px=32), weed=blade(LANCE, [((0, 0), (0, 1))], (.05, .095, .025), px=96)), .5, reach=(.008 * S, .03 * S, .1 * S))
def flowers(k, seed, S, n, leaf, L, up, heads, petals, plen, stalk, cup=.4, flat=.35, spike=0, eye=(.45, .28, .04), low=.42, ht=.8):
    r = np.random.default_rng(seed); H = Heap()
    for i in range(n): q = i / n; a = r.normal(0, up); H.leaf('leaf', [r.normal(0, .17) * S, abs(r.normal(0, low * .55)) * S, q * .16 * S - .1 * S], [np.sin(a), np.cos(a), .25], [r.normal(0, .5), .2, 1], L * r.uniform(.7, 1.25), np.exp(r.normal(0, .14)) * np.ones(3) * (.55 + .6 * q), r.uniform(.1, .5), r.uniform(.4, 1.5), .1)
    for i in range(heads):
        x = r.normal(0, .19) * S; h = S * r.uniform(low * .85, ht); M = polyline(r, (x * .6, .05 * S, 0), (x / S * .7 + r.normal(0, .1), 1), h, 7, r.normal(0, .25), r.normal(.05, .1)); H.rod(M, .0032, .002, stalk); c = np.array(petals[r.integers(len(petals))]); o = M[-1] + [0, 0, .08 * S]; f = unit(np.array([r.normal(0, .5), r.normal(.35, .35), 1.]))
        if spike:
            for g in range(spike): t = g / spike; p, d = at(M, .52 + .48 * t); a = r.uniform(-1.9, 1.9); H.leaf('petal', p + [0, 0, .08 * S], [np.sin(a), .5, r.uniform(0, .6)], [0, .2, 1], plen * (1.15 - .75 * t) * r.uniform(.7, 1.2), c * r.uniform(.6, 1.2), .2, .3, 0, 2, 2)
            continue
        e = unit(np.cross(f, [.1, 1, .2])); g_ = np.cross(f, e)
        for ring, (m, s, up_) in enumerate(((7, 1., flat), (6, .72, flat + cup), (5, .45, flat + cup * 1.9)) if cup else ((8, 1., flat),)):
            for j in range(m): a = j / m * 6.283 + ring * .5 + i; q = e * np.cos(a) + g_ * np.sin(a); H.leaf('petal', o + f * ring * .004, q + f * up_, f - q * up_, plen * s * r.uniform(.9, 1.1), c * r.uniform(.82, 1.12) * (1 - .12 * ring), .15, .5, .15, 2, 3)
        [H.leaf('grain', o + f * .008, e * np.cos(j) + g_ * np.sin(j) + f * .6, f, plen * .24, np.array(eye) * r.uniform(.8, 1.2), 0, 0, 0, 1, 1) for j in range(7)]
    draw(k, H, dict(leaf=leaf, petal=blade(PETAL, [((0, 0), (0, .9))], (1, 1, 1), vein=(.86, .84, .86), px=64), grain=blade(SMALL, [], (1, 1, 1), px=32)), .65, reach=(.01, .035, .10))
def hostas(k, seed):
    r = np.random.default_rng(seed); H = Heap(); ov = [((0, 0), (0, .97))]
    for i in range(46): q = i / 46; a = r.normal(0, .95); H.leaf('leaf', [r.normal(0, .10), r.uniform(.05, .22) + (1 - abs(a) / 2) * .16, q * .12], [np.sin(a), np.cos(a) * .75 + .1, .25 + .3 * r.random()], [r.normal(0, .25), .75, .8], .20 * r.uniform(.75, 1.2), np.exp(r.normal(0, .10)) * np.ones(3) * (.6 + .5 * q), .35, r.uniform(.7, 1.6), .1, nu=6)
    for i in range(5): M = polyline(r, (r.normal(0, .05), .1, 0), (r.normal(0, .18), 1), .55, 7, r.normal(0, .3), .03); H.rod(M, .005, .003, (.07, .10, .04)); [H.leaf('bell', at(M, t)[0] + [0, 0, .05], [r.choice([-1, 1]), -.5, .3], [0, 0, 1], .045, (1, 1, 1), .4, .3, 0, 2, 3) for t in np.linspace(.6, 1, 11)]
    draw(k, H, dict(leaf=blade(HOSTA, ov, (.040, .088, .024), second=8, edge=(.30, .33, .17)), bell=blade(LANCE, [], (.42, .34, .56), px=48)), .7, reach=(.02, .06, .16))
def hull(a, n):
    """the outline with n corners that wastes the least"""
    c, _ = cv2.findContours((a > .06).astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE); p = cv2.convexHull(np.concatenate(c))[:, 0].astype(float) + .5; e = p.mean(0); p = list(p + np.sign(p - e) * .8)
    while len(p) > n:
        best = None
        for i in range(len(p)):
            a0, a1, b0, b1 = p[i - 1], p[i], p[(i + 1) % len(p)], p[(i + 2) % len(p)]; d1, d2 = a1 - a0, b0 - b1; det = -d1[0] * d2[1] + d2[0] * d1[1]
            if abs(det) < 1e-9: continue
            w = b1 - a0; t = (-w[0] * d2[1] + d2[0] * w[1]) / det; q = a0 + d1 * t
            if t < 1 - 1e-9: continue
            ar = abs((q - a1)[0] * (b0 - a1)[1] - (q - a1)[1] * (b0 - a1)[0]) / 2
            if best is None or ar < best[0]: best = (ar, i, q)
        if best is None: break
        _, i, q = best; j = (i + 1) % len(p); p[i] = q; p.pop(j)
    return (np.array(p) / a.shape[0]).clip(0, 1)
def cells(ONLY):
    mv = [((0, 0), (0, .98)), ((0, 0), (.62, .40)), ((0, 0), (-.62, .40)), ((0, 0), (.42, -.02)), ((0, 0), (-.42, -.02))]; ov = [((0, 0), (0, .97))]; do = lambda k: (not ONLY and not (KEEP / f'{k}.npz').exists()) or k in ONLY; bark = (.085, .065, .048)
    NM = dict(a=blade(NORWAY, mv, (.040, .082, .018)), b=blade(SILVER, mv, (.048, .090, .024))); OK = dict(a=blade(WHITEOAK, ov, (.034, .068, .017), second=6), b=blade(REDOAK, ov, (.040, .072, .016), second=6)); AS = dict(a=compound(LANCE, 3, (.050, .094, .021)), b=compound(LANCE, 4, (.045, .088, .020))); BI = dict(a=blade(BIRCH, ov, (.054, .104, .022), second=7)); u2 = (1.7, 1.45, 1.9)
    NO = dict(a=blade(NORWAY, mv, (.040, .082, .018), px=128)); SI = dict(a=blade(SILVER, mv, (.047, .087, .025), px=128)); OK = dict(a=blade(WHITEOAK, ov, (.037, .078, .019), second=5, px=144), b=blade(REDOAK, ov, (.042, .082, .018), second=5, px=144)); AS = dict(a=compound(LANCE, 3, (.045, .089, .023)), b=compound(LANCE, 4, (.040, .082, .021)))
    LO = dict(a=feather(11, (.060, .100, .022)), b=feather(13, (.052, .092, .020))); shoots = {0: ('maple', NO, 1, dict(twigs=10, on=5)), 1: ('maple', NO, 2, dict(twigs=9, on=5, long=.40)), 2: ('maple', NO, 5, dict(twigs=11, on=4)), 3: ('oak', OK, 4, dict(twigs=9, on=5)), 4: ('oak', OK, 6, dict(twigs=10, on=4)), 5: ('oak', OK, 8, dict(twigs=9, on=5, long=.38)), 6: ('ash', AS, 7, dict(twigs=8, on=2, tip=5)), 7: ('ash', AS, 9, dict(twigs=9, on=2, tip=4)), 9: ('maple', SI, 10, dict(twigs=11, on=5, size=.120)), 23: ('locust', LO, 24, dict(twigs=16, on=7, tip=9))}; tones = dict(maple=(.034, .062, .0150), oak=(.0300, .0540, .0140), ash=(.0345, .0605, .0172), locust=(.0400, .0650, .0107))
    for k, (kind, tex, seed, more) in shoots.items():
        if do(k): twig(k, seed, kind, tex, bark, under=(1.9, 1.6, 2.3) if tex is SI else u2, more=more); tone(k, (.0345, .0560, .0180) if tex is SI else tones[kind])
    if do(8): spray(8, 9, 1.20, .072, BI, (.055, .035, .026), .034, sides=14, side_l=.60, side_a=.72, subs=6, sub_l=.50, spread=.95, pair=1, stalk=.35, tilt=.6, hang=.35, deep=.6, var=.15)
    if do(10): bough(10, 11, 2.0, dict(a=needles((.031, .054, .031), (.060, .102, .048), seed=1), b=needles((.027, .048, .028), (.050, .086, .042), seed=2)), (.07, .05, .035), .165, 25, .42, .046, lace=.06)
    if do(11): bough(11, 12, 2.0, dict(a=needles((.060, .092, .090), (.128, .180, .172), seed=3), b=needles((.052, .081, .079), (.110, .158, .150), seed=4)), (.07, .05, .035), .165, 23, .46, .048, lace=.08)
    LI = dict(a=blade(HEART, ov, (.042, .086, .020), second=6), b=blade(OVAL, ov, (.046, .090, .021), second=6))
    if do(12): spray(12, 13, .52, .036, dict(a=blade(SMALL, ov, (.036, .074, .015), second=3, px=96), b=blade(OVAL, ov, (.041, .080, .017), second=3, px=96)), bark, .019, sides=15, side_l=.60, side_a=.80, subs=5, sub_l=.42, spread=.95, stalk=.08, tilt=.6, deep=1.0, young=.75, var=.18)
    if do(13): spray(13, 14, .85, .062, LI, bark, .040, sides=13, side_l=.60, subs=5, sub_l=.42, spread=.95, stalk=.2, tilt=.60, deep=.95, young=.55, var=.18)
    if do(14): bough(14, 15, .55, dict(a=needles((.026, .050, .014), (.066, .112, .022), 150, .17, True, 5), b=needles((.022, .045, .013), (.046, .084, .018), 150, .17, True, 6)), (.05, .04, .025), .085, 24, .46, .021, lace=.0, deep=.6)
    if do(15): grass(15, 16, .42, 150, .165, .0030, [(.052, .092, .020), (.060, .100, .023), (.046, .084, .018), (.066, .104, .026), (.098, .112, .044)], .21, .85, base=.34, trio=1)
    if do(16): grass(16, 17, .42, 110, .200, .0031, [(.052, .092, .020), (.060, .100, .023), (.046, .084, .018), (.066, .104, .026), (.110, .115, .050)], .17, 1.0, base=.34, trio=1)
    if do(17): grass(17, 18, 1.05, 260, .78, .0074, [(.060, .098, .024), (.080, .112, .032), (.052, .088, .022), (.13, .125, .050), (.17, .150, .066)], .15, .80, heads=.16, base=.22, strip=.55)
    if do(18): grass(18, 19, 1.05, 190, .70, .0082, [(.058, .098, .024), (.074, .110, .030), (.048, .085, .021), (.11, .115, .045)], .17, .95, heads=.10, weeds=9, base=.22, strip=.55)
    PE = dict(a=blade(HEART, ov, (.046, .092, .024), second=3, px=96), b=blade(OVAL, ov, (.052, .098, .026), second=3, px=96)); GR = dict(a=blade(OVAL, ov, (.058, .092, .042), second=3, px=96), b=blade(LANCE, ov, (.050, .084, .036), second=3, px=96)); FI = dict(a=blade(LANCE, ov, (.050, .096, .022), px=96), b=blade(SMALL, ov, (.044, .086, .020), px=96)); SM = dict(a=blade(SMALL, ov, (.040, .080, .018), second=3, px=96), b=blade(OVAL, ov, (.045, .086, .020), second=3, px=96)); low = dict(sides=14, side_l=.60, side_a=.85, subs=4, sub_l=.45, spread=.95, stalk=.12, tilt=.55, deep=.95, young=.4, var=.17)
    if do(19): spray(19, 20, .50, .042, PE, bark, .026, bloom=dict(heads=30, each=1, petal=.0125, spread=.004, cols=[(.62, .22, .36), (.66, .34, .46), (.55, .14, .30), (.70, .62, .64)], eye=(.5, .42, .2)), **low)
    if do(20): spray(20, 21, .52, .036, SM, bark, .022, bloom=dict(heads=17, each=15, petal=.0062, spread=.021, cols=[(.74, .72, .66), (.70, .69, .62), (.72, .64, .62)]), **low)
    if do(21): spray(21, 22, .50, .034, GR, bark, .022, bloom=dict(heads=15, each=11, petal=.0080, spread=0, spike=.060, cols=[(.20, .13, .46), (.26, .16, .50), (.16, .11, .40)]), **low)
    if do(22): hostas(22, 23)
def more(ONLY):
    """the second list: pine, juniper, yellow perennials, dead twigs"""
    ov = [((0, 0), (0, .97))]; do = lambda k: (not ONLY and not (KEEP / f'{k}.npz').exists()) or k in ONLY; bark = (.085, .065, .048)
    if do(24): tufts(24, 25, 1.45, (.034, .062, .024), (.062, .100, .034), (.13, .085, .060))
    if do(25): bough(25, 26, 1.10, dict(a=needles((.032, .060, .030), (.060, .102, .044), 420, .16, seed=7), b=needles((.028, .052, .027), (.050, .086, .038), 420, .16, seed=8)), (.08, .055, .035), .080, 26, .60, .025, lace=.0, deep=.7, ang=.80)
    if do(26): spray(26, 27, .50, .046, dict(a=blade(LANCE, ov, (.050, .096, .022), px=96), b=blade(SMALL, ov, (.044, .086, .020), px=96)), bark, .024, sides=14, side_l=.60, side_a=.80, subs=4, sub_l=.45, spread=.85, stalk=.10, tilt=.55, deep=.95, young=.4, var=.17, bloom=dict(heads=22, each=1, petal=.0145, spread=.004, cols=[(.72, .50, .04), (.74, .56, .10), (.72, .70, .62)], eye=(.40, .22, .03)))
    if do(27): twigs(27, 28, 1.45, (.105, .118, .086))     # a little green, because the page warms all leaves up; a neutral gray came out pink
# ---------- the second sheet: clusters of sprays for the middle distance ----------
MID = 320
def cluster(k, seed, of, m, size, scale, wide=1., tall=1., up=1.1, depth=.80, loose=.34, rag=.34, small=11, apart=1.62):
    """m sprays of the pictures `of`, laid over each other like the shingles of a bough: the lower ones in the shade of the upper ones, small ones stick out at the rim. size: how wide the cluster is, in meters; scale: how wide a spray is, as a part of that; rag: how uneven its outline"""
    r = np.random.default_rng(seed); n = MID * 4; C = np.zeros((n, n, 3), np.float32); A = np.zeros((n, n), np.float32); src = [np.load(KEEP / f'{q}.npz') for q in of]; src = [(d['c'], d['a']) for d in src]; P = []; ph = r.uniform(0, 6.283, 3); e = lambda a: 1 - rag * (.5 + .5 * np.sin(a * 2 + ph[0])) - rag * .7 * (.5 + .5 * np.sin(a * 3 + ph[1])) - rag * .5 * (.5 + .5 * np.sin(a * 5 + ph[2]))
    for _ in range(6000):                            # places on a ragged patch, apart from each other
        q = r.uniform(-1, 1, 2); a = np.arctan2(q[1], q[0])
        if np.hypot(*q) < e(a) and all(np.hypot(*(q - p)) > apart / np.sqrt(m) for p in P): P.append(q)
        if len(P) >= m: break
    L = [(p, scale * r.uniform(.78, 1.2), 0) for p in P]
    for j in range(small): a = (j + r.uniform(.1, .9)) / small * 6.283; L.append((np.array([np.cos(a), np.sin(a)]) * (e(a) + .10) * r.uniform(.85, 1.35), scale * r.uniform(.42, .66), 1))
    L.sort(key=lambda q: -np.hypot(*q[0]) + r.normal(0, .30) - q[2]); half = .5 - scale * .46
    for j, (p, sz, o) in enumerate(L):
        x, y = np.clip(p * half * [wide, tall], -.5 + sz * .47, .5 - sz * .47); c, a = src[r.integers(len(src))]; t = np.arctan2(x * 1.25, y + .10 + up * .22) + r.normal(0, loose); f = -1 if r.random() < .5 else 1; z = (j + .5) / len(L); k9 = sz * n / 512; co, si = np.cos(t), np.sin(t); M = np.array([[co * k9 * f, -si * k9, 0], [si * k9 * f, co * k9, 0]], np.float32); M[:, 2] = np.array([.5 + x, .5 - y]) * n - M[:, :2] @ [256, 270]
        w = cv2.warpAffine(a, M, (n, n), flags=cv2.INTER_AREA); q = cv2.warpAffine(c, M, (n, n), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE); w = np.clip((w - .35) / .3, 0, 1); sh = 1 - depth * np.clip(cv2.GaussianBlur(cv2.resize(w, (n // 8, n // 8), interpolation=cv2.INTER_AREA), (0, 0), scale * n / 8 * .15) * 1.5, 0, 1); C *= cv2.resize(sh, (n, n), interpolation=cv2.INTER_LINEAR)[..., None]; C = C * (1 - w[..., None]) + q * w[..., None] * (.62 + .66 * z) * np.exp(r.normal(0, .10)) * (1 + np.array([.05, .025, 0]) * r.normal(0, 1)); A = np.maximum(A, w)
    f = lambda x: cv2.resize(x.astype(np.float32), (MID, MID), interpolation=cv2.INTER_AREA); a = f(A); c = f(C * A[..., None]) / np.maximum(a[..., None], 1e-3); g = [(q[0] * q[1][..., None]).sum((0, 1)) / q[1].sum() for q in src]; c *= np.mean(g, 0) @ [.3, .6, .1] / ((c * a[..., None]).sum((0, 1)) / a.sum() @ [.3, .6, .1])          # as light as its sprays, on the whole
    w = (a > .35).astype(np.float32); o, have = c * w[..., None], w.copy()
    for s in (1.2, 3, 9, 30, 90): b, q = soft(c * w[..., None], s), soft(w, s); t = (have < .5) & (q > .02); o[t] = (b / np.maximum(q, 1e-4)[..., None])[t]; have[t] = 1
    o[have < .5] = (c * w[..., None]).sum((0, 1)) / w.sum(); np.savez(KEEP / f'm{k}.npz', c=o.astype(np.float32), a=a.astype(np.float32), size=size); print('cluster', k, 'of', len(L), 'sprays, covered %.2f' % a.mean(), 'mean', np.round((o * a[..., None]).sum((0, 1)) / a.sum(), 3), flush=True)
# ---------- pictures that fit crown.py: one shoot of a crown for the near trees, and for the middle distance a part of a crown with its layers, gaps and twigs ----------
def twig(k, seed, kind, tex, stem, L=1.05, under=(1.9, 1.6, 2.2), deep=.55, fold=(.1, .4), curl=(.1, .8), droop=.25, reach=(.012, .035, .09), **S):
    """a single shoot, seen on its upper side: the stalk comes in at the bottom"""
    import crown; r = np.random.default_rng(seed); one = np.ones((1, 1)); H = Heap(); names = list(tex); F_ = crown.leaves(r, dict(dict(flutter=.42, odd=.10, young=.22), **S), dict(b=one * [0, 0, 0.], g=one * [r.normal(0, .06), 1., 0], N=one * [0, 0, 1.], L=np.array([L]), k=np.zeros(1, int)), kind, S.get('leaf', 1.), 0.)
    for a, b, w in zip(*F_['twigs']): H.rod([a, (a + b) / 2 + r.normal(0, .006, 3), b], w * 1.1 + .001, w * .6 + .001, np.array(stem) * r.uniform(.75, 1.2))
    for p, d, n, z, t in zip(F_['P'], F_['D'], F_['N'], F_['z'], F_['tint']): H.leaf(names[r.integers(len(names))], p + n * .004, d, n, z, t, r.uniform(*fold), r.uniform(*curl), droop)
    draw(k, H, tex, deep, under=under, reach=reach, relief=.5)
def piece(k, seed, kind, tex, of, stem, L=.70, many=44, under=(1.5, 1.35, 1.7), low=.18, dark=.26, wide=1., tall=1., **S):
    """a part of a crown from a little below, as it hangs in the middle distance: shoots in layers, each in the shade of those above it. dark: how light the deepest gaps still are"""
    import crown; r = np.random.default_rng(seed); n = MID * 4; m = S.get('masses', 5); a = np.arange(m) * 2.399963 + r.uniform(0, 6); q = np.r_[0, r.uniform(.42, .62, m - 1)]; C = np.stack([q * np.cos(a) * wide, q * np.sin(a) * .85 * tall, r.uniform(-.25, .15, m)], 1); rc = np.r_[.60, r.uniform(.36, .54, m - 1)]; of_ = unit(C * [.8, 0, 0] + [0, 0, .7]); names = list(tex)
    Q = crown.shoots(r, dict(dict(droop=.22, up=.10, layer=.46, slope=.25, layers=.25, plate=.45, wild=.5, flutter=.62), **S), dict(C=C, rc=rc, of=of_, root=C - of_ * rc[:, None] * .7 - crown.UP * .25 * rc[:, None], mid=lambda y: np.zeros((len(y), 3)) + [0, 0, -.8], flat=.72), many, L, (.30, 1.)); W = crown.leaves(r, S, Q, kind, S.get('leaf', 1.)); mid = W['P'] + W['D'] * W['z'][:, None] * .5
    s = .07; lo = mid.min(0) - .3; g = np.ceil((mid.max(0) + .3 - lo) / s).astype(int); G = np.zeros(g, np.float32); np.add.at(G, tuple(((mid - lo) / s).astype(int).T), W['z'] ** 2 * crown.AREA[kind] / s ** 3 * .5); G = np.ascontiguousarray(np.stack([cv2.GaussianBlur(x, (3, 3), 0) for x in G]).astype(np.float32)); i = np.arange(64) + .5; D = np.stack([np.sqrt(1 - (1 - i / 32) ** 2) * np.cos(i * 2.399963), 1 - i / 32, np.sqrt(1 - (1 - i / 32) ** 2) * np.sin(i * 2.399963)], 1).astype(np.float32)
    def seen(P): P = np.ascontiguousarray(P, np.float32); o = np.zeros((len(P), 64), np.float32); LIB.through(F(P), len(P), F(np.ascontiguousarray(D)), 64, F(G), *[int(x) for x in g], F(np.ascontiguousarray(lo, np.float32)), ctypes.c_float(s), ctypes.c_float(s * .8), F(o)); w = np.clip(D[:, 1] * .75 + D[:, 2] * .35 + .22, 0, None); return (np.exp(-o * 1.05) * w).sum(1) / w.sum()
    ao = seen(mid); up = np.abs(W['N'] @ unit(np.array([.2, .75, .62]))); f = (dark + (1.55 - dark) * ao ** 1.15) * (.42 + .85 * up); ca, sa = np.cos(low), np.sin(low); R = np.array([[1, 0, 0], [0, ca, sa], [0, -sa, ca]]); P, V, N, T = crown.quads(W); X = P @ R.T; lo2, hi2 = np.quantile(X[:, :2], .002, 0), np.quantile(X[:, :2], .998, 0); size = float(max(hi2 - lo2) / .97); c0 = (lo2 + hi2) / 2; px = n / size; to = lambda X: np.stack([(X[:, 0] - c0[0]) * px + n / 2, n / 2 - (X[:, 1] - c0[1]) * px, X[:, 2] * px], 1); Z = np.full((n, n), -1e9, np.float32); O = np.zeros((n, n, 11), np.float32)
    A, B, w = W['twigs']; A, B = A @ R.T, B @ R.T; e = unit(np.cross(B - A, [0, 0, 1.])) * w[:, None] * .6; sh = seen((W['twigs'][0] + W['twigs'][1]) / 2); k4 = np.arange(len(A))[:, None, None] * 4 + np.array([[0, 1, 2], [0, 2, 3]]); raster(to(np.stack([A - e, A + e, B + e * .6, B - e * .6], 1).reshape(-1, 3)), np.tile([[0, 0, 1.]], (len(A) * 4, 1)), np.full((len(A) * 4, 2), .5), np.repeat(np.concatenate([np.array(stem) * (.35 + .9 * sh[:, None]), sh[:, None] * 0], 1), 4, 0), k4.reshape(-1, 3), np.dstack([np.ones((2, 2, 4)), np.zeros((2, 2, 2))]).astype(np.float32), .5, Z, O)
    kind_ = r.integers(len(names), size=len(W['P'])); back = (W['N'] @ R.T)[:, 2] < 0; att = np.concatenate([W['tint'] * f[:, None], back[:, None]], 1)
    for j, q in enumerate(names): t = np.nonzero(kind_ == j)[0]; tri = np.concatenate([T.reshape(-1, 2, 3)[t].reshape(-1, 3)]); raster(to(X), N @ R.T, V, np.repeat(att, 4, 0), tri, tex[q], .5, Z, O)
    b_ = O[..., 10:11]; c = O[..., :3] * O[..., 7:10]; c = c * (1 - b_) + c * np.array(under) * b_; w = O[..., 3]; f_ = lambda x: cv2.resize(x.astype(np.float32), (MID, MID), interpolation=cv2.INTER_AREA); a = f_(w); c = f_(c * w[..., None]) / np.maximum(a[..., None], 1e-3); src = [np.load(KEEP / f'{q}.npz') for q in of]; g_ = [(q['c'] * q['a'][..., None]).sum((0, 1)) / q['a'].sum() for q in src]; c *= np.mean(g_, 0) @ [.3, .6, .1] / ((c * a[..., None]).sum((0, 1)) / a.sum() @ [.3, .6, .1])
    keep(k, c, a, size); print('piece', k, 'of', len(Q['b']), 'shoots', len(W['P']), 'leaves, %.2f m wide, covered %.2f' % (size, a.mean()), flush=True)
def keep(k, c, a, size):
    """the color goes on under the cut-out edges"""
    w = (a > .35).astype(np.float32); o, have = c * w[..., None], w.copy()
    for s in (1.2, 3, 9, 30, 90): b, q = soft(c * w[..., None], s), soft(w, s); t = (have < .5) & (q > .02); o[t] = (b / np.maximum(q, 1e-4)[..., None])[t]; have[t] = 1
    o[have < .5] = (c * w[..., None]).sum((0, 1)) / w.sum(); np.savez(KEEP / f'm{k}.npz', c=o.astype(np.float32), a=a.astype(np.float32), size=size)
def tone(k, want):
    """gives a picture the mean color that the light of the page is matched to"""
    d = dict(np.load(KEEP / f'{k}.npz')); d['c'] = (d['c'] * np.array(want) / ((d['c'] * d['a'][..., None]).sum((0, 1)) / d['a'].sum())).astype(np.float32); np.savez(KEEP / f'{k}.npz', **d)
def clusters(ONLY):
    do = lambda k: not ONLY or k in ONLY or -1 in ONLY or not (KEEP / f"m{k}.npz").exists()
    for k, seed, of, m, size, scale, o in ((8, 10, (8,), 11, 1.95, .46, dict(up=-1., loose=.35, depth=.6)), (12, 12, (12,), 13, 1.10, .44, {}), (13, 13, (13, 12), 12, 1.75, .44, {}), (14, 14, (14,), 12, 1.20, .44, dict(up=2., loose=.35, rag=.2))):
        if do(k): cluster(k, seed, of, m, size, scale, **o)
    mv = [((0, 0), (0, .98)), ((0, 0), (.62, .40)), ((0, 0), (-.62, .40)), ((0, 0), (.42, -.02)), ((0, 0), (-.42, -.02))]; ov = [((0, 0), (0, .97))]; bark = (.085, .065, .048); T = {}
    def tex(n):          # drawn only if one of the parts is asked for
        if n not in T: T[n] = dict(norway=lambda: dict(a=blade(NORWAY, mv, (.040, .082, .018), px=96)), silver=lambda: dict(a=blade(SILVER, mv, (.047, .087, .025), px=96)), oak=lambda: dict(a=blade(WHITEOAK, ov, (.037, .078, .019), px=96), b=blade(REDOAK, ov, (.042, .082, .018), px=96)), ash=lambda: dict(a=compound(LANCE, 3, (.045, .089, .023)), b=compound(LANCE, 4, (.040, .082, .021))), locust=lambda: dict(a=feather(11, (.060, .100, .022)), b=feather(13, (.052, .092, .020))))[n]()
        return T[n]
    for k, seed, kind, leaf, of, o in (
        (0, 1, 'maple', 'norway', (0, 1), {}), (1, 2, 'maple', 'norway', (0, 1), dict(tall=1.15, wide=.85)), (2, 3, 'maple', 'norway', (0, 2), dict(wide=1.12, tall=.8)), (15, 16, 'maple', 'norway', (0, 2), {}), (9, 4, 'maple', 'silver', (9,), dict(droop=.38)), (18, 19, 'maple', 'silver', (9,), dict(droop=.38, wide=1.1, tall=.9)),
        (3, 5, 'oak', 'oak', (3, 4), {}), (4, 6, 'oak', 'oak', (3, 4), dict(tall=1.12, wide=.88)), (5, 7, 'oak', 'oak', (3, 5), dict(wide=1.1, tall=.84)), (6, 8, 'ash', 'ash', (6, 7), dict(droop=.34)), (7, 9, 'ash', 'ash', (6, 7), dict(droop=.34, tall=1.1, wide=.9)), (17, 18, 'ash', 'ash', (6, 7), dict(droop=.34, wide=1.12, tall=.85)), (23, 11, 'locust', 'locust', (23,), dict(many=70)), (16, 17, 'locust', 'locust', (23,), dict(many=70, wide=1.1, tall=.84))):
        if do(k): piece(k, seed, kind, tex(leaf), of, bark, **{**dict(many=dict(ash=46).get(kind, 46), more=dict(ash=dict(twigs=6, on=2, size=.26), locust=dict(twigs=11, on=5), oak=dict(twigs=6, on=4), maple=dict(twigs=6, on=4))[kind]), **o})
def sheet(OUT):
    C, A, N, J = [], [], [], {}
    for k in range(COLS * ROWS):
        f = KEEP / f'{k}.npz'
        if not f.exists(): C.append(np.zeros((CELL, CELL, 3), np.float32)); A.append(np.zeros((CELL, CELL), np.float32)); N.append(np.zeros((CELL // 2, CELL // 2, 2), np.float32)); continue
        d = np.load(f); C.append(d['c']); A.append(d['a']); N.append(d['n']); h8, h6 = hull(d['a'], 8), hull(d['a'], 6); ar = lambda p: abs(sum(p[i - 1][0] * p[i][1] - p[i][0] * p[i - 1][1] for i in range(len(p)))) / 2; J[k] = dict(size=round(float(d['size']), 4), h8=np.round(h8, 4).tolist(), h6=np.round(h6, 4).tolist(), cover=round(float(d['a'].mean()), 3), hull=round(float(ar(h8)), 3), mean=np.round((d['c'] * d['a'][..., None]).sum((0, 1)) / d['a'].sum(), 4).tolist())
    grid = lambda L: np.vstack([np.hstack(L[i:i + COLS]) for i in range(0, COLS * ROWS, COLS)]); enc = lambda x: np.where(x < .0031308, x * 12.92, 1.055 * np.maximum(x, 1e-9) ** (1 / 2.4) - .055); c = (enc(grid(C)).clip(0, 1) * 255 + .5).astype(np.uint8); a = (grid(A).clip(0, 1) * 255 + .5).astype(np.uint8); n = grid(N)
    def save(name, im, *o): t = OUT / ('.new_' + name); cv2.imwrite(str(t), im, list(o)); t.rename(OUT / name)
    full = [cv2.IMWRITE_JPEG_SAMPLING_FACTOR, cv2.IMWRITE_JPEG_SAMPLING_FACTOR_444]; save('leafc.jpg', c[..., ::-1], cv2.IMWRITE_JPEG_QUALITY, 88, *full); save('leafa.png', a, cv2.IMWRITE_PNG_COMPRESSION, 9); save('leafn.jpg', (np.dstack([np.zeros(n.shape[:2]) + .5, n[..., 1] * .5 + .5, n[..., 0] * .5 + .5]) * 255).clip(0, 255).astype(np.uint8), cv2.IMWRITE_JPEG_QUALITY, 76, *full); (OUT / '.new_leaf.json').write_text(json.dumps(J, separators=(',', ':'))); (OUT / '.new_leaf.json').rename(OUT / 'leaf.json')
    M = []; LONE = {15: 2, 16: 5, 17: 7, 18: 28}; z = lambda x: cv2.resize(x, (MID, MID), interpolation=cv2.INTER_AREA)
    for k in range(COLS * ROWS):                     # what has no cluster is the old picture, smaller
        f, g = KEEP / f'm{k}.npz', KEEP / f'{k}.npz'
        if f.exists(): d = np.load(f); cc, aa, sz = d['c'], d['a'], float(d['size'])
        elif g.exists(): d = np.load(g); aa = z(d['a']); cc = z(d['c']); sz = float(d['size'])
        else: M.append((np.zeros((MID, MID, 3), np.float32), np.zeros((MID, MID), np.float32))); continue
        if k in LONE: d = np.load(KEEP / f'{LONE[k]}.npz'); aa = z(d['a']); cc = z(d['c']); sz = float(d['size'])            # grass has no use for this sheet: its four places hold single sprays, for the rim of a crown
        J[k].update(m6=np.round(hull(aa, 6), 4).tolist(), msize=round(sz, 4), mcover=round(float(aa.mean()), 3))
        M.append((cc, aa))
    m_c, m_a = (enc(grid([q[0] for q in M])).clip(0, 1) * 255 + .5).astype(np.uint8), (grid([q[1] for q in M]).clip(0, 1) * 255 + .5).astype(np.uint8); save('leafmc.jpg', m_c[..., ::-1], cv2.IMWRITE_JPEG_QUALITY, 88, *full); save('leafma.png', m_a, cv2.IMWRITE_PNG_COMPRESSION, 9); (OUT / '.new_leaf.json').write_text(json.dumps(J, separators=(',', ':'))); (OUT / '.new_leaf.json').rename(OUT / 'leaf.json')
    f = m_a[..., None] / 255.; b = m_c * f + np.array([196, 204, 212]) * (1 - f); pathlib.Path('/tmp/plants').mkdir(exist_ok=True); cv2.imwrite('/tmp/plants/leafm.jpg', b[..., ::-1].astype(np.uint8), [1, 90])
    f = a[..., None] / 255.; b = c * f + np.array([196, 204, 212]) * (1 - f); pathlib.Path('/tmp/plants').mkdir(exist_ok=True); cv2.imwrite('/tmp/plants/leaf.jpg', cv2.resize(b[..., ::-1].astype(np.uint8), (1280, 1920), interpolation=cv2.INTER_AREA), [1, 90]); print({p.name: p.stat().st_size // 1024 for p in OUT.glob('leaf*')})
if __name__ == '__main__': OUT = pathlib.Path(sys.argv[1]); OUT.mkdir(parents=True, exist_ok=True); O_ = [int(a) for a in sys.argv[2:]]; clusters(O_) if O_ == [-1] else (cells(O_), more(O_), clusters(O_)); sheet(OUT)
