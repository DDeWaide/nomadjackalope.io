"""Electronics, tools, clothes, soft goods."""
from meshes_parts import *
from meshes_home import solidbox, label, BX, hangtag, foldstack, tagsize
from meshes_packs import CATP, rr2
def bolt(r, h, L, mat=METAL): return lathe(fil([(0, 0), (r, 0), (r, h, h * .5), (0, h)], 1), q3(L, 12, 6, 4), mat, crease=30)
# ---------- electronics ----------
@shape('radio')
def radio(w, h, d, L, pid=None):
    k = q3(L, 3, 1, 0); m = solidbox(w, h * .86, d * .9, 1.1, (1, 1, 1), k, C1); zf = d * .45
    if L == 2: return merge(m, solidbox(w * .5, h * .14, d * .3, 0, (1, 1, 1), 0, C3, y=h * .86))
    m += solidbox(w * .93, h * .7, .3, .6, (1, 1, 1), 1, C3, y=h * .08).mv(0, 0, zf); n = q3(L, 9, 4, 0)
    for i in range(n): m += solidbox(w * .4, .28 if L == 0 else .6, .3, .1, (1, 1, 1), 0, RUB, y=h * .16 + i * h * .5 / n).mv(-w * .2, 0, zf + .2)
    m += solidbox(w * .34, h * .2, .25, .1, (1, 1, 1), 1, LENS, y=h * .5).mv(w * .23, 0, zf + .15); m += lathe(fil([(0, 0), (1.35, 0, .1), (1.2, .9, .2), (0, 1)], 1), q3(L, 20, 8, 5), C1, crease=35).rx(90).mv(w * .3, h * .27, zf + .1); m += lathe(fil([(0, 0), (.8, 0, .1), (.7, .7, .15), (0, .8)], 1), q3(L, 14, 6, 4), C1, crease=35).rx(90).mv(w * .1, h * .25, zf + .1)
    m += lathe(fil([(0, 0), (1.5, 0), (1.5, .5, .1), (1.2, .6), (1.1, .3), (0, .3)], 1), q3(L, 20, 8, 5), CHROME, mats=lambda a, y, i: LENS if a < 1.15 else CHROME).rz(-90).mv(w / 2 - .45, h * .45, 0)
    m += solidbox(w * .5, .35, d * .55, .1, (1, 1, 1), 0, RUB, y=h * .845).mv(-w * .15, 0, 0)
    m += sweep(spline([(-w * .42, h * .8, 0), (-w * .42, h - .5, 0), (w * .42, h - .5, 0), (w * .42, h * .8, 0)], q3(L, 12, 5, 2)), (.35, .8), q3(L, 6, 4, 3), C3, up=(0, 0, 1))
    m += rod((-w * .45, h * .84, -d * .3), (w * .3, h * .84, -d * .3), .28, 6, CHROME); m += solidbox(5.4, 1.1, .6, .25, (1, 1, 1), 1, C3).mv(0, h * .5, -d * .47).set(part=3); m += lathe(fil([(0, 0), (.6, 0), (.55, 1, .2), (0, 1.1)], 1), 10, C3, part=3).rx(-90).mv(2.2, h * .56, -d * .48)
    m += tag(4.2, 1.3, False).mv(-w * .2, h * .78, zf + .18); m.lens = (w / 2, h * .45, 0); return m
@shape('powerbank')
def powerbank(w, h, d, L, pid=None):
    m = solidbox(w, h, d, .7, (1, 1, 1), q3(L, 4, 1, 0), C1)
    if L == 2: return m
    for x, a in ((-1.7, .9), (0, .9), (1.7, .7)): m += solidbox(a, .1, .45, .05, (1, 1, 1), 0, RUB, y=h - .06).mv(x)
    for i in range(4): m += lathe([(0, 0), (.1, 0), (.09, .03), (0, .04)], 8, LENS).rx(90).mv(-.9 + i * .6, h * .9, d / 2)
    m += solidbox(.25, 1.2, .5, .1, (1, 1, 1), 1, METAL, y=h * .8).mv(w / 2); m += label('powerbank').mv(0, h * .45, d / 2 + .02); m.lens = (0, h * .9, d / 2); return m
def plug(L):
    m = lathe(fil([(0, 0), (1.3, 0, .2), (1.4, 2.2, .3), (.8, 3.6, .5), (.5, 5), (0, 5)], 2), q3(L, 14, 6, 4), C2, crease=50)
    for x in (-.65, .65): m += rbox(.15, 1.8, .65, .02, 0, METAL, y=-1.8).mv(x)
    m += rod((0, -2, .9), (0, 0, .9), .22, 6, METAL); return m
@shape('cordcoil', lim0=3000, lim1=360)
def cordcoil(w, h, d, L, pid=None):
    if L == 2: return lathe([(w * .28, 0), (w / 2, 0), (w / 2, h), (w * .28, h), (w * .28, 0)], 10, C1)
    m = coilshell(w - .6, h - .6, .56, .48, L, C1, seed=4).mv(0, .3, 0)
    m += plug(L).rz(90).ry(30).mv(-w * .1, h * .75, d * .02); P = lathe(fil([(0, 0), (1.5, 0, .2), (1.5, 3.4, .3), (.8, 4.6, .4), (0, 5)], 2), q3(L, 14, 6, 4), C2, crease=50); m += P.rz(-90).ry(50).mv(w * .02, h * .75, -d * .1)
    for a in (90, 210, 330):
        t = np.arange(q3(L, 14, 7, 5)) / q3(L, 14, 7, 5) * tau; m += sweep(np.stack([0 * t, h / 2 + (h / 2 + .1) * np.clip(np.sin(t) * 1.3, -1, 1), w * .39 + w * .124 * np.clip(np.cos(t) * 1.3, -1, 1)], 1), (.12, 1.0), 4, C2, closed=True, up=(1, 0, 0)).ry(a)
    m += bent(18, min(7, h * .9), w / 2, 8, y=h / 2, off=.05); return m
@shape('speaker')
def speaker(w, h, d, L, pid=None):
    r = d / 2; s = q3(L, 28, 18, 10); yc = r + h - d; m = lathe(fil([(0, -w / 2), (r * .8, -w / 2, .3), (r * .98, -w / 2 + .9, .5), (r, -w / 2 + 1.6), (r, w / 2 - 1.6), (r * .98, w / 2 - .9, .5), (r * .8, w / 2, .3), (0, w / 2)], 2 if L == 0 else 1), s, CLOTH, mats=lambda a, y, i: RUB if abs(y) > w / 2 - 1.6 else CLOTH, crease=45, tile=5.).rz(90).mv(0, yc, 0)
    if L == 2: return m
    for x in (1, -1): m += lathe([(0, 0), (r * .66, 0), (r * .62, .1), (0, .14)], 18, C3).rz(-90 * x).mv(x * w / 2, yc, 0)
    m += solidbox(w * .6, h - d + .8, d * .5, .3, (1, 1, 1), 1, RUB)
    for i in range(4): m += solidbox(1.2, .3, .7, .12, (1, 1, 1), 1, RUB).mv(-3 + i * 2, h - .2, 0)
    m += label('speaker', k=.55).mv(0, yc, d / 2 + .06); m += sweep(spline([(w * .47, h * .8, 0), (w * .5, h * .95, .6), (w * .49, h * .6, 1.6), (w * .47, h * .5, 0)], 6), .16, 5, C3); return m
