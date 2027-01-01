"""The pig of Circe's street: a body out of round forms that flow into each other (a field of distances), a net over it that is fine at the head and coarse on the back, bones, weights, how deep each place lies. Writes pig.bin and a picture.
python3 pig.py OUT.bin [see.jpg]"""
import numpy as np, sys, struct, gzip
from skimage import measure
def smin(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h)
def ell(p, c, r):
    q = (p - np.array(c)) / np.array(r); l = np.linalg.norm(q, axis=-1); g = np.linalg.norm(q / np.array(r), axis=-1); return l * (l - 1) / np.maximum(g, 1e-6)
def cone(p, a, b, ra, rb):
    a = np.array(a); b = np.array(b); ab = b - a; L = np.dot(ab, ab); t = np.clip(((p - a) @ ab) / L, 0, 1); return np.linalg.norm(p - a - t[..., None] * ab, axis=-1) - (ra + (rb - ra) * t)
def body(p):
    q = p.copy(); q[..., 0] = np.abs(q[..., 0]); f = lambda k, *o: None
    # the trunk: a barrel, highest over the loin, the belly hangs a little
    d = ell(q, (0, .455, .22), (.185, .205, .27)); d = smin(d, ell(q, (0, .435, -.04), (.205, .215, .33)), .10); d = smin(d, ell(q, (0, .475, -.33), (.185, .195, .27)), .10)
    d = smin(d, ell(q, (.075, .47, .27), (.115, .175, .16)), .07); d = smin(d, ell(q, (.085, .43, -.41), (.115, .185, .175)), .07)
    # neck and heavy jowls run into the head without a step
    d = smin(d, ell(q, (0, .485, .46), (.150, .165, .19)), .09); d = smin(d, ell(q, (.045, .385, .56), (.088, .088, .13)), .06)
    # the head: broad between the ears, a dished face, a long snout that ends in a round plate
    d = smin(d, ell(q, (0, .52, .615), (.118, .118, .135)), .05); d = smin(d, ell(q, (.055, .455, .665), (.062, .066, .085)), .045); d = smin(d, cone(q, (0, .475, .70), (0, .425, .845), .076, .050), .05); d = smin(d, cone(q, (0, .400, .66), (0, .383, .805), .050, .030), .025)
    # the plate, with its rim
    n = np.array([0, -.10, .995]); c = np.array([0, .424, .872]); v = q - c; h = v @ n; r = np.linalg.norm(v - h[..., None] * n, axis=-1); r2 = r + .006 * (v[..., 1] < 0) * 0; plate = np.maximum(np.abs(h) - .010, r2 - .050) - .006; d = smin(d, plate, .014)
    # brow and socket of the eye
    d = smin(d, ell(q, (.068, .540, .690), (.030, .016, .026)), .025); d = -smin(-d, ell(q, (.090, .521, .705), (.011, .0095, .014)), .012)
    # legs: the upper part is thick and sits in the flank, the foot is small and stands on its toes
    d = smin(d, cone(q, (.118, .360, .285), (.122, .215, .315), .088, .050), .06); d = smin(d, cone(q, (.122, .215, .315), (.122, .085, .300), .046, .031), .025); d = smin(d, cone(q, (.122, .085, .300), (.122, .048, .318), .032, .031), .02)
    d = smin(d, cone(q, (.118, .370, -.400), (.124, .255, -.450), .115, .064), .07); d = smin(d, cone(q, (.124, .245, -.462), (.124, .095, -.452), .050, .031), .03); d = smin(d, cone(q, (.124, .095, -.452), (.124, .050, -.432), .032, .031), .02)
    # hooves: two toes
    for z, s in ((.330, 1), (-.418, 1)):
        for x in (-.0165, .0165):
            t = cone(q, (.122 + x, .046, z - .006), (.122 + x * 1.15, .014, z + .008), .0195, .0215); t = np.maximum(t, -(q[..., 1] - .001)); d = smin(d, t, .010)
    # nostrils and mouth
    d = -smin(-d, -(-ell(q, (0, .4015, .80), (.055, .0045, .075))) * 1., .006)
    return d
def grid(lo, hi, step): # step(z) spacing
    z = [lo]
    while z[-1] < hi: z.append(z[-1] + step(z[-1]))
    return np.array(z)
