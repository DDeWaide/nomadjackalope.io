"""python3 brook.py AERIAL.png OUTDIR [PREVIEW.jpg]: packs the measured block (data/*.txt) and what was traced by hand from the public aerial photo (USGS, 380 m square, north up, 1520 px)
into brookside.json and brookside_tint.jpg (the color of the open ground, trees and shadows taken out). The hand-traced outlines are here so that they can be corrected."""
import sys, json, pathlib, numpy as np, cv2
HERE = pathlib.Path(__file__).resolve().parent; D = HERE / 'data'; air = cv2.imread(sys.argv[1]); OUT = pathlib.Path(sys.argv[2]); S = 4
# east, north in meters
PAVED = [
 ['concrete', [[-82, 11.5], [-76, 13.6], [-73.5, 13], [-68, 7.5], [-61.5, 2.6], [-55, .3], [-50, -.2], [-50, -8.6], [-55, -6.2], [-61, -3.4], [-68, .8], [-75, 6.4]]],
 ['concrete', [[-43, 42.3], [-43, 48.8], [-36, 50], [-29.5, 53.2], [-24.8, 54.6], [-22.6, 47.4], [-31, 46.2], [-37, 43.8]]],
 ['concrete', [[-43, 28.8], [-43, 33.6], [-35, 35.2], [-25.4, 37], [-25.4, 28.7]]],
 ['gravel', [[-43, -11.8], [-36, -14.5], [-27, -17], [-19, -20], [-14.5, -24.6], [-18.5, -28.4], [-25, -24.6], [-33, -20], [-43, -18.4]]],
 ['concrete', [[-68.2, -42], [-62, -43], [-50.5, -42.6], [-50.5, -50.4], [-62, -49.9], [-68.2, -51.2]]],
 ['concrete', [[-68.4, -72.6], [-50.5, -72.6], [-50.5, -80], [-57, -79.2], [-68.4, -79.4]]],
 ['concrete', [[-68.6, -91.4], [-50, -91.2], [-49.6, -95.8], [-60, -97.6], [-68.6, -98.6]]],
 ['old', [[-77.4, -138.6], [-68, -138.4], [-58, -139], [-48, -137.2], [-39, -133], [-36.4, -138.8], [-47, -142.8], [-58, -144.3], [-65.5, -144.6], [-69.4, -148.2], [-77.4, -149.4]]],
 ['old', [[-137, 64.4], [-129.6, 64.4], [-129.8, 37.4], [-136.6, 37.4]]],
 ['old', [[-56, 70.4], [-48.6, 64.6], [-44.2, 77], [-42.8, 92.6], [-50.6, 93], [-53.6, 84]]],
 ['concrete', [[-87, 170], [-67.4, 170], [-67.4, 176], [-87, 176]]],
 ['old', [[-95, 113.6], [-107, 113.6], [-114.5, 112], [-121, 109.4], [-124.6, 107.6], [-121.6, 113.4], [-114, 117.4], [-107, 118], [-95, 118]]],
 ['old', [[-95, 171], [-113, 170.4], [-113, 174.4], [-95, 175]]],
 ['concrete', [[5.6, -128], [12.4, -126], [4.6, -112.6], [.4, -105.4], [4.4, -101], [10, -95.6], [4.6, -91.6], [-2, -94.6], [-8.4, -101], [-6, -105.4], [1, -116]]],
 ['concrete', [[23.4, -75.6], [30, -77.6], [31.6, -84], [27.6, -85], [23, -83.4]]],
 ['concrete', [[159.6, -63.6], [165.4, -60.4], [176.4, -99], [169, -99.6]]],
 ['concrete', [[113, -50.4], [121, -58.6], [115.4, -62], [108, -53]]],
 ['walk', [[-68.4, -51.2], [-64, -50.8], [-64, -52.4], [-79, -53.4], [-79, -52]]],
 ['walk', [[-68.6, -86], [-67.2, -86], [-67.2, -91.4], [-68.6, -91.4]]],
 ['walk', [[-27.4, 11], [-25.8, 11], [-25.8, 28.7], [-27.4, 28.7]]]]
