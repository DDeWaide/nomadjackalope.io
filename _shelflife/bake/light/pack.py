"""vol.f32, sun.f32, floor.f32, height.bin of the baker -> shelflife/data/light.bin (gzip) + light.json      python3 pack.py /tmp/light
light.bin, one after another: sky (planes of 112 x 12 x 148 bytes: for roof, front, garden: r g b as sqrt(v / range), x y z of the first moment / luminance as int8, then light on a face that looks down / luminance / 2), sun (planes of 56 x 6 x 74: for every sun lum, x, y, z, down),
floor (896 x 1184 x 4: roof, front, garden as sqrt(v / range), open 0..1), height (448 x 592)"""
import sys, json, gzip, pathlib, numpy as np
from scipy import ndimage as nd
d = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else '/tmp/light'); out = pathlib.Path(__file__).resolve().parents[3] / 'shelflife' / 'data'; LUM = np.array([.3, .6, .1])
def region(x, z): r = np.full(np.broadcast(x, z).shape, 4); r[(x < 30) & (z < 21) & (z > -21)] = 0; r[(x < 30) & (z < -21)] = 1; r[(x > 30) & (z > -21) & (z < 3)] = 2; r[(abs(x) < 6) & (z > 21)] = 3; return r
def fill(v, ok, reg, steps=30):
    """probes inside things take what their neighbours in the same room see"""
    v = v * ok[..., None]; w = ok.astype('f4'); done = ok.copy()
    for s in range(steps):
        if done.all(): break
        a = np.zeros_like(v); n = np.zeros_like(w)
        for ax in range(3):
            for sh in (-1, 1):
                m = np.roll(done, sh, ax); rr = np.roll(reg, sh, ax); e = [slice(None)] * 3; e[ax] = 0 if sh == 1 else -1; m[tuple(e)] = False; m = m & ((rr == reg) | (reg == 4)); a += np.roll(v, sh, ax) * m[..., None]; n += m
        new = ~done & (n > 0); v[new] = a[new] / n[new][:, None]; done |= new
    return v
def calm(v, reg, s):
    """a soft blur that does not go through walls"""
    out = np.zeros_like(v)
    for r in np.unique(reg):
        m = (reg == r).astype('f4'); w = nd.gaussian_filter(m, s); out += np.stack([nd.gaussian_filter(v[..., k] * m, s) / np.maximum(w, 1e-4) for k in range(v.shape[-1])], -1) * m[..., None]
    return out
V = np.fromfile(d / 'vol.f32', 'f4').reshape(112, 12, 148, 22); ok = V[..., 18] > 0; X = -29.75 + np.arange(148) * .5; Z = -30.75 + np.arange(112) * .5; reg = np.broadcast_to(region(X[None], Z[:, None])[:, None, :], ok.shape); V = calm(fill(V[..., [*range(18), 19, 20, 21]], ok, reg), reg, .55)
sky = []; R = []
for q in range(3):
    c = np.maximum(V[..., q * 6:q * 6 + 3], 0); l = c @ LUM; r = float(np.percentile(c[ok], 99.95)); R.append(r); k = V[..., q * 6 + 3:q * 6 + 6] / np.maximum(l, 1e-9)[..., None]; n = np.linalg.norm(k, axis=-1, keepdims=True); k = k / np.maximum(n / .97, 1)
    sky += [np.round(np.sqrt(np.clip(c / r, 0, 1)) * 255).astype('u1')[..., i] for i in range(3)] + [np.round(k * 127).astype('i1')[..., i] for i in range(3)] + [np.round(np.clip(V[..., 18 + q] / np.maximum(l, 1e-9) / 2, 0, 1) * 255).astype('u1')]
S = np.fromfile(d / 'sun.f32', 'f4').reshape(56, 6, 74, -1, 5); ns = S.shape[3]; sok = S[..., 0, 0] >= 0; Xs = -29.5 + np.arange(74); Zs = -30.5 + np.arange(56); rs = np.broadcast_to(region(Xs[None], Zs[:, None])[:, None, :], sok.shape); S = fill(S.reshape(56, 6, 74, -1), sok, rs).reshape(56, 6, 74, ns, 5); S = calm(S.reshape(56, 6, 74, -1), rs, .8).reshape(56, 6, 74, ns, 5); sr = float(np.percentile(S[..., 0][sok], 99.9)); sun = []
for i in range(ns):
    l = np.maximum(S[..., i, 0], 0); k = S[..., i, 1:4] / np.maximum(l, 1e-9)[..., None]; n = np.linalg.norm(k, axis=-1, keepdims=True); k = k / np.maximum(n / .97, 1); sun += [np.round(np.sqrt(np.clip(l / sr, 0, 1)) * 255).astype('u1')] + [np.round(k * 127).astype('i1')[..., j] for j in range(3)] + [np.round(np.clip(S[..., i, 4] / np.maximum(l, 1e-9) / 2, 0, 1) * 255).astype('u1')]
F = np.fromfile(d / 'floor.f32', 'f4').reshape(896, 1184, 4); fok = F[..., 0] >= 0; idx = nd.distance_transform_edt(~fok, return_distances=False, return_indices=True); F = F[tuple(idx)]; fr = []; G = np.zeros((896, 1184, 4), 'u1')
for k in range(4):
    a = F[..., k]; m = nd.median_filter(a, 3); s = nd.gaussian_filter(m, 1.); g = nd.gaussian_filter(m, 3.); e = np.abs(g - s) / np.maximum(g, 1e-5); t = np.clip(e * 7 - .15, 0, 1); a = s * t + g * (1 - t); r = 1. if k == 3 else float(np.percentile(a[fok], 99.95)); fr.append(r); G[..., k] = np.round((np.clip(a / r, 0, 1) if k == 3 else np.sqrt(np.clip(a / r, 0, 1))) * 255)
raw = b''.join([a.tobytes() for a in sky + sun] + [G.tobytes(), (d / 'height.bin').read_bytes()]); z = gzip.compress(raw, 9, mtime=0); (out / 'light.bin').write_bytes(z)
el = [10, 28, 48, 68]; na = [3, 3, 2, 1]; suns = [[a * 35, e] for e, n in zip(el, na) for a in range(-n, n + 1)]
(out / 'light.json').write_text(json.dumps({'vol': [148, 12, 112], 'sun': [74, 6, 56], 'floor': [1184, 896], 'height': [592, 448], 'range': R, 'sunRange': sr, 'floorRange': fr, 'suns': suns, 'gzip': 1, 'bytes': len(raw)}, separators=(',', ':'))); print(len(raw), len(z), R, sr, fr)
