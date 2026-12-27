"""Cans, bottles, jars, jugs, cartons, bags: everything that is mostly a pack."""
from meshes_parts import *
import json
CATP = {p['id']: p for p in json.load(open('/tmp/cat.json'))}
# ---------- cans ----------
CANFOOD = dict(beanscan=C1, corncan=C1, tomcan=C1, soup=C3, fruitcan=C1, tuna=CARD, catfood=CARD, coffee=C1, nuts=CARD)
def tab(L, r, y, part=1):
    """ring pull"""
    if L: return M()
    o = ell(.42, .62, 12); i = ell(.26, .26, 8, 0, .22); m = plate([o * V(1, 1), i], .09, .03, METAL, crease=35).rx(-90); m.mv(0, .1, .25); m += lathe(fil([(0, .16), (.17, .16, .05), (.17, 0)], 1)[::-1] * V(1, 1), 8, METAL).mv(0, 0, -.12); k = r / 3.2; return m.sc(k * 1.45, 1.2, k * 1.45).mv(0, y + .02, r * .08).set(part=part)
@shape('can', 'wrap', per=['beanscan', 'corncan', 'tomcan', 'soup', 'fruitcan', 'colacan'])
def can(w, h, d, L, pid=None):
    r = w / 2; s = q3(L, 36, 22, 12); m = M()
    if pid == 'colacan':
        rn = r * .82
        if L == 2: return lathe([(0, 0), (r * .8, 0), (r, h * .06), (r, h * .9), (rn, h), (0, h * .99)], s, METAL, label=(h * .06, h * .9))
        p = fil([(0, .9), (r * .62, .55, .3), (r * .74, 0, .12), (r * .8, 0, .1), (r, 1.0, .5), (r, h - 1.45, .8), (rn, h - .35, .3), (rn - .02, h, .06), (rn - .16, h, .06), (rn - .3, h - .55, .15), (rn - .55, h - .42, .1), (0, h - .4)], q3(L, 2, 1, 0)); m = lathe(p, s, METAL, label=(1.05, h - 1.3), crease=50)
        t = tab(L, r, h - .42, 1); m += t
        if L == 0: m += lathe([(0, 0), (.62, 0)], 12, RUB, crease=20).sc(1, 1, .8).mv(0, h - .39, .95).rx(0).set(part=2).lin(np.diag([1, -1, 1]), (0, 2 * h - .78, 0)) if False else plate([ell(.62, .5, 12)], .02, 0, RUB, back=False).rx(-90).mv(0, h - .385, 1.05).set(part=2); m += plate([ell(.78, .66, 14), ell(.7, .58, 14)], .03, 0, METAL, back=False).rx(-90).mv(0, h - .39, 1.05)
        return m
    if L == 2: return lathe([(0, 0), (r, 0), (r, h), (0, h)], s, METAL, label=(h * .05, h * .95))
    e = r * .955; y0, y1 = h * .05, h * .95; p = [(0, .25), (r * .82, .25), (r * .86, .06), (r - .12, 0, .05), (r, .08, .05), (r, .34, .06), (e, y0)]
    p += [(e, y0 + (y1 - y0) * k) for k in ()] + [(e, y1), (r, h - .34, .06), (r, h - .05, .06), (r - .14, h, .05), (r - .24, h - .1), (r - .28, h - .42)]
    b = fil(p, 1 if L else 2); m += lathe(b, s, METAL, label=(y0, y1), crease=45)
    y = h - .42; R = r - .28; m += lathe(fil([(R, y), (R - .12, y - .02), (R * .86, y + .07, .04), (R * .8, y, .04), (R * .55, y, .03), (R * .5, y + .05, .03), (0, y + .05)], 1), s, METAL, part=1, crease=60); m += tab(L, r, y + .06)
    if L == 0: m += lathe([(R, y), (R, h * .5)], 24, METAL, part=2, crease=80); m += lumps(R, R, h - 1.6, .22, 1.1, CANFOOD.get(pid, C1), L, 5)
    if L == 0 and pid in ('beanscan', 'corncan', 'tomcan', 'fruitcan'):
        g = rng(7); n = {'beanscan': 34, 'corncan': 46, 'tomcan': 16, 'fruitcan': 11}[pid]; e = {'beanscan': (.62, .42, .42), 'corncan': (.42, .36, .4), 'tomcan': (.85, .6, .7), 'fruitcan': (2., .5, .9)}[pid]
        for i in range(n): q = sqrt((i + .5) / n) * (R - max(e)); a = i * 2.4; m += ball(e, 6, 4, C1, part=2, ao=.75 + .25 * g.random()).rx(g.normal() * 20).ry(g.random() * 360).mv(q * cos(a), h - 1.55 + g.random() * .3, q * sin(a))
    return m
@shape('canwide', 'wrap', per=['coffee', 'nuts'])
def canwide(w, h, d, L, pid=None):
    r = w / 2; s = q3(L, 40, 22, 12)
    if L == 2: return lathe([(0, 0), (r * .98, 0), (r * .98, h * .9), (r, h * .9), (r, h), (0, h)], s, C2, label=(h * .03, h * .89))
    e = r * .985; m = lathe(fil([(0, .3), (r * .85, .3), (r * .9, 0, .1), (r, 0, .1), (r, .4, .1), (e, h * .045), (e, h * .905), (e - .25, h * .905)], 1), s, METAL, label=(h * .045, h * .905), crease=45)
    y = h * .9; m += lathe(fil([(r * .99, y), (r, y + .05), (r, h - .25, .1), (r - .3, h, .12), (r - .8, h, .1), (r - 1.1, h - .3, .1), (0, h - .3)], 2 if L == 0 else 1), s, C3, part=1, crease=40)
    if L == 0: m += lathe([(e - .25, y), (e - .3, h * .4)], 32, METAL, part=2, crease=80); m += lumps(e - .3, e - .3, h * .78, .35, 1.3 if pid == 'nuts' else 3., CARD if pid == 'nuts' else SOIL, L, 4)
    return m
@shape('canflat', 'wrap', per=['tuna', 'catfood'])
def canflat(w, h, d, L, pid=None):
    m = can(w, h, d, L, 'tuna')
    return m
@shape('canrect', 'box')
def canrect(w, h, d, L, pid=None):
    if L == 2: return gbox(w, h, d, 0, (1, 1, 1), 0)
    R = min(w, d) * .24; nc = q3(L, 4, 2, 1); rim = .35
    def ring(o, y): p, u = rr(w - 2 * o, d - 2 * o, R, nc, True); return np.stack([p[:, 0], np.full(len(p), y), p[:, 1]], 1), u
    rows = [ring(o, y)[0] for o, y in ((.25, .15), (.12, 0), (0, .08), (0, rim), (.14, rim + .1), (.14, h - rim - .1), (0, h - rim), (0, h - .06), (.12, h), (.24, h - .1), (.3, h - .4))]; m = loft([(None, r) for r in rows], None, METAL, cap0=True, crease=45)
    Q, T, uv = boxuv(rows and np.vstack([rows[4], rows[5]]), gridT(2, len(rows[4])), w - .28, h, d - .28); b = M().add(Q, T, uv, LABEL, crease=40); c = m.c[0]; n = len(rows[0]); drop = np.arange(4 * (n - 1) * 2, 5 * (n - 1) * 2); 
    m.c[0] = {**c, 'T': np.delete(c['T'], drop, 0), 'mat': np.delete(c['mat'], drop), 'part': np.delete(c['part'], drop)}; m += b
    t = capf(rows[-1] * V(1, 1, 1), True, METAL, part=1); m += t; m += tab(L, 2.6, h - .4)
    if L == 0: m += lumps(w / 2 - .35, d / 2 - .35, h - 1.2, .12, 2, C1 if False else CARD, L, 2, rect=True)
    return m
# ---------- bottles ----------
def bottlebody(p, s, h, lab, mat, L, **kw): return lathe(p, s, mat, label=(lab[0] * h, lab[1] * h), crease=50, **kw)
@shape('bottle', 'wrap')
def bottle(w, h, d, L, pid=None):
    r = w / 2; s = q3(L, 32, 22, 12); hc = 1.35; rn = 1.25; yt = h - hc; lab = (.36, .66)
    if L == 2: return lathe([(0, 0), (r, 0), (r, h * .74), (rn, h * .92), (rn, h), (0, h)], s, CLEAR, label=(lab[0] * h, lab[1] * h), mats=lambda a, y, i: C1 if y > h * .92 else CLEAR)
    p = [(0, .7), (r * .55, .25), (r * .8, 0, .2), (r, .7, .5)]
    if L == 0:
        for k in range(4): y = 1.4 + k * 1.45; p += [(r, y, .3), (r * .945, y + .5, .3), (r, y + 1., .3)]
        p = [q for q in p if q[1] < h * .345]
    p += [(r, h * .345, .2), (r * .975, h * .355), (r * .975, h * .665), (r, h * .675, .2)]
    if L == 0: p += [(r, h * .7, .3), (r * .95, h * .72, .3), (r, h * .745, .3)]
    p += [(r * .97, h * .77, .8), (rn * 1.5, h * .875, 1.0), (rn * 1.05, h * .905, .4), (rn * 1.05, yt - .4)]
    m = bottlebody(fil(p, 2 if L == 0 else 1), s, h, (.355, .665), CLEAR, L)
    if L == 0: m += lathe(fil([(rn, yt - .75), (rn * 1.32, yt - .7, .05), (rn * 1.32, yt - .5, .05), (rn, yt - .45)], 1), 20, CLEAR)
    m += neck(rn * .92, yt - .4, h - .15, L, CLEAR); m += cap(rn * 1.12, hc, L, C1, yt - .05, 24); m.liq = (.4, h * .9); return m
@shape('bottlewide', 'wrap')
def bottlewide(w, h, d, L, pid=None):
    r = w / 2; s = q3(L, 32, 22, 12); rn = 1.9; hc = 1.7; yt = h - hc
    if L == 2: return lathe([(0, 0), (r, 0), (r, h * .74), (rn, h * .92), (rn, h), (0, h)], s, CLEAR, label=(h * .2, h * .68), mats=lambda a, y, i: C2 if y > h * .92 else CLEAR)
    p = fil([(0, .6), (r * .6, .3), (r * .85, 0, .2), (r, .8, .5), (r, h * .13, .3), (r * .93, h * .155, .4), (r, h * .185, .3), (r * .97, h * .2), (r * .97, h * .68), (r, h * .695, .3), (r * .9, h * .73, .5), (r * .98, h * .775, .6), (rn * 1.2, h * .88, 1.), (rn * 1.05, h * .9, .2), (rn, yt)], q3(L, 3, 1, 0)); m = lathe(p, s, CLEAR, label=(h * .2, h * .68), crease=55)
    if L == 0: m.warp(lambda P: P * np.where((P[:, 1:2] < h * .19) | (P[:, 1:2] > h * .69) & (P[:, 1:2] < h * .8), 1 - .035 * np.maximum(0, np.cos(8 * np.arctan2(P[:, :1], P[:, 2:]))) ** 2, 1) * V(1, 0, 1) + P * V(0, 1, 0))
    m += neck(rn * .95, yt - .3, h - .15, L, CLEAR); m += cap(rn * 1.12, hc, L, C2, yt, 30); m.liq = (.4, h * .9); return m
@shape('bottlebig', 'wrap')
def bottlebig(w, h, d, L, pid=None):
    r = w / 2; s = q3(L, 32, 22, 12); rn = 1.5; hc = 2; yt = h - hc
    if L == 2: return lathe([(0, 0), (r, 0), (r, h * .72), (rn, h * .92), (rn, h), (0, h)], s, CLEAR, label=(h * .15, h * .57), mats=lambda a, y, i: C2 if y > h * .92 else CLEAR)
    m = lathe(fil([(0, .8), (r * .6, .3), (r * .86, 0, .3), (r, 1.2, .8), (r, h * .13, .2), (r * .975, h * .145), (r * .975, h * .575), (r, h * .59, .3), (r * .86, h * .665, 1.), (r * .93, h * .73, 1.), (rn * 1.25, h * .88, 1.4), (rn, yt - .2, .2), (rn, yt)], q3(L, 3, 1, 0)), s, CLEAR, label=(h * .145, h * .575), crease=55)
    m += neck(rn * .92, yt - .2, h - .2, L, CLEAR); m += cap(rn * 1.15, hc, L, C2, yt, 28); m.liq = (.4, h * .88); return m
@shape('bottlesmall', 'wrap')
def bottlesmall(w, h, d, L, pid=None):
    r = w / 2; s = q3(L, 28, 18, 10); rn = .95; hc = 2.1; yt = h - hc
    if L == 2: return lathe([(0, 0), (r, 0), (r, h * .56), (rn, h * .72), (rn, h), (0, h)], s, CLEAR, label=(h * .09, h * .51), mats=lambda a, y, i: C3 if y > h * .87 else CLEAR)
    m = lathe(fil([(0, .5), (r * .7, .2), (r * .92, 0, .2), (r, .7, .3), (r * .985, h * .09), (r * .985, h * .51), (r, h * .55, .6), (rn * 1.3, h * .66, 1.3), (rn, h * .74, .8), (rn, yt - .3), (rn * 1.2, yt - .2, .05), (rn * 1.2, yt - .02, .05), (rn, yt)], q3(L, 3, 1, 0)), s, CLEAR, label=(h * .09, h * .51), crease=50)
    m += neck(rn, yt, h - .3, L, CLEAR); m += cap(rn * 1.3, hc, L, C3, yt, 22, tamper=False); m.liq = (.4, h * .72); return m
