"""The shape of the land, from the laser scan.   python3 _badlands/bake/02_relief.py [x z OUT.jpg]      after 00_air fetch, 00_air and 01
Until December 27, 2026 the ground came from elevation data with a height every 10 m, and the walls of the table were smooth slopes in it. The U.S. Geological Survey has flown the whole area
with a laser (3DEP, SD_Southwest_NRCS 2018 to 2020, a height every metre, the plants taken away; public domain): every flute, every gully and the slumped blocks of Deer Haven are in it.
Three things are done to it here. The cliffs, which any grid leans outward, are drawn in under their edges, round the tables, above Deer Haven and wherever level ground ends over a drop. The trails are found, each
the way that costs an animal least over this ground, and worn into it as a narrow shelf. And where the lights come down the ground is evened. Writes into _badlands/data:
  height.npy   metres, 8 m grid (what the other steps and the page start from)
  relief.npy   metres, 2 m grid: the land
  relief.npz   how far it is to the edge of a table, and which grass is a table
  trails.json  the trails, and the crest of the cliff above Deer Haven (kept in the repository)"""
import json, pathlib, sys, time
import numpy as np, cv2
from PIL import Image
import ways
ROOT = pathlib.Path(__file__).resolve().parents[2]; DATA = ROOT / '_badlands' / 'data'; F = 4; C8, C = 8., 2.; t0 = time.time(); say = lambda *a: print(*a, '%.0f s' % (time.time() - t0), flush=True); REACH = 12.; STAGE = (-1996., 924.)
def smooth(x, a, b): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def up(a):              # the same cubic sums as fineUp() on the page
    def ax(a):
        n = a.shape[-1]; out = np.empty(a.shape[:-1] + (n * F,), np.float32); idx = np.arange(n); g = lambda k: a[..., np.clip(idx + k, 0, n - 1)]
        for s in range(F):
            u = (s + .5) / F - .5; o = 0
            if u < 0: u += 1; o = -1
            w = (((-.5 * u + 1) * u - .5) * u, (1.5 * u - 2.5) * u * u + 1, ((-1.5 * u + 2) * u + .5) * u, (.5 * u - .5) * u * u); out[..., s::F] = sum(np.float32(w[k]) * g(o + k - 1) for k in range(4))
        return out
    return ax(ax(a).swapaxes(-1, -2)).swapaxes(-1, -2)
blur = lambda a, s: cv2.GaussianBlur(a, (0, 0), s)
def grad(h): gz, gx = np.gradient(h, C); return gx.astype(np.float32), gz.astype(np.float32)

