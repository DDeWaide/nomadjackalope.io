"""Paints everything into one picture for all ten people: color + holes (4096), and small bumps + occlusion (2048).
Hair has no bumps: there the second picture holds how light each strand is, and the points carry the way the hair runs.
Every part keeps its own pieces of the picture; colors are our own (cloth, leather, hair) or the CC0 skin photographs, tinted and refined."""
import sys, pathlib, time, os
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import numpy as np, cv2, mh, raster, assemble
from numba import njit, prange
from parts import *
from cast import CAST
W = 4096; H2 = 2048; TMP = pathlib.Path('/tmp/people')
hexc = lambda s: np.array([int(s[i:i + 2], 16) / 255 for i in (1, 3, 5)], np.float32)
lum = lambda c: c[..., 0] * .30 + c[..., 1] * .59 + c[..., 2] * .11
_t = {}
def pic(p):
    p = str(p)
    if p not in _t: im = cv2.imread(p, cv2.IMREAD_UNCHANGED); im = np.repeat(im[..., None], 3, 2) if im.ndim == 2 else im; im = (im >> 8).astype(np.uint8) if im.dtype == np.uint16 else im; _t[p] = (im[..., [2, 1, 0, 3]] if im.shape[2] == 4 else im[..., ::-1]).astype(np.float32) / 255
    return _t[p]
def soft(p, r, key=''):
    """the picture at the size in which it is needed: r = its pixels for one of ours"""
    im = _t[key] if key else pic(p)
    if r < 1.25: return im
    k = (key or str(p)) + f'|{round(r * 4)}'
    if k not in _t: _t[k] = cv2.resize(im, None, fx=1 / r, fy=1 / r, interpolation=cv2.INTER_AREA)
    return _t[k]
def grain(T):
    """which way the strands run in a hair picture: a direction (in picture steps, up = +) for every place, and how light each strand is among its neighbors"""
    g = cv2.resize(lum(T), (1024, 1024), interpolation=cv2.INTER_AREA); m = cv2.resize(T[..., 3], (1024, 1024), interpolation=cv2.INTER_AREA) if T.shape[2] == 4 else np.ones_like(g); x, y = cv2.Sobel(g, cv2.CV_32F, 1, 0, ksize=3), cv2.Sobel(g, cv2.CV_32F, 0, 1, ksize=3); w = (m > .6).astype(np.float32); w = cv2.erode(w, np.ones((5, 5))); b = lambda q: cv2.GaussianBlur(q * w, (0, 0), 14); a = .5 * np.arctan2(2 * b(x * y), b(x * x) - b(y * y)) + np.pi / 2; return np.stack([np.cos(a), -np.sin(a)], 2).astype(np.float32)
def strands(T):
    g = lum(T); s = max(2., g.shape[0] / 2048 * 9); w = (T[..., 3] > .3).astype(np.float32) if T.shape[2] == 4 else np.ones_like(g); bl = lambda q: cv2.GaussianBlur(q, (0, 0), s); m = bl(g * w) / np.maximum(bl(w), 1e-3); v = np.sqrt(np.maximum(bl((g - m) ** 2 * w) / np.maximum(bl(w), 1e-3), 1e-7)); return np.clip(.5 + (g - m) / (v * 4.5 + .01), 0, 1)
def hairways(S, p, c):
    """which way the hair runs at every point of a hair part. Hair that is combed back or parted (back) runs backward from the forehead"""
    m = mat(p.dir) if p.dir is not None else {}; dif = p.spec.get('tex') or m.get('dif'); n = p.normals(); Ts, ws = tangents(p.x, p.uv, n, p.f)
    if dif: k = str(dif) + 'g'; _t[k] = _t[k] if k in _t else grain(pic(dif)); gd = raster.pick(_t[k], p.uv[:, 0].astype(np.float64), p.uv[:, 1].astype(np.float64)); us = uvscale(p); d3 = Ts * gd[:, :1] * us[0] + np.cross(n, Ts) * ws[:, None] * gd[:, 1:] * us[1]
    else: d3 = np.tile([0., -1, 0], (len(p.x), 1))
    crown = np.array([0, S.X[:mh.NB, 1].max() - .01, S.J[ix['head'], 2] - .01]); d3 = unit(d3 - n * (d3 * n).sum(1, keepdims=True)); to = unit(p.x - crown) + [0, -.6, 0]; e_ = (S.eye[0] + S.eye[1]) / 2; fr_ = (smooth(e_[2] - .050, e_[2] - .012, p.x[:, 2]) * smooth(e_[1] + .030, e_[1] + .050, p.x[:, 1]))[:, None] if c['hair'].get('back') else 0; to = to * (1 - fr_) + (np.stack([np.sign(p.x[:, 0]) * 1., np.full(len(p.x), .10), np.full(len(p.x), -1.2)], 1)) * fr_ if c['hair'].get('back') else to; sg = np.sign((d3 * to).sum(1)); sg[sg == 0] = 1; d3 = d3 * sg[:, None]; q3 = np.zeros((int(p.pid.max()) + 1, 3)); np.add.at(q3, p.pid, d3); return unit(q3[p.pid] + d3 * .5)
def mat(d):
    """the pictures that belong to a garment"""
    o = {}
    for f in sorted(d.glob('*.mhmat'))[:1]:
        for l in open(f, errors='ignore'):
            q = l.split()
            if len(q) > 1 and q[0] in ('diffuseTexture', 'normalmapTexture', 'aomapTexture'): z = d / ' '.join(q[1:]); o[q[0][:3]] = z if z.exists() else None
    if not o.get('dif'): z = [f for f in sorted(d.glob('*.png')) if 'orm' not in f.name and '_ao' not in f.name and 'NORM' not in f.name]; o['dif'] = z[0] if z else None
    if not o.get('nor'): z = [f for f in sorted(d.glob('*.png')) if 'orm' in f.name or 'NORM' in f.name]; o['nor'] = z[0] if z and 'obj' not in z[0].name else None
    if not o.get('aom'): z = sorted(d.glob('*_ao.png')); o['aom'] = z[0] if z else None
    return o

@njit(cache=True, fastmath=True)
def _h(i, j, k): h = (i * 374761393 + j * 668265263 + k * 1274126177) & 0xffffffff; h = ((h ^ (h >> 13)) * 1103515245) & 0xffffffff; return ((h ^ (h >> 16)) & 0xffff) / 65535.
@njit(cache=True, fastmath=True, parallel=True)
def noise(P, f, octaves):
    """soft noise, -1 to 1"""
    n = len(P); o = np.empty(n, np.float32)
    for a in prange(n):
        s = 0.; w = 1.; t = 0.; x = P[a, 0] * f + 31.7; y = P[a, 1] * f + 57.1; z = P[a, 2] * f + 11.3
        for _ in range(octaves):
            i = int(np.floor(x)); j = int(np.floor(y)); k = int(np.floor(z)); u = x - i; v = y - j; q = z - k; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); q = q * q * (3 - 2 * q); r = 0.
            for c in range(8): dx = c & 1; dy = (c >> 1) & 1; dz = c >> 2; r += _h(i + dx, j + dy, k + dz) * (u if dx else 1 - u) * (v if dy else 1 - v) * (q if dz else 1 - q)
            s += (r * 2 - 1) * w; t += w; w *= .5; x = x * 2.03 + 5.1; y = y * 2.03 + 7.7; z = z * 2.03 + 3.3
        o[a] = s / t
    return o
def n2(a, b, f, o=1, z=0.): return noise(np.stack([a, b, np.full_like(a, z)], 1).astype(np.float32), f, o)

# ---------------------------------------------------------------- places in the picture
def warp(uv):
    """the back of the head needs less room than the face"""
    u, v = uv[:, 0], uv[:, 1]; head = u > .62; a = np.where(head & (u < .77), .77 - (.77 - u) * .45, u); y = 1 - v; b = np.where(head & (y < .355), .355 - (.355 - y) * .42, np.where(head & (y > .665), .665 + (y - .665) * .42, y)); return np.stack([a, 1 - b], 1)
def rooms(p):
    """pieces of the picture that hang together; those that lie over each other share one room"""
    q = p.pieces(); u = warp(p.uv) if p.name == 'skin' else p.uv; p.ua = u; n = q.max() + 1; bx = np.array([[*u[q == i].min(0), *u[q == i].max(0)] for i in range(n)]); g = np.arange(n); p.dense = np.ones(n)
    if p.name == 'skin':
        cnt = np.bincount(q, minlength=n); hd = np.array([p.w[q == i, ix['head']].mean() for i in range(n)]); hn = np.array([p.w[q == i][:, [ix[z + s] for z in ('hand_', 'index_01_', 'middle_01_', 'ring_01_', 'pinky_01_', 'index_02_', 'middle_02_', 'ring_02_', 'pinky_02_', 'thumb_01_', 'thumb_02_') for s in 'lr']].sum(1).mean() for i in range(n)]); main = np.argmax(cnt * (hd > .5)); p.dense = np.where(hd > .5, .22, np.where(hn > .5, .72, .46)); p.dense[main] = 1.; return g[q], bx
    while True:
        ch = False
        for i in range(len(bx)):
            if bx[i] is None or bx[i][0] > 8: continue
            for j in range(i + 1, len(bx)):
                if bx[j][0] > 8: continue
                a, b = bx[i], bx[j]; ov = max(0, min(a[2], b[2]) - max(a[0], b[0])) * max(0, min(a[3], b[3]) - max(a[1], b[1])); m = min((a[2] - a[0]) * (a[3] - a[1]), (b[2] - b[0]) * (b[3] - b[1]))
                if ov > (.02 if p.cls in (4, 6) else .55) * m + 1e-9: bx[i] = [min(a[0], b[0]), min(a[1], b[1]), max(a[2], b[2]), max(a[3], b[3])]; bx[j] = [9, 9, 9, 9]; g[g == j] = i; ch = True
        if not ch: break
    return g[q], bx
