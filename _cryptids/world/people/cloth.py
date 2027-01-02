"""Cloth by itself: ten squares of 256 dots that repeat without a seam, each laid out by the size of real cloth. python3 cloth.py OUT.webp, or cloth.py - see.jpg to look at them
   prints (what lies on the color of the garment; the right half of the file says how much of it): 0 flowers .24 m, 1 plaid .108 m, 2 sprigs .15 m, 3 check .084 m, 4 stripes .06 m
   weaves (how light the threads are, .5 is the middle), .064 m each: 5 jersey, 6 plain weave, 7 denim, 8 twill, 9 wool
   60_people.js lays them on by WHERE A THREAD LIES ON THE CLOTH (cut() below, in meters), so nothing is stretched, however the garment hangs. The big picture of all people (paint.py) keeps only what is cut and sewn: color, folds, seams, buttons, wear"""
import numpy as np, sys, cv2
N = 256; PRINT = ['floral', 'plaid', 'sprig', 'check', 'stripes']; WEAVE = ['jersey', 'plain', 'denim', 'twill', 'wool']; SIZE = [.24, .108, .15, .084, .06, .064, .064, .064, .064, .064]
KIND = dict(tee=(None, 'jersey'), sport=(None, 'jersey'), stripes=('stripes', 'jersey'), sweat=(None, 'jersey'), legging=(None, 'jersey'), floral=('floral', 'plain'), sprig=('sprig', 'plain'), check=('check', 'plain'), plaid=('plaid', 'twill'), denim=(None, 'denim'), twill=(None, 'twill'), khaki=(None, 'twill'), wool=(None, 'wool'))
def style(paint): p, w = KIND.get(paint, (None, None)); return ((PRINT.index(p) + 1 if p else 0) << 4 | (WEAVE.index(w) + 1 if w else 0)) if w else 0
hexc = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)]) / 255.
def st(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def grid(S): u = (np.arange(N * S) + .5) / (N * S); return np.meshgrid(u, u)
def down(x, S): return x.reshape(N, S, N, S, -1).mean((1, 3))
def noise(f, seed, S=1, ax=(1, 1)):
    """smooth noise that repeats: f cells across"""
    R = np.random.default_rng(seed); g = R.random((max(1, f * ax[1]), max(1, f * ax[0]))); u, v = grid(S); x, y = u * g.shape[1], v * g.shape[0]; i, j = np.floor(x).astype(int), np.floor(y).astype(int); a, b = x - i, y - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); G = lambda q, r: g[r % g.shape[0], q % g.shape[1]]; return (G(i, j) * (1 - a) + G(i + 1, j) * a) * (1 - b) + (G(i, j + 1) * (1 - a) + G(i + 1, j + 1) * a) * b
def scatter(R, n, r, have, gap=1.):
    """places that keep apart, also over the edge of the square"""
    out = []
    for _ in range(6000):
        if len(out) >= n: break
        p = R.random(2)
        if all(np.hypot(*((p - q[:2] + .5) % 1 - .5)) > (r + q[2]) * gap for q in have + out): out.append((p[0], p[1], r))
    return out
class Sheet:
    def __init__(s, S=4): s.S = S; s.u, s.v = grid(S); s.c = np.zeros((N * S, N * S, 3)); s.a = np.zeros((N * S, N * S))
    def lay(s, m, col): m = np.clip(m, 0, 1); col = np.broadcast_to(col, s.c.shape) if np.ndim(col) == 1 else col; a = s.a * (1 - m) + m; s.c = np.where(a[..., None] > 1e-6, (s.c * (s.a * (1 - m))[..., None] + col * m[..., None]) / np.maximum(a, 1e-6)[..., None], 0); s.a = a
    def local(s, x, y, t): dx, dy = (s.u - x + .5) % 1 - .5, (s.v - y + .5) % 1 - .5; c, q = np.cos(t), np.sin(t); return dx * c + dy * q, -dx * q + dy * c
    def out(s, base): # where nothing lies the color goes on, or the smaller copies would get a dark rim
        a = down(s.a, s.S)[..., 0]; c = down(s.c * s.a[..., None], s.S); f = np.where(a[..., None] > 1e-4, c / np.maximum(a, 1e-4)[..., None], 0); w = (a > 1e-3).astype(np.float64); g = f.copy()
        for k in (1, 2, 4, 8, 16, 32): B = lambda q: cv2.GaussianBlur(np.pad(q, [(64, 64), (64, 64)] + [(0, 0)] * (q.ndim - 2), 'wrap'), (0, 0), k)[64:-64, 64:-64]; W = B(w); q = B(f * w[..., None]) / np.maximum(W, 1e-6)[..., None]; m = (w <= 0) & (W > 1e-3) & (g.sum(-1) == 0); g[m] = q[m]
        g[g.sum(-1) == 0] = base; return g, a
