"""The people of the house, sculpted in clay with a skeleton inside (clay.py and forms.py, the kit of the creature games on this site).
python3 _ghosts/bake/ghosts.py WORK look [NAME ...]   quick pictures, WORK/NAME.png
python3 _ghosts/bake/ghosts.py WORK bake              ghosts/data/ghosts.bin and ghosts.json
A ghost stands at the origin, looks along +z, y is up, metres. Colours only matter for the quick pictures: the page draws them as light."""
import pathlib, sys
import numpy as np
HERE = pathlib.Path(__file__).resolve().parent; sys.path.insert(0, str(HERE)); from clay import *; from forms import *; from pack import Pack   # noqa: E402,F403
OUT = HERE.parents[1] / 'ghosts' / 'data'; V = lambda *a: np.array(a, float); MAKE = {}
def ghost(f): MAKE[f.__name__] = f; return f
def lady(name, H=1.72, spread=36, extra=(), **k):
    return biped(name, H, hip=.525, chest=.705, neck=.815, head=.850, sh=.096, shy=.790, arm=(.158, .148), wide=.050, spread=spread, step=k.pop('step', .0115), tris=k.pop('tris', 2400), extra=extra, **k)
def lathe(b, prof, bone, col, at=(0, 0, 0), axis=(0, 1, 0), seg=28, wave=None, **k):
    """turned on a wheel: prof is a list of (radius, height). uv.x goes once round, uv.y along the profile"""
    a = nor(axis); e = nor(np.cross(a, (0, 0, 1) if abs(a[2]) < .9 else (1, 0, 0))); q = np.cross(a, e); at = V(*at); P = []; UV = []; run = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(np.array(prof, float), axis=0).T))]); run /= run[-1]
    for j, (r, h) in enumerate(prof):
        for i in range(seg + 1): t = 2 * np.pi * i / seg; r2 = r * (1 + (wave(t, j / (len(prof) - 1)) if wave else 0)); P.append(at + a * h + (e * np.cos(t) + q * np.sin(t)) * r2); UV.append((i / seg, run[j]))
    w = seg + 1; F = [z for j in range(len(prof) - 1) for i in range(seg) for z in ([j * w + i, j * w + i + 1, (j + 1) * w + i + 1], [j * w + i, (j + 1) * w + i + 1, (j + 1) * w + i])]; P = np.array(P); F = np.array(F); g = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); keep = np.linalg.norm(g, axis=1) > 1e-12; F = F[keep]; g = g[keep]; N = np.zeros_like(P); [np.add.at(N, F[:, i], g) for i in range(3)]
    for j in range(len(prof)): N[j * w] = N[j * w + seg] = N[j * w] + N[j * w + seg]
    N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-12; mid = P - at; out = mid - np.outer(mid @ a, a)
    if (N * out).sum() < 0: N = -N; F = F[:, ::-1]
    return b.part(P, F, bone, col, n=N, uv=UV, **k)

