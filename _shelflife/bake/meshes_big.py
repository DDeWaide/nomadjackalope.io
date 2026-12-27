"""Garden, auto, camping, large things, made things."""
from meshes_parts import *
from meshes_home import solidbox, label, BX, tagsize, foldstack
from meshes_tools import grip, bolt
from meshes_packs import CATP, rr2, bag
def tube(P, r, L, mat=METAL, n=None, s=None, **kw): return sweep(spline(P, n or q3(L, 12, 5, 2)), r, s or q3(L, 8, 5, 3), mat, crease=70, **kw)
def star(r0, r1, n): a = np.arange(2 * n) * pi / n; r = np.where(np.arange(2 * n) % 2, r0, r1); return np.stack([r * np.cos(a), r * np.sin(a)], 1)
@shape('worklight')
def worklight(w, h, d, L, pid=None):
    m = M(); s = q3(L, 8, 5, 3); yc = h * .62; R, _ = rr(w * .82, d * .92, 3, q3(L, 4, 1, 0), False); m += sweep(np.stack([R[:-1, 0], np.full(len(R) - 1, .8), R[:-1, 1]], 1), .75, s, RUB, closed=True)
    for q in (1, -1): m += tube([(q * w * .4, .8, -d * .1), (q * w * .46, h * .3, -d * .06), (q * w * .47, yc, 0)], .7, L, RUB); m += lathe(fil([(0, 0), (1.5, 0, .1), (1.3, 1.1, .3), (0, 1.2)], 1), q3(L, 14, 6, 4), RUB, crease=35).rz(-90 * q).mv(q * (w * .5 - 1.15), yc, 0)
    b = solidbox(w * .84, h * .56, d * .4, 1.4, (1, 1, 1), q3(L, 3, 1, 0), C1); b += solidbox(w * .74, h * .46, 1.1, .8, (1, 1, 1), q3(L, 2, 1, 0), RUB, y=h * .05).mv(0, 0, d * .19); b += plate([rr2(w * .66, h * .38, .8, q3(L, 3, 1, 0))], .3, .05, LENS, back=False).mv(0, h * .28, d * .245)
    if L == 0:
        for i in range(9): b += solidbox(.7, h * .44, 1.6, .1, (1, 1, 1), 0, RUB, y=h * .06).mv(-w * .34 + i * w * .085, 0, -d * .22)
        for i in range(4):
            for j in range(6): b += solidbox(.7, .7, .12, 0, (1, 1, 1), 0, C1).mv(-w * .27 + j * w * .108, h * .13 + i * h * .085, d * .25)
    b += tag(4.2, 1.3, False).mv(0, h * .525, d * .205); m += b.mv(0, -h * .28, 0).rx(-8).mv(0, yc, 0); m += tube([(-w * .3, h * .86, -2), (-w * .28, h - .5, -2.5), (w * .28, h - .5, -2.5), (w * .3, h * .86, -2)], .7, L, RUB); m.lens = (0, yc, d * .27); return m
@shape('ladder', lim0=2400)
def ladder(w, h, d, L, pid=None):
    """folded step ladder standing upright"""
    m = M(); q = q3(L, 1, 1, 0)
    def chan(W, H, D):
        if L == 2: return solidbox(W, H, D, 0, (1, 1, 1), 0, C1)
        o = V((-W / 2, -D / 2), (W / 2, -D / 2), (W / 2, -D / 2 + .5), (-W / 2 + .5, -D / 2 + .5), (-W / 2 + .5, D / 2 - .5), (W / 2, D / 2 - .5), (W / 2, D / 2), (-W / 2, D / 2)); return plate([o], H, 0, C1, crease=20).rx(-90).mv(0, H / 2, 0)
    for s in (1, -1):
        f = chan(2.8, h - 5, 7).lin(np.diag([-s, 1, 1])).mv(s * (w / 2 - 1.6), 1.5, d * .3); m += f.warp(lambda P: P - np.stack([s * P[:, 1] / h * w * .12, 0 * P[:, 0], P[:, 1] / h * d * .12], 1))
        b = chan(2.2, h - 11, 4.6).lin(np.diag([-s, 1, 1])).mv(s * (w / 2 - 4.4), 1.5, -d * .32); m += b.warp(lambda P: P - np.stack([s * P[:, 1] / h * w * .12, 0 * P[:, 0], -P[:, 1] / h * d * .3], 1))
        for z, X in ((d * .3, w / 2 - 1.6), (-d * .32, w / 2 - 4.4)): m += solidbox(3.6, 4, 7.8 if z > 0 else 5.4, .5, (1, 1, 1), q, RUB).mv(s * X, 0, z)
    for i in range(1, 8):
        y = h * i / 8; W = w - 5.2 - y / h * w * .24; z = d * .3 - y / h * d * .12; m += solidbox(W, 1.6, 7.6, .3, (1, 1, 1), q, METAL, y=y).mv(0, 0, z)
        if L == 0:
            for k in range(5): m += solidbox(W, .22, .5, 0, (1, 1, 1), 0, METAL, y=y + 1.55, skip=('bottom', 'left', 'right')).mv(0, 0, z - 2.8 + k * 1.4)
            for s in (1, -1): m += sweep([(s * W * .46, y - 5.5, z + 2), (s * W * .3, y, z + 2)], (.2, .9), 4, METAL)
        if L < 2 and i % 2: m += rod((-W / 2, y - 6, -d * .32 + y / h * d * .3), (W / 2, y - 6, -d * .32 + y / h * d * .3), .8, q3(L, 6, 4, 3), METAL)
    m += solidbox(w * .82, 5, d * .86, 1, (1, 1, 1), q3(L, 2, 1, 0), RUB, y=h - 5).mv(0, 0, d * .02)
    if L < 2:
        for s in (1, -1): m += rod((s * w * .36, h * .55, d * .2), (s * w * .35, h * .56, -d * .14), .5, 5, METAL)
        m += tag(12, 6, False).ry(90).mv(w / 2 * .93 + .1, h * .3, d * .27)
    return m
@shape('extinguisher', 'wrap')
def extinguisher(w, h, d, L, pid=None):
    r = w * .46; s = q3(L, 32, 22, 12); yb = h * .74; m = lathe(fil([(0, .4), (r * .86, .3), (r * .92, 0, .2), (r * .97, .5, .3), (r, 1.4), (r, h * .16), (r, h * .56), (r, h * .6, 2), (r * .8, h * .7, 3), (2, yb, 1.5), (1.9, yb + .8), (0, yb + .8)] if L < 2 else [(0, 0), (r, 0), (r, h * .16), (r, h * .56), (r, h * .62), (2, yb), (0, yb)], q3(L, 4, 1, 0)), s, C1, label=(h * .16, h * .56), crease=50)
    m += lathe(fil([(2.1, yb + .4), (2.1, yb + 2.2, .2), (1.3, yb + 2.6, .2), (1.2, h * .88), (.8, h * .9), (.8, h - 1.4), (0, h - 1.4)], 1), q3(L, 14, 6, 4), METAL, crease=35); y = h * .87
    m += sweep(spline([(0, y, -1), (0, y + .2, 1.2), (0, y - .4, d * .52)], q3(L, 6, 3, 1)), (.3, 1.2), q3(L, 6, 4, 4), METAL, up=(0, 1, 0)); m += sweep(spline([(0, h - 2.6, -1.4), (0, h - .6, .6), (0, h - .5, d * .54)], q3(L, 7, 3, 1)), (.3, 1.25), q3(L, 6, 4, 4), RUB, up=(0, 1, 0)).set(part=3)
    if L < 2:
        m += lathe(fil([(0, 0), (1.2, 0), (1.2, .7, .1), (0, .75)], 1), q3(L, 16, 8, 4), METAL, mats=lambda a, yy, i: WHITE if yy > .68 else METAL).rx(90).mv(0, yb + 1.5, 1.7); R = np.arange(12) / 12 * tau; m += sweep(np.stack([-2.6 + 0 * R, y + 1.2 + 1.1 * np.sin(R), 1.1 * np.cos(R) + .2], 1), .12, 5, METAL, closed=True); m += rod((-2.4, y + 1.2, 1.2), (1.4, y + 1.2, 1.2), .15, 5, METAL)
    m += tube([(-1.2, yb + 1.6, -.2), (-r * .9, yb + 1.2, -.4), (-w / 2 + .75, h * .56, 0), (-w / 2 + .75, h * .32, .3)], .68, L, RUB, n=q3(L, 14, 6, 2)); m += lathe([(0, h * .15), (1.25, h * .13), (.75, h * .26), (.75, h * .34), (0, h * .34)], q3(L, 12, 6, 4), RUB, crease=40).mv(-w / 2 + .95, 0, .3); return m
@shape('carbattery', 'box')
def carbattery(w, h, d, L, pid=None):
    hb = h * .82
    if L == 2: return merge(gbox(w, hb, d, 0, (1, 1, 1), 0), solidbox(w, h * .1, d, 0, (1, 1, 1), 0, C1, y=hb), solidbox(3, h * .08, 3, 0, (1, 1, 1), 0, C3, y=h * .92).mv(w * .36, 0, d * .28))
    m = gbox(w * .98, hb, d * .97, .5, (1, 1, 1), 1, skip=('top',)); m += solidbox(w, h * .1, d, .6, (1, 1, 1), 2 if L == 0 else 1, C1, y=hb); y = h * .92; m += solidbox(w * .8, h * .04, d * .36, .4, (1, 1, 1), 1, C1, y=y - .1).mv(0, 0, -d * .08)
    for x, c in ((-w * .38, RUB), (w * .38, C3)): m += lathe(fil([(1.35, y - .2), (1.3, y + .1), (.95, y + .2), (.85, h - .05, .1), (0, h)], 1), q3(L, 18, 8, 5), METAL, crease=35).mv(x, 0, d * .3); m += lathe([(1.7, y), (1.7, y + .22), (1.3, y + .25)], q3(L, 18, 8, 5), c).mv(x, 0, d * .3)
    if L == 0:
        for i in range(6): m += lathe(fil([(0, y + .3), (1.1, y + .3), (1.1, y + .9, .1), (0, y + .95)], 1), 12, C1, crease=30).mv(-w * .3 + i * w * .12, 0, -d * .08); m += solidbox(1.6, .2, .3, 0, (1, 1, 1), 0, RUB).mv(-w * .3 + i * w * .12, y + .9, -d * .08)
    for q in (1, -1): m += tube([(q * w * .4, y - .3, -d * .36), (q * w * .39, h - .8, -d * .36), (q * w * .2, h - .3, -d * .36), (0, h - .3, -d * .36)], (.35, .8), L, C1, up=(0, 0, 1))
    return m