def pack(R, w):
    """boxes (w, h) laid into a strip of width w, as low as possible"""
    o = sorted(range(len(R)), key=lambda i: (-R[i][1], -R[i][0])); sky = [(0, 0, w)]; at = [None] * len(R)
    for i in o:
        a, b = R[i]; best = None
        for k in range(len(sky)):
            x = sky[k][0]
            if x + a > w: break
            y = 0; j = k; l = a
            while l > 0 and j < len(sky): y = max(y, sky[j][1]); l -= sky[j][2]; j += 1
            if best is None or (y + b, x) < best[:2]: best = (y + b, x, y)
        t, x, y = best; at[i] = (x, y); new = []
        for (sx, sy, sw) in sky:
            if sx + sw <= x or sx >= x + a: new.append((sx, sy, sw)); continue
            if sx < x: new.append((sx, sy, x - sx))
            if sx + sw > x + a: new.append((x + a, sy, sx + sw - x - a))
        new.append((x, t, a)); new.sort(); sky = []
        for q in new:
            if sky and sky[-1][1] == q[1] and sky[-1][0] + sky[-1][2] == q[0]: sky[-1] = (sky[-1][0], sky[-1][1], sky[-1][2] + q[2])
            else: sky.append(q)
    return at, max(s[1] for s in sky)
def layout(P):
    for p in P: p.room, p.box = rooms(p)
    L = [(p, i) for p in P for i in range(len(p.box)) if p.box[i][0] < 8]; pad = 10
    def size(s):
        R = []
        for p, i in L: b = p.box[i]; k = p.k * 2048 * s * p.dense[i]; R.append((int(np.ceil(((b[2] - b[0]) * k + pad) / 4)) * 4, int(np.ceil(((b[3] - b[1]) * k + pad) / 4)) * 4))
        return R
    lo, hi = .3, 2.6
    for _ in range(12):
        s = (lo + hi) / 2; R = size(s); ok = max(r[0] for r in R) <= W and pack(R, W)[1] <= W
        lo, hi = (s, hi) if ok else (lo, s)
    R = size(lo); at, h = pack(R, W); print(f'atlas: scale {lo:.3f}, {len(R)} rooms, filled to {h}, {sum(a * b for a, b in R) / W / W:.2f} used', flush=True)
    for p in P: p.at = np.zeros((len(p.x), 2)); p.rects = []; p.lo = lo
    for (p, i), r, (x, y) in zip(L, R, at):
        m = p.room == i; k = p.k * 2048 * lo * p.dense[i]; b = p.box[i]; p.at[m, 0] = x + pad / 2 + (p.ua[m, 0] - b[0]) * k; p.at[m, 1] = y + pad / 2 + (b[3] - p.ua[m, 1]) * k; p.rects.append((x, y, r[0], r[1], i))
def cover(p, F, half=False, grow=3.):
    """the pixels a part has in the picture: number of the pixel, triangle, place on it"""
    s = .5 if half else 1; O = [[], [], []]; rf = p.room[F[:, 0]]
    for x, y, w, h, i in p.rects:
        f = F[rf == i]
        if not len(f): continue
        x, y, w, h = int(x * s), int(y * s), int(w * s), int(h * s); I, B, D = raster.fill((p.at * s - [x, y]).astype(np.float64), np.zeros(len(p.at)), f.astype(np.int64), w, h, grow * s); yy, xx = np.nonzero(I >= 0); O[0].append((yy + y) * int(W * s) + xx + x); O[1].append(np.nonzero(rf == i)[0][I[yy, xx]]); O[2].append(B[yy, xx])
    return [np.concatenate(o) for o in O]
def over(A, F, t, b): f = F[t]; w1, w2 = b[:, :1], b[:, 1:]; A = A[:, None] if A.ndim == 1 else A; r = A[f[:, 0]] * (1 - w1 - w2) + A[f[:, 1]] * w1 + A[f[:, 2]] * w2; return r.astype(np.float32)
def uvscale(p):
    """meters of cloth for one step to the right and one step up in the picture"""
    F = p.f; e1, e2 = p.x[F[:, 1]] - p.x[F[:, 0]], p.x[F[:, 2]] - p.x[F[:, 0]]; d1, d2 = p.uv[F[:, 1]] - p.uv[F[:, 0]], p.uv[F[:, 2]] - p.uv[F[:, 0]]; r = d1[:, 0] * d2[:, 1] - d2[:, 0] * d1[:, 1]; ok = np.abs(r) > 1e-10; r = r[ok, None]; T = (e1[ok] * d2[ok, 1:] - e2[ok] * d1[ok, 1:]) / r; Bt = (e2[ok] * d1[ok, :1] - e1[ok] * d2[ok, :1]) / r; w = np.abs(r[:, 0]); med = lambda v: (lambda i: v[i][min(np.searchsorted(np.cumsum(w[i]), w.sum() / 2), len(v) - 1)])(np.argsort(v)); return np.array([med(np.linalg.norm(T, axis=1)), med(np.linalg.norm(Bt, axis=1))], np.float32)
def roomscale(p):
    """the same for every piece of the picture on its own"""
    o = np.tile(uvscale(p), (len(p.box), 1)); rf = p.room[p.f[:, 0]]
    for r in p.rects:
        f = p.f[rf == r[4]]
        if len(f) > 30: q = type('q', (), dict(x=p.x, uv=p.uv, f=f)); o[r[4]] = uvscale(q)
    return o
unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
def tangents(x, uv, n, F):
    e1, e2 = x[F[:, 1]] - x[F[:, 0]], x[F[:, 2]] - x[F[:, 0]]; d1, d2 = uv[F[:, 1]] - uv[F[:, 0]], uv[F[:, 2]] - uv[F[:, 0]]; r = d1[:, 0] * d2[:, 1] - d2[:, 0] * d1[:, 1]; s = np.where(np.abs(r) < 1e-14, 0, 1 / np.where(np.abs(r) < 1e-14, 1, r)); T = (e1 * d2[:, 1:] - e2 * d1[:, 1:]) * s[:, None]; Bt = (e2 * d1[:, :1] - e1 * d2[:, :1]) * s[:, None]; A = np.linalg.norm(np.cross(e1, e2), axis=1)[:, None]; tt, bb = np.zeros_like(x), np.zeros_like(x)
    for k in range(3): np.add.at(tt, F[:, k], unit(T) * A); np.add.at(bb, F[:, k], unit(Bt) * A)
    t = unit(tt - n * (tt * n).sum(1, keepdims=True)); w = np.sign((np.cross(n, t) * bb).sum(1)); w[w == 0] = 1; return t, w

# ---------------------------------------------------------------- cloth
def around(S, p, X, F, t, b):
    """two lengths on cloth in meters: around the body (or the arm) and along it"""
    J = S.J; c = J[ix['spine_02']]; a = np.arctan2(X[:, 0], X[:, 2] - c[2] + .01) * .155 * (S.height / 1.75); y = X[:, 1].copy(); arm = over(p.w[:, [ix[q + s] for q in ('upperarm_', 'lowerarm_', 'hand_', 'forearm_', 'shoulder_') for s in 'lr']].sum(1), p.f, t, b)[:, 0]
    for s in 'lr':
        o, e = J[ix['upperarm_' + s]], J[ix['lowerarm_' + s]]; d = (e - o) / np.linalg.norm(e - o); m = (arm > .5) & ((X[:, 0] > 0) == (o[0] > 0)); q = X[m] - o; l = q @ d; r = q - l[:, None] * d; v = np.cross(d, [0, 0, 1.]); v /= np.linalg.norm(v); a[m] = np.arctan2(r @ v, r[:, 2]) * .055; y[m] = o[1] - l
    return a, y, arm
def line(x, c, w, s): return 1 - smooth(w / 2 - s / 2, w / 2 + s / 2, np.abs(x - c))
def seams(p, i):
    """how far every pixel lies from the edge of its pattern piece, in meters"""
    o = np.full(W * W, 9., np.float32); m = np.zeros(W * W, np.uint8); m[i] = 1; m = m.reshape(W, W); o = o.reshape(W, W); e = lambda a: np.c_[a, np.zeros(len(a))]; a3 = np.linalg.norm(np.cross(p.x[p.f[:, 1]] - p.x[p.f[:, 0]], p.x[p.f[:, 2]] - p.x[p.f[:, 0]]), axis=1).sum(); mpp = np.sqrt(a3 / max(np.abs(np.cross(e(p.at[p.f[:, 1]] - p.at[p.f[:, 0]]), e(p.at[p.f[:, 2]] - p.at[p.f[:, 0]]))[:, 2]).sum(), 1e-6))
    for x, y, w, h, _ in p.rects: q = np.pad(m[y:y + h, x:x + w], 1); o[y:y + h, x:x + w] = np.maximum(cv2.distanceTransform(q, cv2.DIST_L2, 5)[1:-1, 1:-1] - 3., 0) * mpp
    return o.reshape(-1)[i]
