"""The real land from above.   python3 _badlands/bake/00_air.py fetch         then   python3 _badlands/bake/00_air.py [PREVIEW.jpg]     after 01
fetch  the aerial pictures of the U.S. Geological Survey (National Map, NAIP Plus; public domain), 96 of 1,024 m by 1,024 m at a metre to the point, red, green,
       blue and near infrared, into _badlands/data/air (400 MB), and its laser scan of the ground (3DEP, a height every metre) into _badlands/data/lidar (260 MB). Neither is ever
       committed. What is there already is kept. A workspace must be allowed to reach imagery.nationalmap.gov and elevation.nationalmap.gov
then   what each spot is. White is clay, brown is grass, dark and blue is shadow, dark and green is a juniper. Writes into _badlands/data:
  air.npz     on a 2 m grid, 0 to 255: light (how bright), sod, green (what grows and is no tree), dark (shadow), tree, road
  crowns.npy  every single tree: x, z (metres from the middle of the map), radius of its crown, how sure
Until December 27, 2026 junipers and grass were placed by a rule, and Deer Haven, the thickest wood of the whole place, was simply not there."""
import json, pathlib, subprocess, sys, time, urllib.parse
import numpy as np, cv2
from PIL import Image
ROOT = pathlib.Path(__file__).resolve().parents[2]; DATA = ROOT / '_badlands' / 'data'; AIR = DATA / 'air'; G = json.loads((DATA / 'grid.json').read_text()); S = 1024; NI, NJ = 12, 8; W, H = int(G['w'] * G['cell']), int(G['h'] * G['cell'])
WOODS = [(1280, -330, 2480, 150), (-2250, 10, -2050, 480), (1900, -3450, 2400, -2950), (1827, -235, 1890, -105), (-2245, 60, -2210, 260), (-2268, 260, -2225, 345)]                    # x0, z0, x1, z1: here every green spot is a juniper
OPEN = [(-1200, 1700, 0, 3400), (2400, 1000, 3800, 3300), (-4000, -3800, -2000, -3300), (4600, -3000, 5900, 0), (-5900, -1200, -4300, 1200)]                                             # and here none is, or hardly one: grass, sagebrush, the green edges of pans
def judged(C, whole):
    """a bush, or the edge of a pan, is as dark and as green as a juniper, but it throws no shadow and is not dark all round. A forest of small decisions learns the difference from places where it is known, then the neighbours are asked too"""
    from scipy.spatial import cKDTree
    from sklearn.ensemble import ExtraTreesClassifier
    q = cv2.GaussianBlur(whole, (0, 0), .8); x, z, r = C[:, 0] + W / 2 - .5, C[:, 1] + H / 2 - .5, C[:, 2]; west = C[:, 0] < SEAM; az = np.radians(np.where(west, 98, 250)); ux, uz = -np.sin(az), np.cos(az); off = np.where(west, 13, 0)
    at = lambda dx, dz: q[np.clip(np.round(z + dz).astype(int), 0, q.shape[0] - 1), np.clip(np.round(x + dx).astype(int), 0, W - 1)].astype(np.float32)
    def four(p): V = p[:, :3].mean(1); return [V - off, p[:, 3], (p[:, 1] - p[:, 2]) / (V + 1), (p[:, 1] - p[:, 0]) / (V + 1), (p[:, 3] - p[:, 0]) / (p[:, 3] + p[:, 0] + 1)]
    mid = four(at(0, 0)); f = mid + [r, C[:, 3]]
    for d in (1.5, 3., 6.):
        g = [four(at(np.cos(k) * (r + d), np.sin(k) * (r + d))) for k in np.arange(0, 6.28, .449)]; v = np.sort(np.array([a[0] for a in g]) - mid[0], 0); f += [v[k] for k in (0, 2, 5, 8, 11, 13)] + [np.median([a[k] for a in g], 0) for k in (1, 2, 4)]
    for d in (-1., -.5, .5, 1.): f += [a - b for a, b in zip(four(at(ux * r * d, uz * r * d)), mid)]
    for d in (1.5, 3., 4.5): f += [a - b for a, b in zip(four(at(ux * (r + d), uz * (r + d))), mid)] + [a - b for a, b in zip(four(at(-ux * (r + d), -uz * (r + d))), mid)]
    f = np.stack(f, 1); inside = lambda B: np.any([(C[:, 0] > a) & (C[:, 0] < c) & (C[:, 1] > b) & (C[:, 1] < d) for a, b, c, d in B], 0); yes, no = inside(WOODS), inside(OPEN); known = yes | no
    m = ExtraTreesClassifier(300, min_samples_leaf=4, class_weight='balanced', oob_score=True, bootstrap=True, random_state=7, n_jobs=2).fit(f[known], yes[known]); p = m.predict_proba(f)[:, 1]; p[known] = m.oob_decision_function_[:, 1]; print('told apart: %.0f%% of the junipers and %.0f%% of the bushes, each by itself' % (100 * (p[yes] > .5).mean(), 100 * (p[no] < .5).mean()))
    l = np.log(np.clip(p, .03, .97) / np.clip(1 - p, .03, .97)); t = cKDTree(C[:, :2]); m = np.array([l[k].mean() if len(k) > 3 else -.6 for k in t.query_ball_point(C[:, :2], 40)]); return C[l + 1.2 * m > .25]

