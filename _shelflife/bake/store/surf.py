"""Store surfaces: 13 tileable layers by script (some fed by CC0 Poly Haven scans), written as raw RGB for ktx.mjs.
   python3 surf.py OUT SCANDIR [layer ...]      writes OUT/a_NN.png (colour, sRGB) and OUT/n_NN.png (normal x, normal y, roughness)
   layers: 0 vct 1 concrete 2 cmu 3 plank 4 ceramic 5 paint 6 perforated 7 galvanised 8 timber 9 cardboard 10 cloth 11 gravel 12 deck
   (13 trim: trim.py, 14 scans: scans.mjs + scans.py, 15 floor dirt: floor.py)"""
import sys, os, numpy as np
from PIL import Image
from scipy import ndimage as nd
N = 1024; OUT, SCAN = sys.argv[1], sys.argv[2]; os.makedirs(OUT, exist_ok=True); only = [int(a) for a in sys.argv[3:]]
R = np.random.default_rng(7)
fy = np.fft.fftfreq(N)[:, None] * N; fx = np.fft.fftfreq(N)[None, :] * N
def noise(lo, hi, beta=1.0, sx=1.0, sy=1.0, seed=None):
    """tileable noise, frequencies lo..hi cycles per tile; sx, sy stretch"""
    r = np.random.default_rng(seed) if seed is not None else R
    f = np.hypot(fx * sx, fy * sy); amp = np.where((f >= lo) & (f <= hi), 1 / np.maximum(f, .5) ** beta, 0)
    n = np.fft.ifft2(np.fft.fft2(r.standard_normal((N, N))) * amp).real; return n / (n.std() + 1e-9)
def ss(a, b, x): x = np.clip((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x)
def blur(a, s): return nd.gaussian_filter(a, s, mode='wrap')
def scan(n, i):
    im = Image.open(f'{SCAN}/{n}_{i}.webp').convert('RGB').resize((N, N), Image.LANCZOS); return np.asarray(im, np.float32) / 255
yy, xx = np.mgrid[0:N, 0:N].astype(np.float32)
def grid(nx, ny, off=0.0):
    """cells: distance in px to the nearest joint, cell ids. off: shift of every other row"""
    cy = yy / N * ny; iy = np.floor(cy).astype(int); cx = xx / N * nx + (iy % 2) * off; ix = np.floor(cx).astype(int) % nx
    dx = np.minimum(cx % 1, 1 - cx % 1) * N / nx; dy = np.minimum(cy % 1, 1 - cy % 1) * N / ny; return np.minimum(dx, dy), ix, iy, dx, dy
def save(i, col, h, rough, px_per_m, relief=1.0, extra=None):
    """h: height in millimetres"""
    k = px_per_m / 1000 * relief; gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) / 2 * k; gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) / 2 * k
    nx, ny = -gx, gy        # picture row 0 is the top (v = 1): y up
    if extra is not None: nx, ny = nx + extra[..., 0], ny + extra[..., 1]
    l = np.sqrt(nx * nx + ny * ny + 1); n = np.stack([nx / l * .5 + .5, ny / l * .5 + .5, np.clip(rough, .02, 1)], -1)
    Image.fromarray((np.clip(col, 0, 1) * 255 + .5).astype(np.uint8)).save(f'{OUT}/a_{i:02d}.png'); Image.fromarray((np.clip(n, 0, 1) * 255 + .5).astype(np.uint8)).save(f'{OUT}/n_{i:02d}.png'); print('layer', i, 'mean', np.round(col.reshape(-1, 3).mean(0), 3), 'rough', round(float(rough.mean()), 3), flush=True)
