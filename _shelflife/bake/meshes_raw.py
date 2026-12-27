"""Helpers (flame, ring, puddle, cart ...) and the raw shapes x_* that the rules draw made things with (notes/rules.md)."""
from meshes_parts import *
from meshes_home import solidbox, label
from meshes_tools import ropeline
from meshes_big import tube, heapm, pebble
from meshes_packs import rr2
@shape('flamecard', dims=(4, 8, 4))
def flamecard(w, h, d, L, pid=None):
    m = M()
    for a in (0, 90): m += leafquad(np.array([[(-w / 2, 0, 0), (w / 2, 0, 0)], [(-w / 2, h, 0), (w / 2, h, 0)]]), np.array([[(0, 0), (1, 0)], [(0, 1), (1, 1)]], float), None, LENS).ry(a)
    return m
@shape('ring', dims=(10, 1, 10))
def ring(w, h, d, L, pid=None): return sweep(circ(w / 2 - h / 2, q3(L, 32, 22, 12), h / 2)[:-1], h / 2, q3(L, 8, 5, 3), C1, closed=True, crease=80)
@shape('disc', dims=(10, 1, 10))
def disc(w, h, d, L, pid=None): return cyl(w / 2, h, q3(L, 36, 22, 12), C1, .12 if L < 2 else 0, 2 if L == 0 else 1)
@shape('puddle', dims=(60, .6, 50))
def puddle(w, h, d, L, pid=None):
    n = q3(L, 40, 20, 10); a = np.arange(n + 1) / n * tau; k = 1 + .2 * np.sin(2 * a + 1) + .13 * np.sin(3 * a + 2) + .08 * np.sin(5 * a); P = lambda q, y: np.stack([np.sin(a) * w / 2 * k * q, np.full(n + 1, y), np.cos(a) * d / 2 * k * q], 1); return loft([(None, P(1, 0)), (None, P(.985, h * .6)), (None, P(.95, h)), (None, P(.5, h)), (None, P(.001, h))], None, LIQ, crease=80)
@shape('duct', dims=(10, 5, 10))
def duct(w, h, d, L, pid=None):
    """one and a half turns of tape round something, with a torn end and creases"""
    n = q3(L, 44, 18, 10); t = np.linspace(0, 1.45 if L < 2 else 1, n + 1); a = t * tau; r = w / 2 - .12 + t * .07; ny = q3(L, 4, 1, 1); y = np.linspace(-1, 1, ny + 1); G = []
    for v in y: cr = .05 * np.sin(a * 11 + v * 2) * (L == 0) + .04 * np.sin(a * 5 + 3 * v); tilt = .25 * np.sin(a) + t * .6 - .3; e = np.where(np.arange(n + 1) == n, .25 * np.cos(v * 9), 0); G.append(np.stack([(r + cr) * np.sin(a + e * .1), h / 2 + v * (h / 2 - .55) + tilt, (r + cr) * np.cos(a + e * .1)], 1))
    return leafquad(np.array(G), np.stack([np.repeat((a * w / 2)[None], ny + 1, 0), np.repeat((y * h / 2)[:, None], n + 1, 1)], 2), 'cloth', C1)
@shape('cord', dims=(100, 12, 3))
def cord(w, h, d, L, pid=None): t = np.linspace(-1, 1, q3(L, 25, 11, 5)); return ropeline(np.stack([t * w / 2, .8 + (h - 1.6) * t * t, .6 * np.sin(t * 5)], 1), .7, L, C1)
@shape('gravelheap', dims=(40, 12, 40), hero=1, lim0=1700)
def gravelheap(w, h, d, L, pid=None):
    m = heapm(w, h * .8, d, L, C1, 'grain', 11, rough=.2); g = rng(8); n = q3(L, 120, 8, 0)
    for i in range(n): a = i * 2.4; q = sqrt((i + .5) / n) * w * .47; s = .9 + g.random() * .9; m += pebble(s, i, 5 if L == 0 else 4, 3, C1, 'grain', .25, crease=70, ao=.65 + .35 * g.random()).ry(g.random() * 360).mv(q * cos(a), h * .72 * max(0, 1 - (q / w * 2) ** 1.6) + s * .3, q * sin(a))
    return m
