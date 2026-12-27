from pics import *
from pics_food import R0, halfcitrus, fruitf, dark2, withmat, bakedbeans
import pics_food as F
def rollm(R, r, h, m, core, loc, rot=(0, 0, 0), emb=0):
    M = Matrix.Translation(loc) @ Euler(rot).to_matrix().to_4x4(); prof = [(r, 0), (r, h)] + [(R - .03, h), (R, h - .03)] + [(R, h * i / 40) for i in range(39, 0, -1)] + [(R, .03), (R - .03, 0), (r, 0)]
    o = link(lathe(prof, 160, (lambda p, a: (p[0] * (1 + emb * math.sin(a * 24) * math.sin(p[2] * 22)), p[1] * (1 + emb * math.sin(a * 24) * math.sin(p[2] * 22)), p[2])) if emb else None), m); o.matrix_world = M
    c = link(lathe([(r, h - .001), (r, .001)], 60), core); c.matrix_world = M
    for i in range(14): q = r + (R - r) * i / 14; k = link(lathe([(q, h + .002), (q + .008, h + .002)], 80), mat('#d9d6cf', rough=.9)); k.matrix_world = M
@pic
def towelroll():
    R0(); reset((-.6, -6, 2.6), (0, 0, 1), 60); m = mat('#ffffff', rough=.9, sss=.3, bump=.4, bsc=60, sssr=(1, 1, 1)); c = mat('#c3a077', rough=.9); rollm(.78, .22, 2.2, m, c, (.25, .25, 0), emb=.006); link(rbox(1.5, .02, 1.5, .005, 1, lambda p: p + Vector((0, .1 * math.sin(p.x * 3) + .03 * nz(p, 3), 0)), .05), m, (-.75, -.4, .78), (0, 0, .15)); render('towelroll')
@pic
def tproll():
    R0(); reset((-.8, -6, 2.8), (0, 0, .7), 64); m = mat('#ffffff', rough=.9, sss=.3, bump=.4, bsc=50, sssr=(1, 1, 1)); c = mat('#c3a077', rough=.9); rollm(.68, .24, 1.15, m, c, (-.65, .3, 0), emb=.005); rollm(.68, .24, 1.15, m, c, (.8, .35, 0), emb=.005); rollm(.68, .24, 1.15, m, c, (.05, .35, 1.16), emb=.005); render('tproll')
@pic
def sponge():
    R0(); reset((-.8, -5, 3), (0, 0, .4), 66); 
    for i, (c, x, y, z, r) in enumerate((('#ffd83a', -.4, .1, .32, .25), ('#5ec4e8', .6, -.35, .32, -.3), ('#ff8fb0', .05, -.05, .9, .5))):
        m = mat(c, light2(c, .85), 30, .8, .2, 1, 42, ramp=(.3, .5)); link(rbox(1.7, 1.0, .42, .08, 3), m, (x, y, z), (0, 0, r)); link(rbox(1.71, 1.01, .15, .04, 2), mat('#2f7a3a', '#215c2a', 60, .95, bump=1, bsc=90), (x, y, z - .28), (0, 0, r))
    render('sponge')
def light2(h, k): h = h.lstrip('#'); return '#' + ''.join('%02x' % int(int(h[i:i + 2], 16) * k) for i in (0, 2, 4))
@pic
def cotton():
    R0(); reset((0, -4.6, 3.4), (0, 0, .4), 66); m = mat('#ffffff', rough=1, sss=.6, bump=1, bsc=14, sssr=(1, 1, 1), sheen=1); me = [ico(5, lambda p, k=k: p * (1 + .1 * nz(p, 2.5, k) + .07 * nz(p, 7, k) + .04 * nz(p, 18, k))) for k in range(4)]; pile(lambda i: link(me[i % 4], m, sc=.36), 26, 1.1, .3, .5, .12, 80); render('cotton')
@pic
def bulb():
    R0(); reset((0, -6, 1.7), (0, 0, 1.2), 60); link(lathe(smoothp([(.34, .75), (.4, .95), (.62, 1.3), (.75, 1.75), (.6, 2.2), (.3, 2.42), (.001, 2.48)], 8), 64), mat('#fff6df', rough=.25, sss=.4, emit=.55)); link(lathe(smoothp([(.28, .42), (.32, .5), (.42, .92), (.4, 1.02)], 6), 64), mat('#e9ecec', rough=.35)); link(lathe([(.001, 0), (.1, .0), (.13, .06), (.27, .1)] + [(.27 + .025 * math.sin(i * PI / 2.5), .1 + i * .018) for i in range(20)] + [(.28, .47)], 48), mat('#c9ced2', metal=1, rough=.2)); render('bulb')
def batt(M, R, h, c1, c2):
    for prof, m in (([(R, .02), (R, h * .62)], c1), ([(R, h * .62), (R, h - .04)], c2), ([(.001, 0), (R - .03, 0), (R, .02)], None), ([(R, h - .04), (R - .04, h), (R * .42, h), (R * .4, h + .09), (.001, h + .09)], None)): o = link(lathe(prof, 48), mat(c1, rough=.3, metal=.3, coat=.4) if m == c1 else mat(c2, rough=.25, metal=.8) if m == c2 else mat('#dadde0', metal=1, rough=.18)); o.matrix_world = M
@pic
def batteries():
    R0(); reset((0, -6.6, 1.6), (0, 0, 1.0), 62)
    for i, (x, y, r) in enumerate(((-.9, .3, 0), (-.25, .1, 0), (.4, .3, 0))): batt(Matrix.Translation((x, y, 0)), .29, 1.95, '#1c1c1e', '#e3a91a')
    batt(Matrix.Translation((.3, -.75, .3)) @ Euler((0, PI / 2 - .0, -.25)).to_matrix().to_4x4() @ Matrix.Translation((0, 0, -.9)), .29, 1.95, '#1c1c1e', '#e3a91a'); render('batteries')
@pic
def batteryd():
    R0(); reset((0, -6.6, 1.9), (0, 0, .95), 62)
    for x, y in ((-.72, .2), (.72, .2)): batt(Matrix.Translation((x, y, 0)), .62, 1.85, '#1c1c1e', '#e3a91a')
    render('batteryd')
def flameobj(loc, s, k=0):
    for q, c, e in ((1, '#ff8a1c', 2.2), (.62, '#ffd45a', 4)): link(ico(4, lambda p: Vector((p.x * (.42 - .3 * max(0, p.z)) * (1 if p.z < 0 else 1), p.y * (.42 - .3 * max(0, p.z)), p.z * 1.25 + (.4 * p.z ** 3 if p.z > 0 else 0))) + Vector((.12 * math.sin(p.z * 2.4 + k), 0, 0))), mat(c, emit=e), (loc[0], loc[1] - (.03 if q < 1 else 0), loc[2] + s * (.9 if q == 1 else .6)), sc=s * q)