def C(*c): return np.array(c, np.float32)
def mix(a, b, t): return a * (1 - t[..., None]) + b * t[..., None]
def cell(ix, iy, lo, hi, seed): return np.random.default_rng(seed).uniform(lo, hi, (64, 64))[iy, ix]
def scratches(n, lo, hi, w, seed, curve=.0):
    from PIL import ImageDraw
    r = np.random.default_rng(seed); S = 2; im = Image.new('L', (N * S, N * S), 0); d = ImageDraw.Draw(im)
    for _ in range(n):
        x, y, a, L, v = r.uniform(0, N), r.uniform(0, N), r.uniform(0, 2 * np.pi), r.uniform(lo, hi), int(r.uniform(60, 255)); c = r.uniform(-curve, curve); p = []
        for t in np.linspace(0, 1, 9): p.append((x, y)); a += c / 8; x += np.cos(a) * L / 8; y += np.sin(a) * L / 8
        for ox in (-N, 0, N):
            for oy in (-N, 0, N): d.line([((px + ox) * S, (py + oy) * S) for px, py in p], fill=v, width=max(1, int(r.uniform(*w) * S)))
    return np.asarray(im.resize((N, N), Image.BOX), np.float32) / 255

def vct():
    d, ix, iy, _, _ = grid(8, 8); fleck = noise(60, 420, .1, .6, 1.0, 1); fleck2 = noise(90, 420, .0, 1, .5, 2); cloud = noise(1, 12, 1.2, seed=3)
    turn = cell(ix, iy, 0, 1, 4) > .5; f = np.where(turn, fleck, np.roll(fleck.T, 97, 0)); tone = cell(ix, iy, -1, 1, 5)
    base = C(.80, .785, .745) * (1 + .018 * tone + .012 * cloud)[..., None]; col = mix(base, C(.68, .665, .625), ss(1.0, 2.1, f) * .55); col = mix(col, C(.92, .915, .89), ss(1.2, 2.4, fleck2) * .5); col = mix(col, C(.50, .49, .47), ss(2.3, 3.2, noise(80, 300, 0, seed=6)) * .4)
    j = 1 - ss(.35, 1.35, d); col = mix(col, C(.40, .385, .36), j * .7); edge = 1 - ss(1, 7, d); col *= (1 - .05 * edge)[..., None]
    s = scratches(260, 10, 120, (.4, .9), 8, .5); sc = scratches(26, 20, 90, (1.6, 4), 9, 1.2); col = mix(col, C(.93, .925, .9), s * .16); col = mix(col, C(.24, .235, .23), sc * .22 * (noise(20, 200, .3, seed=10) > -.2))
    h = -.45 * j + .012 * noise(4, 60, 1, seed=11) + (cell(ix, iy, -1, 1, 12) * .02); rough = .23 + .03 * ss(-1, 2, noise(2, 40, .9, seed=13)) + .45 * j + .16 * s + .28 * sc
    tilt = np.stack([cell(ix, iy, -1, 1, 14), cell(ix, iy, -1, 1, 15)], -1) * .0035; save(0, col, h, rough, N / 2.4, extra=tilt)
def concrete():
    a = scan('floor.concrete', 0); g = a.mean(-1); g = (g - g.mean()) / g.std(); g2 = np.roll(np.rot90(g), 300, 0); cl = noise(1, 9, 1.4, seed=21); ag = noise(120, 460, 0, seed=22)
    col = C(.70, .685, .65) * (1 + .038 * g + .03 * g2 + .05 * cl)[..., None]; col = mix(col, C(.78, .765, .73), ss(1.7, 2.7, ag) * .35); col = mix(col, C(.36, .35, .33), ss(1.9, 2.9, noise(90, 330, 0, seed=23)) * .4)
    edge = np.minimum(np.minimum(xx, N - xx), np.minimum(yy, N - yy)); j = 1 - ss(.8, 1.9, edge); col = mix(col, C(.20, .195, .185), j * .85)
    cr = np.abs(noise(1, 60, 1.5, seed=24)); mask = ss(.4, 1.4, noise(1, 4, 1, seed=25)); crack = (1 - ss(.0, .02, cr)) * mask; col = mix(col, C(.27, .26, .245), crack * .55)
    s = scratches(200, 10, 200, (.4, .9), 26, .3); col = mix(col, C(.8, .79, .77), s * .1); rough = .28 + .025 * cl + .03 * g + .5 * j + .3 * crack + .12 * s; save(1, col, -1.6 * j - .3 * crack + .02 * noise(10, 200, .8, seed=27), np.clip(rough, .14, 1), N / 4)
