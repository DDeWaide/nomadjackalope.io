"""The painted back walls of the 24 alcoves, four across and six down. The first twelve are on plywood, the others on plaster."""
import pathlib
import numpy as np, cv2, cairocffi as cairo
OUT = pathlib.Path(__file__).resolve().parents[2] / 'cryptids' / 'data'; W = 640; K = 512
class Pic:
    def __init__(s, seed): s.R = np.random.default_rng(seed); s.su = cairo.ImageSurface(cairo.FORMAT_ARGB32, W, W); s.c = cairo.Context(s.su)
    def col(s, c, a=1.): s.c.set_source_rgba(c[0] / 255, c[1] / 255, c[2] / 255, a)
    def grad(s, stops, y0=0, y1=W, x0=0, x1=0, box=None):
        g = cairo.LinearGradient(x0, y0, x1, y1); [g.add_color_stop_rgba(t, c[0] / 255, c[1] / 255, c[2] / 255, c[3] if len(c) > 3 else 1) for t, c in stops]; s.c.set_source(g); s.c.rectangle(*(box or (0, 0, W, W))); s.c.fill()
    def glow(s, x, y, r, c, a=1.):
        g = cairo.RadialGradient(x, y, 0, x, y, r); g.add_color_stop_rgba(0, c[0] / 255, c[1] / 255, c[2] / 255, a); g.add_color_stop_rgba(.35, c[0] / 255, c[1] / 255, c[2] / 255, a * .42); g.add_color_stop_rgba(1, c[0] / 255, c[1] / 255, c[2] / 255, 0); s.c.set_source(g); s.c.arc(x, y, r, 0, 7); s.c.fill()
    def disc(s, x, y, r, c, a=1.): s.col(c, a); s.c.arc(x, y, r, 0, 7); s.c.fill()
    def stars(s, n, y1, c=(230, 232, 240)): [s.disc(s.R.random() * W, s.R.random() ** 1.3 * y1, .5 + 1.4 * s.R.random() ** 3, c, .35 + .6 * s.R.random()) for _ in range(n)]
    def moon(s, x, y, r, c=(246, 236, 196)): s.glow(x, y, r * 4.5, c, .45); s.disc(x, y, r, c); [s.disc(x + (s.R.random() - .5) * r * 1.2, y + (s.R.random() - .5) * r * 1.2, r * .16 * s.R.random() + 1, (206, 192, 150), .5) for _ in range(9)]
    def poly(s, p, c, a=1.): s.col(c, a); s.c.move_to(*p[0]); [s.c.line_to(*q) for q in p[1:]]; s.c.close_path(); s.c.fill()
    def hills(s, y, amp, c, f=2.2, a=1.): x = np.linspace(0, W, 90); h = sum(np.sin(x / W * f * k * 3.1 + s.R.random() * 6.3) / k for k in (1, 2, 3.3, 6.1)); s.poly([(0, W)] + [(float(p), float(y - amp * q * .5)) for p, q in zip(x, h)] + [(W, W)], c, a)
    def pine(s, x, y, h, c):
        n = 7; s.poly([(x - h * .012, y), (x - h * .012, y - h * .3), (x + h * .012, y - h * .3), (x + h * .012, y)], c)
        for i in range(n): u = i / n; w = h * .21 * (1 - u) ** .85 + 2; yy = y - h * (.12 + .84 * u); s.poly([(x - w, yy + h * .045 * (1 + s.R.random())), (x - w * .45, yy - h * .02), (x, yy - h * .17), (x + w * .45, yy - h * .02), (x + w, yy + h * .045 * (1 + s.R.random())), (x, yy + h * .01)], c)
    def pines(s, y, n, h, c, spread=.35): [s.pine(s.R.random() * W * 1.1 - .05 * W, y + 12 * s.R.random(), h * (1 - spread + 2 * spread * s.R.random()), c) for _ in range(n)]
    def cloud(s, x, y, r, c, a=.2, n=14): [s.glow(x + (s.R.random() - .5) * r * 3.2, y + (s.R.random() - .5) * r * .7, r * (.35 + .6 * s.R.random()), c, a) for _ in range(n)]
    def line(s, p, w, c, a=1.): s.col(c, a); s.c.set_line_width(w); s.c.set_line_cap(cairo.LINE_CAP_ROUND); s.c.set_line_join(cairo.LINE_JOIN_ROUND); s.c.move_to(*p[0]); [s.c.line_to(*q) for q in p[1:]]; s.c.stroke()
    def box(s, x, y, w, h, c, a=1.): s.col(c, a); s.c.rectangle(x, y, w, h); s.c.fill()
    def water(s, y, top, low, shine=None, sx=W / 2, n=140, a=.5):
        s.grad([(0, top), (1, low)], y, W, box=(0, y, W, W - y))
        for _ in range(n): v = s.R.random() ** 1.5; yy = y + 4 + v * (W - y); x = sx + (s.R.random() - .5) * (60 + 300 * v) if shine else s.R.random() * W; s.box(x, yy, 14 + 46 * s.R.random() * (v + .2), 1 + 2.4 * v, shine or top, a * s.R.random())
    def column(s, x, y0, y1, w, c, dark, broken=False, order=1):
        s.grad([(0, dark), (.35, c), (1, dark)], 0, 0, x - w / 2, x + w / 2, box=(x - w / 2, y0, w, y1 - y0)); [s.box(x - w / 2 + w * (i + .5) / 6 - 1, y0, 1.6, y1 - y0, dark, .55) for i in range(6)]; s.box(x - w * .66, y1 - w * .28, w * 1.32, w * .28, c)
        if broken: s.poly([(x - w / 2 - 1, y0 - 2), (x - w * .2, y0 + 16), (x + w * .1, y0 + 6), (x + w / 2 + 1, y0 + 24), (x + w / 2 + 1, y0 - 3)], broken)
        else: s.box(x - w * .72, y0 - w * .3, w * 1.44, w * .3, c); s.poly([(x - w / 2, y0 + w * .3), (x - w * .72, y0), (x + w * .72, y0), (x + w / 2, y0 + w * .3)], c)
    def rays(s, x, y, n, L, c, a=.1, lo=.6, hi=2.5, w=.05): [s.poly([(x, y), (x + L * np.cos(t), y + L * np.sin(t)), (x + L * np.cos(t + w), y + L * np.sin(t + w))], c, a * (.4 + .9 * s.R.random())) for t in np.linspace(lo, hi, n) + (s.R.random(n) - .5) * .06]
    def get(s, seed, base):
        a = np.frombuffer(s.su.get_data(), np.uint8).reshape(W, W, 4)[:, :, :3].astype(np.float32); r = np.random.default_rng(seed); f = lambda k: cv2.resize(cv2.GaussianBlur(r.standard_normal((k, k)).astype(np.float32), (0, 0), 1.), (W, W), interpolation=cv2.INTER_CUBIC); gx, gy = np.meshgrid(np.arange(W, dtype=np.float32), np.arange(W, dtype=np.float32))
        # the hand of a painter: edges that wander, strokes, the ground showing through
        a = cv2.remap(a, gx + f(80) * 3.2 + f(26) * 3, gy + f(80) * 3.2 + f(26) * 3, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT); st = cv2.blur(r.standard_normal((W, W)).astype(np.float32), (25, 2)) * 5.5 + f(60) * .12; a = a * (1 + .085 * st[:, :, None]) + st[:, :, None] * 2.5
        if base == 'ply': g = np.sin((gx / W * 9 + f(9) * .9 + np.sin(gy / W * 2.2)) * 6.28) * .5 + cv2.blur(r.standard_normal((W, W)).astype(np.float32), (1, 61)) * 3.4; a = a * (1 + .035 * g[:, :, None]); a[:, W // 2 - 1:W // 2 + 1] *= .55
        else: a = a * (1 + .05 * f(120)[:, :, None]); cr = cv2.GaussianBlur((np.abs(f(12)) < .006).astype(np.float32), (0, 0), .8); a = a * (1 - .24 * cr[:, :, None])
        return cv2.resize(np.clip(a, 0, 255), (K, K), interpolation=cv2.INTER_AREA).astype(np.uint8)
P = []
def pic(f): P.append(f); return f
G = [(0, (12, 16, 34)), (.55, (34, 40, 66)), (1, (96, 74, 78))]
@pic
def mothman(p):
    p.grad([(0, (10, 14, 32)), (.62, (40, 44, 74)), (.72, (150, 96, 70)), (1, (60, 50, 60))]); p.stars(170, 330); p.hills(430, 60, (18, 22, 36)); p.water(470, (44, 48, 70), (12, 16, 28), (236, 178, 96), 330, 120); y = 415; p.line([(0, y), (W, y)], 7, (8, 9, 14))
    for x in (150, 480): p.box(x - 8, 205, 16, 290, (8, 9, 14)); p.box(x - 20, 480, 40, 60, (10, 11, 17)); [p.line([(x - 8, 225 + 38 * i), (x + 8, 263 + 38 * i)], 2, (30, 32, 44)) for i in range(5)]
    q = [(x, 212 + 180 * (1 - ((x - 315) / 165) ** 2) if 150 < x < 480 else 212 + abs(x - (150 if x < 200 else 480)) * 1.3) for x in range(0, W + 1, 10)]; p.line(q, 3.5, (8, 9, 14)); [p.line([(x, yy), (x, y)], 1.3, (12, 13, 20)) for x, yy in q[::2]]; [p.glow(x, y - 8, 26, (255, 214, 130), .7) for x in range(30, W, 72)]
@pic
def jersey(p): p.grad([(0, (16, 18, 30)), (.7, (74, 56, 52)), (1, (30, 24, 26))]); p.stars(110, 260); p.moon(430, 200, 78, (250, 216, 140)); p.cloud(420, 235, 60, (40, 32, 40), .5); p.hills(500, 30, (28, 26, 32)); p.pines(520, 26, 230, (18, 18, 24)); p.pines(600, 16, 330, (7, 8, 12))
@pic
def vanmeter(p):
    p.grad([(0, (22, 19, 18)), (1, (34, 28, 24))]); [p.poly([(p.R.random() * W, p.R.random() * W) for _ in range(5)], (58, 48, 40), .10) for _ in range(46)]
    for i in range(6): k = .80 ** i; w = 250 * k; x, y = 320 + 30 * i * .6, 330; c = tuple(int(v * (.92 - .13 * i)) for v in (120, 84, 54)); p.poly([(x - w, y + w * 1.05), (x - w * .86, y - w), (x + w * .86, y - w), (x + w, y + w * 1.05)], (10 + 2 * (5 - i), 8 + 2 * (5 - i), 8)); p.line([(x - w, y + w * 1.05), (x - w * .86, y - w)], 30 * k, c); p.line([(x + w, y + w * 1.05), (x + w * .86, y - w)], 30 * k, c); p.line([(x - w * .98, y - w), (x + w * .98, y - w)], 34 * k, tuple(int(v * 1.1) for v in c))
    p.disc(410, 335, 34, (4, 4, 6)); p.glow(412, 335, 60, (190, 220, 235), .35)
@pic
def bray(p):
    p.grad([(0, (14, 18, 34)), (.6, (52, 56, 76)), (.74, (120, 100, 92)), (1, (40, 36, 30))]); p.stars(90, 220); p.moon(130, 130, 34); [p.cloud(p.R.random() * W, 120 + 160 * p.R.random(), 70, (28, 32, 50), .42) for _ in range(6)]; p.hills(440, 26, (30, 32, 42)); p.box(420, 360, 74, 84, (44, 22, 22)); p.poly([(412, 364), (457, 318), (502, 364)], (24, 22, 30)); p.box(508, 316, 28, 128, (58, 60, 68)); p.disc(522, 317, 14, (74, 76, 84)); p.glow(456, 402, 20, (255, 214, 120), .9); p.box(449, 395, 14, 14, (255, 220, 140)); p.poly([(240, 440), (300, 440), (520, W), (60, W)], (34, 34, 40)); [p.poly([(268 - k * 2.0, 450 + k * 34), (273 + k * 2.4, 450 + k * 34), (274 + k * 3.0, 468 + k * 36), (266 - k * 2.6, 468 + k * 36)], (206, 170, 60)) for k in range(6)]
    for i in range(330): x = p.R.random() * W; y = 445 + 200 * p.R.random() ** .8; (p.line([(x, y + 26), (x + (p.R.random() - .5) * 16, y - 34 * (y - 380) / 160)], 2.2, tuple(int(v * (.5 + .6 * p.R.random())) for v in (126, 116, 58))) if not 250 - (y - 440) * 1.0 < x < 292 + (y - 440) * 1.15 else None)
@pic
def hodag(p): p.grad([(0, (30, 44, 74)), (.52, (196, 122, 84)), (.6, (240, 178, 104)), (1, (40, 44, 44))]); p.hills(385, 30, (74, 62, 78)); p.pines(395, 34, 90, (50, 50, 64)); p.water(395, (216, 150, 100), (40, 52, 70), (255, 214, 150), 320, 130); p.pines(560, 9, 330, (18, 28, 26)); p.hills(590, 24, (14, 20, 18)); p.pines(660, 8, 420, (8, 14, 13))
@pic
def chupacabra(p):
    p.grad([(0, (46, 34, 26)), (1, (28, 21, 17))]); [(p.box(x, 0, 62, W, tuple(int(v * (.75 + .4 * p.R.random())) for v in (84, 60, 42))), p.box(x + 60, 0, 3.4, W, (150, 176, 206), .75)) for x in range(0, W, 64)]; p.grad([(0, (22, 30, 58)), (.7, (92, 84, 110)), (1, (120, 92, 76))], 150, 560, box=(205, 150, 230, 410)); p.c.save(); p.c.rectangle(205, 150, 230, 410); p.c.clip(); p.stars(200, 420); p.moon(370, 220, 24); p.hills(470, 26, (52, 42, 52)); p.box(268, 380, 12, 130, (28, 42, 36)); p.line([(274, 440), (246, 436), (246, 400)], 10, (28, 42, 36)); p.line([(274, 424), (304, 420), (304, 384)], 10, (28, 42, 36)); p.hills(520, 12, (34, 28, 28)); p.c.restore(); [p.line(q, 14, (62, 42, 30)) for q in ([(200, 146), (440, 146)], [(200, 146), (200, 566)], [(440, 146), (440, 566)])]
@pic
def bigfoot(p):
    p.grad([(0, (86, 104, 102)), (.6, (150, 158, 140)), (1, (60, 66, 56))])
    for i, (y, n, h, c) in enumerate(((420, 26, 300, (118, 132, 126)), (480, 20, 400, (86, 102, 98)), (550, 14, 520, (52, 68, 64)), (640, 9, 660, (22, 34, 32)))): p.pines(y, n, h, c, .2); p.cloud(320, y - 20, 170, (170, 180, 168), .12, 10)
    p.rays(470, -60, 9, 760, (240, 236, 200), .13, 1.2, 2.3, .06)
@pic
def flatwoods(p): p.grad([(0, (24, 14, 40)), (.6, (92, 40, 66)), (.72, (190, 80, 60)), (1, (30, 20, 28))]); p.stars(150, 330); p.glow(400, 400, 260, (255, 100, 60), .75); p.glow(400, 408, 80, (255, 220, 150), .95); p.disc(400, 410, 26, (255, 236, 190)); p.line([(400, 400), (250, 120), (190, 20)], 5, (255, 190, 130), .35); p.hills(450, 70, (34, 18, 34)); p.hills(540, 40, (18, 12, 22)); [p.line([(90, 540), (100, 380), (60, 300)], 14, (10, 8, 14)), p.line([(100, 390), (150, 310)], 9, (10, 8, 14))]; [p.disc(100 + (p.R.random() - .5) * 190, 270 + (p.R.random() - .5) * 120, 16 + 22 * p.R.random(), (14, 10, 18)) for _ in range(42)]
@pic
def lizard(p):
    p.grad([(0, (28, 44, 40)), (.6, (98, 116, 78)), (1, (28, 34, 26))]); p.glow(330, 330, 300, (196, 200, 120), .5); p.water(450, (92, 104, 66), (20, 28, 22), (200, 206, 130), 330, 100)
    for i in range(12): x = p.R.random() * W; k = .4 + .6 * p.R.random(); c = tuple(int(v * (1.25 - k)) for v in (62, 74, 58)); w = 30 * k; p.poly([(x - w * 1.8, 470 + 90 * k), (x - w * .5, 350), (x - w * .35, 0), (x + w * .35, 0), (x + w * .5, 350), (x + w * 1.8, 470 + 90 * k)], c); [p.line([(x + s_ * (20 + 60 * p.R.random()) * k, 20 + 130 * p.R.random()), (x + s_ * 70 * k * p.R.random(), 170 + 160 * p.R.random())], 5 * k, tuple(int(v * 1.15) for v in c), .7) for s_ in (-1, 1) for _ in range(5)]
@pic
def frogman(p):
    p.grad([(0, (12, 18, 38)), (.62, (46, 52, 82)), (1, (18, 22, 34))]); p.stars(140, 300); p.moon(520, 110, 28); p.hills(390, 50, (22, 26, 42)); [p.box(20 + 46 * i, 350 - 40 * p.R.random(), 34, 100, (16, 18, 30)) for i in range(14)]; [p.box(24 + 600 * p.R.random(), 345 + 60 * p.R.random(), 5, 7, (255, 210, 120), .9) for _ in range(38)]; p.water(430, (40, 48, 74), (10, 14, 26), (255, 214, 140), 400, 150, .4); p.poly([(0, 330), (W, 330), (W, 366), (0, 366)], (70, 66, 70))
    for x in (110, 320, 530): p.poly([(x - 105, 366), (x + 105, 366), (x + 105, 500), (x - 105, 500)], (58, 55, 60)); p.disc(x, 470, 78, (24, 28, 46)); p.box(x - 78, 470, 156, 40, (24, 28, 46))
    p.water(500, (30, 38, 62), (10, 14, 26), (255, 214, 140), 400, 60, .3)
@pic
def worm(p): p.grad([(0, (56, 36, 66)), (.45, (190, 96, 70)), (.58, (248, 178, 96)), (1, (150, 92, 56))]); p.glow(200, 350, 190, (255, 226, 160), .8); p.disc(200, 350, 32, (255, 240, 200)); p.hills(400, 60, (152, 92, 66)); p.hills(450, 70, (180, 112, 70)); p.hills(520, 60, (206, 138, 84)); p.hills(590, 40, (164, 104, 64))
@pic
def fresno(p):
    p.grad([(0, (92, 108, 88)), (1, (76, 90, 74))]); [(p.disc(x + (40 if (j % 2) else 0), y, 13, (150, 132, 78), .8), p.disc(x + (40 if (j % 2) else 0), y, 6, (96, 112, 92))) for j, y in enumerate(range(20, W, 46)) for x in range(0, W + 40, 80)]; p.box(350, 130, 200, 230, (206, 196, 170)); p.grad([(0, (12, 16, 34)), (1, (40, 50, 62))], 142, 348, box=(362, 142, 176, 206)); p.c.save(); p.c.rectangle(362, 142, 176, 206); p.c.clip(); p.stars(300, 300); p.poly([(362, 300), (538, 290), (538, 348), (362, 348)], (22, 40, 28)); p.box(386, 268, 60, 34, (40, 38, 46)); p.poly([(378, 270), (416, 246), (454, 270)], (26, 24, 32)); p.c.restore(); p.box(446, 142, 8, 206, (206, 196, 170)); p.box(362, 240, 176, 8, (206, 196, 170)); p.box(0, 560, W, 14, (70, 48, 34)); p.box(0, 574, W, 70, (96, 66, 46))
@pic
def medusa(p):
    p.grad([(0, (58, 74, 72)), (.55, (150, 160, 134)), (1, (70, 78, 66))]); [p.cloud(p.R.random() * W, 60 + 170 * p.R.random(), 80, (92, 106, 98), .3) for _ in range(6)]; p.water(400, (110, 126, 112), (64, 80, 74), (206, 210, 170), 330, 80); p.hills(430, 36, (92, 98, 80)); C, D = (188, 186, 164), (92, 98, 88)
    for x, t, b in ((90, 150, None), (190, 210, (138, 150, 128)), (460, 120, None), (560, 120, None)): p.column(x, t, 540, 44, C, D, b)
    p.poly([(420, 84), (620, 84), (620, 112), (420, 112)], C); p.poly([(420, 84), (600, 40), (640, 70), (640, 84)], (164, 164, 146)); p.hills(560, 22, (86, 92, 74))
@pic
def minotaur(p):
    p.grad([(0, (196, 160, 108)), (1, (150, 108, 70))]); p.box(0, 70, W, 40, (120, 40, 30)); p.box(0, 520, W, 30, (120, 40, 30)); [p.disc(20 + 50 * i, 90, 13, (226, 200, 150)) for i in range(13)]; c = (96, 38, 28); p.poly([(170, 330), (230, 270), (360, 262), (470, 286), (520, 250), (566, 262), (560, 300), (520, 320), (480, 370), (430, 374), (300, 372), (220, 376), (180, 420), (164, 416), (176, 372)], c)
    [p.line(q, 13, c) for q in ([(200, 360), (120, 440)], [(230, 366), (190, 452)], [(440, 364), (520, 440)], [(470, 350), (566, 410)])]; p.line([(540, 256), (556, 214), (590, 208)], 7, (226, 210, 170)); p.line([(526, 254), (520, 210), (548, 188)], 7, (226, 210, 170)); p.line([(172, 330), (120, 300), (96, 340), (110, 380)], 5, c); [p.line(q, 7, (170, 74, 48)) for q in ([(330, 262), (350, 190), (300, 150)], [(350, 190), (400, 170)], [(300, 150), (250, 190)], [(300, 150), (276, 120)])]; p.disc(276, 112, 14, (170, 74, 48)); [(p.column(x, 110, 520, 50, (170, 60, 40), (96, 28, 20)), p.box(x - 40, 92, 80, 24, (30, 26, 26))) for x in (40, 600)]
@pic
def cyclops(p): p.grad([(0, (14, 20, 40)), (.6, (54, 64, 92)), (1, (30, 34, 40))]); p.stars(160, 330); p.moon(120, 120, 40); p.hills(420, 120, (34, 40, 58)); p.hills(500, 60, (22, 26, 36)); p.pines(600, 9, 170, (12, 15, 20))
@pic
def hydra(p): p.grad([(0, (14, 28, 32)), (.6, (50, 84, 74)), (1, (18, 34, 32))]); p.glow(330, 300, 280, (120, 190, 150), .45); [p.poly([(x, 0), (x + 30 + 40 * p.R.random(), 0), (x + 20, 90 + 220 * p.R.random())], (10, 20, 24)) for x in range(-20, W, 46)]; p.water(430, (60, 100, 86), (12, 28, 28), (170, 220, 180), 330, 120); [p.line([(x := p.R.random() * W, 560), (x + (p.R.random() - .5) * 50, 330 + 130 * p.R.random())], 3.5, (16, 34, 28)) for _ in range(90)]
@pic
def cerberus(p):
    p.grad([(0, (8, 9, 16)), (.6, (24, 30, 46)), (1, (10, 11, 16))]); p.glow(320, 420, 300, (70, 120, 200), .5); p.poly([(210, W), (226, 210), (320, 120), (414, 210), (430, W)], (6, 7, 12)); p.glow(320, 420, 130, (90, 160, 255), .55); [p.poly([(x, 0), (x + 60, 0), (x + 30 + 20 * p.R.random(), 60 + 150 * p.R.random())], (14, 15, 24)) for x in range(-20, W, 52)]; [p.column(x, 200, 620, 54, (54, 58, 76), (18, 20, 30)) for x in (120, 520)]
    for x in (120, 520): [p.poly([(x + (p.R.random() - .5) * 40, 190), (x + (p.R.random() - .5) * 14, 80 + 70 * p.R.random()), (x + (p.R.random() - .5) * 40, 190)], (110, 180, 255), .4) for _ in range(12)]; p.glow(x, 160, 100, (90, 160, 255), .6)
@pic
def chimera(p):
    p.grad([(0, (30, 12, 14)), (.5, (130, 42, 24)), (1, (40, 18, 16))]); [p.cloud(200 + 260 * p.R.random(), 60 + 120 * p.R.random(), 90, (44, 26, 28), .5) for _ in range(6)]; p.glow(330, 210, 230, (255, 130, 40), .7); p.poly([(60, W), (270, 214), (300, 226), (330, 212), (362, 226), (392, 214), (620, W)], (30, 16, 18)); [p.line([(x, 222), (x + d, 330), (x + d * 1.6, 440), (x + d * 3.0, 640)], w, (255, 120, 30)) for x, d, w in ((310, -30, 9), (345, 26, 12), (372, 60, 7))]; [p.line([(x, 222), (x + d, 330), (x + d * 1.6, 440), (x + d * 3.0, 640)], w, (255, 220, 120)) for x, d, w in ((310, -30, 3), (345, 26, 4))]; [p.disc(330 + (p.R.random() - .5) * 300, 210 * p.R.random(), 1 + 2 * p.R.random(), (255, 190, 90), .9) for _ in range(90)]; p.hills(590, 40, (16, 9, 11))
@pic
def harpy(p):
    p.grad([(0, (34, 40, 52)), (.6, (96, 104, 110)), (1, (54, 56, 58))])
    for i in range(150): t = p.R.random() * 6.28; r = 40 + 330 * p.R.random(); p.line([(320 + np.cos(t + k * .07) * (r + k * 3) * 1.25, 260 + np.sin(t + k * .07) * (r + k * 3) * .62) for k in range(9)], 6 + 18 * p.R.random(), (62, 70, 82) if i % 2 else (140, 148, 152), .16)
    p.line([(420, 150), (400, 230), (430, 240), (392, 350), (412, 356), (380, 470)], 5, (246, 246, 226)); p.glow(400, 260, 150, (220, 226, 240), .4); p.hills(520, 90, (36, 38, 42)); [p.line([(x, y), (x + 14, y - 8), (x + 26, y), (x + 38, y - 8), (x + 52, y)], 3, (20, 20, 24)) for x, y in ((120, 130), (200, 90), (500, 330), (90, 250))]
@pic
def siren(p): p.grad([(0, (12, 24, 44)), (.6, (50, 92, 112)), (1, (14, 34, 46))]); p.stars(150, 330); p.moon(330, 170, 46, (240, 240, 214)); p.water(385, (62, 110, 124), (8, 28, 42), (240, 240, 210), 330, 230, .75); p.poly([(120, 400), (250, 400), (232, 432), (140, 432)], (12, 16, 22)); p.line([(186, 402), (186, 280)], 5, (12, 16, 22)); p.poly([(190, 288), (190, 388), (244, 384), (232, 330)], (150, 138, 112)); p.poly([(0, W), (0, 420), (60, 440), (90, 520), (150, 600), (170, W)], (10, 18, 24)); p.poly([(W, W), (W, 380), (580, 430), (560, 520), (500, W)], (10, 18, 24))
@pic
def talos(p): p.grad([(0, (74, 136, 178)), (.55, (190, 214, 204)), (1, (200, 180, 140))]); [p.cloud(p.R.random() * W, 90 + 90 * p.R.random(), 60, (240, 240, 230), .22) for _ in range(5)]; p.water(330, (66, 140, 160), (34, 92, 116), (226, 240, 226), 320, 110, .45); p.hills(350, 90, (176, 156, 124), 1.4); p.water(370, (60, 134, 154), (34, 92, 116), (226, 240, 226), 320, 90, .4); [(p.poly([(x, 430), (x + 110, 430), (x + 92, 456), (x + 18, 456)], (96, 58, 38)), p.line([(x + 55, 430), (x + 55, 340)], 4, (70, 46, 32)), p.poly([(x + 20, 350), (x + 92, 350), (x + 100, 416), (x + 14, 416)], (226, 214, 186)), p.poly([(x + 40, 350), (x + 56, 350), (x + 60, 416), (x + 40, 416)], (170, 50, 36))) for x in (90, 430)]; p.hills(560, 24, (186, 160, 118)); p.hills(610, 18, (150, 122, 86))
@pic
def circe(p):
    p.grad([(0, (56, 34, 62)), (.6, (176, 108, 106)), (1, (92, 62, 70))]); p.c.save(); p.c.rectangle(130, 90, 380, 420); p.c.clip(); p.grad([(0, (44, 44, 88)), (.7, (226, 150, 120)), (1, (90, 90, 80))], 90, 510); p.stars(60, 260); p.hills(400, 40, (78, 76, 90)); [p.poly([(x - 16, 470), (x, 250 + 40 * p.R.random()), (x + 16, 470)], (26, 46, 40)) for x in (170, 215, 420, 470)]; p.water(440, (150, 116, 120), (70, 76, 90), (240, 190, 150), 320, 60); p.hills(480, 16, (40, 52, 42)); p.c.restore()
    for s_, x0 in ((1, 0), (-1, W)): [p.poly([(x0 + s_ * 26 * i, 40), (x0 + s_ * (26 * i + 26), 40), (x0 + s_ * (26 * i + 26) * (.9 if i < 5 else .82), W), (x0 + s_ * 26 * i * .9, W)], (116, 30, 62) if i % 2 else (82, 20, 48)) for i in range(7)]
    p.box(0, 30, W, 22, (190, 146, 70)); p.box(130, 500, 380, 16, (196, 176, 150))
@pic
def arachne(p):
    p.grad([(0, (22, 18, 28)), (.7, (52, 40, 58)), (1, (24, 18, 26))]); p.moon(330, 220, 60, (214, 210, 226)); cx, cy = 330, 230; T = np.linspace(0, 6.28, 19)[:-1] + (p.R.random(18) - .5) * .12; [p.line([(cx, cy), (cx + 560 * np.cos(t), cy + 560 * np.sin(t))], 1.7, (206, 202, 214), .7) for t in T]
    for r in np.linspace(16, 420, 21): p.line([(cx + r * (1 - .0) * np.cos(t), cy + r * np.sin(t)) for t in list(T) + [T[0]]] , 1.2, (206, 202, 214), .55)
    [p.box(x, 0, 26, W, (40, 28, 30)) for x in (30, 584)]
@pic
def poseidon(p): p.grad([(0, (70, 168, 176)), (.4, (26, 106, 130)), (1, (6, 34, 56))]); p.rays(330, -140, 16, 900, (200, 244, 236), .12, .9, 2.25, .045); [p.column(x, t, 600, 46, (72, 136, 138), (18, 66, 80), b) for x, t, b in ((90, 250, (22, 96, 118)), (190, 330, (18, 82, 104)), (520, 200, None))]; p.hills(590, 30, (20, 66, 76)); [p.line([(x + 14 * np.sin(k * .6 + x), 600 - k * 16) for k in range(int(6 + 12 * p.R.random()))], 6, (14, 70, 56)) for x in p.R.random(16) * W]; [p.poly([(x, y), (x + 18, y - 7), (x + 34, y), (x + 44, y - 8), (x + 44, y + 8), (x + 34, y), (x + 18, y + 7)], (150, 206, 200), .8) for x, y in ((300, 260), (350, 290), (270, 310), (330, 330), (440, 420))]
assert len(P) == 24
T = []
for i, f in enumerate(P): p = Pic(100 + i); f(p); T.append(p.get(200 + i, 'ply' if i < 12 else 'plaster'))
A = np.vstack([np.hstack(T[i:i + 4]) for i in range(0, 24, 4)]); cv2.imwrite(str(OUT / 'murals.jpg'), A, [1, 84]); cv2.imwrite('/tmp/look/murals.jpg', cv2.resize(A, (1200, 1800), interpolation=cv2.INTER_AREA)); print('murals.jpg', (OUT / 'murals.jpg').stat().st_size // 1024, 'KB')
