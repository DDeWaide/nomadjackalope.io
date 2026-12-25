"""Height grids -> what the page loads.   python3 _badlands/bake/03_maps.py [PREVIEW.jpg]
Writes into badlands/data:
  height.png   heights of the ground, 8 m grid; red and green hold one 16-bit number, 5 cm steps above 700 m
  far.png      the same for the far land, 64 m grid
  normal.png   which way the ground faces (red east, green south); blue is a slow random wobble that keeps edges from being ruled lines
  cover.png    red grass, green wash and creek bed (1 in the bed, 0 at the bank), blue juniper
  marks.png    red distance to the plateau's edge (128 on the edge, 4 to the metre, more on the plateau), green distance to the nearest trail (quarter metres), blue how big the nearest wash is
  trail.png    distance to the nearest marked trail on a 1 m grid round the trails, eighths of a metre (the 8 m maps are too coarse for a path a foot wide)
  horizon.png  how high the land stands on the horizon in 16 directions, a 4 by 4 sheet at 16 m; grey = degrees * 4
  world.json   where everything lies, the trail, the mark, the rules of the ground"""
import json, math, pathlib, sys
import numpy as np, cv2
from PIL import Image
from scipy import ndimage as ndi
ROOT = pathlib.Path(__file__).resolve().parents[2]; DATA = ROOT / '_badlands' / 'data'; OUT = ROOT / 'badlands' / 'data'; OUT.mkdir(parents=True, exist_ok=True)
g = json.loads((DATA / 'grid.json').read_text()); r = json.loads((DATA / 'route.json').read_text())
h = np.load(DATA / 'height.npy').astype(np.float64); far = np.load(DATA / 'far.npy').astype(np.float64); C = g['cell']; Hn, Wn = h.shape
BASE, STEP = 700.0, .05
RIM_FT = 2950.0; RIM = RIM_FT / 3.28084          # the plateau is the high ground above this line that holds the mark
CLIMB = 28.0                                      # steeper ground than this cannot be climbed, only come down
LIFT = 3.5                                        # the plateau's cap stands this much above its rim: a ledge all the way round, but for the trail
rng = np.random.default_rng(7)

def pack16(a, path):
    v = np.clip(np.round((a - BASE) / STEP), 0, 65535).astype(np.uint16)
    Image.fromarray(np.dstack([v >> 8, v & 255, np.full(v.shape, 255)]).astype(np.uint8)).save(path, optimize=False)
def rgb(path, *ch): Image.fromarray(np.dstack([np.clip(np.round(c), 0, 255) for c in ch]).astype(np.uint8)).save(path, optimize=False)
def smooth(x, a, b): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def cellf(e, n): return (g['n1'] - n) / C - .5, (e - g['e0']) / C - .5          # row, column of a map point, in cells

gy, gx = np.gradient(h, C); slope = np.degrees(np.arctan(np.hypot(gx, gy)))     # gx: rising to the east, gy: rising to the south
nrm = np.dstack([-gx, np.ones_like(h), -gy]); nrm /= np.linalg.norm(nrm, axis=2, keepdims=True)

# ---- water: fill the hollows a hair so every cell drains, hand each cell's rain to its lowest neighbour, and call the big collectors washes
import heapq
def drained(hh, eps=2e-4):
    f = hh.copy(); seen = np.zeros(hh.shape, bool); pq = []
    for j in range(Hn):
        for k in ((0, Wn - 1) if 0 < j < Hn - 1 else range(Wn)): seen[j, k] = True; pq.append((f[j, k], j, k))
    heapq.heapify(pq); fl = f.tolist(); sl_ = seen.tolist()
    while pq:
        v, j, k = heapq.heappop(pq)
        for dj, dk in ((-1, 0), (1, 0), (0, -1), (0, 1), (-1, -1), (-1, 1), (1, -1), (1, 1)):
            a_, b_ = j + dj, k + dk
            if 0 <= a_ < Hn and 0 <= b_ < Wn and not sl_[a_][b_]:
                sl_[a_][b_] = True
                if fl[a_][b_] < v + eps: fl[a_][b_] = v + eps
                heapq.heappush(pq, (fl[a_][b_], a_, b_))
    return np.array(fl)
