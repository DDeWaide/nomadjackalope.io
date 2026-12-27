"""The cat and the rats of Shelf Life: bones, muscle and coat laid over them.   nice -n 10 python3 _shelflife/bake/life.py [cat,rat] [PREVIEW.jpg]
Uses the clay of the badlands beasts (_badlands/bake/sculpt.py; needs numba, scikit-image and pyfqmr: pip install --target DIR --no-deps pyfqmr, PYTHONPATH=DIR).
Writes shelflife/data/life.bin and life.json. The animal looks to -z, x is its left and right, y up, metres. 31 bones: the four-footed 27 of the badlands, a loin, and a tail of six.
A point is 32 bytes: place 3 x int16, shade int16 | facing 3 x int8, gloss | colour 3 x uint8, hair (metres / .04) | 4 bones | 4 shares | hair's lie 3 x int8, KIND | stripe phase uint16 (/ 32 rounds), stripe strength, white
KIND 0 fur, 1 bare skin, 2 inside of the ear, 4 whisker, 6 eyeball (in this order, because it is blended between the points of a triangle)"""
import json, pathlib, sys, time
import numpy as np
from skimage.measure import marching_cubes
ROOT = pathlib.Path(__file__).resolve().parents[2]; sys.path.insert(0, str(ROOT / '_badlands' / 'bake'))
from sculpt import Clay, grid, skin, picture
import pyfqmr
OUT = ROOT / 'shelflife' / 'data'
B = ['root', 'loin', 'spine', 'chest', 'neck', 'head', 'jaw', 'tail1', 'tail2', 'tail3', 'tail4', 'tail5', 'tail6', 'FL1', 'FL2', 'FL3', 'FL4', 'FR1', 'FR2', 'FR3', 'FR4', 'HL1', 'HL2', 'HL3', 'HL4', 'HR1', 'HR2', 'HR3', 'HR4', 'earL', 'earR']; I = {n: i for i, n in enumerate(B)}; NB = len(B)
PAR = [-1, 0, 1, 2, 3, 4, 5, 0, 7, 8, 9, 10, 11, 3, 13, 14, 15, 3, 17, 18, 19, 0, 21, 22, 23, 0, 25, 26, 27, 5, 5]
def clay(): c = Clay(); c.pair = {**{I['FL%d' % k]: I['FR%d' % k] for k in range(1, 5)}, **{I['HL%d' % k]: I['HR%d' % k] for k in range(1, 5)}, I['earL']: I['earR']}; return c
def joints(j): return [list(j[n]) if n in j else [-j[n[0] + 'L' + n[2]][0], *j[n[0] + 'L' + n[2]][1:]] if n[:2] in ('FR', 'HR') else [-j['earL'][0], *j['earL'][1:]] for n in B]
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
lin = lambda c: [(v / 255) ** 2.2 for v in c]

