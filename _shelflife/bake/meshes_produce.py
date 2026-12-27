"""Fruit and vegetables: sculpted by functions, skins from meshes_skins.py."""
from meshes_parts import *
LO, HI = (.004, .496), (.504, .996)
PATCH = dict(green=0, wood=1, pale=2, straw=3, root=4, dark=5, red=6, yellow=7)
def patch(m, k, mat=SKIN):
    """a plain stem colour out of the strip at the foot of layer leafC"""
    for c in m.c: c['mat'][:] = mat; c['lay'] = 'leafC'; P = c['P']; s = np.ptp(P, axis=0).max() + 1e-6; c['uv'] = np.stack([(PATCH[k] + .5 + .35 * np.sin(P[:, 0] * 3 + P[:, 2] * 2)) / 8, .012 + .036 * (P[:, 1] - P[:, 1].min()) / s], 1)
    return m
METALS = dict(brass=0, copper=1, zinc=2, steel=3, rust=4, iron=5, blued=6, foil=7)
def metal(m, k):
    """bare metal in a colour of its own out of the skin layer 'metal' (mat stays 5)"""
    for c in m.c: c['mat'][:] = METAL; c['lay'] = 'metal'; P = c['P']; c['uv'] = np.stack([(P[:, 0] + P[:, 1]) * .06 % 1, (METALS[k] + .5 + .38 * np.sin(P[:, 2] * 1.3 + P[:, 1] * .7)) / 8], 1)
    return m
def stem(P, r, k='wood', seg=6, L=0, caps='flat'): return patch(sweep(P, r, seg if L == 0 else 4, SKIN, caps, crease=60), k) if L < 2 else M()
def nn(G, sc, amp, s=0, o=2): return amp * fbm(G / sc, o, s)
def rad(G, k): return G * np.stack([k, np.ones_like(k), k], -1)
@shape('apple')
def apple(w, h, d, L, pid=None):
    a, b = q3(L, (34, 18), (20, 11), (11, 6)); R = w / 2
    def f(A, F, G):
        lob = 1 + .035 * np.cos(5 * A) * np.clip((pi / 2 - F) / 1.3, 0, 1) ** 1.2 + .015 * np.sin(2 * A + 1); y = -np.cos(F); r = np.sin(F) ** .86 * (1 + .1 * y) * lob; yy = y * .47 * h + .012 * h - .2 * h * np.exp(-(r / .26) ** 2) * (y > 0) + .1 * h * np.exp(-(r / .24) ** 2) * (y < 0); return np.stack([r * np.sin(A) * R, yy, r * np.cos(A) * R], -1) * (1 + nn(G, 3, .05, 2)[..., None])
    m = ball(1, a, b, SKIN, f, 'apple_orange', LO); t = h * .33
    if L < 2: m += stem([(0, t - .5, 0), (.05, t + .5, .05), (.25, t + 1.5, .1)], [.14, .11, .17], 'wood', 6, L)
    return m
@shape('orange')
def orange(w, h, d, L, pid=None):
    a, b = q3(L, (34, 18), (20, 11), (11, 6)); m = ball((w / 2, h / 2, d / 2), a, b, SKIN, lambda A, F, G: G * (1 + nn(G, 2.5, .03, 5) - .05 * np.exp(-((pi - F) / .22) ** 2))[..., None], 'apple_orange', HI)
    if L == 0: m += patch(lathe([(0, 0), (.34, 0), (.3, .12), (.0, .16)], 7, SKIN, crease=50).mv(0, h / 2 * .945, 0), 'green')
    return m
@shape('lemon')
def lemon(w, h, d, L, pid=None):
    a, b = q3(L, (30, 18), (20, 11), (11, 6))
    def f(A, F, G): t = -np.cos(F); r = np.sin(F) ** .95 * (1 + .03 * np.cos(3 * A)); y = t * .43 + np.sign(t) * .075 * sstep(.86, 1, np.abs(t)); r = r * (1 - .0 * t); return np.stack([r * np.sin(A) * w / 2, y * d, r * np.cos(A) * h / 2], -1) * (1 + nn(G * 3, 1.6, .05, 6)[..., None])
    return ball(1, a, b, SKIN, f, 'lemon_avocado', LO).rx(90)
