"""Household, kitchen, home, clothes, toys, books."""
from meshes_parts import *
from meshes_packs import CATP, rr2, ovalbottle, boxfill, tub, blister, ringband
BX = ('front', 'back', 'left', 'right', 'top', 'bottom')
def solidbox(w, h, d, r, n, k, mat, f=None, y=0, lay=None, skip=(), **kw): return gbox(w, h, d, r, n, k, f, dict.fromkeys(BX, mat), skip=skip, y=y, lay=lay, **kw)
def label(pid, back=False, nx=1, ny=1, k=1, curl=0): P = CATP.get(pid); w, h = tagsize(P) if P else (8, 5); return tag(w * k, h * k, back, nx, ny, curl)
def hangtag(pid, k=1.):
    """card tag on a string"""
    m = label(pid, True, k=k).rz(6); w, h = tagsize(CATP[pid]); h *= k; m += sweep(spline([(0, h * .42, .02), (.4, h * .75, .3), (.1, h * 1.05, -.4)], 5), .05, 4, WHITE, None); return m
# ---------- cleaning ----------
@shape('bucket', 'wrap', lim2=160)
def bucket(w, h, d, L, pid=None):
    r = w / 2; hb = h; b = r * .74; s = q3(L, 40, 22, 12); at = lambda t: lerp(b, r * .95, t); lab = (h * .22, h * .72)
    p = [(0, .4), (b * .94, .35), (b * .96, 0, .15), (b, .1, .15), (at(.22), lab[0]), (at(.72), lab[1]), (at(.85), h * .85), (at(.86) + .35, h * .855, .1), (at(.88) + .35, h * .885, .1), (at(.89), h * .89), (at(.985), h * .975), (r, h * .98, .15), (r, h, .15), (r * .95, h, .1), (at(.97) - .3, h * .965), (b - .3, .9), (0, .8)]
    m = lathe(fil(p, 1), s, C1, label=lab, crease=45) if L < 2 else lathe([(0, 0), (b, 0), (at(.22), lab[0]), (at(.72), lab[1]), (r, h), (r * .93, h), (b, 1.5), (0, 1.2)], s, C1, label=lab)
    if L < 2:
        t = np.linspace(-1, 1, q3(L, 19, 9, 3)); hy = h * .9; P = np.stack([np.sin(t * pi / 2) * (r * 1.0), hy - .4 - np.cos(t * pi / 2) * h * .3, np.cos(t * pi / 2) * r * .97 + .5], 1); P = P if True else P; m += sweep(P, .19, q3(L, 6, 4, 3), METAL, crease=70); m += sweep(P[len(P) // 2 - 2:len(P) // 2 + 3], .75, q3(L, 10, 6, 3), WHITE)
        for s_ in (1, -1): m += solidbox(2.2, 2.6, .9, .3, (1, 1, 1), 1, C1).ry(90).mv(s_ * (r * .95 + .1), h * .845, .6)
    return m
@shape('mop')
def mop(w, h, d, L, pid=None):
    m = M(); s = q3(L, 12, 6, 4); m += lathe(fil([(0, h * .13), (1.25, h * .13), (1.25, h - 1.5, .3), (1.1, h - .2, .6), (0, h)], 2 if L == 0 else 1), s, WOOD, crease=50); m += rod((0, h - 13, 0), (0, h - 1, 0), 1.45, s, C3, 'round') if L == 0 else M()
    if L < 2: m += lathe(fil([(0, h * .12), (2.6, h * .125, .3), (2.2, h * .15, .4), (1.6, h * .19, .3), (1.6, h * .23), (1.25, h * .235)], 1), s, C2, crease=45)
    g = rng(2); n = q3(L, 34, 9, 0)
    for i in range(n): a = i * 2.4; q = sqrt((i + .5) / n); x, z = cos(a) * q, sin(a) * q; e = g.normal(size=3) * .6; m += sweep(spline([(x * 1.6, h * .135, z * 1.4), (x * w * .3, h * .1, z * d * .3), (x * w * .4 + e[0], h * .045, z * d * .42 + e[1]), (x * w * .5 + e[2], .6, z * d * .5)], q3(L, 5, 2, 1)), .62 if L == 0 else 1.3, q3(L, 5, 3, 3), WHITE, 'flat', lay='rope', crease=80)
    if L == 2: m += lathe([(0, 0), (w / 2, 0), (w * .3, h * .1), (1.5, h * .15)], 6, WHITE, lay='rope').sc(1, 1, d / w)
    return m
@shape('broom')
def broom(w, h, d, L, pid=None):
    m = M(); s = q3(L, 12, 6, 4); y0 = h * .085; ang = 7
    m += lathe(fil([(0, 0), (1.25, 0), (1.25, h * .9 - 1.4, .3), (1.05, h * .9 - .1, .5), (0, h * .9)], 2 if L == 0 else 1), s, WOOD, crease=50).mv(0, h * .1, 0)
    m += solidbox(w, 3.4, d * .8, .7, (1, 1, 1), q3(L, 2, 1, 0), WOOD, y=h * .055); 
    if L < 2: m += lathe(fil([(2.2, h * .078), (2.2, h * .083, .1), (1.7, h * .1, .4), (1.7, h * .125, .1), (1.25, h * .125)], 1), s, C3, crease=45)
    g = rng(5)
    if L == 0:
        nx, nz = 15, 5
        for i in range(nx):
            for j in range(nz): x, z = (i - (nx - 1) / 2) * w / nx, (j - (nz - 1) / 2) * d * .7 / nz; m += lathe([(1.05, .0), (.95, h * .02), (.6, h * .057)], 6, RUB if False else C2, lay='rope').lin(np.eye(3), (x + g.normal() * .15, 0, z + g.normal() * .15))
        m.c[-1]
    else: m += solidbox(w * .99, h * .057, d * .92, 0, (1, 1, 1), 0, C2, lay='rope')
    return m
@shape('trashcan')
def trashcan(w, h, d, L, pid=None):
    n = q3(L, 32, 12, 4); P = lambda k, z=0: sq(w * k, d * k, n, 5)[0]; u = sq(w, d, n, 5)[1]; yb = h * .8
    m = loft([(.6, P(.7)), (0, P(.74)), (.5, P(.76)), (yb, P(.95)), (yb, P(.92))], u, C1, cap0=True, crease=45) if L < 2 else loft([(0, P(.76)), (yb, P(.95))], u, C1, cap0=True)
    lid = loft([(yb - 1, P(.985)), (yb + .3, P(1)), (yb + 2.5, P(1)), (yb + 4, P(.98)), (yb + h * .1, P(.93)), (h - 1.4, P(.7)), (h - 1.4, P(.62))] if L < 2 else [(yb, P(1)), (yb + 3, P(1)), (h, P(.6))], u, C3, cap1=L == 2, crease=40); lid.set(part=1); m += lid
    if L < 2:  # swing flap
        X = np.linspace(-1, 1, 3); t = np.linspace(-1, 1, q3(L, 9, 4, 2)); G = np.array([np.stack([X * w * .31, np.full(3, h - .3 - 2.2 * tt * tt), np.full(3, -tt * d * .3)], 1) for tt in t[::-1]])[::-1]; G = G[:, :] ; m += leafquad(G, None, None, C3, crease=50, part=1)
        m += loft([(yb - .2, P(.92)), (3, P(.73))], u, C1, part=2, crease=60)
    P0 = CATP.get(pid); lw, lh = tagsize(CATP['trashcan']); m += label('trashcan').rx(-math.degrees(math.atan2(d * .095, yb)) * -1).mv(0, h * .45, d * .5 * lerp(.76, .95, h * .45 / yb) + .12); return m
# ---------- small packs ----------
@shape('firstaidbox', 'box')
def firstaidbox(w, h, d, L, pid=None):
    if L == 2: return gbox(w, h * .9, d, 0, (1, 1, 1), 0)
    H = h * .9; m = gbox(w, H, d, 1.6, (1, 1, 1), q3(L, 3, 1, 0), crease=50); s = q3(L, 1, 1, 0)
    if L == 0:
        P, u = rr(w + .25, H + .25, 1.75, 4, False); q = P[:-1] * V(1, -1); q = q if area2(q) > 0 else q[::-1]; m += plate([q, inset(q, .5)], .5, .12, WHITE).mv(0, H / 2, 0)
        for x in (-.28, .28): m += solidbox(2.2, 1.6, 1.4, .25, (1, 1, 1), 1, C2).mv(x * w, H - .95, 0) if False else solidbox(2.4, .7, 2.2, .25, (1, 1, 1), 1, C2).mv(x * w, H - .25, 0)
    m += sweep(spline([(-w * .2, H - .2, 0), (-w * .19, h - 1., 0), (-w * .13, h - .45, 0), (w * .13, h - .45, 0), (w * .19, h - 1., 0), (w * .2, H - .2, 0)], q3(L, 14, 5, 2)), (.42, .85), q3(L, 8, 5, 3), WHITE, up=(0, 0, 1)); return m
@shape('pillbox', 'box')
def pillbox(w, h, d, L, pid=None): return carton(w, h, d, L, content=boxfill('') if L == 0 else None)
@shape('wipesbox', 'box')
def wipesbox(w, h, d, L, pid=None):
    m = gbox(w, h * .97, d, 1.6 if L < 2 else 0, (1, 1, 1), q3(L, 3, 1, 0), crease=50)
    if L == 2: return m
    y = h * .97; m += plate([rr2(w * .52, d * .56, 1.2, q3(L, 4, 1, 0))], h * .05, .12, WHITE, 1, back=False).rx(-90).mv(0, y, 0).set(part=1); m += plate([rr2(3, 1.2, .5)], .3, .08, C3).rx(-90).mv(0, y + .15, d * .28).set(part=1)
    if L == 0: m += plate([ell(w * .2, d * .15, 16)], .1, 0, RUB, back=False).rx(-90).mv(0, y - .02, 0).set(part=2); X, Z = np.meshgrid(np.linspace(-2, 2, 6), np.linspace(1, -1, 5)); m += leafquad(np.stack([X * (1 + .2 * Z), y + 1.6 * np.exp(-(X / 1.6) ** 2) * (1 - Z * Z * .3) + .3 * np.sin(Z * 4 + X), Z * 1.3], 2), None, 'paper', WHITE, part=2)
    return m
@shape('filterpack', 'wrap')
def filterpack(w, h, d, L, pid=None):
    r = w / 2; n = q3(L, 72, 24, 8); u = np.arange(n + 1) / n; a = (u - .25) * tau; R = []; pl = 1 + (.03 * np.where(np.arange(n + 1) % 2, 1, -1) if L == 0 else 0); lab = (.25, .75)
    rows = q3(L, [(0, .6), (0, .63), (.12, .7), (.25, .76), (.27, .8), (.75, .8), (.77, .84), (.9, .93), (1., 1.)], [(0, .62), (.25, .76), (.75, .8), (1, 1)], [(0, .62), (1, 1)]); G = []
    for t, k in rows: q = pl if not .25 <= t <= .75 else 1; G.append((None, np.stack([np.sin(a) * r * k * q, np.full(n + 1, t * h), np.cos(a) * r * k * q], 1)))
    m = loft(G, u, WHITE, label=(.25 * h, .75 * h) if L < 2 else None, cap0=True, crease=30)
    inn = [np.stack([np.sin(a) * r * k * q, np.full(n + 1, y * h), np.cos(a) * r * k * q], 1) for k, y, q in ((1., 1., pl), (.66, .5, 1), (.6, .45, 1))]; m += loft([(None, x) for x in inn], None, WHITE, cap1=True, crease=30); return m
# ---------- kitchen ----------
@shape('pot')
def pot(w, h, d, L, pid=None):
    r = min(d / 2, w * .37); s = q3(L, 40, 22, 12); hb = h * .8
    if L == 2: m = lathe([(0, 0), (r, 0), (r, hb), (r * .95, hb + .4), (0, hb + 1.2)], s, METAL); m += rbox(w, 1.2, 4, .01, 0, METAL, y=hb * .78); m += cyl(1.6, h - hb, 5, RUB, y=hb, part=1); return m
    m = lathe(fil([(0, .1), (r * .8, 0, .3), (r * .97, .1, .5), (r * .98, .9, .1), (r, 1., .1), (r, hb - .3, .1), (r * 1.03, hb, .1), (r * .97, hb, .05), (r * .97, 1.3, .8), (0, 1.1)], 2 if L == 0 else 1), s, METAL, crease=45)
    lid = lathe(fil([(r * .95, hb - .2), (r * 1.035, hb + .05), (r * 1.035, hb + .3, .1), (r * .9, hb + .7, .5), (r * .4, hb + 1.7, 2), (1.2, hb + 1.8), (1., hb + 2.3), (1.9, hb + 2.9, .3), (1.8, h - .1, .4), (0, h)], 2 if L == 0 else 1), s, METAL, mats=lambda a, y, i: RUB if y > hb + 2. and a < 2.2 else METAL, part=1, crease=45); m += lid
    for s_ in (1, -1): x = r * .99; m += sweep(spline([(s_ * x, hb * .72, 3.4), (s_ * (x + 1.6), hb * .75, 3.3), (s_ * (w / 2 - .5), hb * .77, 1.8), (s_ * (w / 2 - .5), hb * .77, -1.8), (s_ * (x + 1.6), hb * .75, -3.3), (s_ * x, hb * .72, -3.4)], q3(L, 14, 6, 3)), (.42, .6), q3(L, 8, 5, 3), METAL)
    m.liq = (1.2, hb * .9); return m
@shape('pan', lim2=160)
def pan(w, h, d, L, pid=None):
    r = w / 2; s = q3(L, 40, 22, 12); z = d / 2 - r; hb = h * .78
    p = [(0, .1), (r * .72, 0, .3), (r * .8, .3, .8), (r * .97, hb - .1, .3), (r, hb, .1), (r * .985, hb + .12, .05), (r * .95, hb - .1, .3), (r * .77, .75, .8), (0, .5)]; m = lathe(fil(p, 2 if L == 0 else 1 if L == 1 else 0), s, METAL, mats=lambda a, y, i: C1 if i > (10 if L == 0 else 7 if L == 1 else 4) else METAL, crease=45).mv(0, 0, z)
    zz = z - r; H = spline([(0, hb * .7, zz + .5), (0, hb * .9, zz - 2.5), (0, h - .9, zz - 6), (0, h - .8, zz - 11), (0, h - 1.2, -d / 2 + .3)], q3(L, 12, 4, 2)); m += sweep(H, (np.interp(np.linspace(0, 1, len(H)), [0, .15, .5, .9, 1], [.4, .5, .75, .8, .4]), np.interp(np.linspace(0, 1, len(H)), [0, .12, .3, .8, 1], [1.7, .9, 1.25, 1.5, .9])), q3(L, 12, 6, 4), RUB, crease=60)
    if L == 0:
        for x in (-.8, .8): m += ball((.38, .2, .38), 8, 4, CHROME).mv(x, hb * .82, zz + 1.35)
        m += solidbox(4.2, 1.6, .5, .2, (1, 1, 1), 1, METAL).mv(0, hb * .4, zz + .55)
    m.liq = (.6, hb * .8); return m
@shape('kettle', lim1=640, lim2=160)
def kettle(w, h, d, L, pid=None):
    r = d / 2 * .97; s = q3(L, 36, 22, 12); yb = h * .56; m = lathe(fil([(0, .1), (r * .86, 0, .4), (r, 1.5, 1.8), (r * .98, h * .2, 3), (r * .78, h * .44, 4), (r * .42, yb, 1.5), (r * .42, yb + .25)] if L < 2 else [(0, 0), (r * .9, 0), (r, h * .15), (r * .8, h * .42), (0, yb + .5)], q3(L, 4, 1, 0)), s, C1, crease=60)
    if L < 2: m += lathe(fil([(r * .43, yb + .2), (r * .45, yb + .3), (r * .43, yb + .6, .1), (r * .2, yb + 1.3, .4), (.5, yb + 1.4), (.45, yb + 1.8), (1., yb + 2.3, .2), (.9, yb + 3., .3), (0, yb + 3.1)], 2 if L == 0 else 1), s, C1, mats=lambda a, y, i: RUB if y > yb + 1.6 else C1, part=1, crease=50); m += lathe([(r * .86, 0), (r * .985, 1.35), (r * .995, 1.5)], s, METAL).mv(0, .02, 0) if False else M()
    x0 = -w / 2; m += sweep(spline([(-r * .72, h * .24, 0), (-r * .98, h * .34, 0), (x0 + 1.0, h * .47, 0)], q3(L, 6, 3, 1)), np.linspace(2.2, 1.15, q3(L, 7, 4, 2)), q3(L, 14, 6, 4), C1, crease=60)
    if L < 2: m += lathe(fil([(1.2, 0), (1.5, .1, .1), (1.5, 1.5, .3), (0, 1.8)], 1), q3(L, 12, 6, 4), RUB, part=1).rz(48).mv(x0 + 1.2, h * .455, 0)
    H = spline([(-r * .62, h * .5, 0), (-r * .72, h * .72, 0), (-r * .5, h * .93, 0), (0, h - .9, 0), (r * .5, h * .93, 0), (r * .72, h * .72, 0), (r * .62, h * .5, 0)], q3(L, 22, 8, 4)); n = len(H); k = np.linspace(0, 1, n); m += sweep(H, (.32, .7), q3(L, 8, 5, 3), METAL, up=(0, 0, 1)); i0, i1 = int(n * .27), int(n * .75) + 1; m += sweep(H[i0:i1], .98, q3(L, 12, 6, 4), RUB, 'round' if L == 0 else 'flat')
    m.liq = (.6, h * .45); return m
@shape('knife')
def knife(w, h, d, L, pid=None):
    """lies on its side, blade towards the front"""
    zt = d / 2; zb = -d / 2; zh = zb + 12.8; n = q3(L, 12, 5, 2)
    z = np.linspace(zh + 1.4, zt, n + 1); t = (z - z[0]) / (z[-1] - z[0]); top = w * .5 * (1 - .62 * t ** 2.2) - .15; bot = -w * .5 + (top[-1] + w * .5) * t ** 3.2; m = M(); sp = .13 * (1 - .75 * t); hh = lambda s: np.stack([np.stack([top, s * sp, z], 1), np.stack([lerp(bot, top, .32), s * sp * .85, z], 1), np.stack([bot, 0 * z, z], 1)])
    A, B = hh(1), hh(-1); G = np.concatenate([A, B[::-1][1:], A[:1]]); G = G.transpose(1, 0, 2); g = grid(M(), G[:, ::-1], None, METAL, crease=8 if L == 0 else 30); m += g
    if L < 2: m += solidbox(1.6, 1.5, 1.5, .3, (1, 1, 1), 1, METAL).mv(.35, -.75, zh + .9)
    P = spline([(-.05, 0, zb), (.1, 0, zb + 2), (-.05, 0, zb + 6), (.2, 0, zh + .3)], q3(L, 10, 4, 1)); k = np.linspace(0, 1, len(P)); m += sweep(P, (np.interp(k, [0, .12, .5, .85, 1], [.62, .92, .82, .9, .8]), np.interp(k, [0, .1, .25, .5, .8, 1], [1.2, 1.6, 1.35, 1.6, 1.25, 1.05])), q3(L, 14, 6, 4), RUB, up=(0, 1, 0), crease=50)
    if L == 0:
        for zz in (2.4, 6, 9.6): m += lathe([(0, 0), (.33, 0), (.3, .06), (0, .07)], 10, CHROME).mv(.05, .8, zb + zz)
        m += seam((-.05, .84, zb + .4), (.2, .86, zh), .05, (0, 1, 0), .5, METAL)
    return m
@shape('scissors')
def scissors(w, h, d, L, pid=None):
    m = M(); zt = d / 2
    for s in (1, -1):
        bl = V((-.15, -1), (.95, -.6), (1.05, 3), (.55, 9.5), (.1, 10.6), (-.15, 10.2)); b = plate([fil([tuple(p) + (.2,) for p in bl], 1 if L == 0 else 0, True)], .22, .09, METAL, crease=25).rx(-90).ry(180).mv(0, .95 + s * .14, .4)
        b.lin(np.diag([s, 1, 1])); b.ry(-s * 3.5); m += b
        o = fil([(.2, 0, .3), (1.1, 1.4, .8), (3.2, 2.6, 1.6), (3.9, 7.4 if s > 0 else 6.2, 1.8), (1.9, 9.6 if s > 0 else 8, 1.6), (.5, 7 if s > 0 else 6, 1.5), (.7, 3.4, 1.2), (-.6, 1.6, .5)], q3(L, 4, 1, 0), True); hl = [o, inset(o if area2(o) > 0 else o[::-1], .78)[::1]] if L < 2 else [o]
        if L < 2: c = o.mean(0) + V(.25, 1.1); a = np.linspace(0, tau, q3(L, 16, 8, 4) + 1)[:-1]; hl = [o, np.stack([c[0] + 1. * np.cos(a), c[1] + (2.4 if s > 0 else 1.7) * np.sin(a)], 1)]
        k = plate(hl, .95, .3, C1, 2 if L == 0 else 1, crease=50).rx(-90).mv(0, h / 2, -.8); k.lin(np.diag([s, 1, 1])); m += k
    if L < 2: m += lathe(fil([(0, 0), (.62, 0), (.62, .15, .08), (0, .22)], 1), q3(L, 14, 7, 4), CHROME).mv(0, h * .82, 1.2)
    return m
@shape('canopener')
def canopener(w, h, d, L, pid=None):
    m = M(); s = q3(L, 10, 6, 4)
    for q in (1, -1): P = spline([(q * .4, 1.6, d * .22), (q * 1.0, 1.6, d * .05), (q * 2.1, 1.6, -d * .2), (q * 1.9, 1.6, -d / 2 + 1)], q3(L, 10, 4, 1)); k = np.linspace(0, 1, len(P)); m += sweep(P, (np.interp(k, [0, .3, .6, 1], [.45, .7, .95, .85]), np.interp(k, [0, .3, 1], [.4, .6, .75])), s, RUB, 'round' if L == 0 else 'flat', crease=60)
    m += plate([fil([(-1.5, -2, .6), (1.5, -2, .6), (1.3, 3.4, .8), (-1.1, 4, .8)], q3(L, 3, 1, 0), True)], .35, .08, METAL).rx(-90).ry(180).mv(0, 2, d * .24)
    if L < 2:
        n = q3(L, 32, 22, 12); a = np.arange(n) / n * tau; r = 1.05 * (1 + .06 * np.where(np.arange(n) % 2, 1, -1)); m += plate([np.stack([r * np.cos(a), r * np.sin(a)], 1)], .3, .04, METAL, crease=25).rx(-90).mv(-.1, 2.55, d * .32); m += plate([ell(.95, .95, q3(L, 20, 8, 4))], .1, .03, CHROME).rx(-90).mv(.9, 1.3, d * .33)
        m += rod((-.1, .7, d * .32), (-.1, 3.6, d * .32), .28, 8, METAL); m += solidbox(5.2, .7, 1.5, .3, (3, 1, 1), 2 if L == 0 else 1, RUB, f=lambda G: G * np.stack([1 + 0 * G[..., 0], 1 + 0 * G[..., 0], .65 + .5 * np.abs(G[..., 0]) / 2.6], -1)).mv(-.1, 3.7, d * .32) if False else solidbox(5.4, 1.4, .8, .35, (4, 1, 1), 2 if L == 0 else 1, RUB, f=lambda G: np.stack([G[..., 0], G[..., 1] * (.6 + .5 * (np.abs(G[..., 0]) / 2.7)), G[..., 2]], -1)).mv(-.1, 3.55, d * .32)
        if L == 0: 
            for z in (.13, .27): m += lathe([(.36, 0), (.33, .12), (0, .15)], 8, CHROME).mv(.4, 2.18, d * z)
    return m
def bowl1(r, h, y, s, L, mat=METAL):
    p = [(0, y + .1), (r * .42, y, .3), (r * .7, y + h * .2, 3), (r * .93, y + h * .68, 4), (r * .975, y + h - .25), (r * 1.0, y + h - .1, .12), (r * .97, y + h + .02, .1), (r * .955, y + h - .3), (r * .91, y + h * .68, 4), (r * .68, y + h * .22, 3), (r * .4, y + .25), (0, y + .3)]; return lathe(fil(p, q3(L, 3, 1, 0)), s, mat, crease=60)
@shape('bowl', lim1=900, lim2=160)
def bowl(w, h, d, L, pid=None):
    r = w / 2; m = bowl1(r, h * .8, 0, q3(L, 40, 22, 12), L)
    if L < 2: m += bowl1(r * .84, h * .72, h * .16, q3(L, 32, 22, 12), 1 if L == 0 else 2); m += bowl1(r * .68, h * .62, h * .37, q3(L, 28, 18, 10), 1 if L == 0 else 2)
    m.liq = (.5, h * .7); return m
@shape('strainer', lim1=360, lim2=160)
def strainer(w, h, d, L, pid=None):
    r = w / 2; z = d / 2 - r; s = q3(L, 28, 18, 10); hb = h * .86; m = M(); p = [(0, 0), (r * .35, .25), (r * .65, hb * .3), (r * .85, hb * .62), (r * .95, hb)] if L < 2 else [(0, 0), (r * .7, hb * .35), (r * .95, hb)]
    p = spline([(*q, 0) for q in p], q3(L, 8, 4, 2))[:, :2]; a = lathe(p, s, LEAF, lay='mesh', crease=80, tile=9.); b = lathe(p[::-1] * V(.985, 1) + V(0, .05), s, LEAF, lay='mesh', crease=80, tile=9.); 
    if L == 0:  # wires standing out of the mesh
        for k in range(0): t = pi * k / 12; Q = np.array([(q[0] * sin(t), q[1] + .02, q[0] * cos(t)) for q in p[::-1]] + [(-q[0] * sin(t), q[1] + .02, -q[0] * cos(t)) for q in p[1:]]); m += sweep(Q, .06, 3, METAL, None)
    m += a; m += b; R = circ(r * .96, s, hb)[:-1]; m += sweep(R, .32, q3(L, 6, 4, 3), METAL, closed=True)
    H = [(0, hb, -r * .95), (0, hb + .3, -r - 3), (0, hb + .5, -r - 7), (0, hb + .3, z * -2 - r + .6)]; zz = -d / 2 - z + .4; H = spline([(0, hb, -r * .95), (0, hb + .25, -r - 3), (0, hb + .5, (zz - r) / 2 - 2), (0, hb + .3, zz)], q3(L, 10, 3, 1)); k = np.linspace(0, 1, len(H)); m += sweep(H, (np.interp(k, [0, .3, .35, 1], [.3, .35, .75, .7]), np.interp(k, [0, .3, .35, .8, 1], [.5, .5, 1.1, 1.3, .8])), q3(L, 10, 5, 4), C2, mats_ if False else 'flat', crease=60)
    if L < 2: m += sweep(spline([(-1.6, hb, r * .95), (-1.4, hb - .1, r + .4), (1.4, hb - .1, r + .4), (1.6, hb, r * .95)], 6), .22, 5, METAL)
    return m.mv(0, 0, z)
@shape('funnel')
def funnel(w, h, d, L, pid=None):
    r = w / 2; s = q3(L, 36, 22, 12); m = lathe(fil([(.55, 0), (.75, 0), (1.05, h * .4, .8), (r * .95, h * .88, .5), (r * .97, h - .3), (r, h - .2, .08), (r, h, .05), (r * .93, h, .05), (r * .92, h * .89), (.85, h * .42), (.55, 0)] if L < 2 else [(.7, 0), (1, h * .4), (r, h), (r * .92, h), (.8, h * .42), (.6, 0)], 2 if L == 0 else 1), s, C1, crease=45)
    if L < 2: m += plate([ell(1.5, 1.1, 12), ell(1., .65, 8)], .35, .1, C1).rx(-90).mv(r + .7 - .9, h - .15, 0) if False else M(); m += lathe(fil([(.5, h * .3), (.7, h * .3), (1., h * .62, .6), (r * .55, h * .94, .4), (r * .56, h * .99), (r * .51, h * .99), (r * .5, h * .95), (.75, h * .64)], 1), q3(L, 26, 18, 10), C1, crease=45)
    return m
@shape('pitcher', lim1=560)
def pitcher(w, h, d, L, pid=None):
    n = q3(L, 32, 22, 12); bw = w * .72; ox = -w * .1; P = lambda k, e=2.8, q=1: sq(bw * k, d * .97 * k * q, n, e); u = P(1)[1]; yt = h * .86
    def ring(k, y, sp=0): p = P(k)[0].copy(); f = sstep(-.25 * bw, -.5 * bw, p[:, 0]); p[:, 0] -= f * sp * (1 - np.clip(np.abs(p[:, 1]) / (d * .3), 0, 1)) ; return np.stack([p[:, 0] + ox, np.full(len(p), y), p[:, 1]], 1)
    if L == 2: m = loft([(None, ring(.85, 0)), (None, ring(1, yt)), (None, ring(1.02, h * .93))], u, CLEAR, cap0=True, cap1=True, capmat=C3)
    else:
        m = loft([(None, ring(.82, 0)), (None, ring(.88, .4)), (None, ring(.92, h * .3)), (None, ring(.97, h * .6)), (None, ring(1., yt, 1.8))], u, CLEAR, cap0=True, crease=60)
        lid = loft([(None, ring(1.0, yt - .1, 1.9)), (None, ring(1.035, yt, 2.2)), (None, ring(1.035, yt + 1.5, 2.2)), (None, ring(.95, h - .7, 1.2)), (None, ring(.82, h - .1, .4))], u, C3, cap1=True, part=1, crease=40); m += lid; m += plate([rr2(bw * .42, d * .5, 1.5)], .4, .15, WHITE).rx(-90).mv(ox + .5, h - .05, 0).set(part=1)
        m += loft([(None, ring(.6, h * .42)), (None, ring(.72, h * .5)), (None, ring(.9, yt - .2))], u, WHITE, cap0=True, crease=50); m += cyl(2.6, h * .28, q3(L, 20, 8, 5), WHITE, .3, y=h * .16).mv(ox)
        if L == 0: m += lathe([(2.65, h * .2), (2.65, h * .24)], 20, C3).mv(ox)
    x1 = w / 2 - .85; m += sweep(spline([(bw / 2 + ox - .6, yt + .3, 0), (x1 - 1.5, yt + .6, 0), (x1, h * .78, 0), (x1 - .1, h * .5, 0), (x1 - .8, h * .27, 0), (bw / 2 + ox - .9, h * .2, 0)], q3(L, 16, 6, 3)), (.62, 1.25), q3(L, 12, 6, 4), C3, up=(0, 0, 1) if False else None, crease=60)
    m += label('pitcher').ry(0).mv(ox + 1.2, h * .5, d * .485 * .97 + .06); m.liq = (.4, h * .6); return m
@shape('jarpack', 'box', lim0=2600, lim1=560)
def jarpack(w, h, d, L, pid=None):
    """tray of jars in shrink film, printed sleeve"""
    nx, nz = 4, 3; m = M(); tr = h * .42
    if L == 2: m = gbox(w, h * .8, d, 0, (1, 1, 1), 0); m += solidbox(w * .94, h * .2, d * .94, 0, (1, 1, 1), 0, C3, y=h * .8); return m
    from meshes_packs import jarclear
    m += gbox(w, tr, d, .3, (1, 1, 1), 1, skip=('top',)); 
    for c in m.c: c['uv'][:, 1] *= 1
    px, pz = w * .985 / nx, d * .985 / nz; j = M(); r = min(px, pz) / 2 * .97; s = q3(L, 18, 6, 4)
    j += lathe(fil([(r, tr * .5), (r, h * .72, .9), (r * .83, h * .83), (r * .83, h * .87)], 2 if L == 0 else 0), s, CLEAR, crease=60); j += lathe(fil([(r * .86, h * .86), (r * .88, h * .89), (r * .86, h * .99, .1), (r * .7, h, .05), (r * .67, h - .1), (0, h - .08)], 1 if L == 0 else 0), s, C3, mats=lambda a, y, i: METAL if a < r * .68 and L == 0 else C3, crease=40)
    if L == 0: j += lathe([(r * 1.004, h * .5), (r * 1.004, h * .66)], s, CLEAR)
    for i in range(nx):
        for k in range(nz): m += j.copy().mv((i - (nx - 1) / 2) * px, 0, (k - (nz - 1) / 2) * pz)
    m += solidbox(w - .8, .3, d - .8, 0, (1, 1, 1), 0, CARD, y=tr * .5); return m
@shape('foodbox')
def foodbox(w, h, d, L, pid=None):
    m = M(); n = q3(L, 28, 12, 4); 
    def one(w, h, d, y, L):
        P = lambda k: sq(w * k, d * k, n, 7)[0]; u = sq(w, d, n, 7)[1]; yl = h * .84
        a = loft([(y, P(.84)), (y + .3, P(.88)), (y + yl, P(.95))] if L < 2 else [(y, P(.86)), (y + yl, P(.95))], u, CLEAR, cap0=True, crease=50); a += loft([(y + yl - .3, P(.97)), (y + yl - .1, P(1)), (y + h - .5, P(1)), (y + h - .15, P(.98)), (y + h - .1, P(.9)), (y + h - .5, P(.86))] if L < 2 else [(y + yl, P(1)), (y + h, P(.98))], u, C1 if False else C3, cap1=True, part=1, crease=40); return a
    m += one(w, h * .58, d, 0, L); m += one(w * .86, h * .43, d * .86, h * .57, L)
    if L == 0:
        for s in (1, -1): m += solidbox(4, 2., .4, .15, (1, 1, 1), 1, C3).mv(0, h * .4, s * (d / 2 + .02)).set(part=1)
    m += label('foodstorage', k=.45).mv(0, h * .2, d * .455); m.liq = (.4, h * .44); return m
@shape('cooler')
def cooler(w, h, d, L, pid=None):
    m = M(); k = q3(L, 3, 1, 0); hb = h * .8; bw, bd = w * .92, d * .94; m += solidbox(bw, hb, bd, 2.2, (1, 1, 1), k, C1, f=lambda G: G * np.stack([.95 + .05 * G[..., 1] / hb, 1 + 0 * G[..., 1], .94 + .06 * G[..., 1] / hb], -1), skip=('top',) if L < 2 else ())
    m += solidbox(bw * 1.03, h * .2, bd * 1.05, 1.8, (1, 1, 1), k, C3, y=hb).set(part=1)
    if L < 2:
        m += solidbox(bw * .8, .5, bd * .7, .2, (1, 1, 1), 1, C3, y=h - .4).set(part=1); 
        for s in (1, -1): x = s * bw / 2 * .985; m += solidbox(2.0, 3.6, bd * .5, .8, (1, 1, 1), 1, C3).mv(x + s * .4, hb * .74, 0); m += sweep(spline([(x + s * .8, hb * .74, bd * .26), (x + s * 2., hb * .62, bd * .22), (w / 2 * s - s * .6, hb * .5, 0 + bd * .14), (w / 2 * s - s * .6, hb * .5, -bd * .14), (x + s * 2., hb * .62, -bd * .22), (x + s * .8, hb * .74, -bd * .26)], q3(L, 12, 5, 3)), .7, q3(L, 8, 5, 3), C3)
        R, u = rr(bw * .86, bd * .82, 1.5, 2, False); m += loft([(hb - .1, R * 1.1), (hb - .1, R), (3, R * .95)], None, WHITE, cap1=False, part=2, crease=40); m += plate([rr2(bw * .82, bd * .78, 1.4)], .1, 0, WHITE, back=False).rx(-90).mv(0, 3, 0).set(part=2)
        m += solidbox(5, 4.4, 1.2, .5, (1, 1, 1), 1, C3).mv(0, hb - 2.4, bd / 2 * .99); m += rod((bw * .36, 4, bd * .47), (bw * .36, 4, bd * .53), 1.6, 12, C3)
    m += label('cooler').mv(0, hb * .5, bd * .485 + .35); return m
@shape('thermos', 'wrap')
def thermos(w, h, d, L, pid=None):
    r = w / 2; s = q3(L, 32, 22, 12); lab = (h * .16, h * .66)
    if L == 2: return lathe([(0, 0), (r, 0), (r, h * .8), (r * .95, h * .8), (r * .9, h), (0, h)], s, C3, label=lab)
    m = lathe(fil([(0, .3), (r * .8, .25), (r * .9, 0, .1), (r, .15, .15), (r, 2., .02), (r * .98, 2.1), (r * .985, h * .16), (r * .985, h * .66), (r * .98, h * .7), (r, h * .71, .03), (r, h * .74, .1), (r * .8, h * .77, .3), (r * .8, h * .79)], 2 if L == 0 else 1), s, METAL, mats=lambda a, y, i: C1 if 2.05 < y < h * .702 else METAL, label=lab, crease=40)
    m += lathe([(r * .7, h * .79), (r * .62, h * .5)], 20, METAL, part=2); m += lathe(fil([(r * .84, h * .76), (r * .97, h * .765, .05), (r * .97, h * .8, .05), (r * .94, h * .81), (r * .88, h - .5, .4), (r * .75, h, .3), (0, h)], 2 if L == 0 else 1), s, METAL, part=1, crease=40)
    m += plate([rr2(1.6, 2.4, .6)], .12, .04, C2).mv(0, 0, 0).set(part=1).mv(0, h * .9, r * .93) if False else M(); m.liq = (.4, h * .74); return m
@shape('mug', lim2=160)
def mug(w, h, d, L, pid=None):
    r = d / 2; s = q3(L, 36, 22, 12); x = -w / 2 + r; m = lathe(fil([(0, .4), (r * .72, .35), (r * .78, 0, .1), (r * .84, .05, .15), (r * .97, h * .16, 1), (r, h * .5), (r * .985, h - .15, .1), (r * .95, h, .1), (r * .91, h - .15, .1), (r * .9, h * .2, .9), (r * .6, .7), (0, .65)] if L < 2 else [(0, 0), (r * .85, 0), (r, h * .2), (r, h), (r * .9, h), (r * .88, .8), (0, .7)], 2 if L == 0 else 1), s, C1, crease=60, mats=(lambda a, y, i: C2 if y < h * .13 and a > r * .8 and False else C1)).mv(x)
    m += sweep(spline([(x + r * .93, h * .8, 0), (x + r * 1.25, h * .84, 0), (w / 2 - .55, h * .68, 0), (w / 2 - .6, h * .42, 0), (x + r * 1.18, h * .24, 0), (x + r * .92, h * .24, 0)], q3(L, 16, 6, 3)), (.46, .75), q3(L, 10, 6, 4), C1, crease=70, up=(0, 0, 1) if False else None); m.liq = (.7, h * .88); return m
@shape('board')
def board(w, h, d, L, pid=None):
    m = M(); n = q3(L, 7, 3, 1); g = rng(4); k = q3(L, 3, 1, 0); o = rr2(w, d, 1.8, q3(L, 4, 2, 0)); hl = rr2(9, 2.2, 1., q3(L, 4, 1, 0), 0, d / 2 - 3.2); m += plate([o, hl] if L < 2 else [o], h, .3, WOOD, 2 if L == 0 else 1).rx(-90).mv(0, h / 2, 0)
    for c in m.c: c['grain'] = 2
    if L == 0:
        for i in range(1, 6): x = -w / 2 + w * i / 6; m += seam((x, h, -d / 2 + 4.6), (x, h, d / 2 - 1), .05, ao=.55, mat=WOOD, uv=(3, 3))
        q = rr2(w - 3, d - 7, 1.6, 4, 0, -2.2); m += plate([q, inset(q, .7)], .02, 0, WOOD, back=False).rx(-90).mv(0, h + .012, 0).set(ao=.62)
    return m
# ---------- cloth ----------
@shape('pillowbed')
def pillowbed(w, h, d, L, pid=None):
    m = bag(w, d, h, L, (0, 0), 2.6, wr=.35, seed=8, pinch=.035, mat=CLOTH, serr=False, fill=lambda t: np.clip(4 * t * (1 - t), 0, 1) ** .52, n=q3(L, (18, 14), (6, 5), (3, 2)), lay='cloth'); 
    def f(P): X, Y = P[:, 0] / w * 2, P[:, 1] / d * 2 - 1; k = 1 + .045 * (np.abs(X) * np.abs(Y)) ** 2; return P * np.stack([k, 1 + 0 * k, 1 + 0 * k], 1)
    m.warp(f); m = lie(m).mv(0, h / 2, d / 2)
    if L == 0:  # piped seam
        x = np.linspace(-1, 1, 14); o = np.vstack([np.stack([x * .985, 0 * x + 1], 1), np.stack([0 * x + 1, -x * .985], 1), np.stack([-x * .985, 0 * x - 1], 1), np.stack([0 * x - 1, x * .985], 1)]); 
    from scipy.interpolate import griddata; t_ = label('pillow', nx=6, ny=4, k=.7).rx(-90); q_ = np.vstack([c['P'] for c in m.c]); q_ = q_[q_[:, 1] > h * .5]; p_ = t_.c[0]['P']; p_[:, 1] = griddata(q_[:, [0, 2]], q_[:, 1], p_[:, [0, 2]], 'linear', h) + .2; m += t_; return m
def foldstack(w, h, d, n, L, mat=CLOTH, lay='cloth', seed=1, mat2=None, th=None):
    """folded cloth: rounded folds in front, loose layers at the sides"""
    m = M(); seed = seed + 13 * NOW.VAR; g = rng(seed); t = h / n; sl = [(g.normal() * .012 * w, g.normal() * .016 * d, g.normal() * 1.3) for _ in range(n)]
    for i in range(n):
        ww = w * (.99 - .012 * g.random()); y = i * t; k = q3(L, 5, 2, 1); a = np.linspace(-pi / 2, pi / 2, k + 1); z1 = d / 2 * (.985 + .015 * g.random()); nz = q3(L, 6, 2, 1); prof = [(-d / 2, y + t * .06)] + [(-d / 2 + d * j / nz, y + .02) for j in range(1, nz)] + [(z1 - t / 2 + t / 2 * cos(q), y + t / 2 + (t / 2 * 1.04) * sin(q)) for q in a] + [(d / 2 - d * j / nz, y + t * 1.0) for j in range(1, nz)] + [(-d / 2, y + t * .94)]
        nx = q3(L, 14, 4, 1); x = np.linspace(-ww / 2, ww / 2, nx + 1); G = []
        for z, yy in prof: e = (.2 * vnoise(np.stack([x / 5, np.full(nx + 1, yy / 2), np.full(nx + 1, z / 6)], 1), seed + i) + .16 * vnoise(np.stack([x / 2.2, np.full(nx + 1, yy), np.full(nx + 1, z / 9)], 1), seed + i + 40)) * (L < 2); dr = .12 * t * np.abs(x / ww * 2) ** 8; G.append(np.stack([x, np.clip(yy + e * min(t, 2.) * .5 - dr * (yy - y > t * .5) + dr * (yy - y < t * .5) * .5, 0.0, 1e9), np.full(nx + 1, z) + .1 * vnoise(np.stack([x / 3, 0 * x + yy, 0 * x], 1), 9 + i) * (L < 2)], 1))
        G = np.array(G); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(G[:, 0], axis=0), axis=1))]; U = np.stack([np.repeat(x[None], len(G), 0), np.repeat(s[:, None], nx + 1, 1)], 2); mt = mat if mat2 is None or i % 2 == 0 else mat2; sag = lambda P, k=i: P + np.stack([0 * P[:, 0] + (sl[k][0] if L < 2 else 0), -.07 * t * (k + 1) * np.clip(np.abs(P[:, 0]) / ww * 2 - .45, 0, 1) ** 2 * (1 + .6 * np.sin(k * 2.1 + seed + np.sign(P[:, 0]))) * (P[:, 1] > .3) * (L < 2), 0 * P[:, 0] + (sl[k][1] if L < 2 else 0)], 1); m += grid(M(), G, U, mt, lay=lay, crease=75).warp(sag).ry(sl[i][2] if L < 2 else 0)
        for s_ in (1, -1):  # open sides: a zigzag of inner folds
            E = G[:, -1 if s_ > 0 else 0]; h2 = len(E) // 2; A, B = E[:h2 + 1], E[::-1][:len(E) - h2]; q = min(len(A), len(B)); A, B = A[:q], B[:q]; rows = []; kk = 5 if L == 0 else 1
            for j in range(kk + 1): f = j / kk; rows.append(A * (1 - f) + B * f + V(-s_ * (.35 * (j % 2) if L == 0 and 0 < j < kk else 0), 0, 0))
            R = np.array(rows); m += grid(M(), R if s_ < 0 else R[:, ::-1], np.stack([R[..., 2] if s_ < 0 else R[:, ::-1, 2], R[..., 1] * 1.], 2), mt, lay=lay, crease=35, ao=.75).warp(sag).ry(sl[i][2] if L < 2 else 0)
    return m
