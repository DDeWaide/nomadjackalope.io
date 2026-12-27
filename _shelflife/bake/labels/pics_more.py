# The second round of pictures: soups by colour, beans, fruit, cereals, biscuits, sweets, pasta, spices, plants. python3 pics_more.py [name ...]
from pics import *
R0 = lambda k=5: rnd.seed(k)
def reg(name, f, *a, **k): PIC[name] = lambda: f(name, *a, **k)
bean = lambda s=1: ico(3, lambda p: Vector((p.x * .13 * s - .035 * s * (1 - p.y * p.y), p.y * .21 * s, p.z * .12 * s)))
peaq = lambda s=1: ico(3, lambda p: p * .16 * s * (1 + .06 * nz(p, 2)))
cube = lambda s, k=0: rbox(s, s * U(.7, 1), s * U(.6, .9), s * .16, 3, lambda p: p + p.normalized() * .09 * s * nz(p, 4 / s * .3, k), s * .3)
def ringm(r, t, n=36): return lathe([(r + t * math.cos(a), t * math.sin(a)) for a in [k * TAU / 14 for k in range(15)]], n)
def scatter(make, n, R, z, tilt=.35):
    for i in range(n): a = U(0, TAU); r = R * math.sqrt(U(0, 1)); o = make(i); o.location = (r * math.cos(a), r * math.sin(a), z + U(-.03, .06)); o.rotation_euler = (U(-tilt, tilt), U(-tilt, tilt), U(0, TAU))
def herb(n=40, R=1.25, z=.86):
    g = mat('#3f8f2a', '#2f7420', 5, .5); me = leafm(.028, .07, 0, 0, 0, 4, 2)
    for i in range(n): a, r = U(0, TAU), R * math.sqrt(U(0, 1)); link(me, g, (r * math.cos(a), r * math.sin(a), z), (0, 0, U(0, 6)))
def soup(name, c1, c2, bits=(), bowlc='#f7f2e8', swirl=None, cut=None, hb=1):
    R0(); reset((0, -4.8, 3.5), (0, 0, .5), 66); bowl(1.5, .85, bowlc, m=mat(bowlc, rough=.2, coat=.5)); liquid(1.4, .74, mat(c1, c2, 3, .42, .4, .1, 7, coat=.06), .045)
    if swirl: m = mat(swirl, rough=.3, sss=.3); tube([(r * math.cos(a), r * math.sin(a), .775) for r, a in [(.12 + .8 * t, t * 13) for t in [k / 60 for k in range(61)]]], lambda t: .06 * (1 - t) + .018, m)
    if cut: cut()
    for mk, n, R, z in bits: scatter(mk, n, R, z)
    if hb: herb(hb if hb > 1 else 34)
    render(name)
M = {}
def mm(k, *a, **q):          # one material per scene and key
    if M.get('_s') is not bpy.context.scene or k not in M or not alive(M[k]): M[k] = mat(*a, **q); M['_s'] = bpy.context.scene
    return M[k]
def alive(m):
    try: m.name; return True
    except ReferenceError: return False
def bit(key, me, *a, **q):   # mesh built once per scene
    def f(i):
        k = 'me' + key
        if k not in M or not alive(M[k]): M[k] = me()
        o = link(M[k]); 
        if not M[k].materials: M[k].materials.append(mat(*a, **q))
        return o
    return f
carrot = lambda n=10, R=1.1, z=.79: (bit('car', lambda: lathe([(.001, 0), (.15, 0), (.16, .02), (.16, .08), (.14, .1), (.001, .1)], 24), '#ef7a1a', '#e2690c', 5, .3, .3, coat=.5), n, R, z)
potato = lambda n=8, R=1.0, z=.78: (bit('pot', lambda: cube(.34), '#f3dc9c', '#e6c878', 4, .45, .4), n, R, z)
beef = lambda n=9, R=.95, z=.82: (bit('beef', lambda: cube(.4, 3), '#7a4224', '#54290f', 6, .6, .15, 1, 14), n, R, z)
peab = lambda n=16, R=1.15, z=.78: (bit('pea', lambda: peaq(.62), '#6fb52e', '#549a22', 5, .3, .35, coat=.4), n, R, z)
kid = lambda n=16, R=1.1, z=.78, c='#7a1a18': (bit('kid', lambda: bean(.95), c, dark_(c), 5, .2, .2, coat=.8), n, R, z)
cornk = lambda n=18, R=1.15, z=.79: (bit('ck', lambda: ico(3, lambda p: Vector((p.x * .08, p.y * .095, p.z * .07))), '#fbd02c', '#f2b712', 4, .25, .4, coat=.5), n, R, z)
mush = lambda n=9, R=1.0, z=.79: (bit('mu', lambda: extr([(-.26, .1), (-.2, .24), (0, .3), (.2, .24), (.26, .1), (.1, .06), (.08, -.24), (-.08, -.24), (-.1, .06)], .05, .02), '#e8d9c0', '#b89a78', 7, .5, .3), n, R, z)
def dark_(c, k=.7): c = c.lstrip('#'); return '#' + ''.join('%02x' % int(int(c[i:i + 2], 16) * k) for i in (0, 2, 4))
reg('s_tomato', soup, '#d8381a', '#c42a10', (), '#f7f2e8', '#fff0dc'); reg('s_mushroom', soup, '#e6d6b8', '#d8c4a0', (mush(),)); reg('s_stew', soup, '#8a4a20', '#6a3212', (beef(), carrot(9), potato(8), peab(14)))
reg('s_chili', soup, '#a8341a', '#7a200e', (kid(26), beef(7, 1, .78), cornk(8)), '#2f2a28'); reg('s_minestrone', soup, '#d8621e', '#b8440f', (kid(10, 1.1, .78, '#e8d8b8'), carrot(8), peab(12), (bit('zu', lambda: lathe([(.001, 0), (.15, 0), (.16, .05), (.001, .06)], 20), '#a8c85a', '#6a9a34', 6, .35, .3), 9, 1.05, .8)))
reg('s_chowder', soup, '#f8efda', '#efe0c0', (potato(10), cornk(16), (bit('ba', lambda: cube(.17), '#b8543a', '#8a3020', 9, .4), 9, 1, .82)), '#3a5f7a'); reg('s_splitpea', soup, '#8a9a38', '#748428', (carrot(6), (bit('ham', lambda: cube(.2), '#e08a80', '#c86a60', 6, .4, .3), 10, 1, .82))); reg('s_squash', soup, '#f0941e', '#e07f10', (), '#e8e0cc', '#fff2dc')
reg('s_lentil', soup, '#b87a34', '#96591e', (carrot(7), (bit('le', lambda: ico(2, lambda p: Vector((p.x * .07, p.y * .07, p.z * .03))), '#8a6a2a', '#6a4c18', 6, .4), 90, 1.25, .77)), hb=70); reg('s_celery', soup, '#dfe0b0', '#cdd094', (peab(6), (bit('ce', lambda: cube(.16), '#a9cc5c', '#84b03a', 5, .4, .3), 18, 1.1, .79)))
def rings(name, c='#e0461c', shape='ring'):
    R0(); reset((0, -4.6, 3.6), (0, 0, .5), 66); bowl(1.45, .85, '#ffffff'); liquid(1.34, .66, mat('#e0521c', '#c83c0e', 4, .2, .35, .3, 8, coat=.6), .04); m = mat('#f08a3a', '#e8702a', 4, .25, .4, coat=.6)
    me = ringm(.13, .042, 24) if shape == 'ring' else rbox(.36, .36, .13, .055, 3); pile(lambda i: link(me, m), 130 if shape == 'ring' else 46, 1.2, .8, .7, .03, 70, col=[inner(1.45, .85)]); render(name)