@shape('alarm')
def alarm(w, h, d, L, pid=None):
    """stands with its face up"""
    r = w / 2; s = q3(L, 40, 22, 12); m = lathe(fil([(0, 0), (r, 0), (r, h * .25, .15), (r * .97, h * .3), (r * .94, h * .55, .4), (r * .8, h * .86, .8), (r * .5, h, 1), (0, h)], 2 if L == 0 else 1), s, C1, crease=45)
    if L < 2:
        n = q3(L, 24, 8, 0)
        for i in range(n): m += solidbox(.35, .5, 1.1, 0, (1, 1, 1), 0, RUB, ao=.6).mv(0, h * .42, r * .955 - .5).ry(i * 360 / n)
        m += lathe(fil([(0, h - .1), (1.5, h - .1), (1.45, h + .12, .1), (0, h + .15)], 1), q3(L, 20, 8, 4), C3).mv(r * .3, -.05, r * .2); m += lathe([(0, h * .9), (.2, h * .92), (.15, h * .99), (0, h)], 8, LENS).mv(-r * .55, 0, r * .3)
        for i in range(3): m += solidbox(3 - i * .3, .12, .25, 0, (1, 1, 1), 0, RUB, ao=.5).mv(-r * .3, h * .955, -r * .25 + i * .55)
    m.lens = (-r * .55, h, r * .3); return m
@shape('headphones', lim2=160)
def headphones(w, h, d, L, pid=None):
    m = M(); s = q3(L, 22, 10, 6); hb = h * .44; r = d / 2; x = w / 2 - 2.2
    B = spline([(-x, hb * .95, 0), (-w * .5 + 1.2, h * .68, 0), (-w * .33, h * .93, 0), (0, h - .6, 0), (w * .33, h * .93, 0), (w * .5 - 1.2, h * .68, 0), (x, hb * .95, 0)], q3(L, 24, 10, 4)); m += sweep(B, (.45, 1.5), q3(L, 8, 5, 4), C1, crease=60); n = len(B); m += sweep(B[int(n * .3):int(n * .72) + 1] - V(0, .35, 0), (.75, 1.45), q3(L, 8, 5, 4), CLOTH, 'round' if L == 0 else 'flat', crease=60, lay='cloth')
    for q in (1, -1):
        c = lathe(fil([(0, 0), (r * .62, 0, .4), (r * .82, .7, .5), (r * .9, 2.3, .3), (0, 2.3)], 2 if L == 0 else 1), s, C1, crease=50); c += lathe(fil([(r * .9, 2.2), (r * 1., 2.6, .6), (r * .98, 4., .7), (r * .55, 4.2, .3), (r * .5, 3.1), (0, 3.)], 2 if L == 0 else 1), s, RUB, crease=60); c += lathe([(0, -.12), (r * .42, -.1), (r * .46, .02)], s, C3); m += c.rz(90 * q).lin(np.diag([1, 1.12, 1])).mv(q * (w / 2 - .12), r * 1.12, 0)
        if L < 2: m += sweep([(q * (w / 2 - 1.2), hb * 1.05, 0), (q * (w / 2 - 1.1), hb * .8, 0)], (.35, 1.0), 6, C3)
    return m
# ---------- hand tools ----------
def grip(pts, a, b, L, mat=RUB, s=None, **kw): n = q3(L, 12, 4, 1); P = spline(pts, n); k = np.linspace(0, 1, n + 1); return sweep(P, (np.interp(k, np.linspace(0, 1, len(a)), a), np.interp(k, np.linspace(0, 1, len(b)), b)), s or q3(L, 12, 6, 4), mat, 'round' if L == 0 else 'flat', crease=60, **kw)
@shape('hammer')
def hammer(w, h, d, L, pid=None):
    """lying, head at the front, face to the right"""
    m = M(); y = h / 2; zh = d / 2 - 1.6; s = q3(L, 18, 8, 5)
    m += grip([(0, y, zh + 1), (0, y, zh - 9), (0, y, zh - 16)], [.75, .62, .8], [1.1, .85, 1.1], L, C1); m += grip([(0, y, zh - 14.5), (0, y, zh - 19), (0, y, zh - 25), (0, y, -d / 2 + 1.2)], [.95, 1.15, 1.0, 1.25], [1.25, 1.55, 1.3, 1.75], L, RUB)
    m += solidbox(3., 2.6, 3., .5, (1, 1, 1), q3(L, 2, 1, 0), METAL).mv(-.1, y - 1.3, zh)
    m += lathe(fil([(1.05, 0), (.95, 1.3, .4), (1.5, 2., .3), (1.6, 3.2, .3), (0, 3.3)], 2 if L == 0 else 1), s, METAL, crease=45).rz(-90).mv(1.2, y, zh + .1)
    for q in (1, -1):
        P = spline([(-1.3, y + q * .55, zh + .1), (-3., y + q * .75, zh + .35), (-5., y + q * .95, zh - .4), (-w / 2 - .2, y + q * 1.1, zh - 2.2)], q3(L, 8, 3, 1)); k = np.linspace(0, 1, len(P)); m += sweep(P, (.55 * (1 - .6 * k), .95 * (1 - .75 * k ** 1.5)), q3(L, 8, 5, 4), METAL, up=(0, 1, 0), crease=50)
    if L < 2: m += tag(6, 1.5, False).rx(-90).ry(90).mv(0, y + 1.2, zh - 19)
    return m