@ghost
def thimble():
    """the ferryman's cat"""
    C = (150, 162, 178); D = (108, 120, 138); b = Beast('thimble', [('root', None, (0, .222, -.128)), ('spine', 'root', (0, .232, -.020)), ('chest', 'spine', (0, .226, .088)), ('neck', 'chest', (0, .264, .140)), ('head', 'neck', (0, .318, .186)), ('tail1', 'root', (0, .240, -.196)), ('tail2', 'tail1', (0, .256, -.250)), ('tail3', 'tail2', (0, .290, -.298)), ('tail4', 'tail3', (0, .336, -.330)), ('tail5', 'tail4', (0, .386, -.340)), ('tail6', 'tail5', (0, .434, -.328))], step=.0058, tris=5600)
    b.pair('earL', 'head', (.036, .374, .174)); b.pair('armL1', 'chest', (.038, .210, .096)); b.pair('armL2', 'armL1', (.045, .130, .068)); b.pair('armL3', 'armL2', (.043, .056, .090)); b.pair('handL', 'armL3', (.043, .018, .098)); b.pair('legL1', 'root', (.038, .206, -.124)); b.pair('legL2', 'legL1', (.052, .128, -.076)); b.pair('legL3', 'legL2', (.048, .072, -.160)); b.pair('footL', 'legL3', (.044, .018, -.136)); J = b.J; m = .030; o = dict(mat='fur', hair=.020)
    b.clay(tuft=dict(n=2300, wide=.24, lift=.34)); b.egg((0, .212, .072), (.060, .076, .082), m, 'chest', C, mat='fur', hair=.028); b.cone((0, .218, .085), (0, .218, -.03), .061, .058, m, 'spine', C, mat='fur', hair=.028); b.cone((0, .216, -.02), (0, .218, -.125), .059, .057, m, 'spine', C, mat='fur', hair=.030); b.egg((0, .214, -.134), (.058, .066, .070), m, 'root', C, mat='fur', hair=.028); b.cone((0, .238, .108), (0, .296, .160), .050, .042, m, 'neck', C, mat='fur', hair=.036); b.egg((0, .204, .124), (.042, .056, .034), .02, 'chest', C, mat='fur', hair=.044)
    def f():
        s, e, w, h = J['armL1'], J['armL2'], J['armL3'], J['handL']; b.egg(s + V(-.004, -.010, -.004), (.024, .044, .032), .02, 'armL1', C, **o); b.cone(s, e, .025, .0185, .014, 'armL1', C, **o); b.cone(e, w, .0180, .0140, .008, 'armL2', C, mat='fur', hair=.010); b.cone(w, h + V(0, .006, 0), .0140, .0140, .006, 'armL3', C, mat='fur', hair=.008); b.egg(h + V(0, -.003, .010), (.0165, .0125, .0215), .006, 'handL', C, mat='fur', hair=.006)
        for q in (-1, 0, 1): b.egg(h + V(q * .0095, -.006, .0245 - .003 * abs(q)), (.0062, .0072, .0090), .003, 'handL', C, mat='fur')
        s, e, w, h = J['legL1'], J['legL2'], J['legL3'], J['footL']; b.egg(s + (e - s) * .40 + V(-.002, .002, -.010), (.027, .056, .046), .02, 'legL1', C, turn=(-.5, 0, 0), **o); b.cone(s, e, .032, .020, .014, 'legL1', C, **o); b.cone(e, w, .0190, .0115, .008, 'legL2', C, mat='fur', hair=.012); b.cone(w, h + V(0, .004, 0), .0112, .0120, .006, 'legL3', C, mat='fur', hair=.007); b.egg(h + V(0, -.004, .012), (.0165, .0120, .0260), .006, 'footL', C, mat='fur', hair=.006)
        for q in (-1, 0, 1): b.egg(h + V(q * .0095, -.007, .0330 - .003 * abs(q)), (.0062, .0068, .0088), .003, 'footL', C, mat='fur')
    b.both(f); T = [J['root'] + V(0, .008, -.04)] + [J[f'tail{i}'] for i in range(1, 7)] + [V(0, .474, -.306)]; R = [.021, .0205, .0205, .0215, .0225, .0225, .0190, .0090]
    for i in range(7): b.cone(T[i], T[i + 1], R[i], R[i + 1], .010, f'tail{max(1, i)}', C, mat='fur', hair=.026 + .005 * i)
    # the head: wide cheeks, a short muzzle, large ears
    H = J['head']; k = 1.24; P = lambda x, y, z: H + V(x, y, z) * k; b.clay(step=.0040, tris=3200, tuft=dict(n=620, wide=.24, lift=.30)); h = dict(mat='fur', hair=.009); b.egg(P(0, .014, .008), V(.0445, .0395, .0430) * k, .012, 'head', C, **h); b.egg(P(0, .000, .026), V(.0385, .0290, .0300) * k, .012, 'head', C, **h); b.egg(P(0, -.014, .046), V(.0195, .0135, .0175) * k, .008, 'head', C, **h); b.egg(P(0, -.0225, .043), V(.0115, .0075, .0135) * k, .006, 'head', C, **h); b.cone(P(0, .010, .046), P(0, -.006, .0605), .0085 * k, .0062 * k, .008, 'head', C, **h); b.egg(P(0, -.0060, .0645), V(.0052, .0036, .0034) * k, .002, 'head', D); b.cone(P(0, -.02, -.02), P(0, .004, .0), .034 * k, .036 * k, .014, 'head', C, mat='fur', hair=.018)
    def g():
        b.egg(P(.027, -.010, .022), V(.0175, .0150, .0190) * k, .010, 'head', C, mat='fur', hair=.022); b.egg(P(.0092, -.0145, .0585), V(.0092, .0078, .0070) * k, .004, 'head', C, **h); b.cut(P(.0190, .0100, .0525), V(.0118, .0100, .0100) * k, .004)
        b.cone(P(.0245, .034, -.008), P(.0400, .079, -.016), .0185 * k, .0030 * k, .006, 'earL', C, mat='fur', hair=.006); b.cone(P(.0150, .036, -.010), P(.0385, .078, -.016), .0110 * k, .0030 * k, .008, 'earL', C, mat='fur', hair=.006); b.cut(P(.0320, .050, .0045), V(.0115, .0250, .0110) * k, .004, turn=(-.05, 0, -.30))
    b.both(g); e = .0126 * k
    for s in (-1, 1):
        c = P(.0188 * s, .0095, .0430); v, f_ = ico(3); d = v * V(1, .92, .72); b.part(c + d * e, f_, 'head', (255, 214, 120), n=v, uv=np.stack([v[:, 0] * .5 + .5, v[:, 1] * .5 + .5], 1), glow=1.)
        for i in range(4): a = P(.012 * s, -.0135 - .0025 * i, .0605); b.tube([a, a + V(.030 * s, .004 - .006 * i, -.002) * k, a + V(.070 * s, -.002 - .011 * i, -.014) * k], [.00055, .0004, .0001], 'head', (240, 244, 250), sides=3, cap=False, glow=.35)
    b.meta = dict(nose=[float(q) for q in P(0, -.006, .066)], H=.30); return b