def ovalbottle(w, h, d, L, lab, top, neckr, mat=C1, e=3., shoulder=.8, waist=0, lay=None, n=None):
    s = n or q3(L, 32, 22, 12); ys = q3(L, [0, .012, .04, lab[0], .3, .45, lab[1], shoulder, shoulder + (top - shoulder) * .35, shoulder + (top - shoulder) * .7, shoulder + (top - shoulder) * .92, top], [0, .03, lab[0], lab[1], shoulder, shoulder + (top - shoulder) * .6, top], [0, lab[0], lab[1], shoulder, top]); ys = sorted(set(ys)); R = []; u = None
    for t in ys:
        k = 1.; f = 0
        if t < .04: k = .93 + .07 * sqrt(min(1, t / .04))
        if t > shoulder: f = (t - shoulder) / (top - shoulder); f = 1 - sqrt(max(0, 1 - f * f)); k = 1
        ww = lerp(w * k, 2 * neckr, f); dd = lerp(d * k, 2 * neckr, f); wv = 1 - waist * exp_(t, (lab[0] + lab[1]) / 2, .2); p, uu = sq(ww * wv, dd, s, lerp(e, 2, f)); u = uu if u is None else u; R.append((t * h, p))
    return loft(R, u, mat, label=(lab[0] * h, lab[1] * h), cap0=True, cap1=L == 2, crease=55, lay=lay)
def exp_(t, c, s): return math.exp(-((t - c) / s) ** 2)
@shape('bottlesqueeze', 'wrap', per=['honey', 'popcorn', 'dishsoap'])
def bottlesqueeze(w, h, d, L, pid=None):
    mat = C1 if pid != 'popcorn' else C3; hc = 3. if pid != 'popcorn' else 2.2; rn = min(w, d) * (.3 if pid != 'popcorn' else .4); top = 1 - (hc + .2) / h; m = ovalbottle(w, h, d, L, (.14, .64), top, rn, mat, 2.4 if pid != 'popcorn' else 2.6, .7, .05 if pid == 'dishsoap' else 0); [c.update(lay='grain', tile=9.) for c in m.c if pid == 'popcorn' and c['uv'] is None]; yt = top * h
    cm = C3 if pid == 'honey' else WHITE if pid == 'dishsoap' else C1
    if L == 2: return m + 0 if False else merge(m, cyl(rn * 1.1, hc, 6, cm, y=yt, part=1))
    m += neck(rn * .9, yt - .1, yt + 1.1, L, mat)
    if pid == 'popcorn': m += cap(rn * 1.15, hc, L, cm, yt, 34, tamper=False)
    else: m += lathe(fil([(rn * 1.05, yt), (rn * 1.25, yt + .1, .1), (rn * 1.25, yt + 1.1, .2), (rn * .8, yt + 1.5, .2), (rn * .42, yt + 2.3, .2), (rn * .42, h - .1, .1), (rn * .3, h), (0, h)], 2 if L == 0 else 1), q3(L, 28, 18, 10), cm, part=1, crease=35)
    m.liq = (.3, h * .72); return m
@shape('bottleflat', 'wrap')
def bottleflat(w, h, d, L, pid=None):
    hc = 2.4; rn = min(w, d) * .3; top = 1 - (hc + .15) / h; m = ovalbottle(w, h, d, L, (.1, .72), top, rn, C1, 3.4, .76); yt = top * h; m += neck(rn * .8, yt - .1, yt + 1.4, L, C1)
    if L == 2: return merge(m, cyl(rn * 1.1, hc, 6, C3, y=yt, part=1))
    m += lathe(fil([(rn, yt + .05), (rn * 1.16, yt + .1, .06), (rn * 1.16, h - .15, .15), (rn * .3, h, .1), (0, h)], 2 if L == 0 else 1), q3(L, 30, 22, 12), C3, part=1, crease=40)
    if L == 0: m += lathe([(rn * 1.17, h - .95), (rn * 1.17, h - .87)], 30, C3, part=1, ao=.35); m += plate([rr2(rn * .7, .3, .1)], .3, .08, C3).mv(0, h - .8, rn * 1.2).set(part=1)
    m.liq = (.2, h * .75); return m
def rr2(w, h, r, n=2, cx=0, cy=0): p, _ = rr(w, h, r, n, False); q = p[:-1] * V(1, -1); q = np.stack([q[:, 0] + cx, q[:, 1] + cy], 1); return q[::-1] if area2(q) < 0 else q
@shape('bottlepump', 'wrap')
def bottlepump(w, h, d, L, pid=None):
    top = .66; m = ovalbottle(w, h, d, L, (.08, .56), top, 1.5, CLEAR, 2.8, .58); yt = top * h
    if L == 2: return merge(m, cyl(1.5, h * .1, 6, WHITE, y=yt, part=1), rbox(1.6, h * .08, d * .9, .01, 0, WHITE, y=h * .92, part=1).mv(0, 0, .8))
    m += neck(1.3, yt - .1, yt + 1., L, CLEAR); m += cap(1.65, 1.6, L, WHITE, yt, 26, tamper=False); s = q3(L, 14, 6, 4); m += lathe(fil([(.9, yt + 1.6), (.9, yt + 2.3, .2), (.42, yt + 2.5, .1), (.42, h - 1.4), (.85, h - 1.35, .1), (.95, h - .2, .2), (0, h)], 1), s, WHITE, part=1, crease=40)
    m += sweep(spline([(0, h - .65, .5), (0, h - .6, 1.6), (0, h - .75, 2.5), (0, h - 1.35, d / 2 + .15)], q3(L, 8, 3, 2)), (.36, np.linspace(.62, .34, q3(L, 9, 4, 3))), q3(L, 10, 5, 4), WHITE, part=1, crease=50); m.liq = (.2, h * .55); return m
@shape('spraybottle', 'wrap')
def spraybottle(w, h, d, L, pid=None):
    bw = w * .86; top = .66; m = ovalbottle(bw, h, d, L, (.09, .51), top, 1.25, CLEAR, 2.4, .5); yt = top * h; m.mv(-(w - bw) / 2 + .2)
    x0 = -(w - bw) / 2 + .2
    if L == 2: m += rbox(bw * .8, h * .2, d * .4, .01, 0, C2, y=h * .8, part=1).mv(x0 + .8); m += rbox(2, h * .16, 2, .01, 0, C2, y=yt, part=1).mv(x0); return m
    m += neck(1.1, yt - .1, yt + 1., L, CLEAR).mv(x0); m += cap(1.6, 1.9, L, WHITE, yt, 24, tamper=False).mv(x0)
    out = fil([(-2.4, 0, .4), (-.9, 0, .5), (-.8, -1.2), (.9, -1.2), (1., .2, .5), (3.7, .5, .3), (3.9, 2.4, .5), (-1.6, 3.2, .9), (-3.2, 2.2, .8)], q3(L, 3, 1, 0), True); m += plate([out], 2.2, .45, C2, 2 if L == 0 else 1, crease=50, part=1).mv(x0 + .1, h - 3.25, 0); m += lathe(fil([(1.45, yt + 1.8), (1.4, yt + 2.2, .2), (1.05, yt + 2.6, .3), (1.05, h - 3.2)], 2 if L == 0 else 1), q3(L, 20, 8, 5), C2, part=1).mv(x0)
    nz = w / 2 - .02; m += lathe(fil([(0, 0), (.75, 0, .1), (.75, 1., .15), (.3, 1.05), (.3, .8), (0, .8)], 1), q3(L, 12, 6, 4), WHITE, part=1).rz(-90).mv(nz - 1.05, h - 1.75, 0)
    m += sweep(spline([(x0 + 2.4, h - 2.9, 0), (x0 + 3.1, h - 4., 0), (x0 + 2.9, h - 5.4, 0), (x0 + 3.5, h - 6.9, 0)], q3(L, 8, 3, 2)), (.28, .75), q3(L, 10, 5, 4), WHITE, part=1); m.liq = (.2, h * .5); return m
@shape('aerosol', 'wrap')
def aerosol(w, h, d, L, pid=None):
    r = w / 2; s = q3(L, 32, 22, 12); y1 = h * .8
    if L == 2: return lathe([(0, 0), (r, 0), (r, y1), (r * .92, y1 + .5), (r * .92, h), (0, h)], s, C3, label=(h * .05, h * .79), mats=lambda a, y, i: C3)
    m = lathe(fil([(0, .5), (r * .75, .4), (r * .86, 0, .08), (r, .08, .08), (r, .4, .08), (r * .98, h * .05), (r * .98, h * .79), (r, y1 - .1, .1), (r * .97, y1 + .15, .1), (r * .72, y1 + 1.1, .5), (.95, y1 + 1.45), (.95, y1 + 1.7), (0, y1 + 1.7)], 2 if L == 0 else 1), s, METAL, label=(h * .05, h * .79), crease=45)
    m += lathe(fil([(r * .9, y1 + .2), (r * .93, y1 + .3), (r * .92, h - .3, .3), (r * .8, h, .2), (0, h - .05)], 2 if L == 0 else 1), s, C3, part=1, crease=40)
    if L == 0: m += lathe(fil([(.25, y1 + 1.6), (.25, y1 + 2.1), (.6, y1 + 2.1, .05), (.6, y1 + 3., .1), (0, y1 + 3.05)], 1), 12, WHITE); m += plate([ell(.16, .16, 8)], .05, 0, RUB).mv(0, y1 + 2.65, .6)
    return m
@shape('pillbottle', 'wrap')
def pillbottle(w, h, d, L, pid=None):
    r = w / 2; hc = h * .22; yt = h - hc; s = q3(L, 32, 22, 12)
    if L == 2: return lathe([(0, 0), (r * .95, 0), (r * .95, yt), (r, yt), (r, h), (0, h)], s, WHITE, label=(h * .08, h * .68))
    m = lathe(fil([(0, .3), (r * .8, .2), (r * .88, 0, .15), (r * .96, .4, .3), (r * .96, h * .08), (r * .96, h * .68), (r * .94, h * .72, .4), (r * .78, yt + .1, .3)], 2 if L == 0 else 1), s, WHITE, label=(h * .08, h * .68), crease=50); m += neck(r * .76, yt - .1, h - .4, L, WHITE); m += cap(r, hc, L, WHITE, yt, 44, tamper=False)
    if L == 0: m += lumps(r * .6, r * .6, h - 1.5, .5, .9, C1, L, 3)
    return m
@shape('stick', 'wrap')
def stick(w, h, d, L, pid=None):
    m = ovalbottle(w, h * .7, d, L, (.17, .91), 1., min(w, d) * .5 * .98, C1, 2.3, .98); m = M(); s = q3(L, 28, 18, 10); P = lambda k: sq(w * k, d * k, s, 2.3)
    u = P(1)[1]; y1 = h * .7; R = [(0, P(.94)[0]), (.15, P(.99)[0]), (h * .15, P(.99)[0]), (h * .67, P(.99)[0]), (y1, P(.99)[0]), (y1, P(.9)[0]), (y1 + .5, P(.9)[0])] if L < 2 else [(0, P(1)[0]), (h * .15, P(1)[0]), (h * .67, P(1)[0]), (h, P(1)[0])]
    m += loft(R, u, C1, label=(h * .15, h * .67), cap0=True, cap1=True, crease=45)
    if L < 2: m += loft([(y1 + .03, P(.985)[0]), (y1 + .08, P(1)[0]), (h - .5, P(.98)[0]), (h - .12, P(.9)[0]), (h, P(.7)[0])], u, C3, cap1=True, part=1, crease=50); m += loft([(y1 + .5, P(.78)[0]), (y1 + 1.4, P(.76)[0]), (y1 + 1.9, P(.6)[0]), (y1 + 2.1, P(.2)[0])], u, WHITE, cap1=True, part=2, crease=70)
    return m
# ---------- jars, tubs, cups ----------
JARIN = dict(peanutbutter=CARD, jam=C1, jelly=C3)
@shape('jar', 'wrap', per=['peanutbutter', 'jam', 'jelly'])
def jar(w, h, d, L, pid=None):
    r = w / 2; hc = 1.9; yt = h - hc; s = q3(L, 36, 22, 12); lab = (h * .12, h * .67); fm = {'peanutbutter': C1, 'jam': C1, 'jelly': C3}.get(pid, C1); rc = r * .9
    if L == 2: return lathe([(0, 0), (r, 0), (r, yt - .8), (rc, yt), (rc, h), (0, h)], s, CLEAR, label=lab, mats=lambda a, y, i: (WHITE if pid == 'jelly' else C3 if pid != 'jam' else C2) if y > yt else fm)
    m = lathe(fil([(0, .35), (r * .7, .3), (r * .85, 0, .2), (r, .9, .6), (r, h * .11, .1), (r * .98, h * .12), (r * .98, h * .67), (r, h * .68, .1), (r, max(yt - 1.5, h * .7), .9), (rc * .93, yt - .1, .3), (rc * .93, yt)], q3(L, 3, 1, 0)), s, CLEAR, label=lab, crease=50); m += neck(rc * .86, yt - .1, h - .25, L, CLEAR, inside=False); m += lathe([(rc * .72, h - .26), (rc * .72, h - 2.6)], q3(L, 24, 8, 5), CLEAR, part=2, crease=80); m += cap(rc, hc, L, WHITE if pid == 'jelly' else C3 if pid != 'jam' else C2, yt, 48, tamper=False, dome=.05)
    if L == 0: m += lumps(rc * .78, rc * .78, h - 2.2, .15, 2.2, fm, L, 6)
    m.liq = (.4, h * .8); return m
