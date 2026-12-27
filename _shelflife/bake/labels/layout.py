# places every picture on the pages. python3 layout.py -> layout.json { size: {ID: [w, h]}, at: {ID: [page, x, y]} } in pixels, y down
import json, math, os, sys
from signs_list import S
OUT = os.environ.get('LAB', '/tmp/lab'); cat = json.load(open(OUT + '/cat.json')); PAD = 6
gp = '/home/claude/sl/shelflife/data/goods.json'
panels = json.load(open(gp)).get('panel', {}) if os.path.exists(gp) else {}
# how much people look at it
HERO = {'water':1.3,'colacan':1.3,'cereal':1.3,'cerealk':1.25,'chips':1.3,'soup':1.35,'beanscan':1.3,'corncan':1.25,'tomcan':1.25,'fruitcan':1.2,'milk':1.25,'ramen':1.3,'peanutbutter':1.25,'pizza':1.3,'coffee':1.2,'survivalbook':1.4,'chocolate':1.25,'macaroni':1.2,'pasta':1.1,'bleach':1.2,'firstaid':1.2,'matches':1.3,'batteryaa':1.2,'watertabs':1.3,'strawfilter':1.2,'soil':1.1,'puzzle':1.1,'boardgame':1.1,'bread':1.1,'cheese':1.1,'cola':1.1,'jam':1.2,'honey':1.2,'tuna':1.15,'magazine':1.2,'gardenbook':1.2,'cookbook':1.15,'novel':1.2,'novel2':1.2,'cards':1.2,'bucket':.8,'cardboard':.5,'firewood':.8,'jarpack':.8,'airbed':.85,'paperream':.85}
TOPW = {'eggs': .8, 'brick': .6, 'wipesbox': .6, 'jarpack': .3, 'waterpack': .3, 'rollpack': .3, 'softpack': .3, 'boardgame': .7, 'airbedbox': .3, 'ream': .55, 'cardbox2': .2, 'canpack': .4}
def sheet_mm(p):
    s = p['sp']
    if s['f'] == 'wrap': return s['c'], s['h']
    if s['f'] == 'box': return max(s['w'] / .4, .2 * s['d'] / .1), max(s['h'] / .8, TOPW.get(p['shape'], .38) * s['d'] / .2)
    return s['w'] * 2, s['h']
def size(p, K):
    W, H = sheet_mm(p); s = p['sp']; k = HERO.get(p['id'], 1) * (.3 if s.get('tag') else 1)
    if p['dept'] in ('home', 'clothes', 'office') and not s.get('tag'): k *= .85
    if s['f'] == 'box': k *= 1.0
    A = K * (W * H) ** .36 * k; w = math.sqrt(A * W / H); h = A / w
    if s.get('tag'): c = max(1, 56 / h, 168 / w) if s.get("real") else 120 / w; w *= c; h *= c
    q = lambda v: max(16, int(round(v / 4) * 4)); return min(q(w), 1500), min(q(h), 1500)
class Page:
    def __init__(s, W): s.W = W; s.free = [(0, 0, W, W)]
    def put(s, w, h):
        best = None
        for (x, y, fw, fh) in s.free:
            if w <= fw and h <= fh:
                k = (min(fw - w, fh - h), max(fw - w, fh - h), y, x)
                if best is None or k < best[0]: best = (k, x, y)
        if not best: return None
        _, x, y = best; new = []
        for (fx, fy, fw, fh) in s.free:
            if x >= fx + fw or x + w <= fx or y >= fy + fh or y + h <= fy: new.append((fx, fy, fw, fh)); continue
            if x > fx: new.append((fx, fy, x - fx, fh))
            if x + w < fx + fw: new.append((x + w, fy, fx + fw - x - w, fh))
            if y > fy: new.append((fx, fy, fw, y - fy))
            if y + h < fy + fh: new.append((fx, y + h, fw, fy + fh - y - h))
        s.free = [r for i, r in enumerate(new) if not any(j != i and r[0] >= q[0] and r[1] >= q[1] and r[0] + r[2] <= q[0] + q[2] and r[1] + r[3] <= q[1] + q[3] and (r != q or j < i) for j, q in enumerate(new))]
        return x, y
