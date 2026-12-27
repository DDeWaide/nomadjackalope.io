"""Layers 19 and 20: paper, card, sheet stuff left behind. Pure black is cut out (flag 3 pieces).   python3 papers.py OUT    -> a_19.png n_19.png a_20.png papers.json { name: [layer, u, v, w, h] } (v up)"""
import sys, json, math, random, numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage as nd
OUT = sys.argv[1]; N = 1024; S = 2; F = '/usr/share/fonts/truetype/google-fonts/'; font = lambda s, b='Poppins-Bold.ttf': ImageFont.truetype(b if b[0] == '/' else F + b, int(s * S)); HAND = '/tmp/store/font/pm.ttf'
TEAL, ORG, OFF, INK = (20, 104, 100), (242, 140, 40), (246, 243, 234), (24, 32, 32); rects = {}; H = {}
class Sheet:
    def __init__(s, k): s.k, s.im, s.x, s.y, s.row = k, Image.new('RGB', (N * S, N * S)), 0, 0, 0; s.h = np.zeros((N, N), np.float32); s.r = np.full((N, N), .8, np.float32)
    def cell(s, name, w, h, f, rough=.8, relief=None):
        if s.x + w > N: s.x = 0; s.y += s.row + 6; s.row = 0
        assert s.y + h <= N, (name, s.y + h); im = Image.new('RGB', (w * S, h * S)); f(ImageDraw.Draw(im), im, w * S, h * S); s.im.paste(im, (s.x * S, s.y * S)); s.r[s.y:s.y + h, s.x:s.x + w] = rough
        if relief is not None: s.h[s.y:s.y + h, s.x:s.x + w] = relief(w, h)
        rects[name] = [s.k, round((s.x + .8) / N, 5), round(1 - (s.y + h - .8) / N, 5), round((w - 1.6) / N, 5), round((h - 1.6) / N, 5)]; s.x += w + 6; s.row = max(s.row, h)
def fold(w, h, seed=1, n=26, amp=5):
    r = np.random.default_rng(seed); yy, xx = np.mgrid[0:h, 0:w]; a = np.zeros((h, w), np.float32)
    for _ in range(n): t = r.uniform(0, 6.28); d = (xx - r.uniform(0, w)) * np.cos(t) + (yy - r.uniform(0, h)) * np.sin(t); a += np.abs(((d / r.uniform(18, 70)) % 2) - 1) * r.uniform(.3, 1)
    return a / n * amp * 4
def shade(im, h, k=.05):   # creases seen in the colour too
    a = np.asarray(im, np.float32); g = np.asarray(Image.fromarray(h).resize(im.size, Image.BICUBIC)); g = np.roll(g, 1, 0) - np.roll(g, -1, 0) + np.roll(g, 1, 1) - np.roll(g, -1, 1); return Image.fromarray(np.clip(a * (1 + np.clip(g * k * 6, -.28, .22))[..., None], 0, 255).astype(np.uint8))
def rag(d, W, H2, seed, side='tb', a=10):   # torn edges
    r = random.Random(seed)
    if 't' in side: d.polygon([(0, 0)] + [(x, r.uniform(0, a * S)) for x in range(0, W + 9, 9)] + [(W, 0)], fill=0)
    if 'b' in side: d.polygon([(0, H2)] + [(x, H2 - r.uniform(0, a * S)) for x in range(0, W + 9, 9)] + [(W, H2)], fill=0)
    if 'l' in side: d.polygon([(0, 0)] + [(r.uniform(0, a * S), y) for y in range(0, H2 + 9, 9)] + [(0, H2)], fill=0)
    if 'r' in side: d.polygon([(W, 0)] + [(W - r.uniform(0, a * S), y) for y in range(0, H2 + 9, 9)] + [(W, H2)], fill=0)