def knurl(r, y0, y1, n, mat, part): return M()
@shape('jarclear', 'wrap', lim0=2300, lim1=700)
def jarclear(w, h, d, L, pid=None):
    r = w / 2; hc = 1.8; yt = h - hc; s = q3(L, 36, 22, 12); rc = r * .84; lab = (h * .27, h * .63)
    if L == 2: return lathe([(0, 0), (r, 0), (r, yt - 1), (rc, yt), (rc, h), (0, h)], s, CLEAR, label=lab, mats=lambda a, y, i: C3 if y > yt else CLEAR)
    m = lathe(fil([(0, .6), (r * .7, .4), (r * .84, 0, .2), (r * .97, .8, .5), (r, h * .15, .5), (r * .99, h * .27), (r * .99, h * .63), (r, h * .7, .8), (rc * .93, yt - .3, .7), (rc * .93, yt)], q3(L, 3, 1, 0)), s, CLEAR, label=None if L == 9 else lab, crease=60); m += neck(rc * .92, yt - .1, h - .15, L, CLEAR, inside=False); m += lathe([(rc * .78, h - .15), (rc * .78, yt), (r * .9, yt - 2), (r * .92, 1.2), (0, .9)], s, CLEAR, part=2, crease=70)
    m += lathe(fil([(rc, yt), (rc * 1.04, yt + .05), (rc * 1.02, yt + .3), (rc, yt + .5), (rc * 1.03, yt + .7), (rc, yt + .9), (rc, h - .1, .1), (rc - .25, h, .1), (rc * .8, h, .05), (rc * .78, h - .08)], 1), s, C3, part=1, crease=35); m += lathe(fil([(rc * .8, h - .1), (rc * .62, h - .04, .03), (rc * .56, h - .1, .03), (0, h - .02)], 1), s, METAL, part=1, crease=50); m.liq = (.5, h * .82); return m
@shape('candlejar', 'wrap')
def candlejar(w, h, d, L, pid=None):
    r = w / 2; s = q3(L, 36, 22, 12); lab = (h * .2, h * .7); wy = h * .8
    if L == 2: m = lathe([(0, 0), (r, 0), (r, h), (0, h * .8)], s, C1, label=lab, mats=lambda a, y, i: C1); m.flame = (0, h * .85, 0); return m
    m = lathe(fil([(0, .6), (r * .85, .5), (r * .92, 0, .2), (r, .5, .4), (r * .995, h * .2), (r * .995, h * .7), (r * .996, wy), (r, h - .1, .1), (r - .3, h, .1), (r - .36, h - .3), (r - .38, wy)], q3(L, 3, 1, 0)), s, CLEAR, label=lab, crease=50); m += lathe([(0, .7), (r * .88, .7), (r - .42, 1.3), (r - .42, wy), (r * .7, wy - .1), (.6, wy - .12), (0, wy - .18)], s, C1, crease=50, part=8); m += sweep([(0, wy - .2, 0), (0, wy + .5, 0), (.08, wy + 1.1, .05)], .09, 6, CARD); m += lathe(fil([(r * 1., h * .97), (r * 1.0, h), (r * .99, h + .35, .1), (r * .8, h + .45, .1), (0, h + .4)], 1), s, WOOD, part=1, crease=40) if False else M(); m.flame = (.08, wy + 1.15, .05); return m
@shape('tub', 'wrap')
def tub(w, h, d, L, pid=None, content=WHITE):
    r = w / 2; s = q3(L, 40, 22, 12); b = r * .8; yl = h * .91; R = r * .96; at = lambda t: lerp(b, R * .985, t); lab = (h * .06, h * .84)
    if L == 2: return lathe([(0, 0), (b, 0), (at(.92), h * .9), (r, h * .9), (r, h), (0, h)], s, C1, label=lab)
    m = lathe(fil([(0, .3), (b * .88, .25), (b * .92, 0, .1), (b, .15, .1), (at(.06), h * .06), (at(.85), h * .84), (at(.87), h * .86), (R, h * .87, .05), (R, yl, .05), (R - .25, yl)], 2 if L == 0 else 1), s, WHITE, label=lab, crease=50); m += lathe(fil([(r * .985, h * .9), (r, h * .905), (r, h - .15, .12), (r - .25, h, .1), (r - .6, h, .1), (r - .8, h - .35, .1), (0, h - .3)], 2 if L == 0 else 1), s, C1, part=1, crease=40)
    if L == 0: m += lathe([(R - .25, yl), (R - .6, h * .5)], 36, WHITE, part=2, crease=80); m += lumps(R - .4, R - .4, h * .8, .2, 2.5, content, L, 3)
    return m
@shape('icecreamtub', 'wrap')
def icecreamtub(w, h, d, L, pid=None):
    n = q3(L, 32, 22, 12); P = lambda k: sq(w * k, d * k, n, 2.6); u = P(1)[1]; lab = (h * .07, h * .85)
    if L == 2: return loft([(0, P(.84)[0]), (h * .07, P(.86)[0]), (h * .85, P(.95)[0]), (h * .85, P(1)[0]), (h, P(1)[0])], u, C1, label=lab, cap0=True, cap1=True)
    m = loft([(.2, P(.76)[0]), (0, P(.8)[0]), (.1, P(.83)[0]), (h * .07, P(.85)[0]), (h * .85, P(.94)[0]), (h * .88, P(.95)[0]), (h * .9, P(.93)[0])], u, WHITE, label=lab, cap0=True, crease=50); m += loft([(h * .86, P(.98)[0]), (h * .865, P(1)[0]), (h - .2, P(1)[0]), (h, P(.975)[0]), (h, P(.93)[0]), (h - .3, P(.9)[0])], u, C1, cap1=True, part=1, crease=40)
    if L == 0: m += lathe([(1, h * .9), (.94, h * .55)], 32, WHITE, part=2).lin(np.diag([w * .46, 1, d * .46])); m += lumps(w * .455, d * .455, h * .78, .5, 3., C1, L, 3)
    return m
@shape('cup', 'wrap')
def cup(w, h, d, L, pid=None):
    r = w / 2; b = r * .7; s = q3(L, 36, 22, 12); lab = (h * .04, h * .94); at = lambda t: lerp(b, r * .95, t)
    if L == 2: return lathe([(0, 0), (b, 0), (at(.96), h * .96), (r, h * .96), (r, h), (0, h)], s, WHITE, label=lab)
    m = lathe(fil([(0, .5), (b * .9, .4), (b * .94, 0, .1), (b, .1, .1), (at(.04), h * .04), (at(.94), h * .94), (at(.95), h * .95), (r - .1, h * .95), (r, h * .97, .12), (r - .05, h - .05, .1), (r - .4, h - .02)], 2 if L == 0 else 1), s, WHITE, label=lab, crease=50); m += lathe([(r - .02, h - .06), (r * .85, h - .01), (0, h)], s, C1, part=1, crease=50)
    if L == 0: m += plate([rr2(1.4, 1.2, .5)], .03, 0, C1).rx(-80).mv(0, h - .12, r + .35).set(part=1); m += lathe([(r - .3, h - .02), (at(.5) - .2, h * .5)], 30, WHITE, part=2, crease=80); m += lumps(at(.62) - .3, at(.62) - .3, h * .62, .7, .8, C3, L, 5)
    return m
@shape('canister', 'wrap', per=['oats', 'salt'])
def canister(w, h, d, L, pid=None):
    r = w / 2; s = q3(L, 40, 22, 12); lab = (h * .035, h * .955)
    if L == 2: return lathe([(0, 0), (r, 0), (r, h), (0, h)], s, C1, label=lab)
    m = lathe(fil([(0, .5), (r * .93, .45), (r * .96, 0, .05), (r, 0, .08), (r, .3, .05), (r * .985, h * .035), (r * .985, h * .955), (r * .97, h * .958)], 1), s, CARD, label=lab, crease=40)
    if pid == 'salt': m += lathe(fil([(r * .985, h * .955), (r, h * .96), (r, h, .08), (r * .95, h, .05), (r * .93, h - .3), (0, h - .3)], 1), s, C1, crease=40); m += plate([rr2(1.6, 1.3, .2)], .12, .04, METAL).rx(-90).mv(0, h - .22, r * .45).set(part=1); m += plate([rr2(1.2, 1., .1)], .05, 0, RUB).rx(-90).mv(0, h - .27, r * .45).set(part=2); return m
    m += lathe(fil([(r * .99, h * .95), (r, h * .955), (r, h - .1, .15), (r - .35, h, .1), (r - .7, h - .25, .1), (0, h - .22)], 1), s, WHITE, part=1, crease=40)
    if L == 0: m += lathe([(r * .97, h * .958), (r * .95, h * .5)], 36, CARD, part=2, crease=80); m += lumps(r * .95, r * .95, h * .82, .25, .8, C3, L, 5, lay='grain')
    return m
# ---------- jugs ----------
def jugbody(w, h, d, L, lab, mat, nk, xn=0, handle='right', e=5., taper=.86, top=.9, rec=(.56, .86), depth=.34, clearm=False):
    """blow-moulded jug: printed lower body, waist beside the handle, neck at xn"""
    n = q3(L, 36, 22, 12); ts = q3(L, [0, .01, .03, .06, lab[0], .2, lab[1] - .02, lab[1], lab[1] + .02, rec[0], rec[0] + .03, rec[0] + .07, .7, .78, rec[1] - .06, rec[1] - .02, rec[1] + .01, top], [0, .03, lab[0], lab[1], rec[0], rec[0] + .06, rec[1] - .05, rec[1], top], [0, lab[0], lab[1], top]); ts = sorted(set(ts)); R = []; u0 = None
    for t in ts:
        k = 1 - .07 * (1 - sqrt(min(1, t / .045))) if t < .045 else 1.; f = np.clip((t - lab[1]) / (top - lab[1]), 0, 1); sh = 1 - (1 - taper * .5) * f ** 3.2
        ww, dd = w * k * lerp(1, sh, 1), d * k * lerp(1, 1 - .42 * f ** 3.2, 1); p, u = sq(ww, dd, n, lerp(e, 2.6, f)); u0 = u if u0 is None else u0; p = p.copy(); p[:, 0] += xn * f ** 2.2 * .8
        if rec and L < 2: q = sstep(rec[0], rec[0] + .07, t) * (1 - sstep(rec[1] - .08, rec[1], t)); lim = w * (.5 - depth); s_ = 1 if handle == 'right' else -1; x = p[:, 0] * s_; g = np.where(x > lim - 1, lim - 1 + (x - lim + 1) * .12, x); p[:, 0] = lerp(p[:, 0], g * s_, q)
        R.append((t * h, p))
    m = loft(R, u0, mat, label=(lab[0] * h, lab[1] * h), cap0=True, cap1=True, crease=60)
    return m
@shape('jug', 'wrap', per=['milk', 'bleach', 'detergent', 'motoroil', 'antifreeze', 'kittylitter'])
def jug(w, h, d, L, pid=None):
    big = pid in ('detergent', 'kittylitter'); lab = (.08, .54); hc = {'detergent': 3.6, 'kittylitter': 3.}.get(pid, 2.1); rn = {'detergent': 2.9, 'kittylitter': 3.6, 'milk': 1.9}.get(pid, 1.7); xn = 0 if pid == 'milk' else -w * .16; mat = WHITE if pid == 'milk' else C1; top = 1 - (hc + .5) / h
    m = jugbody(w, h, d, L, lab, mat, rn, xn, top=top, e=5 if pid != 'bleach' else 3.4, rec=(.57, top - .02), depth=.33 if not big else .3); xn *= .8; yt = top * h; cm = {'milk': C1, 'motoroil': C2, 'bleach': C1, 'detergent': C3}.get(pid, C2 if pid != 'antifreeze' else C1)
    if L == 2: return merge(m, cyl(rn * 1.1, hc + .5, 6, cm, y=yt, part=1).mv(xn))
    hr = min(d * .13, 1.55); hx = w / 2 - hr * 1.02; P = spline([(w * .18, h * (top - .07), 0), (w * .32, h * (top - .045), 0), (hx, h * (top - .13), 0), (hx + .02, h * .7, 0), (hx, h * .6, 0), (hx - .3, h * .52, 0)], q3(L, 14, 6, 3)); m += sweep(P, (hr, hr * 1.12), q3(L, 12, 6, 4), mat, caps=None, crease=80)
    m += lathe(fil([(rn * 1.5, yt - .6), (rn * 1.05, yt + .15, .4), (rn, yt + .5)], 2), q3(L, 24, 10, 6), mat, crease=60).mv(xn); m += neck(rn * .94, yt + .4, h - .25, L, mat).mv(xn); m += cap(rn * 1.14, hc, L, cm, h - hc, 36 if rn > 2.5 else 26, tamper=pid not in ('detergent',)).mv(xn); m.liq = (.4, h * .85); return m
@shape('jugclear', 'wrap')
def jugclear(w, h, d, L, pid=None):
    top = 1 - 2.6 / h; m = jugbody(w, h, d, L, (.14, .5), CLEAR, 1.7, 0, e=4.4, top=top, rec=(.54, top - .02), depth=.3); yt = top * h
    if L == 2: return merge(m, cyl(2, 2.6, 6, C2, y=yt, part=1))
    hr = 1.35; hx = w / 2 - hr; P = spline([(w * .1, h * (top - .06), 0), (w * .3, h * (top - .04), 0), (hx, h * (top - .13), 0), (hx, h * .68, 0), (hx, h * .58, 0), (hx - .4, h * .49, 0)], q3(L, 14, 6, 3)); m += sweep(P, (hr, hr * 1.1), q3(L, 12, 6, 4), CLEAR, caps=None, crease=80); m += lathe(fil([(2.4, yt - .6), (1.75, yt + .15, .4), (1.7, yt + .5)], 2), q3(L, 24, 10, 6), CLEAR, crease=60)
    if L == 0:
        for y in (h * .08, h * .105): m += ringband(w * 1.0, d * 1.0, 4.4, y, .3, .06, CLEAR)
    m += neck(1.6, yt + .4, h - .2, L, CLEAR); m += cap(1.95, 1.9, L, C2, h - 1.9, 26); m.liq = (.4, h * .86); return m