@ghost
def tapper():
    """the man in the wall: flat cap, round nose, a walrus moustache"""
    C = (176, 172, 164); D = (128, 122, 116); b = biped('tapper', 1.74, hip=.53, chest=.70, neck=.822, head=.858, sh=.122, shy=.800, arm=(.162, .148), spread=30, step=.0115, tris=3400, wide=.056); J = b.J; torso(b, .150, .150, .158, .128, C, melt=.07, neck=(.060, .054), belly=.05, sho=1.0, mat='cloth'); arms(b, (.058, .054, .046, .046, .034), C, melt=.045, mat='cloth'); hand(b, .200, C, n=4, thick=1.10, long=.96, step=.0062, tris=1500); legs(b, (.092, .080, .060, .058, .046), C, mat='cloth')
    P = face(b, 1.10, skin=C, lip=D, brow=None, eyes=(120, 130, 140), male=1.0, step=.0040, tris=4200); k = 1.10; H = J['head']
    b.clay(step=.0040, tris=2600, tuft=dict(n=520, wide=.24, lift=.30)); h = dict(mat='fur', hair=.022, gloss=.1)      # moustache, brows, side hair
    b.egg(P(0, .0740, .1010), V(.0165, .0135, .0135) * k, .004, 'head', C)                 # the round nose
    def f(): b.cone(P(.006, .0640, .0940), P(.034, .0560, .0830), .0125 * k, .0115 * k, .006, 'head', C, **h); b.cone(P(.034, .0560, .0830), P(.058, .0400, .0610), .0115 * k, .0040 * k, .006, 'head', C, **h); b.cone(P(.0120, .1300, .0850), P(.0480, .1330, .0660), .0085 * k, .0055 * k, .004, 'head', C, **h); b.egg(P(.068, .092, .012), V(.010, .036, .018) * k, .006, 'head', C, **h)
    b.both(f); b.clay(step=.0052, tris=1900); b.egg(P(0, .176, -.004), V(.100, .040, .118) * k, .012, 'head', D, mat='cloth'); b.egg(P(0, .160, .010), V(.086, .030, .100) * k, .012, 'head', D, mat='cloth'); b.egg(P(0, .1540, .102), V(.060, .0075, .038) * k, .006, 'head', D, mat='cloth', turn=(.22, 0, 0)); b.egg(P(0, .216, -.004), V(.013, .008, .013) * k, .006, 'head', D, mat='cloth')
    b.clay(step=.0085, tris=1500, over=True); c = J['chest']; b.egg(c + V(0, .02, .010), (.186, .165, .148), .04, 'chest', D, mat='cloth'); b.egg(J['spine'] + V(0, -.02, .046), (.180, .165, .172), .05, 'spine', D, mat='cloth'); b.egg(J['root'] + V(0, .02, .010), (.176, .130, .150), .05, 'root', D, mat='cloth'); b.cutc(c + V(0, .20, .15), c + V(0, .0, .22), .060, .010, .012)
    for i in range(4): b.ball(c + V(0, -.03 - i * .070, .168 + .022 * min(i, 2)), (.012, .012, .007), 'spine' if i else 'chest', D)
    b.tube([P(-.075, .02, .045), P(-.045, -.012, .072), P(0, -.026, .082), P(.045, -.012, .072), P(.075, .02, .045)], [.017] * 5, 'neck', D, sides=8, flat=.7); return b

