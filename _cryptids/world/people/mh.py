"""Reads the CC0 people data of MakeHuman (see SOURCES.md) and builds a body with clothes from it. Own reader, written from the file formats.
Lengths come out in meters: x = the person's left, y = up, z = forward, soles near y = 0."""
import gzip, pathlib, functools, json
import numpy as np
MH = pathlib.Path('/home/claude/work/mh'); DATA = MH / 'mpfb2/src/mpfb/data'; TG = DATA / 'targets'; SYS = MH / 'cc0/sys/assets'
PACK = {'hair': MH / 'cc0/legacy-community_hair_pack1_CC0', 'shoe': MH / 'cc0/hm08-CC0_Footwear_pk/assets/clothes', 'dress': MH / 'cc0/hm08-dresses_pk1_CC0/assets/clothes', 'crude': MH / 'cc0/hm08-crude_kit_CC0/assets/clothes'}

@functools.lru_cache(None)
def obj(path):
    """v, vt, triangles as [corner place, corner uv], the group of every triangle"""
    v, t, f, g, G, cur = [], [], [], [], [], 0
    for l in open(path, errors='ignore'):
        if l.startswith('v '): v.append([float(x) for x in l.split()[1:4]])
        elif l.startswith('vt '): t.append([float(x) for x in l.split()[1:3]])
        elif l.startswith('g '): n = l.split()[1]; G.append(n) if n not in G else None; cur = G.index(n)
        elif l.startswith('f '):
            c = [(p.split('/') + ['0'])[:2] for p in l.split()[1:]]; c = [(int(a) - 1, int(b or 1) - 1) for a, b in c]
            for i in range(1, len(c) - 1): f.append([c[0], c[i], c[i + 1]]); g.append(cur)
    return np.array(v), np.array(t) if t else np.zeros((1, 2)), np.array(f), np.array(g), G

BV, BT, BF, BG, BN = obj(str(DATA / '3dobjs/base.obj')); NB = 13380
BODY = BF[BG == BN.index('body')] if 'body' in BN else BF[BF[:, :, 0].max(1) < NB]

@functools.lru_cache(None)
def target(name):
    p = TG / (name + '.target.gz'); i, d = [], []
    if not p.exists(): return None
    for l in gzip.open(p, 'rt'):
        q = l.split()
        if len(q) == 4 and q[0][0] != '#': i.append(int(q[0])); d.append([float(x) for x in q[1:]])
    return np.array(i, int), np.array(d).reshape(-1, 3)

def two(x, lo, mid, hi): return {lo: 1 - 2 * x, mid: 2 * x} if x < .5 else {mid: 2 - 2 * x, hi: 2 * x - 1}
def age01(y): return .1875 + (y - 12) / 13 * .3125 if y < 25 else .5 + (y - 25) / 65 * .5

def body(sex='male', years=30, muscle=.5, weight=.5, height=.5, prop=.5, race=None, cup=.5, firm=.5, **more):
    """the shape of one person: all 19158 points of the base mesh, in the file's units (decimeters)"""
    V = BV.copy(); a = age01(max(years, 18)); A = {'young': 1 - 2 * (a - .5), 'old': 2 * (a - .5)} if a >= .5 else {'young': 1 - (.5 - a) / .3125, 'child': (.5 - a) / .3125}
    M = two(muscle, 'minmuscle', 'averagemuscle', 'maxmuscle'); W = two(weight, 'minweight', 'averageweight', 'maxweight'); race = race or {'caucasian': 1}; s = sum(race.values())
    def add(n, w):
        if w > 1e-4:
            t = target(n)
            if t is not None: V[t[0]] += t[1] * w
    for ag, x in A.items():
        for r, q in race.items(): add(f'macrodetails/{r}-{sex}-{ag}', x * q / s)
        for m, y in M.items():
            for w, z in W.items():
                k = f'{sex}-{ag}-{m}-{w}'; u = x * y * z; add(f'macrodetails/universal-{k}', u)
                add(f'macrodetails/height/{k}-' + ('maxheight' if height > .5 else 'minheight'), u * abs(height - .5) * 2)
                add(f'macrodetails/proportions/{k}-' + ('idealproportions' if prop > .5 else 'uncommonproportions'), u * abs(prop - .5) * 2)
                if sex == 'female':
                    for c, p in two(cup, 'mincup', 'averagecup', 'maxcup').items():
                        for f, q in two(firm, 'minfirmness', 'averagefirmness', 'maxfirmness').items(): add(f'breast/{k}-{c}-{f}', u * p * q)
    # details: {'nose/nose-hump': .4} means a share of ...-incr (minus: ...-decr); names ending otherwise are taken as they are; 'eyes/l-...' also moves the right side
    PAIR = (('incr', 'decr'), ('up', 'down'), ('out', 'in'), ('forward', 'backward'), ('convex', 'concave'))
    for n, w in more.get('face', {}).items():
        d, b = n.split('/'); L = [b] if not b.startswith('l-') else [b, 'r-' + b[2:]]
        for q in L:
            for p, m in PAIR:
                if (TG / d / f'{q}-{p}.target.gz').exists(): add(f'{d}/{q}-{p if w > 0 else m}', abs(w)); break
            else:
                if not (TG / d / f'{q}.target.gz').exists(): print('no target', d, q)
                add(f'{d}/{q}', abs(w))
    return V