reg('s_rings', rings); reg('s_ravioli', rings, shape='sq')
def beans(name, c, c2, me=None, sz=1, n=190, bc='#f3ead8'):
    R0(); reset((0, -4.6, 3.6), (0, 0, .5), 66); bowl(1.4, .85, bc, m=mat(bc, rough=.3, coat=.4)); m = mat(c, c2, 5, .22, .25, .05, 9, coat=.7); q = (me or bean)(sz); pile(lambda i: link(q, m), n, 1.2, .8, .6, .025, 80, col=[inner(1.4, .85)]); render(name)
reg('b_black', beans, '#2a2028', '#140e14'); reg('b_kidney', beans, '#7a1a1c', '#5a0e12'); reg('b_white', beans, '#efe4c8', '#e0d0a8', bc='#4a6a7a'); reg('b_chick', beans, '#e0bc78', '#cfa45a', peaq, 1.05, 170, '#4a5a6a'); reg('b_lima', beans, '#b8cc84', '#a0b868', None, 1.2, 140)
def greenbeans(name):
    R0(); reset((0, -5, 3.4), (0, 0, .4), 66); m = [mat('#4f9a2a', '#3c801e', 5, .35, .3, .15, 12, coat=.4), mat('#68b03a', '#509628', 5, .35, .3, .15, 12, coat=.4)]
    for i in range(34): a = U(-.5, .5) + (PI if i % 2 else 0); y = U(-.8, .8); z = .1 + .8 * U(0, 1) * (1 - abs(y)); o = tube([(-.95 + 1.9 * t, .12 * math.sin(t * PI), .03 * math.sin(t * 9)) for t in [k / 8 for k in range(9)]], lambda t: .085 * min(1, 8 * t + .2, 8 * (1 - t) + .15), m[i % 2]); o.location = (U(-.3, .3), y, z); o.rotation_euler = (U(-.2, .2), U(-.12, .12), a)
    render(name)
reg('greenbeans', greenbeans)
def olives(name, c='#6f8a2a', c2='#566e1c', pim='#d8301c'):
    R0(); reset((0, -4.8, 3.2), (0, 0, .4), 66); m = mat(c, c2, 5, .22, .3, .08, 10, coat=.7); r = mat(pim, rough=.3, sss=.3, coat=.5); f = lambda p: Vector((p.x * .3, p.y * .3, p.z * .38 - (.1 * math.exp(-(math.hypot(p.x, p.y) / .28) ** 2) if p.z > 0 else 0))); me = ico(4, f)
    for i, (x, y, z) in enumerate([(-.75, .35, .3), (-.1, .5, .3), (.6, .4, .3), (-.45, -.2, .3), (.25, -.15, .3), (.95, -.2, .3), (-.1, -.7, .3), (.6, -.75, .3), (-.95, -.75, .3), (-.1, .15, .78), (.5, .05, .8), (-.55, .1, .78)]):
        e = Euler((U(.2, 1.3), U(-.5, .5), U(-.6, .6))); o = link(me, m, (x, y, z), e)
        if pim: link(ico(3), r, Vector((x, y, z)) + e.to_matrix() @ Vector((0, 0, .27)), e, (.09, .09, .07))
    render(name)
reg('olives', olives); reg('olivesblack', olives, '#241c22', '#120c10', None)
def pickles(name):
    R0(); reset((0, -4.8, 3.4), (0, 0, .3), 66); m = mat('#7a9a34', '#567a1e', 6, .25, .35, .6, 9, coat=.6); inn = mat('#c8d488', '#aebd62', 7, .25, .5, .2, 10, coat=.6); sd = mat('#e8e6b8', rough=.4)
    for i, (x, y, z, a) in enumerate(((-.8, .5, .25, 1.3), (-.1, .6, .25, 1.6), (.7, .5, .25, 1.85))): link(ico(5, lambda p: Vector((p.x * .27, p.y * .95, p.z * .25)) + p * .05 * nz(p, 5)), m, (x, y, z), (0, 0, a - 1.57))
    for i, (x, y, z) in enumerate(((-.9, -.5, .12), (-.35, -.65, .16), (.2, -.55, .12), (.75, -.65, .16), (1.2, -.35, .12), (.45, -.1, .5), (-.4, -.1, .5))):
        P = [((.36 + .018 * math.cos(q * 14)) * math.cos(q), (.34 + .018 * math.cos(q * 14)) * math.sin(q)) for q in [k * TAU / 56 for k in range(56)]]; e = (U(-.25, .4), U(-.25, .25), U(0, 6)); o = link(extr(P, .11, .03), m, (x, y, z), e); w = link(lathe([(.001, .115), (.29, .115), (.3, .11)], 40), inn, (x, y, z), e)
        for j in range(8): q = j * TAU / 8; link(ico(2), sd, Vector((x, y, z)) + Euler(e).to_matrix() @ Vector((.17 * math.cos(q), .17 * math.sin(q), .117)), (0, 0, e[2] + q), (.05, .02, .008))
    render(name)