@ghost
def rattle():
    """a gentleman made of crockery: every piece floats by itself"""
    W = (232, 236, 242); B = (70, 104, 170); X = [('root', None, (0, 0, 0))] + [(f'plate{i}', 'root', (0, .06 + i * .085, 0)) for i in range(5)] + [('torso', 'root', (0, .66, 0)), ('collar', 'torso', (0, .865, 0)), ('head', 'torso', (0, 1.02, 0)), ('lid', 'head', (0, 1.135, 0))]; b = Beast('rattle', X, tris=100); b.S = []
    b.lumps.clear(); [b.pair(n, p, j) for n, p, j in (('armL1', 'torso', (.235, .800, .02)), ('armL2', 'armL1', (.335, .640, .06)), ('handL', 'armL2', (.385, .480, .13)))]; pl = lambda r: [(0, 0), (r * .52, 0), (r * .56, -.006), (r * .60, .002), (r * .72, .014), (r, .030), (r * 1.005, .034), (r * .985, .036), (r * .70, .022), (r * .55, .009), (0, .008)]
    for i, r in enumerate((.135, .185, .225, .235, .200)): lathe(b, pl(r), f'plate{i}', W, at=b.J[f'plate{i}'], seg=34)
    t = b.J['torso']; lathe(b, [(0, -.115), (.070, -.115), (.074, -.100), (.060, -.088), (.100, -.070), (.155, -.020), (.172, .040), (.160, .100), (.128, .138), (.122, .150), (.130, .156), (.118, .160), (.108, .140), (0, .128)], 'torso', W, at=t, seg=36)
    for s in (-1, 1): b.tube([t + V(s * .150, .085, 0), t + V(s * .205, .105, 0), t + V(s * .225, .050, 0), t + V(s * .200, -.005, 0), t + V(s * .160, -.005, 0)], [.011, .012, .012, .012, .010], 'torso', W, sides=8)
    [b.ball(t + V(0, .075 - i * .055, .163 + .010 * (i == 1) - .008 * (i == 2)), (.010, .010, .006), 'torso', B, fine=2) for i in range(3)]; lathe(b, pl(.150), 'collar', W, at=b.J['collar'], seg=34)
    h = b.J['head']; lathe(b, [(0, -.105), (.058, -.105), (.064, -.096), (.060, -.086), (.096, -.062), (.126, -.018), (.132, .022), (.118, .066), (.086, .094), (.068, .100), (.066, .108), (.054, .108), (.050, .096), (0, .090)], 'head', W, at=h, seg=40); b.tube([h + V(0, -.040, .105), h + V(0, -.030, .165), h + V(0, .010, .205), h + V(0, .058, .222), h + V(0, .076, .240)], [.040, .031, .022, .017, .016], 'head', W, sides=14, cap=False); b.tube([h + V(0, .060, -.108), h + V(0, .085, -.165), h + V(0, .050, -.205), h + V(0, -.010, -.195), h + V(0, -.050, -.118)], [.012, .013, .013, .013, .011], 'head', W, sides=10)
    lathe(b, [(0, -.004), (.064, -.004), (.068, .004), (.062, .014), (.040, .030), (.014, .038), (.009, .046), (.018, .058), (.017, .070), (.008, .078), (0, .079)], 'lid', W, at=b.J['lid'] + V(0, -.004, 0), seg=30)
    for s in (-1, 1):
        a = h + V(s * .050, .030, .112); v, f = ico(3); d = nor(V(s * .36, .16, 1)); b.part(a + v * V(.0225, .0290, .010), f, 'head', (150, 240, 255), n=v, uv=np.stack([v[:, 0] * .5 + .5, v[:, 1] * .5 + .5], 1), glow=1.)
    cup = lambda r, H: [(0, 0), (r * .50, 0), (r * .52, H * .06), (r * .60, H * .14), (r * .86, H * .48), (r, H), (r * 1.01, H * 1.01), (r * .955, H), (r * .80, H * .48), (r * .52, H * .16), (0, H * .12)]
    for s, q in ((1, 'L'), (-1, 'R')):
        a, e, w = b.J['arm' + q + '1'], b.J['arm' + q + '2'], b.J['hand' + q]; u = nor(e - a); z = nor(w - e); lathe(b, cup(.056, .080), 'arm' + q + '1', W, at=a + u * .000, axis=u, seg=26); lathe(b, cup(.050, .076), 'arm' + q + '1', W, at=a + u * .088, axis=u, seg=26); lathe(b, [(0, 0), (.034, 0), (.036, .010), (.050, .034), (.054, .060), (.042, .098), (.034, .112), (.040, .134), (.036, .134), (.030, .112), (0, .10)], 'arm' + q + '2', W, at=e, axis=z, seg=26); lathe(b, cup(.052, .072), 'hand' + q, W, at=w, axis=z, seg=26); x = nor(np.cross(z, (0, 1, 0))) * s; b.tube([w + z * .060 + x * .050, w + z * .064 + x * .082, w + z * .036 + x * .088, w + z * .016 + x * .044], [.007, .007, .007, .006], 'hand' + q, W, sides=8)
        for i in range(4): o = V(0, 1, 0) * (.030 * (1.5 - i) / 1.5) + x * -.016 * (i in (1, 2)); p = w + z * .066 + o; g = nor(z + o * 5); b.tube([p, p + g * .050, p + g * .074], [.0036, .0032, .0040], 'hand' + q, (200, 206, 214), sides=6, gloss=1.); b.ball(p + g * .092, (.0125, .0125, .0190), 'hand' + q, (200, 206, 214), fine=2, gloss=1.)
    b.meta = dict(H=1.2); return b

