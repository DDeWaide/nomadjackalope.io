"""The parlour for Fliegenpilz alone:   python3 _vr/solo/room.py   ->   fliegenpilz/vr/room/   (needs Pillow and numpy)
Everything is the baked room of the Showman's Chest (vr/room/), but for two things on the left wall that belong to the other game: the horned mask and the bundle of birch switches.
Their triangles and points are taken out of room.bin, their paint out of props_a.webp, and what the mask left on the wall out of its colours and its two light pictures (shell_a, shell_l, shell_l0). All other pictures are copied as they are. Run it after a new bake; build.py says so when it is needed."""
import json, hashlib, pathlib, shutil
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
ROOT = pathlib.Path(__file__).resolve().parents[2]; A = ROOT / 'vr' / 'room'; B = ROOT / 'fliegenpilz' / 'vr' / 'room'; B.mkdir(parents=True, exist_ok=True)
# room metres: x, y, z from .. to. A piece goes when all of it lies in one of these boxes (shell.py, left())
OUT = {'the mask': ((-9, 1.42, -.60), (-2.30, 2.45, .13)), 'the switches': ((-9, .95, .10), (-2.30, 2.00, .52))}
J = json.loads((A / 'room.json').read_text()); raw = bytearray((A / 'room.bin').read_bytes()); d = J['mesh']['props']
def part(k, t): return np.frombuffer(raw, t, d[k][1], d[k][0])            # looks into raw: what is written there is written to the file
P = part('pos', np.int16).reshape(-1, 4)[:, :3] / 65534 + .5; P = P * np.array(d['s']) + np.array(d['lo']); F = part('idx', np.uint16).reshape(-1, 3).astype(int)
up = np.arange(len(P))                                                    # which points hang together
def root(i):
    while up[i] != i: up[i] = up[up[i]]; i = up[i]
    return i
for a, b, c in F: r = root(a); up[root(b)] = r; up[root(c)] = r
of = np.array([root(i) for i in range(len(P))]); gone = np.zeros(len(P), bool)
for name, (lo, hi) in OUT.items():
    inside = ((P > lo) & (P < hi)).all(1); whole = [r for r in np.unique(of[inside]) if inside[of == r].all()]; mine = np.isin(of, whole); gone |= mine; MASK = mine if name == 'the mask' else MASK; print(f'{name}: {len(whole)} pieces, {int(mine[F].all(1).sum())} triangles'); assert len(whole) > 3, name + ' is no longer where it was'
drop = gone[F].all(1); used = np.zeros(len(P), bool); used[F[~drop].ravel()] = True; assert not (used & gone).any()
# the paint: every triangle that went, filled with plain dark wood, unless something that stays is painted from there too
im = Image.open(A / 'props_a.webp').convert('RGB'); W, H = im.size; UV = part('uv', np.uint16).reshape(-1, 2) / 65535 * (W, H); kill = Image.new('L', (W, H), 0); keep = Image.new('L', (W, H), 0); dk, dp = ImageDraw.Draw(kill), ImageDraw.Draw(keep)
for t, g in zip(F, drop): (dk if g else dp).polygon([tuple(UV[i]) for i in t], fill=255, outline=255)
k = np.array(kill) > 0; k &= ~(np.array(keep) > 0); px = np.array(im); px[k] = (52, 30, 17); print(f'painted over: {int(k.sum())} points of the picture')
rest = F[~drop].astype(np.uint16).ravel(); idx = part('idx', np.uint16); idx[:len(rest)] = rest; idx[len(rest):] = 0
for name, t, n in (('pos', np.int16, 4), ('nrm', np.int8, 4), ('uv', np.uint16, 2), ('det', np.int16, 2), ('mat', np.uint8, 4)): part(name, t).reshape(-1, n)[gone] = 0
d['t'] = len(rest) // 3; d['idx'][1] = len(rest)
# what they left on the wall: their shadow in the two light pictures and the dark wood behind them in its colours. Worked out over the wall in metres, because its boards lie scattered in the
# pictures. The light is carried in from the rim of the patch; the wood is taken from two boards farther on, where nothing hangs
S = J['mesh']['shell']; look = lambda k, t, n: np.frombuffer(raw, t, S[k][1], S[k][0]).reshape(-1, n); SP = (look('pos', np.int16, 4)[:, :3] / 65534 + .5) * np.array(S['s']) + np.array(S['lo']); SF = look('idx', np.uint16, 3).astype(int); SU = look('uv', np.uint16, 2) / 65535
Y0, Y1, Z0, Z1, C, ALONG = 1.30, 2.46, -1.25, .60, .006, -.548; ny, nz = round((Y1 - Y0) / C), round((Z1 - Z0) / C); near = [t for t in SF if SP[t][:, 0].max() < -2.30 and SP[t][:, 1].max() > Y0 and SP[t][:, 1].min() < Y1 and SP[t][:, 2].max() > Z0 and SP[t][:, 2].min() < Z1]
def patch(wide):      # the outline of the mask on the wall, so many metres wider all round
    im = Image.new('L', (nz, ny), 0); dr = ImageDraw.Draw(im)
    for t in F[drop]:
        if MASK[t].all(): dr.polygon([((P[i][2] - Z0) / C, (P[i][1] - Y0) / C) for i in t], fill=255, outline=255)
    return np.array(im.filter(ImageFilter.MaxFilter(2 * round(wide / C) + 1))) > 0