@shape('avocado')
def avocado(w, h, d, L, pid=None):
    a, b = q3(L, (30, 20), (20, 11), (11, 6))
    def f(A, F, G): t = -np.cos(F); k = 1 - .26 * sstep(-.35, 1, t) - .02 * t; r = np.sin(F) * k; return np.stack([r * np.sin(A) * w / 2, t * h / 2, r * np.cos(A) * d / 2], -1) * (1 + nn(G * 3, .8, .04, 7) + nn(G * 3, 2.2, .04, 3))[..., None]
    m = ball(1, a, b, SKIN, f, 'lemon_avocado', HI)
    if L == 0: m += patch(lathe([(0, 0), (.4, 0), (.38, .14), (0, .2)], 7, SKIN).mv(0, h * .485, 0), 'wood')
    return m
def calyx(n, r, w, up, L, k='green', curl=.5, surf=None):
    m = M()
    if L > 1: return m
    for i in range(n): a = 360 * i / n + 8 * sin(i * 3); s = r * (.85 + .3 * abs(sin(i * 5.1))); X = V(-1, 0, 1); G = np.array([np.stack([X * w * k_, V(0, .05, 0) + (y if surf is None else float(surf(z))), np.full(3, z)], 1) for z, y, k_ in ((.05, 0, .5), (s * .4, up * .3, 1.), (s * .8, up * .6 + curl * .4, .55), (s, up + curl, .05))]); m += patch(leafquad(G, None, 'leafC', SKIN, both=L == 0), k).ry(a)
    return m
@shape('tomato')
def tomato(w, h, d, L, pid=None):
    a, b = q3(L, (36, 16), (20, 11), (11, 6))
    def f(A, F, G): y = -np.cos(F); lob = 1 + .025 * np.cos(6 * A + .5) * sstep(-.2, 1, y) + .012 * np.sin(3 * A); r = np.sin(F) ** .84 * lob; yy = y * h * .48 - .15 * h * np.exp(-(r / .24) ** 2) * (y > 0) + .05 * h * np.exp(-(r / .2) ** 2) * (y < 0); return np.stack([r * np.sin(A) * w / 2, yy, r * np.cos(A) * d / 2], -1) * (1 + nn(G * 3, 2.4, .03, 9))[..., None]
    m = ball(1, a, b, SKIN, f, 'tomato_pepper', LO); y = h * .335; m += calyx(5, 2.0, .3, 0, L, surf=lambda z: .48 * h * np.sqrt(np.maximum(1 - (z / (w / 2)) ** 2, 0)) - .15 * h * np.exp(-(z / (w / 2) / .24) ** 2) + .1 + .25 * (z > 1.5) * (z - 1.5)); m += stem([(0, y - .2, 0), (.05, y + .7, 0), (.3, y + 1.1, .1)], [.2, .16, .2], 'green', 6, L); return m
@shape('potato')
def potato(w, h, d, L, pid=None):
    a, b = q3(L, (30, 20), (20, 11), (11, 6)); return ball((w / 2, h / 2, d / 2), a, b, SKIN, lambda A, F, G: np.sign(G) * np.abs(G / V(w, h, d) * 2) ** .92 * V(w, h, d) / 2 * (1 + nn(G, 3.2, .22, 11) + nn(G, 1.2, .035, 12) - .05 * np.exp(-np.linalg.norm(G - V(w * .2, h * .4, d * .15), axis=-1) ** 2 / .25))[..., None], 'potato_sweet', LO)
@shape('sweetpotato')
def sweetpotato(w, h, d, L, pid=None):
    a, b = q3(L, (28, 24), (20, 11), (11, 6))
    def f(A, F, G): t = -np.cos(F); r = np.sin(F) ** 1.15 * (1 + .06 * np.cos(3 * A + t * 3)); P = np.stack([r * np.sin(A) * w / 2, t * d / 2, r * np.cos(A) * h / 2], -1); P = P * (1 + nn(P, 2.6, .2, 14) + nn(P, .9, .03, 3))[..., None]; P[..., 0] += .5 * np.sin(t * 2.4); return P
    return ball(1, a, b, SKIN, f, 'potato_sweet', HI).rx(90)
@shape('onion')
def onion(w, h, d, L, pid=None):
    a, b = q3(L, (24, 18), (20, 11), (11, 6))
    def f(A, F, G): t = -np.cos(F); r = np.sin(F) ** .9; y = t * .4 * h; k = sstep(.8, 1, t); r = np.maximum(r, k * .09 * (1 + .3 * np.cos(4 * A))); y = y + k * h * .12; return np.stack([r * np.sin(A) * w / 2, y, r * np.cos(A) * d / 2], -1) * (1 + nn(G * 3, 3, .03, 15))[..., None]
    m = ball(1, a, b, SKIN, f, 'onion_garlic', LO)
    if L == 0: g = rng(3); m += merge(*[stem([(0, -h * .39, 0), (g.normal() * .4, -h * .42 - .1, g.normal() * .4), (g.normal() * .8, -h * .43 - .15, g.normal() * .8)], [.05, .04, .02], 'root', 3, 0, None) for _ in range(12)])
    return m
