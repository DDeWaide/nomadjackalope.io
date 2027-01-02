"""python3 light.py [quick] : builds the museum, finds a place in one picture for every surface, traces the light, writes cryptids/data/hall.bin, hall.json, light0.jpg, light1.jpg"""
import sys, json, gzip, time, ctypes, pathlib
import numpy as np, cv2, xatlas
from numba import njit
import room
from clay import nor_rows
OUT = pathlib.Path(__file__).resolve().parents[2] / 'cryptids' / 'data'; quick = 'quick' in sys.argv; W = 1024 if quick else 2048; t0 = time.time(); say = lambda *a: print('%6.1f s ' % (time.time() - t0), *a, flush=True)
g = room.build()
# the hall is cut into six wedges and the middle, so that what is behind you is not drawn
def join(ps):
    o = 0; q = {k: [] for k in ('v', 'n', 'uv', 'c', 'm', 'g', 'l', 'f', 'flat', 'light')}
    for p in ps: k = len(p['v']); [q[a].append(p[a]) for a in ('v', 'n', 'uv', 'c', 'm', 'g', 'l')]; q['f'].append(np.concatenate([p['f'], p['f'][:, ::-1] + 0]) + o if False else p['f'] + o); q['flat'].append(np.full(k, p['flat'])); q['light'].append(np.full(k, p['light'])); o += k
    return {a: np.concatenate(b) for a, b in q.items()}
def wedge(p):
    if p['k'] < 24: return p['k']
    c = p['v'].mean(0); r = np.hypot(c[0], c[2]); return 30 if r < 1.35 else 24 + int(((np.arctan2(c[0], -c[2]) + 2 * np.pi) % (2 * np.pi)) / (np.pi / 3)) % 6
lib = ctypes.CDLL('/tmp/light.so'); fp = lambda a: a.ctypes.data_as(ctypes.POINTER(ctypes.c_float)); ip = lambda a: a.ctypes.data_as(ctypes.POINTER(ctypes.c_int32)); bp = lambda a: a.ctypes.data_as(ctypes.POINTER(ctypes.c_uint8)); cf = ctypes.c_float; La = np.array([[*l['p'], *l['c'], l['r'], l['g'], *l['d'], *l['cone']] for l in g.L], np.float32)
# everything takes part in the light; what no visitor can see is not drawn
A = []; C = []; E = []; Gt = []; two = []
for p in g.P:
    f = p['f']; A.append(p['v'][f]); c = np.clip(p['c'][f].mean(1), 0, .92); c[p['m'][f][:, 0] == 16] = (.16, .15, .17); C.append(c * .92); E.append(p['c'][f].mean(1) * p['l'][f].mean(1)[:, None] * 2.0 * p['light']); Gt.append(np.full(len(f), p['k'])); two.append(np.full(len(f), p['two'] or p['flat']))
A = np.concatenate(A).astype(np.float32).copy(); C = np.concatenate(C).astype(np.float32).copy(); E = np.concatenate(E).astype(np.float32).copy(); Gt = np.concatenate(Gt).astype(np.int32).copy(); two = np.concatenate(two).astype(np.uint8).copy(); LT = np.concatenate([np.full(len(p['f']), p['light']) for p in g.P]); A2, C2, E2, G2 = (a[LT].copy() for a in (A, C, E, Gt)); lib.setup(len(A2), fp(A2), fp(C2), fp(E2), ip(G2), len(La), fp(La))
R = np.random.default_rng(1); n = 420; r = (room.R0 - .1) * R.random(n) ** .5; a = R.random(n) * 6.2832; r[:24] = room.R0 + .1; a[:24] = (np.arange(24) + .5) * np.pi / 12; eye = [np.stack([np.sin(a) * r, .7 + 1.5 * R.random(n), -np.cos(a) * r], 1)]; eg = [np.full(n, -1)]
for k in range(24): c, s = np.cos(room.phi(k)), np.sin(room.phi(k)); m = 60; x = (R.random(m) * 2 - 1) * .95; z = .75 + R.random(m) * 1.1; q = np.stack([x, .5 + 1.8 * R.random(m), z], 1); eye.append(q @ np.array([[c, 0, -s], [0, 1, 0], [s, 0, c]]).T + [s * room.RC, 0, -c * room.RC]); eg.append(np.full(m, k))
eye = np.concatenate(eye).astype(np.float32).copy(); eg = np.concatenate(eg).astype(np.int32).copy(); vis = np.zeros(len(A), np.uint8); lib.seen(len(A), fp(A), ip(Gt), bp(two), len(eye), fp(eye), ip(eg), bp(vis)); vis |= (~LT).astype(np.uint8); say('triangles', len(A), 'seen from somewhere', int(vis.sum())); o = 0
for p in g.P: k = len(p['f']); p['f'] = p['f'][vis[o:o + k] > 0]; o += k
g.P = [p for p in g.P if len(p['f'])]
S = {}; [S.setdefault(wedge(p), []).append(p) for p in g.P]; K = sorted(S); M = {k: join(S[k]) for k in K}; say('places', len(K))
# ---------------------------------------------------------------- a place in the picture for every surface
strip = 40 if W == 2048 else 48; H = W - strip
def comps(m):
    """pieces of grass and leaves: which points hang together"""
    par = np.arange(len(m['v']))
    def find(a):
        while par[a] != a: par[a] = par[par[a]]; a = par[a]
        return a
    for a, b, c in m['f'][m['flat'][m['f'][:, 0]]]: x, y, z = find(a), find(b), find(c); par[y] = x; par[z] = x
    return np.array([find(i) if m['flat'][i] else -1 for i in range(len(par))])
