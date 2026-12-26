"""The practice house: three rooms for a screen, for a headset on a PC, and for the tests. In a Quest the player's own house takes its place.
python3 _ghosts/bake/house.py WORK [look|bake] [size]   ->   ../../ghosts/data/house.bin, house.json, house.jpg (its light is in the picture)
Metres; x to the right, y ahead (that is -z in the page), z up. The player starts at the origin and looks along +y."""
import json, math, pathlib, sys
import bpy, bmesh
import numpy as np
from mathutils import Vector, Matrix
WORK = pathlib.Path(sys.argv[1]); MODE = sys.argv[2] if len(sys.argv) > 2 else 'look'; SIZE = int(sys.argv[3]) if len(sys.argv) > 3 else 2048; OUT = pathlib.Path(__file__).resolve().parents[2] / 'ghosts' / 'data'; rad = math.radians; TAU = 2 * math.pi
bpy.ops.wm.read_factory_settings(use_empty=True); SC = bpy.context.scene; COL = SC.collection; OBJ = []; BOX = []; PLANES = []; H = 2.6; R = np.random.default_rng(4)

MATS = {}
def material(name, make, glow=0.):
    m = bpy.data.materials.new(name); m.use_nodes = True; T = m.node_tree; T.nodes.clear(); L = T.links.new
    def N(kind, **k):
        n = T.nodes.new('ShaderNode' + kind)
        for a, b in k.items(): setattr(n, a, b)
        return n
    P = N('NewGeometry').outputs['Position']; is_ = lambda v: hasattr(v, 'links')
    def ma(op, a, b=0., c=0.):
        n = N('Math', operation=op)
        for i, v in enumerate((a, b, c)): L(v, n.inputs[i]) if is_(v) else setattr(n.inputs[i], 'default_value', v)
        return n.outputs[0]
    def mix(f, a, b):
        n = N('Mix', data_type='RGBA'); L(f, n.inputs[0]) if is_(f) else setattr(n.inputs[0], 'default_value', f)
        for i, v in ((6, a), (7, b)): L(v, n.inputs[i]) if is_(v) else setattr(n.inputs[i], 'default_value', (*v, 1))
        return n.outputs[2]
    def noise(sc, stretch=(1, 1, 1), det=5): v = N('VectorMath', operation='MULTIPLY'); L(P, v.inputs[0]); v.inputs[1].default_value = stretch; n = N('TexNoise'); n.inputs['Scale'].default_value = sc; n.inputs['Detail'].default_value = det; L(v.outputs[0], n.inputs['Vector']); return n.outputs[0]
    def ramp(x, a, b): n = N('MapRange', interpolation_type='SMOOTHSTEP'); L(x, n.inputs[0]); n.inputs[1].default_value = a; n.inputs[2].default_value = b; return n.outputs[0]
    s = N('SeparateXYZ'); L(P, s.inputs[0]); c = make(dict(ma=ma, mix=mix, noise=noise, ramp=ramp, x=s.outputs[0], y=s.outputs[1], z=s.outputs[2])) if callable(make) else make; b = N('BsdfDiffuse'); o = N('OutputMaterial')
    if glow: b = N('Emission'); b.inputs[1].default_value = glow
    L(c, b.inputs[0]) if is_(c) else setattr(b.inputs[0], 'default_value', (*c, 1)); L(b.outputs[0], o.inputs[0]); MATS[name] = m
def boards(g):
    """floor boards of 11 cm, each with a tint of its own"""
    i = g['ma']('FLOOR', g['ma']('DIVIDE', g['x'], .11)); t = g['ma']('FRACT', g['ma']('MULTIPLY', g['ma']('SINE', g['ma']('MULTIPLY', i, 12.9898)), 43758.5)); e = g['ma']('PINGPONG', g['ma']('DIVIDE', g['x'], .11), .5); w = g['noise'](7, (9, .7, 1)); c = g['mix'](g['ramp'](w, .3, .7), (.23, .115, .052), (.36, .195, .095)); c = g['mix'](g['ma']('MULTIPLY', t, .45), c, (.17, .085, .040)); return g['mix'](g['ramp'](e, .0, .03), (.05, .025, .012), c)
def paper(a, b, step):
    """wallpaper: a soft stripe"""
    return lambda g: g['mix'](g['ma']('MULTIPLY', g['ramp'](g['noise'](2.2), .3, .7), .16), g['mix'](g['ramp'](g['ma']('SINE', g['ma']('MULTIPLY', g['ma']('ADD', g['x'], g['y']), TAU / step)), -.15, .15), a, b), tuple(q * .55 for q in a))