@pic
def candle():
    R0(); reset((0, -5.8, 2.4), (0, 0, .95), 62); link(lathe([(.001, 0), (.78, 0), (.82, .05), (.82, 1.6), (.78, 1.6), (.76, .1), (.001, .1)], 64), glass()); link(lathe([(.001, .1), (.77, .1), (.77, 1.1), (.001, 1.08)], 64), mat('#f2e6d0', rough=.5, sss=.6, sssr=(1, .8, .5), emit=.12)); tube([(0, 0, 1.05), (.02, 0, 1.3)], .025, mat('#1c1410', rough=1)); flameobj((.02, 0, 1.25), .2); render('candle')
@pic
def tealights():
    R0(); reset((0, -5, 3.2), (0, 0, .3), 66); al = mat('#d3d7da', metal=1, rough=.28); w = mat('#f7f0e2', rough=.45, sss=.6, sssr=(1, .85, .6)); 
    for i, (x, y) in enumerate(((-.95, .5), (0, .7), (.95, .5), (-.5, -.25), (.5, -.25), (0, -1.1))):
        link(lathe([(.001, 0), (.4, 0)] + [(.42 + .006 * (j % 2), .02 + j * .04) for j in range(9)] + [(.44, .36), (.4, .36), (.4, .2)], 60), al, (x, y, 0)); link(lathe([(.001, .3), (.4, .29)], 40), w, (x, y, 0)); tube([(x, y, .28), (x + .01, y, .4)], .014, mat('#1c1410', rough=1)); flameobj((x, y, .37), .1, i)
    render('tealights')
@pic
def matchfire():
    R0(); reset((0, -6, 1.6), (0, 0, 1.2), 62); w = mat('#e8c892', '#d6b07a', 6, .7, wave=('X', 2)); 
    for i, (x, r) in enumerate(((-.2, .35), (.75, .5), (1.25, .62))): o = link(rbox(.14, .14, 2.0, .01, 1), w, (x, .25 * i, .85), (0, r, 0)); h = link(ico(4, lambda p: Vector((p.x * .13, p.y * .13, p.z * .2))), mat('#b8241c', '#8e160f', 20, .7, bump=.8, bsc=30) if i else mat('#2a1410', rough=1), (x + math.sin(r) * 1.05, .25 * i, .85 + math.cos(r) * 1.05), (0, r, 0))
    flameobj((.16, -.02, 1.75), .42); render('matchfire')
@pic
def soapbar():
    R0(); reset((-.5, -5, 3), (0, 0, .4), 66); m = mat('#f6faf3', '#e6f0e4', 2, .3, .5, sssr=(1, 1, .9), coat=.3); link(rbox(1.7, 1.05, .5, .2, 6), m, (-.1, .2, .3), (0, 0, .25)); link(rbox(1.7, 1.05, .5, .2, 6), m, (.35, .05, .8), (.0, -.05, -.2)); b = mat('#ffffff', rough=.02, trans=1, ior=1.05, coat=1)
    for i in range(60): a = U(0, TAU); r = U(.9, 1.5); link(ico(3), mat('#f4fbff', rough=.05, coat=1, sss=.3) if i % 3 else b, (r * math.cos(a), r * math.sin(a) * .7 - .1, U(.03, .14)), sc=U(.05, .16))
    g = mat('#6f9f6a', '#4f7f4c', 6, .5, .1); 
    for t in range(14): u = t / 14; [link(leafm(.05, .5 * (1 - u * .8), .2, .2, 0, 6, 3), g, (-1.3 + u * .5, -1.05 + u * 1.2, .08 + .1 * u), (.1, 0, q * 1.25 - .4)) for q in (-1, 1)]
    render('soapbar')
@pic
def bricks():
    R0(); reset((-1, -5.4, 3.6), (0, 0, .7), 64); cs = ['#d8261c', '#f5c51c', '#1f6fc8', '#2f9f3f', '#f2f2ee', '#ee7a1c']
    def br(M, a, b, c):
        m = mat(c, rough=.18, coat=.4); o = link(rbox(a * .4 - .01, b * .4 - .01, .46, .018, 2), m); o.matrix_world = M
        for i in range(a):
            for j in range(b): s = link(lathe(smoothp([(.12, 0), (.12, .07), (.105, .085), (.001, .085)], 3), 24), m); s.matrix_world = M @ Matrix.Translation(((i - (a - 1) / 2) * .4, (j - (b - 1) / 2) * .4, .23))
    T3 = lambda x, y, z, r=0: Matrix.Translation((x, y, z)) @ Euler((0, 0, r)).to_matrix().to_4x4()
    for i, (x, y, z, r, a, b, c) in enumerate(((-.3, .4, .23, .1, 4, 2, 0), (.95, .55, .23, .1, 2, 2, 2), (.2, .42, .69, .1, 4, 2, 1), (-.4, .36, 1.15, .1, 2, 2, 3), (.45, .46, 1.15, .1, 2, 2, 5), (-1.15, -.45, .23, -.5, 2, 4, 2), (.35, -.85, .23, .6, 4, 2, 3), (1.4, -.5, .23, -.3, 2, 2, 0), (-.3, -1.35, .23, .2, 2, 2, 4), (.0, .4, 1.61, .1, 4, 2, 0))): br(T3(x, y, z, r), a, b, cs[c])
    render('bricks')
@pic
def nails():
    R0(); reset((0, -4.6, 3.8), (0, 0, .15), 70); m = mat('#b9bec3', '#9aa0a6', 9, .28, metal=1); me = withmat(lathe([(.001, 0), (.02, .1), (.035, .18), (.035, 1.5), (.1, 1.53), (.1, 1.57), (.001, 1.58)], 16), m); pile(lambda i: link(me), 60, 1.2, .2, .4, .04, 90, spread=.5); render('nails')
@pic
def screws():
    R0(); reset((0, -4.6, 3.8), (0, 0, .15), 70); m = mat('#c98f4a', '#b07a38', 9, .3, metal=1); P = [(.001, 0)] + [((.03 if j % 2 else .062) * min(1, .3 + j / 14), .03 + j * .035) for j in range(34)] + [(.045, 1.24), (.05, 1.32), (.12, 1.42), (.12, 1.44), (.001, 1.44)]; me = withmat(lathe(P, 18), m); pile(lambda i: link(me), 48, 1.2, .2, .4, .05, 90, spread=.5); render('screws')