def flower(s, x, y, r, t, petals, col, heart, wide=.52, seed=0):
    R = np.random.default_rng(seed); px, py = s.local(x, y, t); d = 1 / (N * s.S)
    for k in range(petals):
        a = k / petals * 2 * np.pi + R.normal(0, .07); l = r * R.uniform(.88, 1.06); w = r * wide * R.uniform(.9, 1.1); qx, qy = px * np.cos(a) + py * np.sin(a), -px * np.sin(a) + py * np.cos(a); e = np.hypot((qx - l * .58) / (l * .46), qy / (w * .62 * (.62 + .5 * np.clip(qx / l, 0, 1)))) ; m = st(1 + 3 * d / r, 1 - 3 * d / r, e); shade = 1 - .20 * st(.55, .0, qx / l) - .10 * st(.10, .0, np.abs(qy) / w) * (qx < l * .8) - .08 * st(.72, 1., e); s.lay(m, col * shade[..., None])
    h = np.hypot(px, py) / (r * .24); s.lay(st(1.15, .85, h), heart * (1 - .25 * st(.2, .9, h) * (np.sin(np.arctan2(py, px) * 9) > 0))[..., None])
def leaf(s, x, y, r, t, col):
    px, py = s.local(x, y, t); q = px / r; w = .30 * np.sqrt(np.clip(1 - (q * 2 - 1) ** 2, 0, 1)) * (1.1 - .4 * q); d = 1.5 / (N * s.S) / r; m = st(w + d, w - d, np.abs(py) / r) * (q > 0) * (q < 1); s.lay(m, col * (1 + .22 * st(.05, .0, np.abs(py) / r) - .10 * (py > 0))[..., None])
def floral(base, white, coral):
    s = Sheet(); R = np.random.default_rng(11); T = .24; big = scatter(R, 9, .026 / T, []); mid = scatter(R, 8, .017 / T, big); small = scatter(R, 20, .0075 / T, big + mid); green = np.array([.36, .45, .22])
    for q in big + mid:
        for k in range(2 if q in big else 1): t = R.random() * 6.28; leaf(s, q[0] + np.cos(t) * q[2] * .55, q[1] + np.sin(t) * q[2] * .55, q[2] * R.uniform(.75, .95), t, green * R.uniform(.85, 1.2))
    for i, q in enumerate(big): flower(s, q[0], q[1], .0225 / T * R.uniform(.9, 1.1), R.random() * 6, 5, white if i % 3 else coral, np.array([.55, .30, .10]) if i % 3 else np.array([.96, .82, .35]), seed=i)
    for i, q in enumerate(mid): flower(s, q[0], q[1], .0145 / T * R.uniform(.9, 1.1), R.random() * 6, 5, coral if i % 2 else white * .97, np.array([.96, .80, .30]) if i % 2 else np.array([.80, .42, .16]), seed=50 + i)
    for i, q in enumerate(small): px, py = s.local(q[0], q[1], 0); r = .0042 / T; s.lay(st(1.2, .85, np.hypot(px, py) / r), (white, coral, green)[i % 3] * np.array([1., 1., 1.]))
    return s.out(base)