def garment(folder, name=None):
    """clothes, hair, shoes, lashes: how each point hangs on the body, and what lies under it"""
    p = pathlib.Path(folder); c = sorted(p.glob('*.mhclo')); c = c[0] if name is None else p / (name + '.mhclo'); I, W, O, dele, sc, mode, ob = [], [], [], set(), {}, 0, None; zd = 50
    for l in open(c, errors='ignore'):
        q = l.split()
        if not q or q[0][0] == '#': continue
        if q[0] == 'obj_file': ob = p / q[1]
        elif q[0] in ('x_scale', 'y_scale', 'z_scale'): sc[q[0][0]] = (int(q[1]), int(q[2]), float(q[3]))
        elif q[0] == 'z_depth': zd = int(q[1])
        elif q[0] == 'verts': mode = 1
        elif q[0] == 'weights': mode = 0
        elif q[0] == 'delete_verts': mode = 2
        elif mode == 2:
            q = [x for x in q]; i = 0
            while i < len(q):
                if not q[i].isdigit(): break
                if i + 2 < len(q) and q[i + 1] == '-': dele.update(range(int(q[i]), int(q[i + 2]) + 1)); i += 3
                else: dele.add(int(q[i])); i += 1
        elif mode == 1 and q[0].lstrip('-').isdigit():
            if len(q) == 1: I.append([int(q[0])] * 3); W.append([1, 0, 0]); O.append([0, 0, 0])
            elif len(q) >= 6: I.append([int(x) for x in q[:3]]); W.append([float(x) for x in q[3:6]]); O.append([float(x) for x in q[6:9]] if len(q) >= 9 else [0, 0, 0])
    if ob is None or not ob.exists(): ob = sorted(p.glob('*.obj'))[0]
    v, t, f, g, G = obj(str(ob)); n = min(len(v), len(I))
    return dict(name=c.stem, dir=p, uv=t, f=f, I=np.array(I[:n]), W=np.array(W[:n], float), O=np.array(O[:n], float), dele=np.array(sorted(dele), int), scale=sc, z=zd, raw=v)

def fit(g, V):
    s = np.ones(3)
    for k, ax in (('x', 0), ('y', 1), ('z', 2)):
        if k in g['scale']: a, b, d = g['scale'][k]; s[ax] = abs(V[a, ax] - V[b, ax]) / d
    return (V[g['I']] * g['W'][:, :, None]).sum(1) + g['O'] * s

# ---------------------------------------------------------------- bones
RIG = json.load(open(DATA / 'rigs/standard/rig.game_engine.json')); _w = json.load(open(DATA / 'rigs/standard/weights.game_engine.json'))['weights']
def order():
    out, todo = [], ['pelvis']
    while todo: b = todo.pop(0); out.append(b); todo += [k for k, v in RIG.items() if v['parent'] == b]
    return out
BONES = order(); PAR = [BONES.index(RIG[b]['parent']) if RIG[b]['parent'] in BONES else -1 for b in BONES]
BW = np.zeros((len(BV), len(BONES)), np.float32)
for _i, _b in enumerate(BONES):
    if _w.get(_b): _q = np.array(_w[_b]); BW[_q[:, 0].astype(int), _i] = _q[:, 1]
BW /= np.maximum(BW.sum(1, keepdims=True), 1e-6)
_cube = {n: np.unique(BF[BG == i][:, :, 0]) for i, n in enumerate(BN) if n.startswith('joint-')}
def joints(V):
    """head and tail of every bone"""
    at = lambda e: V[_cube[e['cube_name']]].mean(0) if e['strategy'] == 'CUBE' else V[e.get('vertex_indices') or [e['vertex_index']]].mean(0)
    return np.array([at(RIG[b]['head']) for b in BONES]), np.array([at(RIG[b]['tail']) for b in BONES])