# sidewalks on both sides of Janesville Road: middle line offset from the middle of the road
WALKS = [['Janesville Road', 11.6, 1.0], ['Janesville Road', -11.6, 1.0]]
WILD = [ # tall grass: the meadow in the northeast, ditches come by themselves
 [[-33, 132], [-12, 134], [4, 130.6], [22, 130], [60, 118], [110, 86], [134, 62], [150, 60], [152, 90], [140, 130], [60, 170], [30, 190], [-20, 190], [2, 160], [7, 146], [-14, 140], [-30, 140]]]
HAY = [[[-36, 121], [-28, 131], [0, 130], [40, 123], [90, 98], [118, 74], [112, 60], [92, 48], [60, 74], [40, 82], [20, 88], [0, 92], [-14, 98], [-22, 108], [-22, 116]], [[-42, 3.4], [-42, 10.6], [-30, 9.4], [-18, 7], [0, 5], [18, 5.6], [36, 14], [60, 28], [92, 46], [96, 42], [66, 22], [42, 7.4], [22, .6], [0, -.6], [-20, 1], [-34, 3]], [[-6, 142], [6, 144], [8, 150], [-12, 190], [-22, 190], [-10, 170]]]
WOODS = [[[-150, -4], [-60, -6], [-52, -16], [-54, -30], [-66, -32], [-90, -24], [-150, -30]], [[-36, -20], [-30, 0], [150, 0], [150, -44], [110, -60], [60, -92], [40, -40], [30, -52], [0, -100], [-32, -108], [-36, -60]], [[-150, 86], [-98, 80], [-97, 160], [-150, 160]], [[60, -140], [90, -108], [150, -80], [180, -140], [180, -190], [66, -190]]]
line = lambda f: [l for l in (D / f).read_text().splitlines() if l.strip()]
G = [[int(v) for v in l.split()] for l in line('ground.txt')]
R = []
for l in line('roads.txt'): n, k, h, p = [q.strip() for q in l.split('|')]; R.append(dict(name=n, kind=k, half=float(h), p=[[float(v) for v in q.split()] for q in p.split(',')]))
for r in R: r['half'] = {'Janesville Road': 9.2, 'Brookside Drive': 4.0, 'Golden Country Drive': 4.6}.get(r['name'], r['half'])
for r in R:
    if r['name'] == 'Brookside Drive' and len(r['p']) > 10: r.update(center='double', edge=.32)       # double yellow line and white edges, as the photos of June 2020 show them
T = [[float(v) for v in q.split()] for f in ('trees.txt', 'trees_outer.txt') for l in line(f) for q in l.split(',') if q.strip()]
# crowns seen by eye in the photo from above (radius, kind), how tall from the laser scan. The scan alone sees bare branches and so makes crowns too small, and it cannot tell a spruce from a maple
KIND = dict(m='maple', o='oak', a='ash', s='spruce', c='crimson', l='locust', b='shrub'); near = []
for l in line('crowns.txt'):
    for q in l.split(','): x, y, r, k, h = q.split(); r, h = float(r), float(h); near.append([float(x), float(y), round(max(h, r * 2.3 if k == 's' else r * 1.15 + 1.5 if k != 'b' else h), 1), r, KIND[k]])
