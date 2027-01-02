"""Sculpting with rounded shapes: bones and muscles as cones and eggs that melt into each other, a skin drawn over them, and for every point of the
skin which bones move it, its colour, how long its hair is, which way the hair lies and how shaded it is. Used by 08_beasts.py and 08_finds.py."""
import struct
import numpy as np
from numba import njit, prange
from skimage.measure import marching_cubes
import pyfqmr
# one shape: type (0 cone, 1 egg, 2 egg cut away, 3 cone cut away, 4 a bank of earth), a or middle, b or half widths, r0 r1 (or three turns), melt, bone, colour, hair, gloss, flow
NF = 24
@njit(fastmath=True, inline='always')
def hill(s, x, z):
    """how high a bank of earth is there: b = how far it reaches to -x, to +x and along z, r0 = how high; its foot is hollow, its back round, and it wanders a little. 46_finds.js has the same line for the feet of the player"""
    dz = z - s[3]; dx = x - s[1] - .25 * np.sin(dz * .8 + 1.); u = min(1., abs(dx) / (s[4] if dx < 0 else s[5])); e = min(1., max(0., abs(dz) / (s[6] * .5) - 1.)); return s[2] + s[7] * (1. + .12 * np.sin(dz * 1.3 + .5) + .06 * np.sin(dz * 2.9)) * (.5 + .5 * np.cos(3.14159265 * u)) * (.5 + .5 * np.cos(3.14159265 * e))
@njit(fastmath=True, inline='always')
def one(s, x, y, z):
    if s[0] == 4:
        f = hill(s, x, z); gx = (hill(s, x + .02, z) - hill(s, x - .02, z)) * 25.; gz = (hill(s, x, z + .02) - hill(s, x, z - .02)) * 25.; d = (y - f) / np.sqrt(1. + gx * gx + gz * gz); return max(d, s[2] - .12 - y, s[1] - s[4] - .25 - x, x - s[1] - s[5] - .25, abs(z - s[3]) - s[6])
    if s[0] == 0 or s[0] == 3:
        bx = s[4] - s[1]; by = s[5] - s[2]; bz = s[6] - s[3]; px = x - s[1]; py = y - s[2]; pz = z - s[3]; l2 = bx * bx + by * by + bz * bz + 1e-12; rr = s[7] - s[8]; a2 = l2 - rr * rr; il2 = 1. / l2; yy = px * bx + py * by + pz * bz; zz = yy - l2
        qx = px * l2 - bx * yy; qy = py * l2 - by * yy; qz = pz * l2 - bz * yy; x2 = qx * qx + qy * qy + qz * qz; y2 = yy * yy * l2; z2 = zz * zz * l2; k = np.sign(rr) * rr * rr * x2
        if a2 <= 0: return (np.sqrt(px * px + py * py + pz * pz) - s[7]) if s[7] > s[8] else (np.sqrt((x - s[4]) ** 2 + (y - s[5]) ** 2 + (z - s[6]) ** 2) - s[8])
        if np.sign(zz) * a2 * z2 > k: return np.sqrt(x2 + z2) * il2 - s[8]
        if np.sign(yy) * a2 * y2 < k: return np.sqrt(x2 + y2) * il2 - s[7]
        return (np.sqrt(x2 * a2 * il2) + yy * rr) * il2 - s[7]
    px = x - s[1]; py = y - s[2]; pz = z - s[3]; c = np.cos(s[9]); d = np.sin(s[9]); px, py = c * px + d * py, -d * px + c * py; c = np.cos(s[8]); d = np.sin(s[8]); px, pz = c * px - d * pz, d * px + c * pz; c = np.cos(s[7]); d = np.sin(s[7]); py, pz = c * py + d * pz, -d * py + c * pz
    ux = px / s[4]; uy = py / s[5]; uz = pz / s[6]; k0 = np.sqrt(ux * ux + uy * uy + uz * uz); vx = ux / s[4]; vy = uy / s[5]; vz = uz / s[6]; k1 = np.sqrt(vx * vx + vy * vy + vz * vz) + 1e-9
    return k0 * (k0 - 1.) / k1 if k0 > 1e-6 else -min(s[4], s[5], s[6])
@njit(fastmath=True)
def dist(S, x, y, z, floor):
    d = 1e9
    for i in range(S.shape[0]):
        s = S[i]; e = one(s, x, y, z); k = s[10]
        if s[0] < 2 or s[0] == 4:
            h = min(1., max(0., .5 + .5 * (d - e) / k)); d = d * (1 - h) + e * h - k * h * (1 - h)
        else:
            h = min(1., max(0., .5 - .5 * (d + e) / k)); d = d * (1 - h) - e * h + k * h * (1 - h)
    return max(d, -y) if floor else d
