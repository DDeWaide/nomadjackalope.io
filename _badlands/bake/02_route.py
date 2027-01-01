"""Damon's sketch on the paper map -> the green trail and the mark in map coordinates.
usage: python3 _badlands/bake/02_route.py MAP_PHOTO.jpg MARKED_COPY.png [CHECK.jpg]
The two pictures are Damon's own and are not kept in this repository; what this script reads from them is kept in data/route.json.
How: the photo of the paper map is laid on the elevation grid by matching where its contour lines crowd together with where the
ground is steep. The marked copy is the same photo, smaller, with a green line and a red mark drawn on it."""
import json, pathlib, sys
import numpy as np, cv2
from PIL import Image, ImageOps
DATA = pathlib.Path(__file__).resolve().parents[1] / 'data'
g = json.loads((DATA / 'grid.json').read_text()); h = np.load(DATA / 'measured.npy'); CELL = g['cell']
ph = np.asarray(ImageOps.exif_transpose(Image.open(sys.argv[1])).convert('RGB')).astype(np.float32)
mk = np.asarray(Image.open(sys.argv[2]).convert('RGB')).astype(np.int32)

# 1. where the lines crowd on the photo, and where the ground is steep
R, G, B = ph[..., 0], ph[..., 1], ph[..., 2]
brown = np.clip((R - B - 18) / 60, 0, 1) * (R > G) * (G > B); brown[:270] = 0
Dp = cv2.GaussianBlur(brown, (0, 0), 5)
gy, gx = np.gradient(h, CELL); slope = np.hypot(gx, gy)
Dd = cv2.GaussianBlur(np.clip(slope * 1.4, 0, 1).astype(np.float32), (0, 0), 2.9)

# 2. first guess from the map's own grid: easting 718 km stands at x = 734 px on the photo, 219 px to the km, sheet top at y = 264
k = .219 * CELL
M = np.array([[k, 0, 734 + (g['e0'] + CELL / 2 - 718000) * .219], [0, k, 264 + (g['sheet_top_n'] + 7 - g['n1'] + CELL / 2) * .219]], np.float32)
def laid(M, src=Dp): return cv2.warpAffine(src, M[:2], (g['w'], g['h']), flags=cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP)
# 3. slide it to the best fit, then let it turn, stretch and tilt
w0 = laid(M); T = w0[130:830, 180:1380]; r = cv2.matchTemplate(Dd, T, cv2.TM_CCOEFF_NORMED); _, best, _, loc = cv2.minMaxLoc(r)
sx, sy = loc[0] - 180, loc[1] - 130; M[0, 2] -= k * sx; M[1, 2] -= k * sy
print('slide: %d, %d cells (%.0f m, %.0f m), fit %.3f' % (sx, sy, sx * CELL, sy * CELL, best))
crit = (cv2.TERM_CRITERIA_EPS | cv2.TERM_CRITERIA_COUNT, 300, 1e-7)
cc, M = cv2.findTransformECC(Dd, Dp, M, cv2.MOTION_AFFINE, crit, None, 5); print('turn and stretch: fit %.3f' % cc)
Hm = np.vstack([M, [0, 0, 1]]).astype(np.float32)
try:
    cc2, Hm2 = cv2.findTransformECC(Dd, Dp, Hm, cv2.MOTION_HOMOGRAPHY, crit, None, 5)
    if cc2 > cc: Hm, cc = Hm2, cc2; print('tilt: fit %.3f' % cc)
except cv2.error as e: print('tilt step skipped', str(e)[:80])
sc = np.hypot(Hm[0, 0], Hm[1, 0]) / CELL * 1000; rot = np.degrees(np.arctan2(Hm[1, 0], Hm[0, 0]))
print('photo scale %.1f px to the km, turned %.2f degrees' % (sc, rot))
Hi = np.linalg.inv(Hm)                                   # photo px -> grid cells
def to_map(pts):
    p = cv2.perspectiveTransform(np.asarray(pts, np.float32).reshape(-1, 1, 2), Hi).reshape(-1, 2)
    return np.c_[g['e0'] + (p[:, 0] + .5) * CELL, g['n1'] - (p[:, 1] + .5) * CELL], p