def cloth_paint(S, p, X, uv, ao, D, F, t, b, mpu, edge=None):
    """color of cloth and a height for small bumps (meters)"""
    w = p.spec; k = w['paint']; base = hexc(w.get('base', '#888888')); n = len(X); U = uv * mpu; L = lum(D) if D is not None else np.ones(n, np.float32); h = np.zeros(n, np.float32); weave = n2(U[:, 0], U[:, 1], 900., 1) * .5 + n2(U[:, 0], U[:, 1], 380., 1, 3.) * .5; big = noise(X, 7., 3); q = np.percentile(L, [4, 50, 96]) if n else [0, .5, 1]; Ln = np.clip((L - q[0]) / max(q[2] - q[0], 1e-3), 0, 1); Lr = np.clip(L / max(q[1], .02), .15, 1.8); C = np.tile(base, (n, 1)); trim = hexc(w['trim']) if 'trim' in w else base * .6; J = S.J; Xo = over(getattr(p, 'org', p.x), F, t, b)   # patterns are printed on the cloth before it falls
    if k in ('tee', 'sport', 'legging', 'sweat', 'stripes'):
        he = w.get('heather', .2); m = n2(U[:, 0] * .3, U[:, 1], 900., 2) * .6 + n2(U[:, 0], U[:, 1] * .3, 900., 2, 9.) * .4; C = C * (1 + (m * .22 * he + weave * .05))[:, None]
        if D is not None and (D[:, 2] - D[:, 0]).max() > .3:   # the darker ring at the neck of the blue shirts
            ring = smooth(.32, .24, L) * (D[:, 0] < .16) * (D[:, 2] > .3); ring = ring * smooth(.130, .105, np.hypot(X[:, 0], (X[:, 2] - J[ix['neck_01'], 2]) * .9)) * smooth(J[ix['neck_01'], 1] - .105, J[ix['neck_01'], 1] - .085, X[:, 1]); C = C * (1 - ring[:, None]) + (hexc(w['trim']) if k in ('sport', 'stripes') else base * .80) * ring[:, None]; h += ring * .0008
        if k == 'stripes': a, y, arm = around(S, p, Xo, F, t, b); s = line((y / .030) % 1, .5, .34, .06); s *= smooth(np.percentile(X[:, 1], 99.5) - .035, np.percentile(X[:, 1], 99.5) - .05, X[:, 1]); C = C * (1 - s[:, None]) + trim * (1 + weave[:, None] * .08) * s[:, None]
        if k == 'legging': o = D is not None and (L > .7); s = np.asarray(o, np.float32) * .8 if o is not False else 0; C = C * (1 - np.reshape(s, (-1, 1))) + trim * np.reshape(s, (-1, 1))
        if k == 'sweat':
            a, y, arm = around(S, p, Xo, F, t, b); lo = X[:, 1].min(); hem = (X[:, 1] < lo + .055) & (arm < .5) & (p.name != 'hood'); wr = np.zeros(n, bool)
            for s in 'lr': o, e = J[ix['lowerarm_' + s]], J[ix['hand_' + s]]; d = (e - o) / np.linalg.norm(e - o); wr |= ((X - o) @ d > np.linalg.norm(e - o) - .062) & (arm > .5) & ((X[:, 0] > 0) == (o[0] > 0))
            rib = (hem | wr) & (p.name != 'hood'); r = np.where(rib, np.sin(a * 2 * np.pi / .0062), 0); C *= (1 + r * .07 - rib * .06)[:, None]; h += r * .0006
            if p.name != 'hood':   # the pocket on the belly
                x, y2 = np.abs(X[:, 0]), X[:, 1] - lo; fr = X[:, 2] > J[ix['spine_01'], 2] + .02; edge = np.maximum(np.maximum(x - .135 - np.minimum(0, .13 - y2) * .55, .058 - y2), y2 - .215); C *= (1 - .32 * line(edge, 0, .004, .003) * fr - .12 * line(edge, -.008, .0016, .0016) * fr)[:, None]; h += smooth(.002, -.002, edge) * fr * .0016
                for sg in (-1, 1): s = line(X[:, 0], sg * (.032 + .1 * np.maximum(0, y - .0) * 0), .0055, .002) * fr * (X[:, 1] > J[ix['spine_03'], 1] - .02) * (X[:, 1] < J[ix['neck_01'], 1] - .015); C = C * (1 - s[:, None]) + trim * s[:, None]; h += s * .0022
    elif k in ('denim', 'twill', 'khaki'):
        if k == 'denim': li = hexc(w['light']); C = base + (li - base) * (.24 + .46 * Ln ** 1.2)[:, None]; C += (D - L[:, None]) * .12 if D is not None else 0; C *= (1 + weave * .14)[:, None]
        else: C = C * np.clip(.80 + .20 * Lr if k == 'twill' else .56 + .44 * Lr ** .8, .12, 1.25)[:, None] * (1 + weave * .06)[:, None]
        h += (Ln - .5) * .0006
    elif k in ('plaid', 'check'):
        a, y, arm = around(S, p, Xo, F, t, b); se = hexc(w.get('second', '#ffffff')); th = .5 + weave * .5
        if k == 'plaid':
            P1 = lambda x: smooth(.0, .05, np.abs(((x / .054) % 1) - .5) - .20) ; bands = lambda x: 1 - P1(x); v1, v2 = bands(a), bands(y); C = C * (1 - ((v1 * .5 + v2 * .5) * .86)[:, None]) + trim * ((v1 * .5 + v2 * .5) * .86)[:, None]
            for x, o in ((a, 0.), (y, .3)): s = line((x / .054) % 1, .06, .04, .03) * (.30 + .25 * th); C = C * (1 - s[:, None]) + se * s[:, None]
        else:
            for x in (a, y): s = line((x / .021) % 1, .5, .16, .08) * .55; C = C * (1 - s[:, None]) + trim * s[:, None]
            C *= np.clip(.68 + .32 * Lr ** .75, .3, 1.12)[:, None]
        C *= (1 + weave * .08)[:, None]; fr = (X[:, 2] > J[ix['spine_02'], 2] + .03) & (arm < .5); pl = line(X[:, 0], .014, .0028, .002) * fr + line(X[:, 0], -.014, .0016, .0012) * fr * .4
        if k == 'plaid':
            C *= (1 - .45 * pl)[:, None]; h += smooth(-.014, -.016, -X[:, 0]) * smooth(.016, .014, -X[:, 0]) * fr * .0006; yb = (X[:, 1] / .085) % 1; bt = smooth(.0062, .0050, np.hypot(X[:, 0], (yb - .5) * .085)) * fr * (X[:, 1] < J[ix['neck_01'], 1] - .03); C = C * (1 - bt[:, None]) + np.array([.86, .83, .76]) * bt[:, None]; h += bt * .0016
            px, py = X[:, 0] - .082, X[:, 1] - (J[ix['spine_03'], 1] + .035); e = np.maximum(np.abs(px) - .052, np.abs(py) - .058 + np.abs(px) * .22 * (py < 0)); C *= (1 - .4 * line(e, 0, .003, .002) * fr)[:, None]; h += smooth(.002, -.002, e) * fr * .0011
    elif k in ('sprig', 'floral'):
        if k == 'sprig': a, y, arm = around(S, p, Xo, F, t, b); a, y = U[:, 0], U[:, 1]; cell, r0 = .030, .0060
        else: a, y = U[:, 0], U[:, 1]; cell, r0 = .062, .021
        se = hexc(w.get('second', '#ffffff')); gr = np.array([.25, .36, .20], np.float32)
        for lay in range(1 if k == 'sprig' else 3):
            c2 = cell * (1, .55, .33)[lay]; rr = r0 * (1, .42, .22)[lay]; ga, gy = a / c2 + 7.3 * lay, y / c2 + 3.1 * lay; i, j = np.floor(ga).astype(np.int64), np.floor(gy).astype(np.int64)
            H = lambda s: (((i * 73856093) ^ (j * 19349663) ^ (s * 83492791 + lay * 977)) & 0xffff) / 65535.
            dx, dy = (ga - i - .5 - (H(1) - .5) * .42) * c2, (gy - j - .5 - (H(2) - .5) * .42) * c2; r = np.hypot(dx, dy); th = np.arctan2(dy, dx) + H(3) * 6.28; pet = rr * (.62 + .38 * np.abs(np.cos(th * 2.5))); m = smooth(pet + .0012, pet - .0006, r) * (H(4) < (.95, .75, .8)[lay]); col = trim if (lay != 1) else se; col = np.where((H(5) < .3)[:, None], se, col) if lay == 0 and k == 'floral' else np.tile(col, (n, 1))
            C = C * (1 - m[:, None]) + col * (1 - .16 * np.abs(np.sin(th * 2.5)) * m)[:, None] * m[:, None]; m2 = smooth(rr * .30, rr * .20, r) * m; C = C * (1 - m2[:, None]) + (np.array([.45, .22, .08]) if lay == 0 and k == 'floral' else base * .7) * m2[:, None]
            if k == 'floral' and lay == 0: lf = smooth(.0045, .003, np.abs(dy * np.cos(H(6) * 6) + dx * np.sin(H(6) * 6))) * smooth(rr * 1.45, rr * 1.25, r) * (1 - m) * .8; C = C * (1 - lf[:, None]) + gr * lf[:, None]
        C *= (1 + weave * .05)[:, None]
        if k == 'sprig': fr = (X[:, 2] > J[ix['spine_02'], 2] + .03) & (arm < .5); pl = line(Xo[:, 0], .013, .0016, .0014) * fr + line(Xo[:, 0], -.013, .0016, .0014) * fr; C *= (1 - .16 * pl)[:, None]; h -= pl * .0006; yb = (Xo[:, 1] / .078) % 1; bt = smooth(.0052, .0042, np.hypot(Xo[:, 0], (yb - .5) * .078)) * fr * (X[:, 1] < J[ix['neck_01'], 1] - .10); C = C * (1 - bt[:, None]) + np.array([.80, .79, .75]) * bt[:, None]; h += bt * .0014
    elif k == 'wire': C = C * (1 + weave * .02)[:, None]
    elif k == 'wool': C = C * (1 + weave * .16 + n2(U[:, 0], U[:, 1], 160., 2) * .06)[:, None]
    elif k == 'cap':
        u, v = uv[:, 0], uv[:, 1]; br = v < .345; C = np.where(br[:, None], trim if False else base * .92, C) * (1 + weave * .10)[:, None]; s = line(((u * 6 + .0) % 1), 0, .022, .012) + line(((u * 6) % 1), 1, .022, .012); s *= ~br; C *= (1 - .22 * s)[:, None]; h -= s * .0009
        for o in (.035, -.035): d = line((u * 6 + .5) % 1, .5 + o * 14 * 0 + np.sign(o) * .46, .010, .006) * ~br; C = C * (1 + .10 * d[:, None])
        for i in range(5): d = line(v, .20 + .028 * i, .0035, .003) * br; C *= (1 - .22 * d)[:, None]; h -= d * .0004
        eyelet = smooth(.012, .009, np.hypot(((u * 6) % 1 - .5) / 6 * 2.4, v - .80)) * ~br; C *= (1 - .5 * eyelet)[:, None]
    elif k in ('sneaker', 'leather'):
        so = X[:, 1]; hi = np.percentile(p.x[:, 1], 40); ftz = [J[ix['ball_' + s]] for s in 'lr']; an = [J[ix['foot_' + s]] for s in 'lr']; s0 = (X[:, 0] > 0); toe = np.where(s0, ftz[0][2], ftz[1][2]); ank = np.where(s0, an[0][2], an[1][2]); q3 = (X[:, 2] - ank) / (toe - ank); det = np.clip(Lr, .35, 1.6); tex = noise(X, 260., 2); sock = X[:, 1] > .098 if w['g'][1] in ('shoes01', 'shoes02') else np.zeros(n, bool)
        if k == 'leather': C = C * np.clip(.35 + .65 * det ** .8, .25, 1.35)[:, None] * (1 + tex * .05)[:, None]; m = smooth(.012, .009, so) if w['g'][1] != 'shoes01' else smooth(.016, .013, so); C = C * (1 - m[:, None]) + np.array([.10, .085, .07]) * m[:, None]; sc = 'sock'
        else:
            sole = hexc(w['sole']); y1 = .027 + .010 * smooth(.2, -.4, q3) + .004 * smooth(1.2, 1.7, q3); m = smooth(y1 + .001, y1 - .001, so); up = C * np.clip(.72 + .28 * det, .55, 1.2)[:, None]; up *= (1 + weave * .07)[:, None]; tr = np.maximum(smooth(.10, -.10, q3), smooth(1.38, 1.50, q3) * smooth(.055, .045, so)); wave = line(so, .046 + .012 * np.sin(q3 * 3.2), .007, .002) * smooth(.15, .3, q3) * smooth(1.25, 1.05, q3); tr = np.maximum(tr, wave); up = up * (1 - tr[:, None]) + trim * np.clip(.8 + .2 * det, .6, 1.1)[:, None] * tr[:, None]; h += tr * .0008
            cx = np.where(s0, an[0][0] + (ftz[0][0] - an[0][0]) * np.clip(q3, 0, 2), an[1][0] + (ftz[1][0] - an[1][0]) * np.clip(q3, 0, 2)); tn = smooth(.021, .017, np.abs(X[:, 0] - cx)) * smooth(.30, .36, q3) * smooth(1.12, 1.05, q3) * (so > .045); la = line((q3 * 9) % 1, .5, .42, .15) * tn; up = up * (1 - .35 * tn[:, None]); up = up * (1 - la[:, None]) + np.array([.90, .89, .86]) * la[:, None]; h += la * .0016; gro = line(so, y1, .002, .0015) + .5 * line(so, y1 * .5, .0015, .0012); C = up * (1 - m[:, None]) + sole * (1 - .25 * gro)[:, None] * m[:, None]; C *= (1 - .5 * line(so, y1, .0018, .0014))[:, None]; m = smooth(.005, .002, so); C = C * (1 - m[:, None]) + np.array([.16, .15, .14]) * m[:, None]
        if 'sock' in w: ra = p.x[:, 1].max() > .14; sk = smooth(.0, .5, sock.astype(float)) if ra else 0; C = C * (1 - np.reshape(sk, (-1, 1))) + hexc(w['sock']) * (1 + .10 * np.sin(np.arctan2(X[:, 0] - np.where(s0, an[0][0], an[1][0]), X[:, 2] - ank) * 42))[:, None] * np.reshape(sk, (-1, 1))
    C = C * (1 + big * .045)[:, None]; dirt = smooth(.06, .0, X[:, 1]) * .10 * (k not in ('floral',)); C *= (1 - dirt)[:, None]
    # sewn together from pieces: a groove where two meet, a row of stitches beside it
    if edge is not None and k not in ('wire',):
        g_ = line(edge, 0, .0040, .0036); st = line(edge, .0082, .0014, .0014) * (.75 + .25 * np.sin((U[:, 0] + U[:, 1]) * 2 * np.pi / .0052)); s_ = .7 if k in ('denim', 'twill', 'khaki', 'check') else 1.; C = C * (1 - (.20 * g_ + .15 * st) * s_)[:, None]; h -= g_ * .0011 * s_ + st * .0005 * s_
    # folds: broad ones that run slantwise, finer ones where cloth gathers
    if p.cls in (1, 2) and p.name not in ('cap',):
        waist = J[ix['spine_01'], 1]; am = J[ix['spine_03'], 1]; q = X * np.array([1., .62, 1.], np.float32); sl = np.zeros_like(q); sl[:, 0] = .35 * X[:, 1]; hf_ = smooth(-.075, .075, X[:, 0]); two = lambda f, z: noise(q + sl + z, f, 2) * hf_ + noise(q - sl + z + 9.1, f, 2) * (1 - hf_); mid_ = 1 / np.sqrt(hf_ ** 2 + (1 - hf_) ** 2); g1 = 1 - np.abs(np.clip(two(11., 0.) * mid_, -1, 1)); g2 = 1 - np.abs(np.clip(two(26., 3.3) * mid_, -1, 1)); wt = .55 + .75 * np.exp(-((X[:, 1] - waist) / .10) ** 2) + .75 * np.exp(-((X[:, 1] - am) / .08) ** 2) * smooth(.07, .15, np.abs(X[:, 0])); amt = dict(legging=.18, denim=.35, twill=.6, khaki=.25, check=.25, cap=0, sport=.7, sweat=1.1, floral=.45, wool=.35).get(k, .85) * w.get('folds', 1);
        amt = amt * (.10 if 'hang' in w else 1.); h += (g1 ** 3 * .0092 + g2 ** 4 * .0030) * wt * amt; C = C * (1 - .15 * np.clip(wt * amt, 0, 1.3) * (1 - g1) ** 1.2)[:, None]
    return np.clip(C, .012, .97), h