@shape('garlic')
def garlic(w, h, d, L, pid=None):
    a, b = q3(L, (30, 14), (20, 11), (11, 6))
    def f(A, F, G): t = -np.cos(F); lob = 1 - .13 * np.abs(np.cos(4 * A)) ** 6 * np.sin(F); r = np.sin(F) ** .8 * lob * (1 - .1 * t); k = sstep(.72, 1, t); y = t * h * .36 + k * h * .24; r = np.maximum(r * (1 - k * .5), k * .12); return np.stack([r * np.sin(A) * w / 2, y, r * np.cos(A) * d / 2], -1)
    m = ball(1, a, b, SKIN, f, 'onion_garlic', HI)
    if L == 0: m += patch(lathe([(0, 0), (.7, 0), (.6, .2), (0, .3)], 9, SKIN).mv(0, -h * .37, 0), 'root')
    return m
def carrot1(l, r, L, seed=0, lay=True):
    g = rng(seed); n, s = q3(L, (13, 12), (5, 6), (3, 4)); t = np.linspace(0, 1, n + 1); rr_ = r * np.where(t < .06, .72 + 4.6 * t, 1) * (1 - t ** 1.7 * .82) ** 1. * (1 + .02 * np.sin(t * 40 + seed)); rr_[-1] = .08; P = np.stack([.25 * np.sin(t * 3 + seed), .1 * np.cos(t * 4 + seed), (t - .5) * l], 1); return sweep(P, rr_, s, SKIN, 'flat', lay='carrot_cucumber', uvk=LO, crease=70)
@shape('carrot')
def carrot(w, h, d, L, pid=None):
    m = M(); L0 = d * .82
    for i, (x, y, a, s) in enumerate(((-2.9, 1.2, -3, 1), (0, 1.25, 1, .95), (2.9, 1.2, 3.5, 1.02), (-1.45, 3.4, -1.5, .93), (1.5, 3.45, 2, .97))[:5 if L < 2 else 3]):
        m += carrot1(L0 * s, 1.5, L, i).ry(a * 1.2).mv(x, y, d * .09)
        if L < 2:
            for k in range(q3(L, 4, 1, 0)): q = k * 1.6 + i; m += stem([(x + .3 * cos(q), y + .3 * sin(q), -d * .31), (x * .75 + .5 * cos(q), y + .35 + .5 * sin(q), -d * .4), (x * .7 + .9 * cos(q), y + .5 + .6 * sin(q), -d * .5)], [.2, .16, .13], 'green', 5, L)
    if L == 0: p, _ = rr(7.4, 4.6, 2, 5); m += sweep(np.stack([p[:-1, 0], p[:-1, 1] + 2.35, np.full(len(p) - 1, -d * .37)], 1), (.14, .3), 6, C2, closed=True) if False else M()
    return m
def bumps(p, C, r, k): d = 1e9; D = np.stack([np.linalg.norm(p - V(*c), axis=-1) - q for c, q in zip(C, r)]); return -k * np.log(np.exp(-D / k).sum(0) + 1e-30)
@shape('broccoli', hero=1)
def broccoli(w, h, d, L, pid=None):
    g = rng(12); C = []; r = []; n = 19 if L < 2 else 7
    for i in range(n): u = (i + .5) / n; a = i * 2.39996; t = np.sqrt(u) * 1.42; q = .19 * w * (1 - .1 * u); C.append((sin(t) * cos(a) * w * .335, h * .6 + cos(t) * h * .235, sin(t) * sin(a) * d * .335)); r.append(q * (.9 + g.random() * .22))
    C = np.array(C); r = np.array(r)
    if L == 2: m = ball((w / 2, h * .28, d / 2), 8, 4, SKIN, lay='broccoli', uvk=(.1, .6)).mv(0, h * .7, 0); return m + 0 if False else merge(m, lathe([(0, 0), (w * .13, 0), (w * .2, h * .6)], 5, SKIN, lay='broccoli', uvk=(.80, .995)))
    def f(p): D = bumps(p, C, r, .16); return D - .34 * np.abs(vnoise(p / .95, 3)) - .13 * np.abs(vnoise(p / .42, 4)) + .1
    
    def uvf(P): q = P - V(0, h * .56, 0); r = np.linalg.norm(q, axis=1) + 1e-6; t = np.arccos(np.clip(q[:, 1] / r, -1, 1)); a = np.arctan2(q[:, 2], q[:, 0]); k = .375 / 2.3; return np.stack([.5 + k * t * np.cos(a), .39 + k * t * np.sin(a)], 1)
    m = solid(f, (-w * .56, h * .42, -d * .56), (w * .56, h * 1.05, d * .56), q3(L, .22, .4, .5), q3(L, 1750, 110, 40), SKIN, 'broccoli', uvf=uvf); 
    s = q3(L, 12, 6, 4); m += lathe(fil([(0, 0), (1.75, 0, .2), (1.6, h * .2), (1.9, h * .4)], 1), s, SKIN, lay='broccoli', uvk=(.80, .995), crease=60)
    for i in range(q3(L, 11, 4, 0)): c = C[(i * 1 + 5) % n] if L == 0 else C[i * 4 + 3]; m += sweep(spline([(c[0] * .1, h * .2 + (i % 3) * .5, c[2] * .1), (c[0] * .45, h * .38, c[2] * .45), (c[0] * .92, c[1] - .4, c[2] * .92)], q3(L, 4, 2, 1)), [1.15, .9, .75, .72, .85] if L == 0 else [1.1, .8, .8], q3(L, 7, 4, 3), SKIN, None, lay='broccoli', uvk=(.80, .995), crease=70)
    return m
