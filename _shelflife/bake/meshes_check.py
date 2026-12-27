"""is what lies in data/ sound?   python3 meshes_check.py"""
import json, numpy as np, os; D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../shelflife/data/'); J = json.load(open(D + 'goods.json')); B = open(D + 'goods.bin', 'rb').read(); C = json.load(open('/tmp/cat.json')); bad = []
VT = np.dtype([('p', '<i2', 3), ('s', '<i2'), ('n', 'i1', 3), ('mat', 'u1'), ('uv', '<u2', 2), ('ao', 'u1'), ('part', 'u1'), ('lay', 'u1'), ('rep', 'u1')]); T = [[], [], []]
for n, S in J['shapes'].items():
    if len(S['lods']) != 3: bad.append((n, 'lods'))
    for k, L in enumerate(S['lods']):
        X = np.frombuffer(B, VT, L['nv'], L['v']); I = np.frombuffer(B, '<u2', L['ni'], L['i']); T[k].append((L['nc'] // 3, n)); p = X['p'][X['part'] != 2] / 32767.
        if I.max() >= L['nv'] or L['ni'] % 3 or L['i'] % 2 or L['nc'] > L['ni']: bad.append((n, k, 'index'))
        if (X['part'][I[:L['nc']]] == 2).any() or (X['part'][I[L['nc']:]] != 2).any(): bad.append((n, k, 'order'))
        if X['mat'].max() > 17 or ((X['lay'] != 255) & (X['lay'] >= len(J['skins']['layers']))).any() or X['rep'].min() < 1: bad.append((n, k, 'mat/layer'))
        l = np.linalg.norm(X['n'] / 127., axis=1); 
        if (np.abs(l - 1) > .05).any(): bad.append((n, k, 'normal', round(float(l.min()), 2)))
        ex = np.r_[p.min(0), p.max(0)]
        if np.abs(ex - [-.5, 0, -.5, .5, 1, .5]).max() > (.02 if k == 0 else .15): bad.append((n, k, 'box', np.round(ex, 2).tolist()))
        A = X['p'][I.reshape(-1, 3)].astype(float) * np.array(S['size']); g = np.cross(A[:, 1] - A[:, 0], A[:, 2] - A[:, 0]); f = (g * X['n'][I.reshape(-1, 3)].astype(float).sum(1)).sum(1); a = np.linalg.norm(g, axis=1)
        if a[f < 0].sum() > .02 * a.sum(): bad.append((n, k, 'turned', round(float(a[f < 0].sum() / a.sum()), 3)))
print(len(J['shapes']), 'shapes', len(J['alt']), 'alts', len(J['panel']), 'panels, missing', [p['id'] for p in C if J['alt'].get(p['id'], p['shape']) not in J['shapes']])
for k in range(3): v = [t for t, _ in T[k]]; print('lod', k, 'closed triangles: median', int(np.median(v)), 'most', sorted(T[k])[-6:])
print(len(bad), 'remarks'); [print(' ', b) for b in bad[:60]]