Zs = grid(-.72, .93, lambda z: .034 if z < .40 else .034 - (z - .40) / .15 * .018 if z < .55 else .0155); Xs = grid(0, .30, lambda x: .0225); Xs = np.concatenate([-Xs[:0:-1], Xs]); Ys = grid(-.03, .74, lambda y: .0145 if y < .06 else .024)
X, Y, Z = np.meshgrid(Xs, Ys, Zs, indexing='ij'); F = body(np.stack([X, Y, Z], -1)); V, T, _, _ = measure.marching_cubes(F, 0.0); 
def at(A, v): i = np.clip(v.astype(int), 0, len(A) - 2); return A[i] + (A[i + 1] - A[i]) * (v - i)
P = np.stack([at(Xs, V[:, 0]), at(Ys, V[:, 1]), at(Zs, V[:, 2])], 1).astype(np.float64); T = T.copy()
def grad(p, e=.0012): return np.stack([body(p + e * np.eye(3)[i]) - body(p - e * np.eye(3)[i]) for i in range(3)], -1) / (2 * e)
print('net', len(P), len(T))
# ---- fewer triangles: edges that are short and lie flat go first (quadric error), the mesh stays closed
import heapq
def reduce(P, T, want, weight):
    n = len(P); Q = np.zeros((n, 4, 4)); a, b, c = P[T[:, 0]], P[T[:, 1]], P[T[:, 2]]; N = np.cross(b - a, c - a); A = np.linalg.norm(N, axis=1); N = N / np.maximum(A, 1e-12)[:, None]; pl = np.concatenate([N, -(N * a).sum(1)[:, None]], 1); K = pl[:, :, None] * pl[:, None, :] * A[:, None, None]
    for j in range(3): np.add.at(Q, T[:, j], K)
    Q *= weight[:, None, None]; tris = [set() for _ in range(n)]; T = [list(t) for t in T]; alive = [True] * len(T); 
    for i, t in enumerate(T):
        for v in t: tris[v].add(i)
    P = P.copy(); ver = [0] * n; dead = [False] * n
    def cost(u, v):
        q = Q[u] + Q[v]; best = None
        for p in (P[u], P[v], (P[u] + P[v]) / 2):
            h = np.append(p, 1); e = h @ q @ h + 1e-7 * np.dot(P[u] - P[v], P[u] - P[v]) * (weight[u] + weight[v])
            if best is None or e < best[0]: best = (e, p)
        return best
    H = []; seen = set()
    for t in T:
        for i in range(3):
            u, v = sorted((t[i], t[(i + 1) % 3]))
            if (u, v) not in seen: seen.add((u, v)); e, p = cost(u, v); heapq.heappush(H, (e, u, v, 0, 0, tuple(p)))
    left = len(T)
    while left > want and H:
        e, u, v, a, b, p = heapq.heappop(H)
        if dead[u] or dead[v] or ver[u] != a or ver[v] != b: continue
        nu = {x for i in tris[u] for x in T[i]} - {u}; nv = {x for i in tris[v] for x in T[i]} - {v}
        if len(nu & nv) != 2 or len(nu | nv) > 14: continue
        p = np.array(p); bad = False
        for w, o in ((u, v), (v, u)):
            for i in tris[w]:
                t = T[i]
                if o in t: continue
                q = [P[x] for x in t]; k = t.index(w); n0 = np.cross(q[1] - q[0], q[2] - q[0]); q[k] = p; n1 = np.cross(q[1] - q[0], q[2] - q[0]); l = np.linalg.norm(n0) * np.linalg.norm(n1)
                if l < 1e-16 or n0 @ n1 < .30 * l: bad = True; break
            if bad: break
        if bad: continue
        P[u] = p; Q[u] = Q[u] + Q[v]; dead[v] = True
        for i in list(tris[v]):
            t = T[i]
            if u in t:
                alive[i] = False; left -= 1
                for x in t: tris[x].discard(i)
            else: t[t.index(v)] = u; tris[u].add(i)
        tris[v].clear(); ver[u] += 1
        for x in {x for i in tris[u] for x in T[i]} - {u}: e, q = cost(*sorted((u, x))); a_, b_ = sorted((u, x)); heapq.heappush(H, (e, a_, b_, ver[a_], ver[b_], tuple(q)))
    keep = [i for i in range(len(T)) if alive[i]]; idx = sorted({x for i in keep for x in T[i]}); m = {x: k for k, x in enumerate(idx)}; return P[idx], np.array([[m[x] for x in T[i]] for i in keep])