reg('pickles', pickles)
def berriesp(name, kinds=('blue', 'rasp', 'straw')):
    R0(); reset((0, -4.8, 3.2), (0, 0, .4), 66); b = mat('#3a4a8a', '#1f2a5a', 4, .55, .25, .05, 20); bm_ = mat('#141a3a', rough=.6); r = mat('#d8204a', '#b80f34', 5, .3, .5, coat=.5); k = mat('#2a1430', '#1a0a20', 5, .2, .4, coat=.7)
    def blue(i): return link(lathe(smoothp([(.001, -.17), (.12, -.14), (.19, 0), (.13, .13), (.08, .155), (.07, .12), (.001, .11)], 4), 24), b)
    def drup(m):
        def f(i):
            me = ico(3, lambda p: Vector((p.x * .19, p.y * .19, p.z * .23)) * (1 + .0)); pts = []; N = 46
            for j in range(N): z = 1 - 2 * (j + .5) / N; a = j * 2.4; q = math.sqrt(1 - z * z); pts.append(Vector((q * math.cos(a) * .19, q * math.sin(a) * .19, z * .23)))
            bm = bmesh.new()
            for p in pts: bmesh.ops.create_icosphere(bm, subdivisions=2, radius=.062, matrix=Matrix.Translation(p))
            me = bpy.data.meshes.new('d'); bm.to_mesh(me); bm.free(); return me
        q = f(0); return lambda i: link(q, m)
    ra, bl = drup(r), drup(k); pile(lambda i: blue(i) if i % 3 == 0 else ra(i) if i % 3 == 1 else (bl(i) if 'black' in kinds else blue(i)), 58, 1.0, .3, .5, .06, 80, spread=.8); g = mat('#4d9c34', '#377a26', 8, .4, .2); leaves(3, [g], .2, .6, (.0, -.9, .1), .02, (.2, .7), ruff=.05); render(name)
reg('berries', berriesp); reg('berriesdark', berriesp, ('blue', 'rasp', 'black'))
def apples(name, c='#c8182a', c2='#8a0c18', c3='#e8862a'):
    R0(); reset((0, -5.4, 2.4), (0, 0, .75), 64); m = mat(c, c2, 2.4, .2, .25, .04, 40, coat=.8, c3=c3, ramp=(.3, .75)); f = lambda p: Vector((p.x * (1 + .06 * p.z), p.y * (1 + .06 * p.z), p.z * .92 - .3 * math.exp(-(math.hypot(p.x, p.y) / .24) ** 2) * (1 if p.z > 0 else -.45))); st = mat('#5a3a1c', rough=.8); g = mat('#4f9438', '#3a7a28', 5, .35, .2)
    for x, y, z, s, r in ((-.72, .35, .82, .88, .15), (.78, .3, .8, .86, -.2), (0, -.55, .74, .8, .05)): link(ico(5, f), m, (x, y, z), (r, r, x), s); tube([(x, y, z + s * .55), (x + .03, y, z + s * .9), (x + .12, y, z + s * 1.15)], .035, st)
    leaves(1, [g], .2, .7, (.05, -.5, 1.35), .02, (.1, .3), fold=.35); render(name)
reg('apples', apples); reg('applesgreen', apples, '#8ab82a', '#6a9a1a', '#b8d04a')
def cherries(name):
    R0(); reset((0, -5, 2.4), (0, 0, .7), 64); m = mat('#b80f24', '#7a0616', 2, .12, .35, coat=.9); f = lambda p: Vector((p.x, p.y, p.z * .93 - .2 * math.exp(-(math.hypot(p.x, p.y) / .25) ** 2) * (p.z > 0))); g = mat('#5a8a2a', '#477020', 5, .4)
    for x, y, z, tx in ((-.62, .1, .45, 0), (.38, .3, .45, 0), (-.1, -.55, .42, .5), (.95, -.35, .42, .5)): link(ico(5, f), m, (x, y, z), (U(-.2, .2), U(-.2, .2), 0), .44); tube([(x, y, z + .32), (x * .6 + tx * .3, y * .5 + .1, 1.2), (tx * .5 + .1, .2, 1.75)], .025, g)
    leaves(2, [g], .24, .8, (.2, .2, 1.72), .02, (.3, .6), fold=.3); render(name)
reg('cherries', cherries)
def grapesp(name, c='#5a1f6a', c2='#38104a'):
    R0(); reset((0, -5, 2.6), (0, 0, .5), 64); m = mat(c, c2, 3, .3, .35, coat=.4); me = ico(4, lambda p: Vector((p.x, p.y, p.z * 1.08)) * .2)
    for i in range(60): t = U(0, 1); w = .85 * (1 - t) ** .6 + .08; a = U(0, TAU); q = math.sqrt(U(.2, 1)); link(me, m, (-1.1 + 2.3 * t, w * q * math.cos(a) * .9, .45 + w * .55 * q * math.sin(a)), (U(0, 6), U(0, 6), 0))
    tube([(-1.1, 0, .6), (-1.5, .1, .9), (-1.7, .3, .95)], .05, mat('#7a5a2a', rough=.7)); g = mat('#5a9a3a', '#417a28', 6, .4, .2); leaves(2, [g], .4, .9, (-1.2, .1, .9), .05, (.1, .5), ruff=.09); render(name)
reg('grapesp', grapesp)
def bananas(name):
    R0(); reset((0, -5, 2.4), (0, 0, .5), 64); m = mat('#fbd52a', '#f2c414', 2, .4, .3, .05, 20, coat=.2); t = mat('#6a5a22', '#4a3a14', 6, .7)
    for i in range(4): P = [(-1.1 + 2.2 * u, .22 * i - .5 + .1 * u, .3 + .75 * (u - .45) ** 2 * 2 + .04 * i) for u in [k / 14 for k in range(15)]]; tube(P, lambda u: .235 * min(1, .35 + 5 * u, .3 + 5 * (1 - u)), m); tube([P[-1], (P[-1][0] + .16, P[-1][1], P[-1][2] + .2)], .06, t)
    render(name)