@shape('saw')
def saw(w, h, d, L, pid=None):
    """lying flat, handle at the back, teeth to the right"""
    m = M(); zt = d / 2; zb = -d / 2; hx = w / 2; n = q3(L, 60, 14, 1); z = np.linspace(zb + 9, zt, n + 1); tooth = np.where(np.arange(n + 1) % 2, .32, 0) if L == 0 else np.zeros(n + 1); e = np.stack([hx - 1.2 - tooth, z], 1); top = V((hx - 6., zt), (hx - 6.8, zt - .6), (-hx + 2., zb + 9)); o = np.vstack([e, top]); m += plate([o], .12, 0, METAL, crease=20).rx(90).mv(0, h / 2, 0)
    H = fil([(-hx + .4, zb + 8, 1), (-hx + 1.2, zb + 11.5, 1.4), (hx - 3, zb + 12.5, 1.6), (hx - .8, zb + 10.5, 1.2), (hx - 1.4, zb + 6.5, 1), (hx - 3.2, zb + 1.6, 1.4), (hx - 6, zb, 1.2), (-hx + .6, zb + 1.8, 1.4), (-hx + 0, zb + 4.4, 1.)], q3(L, 3, 1, 0), True); I = fil([(-hx + 3.4, zb + 7.2, .9), (-hx + 5.6, zb + 9.2, 1.), (hx - 4, zb + 9.2, 1.), (hx - 3.9, zb + 6.8, .9), (hx - 5.8, zb + 3.2, .9), (-hx + 3.6, zb + 4., 1.)], q3(L, 3, 1, 0), True)
    m += plate([H, I] if L < 2 else [H], h, .55, C1, q3(L, 2, 1, 1), crease=50).rx(90).mv(0, h / 2, 0)
    if L < 2:
        for x, zz in ((-hx + 3, zb + 10.4), (0, zb + 11), (hx - 2.6, zb + 10.8)): m += bolt(.6, .25, L, CHROME).mv(x, h - .05, zz)
        m += tag(5.5, 2.2, False).rx(-90).ry(90).mv(hx - 4.6, h / 2 + .09, zb + 21)
    return m
@shape('drill', hero=1)
def drill(w, h, d, L, pid=None):
    """stands on its battery, chuck to the front"""
    m = M(); s = q3(L, 24, 10, 6); yb = h - 3.6; r = 3.3
    m += lathe(fil([(0, -d / 2), (r * .82, -d / 2, .5), (r, -d / 2 + 1.4, .6), (r, d * .02, .3), (r * .92, d * .06), (r * .9, d * .12, .3), (r * .7, d * .16, .3), (r * .7, d * .18), (0, d * .18)], 2 if L == 0 else 1), s, C1, mats=lambda a, z, i: RUB if z > d * .055 or z < -d / 2 + 1 else C1, crease=45).rx(90).lin(np.diag([.98, 1.08, 1])).mv(0, yb, 0)
    m += lathe(fil([(2.1, d * .17), (2.25, d * .2, .2), (2.25, d * .36, .2), (1.7, d * .42, .2), (.75, d * .46), (.7, d / 2 - .2, .1), (0, d / 2)], 2 if L == 0 else 1), s, RUB, mats=lambda a, z, i: METAL if z > d * .42 else RUB, crease=35, part=3).rx(90).mv(0, yb, 0)
    if L == 0:
        for i in range(12): m += solidbox(.35, .22, d * .13, .05, (1, 1, 1), 0, RUB).mv(0, 2.2, d * .28).rz(i * 30).mv(0, yb, 0)
        for q in (1, -1):
            for i in range(5): m += solidbox(.12, .32, 2.6, 0, (1, 1, 1), 0, RUB, ao=.5).mv(q * r * .97, yb + 1.4 - i * .7, -d * .3)
    G = [(0, yb - 1.5, -d * .16), (0, h * .52, -d * .2), (0, h * .3, -d * .22), (0, h * .24, -d * .22)]; m += grip(G, [2.3, 2.1, 2.0, 2.2], [1.55, 1.5, 1.45, 1.6], L, C1, up=(0, 0, 1)); m += sweep(spline([(0, h * .66, -d * .3), (0, h * .5, -d * .33), (0, h * .32, -d * .335)], q3(L, 6, 2, 1)), (.7, 1.25), q3(L, 8, 5, 3), RUB, up=(0, 0, 1))
    m += solidbox(1.5, 3., 1.5, .5, (1, 1, 1), q3(L, 2, 1, 0), RUB).rx(-8).mv(0, h * .555, -d * .06).set(part=3)
    m += solidbox(w * .88, h * .07, d * .56, .8, (1, 1, 1), q3(L, 2, 1, 0), C1, y=h * .19).mv(0, 0, -d * .13); m += solidbox(w, h * .19, d * .6, 1., (1, 1, 1), q3(L, 3, 1, 0), RUB).mv(0, 0, -d * .13)
    if L < 2:
        m += solidbox(w * 1.01, .5, d * .4, .15, (1, 1, 1), 0, C3, y=h * .15).mv(0, 0, -d * .13); m += lathe([(0, 0), (.45, 0), (.4, .15), (0, .2)], 10, LENS).rx(80).mv(0, h * .215, d * .152)
        for q in (1, -1): m += tag(5.6, 1.9, False).ry(q * 90).mv(q * (r * .98 + .03), yb + .1, -d * .12)
    m.lens = (0, h * .21, d * .16); return m
@shape('screwdriver')
def screwdriver(w, h, d, L, pid=None):
    r = w / 2; n = q3(L, 24, 10, 6); u = np.arange(n + 1) / n; a = (u - .25) * tau; rows = [(-d / 2, .3), (-d / 2 + .15, .75), (-d / 2 + 1, .95), (-d / 2 + 3, 1), (-d / 2 + 6.5, .92), (-d / 2 + 8, .7), (-d / 2 + 9, .62), (-d / 2 + 10, .8), (-d / 2 + 10.3, .5)] if L < 2 else [(-d / 2, .8), (-d / 2 + 7, 1), (-d / 2 + 10.3, .5)]
    fl = lambda k: r * k * (1 - .07 * (np.cos(6 * a) > .3) * (.7 < k)); G = np.array([np.stack([np.sin(a) * fl(k), np.full(n + 1, z), np.cos(a) * fl(k)], 1) for z, k in rows]); mt = np.array([C1 if i < 3 or i > 5 else RUB for i in range(len(rows) - 1)]) if L < 2 else C1; m = grid(M(), G, None, mt, crease=35); m += capf(G[0], False, C1); m += capf(G[-1], True, C1)
    m += lathe(fil([(.32, -d / 2 + 10), (.32, d / 2 - 1), (.3, d / 2 - .7), (.12, d / 2), (0, d / 2)], 1), q3(L, 8, 5, 3), METAL, crease=40)
    if L == 0:
        for k in range(4): m += rbox(.55, .8, .1, 0.01, 0, RUB, y=d / 2 - .85).ry(k * 90)
    return m.rx(90).mv(0, r, 0)
