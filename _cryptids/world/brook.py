"""python3 brook.py AERIAL.png OUTDIR [PREVIEW.jpg]: packs the measured block (data/*.txt) and what was traced by hand from the public aerial photo (USGS, 380 m square, north up, 1520 px)
into brookside.json and brookside_tint.jpg (the color of the open ground, trees and shadows taken out). The hand-traced outlines are here so that they can be corrected."""
import sys, json, pathlib, numpy as np, cv2
HERE = pathlib.Path(__file__).resolve().parent; D = HERE / 'data'; air = cv2.imread(sys.argv[1]); OUT = pathlib.Path(sys.argv[2]); S = 4
# east, north in meters
PAVED = [
 ['concrete', [[-82, 11.5], [-76, 13.6], [-73.5, 13], [-68, 7.5], [-61.5, 2.6], [-55, .3], [-50, -.2], [-50, -8.6], [-55, -6.2], [-61, -3.4], [-68, .8], [-75, 6.4]]],
 ['concrete', [[-43, 42.3], [-43, 48], [-36, 49.4], [-29.5, 53], [-24.8, 54.6], [-22.6, 47.4], [-31, 46.2], [-37, 43.8]]],
 ['concrete', [[-43, 28.8], [-43, 32.7], [-41.2, 32.75], [-39.9, 33.1], [-37.5, 34], [-35, 34.9], [-25.4, 37], [-25.4, 28.7]]],
 ['gravel', [[-43, -11.8], [-36, -14.5], [-27, -17], [-19, -20], [-14.5, -24.6], [-18.5, -28.4], [-25, -24.6], [-33, -20], [-43, -18.4]]],
 ['concrete', [[-68.2, -42], [-62, -43.2], [-58.5, -43.6], [-56, -43.65], [-54, -43.5], [-52.6, -43.36], [-51.6, -43.36], [-51.05, -43.5], [-50.65, -43.78], [-50.3, -44.3], [-50.3, -51.9], [-50.6, -51.45], [-51.3, -50.95], [-52.6, -50.5], [-55, -50.1], [-62, -49.9], [-68.2, -51.2]]],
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
 ['walk', [[-34.9, -153.15], [-33.55, -152.3], [-33, -152.18], [-32.05, -151.86], [-31.36, -151.86], [-31.5, -152.7], [-31.73, -153.6], [-32.05, -154.6], [-32.45, -155.4], [-32.9, -156.1], [-33.36, -156.8], [-33.73, -157.4], [-34.2, -157.95], [-35.6, -158.4], [-37.04, -157.1], [-37.9, -155.7]]],
 ['walk', [[-68.4, -51.2], [-64, -50.8], [-64, -52.4], [-79, -53.4], [-79, -52]]],
 ['walk', [[-68.6, -86], [-67.2, -86], [-67.2, -91.4], [-68.6, -91.4]]],
 ['walk', [[-27.4, 11], [-25.8, 11], [-25.8, 28.7], [-27.4, 28.7]]]]
# sidewalks on both sides of Janesville Road: middle line offset from the middle of the road
WALKS = [['Janesville Road', 12.0, .8], ['Janesville Road', -12.0, .8]]
# asphalt that reaches beyond the even width of the road: both edges of the long leg and the outside of the bend, as the street photos and the photo from above show them
WIDE = [[[-57.3, 59.4], [-56.3, 57.7], [-55.4, 56.1], [-54.65, 54.7], [-54.05, 53.6], [-53.65, 52.95], [-53.42, 52.5], [-53.12, 52], [-52.88, 51.55], [-52.7, 51], [-52.42, 50.2], [-52.2, 49.6], [-51.92, 49], [-51.6, 48.1], [-51.25, 47], [-50.95, 44], [-50.75, 41], [-50.65, 37], [-50.6, 30], [-50.4, 22], [-50.2, 10], [-50, -5], [-49.9, -20], [-49.9, -31], [-49.98, -38], [-50.18, -41.5], [-50.17, -42.6], [-50.26, -43.25], [-50.5, -43.75], [-50.76, -44.35], [-50.84, -45.2], [-50.8, -46.4], [-50.9, -47.7], [-50.84, -48.6], [-50.6, -49.6], [-50.3, -50.7], [-50.05, -52], [-49.88, -54], [-49.75, -56], [-49.66, -62], [-49.6, -66], [-49.42, -71], [-49.2, -78], [-48.95, -86], [-48.7, -95], [-48.2, -103], [-46, -103], [-46.2, 40], [-47.4, 50], [-49.2, 55.5], [-52, 59.8], [-56.2, 61.6]],
        [[-41.6, -103], [-41.6, -95], [-41.75, -86], [-42, -76], [-42.1, -68], [-42, -60], [-41.85, -52], [-42, -46], [-42.35, -40], [-42.35, -33], [-42.45, -20], [-42.6, -6], [-42.8, 8], [-43, 20], [-42.95, 30], [-42.85, 38], [-42.95, 42], [-43.2, 46], [-43.55, 50], [-43.9, 52.5], [-44.7, 55], [-45.5, 58], [-46.6, 60.8], [-48.6, 63.6], [-51.3, 66], [-54, 67.4], [-58, 69], [-62.5, 70.4], [-67, 71.1], [-75, 71.6], [-84, 71.6], [-84, 68], [-62, 65.2], [-55.9, 62.6], [-50.8, 57.7], [-48.4, 51.8], [-46.6, 31], [-45.7, -38], [-45, -103]],
        [[-37, -137.8], [-35.2, -141.4], [-33.4, -145], [-32.1, -147.6], [-31.25, -149.1], [-31.05, -150.5], [-31.1, -151.9], [-31.35, -152.9], [-31.6, -153.8], [-31.9, -154.8], [-32.3, -155.6], [-32.75, -156.3], [-33.5, -157.4], [-34, -158.1], [-34.9, -158.7], [-36.6, -159.6], [-38.8, -160.9], [-32, -164], [-24, -156], [-27, -147], [-33, -135]]]
# the corner where Brookside Drive comes out: the foot of the curb and how high it stands (east, north, height); from -151.9 on it is lowered for the sidewalk, white plates with bumps lie there
KERBS = [[[-37.4, -137.4, .02], [-37, -138.2, .12], [-35.4, -141.2, .13], [-33.6, -144.8, .13], [-32.3, -147.4, .13], [-31.44, -149.05, .13], [-31.25, -149.86, .13], [-31.21, -150.5, .12], [-31.25, -151.2, .08], [-31.36, -151.86, 0], [-31.5, -152.7, 0], [-31.73, -153.6, 0], [-32.05, -154.6, 0], [-32.45, -155.4, 0], [-32.9, -156.1, 0], [-33.36, -156.8, 0], [-33.73, -157.4, 0], [-34.15, -157.95, .02], [-34.95, -158.5, .03], [-36.5, -159.4, .04], [-38.6, -160.65, .06], [-41.2, -162.4, .10]]]
PLATES = [[[-32.07, -153.0], [-32.18, -153.95], [-32.5, -154.95], [-32.88, -155.75], [-33.3, -156.4], [-33.6, -156.85]]]
# ditches along the road: east, north, how deep the bottom lies below the middle of the road. The west one was measured at the pipe end north of -72.6 in two photos (A31 and A33: 80 cm), at the bend and on the west leg by eye. to, off: how steep the side toward the road and the other one; ramp: how long the slope up to a drive
DITCH = [dict(p=[[-55.1, -72.4, .80], [-55, -69.4, .80], [-55, -62, .78], [-55, -56, .72], [-55, -50.2, .70]], to=.17, off=.27, ramp=3.1), dict(p=[[-55.3, -91.4, .80], [-55.1, -87.7, .80], [-55, -80, .74]], to=.17, off=.27, ramp=3), dict(p=[[-54.2, -42.2, .52], [-55.2, -40.4, .55], [-56.4, -37.4, .60], [-56.8, -30, .60], [-56.2, -20, .55], [-55, -10, .45], [-54, -4, .3]], to=.12, off=.24, ramp=1.2),
         dict(p=[[-44.9, -135.4, .72], [-45.2, -132.8, .72], [-46.4, -129, .72], [-48, -124, .70], [-51.6, -112, .70], [-54, -102, .70], [-54.2, -98, .70]], to=.17, off=.26, ramp=2.6), dict(p=[[-41.9, 48.3, .16], [-42.1, 50, .17], [-42.6, 52, .18], [-43.4, 54.6, .20], [-44.3, 57.8, .18], [-45.5, 60.9, .16]], to=.30, off=.34, ramp=.3), dict(p=[[-41.80, 34.02, .50], [-41.83, 34.7, .45], [-41.8, 35.4, .37], [-41.7, 36.6, .30], [-41.7, 39, .24], [-41.8, 42, .18]], to=.30, off=.34, ramp=.2)]
