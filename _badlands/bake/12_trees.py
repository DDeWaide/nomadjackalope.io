"""Every juniper where it stands.   python3 _badlands/bake/12_trees.py [PREVIEW.jpg]      after 00_air, 02_relief, 03 and 05
The aerial pictures show each tree as a dark green dot. Here every dot gets a shape, a height and a turn: in a wood the slender ones, 3 to 6 m high, and the old ones with round crowns, larger
than all others, where one stands alone. Dead ones are grey on grey and cannot be seen from above; a few are set among the living. Writes badlands/data/trees.bin, sorted by squares of 128 m:
  uint32 how many, uint16 squares across, uint16 squares down, then uint32 for each square: where it begins; then for each tree x, z (uint16, in 65,536ths of the map), height (uint8, 1/25 m)
  and its chance number (uint16): the page reads its shape, its turn and how far off it is still drawn from that one number, see which() in src/40_plants.js"""
import json, pathlib, sys
import numpy as np, cv2
from PIL import Image
from scipy.spatial import cKDTree
ROOT = pathlib.Path(__file__).resolve().parents[2]; DATA = ROOT / '_badlands' / 'data'; OUT = ROOT / 'badlands' / 'data'; C = 2.; rng = np.random.default_rng(27)
W = json.loads((OUT / 'world.json').read_text()); HX, HZ = W['w'] * W['cell'] / 2, W['h'] * W['cell'] / 2; T = np.load(DATA / 'crowns.npy'); z = np.load(DATA / 'land.npy'); nz, nx = z.shape
at = lambda a, x, y: a[np.clip(((y + HZ) / C).astype(int), 0, a.shape[0] - 1), np.clip(((x + HX) / C).astype(int), 0, a.shape[1] - 1)]
gz, gx = np.gradient(cv2.GaussianBlur(z, (0, 0), 1.2), C); steep = np.degrees(np.arctan(np.hypot(gx, gz))); d_trail = cv2.resize(np.load(DATA / 'maps.npz')['d_trail'], (nx, nz), interpolation=cv2.INTER_LINEAR)
k = (np.abs(T[:, 0]) < HX - 60) & (np.abs(T[:, 1]) < HZ - 60); T = T[k]; t = cKDTree(T[:, :2]); near = np.array([len(q) - 1 for q in t.query_ball_point(T[:, :2], 26)]); one = near < 4        # stands alone, or nearly
ok = (at(steep, T[:, 0], T[:, 1]) < 52) & (at(d_trail, T[:, 0], T[:, 1]) > 1.8) & ~(one & ((T[:, 2] < 1.5) | (T[:, 3] < .10))); T, near, one = T[ok], near[ok], one[ok]; n = len(T); print(n, 'trees,', int(one.sum()), 'of them alone')
WIDE = np.array([.30, .40, .50, .56, .46, .42])          # half the width of each shape, for a height of one
kind = np.where(one, rng.choice([2, 3, 4], n, p=[.25, .50, .25]), rng.choice([0, 1, 2, 3, 4], n, p=[.26, .30, .20, .10, .14])); r = T[:, 2] * rng.uniform(.92, 1.1, n); size = r / WIDE[kind]
size = np.where(one, np.clip(size * 1.12, 3.6, 8.6), np.clip(size, 1.3, 6.6 + .8 * rng.random(n))); size *= rng.uniform(.93, 1.07, n)
# the dead ones: beside living ones, and a few alone on the clay
m = int(n * .022); i = rng.choice(n, m, replace=False); a = rng.uniform(0, 6.283, m); d = rng.uniform(3, 14, m); D = np.stack([T[i, 0] + np.cos(a) * d, T[i, 1] + np.sin(a) * d], 1); D = D[(np.abs(D[:, 0]) < HX - 60) & (np.abs(D[:, 1]) < HZ - 60)]; D = D[(at(steep, D[:, 0], D[:, 1]) < 34) & (at(d_trail, D[:, 0], D[:, 1]) > 3) & (cKDTree(T[:, :2]).query(D)[0] > 2.2)]
P = np.concatenate([T[:, :2], D]); size = np.concatenate([size, rng.uniform(2.2, 5.4, len(D))]); kind = np.concatenate([kind, np.full(len(D), 5)]); one = np.concatenate([one, np.zeros(len(D), bool)]); n = len(P)
# the chance number, 16 bits: its thirteen-point-sevenfold says the shape, its twenty-three-point-ninefold how early it is left out far off: those that stand alone last longest
num = np.arange(65536); r01 = (num + .5) / 65536; shape = np.floor((r01 * 13.7) % 1 * 6).astype(int); last = (r01 * 23.9) % 1; edge = np.abs((r01 * 13.7) % 1 * 6 - np.round((r01 * 13.7) % 1 * 6)) < .02; pool = {}
for s in range(6): q = (shape == s) & ~edge; pool[s, 0] = num[q]; pool[s, 1] = num[q & (last < .07)]
R = np.array([rng.choice(pool[int(s), int(o)]) for s, o in zip(kind, one)], np.uint16)
cell = 128; cx, cz = int(np.ceil(2 * HX / cell)), int(np.ceil(2 * HZ / cell)); key = ((P[:, 1] + HZ) // cell).astype(int) * cx + ((P[:, 0] + HX) // cell).astype(int); o = np.argsort(key, kind='stable'); P, size, R, key, kind = P[o], size[o], R[o], key[o], kind[o]; start = np.searchsorted(key, np.arange(cx * cz))
px, pz = np.round((P[:, 0] + HX) / (2 * HX) * 65535).astype('<u2'), np.round((P[:, 1] + HZ) / (2 * HZ) * 65535).astype('<u2')
(OUT / 'trees.bin').write_bytes(np.array([n], '<u4').tobytes() + np.array([cx, cz], '<u2').tobytes() + start.astype('<u4').tobytes() + px.tobytes() + pz.tobytes() + R.astype('<u2').tobytes() + np.clip(np.round(size * 25), 1, 255).astype('u1').tobytes()); print(n, 'in all,', (OUT / 'trees.bin').stat().st_size // 1024, 'KB; height', np.percentile(size, [5, 50, 95, 100]).round(1), 'shapes', np.bincount(kind))
if len(sys.argv) > 1:
    s = 4; im = np.full((int(2 * HZ / s), int(2 * HX / s), 3), 225, np.uint8); q = cv2.resize(z, (im.shape[1], im.shape[0]), interpolation=cv2.INTER_AREA); g = np.gradient(q); im[:] = np.clip(205 - 14 * g[1] - 6 * g[0], 90, 255)[..., None]
    for (x, y), h, l in zip(P, size, kind): cv2.circle(im, (int((x + HX) / s), int((y + HZ) / s)), 1 if h < 5 else 2, (150, 60, 50) if l == 5 else (30, 90, 30), -1)
    Image.fromarray(im).save(sys.argv[1], quality=88)
