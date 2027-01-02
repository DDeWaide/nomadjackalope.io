"""The sixteen surfaces (clay.MAT): a height picture that wraps round, turned into the way it leans (red, green) and how light it is (blue, 128 = as painted)."""
import pathlib, sys
import numpy as np, cv2
N = 512; OUT = pathlib.Path(__file__).resolve().parents[2] / 'cryptids' / 'data'; R = np.random.default_rng(7); X, Y = np.meshgrid(np.arange(N), np.arange(N)); FX, FY = np.meshgrid(np.fft.fftfreq(N) * N, np.fft.fftfreq(N) * N)
def noise(f0, ax=1., ay=1., p=1.6, seed=None):
    """noise that wraps: f0 = how many blobs across, ax ay = stretched"""
    r = np.random.default_rng(seed) if seed is not None else R; F = np.fft.fft2(r.standard_normal((N, N))); f = np.hypot(FX * ay, FY * ax) + 1e-6; g = np.real(np.fft.ifft2(F * np.exp(-(np.log(f / f0) ** 2) / (2 * .55 ** 2)))); return g / g.std()
def fbm(f0, o=5, g=.55, **k): a = sum(noise(f0 * 2 ** i, **k) * g ** i for i in range(o)); return a / a.std()
def cells(n, seed=1, jitter=.9):
    """distance to the nearest point and to the second nearest, wrapping round"""
    r = np.random.default_rng(seed); G = n; c = N / G; px = (np.arange(G)[None] + .5 + (r.random((G, G)) - .5) * jitter) * c; py = (np.arange(G)[:, None] + .5 + (r.random((G, G)) - .5) * jitter) * c; d1 = np.full((N, N), 1e9); d2 = np.full((N, N), 1e9); ID = np.zeros((N, N), int); gx = (X // c).astype(int); gy = (Y // c).astype(int)
    for dy in (-1, 0, 1):
        for dx in (-1, 0, 1):
            a = (gx + dx) % G; b = (gy + dy) % G; ex = X + .5 - px[b, a]; ey = Y + .5 - py[b, a]; ex -= N * np.round(ex / N); ey -= N * np.round(ey / N); d = np.hypot(ex, ey) / c; m = d < d1; d2 = np.where(m, d1, np.minimum(d2, d)); ID = np.where(m, b * G + a, ID); d1 = np.where(m, d, d1)
    return d1, d2, ID
S = lambda a, b, x: np.clip((x - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((x - a) / (b - a), 0, 1))
def tile(h, a, k):
    """height, lightness (1 = as painted), strength"""
    h = h.astype(float); gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * .5 * k; gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * .5 * k; l = np.sqrt(gx * gx + gy * gy + 1); return np.stack([127.5 - gx / l * 127.5, 127.5 - gy / l * 127.5, np.clip(a, 0, 2) * 127.5], 2)
def strands(n, long, seed): return noise(n, 1., long, seed=seed)
L = []
h = fbm(30, 3, seed=1); L.append(tile(h * .35, 1 + .035 * h + .03 * noise(5, seed=2), 1.0))                                                         # plain
h = strands(60, .10, 3) + .6 * strands(120, .12, 4) + .5 * strands(26, .22, 5); L.append(tile(h * .9, 1 + .20 * np.tanh(h * .8) + .06 * noise(4, seed=6), 1.5))   # fur
n = 12; c = N / n; r = (Y // (c / 2)).astype(int); ox = (X / c + (r % 2) * .5) % 1 - .5; oy = (Y / (c / 2)) % 1; h1 = np.zeros((N, N)); best = np.full((N, N), -1.)       # scales: every row lies over the next one
for k in range(3): yy = oy + 1 - k; xx = (X / c + ((r - 1 + k) % 2) * .5) % 1 - .5; d = np.hypot(xx * 1.9, (yy - .55) * .95); v = np.where(d < 1, 1 - d ** 2.5 * .7 + (2 - k) * .0 - yy * .32, -1); best = np.maximum(best, v)
h = best; L.append(tile(h * 9 + .25 * fbm(40, 3, seed=8), .62 + .50 * S(-.2, .85, h) + .05 * noise(7, seed=9), .55))
d1, d2, _ = cells(22, 3); d3, d4, _ = cells(9, 4); h = S(.0, .22, d2 - d1) * 1.6 + S(0, .10, d4 - d3) * 1.4 + .25 * fbm(12, 4, seed=10); L.append(tile(h * 2.2, .74 + .16 * S(0, .2, d2 - d1) + .12 * S(0, .1, d4 - d3) + .05 * noise(4, seed=11), .75))   # hide
t = 2 * np.pi * X / N * 64; u = 2 * np.pi * Y / N * 64; w = np.where((X * 64 // N + Y * 64 // N) % 2 == 0, np.abs(np.sin(t / 2)), np.abs(np.sin(u / 2))); f = fbm(5, 4, seed=12); L.append(tile(w * 1.6 + .5 * f, .86 + .16 * w + .05 * f + .05 * noise(60, .06, 1, seed=13) + .05 * noise(60, 1, .06, seed=14), .8))   # cloth
d1, d2, _ = cells(15, 5, .8); h = -np.exp(-(d1 / .42) ** 2) * 2.4 + .12 * noise(90, .05, 1., seed=15); p = S(.6, 1.8, fbm(5, 5, seed=16)); L.append(tile(h * 3.2, 1.0 + .07 * noise(6, seed=17) - .22 * p - .10 * S(.45, .75, d1), .7))   # metal, hammered
h = fbm(5, 7, .62, seed=18); d1, d2, _ = cells(7, 6); cr = 1 - S(0, .035, d2 - d1) * 1.; cr *= S(-.4, .8, noise(4, seed=19)); L.append(tile(h * 3.0 - cr * 5, .98 + .10 * h - .30 * cr, .8))   # stone
q = np.abs(X / N * 2 - 1); h = np.sin((Y / N * 46 - q * 16) * 2 * np.pi) * .5 + .3 * strands(40, .2, 20); ra = np.exp(-(q / .05) ** 2); L.append(tile(h * 1.4 + ra * 5, .92 + .10 * h + .14 * ra + .06 * noise(6, seed=21), .8))   # feather
g = noise(3, 1, .12, seed=22); rg = np.sin((X / N * 13 + g * .55) * 2 * np.pi); h = rg * .6 + .7 * noise(90, 1, .035, seed=23) + .3 * noise(40, 1, .06, seed=24); L.append(tile(h * 1.0, .94 + .10 * rg + .07 * noise(80, 1, .03, seed=25) + .05 * noise(4, seed=26), 1.0))   # wood, grain along y
def brick():
    nx, ny = 4, 12; bw, bh = N / nx, N / ny; row = (Y // bh).astype(int); xx = (X + (row % 2) * bw / 2) % N; col = (xx // bw).astype(int); ex = np.minimum(xx % bw, bw - xx % bw); ey = np.minimum(Y % bh, bh - Y % bh); e = np.minimum(ex, ey) + 1.1 * noise(50, seed=27); m = S(2.2, 5.5, e); tone = np.random.default_rng(3).random((ny, nx))[row, col % nx]; return tile(m * 7 + .5 * fbm(20, 4, seed=28) * m, np.where(m > .4, .74 + .42 * tone + .07 * fbm(20, 4, seed=29), 1.16 + .05 * fbm(30, 3, seed=30)), .8)
L.append(brick())
d1, d2, ID = cells(26, 7); st = S(.42, .25, d1) * (np.random.default_rng(5).random(26 * 26)[ID] > .72); h = fbm(9, 6, .7, seed=31); L.append(tile(h * 1.6 + st * 5, .92 + .16 * np.tanh(h) + .22 * st, .9))   # earth
h = fbm(14, 5, .65, seed=32); L.append(tile(h * 1.1, 1 + .05 * h + .06 * fbm(3, 3, seed=33), .8))   # plaster
g = noise(7, 1, .22, seed=34) + .5 * noise(16, 1, .25, seed=35); h = np.abs(g) ** .7 * 2 + .3 * fbm(26, 4, seed=36); L.append(tile(h * 5.0, .60 + .36 * S(0, 1.6, h) + .05 * noise(5, seed=37), .75))   # bark
p = S(1.15, 1.35, fbm(6, 6, .62, seed=38)); h = -p * 2.2 + .15 * noise(60, 1, .04, seed=39); L.append(tile(h * 2.2, 1.0 - .36 * p + .03 * noise(60, 1, .05, seed=40) + .05 * noise(3, seed=41), .8))   # paint, chipped
g = Y / N * 9 + .35 * noise(3, seed=42) + .10 * noise(8, seed=43); h = (1 - np.abs((g % 1) * 2 - 1)) ** 1.3 * 3 + .25 * noise(140, seed=44); L.append(tile(h * 3.6, .92 + .07 * (h - 1.4) / 1.4 + .05 * noise(140, seed=45), .7))   # sand
a = np.full((N, N), .55); hh = np.zeros((N, N)); r = np.random.default_rng(9)       # leaves
for i in range(520):
    x, y, an, l = r.random() * N, r.random() * N, r.random() * 6.28, 16 + 26 * r.random(); c_, s_ = np.cos(an), np.sin(an); x0, y0 = int(x - l), int(y - l); m = int(2 * l) + 2; gx, gy = np.meshgrid(np.arange(x0, x0 + m), np.arange(y0, y0 + m)); u = ((gx - x) * c_ + (gy - y) * s_) / l; v = (-(gx - x) * s_ + (gy - y) * c_) / l; w_ = .42 * (1 - u * u) ** 1 * (1 - .3 * u); k = np.abs(v) < w_; gi, gj = gy[k] % N, gx[k] % N; hh[gi, gj] = i * .012 + (.9 - np.abs(v[k]) * 1.6 + .4 * np.sin((np.abs(v[k]) + u[k]) * 30) * .15) * 1.8; a[gi, gj] = (.55 + .75 * r.random()) * (1 - .22 * np.exp(-(v[k] / .035) ** 2))
L.append(tile(hh * 1.8, a, .8))
assert len(L) == 16
A = np.vstack([np.hstack(L[i:i + 4]) for i in range(0, 16, 4)]).astype(np.uint8); cv2.imwrite(str(OUT / 'skins.jpg'), A[:, :, ::-1], [cv2.IMWRITE_JPEG_QUALITY, 90, cv2.IMWRITE_JPEG_SAMPLING_FACTOR, cv2.IMWRITE_JPEG_SAMPLING_FACTOR_444]); cv2.imwrite('/tmp/look/skins.jpg', cv2.resize(A[:, :, ::-1], (1200, 1200), interpolation=cv2.INTER_AREA)); print('skins.jpg', (OUT / 'skins.jpg').stat().st_size // 1024, 'KB')