@ghost
def adelaide():
    """Miss Adelaide: a walking dress of 1900, a wide hat, a veil"""
    b = lady('adelaide', 1.70, spread=30, step=.0092, tris=3400, extra=[('veil1', 'head', (0, 1.42, .10)), ('veil2', 'veil1', (0, 1.27, .15)), ('hem', 'root', (0, .42, 0))]); J = b.J; S = (190, 184, 204); C = (150, 140, 178); Z = 1.70; torso(b, .108, .072, .100, .078, S, melt=.045, neck=(.036, .031), sho=.62, mat='cloth'); arms(b, (.040, .034, .026, .027, .020), S, melt=.028, muscle=.8, mat='cloth'); hand(b, .172, S, n=4, thick=.72, long=1.08, step=.0050, tris=1500)
    b.clay(step=.0088, tris=3600, over=True); h = dict(mat='cloth', gloss=.1); b.egg((0, 1.04, .004), (.092, .130, .086), .04, 'spine', C, **h); b.egg((0, 1.195, .016), (.118, .092, .104), .04, 'chest', C, **h); b.egg((0, 1.215, .050), (.092, .060, .072), .04, 'chest', C, **h); b.egg((0, 1.335, .0), (.070, .052, .058), .03, 'chest', C, **h); b.cone((0, 1.35, .0), (0, 1.440, .010), .046, .040, .02, 'neck', C, **h)
    def f(): s, e, w = J['armL1'], J['armL2'], J['handL']; u = nor(e - s); b.cone((.05, 1.31, .0), s, .050, .060, .03, 'chest', C, **h); b.egg(s + u * .050 + V(.004, .012, 0), (.070, .098, .074), .03, 'armL1', C, turn=(0, 0, np.arctan2(u[0], -u[1])), **h); b.cone(s + u * .10, e, .052, .036, .03, 'armL1', C, **h); b.cone(e, e + (w - e) * .82, .036, .030, .015, 'armL2', C, **h); b.cone(e + (w - e) * .80, e + (w - e) * .96, .034, .040, .008, 'armL2', C, **h)
    b.both(f); robe(b, 1.01, .012, (.100, .090), (.340, .330), C, folds=21, deep=.045, rows=19, cols=108, trail=.30, flare=1.35, bones=('root', 'hem', 'hem', 'hem', 'hem'), sway=1.)
    b.tube([V(np.sin(t) * .100, 1.010 - .014 * np.cos(t), np.cos(t) * .092) for t in np.linspace(0, 6.28, 33)], .014, 'root', S, sides=7, cap=False, flat=.6); [b.ball((0, 1.05 + i * .048, .098 + .030 * np.sin(min(1, i / 5) * 2.4)), (.0065, .0065, .005), 'spine' if i < 3 else 'chest', S, fine=1) for i in range(6)]
    P = face(b, .94, skin=S, lip=(170, 150, 176), brow=(120, 112, 140), eyes=(120, 120, 150), step=.0036, tris=3600, stern=0.); o = J['head']; locks(b, .94, C, n=10, long=.20, r=.017, bones=('head', 'neck', 'chest'), curl=.02, sway=.2, seed=4); b.clay(step=.006, tris=1300); b.egg(P(0, .150, -.040), V(.090, .076, .098), .02, 'head', C, mat='fur'); b.egg(P(0, .118, -.092), V(.052, .050, .046), .02, 'head', C, mat='fur')
    # the hat: a brim like a wave, a crown, ribbons and roses
    c = P(0, .200, -.014); T = np.linspace(0, 2 * np.pi, 41); brim = lambda r, lift: [c + V(np.sin(t) * r * 1.06, lift * (.55 + .45 * np.cos(2 * t + .5)) - .012 * np.cos(t), np.cos(t) * r) for t in T]; G = [brim(.070, .004), brim(.120, .004), brim(.170, .014), brim(.205, .034), brim(.214, .044), brim(.206, .030), brim(.165, .006), brim(.090, -.006)]; b.sheet(G, np.tile([b.I['head'], 0, 0, 0], (len(G) * 41, 1)), np.tile([1., 0, 0, 0], (len(G) * 41, 1)), C, mat='cloth'); b.clay(step=.0068, tris=1000); b.egg(c + V(0, .040, 0), (.088, .062, .090), .015, 'head', C, mat='cloth'); b.egg(c + V(0, .020, 0), (.093, .024, .095), .008, 'head', S, mat='cloth')
    for i, (a, r) in enumerate(((.5, .030), (.95, .036), (1.45, .030), (1.9, .024))):
        q = c + V(np.sin(a) * .092, .034, np.cos(a) * .092); [b.ball(q + V(np.sin(j * 2.4) * r * .34 * (j > 0), .010 + .3 * r * np.cos(j * 1.9) * (j > 0), np.cos(j * 2.4) * r * .34 * (j > 0)), (r * .55, r * .42, r * .55), 'head', S, fine=1) for j in range(6)]
    # the veil, from the brim down over the face
    R = []; Bn = []; Wt = []; U_ = []; Sw = []
    for i in range(15):
        u = i / 14; row = []
        for j in range(33):
            t = (j / 32 - .5) * 2 * 2.05; r = .128 - .010 * np.sin(u * 3) + .030 * u * u; fold = np.sin(j * 1.35 + u * .6) * .008 * u; row.append(V(np.sin(t) * (r + fold), c[1] + .012 - o[1] - u * (.255 + .075 * np.cos(t * .75)), np.cos(t) * (r * 1.06 + fold) - .006) + V(o[0], o[1], o[2])); k = np.clip(u * 2 - .1, 0, 2); w = [max(0, 1 - k), 1 - abs(k - 1) if k < 1.98 else .02, max(0, k - 1), 0]; Wt.append(w); Bn.append([b.I['head'], b.I['veil1'], b.I['veil2'], 0]); U_.append((j / 32, u)); Sw.append(u * .30)
        R.append(row)
    q = b.sheet(R, Bn, Wt, S, mat='cloth', sway=np.reshape(Sw, (15, 33))); q['uv'] = np.array(U_); q['g'][:] = 1.; b.meta['H'] = 1.7; return b

