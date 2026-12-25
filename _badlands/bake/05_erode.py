"""Wears the measured ground down on a 2 m grid.   python3 _badlands/bake/05_erode.py [PREVIEW.jpg]
The elevation data knows the land every 10 m, so its walls are smooth. Here water runs over it: it cuts gullies where it gathers, the slopes
beside them fall back to knife ridges, and hard beds stand out as ledges. What the data knows (the land over some 25 m) is put back after every
round, so the hills stay where they are. Writes into badlands/data:
  fine.webp    what the weather changed, on a 2 m grid: grey = 128 + 14 * sign * sqrt(metres)
  fine4.webp   the same on a 4 m grid, for a headset's own chip
  beds.png     the beds of rock from bottom to top, one pixel to a quarter metre: colour in the first row, hardness in the second
  open.webp    on a 4 m grid, how much of the sky a spot can see; flow.webp how much water runs through it"""
import ctypes, json, pathlib, subprocess, sys, tempfile, time
import numpy as np, cv2
from PIL import Image
ROOT = pathlib.Path(__file__).resolve().parents[2]; DATA = ROOT / '_badlands' / 'data'; OUT = ROOT / 'badlands' / 'data'
F = 4; C8 = 8.0; C = C8 / F; BASE = 700.0; BED0, BEDD, BEDN = 60.0, .25, 1024
h8 = (np.load(DATA / 'height.npy').astype(np.float32) - BASE); mp = np.load(DATA / 'maps.npz'); nz8, nx8 = h8.shape; nx, nz = nx8 * F, nz8 * F
h8 = np.round(h8 / .05).astype(np.float32) * np.float32(.05)      # what the page gets to see of it
def smooth(x, a, b): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

def up(a):
    """four times finer, by the same cubic sums as fineUp() on the page"""
    def ax(a):          # along the last axis
        n = a.shape[-1]; out = np.empty(a.shape[:-1] + (n * F,), np.float32); idx = np.arange(n); g = lambda k: a[..., np.clip(idx + k, 0, n - 1)]
        for s in range(F):
            u = (s + .5) / F - .5; o = 0
            if u < 0: u += 1; o = -1
            w = (((-.5 * u + 1) * u - .5) * u, (1.5 * u - 2.5) * u * u + 1, ((-1.5 * u + 2) * u + .5) * u, (.5 * u - .5) * u * u)
            out[..., s::F] = sum(np.float32(w[k]) * g(o + k - 1) for k in range(4))
        return out
    return ax(ax(a).swapaxes(-1, -2)).swapaxes(-1, -2)

def vnoise(x, y):       # the page's small noise, in single precision as there
    f = np.float32; x = x.astype(f); y = y.astype(f); i = np.floor(x); j = np.floor(y); u = x - i; v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v)
    def H(a, b):
        fr = lambda q: (q - np.floor(q)).astype(f); a = fr(a * f(.1031)); b = fr(b * f(.1031)); d = (a * (b + f(33.33)) + b * (a + f(33.33)) + a * (a + f(33.33))).astype(f); X = a + d; return fr((X + (b + d)) * X)
    return (H(i, j) * (1 - u) + H(i + 1, j) * u) * (1 - v) + (H(i, j + 1) * (1 - u) + H(i + 1, j + 1) * u) * v