def cat():
    J = dict(root=(0, .212, .120), loin=(0, .222, .062), spine=(0, .224, .000), chest=(0, .212, -.066), neck=(0, .220, -.122), head=(0, .262, -.168), jaw=(0, .246, -.186), tail1=(0, .216, .168), tail2=(0, .214, .212), tail3=(0, .207, .258), tail4=(0, .199, .304), tail5=(0, .192, .350), tail6=(0, .187, .394),
             FL1=(.030, .186, -.106), FL2=(.036, .132, -.074), FL3=(.0315, .068, -.092), FL4=(.0315, .016, -.088), HL1=(.029, .196, .134), HL2=(.041, .134, .092), HL3=(.0325, .070, .172), HL4=(.0325, .016, .150), earL=(.026, .297, -.176)); c = clay()
    fur, back, pale, face = (150, 128, 98), (112, 93, 70), (214, 198, 170), (160, 136, 104); bk = (0, -.18, 1); H = I['head']
    # the trunk: deep chest, a tuck behind the ribs, round hips
    c.egg((0, .186, -.058), (.0465, .0560, .088), .030, I['chest'], fur, hair=.0062, flow=bk); c.cone((0, .194, -.010), (0, .198, .080), .0455, .0420, .035, I['spine'], fur, hair=.0062, flow=bk); c.egg((0, .196, .062), (.0430, .0440, .060), .030, I['loin'], fur, hair=.0062, flow=bk)
    c.egg((0, .222, .020), (.0250, .0210, .130), .030, I['spine'], back, hair=.0062, flow=bk); c.egg((0, .195, .128), (.0430, .0470, .054), .028, I['root'], fur, hair=.0062, flow=bk); c.egg((0, .158, .025), (.0300, .0190, .100), .028, I['loin'], pale, hair=.0085, flow=(0, -.5, 1)); c.egg((0, .176, -.128), (.0360, .0420, .032), .026, I['chest'], pale, hair=.0062, flow=(0, -1, .3))
    # neck and head: the head is a ball with cheeks, the face short
    c.cone((0, .204, -.105), (0, .254, -.158), .0420, .0315, .028, I['neck'], fur, hair=.0085, flow=(0, -.55, .85)); c.egg((0, .208, -.148), (.0270, .0270, .0230), .022, I['neck'], pale, hair=.0095, flow=(0, -1, .35))
    c.egg((0, .2715, -.1830), (.0370, .0315, .0375), .012, H, face, hair=.0055, flow=(0, .35, 1)); c.both(lambda: (c.egg((.0215, .2560, -.1850), (.0220, .0205, .0235), .012, H, face, hair=.0085, flow=(.55, -.45, .8)), c.egg((.0135, .2850, -.2060), (.0135, .0090, .0120), .010, H, face, hair=.0035, flow=(.1, .7, .7))))
    c.cone((0, .2790, -.2120), (0, .2665, -.2330), .0110, .0066, .008, H, (150, 120, 88), hair=.0020, flow=(0, .6, .8)); c.egg((0, .2575, -.2225), (.0150, .0125, .0155), .009, H, (196, 176, 146), hair=.0030, flow=(0, .3, 1))
    c.both(lambda: c.egg((.0078, .2560, -.2330), (.0093, .0078, .0088), .0026, H, (226, 214, 192), hair=.0030, flow=(1, -.25, .6)))
    c.cone((-.0026, .2646, -.2392), (.0026, .2646, -.2392), .0023, .0023, .0016, H, (176, 104, 94), gloss=.35); c.cone((0, .2640, -.2396), (0, .2608, -.2390), .0026, .0012, .0014, H, (168, 96, 88), gloss=.35); c.both(lambda: c.cut((.0036, .2632, -.2418), (.0012, .0008, .0016), .0007))
    c.cone((0, .2465, -.1930), (0, .2452, -.2245), .0130, .0068, .007, I['jaw'], (226, 214, 192), hair=.0040, flow=(0, -.4, 1)); c.cut((0, .2496, -.2380), (.0120, .0008, .0100), .0016)      # the line of the mouth; the dark in it is drawn by the page
    # sockets and the balls in them
    c.both(lambda: c.cut((.0178, .2745, -.2150), (.0088, .0080, .0070), .0030, turn=(0, .38, 0))); c.balls = [((.0166, .2740, -.2085), .0106)]
    # ears: a horn of skin, hollowed from the front
    c.both(lambda: (c.cone((.0230, .2890, -.1790), (.0375, .3310, -.1765), .0178, .0030, .0060, I['earL'], (134, 108, 80), hair=.0022, flow=(0, 1, .1)), c.egg((.0300, .2860, -.1720), (.0120, .0120, .0100), .010, I['earL'], face, hair=.0050, flow=(.2, .3, 1))))
    c.both(lambda: c.S.append([3, .0245, .2920, -.1890, .0388, .3315, -.1812, .0154, .0016, 0, .0016, 0, *lin((214, 160, 140)), 0, 0, 0, 1, 0, 0, 0, 0, 0]))
    # legs, with a wrist, a heel and round paws
    def leg(p, r, hair, col):
        a, b, d = J[p + '2'], J[p + '3'], J[p + '4']; w = r[2]; F = p[0] == 'F'
        c.cone(a, b, r[0], r[1], .012, I[p + '2'], col, hair=hair, flow=(0, -1, .35)); c.cone(b, (d[0], d[1] + .006, d[2]), r[1] * .92, w, .007, I[p + '3'], col, hair=hair * .55, flow=(0, -1, .15)); c.egg(b, (r[1] * .98, r[1] * 1.0, r[1] * (1.04 if F else 1.12)), .006, I[p + '3'], col, hair=hair * .6, flow=(0, -1, .2))
        c.egg((d[0], w * .98, d[2] - w * .95), (w * 1.30, w * .98, w * 1.75), .006, I[p + '4'], col, hair=.0032, flow=(0, -.2, -1))
        for q in (-1.5, -.5, .5, 1.5): c.egg((d[0] + q * w * .60, w * .60, d[2] - w * (2.30 - abs(q) * .30)), (w * .40, w * .58, w * .74), .0016, I[p + '4'], col, hair=.0026, flow=(0, -.3, -1))
    c.both(lambda: (c.egg((.0290, .180, -.092), (.0215, .0480, .0390), .020, I['FL1'], fur, hair=.0062, flow=(0, -1, .5)), c.cone((.0320, .172, -.100), J['FL2'], .0245, .0175, .016, I['FL1'], fur, hair=.0055, flow=(0, -1, .4)), leg('FL', (.0172, .0120, .0106), .0048, fur)))
    c.both(lambda: (c.egg((.0290, .178, .128), (.0245, .0460, .0450), .022, I['HL1'], fur, hair=.0062, flow=(0, -1, .5)), c.cone((.0330, .178, .124), J['HL2'], .0345, .0225, .018, I['HL1'], fur, hair=.0055, flow=(0, -1, .4)), leg('HL', (.0215, .0112, .0106), .0050, fur)))
    t = [J['tail%d' % k] for k in range(1, 7)] + [(0, .184, .432)]; r = [.0145, .0125, .0118, .0112, .0106, .0098, .0062]
    for k in range(6): c.cone(t[k], t[k + 1], r[k], r[k + 1], .010 if k == 0 else .004, I['tail%d' % (k + 1)], (128, 106, 80), hair=.0085, flow=(0, 0, 1))
    def coat(m):
        x, y, z = m['v'].T; ax = np.abs(x); W = m['w']; w = lambda *n: sum(W[:, I[k]] for k in n); body = w('root', 'loin', 'spine', 'chest', 'neck'); fore = sum(W[:, I['F' + s + str(k)]] for s in 'LR' for k in (1, 2, 3, 4)); hind = sum(W[:, I['H' + s + str(k)]] for s in 'LR' for k in (1, 2, 3, 4)); tail = w(*['tail%d' % k for k in range(1, 7)]); hd = w('head', 'jaw')
        ph = 10 + z / .0215 + (y - .20) * 9; amp = ss(.150, .178, y) * .95                                  # bars down the flanks, leaning
        lg = (fore + hind > .5) & (y < .165); ph = np.where(lg, 4 + y / .0165 + z * 6, ph); amp = np.where(lg, ss(.030, .055, y) * ss(.165, .140, y) * .75, amp)
        tl = tail > .5; ph = np.where(tl, 2 + z / .0315, ph); amp = np.where(tl, ss(.17, .20, z), amp)
        h = hd > .5; top = h & (y > .2805) & (z < -.165); ck = h & ~top; ph = np.where(top, 12 + ax / .0098, ph); amp = np.where(top, ss(.2805, .290, y) * ss(.030, .022, ax) * .9, amp); ph = np.where(ck, 20 + (y - .2700 + .22 * (z + .20)) / .0125, ph); amp = np.where(ck, ss(.021, .027, ax) * ss(-.214, -.196, z) * ss(.245, .252, y) * .9, amp)
        jump = np.zeros(len(x)); g = np.where(lg, 1, 0) + np.where(tl, 2, 0) + np.where(top, 3, 0) + np.where(ck, 4, 0); f = m['f']; bad = (g[f] != g[f][:, :1]).any(1); amp[np.unique(f[bad])] = 0          # no stripe runs across a seam between two countings
        wh = np.zeros(len(x)); q = lambda v: np.maximum(wh, v)
        wh = q(ss(.080, .035, y)); wh = q(ss(.090, .050, y) * (hind > .3)); wh = q((body + hd > .4) * ss(.182, .150, y) * .50); wh = q((z < -.085) * (hd < .5) * ss(.034, .010, ax) * ss(.245, .205, y) * ss(-.075, -.115, z)); wh = q(hd * ss(.268, .254, y) * ss(-.165, -.215, z) * ss(.030, .012, ax)); wh = q(hd * ss(.0085, .0020, ax - .10 * np.maximum(0, .272 - y) * 3) * ss(.312, .285, y) * ss(-.185, -.205, z) * .95); wh = q(ss(.400, .425, z)); wh = np.where((fore + hind > .5) & (y > .085), np.minimum(wh, .15), wh)
        # inside of the ears, nose, rims
        ear = w('earL', 'earR'); n = m['n']; ins = (ear > .35) & (m['h'] < .0012) & (y > .291); m['kind'][ins] = 2; nose = (m['g'] > .16) & (z < -.232); m['kind'][nose] = 1; tip = ear * ss(.318, .330, y); m['c'] *= (1 - .45 * tip)[:, None]
        return ph, np.clip(amp, 0, 1), np.clip(wh, 0, 1)
    ex = [dict(p=(.0098, .2550, -.2385), n=11, up=(-.32, .50), out=.062, w=.00046), dict(p=(.0150, .2870, -.2150), n=3, up=(.9, 1.5), out=.034, w=.00036)]
    return c, J, .00165, (6800, 1900, 420), dict(step=.23, high=.212), coat, ex, (0, .272, -.205, 2.1, .050)