@ghost
def hollow():
    """the tall one"""
    C = (52, 50, 60); b = biped('hollow', 2.25, hip=.50, chest=.70, neck=.835, head=.875, sh=.082, shy=.805, arm=(.215, .225), spread=16, hunch=.16, step=.013, tris=3000, wide=.036); torso(b, .085, .060, .096, .070, C, melt=.07, neck=(.036, .030), sho=.7); arms(b, (.040, .032, .026, .026, .018), C, melt=.04, muscle=.7); hand(b, .34, C, n=4, thick=.55, long=1.25, claw=.03, spread=.42, step=.0085, tris=1500); legs(b, (.058, .046, .034, .032, .022), C); o = b.J['head']; b.clay(step=.0075, tris=1300); b.egg(o + V(0, .105, .010), (.070, .118, .082), .03, 'head', C); b.egg(o + V(0, .035, .030), (.046, .060, .052), .03, 'jaw', C); b.cone(b.J['neck'], o + V(0, .05, -.02), .034, .036, .03, 'neck', C)
    for s in (-1, 1): v, f = ico(2); b.part(o + V(s * .030, .100, .083) + v * V(.0085, .0060, .005), f, 'head', (255, 240, 210), n=v, uv=np.stack([v[:, 0] * .5 + .5, v[:, 1] * .5 + .5], 1), glow=1.)
    robe(b, 1.18, .02, (.075, .066), (.230, .220), C, folds=9, deep=.035, rows=12, cols=56, trail=.12, bones=('root', 'legL1', 'legR1', 'legL2', 'legR2'), sway=1.); return b

@ghost
def lamplighter():
    """Wick as he was: only used as a cloud of sparks"""
    C = (200, 170, 110); b = biped('lamplighter', 1.76, hip=.53, chest=.705, neck=.822, head=.860, sh=.112, shy=.800, arm=(.160, .146), spread=28, step=.011, tris=3000, wide=.055); J = b.J; torso(b, .130, .118, .140, .108, C, melt=.06, neck=(.048, .042)); arms(b, (.050, .046, .038, .038, .028), C, melt=.04); hand(b, .19, C, n=4, thick=1., step=.0075, tris=1000); legs(b, (.080, .068, .050, .048, .038), C); face(b, 1.02, skin=C, brow=None, male=.8, tris=2200); [b.egg(J['foot' + s] + V(0, -.035, .055), (.045, .036, .115), .02, 'foot' + s, C) for s in 'LR']
    robe(b, 1.06, .50, (.140, .125), (.235, .220), C, folds=9, deep=.025, rows=9, cols=56, flare=1.1); o = J['head']; b.clay(step=.006, tris=1300); b.egg(o + V(0, .205, 0), (.092, .040, .100), .01, 'head', C); b.egg(o + V(0, .182, .096), (.062, .009, .042), .006, 'head', C); b.tube([J['handR'] + b.arm * V(-1, 1, 1) * .08 + V(0, y, .05) for y in np.linspace(-.80, 1.75, 14)], .011, 'handR', C, sides=6); b.ball(J['handR'] + b.arm * V(-1, 1, 1) * .08 + V(0, 1.80, .05), (.035, .055, .035), 'handR', C, fine=2); return b

