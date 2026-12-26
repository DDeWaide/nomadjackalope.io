"""The detector: a spirit lantern of brass, enamel and glass, built and its surfaces baked in Blender.
python3 _ghosts/bake/device.py WORK [look|bake]    (pip install bpy; plates.png from plates.py lies in WORK)
look: a quick photograph, WORK/device.png.  bake: ../../ghosts/data/tool.bin, tool.json and three pictures (colour; shade, gloss and metal; relief).
Measures are centimetres while it is built: x to the right, y away from the user, z up; the controller's ray starts at the origin. The page gets metres, y up, -z ahead."""
import json, math, pathlib, sys
import bpy, bmesh
import numpy as np
from mathutils import Vector, Matrix
WORK = pathlib.Path(sys.argv[1]); MODE = sys.argv[2] if len(sys.argv) > 2 else 'look'; OUT = pathlib.Path(__file__).resolve().parents[2] / 'ghosts' / 'data'; PI = math.pi; TAU = 2 * PI
bpy.ops.wm.read_factory_settings(use_empty=True); SC = bpy.context.scene; COL = SC.collection
RC = Vector((0, 0, 15.4)); META = {}; OBJ = []; rad = math.radians

# ---------- shapes ----------
def put(name, V, F, mat, part='body', angle=32, uv=None, smooth=True):
    m = bpy.data.meshes.new(name); m.from_pydata([tuple(v) for v in V], [], F); m.validate(); m.update()
    bm = bmesh.new(); bm.from_mesh(m); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(m); bm.free()
    if smooth: m.shade_smooth(); m.set_sharp_from_angle(angle=rad(angle))
    o = bpy.data.objects.new(name, m); COL.objects.link(o); m.materials.append(MATS[mat]); o['part'] = part; OBJ.append(o); return o
def basis(axis):
    a = Vector(axis).normalized(); u = a.cross(Vector((0, 0, 1)) if abs(a.z) < .9 else Vector((1, 0, 0))).normalized(); return u, a.cross(u).normalized(), a
def lathe(name, prof, mat, at=(0, 0, 0), axis=(0, 0, 1), seg=48, closed=False, wave=None, **k):
    """turned on a lathe: prof is a list of (radius, height along the axis)"""
    u, v, a = basis(axis); at = Vector(at); V = []; F = []; n = len(prof)
    for i in range(seg):
        t = TAU * i / seg; d = u * math.cos(t) + v * math.sin(t)
        for j, (r, h) in enumerate(prof): V.append(at + d * (r * (1 + (wave(i, j) if wave else 0))) + a * h)
    for i in range(seg):
        for j in range(n if closed else n - 1):
            q = [i * n + j, i * n + (j + 1) % n, ((i + 1) % seg) * n + (j + 1) % n, ((i + 1) % seg) * n + j]; r0, r1 = prof[j][0], prof[(j + 1) % n][0]
            if r0 < 1e-6 and r1 < 1e-6: continue
            F.append(q[:1] + q[1:3] if r0 < 1e-6 else [q[0], q[1], q[3]] if r1 < 1e-6 else q)
    return put(name, V, F, mat, **k)
def rounded(w, h, r, n=6):
    p = []
    for sx, sy, a in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)):
        for i in range(n + 1): t = rad(a + 90 * i / n); p.append((sx * (w / 2 - r) + r * math.cos(t), sy * (h / 2 - r) + r * math.sin(t)))
    return p
def slab(name, w, h, r, d, mat, at, n=6, edge=.06, rings=None, **k):
    """a plate standing up, its face towards the user (-y), rounded corners, a soft edge"""
    at = Vector(at); prof = rings or [(0, 0), (0, -d + edge), (-edge * .3, -d + edge * .3), (-edge, -d)]; V = []; F = []; L = None
    for off, y in prof:
        P = rounded(w + 2 * off, h + 2 * off, max(.01, r + off), n); L = len(P); V += [at + Vector((x, y, z)) for x, z in P]
    for j in range(len(prof) - 1):
        for i in range(L): F.append([j * L + i, j * L + (i + 1) % L, (j + 1) * L + (i + 1) % L, (j + 1) * L + i])
    F.append([(len(prof) - 1) * L + i for i in range(L)]); F.append([i for i in reversed(range(L))]); return put(name, V, F, mat, **k)
def frame(name, w, h, r, wide, d, mat, at, n=8, **k):
    """a bezel: a rounded frame with a hollow middle"""
    at = Vector(at); P = [(0, 0), (0, -d * .7), (-.06, -d * .93), (-.14, -d), (-wide + .10, -d), (-wide + .02, -d * .86), (-wide, -d * .6), (-wide, 0)]; V = []; F = []
    for off, y in P: Q = rounded(w + 2 * off, h + 2 * off, max(.02, r + off), n); L = len(Q); V += [at + Vector((x, y, z)) for x, z in Q]
    for j in range(len(P) - 1):
        for i in range(L): F.append([j * L + i, j * L + (i + 1) % L, (j + 1) * L + (i + 1) % L, (j + 1) * L + i])
    return put(name, V, F, mat, **k)