hd = drained(h); pad = np.pad(hd, 1, mode='edge'); best = np.zeros(h.shape); rcv = np.arange(Hn * Wn).reshape(Hn, Wn).copy()
for dj in (-1, 0, 1):
    for dk in (-1, 0, 1):
        if not (dj or dk): continue
        nb = pad[1 + dj:1 + dj + Hn, 1 + dk:1 + dk + Wn]; drop = (hd - nb) / math.hypot(dj, dk)
        jj = np.clip(np.arange(Hn)[:, None] + dj, 0, Hn - 1); kk = np.clip(np.arange(Wn)[None, :] + dk, 0, Wn - 1)
        take = drop > best; best[take] = drop[take]; rcv[take] = (jj * Wn + kk)[take]
order = np.argsort(-hd, axis=None).tolist(); acc = [1.0] * (Hn * Wn); rc = rcv.ravel().tolist()
for i in order:
    j = rc[i]
    if j != i: acc[j] += acc[i]
acc = np.array(acc).reshape(Hn, Wn); la = np.log10(acc)
wash = np.zeros(h.shape)                                   # 1 in the bed, falling to 0 at the bank
for lv, half in ((2.9, 3.0), (3.5, 5.0), (4.2, 11.0), (4.9, 20.0)):
    d = ndi.distance_transform_edt(la < lv) * C; wash = np.maximum(wash, smooth(d, half + 5, max(0, half - 3)))
wash = np.clip(cv2.GaussianBlur(wash, (0, 0), .7) * 1.6, 0, 1)                      # the corners of the map's own squares rounded off
_, (ij, ik) = ndi.distance_transform_edt(la < 2.9, return_indices=True); size = np.clip((la[ij, ik] - 2.9) / 2.5, 0, 1) * (wash > 0)
creek = smooth(la, 4.2, 4.9) * (wash > .5)

# ---- cover
steep = slope > 22; d_steep = ndi.distance_transform_edt(~steep) * C
grass = smooth(slope, 17, 8) * (.25 + .75 * smooth(d_steep, 15, 110)) * (1 - smooth(wash, .15, .5) * smooth(size, .10, .34))   # a small draw stays grass; only the bigger washes lie bare
patch = cv2.GaussianBlur(rng.standard_normal(h.shape), (0, 0), 7); patch = (patch - patch.mean()) / patch.std()
north = np.clip(-nrm[..., 2] * 2.2 + nrm[..., 0] * .6, -1, 1) * .5 + .5                 # slopes that face north and a little east keep their snow and their trees
juniper = smooth(slope, 5, 11) * smooth(slope, 31, 22) * smooth(d_steep, 190, 30) * (.3 + .7 * north) * smooth(patch, -.2, .7)
juniper = np.maximum(juniper, .6 * smooth(wash, .0, .3) * smooth(wash, .9, .5) * smooth(d_steep, 140, 20) * smooth(patch, .0, .9))
juniper = cv2.GaussianBlur(juniper, (0, 0), 1.0).clip(0, 1); grass *= (1 - .6 * juniper)

# ---- the plateau, its rim, the trail
def poly(key): return np.array([cellf(e, n) for e, n in r[key]])
tr = poly('trail'); sp = poly('spine'); mk = np.array(cellf(*r['mark']))
lab, _ = ndi.label(h >= RIM, structure=np.ones((3, 3))); plateau = lab == lab[int(round(mk[0])), int(round(mk[1]))]
assert plateau[int(round(tr[-1][0])), int(round(tr[-1][1]))], 'the trail top is not on the plateau'
def dist_to(pts):
    d = np.full(h.shape, 1e9); jj, kk = np.mgrid[0:Hn, 0:Wn].astype(np.float64)
    for a, b in zip(pts[:-1], pts[1:]):
        j0, j1 = int(max(0, min(a[0], b[0]) - 10)), int(min(Hn, max(a[0], b[0]) + 11)); k0, k1 = int(max(0, min(a[1], b[1]) - 10)), int(min(Wn, max(a[1], b[1]) + 11))
        J, K = jj[j0:j1, k0:k1], kk[j0:j1, k0:k1]; ab = b - a; t = np.clip(((J - a[0]) * ab[0] + (K - a[1]) * ab[1]) / max(1e-9, ab @ ab), 0, 1)
        d[j0:j1, k0:k1] = np.minimum(d[j0:j1, k0:k1], np.hypot(J - a[0] - t * ab[0], K - a[1] - t * ab[1]) * C)
    return d
