"""What is printed or engraved on the detector: the needle's scale, the degrees round the glass, the maker's plate.
python3 _ghosts/bake/plates.py OUT.png   ->   one picture, 2048 by 2048, that device.py lays on the metal before it bakes the surfaces.
Typefaces: Limelight, IM Fell DW Pica, Josefin Sans (SIL Open Font License), installed where fontconfig finds them."""
import math, sys
import cairocffi as cairo
W = 2048; S = cairo.ImageSurface(cairo.FORMAT_ARGB32, W, W); c = cairo.Context(S); PI = math.pi
def font(n, z, it=False): c.select_font_face(n, cairo.FONT_SLANT_ITALIC if it else cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_NORMAL); c.set_font_size(z)
def text(t, x, y, z, n='Josefin Sans Thin', col=(.07, .05, .04), space=0, it=False):
    font(n, z, it); w = sum(c.text_extents(q)[4] + space for q in t) - space; c.set_source_rgb(*col); px = x - w / 2
    for q in t: c.move_to(px, y); c.show_text(q); px += c.text_extents(q)[4] + space
def around(t, x, y, r, a0, z, n, col, space=0, inside=False):
    """letters along an arc; a0 is the middle, clockwise from the top"""
    font(n, z); ws = [c.text_extents(q)[4] + space for q in t]; tot = sum(ws); a = a0 - (-1 if inside else 1) * tot / r / 2; c.set_source_rgb(*col)
    for q, w in zip(t, ws):
        d = (-1 if inside else 1) * w / r / 2; a += d; c.save(); c.translate(x + r * math.sin(a), y - r * math.cos(a)); c.rotate(a + (PI if inside else 0)); c.move_to(-c.text_extents(q)[4] / 2, z * .36 if inside else 0); c.show_text(q); c.restore(); a += d
c.set_source_rgb(.5, .5, .5); c.paint()

# 1. the needle's scale, 0..1024 by 0..768: aged ivory, black scale, the last third in red. The needle turns about (512, 700)
g = cairo.RadialGradient(512, 420, 60, 512, 420, 700); g.add_color_stop_rgb(0, .95, .90, .76); g.add_color_stop_rgb(.62, .90, .83, .66); g.add_color_stop_rgb(1, .66, .55, .37); c.set_source(g); c.rectangle(0, 0, 1024, 768); c.fill()
cx, cy, R = 512, 690, 478; ink = (.09, .06, .05); red = (.62, .09, .06); A = lambda v: math.radians(-60 + 120 * v / 10)
c.new_path(); c.set_line_width(26); c.set_source_rgb(*red); c.arc(cx, cy, R - 34, A(7) - PI / 2, A(10) - PI / 2); c.stroke()
c.new_path(); c.set_line_width(5); c.set_source_rgb(*ink); c.arc(cx, cy, R, A(0) - PI / 2, A(10) - PI / 2); c.stroke(); c.set_line_width(3); c.arc(cx, cy, R - 54, A(0) - PI / 2, A(10) - PI / 2); c.stroke()
for i in range(101):
    a = A(i / 10); big, mid = i % 10 == 0, i % 5 == 0; r1 = R + (0 if big else 0); r2 = R - (54 if big else 34 if mid else 20); c.set_line_width(7 if big else 4 if mid else 2.4); c.set_source_rgb(*ink); c.move_to(cx + r1 * math.sin(a), cy - r1 * math.cos(a)); c.line_to(cx + r2 * math.sin(a), cy - r2 * math.cos(a)); c.stroke()
for i in range(0, 11, 2): a = A(i); c.save(); c.translate(cx + (R + 16) * math.sin(a), cy - (R + 16) * math.cos(a)); c.rotate(a); text(str(i), 0, 0, 62, 'Limelight', red if i > 7 else ink); c.restore()
for t, v in (('QUIET', 1.5), ('STIRRING', 4.6), ('HERE', 8.5)): around(t, cx, cy, R - 112, A(v), 47, 'Josefin Sans Thin', red if v > 7 else ink, 5)
text('PRESENCE', cx, 500, 66, 'Limelight', ink, 7); text('Wick & Sons', cx, 560, 42, 'IM FELL DW Pica', (.25, .17, .11), 1, True)
c.set_source_rgb(*ink); c.set_line_width(4); c.move_to(400, 590); c.line_to(624, 590); c.stroke()

# 2. the face of the ring, 1024..2048 by 0..1024, seen from the user: degrees and the points of the compass, cut into the brass
ox, oy = 1536, 512; k = 500 / 8.2       # 8.2 cm is the outer rim
c.set_source_rgb(1, 1, 1); c.rectangle(1024, 0, 1024, 1024); c.fill()
for i in range(180):
    a = math.radians(i * 2); d = i * 2
    if 116 <= d <= 244:                 # the lower part, where no lamps sit
        big, mid = d % 30 == 0, d % 10 == 0; r1, r2 = 7.86 * k, (7.44 if big else 7.58 if mid else 7.70) * k; c.set_line_width(4.6 if big else 3 if mid else 2); c.set_source_rgb(0, 0, 0); c.move_to(ox + r1 * math.sin(a), oy - r1 * math.cos(a)); c.line_to(ox + r2 * math.sin(a), oy - r2 * math.cos(a)); c.stroke()
for d in (120, 150, 180, 210, 240): around(str(d), ox, oy, 7.16 * k, math.radians(d), 27, 'Josefin Sans Thin', (0, 0, 0), 2, True)
for r in (6.80, 7.96):
    c.new_path(); c.set_line_width(3); c.set_source_rgb(.1, .1, .1); c.arc(ox, oy, r * k, 0, 2 * PI); c.stroke()

# 3. the maker's plate, 0..1024 by 800..1100
c.set_source_rgb(1, 1, 1); c.rectangle(0, 800, 1024, 300); c.fill(); c.set_source_rgb(0, 0, 0); c.set_line_width(7); c.rectangle(18, 818, 988, 264); c.stroke(); c.set_line_width(3); c.rectangle(34, 834, 956, 232); c.stroke()
text('SPIRIT  LANTERN', 512, 925, 84, 'Limelight', (0, 0, 0), 5); text('No. 7', 512, 985, 50, 'IM FELL DW Pica', (0, 0, 0), 2, True); text('WICK & SONS   LAMPS AND INSTRUMENTS   1891', 512, 1040, 31, 'Josefin Sans Thin', (0, 0, 0), 3.5)

# 4. small words beside the parts, 1024..2048 by 1100..1300, black on white
c.set_source_rgb(1, 1, 1); c.rectangle(1024, 1100, 1024, 400); c.fill()
for i, t in enumerate(('DEGREES', 'TUNE', 'VOICE', 'LAMP')): text(t, 1024 + 256 * (i % 4) + 128, 1170, 44, 'Josefin Sans Thin', (0, 0, 0), 6)
S.write_to_png(sys.argv[1]); print('plates', sys.argv[1])
