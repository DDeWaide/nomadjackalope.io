"""Layer 13: one sheet of small printed and moulded things (switches, breakers, screens, paper notes ...).   python3 trim.py OUT     writes OUT/a_13.png, n_13.png, trim.json { name: [u, v, w, h] } (v up)"""
import sys, json, math, random, numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from scipy import ndimage as nd
OUT = sys.argv[1]; N = 1024; S = 2; A = Image.new('RGB', (N * S, N * S), (128, 128, 126)); H = Image.new('F', (N * S, N * S), 0.); G = Image.new('L', (N * S, N * S), 130); D = ImageDraw.Draw(A); DH = ImageDraw.Draw(H); DG = ImageDraw.Draw(G); rects = {}; random.seed(5)
F = '/usr/share/fonts/truetype/google-fonts/'; font = lambda s, f='Poppins-Bold.ttf': ImageFont.truetype(F + f, int(s * S)); HAND = '/usr/share/fonts/truetype/google-fonts/'
import glob, os
hands = [p for p in glob.glob(F + '**/*.ttf', recursive=True) if any(k in p for k in ('PermanentMarker', 'Caveat', 'Kalam', 'PatrickHand', 'IndieFlower', 'ShadowsInto', 'GochiHand'))]; marker = '/tmp/store/font/pm.ttf' if os.path.exists('/tmp/store/font/pm.ttf') else (sorted(hands, key=lambda p: ('PermanentMarker' not in p, 'Caveat' not in p)) or [F + 'Poppins-Bold.ttf'])[0]; print('marker font', marker)
place, want, dry = {}, [], [True]
def pack():
    rows = []
    for n, w, h in sorted(want, key=lambda q: -q[2]):
        fit = [q for q in rows if q[2] >= h and q[0] + w <= N]
        if fit: q = min(fit, key=lambda q: q[2] - h)
        else: q = [0, rows[-1][1] + rows[-1][2] + 4 if rows else 0, h]; rows.append(q)
        place[n] = (q[0], q[1]); q[0] += w + 4
    print('used to row', rows[-1][1] + rows[-1][2]); assert rows[-1][1] + rows[-1][2] <= N
def cell(name, w, h, col=(200, 200, 196), rough=120, height=0):
    if dry[0]: want.append((name, w, h)); x = y = 0
    else: x, y = place[name]
    rects[name] = [round((x + .5) / N, 5), round(1 - (y + h - .5) / N, 5), round((w - 1) / N, 5), round((h - 1) / N, 5)]; X, Y = x * S, y * S; r(X, Y, w * S, h * S, col, rough, height, pad=2 * S); return Q(X, Y, w * S, h * S)
def r(x, y, w, h, col=None, rough=None, height=None, pad=0, rad=0):
    b = [x - pad, y - pad, x + w + pad - 1, y + h + pad - 1]
    if col is not None: D.rounded_rectangle(b, rad, fill=tuple(int(c) for c in col))
    if rough is not None: DG.rounded_rectangle(b, rad, fill=int(rough))
    if height is not None: DH.rounded_rectangle(b, rad, fill=float(height))
class Q:
    def __init__(s, x, y, w, h): s.x, s.y, s.w, s.h = x, y, w, h
    def box(s, x, y, w, h, col=None, rough=None, height=None, rad=0): r(s.x + x * S, s.y + y * S, w * S, h * S, col, rough, height, rad=rad * S)
    def oval(s, x, y, a, b, col=None, rough=None, height=None):
        q = [s.x + (x - a) * S, s.y + (y - b) * S, s.x + (x + a) * S, s.y + (y + b) * S]
        if col is not None: D.ellipse(q, fill=col)
        if rough is not None: DG.ellipse(q, fill=int(rough))
        if height is not None: DH.ellipse(q, fill=float(height))
    def line(s, p, col, w=1, height=None): p = [(s.x + a * S, s.y + b * S) for a, b in p]; D.line(p, fill=col, width=max(1, int(w * S))); height is None or DH.line(p, fill=float(height), width=max(1, int(w * S)))
    def text(s, x, y, t, size, col=(30, 34, 33), f='Poppins-Bold.ttf', anchor='mm', height=None): fo = ImageFont.truetype(f, int(size * S)) if f.startswith('/') else font(size, f); D.text((s.x + x * S, s.y + y * S), t, fill=col, font=fo, anchor=anchor, align='center'); height is None or DH.text((s.x + x * S, s.y + y * S), t, fill=float(height), font=fo, anchor=anchor, align='center')
