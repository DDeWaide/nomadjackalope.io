"""Elevation tiles -> height grids.   python3 _badlands/bake/01_dem.py
Reads the Terrain Tiles (terrarium PNG, zoom 14 and 11) kept in _badlands/data/tiles and writes, in _badlands/data:
  measured.npy float32 metres, 8 m grid, UTM zone 13N (NAD83), row 0 = north (since the laser scan, 02_relief.py, only 02_route.py still reads it)
  far.npy      float32 metres, 64 m grid around the same centre
  grid.json    where the grids lie
The tiles are public: Mapzen/AWS Terrain Tiles, here built from USGS 3DEP elevation."""
import json, math, pathlib, sys
import numpy as np, cv2
from PIL import Image
from pyproj import Transformer
HERE = pathlib.Path(__file__).resolve().parents[1]; DATA = HERE / 'data'; TILES = DATA / 'tiles'
Z, X0, X1, Y0, Y1 = 14, 3534, 3541, 5965, 5969          # the ground itself
FZ, FX0, FX1, FY0, FY1 = 11, 441, 443, 745, 746         # the far land round it
CELL, W, H = 8.0, 1536, 960                              # 12,288 m by 7,680 m
E0 = 714400.0
FCELL, FW, FH = 64.0, 400, 400

def tile(z, x, y):
    a = np.asarray(Image.open(TILES / f'{z}_{x}_{y}.png').convert('RGB')).astype(np.float64)
    assert a.shape == (256, 256, 3), (z, x, y, a.shape)
    return a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768

def mosaic(z, x0, x1, y0, y1):
    m = np.zeros(((y1 - y0 + 1) * 256, (x1 - x0 + 1) * 256))
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            m[(y - y0) * 256:(y - y0 + 1) * 256, (x - x0) * 256:(x - x0 + 1) * 256] = tile(z, x, y)
    return m

def seams(m, name):
    """a tile filed under the wrong name shows as a cliff along its edge: the step across the edge is set against the steps just beside it"""
    bad = []; worst = 0
    for c in range(256, m.shape[1], 256):
        for r in range(0, m.shape[0], 256):
            s = np.median(np.abs(m[r:r + 256, c] - m[r:r + 256, c - 1])); near = max(np.median(np.abs(m[r:r + 256, c - 1] - m[r:r + 256, c - 2])), np.median(np.abs(m[r:r + 256, c + 1] - m[r:r + 256, c])))
            worst = max(worst, s / (near + .3))
            if s > 3 * near + .5: bad.append(('col', c // 256, r // 256, round(float(s), 1), round(float(near), 1)))
    for r in range(256, m.shape[0], 256):
        for c in range(0, m.shape[1], 256):
            s = np.median(np.abs(m[r, c:c + 256] - m[r - 1, c:c + 256])); near = max(np.median(np.abs(m[r - 1, c:c + 256] - m[r - 2, c:c + 256])), np.median(np.abs(m[r + 1, c:c + 256] - m[r, c:c + 256])))
            worst = max(worst, s / (near + .3))
            if s > 3 * near + .5: bad.append(('row', r // 256, c // 256, round(float(s), 1), round(float(near), 1)))
    print(f'{name}: {m.shape[1]}x{m.shape[0]} px, {m.min():.1f} to {m.max():.1f} m, worst seam {worst:.2f} times its neighbours, bad seams: {bad or "none"}')
    return not bad

to_ll = Transformer.from_crs(26913, 4326, always_xy=True); to_utm = Transformer.from_crs(4326, 26913, always_xy=True)

def sample(m, z, x0, y0, E, N):
    lon, lat = to_ll.transform(E, N); n = 256 * 2 ** z
    gx = (lon + 180) / 360 * n; gy = (1 - np.arcsinh(np.tan(np.radians(lat))) / math.pi) / 2 * n
    mx = (gx - x0 * 256 - .5).astype(np.float32); my = (gy - y0 * 256 - .5).astype(np.float32)
    assert mx.min() >= 0 and my.min() >= 0 and mx.max() <= m.shape[1] - 1 and my.max() <= m.shape[0] - 1, 'grid leaves the tiles: ' + str((mx.min(), mx.max(), my.min(), my.max(), m.shape))
    return cv2.remap(m.astype(np.float32), mx, my, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)

m = mosaic(Z, X0, X1, Y0, Y1); f = mosaic(FZ, FX0, FX1, FY0, FY1)
ok = seams(m, 'ground') & seams(f, 'far land')
if not ok: sys.exit('a tile is in the wrong place')
# the top edge of the Quinn Table SE sheet is latitude 43.875; the grid starts 200 m north of it
_, ntop = to_utm.transform(-102.29, 43.875); N1 = round(ntop + 200, -1)
E = E0 + (np.arange(W) + .5) * CELL; N = N1 - (np.arange(H) + .5) * CELL
EE, NN = np.meshgrid(E, N); h = sample(m, Z, X0, Y0, EE, NN)
ec, nc = E0 + W * CELL / 2, N1 - H * CELL / 2; FE0, FN1 = ec - FW * FCELL / 2, nc + FH * FCELL / 2
FE = FE0 + (np.arange(FW) + .5) * FCELL; FN = FN1 - (np.arange(FH) + .5) * FCELL
FEE, FNN = np.meshgrid(FE, FN); far = sample(f, FZ, FX0, FY0, FEE, FNN)
np.save(DATA / 'measured.npy', h); np.save(DATA / 'far.npy', far)
grid = dict(crs='EPSG:26913', cell=CELL, w=W, h=H, e0=E0, n1=N1, far_cell=FCELL, far_w=FW, far_h=FH, far_e0=FE0, far_n1=FN1,
            min=round(float(h.min()), 2), max=round(float(h.max()), 2), sheet_top_n=round(ntop, 1),
            source='Terrain Tiles (Mapzen, hosted by AWS Open Data), zoom 14 and 11; in the United States built from USGS 3DEP elevation')
(DATA / 'grid.json').write_text(json.dumps(grid, indent=1))
print('grid', json.dumps(grid)[:400])
print('height %.1f to %.1f m (%.0f to %.0f ft), far %.1f to %.1f m' % (h.min(), h.max(), h.min() * 3.28084, h.max() * 3.28084, far.min(), far.max()))
if len(sys.argv) > 1:   # a shaded picture to look at
    gy, gx = np.gradient(h, CELL); sun = np.array([-.6, -.6, .53]); nrm = np.dstack([-gx, gy, np.ones_like(h)]); nrm /= np.linalg.norm(nrm, axis=2, keepdims=True)
    sh = np.clip((nrm * sun).sum(2), 0, 1); t = (h - h.min()) / (h.max() - h.min())
    img = np.dstack([sh * (150 + 90 * t), sh * (140 + 80 * t), sh * (120 + 60 * t)]).clip(0, 255).astype(np.uint8)
    Image.fromarray(img).save(sys.argv[1], quality=88); print('picture', sys.argv[1])
