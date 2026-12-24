"""python ship.py [px=2048] : cleans the baked pictures, packs them as webp and writes meshes and index to vr/room/"""
import sys, os, math, json, time, ctypes, glob, hashlib
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); WORK = os.environ.get('ROOM_WORK', '/home/claude/work-room/bake/'); OUT = os.environ.get('ROOM_OUT') or os.path.normpath(os.path.join(HERE, '../../vr/room')) + '/'
from scipy import ndimage as ndi
from PIL import Image

# ---------- Intel's denoiser, taken from Blender's own files ----------
class Oidn:
    def __init__(s):
        import sysconfig; L = s.L = ctypes.CDLL(os.path.join(sysconfig.get_paths()['purelib'], 'bpy', 'lib', 'libOpenImageDenoise.so.2')); V = ctypes.c_void_p; Z = ctypes.c_size_t
        for n, r, a in (('oidnNewDevice', V, [ctypes.c_int]), ('oidnCommitDevice', None, [V]), ('oidnNewFilter', V, [V, ctypes.c_char_p]), ('oidnSetSharedFilterImage', None, [V, ctypes.c_char_p, V, ctypes.c_int] + [Z] * 5), ('oidnSetFilterBool', None, [V, ctypes.c_char_p, ctypes.c_bool]), ('oidnCommitFilter', None, [V]), ('oidnExecuteFilter', None, [V]), ('oidnGetDeviceError', ctypes.c_int, [V, ctypes.POINTER(ctypes.c_char_p)]), ('oidnReleaseFilter', None, [V])): f = getattr(L, n); f.restype = r; f.argtypes = a
        s.d = L.oidnNewDevice(1); L.oidnCommitDevice(s.d)
    def __call__(s, a, nrm=None):
        a = np.ascontiguousarray(a, np.float32); o = np.zeros_like(a); h, w = a.shape[:2]; f = s.L.oidnNewFilter(s.d, b'RT'); keep = [a, o]
        def im(n, x): s.L.oidnSetSharedFilterImage(f, n, x.ctypes.data, 3, w, h, 0, 0, 0); keep.append(x)
        im(b'color', a); im(b'output', o)
        if nrm is not None: im(b'albedo', np.full_like(a, .5)); im(b'normal', np.ascontiguousarray(nrm, np.float32))
        s.L.oidnSetFilterBool(f, b'hdr', True); s.L.oidnCommitFilter(f); s.L.oidnExecuteFilter(f); m = ctypes.c_char_p(); e = s.L.oidnGetDeviceError(s.d, ctypes.byref(m)); s.L.oidnReleaseFilter(f)
        if e: raise RuntimeError(m.value)
        return o
def fill(a, m):
    """give every empty texel the colour of the nearest baked one"""
    if m.all(): return a
    i = ndi.distance_transform_edt(~m, return_distances=False, return_indices=True); return a[i[0], i[1]]
def fit(a, n):
    k = a.shape[0] // n
    if k > 1: return a[:n * k, :n * k].reshape(n, k, n, k, -1).mean((1, 3))
    if a.shape[0] < n: return np.stack([ndi.zoom(a[..., c], n / a.shape[0], order=1, grid_mode=True, mode='nearest') for c in range(a.shape[2])], -1)
    return a
srgb = lambda c: np.where(c <= .0031308, c * 12.92, 1.055 * np.maximum(c, 1e-9) ** (1 / 2.4) - .055)
SIZES = {}
SHINE = {'tile': (0, .64, 3), 'glaze': (0, .72, 3)}      # metal, gloss, kind of fine grain
PEND = []
def save(name, a, q=82, lossless=False):
    f = OUT + '.' + name + '.webp.tmp'; PEND.append((f, OUT + name + '.webp')); im = Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)); im.save(f, 'WEBP', quality=q, method=6, lossless=lossless, exact=True); SIZES[name] = os.path.getsize(f); print('  ', name, a.shape, round(SIZES[name] / 1024), 'KB', flush=True); return name + '.webp'