@shape('wrench', lim1=440)
def wrench(w, h, d, L, pid=None):
    zt = d / 2; k = q3(L, 3, 1, 0); hw = w / 2; o = fil([(-1.1, -d / 2, 1.1), (1.1, -d / 2, 1.1), (.9, -d / 2 + 9), (.85, zt - 9, 2), (2.1, zt - 6.6, 1.6), (hw - .4, zt - 4.2, .9), (hw - .9, zt - 3.1, .3), (1.2, zt - 4.6, .3), (-.2, zt - 3.4, .3), (-.35, zt - .3, .5), (-1.9, zt, .8), (-hw + .5, zt - 2.6, 1), (-hw + .2, zt - 5, 1.6), (-1.5, zt - 8, 2.5), (-.85, zt - 10, 2)], k, True); hole = ell(.5, .5, q3(L, 12, 6, 4), 0, -d / 2 + 1.4); m = plate([o, hole] if L < 2 else [o], h * .72, .22, METAL, 1, crease=35).rx(90).mv(0, h / 2, 0)
    j = fil([(1.0, zt - 3.9, .2), (3.0, zt - 2.9, .3), (hw - .1, zt - 1.2, .5), (hw - .7, zt + .0, .4), (1.7, zt - .7, .3), (.95, zt - 1.2, .2)], k, True); m += plate([j], h * .72, .2, METAL, 1, crease=35).rx(90).mv(0, h / 2, 0)
    if L < 2:
        for i in range(q3(L, 7, 3, 0)): m += lathe([(.35, 0), (.62, .05), (.62, .2), (.35, .25)], 10, METAL, crease=20).rz(-62).mv(.45 + i * .23, h / 2, zt - 4.95 + i * .13)
        m += plate([rr2(.95, 10, .4, 2, 0, -.5)], .05, 0, C3, back=False, ao=.8).rx(-90).mv(0, h * .86, 0); m += tag(5, .8, False).rx(-90).ry(90).mv(0, h * .86 + .06, -.5)
    return m
@shape('crowbar')
def crowbar(w, h, d, L, pid=None):
    n = q3(L, 26, 8, 3); P = spline([(-w * .18, h * .3, -d / 2 + .1), (0, h * .32, -d / 2 + 3), (0, h * .45, -d / 2 + 8), (0, h * .45, 0), (0, h * .45, d / 2 - 9), (.2, h * .45, d / 2 - 5), (1.2, h * .45, d / 2 - 1.6), (w * .5 - .6, h * .5, d / 2 - 1.2), (w * .5 - .1, h * .55, d / 2 - 4.5)], n); k = np.linspace(0, 1, n + 1); a = np.interp(k, [0, .08, .15, .85, .95, 1], [.22, .7, .95, .95, .75, .2]); b = np.interp(k, [0, .08, .15, .85, .95, 1], [1.4, 1.2, .95, .95, 1.1, 1.3]); hx = np.arange(6) * tau / 6; m = sweep(P, (a, b), 6, C1, sec=np.stack([np.cos(hx), np.sin(hx)], 1), up=(0, 1, 0), crease=35)
    if L < 2: m += tag(7, .9, False).rx(-90).ry(90).mv(0, h * .45 + .98, 0)
    return m
@shape('utilityknife')
def utilityknife(w, h, d, L, pid=None):
    m = M(); k = q3(L, 3, 1, 0); hw = w / 2; o = fil([(-hw + .4, -d / 2, .8), (hw - .3, -d / 2 + .6, .9), (hw - .5, -d / 2 + 5, 1.5), (hw, d / 2 - 5, 1), (hw - 1., d / 2 - 2.6, .3), (-hw + .6, d / 2 - 1.8, .4), (-hw + .1, d / 2 - 6, 1.5), (-hw + .4, -d / 2 + 6, 2)], k, True); m += plate([o], h, .5, C1, q3(L, 2, 1, 1), crease=45).rx(90).mv(0, h / 2, 0)
    m += plate([V((-hw + .9, d / 2 - 2.6), (hw - 1.3, d / 2 - 3), (hw - 1.35, d / 2 - 1.2), (-hw + .8, d / 2))], .07, 0, METAL, crease=20).rx(90).mv(0, h / 2, 0)
    if L < 2: m += solidbox(1.1, .55, 2.2, .2, (1, 1, 1), 1, RUB).mv(-.2, h - .2, d * .12).set(part=3); m += solidbox(.5, .08, 6, 0, (1, 1, 1), 0, RUB, y=h - .02, ao=.5).mv(-.2, 0, d * .1); m += plate([rr2(1.3, 5.6, .5)], .1, .03, RUB, back=False).rx(-90).mv(.05, h, -d * .22); m += bolt(.35, .1, L).mv(.1, h, -d * .02)
    return m
# ---------- lines ----------
def ropeline(P, r, L, mat, lay='rope', seg=None): return sweep(P, r, seg or q3(L, 6, 3, 3), mat, 'flat', lay=lay, crease=80)
def hank(w, h, d, L, r, mat, wraps, wmat, inner=.5, lay='rope', sd=2, wr=None, nw=3):
    m = coilshell(w - 1.6 * r, h - 1.2 * r, inner * w / (w - 1.6 * r), r, L, mat, lay, seed=sd, jit=.35 if mat != METAL else .16).mv(0, r * .6, 0); wr = wr or r; n = q3(L, 12, 7, 5); t = np.arange(n) / n * tau; hw = w / 2 * (1 - inner) / 2
    for a in wraps:
        for k in range(q3(L, nw, 1, 1)): e = (np.abs(np.cos(t)) ** 4 + np.abs(np.sin(t)) ** 4) ** -.25; P = np.stack([(k - (nw - 1) / 2) * wr * 1.9 + .1 * np.sin(t * 2 + k), h / 2 + (h / 2 - wr * .6) * np.sin(t) * e, w / 2 * (1 + inner) / 2 + (hw - wr * .2) * np.cos(t) * e], 1); m += sweep(P, wr * (1.15 if L == 0 else 1.8), q3(L, 5, 3, 3), wmat, closed=True, lay=lay, crease=80).ry(a)
    return m
@shape('ropecoil', lim0=3000, lim1=360)
def ropecoil(w, h, d, L, pid=None):
    if L == 2: return lathe([(w * .25, 0), (w / 2, h * .2), (w / 2, h * .8), (w * .25, h), (w * .25, 0)], 10, C1, lay='rope')
    m = hank(w, h, d, L, .6, C1, (75, 195, 315), C3); m += bent(15, 6.4, w / 2, 8, y=h / 2, off=-.2)
    if L < 2: m += ropeline(spline([(w * .3, h * .97, -w * .22), (w * .1, h * .98, -w * .3), (-w * .12, h * .9, -w * .16), (-w * .1, h * .5, 0), (0, h * .1, w * .06)], q3(L, 14, 5, 2)), .6, L, C1)
    return m
@shape('wirecoil', lim0=3000, lim1=360)
def wirecoil(w, h, d, L, pid=None):
    if L == 2: return lathe([(w * .28, 0), (w / 2, h * .2), (w / 2, h * .8), (w * .28, h), (w * .28, 0)], 10, METAL)
    m = hank(w, h, d, L, .23, METAL, (100, 280), METAL, .58, None, nw=5); m += bent(10, 3.2, w / 2, 6, y=h / 2, off=-.05); return m