# 4. the strokes: the marked copy is the photo at .248 of its size, shifted by (2, 6)
r_, g_, b_ = mk[..., 0], mk[..., 1], mk[..., 2]
green = (g_ > 170) & (r_ < 140) & (b_ < 140) & (g_ - np.maximum(r_, b_) > 70); red = (r_ > 170) & (g_ < 110) & (b_ < 110) & (r_ - np.maximum(g_, b_) > 80)
S, OX, OY = .248, 2, 6
ys, xs = np.nonzero(green); line = []
rows = sorted(set(ys)); wide = [y for y in rows if np.ptp(xs[ys == y]) > 9]                 # the hook at the foot runs sideways
for y in rows:
    if y in wide: continue
    line.append((xs[ys == y].mean(), y))
if wide:                                                                                      # follow the hook from the line's foot to its far end
    hx = xs[np.isin(ys, wide)]; hy = ys[np.isin(ys, wide)]; x_end = line[-1][0]
    order = np.argsort(-hx) if abs(hx.min() - x_end) > abs(hx.max() - x_end) else np.argsort(hx)
    for x in sorted(set(hx[order]), reverse=abs(hx.min() - x_end) > abs(hx.max() - x_end)):
        if abs(x - x_end) > 3: line.append((x, hy[hx == x].mean()))
line = np.array(line, np.float32); line_ph = (line + [OX, OY]) / S
ry, rx = np.nonzero(red); mark_ph = (np.array([[rx.mean(), ry.mean()]], np.float32) + [OX, OY]) / S
trail, trail_px = to_map(line_ph); mark, mark_px = to_map(mark_ph)
# thin the trail to a point every 25 m or so
keep = [0]
for i in range(1, len(trail)):
    if np.hypot(*(trail[i] - trail[keep[-1]])) >= 25 or i == len(trail) - 1: keep.append(i)
trail = trail[keep]; trail_px = trail_px[keep]
def hgt(p): return float(h[int(np.clip(round(p[1]), 0, g['h'] - 1)), int(np.clip(round(p[0]), 0, g['w'] - 1))])
length = float(np.hypot(*np.diff(trail, axis=0).T).sum())
out = dict(trail=[[round(float(e), 1), round(float(n), 1)] for e, n in trail], mark=[round(float(mark[0, 0]), 1), round(float(mark[0, 1]), 1)],
           fit=round(float(cc), 3), note="Damon's sketch on the Quinn Table SE sheet, December 24, 2026: the green trail, drawn from the basin upward, and the mark for the lights. Laid on the elevation grid by matching contour lines to steep ground.")
(DATA / 'route.json').write_text(json.dumps(out, indent=1))
print('trail: %d points, %.0f m long, from %.0f m (%.0f ft) to %.0f m (%.0f ft); mark at %.0f E %.0f N, %.0f m (%.0f ft)' % (len(trail), length, hgt(trail_px[0]), hgt(trail_px[0]) * 3.28084, hgt(trail_px[-1]), hgt(trail_px[-1]) * 3.28084, mark[0, 0], mark[0, 1], hgt(mark_px[0]), hgt(mark_px[0]) * 3.28084))
if len(sys.argv) > 3:                                    # a picture to check by eye: the ground's own 100 ft lines drawn over the photo laid on the grid
    base = cv2.warpPerspective(ph, Hm, (g['w'], g['h']), flags=cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP).astype(np.uint8)
    ft = h * 3.28084; lines = np.zeros(h.shape, bool)
    for lv in range(2500, 3300, 100): c = ft >= lv; lines |= c ^ np.roll(c, 1, 0); lines |= c ^ np.roll(c, 1, 1)
    base[lines] = (20, 60, 255)
    big = cv2.resize(base, None, fx=2, fy=2, interpolation=cv2.INTER_LINEAR)
    for a, b in zip(trail_px[:-1], trail_px[1:]): cv2.line(big, (int(a[0] * 2), int(a[1] * 2)), (int(b[0] * 2), int(b[1] * 2)), (0, 200, 60), 3, cv2.LINE_AA)
    cv2.circle(big, (int(mark_px[0, 0] * 2), int(mark_px[0, 1] * 2)), 9, (230, 20, 20), 3, cv2.LINE_AA)
    cx, cy = int(mark_px[0, 0] * 2), int(trail_px[:, 1].mean() * 2); crop = big[max(0, cy - 620):cy + 620, max(0, cx - 700):cx + 700]
    Image.fromarray(crop).save(sys.argv[3], quality=88); print('picture', sys.argv[3], crop.shape)