@shape('folded', per=['blanket', 'sheets', 'towel', 'hoodie', 'tshirt'])
def folded(w, h, d, L, pid=None):
    n = {'blanket': 3, 'sheets': 3, 'towel': 3, 'hoodie': 2, 'tshirt': 1}.get(pid, 3); fl = 'fleece' if pid in ('blanket', 'hoodie', 'towel') else 'cloth'; m = foldstack(w, h * .97, d, n, q3(L, 0, 1, 2) if pid not in () else L, CLOTH, fl, 3 + n); y = h * .97
    if pid in ('hoodie', 'tshirt') and L < 2:  # collar on top
        s = q3(L, 18, 8, 4); 
        if pid == 'tshirt': a = np.linspace(-1.15, 1.15, s); G = np.array([np.stack([np.sin(a) * r * 1.15, y + .12 + 0 * a, -d / 2 + 1.5 + (np.cos(a) - .4) * r], 1) for r in (8.4, 6.6)]); m += grid(M(), G, np.stack([np.stack([a * 8, 0 * a], 1), np.stack([a * 8, 0 * a + 2], 1)]), CLOTH, lay='fleece', ao=.9); a2 = a[::-1]
        else:
            p = spline([(-6, y + .4, -d / 2 + 1), (-5.5, y + .5, -d * .12), (0, y + .5, d * .12), (5.5, y + .5, -d * .12), (6, y + .4, -d / 2 + 1)], s); m += sweep(p, (.9, 1.7), q3(L, 8, 5, 3), CLOTH, lay='fleece', crease=75)
            for q in (-1, 1): m += sweep(spline([(q * 2.2, y + .9, d * .06), (q * 2.6, y + .5, d * .2), (q * 2.1, y + .4, d * .36)], 5), .24, 5, WHITE, 'round'); m += lathe([(.4, 0), (.25, .1), (.2, .12)], 8, METAL).mv(q * 2.2, y + 1.1, d * .05)
    if pid == 'sheets' and L < 2:  # ribbon band
        R = rr(w * .3, 1, .1)[0]; b = solidbox(w * .16, h * 1.0, d * 1.012, .4, (1, 1, 1), 1, CLOTH3, lay='cloth'); m += b
    if pid == 'towel' and L < 2:
        for z in (-.36, .3): m += seam((-w * .485, h * .985, d * z), (w * .485, h * .985, d * z), 1.6, ao=1, mat=CLOTH3, lay='cloth')
    if pid == 'blanket' and L == 0:
        for i in range(24): x = -w / 2 + w * (i + .5) / 24; m += sweep([(x, h * .8, -d / 2 + .2), (x + .1, h * .78, -d / 2 - .1)], .12, 3, CLOTH)
    lb = label(pid, True, k=.8).rx(-90); m += lb.mv(w * .24, h + .03, d * .12); return m