@shape('lettuce', hero=1, lim2=160)
def lettuce(w, h, d, L, pid=None):
    m = M(); g = rng(4); n = q3(L, 17, 7, 4); nx, ny = q3(L, (4, 6), (2, 3), (1, 2))
    for i in range(n):
        u = i / n; inner = 1 - u; a = i * 137.5; hh = h * (.72 + .28 * inner if False else .98 - .22 * u + g.normal() * .02); ww = w * (.56 + .34 * u); R0 = .8 + 1.3 * u; R1 = w * (.12 + .3 * u); t = np.linspace(0, 1, ny + 1); x = np.linspace(-1, 1, nx + 1); G = []
        for tt in t: 
            wd = ww * (.42 + .58 * sstep(0, .55, tt)) * (1 if tt < .95 else .8); r = lerp(R0, R1, sstep(0, .7, tt)) + (tt > .75) * (tt - .75) * w * .55 * u; cur = 1.15 - .45 * tt; q = x * cur; R = max(wd / 2 / 1.15, r * .5); wav = (.75 if L == 0 else .2) * np.abs(x) ** 2 * tt * np.sin(tt * 15 + x * 3 + i)
            G.append(np.stack([np.sin(q) * R, np.full(nx + 1, tt * hh) - .8 * np.abs(x) ** 2 * tt, r - R * (1 - np.cos(q)) * (.8) + wav], 1))
        o = 0 if u < .35 else .5; U = np.stack([np.repeat((o + .25 + x * .235)[None], ny + 1, 0), np.repeat((.01 + t * .98)[:, None], nx + 1, 1)], 2); m += leafquad(np.array(G), U, 'lettuce', both=L < 2, ao=np.repeat(.55 + .45 * t[:, None], nx + 1, 1).ravel()).ry(a)
    m += lathe([(0, 0), (1.7, .1), (1.9, 1.2), (1.2, 2.5)], q3(L, 10, 6, 4), SKIN, lay='lettuce', uvk=(.02, .1), crease=60); m.c[-1]['uv'][:, 0] = .25; return m
@shape('pepper')
def pepper(w, h, d, L, pid=None):
    a, b = q3(L, (32, 18), (20, 11), (11, 6))
    def f(A, F, G):
        y = -np.cos(F); k = np.abs(np.cos(2 * A + .3)) ** 1.3 if False else .5 + .5 * np.cos(4 * A); lob = .86 + .14 * k ** .55; t = (y + 1) / 2; r = np.sin(F) ** .62 * (.8 + .2 * sstep(0, .75, t)) * lerp(1, lob, .85); yy = y * h * .435; yy = yy - h * .11 * np.exp(-(r / .3) ** 2) * (y > 0) + h * .07 * np.exp(-(r / .22) ** 2) * (y < 0) - (1 - k) * .03 * h * (y > .3) + (1 - k) * .06 * h * (y < -.5); return np.stack([r * np.sin(A) * w / 2, yy - h * .06, r * np.cos(A) * d / 2], -1) * (1 + nn(G * 4, 3, .04, 21))[..., None]
    m = ball(1, a, b, SKIN, f, 'tomato_pepper', HI); y = h * .285
    if L < 2: s = q3(L, 12, 5, 4); m += patch(lathe([(1.25, y + .18), (.9, y + .42), (.42, y + .62), (.33, y + 1.1), (.4, y + 1.7), (.0, y + 1.72)], s, SKIN, crease=50).warp(lambda P: P + np.stack([.5 * np.clip(P[:, 1] - y - .7, 0, 9) ** 1.5, 0 * P[:, 0], 0 * P[:, 0]], 1)), 'green')
    return m
