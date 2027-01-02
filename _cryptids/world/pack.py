"""nice -n 10 python3 _cryptids/world/pack.py [name ...] [-f] [-q medium] [-l] [--check]
Packs the pictures of the street the way the chips of Quest 2 and 3 read them (ASTC: a quarter to a ninth of the memory), with all their smaller copies made here and not by the browser. Out come cryptids/world/NAME.astc and one cryptids/world/pack.json, which 15_pack.js reads.
  no name: all of JOBS below, but only those whose pictures or recipe changed since the last run, or that were packed with less care than now asked for      name: only these
  -f  pack again in any case      -q fast | medium | thorough (that is the default)      -l  pictures to look at, original beside packed: /tmp/pack/look/NAME.jpg
  --check  packs nothing, says what is out of date and ends with 1 if anything is
The packing itself is Arm's astcenc (Apache 2.0). It lives outside this repository (ASTC below, or the variable of that name); if it is not there yet it is fetched from GitHub and built.
What a file holds: the levels one after the other, THE SMALLEST FIRST, so that a Quest 2 reads the front of the file and leaves the biggest level where it is. A level of an array holds its layers one after the other. Every level is squeezed for itself (deflate) if that makes it smaller."""
import ctypes, fcntl, gzip, hashlib, json, os, pathlib, subprocess, sys, time, zlib
import cv2, numpy as np
HERE = pathlib.Path(__file__).resolve().parent; OUT = HERE.parents[1] / 'cryptids' / 'world'; ASTC = pathlib.Path(os.environ.get('ASTC', '/home/claude/work/astc')); TMP = pathlib.Path('/tmp/pack'); WAY = 3; CRISP = .28   # WAY: count up when the code below changes what comes out