for q in DITCH: q['road'] = 'Brookside Drive'
# the ends of the pipes under the drives: the mouth, and where the trough that is cut to the slope runs out (the first one measured in two photos); and where a ditch goes under the old slab at the edge of a drive: a point on that edge, which way it looks (degrees), how much it leans along the edge, long or short
PIPES = [[[-55.15, -72.0], [-55, -69.35]], [[-55.3, -90.9], [-55.1, -88.25]], [[-44.95, -135.1], [-45.25, -132.5]]]; PITS = [[-42, 48.2, 349, -.09, ''], [-40.9, 32.64, 336, -.05, ' short']]
KNOWN = [[-118, 60, -94, 74], [-56, 42, -42, 62], [-52, 23, -41, 42], [-52, -100, -40, -34], [-52, -34, -40, -21], [-46, -160, -17, -128]]       # here the photos show the road: no made-up cracks
STAIN = [[-54, 43.5, -44, 60.5]]       # in the bend the two yellow lines have run into one stain
STRIPES = [dict(p=[[-126, 62.55], [-118, 62.7], [-112, 62.8], [-106, 62.75], [-100, 62.6], [-95, 62.4]], w=.34, color=[.128, .104, .052], much=.46), dict(p=[[-126, 63.45], [-116, 63.6], [-108, 63.6], [-100, 63.5], [-95, 63.4]], w=.62, color=[.075, .098, .024], much=.42), dict(p=[[-126, 62.0], [-116, 62.15], [-108, 62.2], [-100, 62.0], [-95, 61.8]], w=.55, color=[.058, .078, .022], much=.40), dict(p=[[-54.9, -68.6], [-54.85, -62], [-54.85, -56], [-54.9, -51]], w=.55, color=[.052, .072, .020], much=.45), dict(p=[[-54.3, -42.6], [-55.2, -40.4], [-56.4, -37.4], [-56.8, -30]], w=.5, color=[.050, .070, .020], much=.5)]       # what grows at the bottom of the ditches and beside it
# lawn that is cut seldom, thick and uneven, without a gap: outline, how high, how dry (below 0: darker, the blades shade each other). At the corner in A41 between curb and path, and the high straw-colored bank to the right of the path
ROUGH = [dict(p=[[-31.42, -151.75], [-31.34, -150.5], [-31.42, -149.4], [-32.4, -147.4], [-33.7, -145], [-35.5, -141.6], [-37.2, -139], [-36.4, -142.5], [-35.3, -146], [-34.7, -149.2], [-34.7, -151.6], [-34.9, -152.6], [-34.5, -152.95], [-33.6, -152.35], [-32.9, -152.1], [-32.1, -151.95]], h=.125, dry=-.9), dict(p=[[-34.65, -151], [-34.85, -152.6], [-36.3, -154], [-38.6, -155.4], [-41.5, -157.1], [-41.2, -152.6], [-39.6, -149.6], [-36.5, -147.6], [-35, -149]], h=.60, dry=.4)]
SHOULDER = [[[-49.4, -57.4], [-50.12, -58.6], [-50.24, -61], [-50.22, -64], [-50.1, -67], [-50.2, -70], [-50.35, -72.7], [-49.1, -72.7]], [[-49, -79.6], [-49.9, -80], [-49.7, -85], [-49.4, -91], [-48.6, -91]]]       # dark gravel between the asphalt and the grass
TONES = [[-107, 64.5, 15, 1.36, 1.40, 1.55], [-53.5, -38, 9, 1.75, 1.66, 1.42], [-52, -61, 6, .92, .82, .92], [-16, -176, 17, .52, .62, .40], [-38.5, 17, 8, 1.42, 1.75, 1.1], [-38, 36, 3.6, 1.2, 1.7, .9], [-34.4, -151, 6.5, .56, .57, .50]]       # how light the lawns are in the photos against what the picture from above gives there: east, north, how far it reaches, red, green, blue
FINER = [[-58, -92, -50, -36], [-126, 60, -94, 65], [-47, 47, -38, 58], [-44, 31.5, -38, 42]]       # where the ground has a point every half meter: ditches seen from close by
WILD = [ # tall grass: the meadow in the northeast, ditches come by themselves
 [[-33, 132], [-12, 134], [4, 130.6], [22, 130], [60, 118], [110, 86], [134, 62], [150, 60], [152, 90], [140, 130], [60, 170], [30, 190], [-20, 190], [2, 160], [7, 146], [-14, 140], [-30, 140]]]
