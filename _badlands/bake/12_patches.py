"""The patchwork of the land.   python3 _badlands/bake/12_patches.py [PREVIEW.jpg]       after 03 and 05
Real badlands grassland is no lawn: gullies eat into the sod from below and leave tables of it standing, pans lie bare between, islands and strips of grass hold out on the clay. Where that is
so the aerial pictures say, to the metre, and how high the sod stands above the clay beside it the laser scan says. (Until December 27, 2026 both were made up by a rule.) Gravel lies where
the rain has washed the clay away; that is still a rule. Writes into badlands/data:
  sod.webp    on a 2 m grid, how far it is to the edge of the sod: grey = 128 + 20 to the metre, more on the sod, 6 m at most
  sod4.webp   the same on a 4 m grid, for a headset's own chip
  stony.webp  on a 4 m grid, how stony the ground is
  bank.webp   on the 8 m grid, two sheets one below the other: how high the sod stands above the bare ground beside it (64 to the metre), and
              where a creek has cut its bank steep
  fine-0 to fine-7.webp, fine4.webp   anew: the page draws a sharp step at the edge of the sod and at the bank of a creek, so the soft one that the scan has there is taken out of the land
and writes cover.png and marks.png anew: the grass up to the creeks"""
import ctypes, json, pathlib, subprocess, sys, tempfile, time
import numpy as np, cv2
from PIL import Image
ROOT = pathlib.Path(__file__).resolve().parents[2]; DATA = ROOT / '_badlands' / 'data'; OUT = ROOT / 'badlands' / 'data'; t0 = time.time()
C = 2.0; F = 4; mp = np.load(DATA / 'maps.npz'); wt = np.load(DATA / 'water.npz'); h8 = np.load(DATA / 'height.npy').astype(np.float32) - 700; nz8, nx8 = h8.shape; nx, nz = nx8 * F, nz8 * F; W = json.loads((OUT / 'world.json').read_text()); mk = np.asarray(Image.open(OUT / 'marks.png').convert('RGB'))        # only its first two sheets are used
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
veg = wt['veg'].astype(np.float32) / 255; la = wt['la'].astype(np.float32); dem = np.load(DATA / 'land.npy').astype(np.float32) - 700; jun = big(mp['juniper'], cv2.INTER_LINEAR); wash8, size8, grass8 = mp['wash'].astype(np.float32), mp['size'].astype(np.float32), mp['grass'].astype(np.float32); wash = big(wash8, cv2.INTER_LINEAR); size = big(size8, cv2.INTER_LINEAR); dt = big(np.minimum(mp['d_trail'], 400), cv2.INTER_LINEAR)
soft = cv2.GaussianBlur(dem, (0, 0), 3); gy, gx = np.gradient(soft, C); sl = np.hypot(gx, gy); q = cv2.GaussianBlur(dem, (0, 0), 1.); g1 = np.gradient(q, C); near = np.hypot(g1[0], g1[1]); dst = far(sl > .40); dws = far((wash > .4) & (size > .12))
xx = ((np.arange(nx) + .5) * C - nx * C / 2).astype(np.float32); zz = ((np.arange(nz) + .5) * C - nz * C / 2).astype(np.float32); XX, ZZ = np.meshgrid(xx, zz)
st = W['stage']; calm = smooth(np.hypot(XX - st[0], ZZ - st[1]), 40, 80); print('read %.0f s' % (time.time() - t0), flush=True)

# ---- the sod, from the pictures. The shadow of a wall hides what is under it: there the ground beside it speaks
sod = cv2.GaussianBlur(veg, (0, 0), .6) > .48; sod &= ~((wash > .47) & (size > .05)); sod &= near < 1.0
n, lab, stt, _ = cv2.connectedComponentsWithStats(sod.astype(np.uint8), connectivity=4); sod &= stt[lab, cv2.CC_STAT_AREA] >= 4; n, lab, stt, _ = cv2.connectedComponentsWithStats((~sod).astype(np.uint8), connectivity=4); sod |= stt[lab, cv2.CC_STAT_AREA] < 3
S = far(~sod) - far(sod); S = np.where(S > 0, S - C / 2, S + C / 2); S = cv2.GaussianBlur(S.astype(np.float32), (0, 0), .8); edge = cv2.morphologyEx(sod.astype(np.uint8), cv2.MORPH_GRADIENT, np.ones((3, 3), np.uint8)).astype(np.float32); K = np.clip(3.4 * cv2.GaussianBlur(edge, (0, 0), 14) + .22 * np.exp(-dst / 50) + .15 * np.exp(-dws / 40), 0, 1) * (.25 + .75 * calm); print('sod %.0f s' % (time.time() - t0), flush=True)

