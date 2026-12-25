"""Sprigs for the junipers and the sagebrush, grown twig by twig.   python3 _badlands/bake/07_leaves.py [PREVIEW.jpg]
Writes badlands/data/leaf.webp (colours, run out past the edges) and leafmap.webp (red: where there is leaf, green: how high it stands, blue: how shaded),
eight squares of 512 in two rows: 0 to 3 juniper, 4 bare dead twigs, 5 and 6 sagebrush, 7 rabbitbrush."""
import pathlib, sys
import numpy as np, cv2
from PIL import Image
from scipy import ndimage as ndi
sys.path.insert(0, str(pathlib.Path(__file__).parent)); from stamp import capsules
OUT = pathlib.Path(__file__).resolve().parents[2] / 'badlands' / 'data'; n, Q = 512, 3; N = n * Q
def limb(S, r, x, y, z, a, L, w0, w1, c0, c1, bend, step=7., notch=.0, zs=0.):
    """one twig as short rounded pieces; gives back where it went"""
    k = max(2, int(L / step)); out = []; da = r.normal(0, bend) / k
    for q in range(k):
        t0, t1 = q / k, (q + 1) / k; x1 = x + np.cos(a) * L / k; y1 = y - np.sin(a) * L / k; z1 = z + zs * L / k; t = (t0 + t1) / 2; c = c0 * (1 - t) + c1 * t; s = r.normal(1, .10)
        S.append((x, y, z, x1, y1, z1, w0 + (w1 - w0) * t0, w0 + (w1 - w0) * t1, *c, len(S) + 1, s * (1 - notch), s * (1 + notch))); out.append((x, y, z, a, t0)); x, y, z = x1, y1, z1; a += da + r.normal(0, bend * .12)
    return out
