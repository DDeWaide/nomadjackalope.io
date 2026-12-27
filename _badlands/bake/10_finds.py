"""What lies about: skulls, bones, fossils, things people left.   python3 _badlands/bake/10_finds.py [name,name] [PREVIEW.jpg]
Writes badlands/data/finds.bin and finds.json. Same clay as the animals, without bones to bend them. Metres; y up; each lies as it would on the ground."""
import json, pathlib, sys, time
import numpy as np
from PIL import Image
sys.path.insert(0, str(pathlib.Path(__file__).parent)); from sculpt import Clay, pack, picture
OUT = pathlib.Path(__file__).resolve().parents[2] / 'badlands' / 'data'; BONE, OLD, DARK, CORE = (222, 210, 186), (198, 182, 154), (120, 104, 84), (168, 150, 124)
def tube(c, p, r, melt, col, **k):
    for a, b, q, s in zip(p[:-1], p[1:], r[:-1], r[1:]): c.cone(a, b, q, s, melt, 0, col, **k)
def bskull():                                   # lies on its jaw, nose to -z
    c = Clay(); c.egg((0, .125, .10), (.105, .095, .135), .04, 0, BONE); c.egg((0, .165, .02), (.135, .060, .110), .035, 0, BONE); c.cone((0, .145, -.05), (0, .085, -.30), .085, .045, .035, 0, BONE); c.egg((0, .150, -.12), (.050, .040, .15), .025, 0, BONE); c.both(lambda: c.cone((.042, .060, -.18), (.030, .042, -.375), .026, .016, .016, 0, BONE)); c.both(lambda: c.egg((.026, .046, -.385), (.022, .012, .022), .008, 0, BONE))
    c.both(lambda: (c.cone((.088, .100, .00), (.060, .062, -.17), .030, .022, .02, 0, BONE), c.egg((.120, .130, -.045), (.030, .034, .040), .012, 0, BONE), c.cone((.120, .092, -.03), (.098, .078, .12), .014, .012, .012, 0, BONE)))
    c.both(lambda: c.cut((.112, .128, -.052), (.034, .030, .030), .008)); c.cut((0, .075, -.315), (.024, .030, .085), .010); c.both(lambda: c.cut((.085, .110, .115), (.026, .030, .045), .012)); c.cut((0, .040, .02), (.050, .040, .14), .02); c.cut((0, .085, .245), (.020, .022, .03), .006)
    for i in range(6): c.both(lambda i=i: c.egg((.050, .046, -.165 + i * .030), (.0115, .019, .0135), .003, 0, (206, 196, 170), gloss=.18))
    def horn(): p = [(.105, .172, .060), (.170, .190, .070), (.232, .212, .066), (.282, .258, .056), (.302, .318, .048)]; tube(c, p, [.046, .043, .037, .026, .008], .010, CORE, gloss=0); c.egg((.112, .172, .060), (.030, .050, .050), .012, 0, OLD)
    c.both(horn); c.both(lambda: [c.egg((.13 + .035 * k, .178 + .008 * k * k * .4, .066), (.006, .047 - .002 * k, .047 - .002 * k), .004, 0, (150, 132, 108), turn=(0, 0, .25)) for k in range(3)]); return c, .0052, (16000, 5200, 900)
def rskull():
    c = Clay(); c.egg((0, .110, .06), (.062, .060, .085), .03, 0, BONE); c.cone((0, .118, .00), (0, .058, -.165), .050, .022, .022, 0, BONE); c.both(lambda: c.cone((.018, .040, -.12), (.014, .030, -.205), .013, .008, .010, 0, BONE)); c.both(lambda: (c.egg((.062, .108, .002), (.020, .024, .026), .008, 0, BONE), c.cut((.063, .106, -.004), (.022, .020, .020), .005), c.cone((.050, .070, -.01), (.034, .046, -.09), .018, .013, .012, 0, BONE))); c.cut((0, .052, -.165), (.013, .018, .048), .006)
    for i in range(5): c.both(lambda i=i: c.egg((.027, .037, -.085 + i * .018), (.007, .012, .0080), .002, 0, (208, 198, 172)))
    c.both(lambda: c.cone((.024, .135, .050), (.046, .196, .030), .034, .040, .012, 0, CORE))      # the cores the horns grow on
    def curl():                                 # out of the brow, back over the crown, down behind it and forward again: the tip ends beside the cheek
        n = 52; q = []
        for k in range(n + 1): t = k / n; a = .66 + t * 5.40; r = .125 - .030 * t; q.append((.043 + .152 * t ** 1.1, .118 + r * np.sin(a), .110 - r * np.cos(a), .046 * (1 - t) ** .66 * min(1, .80 + 2.2 * t) + .005))
        for k in range(n): c.cone(q[k][:3], q[k + 1][:3], q[k][3] * (1.09 if k % 2 else .90), q[k + 1][3] * (.90 if k % 2 else 1.09), .003, 0, (156, 134, 104) if k % 2 else (104, 84, 64), gloss=.12)
    c.both(curl); return c, .0042, (16000, 5000, 900)