reg('bananas', bananas)
def coconut(name):
    R0(); reset((0, -5, 2.6), (0, 0, .7), 64); s = mat('#6a4424', '#3f2612', 14, .9, .05, 1, 40); w = mat('#fdfaf2', rough=.45, sss=.5, sssr=(1, .9, .8)); h = lathe(smoothp([(.001, -.95), (.55, -.8), (.9, -.35), (.97, 0)], 6), 72); link(h, s, (-.35, .2, .95), (.75, 0, .2)); link(lathe(smoothp([(.96, 0), (.9, .02), (.8, 0), (.74, -.3), (.45, -.62), (.001, -.74)], 6), 72), w, (-.35, .2, .95), (.75, 0, .2))
    for x, y, a in ((.95, -.3, .5), (.45, -.8, -.6), (1.25, .35, 1.4)): me = lathe(smoothp([(.001, -.6), (.5, -.45), (.62, -.05), (.52, -.03), (.42, -.33), (.001, -.45)], 5), 9); link(ico(4, lambda p: Vector((p.x * .5, p.y * .28, p.z * .13 + .12 * p.x * p.x))), w, (x, y, .22), (.5, .2, a))
    g = mat('#3f8f3a', '#2a6d26', 5, .4, .2); leaves(5, [g], .13, 1.5, (.2, .7, .2), .05, (.3, .8), ruff=.02); render(name)
reg('coconut', coconut)
def pinerings(name):
    R0(); reset((0, -4.8, 3.6), (0, 0, .3), 66); m = mat('#fbdc4a', '#f3c62a', 7, .2, .5, .5, 12, coat=.6, sssr=(1, .7, .1))
    for i, (x, y, z) in enumerate(((-.7, .4, .1), (.55, .5, .1), (-.1, -.2, .3), (.95, -.35, .22), (-.95, -.6, .16), (.15, -.85, .1))): P = [((.55 + .03 * math.cos(q * 12)) * math.cos(q), (.55 + .03 * math.cos(q * 12)) * math.sin(q)) for q in [k * TAU / 60 for k in range(60)]]; o = link(lathe([(.2, 0), (.54, 0), (.57, .05), (.57, .13), (.54, .18), (.2, .18), (.18, .09), (.2, 0)], 48, lambda p, a: (p[0] * (1 + .03 * math.cos(a * 11)), p[1] * (1 + .03 * math.cos(a * 11)), p[2])), m, (x, y, z), (U(-.2, .2), U(-.2, .2), U(0, 6)))
    render(name)
reg('pinerings', pinerings)
def cerealp(name, mk, n=150, R=1.45): R0(); reset((0, -4.6, 3.5), (0, 0, .5), 66); bowl(R, .85, '#ffffff'); liquid(R * .88, .55, mat('#fdfaf3', rough=.25, sss=.4)); f = mk(); pile(f, n, 1.2, .8, .7, .03, 80, col=[inner(R, .85), hidden(lathe([(.01, .42), (R, .42)], 24))]); render(name)
def fl():
    m = [mat('#e8a23a', '#c8741c', 6, .6, .2, .8, 14), mat('#f0b850', '#d8882a', 6, .6, .2, .8, 14)]; me = [ico(3, lambda p, k=k: Vector((p.x * .22, p.y * .16, p.z * .025 + .09 * nz(p, 1.6, k)))) for k in range(5)]; return lambda i: link(withm(me[i % 5], m[i % 2]))
def withm(me, m):
    if not me.materials: me.materials.append(m)
    return me
def co(): m = mat('#5a2f18', '#3a1a0a', 8, .8, .1, .9, 20); me = [ico(3, lambda p, k=k: p * .135 * (1 + .12 * nz(p, 3, k))) for k in range(3)]; return lambda i: link(withm(me[i % 3], m))
def lo(): ms = [mat(c, dark_(c, .88), 8, .7, .2, .6, 22) for c in ('#e8402a', '#f59a1c', '#f3d02a', '#5ab83a', '#7a4ac8', '#2a9ad8')]; me = []; [me.append(withm(ringm(.115, .052, 20), q)) for q in ms]; return lambda i: link(me[i % 6])
def sq(): m = mat('#c88a3a', '#a86a22', 9, .8, .15, .9, 24); me = rbox(.24, .24, .07, .025, 2); return lambda i: link(me, m)
reg('c_flakes', cerealp, fl, 170); reg('c_cocoa', cerealp, co, 200); reg('c_loops', cerealp, lo, 170); reg('c_squares', cerealp, sq, 170)
def cookiesp(name, kind='chip'):
    R0(); reset((-.3, -4.8, 3.2), (0, 0, .5), 66); m = mat('#c88a42', '#a86626', 4, .75, .2, .7, 14, c3='#d89c54'); ch = mat('#3a1c0e', rough=.35, coat=.4); dk = mat('#2a1810', '#1a0e08', 9, .7, .05, .5, 20); cr = mat('#fdf6ea', rough=.5, sss=.4)
    P = [(-.65, .35, .02, .05, .05), (-.62, .32, .24, -.05, .05), (-.6, .36, .46, .04, 0), (-.63, .33, .68, .0, .06), (.55, .1, .5, 1.15, -.5), (1.0, -.5, .1, .06, 0), (.0, -.8, .06, 0, .04)]
    for i, (x, y, z, rx, ry) in enumerate(P):
        e = Euler((rx, ry, U(0, 6) if rx < 1 else -.3))
        if kind == 'chip':
            link(ico(5, lambda p, k=i: Vector((p.x * .62, p.y * .62, p.z * .13)) * (1 + .06 * nz(p, 4, k))), m, (x, y, z), e)
            for j in range(12): a, r = U(0, TAU), .5 * math.sqrt(U(0, 1)); link(ico(2), ch, Vector((x, y, z)) + e.to_matrix() @ Vector((r * math.cos(a), r * math.sin(a), .1 - .05 * r)), sc=(U(.05, .08), U(.05, .08), .045))
        else:
            for q in (-1, 1): link(lathe([(.001, .035), (.5, .035), (.52, .03), (.55, 0), (.52, -.03), (.001, -.03)], 60, lambda p, a: (p[0] * (1 + .018 * math.cos(a * 30) * (p[0] > .5)), p[1] * (1 + .018 * math.cos(a * 30) * (p[0] > .5)), p[2])), dk, Vector((x, y, z)) + e.to_matrix() @ Vector((0, 0, .085 * q)), e)
            link(lathe([(.001, .055), (.46, .055), (.48, 0), (.46, -.055), (.001, -.055)], 40), cr, (x, y, z), e)
    render(name)
