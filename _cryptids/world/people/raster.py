"""Draws triangles into a picture: which triangle and where on it, for every pixel. Used for quick looks and for painting the atlas."""
import numpy as np
from numba import njit

@njit(cache=True, fastmath=True)
def fill(P, Z, F, W, H, grow):
    """P: n x 2 places in pixels, Z: n depths (small = near), F: triangles. grow: pixels by which the edge reaches further out. Returns triangle number (-1: none) and two barycentric numbers"""
    I = np.full((H, W), -1, np.int32); B = np.zeros((H, W, 2), np.float32); D = np.full((H, W), 1e30, np.float32)
    for t in range(len(F)):
        a, b, c = F[t]; x0, y0 = P[a]; x1, y1 = P[b]; x2, y2 = P[c]; A = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0)
        if abs(A) < 1e-9: continue
        l0 = max(np.hypot(x2 - x1, y2 - y1), 1e-6); l1 = max(np.hypot(x2 - x0, y2 - y0), 1e-6); l2 = max(np.hypot(x1 - x0, y1 - y0), 1e-6); e0 = grow * l0 / abs(A); e1 = grow * l1 / abs(A); e2 = grow * l2 / abs(A)
        xa = max(int(np.floor(min(x0, x1, x2) - grow - .5)), 0); xb = min(int(np.ceil(max(x0, x1, x2) + grow)), W - 1); ya = max(int(np.floor(min(y0, y1, y2) - grow - .5)), 0); yb = min(int(np.ceil(max(y0, y1, y2) + grow)), H - 1)
        for y in range(ya, yb + 1):
            for x in range(xa, xb + 1):
                px = x + .5; py = y + .5; w1 = ((px - x0) * (y2 - y0) - (x2 - x0) * (py - y0)) / A; w2 = ((x1 - x0) * (py - y0) - (px - x0) * (y1 - y0)) / A; w0 = 1 - w1 - w2
                if w0 < -e0 or w1 < -e1 or w2 < -e2: continue
                out = max(-w0, -w1, -w2, 0.); z = Z[a] * w0 + Z[b] * w1 + Z[c] * w2 + (1e6 * out if grow > 0 else 0.)
                if z < D[y, x]: D[y, x] = z; I[y, x] = t; B[y, x, 0] = w1; B[y, x, 1] = w2
    return I, B, D

def mix(A, F, I, B):
    """values at the corners (A: n x k) spread over the pixels"""
    t = np.maximum(I, 0); f = F[t]; w1 = B[..., :1]; w2 = B[..., 1:]; return (A[f[..., 0]] * (1 - w1 - w2) + A[f[..., 1]] * w1 + A[f[..., 2]] * w2).astype(np.float32)

@njit(cache=True, fastmath=True)
def pick(T, u, v):
    """a picture (h x w x c) read at u, v in 0..1 (v from the bottom), smoothly"""
    h, w, c = T.shape; n = len(u); o = np.empty((n, c), np.float32)
    for i in range(n):
        x = u[i] * w - .5; y = (1 - v[i]) * h - .5; x0 = int(np.floor(x)); y0 = int(np.floor(y)); fx = x - x0; fy = y - y0; xa = min(max(x0, 0), w - 1); xb = min(max(x0 + 1, 0), w - 1); ya = min(max(y0, 0), h - 1); yb = min(max(y0 + 1, 0), h - 1)
        for k in range(c): o[i, k] = (T[ya, xa, k] * (1 - fx) + T[ya, xb, k] * fx) * (1 - fy) + (T[yb, xa, k] * (1 - fx) + T[yb, xb, k] * fx) * fy
    return o

def normals(V, F):
    n = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); o = np.zeros_like(V)
    for k in range(3): np.add.at(o, F[:, k], n)
    return o / np.maximum(np.linalg.norm(o, axis=1, keepdims=True), 1e-12)

def view(parts, W=400, H=800, turn=0., mid=(0, .9, 0), span=1.95, sun=(.5, .6, .7), tilt=0.):
    """parts: [(V, F, uv, Fuv, picture or color)], meters. A plain look from the front, turned by an angle (degrees)"""
    a = np.radians(turn); c, s = np.cos(a), np.sin(a); R = np.array([[c, 0, -s], [0, 1, 0], [s, 0, c]]); t = np.radians(tilt); R = np.array([[1, 0, 0], [0, np.cos(t), -np.sin(t)], [0, np.sin(t), np.cos(t)]]) @ R; k = H / span; im = np.full((H, W, 3), .42, np.float32); D = np.full((H, W), 1e30, np.float32); L = np.array(sun) / np.linalg.norm(sun)
    for V, F, uv, Fu, T in parts:
        Q = (V - np.array(mid)) @ R.T; P = np.stack([W / 2 + Q[:, 0] * k, H / 2 - Q[:, 1] * k], 1); I, B, d = fill(P, -Q[:, 2], F, W, H, 0.); m = (I >= 0) & (d < D); N = mix(normals(Q, F), F, I, B); N /= np.maximum(np.linalg.norm(N, axis=2, keepdims=True), 1e-6); al = np.ones((H, W), np.float32)
        if isinstance(T, np.ndarray) and T.ndim == 3:
            q = mix(uv, Fu, I, B); col = pick(T, q[..., 0].ravel(), q[..., 1].ravel()).reshape(H, W, -1)
            if col.shape[2] == 4: al = col[..., 3]; m &= al > .35; col = col[..., :3]
        else: col = np.broadcast_to(np.array(T, np.float32), (H, W, 3))
        nl = np.abs(N @ L) if False else np.clip(N @ L, 0, 1); sh = .38 + .25 * N[..., 1] + .75 * nl; im[m] = (col * sh[..., None])[m]; D[m] = d[m]
    return np.clip(im, 0, 1)
