from pics import *
R0 = lambda: rnd.seed(5)
def orange_skin(c='#f58a12', c2='#ee7a08'): return mat(c, c2, 3, .32, .25, .9, 60, coat=.25)
def ball(r, m, loc, fn=None, sub=5, rot=(0, 0, 0)): return link(ico(sub, fn), m, loc, rot, r)
def fruitf(dent=.18, flat=.92, bot=.05, lob=0, n=5):
    def f(p): x, y, z = p; r = math.hypot(x, y); a = math.atan2(y, x); k = 1 + lob * math.cos(a * n) * (r ** .7); z2 = z * flat - dent * math.exp(-(r / .28) ** 2) * (1 if z > 0 else 0) + (bot * math.exp(-(r / .3) ** 2) if z < 0 else 0); return x * k, y * k, z2
    return f
def halfcitrus(r, loc, rot, skin, flesh, rind='#fdf0c8', n=10):
    h = ico(5, lambda p: (p.x, p.y, min(p.z, 0))); link(h, skin, loc, rot, r); M = Matrix.Translation(loc) @ Euler(rot).to_matrix().to_4x4() @ Matrix.Scale(r, 4)
    o = link(lathe([(.001, .004), (.97, .004), (.985, -.01)], 64), mat(rind, rough=.6, sss=.2)); o.matrix_world = M
    for i in range(n):
        a = i * TAU / n; P = []; K = 9
        for j in range(K + 1): t = -.5 + j / K; q = a + t * TAU / n * .95; P.append((.87 * math.cos(q), .87 * math.sin(q)))
        P = [(.07 * math.cos(a), .07 * math.sin(a))] + P; s = link(extr(P, .035, .016, 2), flesh); s.matrix_world = M
def splashdrops(m, n, R, z): 
    for i in range(n): a = U(0, TAU); r = R * U(.8, 1.3); link(ico(3), m, (r * math.cos(a), r * math.sin(a) * .6, z + U(0, .8)), sc=U(.03, .09))
@pic
def orange():
    R0(); reset((0, -6, 1.7), (0, 0, .75), 62); s = orange_skin(); ball(.95, s, (-.75, .55, .92), fruitf(.06, .97)); fl = mat('#ff9a1a', '#ff7f00', 14, .16, .5, .5, 22, coat=.8, ramp=(.3, .7)); halfcitrus(.93, (.72, -.35, .8), (1.15, .0, .25), s, fl)
    g = mat('#3f8f2f', '#2a6d22', 6, .35, .15, .3, 20); leaves(2, [g], .3, .95, (-.7, .5, 1.78), .02, (.1, .5), fold=.4, ruff=0); render('orange')
@pic
def lemonlime():
    R0(); reset((0, -6, 1.8), (0, 0, .75), 62); y = mat('#f9d71c', '#f2c60d', 3, .3, .25, .7, 55, coat=.3); g = mat('#6fae1f', '#4f9414', 4, .3, .25, .7, 55, coat=.3); f = lambda p: (p.x, p.y, p.z * 1.22 + .16 * p.z ** 9)
    ball(.72, y, (-.9, .5, .75), f, rot=(1.3, .3, .9)); halfcitrus(.72, (.75, .25, .95), (1.0, 0, -.25), y, mat('#fff08a', '#ffe14d', 12, .18, .5, .5, 20, coat=.8)); halfcitrus(.68, (-.1, -.75, .6), (.95, 0, .3), g, mat('#cdea7a', '#a8d645', 12, .18, .5, .5, 20, coat=.8), '#eef5d0'); render('lemonlime')
@pic
def strawberry():
    R0(); reset((0, -6, 2.4), (0, 0, .7), 62); m = mat('#d3121f', '#e8303a', 3, .22, .35, .15, 40, coat=.7); sd = mat('#f0cf6a', rough=.5); g = mat('#4d9c34', '#377a26', 8, .45, .15)
    def berry(loc, rot, s):
        def fn(p):
            t = min(1, max(0, (p.z + 1) / 2)); r = 1.2 * t ** .78 * max(0, 1 - t ** 9) ** .5; h = math.hypot(p.x, p.y); r = r if h > .02 else 0
            return (p.x / max(h, 1e-5) * r, p.y / max(h, 1e-5) * r, (t - .5) * 2.6 - .12 * math.exp(-(r / .3) ** 2) * (t > .8))
        N = 150; pts = []
        for i in range(N): z = 1 - 2 * (i + .5) / N; a = i * 2.39996; r = math.sqrt(1 - z * z); pts.append(Vector((r * math.cos(a), r * math.sin(a), z)))
        def dim(p):
            q = Vector(fn(p)); d = min((p - s0).length for s0 in pts); return q * (1 - .035 * math.exp(-(d / .055) ** 2))
        M = Matrix.Translation(loc) @ Euler(rot).to_matrix().to_4x4() @ Matrix.Scale(s, 4); o = link(ico(5, dim), m); o.matrix_world = M; me = ico(2, lambda p: (p.x * .024, p.y * .036, p.z * .014))
        for p in pts:
            if p.z > .86: continue
            q = Vector(fn(p)); o = link(me, sd); n = q.normalized(); o.matrix_world = M @ Matrix.Translation(q * .975) @ n.to_track_quat('Z', 'Y').to_matrix().to_4x4()
        for i in range(10): a = i * TAU / 10 + U(-.2, .2); o = link(leafm(.2, .8, bend=U(.0, .3), fold=.3, ruff=.01), g); o.matrix_world = M @ Matrix.Translation((0, 0, 1.31)) @ Euler((U(-.1, .25), 0, a)).to_matrix().to_4x4()
        t = tube([(0, 0, 1.1), (.03, 0, 1.35), (.1, 0, 1.6)], .045, g); t.matrix_world = M
    berry((-.8, .35, .85), (.35, .35, .3), .72); berry((.85, .35, .82), (.4, -.4, -.5), .74); berry((.0, -.65, .62), (.75, .2, .1), .68); render('strawberry')
@pic
def mushrooms():
    R0(); reset((0, -6, 2.2), (0, 0, .6), 66); c = mat('#f6f1e8', '#e6dac6', 3, .55, .3, .25, 14); g = mat('#b08d6e', '#8f6e52', 30, .8, wave=('X', 0)); st = mat('#f3ecdf', '#e4d8c4', 6, .6, .3)
    capf = smoothp([(.001, .62), (.35, .58), (.72, .36), (.88, .06), (.84, -.08), (.72, -.1)], 6)
    def one(loc, rot, s):
        M = Matrix.Translation(loc) @ Euler(rot).to_matrix().to_4x4() @ Matrix.Scale(s, 4)
        for me, m in ((lathe(capf, 48, lambda p, a: (p[0], p[1], p[2] + .02 * nz(p, 3))), c), (lathe([(.73, -.1), (.22, .02), (.2, 0)], 48), g), (lathe(smoothp([(.24, .02), (.22, -.25), (.25, -.55), (.22, -.62), (.001, -.63)], 5), 24), st)): o = link(me, m); o.matrix_world = M
    one((-.8, .3, .62), (.1, -.15, 0), .95); one((.75, .45, .62), (0, .2, 0), 1.0); one((.1, -.75, .5), (1.35, .2, .4), .8); one((-1.35, -.5, .42), (.3, -.5, 0), .6); one((1.45, -.55, .4), (.9, .6, .2), .6); render('mushrooms')
@pic
def salad():
    R0(); reset((0, -5, 4.2), (0, 0, .4), 66); gs = [mat('#6fae32', '#4e8f22', 5, .35, .25, .3, 24), mat('#3f7f24', '#2c641a', 5, .35, .2, .3, 24), mat('#7a2440', '#4a6a24', 3, .35, .2, .3, 24, ramp=(.42, .6)), mat('#a7cf52', '#7fb53a', 5, .35, .3, .3, 24)]
    for i in range(46): a = U(0, TAU); r = 1.15 * math.sqrt(U(0, 1)); o = link(leafm(U(.24, .42), U(.7, 1.1), bend=U(-.1, .6), fold=U(.05, .4), ruff=U(.03, .09), seed=i), gs[i % 4], (r * math.cos(a) * .9, r * math.sin(a) * .9 - .3, .3 + (1.15 - r) * .5 + U(-.1, .15)), (U(-.5, .7), U(-.5, .5), U(0, TAU))); subd(o, 1)
    render('salad')
@pic
def basil():
    R0(); reset((0, -5, 3.4), (0, 0, .6), 70); gs = [mat('#4f9f35', '#357f24', 4, .28, .25, .3, 18, coat=.25), mat('#66b244', '#458f2c', 4, .28, .25, .3, 18, coat=.25)]
    for k, (n, w, l, z, t) in enumerate(((4, .42, 1.25, .2, (-.1, .1)), (4, .38, 1.05, .45, (.1, .4)), (4, .3, .8, .62, (.4, .7)), (3, .18, .5, .75, (.8, 1.1)))): leaves(n, gs, w, l, (0, 0, z), .05, t, bend=.35, fold=.35, ruff=.02, tip=1)
    render('basil')
@pic
def eggs():
    R0(); reset((0, -5.4, 3.4), (0, 0, .5), 66); m = [mat('#e8cfae', '#dfc09a', 6, .5, .3, .08, 40), mat('#f3e6d3', '#ead8bf', 6, .5, .3, .08, 40), mat('#d9b48c', '#cfa67c', 6, .5, .3, .08, 40)]; bowl(1.5, .75, '#dfe6e0', m=mat('#7f9c8c', '#6f8d7d', 5, .3, coat=.5))
    f = lambda p: (p.x * (1 - .13 * p.z), p.y * (1 - .13 * p.z), p.z * 1.3)
    for i, (x, y, z, r) in enumerate(((-.6, .35, .75, (1.3, .2, .4)), (.25, .65, .78, (1.4, .3, 1.6)), (.8, -.05, .74, (1.2, .5, 2.5)), (-.15, -.35, .82, (1.35, -.2, .9)), (-.9, -.4, .7, (1.3, 0, 2.2)), (.45, -.75, .7, (1.4, .2, 1.2)))): link(ico(4, f), m[i % 3], (x, y, z), r, .46)
    render('eggs')
@pic
def milk():
    R0(); reset((0, -7, 2), (0, 0, 1.2), 70, world=.75); g = glass(); link(lathe([(.001, .0), (.55, 0), (.62, .06), (.72, 2.3), (.7, 2.32), (.68, 2.3), (.58, .16), (.001, .12)], 64), g); link(lathe(smoothp([(.001, .13), (.57, .13), (.6, .2), (.69, 2.0), (.685, 2.03), (.001, 2.02)], 3), 64), mat('#fdfaf3', rough=.25, sss=.5, sssr=(1, .9, .8))); render('milk')