def sheer(h, free, seed=9):
    """the cliffs. Where level ground ends over a drop, the wall below it is drawn in under the edge: it keeps every flute that the scan has, but falls in 6 m as far as the scan falls in 17, and is upright at the top.
    A grid of 2 m, and before it one of 1 m averaged by the survey, leans every cliff outward; who has stood there knows them as walls. Gives back the land, the level ground above such edges, how far each spot is from the edge, and how far
    the ground falls at the edge that is nearest"""
    nz, nx = h.shape; gx, gz = grad(blur(h, .5)); disc = lambda m: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (int(m / C) * 2 + 1,) * 2); t = cv2.morphologyEx((np.hypot(gx, gz) < .36).astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)); n, lab, st, _ = cv2.connectedComponentsWithStats(t, connectivity=4); t = (t > 0) & (st[lab, cv2.CC_STAT_AREA] > 150)
    fall = h - cv2.erode(blur(h, .6), disc(16)); lip = t & (fall > 6); far, lb = cv2.distanceTransformWithLabels((~lip).astype(np.uint8), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL); far *= C; ys, xs = np.nonzero(lip); near = np.zeros(lb.max() + 1, np.int64); near[lb[ys, xs]] = ys * nx + xs; idx = near[lb]; ny, nx_ = (idx // nx).astype(np.float32), (idx % nx).astype(np.float32); zt = h.ravel()[idx]; F_ = blur(fall.astype(np.float32), 1.).ravel()[idx]
    r = np.random.default_rng(seed); w = blur(r.standard_normal(h.shape).astype(np.float32), 8); w = np.clip(1. + .17 * w / w.std(), .55, 1.3).ravel()[idx]; yy, xx = np.mgrid[0:nz, 0:nx].astype(np.float32); out = np.maximum(np.hypot(yy - ny, xx - nx_) * C, 1e-3)
    q = 11. * w * smooth(F_, 6, 12) * smooth(out, 1, 6) * (1 - smooth(out, 16, 95)) / out * smooth(zt - h - .12 * out, -.1, .6) * free * (out > .5); m = smooth(out, 7, 20); D = []
    for v in ((xx - nx_) * q, (yy - ny) * q): v = v.astype(np.float32); D.append(v + (blur(v, 5) - v) * m)          # further off the shift changes slowly, or there would be a seam wherever the next edge takes over
    g = cv2.remap(h, xx + D[0].astype(np.float32), yy + D[1].astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE); return np.minimum(g, h).astype(np.float32), t & (cv2.distanceTransform((~lip).astype(np.uint8), cv2.DIST_L2, 3) * C < 60), out, F_

# ---- the trails. Each is given by a few spots; between them the way is found that costs an animal least over the real ground (ways.py), and there it has worn a level path into the slope
GREEN = [(-2540, -930), (-2506, -786), (-2428, -644), (-2304, -522), (-2171, -400), (-2102, -280), (-2098, -148), (-2109, -2), (-2086, 106), (-2064, 206), (-2120, 292), (-2200, 316), (-2262, 316), (-2316, 306)]          # Damon's green line, taken from route.json, without the place where the pen slipped
SPINE = [(-2316, 306), (-2290, 372), (-2214, 444), (-2176, 532), (-2150, 610), (-2136, 690), (-2108, 756), (-2064, 822), (-2046, 870), (-2012, 908)]
# Deer Haven: up from the wash in the south through the wood, and over the cliff in two places only. haven3 joins the two through the wood; haven4 goes on under the cliff to where the deer lie, and ends there
HAVEN = [(1776, 330), (1905, 150), (1984, 20), (1990, -100), (2052, -206), (2110, -282), (2190, -300)], [(1794, 240), (1730, 90), (1690, -90), (1600, -186), (1562, -236), (1500, -330)], [(1660, -178), (1700, -262), (1800, -196), (1900, -130), (1990, -100)], [(1990, -100), (2120, -120), (2250, -60), (2372, 20), (2420, 96)]
# the cliff above it, from its west end to its east end: its crest is looked for within 26 m of this line
ARC = [(1239, -110), (1262, -165), (1300, -205), (1394, -245), (1500, -255), (1564, -272), (1644, -330), (1724, -332), (1814, -272), (1884, -200), (1984, -205), (2124, -228), (2264, -155), (2374, -92), (2464, 22), (2524, 62)]

def window(pts, m, shape):
    P = np.array(pts, float); nz, nx = shape; i0, i1 = int((P[:, 0].min() - m + nx * C / 2) / C), int((P[:, 0].max() + m + nx * C / 2) / C); j0, j1 = int((P[:, 1].min() - m + nz * C / 2) / C), int((P[:, 1].max() + m + nz * C / 2) / C); return np.s_[max(j0, 0):min(j1, nz), max(i0, 0):min(i1, nx)], max(i0, 0) * C - nx * C / 2, max(j0, 0) * C - nz * C / 2
def cells(pts, x0, z0): return [(int((z - z0) / C), int((x - x0) / C)) for x, z in pts]
def trail(h, pts, wide, seed, soft=.20, hard=.46):
    """a line of points 3 m apart, x and z"""
    s, x0, z0 = window(pts, wide + 30, h.shape); a = blur(h[s], 1.2); r = np.random.default_rng(seed); n = blur(r.standard_normal(a.shape).astype(np.float32), 6); cost = np.exp(.35 * n / n.std()).astype(np.float32); band = np.zeros(a.shape, np.uint8); P = cells(pts, x0, z0)
    for p, q in zip(P[:-1], P[1:]): cv2.line(band, p[::-1], q[::-1], 1, max(1, int(wide / C) * 2))
    cost[band == 0] = np.inf; w = [ways.way(a, cost, C, p, q, soft, hard)[0] for p, q in zip(P[:-1], P[1:])]; e = ways.eased(np.concatenate([w[0]] + [q[1:] for q in w[1:]]) * C + C / 2, 3, 6); return np.stack([e[:, 1] + x0, e[:, 0] + z0], 1)
def crest(h, pts, wide=26):
    s, x0, z0 = window(pts, wide + 30, h.shape); a = blur(h[s], 1.8); c = -cv2.Laplacian(a, cv2.CV_32F) / 4; band = np.zeros(a.shape, np.uint8); P = cells(pts, x0, z0)
    for p, q in zip(P[:-1], P[1:]): cv2.line(band, p[::-1], q[::-1], 1, int(wide))
    def top(p): y, x = p; w = np.where(band, c, -9)[y - 9:y + 10, x - 9:x + 10]; i = np.unravel_index(int(np.argmax(w)), w.shape); return (y - 9 + i[0], x - 9 + i[1])
    cost = np.where(band > 0, np.exp(np.clip(-c / .09, -4, 4)) + .12, np.inf); out = [np.array([top(P[0])])]
    for q in P[1:]: out.append(ways.way(np.zeros_like(a), cost, C, tuple(out[-1][-1]), top(q))[0][1:])
    e = ways.eased(np.concatenate(out) * C + C / 2, 5, 2); return np.stack([e[:, 1] + x0, e[:, 0] + z0], 1)
def lines(L, shape):
    """metres to the nearest of some lines, to 60"""
    m = np.ones(shape, np.uint8); cv2.polylines(m, [np.int32(np.round(np.stack([(l[:, 0] + shape[1] * C / 2) / C - .5, (l[:, 1] + shape[0] * C / 2) / C - .5], 1) * 16)) for l in L], False, 0, 1, cv2.LINE_8, 4); return cv2.distanceTransform(m, cv2.DIST_L2, 5) * C
def worn(h, before, L):
    """each trail is a narrow shelf in the slope: level across, and nowhere steeper along than an animal likes"""
    g = h.copy()
    for l in L:
        at = lambda a: cv2.remap(a, np.float32((l[:, 0] + h.shape[1] * C / 2) / C - .5)[None], np.float32((l[:, 1] + h.shape[0] * C / 2) / C - .5)[None], cv2.INTER_LINEAR)[0]; p = at(before).astype(np.float64); st = np.hypot(*np.diff(l, axis=0).T); q = cv2.GaussianBlur(p[:, None], (0, 0), 2.2)[:, 0]; q[0], q[-1] = p[0], p[-1]
        for _ in range(4000):              # too steep a piece is shared out among its neighbours
            d = np.diff(q); over = np.abs(d) - .44 * st; m = over > 1e-3
            if not m.any(): break
            c = np.where(m, np.sign(d) * over * .5, 0); q[:-1] += c * .5; q[1:] -= c * .5
        s, x0, z0 = window(l, 14, h.shape); a = g[s]; P = np.stack([(l[:, 0] - x0) / C - .5, (l[:, 1] - z0) / C - .5], 1); yy, xx = np.mgrid[0:a.shape[0], 0:a.shape[1]]; best = np.full(a.shape, 1e9); hh = np.zeros(a.shape)
        for (ax, ay), (bx, by), ha, hb in zip(P[:-1], P[1:], q[:-1], q[1:]):
            j0, j1, i0, i1 = int(max(0, min(ay, by) - 5)), int(min(a.shape[0], max(ay, by) + 6)), int(max(0, min(ax, bx) - 5)), int(min(a.shape[1], max(ax, bx) + 6)); u, v = xx[j0:j1, i0:i1] - ax, yy[j0:j1, i0:i1] - ay; ex, ey = bx - ax, by - ay; t = np.clip((u * ex + v * ey) / max(ex * ex + ey * ey, 1e-9), 0, 1); d = np.hypot(u - t * ex, v - t * ey) * C; b = best[j0:j1, i0:i1]; m = d < b; b[m] = d[m]; hh[j0:j1, i0:i1][m] = (ha + (hb - ha) * t)[m]
        w = smooth(best, 6.0, 1.3); g[s] = (a * (1 - w) + hh * w).astype(np.float32); d = np.abs(np.diff(q)) / st; print('  a trail of %4.0f m, %.0f to %.0f m high, steepest %.0f degrees' % (st.sum(), q.min(), q.max(), np.degrees(np.arctan(d.max()))))
    return g

def scan():
    """the laser scan, averaged from 1 m to the 2 m grid"""
    G = json.loads((DATA / 'grid.json').read_text()); nx, nz = int(G['w'] * F), int(G['h'] * F); h = np.zeros((nz + 1024, nx), np.float32)
    for j in range(8):
        for i in range(12): h[j * 512:j * 512 + 512, i * 512:i * 512 + 512] = cv2.resize(np.asarray(Image.open(DATA / 'lidar' / f'{i}_{j}.tif')).astype(np.float32), (512, 512), interpolation=cv2.INTER_AREA)
    h = h[:nz]; assert h.min() > 700 and h.max() < 1100, (h.min(), h.max()); return h

if __name__ == '__main__':
    air = np.load(DATA / 'air.npz'); dem = scan(); nz, nx = dem.shape; X = ((np.arange(nx) + .5) * C - nx * C / 2).astype(np.float32); Z = ((np.arange(nz) + .5) * C - nz * C / 2).astype(np.float32); f = lambda k: air[k].astype(np.float32) / 255; sod, green, tree = f('sod'), f('green'), f('tree'); h = dem; say('read, %.0f to %.0f m' % (h.min(), h.max()))
    # where the lights come down the ground is even
    q = np.hypot(X[None] - STAGE[0], Z[:, None] - STAGE[1]); w = smooth(q, 92, 52).astype(np.float32); h = h * (1 - w) + blur(dem, 9) * w; h0 = h
    L = [trail(h, GREEN, 40, 1), trail(h, SPINE, 26, 2)] + [trail(h, q, 60, 3 + i) for i, q in enumerate(HAVEN)]; dt = lines(L, h.shape); say('trails'); free = smooth(dt, 4, 15).astype(np.float32)
    h, table, out, fl = sheer(h, free); say('cliffs'); arc = crest(h0, ARC); h = worn(h, h0, L); say('trails worn in')
    # the 8 m grid that carries it, fitted so that on even ground nothing is left over for the fine one
    gx, gz = grad(blur(h, 1.5)); w = 1 / (.02 + gx * gx + gz * gz); c = lambda a: a.reshape(nz // F, F, nx // F, F).mean((1, 3)); q = c(h * w) / c(w)
    for k in range(6): q += c((h - up(q)) * w) / c(w) * .9
    d = h - up(q); print('left for the 2 m grid: %.2f m on average, on even ground %.2f, at most %.1f' % (np.abs(d).mean(), np.abs(d)[w > 20].mean(), np.abs(d).max())); np.save(DATA / 'relief.npy', h.astype(np.float32)); np.save(DATA / 'height.npy', q.astype(np.float32))
    # how far it is to the edge of a table that ends in a cliff: more than nothing on it, less beside it
    t = table; edge = cv2.distanceTransform((~t).astype(np.uint8), cv2.DIST_L2, 5) * C; inn = cv2.distanceTransform(t.astype(np.uint8), cv2.DIST_L2, 5) * C; sd = np.where(t, inn - 1, 1 - edge); sd = np.where((fl > 7) & (out < 45), sd, np.where(t, 40, -40)); np.savez_compressed(DATA / 'relief.npz', sd=np.clip(sd, -40, 40).astype(np.float16), table=table, wall=(255 * smooth(fl, 6, 10) * smooth(out, 12, 6) * (~table)).astype(np.uint8))
    (DATA / 'trails.json').write_text(json.dumps(dict(green=np.round(L[0], 1).tolist(), spine=np.round(L[1], 1).tolist(), haven=[np.round(q, 1).tolist() for q in L[2:]], cliff=np.round(arc[::2], 1).tolist()))); say('done')
    if len(sys.argv) > 3:
        x, z = float(sys.argv[1]), float(sys.argv[2]); i, j = int((x + nx * C / 2) / C), int((z + nz * C / 2) / C); s = np.s_[max(0, j - 350):j + 350, max(0, i - 500):i + 500]; out = []
        for a in (dem[s], h[s]): gx, gz = grad(a); out.append(np.clip((-gx * -.68 + .62 - gz * -.39) / np.sqrt(1 + gx * gx + gz * gz) * 235 + 20, 0, 255).astype(np.uint8))
        out[1][dt[s] < 1.5] = 255; Image.fromarray(np.vstack(out)).save(sys.argv[3], quality=90)