# ---------- the sheet: cloth that falls over a child and is moved from one pose to the next ----------
def pip():
    from numba import njit
    n = 77; size = 1.98; g = np.linspace(-size / 2, size / 2, n); X, Z = np.meshgrid(g, g); r = np.hypot(X, Z); keep = r <= size / 2 * 1.005; ix = -np.ones((n, n), int); ix[keep] = np.arange(keep.sum()); P = np.stack([X[keep], np.full(keep.sum(), 1.16), Z[keep]], 1); rest = P[:, [0, 2]].copy(); h = g[1] - g[0]; C = []
    for a, b, l in ((0, 1, 1), (1, 0, 1), (1, 1, 2 ** .5), (1, -1, 2 ** .5), (0, 2, 2), (2, 0, 2)):
        for i in range(n):
            for j in range(n):
                k, m = i + a, j + b
                if 0 <= k < n and 0 <= m < n and keep[i, j] and keep[k, m]: C.append((ix[i, j], ix[k, m], l * h, 1. if l < 1.9 else .10))
    C = np.array(C); CI = C[:, :2].astype(np.int64); CL = C[:, 2]; CK = C[:, 3]; R = np.random.default_rng(3); o = R.permutation(len(C)); CI, CL, CK = CI[o], CL[o], CK[o]
    @njit(fastmath=True)
    def run(P, Q, CI, CL, CK, body, pin, steps, drag):
        for s in range(steps):
            for i in range(len(P)):
                for k in range(3): v = (P[i, k] - Q[i, k]) * drag; Q[i, k] = P[i, k]; P[i, k] += v - (.00042 if k == 1 else 0.)
            for it in range(14):
                for c in range(len(CI)):
                    a = CI[c, 0]; b = CI[c, 1]; x = P[b, 0] - P[a, 0]; y = P[b, 1] - P[a, 1]; z = P[b, 2] - P[a, 2]; l = np.sqrt(x * x + y * y + z * z) + 1e-9
                    if CK[c] < .5 and l > CL[c]: continue
                    q = (l - CL[c]) / l * .5 * CK[c]; x *= q; y *= q; z *= q; P[a, 0] += x; P[a, 1] += y; P[a, 2] += z; P[b, 0] -= x; P[b, 1] -= y; P[b, 2] -= z
                for i in range(len(P)):
                    for b in range(len(body)):
                        B = body[b]; ux = B[3] - B[0]; uy = B[4] - B[1]; uz = B[5] - B[2]; px = P[i, 0] - B[0]; py = P[i, 1] - B[1]; pz = P[i, 2] - B[2]; t = min(max((px * ux + py * uy + pz * uz) / (ux * ux + uy * uy + uz * uz + 1e-9), 0.), 1.); px -= ux * t; py -= uy * t; pz -= uz * t; l = np.sqrt(px * px + py * py + pz * pz) + 1e-9
                        if l < B[6]:
                            w = (B[6] - l) / l; P[i, 0] += px * w; P[i, 1] += py * w; P[i, 2] += pz * w
                            for k in range(3): Q[i, k] += (P[i, k] - Q[i, k]) * .5
                    if P[i, 1] < .012: P[i, 1] = .012; Q[i, 0] += (P[i, 0] - Q[i, 0]) * .7; Q[i, 2] += (P[i, 2] - Q[i, 2]) * .7
                    if pin[i] >= 0: P[i, 0] = body[0, 0] + pin[i] * np.cos(ang[i]); P[i, 2] = body[0, 2] + pin[i] * np.sin(ang[i]); P[i, 1] = body[0, 1] + np.sqrt(max(body[0, 6] ** 2 - pin[i] ** 2, 0.)) + .002
        return P, Q
    q = np.hypot(rest[:, 0], rest[:, 1]); pin = np.where(q < .055, q, -1.); ang = np.arctan2(rest[:, 1], rest[:, 0])
    def body(head, tilt, hands, sh=.66, wide=.105): H = V(0, head, tilt); B = [[*H, *(H + V(0, -.02, .006)), .118]]; B.append([-wide, sh, tilt * .4, wide, sh, tilt * .4, .062]); B.append([0, sh - .06, tilt * .2, 0, .30, 0, .105]); [B.append([s * (wide + .01), sh - .01, tilt * .4, s * p[0], p[1], p[2], .040]) for s, p in ((-1, hands[0]), (1, hands[1]))]; [B.append([s * p[0], p[1], p[2], s * p[0], p[1] + .001, p[2], .050]) for s, p in ((-1, hands[0]), (1, hands[1]))]; return np.array(B)
    down = (.19, .42, .05); poses = dict(stand=body(.905, .0, (down, down)), boo=body(.915, .02, ((.30, .80, .26), (.30, .80, .26)), .68), duck=body(.60, .10, ((.16, .30, .16), (.16, .30, .16)), .37, .10), reach=body(.86, .10, ((.10, .34, .40), (.10, .34, .40)), .60)); Q = P.copy(); P, Q = run(P, Q, CI, CL, CK, poses['stand'], pin, 700, .985); S = {}; now = poses['stand'].copy()
    for name in ('stand', 'boo', 'reach', 'duck'):
        a = now.copy(); b = poses[name]
        for i in range(60): u = (i + 1) / 60; u = u * u * (3 - 2 * u); now = a + (b - a) * u; P, Q = run(P, Q, CI, CL, CK, now, pin, 6, .985)
        P, Q = run(P, Q, CI, CL, CK, now, pin, 500, .955); S[name] = P.copy()
    F = [t for i in range(n - 1) for j in range(n - 1) for t in ([ix[i, j], ix[i + 1, j], ix[i + 1, j + 1]], [ix[i, j], ix[i + 1, j + 1], ix[i, j + 1]]) if min(t) >= 0]; F = np.array(F); N = {}
    for k, p in S.items(): c = np.cross(p[F[:, 1]] - p[F[:, 0]], p[F[:, 2]] - p[F[:, 0]]); m = np.zeros_like(p); [np.add.at(m, F[:, i], c) for i in range(3)]; m /= np.linalg.norm(m, axis=1, keepdims=True) + 1e-12; N[k] = m if m[pin >= 0].mean(0)[1] > 0 else -m
    if N['stand'][0] @ np.cross(S['stand'][F[0, 1]] - S['stand'][F[0, 0]], S['stand'][F[0, 2]] - S['stand'][F[0, 0]]) < 0: F = F[:, ::-1]
    # where the eyes were cut: two places on the cloth, found on the standing child
    s = S['stand']; eyes = []
    for sx in (-1, 1): d = np.linalg.norm(s - V(sx * .043, .905, .125), axis=1); i = np.argsort(d)[:6]; w = 1 / (d[i] + 1e-3); eyes.append((rest[i] * w[:, None]).sum(0) / w.sum())
    return S, N, F, rest / size + .5, [[float(x) for x in e / size + .5] for e in eyes]