@shape('hosecoil', lim0=3000, lim1=680)
def hosecoil(w, h, d, L, pid=None):
    if L == 2: return lathe([(w * .28, 0), (w / 2, h * .15), (w / 2, h * .85), (w * .28, h), (w * .28, 0)], 12, C1)
    m = hank(w, h, d, L, 1.05, C1, (70, 190, 310), WHITE, .46, None, 3, .32, 2); s = q3(L, 14, 7, 4)
    for x, a in ((-4, 1), (4, 0)): m += lathe(fil([(1.0, -3), (1.2, 0), (1.75, .1, .1), (1.75, 2.2, .2), (1.3, 2.3), (1.2, 1.2)] if a else [(1., -3), (1.2, 0), (1.5, 0), (1.5, .6), (1.2, .7), (1.35, 1.1), (1.2, 1.5), (1.35, 1.9), (1.1, 2.4), (.8, 2.4), (.8, 1)], 1), s, METAL, crease=35).rx(80).mv(x, h * .75, d * .12)
    m += bent(30, min(12, h * .8), w / 2, 8, y=h / 2, off=-.3); m += sweep(spline([(-4, h * .72, d * .1), (-6, h * .7, d * .02), (-9, h * .78, -d * .1), (-10, h * .86, -d * .2)], q3(L, 9, 4, 1)), 1.05, q3(L, 8, 5, 3), C1); m += sweep(spline([(4, h * .72, d * .1), (6, h * .7, d * .02), (9, h * .78, -d * .1), (10, h * .86, -d * .2)], q3(L, 9, 4, 1)), 1.05, q3(L, 8, 5, 3), C1); return m
@shape('cables', lim0=3400, lim1=420, lim2=160)
def cables(w, h, d, L, pid=None):
    m = M(); s = q3(L, 6, 4, 3); n = q3(L, 84, 34, 12)
    for mt, off in ((C1, 0), (RUB, 1)):
        t = np.linspace(0, 1, n); a = t * 5 * tau; P = np.stack([np.cos(a) * w * .38 * (1 - .12 * np.sin(t * 9 + off)), .7 + t * h * .55 + .4 * np.sin(a * 1.7 + off) + off * .9, np.sin(a) * d * .34 * (1 + .1 * np.cos(t * 7 + off)) - 1], 1); P[:, 1] = np.maximum(P[:, 1], .7); m += sweep(P, .55 if L == 0 else .7, s, mt, crease=80)
        for e in (0, 1):
            c = M(); q = -1 if off else 1
            for u in (1, -1): J = spline([(u * .35, 0, 0), (u * 1.3, 0, 3), (u * .9, 0, 6.5), (u * .15, 0, 9.4)], q3(L, 7, 3, 1)); c += sweep(J, (.75, .42), q3(L, 7, 4, 3), METAL, up=(0, 1, 0)); H = spline([(u * .5, 0, 2.8), (u * 1.7, 0, 0), (u * 1.6, 0, -4)], q3(L, 6, 2, 1)); c += sweep(H, (.8, .5), q3(L, 8, 4, 3), mt, up=(0, 1, 0), caps='round' if L == 0 else 'flat')
            m += c.ry((-25 + 50 * off + (180 if e else 0)) + e * 20).mv(q * w * .19 * (1 if e == 0 else .9), h * .8 if e == 0 else h * .62, d * .14 if e == 0 else -d * .1)
    return m
@shape('caulk', 'wrap')
def caulk(w, h, d, L, pid=None):
    r = w / 2; s = q3(L, 28, 18, 10); yb = h * .74; lab = (h * .06, h * .68)
    if L == 2: return lathe([(0, 0), (r, 0), (r, yb), (.9, yb + .3), (.4, h), (0, h)], s, WHITE, label=lab)
    m = lathe(fil([(0, 1.2), (r * .9, 1.2), (r * .9, 0), (r, 0, .05), (r, h * .06), (r, h * .68), (r, yb, .1), (r * .8, yb + .1), (1.3, yb + .25, .2), (1.25, yb + 1.2, .1), (.85, yb + 1.3, .1), (.35, h - .2), (0, h)], 1), s, WHITE, label=lab, crease=40)
    if L == 0:
        for k in range(3): m += lathe([(1.26, yb + .5 + k * .22), (1.36, yb + .6 + k * .22), (1.26, yb + .7 + k * .22)], 16, WHITE)
    return m
# ---------- timber ----------
@shape('lumber')
def lumber(w, h, d, L, pid=None): return solidbox(w, h, d, .3, (1, 1, 1), q3(L, 2, 1, 0), WOOD)
@shape('plywood')
def plywood(w, h, d, L, pid=None):
    m = M(); n = 5 if L < 2 else 1; t = h / n
    for i in range(n): m += solidbox(w - .06 * (i % 2), t, d - .06 * (i % 2), 0, (1, 1, 1), 0, WOOD, y=i * t, skip=() if i in (0, n - 1) else ('top', 'bottom'), ao=.62 if i % 2 else 1, grain=2 if i % 2 == 0 else 0)
    return m
@shape('pipe')
def pipe(w, h, d, L, pid=None): r = w / 2; s = q3(L, 28, 18, 10); return merge(lathe([(r * .86, -d / 2), (r, -d / 2), (r, d / 2), (r * .86, d / 2)], s, C1, crease=40), lathe([(r * .86, d / 2), (r * .86, -d / 2)], s, C1)).rx(90).mv(0, r, 0)
@shape('noodle')
def noodle(w, h, d, L, pid=None):
    r = w / 2; n = q3(L, 10, 4, 2); z = np.linspace(-d / 2, d / 2, n + 1); S = [(r * .3, -d / 2 + 1), (r * .3, -d / 2), (r * .92, -d / 2), (r, -d / 2 + .3)] + [(r, q) for q in z[1:-1]] + [(r, d / 2 - .3), (r * .92, d / 2), (r * .3, d / 2), (r * .3, d / 2 - 1)]; return lathe(S, q3(L, 24, 10, 6), C1, crease=50, lay='grain', tile=8.).rx(90).mv(0, r, 0)