BODY = r'''
TEAL, ORG, OFF, INK = (15, 95, 92), (242, 140, 40), (246, 243, 234), (22, 32, 31)
# lamps, signs over doors
c = cell('led', 512, 36, (226, 228, 222), 90);  [c.box(8 + i * 12.4, 12, 7, 12, (238, 226, 170), None) for i in range(40)]; c.box(0, 0, 512, 4, (205, 206, 202)); c.box(0, 32, 512, 4, (196, 197, 193))
c = cell('exit', 176, 88, (232, 232, 226), 100); c.text(88, 47, 'EXIT', 58, (170, 30, 26)); c.line([(6, 44), (18, 34), (18, 54), (6, 44)], (170, 30, 26), 3); c.line([(170, 44), (158, 34), (158, 54), (170, 44)], (170, 30, 26), 3)
c = cell('stockonly', 220, 88, OFF, 120); c.box(0, 0, 220, 24, ORG); c.text(110, 13, 'TEAM MEMBERS ONLY', 14, (255, 255, 255)); c.text(110, 56, 'Stock room', 26, TEAL)
c = cell('wash', 92, 88, (250, 250, 248), 110); c.text(46, 20, 'Wash your\nhands', 11, TEAL); c.oval(46, 58, 20, 20, (196, 226, 236)); c.oval(38, 58, 7, 11, (238, 196, 164)); c.oval(54, 58, 7, 11, (238, 196, 164))
# breaker panel, 170 x 300
c = cell('breakers', 170, 300, (150, 153, 154), 110, 0); c.box(10, 10, 150, 280, (126, 129, 130), 100, -.5, 3); c.box(40, 20, 90, 26, (30, 30, 31), 90, .6, 2); c.text(85, 33, '400', 13, (230, 230, 230)); r2 = random.Random(3)
for k in range(12):
    for q in range(2): y = 54 + k * 19; x = 22 + q * 65; c.box(x, y, 61, 17, (28, 28, 29), 85, 1.0, 1.5); on = r2.random() < .5; c.box(x + (36 if (q == 0) == on else 14), y + 4, 11, 9, (14, 14, 14), 60, 2.4, 1); c.text(x + (10 if q == 0 else 51), y + 9, '20', 6, (220, 220, 220)); c.box(4 + q * 153, y + 3, 9, 11, (235, 233, 222), 200, .1)
c = cell('schedule', 120, 200, (240, 237, 224), 210); c.text(60, 14, 'PANEL A', 12); [(c.line([(6, 28 + i * 13), (114, 28 + i * 13)], (150, 150, 145), .7), i < 13 and c.text(10, 35 + i * 13, ['1 LTG AISLE 1-5', '3 LTG AISLE 6-10', '5 LTG AISLE 11-15', '7 FREEZER A', '9 FREEZER B', '11 COOLER W', '13 REGISTERS', '15 OFFICE', '17 BREAK RM', '19 WATER HTR', '21 DOCK', '23 RTU 1', '25 ROOF OUTLET'][i], 6.4, (60, 62, 70), 'Poppins-Regular.ttf', 'lm')) for i in range(14)]; c.line([(60, 28), (60, 197)], (150, 150, 145), .7)
c = cell('reader', 84, 150, (40, 42, 44), 100, 0); c.box(4, 4, 76, 142, (52, 54, 57), 110, .8, 8); c.box(12, 14, 60, 42, (12, 16, 18), 12, .5, 2); c.box(15, 17, 54, 36, (24, 30, 32), 10); [c.box(14 + i * 20, 64 + j * 15, 16, 11, (190, 192, 190) if j < 3 else [(176, 44, 40), (222, 190, 60), (60, 140, 80)][i], 130, 1.6, 2) for i in range(3) for j in range(4)]; [c.text(22 + i * 20, 70 + j * 15, str(j * 3 + i + 1), 7, (40, 40, 40)) for i in range(3) for j in range(3)]; c.box(16, 128, 52, 5, (8, 8, 8), 60, -1)
c = cell('screen', 176, 120, (18, 21, 23), 12, 0); [D.line([(c.x + random.randint(0, 340), c.y + random.randint(0, 230)), (c.x + random.randint(0, 340), c.y + random.randint(0, 230))], fill=(23, 26, 28), width=random.randint(4, 20)) for _ in range(12)]
c = cell('keys', 150, 92, (56, 58, 60), 120, 0); [c.box(5 + i * 14.2, 6 + j * 14.2, 12, 12, (214, 212, 204) if (i + j * 3) % 7 else [(200, 80, 60), (80, 140, 130), (225, 190, 90)][j % 3], 120, 1.6, 1.6) for i in range(10) for j in range(6)]
c = cell('scanbed', 120, 120, (118, 122, 124), 60, 0); c.box(14, 14, 92, 92, (14, 13, 16), 10, -.4, 3); [c.line([(60 - 34 * math.cos(a), 60 - 34 * math.sin(a)), (60 + 34 * math.cos(a), 60 + 34 * math.sin(a))], (62, 20, 24), 1.4) for a in (.2, .9, 1.7, 2.5)]
c = cell('belt', 96, 120, (34, 34, 35), 150, 0); [c.line([(0, i * 3), (96, i * 3)], (40, 40, 41), .8, .25) for i in range(41)]; c.box(28, 0, 38, 120, (44, 44, 44)); [c.line([(28, i * 3), (66, i * 3)], (50, 50, 50), .8, .25) for i in range(41)]
for n in range(6): c = cell('lane%d' % (n + 1), 92, 92, TEAL, 90, 0); c.box(3, 3, 86, 86, OFF, 90, .2, 5); c.box(6, 6, 80, 80, TEAL, 90, .2, 4); c.text(46, 49, str(n + 1), 66, OFF); c.box(6, 78, 80, 8, ORG, 90)
c = cell('cork', 250, 170, (150, 108, 66), 220, 0); cc = np.asarray(A)
for _ in range(2600): x, y = random.uniform(0, 249), random.uniform(0, 169); k = random.randint(-34, 30); c.oval(x, y, random.uniform(.5, 1.6), random.uniform(.4, 1.3), (150 + k, 108 + k, 66 + k))
def paper(c, x, y, w, h, lines, title=None, col=(244, 243, 236), pin=(200, 40, 40)):
    c.box(x + 1.2, y + 1.6, w, h, (96, 68, 42)); c.box(x, y, w, h, col, 200, .5); title and c.text(x + w / 2, y + 9, title, 7.5, TEAL); [c.line([(x + 5, y + 18 + i * 5), (x + w - 5 - random.randint(0, 14), y + 18 + i * 5)], (140, 142, 146), .9) for i in range(lines)]; c.oval(x + w / 2, y + 3, 2.2, 2.2, pin, 60, 2.2)
paper(c, 8, 10, 62, 74, 10, 'SCHEDULE'); paper(c, 78, 8, 56, 40, 4, 'POTLUCK FRI', (255, 238, 150), (30, 90, 190)); paper(c, 78, 56, 48, 60, 7, 'SAFETY'); paper(c, 140, 14, 50, 66, 8, 'W-2 INFO'); paper(c, 200, 10, 42, 42, 4, None, (250, 190, 200), (40, 140, 60)); paper(c, 14, 94, 52, 66, 8, 'LOCK UP'); paper(c, 136, 90, 98, 70, 0, 'TEAM OF THE MONTH', (222, 236, 232)); c.box(168, 108, 34, 40, (120, 150, 160)); c.oval(185, 122, 8, 9, (226, 184, 150)); c.oval(185, 146, 15, 10, TEAL); c.oval(185, 115, 9, 5, (70, 44, 26))
c = cell('micro', 200, 112, (222, 222, 218), 60, 0); c.box(6, 8, 140, 96, (16, 17, 18), 14, .6, 5); c.box(20, 20, 112, 72, (28, 28, 29), 20); [c.oval(24 + i * 4, 24 + j * 4, .9, .9, (10, 10, 10)) for i in range(27) for j in range(17)]; c.box(156, 12, 38, 16, (18, 26, 24), 14, .4); [c.box(157 + i * 13, 34 + j * 13, 10, 10, (196, 196, 190), 90, .7, 1) for i in range(3) for j in range(4)]; c.box(157, 90, 36, 12, (180, 180, 176), 80, 1.4, 2)
c = cell('vent', 120, 120, (214, 214, 208), 110, 0); [(c.box(8, 8 + i * 10.6, 104, 6.4, (60, 60, 58), 160, -3), c.box(8, 13 + i * 10.6, 104, 4.4, (226, 226, 220), 110, .5)) for i in range(10)]
c = cell('outlet', 44, 66, (238, 236, 226), 70, .5); [(c.box(13, 8 + j * 28, 18, 20, (246, 244, 236), 60, 1.1, 5), c.box(17, 13 + j * 28, 2.4, 7, (20, 20, 20)), c.box(25, 13 + j * 28, 2.4, 7, (20, 20, 20)), c.oval(22, 24 + j * 28, 2, 2, (20, 20, 20))) for j in range(2)]; c.oval(22, 33, 1.6, 1.6, (170, 170, 166))
c = cell('switch', 44, 66, (238, 236, 226), 70, .5); c.box(17, 20, 10, 26, (226, 224, 214), 60, .2, 1); c.box(18, 22, 8, 12, (250, 248, 240), 50, 2.6, 1)
c = cell('keypad', 44, 66, (120, 124, 126), 80, .4); [c.oval(11 + i * 11, 14 + j * 12, 4, 4, (200, 202, 200), 60, 1.6) for i in range(3) for j in range(4)]
c = cell('clock', 92, 92, (246, 246, 242), 40, 0); c.oval(46, 46, 45, 45, (30, 32, 33), 60, 1.2); c.oval(46, 46, 41, 41, (248, 248, 244), 30, .2); [c.text(46 + 33 * math.sin(k * math.pi / 6), 46 - 33 * math.cos(k * math.pi / 6), str(k), 9, f='Poppins-Medium.ttf') for k in range(1, 13)]; c.line([(46, 46), (46 + 18 * math.sin(4.45), 46 - 18 * math.cos(4.45))], INK, 3); c.line([(46, 46), (46 + 30 * math.sin(5.13), 46 - 30 * math.cos(5.13))], INK, 2); c.oval(46, 46, 3, 3, (190, 40, 36))
c = cell('dial', 110, 110, (244, 243, 236), 30, 0); c.oval(55, 55, 53, 53, (190, 192, 192), 50, 1.4); c.oval(55, 55, 48, 48, (250, 249, 243), 20, .2); [c.line([(55 + 44 * math.sin(a), 55 - 44 * math.cos(a)), (55 + (34 if k % 5 == 0 else 39) * math.sin(a), 55 - (34 if k % 5 == 0 else 39) * math.cos(a))], INK, 1.6 if k % 5 == 0 else .8) for k in range(50) for a in [k / 50 * 2 * math.pi]]; [c.text(55 + 26 * math.sin(k / 10 * 2 * math.pi), 55 - 26 * math.cos(k / 10 * 2 * math.pi), str(k * 2), 8) for k in range(10)]; c.line([(55, 55), (55, 14)], (190, 40, 34), 2); c.oval(55, 55, 4, 4, INK); c.text(55, 72, 'LB', 7)
c = cell('warn', 150, 104, (246, 200, 40), 90); c.box(4, 4, 142, 96, (20, 20, 20)); c.box(6, 6, 138, 92, (246, 200, 40)); c.box(6, 6, 138, 26, (20, 20, 20)); c.text(80, 20, 'WARNING', 18, (246, 200, 40)); c.text(75, 54, 'CRUSH HAZARD\nKeep hands clear', 11, (20, 20, 20)); c.text(75, 82, 'Lock out power before\nremoving a bale', 7, (20, 20, 20), 'Poppins-Medium.ttf')
c = cell('heater', 96, 140, (248, 246, 238), 80); c.box(0, 0, 96, 24, TEAL); c.text(48, 12, 'WARM&CO 50', 11, OFF); c.box(8, 32, 80, 38, (244, 214, 70)); c.text(48, 51, 'ENERGY\nGUIDE', 12); [c.line([(8, 80 + i * 6), (86 - i % 3 * 12, 80 + i * 6)], (120, 120, 118), .8) for i in range(9)]
c = cell('hazard', 200, 40, (240, 190, 30), 100); [D.polygon([(c.x + (i * 40 + a) * S, c.y + b * S) for a, b in ((0, 40), (20, 40), (40, 0), (20, 0))], fill=(24, 24, 24)) for i in range(-1, 5)]
D.rectangle([c.x + 200 * S + 4, c.y, c.x + 200 * S + 80, c.y + 40 * S], fill=(128, 128, 126))
c = cell('wet', 92, 170, (240, 196, 30), 90, 0); c.text(46, 30, 'CAUTION', 14, (20, 20, 20)); D.polygon([(c.x + a * S, c.y + b * S) for a, b in ((46, 44), (76, 96), (16, 96))], fill=(20, 20, 20)); D.polygon([(c.x + a * S, c.y + b * S) for a, b in ((46, 52), (69, 92), (23, 92))], fill=(240, 196, 30)); c.text(46, 79, '!', 28, (20, 20, 20)); c.text(46, 122, 'WET\nFLOOR', 18, (20, 20, 20))
notes = [('NO WATER\nNO ICE\nsorry!', 27), ('LIMIT 2\nper family', 28), ('CASH ONLY\nsystem down', 22), ('CLOSED\ngo home\nstay safe', 24), ('Freezers OFF\nDO NOT OPEN', 21), ('OUT OF\nORDER', 30), ('Batteries\nSOLD OUT', 26), ('BACK FRIDAY?', 21)]
for i, (t, z) in enumerate(notes): c = cell('note%d' % i, 150, 110, (243, 241, 233) if i % 3 else (250, 232, 140), 205, 0); c.text(75, 57, t, z, (24, 26, 34) if i % 2 else (150, 26, 24), marker); c.box(0, 0, 26, 12, (214, 200, 160)); c.box(124, 0, 26, 12, (214, 200, 160)); [c.line([(random.randint(0, 150), 0), (random.randint(0, 150), 110)], (232, 230, 221) if i % 3 else (240, 222, 130), 1, .5) for _ in range(2)]
for i, (t, u, k) in enumerate([('Lift with\nyour legs', 'SAFETY FIRST', (236, 120, 50)), ('See it?\nSort it.', 'ROTTING PRODUCE GOES OUT DAILY', (70, 140, 90)), ('A happy\nstore', 'holloway team', TEAL)]): c = cell('poster%d' % i, 128, 180, k, 70); c.box(7, 7, 114, 166, tuple(min(255, int(v * 1.12 + 10)) for v in k)); c.oval(64, 60, 34, 34, OFF); [c.oval(64 + 20 * math.cos(a), 60 + 20 * math.sin(a), 9, 9, k) for a in (0, 2.1, 4.2)]; c.text(64, 124, t, 19, OFF); c.text(64, 160, u, 5.6, OFF)
c = cell('mesh', 60, 60, (70, 72, 74), 90); [c.line([(i * 6, 0), (i * 6, 60)], (170, 172, 172), 1.4, .8) for i in range(11)]; [c.line([(0, i * 6), (60, i * 6)], (170, 172, 172), 1.4, .8) for i in range(11)]
c = cell('speaker', 60, 60, (228, 228, 222), 120); [c.oval(3 + i * 4.5, 3 + j * 4.5, 1.1, 1.1, (70, 70, 68), None, -1) for i in range(13) for j in range(13)]
c = cell('towel', 80, 110, (206, 208, 208), 60, 0); c.box(6, 8, 68, 74, (222, 224, 224), 45, 1, 6); c.box(14, 88, 52, 8, (24, 24, 24), 90, -1, 3); c.box(20, 92, 40, 16, (240, 236, 226), 210, .3); c.text(40, 30, 'towels', 9, TEAL)
c = cell('dockwin', 90, 60, (196, 206, 212), 10); c.box(0, 0, 90, 60, (170, 184, 192))
c = cell('plate', 100, 40, (222, 224, 224), 50); c.box(2, 2, 96, 36, (236, 238, 238), 50, .3, 3); c.text(50, 21, 'HLW 207', 19, (30, 70, 110))
'''
exec(BODY); pack(); dry[0] = False; random.seed(5); A.paste((128, 128, 126), (0, 0, N * S, N * S)); H.paste(0., (0, 0, N * S, N * S)); G.paste(130, (0, 0, N * S, N * S)); exec(BODY)
a = np.asarray(A.resize((N, N), Image.LANCZOS), np.float32) / 255; h = np.asarray(H.resize((N, N), Image.BOX), np.float32); g = np.asarray(G.resize((N, N), Image.BOX), np.float32) / 255; rng = np.random.default_rng(1); w = nd.gaussian_filter(rng.standard_normal((N, N)), 6); w /= w.std(); a *= (1 + .018 * w)[..., None]
gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * .35; gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * .35; l = np.sqrt(gx * gx + gy * gy + 1); n = np.stack([-gx / l * .5 + .5, gy / l * .5 + .5, np.clip(g + .02 * w, .03, 1)], -1)
Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).save(OUT + '/a_13.png'); Image.fromarray((np.clip(n, 0, 1) * 255).astype(np.uint8)).save(OUT + '/n_13.png'); json.dump(rects, open(OUT + '/trim.json', 'w'))