@pic
def oatmilk():
    R0(); reset((0, -6.5, 2.4), (0, 0, .95), 66, world=.7); g = glass(); link(lathe([(.001, .0), (.5, 0), (.57, .06), (.66, 1.8), (.64, 1.82), (.62, 1.8), (.53, .16), (.001, .12)], 64), g, (.2, .3, 0)); link(lathe(smoothp([(.001, .13), (.52, .13), (.55, .2), (.63, 1.5), (.625, 1.53), (.001, 1.52)], 3), 64), mat('#efe2c8', rough=.25, sss=.4, sssr=(1, .9, .8)), (.2, .3, 0)); m = [mat('#d9b27a', '#c4935a', 8, .6, .2, .5, 18), mat('#e8cfa0', '#d3ad74', 8, .6, .2, .5, 18)]; me = ico(3, lambda p: (p.x * .1, p.y * .07, p.z * .22 * (1 - .25 * abs(p.z)))); me2 = me.copy()
    pile(lambda i: link([me, me2][i % 2], m[i % 2]), 170, .8, .25, .5, .02, 70, col=[dish(1.0, .2)], spread=.9); 
    for o in bpy.data.objects:
        if o.type == 'MESH' and o.data in (me, me2): o.location.x -= .5; o.location.y -= .75
    render('oatmilk')
@pic
def butter():
    R0(); reset((-2.2, -5.2, 3), (0, 0, .4), 66); m = mat('#f9df83', '#f5d566', 2, .35, .5, .12, 8, sssr=(1, .8, .3), coat=.15); link(rbox(1.9, .85, .8, .05, 4, sub=.12, fn=lambda p: p + Vector((0, .012 * nz(p, 4), .015 * nz(p, 5)))), m, (.45, 0, .5))
    for i, (x, r) in enumerate(((-.72, .16), (-1.08, .34), (-1.5, .75))): link(rbox(.17, .85, .8, .035, 3), m, (x, -.03 * i, .5 - .05 * i), (0, -r, .05 * i))
    link(rbox(3.7, 1.5, .1, .05, 4), mat('#f7f5f0', rough=.15, coat=.6), (-.2, 0, .04)); render('butter')
@pic
def cheddar():
    R0(); reset((-1.6, -5.6, 3), (0, 0, .5), 66); m = mat('#f2a22a', '#ec9318', 3, .4, .5, .2, 10, sssr=(1, .6, .2)); link(rbox(1.7, 1.2, 1.05, .05, 4), m, (.6, .2, .53), (0, 0, .1))
    for i in range(4): link(rbox(1.15, 1.02, .085, .02, 2), m, (-.75 + i * .05, -.25 - i * .23, .05 + i * .09), (.03 * i, 0, .15 - .1 * i))
    me = ico(2, lambda p: p * (1 + .3 * nz(p, 2))); 
    for i in range(16): link(me, m, (U(-1.7, -.6), U(-1.3, .4), .03), (U(0, 6), U(0, 6), 0), U(.02, .06))
    render('cheddar')
@pic
def yogurt():
    R0(); reset((0, -4.6, 3.8), (0, 0, .5), 66); bowl(1.35, .8, '#33436f', m=mat('#3c4f86', '#33447a', 5, .22, coat=.6)); m = mat('#fdf8ec', '#f8efd9', 3, .28, .4, sssr=(1, .9, .7))
    V = lambda p, a: (p[0], p[1], p[2] + .1 * math.sin(a * 1 + math.hypot(p[0], p[1]) * 9) * (1 - (math.hypot(p[0], p[1]) / 1.2)) * 1.1)
    link(lathe([(.001 + 1.22 * i / 30, .66 + .13 * math.cos(i / 30 * PI / 2)) for i in range(31)], 90, V), m); f = mat('#fff7e0', '#ffe9ad', 3, .4, .4)
    for k in range(5): a = k * TAU / 5; link(leafm(.17, .55, .3, .3, .02), f, (.55, -.35, .9), (.35, 0, a))
    link(ico(3), mat('#e8a92c', rough=.6, bump=.5), (.55, -.35, .93), sc=.09); pod = mat('#3a2012', '#2a160c', 8, .35, coat=.4); tube([(-.9, -.75, .82), (-.4, -.5, .95), (.1, .1, .98), (.4, .7, 1.05)], .035, pod); tube([(-1.0, -.35, .85), (-.4, -.15, .98), (0, .45, .98), (.1, .9, 1.02)], .032, pod); render('yogurt')
@pic
def franks():
    R0(); reset((-.6, -5.2, 3.4), (0, 0, .4), 66); bun = mat('#e0a052', '#c87f33', 1.6, .4, .3, .12, 14, coat=.3, ramp=(.3, .75)); cr = mat('#f8e6c0', rough=.7, sss=.3, bump=.5, bsc=30); s = mat('#b5492a', '#8f3219', 2.4, .25, .3, .1, 20, coat=.7, ramp=(.4, .7)); mu = mat('#f3b90e', rough=.2, coat=.7, sss=.2)
    for k in range(2):
        y = .85 - k * 1.55; cap = lambda L, r: (lambda p: (L * max(-1, min(1, p.x * 1.02)) + r * p.x * .9 * 0 + .0, p.y * r * (1 - p.x ** 8 * .5) ** .5, p.z * r * (1 - p.x ** 8 * .5) ** .5))
        for q in (-1, 1): link(ico(5, cap(1.55, .42)), bun, (0, y + q * .33, .4), (q * .35, 0, 0), (1, .8, .95)); 
        link(ico(4, cap(1.4, .3)), cr, (0, y, .5)); link(ico(5, cap(1.72, .27)), s, (0, y, .68)); tube([(-1.35 + i * .115, y + .12 * (1 if i % 2 else -1), .955 - .03 * abs(i - 12) / 12) for i in range(25)], .042, mu)
    render('franks')
@pic
def patty():
    R0(); reset((-.4, -5.2, 2.9), (0, 0, .4), 66); m = mat('#b83a34', '#d8706a', 9, .4, .5, .4, 20, coat=.3, ramp=(.45, .7), c3='#a82c2a'); fat = mat('#f0d0c4', rough=.4, sss=.5)
    pts = []; 
    for i in range(210): a = U(0, TAU); r = 1.25 * math.sqrt(U(0, 1)); h = .85 * (1 - (r / 1.3) ** 3); z = .08 + h * U(.4, 1); d = U(0, TAU); l = U(.2, .42); tube([(r * math.cos(a) + math.cos(d) * l * t + .05 * math.sin(t * 6 + i), r * math.sin(a) + math.sin(d) * l * t, z + .05 * math.sin(t * 5 + i)) for t in (-1, -.5, 0, .5, 1)], U(.06, .085), m if i % 9 else fat)
    p = mat('#4d9c34', '#377a26', 8, .4, .2); leaves(5, [p], .16, .42, (1.05, -1.05, .1), .02, (.1, .7), ruff=.05); render('patty')
@pic
def chicken():
    R0(); reset((0, -5, 3.8), (0, 0, .3), 66); m = mat('#f3c4ae', '#eeb39b', 2.2, .28, .7, .1, 10, coat=.5, sssr=(1, .5, .35), ramp=(.3, .7)); f = lambda p: (p.x * 1.02 * (1 - .42 * p.y) + .1 * nz(p, 1.4) + .16 * p.y * p.y, p.y * 1.85, (p.z * .36 * (1.15 - .4 * p.y)) * (1 if p.z > 0 else .5) + .07 * nz(p, 1.7, 2) - .05 * math.exp(-(p.x / .12) ** 2) * (p.z > 0))
    link(ico(6, f), m, (-.85, .15, .3), (0, 0, .75), .82); link(ico(6, f), m, (.9, -.05, .34), (0, .06, -.25), .82); g = mat('#5a7f3f', '#446530', 9, .5, .1); 
    for k in range(2):
        x = -.2 + k * .5; P = [(x + .3 * t * (1 if k else -1), -1.35 + t * .7, .16 + t * .12) for t in (0, .4, .8, 1.2)]; tube(P, .022, g)
        for t in range(16): u = t / 16 * 1.2; link(leafm(.03, .22, .2, .2, 0, 6, 3), g, (x + .3 * u * (1 if k else -1), -1.35 + u * .7, .17 + u * .12), (.6, 0, t * 2.4))
    render('chicken')
@pic
def icecream():
    R0(); reset((0, -5.6, 2.4), (0, 0, .95), 66); m = mat('#fbecc4', '#f6e0a8', 5, .4, .6, .4, 9, sssr=(1, .8, .5)); sp = mat('#5a4028', rough=.8); bowl(1.25, .8, '#a7cbd6', m=mat('#8fbccb', '#7fafc0', 4, .2, coat=.6)); f = lambda k: (lambda p: p * (1 + .035 * nz(p, 3.4, k) + .02 * nz(p, 9, k)) + Vector((p.x * .13, p.y * .13, 0)) * math.exp(-((p.z + .62) / .13) ** 2) * (1 + .8 * nz(p, 5, k)))
    for i, (x, y, z, r) in enumerate(((-.55, .1, .95, .68), (.58, .05, .97, .68), (0, -.42, 1.02, .62), (.05, .1, 1.6, .64))): link(ico(6, f(i)), m, (x, y, z), (.1, .2 * i, i), r)
    for i in range(70): a, b = U(0, TAU), U(0, 1.2); q = rnd.choice(((-.55, .1, .95, .68), (.58, .05, .97, .68), (0, -.42, 1.02, .62), (.05, .1, 1.6, .64))); link(ico(1), sp, (q[0] + q[3] * math.sin(b) * math.cos(a), q[1] + q[3] * math.sin(b) * math.sin(a), q[2] + q[3] * math.cos(b)), sc=.011)
    render('icecream')