@shape('bat')
def bat(w, h, d, L, pid=None):
    r = w / 2; p = fil([(0, -d / 2), (2.35, -d / 2, .5), (2.4, -d / 2 + 1.5, .5), (1.3, -d / 2 + 2.6, .6), (1.25, -d / 2 + 26, 9), (2.1, -d * .05, 9), (r * .96, d * .2, 9), (r, d * .36, 3), (r * .96, d / 2 - 1.6, 1.4), (r * .5, d / 2, .6), (0, d / 2)], q3(L, 4, 1, 0)); m = lathe(p, q3(L, 22, 10, 6), WOOD, crease=60)
    if L < 2: m += lathe([(1.33, -d / 2 + 3), (1.36, -d / 2 + 3.3), (1.36, -d / 2 + 24), (1.3, -d / 2 + 24.3)], q3(L, 18, 8, 5), C2, lay='rope', tile=4.)
    m = m.rx(90).mv(0, r, 0)
    if L < 2: m += tag(12, 2.4, False, 1, 4).rx(-90).warp(lambda P: P + np.stack([0 * P[:, 0], -P[:, 2] ** 2 / 2 / r, 0 * P[:, 0]], 1)).ry(90).mv(0, 2 * r + .03, d * .26)
    return m
# ---------- cloth goods ----------
@shape('tarp')
def tarp(w, h, d, L, pid=None):
    m = foldstack(w, h, d, q3(L, 5, 3, 1), L, C1, 'cloth', 5)
    if L < 2:
        for x in (-1, 1): m += lathe(fil([(.6, 0), (1.3, 0), (1.3, .12, .05), (.6, .16)], 1), 14, METAL).mv(x * w * .42, h * .98, d * .42)
        for z in (-.22, .22): m += solidbox(w * 1.02, h * 1.03, 1.1, .3, (1, 1, 1), 1, WHITE).mv(0, -.05, z * d)
    m += label('tarp').rx(-90).mv(0, h + .16, 0); return m
@shape('gloves', lim2=160)
def gloves(w, h, d, L, pid=None):
    """a pair on a header card, fingers down"""
    m = M()
    for q, z in ((-1, -.6), (1, .7)):
        fx = [-.36, -.12, .13, .36]; ln = [.27, .33, .31, .24]
        def f(p):
            D = dbox(p, (0, h * .52, 0), (w * .33, h * .17, 1.1), 1.)
            for a, l in zip(fx, ln): D = smin(D, dcap(p, (a * w * .82, h * .4, 0), (a * w * .92, h * (.42 - l), .2), 1.12, .98), .35)
            D = smin(D, dcap(p, (q * w * .3, h * .5, .2), (q * w * .47, h * .27, .7), 1.25, 1.05), .7); D = smin(D, dbox(p, (0, h * .72, 0), (w * .28, h * .1, .95), .8), .5); return D - .07 * vnoise(p / 1.1, 3)
        a = solid(f, (-w * .62, -.2, -2.2), (w * .62, h * .93, 2.2), q3(L, .28, .4, .6), q3(L, 1000, 100, 26), CLOTH, 'cloth', uvf=lambda P: P[:, :2]); cu = [(h * .67, sq(w * .64, 2.5, q3(L, 18, 8, 5), 3)[0]), (h * .675, sq(w * .69, 2.9, q3(L, 18, 8, 5), 3)[0]), (h * .8, sq(w * .74, 2.9, q3(L, 18, 8, 5), 3)[0]), (h * .9, sq(w * .72, 1.7, q3(L, 18, 8, 5), 3)[0])]; a += loft(cu if L < 2 else cu[1:], None, CLOTH3, lay='cloth', cap1=True, crease=60); m += a.sc(.95, 1, .85).rz(q * 3).mv(q * .9, 0, z)
    m += solidbox(w * .72, h * .16, .5, .05, (1, 1, 1), 0, CARD, y=h * .84).mv(0, 0, .1); m += tag(9 * .95, h * .155, True).mv(0, h * .92, .42); return m
@shape('beanie')
def beanie(w, h, d, L, pid=None):
    s = q3(L, 36, 22, 12); rx, rz = w / 2, d / 2; fold = lathe(fil([(.93, 0, .0), (1., .12, .1), (1., h * .34, .5), (.95, h * .37, .2), (.94, h * .3)], q3(L, 3, 1, 0)), s, CLOTH, lay='fleece', crease=70); m = lathe(spline([(.93, h * .3, 0), (.94, h * .5, 0), (.84, h * .74, 0), (.52, h * .93, 0), (0, h, 0)], q3(L, 9, 4, 2))[:, :2], s, CLOTH, lay='fleece', crease=80); m += fold
    def f(P): a = np.arctan2(P[:, 0], P[:, 2]); k = 1 + (.018 * np.cos(a * 18) if L == 0 else 0) + .03 * np.sin(a * 2 + P[:, 1] / 4); return np.stack([P[:, 0] * rx * k, P[:, 1] + .3 * np.sin(a * 3) * (P[:, 1] / h), P[:, 2] * rz * k], 1)
    for c in m.c: c['uv'][:, 0] *= rx
    m.warp(f)
    if L < 2: m += label('beanie', True, k=.55).rz(-5).mv(w * .1, h * .3, d / 2 + .3)
    return m