# ---------------------------------------------------------------- skin, hair, eyes
def brow(S, X, col, c):
    g = mh.garment(mh.SYS / 'eyebrows' / c['brow']); v = (mh.fit(g, S.V) - [0, S.low, 0]) * .1; T = pic(sorted(g['dir'].glob('*.png'))[0]); f, ft = g['f'][:, :, 0], g['f'][:, :, 1]; lo, hi = v.min(0) - .004, v.max(0) + .004; m = np.nonzero(((X > lo) & (X < hi)).all(1))[0]
    if not len(m): return col
    if lum(hexc(c['brows'])) > .45: q = col[m]; av = np.median(q, 0); dk = np.clip((lum(av) - lum(q)) / .12 + np.clip((q[:, 0] - q[:, 2]) - (av[0] - av[2]) - .02, 0, 1) * 8, 0, 1)[:, None] * .8; col[m] = q * (1 - dk) + (av * .5 + q.mean(1, keepdims=True) * .5) * dk
    s = 40000.; P = np.stack([(v[:, 0] - lo[0]) * 8000, (v[:, 1] - lo[1]) * 8000], 1); w, h = int((hi[0] - lo[0]) * 8000) + 1, int((hi[1] - lo[1]) * 8000) + 1; I, B, D = raster.fill(P, -v[:, 2], f.astype(np.int64), w, h, 0.); uv = raster.mix(g['uv'], ft, I, B); q = X[m]; x = np.clip(((q[:, 0] - lo[0]) * 8000).astype(int), 0, w - 1); y = np.clip(((q[:, 1] - lo[1]) * 8000).astype(int), 0, h - 1); ok = I[y, x] >= 0; r = raster.pick(T, uv[y, x, 0].astype(np.float64), uv[y, x, 1].astype(np.float64)); a = np.clip(r[:, 3] * 1.25, 0, 1) * ok if T.shape[2] == 4 else np.zeros(len(m)); a = a * .92; hc = hexc(c['brows']) * (.75 + .9 * lum(r))[:, None]; col[m] = col[m] * (1 - a[:, None]) + hc * a[:, None]; return col