@pic
def stringlights():
    R0(); reset((0, -5.4, 2.0), (0, 0, .8), 62, world=.25); w = mat('#1d3b22', rough=.6); P = [(-1.9 + 3.8 * t, .15 * math.sin(t * 9), .9 + .55 * math.sin(t * 14)) for t in [i / 60 for i in range(61)]]; tube(P, .022, w); cs = ['#ffd27a']
    for i in range(3, 60, 5): p = P[i]; link(lathe([(.045, 0), (.05, .1), (.03, .12)], 16), w, (p[0], p[1], p[2] - .13)); link(ico(4, lambda q: Vector((q.x * .1, q.y * .1, q.z * .15))), mat('#ffc860', emit=1.25), (p[0], p[1], p[2] - .25))
    render('stringlights')
@pic
def kibble():
    R0(); reset((0, -4.6, 3.4), (0, 0, .5), 66); m = [mat('#a8683a', '#7f4a24', 6, .7, .1, .8, 20), mat('#8f5228', '#6d3a1a', 6, .7, .1, .8, 20), mat('#b5452a', '#92341e', 6, .7, .1, .8, 20)]; me = [withmat(ico(4, lambda p, k=k: Vector((p.x * .19, p.y * .19, p.z * .1)) * (1 + .12 * math.cos(3 * math.atan2(p.y, p.x)) * (k % 2) + .08 * nz(p, 3, k))), m[k % 3]) for k in range(3)]; bowl(1.4, .85, '#3a6fa8', m=mat('#c8342a', '#b02a20', 5, .25, coat=.5)); pile(lambda i: link(me[i % 3]), 190, 1.3, .8, .6, .03, 90, col=[inner(1.4, .85)]); render('kibble')
@pic
def birdseed():
    R0(); reset((0, -4.6, 3.6), (0, 0, .2), 68); sf = withmat(ico(3, lambda p: Vector((p.x * .07 * (1 - .4 * p.y), p.y * .14, p.z * .045))), mat('#2a2624', '#d9d3c6', 14, .5, wave=('X', 1), ramp=(.6, .75))); mi = [withmat(ico(2, lambda p: p * .055), mat(c, rough=.4, coat=.2)) for c in ('#f0dc9c', '#e8c45c', '#c8542a')]; co = withmat(ico(2, lambda p: p * .1 * (1 + .3 * nz(p, 2))), mat('#f2b62a', '#e0981a', 6, .5)); L = [sf, sf, sf, mi[0], mi[1], mi[2], mi[0], co]; pile(lambda i: link(L[i % 8]), 460, 1.3, .3, .4, .015, 90, spread=.7); render('birdseed')
def soilheap(R, h, seed=0, c=('#4a3020', '#24160e')):
    m = mat(c[0], c[1], 14, .95, bump=1, bsc=40); link(lathe([(.001 + R * i / 50, h * math.exp(-(i / 50 * 1.8) ** 2) - .03) for i in range(51)], 150, lambda p, a: (p[0] * (1 + .08 * nz(p, 1.5, seed)), p[1] * (1 + .08 * nz(p, 1.5, seed)), p[2] + .07 * nz(p, 6, seed) + .05 * nz(p, 15, seed))), m); me = [ico(2, lambda p, k=k: p * (1 + .4 * nz(p, 2, k))) for k in range(4)]
    for i in range(260): a = U(0, TAU); r = R * 1.05 * math.sqrt(U(0, 1)); link(me[i % 4], m, (r * math.cos(a), r * math.sin(a), max(0, h * math.exp(-(r / R * 1.8) ** 2) - .02)), (U(0, 6), U(0, 6), 0), U(.015, .07))
@pic
def seedling():
    R0(); reset((0, -5.2, 2.4), (0, 0, .8), 62); soilheap(1.35, .6); g = mat('#7cc242', '#4f9a28', 4, .3, .4, .2, 18); s = mat('#a8d070', rough=.4, sss=.4); tube([(0, 0, .5), (.03, 0, 1.0), (.0, 0, 1.45)], .05, s); 
    for a, w, l, t in ((1.1, .28, .85, .3), (-1.4, .28, .9, .35), (2.6, .2, .6, .8), (-.2, .2, .6, .75)): subd(link(leafm(w, l, .5, .35, .02), g, (0, 0, 1.42 if t < .5 else 1.45), (t, 0, a)), 1)
    render('seedling')
@pic
def soil(): R0(); reset((0, -4.6, 3.0), (0, 0, .3), 66); soilheap(1.5, .85, 3); render('soil')
@pic
def gravel():
    R0(); reset((0, -4.6, 3.6), (0, 0, .2), 68); ms = [mat(a, b, 5, .55, 0, .3, 24) for a, b in (('#b5a894', '#96876e'), ('#8f8e8a', '#6e6c68'), ('#d6cdbd', '#bcae98'), ('#a37d5f', '#85604a'))]; me = [withmat(ico(4, lambda p, k=k: Vector((p.x * .17, p.y * .13, p.z * .1)) * (1 + .2 * nz(p, 1.5, k))), ms[k % 4]) for k in range(8)]; pile(lambda i: link(me[i % 8], sc=U(.7, 1.15)), 230, 1.4, .3, .5, .025, 90, spread=.75); render('gravel')
@pic
def charcoalpile():
    R0(); reset((0, -4.6, 3.2), (0, 0, .35), 66); m = mat('#2e2c2b', '#171616', 8, .85, 0, .8, 26); hot = mat('#ff5a14', '#2a1a16', 6, .8, emit=1.6, bump=.8, bsc=26, ramp=(.42, .56)); me = [rbox(.5, .5, .32, .13, 4, lambda p, k=k: p * (1 + .05 * nz(p, 6, k))) for k in range(2)]; mm = [withmat(me[0], m), withmat(me[1], hot)]; pile(lambda i: link(mm[1 if i % 4 == 3 else 0]), 46, 1.2, .35, .5, .1, 90, spread=.7); render('charcoalpile')
