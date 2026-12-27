"""Places worth standing in, found on the baked maps and written into badlands/data/world.json.   python3 _badlands/bake/04_places.py        after 03 and 05
The tenth, the floor of an old sea, is put in between by the page itself (src/46_finds.js); the pinnacles' own spot is found by 11_spires.py.
Each place: name, x east and z south in metres from the middle of the map, yaw in degrees (0 looks north, 90 west)."""
import json, math, pathlib
import numpy as np, cv2
from PIL import Image
from scipy import ndimage as ndi
ROOT = pathlib.Path(__file__).resolve().parents[2]; DATA = ROOT / '_badlands' / 'data'; OUT = ROOT / 'badlands' / 'data'
w = json.loads((OUT / 'world.json').read_text()); m = np.load(DATA / 'maps.npz'); h = np.load(DATA / 'height.npy').astype(np.float64)
C = w['cell']; Hn, Wn = h.shape; slope, wash, jun, grass, sd = m['slope'], m['wash'], m['juniper'], m['grass'], m['sd']
size = np.asarray(Image.open(OUT / 'marks.png'))[..., 2] / 255.0
X = (np.arange(Wn) + .5) * C - Wn * C / 2; Z = (np.arange(Hn) + .5) * C - Hn * C / 2; XX, ZZ = np.meshgrid(X, Z)
def cell(x, z): return int(np.clip((z + Hn * C / 2) / C - .5, 0, Hn - 1).round()), int(np.clip((x + Wn * C / 2) / C - .5, 0, Wn - 1).round())
def yaw(dx, dz): return round(math.degrees(math.atan2(-dx, -dz)), 1)
def near(x, z, r0, r1): d = np.hypot(XX - x, ZZ - z); return (d >= r0) & (d <= r1)
def best(score, mask): s = np.where(mask, score, -1e9); j, k = np.unravel_index(np.argmax(s), s.shape); return float(X[k]), float(Z[j])
tr = np.array(w['trail']); mk = np.array(w['mark']); t0 = tr[0]; places = []
def add(name, x, z, y): places.append(dict(name=name, x=round(float(x), 1), z=round(float(z), 1), yaw=y))
seg = np.hypot(*np.diff(tr, axis=0).T); cum = np.concatenate([[0], np.cumsum(seg)])
def along(f): i = int(np.searchsorted(cum, f * cum[-1])); i = min(max(i, 1), len(tr) - 1); return tr[i], tr[min(i + 2, len(tr) - 1)] - tr[i - 1]
# 1 the foot of the green trail, looking up it
add('The foot of the green trail', t0[0], t0[1], yaw(*(tr[3] - t0)))
# 2 under the wall: gentle grass down in the basin with the most steep ground a few hundred metres off
steep = (slope > 30).astype(np.float32); ringk = cv2.GaussianBlur(steep, (0, 0), 30) - .6 * cv2.GaussianBlur(steep, (0, 0), 6); low = cv2.erode(h.astype(np.float32), np.ones((61, 61)))
x, z = best(ringk, (slope < 5) & (grass > .6) & near(-2760, -100, 0, 1500) & (h < 880) & (h - low < 30)); j, k = cell(x, z); gy, gx = np.gradient(cv2.GaussianBlur(steep, (0, 0), 25)); add('Under the wall', x, z, yaw(gx[j, k], gy[j, k]))
# 3 the creek: the biggest wash near the trail's foot, from its bank
big = (size > .55) & (wash > .9); d = ndi.distance_transform_edt(~big) * C
x, z = best(-np.hypot(XX - t0[0], ZZ - t0[1]), (d > 9) & (d < 14) & (slope < 8)); j, k = cell(x, z); dj, dk = np.gradient(d); add('The creek', x, z, yaw(-dk[j, k] + .6 * dj[j, k], -dj[j, k] - .6 * dk[j, k]))
# 4 the juniper draw: the thickest stand within reach, from its lower edge
jb = cv2.GaussianBlur(jun.astype(np.float32), (0, 0), 5); x, z = best(jb, near(t0[0], t0[1], 200, 2600) & (slope < 16)); j, k = cell(x, z); gy, gx = np.gradient(cv2.GaussianBlur(h.astype(np.float32), (0, 0), 6)); add('The juniper draw', x, z, yaw(gx[j, k], gy[j, k]))
# 5 the steep of the trail, looking on up
p, d_ = along(.80); add('The steep of the green trail', p[0], p[1], yaw(*d_))
# 6 the top of the trail, looking back over the basin
p = tr[-1]; add('The top of the green trail', p[0], p[1], yaw(*(tr[-6] - p)))
# 7 the level ground beside the mark on the plateau, looking out over the basin
add('The table, where the lights come', w['stage'][0], w['stage'][1], 38.0)
# 8 the open prairie west of the table, far from any wall, looking back at it
far = ndi.distance_transform_edt(slope < 22) * C; x, z = best(grass - np.abs(np.hypot(XX + 2900, ZZ + 200) - 1500) / 1500, (far > 300) & (slope < 4) & (XX < -3300) & (np.abs(XX) < Wn * C / 2 - 900) & (np.abs(ZZ) < 2400)); add('The open prairie', x, z, yaw(-2900 - x, -200 - z))
# 9 the pinnacles: a first guess, see 11_spires.py
add('The pinnacles', -2391., -168., -151.)
# 11 Deer Haven, picked by hand: in the wood under the cliff, with a deer trail to either side. 12 the edge of the table where it falls away most, looking out over the creek
add('Deer Haven', 1975., -150., 2.)
lz = np.load(DATA / 'land.npy').astype(np.float32); c2 = C / 4; nz, nx = lz.shape; s2 = np.load(DATA / 'relief.npz')['sd'].astype(np.float32); veg = cv2.GaussianBlur(np.load(DATA / 'water.npz')['veg'].astype(np.float32) / 255, (0, 0), 2.5); X2 = (np.arange(nx) + .5) * c2 - nx * c2 / 2; Z2 = (np.arange(nz) + .5) * c2 - nz * c2 / 2; top = (-99, 0, 0, 0); ok = (s2 > 1.2) & (s2 < 4.2) & (veg > .5) & (X2[None] > -3000) & (X2[None] < -2200) & (Z2[:, None] > -700) & (Z2[:, None] < 200)
for a in (30, 45, 60, 75):
    M = lambda r: lz - cv2.warpAffine(lz, np.float32([[1, 0, r * np.sin(np.radians(a)) / c2], [0, 1, -r * np.cos(np.radians(a)) / c2]]), (nx, nz), flags=cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP); f = [M(r) for r in (7, 20, 70, 160, -12)]; v = np.where(ok, np.minimum(f[0], 14) + np.minimum(f[1], 26) + .5 * np.minimum(f[2], 60) + .3 * np.minimum(f[3], 80) - 4 * np.abs(f[4]), -99); j, i = np.unravel_index(int(np.argmax(v)), v.shape)
    if v[j, i] > top[0]: top = (v[j, i], j, i, a, [round(float(q[j, i]), 1) for q in f])
add('The edge of the table', X2[top[2]], Z2[top[1]], -top[3]); print('from the edge it falls', top[4][:4], 'metres within 7, 20, 70 and 160')
w['places'] = places; (OUT / 'world.json').write_text(json.dumps(w, indent=1))
for i, p in enumerate(places): j, k = cell(p['x'], p['z']); print(i + 1, p, 'height %.0f ft, slope %.0f deg, grass %.2f, juniper %.2f' % (h[j, k] * 3.28084, slope[j, k], grass[j, k], jun[j, k]))