SITE = dict(air='https://imagery.nationalmap.gov/arcgis/rest/services/USGSNAIPPlus/ImageServer/exportImage?', lidar='https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer/exportImage?')

def fetch():
    from concurrent.futures import ThreadPoolExecutor
    def one(a):
        kind, i, j = a; f = DATA / kind / f'{i}_{j}.tif'; f.parent.mkdir(exist_ok=True)
        if f.exists() and f.stat().st_size > 200000: return a, 'kept'
        x, n = G['e0'] + i * S, G['n1'] - j * S; u = SITE[kind] + urllib.parse.urlencode(dict(bbox=f'{x},{n - S},{x + S},{n}', bboxSR=26913, imageSR=26913, size=f'{S},{S}', format='tiff', pixelType='U8' if kind == 'air' else 'F32', compression='LZ77', interpolation='RSP_BilinearInterpolation', f='image'))
        for k in range(4):
            r = subprocess.run(['curl', '-s', '-m', '120', '-o', str(f), '-w', '%{http_code} %{content_type}', u], capture_output=True, text=True).stdout
            if r.startswith('200') and 'tif' in r: return a, r
            f.unlink(missing_ok=True); time.sleep(3 + 5 * k)
        return a, 'FAILED ' + r
    with ThreadPoolExecutor(3) as p:
        for r in p.map(one, [(k, i, j) for k in SITE for j in range(NJ) for i in range(NI)]): print(*r, flush=True)

def smooth(x, a, b): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
SEAM = 1280            # west of this the pictures were taken in the morning, east of it in the afternoon of another day, and with deeper darks
def classes(im, x0=9e9):
    """im: red, green, blue, near infrared; x0: how far east its left edge is. Each answer from 0 to 1. Green grass is even, a wood is not: a tree must be darker than what is round it"""
    R, G_, B, N = [im[..., k].astype(np.float32) for k in range(4)]; V = (R + G_ + B) / 3; nd = (N - R) / (N + R + 1); gb = (G_ - B) / (V + 1); gr = (G_ - R) / (V + 1); Va = V - 13 * smooth(x0 + np.arange(V.shape[1], dtype=np.float32), SEAM + 30, SEAM - 30)
    m = cv2.GaussianBlur(V, (0, 0), 3); sd = np.sqrt(np.maximum(cv2.GaussianBlur(V * V, (0, 0), 3) - m * m, 0)); tree = smooth(Va, 107, 87) * smooth(nd, -.21, -.07) * smooth(gb, -.22, -.12) * smooth(gr, -.07, -.03) * smooth(sd, 4.5, 8.5)
    dark = smooth(gb, -.06, -.14) * smooth(V, 150, 125) * (1 - tree); green = smooth(nd, -.12, -.04) * smooth(V, 175, 155) * (1 - tree)
    sod = smooth(V, 174, 156) * smooth(gr, -.008, -.032) * smooth(gb, -.09, -.05) * smooth(nd, -.36, -.28) * (1 - tree)
    return V, sod, green, dark, tree
def crowns(V, tree):
    """a crown is lit on its sunny side and dark in the gap beside it: a blob filter on what is green finds the middle of each"""
    m = (cv2.GaussianBlur(tree, (0, 0), .6) > .42).astype(np.uint8); n, lab, st, _ = cv2.connectedComponentsWithStats(m, connectivity=4); m = (m > 0) & (st[lab, cv2.CC_STAT_AREA] >= 5); D = cv2.distanceTransform(m.astype(np.uint8), cv2.DIST_L2, 5)
    g = np.where(m, np.clip((V - 45) / 60, 0, 1) * .5 + .5, 0).astype(np.float32); best = np.full(V.shape, -1., np.float32); rad = np.zeros_like(best)
    for s in (1.2, 1.7, 2.3, 3.0): L = -s * s * cv2.Laplacian(cv2.GaussianBlur(g, (0, 0), s), cv2.CV_32F); q = L > best; best[q] = L[q]; rad[q] = s * 1.414
    score = best + .03 * np.minimum(D, 4); score[~m] = -1; ys, xs = np.nonzero((score >= cv2.dilate(score, np.ones((3, 3), np.float32))) & (score > .06)); o = np.argsort(-score[ys, xs]); occ = np.zeros(V.shape, bool); out = []
    for y, x in zip(ys[o], xs[o]):
        if occ[y, x]: continue
        r = float(np.clip(max(rad[y, x], min(D[y, x], 3.4)), 1.0, 4.2)); q = max(1, r * .82); a = int(np.ceil(q)); y0, y1, x0, x1 = max(0, y - a), min(V.shape[0], y + a + 1), max(0, x - a), min(V.shape[1], x + a + 1); yy, xx = np.mgrid[y0:y1, x0:x1]; occ[y0:y1, x0:x1] |= (yy - y) ** 2 + (xx - x) ** 2 <= q * q; out.append((x, y, r, float(score[y, x])))
    return np.array(out, np.float32).reshape(-1, 4)