@shape('cucumber')
def cucumber(w, h, d, L, pid=None):
    a, b = q3(L, (18, 22), (8, 7), (6, 4))
    def f(A, F, G): t = -np.cos(F); e = np.clip(1 - np.abs(t) ** 7, 0, 1) ** .5; r = e * (1 + .035 * np.cos(6 * A)) * (1 - .06 * t); P = np.stack([r * np.sin(A) * w / 2, t * d / 2, r * np.cos(A) * h / 2], -1); P *= (1 + .05 * np.maximum(0, vnoise(P / .7, 5) - .35) + nn(P, 4, .06, 2))[..., None]; P[..., 0] += .35 * t * t; return P
    m = ball(1, a, b, SKIN, f, 'carrot_cucumber', HI).rx(90)
    if L == 0: m += stem([(.35, 0, -d / 2 + .1), (.4, .1, -d / 2 - .5)], [.3, .26], 'green', 7)
    return m
@shape('corn', hero=1)
def corn(w, h, d, L, pid=None):
    a, b = q3(L, (32, 26), (20, 11), (11, 6)); R = w * .4; l = d * .84; m = M(); rows = 14
    def f(A, F, G):
        t = 1 - F / pi * 1.; t = F / pi; e = np.clip(1 - np.abs(t * 2 - 1) ** 5, 0, 1) ** .5 * (1 - .2 * t); return np.stack([e * np.sin(A) * R, (t - .5) * l, e * np.cos(A) * R], -1)
    if L == 0:  # kernels: raised cells
        cols, kn = 32, 26; u = np.arange(cols + 1) / cols; A = (u - .25) * tau; G = []; 
        for j in range(kn + 1): t = j / kn; e = max(0, 1 - abs(t * 2 - 1) ** 5) ** .5 * (1 - .2 * t); k = 1 + .045 * np.where((np.arange(cols + 1) % 2) == 0, 1, -1) * (1 if j % 2 else .25) - (0 if j % 2 else .05); G.append(np.stack([np.sin(A) * R * e * k, np.full(cols + 1, (t - .5) * l), np.cos(A) * R * e * k], 1))
        G = np.array(G); U = np.stack(np.meshgrid(u, np.linspace(.004, .496, kn + 1)), 2); m += grid(M(), G, U, SKIN, lay='corn', crease=60)
    else: m += ball(1, a, b, SKIN, f, 'corn', LO)
    m.mv(0, d * .06, 0)
    for i in range(q3(L, 7, 4, 2)):  # husk, pulled half open
        an = i * 360 / q3(L, 7, 4, 2) * 1.0 + 12; n = q3(L, 6, 3, 2); t = np.linspace(0, 1, n + 1); ln = d * (.62 - .12 * (i % 3)); G = []; op = .25 + .5 * (i % 2)
        for tt in t: wd = 2.6 * (1 - tt ** 3) + .12; r = .8 + (R * 1.06 - .8) * sstep(0, .25, tt) + op * 2.2 * max(0, tt - .55) ** 1.5; x = V(-1, 0, 1) * wd / R / 1.5; G.append(np.stack([np.sin(x) * r, np.full(3, -d * .5 + 1.2 + tt * ln), np.cos(x) * r + V(0, .06, 0)], 1))
        m += leafquad(np.array(G), np.stack([np.repeat(V(.02, .25, .48)[None], n + 1, 0) + .5 * (i % 2), np.repeat((.51 + .47 * t)[:, None], 3, 1)], 2), 'corn', both=L == 0).ry(an)
    if L < 2: m += patch(lathe([(0, -d / 2), (.85, -d / 2), (.75, -d / 2 + 1.4), (1.1, -d / 2 + 2)], q3(L, 9, 5, 4), SKIN), 'pale')
    if L == 0:
        g = rng(5)
        for i in range(9): x, z = g.normal() * .5, g.normal() * .5; m += stem([(x * .5, d * .47, z * .5), (x, d * .5, z), (x * 2.2, d * .53, z * 2.2)], [.05, .045, .02], 'straw', 3, 0, None)
    return m.rx(90)