def cmu():
    d, ix, iy, dx, dy = grid(4, 8, .5); pit = noise(60, 420, .35, seed=31); tone = cell(ix, iy, -1, 1, 32); j = 1 - ss(1.5, 6.5, d)
    h = -1.7 * j + .16 * pit - .5 * ss(1.4, 2.6, noise(110, 400, .1, seed=33)) * (1 - j) + .2 * tone; h = blur(h, .8)
    col = C(.90, .892, .865) * (1 + .012 * tone + .014 * noise(1, 8, 1.2, seed=34))[..., None]; col *= (1 - .10 * j - .05 * ss(1.4, 2.6, noise(110, 400, .1, seed=33)))[..., None]; run = noise(3, 90, .8, 1, 14, 35); col = mix(col, C(.70, .67, .60), ss(1.2, 3, run) * .14)
    save(2, col, h, .52 + .08 * j + .03 * pit, N / 1.6)
def plank():
    rows = 16; iy = np.floor(yy / N * rows).astype(int); off = np.random.default_rng(41).uniform(0, 1, rows)[iy]; cx = xx / N * 2 + off * 2; ix = np.floor(cx).astype(int) % 2; dy = np.minimum(yy % (N / rows), N / rows - yy % (N / rows)); dx = np.minimum(cx % 1, 1 - cx % 1) * N / 2; d = np.minimum(dx, dy)
    a = scan('floor.oak', 0); L = np.random.default_rng(42).integers(0, N, (rows, 2, 2)); sy = (yy + L[iy, ix, 0]).astype(int) % N; sx = (xx + L[iy, ix, 1]).astype(int) % N; col = a[sy, sx]; m = col.mean(-1, keepdims=True); col = m + (col - m) * .5; col = col * C(1.05, 1.0, .945); t = cell(ix, iy, -1, 1, 43); col = col * (1.12 + .11 * t)[..., None]
    g = blur(col.mean(-1), 1); j = 1 - ss(.5, 1.7, d); col = mix(col, C(.15, .11, .08), j * .75); s = scratches(120, 10, 90, (.4, .9), 44, .3); col = mix(col, C(.8, .74, .66), s * .14); save(3, col, -.5 * j + 1.2 * (g - blur(g, 6)), .33 + .02 * noise(2, 30, 1, seed=45) + .3 * j + .15 * s, N / 2.4)
def ceramic():
    d, ix, iy, _, _ = grid(12, 12); j = 1 - ss(1.4, 3.0, d); dome = np.sqrt(np.clip(ss(1.4, 7, d), 0, 1)); tone = cell(ix, iy, -1, 1, 51); col = C(.905, .905, .885) * (1 + .014 * tone)[..., None]; dirt = ss(-1, 2, noise(1, 14, 1, seed=52)); col = mix(col, mix(C(.66, .645, .60) + 0 * col, C(.42, .40, .36), dirt), j)
    save(4, col, 1.0 * dome + .03 * noise(6, 50, 1, seed=53), .16 + .6 * j + .03 * noise(2, 30, 1, seed=54), N / 1.2, extra=np.stack([cell(ix, iy, -1, 1, 55), cell(ix, iy, -1, 1, 56)], -1) * .012)
def paint():
    peel = noise(90, 330, .3, seed=61); cl = noise(1, 10, 1.3, seed=62); s = scratches(110, 8, 90, (.4, 1.0), 63, .3); sc = scratches(20, 10, 50, (1.2, 3), 64, .8); sm = blur(ss(.4, 2.6, noise(2, 26, 1, seed=65)) * .35, 3); col = C(.92, .92, .915) * (1 + .010 * cl)[..., None]
    col = mix(col, C(.70, .69, .665), sm * .13); col = mix(col, C(.42, .41, .40), sc * .22); col = mix(col, C(.62, .615, .6), s * .28); save(5, col, .012 * peel - .04 * s, .40 + .02 * cl + .07 * sm + .10 * s + .01 * peel, N / 1.5)