def rat():
    J = dict(root=(0, .046, .046), loin=(0, .053, .022), spine=(0, .055, -.002), chest=(0, .047, -.030), neck=(0, .045, -.052), head=(0, .047, -.070), jaw=(0, .041, -.080), tail1=(0, .032, .082), tail2=(0, .020, .112), tail3=(0, .0095, .146), tail4=(0, .0062, .180), tail5=(0, .0052, .214), tail6=(0, .0044, .246),
             FL1=(.0130, .038, -.042), FL2=(.0165, .025, -.030), FL3=(.0145, .0125, -.040), FL4=(.0145, .0044, -.041), HL1=(.0150, .042, .050), HL2=(.0225, .026, .028), HL3=(.0190, .0100, .058), HL4=(.0190, .0044, .042), earL=(.0125, .0605, -.0705)); c = clay()
    fur, back, pale = (122, 100, 76), (84, 68, 53), (168, 154, 134); bk = (0, -.15, 1); H = I['head']; pink = (190, 138, 122)
    c.egg((0, .0400, .034), (.0265, .0280, .046), .016, I['root'], fur, hair=.0060, flow=bk); c.egg((0, .0440, .012), (.0240, .0250, .040), .016, I['spine'], fur, hair=.0060, flow=bk); c.egg((0, .0385, -.030), (.0195, .0220, .032), .014, I['chest'], fur, hair=.0052, flow=bk); c.egg((0, .0600, .012), (.0130, .0110, .050), .014, I['loin'], back, hair=.0068, flow=bk); c.egg((0, .0205, .012), (.0180, .0100, .044), .010, I['loin'], pale, hair=.0045, flow=(0, -.4, 1))
    c.cone((0, .0410, -.042), (0, .0462, -.068), .0185, .0150, .010, I['neck'], fur, hair=.0046, flow=(0, -.2, 1)); c.egg((0, .0480, -.0750), (.0150, .0135, .0190), .008, H, fur, hair=.0032, flow=(0, .3, 1)); c.cone((0, .0465, -.0840), (0, .0415, -.1110), .0112, .0052, .007, H, (126, 104, 80), hair=.0018, flow=(0, .3, 1)); c.both(lambda: c.egg((.0040, .0400, -.1080), (.0046, .0042, .0062), .003, H, (150, 132, 108), hair=.0016, flow=(1, 0, .6)))
    c.egg((0, .0424, -.1160), (.0030, .0024, .0020), .0014, H, (196, 128, 116), gloss=.3); c.cone((0, .0390, -.0800), (0, .0370, -.1010), .0070, .0032, .004, I['jaw'], pale, hair=.0020, flow=(0, -.2, 1)); c.cut((0, .0384, -.1060), (.0050, .00045, .0060), .0008)
    c.both(lambda: c.cut((.0112, .0500, -.0895), (.0024, .0024, .0026), .0010)); c.balls = [((.0100, .0500, -.0892), .0031)]
    c.both(lambda: (c.egg((.0165, .0650, -.0690), (.0098, .0108, .0022), .0024, I['earL'], (176, 132, 116), turn=(-.22, .62, -.42), hair=.0004, flow=(0, 1, 0)), c.egg((.0118, .0580, -.0690), (.0044, .0044, .0042), .004, I['earL'], fur, hair=.0028, flow=(0, 1, 0)))); c.both(lambda: c.cut((.0172, .0652, -.0712), (.0076, .0086, .0016), .0010, turn=(-.22, .62, -.42)))
    def leg(p, r, hair):
        a, b, d = J[p + '2'], J[p + '3'], J[p + '4']; w = r[2]; F = p[0] == 'F'
        c.cone(a, b, r[0], r[1], .005, I[p + '2'], fur, hair=hair, flow=(0, -1, .3)); c.cone(b, d, r[1] * .95, w, .002, I[p + '3'], pink, hair=.0004); L = .0065 if F else .0110
        c.egg((d[0], w * .95, d[2] - L * .35), (w * 1.35, w * .85, L * .62), .002, I[p + '4'], pink, gloss=.05)
        for q in (-1.5, -.5, .5, 1.5): c.cone((d[0] + q * w * .55, w * .60, d[2] - L * .55), (d[0] + q * w * .90, .0010, d[2] - L * (1.35 - abs(q) * .14)), .00115, .0007, .0007, I[p + '4'], pink, gloss=.05)
    c.both(lambda: (c.cone((.0125, .0370, -.0400), J['FL2'], .0125, .0082, .008, I['FL1'], fur, hair=.0048, flow=(0, -1, .4)), leg('FL', (.0070, .0044, .0030), .0030), c.egg((.0160, .0350, .0380), (.0140, .0200, .0215), .010, I['HL1'], fur, hair=.0055, flow=(0, -1, .4)), c.cone((.0170, .0340, .0420), J['HL2'], .0150, .0098, .008, I['HL1'], fur, hair=.0050, flow=(0, -1, .4)), leg('HL', (.0088, .0046, .0032), .0032)))
    t = [(0, .0350, .070)] + [J['tail%d' % k] for k in range(2, 7)] + [(0, .0040, .274)]; r = [.0068, .0050, .0043, .0037, .0031, .0025, .0011]
    for k in range(6): c.cone(t[k], t[k + 1], r[k], r[k + 1], .005 if k == 0 else .001, I['tail%d' % (k + 1)], (158, 120, 106), gloss=.12)
    def coat(m):
        x, y, z = m['v'].T; W = m['w']; tl = sum(W[:, I['tail%d' % k]] for k in range(1, 7)); ph = z / .0021 % 32; ph = np.clip((z - .07) / .0072, 0, 31.9); bare = m['h'] < .0009; m['kind'][bare] = 1; ear = W[:, I['earL']] + W[:, I['earR']]; m['kind'][bare & (ear > .4)] = 2; return ph, np.where((tl > .5) & bare, 1., 0.), np.clip(ss(.028, .016, y) * (z < .08) * (z > -.07), 0, 1) * .5
    ex = [dict(p=(.0068, .0410, -.1105), n=11, up=(-.55, .75), out=.036, w=.00022)]
    return c, J, .00092, (4200, 1100, 260), dict(step=.060, high=.048), coat, ex, (0, .046, -.092, 2.0, .024)

