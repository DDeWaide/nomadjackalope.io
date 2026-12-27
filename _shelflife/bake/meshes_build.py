"""python3 meshes_build.py [names ...]   builds shapes into /tmp/mw/cache, then packs goods.bin / goods.json. No names: everything that is out of date.
   --pack only packs. --skins also bakes the skins (meshes_skins.py)."""
import sys, os, json, pickle, hashlib, time, traceback; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
CACHE = '/tmp/mw/cache/'; DATA = os.path.join(HERE, '../../shelflife/data/'); os.makedirs(CACHE, exist_ok=True)
SRC = os.path.join(HERE, '../src/')
def catalog():
    """the catalogue with its variants, as the page sees it"""
    code = "const fs=require('fs'),S=%s;let s='';for(const f of ['05_base.js','12_catalog.js','13_variants.js'])if(fs.existsSync(S+f))s+=fs.readFileSync(S+f,'utf8')+'\\n';new Function('globalThis','self',s+';globalThis.C=CATL')(globalThis,globalThis);fs.writeFileSync('/tmp/cat.json.'+process.pid,JSON.stringify(C));fs.renameSync('/tmp/cat.json.'+process.pid,'/tmp/cat.json')" % json.dumps(SRC); import subprocess; subprocess.run(['node', '-e', code], check=True); return json.load(open('/tmp/cat.json'))
CAT = catalog()
from meshes_kit import *
import importlib
for f in ('meshes_produce', 'meshes_packs', 'meshes_home', 'meshes_tools', 'meshes_big', 'meshes_raw', 'meshes_round2', 'meshes_crops'):
    if os.path.exists(os.path.join(HERE, f + '.py')): importlib.import_module(f)
SOFT = {'pillow', 'bag', 'pouch', 'sack', 'sacksmall', 'flourbag', 'icebag', 'breadloaf', 'softpack', 'rollpack', 'folded'}
FAR = {'box', 'bag', 'pouch', 'blister', 'sack', 'can', 'canwide', 'canflat', 'jar', 'jug', 'bottleflat', 'bottlesqueeze', 'canister', 'pillow'}
def jobs():
    """name -> (shape, pid, dims cm)"""
    by = {}; J = {}; alt = {}
    for p in CAT: by.setdefault(p['shape'], []).append(p)
    miss = []
    for s, S in SHAPES.items():
        P = by.get(s, []); per = S.get('per') or []
        if not P: J[s] = (s, None, S['dims']); continue
        bs = lambda p: p.get('base') or p['id']; dm = lambda p: tuple(round(p[k] * 100, 3) for k in 'whd'); d0 = P[0]; J[s] = (s, bs(d0), dm(d0)); own = [(dm(d0), s, bs(d0) if bs(d0) in per else None)]; tol = 1.3 if s in ('box', 'bag', 'pouch', 'sack', 'blister', 'longbox') else 1.2
        for p in P[1:]:
            d = dm(p); b = bs(p); hit = None
            for o in own:
                r = V(*d) / V(*o[0])
                if r.max() / r.min() < tol and (o[2] == b if b in per else o[2] is None or not per): hit = o[1]; break
            if hit is None and b not in per:
                for o in own:
                    r = V(*d) / V(*o[0])
                    if r.max() / r.min() < tol: hit = o[1]; break
            if hit:
                if hit != s: alt[p['id']] = hit
                continue
            n = s + '_' + p['id']; J[n] = (s, b, d); alt[p['id']] = n; own.append((d, n, b if b in per else None))
    for n in list(J):  # soft things come in three, so that a row does not look cloned
        if J[n][0] in SOFT:
            for v in (1,) if J[n][0] in ('pouch', 'sack', 'rollpack', 'softpack', 'sacksmall') and n != J[n][0] else (1, 2): J[n + '~%d' % v] = J[n]
    alt.update({p['id']: k for p in CAT for k in [{'neck': 'x_neck', 'shard': 'x_shard0'}.get(p['shape'])] if k}); miss = [s for s in by if s not in J]; return J, alt, miss
