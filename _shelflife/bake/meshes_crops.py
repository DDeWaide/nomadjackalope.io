"""Plants in three ages: sprout, half grown, bearing. Leaves are cut out of leafA/B/C."""
from meshes_parts import *
from meshes_produce import patch, stem as stem_, leafgrid, calyx, LO, HI
def stem(P, r, k='wood', seg=6, L=0, caps='flat'):
    """far away only the main stems stay, as three-sided rods"""
    if L < 2: return stem_(P, r, k, seg, L, caps)
    if caps is None: return M()
    P = np.asarray(P, float); r = np.broadcast_to(np.asarray(r, float), len(P)); return patch(sweep(P[[0, -1]], [r[0] * 1.3, max(r[-1], .15) * 1.3], 3, SKIN, None, crease=80), k)
TOM, BEAN, SQUASH, BASIL = (.01, .01, .49, .49), (.51, .01, .99, .49), (.01, .51, .49, .99), (.51, .51, .99, .99)
CARR, RAD, LOOSE, OAK = (.01, .01, .49, .49), (.51, .01, .99, .49), (.01, .51, .49, .99), (.51, .51, .99, .99)
BLADE, ONBL, PETAL, FACE, STRAW, BLOSS = (.01, .08, .24, .49), (.26, .08, .49, .49), (.51, .08, .99, .49), (.01, .51, .49, .99), (.51, .51, .74, .99), (.76, .51, .99, .99)
def lf(l, w, uv, lay, L, el, az, p, **kw): return leafgrid(l, w, uv, lay, L, **kw).mv(0, 0, -.045 * l).rx(-el).ry(az).mv(*p)
def cot(L, s=1.2, y=2., k='green'):
    """seed leaves on a thread of a stem"""
    m = stem([(0, 0, 0), (.1, y * .6, 0), (0, y, 0)], [.085, .075, .07], k, 4, L)
    for a in (0, 180): m += lf(s, s * .55, BASIL, 'leafA', 1, 25, a, (0, y, 0), arch=.2)
    return m
def droop(l, w, uv, lay, L, az, p, el=60, bend=1.6, n=None):
    """long blade that rises and falls over"""
    n = n or q3(L, 5, 3, 1); t = np.linspace(0, 1, n + 1); e = math.radians(el); P = [V(0, 0, 0)]
    for i in range(n): a = e - bend * (t[i] + .5 / n) ** 1.3; P.append(P[-1] + V(0, sin(a), cos(a)) * l / n)
    P = np.array(P); u0, v0, u1, v1 = uv; wd = w / 2 * (1 - .15 * t); e_ = .12 * w if L == 0 else 0; col = [np.stack([-wd, P[:, 1] + e_, P[:, 2]], 1), np.stack([wd, P[:, 1] + e_, P[:, 2]], 1)]; G = np.stack([col[0], P, col[1]] if L == 0 else col, 1); us = np.linspace(u0, u1, G.shape[1]); U = np.stack([np.repeat(us[None], n + 1, 0), np.repeat((v0 + (v1 - v0) * t)[:, None], G.shape[1], 1)], 2); return leafquad(G, U, lay).ry(az).mv(*p)
