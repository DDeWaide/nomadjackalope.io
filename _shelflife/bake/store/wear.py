"""Wear laid over the plain paint, wood and pegboard (second lookup in 20_store.js), and the crack map of glass.   python3 wear.py OUT
colour picture: R grime (1 = clean), G paint gone (0 = whole), B dust and paper left behind (0 = none), stored so that the chip's sRGB decoding gives the number back
normal picture: x, y of dents and scratches, third: roughness (.5 = as it is)
layer 16  four shelf boards, 1.2 x .46 m each, one above the other (row 0 = board 3, its top row = the back edge)
layer 17  three back panels (.46 m high strips between two shelves), then two price lips, then the kick plate
layer 18  two metres of wall from the floor to 2.72 m, runs on sideways
layer 20  normal picture only: cracked glass, 4 x 4 m round the blow. R, G middle of the shard this point belongs to, B way to the next crack (0 .. 3 cm)"""
import sys, numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
OUT = sys.argv[1]; S = 2
def noise(h, w, lo, hi, beta, seed, sx=1., sy=1.):
    r = np.random.default_rng(seed); fy = np.fft.fftfreq(h)[:, None] * 1024; fx = np.fft.fftfreq(w)[None, :] * 1024; f = np.hypot(fx * sx, fy * sy); a = np.where((f >= lo) & (f <= hi), 1 / np.maximum(f, .5) ** beta, 0); n = np.fft.ifft2(np.fft.fft2(r.standard_normal((h, w))) * a).real; return n / (n.std() + 1e-9)
def ss(a, b, x): x = np.clip((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x)
class Sheet:
    """drawing in metres on a mask; origin lower left"""
    def __init__(s, w, h, mw, mh, wrap=False): s.w, s.h, s.mw, s.mh, s.wrap = w, h, mw, mh, wrap
    def draw(s, f):
        im = Image.new('L', (s.w * S, s.h * S), 0); d = ImageDraw.Draw(im); kx, ky = s.w * S / s.mw, s.h * S / s.mh; P = lambda x, y: (x * kx, (s.mh - y) * ky)
        class D: pass
        q = D(); q.k = kx
        def each(g):
            for o in ((-s.mw, 0, s.mw) if s.wrap else (0,)): g(o)
        q.poly = lambda pts, v: each(lambda o: d.polygon([P(x + o, y) for x, y in pts], fill=int(v)))
        q.line = lambda pts, v, w: each(lambda o: d.line([P(x + o, y) for x, y in pts], fill=int(v), width=max(1, int(w * kx)), joint='curve'))
        q.disc = lambda x, y, r, v: each(lambda o: d.ellipse([*P(x + o - r, y + r), *P(x + o + r, y - r)], fill=int(v)))
        q.ring = lambda x, y, r, v, w, a=0, b=360: each(lambda o: d.arc([*P(x + o - r, y + r), *P(x + o + r, y - r)], a, b, fill=int(v), width=max(1, int(w * kx))))
        f(q); return np.asarray(im.resize((s.w, s.h), Image.BOX), np.float32) / 255
def blur(a, k): return nd.gaussian_filter(a, k, mode='nearest')
def quad(cx, cy, w, h, a, r=None, j=0):
    c, s = np.cos(a), np.sin(a); p = [(-w / 2, -h / 2), (w / 2, -h / 2), (w / 2, h / 2), (-w / 2, h / 2)]
    if r is not None: p = [(x + r.uniform(-j, j), y + r.uniform(-j, j)) for x, y in p]
    return [(cx + x * c - y * s, cy + x * s + y * c) for x, y in p]
def torn(cx, cy, w, h, a, r, n=7):
    """a strip with one ragged end"""
    p = [(-w / 2, -h / 2), (w / 2, -h / 2)] + [(w / 2 + r.uniform(-.25, .12) * h, -h / 2 + h * k / n) for k in range(1, n)] + [(w / 2, h / 2), (-w / 2, h / 2)] + [(-w / 2 + r.uniform(-.12, .25) * h, h / 2 - h * k / n) for k in range(1, n)]
    c, s = np.cos(a), np.sin(a); return [(cx + x * c - y * s, cy + x * s + y * c) for x, y in p]
def walkline(r, x, y, a, L, bend=.1, n=8):
    p = [(x, y)]
    for _ in range(n): a += r.uniform(-bend, bend); x += np.cos(a) * L / n; y += np.sin(a) * L / n; p.append((x, y))
    return p
def out(parts):
    return {k: np.concatenate([p[k] for p in parts], 0) for k in ('g', 'l', 'd', 'h', 'r')}
def save(i, o, kn=1.):
    enc = lambda a: np.clip(a, 0, 1) ** (1 / 2.2); Image.fromarray((np.stack([enc(o['g']), enc(o['l']), enc(o['d'])], -1) * 255 + .5).astype(np.uint8)).save(f'{OUT}/a_{i:02d}.png')
    h = o['h']; gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) / 2 * kn; gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) / 2 * kn; l = np.sqrt(gx * gx + gy * gy + 1); Image.fromarray((np.clip(np.stack([-gx / l * .5 + .5, gy / l * .5 + .5, o['r']], -1), 0, 1) * 255 + .5).astype(np.uint8)).save(f'{OUT}/n_{i:02d}.png'); print('wear', i, {k: round(float(v.mean()), 3) for k, v in o.items()}, flush=True)