def perf():
    n = 48; p = N / n; cx = (xx + .5) % p - p / 2; cy = (yy + .5) % p - p / 2; r = np.hypot(cx, cy); hole = 1 - ss(p * .15, p * .15 + 1.5, r); rim = np.exp(-((r - p * .19) / 1.4) ** 2); cl = noise(1, 10, 1.2, seed=71); s = scratches(70, 8, 70, (.4, 1), 72, .3)
    col = C(.90, .895, .87) * (1 + .012 * cl)[..., None]; col = mix(col, C(.035, .034, .033), hole); col = mix(col, C(.62, .61, .58), s * .25 * (1 - hole)); col = mix(col, C(.66, .64, .60), ss(.9, 2.6, noise(2, 20, 1, seed=73)) * .16 * (1 - hole)); save(6, col, -.9 * hole - .1 * rim, .44 + .04 * cl + .4 * hole, N / 1.2)
def galv():
    """zinc spangle: cells of random tone"""
    r = np.random.default_rng(81); P = r.uniform(0, N, (900, 2)); Q = np.concatenate([P + [ox, oy] for ox in (-N, 0, N) for oy in (-N, 0, N)]); from scipy.spatial import cKDTree
    wob = np.stack([noise(8, 60, 1, seed=82), noise(8, 60, 1, seed=83)], -1) * 4; dd, ii = cKDTree(Q).query(np.stack([yy, xx], -1) + wob, k=1); tone = np.random.default_rng(84).uniform(-1, 1, 900)[ii % 900]; tone = blur(tone, .8); br = noise(30, 500, .3, 1, .06, 85); cl = noise(1, 8, 1.3, seed=86)
    col = C(.70, .71, .715) * (1 + .055 * tone + .02 * br + .04 * cl)[..., None]; s = scratches(80, 8, 120, (.4, 1), 87, .2); col = mix(col, C(.86, .86, .86), s * .3); save(7, col, .006 * br, .40 + .035 * tone + .02 * cl + .02 * br, N / 1.0)
def timber():
    rows = 8; iy = np.floor(yy / N * rows).astype(int); a = scan('timber.grey-oak', 0); b = scan('floor.oak', 0); L = np.random.default_rng(91).integers(0, N, (rows, 2)); sy = (yy + L[iy, 0]).astype(int) % N; sx = (xx + L[iy, 1]).astype(int) % N; g = b[sy, sx].mean(-1); g = (g - g.mean()) / g.std(); g2 = a[sy, sx].mean(-1); g2 = (g2 - g2.mean()) / (g2.std() + 1e-6); fib = noise(4, 400, .5, .05, 1, 92); t = np.random.default_rng(93).uniform(-1, 1, rows)[iy]
    col = C(.70, .575, .42) * (1 + .09 * g + .04 * g2 + .05 * fib + .08 * t)[..., None]; knot = ss(2.6, 3.4, noise(3, 14, .4, .45, 1, 94)); col = mix(col, C(.36, .245, .15), knot * .7); dirt = ss(.5, 2.4, noise(2, 30, .9, seed=95)); col = mix(col, C(.42, .37, .31), dirt * .35); dy = np.minimum(yy % (N / rows), N / rows - yy % (N / rows)); j = 1 - ss(.7, 2.4, dy); col = mix(col, C(.13, .1, .075), j * .8)
    save(8, col, -.8 * j + .12 * fib + .08 * g, .78 + .05 * fib, N / 1.0)
def card():
    fl = np.cos(yy / N * 2 * np.pi * 128); fib = noise(60, 500, .2, .35, 1, 101); cl = noise(1, 10, 1.2, seed=102); sp = ss(2.2, 3.2, noise(140, 480, 0, seed=103)); col = C(.665, .515, .36) * (1 + .018 * fl + .028 * fib + .035 * cl)[..., None]; col = mix(col, C(.40, .30, .21), sp * .4); s = scratches(60, 8, 60, (.5, 1.6), 104, .6); col = mix(col, C(.76, .64, .49), s * .3); save(9, col, .035 * fl + .02 * fib, .80 + .03 * fib, N / 1.0)