def skin_paint(S, p, X, N, uv, ao, ratio, deep):
    c = S.c; T = soft(c['skin'], ratio); col = raster.pick(np.ascontiguousarray(T[..., :3]), uv[:, 0].astype(np.float64), uv[:, 1].astype(np.float64)); M = lambda n: raster.pick(pic(mh.DATA / 'textures' / f'mpfb_{n}.jpg')[..., :3], uv[:, 0].astype(np.float64), uv[:, 1].astype(np.float64)).mean(1); e = (S.eye[0] + S.eye[1]) / 2; mo, tip = S.mouth, S.tip; q = X - e; head = smooth(-.13, -.10, q[:, 1]) * (np.abs(X[:, 0]) < .12); L0 = lum(col); med = np.median(L0[(head > .5) & (q[:, 2] > -.01)]) if (head > .5).any() else .6
    # scalp: the photographs carry short hair there; it takes the color of this person's hair
    sc = head * smooth(-.012, -.045, q[:, 2] + np.maximum(q[:, 1] - .03, 0) * -.9 - 0) * smooth(-.045, -.015, q[:, 1] + (q[:, 2] + .06) * .25); hu = np.clip((med * .93 - L0) / (med * .35), 0, 1); sc = np.clip(sc * hu * 1.6, 0, 1); d, l = hexc(c['haircol'][0]), hexc(c['haircol'][1]); hc = d + (l - d) * np.clip(.15 + 1.2 * (L0 / med - .35), 0, 1)[:, None] * .7; tone = np.array(c['tone'], np.float32); col = col * tone; bald = c.get('bald', 0); col = col * (1 - sc[:, None] * .82) + hc * sc[:, None] * .82
    if hasattr(S, 'scalp'): k = over(S.scalp, p.fnow_all, *p.at_now)[:, 0]; k = np.clip(k * 1.15 + .25 * k * (1 - k) * noise(X, 420., 2) * 4, 0, 1) * .88; col = col * (1 - k[:, None]) + ((d * .75 + (l - d) * (.10 + .55 * smooth(.25, .75, float(lum(l[None])[0])))) * .6 + col * (np.array([.42, .36, .32]) + np.array([.36, .34, .32]) * smooth(.25, .75, float(lum(l[None])[0]))) * .4) * (1 + .25 * noise(X, 300., 2))[:, None] * k[:, None]   # roots
    G = lambda o, r: np.exp(-(((X - o) / r) ** 2).sum(1)); red = np.zeros(len(X), np.float32)
    for s in (1, -1): red += .75 * G([s * .040, mo[1] + .030, tip[2] - .045], [.017, .014, .03]) * head; red += .9 * smooth(.066, .074, np.abs(X[:, 0])) * head * smooth(.05, .02, np.abs(q[:, 1] + .015)) * smooth(.0, -.05, q[:, 2])
    red += .8 * G(tip - [0, 0, .004], [.015, .012, .02]); J = S.J; 
    for s in 'lr':
        red += .55 * G(J[ix['lowerarm_' + s]] - [0, 0, .02], [.04, .04, .04]) + .5 * G(J[ix['calf_' + s]] + [0, .01, .05], [.05, .05, .05])
        for f in ('index', 'middle', 'ring', 'pinky', 'thumb'):
            for i in (1, 2): red += .5 * G(J[ix[f'{f}_0{i}_{s}']], [.010, .010, .010])
    red = np.clip(red * c['red'], 0, 1.2); mott = noise(X, 60., 3); fine_ = noise(X, 190., 3); red = np.clip(red * (1 + .35 * fine_) + mott * .14 + np.clip(fine_, 0, 1) * .10 * head, 0, 1.25); col *= 1 - red[:, None] * np.array([-.03, .13, .14], np.float32); col *= (1 + noise(X, 22., 2) * .035 + noise(X, 420., 2) * .035 - .05 * smooth(.35, .7, noise(X, 700., 1)) * head)[:, None]
    lips = np.clip(M('lips') * 1.2, 0, 1) if True else 0; mouthnear = np.exp(-(((X - mo) / [.05, .03, .06]) ** 2).sum(1)) > .2; lips = lips * mouthnear; fem = c['body']['sex'] == 'female'; col = col * (1 - lips[:, None] * np.array([.02, .20, .16] if fem else [.04, .13, .11], np.float32))
    # the roots of a beard
    if c['stubble'] > 0:
        a = np.abs(X[:, 0]); y = X[:, 1] - mo[1]; z = tip[2] - X[:, 2]; edge = np.interp(a, [0, .020, .028, .042, .058, .068, .074], [-.013, -.012, -.002, .004, .016, .042, .062]); m = smooth(edge + .006, edge - .006, y) * head * smooth(-.075, -.050, y) * smooth(.120, .098, z); mus = smooth(.029, .022, a) * smooth(.004, .008, y) * smooth(.0215, .0165, y) * smooth(.010, .016, z) * (z < .06); corner = smooth(.010, .004, np.abs(a - .029)) * smooth(.012, .004, np.abs(y + .002)) * (z < .06) * .8; m = np.clip(np.maximum(np.maximum(m, mus * .95), corner * head) * (1 - np.clip(lips * 1.8, 0, 1)), 0, 1); dots = noise(X, 1100., 1); st = c['stubble']
        if 'beard' in c: k = np.clip(m * (1.0 + .75 * dots), 0, 1) * .80; col = col * (1 - k[:, None]) + (hexc(c['beard']) * (1 + .5 * dots)[:, None] + .02) * k[:, None]; p.beard = m
        else: k = np.clip(m * st * (.55 + .55 * dots), 0, 1); col = col * (1 - k[:, None] * np.array([.42, .36, .30], np.float32))
    if c.get('freckles'):
        f = noise(X, 330., 1); zone = np.exp(-(((X - tip - [0, .012, 0]) / [.05, .028, .06]) ** 2).sum(1)) + .35 * (np.abs(X[:, 0]) > .2); k = smooth(.42, .72, f) * np.clip(zone, 0, 1) * c['freckles']; col = col * (1 - k[:, None] * np.array([.18, .30, .38], np.float32))
    for E in S.eye:   # the rim of the lids
        r = np.linalg.norm(X - E, axis=1) - S.eyeR; k = smooth(.0024, .0002, r) * (X[:, 2] > E[2]) * (np.abs(X[:, 1] - E[1]) < .013); up = X[:, 1] > E[1]; col = col * (1 - k[:, None] * np.where(up[:, None], np.array([.20, .25, .25]), np.array([.08, .14, .12])).astype(np.float32)); sh = np.exp(-(((X - E - [0, .010, .004]) / [.016, .006, .02]) ** 2).sum(1)); col = col * (1 - sh[:, None] * np.array([.10, .15, .14], np.float32))
    # the part of the lid that is folded away while the eye is open is dark in the photographs: shut, it is plain thin skin
    fo = (head > .5) & (q[:, 2] > -.03) & (q[:, 1] > .026) & (q[:, 1] < .048); bl = smooth(.0018, .0048, np.linalg.norm(over(p.blink, p.fnow_all, *p.at_now), axis=1))[:, None] * .80
    if fo.any(): col = col * (1 - bl) + np.median(col[fo], 0) * np.array([.90, .80, .77], np.float32) * bl
    col = brow(S, X, col, c); inm = np.clip(deep * 1.5, 0, 1)[:, None]; col = col * (1 - inm) + (col * .30 + np.array([.10, .030, .025], np.float32)) * inm
    pocket = p.dense[p.room[p.fnow[:, 0]]] < .3; pocket &= np.linalg.norm(X - np.where(X[:, :1] > 0, S.eye[0], S.eye[1]), axis=1) < .03; col[pocket] = np.array([.30, .24, .22], np.float32)
    nails = M('fingernails') * (head < .1); col = col * (1 - nails[:, None] * .15) + np.array([.95, .72, .66], np.float32) * tone * nails[:, None] * .15
    if c['body']['years'] > 65: s = smooth(.35, .6, noise(X, 95., 2)) * (np.abs(X[:, 0]) > .3) + smooth(.45, .7, noise(X, 120., 2)) * head * .5; col = col * (1 - np.clip(s, 0, 1)[:, None] * np.array([.10, .17, .22], np.float32))
    if hasattr(S, 'below'): k = (smooth(.095, .090, np.abs(X[:, 0])) * smooth(S.below[0] - .03, S.below[0] - .02, X[:, 1]) * smooth(S.below[1] + .03, S.below[1] + .02, X[:, 1]) * (head < .1))[:, None]; col = col * (1 - k) + hexc(S.below[2]) * (.92 + .06 * noise(X, 500., 2))[:, None] * k   # a shirt worn below
    return np.clip(col, .01, .97)