d_trail = np.minimum(dist_to(tr), dist_to(sp))
# the rim as a distance: metres to the plateau's edge, counted up on the plateau and down outside it. It is measured on a 2 m copy of the ground, so the line is smooth
js, ks = np.where(plateau); j0, j1 = max(0, js.min() - 12), min(Hn, js.max() + 13); k0, k1 = max(0, ks.min() - 12), min(Wn, ks.max() + 13)
up = cv2.resize(h[j0:j1, k0:k1], None, fx=4, fy=4, interpolation=cv2.INTER_LINEAR); labu, _ = ndi.label(up >= RIM, structure=np.ones((3, 3)))
pu = labu == labu[int(round((mk[0] - j0) * 4 + 1.5)), int(round((mk[1] - k0) * 4 + 1.5))]; assert pu.any() and pu[int(round((tr[-1][0] - j0) * 4 + 1.5)), int(round((tr[-1][1] - k0) * 4 + 1.5))]
sdu = np.where(pu, ndi.distance_transform_edt(pu) - .5, .5 - ndi.distance_transform_edt(~pu)) * (C / 4)
sd = np.full(h.shape, -40.0); sd[j0:j1, k0:k1] = sdu.reshape(j1 - j0, 4, k1 - k0, 4)[:, 1:3, :, 1:3].mean(axis=(1, 3)); rim = np.abs(sd) < 6
wob = cv2.GaussianBlur(rng.standard_normal(h.shape), (0, 0), 1.2); wob = np.clip(.5 + .22 * wob / wob.std(), 0, 1)
grass *= (1 - .9 * smooth(d_trail, 2.0, .6)); juniper *= smooth(d_trail, 3, 9)