@shape('pumpkin', hero=1)
def pumpkin(w, h, d, L, pid=None):
    a, b = q3(L, (60, 16), (20, 7), (10, 4)); n = 10
    def f(A, F, G): y = -np.cos(F); k = np.abs(np.cos(n * A / 2 + .2 * np.sin(A * 3))); rib = 1 - .12 * (1 - k ** .55); r = np.sin(F) ** .72 * lerp(1, rib, np.sin(F) ** .4); yy = y * h * .4; yy = yy - h * .13 * np.exp(-(r / .3) ** 2) * (y > 0) + h * .07 * np.exp(-(r / .3) ** 2) * (y < 0); return np.stack([r * np.sin(A) * w / 2, yy, r * np.cos(A) * d / 2], -1) * (1 + nn(G * 12, 9, .06, 23))[..., None]
    m = ball(1, a, b, SKIN, f, 'pumpkin_melon', LO); y = h * .26; s = q3(L, 10, 5, 4); T = np.arange(s) / s * tau; sec = np.stack([np.cos(T), np.sin(T)], 1) * (1 + .16 * (np.arange(s) % 2)[:, None]); m += patch(sweep(spline([(0, y - .6, 0), (0, y + 1.2, 0), (.6, y + 3.2, .2), (1.9, y + 5, .4)], q3(L, 7, 3, 2)), np.interp(np.linspace(0, 1, q3(L, 8, 4, 3)), [0, .25, .7, 1], [2.3, 1.35, 1.0, 1.3]), s, SKIN, sec=sec, crease=45), 'pale'); return m
@shape('watermelon')
def watermelon(w, h, d, L, pid=None):
    a, b = q3(L, (30, 20), (20, 11), (11, 6)); m = ball(1, a, b, SKIN, lambda A, F, G: np.stack([np.sin(F) ** .9 * np.sin(A) * w / 2, -np.cos(F) * d / 2, np.sin(F) ** .9 * np.cos(A) * h / 2], -1) * (1 + nn(G * 12, 12, .04, 25))[..., None], 'pumpkin_melon', HI).rx(90)
    if L == 0: m += stem([(0, 0, -d / 2 + .1), (.2, .5, -d / 2 - .6)], [.4, .28], 'straw', 7)
    return m
@shape('pineapple', hero=1, lim2=160)
def pineapple(w, h, d, L, pid=None):
    hb = h * .56; a, b = q3(L, (32, 22), (20, 11), (11, 6)); u = np.arange(a + 1) / a; G = []; nd = 8
    for j in range(b + 1):
        t = j / b; e = max(.0, 1 - abs(t * 2 - 1) ** 3.6) ** .5 * .97 * (1.02 - .07 * t); e = max(e, .3 if t == 1 else 0); A = (u - .25) * tau; ph = np.arange(a + 1) * nd / a * 2 + (j % 2); k = (1 + .055 * (np.cos((u * nd * 2 + j / b * nd * 1.375) * tau / 2) * np.cos((u * nd * 2 - j / b * nd * 1.375) * tau / 2))) if L == 0 else np.ones(a + 1); G.append(np.stack([np.sin(A) * w / 2 * .95 * e * k, np.full(a + 1, t * hb), np.cos(A) * d / 2 * .95 * e * k], 1))
    m = grid(M(), np.array(G), np.stack(np.meshgrid(u, np.linspace(.004, .6, b + 1)), 2), SKIN, lay='pineapple', crease=75); g = rng(6)
    N = q3(L, 40, 22, 12)
    for i in range(N):
        s = i / N; an = i * 137.5; ln = h * (.18 + .3 * s if s < .4 else .46 - .1 * (s - .4)) * (.92 + .16 * g.random()); out = 1.15 - .95 * s; n = q3(L, 3, 2, 1); t = np.linspace(0, 1, n + 1); wd = 1.7 * (1.15 - .4 * s); r = 1.5 * (1 - s) + .2; P = [np.stack([V(-1, 0, 1) * wd / 2 * (1 - tt ** 1.6) + 0, np.full(3, hb - .6 + s * 1.8 + tt * ln * (1 - .35 * out * tt)) + V(.12, 0, .12), np.full(3, r + ln * out * .62 * tt ** 1.5) + V(.2, 0, .2) * (1 - tt)], 1)[:, :] for tt in t]; m += leafquad(np.array(P), np.stack([np.repeat(V(.05, .5, .95)[None], n + 1, 0), np.repeat((.62 + .37 * t)[:, None], 3, 1)], 2), 'pineapple', mat=SKIN, both=L < 2).ry(an)
    return m
def grape(r, L, u0=0):
    a, b = q3(L, (8, 6), (6, 4), (5, 3)); m = ball((r, r * 1.14, r), a, b, SKIN, None, 'grape_straw', LO); c = m.c[0]; c['uv'][:, 0] = c['uv'][:, 0] * .5 + u0; q = c['P'] / V(r, r * 1.14, r) ** 2; c['N'] = q / np.linalg.norm(q, axis=1, keepdims=True); return m
