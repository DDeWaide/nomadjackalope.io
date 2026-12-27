"""The great hare on the table: the studio's own jackalope, 150 m tall, trodden into the grass as a trail. It is drawn into data/trail.png, the map of how far the nearest trail is,
so the ground, the grass and the feet all know it. Running this twice changes nothing.
usage: python3 _badlands/bake/10_hare.py [picture for a look]"""
import json, pathlib, sys, cv2, numpy as np
from PIL import Image
R = pathlib.Path(__file__).resolve().parents[2]; D = R / 'badlands/data'; W = json.loads((D / 'world.json').read_text()); B = W['trail_box']
WIDE = 3.2                                                # metres of bare ground to a line: the chalk horses of England have about as much, and it has to be seen from 200 m up
C, TALL, FROM = (-2449., 221.), 150., (-2316., 305.)      # its middle, its height in metres, and where one stands to see it upright: the top of the green trail
src = np.array(Image.open(R / '_home/art/jack/cut.png').convert('RGBA')); a = src[..., 3]; ys, xs = np.where(a > 128); a = a[ys.min():ys.max() + 1, xs.min():xs.max() + 1]; h, w = a.shape; oy, ox = ys.min(), xs.min()
m = (cv2.GaussianBlur(a.astype(np.float32), (0, 0), 7) > 118).astype(np.uint8); cs, _ = cv2.findContours(m, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
L = [cv2.approxPolyDP(c, 4.5, True)[:, 0].astype(float) for c in cs if cv2.contourArea(c) > 900]; L = [np.vstack([p, p[:1]]) for p in L]
s = 1120 / 900; at = lambda *q: np.array([[x * s - ox, y * s - oy] for x, y in q], float)            # places inside him, read off the picture at 530 x 900
L += [at((128, 266), (210, 318), (300, 362), (400, 412)), at((214, 590), (240, 588), (262, 622), (258, 664), (236, 678), (206, 650), (200, 612), (214, 590)), at((352, 268), (352, 278)), at((178, 372), (268, 380), (262, 452), (174, 440), (178, 372))]
f = np.array([C[0] - FROM[0], C[1] - FROM[1]]); f /= np.hypot(*f); r = np.array([-f[1], f[0]]); k = TALL / h
lines = [np.array([C + r * (x - w / 2) * k + f * (h / 2 - y) * k for x, y in p]) for p in L]
im = np.array(Image.open(D / 'trail.png')); whole = im if im.ndim == 2 else im[..., 0].copy(); g = whole[:B['h'], :B['w']]; zz, xx = np.mgrid[0:B['h'], 0:B['w']]; X = B['x0'] + .5 + xx; Z = B['z0'] + .5 + zz; best = np.full(g.shape, 1e9)
allp = np.vstack(lines); box = (X > allp[:, 0].min() - 34) & (X < allp[:, 0].max() + 34) & (Z > allp[:, 1].min() - 34) & (Z < allp[:, 1].max() + 34); bx, bz = X[box], Z[box]; d = np.full(bx.shape, 1e9)
for p in lines:
    for q, e in zip(p[:-1], p[1:]):
        v = e - q; l = max(float(v @ v), 1e-9); t = np.clip(((bx - q[0]) * v[0] + (bz - q[1]) * v[1]) / l, 0, 1); d = np.minimum(d, np.hypot(bx - q[0] - t * v[0], bz - q[1] - t * v[1]))
best[box] = np.maximum(d - WIDE / 2 + .40, 0); new = np.minimum(g, np.clip(np.round(best * 8), 0, 255)).astype(np.uint8)
print('lines', len(lines), 'points', len(allp), 'm of path', round(sum(np.hypot(*np.diff(p, axis=0).T).sum() for p in lines)), 'cells changed', int((new != g).sum()), 'x', allp[:, 0].min().round(), allp[:, 0].max().round(), 'z', allp[:, 1].min().round(), allp[:, 1].max().round())
if len(sys.argv) > 1: Image.fromarray(255 - new[box.any(1)][:, box.any(0)]).save(sys.argv[1])
whole = whole.copy(); whole[:B['h'], :B['w']] = new          # the green trail's sheet is the uppermost one
Image.fromarray(whole).save(D / 'trail.png', optimize=True)
W['hare'] = [C[0], C[1], round(TALL / 2)]; (D / 'world.json').write_text(json.dumps(W, indent=1))