@pic
def campfire():
    R0(); reset((0, -5.4, 2.2), (0, 0, .8), 62, world=.2, sun=.4); w = mat('#6d4526', '#3f2614', 5, .85, bump=.9, bsc=16, wave=('Z', 3)); 
    for i in range(6): a = i * TAU / 6 + .3; o = link(lathe([(.001, 0), (.15, 0), (.16, 1.5), (.001, 1.5)], 20, lambda p, q: (p[0] * (1 + .15 * nz(p, 3)), p[1] * (1 + .15 * nz(p, 3)), p[2])), w, (math.cos(a) * 1.15, math.sin(a) * 1.15, .1), (0, -.95, a))
    st = mat('#8b8680', '#6a655f', 5, .9, 0, .6, 14)
    for i in range(13): a = i * TAU / 13; link(ico(4, lambda p, k=i: p * (1 + .25 * nz(p, 1.3, k))), st, (1.6 * math.cos(a), 1.6 * math.sin(a), .12), (U(0, 3), U(0, 3), 0), U(.24, .34))
    for x, y, s, k in ((0, 0, .62, 0), (-.35, .1, .42, 1), (.35, .05, .46, 2), (.05, -.25, .36, 3)): flameobj((x, y, .35), s, k)
    l = bpy.data.lights.new('f', 'POINT'); l.energy = 160; l.color = (1, .5, .15); l.shadow_soft_size = .4; o = bpy.data.objects.new('f', l); bpy.context.scene.collection.objects.link(o); o.location = (0, -.7, 1.3); render('campfire')
@pic
def lettuce():
    R0(); reset((0, -5.2, 2.6), (0, 0, .8), 62); gs = [mat('#8fcf4a', '#5fa82a', 4, .32, .3, .35, 14), mat('#b8e27a', '#86c448', 4, .32, .35, .35, 14)]; 
    for ring, (n, w, l, t, r) in enumerate(((9, .62, 1.35, (1.15, 1.35), .15), (8, .55, 1.3, (.75, .95), .12), (7, .48, 1.2, (.4, .6), .08), (5, .4, 1.0, (.1, .3), .04))):
        for i in range(n): a = (i + ring * .4) * TAU / n; subd(link(leafm(w, l, -.25, .35, .13, 22, 14, seed=i * 3 + ring), gs[ring > 1], (math.sin(-a) * r, math.cos(a) * r, .15 + ring * .06), (PI / 2 - U(*t) + 0, U(-.1, .1), a)), 1)
    render('lettuce')
@pic
def beans():
    R0(); reset((0, -5, 3.2), (0, 0, .3), 66); m = [mat('#5fa036', '#458426', 5, .35, .2, .3, 20, coat=.2), mat('#74b445', '#549630', 5, .35, .2, .3, 20, coat=.2)]; 
    for i in range(30): b = U(-.35, .35); L = U(1.1, 1.5); P = [(L * t, b * t * t * 1.1, 0) for t in [j / 6 - 1 for j in range(13)]]; o = tube(P, lambda t: .085 * min(1, (t * 9 + .25), ((1 - t) * 7 + .12)) * (1 + .1 * math.sin(t * 40)), m[i % 2]); o.location = (U(-.4, .4), U(-.6, .6), .08 + i * .02); o.rotation_euler = (U(-.06, .06), U(-.06, .06), U(-.5, .5))
    g = mat('#5aa23a', '#3f8428', 6, .45, .2, .3, 16); leaves(3, [g], .42, .95, (-1.0, .85, .5), .02, (.1, .5), ruff=.03); render('beans')
@pic
def carrots():
    R0(); reset((0, -5.4, 3.2), (0, 0, .4), 60); ca = mat('#f58220', '#e4680c', 3, .38, .3, .35, 9, wave=('Z', 3)); g = mat('#5aa23a', '#3f8428', 6, .5, .2)
    for k in range(6):
        M = Matrix.Translation((-.35 + U(-.1, .1), -.75 + k * .3, .25 + (k % 2) * .22)) @ Euler((0, PI / 2, U(-.12, .12) + PI)).to_matrix().to_4x4() ; o = link(lathe(smoothp([(.001, -1.3), (.05, -1.15), (.13, -.5), (.2, .2), (.24, .6), (.18, .75), (.001, .72)], 7), 32), ca); o.matrix_world = M @ Matrix.Rotation(PI, 4, 'X')
        for i in range(6):
            a = i * 2.4; P = [(0, 0, -.7), (.08 * math.cos(a), .08 * math.sin(a), -1.05), (.25 * math.cos(a), .25 * math.sin(a), -1.75)]; t = tube(P, .022, g); t.matrix_world = M
            for q in range(9): u = .35 + q / 9 * .65; o = link(leafm(.05, .24, .1, .2, 0, 6, 3), g); o.matrix_world = M @ Matrix.Translation((.25 * u * u * math.cos(a), .25 * u * u * math.sin(a), -.7 - 1.05 * u)) @ Euler((U(0, 3), U(0, 3), U(0, 6))).to_matrix().to_4x4()
    render('carrots')
@pic
def zucchini():
    R0(); reset((0, -5.2, 2.8), (0, 0, .4), 62); m = mat('#2f6a24', '#6fa84a', 9, .28, .15, .15, 20, coat=.4, ramp=(.5, .72)); s = mat('#7fa85a', rough=.6); y = mat('#ffb81c', '#f59a0c', 4, .5, .4)
    for x, yy, z, r, k in ((0, .45, .34, .15, 1), (.1, -.3, .34, -.2, .95)): M = Matrix.Translation((x, yy, z)) @ Euler((0, PI / 2, r)).to_matrix().to_4x4() @ Matrix.Scale(k, 4); o = link(lathe(smoothp([(.001, -1.35), (.2, -1.3), (.33, -1.0), (.34, 0), (.27, 1.0), (.2, 1.2), (.001, 1.22)], 7), 40, lambda p, a: (p[0] * (1 + .02 * math.cos(a * 8)), p[1] * (1 + .02 * math.cos(a * 8)), p[2])), m); o.matrix_world = M; o = link(lathe([(.13, 1.15), (.1, 1.45), (.001, 1.46)], 6), s); o.matrix_world = M
    for i in range(6): a = i * TAU / 6; link(leafm(.2, .62, .5, .3, .04), y, (1.1, -.85, .12), (.75, 0, a))
    render('zucchini')
@pic
def radish():
    R0(); reset((0, -5.2, 2.6), (0, 0, .7), 60); m = mat('#d91f4f', '#c0143f', 3, .2, .3, coat=.6); w = mat('#fbeef0', rough=.4, sss=.4); g = mat('#5aa23a', '#3f8428', 6, .45, .2, .3, 16)
    for x, y, r in ((-.85, .1, .2), (.05, -.35, -.1), (.9, .15, -.3)):
        M = Matrix.Translation((x, y, .5)) @ Euler((-.35, r, 0)).to_matrix().to_4x4(); o = link(ico(5, lambda p: p * .46), m); o.matrix_world = M; t = tube([(0, 0, -.4), (.02, 0, -.6), (.1, 0, -.95)], lambda t: .07 * (1 - t) + .006, w); t.matrix_world = M
        for i in range(5): a = i * TAU / 5; o = link(leafm(.17, 1.05, .2, .3, .05), g); o.matrix_world = M @ Matrix.Translation((0, 0, .42)) @ Euler((PI / 2 - .35 - U(0, .2), 0, a)).to_matrix().to_4x4()
    render('radish')