# what people have built south of the park, somebody's home among it, is none of our business: there it is prairie
MADE = [[(-745, 3405), (-205, 3405), (-185, 3560), (-15, 3565), (-15, 3840), (-660, 3840)], [(885, 1885), (1310, 1885), (1310, 2240), (885, 2240)], [(1275, 1930), (1650, 1930), (1650, 2345), (1275, 2345)], [(735, 1880), (890, 1880), (890, 1990), (735, 1990)], [(1300, 2505), (1465, 2505), (1465, 2645), (1300, 2645)], [(1540, 2695), (1760, 2695), (1760, 2965), (1540, 2965)]]
TRACKS = [[(1390, 2215), (1502, 2320), (1517, 3100), (1547, 3700), (1550, 3840)], [(400, 2098), (775, 2090)], [(-2100, 2338), (-1470, 2326)], [(400, 2265), (1290, 2215)], [(480, 3090), (720, 3840)], [(4735, 900), (4742, 3840)]]
ROAD = [(1290, -3835), (1323, -3640), (1622, -3440), (1890, -3106), (2122, -2907), (2422, -2540), (2722, -2240), (2822, -1907), (2956, -1640), (3622, -740), (3990, -640), (4122, -407), (4456, -374), (4890, -407), (4956, -707), (5190, -807), (5356, -507), (5490, -74), (6138, 226)]
def road(whole):
    import heapq
    q = cv2.resize(whole[:H], (W // 2, H // 2), interpolation=cv2.INTER_AREA).astype(np.float32); R, G_, B, N = [q[..., k] for k in range(4)]; V = (R + G_ + B) / 3 + 1; cost = .08 + np.clip(np.abs(V - 128) / 32 - .3, 0, 2) + np.clip(np.abs((G_ - B) / V + .07) * 9 - .25, 0, 1.5) + np.clip(np.abs((G_ - R) / V + .08) * 7 - .25, 0, 1.5) + np.clip(((N - R) / (N + R + 1) + .28) * 4, 0, 1.5)
    P = [(int((z + H / 2) / 2), int((x + W / 2) / 2)) for x, z in ROAD]; band = np.zeros(V.shape, np.uint8)
    for a, b in zip(P[:-1], P[1:]): cv2.line(band, a[::-1], b[::-1], 1, 90)
    way = []
    for a, b in zip(P[:-1], P[1:]):          # to the best spot near the next one, not to the spot itself
        y, x = b; w = cost[max(0, y - 14):y + 15, max(0, x - 14):x + 15]; w = cv2.GaussianBlur(w, (0, 0), 1.5); k = np.unravel_index(int(np.argmin(w)), w.shape); b = (max(0, y - 14) + k[0], max(0, x - 14) + k[1]); a = way[-1] if way else a; best = {a: 0.}; came = {}; pq = [(0., a)]
        while pq:
            d, c = heapq.heappop(pq)
            if c == b: break
            if d > best[c]: continue
            for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1), (-1, -1), (-1, 1), (1, -1), (1, 1)):
                e = (c[0] + dy, c[1] + dx)
                if not (0 <= e[0] < V.shape[0] and 0 <= e[1] < V.shape[1]) or not band[e]: continue
                f = d + float(cost[e]) * (1.414 if dy and dx else 1)
                if f < best.get(e, 1e18): best[e] = f; came[e] = c; heapq.heappush(pq, (f, e))
        t = [b]
        while t[-1] != a: t.append(came[t[-1]])
        way += t[::-1]
    m = np.zeros(V.shape, np.uint8); cv2.polylines(m, [np.array([(x, y) for y, x in way], np.int32)], False, 255, 7); return m