OPEN = [[[-150, -192], [-60, -192], [60, -192], [175, -192], [420, -460], [-420, -460]]]       # beyond the square: nothing tall stands against the sky here (the photos at the junction)
HAY = [[[-36, 121], [-28, 131], [0, 130], [40, 123], [90, 98], [118, 74], [112, 60], [92, 48], [60, 74], [40, 82], [20, 88], [0, 92], [-14, 98], [-22, 108], [-22, 116]], [[-42, 3.4], [-42, 10.6], [-30, 9.4], [-18, 7], [0, 5], [18, 5.6], [36, 14], [60, 28], [92, 46], [96, 42], [66, 22], [42, 7.4], [22, .6], [0, -.6], [-20, 1], [-34, 3]], [[-6, 142], [6, 144], [8, 150], [-12, 190], [-22, 190], [-10, 170]]]
WOODS = [[[-150, -4], [-60, -6], [-52, -16], [-54, -30], [-66, -32], [-90, -24], [-150, -30]], [[-36, -20], [-30, 0], [150, 0], [150, -44], [110, -60], [60, -92], [40, -40], [30, -52], [0, -100], [-32, -108], [-36, -60]], [[-150, 86], [-98, 80], [-97, 160], [-150, 160]], [[60, -140], [90, -108], [150, -80], [180, -140], [180, -190], [66, -190]]]
GONE = [[-58, -262, 78, -150], [78, -262, 130, -191]]       # the grounds of the old school and what lies behind its long annex (west, south, east, north): the list of all buildings of the country, which 26_beyond.js asks about the land around, knows houses of other years there. Nothing out of it is built in such a box
TOLD = [[-76, -234, [104, 88, 74], [90, 79, 72], 2.9, .32]]       # single buildings of that list which the street photos show: east, north, wall, roof, eaves (m), slope. The low brown lodge south of Janesville Road
oval = lambda x, y, a, b, turn=0, n=14: [[round(float(x + np.cos(t) * a * k * np.cos(turn) - np.sin(t) * b * k * np.sin(turn)), 2), round(float(y + np.cos(t) * a * k * np.sin(turn) + np.sin(t) * b * k * np.cos(turn)), 2)] for i in range(n) for t, k in [(i / n * 2 * np.pi, 1 + .05 * np.sin(i * 2.4 + x))]]
# planting beds: outline, how high the middle stands above the lawn, how old the bark is (0 fresh and red, .5 brown, 1 weathered gray). Measured in the photos: around the flagpole and at the corner (A16), the round one with the young tree (A33). Told by the notes: around the hydrant, the planted corner north of the road, the stones under the wide tree at 4491
BEDS = [dict(p=[[-103.9, 56.5], [-105.2, 57.2], [-106.5, 57.6], [-107.3, 57.7], [-107.9, 57.55], [-108.4, 57.3], [-109, 57.05], [-109.4, 56.75], [-109.75, 56.3], [-109.95, 55.75], [-109.6, 54.7], [-108.5, 53.6], [-106.7, 52.9], [-104.7, 53], [-103.2, 53.9], [-102.9, 55.3]], up=.38, old=.42), dict(p=[[-105.3, 81.6], [-105.6, 79.9], [-105.65, 78.6], [-105.4, 77.5], [-104.9, 76.5], [-104, 76.4], [-102.4, 77.2], [-101, 78.6], [-100.4, 80.6], [-100.9, 82.3], [-102.6, 83.2], [-104.4, 82.9]], up=.14, old=0),
        dict(p=[[-58.4, -71.1], [-58.35, -70.4], [-58.5, -69.8], [-58.7, -69.35], [-59.1, -68.9], [-59.75, -68.8], [-60.4, -68.85], [-61.2, -69.35], [-61.9, -70.5], [-62.3, -71.6], [-62.15, -72.3], [-61.5, -72.35], [-60.6, -71.75], [-59.6, -71.85], [-58.9, -71.7]], up=.17, old=1), dict(p=oval(-38.7, -23.9, 1.5, 2.4), up=.10, old=.6), dict(p=oval(-89.7, 88.1, 2.6, 2), up=.15, old=.6), dict(p=[[-38.6, 35.5], [-37.2, 35], [-35.8, 35.3], [-34.3, 35.7], [-33.4, 36.8], [-34.4, 38.2], [-36.4, 38.8], [-38.2, 38.2], [-39, 36.9]], up=.10, old=.25)]
# banks of earth, higher than the survey's net says, measured in A24: the one with tall grass along the road before the south half of 4491, the one between its two drives with day lilies and the wide tree
BANKS = [dict(p=[[-39.8, 26.2], [-37.5, 26.4], [-34.8, 25.6], [-34.4, 19], [-35.2, 12], [-37, 7], [-39.5, 7], [-39.8, 16]], up=.75), dict(p=[[-39.6, 36.9], [-35, 37.7], [-30, 38.7], [-30.5, 42.3], [-36, 41.3], [-39.6, 40.1]], up=.50)]
line = lambda f: [l for l in (D / f).read_text().splitlines() if l.strip()]
G = [[int(v) for v in l.split()] for l in line('ground.txt')]
R = []
for l in line('roads.txt'): n, k, h, p = [q.strip() for q in l.split('|')]; R.append(dict(name=n, kind=k, half=float(h), p=[[float(v) for v in q.split()] for q in p.split(',')]))
CRACKS = [dict(kind=a.split()[0], w=float(a.split()[1]), p=[[float(v) for v in q.split()] for q in b.split(',')]) for l in line('cracks.txt') if not l.startswith('#') for a, b in [l.split('|')]]       # cracks in the road and the tar in them, traced from the photos
CARDS = json.loads((D / 'brookside_cards.json').read_text()); SCHOOL = next(q for q in CARDS['near'] if q.get('id') == 'school')
R = [r for r in R if r['name'] != 'Woodland Place']       # it was built where the school of 2020 stood; this block shows June 2020
for r in R: r['half'] = {'Janesville Road': 9.7, 'Brookside Drive': 3.5, 'Golden Country Drive': 4.6}.get(r['name'], r['half'])
for r in R:
    if r['name'] == 'Brookside Drive' and len(r['p']) > 10: r.update(center='double', edge=.30, edges=[3.62, 3.38], chips=[-73, -57], edgeSouth=-57, dashWest=-72, dashAt=-111.76, bare=[[-12, 34.6]])       # double yellow line, one of the two dashed on the west leg, none at all between north -12 and 34.6; white edges only south of -57, where newer asphalt begins, chipped at the west side down to -73, as the photos of June 2020 show them
T = [[float(v) for v in q.split()] for f in ('trees.txt', 'trees_outer.txt') for l in line(f) for q in l.split(',') if q.strip()]
# crowns seen by eye in the photo from above (radius, kind), how tall from the laser scan. The scan alone sees bare branches and so makes crowns too small, and it cannot tell a spruce from a maple
KIND = dict(m='maple', o='oak', a='ash', s='spruce', c='crimson', l='locust', b='shrub'); near = []
for l in line('crowns.txt'):
    for q in l.split(','): x, y, r, k, h = q.split(); r, h = float(r), float(h); near.append([float(x), float(y), round(max(h, r * 2.3 if k == 's' else r * 1.15 + 1.5 if k != 'b' else h), 1), r, KIND[k]])