def spine():
    c = Clay(); r = np.random.default_rng(4); x = z = 0; yaw = .15
    for k in range(17):
        s = .85 + .25 * np.sin(k / 16 * 3.1); yaw += r.normal(.035, .05); x += np.sin(yaw) * .088 * s; z += np.cos(yaw) * .088 * s; y = .030 + r.uniform(-.006, .006); L = np.array([np.cos(yaw), 0, -np.sin(yaw)]); F = np.array([np.sin(yaw), 0, np.cos(yaw)]); o = np.array([x, y, z]); tip = r.normal(0, .12)
        c.cone(o - F * .028 * s, o + F * .028 * s, .034 * s, .034 * s, .010, 0, BONE); h = (.09 + .26 * np.exp(-((k - 4) / 3.4) ** 2)) * s; lean = L * (.92 + .1 * tip) * h + np.array([0, .10 * h, 0]) + F * (.35 * h); c.cone(o + L * .02, o + L * .02 + lean * .5, .013 * s, .010 * s, .012, 0, BONE); c.cone(o + L * .02 + lean * .5, o + L * .02 + lean, .010 * s, .014 * s, .006, 0, BONE)
        for q in (1, -1): c.cone(o + np.array([0, q * .012, 0]) + L * .01, o + np.array([0, q * .040 * s, 0]) - L * .055 * s, .012 * s, .009 * s, .010, 0, OLD)
    for k in range(7):                          # ribs, some whole, some sunk in the clay
        a = 1.2 + k * .16 + r.normal(0, .06); b = np.array([.16 + .10 * k + r.normal(0, .02), .012, .20 + .13 * k]); n = 7 if k != 3 else 4; R = .34 + .03 * np.sin(k); p = [b + np.array([np.sin(a) * R * t, .05 * np.sin(t * 3.1) * (k % 3 - .6), np.cos(a) * R * t]) + np.array([np.cos(a), 0, -np.sin(a)]) * (.13 * np.sin(t * 2.9)) for t in np.linspace(0, n / 7, n + 1)]; tube(c, [tuple(q) for q in p], [.0125 - .0006 * i for i in range(n + 1)], .004, BONE if k % 2 else OLD)
    return c, .0066, (20000, 6000, 1000)
def turtle():                                   # a carapace worn out of the clay, a third of it gone
    c = Clay(); C = (176, 160, 140); c.egg((0, -.02, 0), (.175, .118, .215), .02, 0, C); c.cut((0, -.075, 0), (.165, .110, .205), .012); c.cut((.17, .075, .13), (.085, .10, .095), .008, turn=(0, .5, .2)); c.cut((-.10, .02, -.235), (.07, .06, .055), .008); r = np.random.default_rng(9)
    for k in range(16): a = r.uniform(0, 6.28); d = r.uniform(.20, .42); s = r.uniform(.016, .042); c.egg((.10 + np.cos(a) * d, .004, .08 + np.sin(a) * d), (s, .0075, s * r.uniform(.6, 1.)), .004, 0, C if k % 3 else (150, 132, 116), turn=(r.normal(0, .15), r.uniform(0, 3), r.normal(0, .15)))
    return c, .0048, (14000, 4600, 800)
def jaw():
    c = Clay(); C = (166, 142, 114); T = (92, 70, 54); p = [(0, .012, .080), (.004, .014, .040), (.006, .014, -.010), (.002, .013, -.055), (-.006, .011, -.085)]; tube(c, p, [.0135, .0125, .0110, .0085, .0060], .006, C); c.cone((-.002, .014, .070), (-.012, .040, .108), .013, .009, .010, 0, C); c.egg((-.010, .046, .112), (.007, .010, .010), .004, 0, C); c.cone((-.004, .014, .085), (.002, .012, .118), .012, .010, .008, 0, C)
    for k in range(7): z = .046 - k * .0165; s = 1.1 - .085 * k; [c.cone((.004 + q * .0028, .020, z + e * .0042 * s), (.004 + q * .0036, .0325 * (1 - .03 * k), z + e * .0050 * s), .0040 * s, .0022 * s, .0016, 0, T, gloss=.55) for q in (-1, 1) for e in (-1, 1)]
    c.cone((-.006, .014, -.080), (-.007, .027, -.090), .0036, .0014, .002, 0, T, gloss=.55); r = np.random.default_rng(2)
    for k in range(9): a = r.uniform(0, 6.28); d = r.uniform(.05, .16); c.egg((np.cos(a) * d, .003, np.sin(a) * d), (r.uniform(.006, .016), .0035, r.uniform(.004, .010)), .002, 0, C if k % 2 else T, turn=(0, r.uniform(0, 3), 0))
    return c, .0022, (12000, 4000, 700)