reg('cookies', cookiesp); reg('sandwichcookies', cookiesp, 'sand')
def pretzels(name):
    R0(); reset((0, -4.6, 3.8), (0, 0, .3), 66); m = mat('#a85a1c', '#7a3a0e', 4, .3, .15, .2, 16, coat=.6); s = mat('#ffffff', rough=.4)
    def P(t): return ((.62 * math.sin(t) * (1 if 1 else 0)), 0, 0)
    for i in range(9):
        a = i * 2.4; r = .3 * math.sqrt(i) + (.0 if i else 0); pts = []
        for k in range(41): t = -2.6 + 5.2 * k / 40; q = abs(t) / 2.6; x = .62 * math.sin(t * 1.0) if q < .62 else math.copysign(.62 * math.sin(2.6 * .62) * (1 - (q - .62) / .38 * 1.55), t); y = -.42 * math.cos(t) if q < .62 else -.42 * math.cos(2.6 * .62) * (1 - (q - .62) / .38) + (-.3) * (q - .62) / .38; pts.append((x, y, .05 * math.sin(t * 2)))
        o = tube(pts, .085, m); o.location = (r * math.cos(a) * 1.2, r * math.sin(a), .1 + .06 * (9 - i)); o.rotation_euler = (U(-.25, .25), U(-.25, .25), U(0, 6)); M_ = o.matrix_basis
        for k in range(2, 39, 2): p = Vector(pts[k]) + Vector((U(-.03, .03), U(-.03, .03), .082)); link(rbox(.035, .035, .03, .005, 1), s, M_ @ p, (U(0, 1), U(0, 1), U(0, 1)))
    render(name)
reg('pretzels', pretzels)
def tchips(name, c='#e8bc5a', c2='#d29a34'):
    R0(); reset((0, -4.8, 3.3), (0, 0, .4), 66); m = mat(c, c2, 5, .6, .25, .6, 16, c3='#e2ae48', ramp=(.35, .7)); V = [(0, .62), (-.55, -.35), (.55, -.35)]
    def chip(k):
        n = 12; vs, fs, ix = [], [], {}
        for i in range(n + 1):
            for j in range(n + 1 - i): a, b = i / n, j / n; x = V[0][0] * a + V[1][0] * b + V[2][0] * (1 - a - b); y = V[0][1] * a + V[1][1] * b + V[2][1] * (1 - a - b); ix[i, j] = len(vs); vs.append((x, y, .18 * x * x + .05 * nz((x, y, 0), 2.6, k) + .04 * y))
        for i in range(n):
            for j in range(n - i): fs.append((ix[i, j], ix[i + 1, j], ix[i, j + 1])); (fs.append((ix[i + 1, j], ix[i + 1, j + 1], ix[i, j + 1])) if j < n - i - 1 else 0)
        o = link(mesh(vs, fs), m); q = o.modifiers.new('t', 'SOLIDIFY'); q.thickness = .035; return o
    for i in range(26): a = i * 2.4; r = .23 * math.sqrt(i); o = chip(i); o.location = (r * math.cos(a), r * math.sin(a) * .8, .12 + .8 * (1 - r / 1.25)); o.rotation_euler = (U(-.5, .7), U(-.5, .5), U(0, 6))
    render(name)
reg('tortillachips', tchips); reg('cheesechips', tchips, '#f08a1c', '#d8640c')
def puffs(name):
    R0(); reset((0, -4.6, 3.4), (0, 0, .4), 66); m = mat('#f8941c', '#ec7408', 7, .8, .25, 1, 24); me = [ico(4, lambda p, k=k: Vector((p.x * .13 * (1 + .25 * nz(p, 3, k)), p.y * .4 + 0, p.z * .13 * (1 + .25 * nz(p, 3, k)) + .1 * p.y * p.y))) for k in range(4)]; pile(lambda i: link(me[i % 4], m), 60, 1.2, .3, .5, .05, 80, spread=.8); render(name)
reg('cheesepuffs', puffs)
def sweets(name, kind='jelly'):
    R0(); reset((0, -4.6, 3.6), (0, 0, .3), 68, world=.8); cs = ['#e8202c', '#f7a50c', '#3fae2a', '#f7d516', '#ee4a8c', '#7a3ac8', '#2a8ae0']
    if kind == 'jelly': me = ico(3, lambda p: Vector((p.x * .12 - .03 * (1 - p.y ** 2), p.y * .19, p.z * .115)))
    elif kind == 'mint': me = lathe(smoothp([(.07, .06), (.17, .075), (.2, 0), (.17, -.075), (.07, -.06), (.07, .06)], 3), 32); cs = ['#fbfdfc', '#f2f8f6']
    elif kind == 'button': me = ico(3, lambda p: Vector((p.x * .15, p.y * .15, p.z * .08)))
    elif kind == 'licorice': me = lathe([(.001, .2), (.085, .2), (.09, .18), (.09, -.18), (.085, -.2), (.001, -.2)], 5); cs = ['#1a1214', '#c81a2a']
    else: me = rbox(.36, .36, .13, .04, 3); cs = ['#c8782a', '#b86a20']
    q = [];
    for c in cs: k = me.copy(); k.materials.clear(); k.materials.append(mat(c, rough=.12 if kind != 'caramel' else .3, sss=.3, coat=.8)); q.append(k)
    pile(lambda i: link(q[(i * 5) % len(q)]), 120 if kind != 'caramel' else 40, 1.3, .3, .5, .035, 80, spread=.85); render(name)
