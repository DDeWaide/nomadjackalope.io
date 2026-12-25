"""A small press for pictures of ground and leaves: shapes are pressed into a height sheet one by one, the highest wins, and each leaves its colour.
Used by 06_surfaces.py and 07_leaves.py. Sheets may wrap round at the edges, so the finished picture can be laid side by side."""
import numpy as np
from numba import njit
@njit(cache=True, fastmath=True)
def capsules(Z, A, ID, S, wrap, flat):
    """S rows: x0 y0 z0 x1 y1 z1 r0 r1 cr cg cb id tone-from tone-to   (pixels; z up). flat: how thick a blade is against its width (1 round, .2 a leaf)"""
    H, W = Z.shape
    for k in range(S.shape[0]):
        x0, y0, z0, x1, y1, z1, r0, r1, cr, cg, cb, i, t0, t1 = S[k]
        rm = max(r0, r1) + 1; dx = x1 - x0; dy = y1 - y0; L2 = dx * dx + dy * dy + 1e-9
        for yy in range(int(np.floor(min(y0, y1) - rm)), int(np.ceil(max(y0, y1) + rm)) + 1):
            if not wrap and (yy < 0 or yy >= H): continue
            for xx in range(int(np.floor(min(x0, x1) - rm)), int(np.ceil(max(x0, x1) + rm)) + 1):
                if not wrap and (xx < 0 or xx >= W): continue
                t = ((xx - x0) * dx + (yy - y0) * dy) / L2; t = 0. if t < 0 else 1. if t > 1 else t
                qx = xx - x0 - t * dx; qy = yy - y0 - t * dy; r = r0 + (r1 - r0) * t; d2 = qx * qx + qy * qy
                if d2 >= r * r: continue
                z = z0 + (z1 - z0) * t + np.sqrt(r * r - d2) * flat; a = yy % H; b = xx % W
                if z > Z[a, b]:
                    s = t0 + (t1 - t0) * t; Z[a, b] = z; A[a, b, 0] = cr * s; A[a, b, 1] = cg * s; A[a, b, 2] = cb * s; ID[a, b] = i
@njit(cache=True, fastmath=True)
def stones(Z, A, ID, S, N, wrap):
    """S rows: x y z rx ry rz angle cr cg cb id flatness lump seed: rounded stones, squarer with flatness, dented by the noise sheet N"""
    H, W = Z.shape; nh, nw = N.shape
    for k in range(S.shape[0]):
        x0, y0, z0, rx, ry, rz, an, cr, cg, cb, i, fl, lump, sd = S[k]; ca = np.cos(an); sa = np.sin(an); R = max(rx, ry) * 1.25 + 1; e = 2. + 2. * fl; ox = int(sd * 977) % nw; oy = int(sd * 1571) % nh
        for yy in range(int(y0 - R), int(y0 + R) + 1):
            if not wrap and (yy < 0 or yy >= H): continue
            for xx in range(int(x0 - R), int(x0 + R) + 1):
                if not wrap and (xx < 0 or xx >= W): continue
                dx = xx - x0; dy = yy - y0; u = (dx * ca + dy * sa) / rx; v = (-dx * sa + dy * ca) / ry; n = N[(int(yy - y0) + oy) % nh, (int(xx - x0) + ox) % nw]
                q = (abs(u) ** e + abs(v) ** e) * (1. + lump * n)
                if q >= 1.: continue
                z = z0 + rz * (1. - q) ** (1. / e) * (1. + .25 * lump * n); a = yy % H; b = xx % W
                if z > Z[a, b]: s = 1. + .5 * lump * n; Z[a, b] = z; A[a, b, 0] = cr * s; A[a, b, 1] = cg * s; A[a, b, 2] = cb * s; ID[a, b] = i
def noise(n, scale, rng, octaves=4, fall=.5):
    """a wrapping noise sheet of n by n, features about `scale` pixels wide, mean 0, about -1 to 1"""
    fy = np.fft.fftfreq(n)[:, None]; fx = np.fft.rfftfreq(n)[None]; f = np.hypot(fx, fy); out = np.zeros((n, n)); w = 1.
    for o in range(octaves):
        c = 1. / scale * 2 ** o
        if c > .5: break
        s = np.fft.rfft2(rng.standard_normal((n, n))); b = np.fft.irfft2(s * np.exp(-((f - c * .5) / (c * .35)) ** 2), s=(n, n)); out += w * b / b.std(); w *= fall
    return out / out.std() * .45
def cells(n, count, rng, warp=None, relax=2):
    """wrapping cells round `count` scattered points: distance to the nearest wall between two cells, and each cell's number"""
    from scipy.spatial import cKDTree
    p = rng.random((count, 2)) * n
    for _ in range(relax):
        t = cKDTree(p, boxsize=n); g = rng.random((count * 40, 2)) * n; i = t.query(g)[1]; q = p[i]; d = (g - q + n / 2) % n - n / 2; m = np.stack([np.bincount(i, d[:, k], count) for k in (0, 1)], 1) / np.maximum(1, np.bincount(i, minlength=count))[:, None]; p = (p + m) % n
    yy, xx = np.mgrid[0:n, 0:n].astype(np.float64); P = np.stack([xx, yy], -1)
    if warp is not None: P = P + warp
    P %= n; t = cKDTree(p, boxsize=n); d, i = t.query(P.reshape(-1, 2), k=3); a = p[i[:, 0]]; best = np.full(n * n, 1e9)
    for k in (1, 2):
        b = p[i[:, k]]; ab = (b - a + n / 2) % n - n / 2; pa = (P.reshape(-1, 2) - a + n / 2) % n - n / 2; L = np.linalg.norm(ab, axis=1) + 1e-9; best = np.minimum(best, L / 2 - (pa * ab).sum(1) / L)
    return best.reshape(n, n), i[:, 0].reshape(n, n), d[:, 0].reshape(n, n)