def fruit(r, l, lay, uvk, L): a, b = q3(L, (9, 6), (7, 5), (5, 3)); return ball((r, l, r), a, b, SKIN, None, lay, uvk)
def crop(name, st, L):
    m = M(); g = rng(sum(map(ord, name)) + st); rad_ = math.radians
    if name == 'tomato':
        if st == 0: m = cot(L, 1.6, 2.8); m += lf(2.4, 1.6, TOM, 'leafA', L, 50, 80, (0, 2.8, 0)); m += lf(2.2, 1.5, TOM, 'leafA', L, 55, 260, (0, 2.8, 0)); return m
        H = (0, 32, 85)[st]; n = (0, 8, q3(L, 24, 15, 9))[st]; m += stem(spline([(0, 0, 0), (1, H * .35, .5), (-.8, H * .7, .3), (0, H, 0)], q3(L, 8, 4, 2)), np.linspace(.75, .3, q3(L, 9, 5, 3)) * (1 if st == 2 else .7), 'green', 6, L)
        for i in range(n): t = (i + 1) / n; y = H * (.12 + .86 * t); l = (14 if st == 1 else 24) * (1.05 - .5 * t); m += lf(l * (1 - .15 * (i % 2)), l * .85, TOM, 'leafA', L if st < 2 else max(L, 1), 34 - 25 * (1 - t), i * 137, (.4 * sin(i), y, .4 * cos(i)), arch=.22, n=(2 if st == 2 else 3) if L == 0 else None)
        if st == 2:
            for i in range(q3(L, 7, 5, 3)):
                a = i * 2.2; y = H * (.24 + .08 * i); R = 6 + (i % 2) * 2; k = .75 + .25 * ((i * 7) % 5) / 4; p = V(sin(a) * R, y - 4, cos(a) * R); m += stem([(0, y, 0), (p[0] * .7, y + .4, p[2] * .7), (p[0], p[1] + 2.2, p[2])], .18, 'green', 4, L, None); m += fruit(3.1 * k, 2.7 * k, 'tomato_pepper', LO, L).mv(*p)
                if L == 0: m += calyx(5, 1.7, .32, .1, 1).mv(p[0], p[1] + 2.5 * k, p[2])
        return m
    if name == 'lettuce':
        if st == 0: m = cot(L, 1.3, 1.2, 'pale'); m += lf(2.2, 1.5, LOOSE, 'leafB', L, 50, 90, (0, 1, 0)); m += lf(2, 1.4, LOOSE, 'leafB', L, 50, 270, (0, 1, 0)); return m
        n = (0, 9, 20)[st]; R = (0, 11, 17)[st]
        for i in range(n): u = i / n; l = R * (1.02 - .42 * u); m += lf(l, l * .85, LOOSE, 'leafB', L, 16 + 62 * u, i * 137.5, (0, .4 + u * 1.5, 0), arch=.2 + .15 * u, cup=.18, wav=.6 if L == 0 else 0, n=q3(L, 3, 2, 1))
        return m
    if name == 'bean':
        if st == 0: m = cot(L, 1.9, 3.6, 'pale'); m += lf(3, 2.6, BEAN, 'leafA', L, 20, 90, (0, 3.6, 0)); m += lf(3, 2.6, BEAN, 'leafA', L, 20, 270, (0, 3.6, 0)); return m
        H = (0, 18, 40)[st]; n = (0, 5, 11)[st]; m += stem([(0, 0, 0), (.4, H * .5, 0), (0, H, .2)], [.4, .3, .2], 'green', 5, L)
        for i in range(n):
            t = (i + 1) / n; y = H * (.2 + .75 * t); a = i * 137.; r = H * .22 * (1.1 - .5 * t); p = V(sin(rad_(a)) * r, y + r * .5, cos(rad_(a)) * r); m += stem([(0, y - 1, 0), p], .13, 'green', 3, L, None); l = (8 if st == 1 else 10.5) * (1.05 - .3 * t)
            for da in (0, 95, -95): m += lf(l, l * .78, BEAN, 'leafA', 1, 5, a + da, tuple(p), arch=.18, n=2 if L == 0 else 1)
        if st == 2:
            for i in range(q3(L, 10, 6, 3)): a = i * 2.; y = H * (.3 + .05 * i); r = 5 + (i % 3) * 1.4; P = spline([(sin(a) * r * .5, y + 2, cos(a) * r * .5), (sin(a) * r, y - 1.5, cos(a) * r), (sin(a) * r * 1.1, y - 6, cos(a) * r * 1.1), (sin(a) * r, y - 10, cos(a) * r)], q3(L, 5, 3, 1)); m += patch(sweep(P, np.interp(np.linspace(0, 1, len(P)), [0, .15, .85, 1], [.15, .5, .45, .08]), q3(L, 5, 4, 3), SKIN, crease=70), 'pale')
        return m
    if name == 'carrot':
        if st == 0:
            m = stem([(0, 0, 0), (0, 1.6, 0)], .07, 'green', 4, L)
            for a in (10, 130, 250): m += lf(3.2, 1.4, CARR, 'leafB', 1, 62, a, (0, 1.4, 0), arch=.1)
            return m
        n = (0, 8, 16)[st]; l = (0, 16, 30)[st]
        for i in range(n): m += droop(l * (.8 + .25 * g.random()), l * .42, CARR, 'leafB', L, i * 137.5, (0, .5, 0), 82 - 34 * (i / n), .9, n=q3(L, 4, 2, 1))
        if st == 2: m += lathe(fil([(1.4, -.6), (1.75, .4, .3), (1.5, 1.6, .4), (.5, 1.9), (0, 1.9)], 2), q3(L, 14, 7, 4), SKIN, lay='carrot_cucumber', uvk=(.12, .02), crease=60)
        return m
    if name == 'squash':
        if st == 0: m = cot(L, 3., 2.6, 'pale'); m += lf(3.2, 3, SQUASH, 'leafA', L, 60, 90, (0, 2.6, 0)); return m
        n = (0, 6, 12)[st]; R = (0, 13, 30)[st]
        for i in range(n): a = i * 137.5; q = rad_(a); u = i / n; r = R * (.4 + .5 * (1 - u)); y = R * (.5 + .7 * u); m += stem([(0, .5, 0), (sin(q) * r * .4, y * .62, cos(q) * r * .4), (sin(q) * r, y, cos(q) * r)], [.75, .6, .42] if st == 2 else [.4, .35, .25], 'green', 5, L, None); l = (13 if st == 1 else 25) * (1 - .25 * u); m += lf(l, l * .98, SQUASH, 'leafA', L, -4 - 8 * (1 - u), a, (sin(q) * r * .72, y + .4, cos(q) * r * .72), arch=.16, cup=.16, n=q3(L, 3, 2, 1))
        if st == 2:
            for i in range(3 if L < 2 else 2):
                a = 50 + i * 125; m += ball((2.5, 9, 2.5), *q3(L, (10, 8), (7, 5), (5, 3)), SKIN, lambda A, F, G: G * np.stack([1 + .12 * np.cos(F) + .03 * np.cos(6 * A), 1 + 0 * A, 1 + .12 * np.cos(F) + .03 * np.cos(6 * A)], -1), 'carrot_cucumber', HI).rx(84).mv(0, 2.6, 19).ry(a); m += stem([(0, 1, 0), (sin(rad_(a)) * 6, 5, cos(rad_(a)) * 6), (sin(rad_(a)) * 11, 3, cos(rad_(a)) * 11)], .5, 'green', 5, L, None)
                if i < 2: m += lf(6, 6, BLOSS, 'leafC', 1, 25, a, (sin(rad_(a)) * 27, 3.2, cos(rad_(a)) * 27))
        return m
    if name == 'radish':
        if st == 0: return cot(L, 1.5, 1.8, 'red')
        n = (0, 5, 9)[st]; l = (0, 9, 17)[st]
        for i in range(n): m += droop(l * (.85 + .2 * g.random()), l * .4, RAD, 'leafB', L, i * 137.5, (0, .8 if st == 1 else 1.6, 0), 74 - 26 * i / n, 1.0, n=q3(L, 4, 2, 1))
        if st == 2: m += patch(ball((1.75, 1.6, 1.75), *q3(L, (14, 8), (8, 5), (5, 3)), SKIN).mv(0, .9, 0), 'red')
        return m
    if name == 'potato':
        if st == 0:
            m = stem([(0, 0, 0), (.2, 3, 0)], .3, 'green', 5, L)
            for i in range(4): m += lf(3.2, 2.2, TOM, 'leafA', L, 45, i * 95, (.2, 2.6, 0))
            return m
        N = (0, 3, 5)[st]; H = (0, 20, 42)[st]; nn_ = q3(L, 5, 3, 2) if st == 2 else 4
        for s in range(N):
            a = s * tau / N + .4; X, Z = sin(a) * H * .22, cos(a) * H * .22; m += stem([(X * .2, 0, Z * .2), (X * .6, H * .5, Z * .6), (X, H * .9, Z)], [.34, .28, .18], 'green', 5, L)
            for i in range(nn_): t = .3 + .7 * i / (nn_ - 1); l = H * .42 * (1.05 - .35 * t); m += lf(l, l * .8, TOM, 'leafA', 1, 24, i * 137 + s * 60, (X * t, H * .9 * t, Z * t), arch=.2, n=2 if L == 0 else 1)
        if st == 2:
            for i in range(q3(L, 3, 2, 1)): a = i * 2.1; m += ball((3, 2.4, 3.6), *q3(L, (10, 6), (6, 4), (5, 3)), SKIN, lambda A, F, G: G * (1 + .1 * vnoise(G / 2 + i * 5, 3))[..., None], 'potato_sweet', LO).mv(sin(a) * 6, .4, cos(a) * 6)
        return m
    if name == 'herb':
        if st == 0: return cot(L, 1.1, 1.5)
        H = (0, 14, 30)[st]; N = (0, 3, 7)[st]; K = 3 if st == 1 else 4
        for s in range(N):
            a = s * 2.4; r = H * .2 * sqrt((s + .4) / N); X, Z = sin(a) * r, cos(a) * r; h = H * (1 - .25 * s / N); m += stem([(X * .3, 0, Z * .3), (X * .8, h * .5, Z * .8), (X * 1.3, h, Z * 1.3)], [.25, .2, .14], 'green', 4, L)
            for k in range(K):
                t = 1 - k * .22; l = H * (.13 + .05 * min(k, 2)) * (1.2 if L else 1)
                for o in range(2): m += lf(l, l * .7, BASIL, 'leafA', 1, 25 + 25 * (k == 0), k * 90 + 180 * o + s * 50, (X * lerp(.3, 1.3, t), h * t, Z * lerp(.3, 1.3, t)), arch=.3, n=2 if L == 0 and k < 2 else 1)
        return m
    if name == 'corn':
        if st == 0:
            for i in range(3): m += droop(6 - i, 1.1, BLADE, 'leafC', L, i * 150, (0, 0, 0), 82, .8, n=q3(L, 3, 2, 1))
            return m
        H = (0, 55, 185)[st]; n = (0, 6, 11)[st]; m += stem([(0, 0, 0), (.4, H * .5, .2), (0, H * (.8 if st == 1 else .93), 0)], [1.3, 1., .5] if st == 2 else [.8, .6, .3], 'green', 7, L)
        for i in range(n): t = i / n; m += droop((38 if st == 1 else 72) * (.75 + .4 * sin(pi * (t * .8 + .15))), 5 if st == 1 else 8.5, BLADE, 'leafC', L, (i % 2) * 180 + g.normal() * 22, (0, H * (.06 + .74 * t), 0), 66, 1.9, n=q3(L, 6, 4, 2))
        if st == 2:
            for q, y in ((40, .42), (215, .5)):
                m += lathe(fil([(.8, 0), (2.3, 3, 1.5), (2.6, 10, 5), (1.6, 18, 3), (.4, 21)], q3(L, 2, 1, 0)), q3(L, 10, 6, 4), SKIN, lay='corn', uvk=(.52, .97), crease=70).rx(18).mv(0, 0, 1.2).ry(q).mv(0, H * y, 0)
                if L == 0: m += patch(merge(*[sweep([(0, 20.5, 0), (cos(k) * .8, 23, sin(k) * .8), (cos(k) * 2, 23.5 - k * .2, sin(k) * 2)], .14, 3, SKIN, None) for k in range(5)]), 'straw').rx(18).mv(0, 0, 1.2).ry(q).mv(0, H * y, 0)
            for i in range(q3(L, 9, 5, 3)): a = i * 2.4; m += stem([(0, H * .92, 0), (sin(a) * 3, H * .97, cos(a) * 3), (sin(a) * (3 + i), H * (.99 + .01 * (i == 0)), cos(a) * (3 + i))], [.3, .35, .12], 'straw', 4, min(L, 1), None)
        return m
    if name == 'berry':
        if st == 0:
            m = cot(L, 1., 1.)
            for i in range(3): m += lf(1.7, 1.5, STRAW, 'leafC', 1, 40, i * 120, (0, 1, 0))
            return m
        from meshes_produce import strawb
        n = (0, 6, 12)[st]; R = (0, 8, 14)[st]
        for i in range(n):
            a = i * 137.5; q = rad_(a); u = i / n; r = R * (.75 - .45 * u); y = R * (.35 + .4 * u); p = (sin(q) * r, y, cos(q) * r); m += stem([(0, .3, 0), (p[0] * .5, y * .8, p[2] * .5), p], .16, 'green', 4, L, None); l = R * .42
            for da in (0, 100, -100): m += lf(l, l * .9, STRAW, 'leafC', 1, 4, a + da, p, arch=.2, n=2 if L == 0 else 1)
        if st == 2:
            for i in range(q3(L, 7, 5, 3)): q = rad_(i * 51 + 20); p = V(sin(q) * R * .85, 1.7, cos(q) * R * .85); m += stem([(0, .5, 0), (p[0] * .6, 5, p[2] * .6), (p[0], 3.3, p[2])], .1, 'green', 3, L, None); m += strawb(q3(L, 2, 3, 3)).sc(.85).rz(g.normal() * 20).mv(*p)
        return m
    if name == 'onion':
        if st == 0:
            for i in range(2): m += droop(5, .5, ONBL, 'leafC', L, i * 180, (0, 0, 0), 84, .5, n=q3(L, 3, 2, 1))
            return m
        n = (0, 5, 9)[st]; l = (0, 20, 42)[st]
        for i in range(n):
            a = i * 2.4; e = 1.45 - .5 * i / n; t = np.linspace(0, 1, q3(L, 6, 4, 2)); bend = .9 * (i % 3) / 2; ln = l * (.8 + .25 * g.random()); P = [V(0, 0, 0)]
            for k in range(len(t) - 1): b = e - bend * t[k + 1] ** 2 * 1.4; P.append(P[-1] + V(cos(b) * sin(a), sin(b), cos(b) * cos(a)) * ln / (len(t) - 1))
            m += patch(sweep(np.array(P) + V(0, 1 if st == 1 else 5, 0), (.35 if st == 1 else .75) * np.interp(t, [0, .25, .9, 1], [.7, 1, .4, .05]), q3(L, 6, 4, 3), SKIN, None, crease=80), 'green')
        if st == 2: m += ball((3.6, 3.9, 3.6), *q3(L, (16, 10), (9, 6), (6, 4)), SKIN, lambda A, F, G: np.where((-np.cos(F) > .8)[..., None], G * V(.7, 1.25, .7), G), 'onion_garlic', LO).mv(0, 1.9, 0)
        else: m += stem([(0, 0, 0), (0, 2.5, 0)], [.7, .5], 'pale', 7, L)
        return m
    if name == 'mushroom':
        from meshes_produce import mushroomcap
        N = q3(L, (7, 9, 13), (6, 7, 9), (3, 4, 5))[st]; S = (.35, 1.1, 2.3)[st]; R = (3, 5, 8)[st]
        for i in range(N): a = i * 2.4; q = sqrt((i + .3) / N) * R; k = mushroomcap(S * (.65 + .5 * g.random()), q3(L, 1 if st < 2 else 1, 1, 2)); k.c[0]['P'][:, 1] *= 1.25; m += k.rx(12 * cos(a) * (q / R)).rz(-12 * sin(a) * (q / R)).mv(sin(a) * q, 0, cos(a) * q)
        m += lumps(R * 1.25, R * 1.25, -.1, .35, 1.4, WHITE, 0, 4, part=0, n=q3(L, 7, 4, 2), lay='grain', sag=.3); return m
    if name == 'sunflower':
        if st == 0: m = cot(L, 2.4, 3.2, 'pale'); m += lf(2.6, 1.6, BEAN, 'leafA', L, 60, 90, (0, 3.2, 0)); return m
        H = (0, 45, 150)[st]; n = (0, 7, 11)[st]; m += stem(spline([(0, 0, 0), (.8, H * .4, 0), (0, H * .8, 0), (0, H * .965, 2.5)], q3(L, 7, 4, 2)), np.linspace(1.25, .7, q3(L, 8, 5, 3)) * (1 if st == 2 else .55), 'green', 7, L)
        for i in range(n): t = (i + .6) / n; l = (15 if st == 1 else 25) * (.7 + .5 * sin(pi * t)); m += lf(l, l * .82, BEAN, 'leafA', L, 12, i * 137.5, (0, H * (.08 + .8 * t), 0), arch=.1, cup=.12, n=q3(L, 3, 2, 1))
        if st == 2:
            f = leafquad(np.array([[(-14, -14, .6), (0, -14, 0), (14, -14, .6)], [(-14, 0, 0), (0, 0, 1.6), (14, 0, 0)], [(-14, 14, .6), (0, 14, 0), (14, 14, .6)]], float), np.stack(np.meshgrid(np.linspace(FACE[0], FACE[2], 3), np.linspace(FACE[1], FACE[3], 3)), 2), 'leafC'); N = q3(L, 17, 8, 0)
            for i in range(N): f += leafgrid(8.5, 3.6, PETAL, 'leafC', 1, .12, .1, n=2 if L == 0 else 1).rx(-14 + 10 * (i % 2)).mv(0, .4, 6.4).ry(i * 360 / N).rx(90).mv(0, 0, .2)
            f += patch(lathe([(0, -1.6), (4, -1.4), (7, .1)], q3(L, 14, 8, 5), SKIN).rx(90), 'green'); m += f.rx(16).mv(0, H * .965, 4)
        else: m += patch(ball((2.4, 2, 2.4), 8, 5, SKIN).mv(0, H * .97, 1.4), 'green')
        return m
    return m
def mk(n_, s_):
    lo, hi = crop(n_, s_, 0).box(False); dims = tuple(round(float(v), 1) for v in hi - lo)
    @shape(f'crop_{n_}_{s_}', dims=dims, crop=1)
    def f(w, h, d, L, pid=None): return crop(n_, s_, L)
for n_ in ('tomato', 'lettuce', 'bean', 'carrot', 'squash', 'radish', 'potato', 'herb', 'corn', 'berry', 'onion', 'mushroom', 'sunflower'):
    for s_ in range(3): mk(n_, s_)