@shape('bagbedding')
def bagbedding(w, h, d, L, pid=None):
    """comforter in a clear zipped bag"""
    f = lambda G: G + (.7 * np.abs(np.sin(G[..., 0] / 8.5 * pi / 2)) ** .5 * np.abs(np.sin(G[..., 1] / 8 * pi / 2)) ** .5 - .5)[..., None] * (G - V(0, h / 2, 0)) / np.linalg.norm(G - V(0, h / 2, 0), axis=-1, keepdims=True) * .9 + .3 * vnoise(G / 4, 5)[..., None]
    m = solidbox(w * .97, h * .97, d * .97, 5, q3(L, (12, 10, 6), (4, 3, 2), (1, 1, 1)), q3(L, 3, 1, 0), CLOTH, f if L < 2 else None, lay='cloth', crease=80)
    if L < 2:
        P, _ = rr(w * .975, d * .965, 5.5, q3(L, 6, 2, 1), False)
        for y in (1.6, h - 2.6): m += sweep(np.stack([P[:-1, 0], np.full(len(P) - 1, y), P[:-1, 1]], 1), .5, q3(L, 6, 4, 3), C2, closed=True)
        m += sweep(np.stack([P[1:-1, 0], np.full(len(P) - 2, h - 5), P[1:-1, 1]], 1), (.5, .25), 5, METAL, lay='rope'); m += sweep(spline([(-6, h - 1.5, d * .3), (-5, h + 1, d * .36), (5, h + 1, d * .36), (6, h - 1.5, d * .3)], q3(L, 10, 4, 2)), (.25, 1.1), q3(L, 6, 4, 3), C2, lay='cloth')
        m += solidbox(1, 2.2, .4, .1, (1, 1, 1), 1, METAL).mv(w * .3, h - 6.5, d / 2)
    m += label('comforter', nx=4, curl=.4).mv(0, h * .5, d * .5 + .9); return m