def cloth(c, d, sc=60): return lambda g: g['mix'](g['ramp'](g['noise'](sc, det=2), .35, .65), c, d)
def grain(c, d): return lambda g: g['mix'](g['ramp'](g['noise'](5, (1.2, 1.2, 9)), .3, .7), c, d)
def rug(g):
    q = g['ma']('SINE', g['ma']('MULTIPLY', g['ma']('ADD', g['ma']('ABSOLUTE', g['x']), g['ma']('ABSOLUTE', g['ma']('ADD', g['y'], -.1))), 44.)); return g['mix'](g['ramp'](q, -.1, .1), g['mix'](g['ramp'](g['noise'](90, det=2), .3, .7), (.20, .045, .040), (.27, .065, .055)), (.215, .085, .062))
for n, f in dict(floor=boards, wallA=paper((.31, .37, .33), (.27, .335, .295), .16), wallB=paper((.47, .40, .30), (.43, .365, .27), .2), wallC=paper((.27, .32, .42), (.235, .285, .385), .14), white=(.62, .59, .53), trim=(.56, .53, .47), rug=rug, sofa=cloth((.10, .165, .185), (.15, .22, .24)), pillow=cloth((.52, .27, .10), (.62, .35, .15)), oak=grain((.21, .105, .045), (.33, .18, .085)), dark=grain((.055, .030, .018), (.10, .055, .032)), metal=(.10, .095, .09), sheet=cloth((.60, .57, .52), (.68, .65, .60)), quilt=cloth((.24, .11, .15), (.32, .16, .20), 30), green=(.045, .11, .035), pot=(.36, .15, .075), black=(.012, .012, .014)).items(): material(n, f)
for i, c in enumerate(((.34, .07, .05), (.07, .15, .24), (.44, .32, .10), (.10, .21, .12), (.46, .42, .34), (.16, .07, .18))): material(f'book{i}', c)
material('shade', (1., .66, .36), 3.4); material('bulb', (1., .72, .42), 9.); material('sky', lambda g: g['mix'](g['ramp'](g['z'], .6, 2.3), (.20, .15, .24), (.025, .045, .115)), 1.)

def put(name, V, F, mat, soft=0., smooth=True):
    m = bpy.data.meshes.new(name); m.from_pydata([tuple(v) for v in V], [], F); bm = bmesh.new(); bm.from_mesh(m); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if soft: bmesh.ops.bevel(bm, geom=list(bm.edges), offset=soft, segments=3 if soft > .02 else 1, profile=.6, affect='EDGES', clamp_overlap=True)
    bm.to_mesh(m); bm.free()
    if smooth: m.shade_smooth(); m.set_sharp_from_angle(angle=rad(38))
    o = bpy.data.objects.new(name, m); COL.objects.link(o); m.materials.append(MATS[mat]); OBJ.append(o); return o