A = Sheet(19); B = Sheet(20)
def receipt(seed, long=False):
    def f(d, im, W, H2):
        r = random.Random(seed); d.rectangle([0, 0, W, H2], fill=(240, 238, 230)); y = 8 * S
        while y < H2 - 10 * S:
            d.text((W / 2, y), 'holloway', font=font(8), fill=(60, 62, 66), anchor='mm'); y += 9 * S
            for _ in range(r.randint(5, 11)):
                if y > H2 - 16 * S: break
                n = r.choice(['WATER 24PK', 'D BATT 4', 'CANDLE', 'SOUP TOM', 'BREAD WHT', 'MATCHES', 'TARP 8X10', 'PASTA', 'RICE 2LB', 'FLASHLT', 'BLEACH', 'BEANS']); d.text((4 * S, y), n, font=font(5, 'Poppins-Medium.ttf'), fill=(80, 82, 88), anchor='lm'); d.text((W - 4 * S, y), '%d.%02d' % (r.randint(1, 29), r.randint(0, 99)), font=font(5, 'Poppins-Medium.ttf'), fill=(80, 82, 88), anchor='rm'); y += 6.4 * S
            d.text((W / 2, y + 3 * S), 'TOTAL  %d.%02d' % (r.randint(20, 240), r.randint(0, 99)), font=font(7), fill=(50, 52, 58), anchor='mm'); y += 18 * S
        rag(d, W, H2, seed, 'tb', 3)
    return f
A.cell('receipt0', 64, 210, receipt(1)); A.cell('receipt1', 64, 210, receipt(2)); A.cell('tape', 52, 500, receipt(4))
def flyer(bg, head, seed):
    def f(d, im, W, H2):
        r = random.Random(seed); d.rectangle([0, 0, W, H2], fill=OFF); d.rectangle([0, 0, W, 46 * S], fill=bg); d.text((W / 2, 24 * S), head, font=font(19), fill=OFF, anchor='mm')
        for i in range(2):
            for j in range(3): x, y = (8 + i * 72) * S, (54 + j * 50) * S; c = r.choice([(222, 90, 60), (90, 150, 90), (240, 190, 70), (90, 140, 180), (170, 110, 160)]); d.rounded_rectangle([x, y, x + 64 * S, y + 42 * S], 5 * S, fill=tuple(int(v * .3 + 175) for v in c)); d.ellipse([x + 6 * S, y + 6 * S, x + 32 * S, y + 32 * S], fill=c); d.rectangle([x + 13 * S, y + 4 * S, x + 25 * S, y + 36 * S], fill=tuple(int(v * .7) for v in c)); d.text((x + 48 * S, y + 21 * S), '%d.%d9' % (r.randint(1, 9), r.randint(0, 9)), font=font(12), fill=(190, 50, 30), anchor='mm')
    return f
for i, (c, t) in enumerate([(ORG, 'FRESH WEEK'), (TEAL, 'STORM READY')]): h = fold(152, 206, 20 + i, 9, 2); A.cell('flyer%d' % i, 152, 206, lambda d, im, W, H2: (flyer(c, t, i)(d, im, W, H2), im.paste(shade(im, h))), .5, lambda w, hh: h)
h = fold(200, 200, 5, 40, 9); A.cell('crumple', 200, 200, lambda d, im, W, H2: (d.rectangle([0, 0, W, H2], fill=(236, 233, 224)), [d.line([(12 * S, y * S), (random.Random(y).uniform(120, 190) * S, y * S)], fill=(150, 150, 154), width=S) for y in range(12, 196, 9)], im.paste(shade(im, h, .09))), .85, lambda w, hh: h)
def news(d, im, W, H2):
    d.rectangle([0, 0, W, H2], fill=(214, 210, 198)); d.text((W / 2, 16 * S), 'THE COUNTY LEDGER', font=font(15), fill=INK, anchor='mm'); d.line([(6 * S, 28 * S), (W - 6 * S, 28 * S)], fill=INK, width=S); d.text((W / 2, 44 * S), 'POWER OUT ACROSS THE VALLEY', font=font(12.5), fill=INK, anchor='mm'); d.rectangle([8 * S, 58 * S, 120 * S, 130 * S], fill=(120, 118, 112)); d.polygon([(8 * S, 130 * S), (40 * S, 84 * S), (70 * S, 112 * S), (96 * S, 78 * S), (120 * S, 130 * S)], fill=(64, 64, 62))
    for c in range(3):
        for y in range(60 if c else 138, 226, 5): d.line([((8 + c * 60 + (4 if c == 2 else 0)) * S, y * S), ((60 + c * 60) * S - random.Random(y * c).randint(0, 20), y * S)], fill=(110, 108, 102), width=S) if c == 2 or y > 136 else None