def ringband(w, d, e, y, hh, out, mat, n=36, **kw): P = lambda k: sq(w + 2 * k, d + 2 * k, n, e)[0]; return loft([(y - hh / 2, P(-.02)), (y - hh / 4, P(out)), (y + hh / 4, P(out)), (y + hh / 2, P(-.02))], None, mat, crease=80, **kw)
# ---------- cartons and boxes ----------
def boxfill(pid):
    def f(iw, id_, y):
        L = 0; m = M(); g = rng(3)
        if pid == 'matches':
            m += rbox(iw, .1, id_, .01, 0, CARD, y=y).set(part=2)
            for i in range(26): x = -iw / 2 + .3 + (iw - .6) * i / 25; m += rod((x, y + .35 + g.random() * .3, -id_ / 2 + .5), (x, y + .35 + g.random() * .3, id_ / 2 - .9), .11, 4, WOOD, part=2); m += rod((x, y + .45, id_ / 2 - .9), (x, y + .45, id_ / 2 - .5), .17, 5, C1, part=2)
            return m
        if pid in ('nails', 'screws'):
            m += lumps(iw / 2, id_ / 2, y, .35, .8, METAL, 0, 4, rect=True)
            for i in range(26): a = g.random() * pi; x, z = (g.random() - .5) * (iw - 3), (g.random() - .5) * (id_ - 2); l = 1.6; p = V(x, y + .3 + g.random() * .5, z); t = V(cos(a) * l, g.normal() * .3, sin(a) * l * .6); m += rod(p - t, p + t, .13, 5, METAL if pid == 'nails' else C1, part=2); m += rod(p + t, p + t * 1.05, .3, 7, METAL if pid == 'nails' else C1, part=2)
            return m
        if pid in ('cereal', 'cerealk', 'crackers', 'bakingsoda', 'butter', 'fishsticks'): return lumps(iw / 2 - .05, id_ / 2 - .05, y + 1, 1.2, 2.2, WHITE, 0, 5, rect=True)
        if pid in ('pasta',):
            for i in range(60): m += rod((-iw / 2 + .3 + (iw - .6) * (i % 15) / 14 + g.normal() * .06, y - 1, -id_ / 2 + .4 + (id_ - .8) * (i // 15) / 3), (-iw / 2 + .3 + (iw - .6) * (i % 15) / 14, y + 1.5 + g.random() * .6, -id_ / 2 + .4 + (id_ - .8) * (i // 15) / 3), .1, 4, C3, part=2)
            return m
        if pid in ('soapbar', 'granola', 'tea', 'bandage', 'stomach', 'bulb'):
            k = {'soapbar': 4, 'granola': 6, 'tea': 14, 'bandage': 16, 'stomach': 5, 'bulb': 2}[pid]
            for i in range(k): x = -iw / 2 + iw * (i + .5) / k; m += rbox(iw / k * .86, 2, id_ * .94, .12, 1, C3 if pid in ('soapbar', 'granola', 'stomach') else WHITE, y=y - .8 + g.random() * .3, part=2).mv(x)
            return m
        return lumps(iw / 2, id_ / 2, y + .3, .5, 3., C3 if pid in ('trashbags',) else WHITE, 0, 3, rect=True)
    return f
@shape('box', 'box', per=['matches', 'nails', 'screws', 'cereal', 'cerealk', 'pasta', 'macaroni', 'soapbar', 'granola', 'tea', 'bandage', 'stomach', 'bulb', 'trashbags', 'bakingsoda', 'crackers', 'butter', 'fishsticks', 'fertilizer'])
def box(w, h, d, L, pid=None): return carton(w, h, d, L, content=boxfill(pid) if L == 0 else None)
@shape('longbox', 'box', per=['foil', 'plasticwrap', 'toothpaste'])
def longbox(w, h, d, L, pid=None):
    if L == 2: return gbox(w, h, d, 0, (1, 1, 1), 0)
    m = gbox(w, h, d, .12, (1, 1, 1), q3(L, 2, 1, 0), skip=('top',)); m += gbox(w, h, d, .12, (1, 1, 1), q3(L, 2, 1, 0), skip=('front', 'back', 'left', 'right', 'bottom')).set(part=1)
    if L: return m
    iw, id_ = w - .16, d - .16; R, u = rr(iw, id_, .05, 1, False); m += loft([(None, np.stack([R[:, 0], np.full(len(R), y), R[:, 1]], 1)) for y in (h - .02, .4)], None, CARD, part=2, crease=30); m += rbox(iw, .3, id_, .01, 0, CARD, part=2)
    if pid == 'toothpaste': m += bag(w * .8, id_ * .95, id_ * .7, 1, (.3, 0), mat=WHITE).rz(-90).mv(-w * .42, id_ * .5, 0).set(part=2) if False else sweep([(-w * .4, h * .45, 0), (w * .2, h * .45, 0), (w * .3, h * .45, 0)], ([.25, 1.3, .8], [1.7, 1.4, .8]), 14, C1, part=2, crease=60); m += rod((w * .3, h * .45, 0), (w * .42, h * .45, 0), .85, 14, WHITE, part=2)
    else: r = min(h, d) * .42; m += rod((-iw / 2 + .3, r + .3, 0), (iw / 2 - .3, r + .3, 0), r, 24, CHROME if pid == 'foil' else CLEAR, None, part=2, crease=50); m += rod((-iw / 2 + .1, r + .3, 0), (iw / 2 - .1, r + .3, 0), r * .5, 14, CARD, part=2)
    m += seam((-w / 2 + .1, h * .82, d / 2), (w / 2 - .1, h * .82, d / 2), .06, (0, 0, 1), uv=(.2, .7)); m += leafquad(np.array([[(-w / 2, h, -d / 2 - .02), (w / 2, h, -d / 2 - .02)], [(-w / 2, h * .1, -d / 2 - 1.2), (w / 2, h * .1, -d / 2 - 1.2)]]), None, 'card', CARD, part=2); return m
@shape('carton', 'box', per=['oatmilk', 'broth'])
def gable(w, h, d, L, pid=None):
    if h / w < 2.2 or pid == 'broth':  # brick carton with a screw cap
        m = gbox(w, h - 1.2, d, .25, (1, 1, 1), q3(L, 2, 1, 0)); m += cap(1.6, 1.2, L, C2, h - 1.2, 26).mv(w * .18, 0, d * .12)
        if L == 0: m += seam((-w / 2 + .2, h - 1.2, 0), (w * -.05, h - 1.2, 0), .5, uv=(.1, .85), ao=.8); m += plate([ell(1.1, 1.1, 14)], .02, 0, RUB, back=False).rx(-90).mv(w * .18, h - 1.17, d * .12).set(part=2)
        m.liq = (.2, h * .85); return m
    yb = h * .77; yt = h * .925; m = M(); k = q3(L, 2, 1, 0); m += gbox(w, yb, d, .2, (1, 1, 1), k, skip=('top',)); 
    for c in m.c: c['uv'][:, 1] = np.where(c['uv'][:, 1] < .8, c['uv'][:, 1] * yb / h, c['uv'][:, 1])
    a = w / 2 - .05; e = d / 2 - .05; v0 = .8 * yb / h; v1 = .8 * yt / h; f = M()
    def quad(P, U, **kw): f.add(P, [[0, 1, 2], [0, 2, 3]], U, LABEL, crease=20, **kw)
    quad([(-a, yb, e), (a, yb, e), (a, yt, .12), (-a, yt, .12)], [(.002, v0), (.398, v0), (.398, v1), (.002, v1)]); quad([(a, yb, -e), (-a, yb, -e), (-a, yt, -.12), (a, yt, -.12)], [(.502, v0), (.898, v0), (.898, v1), (.502, v1)])
    if L == 2: quad([(-a, yt, .12), (a, yt, .12), (a, h, .1), (-a, h, .1)], [(.002, v1), (.398, v1), (.398, .8), (.002, .8)]); quad([(a, yt, -.12), (-a, yt, -.12), (-a, h, -.1), (a, h, -.1)], [(.502, v1), (.898, v1), (.898, .8), (.502, .8)])
    else: g = gbox(w - .1, h - yt, .3, .05, (1, 1, 1), 1); [c['uv'].__setitem__((slice(None), 1), np.where(c['uv'][:, 1] < .8, v1 + c['uv'][:, 1] * (.8 - v1) / .8, .795)) for c in g.c]; m += g.mv(0, yt, 0)
    for s in (1, -1):  # folded-in sides
        i = a - min(a * .62, 2.6); u0 = (.402, .45, .498) if s > 0 else (.902, .95, .998); P = [(s * a, yb, s * e), (s * a, yb, -s * e), (s * i, yb + .15 + (yt - yb) * .92, 0), (s * a, yt, .1 * s), (s * a, yt, -.1 * s)]; f.add([P[0], P[1], P[2]], [[0, 1, 2]], [(u0[0], v0), (u0[2], v0), (u0[1], v1)], LABEL, ao=.75); f.add([P[0], P[2], P[3]], [[0, 1, 2]], [(u0[0], v0), (u0[1], v1), (u0[0], v1)], LABEL, ao=.75); f.add([P[1], P[4], P[2]], [[0, 1, 2]], [(u0[2], v0), (u0[2], v1), (u0[1], v1)], LABEL, ao=.75)
    m += f; y = (yb + yt) / 2; z = (e + .12) / 2; tilt = math.degrees(math.atan2(e - .12, yt - yb)); c = cap(1.55, 1.5, L, WHITE if pid != 'oatmilk' else C3, 0, 24); c.rx(90 - tilt).mv(0, y - .1, z - .1); m += c
    if L == 0: m += plate([ell(1.15, 1.15, 14)], .02, 0, RUB, back=False).rx(-tilt).mv(0, y, z + .03).set(part=2)
    m.liq = (.2, h * .76); return m
@shape('eggs', 'box', lim0=2800)
def eggs(w, h, d, L, pid=None):
    if L == 2: return gbox(w, h, d, .8, (1, 1, 1), 0)
    yb = h * .5; nx = q3(L, 36, 12, 1); m = M(); egg = lambda x, z: np.cos(tau * (x / w * 6 + .5)) * .5 + .5
    m += gbox(w, h - yb, d, .7, (q3(L, 24, 6, 1), 1, 4), q3(L, 2, 1, 0), y=yb, skip=('bottom',), f=lambda G: G * V(1, 1, 1) + np.stack([0 * G[..., 0], (G[..., 1] > h - .8) * np.sin(np.clip(G[..., 0] / w * 6, -2.99, 2.99) * tau + pi / 2) * .12 * (np.abs(G[..., 2]) > d * .1), 0 * G[..., 0]], -1), crease=60).set(part=1)
    def base(G): t = 1 - G[..., 1] / yb; k = 1 - .16 * np.clip(t, 0, 1) ** 1.5; b = 1 - .07 * (np.cos(G[..., 0] / w * 6 * tau) * .5 + .5) * t * (np.abs(G[..., 2]) > d * .3); return np.stack([G[..., 0] * k ** .3, G[..., 1], G[..., 2] * k * b], -1)
    m += gbox(w * .985, yb, d * .97, .3, (nx, 3 if L == 0 else 1, 4), 1, skip=('top',), f=base, mats={k: C1 for k in ('front', 'back', 'left', 'right', 'bottom')}, lay='paper', crease=60); m += gbox(w * 1.0, .5, d * 1.0, .1, (1, 1, 1), 1, y=yb - .35, mats={k: C1 for k in ('front', 'back', 'left', 'right', 'bottom', 'top')}, skip=('top',))
    if L == 0:
        m += lumps(w / 2 - .4, d / 2 - .4, yb - .9, .1, 2, C1, 0, 3, rect=True)
        for i in range(6):
            for j in (-1, 1): e = ball((2.15, 2.75, 2.15), 12, 8, CARD, f=lambda A, F, G: G * np.stack([1 - .12 * G[..., 1] / 2.75, 1 + 0 * A, 1 - .12 * G[..., 1] / 2.75], -1), part=2, lay=None); e.set(lay='paper', mat=C3 if False else WHITE); m += e.mv(-w / 2 + w / 6 * (i + .5), yb + .55, j * d * .235)
    return m
@shape('brick', 'box')
def brick(w, h, d, L, pid=None):
    if L == 2: return gbox(w, h, d, 0, (1, 1, 1), 0)
    m = gbox(w * .93, h, d, .5, (5, 2, 4), q3(L, 3, 1, 0), f=lambda G: G + .06 * np.stack([vnoise(G / 2, 1), vnoise(G / 1.6, 2), vnoise(G / 2, 3)], -1), crease=70)
    for s in (1, -1): x = np.linspace(-d / 2 + .3, d / 2 - .3, q3(L, 17, 5, 2)); G = np.array([np.stack([np.full(len(x), s * w * .455), h * .5 + .12 * np.sin(np.arange(len(x)) * pi), x * -s], 1), np.stack([np.full(len(x), s * w / 2), h * .5 + .1 * np.sin(np.arange(len(x)) * pi + .5), x * -s], 1)]); m += leafquad(G, np.stack([np.repeat(np.linspace(.41, .49, len(x))[None], 2, 0), np.repeat(V(.4, .5)[:, None], len(x), 1)], 2), None, LABEL, crease=30)
    return m
@shape('flatbox', 'flat')
def flatbox(w, h, d, L, pid=None):
    m = gbox(w, d, h, .15 if L < 2 else 0, (1, 1, 1), q3(L, 2, 1, 0), uv='flatedge', skip=('front',)); m += gbox(w, d, h, .15 if L < 2 else 0, (1, 1, 1), q3(L, 2, 1, 0), uv='flatedge', skip=('back', 'top', 'bottom', 'left', 'right')).set(part=1); m = lie(m).mv(0, h / 2, d / 2)
    if L == 0:
        m += seam((-w / 2 + .4, h * .5, d / 2), (w / 2 - .4, h * .5, d / 2), .08, (0, 0, 1), uv=(.49, .5)); m += plate([ell(w * .45, w * .45, 30)], 1.5, .5, CARD, part=2).rx(-90).mv(0, h * .45, 0); m += lumps(w * .41, w * .41, h * .45 + .85, .12, 1.6, C3, 0, 3); m += rbox(w - .3, .2, d - .3, .1, 0, CARD, y=.3, part=2); g = rng(3)
        R_, u_ = rr(w - .3, d - .3, .1, 1, False); m += loft([(h - .05, R_), (.3, R_)], None, CARD, part=2, crease=30)
        for i in range(26): a = i * 2.4; q = sqrt((i + .5) / 26) * w * .37; m += (cyl(1.7, .16, 10, C3, part=2, ao=.8) if i % 2 else ball((1.9, .22, 1.5), 8, 4, WHITE, part=2, ao=.93)).ry(g.random() * 360).mv(q * cos(a), h * .45 + .86, q * sin(a))
    return m
@shape('canpack', 'box')
def canpack(w, h, d, L, pid=None):
    if L == 2: return gbox(w, h, d, 0, (1, 1, 1), 0)
    m = gbox(w, h, d, .35, (1, 1, 1), q3(L, 2, 1, 0), skip=('right', 'top'))
    m += gbox(w, h, d, .35, (1, 1, 1), q3(L, 2, 1, 0), skip=('front', 'back', 'left', 'bottom')).set(part=0)
    if L == 0:
        s = [(-3.6, 1.1), (3.6, 1.1), (3.6, -1.1), (-3.6, -1.1)]; m += plate([rr2(8, 2.4, 1.1, 4)], .03, 0, RUB, back=False).rx(-90).mv(0, h + .012, 0); m += plate([rr2(8.4, 2.8, 1.3, 4), rr2(8, 2.4, 1.1, 4)], .05, 0, CARD, back=False).rx(-90).mv(0, h + .02, 0)
        for j in (h * .33, h * .67): m += seam((w / 2, j, -d / 2 + .3), (w / 2, j, d / 2 - .3), .06, (1, 0, 0), uv=(.45, .4))
    return m
@shape('waterpack', 'box', hero=1, lim1=560)
def waterpack(w, h, d, L, pid=None):
    nx, nz = 6, 4; px, pz = w / nx, d / nz; r = px / 2 * .97; m = M()
    if L == 2: return gbox(w, h * .8, d, 2.2, (1, 1, 1), 0, f=lambda G: G) if False else merge(gbox(w, h * .82, d, 0, (1, 1, 1), 0), gbox(w * .92, h * .18, d * .9, 0, (3, 1, 2), 0, mats=dict.fromkeys(('front', 'back', 'left', 'right', 'top'), CLEAR), skip=('bottom',), y=h * .82))
    def film(G):
        x, y, z = G[..., 0], G[..., 1], G[..., 2]; bx = np.abs(np.cos(x / px * pi)) if nx % 2 == 0 else np.abs(np.sin(x / px * pi)); bz = np.abs(np.cos(z / pz * pi)); f = (np.abs(z) > d / 2 - .3); s = (np.abs(x) > w / 2 - .3); up = sstep(h * .45, h * .8, y); G = G.copy(); G[..., 2] -= np.sign(z) * f * ((bx * .35) + up * .9); G[..., 0] -= np.sign(x) * s * ((bz * .35) + up * .9); return G + .05 * vnoise(G / 1.3, 4)[..., None]
    m += gbox(w, h * .8, d, 1.4, (24 if L == 0 else 6, 5 if L == 0 else 2, 12 if L == 0 else 4), 1, f=film, skip=('top',), crease=70)
    s = q3(L, 9, 5, 3)
    for i in range(nx):
        for j in range(nz):
            x, z = -w / 2 + px * (i + .5), -d / 2 + pz * (j + .5); k = .94
            if L: m += lathe([(r * .9, h * .78), (1.4, h * .92)], 4, CLEAR).mv(x * k, 0, z * k); m += lathe([(1.5, h * .92), (1.5, h), (0, h)], 4, C1, crease=30).mv(x * k, 0, z * k); continue
            m += lathe([(r * .98, h * .74), (r * .85, h * .8), (1.5, h * .9), (1.35, h * .93)], s, CLEAR, crease=70).mv(x * k, 0, z * k); m += lathe([(r * .92, h * .74), (r * .79, h * .797), (1.35, h * .89), (0, h * .89)], 6, LIQ, part=8, crease=70).mv(x * k, 0, z * k); m += lathe([(1.45, h * .93), (1.45, h - .1), (1.25, h), (0, h)], s, C1, crease=40).mv(x * k, 0, z * k)
    if L == 0:  # shrink film over the caps
        X, Z = np.meshgrid(np.linspace(-w / 2 + .8, w / 2 - .8, 13), np.linspace(d / 2 - .8, -d / 2 + .8, 9)); 
    return m
@shape('rollpack', 'box', per=['papertowel', 'toiletpaper'])
def rollpack(w, h, d, L, pid=None):
    nx, ny, nz = (3, 1, 2) if pid != 'toiletpaper' else (3, 2, 2) if False else (4, 2, 3) if False else (3, 2, 2); 
    if L == 2: return gbox(w, h, d, 0, (1, 1, 1), 0)
    px, pz, ph = w / nx, d / nz, h / ny
    def film(G):
        x, y, z = G[..., 0], G[..., 1], G[..., 2]; a = 1 - np.abs(np.cos(x / px * pi)) if nx % 2 == 0 else 1 - np.abs(np.sin(x / px * pi)) ; a = np.abs(((x / px + (nx % 2) / 2) % 1) - .5) * 2; b = np.abs(((z / pz + (nz % 2) / 2) % 1) - .5) * 2; bulge = lambda t: np.sqrt(np.clip(1 - t ** 2 * .92, 0, 1)); f = sstep(d / 2 - 1.5, d / 2 - .3, np.abs(z)); s = sstep(w / 2 - 1.5, w / 2 - .3, np.abs(x)); G = G.copy(); dep = 1.9; G[..., 2] -= np.sign(z) * f * (1 - bulge(a)) * dep; G[..., 0] -= np.sign(x) * s * (1 - bulge(b)) * dep
        hh = np.abs(((y / ph) % 1) - .5) * 2 if ny > 1 else 0 * y; G[..., 2] -= np.sign(z) * f * (hh > .93) * .35; t = sstep(h - 1.2, h - .3, y); G[..., 1] -= t * (np.maximum(a, 0) ** 6 + b ** 6) * .5; w_ = .13 * vnoise(np.stack([x / 1.1, y / 6, z / 1.1], -1), 5) + .1 * vnoise(np.stack([x / 5, y / 1.2, z / 5], -1), 8); return G + w_[..., None]
    B_ = dict(r=1.3, n=(18 if L == 0 else 8, 8 if L == 0 else 3, 12 if L == 0 else 6), k=2 if L == 0 else 1, f=film, crease=75, fin=FILM); m = gbox(w, h, d, skip=('top',), **B_); m += gbox(w, h, d, skip=('front', 'back', 'left', 'right', 'bottom'), **B_).set(part=1); m += ripbox(w * .95, h * .93, d * .95, L, 3.2, WHITE, 3, fin=FILM)
    for i in range(nx):
        for j in range(nz): r_ = min(px, pz) / 2 * .94; m += lathe([(2.1, h - 6), (2.1, h - 1.2), (r_ - .3, h - 1.2), (r_, h - 1.5), (r_, h - 6)][::-1], q3(L, 20, 10, 5), WHITE, crease=40, part=2, lay='paper').mv(-w / 2 + px * (i + .5), 0, -d / 2 + pz * (j + .5))
    if L == 0: X = np.linspace(-5, 5, 9); m += leafquad(np.array([np.stack([X, h - .4 + 2.6 * (1 - (X / 5) ** 2) ** .5 * .5 + t * .2, np.full(9, (t - .5) * 2.4)], 1) for t in (0, 1)]), None, None, C3, crease=60) if False else M()
    return m
@shape('softpack', 'box')
def softpack(w, h, d, L, pid=None):
    if L == 2: return gbox(w, h, d, 0, (1, 1, 1), 0)
    def f(G): x, y, z = G[..., 0] / w * 2, G[..., 1] / h, G[..., 2] / d * 2; k = 1 - .05 * (x * x) * (np.abs(z) > .9); st = np.abs(np.sin(y * h / 1.7)) ** .5 * .25 * (np.abs(z) > .93); n = .22 * fbm(np.stack([G[..., 0] / 5, G[..., 1] / 2.2, G[..., 2] / 5], -1), 3, 3) + .16 * vnoise(np.stack([G[..., 0] / .9, G[..., 1] / 5, G[..., 2] / .9], -1), 7) * sstep(.75, 1., y); G = G * np.stack([1 + 0 * k, 1 + 0 * k, k], -1); G[..., 2] += np.sign(z) * (st - .2) * (1 - np.abs(x) ** 4); return G + n[..., None]
    B_ = dict(r=2.6, n=(14 if L == 0 else 6, 14 if L == 0 else 5, 7 if L == 0 else 4), k=3 if L == 0 else 1, f=f, crease=75, fin=FILM); m = gbox(w, h, d, skip=('top',), **B_); m += gbox(w, h, d, skip=('front', 'back', 'left', 'right', 'bottom'), **B_).set(part=1); m += ripbox(w * .93, h * .92, d * .9, L, 3.4, WHITE, 4, fin=FILM); nk = q3(L, 13, 6, 0)
    for i in range(nk): m += gbox(w * .8 / nk * 1.02, h * .3, d * .74, .5, (1, 1, 3 if L == 0 else 1), 1, mats=dict.fromkeys(('front', 'back', 'left', 'right', 'top', 'bottom'), WHITE), lay='fleece', y=h * .62 + .5 * sin(i * 2.3)).set(part=2).mv(-w * .4 + w * .8 * (i + .5) / nk)
    if L == 0:  # carrying handle on top
        X = np.linspace(-1, 1, 11); G = np.array([np.stack([X * 7, h - .5 + 2.2 * np.sqrt(np.clip(1 - X ** 4, 0, 1)), np.full(11, z)], 1) for z in (.9, -.9)]); m += leafquad(G, None, None, C1, crease=60, part=1)
    return m
@shape('flourbag', 'box')
def flourbag(w, h, d, L, pid=None):
    if L == 2: return gbox(w, h, d, 0, (1, 1, 1), 0)
    def f(G): x, y, z = G[..., 0] / w * 2, G[..., 1] / h, G[..., 2] / d * 2; b = 1 + .05 * np.sin(np.clip(y, 0, 1) * pi) - .02; n = .16 * fbm(G / V(4, 5, 4), 3, 2) + .1 * vnoise(np.stack([G[..., 0] / 1.4, G[..., 1] / 7, G[..., 2] / 1.4], -1), 7) * sstep(.55, 1, y); return G * np.stack([.97 * b, 1 + 0 * b, .95 * b + .04 * (1 - x * x) * (y < .9)], -1) + n[..., None]
    m = gbox(w, h * .97, d, .7, (8 if L == 0 else 3, 10 if L == 0 else 3, 6 if L == 0 else 2), 2 if L == 0 else 1, f=f, crease=60, skip=('top',) if L == 0 else ())
    if L == 0: t = gbox(w, h * .97, d, .7, (8, 10, 6), 2, f=f, skip=('front', 'back', 'left', 'right', 'bottom'), crease=60).set(part=1); m += t; m += gbox(w * .93, .5, d * .42, .15, (6, 1, 1), 1, y=h * .955, f=lambda G: G + .08 * vnoise(G / 2, 4)[..., None]).set(part=1).mv(0, 0, d * .12); m += lumps(w * .468, d * .455, h * .86, .3, 3, WHITE, 0, 6, rect=True, lay='grain'); m += ripbox(w * .94, h * .93, d * .92, L, h * .09, CARD, 6)
    [c.update(fin=PAPER) for c in m.c]; return m
@shape('breadloaf', 'box')
def breadloaf(w, h, d, L, pid=None):
    if L == 2: return gbox(w * .94, h, d * .9, 0, (1, 1, 1), 0)
    D = d * .86
    def f(G):
        x, y, z = G[..., 0] / w * 2, G[..., 1] / h, G[..., 2]; mush = 1 + .09 * exp2(y - .72, .16) - .06 * exp2(y - .42, .16); top = 1 - .13 * np.abs(x) ** 2.4 * sstep(.6, 1, y); wv = .07 * np.sin(z * tau / 1.35) * (np.abs(x) < .97) * (y > .55); n = .1 * fbm(np.stack([G[..., 0] / 3, y * h / 3, z / 1.3], -1), 3, 2); return np.stack([G[..., 0] * mush * .93, G[..., 1] * top + wv + n, z + n], -1)
    m = gbox(w, h, D, 1.6, (6 if L == 0 else 3, 7 if L == 0 else 3, 20 if L == 0 else 4), 2 if L == 0 else 1, f=f, crease=75, skip=('front',) if L < 2 else ()).mv(0, 0, -d / 2 + D / 2 + .1)
    if L < 2:
        m += gbox(w, h, D, 1.6, (6 if L == 0 else 3, 7 if L == 0 else 3, 20 if L == 0 else 4), 2 if L == 0 else 1, f=f, crease=75, skip=('back', 'left', 'right', 'top', 'bottom')).mv(0, 0, -d / 2 + D / 2 + .1).set(part=1)
        o = [fil([(-w * .41, h * .06, 1), (w * .41, h * .06, 1), (w * .4, h * .52, .8), (w * .45, h * .68, 1.5), (w * .4, h * .9, 2.4), (-w * .4, h * .9, 2.4), (-w * .45, h * .68, 1.5), (-w * .4, h * .52, .8)], q3(L, 3, 1, 0), True)]
        for i, (ry_, z_) in enumerate(((0, -.8), (3, .7), (-4, 2.1))[:q3(L, 3, 2, 0)]): sl = plate(o, 1.2, .15, SKIN, crease=50, part=2); sl.set(lay='banana_mushroom', uv=None); sl.c[-1]['uv'] = np.stack([sl.c[-1]['P'][:, 0] / w * .5 + .5, .86 + .05 * np.sin(sl.c[-1]['P'][:, 1])], 1); m += sl.ry(ry_).mv(0, 0, d / 2 - (d - D) - 1.4 + z_ - 1.2); m += plate([o[0], inset(o[0] if area2(o[0]) > 0 else o[0][::-1], .35)], 1.24, 0, SKIN, crease=50, part=2).set(lay='potato_sweet', uv=None).ry(ry_).mv(0, 0, d / 2 - (d - D) - 1.4 + z_ - 1.2)
    m2 = M(); s = q3(L, 20, 8, 4); z0 = d / 2 - (d - D) + .1  # gathered neck and tie
    Rz = [(z0 - .8, .8, .75), (z0 + .5, .5, .5), (z0 + 1.5, .16, .2), (z0 + 1.9, .1, .12), (z0 + 2.4, .2, .16), (d / 2, .36, .22)]; G = []; m0 = len(m.c)
    for i, (z, a, b) in enumerate(Rz): t = (np.arange(s + 1) / s) * tau; k = 1 + (.16 * np.cos(t * 7) if L == 0 and i > 0 else 0); G.append(np.stack([np.cos(t) * a * w / 2 * k, h * .45 + np.sin(t) * b * h / 2 * k, np.full(s + 1, z)], 1))
    m += grid(M(), np.array(G), np.zeros((len(G), s + 1, 2)) + V(.2, .9) + np.stack(np.meshgrid(np.linspace(-.1, .1, s + 1), np.linspace(-.05, .05, len(G))), 2), LABEL, crease=70); m += plate([rr2(2.2, 2.4, .3)], .12, 0, C3).mv(0, h * .45, z0 + 1.9).set(part=1)
    if L < 2:
        for c in m.c[m0:]: c['part'][:] = 1
        a = np.linspace(0, tau, q3(L, 40, 16, 6) + 1); e = (np.abs(np.cos(a)) ** 4 + np.abs(np.sin(a)) ** 4) ** -.25; j = 1 + .12 * np.sin(a * 5) + .1 * np.sin(a * 11 + 1); A = np.array([np.stack([np.cos(a) * e * w * k, h * .48 + np.sin(a) * e * h * k * .96, z0 - .8 + q * j], 1) for k, q in ((.45, -.6), (.49, 1.2), (.56, 3.2), (.6, 3.0))]); U = np.stack([np.repeat((.05 + .3 * a / tau)[None], 4, 0), np.repeat(np.array([[.5], [.55], [.6], [.62]]), len(a), 1)], 2); m += leafquad(A, U, None, LABEL, part=2, crease=60)
    [c.update(fin=FILM) for c in m.c if (c['mat'] == LABEL).any()]; return m
def ripbox(w, y, d, L, up, inside, seed, ul=(.4, .1), fin=PAPER):
    """ragged mouth of a paper or film block, open upwards at height y"""
    P, u = rr(w, d, min(w, d) * .12, 3, False); s = np.linspace(0, 1, q3(L, 56, 20, 8) + 1); R = np.stack([np.interp(s, u, P[:, 0]), 0 * s + y, np.interp(s, u, P[:, 1])], 1); g = rng(seed); j = up * (.45 + .5 * vnoise(np.stack([np.cos(s * tau) * 3, np.sin(s * tau) * 3, 0 * s], 1), seed) + .55 * g.random(len(s))); j = np.clip(j, up * .1, up); j[-1] = j[0]; o = R * V(1, 0, 1); o /= np.linalg.norm(o, axis=1, keepdims=True) + 1e-9; A = np.array([R - V(0, up * .8, 0), R, R + V(0, .5, 0) * j[:, None] * .9 + o * j[:, None] * .12, R + V(0, .6, 0) * j[:, None] + o * j[:, None] * .75]); U = np.stack([np.repeat(np.where(s < .5, .01 + .76 * s, .51 + .76 * (s - .5))[None], 4, 0), np.clip(.8 * A[..., 1] / (y + up), 0, .79)], 2); m = grid(M(), A[1:], U[1:], LABEL, part=2, crease=50, fin=fin); q = A - o[None] * .05; m += grid(M(), q[:, ::-1], None, inside, part=2, crease=50); return m
def exp2(t, s): return np.exp(-(t / s) ** 2)
# ---------- bags, pouches ----------
def patchmat(m, k):
    from meshes_produce import patch
    return patch(m, k)
def chipbit(i, g, L):
    r = 1.7 + g.random() * .9; n = 5 if L == 0 else 3; X, Z = np.meshgrid(np.linspace(-1, 1, n), np.linspace(1, -1, n)); k = np.maximum(np.abs(X), np.abs(Z)) / (np.hypot(X, Z) + 1e-9); X, Z = X * k * r, Z * k * r * .8; return patchmat(leafquad(np.stack([X, .22 * X * X / r * 1.6 - .16 * Z * Z / r + .1 * np.sin(X * 3 + i), Z], 2), None, None, SKIN), ('yellow', 'straw', 'yellow')[i % 3]).set(ao=.75 + .25 * g.random())
def bear(i, g, L):
    c = (C1, C3, C2, C1, C3)[i % 5]; m = ball((.45, .62, .36), 5, 4, c); m += ball((.33, .32, .3), 5, 3, c).mv(0, .75, 0)
    if L == 0 and i % 3 == 0:
        for q in (1, -1): m += ball(.13, 4, 3, c).mv(q * .24, 1.03, 0); m += ball((.16, .16, .24), 4, 3, c).mv(q * .27, -.5, .25)
    return m
def slab(a, b, c, mat, k=.12, **kw): return lambda i, g, L: gbox(a, b, c, min(k, b * .45), (2, 1, 2) if L == 0 else (1, 1, 1), 1 if L == 0 else 0, lambda G: G + .12 * a * vnoise(G / a * 2 + i * 3.3, 4)[..., None], mats=dict.fromkeys(('front', 'back', 'left', 'right', 'top', 'bottom'), mat), **kw).mv(0, -b / 2, 0)
def cube(i, g, L): return gbox(2.5, 2.2, 2.5, .5, (1, 1, 1), 1 if L == 0 else 0, lambda G: G * (1 + .14 * vnoise(G / 1.6 + i * 2.7, 3))[..., None], mats=dict.fromkeys(('front', 'back', 'left', 'right', 'top', 'bottom'), CLEAR)).mv(0, -1.1, 0)
def link(i, g, L): return patchmat(sweep(spline([(-4.6, .1, 0), (-1.5, 0, .15), (1.5, 0, .1), (4.6, .15, -.1)], q3(L, 8, 3, 1)), np.interp(np.linspace(0, 1, q3(L, 9, 4, 2)), [0, .08, .92, 1], [.55, 1.15, 1.15, .55]), q3(L, 9, 6, 4), SKIN, 'round' if L == 0 else 'flat'), 'red').set(lay='potato_sweet')
def tlight(i, g, L): m = lathe([(0, -.8), (1.75, -.8), (1.85, .7), (1.7, .7), (1.7, .45), (0, .4)], q3(L, 12, 8, 5), METAL, mats=lambda a, y, j: WHITE if y < .6 and y > .38 else METAL, crease=35); return m
def kib(i, g, L): return ball((.62, .4, .62), 6 if L == 0 else 4, 3, SKIN, lambda A, F, G: G * (1 + .18 * vnoise(G * 2 + i, 2))[..., None], lay='potato_sweet', uvk=(.62, .8), ao=.42 + .2 * g.random())
STUFF = dict(chips=pieces_(chipbit, 3.0, 46, powder(CHROME, None, .2)), peasfrozen=pieces_(blob(.42, C1, None, .12), .85, 60), beansdry=pieces_(blob((.72, .38, .46), C1, None, .1), 1., 60), lentils=pieces_(blob((.34, .17, .34), C1, None, .1, (5, 3), (3, 2)), .5, 44), candy=pieces_(bear, 1.2, 20), tealights=pieces_(lambda i, g, L: tlight(i, g, L).lin(np.eye(3) * .62), 2.3, 14, powder(METAL, None)), cotton=pieces_(blob(1.5, WHITE, 'fleece', .25, (8, 5)), 2.7, 26), skewers=pieces_(lambda i, g, L: rod((0, -6, 0), (0, 2.2 + g.random(), 0), .16, 5 if L == 0 else 3, WOOD), .5, 46, rise=0, tilt=4),
    jerky=pieces_(lambda i, g, L: slab(2.4, .3, 4.2, C1)(i, g, L).rx(90).mv(0, -.9, 0), 2., 9, rise=.3, tilt=7), hotdogs=pieces_(lambda i, g, L: link(i, g, L).rz(90).mv(0, -3.4, 0), 3.3, 4, rise=0, tilt=1), socks=powder(C1, 'fleece', .5, 5), babyfood=powder(C1, None, .1), ziptie=pieces_(lambda i, g, L: rbox(.3, 14, .1, .02, 0, C1).mv(0, -10.5, 0), .5, 24, rise=0, tilt=4), sponge=pieces_(lambda i, g, L: slab(8, 2.2, 5, C1, .3, lay='grain')(i, g, L).rx(90).mv(0, -.6, 0), 2.6, 3, rise=0, tilt=2), tortilla=pieces_(lambda i, g, L: cyl(8, .25, q3(L, 24, 12, 5), SKIN, .06).set(lay='banana_mushroom', uv=None).rx(90).mv(0, -5.6, 0), 1.2, 4, rise=0, tilt=2), rice=powder(WHITE, 'grain', .3, 2.), curtain=powder(C1, 'cloth', .3, 6), showercurtain=powder(C1, 'cloth', .3, 6),
    soil=powder(SOIL, 'soil', .8, 4.), compost=powder(SOIL, 'soil', .9, 3.5), sand=powder(C1, 'grain', .6, 7.), gravel=pieces_(blob((.95, .7, .85), C1, 'grain', .25, (6, 4)), 1.6, 80), charcoal=pieces_(blob((2.6, 1.6, 2.4), RUB, None, .16, (8, 5), (6, 3), 60), 4.6, 26, powder(RUB, None, .6, 4)), dogfood=pieces_(kib, 1.25, 90, powder(WOOD, 'bark', .4, 3)), birdseed=pieces_(lambda i, g, L: ball((.26, .2, .42), 5 if L == 0 else 4, 3, (C1, C2, C1, C1, WHITE)[i % 5]), .6, 110, powder(C1, 'grain', .4, 2)), ice=pieces_(cube, 2.7, 26, powder(CLEAR, None, .5, 3)))
@shape('pillow', 'flat')
def pillow(w, h, d, L, pid=None): return bag(w, h, d, L, (1.6, 1.6), 2.6, wr=.5, seed=1, pinch=.07, n=q3(L, (22, 24), (9, 10), (2, 3)), tear=h * .17, inside=CHROME, stuff=STUFF['chips'], slump=1.3)
@shape('bag', 'flat', per=['peasfrozen', 'cotton', 'skewers', 'beansdry', 'candy', 'lentils', 'tealights'])
def pbag(w, h, d, L, pid=None): return bag(w, h, d, L, (1., 1.6), 2.6, low=.35, wr=.22, seed=3, lump=.16 if pid in ('peasfrozen', 'beansdry', 'candy') else .3 if pid == 'cotton' else 0, lsc=.8 if pid != 'cotton' else 3, pinch=.05, fill=lambda t: np.clip(t * 5, 0, 1) ** .5 * np.clip((1 - t) * 1.9, 0, 1) ** .7, tear=h * .2, stuff=STUFF.get(pid, STUFF['beansdry']))
@shape('pouch', 'flat', per=['hotdogs', 'tortilla', 'sponge', 'curtain', 'showercurtain', 'jerky', 'babyfood', 'ziptie', 'socks'])
def pouch(w, h, d, L, pid=None):
    if h < d or pid in ('hotdogs', 'tortilla', 'sponge', 'curtain', 'showercurtain'):
        if pid in ('curtain', 'showercurtain'): m = bag(w, d, h, L, (.8, 1.8), 9, wr=.12, pinch=.01, fill=lambda t: np.clip(t * 12, 0, 1) ** .5 * np.clip((1 - t) * 14, 0, 1) ** .5, tear=d * .12, stuff=STUFF['curtain'])
        elif pid == 'tortilla': m = bag(w, d, h, L, (.9, 2.2), 3, wr=.1, pinch=.02, fill=lambda t: np.clip(1 - (np.abs(t - .47) * 2.02) ** 5, 0, 1) ** .6, tear=d * .2, stuff=STUFF['tortilla'])
        elif pid == 'sponge': m = bag(w, d, h, L, (.8, .8), 6, wr=.3, pinch=.05, fill=lambda t: np.clip(t * 7, 0, 1) ** .5 * np.clip((1 - t) * 7, 0, 1) ** .5, tear=d * .2, stuff=STUFF['sponge'])
        else:
            m = bag(w, d, h, L, (.9, .9), 5, wr=.06, pinch=.01, fill=lambda t: np.clip(t * 9, 0, 1) ** .5 * np.clip((1 - t) * 9, 0, 1) ** .5, tear=d * .2, stuff=STUFF['hotdogs'])
            if L == 0: m.warp(lambda P: np.stack([P[:, 0], P[:, 1], P[:, 2] * (1 - .28 * (np.abs(np.cos(P[:, 0] / (w * .92) * 4 * pi)) ** 6 * 0 + np.abs(((P[:, 0] / (w * .235) + 2) % 1) - .5) ** 3 * 6))], 1))
        return lie(m).mv(0, h / 2, 0)
    f = {'socks': lambda t: np.clip(t * 8, 0, 1) ** .5 * np.clip((1 - t) * 4, 0, 1) ** .5, 'ziptie': lambda t: np.clip(t * 9, 0, 1) ** .5 * np.clip((1 - t) * 3, 0, 1) ** .7}.get(pid, lambda t: np.clip(t * 7, 0, 1) ** .5 * np.clip((1 - t) * 1.5, 0, 1) ** .8); hs = pid == 'babyfood'
    m = bag(w, h * (.91 if hs else 1), d, L, (.7, 1.6 if not hs else .8), 3.2, low=.5, wr=.18, seed=4, pinch=.02, fill=f, tear=None if hs else h * (.2 if pid != 'ziptie' else .16), stuff=STUFF.get(pid, STUFF['jerky']))
    if hs: m += (neck(.55, h * .9, h * .93, L, WHITE, False) if L < 2 else M()); m += cap(.95, h * .1, L, C1 if False else WHITE, h * .9, 14)
    elif L == 0: m += seam((-w / 2 + .3, h - 2.4, .35), (w / 2 - .3, h - 2.4, .35), .1, (0, 0, 1), .5, uv=(.25, .9)) if False else M()
    return m
@shape('sacksmall', 'flat')
def sacksmall(w, h, d, L, pid=None): return bag(w, h, d, L, (1., 2.), 3.4, low=.25, wr=.3, seed=5, lump=.06, lsc=.7, pinch=.04, fill=lambda t: np.clip(t * 6, 0, 1) ** .5 * np.clip((1 - t) * 3, 0, 1) ** .6, tear=h * .17, stuff=STUFF['rice'])
@shape('sack', 'flat', per=['charcoal', 'soil', 'compost', 'sand', 'dogfood', 'birdseed', 'gravel'])
def sack(w, h, d, L, pid=None):
    paper = pid in ('charcoal', 'dogfood', 'birdseed'); m = bag(w, h, d, L, (1.6, 2.6 if paper else 2.), 4.2 if paper else 3.2, low=.12, wr=.55 if not paper else .4, seed=6, lump={'charcoal': .5, 'gravel': .16}.get(pid, .12), lsc={'charcoal': 3.2, 'gravel': 1.1}.get(pid, 5.), pinch=.035, fill=lambda t: np.clip(t * 7, 0, 1) ** .5 * np.clip((1 - t) * 6, 0, 1) ** .5, serr=not paper, n=q3(L, (20, 22), (9, 10), (2, 3)), fin=PAPER if paper else FILM, tear=h * .15, inside=CARD if paper else WHITE, inlay='card' if paper else None, stuff=STUFF.get(pid, STUFF['soil']), slump=1.2)
    if paper and L == 0:  # stitched tape
        for s in (1, -1): m += rbox(w * .97, 2.2, .1, .03, 0, CARD, y=h - 2.9, part=1).mv(0, 0, s * .12 + (0, .2, -.15)[NOW.VAR] * d * 1.2)
        for i in range(16): x = -w / 2 + w * (i + .5) / 16; z_ = .24 + (0, .2, -.15)[NOW.VAR] * d * 1.2; m += rod((x - w / 45, h - 1.9, z_), (x + w / 45, h - 1.9, z_), .09, 4, WHITE, part=1)
        m += sweep(spline([(w / 2 - .4, h - 1.4, .2), (w / 2 + .1, h - 2, .5), (w / 2 - .2, h - 4, .7)], 5), .08, 4, WHITE, part=1)
    return m
@shape('icebag', 'flat', dims=None)
def icebag(w, h, d, L, pid=None):
    hb = h * .87; m = bag(w, hb, d, L, (.6, 0), 2.6, wr=.5, seed=7, lump=.42, lsc=1.7, pinch=.06, serr=False, low=.2, fill=lambda t: np.clip(t * 6, 0, 1) ** .5 * np.clip((1 - t) * 2.2 + .02, 0, 1) ** .9, n=q3(L, (22, 22), (9, 9), (2, 3)), tear=hb * .2, inside=CLEAR, stuff=STUFF['ice'])
    if L == 2: return merge(m, plate([V((0, hb - 1), (w * .22, h), (-w * .22, h))], .5, 0, CLEAR))
    s = q3(L, 20, 8, 4); G = []; 
    for i, (y, a) in enumerate(((hb - 1.2, w * .3), (hb - .2, 1.1), (hb + .5, .8), (hb + 1.2, 1.1), (h, w * .2))): t = np.arange(s + 1) / s * tau; k = 1 + .2 * np.cos(t * 6) * (i > 0); G.append(np.stack([np.sin(t) * a * k, np.full(s + 1, y) + (i == 4) * .5 * np.cos(t * 5), np.cos(t) * a * .55 * k], 1))
    m += grid(M(), np.array(G), None, CLEAR, crease=70, part=1); m += lathe([(1., hb), (1.25, hb + .2), (1.25, hb + .8), (1., hb + 1)], s, C2, part=1); return m
@shape('blister', 'flat', per=['yeast', 'batteryaa', 'batteryd', 'mousetrap', 'toothbrush', 'floss', 'marker', 'glue', 'walkie', 'watertabs', 'strawfilter', 'fishline', 'paracord'], lim1=330)
def blister(w, h, d, L, pid=None):
    if pid == 'yeast':
        m = bag(w, h, d, L, (.8, 1.2), 5, wr=.05, seed=2, pinch=.0, fill=lambda t: np.clip(t * 7, 0, 1) ** .5 * np.clip((1 - t) * 6, 0, 1) ** .5)
        if L < 2: m.warp(lambda P: P * np.stack([1 + 0 * P[:, 0], 1 + 0 * P[:, 0], np.clip(np.abs(((P[:, 0] / w * 3 + .5) % 1) - .5) * -2 + 1.12, .12, 1) ** .6 * 0 + np.clip(np.abs(np.sin((P[:, 0] / w + .5) * 3 * pi)) * 1.6 + .1, 0, 1)], 1))
        return m
    m = M(); z0 = -d / 2; t = .12
    out = rr2(w, h, .7, 3 if L == 0 else 1 if L == 1 else 0); hole = np.vstack([rr2(2.8, .55, .25, 2), ])[::1]; hole = hole + V(0, h / 2 - 1.3); Lp = [out, hole] if L == 0 else [out]; Q, F = tri2([l if (area2(l) > 0) == (i == 0) else l[::-1] for i, l in enumerate(Lp)]); F = orient(Q, F)
    for s, zz in ((1, z0 + t), (-1, z0)): U = np.stack([(Q[:, 0] / w + .5) * .496 + .001 if s > 0 else .503 + (.5 - Q[:, 0] / w) * .495, Q[:, 1] / h + .5], 1); m.add(np.c_[Q, np.full(len(Q), zz)], F if s > 0 else F[:, ::-1], U, LABEL)
    if L == 0: j = np.arange(len(out)); n = len(out); o = out if area2(out) > 0 else out[::-1]; m.add(np.vstack([np.c_[o, np.full(n, z0)], np.c_[o, np.full(n, z0 + t)]]), np.vstack([np.stack([j, (j + 1) % n, (j + 1) % n + n], 1), np.stack([j, (j + 1) % n + n, j + n], 1)]), None, CARD)
    m.mv(0, h / 2, 0); zf = z0 + t; D = d - t; clear = pid not in ('yeast',)
    if L == 2:
        if D > 1: m += gbox(w * .7, h * .5, D, 0, (1, 1, 1), 0, mats=dict.fromkeys(('front', 'left', 'right', 'top', 'bottom'), {'batteryaa': C2, 'batteryd': C2}.get(pid, C3 if pid != 'walkie' else C2)), skip=('back',), y=h * .13).mv(0, 0, zf + D / 2)
        return m
    c = M(); s = q3(L, 10, 5, 3); bw, bh, by = w * .8, h * .58, h * .1
    if pid in ('batteryaa', 'batteryd'):
        r, l, n, rows = (.72, 5., 9, 2) if pid == 'batteryaa' else (1.65, 6., 4, 2); r = min(r, D / 2 * .97)
        for j in range(rows):
            for i in range(n): x = (i - (n - 1) / 2) * bw / n; y = by + .4 + j * bh / 2; hh = bh / 2 - .7; c += lathe([(0, y), (r * .9, y), (r, y + .1), (r, y + hh * .7), (r, y + hh * .72), (r, y + hh - .1), (r * .9, y + hh), (r * .35, y + hh), (r * .35, y + hh + .25), (0, y + hh + .25)] if L == 0 else [(r, y), (r, y + hh * .71), (r, y + hh), (0, y + hh)], (9 if n > 5 else 16) if L == 0 else 4, C1, mats=lambda a, yy, i_: METAL if yy > y + hh - .12 or yy < y + .05 else C2 if yy > y + hh * .71 else C1, crease=50).mv(x, 0, zf + r + .05)
    elif pid == 'mousetrap':
        for i in range(2):
            for j in range(2 if L < 2 else 1):
                x = (i - .5) * bw * .5; y = by + bh * (.26 + .5 * j); hh = bh * .23; c += gbox(4.7, hh * 2, .9, .06, (1, 1, 1), 1, mats=dict.fromkeys(('front', 'back', 'left', 'right', 'top', 'bottom'), WOOD), grain=1).mv(x, y - hh, zf + .5); z = zf + 1.05
                bar = fil([(-1.7, y + .2, .3), (-1.7, y + hh * .72, .5), (1.7, y + hh * .72, .5), (1.7, y + .2, .3)], q3(L, 3, 1, 0)); c += sweep(np.c_[bar + [x, 0], np.full(len(bar), z + .15)], .13, q3(L, 6, 4, 3), METAL); c += rod((x - 1.9, y + .1, z + .1), (x + 1.9, y + .1, z + .1), .1, 5, METAL)
                if L == 0: P = helix(.33, x - 1.5, x + 1.5, 8, 48); c += sweep(np.stack([P[:, 1], y + .1 + P[:, 0], z + .15 + P[:, 2]], 1), .09, 4, METAL, None)
                c += plate([rr2(1.5, 1.3, .3)], .08, .02, C1).mv(x, y - hh * .38, z + .25); c += rod((x + .1, y - hh * .9, z + .05), (x + .2, y + hh * .7, z + .3), .08, 4, METAL)
    elif pid == 'toothbrush':
        for i in range(4): x = (i - 1.5) * bw / 4; c += sweep([(x, by + .5, zf + .8), (x, by + bh * .5, zf + .9), (x, by + bh * .95, zf + .6), (x, by + bh * 1.25, zf + .6)], ([.35, .42, .25, .4], [.6, .62, .35, .7]), 8, (C2, C3, WHITE, C1)[i], up=(0, 0, 1)); c += rbox(1.1, .9, 2.6, .12, 1, WHITE).rx(-90).mv(x, by + bh * 1.12, zf + .8)
        bh *= 1.3
    elif pid == 'floss': c += rbox(4.4, 5., 1.9, .5, 2, WHITE, y=by + .6).mv(0, 0, zf + 1.); c += rbox(4.45, 1.2, 1.95, .5, 2, C1, y=by + 4.6).mv(0, 0, zf + 1.)
    elif pid == 'marker':
        for i in range(4): x = (i - 1.5) * bw / 4.2; c += lathe(fil([(0, by), (.5, by, .1), (.62, by + .6), (.62, by + bh * .62), (.68, by + bh * .63), (.68, by + bh * .95, .1), (0, by + bh * .97)], 1), s, RUB, mats=lambda a, y, i_: (C3, RUB, C1, C2)[i % 4] if y > by + bh * .625 else WHITE).mv(x, 0, zf + .75)
    elif pid == 'glue': c += lathe(fil([(0, by), (1., by, .2), (1., by + 3.6, .5), (.45, by + 4.6), (.45, by + 6.4, .1), (.2, by + 7.6), (0, by + 7.6)], 2), 16, C1, mats=lambda a, y, i_: C2 if y > by + 4.5 else C1).mv(0, 0, zf + 1.)
    elif pid == 'walkie':
        for sx in (-1, 1): c += rbox(5.4, 10.5, 2.8, .7, 2, C1, y=by + .5).mv(sx * 4.2, 0, zf + 1.8); c += rbox(3.8, 2.2, .3, .15, 1, RUB, y=by + 7.6).mv(sx * 4.2, 0, zf + 3.3); c += rbox(3.8, 3.8, .3, .8, 2, C2, y=by + 1.2).mv(sx * 4.2, 0, zf + 3.25); c += rod((sx * 4.2 + 1.6, by + 10.8, zf + 1.8), (sx * 4.2 + 1.6, by + 15.6, zf + 1.8), .55, 10, C2, 'round'); c += rbox(1.6, .8, .5, .2, 1, C3, y=by + 6.2).mv(sx * 4.2, 0, zf + 3.2)
        bh = 16.5; bw = 17
    elif pid == 'watertabs': c += pack_bottle(1.5, 6., by + .3, zf + 1.35)
    elif pid == 'strawfilter': c += lathe(fil([(0, by), (.7, by, .1), (.8, by + .8), (1.35, by + 1.2, .2), (1.35, by + bh * 1.05, .2), (.8, by + bh * 1.1), (.65, by + bh * 1.22, .1), (0, by + bh * 1.22)], 2), 16, C1, mats=lambda a, y, i_: WHITE if y > by + bh * 1.06 or y < by + 1 else C1).mv(0, 0, zf + 1.5); c += lathe([(1.38, by + bh * .3), (1.38, by + bh * .75)], 16, C3).mv(0, 0, zf + 1.5); bh *= 1.28
    elif pid == 'fishline':
        c += lathe(fil([(.8, 0), (3.6, 0, .1), (3.6, .35), (3., .4), (3., 1.6), (3.6, 1.65), (3.6, 2., .1), (.8, 2.), (.8, 0)], 1), 22, CLEAR, mats=lambda a, y, i_: C3 if .4 < y < 1.6 and a > 2 else CLEAR).rx(90).mv(-w * .18, by + 4.4, zf + .3); g = rng(4)
        for i in range(3): x, y = w * .2, by + 2 + i * 3.; c += sweep(spline([(x, y + 1.6, zf + .6), (x, y, zf + .6), (x + .5, y - .7, zf + .6), (x + 1, y, zf + .6), (x + .85, y + .3, zf + .6)], 9), .07, 5, METAL)
        c += ball(1.2, 12, 8, C3).mv(w * .2, by + 13, zf + 1.4); c += lathe([(1.22, -.1), (1.22, .1)], 12, WHITE).mv(w * .2, by + 13, zf + 1.4); bh = h * .62
    elif pid == 'paracord':
        for i in range(q3(L, 5, 2, 1)):
            for zz in range(2 if L < 2 else 1): r_ = .42; o = i * r_ * 1.9; a = np.linspace(0, tau, q3(L, 20, 10, 6) + 1)[:-1]; P = np.stack([np.cos(a) * (1.5 + o * .62) , by + bh * .47 + np.sign(np.sin(a)) * np.abs(np.sin(a)) ** .8 * (bh * .30 + o * .75), zf + .6 + zz * .95 + .12 * np.sin(a * 3 + i)], 1); c += sweep(P, r_, q3(L, 5, 4, 3), C1, closed=True, lay='rope', tile=3.)
        for i in range(q3(L, 7, 3, 1)): y = by + bh * .47 + (i - 3) * .8; c += sweep([(-w * .36, y, zf + .9), (-w * .3, y + .1, zf + 2.6), (0, y + .15, zf + 2.75), (w * .3, y + .1, zf + 2.6), (w * .36, y, zf + .9)], .42, q3(L, 6, 4, 3), C1, lay='rope', tile=3.)
    if c.c: lo, hi = c.box(False); c.lin(np.diag([1, 1, min(1.5, D / max(hi[2] - zf, .1))]), (0, 0, zf - zf * min(1.5, D / max(hi[2] - zf, .1))))
    m += c
    if L == 0 and clear and D > .8:  # the bubble shows as a rim and faint edges, not as a covering sheet
        P, _ = rr(bw + .9, bh + .9, .9, 3, False); q = P[:-1] * V(1, -1); q = q[::-1] if area2(q) < 0 else q; q = q + V(0, by + bh / 2); m += plate([q, inset(q, .45)], .1, .03, CLEAR, back=False).mv(0, 0, zf + .06)
    return m
def c0copy(c, dx): k = c.c[-1]; m = M(); q = {a: (b.copy() if isinstance(b, np.ndarray) else b) for a, b in k.items()}; q['P'][:, 0] += dx; m.c.append(q); return m
def pack_bottle(r, h, y, z): return lathe(fil([(0, y), (r, y, .2), (r, y + h * .7, .3), (r * .8, y + h * .75), (r * .95, y + h * .76), (r * .95, y + h, .1), (0, y + h)], 2), 16, C1, mats=lambda a, yy, i: WHITE if yy > y + h * .755 else C1).mv(0, 0, z)
@shape('bar', 'flat')
def bar(w, h, d, L, pid=None):
    m = bag(d, w, h, L, (.9, .9), 8, wr=.03, pinch=.0, fill=lambda t: np.clip(t * 14, 0, 1) ** .5 * np.clip((1 - t) * 14, 0, 1) ** .5)
    m = gbox(w - 1.6, d, h, .25, (4, 3, 1) if L == 0 else (1, 1, 1), 2 if L == 0 else 0, uv='flat', f=lambda G: G + .03 * vnoise(G / 1.2, 3)[..., None])
    if L < 2:
        for s in (1, -1): n = q3(L, 15, 4, 1); y = np.linspace(.2, d - .2, n + 1); G = np.array([np.stack([np.full(n + 1, s * x), y, .03 * np.cos(np.arange(n + 1) * pi) * (L == 0) + z_ * 0], 1) for x, z_ in ((w / 2 - .9, 0), (w / 2, 0))]); m += leafquad(G, np.stack([(G[..., 0] / w + .5) * .496 + .001, G[..., 1] / d], 2), None, LABEL, crease=20)
    else: m.sc(w / (w - 1.6), 1, 1)
    return lie(m).mv(0, h / 2, 0)
@shape('meattray', 'flat', per=['groundbeef', 'chicken'])
def meattray(w, h, d, L, pid=None):
    """foam tray, the meat, film with the label on it"""
    n = q3(L, 32, 22, 12); P = lambda k, e=5: sq(w * k, d * k, n, e); u = P(1)[1]
    if L == 2: m = loft([(0, P(.86)[0]), (h * .8, P(1)[0])], u, WHITE, cap0=True, cap1=False); m += capf(np.stack([P(1)[0][:, 0], np.full(n + 1, h * .8), P(1)[0][:, 1]], 1), True, SKIN, lay='meat', dome=h * .2); m.c[-1]['uv'] = meatuv(m.c[-1]['P'], w, d, pid); m += tag(w * .42, d * .5, False).rx(-90).mv(w * .2, h * .99, d * .12); return m
    m = loft([(0, P(.84)[0]), (.1, P(.86)[0]), (h * .5, P(.965)[0]), (h * .56, P(1)[0]), (h * .62, P(1)[0]), (h * .62, P(.965)[0]), (h * .3, P(.93)[0])], u, WHITE, cap0=True, crease=45)
    k = q3(L, 30, 10, 2); t = np.linspace(-1, 1, k + 1); X, Z = np.meshgrid(t, -t); r = np.maximum(np.abs(X), np.abs(Z)); K = (np.abs(X) ** 4 + np.abs(Z) ** 4) ** .25 + 1e-9; X, Z = X * r / K * w * .455, Z * r / K * d * .455; e = np.clip(1 - r ** 6, 0, 1)
    if pid == 'chicken': bl = [(-w * .24, .0, 1.), (0.02 * w, .02 * d, .92), (w * .26, -.01 * d, 1.)]; Y = np.zeros_like(X); 
    if pid == 'chicken':
        for cx, cz, s in bl: a = (X - cx) / (w * .15); b = (Z - cz) / (d * .43); a2 = a + .25 * b; q = np.clip(1 - np.abs(a2) ** 2.6 * (1 + .5 * (b > 0) * b) - np.abs(b) ** 3, 0, 1); Y = np.maximum(Y, q ** .45 * h * .58 * s)
        Y = h * .3 + Y + .05 * fbm(np.stack([X, 0 * X, Z], -1) / 1.4, 3, 3)
    else: G = np.stack([X, 0 * X, Z], -1); worm = np.abs(np.sin(X * 2.2 + 1.8 * vnoise(G / 1.6, 3) + Z * .4)); Y = h * .32 + e ** .5 * h * .52 + (.16 * worm + .1 * vnoise(G / .8, 6)) * e
    m += grid(M(), np.stack([X, Y, Z], 2), meatuv(np.stack([X, Y, Z], 2), w, d, pid), SKIN, lay='meat', crease=80); lb = tag(w * .4, d * .46, False, 3, 3).rx(-90); m += lb.mv(w * .22, h - .06, d * .16); 
    if L == 0:  # stretched film: edges only
        m += loft([(h * .62, P(.985)[0]), (h * .8, P(.9)[0] if False else P(.965)[0])], u, CLEAR, crease=60) if False else M()
    return m
def meatuv(P, w, d, pid): s = 0 if pid == 'groundbeef' else .5; return np.stack([P[..., 0] / w * .96 + .5, s + (.5 - P[..., 2] / d * .96) * .5], -1)
@shape('clamshell', 'flat', per=['strawberry', 'salad'], hero=1, lim0=4000)
def clamshell(w, h, d, L, pid=None):
    from meshes_produce import strawb
    n = q3(L, 28, 18, 10); P = lambda k, e=5: sq(w * k, d * k, n, e); u = P(1)[1]; m = M(); rng_ = rng(5); yb = h * .6; Pq = lambda k, y: np.stack([P(k)[0][:-1, 0], np.full(n, y), P(k)[0][:-1, 1]], 1)
    if pid == 'salad':
        N = q3(L, 74, 18, 4); m += gbox(w * .8, h * .74, d * .78, 2, (3, 2, 3) if L == 0 else (1, 1, 1), 1 if L < 2 else 0, mats=dict.fromkeys(('front', 'back', 'left', 'right', 'top', 'bottom'), SKIN), lay='leafB', y=.3, f=lambda G: G * (1 + .06 * vnoise(G / 2, 3))[..., None], ao=.5)
        for c in m.c: q = c['P']; c['uv'] = np.stack([.12 + .13 * (np.sin(q[:, 0] * .7 + q[:, 2] * .3) + 1), .62 + .12 * (np.sin(q[:, 1] * .9 + q[:, 2] * .4) + 1)], 1)
        for i in range(N):
            f = rng_.integers(0, 6) if L < 2 else i % 4; a, b_ = rng_.random() - .5, rng_.random() - .5; s = q3(L, 5.4, 7.5, 9) * (.8 + .5 * rng_.random()); lf = saladleaf(s, L, i % 5 != 0 and i % 2 or 0 if i % 5 else 1)
            if f < 2: lf.rx(rng_.normal() * 16).ry(rng_.random() * 360).mv(a * w * .66, h * .7 + rng_.random() * .6, b_ * d * .56)
            else: t = (f - 2) * 90; W_, D_ = (w, d) if f % 2 == 0 else (d, w); lf.rx(50 + rng_.normal() * 14).ry(rng_.normal() * 40).mv(a * W_ * .56, h * (.66 + .1 * b_), D_ * .3).ry(t)
            m += lf
    else:
        if L == 0:
            for i in range(14): a = i / 14 * tau; e = max(abs(sin(a)), abs(cos(a))) ** -.6; m += strawb(2).sc(1.1).rx(90 + rng_.normal() * 40).ry(rng_.random() * 360).mv(sin(a) * e * w * .32, h * .22 + (i % 3) * h * .1, cos(a) * e * d * .31)
        nx, nz = q3(L, (5, 4), (4, 3), (3, 2))
        for i in range(nx):
            for j in range(nz): st = strawb(q3(L, 1, 2, 3)); st.sc(q3(L, 1.12, 1.35, 1.75) * (.92 + .2 * rng_.random())).rx(100 + rng_.normal() * 30).ry(rng_.random() * 360); m += st.mv((i - (nx - 1) / 2) * w * .84 / nx + rng_.normal() * .2, h * .6 + rng_.random() * .8 + .9 * (1 - ((i - (nx - 1) / 2) / nx * 2) ** 2) * (1 - ((j - (nz - 1) / 2) / nz * 2) ** 2), (j - (nz - 1) / 2) * d * .84 / nz)
    # clear walls would be drawn solid: a coloured basket (slotted for berries) with the fruit heaped above its rim, and a card on top
    ht = h * (.6 if pid != 'salad' else .5)
    if pid == 'salad' or L: m += loft([(0, P(.83)[0]), (.12, P(.85)[0]), (ht, P(.965)[0]), (ht + .05, P(1)[0]), (ht + .35, P(1)[0]), (ht + .35, P(.955)[0]), (h * .2, P(.88)[0])] if L < 2 else [(0, P(.84)[0]), (ht, P(1)[0])], u, C1, cap0=True, crease=45)
    else:
        for a, W_, D_ in ((0, w, d), (90, d, w), (180, w, d), (270, d, w)):
            nx, ny = (6, 3) if W_ == w else (4, 3); W2 = W_ * .86; o = V((-W2 / 2, 0), (W2 / 2, 0), (W2 / 2, ht), (-W2 / 2, ht)); cw, ch = (W2 - .3) / nx, (ht - .5) / ny; H_ = [V((x, y), (x + cw - .32, y), (x + cw - .32, y + ch - .3), (x, y + ch - .3)) for x in (-W2 / 2 + .3 + cw * np.arange(nx)) for y in (.45 + ch * np.arange(ny))]; q = plate([o] + H_, .16, 0, C1).warp(lambda P_: P_ * np.stack([1 + .13 * P_[:, 1] / ht, 1 + 0 * P_[:, 0], 1 + 0 * P_[:, 0]], 1)); m += q.rx(math.degrees(math.atan2(D_ * .055, ht))).mv(0, .05, D_ * .428).ry(a)
        m += rbox(w * .85, .2, d * .85, .5, 1, C1); m += loft([(ht - .1, P(.955)[0]), (ht, P(1)[0]), (ht + .3, P(1)[0]), (ht + .3, P(.94)[0]), (ht - .1, P(.93)[0])], u, C1, crease=45)
    m += tag(w * .7, d * .66, False, 4, 2, .12).rx(-90).mv(0, h, 0).set(part=1)
    for q in (1, -1): G = np.array([[(x * w * .35, y, q * z) for x in (-1, 1)] for y, z in ((ht + .1, d * .5 + .1), (h - .9, d * .485), (h - .14, d * .33))]); m += leafquad(G if q > 0 else G[:, ::-1], np.array([[(.02, .02 * i + .01), (.47, .02 * i + .01)] for i in range(3)]), None, LABEL, crease=30, part=1)
    return m
def saladleaf(s, L, k):
    n = q3(L, 3, 1, 1); t = np.linspace(0, 1, n + 1); X, V_ = np.meshgrid(V(-.5, 0, .5) if L == 0 else V(-.5, .5), t); Y = .18 * np.abs(X) * 2 + .25 * (V_ - .5) ** 2; u0, v0 = [(0, .5), (.5, .5), (0, .5), (.5, .5)][k]; return leafquad(np.stack([X * s * .62, Y * s * .6, (.5 - V_) * s], 2), np.stack([u0 + .25 + X * .48, v0 + .01 + V_ * .48], 2), 'leafB')
@shape('punnet', 'flat', lim1=460)
def punnet(w, h, d, L, pid=None):
    from meshes_produce import mushroomcap
    n = q3(L, 28, 18, 10); P = lambda k, e=6: sq(w * k, d * k, n, e); u = P(1)[1]; yb = h * .74; m = loft([(0, P(.82)[0]), (.15, P(.85)[0]), (yb, P(.96)[0]), (yb + .1, P(1)[0]), (yb + .4, P(1)[0]), (yb + .4, P(.95)[0]), (h * .3, P(.88)[0])], u, C1, cap0=True, crease=45); g = rng(8); nx, nz = (4, 3)
    if L == 2: m += lumps(w * .46, d * .46, yb, .6, 4, SKIN, 1, 3, part=0, n=3, lay=None); m.c[-1]['mat'][:] = WHITE
    else:
        for i in range(nx):
            for j in range(nz): a = mushroomcap(1.95 + g.random() * .25, q3(L, 0, 1, 1)); m += a.rx(g.normal() * 14).rz(g.normal() * 14).ry(g.random() * 360).mv((i - 1.5) * w * (.2 if j == 1 else .178), yb - 1.7 + g.random() * .5, (j - 1) * d * .245)
    m += tag(w * .5, d * .8, False, 5, 1).rx(-90).warp(lambda Q: Q + np.stack([0 * Q[:, 0], .2 * np.cos(Q[:, 0] / w * 4), 0 * Q[:, 0]], 1)).mv(w * .1, h - .2, 0).set(part=1); return m