@pic
def harvest():
    R0(); reset((0, -6, 2.8), (0, 0, .8), 60); wk = mat('#b98348', '#93622f', 12, .7, bump=.8, bsc=20, wave=('Z', 1))
    for k in range(9): z = .06 + k * .1; R = 1.25 + .045 * k; tube([(R * math.cos(a) * (1 + .02 * (-1) ** (i + k)), R * .72 * math.sin(a) * (1 + .02 * (-1) ** (i + k)), z) for i, a in enumerate([j * TAU / 40 for j in range(41)])], .062, wk)
    tm = mat('#d3200f', '#e23a1c', 2, .14, .3, coat=.7); g = mat('#5aa23a', '#3f8428', 6, .4, .25, .3, 16); y = mat('#f7c51c', '#eda80c', 3, .2, .3, coat=.6); zu = mat('#2f6a24', '#6fa84a', 9, .28, .15, coat=.4, ramp=(.5, .72)); ca = mat('#f58220', '#e4680c', 3, .38, .3, .35, 9, wave=('Z', 3)); eg = mat('#3a1a48', '#2a1036', 3, .12, .1, coat=.8)
    for x, yy, s in ((-.55, -.55, .4), (.1, -.68, .42), (-.95, -.1, .36)): link(ico(5, fruitf(.2, .84, .04, .035)), tm, (x, yy, 1.05), (.2, .1, 0), s)
    link(ico(5, fruitf(.24, 1.0, .1, .1, 4)), y, (.72, -.5, 1.1), (.4, .3, .4), .42); link(ico(5, fruitf(.24, 1.0, .1, .1, 4)), g, (1.05, .0, 1.1), (.2, .5, 1), .38)
    for x, r in ((-.4, -.35), (0.05, .1)): link(lathe(smoothp([(.001, 0), (.18, .04), (.24, .4), (.22, 1.3), (.15, 1.6), (.001, 1.62)], 6), 32), zu, (x, .25, .8), (-.1, r, 0))
    link(ico(5, lambda p: Vector((p.x * .34, p.y * .34, p.z * .75))), eg, (.55, .3, 1.3), (.1, .4, 0)); leaves(9, [g], .36, 1.1, (-.75, .3, 1.1), .05, (.2, .9), ruff=.09); leaves(5, [g], .3, .8, (1.0, .4, 1.1), .05, (.2, .9), ruff=.08)
    for i in range(4): t = link(lathe(smoothp([(.001, -.8), (.05, -.7), (.13, -.2), (.19, .4), (.13, .5), (.001, .48)], 6), 28), ca, (-1.2 + i * .3, -1.25 - .05 * i, .2), (0, 1.35, .5 + .25 * i))
    render('harvest')
@pic
def potfire():
    R0(); reset((0, -5.6, 2.4), (0, 0, 1.1), 60, world=.4); m = mat('#2f3436', rough=.45, metal=.6, bump=.2, bsc=30); link(lathe(smoothp([(.001, .8), (.8, .8), (1.0, 1.0), (1.05, 1.9)], 6) + [(1.12, 1.95), (1.12, 2.0), (1.0, 2.0)] + smoothp([(1.0, 1.9), (.95, 1.05), (.001, .9)], 6), 72), m); tube([(-1.1, 0, 1.75), (-1.0, -.0, 2.6), (0, 0, 3.05), (1.0, 0, 2.6), (1.1, 0, 1.75)], .045, m); liquid(.98, 1.82, mat('#b8481c', '#a03a12', 4, .15, .3, .4, 8, coat=.7), .04, 2)
    for i in range(26): a, r = U(0, TAU), U(0, .85); c = rnd.choice(('#f07c1c', '#f3c63a', '#5aa23a', '#7a2f1a', '#e8d8b0')); link(ico(3, lambda p, k=i: p * (1 + .2 * nz(p, 2, k))), mat(c, rough=.35, coat=.4, sss=.2), (r * math.cos(a), r * math.sin(a), 1.86), sc=U(.07, .13))
    w = mat('#6d4526', '#3f2614', 5, .85, bump=.9, bsc=16)
    for i in range(5): a = i * TAU / 5 + .5; link(lathe([(.001, 0), (.11, 0), (.12, 1.4), (.001, 1.4)], 16), w, (math.cos(a) * 1.0, math.sin(a) * 1.0, .1), (0, -1.35, a))
    for x, y, s, k in ((-.5, -.5, .34, 0), (0, -.6, .42, 1), (.5, -.45, .36, 2), (-.15, -.2, .4, 3)): flameobj((x, y, .15), s, k)
    render('potfire')
@pic
def pills():
    R0(); reset((0, -4.6, 3.6), (0, 0, .2), 68); a = [withmat(ico(4, lambda p: Vector((p.x * .15, p.y * .3, p.z * .12))), mat(c, rough=.25, coat=.5)) for c in ('#f28c28', '#f7f2e6', '#d8452a')]; pile(lambda i: link(a[i % 3 if i % 5 else 1]), 42, 1.0, .2, .4, .05, 80, spread=.6); render('pills')
@pic
def tabs():
    R0(); reset((0, -4.6, 3.6), (0, 0, .15), 68); a = withmat(lathe(smoothp([(.001, .09), (.2, .08), (.25, .04), (.25, -.02), (.2, -.06), (.001, -.07)], 4), 40), mat('#c8702a', '#b05a1a', 8, .3, coat=.6)); pile(lambda i: link(a), 22, .9, .2, .4, .06, 80, spread=.6); render('tabs')
@pic
def blackcaps():
    R0(); reset((0, -4.6, 3.4), (0, 0, .2), 68); a = withmat(ico(4, lambda p: Vector((p.x * .12 * (1 - p.y ** 8 * .5), p.y * .33, p.z * .12 * (1 - p.y ** 8 * .5)))), mat('#1c1c1e', rough=.15, coat=.8)); pile(lambda i: link(a), 34, 1.0, .2, .4, .05, 80, spread=.6); render('blackcaps')