# ---- shelf boards
def board(seed):
    r = np.random.default_rng(seed); w, h = 1024, 256; s = Sheet(w, h, 1.2, .46); yy = 1 - (np.arange(h)[:, None] + .5) / h; xx = (np.arange(w)[None, :] + .5) / w
    foot, ring = [], []; x = .02
    while x < 1.12:
        kind = r.integers(0, 3); W = r.uniform(.16, .34); W = min(W, 1.18 - x)
        if W < .1: break
        if kind == 0:   # tins and jars
            q = r.uniform(.034, .055); nx = max(1, int(W / (q * 2.06)))
            for a in range(nx):
                for b in range(int(.44 / (q * 2.06))):
                    if r.random() < .9: foot.append(('d', x + q + a * q * 2.06, .015 + q + b * q * 2.06, q * .93))
        else:
            bw, bd = r.uniform(.06, .19), r.uniform(.05, .16); nx = max(1, int(W / bw))
            for a in range(nx):
                for b in range(max(1, int(.44 / bd))):
                    if r.random() < .88: foot.append(('q', x + bw * (a + .5), .012 + bd * (b + .5), bw * .97, bd * .96, r.uniform(-.05, .05)))
        x += W + r.uniform(.005, .05)
    def f(d):
        for o in foot: d.disc(o[1], o[2], o[3], 255) if o[0] == 'd' else d.poly(quad(o[1], o[2], o[3], o[4], o[5]), 255)
    F = s.draw(f); edge = np.clip(blur(F, 2.2) - F * .5, 0, 1) * (1 - F); drag = s.draw(lambda d: [d.poly([(q, .0), (q + e, .0), (q + e * .9 + g, .3), (q + g, .3)], r.uniform(90, 230)) for q, e, g in [(r.uniform(0, 1.05), r.uniform(.04, .13), r.uniform(-.05, .05)) for _ in range(5)]])
    n1, n2, n3 = noise(h, w, 2, 30, .9, seed + 1), noise(h, w, 60, 420, .3, seed + 2), noise(h, w, 6, 60, .7, seed + 3)
    dust = (.10 + .62 * ss(.12, .92, yy)) * (1 + .05 * n1 + .12 * n2) + .28 * edge; clean = np.clip(blur(F, .7) * (.80 + .10 * n3) + blur(drag, 3) * .75, 0, .93); dust = np.clip(dust, 0, 1) * (1 - clean); dust *= .35 + .65 * ss(.0, .10, yy)
    def rg(d):
        for _ in range(r.integers(3, 7)): x, y, q = r.uniform(.05, 1.15), r.uniform(.05, .4), r.uniform(.022, .045); a = r.uniform(0, 360); d.ring(x, y, q, r.uniform(110, 240), r.uniform(.0014, .0032), a, a + r.uniform(200, 360))
    R = blur(s.draw(rg), .8); R *= .6 + .5 * ss(-1, 1, n3)
    def sp(d):
        for _ in range(r.integers(2, 5)):
            x, y = r.uniform(.05, 1.15), r.uniform(.04, .4)
            for _ in range(7): d.disc(x + r.normal(0, .02), y + r.normal(0, .012), r.uniform(.003, .02), r.uniform(60, 200))
    P = blur(s.draw(sp), 1.4); Pe = np.clip(P - blur(P, 3) * .7, 0, 1); hf = s.draw(lambda d: [d.disc(r.uniform(0, 1.2), r.uniform(0, .46), r.uniform(.001, .0032), r.uniform(80, 255)) for _ in range(260)])
    back = ss(.90, 1.0, yy); side = np.maximum(1 - xx / .012, 0) + np.maximum(1 - (1 - xx) / .012, 0); g = 1 - np.clip(.42 * back + .35 * np.clip(side, 0, 1) + .55 * R + .20 * P + .65 * Pe + .5 * hf + .02 * ss(-.5, 2, n1) + .42 * edge, 0, .9)
    sc = s.draw(lambda d: [d.line(walkline(r, r.uniform(0, 1.2), r.uniform(0, .46), r.normal(1.57, .4), r.uniform(.03, .3)), r.uniform(60, 220), .0011) for _ in range(46)]); ch = s.draw(lambda d: [d.poly([(x + r.uniform(-.008, .008) * k, max(0, y + r.uniform(-.004, .004) * k)) for _ in range(6)], 255) for x, y, k in [(r.uniform(0, 1.2), abs(r.normal(0, .006)), r.uniform(.4, 1.7)) for _ in range(90)]])
    lose = np.clip(sc * .42 + ch * .95 + .5 * ss(.9, 2.4, noise(h, w, 20, 300, .4, seed + 4, 1, .3)) * ss(.045, .0, yy), 0, 1)
    return dict(g=g, l=lose, d=dust, h=-.8 * blur(ch, .8) - .5 * sc + .22 * noise(h, w, 2, 9, .6, seed + 5) * 6, r=np.clip(.5 + .42 * dust - .10 * P + .15 * lose, 0, 1))