@shape('plank', dims=(14, 2, 100))
def plank(w, h, d, L, pid=None): return solidbox(w, h, d, .2, (1, 1, 1), q3(L, 2, 1, 0), WOOD)
@shape('sheetdrape', dims=(100, 60, 40))
def sheetdrape(w, h, d, L, pid=None):
    """cloth over an edge at the front: lies on top, hangs in folds"""
    nx, ny = q3(L, (26, 16), (20, 11), (11, 6)); x = np.linspace(-1, 1, nx + 1); s = np.linspace(0, 1, ny + 1); G = []; top = d * .82; amp = 1.6; f = np.sin(x * 11 + 1.2 * np.sin(x * 3)) * amp + .6 * amp * np.sin(x * 23 + 2)
    for ss in s: q = ss * (top + h); k = np.clip((q - top) / h, 0, 1); z = -d / 2 + min(q, top) + k ** .5 * (d - top) * .55 + f * k ** .7 * .6; y = h - .6 + .4 * vnoise(np.stack([x * 4, 0 * x + q / 9, 0 * x], 1), 3) if q < top else h - .6 - (q - top) * (1 - .6 / h) + 0 * x; G.append(np.stack([x * w / 2 * (1 - .04 * k), y, np.broadcast_to(z, x.shape)], 1))
    G = np.array(G)[::-1]; return leafquad(G, np.stack([G[..., 0], np.repeat((s[::-1] * (top + h))[:, None], nx + 1, 1)], 2), 'cloth', CLOTH)
@shape('pricetag', 'flat', dims=(6, 3.2, .15))
def pricetag(w, h, d, L, pid=None): return gbox(w, h, d, 0, (1, 1, 1), 0, uv='flat')
def wiregrid(P00, P10, P01, P11, nu, nv, r, seg, mat=METAL):
    """wires between four corners: nu along the first way, nv along the second"""
    m = M(); P00, P10, P01, P11 = map(lambda p: V(*p), (P00, P10, P01, P11)); at = lambda u, v: (P00 * (1 - u) + P10 * u) * (1 - v) + (P01 * (1 - u) + P11 * u) * v
    for i in range(nu + 1): m += rod(at(i / nu, 0), at(i / nu, 1), r, seg, mat, None)
    for j in range(nv + 1): m += rod(at(0, j / nv), at(1, j / nv), r * 1.15, seg, mat, None)
    return m