@pic
def dustmask():
    R0(); reset((-2.9, -4.6, 1.9), (0, 0, .85), 62, world=.35); m = mat('#f4f5f4', '#e4e8ea', 5, .95, .1, .5, 50); [link(lathe([(rr, zz), (rr + .03, zz + .015), (rr + .06, zz - .01)], 90, lambda p, a: (p[0] * .85, p[1] * (1 + .15 * math.sin(a)), p[2] * (1 + .15 * max(0, math.sin(a))))), mat('#dfe5e8', rough=.9), (0, 0, .95), (PI / 2 + .1, 0, 0)) for rr, zz in ((.98, .16), (.5, .655))]; link(lathe([(1.0 * math.sin(t), .75 * math.cos(t) + .0) for t in [i / 24 * PI / 2 * 1.02 for i in range(25)]] + [(1.12, .0), (1.12, -.03)], 90, lambda p, a: (p[0] * .85, p[1] * (1 + .15 * math.sin(a)), p[2] * (1 + .15 * max(0, math.sin(a))) + .02 * math.sin(math.hypot(p[0], p[1]) * 22) * .6)), m, (0, 0, .95), (PI / 2 + .1, 0, 0)); el = mat('#f0b429', rough=.6); 
    for z in (1.5, .55): tube([(-.85, .05, z), (-1.3, 1.2, z + .1), (0, 2.2, z + .15), (1.3, 1.2, z + .1), (.85, .05, z)], .03, el)
    link(rbox(.6, .04, .1, .015, 2), mat('#c9ced2', metal=1, rough=.3), (0, -.63, 1.6), (.75, 0, 0)); render('dustmask')
@pic
def garlandplate(): pass
# ---- landscapes, opaque pictures
def sky(stops, sunp=None):
    w = bpy.context.scene.world; N = w.node_tree.nodes; Lk = w.node_tree.links.new; bg = N['Background']; tc = N.new('ShaderNodeTexCoord'); sp = N.new('ShaderNodeSeparateXYZ'); Lk(tc.outputs['Generated'], sp.inputs[0]); r = N.new('ShaderNodeValToRGB'); mp = N.new('ShaderNodeMapRange'); mp.inputs[1].default_value = -.05; mp.inputs[2].default_value = .6; Lk(sp.outputs[2], mp.inputs[0]); Lk(mp.outputs[0], r.inputs[0]); e = r.color_ramp.elements; e[0].position, e[0].color = stops[0][0], hexc(stops[0][1]); e[1].position, e[1].color = stops[-1][0], hexc(stops[-1][1])
    for p, c in stops[1:-1]: q = r.color_ramp.elements.new(p); q.color = hexc(c)
    n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 3.2; n.inputs['Detail'].default_value = 7; vm = N.new('ShaderNodeMapping'); vm.inputs['Scale'].default_value = (1, 1, 4.5); Lk(tc.outputs['Generated'], vm.inputs[0]); Lk(vm.outputs[0], n.inputs['Vector']); cr = N.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].position = .5; cr.color_ramp.elements[1].position = .72; Lk(n.outputs[0], cr.inputs[0]); mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mu = N.new('ShaderNodeMath'); mu.operation = 'MULTIPLY'; mu.inputs[1].default_value = .75; Lk(cr.outputs[0], mu.inputs[0]); Lk(mu.outputs[0], mx.inputs['Factor']); Lk(r.outputs[0], mx.inputs['A']); mx.inputs['B'].default_value = hexc(sky.cloud); Lk(mx.outputs['Result'], bg.inputs[0]); bg.inputs[1].default_value = 1
sky.cloud = '#ffffff'
def terrain(fn, X, Y, n, m):
    V, F = [], []
    for j in range(n):
        for i in range(n): x, y = X[0] + (X[1] - X[0]) * i / (n - 1), Y[0] + (Y[1] - Y[0]) * j / (n - 1); V.append((x, y, fn(x, y)))
    for j in range(n - 1):
        for i in range(n - 1): a = j * n + i; F.append((a, a + 1, a + n + 1, a + n))
    return link(mesh(V, F), m)
def fbm(x, y, s, o=6, ridge=0):
    v, a, t = 0, 1, 0
    for i in range(o): q = noise.noise(Vector((x * s, y * s, i * 7.7))); q = 1 - abs(q) * 2 if ridge else q; v += q * a; t += a; a *= .5; s *= 2.05
    return v / t
def snowmat(rock, rock2, snow, lo, hi, green='#3f5a34', gl=1):
    m = mat(rock, rock2, 1.2, .95, bump=1, bsc=6); N = m.node_tree.nodes; Lk = m.node_tree.links.new; b = N['Principled BSDF']; base = b.inputs['Base Color'].links[0].from_socket; g = N.new('ShaderNodeNewGeometry'); sp = N.new('ShaderNodeSeparateXYZ'); Lk(g.outputs['Position'], sp.inputs[0]); ns = N.new('ShaderNodeSeparateXYZ'); Lk(g.outputs['Normal'], ns.inputs[0]); a = N.new('ShaderNodeMapRange'); a.inputs[1].default_value = lo; a.inputs[2].default_value = hi; Lk(sp.outputs[2], a.inputs[0]); s = N.new('ShaderNodeMapRange'); s.inputs[1].default_value = .45; s.inputs[2].default_value = .7; Lk(ns.outputs[2], s.inputs[0]); mu = N.new('ShaderNodeMath'); mu.operation = 'MULTIPLY'; Lk(a.outputs[0], mu.inputs[0]); Lk(s.outputs[0], mu.inputs[1]); mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'; Lk(mu.outputs[0], mx.inputs['Factor']); Lk(base, mx.inputs['A']); mx.inputs['B'].default_value = hexc(snow)
    a2 = N.new('ShaderNodeMapRange'); a2.inputs[1].default_value = gl; a2.inputs[2].default_value = gl * .4; Lk(sp.outputs[2], a2.inputs[0]); m2 = N.new('ShaderNodeMix'); m2.data_type = 'RGBA'; Lk(a2.outputs[0], m2.inputs['Factor']); Lk(mx.outputs['Result'], m2.inputs['A']); m2.inputs['B'].default_value = hexc(green); Lk(m2.outputs['Result'], b.inputs['Base Color']); return m