save(16, out([board(s) for s in (140, 130, 120, 110)]))
# ---- back panels, .46 m high
def back(seed):
    r = np.random.default_rng(seed); w, h = 1024, 256; s = Sheet(w, h, 1.2, .46); yy = 1 - (np.arange(h)[:, None] + .5) / h; n1, n2 = noise(h, w, 2, 26, .9, seed + 1), noise(h, w, 40, 400, .4, seed + 2)
    boxes = [(r.uniform(0, 1.05), r.uniform(.08, .3), r.uniform(.1, .33)) for _ in range(5)]; gh = blur(s.draw(lambda d: [d.poly([(x, 0), (x + a, 0), (x + a, b), (x, b)], v) for (x, a, b), v in zip(boxes, r.uniform(90, 230, 5))]), 1.2); rim = np.abs(blur(gh, 1.2) - blur(gh, 4)) * 2
    tp = [torn(r.uniform(.05, 1.15), r.uniform(.1, .42), r.uniform(.03, .09), r.uniform(.016, .024), r.uniform(-.5, .5), r) for _ in range(r.integers(2, 5))]; T = s.draw(lambda d: [d.poly(p, r.uniform(150, 255)) for p in tp]); Te = np.clip(blur(T, 1.5) - T * .6, 0, 1); lab = s.draw(lambda d: [d.poly(torn(r.uniform(.05, 1.15), r.uniform(.06, .4), r.uniform(.03, .05), r.uniform(.02, .035), r.uniform(-.2, .2), r, 9), 255) for _ in range(r.integers(1, 4))])
    sc = s.draw(lambda d: [d.line(walkline(r, r.uniform(0, 1.2), r.uniform(0, .4), r.normal(0, .25), r.uniform(.03, .28), .05), r.uniform(50, 210), r.uniform(.0009, .003)) for _ in range(34)]); bl = blur(s.draw(lambda d: [d.line(walkline(r, r.uniform(0, 1.2), r.uniform(.02, .34), r.normal(0, .3), r.uniform(.02, .16), .12), r.uniform(60, 200), r.uniform(.002, .008)) for _ in range(13)]), .8) * ss(-.6, .9, n2); bl2 = s.draw(lambda d: [d.line(walkline(r, r.uniform(0, 1.2), r.uniform(.02, .34), r.normal(0, .2), r.uniform(.03, .2), .05), r.uniform(90, 230), r.uniform(.0012, .003)) for _ in range(9)])
    drip = blur(s.draw(lambda d: [d.line([(x, .46), (x + r.uniform(-.004, .004), .46 - L)], r.uniform(60, 170), r.uniform(.002, .006)) for x, L in [(r.uniform(0, 1.2), r.uniform(.08, .42)) for _ in range(5)]]), 1.2); ch = s.draw(lambda d: [d.poly([(x + r.uniform(-.004, .004) * k, z + r.uniform(-.003, .003) * k) for _ in range(6)], 255) for x, z, k in [(r.uniform(0, 1.2), r.uniform(0, .46), r.uniform(.2, 1.3)) for _ in range(16)]])
    low = ss(.16, .0, yy); g = 1 - np.clip(.30 * ss(.07, .0, yy) + .02 * ss(-.4, 2, n1) + .30 * bl2 + .07 * drip + .13 * (1 - gh) + .42 * rim + .20 * Te + .08 * ss(.86, 1, yy), 0, .88)
    return dict(g=g, l=np.clip(ch * .9 + sc * .34, 0, 1), d=np.clip(.03 + .24 * ss(.09, 0, yy) * (1 + .2 * n2) + .42 * T * (.6 + .3 * n2) + .95 * lab, 0, 1), h=-.7 * sc - .8 * ch + .6 * lab + .3 * T + 1.5 * noise(h, w, 2, 7, .8, seed + 3), r=np.clip(.5 + .2 * low - .16 * T + .3 * lab + .1 * sc, 0, 1))