# ---- how high it stands: the scan's own step, the grass within a few metres of its edge against the clay within a few metres of it
def side(m): w = m.astype(np.float32); return cv2.GaussianBlur(dem * w, (0, 0), 1.6), cv2.GaussianBlur(w, (0, 0), 1.6)
hi, wi = side((S > .8) & (S < 6)); lo, wo = side((S < -.8) & (S > -6)); both = np.minimum(wi, wo); step = (hi / np.maximum(wi, 1e-4) - lo / np.maximum(wo, 1e-4)); w = smooth(both, .06, .22) * smooth(near, 1.0, .6); q = lambda a: a.reshape(nz8, F, nx8, F).mean((1, 3))
num, den = cv2.GaussianBlur(q(step * w), (0, 0), 1.2), cv2.GaussianBlur(q(w.astype(np.float32)), (0, 0), 1.2); H8 = np.clip(.80 * num / np.maximum(den, 1e-3), .07, 2.4) * smooth(den, .002, .03) + .07 * (1 - smooth(den, .002, .03)); H8 *= (.25 + .75 * smooth(cv2.resize(dt, (nx8, nz8), interpolation=cv2.INTER_AREA), 2, 14)) * (.4 + .6 * cv2.resize(calm, (nx8, nz8), interpolation=cv2.INTER_AREA)); H8 = np.clip(H8, .06, 2.4).astype(np.float32); H = big(H8, cv2.INTER_LINEAR); print('it stands %.2f m high at its edges on average, a tenth of them over %.2f' % (H[edge > 0].mean(), np.percentile(H[edge > 0], 90)))
# a creek's bank is steep where the scan has it steep
bank = smooth(wash, .15, .35) * smooth(wash, .85, .6); cut8 = np.clip(cv2.GaussianBlur((q(cv2.dilate(near, np.ones((3, 3))) * bank) / np.maximum(q(bank), .02)).astype(np.float32), (0, 0), .7), 0, 9); cut8 = smooth(cut8, .28, .75) * (wash8 > .02)
# what the page adds at both edges is taken out of the land, all of the sod's step and two thirds of the bed's depth
tb = np.clip((.46 + .10 - wash) / .20, 0, 1); bed = 1 - tb * tb * (3 - 2 * tb); land = dem - H * smooth(S, -2.6, 2.6) + .66 * (.35 + 2 * size) * bed
def up(a):              # the same cubic sums as fineUp() on the page
    def ax(a):
        n = a.shape[-1]; out = np.empty(a.shape[:-1] + (n * F,), np.float32); i = np.arange(n); g = lambda k: a[..., np.clip(i + k, 0, n - 1)]
        for s in range(F):
            u = (s + .5) / F - .5; o = 0
            if u < 0: u += 1; o = -1
            w = (((-.5 * u + 1) * u - .5) * u, (1.5 * u - 2.5) * u * u + 1, ((-1.5 * u + 2) * u + .5) * u, (.5 * u - .5) * u * u); out[..., s::F] = sum(np.float32(w[k]) * g(o + k - 1) for k in range(4))
        return out
    return ax(ax(a).swapaxes(-1, -2)).swapaxes(-1, -2)