def weigh(P): w = np.ones(len(P)); w[P[:, 2] > .60] = 3.5; w[P[:, 2] > .78] = 9; w[P[:, 1] < .07] = 3; return w
def snap(P, k=4):
    for _ in range(k): g = grad(P); P = P - (body(P) / np.maximum((g * g).sum(1), .05))[:, None] * g
    return P
def solid(want):
    p, t = reduce(P, T, want, weigh(P)); p = snap(p, 3); g = grad(p); g /= np.linalg.norm(g, axis=1)[:, None] + 1e-9; return p, t, g

# ---- ears, eyes, tail: thin things of their own
BONES = [('root', -1, (0, .47, -.33)), ('spine', 0, (0, .46, -.02)), ('chest', 1, (0, .46, .22)), ('neck', 2, (0, .49, .42)), ('head', 3, (0, .51, .56)), ('jaw', 4, (0, .43, .63)), ('earL', 4, (.070, .592, .575)), ('earR', 4, (-.070, .592, .575)), ('tail1', 0, (0, .545, -.585)), ('tail2', 8, (0, .56, -.635)),
  ('armL1', 2, (.118, .360, .285)), ('armL2', 10, (.122, .215, .315)), ('handL', 11, (.122, .085, .300)), ('armR1', 2, (-.118, .360, .285)), ('armR2', 13, (-.122, .215, .315)), ('handR', 14, (-.122, .085, .300)), ('legL1', 0, (.118, .370, -.400)), ('legL2', 16, (.124, .250, -.456)), ('footL', 17, (.124, .095, -.452)), ('legR1', 0, (-.118, .370, -.400)), ('legR2', 19, (-.124, .250, -.456)), ('footR', 20, (-.124, .095, -.452))]
def leaf(side, nu, nv):
    """an ear: broad at its base, pointed, it stands up, leans forward and outward, and its tip falls over"""
    P_, T_ = [], []; b = np.array([.070 * side, .585, .570]); out = np.array([.56 * side, .80, .16]); fwd = np.array([.30 * side, -.05, .95]); out = out / np.linalg.norm(out); wide = np.cross(out, fwd); wide /= np.linalg.norm(wide); side_ = np.cross(wide, out)
    for j in range(nv + 1):
        v = j / nv; w = .064 * (1 - v ** 1.7) ** .75 * (1 + .35 * np.sin(np.pi * v)) + .001; bend = np.array([.030 * side, -.050, .085]) * v ** 2.2; c = b + out * (.158 * v) + bend
        for i in range(nu + 1):
            u = i / nu * 2 - 1; cup = .020 * (1 - v * .5) * (u * u - .4); P_.append(c + wide * u * w * (1 if u > 0 else .86) + -side_ * cup)
    for j in range(nv):
        for i in range(nu): a = j * (nu + 1) + i; c = a + nu + 1; T_ += [(a, a + 1, c), (a + 1, c + 1, c)]
    return np.array(P_), np.array(T_)
def normals(p, t): n = np.zeros_like(p); f = np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]]); [np.add.at(n, t[:, k], f) for k in range(3)]; return n / (np.linalg.norm(n, axis=1)[:, None] + 1e-12)
def ball(c, r, nu, nv):
    P_, T_ = [], []
    for j in range(nv + 1):
        for i in range(nu): a, b = i / nu * 2 * np.pi, j / nv * np.pi; P_.append((c[0] + r * np.sin(b) * np.cos(a), c[1] + r * np.cos(b), c[2] + r * np.sin(b) * np.sin(a)))
    for j in range(nv):
        for i in range(nu): a, b = j * nu + i, j * nu + (i + 1) % nu; T_ += [(a, b, a + nu), (b, b + nu, a + nu)]
    return np.array(P_), np.array(T_)