@pic
def pizza():
    R0(); reset((0, -3.6, 5.6), (0, 0, 0), 72, 520); crust = mat('#dfa14c', '#a9601f', 2.6, .6, .2, .4, 16, c3='#d18a38', ramp=(.3, .72)); ch = mat('#f7cf68', '#e59a34', 3.2, .3, .4, .5, 7, coat=.45, c3='#f3b94c', ramp=(.38, .72)); sa = mat('#b52a14', '#9c200e', 6, .25, .2, .4, 14, coat=.5); pe = mat('#a62a18', '#c04a2a', 8, .28, .2, .4, 22, coat=.6, c3='#94220f')
    link(lathe(smoothp([(.001, .06), (1.7, .06), (1.78, .16), (1.93, .2), (2.05, .1), (2.02, .0), (.001, 0)], 6), 140, lambda p, a: (p[0] * (1 + .012 * nz(p, 2)), p[1] * (1 + .012 * nz(p, 2)), p[2] * (1 + .5 * nz(p, 3)))), crust); liquid(1.8, .1, sa, .05, 1, 90); link(lathe([(.001 + 1.72 * i / 40, .125 - .05 * max(0, i / 40 - .9) * 10) for i in range(41)], 130, lambda p, a: (p[0] * (1 + .05 * nz(p, 2.2, 3)), p[1] * (1 + .05 * nz(p, 2.2, 3)), p[2] + .055 * nz(p, 3.4, 4) + .02 * nz(p, 9, 2))), ch)
    P = [(0, 0)] + [(1.02 * math.cos(i * TAU / 7 + .3), 1.02 * math.sin(i * TAU / 7 + .3)) for i in range(7)] + [(1.5 * math.cos(i * TAU / 6 + .75), 1.5 * math.sin(i * TAU / 6 + .75)) for i in range(6)] + [(.55 * math.cos(i * TAU / 3 + 1), .55 * math.sin(i * TAU / 3 + 1)) for i in range(3)]
    for i, (x, y) in enumerate(P): link(lathe(smoothp([(.001, .02), (.2, .02), (.262, .06), (.275, .05), (.26, .0)], 4), 40, lambda p, a, i=i: (p[0], p[1], p[2] + .02 * math.sin(a * 2 + i))), pe, (x + U(-.05, .05), y + U(-.05, .05), .14), (U(-.08, .08), U(-.08, .08), 0))
    g = mat('#4f9f35', '#357f24', 4, .28, .2)
    for i in range(7): a = i * 2.3; r = .3 + .19 * i; link(leafm(.13, .36, .3, .3, .02), g, (r * math.cos(a), r * math.sin(a), .22), (.1, U(-.2, .2), U(0, 6)))
    render('pizza')
@pic
def peas():
    R0(); reset((0, -5, 3.4), (0, 0, .5), 66); m = [mat('#5faa28', '#4a9420', 5, .32, .35, .2, 9, coat=.35), mat('#74bb36', '#58a226', 5, .32, .35, .2, 9, coat=.35)]; bowl(1.4, .85, '#ffffff'); me = [ico(3, lambda p, k=k: p * (1 + .05 * nz(p, 2, k))) for k in range(2)]; pile(lambda i: link(me[i % 2], m[i % 2], sc=.17), 190, 1.3, .8, .6, .03, 90, col=[inner(1.4, .85)]); render('peas')
@pic
def fishsticks():
    R0(); reset((-.8, -5.2, 3.4), (0, 0, .4), 66); m = mat('#e09a3a', '#b8651a', 5, .7, .1, 1, 26, c3='#d08328', ramp=(.35, .7)); f = lambda k: (lambda p: p + p.normalized() * .035 * nz(p, 9, k)); 
    for i, (x, y, z, r) in enumerate(((-.7, .5, .2, .12), (.1, .55, .2, -.05), (.85, .45, .2, .1), (-.35, .0, .55, .5), (.55, .1, .55, .3), (.1, -.5, .2, 1.25), (0, .2, .9, .9))): link(rbox(.42, 1.9, .34, .08, 3, f(i), .06), m, (x, y, z), (0, 0, r))
    le = mat('#f9d71c', '#f2c60d', 3, .3, .25, .7, 55, coat=.3); halfcitrus(.42, (1.25, -.95, .38), (.95, 0, .3), le, mat('#fff08a', '#ffe14d', 12, .18, .5, .5, 20, coat=.8)); g = mat('#4d9c34', '#377a26', 8, .4, .2); leaves(7, [g], .14, .42, (-1.25, -.85, .1), .02, (.1, .9), ruff=.07); render('fishsticks')
@pic
def icecubes():
    R0(); reset((0, -5.4, 3), (0, 0, .55), 64, world=1.1); m = mat('#eaf7ff', rough=.06, trans=1, ior=1.31, bump=.15, bsc=3); objs = [rbox(.62, .62, .62, .09, 4, lambda p, k=k: p * (1 + .04 * nz(p, 2, k))) for k in range(3)]; pile(lambda i: link(objs[i % 3], m), 20, 1.0, .35, .5, .22, 90, spread=.8); render('icecubes')
@pic
def colaglass():
    R0(); reset((0, -7, 1.9), (0, 0, 1.25), 70, world=.9); link(lathe([(.001, 0), (.5, 0), (.56, .06), (.72, 2.45), (.7, 2.47), (.68, 2.45), (.52, .16), (.001, .12)], 64), glass()); link(lathe(smoothp([(.001, .13), (.51, .13), (.54, .2), (.685, 2.1), (.001, 2.1)], 3), 64), mat('#3a0f04', rough=.02, trans=.9, ior=1.33)); ic = mat('#f2dccb', rough=.05, trans=.85, ior=1.2)
    for p in ((-.25, -.2, 2.1), (.25, .1, 2.15), (.05, -.3, 1.7), (-.2, .15, 1.6), (.2, -.35, 1.25)): link(rbox(.42, .42, .42, .06, 3), ic, p, (U(0, 1), U(0, 1), U(0, 1)))
    fo = mat('#e8c9a0', rough=.3, sss=.4)
    for i in range(90): a = U(0, TAU); r = U(.45, .64); link(ico(2), fo, (r * math.cos(a), r * math.sin(a), 2.1 + U(-.02, .04)), sc=U(.02, .05))
    render('colaglass')
@pic
def coffee():
    R0(); reset((0, -5.4, 3.3), (0, 0, .5), 66); cup = mat('#fbf7ee', rough=.15, coat=.5); link(lathe(smoothp([(.001, .12), (.4, .12), (.7, .45), (.86, 1.0)], 6) + [(.885, 1.02)] + smoothp([(.905, 1.0), (.75, .42), (.5, .1), (.46, 0), (.001, .02)], 6), 72), cup, (0, .35, .1)); link(lathe(smoothp([(.001, .06), (.5, .06), (1.0, .1), (1.3, .2), (1.32, .18), (1.0, .03), (.6, 0), (.001, 0)], 5), 72), cup, (0, .35, 0)); tube([(.8, .35, .95), (1.2, .33, .98), (1.25, .33, .65), (.72, .35, .45)], .065, cup); co = mat('#3b1a08', '#7a4417', 2.2, .1, coat=.6, ramp=(.45, .75)); l = liquid(.8, 1.0, co, .004); l.location = (0, .35, 0)
    b = mat('#4a2411', '#35180a', 5, .3, .1, .15, 14, coat=.5); f = lambda p: (p.x * .62, p.y, (p.z * .5 if p.z > 0 else p.z * .22) + 0); me = ico(4, lambda p: Vector((p.x * .13, p.y * .18, p.z * .1 if p.z < 0 else p.z * .05 - .035 * math.exp(-(p.x / .1) ** 2) * (p.z > .3))))
    objs = pile(lambda i: link(me, b), 95, 1.6, .02, .25, .02, 70, col=[floorp(), hidden(lathe([(1.36, 0), (1.36, 6)], 40))], spread=1); 
    render('coffee')
@pic
def beans_coffee():
    R0(); reset((0, -4, 4.6), (0, 0, .2), 74); b = mat('#4a2411', '#35180a', 5, .3, .1, .15, 14, coat=.5); me = ico(4, lambda p: Vector((p.x * .2, p.y * .27, p.z * .15 if p.z < 0 else p.z * .08 - .05 * math.exp(-(p.x / .1) ** 2) * (p.z > .3)))); pile(lambda i: link(me, b), 130, 1.5, .3, .4, .03, 80); render('beans_coffee')
@pic
def tea():
    R0(); reset((0, -5.4, 2.8), (0, 0, .5), 66, world=.8); link(lathe(smoothp([(.001, .12), (.4, .12), (.75, .5), (.95, 1.0)], 6) + [(.97, 1.01)] + smoothp([(.985, 1.0), (.79, .46), (.5, .08), (.4, 0), (.001, .0)], 6), 72), glass(), (0, .2, .12)); link(lathe(smoothp([(.001, .13), (.41, .13), (.77, .5), (.91, .87), (.001, .87)], 4), 72), mat('#d0651a', rough=.03, trans=.92, ior=1.33), (0, .2, .12)); link(lathe(smoothp([(.001, .08), (.6, .08), (1.1, .1), (1.4, .2), (1.42, .18), (1.1, .03), (.6, 0), (.001, 0)], 5), 72), mat('#f3ead6', rough=.2, coat=.5), (0, .2, 0)); tube([(.93, .2, 1.05), (1.32, .2, 1.1), (1.32, .2, .7), (.86, .2, .6)], .05, glass())
    lf = mat('#3a2a14', '#1f1a0c', 6, .7); g = mat('#4f8f35', '#357024', 4, .3, .2)
    for i in range(60): P = Vector((U(-1.5, -.2), U(-1.5, -.9), .06)); d = U(0, TAU); tube([P + Vector((math.cos(d) * t, math.sin(d) * t, .02 * math.sin(t * 30))) for t in (-.1, 0, .1)], U(.012, .022), lf)
    link(leafm(.2, .75, .2, .35, .015), g, (.5, -1.25, .08), (.12, .1, -1.0)); link(leafm(.17, .6, .2, .35, .015), g, (.55, -1.2, .08), (.25, -.1, -.2)); render('tea')
@pic
def pbtoast():
    R0(); reset((-.5, -4.8, 3.9), (0, 0, .25), 68); breadslice((-.1, .25, .1), (0, 0, .15), 1.25); pb = mat('#c98a42', '#b87732', 5, .32, .35, .25, 12, coat=.4)
    def f(p, a): r = math.hypot(p[0], p[1]); return (p[0] * (1 + .12 * nz(p, 1.6)), p[1] * (1 + .12 * nz(p, 1.6)), p[2] + (.09 * math.sin(r * 11 + a * 2) * (1 - r / 1.05) + .02 * nz(p, 5)) * (r < 1))
    link(lathe([(.001 + i * .03, .15 * max(0, 1 - (i / 33) ** 6) ** .5) for i in range(34)], 90, f), pb, (-.12, .22, .2), sc=(.98, .9, 1)); sh = mat('#d3a566', '#b98748', 14, .8, .1, 1, 22); pf = lambda p: Vector((p.x * .19 * (1 - .28 * math.exp(-(p.z / .28) ** 2)) * (1 + .05 * math.sin(math.atan2(p.y, p.x) * 9) * math.sin(p.z * 14)), p.y * .19 * (1 - .28 * math.exp(-(p.z / .28) ** 2)) * (1 + .05 * math.sin(math.atan2(p.y, p.x) * 9) * math.sin(p.z * 14)), p.z * .42))
    for x, y, r in ((1.15, -.75, .4), (.75, -1.1, 1.5), (1.45, -.25, 2.4)): link(ico(5, pf), sh, (x, y, .18), (PI / 2, 0, r))
    nu = mat('#e2b06c', '#d39c55', 6, .4, .3, .15, 9); 
    for x, y in ((.2, -1.25), (-.2, -1.35), (1.1, -1.35)): link(ico(3), nu, (x, y, .1), (PI / 2, 0, U(0, 3)), (.12, .12, .17))
    render('pbtoast')