def pack(tpu):
    at = xatlas.Atlas(); used = []
    for k in K:
        m = M[k]; f = m['f'][~m['flat'][m['f'][:, 0]]]; u, inv = np.unique(f, return_inverse=True); inv = inv.reshape(-1, 3); v = m['v'][u].copy(); high = v[inv].mean(1)[:, 1] > 4.45; w = np.zeros(len(u), bool); w[inv[high].ravel()] = True; w[inv[~high].ravel()] = False; v[w] *= .42; at.add_mesh(v.astype(np.float32), inv.astype(np.uint32), m['n'][u].astype(np.float32)); used.append(u)
    co = xatlas.ChartOptions(); co.max_iterations = 1; co.normal_deviation_weight = 2.; co.max_cost = 3.; po = xatlas.PackOptions(); po.resolution = W; po.padding = 2; po.texels_per_unit = tpu; po.bilinear = True; po.create_image = False; po.rotate_charts = True; po.bruteForce = False; at.generate(co, po); return at, used
tpu = (9. if quick else 27.5)
for _ in range(24):
    at, used = pack(tpu); hh = max(float((at[i][2][:, 1] * at.height).max()) for i in range(len(K))) if at.atlas_count == 1 else 9e9; say('texels per metre %.1f' % tpu, 'pictures', at.atlas_count, 'used height %d of %d' % (min(hh, 99999), H))
    if hh <= H: break
    tpu *= .965
say('packed', 'filled %.2f' % (at.utilization if np.isscalar(at.utilization) else np.mean(at.utilization)))
tri = []; Tx = np.full((W, W), -1, np.int32); V_ = []; N_ = []; G_ = []; nt = 0; SEC = {}; flats = []; fy = 0
@njit
def fill(uv, p, n, f, Tx, P, N, c0, w, h):
    """which place in the room every point of the picture shows"""
    c = c0
    for t in range(f.shape[0]):
        a, b, d = f[t]; x0 = min(uv[a, 0], uv[b, 0], uv[d, 0]); x1 = max(uv[a, 0], uv[b, 0], uv[d, 0]); y0 = min(uv[a, 1], uv[b, 1], uv[d, 1]); y1 = max(uv[a, 1], uv[b, 1], uv[d, 1]); D = (uv[b, 0] - uv[a, 0]) * (uv[d, 1] - uv[a, 1]) - (uv[d, 0] - uv[a, 0]) * (uv[b, 1] - uv[a, 1])
        if abs(D) < 1e-9: continue
        for y in range(max(0, int(y0 - 1)), min(h, int(y1 + 2))):
            for x in range(max(0, int(x0 - 1)), min(w, int(x1 + 2))):
                X = x + .5; Y = y + .5; u = ((X - uv[a, 0]) * (uv[d, 1] - uv[a, 1]) - (uv[d, 0] - uv[a, 0]) * (Y - uv[a, 1])) / D; v = ((uv[b, 0] - uv[a, 0]) * (Y - uv[a, 1]) - (X - uv[a, 0]) * (uv[b, 1] - uv[a, 1])) / D; r = 1 - u - v
                inside = u >= 0 and v >= 0 and r >= 0
                if not inside:
                    # a little over the edge still counts, held to the nearest place inside
                    uu = max(0., u); vv = max(0., v); rr = max(0., r); s = uu + vv + rr; uu /= s; vv /= s; rr /= s; qx = uv[a, 0] * rr + uv[b, 0] * uu + uv[d, 0] * vv - X; qy = uv[a, 1] * rr + uv[b, 1] * uu + uv[d, 1] * vv - Y
                    if qx * qx + qy * qy > .75 or Tx[y, x] >= 0: continue
                    u, v, r = uu, vv, rr
                i = Tx[y, x]
                if i < 0:
                    i = c; c += 1; Tx[y, x] = i
                elif N[i, 3] > .5: continue
                for k in range(3): P[i, k] = p[a, k] * r + p[b, k] * u + p[d, k] * v; N[i, k] = n[a, k] * r + n[b, k] * u + n[d, k] * v
                N[i, 3] = 1. if inside else 0.
    return c
