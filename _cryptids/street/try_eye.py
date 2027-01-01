"""python3 try_eye.py [OUT.jpg]: does eye.js find a house in a photo, does it notice the tree in front, and does it read the right color?
The photos are made up here with OpenCV, whose camera has nothing to do with ours; try_eye.mjs reads them."""
import sys, json, math, tempfile, pathlib, subprocess, numpy as np, cv2
D = pathlib.Path(tempfile.mkdtemp()); R = np.random.RandomState(5); LAT, LON = 42.92, -88.09; K = 111320 * math.cos(math.radians(LAT)); jobs = []; sheet = []
PAINT = dict(red=(168, 52, 44), blue=(110, 138, 164), white=(232, 230, 224), gray=(142, 144, 146), yellow=(214, 188, 110), brown=(122, 92, 70), cream=(222, 208, 178), sage=(150, 158, 138))
def noise(h, w, s, a): return cv2.resize(R.normal(0, 1, (max(2, h // s), max(2, w // s))).astype(np.float32), (w, h), interpolation=cv2.INTER_CUBIC)[..., None] * a
for n in range(40):
    pano = n % 5 == 4; W, H = (2000, 1000) if pano else [(1000, 400), (1024, 768), (1000, 562)][n % 3]; S = max(W, H); f, k1, k2 = [(.452, -.028, .0087), (.62, -.05, .01), (.85, .02, 0)][n % 3]; yaw = R.uniform(0, 360); a = math.radians(yaw); pit, rol = np.radians(R.normal(0, 2.5, 2)); cam = np.array([R.uniform(-900, 900), R.uniform(-900, 900)])
    M = np.array([[math.cos(a), -math.sin(a), 0], [0, 0, -1], [math.sin(a), math.cos(a), 0]]); M = cv2.Rodrigues(np.array([pit, 0, 0]))[0] @ cv2.Rodrigues(np.array([0, 0, rol]))[0] @ M; rv = cv2.Rodrigues(M)[0].ravel()
    def see(P):
        P = np.asarray(P, float) - np.array([*cam, 0]); q = P @ M.T
        if pano: return np.stack([(.5 + np.arctan2(q[:, 0], q[:, 2]) / 2 / math.pi) * W, (.5 + np.arctan2(q[:, 1], np.hypot(q[:, 0], q[:, 2])) / math.pi) * H], 1)
        return cv2.projectPoints(P.reshape(-1, 1, 3), rv, np.zeros(3), np.array([[f * S, 0, W / 2], [0, f * S, H / 2], [0, 0, 1]]), np.array([k1, k2, 0, 0, 0]))[0].reshape(-1, 2)
    im = np.zeros((H, W, 3), np.float32); yy = np.linspace(0, 1, H)[:, None, None]; im[:] = (np.array([98, 142, 196]) * (1 - yy * .5) + np.array([200, 214, 226]) * yy * .5); cl = noise(H, W, 60, 1); im = np.where(cl > .5, np.array([236., 238, 240]), im)                      # sky and clouds
    who = np.zeros((H, W), np.uint8); alone = {}                                # which house each pixel belongs to, and which pixels its walls would have if nothing stood in front
    def fill(pts, c, i=0, wall=None):
        q = [np.round(see(pts) * 16).astype(int)]; cv2.fillPoly(im, q, [float(v) for v in c], cv2.LINE_AA, 4); cv2.fillPoly(who, q, int(i), 8, 4)
        if wall is not None: cv2.fillPoly(alone.setdefault(wall, np.zeros((H, W), np.uint8)), q, 1, 8, 4)
    fw = np.array([math.sin(a), math.cos(a)]); rt = np.array([math.cos(a), -math.sin(a)]); at = lambda x, y, z: [*(cam + rt * x + fw * y), z]
    ground = np.zeros((H, W), np.uint8); g = [at(x, y, -2) for x, y in [(-400, 2.2), *[(-400 + 20 * i, 2.2) for i in range(41)], (400, 2.2), (900, 900), (-900, 900)]]; xs, ys = np.meshgrid(np.arange(W), np.arange(H))
    # what is below the horizon is grass, and a strip of it is road: worked out for every pixel, backwards
    if pano: l, b = (xs / W - .5) * 2 * math.pi, (ys / H - .5) * math.pi; ray = np.stack([np.sin(l) * np.cos(b), np.sin(b), np.cos(l) * np.cos(b)], -1)
    else: u = cv2.undistortPoints(np.stack([xs, ys], -1).reshape(-1, 1, 2).astype(np.float64), np.array([[f * S, 0, W / 2], [0, f * S, H / 2], [0, 0, 1]]), np.array([k1, k2, 0, 0, 0])).reshape(H, W, 2); ray = np.concatenate([u, np.ones((H, W, 1))], -1)
    w = ray @ M; t = np.where(w[..., 2] < -1e-4, -2 / np.minimum(w[..., 2], -1e-4), 1e9); gx, gy = w[..., 0] * t, w[..., 1] * t; side = gx * rt[0] + gy * rt[1]; land = t < 1e8; im[land] = (np.array([96, 128, 62]) + noise(H, W, 2, 16))[land]; road = land & (np.abs(side + 1.8) < 4); im[road] = (np.array([128, 127, 126]) + noise(H, W, 2, 8))[road]
    hs = []; free = R.permutation(6)
    for q in range(3):
        s, far = free[q] % 2 * 2 - 1, [16, 30, 46][free[q] // 2]; name = list(PAINT)[R.randint(len(PAINT))]; lat = s * R.uniform(13, 22); wd, dp = R.uniform(9, 15), R.uniform(7, 10); up = R.choice([0, 0, 1.5]); hs.append(dict(name=name, c=(lat, far), wd=wd, dp=dp, up=up, tree=R.choice([0, 0, .5, 1.])))
    for no, h in enumerate(sorted(hs, key=lambda h: -math.hypot(*h['c'])), 1):
        h['no'] = no
        x, y = h['c']; w2, d2 = h['dp'] / 2, h['wd'] / 2; F = [(x - w2, y - d2), (x + w2, y - d2), (x + w2, y + d2), (x - w2, y + d2)]; h['p'] = [list(cam + rt * p[0] + fw * p[1]) for p in F]; z0 = -2 + h['up']; col = np.array(PAINT[h['name']], float)
        faces = sorted(range(4), key=lambda i: -math.hypot((F[i][0] + F[(i + 1) % 4][0]) / 2, (F[i][1] + F[(i + 1) % 4][1]) / 2)); sub = lambda p, q, z, m=12: [at(p[0] + (q[0] - p[0]) * k / m, p[1] + (q[1] - p[1]) * k / m, z) for k in range(m + 1)]
        for i in faces:
            p, q = F[i], F[(i + 1) % 4]; L = math.dist(p, q); shade = .82 + .18 * (i % 2); fill(sub(p, q, z0) + sub(p, q, z0 + 2.9)[::-1], col * shade, no, no)
            for k in range(int(L // 3.2)): c0, c1 = (k * 3.2 + 1) / L, (k * 3.2 + 2.1) / L; m = lambda c: (p[0] + (q[0] - p[0]) * c, p[1] + (q[1] - p[1]) * c); fill(sub(m(c0), m(c1), z0 + 1, 2) + sub(m(c0), m(c1), z0 + 2.2, 2)[::-1], (52, 58, 66), no)
        mid = [(F[0][0] + F[1][0]) / 2, (F[0][1] + F[1][1]) / 2], [(F[2][0] + F[3][0]) / 2, (F[2][1] + F[3][1]) / 2]
        for i, (p, q) in enumerate([(F[0], F[3]), (F[1], F[2])]): fill(sub(p, q, z0 + 2.9) + sub(mid[0], mid[1], z0 + 5.4)[::-1], (84, 78, 74))
        if h['tree']:                                                        # a tree in front of a part of the wall that looks at the street
            sx = x - math.copysign(w2 + 2.5, x); reach = h['wd'] * h['tree']; y0 = y - d2; pts = [at(sx, y0 - .5 + (reach + 1) * u, z) for u, z in [(0, -2), (.5, -2), (1, -2), (1, 3), (.8, 6), (.5, 7.5), (.2, 6), (0, 3)]]; m = np.zeros((H, W), np.uint8); cv2.fillPoly(m, [np.round(see(pts) * 16).astype(int)], 255, cv2.LINE_AA, 4); who[m > 127] = 99; lf = np.array([62, 92, 36]) * (1 + np.clip(noise(H, W, 3, .45), -.8, .9)); im = np.where((m > 127)[..., None], lf, im)
    for h in hs:                                                                # the truth: in how many columns of the picture can most of the wall be seen?
        al, vis = alone[h['no']].sum(0), ((who == h['no']) & (alone[h['no']] > 0)).sum(0); c = al > 0; h['true'] = float((vis[c] > .6 * al[c]).mean()) if c.sum() > 5 else None; h['cut'] = bool(c.any() and not pano and (c[0] or c[-1]))
    im = np.clip(cv2.GaussianBlur(im, (0, 0), .7) + R.normal(0, 3, im.shape), 0, 255).astype(np.uint8); im.tofile(D / f'{n}.rgb'); ll = lambda p: [LAT + p[1] / 111320, LON + p[0] / K]; la, lo = ll(cam)
    jobs.append(dict(n=n, w=W, h=H, card=dict(geometry=dict(coordinates=[lo, la]), computed_geometry=dict(coordinates=[lo + 1e-4, la]), computed_rotation=list(rv), camera_parameters=[f, k1, k2], is_pano=pano, camera_type='spherical' if pano else 'perspective', width=W, height=H), houses=[dict(name=h['name'], rgb=PAINT[h['name']], p=h['p'], true=h['true'], cut=h['cut'], up=h['up'], d=math.hypot(*h['c'])) for h in hs])); sheet.append(im)
(D / 'jobs.json').write_text(json.dumps(dict(lat=LAT, lon=LON, jobs=jobs))); r = subprocess.run(['node', str(pathlib.Path(__file__).with_name('try_eye.mjs')), str(D)]); 
if len(sys.argv) > 1: cv2.imwrite(sys.argv[1], np.vstack([np.hstack([cv2.resize(i, (480, 270)) for i in sheet[k:k + 4]]) for k in range(0, 16, 4)])[..., ::-1])
raise SystemExit(r.returncode)
