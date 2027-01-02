"""python3 _cryptids/bake/corners.py : closes the small three-cornered holes that the bevelled stones, beams and bales of the hall had at their corners (black specks when one stands close).
Works on cryptids/data/hall.bin and hall.json as geo.py and light.py left them; a second run finds nothing more to do. The new piece takes the light and the surface of one of the corners beside it"""
import collections, gzip, json, pathlib
import numpy as np
D = pathlib.Path(__file__).resolve().parents[2] / 'cryptids' / 'data'; raw = lambda f: (lambda b: gzip.decompress(b) if b[:2] == b'\x1f\x8b' else b)((D / f).read_bytes()); M = json.loads(raw('hall.json')); B = raw('hall.bin'); out = bytearray(); added = 0
for p in M['parts']:
    n, c = p['v'], p['i']; V = np.frombuffer(B, np.uint8, n * 28, p['at']).reshape(n, 28).copy(); I = np.frombuffer(B, np.uint16, c, p['at'] + n * 28).reshape(-1, 3); P = V[:, :6].copy().view(np.int16).astype(float) * p['s'] / 32767; N = V[:, 8:11].copy().view(np.int8).astype(float)
    if p['kind'] != 'mural':
        _, w = np.unique(np.round(P / .0006).astype(int), axis=0, return_inverse=True); w = w.reshape(-1); T = w[I]; E = {}; have = {tuple(sorted(t)) for t in T.tolist()}; nxt = collections.defaultdict(list)
        for t, o in zip(T.tolist(), I.tolist()):
            for a, b in ((0, 1), (1, 2), (2, 0)):
                if t[a] != t[b]: E[(t[a], t[b])] = (o[a], o[b])
        open_ = [e for e in E if (e[1], e[0]) not in E]; done = set(); new, tri = [], []
        for a, b in open_: nxt[a].append(b)
        for a, b in open_:
            for d in nxt[b]:
                k = tuple(sorted((a, b, d)))
                if d == a or a not in nxt[d] or k in done or k in have: continue
                done.add(k); own = [E[(a, b)][0], E[(b, d)][0], E[(d, a)][0]]; q = P[own]; side = max(np.linalg.norm(q[0] - q[1]), np.linalg.norm(q[1] - q[2]), np.linalg.norm(q[2] - q[0])); m = N[own].sum(0); l = np.linalg.norm(m)
                if side > .09 or l < 60: continue
                f = np.cross(q[2] - q[0], q[1] - q[0]); order = [0, 2, 1] if f @ m >= 0 else [0, 1, 2]; base = V[own[0]].copy(); i0 = n + len(new)
                x = q[1] - q[0]; x /= np.linalg.norm(x); y = np.cross(m / l, x); u0 = base[16:20].copy().view(np.int16).astype(float)        # the picture of the surface goes on over it, a tile to the meter
                for j in order: r = base.copy(); r[:6] = V[own[j], :6]; r[16:20] = np.clip(np.round(u0 + 1024 * np.array([(q[j] - q[0]) @ x, (q[j] - q[0]) @ y])), -32767, 32767).astype(np.int16).view(np.uint8); r[8:11] = np.round(m / l * 127).astype(np.int8).view(np.uint8); new.append(r)
                tri += [i0, i0 + 1, i0 + 2]
        if new: V = np.vstack([V, np.array(new, np.uint8)]); I = np.concatenate([I.reshape(-1), np.array(tri, np.uint16)]); added += len(tri) // 3
    p['at'] = len(out); p['v'] = len(V); p['i'] = int(I.size); out += V.tobytes() + I.astype(np.uint16).tobytes(); out += b'\0' * (-len(out) % 4)
packed = (D / 'hall.bin').read_bytes()[:2] == b'\x1f\x8b'; (D / 'hall.bin').write_bytes(gzip.compress(bytes(out), 9, mtime=0) if packed else bytes(out)); (D / 'hall.json').write_text(json.dumps(M, separators=(',', ':'))); print('closed', added, 'corners')