@shape('inverter')
def inverter(w, h, d, L, pid=None):
    m = solidbox(w * .9, h * .86, d * .94, .5, (1, 1, 1), q3(L, 2, 1, 0), C1, y=h * .07)
    if L == 2: return m
    n = q3(L, 9, 4, 0); zf = d * .47
    for i in range(n): m += solidbox(.5, h * .1, d * .92, .1, (1, 1, 1), 0, C1, y=h * .9).mv(-w * .4 + i * w * .8 / (n - 1), 0, 0)
    for q in (1, -1): m += solidbox(w * .04, h * .8, d * .92, .2, (1, 1, 1), 0, C1, y=h * .1).mv(q * w * .47, 0, 0); m += solidbox(1.8, .5, d, .1, (1, 1, 1), 0, METAL).mv(q * w * .42, 0, 0)
    for x in (-w * .28, -w * .04):
        m += plate([rr2(3.2, 4, 1)], .2, .05, WHITE, back=False).mv(x, h * .5, zf + .1)
        if L == 0:
            for a in (-.6, .6): m += plate([rr2(.25, .9, .05, 0)], .04, 0, RUB, back=False).mv(x + a, h * .57, zf + .23)
            m += plate([ell(.3, .3, 8)], .04, 0, RUB, back=False).mv(x, h * .38, zf + .23)
    for y in (.36, .62): m += plate([rr2(1.5, .75, .1)], .1, 0, RUB, back=False).mv(w * .2, h * y, zf + .06)
    m += solidbox(1.3, 2, .7, .2, (1, 1, 1), 1, C3, y=h * .36).mv(w * .35, 0, zf); m += lathe([(0, 0), (.22, 0), (.18, .1), (0, .14)], 8, LENS).rx(90).mv(w * .35, h * .78, zf)
    for x, c in ((-2.5, C3), (2.5, RUB)): m += lathe(fil([(0, 0), (.9, 0), (.8, 1.2, .2), (0, 1.3)], 1), q3(L, 12, 6, 4), c, crease=30).rx(-90).mv(x, h * .5, -zf)
    m += label('inverter').rx(-90).mv(0, h + .02, 0); m.lens = (w * .35, h * .78, zf + .1); return m
@shape('tire', hero=1)
def tire(w, h, d, L, pid=None):
    r = w / 2 - .55; ri = r * .62; s = q3(L, 60, 20, 10); wd = h
    p = fil([(ri, wd * .1), (ri + .8, wd * .04, .6), (r * .8, 0, 3), (r * .95, wd * .06, 2), (r * .985, wd * .16, .8), (r, wd * .24), (r, wd * .76), (r * .985, wd * .84, .8), (r * .95, wd * .94, 2), (r * .8, wd, 3), (ri + .8, wd * .96, .6), (ri, wd * .9)], q3(L, 2, 1, 0)); m = lathe(p, s, RUB, crease=50); m += lathe([(ri, wd * .9), (r * .8, wd * .8), (r * .88, wd * .5), (r * .8, wd * .2), (ri, wd * .1)], q3(L, 36, 22, 12), RUB, crease=70)
    if L == 0:
        nb = 36
        for i in range(nb):
            for j, (y0, y1, sh) in enumerate(((.1, .24, 0), (.3, .44, .4), (.56, .7, 0), (.76, .9, .4))):
                a0 = (i + sh) / nb * tau; a1 = a0 + tau / nb * .74; sk = .05 * (1 if j < 2 else -1); R = r + .55 if .2 < y0 < .7 else r + .25; P = [(a0, y0), (a1, y0), (a1 + sk, y1), (a0 + sk, y1)]; q = np.array([(R * sin(a), y * wd, R * cos(a)) for a, y in P]); b = np.array([((r - .25) * sin(a), y * wd, (r - .25) * cos(a)) for a, y in P]); m.add(np.vstack([q, b]), [[0, 1, 2], [0, 2, 3], [4, 5, 1], [4, 1, 0], [5, 6, 2], [5, 2, 1], [6, 7, 3], [6, 3, 2], [7, 4, 0], [7, 0, 3]], None, RUB, crease=20)
    if L < 2:
        x = np.linspace(-.35, .35, 7); G = np.array([np.stack([R * np.sin(x), np.full(7, wd + .12), R * np.cos(x)], 1) for R in (r * .84, r * .73)]); U = np.array([np.stack([np.linspace(.002, .498, 7), np.full(7, v)], 1) for v in (0., 1.)]); m += leafquad(G, U, None, LABEL, both=False)
        for R in (.7, .87): m += lathe([(r * R + .3, wd * .985), (r * R, wd + .1), (r * R - .3, wd * .985)], q3(L, 48, 22, 12), RUB)
    return m
# ---------- light and camp ----------
@shape('flashlight', lim0=3400)
def flashlight(w, h, d, L, pid=None):
    r = w / 2; s = q3(L, 24, 10, 6); b = r * .72
    if L == 2: m = lathe([(0, -d / 2), (b, -d / 2), (b, d * .2), (r, d * .33), (r, d / 2), (0, d / 2)], s, C1, crease=40, mats=lambda a, z, i: LENS if z > d / 2 - .01 else C1)
    else:
        m = lathe(fil([(0, -d / 2), (b * .8, -d / 2, .3), (b, -d / 2 + .8, .2), (b, -d / 2 + 2.3, .1), (b * .9, -d / 2 + 2.35)], 2), s, C1, crease=40, part=3); m += lathe([(b * .74, -d / 2 + 4.), (b * .74, -d / 2 + 1.2), (b * .86, -d / 2 + 1.2), (b * .9, -d / 2 + 1.5), (b * .86, -d / 2 + 1.7), (b * .9, -d / 2 + 2.), (b * .94, -d / 2 + 2.3)], s, METAL, crease=40); m += lathe([(0, -d / 2 + 1.25), (b * .62, -d / 2 + 1.25), (b * .72, -d / 2 + 1.4), (b * .72, -d / 2 + 4)], q3(L, 16, 10, 5), METAL, crease=40); m.pt['door'] = (0, r, -d / 2 + 1.1); m.pt['doorway'] = (0, r, -d / 2 - 3.5); m += lathe(fil([(b * .94, -d / 2 + 2.3), (b * .94, d * .16), (b, d * .17, .1), (b, d * .24, .5), (r, d * .33, .8), (r, d / 2 - .3, .2), (r * .9, d / 2), (r * .84, d / 2 - .2), (r * .82, d / 2 - .5)], 1), s, C1, crease=40)
        m += lathe([(r * .82, d / 2 - .4), (r * .3, d * .4), (0, d * .39)], s, CHROME, crease=70); m += lathe([(r * .84, d / 2 - .25), (0, d / 2 - .25)], s, LENS); n = q3(L, 14, 5, 0)
        for i in range(n): z = -d / 2 + 3 + i * (d * .5 / n); m += lathe([(b * .94, z), (b * 1.0, z + .12), (b * 1.0, z + d * .5 / n * .55), (b * .94, z + d * .5 / n * .65)], q3(L, 20, 8, 5), C1, crease=30)
        for i in range(8 if L == 0 else 0): m += solidbox(.5, 1.6, .22, .05, (1, 1, 1), 0, C1, y=d * .4 - .8).mv(0, 0, r - .06).ry(i * 45)
    pt_ = m.pt; m = m.rx(90).mv(0, r, 0); m.pt = pt_
    if L < 2: m += solidbox(1.1, .6, 1.8, .3, (1, 1, 1), q3(L, 2, 1, 0), RUB).mv(0, r + b * .85, d * .1); m += tag(4, 1.2, False, 1, 3).rx(-90).warp(lambda P: P + np.stack([0 * P[:, 0], -P[:, 2] ** 2 / 3, 0 * P[:, 0]], 1)).ry(90).mv(0, r + b + .07, -d * .12)
    m.lens = (0, r, d / 2); return m
@shape('headlamp')
def headlamp(w, h, d, L, pid=None):
    m = M(); n = q3(L, 40, 22, 12); a = np.arange(n) / n * tau; P = np.stack([np.sin(a) * w * .46, h * .4 + .15 * np.sin(3 * a), np.cos(a) * d * .43 - .4], 1); m += sweep(P, (1.25, .16), 4 if L else 6, C3, closed=True, up=(0, 1, 0), lay='cloth'); b = solidbox(4.8, 3.6, 2.2, .9, (1, 1, 1), q3(L, 3, 1, 0), C1); b += lathe(fil([(0, 0), (1.6, 0), (1.6, .7, .2), (1.35, .8), (1.3, .5), (0, .2)], 1), q3(L, 22, 10, 6), RUB, mats=lambda q, y, i: LENS if q < 1.32 else RUB, crease=35).rx(90).mv(0, 1.8, 1.0)
    b += solidbox(1.2, .4, .8, .15, (1, 1, 1), 1, RUB).mv(1., 3.5, 0); b += solidbox(5.4, 2.6, .5, .2, (1, 1, 1), 1, RUB, y=.4).mv(0, 0, -1.2); m += b.rx(8).mv(0, h * .4 - 1.7, d / 2 - 1.8)
    if L < 2: Q = spline([(0, h * .7, d * .4 - .8), (0, h - .3, d * .1), (0, h * .95, -d * .2), (0, h * .5, -d * .46)], q3(L, 12, 5, 2)); m += sweep(Q, (.14, 1.1), 4, C3, up=(0, 1, 0), lay='cloth'); m += solidbox(3.6, 2.4, 1.6, .5, (1, 1, 1), 1, RUB, y=h * .22).mv(0, 0, -d * .45)
    m.lens = (0, h * .45, d / 2); return m
def bay(m, r, h, L):
    """battery bay in the back of the base: the round wall is cut open there, the door (part 3) closes it, three cells behind"""
    ya, yb = h * .028, h * .172; n = q3(L, 7, 5, 3); a = np.linspace(-.62, .62, n + 1) + pi
    for c in m.c:  # cut the shell
        if (c['mat'] == C1).all() and c['P'][:, 1].max() < h * .31: P = c['P'][c['T']].mean(1); k = (np.abs((np.arctan2(P[:, 0], P[:, 2]) % tau) - pi) < .5) & (P[:, 1] > ya + .3) & (P[:, 1] < yb - .3) & (np.hypot(P[:, 0], P[:, 2]) > r * .8); c['T'] = c['T'][~k]; c['mat'] = c['mat'][~k]; c['part'] = c['part'][~k]
    R = r * .55; G = np.array([np.stack([np.sin(a) * q, 0 * a + y, np.cos(a) * q], 1) for q, y in ((r * .97, ya), (R, ya), (R, yb), (r * .97, yb))]); m += grid(M(), G, None, RUB, crease=30); m += grid(M(), G[:, ::-1], None, RUB, crease=30)
    for q in (0, -1): F = G[:, q]; m.add(F, [[0, 1, 2], [0, 2, 3]], None, RUB); m.add(F, [[0, 2, 1], [0, 3, 2]], None, RUB)
    for i in (-1, 0, 1): b = (yb - ya) * .92; m += lathe([(0, 0), (1.05, 0), (1.05, b * .72), (1.05, b * .74), (1.05, b * .95), (.4, b * .95), (.4, b), (0, b)], q3(L, 12, 7, 4), RUB, mats=lambda q, y, j: METAL if y > b * .94 else C3 if y > b * .73 else RUB, crease=40).mv(sin(pi + i * .3) * r * .78, ya + .05, cos(pi + i * .3) * r * .78)
    D_ = [np.stack([np.sin(a * 1.0) * (r + e), 0 * a + y, np.cos(a) * (r + e)], 1) for e, y in ((.02, ya - .15), (.22, ya), (.22, yb), (.0, yb + .15))]; m += grid(M(), np.array(D_), None, C1, crease=40, part=3, nob=True)
    if L == 0:
        for k in range(4): y = lerp(ya, yb, .3 + k * .12); m += grid(M(), np.array([np.stack([np.sin(np.linspace(-.16, .16, 4) + pi) * (r + e), np.full(4, yy), np.cos(np.linspace(-.16, .16, 4) + pi) * (r + e)], 1) for e, yy in ((.23, y), (.36, y + .12), (.23, y + .24))]), None, C1, part=3, nob=True)
    m.pt['door'] = (0, (ya + yb) / 2, -r); m.pt['doorway'] = (0, h * .02, -r * 1.55)