def sunl(rot, e, col): l = bpy.data.lights.new('s', 'SUN'); l.energy = e; l.color = col; l.angle = .02; o = bpy.data.objects.new('s', l); bpy.context.scene.collection.objects.link(o); o.rotation_euler = rot
def fir(m, m2):
    bm = bmesh.new()
    for k in range(7):
        z = .25 + k * .24; r = .42 * (1 - k / 7.6); g = bmesh.ops.create_cone(bm, segments=11, radius1=r, radius2=.02, depth=.42, matrix=Matrix.Translation((0, 0, z + .2)))
        for v in g['verts']: v.co += Vector((U(-.05, .05), U(-.05, .05), U(-.05, .03)))
    me = bpy.data.meshes.new('fir'); bm.to_mesh(me); bm.free(); me.materials.append(m); return me
def forest(me, n, fn, box, sc=(.6, 1.2), zmin=.05, zmax=9):
    k = 0
    for i in range(n * 5):
        x, y = U(box[0], box[1]), U(box[2], box[3]); z = fn(x, y)
        if z < zmin or z > zmax: continue
        s = U(*sc); link(me[i % len(me)], None, (x, y, z - .06), (0, 0, U(0, 6)), (s * U(.8, 1.1), s * U(.8, 1.1), s), smooth=0); k += 1
        if k >= n: break
def lakescene(name, top, sunrot, sune, sunc, cloud, water, res=(760, 760), shore=1, tent=0, exposure=0):
    R0(); reset((0, -17, 1.9), (0, 10, 3.3), 32, sun=0); S = bpy.context.scene; S.render.resolution_x, S.render.resolution_y = res; sky.cloud = cloud; sky(top); sunl(sunrot, sune, sunc)
    f = lambda x, y: (max(0, (y - 14) / 16) ** 1.1 * 7.8 * (.55 + .75 * fbm(x + 40, y, .085, 6, 1)) * (.75 + .35 * math.sin(x * .13 + 1.2)) + .4 * fbm(x, y, .3) - .55 if y > 10 else -1.5) if abs(x) < 14 + y * .3 or 1 else 0
    side = lambda x, y: max(f(x, y), (abs(x) - 11 + 1.5 * fbm(x, y, .2) + (y < 0) * .0) * .5 - .4 + .3 * fbm(x, y, .4), (-9.6 - y) * .17 + .12 * fbm(x, y, .5) if shore else -9)
    terrain(side, (-30, 30), (-17, 40), 230, snowmat('#6a6863', '#4c4a48', '#f4f7fb', 4.2, 6.2, '#3d5a35', 2.6)); w = mat(water, rough=.05, bump=.12, bsc=1.6); w.node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value = 1; link(mesh([(-60, -30, 0), (60, -30, 0), (60, 60, 0), (-60, 60, 0)], [(0, 1, 2, 3)]), w); fm = [fir(mat('#2f5a30', '#1c3d20', 5, .9), None) for _ in range(3)]; forest(fm, 520, side, (-26, 26, 9, 26), (1.0, 1.9), .1, 3.2); forest(fm, 130, side, (-20, -8.5, -13, 9), (1.3, 2.6), .05, 6); forest(fm, 130, side, (8.5, 20, -13, 9), (1.3, 2.6), .05, 6)
    if tent:
        z = side(1.4, -13.2) + .02; t = mat('#f07a1c', '#e0660c', 4, .7, sss=.3, emit=1.6 if tent > 1 else .15); link(mesh([(-.9, -.7, 0), (.9, -.7, 0), (.9, .9, 0), (-.9, .9, 0), (0, -.55, 1.15), (0, .8, 1.1)], [(0, 4, 5, 3), (1, 2, 5, 4), (0, 1, 4), (3, 5, 2)]), t, (2.1, -10.6, side(2.1, -10.6) + .02), (0, 0, .75), smooth=0)
    render(name, opaque=1, exposure=exposure)
@pic
def sc_lake(): lakescene('sc_lake', [(0, '#ffe2b0'), (.18, '#f9c79a'), (.4, '#9cc4e4'), (1, '#3f7fc0')], (1.05, 0, -.9), 3.2, (1, .85, .66), '#fff0dc', '#1a4a66', tent=1)
@pic
def sc_dusk(): lakescene('sc_dusk', [(0, '#f08a4a'), (.12, '#c8587a'), (.35, '#4a4a92'), (1, '#0f1a42')], (1.35, 0, 2.6), .7, (1, .6, .5), '#5a3a6a', '#0c1c38', tent=2, exposure=.1)
@pic
def sc_day(): lakescene('sc_day', [(0, '#d8effa'), (.25, '#8cc8ee'), (1, '#1f6fc0')], (.8, 0, .7), 4, (1, .97, .9), '#ffffff', '#14607a')
@pic
def sc_coast():
    R0(); reset((0, -17, 2.4), (0, 4, 4.4), 34, sun=0); S = bpy.context.scene; S.render.resolution_x, S.render.resolution_y = 800, 640; sky.cloud = '#ffd9b8'; sky([(0, '#ffd08a'), (.14, '#f8a06a'), (.35, '#8a86c0'), (1, '#2a4a92')]); sunl((1.2, 0, -1.0), 3.4, (1, .78, .55)); f = lambda x, y: 2.4 * max(0, 1 - ((x - 4) / 8) ** 2 - ((y - 5) / 8) ** 2) ** .6 * (1 + .25 * fbm(x, y, .35)) + .5 * fbm(x, y, .7, 6, 1) - .75; terrain(f, (-14, 20), (-12, 20), 220, snowmat('#7a6a5c', '#4f453c', '#5f8a3f', 1.0, 1.6, '#4a4038', .3)); link(mesh([(-90, -30, 0), (90, -30, 0), (90, 120, 0), (-90, 120, 0)], [(0, 1, 2, 3)]), mat('#1c4a6a', rough=.08, bump=.7, bsc=1.1)); W, Rr = mat('#fbf7ee', rough=.6), mat('#d8322a', rough=.5); z0 = f(4, 5) - .1; prof = lambda t: 1.0 - .36 * t
    for k in range(7): t0, t1 = k / 7, (k + 1) / 7; link(lathe([(prof(t0), z0 + t0 * 6.2), (prof(t1), z0 + t1 * 6.2)], 48), Rr if k % 2 else W, (4, 5, 0))
    top = z0 + 6.2; link(lathe([(.62, top), (.92, top), (.92, top + .12), (.001, top + .12)], 40), mat('#22262a', rough=.5), (4, 5, 0)); link(lathe([(.42, top + .1), (.42, top + .95)], 32), mat('#ffe08a', emit=5), (4, 5, 0)); link(lathe([(.56, top + .95), (.001, top + 1.55)], 32), Rr, (4, 5, 0))
    for i in range(12): a = i * TAU / 12; tube([(4 + .88 * math.cos(a), 5 + .88 * math.sin(a), top + .1), (4 + .88 * math.cos(a), 5 + .88 * math.sin(a), top + .55)], .02, mat('#22262a', rough=.5))
    link(rbox(2.6, 1.8, 1.3, .02, 1), W, (6.8, 4.6, f(6.8, 4.6) + .5)); link(mesh([(-1.45, -1.0, 0), (1.45, -1.0, 0), (1.45, 1.0, 0), (-1.45, 1.0, 0), (-1.45, 0, .9), (1.45, 0, .9)], [(0, 1, 5, 4), (2, 3, 4, 5), (0, 4, 3), (1, 2, 5)]), Rr, (6.8, 4.6, f(6.8, 4.6) + 1.14), smooth=0)
    for i in range(3): link(rbox(.32, .03, .4, .01, 1), mat('#ffd45a', emit=3), (6.0 + i * .75, 3.68, f(6.8, 4.6) + .6))
    for i, (x, y, s) in enumerate(((-7, 6, 1.1), (-11, 14, .8))): link(mesh([(-.9, -.25, 0), (.9, -.25, 0), (1.2, 0, .35), (.8, .25, 0), (-.9, .25, 0), (-1.1, 0, .35)], [(0, 1, 2, 5), (2, 3, 4, 5)]), mat('#6a3a22', rough=.6), (x, y, .05), (0, 0, .3), s, smooth=0); link(mesh([(0, 0, .3), (.95, 0, .45), (0, 0, 2.6), (-.1, 0, .35), (-.75, 0, .5), (-.1, 0, 2.3)], [(0, 1, 2), (3, 5, 4)]), W, (x, y, .05), (0, 0, .3), s, smooth=0)
    render('sc_coast', opaque=1)