if __name__ == '__main__':
    if sys.argv[1:2] == ['fetch']: fetch(); sys.exit()
    t0 = time.time(); names = ('light', 'sod', 'green', 'dark', 'tree'); HH = NJ * S; out = {k: np.zeros((HH // 2, W // 2), np.uint8) for k in names}; C = []; M = 24         # tile by tile, with a margin of its neighbours. The last row reaches beyond the map
    whole = np.zeros((HH, W, 4), np.uint8)
    for j in range(NJ):
        for i in range(NI):
            q = AIR / f'{i}_{j}.tif'
            if q.exists(): whole[j * S:j * S + S, i * S:i * S + S] = np.asarray(Image.open(q))
            else: whole[j * S:j * S + S, i * S:i * S + S] = (135, 125, 125, 95); print('missing', i, j, '(taken for grass)')
    hole = (whole[..., 3] == 0) & (whole[..., 0] > 100); whole[..., 3][hole] = (whole[..., 0][hole] * .71).astype(np.uint8)            # one block of the infrared is missing at the source
    for j in range(NJ):
        for i in range(NI):
            y0, y1, x0, x1 = max(0, j * S - M), min(HH, j * S + S + M), max(0, i * S - M), min(W, i * S + S + M); V, *q = classes(whole[y0:y1, x0:x1], x0 - W / 2); q = dict(zip(names, (V / 255, *q)))
            for k in names: a = cv2.resize(q[k][j * S - y0:j * S - y0 + S, i * S - x0:i * S - x0 + S], (S // 2, S // 2), interpolation=cv2.INTER_AREA); out[k][j * S // 2:(j + 1) * S // 2, i * S // 2:(i + 1) * S // 2] = np.round(a * 255)
            c = crowns(V, q['tree']); c = c[(c[:, 0] + x0 >= i * S) & (c[:, 0] + x0 < i * S + S) & (c[:, 1] + y0 >= j * S) & (c[:, 1] + y0 < j * S + S)]; C.append(np.stack([c[:, 0] + x0 + .5 - W / 2, c[:, 1] + y0 + .5 - H / 2, c[:, 2], c[:, 3]], 1))
    C = np.concatenate(C); C = C[C[:, 1] < H / 2]; out = {k: a[:H // 2] for k, a in out.items()}
    # the park's road is not in the game: what lies under it is grass or clay as beside it, and the green along it is no tree. It is followed from one of these spots to the next, by its color
    r = road(whole); out['road'] = r
    for k in names: out[k] = cv2.inpaint(out[k], (r > 0).astype(np.uint8), 5, cv2.INPAINT_TELEA)
    far = cv2.distanceTransform((r == 0).astype(np.uint8), cv2.DIST_L2, 5) * 2; C = C[far[((C[:, 1] + H / 2) / 2).astype(int), ((C[:, 0] + W / 2) / 2).astype(int)] > 8]; print('road %.1f km' % ((r > 0).sum() * 4 / 14 / 1000))
    m = np.zeros(r.shape, np.uint8); q = lambda l: np.int32([((x + W / 2) / 2, (z + H / 2) / 2) for x, z in l])
    for l in MADE: cv2.fillPoly(m, [q(l)], 255)
    for l in TRACKS: cv2.polylines(m, [q(l)], False, 255, 6)
    n = cv2.GaussianBlur(np.random.default_rng(8).standard_normal(m.shape).astype(np.float32), (0, 0), 5); n /= n.std(); m = cv2.GaussianBlur(m.astype(np.float32) / 255, (0, 0), 5) + .22 * n > .42; m &= cv2.dilate(m.astype(np.uint8), np.ones((3, 3))) > 0; near = cv2.GaussianBlur((cv2.fillPoly(np.zeros(r.shape, np.uint8), [q(l) for l in MADE], 1) + cv2.polylines(np.zeros(r.shape, np.uint8), [q(l) for l in TRACKS], False, 1, 9)).astype(np.float32), (0, 0), 6) > .05; m &= near
    out['sod'][m] = 235; out['light'][m] = 128; out['green'][m] = 40; out['dark'][m] = 0; out['tree'][m] = 0; C = C[~m[((C[:, 1] + H / 2) / 2).astype(int), ((C[:, 0] + W / 2) / 2).astype(int)]]
    a = len(C); C = judged(C, whole[:H]); print(a - len(C), 'of', a, 'green spots are bushes')
    np.savez(DATA / 'air.npz', **out); np.save(DATA / 'crowns.npy', C); print('%d trees; sod %.1f%%, green %.1f%%, shadow %.1f%%, tree %.2f%% of the ground; %.0f s' % (len(C), *(out[k].mean() / 2.55 for k in names[1:5]), time.time() - t0))
    if len(sys.argv) > 1: a = np.dstack([out['sod'], np.maximum(out['green'] // 2, out['tree']), out['dark']]); Image.fromarray(cv2.resize(a, None, fx=.3, fy=.3, interpolation=cv2.INTER_AREA)).save(sys.argv[1], quality=88)
