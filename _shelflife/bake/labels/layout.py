# places every picture on the pages. python3 layout.py -> layout.json { split, pages, size: {KEY: [w, h]}, at: {KEY: [page, x, y]} } in pixels, y down
# each product gets two pictures: ID~a the front (u 0 .. .5, box family 0 .. .4) and ID~b the rest at a lower resolution. SPLIT=0: one whole sheet, KEY = ID
import json, math, os, sys
from signs_list import S
OUT = os.environ.get('LAB', '/tmp/lab'); cat = json.load(open(OUT + '/cat.json')); PAD = 5; SPLIT = os.environ.get('SPLIT', '1') == '1'
PAGES = [0, 1, 3, 4] + ([5, 6][:int(os.environ.get('MORE', 0))])
PW, PH, PG = 104, 46, 3          # a price strip, and the gap round it
# how much people look at it
HERO = {'water': 1.3, 'watergal': 1.2, 'colacan': 1.25, 'cereal': 1.15, 'cerealk': 1.15, 'chips': 1.15, 'soup': 1.25, 'beanscan': 1.15, 'corncan': 1.1, 'tomcan': 1.1, 'milk': 1.1, 'ramen': 1.2, 'peanutbutter': 1.2, 'jam': 1.15, 'pizza': 1.1, 'coffee': 1.1, 'survivalbook': 1.3, 'chocolate': 1.15, 'macaroni': 1.1, 'matches': 1.2, 'batteryaa': 1.15, 'watertabs': 1.25, 'strawfilter': 1.2, 'soil': 1.05, 'magazine': 1.1, 'gardenbook': 1.1, 'cookbook': 1.1, 'novel': 1.15, 'novel2': 1.15, 'cards': 1.15, 'bucket': .7, 'cardboard': .5, 'jars': .7, 'airbed': .7, 'paperream': .7, 'papertowel': .75, 'toiletpaper': .75, 'diapers': .75, 'motoroil': .85, 'kittylitter': .85, 'dogfood': .9, 'charcoal': .9, 'extinguisher': .8}
TOPW = {'eggs': .8, 'brick': .6, 'wipesbox': .6, 'jarpack': .3, 'waterpack': .3, 'rollpack': .3, 'softpack': .3, 'boardgame': .7, 'airbedbox': .3, 'ream': .55, 'cardbox2': .2, 'canpack': .4}
DEPT = {'grocery': 1.12, 'dairy': 1.05, 'frozen': 1, 'baby': 1, 'health': 1.08, 'household': 1, 'books': 1.05, 'home': .72, 'clothes': .8, 'office': .82, 'hardware': .84, 'auto': .86, 'electronics': .88, 'toys': .88, 'garden': .95, 'kitchen': .85, 'camping': .9, 'pets': .92, 'made': .7}
kind = lambda p: p['shape'].split('_')[0]
def front_mm(p):  # the size of what u 0 .. split, v 0 .. 1 covers
    s = p['sp']
    if s['f'] == 'wrap': return s['c'] / 2, s['h']
    if s['f'] == 'box': return s['w'], max(s['h'] / .8, TOPW.get(p['shape'], TOPW.get(kind(p), .38)) * s['d'] / .2)
    return s['w'], s['h']
q = lambda v: max(16, int(round(v / 4) * 4))
def sizes(p, K):
    s = p['sp']; w, h = front_mm(p); base = p.get('base') or p['id']; hero = HERO.get(p['id'], HERO.get(base, 1)) * (.92 if p.get('base') else 1)
    if s.get('tag'):
        d = K * .62 * (max(w, 60) * max(h, 40) / 10000) ** -.2; d = min(d, 170 / w) if s.get('real') else 60 / w; a = (q(w * d), q(h * d))
        return ([(p['id'] + '~a', *a), (p['id'] + '~b', q(a[0] / 2), q(a[1] / 2))] if SPLIT else [(p['id'], a[0] * 2, a[1])])
    d = K * hero * (w * h / 10000) ** -.21
    d *= DEPT.get(p['dept'], 1)
    if not SPLIT:
        W, H = (w / .4, h) if s['f'] == 'box' else (w * 2, h); return [(p['id'], min(q(W * d), 1500), min(q(H * d), 1500))]
    a = (min(q(w * d), 1400), min(q(h * d), 1400)); e = d * (.55 if not p.get('base') else .42)
    b = (q(w * 1.5 * e), q(s['h'] / .8 * e)) if s['f'] == 'box' else (q(w * e), q(h * e)); return [(p['id'] + '~a', *a), (p['id'] + '~b', *b)]