@shape('airbedbox', 'box')
def airbedbox(w, h, d, L, pid=None):
    m = carton(w, h, d, L)
    return m
@shape('rugroll')
def rugroll(w, h, d, L, pid=None):
    r = w / 2; m = M(); t = np.linspace(0, 1, q3(L, 60, 20, 8)); n = 3.2 if L < 2 else 1; a = t * n * tau; R = r * (.25 + .75 * t) if L < 2 else np.full(len(t), r); P = np.stack([R * np.cos(a), R * np.sin(a)], 1)
    G = np.array([np.stack([P[:, 0], np.full(len(P), y), P[:, 1]], 1) for y in (0, h)]); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; U = np.array([np.stack([s, np.full(len(s), y)], 1) for y in (0., h)]); i0 = 0 if L == 2 else int(len(t) * .66); g = G[:, i0:]; u = U[:, i0:]; m += grid(M(), g[:, ::-1], u[:, ::-1], CLOTH, lay='fleece', crease=80)
    if L < 2:  # spiral ends
        th = r * .2
        for y, up in ((0, 0), (h, 1)): In = P * (1 - th / np.maximum(np.linalg.norm(P, axis=1, keepdims=True), th * 1.2)); A = np.stack([P[:, 0], np.full(len(P), y), P[:, 1]], 1); B = np.stack([In[:, 0], np.full(len(P), y), In[:, 1]], 1); Q = np.array([A, B]); Q = Q if not up else Q[::-1]; m += grid(M(), Q, np.stack([np.stack([s, 0 * s], 1), np.stack([s, 0 * s + th], 1)]), CLOTH3, lay='rope', crease=60)
        m += lathe([(r * .24, 1), (0, 1)][::-1] if False else [(0, 1.), (r * .4, 1.)][::-1], 10, RUB, ao=.3).lin(np.diag([1, -1, 1]), (0, 2, 0)) if False else plate([ell(r * .95, r * .95, 16)], .1, 0, CLOTH3, back=False, ao=.3).rx(-90).mv(0, h - 1.5, 0)
        for y in (.2, .8): m += lathe([(r * 1.01, h * y - .4), (r * 1.03, h * y), (r * 1.01, h * y + .4)], q3(L, 24, 10, 6), WHITE)
    else: m += capf(circ(r, 8, h)); m.c[-1]['mat'][:] = CLOTH3
    m += bent(16, 16, r + .1, q3(L, 8, 4, 2), y=h * .5); return m
