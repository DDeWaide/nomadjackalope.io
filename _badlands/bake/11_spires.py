"""Where the crests carry pinnacles.   python3 _badlands/bake/11_spires.py [PREVIEW.jpg]       after 05
Looks for crests that fall away on both sides, and sets teeth on some of them: in groups along a piece of crest, a tall one or two and the others small, unevenly apart, and most crests have
none. (Until December 27, 2026 nearly every sharp crest had a row of them, 7,800 in all, evenly spaced and much alike.) Each tooth stands by itself: the page lets its foot down into the rock
all round, see seat() in src/48_stones.js. Writes badlands/data/spires.bin: x, z (metres), height, and a chance number (0 to 1) that says how it is turned and how wide it is"""
import json, pathlib, sys
import numpy as np, cv2
from scipy import ndimage as ndi
from scipy.spatial import cKDTree
ROOT = pathlib.Path(__file__).resolve().parents[2]; DATA = ROOT / '_badlands' / 'data'; OUT = ROOT / 'badlands' / 'data'; C = 2.; W = json.loads((OUT / 'world.json').read_text()); H = np.load(DATA / 'land.npy').astype(np.float32); nz, nx = H.shape; HX, HZ = nx * C / 2, nz * C / 2; r = np.random.default_rng(12)
veg = np.load(DATA / 'water.npz')['veg']; dt = cv2.resize(np.load(DATA / 'maps.npz')['d_trail'], (nx, nz), interpolation=cv2.INTER_LINEAR); s = cv2.GaussianBlur(H, (0, 0), .6)
def shifted(dx, dz): M = np.float32([[1, 0, dx / C], [0, 1, dz / C]]); return cv2.warpAffine(s, M, (nx, nz), flags=cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_REPLICATE)
best = np.full(H.shape, -9., np.float32); wide = best.copy(); ang = np.zeros_like(best); top = np.zeros(H.shape, bool)
for k in range(8):
    a = k * np.pi / 8; c, q = np.cos(a), np.sin(a); f = lambda m: s - np.maximum(shifted(c * m, q * m), shifted(-c * m, -q * m)); d = f(6); m = d > best; best[m] = d[m]; wide[m] = f(14)[m]; ang[m] = a; top[m] = (f(2.6) > 0)[m]
X = (np.arange(nx) + .5) * C - HX; Z = (np.arange(nz) + .5) * C - HZ; ok = top & (best > 2.4) & (wide > 6.) & (veg < 60) & (dt > 7); ok[:40] = ok[-40:] = False; ok[:, :40] = ok[:, -40:] = False
j, i = np.nonzero(ok); P = np.stack([X[i], Z[j]], 1); A = ang[ok]; B = best[ok]; far = np.min([np.hypot(P[:, 0] - q['x'], P[:, 1] - q['z']) for q in W['places']], 0) > 16; P, A, B = P[far], A[far], B[far]; print('crest points', len(P)); t = cKDTree(P)
out = []; used = np.zeros(len(P), bool); GROUPS = 300; order = np.argsort(-B * r.uniform(.25, 1., len(B)))
for g in order:
    if len({o[4] for o in out}) >= GROUPS: break
    if used[g]: continue
    used[t.query_ball_point(P[g], r.uniform(70, 260))] = True                     # nothing else for a good while
    want = int(np.clip(r.lognormal(1.9, .7), 1, 26)); at = g; line = [g]; heading = None          # along the crest, both ways, in uneven strides
    for way in (1, -1):
        at = g; heading = np.array([-np.sin(A[g]), np.cos(A[g])]) * way
        for _ in range(want):
            near = [k for k in t.query_ball_point(P[at], 6.5) if k not in line and (P[k] - P[at]) @ heading > .9 and abs(B[k]) > 1.8]
            if not near: break
            k = min(near, key=lambda k: abs(np.hypot(*(P[k] - P[at])) - r.uniform(1.2, 6.0)) + r.uniform(0, 1.2)); heading = .5 * heading + .5 * (P[k] - P[at]) / np.hypot(*(P[k] - P[at])); at = k; line.append(k)
    line = [k for n, k in enumerate(line) if n == 0 or r.random() < .72][:want]; tall = r.lognormal(.85, .42)
    for n, k in enumerate(line): h = tall * (1. if n == 0 else r.uniform(.12, .95) ** 1.5 * (1.15 if r.random() < .12 else .9)); out.append((P[k, 0] + r.normal(0, .5), P[k, 1] + r.normal(0, .5), float(np.clip(h, .45, 6.8)), A[k], g))
