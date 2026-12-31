"""Water that lies level.   python3 _badlands/bake/12_water.py [PREVIEW.jpg]       after 03 and 12_patches
Until December 27, 2026 the creeks' water was a colour on the ground: half of it lay on slopes of more than four degrees, a tenth on more than eighteen, and it climbed over every bump ("the water looks like it isn't
flat in a lot of places", Damon in his headset). Now every creek has a level. It follows the bed down, never up again, half a metre in a hundred at most places, and whatever land lies lower than it, is under water.
So the shore is where the land comes out of it.
From December 31, 2026 there are two levels: the old one, which filled a bed from bank to bank, is how high a creek stands when it runs after a storm, and the one of an ordinary day lies at the bottom of the bed ("What if
you had less water in there? Sage creek is usually lower than that", Damon): a thread of water a stride or two wide and ankle-deep in the larger creeks, a pool here and there, and the small ones dry but for some
puddles, their sand still damp. Writes into badlands/data:
  water.png    on the 8 m grid: red and green one 16-bit number, how high the water stands beside a creek, 5 mm steps above the base, 0 where there is none; blue how much it rises when the creek runs, 4 mm steps (up to the level of old, and half a metre over it in the larger ones)
  fine-0 to fine-7.webp, fine4.webp   the land once more: the beds of the larger creeks are kept open, and where the water would run out over low ground beside them, that ground is raised a hand's breadth above it
12_patches.py leaves the land it made in _badlands/data/worn.npy, and this always begins with that, so it can be run again and again. That holds for the 4 m land of a telephone too: it is the 2 m land, four spots to one,
written whole each time. Until December 31, 2026 only the spots a run had moved were written into the file as it lay there, so whatever an earlier run with other numbers had dug stayed dug: three runs that day left
2,460 spots off by up to ten metres, pits and flooded trenches beside the larger pools, on telephones only (test/water.py, 4)"""
import json, pathlib, sys, time
import numpy as np, cv2, numba as nb
from PIL import Image
ROOT = pathlib.Path(__file__).resolve().parents[2]; DATA = ROOT / '_badlands' / 'data'; OUT = ROOT / 'badlands' / 'data'; t0 = time.time(); C, F, STEP, RISE = 2.0, 4, .005, .004
def smooth(x, a, b): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
rgb = lambda f: np.asarray(Image.open(OUT / f).convert('RGB')); h = rgb('height.png').astype(np.int32); H8 = ((h[..., 0] * 256 + h[..., 1]) * np.float32(.05)).astype(np.float32); nz8, nx8 = H8.shape; nx, nz = nx8 * F, nz8 * F; n = nx * nz
def up(a):              # the same cubic sums as fineUp() on the page
    def ax(a):
        n = a.shape[-1]; out = np.empty(a.shape[:-1] + (n * F,), np.float32); i = np.arange(n); g = lambda k: a[..., np.clip(i + k, 0, n - 1)]
        for s in range(F):
            u = (s + .5) / F - .5; o = 0
            if u < 0: u += 1; o = -1
            w = (((-.5 * u + 1) * u - .5) * u, (1.5 * u - 2.5) * u * u + 1, ((-1.5 * u + 2) * u + .5) * u, (.5 * u - .5) * u * u); out[..., s::F] = sum(np.float32(w[k]) * g(o + k - 1) for k in range(4))
        return out
    return ax(ax(a).swapaxes(-1, -2)).swapaxes(-1, -2)