# ---------- home ----------
@shape('lamp', lim1=460, lim2=160)
def lamp(w, h, d, L, pid=None):
    r = w / 2; s = q3(L, 36, 22, 12); m = lathe(np.vstack([fil([(0, 0), (r * .52, 0, .2), (r * .52, 1.2, .3), (r * .24, 2., .4)], 2), spline([(r * .16, 2.8, 0), (r * .2, h * .1, 0), (r * .4, h * .2, 0), (r * .44, h * .29, 0), (r * .3, h * .4, 0), (r * .13, h * .47, 0), (.9, h * .5, 0)], q3(L, 18, 7, 3))[:, :2], [(.9, h * .66), (0, h * .66)]]) if L < 2 else [(0, 0), (r * .5, 0), (r * .4, h * .3), (.9, h * .5), (0, h * .6)], s, C1, crease=50)
    y0, y1 = h * .53, h * .97; m += lathe([(r, y0), (r * .72, y1)], s, CLOTH3, lay='cloth', crease=60); m += lathe([(r * .71, y1), (r * .99, y0)], s, WHITE, crease=60)
    if L < 2:
        for y, R in ((y0, r), (y1, r * .72)): m += sweep(circ(R, s, y)[:-1], .22, q3(L, 5, 4, 3), CLOTH3, closed=True, lay='cloth')
        m += lathe([(0, h * .66), (1.3, h * .68), (1.2, h * .7), (2.6, h * .75), (2.9, h * .785), (2.5, h * .83), (1.2, h * .862), (0, h * .87)], q3(L, 14, 6, 4), LENS, mats=lambda a, y, i: LENS if y > h * .7 else METAL, crease=60); m += rod((0, h * .87, 0), (0, h, 0), .3, 6, METAL)
        for a in (0, 120, 240): a = math.radians(a); m += rod((0, h * .955, 0), (r * .72 * sin(a), y1, r * .72 * cos(a)), .15, 4, METAL)
    m.lens = (0, h * .78, 0); return m
@shape('fan', hero=1, lim1=560, lim2=160)
def fan(w, h, d, L, pid=None):
    r = w / 2; cy = h - r; m = M(); s = q3(L, 32, 22, 12); zc = d * .12; t = d * .26
    m += lathe(fil([(0, 0), (r * .72, 0, .2), (r * .74, 1, .5), (r * .4, 2.4, 1), (0, 2.6)], 2 if L == 0 else 1), s, C1, crease=50).sc(1, 1, d / w * 1.05); m += sweep([(0, 2, -1), (0, h * .2, -1.5), (0, cy - 3, -2.2)], (1.3, 1.9), q3(L, 10, 6, 4), C1)
    m += lathe(fil([(0, 0), (2.2, 0, .6), (4, 1.6, 1.2), (4.2, 6, 1.5), (3, 8), (0, 8.2)], 2 if L == 0 else 1), q3(L, 20, 8, 5), C1, crease=50).rx(90).mv(0, cy, -8.3)
    if L == 2: m += lathe([(0, -t / 2), (r, -t / 4), (r, t / 4), (0, t / 2)], s, METAL, crease=50).rx(90).mv(0, cy, zc); return m
    R = lambda rad, z: np.stack([rad * np.sin(np.arange(s) / s * tau), cy + rad * np.cos(np.arange(s) / s * tau), np.full(s, zc + z)], 1)
    for rad, z, q in ((r - .35, 0, .35), (r * .62, t * .42, .12), (r * .62, -t * .42, .12), (r * .24, t * .5, .16)): m += sweep(R(rad, z), q, q3(L, 5, 3, 3), METAL, closed=True)
    N = q3(L, 40, 12, 0)
    for i in range(N):
        a = tau * i / N
        for sg in (1, -1): P = [(rad * sin(a), cy + rad * cos(a), zc + z * sg) for rad, z in ((r * .2, t * .5), (r * .6, t * .47), (r * .9, t * .25), (r - .4, 0))]; m += sweep(P, .1 if L == 0 else .16, 3, METAL, None)
    m += lathe(fil([(0, 0), (r * .22, 0), (r * .22, .5, .2), (0, .7)], 1), q3(L, 18, 8, 4), C3).rx(90).mv(0, cy, zc + t * .48)
    for i in range(3):  # blades
        g = M(); a = np.linspace(0, 1, q3(L, 6, 2, 1) + 1); b = np.linspace(-.5, .5, q3(L, 5, 2, 1) + 1); A, B = np.meshgrid(a, b); rad = lerp(r * .14, r * .84, A); an = B * (1.15 + .35 * A) + .45 * A; G = np.stack([rad * np.sin(an), rad * np.cos(an), (B * 2.6 * (1 - .4 * A))], 2); m += leafquad(G, None, None, C3, crease=80, part=3).rz(120 * i).mv(0, cy, zc)
    m += lathe(fil([(0, -1.5), (r * .16, -1.5, .3), (r * .15, 1, .5), (0, 1.4)], 1), q3(L, 14, 6, 4), C3, part=3).rx(90).mv(0, cy, zc)
    if L == 0: m += lathe(fil([(0, 0), (.9, 0), (.8, .8, .15), (0, .9)], 1), 12, C2).mv(0, 2.4, d * .2); m += rod((0, cy + 1, -5), (0, cy + 5.5, -5), .5, 8, C2)
    return m
@shape('mirror')
def mirror(w, h, d, L, pid=None):
    b = 3; o = V((-w / 2, 0), (w / 2, 0), (w / 2, h), (-w / 2, h)); i = V((-w / 2 + b, b), (w / 2 - b, b), (w / 2 - b, h - b), (-w / 2 + b, h - b)); m = plate([o, i], d, .5 if L < 2 else 0, C1, q3(L, 3, 1, 1), crease=40); 
    m.add(np.c_[i, np.full(4, d * .1)], [[0, 1, 2], [0, 2, 3]], None, CHROME); m.add(np.c_[i, np.full(4, -d * .42)], [[0, 2, 1], [0, 3, 2]], None, CARD)
    if L == 0:
        for a, c in ((0, 0), (1, 1), (2, 2), (3, 3)): m += seam((*o[a], d / 2) , (*i[c], d / 2), .05, (0, 0, 1), .5, C1)
        for s in (1, -1): m += plate([ell(1, 1.4, 8), ell(.4, .6, 6)], .2, 0, METAL).mv(s * (w / 2 - b * .6), h * .75, -d / 2 - .02)
    return m
@shape('tote')
def tote(w, h, d, L, pid=None):
    m = M(); k = q3(L, 3, 1, 0); hb = h * .88; f = lambda G: G * np.stack([.86 + .1 * G[..., 1] / hb, 1 + 0 * G[..., 1], .84 + .1 * G[..., 1] / hb], -1) + (.35 * (np.abs(np.sin(G[..., 0] / w * 9 * pi)) > .5) * (np.abs(G[..., 2]) > d * .47) * (G[..., 1] < hb * .8) * (G[..., 1] > 2))[..., None] * V(0, 0, 1) * np.sign(G[..., 2:3]) if L == 0 else G * np.stack([.86 + .1 * G[..., 1] / hb, 1 + 0 * G[..., 1], .84 + .1 * G[..., 1] / hb], -1)
    m += solidbox(w, hb, d, 3, q3(L, (18, 3, 1), (1, 1, 1), (1, 1, 1)), k, C1, f, skip=('top',) if L < 2 else (), crease=30); m += solidbox(w, h * .13, d, 2.6, (1, 1, 1), k, C3, y=hb - .3).set(part=1)
    if L < 2:
        m += solidbox(w * .8, .8, d * .76, .35, (1, 1, 1), 1, C3, y=h - .8).set(part=1)
        for s in (1, -1): m += solidbox(3, 5, d * .3, .8, (1, 1, 1), 1, C2).mv(s * (w / 2 - 1.1), h * .78, 0); m += solidbox(2, 2, d * .44, .6, (1, 1, 1), 1, C1).mv(s * (w * .47), h * .66, 0)
        R, u = rr(w * .92, d * .92, 3, 2, False); m += loft([(hb - .2, R), (1.5, R * .9)], None, C1, part=2, ao=.8); m += plate([rr2(w * .82, d * .82, 3)], .1, 0, C1, back=False).rx(-90).mv(0, 1.5, 0).set(part=2)
    m += label('storagetote').mv(0, h * .42, d * .5 * .925 + .4); return m