@shape('cartbody', dims=(56, 104, 92), hero=1, lim0=4000, lim1=700, lim2=220)
def cartbody(w, h, d, L, pid=None):
    """wire shopping cart, pushed from the back (-z), handle bar at 1.02 m. Wheels: cartwheel, 13 cm, at x +-.215, z -.34 and x +-.17, z +.35"""
    m = M(); sg = 3; fr = q3(L, 10, 6, 4); y0b, y0f = 50, 56; y1b, y1f = 95, 82; zb, zf = -d / 2 + 6, d / 2 - 1; wb, wf = 26, 21; tw = 26.6; R = q3(L, .2, .32, .5)
    Bl = lambda q: ((q * wb * .9, y0b, zb), (q * wf * .86, y0f, zf - 4), (q * tw, y1b, zb), (q * wf * 1.06, y1f, zf)); nu, nv = q3(L, (24, 7), (20, 11), (11, 6)); a, b = Bl(1), Bl(-1)
    for c in (a, b): m += wiregrid(*c, nu, nv, R, sg); m += rod(c[2], c[3], .62, fr, METAL)
    m += wiregrid(b[1], a[1], b[3], a[3], q3(L, 12, 5, 2), nv, R, sg); m += wiregrid(b[0], a[0], b[1], a[1], q3(L, 12, 5, 2), q3(L, 9, 4, 1), R, sg); m += rod(b[3], a[3], .62, fr, METAL); m += rod(b[1], a[1], .5, fr, METAL); m += wiregrid((-wb * .9, y0b, zb), (wb * .9, y0b, zb), (-tw, y1b - 2, zb), (tw, y1b - 2, zb), q3(L, 14, 5, 2), q3(L, 5, 3, 2), R, sg)
    if L < 2:
        sy = y0b + 22; m += solidbox(42, 1.2, 19, .5, (1, 1, 1), 1, C1, y=sy).mv(0, 0, zb + 10); m += wiregrid((-20, sy, zb + 20), (20, sy, zb + 20), (-21, y1b - 3, zb + 25), (21, y1b - 3, zb + 25), q3(L, 11, 4, 2), q3(L, 3, 2, 1), R, sg); m += solidbox(38, 6, .8, .3, (1, 1, 1), 1, C1, y=y1b - 12).mv(0, 0, zb + 24.4)
        for q in (1, -1): m += rod((q * 21, sy, zb + 20), (q * 21.5, sy, zb + 1), .4, fr, METAL)
    for q in (1, -1):
        m += tube([(q * 23, 14, zb + 4), (q * 24, 30, zb + 2), (q * 25.5, 62, zb - 1), (q * tw, y1b, zb - 1.5), (q * 26., 101, -d / 2 + 2.2)], 1.25, L, METAL, n=q3(L, 12, 6, 3), s=fr); m += tube([(q * 23, 14, zb + 4), (q * 22, 13, 0), (q * 17.5, 13.5, zf - 12), (q * 17, 14, zf - 9)], 1.25, L, METAL, n=q3(L, 8, 4, 2), s=fr); m += tube([(q * 22, 13.5, -4), (q * 21, 34, 8), (q * 20, y0f - 1.5, zf - 18)], 1.1, L, METAL, n=q3(L, 8, 4, 2), s=fr)
        if L < 2: [m.__iadd__(merge(rod((q * x, 16, z), (q * x, 13.4, z), 1.5, fr, METAL), *[plate([V((-1.6, 14.2), (-1., 6.), (1., 6.), (1.6, 14.2))], .3, 0, METAL).ry(90).mv(q * x + e, 0, z) for e in (-2.3, 2.3)], rbox(4.9, .4, 3.2, .05, 0, METAL, y=13.6).mv(q * x, 0, z))) for x, z in ((21.5, zb + 6), (17, zf - 10))]
        m += solidbox(4, 4, 3, 1, (1, 1, 1), q3(L, 2, 1, 0), RUB).mv(q * (wf * 1.02), y1f - 4, zf - .6)
        m += lathe(fil([(0, 0), (2., 0, .4), (2., 3.2, .4), (0, 3.2)], 1), fr, RUB).rz(-90 * q).mv(q * (w / 2 - 3.2), 102, -d / 2 + 2)
    m += rod((-w / 2 + 1, 102, -d / 2 + 2), (w / 2 - 1, 102, -d / 2 + 2), 1.7, q3(L, 14, 8, 4), C1); m += rod((-23, 14, zb + 4), (23, 14, zb + 4), 1.1, fr, METAL); m += rod((-17, 14, zf - 10), (17, 14, zf - 10), 1.1, fr, METAL)
    m += wiregrid((-21, 15, zb + 8), (21, 15, zb + 8), (-16, 15.5, zf - 12), (16, 15.5, zf - 12), q3(L, 8, 4, 1), q3(L, 4, 2, 1), R * 1.1, sg)
    if L < 2: m += tag(16, 2.6, False).rx(-55).ry(180).mv(0, 103.3, -d / 2 + 1)
    m.add([(-.2, 0, zb + 6), (.2, 0, zb + 6), (0, .02, zb + 6.2)], [[0, 1, 2]], None, RUB)  # keeps the base on the floor, hidden under a wheel
    m.add([(-.1, 104, -d / 2 + 2), (.1, 104, -d / 2 + 2), (0, 103.6, -d / 2 + 2)], [[0, 1, 2]], None, C1); return m
@shape('cartwheel', dims=(4, 13, 13))
def cartwheel(w, h, d, L, pid=None):
    """castor wheel, axle along x"""
    r = h / 2; return lathe(fil([(0, -2), (1, -2), (1.1, -.9), (r * .66, -.7), (r * .72, -1.4, .2), (r * .96, -1.6, .5), (r, -.9, .3), (r, .9, .3), (r * .96, 1.6, .5), (r * .72, 1.4, .2), (r * .66, .7), (1.1, .9), (1, 2), (0, 2)], q3(L, 2, 1, 0)), q3(L, 30, 22, 12), C3, mats=lambda a, y, i: RUB if a > r * .7 else METAL if a < 1.2 else WHITE, crease=45).rz(90).mv(0, r, 0)