def box(x0, x1, y0, y1, z0, z1, mat, soft=.006, solid=False, label=None, turn=0.):
    c = Vector(((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)); h = Vector((x1 - x0, y1 - y0, z1 - z0)) / 2; M = Matrix.Rotation(turn, 3, 'Z'); V = [c + M @ Vector((sx * h.x, sy * h.y, sz * h.z)) for sx in (-1, 1) for sy in (-1, 1) for sz in (-1, 1)]; F = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
    if solid: BOX.append([x0, x1, z0, z1, -y1, -y0, label or ''])
    return put('box', V, F, mat, soft)
def turned(prof, at, mat, seg=28):
    V = [Vector(at) + Vector((r * math.cos(TAU * i / seg), r * math.sin(TAU * i / seg), h)) for i in range(seg) for r, h in prof]; n = len(prof); F = [(i * n + j, i * n + j + 1, ((i + 1) % seg) * n + j + 1, ((i + 1) % seg) * n + j) for i in range(seg) for j in range(n - 1)]; return put('turned', V, F, mat)
def plane(label, c, n, w, h):
    """what a scanned room would tell the page: a flat piece, its middle, the way it looks, how large. Page axes"""
    PLANES.append(dict(label=label, c=[c[0], c[2], -c[1]], n=[n[0], n[2], -n[1]], w=w, h=h))
def wall(a, b, y0, side, mat, holes=(), t=.12):
    """from a to b along x (side 'x', at y0) or along y (side 'y', at x0), with openings (from, to, bottom, top)"""
    cuts = sorted(holes); at = a
    def piece(p, q, z0, z1): (box(p, q, y0 - t / 2, y0 + t / 2, z0, z1, mat, 0, True, 'wall') if side == 'x' else box(y0 - t / 2, y0 + t / 2, p, q, z0, z1, mat, 0, True, 'wall')) if q - p > .001 and z1 - z0 > .001 else None
    for h0, h1, z0, z1 in cuts: piece(at, h0, 0, H); piece(h0, h1, 0, z0); piece(h0, h1, z1, H); at = h1
    piece(at, b, 0, H)

def room(x0, x1, y0, y1, mats, doors=(), windows=()):
    """floor, ceiling, trim and what the scan would say. doors and windows: (side, from, to, bottom, top)"""
    box(x0, x1, y0, y1, -.06, 0, 'floor', 0); box(x0, x1, y0, y1, H, H + .05, 'white', 0); plane('floor', ((x0 + x1) / 2, (y0 + y1) / 2, 0), (0, 0, 1), x1 - x0, y1 - y0); plane('ceiling', ((x0 + x1) / 2, (y0 + y1) / 2, H), (0, 0, -1), x1 - x0, y1 - y0)
    for s, c, n, w in (('N', ((x0 + x1) / 2, y1), (0, -1, 0), x1 - x0), ('S', ((x0 + x1) / 2, y0), (0, 1, 0), x1 - x0), ('W', (x0, (y0 + y1) / 2), (1, 0, 0), y1 - y0), ('E', (x1, (y0 + y1) / 2), (-1, 0, 0), y1 - y0)):
        plane('wall', (*c, H / 2), n, w, H); own = [d for d in doors if d[0] == s]; a, b = (x0, x1) if s in 'NS' else (y0, y1); at = a
        for _, p, q, *_ in sorted(own) + [(s, b, b, 0, 0)]:
            if p - at > .02: k = .02; (box(at, p, c[1] - (k if s == 'N' else 0), c[1] + (k if s == 'S' else 0), 0, .11, 'trim', .004) if s in 'NS' else box(c[0] - (k if s == 'E' else 0), c[0] + (k if s == 'W' else 0), at, p, 0, .11, 'trim', .004))
            at = q
        for kind, L in (('door', own), ('window', [w_ for w_ in windows if w_[0] == s])):
            for _, p, q, z0, z1 in L:
                m = (p + q) / 2; e = (m, c[1], (z0 + z1) / 2) if s in 'NS' else (c[0], m, (z0 + z1) / 2); plane(kind, e, n, q - p, z1 - z0); f = .055; o = .025
                for u0, u1, v0, v1 in ((p - f, p, z0 - (f if z0 else 0), z1 + f), (q, q + f, z0 - (f if z0 else 0), z1 + f), (p, q, z1, z1 + f)) + (((p - .09, q + .09, z0 - .05, z0),) if z0 else ()):
                    d = -1 if s in 'NE' else 1; k = sorted((c[1] if s in 'NS' else c[0], (c[1] if s in 'NS' else c[0]) + d * (o + (.05 if v1 == z0 else 0)))); box(u0, u1, *k, v0, v1, 'trim', .005) if s in 'NS' else box(*k, u0, u1, v0, v1, 'trim', .005)
def window(x0, x1, z0, z1, y, side):
    """dusk behind the panes"""
    d = .05 if side in 'NE' else -.05; bars = [(x0, x1, (z0 + z1) / 2 - .015, (z0 + z1) / 2 + .015), ((x0 + x1) / 2 - .015, (x0 + x1) / 2 + .015, z0, z1)]
    if side in 'NS': put('sky', [(x0, y + d, z0), (x1, y + d, z0), (x1, y + d, z1), (x0, y + d, z1)], [(0, 1, 2, 3)], 'sky', 0, False); [box(a, b, y - .015, y + .015, c, e, 'trim', 0) for a, b, c, e in bars]
    else: put('sky', [(y + d, x0, z0), (y + d, x1, z0), (y + d, x1, z1), (y + d, x0, z1)], [(0, 1, 2, 3)], 'sky', 0, False); [box(y - .015, y + .015, a, b, c, e, 'trim', 0) for a, b, c, e in bars]

LX0, LX1, LY0, LY1 = -2.7, 2.6, -2.3, 2.7; HX0, HX1, HY0, HY1 = 2.72, 6.3, -.7, .7; BX0, BX1, BY0, BY1 = 6.42, 10.4, -2.2, 2.0
def build():
    dl = ('E', -.45, .45, 0, 2.06); wl = ('N', -1.5, .3, .85, 2.15); db = ('E', -.45, .45, 0, 2.06); wb = ('E', -.7, .7, .85, 2.1)
    room(LX0, LX1, LY0, LY1, 'wallA', [dl], [wl]); room(HX0, HX1, HY0, HY1, 'wallB', [('W', -.45, .45, 0, 2.06), db]); room(BX0, BX1, BY0, BY1, 'wallC', [('W', -.45, .45, 0, 2.06)], [wb])
    t = .06; wall(LX0 - .12, LX1 + t, LY1 + t, 'x', 'wallA', [(-1.5, .3, .85, 2.15)]); wall(LX0 - .12, LX1 + t, LY0 - t, 'x', 'wallA'); wall(LY0 - .12, LY1 + .12, LX0 - t, 'y', 'wallA')
    # a wall between two rooms has a skin of its own on either side
    for x, m, a, b in ((LX1 + .03, 'wallA', LY0, LY1), (HX0 - .03, 'wallB', HY0, HY1), (HX1 + .03, 'wallB', HY0, HY1), (BX0 - .03, 'wallC', BY0, BY1)): wall(a, b, x, 'y', m, [(-.45, .45, 0, 2.06)], .06)
    wall(HX0 - .06, HX1 + .06, HY0 - t, 'x', 'wallB'); wall(HX0 - .06, HX1 + .06, HY1 + t, 'x', 'wallB'); wall(BX0 - .06, BX1 + .12, BY0 - t, 'x', 'wallC'); wall(BX0 - .06, BX1 + .12, BY1 + t, 'x', 'wallC'); wall(BY0 - .12, BY1 + .12, BX1 + t, 'y', 'wallC', [(-.7, .7, .85, 2.1)])
    window(-1.5, .3, .85, 2.15, LY1 + .05, 'N'); window(-.7, .7, .85, 2.1, BX1 + .05, 'E')
    # the living room
    box(-1.55, 1.25, -1.35, 1.35, .0, .012, 'rug', .003)
    def sofa(x, y, w):      # against the west wall, looks east
        box(x, x + .90, y - w / 2, y + w / 2, .10, .40, 'sofa', .05); box(x, x + .24, y - w / 2, y + w / 2, .30, .84, 'sofa', .07); [box(x, x + .88, y + s * (w / 2 - .1) - .11, y + s * (w / 2 - .1) + .11, .12, .62, 'sofa', .06) for s in (-1, 1)]; n = 2; k = (w - .44) / n
        for i in range(n): c = y - (w - .44) / 2 + k * (i + .5); box(x + .2, x + .92, c - k / 2 + .01, c + k / 2 - .01, .38, .54, 'sofa', .05); box(x + .18, x + .40, c - k / 2 + .03, c + k / 2 - .03, .50, .86, 'sofa', .08)
        box(x + .36, x + .52, y - .74, y - .32, .54, .92, 'pillow', .07, turn=.25); [box(x + a, x + a + .06, y + b, y + b + .06, 0, .1, 'dark', .004) for a in (.06, .78) for b in (-w / 2 + .08, w / 2 - .14)]; BOX.append([x, x + .92, 0, .54, -(y + w / 2), -(y - w / 2), 'couch']); plane('couch', (x + .5, y, .54), (0, 0, 1), .8, w)
    sofa(LX0 + .04, -.55, 1.95)
    box(-.62, .52, -.02, .58, .36, .41, 'oak', .01); [box(a, a + .05, b, b + .05, 0, .36, 'oak', .004) for a in (-.58, .43) for b in (.02, .49)]; box(-.55, .45, .05, .51, .12, .145, 'oak', .004); BOX.append([-.62, .52, 0, .41, -.58, .02, 'table']); plane('table', (-.05, .28, .41), (0, 0, 1), 1.14, .6)
    turned([(0, 0), (.05, 0), (.075, .05), (.078, .1), (.066, .105), (.06, .02), (0, .018)], (-.30, .30, .41), 'pot'); box(.08, .32, .2, .38, .41, .435, 'book1', .003, turn=.2); box(.10, .31, .21, .37, .435, .455, 'book2', .003, turn=-.05)
    def shelf(x0, x1, y0, y1, h, n):
        for a in (x0, x1 - .03): box(a, a + .03, y0, y1, 0, h, 'dark', .003)
        box(x0, x1, y1 - .015, y1, 0, h, 'dark', 0)
        for i in range(n + 1):
            z = .06 + (h - .09) * i / n; box(x0 + .03, x1 - .03, y0, y1 - .015, z, z + .025, 'dark', .002)
            if i == n: break
            x = x0 + .05; lim = x1 - .05 - (R.random() * .28 if i % 2 else .05)
            while x < lim: w = .022 + .03 * R.random(); hh = (h - .09) / n * (.62 + .26 * R.random()); d = .02 + .05 * R.random(); box(x, x + w, y0 + d, y0 + d + .17, z + .025, z + .025 + hh, f'book{R.integers(6)}', .002); x += w + .002
        BOX.append([x0, x1, 0, h, -y1, -y0, 'shelf'])
    shelf(1.05, 2.45, LY1 - .30, LY1 - .005, 1.95, 5)
    # a floor lamp in the corner by the sofa, and a plant
    def lamp(x, y, h): turned([(0, 0), (.14, 0), (.14, .02), (.02, .035), (.012, .05), (.012, h - .1), (0, h - .1)], (x, y, 0), 'metal'); turned([(.20, 0), (.125, .26)], (x, y, h - .14), 'shade'); turned([(0, 0), (.035, .02), (.035, .07), (0, .09)], (x, y, h - .07), 'bulb', 12); BOX.append([x - .14, x + .14, 0, h, -y - .14, -y + .14, 'lamp'])
    lamp(-2.32, 1.25, 1.62)
    turned([(0, 0), (.13, 0), (.17, .30), (.15, .30), (.14, .26), (0, .26)], (-2.25, 2.22, 0), 'pot')
    for i in range(16):
        a = TAU * i / 16 + R.random(); l = .45 + .4 * R.random(); up = .55 + .5 * R.random(); P = [Vector((-2.25, 2.22, .28)) + Vector((math.cos(a) * l * t * t, math.sin(a) * l * t * t, up * (t - .45 * t ** 3) * 1.5)) for t in np.linspace(0, 1, 7)]; s = Vector((-math.sin(a), math.cos(a), 0)); V = []; [V.extend([p + s * .05 * math.sin(math.pi * min(1, t * .92 + .08)), p - s * .05 * math.sin(math.pi * min(1, t * .92 + .08))]) for p, t in zip(P, np.linspace(0, 1, 7))]; put('leaf', V, [(2 * j, 2 * j + 1, 2 * j + 3, 2 * j + 2) for j in range(6)], 'green')
    BOX.append([-2.42, -2.08, 0, .9, -2.39, -2.05, 'plant'])
    # an old cabinet with a clock on the south wall, two pictures
    box(-.75, .75, LY0 + .01, LY0 + .46, .12, .82, 'dark', .008, True, 'shelf'); [box(a, a + .05, LY0 + b, LY0 + b + .05, 0, .12, 'dark', .003) for a in (-.70, .65) for b in (.04, .38)]; [box(a, a + .70, LY0 + .46, LY0 + .475, .17, .77, 'dark', .012) for a in (-.72, .02)]; plane('table', (0, LY0 + .23, .82), (0, 0, 1), 1.5, .45)
    box(-.16, .16, LY0 + .1, LY0 + .28, .82, 1.12, 'oak', .02); turned([(0, 0), (.10, 0), (.10, .012), (0, .012)], (0, 0, 0), 'sheet', 32).matrix_world = Matrix.Translation((0, LY0 + .285, .99)) @ Matrix.Rotation(rad(-90), 4, 'X')
    for x, y, w, h, s in ((-1.55, LY0, .5, .66, 1), (1.6, LY0, .7, .5, 1)): box(x - w / 2, x + w / 2, y, y + .025 * s, 1.55 - h / 2, 1.55 + h / 2, 'dark', .004); box(x - w / 2 + .04, x + w / 2 - .04, y + .025, y + .028, 1.55 - h / 2 + .04, 1.55 + h / 2 - .04, 'white', 0); box(x - w / 2 + .1, x + w / 2 - .1, y + .028, y + .030, 1.55 - h / 2 + .1, 1.55 + h / 2 - .1, 'book1' if x < 0 else 'book3', 0); plane('wall art', (x, y, 1.55), (0, 1, 0), w, h)
    # the hall
    box(2.95, 6.1, -.32, .32, 0, .010, 'rug', .003); box(4.0, 4.9, HY1 - .30, HY1 - .01, .74, .78, 'oak', .006, True, 'table'); [box(a, a + .04, HY1 - b, HY1 - b + .04, 0, .74, 'oak', .003) for a in (4.03, 4.83) for b in (.28, .07)]; plane('table', (4.45, HY1 - .155, .78), (0, 0, 1), .9, .29)
    turned([(0, 0), (.07, 0), (.07, .02), (.02, .04), (.02, .24)], (4.62, HY1 - .16, .78), 'metal', 20); turned([(.11, 0), (.07, .15)], (4.62, HY1 - .16, 1.0), 'shade', 24); turned([(0, 0), (.03, .02), (.03, .06), (0, .08)], (4.62, HY1 - .16, 1.03), 'bulb', 12)
    # the bedroom
    x0, x1, y0, y1 = 8.35, 10.36, .35, 1.95; box(x0, x1, y0, y1, .12, .30, 'dark', .01); box(x0 + .02, x1 - .06, y0 + .02, y1 - .02, .28, .52, 'sheet', .05); box(x0 - .02, x1 - .62, y0 - .03, y1 - .04, .34, .56, 'quilt', .05); box(x1 - .05, x1, y0, y1, .12, 1.05, 'dark', .012); [box(x1 - .52, x1 - .12, a, a + .62, .52, .66, 'sheet', .06) for a in (y0 + .12, y0 + .86)]; BOX.append([x0, x1, 0, .56, -y1, -y0, 'bed']); plane('bed', ((x0 + x1) / 2, (y0 + y1) / 2, .56), (0, 0, 1), x1 - x0, y1 - y0)
    box(6.46, 7.62, BY1 - .58, BY1 - .01, .06, 2.05, 'oak', .01, True, 'shelf'); [box(a, a + .55, BY1 - .60, BY1 - .58, .14, 1.98, 'oak', .012) for a in (6.48, 7.05)]
    box(9.86, 10.34, -.28, .2, .0, .52, 'oak', .01, True, 'table'); plane('table', (10.1, -.04, .52), (0, 0, 1), .48, .48); turned([(0, 0), (.08, 0), (.08, .02), (.03, .05), (.045, .14), (.02, .24)], (10.12, -.04, .52), 'pot', 20); turned([(.13, 0), (.08, .17)], (10.12, -.04, .76), 'shade', 24); turned([(0, 0), (.03, .02), (.03, .06), (0, .08)], (10.12, -.04, .79), 'bulb', 12)
    box(7.0, 9.3, BY0 + .2, -.55, 0, .012, 'rug', .003); box(6.9, 7.5, BY0 + .01, BY0 + .42, .40, .44, 'oak', .006, True, 'other'); [box(a, a + .04, BY0 + b, BY0 + b + .04, 0, .40, 'oak', .003) for a in (6.93, 7.43) for b in (.04, .35)]; box(6.92, 7.48, BY0 + .01, BY0 + .05, .44, .92, 'oak', .006)
build(); print('pieces', len(OBJ), 'triangles', sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in OBJ))
def light(at, e, size=.12, col=(1, .70, .42)): l = bpy.data.lights.new('l', 'POINT'); l.energy = e; l.shadow_soft_size = size; l.color = col; o = bpy.data.objects.new('l', l); COL.objects.link(o); o.location = at
light((-2.32, 1.25, 1.55), 92); light((4.62, HY1 - .16, 1.08), 26); light((10.12, -.04, .86), 44); light((0, -.4, 1.75), 22, .9, (.86, .88, 1.)); light((8.4, -.6, 1.75), 14, .9, (.78, .85, 1.))
W = bpy.data.worlds.new('w'); SC.world = W; W.use_nodes = True; W.node_tree.nodes['Background'].inputs[0].default_value = (.10, .12, .20, 1); W.node_tree.nodes['Background'].inputs[1].default_value = .5
SC.render.engine = 'CYCLES'; SC.cycles.max_bounces = 6; SC.view_settings.view_transform = 'Standard'
if MODE == 'look':
    import cv2; pics = []
    for i, (p, q) in enumerate((((1.9, -1.7, 1.6), (-1.2, 1.6, .7)), ((-1.8, 1.9, 1.6), (2.0, -1.0, .8)), ((3.0, -.2, 1.5), (7., .1, 1.1)), ((6.9, -1.6, 1.6), (9.8, 1.0, .7)))):
        C = bpy.data.cameras.new('c'); C.lens = 20; o = bpy.data.objects.new('c', C); COL.objects.link(o); o.location = p; o.rotation_euler = (Vector(q) - Vector(p)).to_track_quat('-Z', 'Y').to_euler(); SC.camera = o; SC.cycles.samples = 24; SC.cycles.use_denoising = True; SC.render.resolution_x, SC.render.resolution_y = 720, 480; SC.render.filepath = str(WORK / f'h{i}.png'); bpy.ops.render.render(write_still=True); pics.append(cv2.imread(str(WORK / f'h{i}.png')))
    cv2.imwrite(str(WORK / 'house.jpg'), np.vstack([np.hstack(pics[:2]), np.hstack(pics[2:])])); sys.exit()