PP = np.zeros((W * W, 3)); NN = np.zeros((W * W, 4)); cnt = 0
for i, k in enumerate(K):
    m = M[k]; vm, idx, uv = at[i]; o = used[i][vm]; uv = uv * [at.width, at.height]; c1 = cnt; cnt = fill(uv.astype(np.float64), m['v'][o], m['n'][o], idx.astype(np.int64), Tx, PP, NN, cnt, W, H); G_.append(np.full(cnt - c1, min(k, 24))); q = {a: m[a][o] for a in ('v', 'n', 'uv', 'c', 'm', 'g', 'l', 'light')}; q['lm'] = uv / W; q['f'] = idx.astype(int); fl = m['flat']
    if fl.any():
        cp = comps(m); ids = np.nonzero(fl)[0]; un, inv = np.unique(cp[ids], return_inverse=True); base = len(flats); cen = np.stack([np.bincount(inv, m['v'][ids, a]) for a in range(3)], 1) / np.bincount(inv)[:, None]; [flats.append((c_, min(k, 24))) for c_ in cen]; n = base + inv; lm = np.stack([(n % (W // 2)) * 2 + 1, H + (n // (W // 2)) * 2 + 1], 1) / W; ren = np.full(len(fl), -1); ren[ids] = np.arange(len(ids)) + len(q['v']); e = {a: np.concatenate([q[a], m[a][ids]]) for a in ('v', 'n', 'uv', 'c', 'm', 'g', 'l', 'light')}; e['lm'] = np.concatenate([q['lm'], lm]); e['f'] = np.concatenate([q['f'], ren[m['f'][fl[m['f'][:, 0]]]]]); q = e
    SEC[k] = q
nf = len(flats); assert (nf // (W // 2) + 1) * 2 <= strip, nf
nt = cnt; PP = PP[:cnt]; NN = nor_rows(NN[:cnt, :3]); say('points of light', cnt, 'blades and leaves', nf)
# ---------------------------------------------------------------- probes for what moves: six directions at some heights in every alcove, and out in the hall
DIR = np.array([[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], float); pr = []
for k in range(24):
    a = room.phi(k); c, s = np.cos(a), np.sin(a); R = np.array([[c, 0, -s], [0, 1, 0], [s, 0, c]]); o = np.array([s * room.RC, 0, -c * room.RC])
    for y in (.45, 1.25, 2.3): pr += [(R @ np.array([0, y, .35]) + o, R @ d, k) for d in DIR]
hp = [(r, a) for r in (1.6, 4.2, 6.8, 9.2) for a in np.arange(8) * np.pi / 4]
for r, a in hp: pr += [(np.array([np.sin(a) * r, 1.25, -np.cos(a) * r]), d, 24) for d in DIR]
pos = np.concatenate([PP, np.array([f[0] for f in flats]).reshape(-1, 3), np.array([p[0] for p in pr])]).astype(np.float32); nrm = np.concatenate([NN, np.zeros((nf, 3)), np.array([p[1] for p in pr])]).astype(np.float32)
# ---------------------------------------------------------------- the light
D = np.zeros((len(pos), 6), np.float32); I = np.zeros((len(pos), 6), np.float32); g0 = np.zeros(len(pos), np.int32); lib.bake(len(pos), fp(pos), fp(nrm), ip(g0), fp(D), fp(I), 4 if quick else 7, 8 if quick else 18, 1); say('light traced')
J = I.copy(); lib.smooth(W, W, ip(Tx), fp(pos), fp(nrm), fp(I), fp(J), 3 if quick else 5, cf(.30 if quick else .22)); I2 = J.copy(); lib.smooth(W, W, ip(Tx), fp(pos), fp(nrm), fp(J), fp(I2), 2 if quick else 3, cf(.16)); D2 = D.copy(); lib.smooth(W, W, ip(Tx), fp(pos), fp(nrm), fp(D), fp(D2), 1, cf(.035)); LL = D2 + I2; LL[nt:] = D[nt:] + I[nt:]
p0 = nt + nf; n2 = len(pr) // 2; extra = 0
for side, name, rng_ in ((0, 'light0', 3.2), (1, 'light1', 6.0)):
    im = np.zeros((W, W, 3), np.float32); ok = Tx >= 0; im[ok] = LL[Tx[ok], side * 3:side * 3 + 3]
    for i in range(nf): x, y = (i % (W // 2)) * 2, H + (i // (W // 2)) * 2; im[y:y + 2, x:x + 2] = LL[nt + i, side * 3:side * 3 + 3]; ok[y:y + 2, x:x + 2] = True
    # what lies between the patches takes the light of its neighbours
    m = ok.astype(np.float32); x = im * m[:, :, None]
    for _ in range(6): b = cv2.blur(x, (3, 3)); c = cv2.blur(m, (3, 3)); n = (m == 0) & (c > 0); x[n] = b[n] / c[n][:, None]; m[n] = 1
    e = np.sqrt(np.clip(x / rng_, 0, 1)) * 255; cv2.imwrite(str(OUT / (name + '.jpg')), np.round(e).astype(np.uint8)[:, :, ::-1], [cv2.IMWRITE_JPEG_QUALITY, 92, cv2.IMWRITE_JPEG_SAMPLING_FACTOR, cv2.IMWRITE_JPEG_SAMPLING_FACTOR_444]); cv2.imwrite('/tmp/look/%s.jpg' % name, cv2.resize(e[:, :, ::-1], (1100, 1100), interpolation=cv2.INTER_AREA)); say(name, (OUT / (name + '.jpg')).stat().st_size // 1024, 'KB, over the top: %.4f' % (x[ok].max(1) > rng_).mean())
# ---------------------------------------------------------------- write it all down
r4 = lambda a: [round(float(x), 4) for x in a]; meta = dict(parts=[], lamps=[dict(p=r4(l['p']), c=r4(l['c']), k=int(l['g']), key=bool(l['key']), name=l['name'], d=r4(l['d']), cone=r4(l['cone'])) for l in g.L], probes=[[r4(LL[p0 + i, :3]), r4(LL[p0 + i, 3:])] for i in range(24 * 18)], hall=[r4(LL[p0 + 24 * 18 + i, :3] + LL[p0 + 24 * 18 + i, 3:]) for i in range(len(hp) * 6)], ref=g.ref, R0=room.R0, RC=room.RC, order=room.ORDER, range=[3.2, 6.0]); buf = b''; dt = np.dtype([('p', '<i2', 3), ('pad', '<i2'), ('n', 'i1', 3), ('m', 'u1'), ('c', 'u1', 3), ('g', 'u1'), ('u', '<i2', 2), ('l', '<u2', 2), ('e', 'u1', 4)])
for k in K:
    m = SEC[k]; mu = m['m'][m['f'][:, 0]] == 16; sc = float(np.abs(m['v']).max()) * 1.0002
    for part, sel in (('wall', ~mu), ('mural', mu)):
        f = m['f'][sel]
        if not len(f): continue
        u, inv = np.unique(f, return_inverse=True); n = len(u); assert n < 65536, (k, n); q = np.zeros(n, dt); q['p'] = np.round(m['v'][u] / sc * 32767); q['n'] = np.round(m['n'][u] * 127); q['m'] = m['m'][u]; q['c'] = np.round(np.clip(m['c'][u], 0, 1) ** (1 / 2.2) * 255); q['g'] = np.round(np.clip(m['g'][u], 0, 1) * 255); q['u'] = np.round(np.clip(m['uv'][u] * (32767 if part == 'mural' else 1024), -32767, 32767)); q['l'] = np.round(np.clip(m['lm'][u], 0, 1) * 65535); q['e'][:, 0] = np.round(np.clip(m['l'][u], 0, 1) * 255); vb = q.tobytes(); ib = inv.astype('<u2').tobytes(); ib += b'\0' * (-len(ib) % 4); lo, hi = m['v'][u].min(0), m['v'][u].max(0); meta['parts'].append(dict(k=int(k), kind=part, s=round(sc, 6), v=n, i=int(len(inv.ravel())), at=len(buf), lo=r4(lo), hi=r4(hi))); buf += vb + ib
(OUT / 'hall.bin').write_bytes(gzip.compress(buf, 9, mtime=0)); (OUT / 'hall.json').write_text(json.dumps(meta, separators=(',', ':'))); say('hall.bin', (OUT / 'hall.bin').stat().st_size // 1024, 'KB, hall.json', (OUT / 'hall.json').stat().st_size // 1024, 'KB, points', sum(p['v'] for p in meta['parts']))