reg('jellybeans', sweets); reg('mints', sweets, 'mint'); reg('buttons', sweets, 'button'); reg('licorice', sweets, 'licorice'); reg('caramels', sweets, 'caramel')
def pastap(name, kind='penne'):
    R0(); reset((0, -4.6, 3.6), (0, 0, .35), 66); m = mat('#f3cf7a', '#e8bc5a', 5, .45, .4, .1, 30)
    if kind == 'penne': me = lathe([(.1, -.34), (.1, .34), (.07, .34), (.07, -.34), (.1, -.34)], 22, lambda p, a: (p[0] * (1 + .05 * math.cos(a * 11)), p[1] * (1 + .05 * math.cos(a * 11)), p[2] + p[0] * math.cos(a) * 1.1))
    elif kind == 'shell': me = mesh_shell()
    else:
        V, F = [], []; n = 44
        for i in range(n + 1):
            t = i / n; a = t * TAU * 1.9
            for q in range(3):
                for r, d in ((.03, 0), (.15, -.12), (.155, .12), (.03, .06)): b = a + q * TAU / 3 + d; V.append((r * math.cos(b), r * math.sin(b), (t - .5) * .8))
        W = 12
        for i in range(n):
            for q in range(3):
                for k in range(4): a, b = q * 4 + k, q * 4 + (k + 1) % 4; F.append((i * W + a, i * W + b, (i + 1) * W + b, (i + 1) * W + a))
        me = mesh(V, F)
    pile(lambda i: link(me, m), 100, 1.2, .3, .5, .04, 80, spread=.8); render(name)
def mesh_shell(): return ico(4, lambda p: Vector((p.x * .3, p.y * .2 * (1 + .06 * math.cos(p.x * 40)), p.z * .16 if p.z > 0 else -.1 * p.z * (abs(p.y) > .25) + .02)))
reg('penne', pastap); reg('fusilli', pastap, 'fus'); reg('shells', pastap, 'shell')
def powder(name, c, c2, extra=None):
    R0(); reset((0, -4.8, 2.9), (0, 0, .4), 66); m = mat(c, c2, 9, .9, .1, 1, 70); link(ico(6, lambda p: Vector((p.x * 1.15 * (1 + .1 * nz(p, 2)), p.y * .85 * (1 + .1 * nz(p, 2)), max(-.02, .85 * (max(0, p.z)) ** 1.6 + .035 * nz(p, 9))))), m)
    if extra: extra()
    render(name)
def sticks():
    m = mat('#9a5a2a', '#6f3a16', 6, .7, .1, .6, 20)
    for i, (x, y, a) in enumerate(((-1.2, -.5, .5), (-1.0, -.75, .35), (1.15, -.55, -.6))): link(lathe([(.001, -.75), (.13, -.75), (.13, .75), (.09, .75), (.05, .6), (.001, .6)], 20), m, (x, y, .13), (0, 1.57, a))
def chil():
    m = mat('#c8180c', '#9a0e06', 2, .15, .25, coat=.8); g = mat('#5a8a3a', rough=.5)
    for x, y, a in ((-1.05, -.6, .4), (1.05, -.6, -.5)): o = tube([(-.6 + 1.2 * t, .16 * math.sin(t * PI), .12) for t in [k / 10 for k in range(11)]], lambda t: .13 * (1 - t) ** .5 + .004, m); o.location = (x, y, 0); o.rotation_euler = (0, 0, a); q = tube([(-.8, -.06, .16), (-.6, 0, .12)], .035, g); q.location = (x, y, 0); q.rotation_euler = (0, 0, a)
reg('p_paprika', powder, '#c83a14', '#a8280a', chil); reg('p_cinnamon', powder, '#a8622e', '#8a4a1e', sticks); reg('p_turmeric', powder, '#e8a41c', '#d08a0c'); reg('p_garlic', powder, '#f0e4c4', '#e0d0a4'); reg('p_herb', powder, '#6a7a34', '#4a5a20')
def corns(name): R0(); reset((0, -4.8, 2.9), (0, 0, .3), 66); m = [mat('#2a2220', '#15100e', 9, .8, .05, 1, 30), mat('#4a3a30', '#2a201a', 9, .8, .05, 1, 30)]; me = ico(3, lambda p: p * .085 * (1 + .14 * nz(p, 5))); q = [withm(me.copy(), k) for k in m]; pile(lambda i: link(q[i % 2]), 230, 1.0, .25, .4, .012, 80, spread=.8); render(name)
reg('peppercorns', corns)
def waffles(name):
    R0(); reset((-.4, -4.8, 3.3), (0, 0, .4), 66); m = mat('#e0a24a', '#b8702a', 5, .55, .25, .4, 16)
    def wf(M_):
        bm = bmesh.new(); n = 25; g = [[bm.verts.new(((i / (n - 1) - .5) * 1.7, (j / (n - 1) - .5) * 1.7, 0)) for j in range(n)] for i in range(n)]
        for i in range(n):
            for j in range(n): v = g[i][j]; v.co.z = .16 if i % 4 in (0,) or j % 4 in (0,) else .06; r = max(abs(v.co.x), abs(v.co.y)); v.co.z *= 1 if r < .84 else .7
        for i in range(n - 1):
            for j in range(n - 1): bm.faces.new((g[i][j], g[i + 1][j], g[i + 1][j + 1], g[i][j + 1]))
        me = bpy.data.meshes.new('w'); bm.to_mesh(me); bm.free(); o = link(me, m); o.matrix_world = M_; q = o.modifiers.new('t', 'SOLIDIFY'); q.thickness = .1
    for i, (z, a, r) in enumerate(((.02, .1, 0), (.24, .0, .02), (.46, .15, 0))): wf(Matrix.Translation((0, 0, z)) @ Euler((r, 0, a)).to_matrix().to_4x4())
    b = mat('#f9df83', '#f5d566', 2, .3, .5, coat=.3); link(rbox(.42, .42, .16, .05, 3), b, (.05, .0, .73), (0, 0, .3)); sy = mat('#a8540c', rough=.05, trans=.4, coat=1); link(ico(6, lambda p: Vector((p.x * .62 * (1 + .25 * nz(p, 2)), p.y * .58 * (1 + .25 * nz(p, 2, 2)), p.z * .06))), sy, (0, 0, .63)); render(name)