def shell():                                    # a round from the gunnery range, nose down in the clay
    c = Clay(); R = (118, 72, 46); D = (92, 58, 42); t = .32; ax = np.array([0, np.sin(t), np.cos(t)]); at = lambda s, r=0: tuple(np.array([0, .020, -.17]) + ax * s); c.cone(at(.12), at(.36), .0525, .0525, .003, 0, R); tube(c, [at(s) for s in (.12, .07, .03, -.01, -.045)], [.0525, .049, .041, .029, .014], .008, R); c.cone(at(.325), at(.340), .0555, .0555, .0015, 0, (88, 116, 92), gloss=.10); c.cone(at(.145), at(.150), .0540, .0540, .0012, 0, D); c.cut(at(.385), (.036, .036, .030), .003); c.egg(at(.20), (.054, .02, .05), .004, 0, R)
    r = np.random.default_rng(3)
    for k in range(5): a = r.uniform(0, 6.28); d = r.uniform(.12, .30); c.egg((np.cos(a) * d, .004, np.sin(a) * d), (r.uniform(.010, .026), .005, r.uniform(.006, .014)), .002, 0, D, turn=(.2, r.uniform(0, 3), .3))
    return c, .0040, (12000, 4000, 700)
def shoe():
    c = Clay(); R = (112, 68, 44); n = 22; p = []
    for k in range(n + 1): a = -2.35 + 4.70 * k / n; p.append((np.sin(a) * .058 * (1 - .10 * abs(a) / 2.35 * (abs(a) > 1.6)), .0065, -np.cos(a) * .066 + (.010 if abs(a) > 1.9 else 0)))
    for a, b in zip(p[:-1], p[1:]): d = np.subtract(b, a); m = np.array([d[2], 0, -d[0]]) / np.linalg.norm(d); [c.cone(tuple(np.array(a) + m * q), tuple(np.array(b) + m * q), .0052, .0052, .002, 0, R) for q in (-.0075, 0, .0075)]
    for k in (4, 6, 8, 14, 16, 18): c.cut((p[k][0], .008, p[k][2]), (.0022, .02, .0032), .0008)
    c.cone((p[6][0], .004, p[6][2]), (p[6][0] + .004, .026, p[6][2] + .006), .0018, .0012, .0008, 0, (86, 52, 38)); return c, .0016, (11000, 3600, 600)
def agate():                                    # a nodule with one side broken open
    c = Clay(); C = (150, 84, 56); c.egg((0, .026, 0), (.046, .034, .038), .010, 0, C, gloss=.5); c.egg((.018, .030, .010), (.030, .028, .028), .010, 0, C, gloss=.5); c.egg((-.022, .022, -.010), (.026, .024, .024), .010, 0, C, gloss=.5); c.cut((.010, .066, -.030), (.060, .030, .050), .003, turn=(.55, .2, .15)); return c, .0016, (9000, 3000, 500)
def nodule(): c = Clay(); C = (150, 84, 56); c.egg((0, .020, 0), (.034, .022, .027), .008, 0, C, gloss=.6); c.egg((.014, .020, .006), (.020, .018, .020), .010, 0, C, gloss=.6); return c, .0014, (5000, 1800, 400)
def antler():                                   # a mule deer's, shed last winter
    c = Clay(); C, T = (168, 140, 108), (214, 196, 166); m = [(0, .02, .0), (.03, .055, -.09), (.08, .085, -.18), (.15, .085, -.26), (.20, .060, -.35)]; tube(c, m, [.0165, .0150, .0135, .0110, .0040], .006, C); c.egg((0, .02, .008), (.024, .018, .014), .006, 0, (140, 112, 84))
    for a, b, r0 in ((m[1], (.105, .030, -.075), .0085), (m[2], (.050, .150, -.265), .0120), ((.063, .122, -.232), (.120, .175, -.300), .0085), (m[3], (.255, .100, -.265), .0095)): h = tuple((np.array(a) + b) / 2 + np.array([.004, .010, 0])); c.cone(a, h, r0, r0 * .75, .005, 0, C); c.cone(h, b, r0 * .75, .0022, .003, 0, T, gloss=.15)
    return c, .0034, (9000, 3000, 600)