class Page:
    def __init__(s, W, used=0): s.W = W; s.free = [(0, used, W, W - used)]
    def put(s, w, h):
        best = None
        for (x, y, fw, fh) in s.free:
            if w <= fw and h <= fh:
                k = (min(fw - w, fh - h), max(fw - w, fh - h), y, x)
                if best is None or k < best[0]: best = (k, x, y)
        if not best: return None
        _, x, y = best; new, keep = [], []
        for r in s.free:
            fx, fy, fw, fh = r
            if x >= fx + fw or x + w <= fx or y >= fy + fh or y + h <= fy: keep.append(r); continue
            if x > fx: new.append((fx, fy, x - fx, fh))
            if x + w < fx + fw: new.append((x + w, fy, fx + fw - x - w, fh))
            if y > fy: new.append((fx, fy, fw, y - fy))
            if y + h < fy + fh: new.append((fx, y + h, fw, fy + fh - y - h))
        new = [r for r in new if min(r[2], r[3]) >= 20]; inside = lambda r, t: r[0] >= t[0] and r[1] >= t[1] and r[0] + r[2] <= t[0] + t[2] and r[1] + r[3] <= t[1] + t[3]
        new = [r for i, r in enumerate(new) if not any(j != i and inside(r, t) and (r != t or j < i) for j, t in enumerate(new)) and not any(inside(r, t) for t in keep)]
        s.free = keep + new; return x, y
prods = [p for p in cat if p['sp']]; sale = [p['id'] for p in cat if p['dept'] != 'made']
def attempt(K):
    at, sz = {}, {}; per = 4096 // (PW + PG); rows = math.ceil(len(sale) / per); used = rows * (PH + PG); last = PAGES[-1]
    for k, i in enumerate(sale): at['price:' + i] = [last, (k % per) * (PW + PG) + 2, (k // per) * (PH + PG) + 2]; sz['price:' + i] = [PW, PH]
    pages = {n: Page(4096, used if n == last else 0) for n in PAGES}
    for i, (w, h, px) in S.items():
        if i.startswith('mag'): hh = round(px * h / w); r = pages[last].put(px + 12, hh + 12); at['sign:' + i] = [last, r[0] + 6, r[1] + 6]; sz['sign:' + i] = [px, hh]
    # the front and the rest may lie on different pages, so every picture is placed for itself, the biggest first, the next one on the emptiest page
    L = [r for p in prods for r in sizes(p, K)]; L.sort(key=lambda r: -max(r[1], r[2] * 1.2)); load = {n: used * 4096 if n == last else 0 for n in PAGES}
    for key, w, h in L:
        for n in sorted(PAGES, key=lambda n: load[n]):
            r = pages[n].put(w + 2 * PAD, h + 2 * PAD)
            if r: at[key] = [n, r[0] + PAD, r[1] + PAD]; sz[key] = [w, h]; load[n] += (w + 2 * PAD) * (h + 2 * PAD); break
        else: return None
    return sz, at, [round(load[n] / 4096 ** 2, 3) for n in PAGES]
if __name__ == '__main__':
    lo, hi, best = .5, 6, None
    for _ in range(8):
        K = (lo + hi) / 2; r = attempt(K)
        if r: best = r; lo = K
        else: hi = K
    sz, at, fill = best; print(f'pixels per mm on a front of 100 cm2: {lo:.2f}; products {len(prods)}, fill {fill}')
    SC = float(os.environ.get('SC', .765))
    while True:
        it = sorted(((i, int(round(px * SC / 2) * 2), max(24, round(px * SC * h / w / 2) * 2)) for i, (w, h, px) in S.items() if not i.startswith('mag')), key=lambda t: -max(t[1], t[2])); pg = Page(2048); ok = 1
        for i, w, h in it:
            r = pg.put(w + 8, h + 8)
            if not r: ok = 0; break
            at['sign:' + i] = [2, r[0] + 4, r[1] + 4]; sz['sign:' + i] = [w, h]
        if ok: break
        SC *= .985
    print('signs at', round(SC, 3)); json.dump({'split': SPLIT, 'pages': max(PAGES) + 1, 'size': sz, 'at': at}, open(OUT + '/layout.json', 'w'))