gap = lambda P, x, y: min(np.hypot(x - a[0] - (b[0] - a[0]) * t, y - a[1] - (b[1] - a[1]) * t) for a, b in zip(P, P[1:]) for t in [np.clip(((x - a[0]) * (b[0] - a[0]) + (y - a[1]) * (b[1] - a[1])) / ((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2), 0, 1)])
rng = np.random.default_rng(5); far = []
for x, y, h, r in T:
    if any(np.hypot(x - a[0], y - a[1]) < max(4, .8 * (r + a[3])) for a in near) or any(cv2.pointPolygonTest(np.array(q, np.float32), (x, y), True) > -1 for _, q in PAVED) or any(gap(q['p'], x, y) < q['half'] + 1.5 for q in R): continue
    far.append([x, y, h, round(r * 1.15, 1), 'maple' if r / h > .24 else str(rng.choice(['ash', 'maple', 'oak'], p=[.45, .35, .2]))])
print(len(near), 'crowns by eye,', len(far), 'from the scan alone'); T = near + far
ACROSS = {'Brookside Drive': [[45, 100, '-47 -62 -68 -59 -51 -45 -38 -32 -28 -23 -21 -17 -14 -10 -8 -5 -4 -2 -1 0 0 1 1 0 0 -1 -1 -1 -2 -3 -5 -8 -11 -19 -26 -38 -49 -61 -72 -77 -86 -94 -104 -108 -114 -118 -116 -113 -112'], [100, 150, '-17 -21 -30 -39 -45 -48 -45 -40 -35 -30 -25 -21 -16 -13 -10 -7 -6 -4 -3 -1 0 1 1 1 0 -1 -2 -2 -4 -6 -10 -15 -22 -32 -41 -44 -43 -40 -38 -37 -36 -37 -38 -44 -52 -55 -58 -61 -63'], [150, 200, '18 19 20 22 18 17 12 10 7 1 -5 -14 -20 -25 -24 -18 -12 -6 -3 -2 -1 -1 -1 0 0 0 -1 -1 -2 -3 -4 -5 -6 -11 -15 -16 -12 -7 -5 -5 -1 1 -1 1 0 -1 0 0 -1'], [230, 340, '71 67 62 58 51 46 38 30 22 13 2 -10 -24 -35 -35 -25 -13 -5 -1 -1 0 0 0 1 0 -1 -2 -4 -6 -8 -11 -16 -23 -34 -44 -52 -52 -48 -43 -38 -35 -35 -34 -34 -32 -32 -32 -31 -31']],
 'Janesville Road': [[0, 1000, '-11 -8 -5 -1 2 5 7 7 5 4 3 1 -3 -7 -12 -13 -12 -11 -10 -9 -8 -7 -7 -6 -6 -5 -5 -4 -3 -2 -2 -1 0 1 1 2 2 3 3 4 4 5 5 5 5 6 7 8 8 9 9 9 11 17 23 25 26 27 28 32 38 46 54 63 73']]}
A = {k: [dict(s=[a, b], h=[int(x) for x in t.split()]) for a, b, t in v] for k, v in ACROSS.items()}
# the color of the open ground: trees, their shadows, roofs and roads out, holes filled from around
n = 256; small = cv2.resize(air, (n, n), interpolation=cv2.INTER_AREA).astype(np.float32); px = lambda e, k: ((np.array(e) + [190, 0]) * [1, 1])
m = np.zeros((1520, 1520), np.uint8); P = lambda p, s=S: np.array([[(x + 190) * s, (190 - y) * s] for x, y in p], np.int32)
for x, y, h, r, _ in T: cv2.circle(m, (int((x + 190) * S), int((190 - y) * S)), int((r + 1.5) * S), 255, -1)
for l in line('houses.txt'): cv2.fillPoly(m, [P([[float(v) for v in q.split()] for q in l.split('|')[1].split(',')])], 255)
for k, p in PAVED: cv2.fillPoly(m, [P(p)], 255)
for r in R: cv2.polylines(m, [P(r['p'])], False, 255, int((r['half'] + 3.5) * 2 * S))
m = cv2.dilate(m, np.ones((9, 9), np.uint8)); hsv = cv2.cvtColor(air, cv2.COLOR_BGR2HSV); Y = cv2.cvtColor(air, cv2.COLOR_BGR2GRAY); bad = (m > 0) | (Y < 88) | (hsv[..., 0] < 20) | (hsv[..., 0] > 62); w = 1 - bad.astype(np.float32); w = cv2.erode(w, np.ones((5, 5))); a = air.astype(np.float32); acc, tot = np.zeros((n, n, 3), np.float32), np.zeros((n, n, 1), np.float32); amp = 1.
for s in (3, 6, 12, 24, 48, 96, 200): W_ = cv2.GaussianBlur(w, (0, 0), s); C_ = cv2.GaussianBlur(a * w[..., None], (0, 0), s); acc += amp * cv2.resize(C_, (n, n), interpolation=cv2.INTER_AREA); tot += amp * cv2.resize(W_, (n, n), interpolation=cv2.INTER_AREA)[..., None]; amp *= .12
tint = acc / np.maximum(tot, 1e-9); cv2.imwrite(str(OUT / 'brookside_tint.jpg'), np.clip(tint, 0, 255).astype(np.uint8), [1, 92])
# the junction as seen from above: brick crossings and a dark square between them, measured along (t) and across (n) Janesville Road from the middle of the junction
c0, t0, n0 = np.array([-18.4, -158.8]), np.array([.852, .523]), np.array([-.523, .852]); at = lambda t, n: [round(float(v), 2) for v in c0 + t0 * t + n0 * n]; RED, DARK = [.30, .155, .115], [.150, .143, .135]
BANDS = [dict(w=17.6, color=DARK, p=[at(-9.0, .4), at(6.9, .4)]), dict(w=2.4, color=RED, p=[at(-11.6, 10.9), at(9.4, 10.9)]), dict(w=2.4, color=RED, p=[at(8.2, -9), at(8.2, 9.6)]), dict(w=2.4, color=RED, p=[at(-10.4, -9), at(-10.4, 9.6)])]
SEEN = [dict(kind=k, east=x, north=y, turn=t, **o) for k, x, y, t, o in [
 ('suv', -58.2, -77.6, -1.571, dict(color='#e4e6e6')), ('sedan', -63.4, -74.6, -1.571, dict(color='#5c6167')), ('cross', -62.6, -93.4, -1.571, dict(color='#aab0b4')), ('pickup', -61.4, -44.9, -1.571, dict(color='#7d1f1d')), ('hatch', -34.6, 31.6, 1.571, dict(color='#1f3d66')), ('van', -31.6, 49.8, 1.86, dict(color='#b9a88a')), ('cross', -66.4, 4.0, -2.08, dict(color='#23282b')), ('boxy', -63.5, -141.7, -1.52, dict(color='#8b8f86')), ('sedan', 1.2, -110.6, -.55, dict(color='#c9cdd0')), ('pickup', -133.4, 45, 3.1416, dict(color='#2c4a35')), ('suv', -47.5, 80, 3.24, dict(color='#39434f')), ('sedan', 163.6, -78, -.28, dict(color='#7a1a1c')),
 ('signstop', -31.8, -143.3, 3.05, {}), ('signnames', -35.4, -146.6, 2.6, dict(seed=0))]]
PEOPLE = [dict(who=0, x=-55.6, y=-46.8, yaw=2.2, move='talk'), dict(who=8, x=-54.2, y=-47.7, yaw=-.95, move='stand'), dict(who=2, x=-33.5, y=36.6, yaw=-1.9, move='stare'), dict(who=6, x=-56.6, y=-70.6, yaw=1.2, move='look'), dict(who=3, x=-30.0, y=45.4, yaw=-1.2, move='stand'), dict(who=9, path=[[-66, -56], [-54.5, -57.5], [-53.6, -66], [-64, -68]], move='walk', at0=.3)]
J = dict(seen=SEEN, people=PEOPLE, bands=BANDS, name='Brookside Drive at Janesville Road, Muskego, Wisconsin', lat=42.9237, lon=-88.0989, half=190, step=10, ground=G, across=A, roads=R, walks=WALKS, paved=[dict(kind=k, p=p) for k, p in PAVED], wild=WILD, hay=HAY, woods=WOODS, trees=T, houses=line('houses.txt')); (OUT / 'brookside.json').write_text(json.dumps(J, separators=(',', ':'))); print('brookside.json', (OUT / 'brookside.json').stat().st_size, 'bytes; tint mean', tint.mean((0, 1)).round())
if len(sys.argv) > 3:
    v = air.copy()
    for r in R: cv2.polylines(v, [P(r['p'])], False, (0, 0, 255), 1)
    for k, p in PAVED: cv2.polylines(v, [P(p)], True, dict(concrete=(255, 255, 0), old=(255, 0, 255), gravel=(0, 160, 255), walk=(0, 255, 255))[k], 1)
    for x, y, h, r, k in T: cv2.circle(v, (int((x + 190) * S), int((190 - y) * S)), int(r * S), dict(maple=(0, 255, 128), spruce=(255, 200, 0), oak=(0, 128, 255), ash=(200, 255, 200), crimson=(180, 0, 180), locust=(0, 255, 255), shrub=(255, 255, 255))[k], 1)
    for p in WILD: cv2.polylines(v, [P(p)], True, (0, 255, 0), 1)
    for p in HAY: cv2.polylines(v, [P(p)], True, (0, 220, 255), 1)
    for p in WOODS: cv2.polylines(v, [P(p)], True, (255, 90, 0), 1)
    for l in line('houses.txt'): cv2.polylines(v, [P([[float(x) for x in q.split()] for q in l.split('|')[1].split(',')])], True, (255, 255, 255), 1)
    cv2.imwrite(sys.argv[3], cv2.resize(v[180:1500, 200:1300], None, fx=1.15, fy=1.15, interpolation=cv2.INTER_AREA), [1, 88])