def breadslice(loc, rot, s, t=.16, face=None, top=1):
    P = []; 
    for i in range(48): a = i * TAU / 48; x, y = math.cos(a), math.sin(a); q = (abs(x) ** 5 + abs(y) ** 5) ** (-.2); x, y = x * q * .82, y * q * .82; y += .14 * max(0, y) * 1; x *= 1 + .1 * max(0, (y - .35)) - .03 * (y < -.4); P.append((x, y))
    cr = mat('#c9853a', '#a8642a', 4, .5, .2, .25, 12); cm = mat('#f8ead0', '#f1dcb6', 7, .8, .3, .9, 24); o = link(extr(P, t, .03, 3), cr, loc, rot, s); Q = [(x * .94, y * .94) for x, y in P]; e = link(extr(Q, .012, .004, 1), cm, sc=s); e.matrix_world = o.matrix_basis @ Matrix.Translation((0, 0, t - .002)); f = link(extr(Q, .012, .004, 1), cm, sc=s); f.matrix_world = o.matrix_basis @ Matrix.Translation((0, 0, -.01)); return o
@pic
def bread():
    R0(); reset((-3.2, -5, 2.6), (0, .1, .75), 62); 
    for i in range(9): breadslice((0, .9 - i * .165 - (i > 6) * .1 * (i - 6), .86), (PI / 2, 0, 0), 1)
    breadslice((-.1, -1.3, .28), (.42, 0, .2), 1, .15)
    wh = mat('#d9a548', '#c48c30', 8, .5, .2); render('bread')
@pic
def jam():
    R0(); reset((0, -5.2, 3.0), (0, 0, .6), 66); m = mat('#a80f1e', '#7f0812', 3, .08, .4, .25, 6, coat=.9); sp = mat('#dfe3e6', metal=1, rough=.12); bowl(1.15, .75, '#fbf6ee'); link(lathe([(.001 + 1.02 * i / 30, .62 + .1 * math.cos(i / 30 * PI / 2)) for i in range(31)], 80, lambda p, a: (p[0], p[1], p[2] + .1 * nz(p, 2.6, 2))), m)
    for i in range(12): a = U(0, TAU); r = U(0, .7); link(ico(4, lambda p, k=i: p * (1 + .2 * nz(p, 2, k))), m, (r * math.cos(a), r * math.sin(a), .7), (U(0, 3), U(0, 3), 0), U(.14, .26))
    tube([(.2, -.1, .82), (.7, .3, 1.05), (1.5, .95, 1.45)], .05, sp); render('jam')
@pic
def honey():
    R0(); reset((0, -5.4, 2.6), (0, 0, .85), 64, world=.9); w = mat('#b87a3c', '#a0652c', 3, .45, wave=('Z', 3)); h = mat('#f2a20c', rough=.03, trans=.75, ior=1.49, coat=.6); prof = [(.001, -.62)]
    for i in range(6): z = -.55 + i * .19; r = .27 + .09 * math.sin((i + .5) / 6 * PI); prof += [(r, z), (r, z + .1), (.17, z + .105), (.17, z + .185)]
    prof += [(.09, .66), (.075, 2.1), (.09, 2.2), (.001, 2.24)]; M = (.1, 0, 1.15), (0, .75, .15); link(lathe(prof, 40), w, *M); link(ico(5, lambda p: Vector((p.x * .43, p.y * .43, p.z * .72)) * (1 + .05 * nz(p, 2.2))), h, *M); liquid(1.15, .1, h, .03, 2); link(lathe(smoothp([(.001, 0), (.9, 0), (1.15, .08), (1.2, .05), (1.1, -.02), (.001, -.02)], 4), 64, lambda p, a: (p[0] * (1 + .16 * nz(p, 1.1)), p[1] * (1 + .16 * nz(p, 1.1)), p[2])), h, (0, 0, .06)); tube([(-.42, -.05, .75), (-.43, -.05, .4), (-.42, -.05, .1)], lambda t: .09 - .05 * math.sin(t * PI), h); render('honey')
@pic
def tortillas():
    R0(); reset((0, -4.8, 3.6), (0, 0, .3), 68); m = mat('#f3e3c0', '#b9793a', 5.5, .65, .3, .4, 12, c3='#efdab0', ramp=(.5, .82)); 
    for i in range(7): link(lathe([(.001 + 1.5 * j / 30, .0) for j in range(31)] + [(1.52, .02), (1.5, .045)] + [(.001 + 1.5 * j / 30, .05) for j in range(30, -1, -1)], 80, lambda p, a, k=i: (p[0] * (1 + .015 * nz(p, 1, k)), p[1] * (1 + .015 * nz(p, 1, k)), p[2] + .05 * nz(p, 1.3, k) + .03 * nz(p, 4, k))), m, (U(-.07, .07), U(-.07, .07), .08 + i * .075), (0, 0, i))
    link(lathe([(.001 + 1.4 * j / 30, .0) for j in range(31)] + [(1.42, .02), (1.4, .045)] + [(.001 + 1.4 * j / 30, .05) for j in range(30, -1, -1)], 80, lambda p, a: (p[0], (p[1] if p[1] < 0 else p[1] * .15 - .02), p[2] + .03 * nz(p, 3) + (max(0, .2 - abs(p[1])) * 1.2 if p[1] < .1 else .28))), m, (.05, .1, .68), (0, 0, -.35)); render('tortillas')
@pic
def rice():
    R0(); reset((0, -5, 2.7), (0, 0, .65), 66); m = mat('#fbf8f0', '#f3ecdc', 5, .4, .5, sssr=(1, .95, .85)); bowl(1.35, .85, '#2d5d92', m=mat('#2f6199', '#285489', 5, .2, coat=.6)); me = ico(2, lambda p: (p.x * .042, p.y * .042, p.z * .15)); link(ico(5, lambda p: (p.x * 1.18, p.y * 1.18, max(-.3, p.z * .52))), m, (0, 0, .78))
    for i in range(1500): a = U(0, TAU); b = math.acos(U(.02, 1)); n = Vector((math.sin(b) * math.cos(a), math.sin(b) * math.sin(a), math.cos(b))); o = link(me, m, (n.x * 1.2, n.y * 1.2, .8 + n.z * .54), sc=U(.85, 1.1)); o.rotation_euler = (n.to_track_quat('Z', 'Y') @ Euler((PI / 2 + U(-.35, .35), 0, U(0, TAU))).to_quaternion()).to_euler()
    g = mat('#4d9c34', '#377a26', 8, .4, .2); leaves(5, [g], .13, .36, (0, -.1, 1.33), .02, (.1, .6), ruff=.06); render('rice')
def seeds(name, mk, n, sc=1, bowlc=None, cam=(0, -4.6, 3.6), R=1.35, **k):
    R0(); reset(cam, (0, 0, .5 if bowlc else .25), 68); me, ms = mk()
    if bowlc: bowl(1.4, .85, bowlc, m=mat(bowlc, dark2(bowlc), 5, .25, coat=.5)); pile(lambda i: link(me[i % len(me)], ms[i % len(ms)] if len(me) == 1 else None, sc=sc), n, 1.3, .8, .6, .02, 90, col=[inner(1.4, .85)])
    else: pile(lambda i: link(me[i % len(me)], ms[i % len(ms)] if len(me) == 1 else None, sc=sc), n, R, .28, .4, .02, 90)
    render(name)
def dark2(h): h = h.lstrip('#'); return '#' + ''.join('%02x' % int(int(h[i:i + 2], 16) * .85) for i in (0, 2, 4))
def many(mk, ms): out = []; 
def withmat(me, m): me.materials.append(m); return me
@pic
def pintos():
    def mk(): ms = [mat('#c9a078', '#6f4326', 7, .3, .2, coat=.4, ramp=(.46, .62)), mat('#d6b08a', '#8a5a38', 9, .3, .2, coat=.4, ramp=(.5, .64))]; return [withmat(ico(3, lambda p: Vector((p.x * .15 - .03 * (1 - p.y * p.y) * 1, p.y * .25, p.z * .13))), m) for m in ms], ms
    seeds('pintos', mk, 230, bowlc='#f2ead8')
@pic
def lentils():
    def mk(): ms = [mat('#8f9a48', '#6f7a30', 6, .45, .1), mat('#a5a758', '#7f7f3a', 6, .45, .1)]; return [withmat(ico(3, lambda p: Vector((p.x * .15, p.y * .15, p.z * .06))), m) for m in ms], ms
    seeds('lentils', mk, 420, bowlc='#e9e4d6')
@pic
def spaghetti():
    R0(); reset((0, -4.6, 3.8), (0, 0, .4), 68); m = mat('#f3d58c', '#ecc874', 4, .3, .4, coat=.45); link(lathe(smoothp([(.001, .06), (.9, .06), (1.4, .14), (1.8, .3), (1.83, .28), (1.4, .05), (.9, 0), (.001, 0)], 5), 90), mat('#fbf8f2', rough=.15, coat=.5))
    for i in range(85):
        r0 = U(.25, 1.12); a0 = U(0, TAU); P = []; n = 26; ex = U(.7, 1); tw = U(0, TAU); z0 = .16 + .62 * U(.1, 1) * (1 - (r0 / 1.35) ** 2)
        for j in range(n): a = a0 + j / n * U(.95, 1.05) * TAU * .95; r = r0 * (1 + .16 * math.sin(a * 2 + tw)); P.append((r * math.cos(a) + .1 * math.sin(tw), r * math.sin(a) * ex, z0 + .06 * math.sin(a * 3 + tw)))
        tube(P, .042, m)
    s = mat('#c42a10', '#8f1a08', 5, .2, .3, .5, 12, coat=.6); link(ico(6, lambda p: Vector((p.x * .82 * (1 + .25 * nz(p, 2)), p.y * .7 * (1 + .25 * nz(p, 2)), max(-.2, p.z * .3) + .07 * nz(p, 4)))), s, (0, 0, .68)); mb = mat('#7a3a1c', '#5a2610', 7, .4, .1, .9, 14, coat=.3)
    for x, y, z in ((-.3, .05, .98), (.32, .12, .98), (0, -.35, .92)): link(ico(5, lambda p: p * (1 + .06 * nz(p, 4))), mb, (x, y, z), sc=.27)
    g = mat('#4f9f35', '#357f24', 4, .28, .2); leaves(3, [g], .16, .45, (0, .05, 1.2), .02, (0, .4), ruff=.02); render('spaghetti')