@shape('lantern', lim0=3000, lim1=900)
def lantern(w, h, d, L, pid=None):
    r = w / 2; s = q3(L, 32, 22, 12); m = M(); y0, y1 = h * .3, h * .7
    m += lathe(fil([(0, 0), (r * .95, 0, .3), (r, .6, .4), (r, h * .14, .6), (r * .84, h * .2, .6), (r * .84, y0, .1), (0, y0)], 2 if L == 0 else 1), s, C1, crease=45); m += lathe(fil([(r * .62, y0), (r * .7, y0 + .6, .5), (r * .7, y1 - .6, .5), (r * .62, y1)], 2 if L == 0 else 1), s, LENS, crease=60)
    m += lathe(fil([(0, y1), (r * .82, y1), (r * .86, y1 + .8, .3), (r * .8, h * .78, .8), (r * .5, h * .84, .8), (r * .3, h * .86), (0, h * .86)], 2 if L == 0 else 1), s, C1, crease=45)
    if L < 2:
        for i in range(4): a = i * pi / 2 + pi / 4; m += rod((r * .78 * sin(a), y0 - .3, r * .78 * cos(a)), (r * .78 * sin(a), y1 + .3, r * .78 * cos(a)), .35, q3(L, 6, 4, 3), C1)
        m += lathe(fil([(0, 0), (1.5, 0, .1), (1.3, 1, .2), (0, 1.1)], 1), q3(L, 18, 8, 5), RUB, crease=30).rx(90).mv(0, h * .1, r - .15); m += bent(5.5, 2.6, r, 5, y=h * .095, off=.05).ry(50); bay(m, r, h, L)
    t = np.linspace(-1, 1, q3(L, 17, 7, 4)); m += sweep(np.stack([np.sin(t * pi / 2) * r * .86, h * .76 + np.cos(t * pi / 2) * (h * .24 - .3), 0 * t], 1), .3 if L < 2 else .5, q3(L, 6, 4, 3), METAL); m.lens = (0, h * .5, 0); return m
@shape('stove', hero=1)
def stove(w, h, d, L, pid=None):
    """two burner camp stove, grate on top"""
    m = M(); hb = h * .72; q = q3(L, 2, 1, 0); m += solidbox(w, hb, d, .7, (1, 1, 1), q, C1, skip=('top',)); yb = hb * .72; R, _ = rr(w - 1, d - 1, .6, 1, False)
    m += loft([(hb, rr(w, d, .7, 1, False)[0]), (hb, R), (yb, R * .98)], None, METAL, cap1=True, crease=30)
    for x in (-w * .24, w * .24):
        s = q3(L, 26, 18, 10); m += lathe(fil([(6.2, yb), (5.6, yb + .7, .3), (4.4, yb + .25), (0, yb + .2)], 1), s, METAL, crease=60).mv(x); m += lathe(fil([(2.9, yb), (2.9, yb + 1.5, .1), (3.2, yb + 1.6, .1), (3.1, yb + 2.1, .2), (0, yb + 2.3)], 1), s, RUB, mats=lambda a, y, i: METAL if y < yb + 1.55 else RUB, crease=35).mv(x)
        if L == 0:
            for i in range(18): m += plate([ell(.16, .22, 5)], .02, 0, RUB, back=False, ao=.3).mv(0, yb + .9, 2.93).ry(i * 20).mv(x)
        gy = h - .3; r = .27
        if L < 2:
            n = q3(L, 7, 3, 0)
            for k in range(n): xx = x + (k / (n - 1) - .5) * w * .38; m += rod((xx, gy, -d * .4), (xx, gy, d * .4), r, q3(L, 6, 3, 3), METAL)
            for zz in (-.4, .4): m += rod((x - w * .2, gy - .3, zz * d), (x + w * .2, gy - .3, zz * d), r, q3(L, 6, 3, 3), METAL)
            for xx in (-.2, .2):
                for zz in (-.4, .4): m += rod((x + xx * w, hb - .6, zz * d), (x + xx * w, gy, zz * d), r, q3(L, 6, 3, 3), METAL)
        else: m += solidbox(w * .4, .5, d * .8, 0, (1, 1, 1), 0, METAL, y=gy).mv(x)
        m += lathe(fil([(0, 0), (1.7, 0, .1), (1.5, 1.3, .3), (0, 1.4)], 1), q3(L, 20, 8, 5), RUB, crease=30).rx(90).mv(x, hb * .5, d / 2 - .02); m += solidbox(.3, 1.6, .3, .1, (1, 1, 1), 0, WHITE).mv(x, hb * .5, d / 2 + 1.25)
    from meshes_produce import metal
    if L < 2: m += metal(merge(rod((w / 2 - .6, hb * .55, -d * .16), (w / 2 + .5, hb * .55, -d * .16), 1.5, 6, METAL), rod((w / 2 + .4, hb * .55, -d * .16), (w / 2 + 1.9, hb * .55, -d * .16), .85, q3(L, 14, 9, 5), METAL)), 'brass'); m += rod((w / 2 + 1.88, hb * .55, -d * .16), (w / 2 + 1.92, hb * .55, -d * .16), .5, 10, RUB)
    m.pt['gas'] = (w / 2 + 1.9, hb * .55, -d * .16)
    if L < 2: m += solidbox(4, 1, 1.4, .3, (1, 1, 1), 1, METAL).mv(0, hb * .3, d / 2 + .4)
    m += tag(11, 2.6, False).mv(0, hb * .7, d / 2 + .03); m.flame = (-w * .24, yb + 2.2, 0); return m
@shape('propane', 'wrap')
def propane(w, h, d, L, pid=None):
    r = w / 2; s = q3(L, 36, 22, 12); lab = (h * .16, h * .66); y = h * .88
    if L == 2: m = lathe([(0, 0), (r * .9, 0), (r, h * .1), (r, h * .7), (1.4, h * .87), (1.2, h), (0, h)], s, C1, label=lab); m.pt['valve'] = (0, h * .885, 0); return m
    m = lathe(fil([(0, .6), (r * .6, .5), (r * .72, 0, .2), (r * .82, .2, .3), (r * .98, h * .06, 1.2), (r, h * .12), (r, h * .7, 2), (r * .82, h * .82, 2.4), (1.7, h * .88, 1), (1.5, h * .885)], q3(L, 4, 1, 0)), s, C1, label=lab, crease=55)
    m += lathe([(1.6, y), (1.45, y + .2), (1.25, y + .3), (1.4, y + .5), (1.25, y + .7), (1.4, y + .9), (1.25, y + 1.1), (1.4, y + 1.3), (1.25, h - .2), (.9, h), (.8, h - .8), (0, h - .8)], q3(L, 20, 8, 5), METAL, crease=40); m += lathe(fil([(1.55, y + .3), (1.6, y + .4), (1.55, h - .1, .1), (0, h)], 1), q3(L, 16, 8, 5), WHITE, part=1, crease=35); m.pt['valve'] = (0, h * .885, 0); return m
@shape('firewood', hero=1)
def firewood(w, h, d, L, pid=None):
    """split logs, two black straps, a paper label on top"""
    m = M(); g = rng(9); L0 = [(-12.2, 5.4), (0, 5.2), (12, 5.6), (-6.2, 14.6), (6.5, 14.2), (0, 21), (-13, 15.2), (13.2, 15)][:8 if L < 2 else 6]
    for i, (x, y) in enumerate(L0):
        a0 = g.random() * tau; R = 6.3 if i < 6 else 4.4; n = q3(L, 10, 6, 4); a = np.arange(n) / n * tau; hf = n // 2; split = np.abs(np.cos(a - pi / 2)); f = np.array([R * (1.0 if j <= hf else .5 / max(.42, abs(sin(a[j] + (.35 if j % 2 else -.2))))) * (.92 + .14 * g.random()) for j in range(n)]); f = np.minimum(f, R * 1.05); c, s_ = cos(a0), sin(a0); sec = np.stack([np.cos(a) * f, np.sin(a) * f], 1) @ np.array([[c, s_], [-s_, c]]); nz = q3(L, 5, 2, 1); ln = d * (.95 + .05 * g.random()); z = np.linspace(-ln / 2, ln / 2, nz + 1); G = []
        for j, zz in enumerate(z): q = np.vstack([sec, sec[:1]]) * (1 + .03 * np.sin(j * 2.1 + i)); G.append(np.stack([x + q[:, 0] + .4 * sin(j + i), np.maximum(y + q[:, 1], 0), np.full(n + 1, zz)], 1))
        G = np.array(G); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(np.vstack([sec, sec[:1]]), axis=0), axis=1))]; U = np.stack([np.repeat(z[:, None], n + 1, 1), np.repeat(s[None], nz + 1, 0)], 2)
        grid(m, G[:, :hf + 1], U[:, :hf + 1], WOOD, lay='bark', crease=40); grid(m, G[:, hf:], U[:, hf:], WOOD, lay='wood', crease=35)
        for j, up in ((0, 0), (-1, 1)): c_ = G[j][:-1]; o = np.arange(n); T = np.stack([o, (o + 1) % n, np.full(n, n)], 1); m.add(np.vstack([c_, c_.mean(0)]), T if up else T[:, ::-1], np.vstack([sec, [[0, 0]]]) + V(6, 6), WOOD, lay='woodend')
    if L < 2:
        from shapely.geometry import MultiPoint
        pts = np.vstack([c['P'][np.abs(c['P'][:, 2]) < d * .4][:, :2] for c in m.c if len(c['P'])]); hu = np.array(MultiPoint(pts).convex_hull.buffer(.25).simplify(.3).exterior.coords)[:-1]; hu = hu if area2(hu) > 0 else hu[::-1]
        for z in (-d * .26, d * .26): m += sweep(np.c_[hu, np.full(len(hu), z)], (.12, .8), 4, RUB, closed=True, up=(0, 0, 1) if False else None, crease=30)
        top = lambda x: np.array([max(pts[np.abs(pts[:, 0] - q) < 1.6][:, 1]) if (np.abs(pts[:, 0] - q) < 1.6).any() else 0 for q in x]); P_ = tag(22, 9, False, 8, 2).rx(-90); ys = np.interp(P_.c[0]['P'][:, 0], hu[np.argsort(hu[:, 0])][:, 0], hu[np.argsort(hu[:, 0])][:, 1]); up_ = [p for p in hu if p[1] > h * .5]; up_ = np.array(sorted(up_, key=lambda p: p[0])); P_.c[0]['P'][:, 1] = np.interp(P_.c[0]['P'][:, 0], up_[:, 0], up_[:, 1]) + .3; m += P_
    return m