@shape('basket', dims=(44, 38, 30), hero=1, lim2=160, lim1=680, lim0=3600)
def basket(w, h, d, L, pid=None):
    """hand basket, handles up"""
    m = M(); hb = h * .6; t = .5; nj = 3 if L == 0 else 1
    def side(W, a, z):
        n = q3(L, 10, 4, 0); o = V((-W / 2, 0), (W / 2, 0), (W / 2, hb), (-W / 2, hb)); H = []
        for i in range(n):
            for j in range(nj): cw = (W - 1.6) / n; ch = (hb - 3) / nj; x = -W / 2 + .8 + cw * i; y = 1 + ch * j; H.append(V((x + .3, y + .3), (x + cw - .3, y + .3), (x + cw - .3, y + ch - .3), (x + .3, y + ch - .3)))
        return plate([o] + H, t, 0, C1).rx(7).mv(0, 0, z).ry(a)
    for a, W, z in ((0, w * .86, d * .42), (180, w * .86, d * .42), (90, d * .84, w * .43), (270, d * .84, w * .43)): m += side(W, a, z)
    m.warp(lambda P: P * np.stack([lerp(.98, 1.06, P[:, 1] / hb), 1 + 0 * P[:, 0], lerp(.98, 1.08, P[:, 1] / hb)], 1)); m += solidbox(w * .85, .8, d * .84, 0, (1, 1, 1), 0, C1); R, _ = rr(w - .8, d - .8, 2, q3(L, 4, 2, 0), False); m += sweep(np.stack([R[:-1, 0], np.full(len(R) - 1, hb), R[:-1, 1]], 1), (.9, .8), q3(L, 6, 4, 3), C1, closed=True)
    for s in (1, -1): z = s * d * .2; P = spline([(-w * .46, hb, s * d * .1), (-w * .4, h * .85, z * .5), (-w * .2, h - 1, s * 1.6), (w * .2, h - 1, s * 1.6), (w * .4, h * .85, z * .5), (w * .46, hb, s * d * .1)], q3(L, 18, 7, 3)); m += sweep(P, .45, q3(L, 6, 4, 3), METAL); m += rod((-w * .13, h - 1, s * 1.6), (w * .13, h - 1, s * 1.6), 1., q3(L, 10, 6, 4), RUB)
    return m
# ---------- raw shapes for made things ----------
def sheet(w, h, d, L, mat, lay, seed, n=(16, 16), wr=1., both=True):
    n = q3(L, n, (6, 6), (2, 2)); X, Z = np.meshgrid(np.linspace(-1, 1, n[0] + 1), np.linspace(1, -1, n[1] + 1)); Q = np.stack([X * 3, 0 * X, Z * 3], 2); Y = .02 + h * np.clip(.4 + wr * fbm(Q, 3, seed) + .4 * np.abs(vnoise(Q * 1.4, seed + 3)), 0, 1.6); Y[0] *= .4; Y[-1] *= .4; ed = 1 + .02 * vnoise(Q * .8, seed + 5); G = np.stack([X * w / 2 * ed, Y, Z * d / 2 * ed], 2); return leafquad(G, np.stack([G[..., 0], G[..., 2]], 2), lay, mat, both=both, crease=75)