h2 = fold(196, 232, 9, 8, 2.4); A.cell('news', 196, 232, lambda d, im, W, H2: (news(d, im, W, H2), im.paste(shade(im, h2))), .85, lambda w, hh: h2)
def bag(d, im, W, H2):
    p = [(10, 176), (4, 60), (18, 50), (22, 4), (44, 4), (46, 48), (94, 48), (96, 4), (118, 4), (122, 50), (136, 60), (130, 176)]; d.polygon([(x * S, y * S) for x, y in p], fill=(226, 226, 220)); d.text((70 * S, 108 * S), 'holloway', font=font(19), fill=TEAL, anchor='mm'); d.pieslice([56 * S, 78 * S, 84 * S, 106 * S], 180, 360, fill=ORG); m = np.asarray(im).sum(-1) > 0; q = np.asarray(shade(im, fold(140, 180, 31, 30, 7), .10)).copy(); q[~m] = 0; im.paste(Image.fromarray(q))
A.cell('bag', 140, 180, bag, .4)
def wires(nx, ny, w, c):
    def f(d, im, W, H2): [d.line([(W * i / nx, 0), (W * i / nx, H2)], fill=c, width=int(w * S)) for i in range(nx + 1)]; [d.line([(0, H2 * i / ny), (W, H2 * i / ny)], fill=tuple(int(v * .8) for v in c), width=int(w * S * 1.3)) for i in range(ny + 1)]
    return f
A.cell('wire', 240, 100, wires(24, 3, 3, (206, 209, 209)), .35); A.cell('mesh', 200, 100, wires(16, 8, 2.6, (150, 154, 154)), .45); A.cell('stick', 60, 40, lambda d, im, W, H2: (d.rectangle([0, 0, W, H2], fill=(248, 214, 60)), d.text((W / 2, H2 * .42), '%d.99' % 3, font=font(17), fill=INK, anchor='mm'), d.line([(8 * S, 32 * S), (52 * S, 32 * S)], fill=(90, 90, 90), width=2)), .5)
A.cell('stick2', 60, 40, lambda d, im, W, H2: (d.rectangle([0, 0, W, H2], fill=OFF), d.rectangle([0, 0, W, 9 * S], fill=ORG), d.text((W / 2, H2 * .6), '2 for 5', font=font(13), fill=INK, anchor='mm')), .5); A.cell('empty', 84, 40, lambda d, im, W, H2: (d.rectangle([0, 0, W, H2], fill=(236, 86, 48)), d.text((W / 2, H2 * .5), 'SOLD OUT', font=font(14), fill=OFF, anchor='mm')), .5)
A.cell('caution', 500, 26, lambda d, im, W, H2: (d.rectangle([0, 0, W, H2], fill=(240, 196, 30)), [d.text(((62 + i * 125) * S, H2 / 2), 'CAUTION', font=font(17), fill=INK, anchor='mm') for i in range(4)]), .4)
rng = np.random.default_rng(3)
def fluff(base, seed, lo=1.2, amp=.35):
    def f(d, im, W, H2): r = np.random.default_rng(seed); n = nd.gaussian_filter(r.standard_normal((H2, W)), lo * S); n /= n.std(); m = nd.gaussian_filter(r.standard_normal((H2, W)), 9 * S); m /= m.std(); v = 1 + amp * (.5 * n + .5 * m); im.paste(Image.fromarray(np.clip(np.array(base)[None, None] * v[..., None], 8, 255).astype(np.uint8)))
    return f
nz = lambda s, k: (lambda w, h: nd.gaussian_filter(np.random.default_rng(s).standard_normal((h, w)), 1.5) * k)
B.cell('wool', 240, 240, fluff((226, 196, 122), 3, 1.0, .13), 1, nz(3, 9)); B.cell('foil', 240, 240, lambda d, im, W, H2: (d.rectangle([0, 0, W, H2], fill=(222, 222, 216)), [d.line([(0, y * S), (W, y * S)], fill=(188, 188, 182), width=S) for y in range(0, 240, 14)], [d.line([(x * S, 0), (x * S, H2)], fill=(196, 196, 190), width=S) for x in range(0, 240, 14)], im.paste(shade(im, fold(240, 240, 8, 30, 6), .07))), .45, lambda w, h: fold(w, h, 8, 30, 6))
B.cell('tile', 240, 240, lambda d, im, W, H2: (fluff((222, 219, 208), 6, .8, .05)(d, im, W, H2), [d.ellipse([x, y, x + q, y + q], fill=(120, 116, 106)) for x, y, q in [(random.Random(i).uniform(0, W), random.Random(i + 9999).uniform(0, H2), random.Random(i * 3).uniform(1.5, 5)) for i in range(1500)]]), .95, nz(6, 3)); B.cell('stain', 240, 240, lambda d, im, W, H2: im.paste(Image.fromarray((lambda n, R: np.clip(np.array([208, 192, 160])[None, None] * (1 - .42 * np.exp(-((R + n * .05 - .8) / .035) ** 2) - .16 * (R + n * .05 < .8))[..., None], 0, 255))((lambda g: g / g.std())(nd.gaussian_filter(rng.standard_normal((H2, W)), 16 * S)), np.hypot(*np.mgrid[-1:1:H2 * 1j, -1:1:W * 1j])).astype(np.uint8))), .95)
def head(bg, a, b, fg=OFF, ac=ORG):
    def f(d, im, W, H2): d.rectangle([0, 0, W, H2], fill=bg); d.rectangle([0, H2 * .86, W, H2], fill=ac); z = 60; 
    def g(d, im, W, H2):
        f(d, im, W, H2); z = H2 * .46 / S
        while d.textlength(a, font=font(z)) > W * .9: z *= .95
        d.text((W / 2, H2 * .34), a, font=font(z), fill=fg, anchor='mm'); d.text((W / 2, H2 * .69), b, font=font(H2 * .13 / S, 'Poppins-Medium.ttf'), fill=fg, anchor='mm')
    return g