# ---------- light and numbers ----------
LUT = np.array([v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4 for v in np.arange(256) / 255.], np.float32)
b8 = lambda x: (np.clip(x, 0, 1) * 255 + .5).astype(np.uint8)
srgb = lambda x: b8(np.where(x < .0031308, x * 12.92, 1.055 * np.maximum(x, 1e-9) ** (1 / 2.4) - .055))
def half(x): return cv2.resize(x, (max(1, x.shape[1] // 2), max(1, x.shape[0] // 2)), interpolation=cv2.INTER_AREA)   # exactly the sizes the graphics chip expects
def chain(w, h): return int(np.log2(max(w, h))) + 1
def pic(f):
    x = cv2.imread(str(OUT / f), cv2.IMREAD_UNCHANGED); assert x is not None, f'{f} cannot be read'
    return x if x.ndim == 2 else np.ascontiguousarray(np.dstack([x[..., 2::-1], x[..., 3:]]))
one = lambda x: x if x.ndim == 2 else x[..., 0]
def cells(x, cx, cy): w, h = x.shape[1] // cx, x.shape[0] // cy; return [x[j * h:(j + 1) * h, i * w:(i + 1) * w] for j in range(cy) for i in range(cx)]
place = lambda s: json.loads((OUT / 'plants.json').read_text())[s]

# ---------- the smaller copies. Each of these gives the levels of one picture (or of one layer), the biggest first, four bytes a pixel ----------
def color(c, a=None, n=99):
    """averaged as light, not as bytes; a: a fourth number, averaged as it is"""
    x = np.dstack([LUT[c[..., :3]], np.full(c.shape[:2], 1, np.float32) if a is None else a.astype(np.float32) / 255]); L = []
    for k in range(min(n, chain(x.shape[1], x.shape[0]))): x = half(x) if k else x; L.append(np.dstack([srgb(x[..., :3]), b8(x[..., 3])]))
    return L
def numbers(c, n=99):
    x = c.astype(np.float32) / 255; L = []
    for k in range(min(n, chain(x.shape[1], x.shape[0]))): x = half(x) if k else x; L.append(b8(x if x.shape[2] == 4 else np.dstack([x, np.ones(x.shape[:2], np.float32)])))
    return L
def cutout(c, a, cx, cy, n, cut=128, bare=None):
    """as in 40_plants.js (copies): color weighed by what is there, and in every cell of the sheet as much leaf in each level as in the biggest, so that far crowns do not get thin. bare: the cells with bare twigs, which do get thin"""
    c = LUT[c[..., :3]]; a = a.astype(np.float32); L = [np.dstack([srgb(c), a.astype(np.uint8)])]; want = None
    for k in range(n):
        h, w = a.shape; cell = ((np.arange(h) + .5) * cy / h).astype(int)[:, None] * cx + ((np.arange(w) + .5) * cx / w).astype(int)[None]
        if want is None: want = np.bincount(cell.ravel(), (a >= cut).ravel(), cx * cy) / np.bincount(cell.ravel(), minlength=cx * cy)
        else:
            order = np.lexsort((-a.ravel(), cell.ravel())); many = np.bincount(cell.ravel(), minlength=cx * cy); first = np.cumsum(many) - many; t = a.ravel()[order][first + np.minimum((want * many).astype(int), many - 1)]
            f = np.clip(cut / np.maximum(t, 1), .7, 3.4); f[[] if bare is None else np.atleast_1d(bare)] = 1; f = f[cell]; L.append(np.dstack([srgb(c), np.minimum(255, a * f + .5).astype(np.uint8)]))
        if k == n - 1: break
        u = a + .5; s = half(u); c = half(c * u[..., None]) / s[..., None]; a = half(a)
    return [L[0]] + [crisp(q, k + 1) for k, q in enumerate(L[1:])]
def crisp(q, k):
    """as at the end of copies() in 40_plants.js: averaged leaves are one smooth green, real ones stay light and dark at any distance"""
    S = q.astype(np.float32); m = S[..., 3] + 1; y = S[..., :3] @ np.array([.3, .6, .1], np.float32); bx = lambda v: cv2.boxFilter(v, -1, (5, 5), normalize=False, borderType=cv2.BORDER_CONSTANT); b = bx(y * m) / bx(m); z = np.clip(1 + CRISP * min(k, 4) * (y - b) / (b + 1), .35, 1.9)
    return np.dstack([np.clip(S[..., :3] * z[..., None], 0, 255).astype(np.uint8), q[..., 3]])
def bumps(c, a=None, n=99, rough=False):
    """x and y of a direction in red and green: the directions are averaged and made whole again. rough: blue holds the roughness, and what the direction loses in length goes there. a: only what is there counts"""
    e = c[..., :2].astype(np.float32) / 255 * 2 - 1; v = np.dstack([e, np.sqrt(np.maximum(1 - (e ** 2).sum(-1), .05))]); v /= np.linalg.norm(v, axis=-1, keepdims=True); r = c[..., 2].astype(np.float32) / 255; w = None if a is None else a.astype(np.float32) / 255 + .004; L = []
    for k in range(min(n, chain(c.shape[1], c.shape[0]))):
        if k: s = 1 if w is None else half(w); m = 1 if w is None else w[..., None]; v = half(v * m) / (1 if w is None else s[..., None]); r = half(r * r) ** .5 if rough else half(r); w = None if w is None else s
        if not k: L.append(np.dstack([c[..., :2], c[..., 2] if rough else np.full(c.shape[:2], 128, np.uint8), np.full(c.shape[:2], 255, np.uint8)])); continue
        l = np.clip(np.linalg.norm(v, axis=-1), 1e-3, .9999); d = v / l[..., None]; q = r
        if rough: K = l * (3 - l * l) / (1 - l * l); q = np.clip(r ** 4 + .5 / K, 0, 1) ** .25
        L.append(np.dstack([b8(d[..., :2] * .5 + .5), b8(q) if rough else np.full(d.shape[:2], 128, np.uint8), np.full(d.shape[:2], 255, np.uint8)]))
    return L
def sheet(size=2048):
    """where the people's triangles lie on their sheet, read from people.bin: all of them, and those of hair, brows and lashes (the only ones that are cut out). Nothing if the file cannot be read"""
    try:
        b = (OUT / 'people.bin').read_bytes(); b = gzip.decompress(b) if b[:2] == b'\x1f\x8b' else b; n = int.from_bytes(b[4:8], 'little'); J = json.loads(b[8:8 + n]); get = lambda t, r: np.frombuffer(b, t, r[1], 8 + n + r[0]); M = np.zeros((2, size, size), np.uint8)
        for q in J['people']:
            u = np.round(get('<u2', q['u']).reshape(-1, 2) / 65535. * size * 16 - 8).astype(np.int32); cut = np.isin(get('u1', q['m']).reshape(-1, 4)[:, 0], (4, 6))
            for t in get('<u2', q['i'][0]).reshape(-1, 3):
                cv2.fillConvexPoly(M[0], u[t], 1, 8, 4)
                if cut[t[0]]: cv2.fillConvexPoly(M[1], u[t], 1, 8, 4)
        return M
    except Exception as e: print('  people.bin could not be read, the sheet is packed as it is:', repr(e)[:160]); return None
grown = lambda m, w, h, r: cv2.dilate((cv2.resize(m.astype(np.float32), (w, h), interpolation=cv2.INTER_AREA) > 0).astype(np.uint8), np.ones((2 * r + 1, 2 * r + 1), np.uint8)) > 0
def bodies(c, M, n=99, cut=92, g=128):
    """the people's sheet. In every spot of g pixels a level holds at least as much hair as the biggest one, so that loose strands do not vanish a few steps away. What is not hair is full (its cut-out is never looked up), and what no triangle comes near is one flat color: both pack better"""
    L = color(c, c[..., 3], n); a = c[..., 3].astype(np.float32); gx, gy = c.shape[1] // g, c.shape[0] // g; want = (a >= cut).reshape(gy, g, gx, g).mean((1, 3)); go = True
    for k, x in enumerate(L):
        h, w = x.shape[:2]; a = half(a) if k else a; s = h // gy; go &= s >= 4
        if k and go: q = np.sort(a.reshape(gy, s, gx, s).transpose(0, 2, 1, 3).reshape(gy, gx, -1), -1)[..., ::-1]; t = np.take_along_axis(q, np.minimum((want * s * s).astype(int), s * s - 1)[..., None], -1)[..., 0]; f = np.where(want > .004, np.clip(cut / np.maximum(t, 1), 1, 3), 1).astype(np.float32); x[..., 3] = np.minimum(255, a * cv2.resize(f, (w, h), interpolation=cv2.INTER_LINEAR) + .5)
        if M is not None: x[~grown(M[1], w, h, 3), 3] = 255; x[~grown(M[0], w, h, 6), :3] = (128, 110, 96)
    return L

# ---------- what gets packed, and how ----------
# of: the pictures it is made from. make: gives the layers, each a list of levels. block: pixels to a block of 16 bytes. weight: what an error in red, green, blue, alpha counts. squeeze: how much may be lost so that the file gets shorter (0 nothing, 10 a little, 40 more).
# low: levels a Quest 2 leaves out (none for the sky: its blur is asked for by level). see: the numbers a shader reads (for the measuring). alpha: color counts only where something is, and that many pixels around it; the rest turns black.
# plantfarc must not have that: its shader mixes two views and also reads the color where one of them is empty. A new picture: one more line in JOBS, and a line in the loader that uses it
def surfaces():
    a, m = pic('a.jpg'), one(pic('m.jpg')); s = a.shape[0] // 4
    for c, q in zip(cells(a, 4, 4), cells(m, 4, 4)): p = max(2, q.shape[0] // 16); q = cv2.resize(np.pad(q, p, 'wrap'), None, fx=s / q.shape[0], fy=s / q.shape[0], interpolation=cv2.INTER_CUBIC); p = p * s // (m.shape[0] // 4); q = q[p:p + s, p:p + s]; q = np.where(q > 251, 255, np.where(q < 4, 0, q)); yield color(c, q)
def leaf(): cx, cy = place('cells'); yield cutout(pic('leafc.jpg'), one(pic('leafa.png')), cx, cy, 6, bare=27)
def leafm(): cx, cy = place('cells'); yield cutout(pic('leafmc.jpg'), one(pic('leafma.png')), cx, cy, 6, bare=27)
def leafn(): n = pic('leafn.jpg'); yield bumps(n, cv2.resize(one(pic('leafa.png')), n.shape[1::-1], interpolation=cv2.INTER_AREA), 5)
def far(): cx, cy = place('sheet'); yield cutout(pic('plantfarc.jpg'), one(pic('plantfara.png')), cx, cy, 5, bare=[e['tile'] + i for e in json.loads((OUT / 'plants.json').read_text())['trees'].get('dead', []) for i in range(e['views'])])
def thick(): t = pic('plantfart.jpg'); yield numbers(np.dstack([t[..., :3], one(pic('plantfard.jpg'))]), 5)
def person(): M = sheet(); L = bodies(pic('people_c.webp'), M); yield L, seen(M, L)
def personn():
    M = sheet(); L = numbers(pic('people_n.jpg'))
    for x in L: x[..., 3] = 255
    if M is not None:
        for x in L: x[~grown(M[0], x.shape[1], x.shape[0], 6)] = (128, 128, 255, 255)
    yield L, seen(M, L)
seen = lambda M, L: None if M is None else [grown(M[0], x.shape[1], x.shape[0], 0) for x in L]
job = lambda of, make, block, light=0, layers=0, low=1, squeeze=0, weight=(1, 1, 1, 1), alpha=0, see='rgba', **k: dict(of=of, make=make, block=block, light=light, layers=layers, low=low, squeeze=squeeze, weight=weight, alpha=alpha, see=see, **k)
JOBS = {
    'a': job(['a.jpg', 'm.jpg'], surfaces, 6, light=1, layers=16, squeeze=10),
    'n': job(['n.jpg'], lambda: (bumps(c, rough=True) for c in cells(pic('n.jpg'), 4, 4)), 4, layers=16, see='xyb'),
    'leafc': job(['leafc.jpg', 'leafa.png'], leaf, 4, light=1, squeeze=20, alpha=2, place='cells'),
    'leafmc': job(['leafmc.jpg', 'leafma.png'], leafm, 4, light=1, squeeze=20, alpha=2, place='cells', low=0),
    'leafn': job(['leafn.jpg', 'leafa.png'], leafn, 5, weight=(1, 1, 0, 1), see='xy'),
    'plantfarc': job(['plantfarc.jpg', 'plantfara.png'], far, 6, light=1, squeeze=10, place='sheet'),
    'plantfart': job(['plantfart.jpg', 'plantfard.jpg'], thick, 6, low=1),
    'plantbark': job(['plantbark.jpg'], lambda: (color(c) for c in cells(pic('plantbark.jpg'), 4, 1)), 6, light=1, layers=4, see='rgb', squeeze=10),
    'plantbarkn': job(['plantbarkn.jpg'], lambda: (bumps(c) for c in cells(pic('plantbarkn.jpg'), 4, 1)), 5, layers=4, weight=(1, 1, 0, 1), see='xy'),
    'skins': job(['../data/skins.jpg'], lambda: (numbers(c) for c in cells(pic('../data/skins.jpg'), 4, 4)[:9]), 5, layers=9, see='rgb'),   # the first nine of the museum's sixteen surfaces, all that a creature wears (63_beast.js): red and green a lean, blue how light
    'people_c': job(['people_c.webp', 'people.bin'], person, 6, light=1, squeeze=10),
    'people_n': job(['people_n.jpg', 'people.bin'], personn, 5, see='xyb'),
}
for s_ in ('afternoon', 'evening', 'dusk'): JOBS[s_] = job([s_ + '.jpg'], lambda s_=s_: iter([color(pic(s_ + '.jpg'))]), 6, light=1, low=1 if s_ != 'dusk' else 0, see='rgb')

# ---------- the packer ----------
def tool():
    so, src = ASTC / 'build' / 'pack_astc.so', HERE / 'pack_astc.cpp'; run = lambda *a, **k: subprocess.run([str(x) for x in a], check=True, **k)
    if not (ASTC / 'Source' / 'astcenc.h').exists(): run('git', 'init', '-q', ASTC); run('git', '-C', ASTC, 'fetch', '-q', '--depth', 1, 'https://github.com/ARM-software/astc-encoder', '506714d329c53eeb0904fa1cfb41910e184f4a99'); run('git', '-C', ASTC, 'checkout', '-q', 'FETCH_HEAD')   # 5.7.1 and a little, December 2026
    isa = 'avx2' if 'avx2' in pathlib.Path('/proc/cpuinfo').read_text() else 'sse4.1'; lib = ASTC / 'build' / 'Source' / f'libastcenc-{isa}-shared.so'
    if not lib.exists(): (ASTC / 'build').mkdir(exist_ok=True); run('cmake', '-DCMAKE_BUILD_TYPE=Release', f"-DASTCENC_ISA_{isa.replace('.', '').upper()}=ON", '-DASTCENC_SHAREDLIB=ON', '..', cwd=ASTC / 'build', stdout=subprocess.DEVNULL); run('cmake', '--build', '.', '-j2', cwd=ASTC / 'build', stdout=subprocess.DEVNULL)
    if not so.exists() or so.stat().st_mtime < src.stat().st_mtime: run('g++', '-O2', '-std=c++17', '-shared', '-fPIC', '-I', ASTC / 'Source', src, lib, f'-Wl,-rpath,{lib.parent}', '-lpthread', '-o', so)
    L = ctypes.CDLL(str(so)); P = ctypes.c_void_p; S = ctypes.c_size_t; L.astc_say.restype = ctypes.c_char_p; L.astc_open.argtypes = [ctypes.c_uint, ctypes.c_uint, ctypes.c_int, ctypes.c_float, ctypes.c_uint, P, ctypes.c_uint, ctypes.c_float, ctypes.c_uint]; L.astc_pack.argtypes = [P, S, S, P, P, S]; L.astc_unpack.argtypes = [P, S, S, S, P]; return L
class Packer:
    def __init__(s, j, q): s.L = tool(); s.b = (j['block'],) * 2; w = (ctypes.c_float * 4)(*j['weight']); s.ok(s.L.astc_open(*s.b, j['light'], q, 4 if j['alpha'] else 0, w, j['alpha'], j['squeeze'], 2)); s.sw = (ctypes.c_int * 4)(0, 1, 2, 3)
    def ok(s, e): assert e == 0, s.L.astc_say(e).decode()
    def size(s, w, h): return -(-w // s.b[0]) * -(-h // s.b[1]) * 16
    def pack(s, x): x = np.ascontiguousarray(x); h, w, c = x.shape; assert c == 4 and x.dtype == np.uint8; o = np.empty(s.size(w, h), np.uint8); s.ok(s.L.astc_pack(x.ctypes.data, w, h, s.sw, o.ctypes.data, len(o))); return o
    def unpack(s, o, w, h): x = np.empty((h, w, 4), np.uint8); o = np.frombuffer(o, np.uint8); s.ok(s.L.astc_unpack(o.ctypes.data, len(o), w, h, x.ctypes.data)); return x

# ---------- measuring: how far the packed picture is from what went in ----------
def off(a, b, see, m=None, all_=False):
    """sum of squares and count for color (or the angle between directions, in degrees), and for the last number. m: only there; all_: the last number everywhere"""
    d = (a.astype(np.float32) - b) ** 2; at = lambda q: q if m is None else q[m]
    if see[0] == 'x': f = lambda q: (lambda e: np.dstack([e, np.sqrt(np.maximum(1 - (e ** 2).sum(-1), .05))]))(q[..., :2].astype(np.float32) / 127.5 - 1); A, B = f(a), f(b); g = at(np.degrees(np.arccos(np.clip((A * B).sum(-1) / np.linalg.norm(A, axis=-1) / np.linalg.norm(B, axis=-1), -1, 1)))); z = at(d[..., 2]); return g.sum(), g.size, z.sum() if 'b' in see else 0, z.size
    c = at(d[..., :3]); z = d[..., 3] if all_ else at(d[..., 3]); return c.sum(), c.size, z.sum() if 'a' in see else 0, z.size
db = lambda s, n: min(99., 10 * np.log10(255 ** 2 / max(s / n, 1e-9)))
def beside(name, x, y, see, n=3, s=120):
    """the three spots that came out worst, and one in the middle: original, packed, the difference eight times as strong"""
    ch = 3 if see[0] != 'x' else 2; d = ((x.astype(np.float32) - y)[..., :ch] ** 2).sum(-1); d *= x[..., 3] > 60; d += (x[..., 3].astype(np.float32) - y[..., 3]) ** 2 if 'a' in see else 0; m = cv2.boxFilter(d, -1, (s, s)); H, W = d.shape; R = []; s = min(s, H, W)
    for k in range(n + 1):
        j, i = np.unravel_index(m.argmax(), m.shape) if k < n else (H // 2, W // 2); j, i = int(np.clip(j - s // 2, 0, H - s)), int(np.clip(i - s // 2, 0, W - s)); m[max(0, j - s):j + 2 * s, max(0, i - s):i + 2 * s] = -1; a, b = x[j:j + s, i:i + s].astype(int), y[j:j + s, i:i + s].astype(int); r = [a[..., :3], b[..., :3], np.clip(128 + (b - a)[..., :3] * 8, 0, 255)]
        if see == 'rgba' and x[..., 3].min() < 255: r += [np.repeat(a[..., 3:], 3, 2), np.repeat(b[..., 3:], 3, 2)]
        R.append(np.hstack([np.pad(q, ((0, 2), (0, 2), (0, 0))) for q in r]))
    f = TMP / 'look' / (name + '.jpg'); f.parent.mkdir(parents=True, exist_ok=True); cv2.imwrite(str(f), cv2.resize(np.vstack(R).astype(np.uint8), None, fx=2, fy=2, interpolation=cv2.INTER_NEAREST)[..., ::-1], [1, 94]); return f

sha = lambda b: hashlib.sha1(b).hexdigest()   # 60_people.js compares the first twelve signs of this ('from' in pack.json) with what people.bin was made for: leave it as it is
def mark(p):
    """how a source is known again. Of people.bin only the places on the sheet count: new moves do not change the pictures"""
    if not p.endswith('.bin'): return sha((OUT / p).read_bytes())[:12]
    M = sheet(); return 'none' if M is None else sha(M.tobytes())[:12]
def recipe(j): return sha(json.dumps([WAY, {k: v for k, v in j.items() if k != 'make'}, place(j['place']) if 'place' in j else 0], sort_keys=True).encode())[:10]
def main():
    a = sys.argv[1:]; opt = lambda *k: any(a.remove(x) or True for x in k if x in a); force, look, check = opt('-f'), opt('-l'), opt('--check'); q = a.pop(a.index('-q') + 1) if '-q' in a else 'thorough'; opt('-q'); Q = dict(fast=20., medium=60., thorough=95.); rank = list(Q); todo = a or list(JOBS); assert all(n in JOBS for n in todo), f'known are {list(JOBS)}'
    TMP.mkdir(exist_ok=True); one_ = open(TMP / 'lock', 'w')
    if not check: os.nice(max(0, 10 - os.nice(0))); fcntl.flock(one_, fcntl.LOCK_EX)   # one at a time
    f = OUT / 'pack.json'; J = json.loads(f.read_text()) if f.exists() else {}; late = 0; rep = TMP / 'report.json'; rows = json.loads(rep.read_text()) if rep.exists() else {}
    for name in [n for n in J if n not in JOBS]: print(name, 'is no longer made: taken out'); J.pop(name); (OUT / (name + '.astc')).unlink(missing_ok=True)
    for name in todo:
        j = JOBS[name]; gone = [p for p in j['of'] if not (OUT / p).exists()]
        if gone: print(f'{name}: {gone} not there, left out'); continue
        now = {p: mark(p) for p in j['of']}; r = recipe(j); old = J.get(name, {}); same = old.get('from') == now and old.get('recipe') == r and (OUT / old.get('file', '-')).exists() and (OUT / old['file']).stat().st_size == old['bytes']
        if check: late += not same; print(f"{name:11s} {'up to date (' + old['quality'] + ')' if same else 'OUT OF DATE'}"); continue
        if same and not force and rank.index(old['quality']) >= rank.index(q): print(f'{name:11s} unchanged'); continue
        t = time.time(); P = Packer(j, Q[q]); data = []; size = []; sums = []; layers = 0; show = None
        for lay in j['make']():
            layers += 1; lay, only = lay if isinstance(lay, tuple) else (lay, None)
            for k, x in enumerate(lay):
                if len(data) <= k: data.append([]); size.append(x.shape[1::-1]); sums.append(np.zeros(4))
                o = P.pack(x); y = P.unpack(o, *size[k]); data[k].append(o.tobytes()); sums[k] += off(x, y, j['see'], only[k] if only else x[..., 3] > 60 if j['alpha'] else None, not only)
                if look and not k and (show is None or layers == 10): show = beside(name, x, y, j['see'])
        assert layers == max(1, j['layers']); body = b''; levels = [None] * len(data)
        for k in range(len(data) - 1, -1, -1): raw = b''.join(data[k]); assert len(raw) == P.size(*size[k]) * layers; z = zlib.compress(raw, 9); z = z if len(z) < len(raw) * .97 else raw; levels[k] = [len(body), len(z)]; body += z
        file = name + '.astc'; new = OUT / ('.new_' + file); new.write_bytes(body); new.rename(OUT / file); w, h = size[0]; now2 = {p: mark(p) for p in j['of']}
        if now2 != now: print(f'  {name}: a picture changed while it was packed, run me again'); now = {}
        J[name] = {'file': file, 'stamp': sha(body)[:10], 'bytes': len(body), 'block': j['block'], 'light': j['light'], 'size': [w, h] + ([layers] if j['layers'] else []), 'low': j['low'], 'levels': levels, 'from': now, 'recipe': r, 'quality': q}
        (OUT / '.new_pack.json').write_text('{\n' + ',\n'.join(f'{json.dumps(n)}: {json.dumps(J[n], separators=(",", ":"))}' for n in JOBS if n in J) + '\n}\n'); (OUT / '.new_pack.json').rename(f)
        plain = sum(x * y for x, y in size) * layers * 4; full = sum(P.size(*s) for s in size) * layers; ang = j['see'][0] == 'x'; marks = [((round(float(s[0] / s[1]), 2) if ang else round(db(s[0], s[1]), 1)), round(db(s[2], s[3]), 1) if s[2] else None) for s in sums]
        src = sum((OUT / p).stat().st_size for p in j['of'] if not p.endswith('.bin')); rows[name] = dict(source=src, file=len(body), memory_before=plain, memory=full, low=sum(P.size(*s) for s in size[j['low']:]) * layers, low_file=levels[j['low'] - 1][0] if j['low'] else len(body), block=j['block'], size=J[name]['size'], what='angle, blue' if ang else 'color, alpha', marks=marks, quality=q, seconds=round(time.time() - t, 1)); rep.write_text(json.dumps(rows, indent=1))
        print(f"{name:11s} {'x'.join(map(str, J[name]['size']))} at {j['block']}x{j['block']}: pictures {src / 1e6:.2f} MB, now {len(body) / 1e6:.2f} MB; in memory {plain / 1e6:.1f} MB, now {full / 1e6:.1f} MB. {'Degrees off, blue dB' if ang else 'Color dB, alpha dB'} a level: {' '.join(str(m[0]) + ('/' + str(m[1]) if m[1] else '') for m in marks[:7])}   {time.time() - t:.0f} s", flush=True)
    if check: sys.exit(1 if late else 0)
    on = [n for n in rows if n in J]; print(f"all together: pictures {sum(rows[n]['source'] for n in on) / 1e6:.1f} MB, packed {sum(J[n]['bytes'] for n in on) / 1e6:.1f} MB; in memory {sum(rows[n]['memory_before'] for n in on) / 1e6:.0f} MB, packed {sum(rows[n]['memory'] for n in on) / 1e6:.1f} MB, on a Quest 2 {sum(rows[n]['low'] for n in on) / 1e6:.1f} MB")
if __name__ == '__main__': main()