@shape('x_cloth', dims=(100, 1.2, 100))
def x_cloth(w, h, d, L, pid=None): return sheet(w, h, d, L, CLOTH, 'cloth', 3, (13, 13))
@shape('x_sheet', dims=(100, 1, 100))
def x_sheet(w, h, d, L, pid=None): return sheet(w, h, d, L, C1, 'cloth', 4, (13, 13), .7)
@shape('x_film', dims=(100, .6, 100))
def x_film(w, h, d, L, pid=None): return sheet(w, h, d, L, CLEAR, None, 5, (13, 13), .8)
@shape('x_foil', dims=(100, .6, 100))
def x_foil(w, h, d, L, pid=None): return sheet(w, h, d, L, CHROME, None, 6, (14, 14), 1.6).set(crease=12)
@shape('x_drape', dims=(100, 100, 100))
def x_drape(w, h, d, L, pid=None):
    n = q3(L, 48, 20, 8); P = lambda k: sq(w * k, d * k, n, 14)[0]; u = sq(w, d, n, 14)[1]; f = np.sin(u[:-1] * tau * 11 + 2 * np.sin(u[:-1] * tau * 3)); f = np.r_[f, f[0]]; R = []; per = u * 2 * (w + d)
    for y, a, k in q3(L, ((0, 1, 1), (h * .5, .7, .985), (h * .85, .3, .97), (h * .97, .06, .955), (h, 0, .92), (h, 0, .5), (h, 0, .001)), ((0, 1, 1), (h * .6, .6, .98), (h * .97, 0, .955), (h, 0, .001)), ((0, .5, 1), (h, 0, .96), (h, 0, .001))): p = P(k); nr = p / np.linalg.norm(p, axis=1, keepdims=True); p = p + nr * (f * a * 3.4 - a * 3)[:, None]; R.append(np.stack([p[:, 0], np.full(n + 1, y), p[:, 1]], 1))
    R = np.array(R); return leafquad(R, np.stack([np.repeat(per[None], len(R), 0), np.repeat(np.r_[0, np.cumsum(np.linalg.norm(np.diff(R, axis=0), axis=2).mean(1))][:, None], n + 1, 1)], 2), 'cloth', CLOTH, crease=60)
def capcover(w, h, d, L, mat, lay): n = q3(L, 32, 22, 12); a = np.arange(n + 1) / n * tau; r = w / 2; f = np.sin(a * 13) * .3; R = [np.stack([np.sin(a) * (r * k + f * e), np.full(n + 1, y) + e * .3 * np.sin(a * 7), np.cos(a) * (r * k + f * e)], 1) for k, y, e in ((.985, .3, 1), (.93, h * .35, .6), (.95, h * .8, 0), (.93, h, 0), (.5, h - .3, 0), (.001, h - .4, 0))]; return leafquad(np.array(R), np.stack([np.repeat((a * r)[None], 6, 0), np.repeat(np.arange(6)[:, None] * 2.5, n + 1, 1)], 2) if lay else None, lay, mat, both=lay is not None)
@shape('x_cap', dims=(30, 5, 30))
def x_cap(w, h, d, L, pid=None): return capcover(w, h, d, L, CLEAR, None)
@shape('x_capcloth', dims=(30, 5, 30), lim1=310, lim2=160)
def x_capcloth(w, h, d, L, pid=None): return capcover(w, h, d, L, CLOTH, 'cloth')
@shape('x_tube', dims=(100, 100, 100))
def x_tube(w, h, d, L, pid=None):
    n = q3(L, 14, 9, 5); a = np.linspace(0, pi, n + 1); z = np.linspace(-d / 2, d / 2, q3(L, 6, 2, 1) + 1); m = M(); G = np.array([np.stack([np.cos(a) * w / 2 * (1 - .015 * (i % 2)), np.sin(a) * h * (1 - .02 * (i % 2)), np.full(n + 1, zz)], 1) for i, zz in enumerate(z)]); m += leafquad(G[:, ::-1], None, None, CLEAR, crease=80)
    for i, s in ((0, -1), (-1, 1)): P = np.vstack([G[i], [[0, 0, G[i][0, 2]]]]); j = np.arange(n); T = np.stack([j, j + 1, np.full(n, n + 1)], 1); m.add(P, T, None, CLEAR); m.add(P, T[:, ::-1], None, CLEAR)
    return m
@shape('x_rope', dims=(1.2, 100, 1.2))
def x_rope(w, h, d, L, pid=None):
    if L: return rod((0, 0, 0), (0, h, 0), w / 2, q3(L, 6, 5, 3), CLOTH, lay='rope')
    m = M()
    for i in range(3): t = np.linspace(0, 1, 26); a = t * tau * 6 + i * tau / 3; m += sweep(np.stack([np.cos(a) * w * .22, t * h, np.sin(a) * w * .22], 1), w * .28, 4, CLOTH, lay='rope', crease=80)
    return m