@shape('crate', lim1=560, lim0=3000, lim2=160)
def crate(w, h, d, L, pid=None):
    m = M(); t = 1.0
    if L == 2: return solidbox(w, h, d, 0, (1, 1, 1), 0, C1)
    n = 5 if L == 0 else 3
    for ax in range(4):
        W = w if ax % 2 == 0 else d; D = d if ax % 2 == 0 else w; bw = 1.3 if L == 0 else 2; p = M(); o = V((-W / 2, 0), (W / 2, 0), (W / 2, h), (-W / 2, h)); H = []; cx = (W - bw) / n; cy = (h - bw) / (n - 1)
        for i in range(n):
            for j in range(n - 1): 
                x, y = -W / 2 + bw + cx * i, bw + cy * j
                if L == 0 and j == n - 2 and i in (1, 2, 3): 
                    if i == 2: H.append(fil([(x - cx, y, .5), (x + 2 * cx - bw, y, .5), (x + 2 * cx - bw, y + cy - bw * 1.6, .8), (x - cx, y + cy - bw * 1.6, .8)], 2, True))
                    continue
                H.append(V((x, y), (x + cx - bw, y), (x + cx - bw, y + cy - bw), (x, y + cy - bw)))
        p += plate([o] + H, t, .18 if L == 0 else 0, C1); m += p.mv(0, 0, D / 2 - t / 2).ry(90 * ax)
    q = 4 if L == 0 else 2; o = V((-w / 2 + .5, -d / 2 + .5), (w / 2 - .5, -d / 2 + .5), (w / 2 - .5, d / 2 - .5), (-w / 2 + .5, d / 2 - .5)); cx = (w - 2) / q; cz = (d - 2) / q; m += plate([o] + [V((-w / 2 + 1.6 + cx * i, -d / 2 + 1.6 + cz * j), (-w / 2 + .4 + cx * (i + 1), -d / 2 + 1.6 + cz * j), (-w / 2 + .4 + cx * (i + 1), -d / 2 + .4 + cz * (j + 1)), (-w / 2 + 1.6 + cx * i, -d / 2 + .4 + cz * (j + 1))) for i in range(q) for j in range(q)], .9, 0, C1).rx(-90).mv(0, .6, 0)
    if L == 0:
        P, _ = rr(w, d, .5, 1, False); m += sweep(np.stack([P[:-1, 0], np.full(len(P) - 1, h - .5), P[:-1, 1]], 1), .62, 6, C1, closed=True, crease=50)
    return m
@shape('sidetable')
def sidetable(w, h, d, L, pid=None):
    m = M(); t = 2.2; m += solidbox(w, t, d, .5, (1, 1, 1), q3(L, 2, 1, 0), WOOD, y=h - t); lg = 3.2
    for x in (1, -1):
        for z in (1, -1): m += loft([(0, rr(2.2, 2.2, .3, q3(L, 2, 1, 0), False)[0] * 1), (h - t, rr(lg, lg, .3, q3(L, 2, 1, 0), False)[0])], None, WOOD, cap0=True, crease=30).mv(x * (w / 2 - 2.8), 0, z * (d / 2 - 2.8))
    m += solidbox(w - 6, 1.6, d - 6, .3, (1, 1, 1), q3(L, 1, 1, 0), WOOD, y=h * .28)
    for z in (1, -1): m += solidbox(w - 8, 6, 1.4, .1, (1, 1, 1), 0, WOOD, y=h - t - 6).mv(0, 0, z * (d / 2 - 2.6))
    if L < 2:
        for x in (1, -1): m += solidbox(1.4, 6, d - 8, .1, (1, 1, 1), 0, WOOD, y=h - t - 6).mv(x * (w / 2 - 2.6), 0, 0)
        m += ball(1.1, 12, 8, METAL).mv(0, h - t - 3.2, d / 2 - 1.2)
    return m
@shape('foldchair', lim2=160)
def foldchair(w, h, d, L, pid=None):
    m = M(); s = q3(L, 9, 5, 3); r = 1.25; sy = h * .55; W = w / 2 - r
    for x in (1, -1):
        m += sweep(spline([(x * W, 1, d / 2 - 2), (x * W, sy * .95, d * .02), (x * W, h * .78, -d * .28), (x * W * .97, h - r - 1, -d * .4)], q3(L, 12, 4, 2)), r, s, C1, crease=70); m += rod((x * W * .9, 1, -d / 2 + 1.6), (x * W * .9, sy - 1, d * .2), r, s, C1, n=1)
        for z, X in ((d / 2 - 2, W), (-d / 2 + 1.6, W * .9)): m += cyl(r * 1.35, 2.4, s, RUB, .3).mv(x * X, 0, z)
    if L < 2: m += sweep(spline([(-W * .97, h - r - 1, -d * .4), (-W * .8, h - r, -d * .41), (W * .8, h - r, -d * .41), (W * .97, h - r - 1, -d * .4)], 8), r, s, C1); 
    for z, y in ((d / 2 - 5, 9), (-d / 2 + 4.5, 8)): m += rod((-W * .93, y, z), (W * .93, y, z), r * .7, q3(L, 6, 4, 3), C1)
    pd = lambda W_, H_, D_, k: solidbox(W_, H_, D_, 1.4, q3(L, (6, 1, 6), (2, 1, 2), (1, 1, 1)), q3(L, 3, 1, 0), CLOTH3, lambda G: G + np.stack([0 * G[..., 0], (1.1 * (1 - (G[..., 0] / W_ * 2) ** 2) * (1 - (G[..., 2] / D_ * 2) ** 2) * (G[..., 1] > H_ / 2)), 0 * G[..., 0]], -1), lay='cloth')
    m += pd(w * .84, 3.2, d * .8, 1).rx(3).mv(0, sy - 3, d * .06); m += pd(w * .84, 2.6, h * .25, 1).rx(78).mv(0, h * .8, -d * .33); return m
@shape('heater')
def heater(w, h, d, L, pid=None):
    m = solidbox(w * .92, h * .93, d * .86, 2.2, (1, 1, 1), q3(L, 3, 1, 0), C1, y=h * .06, crease=50); m += solidbox(w, h * .07, d, .9, (1, 1, 1), q3(L, 2, 1, 0), RUB); zf = d * .43; gw, gh = w * .7, h * .56; gy = h * .14
    m += solidbox(gw + 1.4, gh + 1.4, 1, .4, (1, 1, 1), q3(L, 2, 1, 0), RUB, y=gy - .7).mv(0, 0, zf - .2)
    if L < 2:
        n = q3(L, 15, 5, 0)
        for i in range(n): y = gy + gh * (i + .5) / n; m += solidbox(gw, .4 if L == 0 else 1, .9, 0, (1, 1, 1), 0, C3).mv(0, y - .2, zf + .45)
        m += plate([rr2(gw * .8, gh * .8, 1)], .1, 0, LENS, back=False).mv(0, gy + gh / 2, zf + .33) if False else M()
        for x in (-.2, .2): m += lathe(fil([(0, 0), (1.9, 0, .1), (1.7, 1.2, .3), (0, 1.3)], 1), q3(L, 20, 8, 5), C2).rx(90).mv(x * w, h * .84, zf); m += solidbox(.35, 3.2, .3, .1, (1, 1, 1), 0, C3).mv(x * w, h * .84 - 1.6, zf + 1.35)
        m += sweep(spline([(-w * .2, h * .97, -d * .2), (-w * .19, h - .5, -d * .2), (w * .19, h - .5, -d * .2), (w * .2, h * .97, -d * .2)], 8), .6, 6, RUB)
    m.lens = (0, gy + gh / 2, zf + .5); return m
# ---------- paper ----------
def bookmesh(w, h, d, L, soft=False, curve=True, sep=.3, mat=LABEL):
    """standing book, front cover to +z, spine at -x: cover with spine, page block set back"""
    m = M(); c = .28 if not soft else .06; o = sep if not soft else .02
    if L == 2: return gbox(w, h, d, 0, (1, 1, 1), 0, uv='flat')
    r = min(d * .3, .5) if not soft else d * .2; k = q3(L, 4, 1, 0); S = []
    path = [(w / 2, d / 2), (-w / 2 + r, d / 2)] + [(-w / 2 + r - r * sin(a), (d / 2 - r) + r * cos(a)) for a in np.linspace(0, pi / 2, k + 1)[1:]] + [(-w / 2 + r - r * cos(a), -(d / 2 - r) - r * sin(a)) for a in np.linspace(0, pi / 2, k + 1)] + [(w / 2, -d / 2)]
    P = np.array(path); n = len(P); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; u = np.interp(s, [0, w - r, s[-1] - (w - r), s[-1]], [.48, .0, 0, 0]); f = np.where(np.arange(n) <= 1, 1, 0); 
    A = np.array([[(x, y, z) for x, z in P] for y in (0, h)]); uo = []
    for i in range(n): uo.append(.479 if i == 0 else .002 if i == 1 else .998 if i == n - 2 else .521 if i == n - 1 else 0)
    # front, spine and back as separate strips, creased together
    def strip(i0, i1, us, flip=True): G = A[:, i0:i1 + 1][:, ::-1]; U = np.array([[(q, .002 + .996 * v) for q in us][::-1] for v in (0, 1)]); return grid(M(), G, U, LABEL, crease=50)
    m += strip(0, 1, (.479, .001)); m += strip(1, n - 2, np.linspace(.481, .499, n - 2)[::1]); m += strip(n - 2, n - 1, (.999, .501))
    In = A.copy(); In[:, 0, 2] -= c; In[:, -1, 2] += c; In[:, 1, 2] -= c; In[:, -2, 2] += c
    if not soft:
        for z0, z1 in ((d / 2, d / 2 - c), (-d / 2 + c, -d / 2)):  # board edges
            for y, sg in ((h, 1), (0, -1)): Q = V((-w / 2 + r, y, z0), (w / 2, y, z0), (w / 2, y, z1), (-w / 2 + r, y, z1)); m.add(Q, [[0, 1, 2], [0, 2, 3]] if sg > 0 else [[0, 2, 1], [0, 3, 2]], np.repeat([(.45, .5)], 4, 0), LABEL)
            m.add(V((w / 2, 0, z0), (w / 2, 0, z1), (w / 2, h, z1), (w / 2, h, z0)), [[0, 1, 2], [0, 2, 3]], np.repeat([(.45, .5)], 4, 0), LABEL)
            zi = z1 if z0 > 0 else z0; m.add(V((-w / 2 + r, 0, zi), (w / 2, 0, zi), (w / 2, h, zi), (-w / 2 + r, h, zi)), [[0, 2, 1], [0, 3, 2]] if z0 > 0 else [[0, 1, 2], [0, 2, 3]], None, WHITE)
    pb = gbox(w - o - .2 - .1 * soft, h - 2 * o - .12 * soft, d - 2 * c - .03, 0, (1, 1, 1), 0, mats=dict.fromkeys(BX, WHITE), lay=None, y=o + .06 * soft).mv(-o / 2 + .02, 0, 0)
    m += pb; return m
@shape('book', 'flat')
def book(w, h, d, L, pid=None): return bookmesh(w, h, d, L, True)
@shape('bookbig', 'flat')
def bookbig(w, h, d, L, pid=None): return bookmesh(w, h, d, L, False)
@shape('notebook', 'flat')
def notebook(w, h, d, L, pid=None):
    if L == 2: return gbox(w, h, d * .7, 0, (1, 1, 1), 0, uv='flat')
    m = gbox(w - .8, h, d * .62, .05, (1, 1, 1), 1, uv='flat', mats=dict(left=WHITE, right=WHITE, top=WHITE, bottom=WHITE)).mv(.4); n = q3(L, 22, 7, 0)
    for i in range(n): y = 1.2 + (h - 2.4) * i / (n - 1); a = np.linspace(0, tau, q3(L, 9, 5, 3))[:-1]; m += sweep(np.stack([-w / 2 + .75 + .72 * np.cos(a), y + .12 * np.sin(a), d * .5 * .96 * np.sin(a)], 1), .07, q3(L, 4, 3, 3), METAL, closed=True)
    return m
@shape('magazine', 'flat')
def magazine(w, h, d, L, pid=None): return bookmesh(w, h, d, L if L == 2 else 1, True)
@shape('ream', 'box')
def ream(w, h, d, L, pid=None):
    if L == 2: return gbox(w, h, d, 0, (1, 1, 1), 0)
    m = gbox(w, h, d, .18, (4, 1, 4) if L == 0 else (1, 1, 1), q3(L, 2, 1, 0), f=(lambda G: G + .03 * vnoise(G / 3, 2)[..., None]) if L == 0 else None)
    if L == 0:
        for z in (1, -1): m += seam((-w / 2, h * .1, z * d / 2 + .01), (-w / 2 + 4, h * .5, z * d / 2 + .01), .05, (0, 0, z), .5, uv=(.05, .1)); m += seam((w / 2, h * .1, z * d / 2 + .01), (w / 2 - 4, h * .5, z * d / 2 + .01), .05, (0, 0, z), .5, uv=(.05, .1))
        m += seam((-w / 2 + 4, h * .5, d / 2 + .01), (w / 2 - 4, h * .5, d / 2 + .01), .05, (0, 0, 1), .5, uv=(.05, .1))
    return m