reg('waffles', waffles)
def lasagna(name):
    R0(); reset((-1.2, -4.8, 2.7), (0, 0, .55), 64); pa = mat('#f3d58c', '#e8c470', 4, .4, .4); sa = mat('#b8301a', '#8a1c0c', 6, .35, .25, .8, 14, coat=.4); ri = mat('#fbf4e2', '#f0e4c8', 5, .5, .4, .4, 12); ch = mat('#f3b84a', '#c8742a', 4, .35, .35, .5, 9, coat=.4)
    for i in range(4):
        for k, (m, h) in enumerate(((pa, .06), (sa, .13), (ri, .09))): link(rbox(1.9, 1.35, h, .03, 2, lambda p, s=i * 3 + k: p + Vector((.05 * nz(p, 3, s), .05 * nz(p, 3, s + 9), .025 * nz(p, 4, s))), .15), m, (0, 0, .06 + i * .3 + (0, .1, .21)[k]))
    link(rbox(1.98, 1.42, .1, .045, 3, lambda p: p + Vector((.05 * nz(p, 3), .05 * nz(p, 3, 4), .05 * nz(p, 4))), .12), ch, (0, 0, 1.24)); herb(16, .7, 1.31); render(name)
reg('lasagna', lasagna)
def nuggets(name):
    R0(); reset((0, -4.8, 3.2), (0, 0, .35), 66); m = mat('#e09a3a', '#b8651a', 5, .7, .1, 1, 26, c3='#d08328', ramp=(.35, .7)); me = [ico(5, lambda p, k=k: Vector((p.x * .42, p.y * .34, p.z * .17)) * (1 + .2 * nz(p, 1.5, k) + .05 * nz(p, 9, k))) for k in range(4)]
    for i in range(15): a = i * 2.4; r = .3 * math.sqrt(i); link(me[i % 4], m, (r * math.cos(a), r * math.sin(a) * .85, .18 + .5 * max(0, 1 - r / .75)), (U(-.35, .35), U(-.35, .35), U(0, 6)))
    render(name)
reg('nuggets', nuggets)
def fries(name):
    R0(); reset((0, -4.8, 3), (0, 0, .4), 66); m = mat('#f3c24a', '#dc9c2a', 4, .5, .3, .3, 16)
    for i in range(46): a = U(-.9, .9); y = U(-.7, .7); L_ = U(1.1, 1.9); z = .1 + U(0, .8) * (1 - abs(y)); link(rbox(L_, .16, .16, .03, 2, lambda p: p + Vector((0, 0, .02 * math.sin(p.x * 22))), .06), m, (U(-.3, .3), y, z), (U(-.1, .1), U(-.15, .15), a + (PI / 2 if i % 5 == 0 else 0)))
    render(name)
reg('fries', fries)
def burrito(name):
    R0(); reset((-.3, -4.8, 2.6), (0, 0, .45), 66); m = mat('#ecd2a0', '#d8a862', 5, .65, .3, .3, 16, c3='#e8c88e', ramp=(.35, .75)); f = mat('#7a3a1c', '#4a2210', 7, .5, .2, .8, 16); c = mat('#f8b83a', rough=.35, sss=.3, coat=.4)
    for x, y, a in ((-.45, .45, .12), (.35, -.35, .12)):
        M_ = Matrix.Translation((x, y, .42)) @ Euler((0, PI / 2, a)).to_matrix().to_4x4(); o = link(lathe(smoothp([(.001, -1.05), (.3, -1.0), (.42, -.8), (.43, .7), (.42, .95), (.37, .97), (.36, .8), (.001, .8)], 5), 48, lambda p, q: (p[0] * (1 + .05 * nz(p, 3)), p[1] * (1 + .05 * nz(p, 3, 2)), p[2])), m); o.matrix_world = M_
        for k in range(26): a2, r = U(0, TAU), .32 * math.sqrt(U(0, 1)); o = link(bean(.6) if k % 3 else rbox(.1, .1, .1, .02, 2), f if k % 3 else c); o.matrix_world = M_ @ Matrix.Translation((r * math.cos(a2), r * math.sin(a2), .86)) @ Euler((U(0, 6), U(0, 6), 0)).to_matrix().to_4x4()
    g = mat('#4d9c34', '#377a26', 8, .4, .2); leaves(5, [g], .16, .45, (1.1, .6, .1), .02, (.1, .9), ruff=.08); render(name)
reg('burrito', burrito)
def plant(name, c, c2, w, l, n, kind='leaf'):
    R0(); reset((0, -5, 3), (0, 0, .7), 66); g = [mat(c, c2, 5, .4, .25, .2, 18, coat=.2)]
    if kind == 'aloe': [leaves(n, g, w, l, (0, 0, .05 + .1 * k), .1, t, bend=-.25, fold=.55, ruff=0, tip=1) for k, t in enumerate(((.15, .35), (.5, .75), (.9, 1.2)))]
    elif kind == 'lav':
        f = [mat('#8a6ad0', '#6a4ab0', 8, .6, .3, .5, 30), mat('#a88ae0', '#8264c8', 8, .6, .3, .5, 30)]; b = ico(2, lambda p: Vector((p.x * .055, p.y * .055, p.z * .085)))
        q = [withm(b.copy(), k) for k in f]
        for i in range(11):
            x = (i - 5) * .16; tx = x * 1.7; P = [(x * .3, U(-.1, .1), 0), (x * .7, 0, 1), (tx, U(-.2, .2), 1.9 + U(-.2, .2))]; tube(P, .02, g[0])
            for k in range(26): t = k / 26; a = k * 2.4; p = Vector(P[2]) + (Vector(P[2]) - Vector(P[1])).normalized() * (t * .75 - .1); link(q[k % 2], None, p + Vector((math.cos(a), math.sin(a), 0)) * .075 * (1 - t * .7), (U(-.4, .4), U(-.4, .4), 0))
        reset_cam((0, -5.5, 1.6), (0, 0, 1.2))
    elif kind == 'rose':
        m = [mat('#f08aa0', '#e0607c', 3, .5, .5, .05, 10, sheen=.4)]
        for (x, y, s) in ((-.55, .1, 1), (.65, -.15, .85)):
            for k in range(26): a = k * 2.4; t = k / 26; me = ico(4, lambda p: Vector((p.x * .34, p.y * .05 + .13 * p.x * p.x + .1 * max(0, p.z) ** 2, p.z * .32))); r = (.05 + .5 * t) * s; link(me, m[0], (x + r * math.cos(a), y + r * math.sin(a), .5 * s - .22 * t * s + .1), (-.15 - .7 * t, 0, a - PI / 2), s * (.65 + .45 * t))
        leaves(6, g, .24, .8, (.1, .1, .05), .6, (.0, .3), fold=.3, ruff=.03)
    else: [leaves(n, g, w * k, l * k, (0, 0, .2 + .2 * i), .05, t, bend=.3, fold=.3, ruff=.05) for i, (k, t) in enumerate(((1, (-.1, .1)), (.8, (.3, .5)), (.5, (.8, 1.1))))]
    render(name)