def spline(P, n=10):
    P = [Vector(p) for p in P]; P = [P[0] * 2 - P[1]] + P + [P[-1] * 2 - P[-2]]; o = []
    for i in range(1, len(P) - 2):
        for s in range(n): t = s / n; a, b, c, d = P[i - 1:i + 3]; o.append(.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return o + [P[-2]]
def tube(name, P, r, mat, seg=8, n=10, caps=True, **k):
    Q = spline(P, n) if n else [Vector(p) for p in P]; V = []; F = []; up = None
    for i, p in enumerate(Q):
        t = (Q[min(i + 1, len(Q) - 1)] - Q[max(i - 1, 0)]).normalized(); up = (up - t * up.dot(t)).normalized() if up else basis(t)[0]; w = t.cross(up); rr = r(i / (len(Q) - 1)) if callable(r) else r
        V += [p + (up * math.cos(TAU * j / seg) + w * math.sin(TAU * j / seg)) * rr for j in range(seg)]
    for i in range(len(Q) - 1):
        for j in range(seg): F.append([i * seg + j, i * seg + (j + 1) % seg, (i + 1) * seg + (j + 1) % seg, (i + 1) * seg + j])
    if caps: F.append(list(reversed(range(seg)))); F.append([(len(Q) - 1) * seg + j for j in range(seg)])
    return put(name, V, F, mat, angle=50, **k)
def torus(name, R, r, mat, at, axis, seg=72, sides=12, **k): return lathe(name, [(R + r * math.cos(TAU * j / sides), r * math.sin(TAU * j / sides)) for j in range(sides)], mat, at=at, axis=axis, seg=seg, closed=True, angle=60, **k)
def screw(at, axis=(0, -1, 0), r=.26, mat='steel', turn=None):
    u, v, a = basis(axis); at = Vector(at); lathe('screw', [(0, .12), (r * .55, .115), (r * .86, .075), (r, 0), (r, -.1)], mat, at=at, axis=axis, seg=16); t = turn if turn is not None else (at.x * 3.1 + at.z * 1.7) % PI; d = u * math.cos(t) + v * math.sin(t); s = v * math.cos(t) - u * math.sin(t); p = at + a * .1201
    V = [p + d * r * x + s * r * .13 * y + a * z for x, y, z in ((-.9, -1, .001), (.9, -1, .001), (.9, 1, .001), (-.9, 1, .001))]; put('slot', V, [[0, 1, 2, 3]], 'dark', smooth=False)

# ---------- what things are made of ----------
MATS = {}
def material(name, make):
    m = bpy.data.materials.new(name); m.use_nodes = True; T = m.node_tree; T.nodes.clear(); N = lambda kind, **k: (lambda n: ([setattr(n, a, b) for a, b in k.items()], n)[1])(T.nodes.new('ShaderNode' + kind)); L = T.links.new
    class S: pass
    s = S(); s.N, s.L, s.T = N, L, T; geo = N('NewGeometry'); obj = N('TexCoord'); s.P = geo.outputs['Position']; s.true = geo.outputs['Normal']; s.uv = obj.outputs['UV']
    def val(x): n = N('Value'); n.outputs[0].default_value = x; return n.outputs[0]
    def rgb(c): n = N('RGB'); n.outputs[0].default_value = (*c, 1); return n.outputs[0]
    def link(a, sock): L(a, sock) if hasattr(a, 'links') else setattr(sock, 'default_value', a)
    def ma(op, a, b=0., c=0., clamp=False): n = N('Math', operation=op, use_clamp=clamp); link(a, n.inputs[0]); link(b, n.inputs[1]); link(c, n.inputs[2]); return n.outputs[0]
    def mix(f, a, b): n = N('Mix', data_type='RGBA'); link(f, n.inputs[0]); [L(x, i) if hasattr(x, 'links') else setattr(i, 'default_value', (*x, 1)) for x, i in ((a, n.inputs[6]), (b, n.inputs[7]))]; return n.outputs[2]
    def mixf(f, a, b): n = N('Mix', data_type='FLOAT'); link(f, n.inputs[0]); link(a, n.inputs[2]); link(b, n.inputs[3]); return n.outputs[0]
    def noise(sc, det=4, rough=.55, vec=None, dist=0.): n = N('TexNoise'); n.inputs['Scale'].default_value = sc; n.inputs['Detail'].default_value = det; n.inputs['Roughness'].default_value = rough; n.inputs['Distortion'].default_value = dist; L(vec or s.P, n.inputs['Vector']); return n.outputs[0]
    def ramp(x, a, b): n = N('MapRange', interpolation_type='SMOOTHSTEP'); link(x, n.inputs[0]); n.inputs[1].default_value = a; n.inputs[2].default_value = b; return n.outputs[0]
    def scale(vec, v): n = N('VectorMath', operation='MULTIPLY'); L(vec, n.inputs[0]); n.inputs[1].default_value = v; return n.outputs[0]
    def sep(vec): n = N('SeparateXYZ'); L(vec, n.inputs[0]); return n.outputs
    def join(x, y, z=0.): n = N('CombineXYZ'); link(x, n.inputs[0]); link(y, n.inputs[1]); link(z, n.inputs[2]); return n.outputs[0]
    def pic(vec, ch=None): n = N('TexImage', image=PLATES, interpolation='Cubic', extension='EXTEND'); L(vec, n.inputs[0]); return n.outputs[0]
    ao = N('AmbientOcclusion', samples=8); ao.inputs['Distance'].default_value = 1.1; bev = N('Bevel', samples=6); bev.inputs['Radius'].default_value = .055; dot = N('VectorMath', operation='DOT_PRODUCT'); L(bev.outputs[0], dot.inputs[0]); L(geo.outputs['Normal'], dot.inputs[1])
    for a, b in dict(val=val, rgb=rgb, ma=ma, mix=mix, mixf=mixf, noise=noise, ramp=ramp, scale=scale, sep=sep, join=join, pic=pic, cav=ao.outputs['AO'], edge=ramp(ma('SUBTRACT', 1., dot.outputs['Value']), .012, .11), bevel=bev.outputs[0]).items(): setattr(s, a, b)
    r = make(s); color, rough, metal, bump = r; ob = N('Bump'); ob.inputs['Strength'].default_value = 1.; ob.inputs['Distance'].default_value = 1.; L(bev.outputs[0], ob.inputs['Normal']); link(bump, ob.inputs['Height'])
    big = N('AmbientOcclusion', samples=12); big.inputs['Distance'].default_value = 7.; shade = ma('POWER', ma('MULTIPLY', big.outputs['AO'], ma('ADD', ma('MULTIPLY', ao.outputs['AO'], .45), .55)), 1.1)
    e1, e2 = N('Emission'), N('Emission'); L(color, e1.inputs[0]) if hasattr(color, 'links') else setattr(e1.inputs[0], 'default_value', (*color, 1)); L(join(shade, rough, metal), e2.inputs[0]); p = N('BsdfPrincipled'); L(color, p.inputs['Base Color']) if hasattr(color, 'links') else setattr(p.inputs['Base Color'], 'default_value', (*color, 1)); link(rough, p.inputs['Roughness']); link(metal, p.inputs['Metallic']); L(ob.outputs[0], p.inputs['Normal']); out = N('OutputMaterial'); L(p.outputs[0], out.inputs[0])
    m['ways'] = [e1.name, e2.name, p.name, out.name]; MATS[name] = m
PLATES = bpy.data.images.load(str(WORK / 'plates.png')); PLATES.colorspace_settings.name = 'sRGB'
def brass(s, warm=1., old=1., extra=None):
    n = s.noise(.55, 5, .6); f = s.noise(3.2, 4, .6); dirt = s.ma('MULTIPLY', s.ramp(s.ma('ADD', s.ma('SUBTRACT', 1., s.cav), s.ma('MULTIPLY', n, .55)), .28, .78), old, clamp=True); c = s.mix(s.ramp(f, .3, .75), (.60 * warm, .375, .125), (.75 * warm, .50, .19)); c = s.mix(dirt, c, (.115, .078, .040)); c = s.mix(s.ma('MULTIPLY', s.ramp(n, .60, .74), .30 * old), c, (.10, .20, .155)); c = s.mix(s.ma('MULTIPLY', s.edge, .75), c, (.96, .74, .36))
    fine = s.noise(26, 3, .7); rough = s.ma('ADD', s.mixf(dirt, .24, .62), s.ma('MULTIPLY', s.ma('SUBTRACT', fine, .5), .16)); rough = s.mixf(s.edge, rough, .2); metal = s.mixf(s.ma('MULTIPLY', dirt, .55), 1., .35); h = s.ma('ADD', s.ma('MULTIPLY', fine, .0035), s.ma('MULTIPLY', f, .008)); return c, rough, metal, h
def face(s):
    """the ring: brass with the degrees cut into it and filled with black"""
    c, r, m, h = brass(s); x, y, z = s.sep(s.P)[:3]; k = 500 / 8.2 / 2048; u = s.ma('ADD', s.ma('MULTIPLY', x, k), 1536 / 2048); v = s.ma('ADD', s.ma('MULTIPLY', s.ma('SUBTRACT', z, RC.z), k), 1 - 512 / 2048); cut = s.ma('SUBTRACT', 1., s.sep(s.pic(s.join(u, v)))[0]); nose = s.ramp(s.ma('MULTIPLY', s.sep(s.true)[1], -1.), .8, .95); cut = s.ma('MULTIPLY', cut, nose)
    return s.mix(cut, c, (.018, .014, .010)), s.mixf(cut, r, .7), s.mixf(cut, m, 0.), s.ma('SUBTRACT', h, s.ma('MULTIPLY', cut, .02))
def enamel(s):
    """black crackle lacquer, rubbed down to the brass where hands have been"""
    n = s.noise(.8, 5, .62); g = s.noise(17, 5, .72); wear = s.ramp(s.ma('ADD', s.edge, s.ma('MULTIPLY', s.ma('SUBTRACT', n, .5), 1.7)), .55, .72); wear = s.ma('MULTIPLY', wear, s.ramp(s.edge, .05, .4)); c = s.mix(s.ramp(g, .35, .7), (.010, .0105, .012), (.030, .031, .034)); c = s.mix(s.ma('MULTIPLY', s.ramp(n, .5, .75), .25), c, (.055, .048, .040)); c = s.mix(wear, c, (.70, .47, .19))
    return c, s.mixf(wear, s.ma('ADD', .40, s.ma('MULTIPLY', g, .22)), .32), wear, s.ma('ADD', s.ma('MULTIPLY', s.ramp(g, .35, .65), .020), s.ma('MULTIPLY', wear, -.012))
def dial(s): return s.mix(s.ma('MULTIPLY', s.ramp(s.noise(1.6, 5, .65), .5, .8), .28), s.pic(s.uv), (.42, .29, .15)), .62, 0., 0.
def plate(s):
    c, r, m, h = brass(s, 1.02, .7); cut = s.ma('SUBTRACT', 1., s.sep(s.pic(s.uv))[0]); return s.mix(cut, c, (.02, .015, .012)), s.mixf(cut, r, .7), s.mixf(cut, m, 0.), s.ma('SUBTRACT', h, s.ma('MULTIPLY', cut, .018))
def wood(s):
    g = s.noise(1.1, 6, .6, s.scale(s.P, (2.6, 2.6, .32)), 1.4); f = s.noise(9, 5, .7, s.scale(s.P, (3.4, 3.4, .22))); c = s.mix(s.ramp(g, .32, .68), (.060, .026, .012), (.175, .082, .036)); c = s.mix(s.ma('MULTIPLY', s.ramp(f, .55, .75), .6), c, (.028, .012, .006)); c = s.mix(s.ma('MULTIPLY', s.edge, .4), c, (.30, .16, .08)); return c, s.ma('ADD', .30, s.ma('MULTIPLY', f, .22)), 0., s.ma('MULTIPLY', f, .010)
def plain(col, rough, metal, grain=.25, scale=6, h=.004): return lambda s: (s.mix(s.ma('MULTIPLY', s.ramp(s.noise(scale, 4, .6), .4, .7), grain), s.mix(s.ma('MULTIPLY', s.edge, .3), col, tuple(min(1, q * 1.7 + .05) for q in col)), tuple(q * .35 for q in col)), rough, metal, s.ma('MULTIPLY', s.noise(scale * 3, 3, .6), h))
def braid(s):
    """cloth-covered wire: two colours wound over each other"""
    x, y, z = s.sep(s.P)[:3]; w = s.ma('SINE', s.ma('MULTIPLY', s.ma('ADD', z, s.ma('MULTIPLY', x, .8)), 34.)); q = s.ramp(w, -.2, .35); return s.mix(q, (.022, .016, .014), (.33, .065, .035)), .85, 0., s.ma('MULTIPLY', q, .02)
def winding(s):
    x, y, z = s.sep(s.P)[:3]; a = s.ma('ARCTAN2', x, s.ma('SUBTRACT', z, META['loop'][2])); w = s.ma('SINE', s.ma('MULTIPLY', a, 176.)); c = s.mix(s.ramp(w, -.9, .1), (.09, .022, .010), (.72, .24, .105)); return c, .34, 1., s.ma('MULTIPLY', w, .022)
META['loop'] = [0, 0, 28.3]
for n, f in dict(brass=brass, face=face, enamel=enamel, dial=dial, plate=plate, wood=wood, braid=braid, winding=winding, steel=plain((.52, .50, .47), .34, 1.), dark=plain((.012, .011, .010), .8, 0.), bake=plain((.085, .026, .014), .24, 0., .3), gray=plain((.10, .098, .095), .46, .8), mica=plain((.52, .47, .38), .35, 0.), leather=plain((.045, .026, .018), .62, 0., .5, 9, .02), copper=plain((.66, .24, .11), .3, 1.), white=plain((.62, .58, .50), .35, 0.)).items(): material(n, f)

# ---------- the thing itself ----------
def build():
    B = 'body'
    # the ring round the glass; the band the fingers would turn is knurled in the metal itself
    P = [(6.42, -.95), (6.42, -1.28), (6.60, -1.52), (6.76, -1.62), (7.94, -1.62), (8.08, -1.52), (8.14, -1.30), (8.14, -.95), (7.90, -.82), (7.90, -.58), (8.16, -.46)]
    Q = [(8.16, .86), (7.90, .98), (7.90, 1.24), (8.12, 1.38), (8.12, 1.86), (7.92, 2.14), (7.45, 2.34), (6.72, 2.34), (6.48, 2.14), (6.42, 1.8)]
    ax = (0, 1, 0); lathe('ringA', P, 'face', at=RC, axis=ax, seg=112); lathe('ringB', Q + [(6.42, -.95)], 'brass', at=RC, axis=ax, seg=112)
    lathe('knurl', [(8.16, -.46), (8.22, -.40), (8.30, -.30), (8.30, .70), (8.22, .80), (8.16, .86)], 'brass', at=RC, axis=ax, seg=300, wave=lambda i, j: (.0085 if i % 3 == 0 else -.0065) if 1 <= j <= 4 else 0, angle=20)
    torus('seat', 6.38, .085, 'dark', RC + Vector((0, -1.0, 0)), ax, seg=80, sides=8)
    META.update(glass=[*RC, 6.40, -1.0])
    # seven sockets for seven small lamps
    META['lamps'] = []
    for i in range(7):
        a = rad(-60 + 20 * i); p = RC + Vector((7.36 * math.sin(a), -1.60, 7.36 * math.cos(a))); lathe('socket', [(.30, -.05), (.33, .10), (.40, .17), (.50, .15), (.55, .05), (.55, -.06)], 'brass', at=p, axis=(0, -1, 0), seg=24); lathe('cup', [(0, -.02), (.32, .02)], 'dark', at=p, axis=(0, -1, 0), seg=20); META['lamps'].append([p.x, p.y - .08, p.z])
    for d in (105, 135, 165, 195, 225, 255): a = rad(d); (d in (105, 255)) and screw(RC + Vector((7.36 * math.sin(a), -1.62, 7.36 * math.cos(a))), r=.24)
    # the enamelled case under it
    slab('case', 14.2, 6.6, 1.05, 4.7, 'enamel', (0, 2.45, 4.35), n=8, edge=.30, rings=[(-.30, 0), (-.09, -.09), (0, -.30), (0, -4.40), (-.09, -4.61), (-.30, -4.70)])
    for y in (-1.72, 1.86): slab('band', 14.36, 6.76, 1.12, .24, 'brass', (0, y + .12, 4.35), n=8, rings=[(-.16, 0), (0, -.02), (0, -.22), (-.16, -.24)])
    for sx in (-1, 1):   # brackets that carry the ring
        tube('arm', [(sx * 5.6, .4, 7.4), (sx * 6.5, .4, 8.5), (sx * 7.15, .4, 9.9), (sx * 7.6, .4, 11.2)], lambda t: .62 - .17 * t, 'brass', seg=12); lathe('foot', [(0, .0), (.95, 0), (.95, .16), (.70, .34), (.62, .42)], 'brass', at=(sx * 5.55, .4, 7.52), seg=24)
    slab('saddle', 7.4, 1.5, .4, 3.1, 'brass', (0, 1.75, 7.72), n=5, edge=.16)
    # the needle's window
    g = Vector((-3.72, -2.25, 5.02)); w, h = 4.86, 3.645
    o = put('dial', [g + Vector((x * w / 2, -.10, z * h / 2)) for x, z in ((-1, -1), (1, -1), (1, 1), (-1, 1))], [[0, 1, 2, 3]], 'dial', smooth=False); planar(o, g, w, h, (0, 0, 1024, 768))
    frame('dialframe', 5.36, 4.12, .62, .32, .52, 'brass', g); lathe('hub', [(0, .30), (.17, .30), (.25, .25), (.27, .16), (.27, 0)], 'brass', at=g + Vector((0, -.12, h / 2 - 690 / 768 * h)), axis=(0, -1, 0), seg=20)
    META['needle'] = [g.x, g.y - .30, g.z + h / 2 - 690 / 768 * h]; META['needleLen'] = 478 / 1024 * w; META['dialglass'] = [g.x, g.y - .46, g.z, w, h]
    for sx in (-1, 1): screw(g + Vector((sx * 2.42, -.50, -1.80)), r=.15)
    # three glowing numerals
    q = Vector((3.86, -2.25, 5.22)); slab('well', 4.7, 3.1, .5, .06, 'dark', q, edge=.02); frame('wellframe', 5.0, 3.42, .60, .30, .52, 'brass', q); META['digits'] = []; META['digitH'] = 1.85
    for i in (-1, 0, 1): p = q + Vector((i * 1.42, -.34, -1.18)); lathe('base', [(0, .0), (.58, 0), (.58, .20), (.50, .30)], 'bake', at=p, seg=20); META['digits'].append([p.x, p.y, p.z + 1.42])
    # the voice's grille between them
    v = Vector((.12, -2.25, 5.35)); lathe('grille', [(0, .10), (.78, .10), (.84, .20), (.98, .22), (1.06, .14), (1.08, 0)], 'brass', at=v, axis=(0, -1, 0), seg=36)
    for ring, n in ((0, 1), (.26, 6), (.52, 12)):
        for i in range(n): t = TAU * i / n + ring; lathe('hole', [(0, 0), (.085, 0)], 'dark', at=v + Vector((ring * math.cos(t), -.105, ring * math.sin(t))), axis=(0, -1, 0), seg=10)
    # the maker's plate, two switches, a jewel
    pl = Vector((0, -2.25, 2.08)); o = slab('maker', 5.3, 1.56, .14, .12, 'plate', pl, edge=.05); planar(o, pl, 5.3, 1.56, (0, 800, 1024, 1100)); [screw(pl + Vector((sx * 2.86, 0, 0)), r=.17) for sx in (-1, 1)]
    for i, x in enumerate((4.35, 5.55)):
        p = Vector((x, -2.25, 2.12)); lathe('nut', [(0, .22), (.24, .22), (.32, .16), (.42, .12), (.42, 0)], 'steel', at=p, axis=(0, -1, 0), seg=6, angle=20); d = Vector((0, -.8, .55 if i else -.55)).normalized(); tube('bat', [p + d * .1, p + d * .55, p + d * 1.0], lambda t: .10 + .07 * t, 'steel', seg=10, n=4)
    META['label'] = [-4.62, -2.27, 2.08, 3.3, .86]
    # tuning knob on the right, paper slot on the left
    k = Vector((7.1, .1, 4.5)); lathe('collar', [(1.25, -.1), (1.25, .18), (1.05, .34), (.5, .36)], 'brass', at=k, axis=(1, 0, 0), seg=36)
    lathe('knob', [(.5, .30), (1.52, .34), (1.62, .46), (1.62, 1.18), (1.50, 1.34), (1.18, 1.42), (1.10, 1.36), (0, 1.36)], 'bake', at=k, axis=(1, 0, 0), seg=108, wave=lambda i, j: (.020 if i % 3 == 0 else -.012) if j in (2, 3) else 0, angle=24, part='knob'); lathe('knobcap', [(0, .05), (.86, .05), (.94, 0)], 'brass', at=k + Vector((1.37, 0, 0)), axis=(1, 0, 0), seg=36, part='knob'); tube('mark', [k + Vector((1.435, 0, .15)), k + Vector((1.435, 0, .82))], .045, 'dark', seg=6, n=2, part='knob'); META['knob'] = [*k]
    s = Vector((-7.1, -.5, 5.0))
    for z in (-1.05, 1.05): slab('lip', .9, .34, .10, 1.0, 'brass', s + Vector((-.28, .5, z)), edge=.05)
    for y in (-.36, .36): slab('jaw', .9, 1.9, .06, .22, 'brass', s + Vector((-.28, y + .11, 0)), edge=.05)
    META['tape'] = [s.x - .6, s.y, s.z, 1.5]
    # the lamp in front
    f = Vector((0, 2.45, 4.4)); lathe('lampA', [(1.5, 0), (1.62, .25), (2.25, .75), (2.42, 1.35), (2.42, 1.75), (2.28, 1.92), (2.12, 1.92), (2.05, 1.7)], 'brass', at=f, axis=(0, 1, 0), seg=48); lathe('mirror', [(2.05, 1.7), (1.7, 1.0), (1.1, .5), (.35, .28), (0, .28)], 'steel', at=f, axis=(0, 1, 0), seg=40); META['lamp'] = [f.x, f.y + 1.75, f.z, 2.08]
    # the jar and its fittings: this is where Wick lives
    z = 23.55; lathe('neck', [(1.5, -.45), (1.5, .1), (1.15, .25), (1.05, .55), (2.0, .72), (2.28, .86), (2.28, 1.12), (2.16, 1.22), (1.98, 1.24), (1.98, 1.02), (0, 1.02)], 'brass', at=(0, 0, z), seg=48); lathe('burner', [(0, .34), (.30, .34), (.42, .22), (.72, .16), (.80, 0)], 'copper', at=(0, 0, z + 1.02), seg=28)
    lathe('cap', [(1.62, -.12), (1.98, -.10), (2.04, .02), (1.90, .16), (1.20, .42), (.62, .62), (.34, .80), (.26, 1.02), (.40, 1.16), (.40, 1.30), (.24, 1.44), (0, 1.48)], 'brass', at=(0, 0, 31.05), seg=40)
    for i in range(4): t = rad(45 + 90 * i); tube('rod', [(1.98 * math.cos(t), 1.98 * math.sin(t), z + 1.05), (1.98 * math.cos(t), 1.98 * math.sin(t), 31.1)], .055, 'brass', seg=6, n=1)
    META['jar'] = [0, 0, z + 1.2, 1.84, 31.0 - z - 1.2]
    # the loop that turns round it
    L = Vector(META['loop']); torus('loop', 4.55, .30, 'winding', L, (0, 1, 0), seg=120, sides=10, part='loop')
    for i in range(6): t = rad(30 + 60 * i); p = L + Vector((4.55 * math.sin(t), 0, 4.55 * math.cos(t))); lathe('clip', [(.30, -.16), (.42, -.14), (.42, .14), (.30, .16)], 'brass', at=p, axis=(math.cos(t), 0, -math.sin(t)), seg=16, part='loop')
    lathe('pivot', [(.2, 0), (.3, .1), (.3, .55), (.18, .7)], 'brass', at=(0, 0, L.z + 4.05), seg=16, part='loop'); lathe('gimbal', [(2.36, -.16), (2.62, -.16), (2.66, 0), (2.62, .16), (2.36, .16)], 'brass', at=(0, 0, z + .98), seg=44, part='loop'); [tube('fork', [(sx * 2.5, 0, z + .98), (sx * 3.0, 0, z + 1.1), (sx * 3.22, 0, L.z - 3.3)], .13, 'brass', seg=8, part='loop') for sx in (-1, 1)]
    # a valve on each shoulder, with its wires
    META['valves'] = []
    for sx in (-1, 1):
        a = rad(47) * sx; p = RC + Vector((8.0 * math.sin(a), .35, 8.0 * math.cos(a))); d = Vector((math.sin(a * .62), 0, math.cos(a * .62))); lathe('shoulder', [(1.25, -.3), (1.28, .25), (1.08, .42), (1.02, .55)], 'brass', at=p, axis=d, seg=30); lathe('valvebase', [(1.02, .5), (1.06, .62), (1.06, 1.65), (.96, 1.78), (0, 1.78)], 'bake', at=p, axis=d, seg=30); b = p + d * 1.78
        lathe('micaA', [(0, 0), (.70, 0), (.70, .05), (0, .05)], 'mica', at=b + d * .55, axis=d, seg=20); lathe('micaB', [(0, 0), (.70, 0), (.70, .05), (0, .05)], 'mica', at=b + d * 2.55, axis=d, seg=20)
        lathe('anode', [(.50, 0), (.56, .0), (.56, 1.7), (.50, 1.7), (.50, 0)], 'gray', at=b + d * .72, axis=d, seg=18); u, v2, _ = basis(d); [tube('post', [b + u * (.62 * q), b + u * (.62 * q) + d * 2.9], .035, 'steel', seg=5, n=1) for q in (-1, 1)]; lathe('getter', [(.18, 0), (.30, 0), (.30, .06), (.18, .06), (.18, 0)], 'steel', at=b + d * 3.0, axis=d, seg=16); META['valves'].append([*b, *d])
        tube('wire', [p + Vector((sx * .9, .7, -.6)), p + Vector((sx * 2.3, 1.0, -2.6)), Vector((sx * 10.1, 1.2, 14.6)), Vector((sx * 9.3, 1.1, 10.4)), Vector((sx * 8.6, .9, 7.4)), Vector((sx * 6.9, .7, 6.2))], .17, 'braid', seg=8, n=12); lathe('grommet', [(.18, .0), (.42, 0), (.42, .22), (.3, .34), (.18, .34)], 'bake', at=(sx * 7.0, .72, 6.26), axis=(sx * .9, .1, .45), seg=16)
    # a coil from the jar to the case, at the back
    tube('coil', [Vector((.9 + .30 * math.cos(t * TAU * 11), 2.2 + .30 * math.sin(t * TAU * 11), 23.2 - 1.2 * t)) for t in np.linspace(0, 1, 120)], .055, 'copper', seg=5, n=0)
    # the clamp that sits on the controller, and a handle for those who hold none
    lathe('clamp', [(1.35, 1.15), (1.6, .95), (1.6, .55), (1.42, .42), (1.42, .10), (1.72, -.04), (1.72, -.55), (1.5, -.68)], 'brass', at=(0, .3, 0), seg=40, part='clamp')
    H = [(0, .3, -.4), (0, -.25, -3.2), (0, -1.05, -6.4), (0, -1.9, -9.6)]; tube('grip', H, lambda t: 1.42 + .30 * math.sin(t * PI) - .22 * t + .06 * math.sin(t * 34), 'wood', seg=20, n=14, part='handle'); lathe('pommel', [(0, .75), (.9, .62), (1.32, .2), (1.36, -.1), (1.2, -.3)], 'brass', at=H[-1], axis=(0, -.26, -.97), seg=28, part='handle'); tube('trigger', [(0, 1.7, -.6), (0, 2.5, -1.6), (0, 2.15, -2.7)], .26, 'brass', seg=10, part='handle')
def planar(o, at, w, h, box):
    """lays a piece of plates.png on a face that looks at the user"""
    m = o.data; uv = m.uv_layers.new(name='plate'); x0, y0, x1, y1 = box
    for l in m.loops: v = m.vertices[l.vertex_index].co - at; uv.data[l.index].uv = ((x0 + (v.x / w + .5) * (x1 - x0)) / 2048, 1 - (y0 + (.5 - v.z / h) * (y1 - y0)) / 2048)
build()
for o in OBJ:                      # every piece has both layers, so that they can be joined
    if 'plate' not in o.data.uv_layers: o.data.uv_layers.new(name='plate')
    o.data.uv_layers.active = o.data.uv_layers['plate']; o.data.uv_layers['plate'].active_render = True
print('pieces', len(OBJ), 'triangles', sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in OBJ))