def macmesh(r=.13, R=.24, arc=2.6, t=.035):
    V, F = [], []; n, k = 14, 12
    for i in range(n + 1):
        a = -arc / 2 + arc * i / n
        for q, rr in ((0, r), (1, r - t)):
            for j in range(k): b = j * TAU / k; x = R + rr * math.cos(b); V.append((x * math.cos(a) - R, x * math.sin(a), rr * math.sin(b)))
    W = 2 * k
    for i in range(n):
        for j in range(k): p, q = i * W + j, i * W + (j + 1) % k; F.append((p, p + W, q + W, q)); p, q = p + k, q + k; F.append((p, q, q + W, p + W))
    for i in (0, n):
        for j in range(k): p, q = i * W + j, i * W + (j + 1) % k; F.append((p, q, q + k, p + k) if i == 0 else (p, p + k, q + k, q))
    return mesh(V, F)
@pic
def maccheese():
    R0(); reset((0, -4.8, 3.3), (0, 0, .55), 66); m = mat('#f8a81c', '#f39a0e', 4, .22, .5, .1, 8, coat=.6, sssr=(1, .6, .15)); bowl(1.4, .85, '#24449a', m=mat('#2a4da6', '#21418f', 5, .2, coat=.6)); me = macmesh(); pile(lambda i: link(me, m), 130, 1.2, .8, .6, .05, 90, col=[inner(1.4, .85)]); link(ico(5, lambda p: Vector((p.x * 1.15, p.y * 1.15, max(-.2, p.z * .3)))), m, (0, 0, .5)); render('maccheese')
@pic
def ramen():
    R0(); reset((0, -4.8, 3.6), (0, 0, .5), 66); bowl(1.45, .95, '#1f1f22', m=mat('#c23322', '#a82a1b', 5, .2, coat=.6)); br = mat('#d98a2c', '#c4731c', 4, .15, .3, coat=.3); liquid(1.36, .82, br, .01); n = mat('#f7dc96', '#f0cd7c', 4, .28, .4, coat=.5)
    for i in range(46):
        x0 = U(-.9, .9); P = [(x0 * .9 + .09 * math.sin(j * 1.1 + i) + U(-.02, .02), -1.0 + j * .085 + .05 * math.cos(j * 1.3 + i), .8 + .2 * math.sin(j / 23 * PI) * U(.6, 1.2) + .05 * math.sin(j * 1.7 + i)) for j in range(24)]; tube([p for p in P if math.hypot(p[0], p[1]) < 1.25], .04, n)
    ch = mat('#f0d9b8', '#dcb88c', 5, .4, .4, .3, 14, coat=.2); 
    for k in range(4): link(rbox(.7, .2, .16, .06, 3, lambda p: p + p.normalized() * .02 * nz(p, 6), .08), ch, (-.45 + .06 * k, -.5 + .24 * k, 1.08), (.2, .1, .3))
    w, yk = mat('#fdfaf4', rough=.3, sss=.4), mat('#f39a12', '#f0880a', 6, .15, .4, coat=.6); f = lambda p: Vector((p.x, p.y * 1.25, min(p.z, 0))); link(ico(5, f), w, (.55, -.35, 1.2), (.35, .1, -.4), .4); o = link(lathe([(.001, .04), (.16, .035), (.21, 0)], 32), yk, (.56, -.34, 1.205), (.35, .1, -.4)); g = [mat('#4f9f35', '#a8cf5a', 6, .35, .2)]
    for i in range(24): a, r = U(0, TAU), U(.2, 1.0); link(lathe([(.05, 0), (.065, .02), (.065, .07), (.05, .09), (.04, .07), (.04, .02)], 16), g[0], (r * math.cos(a), r * math.sin(a), 1.1), (U(-.5, .5), U(-.5, .5), 0))
    for i in range(10): a, r = U(0, TAU), U(.2, 1.1); link(lathe([(.001, 0), (.09, 0), (.1, .02), (.09, .04), (.001, .04)], 20), mat('#f0761c', rough=.3, coat=.4), (r * math.cos(a), r * math.sin(a), 1.02), (U(-.4, .4), U(-.4, .4), 0))
    render('ramen')
def cereal(name, mk, n, bc, milk=1, cam=(0, -4.8, 3.6)):
    R0(); reset(cam, (0, 0, .55), 66); bowl(1.5, .9, bc, m=mat(bc, dark2(bc), 5, .2, coat=.6)); objs = pile(mk, n, 1.3, .85, .55, .045, 90, col=[inner(1.5, .9)]); liquid(1.38, .72, mat('#fffdf6', rough=.15, sss=.4, sssr=(1, .95, .9)), .015, 1, 70); render(name)
@pic
def oatrings():
    m = mat('#dea44a', '#b9752a', 5, .6, .2, .9, 24, c3='#cf9138', ramp=(.3, .7)); 
    def ring():
        V, F = [], []; n, k = 28, 12
        for i in range(n):
            a = i * TAU / n
            for j in range(k): b = j * TAU / k; r = .09 * (1 + .12 * nz((math.cos(a) * 3, math.sin(a) * 3, math.sin(b)), 1.4)); x = .17 + r * math.cos(b); V.append((x * math.cos(a), x * math.sin(a), r * math.sin(b)))
        for i in range(n):
            for j in range(k): F.append((i * k + j, ((i + 1) % n) * k + j, ((i + 1) % n) * k + (j + 1) % k, i * k + (j + 1) % k))
        return mesh(V, F)
    st = {}
    def mk(i): st.setdefault('m', None) ; return link(st['m'] if st['m'] and st['m'].users else st.update(m=ring()) or st['m'], bpy.data.materials.get('x') or m2())
    def m2(): q = mat('#dea44a', '#b9752a', 5, .6, .2, .9, 24, c3='#cf9138', ramp=(.3, .7)); q.name = 'x'; return q
    def mk(i):
        if i == 0: st['m'] = ring(); st['q'] = m2()
        return link(st['m'], st['q'])
    cereal('oatrings', mk, 150, '#f4efe4')
@pic
def marshstars():
    st = {}
    def mk(i):
        if i == 0:
            P = [((.27 if k % 2 == 0 else .135) * math.sin(k * PI / 5), (.27 if k % 2 == 0 else .135) * math.cos(k * PI / 5)) for k in range(10)]
            st['s'] = [withmat(extr(P, .15, .035, 3), mat(c, rough=.65, sss=.5, bump=.2, bsc=30)) for c in ('#f774b0', '#7cc8f0', '#ffe25a', '#9fe08a', '#c493ee')]; st['o'] = withmat(ico(4, lambda p: Vector((p.x * .15, p.y * .15, p.z * .12)) * (1 + .12 * nz(p, 3))), mat('#e6b05c', '#c98634', 6, .6, .2, .8, 26))
        return link(st['s'][i % 5] if i % 5 < 2 or i > 95 else st['o'])
    cereal('marshstars', mk, 170, '#ffffff')
@pic
def oats():
    R0(); reset((0, -4.6, 3.6), (0, 0, .5), 66); bowl(1.4, .85, '#e9dfce', m=mat('#d8c8ac', '#c9b795', 8, .4, coat=.3)); m = mat('#eed9ae', '#dcbd86', 6, .55, .4, .7, 10, coat=.25); link(lathe([(.001 + 1.28 * i / 40, .72 + .12 * math.cos(i / 40 * PI / 2)) for i in range(41)], 110, lambda p, a: (p[0], p[1], p[2] + .05 * nz(p, 5) + .03 * nz(p, 12))), m); fl = mat('#f1dcae', '#d9b67c', 5, .7, .3, .5, 16)
    fm = ico(3, lambda p: Vector((p.x * .15, p.y * .11, p.z * .022 + .015 * math.sin(p.x * 3)))); 
    for i in range(170): a = U(0, TAU); r = 1.2 * math.sqrt(U(0, 1)); link(fm, fl, (r * math.cos(a), r * math.sin(a), .8 + .12 * math.cos(r) + U(-.02, .04)), (U(-.5, .5), U(-.5, .5), U(0, 6)))
    bl = mat('#33426e', '#5a6a9a', 4, .5, .2, .2, 10)
    for x, y in ((-.25, -.35), (.05, -.2), (-.1, -.55), (.3, -.45), (.12, .1), (.42, -.15)): link(ico(4, fruitf(.25, .95)), bl, (x, y, 1.0), (U(-.6, .6), U(-.6, .6), 0), .16)
    g = mat('#4f9f35', '#357f24', 4, .3, .2); leaves(2, [g], .11, .35, (-.35, -.1, 1.0), .02, (.1, .4)); render('oats')
@pic
def trailbar():
    R0(); reset((-1.2, -5, 3.4), (0, 0, .3), 66); m = mat('#c98b42', '#a5682a', 5, .5, .2, .8, 14); bits = [mat('#e8c98c', '#d3a860', 8, .6, .3, .5, 16), mat('#7a4320', '#5c2f14', 8, .5, .2, .4, 16), mat('#4a2412', rough=.35, coat=.3), mat('#b0202c', rough=.35, coat=.4), mat('#f0dcae', rough=.6)]
    for k, (x, y, r) in enumerate(((.1, .55, .1), (-.1, -.55, -.12))):
        M = Matrix.Translation((x, y, .28)) @ Euler((0, 0, r)).to_matrix().to_4x4(); o = link(rbox(2.7, .85, .42, .1, 3, lambda p: p + p.normalized() * .05 * nz(p, 5, k), .1), m); o.matrix_world = M; me = [ico(2, lambda p: p * (1 + .2 * nz(p, 2, 3))), ico(3, lambda p: Vector((p.x, p.y * .75, p.z * .25)))]
        for i in range(210): f = rnd.choice(('t', 't', 't', 's', 'e')); X, Y, Z = U(-1.3, 1.3), U(-.4, .4), .2; 
        for i in range(260):
            f = rnd.random(); X, Y, Z = U(-1.3, 1.3), U(-.38, .38), .21
            if f > .7: Y = -.42; Z = U(-.18, .18)
            elif f > .6: X = -1.34; Z = U(-.18, .18)
            j = rnd.choice((0, 0, 0, 1, 2, 3, 4)); q = link(me[1 if j in (0, 4) else 0], None, sc=U(.06, .1) if j else U(.09, .13)); 
            if not q.data.materials: q.data.materials.append(bits[0])
            q.material_slots[0].link = 'OBJECT'; q.material_slots[0].material = bits[j]; q.matrix_world = M @ Matrix.Translation((X, Y, Z)) @ Euler((U(-.5, .5) + (PI / 2 if Y == -.42 else 0), U(-.5, .5), U(0, 6))).to_matrix().to_4x4() @ Matrix.Scale(q.scale[0], 4)
    render('trailbar')