def lip(seed):
    r = np.random.default_rng(seed); w, h = 1024, 80; s = Sheet(w, h, 1.2, .045); yy = 1 - (np.arange(h)[:, None] + .5) / h; n = noise(h, w, 10, 300, .5, seed + 1); lab = s.draw(lambda d: [d.poly(torn(x, .022, r.uniform(.022, .05), r.uniform(.022, .03), r.normal(0, .03), r, 9), 255) for x in np.sort(r.uniform(.03, 1.17, 7))]); gh = s.draw(lambda d: [d.poly(quad(x, .022, .055, .033, 0), r.uniform(80, 220)) for x in r.uniform(.03, 1.17, 9)])
    ch = s.draw(lambda d: [d.poly([(x + r.uniform(-.006, .006) * k, np.clip(y + r.uniform(-.003, .003) * k, 0, .045)) for _ in range(6)], 255) for x, y, k in [(r.uniform(0, 1.2), r.choice([abs(r.normal(0, .003)), .045 - abs(r.normal(0, .004)), r.uniform(0, .045)], p=[.4, .45, .15]), r.uniform(.4, 1.8)) for _ in range(110)]]); sc = s.draw(lambda d: [d.line(walkline(r, r.uniform(0, 1.2), r.uniform(0, .045), r.normal(0, .12), r.uniform(.02, .3), .03), r.uniform(60, 230), .0009) for _ in range(30)])
    return dict(g=1 - np.clip(.16 * gh + .26 * ss(-.2, 2, n) + .4 * ss(.18, 0, yy), 0, .8), l=np.clip(.95 * ch + .45 * sc, 0, 1), d=np.clip(.92 * lab + .12 * gh, 0, 1), h=-1. * ch - .6 * sc + .5 * lab, r=np.clip(.5 + .3 * lab + .2 * ch, 0, 1))