def woven(warp, weft, S=4, rib=5, over=2):
    """threads that cross: warp(u), weft(v) give colors; the slanting ribs of a twill decide which one lies on top"""
    u, v = grid(S); n = 128; i, j = np.floor(u * n).astype(int), np.floor(v * n).astype(int); top = ((i + j) % 4) < 2; round_ = 1 - .16 * np.abs((np.where(top, u, v) * n) % 1 - .5) * 2; R = np.random.default_rng(3); lw, lf = R.normal(1, .045, n), R.normal(1, .045, n); c = np.where(top[..., None], warp((i + .5) / n) * lw[i % n][..., None], weft((j + .5) / n) * lf[j % n][..., None]) * round_[..., None]; return down(np.clip(c, 0, 1), S), np.ones((N, N))
def plaid(base, dark, light):
    def f(x): # two times 54 mm: a broad dark band, a narrow one, a pale line
        q = (x * 2) % 1; b = (np.abs(q - .5) < .20) * 1.; l = (np.abs(q - .06) < .020) * 1.; n = (np.abs(q - .14) < .018) * .8 + (np.abs(q - .98) < .018) * .8; c = base[None, None] * (1 - b[..., None]) + dark * b[..., None]; c = c * (1 - n[..., None]) + dark * n[..., None]; return c * (1 - l[..., None]) + light * l[..., None]
    return woven(f, f)
def sprig(base, blue):
    s = Sheet(); R = np.random.default_rng(5); T = .15; P = scatter(R, 20, .0125 / T, [], 1.02)
    for i, q in enumerate(P):
        t = R.random() * 6.28; r = .0058 / T * R.uniform(.85, 1.15); px, py = s.local(q[0], q[1], t); stem = (px > r * .3) * (px < r * 2.1) * st(.0008 / T, .0003 / T, np.abs(py - np.sin(px / r) * r * .15)); s.lay(stem, blue * .85); leaf(s, q[0] + np.cos(t) * r * 1.3, q[1] + np.sin(t) * r * 1.3, r * .95, t + .7, blue * .92 + .03); flower(s, q[0], q[1], r, t, 5, blue * R.uniform(.92, 1.12), base * .96, .62, seed=i)
    return s.out(base)
def check(base, line_):
    def f(x): q = (x * 4) % 1; b = (np.abs(q - .5) < .085) * 1. + (np.abs(q - .5) < .20) * (np.abs(q - .5) > .15) * .55; return base[None, None] * (1 - b[..., None]) + line_ * b[..., None]
    return woven(f, f)
def stripes(base, blue): s = Sheet(); q = (s.v * 2) % 1; s.lay(st(.175, .160, np.abs(q - .5)), blue); return s.out(blue)
def threads(kind):
    S = 4; u, v = grid(S); R = np.random.default_rng(9)
    if kind == 'jersey': # columns of small V
        n = 64; x = u * n; i = np.floor(x).astype(int); a = x - i; r = v * 72 + np.abs(a - .5) * 1.1; j = np.floor(r).astype(int); b = r - j; g = R.normal(0, 1, (72, 64)); h = 1 - np.abs(b - .5) * 2; m = .5 + .16 * (h - .5) - .11 * st(.36, .5, np.abs(a - .5)) + .030 * g[j % 72, i % 64] + .05 * (noise(16, 2, S) - .5) + .05 * (noise(60, 4, S) - .5)
    elif kind == 'plain':
        n = 96; i, j = np.floor(u * n).astype(int), np.floor(v * n).astype(int); top = (i + j) % 2 == 0; w, f = R.normal(0, 1, n), R.normal(0, 1, n); m = .5 + .055 * np.where(top, 1 - 4 * ((u * n) % 1 - .5) ** 2, 4 * -((v * n) % 1 - .5) ** 2 + .4) + .022 * w[i % n] + .026 * f[j % n] + .035 * (noise(24, 6, S) - .5)
    elif kind in ('denim', 'twill'):
        n = 80 if kind == 'denim' else 104; i, j = np.floor(u * n).astype(int), np.floor(v * n).astype(int); k = (i + j) % 4; w = R.normal(0, 1, n); lo = noise(3, 21, S, (22, 1)) - .5; amp = 1. if kind == 'denim' else .42; m = .5 + amp * (.115 * np.where(k == 0, 1, -.33) + .050 * w[i % n] + .17 * lo * (1 if kind == 'denim' else .5) + .05 * (noise(70, 8, S) - .5)) - amp * .05 * st(.3, .5, np.abs((u * n) % 1 - .5))
    else: # wool: a soft herringbone with flecks
        n = 48; z = np.abs(((u * 4) % 1) - .5) * 2; r = (v * n + z * 6) % 1; m = .5 + .085 * (np.abs(r - .5) * 4 - 1) + .20 * (noise(64, 12, S) - .5) + .16 * (noise(30, 13, S) - .5); fl = noise(90, 14, S); m = m + .16 * st(.86, .95, fl) - .12 * st(.12, .05, fl)
    m = down(m[..., None], S)[..., 0]; m = m - m.mean() + .5; m = np.clip(m, .05, .95); return np.repeat((1.055 * m ** (1 / 2.4) - .055)[..., None], 3, 2), np.ones((N, N))   # the chip reads it as a color: written down so that .5 comes out as .5