def shoot(path, cam=(5, -52, 34), look=(0, 0, 15), size=(900, 1000), lens=70, spp=24, hide=()):
    for o in OBJ: o.hide_render = o['part'] in hide
    C = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', C); COL.objects.link(co); co.location = cam; co.rotation_euler = (Vector(look) - Vector(cam)).to_track_quat('-Z', 'Y').to_euler(); C.lens = lens; SC.camera = co; C.clip_end = 1000
    W = bpy.data.worlds.new('w'); SC.world = W; W.use_nodes = True; T = W.node_tree; bg = T.nodes['Background'] if 'Background' in T.nodes else T.nodes.new('ShaderNodeBackground'); g = T.nodes.new('ShaderNodeTexGradient'); tc = T.nodes.new('ShaderNodeTexCoord'); mp = T.nodes.new('ShaderNodeMapping'); mp.inputs['Rotation'].default_value = (0, rad(90), 0); r = T.nodes.new('ShaderNodeValToRGB'); T.links.new(tc.outputs['Generated'], mp.inputs[0]); T.links.new(mp.outputs[0], g.inputs[0]); T.links.new(g.outputs[0], r.inputs[0]); r.color_ramp.elements[0].color = (.05, .06, .09, 1); r.color_ramp.elements[1].color = (.7, .75, .85, 1); T.links.new(r.outputs[0], bg.inputs[0]); bg.inputs[1].default_value = .5
    for loc, e, s, col in (((-40, -50, 60), 60000, 30, (1, .86, .7)), ((50, -20, 30), 26000, 20, (.65, .8, 1)), ((0, 60, 50), 40000, 40, (1, .9, .8))):
        l = bpy.data.lights.new('l', 'AREA'); l.energy = e; l.size = s; l.color = col; lo = bpy.data.objects.new('l', l); COL.objects.link(lo); lo.location = loc; lo.rotation_euler = (-Vector(loc) + Vector((0, 0, 15))).to_track_quat('-Z', 'Y').to_euler()
    SC.render.engine = 'CYCLES'; SC.cycles.samples = spp; SC.cycles.use_denoising = True; SC.render.resolution_x, SC.render.resolution_y = size; SC.view_settings.view_transform = 'Standard'; SC.render.filepath = str(path); bpy.ops.render.render(write_still=True)