base = up(np.round(h8 / .05).astype(np.float32) * np.float32(.05)); d = np.clip(land - base, -80, 80); d[np.abs(d) < .012] = 0; code = lambda d: np.clip(np.round(128 + 14 * np.sign(d) * np.sqrt(np.abs(d))), 0, 255).astype(np.uint8); e2 = code(d); np.save(DATA / 'worn.npy', e2); m2 = 0          # 12_water.py goes on from here
for i in range(8): p = OUT / f'fine-{i}.webp'; Image.fromarray(e2[i * nz // 8:(i + 1) * nz // 8], 'L').convert('RGB').save(p, lossless=True, quality=100, method=6); m2 += p.stat().st_size
Image.fromarray(code(d.reshape(nz // 2, 2, nx // 2, 2).mean((1, 3))), 'L').convert('RGB').save(OUT / 'fine4.webp', lossless=True, quality=100, method=5); print('fine land %d KB, for a telephone %d KB, %.0f s' % (m2 // 1024, (OUT / 'fine4.webp').stat().st_size // 1024, time.time() - t0), flush=True)
# ---- stones: washed together below the banks and along the runnels, strewn over the flats in fields, and coming through the grass on rises
q = lambda a: a.reshape(nz // 2, 2, nx // 2, 2).mean((1, 3)); foot = np.exp(-np.clip(-S, 0, 99) / 5.) * (S < 0); field = warped(.6 * fbm(41, 85, 3) + .45 * fbm(42, 24, 2), 43, 16, 60); lap = cv2.GaussianBlur(dem, (0, 0), 6) - cv2.GaussianBlur(dem, (0, 0), 18); rise = smooth(lap, .05, .6)
bare = smooth(field, -.05, .55) * smooth(sl, .55, .28) * .9 + .30 * foot * smooth(H, .2, .7) + .30 * smooth(la, 3.3, 4.6) * smooth(field, -.4, .2); green = smooth(warped(.6 * fbm(45, 34, 2) + .5 * fbm(46, 12, 1), 47, 9, 30) + .30 * rise, .46, .74)
stony = q(np.where(sod, green, np.clip(bare, 0, 1)) * (1 - .75 * smooth(wash, .5, .9) * (1 - smooth(field, .1, .5))) * (1 - .85 * smooth(jun, .4, .8)) * (.15 + .85 * calm)); stony = cv2.GaussianBlur(stony.astype(np.float32), (0, 0), .6)

enc = lambda a: np.clip(np.round(128 + 20 * a), 2, 254).astype(np.uint8); by = lambda a: np.clip(np.round(a * 255), 0, 255).astype(np.uint8)
Image.fromarray(enc(S), 'L').save(OUT / 'sod.webp', quality=78, method=5); Image.fromarray(enc(q(S)), 'L').save(OUT / 'sod4.webp', quality=84, method=5); Image.fromarray(by(stony), 'L').save(OUT / 'stony.webp', quality=72, method=5); Image.fromarray(np.vstack([np.clip(np.round(H8 * 64), 0, 255).astype(np.uint8), by(cut8)]), 'L').save(OUT / 'bank.webp', quality=86, method=5)
Image.fromarray(np.dstack([by(grass8), by(wash8), by(mp['juniper'])])).save(OUT / 'cover.png'); mk = mk.copy(); mk[..., 2] = by(size8); Image.fromarray(mk).save(OUT / 'marks.png')
np.savez_compressed(DATA / 'patches.npz', sod=np.packbits(sod), H=H8.astype(np.float16), K=q(K).astype(np.float16))
for f in ('sod.webp', 'sod4.webp', 'stony.webp', 'bank.webp', 'cover.png', 'marks.png'): print(f, (OUT / f).stat().st_size // 1024, 'KB')
print('sod %.0f%% of the ground; edges %.0f km; %.0f s' % (sod.mean() * 100, (edge > 0).sum() * C / 2 / 1000, time.time() - t0))
if len(sys.argv) > 1:
    nn = 1 / np.sqrt(1 + 4 * gx * gx + 4 * gy * gy); lit = np.clip((-2 * gx * -.55 + .55 - 2 * gy * -.62) * nn, .12, 1)[..., None]; b = np.clip(cv2.resize(stony, (nx, nz)), 0, 1)[..., None]
    col = np.where(sod[..., None], np.array([134, 138, 92.]), np.array([216, 205, 184.])); col = col * (1 - .62 * b) + np.array([78, 68, 60.]) * .62 * b; col = col * (1 - .8 * smooth(wash, .5, .8)[..., None]) + np.array([232, 224, 208.]) * .8 * smooth(wash, .5, .8)[..., None]; j = smooth(jun, .2, .7)[..., None]; col = col * (1 - j) + np.array([44, 62, 40.]) * j
    edge = (np.abs(S) < 1.6)[..., None] * np.clip(big(H8) / 1.2, 0, 1)[..., None]; col = col * (1 - .6 * edge) + np.array([92, 72, 54.]) * .6 * edge; col = (col * (.35 + .8 * lit)).clip(0, 255).astype(np.uint8)
    def cut(x, z, w, hh): i, j = int((x + nx * C / 2) / C), int((z + nz * C / 2) / C); return Image.fromarray(col[j - hh // 2:j + hh // 2, i - w // 2:i + w // 2])
    Image.fromarray(np.vstack([np.hstack([np.asarray(cut(-2450, -700, 700, 500)), np.asarray(cut(628, 2628, 700, 500))]), np.hstack([np.asarray(cut(-3600, 1000, 700, 500)), np.asarray(cut(2600, -900, 700, 500))])])).save(sys.argv[1], quality=90)
