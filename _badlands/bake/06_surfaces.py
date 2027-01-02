"""The skin of the land, seen from a hare's height: ten surfaces that can be laid side by side without a seam, made from nothing but numbers.
python3 _badlands/bake/06_surfaces.py [PREVIEW.jpg]      Writes badlands/data/skin-0 to skin-4.webp (colours) and relief-0 to relief-4.webp (heights), two squares of 1024 to a file, one below the other:
  0 crust   the crumbly popcorn clay of every bare slope      4 thatch  last year's grass lying on the soil
  1 mud     dried plates with deep cracks between             5 wall    a steep face: thin beds, rain runnels, cracks (up is up)
  2 gravel  the lag of small stones the rain leaves behind    6 slab    sandstone of the caps
  3 silt    the pale floor of a dry wash                      7 duff    what lies under a juniper
  8 cobble  a bed of cobbles, as it comes out of a cut bank   9 bank    the clay of such a bank: level beds, hard and soft, crumbs, holes of old roots (up is up)
The colours of the stones, how many there are of each and how big they are were read off Damon's pictures of December 26, 2026. No picture is in here.
surfaces.json holds how wide a square is in metres and how deep its relief is."""
import json, pathlib, sys, time
import numpy as np, cv2
from PIL import Image
sys.path.insert(0, str(pathlib.Path(__file__).parent)); from stamp import capsules, stones, noise, cells
OUT = pathlib.Path(__file__).resolve().parents[2] / 'badlands' / 'data'; n = 1024; names = ['crust', 'mud', 'gravel', 'silt', 'thatch', 'wall', 'slab', 'duff', 'cobble', 'bank']
def halves():
    """the same squares at half the size, for a headset alone: a quarter to fetch, a quarter of the memory while they are unpacked. Alone: python3 _badlands/bake/06_surfaces.py --halves"""
    for f, q in (('skin', 90), ('relief', 94)): im = Image.fromarray(np.vstack([np.asarray(Image.open(OUT / f'{f}-{i}.webp').convert('RGB')) for i in range(5)])); im.reduce(2).save(OUT / f'{f}5.webp', quality=q, method=6); print(f + '5.webp', (OUT / f'{f}5.webp').stat().st_size // 1024, 'KB')
if '--halves' in sys.argv: halves(); sys.exit()
size = dict(crust=1.28, mud=2.0, gravel=1.6, silt=2.0, thatch=1.0, wall=3.2, slab=2.0, duff=1.0, cobble=2.0, bank=2.4); H, A = {}, {}
def smooth(x, a, b): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def blur(a, s): return cv2.GaussianBlur(np.pad(a, 64, 'wrap').astype(np.float32), (0, 0), s)[64:-64, 64:-64]
def full(c): return np.ones((n, n, 1)) * np.array(c, float) / 255
def warp(r, big, amp): return np.dstack([noise(n, big, r, 4), noise(n, big, r, 4)]) * amp
# stones as they lie out there: colour, and how many of a hundred. Black slate, brown and rusty ironstone, grey schist, quartz, chert, a little pink granite
LIE = [((38, 39, 41), 17), ((52, 49, 47), 13), ((70, 58, 48), 11), ((92, 74, 58), 8), ((114, 82, 58), 6), ((146, 106, 70), 5), ((184, 146, 98), 5), ((118, 112, 104), 9), ((146, 138, 126), 6), ((128, 130, 114), 3), ((226, 220, 206), 8), ((208, 196, 174), 5), ((158, 114, 96), 3)]
SLATE = [(36, 37, 39), (44, 43, 43), (54, 51, 48), (66, 57, 49), (40, 42, 46)]
SORTS = [c for c, k in LIE for _ in range(k)]
def crumbs(r, Z, a, count, lo, hi, tint, spread=.12, lump=.35, mask=None, sink=.35, fl=.3, dent=9, slim=.65):
    """dent: how wide the dents in a stone are, in pixels. slim: how narrow the narrowest are against their length"""
    N = noise(256, dent, r, 3).astype(np.float64); S = np.zeros((count, 14)); xy = r.random((count, 2)) * n
    if mask is not None: keep = r.random(count) < mask[xy[:, 1].astype(int), xy[:, 0].astype(int)]; xy = xy[keep]; S = S[keep]
    m = len(S); rad = lo * (hi / lo) ** (r.random(m) ** 1.7); S[:, :2] = xy; S[:, 3] = rad * r.uniform(.8, 1.25, m); S[:, 4] = rad * r.uniform(slim, 1.0, m); S[:, 5] = rad * r.uniform(.5, .85, m); S[:, 6] = r.random(m) * 6.283
    S[:, 2] = Z[xy[:, 1].astype(int), xy[:, 0].astype(int)] - S[:, 5] * sink; pal = np.array(tint, float) / 255; k = r.integers(0, len(pal), m); S[:, 7:10] = pal[k] * r.normal(1, spread, (m, 1)); S[:, 10] = np.arange(m) + 2; S[:, 11] = r.random(m) * fl; S[:, 12] = lump; S[:, 13] = r.random(m)
    ID = np.zeros((n, n), np.int64); stones(Z, a, ID, S[np.argsort(rad)], N, True); return ID
def even(a, s, most=1.):
    """takes the slow light and dark out of a square, or the eye finds the repeat from a hill away. s: what counts as slow, in pixels"""
    l = a.mean(2) if a.ndim == 3 else a; f = np.fft.fftfreq(n); g = np.exp(-2 * (np.pi * s) ** 2 * (f[:, None] ** 2 + np.fft.rfftfreq(n)[None] ** 2)); low = np.fft.irfft2(np.fft.rfft2(l) * g, s=(n, n)); return a * ((l.mean() / low) ** most)[..., None] if a.ndim == 3 else a - most * (low - low.mean())
def popcorn(r, big=1500, small=11000, tint=(203, 191, 168)):
    """height in pixels and colour: lumps the size of a thumb, cracked into crumbs"""
    w = warp(r, 60, 9) + warp(r, 14, 3.2); d, i, _ = cells(n, big, r, w); rnd = r.random(big)[i]; wide = .7 + 1.7 * smooth(noise(n, 170, r, 3), -.5, .6)
    d2, i2, _ = cells(n, small, r, warp(r, 20, 4)); r2 = r.random(small)[i2]; lump = noise(n, 26, r, 4)
    z = 5.2 * smooth(d, 0, 9) * (.55 + .6 * rnd) + 1.9 * smooth(d2, 0, 3.4) * (.4 + .9 * r2) + 2.0 * lump + .7 * noise(n, 6, r, 3); z -= 5.5 * (1 - smooth(d, wide * .25, wide)); z -= 1.4 * (1 - smooth(d2, .2, 1.3)) * (r2 > .4)
    c = full(tint) * (1 + .10 * (rnd - .5) + .07 * (r2 - .5) + .05 * lump + .035 * noise(n, 4, r, 2))[..., None]; c *= (1 - .22 * (1 - smooth(d, 0, wide * 1.4)))[..., None]; return z, c
t0 = time.time()
r = np.random.default_rng(1); z, c = popcorn(r); z = z.astype(np.float64); crumbs(r, z, c, 9000, 1.3, 6.5, [(206, 194, 172), (196, 182, 158), (212, 204, 186), (184, 172, 152)], mask=smooth(noise(n, 120, r, 3), -.6, .5)); H['crust'], A['crust'] = z, c
# ---- mud: plates a hand to a foot wide, their rims lifted a little, hair cracks on top, crumbs fallen into the gaps
r = np.random.default_rng(2); w = warp(r, 120, 16) + warp(r, 24, 3.4); d, i, dc = cells(n, 120, r, w); rnd = r.random(120)[i]; d2, i2, _ = cells(n, 900, r, warp(r, 50, 9)); big = 2.2 + 3.6 * smooth(noise(n, 200, r, 2), -.7, .7)
z = 15 * smooth(d, big * .4, big + 2.2) + 2.6 * np.exp(-((d - big - 4) / 9) ** 2) + 2.2 * (rnd - .5) + 1.3 * noise(n, 90, r, 3) + .35 * noise(n, 7, r, 3); hair = (1 - smooth(d2, .1, 1.0)) * (r.random(900)[i2] > .52); z -= 2.1 * hair * smooth(d, big, big + 6)
c = full((190, 176, 152)) * (1 + .11 * (rnd - .5) + .05 * noise(n, 70, r, 4) + .03 * noise(n, 5, r, 2))[..., None]; c *= (.42 + .58 * smooth(d, big * .3, big + 1.6))[..., None]; c *= (1 - .2 * hair)[..., None]; c = c * (1 + .07 * np.exp(-((d - big - 3) / 7) ** 2))[..., None]
z = z.astype(np.float64); crumbs(r, z, c, 5200, 1.2, 5.5, [(178, 164, 140), (160, 146, 124), (196, 184, 160)], mask=.10 + .9 * (1 - smooth(d, 0, big + 5))); H['mud'], A['mud'] = z, c
# ---- gravel: chalcedony, chert, ironstone and bone-pale chips on the crust
r = np.random.default_rng(3); z, c = popcorn(r, 1000, 8000, (200, 189, 168)); z = (z * .8).astype(np.float64); clump = noise(n, 230, r, 3)
pal = SORTS
def grained(r, c, ID, by=.16):
    """every stone gets a grain of its own: specks, and in some a vein or bands"""
    g = noise(n, 5, r, 3); v = noise(n, 60, r, 2); k = r.random(int(ID.max()) + 2)[ID]; on = ID > 1; c *= np.where(on, 1 + by * g + .10 * v, 1)[..., None]; yy, xx = np.mgrid[0:n, 0:n]; a = k * 40; t = np.sin((xx * np.cos(a) + yy * np.sin(a)) * (.05 + .05 * k) + 2.2 * v + 9 * k); vein = on & (k > .70) & (t > .975 + .02 * g); c[vein] = c[vein] * .45 + np.array([.80, .77, .70]) * .45; bands = on & (k < .10); c *= np.where(bands, 1 + .09 * np.sin((xx * np.cos(a) + yy * np.sin(a)) * .9 + 2 * v), 1)[..., None]
for cnt, lo, hi in ((9000, 1.4, 3.6), (4200, 3.0, 6.5), (1300, 6, 11), (240, 10, 21)): ID = crumbs(r, z, c, cnt, lo, hi, pal, .13, .22, smooth(clump, -.75, .35) * .95 + .05, .28, .7, 16, .55); grained(r, c, ID)
ID = crumbs(r, z, c, 900, 5, 17, SLATE, .12, .30, smooth(clump, -.6, .5) * .95 + .05, .30, 1.6, 22, .34); grained(r, c, ID, .10)
H['gravel'], A['gravel'] = z, c
# ---- silt: smooth, rippled here and there, freckled with crumbs, white where salt has dried
r = np.random.default_rng(4); yy, xx = np.mgrid[0:n, 0:n] / n * 2 * np.pi; wv = noise(n, 260, r, 3); wv2 = noise(n, 90, r, 3); ph = 19 * yy + 6 * xx + 5.2 * wv + 1.3 * wv2; rip = np.sin(ph) * .5 + .22 * np.sin(2 * ph + .7); rm = smooth(noise(n, 330, r, 2), -.25, .55)
z = 3.0 * rip * rm + 1.8 * noise(n, 120, r, 4) + .5 * noise(n, 8, r, 3); d, i, _ = cells(n, 420, r, warp(r, 60, 10)); cr = (1 - smooth(d, .2, 1.7)) * (1 - rm) * smooth(noise(n, 180, r, 2), -.2, .5); z -= 3 * cr
c = full((203, 189, 165)) * (1 + .05 * noise(n, 150, r, 4) + .028 * noise(n, 3.2, r, 2) - .06 * rip * rm)[..., None]; salt = smooth(noise(n, 140, r, 4), .25, .95); c = c * (1 - .5 * salt[..., None]) + full((236, 230, 218)) * .5 * salt[..., None]; c *= (1 - .32 * cr)[..., None]
z = z.astype(np.float64); crumbs(r, z, c, 1500, 1.1, 3.2, [(150, 132, 110), (120, 104, 90), (206, 198, 182), (90, 80, 72)], mask=smooth(noise(n, 160, r, 3), -.2, .8)); crumbs(r, z, c, 60, 3, 8, pal, .15, .2, None, .35, .6); H['silt'], A['silt'] = z, c
# ---- thatch: straw on straw, a little green coming through, soil in the gaps
def straw(r, Z, a, count, lo, hi, w0, w1, pal, zt, green=0., curve=.35, up=1.):
    S = []; P = np.array(pal, float) / 255; main = r.random() * 6.283
    for k in range(count):
        L = r.uniform(lo, hi); an = main + r.normal(0, 1.0) if r.random() < .55 else r.random() * 6.283; x, y = r.random(2) * n; z0 = r.random() ** 1.5 * zt; dz = r.normal(0, .035); c = P[r.integers(len(P))] * r.normal(1, .13); wd = r.uniform(w0, w1); m = 5; b = r.normal(0, curve); t0 = r.uniform(.72, .95)
        for q in range(m): x1 = x + np.cos(an) * L / m; y1 = y + np.sin(an) * L / m; z1 = z0 + dz * L / m; S.append((x, y, z0, x1, y1, z1, wd * (1 - q / m * .55), wd * (1 - (q + 1) / m * .55), *c, k + 1, t0 + .3 * q / m, t0 + .3 * (q + 1) / m)); x, y, z0 = x1, y1, z1; an += b / m
    S = np.array(S); ID = np.zeros((n, n), np.int64); capsules(Z, a, ID, S, True, .55); return ID
r = np.random.default_rng(5); z, c = popcorn(r, 1400, 9000, (118, 98, 76)); z = z.astype(np.float64)
dry = [(204, 186, 138), (190, 172, 126), (172, 158, 122), (150, 138, 110), (134, 114, 84), (210, 196, 158), (168, 146, 100)]
for cnt, zt in ((2600, 6), (2600, 11), (2200, 16)): straw(r, z, c, cnt, 40, 210, .8, 1.9, dry, zt)
straw(r, z, c, 700, 30, 120, .8, 1.7, [(116, 126, 72), (134, 138, 84), (98, 110, 66)], 18); H['thatch'], A['thatch'] = z, c
# ---- wall: thin beds that stick out and hold back, runnels the rain has cut down across them, popcorn over all. Rows run down the face
r = np.random.default_rng(6); z0, c0 = popcorn(r, 3600, 15000, (150, 150, 150)); row = np.arange(n); bed = np.zeros(n); y = 0
while y < n: t = int(r.choice([14, 22, 36, 60, 90], p=[.25, .27, .24, .16, .08])); bed[y:y + t] = r.uniform(-1, 1); y += t
wob = noise(n, 200, r, 4) * 7 + noise(n, 40, r, 3) * 2.2; yw = (np.arange(n)[:, None] + wob) % n; yi = yw.astype(int); bd = np.convolve(np.r_[bed[-8:], bed, bed[:8]], np.ones(5) / 5, 'same')[8:-8]; B = bd[yi]
def tall(sx, sy, o=4): s = noise(n, sx, r, o); k = int(sy / sx); f = np.fft.rfft2(r.standard_normal((n, n))); fy = np.fft.fftfreq(n)[:, None] * sy; fx = np.fft.rfftfreq(n)[None] * sx; q = sum(np.fft.irfft2(f * np.exp(-((np.hypot(fx, fy) / 2 ** a - .55) / .3) ** 2), s=(n, n)) / (1.7 ** a) * 2 ** 0 for a in range(o)); return q / q.std() * .5
run = 1 - np.abs(tall(74, 520)) * 1.5; run = np.clip(run, -1, 1); fine = 1 - np.abs(tall(26, 210)) * 1.4; fine = np.clip(fine, -1, 1)
gut = blur(smooth(run, .25, 1.), 6.5); vein = blur(smooth(fine, .45, 1.), 3.0); z = 3.4 * blur(B, 1.2) - 13 * gut - 3.4 * vein + 4.4 * noise(n, 110, r, 4) + 2.2 * noise(n, 26, r, 3) + .80 * z0; c = (c0 * .55 + c0.mean() * .45) * (1 + .10 * B + .04 * noise(n, 60, r, 3))[..., None]; c *= (1 - .10 * gut - .05 * vein)[..., None]; lam = np.sin(yw * .42 + 2 * noise(n, 90, r, 3)) * .5; c *= (1 + .045 * lam)[..., None]; z += .8 * lam; H['wall'], A['wall'] = z, c
# ---- slab: sandstone, bedded, pitted, split along its joints
r = np.random.default_rng(7); d, i, _ = cells(n, 34, r, warp(r, 170, 26) + warp(r, 30, 5)); rnd = r.random(34)[i]; tilt = (np.mgrid[0:n, 0:n][0] * .16 + noise(n, 240, r, 3) * 30); lam = np.sin(tilt * .55) * .5 + .3 * np.sin(tilt * 1.31 + 1); pits = smooth(noise(n, 13, r, 3), .55, 1.1)
z = 12 * smooth(d, 0, 7) + 5 * (rnd - .5) + 3.4 * noise(n, 150, r, 5) + 1.5 * lam + .8 * noise(n, 4, r, 2) - 4.2 * pits; c = full((196, 180, 150)) * (1 + .12 * (rnd - .5) + .10 * lam + .07 * noise(n, 90, r, 4) + .06 * noise(n, 2.6, r, 1))[..., None]; lich = smooth(noise(n, 60, r, 4), .75, 1.2); c = c * (1 - .55 * lich[..., None]) + full((150, 140, 108)) * .55 * lich[..., None]; c *= (.5 + .5 * smooth(d, .5, 5))[..., None] * (1 - .22 * pits[..., None]); z = z.astype(np.float64); crumbs(r, z, c, 1800, 1.2, 4, [(190, 174, 146), (170, 154, 128)]); H['slab'], A['slab'] = z, c
# ---- duff: brown needles, twigs, berries gone blue-grey
r = np.random.default_rng(8); z, c = popcorn(r, 1500, 10000, (96, 80, 64)); z = z.astype(np.float64)
for cnt, zt in ((5200, 6), (5200, 12)): straw(r, z, c, cnt, 9, 34, .9, 1.9, [(134, 98, 66), (112, 82, 58), (150, 116, 78), (92, 72, 54), (124, 112, 84)], zt, curve=.5)
straw(r, z, c, 260, 60, 260, 1.4, 4.2, [(140, 126, 110), (112, 98, 84), (158, 148, 134)], 14, curve=.6); crumbs(r, z, c, 260, 3.0, 4.6, [(92, 104, 126), (74, 82, 100), (110, 96, 84)], .12, .05, None, .3, 0); H['duff'], A['duff'] = z, c
# ---- cobble: a bed of river stones laid down by the old river, in a matrix of its own small gravel
r = np.random.default_rng(9); z, c = popcorn(r, 1500, 9000, (150, 131, 108)); z = (z * .9).astype(np.float64); z += 3 * noise(n, 150, r, 3)
big = SORTS + [(174, 136, 92), (190, 154, 108), (216, 202, 174), (146, 106, 70)] * 3
for cnt, lo, hi, dent, what in ((9000, 1.5, 4.2, 9, big), (5200, 3.4, 8, 14, big), (500, 8, 26, 40, SLATE), (1700, 7, 14, 26, big), (380, 13, 27, 48, big), (60, 26, 58, 90, big)): sl = what is SLATE; ID = crumbs(r, z, c, cnt, lo, hi, what, .10, .26 if sl else .20, None, .30, 1.6 if sl else .5, dent, .32 if sl else .52); grained(r, c, ID, .11)
H['cobble'], A['cobble'] = z, c
# ---- bank: clay that the creek laid down and cut again: level beds, some hard and smooth, some soft and crumbled, split into blocks by the drought, shallow ribs from the rain, pebbles in lines, holes where roots were. Rows run down the face.
# Until January 2, 2027 it was nothing but ribs, and a bank close by looked as if its picture had run down it
r = np.random.default_rng(10); z0, c0 = popcorn(r, 3400, 15000, (170, 150, 125)); z0 = blur(z0, 1.1); c0 = np.dstack([blur(c0[..., q], .9) for q in range(3)]); rib = np.clip(1 - np.abs(tall(34, 120)) * 1.6, -1, 1); deep = np.clip(1 - np.abs(tall(110, 420)) * 1.7, -1, 1); g1, g3 = blur(smooth(rib, .3, 1.), 3.4), blur(smooth(deep, .45, 1.), 5)
bed = np.zeros(n); y = 0
while y < n: t = int(r.choice([9, 16, 28, 52, 90], p=[.22, .26, .25, .17, .10])); bed[y:y + t] = r.uniform(-1, 1); y += t
yw = (np.arange(n)[:, None] + noise(n, 240, r, 4) * 9 + noise(n, 36, r, 3) * 2.4) % n; bd = np.convolve(np.r_[bed[-8:], bed, bed[:8]], np.ones(5) / 5, 'same')[8:-8]; B = bd[yw.astype(int)]; hard = smooth(B, -.5, .5)
d, i, _ = cells(n, 330, r, warp(r, 90, 13) + warp(r, 18, 3.6)); rnd = r.random(330)[i]; some = smooth(noise(n, 210, r, 3), -.45, .35) * (.35 + .65 * hard); crack = (1 - smooth(d, .5, 2.6)) * some
z = (1.5 - .95 * hard) * z0 + 4.6 * blur(B, 1.6) - 3.6 * g1 - 6 * g3 - 7.5 * crack + 3.0 * (rnd - .5) * some + 5 * noise(n, 130, r, 4) + 2.4 * noise(n, 24, r, 3); c = (c0 * (1 - .5 * hard)[..., None] + c0.mean((0, 1)) * (.5 * hard)[..., None]) * (1 + .05 * noise(n, 180, r, 3) + .055 * B + .05 * (rnd - .5) * some - .05 * g1 - .06 * g3)[..., None]; c *= (1 - .36 * crack)[..., None]
hole = smooth(noise(n, 16, r, 2), 1.02, 1.3); z -= 9 * hole; c *= (1 - .5 * hole)[..., None]; z = z.astype(np.float64)
ln = np.exp(-(((np.mgrid[0:n, 0:n][0] + 9 * noise(n, 220, r, 3) - np.array([190, 520, 800])[:, None, None]) / 13.) ** 2)).max(0) * smooth(noise(n, 260, r, 2), -.5, .4); crumbs(r, z, c, 5200, 1.6, 9., SORTS, .12, .2, .015 + .85 * ln, .1, .5, 12, .5); H['bank'], A['bank'] = z, c
meta, skin, rel = {}, [], []
for k, q in dict(crust=70, mud=150, gravel=90, silt=120, thatch=80, slab=170, duff=80, cobble=130, bank=130).items(): A[k] = even(A[k], q); H[k] = even(H[k], q, .8)
for k in names:
    z = H[k].astype(np.float32); z -= np.median(z); lo, hi = np.percentile(z, (.1, 99.9)); mm = 1000 * size[k] / n; c = A[k].astype(np.float32).clip(0, 1); occ = np.clip(1 - (np.clip(blur(z, 3) - z, 0, 9) * .055 + np.clip(blur(z, 10) - z, 0, 16) * .03), .35, 1); c = c * occ[..., None]
    meta[k] = dict(size=size[k], deep=round(float(hi - lo) * mm / 1000, 4), mean=[round(float(v), 4) for v in (c ** 2.2).mean((0, 1))]); skin.append((c * 255).round().clip(0, 255).astype(np.uint8)); rel.append((np.clip((z - lo) / (hi - lo), 0, 1) * 255).round().astype(np.uint8)); print(k, meta[k])
[Image.fromarray(np.vstack(skin[2 * i:2 * i + 2])).save(OUT / f'skin-{i}.webp', quality=88, method=5) for i in range(5)]; [Image.fromarray(np.vstack(rel[2 * i:2 * i + 2]), 'L').save(OUT / f'relief-{i}.webp', quality=93, method=5) for i in range(5)]; (OUT / 'surfaces.json').write_text(json.dumps(dict(order=names, **meta)))
print('skin', sum((OUT / f'skin-{i}.webp').stat().st_size for i in range(5)) // 1024, 'KB relief', sum((OUT / f'relief-{i}.webp').stat().st_size for i in range(5)) // 1024, 'KB, %.0f s' % (time.time() - t0))
if len(sys.argv) > 1:
    ps = []
    for k, c, z in zip(names, skin, rel):
        h = z.astype(np.float32) / 255 * meta[k]['deep'] / (size[k] / n); gy, gx = np.gradient(h); L = np.array([-.70, .45, -.55]); L /= np.linalg.norm(L); s = np.clip((-gx * L[0] + L[1] - gy * L[2]) / np.sqrt(1 + gx * gx + gy * gy), 0, 1); p = (c / 255.) ** 2.2 * (s[..., None] * np.array([2.3, 2.0, 1.6]) + np.array([.22, .27, .36])); ps.append((np.clip(p, 0, 1) ** (1 / 2.2) * 255).astype(np.uint8)[:640, :640])
    Image.fromarray(np.vstack([np.hstack(ps[:5]), np.hstack(ps[5:])])).resize((2000, 800), Image.LANCZOS).save(sys.argv[1], quality=90)
halves()