@pic
def sc_field():
    R0(); reset((0, -16, 2.8), (0, 10, 2.6), 34, sun=0); S = bpy.context.scene; S.render.resolution_x, S.render.resolution_y = 800, 640; sky.cloud = '#fff6e6'; sky([(0, '#ffe9b8'), (.2, '#c8e2ee'), (.5, '#7ab8e2'), (1, '#2a72b8')]); sunl((1.05, 0, -.8), 4, (1, .9, .7)); f = lambda x, y: .25 * fbm(x, y, .07) * 5 + max(0, (y - 24) / 14) * 2.6 * (.8 + .5 * fbm(x, y, .06)); terrain(lambda x, y: f(x, y) + (.13 * math.sin(x * 7.0) if y < 14 else 0), (-34, 34), (-15, 50), 330, mat('#4a3322', '#36241a', 5, .95, bump=.6, bsc=8)); g = [mat('#5fae32', '#3f8a22', 5, .5, .2), mat('#79c044', '#569a2c', 5, .5, .2)]; me = []
    for k in range(4):
        bm = bmesh.new()
        for i in range(7):
            l = leafm(.12, .5, .5, .3, .03, 6, 3, seed=i); q = bmesh.new(); q.from_mesh(l); q.transform(Matrix.Rotation(i * TAU / 7 + U(-.2, .2), 4, 'Z') @ Matrix.Rotation(U(.5, 1.1), 4, 'X')); t = bpy.data.meshes.new('t'); q.to_mesh(t); q.free(); bm.from_mesh(t)
        e = bpy.data.meshes.new('p'); bm.to_mesh(e); bm.free(); e.materials.append(g[k % 2]); me.append(e)
    P = TAU / 7.0
    for r in range(-17, 18):
        for j in range(46): y = -13.4 + j * .56 + U(-.06, .06); x = (r + .25) * P; 
        for j in range(46):
            y = -13.4 + j * .56 + U(-.06, .06); x = (r + .25) * P * 1.0
            if abs(x) < 5 + (y + 16) * .62: link(me[(j + r) % 4], None, (x, y, f(x, y) + .12), (0, 0, U(0, 6)), U(.85, 1.25))
    terrain(lambda x, y: f(x, y) + .16, (-40, 40), (13, 52), 80, mat('#8fb84a', '#6a9a34', .6, .9)); rd, wh, rf = mat('#a8281e', '#8e1f16', 5, .7), mat('#f6f1e6', rough=.6), mat('#5a5f66', rough=.5); z = f(5, 20) + .1; link(rbox(4, 5, 2.6, .01, 1), rd, (5.5, 21, z + 1.3)); link(mesh([(-2.2, -2.7, 0), (-1.45, -2.7, 1.25), (0, -2.7, 1.9), (1.45, -2.7, 1.25), (2.2, -2.7, 0), (-2.2, 2.7, 0), (-1.45, 2.7, 1.25), (0, 2.7, 1.9), (1.45, 2.7, 1.25), (2.2, 2.7, 0)], [(0, 1, 6, 5), (1, 2, 7, 6), (2, 3, 8, 7), (3, 4, 9, 8)]), rf, (5.5, 21, z + 2.55), smooth=0); link(mesh([(-2.0, -2.5, 0), (2.0, -2.5, 0), (1.35, -2.5, 1.15), (0, -2.5, 1.75), (-1.35, -2.5, 1.15)], [(0, 1, 2, 3, 4)]), rd, (5.5, 21, z + 2.55), smooth=0); link(rbox(1.5, .06, 1.7, .01, 1), wh, (5.5, 18.47, z + .85)); link(rbox(.7, .06, .7, .01, 1), wh, (5.5, 18.44, z + 3.2)); link(lathe([(.9, 0), (.9, 4.6), (.75, 5.1), (.001, 5.4)], 40), mat('#cfd3d6', metal=.8, rough=.4), (8.7, 21.5, z))
    tr = [ico(3, lambda p, k=k: Vector((p.x, p.y, p.z * 1.1)) * (1 + .3 * nz(p, 2, k))) for k in range(3)]; tm = mat('#4f8a34', '#35681f', 4, .9, bump=1, bsc=8)
    for i in range(70): x = U(-30, 30); y = U(24, 34); link(tr[i % 3], tm, (x, y, f(x, y) + 1), (0, 0, U(0, 6)), U(.9, 1.7))
    render('sc_field', opaque=1)
if __name__ == '__main__':
    del PIC['garlandplate']; food = set(k for k, v in PIC.items() if v.__module__ == 'pics_food'); N = [a for a in sys.argv[1:] if not a.startswith('-')] or [k for k in PIC if k not in food and not os.path.exists(f'{OUT}/{k}.webp')]
    for k in N:
        try: PIC[k]()
        except Exception as e: import traceback; print('FAULT', k, e); traceback.print_exc(limit=-3)