@pic
def saltines():
    R0(); reset((-.7, -5, 3.3), (0, 0, .45), 66); m = mat('#f1d9a4', '#d39a4c', 3.5, .65, .3, .5, 18, c3='#eccd90', ramp=(.42, .74)); sa = mat('#ffffff', rough=.3, sss=.3); hole = mat('#b98a4c', rough=.9)
    def cr(M):
        P = []; N = 6
        for s in range(4):
            a = s * PI / 2
            for j in range(N * 4): t = -.5 + j / (N * 4); r = .5 + .018 * abs(math.sin(j / 4 * PI)); x, y = t, -r; P.append((x * math.cos(a) - y * math.sin(a), x * math.sin(a) + y * math.cos(a)))
        o = link(extr(P, .07, .012, 2), m); o.data = mesh_puff(o.data); o.matrix_world = M
        for i in range(4):
            for j in range(4 if i % 2 else 3): h = link(lathe([(.001, .001), (.022, .001)], 10), hole); h.matrix_world = M @ Matrix.Translation((-.33 + i * .22, (-.33 if i % 2 else -.22) + j * .22, .078))
        for i in range(46): x, y = U(-.45, .45), U(-.45, .45); q = link(rbox(.025, .025, .022, .004, 1), sa); q.matrix_world = M @ Matrix.Translation((x, y, .085)) @ Euler((U(0, 1), U(0, 1), U(0, 3))).to_matrix().to_4x4()
    def mesh_puff(me): return me
    for i in range(6): cr(Matrix.Translation((.45 + U(-.04, .04), .4 + U(-.04, .04), .02 + i * .085)) @ Euler((0, 0, U(-.12, .12))).to_matrix().to_4x4() @ Matrix.Scale(1.45, 4))
    cr(Matrix.Translation((-.55, -.35, .5)) @ Euler((.95, -.08, .45)).to_matrix().to_4x4() @ Matrix.Scale(1.45, 4)); cr(Matrix.Translation((.6, -.95, .04)) @ Euler((.02, 0, -.35)).to_matrix().to_4x4() @ Matrix.Scale(1.45, 4)); render('saltines')
@pic
def chips():
    R0(); reset((0, -4.8, 3.6), (0, 0, .4), 66); ms = [mat('#f0c25a', '#c98a28', 3, .4, .3, .5, 16, c3='#eab54a', ramp=(.35, .75), coat=.15), mat('#f3cb6c', '#d1932e', 3, .4, .3, .5, 16, c3='#efbe58', ramp=(.4, .78), coat=.15)]; me = [withmat(lathe([(.001 + .5 * j / 14, 0) for j in range(15)] + [(.51, .012)] + [(.001 + .5 * j / 14, .024) for j in range(14, -1, -1)], 40, lambda p, a, k=k: (p[0] * (1.1 + .06 * math.sin(3 * a + k)), p[1] * .85 * (1 + .05 * math.cos(2 * a + k)), p[2] + (.45 + .15 * k % 3 * .1) * p[0] * p[0] * (1 if k % 2 else -1) + .3 * p[1] * p[1] + .09 * nz(p, 4, k) + .03 * nz(p, 11, k))), ms[k % 2]) for k in range(6)]
    pile(lambda i: link(me[i % 6], sc=1.05), 60, 1.35, .3, .5, .07, 90, spread=.75); render('chips')
@pic
def popcorn():
    R0(); reset((0, -4.8, 3.4), (0, 0, .5), 66); me = []
    for k in range(6):
        bm = bmesh.new(); 
        for j in range(9):
            q = bmesh.new(); bmesh.ops.create_icosphere(q, subdivisions=3, radius=U(.09, .15)); c = Vector((U(-1, 1), U(-1, 1), U(-1, 1))).normalized() * U(.06, .15)
            for v in q.verts: v.co = v.co * (1 + .25 * nz(v.co, 11, j + k)) + c
            t = bpy.data.meshes.new('t'); q.to_mesh(t); q.free(); bm.from_mesh(t)
        e = bpy.data.meshes.new('p'); bm.to_mesh(e); bm.free(); e.materials.append(mat('#fff8e6', '#f3c95c', 6, .6, .35, .3, 20, sssr=(1, .9, .6), ramp=(.45, .68))); me.append(e)
    bowl(1.35, .95, '#d8322a', m=mat('#d3322a', '#bf2820', 5, .2, coat=.6)); pile(lambda i: link(me[i % 6], sc=1.15), 105, 1.2, .8, .7, .06, 90, col=[inner(1.35, .95)]); render('popcorn')
@pic
def nuts():
    R0(); reset((0, -4.7, 3.5), (0, 0, .4), 68); al = withmat(ico(4, lambda p: Vector((p.x * .17 * (1 - .35 * max(0, p.y)), p.y * .3, p.z * .11 * (1 - .3 * max(0, p.y))))), mat('#a8622c', '#7f431a', 9, .6, .1, .8, 20, wave=None)); ha = withmat(ico(4, lambda p: Vector((p.x, p.y, p.z * (1.1 if p.z > 0 else .9))) * .2), mat('#b06a30', '#8a4c1e', 5, .45, .1, .3, 14, coat=.2)); pn = withmat(ico(4, lambda p: Vector((p.x * .13, p.y * .19, p.z * .13))), mat('#ecc182', '#dba860', 5, .45, .3, .2, 14)); 
    c = mat('#f0d8a8', '#e3c288', 5, .45, .4, .15, 10); V = []; me = ico(4, lambda p: ((lambda a, r: Vector(((.2 + r * p.x) * math.cos(a) - .16, (.2 + r * p.x) * math.sin(a), r * p.z)))(p.y * 1.25, .095 * math.sqrt(max(0, 1 - abs(p.y) ** 3)) + .0 + .012 * p.y))); me.materials.append(c); wl = withmat(ico(5, lambda p: Vector((p.x * .24, p.y * .3, max(-.03, p.z * .16))) * (1 + .3 * nz(p, 4.5) - .25 * math.exp(-(p.x / .1) ** 2))), mat('#b27a40', '#8a5526', 7, .55, .1, .5, 14))
    L = [al, ha, me, pn, me, al, wl, pn, ha]; pile(lambda i: link(L[i % 9], sc=1.15), 120, 1.4, .3, .5, .04, 90, spread=.75); render('nuts')
@pic
def chocolate():
    R0(); reset((-1.2, -5, 3.6), (0, 0, .3), 66); m = mat('#5b2f17', '#4f2712', 3, .28, .15, .08, 8, coat=.35); sq = rbox(.62, .62, .2, .05, 4); 
    def slab(M, a, b):
        for i in range(a):
            for j in range(b): o = link(sq, m); o.matrix_world = M @ Matrix.Translation((i * .6, j * .6, .1)); 
        b0 = link(rbox(a * .6 + .03, b * .6 + .03, .12, .02, 2), m); b0.matrix_world = M @ Matrix.Translation(((a - 1) * .3, (b - 1) * .3, .05)); 
    slab(Matrix.Translation((-.9, -.1, .05)) @ Euler((0, 0, .1)).to_matrix().to_4x4(), 4, 3); slab(Matrix.Translation((-.8, -1.1, .12)) @ Euler((.1, -.1, .35)).to_matrix().to_4x4(), 2, 1); slab(Matrix.Translation((.7, -1.05, .1)) @ Euler((.12, .1, -.4)).to_matrix().to_4x4(), 1, 1); ml = mat('#7f4522', '#6d3a1b', 4, .4, .2)
    for i in range(26): a = U(0, TAU); tube([(U(-1.3, 1.5) , -1.35 + U(-.2, .3), .06)] * 1 + [(U(-1.3, 1.5), -1.35, .1)], .01, ml) if 0 else None
    render('chocolate')
@pic
def gummies():
    R0(); reset((0, -4.6, 3.6), (0, 0, .3), 68, world=1.1); cs = ['#e8202c', '#f7a50c', '#3fae2a', '#f7d516', '#f2f0d8', '#ee4a8c']; P = [((0, 0, 0), (.17, .14, .2)), ((0, 0, .29), (.135, .125, .13)), ((-.1, 0, .41), (.05, .045, .05)), ((.1, 0, .41), (.05, .045, .05)), ((0, -.13, .27), (.06, .05, .05)), ((-.15, -.1, .07), (.055, .09, .06)), ((.15, -.1, .07), (.055, .09, .06)), ((-.12, -.12, -.16), (.075, .12, .07)), ((.12, -.12, -.16), (.075, .12, .07))]
    mb = bpy.data.metaballs.new('b'); mo = bpy.data.objects.new('b', mb); bpy.context.scene.collection.objects.link(mo); mb.resolution = .03; mb.render_resolution = .03
    for c, s in P: e = mb.elements.new(type='ELLIPSOID'); e.co = c; e.size_x, e.size_y, e.size_z = [v * 1.35 for v in s]; e.radius = 1; e.stiffness = 1.6
    mb.threshold = .35; bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); base = bpy.data.meshes.new_from_object(mo.evaluated_get(dg)); bpy.data.objects.remove(mo); me = []
    for c in cs: q = base.copy(); q.materials.clear(); q.materials.append(mat(c, rough=.18, trans=.55, ior=1.38, sss=.5, bump=.1, bsc=12)); me.append(q)
    print('gummy verts', len(base.vertices)); pile(lambda i: link(me[(i * 7) % 6], sc=.95), 62, 1.3, .3, .5, .07, 90, spread=.8); render('gummies')
@pic
def bakedbeans():
    R0(); reset((0, -4.6, 3.6), (0, 0, .5), 66); bowl(1.4, .85, '#f3ead8', m=mat('#e9dcc2', '#dccbaa', 6, .35, coat=.4)); m = mat('#b0602c', '#8f4418', 5, .15, .3, .05, 9, coat=.9); s = mat('#7f2f0c', '#6a240a', 4, .1, .3, coat=.9); me = ico(3, lambda p: Vector((p.x * .14 - .03 * (1 - p.y * p.y), p.y * .21, p.z * .12))); pile(lambda i: link(me, m), 210, 1.2, .8, .6, .025, 90, col=[inner(1.4, .85)]); liquid(1.3, .69, s, .03, 1); render('bakedbeans')