def all_():
    import cast; W = {}
    for c in cast.CAST:
        for w in c['wear']: W.setdefault(w['paint'], w)
    g = lambda k, q, d='#ffffff': hexc(W[k].get(q, d)); return [floral(g('floral', 'base'), g('floral', 'trim'), g('floral', 'second')), plaid(g('plaid', 'base'), g('plaid', 'trim'), g('plaid', 'second')), sprig(g('sprig', 'base'), g('sprig', 'trim')), check(g('check', 'base'), g('check', 'trim')), stripes(g('stripes', 'base'), g('stripes', 'trim'))] + [threads(k) for k in WEAVE]
def cut(S, p, ix, hem=None):
    """where every point of a garment lies on the cloth it was cut from, in meters: across and up, along the thread. Every piece of the pattern by itself, as it lies in the big picture, at the size it has on the body; a flared skirt as what it is, a piece of a ring"""
    import scipy.sparse as sp, scipy.sparse.csgraph as cg; X = p.org if getattr(p, 'org', None) is not None and len(p.org) == len(p.x) else p.x; f = p.f; n = len(p.x); C = np.zeros((n, 2)); L = cg.connected_components(sp.coo_matrix((np.ones(len(f) * 2), (np.r_[f[:, 0], f[:, 1]], np.r_[f[:, 1], f[:, 2]])), (n, n)), False)[1]; J = S.J
    for i in np.unique(L[f[:, 0]]):
        k = np.nonzero(L == i)[0]; t = f[L[f[:, 0]] == i]; a, b = X[t[:, 1]] - X[t[:, 0]], X[t[:, 2]] - X[t[:, 0]]; u, v = p.at[t[:, 1]] - p.at[t[:, 0]], p.at[t[:, 2]] - p.at[t[:, 0]]; det = u[:, 0] * v[:, 1] - u[:, 1] * v[:, 0]; ok = np.abs(det) > 1e-3
        if ok.sum() < 3: continue
        a, b, u, v, det = a[ok], b[ok], u[ok], v[ok], det[ok]; Pu = (a * v[:, 1:2] - b * u[:, 1:2]) / det[:, None]; Pv = (b * u[:, 0:1] - a * v[:, 0:1]) / det[:, None]; A = np.linalg.norm(np.cross(a, b), axis=1)
        if A.sum() < 1e-7: continue   # a thread, no cloth
        w = A / A.sum(); per = np.sqrt(A.sum() / np.abs(det).sum())   # meters a dot
        arm = p.w[k][:, [ix[q + s] for q in ('upperarm_', 'lowerarm_', 'forearm_', 'shoulder_') for s in 'lr']].sum(1).mean(); up3 = np.array([0, 1., 0])
        if arm > .5: s = 'l' if X[k, 0].mean() > 0 else 'r'; d = J[ix['lowerarm_' + s]] - J[ix['upperarm_' + s]]; up3 = -d / np.linalg.norm(d)
        g = np.array([((Pu @ up3) * w).sum(), ((Pv @ up3) * w).sum()]); g /= np.linalg.norm(g) + 1e-12; right = np.array([g[1], -g[0]]) * np.sign((det * w).sum()) * -1; q = p.at[k] - p.at[k].mean(0); C[k] = np.c_[q @ right * per + .013 * i, q @ g * per + X[k, 1].mean()]
        if p.name == 'floral' and A.sum() / 2 > .6: # the skirt: how much cloth there is at every height, from the net itself
            y = X[k, 1]; e = np.sort(np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]), 1); lo, hi = p.at[k, 0].min(), p.at[k, 0].max(); fr = (p.at[k, 0] - lo) / (hi - lo); v0, v1 = p.at[k, 1].min(), p.at[k, 1].max(); vf = (p.at[k, 1] - v0) / (v1 - v0); row = lambda m: 0; Pl = np.linalg.norm(Pu, axis=1) * (hi - lo); vm = ((p.at[t[ok]].mean(1)[:, 1]) - v0) / (v1 - v0); co = np.polyfit(vm, Pl, 1, w=np.sqrt(w)); down_ = (np.linalg.norm(Pv, axis=1) * w).sum() * (v1 - v0); al = co[0] / down_; r = (co[1] + co[0] * vf) / al; ph = (fr - .5) * al; C[k] = np.c_[r * np.sin(ph), -r * np.cos(ph)]; print('   the skirt: %.2f m of cloth at the waist, %.2f at the hem, %.2f m long, a ring of %.0f degrees' % (co[1], co[1] + co[0], down_, np.degrees(al)))
    return np.nan_to_num(C)