def build(c, J, step, counts, coat, ex, zoom, hair=.04):
    S = np.array(c.S, np.float64); add = S[S[:, 0] < 2]; cone = (add[:, 0] == 0)[:, None]; ext = np.where(cone, np.maximum(add[:, 7], add[:, 8])[:, None], add[:, 4:7].max(1)[:, None]); lo = np.minimum(add[:, 1:4] - ext, np.where(cone, add[:, 4:7] - ext, add[:, 1:4] - ext)).min(0) - step * 4; hi = np.maximum(add[:, 1:4] + ext, np.where(cone, add[:, 4:7] + ext, add[:, 1:4] + ext)).max(0) + step * 4
    reach = float((hi - lo).max()); n = np.ceil((hi - lo) / step).astype(int) + 1; D = grid(S, lo, step, *n, True); v, f, _, _ = marching_cubes(D, 0., spacing=(step,) * 3); v = v + lo; hx, hy, hz, k, r0 = zoom; h = np.array([hx, hy, hz]); d = v - h; l = np.linalg.norm(d, axis=1); u = np.clip(l / r0, 0, None); out = []
    # the head is blown up before the points are thinned out, so that it keeps the most of them
    big = lambda l: np.where(l < r0, l * k, l + (k - 1) * r0); small = lambda q: np.where(q < r0 * k, q / k, q - (k - 1) * r0); V = h + d * (big(l) / np.maximum(l, 1e-9))[:, None]
    for li, cnt in enumerate(counts):
        q = pyfqmr.Simplify(); q.setMesh(V, f); q.simplify_mesh(target_count=cnt, aggressiveness=4, preserve_border=False, verbose=False); a, b, _ = q.getMesh(); d = np.asarray(a) - h; l = np.linalg.norm(d, axis=1); a = np.ascontiguousarray(h + d * (small(l) / np.maximum(l, 1e-9))[:, None], np.float64); b = np.asarray(b); N, W, C, H, G, F, A = skin(S, a, NB, True, reach * .55); g = np.cross(a[b[:, 1]] - a[b[:, 0]], a[b[:, 2]] - a[b[:, 0]]); keep = np.linalg.norm(g, axis=1) > 1e-14; b = b[keep]; g = g[keep]
        if (g * N[b].mean(1)).sum() < 0: b = b[:, ::-1]
        m = dict(v=a, f=b, n=N, w=W, c=C, h=H, g=G, flow=F, ao=A, kind=np.zeros(len(a))); m['ph'], m['amp'], m['wh'] = coat(m); extra(m, c.balls, ex, li); out.append(m)
    return out
