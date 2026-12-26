"""The surfaces of a street, sixteen of them, 1024 pixels each, all wrapping round.   python3 paint.py OUTDIR
a.jpg: color (sRGB)   m.jpg: how much of the house's own paint goes on (white = all of it)   n.jpg: which way the surface leans (red, green) and how rough it is (blue), half the size
Everything is worked out here from noise and rules; there is no photo in it."""
import sys, pathlib, numpy as np, cv2
N = 1024; OUT = pathlib.Path(sys.argv[1]); OUT.mkdir(parents=True, exist_ok=True); X, Y = np.meshgrid(np.arange(N) + .5, np.arange(N) + .5); FX, FY = np.meshgrid(np.fft.fftfreq(N) * N, np.fft.fftfreq(N) * N); RG = np.random.default_rng
def noise(f0, seed, ax=1., ay=1., w=.55): F = np.fft.fft2(RG(seed).standard_normal((N, N)).astype(np.float32)); f = np.hypot(FX * ay, FY * ax) + 1e-6; g = np.real(np.fft.ifft2(F * np.exp(-(np.log(f / f0) ** 2) / (2 * w ** 2)))); return g / g.std()
def fbm(f0, seed, o=6, g=.55, **k): a = sum(noise(f0 * 2 ** i, seed * 31 + i, **k) * g ** i for i in range(o) if f0 * 2 ** i < N / 2); return a / a.std()
S = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
C = lambda *c: np.array(c, float) / 255
mix = lambda a, b, t: a * (1 - t)[..., None] + b * t[..., None]
def cells(nx, ny, seed, jit=.9):
    r = RG(seed); cx, cy = N / nx, N / ny; px = (np.arange(nx)[None] + .5 + (r.random((ny, nx)) - .5) * jit) * cx; py = (np.arange(ny)[:, None] + .5 + (r.random((ny, nx)) - .5) * jit) * cy; d1 = np.full((N, N), 1e9); d2 = d1.copy(); I = np.zeros((N, N), int); gx, gy = (X // cx).astype(int), (Y // cy).astype(int); u = min(cx, cy)
    for dy in range(-2, 3):
        for dx in range(-2, 3): a, b = (gx + dx) % nx, (gy + dy) % ny; ex, ey = X - px[b, a], Y - py[b, a]; ex -= N * np.round(ex / N); ey -= N * np.round(ey / N); d = np.hypot(ex, ey) / u; m = d < d1; d2 = np.where(m, d1, np.minimum(d2, d)); I = np.where(m, b * nx + a, I); d1 = np.minimum(d1, d)
    return d1, d2, I
A, M, B = [], [], []
def put(col, mask, h, k, rough, name):
    """color 0..1, paint 0..1, height in pixels, how strongly it leans, roughness"""
    h = np.broadcast_to(h, (N, N)); h2 = cv2.resize(np.tile(h.astype(np.float32), (3, 3)), (N * 3 // 2, N * 3 // 2), interpolation=cv2.INTER_AREA)[N // 2:N, N // 2:N]; gx = (np.roll(h2, -1, 1) - np.roll(h2, 1, 1)) * .25 * k; gy = (np.roll(h2, -1, 0) - np.roll(h2, 1, 0)) * .25 * k; l = np.sqrt(gx * gx + gy * gy + 1)
    r = cv2.resize(np.broadcast_to(np.asarray(rough, np.float32), (N, N)).astype(np.float32), (N // 2, N // 2), interpolation=cv2.INTER_AREA); B.append(np.stack([127.5 - gx / l * 127.5, 127.5 - gy / l * 127.5, np.clip(r, 0, 1) * 255], -1)); A.append(np.clip(col, 0, 1) * 255); M.append(np.clip(np.broadcast_to(mask, (N, N)), 0, 1) * 255)
W = np.ones((N, N, 3))
# 0 lap siding: twenty boards of ten centimeters, each leaning out over the next, with butt joints, faint grain and rain marks
n = 20; c = N / n; t = (Y % c) / c; row = (Y // c).astype(int); r = RG(1); lean = r.normal(0, 1, n)[row]; g = noise(150, 2, .035, 1) * .5 + noise(60, 3, .05, 1) * .5; jx = r.random(n)[row] * N; dj = np.abs((X - jx + N / 2) % N - N / 2); joint = np.exp(-(dj / 1.3) ** 2) * (r.random(n)[row] > .35)
low = S(.90, .985, t); lip = np.exp(-((t - .035) / .03) ** 2); dirt = np.clip(fbm(5, 4, 5, ax=2.6), -1, 2.5); a = .93 + .015 * lean + .012 * g - .55 * np.exp(-((t - .985) / .02) ** 2) - .30 * np.exp(-((t - .02) / .045) ** 2) + .035 * S(.6, .9, t) - .35 * joint - .022 * dirt; put(W * a[..., None], 1, t * 5.2 - low * 5.2 * 0 + .10 * g - joint * 1.5, 1.35, .52 + .05 * g, 'siding')
# 1 board and batten
n = 6; c = N / n; t = np.abs((X % c) / c - .5) * 2; bt = S(.80, .84, t); e = np.exp(-((t - .80) / .022) ** 2); g = noise(120, 6, 1, .035) * .6 + noise(40, 7, 1, .05) * .4; a = .92 + .02 * g + .03 * bt - .34 * e - .02 * np.clip(fbm(4, 8, ax=2.4), -1, 2.5); put(W * a[..., None], 1, bt * 7 + .16 * g, 1.2, .55, 'batten')
# 2 cedar shakes: courses of thirteen centimeters, every shake its own width and lean
n = 18; c = N / n; row = (Y // c).astype(int); t = (Y % c) / c; r = RG(9); a = np.zeros((N, N)); h = np.zeros((N, N))
for j in range(n):
    w = r.uniform(34, 96, 40); w = np.cumsum(w); w = w[w < N - 30]; w = np.concatenate([[0], w, [N]]); m = row == j; k = np.searchsorted(w, X[m][:] % N, side='right') - 1; e = np.minimum(X[m] - w[k], w[np.minimum(k + 1, len(w) - 1)] - X[m]); sh = r.normal(0, 1, len(w))[k]; dr = r.uniform(0, .12, len(w))[k]; tt = t[m]; a[m] = .90 + .045 * sh - .5 * np.exp(-(e / 1.6) ** 2) - .5 * np.exp(-((tt - .985 + dr) / .025) ** 2) - .25 * np.exp(-((tt - .02) / .05) ** 2); h[m] = tt * 6 + sh * .8 - 3 * np.exp(-(e / 2.) ** 2)
g = noise(130, 10, .04, 1) * .6 + noise(50, 11, .06, 1) * .5; put(W * (a + .045 * g)[..., None], .92, h + .35 * g, 1.25, .72, 'shakes')
# 3 brick: eight by twenty-five in running bond, each fired a little differently, mortar with sand in it
nx, ny = 8, 25; bw, bh = N / nx, N / ny; row = (Y // bh).astype(int); xx = (X + (row % 2) * bw / 2) % N; col = (xx // bw).astype(int); wob = noise(26, 12) * .8 + noise(90, 13) * .5; ex = np.minimum(xx % bw, bw - xx % bw) + wob; ey = np.minimum(Y % bh, bh - Y % bh) + wob * .7; e = np.minimum(ex, ey); b = S(2.4, 4.6, e); r = RG(14); I = (row * nx + col) % (nx * ny); hue = r.random(nx * ny)[I]; dk = r.random(nx * ny)[I]; f = fbm(40, 15, 5)
bc = mix(C(150, 74, 54) * W, C(172, 98, 70), hue); bc = mix(bc, C(98, 52, 44), S(.80, .97, dk)); bc = mix(bc, C(186, 122, 92), S(.0, .12, .12 - dk) * .8); bc *= (1 + .07 * f - .10 * np.clip(noise(9, 16), 0, 2) * .5)[..., None]; mo = C(176, 168, 156) * (1 + .06 * noise(200, 17) + .05 * noise(8, 18))[..., None]; put(mix(mo * .86, bc, b) * (1 - .30 * np.exp(-((e - 2.) / 1.6) ** 2))[..., None], b * .35, b * 4.4 + .35 * f + S(3, 9, e) * .8, 1.2, .78 + .06 * f, 'brick')
# 4 field stone
d1, d2, I = cells(9, 13, 19, .75); e = (d2 - d1) + .05 * noise(30, 20) + .02 * noise(90, 21); b = S(.06, .17, e); r = RG(22); hue, l = r.random(9 * 13)[I], r.normal(0, 1, 9 * 13)[I]; f = fbm(16, 23, 6, .62); sc = mix(C(150, 140, 126) * W, C(126, 122, 120), hue); sc = mix(sc, C(168, 142, 110), S(.72, .9, hue)); sc *= (1 + .10 * l + .10 * f)[..., None]; put(mix(C(120, 114, 106) * W, sc, b), 0, b * 7 + S(.1, .6, e) * 6 + f * 1.1, 1.1, .82, 'stone')
# 5 plain paint: trim, doors, gutters
f = fbm(6, 24, 6); put(W * (.955 + .012 * f + .008 * noise(160, 25))[..., None], 1, .18 * noise(120, 26) + .3 * noise(22, 27), 1., .42 + .04 * f, 'paint')
# 6 asphalt shingles: sixteen courses of fourteen centimeters, tabs of uneven width, some of them doubled, every grain of the grit
n = 16; c = N / n; row = (Y // c).astype(int); t = (Y % c) / c; r = RG(28); a = np.zeros((N, N)); h = np.zeros((N, N))
for j in range(n):
    m = row == j; w = np.concatenate([[0], np.cumsum(r.uniform(38, 120, 40))]); w = w[w < N - 34]; w = np.concatenate([w, [N]]); xs = (X[m] + r.random() * N) % N; k = np.searchsorted(w, xs, side='right') - 1; e = np.minimum(xs - w[k], w[k + 1] - xs); q = r.random(len(w)); hi = (q > .45)[k]; sh = r.normal(0, 1, len(w))[k]; tt = t[m]; a[m] = .74 + .085 * sh + .05 * hi - (.30 * np.exp(-(e / 1.5) ** 2)) * hi - .42 * np.exp(-((tt - .975) / .035) ** 2) - .16 * S(.25, .0, tt); h[m] = hi * 3.2 * S(0, 2, e) + tt * 3.
gr = noise(330, 29, w=.3); gr2 = noise(180, 30, w=.4); st = np.clip(fbm(4, 31, 4, ax=2.2), -1.5, 2.5); put(np.clip(W * (a + .075 * gr + .05 * gr2 - .035 * st)[..., None], 0, 1) * (1 + .04 * noise(200, 32)[..., None] * C(255, 210, 170)), 1, h + .55 * gr, 1.0, .93, 'shingles')
# 7 road: two meters of old asphalt. Stones of five to fifteen millimeters worn flat, dark tar between them, no clouds in it (those come from the street itself)
d1, d2, I = cells(150, 150, 36, .95); e = d2 - d1; r = RG(37); l = r.normal(0, 1, 150 * 150)[I]; hu = r.random(150 * 150)[I]; bare = r.random(150 * 150)[I]; b = S(.03, .30, e) * S(.12, .42, bare + .10 * noise(60, 38)); g = noise(330, 33, w=.35); sc = mix(C(150, 147, 142) * W, C(164, 150, 134), S(.55, .9, hu)); sc = mix(sc, C(112, 108, 106), S(.0, .3, .3 - hu)); sc *= (1 + .16 * l + .04 * g)[..., None]; tar = C(84, 83, 82) * (1 + .10 * g + .06 * noise(120, 34))[..., None]; put(mix(tar, sc, b * .8), 0, (1 - np.clip(d1, 0, 1) ** 2) * 2.4 * b + .35 * g, .55, .86, 'road')
# 8 concrete: brushed while it was wet, sand showing, a few pits; the large stains come from the street itself
f = fbm(14, 40, 6, .55); g = noise(300, 41, w=.35); br = noise(200, 42, 1, .02) + .6 * noise(90, 142, 1, .02); po = S(2.3, 2.9, noise(120, 43)); put(W * (.70 + .012 * f + .024 * g + .020 * br - .20 * po)[..., None] * C(252, 248, 240), 0, .5 * br + .25 * g - po * 2, .8, .88, 'concrete')
def strokes(n, l0, l1, wd, cols, base, seed, curl=.5, lay=None):
    """grass and litter: thousands of single strokes, the last ones on top; height grows with the order"""
    r = RG(seed); im = np.tile((np.asarray(base) * 255).astype(np.float32), (N, N, 1)).copy(); h = np.zeros((N, N), np.float32); cols = np.asarray(cols, float) * 255; P = r.random((n, 2)) * N; an = r.random(n) * 2 * np.pi if lay is None else lay + r.normal(0, .55, n); L = r.uniform(l0, l1, n); K = r.normal(0, curl, n); ci = r.integers(0, len(cols), n); br = r.normal(1, .13, n)
    for i in range(n):
        q = i / n; pts = np.array([[P[i, 0] + np.cos(an[i] + K[i] * s) * L[i] * s, P[i, 1] + np.sin(an[i] + K[i] * s) * L[i] * s] for s in (0, .33, .66, 1)]); c_ = cols[ci[i]] * br[i] * (.42 + .66 * q); w_ = 1 if wd <= 1 else int(r.integers(1, wd + 1))
        for ox in ((0,) if L[i] < pts[:, 0].min() < N - L[i] or (pts[:, 0].min() > 0 and pts[:, 0].max() < N) else (-N, 0, N)):
            for oy in ((0,) if pts[:, 1].min() > 0 and pts[:, 1].max() < N else (-N, 0, N)): z = np.round((pts + (ox, oy)) * 8).astype(np.int32); cv2.polylines(im, [z], False, c_.tolist(), w_, cv2.LINE_AA, 3); cv2.polylines(h, [z], False, float(q * 6), w_, cv2.LINE_AA, 3)
    return im / 255, h
# 9 mown lawn   10 meadow and weeds   11 leaves and mulch under trees
im, h = strokes(95000, 9, 24, 1, [C(86, 118, 42), C(102, 134, 52), C(118, 146, 60), C(74, 104, 40), C(138, 152, 74), C(150, 146, 86)], C(40, 48, 22), 44); f = fbm(3, 45, 5); put(im * (1 + .07 * f)[..., None] * mix(W, C(270, 250, 200), S(.4, 2.2, noise(7, 46)) * .35), 0, h, .55, .95, 'lawn')
im, h = strokes(52000, 22, 62, 2, [C(104, 120, 50), C(128, 134, 66), C(152, 142, 84), C(90, 108, 46), C(170, 154, 100), C(120, 104, 62)], C(48, 48, 26), 47, .8); put(im * (1 + .10 * fbm(3, 48, 5))[..., None], 0, h * 1.4, .6, .96, 'meadow')
im, h = strokes(30000, 5, 17, 7, [C(112, 82, 50), C(136, 98, 56), C(88, 66, 44), C(150, 116, 70), C(74, 58, 42), C(98, 100, 52)], C(46, 36, 26), 49, 1.2); put(im * (1 + .08 * fbm(4, 50, 5))[..., None], 0, h, .7, .97, 'litter')
# 12 gravel: two meters of crushed limestone and river stones, big ones lying in small ones, no two alike
def stones(nx, seed, flat): d1, d2, I = cells(nx, nx, seed, 1.); r = RG(seed + 1); m = nx * nx; e = d2 - d1; keep = r.random(m)[I]; l = r.normal(0, 1, m)[I]; hu = r.random(m)[I]; tx, ty = r.normal(0, flat, m)[I], r.normal(0, flat, m)[I]; dome = np.sqrt(np.clip(1 - np.clip(d1 * 1.15, 0, 1) ** 2.6, 0, 1)); col = mix(C(158, 153, 144) * W, C(172, 157, 134), S(.35, .75, hu)); col = mix(col, C(118, 112, 106), S(.80, .97, hu)); return e, keep, dome, tx * X / 40 % 1 * 0 + tx * (X % (N / nx)) / (N / nx) + ty * (Y % (N / nx)) / (N / nx), col * (1 + .17 * l + .05 * noise(220, seed + 2))[..., None]
e1, k1, h1, s1, c1 = stones(130, 51, .5); e2, k2, h2, s2, c2 = stones(58, 151, .8); small = S(.02, .25, e1); big = S(.05, .20, e2 + .05 * noise(70, 153)) * (k2 > .52); base = mix(C(96, 88, 76) * (1 + .12 * noise(180, 154))[..., None], c1, small * .92); h = h1 * small * 2.2 + .4 * s1; put(mix(base, c2, big), 0, h * (1 - big) + big * (3.2 + h2 * 4.5 + s2), .75, .92, 'gravel')
# 13 ridged bark (maple, oak)   14 flaky bark (spruce, pine)
g = noise(13, 54, 1, .16) + .55 * noise(28, 55, 1, .20) + .25 * noise(60, 56, 1, .3); h = np.abs(g) ** .75; f = fbm(20, 57, 5); a = .30 + .27 * S(.1, 1.5, h) + .04 * f; put(W * a[..., None] * C(248, 226, 200) * (1 + .03 * noise(5, 58))[..., None] + S(1.1, 2, noise(6, 59))[..., None] * C(-10, 14, -8), 0, h * 9 + f, 1.0, .95, 'bark')
d1, d2, I = cells(16, 26, 60, .9); e = d2 - d1 + .06 * noise(40, 61); b = S(.04, .20, e); l = RG(62).normal(0, 1, 16 * 26)[I]; f = fbm(24, 63, 5); put(mix(C(62, 46, 38) * W, C(128, 104, 88) * (1 + .12 * l + .08 * f)[..., None], b), 0, b * 5 + l * 1.4 + f * .8, 1.0, .95, 'flakes')
# 15 weathered boards
n = 7; c = N / n; t = (X % c) / c; row = (X // c).astype(int); r = RG(64); e = np.minimum(t, 1 - t) * c; g = noise(9, 65, 1, .05) + .8 * noise(60, 66, 1, .03); rg = np.sin((X / N * 60 + .8 * noise(4, 67, 1, .1) + r.random(n)[row] * 9) * 2 * np.pi); a = .56 + .05 * r.normal(0, 1, n)[row] + .045 * g + .03 * rg - .42 * np.exp(-(e / 2.2) ** 2); put(W * a[..., None] * C(250, 232, 208), .55, S(0, 4, e) * 4 + .3 * g + .3 * rg, 1.0, .85, 'boards')
assert len(A) == 16
grid = lambda L: np.vstack([np.hstack(L[i:i + 4]) for i in range(0, 16, 4)]).astype(np.uint8); cv2.imwrite(str(OUT / 'a.jpg'), grid(A)[..., ::-1], [1, 88]); cv2.imwrite(str(OUT / 'm.jpg'), cv2.resize(grid(M), (1024, 1024), interpolation=cv2.INTER_AREA), [1, 85]); cv2.imwrite(str(OUT / 'n.jpg'), grid(B)[..., ::-1], [1, 90, cv2.IMWRITE_JPEG_SAMPLING_FACTOR, cv2.IMWRITE_JPEG_SAMPLING_FACTOR_444]); cv2.imwrite('/tmp/a.jpg', cv2.resize(grid(A)[..., ::-1], (2048, 2048), interpolation=cv2.INTER_AREA), [1, 90])