def juniper(seed):
    """a crooked stem and a few side shoots of every length, cords of scale leaves on each, with the sky between them"""
    r = np.random.default_rng(seed); S = []; col = lambda *c: np.array(c, float) / 255; wood = col(104, 82, 62); old = col(50, 62, 40); mid = col(92, 106, 64); tip = col(156, 160, 96)
    main = limb(S, r, N / 2, N * .985, 0, np.pi / 2 + r.normal(0, .10), N * .78, 10, 4, wood, old, .55, 14); m = len(main); lean = r.uniform(-.25, .25)
    for i, (x, y, z, a, t) in enumerate(main):
        if i < 4 or r.random() < .60: continue
        for side in (-1, 1):
            if r.random() < .26: continue
            L = N * (.10 + .33 * np.sin(np.pi * min(1, t * .86 + .12)) ** .8) * r.uniform(.30, 1.22) * (1 + side * lean); b = limb(S, r, x, y, z + r.uniform(-14, 22), a + side * r.uniform(.40, 1.05), L, 5.6, 3.4, old * .8, mid, .7, 9)
            for j, (x2, y2, z2, a2, t2) in enumerate(b):
                for s2 in (-1, 1):
                    if r.random() < .56: continue
                    L2 = N * r.uniform(.035, .098) * (1.15 - .45 * t2); k = r.uniform(0, 1); e = limb(S, r, x2, y2, z2 + r.uniform(-9, 16), a2 + s2 * r.uniform(.35, .85), L2, 5.6, 3.8, old * (1 - k * .3) + mid * k * .3, mid * (1 - k) + tip * k, .4, 7, .10, .1)
                    if r.random() < .62: x3, y3, z3, a3, _ = e[len(e) // 2]; limb(S, r, x3, y3, z3 + 5, a3 - s2 * r.uniform(.45, .9), L2 * .60, 5.0, 3.6, mid, tip * .9 + mid * .1, .3, 7, .10, .1)
            x2, y2, z2, a2, _ = b[-1]; limb(S, r, x2, y2, z2 + 6, a2, N * .06, 5.0, 3.4, mid, tip, .2, 7, .1, .15)
    x2, y2, z2, a2, _ = main[-1]
    for q in range(7): limb(S, r, x2, y2 + q * 9, z2 + 6, a2 + r.normal(0, .5), N * r.uniform(.05, .10), 5.0, 3.4, mid, tip, .3, 7, .1, .15)
    return S
def dead(seed):
    r = np.random.default_rng(seed); S = []; g = np.array([150, 142, 132]) / 255; main = limb(S, r, N / 2, N * .985, 0, np.pi / 2, N * .85, 12, 4, g * .8, g, .5, 16)
    for i, (x, y, z, a, t) in enumerate(main[2:]):
        for s in (-1, 1):
            if r.random() < .3: continue
            b = limb(S, r, x, y, z + r.uniform(-8, 12), a + s * r.uniform(.4, 1.1), N * r.uniform(.12, .36) * (1.1 - .5 * t), 6, 2.4, g * .85, g * 1.05, .7, 11)
            for x2, y2, z2, a2, t2 in b[2:]:
                if r.random() < .5: limb(S, r, x2, y2, z2 + r.uniform(-4, 6), a2 + r.choice([-1, 1]) * r.uniform(.4, 1.1), N * r.uniform(.03, .11), 3.2, 1.7, g * .9, g * 1.1, .6, 9)
    return S
def sage(seed, leaf, tint, wood, wide=8.5, long=58, yellow=0):
    """soft grey leaves in whorls up thin stems, some gone to flower stalks"""
    r = np.random.default_rng(seed); S = []; leaf = np.array(leaf, float) / 255; tint = np.array(tint, float) / 255; wood = np.array(wood, float) / 255
    for st in range(9):
        a = np.pi / 2 + (st - 4) * .15 + r.normal(0, .06); m = limb(S, r, N / 2 + (st - 4) * 9, N * .985, r.uniform(-10, 10), a, N * r.uniform(.62, .92), 7, 3, wood, wood * 1.2, .25, 13)
        for x, y, z, a1, t in m[3:]:
            for q in range(3):
                L = long * r.uniform(.6, 1.2) * (1.1 - .55 * t); k = r.random(); c = leaf * (1 - k * .5) + tint * k * .5; an = a1 + r.choice([-1, 1]) * r.uniform(.25, 1.15); w = wide * r.uniform(.7, 1.1) * (1.05 - .4 * t); p = limb(S, r, x, y, z + r.uniform(-12, 26), an, L * .55, w * .45, w, c * .82, c, .2, 9, 0, .15); x2, y2, z2, a2, _ = p[-1]; limb(S, r, x2, y2, z2, a2, L * .5, w, w * .55, c, c * 1.08, .2, 9, 0, .1)
        if yellow:
            x, y, z, a1, t = m[-1]
            for q in range(26): limb(S, r, x + r.normal(0, 26), y + r.normal(0, 20), z + 30 + r.uniform(0, 14), a1 + r.normal(0, .6), 18, 6, 4, np.array([190, 158, 46]) / 255, np.array([226, 196, 70]) / 255, .1, 9)
    return S
kinds = [(juniper(s), .9) for s in (11, 12, 13, 14)] + [(dead(15), 1.), (sage(16, (150, 160, 138), (178, 186, 166), (112, 96, 80)), .5), (sage(17, (138, 150, 128), (170, 178, 154), (110, 96, 80)), .5), (sage(18, (118, 130, 84), (146, 152, 96), (120, 112, 78), 4.5, 76, 1), .5)]
C, M = np.zeros((2 * n, 4 * n, 3), np.uint8), np.zeros((2 * n, 4 * n, 3), np.uint8)
for i, (S, flat) in enumerate(kinds):
    S = np.array(S); Z = np.full((N, N), -1e6); A = np.zeros((N, N, 3)); ID = np.zeros((N, N), np.int64); capsules(Z, A, ID, S, False, flat); on = Z > -1e5; zz = np.where(on, Z, np.percentile(Z[on], 3)); lo, hi = np.percentile(Z[on], (1, 99.5))
    b = cv2.GaussianBlur(np.where(on, zz, lo).astype(np.float32), (0, 0), 14); sh = np.clip(.62 + (zz - b) / 42, .22, 1) * np.clip(.5 + .5 * (zz - lo) / (hi - lo), .3, 1)
    a = cv2.resize(on.astype(np.float32), (n, n), interpolation=cv2.INTER_AREA); f = lambda q: cv2.resize((q * on).astype(np.float32), (n, n), interpolation=cv2.INTER_AREA) / np.maximum(a, 1e-3); c = np.dstack([f(A[..., k]) for k in range(3)]); h = f(np.clip((zz - lo) / (hi - lo), 0, 1)); s = f(sh)
    out = a < .15; idx = ndi.distance_transform_edt(out, return_distances=False, return_indices=True); c = c[idx[0], idx[1]]; h = h[idx[0], idx[1]]; s = s[idx[0], idx[1]]; m = np.zeros((n, n), bool); m[3:-3, 3:-3] = True; a = a * m; y, x = (i // 4) * n, (i % 4) * n
    C[y:y + n, x:x + n] = np.clip(c * 255, 0, 255); M[y:y + n, x:x + n] = np.dstack([a * 255, h * 255, s * 255]).clip(0, 255); print(i, len(S), 'pieces, covers %.2f' % a.mean())
Image.fromarray(C).save(OUT / 'leaf.webp', quality=88, method=6); Image.fromarray(M).save(OUT / 'leafmap.webp', lossless=True, quality=60, method=4); print('leaf', (OUT / 'leaf.webp').stat().st_size // 1024, 'KB, map', (OUT / 'leafmap.webp').stat().st_size // 1024, 'KB')
if len(sys.argv) > 1:
    a = M[..., :1] / 255.; bg = np.array([120, 160, 215]); Image.fromarray((C * (M[..., 2:] / 255.) * a + bg * (1 - a)).astype(np.uint8)).resize((1600, 800), Image.LANCZOS).save(sys.argv[1], quality=88)