if __name__ == '__main__':
    WORK = pathlib.Path(sys.argv[1]); mode = sys.argv[2]; import cv2
    if mode == 'look':
        for n in sys.argv[3:] or [*MAKE, 'pip']:
            if n == 'pip':
                S, N, F, uv, eyes = pip(); pics = []
                for k in S: d = np.min([np.hypot(*((uv - e) * V(1.98, 1.98) / V(.022, .036)).T) for e in np.array(eyes)], 0); m = dict(v=S[k], f=F, n=N[k], c=np.where(d[:, None] < 1, .02, .62) * np.ones((len(uv), 3)), a=np.ones(len(uv)), l=np.zeros(len(uv)), m=np.zeros(len(uv), int)); pics.append(picture(m, 360, 420, (0, 40), box=(V(-.5, 0, -.5), V(.5, 1.05, .5))))
                cv2.imwrite(str(WORK / 'pip.png'), np.vstack([np.hstack(pics[:2]), np.hstack(pics[2:])])[:, :, ::-1]); print('pip', len(uv), len(F), eyes); continue
            b = MAKE[n](); M = b.build(); print(n, len(M['v']), 'points', len(M['f']), 'triangles', len(b.B), 'bones'); cv2.imwrite(str(WORK / f'{n}.png'), picture(M, 420, 520)[:, :, ::-1])
    else:
        K = Pack(); B = {}; one = lambda a: np.round(np.clip(a, 0, 1) * 255).astype(np.uint8)
        for n in MAKE:
            b = MAKE[n](); M = b.build()
            if n == 'lamplighter':      # sparks: points spread evenly over him, those of the lamp on his pole last
                f = M['f']; v = M['v']; ar = np.linalg.norm(np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]), axis=1); R = np.random.default_rng(5); t = R.choice(len(f), 3000, p=ar / ar.sum()); q = np.sqrt(R.random(3000)); r = R.random(3000); p = v[f[t, 0]] * (1 - q)[:, None] + v[f[t, 1]] * (q * (1 - r))[:, None] + v[f[t, 2]] * (q * r)[:, None]; B[n] = dict(points=K.put(p.astype(np.float32)), n=3000); K.mesh(n, M['v'], M['n'], None, M['f']); print(n, 'as 3000 sparks and a shell'); continue
            K.mesh(n, M['v'], M['n'], np.clip(M['uv'], 0, 1), M['f'], skin=M['b'].astype(np.uint8), share=one(M['w'] / M['w'].sum(1, keepdims=True)), more=np.stack([one(M['a']), one(M['l']), one(M['s']), one(np.where(M['g'] > .99, 1., 0.))], 1)); meta = {k: v for k, v in b.meta.items() if k in ('H', 'nose', 'dir', 'back')}; B[n] = dict(bones=b.B, par=b.P, at=[[round(float(x), 5) for x in b.J[q]] for q in b.B], **meta)
        S, N, F, uv, eyes = pip(); lo = np.min([s.min(0) for s in S.values()], 0); size = np.max([s.max(0) for s in S.values()], 0) - lo; q = lambda p: np.concatenate([np.round((p - lo) / size * 65535), np.zeros((len(p), 1))], 1).astype(np.uint16); nn = lambda m: np.concatenate([np.round(m * 127), np.zeros((len(m), 1))], 1).astype(np.int8)
        B['pip'] = dict(n=len(uv), lo=lo.round(5).tolist(), size=size.round(5).tolist(), idx=K.put(F.astype(np.uint16).ravel()), uv=K.put(np.round(uv * 65535).astype(np.uint16)), eyes=eyes, shapes={k: [K.put(q(S[k])), K.put(nn(N[k]))] for k in S}); K.save(OUT / 'ghosts', people=B)