if MODE == 'look':
    for v in (sys.argv[3] if len(sys.argv) > 3 else 'all').split(','): shoot(WORK / f'device_{v}.png', hide=('handle',) if v != 'hold' else (), **dict(all=dict(cam=(7, -74, 34), look=(0, 0, 15.6), size=(760, 1000), lens=72), close=dict(cam=(3, -30, 14), look=(0, 0, 4.6), size=(1200, 700), lens=60), side=dict(cam=(58, -34, 26), look=(0, 0, 15), size=(700, 900), lens=72), back=dict(cam=(-26, 66, 24), look=(0, 0, 15), size=(700, 900), lens=72), top=dict(cam=(10, -34, 44), look=(0, 0, 24), size=(900, 700), lens=60), hold=dict(cam=(40, -70, 20), look=(0, 0, 10), size=(700, 900), lens=62))[v])
    sys.exit()

# ---------- one picture for all of it ----------
import cv2, xatlas; sys.path.insert(0, str(pathlib.Path(__file__).parent)); from pack import Pack, weld
SIZE = int(sys.argv[3]) if len(sys.argv) > 3 else 2048
WEIGHT = dict(dial=2.1, plate=2.0, face=1.35, enamel=1.15, steel=.9, bake=.95, winding=1., braid=.8, wood=.55, dark=.35, mica=.6, gray=.8, copper=.8)
bpy.ops.object.select_all(action='DESELECT'); PARTS = sorted({o['part'] for o in OBJ})
for o in OBJ:
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.triangulate(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free(); a = o.data.attributes.new('part', 'INT', 'FACE'); a.data.foreach_set('value', [PARTS.index(o['part'])] * len(o.data.polygons)); w = WEIGHT.get(o.data.materials[0].name.split('.')[0], 1.); cv = np.array([v.co for v in o.data.vertices]); back = .8 if cv[:, 1].min() > 1.2 and o['part'] == 'body' else 1.; b = o.data.attributes.new('weight', 'FLOAT', 'FACE'); b.data.foreach_set('value', [w * back] * len(o.data.polygons)); o.select_set(True)
bpy.context.view_layer.objects.active = OBJ[0]; bpy.ops.object.join(); T = bpy.context.view_layer.objects.active; M = T.data; nf = len(M.polygons); print('joined', nf)
co = np.empty(len(M.vertices) * 3); M.vertices.foreach_get('co', co); co = co.reshape(-1, 3); vi = np.empty(nf * 3, int); M.loops.foreach_get('vertex_index', vi); wt = np.empty(nf); M.attributes['weight'].data.foreach_get('value', wt); part = np.empty(nf, int); M.attributes['part'].data.foreach_get('value', part)
# a piece that matters more is made larger before it is laid out flat, so it gets more of the picture
import scipy.sparse as sp, scipy.sparse.csgraph as cg
F = vi.reshape(-1, 3); g = sp.coo_matrix((np.ones(nf * 2), (np.r_[F[:, 0], F[:, 1]], np.r_[F[:, 1], F[:, 2]])), shape=(len(co),) * 2); _, lab = cg.connected_components(g, False); vw = np.zeros(len(co)); vw[F.ravel()] = np.repeat(wt, 3); big = co * vw[:, None]
at = xatlas.Atlas(); at.add_mesh(big.astype(np.float32), F.astype(np.uint32)); po = xatlas.PackOptions(); po.resolution = SIZE; po.padding = 5; po.bilinear = True; po.create_image = False; co_ = xatlas.ChartOptions(); co_.max_cost = 3.; at.generate(co_, po); vm, ix, uv = at[0]; print('atlas', at.width, at.height, 'charts', at.chart_count, 'used %.2f' % at.utilization, 'sheets', at.atlas_count)
L = M.uv_layers.new(name='atlas'); L.data.foreach_set('uv', uv[ix.ravel()].astype(np.float32).ravel()); M.uv_layers.active = L; M.uv_layers['plate'].active_render = True

SC.render.engine = 'CYCLES'; SC.cycles.use_denoising = False; SC.render.bake.margin = 6; SC.render.bake.use_clear = True; SC.view_settings.view_transform = 'Raw'
def bake(kind, way, spp, name):
    im = bpy.data.images.new(name, SIZE, SIZE, float_buffer=True, alpha=False); im.colorspace_settings.name = 'Non-Color'
    for m in M.materials:
        t = m.node_tree; w = m['ways']; t.links.new(t.nodes[w[way]].outputs[0], t.nodes[w[3]].inputs[0]); n = t.nodes.new('ShaderNodeTexImage'); n.image = im; t.nodes.active = n
    # what the materials read (the plates) and what is written on (the atlas) are two different layers
    for m in M.materials:
        for n in m.node_tree.nodes:
            if n.type == 'TEX_COORD' and not m.get('uvset'): u = m.node_tree.nodes.new('ShaderNodeUVMap'); u.uv_map = 'plate'; [m.node_tree.links.new(u.outputs[0], l.to_socket) for l in list(n.outputs['UV'].links)]; m['uvset'] = 1; break
    SC.cycles.samples = spp; bpy.ops.object.bake(type=kind, use_clear=True, margin=6); a = np.empty(SIZE * SIZE * 4, np.float32); im.pixels.foreach_get(a); return a.reshape(SIZE, SIZE, 4)[::-1, :, :3]
s2 = lambda x: np.where(x <= .0031308, 12.92 * x, 1.055 * np.maximum(x, 1e-9) ** (1 / 2.4) - .055)
OUT.mkdir(exist_ok=True, parents=True); jpg = lambda n, a, q: cv2.imwrite(str(OUT / n), np.round(np.clip(a, 0, 1) * 255).astype(np.uint8)[:, :, ::-1], [cv2.IMWRITE_JPEG_QUALITY, q, cv2.IMWRITE_JPEG_SAMPLING_FACTOR, cv2.IMWRITE_JPEG_SAMPLING_FACTOR_444])
jpg('tool_c.jpg', s2(bake('EMIT', 0, 6, 'c')), 90); print('colour'); jpg('tool_s.jpg', bake('EMIT', 1, 24, 's'), 90); print('shade'); jpg('tool_n.jpg', bake('NORMAL', 2, 6, 'n'), 92); print('relief')

# ---------- out ----------
nor = np.empty(nf * 9); M.corner_normals.foreach_get('vector', nor); nor = nor.reshape(-1, 3); yup = lambda a: np.stack([a[:, 0], a[:, 2], -a[:, 1]], 1); P = yup(co[vi]) * .01; N = yup(nor); UV = uv[ix.ravel()]; UV = np.stack([UV[:, 0], 1 - UV[:, 1]], 1); K = Pack()
for i, n in enumerate(PARTS): q = np.repeat(part == i, 3); p, nn, u, idx = weld(P[q], N[q], UV[q]); K.mesh(n, p, nn, u, idx)
K.save(OUT / 'tool', at=META); print(sum((OUT / n).stat().st_size for n in ('tool_c.jpg', 'tool_s.jpg', 'tool_n.jpg')) // 1024, 'KB pictures')