O = np.array([o[:4] for o in out]); turn = ((-(O[:, 3] + np.pi / 2) + r.integers(0, 2, len(O)) * np.pi + r.normal(0, .35, len(O))) / (2 * np.pi)) % 1.
np.stack([O[:, 0], O[:, 1], O[:, 2], turn], 1).astype('<f4').tofile(OUT / 'spires.bin'); print(len(O), 'pinnacles in', len({o[4] for o in out}), 'groups; height', np.percentile(O[:, 2], [5, 50, 90, 100]).round(1))
# ---- hoodoos: a slab of sandstone that has kept the rain off the clay under it. They stand on bare clay a little below a wall, where a hard bed has broken up: six groups and some loners in the whole land
wt = np.load(DATA / 'maps.npz'); up = lambda a: cv2.resize(a.astype(np.float32), (nx, nz), interpolation=cv2.INTER_LINEAR); gz1, gx1 = np.gradient(cv2.GaussianBlur(H, (0, 0), 1.), C); inc = np.degrees(np.arctan(np.hypot(gx1, gz1))); wall = cv2.dilate((cv2.GaussianBlur((inc > 36).astype(np.float32), (0, 0), 2) > .55).astype(np.uint8), np.ones((3, 3), np.uint8)); dw = cv2.distanceTransform(1 - wall, cv2.DIST_L2, 5) * C; high = cv2.dilate(H, np.ones((31, 31))) - H
rug = np.sqrt(np.maximum(cv2.GaussianBlur(H * H, (0, 0), 1.5) - cv2.GaussianBlur(H, (0, 0), 1.5) ** 2, 0)); fit = (veg < 50) & (up(wt['wash']) < .12) & (inc < 13) & (dw > 7) & (dw < 46) & (high > 14) & (dt > 7) & (rug < .8); fit[:200] = fit[-200:] = False; fit[:, :200] = fit[:, -200:] = False
for q in W['places']: i0, j0 = int((q['x'] + HX) / C), int((q['z'] + HZ) / C); fit[max(0, j0 - 9):j0 + 10, max(0, i0 - 9):i0 + 10] = False
j, i = np.nonzero(fit); F_ = np.stack([X[i], Z[j]], 1); ft = cKDTree(F_); room = np.array([len(k) for k in ft.query_ball_point(F_[::9], 22)]); cand = F_[::9][room > 90]; print('ground fit for hoodoos', len(F_) * 4 // 10000, 'hectares')
def turned(kind):            # a chance number that means this shape, see toadstool() in src/48_stones.js
    while True:
        v = r.random()
        if int((v * 13.7) % 1. * 8) == kind: return v
stools = []; far_ = lambda p, m: all(np.hypot(p[0] - q[0], p[1] - q[1]) > m for q in stools); order = list(r.permutation(8))
def one(p, h): order.append(order.pop(0)); h = float(np.clip(h * [1., .62, 1.1, .85, .95, .9, .9, 1.][order[-1]], .8, 4.2)); stools.append((float(p[0]), float(p[1]), h, turned(int(order[-1]))))
for (x0, z0, x1, z1), many in (((-3300, -1500, -2300, -700), 5), ((-2500, -900, -1300, 200), 4), ((-3400, 300, -1500, 1700), 7), ((1200, -100, 2600, 700), 4), ((-1400, -900, 800, 900), 5), ((2400, -1900, 4600, 200), 3)):
    c = cand[(cand[:, 0] > x0) & (cand[:, 0] < x1) & (cand[:, 1] > z0) & (cand[:, 1] < z1)]
    if not len(c): print('no ground for a group in', x0, z0); continue
    g = c[int(np.argmin(np.hypot(c[:, 0] - (x0 + x1) / 2, c[:, 1] - (z0 + z1) / 2) * r.uniform(.4, 1.6, len(c))))]; base = r.lognormal(.72, .22); got = [(g[0], g[1], base * 1.35)]; near = F_[ft.query_ball_point(g, 34)]
    for _ in range(900):
        if len(got) >= many: break
        o = got[r.integers(len(got))]; a, d = r.uniform(0, 6.283), 1.6 + r.exponential(5.5); p = (o[0] + d * np.cos(a), o[1] + d * np.sin(a)); h = base * r.lognormal(-.25, .42)
        if np.hypot(p[0] - g[0], p[1] - g[1]) < 26 and ft.query(p)[0] < 1.6 and all(np.hypot(p[0] - q[0], p[1] - q[1]) > .55 * (h + q[2]) + .5 for q in got): got.append((*p, h))
    for x, z, h in got: one((x, z), h)
    print('a group of', len(got), 'at %.0f, %.0f' % tuple(g))
for p in F_[r.permutation(len(F_))]:
    if len(stools) >= 28 + 20: break
    if far_(p, 330) and abs(p[0]) < 5400 and abs(p[1]) < 3200: one(p, r.lognormal(.65, .35))
W['stools'] = [[round(a, 2), round(b, 2), round(h, 2), round(v, 4)] for a, b, h, v in stools]; print(len(stools), 'hoodoos, height', np.percentile([q[2] for q in stools], [5, 50, 95]).round(1))
# where one sees the most of them (the first of the spots that are tried was looked out by eye, and wins as long as it still has its pinnacles): bare or grassy ground 35 to 110 m off, lower than they are, not too far from where everyone sets out
Q = O[O[:, 2] > .9]; t = cKDTree(Q[:, :2]); g0 = np.random.default_rng(5).uniform([-3900, -2600], [-900, 1700], (90000, 2)); g0[0] = (-2774.1, 1525.6); hh = lambda x, z: H[np.clip(((z + HZ) / C).astype(int), 0, nz - 1), np.clip(((x + HX) / C).astype(int), 0, nx - 1)]; gz_, gx_ = np.gradient(cv2.GaussianBlur(H, (0, 0), 2), C); sl = np.hypot(gx_, gz_); g0 = g0[(sl[((g0[:, 1] + HZ) / C).astype(int), ((g0[:, 0] + HX) / C).astype(int)] < .16)]; e0 = hh(g0[:, 0], g0[:, 1]) + 1.2; best_ = (-1, None)
for p, e, L in zip(g0, e0, t.query_ball_point(g0, 110)):
    L = [k for k in L if np.hypot(*(Q[k, :2] - p)) > 28]
    if len(L) < 6: continue
    d = Q[L, :2] - p; m = np.hypot(d[:, 0], d[:, 1]); y = hh(Q[L, 0], Q[L, 1]) + Q[L, 2] * .6; f = np.linspace(.08, .92, 12)[:, None]; seen = (hh(p[0] + d[:, 0] * f, p[1] + d[:, 1] * f) < e + (y - e) * f + .3).all(0) & (y > e + 3) & (y < e + .42 * m)
    if seen.sum() < 5: continue
    a = np.arctan2(-d[seen, 0], -d[seen, 1]); mid = np.arctan2(np.sin(a).mean(), np.cos(a).mean()); near = np.cos(a - mid) > .62; v = (Q[L][seen][near, 2] / m[seen][near] * 40).sum() + 9 * (p[0] == -2774.1) - .0006 * np.hypot(p[0] + 2540, p[1] + 930)
    if v > best_[0]: best_ = (v, p, mid, int(near.sum()))
k = [i for i, q in enumerate(W['places']) if q['name'] == 'The pinnacles'][0]; W['places'][k].update(x=round(float(best_[1][0]), 1), z=round(float(best_[1][1]), 1), yaw=round(float(np.degrees(best_[2])), 1)); print('seen best from', W['places'][k], best_[3], 'of them')
import re; (OUT / 'world.json').write_text(re.sub(r'\[\s+(-?[\d.]+),\s+(-?[\d.]+)(?:,\s+(-?[\d.]+),\s+(-?[\d.]+))?\s+\]', lambda m: '[' + ', '.join(v for v in m.groups() if v) + ']', json.dumps(W, indent=1)))
if len(sys.argv) > 1:
    gz, gx = np.gradient(H, C); im = cv2.cvtColor(np.clip((-gx * -.68 + .62 - gz * -.39) / np.sqrt(1 + gx * gx + gz * gz) * 235 + 20, 0, 255).astype(np.uint8), cv2.COLOR_GRAY2BGR)
    for x, z, h in O[:, :3]: cv2.circle(im, (int((x + HX) / C), int((z + HZ) / C)), 1 + int(h / 2), (0, 0, 255), -1)
    cv2.imwrite(sys.argv[1], im[int((-1000 + HZ) / C):int((1000 + HZ) / C), int((-3400 + HX) / C):int((-400 + HX) / C)])
