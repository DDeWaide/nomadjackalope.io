"""How the page gets its shapes: one file of plain numbers, gzipped, and a JSON that says what lies where.
Places are 16-bit steps of the shape's own box, normals 8-bit, places on the picture 16-bit."""
import gzip, json, pathlib
import numpy as np
class Pack:
    def __init__(s): s.b = bytearray(); s.j = {}
    def put(s, a): a = np.ascontiguousarray(a); s.b += bytes(-len(s.b) % 4); o = len(s.b); s.b += a.tobytes(); return [o, int(a.size), {'float32': 'f4', 'uint16': 'u2', 'int16': 'i2', 'uint8': 'u1', 'int8': 'i1', 'uint32': 'u4'}[a.dtype.name]]
    def mesh(s, name, P, N, UV, I, **more):
        P = np.asarray(P, float); lo, hi = P.min(0), P.max(0); d = np.maximum(hi - lo, 1e-6); q = np.zeros((len(P), 4), np.uint16); q[:, :3] = np.round((P - lo) / d * 65535); n = np.zeros((len(P), 4), np.int8); n[:, :3] = np.round(np.asarray(N) / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9) * 127)
        e = dict(n=len(P), lo=lo.round(6).tolist(), size=d.round(6).tolist(), pos=s.put(q), nor=s.put(n), idx=s.put(np.asarray(I).ravel().astype(np.uint16 if len(P) < 65536 else np.uint32)))
        if UV is not None: e['uv'] = s.put(np.round(np.clip(UV, 0, 1) * 65535).astype(np.uint16))
        for k, a in more.items(): e[k] = s.put(a) if isinstance(a, np.ndarray) else a
        s.j[name] = e; return e
    def save(s, path, **meta): path = pathlib.Path(path); path.with_suffix('.bin').write_bytes(gzip.compress(bytes(s.b), 9, mtime=0)); path.with_suffix('.json').write_text(json.dumps(dict(meshes=s.j, **meta), separators=(',', ':'))); print(path.name, len(s.b) // 1024, 'KB raw', path.with_suffix('.bin').stat().st_size // 1024, 'KB packed', {k: (v['n'], v['idx'][1] // 3) for k, v in s.j.items()})
def weld(P, N, UV):
    """corners that are the same in every way become one"""
    K = np.concatenate([np.round(P * 1e5), np.round(N * 60), np.round(UV * 16384)], 1).astype(np.int64); _, first, inv = np.unique(K, axis=0, return_index=True, return_inverse=True); return P[first], N[first], UV[first], inv.ravel()
