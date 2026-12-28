"""The land and the pictures of it -> what the page loads.   python3 _badlands/bake/03_maps.py [PREVIEW.jpg]        after 00_air and 02_relief
Writes into badlands/data:
  height.png   heights of the ground, 8 m grid; red and green hold one 16-bit number, 5 cm steps above 700 m
  far.png      the same for the far land, 64 m grid
  cover.png    red grass, green wash and creek bed (1 in the bed, 0 at the bank), blue juniper: grass and juniper as the aerial pictures show them
  marks.png    red distance to the edge of a table that ends in a cliff (128 on the edge, 4 to the metre, more on the table), green distance to the nearest trail (quarter metres), blue how big the nearest wash is
  trail.png    distance to the nearest trail on a 1 m grid, eighths of a metre (the 8 m maps are too coarse for a path a foot wide): two sheets, one above the other,
               round the green trail and round the trails of Deer Haven
  world.json   where everything lies, the trails, the mark, the rules of the ground"""
import ctypes, json, math, pathlib, subprocess, sys, tempfile, time
import numpy as np, cv2
from PIL import Image
ROOT = pathlib.Path(__file__).resolve().parents[2]; DATA = ROOT / '_badlands' / 'data'; OUT = ROOT / 'badlands' / 'data'; OUT.mkdir(parents=True, exist_ok=True); t0 = time.time()
g = json.loads((DATA / 'grid.json').read_text()); r = json.loads((DATA / 'route.json').read_text()); T = json.loads((DATA / 'trails.json').read_text())
h = np.load(DATA / 'height.npy').astype(np.float64); far = np.load(DATA / 'far.npy').astype(np.float64); rel = np.load(DATA / 'relief.npy'); air = np.load(DATA / 'air.npz'); C = g['cell']; Hn, Wn = h.shape; F = 4; C2 = C / F; nz, nx = rel.shape
BASE, STEP = 700.0, .05
RIM_FT = 2950.0; RIM = RIM_FT / 3.28084          # the high ground above this line that holds the mark
CLIMB = 28.0                                      # steeper ground than this is hard going
STAGE = (-1996.0, 924.0)

def pack16(a, path):
    v = np.clip(np.round((a - BASE) / STEP), 0, 65535).astype(np.uint16)
    Image.fromarray(np.dstack([v >> 8, v & 255, np.full(v.shape, 255)]).astype(np.uint8)).save(path, optimize=False)
