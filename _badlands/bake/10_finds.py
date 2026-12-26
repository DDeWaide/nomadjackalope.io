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
KIND = dict(snake=snake, bskull=bskull, rskull=rskull, spine=spine, turtle=turtle, jaw=jaw, shell=shell, shoe=shoe, agate=agate, nodule=nodule, antler=antler)
if __name__ == '__main__':
    want = sys.argv[1].split(',') if len(sys.argv) > 1 and '.' not in sys.argv[1] else list(KIND); blob = b''; meta = {}; pics = []
    for k in want:
        t = time.time(); c, st, cnt = KIND[k](); L = []; hi = c.mesh(st, cnt, nb=1, floor=False, pad=st * 4); scale = float(max(np.abs(x['v']).max() for x in hi) * 1.001)
        for x in hi: vb, n, fb, q = pack(x, scale); L.append(dict(at=len(blob), n=n, idx=len(blob) + len(vb), m=q)); blob += vb + fb; blob += b'\0' * (-len(blob) % 4)
        meta[k] = dict(scale=scale, lod=L); pics.append(picture(hi[0], w=420, h=330, views=(115, 35), pad=1.05)); print(k, [x['n'] for x in L], 'points, scale %.3f, %.0f s' % (scale, time.time() - t), flush=True)
    if len(want) == len(KIND): (OUT / 'finds.bin').write_bytes(blob); (OUT / 'finds.json').write_text(json.dumps(meta, separators=(',', ':'))); print('finds.bin', len(blob) // 1024, 'KB')
    if sys.argv[-1].endswith('.jpg'):
        if len(pics) % 2: pics.append(np.zeros_like(pics[0]))
        Image.fromarray(np.vstack([np.hstack(pics[i:i + 2]) for i in range(0, len(pics), 2)])).save(sys.argv[-1], quality=88)