def snake():                                    # a prairie rattlesnake, coiled, head low on the top coil, tail up in the middle
    c = Clay(); n = 230; pts = []            # from the tail in the middle outward along the ground, then back in on top of itself
    for k in range(n + 1):
        t = k / n; o = min(1, t / .36); q = max(0, (t - .36) / .64); R = (.022 + .108 * o ** .8) if t < .36 else .130 - .092 * q ** 1.1; a = -5.1 * 6.283 * t + .4; y = .017 + (.058 * min(1, q * 1.5) ** .9 if q > 0 else 0) + .004 * np.sin(a * 1.7); w = .0185 * min(1, .35 + 2.6 * t) * (1 - .45 * max(0, (t - .82) / .18)); pts.append((np.cos(a) * R, y, np.sin(a) * R, w))
    g = lambda k: (92, 72, 52) if (k // 4) % 2 else (172, 154, 120)
    for k in range(n): c.cone(pts[k][:3], pts[k + 1][:3], pts[k][3], pts[k + 1][3], .003, 0, g(k), hair=0)
    h = np.array(pts[-1][:3]); d = np.array([.55, .10, -.80]); d /= np.linalg.norm(d); c.cone(tuple(h), tuple(h + d * .035), .010, .011, .006, 0, (164, 144, 108)); c.egg(tuple(h + d * .058), (.0185, .0105, .024), .008, 0, (150, 130, 96), turn=(0, -.60, 0)); c.cone(tuple(h + d * .062), tuple(h + d * .088), .0120, .0080, .005, 0, (168, 148, 112)); s_ = np.array([d[2], 0, -d[0]]); [c.egg(tuple(h + d * .070 + s_ * q * .0125 + np.array([0, .0055, 0])), (.0030, .0030, .0030), .001, 0, (18, 14, 10), gloss=.95) for q in (-1, 1)]
    tail = np.array([.006, .058, .004]); up = np.array([.10, 1, .06]); tube(c, [tuple(tail + up * q) for q in (-.030, 0, .024)], [.0085, .0072, .0058], .004, (70, 58, 46)); [c.egg(tuple(tail + up * (.030 + .0075 * i)), (.0068 - .0003 * i, .0050, .0052), .0012, 0, (196, 176, 134), hair=.16) for i in range(8)]
    return c, .0030, (16000, 5200, 800)
# ---- what is older. No dinosaur has ever come out of the Badlands: when they lived this was the floor of a sea. So the big one is a mosasaur, in the black shale at the bottom of everything, and higher up in the
# walls lie the beasts that came after. gloss tells the page what a point is made of: 0 the bed it lies in, above that bone
SHALE, SHALE2 = (74, 72, 70), (96, 92, 86)
def flakes(c, r, n, X, Z, y, s0, s1, cols):
    for k in range(n): a = r.uniform(0, 6.28); d = np.sqrt(r.uniform(0, 1)); s = r.uniform(s0, s1); x, z = np.cos(a) * d * X, np.sin(a) * d * Z; c.egg((x, y(x, z), z), (s, s * r.uniform(.10, .22), s * r.uniform(.6, 1.1)), .010, 0, cols[k % len(cols)], turn=(r.normal(0, .16), r.uniform(0, 3), r.normal(0, .16)))
def mosa():                                     # seven metres of a sea lizard on the face of a low bank of shale, the way it settled on the bottom: skull to -z, one paddle spread. It lies on the bank's face and not on flat
    # ground, or one whose eyes are a foot above it would see only its edge. The face looks to -x
    c = Clay(); r = np.random.default_rng(12); B, B2, T = (198, 176, 144), (172, 148, 118), (74, 54, 42); g = dict(gloss=.30); BANK = (1.05, -.12, .1, 2.35, 3.1, 5.6, 1.22)
    from sculpt import hill
    land = np.array([4, *BANK[:3], *BANK[3:6], BANK[6], 0, 0], float); top = lambda x, z: hill(land, x, z)
    def tilt(x, z): e = .05; gx = (top(x + e, z) - top(x - e, z)) / (2 * e); gz = (top(x, z + e) - top(x, z - e)) / (2 * e); n = np.array([-gx, 1, -gz]); return n / np.linalg.norm(n)
    lie = lambda N, w=0: (np.arctan2(N[2], np.hypot(N[0], N[1])) + r.normal(0, 1) * w, 0, np.arctan2(-N[0], N[1]) + r.normal(0, 1) * w)
    c.bank(BANK[:3], BANK[3:6], BANK[6], .02, SHALE)
    for k in range(230):                        # shale comes off in plates, and they lie on each other
        x, z = r.uniform(-1.1, 3.9), r.uniform(-4.9, 5.1); y = top(x, z)
        if y < .02: continue
        N = tilt(x, z); q = r.uniform(.10, .30); h = r.uniform(.020, .040); c.egg((x - N[0] * h * .55, y - N[1] * h * .55 + r.uniform(-.004, .010), z - N[2] * h * .55), (q, h, q * r.uniform(.6, 1.3)), .022, 0, (SHALE, (66, 64, 62), (83, 80, 76), (70, 68, 67))[k % 4], turn=lie(N))
    for k in range(26):                         # small washes down the face, below where it lies, and down the back
        z = -4.6 + k * .37 + r.uniform(-.10, .10); x0 = r.uniform(-.98, -.74) if abs(z) < 3.2 else r.uniform(-.5, .3); q = r.uniform(.016, .034); m = -1.34; a, b = z, z + r.uniform(-.16, .16); c.groove((x0, top(x0, a) + .012, a), (m, top(m, b) + .012, b), q, q * 1.9, .03)
        if k % 2: x0 = r.uniform(1.3, 1.9); c.groove((x0, top(x0, a) + .014, a), (3.6, top(3.6, b) + .014, b), q, q * 2.2, .03)
    for k in range(240): x, z = r.uniform(-1.0, 1.6), r.uniform(-4.4, 4.6); N = tilt(x, z); q = r.uniform(.018, .062); c.egg((x, top(x, z) + .002, z), (q, q * r.uniform(.12, .22), q * r.uniform(.5, 1.3)), .006, 0, (SHALE2, (112, 107, 99), (62, 60, 60))[k % 3], turn=lie(N, .13))
    path = []; x, z, yaw = .02, -2.35, .10
    for k in range(64):                         # the backbone: a slow S, the tail curled back a little
        yaw = .06 + .34 * np.sin(k * .115 - .5) + max(0, k - 44) * .026; s = (.62 + .38 * min(1, k / 9)) * (1 - .80 * max(0, (k - 30) / 34) ** 1.1); l = .102 * s + .010; path.append((x, z, yaw, s)); x += np.sin(yaw) * l; z += np.cos(yaw) * l
    for k, (x, z, yaw, s) in enumerate(path):
        N = tilt(x, z); y = top(x, z); F = np.array([np.sin(yaw), 0, np.cos(yaw)]); F = F - N * (F @ N); F /= np.linalg.norm(F); L = np.cross(N, F); o = np.array([x, y, z]) + N * (.030 * s + r.uniform(-.005, .005)); q = r.normal(0, .05); h = .046 * s
        ry = np.arctan2(F[0], F[2]) + r.normal(0, .05); [c.egg(tuple(o + F * w * .032 * s), (h * 1.10, h * 1.10, .0135 * s), .004, 0, B if k % 3 else B2, turn=(0, ry, 0), **g) for w in (-1, 1)]; c.cone(o - F * .020 * s, o + F * .020 * s, h * .80, h * .80, .005, 0, B2, **g); up = L * (.35 + q) + N * .88 + F * .35; c.cone(o + N * h * .7, o + up * (.105 + .05 * np.exp(-((k - 40) / 9.) ** 2)) * s, .017 * s, .011 * s, .010, 0, B, **g)
        if 5 < k < 26:                          # ribs, fallen open to both sides
            n = 6; w = .60 * np.sin((k - 4) / 23 * 3.1) ** .6 + .06
            for sd in (1, -1):
                if r.uniform() < .10: continue
                cut = n if r.uniform() < .8 else 4; p = []; lean = .55 + r.normal(0, .06)
                for t in np.linspace(0, cut / n, cut + 1): v = o + L * sd * w * np.sin(t * 1.45) * 1.02 + F * w * lean * (t ** 1.4); v[1] = top(v[0], v[2]); v = v + tilt(v[0], v[2]) * (.034 * np.sin(t * 2.9) + .012); p.append(tuple(v))
                tube(c, p, [.0175 * (1 - .10 * i) for i in range(len(p))], .006, B if k % 2 else B2, **g)
        elif k >= 30 and k < 54: c.cone(o, o + L * (.09 * s) * (1 if k % 2 else -1) + F * .03, .012 * s, .007 * s, .008, 0, B2, **g)
    def on(x, z, h): return np.array([x, top(x, z), z]) + tilt(x, z) * h
    def paddle(x, z, a0, S, n):                 # a short thick arm, and five long rows of finger bones
        d = lambda a: (np.cos(a), np.sin(a)); u = d(a0); hx, hz = x + u[0] * .16 * S, z + u[1] * .16 * S; c.cone(on(x, z, .028), on(hx, hz, .024), .042 * S, .050 * S, .012, 0, B, **g)
        for e in (-.6, 0, .6): u = d(a0 + e); c.egg(on(hx + u[0] * .075 * S, hz + u[1] * .075 * S, .016), (.034 * S,) * 3, .010, 0, B2, **g)
        for f in range(5):
            a = a0 - .50 + f * .25; u = d(a); vx, vz = hx + u[0] * .14 * S, hz + u[1] * .14 * S
            for j in range(n - abs(f - 2)): l = .062 * S * (1 - .07 * j); a += .055 * (1 if a0 > 0 else -1); u = d(a); ex, ez = vx + u[0] * l, vz + u[1] * l; c.cone(on(vx, vz, .014), on(ex, ez, .014), .0140 * S * (1 - .08 * j), .0120 * S * (1 - .08 * j), .003, 0, B if (f + j) % 2 else B2, **g); vx, vz = ex + u[0] * .010, ez + u[1] * .010
    x, z, *_ = path[8]; paddle(x - .20, z + .02, 2.30, .95, 8); x, z, *_ = path[31]; paddle(x - .15, z + .04, 2.55, .74, 6)
    # the skull, lying on its jaw on the slope, a long low wedge full of teeth
    # its line is laid through the two ends of the ground beneath it, and lifted as far as the ground between them stands up
    x, z, yaw, _ = path[0]; Ry = yaw + .10; under = lambda e: np.array([x + np.sin(Ry) * e, top(x + np.sin(Ry) * e, z + np.cos(Ry) * e), z + np.cos(Ry) * e]); p1, p2 = under(-1.0), under(.10); F = p2 - p1; F /= np.linalg.norm(F); N = tilt(*(p1 + p2)[[0, 2]] / 2); N = N - F * (N @ F); N /= np.linalg.norm(N); L = np.cross(N, F); O = p1 + F * np.linalg.norm(p2 - p1) / 1.1; O = O + N * (max((under(e) - O) @ N for e in np.linspace(-1, .1, 12)) * .7 - .016)
    P = lambda a, b, e: tuple(O + L * a + N * b + F * e)
    roll = np.arctan2(-N[0], N[1]); E = lambda p, rr, m, col, **k: c.egg(P(*p), rr, m, 0, col, turn=(0, -Ry, roll), **k)
    c.cone(P(0, .195, -.02), P(0, .150, -.62), .088, .056, .030, 0, B, **g); c.cone(P(0, .150, -.62), P(0, .108, -1.02), .056, .034, .020, 0, B, **g); E((0, .222, -.10), (.135, .045, .17), .025, B, **g); E((0, .180, -.40), (.098, .044, .24), .025, B, **g); [c.cone(P(q * .050, .225, .02), P(q * .125, .200, .15), .030, .034, .016, 0, B, **g) for q in (-1, 1)]; [c.cone(P(q * .125, .195, .15), P(q * .118, .110, .13), .034, .028, .012, 0, B2, **g) for q in (-1, 1)]
    for q in (-1, 1):
        c.cut(P(q * .122, .200, -.150), (.050, .036, .058), .010, turn=(0, -Ry, roll)); c.cut(P(q * .062, .262, .045), (.040, .050, .070), .012, turn=(0, -Ry, roll)); c.cut(P(q * .030, .196, -.52), (.013, .022, .095), .006, turn=(0, -Ry, roll))
        c.cone(P(q * .112, .085, .12), P(q * .080, .060, -.36), .040, .034, .012, 0, B2, **g); c.cone(P(q * .080, .060, -.36), P(q * .022, .056, -.98), .034, .020, .010, 0, B2, **g)
        for k in range(13): e = -.30 - k * .054; w = .083 - .0044 * k; l = .052 - .0012 * k; c.cone(P(q * w, .128 - .0024 * k, e), P(q * (w + .004), .128 - .0024 * k - l, e + .016), .0140, .0030, .003, 0, T, gloss=.75)
        for k in range(12): e = -.32 - k * .054; w = .082 - .0046 * k; c.cone(P(q * w, .082 - .0008 * k, e), P(q * (w - .002), .082 - .0008 * k + .042, e + .012), .0125, .0028, .003, 0, T, gloss=.75)
    return c, .0125, (56000, 14000, 1800), dict(dense=((np.array(P(0, .13, -.45)), .62, 1.7), (on(path[8][0] - .48, path[8][1] + .34, 0), .46, 1.7)))
def titan():                                    # the skull of a brontothere: bigger than a rhino, and two blunt horns side by side on its nose
    c = Clay(); C, D, T, M = (172, 154, 130), (142, 122, 100), (78, 58, 46), (150, 148, 132); g = dict(gloss=.25); r = np.random.default_rng(7)
    c.egg((0, .215, .24), (.150, .085, .200), .05, 0, C, **g); c.egg((0, .205, .02), (.125, .070, .190), .05, 0, C, **g); c.egg((0, .245, -.215), (.105, .075, .115), .04, 0, C, **g); c.cone((0, .150, -.12), (0, .105, -.42), .088, .062, .04, 0, C, **g); c.egg((0, .275, .335), (.120, .055, .070), .03, 0, C, **g)
    c.both(lambda: (c.cone((.058, .280, -.250), (.112, .430, -.330), .062, .052, .03, 0, C, **g), c.egg((.126, .468, -.348), (.060, .040, .052), .025, 0, D, turn=(.3, 0, -.45), **g), c.cone((.085, .165, -.13), (.225, .165, .03), .038, .046, .03, 0, C, **g), c.cone((.225, .165, .03), (.235, .185, .18), .046, .042, .02, 0, C, **g), c.cone((.235, .185, .18), (.120, .215, .30), .040, .034, .03, 0, D, **g)))
    c.both(lambda: (c.cut((.108, .200, -.105), (.046, .036, .042), .012), c.cut((.150, .190, .125), (.052, .050, .085), .015), c.cut((.036, .165, -.385), (.022, .034, .060), .010))); c.both(lambda: [c.egg((.066 - .003 * k, .070, .080 - k * .062), (.027 - .0015 * k, .030, .029 - .002 * k), .005, 0, T, gloss=.7) for k in range(7)])
    c.both(lambda: (c.cone((.120, .060, .26), (.080, .030, -.05), .045, .040, .02, 0, D, **g), c.cone((.080, .030, -.05), (.030, .020, -.38), .040, .034, .02, 0, D, **g))); c.egg((0, -.045, .0), (.42, .062, .56), .04, 0, M); flakes(c, r, 40, .40, .52, lambda x, z: .004, .016, .045, (M, (166, 160, 142)))
    return c, .0062, (14000, 4600, 800)
def saber():                                    # a nimravid: like a cat, and not one. The long blades of its upper jaw still in place. Two holes behind the eye, as far apart as the sabers of another of its kind
    c = Clay(); C, D, T = (196, 176, 146), (166, 144, 116), (108, 80, 58); g = dict(gloss=.25); M = (178, 166, 146)
    c.egg((0, .070, .040), (.036, .034, .052), .015, 0, C, **g); c.cone((0, .078, .010), (0, .060, -.066), .031, .022, .014, 0, C, **g); c.cone((0, .100, .050), (0, .092, .098), .007, .011, .010, 0, C, **g); c.egg((0, .055, .088), (.028, .026, .012), .008, 0, D, **g)
    c.both(lambda: (c.cone((.028, .058, -.030), (.058, .056, .012), .0120, .0100, .010, 0, C, **g), c.cone((.058, .056, .012), (.044, .064, .066), .0095, .0085, .008, 0, C, **g), c.cone((.016, .046, -.056), (.017, .024, -.066), .0088, .0074, .003, 0, T, gloss=.8), c.cone((.017, .024, -.066), (.016, .000, -.058), .0074, .0028, .003, 0, T, gloss=.8), c.cone((.024, .042, -.030), (.026, .036, .006), .0075, .0065, .003, 0, T, gloss=.7)))
    c.both(lambda: (c.cut((.034, .074, -.024), (.016, .017, .017), .004), c.cut((.040, .064, .030), (.013, .020, .024), .005))); c.cut((0, .062, -.088), (.011, .013, .016), .004); c.cut((.030, .092, .012), (.0045, .008, .0045), .0015); c.cut((.030, .092, .040), (.0045, .008, .0045), .0015)
    c.both(lambda: c.cone((.040, .022, .050), (.014, .014, -.054), .0100, .0088, .006, 0, D, **g)); c.egg((0, -.022, .01), (.100, .030, .120), .01, 0, M); flakes(c, np.random.default_rng(5), 26, .095, .115, lambda x, z: .004, .005, .014, (M, D)); return c, .0022, (9000, 3200, 600)
def ammo():                                     # a coiled shell with its mother of pearl still on it, and pieces of the straight ones that lived beside it
    c = Clay(); r = np.random.default_rng(21); P, S = (206, 190, 176), (178, 160, 146); g = dict(gloss=.60); c.egg((0, -.050, 0), (.44, .068, .36), .02, 0, SHALE); flakes(c, r, 60, .42, .34, lambda x, z: .010, .014, .045, (SHALE, SHALE2, (62, 60, 60))); n = 120; q = []
    u, v = np.array([1, 0, 0]), np.array([0, np.sin(.95), -np.cos(.95)]); o = np.array([-.05, .085, .02])     # it stands aslant out of the shale, so that one who is a foot tall sees the coil
    for k in range(n + 1): t = k / n; a = t * 2.35 * 6.283 + .6; R = .010 + .105 * t ** 1.55; q.append((*(o + u * np.cos(a) * R + v * np.sin(a) * R), .007 + .040 * t ** 1.35))
    for k in range(n): e = 1.04 if (k // 2) % 2 else .96; c.cone(q[k][:3], q[k + 1][:3], q[k][3] * .80 * e, q[k + 1][3] * .80 * e, .003, 0, P if (k // 3) % 2 else S, **g)
    for x, z, a, l, w in ((.20, .16, .5, .20, .022), (.25, -.12, 2.2, .13, .026), (-.24, -.22, 1.1, .10, .018)): d = np.array([np.cos(a), .02, np.sin(a)]); o = np.array([x, .022, z]); [c.cone(o + d * l * k / 7, o + d * l * (k + .92) / 7, w * (1 - .05 * k), w * (1 - .05 * k - .03), .002, 0, P if k % 2 else S, **g) for k in range(7)]
    return c, .0034, (9000, 3200, 700)
# ---- what people left who were here twelve thousand years before the fence. The edge of the sod wears back, and it comes to light
def point():                                    # a spear point of clear brown stone, and the flakes that were struck off when it was made
    c = Clay(); F, F2 = (182, 138, 94), (204, 182, 150); g = dict(gloss=.80); n = 19
    c.egg((0, .0050, -.004), (.0150, .0042, .0500), .002, 0, F, **g); c.egg((0, .0050, .020), (.0145, .0044, .030), .003, 0, F, **g); c.cut((0, .005, .0530), (.0085, .02, .0085), .001)
    for k in range(n):
        z = -.044 + k * .0050; w = .0152 * np.sqrt(max(.03, 1 - ((z + .004) / .050) ** 2)); c.both(lambda z=z, w=w: c.cut((w + .0026, .0050, z), (.0030, .02, .0029), .0008)); c.both(lambda z=z, w=w, k=k: c.cut((w * .58, .0119, z + .0008 * (k % 2)), (w * .56, .0036, .0030), .0012, turn=(0, .34 if k % 2 else .20, -.12)))
    r = np.random.default_rng(8)
    for k in range(9): a = r.uniform(0, 6.28); d = r.uniform(.05, .17); s = r.uniform(.006, .015); c.egg((np.cos(a) * d, .0018, np.sin(a) * d), (s, .0016, s * r.uniform(.5, .8)), .001, 0, F if k % 3 else F2, turn=(r.normal(0, .12), r.uniform(0, 3), r.normal(0, .12)), **g)
    return c, .0011, (6000, 2200, 400)
def hearth():                                   # a fire that went out long before there was iron here: black earth, stones the heat has reddened and split, burnt bone
    c = Clay(); r = np.random.default_rng(17); A, K, H, H2 = (62, 52, 46), (34, 29, 27), (142, 104, 86), (120, 104, 92); c.egg((0, -.045, 0), (.60, .075, .50), .03, 0, A); c.egg((.02, -.012, .02), (.36, .046, .30), .03, 0, K); flakes(c, r, 60, .50, .40, lambda x, z: .026, .010, .030, (K, A, (84, 72, 62)))
    for k in range(15):
        a = k / 15 * 6.283 + r.normal(0, .12); d = r.uniform(.30, .44); s = r.uniform(.045, .080); o = (np.cos(a) * d * 1.1, .020 + s * .25, np.sin(a) * d * .9); t = (r.normal(0, .3), r.uniform(0, 3), r.normal(0, .3)); c.egg(o, (s, s * .58, s * .78), .008, 0, H if k % 3 == 1 else H2, turn=t, gloss=.12)
        for e in range(3): a2 = r.uniform(0, 6.28); c.cut((o[0] + np.cos(a2) * s * 1.05, o[1] + s * r.uniform(-.1, .5), o[2] + np.sin(a2) * s * .95), (s * .42, s * .9, s * .7), .004, turn=(0, r.uniform(0, 3), r.normal(0, .4)))     # broken faces: they burst in the heat
        if k % 4 == 1: c.cut((o[0] + .01, o[1] + .02, o[2]), (s * .10, s * 1.2, s * 1.4), .003, turn=(0, r.uniform(0, 3), .2))
    for k in range(6): a = r.uniform(0, 6.28); d = r.uniform(.05, .52); o = np.array([np.cos(a) * d, .036, np.sin(a) * d]); v = np.array([np.cos(a * 3), .05, np.sin(a * 3)]) * r.uniform(.04, .085); c.cone(o - v, o + v, .013, .010, .004, 0, (204, 192, 170) if k % 2 else (120, 112, 104), gloss=.2)
    return c, .0062, (8000, 3000, 700)
KIND = dict(snake=snake, bskull=bskull, rskull=rskull, spine=spine, turtle=turtle, jaw=jaw, shell=shell, shoe=shoe, agate=agate, nodule=nodule, antler=antler, mosa=mosa, titan=titan, saber=saber, ammo=ammo, point=point, hearth=hearth)
LATE = ('mosa', 'titan', 'saber', 'ammo', 'point', 'hearth')
if __name__ == '__main__':
    want = sys.argv[1].split(',') if len(sys.argv) > 1 and '.' not in sys.argv[1] else list(KIND); blob = b''; meta = {}; pics = []
    for k in want:
        t = time.time(); c, st, cnt, *more = KIND[k](); L = []; hi = c.mesh(st, cnt, nb=1, floor=False, pad=st * 4, many=k in LATE, **(more[0] if more else {})); scale = float(max(np.abs(x['v']).max() for x in hi) * 1.001)
        for x in hi: vb, n, fb, q = pack(x, scale); L.append(dict(at=len(blob), n=n, idx=len(blob) + len(vb), m=q)); blob += vb + fb; blob += b'\0' * (-len(blob) % 4)
        meta[k] = dict(scale=scale, lod=L); pics.append(picture(hi[0], w=420, h=330, views=(115, 35), pad=1.05)); print(k, [x['n'] for x in L], 'points, scale %.3f, %.0f s' % (scale, time.time() - t), flush=True)
    if len(want) == len(KIND): (OUT / 'finds.bin').write_bytes(blob); (OUT / 'finds.json').write_text(json.dumps(meta, separators=(',', ':'))); print('finds.bin', len(blob) // 1024, 'KB')
    if sys.argv[-1].endswith('.jpg'):
        if len(pics) % 2: pics.append(np.zeros_like(pics[0]))
        Image.fromarray(np.vstack([np.hstack(pics[i:i + 2]) for i in range(0, len(pics), 2)])).save(sys.argv[-1], quality=88)