def kick(seed):
    r = np.random.default_rng(seed); w, h = 1024, 96; s = Sheet(w, h, 1.2, .11); yy = 1 - (np.arange(h)[:, None] + .5) / h; n = noise(h, w, 4, 200, .6, seed + 1); sc = s.draw(lambda d: [d.line(walkline(r, r.uniform(0, 1.2), abs(r.normal(.05, .025)), r.normal(0, .1), r.uniform(.03, .35), .04), r.uniform(80, 255), r.uniform(.001, .006)) for _ in range(44)]); ch = s.draw(lambda d: [d.poly([(x + r.uniform(-.012, .012) * k, np.clip(y + r.uniform(-.006, .006) * k, 0, .11)) for _ in range(7)], 255) for x, y, k in [(r.uniform(0, 1.2), r.uniform(0, .11), r.uniform(.3, 1.5)) for _ in range(40)]])
    return dict(g=1 - np.clip(.6 * ss(.35, 0, yy) + .2 * ss(-.5, 1.5, n), 0, .9), l=np.clip(.6 * sc + .9 * ch, 0, 1), d=np.clip(.42 * ss(.45, 0, yy) * (1 + .4 * n) + .22 * sc, 0, 1), h=-.7 * sc - ch + 3 * noise(h, w, 3, 10, .7, seed + 2), r=np.full((h, w), .62, np.float32))
save(17, out([back(230), back(220), back(210), lip(250), lip(260), kick(270)]))
# ---- walls: 2 m wide, 2.72 m high
def wall(seed):
    r = np.random.default_rng(seed); w = h = 1024; s = Sheet(w, h, 2.0, 2.72, True); y = (1 - (np.arange(h)[:, None] + .5) / h) * 2.72; n1, n2, n3 = noise(h, w, 2, 24, .9, seed + 1), noise(h, w, 30, 400, .5, seed + 2), noise(h, w, 2, 80, .7, seed + 3, 1, 9)
    band = lambda a, b: a + (b - a) * r.beta(2, 2); sc = s.draw(lambda d: [d.line(walkline(r, r.uniform(0, 2), band(.12, 1.05), r.normal(0, .07), r.uniform(.06, .7), .02), r.uniform(60, 255), r.uniform(.002, .009)) for _ in range(46)]) * ss(-1.1, .5, n2); lines = s.draw(lambda d: [d.line([(r.uniform(-.5, 2), k + r.uniform(-.008, .008)), (r.uniform(0, 2.5), k + r.uniform(-.008, .008))], r.uniform(70, 200), r.uniform(.004, .012)) for k in (.24, .25, .62, .63, .98, .99) for _ in range(2)]) * ss(-.5, 1, n2)
    kicks = blur(s.draw(lambda d: [d.disc(r.uniform(0, 2), abs(r.normal(0, .13)), r.uniform(.004, .03), r.uniform(40, 170)) for _ in range(90)]), 1.6); hand = blur(s.draw(lambda d: [d.disc(x + r.normal(0, .07), z + r.normal(0, .07), r.uniform(.01, .05), r.uniform(30, 110)) for x, z in [(r.uniform(0, 2), r.uniform(1, 1.5)) for _ in range(5)] for _ in range(12)]), 7)
    drip = blur(s.draw(lambda d: [d.line(walkline(r, x, z, -1.57, L, .03), r.uniform(50, 170), r.uniform(.003, .012)) for x, z, L in [(r.uniform(0, 2), r.uniform(1.2, 2.72), r.uniform(.3, 1.4)) for _ in range(12)]]), 1.4); tape = s.draw(lambda d: [d.poly(torn(x + a, z + b, .055, .019, r.uniform(-.4, .4), r), r.uniform(150, 255)) for x, z in [(r.uniform(.2, 1.7), r.uniform(1.3, 1.9)) for _ in range(3)] for a, b in ((-.1, .14), (.1, .14), (-.1, -.14), (.1, -.14)) if r.random() < .8]); ghost = blur(s.draw(lambda d: [d.poly(quad(r.uniform(.2, 1.8), r.uniform(1.3, 1.9), r.uniform(.21, .5), r.uniform(.28, .6), 0), r.uniform(110, 230)) for _ in range(3)]), 1.6)
    patch = blur(s.draw(lambda d: [d.poly([(x + np.cos(t) * a * r.uniform(.8, 1.2), z + np.sin(t) * b * r.uniform(.8, 1.2)) for t in np.linspace(0, 6.28, 12)[:-1]], 255) for x, z, a, b in [(r.uniform(0, 2), r.uniform(.3, 1.4), r.uniform(.05, .22), r.uniform(.04, .12)) for _ in range(4)]]), 2); ch = s.draw(lambda d: [d.poly([(x + r.uniform(-.012, .012) * k, z + r.uniform(-.009, .009) * k) for _ in range(7)], 255) for x, z, k in [(r.uniform(0, 2), abs(r.normal(.35, .32)), r.uniform(.25, 1.5)) for _ in range(60)]]); hole = s.draw(lambda d: [d.disc(r.uniform(0, 2), r.uniform(1.2, 2.2), r.uniform(.002, .004), 255) for _ in range(9)])
    g = 1 - np.clip(.46 * ss(.32, .0, y) * (1 + .35 * n1) + .08 * ss(.9, .1, y) + .05 * ss(-.4, 2, n1) + .62 * sc + .5 * lines + .45 * kicks + .20 * hand + .08 * ss(.2, 2.4, n3) + .13 * drip + .09 * ghost + .10 * (blur(tape, 2) - tape * .5) - .10 * patch + .8 * hole, 0, .9)
    return dict(g=g, l=np.clip(.9 * ch, 0, 1), d=np.clip(.20 * tape + .22 * ss(.10, .0, y) + .12 * patch, 0, 1), h=-1.2 * ch - .4 * sc + .4 * tape - 2 * hole, r=np.clip(.5 - .10 * sc - .1 * hand + .15 * ch - .1 * tape, 0, 1))
