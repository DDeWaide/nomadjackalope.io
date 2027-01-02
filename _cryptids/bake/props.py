"""Loose things that move: each alcove's own are one net, a bone for each thing. And the visitor's gloves."""
from beasts import beast, V, np, Beast, nor, biped, hand, UP
from forms import *
def loose(name, things, step=.008, tris=500):
    b = Beast(name, [(n, None, p) for n, p in things], step=step, tris=tris); b.lumps.clear(); b.H = 1; return b
def lathe(b, c, prof, bone, col, sides=14, **k): c = V(*c); A = np.linspace(0, 2 * np.pi, sides + 1); G = [[c + V(np.sin(a) * r, y, np.cos(a) * r) for a in A] for r, y in prof]; n = len(prof) * (sides + 1); b.sheet([r[::-1] for r in G], np.tile([b.I[bone], 0, 0, 0], (n, 1)), np.tile([1., 0, 0, 0], (n, 1)), col, **k)
def brick(b, bone, c, z, col, mat='stone', turn=None, bev=.010, **k):
    from geo import Geo
    g = Geo(); g.box((0, 0, 0), z, col, mat, bev=bev); p = g.P[0]; Q = euler_(turn or (0, 0, 0)); from clay import lin; q = b.part(p['v'] @ Q.T + V(*c), p['f'], bone, col, mat=mat, n=p['n'] @ Q.T, uv=p['uv'], **k); return q
def euler_(t):
    from clay import euler
    return euler(t)

@beast
def p_jersey():
    R = np.random.default_rng(3); th = [('lantern', (.80, 2.44, .75))] + [('b%d' % i, (-.42 + .28 * (i % 4), 1.74, -.62 + (.40 if i < 4 else -.40))) for i in range(8)]; b = loose('p_jersey', th); c = (.80, 0, .75); K = (52, 50, 50)
    lathe(b, c, [(.0, 2.30), (.085, 2.30), (.09, 2.32), (.07, 2.345)], 'lantern', K, mat='metal', gloss=.6); lathe(b, c, [(.066, 2.345), (.080, 2.41), (.078, 2.49), (.058, 2.55)], 'lantern', (255, 196, 110), glow=.75, gloss=1.); lathe(b, c, [(.062, 2.55), (.075, 2.57), (.045, 2.62), (.012, 2.66), (.0, 2.70)], 'lantern', K, mat='metal', gloss=.6); [b.tube([V(.80 + np.sin(a) * .088, 2.33, .75 + np.cos(a) * .088), V(.80 + np.sin(a) * .094, 2.45, .75 + np.cos(a) * .094), V(.80 + np.sin(a) * .070, 2.56, .75 + np.cos(a) * .070)], .004, 'lantern', K, sides=4, mat='metal') for a in (0, 1.57, 3.14, 4.71)]; b.ball((.80, 2.43, .75), (.012, .030, .012), 'lantern', (255, 240, 190), glow=1.)
    [brick(b, 'b%d' % i, th[i + 1][1], (.20, .066, .10), tuple(np.array((146, 76, 60)) * (.8 + .4 * R.random())), 'brick') for i in range(8)]; return b

@beast
def p_hodag():
    b = loose('p_hodag', [('dyn', (0, .055, .80)), ('fuse', (0, .10, .92))]); o = V(0, .055, .80); C = (178, 48, 36)
    for i, (x, y) in enumerate(((0, 0), (.047, .0), (-.047, 0), (.024, .041), (-.024, .041), (0, .080))): b.tube([o + V(x, y, -.115), o + V(x, y, .115)], .0235, 'dyn', C, sides=9, mat='paint', gloss=.3); b.tube([o + V(x, y, .112), o + V(x, y, .118)], .0205, 'dyn', (206, 180, 136), sides=9)
    for z in (-.06, .05): b.tube([o + V(np.sin(t) * .078, .030 + np.cos(t) * .062, z) for t in np.linspace(0, 6.28, 15)], .006, 'dyn', (40, 34, 30), sides=5, cap=False)
    b.tube([o + V(0, .03, .115), o + V(.01, .07, .16), o + V(-.02, .12, .18), o + V(.01, .17, .17)], .005, 'fuse', (216, 206, 180), sides=5); b.meta['tip'] = [.01, .225, .97]; return b