def cloth():
    c = 64; u = xx / N * c; v = yy / N * c; k = np.abs(np.sin(np.pi * (u + .5 * (np.floor(v * 1) % 2)))) * np.abs(np.sin(np.pi * v)); wob = noise(20, 300, .4, seed=111); cl = noise(2, 16, 1, seed=112); h = .5 * np.sqrt(k + .001) + .05 * wob; col = C(.86, .86, .855) * (.72 + .33 * np.sqrt(k + .001) + .03 * wob + .02 * cl)[..., None]; save(10, col, h, .92 + .03 * wob, N / .3)
def gravel():
    from scipy.spatial import cKDTree
    r = np.random.default_rng(121); H = np.full((N, N), -9, np.float32); T = np.zeros((N, N, 3), np.float32); pal = np.array([[.60, .57, .52], [.47, .45, .42], [.68, .62, .53], [.38, .37, .36], [.74, .72, .68], [.55, .47, .38]], np.float32)
    for lay in range(5200):
        big = 1 - lay / 5200 * .45; a = r.uniform(9, 21) * big; b = a * r.uniform(.6, .95); th = r.uniform(0, np.pi); x, y = r.uniform(0, N, 2); q = int(a * 1.25) + 2; ys = np.arange(int(y) - q, int(y) + q + 1); xs = np.arange(int(x) - q, int(x) + q + 1); X, Y = np.meshgrid(xs - x, ys - y); U = (X * np.cos(th) + Y * np.sin(th)) / a; V = (-X * np.sin(th) + Y * np.cos(th)) / b; ex = r.uniform(2, 3.2); d = (np.abs(U) ** ex + np.abs(V) ** ex); z = np.where(d < 1, (1 - d) ** .45 * b * .5 + lay / 5200 * 9 + r.uniform(-1, 1) + U * r.uniform(-1.6, 1.6) + V * r.uniform(-1.6, 1.6), -99); iy, ixx = np.ix_(ys % N, xs % N); m = z > H[iy, ixx]; c = pal[r.integers(0, 6)] * r.uniform(.82, 1.14); H[iy, ixx] = np.where(m, z, H[iy, ixx]); T[iy, ixx] = np.where(m[..., None], c, T[iy, ixx])
    H = np.maximum(H, -2); low = blur(H, 9); ao = ss(-7, 4, H - low); sp = noise(120, 480, .1, seed=122); col = T * (1 + .07 * sp + .05 * noise(20, 120, .6, seed=123))[..., None]; col = np.where((T.sum(-1) == 0)[..., None], C(.25, .22, .18), col) * (.35 + .65 * ao)[..., None]; save(11, col, blur(H, .7) * 1.0, .84 + .04 * sp, N / 1.2, relief=.9)
def deck():
    n = 8; p = (yy / N * n) % 1; h = 38 * (ss(.02, .16, p) - ss(.62, .76, p)); cl = noise(1, 10, 1.2, seed=131); sm = noise(4, 60, .8, 1, 6, 132); col = C(.86, .86, .845) * (1 + .015 * cl + .012 * sm)[..., None]; up = h / 38; col *= (1 - .20 * (1 - up) * 1 - .0)[..., None]; dust = ss(.8, 2.6, noise(2, 30, 1, seed=133)); col = mix(col, C(.60, .585, .55), dust * .12); rust = ss(2.5, 3.4, noise(5, 90, .5, seed=134)); col = mix(col, C(.52, .36, .22), rust * .25); save(12, col, blur(h, 1.0) * -1, .55 + .04 * cl, N / 1.2, relief=.85)
ALL = [vct, concrete, cmu, plank, ceramic, paint, perf, galv, timber, card, cloth, gravel, deck]
for i, f in enumerate(ALL):
    if not only or i in only: f()