def extra(m, balls, ex, li):
    def put(v, n, f, c, kind, g=0., ph=0., amp=0., wh=0., flow=(0, 0, 1)):
        k = len(m['v']); q = len(v); W = np.zeros((q, NB)); W[:, I['head']] = 1; m['v'] = np.vstack([m['v'], v]); m['n'] = np.vstack([m['n'], n]); m['f'] = np.vstack([m['f'], np.asarray(f) + k]); m['w'] = np.vstack([m['w'], W]); m['c'] = np.vstack([m['c'], np.tile(lin(c), (q, 1))]); m['flow'] = np.vstack([m['flow'], np.tile(np.array(flow, float), (q, 1))])
        for nm, val in (('h', 0.), ('g', g), ('ao', 1.), ('kind', kind), ('ph', ph), ('amp', amp), ('wh', wh)): m[nm] = np.concatenate([m[nm], np.broadcast_to(np.asarray(val, float), (q,))])
    seg, ring = ((14, 6), (8, 3), (5, 2))[li]
    for (x, y, z), r in balls:
        for sx in (1, -1):      # a cap of a ball that looks forward and a little out
            ax = np.array([.42 * sx, .04, -1.]) if r > .005 else np.array([1. * sx, .30, -.55]); ax /= np.linalg.norm(ax); u = np.cross((0, 1, 0), ax); u /= np.linalg.norm(u); w = np.cross(ax, u); a = np.linspace(0, 2 * np.pi, seg, endpoint=False); b = np.linspace(0, .56 * np.pi, ring + 1)[1:]; n = np.vstack([ax[None]] + [np.cos(t) * ax + np.sin(t) * (np.cos(a)[:, None] * u + np.sin(a)[:, None] * w) for t in b]); j = np.arange(seg); f = [np.stack([np.zeros(seg, int), 1 + j, 1 + (j + 1) % seg], 1)]
            for q in range(ring - 1): e, o = 1 + q * seg + j, 1 + q * seg + (j + 1) % seg; f += [np.stack([e, e + seg, o], 1), np.stack([o, e + seg, o + seg], 1)]
            f = np.vstack(f); v = n * r + np.array([sx * x, y, z]); g = np.cross(v[f[0, 1]] - v[f[0, 0]], v[f[0, 2]] - v[f[0, 0]]); f = f if g @ n[0] > 0 else f[:, ::-1]; put(v, n, f, (120, 100, 40), 6, g=1., flow=ax)
    if li: return
    R = np.random.RandomState(4)
    for e in ex:
        for k in range(e['n']):
            for sx in (1, -1):
                t = (k + .5) / e['n']; el = e['up'][0] + (e['up'][1] - e['up'][0]) * (((k * 7) % e['n']) / max(1, e['n'] - 1)) + R.rand() * .1; p = np.array(e['p']) + np.array([-.0012 * (k % 3), .0016 * ((k % 4) - 1.5), .0034 * (t - .3)]); L = e['out'] * (.62 + .38 * R.rand()); sw = .25 + .55 * t; dr = np.array([np.cos(el) * np.cos(sw), np.sin(el), np.cos(el) * np.sin(sw)]); pts = [p + dr * L * s + np.array([0, -.16 * L * s * s, .22 * L * s * s]) for s in (0, .33, .67, 1.)]; wd = [e['w'], e['w'] * .85, e['w'] * .6, e['w'] * .15]; V = []; N = []
                for q, w in zip(pts, wd):
                    for s in (0, 1, 2): a = s * 2.0944; o = np.array([0, np.cos(a), np.sin(a)]); V.append((q + o * w) * [sx, 1, 1]); N.append(o * [sx, 1, 1])
                F = []
                for q in range(3):
                    for s in range(3): a, b, c, d = q * 3 + s, q * 3 + (s + 1) % 3, q * 3 + 3 + s, q * 3 + 3 + (s + 1) % 3; F += [(a, b, c), (b, d, c)]
                F = np.array(F); F = F if sx < 0 else F[:, ::-1]; put(np.array(V), np.array(N), F, (226, 222, 212), 4, g=.2)
