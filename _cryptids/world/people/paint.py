"""Paints everything into one picture for all ten people: color + holes (4096), and small bumps + occlusion (2048).
Hair has no bumps: there the second picture holds how light each strand is, and the points carry the way the hair runs. Its strands are drawn out along that way (drawn), and toward its edges the shape goes over into single ones.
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
def hairways(S, p, c):
    """which way the hair runs at every point of a hair part. Hair that is combed back or parted (back) runs backward from the forehead"""
    m = mat(p.dir) if p.dir is not None else {}; dif = p.spec.get('tex') or m.get('dif'); n = p.normals(); Ts, ws = tangents(p.x, p.uv, n, p.f)
    if dif: k = str(dif) + 'g'; _t[k] = _t[k] if k in _t else grain(pic(dif)); gd = raster.pick(_t[k], p.uv[:, 0].astype(np.float64), p.uv[:, 1].astype(np.float64)); us = uvscale(p); d3 = Ts * gd[:, :1] * us[0] + np.cross(n, Ts) * ws[:, None] * gd[:, 1:] * us[1]
    else: d3 = np.tile([0., -1, 0], (len(p.x), 1))
    crown = np.array([0, S.X[:mh.NB, 1].max() - .01, S.J[ix['head'], 2] - .01]); d3 = unit(d3 - n * (d3 * n).sum(1, keepdims=True)); to = unit(p.x - crown) + [0, -.6, 0]; e_ = (S.eye[0] + S.eye[1]) / 2; fr_ = (smooth(e_[2] - .050, e_[2] - .012, p.x[:, 2]) * smooth(e_[1] + .030, e_[1] + .050, p.x[:, 1]))[:, None] if c['hair'].get('back') else 0; to = to * (1 - fr_) + (np.stack([np.sign(p.x[:, 0]) * 1., np.full(len(p.x), .10), np.full(len(p.x), -1.2)], 1)) * fr_ if c['hair'].get('back') else to; sg = np.sign((d3 * to).sum(1)); sg[sg == 0] = 1; d3 = d3 * sg[:, None]; q3 = np.zeros((int(p.pid.max()) + 1, 3)); np.add.at(q3, p.pid, d3); d3 = unit(q3[p.pid] + d3 * .5); w_ = c['hair'].get('way')
    if w_:   # combed: all of it back and down, or toward the place where it is tied together, or out from the crown, or away from the parting; the picture of the library knows nothing of that
        q = p.x - [0, e_[1] + .02, e_[2] - .085]; L_ = np.full(len(q), 1.)
        if w_ == 'back': to = np.stack([q[:, 0] * 1.5, .75 * smooth(.02, .085, q[:, 2]) - .55 * smooth(.03, -.06, q[:, 2]) - .12, np.full(len(q), -1.)], 1)
        elif w_ == 'crown': top_ = q[:, 1].max(); to = unit(q - [.012, top_ - .004, -.052]) + [0, -.45, 0]; to[:, 2] += .35 * smooth(-.01, .05, q[:, 2]) * smooth(.03, .06, q[:, 1])
        elif w_ == 'part': to = np.stack([np.sign(q[:, 0]) * .9, np.full(len(q), -.55), -.30 * smooth(.02, .06, q[:, 2])], 1); L_ = smooth(.030, .062, q[:, 1])
        else: pc = p.pieces(p.pid); far = np.array([np.linalg.norm(q[pc == i], axis=1).mean() if (pc == i).any() else 0 for i in range(pc.max() + 1)]); tail = far[pc] > .125; r_ = q[tail]; knot = r_[r_[:, 1] > np.percentile(r_[:, 1], 96)].mean(0); to = knot + [0, 0, .02] - q; L_ = 1. * ~tail
        to = unit(to); to = to - n * (to * n).sum(1, keepdims=True); l = np.linalg.norm(to, axis=1); k = (L_ * smooth(.06, .22, l))[:, None]; to = unit(to); d3 = unit(d3 * np.where((d3 * to).sum(1) < 0, -1, 1)[:, None] * (1 - k) + to * k)
        if w_ == 'crown': a_ = (.45 * noise(p.x.astype(np.float32), 34., 2))[:, None]; d3 = unit(d3 * np.cos(a_) + np.cross(n, d3) * np.sin(a_))
    return d3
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
    q = p.pieces(); u = p.uv
    if p.name == 'skin': hw = np.bincount(q, p.w[:, ix['head']]) / np.maximum(np.bincount(q), 1); u = np.where((hw[q] > .5)[:, None], warp(p.uv), p.uv)   # only the head: an arm would be torn in two
    p.ua = u; n = q.max() + 1; bx = np.array([[*u[q == i].min(0), *u[q == i].max(0)] for i in range(n)]); g = np.arange(n); p.dense = np.ones(n)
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
def tailor(S, p, X, arm, U):
    """what every top has: folds that run from the armpits over the chest and down the sides, that pull at the waist and hang as pipes from the chest to the hem; crossing folds on a sleeve; a ribbed band at the neck; hems laid double with two rows of stitches. Each fold is a line of its own with a crest and a shaded side, so that it is seen in flat light too. Gives height (m), shade, light"""
    w = p.spec; k = w['paint']; J = S.J; R = np.random.default_rng(sum(map(ord, S.c['name'])) * 7 + 5); n = len(X); H = np.zeros(n, np.float32); G = np.zeros(n, np.float32); L = np.zeros(n, np.float32); wide, high = dict(sweat=(1.45, 1.35), sprig=(.9, .85), plaid=(.95, 1.), check=(.95, .9), floral=(.9, .6)).get(k, (1., 1.)); zm = J[ix['spine_02'], 2]; fr = smooth(-.022, .022, X[:, 2] - zm); tr = smooth(.62, .34, arm); y = X[:, 1]; waist, am = J[ix['spine_01'], 1], J[ix['spine_03'], 1]; body = arm < .3; lo = np.percentile(y[body], .5) if body.any() else y.min(); m_ = body & (np.abs(y - waist) < .025); xw = np.percentile(np.abs(X[m_, 0]), 97) if m_.any() else .14; top_ = w.get('part') == 'top'
    def fold(P2, A, B, bend, wd, hg, m):
        A, B = np.asarray(A, float), np.asarray(B, float); d = B - A; l = np.hypot(*d); d = d / l; q = P2 - A; t = (q @ d) / l; i = np.nonzero((t > -.05) & (t < 1.05) & (np.abs(q[:, 1] * d[0] - q[:, 0] * d[1]) < abs(bend) + wd * 6) & (m > .01))[0]
        if not len(i): return
        t = t[i]; s = q[i, 1] * d[0] - q[i, 0] * d[1] - bend * 4 * np.clip(t, 0, 1) * (1 - np.clip(t, 0, 1)); s = s * (1 if d[0] >= 0 else -1) + .0022 * np.sin(t * 9 + A[0] * 90); v = wd * wide * (.70 + .65 * np.clip(t, 0, 1)); q = smooth(-.03, .12, t) * smooth(1.02, .50, t) * m[i]; H[i] += hg * high * q * np.exp(-(s / v) ** 2); G[i] = np.maximum(G[i], q * np.exp(-((s + 1.45 * v) / (.85 * v)) ** 2)); L[i] = np.maximum(L[i], q * np.exp(-((s - .25 * v) / (.75 * v)) ** 2))
    for g in (1., -1.):
        s_ = 'l' if g > 0 else 'r'; sh, el = J[ix['upperarm_' + s_]], J[ix['lowerarm_' + s_]]; P2 = np.stack([X[:, 0] * g, y], 1); x0, y0 = abs(sh[0]) - .016, sh[1] - .078; j = lambda a: 1 + R.uniform(-a, a)
        for f in (fr, 1 - fr):
            m = f * tr
            for an, le, h_ in ((34, .105, .0040), (12, .135, .0050), (-12, .150, .0052), (-36, .165, .0050), (-60, .200, .0044)):   # from the armpit; no side like the other
                if R.random() < .20: continue
                a = np.radians(an + R.uniform(-15, 15)); le = le * j(.32); h_ = h_ * R.uniform(.55, 1.30); A = (x0 - .010 * np.cos(a), y0 + .010 * np.sin(a)); fold(P2, A, (A[0] - le * np.cos(a), A[1] + le * np.sin(a)), R.uniform(-.012, .012), .0078 * j(.2), h_ * j(.25), m)
            if not top_: continue
            for dy, sl, le, h_ in ((.074, -20, .125, .0042), (.044, 10, .155, .0050), (.014, -8, .175, .0056), (-.016, 14, .150, .0054), (-.044, -4, .130, .0046)):   # from the side, at the waist
                if R.random() < .22: continue
                a = np.radians(sl + R.uniform(-15, 15)); le = le * j(.35); h_ = h_ * R.uniform(.5, 1.30); A = (xw - .002, waist + dy + R.uniform(-.006, .006)); fold(P2, A, (A[0] - le * np.cos(a), A[1] + le * np.sin(a)), R.uniform(-.014, .014), .0080 * j(.2), h_ * j(.25), m)
            if R.random() < .65: fold(P2, (x0 * j(.12), am + R.uniform(.02, .09)), (R.uniform(-.09, .0), waist + R.uniform(-.03, .05)), R.uniform(-.03, .03), .0110 * j(.2), .0042 * j(.25), m * .8)   # one long pull across, from a shoulder to the other side of the waist
            for x1, x2 in ((.090, .050), (.050, .108)):   # long soft ones, from the chest down over the belly
                fold(P2, (x1 * j(.15), am + .015 * j(.5)), (x2 * j(.3), max(lo + .01, waist - .12)), R.uniform(-.026, .026), .0150 * j(.2), .0044 * j(.25), m * .55)
        if top_:   # the sleeve: folds that cross it from below, and where it is long, rings in the bend and slanting ones on the lower arm
            ua = unit(el - sh); q = X - sh; t = q @ ua; o = q - t[:, None] * ua; r = np.linalg.norm(o, axis=1); side = unit(np.cross(ua, [0, 0, 1.])); an = np.arctan2(o[:, 2], -(o @ side) * np.sign(-(np.array([0, -1., 0]) @ side) or 1)); m = smooth(.45, .75, arm) * ((X[:, 0] * g) > 0); ri = lambda v: (.5 + .5 * np.sin(v)) ** 2.2; u = t + .020 * np.cos(an * 1. + g) + .010 * np.sin(2 * an + 1.7 * g) + .006 * noise(X, 14., 1); E = m * smooth(-.01, .03, t) * smooth(.16, .11, t) * (.35 + .65 * smooth(-.2, .9, np.cos(an))); v = 2 * np.pi * u / (.034 * wide); H += .0040 * high * E * ri(v); G = np.maximum(G, E * ri(v - 2.2)); L = np.maximum(L, E * ri(v + .3) * .8)
            if k in ('sweat', 'sprig', 'plaid'):
                q = X - el; t = q @ ua; c_ = smooth(-.4, .7, (o / np.maximum(r, 1e-6)[:, None])[:, 2]); E = m * np.exp(-(t / .062) ** 2) * (.30 + .70 * c_); v = 2 * np.pi * (t + .007 * noise(X, 26., 2)) / (.027 * wide); H += .0044 * E * ri(v); G = np.maximum(G, E * ri(v - 2.2)); L = np.maximum(L, E * ri(v + .3) * .8); E = m * smooth(.06, .10, t) * smooth(.24, .18, t); v = 2 * np.pi * (t + .018 * np.cos(an + 1.)) / (.043 * wide); H += .0030 * high * E * ri(v); G = np.maximum(G, E * ri(v - 2.2) * .8); L = np.maximum(L, E * ri(v + .3) * .6)
    if top_:   # the hem is a little gathered: pipes of different length
        ph = np.arctan2(X[:, 0], X[:, 2] - zm); P_ = np.stack([np.sin(ph), np.cos(ph), np.zeros(n)], 1).astype(np.float32); le = .055 + .055 * noise(P_, 5., 2) + .02; E = tr * smooth(le, le * .25, y - lo) * smooth(-.01, .012, y - lo - .004); v = ph * 17 + 2.4 * noise(P_ + 3.3, 4., 2); ri = lambda v: (.5 + .5 * np.sin(v)) ** 1.8; H += .0034 * high * E * ri(v); G = np.maximum(G, E * ri(v - 2.3) * .8); L = np.maximum(L, E * ri(v + .3) * .7)
    return H, np.clip(G, 0, 1), np.clip(L, 0, 1)
def cloth_paint(S, p, X, uv, ao, D, F, t, b, mpu, edge=None):
    """color of cloth and a height for small bumps (meters)"""
    w = p.spec; k = w['paint']; base = hexc(w.get('base', '#888888')); n = len(X); U = uv * mpu; L = lum(D) if D is not None else np.ones(n, np.float32); h = np.zeros(n, np.float32); weave = n2(U[:, 0], U[:, 1], 900., 1) * .5 + n2(U[:, 0], U[:, 1], 380., 1, 3.) * .5; big = noise(X, 7., 3); q = np.percentile(L, [4, 50, 96]) if n else [0, .5, 1]; Ln = np.clip((L - q[0]) / max(q[2] - q[0], 1e-3), 0, 1); Lr = np.clip(L / max(q[1], .02), .15, 1.8); C = np.tile(base, (n, 1)); trim = hexc(w['trim']) if 'trim' in w else base * .6; J = S.J; Xo = over(getattr(p, 'org', p.x), F, t, b)   # patterns are printed on the cloth before it falls
    if k in ('tee', 'sport', 'legging', 'sweat', 'stripes'):
        he = w.get('heather', .2); m = n2(U[:, 0] * .3, U[:, 1], 900., 2) * .6 + n2(U[:, 0], U[:, 1] * .3, 900., 2, 9.) * .4; C = C * (1 + m * .10 * he)[:, None]
        if D is not None and (D[:, 2] - D[:, 0]).max() > .3:   # the darker ring at the neck of the blue shirts
            ring = smooth(.32, .24, L) * (D[:, 0] < .16) * (D[:, 2] > .3); ring = ring * smooth(.130, .105, np.hypot(X[:, 0], (X[:, 2] - J[ix['neck_01'], 2]) * .9)) * smooth(J[ix['neck_01'], 1] - .105, J[ix['neck_01'], 1] - .085, X[:, 1]); C = C * (1 - ring[:, None]) + (hexc(w['trim']) if k in ('sport', 'stripes') else base * .80) * ring[:, None]; h += ring * .0008
        if k == 'legging': o = D is not None and (L > .7); s = np.asarray(o, np.float32) * .8 if o is not False else 0; C = C * (1 - np.reshape(s, (-1, 1))) + trim * np.reshape(s, (-1, 1))
        if k == 'sweat':
            a, y, arm = around(S, p, Xo, F, t, b); lo = X[:, 1].min(); hem = (X[:, 1] < lo + .055) & (arm < .5) & (p.name != 'hood'); wr = np.zeros(n, bool)
            for s in 'lr': o, e = J[ix['lowerarm_' + s]], J[ix['hand_' + s]]; d = (e - o) / np.linalg.norm(e - o); wr |= ((X - o) @ d > np.linalg.norm(e - o) - .062) & (arm > .5) & ((X[:, 0] > 0) == (o[0] > 0))
            rib = (hem | wr) & (p.name != 'hood'); r = np.where(rib, np.sin(a * 2 * np.pi / .0062), 0); C *= (1 + r * .07 - rib * .06)[:, None]; h += r * .0006
            if p.name != 'hood':   # the pocket on the belly
                x, y2 = np.abs(X[:, 0]), X[:, 1] - lo; fr = X[:, 2] > J[ix['spine_01'], 2] + .02; edge = np.maximum(np.maximum(x - .135 - np.minimum(0, .13 - y2) * .55, .058 - y2), y2 - .215); C *= (1 - .32 * line(edge, 0, .004, .003) * fr - .12 * line(edge, -.008, .0016, .0016) * fr)[:, None]; h += smooth(.002, -.002, edge) * fr * .0016
                for sg in (-1, 1): s = line(X[:, 0], sg * (.032 + .1 * np.maximum(0, y - .0) * 0), .0055, .002) * fr * (X[:, 1] > J[ix['spine_03'], 1] - .02) * (X[:, 1] < J[ix['neck_01'], 1] - .015); C = C * (1 - s[:, None]) + trim * s[:, None]; h += s * .0022
    elif k in ('denim', 'twill', 'khaki'):
        if k == 'denim': li = hexc(w['light']); C = base + (li - base) * (.24 + .46 * Ln ** 1.2)[:, None]; C += (D - L[:, None]) * .12 if D is not None else 0; C *= (1 + weave * .03)[:, None]
        else: C = C * np.clip(.80 + .20 * Lr if k == 'twill' else .56 + .44 * Lr ** .8, .12, 1.25)[:, None] * (1 + weave * .06)[:, None]
        h += (Ln - .5) * .0006
    elif k in ('plaid', 'check'):
        a, y, arm = around(S, p, Xo, F, t, b)   # the threads themselves, and what is woven into them: cloth.py
        if k == 'check':
            C *= np.clip(.68 + .32 * Lr ** .75, .3, 1.12)[:, None]
        C *= (1 + weave * .08)[:, None]; fr = (X[:, 2] > J[ix['spine_02'], 2] + .03) & (arm < .5); pl = line(X[:, 0], .014, .0028, .002) * fr + line(X[:, 0], -.014, .0016, .0012) * fr * .4
        if k == 'plaid':
            C *= (1 - .45 * pl)[:, None]; h += smooth(-.014, -.016, -X[:, 0]) * smooth(.016, .014, -X[:, 0]) * fr * .0006; yb = (X[:, 1] / .085) % 1; bt = smooth(.0062, .0050, np.hypot(X[:, 0], (yb - .5) * .085)) * fr * (X[:, 1] < J[ix['neck_01'], 1] - .03); C = C * (1 - bt[:, None]) + np.array([.86, .83, .76]) * bt[:, None]; h += bt * .0016
            px, py = X[:, 0] - .082, X[:, 1] - (J[ix['spine_03'], 1] + .035); e = np.maximum(np.abs(px) - .052, np.abs(py) - .058 + np.abs(px) * .22 * (py < 0)); C *= (1 - .4 * line(e, 0, .003, .002) * fr)[:, None]; h += smooth(.002, -.002, e) * fr * .0011
    elif k in ('sprig', 'floral'):
        a, y, arm = around(S, p, Xo, F, t, b)   # the flowers: cloth.py
        C *= (1 + weave * .05)[:, None]
        if k == 'sprig': fr = (X[:, 2] > J[ix['spine_02'], 2] + .03) & (arm < .5); pl = line(Xo[:, 0], .013, .0016, .0014) * fr + line(Xo[:, 0], -.013, .0016, .0014) * fr; C *= (1 - .16 * pl)[:, None]; h -= pl * .0006; yb = (Xo[:, 1] / .078) % 1; bt = smooth(.0052, .0042, np.hypot(Xo[:, 0], (yb - .5) * .078)) * fr * (X[:, 1] < J[ix['neck_01'], 1] - .10); C = C * (1 - bt[:, None]) + np.array([.80, .79, .75]) * bt[:, None]; h += bt * .0014
    elif k == 'wire': C = C * (1 + weave * .02)[:, None]
    elif k == 'wool': C = C * (1 + n2(U[:, 0], U[:, 1], 160., 2) * .04)[:, None]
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
        g_ = line(edge, 0, .0040, .0036); st = line(edge, .0082, .0014, .0014) * (.75 + .25 * np.sin((U[:, 0] + U[:, 1]) * 2 * np.pi / .0052)); s_ = .7 if k in ('denim', 'twill', 'khaki', 'check') else 1.; sm_ = 1.9 if p.cls == 1 and k not in ('wool', 'legging') and p.name not in ('cap', 'hood') else 1.; C = C * (1 - (.20 * g_ + .15 * st) * s_ * sm_)[:, None]; h -= (g_ * .0011 * s_ + st * .0005 * s_) * sm_ ** 1.4
    # folds: broad ones that run slantwise, finer ones where cloth gathers
    if p.cls in (1, 2) and p.name not in ('cap',):
        waist = J[ix['spine_01'], 1]; am = J[ix['spine_03'], 1]; q = X * np.array([1., .62, 1.], np.float32); sl = np.zeros_like(q); sl[:, 0] = .35 * X[:, 1]; hf_ = smooth(-.075, .075, X[:, 0]); two = lambda f, z: noise(q + sl + z, f, 2) * hf_ + noise(q - sl + z + 9.1, f, 2) * (1 - hf_); mid_ = 1 / np.sqrt(hf_ ** 2 + (1 - hf_) ** 2); g1 = 1 - np.abs(np.clip(two(11., 0.) * mid_, -1, 1)); g2 = 1 - np.abs(np.clip(two(26., 3.3) * mid_, -1, 1)); wt = .55 + .75 * np.exp(-((X[:, 1] - waist) / .10) ** 2) + .75 * np.exp(-((X[:, 1] - am) / .08) ** 2) * smooth(.07, .15, np.abs(X[:, 0])); amt = dict(legging=.18, denim=.35, twill=.6, khaki=.25, check=.25, cap=0, sport=.7, sweat=1.1, floral=.45, wool=.35).get(k, .85) * w.get('folds', 1);
        if p.cls == 1 and k not in ('wool', 'legging') and p.name != 'hood':
            arm_ = around(S, p, Xo, F, t, b)[2]; H_, G_, L_ = tailor(S, p, X, arm_, U); h += H_; C = C * (1 - .235 * G_ + .075 * L_ * (1 - G_))[:, None]
            import assemble as as_, scipy.spatial as sp_; pts = np.zeros((int(p.pid.max()) + 1, 3)); pts[p.pid] = p.x; rg = [(q, pts[q]) for q in as_.rims(p)]; near_ = lambda Y: sp_.cKDTree(np.concatenate([Y + (np.roll(Y, -1, 0) - Y) * u_ for u_ in (0, .25, .5, .75)])).query(X)[0]; dash = .55 + .45 * smooth(-.2, .3, np.sin((U[:, 0] + U[:, 1]) * 2 * np.pi / .0046))
            for q, Y in rg:
                if as_.turns_(Y).mean() > 30 or k in ('plaid', 'check', 'sprig') and Y[:, 1].mean() > J[ix['spine_03'], 1] and abs(Y[:, 0].mean()) < .06: continue
                d_ = near_(Y); neck = Y[:, 1].mean() > J[ix['spine_03'], 1] and abs(Y[:, 0].mean()) < .06
                if k == 'floral':   # a narrow band sewn around neck and arms, without flowers
                    m = smooth(.0088, .0080, d_)[:, None]; C = C * (1 - m) + base * .93 * (1 + weave * .05)[:, None] * m; h += .0011 * m[:, 0]; C = C * (1 - .34 * line(d_, .0088, .0022, .0014) - .20 * line(d_, .0060, .0011, .0009) * dash - .22 * smooth(.0018, .0, d_))[:, None]
                elif neck and k in ('tee', 'sport', 'stripes'):   # the ribbed band at the neck
                    m = smooth(.0190, .0180, d_); an_ = np.arctan2(X[:, 0], X[:, 2] - J[ix['neck_01'], 2]); C = C * (1 - m * (.045 + .055 * np.sin(an_ * 150)) - .36 * line(d_, .0190, .0028, .0018) - .20 * line(d_, .0240, .0014, .0012) * dash - .20 * smooth(.0020, .0, d_))[:, None]; h += .0010 * m - .0012 * line(d_, .0190, .0030, .0020)
                elif k != 'sweat' or neck:   # a hem laid double: two rows of stitches, and the edge of the cloth beneath
                    C = C * (1 - (.30 * line(d_, .0135, .0019, .0013) + .30 * line(d_, .0192, .0019, .0013)) * dash - .15 * line(d_, .0225, .0036, .0030) - .22 * smooth(.0024, .0, d_))[:, None]; h += .0011 * smooth(.0225, .0195, d_) - .0007 * (line(d_, .0135, .0024, .0016) + line(d_, .0192, .0024, .0016)) - .0016 * smooth(.0035, .0, d_)
            if not rg or k in ('plaid', 'check', 'sprig'): d_ = sp_.cKDTree(as_.rimpoints(p)).query(X)[0]; C = C * (1 - .24 * line(d_, .0060, .0014, .0012) * dash - .18 * smooth(.0022, .0, d_))[:, None]
        amt = amt * (w.get('crease', .10) * 1.25 if 'hang' in w else 1.); h += (g1 ** 3 * .0092 + g2 ** 4 * .0030) * wt * amt; C = C * (1 - .15 * np.clip(wt * amt, 0, 1.3) * (1 - g1) ** 1.2)[:, None]
    return np.clip(C, .012, .97), h

# ---------------------------------------------------------------- skin, hair, eyes
def brow(S, X, col, c):
    g = mh.garment(mh.SYS / 'eyebrows' / c['brow']); v = (mh.fit(g, S.V) - [0, S.low, 0]) * .1; T = pic(sorted(g['dir'].glob('*.png'))[0]); f, ft = g['f'][:, :, 0], g['f'][:, :, 1]; lo, hi = v.min(0) - .004, v.max(0) + .004; m = np.nonzero(((X > lo) & (X < hi)).all(1))[0]
    if not len(m): return col
    if lum(hexc(c['brows'])) > .45: q = col[m]; av = np.median(q, 0); dk = np.clip((lum(av) - lum(q)) / .12 + np.clip((q[:, 0] - q[:, 2]) - (av[0] - av[2]) - .02, 0, 1) * 8, 0, 1)[:, None] * .8; col[m] = q * (1 - dk) + (av * .5 + q.mean(1, keepdims=True) * .5) * dk
    P = np.stack([(v[:, 0] - lo[0]) * 8000, (v[:, 1] - lo[1]) * 8000], 1); w, h = int((hi[0] - lo[0]) * 8000) + 1, int((hi[1] - lo[1]) * 8000) + 1; I, B, D = raster.fill(P, -v[:, 2], f.astype(np.int64), w, h, 0.); uv = raster.mix(g['uv'], ft, I, B); r = raster.pick(T, uv[..., 0].ravel().astype(np.float64), uv[..., 1].ravel().astype(np.float64)).reshape(h, w, -1); a = np.clip(r[..., 3] * 1.25, 0, 1) * (I >= 0) if T.shape[2] == 4 else np.zeros((h, w), np.float32); bl = lambda z: cv2.GaussianBlur(z.astype(np.float32), (0, 0), 1.9); a_ = bl(a); L_ = bl(lum(r) * a) / np.maximum(a_, 1e-3); q = X[m]; x = np.clip(((q[:, 0] - lo[0]) * 8000).astype(int), 0, w - 1); y = np.clip(((q[:, 1] - lo[1]) * 8000).astype(int), 0, h - 1); a = np.clip(a_[y, x] * 1.12, 0, 1) * .92; hc = hexc(c['brows']) * (.75 + .9 * L_[y, x])[:, None]; col[m] = col[m] * (1 - a[:, None]) + hc * a[:, None]; return col
def skin_paint(S, p, X, N, uv, ao, ratio, deep):
    c = S.c; T = soft(c['skin'], ratio); col = raster.pick(np.ascontiguousarray(T[..., :3]), uv[:, 0].astype(np.float64), uv[:, 1].astype(np.float64)); M = lambda n: raster.pick(pic(mh.DATA / 'textures' / f'mpfb_{n}.jpg')[..., :3], uv[:, 0].astype(np.float64), uv[:, 1].astype(np.float64)).mean(1); e = (S.eye[0] + S.eye[1]) / 2; mo, tip = S.mouth, S.tip; q = X - e; head = smooth(-.13, -.10, q[:, 1]) * (np.abs(X[:, 0]) < .12); L0 = lum(col); med = np.median(L0[(head > .5) & (q[:, 2] > -.01)]) if (head > .5).any() else .6
    # scalp: the photographs carry short hair there; it takes the color of this person's hair
    sc = head * smooth(-.012, -.045, q[:, 2] + np.maximum(q[:, 1] - .03, 0) * -.9 - 0) * smooth(-.045, -.015, q[:, 1] + (q[:, 2] + .06) * .25); hu = np.clip((med * .93 - L0) / (med * .35), 0, 1); sc = np.clip(sc * hu * 1.6, 0, 1); d, l = hexc(c['haircol'][0]), hexc(c['haircol'][1]); hc = d + (l - d) * np.clip(.15 + 1.2 * (L0 / med - .35), 0, 1)[:, None] * .7; tone = np.array(c['tone'], np.float32); col = col * tone; bald = c.get('bald', 0); col = col * (1 - sc[:, None] * .82) + hc * sc[:, None] * .82
    if hasattr(S, 'scalp'):   # roots: single short strands at the edge, closed hair behind it
        k = over(S.scalp, p.fnow_all, *p.at_now)[:, 0]; q_ = X - np.array([0, e[1] + .02, e[2] - .085], np.float32)
        if hasattr(S, 'scalpway'): D_ = unit(over(S.scalpway, p.fnow_all, *p.at_now)); q_ = q_ - D_ * ((q_ * D_).sum(1, keepdims=True) * (.95 if 'shell' not in c['hair'] else .3))
        if c['hair'].get('crop'): fh = (np.abs(X[:, 0]) < .035) & (q[:, 1] > .034) & (q[:, 1] < .052) & (q[:, 2] > -.02) & (k < .02); col = col * (1 - (smooth(.0, .22, k))[:, None]) + (np.median(col[fh], 0) * np.array([.90, .90, .92], np.float32) * (1 + noise(X, 300., 2) * .05)[:, None]).astype(np.float32) * smooth(.0, .22, k)[:, None] if fh.any() else col
        nz = flat01(noise(q_.astype(np.float32), 900., 2)) if not c['hair'].get('crop') else flat01(noise(X, 1500., 1) * .8 + noise(X, 640., 2) * .5); lt_ = smooth(.25, .75, float(lum(l[None])[0]))
        if hasattr(S, 'hairedge') and 'shell' not in c['hair']:   # the hairline: single hairs first, over a good centimeter ever more of them
            ed = over(S.hairedge, p.fnow_all, *p.at_now)[:, 0] + .0035 * noise(X, 95., 2); den = smooth(-.0125, .0075, ed); k = np.maximum(smooth(nz * .92, nz * .92 + .16, den ** 1.35 * 1.10) * (.45 + .50 * smooth(-.008, .006, ed)), smooth(nz * .62, nz * .62 + .34, k) * .94 * smooth(.0, .008, ed))[:, None]
        else: k = (smooth(nz * .62, nz * .62 + .34, k) * .94)[:, None]
        p.rootk = k[:, 0] if c['hair'].get('crop') else None
        col = col * (1 - k) + (tint(c, .26 + .56 * lt_ + .16 * ('shell' in c['hair']) + .42 * (nz - .5)) * (.92 - .08 * lt_ - .10 * ('shell' in c['hair'])) + col * (.08 + .24 * lt_)) * k if not c['hair'].get('crop') else col * (1 - k) + tint(c, .82 + .50 * (nz - .5)) * 1.06 * k   # nearly as light as the cropped hair above it, or it would stand before it as a black band
    G = lambda o, r: np.exp(-(((X - o) / r) ** 2).sum(1)); red = np.zeros(len(X), np.float32)
    for s in (1, -1): red += .75 * G([s * .040, mo[1] + .030, tip[2] - .045], [.017, .014, .03]) * head; red += .55 * smooth(.066, .074, np.abs(X[:, 0])) * head * smooth(.05, .02, np.abs(q[:, 1] + .015)) * smooth(.0, -.05, q[:, 2])
    red += .8 * G(tip - [0, 0, .004], [.015, .012, .02]); J = S.J; 
    for s in 'lr':
        red += .55 * G(J[ix['lowerarm_' + s]] - [0, 0, .02], [.04, .04, .04]) + .5 * G(J[ix['calf_' + s]] + [0, .01, .05], [.05, .05, .05])
        for f in ('index', 'middle', 'ring', 'pinky', 'thumb'):
            for i in (1, 2): red += .5 * G(J[ix[f'{f}_0{i}_{s}']], [.010, .010, .010])
    red = np.clip(red * c['red'], 0, 1.2); mott = noise(X, 60., 3); fine_ = noise(X, 190., 3); red = np.clip(red * (1 + .5 * fine_) + mott * .22 + np.clip(fine_, 0, 1) * .20 * head, 0, 1.3); col *= 1 - red[:, None] * np.array([-.01, .165, .165], np.float32); col *= (1 + noise(X, 22., 2) * .045 + noise(X, 130., 2) * .035 * head + noise(X, 420., 2) * .055 - .10 * smooth(.30, .7, noise(X, 760., 1)) * head)[:, None]
    # skin is never one color: sun has tanned what the clothes leave free, blood shows at the joints, veins under thin skin, and men have hair on forearms and shins
    tan_ = np.zeros(len(X), np.float32); hair_ = np.zeros(len(X), np.float32); vein = np.zeros(len(X), np.float32); jo = np.zeros(len(X), np.float32); Q_ = np.zeros_like(X); man = c['body']['sex'] == 'male'; light_ = smooth(.30, .52, float(med))
    for s in 'lr':
        for a_, b_, arm_ in (('upperarm_', 'lowerarm_', 2), ('lowerarm_', 'hand_', 1), ('calf_', 'foot_', 0)):
            A_, B_ = J[ix[a_ + s]], J[ix[b_ + s]]; l_ = np.linalg.norm(B_ - A_); u_ = (B_ - A_) / l_; r_ = X - A_; t_ = r_ @ u_; o_ = r_ - t_[:, None] * u_; near_ = (np.linalg.norm(o_, axis=1) < (.075 if arm_ else .10)) & (t_ > -.03) & (t_ < l_ + (.20 if arm_ == 1 else .02)) & ((X[:, 0] > 0) == (A_[0] > 0)); tt = t_ / l_; f_ = unit(o_)
            if arm_ == 2: tan_ = np.maximum(tan_, near_ * smooth(.42, .80, tt) * .55); continue
            tan_ = np.maximum(tan_, near_ * (.55 + .45 * smooth(.05, .5, tt)) if arm_ else near_ * .45 * smooth(-.02, .15, tt)); side_ = .35 + .65 * smooth(-.5, .6, f_[:, 1] if arm_ else f_[:, 2]); hair_ = np.maximum(hair_, near_ * smooth(.04, .22, tt) * smooth(1.02, .86, tt) * side_ * (1. if arm_ else .95)); vein = np.maximum(vein, near_ * smooth(.25, .6, tt) * (.8 if arm_ else .35)); Q_ = np.where(near_[:, None], o_ + u_ * (t_ * .11)[:, None] + A_ * 3, Q_)
        for a_, r0, k_ in (('lowerarm_', .032, 1.), ('calf_', .042, 1.)): jo = np.maximum(jo, G(J[ix[a_ + s]] + ([0, 0, -.022] if a_[0] == 'l' else [0, .012, .040]), [r0, r0, r0]) * k_)
        for f in ('index', 'middle', 'ring', 'pinky', 'thumb'):
            for i_ in (1, 2, 3): jo = np.maximum(jo, G(J[ix[f'{f}_0{i_}_{s}']], [.0085, .0085, .0085]) * .9)
    limb = np.clip(tan_ + hair_ + (1 - head) * .5, 0, 1); col *= 1 + (limb * light_)[:, None] * np.array([-.015, .040, .005], np.float32); yel = noise(X, 8., 3); blo = noise(X, 27., 2); col *= 1 - tan_[:, None] * np.array([.045, .085, .115], np.float32) * (.5 + .5 * light_); col *= 1 + (yel * (.35 + .65 * limb))[:, None] * np.array([.030, .0, -.085], np.float32) - (np.clip(blo, 0, 1) * limb * (.25 + .65 * light_))[:, None] * np.array([.0, .070, .062], np.float32); col *= 1 - jo[:, None] * np.array([.03, .150, .140], np.float32) * (.45 + .55 * light_); col *= 1 - (jo * smooth(.1, .6, noise(X * np.array([.5, 1.6, 1.], np.float32), 260., 2)))[:, None] * .16; v_ = 1 - np.abs(np.clip(noise(X * np.array([1., 1., 1.], np.float32) + 5.1, 21., 2), -1, 1)); col *= 1 - (smooth(.90, .985, v_) * vein * (.35 + .65 * light_))[:, None] * np.array([.095, .040, .015], np.float32); col *= (1 + limb * (.35 + .65 * light_) * (noise(X, 230., 2) * .050 + noise(X, 480., 1) * .045))[:, None]
    if man: st_ = smooth(.10, .55, noise(Q_.astype(np.float32), 1500., 1)) * hair_ * (.45 + .55 * smooth(-.4, .5, noise(X, 34., 2))); col = col * (1 - (st_ * (.08 + .07 * light_))[:, None]); col *= 1 - (hair_ * .035 * light_)[:, None] * np.array([.7, 1., 1.1], np.float32)
    fo_ = G([0, e[1] + .050, tip[2] - .030], [.055, .022, .05]) * head; col *= 1 - fo_[:, None] * np.array([.0, .015, .075], np.float32); un = sum(np.exp(-(((X - E - [0, -.0145, .004]) / [.014, .0050, .016]) ** 2).sum(1)) for E in S.eye) * (.55 + .45 * smooth(25, 60, c['body']['years'])); col *= 1 - un[:, None] * np.array([.13, .17, .11], np.float32)   # forehead, and the thin skin under the eyes
    lips = np.clip(M('lips') * 1.2, 0, 1) if True else 0; mouthnear = np.exp(-(((X - mo) / [.05, .03, .06]) ** 2).sum(1)) > .2; lips = lips * mouthnear; fem = c['body']['sex'] == 'female'; col = col * (1 - lips[:, None] * np.array([.02, .20, .16] if fem else [.04, .13, .11], np.float32))
    # the roots of a beard
    if c['stubble'] > 0:
        a = np.abs(X[:, 0]); y = X[:, 1] - mo[1]; z = tip[2] - X[:, 2]; edge = np.interp(a, [0, .020, .028, .042, .058, .068, .074], [-.013, -.012, -.002, .004, .016, .042, .062]); wd_ = .0115 if 'beard' in c else .006; m = smooth(edge + wd_ + .0035 * noise(X, 90., 2), edge - wd_, y) * head * smooth(-.075, -.050, y) * smooth(.120, .098, z); mus = smooth(.029, .022, a) * smooth(.004, .008, y) * smooth(.0215, .0165, y) * (z < .06) * (.75 + .25 * smooth(.001, .005, a)); corner = smooth(.010, .004, np.abs(a - .029)) * smooth(.012, .004, np.abs(y + .002)) * (z < .06) * .8; m = np.clip(np.maximum(np.maximum(m, mus * .95), corner * head) * (1 - np.clip(lips * 1.8, 0, 1)), 0, 1); dots = noise(X, 1100., 1); st = c['stubble']
        if 'beard' in c: hr_ = np.clip(.5 + .80 * noise(X * np.array([1., .55, 1.], np.float32), 1050., 1), 0, 1); k = smooth(hr_ * .74, hr_ * .74 + .44, m ** 1.1 * 1.22) * np.clip(.90 + .30 * dots, 0, 1) * .88; col = col * (1 - k[:, None]) + (hexc(c['beard']) * (1 + .4 * dots)[:, None] + .010) * k[:, None]; p.beard = m
        else: k = np.clip(m * st * (.55 + .55 * dots), 0, 1); col = col * (1 - k[:, None] * np.array([.42, .36, .30], np.float32))
    if c.get('freckles'):
        f = noise(X, 330., 1); zone = np.exp(-(((X - tip - [0, .012, 0]) / [.05, .028, .06]) ** 2).sum(1)) + .35 * (np.abs(X[:, 0]) > .2); k = smooth(.42, .72, f) * np.clip(zone, 0, 1) * c['freckles']; col = col * (1 - k[:, None] * np.array([.18, .30, .38], np.float32))
    for E in S.eye:   # the rim of the lids
        r = np.linalg.norm(X - E, axis=1) - S.eyeR; k = smooth(.0024, .0002, r) * (X[:, 2] > E[2]) * (np.abs(X[:, 1] - E[1]) < .013); up = X[:, 1] > E[1]; col = col * (1 - k[:, None] * np.where(up[:, None], np.array([.20, .25, .25]), np.array([.08, .14, .12])).astype(np.float32)); sh = np.exp(-(((X - E - [0, .010, .004]) / [.016, .006, .02]) ** 2).sum(1)); col = col * (1 - sh[:, None] * np.array([.10, .15, .14], np.float32))
    # the part of the lid that is folded away while the eye is open is dark in the photographs: shut, it is plain thin skin
    fo = (head > .5) & (q[:, 2] > -.03) & (q[:, 1] > .026) & (q[:, 1] < .048); bl = smooth(.0018, .0048, np.linalg.norm(over(p.blink, p.fnow_all, *p.at_now), axis=1))[:, None] * .80
    if fo.any(): col = col * (1 - bl) + np.median(col[fo], 0) * np.array([.90, .80, .77], np.float32) * bl
    col = brow(S, X, col, c); inm = np.clip(deep * 1.5, 0, 1)[:, None]; col = col * (1 - inm) + (col * .16 + np.array([.075, .022, .018], np.float32)) * inm
    pocket = p.dense[p.room[p.fnow[:, 0]]] < .3; pocket &= np.linalg.norm(X - np.where(X[:, :1] > 0, S.eye[0], S.eye[1]), axis=1) < .03; col[pocket] = np.array([.30, .24, .22], np.float32)
    nails = M('fingernails') * (head < .1); col = col * (1 - nails[:, None] * .15) + np.array([.95, .72, .66], np.float32) * tone * nails[:, None] * .15
    if c['body']['years'] > 65: s = smooth(.35, .6, noise(X, 95., 2)) * (np.abs(X[:, 0]) > .3) + smooth(.45, .7, noise(X, 120., 2)) * head * .5; col = col * (1 - np.clip(s, 0, 1)[:, None] * np.array([.10, .17, .22], np.float32))
    if hasattr(S, 'below'): k = (smooth(.095, .090, np.abs(X[:, 0])) * smooth(S.below[0] - .03, S.below[0] - .02, X[:, 1]) * smooth(S.below[1] + .03, S.below[1] + .02, X[:, 1]) * (head < .1))[:, None]; col = col * (1 - k) + hexc(S.below[2]) * (.92 + .06 * noise(X, 500., 2))[:, None] * k   # a shirt worn below
    return np.clip(col, .01, .97)
def rims(S, p):
    """the edges of all clothes that can lie on this part, as points two millimetres apart"""
    o = []
    for q in S.P:
        if q is p or q.cls not in (1, 2, 3) or q.name in ('glasses', 'prop') or (p.cls in (1, 2, 3) and q.cls == 3): continue
        F = q.pid[q.f]; E = np.sort(np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]), 1); u, c = np.unique(E, axis=0, return_counts=True); u = u[c == 1]
        if not len(u): continue
        X = np.zeros((q.pid.max() + 1, 3)); X[q.pid] = q.x; a, b = X[u[:, 0]], X[u[:, 1]]; n = np.maximum(np.ceil(np.linalg.norm(b - a, axis=1) / .002).astype(int), 1); i = np.repeat(np.arange(len(u)), n); t = (np.arange(len(i)) - np.repeat(np.cumsum(n) - n, n)) / n[i]; o.append(a[i] + (b - a)[i] * t[:, None])
    return cKDTree(np.concatenate(o)) if o else None
@njit(cache=True, fastmath=True, parallel=True)
def _lic(ok, dx, dy, Z, L):
    """noise drawn out along the way the strands run: every pixel walks L steps to both sides along the flow and takes the mean of what it meets"""
    h, w, c = Z.shape; o = np.zeros((h, w, c), np.float32)
    for y in prange(h):
        s0 = np.zeros(c)
        for x in range(w):
            if not ok[y, x]: continue
            for k in range(c): s0[k] = 0.
            tot = 0.
            for sg in (-1., 1.):
                px = x + .5; py = y + .5; ax = dx[y, x] * sg; ay = dy[y, x] * sg
                for q in range(L):
                    if sg > 0 or q > 0:
                        g = .5 + .5 * np.cos(np.pi * q / L); fx = px - .5; fy = py - .5; i = int(np.floor(fx)); j = int(np.floor(fy)); fx -= i; fy -= j; i0 = min(max(i, 0), w - 1); i1 = min(max(i + 1, 0), w - 1); j0 = min(max(j, 0), h - 1); j1 = min(max(j + 1, 0), h - 1); tot += g
                        for k in range(c): s0[k] += g * ((Z[j0, i0, k] * (1 - fx) + Z[j0, i1, k] * fx) * (1 - fy) + (Z[j1, i0, k] * (1 - fx) + Z[j1, i1, k] * fx) * fy)
                    px += ax; py += ay; ix = int(px); iy = int(py)
                    if px < 0 or py < 0 or ix >= w or iy >= h or not ok[iy, ix]: break
                    nx = dx[iy, ix]; ny = dy[iy, ix]
                    if nx * ax + ny * ay < 0: nx = -nx; ny = -ny
                    ax = nx; ay = ny
            for k in range(c): o[y, x, k] = s0[k] / max(tot, 1e-3)
    return o
def drawn(p, Dv, i, t, b, long=.03, seed=0):
    """strands painted on a hair shape, each along the flow Dv (a direction in space for every point): fine ones, small locks, broad ones, each with mean 0 and spread 1. i: the pixels, t, b: which triangle and where on it. long: how long a strand keeps its shade, in meters"""
    F = p.f; e1, e2 = p.x[F[:, 1]] - p.x[F[:, 0]], p.x[F[:, 2]] - p.x[F[:, 0]]; d1, d2 = p.at[F[:, 1]] - p.at[F[:, 0]], p.at[F[:, 2]] - p.at[F[:, 0]]; D = unit(over(Dv, F, t, b)); a, m, c = (e1 * e1).sum(1), (e1 * e2).sum(1), (e2 * e2).sum(1); de = np.maximum(a * c - m * m, 1e-18); q1, q2 = (e1[t] * D).sum(1), (e2[t] * D).sum(1); al, be = (c[t] * q1 - m[t] * q2) / de[t], (a[t] * q2 - m[t] * q1) / de[t]; v = al[:, None] * d1[t] + be[:, None] * d2[t]; v /= np.maximum(np.linalg.norm(v, axis=1, keepdims=True), 1e-9)
    A3 = np.linalg.norm(np.cross(e1, e2), axis=1).sum(); A2 = np.abs(d1[:, 0] * d2[:, 1] - d1[:, 1] * d2[:, 0]).sum(); mpp = np.sqrt(A3 / max(A2, 1e-9)); L = int(np.clip(long / mpp, 8, 120)); R = np.random.default_rng(seed + 5); o = np.zeros((len(i), 3), np.float32); y, x = i // W, i % W; dn = np.full(W * W, -1, np.int32); dn[i] = np.arange(len(i))
    for rx, ry, w, h, _ in p.rects:
        g = dn.reshape(W, W)[ry:ry + h, rx:rx + w]; ok = g >= 0
        if not ok.any(): continue
        z = np.maximum(g, 0); dx, dy = v[z, 0].astype(np.float32), v[z, 1].astype(np.float32); Z = R.normal(size=(h, w, 3)).astype(np.float32); Z = np.stack([cv2.GaussianBlur(Z[..., k], (0, 0), max(q / mpp, .45)) for k, q in enumerate((.00030, .0011, .0040))], 2); S_ = _lic(ok, dx, dy, Z, L); o[g[ok]] = S_[ok]
    return (o - o.mean(0)) / np.maximum(o.std(0), 1e-6)
def own(p):
    """the free edges of a hair shape, as points two millimeters apart"""
    F = p.pid[p.f]; E = np.sort(np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]), 1); u, c = np.unique(E, axis=0, return_counts=True); u = u[c == 1]; X = np.zeros((p.pid.max() + 1, 3)); X[p.pid] = p.x; a, b = X[u[:, 0]], X[u[:, 1]]; n = np.maximum(np.ceil(np.linalg.norm(b - a, axis=1) / .002).astype(int), 1); i = np.repeat(np.arange(len(u)), n); t = (np.arange(len(i)) - np.repeat(np.cumsum(n) - n, n)) / n[i]; return cKDTree(a[i] + (b - a)[i] * t[:, None])
def flat01(s): r = np.empty(len(s), np.float32); r[np.argsort(s)] = np.linspace(0, 1, len(s)); return r
def tint(c, T): d, l = hexc(c['haircol'][0]), hexc(c['haircol'][1]); return np.clip(d + (l - d) * np.clip(T, 0, 1.15)[:, None], .008, .97)
@njit(cache=True, fastmath=True)
def _strand(u, v, al, tt, x0, x1, am, fr, ph, w, br, s0, l, op):
    """one strand laid over the others: from x0 at the root to x1 at the tip, with a wave; it grows thin toward its end"""
    for i in range(len(u)):
        y = v[i]
        if y < s0 - .03 or y > l + .02: continue
        q = min(max((y - s0) / max(l - s0, .05), 0.), 1.); c = x0 + (x1 - x0) * y ** 1.4 + am * np.sin(fr * y + ph) * y; e = w * (1. - .72 * q ** 2.2) * (.45 + .55 * min(q * 7., 1.)); d = abs(u[i] - c) / e
        if d > 1.35: continue
        g = min(max((1.35 - d) / .75, 0.), 1.); g = g * g * (3 - 2 * g); g *= min(max((y - s0 + .02) / .10, 0.), 1.) * min(max((l + .02 - y) / .10, 0.), 1.) * op; tt[i] += (br - tt[i]) * g; al[i] += (1 - al[i]) * g
def lock_paint(p, c, uv):
    """the pieces of the lock picture. Straight hair: two close ones (many strands, dense on the side that lies under, single ones on the free side, each ending where it likes), a loose one, one with a few soft hairs. Curls: round tufts of fine coils. Color, cover, and light and dark for the shine"""
    R = np.random.default_rng(91 + p.spec['seed']); k4 = np.clip(np.floor(uv[:, 0] * 4), 0, 3); a = (uv[:, 0] * 4 - k4 - .048) / .904; calm = c['hair'].get('calm', 0); A = np.zeros(len(uv)); T = np.full(len(uv), .46)
    if p.spec['paint'] == 'curl':
        y = (uv[:, 1] - .004) / .226
        for k in range(4):
            m = np.nonzero(k4 == k)[0]; u, v = a[m], y[m]; q = np.hypot(u - .5, v - .5) * 2; al = .55 * smooth(.66, .20, q + .22 * n2(u, v, 7., 3, k * 3.)); tt = np.full(len(m), .30)
            for _ in range(330):
                z = R.random() * 6.28; g_ = R.beta(1.5, 1.15) * .86; cx, cy = .5 + .5 * g_ * np.cos(z), .5 + .5 * g_ * np.sin(z); r = R.uniform(.030, .085); sw = R.uniform(.010, .017); br = np.clip(R.normal(.46, .20), .05, 1.); gap = R.random() * 6.28; d = np.abs(np.hypot((u - cx) * R.uniform(.8, 1.3), v - cy) - r) / sw
                g = smooth(1.5, .4, d) * smooth(-.95, -.5, np.cos(np.arctan2(v - cy, u - cx) - gap)) * (.95 - .45 * smooth(.45, .95, g_)); tt += (br - tt) * g; al += (1 - al) * g
            A[m] = al * smooth(1., .80, q); T[m] = tt
        return tint(c, .46 + (T - .46) * (1 - calm)), A, .5 + (T - .46) * .9
    y = np.clip((uv[:, 1] - .015) / .97, 0, 1)
    for k in range(4):
        m = np.nonzero(k4 == k)[0]; u, v = a[m].astype(np.float64), y[m].astype(np.float64); al, tt = np.zeros(len(m)), np.full(len(m), .40)
        if k == 3:
            for _ in range(9): x0 = R.uniform(.02, .55); _strand(u, v, al, tt, x0, x0 + R.uniform(-.05, .35), R.uniform(-.08, .08), R.uniform(3, 7), R.random() * 6.28, R.uniform(.010, .016), np.clip(R.normal(.55, .15), .1, 1), R.uniform(0, .35), R.uniform(.6, 1.), .75)
        else:
            full = k < 2; n = (92, 84, 38)[k]; C_ = np.sort(R.uniform(.06, .94, 7 if full else 5)); order = R.permutation(n)
            for j in order:   # a strand: it leans to the middle of its tuft, more so toward the tip
                x0 = (j + R.uniform(.1, .9)) / n; near = C_[np.argmin(np.abs(C_ - x0))]; free = smooth(.52, .98, x0); x1 = x0 + (near - x0) * R.uniform(.25, .85) + R.normal(0, .015); l = R.uniform(.55, .965) * (1 - .22 * free) if full else R.uniform(.5, .965); s0 = R.uniform(.02, .24) + .10 * free * R.random()
                if R.random() < free * .62: continue   # fewer on the free side
                _strand(u, v, al, tt, x0, x1, R.normal(0, .014), R.uniform(3, 8), R.random() * 6.28, R.uniform(.008, .017) if full else R.uniform(.008, .015), np.clip(R.normal(.46, .105), .12, .85), s0, l, 1. - .62 * free)
        A[m] = al * smooth(0, .02, u) * smooth(1, .97, u); T[m] = tt
    T = .46 + (T - .46) * (1 - calm) + .07 * (y - .45); return tint(c, T), A, np.clip(.5 + (T - .46) * 1.1, 0, 1)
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
        m = (smooth(.10, .30, (C.max(1) - C.min(1)) / np.maximum(C.max(1), .01)) * smooth(.75, .5, C[:, 0]))[:, None]; g = lum(C)[:, None]; gm = float(np.median(g[m[:, 0] > .5])) if (m[:, 0] > .5).any() else .3; t = dict(blue=.29, lightblue=.33, grey=.32, ice=.32, green=.26).get(c['eyes'], .30); return C * (1 - m) + np.clip(t + (g - gm) * .70 + (C - g) * .34, .02, 1) * m
    m = (smooth(.25, .5, (C.max(1) - C.min(1)) / np.maximum(C.max(1), .01)) * smooth(.5, .3, lum(C)) * .85)[:, None]; li = c['eyes'] == 'brownlight'; L_ = lum(C)[:, None]; gm = float(np.median(L_[m[:, 0] > .5])) if (m[:, 0] > .5).any() else .2; L_ = gm + (L_ - gm) * (.6 if li else .85); return C * (1 - m) + L_ / .534 * (np.array([.62, .41, .25]) if li else np.array([1., .47, .24])) * m
def relief(T, k):
    """small bumps out of light and dark"""
    g = cv2.GaussianBlur(lum(T), (0, 0), .8); g = g - cv2.GaussianBlur(g, (0, 0), 9); x = cv2.Sobel(g, cv2.CV_32F, 1, 0, ksize=3) * k; y = cv2.Sobel(g, cv2.CV_32F, 0, 1, ksize=3) * k; n = np.stack([-x, y, np.ones_like(x)], 2); return n / np.linalg.norm(n, axis=2, keepdims=True) * .5 + .5

def even(col, SS, keep=.42, px=5.):
    """arms, legs and hands come from photographs with little room in the picture: their freckles and red spots became blotches. Below the neck the skin keeps its large changes and less than half of the small ones"""
    n = col.shape[0]; on = np.zeros((n, n), bool); k = n / W
    for S in SS:
        for p in S.P:
            if p.cls == 0: f = p.f[(p.w[p.f][:, :, ix['head']] < .4).all(1)]; on |= raster.fill((p.at * k).astype(np.float64), np.zeros(len(p.at)), f.astype(np.int64), n, n, 1.)[0] >= 0
    m = on.astype(np.float32); C = col[..., :3].astype(np.float32); w = cv2.GaussianBlur(m, (0, 0), px); B_ = cv2.GaussianBlur(C * m[..., None], (0, 0), px) / np.maximum(w, 1e-4)[..., None]; o = col.copy(); o[..., :3][on] = np.clip(B_[on] + (C[on] - B_[on]) * keep + .5, 0, 255).astype(np.uint8); return o, float(on.mean())
def still(nor, SS):
    """the relief says where the fine shape looks elsewhere than the coarse one. On narrow things (a strap, a rim, a hem, the sides of the fingers) the two have little in common: there it held patches that look every which way, and a strap became a ribbon of black and white. Such patches, wider than a wrinkle, are laid flat; a wrinkle that is too steep is made less so. Faces and hair stay as they are"""
    n = nor.shape[0]; on = np.zeros((n, n), np.uint8); k = n / W
    for S in SS:
        for p in S.P:
            if p.cls not in (0, 1, 2, 3): continue
            f = p.f if p.cls else p.f[(p.w[p.f][:, :, ix['head']] < .5).all(1)]; on = np.maximum(on, (raster.fill((p.at * k).astype(np.float64), np.zeros(len(p.at)), f.astype(np.int64), n, n, 1.5)[0] >= 0).astype(np.uint8))
    e = nor[..., :2].astype(np.float32) / 255 * 2 - 1.003; m = np.hypot(e[..., 0], e[..., 1]); wide = cv2.morphologyEx((m > .56).astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)); wide = cv2.dilate(wide, np.ones((5, 5), np.uint8)).astype(np.float32); wide = cv2.GaussianBlur(wide, (0, 0), 1.3); less = np.where(m > .50, (.50 + (m - .50) * .45) / np.maximum(m, 1e-6), 1.); less = less * (1 - .90 * np.clip(wide * 1.15, 0, 1)); less = np.where(on > 0, less, 1.); e = e * less[..., None]; o = nor.copy(); ch = less < .999; o[..., :2][ch] = np.clip((e[ch] + 1.003) / 2 * 255 + .5, 0, 255).astype(np.uint8); return o, float(ch.mean())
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
            if p.cls == 0 and getattr(p, 'rootk', None) is not None: ao = ao * (1 - .42 * p.rootk)   # hair roots do not shine as skin does
            if p.cls == 0:   # the skin photographs are too red for daylight: less color, and dark skin a little lighter, so that it keeps its form in the shade
                g_ = lum(C)[:, None]; dk = float(smooth(.16, .05, float(np.median(g_)))); C = (g_ + (C - g_) * (.93 - .16 * dk)) * (.885 + .555 * dk)
            elif p.name == 'prop':
                u_, v_ = uv[:, 0], uv[:, 1]
                if p.spec['paint'] == 'cup': C = np.tile(np.array([.86, .85, .82], np.float32), (len(X), 1)); sl = smooth(.17, .18, v_) * smooth(.50, .49, v_); C = C * (1 - sl[:, None]) + np.array([.50, .34, .20]) * (1 + .10 * np.sin(u_ * 2 * np.pi * 46))[:, None] * sl[:, None]; lid = smooth(.63, .64, v_)[:, None]; C = C * (1 - lid) + np.array([.10, .095, .09]) * lid
                else: gl = (u_ < .5)[:, None]; a_ = np.clip((u_ - .04) / .46, 0, 1); b_ = np.clip((v_ - .04) / .92, 0, 1); lit = (smooth(.03, .05, a_) * smooth(.97, .95, a_) * smooth(.05, .08, b_) * smooth(.95, .92, b_))[:, None]; li = (np.sin(a_ * 60) > .2) * (b_ < .35 + .5 * ((np.floor(a_ * 9.5) * .37) % 1)); C = np.where(gl, np.array([.03, .03, .035]) * (1 - lit) + (np.array([.62, .72, .84]) * (1 - .35 * li)[:, None]) * lit, np.array([.10, .12, .17]))
                hf = None
            elif p.cls in (1, 2, 3): D = smp(dif)[:, :3] if dif else None; C, hf = cloth_paint(S, p, X, uv, ao, D, p.f, t, b, per[p.room[p.f[t, 0]]], seams(p, i) if p.cls in (1, 2) and p.name not in ('cap', 'hood') else None)
            elif p.cls == 4:
                if p.name == 'locks': C, A, _ = lock_paint(p, c, uv)
                elif p.spec.get('paint') == 'shell':
                    crop = p.spec.get('crop'); z_ = noise(X, 420., 2) * 1.2 + noise(X, 900., 2) * 1.3 + noise(X, 120., 2) * .5 if not crop else noise(X * np.array([1., 1., .30], np.float32), 760., 2) * 1.5 + noise(X, 1300., 1) * .5 + noise(X, 60., 2) * .55; z_ = (z_ - z_.mean()) / z_.std(); C = tint(c, .40 + (.20 if not crop else .13) * z_); e = over(p.edge, p.f, t, b)[:, 0]; A = smooth(flat01(z_) * .80, flat01(z_) * .80 + .20, np.clip(e * 1.15, 0, 1) ** 1.2) if not crop else smooth(.10, .95, np.clip(e * 1.25, 0, 1)) * (.90 + .10 * flat01(z_)); shade = np.zeros(W * W, np.float32); shade[i] = z_
                else:
                    D = smp(dif); a0 = D[:, 3] if D.shape[1] == 4 else np.ones(len(X), np.float32); A = smooth(.03, .22, a0)   # the cards bring the gaps
                    if c['hair'].get('afro'): z_ = noise(X, 230., 2) * 1.5 + noise(X, 520., 2) * 1.3; z_ = z_ - z_.mean(); C = tint(c, .30 + .16 * z_); s_ = flat01(z_)
                    else: st = drawn(p, p.flow, i, t, b, c['hair'].get('run', .030), len(c['name'])); z_ = st @ np.array([.86, .46, .30], np.float32); z_ = z_ / z_.std(); C = tint(c, .455 + .128 * z_ * (1 - c['hair'].get('calm', 0))); s_ = flat01(st[:, 0] * .92 + st[:, 1] * .30)
                    shade = np.zeros(W * W, np.float32); shade[i] = z_
                    if c['hair'].get('part'): w = parting(S, p, X, N); sc_ = smooth(.0024, .0006, w + .0016 * n2(X[:, 2], X[:, 0], 260., 2) + .0012 * (s_ - .5)) * .62; skc = np.array([.70, .47, .37]) * np.array(c['tone']); C = C * (1 - .24 * smooth(.012, .002, w))[:, None]; C = C * (1 - sc_[:, None]) + skc * sc_[:, None]
                    if not c['hair'].get('afro'): dq = own(p).query(X, workers=2)[0]; fr_ = c['hair'].get('fray', .016); fr_ = np.where(X[:, 2] > (S.eye[0][2] + S.eye[1][2]) / 2 - .085, max(fr_, .019), fr_); rm = smooth(1., .06, dq / fr_); A = A * smooth(rm * 1.34 - .42, rm * 1.34 + .02, s_ * .96)   # toward its edge the shape goes over into single strands
            elif p.cls == 5: D = pic(mh.SYS / f"eyes/materials/{c['eyes']}_eye.png"); D = cv2.GaussianBlur(D, (0, 0), D.shape[1] * (.0035 if c['eyes'].startswith('brown') else .0055)); C = raster.pick(D[..., :3], uv[:, 0].astype(np.float64), uv[:, 1].astype(np.float64)); sc = smooth(.10, .02, C.max(1) - C.min(1)) * smooth(.45, .6, lum(C)); C = C * (1 - sc[:, None] * .10); C = C * np.where((sc > .5)[:, None], np.array([1., .955, .92]), 1.); C = brown(c, C)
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
                p.tan, p.tw = p.flow if hasattr(p, 'flow') else hairways(S, p, c) if p.name != 'locks' else p.tfix, np.ones(len(p.x))
                if c['hair'].get('afro') or 'shell' in c['hair']: p.tw = -np.ones(len(p.x))   # curls: no single way to run, so no band of shine
                if p.name == 'locks': p.tw = p.tw * .5   # half: a card, which is not drawn when one sees it from its edge
                if p.name == 'locks': sv = lock_paint(p, c, uv)[2]
                else: q_ = shade.reshape(W, W); y_, x_ = i // H2 * 2, i % H2 * 2; sv = np.clip(.5 + .165 * (q_[y_, x_] + q_[y_ + 1, x_] + q_[y_, x_ + 1] + q_[y_ + 1, x_ + 1]) / 4 * 1.25, 0, 1)
            if p.cls == 5: ao = occ_eye(S, p, X, N)
            if am is not None: ao = ao * (.45 + .55 * am)
            if edge is not None: g_ = edge.query(X, distance_upper_bound=.05, workers=2)[0]; ao = ao * (1 - (.26 if p.cls == 0 else .16) * smooth(.024, .002, g_))
            nor[i] = np.stack([np.full(len(i), 128), np.full(len(i), 128), np.clip(ao * 255, 0, 255)], 1).astype(np.uint8); nor[ij, 0] = np.clip(q[:, 0] * 127.5 + 128, 0, 255); nor[ij, 1] = np.clip(q[:, 1] * 127.5 + 128, 0, 255); g2[i] = True
            if p.cls == 4: nor[i, 0] = np.clip(sv * 255, 0, 255); nor[i, 1] = 128
        print(f"painted {c['name']:12s} {time.time() - t0:6.1f} s", flush=True)
    nor = still(nor.reshape(H2, H2, 3), SS)[0]; col = even(col.reshape(W, W, 4), SS)[0]; return SS, spread(col, got.reshape(W, W)), spread(nor, g2.reshape(H2, H2))
def occ_eye(S, p, X, N):
    sk = S.skin; la = [q for q in S.P if q.cls == 6][0]; scene(np.concatenate([sk.x[sk.f], la.x[la.f]])); a = occ(X, N, .03, .0004, 48); return np.clip(.10 + a * 1.05, 0, 1)
def spread(im, ok):
    """colors run on into the empty space, so that no edge shows at a distance"""
    n = im.shape[2]; lv = [(im[..., :3].astype(np.float32) * ok[..., None], ok.astype(np.float32))]
    while lv[-1][0].shape[0] > 4: a, w = lv[-1]; lv.append((cv2.resize(a, None, fx=.5, fy=.5, interpolation=cv2.INTER_AREA), cv2.resize(w, None, fx=.5, fy=.5, interpolation=cv2.INTER_AREA)))
    cur = lv[-1][0] / np.maximum(lv[-1][1], 1e-6)[..., None]
    for a, w in lv[-2::-1]: up = cv2.resize(cur, (a.shape[1], a.shape[0]), interpolation=cv2.INTER_LINEAR); k = np.clip(w * 4, 0, 1)[..., None]; cur = a / np.maximum(w, 1e-6)[..., None] * k + up * (1 - k)
    out = im.copy(); out[..., :3][~ok] = np.clip(cur[~ok], 0, 255); return out