@beast
def p_bigfoot():
    b = loose('p_bigfoot', [('rock', (0, .22, .55))], step=.022, tris=900); b.clay(step=.022, tris=900); R = np.random.default_rng(2); b.egg((0, .22, .55), (.24, .20, .22), .05, 'rock', (112, 116, 100), mat='stone'); [b.egg(V(0, .22, .55) + nor(R.random(3) - .5) * .15, .06 + .07 * R.random(3), .05, 'rock', (104, 110, 92), turn=tuple(R.random(3) * 3), mat='stone') for _ in range(9)]; b.egg((0, .36, .52), (.16, .06, .15), .03, 'rock', (74, 96, 52), mat='leaves'); return b

@beast
def p_medusa():
    b = loose('p_medusa', [('mouse', (0, .03, 1.05)), ('pebble', (0, .025, 1.05)), ('shield', (.62, .42, -.66))]); b.clay(step=.004, tris=600); M = (122, 104, 88); k = dict(mat='fur', hair=.004); b.egg((0, .034, 1.04), (.024, .024, .042), .012, 'mouse', M, **k); b.egg((0, .036, 1.085), (.016, .016, .022), .010, 'mouse', M, **k); b.cone((0, .034, 1.095), (0, .030, 1.118), .010, .004, .006, 'mouse', M, **k); b.both(lambda: (b.egg((.013, .053, 1.078), (.009, .010, .003), .003, 'mouse', (176, 130, 116), mat='plain'), b.egg((.014, .010, 1.065), (.006, .010, .007), .005, 'mouse', M, **k), b.egg((.016, .010, 1.015), (.008, .010, .012), .005, 'mouse', M, **k))); [b.ball((s * .009, .041, 1.099), .0032, 'mouse', (12, 10, 10), fine=1, gloss=1.) for s in (-1, 1)]; b.tube([V(0, .030, 1.0), V(.01, .012, .965), V(-.01, .008, .93), V(.005, .008, .90)], [.004, .003, .0025, .001], 'mouse', (190, 146, 132), sides=4, sway=[0, .1, .2, .3])
    b.clay(step=.006, tris=120); b.egg((0, .02, 1.05), (.030, .020, .040), .01, 'pebble', (176, 174, 162), mat='stone'); c = V(.62, .42, -.66); n = nor(V(-.25, .30, 1)); s = nor(np.cross((0, 1, 0), n)); u = np.cross(n, s); A = np.linspace(0, 2 * np.pi, 37); P = [(0, .055), (.18, .045), (.30, .018), (.335, .0), (.36, .012), (.375, 0), (.37, -.012)]; b.sheet([[c + (s * np.sin(a) + u * np.cos(a)) * r + n * h for a in A] for r, h in P], np.tile([b.I['shield'], 0, 0, 0], (37 * 7, 1)), np.tile([1., 0, 0, 0], (37 * 7, 1)), np.repeat([(150, 118, 66), (134, 104, 58), (118, 90, 50), (90, 66, 38), (142, 104, 58), (96, 68, 38), (96, 68, 38)], 37, 0), mat='metal', gloss=.95); return b