SEEN = {'grocery': 0, 'dairy': 0, 'frozen': 0, 'produce': 0, 'baby': 1, 'household': 1, 'health': 1}
MODE = [0]
import random
JIT = {}
KEYS = [lambda t: -max(t[1], t[2] * 1.2), lambda t: -t[2], lambda t: -t[1] * t[2], lambda t: -(t[1] + t[2] * 2), lambda t: -t[1], lambda t: -max(t[1], t[2] * 1.7)]
def attempt(K):
    prods = [p for p in cat if p['sp']]; pages = [Page(4096), Page(4096)]; at = {}; sz = {}
    items = [(p['id'], *size(p, K), SEEN.get(p['dept'], 2)) for p in prods]
    price = [('price:' + p['id'], 192, 84) for p in cat if p['dept'] != 'made']
    # page two first gets the price strips, so that they stand together
    for i, w, h in price:
        r = pages[1].put(w + PAD, h + PAD)
        if not r: return None
        at[i] = [1, r[0] + PAD // 2, r[1] + PAD // 2]; sz[i] = [w, h]
    for i, (w, h, px) in S.items():
        if i.startswith('mag'):
            hh = round(px * h / w); r = pages[1].put(px + 12, hh + 12); at['sign:' + i] = [1, r[0] + 6, r[1] + 6]; sz['sign:' + i] = [px, hh]
    pool = MODE[0] >= len(KEYS); key = KEYS[MODE[0] % len(KEYS)]; j = lambda t: key(t) * JIT.get(t[0], 1)
    for grp in ((0, 1, 2) if not pool else (9,)):
        for i, w, h, g_ in sorted([t for t in items if pool or t[3] == grp], key=j):
            for n in ((0, 1) if not pool or g_ < 2 else (1, 0)):
                r = pages[n].put(w + 2 * PAD, h + 2 * PAD)
                if r: at[i] = [n, r[0] + PAD, r[1] + PAD]; sz[i] = [w, h]; break
            else: return None
    return sz, at
if __name__ == '__main__':
    for p in cat:
        if p['id'] in panels and p['sp']: print(p['id'], p['sp'], panels[p['id']]) if '-v' in sys.argv else None
    kk, best = 0, None
    for m in range(int(os.environ.get('TRIES', 80))):
        random.seed(m); MODE[0] = m % (2 * len(KEYS)); JIT.clear(); JIT.update({p['id']: random.uniform(.8, 1.25) for p in cat} if m >= 2 * len(KEYS) else {}); K = max(2300, kk * 1.012)
        while True:
            r = attempt(K)
            if not r: break
            best = r; kk = K; mm = m; K *= 1.012
    print('order', mm)
    sz, at = best; print('K', round(kk), 'products', sum(1 for k in sz if ':' not in k))
    pg = Page(2048); SC = .765; it = sorted(((i, int(round(px * SC / 2) * 2), max(24, round(px * SC * h / w / 2) * 2)) for i, (w, h, px) in S.items() if not i.startswith('mag')), key=lambda t: -max(t[1], t[2])); ar = 0
    for i, w, h in it:
        r = pg.put(w + 8, h + 8); ar += (w + 8) * (h + 8)
        if not r: print('signs full at', i, ar / 2048 ** 2, sum((w + 8) * (h + 8) for _, w, h in it) / 2048 ** 2); sys.exit(1)
        at['sign:' + i] = [2, r[0] + 4, r[1] + 4]; sz['sign:' + i] = [w, h]
    print('signs fill', round(ar / 2048 ** 2, 2)); json.dump({'size': sz, 'at': at}, open(OUT + '/layout.json', 'w'))
