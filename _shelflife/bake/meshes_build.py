"""python3 meshes_build.py [names ...]   builds shapes into /tmp/mw/cache, then packs goods.bin / goods.json. No names: everything that is out of date.
   --pack only packs. --skins also bakes the skins (meshes_skins.py)."""
import sys, os, json, pickle, hashlib, time, traceback; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
CACHE = '/tmp/mw/cache/'; DATA = os.path.join(HERE, '../../shelflife/data/'); os.makedirs(CACHE, exist_ok=True)
SRC = os.path.join(HERE, '../src/')
def catalog():
    code = "const fs=require('fs');const s=fs.readFileSync('%s05_base.js','utf8')+fs.readFileSync('%s12_catalog.js','utf8')+';globalThis.C=CATL';new Function('globalThis','self',s)(globalThis,globalThis);fs.writeFileSync('/tmp/cat.json',JSON.stringify(C))" % (SRC, SRC); import subprocess; subprocess.run(['node', '-e', code], check=True); return json.load(open('/tmp/cat.json'))
CAT = catalog()
from meshes_kit import *
import importlib
for f in ('meshes_produce', 'meshes_packs', 'meshes_home', 'meshes_tools', 'meshes_big', 'meshes_raw', 'meshes_crops'):
    if os.path.exists(os.path.join(HERE, f + '.py')): importlib.import_module(f)
FAR = {'box', 'bag', 'pouch', 'blister', 'sack', 'can', 'canwide', 'canflat', 'jar', 'jug', 'bottleflat', 'bottlesqueeze', 'canister', 'pillow'}
def jobs():
    """name -> (shape, pid, dims cm)"""
    by = {}; J = {}; alt = {}
    for p in CAT: by.setdefault(p['shape'], []).append(p)
    miss = [s for s in by if s not in SHAPES]
    for s, S in SHAPES.items():
        P = by.get(s, []); per = S.get('per') or []
        if not P: J[s] = (s, None, S['dims']); continue
        d0 = P[0]; dm = lambda p: tuple(round(p[k] * 100, 3) for k in 'whd'); J[s] = (s, d0['id'], dm(d0)); own = [(dm(d0), s, d0['id'] in per)]
        for p in P[1:]:
            d = dm(p); a = [V(*d) / V(*o[0]) for o in own]; hit = None
            if p['id'] not in per:
                for o, r in zip(own, a):
                    if r.max() / r.min() < (1.3 if s in ('box', 'bag', 'pouch', 'sack', 'blister', 'longbox') else 1.12): hit = o[1]; break
            if hit: 
                if hit != s: alt[p['id']] = hit
                continue
            n = s + '_' + p['id']; J[n] = (s, p['id'], d); alt[p['id']] = n; own.append((d, n, 1))
    return J, alt, miss
LIM = {1: 280, 2: 90}; LIM0 = {**dict.fromkeys('can canwide canflat jar bottle bottlewide bottlebig bottlesmall bottlesqueeze bottleflat bottlepump spraybottle aerosol pillbottle cup tub canister jug jugclear stick candlejar'.split(), 1200), **dict.fromkeys('bag pouch pillow sack sacksmall icebag flourbag breadloaf rollpack softpack'.split(), 1000), 'blister': 1700}
def build(name, job):
    s, pid, dims = job; S = SHAPES[s]; out = dict(name=name, shape=s, pid=pid, dims=dims, fam=S['fam'], lods=[]); 
    for L in range(3):
        m = S['f'](*dims, L, pid); n = m.tris(); lim = (S.get('lim0') or (3000 if S.get('hero') else 700 if S.get('crop') else LIM0.get(s, 1500))) if L == 0 else S.get('lim%d' % L) or (150 if S.get('crop') and L == 2 else 0) or (LIM[L] * (1.5 if S.get('hero') else 1)); X, I, md = bake(m, dims, lim, rays=48 if L == 0 else 24); out['lods'].append((X, I)); out.setdefault('nc', []).append(md['nc'])
        if L == 0: out['md'] = md; out['raw'] = n
    pickle.dump(out, open(CACHE + name + '.tmp', 'wb')); os.replace(CACHE + name + '.tmp', CACHE + name + '.pkl'); return out