@beast
def p_minotaur():
    th = [('w%d' % i, (-.62 + .34 * (i % 4) + .17 * (i // 4) - .08 + .05, .115 + .23 * (i // 4), .42)) for i in range(8)]; b = loose('p_minotaur', th); R = np.random.default_rng(1); [brick(b, n, p, (.335, .226, .17), tuple(np.array((186, 160, 120)) * (.84 + .3 * R.random())), 'stone', bev=.014) for n, p in th]; return b

@beast
def p_harpy():
    T = .745; th = [('bread', (-.58, T + .045, .98)), ('grapes', (-.22, T + .03, 1.02)), ('goblet', (.10, T, 1.06)), ('jug', (.38, T, .94)), ('cheese', (.66, T + .03, 1.02)), ('plate', (-.22, T, 1.02))]; b = loose('p_harpy', th, step=.007, tris=500); b.clay(step=.009, tris=500); b.egg((-.58, T + .045, .98), (.13, .055, .07), .02, 'bread', (176, 116, 62), mat='plaster'); [b.cut((-.64 + .06 * i, T + .105, .98), (.010, .020, .06), .006, turn=(0, .5, 0)) for i in range(3)]; R = np.random.default_rng(4)
    for i in range(34): a = R.random() * 6.28; r = .062 * R.random() ** .5; h = .055 * (1 - r / .07); b.ball((-.22 + np.sin(a) * r * 1.3, T + .022 + h * R.random(), 1.02 + np.cos(a) * r), .0135, 'grapes', (96, 34, 84), fine=1, gloss=.8)
    b.tube([V(-.22, T + .075, 1.02), V(-.20, T + .11, 1.0)], .004, 'grapes', (92, 76, 40), sides=4); lathe(b, (.10, T, 1.06), [(.038, 0), (.034, .006), (.008, .016), (.007, .055), (.030, .070), (.042, .105), (.040, .135), (.034, .135), (.030, .09), (0, .08)], 'goblet', (206, 170, 92), mat='metal', gloss=.95); lathe(b, (.38, T, .94), [(.050, 0), (.075, .05), (.082, .10), (.060, .17), (.036, .20), (.050, .235), (.044, .235)], 'jug', (166, 92, 60), mat='plaster', gloss=.3); b.tube([V(.44, T + .205, .94), V(.495, T + .19, .94), V(.48, T + .10, .94), V(.455, T + .08, .94)], .008, 'jug', (166, 92, 60), sides=6); lathe(b, (.66, T, 1.02), [(0, 0), (.085, 0), (.09, .012), (.09, .050), (.085, .06), (0, .062)], 'cheese', (226, 190, 96), mat='plaster', sides=20); lathe(b, (-.22, T, 1.02), [(.05, 0), (.10, .008), (.125, .018), (.120, .020), (.0, .010)], 'plate', (190, 178, 156), mat='plaster', gloss=.4, sides=20); return b

def fish(b, bone, c, k, col, belly, d=(0, 0, 1)):
    d = nor(V(*d)); u = V(0, 1, 0); s = np.cross(u, d); P = lambda z, y=0, x=0: V(*c) + (d * z + u * y + s * x) * k; b.tube([P(.50), P(.38), P(.18), P(-.08), P(-.30), P(-.44)], np.array([.03, .105, .155, .130, .065, .030]) * k, bone, lambda t, a: np.array(col) * (.8 + .3 * (int(t * 16 + a) % 2)) if np.cos(a) > -.25 else belly, sides=9, up=u, mat='scales', gloss=.8); b.sheet([[P(-.42, .02), P(-.42, -.02)], [P(-.62, .16), P(-.56, 0)], [P(-.66, .20), P(-.62, -.02)]], np.tile([b.I[bone], 0, 0, 0], (6, 1)), np.tile([1., 0, 0, 0], (6, 1)), col, gloss=.6, mat='hide'); b.sheet([[P(-.42, .02), P(-.42, -.02)], [P(-.56, 0), P(-.62, -.16)], [P(-.60, 0), P(-.66, -.20)]], np.tile([b.I[bone], 0, 0, 0], (6, 1)), np.tile([1., 0, 0, 0], (6, 1)), col, gloss=.6, mat='hide'); b.feather(P(.16, .12), P(-.12, .27), .22 * k, s, bone, col, mat='hide'); [(b.feather(P(.14, -.06, q * .11), P(-.04, -.16, q * .26), .13 * k, u, bone, col, mat='hide'), b.ball(P(.36, .045, q * .078), .020 * k, bone, (14, 14, 14), fine=1, gloss=1.)) for q in (-1, 1)]
@beast
def p_hydra(): b = loose('p_hydra', [('fish', (0, 1.0, 1.0))]); fish(b, 'fish', (0, 1.0, 1.0), .55, (150, 162, 168), (222, 224, 214), d=(1, 0, 0)); return b
@beast
def p_poseidon():
    R = np.random.default_rng(5); th = [('f%d' % i, (0, 1.2, 0)) for i in range(7)]; b = loose('p_poseidon', th); C = [(236, 140, 50), (90, 170, 220), (240, 210, 80)]; [fish(b, n, p, .16 + .05 * R.random(), C[i % 3], (240, 236, 220)) for i, (n, p) in enumerate(th)]; return b
@beast
def p_cerberus(): b = loose('p_cerberus', [('stick', (.35, .03, 1.35))]); o = V(.35, .03, 1.35); b.tube([o + V(-.24, 0, .03), o + V(-.08, .012, -.005), o + V(.10, 0, .01), o + V(.25, .015, -.03)], [.019, .021, .018, .013], 'stick', (122, 88, 58), sides=7, mat='bark'); b.tube([o + V(.08, 0, .01), o + V(.13, .05, .05)], [.011, .005], 'stick', (122, 88, 58), sides=5, mat='bark'); return b
@beast
def p_lizard():
    th = [('c0', (-.40, .84, .44)), ('c1', (.40, .84, .44)), ('c2', (0, .90, .30)), ('c3', (0, .72, .88))]; b = loose('p_lizard', th); K = dict(mat='metal', gloss=1.); C = (206, 208, 206); [b.tube([V(s * .40, .80, .86), V(s * .43, .86, .55), V(s * .43, .915, .20), V(s * .41, .95, -.10)], [.010, .014, .014, .010], n, C, sides=6, flat=.6, **K) for s, n in ((-1, 'c0'), (1, 'c1'))]; b.tube([V(0, .80, .86), V(0, .87, .55), V(0, .93, .20), V(0, .965, -.10)], [.011, .016, .016, .012], 'c2', C, sides=6, flat=.7, **K); b.tube([V(-.34, .755, .86), V(0, .775, .885), V(.34, .755, .86)], [.012, .015, .012], 'c3', C, sides=6, **K); return b
@beast
def p_worm():
    b = loose('p_worm', [('mound', (0, 0, 0))]); G_ = [[V(np.sin(a) * r * (1 + .10 * np.sin(a * 3 + r * 9)), .26 * np.exp(-(r / .24) ** 2) - .012, np.cos(a) * r * 1.35) for a in np.linspace(0, 2 * np.pi, 25)] for r in np.linspace(.001, .60, 9)]; b.sheet(G_, np.zeros((225, 4), int), np.tile([1., 0, 0, 0], (225, 1)), (206, 156, 98), mat='sand'); return b
@beast
def p_circe():
    b = loose('p_circe', [('cup', (0, 1.0, 0))]); c = (0, 1.0, 0); lathe(b, c, [(.030, -.085), (.028, -.080), (.007, -.070), (.006, -.030), (.022, -.018), (.040, .010), (.045, .045), (.043, .050), (.036, .030), (.004, .012)], 'cup', (208, 162, 70), mat='metal', gloss=.95); lathe(b, c, [(.039, .036), (.001, .036)], 'cup', (150, 40, 190), glow=.55, gloss=1.); return b
@beast
def p_bray():
    b = loose('p_bray', [('leg', (0, .8, .4))], step=.007, tris=420); b.clay(step=.007, tris=420); o = V(0, .8, .4); b.cone(o + V(-.10, 0, 0), o + V(.02, 0, 0), .050, .034, .02, 'leg', (134, 24, 20), mat='hide', gloss=.9); b.cone(o + V(.0, 0, 0), o + V(.17, .012, .01), .026, .014, .02, 'leg', (134, 96, 64), mat='fur'); b.cone(o + V(.17, .012, .01), o + V(.23, .0, .02), .015, .012, .01, 'leg', (50, 40, 34), mat='plain'); b.tube([o + V(-.16, .004, 0), o + V(-.09, 0, 0)], [.017, .014], 'leg', (226, 214, 188), sides=6, gloss=.5); return b
@beast
def p_arachne(): b = loose('p_arachne', [('shuttle', (0, 1.2, .8))]); o = V(0, 1.2, .8); b.tube([o + V(-.09, 0, 0), o + V(-.04, 0, .004), o + V(.04, 0, .004), o + V(.09, 0, 0)], [.002, .014, .014, .002], 'shuttle', (156, 104, 62), sides=7, mat='wood', gloss=.6); b.tube([o + V(-.035, 0, .006), o + V(.035, 0, .006)], .0125, 'shuttle', (190, 44, 50), sides=7, mat='cloth'); return b
@beast
def p_chimera(): b = loose('p_chimera', [('ember', (1.02, 1.32, .92))]); [b.ball((1.02 + .03 * np.sin(i * 2.4), 1.30 + .012 * (i % 3), .92 + .03 * np.cos(i * 2.4)), .020, 'ember', (60, 26, 14), fine=1, glow=.25) for i in range(9)]; return b
@beast
def p_cyclops(): b = loose('p_cyclops', [('bowl', (.62, .55, .95))]); lathe(b, (.70, .548, .02), [(.05, 0), (.06, .01), (.13, .06), (.14, .085), (.132, .085), (.05, .02), (0, .018)], 'bowl', (150, 96, 58), mat='wood', gloss=.4, sides=20); b.J['bowl'][:] = (.70, .56, .02); return b
@beast
def glove():
    b = biped('glove', 1.75, step=.008, tris=100, spread=30); b.lumps.clear(); C = (112, 78, 52); D = (70, 48, 34); f, u = b.arm, b.back; w = b.J['handL']; hand(b, .195, C, n=4, claw=0, thick=1.02, mat='hide', palm=(134, 98, 66), knuckle=(100, 68, 44), tris=1500, step=.0062, gloss=.22)
    def cuff(): t = V(0, 0, 1); A = np.linspace(0, 2 * np.pi, 19); G_ = [[w + f * z + (u * np.cos(a) * r * .86 + t * np.sin(a) * r) for a in A] for z, r in ((-.004, .033), (-.030, .037), (-.085, .046), (-.115, .050), (-.118, .046), (-.05, .036))]; b.sheet(G_, np.tile([b.I['handL'], 0, 0, 0], (114, 1)), np.tile([1., 0, 0, 0], (114, 1)), np.repeat([C, C, C, D, D, (30, 22, 18)], 19, 0), mat='hide', gloss=.25); [b.tube([w + f * z + (u * np.cos(a) * r * .87 + t * np.sin(a) * r) for a in A], .0022, 'handL', (196, 166, 116), sides=4, cap=False) for z, r in ((-.022, .037), (-.098, .0495))]; b.tube([w + f * (-.045) + (u * np.cos(a) * .0385 * .86 + t * np.sin(a) * .0385) for a in A], .0055, 'handL', D, sides=5, cap=False, flat=.5); b.ball(w - f * .045 + u * .035, (.010, .010, .010), 'handL', (196, 156, 84), mat='metal', gloss=.95)
    b.both(cuff); return b

@beast
def hat():
    """what a visitor wears: the night watchman's hat, with a lamp on it"""
    b = loose('hat', [('head', (0, 0, 0))]); C = (84, 66, 48); D = (46, 34, 26); A = np.linspace(0, 2 * np.pi, 33); brim = lambda a: .150 + .010 * np.cos(2 * a); rows = [[V(np.sin(a) * r * .92, y + (.022 * np.cos(2 * a) * -1 if r > .12 else 0), np.cos(a) * r) for a in A] for r, y in ((.095, .115), (.150, .108), (.168, .112), (.170, .118), (.150, .115), (.100, .122))]; n = 33; put = lambda G, c, **k: b.sheet([r[::-1] for r in G], np.zeros((len(G) * n, 4), int), np.tile([1., 0, 0, 0], (len(G) * n, 1)), c, **k); put(rows, C, mat='cloth'); put([[V(np.sin(a) * r * .90, y - (.030 * max(0, 1 - (np.sin(a) * r / .05) ** 2) if y > .22 else 0), np.cos(a) * r) for a in A] for r, y in ((.101, .118), (.099, .150), (.094, .200), (.084, .236), (.060, .250), (.001, .252))], C, mat='cloth'); put([[V(np.sin(a) * .1045 * .905, y, np.cos(a) * .1045) for a in A] for y in (.122, .150)], D, mat='cloth', gloss=.2)
    b.tube([V(0, .145, .098), V(0, .147, .128)], [.026, .030], 'head', (150, 120, 70), sides=12, mat='metal', gloss=.95); b.ball((0, .147, .127), (.024, .024, .008), 'head', (255, 236, 190), glow=1., gloss=1.); return b