def true(p, C, X):
    """how true the cloth lies: the longest and the shortest a centimeter of it becomes (10, 50, 90 of a hundred)"""
    f = p.f; a, b = X[f[:, 1]] - X[f[:, 0]], X[f[:, 2]] - X[f[:, 0]]; u, v = C[f[:, 1]] - C[f[:, 0]], C[f[:, 2]] - C[f[:, 0]]; det = u[:, 0] * v[:, 1] - u[:, 1] * v[:, 0]; ok = np.abs(det) > 1e-9; a, b, u, v, det = a[ok], b[ok], u[ok], v[ok], det[ok]; Pu = (a * v[:, 1:2] - b * u[:, 1:2]) / det[:, None]; Pv = (b * u[:, 0:1] - a * v[:, 0:1]) / det[:, None]; E, G, F = (Pu ** 2).sum(1), (Pv ** 2).sum(1), (Pu * Pv).sum(1); r = E + G; z = np.sqrt(np.maximum(r * r - 4 * (E * G - F * F), 0)); return np.percentile(np.sqrt((r + z) / 2), [10, 50, 90]).round(2), np.percentile(np.sqrt(np.maximum(r - z, 0) / 2), [10, 50, 90]).round(2)
def picture():
    T = all_(); im = np.zeros((N * len(T), N * 2, 3), np.uint8)
    for i, (c, a) in enumerate(T): im[i * N:(i + 1) * N, :N] = np.clip(c * 255 + .5, 0, 255); im[i * N:(i + 1) * N, N:] = np.clip(a * 255 + .5, 0, 255)[..., None]
    return T, im
def packed():
    """people_w.webp as it ships"""
    import io; from PIL import Image; b = io.BytesIO(); Image.fromarray(picture()[1]).save(b, 'WEBP', quality=88, method=6); return b.getvalue()
if __name__ == '__main__':
    from PIL import Image; import pathlib; T, im = picture(); b = packed() if len(sys.argv) < 3 else None
    if b: pathlib.Path(sys.argv[1]).write_bytes(b); print('cloth:', im.shape, len(b), 'bytes')
    else:   # all ten, each four times, to see whether a seam shows
        import cast; W = {}; [W.setdefault(w['paint'], w) for c in cast.CAST for w in c['wear']]; R = [np.tile(hexc(W[PRINT[i]]['base']) * (1 - a[..., None]) + c * a[..., None] if i < 5 else c, (2, 2, 1)) for i, (c, a) in enumerate(T)]; Image.fromarray((np.vstack([np.hstack(R[:5]), np.hstack(R[5:])]) * 255).astype(np.uint8)).save(sys.argv[2], quality=90)