@shape('hanging', per=['jacket', 'raincoat'], hero=1)
def hanging(w, h, d, L, pid=None):
    """coat on its hanger"""
    puff = pid == 'jacket'; hh = h * .9; mt = CLOTH if puff else C1; nx, ny = q3(L, (18, 26), (8, 10), (4, 4)); m = M()
    half = lambda y: np.interp(y / hh, [0, .3, .55, .78, .93, 1], [.36, .35, .345, .34, .24, .13]) * w
    for q in (1, -1):
        v = np.linspace(0, 1, ny + 1); u = np.linspace(-1, 1, nx + 1); X, Y = np.meshgrid(u, v * hh); H = half(Y); x = X * H; t = np.sqrt(np.clip(1 - np.abs(X) ** 2.6, 0, 1)) * d * .42; pf = (np.abs(np.sin(Y / hh * 9 * pi)) ** .5 * .9 - .5) * np.clip(1 - np.abs(X) ** 6, 0, 1) if puff else .5 * vnoise(np.stack([X * 4, Y / 16, 0 * X + q], 2), 3) + .25 * np.sin(X * 11) * (1 - Y / hh); z = q * np.maximum(t + pf * (t > .3), .05); G = np.stack([x, Y, z], 2); U = np.stack([x, Y], 2)
        if q < 0: G = G[:, ::-1]; U = U[:, ::-1]
        m += grid(M(), G, U, mt, lay='cloth', crease=80)
        P = spline([(q * w * .13, hh * .925, 0), (q * w * .245, hh * .885, 0), (q * w * .335, hh * .76, .2), (q * w * .4, hh * .5, .5), (q * w * .43, hh * .24, .9)], q3(L, 16, 6, 2)); k = np.linspace(0, 1, len(P)); bul = 1 + (.12 * (np.abs(np.sin(k * 6 * pi)) ** .5 - .6) if puff and L < 2 else .06 * np.sin(k * 17)); m += sweep(P, (np.interp(k, [0, .18, .4, 1], [1.8, 4., 4.5, 3.2]) * bul * w / 50, np.interp(k, [0, .18, .4, 1], [d * .2, d * .33, d * .36, d * .28]) * bul), q3(L, 12, 6, 4), mt, lay='cloth', crease=80); e = P[-1]; m += sweep([e, e + V(q * .4, -2.6, .1)], (2.7 * w / 50, d * .24), q3(L, 12, 6, 4), CLOTH3, lay='fleece')
    zf = d * .42 + .3
    if L < 2:
        m += solidbox(1.1, hh * .86, .5, .1, (1, 1, 1), 0, RUB, y=.5).mv(0, 0, zf + (.35 if puff else .1)); m += solidbox(.35, hh * .86, .4, .1, (1, 1, 1), 0, METAL, y=.5).mv(0, 0, zf + (.6 if puff else .35)); m += solidbox(.7, 2, .3, .1, (1, 1, 1), 1, METAL, y=hh * .82).mv(0, 0, zf + .8)
        na = q3(L, 22, 9, 4); an = np.linspace(-pi + .22, pi - .22, na + 1); ch = 6.2 if puff else 4.4; rx_, rz_ = w * .125, d * .44; cy = lambda a_, k: hh * .905 + .045 * hh * (1 - np.cos(a_)) * .0 + (.055 * hh * (1 + np.cos(a_)) / 2) + k * ch; rows = [(1.12, 0), (1.1, .35), (1.13, .8), (1.08, 1.), (.98, 1.), (.95, .5), (.96, -.1)] if L < 2 else [(1.1, 0), (1.05, 1), (.95, 0)]; G = np.array([np.stack([np.sin(an) * rx_ * e, cy(an, k), -np.cos(an) * rz_ * e - .3], 1) for e, k in rows]); m += grid(M(), G[:, ::-1], np.stack([np.repeat((an * rx_ * 1.3)[None, ::-1], len(rows), 0), np.repeat(np.arange(len(rows))[:, None] * 2., na + 1, 1)], 2), mt, lay='cloth', crease=70)
        if not puff:  # hood, slack on the back
            m += ball((w * .17, hh * .1, d * .42), q3(L, 16, 8, 5), q3(L, 10, 5, 3), mt, lambda A, F, G: G * (1 + .1 * vnoise(G / 4, 3))[..., None], lay='cloth').mv(0, hh * .9, -d * .42)
        for q in (1, -1): m += solidbox(.4, 13, .5, .1, (1, 1, 1), 0, RUB).rz(q * 14).mv(q * w * .19, hh * .2, zf - .3)
    m += sweep(spline([(-w * .33, hh * .86, 0), (-w * .15, hh * .965, 0), (0, h * .925, 0), (w * .15, hh * .965, 0), (w * .33, hh * .86, 0)], q3(L, 12, 5, 2)), .7, q3(L, 6, 4, 3), RUB); m += sweep(spline([(0, h * .92, 0), (0, h * .945, 0), (1.9, h * .965, 0), (1.6, h - .4, 0), (0, h - .15, 0), (-1.6, h - .6, 0), (-1.9, h * .968, 0)], q3(L, 14, 6, 3)), .2, q3(L, 6, 4, 3), METAL)
    m += label(pid, True).rz(5).mv(w * .13, hh * .68, zf + 1.1); return m
@shape('backpack', hero=1, lim2=160)
def backpack(w, h, d, L, pid=None):
    m = M(); k = q3(L, 3, 1, 0); n = q3(L, (6, 8, 4), (2, 3, 2), (1, 1, 1)); wob = lambda s: (lambda G: G + .45 * fbm(G / 7, 2, s)[..., None]) if L < 2 else None
    def body(G): y = G[..., 1] / h; return np.stack([G[..., 0] * (1 - .16 * sstep(.6, 1, y) - .05 * (1 - y)), G[..., 1], G[..., 2] * (1 - .2 * sstep(.55, 1, y))], -1) + .4 * fbm(G / 8, 2, 3)[..., None] * (L < 2)
    m += solidbox(w * .84, h * .8, d * .55, 5, n, k, CLOTH, body, lay='cloth', crease=80).mv(0, 0, -d * .06)
    m += solidbox(w * .86, h * .17, d * .66, 3.6, n, k, CLOTH, wob(5), lay='cloth', y=h * .8, crease=80).mv(0, 0, -d * .02)
    m += solidbox(w * .56, h * .36, d * .22, 2.6, n, k, CLOTH, wob(6), lay='cloth', y=h * .12, crease=80).mv(0, 0, d * .28)
    if L < 2:
        for q in (1, -1):
            m += solidbox(d * .3, h * .26, 5, 2, (2, 3, 1), k, CLOTH, wob(7), lay='fleece', y=h * .08).ry(90).mv(q * w * .42, 0, -d * .05)
            m += solidbox(2.2, h * .5, .4, .1, (1, 8 if L == 0 else 2, 1), 0, C3, lambda G: G + np.stack([0 * G[..., 0], 0 * G[..., 0], 1.4 * np.sin(np.clip((G[..., 1] / h - .47) / .5, 0, 1) * pi)], -1), lay='rope', y=h * .47).mv(q * w * .17, 0, d * .28); m += solidbox(2.9, 2.2, 1, .3, (1, 1, 1), 1, RUB).mv(q * w * .17, h * .6, d * .35)
            S = spline([(q * w * .16, h * .82, -d * .32), (q * w * .2, h * .7, -d * .43), (q * w * .22, h * .42, -d * .46), (q * w * .32, h * .16, -d * .36)], q3(L, 12, 5, 2)); m += sweep(S, (.8, np.interp(np.linspace(0, 1, len(S)), [0, .2, .7, 1], [2.4, 3., 2.6, 1.])), q3(L, 8, 5, 4), CLOTH, lay='fleece', up=(0, 0, 1), crease=60)
        m += solidbox(w * .5, .7, .6, .2, (1, 1, 1), 0, RUB, y=h * .42).mv(0, 0, d * .385); m += solidbox(.6, 2.6, .3, .1, (1, 1, 1), 0, C3, y=h * .37).mv(w * .2, 0, d * .42); m += sweep(spline([(-3.4, h * .955, -d * .26), (-3, h - .5, -d * .3), (3, h - .5, -d * .3), (3.4, h * .955, -d * .26)], 8), (.4, .9), 6, C3, lay='rope')
    m += label('backpack', k=.6).mv(0, h * .3, d * .405); return m