def hair_paint(S, p, X, uv, D, A):
    d, l = hexc(S.c['haircol'][0]), hexc(S.c['haircol'][1]); L = lum(D); m = A > .3; q = np.percentile(L[m] if m.any() else L, [3, 97]); t = np.clip((L - q[0]) / max(q[1] - q[0], .02), 0, 1); s = n2(uv[:, 0], uv[:, 1], 90., 2) * .12; t = np.clip(t * .9 + s + .02, 0, 1) ** 1.15; C = d + (l - d) * t[:, None]; return np.clip(C, .008, .97), np.clip((A - .06) * 1.25, 0, 1)

def thin(p, X, uv):
    """strands about a millimetre wide, of any hair. Left and right share one piece of the source picture: each half gets strands of its own, or the middle of the back would show a mirrored pattern"""
    if not hasattr(p, 'per'): e = p.x[p.f]; g = p.uv[p.f]; d1, d2 = g[:, 1] - g[:, 0], g[:, 2] - g[:, 0]; p.per = float(np.median(np.sqrt(np.abs(d1[:, 0] * d2[:, 1] - d1[:, 1] * d2[:, 0]) / np.maximum(np.linalg.norm(np.cross(e[:, 1] - e[:, 0], e[:, 2] - e[:, 0]), axis=1), 1e-12))))
    r = X[:, 0] > 0; u = uv[:, 0] + r * 3.17; v = uv[:, 1] + r * 1.73; k = 1 / max(p.per, .2); return np.clip(.5 + .55 * n2(u, v * .035, 900. * k, 2) + .20 * n2(u, v * .05, 330. * k, 2, 4.) + .12 * n2(u, v * .02, 90. * k, 2, 9.), 0, 1)
def combed(S, p, c, X, t, b):
    """strands about a millimetre wide that run the way the hair runs, whatever its picture shows: for edges that end in single hairs"""
    D = unit(over(hairways(S, p, c), p.f, t, b)); q = X - np.array([0, S.eye[0][1] + .02, S.eye[0][2] - .085], np.float32); q = q - D * ((q * D).sum(1, keepdims=True) * .96); return np.clip(.5 + .85 * noise(q.astype(np.float32), 620., 2), 0, 1)
def fine(S, p, X, uv, C):
    """straight hair: thin strands of slightly different color instead of bands of baked light"""
    d, l = hexc(S.c['haircol'][0]), hexc(S.c['haircol'][1]); t = np.clip(.30 * np.clip((lum(C) - lum(d)) / max(lum(l) - lum(d), .02), 0, 1) + .10 + .52 * thin(p, X, uv), 0, 1); return np.clip(d + (l - d) * t[:, None], .008, .97)
def rims(S, p):
    """the edges of all clothes that can lie on this part, as points two millimetres apart"""
    o = []
    for q in S.P:
        if q is p or q.cls not in (1, 2, 3) or q.name == 'glasses' or (p.cls in (1, 2, 3) and q.cls == 3): continue
        F = q.pid[q.f]; E = np.sort(np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]), 1); u, c = np.unique(E, axis=0, return_counts=True); u = u[c == 1]
        if not len(u): continue
        X = np.zeros((q.pid.max() + 1, 3)); X[q.pid] = q.x; a, b = X[u[:, 0]], X[u[:, 1]]; n = np.maximum(np.ceil(np.linalg.norm(b - a, axis=1) / .002).astype(int), 1); i = np.repeat(np.arange(len(u)), n); t = (np.arange(len(i)) - np.repeat(np.cumsum(n) - n, n)) / n[i]; o.append(a[i] + (b - a)[i] * t[:, None])
    return cKDTree(np.concatenate(o)) if o else None
def lock_paint(p, c, uv):
    """the four pieces of the lock picture: two full ones (tufts side by side that run out into points), a thin one, one with single hairs. Color, cover, and light and dark for the shine"""
    d, l = hexc(c['haircol'][0]), hexc(c['haircol'][1]); R = np.random.default_rng(91 + p.spec['seed']); k4 = np.clip(np.floor(uv[:, 0] * 4), 0, 3); a = (uv[:, 0] * 4 - k4 - .048) / .904; lt = smooth(.25, .75, float(lum(l[None])[0]))
    if p.spec['paint'] == 'curl':
        y = (uv[:, 1] - .004) / .226; A = np.zeros(len(uv)); T = np.full(len(uv), .10)
        for k in range(4):
            m = np.nonzero(k4 == k)[0]; u, v = a[m], y[m]; q = np.hypot(u - .5, v - .5) * 2; al = smooth(.62, .38, q + .16 * n2(u, v, 9., 2, k * 3.)); tt = np.full(len(m), .10)
            for _ in range(210): z = R.random() * 6.28; g_ = R.beta(1.6, 1.1) * .80; cx, cy = .5 + .5 * g_ * np.cos(z), .5 + .5 * g_ * np.sin(z); r = R.uniform(.028, .070); sw = R.uniform(.009, .017); br = R.uniform(.12, 1.) * (.55 + .45 * g_); gap = R.random() * 6.28; g = smooth(1.2, .45, np.abs(np.hypot((u - cx) * R.uniform(.8, 1.3), v - cy) - r) / sw) * (np.cos(np.arctan2(v - cy, u - cx) - gap) > -.8); tt = np.where(g > .35, br, tt); al = np.maximum(al, g)
            A[m] = al * smooth(1., .93, q); T[m] = tt
        return np.clip(d + (l - d) * T[:, None], .008, .97), A, .15 + .7 * T
    y = np.clip((uv[:, 1] - .015) / .97, 0, 1); A = np.zeros(len(uv)); T = np.full(len(uv), .16)
    for k in range(4):
        m = np.nonzero(k4 == k)[0]; u, v = a[m], y[m]; al = np.zeros(len(m)); tt = np.full(len(m), .16)
        def strand(cu, w, br, s0, l_): nonlocal al, tt; g = smooth(1.15, .45, np.abs(u - cu) / (w * (.22 + .78 * smooth(s0 - .02, s0 + .24, v)))) * smooth(s0 - .02, s0 + .06, v) * smooth(l_ + .01, l_ - .05, v); tt = np.where(g > .30, br, tt); al = np.maximum(al, g)
        if k == 3:
            for _ in range(8): u0 = R.beta(1.1, 2.2) * .80; am = R.uniform(.03, .16); ph = R.random() * 3; strand(np.clip(.05 + u0 * np.sin(np.clip(v * 1.15, 0, 1) * np.pi * R.uniform(.55, .95)) + am * np.sin(v * 5 + ph) * v, .02, .97), .0075, R.uniform(.6, 1.), R.uniform(0, .3), R.uniform(.6, 1.))
        else:
            n = (5, 4, 3)[k]; full = k < 2; al = smooth(.47, .36, np.abs(u - .5)) * smooth(.14, .36, v) * smooth(.62, .40, v) * (.88 if full else 0.); tt = np.full(len(m), .06)
            for i in range(n):
                c0 = (i + .5) / n + R.uniform(-.05, .05); hw = (.66 if full else .30) / n * R.uniform(.8, 1.2); l_ = R.uniform(.70, 1.02); am = R.uniform(-.05, .05); ph = R.random() * 6.28; b0 = R.uniform(.30, .80); cu = c0 + (.5 - c0) * .22 * v ** 2 + am * np.sin(4.4 * v + ph); w = hw * (1 - .90 * smooth(l_ - .58, l_, v))   # a tuft: its strands run together into a point
                for q in R.permutation(np.linspace(-1, 1, 11 if full else 6)): br = np.clip(b0 * (1.18 - .62 * q * q) + R.normal(0, .15), .03, 1.); strand(cu + q * w * .86 + .012 * np.sin(9 * v + q * 7 + ph), w * (.17 if full else .22) + .006, br, R.uniform(-.03, .22), l_ * R.uniform(.80, 1.02))
            for _ in range(4): u0 = R.uniform(.05, .95); strand(u0 + R.uniform(-.10, .10) * v ** 1.5, .010, R.uniform(.4, 1.), R.uniform(0, .2), R.uniform(.85, 1.02))
            tt = tt * (1 - .30 * smooth(.30, 0, v))
        A[m] = al * smooth(0, .03, u) * smooth(1, .97, u); T[m] = tt
    T = T * (1 - .30 * lt) + .22 * lt; T = T + (.45 - T) * c['hair'].get('calm', 0); t = np.clip(.04 + .92 * T, 0, 1); return np.clip(d + (l - d) * t[:, None], .008, .97), A, .14 + .70 * T