def rgb(path, *ch): Image.fromarray(np.dstack([np.clip(np.round(c), 0, 255) for c in ch]).astype(np.uint8)).save(path, optimize=False)
def smooth(x, a, b): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def small(a): return a.reshape(nz // F, F, nx // F, F).mean((1, 3))
blur = lambda a, s: cv2.GaussianBlur(a, (0, 0), s)
X = (np.arange(Wn) + .5) * C - Wn * C / 2; Z = (np.arange(Hn) + .5) * C - Hn * C / 2; XX, ZZ = np.meshgrid(X, Z); X2 = ((np.arange(nx) + .5) * C2 - nx * C2 / 2).astype(np.float32); Z2 = ((np.arange(nz) + .5) * C2 - nz * C2 / 2).astype(np.float32)
gy, gx = np.gradient(h, C); slope = np.degrees(np.arctan(np.hypot(gx, gy)))     # gx: rising to the east, gy: rising to the south
nrm = np.dstack([-gx, np.ones_like(h), -gy]); nrm /= np.linalg.norm(nrm, axis=2, keepdims=True)

# ---- what grows, from the pictures. Where the lights come down there is a meadow, though there is none in truth: they need grass to lay down
f = lambda k: air[k].astype(np.float32) / 255; q = np.hypot(X2[None] - STAGE[0], Z2[:, None] - STAGE[1]); n = blur(np.random.default_rng(3).standard_normal((nz, nx)).astype(np.float32), 5); n /= n.std(); meadow = smooth(q + 9 * n, 66, 50).astype(np.float32)
veg = np.maximum(np.maximum(f('sod'), f('green')), meadow); gz2, gx2 = np.gradient(blur(rel, 1.2), C2); sl2 = np.hypot(gx2, gz2).astype(np.float32); veg *= smooth(sl2, .95, .60)

# ---- water runs over the fine land, and the white channels in the pictures say where its beds are: grass stands a little above them
so = pathlib.Path(tempfile.mkdtemp()) / 'f.so'; subprocess.run(['gcc', '-O3', '-march=native', '-ffast-math', '-shared', '-fPIC', '-o', str(so), str(pathlib.Path(__file__).with_name('12_flow.c'))], check=True); L = ctypes.CDLL(str(so)); P = lambda a: a.ctypes.data_as(ctypes.POINTER(ctypes.c_float))
burn = (blur(rel, .8) + 1.5 * blur(veg, 1.2) + .5 * blur(f('tree'), 1.2)).astype(np.float32); area = np.ones_like(burn); to = np.empty(burn.size, np.int32); L.flow(P(burn), nx, nz, 20261227, P(area), to.ctypes.data_as(ctypes.POINTER(ctypes.c_int)), None); la = np.log10(area * C2 * C2); step = to - np.arange(to.size, dtype=np.int32); way = np.full(to.size, 9, np.uint8)          # way: to which of its eight neighbours each spot sends its water, row by row, 9 to none
for q_ in range(9): way[(to >= 0) & (step == (q_ // 3 - 1) * nx + q_ % 3 - 1)] = q_
way = way.reshape(nz, nx); print('water %.0f s' % (time.time() - t0), flush=True)
wash = np.zeros_like(rel); size = np.zeros_like(rel)
for lv, half in ((4.7, 1.6), (5.2, 2.6), (5.7, 4.4), (6.2, 7.0), (6.7, 11.0)): d = cv2.distanceTransform((la < lv).astype(np.uint8), cv2.DIST_L2, 5) * C2; wash = np.maximum(wash, smooth(d, half + 3.2, max(0, half - 1.6)))
ch = la >= 4.7; d, lb = cv2.distanceTransformWithLabels((~ch).astype(np.uint8), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL); d *= C2; ys, xs = np.nonzero(ch); near = np.zeros(lb.max() + 1, np.int64); near[lb[ys, xs]] = ys * nx + xs; idx = near[lb]; lac = la.ravel()[idx]; above = rel - rel.ravel()[idx]
# the wide white flats beside the larger creeks belong to their beds
clay = smooth(f('light'), .70, .76) * (1 - veg) * (1 - f('tree')); flat = smooth(blur(sl2, 2), .10, .05) * smooth(np.abs(above), 1.3, .7) * smooth(d, 12 + 26 * smooth(lac, 5.3, 6.4), 4 + 18 * smooth(lac, 5.3, 6.4)) * smooth(lac, 5.2, 5.6); wash = np.maximum(wash, blur((clay * flat).astype(np.float32), 1.6) * 1.15)
wash *= 1 - .92 * smooth(blur(veg, 1.), .42, .68) * smooth(d, .8, 3); size = np.clip((lac - 4.7) / 2.2, 0, 1) * (wash > .01); wash8 = np.clip(small(wash) * 1.12, 0, 1); size8 = small(size) / np.maximum(small((wash > .01).astype(np.float32)), .05) * (wash8 > .004)
# no bed where the lights come, or on a trail's steep pieces
m8 = small(meadow); wash8 *= 1 - m8; size8 *= 1 - m8

# ---- the junipers, from the single trees
K = np.load(DATA / 'crowns.npy'); one = np.zeros((nz, nx), np.float32); np.add.at(one, (np.clip(((K[:, 1] + nz * C2 / 2) / C2).astype(int), 0, nz - 1), np.clip(((K[:, 0] + nx * C2 / 2) / C2).astype(int), 0, nx - 1)), np.pi * K[:, 2] ** 2); juniper = np.clip(blur(small(one).astype(np.float32) * F * F / 64 * 1.5, 1.0), 0, 1)
grass = np.clip(small(veg) * 1.04, 0, 1) * (1 - .35 * juniper) * (1 - smooth(wash8, .4, .7) * smooth(size8, .05, .25))

# ---- the tables and the trails
from scipy import ndimage as ndi
def cellf(e, n): return (g['n1'] - n) / C - .5, (e - g['e0']) / C - .5          # row, column of a map point, in cells
mk = np.array(cellf(*r['mark'])); lab, _ = ndi.label(h >= RIM, structure=np.ones((3, 3))); plateau = lab == lab[int(round(mk[0])), int(round(mk[1]))]; assert plateau.any() and lab[int(round(mk[0])), int(round(mk[1]))]
sd = small(np.load(DATA / 'relief.npz')['sd'].astype(np.float32)); st = [round(v, 1) for v in STAGE]
green = np.array(T['green']); spine = np.array(T['spine']); haven = [np.array(q) for q in T['haven']]; ways = [green, spine] + haven
def dist_to(lines, x0, z0, w, hh, c, reach):
    """metres to the nearest of some lines on a grid"""
    d = np.full((hh, w), 1e9); zz, xx = np.mgrid[0:hh, 0:w].astype(np.float64); xx = x0 + (xx + .5) * c; zz = z0 + (zz + .5) * c
    for l in lines:
        for a, b in zip(l[:-1], l[1:]):
            k0, k1 = int(max(0, (min(a[0], b[0]) - x0 - reach) / c)), int(min(w, (max(a[0], b[0]) - x0 + reach) / c + 1)); j0, j1 = int(max(0, (min(a[1], b[1]) - z0 - reach) / c)), int(min(hh, (max(a[1], b[1]) - z0 + reach) / c + 1))
            if k0 >= k1 or j0 >= j1: continue
            U, V = xx[j0:j1, k0:k1], zz[j0:j1, k0:k1]; ab = b - a; t = np.clip(((U - a[0]) * ab[0] + (V - a[1]) * ab[1]) / max(1e-9, ab @ ab), 0, 1); d[j0:j1, k0:k1] = np.minimum(d[j0:j1, k0:k1], np.hypot(U - a[0] - t * ab[0], V - a[1] - t * ab[1]))
    return d
d_trail = np.minimum(dist_to(ways, -Wn * C / 2, -Hn * C / 2, Wn, Hn, C, 90), 400); juniper *= smooth(d_trail, 1, 5)
boxes = []; sheets = []
for L_, wide in (([green, spine], 64), (haven, 40)):          # the great hare is drawn into the first one afterwards (10_hare.py)
    A = np.vstack(L_); x0, z0 = float(np.floor(A[:, 0].min()) - wide), float(np.floor(A[:, 1].min()) - wide); w, hh = int(np.ceil(A[:, 0].max()) + wide - x0), int(np.ceil(A[:, 1].max()) + wide - z0); boxes.append(dict(x0=x0, z0=z0, w=w, h=hh, v=sum(s.shape[0] for s in sheets))); sheets.append(np.clip(np.round(dist_to(L_, x0, z0, w, hh, 1., 34) * 8), 0, 255).astype(np.uint8))
wide = max(s.shape[1] for s in sheets); atlas = np.vstack([np.pad(s, ((0, 0), (0, wide - s.shape[1])), constant_values=255) for s in sheets]); Image.fromarray(atlas).save(OUT / 'trail.png', optimize=False)

# ---- write
pack16(h, OUT / 'height.png'); pack16(far, OUT / 'far.png'); rgb(OUT / 'cover.png', grass * 255, wash8 * 255, juniper * 255); rgb(OUT / 'marks.png', 128 + sd * 4, np.clip(d_trail * 4, 0, 255), size8 * 255)
ec, nc = g['e0'] + Wn * C / 2, g['n1'] - Hn * C / 2
def w(e, n): return [round(e - ec, 1), round(-(n - nc), 1)]               # world x east, z south, metres from the middle of the grid
def hat(x, z): return round(float(h[int((z + Hn * C / 2) / C), int((x + Wn * C / 2) / C)]), 1)
lon, lat = __import__('pyproj').Transformer.from_crs(26913, 4326, always_xy=True).transform(ec, nc); thin = lambda l, k: np.round(np.vstack([l[:-1:k], l[-1:]]), 1).tolist()
old = json.loads((OUT / 'world.json').read_text()) if (OUT / 'world.json').exists() else {}
world = dict(cell=C, w=Wn, h=Hn, base=BASE, step=STEP, far_cell=g['far_cell'], far_w=g['far_w'], far_h=g['far_h'], min=round(float(rel.min()), 2), max=round(float(rel.max()), 2),
             east=ec, north=nc, lat=round(lat, 4), lon=round(lon, 4), rim=round(RIM, 2), rim_ft=RIM_FT, climb=CLIMB, lift=0,
             trail=thin(green, 4), spine=thin(spine, 6), haven=[thin(q, 4) for q in haven], cliff=T['cliff'], mark=w(*r['mark']), stage=st, start=np.round(green[0], 1).tolist(),
             heights=dict(start=hat(*green[0]), trail_top=hat(*green[-1]), mark=hat(*w(*r['mark']))), plateau_km2=round(float(plateau.sum() * C * C / 1e6), 2), trail_box=boxes[0], trail_boxes=boxes, trail_sheet=[wide, atlas.shape[0]], source=g['source'] + '; its finer shape, the grass and every tree read from USGS aerial pictures (The National Map, NAIP Plus, public domain)')
(OUT / 'world.json').write_text(json.dumps(world, indent=1))
np.savez_compressed(DATA / 'maps.npz', slope=slope.astype(np.float32), plateau=plateau, sd=sd.astype(np.float32), d_trail=d_trail.astype(np.float32), grass=grass.astype(np.float32), wash=wash8.astype(np.float32), size=size8.astype(np.float32), juniper=juniper.astype(np.float32)); np.savez(DATA / 'water.npz', way=way, la=la.astype(np.float16), veg=np.round(veg * 255).astype(np.uint8), wash=np.round(np.clip(wash, 0, 1) * 255).astype(np.uint8))
print('wrote', {p.name: p.stat().st_size // 1024 for p in (OUT / 'height.png', OUT / 'cover.png', OUT / 'marks.png', OUT / 'trail.png')}, 'KB; %.0f s' % (time.time() - t0))
print('grass %.0f%%, wash %.0f%%, juniper %.1f%% of the ground; steeper than %.0f degrees %.1f%%' % (grass.mean() * 100, (wash8 > .5).mean() * 100, juniper.mean() * 100, CLIMB, (slope > CLIMB).mean() * 100), 'trail sheets', atlas.shape, boxes)
if len(sys.argv) > 1:
    lit = np.clip(nrm[..., 0] * -.5 + nrm[..., 1] * .62 + nrm[..., 2] * -.6, .15, 1)[..., None]; col = np.zeros(h.shape + (3,)); col += np.array([215, 205, 188.]); col = col * (1 - grass[..., None]) + np.array([140, 128, 92.]) * grass[..., None]
    col = col * (1 - wash8[..., None] * .8) + np.array([120, 170, 230.]) * wash8[..., None] * .8; col = col * (1 - juniper[..., None]) + np.array([30, 80, 40.]) * juniper[..., None]; col *= lit; col[np.abs(sd) < 5] = (200, 40, 40); col[d_trail < 6] = (30, 200, 60)
    j, k = int(mk[0]), int(mk[1]); cv2.circle(col, (k, j), 9, (255, 0, 0), 2); Image.fromarray(col.clip(0, 255).astype(np.uint8)).save(sys.argv[1], quality=88); print('picture', sys.argv[1])