# ---- the beds: thin ones on thick ones, some hard, some red, a few white with old ash
rng = np.random.default_rng(23)
STRATA = [(2480, 112, 106, 96), (2560, 146, 136, 114), (2600, 196, 160, 96), (2636, 176, 112, 84), (2668, 168, 164, 144), (2720, 186, 176, 154), (2750, 200, 178, 146), (2800, 188, 162, 132), (2850, 206, 184, 154), (2900, 184, 152, 124), (2950, 210, 190, 162), (3000, 216, 198, 172), (3050, 196, 170, 142), (3100, 222, 206, 182), (3180, 228, 216, 196), (3300, 232, 224, 208)]
ft = (BED0 + BEDD * (np.arange(BEDN) + .5) + BASE) * 3.28084; col = np.stack([np.interp(ft, [s[0] for s in STRATA], [s[k] for s in STRATA]) for k in (1, 2, 3)], 1); hard = np.zeros(BEDN)
i = 0
while i < BEDN:
    t = int(rng.choice([2, 3, 4, 6, 9, 14], p=[.16, .2, .22, .2, .14, .08])); j = min(BEDN, i + t); kind = rng.random(); lum = rng.normal(1, .07); mid = ft[(i + j) // 2 - (1 if (i + j) // 2 >= BEDN else 0)]
    red = .34 if 2620 < mid < 2985 else .10
    if kind < red: c = np.array([166, 112, 90]) * rng.uniform(.88, 1.1); w = rng.uniform(.5, .85); hh = rng.uniform(.0, .35)
    elif kind < red + .07: c = np.array([238, 232, 220]); w = .8; hh = rng.uniform(.4, .8); j = min(BEDN, i + max(2, t // 2))
    elif kind < red + .20: c = np.array([158, 160, 142]); w = rng.uniform(.3, .6); hh = rng.uniform(.0, .3)
    else: c = np.array([204, 186, 156]); w = rng.uniform(.0, .3); hh = rng.uniform(.0, 1.) ** 1.6
    col[i:j] = (col[i:j] * (1 - w) + c * w) * lum; hard[i:j] = hh; i = j
hard = np.convolve(hard, [.25, .5, .25], 'same'); fine = rng.normal(0, 1, BEDN); col *= (1 + .035 * fine)[:, None]; col = cv2.GaussianBlur(col.astype(np.float32), (1, 0), .55) if False else np.stack([np.convolve(col[:, k], [.2, .6, .2], 'same') for k in range(3)], 1); col[0] = col[1]; col[-1] = col[-2]
Image.fromarray(np.stack([np.clip(col, 0, 255), np.repeat(np.clip(hard * 255, 0, 255)[:, None], 3, 1)]).astype(np.uint8)).save(OUT / 'beds.png')

# ---- where the weather may work: on slopes, not on sod, not on the marked trail, not where the map ends
dem = up(h8); X = ((np.arange(nx) + .5) * C - nx * C / 2).astype(np.float32); Z = ((np.arange(nz) + .5) * C - nz * C / 2).astype(np.float32); XX, ZZ = np.meshgrid(X, Z)
big = lambda a, s=0: cv2.resize(a.astype(np.float32), (nx, nz), interpolation=cv2.INTER_LINEAR)
gy, gx = np.gradient(cv2.GaussianBlur(dem, (0, 0), 2.5), C); sl = np.hypot(gx, gy).astype(np.float32); sod = smooth(big(mp['grass']), .40, .56)
r = smooth(sl, .14, .42) * (1 - sod) * (1 - .8 * smooth(big(mp['wash']), .25, .6)) * smooth(big(np.minimum(mp['d_trail'], 200)), 5, 22)
r *= smooth(np.minimum(nx * C / 2 - np.abs(XX), nz * C / 2 - np.abs(ZZ)), 40, 260); r = cv2.GaussianBlur(r, (0, 0), 1.2); r[r < .02] = 0; r = r.astype(np.float32)
warp = ((vnoise(XX * np.float32(.012), ZZ * np.float32(.012)) - .5) * 9).astype(np.float32)
z = dem + r * ((vnoise(XX * .055, ZZ * .055) - .5) * 2.2 + (vnoise(XX * .13 + 7, ZZ * .13) - .5) * 1.1 + (vnoise(XX * .31, ZZ * .31 + 3) - .5) * .5).astype(np.float32); z = z.astype(np.float32)
so = pathlib.Path(tempfile.mkdtemp()) / 'e.so'; subprocess.run(['gcc', '-O3', '-march=native', '-ffast-math', '-shared', '-fPIC', '-o', str(so), str(pathlib.Path(__file__).with_name('05_erode.c')), '-lm'], check=True)
L = ctypes.CDLL(str(so)); P = lambda a: a.ctypes.data_as(ctypes.POINTER(ctypes.c_float)); hf = hard.astype(np.float32); area = np.ones_like(z); f = ctypes.c_float
N = int(next((a[2:] for a in sys.argv[1:] if a.startswith('n=')), 26)); t0 = time.time()
for it in range(N):
    n = L.step(P(z), P(r), P(sl), P(warp), P(hf), BEDN, f(BED0), f(BEDD), nx, nz, f(C), f(.12), f(.46), f(.74), f(2.6), 1234567 + 7919 * it, P(area))
    z += cv2.GaussianBlur(dem - z, (0, 0), 8.0) * r
    if it % 5 == 0: print('round', it, 'cells', n, '%.0f s' % (time.time() - t0), flush=True)
z = z + (cv2.GaussianBlur(z, (0, 0), .7) - z) * .35
d = np.clip((z - dem), -80, 80) * smooth(r, 0, .06); print('changed: mean |d| %.2f m where worn, min %.1f max %.1f' % (np.abs(d[r > 0]).mean(), d.min(), d.max()))
np.savez(DATA / 'fine.npz', d=d.astype(np.float16), r=r.astype(np.float16), area=np.log2(area).astype(np.float16))
enc = lambda d: np.clip(np.round(128 + 14 * np.sign(d) * np.sqrt(np.abs(d))), 0, 255).astype(np.uint8)
e2 = enc(d); Image.fromarray(e2, 'L').convert('RGB').save(OUT / 'fine.webp', lossless=True, quality=100, method=4)
d4 = d.reshape(nz // 2, 2, nx // 2, 2).mean((1, 3)); Image.fromarray(enc(d4), 'L').convert('RGB').save(OUT / 'fine4.webp', lossless=True, quality=100, method=4)
# ---- how open each spot is to the sky, and the water that runs there
q = z.reshape(nz // 2, 2, nx // 2, 2).mean((1, 3)); op = np.zeros_like(q)
for a in range(12):
    ca, sa = np.cos(a * np.pi / 6), np.sin(a * np.pi / 6); hz = np.full(q.shape, 0., np.float32)
    for dd in (1, 2, 3, 5, 8, 13, 21, 34): M = np.float32([[1, 0, ca * dd], [0, 1, sa * dd]]); s = cv2.warpAffine(q, M, (q.shape[1], q.shape[0]), flags=cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_REPLICATE); hz = np.maximum(hz, (s - q) / (dd * 4.0))
    op += 1 - hz / np.sqrt(1 + hz * hz)
op /= 12; la = np.log2(area.reshape(nz // 2, 2, nx // 2, 2).max((1, 3))); fl = smooth(la, 3, 13) * smooth(r.reshape(nz // 2, 2, nx // 2, 2).mean((1, 3)), 0, .2)
Image.fromarray((np.clip(op, 0, 1) * 255).astype(np.uint8), 'L').save(OUT / 'open.webp', quality=88, method=4); Image.fromarray((np.clip(fl, 0, 1) * 255).astype(np.uint8), 'L').save(OUT / 'flow.webp', quality=80, method=4)
for p in ('fine.webp', 'fine4.webp', 'open.webp', 'flow.webp', 'beds.png'): print(p, (OUT / p).stat().st_size // 1024, 'KB')
def shade(cx, cz, w, hh, path):
    i0, j0 = int((cx + nx * C / 2) / C - w / 2), int((cz + nz * C / 2) / C - hh / 2); s = z[j0:j0 + hh, i0:i0 + w]; o = dem[j0:j0 + hh, i0:i0 + w]; out = []
    for a, k in ((o, 0), (s, 1)):
        gy, gx = np.gradient(a, C); l = np.array([-.62, .42, -.66]); l /= np.linalg.norm(l); nn = 1 / np.sqrt(1 + gx * gx + gy * gy); sh = np.clip((-gx * l[0] + l[1] - gy * l[2]) * nn, 0, 1); b = np.clip(((a + warp[j0:j0 + hh, i0:i0 + w] - BED0) / BEDD), 0, BEDN - 1).astype(int)
        out.append((np.clip(col[b], 0, 255) * (.25 + .95 * sh)[..., None]).clip(0, 255).astype(np.uint8))
    Image.fromarray(np.hstack(out)).save(path, quality=90)
if len(sys.argv) > 1 and '=' not in sys.argv[1]: shade(-2700, 700, 760, 900, sys.argv[1])