B.cell('head0', 320, 130, head(ORG, 'STORM READY', 'light  .  water  .  warmth', OFF, TEAL), .5); B.cell('head1', 320, 130, head(TEAL, 'snack attack', 'any three for 5'), .5); B.cell('head2', 320, 130, head((198, 52, 44), 'LAST CHANCE', 'when it is gone it is gone', OFF, (250, 210, 70)), .5)
def banner(bg, big, small, ac):
    def f(d, im, W, H2):
        d.rectangle([0, 0, W, H2], fill=bg); d.pieslice([W * .1, H2 * .06, W * .9, H2 * .06 + W * .8], 180, 360, fill=ac)
        for i in range(9): t = math.pi * (i + .5) / 9; c = (W / 2, H2 * .06 + W * .4); d.line([(c[0] - math.cos(t) * W * .43, c[1] - math.sin(t) * W * .43), (c[0] - math.cos(t) * W * .52, c[1] - math.sin(t) * W * .52)], fill=ac, width=6 * S)
        y = H2 * .06 + W * .52
        for t in big.split('|'):
            z = 46
            while d.textlength(t, font=font(z)) > W * .86: z *= .96
            d.text((W / 2, y + z * S * .5), t, font=font(z), fill=OFF, anchor='mm'); y += z * S * 1.02
        d.text((W / 2, H2 * .93), small, font=font(14), fill=OFF, anchor='mm')
    return f
B.cell('banner0', 200, 400, banner(TEAL, 'good|things|daily', 'holloway', ORG), .7); B.cell('banner1', 200, 400, banner(ORG, 'winter|starts|here', 'holloway', (250, 220, 120)), .7)
B.cell('dispside', 200, 300, lambda d, im, W, H2: (d.rectangle([0, 0, W, H2], fill=TEAL), [d.polygon([(0, (y + 40) * S), (W, (y - 40) * S), (W, (y - 14) * S), (0, (y + 66) * S)], fill=(28, 128, 122) if y % 2 else ORG) for y in (51, 130, 211, 290)]), .55); B.cell('hang', 300, 60, lambda d, im, W, H2: (d.rectangle([0, 0, W, H2], fill=(200, 48, 40)), d.text((W / 2, H2 / 2), 'EVERYTHING MUST GO', font=font(24), fill=OFF, anchor='mm')), .6)
B.cell('storm', 520, 130, head(TEAL, 'Storm season. Be ready.', 'water  .  light  .  batteries  .  tape'), .5); B.cell('limit', 160, 110, lambda d, im, W, H2: (d.rectangle([0, 0, W, H2], fill=(250, 214, 60)), d.text((W / 2, H2 * .4), 'Limit 2', font=font(34), fill=INK, anchor='mm'), d.text((W / 2, H2 * .76), 'per customer', font=font(14, 'Poppins-Medium.ttf'), fill=INK, anchor='mm')), .5)
for s in (A, B):
    a = s.im.resize((N, N), Image.LANCZOS); a.save(f'{OUT}/a_{s.k}.png')
    if s is A: K = A
h = np.maximum(0, 0) + A.h; gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * .4; gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * .4; l = np.sqrt(gx * gx + gy * gy + 1); Image.fromarray((np.stack([-gx / l * .5 + .5, gy / l * .5 + .5, A.r], -1).clip(0, 1) * 255).astype(np.uint8)).save(OUT + '/n_19.png'); json.dump(rects, open(OUT + '/papers.json', 'w')); print(len(rects), 'things')