def curl(nu, nv):
    P_, T_ = [], []; pts = []
    for j in range(nv + 1): v = j / nv; a = v * 2 * np.pi * 1.35 - .6; r = .030 * min(1, v * 3) * (1 - .15 * v); pts.append(np.array([r * np.sin(a) * 1.0, .548 + .012 * v + r * (1 - np.cos(a)) * .9, -.590 - .075 * v ** .8]))
    for j, c in enumerate(pts):
        d = pts[min(j + 1, nv)] - pts[max(j - 1, 0)]; d /= np.linalg.norm(d); x = np.cross(d, (0, 0, 1.)); x /= np.linalg.norm(x) + 1e-9; y = np.cross(d, x); r = .0125 * (1 - j / nv) ** .6 + .0022
        for i in range(nu): a = i / nu * 2 * np.pi; P_.append(c + r * (np.cos(a) * x + np.sin(a) * y))
    for j in range(nv):
        for i in range(nu): a, b = j * nu + i, j * nu + (i + 1) % nu; T_ += [(a, a + nu, b), (b, a + nu, b + nu)]
    return np.array(P_), np.array(T_)
def outward(p, t, c): f = np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]]); m = (p[t[:, 0]] + p[t[:, 1]] + p[t[:, 2]]) / 3 - c; return t if (f * m).sum() > 0 else t[:, ::-1]
def step(a, b, x): x = np.clip((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x)
def trunk(p): q = p.copy(); q[..., 0] = np.abs(q[..., 0]); d = ell(q, (0, .455, .22), (.185, .205, .27)); d = smin(d, ell(q, (0, .435, -.04), (.205, .215, .33)), .10); return smin(d, ell(q, (0, .475, -.33), (.185, .195, .27)), .10)
def weights(p, part):
    n = len(p); W = np.zeros((n, len(BONES))); id = {b[0]: i for i, b in enumerate(BONES)}; z = p[:, 2]; y = p[:, 1]
    # along the back: hip, middle, chest, neck, head
    knots = [('root', -.33), ('spine', -.02), ('chest', .24), ('neck', .43), ('head', .585)]
    for k, (nme, c) in enumerate(knots):
        lo = knots[k - 1][1] if k else -9; hi = knots[k + 1][1] if k < 4 else 9; a = step(lo, c, z) if k else 1; b = 1 - step(c, hi, z) if k < 4 else 1; W[:, id[nme]] = np.minimum(a, b)
    jaw = step(.625, .700, z) * step(.412, .392, y) * step(.868, .850, z) * step(.075, .055, np.abs(p[:, 0])); W *= (1 - jaw)[:, None]; W[:, id['jaw']] = jaw
    dt = trunk(p)
    for z0, r0, r1, names, ys in ((.290, .085, .165, ('arm', 'arm', 'hand'), (.215, .085)), (-.425, .130, .225, ('leg', 'leg', 'foot'), (.250, .095))):
        for s, S in ((1, 'L'), (-1, 'R')):
            near = 1 - step(r0, r1, np.abs(z - z0)); w = near * (p[:, 0] * s > 0) * np.maximum(step(-.075, .035, dt), step(.335, .245, y)) * step(.50, .36, y) * step(.0, .05, p[:, 0] * s); W *= (1 - w)[:, None]; a = step(ys[0] + .032, ys[0] - .032, y); b = step(ys[1] + .022, ys[1] - .022, y); W[:, id[names[0] + S + '1']] += w * (1 - a); W[:, id[names[1] + S + '2']] += w * a * (1 - b); W[:, id[names[2] + S]] += w * b
    return W
def shade(p, g): # how much of the sky a place sees, out of the field itself
    a = np.zeros(len(p)); 
    for h, k in ((.02, .30), (.05, .28), (.10, .24), (.18, .18)): a += k * np.clip((h - body(p + g * h)) / h, 0, 1)
    return np.clip(1.02 - 1.15 * a, .25, 1)
def whole(want, fine):
    p, t, g = solid(want); parts = [(p, t, g, np.where(p[:, 1] < .034, 3, 0), None, shade(p, g))]; id = {b[0]: i for i, b in enumerate(BONES)}
    for s, S in ((1, 'L'), (-1, 'R')):
        q, u = leaf(s, 4 if fine else 2, 6 if fine else 3); m = normals(q, u); parts.append((q, u, m, np.full(len(q), 1), 'ear' + S, np.full(len(q), .8)))
        if fine: c = np.array([.0835 * s, .5215, .7005]); q, u = ball(c, .0125, 8, 6); u = outward(q, u, c); parts.append((q, u, (q - c) / .0125, np.full(len(q), 2), 'head', np.full(len(q), .7)))
    q, u = curl(5 if fine else 3, 14 if fine else 5); m = normals(q, u); parts.append((q, u, m, np.full(len(q), 4), 'tail', np.full(len(q), .9)))
    P_, T_, N_, K, A, W = [], [], [], [], [], []; o = 0
    for q, u, m, k, bone, a in parts:
        w = weights(q, k) if bone is None else np.zeros((len(q), len(BONES)))
        if bone == 'tail': v = step(-.60, -.64, q[:, 2]); w[:, id['tail1']] = 1 - v; w[:, id['tail2']] = v
        elif bone and bone.startswith('ear'): r = np.linalg.norm(q - np.array(BONES[id[bone]][2]), axis=1); v = step(.0, .05, r); w[:, id[bone]] = v; w[:, id['head']] = 1 - v
        elif bone: w[:, id[bone]] = 1
        P_.append(q); T_.append(u + o); N_.append(m); K.append(k); A.append(a); W.append(w); o += len(q)
    return [np.concatenate(x) for x in (P_, T_, N_, K, A, W)]
def order(t, n): # neighbors after one another: the chip keeps the last corners it has worked out
    adj = [[] for _ in range(n)]; [adj[v].append(i) for i, q in enumerate(t) for v in q]; done = np.zeros(len(t), bool); out = []; cache = []; at_ = 0
    while len(out) < len(t):
        best = -1; bs = -1
        for v in cache[-16:]:
            for i in adj[v]:
                if not done[i]: s = sum(3 if x in cache[-3:] else 1 if x in cache[-16:] else 0 for x in t[i]); 
                else: continue
                if s > bs: bs = s; best = i
        if best < 0:
            while done[at_]: at_ += 1
            best = at_
        done[best] = True; out.append(best)
        for v in t[best]:
            if v in cache: cache.remove(v)
            cache.append(v)
        cache = cache[-24:]
    return t[out]
def pack(m):
    P_, T_, N_, K, A, W = m; T_ = order(T_, len(P_)); seen = {}; idx = []
    for v in T_.ravel(): idx.append(seen.setdefault(int(v), len(seen)))
    inv = np.array(sorted(seen, key=seen.get)); P_, N_, K, A, W = P_[inv], N_[inv], K[inv], A[inv], W[inv]; T_ = np.array(idx, np.uint16); n = len(P_); B = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, B, 1); w /= w.sum(1)[:, None]; w8 = np.round(w * 255).astype(int); w8[:, 0] += 255 - w8.sum(1); rec = np.zeros(n, dtype=[('p', '<i2', 3), ('a', '<u2'), ('n', 'i1', 3), ('k', 'u1'), ('b', 'u1', 4), ('w', 'u1', 4)]); rec['p'] = np.round(P_ * 32767); rec['a'] = np.round(np.clip(A, 0, 1) * 65535); rec['n'] = np.round(np.clip(N_, -1, 1) * 127); rec['k'] = K; rec['b'] = B; rec['w'] = w8; return rec.tobytes(), T_.tobytes(), n, len(T_)