import cv2, xatlas; sys.path.insert(0, str(pathlib.Path(__file__).parent)); from pack import Pack, weld
bpy.ops.object.select_all(action='DESELECT')
for o in OBJ:
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.triangulate(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free(); o.select_set(True)
bpy.context.view_layer.objects.active = OBJ[0]; bpy.ops.object.join(); T = bpy.context.view_layer.objects.active; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); M = T.data; nf = len(M.polygons)
co = np.empty(len(M.vertices) * 3); M.vertices.foreach_get('co', co); co = co.reshape(-1, 3); vi = np.empty(nf * 3, int); M.loops.foreach_get('vertex_index', vi); at = xatlas.Atlas(); at.add_mesh(co.astype(np.float32), vi.reshape(-1, 3).astype(np.uint32)); po = xatlas.PackOptions(); po.resolution = SIZE; po.padding = 4; po.create_image = False; at.generate(xatlas.ChartOptions(), po); _, ix, uv = at[0]; print('atlas', at.width, at.height, 'charts', at.chart_count, 'used %.2f' % at.utilization)
L = M.uv_layers.new(name='atlas'); L.data.foreach_set('uv', uv[ix.ravel()].astype(np.float32).ravel()); M.uv_layers.active = L
im = bpy.data.images.new('b', SIZE, SIZE, float_buffer=True, alpha=False); im.colorspace_settings.name = 'Non-Color'
for m in M.materials: n = m.node_tree.nodes.new('ShaderNodeTexImage'); n.image = im; m.node_tree.nodes.active = n
SC.cycles.samples = 110; SC.cycles.use_denoising = False; bpy.ops.object.bake(type='COMBINED', use_clear=True, margin=6); a = np.empty(SIZE * SIZE * 4, np.float32); im.pixels.foreach_get(a); a = a.reshape(SIZE, SIZE, 4)[::-1, :, :3].copy()
a = cv2.fastNlMeansDenoisingColored(np.round(np.clip(np.where(a <= .0031308, 12.92 * a, 1.055 * np.maximum(a, 1e-9) ** (1 / 2.4) - .055), 0, 1) * 255).astype(np.uint8)[:, :, ::-1], None, 3, 3, 5, 13); OUT.mkdir(exist_ok=True, parents=True); cv2.imwrite(str(OUT / 'house.jpg'), a, [cv2.IMWRITE_JPEG_QUALITY, 86])
nor = np.empty(nf * 9); M.corner_normals.foreach_get('vector', nor); nor = nor.reshape(-1, 3); yup = lambda q: np.stack([q[:, 0], q[:, 2], -q[:, 1]], 1); UV = uv[ix.ravel()]; UV = np.stack([UV[:, 0], 1 - UV[:, 1]], 1); p, n, u, idx = weld(yup(co[vi]), yup(nor), UV); K = Pack(); K.mesh('house', p, n, u, idx); K.save(OUT / 'house', boxes=[[round(float(v), 3) if not isinstance(v, str) else v for v in b] for b in BOX], planes=[{k: ([round(float(x), 3) for x in v] if isinstance(v, list) else v if isinstance(v, str) else round(float(v), 3)) for k, v in q.items()} for q in PLANES], rooms=[[LX0, LX1, -LY1, -LY0], [HX0, HX1, -HY1, -HY0], [BX0, BX1, -BY1, -BY0]]); print((OUT / 'house.jpg').stat().st_size // 1024, 'KB picture')