gap = lambda P, x, y: min(np.hypot(x - a[0] - (b[0] - a[0]) * t, y - a[1] - (b[1] - a[1]) * t) for a, b in zip(P, P[1:]) for t in [np.clip(((x - a[0]) * (b[0] - a[0]) + (y - a[1]) * (b[1] - a[1])) / ((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2), 0, 1)])
# trees that the street photos show, with their real trunks, heights and kinds: they take the place of the crowns that mean the same tree
OTHER = {(-23, 63): 'locust', (-61.8, -72.2): 'ash', (141, -87): 'maple'}; real = []       # a sixth number: so many meters the foot stands in the ground, so that the boughs hang to the lawn; a seventh: how light the leaves are (1: as the kind has it)
for t in CARDS['trees']['list']:
    x, y = t['east'], t['north']; k = t['kind'] if t['kind'] != 'other' else OTHER.get((x, y), 'maple'); c = t.get('crown')
    near = [q for q in near if not (c and np.hypot(q[0] - c[0], q[1] - c[1]) < 2.5) and np.hypot(q[0] - x, q[1] - y) > (1.2 if k in ('spruce', 'pine') else 2.2)]; real.append([x, y, t['h'], t['r'], k] + ([t.get('low', 0), t.get('tone', 1)] if t.get('low') or t.get('tone') or t.get('form') else []) + ([t['form']] if t.get('form') else []) + ([t['turn']] if t.get('form') and 'turn' in t else []))
near = real + near
rng = np.random.default_rng(5); far = []
for x, y, h, r in T:
    if np.hypot(x + 6.5, y + 186.5) < 12: continue       # where the school of 2020 stands
    if any(np.hypot(x - a[0], y - a[1]) < max(4, .8 * (r + a[3])) for a in near) or any(cv2.pointPolygonTest(np.array(q, np.float32), (x, y), True) > -1 for _, q in PAVED) or any(gap(q['p'], x, y) < q['half'] + 1.5 for q in R): continue
    if min(gap(q['p'], x, y) for q in R if q['name'] == 'Brookside Drive') < 26 and not any(cv2.pointPolygonTest(np.array(w, np.float32), (x, y), True) > -2 for w in WOODS): continue       # the photos show what stands along the street
    far.append([x, y, h, round(r * 1.15, 1), 'maple' if r / h > .24 else str(rng.choice(['ash', 'maple', 'oak'], p=[.45, .35, .2]))])
print(len(near), 'crowns by eye,', len(far), 'from the scan alone'); T = near + far
def reach(p):       # what ends beside a road ends on it
    o = []
    for x, y in p:
        best = None
        for r in R:
            for a, b in zip(r['p'], r['p'][1:]):
                d = np.array(b) - a; t = float(np.clip(((x - a[0]) * d[0] + (y - a[1]) * d[1]) / (d @ d), 0, 1)); q = np.array(a) + d * t; g = float(np.hypot(x - q[0], y - q[1]))
                if best is None or g - r['half'] < best[0]: best = (g - r['half'], q, r['half'], g)
        if best and -.6 < best[0] < 1.8: q = best[1] + (np.array([x, y]) - best[1]) / max(best[3], .01) * (best[2] - .45); x, y = round(float(q[0]), 2), round(float(q[1]), 2)
        o.append([x, y])
    return o
PAVED = [[k, reach(p) if k != 'walk' else p] for k, p in PAVED]
ACROSS = {'Brookside Drive': [[45, 100, '-47 -62 -68 -59 -51 -45 -38 -32 -28 -23 -21 -17 -14 -10 -8 -5 -4 -2 -1 0 0 1 1 0 0 -1 -1 -1 -2 -3 -5 -8 -11 -19 -26 -38 -49 -61 -72 -77 -86 -94 -104 -108 -114 -118 -116 -113 -112'], [100, 150, '-17 -21 -30 -39 -45 -48 -45 -40 -35 -30 -25 -21 -16 -13 -10 -7 -6 -4 -3 -1 0 1 1 1 0 -1 -2 -2 -4 -6 -10 -15 -22 -32 -41 -44 -43 -40 -38 -37 -36 -37 -38 -44 -52 -55 -58 -61 -63'], [150, 200, '18 19 20 22 18 17 12 10 7 1 -5 -14 -20 -25 -24 -18 -12 -6 -3 -2 -1 -1 -1 0 0 0 -1 -1 -2 -3 -4 -5 -6 -11 -15 -16 -12 -7 -5 -5 -1 1 -1 1 0 -1 0 0 -1'], [201, 216, '18 19 20 22 18 17 12 10 7 1 -5 -14 -20 -25 -24 -18 -12 -6 -3 -2 -1 -1 -1 0 0 0 -1 -1 -1 -1 0 2 7 14 24 36 50 64 78 90 98 102 104 104 104 104 104 104 104'], [230, 340, '71 67 62 58 51 46 38 30 22 13 2 -10 -24 -35 -35 -25 -13 -5 -1 -1 0 0 0 1 0 -1 -2 -4 -6 -8 -11 -16 -23 -34 -44 -52 -52 -48 -43 -38 -35 -35 -34 -34 -32 -32 -32 -31 -31']],
 'Janesville Road': [[0, 1000, '-11 -8 -5 -1 2 5 7 7 5 4 3 1 -3 -7 -12 -13 -12 -11 -10 -9 -8 -7 -7 -6 -6 -5 -5 -4 -3 -2 -2 -1 0 1 1 2 2 3 3 4 4 5 5 5 5 6 7 8 8 9 9 9 11 17 23 25 26 27 28 32 38 46 54 63 73']]}
A = {k: [dict(s=[a, b], h=[int(x) for x in t.split()]) for a, b, t in v] for k, v in ACROSS.items()}
# the color of the open ground: trees, their shadows, roofs and roads out, holes filled from around (only made anew with --tint, it takes a minute)
TINT = '--tint' in sys.argv; sys.argv = [q for q in sys.argv if q != '--tint']; P = lambda p, s=S: np.array([[(x + 190) * s, (190 - y) * s] for x, y in p], np.int32)
if TINT or not (OUT / 'brookside_tint.jpg').exists():
    n = 256; small = cv2.resize(air, (n, n), interpolation=cv2.INTER_AREA).astype(np.float32); px = lambda e, k: ((np.array(e) + [190, 0]) * [1, 1])
    m = np.zeros((1520, 1520), np.uint8); P = lambda p, s=S: np.array([[(x + 190) * s, (190 - y) * s] for x, y in p], np.int32)
    for x, y, h, r, *_ in T: cv2.circle(m, (int((x + 190) * S), int((190 - y) * S)), int((r + 1.5) * S), 255, -1)
    for l in line('houses.txt'): cv2.fillPoly(m, [P([[float(v) for v in q.split()] for q in l.split('|')[1].split(',')])], 255)
    for k, p in PAVED: cv2.fillPoly(m, [P(p)], 255)
    for r in R: cv2.polylines(m, [P(r['p'])], False, 255, int((r['half'] + 3.5) * 2 * S))
    m = cv2.dilate(m, np.ones((9, 9), np.uint8)); hsv = cv2.cvtColor(air, cv2.COLOR_BGR2HSV); Y = cv2.cvtColor(air, cv2.COLOR_BGR2GRAY); bad = (m > 0) | (Y < 88) | (hsv[..., 0] < 20) | (hsv[..., 0] > 62); w = 1 - bad.astype(np.float32); w = cv2.erode(w, np.ones((5, 5))); a = air.astype(np.float32); acc, tot = np.zeros((n, n, 3), np.float32), np.zeros((n, n, 1), np.float32); amp = 1.
    for s in (3, 6, 12, 24, 48, 96, 200): W_ = cv2.GaussianBlur(w, (0, 0), s); C_ = cv2.GaussianBlur(a * w[..., None], (0, 0), s); acc += amp * cv2.resize(C_, (n, n), interpolation=cv2.INTER_AREA); tot += amp * cv2.resize(W_, (n, n), interpolation=cv2.INTER_AREA)[..., None]; amp *= .12
    tint = acc / np.maximum(tot, 1e-9); cv2.imwrite(str(OUT / 'brookside_tint.jpg'), np.clip(tint, 0, 255).astype(np.uint8), [1, 92])
# the junction as seen from above: brick crossings and a dark square between them, measured along (t) and across (n) Janesville Road from the middle of the junction
c0, t0, n0 = np.array([-18.4, -158.8]), np.array([.852, .523]), np.array([-.523, .852]); at = lambda t, n: [round(float(v), 2) for v in c0 + t0 * t + n0 * n]; RED, DARK, FRESH = [.128, .070, .050], [.076, .070, .060], [.037, .034, .028]
BANDS = [*[dict(w=5.4, color=[.080, .077, .074], p=p) for p in ([[-38.4, -135.8], [-47.6, -140.0]], [[-47.4, -139.95], [-58.1, -141.65]], [[-57.9, -141.6], [-68.5, -141.5]])], dict(w=17.6, color=DARK, p=[at(-9.0, .4), at(6.9, .4)]), dict(w=2.4, brick=1, color=RED, p=[at(-11.6, 10.9), at(9.4, 10.9)]), dict(w=2.4, brick=1, color=RED, p=[at(8.2, -9), at(8.2, 9.6)]), dict(w=2.4, brick=1, color=RED, p=[at(-10.4, -9), at(-10.4, 9.6)]), dict(w=.42, paint=1, old=1.15, p=[[-27.35, -147.95], [-30.3, -150.2]]), dict(w=.12, paint=1, old=.2, p=[[-30.8, -148.65], [-30.2, -149.83]]), *[dict(w=w, color=c, p=[at(*a), at(*b)]) for w, c, a, b in ((3.1, [.090, .083, .069], (-8.6, 6.4), (6.6, 6.6)), (2.6, [.070, .065, .056], (-8.4, -2.2), (1.2, -2.0)), (1.5, [.099, .091, .075], (1.6, -5.2), (6.7, -5.0)), (2.2, [.084, .077, .064], (-3.0, 2.2), (6.6, 2.4)))]]       # the line to stop at and the end of the white one at the edge; younger and older asphalt in the dark square
APRON = [[[-43.5, 42.15], [-43.45, 47.98], [-40.1, 48.6], [-40.7, 42.95]], [[-43.1, 28.72], [-43.1, 32.66], [-40.3, 32.98], [-40.7, 28.75]]]       # young asphalt where a drive meets the road: four corners each
to = lambda dx, dy: round(float(np.arctan2(dx, -dy)), 3)       # the turn of a thing whose front looks east dx, north dy
face = lambda deg: to(np.sin(np.radians(deg)), np.cos(np.radians(deg)))
def nearest(x, y, name=None):       # direction from a spot to the nearest road
    best = None
    for r in R:
        if name and r['name'] != name: continue
        for a, b in zip(r['p'], r['p'][1:]):
            d = np.array(b) - a; t = float(np.clip(((x - a[0]) * d[0] + (y - a[1]) * d[1]) / (d @ d), 0, 1)); q = np.array(a) + d * t; g = float(np.hypot(x - q[0], y - q[1]))
            if best is None or g < best[0]: best = (g, (q[0] - x) / max(g, .01), (q[1] - y) / max(g, .01))
    return best
# garden plants of a shape of their own (grow.py, juniper 36 to 41): the page finds each by its size, height and radius as they stand here
GARDEN = {'spread': (3.0, 2.1), 'willow': (1.35, .82), 'barberry': (2.6, .55), 'hosta': (.60, .45), 'evergreen': (1.9, 1.35), 'low bed': (.42, 1.2)}
def grow(kind, x, y, tone=1, size=1, up=1): h, r = GARDEN[kind]; EXTRA.append([round(float(x), 2), round(float(y), 2), round(h * size * up, 3), round(r * size, 3), 'juniper', 0, tone])
SEEN = []; WILD += [[[-42.5, 28.5], [-38.2, 28.5], [-37, 4], [-41.6, 4]], [[-34.9, -150.6], [-34.95, -152.7], [-36.4, -154], [-38.6, -155.4], [-50, -162.2], [-62, -169.4], [-60, -161], [-49, -151], [-41, -147], [-37, -147.5]]]; EXTRA = []       # EXTRA: bushes, as trees of the kind shrub, flower, juniper
W = lambda w: {'with': w} if w else {}
def put(kind, x, y, turn=0, **o): SEEN.append(dict(kind=kind, east=round(float(x), 2), north=round(float(y), 2), turn=round(float(turn), 3), **o))
SIGN = {'diamond, right turn': ('signturn|signcurve', 1), 'street names': ('signnames', 0), 'stop': ('signstop', 1), 'stop ahead': ('signahead|signcurve', 0), 'speed limit (guess)': ('signspeed', 0), 'diamond (guess)': ('signcurve', 0), 'speed limit 35': ('signspeed35|signspeed', 1), 'signal ahead': ('signlight|signcurve', 2), 'diamond': ('signcurve', 1)}
MAIL = {'gray': 2, 'green': 4, 'black': 6, 'red': 8, 'three': 0, 'two': 1}; TYPE = dict(suv='suv', hatchback='hatch', van='van', sedan='sedan'); n = 0
for t in CARDS['things']:
    k, x, y, note = t['kind'], t['east'], t['north'], t.get('note', ''); n += 1
    if k == 'utility pole':
        main = x > -45; g = nearest(x, y); dx, dy = (0, 1) if main else (g[2], -g[1]); put('poletransrust|poletrans' if 'transformer' in note else 'poleguy' if 'guy' in note else 'pole2arm|pole' if 'two crossarms' in note else 'pole' if 'crossarm' in note else 'pole1', x, y, t['turn'] if 'turn' in t else to(dx, dy) + (np.pi if main else 0), seed=n, **({'up': t['up']} if 'up' in t else {}))       # up: a foot that stands lower than the ground here is known
    elif k == 'utility box': put('pedestal|padbox', x, y, to(-1, 0), seed=0, size=1.25)
    elif k == 'street lamp': g = nearest(x, y, 'Janesville Road'); put('lampflag', x, y, to(g[1], g[2]) - np.pi / 2, seed=n)
    elif k == 'sign': c = SIGN[t['shape']]; put(c[0], x, y, face(t['faces']), seed=t.get('seed', c[1]), **W(t.get('with') or ('gray' if t['shape'].split(' (')[0] in ('diamond', 'speed limit') else None)))
    elif k == 'yard sign': put('boardsale|salesign' if 'thin legs' in note else 'salesign', x, y, face(t['faces']), **W(t.get('with')))
    elif k == 'mailbox': g = nearest(x, y); put('mail3|mailbox' if 'three metal' in note else 'mailbox', x, y, to(g[1], g[2]), seed=next((v for q, v in MAIL.items() if q in note), n % 7), **W(' '.join(q for q in ('tube', 'yellow newspaper', 'stones', 'plastic') if q in note).replace('newspaper', 'tube')), **({'color': next(v for q, v in dict(gray='#857d70', green='#2d6a45', black='#1d1e20', red='#7c1f1c').items() if q in note.split(';')[0].split(',')[0])} if any(q in note.split(',')[0] for q in ('gray', 'black', 'red', 'green')) and 'three' not in note else {}))
    elif k == 'guard post': g = nearest(x, y); m = round(abs(x * 7 + y * 3)); put('guardpost', x, y, to(g[1], g[2]) + ((m * 37) % 11 - 5) * .05, seed=m * 5 + (4 if 'bare' in note else m % 4), **W('%.2f %.2f %.2f' % (t['h'], t['foot'], t['band']) + (' plain' if t.get('plain') else '') if 'foot' in t else None))
    elif k == 'hydrant': g = nearest(x, y); put('hydrant', x, y, to(g[1], g[2]))
    elif k == 'flagpole': put('flagpole', x, y, t.get('turn', 0), seed=n, **W('tall bare' if 'no flag' in note else 'blue limp'))
    elif k == 'hut': put('shed', x - 2.5, y - 1.5, face(0), seed=2, color='#4b3a2b')
    elif k == 'trash cart': g = nearest(x, y); put('cart', x, y, to(g[1], g[2]) + .1, seed=2 if 'dark gray' in note else n)
    elif k == 'culvert end':
        pass       # they stand in PIPES and PITS, where the ditches are
    elif k == 'boulder': put('boulder', *((-56.4, 2.2) if (x, y) == (-58.9, -1.6) else (x, y)), n, seed=t.get('seed', n), **(dict(size=t.get('small', .42)) if t.get('low') or t.get('small') else {}), **({'color': t['color']} if 'color' in t else {}))
    elif k == 'stone bed': [put('boulder', x + (i - 4) * .12 + (i % 3 - 1) * .42, y + (i - 4) * .62, i * 1.7, seed=i + 3, size=[.34, .22, .28][i % 3]) for i in range(9)]
    elif k == 'basketball hoop': put('hoop', x, y, face(t['faces']) if 'faces' in t else to(*((.45, -1) if x > -50 else (.35, 1))), seed=0 if x > -50 else 1, **W(t.get('with')), **({'size': t['size']} if 'size' in t else {}))
    elif k == 'yard lamp': put('lamppost', x, y, to(1, 0), seed=0)
    elif k == 'garden chairs': [put('chair', x + i * 1.1, y - i * .5, to(-1, -.6 + i * .3), seed=i, color=c) for i, c in enumerate(['#3d6f96', '#3d6f96', '#c9692c'])]
    elif k == 'travel trailer': put('trailer', x, y, to(-30.5 + 22.2, 39.0 - 43.2))
    elif k == 'fence' and 'chain' in note:       # up from the sidewalk to the old school, along its front and on over the open slope
        for a, b in zip(t['along'], t['along'][1:]):
            d = np.array(b, float) - a; L = float(np.hypot(*d)); m = max(1, round(L / 3.05)); d /= L
            for i in range(m): put('chainlink', a[0] + d[0] * (i + .5) * L / m, a[1] + d[1] * (i + .5) * L / m, np.arctan2(d[1], d[0]), seed=2 * n + (1 if i == m - 1 else 0), **W('tall'))
    elif k == 'fence':
        e = t['to']; kind, w = ('chainlink', 3.05) if 'chain' in note else ('picket', 2.44); d = np.array(e, float) - [x, y]; L = float(np.hypot(*d)); m = max(1, round(L / w)); d /= L
        for i in range(m): put(kind, x + d[0] * (i + .5) * w, y + d[1] * (i + .5) * w, np.arctan2(d[1], d[0]), seed=2 * n + (1 if i == m - 1 else 0))
    elif k == 'message board': put('board', x, y, face(t['faces']), size=.62)
    elif k == 'pop-up tent': put('tent', x, y, face(330))
    elif k == 'planter': put('planter', x, y, face(330))
    elif k == 'bird bath': put('birdbath', x, y, .4, seed=n, size=.8, **W('clay'))
    elif k == 'boat planter': put('rowboat|planter', x, y, t['turn'], size=t.get('size', .8))
    elif k == 'guy wire guard':       # the yellow tube over the foot of a wire that holds a pole; the wire goes on to the pole
        dx, dy = t['to'][0] - x, t['to'][1] - y; L = float(np.hypot(dx, dy)); put('guyguard', x, y, to(dx, dy), tilt=round(float(np.arctan2(L, t['h'])), 3), **W('L%.1f' % np.hypot(L, t['h'])))
    elif k == 'motorcycle': put('motorcycle', x, y, to(1, .2))
    elif k == 'car': g = nearest(x, y); put('boxtruck' if 'truck' in t['type'] else TYPE.get(t['type'], 'suv'), x, y, to(g[1], g[2]) + (np.pi if n % 2 else 0), color=t['color'], seed=n, **(dict(ladders=1) if 'ladders' in note else {}))
    elif k == 'stake': put('stake', x, y, 0, seed=n, **W(t.get('with')))
    elif k == 'flower bed': EXTRA += [[x + a, y + b, .75, .55, 'shrub'] for a, b in [(-.3, -1.2), (.9, .3), (-.2, 1.5)]]
    elif k == 'shrub' and t.get('as') in GARDEN and 'to' in t: [grow(t['as'], x + (t['to'][0] - x) * i / (t['n'] - 1), y + (t['to'][1] - y) * i / (t['n'] - 1) + (i % 2 - .5) * .16, round(t.get('tone', 1) * (1 + (i * 5 % 4 - 1.5) * .12), 2), t.get('size', 1), t.get('up', 1)) for i in range(t['n'])]       # several grown together to one long bed
    elif k == 'shrub' and t.get('as') in GARDEN: grow(t['as'], x, y, t.get('tone', 1), t.get('size', 1), t.get('up', 1))
    elif k == 'shrub': EXTRA.append([x, y, t.get('h', 1.7), t.get('r', 1.1), t.get('as', 'shrub')] + ([0, t['tone']] if 'tone' in t else []))
    elif k == 'weeds': EXTRA += [[round(x + (t['to'][0] - x) * rng.random(), 1), round(y + (t['to'][1] - y) * rng.random(), 1), round(t['h'] * (.8 + .4 * rng.random()), 2), (lambda r: t.get('r', r))(round(.5 + .3 * rng.random(), 2)), 'weeds'] for _ in range(t['n'])]
    elif k == 'spreading juniper' and t.get('as') == 'spread': grow('spread', x, y, t.get('tone', 1), t.get('size', 1), t.get('up', 1))
    elif k == 'spreading juniper': EXTRA.append([x, y, t.get('h', .8), t.get('r', 2.9), 'juniper'] + ([0, t['tone']] if 'tone' in t else []))
    elif k == 'hedge': m = max(1, round(float(np.hypot(t['to'][0] - x, t['to'][1] - y)) / 1.05)); EXTRA += [[round(x + (t['to'][0] - x) * i / m, 2), round(y + (t['to'][1] - y) * i / m, 2), t.get('h', 1.5), .62, 'hedge'] + ([0, t['tone']] if 'tone' in t else []) for i in range(m + 1)]
    elif k == 'flower pots': put('flowerpots', x, y, to(-1, 0))
    elif k == 'stone planter': put('planterstone', x, y, to(1, 0))
# undergrowth: below the trees at the road the photos show leaves down to the grass
for x0, y0, x1, y1, m in [(-31.5, -72.5, -30, -80, 3), (-29.5, -80, -27.5, -90, 3), (-27, -96, -26, -106, 4), (-60, -18, -64, -34, 7), (-63, 12, -68, 34, 13), (-66, 6, -73, 16, 5), (-81, 97, -85, 101, 3), (-58.2, -10.2, -83, -2.2, 13), (-108, 92, -124, 92, 6), (-31, 2, -29, 8, 3)]:
    for i in range(m): u = rng.random(); EXTRA.append([round(x0 + (x1 - x0) * (i + rng.random()) / m + (rng.random() - .5) * 2.4, 1), round(y0 + (y1 - y0) * (i + rng.random()) / m + (rng.random() - .5) * 2.4, 1), round(1.2 + 1.7 * u, 1), round(.9 + .8 * u, 1), 'shrub'] + ([0, .4] if x0 == -58.2 else [0, .5] if x0 < -58 and y0 < 30 else [0, .42] if x0 < -26 and x0 > -34 and y0 < -70 else [0, .75] if x0 > -34 else []))
# cars on drives that no street photo shows (the photos of June 2020 show the drives of the houses at the road empty: they stay empty)
for k, x, y, turn, c in [('sedan', 1.2, -110.6, -.55, '#c9cdd0'), ('cross', 27.4, -80.4, -.25, '#23282b'), ('sedan', 163.6, -78, -.28, '#7a1a1c'), ('van', -73.5, 173, -1.571, '#b9a88a'), ('hatch', -80.5, 172.6, 1.571, '#1f3d66'), ('boxy', -106.4, 172.7, 1.571, '#8b8f86'), ('pickup', -110.6, 115, 1.76, '#5c6167')]: put(k, x, y, turn, color=c)
for i, (a, b) in enumerate(PIPES): put('culvert', (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, to(b[0] - a[0], b[1] - a[1]), seed=i, lie=[1.3, .3], up=.01, **W('long'))
for i, (x, y, a, lean, w) in enumerate(PITS): put('culvert', x, y, face(a), seed=i + 3, roll=lean, **W('pit' + w))
for (x0, y0), (x1, y1) in PIPES:       # grass that no mower reaches, along both sides of the troughs
    for i in range(7): t = (i + .5) / 7; k = np.hypot(x1 - x0, y1 - y0); e = 1 if i % 2 else -1; EXTRA.append([round(x0 + (x1 - x0) * t - (y1 - y0) / k * e * (.40 + .10 * t), 2), round(y0 + (y1 - y0) * t + (x1 - x0) / k * e * (.40 + .10 * t), 2), round(.20 + .12 * rng.random(), 2), round(.20 + .08 * rng.random(), 2), 'weeds', 0, .8])
for x, y, h, r in [(-34.95, -153.4, .52, .42), (-35.6, -153.6, .6, .45), (-35.2, -152.2, .55, .45), (-34.9, -151.2, .5, .42), (-36.4, -152.9, .6, .5), (-35.9, -151.5, .55, .5)]: EXTRA.append([x, y, h, r, 'weeds', 0, .54])       # tall grass where the mower does not go, at the corner of the photo A41
for x, y, h, r in [(-40.62, 33.38, .56, .32), (-40.32, 33.60, .66, .38), (-39.95, 33.35, .70, .38), (-40.10, 33.95, .56, .36), (-40.72, 33.80, .36, .28), (-41.15, 33.62, .20, .20), (-41.45, 33.30, .22, .20), (-41.85, 32.75, .26, .22), (-42.25, 32.55, .24, .22), (-42.7, 32.30, .22, .22)]: EXTRA.append([x, y, h, r, 'weeds', 0, .9])       # the slab over the ditch at the drive of the log house is half grown over (photo A24)
# what grows in the beds, as A16 shows it (the big ones are things in the list above): a light fern, flowers, more broad leaves on the side that no photo shows
for x, y, h, r, k, tone in [(-106.15, 56.85, .5, .3, 'weeds', 1), (-106.2, 53.5, .44, .32, 'hedge', .9), (-101.8, 80.8, .36, .26, 'hedge', .7), (-90.4, 87.6, .45, .34, 'hedge', 1)]: EXTRA.append([x, y, h, r, k, 0, tone])
# the school as A41 shows it: four slim dark arborvitae at its left corner; before the long annex a low hedge that nobody has cut for a while, pale tall weeds at the fence, grass along its foot
for x, y, h, r in [(-2.4, -177.1, 5.0, .14), (-3.25, -177.05, 5.6, .14), (-4.75, -177.35, 5.7, .15), (-5.45, -177.6, 4.1, .08)]: EXTRA.append([x, y, h, r, 'hedge', 0, .85])
for i in range(10): f = i / 9 * 5; EXTRA.append([round(1.9 + 4 * f, 2), round(-175.3 + 2.5 * f + (i * 7 % 5 - 2) * .1, 2), round(float(np.interp(f, range(6), [.30, .55, .58, .48, .34, .30])), 2), round(1.30 + .12 * (i * 3 % 4), 2), 'shrub', 0, round(.20 + .05 * (i % 3), 2)])          # its top measured in A41: the strip of wall under the roof stays free
for x, y, h, r in [(5.0, -163.2, 1.0, .6), (4.2, -163.9, 1.1, .65), (3.3, -164.5, .9, .6), (-1.6, -175.4, .6, .5), *[(-2.8 - 1.9 * i, -176.85 - .9 * i, .44 + .06 * (i * 5 % 3), .6) for i in range(5)]]: EXTRA.append([round(x, 2), round(y, 2), h, r, 'weeds'])
# the wires: from pole to pole
LINES = [q['along'] for q in CARDS['wires']['lines']]
# back yards that no street photo looks into: what lies on the lawns there is made up, out of kinds that exist. a goes along Janesville Road, b away from it (meters)
ALONG = float(np.arctan2(.523, .852)); lot = lambda x, y, a=0, b=0, t=ALONG: (round(float(x + np.cos(t) * a - np.sin(t) * b), 2), round(float(y + np.sin(t) * a + np.cos(t) * b), 2)); luck = np.random.default_rng(23)
def plot(x, y, long, wide, many, up=.12, old=.55, gap=.85, t=ALONG):       # vegetable beds side by side, dark soil. Every plant is a bush of its own and costs as much as one, so the low rows are painted on the ground (green stripes) and only a few plants stand in them
    for j in range(many):
        b = j * (wide + gap); BEDS.append(dict(p=[lot(x, y, a, b + c, t) for a, c in [(0, 0), (long * .5, -.06), (long, .04), (long + .05, wide), (long * .5, wide + .07), (-.04, wide - .03)]], up=up, old=old)); k = j % 3
        for c, green in [(.30, [.055, .092, .018]), (.70, [.080, .118, .022])]: STRIPES.append(dict(p=[lot(x, y, .3 + long * f, b + wide * c + (luck.random() - .5) * .08, t) for f in (0, .3, .62, .9)], w=.20 if k else .26, color=green, much=.9))
        for i in range([2, 0, 3][k]): px, py = lot(x, y, long * (i + .5) / [2, 1, 3][k], b + wide * (.5 if not k else .32 + .36 * (i % 2)), t); EXTRA.append([px, py, round([.42, 0, .95][k] * (.85 + .3 * luck.random()), 2), [.52, 0, .16][k], 'hedge', 0, round([1.5, 0, 1.0][k] * (.9 + .2 * luck.random()), 2)])
def fence(kind, a, b, w):       # a row of fence pieces from a to b, the last one with a post at both ends
    d = np.array(b) - a; L = float(np.hypot(*d)); m = max(1, round(L / w)); d /= L
    for i in range(m): put(kind, a[0] + d[0] * (i + .5) * w, a[1] + d[1] * (i + .5) * w, np.arctan2(d[1], d[0]), seed=60 + 2 * i + (1 if i == m - 1 else 0))
def slabs(p, step=1.05, size=.43):       # stepping stones on the lawn
    s = 0.
    for a, b in zip(p, p[1:]):
        L = float(np.hypot(b[0] - a[0], b[1] - a[1])); d = (np.array(b) - a) / L
        while s < L: c = np.array(a) + d * s; k = size * (.9 + .25 * luck.random()); PAVED.append(['walk', [[round(float(c[0] + (d[0] * u - d[1] * v) * k), 2), round(float(c[1] + (d[1] * u + d[0] * v) * k), 2)] for u, v in [(-.75, -1), (.7, -1.1), (.8, 1), (-.7, 1.05)]]]); s += step
        s -= L
plot(6.5, -36.5, 6.4, 1.35, 3, gap=1.2); fence('railfence', lot(6.5, -36.5, -1.6, -2.3), lot(6.5, -36.5, 10.6, -2.3), 3.05); fence('railfence', lot(6.5, -36.5, -1.6, 9.9), lot(6.5, -36.5, 10.6, 9.9), 3.05); fence('railfence', lot(6.5, -36.5, 10.6, -2.3), lot(6.5, -36.5, 10.6, 9.9), 3.05); put('shed', *lot(6.5, -36.5, 13.6, 3), face(238.4), seed=3, color='#6d7f86'); put('wheelbarrow', *lot(6.5, -36.5, 7.6, 4.2), 2.2, seed=1); slabs([(-6.6, -31.2), (-2.2, -30.2), (1.6, -31.4), lot(6.5, -36.5, -1.4, 2.4)])
plot(-4.6, -86.6, 4.2, 1.2, 2, up=.1); put('firewood', *lot(-11.6, -90.9, 6.4, 3.4), ALONG + np.pi / 2, seed=4); slabs([lot(-4.6, -86.6, 1.2, -1.2), (2.6, -86.2), (8.4, -82.8), (12.6, -79.6)])
plot(38.6, -86.4, 5, 1.35, 2, up=0); fence('privacy', (49.7, -87.1), (39.5, -70.5), 2.44); put('shed', 41, -67.6, face(148.4), seed=1, color='#8a5a45'); put('firewood', 33, -80.4, ALONG, seed=6); slabs([(31.4, -83.6), (33.6, -85.2), (37.4, -86.2)])
# the strip of lawn between the crowns: a way of slabs from the garage to the houses, a round bed with flowers beside it, a table
slabs([(-9.4, -37.6), (-8.2, -43), (-5.8, -49.5), (-3.4, -55), (.6, -60.6), (5.4, -65.4), (11.6, -69.8)]); BEDS.append(dict(p=oval(-2.6, -49.6, 2.7, 1.6, 1.0), up=.12, old=.3)); put('picnic', 3.4, -57.4, ALONG + .5, seed=1); [put('chair', x, y, to(*d), seed=i + 11, color='#e2ddcf') for i, (x, y, d) in enumerate([(-8.6, -51.6, (1, .3)), (-8.2, -53.2, (1, .5))])]
for i in range(3): q = i / 3 * 2 * np.pi + .4; EXTRA.append([round(float(-2.6 + 1.7 * np.cos(q) * .55 - 1.0 * np.sin(q) * .85), 2), round(float(-49.6 + 1.7 * np.cos(q) * .85 + 1.0 * np.sin(q) * .55), 2), round(.42 + .14 * luck.random(), 2), round(.5 + .1 * luck.random(), 2), 'flower' if i else 'hedge', 0, 1.2])
# west of the street, where the lots lie square to it
plot(-128, -47.5, 5.6, 1.35, 2, t=.06); fence('picket', (-114.8, -57.4), (-114, -37.9), 2.44); put('firewood', -122.6, -55.4, .14, seed=8); put('wheelbarrow', -120.8, -45.2, 2.6, seed=3); slabs([(-126.4, -55.2), (-125.9, -51.6), (-124.6, -48.6)])
plot(-61.5, 116.5, 5.6, 1.35, 2, t=0); slabs([(-61.8, 108.6), (-61.4, 112), (-60.2, 114.8)])
PEOPLE = [dict(who=0, x=-55.6, y=-46.8, yaw=2.2, move='talk'), dict(who=8, x=-54.2, y=-47.7, yaw=-.95, move='stand'), dict(who=2, x=-31.4, y=33.8, yaw=-1.9, move='look'), dict(who=6, x=-56.6, y=-70.6, yaw=1.2, move='look'), dict(who=3, x=-30.0, y=45.4, yaw=-1.2, move='stand'), dict(who=9, path=[[-66, -56], [-58.6, -57.5], [-58.2, -66], [-64, -68]], move='walk', at0=.3)]
k = SCHOOL['line'].split('|'); HOUSES = line('houses.txt') + ['1 9.7 9.6 0 |' + k[1] + '| ']       # the brick school, which is on no map any more
for j in range(len(G)):       # the photos show the lawn at the raised ranch half a meter higher than the survey's net
    for i in range(len(G[0])): G[j][i] += int(round(5 * np.exp(-(((i - 18) * 10 + 17) ** 2 + ((j - 18) * 10 - 53) ** 2) / 15 ** 2)))
for e, n, d in [(-40, 40, 2), (-40, 50, 3), (-60, -50, -1), (-60, -80, -3), (-40, 30, 2)]: G[(n + 180) // 10][(e + 180) // 10] += d       # tenths of a meter: at the drives, where two photos agree within a hand's breadth that the ten-meter net is off (the outlines from above are right)
T += EXTRA; J = dict(lines=LINES, seen=SEEN, people=PEOPLE, bands=BANDS, aprons=[dict(p=p, color=FRESH) for p in APRON], even=[[-30, -151.5, 9.5]], kerbs=KERBS, ownCurb=[[-42, -163, -30, -136]], plates=PLATES, wide=WIDE, stripes=STRIPES, known=KNOWN, stain=STAIN, shoulder=SHOULDER, rough=ROUGH, pale=[-.04, -2.6, 1.62], slab=[.136, .121, .083], ditches=DITCH, finer=FINER, tones=TONES, keep=[[t[0], t[1], t[3]] for t in real if max(abs(t[0]), abs(t[1])) > 190] + [[q['east'], q['north'], .3] for q in SEEN if max(abs(q['east']), abs(q['north'])) > 190], name='Brookside Drive at Janesville Road, Muskego, Wisconsin', lat=42.9237, lon=-88.0989, half=190, step=10, shade=[-150, 185, -125, 200], shadeLow=[-125, 60, -95, 185], curbs=36, ground=G, across=A, roads=R, walks=WALKS, paved=[dict(kind=k, p=p) for k, p in PAVED], beds=BEDS, banks=BANKS, gone=GONE, told=TOLD, wild=WILD, open=OPEN, cracks=CRACKS, hay=HAY, woods=WOODS, trees=T, houses=HOUSES); (OUT / 'brookside.json').write_text(json.dumps(J, separators=(',', ':'))); print('brookside.json', (OUT / 'brookside.json').stat().st_size, 'bytes')
C = {k: CARDS[k] for k in ('about', 'houses')}; C['about'] = {k: v for k, v in C['about'].items() if k in ('what', 'source', 'units', 'seen')}; C['houses'] = [{k: v for k, v in h.items() if k != 'photos'} for h in C['houses']] + [dict({k: SCHOOL[k] for k in ('front', 'paint', 'trim', 'roof', 'floor')}, id=1, building='school', plain=1, seen=3, w=12.3, d=10.6, eave=4.75, ridge=8.0, panel='#A35B49', wood='#4E3F38', edge='#362C23', low='#8D5B43', wing=dict(side='left', w=34, d=14, h=2.56, gap=4.2, back=1.94, top=1.1, paint='#8E7A53', panel='#AD9B74', edge='#332828'))]; (OUT / 'brookside_cards.json').write_text(json.dumps(C, separators=(',', ':'), ensure_ascii=False)); print('cards', (OUT / 'brookside_cards.json').stat().st_size)
if len(sys.argv) > 3:
    v = air.copy()
    for r in R: cv2.polylines(v, [P(r['p'])], False, (0, 0, 255), 1)
    for k, p in PAVED: cv2.polylines(v, [P(p)], True, dict(concrete=(255, 255, 0), old=(255, 0, 255), gravel=(0, 160, 255), walk=(0, 255, 255))[k], 1)
    for x, y, h, r, k, *_ in T: cv2.circle(v, (int((x + 190) * S), int((190 - y) * S)), int(r * S), dict(maple=(0, 255, 128), spruce=(255, 200, 0), oak=(0, 128, 255), ash=(200, 255, 200), crimson=(180, 0, 180), locust=(0, 255, 255), pine=(120, 120, 0), dead=(90, 90, 90), birch=(230, 230, 180)).get(k, (255, 255, 255)), 1)
    for p in WILD: cv2.polylines(v, [P(p)], True, (0, 255, 0), 1)
    for p in HAY: cv2.polylines(v, [P(p)], True, (0, 220, 255), 1)
    for p in WOODS: cv2.polylines(v, [P(p)], True, (255, 90, 0), 1)
    for l in line('houses.txt'): cv2.polylines(v, [P([[float(x) for x in q.split()] for q in l.split('|')[1].split(',')])], True, (255, 255, 255), 1)
    cv2.imwrite(sys.argv[3], cv2.resize(v[180:1500, 200:1300], None, fx=1.15, fy=1.15, interpolation=cv2.INTER_AREA), [1, 88])