@pic
def corn():
    R0(); reset((0, -5.2, 3.2), (0, 0, .45), 66); m = [mat('#fbd02c', '#f2b712', 4, .22, .45, .06, 9, coat=.6, sssr=(1, .7, .1)), mat('#fddb52', '#f6c224', 4, .22, .45, .06, 9, coat=.6, sssr=(1, .7, .1))]; k = [withmat(ico(3, lambda p: Vector((math.copysign(abs(p.x) ** .7, p.x) * .085, math.copysign(abs(p.y) ** .7, p.y) * .1, p.z * .09))), q) for q in m]
    def cob(M, L=2.6, R=.4):
        c = link(lathe(smoothp([(.001, -L / 2), (R * .7, -L / 2 + .05), (R * .8, 0), (R * .55, L / 2 - .3), (.001, L / 2)], 6), 32), k[0].materials[0]); c.matrix_world = M
        for i in range(27):
            z = -L / 2 + .09 + i * (L - .15) / 27; r = R * (1 - max(0, (z / (L / 2) - .3) / .7) ** 2.4 * .75) * (1 if z > -L / 2 + .2 else .93)
            for j in range(14): a = (j + .0) * TAU / 14 + .02 * math.sin(i); s = r / R; o = link(k[(i * 5 + j * 3) % 2]); o.matrix_world = M @ Matrix.Translation((r * math.cos(a), r * math.sin(a), z)) @ Euler((0, PI / 2, a), 'XYZ').to_matrix().to_4x4() @ Matrix.Diagonal((1, .98 * s + .02, 1.1, 1))
    cob(Matrix.Translation((.1, .35, .45)) @ Euler((0, PI / 2 - .05, .22)).to_matrix().to_4x4()); h = [mat('#a8cf62', '#7fae3a', 7, .45, .3, .3, 12, wave=('X', .5)), mat('#8fbf4a', '#5f932a', 7, .45, .3, .3, 12, wave=('X', .5))]
    for i, (x, y, r, w) in enumerate(((-.6, .75, -1.2, .3), (-.75, .05, -1.95, .28), (-.9, .4, -1.55, .36))): subd(link(leafm(w, 1.9, .2, .5, .02, seed=i), h[i % 2], (x, y, .35), (.12, .1 * i, r + PI)), 1)
    objs = pile(lambda i: link(k[i % 2], sc=1.35), 130, 1.2, .02, .3, .02, 60, col=[floorp(), hidden(lathe([(.75, 0), (.75, 6)], 30))], spread=.55)
    for o in objs: o.location.y -= .75; o.location.x += .25
    render('corn')
@pic
def tomato():
    R0(); reset((0, -5.4, 2.6), (0, 0, .7), 66); m = mat('#d3200f', '#e23a1c', 2, .14, .3, coat=.7); g = mat('#4d8c34', '#377026', 8, .5, .15); f = fruitf(.2, .84, .04, .035, 5)
    def tom(loc, s, rot=(0, 0, 0)):
        M = Matrix.Translation(loc) @ Euler(rot).to_matrix().to_4x4() @ Matrix.Scale(s, 4); o = link(ico(6, f), m); o.matrix_world = M
        for i in range(6): a = i * TAU / 6; o = link(leafm(.09, .62, U(.05, .5), .3, .02), g); o.matrix_world = M @ Matrix.Translation((0, 0, .68)) @ Euler((U(.0, .35), 0, a)).to_matrix().to_4x4()
        t = tube([(0, 0, .64), (.02, .02, .85), (.12, .04, 1.02)], .05, g); t.matrix_world = M
    tom((-.65, .5, .78), .95); tom((.85, .65, .7), .85, (.1, .2, 1)); fl = mat('#e2401f', '#c92a12', 5, .15, .4, .2, 9, coat=.7); se = mat('#f3c25a', rough=.25, coat=.5, sss=.3); gel = mat('#e8582a', rough=.06, coat=.9, sss=.5); M = Matrix.Translation((.15, -.75, .62)) @ Euler((1.0, .0, .1)).to_matrix().to_4x4() @ Matrix.Scale(.78, 4); o = link(ico(5, lambda p: Vector(f(p)) if p.z < 0 else Vector((p.x, p.y, 0))), m); o.matrix_world = M; o = link(lathe([(.001, .0), (.95, .0), (.99, -.02)], 60), fl); o.matrix_world = M @ Matrix.Translation((0, 0, .012))
    for i in range(5):
        a = i * TAU / 5; P = [(.55 * math.cos(a) + .27 * math.cos(b) * (1.0), .55 * math.sin(a) + .27 * math.sin(b)) for b in [j * TAU / 20 for j in range(20)]]; o = link(extr(P, .03, .015, 2), gel); o.matrix_world = M @ Matrix.Translation((0, 0, .005))
        for j in range(8): b, r = U(0, TAU), U(.03, .2); o = link(ico(2, lambda p: Vector((p.x * .03, p.y * .05, p.z * .02))), se); o.matrix_world = M @ Matrix.Translation((.55 * math.cos(a) + r * math.cos(b), .55 * math.sin(a) + r * math.sin(b), .04)) @ Euler((0, 0, U(0, 6))).to_matrix().to_4x4()
    link(leafm(.24, .6, .2, .3, .02), mat('#4f9f35', '#357f24', 4, .28, .2), (1.1, -.6, .12), (.2, 0, -.8)); render('tomato')
@pic
def noodlesoup():
    R0(); reset((0, -4.8, 3.5), (0, 0, .5), 66); bowl(1.5, .85, '#ffffff', m=mat('#f7f2e8', rough=.2, coat=.5)); liquid(1.4, .72, mat('#e8a834', '#dc9420', 3, .22, .3, coat=.15), .02); n = mat('#f7e2a2', '#efd488', 4, .3, .4, coat=.4)
    for i in range(34): a, r = U(0, TAU), U(0, .95); d = U(0, TAU); q = U(.25, .5); tube([(r * math.cos(a) + math.cos(d) * t * q + .1 * math.sin(t * 5 + i), r * math.sin(a) + math.sin(d) * t * q + .08 * math.cos(t * 4 + i), .73 + .05 * math.sin(t * 4 + i) + U(0, .05)) for t in (-1, -.6, -.2, .2, .6, 1)], .055, n)
    ch = mat('#f1dcbc', '#dfbd90', 5, .45, .4, .4, 14); ca = mat('#ef7a1a', '#e2690c', 5, .3, .3, coat=.5); ce = mat('#a9cc5c', '#84b03a', 5, .35, .3, coat=.4); pr = mat('#3f8f2a', rough=.5)
    for i in range(9): a, r = i * 2.4, .25 + .1 * i; link(rbox(U(.3, .42), .26, .2, .07, 3, lambda p, k=i: p + p.normalized() * .05 * nz(p, 5, k), .07), ch, (r * math.cos(a), r * math.sin(a), .8), (U(-.2, .2), U(-.2, .2), U(0, 3)))
    for i in range(13): a, r = i * 2.1 + 1, .2 + .08 * i; link(lathe([(.001, 0), (.14, 0), (.15, .02), (.15, .07), (.14, .09), (.001, .09)], 24), ca, (r * math.cos(a), r * math.sin(a), .75), (U(-.35, .35), U(-.35, .35), 0))
    for i in range(10): a, r = i * 1.7 + 2, .3 + .08 * i; o = link(lathe([(.1, 0), (.15, 0), (.15, .1), (.1, .1), (.1, 0)], 20, lambda p, q: (p[0], p[1] if p[1] > 0 else p[1] * .2, p[2])), ce, (r * math.cos(a), r * math.sin(a), .76), (U(-.3, .3), U(-.3, .3), U(0, 6)))
    for i in range(40): a, r = U(0, TAU), 1.25 * math.sqrt(U(0, 1)); link(leafm(.025, .06, 0, 0, 0, 4, 2), pr, (r * math.cos(a), r * math.sin(a), .86), (0, 0, U(0, 6)))
    render('noodlesoup')
@pic
def tuna():
    R0(); reset((0, -4.8, 3.3), (0, 0, .35), 66); link(lathe(smoothp([(.001, .06), (.9, .06), (1.35, .1), (1.6, .2), (1.62, .18), (1.35, .03), (.9, 0), (.001, 0)], 5), 80), mat('#fbf8f2', rough=.15, coat=.5)); m = mat('#eec6a4', '#d99f78', 5, .4, .5, .6, 14, wave=('X', 2), coat=.3)
    for i in range(38): a = U(0, TAU); r = 1.0 * math.sqrt(U(0, 1)); link(rbox(U(.3, .55), U(.2, .35), U(.12, .22), .05, 2, lambda p, k=i: p + p.normalized() * .07 * nz(p, 5, k), .07), m, (r * math.cos(a), r * math.sin(a), .2 + (1 - r) * .55 * U(.4, 1)), (U(-.4, .4), U(-.4, .4), U(0, 3)))
    g = mat('#4d9c34', '#377a26', 8, .4, .2); leaves(5, [g], .15, .4, (.15, -.2, .75), .02, (.1, .8), ruff=.06); halfcitrus(.4, (1.05, -.75, .4), (.95, 0, .3), mat('#f9d71c', '#f2c60d', 3, .3, .25, .7, 55, coat=.3), mat('#fff08a', '#ffe14d', 12, .18, .5, .5, 20, coat=.8)); render('tuna')
@pic
def loaf():
    R0(); reset((-1.6, -5, 3), (0, 0, .5), 66); m = mat('#e08f84', '#cf7468', 7, .32, .5, .25, 16, coat=.35, c3='#d98378'); link(rbox(1.5, 1.15, 1.0, .14, 4), m, (.6, .25, .52), (0, 0, .08)); cr = mat('#a8502c', '#c9705a', 4, .3, .4, .3, 14, coat=.5)
    for i in range(4): link(rbox(.14, 1.15, 1.0, .05, 3), m if i % 2 == 0 else m, (-.42 - i * .3, .1 - i * .1, .52 - .07 * i), (0, -.28 - .17 * i, .05))
    g = mat('#4d9c34', '#377a26', 8, .4, .2); leaves(7, [g], .16, .5, (.2, -.95, .1), .05, (.1, .8), ruff=.07); render('loaf')
@pic
def peach():
    R0(); reset((0, -5.2, 2.8), (0, 0, .65), 66); m = mat('#f9b03c', '#d8432c', 1.3, .6, .35, .1, 60, sheen=.6, c3='#f28a34', ramp=(.35, .7)); f = lambda p: Vector(fruitf(.22, .95, .05)(p)) * (1 - .09 * math.exp(-(p.x / .09) ** 2) * (p.y < .1)); link(ico(6, f), m, (-.6, .6, .88), (0, 0, .5), .95); g = mat('#4f9438', '#3a7a28', 5, .35, .2); leaves(2, [g], .2, .85, (-.6, .6, 1.62), .02, (.0, .3), fold=.3); s = mat('#fcb23a', '#f59a1c', 3, .16, .6, .08, 6, coat=.7, sssr=(1, .6, .15)); r = mat('#e0562c', rough=.3, sss=.4, coat=.4)
    def wedge(loc, rot, k=1):
        V = []; me = ico(5, lambda p: Vector((p.x * .28 * (1 - abs(p.y) ** 2.2) ** .5 if abs(p.y) < 1 else 0, p.y * .82, (p.z * .42 + .42 * (1 - p.y ** 2) ** .5 * .8 if p.z > 0 else p.z * .1 + .28 * (1 - p.y ** 2) ** .5)))); link(me, s, loc, rot, k)
    for i, (x, y, z, a) in enumerate(((.55, -.05, .1, .3), (.95, -.15, .12, .55), (1.3, -.45, .1, .9), (-.05, -.6, .08, 1.2), (.45, -.85, .1, 1.35), (.7, -.4, .42, .9))): wedge((x, y, z), (.0, .5 if i % 2 else -.3, a), 1.0)
    render('peach')
