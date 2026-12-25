"""Takes from the village's own model what the headset's version had to leave out: every cobble, every icicle. Writes vr/kn/night.bin (gzip)"""
import json, numpy as np, gzip, struct, sys
O = '/home/claude/work-kn/krampus/v2/out/'; j = json.load(open(O + 'village.json')); b = open(O + 'village.bin', 'rb').read()
o, n = j['inst']['cobble']; a = np.frombuffer(b, np.float32, n, o).reshape(-1, 17)
C = a[:, 0:3]; Y = a[:, 4:7]; Z = a[:, 8:11]; sx = np.linalg.norm(C, axis=1); sz = np.linalg.norm(Z, axis=1); ang = np.arctan2(-C[:, 2], C[:, 0]); up = Y / np.linalg.norm(Y, axis=1)[:, None]
cob = np.c_[a[:, 12] * 1000, a[:, 13] * 10000, a[:, 14] * 1000, ang * 10000, sx * 1e5, sz * 1e5, up[:, 0] * 20000, a[:, 16] * 30000].round().astype(np.int16)
# icicles: separate pieces of the mesh 'ice'
q = j['meshes']['ice']; P = np.frombuffer(b, np.float32, q['p'][1], q['p'][0]).reshape(-1, 3); I = np.frombuffer(b, np.uint32, q['i'][1], q['i'][0]).reshape(-1, 3)
par = np.arange(len(P))
def find(x):
    r = x
    while par[r] != r: r = par[r]
    while par[x] != r: par[x], x = r, par[x]
    return r
key = {}; 
for i, p in enumerate(np.round(P * 5000).astype(np.int64).tolist()):
    k = tuple(p)
    if k in key: par[find(i)] = find(key[k])
    else: key[k] = i
for t in I.tolist():
    r = find(t[0])
    for v in t[1:]: par[find(v)] = r
R = np.array([find(i) for i in range(len(P))]); u, inv = np.unique(R, return_inverse=True); ice = []
order = np.argsort(inv); st = np.searchsorted(inv[order], np.arange(len(u) + 1))
for k in range(len(u)):
    p = P[order[st[k]:st[k + 1]]]; lo, hi = p.min(0), p.max(0); h = hi[1] - lo[1]; w = max(hi[0] - lo[0], hi[2] - lo[2]); top = p[p[:, 1] > hi[1] - h * .1].mean(0) if h > 0 else p.mean(0)
    ice.append([top[0], hi[1], top[2], h, w / 2, len(p)])
ice = np.array(ice); print('pieces of ice', len(ice), 'len', ice[:, 3].min().round(3), ice[:, 3].max().round(3), 'r', ice[:, 4].min().round(3), ice[:, 4].max().round(3)); print(ice[::max(1, len(ice) // 12)].round(2))
good = ice[(ice[:, 3] > .04) & (ice[:, 4] < .2) & (ice[:, 3] < 2)]; print('icicles', len(good))
I2 = np.c_[good[:, 0] * 1000, good[:, 1] * 1000, good[:, 2] * 1000, good[:, 3] * 10000, good[:, 4] * 1e5].round().astype(np.int16)
raw = struct.pack('<2I', len(cob), len(I2)) + cob.tobytes() + I2.tobytes(); out = sys.argv[1]; open(out, 'wb').write(gzip.compress(raw, 9)); print('bytes', len(raw), '->', len(gzip.compress(raw, 9)))