def spots(size):      # every point of a picture that lies on this piece of wall: its place in the picture, and its cell on the wall
    w, h = size; tex = []
    for t in near:
        q = SU[t] * (w, h) - .5; lo, hi = np.floor(q.min(0) - 1).astype(int).clip(0), np.ceil(q.max(0) + 1).astype(int); X, Y = np.meshgrid(np.arange(lo[0], min(hi[0], w - 1) + 1), np.arange(lo[1], min(hi[1], h - 1) + 1)); e1, e2 = q[1] - q[0], q[2] - q[0]; det = e1[0] * e2[1] - e1[1] * e2[0]
        if abs(det) < 1e-9: continue
        dx, dy = X - q[0][0], Y - q[0][1]; u = (dx * e2[1] - dy * e2[0]) / det; v = (dy * e1[0] - dx * e1[1]) / det; m = (u > -.12) & (v > -.12) & (u + v < 1.12); pos = SP[t[0]] + u[m][:, None] * (SP[t[1]] - SP[t[0]]) + v[m][:, None] * (SP[t[2]] - SP[t[0]]); tex.append(np.column_stack([X[m], Y[m], pos[:, 1], pos[:, 2]]))
    T = np.concatenate(tex); iy, iz = np.floor((T[:, 2] - Y0) / C).astype(int), np.floor((T[:, 3] - Z0) / C).astype(int); ok = (iy >= 0) & (iy < ny) & (iz >= 0) & (iz < nz); return T[ok, 0].astype(int), T[ok, 1].astype(int), iy[ok], iz[ok]
def sheet(a, tx, ty, iy, iz, hole):      # the wall as one picture, and where it is not known
    G, N = np.zeros((ny, nz, 3)), np.zeros((ny, nz)); np.add.at(G, (iy, iz), a[ty, tx]); np.add.at(N, (iy, iz), 1); have = (N > 0) & ~hole; G[have] /= N[have][:, None]; G[~have] = G[have].mean(0); return G, have
def flow(G, have, n):
    for _ in range(n): L = G.copy(); L[1:-1, 1:-1] = (G[:-2, 1:-1] + G[2:, 1:-1] + G[1:-1, :-2] + G[1:-1, 2:]) / 4; L[0], L[-1], L[:, 0], L[:, -1] = L[1], L[-2], L[:, 1], L[:, -2]; G = np.where(have[..., None], G, L)
    return G
for n, wide in (('shell_l', .08), ('shell_l0', .08), ('shell_a', .07)):
    f = J['pics'][n]['f']; a = np.array(Image.open(A / f).convert('RGB')).astype(float); tx, ty, iy, iz = spots(a.shape[1::-1]); hole = patch(wide); m = hole[iy, iz]; G, have = sheet(a, tx, ty, iy, iz, hole)
    if n == 'shell_a': G = flow(G, have | hole, 200); new = G[iy[m], iz[m] + round(ALONG / C)]
    else:                       # the dark grooves between the boards and other small shadows are no rim to start from
        sum_ = np.where(have, G.sum(2), 0); top = np.max([np.roll(sum_, k, 1) for k in range(-7, 8)], 0); new = flow(G, have & (sum_ > .86 * top), 4000)[iy[m], iz[m]]
    a[ty[m], tx[m]] = new; Image.fromarray(a.round().clip(0, 255).astype(np.uint8)).save(B / f, quality=94, method=6); print(f'{n}: {int(m.sum())} points of the wall mended')
for f in A.iterdir():
    if f.name not in ('room.bin', 'room.json', 'props_a.webp', 'shell_l.webp', 'shell_l0.webp', 'shell_a.webp'): shutil.copy2(f, B / f.name)
Image.fromarray(px).save(B / 'props_a.webp', quality=92, method=6); (B / 'room.bin').write_bytes(bytes(raw)); J['from'] = J['v']; J['v'] = hashlib.md5(bytes(raw) + b''.join((B / f'{n}.webp').read_bytes() for n in ('props_a', 'shell_a', 'shell_l', 'shell_l0'))).hexdigest()[:8]; (B / 'room.json').write_text(json.dumps(J, separators=(',', ':')))
known = {o['f'] for o in J['pics'].values()} | {'room.bin', 'room.json'}; stray = [f.name for f in B.iterdir() if f.name not in known]; print('stray files:' if stray else 'room', *(stray or [J['v'], 'from', J['from']]))
