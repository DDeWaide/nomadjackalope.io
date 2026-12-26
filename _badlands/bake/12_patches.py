"""The patchwork of the land.   python3 _badlands/bake/12_patches.py [PREVIEW.jpg]       after 03 and 05
Real badlands grassland is no lawn: small gullies eat into the sod from below and leave tables of it standing, pans lie bare between, islands and
strips of grass hold out on the clay, and gravel lies where the rain has washed the clay away. Here water is let run over the measured ground, with
the small unevenness the map does not know, and where it gathers the sod is cut. The creeks, straight on the map, are given their bends: steep and
grassy outside, flat and bare inside. Writes into badlands/data:
  sod.webp    on a 2 m grid, how far it is to the edge of the sod: grey = 128 + 20 to the metre, more on the sod, 6 m at most
  sod4.webp   the same on a 4 m grid, for a headset's own chip
  stony.webp  on a 4 m grid, how stony the ground is
  bank.webp   on the 8 m grid, two sheets one below the other: how high the sod stands above the bare ground beside it (64 to the metre), and
              where a creek has cut its bank steep
and writes cover.png and marks.png anew from what 03 left in maps.npz: the creeks with their bends, and the grass up to them"""
import ctypes, json, pathlib, subprocess, sys, tempfile, time
import numpy as np, cv2
from PIL import Image
ROOT = pathlib.Path(__file__).resolve().parents[2]; DATA = ROOT / '_badlands' / 'data'; OUT = ROOT / 'badlands' / 'data'; t0 = time.time()
C = 2.0; F = 4; mp = np.load(DATA / 'maps.npz'); fi = np.load(DATA / 'fine.npz'); h8 = np.load(DATA / 'height.npy').astype(np.float32) - 700; nz8, nx8 = h8.shape; nx, nz = nx8 * F, nz8 * F; W = json.loads((OUT / 'world.json').read_text()); mk = np.asarray(Image.open(OUT / 'marks.png').convert('RGB'))        # only its first two sheets are used
def smooth(x, a, b): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def big(a, inter=cv2.INTER_CUBIC): return cv2.resize(a.astype(np.float32), (nx, nz), interpolation=inter)
def fbm(seed, wide, oct=3, fall=.55):
    """slow noise, features about `wide` metres across, mean 0, most of it within -1 to 1"""
    r = np.random.default_rng(seed); out = np.zeros((nz, nx), np.float32); w = 1.; s = 0.
    for o in range(oct):
        q = max(1, int(wide / C / 2 ** o / 3.2)); a = r.standard_normal((nz // q + 4, nx // q + 4)).astype(np.float32); a = cv2.GaussianBlur(a, (0, 0), 1.25); a = (a - a.mean()) / a.std(); b = cv2.resize(a, None, fx=q, fy=q, interpolation=cv2.INTER_CUBIC)[q:q + nz, q:q + nx] if q > 1 else a[:nz, :nx]; out += w * b; s += w * w; w *= fall
    return (out / np.sqrt(s) * .5).astype(np.float32)
def warped(a, seed, amp, wide):
    u, v = fbm(seed, wide, 2) * amp / C, fbm(seed + 1, wide, 2) * amp / C; yy, xx = np.mgrid[0:nz, 0:nx].astype(np.float32); return cv2.remap(a.astype(np.float32), (xx + u).astype(np.float32), (yy + v).astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
def far(m): return cv2.distanceTransform((~m).astype(np.uint8), cv2.DIST_L2, 5) * C         # metres to the nearest marked cell
# ---- the creeks get their bends, on the 8 m grid. The land is flat there, so a few metres to one side the ground is as high
C8 = C * F; X8, Z8 = np.meshgrid((np.arange(nx8) + .5) * C8 - nx8 * C8 / 2, (np.arange(nz8) + .5) * C8 - nz8 * C8 / 2)
def slow(seed, wide): r = np.random.default_rng(seed); a = cv2.GaussianBlur(r.standard_normal((nz8, nx8)).astype(np.float32), (0, 0), wide / C8 / 3.4); return (a - a.mean()) / a.std()
sl8 = cv2.GaussianBlur(mp['slope'].astype(np.float32), (0, 0), 1.5); free = smooth(sl8, 9, 3) * smooth(np.minimum(mp['d_trail'], 400), 18, 70)
for q in W['places']: free = free * smooth(np.hypot(X8 - q['x'], Z8 - q['z']), 40, 110)
dx, dz = slow(51, 78) * 10 * free, slow(52, 78) * 10 * free; yy, xx = np.mgrid[0:nz8, 0:nx8].astype(np.float32); move = lambda a: cv2.remap(a.astype(np.float32), (xx + dx / C8).astype(np.float32), (yy + dz / C8).astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
wash0, size0 = mp['wash'].astype(np.float32), mp['size'].astype(np.float32); wash8 = move(wash0); near = cv2.dilate(size0, np.ones((5, 5))); size8 = move(np.where(size0 > 0, size0, near)) * (wash8 > .004); wash8 = np.clip(wash8 + .20 * slow(53, 44) * free * smooth(wash8, .02, .3), 0, 1)
gz, gx = np.gradient(cv2.GaussianBlur(wash8, (0, 0), .8)); gl = np.hypot(gx, gz) + 1e-6; out = (dx * gx + dz * gz) / gl / 10; cut8 = smooth(out + .16 * slow(54, 60), .02, .55) * (wash8 > .02); cut8 = np.clip(cv2.GaussianBlur(cut8.astype(np.float32), (0, 0), .7), 0, 1)
hid = smooth(wash0, .15, .5) * smooth(size0, .10, .34); w0 = np.where(hid < .7, 1., 0.).astype(np.float32); full = mp['grass'] / np.maximum(1 - hid, .3); full = np.where(hid < .7, full, cv2.GaussianBlur((full * w0).astype(np.float32), (0, 0), 3) / np.maximum(cv2.GaussianBlur(w0, (0, 0), 3), 1e-3))
lo, hi = .08 + .30 * cut8, .36 + .13 * cut8; tt = np.clip((wash8 - lo) / (hi - lo), 0, 1); grass8 = np.clip(full, 0, 1) * (1 - tt * tt * (3 - 2 * tt) * smooth(size8, .10, .34))
dem = big(h8) + fi['d'].astype(np.float32); g0 = big(grass8, cv2.INTER_LINEAR); wash = big(wash8, cv2.INTER_LINEAR); jun = big(mp['juniper'], cv2.INTER_LINEAR); size = big(size8, cv2.INTER_LINEAR); sd = big(mp['sd'], cv2.INTER_LINEAR); dt = big(np.minimum(mp['d_trail'], 400), cv2.INTER_LINEAR)
soft = cv2.GaussianBlur(dem, (0, 0), 3); gy, gx = np.gradient(soft, C); sl = np.hypot(gx, gy); steep = sl > .40; dst = far(steep); dws = far((wash > .4) & (size > .12))
xx = ((np.arange(nx) + .5) * C - nx * C / 2).astype(np.float32); zz = ((np.arange(nz) + .5) * C - nz * C / 2).astype(np.float32); XX, ZZ = np.meshgrid(xx, zz)
st, hr = W['stage'], W['hare']; calm = np.minimum(smooth(np.hypot(XX - st[0], ZZ - st[1]), 45, 90), smooth(np.hypot(XX - hr[0], ZZ - hr[1]), hr[2] + 8, hr[2] + 40))               # the meadow where the lights come stays whole, and so does the turf round the great hare
print('read %.0f s' % (time.time() - t0), flush=True)

# ---- how broken the grass is here: most near walls and washes, least out on the open prairie, and that by a slow chance
K = np.clip(.47 + .42 * fbm(3, 620, 3) + .34 * np.exp(-dst / 70) + .22 * np.exp(-dws / 45), 0, 1); go = W['start']; K = np.maximum(K, .80 * np.exp(-((XX - go[0]) ** 2 + (ZZ - go[1]) ** 2) / 260 ** 2)) * (.25 + .75 * calm)        # and round the spot where everyone sets out
so = pathlib.Path(tempfile.mkdtemp()) / 'f.so'; subprocess.run(['gcc', '-O3', '-march=native', '-ffast-math', '-shared', '-fPIC', '-o', str(so), str(pathlib.Path(__file__).with_name('12_flow.c'))], check=True)
L = ctypes.CDLL(str(so)); P = lambda a: a.ctypes.data_as(ctypes.POINTER(ctypes.c_float)); rough = (soft + .9 * fbm(5, 80, 2) + .42 * fbm(6, 30, 2) + .16 * fbm(7, 10, 2)).astype(np.float32); area = np.ones_like(rough); L.flow(P(rough), nx, nz, 20261226, P(area)); la = np.log10(area * C * C); print('water %.0f s' % (time.time() - t0), flush=True)

# ---- where the sod is cut: small gullies that widen downhill, and pans
c = la - (3.55 + 1.75 * (1 - K)); s = np.full(dem.shape, 99., np.float32)
for lv, half in ((0, .7), (.25, 1.3), (.5, 2.1), (.8, 3.1), (1.2, 4.6), (1.7, 6.6), (2.3, 9.)): s = np.minimum(s, far(c > lv) - half)
gate = fbm(9, 70, 2); s += 7 * smooth(gate + .55 * (1 - K), .30, .62) + 1.6 * fbm(10, 12, 2)            # some of them stay green
pan = warped(.62 * fbm(12, 46, 2) + .42 * fbm(13, 17, 2) + .22 * fbm(14, 7, 1), 15, 11, 40); bare_pan = pan > .70 - .62 * K
base = g0 + .30 * fbm(17, 52, 3) * smooth(np.abs(g0 - .5), .55, .1) + .10 * fbm(18, 11, 1) > .455
sod = base & (s > 0) & ~bare_pan
# ---- where it holds out on the clay: islands, and strips along the small runnels, which stay damp longest
isl = warped(.6 * fbm(21, 20, 2) + .5 * fbm(22, 8, 1), 23, 6, 24); low = (sl < .30) & (wash < .45); sod |= ~base & low & (isl > .66 + .5 * smooth(sl, .1, .3))
run = np.full(dem.shape, 99., np.float32)
for lv, half in ((3.15, .5), (3.6, 1.1), (4.1, 1.8)): run = np.minimum(run, far((la > lv) & (la < 4.7)) - half)
sod |= ~base & (sl < .36) & (wash < .4) & (run + 3.2 * smooth(fbm(25, 38, 2), .0, .35) + .8 * fbm(26, 8, 1) < 0)
sod |= (g0 > .3) & (calm < .5); sod &= ~((wash > .47) & (size > .12)); sod &= sl < .85
n, lab, stt, _ = cv2.connectedComponentsWithStats(sod.astype(np.uint8), connectivity=4); sod &= stt[lab, cv2.CC_STAT_AREA] >= 4; n, lab, stt, _ = cv2.connectedComponentsWithStats((~sod).astype(np.uint8), connectivity=4); sod |= stt[lab, cv2.CC_STAT_AREA] < 3
S = far(~sod) - far(sod); S = np.where(S > 0, S - C / 2, S + C / 2); S = cv2.GaussianBlur(S.astype(np.float32), (0, 0), .85); print('sod %.0f s' % (time.time() - t0), flush=True)

# ---- how high it stands: a hand in the open prairie, up to a man's height beside washes and walls
H = .10 + .95 * smooth(K, .42, .95) + .40 * smooth(c, .2, 1.6) * smooth(K, .4, .7) + .35 * np.exp(-dws / 26) + .20 * np.exp(-dst / 45); H *= np.clip(1 + .75 * fbm(31, 95, 3), .35, 1.9); H = np.where(base, H, np.minimum(H, .75)); H *= (.2 + .8 * smooth(dt, 3, 26)) * (.35 + .65 * calm)
H8 = np.clip(cv2.GaussianBlur(H, (0, 0), 6).reshape(nz8, F, nx8, F).mean((1, 3)), .06, 2.4)
# ---- stones: washed together below the banks and along the runnels, strewn over the flats in fields, and coming through the grass on rises
q = lambda a: a.reshape(nz // 2, 2, nx // 2, 2).mean((1, 3)); foot = np.exp(-np.clip(-S, 0, 99) / 5.) * (S < 0); field = warped(.6 * fbm(41, 85, 3) + .45 * fbm(42, 24, 2), 43, 16, 60); lap = cv2.GaussianBlur(dem, (0, 0), 6) - cv2.GaussianBlur(dem, (0, 0), 18); rise = smooth(lap, .05, .6)
bare = smooth(field, -.05, .55) * smooth(sl, .55, .28) * .9 + .30 * foot * smooth(H, .2, .7) + .30 * smooth(la, 3.3, 4.6) * smooth(field, -.4, .2); green = smooth(warped(.6 * fbm(45, 34, 2) + .5 * fbm(46, 12, 1), 47, 9, 30) + .30 * rise, .46, .74)
stony = q(np.where(sod, green, np.clip(bare, 0, 1)) * (1 - .75 * smooth(wash, .5, .9) * (1 - smooth(field, .1, .5))) * (1 - .85 * smooth(jun, .4, .8)) * (.15 + .85 * calm)); stony = cv2.GaussianBlur(stony.astype(np.float32), (0, 0), .6)

enc = lambda a: np.clip(np.round(128 + 20 * a), 2, 254).astype(np.uint8); by = lambda a: np.clip(np.round(a * 255), 0, 255).astype(np.uint8)
Image.fromarray(enc(S), 'L').save(OUT / 'sod.webp', quality=78, method=5); Image.fromarray(enc(q(S)), 'L').save(OUT / 'sod4.webp', quality=84, method=5); Image.fromarray(by(stony), 'L').save(OUT / 'stony.webp', quality=72, method=5); Image.fromarray(np.vstack([np.clip(np.round(H8 * 64), 0, 255).astype(np.uint8), by(cut8)]), 'L').save(OUT / 'bank.webp', quality=86, method=5)
Image.fromarray(np.dstack([by(grass8), by(wash8), by(mp['juniper'])])).save(OUT / 'cover.png'); mk = mk.copy(); mk[..., 2] = by(size8); Image.fromarray(mk).save(OUT / 'marks.png')
np.savez_compressed(DATA / 'patches.npz', sod=np.packbits(sod), H=H8.astype(np.float16), K=q(K).astype(np.float16))
for f in ('sod.webp', 'sod4.webp', 'stony.webp', 'bank.webp', 'cover.png', 'marks.png'): print(f, (OUT / f).stat().st_size // 1024, 'KB')
was = g0 > .455; print('sod %.0f%% of the ground (before %.0f%%); of what was grass %.0f%% is cut, of what was bare %.0f%% has grass; edges %.0f km; %.0f s' % (sod.mean() * 100, was.mean() * 100, (was & ~sod).sum() / was.sum() * 100, (sod & ~was).sum() / (~was).sum() * 100, (cv2.morphologyEx(sod.astype(np.uint8), cv2.MORPH_GRADIENT, np.ones((3, 3), np.uint8)) > 0).sum() * C / 2 / 1000, time.time() - t0))
if len(sys.argv) > 1:
    nn = 1 / np.sqrt(1 + 4 * gx * gx + 4 * gy * gy); lit = np.clip((-2 * gx * -.55 + .55 - 2 * gy * -.62) * nn, .12, 1)[..., None]; b = np.clip(cv2.resize(stony, (nx, nz)), 0, 1)[..., None]
    col = np.where(sod[..., None], np.array([134, 138, 92.]), np.array([216, 205, 184.])); col = col * (1 - .62 * b) + np.array([78, 68, 60.]) * .62 * b; col = col * (1 - .8 * smooth(wash, .5, .8)[..., None]) + np.array([232, 224, 208.]) * .8 * smooth(wash, .5, .8)[..., None]; j = smooth(jun, .2, .7)[..., None]; col = col * (1 - j) + np.array([44, 62, 40.]) * j
    edge = (np.abs(S) < 1.6)[..., None] * np.clip(big(H8) / 1.2, 0, 1)[..., None]; col = col * (1 - .6 * edge) + np.array([92, 72, 54.]) * .6 * edge; col = (col * (.35 + .8 * lit)).clip(0, 255).astype(np.uint8)
    def cut(x, z, w, hh): i, j = int((x + nx * C / 2) / C), int((z + nz * C / 2) / C); return Image.fromarray(col[j - hh // 2:j + hh // 2, i - w // 2:i + w // 2])
    Image.fromarray(np.vstack([np.hstack([np.asarray(cut(-2450, -700, 700, 500)), np.asarray(cut(628, 2628, 700, 500))]), np.hstack([np.asarray(cut(-3600, 1000, 700, 500)), np.asarray(cut(2600, -900, 700, 500))])])).save(sys.argv[1], quality=90)