@shape('cardbox', 'box')
def cardbox(w, h, d, L, pid=None): return carton(w, h, d, L, r=.08) if L else merge(carton(w, h, d, 0, r=.08, content=lambda a, b, y: rbox(a * .95, 1.2, b * .9, .1, 1, WHITE, y=y + .4, lay='paper', part=2)), M())
@shape('boardgame', 'box')
def boardgame(w, h, d, L, pid=None):
    if L == 2: return gbox(w, h, d, 0, (1, 1, 1), 0)
    m = gbox(w, h, d * .8, .14, (1, 1, 1), q3(L, 2, 1, 0), skip=('back',)).mv(0, 0, d * .1); m += gbox(w - .35, h - .35, d * .97, .08, (1, 1, 1), 1, mats=dict.fromkeys(BX, C3), y=.17, skip=('front',)).mv(0, 0, -d * .015); m += tag(w * .9, h * .9, True).mv(0, h / 2, -d / 2 + .02).set(part=0); return m
@shape('taperoll', 'none', per=['ducttape', 'packtape'])
def taperoll(w, h, d, L, pid=None):
    r = w / 2; ri = 3.8 if r > 5 else 3.6; s = q3(L, 48, 22, 12); mt = CARD if pid == 'packtape' and False else C1; p = fil([(ri + .3, 0), (r, 0, .08), (r, h, .08), (ri + .3, h)], 1) if L < 2 else [(ri, 0), (r, 0), (r, h), (ri, h)]
    if L == 0 and True: p = np.vstack([[(ri + .3, 0)], [(ri + .3 + (r - ri - .4) * k / 6, .03 * (k % 2)) for k in range(1, 6)], fil([(r - .2, 0), (r, 0, .06), (r, h, .06), (r - .2, h)], 1)[1:-1], [(ri + .3 + (r - ri - .4) * k / 6, h - .03 * (k % 2)) for k in range(5, 0, -1)], [(ri + .3, h)]])
    m = lathe(p, s, mt, crease=40); m += lathe([(ri + .3, h), (ri, h), (ri, 0), (ri + .3, 0)], s, CARD, crease=40)
    if L == 0: a = np.linspace(.3, .75, 6); G = np.array([np.stack([(r + .05 + max(0, 1) * np.linspace(.0, .35, 6)) * np.sin(a), np.full(6, y), (r + .05 + np.linspace(0, .35, 6)) * np.cos(a)], 1) for y in (.05, h - .05)]); m += leafquad(G, None, None, mt)
    # label inside the core
    u = np.arange(s + 1) / s; a = (u - .25) * tau; G = np.array([np.stack([-(ri - .03) * np.sin(a), np.full(s + 1, y), (ri - .03) * np.cos(a)], 1) for y in (h * .06, h * .94)]); m += grid(M(), G, np.array([np.stack([u, np.full(s + 1, v)], 1) for v in (.0, 1.)]), LABEL, crease=60); return m
# ---------- toys ----------
@shape('brickbucket', 'wrap', lim0=2600)
def brickbucket(w, h, d, L, pid=None):
    r = w / 2; s = q3(L, 36, 22, 12); b = r * .84; hb = h * .86; at = lambda t: lerp(b, r * .95, t); lab = (h * .1, h * .72)
    if L == 2: return lathe([(0, 0), (b, 0), (at(.1), lab[0]), (at(.83), lab[1]), (r, hb), (r, h), (0, h)], s, C1, label=lab, mats=lambda a, y, i: C3 if y > hb else C1)
    m = lathe(fil([(0, .3), (b * .95, 0, .1), (b, .2, .2), (at(.115), lab[0]), (at(.83), lab[1]), (at(.95), hb - 1), (at(.95) + .3, hb - .9), (at(.96) + .3, hb), (at(1) - .5, hb)], 1), s, CLEAR if False else C1, label=lab, crease=45); m += lathe(fil([(r * .97, hb - .8), (r, hb - .7, .05), (r, h - .9, .3), (r * .92, h - .6, .1), (r * .86, h - 1.2, .1), (0, h - 1.1)], 2 if L == 0 else 1), s, C3, part=1, crease=40); g = rng(3)
    if L == 0:  # studs on the lid, bricks inside
        for i in range(7): a = i * tau / 6; q = 0 if i == 6 else r * .5; m += lathe(fil([(1.9, h - 1.15), (1.9, h - .1, .15), (0, h - .02)], 1), 14, C3, part=1).mv(q * cos(a), 0, q * sin(a))
        m += lathe([(at(.95) - .3, hb - .4), (at(.6) - .3, h * .6), (0, h * .58)], 26, C1, part=2, crease=50)
        for i in range(24): bx = solidbox(3.2, 1.9, 1.6, .06, (1, 1, 1), 0, (C1, C2, C3, WHITE)[i % 4]); bx += cyl(.48, .35, 6, (C1, C2, C3, WHITE)[i % 4], y=1.9).mv(.8); bx += cyl(.48, .35, 6, (C1, C2, C3, WHITE)[i % 4], y=1.9).mv(-.8); m += bx.rx(g.random() * 360).rz(g.random() * 50).ry(g.random() * 360).mv(cos(i * 2.4) * sqrt((i + .5) / 24) * r * .74, h * .6 + g.random() * 2.2, sin(i * 2.4) * sqrt((i + .5) / 24) * r * .74).set(part=2)
    t = np.linspace(-1, 1, q3(L, 15, 7, 3)); m += sweep(np.stack([np.sin(t * pi / 2) * r * 1.0, hb - 1 - np.cos(t * pi / 2) * h * .26, np.cos(t * pi / 2) * r * .75 + 1], 1), (.18, .55), q3(L, 6, 4, 3), WHITE, up=None); return m
def plush(f, lo, hi, L, tris, seams=(), mat=CLOTH, res=(.42, .55, .8)):
    """soft toy from a distance function, fur skin, stitched seams where the planes x = 0 (or given) cut it"""
    ff = lambda p: f(p) - .10 * vnoise(p / .8, 4) - .16 * vnoise(p / 2.4, 5); m = solid(ff, lo, hi, q3(L, *res), q3(L, *tris), mat, 'fur', uvf=lambda P: np.stack([P[:, 0] + P[:, 2] * .75, P[:, 1] - P[:, 2] * .75], 1))
    if L == 0:
        for c, r, a0, a1, ax in seams:  # points on the skin in a half plane, found by marching from outside
            an = np.linspace(a0, a1, 22); D_ = np.stack([0 * an, np.sin(an), np.cos(an)], 1) if ax == 'x' else np.stack([np.sin(an), 0 * an, np.cos(an)], 1); t = np.full(len(an), r * 1.6); 
            for _ in range(60): t -= np.clip(f(V(*c) + D_ * t[:, None]), -.3, 1.2) * .8
            P = V(*c) + D_ * t[:, None]; m += sweep(P + D_ * .02, (.10, .16), 4, mat, None, up=(1, 0, 0) if ax == 'x' else (0, 1, 0), lay='rope', tile=3., ao=.42, nob=True)
    return m
def eye(r, x, y, z, m, mat=RUB):
    for s in (1, -1): m += ball(r, 10, 7, mat).mv(s * x, y, z); m += ball(r * .26, 6, 4, WHITE).mv(s * x - r * .25, y + r * .42, z + r * .82)
@shape('teddy', hero=1, lim2=160)
def teddy(w, h, d, L, pid=None):
    hy = h * .7; m = M()
    def f(p):
        D = np.minimum(smin(dell(p, (0, h * .3, -.6), (w * .27, h * .25, d * .3)), dell(p, (0, hy, 0), (w * .31, h * .215, d * .34)), 1.0), 99)
        for s in (1, -1):
            D = smin(D, smax(dell(p, (s * w * .255, h * .885, -1.), (w * .125, h * .1, d * .09)), -dell(p, (s * w * .265, h * .885, d * .07), (w * .085, h * .07, d * .06)), .5), .7); D = smin(D, dcap(p, (s * w * .22, h * .46, 0), (s * w * .41, h * .3, d * .16), w * .085, w * .1), .6); D = smin(D, dcap(p, (s * w * .17, h * .115, 0), (s * w * .27, h * .11, d * .33), w * .115, w * .125), .7)
        return smin(D, dell(p, (0, hy - h * .045, d * .29), (w * .15, h * .09, d * .15)), .6)
    m += plush(f, (-w * .55, -.5, -d * .5), (w * .55, h * 1.02, d * .56), L, (2100, 260, 130), [((0, hy, 0), d * .5, -.7, 3.4, 'x'), ((0, h * .3, -.6), d * .5, -1.2, 1.1, 'x')])
    eye(.72, w * .12, hy + h * .035, d * .335, m) if L < 2 else None
    if L < 2:
        for s in (1, -1): m += ball((w * .085, w * .095, .5), 12, 6, CLOTH3, lay='fur').mv(s * w * .28, h * .115, d * .455); m += ball((w * .072, h * .06, .5), 10, 6, CLOTH3, lay='fur').rx(-8).mv(s * w * .262, h * .885, d * .02)
        m += ball((1.15, .8, .7), 12, 6, RUB).mv(0, hy - h * .005, d * .445)
        if L == 0:
            for s in (1, -1): m += sweep(spline([(0, hy - h * .03, d * .465), (0, hy - h * .06, d * .455), (s * 1.2, hy - h * .082, d * .43)], 5), .12, 4, RUB)
        bw = M()
        for s in (1, -1): bw += ball((w * .1, h * .045, d * .05), 10, 6, C3, lay='cloth').rz(s * 14).mv(s * w * .1, h * .505, d * .28)
        bw += ball((.9, .9, .9), 8, 5, C3).mv(0, h * .505, d * .32); m += bw; P = circ(w * .235, 18, h * .52)[:-1] * V(1, 1, .92 * d / w); m += sweep(P + V(0, 0, -.2), (.7, .4), 5, C3, closed=True, lay='cloth')
    m += label('teddy', True, k=.7).rz(8).mv(w * .1, h * .36, d * .285); return m
@shape('plushrabbit', hero=1, lim2=160, dims=(22, 38, 18))
def plushrabbit(w, h, d, L, pid=None):
    """sitting rabbit, one ear folded"""
    hy = h * .54; m = M()
    def f(p):
        D = smin(dell(p, (0, h * .22, -.4), (w * .33, h * .2, d * .36)), dell(p, (0, hy, .3), (w * .31, h * .15, d * .34)), .9)
        for s in (1, -1): D = smin(D, dcap(p, (s * w * .2, h * .33, d * .1), (s * w * .24, h * .16, d * .36), w * .07, w * .085), .5); D = smin(D, dell(p, (s * w * .29, h * .075, d * .2), (w * .15, h * .068, d * .32)), .6)
        D = smin(D, dcap(p, (-w * .14, h * .66, 0), (-w * .2, h * .93, -.6), w * .09, w * .085), .5); D = smin(D, dcap(p, (w * .14, h * .66, 0), (w * .22, h * .86, 0), w * .09, w * .085), .5); D = smin(D, dcap(p, (w * .22, h * .86, 0), (w * .4, h * .76, d * .14), w * .085, w * .08), .4)
        D = smin(D, dell(p, (0, h * .1, -d * .4), (w * .13, w * .13, d * .1)), .4); return smin(D, dell(p, (0, hy - h * .035, d * .3), (w * .16, h * .06, d * .13)), .6)
    m += plush(f, (-w * .56, -.4, -d * .56), (w * .56, h * 1.03, d * .58), L, (2100, 260, 130), [((0, hy, .3), d * .5, -.6, 1.7, 'x'), ((0, h * .22, -.4), d * .5, -1.1, 1.0, 'x')], res=(.42, .55, .7))
    if L < 2:
        eye(.62, w * .17, hy + h * .025, d * .315, m); m += ball((.75, .5, .45), 10, 6, C3).mv(0, hy - h * .012, d * .425)
        m += ball((w * .05, h * .1, .4), 8, 6, CLOTH3, lay='fur').rx(4).mv(-w * .175, h * .82, w * .06)
        for s in (1, -1): m += ball((w * .1, h * .042, .5), 10, 5, CLOTH3, lay='fur').rx(-20).mv(s * w * .29, h * .085, d * .505)
        m += sweep(circ(w * .24, 18, h * .4)[:-1] * V(1, 1, d / w) + V(0, 0, -.1), (.5, .35), 5, C3, closed=True, lay='cloth')
    m += tag(3.5, 4.2, True).rz(-6).mv(-w * .12, h * .24, d * .35); return m