def pack(m, scale):
    n = len(m['v']); o = np.argsort(-m['w'], 1)[:, :4]; w = np.take_along_axis(m['w'], o, 1); w = w / w.sum(1, keepdims=True); wi = np.round(w * 255).astype(int); wi[:, 0] += 255 - wi.sum(1)
    q = np.zeros(n, np.dtype([('p', '<i2', 3), ('a', '<i2'), ('n', 'i1', 3), ('g', 'i1'), ('c', 'u1', 3), ('h', 'u1'), ('b', 'u1', 4), ('w', 'u1', 4), ('f', 'i1', 3), ('k', 'i1'), ('ph', '<u2'), ('am', 'u1'), ('wh', 'u1')])); cl = lambda a: np.clip(a, 0, 1)
    q['p'] = np.round(m['v'] / scale * 32767); q['a'] = np.round(cl(m['ao']) * 32767); q['n'] = np.round(m['n'] * 127); q['g'] = np.round(cl(m['g']) * 127); q['c'] = np.round(cl(m['c']) ** (1 / 2.2) * 255); q['h'] = np.round(cl(m['h'] / .04) * 255); q['b'] = o; q['w'] = wi; q['f'] = np.round(m['flow'] * 127); q['k'] = m['kind']; q['ph'] = np.round(cl(m['ph'] / 32) * 65535); q['am'] = np.round(cl(m['amp']) * 255); q['wh'] = np.round(cl(m['wh']) * 255)
    f = np.asarray(m['f']); assert n < 65536; return q.tobytes(), n, f.astype('<u2').tobytes(), f.size