def reset_cam(p, a): c = bpy.context.scene.camera; c.location = p; c.rotation_euler = (Vector(a) - Vector(p)).to_track_quat('-Z', 'Y').to_euler()
reg('aloe', plant, '#6fae6a', '#4f8f56', .17, 1.5, 6, 'aloe'); reg('lavender', plant, '#6f8f5a', '#5a7a48', .1, 1, 5, 'lav'); reg('rose', plant, '#4d8c3a', '#3a7028', .1, 1, 5, 'rose'); reg('mint', plant, '#4fae4a', '#358a36', .4, 1.0, 4); reg('fernl', plant, '#4d8c3a', '#2f6a28', .16, 1.4, 9)
def sardines(name):
    R0(); reset((0, -4.6, 3.2), (0, 0, .2), 66); m = mat('#c8d4dc', '#5a6f84', 1.4, .18, .1, .1, 30, coat=.6, metal=.35, c3='#8fa4b4', ramp=(.3, .7)); d = mat('#2f3f50', rough=.3, coat=.5); e = mat('#0a0a0a', rough=.1); w = mat('#f0e8c0', rough=.2)
    for i, (x, y, z, a) in enumerate(((0, .55, .16, .06), (.1, .0, .2, -.04), (-.05, -.55, .16, .05))):
        M_ = Matrix.Translation((x, y, z)) @ Euler((0, 0, a)).to_matrix().to_4x4(); o = link(ico(5, lambda p: Vector((p.x * 1.25, p.y * .26 * (1 - .25 * p.x * (p.x > 0)), p.z * .17))), m); o.matrix_world = M_
        for s in (1, -1): o = link(extr([(0, 0), (.42, .3 * s), (.34, .02 * s)], .02, .006), d); o.matrix_world = M_ @ Matrix.Translation((1.15, 0, .02))
        o = link(ico(3), w, sc=.05); o.matrix_world = M_ @ Matrix.Translation((-1.0, -.09, .1)) @ Matrix.Scale(.05, 4); o = link(ico(3), e); o.matrix_world = M_ @ Matrix.Translation((-1.0, -.1, .125)) @ Matrix.Scale(.03, 4)
    le = mat('#f9d71c', '#f2c60d', 3, .3, coat=.3); link(lathe([(.001, .05), (.3, .05), (.34, .03), (.34, -.03), (.001, -.05)], 40), le, (1.15, -1.0, .12), (.35, .2, 0)); render(name)
reg('sardines', sardines)
def brownies(name):
    R0(); reset((-.6, -4.8, 3), (0, 0, .4), 66); m = mat('#4a2414', '#2c120a', 6, .55, .15, .9, 14, c3='#3a1a0e'); t = mat('#6a3a22', '#3f1e10', 8, .4, .1, .8, 20, coat=.35); n = mat('#d8a866', '#b8854a', 5, .5)
    for i, (x, y, z, a) in enumerate(((-.7, .35, .28, .1), (.55, .45, .28, -.15), (-.05, -.6, .28, .3), (-.05, .2, .82, .5))):
        link(rbox(.98, .98, .5, .05, 3, lambda p, k=i: p + p.normalized() * .06 * nz(p, 5, k), .12), m, (x, y, z), (0, 0, a)); link(rbox(1.0, 1.0, .06, .025, 2, lambda p, k=i: p + Vector((0, 0, .04 * nz(p, 4, k))), .1), t, (x, y, z + .26), (0, 0, a))
        for j in range(5): link(ico(3, lambda p: p * (1 + .3 * nz(p, 2))), n, (x + U(-.35, .35), y + U(-.35, .35), z + .3), (U(0, 6), U(0, 6), 0), (.09, .07, .05))
    render(name)
reg('brownies', brownies)
def teaherbs(name, kind='cham'):
    R0(); reset((0, -4.8, 3.2), (0, 0, .4), 66); w = mat('#ffffff', rough=.5, sss=.4); y = mat('#f3b81c', '#e09a0c', 9, .8, .2, 1, 40); g = mat('#6f9a4a', '#547c34', 6, .5, .2); pt = leafm(.1, .42, bend=.12, fold=.12, ruff=.01, n=8, k=4); r = mat('#b8143a', '#8a0c28', 4, .5, .4)
    for i, (x, yy, z, s) in enumerate(((-.7, .4, .5, 1), (.5, .5, .4, .9), (0, -.4, .55, 1.1), (1.1, -.3, .35, .8), (-1.1, -.5, .35, .8))):
        e = Euler((U(.1, .6), U(-.3, .3), U(0, 6))); M_ = Matrix.Translation((x, yy, z)) @ e.to_matrix().to_4x4() @ Matrix.Scale(s, 4)
        if kind == 'cham':
            for k in range(14): o = link(pt, w); o.matrix_world = M_ @ Euler((0, 0, k * TAU / 14)).to_matrix().to_4x4() @ Matrix.Translation((0, .1, 0))
            o = link(ico(4, lambda p: Vector((p.x * .17, p.y * .17, p.z * .11))), y); o.matrix_world = M_ @ Matrix.Translation((0, 0, .04))
        else:
            q = leafm(.27, .55, bend=.5, fold=-.1, ruff=.04, seed=i)
            for k in range(5): o = link(q, r); o.matrix_world = M_ @ Euler((.5, 0, k * TAU / 5)).to_matrix().to_4x4()
            o = tube([(0, 0, .05), (0, .03, .3), (.03, .05, .5)], .025, y); o.matrix_world = M_
    leaves(8, [g], .1, .7, (0, 0, .1), .4, (.0, .4), fold=.2); render(name)
reg('chamomile', teaherbs); reg('hibiscus', teaherbs, 'hib')
if __name__ == '__main__':
    N = sys.argv[1:] or [k for k in PIC if not os.path.exists(f'{OUT}/{k}.webp')]
    print(len(N), flush=True)
    for k in N:
        try: M.clear(); PIC[k]()
        except Exception as e: import traceback; print('FAULT', k, e, flush=True); traceback.print_exc(limit=-3)