@shape('petbed')
def petbed(w, h, d, L, pid=None):
    n = q3(L, 44, 22, 12); P = lambda k: sq(w * k, d * k, n, 3.); u = P(1)[1]; R = h * .5; m = M(); a = np.linspace(0, tau, q3(L, 13, 7, 5) + 1)
    base = P(1)[0]; rad = np.linalg.norm(base, axis=1); nrm = base / rad[:, None]; wd = min(w, d) * .13; G = []
    for q in a: low = 1 - .3 * sstep(d * .25, d * .5, base[:, 1]) * (np.abs(base[:, 0]) < w * .25); c = rad - wd * (1.0 - np.cos(q)); y = R * low * (1 + np.sin(q)); w_ = .5 * vnoise(np.stack([base[:, 0] / 5, np.full(n + 1, q * 1.5), base[:, 1] / 5], 1), 4) * (L < 2); G.append(np.stack([nrm[:, 0] * (c + w_), np.maximum(y + w_ * .6, 0), nrm[:, 1] * (c + w_)], 1))
    G = np.array(G); per = u * (w + d) * 1.6; m += grid(M(), G, np.stack([np.repeat(per[None], len(a), 0), np.repeat((a * wd)[:, None], n + 1, 1)], 2), CLOTH, lay='fleece', crease=80)
    rings = [np.stack([base[:, 0] * t, np.full(n + 1, h * .34 + (.9 * (1 - t ** 4) + .5 * np.sin(t * 9)) * (L < 2)), base[:, 1] * t], 1) for t in np.linspace(.82, .0001, q3(L, 9, 4, 2))]; m += loft([(None, r) for r in rings], u, CLOTH3, lay='fleece', crease=80); m += capf(np.stack([base[:, 0] * .85, 0 * u, base[:, 1] * .85], 1), False, RUB)
    m += label('petbed', True, k=.8).rx(-14).mv(w * .2, h * .42, d * .5 + .4); return m
@shape('sleepingbag')
def sleepingbag(w, h, d, L, pid=None, tagit=True):
    """in its stuff sack, lying along z"""
    r = w / 2; n = q3(L, 30, 22, 12); z = np.linspace(-1, 1, q3(L, 17, 7, 4)); G = []; a = np.arange(n + 1) / n * tau
    for i, t in enumerate(z): k = 1 - abs(t) ** 7 * .45; wr = .02 * np.sin(a * 9 + 3 * t) * abs(t) ** 2 + .015 * np.sin(a * 5 + i) + .02 * vnoise(np.stack([np.cos(a) * 3, np.sin(a) * 3, 0 * a + t * 3], 1), 3); k = k * (1 + wr * (L < 2)) * (1 - .05 * (abs(abs(t) - .5) < .08)); G.append(np.stack([np.cos(a) * r * k, r + np.sin(a) * r * k, np.full(n + 1, t * d * .47)], 1))
    G = np.array(G); U = np.stack([np.repeat((a * r)[None], len(z), 0), np.repeat((z * d / 2)[:, None], n + 1, 1)], 2); m = grid(M(), G, U, CLOTH, lay='cloth', crease=80)
    for i, s in ((0, -1), (-1, 1)):
        rows = [G[i]] + [G[i].mean(0) * V(1, 1, 0) + (G[i] - G[i].mean(0)) * q * (1 + .1 * np.cos(a * 10)[:, None] * (L == 0)) + V(0, 0, s * (d * .47 + e)) for q, e in ((.7, .7), (.3, 1.0), (.08, .6))]; Q = np.array(rows if s > 0 else rows[::-1]); m += grid(M(), Q, np.stack([np.repeat((a * r)[None], 4, 0), np.repeat(np.arange(4)[:, None] * 3., n + 1, 1)], 2), CLOTH, lay='cloth', crease=70)
    if L < 2:
        for q in (-.5, .5): m += sweep(np.stack([np.cos(a[:-1]) * r * .97, r + np.sin(a[:-1]) * r * .97, np.full(n, q * d * .47)], 1), (.25, 1.2), 5, RUB, closed=True, lay='rope'); m += solidbox(3, 1, 3, .3, (1, 1, 1), 1, RUB).rz(-30).mv(r * .52, r * 1.86, q * d * .47)
        m += lathe(fil([(0, 0), (1., 0, .3), (1., 2, .3), (0, 2)], 1), 10, RUB).rx(90).mv(0, r, d * .47); m += sweep(spline([(0, r, d * .48), (2, r - 1, d * .5), (3, r - 5, d * .49)], 6), .2, 5, C3)
    if tagit: m += bent(16, 11, r, 8, off=.4).rx(-90).mv(0, r, 0)
    return m
@shape('tentbag')
def tentbag(w, h, d, L, pid=None):
    m = sleepingbag(d, h, w, L, None, False); m.ry(90); m += tag(20, 9, False, 1, 5).warp(lambda P: np.stack([P[:, 0], P[:, 1] + h / 2, np.sqrt(np.maximum((h / 2 + .4) ** 2 - P[:, 1] ** 2, 0))], 1))
    for q in (1, -1): m += sweep(spline([(-w * .22, h * .9, q * 3), (-w * .16, h + 1.5, q * 1.2), (w * .16, h + 1.5, q * 1.2), (w * .22, h * .9, q * 3)], q3(L, 10, 5, 2)), (.25, 1.2), q3(L, 5, 4, 3), RUB, lay='rope')
    return m
@shape('matroll')
def matroll(w, h, d, L, pid=None):
    r = w / 2; n = q3(L, 72, 24, 8); tn = 5 if L < 2 else 1; t = np.linspace(0, 1, n); a = t * tn * tau; R = r * (.18 + .82 * t) if L < 2 else np.full(n, r); P = np.stack([R * np.cos(a), R * np.sin(a)], 1); i0 = int(n * .78) if L < 2 else 0; s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; m = M()
    G = np.array([np.stack([P[i0:, 0], np.full(n - i0, y), P[i0:, 1]], 1) for y in (0, h)]); U = np.array([np.stack([s[i0:], np.full(n - i0, y)], 1) for y in (0., h)]); m += grid(M(), G[:, ::-1], U[:, ::-1], C1, lay='grain', crease=70, tile=6.); th = r * .82 / tn * .62
    for y, up in ((0, 0), (h, 1)):
        if L == 2: m += capf(circ(r, 8, y), bool(up), C3); continue
        In = P * np.maximum(1 - th / np.linalg.norm(P, axis=1, keepdims=True), .1); A = np.stack([P[:, 0], np.full(n, y), P[:, 1]], 1); B = np.stack([In[:, 0], np.full(n, y), In[:, 1]], 1); m += grid(M(), np.array([A, B] if not up else [B, A]), None, C3); m += plate([ell(r * .92, r * .92, q3(L, 20, 10, 6))], .05, 0, C1, ao=.25).rx(-90).mv(0, h - 1 if up else 1, 0)
    if L < 2:
        for y in (h * .22, h * .78): m += lathe([(r * 1.01, y - 1), (r * 1.03, y), (r * 1.01, y + 1)], q3(L, 24, 12, 6), RUB)
    m += bent(13, 13, r + .05, 8, y=h * .5); return m