if __name__ == '__main__':
    F_, C_ = whole(3000, True), whole(1000, False); a, b = pack(F_), pack(C_); head = struct.pack('<8I', 0x50494731, len(BONES), a[2], a[3], b[2], b[3], 0, 0) + b''.join(struct.pack('<i3f', p, *c) for _, p, c in BONES); data = head + a[0] + b[0] + a[1] + b[1]; data += b'\0' * (-len(data) % 4); open(sys.argv[1], 'wb').write(gzip.compress(data, 9, mtime=0)); print('pig:', a[2], 'corners', a[3] // 3, 'triangles, far', b[2], b[3] // 3, 'bytes', len(data), 'packed', len(gzip.compress(data, 9)), [x[0] for x in BONES])
    if len(sys.argv) > 2:
        import pig_look as look; col = np.array([[.88, .66, .60], [.85, .52, .48], [.10, .06, .05], [.30, .24, .20], [.86, .62, .56]]); look.sheet(sys.argv[2], F_[0], F_[1], F_[2], col[F_[3]] * F_[4][:, None]); look.sheet(sys.argv[2].replace('.jpg', '2.jpg'), C_[0], C_[1], C_[2], col[C_[3]] * C_[4][:, None]); h = np.array([[(i * 73 % 100) / 100, (i * 37 % 100) / 100, (i * 151 % 100) / 100] for i in range(len(BONES))]); look.sheet(sys.argv[2].replace('.jpg', '3.jpg'), F_[0], F_[1], F_[2], (F_[5] / F_[5].sum(1)[:, None]) @ h)