@shape('grapes', hero=1, lim0=4000)
def grapes(w, h, d, L, pid=None):
    g = rng(17); m = M(); r = 1.32 if L == 0 else 1.8; P = []; m += ball((w * .36, h * .3, d * .34), *q3(L, (12, 7), (8, 4), (6, 3)), SKIN, None, 'grape_straw', LO, ao=.35).mv(0, h * .42, 0)
    if L == 2: return ball((w / 2, h / 2, d / 2), 8, 4, SKIN, lambda A, F, G: G * (1 + .15 * vnoise(G / 2.4, 3))[..., None], 'grape_straw', LO).mv(0, h / 2, 0)
    for k in range(9000):
        q = g.normal(size=3); q /= np.linalg.norm(q); s = 1. if g.random() < .85 else .75; tp = 1 - .35 * max(0, q[0]); p = V(q[0] * (w / 2 - r), max(q[1] * (h - r * 1.0) * .62 + h * .36, r) if False else (q[1] * .5 + .5) * (h - 2 * r) + r, q[2] * (d / 2 - r) * tp) * V(s, 1, s)
        if q[1] < -.25 and L == 0 and g.random() < .7: continue
        if all(np.linalg.norm(p - o) > r * 1.5 for o in P): P.append(p)
        if len(P) > q3(L, 46, 9, 4): break
    for i, p in enumerate(P): m += grape(r * (.88 + .2 * g.random()), L, g.random()).rx(g.random() * 180).rz(g.random() * 180).mv(*p)
    if L == 0: m += stem(spline([(-w * .1, h * .7, 0), (-w * .3, h * .92, .3), (-w * .42, h * .97, 1.2), (-w * .47, h * .93, 2.6)], 7), [.2] * 7 + [.3], 'wood', 6); 
    if L == 0:
        for i in range(6): p = P[i * 3]; m += stem([(-w * .1 + i * .7, h * .6, 0), (p[0] * .7, p[1] * .9 + 1, p[2] * .7)], .1, 'green', 4, 0, None)
    return m
def strawb(L):
    a, b = q3(L, (12, 9), (10, 7), (6, 4)) if L < 3 else (5, 3); r, l = 1.45, 1.85
    def f(A, F, G): t = -np.cos(F); k = np.sin(F) ** .8 * (.72 + .3 * sstep(-1, .5, t)); return np.stack([k * np.sin(A) * r, t * l, k * np.cos(A) * r], -1) * (1 + .04 * vnoise(G * 2, 3))[..., None]
    m = ball(1, a, b, SKIN, f, 'grape_straw', HI); m += calyx(6, 1.25, .28, .1, 0 if L < 2 else 2, curl=.2).mv(0, l * .9, 0) if L < 2 else M(); return m
def mushroomcap(r, L):
    s = q3(L, 16, 8, 4)
    if L: return lathe([(r * .36, 0), (r * .38, r * .72), (r, r * .85), (r * .8, r * 1.4), (0, r * 1.6)] if L == 1 else [(r * .3, 0), (r, r * .85), (0, r * 1.6)], s, SKIN, lay='banana_mushroom', uvk=HI, crease=60)
    p = fil([(0, 0), (r * .36, 0, .1), (r * .32, r * .6), (r * .4, r * .75), (r * .8, r * .62), (r * .98, r * .72, .15), (r, r * .95, .3), (r * .82, r * 1.35, .5), (r * .4, r * 1.55, .5), (0, r * 1.6)], q3(L, 2, 1, 0)); return lathe(p, s, SKIN, lay='banana_mushroom', uvk=HI, crease=60)
def banana1(P, r, L, seed):
    n, s = q3(L, (12, 10), (4, 5), (3, 4)); C_ = spline(P, n); t = np.linspace(0, 1, n + 1); R = r * np.interp(t, [0, .1, .2, .5, .86, .95, 1], [.36, .42, .8, 1, .74, .36, .26]); T = np.arange(s) / s * tau; sec = np.stack([np.cos(T), np.sin(T)], 1) * (1 + .055 * np.cos(5 * T))[:, None]; m = sweep(C_, R, s, SKIN, 'flat', sec=sec, lay='banana_mushroom', uvk=LO, up=(0, 1, 0), crease=70); return m