@shape('lighter')
def lighter(w, h, d, L, pid=None):
    m = M(); y = h / 2; P = spline([(0, y * .8, -d / 2 + .1), (0, y * .85, -d / 2 + 3), (0, y, -d / 2 + 7), (0, y * 1.1, -d / 2 + 12)], q3(L, 10, 4, 2)); k = np.linspace(0, 1, len(P)); m += sweep(P, (np.interp(k, [0, .1, .4, .8, 1], [.7, 1., 1.15, 1.35, .8]), np.interp(k, [0, .1, .5, 1], [.6, .85, .95, .7])), q3(L, 14, 6, 4), C1, up=(0, 1, 0), crease=60); m += lathe(fil([(.6, 0), (.55, .4), (.42, .8), (.42, d * .5, .1), (.3, d * .515), (.28, d * .5), (0, d * .5)], 1), q3(L, 12, 6, 4), METAL, crease=40).rx(90).mv(0, y * 1.12, -d / 2 + 11.4)
    if L < 2: m += plate([fil([(-.6, 0, .2), (.6, 0, .2), (.4, -1.3, .3), (-.5, -1.1, .3)], 2, True)], .7, .15, C2).ry(-90).mv(0, y - .8, -d / 2 + 8.6).set(part=3); m += solidbox(.7, .35, 1.8, .12, (1, 1, 1), 1, C2).mv(0, h - .55, -d / 2 + 6.8); m += tag(3, 1, False).ry(90).mv(.93, y * .95, -d / 2 + 4.6)
    m.flame = (0, y * 1.12, d / 2); return m
@shape('grill', hero=1, lim2=160)
def grill(w, h, d, L, pid=None):
    """kettle grill on three legs"""
    m = M(); r = w / 2 - 2; s = q3(L, 36, 22, 12); yr = h * .7; bh = r * .62
    m += lathe([(2, yr - bh), (r * .5, yr - bh * .88), (r * .85, yr - bh * .5), (r * .985, yr - bh * .1), (r, yr - .4), (r * 1.015, yr), (r * .97, yr)] if L < 2 else [(0, yr - bh), (r * .7, yr - bh * .7), (r, yr), (r * .9, yr)], s, C1, crease=70); m += lathe([(r * .97, yr), (r * .93, yr - bh * .15), (r * .6, yr - bh * .78), (0, yr - bh * .92)], s, C1, crease=70)
    lid = lathe(spline([(r * 1.03, yr + .2, 0), (r * 1.02, yr + bh * .12, 0), (r * .86, yr + bh * .52, 0), (r * .5, yr + bh * .86, 0), (0, yr + bh * .97, 0)], q3(L, 10, 4, 2))[:, :2], s, C1, crease=80)
    if L < 2: lid += tube([(-5.5, yr + bh * .93, 2), (-5, yr + bh * 1.12, 2.4), (5, yr + bh * 1.12, 2.4), (5.5, yr + bh * .93, 2)], .45, L, METAL); lid += rod((-4.4, yr + bh * 1.13, 2.4), (4.4, yr + bh * 1.13, 2.4), 1.25, q3(L, 10, 6, 4), RUB); lid += tag(9, 4, False).rx(-28).mv(0, yr + bh * .36, r * .96)
    m += lid.set(part=1)
    for a in (90, 210, 330): a = math.radians(a); m += rod((sin(a) * r * .55, yr - bh * .78, cos(a) * r * .55), (sin(a) * (w / 2 - 3.5), 1.5, cos(a) * (d / 2 - 4)), 1.25, q3(L, 9, 5, 3), METAL)
    if L < 2:
        for a in (210, 330): a = math.radians(a); x = sin(a) * (w / 2 - 3.5); m += lathe(fil([(1, -1.6), (6.6, -1.4, .3), (7.4, -1, .5), (7.4, 1, .5), (6.6, 1.4, .3), (1, 1.6)], 1), q3(L, 22, 10, 6), RUB, mats=lambda q, y, i: WHITE if q < 5 else RUB, crease=40, part=3).rz(90).mv(x + (2.6 if x > 0 else -2.6), 7.4, cos(a) * (d / 2 - 4))
        m += lathe([(0, h * .28), (r * .6, h * .28), (r * .62, h * .3), (0, h * .29)], s, METAL); m += lathe([(0, yr - bh - 7), (5.6, yr - bh - 6.6), (5.6, yr - bh - 5), (2, yr - bh - .5)], 18, METAL, crease=40); n = q3(L, 19, 7, 0)
        for i in range(n): x = -r * .9 + 1.8 * r * i / (n - 1); z = sqrt(max(0, (r * .93) ** 2 - x * x)); m += rod((x, yr - .8, -z), (x, yr - .8, z), .22, 4, METAL, None)
        m += sweep(circ(r * .93, s, yr - .8)[:-1], .3, 5, METAL, closed=True); m += tube([(-6, yr - 3, r * 1.0), (-6, yr - 3, r + 3.6), (6, yr - 3, r + 3.6), (6, yr - 3, r * 1.0)], .5, L, METAL); m += rod((-5, yr - 3, r + 3.6), (5, yr - 3, r + 3.6), 1.3, 8, RUB)
    m.flame = (0, yr - bh * .6, 0); return m
@shape('firepit')
def firepit(w, h, d, L, pid=None):
    m = M(); r = w / 2; s = q3(L, 44, 22, 12); yb = h * .28; m += lathe(fil([(0, yb), (r * .35, yb + .3, 4), (r * .75, h * .62, 6), (r * .9, h - 1.6), (r * .99, h - 1.4, .2), (r, h - .3, .3), (r * .97, h, .2), (r * .87, h - .2, .3), (r * .73, h * .66, 6), (r * .34, yb + 1.4, 4), (0, yb + 1.1)] if L < 2 else [(0, yb), (r * .7, h * .6), (r, h), (r * .9, h), (r * .6, h * .62), (0, yb + 1)], q3(L, 3, 1, 0)), s, C1, crease=50)
    for i in range(3): m += sweep(spline([(0, h * .72, r * .8), (0, h * .4, r * .72), (0, 0.6, r * .84)], q3(L, 6, 2, 1)), (.5, 2.2), q3(L, 6, 4, 4), C1, up=(0, 0, 1)).ry(i * 120 + 30)
    n = q3(L, 9, 0, 0)
    for i in range(n): x = -r * .5 + r * i / (n - 1); z = sqrt(max(0, (r * .56) ** 2 - x * x)); m += rod((x, h * .6, -z * 1.18), (x, h * .6, z * 1.18), .4, 5, METAL)
    m.flame = (0, h * .55, 0); return m
@shape('campchair', lim2=160)
def campchair(w, h, d, L, pid=None):
    m = M(); s = q3(L, 8, 5, 3); X, Z = w * .36, d / 2 - 2.5; sy = h * .46; r = .85
    for q in (1, -1):
        for a, b in (((q * X, 1.5, Z), (-q * X * .92, sy, Z * .95)), ((q * X, 1.5, -Z), (-q * X * .92, sy * .9, -Z * .8)), ((q * X, 1.5, Z), (q * X, sy * .92, -Z * .8)), ((q * X, 1.5, -Z), (q * X, sy, Z * .95)), ((q * X, 1.5, -Z), (q * X * 1.02, h - 2, -Z * 1.02)), ((q * X, sy, Z * .95), (q * X * 1.12, h * .68, Z))): m += rod(a, b, r, s, METAL)
        for z in (Z, -Z): m += lathe(fil([(0, 0), (2.4, 0, .3), (1.3, 1.8, .5), (1.2, 3.2), (0, 3.2)], 1), q3(L, 12, 6, 4), RUB, crease=45).mv(q * X, 0, z)
        n = q3(L, 7, 3, 1); t = np.linspace(0, 1, n + 1); xx = np.linspace(-1, 1, q3(L, 4, 2, 1) + 1); A = np.array([[(q * (X * 1.07 + 1) + e * 4.2, h * .69 - 1.6 * sin(pi * tt) - .7 * abs(e), lerp(Z + 1, -Z, tt)) for e in xx] for tt in t]); m += leafquad(A, np.stack([A[..., 0], A[..., 2]], 2), 'cloth', CLOTH)
    nx, nz = q3(L, (10, 9), (4, 4), (2, 2)); U, V_ = np.meshgrid(np.linspace(-1, 1, nx + 1), np.linspace(0, 1, nz + 1)); sag = (1 - U ** 2) * np.sin(V_ * pi) * 5.5; G = np.stack([U * X * .95, sy - sag - V_ * 1.5, lerp(Z * .98, -Z * .85, V_)], 2); m += leafquad(G, np.stack([G[..., 0], G[..., 2]], 2), 'cloth', CLOTH); bk = np.stack([U * X, lerp(sy - 2, h - .3, V_) + (V_ > .98) * (1.5 * U ** 2 - 1.5), -Z * lerp(.86, 1.02, V_) - (1 - U ** 2) * 6 * np.sin(np.clip(V_, 0, .9) * pi * .8 + .3)], 2); m += leafquad(bk, np.stack([bk[..., 0], bk[..., 1]], 2), 'cloth', CLOTH)
    if L < 2: m += lathe([(4, h * .57), (4.6, h * .69), (4.2, h * .69), (3.6, h * .58), (0, h * .575)], 14, CLOTH3, lay='cloth', crease=40).mv(X * 1.07 + 1, 0, Z * .55); m += tag(9, 5, False).rx(-8).mv(0, h * .84, -Z * .97 - .9)
    return m