@shape('plushdino', hero=1, lim2=160, dims=(20, 28, 36))
def plushdino(w, h, d, L, pid=None):
    """long-necked dinosaur on four stubby legs, looks to the front"""
    m = M(); nk = spline([(0, h * .42, d * .1), (0, h * .56, d * .26), (0, h * .74, d * .33), (0, h * .86, d * .33)], 8); tl = spline([(0, h * .36, -d * .16), (0, h * .26, -d * .34), (0, h * .16, -d * .46)], 6)
    def f(p):
        D = dell(p, (0, h * .37, -d * .02), (w * .36, h * .23, d * .27))
        for i in range(8): r = lerp(w * .23, w * .13, i / 7); D = smin(D, dcap(p, nk[i], nk[i + 1], r, r * .97), .8)
        for i in range(6): D = smin(D, dcap(p, tl[i], tl[i + 1], lerp(w * .22, w * .05, i / 5), lerp(w * .2, w * .04, i / 5)), .8)
        D = smin(D, dell(p, (0, h * .87, d * .37), (w * .19, h * .105, d * .12)), .7)
        for s in (1, -1):
            for z in (d * .13, -d * .16): D = smin(D, dcap(p, (s * w * .24, h * .25, z), (s * w * .3, h * .075, z * 1.1), w * .13, w * .14), .7)
        return D
    m += plush(f, (-w * .56, -.4, -d * .54), (w * .56, h * 1.03, d * .54), L, (2100, 260, 130), [((0, h * .87, d * .37), d * .2, -.9, 2.2, 'x'), ((0, h * .37, 0), h * .4, -2.6, -.6, 'x')], res=(.45, .6, .8))
    for i in range(q3(L, 11, 7, 4)):  # felt plates down the back
        t = i / q3(L, 10, 6, 3); P = np.vstack([nk[::-1] + V(0, .3, 0), [(0, h * .56, -d * .02)], tl + V(0, .4, 0)]); q = np.array([np.interp(t * (len(P) - 1), np.arange(len(P)), P[:, j]) for j in range(3)]); n = V(0, .72, -.7) if t < .45 else V(0, 1, -.1) if t < .7 else V(0, .85, -.4); r = (w * .15 if t < .45 else w * .2 if t < .7 else w * .13); s = h * (.055 + .075 * sin(pi * min(1, t * 1.25))); o = fil([(-s * .8, -s * .3), (s * .8, -s * .3), (0, s * 1.25, .4)], q3(L, 2, 0, 0), True); pl = plate([o], .7, .25 if L == 0 else 0, CLOTH3, crease=60).set(lay='fleece').ry(90); an = math.degrees(math.atan2(n[2], n[1])); m += pl.rx(an).mv(*(q + n * r))
    if L < 2: eye(.6, w * .16, h * .9, d * .43, m); m += sweep(spline([(-w * .12, h * .835, d * .465), (0, h * .815, d * .49), (w * .12, h * .835, d * .465)], 6), .1, 4, RUB); 
    m += tag(3.2, 4, True).ry(90).mv(w * .365, h * .4, -d * .05); return m
@shape('ball')
def ball_(w, h, d, L, pid=None):
    a, b = q3(L, (36, 20), (20, 11), (11, 6)); m = ball((w / 2, h / 2, d / 2), a, b, C1, crease=80); c = m.c[0]; T = c['T']; mid = c['P'][T].mean(1); k = (T.min(1) % (a + 1)) // (a // 6); c['mat'][:] = np.where(np.abs(mid[:, 1]) > h * .465, WHITE, np.choose(k % 3, [C1, WHITE, C3])); c['mat'][(k == 4) & (np.abs(mid[:, 1]) <= h * .465)] = C2 if False else WHITE
    if L == 0: m += lathe([(0, 0), (.5, 0), (.45, .06), (.2, .07), (0, .0)], 10, WHITE).mv(0, h * .5 - .03, 0) if False else M()
    return m
@shape('basketball')
def basketball(w, h, d, L, pid=None):
    a, b = q3(L, (40, 24), (20, 11), (11, 6)); r = w / 2; m = ball(r, a, b, C1, crease=80, lay=None); m.set(lay='grain', tile=3.)
    c = m.c[0]; c['uv'] = np.stack([(np.arctan2(c['P'][:, 0], c['P'][:, 2])) * r, np.arccos(np.clip(c['P'][:, 1] / r, -1, 1)) * r], 1); 
    n = c['uv'].shape[0]; u = np.arange(a + 1) / a; c['uv'][:, 0] = np.tile((u - .25) * tau * r, b + 1)
    if L < 2:
        k = q3(L, 36, 14, 0); t = np.arange(k) / k * tau; R = r * 1.001; g = .2 if L == 0 else .3
        m += sweep(np.stack([R * np.sin(t), 0 * t, R * np.cos(t)], 1), (g * .4, g), 4, RUB, closed=True, nob=True); m += sweep(np.stack([0 * t, R * np.sin(t), R * np.cos(t)], 1), (g * .4, g), 4, RUB, closed=True, nob=True)
        for s in (1, -1): y = R * np.sin(t) * .8; x = s * (r * .52 + r * .14 * (1 - np.cos(2 * t))); q = np.stack([x, y, 1.0 * np.cos(t) * R], 1); q = q / np.linalg.norm(q, axis=1, keepdims=True) * R; m += sweep(q, (g * .4, g), 4, RUB, closed=True, nob=True)
    return m
@shape('blaster')
def blaster(w, h, d, L, pid=None):
    """water blaster, nozzle to the front"""
    m = M(); o = fil([(-d * .45, h * .42, 1.2), (-d * .5, h * .56, 1.2), (-d * .3, h * .74, 1.5), (d * .18, h * .74, 1.), (d * .24, h * .66, .8), (d * .42, h * .64, .5), (d * .42, h * .46, .5), (d * .1, h * .42, 1), (-d * .1, h * .4, 1), (-d * .16, h * .34, .8), (-d * .2, h * .04, 1), (-d * .3, 0, 1), (-d * .34, h * .08, 1), (-d * .27, h * .36, 1)], q3(L, 3, 1, 0), True); m += plate([o], w * .72, .7, C1, q3(L, 2, 1, 1), crease=50).ry(-90)
    s = q3(L, 20, 8, 5); m += lathe(fil([(0, -d * .24), (w * .4, -d * .23, 1), (w * .5, -d * .15, 1), (w * .5, d * .07, 1), (w * .4, d * .15, 1), (0, d * .16)], q3(L, 3, 1, 0)), s, C3, crease=60).rx(90).mv(0, h - w * .5, -d * .02)
    m += rod((0, h * .55, d * .4), (0, h * .55, d / 2), 1.1, s, C3); m += lathe(fil([(.5, 0), (1.6, 0, .2), (1.6, 1.8, .3), (.5, 1.8)], 1), s, C2, crease=40).rx(90).mv(0, h * .55, d / 2 - 1.8)
    m += solidbox(w * .85, h * .15, d * .24, 1, (1, 1, 1), q3(L, 2, 1, 0), C2, y=h * .33).mv(0, 0, d * .22).set(part=3)
    if L < 2: m += plate([fil([(0, 0, .3), (1.2, .3, .3), (.8, -3.4, .4), (-.2, -3, .3)], 2, True)], 1.2, .3, C2).ry(-90).mv(0, h * .36, -d * .13).set(part=3); p = spline([(0, h * .36, -d * .04), (0, h * .14, -d * .06), (0, h * .1, -d * .15), (0, h * .16, -d * .2)], 8); m += sweep(p, .5, 6, C1)
    if L == 0: m += cyl(1.5, 1.2, 16, C2, .2, y=0).mv(0, h - .6 - .6, -d * .02) if False else M()
    return m
@shape('pool', lim2=160, lim1=460)
def pool(w, h, d, L, pid=None):
    r = w / 2; s = q3(L, 40, 22, 12); tr = h / 6; m = M(); p = [(0, .3), (r - 2 * tr, .3)]
    for k in range(3): y = tr + k * 2 * tr; m += sweep(circ(r - tr, s, y)[:-1], tr * 1.02, q3(L, 10, 6, 4), (C1, WHITE, C1)[k], closed=True, crease=80)
    m += lathe([(0, .5), (r - tr, .5)][::-1] if False else [(r - tr, .6), (0, .6)], s, C3); m += lathe([(0, 0), (r - tr, 0)], s, C3)
    if L == 0: m += cyl(1.2, 1, 10, WHITE, .2, y=h - .3).mv(0, -.5, r - tr)
    m.liq = (.6, h * .8); return m
@shape('scooter', hero=1, lim2=160)
def scooter(w, h, d, L, pid=None):
    m = M(); s = q3(L, 12, 6, 4); wr = 5.; zf = d / 2 - wr; zb = -d / 2 + wr
    for z in (zf, zb): m += lathe(fil([(1, -1.2), (wr * .72, -1.1, .1), (wr * .74, -1.4, .2), (wr, -.9, .7), (wr, .9, .7), (wr * .74, 1.4, .2), (wr * .72, 1.1, .1), (1, 1.2)], 2 if L == 0 else 0), q3(L, 28, 18, 10), C3, mats=lambda a, y, i: RUB if a > wr * .73 else C3, crease=50, part=3).rz(90).mv(0, wr, z); m += rod((-2, wr, z), (2, wr, z), .7, 8, METAL)
    dl = zf - zb - 13; m += solidbox(11, 1.6, dl, .6, (1, 1, 1), q3(L, 2, 1, 0), C1, y=wr + .6).mv(0, 0, zb + 5 + dl / 2 - 2); m += solidbox(9, .2, dl - 6, 0, (1, 1, 1), 0, RUB, y=wr + 2.15).mv(0, 0, zb + 5 + dl / 2 - 2)
    z1 = zb + 3 + dl; tz = zf - 4.4; m += sweep([(0, wr + 1.5, z1 - 2), (0, wr + 3, z1 + 2), (0, wr + 9.5, tz - .6)], (1.3, 2), s, C1); top = (0, h - 4, tz - 6.5)
    m += rod((0, wr + 5, tz + 1), (0, wr + 13, tz - .3), 2., s, C1); m += rod((0, wr + 13, tz - .3), top, 1.45, s, METAL); m += rod((0, h * .55, lerp(tz - .3, tz - 6.5, .5)), top, 1.15, s, METAL)
    for x in (1.7, -1.7): m += sweep([(x, wr, zf), (x * 1.1, wr + 4, zf - 1.5), (x * .5, wr + 6, tz + .6)], (.45, 1.1), q3(L, 6, 4, 3), C1)
    m += rod((-w / 2 + 11, h - 3, tz - 6.6), (w / 2 - 11, h - 3, tz - 6.6), 1.2, s, METAL)
    for q in (1, -1): m += lathe(fil([(0, 0), (1.9, 0, .2), (1.7, .8, .1), (1.6, 9.5, .3), (2., 10.4, .2), (0, 11)] , 2 if L == 0 else 0), s, C3, crease=50).rz(-90 * q).mv(q * (w / 2 - 11), h - 3, tz - 6.6)
    m += rod((0, h - 6, tz - 6.4), (0, h - 1.2, tz - 6.7), 1.9, s, C1)
    if L < 2: m += lathe([(1.7, 0), (1.7, 2.2), (1.9, 2.3), (1.9, 0)], s, RUB).mv(0, h * .55, lerp(tz - .3, tz - 6.5, .5)); a = np.linspace(.2, 1.7, 7); G = np.array([np.stack([np.full(7, x), wr + (wr + .9) * np.sin(a), zb - (wr + .9) * np.cos(a) * -1], 1) for x in (-2.2, 2.2)]); m += leafquad(G, None, None, C1, crease=60)
    return m