code = lambda d: np.clip(np.round(128 + 14 * np.sign(d) * np.sqrt(np.abs(d))), 0, 255).astype(np.uint8)
def said(v): q = (v.astype(np.float32) - 128) / 14; return np.sign(q) * q * q
e0 = np.load(DATA / 'worn.npy'); base = up(H8); worn = base + said(e0)
# ---- the ground as the page makes it of all its sheets, but for the smallest things
big = lambda a: cv2.resize(a.astype(np.float32), (nx, nz), interpolation=cv2.INTER_LINEAR); bk = np.asarray(Image.open(OUT / 'bank.webp').convert('L')); wash = big(rgb('cover.png')[..., 1]) / 255; size = big(rgb('marks.png')[..., 2]) / 255; cut = big(bk[nz8:]) / 255; Hs = big(bk[:nz8]) / 255 * 3.984; S = (np.asarray(Image.open(OUT / 'sod.webp').convert('L')).astype(np.float32) - 128) / 20
hw = .16 + (.045 - .16) * cut; tb = np.clip((.46 + hw - wash) / (2 * hw), 0, 1); t = np.clip(S / (.25 + .9 * Hs) + .5, 0, 1); add = -(.35 + 2 * size) * (1 - tb * tb * (3 - 2 * tb)) + Hs * t * t * (3 - 2 * t); G = worn + add; print('land read %.0f s' % (time.time() - t0), flush=True)