def along(v): a = math.atan2(v[1], v[2]); return a
@shape('bike', hero=1, lim0=6500, lim1=700, lim2=260)
def bike(w, h, d, L, pid=None):
    """mountain bike, front wheel to +z"""
    m = M(); s = q3(L, 9, 5, 3); R = h * .345; zr, zf = -d / 2 + R, d / 2 - R; r = 1.6; bb = V(0, R * .92, zr + d * .255); st = V(0, h * .79, zr + d * .15); hb, ht = V(0, h * .665, zf - d * .15), V(0, h * .785, zf - d * .178); ax = V(0, R, zf); rx = V(0, R, zr)
    T = lambda a, b, q, mt=C1: rod(a, b, q, s, mt)
    m += T(bb, hb + (ht - hb) * .15, r * 1.45); m += T(st - V(0, 2, 0), ht - (ht - hb) * .15, r * 1.2); m += T(bb, st, r * 1.1); m += T(hb - (ht - hb) * .12, ht + (ht - hb) * .12, r * 1.35)
    for q in (1, -1):
        m += sweep(spline([bb + V(q * 1.5, 0, -2), bb * .55 + rx * .45 + V(q * 3.6, .3, 0), rx + V(q * 5.6, 0, 1)], q3(L, 5, 3, 1)), .85, q3(L, 7, 4, 3), C1); m += sweep(spline([st + V(q * 1.2, -3, 0), st * .5 + rx * .5 + V(q * 4, 0, 0), rx + V(q * 5.6, .5, 0)], q3(L, 5, 3, 1)), .75, q3(L, 7, 4, 3), C1)
        m += T(ax + V(q * 4.9, 0, 0), ax + (hb - ax) * .62 + V(q * 4.9, 0, .4), 1.55, C3); m += T(ax + (hb - ax) * .55 + V(q * 4.9, 0, .4), hb + V(q * 4.9, -2.5, 0), 1.15, METAL)
    m += solidbox(13, 3.2, 4, 1.2, (1, 1, 1), q3(L, 2, 1, 0), C3).mv(0, hb[1] - 4.4, hb[2]); m += T(st, st + V(0, h * .115, -2.6), 1.15, METAL)
    k = q3(L, 56, 18, 8); a_ = np.arange(k) / k * tau; circ_ = lambda q: np.stack([0 * a_, q * np.cos(a_), q * np.sin(a_)], 1); tr = 2.6
    for c, rear in ((ax, 0), (rx, 1)):
        W = sweep(circ_(R - tr), tr * (1 - .035 * (np.arange(k) % 2) * (L == 0)), q3(L, 10, 5, 3), RUB, closed=True, crease=30 if L == 0 else 70)
        if L == 0:
            for i in range(0): pass
        rimr = R - tr * 1.9; W += sweep(circ_(rimr), (.75, 1.35), q3(L, 6, 4, 3), RUB, closed=True, crease=40); W += rod((-4.6, 0, 0), (4.6, 0, 0), .8, q3(L, 8, 5, 3), METAL); W += lathe([(.9, -3.2), (2.6, -3.), (2.6, -2.7), (1.6, -2.4), (1.6, 2.4), (2.6, 2.7), (2.6, 3.), (.9, 3.2)], q3(L, 14, 7, 4), RUB, crease=40).rz(90)
        n = q3(L, 32, 12, 0)
        for i in range(n): a = i / n * tau; b = a + (.35 if (i // 2) % 2 else -.35); e = 1 if i % 2 else -1; W += sweep([(2.7 * e, 2.4 * cos(b), 2.4 * sin(b)), (.4 * e, (rimr - .7) * cos(a), (rimr - .7) * sin(a))], .1 if L == 0 else .16, 3, METAL, None)
        if L < 2: W += plate([star(8, 7.4, 14) if L == 0 else ell(7.7, 7.7, 12), ell(5.8, 5.8, q3(L, 20, 8, 5))], .22, 0, METAL, crease=20).ry(90).mv(-3.9, 0, 0); W += plate([star(2, 6.2, 5)], .2, 0, METAL, crease=20).ry(90).mv(-3.9, 0, 0)
        if rear and L < 2:
            for i in range(q3(L, 6, 2, 0)): W += plate([star(2.4 + i * .62, 3. + i * .62, 11 + i * 2)] if L == 0 else [ell(3 + i * 3, 3 + i * 3, 8)], .22, 0, METAL, crease=20).ry(90).mv(4.7 - i * (.42 if L == 0 else 1.6), 0, 0)
        m += W.mv(*c)
    if L < 2:
        m += plate([star(8.3, 9.1, 32) if L == 0 else ell(8.8, 8.8, 14), ell(5.6, 5.6, q3(L, 18, 8, 5))], .3, 0, RUB, crease=20).ry(90).mv(4.3, bb[1], bb[2]); m += plate([star(2, 6.4, 5)], .5, 0, RUB, crease=20).ry(90).mv(4.5, bb[1], bb[2])
        cz, cy = bb[2], bb[1]; ch = [(4.35, cy + 8.8 * cos(a), cz + 8.8 * sin(a)) for a in np.linspace(0, pi, 9)] + [(4.3, R - 13.5, zr + 5.0), (4.3, R - 16, zr + 3.2), (4.3, R - 14.4, zr + 1.4), (4.3, R - 9, zr + 2.6), (4.3, R - 5.4, zr + 1.4)] + [(4.2, R + 4.6 * cos(a), zr + 4.6 * sin(a)) for a in np.linspace(-pi * .75, 0, 6)]; m += sweep(ch, (.42, .3), 4, METAL, closed=True, crease=30)
        m += solidbox(1.2, 8.5, 1.8, .5, (1, 1, 1), 1, RUB).rx(-14).mv(5.4, R - 15.8, zr + 3.); m += solidbox(2, 4, 3, .8, (1, 1, 1), 1, RUB).mv(6, R - 7.5, zr + 2.4)
        for y, z in ((R - 13.4, zr + 3.6), (R - 7, zr + 2.4)): m += plate([star(1.9, 2.3, 9)], .5, 0, RUB, crease=20).ry(90).mv(4.6, y, z)
    m += rod(bb - V(5.5, 0, 0), bb + V(5.5, 0, 0), 1.9, s, RUB)
    for q, a in ((1, -.35), (-1, -.35 + pi)): e = bb + V(q * 6.4, -17 * cos(a), 17 * sin(a)); m += sweep([bb + V(q * 5.4, 0, 0), e], (.75, 1.5), q3(L, 6, 4, 3), RUB, up=(1, 0, 0)); m += solidbox(9.6, 1.8, 9, .4, (1, 1, 1), q3(L, 1, 1, 0), RUB, y=-.9).mv(e[0] + q * 5.6, e[1], e[2])
    sp = st + V(0, h * .12, -2.6); z = np.linspace(-1, 1, q3(L, 14, 6, 3) + 1); G = []; a = np.linspace(0, tau, q3(L, 12, 6, 4) + 1)
    for zz in z: hw = np.interp(zz, [-1, -.8, -.45, 0, .5, .9, 1], [3.5, 7, 7.2, 3.6, 2.2, 1.6, .6]); G.append(np.stack([np.cos(a) * hw, np.sin(a) * np.where(np.sin(a) > 0, 2.3, 1.2) * (1 if abs(zz) < 1 else .4) + .6 * zz * zz, np.full(len(a), zz * 13.5 + 1)], 1))
    m += grid(M(), np.array(G), None, RUB, crease=70).mv(*sp)
    hy = h - 3.4; hz = ht[2] - 2; m += rod(ht, (0, hy - 1.5, hz + 1), 1.7, s, RUB); m += rod((0, hy - 1.6, hz + .5), (0, hy - .4, hz + 4), 1.5, s, RUB); m += sweep(spline([(-w / 2, hy + 1.4, hz + 1.6), (-w * .28, hy + 1.2, hz + 2.6), (-w * .1, hy - .4, hz + 4.2), (w * .1, hy - .4, hz + 4.2), (w * .28, hy + 1.2, hz + 2.6), (w / 2, hy + 1.4, hz + 1.6)], q3(L, 18, 8, 4)), 1.15, s, RUB)
    for q in (1, -1):
        m += rod((q * w / 2, hy + 1.4, hz + 1.6), (q * (w / 2 - 12), hy + 1.35, hz + 1.95), 1.65, s, RUB)
        if L < 2: m += tube([(q * (w / 2 - 14), hy + .7, hz + 3), (q * (w / 2 - 11), hy + .5, hz + 6), (q * (w / 2 - 2), hy + .4, hz + 6.4)], (.35, .55), L, METAL, n=q3(L, 5, 3, 1)); m += tube([(q * (w / 2 - 14.5), hy, hz + 3.4), (q * w * .13, hy - 5, hz + 11), (q * 3, hy - 14, hz + 8), (q * 2.4, hb[1] - 4, hb[2] + 3)], .3, L, RUB, n=q3(L, 9, 4, 2), s=q3(L, 5, 3, 3)); m += rod((q * (w / 2 - 13), hy + 1.35, hz + 2), (q * (w / 2 - 14.6), hy + 1.3, hz + 2.1), 1.9, s, RUB)
        if L < 2: dt = bb * .45 + hb * .55; an = math.degrees(math.atan2((hb - bb)[1], (hb - bb)[2])); m += tag(26, 3.6, False).rz(q * -an if q > 0 else an).ry(q * 90).mv(q * (r * 1.45 + .06), dt[1], dt[2])
    return m
@shape('dumbbell')
def dumbbell(w, h, d, L, pid=None):
    r = w / 2; m = M(); hx = np.arange(6) / 6 * tau + pi / 6; o = np.stack([np.cos(hx), np.sin(hx)], 1) * r / cos(pi / 6) * .99; t = d * .3
    for q in (1, -1): m += plate([fil([(*p, 1.2) for p in o], q3(L, 2, 1, 0), True)], t, 1., RUB, q3(L, 2, 1, 1), crease=40).mv(0, r, q * (d / 2 - t / 2)); m += lathe([(0, 0), (r * .55, 0), (r * .5, .15), (0, .15)], q3(L, 20, 8, 5), C3, crease=30).rx(90 * q).mv(0, r, q * d / 2 - q * .02)
    z = np.linspace(-1, 1, q3(L, 12, 4, 2) + 1); m += lathe([(1.45 + .28 * (1 - q * q), q * (d / 2 - t + .3)) for q in z], q3(L, 18, 8, 5), METAL, crease=80, lay='rope', tile=2.).rx(90).mv(0, r, 0)
    if L < 2: m += tag(5, 3, False).mv(0, r, d / 2 + .16)
    return m
# ---------- garden ----------
@shape('seedpacket', 'flat')
def seedpacket(w, h, d, L, pid=None):
    if L == 2: return gbox(w, h, d, 0, (1, 1, 1), 0, uv='flat', skip=('left', 'right', 'top', 'bottom'))
    return bag(w, h, d, L, (0, 1.), 4, wr=.02, seed=2, pinch=0, serr=False, n=q3(L, (6, 8), (2, 3), (1, 1)), fill=lambda t: np.clip(t * 4 + .2, 0, 1) ** .5 * np.clip((1 - t) * 2 + .15, 0, 1) ** .6)
@shape('claypot')
def claypot(w, h, d, L, pid=None):
    r = w / 2; s = q3(L, 40, 22, 12); b = r * .64; m = lathe(fil([(1, .4), (b * .9, .3), (b, 0, .4), (b + .3, .6), (r * .88, h * .76), (r * .97, h * .765, .3), (r, h * .8, .3), (r, h - .4, .6), (r * .94, h, .4), (r * .88, h - .6, .3), (r * .83, h * .74), (b * .9, 1.8, .6), (1, 1.4)] if L < 2 else [(0, 0), (b, 0), (r * .88, h * .76), (r, h * .78), (r, h), (r * .87, h), (b, 2), (0, 1.6)], 2 if L == 0 else 1), s, C1, lay='grain', tile=16., crease=50)
    if L == 0: m += lathe([(1, 1.4), (1, .4)], 8, C1, ao=.4)
    return m
@shape('trough')
def trough(w, h, d, L, pid=None):
    m = M(); n = 3; bh = h / n; t = 1.8; q = q3(L, 1, 1, 0)
    for i in range(n if L < 2 else 1):
        H = bh if L < 2 else h
        for s in (1, -1): m += solidbox(w, H - .25, t, .15, (1, 1, 1), q, WOOD, y=i * bh).mv(0, 0, s * (d / 2 - t / 2)); m += solidbox(t, H - .25, d - 2 * t, .15, (1, 1, 1), q, WOOD, y=i * bh).mv(s * (w / 2 - t - .6), 0, 0)
    m += solidbox(w - 5, 1.2, d - 2 * t, 0, (1, 1, 1), 0, WOOD, y=1.4)
    if L < 2:
        for x in (1, -1):
            for z in (1, -1):
                m += solidbox(3.6, h * .96, 3.6, .2, (1, 1, 1), 1, WOOD).mv(x * (w / 2 - 5), 0, z * (d / 2 - t - 1.8))
                for k in range(n): m += bolt(.55, .2, L, METAL).rx(90 * z).mv(x * (w / 2 - 5), bh * (k + .5), z * d / 2 - z * .05)
    return m
@shape('wateringcan', lim2=160, lim1=420)
def wateringcan(w, h, d, L, pid=None):
    m = M(); r = w / 2; s = q3(L, 32, 22, 12); hb = h * .6; z0 = -d * .1; b = lathe(fil([(0, .5), (r * .9, .5), (r * .93, 0, .1), (r * .96, .3, .2), (r * .95, h * .12), (r * .97, h * .13, .2), (r * .95, h * .14), (r * .86, hb - .4), (r * .9, hb, .2), (r * .82, hb), (r * .8, hb - 1), (r * .86, 1.4), (0, 1.2)], 1), s, C1, crease=45); m += b.mv(0, 0, z0)
    a = np.linspace(-pi / 2, pi / 2, q3(L, 11, 5, 3)); G = np.array([np.stack([np.sin(a) * r * .87 * k, hb + e + 0 * a, z0 + np.cos(a) * r * .87 * k], 1) for k, e in ((1, -.1), (.9, h * .05), (.7, h * .08))]); m += leafquad(G, None, None, C1, crease=70)
    zt = d / 2; P = spline([(0, h * .14, z0 + r * .82), (0, h * .4, z0 + r * 1.35), (0, h * .74, zt - 6), (0, h * .8, zt - 3.4)], q3(L, 10, 4, 2)); m += sweep(P, np.linspace(1.9, 1.05, len(P)), q3(L, 12, 6, 4), C1); m += lathe(fil([(1, 0), (1.2, 1), (3.4, 3.2), (3.5, 3.6, .1), (3.2, 3.9, .3), (0, 4.1)], 1), q3(L, 24, 10, 6), C1, mats=lambda a_, y, i: METAL if y > 3.6 else C1, crease=45).rx(52).mv(0, h * .795, zt - 3.8)
    if L == 0:
        for i in range(18): q = sqrt((i + .5) / 18) * 2.7; A = i * 2.4; m += plate([ell(.16, .16, 5)], .01, 0, RUB, back=False).rx(-90).mv(q * cos(A), 4.12 - q * .04, q * sin(A)).rx(52).mv(0, h * .795, zt - 3.8)
        m += rod((0, h * .56, z0 + r * .8), (0, h * .62, z0 + r * 1.75), .4, 6, C1)
    m += tube([(0, h * .18, z0 - r * .93), (0, h * .4, -d / 2 + .7), (0, h * .72, -d / 2 + 1), (0, h * .97, -d * .2), (0, h * .93, z0 + r * .4), (0, hb + h * .05, z0 + r * .78)], (.45, 1.15), L, C1, n=q3(L, 18, 7, 3)); m.liq = (1.2, hb * .95)
    if L < 2: m += bent(8, 5, r * .915, 6, y=h * .35, off=.1).ry(65).mv(0, 0, z0)
    return m
@shape('trowel')
def trowel(w, h, d, L, pid=None):
    m = M(); nz, nx = q3(L, (10, 8), (4, 4), (2, 2)); zt = d / 2; z0 = zt - 14.5; t = np.linspace(0, 1, nz + 1); x = np.linspace(-1, 1, nx + 1); G = []
    for tt in t: wd = w / 2 * (.82 + .18 * sstep(0, .2, tt)) * np.clip(1 - max(0, tt - .45) ** 1.8 / .36, .04, 1); y = .4 + 2.2 * (x * wd / (w / 2)) ** 2 * (1 - .4 * tt) + .3 * tt * tt; G.append(np.stack([x * wd, y, np.full(nx + 1, z0 + tt * 14.5)], 1))
    G = np.array(G); m += grid(M(), G[::-1], None, METAL, crease=70); m += grid(M(), G - V(0, .12, 0), None, METAL, crease=70); m += tube([(0, .5, z0 + 2.4), (0, .6, z0), (0, 2.3, z0 - 2.4), (0, 2.6, z0 - 4)], .5, L, METAL, n=q3(L, 8, 4, 2)); m += grip([(0, 2.6, z0 - 3.4), (0, 2.6, z0 - 7), (0, 2.5, -d / 2 + 1.2)], [.95, 1.35, 1.1, 1.3], [.95, 1.4, 1.2, 1.35], L, C1)
    if L == 0:
        for k in range(5): m += sweep(circ(1.42, 12)[:-1][:, [0, 2, 1]] * V(1, .97, 1) + V(0, 2.55, z0 - 5 - k * 1.1), .12, 4, RUB, closed=True)
    return m
@shape('shovel')
def shovel(w, h, d, L, pid=None):
    m = M(); nz, nx = q3(L, (12, 10), (5, 4), (2, 2)); zt = d / 2; z0 = zt - 30; t = np.linspace(0, 1, nz + 1); x = np.linspace(-1, 1, nx + 1); G = []
    for tt in t: wd = w / 2 * min(1, .93 + tt * .4) * np.clip(1 - max(0, tt - .5) ** 2 / .26, .05, 1); y = .4 + 3.6 * (x * wd / (w / 2)) ** 2 + 2. * (1 - tt) ** 2.2 + 1.2 * np.exp(-(x / .2) ** 2) * (1 - tt) ** 2; G.append(np.stack([x * wd, y, np.full(nx + 1, z0 + tt * 30)], 1))
    G = np.array(G); m += grid(M(), G[::-1], None, C3, crease=60); m += grid(M(), G - V(0, .2, 0), None, C3, crease=60); yb = 3.4
    for q in (1, -1): m += solidbox(w * .36, .5, 1.5, .15, (1, 1, 1), 1 if L < 2 else 0, C3).mv(q * w * .29, G[0, 0, 1] - 1.2, z0 - .4)
    hy = h - 2.; P = spline([(0, yb - 1.4, z0 + 6), (0, yb, z0), (0, hy * .72, z0 - 12), (0, hy * .85, z0 - 24)], q3(L, 10, 4, 2)); m += sweep(P, np.interp(np.linspace(0, 1, len(P)), [0, .3, 1], [.9, 1.9, 1.95]), q3(L, 12, 6, 4), C3); m += rod((0, hy * .82, z0 - 20), (0, hy, -d / 2 + 1.7), 1.75, q3(L, 12, 6, 4), WOOD, 'round' if L == 0 else 'flat')
    if L < 2: m += bolt(.5, .3, L, METAL).mv(0, hy * .8 + 1.9, z0 - 17)
    return m
@shape('solarlight')
def solarlight(w, h, d, L, pid=None):
    r = w / 2; s = q3(L, 28, 18, 10); y0 = h * .62; m = lathe([(0, 0), (.55, h * .2), (.6, h * .22)], 6, RUB, crease=30); m += rod((0, h * .2, 0), (0, y0, 0), .62, q3(L, 10, 6, 4), METAL); m += lathe(fil([(0, y0), (r * .5, y0, .2), (r * .56, y0 + .8, .1), (r * .56, y0 + 1.1), (0, y0 + 1.1)], 1), s, C1, crease=40); m += lathe([(r * .54, y0 + 1), (r * .78, h * .87)], s, LENS, crease=60)
    m += lathe(fil([(r * .7, h * .86), (r, h * .87, .1), (r, h * .9, .15), (r * .7, h - .3, .8), (0, h)], 2 if L == 0 else 1), s, C1, crease=40)
    if L < 2:
        m += solidbox(r * .78, .15, r * .78, .05, (1, 1, 1), 0, C3, y=h - .16)
        for i in range(3 if L == 0 else 0): m += solidbox(r * .78, .05, .07, 0, (1, 1, 1), 0, METAL, y=h - .02).mv(0, 0, (i - 1) * r * .3)
        for i in range(8 if L == 0 else 0): a = i * tau / 8; m += rod((r * .56 * sin(a), y0 + 1, r * .56 * cos(a)), (r * .8 * sin(a), h * .87, r * .8 * cos(a)), .14, 4, C1)
        for i in range(4): m += plate([V((0, 0), (1.5, 6.5), (0, 7.5))], .2, 0, RUB).ry(i * 90)
    m.lens = (0, h * .75, 0); return m
@shape('solarpanel')
def solarpanel(w, h, d, L, pid=None):
    m = M(); b = 2.2; o = V((-w / 2, 0), (w / 2, 0), (w / 2, h), (-w / 2, h)); i = V((-w / 2 + b, b), (w / 2 - b, b), (w / 2 - b, h - b), (-w / 2 + b, h - b)); m += plate([o, i], d, .15 if L < 2 else 0, METAL, 1, crease=30); zf = d / 2 - .5; m.add(np.c_[i, np.full(4, zf)], [[0, 1, 2], [0, 2, 3]], None, C1); m.add(np.c_[i, np.full(4, zf - .5)], [[0, 2, 1], [0, 3, 2]], None, WHITE)
    if L < 2:
        nx, ny = q3(L, (4, 9), (2, 4), (0, 0)); W, H = w - 2 * b, h - 2 * b
        for a in range(1, nx): x = -W / 2 + W * a / nx; m += seam((x, b, zf), (x, h - b, zf), .35, (0, 0, 1), 1, WHITE)
        for a in range(1, ny): y = b + H * a / ny; m += seam((-W / 2, y, zf), (W / 2, y, zf), .35, (0, 0, 1), 1, WHITE)
        if L == 0:
            for a in range(nx):
                for k in (.33, .67): x = -W / 2 + W * (a + k) / nx; m += seam((x, b, zf - .005), (x, h - b, zf - .005), .12, (0, 0, 1), 1, METAL)
        m += solidbox(9, 6, 1.6, .3, (1, 1, 1), 1, RUB, y=h * .78).mv(0, 0, zf - 1.4)
        for q in (1, -1): m += tube([(q * 3, h * .78, zf - 1.6), (q * 4, h * .6, -d * .3), (q * 8, h * .5, -d * .35), (q * 5, h * .3, -d * .35)], .35, L, RUB, n=q3(L, 10, 5, 2), s=q3(L, 5, 3, 3)); m += rod((q * 5, h * .3, -d * .35), (q * 5, h * .24, -d * .35), .7, 7, RUB)
        m += tag(12, 5, False).ry(180).mv(0, h * .14, zf - .56)
    return m
@shape('compostbin', lim1=460)
def compostbin(w, h, d, L, pid=None):
    """tumbler on a stand"""
    m = M(); r = h * .36; cy = h - r; W = w * .8; kz = d / 2 / r * .97; a = np.arange(8) / 8 * tau + tau / 16; o = np.stack([np.cos(a) * kz, np.sin(a)], 1) * r / cos(tau / 16); m += plate([fil([(*p, 2) for p in o], q3(L, 2, 1, 0), True)], W, 1.4, C1, q3(L, 2, 1, 1), crease=40).ry(90).mv(0, cy, 0)
    if L < 2:
        m += solidbox(W * .62, r * .62, 1.8, 1, (1, 1, 1), 1, C3).mv(0, cy - r * .31, d / 2 * .97 - .6).set(part=1); m += solidbox(9, 2.4, 2, .6, (1, 1, 1), 1, RUB).mv(0, cy + r * .1, d / 2)
        for i in range(8):
            A = i * 45
            if L == 0 and i != 2:
                for x in (-.3, 0, .3): m += plate([ell(1.1, 1.1, 8)], .05, 0, RUB, back=False).rx(-90).mv(x * W, r + .05, 0).rx(A).lin(np.diag([1, 1, kz])).mv(0, cy, 0)
            m += solidbox(W * .96, 1.6, 2.4, .5, (1, 1, 1), 1, C1).mv(0, r / cos(tau / 16) - 1.2, 0).rx(A + 22.5).lin(np.diag([1, 1, kz])).mv(0, cy, 0)
    for q in (1, -1): x = q * (w / 2 - 1.6); m += rod((q * W / 2, cy, 0), (x + q * 1.4, cy, 0), 1.8, q3(L, 10, 6, 4), METAL); m += sweep([(x, 1.2, d * .46), (x, cy, 0), (x, 1.2, -d * .46)], 1.4, q3(L, 8, 5, 3), METAL); m += rod((x, 1.2, -d * .48), (x, 1.2, d * .48), 1.2, q3(L, 8, 5, 3), METAL)
    m += rod((-w / 2 + 1.6, h * .15, -d * .37), (w / 2 - 1.6, h * .15, -d * .37), 1.1, q3(L, 8, 5, 3), METAL); m += label('compostbin', k=.8).mv(0, cy - r * .12, d / 2 * .97 + 1.3); return m
@shape('barrel', lim0=2600, lim1=620)
def barrel(w, h, d, L, pid=None):
    r = w / 2; s = q3(L, 40, 22, 12); p = [(0, .6), (r * .78, 0, .6), (r * .84, 1.4, 1), (r * .95, h * .2, 6), (r * .93, h * .22, .5), (r, h * .24, .8), (r, h * .29, .8), (r * .945, h * .31, .5), (r * .99, h * .5, 20), (r * .945, h * .69, .5), (r, h * .71, .8), (r, h * .76, .8), (r * .93, h * .78, .5), (r * .88, h * .95, 3), (r * .93, h - 2, .8), (r * .93, h, .5), (r * .84, h, .4), (r * .82, h - 3), (r * .9, h * .7, 10), (r * .88, h * .2, 5), (r * .7, 2), (0, 1.8)]
    m = lathe(fil(p, 2 if L == 0 else 1), s, C1, crease=50) if L < 2 else lathe([(0, 0), (r * .84, 0), (r, h * .3), (r, h * .7), (r * .9, h), (r * .82, h), (r * .85, h * .5), (r * .7, 2), (0, 2)], s, C1)
    if L == 0: c = m.c[0]; q = np.arctan2(c['P'][:, 0], c['P'][:, 2]); k = 1 - .014 * (np.arange(len(q)) % 41 % 2); c['P'] = c['P'] * np.stack([k, 1 + 0 * k, k], 1)
    if L < 2:
        m += rod((0, h * .1, r * .84), (0, h * .1, r * .97), 1.7, 12, METAL); m += sweep(spline([(0, h * .1, r * .93), (0, h * .1, r * .985), (0, h * .07, r * .99)], 5), 1.1, 9, METAL).warp(lambda P: P * V(1, 1, 1)); m += solidbox(4.4, .8, 1, .25, (1, 1, 1), 1, C3).mv(0, h * .1 + 2., r * .93)
        m += plate([ell(r * .84, r * .84, q3(L, 28, 18, 10))], .5, 0, RUB).rx(-90).mv(0, h - 3, 0).set(part=1)
        if L == 0:
            m += plate([ell(r * .84, r * .84, 28)], .1, 0, LEAF, back=False, lay='mesh', part=1, tile=11.).rx(-90).mv(0, h - 2.4, 0)
    m += bent(22, 16, r * .985, 6, y=h * .5, off=.25); m.liq = (2, h * .93); return m
@shape('aquarium')
def aquarium(w, h, d, L, pid=None):
    m = M(); f = 3.0; g = .6
    if L == 2: return merge(solidbox(w, h * .86, d, 0, (1, 1, 1), 0, CLEAR, skip=('top',), y=h * .07), solidbox(w, h * .07, d, 0, (1, 1, 1), 0, C1), plate([V((-w / 2, -d / 2), (w / 2, -d / 2), (w / 2, d / 2), (-w / 2, d / 2)), V((-w / 2 + 1.5, -d / 2 + 1.5), (w / 2 - 1.5, -d / 2 + 1.5), (w / 2 - 1.5, d / 2 - 1.5), (-w / 2 + 1.5, d / 2 - 1.5))], h * .07, 0, C1).rx(-90).mv(0, h * .965, 0))
    o = rr2(w, d, .5, 1); i = rr2(w - 3.2, d - 3.2, .3, 1)
    for y in (0, h - f): m += plate([o, i], f, .25, C1, 1, crease=35).rx(-90).mv(0, y + f / 2, 0)
    m += solidbox(w - .8, .7, d - .8, 0, (1, 1, 1), 0, CLEAR, y=.6)
    P = [rr2(w - 2.2, d - 2.2, .4, 1)] ; ys = np.linspace(1.4, h * .9, q3(L, 9, 4, 2)); o_ = np.vstack([P[0], P[0][:1]])[::-1]; G = np.array([np.stack([o_[:, 0], np.full(len(o_), y), o_[:, 1]], 1) for y in ys]); G = np.concatenate([G, np.repeat(V(0, ys[-1], 0)[None, None], len(o_), 1)]); m += grid(M(), G, None, LIQ, part=8, crease=30)
    for s in (1, -1): m += solidbox(w - .8, h - 1.4, g, 0, (1, 1, 1), 0, CLEAR, y=.8, skip=('left', 'right')).mv(0, 0, s * (d / 2 - .4 - g / 2)); m += solidbox(g, h - 1.4, d - .8 - 2 * g, 0, (1, 1, 1), 0, CLEAR, y=.8, skip=('front', 'back')).mv(s * (w / 2 - .4 - g / 2), 0, 0)
    for x in (1, -1):
        for z in (1, -1): m += solidbox(.7, h - 2 * f, .7, 0, (1, 1, 1), 0, RUB, y=f).mv(x * (w / 2 - 1.2), 0, z * (d / 2 - 1.2))
    m += solidbox(2.4, 1, d - 3, .2, (1, 1, 1), 0, C1, y=h - 1.6); m += label('aquarium', k=.8).mv(0, h * .5, d / 2 - .36); m.liq = (1.4, h * .9); return m
# ---------- made things ----------
@shape('airbedup')
def airbedup(w, h, d, L, pid=None):
    nx, nz = q3(L, (24, 16), (6, 6), (1, 1)); k = q3(L, 4, 2, 0)
    def f(G): x, y, z = G[..., 0] / w * 2, G[..., 1] / h, G[..., 2] / d * 2; top = (y > .9) * (np.abs(x) < .92) * (np.abs(z) < .94); chan = np.abs(np.sin((x + 1) / 2 * 6 * pi)) ** .55; G = G.copy(); G[..., 1] += top * (chan - 1) * 3.2 + (y > .9) * (z < -.72) * (z > -.97) * 4 * (np.abs(x) < .95); G[..., 0] *= 1 - .035 * np.exp(-((y - .5) / .07) ** 2); G[..., 2] *= 1 - .025 * np.exp(-((y - .5) / .07) ** 2); return G
    m = solidbox(w, h * .92, d, 7, (nx, q3(L, 4, 2, 1), nz), k, C1, f if L < 2 else None, crease=80)
    for c in m.c: c['mat'] = np.where(c['P'][c['T']].mean(1)[:, 1] < h * .455, C3, C1)
    if L < 2: m += lathe(fil([(0, 0), (3.4, 0, .3), (3.2, 1, .3), (0, 1.1)], 1), 18, C3).rx(90).mv(w * .3, h * .24, d / 2 - .4)
    return m
@shape('tentup', hero=1, lim2=160)
def tentup(w, h, d, L, pid=None):
    """dome tent, door open to the front"""
    n = q3(L, 16, 8, 4); m = M(); X = np.linspace(-1, 1, n + 1); U, V_ = np.meshgrid(X, X[::-1]); mx = np.maximum(np.abs(U), np.abs(V_)); H = np.clip(1 - mx ** 2.3, 0, 1) ** .62; sag = 1 - .1 * np.clip(np.abs(np.abs(U) - np.abs(V_)), 0, 1) * (1 - mx ** 4); b = 1 - .05 * np.sqrt(H); G = np.stack([np.sign(U) * np.abs(U) ** .82 * b * w / 2, H * h * .97 * sag, np.sign(V_) * np.abs(V_) ** .82 * b * d / 2], 2)
    P = G.reshape(-1, 3); T = gridT(n + 1, n + 1); ce = np.stack([(U[1:, 1:] + U[:-1, :-1]) / 2, (V_[1:, 1:] + V_[:-1, :-1]) / 2], 2).reshape(-1, 2); u2 = np.repeat(ce, 2, 0); door = (np.abs(u2[:, 0]) < .3) & (u2[:, 1] > .42); mt = np.where(np.abs(u2).max(1) < .42, CLOTH3, CLOTH); keep = ~door if L < 2 else np.ones(len(T), bool); uv = P[:, [0, 2]] + P[:, 1:2] * V(.3, .7); m.add(P, T[keep], uv, mt[keep], lay='cloth', crease=70); m.add(P * V(.99, .985, .99), T[keep][:, ::-1], uv, mt[keep], lay='cloth', crease=70, ao=.75)
    if L == 2: return m.add(P + V(0, .4, 0), T[door], None, RUB, ao=.4)
    s = q3(L, 7, 4, 3); t = np.linspace(-1, 1, q3(L, 25, 13, 7))
    for q in (1, -1): hh = np.clip(1 - np.abs(t) ** 2.3, 0, 1) ** .62; e = np.sign(t) * np.abs(t) ** .82; b = 1 - .05 * np.sqrt(hh); m += sweep(np.stack([e * w / 2 * b, hh * h * .97 + 1.4, q * e * d / 2 * b], 1), 1., s, METAL)
    m += solidbox(w * .97, 1, d * .97, 0, (1, 1, 1), 0, C1, lay='cloth'); m += rod((-w * .19, h * .74, d * .31), (w * .19, h * .74, d * .31), 3.4, q3(L, 9, 5, 3), CLOTH, lay='cloth')
    for q in (-1, 1): m += rod((q * w * .47, 0, d * .47), (q * w * .49, 9, d * .49), .5, 5, METAL)
    return m
@shape('tarpup')
def tarpup(w, h, d, L, pid=None):
    n = q3(L, (22, 26), (7, 9), (2, 2)); X, Z = np.meshgrid(np.linspace(-1, 1, n[0] + 1), np.linspace(1, -1, n[1] + 1)); Y = .3 + (h * .42) * np.clip(fbm(np.stack([X * 3.2, 0 * X, Z * 4], 2), 3, 8) + .35, 0, 1.4) * (1 - .3 * np.maximum(np.abs(X), np.abs(Z)) ** 6); G = np.stack([X * w / 2, Y, Z * d / 2], 2); m = leafquad(G, np.stack([G[..., 0], G[..., 2]], 2), 'cloth', C1)
    if L == 0:
        for i in range(-2, 3):
            for q in (1, -1):
                for x, z in ((i * w * .235, q * (d / 2 - 4)), (q * (w / 2 - 4), i * d * .2)): m += lathe([(.8, 0), (1.9, .1), (1.9, .25), (.8, .4)], 10, METAL).mv(x, 1.4, z)
    return m
def cardbox_(w, h, d, L):
    if L == 2: return solidbox(w, h, d, 0, (1, 1, 1), 0, CARD)
    m = solidbox(w, h, d, .5, (1, 1, 1), 1, CARD, skip=('top',)); m += solidbox(w, h, d, .5, (1, 1, 1), 1, CARD, skip=('front', 'back', 'left', 'right', 'bottom')).set(part=1); m += seam((-w / 2 + .3, h, 0), (w / 2 - .3, h, 0), .25, ao=.35, mat=CARD, part=1)
    G = np.array([np.stack([np.linspace(-w / 2, w / 2, 9), np.full(9, h + .04), np.full(9, z)], 1) for z in (2.6, -2.6)]); m += grid(M(), G, None, C3, part=1)
    for s in (1, -1): m += solidbox(5.2, 7, .1, 0, (1, 1, 1), 0, C3, y=h - 7).ry(90).mv(s * w / 2, 0, 0); m += plate([rr2(8.4, 2.6, 1.2, 3)], .04, 0, RUB, back=False, ao=.6).ry(s * 90).mv(s * (w / 2 + .01), h * .6, 0)
    R, u = rr(w - .8, d - .8, .3, 1, False); m += loft([(h - .05, R), (.6, R)], None, CARD, part=2, crease=30, ao=.85); m += solidbox(w - .8, .5, d - .8, 0, (1, 1, 1), 0, CARD, part=2, y=.1); f = min(d * .48, h * .7)
    for sx, sz, wd in ((0, 1, w), (0, -1, w), (1, 0, d), (-1, 0, d)): P0 = V(sx * w / 2, h, sz * d / 2); t = V(sz, 0, -sx) * wd / 2 * .97; o = V(sx, 0, sz); G = np.array([[P0 - t + o * x - V(0, y, 0), P0 + t + o * x - V(0, y, 0)] for x, y in ((f * .36, f * .92), (f * .08, f * .1), (0, 0))]); m += leafquad(G, np.stack([np.array([[-wd / 2, wd / 2]] * 3), np.array([[0, 0], [f, f], [f * 1.1] * 2])], 2), 'card', CARD, crease=50, part=2)
    return m
@shape('cardbox2')
def cardbox2(w, h, d, L, pid=None): return cardbox_(w, h, d, L)
@shape('cardsheet')
def cardsheet(w, h, d, L, pid=None):
    if L == 2: return solidbox(w, h, d, 0, (1, 1, 1), 0, CARD)
    m = solidbox(w, .45, d, 0, q3(L, (12, 1, 9), (3, 1, 3), (1, 1, 1)), 0, CARD, f=lambda G: G + np.stack([0 * G[..., 0], .28 * (vnoise(np.stack([G[..., 0], 0 * G[..., 0], G[..., 2]], -1) / 14, 3) + 1), 0 * G[..., 0]], -1))
    for x in (-.25, .25): zz = np.linspace(-d / 2, d / 2, q3(L, 10, 4, 1)); G = np.array([np.stack([np.full(len(zz), x * w + e), .47 + .28 * (vnoise(np.stack([np.full(len(zz), x * w), 0 * zz, zz], 1) / 14, 3) + 1), zz], 1) for e in (.2, -.2)]); m += grid(M(), G, np.stack([G[..., 0], G[..., 2]], 2), CARD, lay='card', ao=.55, nob=True)
    return m
@shape('pallet', lim0=2200)
def pallet(w, h, d, L, pid=None):
    m = M(); q = q3(L, 1, 0, 0); g = rng(2); t = 1.8; n = 7 if L < 2 else 3
    for x in (-1, 0, 1): m += solidbox(3.8, h - 2 * t, d, .2 if L < 2 else 0, (1, 1, 1), q, WOOD, y=t).mv(x * (w / 2 - 2), 0, 0)
    for i in range(n): b = 9.5 + 1.4 * g.random() if L < 2 else 28; m += solidbox(w, t, b, .2 if L < 2 else 0, (1, 1, 1), q, WOOD, y=h - t).ry(g.normal() * .5).mv(0, 0, -d / 2 + b / 2 + (d - b) * i / (n - 1))
    for i in range(3 if L < 2 else 0): m += solidbox(w, t, 10, .2, (1, 1, 1), q, WOOD).mv(0, 0, (i - 1) * (d / 2 - 5))
    if L == 0:
        for i in range(n):
            for x in (-1, 0, 1):
                for e in (-1, 1): m += lathe([(.4, 0), (0, 0)], 6, METAL).mv(x * (w / 2 - 2) + e * .6, h + .01, -d / 2 + 5 + (d - 10) * i / (n - 1) + e * 1.8)
    return m
def heapm(w, h, d, L, mat, lay, seed, rough=.12):
    n = q3(L, 20, 8, 4); t = np.linspace(-1, 1, n + 1); X, Z = np.meshgrid(t, -t); r = np.maximum(np.abs(X), np.abs(Z)); k = np.hypot(X, Z) + 1e-9; dx, dz = X / k, Z / k; X, Z = dx * r, dz * r; Q = np.stack([X * w / 2, 0 * X, Z * d / 2], 2); edge = 1 + .14 * vnoise(np.stack([dx * 2, 0 * X, dz * 2], 2), seed); Y = h * .86 * np.clip(1 - r ** 1.6, 0, 1) * (1 + .5 * fbm(Q / (w / 5), 2, seed)) + rough * h * vnoise(Q / (w / 16), seed + 1) * (1 - r ** 4); Y = np.where(r > .999, 0, np.maximum(Y, .02)); return grid(M(), np.stack([Q[..., 0] * edge, Y, Q[..., 2] * edge], 2), np.stack([Q[..., 0], Q[..., 2]], 2), mat, lay=lay, crease=75)
def pebble(s, i, a, b, mat, lay, k=.3, **kw): return ball((s, s * .72, s * 1.15), a, b, mat, lambda A, F, G: G * (1 + k * vnoise(G / s + i * 3, 4))[..., None], lay=lay, **kw)
@shape('heap', per=['soilheap', 'ash', 'coalbit', 'slop', 'bagone'])
def heap(w, h, d, L, pid=None):
    g = rng(5)
    if pid == 'coalbit':
        m = heapm(w, h * .4, d, L, C1, 'grain', 3); n = q3(L, 16, 6, 3)
        for i in range(n): a = i * 2.4; q = sqrt(i / 16) * w * .36; s = 1.3 + g.random() * .9; m += pebble(s, i, q3(L, 7, 5, 4), q3(L, 5, 3, 2), C1, 'grain', .4, crease=25).ry(g.random() * 360).rx(g.random() * 90).mv(q * cos(a), s * .7 + (1 - q / w * 2.4) * h * .5, q * sin(a))
        return m
    if pid == 'bagone':
        n = q3(L, 20, 8, 3); X, Z = np.meshgrid(np.linspace(-1, 1, n + 1), np.linspace(1, -1, n + 1)); r = np.maximum(np.abs(X), np.abs(Z)); Q = np.stack([X * 3, 0 * X, Z * 3], 2); cr = np.abs(vnoise(Q * 1.3, 3)) * .6 + np.abs(vnoise(Q * 2.7, 4)) * .35; Y = h * (1 - r ** 4) * (.35 + .8 * cr); return leafquad(np.stack([X * w / 2 * (1 + .1 * vnoise(Q, 5)), Y, Z * d / 2 * (1 + .1 * vnoise(Q, 6))], 2), None, None, C1, both=False, crease=45)
    if pid in ('slop', 'ash'): return heapm(w, h, d, L, C1, 'grain', 7 if pid == 'slop' else 9, rough=.3 if pid == 'slop' else .06)
    m = heapm(w, h, d, L, SOIL, 'soil', 4, rough=.16)
    for i in range(q3(L, 14, 0, 0)): a = g.random() * tau; q = sqrt(g.random()) * w * .4; s = .4 + g.random() * .5; m += pebble(s, i, 6, 4, SOIL, 'soil').mv(q * cos(a), h * .86 * (1 - (q / w * 2) ** 1.6) + s * .3, q * sin(a))
    return m
@shape('seedling')
def seedling(w, h, d, L, pid=None):
    from meshes_crops import crop
    m = M(); r = w * .3; m += lathe(fil([(0, 0), (r * .72, 0, .1), (r, h * .42, .05), (r * .92, h * .43), (r * .85, h * .36)], 1), q3(L, 16, 8, 5), CARD, crease=45); m += lumps(r * .88, r * .88, h * .37, .12, .7, SOIL, L, 2, part=0); c = crop('tomato', 0, L); lo, hi = c.box(False); m += c.sc(h * .62 / (hi[1] - lo[1])).mv(0, h * .37, 0); return m
@shape('rollone')
def rollone(w, h, d, L, pid=None):
    r = w / 2 - .3; ri = 2.1; s = q3(L, 40, 22, 12)
    if L == 2: return lathe([(ri, 0), (r, 0), (r, h), (ri, h), (ri, 0)], s, C1, lay='paper')
    m = lathe(fil([(ri + .15, .02), (r - .15, 0, .1), (r, .15, .1), (r, h - .15, .1), (r - .15, h, .1), (ri + .15, h - .02)], 1), s, C1, lay='paper', crease=50); m += lathe([(ri + .15, h - .02), (ri, h), (ri, 0), (ri + .15, .02)], s, CARD, crease=40)
    if L == 0:
        for k in range(5): R = lerp(ri + .6, r - .4, k / 4); m += lathe([(R + .05, h + .003), (R, h + .003)], 24, C1, ao=.6)
    a = np.linspace(.2, 1.2, q3(L, 8, 3, 2)); G = np.array([np.stack([(r + .04 + .5 * (a - .2) ** 2) * np.sin(a), np.full(len(a), y), (r + .04 + .5 * (a - .2) ** 2) * np.cos(a)], 1) for y in (.1, h - .1)]); m += leafquad(G, np.stack([np.repeat((a * r)[None], 2, 0), np.array([[0.] * len(a), [h] * len(a)])], 2), 'paper', C1); return m
@shape('tealight')
def tealight(w, h, d, L, pid=None):
    r = w / 2; s = q3(L, 28, 18, 10); m = lathe(fil([(0, 0), (r * .92, 0, .05), (r * .95, .1), (r * .97, h * .82, .03), (r, h * .84, .03), (r * .97, h * .88), (r * .93, h * .8), (r * .92, h * .68)], 1), s, METAL, crease=35); m += lathe([(r * .93, h * .68), (r * .5, h * .66), (.3, h * .64), (0, h * .62)], s, C1, crease=80); m += sweep([(0, h * .6, 0), (0, h * .85, 0), (.06, h, .04)], .06, q3(L, 5, 3, 3), CARD); m.flame = (.06, h, .04); return m