@shape('x_ring', dims=(30, 3, 30))
def x_ring(w, h, d, L, pid=None):
    n = q3(L, 40, 24, 12); t = np.linspace(0, 1, n + 1); a = t * 2 * tau; m = sweep(np.stack([np.sin(a) * (w / 2 - .75), .75 + t * (h - 1.5), np.cos(a) * (w / 2 - .75)], 1), .75, q3(L, 5, 4, 3), CLOTH, lay='rope', crease=80)
    if L < 2: m += ball((1.4, 1.1, 1.2), 8, 5, CLOTH, lay='rope').mv(0, h / 2, w / 2 - 1.2)
    return m
@shape('x_band', dims=(10, 5, 10))
def x_band(w, h, d, L, pid=None): n = q3(L, 32, 22, 12); a = np.linspace(0, tau, n + 1); G = np.array([np.stack([np.sin(a) * (w / 2 - .1 + .06 * np.sin(a * 9 + y)), np.full(n + 1, y), np.cos(a) * (w / 2 - .1 + .06 * np.sin(a * 9 + y))], 1) for y in np.linspace(0, h, q3(L, 3, 2, 2))]); return leafquad(G, np.stack([np.repeat((a * w / 2)[None], len(G), 0), G[..., 1]], 2), 'cloth', C1)
@shape('x_stick', dims=(2, 100, 2))
def x_stick(w, h, d, L, pid=None): return lathe(fil([(0, 0), (w / 2, 0, .15), (w / 2 * .97, h / 2), (w / 2, h, .15), (0, h)], 1), q3(L, 14, 8, 5), WOOD, crease=40)
def skirt(m, w, d): c = m.c[0]; e = (np.maximum(np.abs(c['P'][:, 0]) / w, np.abs(c['P'][:, 2]) / d) > .499) | (np.hypot(c['P'][:, 0] / w, c['P'][:, 2] / d) > .4995); c['P'][e, 1] = 0; return m
@shape('x_soilr', dims=(30, 3, 30))
def x_soilr(w, h, d, L, pid=None): return skirt(lumps(w / 2, d / 2, h * .62, .75, 2.4, SOIL, 0, 3, part=0, n=q3(L, 14, 8, 4)), w, d)
@shape('x_soilq', dims=(100, 4, 100))
def x_soilq(w, h, d, L, pid=None): m = lumps(w / 2, d / 2, h * .6, 1.2, 7, SOIL, 0, 5, part=0, n=q3(L, 14, 8, 4), rect=True); c = m.c[0]; e = np.maximum(np.abs(c['P'][:, 0]) / w, np.abs(c['P'][:, 2]) / d) > .499; c['P'][e, 1] = 0; return m
@shape('x_grain', dims=(30, 3, 30))
def x_grain(w, h, d, L, pid=None): return heapm(w, h, d, max(L, 1) if L else 0, C1, 'grain', 13, rough=.05)
@shape('x_water', dims=(30, .4, 30))
def x_water(w, h, d, L, pid=None): n = q3(L, 36, 18, 10); return loft([(None, circ(w / 2, n, 0)), (None, circ(w / 2 * .99, n, h * .9)), (None, circ(w / 2 * .9, n, h)), (None, circ(.01, n, h))], None, LIQ, crease=80)
def cutbottle(L, prof): return lathe(prof, q3(L, 18, 12, 7), CLEAR, crease=50)
@shape('x_cuplow', dims=(6.5, 11, 6.5))
def x_cuplow(w, h, d, L, pid=None): r = w / 2; p = fil([(0, .7), (r * .7, .2), (r * .85, 0, .2), (r, .8, .5), (r, 3), (r * .95, 3.5), (r, 4), (r, 6), (r * .95, 6.5), (r, 7), (r, h)] if L < 2 else [(0, .5), (r, 0), (r, h)], q3(L, 1, 1, 0)); return cutbottle(L, np.vstack([p, p[::-1][:-1] * V(.97, 1) + V(0, .02), [(0, .75)]]))
@shape('x_cuptop', dims=(6.5, 10, 6.5))
def x_cuptop(w, h, d, L, pid=None): r = w / 2; p = fil([(1.05, 0), (1.25, .1), (1.25, 1.4), (1.5, 1.6), (1.2, 1.8), (1.35, 2.4), (r * .8, h * .5, 1), (r, h * .74, 1), (r, h)] if L < 2 else [(1.2, 0), (1.3, 2), (r, h * .7), (r, h)], q3(L, 1, 1, 0)); return cutbottle(L, np.vstack([p, p[::-1] * V(.96, 1)]))
@shape('x_tin', dims=(7.5, 11, 7.5))
def x_tin(w, h, d, L, pid=None):
    r = w / 2; p = [(0, .3), (r - .3, .3), (r - .2, 0), (r, .1), (r, .4), (r * .965, .55)]
    if L == 0: p += [q for k in range(5) for q in ((r * .965, 3 + k * 1.1), (r * .94, 3.4 + k * 1.1))]
    p += [(r * .965, h - .5), (r, h - .3), (r, h), (r - .2, h), (r * .93, h - .5), (r * .93, .6), (0, .5)]; return lathe(p, q3(L, 24, 14, 8), METAL, crease=45)