@pic
def veggies():
    R0(); reset((0, -5.4, 3.0), (0, 0, .6), 64); ca = mat('#f07c1c', '#e2660a', 3, .4, .3, .3, 9, wave=('Z', 3)); g = mat('#5aa23a', '#3f8428', 6, .45, .2); ce = mat('#b5d56a', '#8fbb44', 8, .35, .4, wave=('X', 1), coat=.3); on = mat('#d99a4c', '#b9722c', 5, .3, .2, .1, 8, wave=('X', 1), coat=.4)
    def carrot(loc, rot, s=1):
        M = Matrix.Translation(loc) @ Euler(rot).to_matrix().to_4x4() @ Matrix.Scale(s, 4); o = link(lathe(smoothp([(.001, -1.25), (.06, -1.1), (.16, -.5), (.24, .2), (.27, .6), (.2, .75), (.001, .72)], 7), 40, lambda p, a: (p[0], p[1], p[2])), ca); o.matrix_world = M
        for i in range(7): a = i * 2.4; t = tube([(0, 0, .7), (.08 * math.cos(a), .08 * math.sin(a), 1.0), (.28 * math.cos(a), .28 * math.sin(a), 1.5)], .025, g); t.matrix_world = M
    carrot((-.2, -.75, .3), (0, PI / 2 + .02, .15), 1.0); carrot((.1, -1.15, .26), (0, PI / 2, -.12), .85); link(ico(6, lambda p: Vector((p.x, p.y, p.z * .85 + .28 * math.exp(-(math.hypot(p.x, p.y) / .16) ** 2) * (p.z > 0)))), on, (-.95, .35, .68), sc=.75)
    for i in range(4): tube([(.55 + .16 * i, .55, .1), (.58 + .17 * i, .5, .8), (.62 + .2 * i, .48, 1.5)], .12, ce); leaves(4, [g], .16, .4, (.62 + .2 * i, .48, 1.5), .02, (.4, 1.0), ruff=.08)
    tm = mat('#d3200f', '#e23a1c', 2, .14, .3, coat=.7); link(ico(5, fruitf(.2, .84, .04, .035)), tm, (.15, .25, .5), sc=.52); render('veggies')
@pic
def flour():
    R0(); reset((0, -4.9, 3.3), (0, 0, .5), 66); bowl(1.35, .8, '#7fa4c4', m=mat('#7d9fbd', '#6e91b0', 5, .25, coat=.5)); link(lathe([(.001 + 1.25 * i / 40, .62 + .75 * math.exp(-(i / 40 * 1.7) ** 2)) for i in range(41)], 100, lambda p, a: (p[0], p[1], p[2] + .035 * nz(p, 5) + .02 * nz(p, 14))), mat('#fffcf5', '#f8f1e4', 5, .95, .3, .5, 40)); sc = mat('#b98a55', '#a37543', 4, .5, wave=('X', 2)); tube([(.35, -.2, 1.15), (.8, .2, 1.45), (1.5, .8, 1.95)], .07, sc); link(ico(4, lambda p: Vector((p.x * .4, p.y * .28, p.z * .16 if p.z < 0 else -p.z * .05))), sc, (.25, -.3, 1.15), (.2, -.5, .7)); render('flour')
@pic
def sugar():
    R0(); reset((0, -5, 3.2), (0, 0, .4), 66, world=.6); m = mat('#ffffff', '#f6f4f0', 40, .5, .6, 1, 60, sssr=(1, 1, 1)); me = rbox(.42, .42, .42, .03, 2, lambda p: p + p.normalized() * .01 * nz(p, 20), .06); pile(lambda i: link(me, m), 26, 1.0, .3, .5, .16, 90, spread=.85); render('sugar')
@pic
def salt():
    R0(); reset((0, -5.2, 2.5), (0, 0, .75), 66, world=.8); link(lathe(smoothp([(.001, 0), (.42, 0), (.46, .08), (.36, 1.2), (.34, 1.25)], 5), 60), glass()); link(lathe(smoothp([(.001, .06), (.38, .06), (.41, .12), (.36, .8), (.001, .84)], 5), 60), mat('#ffffff', rough=.8, sss=.4, bump=.5, bsc=50)); link(lathe(smoothp([(.37, 1.2), (.38, 1.42), (.3, 1.6), (.001, 1.66)], 6), 60), mat('#d8dcdf', metal=1, rough=.18))
    m = mat('#ffffff', rough=.4, sss=.5); me = rbox(.035, .035, .035, .004, 1); link(ico(5, lambda p: Vector((p.x * .75, p.y * .5, max(0, p.z * .16)))), mat('#ffffff', rough=.9, sss=.4, bump=1, bsc=60), (.75, -.45, 0))
    for i in range(420): a = U(0, TAU); r = math.sqrt(U(0, 1)) * 1.0; link(me, m, (.75 + r * .8 * math.cos(a), -.45 + r * .55 * math.sin(a), .02 + .15 * (1 - r)), (U(0, 3), U(0, 3), U(0, 3)))
    render('salt')
@pic
def oil():
    R0(); reset((0, -5.6, 2.2), (0, 0, .85), 64, world=1); link(lathe(smoothp([(.001, .03), (.5, .03), (.75, .35), (.78, .9), (.45, 1.35), (.3, 1.6), (.34, 1.8)], 7), 60), glass()); link(lathe(smoothp([(.001, .06), (.48, .06), (.72, .37), (.74, .85), (.6, 1.1), (.001, 1.1)], 7), 60), mat('#f6c01c', rough=.02, trans=.9, ior=1.47)); 
    pe = mat('#fbc81c', '#f0a50c', 5, .5, .3); ce = mat('#4a2a14', '#2f1a0c', 20, .8, bump=1, bsc=24)
    for q, (x, y, z, s) in enumerate(((1.15, -.3, .55, .55), (-1.15, -.35, .42, .42))):
        M = Matrix.Translation((x, y, z)) @ Euler((1.0, .15 * (1 - 2 * q), .2)).to_matrix().to_4x4() @ Matrix.Scale(s, 4); o = link(ico(5, lambda p: Vector((p.x * .5, p.y * .5, p.z * .16))), ce); o.matrix_world = M
        for ring in range(2):
            for i in range(19): a = (i + ring * .5) * TAU / 19; o = link(leafm(.11, .62, .1, .2, 0, 8, 4), pe); o.matrix_world = M @ Matrix.Translation((.42 * math.cos(a), .42 * math.sin(a), -.04 * ring)) @ Euler((.25 - ring * .2, 0, a - PI / 2)).to_matrix().to_4x4()
    render('oil')
@pic
def chili():
    R0(); reset((0, -5.2, 2.6), (0, 0, .5), 66); m = mat('#d3140c', '#b50d08', 2, .12, .25, coat=.8); g = mat('#5a9a3a', '#42802a', 5, .4, .2)
    for i, (x, y, z, r, s) in enumerate(((-.2, .3, .2, .3, 1.1), (.1, -.25, .2, -.35, 1.05), (0, .05, .5, .95, .95))):
        P = [(-1.2 + 2.4 * t, .28 * math.sin(t * PI) + .1 * math.sin(t * 5), .0 + .1 * math.sin(t * 3)) for t in [k / 14 for k in range(15)]]; o = tube(P, lambda t: .26 * (1 - t) ** .55 * min(1, .72 + t * 3) + .004, m); o.location = (x, y, z); o.rotation_euler = (0, 0, r); o.scale = (s, s, s); q = tube([(-1.62, -.14, .08), (-1.4, -.05, .02), (-1.18, .0, 0)], lambda t: .05 + .14 * t ** 3, g); q.location = o.location; q.rotation_euler = o.rotation_euler; q.scale = o.scale
    render('chili')
@pic
def jerky():
    R0(); reset((-.4, -4.8, 3.6), (0, 0, .25), 66); m = [mat('#6a2414', '#3a120a', 4, .3, .15, .9, 9, coat=.4, wave=('Y', 4)), mat('#7a2e1a', '#4a180c', 4, .3, .15, .9, 9, coat=.4, wave=('Y', 4))]
    for i in range(11): k = i; o = link(rbox(U(1.7, 2.4), U(.45, .7), .1, .03, 2, lambda p, k=k: p + Vector((0, .1 * nz(p, 1.6, k), .16 * nz(p, 1.5, k + 4) + .05 * nz(p, 4, k))) + Vector((p.x, p.y, 0)).normalized() * .07 * nz(p, 5, k), .09), m[i % 2], (U(-.35, .35), U(-.55, .55), .1 + i * .075), (U(-.12, .12), U(-.12, .12), U(-.45, .45) + (1.2 if i % 4 == 3 else 0)))
    render('jerky')
@pic
def pear():
    R0(); reset((0, -5.4, 2.5), (0, 0, .8), 64); m = mat('#b9cc3c', '#d8d45a', 2, .32, .35, .15, 40, c3='#a5bf32', coat=.35); g = mat('#3f8a2c', '#2c6e20', 4, .3, .2, .3, 16); f = lambda p: Vector((p.x * (.95 - .32 * smooth(p.z)), p.y * (.95 - .32 * smooth(p.z)), p.z * 1.25 + .2 * max(0, p.z)))
    smooth = lambda z: max(0, min(1, (z + .1) / .8)) ** 1.3 * (1.25 if z < .8 else 1.1); link(ico(6, f), m, (-.35, .3, .95), (.05, .1, 0), .78); w = mat('#5a3a20', rough=.8); tube([(-.27, .28, 2.0), (-.22, .26, 2.2), (-.1, .22, 2.4)], .035, w); link(ico(6, lambda p: Vector(f(p)) if p.y > 0 else Vector((f(p)[0], 0, f(p)[2]))), m, (.65, -.1, .7), (-.75, .35, -.1), .68)
    fl = mat('#fbf5d8', '#f3e9bc', 4, .35, .5, .15, 14); P = [(lambda z: ((.93 - .32 * smooth(z)) * math.sqrt(max(0, 1 - z * z)) * .95, z * 1.22 + .2 * max(0, z)))(math.cos(i * PI / 24)) for i in range(25)]; P = P + [(-x, z) for x, z in P[-2:0:-1]]; o = link(extr(P, .012, .004, 1), fl); o.matrix_world = Matrix.Translation((.65, -.1, .7)) @ Euler((-.75, .35, -.1)).to_matrix().to_4x4() @ Matrix.Scale(.68, 4) @ Euler((PI / 2, 0, 0)).to_matrix().to_4x4()
    leaves(5, [g], .3, .85, (-.6, -.75, .12), .05, (.05, .5), ruff=.05, fold=.2); render('pear')
if __name__ == '__main__':
    N = [a for a in sys.argv[1:] if not a.startswith('-')] or [k for k in PIC if not os.path.exists(f'{OUT}/{k}.webp')]
    for k in N:
        try: PIC[k]()
        except Exception as e: import traceback; print('FAULT', k, e); traceback.print_exc(limit=-3)