LIM = {1: 300, 2: 90}; ROUND = {1: 560, 2: 150}; RND_ = set('can canwide canflat jar jarclear bottle bottlewide bottlebig bottlesmall bottlesqueeze bottleflat bottlepump spraybottle aerosol pillbottle cup tub icecreamtub canister candlejar stick jug jugclear pot pan kettle bowl mug thermos funnel strainer lamp claypot bucket brickbucket barrel alarm lantern propane extinguisher rollone tealight tire firepit pool grill cartwheel disc ball basketball apple orange lemon avocado tomato onion garlic pepper pumpkin watermelon pineapple cucumber'.split()); LIM1 = {'grill': 1000, 'basketball': 760, 'teddy': 720, 'plushrabbit': 720, 'plushdino': 600, 'flashlight': 800, 'x_regulator': 640, 'x_coals': 800, 'barrel': 700, 'x_embers': 500, 'headphones': 380, 'speaker': 380, 'bucket': 760, 'propane': 620, 'jar': 620, 'jarclear': 700, 'pot': 700, 'thermos': 620, 'kettle': 700}; LIM0 = {**dict.fromkeys('can canwide canflat jar bottle bottlewide bottlebig bottlesmall bottlesqueeze bottleflat bottlepump spraybottle aerosol pillbottle cup tub canister jug jugclear stick candlejar'.split(), 1200), **dict.fromkeys('bag pouch pillow sack sacksmall icebag flourbag breadloaf rollpack softpack'.split(), 1000), 'blister': 1150, **dict.fromkeys('box longbox carton blade notebook book'.split(), 900)}
def build(name, job):
    s, pid, dims = job; S = SHAPES[s]; NOW.FIN = {'box': CARTON, 'flat': CARTON, 'wrap': STICKER}.get(S['fam'], STICKER); NOW.TOL = .2 if s in ('lantern', 'barrel') else 1.; NOW.BIG = s in ('bag', 'pouch', 'box'); NOW.VAR = int(name.split('~')[1]) if '~' in name else 0; out = dict(name=name, shape=s, pid=pid, dims=dims, fam=S['fam'], lods=[]); 
    for L in range(3):
        NOW.L = L; m = S['f'](*dims, L, pid); 
        if L == 1 and s in ('lantern', 'barrel'):  # the wall has fewer sides here: keep the sticker clear of it
            for c in m.c:
                if (c['mat'] == LABEL).all(): c['P'] = c['P'] * V(1.035, 1, 1.035)
        if s in INSIDE and L < 2 and '~' not in name: im, ix = INSIDE[s]; im = im or {'jelly': C3}.get(pid, C1); lq = m.liq or (.65, dims[1] * .8 - .2); m += inside(m, dims[0], L, im, ix, lq[0] if lq[0] > .1 else .3, dims[1] - 2.35 if s == 'jar' else lq[1])
        n = m.tris(); slim = lambda q: q * .5 if '~' in name else q * .72 if name != s and pid not in (S.get('per') or []) else q if q <= 1500 else 1500 + (q - 1500) * .47; lim = (S.get('lim0') or (3000 if S.get('hero') else 700 if S.get('crop') else LIM0.get(s, 1000))) if L == 0 else (LIM1.get(s) if L == 1 else 0) or S.get('lim%d' % L) or (150 if S.get('crop') and L == 2 else 0) or (ROUND[L] if s in RND_ else 0) or (LIM[L] * (1.5 if S.get('hero') else 1)); lim = 1700 if L == 0 and pid in ('mousetrap', 'paracord') else slim(lim) if L == 0 else lim; X, I, md = bake(m, dims, lim, rays=48 if L == 0 else 24); out['lods'].append((X, I)); out.setdefault('nc', []).append(md['nc'])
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
        for k, v in md['pt'].items(): e[k] = v
        if '~' not in n and n + '~1' in O: e['vars'] = 2 if n + '~2' in O and n + '~2' in J else 1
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
    need = {alt.get(p['id'], p['shape']) for p in CAT}; print('packed', len(shapes), 'shapes', round(len(blob) / 1e6, 2), 'MB, tris by lod', tot, 'missing', sorted(need - set(shapes)))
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