def parting(S, p, X, N):
    """where the hair divides one sees a thin line of skin: on top of the head the strands left and right of it run apart"""
    q = p.normals(); q = q * np.sign((q * (p.x - [0, S.eye[0][1], S.eye[0][2] - .085])).sum(1, keepdims=True)); D = hairways(S, p, S.c); e = (S.eye[0] + S.eye[1]) / 2; m = (q[:, 1] > .55) & (np.abs(p.x[:, 0]) < .05); x, z, s = p.x[m, 0], p.x[m, 2], np.sign(D[m, 0]); Z = np.arange(e[2] - .10, e[2] + .06, .008); L = []
    for c in Z:
        k = np.abs(z - c) < .014
        if k.sum() < 8: continue
        g = np.linspace(-.028, .028, 57); r = [(np.sign(x[k] - a) != s[k]).mean() for a in g]; b = np.min(r)
        if b < .22: L.append((c, g[np.isclose(r, b)].mean()))
    if len(L) < 4: return np.full(len(X), 9.)
    L = np.array(L); f = np.polyfit(L[:, 0], L[:, 1], 2); a, b = L[0, 0], L[-1, 0]; w = np.abs(X[:, 0] - np.polyval(f, X[:, 2])); w += np.maximum(a - X[:, 2], 0) * .5 + np.maximum(X[:, 2] - b - .01, 0) * .5; return np.where((N * (X - [0, e[1], e[2] - .085])).sum(1) * np.sign(1) > -9, np.where(X[:, 1] > e[1] + .045, w, 9.), 9.)
def brown(c, C):
    """the brown eyes of the source are red ones: same light and dark, the hue of a brown eye"""
    if not c['eyes'].startswith('brown'):   # light eyes are darker and greyer in life than on their picture, above all at the rim
        m = (smooth(.10, .30, (C.max(1) - C.min(1)) / np.maximum(C.max(1), .01)) * smooth(.75, .5, C[:, 0]))[:, None]; g = lum(C)[:, None]; return C * (1 - m) + (g + (C - g) * .34) * (.78 - .26 * smooth(.10, .38, g)) * m
    m = (smooth(.25, .5, (C.max(1) - C.min(1)) / np.maximum(C.max(1), .01)) * smooth(.5, .3, lum(C)) * .85)[:, None]; return C * (1 - m) + lum(C)[:, None] / .534 * np.array([1., .43, .19]) * m
def relief(T, k):
    """small bumps out of light and dark"""
    g = cv2.GaussianBlur(lum(T), (0, 0), .8); g = g - cv2.GaussianBlur(g, (0, 0), 9); x = cv2.Sobel(g, cv2.CV_32F, 1, 0, ksize=3) * k; y = cv2.Sobel(g, cv2.CV_32F, 0, 1, ksize=3) * k; n = np.stack([-x, y, np.ones_like(x)], 2); return n / np.linalg.norm(n, axis=2, keepdims=True) * .5 + .5