save(18, wall(310))
# ---- cracked glass
N = 2048; r = np.random.default_rng(77); yy, xx = np.mgrid[0:N, 0:N]; X = (xx + .5) / N * 4 - 2; Y = 2 - (yy + .5) / N * 4; R = np.hypot(X, Y); T = np.arctan2(Y, X)
def rays(n, seed): q = np.random.default_rng(seed); a = (np.arange(n) + q.uniform(-.33, .33, n)) / n * 2 * np.pi - np.pi; return np.sort(a)
base = rays(15, 5); rad = [0, .035, .085, .16, .27, .42, .62, .88, 1.25, 1.8, 3]; lab = np.zeros((N, N), np.int64); Tw = T + .016 * np.sin(R * 5 + 3 * np.cos(T * 3)) * np.minimum(R, .8); sec = np.searchsorted(base, Tw) % len(base)
mid = {}; k2 = (R > .30).astype(int)      # the rays split farther out
for s in range(len(base)): a, b = base[s - 1], base[s]; b = b + 2 * np.pi if b < a else b; mid[s] = a + (b - a) * r.uniform(.35, .65)
A0 = np.array([base[s - 1] for s in range(len(base))]); MI = np.array([mid[s] for s in range(len(base))]); tw = np.where(Tw < A0[sec], Tw + 2 * np.pi, Tw); half = (tw > MI[sec]).astype(int) * k2; sid = sec * 2 + half; jit = r.uniform(-.24, .24, (len(base) * 2, len(rad))); sl = r.uniform(-.35, .35, (len(base) * 2, len(rad))); ring = np.zeros((N, N), int); loc = tw - MI[sec]
for k in range(1, len(rad)): rk = rad[k] * (1 + jit[sid, k]) * (1 + sl[sid, k] * loc); ring += R > rk
lab = sid * 32 + ring; lab = np.where(R < .02, 0, lab); u, inv = np.unique(lab, return_inverse=True); inv = inv.reshape(lab.shape); cnt = np.bincount(inv.ravel()); cx = np.bincount(inv.ravel(), X.ravel()) / cnt; cy = np.bincount(inv.ravel(), Y.ravel()) / cnt; e = np.zeros((N, N), bool); e[:, 1:] |= lab[:, 1:] != lab[:, :-1]; e[1:] |= lab[1:] != lab[:-1]; D = nd.distance_transform_edt(~e) * 4 / N
pic = np.stack([cx[inv] / 4 + .5, cy[inv] / 4 + .5, np.clip(D / .03, 0, 1)], -1); a = pic[::2, ::2]; Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)).save(OUT + '/n_20.png'); print('shards', len(u))
