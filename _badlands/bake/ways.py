"""Finds where a trail would go: the way that costs an animal least over the real ground, steep steps dear and very steep ones dearer still. Used by 02_relief.py"""
import numpy as np, numba as nb, heapq

@nb.njit(cache=True)
def _dijkstra(z, cost, c, s, t, soft, hard):
    nz, nx = z.shape; n = nz * nx; best = np.full(n, np.inf, np.float64); came = np.full(n, -1, np.int64); done = np.zeros(n, np.bool_); pq = [(0., s)]; best[s] = 0.
    D = ((-1, 0), (1, 0), (0, -1), (0, 1), (-1, -1), (-1, 1), (1, -1), (1, 1), (-1, -2), (-1, 2), (1, -2), (1, 2), (-2, -1), (-2, 1), (2, -1), (2, 1), (-1, -3), (-1, 3), (1, -3), (1, 3), (-3, -1), (-3, 1), (3, -1), (3, 1), (-2, -3), (-2, 3), (2, -3), (2, 3), (-3, -2), (-3, 2), (3, -2), (3, 2))
    while pq:
        d, k = heapq.heappop(pq)
        if done[k]: continue
        done[k] = True
        if k == t: break
        j, i = k // nx, k % nx
        for dj, di in D:
            a, b = j + dj, i + di
            if a < 0 or b < 0 or a >= nz or b >= nx: continue
            q = a * nx + b
            if done[q] or not np.isfinite(cost[a, b]): continue
            l = np.sqrt(dj * dj + di * di) * c; g = abs(z[a, b] - z[j, i]) / l; w = 1. + (g / soft) ** 2 + (60. * (g - hard) if g > hard else 0.); m = z[j + dj // 2, i + di // 2] if l > c * 1.5 else z[a, b]; h = abs(m - (z[a, b] + z[j, i]) * .5) / l; e = d + l * w * (1. + 6. * h) * .5 * (cost[j, i] + cost[a, b])
            if e < best[q]: best[q] = e; came[q] = k; heapq.heappush(pq, (e, q))
    return came, best

def way(z, cost, c, a, b, soft=.20, hard=.46):
    """from cell a to cell b, both (row, column). Returns the cells on the way and what it cost"""
    nx = z.shape[1]; s, t = a[0] * nx + a[1], b[0] * nx + b[1]; came, best = _dijkstra(z.astype(np.float32), cost.astype(np.float32), float(c), s, t, soft, hard); p = [t]
    assert came[t] >= 0, 'no way'
    while p[-1] != s: p.append(came[p[-1]])
    return np.array([(q // nx, q % nx) for q in p[::-1]]), float(best[t])

def eased(p, step, turns=3):
    """the corners rounded off, and a point every `step`"""
    p = np.asarray(p, float)
    for _ in range(turns): q = p.copy(); q[1:-1] = .25 * p[:-2] + .5 * p[1:-1] + .25 * p[2:]; p = q
    s = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(p, axis=0).T))]); n = max(2, int(round(s[-1] / step)) + 1); u = np.linspace(0, s[-1], n); return np.stack([np.interp(u, s, p[:, k]) for k in (0, 1)], 1)