def raw(n): f = WORK + n + '.npy'; return np.load(f).astype(np.float32) if os.path.exists(f) else None
DN = None
def spots(ps, R):
    """for every texel of a light picture: the place in the room it lies on and the way the surface looks there (0 where there is nothing)"""
    import pack; P = np.zeros((R, R, 3), np.float32); N = np.zeros((R, R, 3), np.float32); ok = np.zeros((R, R), bool)
    for p in ps:
        if not p.bake or min(p.rect[2], p.rect[3]) * R < 8: continue
        q = pack.uv(p) * R - .5
        for t in p.F:
            a, b, c = q[t]; x0, y0 = np.maximum(np.ceil(np.minimum(np.minimum(a, b), c)), 0).astype(int); x1, y1 = np.minimum(np.floor(np.maximum(np.maximum(a, b), c)), R - 1).astype(int); d = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])
            if x1 < x0 or y1 < y0 or abs(d) < 1e-9: continue
            X, Y = np.meshgrid(np.arange(x0, x1 + 1), np.arange(y0, y1 + 1)); u = ((X - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (Y - a[1])) / d; v = ((b[0] - a[0]) * (Y - a[1]) - (X - a[0]) * (b[1] - a[1])) / d; k = (u >= -.01) & (v >= -.01) & (u + v <= 1.01); X, Y, u, v = X[k], Y[k], u[k][:, None], v[k][:, None]
            P[Y, X] = p.P[t[0]] * (1 - u - v) + p.P[t[1]] * u + p.P[t[2]] * v + (p.part * 9., 0, 0); N[Y, X] = p.N[t[0]] * (1 - u - v) + p.N[t[1]] * u + p.N[t[2]] * v; ok[Y, X] = True
    return P, N, ok
def mend(o, c, m, ps, thin=7):
    """Strips a few texels wide are too narrow for the denoiser: it smears unrelated neighbours into them. So a strip takes the pattern of light from the broad surfaces next to it in the room,
    and only its own mean brightness, slowly changing along its length, from its own noisy texels. Short pieces are simply evened out"""
    from scipy.spatial import cKDTree; R = o.shape[0]; P, N, ok = spots(ps, R); ok &= m; F = np.concatenate([P[ok], N[ok] * .22], 1); V = o[ok]; tree = cKDTree(F) if len(F) else None; n = 0
    for p in ps:
        if not p.bake or min(p.rect[2], p.rect[3]) * R >= thin: continue
        r = p.rect; x0, y0, x1, y1 = int(r[0] * R), int(r[1] * R), int(math.ceil((r[0] + r[2]) * R)), int(math.ceil((r[1] + r[3]) * R)); up = r[3] > r[2]; b = c[y0:y1, x0:x1]; k = m[y0:y1, x0:x1].astype(np.float32)[..., None]
        if not k.any(): continue
        if not up: b, k = b.transpose(1, 0, 2), k.transpose(1, 0, 2)
        L = b.shape[0]; w = k.sum(1); a = (b * k).sum(1) / np.maximum(w, 1e-9); a = np.minimum(a, 3 * ndi.median_filter(a, (7, 1), mode='nearest') + 1e-6); g = lambda x, s: ndi.gaussian_filter1d(x, s, axis=0, mode='nearest'); s = min(max(L * .10, .8), 7.); even = lambda x, s: g(x * w, s) / np.maximum(g(w, s), 1e-9); e = even(a, s)
        if L >= 16 and tree is not None and p.w * p.h > 0:
            along_v = up != bool(r[4]); q = p.UV[:, 1] / max(p.h, 1e-9) if along_v else p.UV[:, 0] / max(p.w, 1e-9); q = 1 - q if (r[4] and up) else q; t = np.unique(np.round(q, 4)); A = np.array([p.P[np.abs(q - v) < 1e-3].mean(0) for v in t]); B = np.array([p.N[np.abs(q - v) < 1e-3].mean(0) for v in t]); z = (np.arange(L) + .5) / L; f = np.stack([np.interp(z, t, A[:, i]) for i in range(3)] + [np.interp(z, t, B[:, i]) * .22 for i in range(3)], 1); f[:, 0] += p.part * 9.; d, i = tree.query(f, 24)      # a moving part only looks at itself
           
            if d[:, 0].max() < .30: h = np.exp(-(d / .07) ** 2 / 2) + 1e-4 / (d + .02) ; h /= h.sum(1, keepdims=True); y = g((V[i] * h[..., None]).sum(1), 1.5) + 1e-5; e = y * np.clip(even(a / y, min(L * .3, 16.)), 0, 4)
        z = np.repeat(e[:, None], b.shape[1], 1); z = z if up else z.transpose(1, 0, 2); X0, Y0, X1, Y1 = max(x0 - 1, 0), max(y0 - 1, 0), min(x1 + 1, R), min(y1 + 1, R); z = np.pad(z, ((y0 - Y0, Y1 - y1), (x0 - X0, X1 - x1), (0, 0)), 'edge'); u = np.zeros((R, R), bool); own = ~m[Y0:Y1, X0:X1]; own[y0 - Y0:y1 - Y0, x0 - X0:x1 - X0] = True; o[Y0:Y1, X0:X1][own] = z[own]; n += 1
    print('  ', n, 'narrow strips evened out', flush=True); return o
def light(w, what, n, normal=None, chans=(0, 1, 2), ps=None, thin=7):
    """one light picture, denoised lamp by lamp, as square roots of a share of the brightest"""
    global DN; a = raw(f'{w}_{what}')
    if a is None: print('no', w, what); return np.full((64, 64, 3), .02, np.float32), [.05, .05, .05]
    DN = DN or Oidn(); m = a[..., 3] > .5; c = fill(a[..., :3], m); N = None; seen = m.copy(); R = len(m)
    for p in ps or []:
        if getattr(p, 'hidden', False): r = p.rect; seen[int(r[1] * R):int(math.ceil((r[1] + r[3]) * R)), int(r[0] * R):int(math.ceil((r[0] + r[2]) * R))] = False
    if normal is not None: N = fill(normal[..., :3] * 2 - 1, normal[..., 3] > .5); N = fit(N, c.shape[0]) if N.shape[0] >= c.shape[0] else fit(N, c.shape[0])
    o = np.zeros_like(c); top = []
    for k in chans:
        x = np.repeat(c[..., k:k + 1], 3, 2); s = max(float(x.mean()), 1e-9); d = DN(x / s, N)[..., 0] * s if x.max() > 0 else x[..., 0]; t = float(np.percentile(d[seen], 99.8)) * 1.02 if x.max() > 0 else 0; top.append(t); o[..., k] = np.maximum(d, 0)
    while len(top) < 3: top.append(0)
    if ps is not None: o = mend(o, c, m, ps, thin)
    return o, top
def enc(o, top, n): q = fit(o, n); return np.sqrt(np.clip(q / np.maximum(np.array(top, np.float32), 1e-9), 0, 1))
def main():
    kv = dict(x.split('=') for x in sys.argv[1:] if '=' in x); PX = int(kv.get('px', 2048)); LP = int(kv.get('lp', 1024)); import bake, chest, table, shell, pack; from geo import nrm; os.makedirs(OUT, exist_ok=True); G = bake.load(); pics = {}; lights = {}; mesh = {}; inner = {}
    for p in G['props']:      # the underside of the lamp's shade lies behind the glowing one and right at the flame: it must not set the scale for the whole room
        p.hidden = p.mat == 'enamel' and np.linalg.norm(p.P.mean(0) - np.array(shell.LAMP) - (0, .1, 0)) < .06 and p.N[:, 1].mean() < -.3
    for w in ('chest', 'table', 'shell', 'props'):
        a = raw(w + '_A')
        if a is None: a = np.full((256, 256, 4), .1, np.float32); print('no colour for', w)
        m = a[..., 3] > .5; pics[w + '_a'] = dict(f=save(w + '_a', srgb(np.clip(fit(fill(a[..., :3], m), min(PX, a.shape[0])), 0, 1)), int(kv.get('qa', 80))), srgb=1, an=8 if w == 'table' else 4)
        if w in ('chest', 'table'):
            N = raw(w + '_N')
            if N is None: N = np.full((256, 256, 4), .5, np.float32); N[..., 3] = 1
            q = fill(N[..., :3], N[..., 3] > .5) * 2 - 1; q = np.stack([q[..., 0], q[..., 2], -q[..., 1]], -1); q = nrm(fit(q, min(int(kv.get('np', PX)), N.shape[0]))); pics[w + '_n'] = dict(f=save(w + '_n', q * .5 + .5, int(kv.get('qn', 84))), an=2); o, to = light(w, 'Lo', LP, N, ps=G[w], thin=5); c, tc = light(w, 'Lc', LP, N, ps=G[w], thin=5); i, ti = light(w, 'Li', LP, N, (2,)); lights[w] = dict(lo=[round(v, 5) for v in to], lc=[round(v, 5) for v in tc])
            pics[w + '_l'] = dict(f=save(w + '_l', enc(o, to, min(LP, o.shape[0])), int(kv.get('ql', 88))), an=2); pics[w + '_l0'] = dict(f=save(w + '_l0', enc(c, tc, min(LP, c.shape[0])), int(kv.get('ql', 88))), an=2); inner[w] = i[..., 2]
        else:
            o, t = light(w, 'L', LP, ps=G[w]); c, tc = light(w, 'L0', LP, ps=G[w]); lights[w] = dict(lo=[round(v, 5) for v in t], lc=[round(v, 5) for v in tc]); pics[w + '_l'] = dict(f=save(w + '_l', enc(o, t, min(LP, o.shape[0])), int(kv.get('ql', 88))), an=2); pics[w + '_l0'] = dict(f=save(w + '_l0', enc(c, tc, min(LP, c.shape[0])), int(kv.get('ql', 88))), an=2)
    d = raw('x_det'); pics['det'] = dict(f=save('det', np.concatenate(list(d), 0), 78), stack=3, tile=1, an=4); pics['pan'] = dict(f=save('pan', srgb(raw('x_pan')), 84), an=2); e = raw('x_env')
    if e is None: e = np.zeros((64, 384, 3), np.float32)
    pics['env'] = dict(f=save('env', np.sqrt(np.clip(e / 1.5, 0, 1)), 90), cube=1); wi = raw('x_win'); wi = np.zeros((64, 64, 3), np.float32) + .02 if wi is None else wi; hh = wi.shape[0] // 4 * 4; wi = ndi.zoom(wi, (hh / wi.shape[0], 1, 1), order=1, grid_mode=True, mode='nearest');      # a height that divides by four can be packed on every chip
    pics['win'] = dict(f=save('win', np.sqrt(np.clip(wi, 0, 1)), 80), an=2)
    # ---------- meshes
    for p in G['props']:      # how shiny a thing is can be changed here without a new bake
        if p.mat in SHINE: p.rt = SHINE[p.mat]
    eyes = np.array([(x, y, z) for x in (-2.1, -1.2, 0, 1.2, 2.1) for y in (.25, .9, 1.5, 2.) for z in (-1., 0, 1., 2.3)]); gone = 0
    for p in G['props']:      # what looks only at a wall or the floor stays out of the game
        A = p.P[p.F]; nn = np.cross(A[:, 1] - A[:, 0], A[:, 2] - A[:, 0]); see = (np.einsum('etk,tk->et', eyes[:, None] - A.mean(1)[None], nn) > 1e-12).any(0); gone += int((~see).sum()); p.F = p.F[see]
    G['props'] = [p for p in G['props'] if len(p.F) and not p.hidden]; print('   never seen, left out:', gone, 'triangles')
    def g(ps, aux): return pack.gather(ps, aux)
    ch = [p for p in G['chest'] if p.mat != 'panel']; M = {'chest': g(ch, lambda p: p.part), 'table': None, 'shell': g(G['shell'], lambda p: 0), 'props': g(G['props'], lambda p: 0)}
    for p in G['table']: p.aux = p.leg_w
    M['table'] = g(G['table'], lambda p: p.leg_w); gl = shell.glow()
    for p in gl: p.rect = (0, 0, 1, 1, 0)
    M['glow'] = g(gl, lambda p: p.tag)
    for w in ('chest', 'table'):      # the glow of the little world, kept on the points
        i = inner[w]; R = i.shape[0]; u = M[w]['U']; x = ndi.map_coordinates(ndi.gaussian_filter(i, R / 1024.), [u[:, 1] * R - .5, u[:, 0] * R - .5], order=1, mode='nearest'); t = float(np.percentile(x, 99.5)) + 1e-9; lights[w]['li'] = round(t, 5); M[w]['X'] = np.sqrt(np.clip(x / t, 0, 1))
    idx, nb = pack.write(M, OUT + '.room.bin.tmp'); PEND.append((OUT + '.room.bin.tmp', OUT + 'room.bin')); SIZES['room.bin'] = nb; tri = {k: v['t'] for k, v in idx.items()}; print('triangles', tri, sum(tri.values()), 'points', {k: v['n'] for k, v in idx.items()}, 'mesh', round(nb / 1024), 'KB')
    P = {}
    for p in G['chest']:
        if p.mat != 'panel': continue
        c = p.P.reshape(-1, 3); nu = len(np.unique(np.round(p.UV[:, 0], 6))); nv = len(np.unique(np.round(p.UV[:, 1], 6))); q = c.reshape(nu, nv, 3); P[p.tag] = dict(part=p.part, q=[[round(float(v), 5) for v in k] for k in (q[0, 0], q[-1, 0], q[-1, -1], q[0, -1])], n=[round(float(v)) + 0 for v in p.N[0]], l=[round(float(v), 6) for v in p.rect[:4]] + [int(p.rect[4])])
    P['skyB']['ledge'] = [chest.LIDY, chest.LIDZ]; x0, y0, x1, y1 = shell.WIN; J = dict(bin='room.bin', mesh=idx, light=lights, pics=pics, panels=P, candles=[[round(v, 4) for v in c] for c in chest.CANDLES], ch=chest.CH, fires=shell.fires(), win=[(x0 + x1) / 2, (y0 + y1) / 2, shell.ZF - shell.WD + .02, 0]); h = hashlib.md5()
    for f, _ in PEND: h.update(open(f, 'rb').read())
    J['v'] = h.hexdigest()[:8]; json.dump(J, open(OUT + '.room.json.tmp', 'w'), separators=(',', ':')); PEND.append((OUT + '.room.json.tmp', OUT + 'room.json'))
    for a, b in PEND: os.replace(a, b)
    SIZES['room.json'] = os.path.getsize(OUT + 'room.json'); known = set(v['f'] for v in pics.values()) | {'room.bin', 'room.json'}
    for f in glob.glob(OUT + '*'):
        if os.path.basename(f) not in known: print('stray file', f)
    print('total', round(sum(SIZES.values()) / 1024 / 1024, 2), 'MB'); print('light scales', lights)
if __name__ == '__main__': main()