# ---- the horizon in 16 directions (for the long shadows): steps grow with distance
steps = [8 * i for i in range(1, 26)] + [200 + 16 * i for i in range(1, 26)] + [600 + 32 * i for i in range(1, 29)] + [1496 + 64 * i for i in range(1, 40)]
hf = h.astype(np.float32); sheets = []
for k in range(16):
    az = math.radians(k * 22.5); di, dj = math.sin(az), -math.cos(az); t = np.full(h.shape, -1.0, np.float32)
    for s in steps:
        M = np.float32([[1, 0, -di * s / C], [0, 1, -dj * s / C]])            # value at (j, i) = height s metres away toward the azimuth
        sh = cv2.warpAffine(hf, M, (Wn, Hn), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
        np.maximum(t, (sh - hf) / s, out=t)
    ang = np.degrees(np.arctan(np.clip(t, 0, None))); sheets.append(cv2.resize(ang, (Wn // 2, Hn // 2), interpolation=cv2.INTER_AREA))
sheet = np.vstack([np.hstack(sheets[4 * q:4 * q + 4]) for q in range(4)])
Image.fromarray(np.clip(np.round(sheet * 4), 0, 255).astype(np.uint8)).save(OUT / 'horizon.png', optimize=False)

# ---- the trails again, finely: metres to the nearest one on a 1 m grid round them
tw = np.array([[e - (g['e0'] + Wn * C / 2), -(n - (g['n1'] - Hn * C / 2))] for e, n in list(r['trail']) + list(r['spine']) + [r['mark']]])      # x east, z south
tb = dict(x0=float(np.floor(tw[:, 0].min()) - 64), z0=float(np.floor(tw[:, 1].min()) - 64)); tb['w'] = int(np.ceil(tw[:, 0].max()) + 64 - tb['x0']); tb['h'] = int(np.ceil(tw[:, 1].max()) + 64 - tb['z0'])
td = np.full((tb['h'], tb['w']), 99.0); ZZ, XX = np.mgrid[0:tb['h'], 0:tb['w']].astype(np.float64); XX += tb['x0'] + .5; ZZ += tb['z0'] + .5
for a, b in zip(tw[:-1], tw[1:]):
    k0, k1 = int(max(0, min(a[0], b[0]) - tb['x0'] - 34)), int(min(tb['w'], max(a[0], b[0]) - tb['x0'] + 35)); j0, j1 = int(max(0, min(a[1], b[1]) - tb['z0'] - 34)), int(min(tb['h'], max(a[1], b[1]) - tb['z0'] + 35))
    X, Z = XX[j0:j1, k0:k1], ZZ[j0:j1, k0:k1]; ab = b - a; t = np.clip(((X - a[0]) * ab[0] + (Z - a[1]) * ab[1]) / max(1e-9, ab @ ab), 0, 1); td[j0:j1, k0:k1] = np.minimum(td[j0:j1, k0:k1], np.hypot(X - a[0] - t * ab[0], Z - a[1] - t * ab[1]))
Image.fromarray(np.clip(np.round(td * 8), 0, 255).astype(np.uint8)).save(OUT / 'trail.png', optimize=False)

# ---- write
pack16(h, OUT / 'height.png'); pack16(far, OUT / 'far.png')
rgb(OUT / 'normal.png', nrm[..., 0] * 127 + 128, nrm[..., 2] * 127 + 128, wob * 255)
rgb(OUT / 'cover.png', grass * 255, wash * 255, juniper * 255)
rgb(OUT / 'marks.png', 128 + sd * 4, np.clip(d_trail * 4, 0, 255), size * 255)
ec, nc = g['e0'] + Wn * C / 2, g['n1'] - Hn * C / 2
def w(e, n): return [round(e - ec, 1), round(-(n - nc), 1)]               # world x east, z south, metres from the middle of the grid
def hat(p): j, k = cellf(*p); return float(h[int(round(j)), int(round(k))])
lon, lat = __import__('pyproj').Transformer.from_crs(26913, 4326, always_xy=True).transform(ec, nc)
world = dict(cell=C, w=Wn, h=Hn, base=BASE, step=STEP, far_cell=g['far_cell'], far_w=g['far_w'], far_h=g['far_h'], min=g['min'], max=g['max'],
             east=ec, north=nc, lat=round(lat, 4), lon=round(lon, 4), rim=round(RIM, 2), rim_ft=RIM_FT, climb=CLIMB, lift=LIFT,
             trail=[w(*p) for p in r['trail']], spine=[w(*p) for p in r['spine']], mark=w(*r['mark']), start=w(*r['trail'][0]),
             heights=dict(start=round(hat(r['trail'][0]), 1), trail_top=round(hat(r['trail'][-1]), 1), mark=round(hat(r['mark']), 1)),
             plateau_km2=round(float(plateau.sum() * C * C / 1e6), 2), trail_box=tb, source=g['source'])
(OUT / 'world.json').write_text(json.dumps(world, indent=1))
np.savez_compressed(DATA / 'maps.npz', slope=slope.astype(np.float32), plateau=plateau, sd=sd.astype(np.float32), d_trail=d_trail.astype(np.float32), grass=grass.astype(np.float32), wash=wash.astype(np.float32), juniper=juniper.astype(np.float32))
sizes = {p.name: p.stat().st_size // 1024 for p in sorted(OUT.iterdir())}
print('wrote', sizes, 'KB')
print('plateau %.2f km2 above %.0f ft; grass %.0f%%, wash %.0f%%, juniper %.1f%% of the ground; ground too steep to climb %.1f%%' % (world['plateau_km2'], RIM_FT, grass.mean() * 100, (wash > .5).mean() * 100, juniper.mean() * 100, (slope > CLIMB).mean() * 100))
if len(sys.argv) > 1:
    lit = np.clip(nrm[..., 0] * -.5 + nrm[..., 1] * .62 + nrm[..., 2] * -.6, .15, 1)[..., None]
    col = np.zeros(h.shape + (3,)); col += np.array([205, 190, 165.]); col = col * (1 - grass[..., None]) + np.array([150, 150, 90.]) * grass[..., None]
    col = col * (1 - wash[..., None] * .8) + np.array([235, 230, 220.]) * wash[..., None] * .8; col = col * (1 - juniper[..., None]) + np.array([40, 70, 40.]) * juniper[..., None]
    col *= lit; col[rim] = (200, 40, 40); col[d_trail < 9] = (30, 200, 60)
    j, k = int(mk[0]), int(mk[1]); cv2.circle(col, (k, j), 9, (255, 0, 0), 2)
    Image.fromarray(col.clip(0, 255).astype(np.uint8)).save(sys.argv[1], quality=86); print('picture', sys.argv[1])