KIND = dict(cat=cat, rat=rat)
if __name__ == '__main__':
    want = sys.argv[1].split(',') if len(sys.argv) > 1 and '.' not in sys.argv[1] else list(KIND); blob = b''; meta = {}; pics = []
    old = json.loads((OUT / 'life.json').read_text())['kinds'] if (OUT / 'life.json').exists() else {}; oldb = (OUT / 'life.bin').read_bytes() if old else b''
    for k in KIND:
        if k not in want and k in old:
            L = [dict(l) for l in old[k]['lod']]
            for l in L: a, b = l['at'], l['idx'] + l['m'] * 2; l['idx'] = len(blob) + l['idx'] - a; l['at'] = len(blob); blob += oldb[a:b]; blob += b'\0' * (-len(blob) % 4)
            meta[k] = dict(old[k], lod=L); continue
        t = time.time(); c, J, st, cnt, m, coat, ex, zoom = KIND[k](); hi = build(c, J, st, cnt, coat, ex, zoom); scale = float(max(np.abs(x['v']).max() for x in hi) * 1.001); L = []
        for x in hi: vb, n, fb, q = pack(x, scale); L.append(dict(at=len(blob), n=n, idx=len(blob) + len(vb), m=q)); blob += vb + fb; blob += b'\0' * (-len(blob) % 4)
        eye = []
        for (x, y, z), r in c.balls: eye = [round(v, 5) for v in (x, y, z, r)]
        meta[k] = dict(m, scale=scale, joints=[[round(float(v), 5) for v in j] for j in joints(J)], eye=eye, lod=L); print(k, [(l['n'], l['m'] // 3) for l in L], 'points, triangles, %.0f s' % (time.time() - t), flush=True); pics += [picture(hi[0], w=640, h=520, pad=1.02)]
    (OUT / 'life.bin').write_bytes(blob); (OUT / 'life.json').write_text(json.dumps(dict(bones=B, parent=PAR, kinds=meta), separators=(',', ':'))); print('life.bin', len(blob) // 1024, 'KB')
    if sys.argv[-1].endswith('.jpg') and pics: from PIL import Image; Image.fromarray(np.vstack(pics)).save(sys.argv[-1], quality=90)