@shape('x_flame', dims=(2, 5, 2))
def x_flame(w, h, d, L, pid=None): m = lathe(spline([(0, 0, 0), (w * .3, h * .07, 0), (w / 2, h * .28, 0), (w * .34, h * .55, 0), (w * .1, h * .85, 0), (0, h, 0)], q3(L, 12, 7, 4))[:, :2], q3(L, 12, 8, 5), LENS, crease=80); m.flame = (0, 0, 0); return m
@shape('x_log', dims=(8, 8, 30))
def x_log(w, h, d, L, pid=None):
    r = w / 2; n = q3(L, 40, 22, 12); t = np.linspace(0, 1, n + 1); a = t * 3 * tau; R = r * (.35 + .62 * t); P = np.stack([R * np.cos(a), R * np.sin(a)], 1); G = np.array([np.stack([P[:, 0], r + P[:, 1], np.full(n + 1, z)], 1) for z in (-d / 2, d / 2)]); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; m = leafquad(G, np.array([np.stack([s, np.full(n + 1, z)], 1) for z in (0., d)]), 'card', CARD); b = np.arange(q3(L, 18, 10, 5)) / q3(L, 18, 10, 5) * tau
    for z in (-d * .27, d * .27): m += sweep(np.stack([np.cos(b) * r * .985, r + np.sin(b) * r * .985, np.full(len(b), z)], 1), .2 if L < 2 else .35, q3(L, 5, 3, 3), WHITE, closed=True, lay='rope')
    return m
@shape('x_scraps', dims=(30, 5, 30))
def x_scraps(w, h, d, L, pid=None):
    m = heapm(w, h * .6, d, max(L, 1), C1, 'grain', 15, rough=.3); g = rng(6); N = q3(L, 26, 8, 0)
    for i in range(N): s = 1.6 + g.random() * 2.6; n = 3 if L == 0 else 1; t = np.linspace(-1, 1, n + 1); G = np.array([[(x * s * .4, .25 * t_ ** 2 * s + .2 * x, t_ * s) for x in (-1, 1)] for t_ in t]); a = i * 2.4; q = sqrt((i + .5) / N) * w * .42; m += leafquad(G, None, 'paper', (C1, C3, C1, C2)[i % 4]).rx(g.normal() * 25).rz(g.normal() * 25).ry(g.random() * 360).mv(q * cos(a), h * .55 * (1 - (q / w * 2) ** 2) + .4, q * sin(a))
    return m
@shape('x_slices', dims=(10, 1.2, 10))
def x_slices(w, h, d, L, pid=None):
    m = M()
    for i, (x, z, a) in enumerate(((-2, 1.2, 4), (1.9, 1.7, -4), (.2, -2, 5))):
        m += cyl(2.9, .5, q3(L, 20, 10, 6), C1, .1 if L < 2 else 0, 1).mv(0, .1 + .22 * i, 0).rx(a).mv(x, 0, z)
        if L < 2: m += lathe([(2.3, 0), (0, 0)], q3(L, 20, 10, 6), C3).mv(0, .62 + .22 * i, 0).rx(a).mv(x, 0, z)
    return m
@shape('x_strip', dims=(6, .4, 50))
def x_strip(w, h, d, L, pid=None): return sheet(w, h, d, L, CLOTH, 'cloth', 8, (3, 14), .8)