# ---- the net of creeks: each spot of a bed knows the next one down
wt = np.load(DATA / 'water.npz'); la = wt['la'].astype(np.float32); way = wt['way'].astype(np.int64).ravel(); k = np.arange(n); to = np.where(way < 9, k + (way // 3 - 1) * nx + way % 3 - 1, -1); ch = (la >= 5.6).ravel(); bed = cv2.erode(G, np.ones((3, 3))).ravel()
@nb.njit(cache=True)
def follow(ch, to):
    """all spots of the beds from the springs to the mouths, and to each the number of the next one down"""
    idx = np.flatnonzero(ch); deg = np.zeros(len(ch), np.int32); num = np.full(len(ch), -1, np.int64); o = np.empty(len(idx), np.int64); m = 0
    for k in idx:
        if to[k] >= 0 and ch[to[k]]: deg[to[k]] += 1
    for k in idx:
        if deg[k] == 0: o[m] = k; num[k] = m; m += 1
    q = 0
    while q < m:
        d = to[o[q]]; q += 1
        if d >= 0 and ch[d]:
            deg[d] -= 1
            if deg[d] == 0: o[m] = d; num[d] = m; m += 1
    return o[:m], np.array([num[to[k]] if to[k] >= 0 else -1 for k in o[:m]])
@nb.njit(cache=True)
def fall(a, b, dn):
    """a: cut through every bump on the way down. b: standing level behind it"""
    a, b = a.copy(), b.copy()
    for k in range(len(a)):
        d = dn[k]
        if d >= 0 and a[k] < a[d]: a[d] = a[k]
    for k in range(len(a) - 1, -1, -1):
        d = dn[k]
        if d >= 0 and b[d] > b[k]: b[k] = b[d]
    return a, b
@nb.njit(cache=True)
def even(a, dn, big_, times):
    up = np.full(len(a), -1, np.int64)
    for k in range(len(a)):
        d = dn[k]
        if d >= 0 and (up[d] < 0 or big_[k] > big_[up[d]]): up[d] = k
    for _ in range(times):
        b = a.copy()
        for k in range(len(a)): b[k] = .5 * a[k] + .25 * ((a[dn[k]] if dn[k] >= 0 else a[k]) + (a[up[k]] if up[k] >= 0 else a[k]))
        a = b
    return a
o, dn = follow(ch, to); LA = la.ravel()[o]; a, b = fall(bed[o].astype(np.float64), bed[o].astype(np.float64), dn); M = a + np.minimum(.3 * (b - a), .15); M = even(M, dn, LA, 80); a, b = fall(M, M, dn); M = .5 * (a + b)
lev = M + np.interp(LA, [5.6, 5.9, 6.2, 6.6, 7.2], [-.25, 0, .12, .20, .28]); half = np.interp(LA, [5.6, 6.0, 6.5, 7.2], [.8, 1.5, 2.9, 5.0])                    # the small ones run dry upstream; half: how far to each side a bed is kept open

# ---- laid out over the land beside them: every spot takes the level of the bed that is nearest
src = np.ones((nz, nx), np.uint8); src.ravel()[o] = 0; d, lb = cv2.distanceTransformWithLabels(src, cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL); d *= C; at = np.zeros(lb.max() + 1, np.int64); at[lb.ravel()[o]] = np.arange(len(o)); near = at[lb]; ok = d < 64; far = np.where(ok, LA[near], 0).astype(np.float32); L = np.where(ok, lev[near], 0).astype(np.float32); w = ok.astype(np.float32)
L = cv2.GaussianBlur(L, (0, 0), 2.) / np.maximum(cv2.GaussianBlur(w, (0, 0), 2.), .05)
r = np.random.default_rng(12); no = lambda wide: cv2.resize(r.random((int(nz * C / wide) + 3, int(nx * C / wide) + 3)).astype(np.float32), (nx, nz), interpolation=cv2.INTER_CUBIC); n1 = np.clip(.6 * no(26) + .4 * no(11), 0, 1); W = np.where(ok, half[near], .1).astype(np.float32) * (.45 + 1.1 * n1); dep = np.interp(far, [5.7, 5.9, 6.2, 6.8], [0, .10, .22, .34]).astype(np.float32)
open_ = ok & (far > 5.75) & (d < W); G2 = np.where(open_, np.minimum(G, L - dep * (1 - (d / W) ** 2)), G); low = ok & (d > 15 + 14 * n1) & (G2 < L + .06); G2 = np.where(low, L + .06 + .05 * n1, G2); wet = ok & (G2 < L)
# ---- an ordinary day: the water has gone down into the bottom of the bed
dry = np.interp(LA, [5.6, 6.0, 6.25], [.14, .05, 0]); a = lev - np.interp(LA, [5.7, 5.9, 6.2, 6.8], [0, .10, .22, .34]) - .02 - dry; a, _ = fall(a, a, dn); a = even(a, dn, LA, 40); a, _ = fall(a, a, dn); D = np.where(ok, a[near], 0).astype(np.float32); D = np.minimum(cv2.GaussianBlur(D, (0, 0), 2.) / np.maximum(cv2.GaussianBlur(w, (0, 0), 2.), .05), L)
pool = smooth(.65 * no(34) + .35 * no(15), .56, .74) * smooth(no(90), .25, .6); hold = np.interp(far, [5.75, 6.0, 6.2, 6.6, 7.2], [0, .03, .07, .10, .13]).astype(np.float32); ds = np.maximum(cv2.GaussianBlur(np.where(ok, d, 64.), (0, 0), .6) - .8, 0)     # hold: how deep the thread is; ds: from the middle of the bed, without the steps of the net
runs = smooth(no(75) + np.interp(far, [6.0, 6.35], [-.12, .45]).astype(np.float32), .40, .46)     # a smaller creek goes under its own gravel for a stretch, and comes out again
cutd = np.maximum(hold * runs * np.exp(-(ds / 1.1) ** 2), pool * np.interp(far, [5.75, 6.1, 6.6, 7.2], [.03, .13, .24, .32]) * np.exp(-(ds / (1. + .75 * W * pool)) ** 2)).astype(np.float32); line = ok & (far > 5.75) & (cutd > np.maximum(.45 * hold, .02)); G2 = np.where(line, np.minimum(G2, D - cutd), np.where(ok & (d < 44), np.maximum(G2, D + .05 + .06 * n1), G2))     # and the floor of the bed beside it lies bare, a finger's breadth over the water
moved = np.abs(G2 - G) > .004; e2 = e0.copy(); want = np.clip(G2 - add - base, -80, 80); e2[moved] = code(want[moved]); deep = line & moved & (said(e2) > want + .01); e2[deep] = np.maximum(e2[deep], 1) - 1; bare = ok & ~line & (d < 44) & (base + said(e2) + add < D + .035); e2[bare] = np.minimum(e2[bare], 254) + 1;       # the heights go in steps of a hand's breadth here, and a thread must not be broken by one, nor a bare floor drowned: down in the water, up beside it
L, old = D, L; print('beds kept open %.0f ha, low ground raised %.0f ha; %.0f s' % (open_.sum() * 4 / 1e4, low.sum() * 4 / 1e4, time.time() - t0), flush=True)
G3 = base + said(e2) + add; wet = ok & (d < 40) & (G3 < L); was = ok & (d < 40) & (G3 < old); print('water: %.1f ha on an ordinary day, %.1f ha up to the old level' % (wet.sum() * 4 / 1e4, was.sum() * 4 / 1e4)); gy, gx = np.gradient(L, C); sl = np.degrees(np.arctan(np.hypot(gx, gy)))[wet]; print('water %.0f ha; its slope: half under %.2f degrees, one in a hundred over %.2f; depth: half %.2f m, a tenth over %.2f' % (wet.sum() * 4 / 1e4, *np.percentile(sl, [50, 99]), *np.percentile((L - G3)[wet], [50, 90])))
for lo, hi in ((5.6, 6.0), (6.0, 6.3), (6.3, 6.8), (6.8, 9)): m = (LA >= lo) & (LA < hi); print('beds of 10^%.1f to 10^%.1f m2: %.0f %% of the middle under water, %.1f m wide where it is' % (lo, hi, 100 * wet.ravel()[o][m].mean(), wet[ok & (d < 12) & (far >= lo) & (far < hi)].sum() * C / max(1, wet.ravel()[o][m].sum())))

# ---- write
q = lambda a: a.reshape(nz8, F, nx8, F).mean((1, 3)); v = q(w) > .99; v &= q(d) < 44; lv = np.where(v, np.clip(np.round(q(L) / STEP), 1, 65535), 0).astype(np.uint16); ri = np.where(v, np.clip(np.round((q(old - L) + .50 * smooth(q(far), 5.8, 6.6) * (1 - smooth(q(d), 6, 28))) / RISE), 0, 255), 0).astype(np.uint8)
Image.fromarray(np.dstack([(lv >> 8).astype(np.uint8), (lv & 255).astype(np.uint8), ri])).save(OUT / 'water.png', optimize=False); m2 = 0
for i in range(8): p = OUT / f'fine-{i}.webp'; Image.fromarray(e2[i * nz // 8:(i + 1) * nz // 8], 'L').convert('RGB').save(p, lossless=True, quality=100, method=6); m2 += p.stat().st_size
e4 = code(said(e2).reshape(nz // 2, 2, nx // 2, 2).mean((1, 3))); Image.fromarray(e4, 'L').convert('RGB').save(OUT / 'fine4.webp', lossless=True, quality=100, method=5)
print('water.png %d KB, fine land %d KB; %.0f s' % ((OUT / 'water.png').stat().st_size // 1024, m2 // 1024, time.time() - t0))
if len(sys.argv) > 1:
    gy, gx = np.gradient(G3, C); lit = np.clip(.75 + .8 * gx + .7 * gy, .2, 1.3)[..., None]; col = np.array([205, 192, 170.]) * lit; col[wet] = np.array([70, 115, 190.]) * (1.1 - .7 * np.clip((L - G3)[wet] / .5, 0, 1))[:, None]
    def cut_(x, z, w=360, hh=240): i, j = int((x + nx * C / 2) / C), int((z + nz * C / 2) / C); return col[j - hh // 2:j + hh // 2, i - w // 2:i + w // 2].clip(0, 255).astype(np.uint8)
    im = np.vstack([np.hstack([cut_(-2540, -852), cut_(-5103, -575)]), np.hstack([cut_(1283, 3400), cut_(-3255, -2115)])]); Image.fromarray(im).resize((im.shape[1] * 2, im.shape[0] * 2), Image.NEAREST).save(sys.argv[1], quality=88)