@shape('banana', hero=1, lim2=160)
def banana(w, h, d, L, pid=None):
    m = M(); N = q3(L, 6, 5, 4)
    for i in range(N):
        s = (i - (N - 1) / 2) / ((N - 1) / 2); z0 = -d * .42; x = s * w * .42; j = (i % 2) * .7; P = [(s * 1.4, h * .72, z0 + .1), (s * 2.5, h * .82 + j * .2, z0 + 1.6), (x * .62, h * .86 + j, z0 + d * .3), (x * .92, h * .7 + j, z0 + d * .56), (x * 1.06, h * .36 + j * .5, z0 + d * .78), (x * 1.06, h * .12, z0 + d * .9)]; m += banana1(P, 1.75, L, i)
    if L < 2: m += patch(gbox(3.8, 1.5, 1.8, .5, (3, 1, 1), 2 if L == 0 else 1, mats=dict.fromkeys(('front', 'back', 'left', 'right', 'top', 'bottom'), SKIN), lay='leafC', f=lambda G: G + .12 * vnoise(G, 3)[..., None]).mv(0, h * .63, -d * .43), 'wood')
    return m
@shape('herbpot', 'wrap', lim0=2400, lim1=460, lim2=160)
def herbpot(w, h, d, L, pid=None):
    r = w * .36; hp = h * .36; s = q3(L, 26, 18, 10); m = lathe(fil([(0, .1), (r * .72, 0, .1), (r * .74, .1), (lerp(r * .74, r * .97, .1), h * .03), (r * .95, h * .32), (r * .96, h * .325), (r * 1.06, h * .33, .08), (r * 1.06, hp, .1), (r * .97, hp), (r * .9, hp - 1)], 1), s, C1, label=(h * .03, h * .32), crease=45); m += lumps(r * .92, r * .92, hp - .8, .25, .9, SOIL, L, 3, part=0); g = rng(21)
    N = q3(L, 9, 5, 0)
    for i in range(N):
        a = i * 2.4; q = sqrt((i + .5) / N); x, z = cos(a) * q * r * .75, sin(a) * q * r * .75; tx, tz = cos(a) * q * w * .34, sin(a) * q * w * .34; tp = h * (.97 - .22 * q) - g.random() * 1.; m += stem([(x, hp - .8, z), (lerp(x, tx, .5), (hp + tp) / 2, lerp(z, tz, .5)), (tx, tp - .5, tz)], [.16, .13, .1], 'green', 5, L)
        for k in range(q3(L, 4, 2, 0)): t = 1 - k * .24; y = lerp(hp, tp, t); cx, cz = lerp(x, tx, t), lerp(z, tz, t); sz = (1.9 + 2.2 * (k > 0) + .4 * g.random()) * (1 if L == 0 else 1.5); 
        for k in range(q3(L, 4, 2, 0)):
            t = 1 - k * .23; y = lerp(hp, tp, t); cx, cz = lerp(x, tx, t), lerp(z, tz, t); sz = q3(L, 1, 1.5, 1) * (2. + 1.6 * min(k, 1) + .5 * g.random())
            for o in range(2): m += basil(sz, L).rx(-18 - 25 * (k == 0) + g.normal() * 10).ry(math.degrees(a) + 90 * (k % 2) + 180 * o + g.normal() * 14).mv(cx, y, cz)
    if L == 2: m += leafquad(np.array([[(-w / 2, hp, 0), (w / 2, hp, 0)], [(-w / 2, h, 0), (w / 2, h, 0)]]), np.array([[(.52, .52), (.98, .52)], [(.52, .98), (.98, .98)]]), 'leafA'); c = m.copy(); m += leafquad(np.array([[(0, hp, -d / 2), (0, hp, d / 2)], [(0, h, -d / 2), (0, h, d / 2)]]), np.array([[(.52, .52), (.98, .52)], [(.52, .98), (.98, .98)]]), 'leafA')
    return m
def leafgrid(l, w, uv, lay, L, arch=.25, cup=.12, wav=0, both=True, n=None):
    """a leaf lying along +z from the origin, stem end first. uv (u0, v0, u1, v1)"""
    ny = n or q3(L, 3, 2, 1); nx = 2 if L == 0 else 1; t = np.linspace(0, 1, ny + 1); x = np.linspace(-1, 1, nx + 1); X, T = np.meshgrid(x, t); Y = arch * l * (T - T ** 2 * 1.35) + cup * w * np.abs(X) + wav * np.sin(T * 9 + X * 3) * np.abs(X); u0, v0, u1, v1 = uv; return leafquad(np.stack([X * w / 2, Y, T * l], 2), np.stack([u0 + (u1 - u0) * (X + 1) / 2, v0 + (v1 - v0) * T], 2), lay, both=both)
def basil(l, L): return leafgrid(l, l * .72, (.51, .51, .99, .99), 'leafA', L, .3, .14, n=2 if L == 0 else 1)