@njit(parallel=True, fastmath=True)
def grid(S, o, st, nx, ny, nz, floor):
    D = np.empty((nx, ny, nz), np.float32)
    for i in prange(nx):
        for j in range(ny):
            for k in range(nz): D[i, j, k] = dist(S, o[0] + i * st, o[1] + j * st, o[2] + k * st, floor)
    return D
@njit(parallel=True, fastmath=True)
def grid_near(S, lo, hi, o, st, nx, ny, nz, floor):
    """the same for something made of many hundred shapes: block by block, each with only the shapes that reach into it"""
    D = np.full((nx, ny, nz), 1e3, np.float32); m = 12
    for bi in prange((nx + m - 1) // m):
        near = np.empty(S.shape[0], np.int64)
        for bj in range((ny + m - 1) // m):
            for bk in range((nz + m - 1) // m):
                i0 = bi * m; j0 = bj * m; k0 = bk * m; n = 0
                for q in range(S.shape[0]):
                    if hi[q, 0] < o[0] + i0 * st or lo[q, 0] > o[0] + (i0 + m) * st or hi[q, 1] < o[1] + j0 * st or lo[q, 1] > o[1] + (j0 + m) * st or hi[q, 2] < o[2] + k0 * st or lo[q, 2] > o[2] + (k0 + m) * st: continue
                    near[n] = q; n += 1
                if n == 0: continue
                T = S[near[:n]]
                for i in range(i0, min(nx, i0 + m)):
                    for j in range(j0, min(ny, j0 + m)):
                        for k in range(k0, min(nz, k0 + m)): D[i, j, k] = min(1e3, dist(T, o[0] + i * st, o[1] + j * st, o[2] + k * st, floor))
    return D
@njit(parallel=True, fastmath=True)
def skin(S, P, nb, floor, reach):
    n = P.shape[0]; N = np.empty((n, 3)); Wt = np.zeros((n, nb)); C = np.zeros((n, 3)); H = np.zeros(n); G = np.zeros(n); F = np.zeros((n, 3)); A = np.empty(n); e = reach * .004
    for v in prange(n):
        x, y, z = P[v]
        for it in range(3):
            d0 = dist(S, x, y, z, floor); gx = dist(S, x + e, y, z, floor) - dist(S, x - e, y, z, floor); gy = dist(S, x, y + e, z, floor) - dist(S, x, y - e, z, floor); gz = dist(S, x, y, z + e, floor) - dist(S, x, y, z - e, floor); l = np.sqrt(gx * gx + gy * gy + gz * gz) + 1e-12; gx /= l; gy /= l; gz /= l; q = min(max(d0, -e * 4), e * 4); x -= gx * q; y -= gy * q; z -= gz * q
        P[v, 0] = x; P[v, 1] = y; P[v, 2] = z; N[v, 0] = gx; N[v, 1] = gy; N[v, 2] = gz; sw = 0.; sc = 0.
        for i in range(S.shape[0]):
            s = S[i]
            if s[0] == 2 or s[0] == 3: continue
            d = max(0., one(s, x, y, z)); w = np.exp(-d / (.32 * s[10] + .012 * reach)); c = np.exp(-d / (.16 * s[10] + .0022 * reach)); Wt[v, int(s[11])] += w; sw += w; sc += c
            for k in range(3): C[v, k] += c * s[12 + k]; F[v, k] += c * s[17 + k]
            H[v] += c * s[15]; G[v] += c * s[16]
        for k in range(nb): Wt[v, k] /= sw
        for k in range(3): C[v, k] /= sc
        H[v] /= sc; G[v] /= sc; fn = F[v, 0] * gx + F[v, 1] * gy + F[v, 2] * gz; F[v, 0] -= fn * gx; F[v, 1] -= fn * gy; F[v, 2] -= fn * gz; l = np.sqrt((F[v] ** 2).sum()) + 1e-9
        for k in range(3): F[v, k] /= l
        a = 0.
        for t, w in ((.02, .30), (.05, .28), (.11, .24), (.22, .18)): r = t * reach; a += w * min(1., max(0., dist(S, x + gx * r, y + gy * r, z + gz * r, floor) / r))
        A[v] = a if not floor else a * min(1., .55 + y / (.25 * reach))
    return N, Wt, C, H, G, F, A
class Clay:
    """shapes are added one after another; `both` adds the mirror image too, on the bone of the other side"""
    def __init__(s): s.S = []; s.pair = {}
    def add(s, t, a, b, r, melt, bone, col, hair=0., gloss=0., flow=None):
        if flow is None: flow = np.subtract(b, a) if t in (0, 3) else (0, -.35, 1)
        f = np.array(flow, float); f /= np.linalg.norm(f) + 1e-9; s.S.append([t, *a, *b, *(list(r) + [0, 0, 0])[:3], melt, bone, *[(c / 255) ** 2.2 for c in col], hair, gloss, *f, 0, 0, 0, 0])
    def cone(s, a, b, r0, r1, melt, bone, col, **k): s.add(0, a, b, (r0, r1), melt, bone, col, **k)
    def egg(s, c, r, melt, bone, col, turn=(0, 0, 0), **k): s.add(1, c, r, turn, melt, bone, col, **k)
    def bank(s, c, reach, high, melt, col, **k): s.add(4, c, reach, (high,), melt, 0, col, **k)
    def groove(s, a, b, r0, r1, melt): s.add(3, a, b, (r0, r1), melt, 0, (0, 0, 0))
    def cut(s, c, r, melt, turn=(0, 0, 0)): s.add(2, c, r, turn, melt, 0, (0, 0, 0))
    def both(s, f):
        n = len(s.S); f(); new = [list(q) for q in s.S[n:]]
        for q in new:
            q[1] = -q[1]; q[11] = s.pair.get(q[11], q[11]); q[17] = -q[17]
            if q[0] in (0, 3): q[4] = -q[4]
            else: q[8] = -q[8]; q[9] = -q[9]
            s.S.append(q)
    def mesh(s, step, counts, nb=1, floor=False, pad=.06, dense=(), many=False):
        """dense: (middle, radius, how much) of places that get more of the points than their size would give them, a face for one. They are blown up while the points are thinned out, and let down again.
        many: it consists of so many shapes, or is so flat, that only what is near is looked at"""
        S = np.array(s.S, np.float64); add = S[S[:, 0] < 2]; ext = np.where((add[:, 0] == 0)[:, None], np.maximum(add[:, 7], add[:, 8])[:, None], add[:, 4:7].max(1)[:, None]); lo = np.minimum(add[:, 1:4] - ext, np.where((add[:, 0] == 0)[:, None], add[:, 4:7] - ext, add[:, 1:4] - ext)).min(0) - pad; hi = np.maximum(add[:, 1:4] + ext, np.where((add[:, 0] == 0)[:, None], add[:, 4:7] + ext, add[:, 1:4] + ext)).max(0) + pad
        if many:
            a = S[:, 1:4]; b = np.where(np.isin(S[:, 0], (0, 3))[:, None], S[:, 4:7], S[:, 1:4]); still = (np.abs(S[:, 7:10]).sum(1) == 0) & np.isin(S[:, 0], (1, 2)); e = np.where(np.isin(S[:, 0], (0, 3))[:, None], np.maximum(S[:, 7], S[:, 8])[:, None], np.where(still[:, None], S[:, 4:7], S[:, 4:7].max(1)[:, None])); L0, H0 = np.minimum(a, b) - e, np.maximum(a, b) + e; w = S[:, 0] == 4; L0[w] = S[w, 1:4] - np.stack([S[w, 4] + .25, np.full(w.sum(), .12), S[w, 6]], 1); H0[w] = S[w, 1:4] + np.stack([S[w, 5] + .25, S[w, 7] * 1.18, S[w, 6]], 1); u = (S[:, 0] < 2) | w; lo = L0[u].min(0) - pad; hi = H0[u].max(0) + pad; g = S[:, 10:11] + 3 * step
        reach = float((hi - lo).max()); n = np.ceil((hi - lo) / step).astype(int) + 1; D = grid_near(S, L0 - g, H0 + g, lo, step, *n, floor) if many else grid(S, lo, step, *n, floor); v, f, _, _ = marching_cubes(D, 0., spacing=(step,) * 3); v = v + lo; out = []
        bank = S[:, 0] == 4
        if bank.any():                          # nobody sees a bank from below, and its flat underside and rim are what the thinning out gets stuck in
            f = f[(v[f][:, :, 1] > S[bank, 2].min() + .02).all(1)]; u = np.unique(f); m = np.full(len(v), -1); m[u] = np.arange(len(u)); v = v[u]; f = m[f]
        for c in counts:
            big = v
            for m, r, k in dense: d = big - m; l = np.linalg.norm(d, axis=1, keepdims=True) + 1e-12; big = m + d / l * np.where(l < r, l * k, l + r * (k - 1))
            q = pyfqmr.Simplify(); q.setMesh(big, f); q.simplify_mesh(target_count=c, aggressiveness=7 if bank.any() else 4, preserve_border=False, verbose=False); a, b, _ = q.getMesh(); a = np.array(a, np.float64)
            for m, r, k in reversed(dense): d = a - m; l = np.linalg.norm(d, axis=1, keepdims=True) + 1e-12; a = m + d / l * np.where(l < r * k, l / k, l - r * (k - 1))
            a = np.ascontiguousarray(a, np.float64); b = np.asarray(b); N, W, C, H, G, F, A = skin(S, a, nb, floor, min(reach, 1.3) if many else reach); g = np.cross(a[b[:, 1]] - a[b[:, 0]], a[b[:, 2]] - a[b[:, 0]]); keep = np.linalg.norm(g, axis=1) > 1e-12; b = b[keep]; g = g[keep]
            if (g * N[b].mean(1)).sum() < 0: b = b[:, ::-1]
            out.append(dict(v=a, f=b, n=N, w=W, c=C, h=H, g=G, flow=F, ao=A))
        return out
def pack(m, scale):
    """32 bytes a point: place 3 x int16 and shade, facing 3 x int8 and gloss, colour and hair, four bones, their shares, the hair's lie"""
    n = len(m['v']); o = np.argsort(-m['w'], 1)[:, :4]; w = np.take_along_axis(m['w'], o, 1)
    if o.shape[1] < 4: o = np.pad(o, ((0, 0), (0, 4 - o.shape[1]))); w = np.pad(w, ((0, 0), (0, 4 - w.shape[1])))
    w = w / w.sum(1, keepdims=True); wi = np.round(w * 255).astype(int); wi[:, 0] += 255 - wi.sum(1); d = np.dtype([('p', '<i2', 3), ('a', '<i2'), ('n', 'i1', 3), ('g', 'i1'), ('c', 'u1', 3), ('h', 'u1'), ('b', 'u1', 4), ('w', 'u1', 4), ('f', 'i1', 4), ('x', 'u1', 4)]); q = np.zeros(n, d)
    q['p'] = np.round(m['v'] / scale * 32767); q['a'] = np.round(np.clip(m['ao'], 0, 1) * 32767); q['n'] = np.round(m['n'] * 127); q['g'] = np.round(np.clip(m['g'], 0, 1) * 127); q['c'] = np.round(np.clip(m['c'], 0, 1) ** (1 / 2.2) * 255); q['h'] = np.round(np.clip(m['h'] / .16, 0, 1) * 255); q['b'] = o; q['w'] = wi; q['f'][:, :3] = np.round(m['flow'] * 127); q['f'][:, 3] = 127 * (m['q'] > .5) if 'q' in m else 0     # a point of a spike, not of the skin
    f = np.asarray(m['f']); return q.tobytes(), n, f.astype('<u2' if n < 65536 else '<u4').tobytes(), f.size
@njit(fastmath=True)
def raster(V, F, N, C, A, w, h, img, zb):
    for t in range(F.shape[0]):
        a, b, c = F[t]; x0, y0, z0 = V[a]; x1, y1, z1 = V[b]; x2, y2, z2 = V[c]; d = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0)
        if abs(d) < 1e-9: continue
        for y in range(max(0, int(min(y0, y1, y2))), min(h - 1, int(max(y0, y1, y2)) + 1) + 1):
            for x in range(max(0, int(min(x0, x1, x2))), min(w - 1, int(max(x0, x1, x2)) + 1) + 1):
                u = ((x - x0) * (y2 - y0) - (x2 - x0) * (y - y0)) / d; v = ((x1 - x0) * (y - y0) - (x - x0) * (y1 - y0)) / d
                if u < 0 or v < 0 or u + v > 1: continue
                z = z0 + u * (z1 - z0) + v * (z2 - z0)
                if z <= zb[y, x]: continue
                zb[y, x] = z; n0 = N[a] * (1 - u - v) + N[b] * u + N[c] * v; n0 = n0 / np.sqrt((n0 ** 2).sum()); l = max(0., n0[0] * .45 + n0[1] * .65 + n0[2] * .61); ao = A[a] * (1 - u - v) + A[b] * u + A[c] * v
                for k in range(3): img[y, x, k] = (C[a, k] * (1 - u - v) + C[b, k] * u + C[c, k] * v) * (1.9 * l + .55 * ao + .1)
def picture(m, w=460, h=360, views=(90, 45, 0), pad=1.08):
    """a quick look: from the side, from the front corner, from the front"""
    out = []; v = m['v']; c = (v.min(0) + v.max(0)) / 2; r = np.ptp(v, 0).max() / 2 * pad
    for a in views:
        t = np.radians(a); R = np.array([[np.cos(t), 0, np.sin(t)], [0, 1, 0], [-np.sin(t), 0, np.cos(t)]]) @ np.diag([-1., 1., -1.]); p = (v - c) @ R.T; q = np.stack([w / 2 + p[:, 0] / r * w / 2, h / 2 - p[:, 1] / r * w / 2, p[:, 2]], 1); img = np.ones((h, w, 3)) * np.array([.42, .47, .52]); raster(q, np.asarray(m['f'], np.int64), m['n'] @ R.T, m['c'], m['ao'], w, h, img, np.full((h, w), -1e9)); out.append((np.clip(img, 0, 1) ** (1 / 2.2) * 255).astype(np.uint8))
    return np.hstack(out)