def panel(p, o):
    """true size of the front print in cm, measured on the mesh"""
    X, I = o['lods'][0]; on = X['mat'] == 0; w, h, d = (p[k] * 100 for k in 'whd')
    if not on.any(): return None
    P = X['p'][on] / 32767. * V(w, h, d); uv = X['uv'][on] / 65535.
    if o['fam'] == 'wrap': y = P[:, 1]; v = uv[:, 1]; a, b = y[v < .02], y[v > .98]; hh = float(b.mean() - a.mean()) if len(a) and len(b) else float(np.ptp(y)); r = P[(v < .02) | (v > .98)]; aa, bb = np.abs(r[:, 0]).max(), np.abs(r[:, 2]).max(); return [round(float(pi * (3 * (aa + bb) - sqrt((3 * aa + bb) * (aa + 3 * bb)))), 1), round(hh, 1)]
    if o['fam'] == 'box': return [round(w, 1), round(h, 1)]
    f = uv[:, 0] < .497; q = P[f]
    if not len(q): return None
    e = np.ptp(q, axis=0); lying = p['shape'] in ('flatbox', 'bar', 'meattray', 'clamshell', 'punnet') or (p['shape'] == 'pouch' and h < d); return [round(float(e[0]), 1), round(float(e[2] if lying else max(e[1], e[2]) if e[1] < .5 else e[1]), 1)]
def pack():
    J, alt, miss = jobs(); blob = bytearray(); shapes = {}; far = {}; tot = [0, 0, 0]
    O = {}
    for n in J:
        if os.path.exists(CACHE + n + '.pkl'): O[n] = pickle.load(open(CACHE + n + '.pkl', 'rb'))
    for n, o in O.items():
        L = []; base = o['shape']; sh = {}
        for k, (X, I) in enumerate(o['lods']):
            if base in FAR and k == 2:  # far away, variants of one shape that look alike share one mesh
                hit = None
                for X2, I2, ref in far.setdefault(base, []):
                    if len(X2) == len(X) and len(I2) == len(I) and (np.bincount(X2['mat'], minlength=18) == np.bincount(X['mat'], minlength=18)).all() and np.abs(np.sort(X2['p'].astype(float), 0) - np.sort(X['p'].astype(float), 0)).mean() < 2200: hit = ref; break
                if hit: L.append(hit); continue
            b = X.tobytes(); i = I.tobytes(); v = len(blob); blob += b; ii = len(blob); blob += i; blob += b'\0' * (-len(blob) % 4); L.append(dict(v=v, nv=len(X), i=ii, ni=len(I), nc=o['nc'][k])); tot[k] += len(I) // 3
            if base in FAR and k == 2: far[base].append((X, I, L[-1]))
        lay = [int(x) for x in np.unique(o['lods'][0][0]['lay']) if x != 255]; md = o['md']; e = dict(lods=L, skin=lay[0] if lay else -1, fam=o['fam'], size=[round(v / 100, 4) for v in o['dims']])
        for k in ('flame', 'lens', 'liq'):
            if md[k] is not None: e[k] = md[k]
        shapes[n] = e
    pan = {}
    for p in CAT:
        n = alt.get(p['id'], p['shape'])
        if n in O:
            q = panel(p, O[n])
            if q: pan[p['id']] = q
    J2 = dict(stride=20, bin='goods.bin', shapes=shapes, alt={k: v for k, v in alt.items() if v in shapes}, panel=pan, skins=dict(layers=LAYERS, size=512, file='skins.ktx2')); os.makedirs(DATA, exist_ok=True)
    for f, b in (('goods.bin', bytes(blob)), ('goods.json', json.dumps(J2, separators=(',', ':')).encode())): open(DATA + f + '.tmp', 'wb').write(b)
    os.replace(DATA + 'goods.bin.tmp', DATA + 'goods.bin'); os.replace(DATA + 'goods.json.tmp', DATA + 'goods.json')
    need = {p['shape'] for p in CAT}; print('packed', len(shapes), 'shapes', round(len(blob) / 1e6, 2), 'MB, tris by lod', tot, 'missing', sorted(need - set(shapes)))
if __name__ == '__main__':
    a = [x for x in sys.argv[1:] if not x.startswith('--')]; J, alt, miss = jobs(); t0 = time.time()
    if '--pack' not in sys.argv:
        for n, j in J.items():
            if a and not any(n == x or j[0] == x or n.startswith(x[:-1]) and x.endswith('*') for x in a): continue
            if not a and '--new' in sys.argv and os.path.exists(CACHE + n + '.pkl'): continue
            try:
                o = build(n, j); t = [len(I) // 3 for X, I in o['lods']]; f = o['md']['off']; print(n, t, '' if max(abs(x - 1) for x in f) < .06 else 'FIT %s' % f, '!!' if t[1] > 420 or t[2] > 100 or t[0] > 3100 else '')
            except Exception as e: print('FAIL', n, repr(e)); traceback.print_exc(limit=-3)
    pack(); print(round(time.time() - t0, 1), 's')