def run(only=None):
    t0 = time.time(); SS = [assemble.get(c) for c in CAST]; P = [p for S in SS for p in S.P]; layout(P); col = np.zeros((W * W, 4), np.uint8); nor = np.zeros((H2 * H2, 3), np.uint8); nor[:] = (128, 128, 255); got = np.zeros(W * W, bool); g2 = np.zeros(H2 * H2, bool)
    for S in SS:
        c = S.c
        for p in S.P:
            if p.name == 'skin': p.wet = np.clip(raster.pick(pic(mh.DATA / 'textures/mpfb_lips.jpg')[..., :3], p.uv[:, 0], p.uv[:, 1]).mean(1) * 1.2, 0, 1) * .75 * (np.linalg.norm(p.x - S.mouth, axis=1) < .045); e_ = (S.eye[0] + S.eye[1]) / 2; g_ = lambda o, r: np.exp(-(((p.x - o) / r) ** 2).sum(1)) * (p.w[:, ix['head']] > .5); p.wet = np.maximum(p.wet, .42 * np.clip(g_(S.tip - [0, 0, .004], [.012, .014, .02]) + .8 * g_(S.tip + [0, .025, -.012], [.007, .022, .02]) + .85 * g_([0, e_[1] + .048, S.tip[2] - .022], [.034, .020, .03]) + .5 * g_([0, S.mouth[1] - .030, S.tip[2] - .025], [.012, .009, .02]) + .35 * (g_([.036, e_[1] - .022, S.tip[2] - .035], [.012, .010, .02]) + g_([-.036, e_[1] - .022, S.tip[2] - .035], [.012, .010, .02])), 0, 1))   # where skin shines a little
            if only and c['name'] not in only: 
                continue
            m = mat(p.dir) if p.dir is not None and p.cls not in (5, 6) else {}; dif = p.spec.get('tex') or m.get('dif'); a3 = np.linalg.norm(np.cross(p.x[p.f[:, 1]] - p.x[p.f[:, 0]], p.x[p.f[:, 2]] - p.x[p.f[:, 0]]), axis=1).sum(); d1, d2 = p.uv[p.f[:, 1]] - p.uv[p.f[:, 0]], p.uv[p.f[:, 2]] - p.uv[p.f[:, 0]]; per = roomscale(p); mpu = np.sqrt(a3 / max(np.abs(d1[:, 0] * d2[:, 1] - d2[:, 0] * d1[:, 1]).sum(), 1e-9)); hf = None
            i, t, b = cover(p, p.f); X = over(p.x, p.f, t, b); uv = over(p.uv, p.f, t, b); ao = over(p.ao, p.f, t, b)[:, 0]; N = unit(over(p.n, p.f, t, b)); A = np.ones(len(X), np.float32)
            ppu = float(np.sqrt(sum(r[2] * r[3] for r in p.rects) / max(sum((p.box[r[4]][2] - p.box[r[4]][0]) * (p.box[r[4]][3] - p.box[r[4]][1]) for r in p.rects), 1e-9))); smp = lambda f: raster.pick(soft(f, pic(f).shape[1] / ppu), uv[:, 0].astype(np.float64) % 1.0000001, uv[:, 1].astype(np.float64) % 1.0000001)
            if p.cls == 0: p.fnow = p.f[t]; p.fnow_all, p.at_now = p.f, (t, b); C = skin_paint(S, p, X, N, uv, ao, 2048 / (p.k * 2048 * p.lo), over(p.deep if hasattr(p, 'deep') else np.zeros(len(p.x)), p.f, t, b)[:, 0])
            if p.cls == 0:   # the skin photographs are too red for daylight: less color, and dark skin a little lighter, so that it keeps its form in the shade
                g_ = lum(C)[:, None]; dk = float(smooth(.16, .05, float(np.median(g_)))); C = (g_ + (C - g_) * (.84 - .10 * dk)) * (1.02 + .42 * dk)
            elif p.cls in (1, 2, 3): D = smp(dif)[:, :3] if dif else None; C, hf = cloth_paint(S, p, X, uv, ao, D, p.f, t, b, per[p.room[p.f[t, 0]]], seams(p, i) if p.cls in (1, 2) and p.name not in ('cap', 'hood') else None)
            elif p.cls == 4:
                if p.name == 'locks': C, A, _ = lock_paint(p, c, uv)
                elif p.spec.get('paint') == 'shell': d, l = hexc(c['haircol'][0]), hexc(c['haircol'][1]); z = noise(X, 520., 2) * .5 + .5; C = (d + (l - d) * (z ** 1.5)[:, None]) * np.array([1.08, 1., .96]); e = over(p.edge, p.f, t, b)[:, 0] if hasattr(p, 'edge') else 1; A = np.clip(e * 2.2 - .4 + (z - .5) * 1.2, 0, 1)
                else:
                    D = smp(dif); a0 = D[:, 3] if D.shape[1] == 4 else np.ones(len(X), np.float32); C, A = hair_paint(S, p, X, uv, D[:, :3], a0)
                    if p.spec.get('tex'): A = np.clip(A * 1.7, 0, 1)   # the locks bring the gaps
                    if p.spec.get('fine'): C = fine(S, p, X, uv, C)
                    if 'locks' in c['hair']: C = C * (.62 + .30 * smooth(.25, .75, float(lum(hexc(c['haircol'][1])[None])[0])))   # the hair below the locks lies in their shade
                    if c['hair'].get('part'): w = parting(S, p, X, N); k_ = np.random.default_rng(3); sc_ = smooth(.0030, .0010, w + .0016 * n2(X[:, 2], X[:, 0], 260., 2)) * .85; skc = np.array([.78, .50, .38]) * np.array(c['tone']); C = C * (1 - .26 * smooth(.012, .002, w))[:, None]; C = C * (1 - sc_[:, None]) + skc * sc_[:, None]
                    if hasattr(p, 'rim') and p.rim.max() > 0: k_ = str(dif) + 's'; _t[k_] = _t[k_] if k_ in _t else strands(pic(dif))[..., None]; s_ = raster.pick(np.ascontiguousarray(np.atleast_3d(soft(None, max(1., pic(dif).shape[1] / ppu * .7), k_))), uv[:, 0].astype(np.float64), uv[:, 1].astype(np.float64))[:, 0]; s_ = thin(p, X, uv) if p.spec.get('fine') else s_ * .30 + .70 * combed(S, p, c, X, t, b); rm = over(p.rim, p.f, t, b)[:, 0]; A = A * smooth(rm * 1.25 - .30, rm * 1.25 - .02, s_ * .92)
            elif p.cls == 5: D = pic(mh.SYS / f"eyes/materials/{c['eyes']}_eye.png"); C = raster.pick(D[..., :3], uv[:, 0].astype(np.float64), uv[:, 1].astype(np.float64)); sc = smooth(.10, .02, C.max(1) - C.min(1)) * smooth(.45, .6, lum(C)); C = C * (1 - sc[:, None] * .10); C = C * np.where((sc > .5)[:, None], np.array([1., .955, .92]), 1.); C = brown(c, C)
            elif p.cls == 6: D = pic(sorted(p.dir.glob('*.png'))[0]); D = raster.pick(D, uv[:, 0].astype(np.float64), uv[:, 1].astype(np.float64)); A = np.clip(D[:, 3] * (.62 if c['body']['sex'] == 'female' else .85), 0, 1); C = np.tile(hexc(c['haircol'][0]) * .6 + .02, (len(X), 1))
            else: C = np.tile(np.array([.66, .61, .52], np.float32), (len(X), 1))
            # where cloth lies on skin, or a shirt on trousers: a dark line close to the edge, and a soft shade around it
            edge = rims(S, p) if p.cls in (0, 1, 2) and p.name not in ('cap', 'hood') else None
            if edge is not None: g_ = edge.query(X, distance_upper_bound=.05, workers=2)[0]; C = C * (1 - (.12 if p.cls == 0 else .07) * smooth(.020, .003, g_))[:, None]
            col[i, :3] = np.clip(C * 255 + .5, 0, 255); col[i, 3] = np.clip(A * 255 + .5, 0, 255); got[i[A > .25]] = True
            # bumps, at half size: the fine shape seen from the coarse one
            f0 = p.lod[0]; i, t, b = cover(p, p.f, True); X = over(p.x, p.f, t, b); uv = over(p.uv, p.f, t, b); N = unit(over(p.n, p.f, t, b)); ao = over(p.ao, p.f, t, b)[:, 0]; Ts, ws = tangents(p.x, p.uv, p.n, p.f); T = unit(over(Ts, p.f, t, b)); w = over(ws, p.f, t, b); Bn = np.cross(N, T) * np.sign(w); D = None
            if p.cls == 0: r = pic(c['skin']); k = str(c['skin']) + 'r'; _t[k] = _t.get(k) if k in _t else relief(r[..., :3], 3.0 if c['body']['years'] > 50 else 2.4); D = raster.pick(soft(None, 2 * 2048 / (p.k * 2048 * p.lo), k), uv[:, 0].astype(np.float64), uv[:, 1].astype(np.float64))
            elif p.cls in (1, 2, 3) and m.get('nor'): D = raster.pick(np.ascontiguousarray(soft(m['nor'], pic(m['nor']).shape[1] / ppu * 2)[..., :3]), uv[:, 0].astype(np.float64), uv[:, 1].astype(np.float64))
            Nd = N.copy()
            rn = 2 * 2048 / (p.k * 2048 * p.lo) if p.cls == 0 else 1.
            if D is not None: D = D * 2 - 1; s = 1.25 if p.cls in (1, 2) else 1.; Nd = unit(T * D[:, :1] * s + Bn * D[:, 1:2] * s + N * np.maximum(D[:, 2:], .1))
            if hf is not None:   # heights as a picture: slopes along the two directions of the picture
                full = np.zeros(W * W, np.float32); ii, tt, bb = cover(p, p.f); full[ii] = hf; mk = np.zeros(W * W, np.uint8); mk[ii] = 1; g = np.zeros((len(i), 2), np.float32); hx = (i % H2) * 2; hy = (i // H2) * 2; full = full.reshape(W, W); mk = mk.reshape(W, W); av = lambda y, x: (full[np.clip(y, 0, W - 1), np.clip(x, 0, W - 1)], mk[np.clip(y, 0, W - 1), np.clip(x, 0, W - 1)])
                (h0, m0), (h1, m1), (h2, m2), (h3, m3) = av(hy, hx - 2), av(hy, hx + 3), av(hy - 2, hx), av(hy + 3, hx); Ta, wa = tangents(p.x, p.at * [1, 1], p.n, p.f); T2 = unit(over(Ta, p.f, t, b)); B2 = np.cross(N, T2) * np.sign(over(wa, p.f, t, b)); mpp = mpu / (p.k * 2048 * 1.) ; mpp = np.sqrt(a3 / max(np.abs(np.cross(np.c_[p.at[p.f[:, 1]] - p.at[p.f[:, 0]], np.zeros(len(p.f))], np.c_[p.at[p.f[:, 2]] - p.at[p.f[:, 0]], np.zeros(len(p.f))])[:, 2]).sum(), 1e-6)); gx = (h1 - h0) * (m0 & m1) / (5 * mpp); gy = (h3 - h2) * (m2 & m3) / (5 * mpp); Nd = unit(Nd - T2 * gx[:, None] - B2 * gy[:, None])
            Tl, wl = tangents(p.x, p.at * [1, -1], p.n, f0); Tq, wq = tangents(p.x, p.at * [1, -1], p.n, p.f); z_ = np.ones(len(p.x), bool); z_[f0.ravel()] = False; Tl[z_] = Tq[z_]; wl[z_] = wq[z_]; z_ = np.linalg.norm(Tl, axis=1) < .5; Tl[z_] = unit(np.cross(p.n[z_], [.31, .17, .93])); used = np.zeros(len(p.x), bool); used[f0.ravel()] = True; p.tan, p.tw = Tl, wl; ij, tj, bj = cover(p, f0, True); at = np.full(H2 * H2, -1, np.int32); at[i] = np.arange(len(i)); r = at[ij]; ok = r >= 0; ij, tj, bj, r = ij[ok], tj[ok], bj[ok], r[ok]; Nl = unit(over(p.n, f0, tj, bj)); Tj = over(Tl, f0, tj, bj); Tj = unit(Tj - Nl * (Tj * Nl).sum(1, keepdims=True)); Bj = np.cross(Nl, Tj) * np.sign(over(wl, f0, tj, bj)); v = Nd[r]; q = np.stack([(v * Tj).sum(1), (v * Bj).sum(1), (v * Nl).sum(1)], 1); q[:, 2] = np.maximum(q[:, 2], .15); q = unit(q)
            am = None if not m.get('aom') or p.cls not in (1, 2) else raster.pick(np.ascontiguousarray(soft(m['aom'], pic(m['aom']).shape[1] / ppu * 2)[..., :3]), uv[:, 0].astype(np.float64), uv[:, 1].astype(np.float64))[:, 0]
            if p.cls == 4:   # hair: which way it runs at every point, and light and dark strands for the shine
                p.tan, p.tw = hairways(S, p, c) if p.name != 'locks' else p.tfix, np.ones(len(p.x))
                if c['hair'].get('afro') or 'shell' in c['hair']: p.tw = -np.ones(len(p.x))   # curls: no single way to run, so no band of shine
                if dif: k = str(dif) + 's'; _t[k] = _t[k] if k in _t else strands(pic(dif))[..., None]; sv = raster.pick(np.ascontiguousarray(np.atleast_3d(soft(None, pic(dif).shape[1] / ppu * 2, k))), uv[:, 0].astype(np.float64), uv[:, 1].astype(np.float64))[:, 0]
                elif p.name == 'locks': sv = lock_paint(p, c, uv)[2]
                else: sv = noise(X, 700., 2) * .5 + .5
                if p.spec.get('fine'): sv = .35 * sv + .65 * thin(p, X, uv)
            if p.cls == 5: ao = occ_eye(S, p, X, N)
            if am is not None: ao = ao * (.45 + .55 * am)
            if edge is not None: g_ = edge.query(X, distance_upper_bound=.05, workers=2)[0]; ao = ao * (1 - (.26 if p.cls == 0 else .16) * smooth(.024, .002, g_))
            nor[i] = np.stack([np.full(len(i), 128), np.full(len(i), 128), np.clip(ao * 255, 0, 255)], 1).astype(np.uint8); nor[ij, 0] = np.clip(q[:, 0] * 127.5 + 128, 0, 255); nor[ij, 1] = np.clip(q[:, 1] * 127.5 + 128, 0, 255); g2[i] = True
            if p.cls == 4: nor[i, 0] = np.clip(sv * 255, 0, 255); nor[i, 1] = 128
        print(f"painted {c['name']:12s} {time.time() - t0:6.1f} s", flush=True)
    return SS, spread(col.reshape(W, W, 4), got.reshape(W, W)), spread(nor.reshape(H2, H2, 3), g2.reshape(H2, H2))
def occ_eye(S, p, X, N):
    sk = S.skin; la = [q for q in S.P if q.cls == 6][0]; scene(np.concatenate([sk.x[sk.f], la.x[la.f]])); a = occ(X, N, .03, .0004, 48); return np.clip(.10 + a * 1.05, 0, 1)
def spread(im, ok):
    """colors run on into the empty space, so that no edge shows at a distance"""
    n = im.shape[2]; lv = [(im[..., :3].astype(np.float32) * ok[..., None], ok.astype(np.float32))]
    while lv[-1][0].shape[0] > 4: a, w = lv[-1]; lv.append((cv2.resize(a, None, fx=.5, fy=.5, interpolation=cv2.INTER_AREA), cv2.resize(w, None, fx=.5, fy=.5, interpolation=cv2.INTER_AREA)))
    cur = lv[-1][0] / np.maximum(lv[-1][1], 1e-6)[..., None]
    for a, w in lv[-2::-1]: up = cv2.resize(cur, (a.shape[1], a.shape[0]), interpolation=cv2.INTER_LINEAR); k = np.clip(w * 4, 0, 1)[..., None]; cur = a / np.maximum(w, 1e-6)[..., None] * k + up * (1 - k)
    out = im.copy(); out[..., :3][~ok] = np.clip(cur[~ok], 0, 255); return out
