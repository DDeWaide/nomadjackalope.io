"""The door that opens in the wall, and the music box: built in Blender, their colours and a soft light baked into one picture.
python3 _ghosts/bake/props.py WORK [look|bake] [SIZE]   ->   ghosts/data/props.bin, props.json, props.jpg
Built in metres, z up, the front towards -y. The page gets y up and the front towards +z. The door's leaf turns about its hinge, the box's lid about its own: META says where they are."""
import math, pathlib, sys
import bpy, bmesh
import numpy as np
from mathutils import Vector
WORK = pathlib.Path(sys.argv[1]); MODE = sys.argv[2] if len(sys.argv) > 2 else 'look'; SIZE = int(sys.argv[3]) if len(sys.argv) > 3 else 1536; OUT = pathlib.Path(__file__).resolve().parents[2] / 'ghosts' / 'data'; TAU = math.tau
bpy.ops.wm.read_factory_settings(use_empty=True); SC = bpy.context.scene; COL = SC.collection; OBJ = []; META = {}
def mat(name, base, rough=.5, metal=0., grain=0., scale=(1, 1, 1), dark=None, bump=0.):
    m = bpy.data.materials.new(name); m.use_nodes = True; N = m.node_tree.nodes; L = m.node_tree.links; b = N['Principled BSDF']; b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal; b.inputs['Base Color'].default_value = (*base, 1)
    if grain or bump:
        c = N.new('ShaderNodeTexCoord'); p = N.new('ShaderNodeMapping'); p.inputs['Scale'].default_value = scale; L.new(c.outputs['Object'], p.inputs[0]); t = N.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = 6; t.inputs['Detail'].default_value = 9; t.inputs['Roughness'].default_value = .62; L.new(p.outputs[0], t.inputs['Vector']); r = N.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = .5 - .22; r.color_ramp.elements[1].position = .5 + .22; r.color_ramp.elements[0].color = (*(dark or [x * .45 for x in base]), 1); r.color_ramp.elements[1].color = (*base, 1); L.new(t.outputs[0], r.inputs[0])
        if grain: L.new(r.outputs[0], b.inputs['Base Color'])
        if bump: q = N.new('ShaderNodeBump'); q.inputs['Strength'].default_value = bump; q.inputs['Distance'].default_value = .004; L.new(t.outputs[0], q.inputs['Height']); L.new(q.outputs[0], b.inputs['Normal'])
    return m
M = dict(paint=mat('paint', (.022, .085, .088), .42, grain=1, scale=(3, 3, .35), dark=(.012, .046, .050), bump=.25), edge=mat('edge', (.42, .30, .12), .45, .6), brass=mat('brass', (.72, .46, .16), .28, 1.), wood=mat('wood', (.20, .072, .026), .35, grain=1, scale=(3, 14, 14), dark=(.060, .020, .008), bump=.2), light=mat('light', (.62, .40, .17), .4, grain=1, scale=(4, 16, 16), dark=(.38, .22, .08)), velvet=mat('velvet', (.20, .012, .030), .95), steel=mat('steel', (.55, .57, .60), .25, 1.), skin=mat('skin', (.80, .62, .52), .5), tulle=mat('tulle', (.86, .72, .80), .7), stone=mat('stone', (.30, .28, .26), .8, grain=1, dark=(.18, .17, .16), bump=.5), mirror=mat('mirror', (.75, .80, .86), .05, 1.))
def add(me, name, m, part, smooth=30):
    o = bpy.data.objects.new(name, me); COL.objects.link(o); me.materials.append(M[m]); o['part'] = part; me.shade_smooth(); me.set_sharp_from_angle(angle=math.radians(smooth)); OBJ.append(o); return o
def box(part, m, x0, x1, y0, y1, z0, z1, bev=.004, seg=2):
    me = bpy.data.meshes.new('b'); bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.); bmesh.ops.scale(bm, vec=(x1 - x0, y1 - y0, z1 - z0), verts=bm.verts); bmesh.ops.translate(bm, vec=((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), verts=bm.verts)
    if bev: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bev, segments=seg, profile=.6, affect='EDGES')
    bm.to_mesh(me); bm.free(); return add(me, 'b', m, part)
def lathe(part, m, prof, at, axis=(0, 0, 1), seg=32, arc=TAU, start=0.):
    a = Vector(axis).normalized(); u = a.cross(Vector((0, 0, 1)) if abs(a.z) < .9 else Vector((1, 0, 0))).normalized(); v = a.cross(u); at = Vector(at); V = []; F = []; n = len(prof); full = arc > TAU - .01; k = seg if full else seg + 1
    for i in range(k):
        t = start + arc * i / seg; d = u * math.cos(t) + v * math.sin(t); V += [at + d * r + a * h for r, h in prof]
    for i in range(seg):
        for j in range(n - 1): F.append([i * n + j, i * n + j + 1, ((i + 1) % k) * n + j + 1, ((i + 1) % k) * n + j])
    me = bpy.data.meshes.new('l'); me.from_pydata([tuple(q) for q in V], [], F); me.validate(); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free(); return add(me, 'l', m, part)
def tube(part, m, pts, r, seg=10):
    cu = bpy.data.curves.new('t', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = max(1, seg // 4); s = cu.splines.new('POLY'); s.points.add(len(pts) - 1)
    for p, q in zip(s.points, pts): p.co = (*q, 1)
    o = bpy.data.objects.new('t', cu); COL.objects.link(o); dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); bpy.data.objects.remove(o); me.materials.clear(); return add(me, 't', m, part)

# ---------- the door: the opening is .88 by 2.06, its lower edge on the floor, the wall at y = 0 ----------
W, H = .88, 2.06
for s in (-1, 1): x = s * (W / 2 + .06); box('frame', 'paint', x - .062, x + .062, -.034, .02, 0, H + .02, .006); box('frame', 'edge', x - .040, x - .030, -.040, -.030, .22, H - .06, .003); box('frame', 'edge', x + .030, x + .040, -.040, -.030, .22, H - .06, .003); box('frame', 'paint', x - .072, x + .072, -.046, .02, 0, .20, .008); box('frame', 'paint', x - .072, x + .072, -.046, .02, H - .02, H + .12, .008); lathe('frame', 'edge', [(0, .012), (.012, .012), (.020, .008), (.030, .010), (.036, .004), (.040, 0)], (x, -.046, H + .05), (0, -1, 0), 24)
box('frame', 'paint', -W / 2 - .06, W / 2 + .06, -.034, .02, H, H + .12, .006); box('frame', 'paint', -W / 2 - .16, W / 2 + .16, -.075, .02, H + .12, H + .155, .010); box('frame', 'paint', -W / 2 - .135, W / 2 + .135, -.055, .02, H + .155, H + .180, .008); box('frame', 'edge', -W / 2 - .150, W / 2 + .150, -.079, -.070, H + .130, H + .140, .002)
for i in range(3): lathe('frame', 'edge', [(0, .010), (.010, .010), (.016, .004), (.018, 0)], (-.24 + .24 * i, -.034, H + .06), (0, -1, 0), 20)
box('frame', 'stone', -W / 2 - .08, W / 2 + .08, -.16, .02, 0, .026, .008)
for s, x0, x1, z0, z1 in ((0, -W / 2, -W / 2 + .001, 0, H), (0, W / 2 - .001, W / 2, 0, H)): box('frame', 'paint', x0 - .012, x1 + .012, .0, .16, z0, z1, 0)
box('frame', 'paint', -W / 2, W / 2, 0, .16, H - .001, H + .012, 0)
x0, x1 = -W / 2 + .006, W / 2 - .006; box('leaf', 'paint', x0, x1, .012, .050, .032, H - .006, .003)
for px0, px1, z0, z1 in ((x0 + .10, -.035, 1.02, H - .13), (.035, x1 - .10, 1.02, H - .13), (x0 + .10, -.035, .20, .82), (.035, x1 - .10, .20, .82)):
    for a, b, c, d in ((px0, px1, z0, z0 + .020), (px0, px1, z1 - .020, z1), (px0, px0 + .020, z0, z1), (px1 - .020, px1, z0, z1)): box('leaf', 'paint', a, b, -.002, .014, c, d, .005)
    box('leaf', 'paint', px0 + .046, px1 - .046, .000, .014, z0 + .046, z1 - .046, .010, 3); box('leaf', 'edge', px0 + .052, px1 - .052, -.0012, .004, z0 + .052, z0 + .0555, .001); box('leaf', 'edge', px0 + .052, px1 - .052, -.0012, .004, z1 - .0555, z1 - .052, .001); box('leaf', 'edge', px0 + .052, px0 + .0555, -.0012, .004, z0 + .052, z1 - .052, .001); box('leaf', 'edge', px1 - .0555, px1 - .052, -.0012, .004, z0 + .052, z1 - .052, .001)
kx = x1 - .052; box('leaf', 'brass', kx - .026, kx + .026, .004, .014, .84, 1.06, .004); lathe('leaf', 'brass', [(.013, 0), (.013, .022), (.010, .030), (.024, .040), (.032, .054), (.031, .068), (.020, .080), (0, .084)], (kx, .006, .955), (0, -1, 0), 32)
# a brass lamp to knock with, and the number
lathe('leaf', 'brass', [(0, .012), (.020, .012), (.026, .006), (.028, 0)], (0, .012, 1.66), (0, -1, 0), 26); tube('leaf', 'brass', [(math.sin(t) * .044, -.012 - .006 * math.cos(t), 1.608 + math.cos(t) * .050) for t in np.linspace(0, TAU, 40)], .0072); tube('leaf', 'brass', [(-.030, .004, 1.500), (.030, .004, 1.500), (-.006, .004, 1.405)], .0066)
for z in (.30, 1.74): box('leaf', 'brass', x0 - .004, x0 + .016, -.002, .030, z - .055, z + .055, .003); lathe('leaf', 'brass', [(0, -.062), (.007, -.062), (.007, .062), (0, .062)], (x0 - .002, -.004, z), (0, 0, 1), 14)
META['hinge'] = [x0, 0, 0]; META['door'] = [W, H]

# ---------- the music box, on its own ground at x = 3 ----------
X = 3.; w, d, h = .090, .062, .066
box('box', 'wood', X - w, X + w, -d, d, .006, h, .005, 3)
for a, b in ((-1, -1), (1, -1), (-1, 1), (1, 1)): lathe('box', 'brass', [(0, 0), (.006, 0), (.010, .005), (.008, .010), (0, .010)], (X + a * (w - .012), b * (d - .012), 0), (0, 0, 1), 16)
box('box', 'light', X - w + .018, X + w - .018, -d - .0010, -d + .004, .020, .0235, .0005); box('box', 'light', X - w + .018, X + w - .018, -d - .0010, -d + .004, h - .0175, h - .014, .0005); box('box', 'light', X - w + .018, X - w + .0215, -d - .0010, -d + .004, .020, h - .014, .0005); box('box', 'light', X + w - .0215, X + w - .018, -d - .0010, -d + .004, .020, h - .014, .0005)
for i in range(6): t = TAU * i / 6; lathe('box', 'light', [(0, .0014), (.0052, .0012), (.0058, 0)], (X + .0100 * math.cos(t), -d, h / 2 + .002 + .0100 * math.sin(t)), (0, -1, 0), 14)
lathe('box', 'brass', [(0, .0024), (.0035, .0020), (.0046, 0)], (X, -d, h / 2 + .002), (0, -1, 0), 16)
box('box', 'velvet', X - w + .008, X + w - .008, -d + .008, d - .008, h - .004, h + .0008, .001); lathe('box', 'brass', [(0, .0040), (.026, .0040), (.028, .0020), (.028, 0)], (X, .004, h), (0, 0, 1), 40)
lathe('box', 'brass', [(0, -.040), (.0085, -.040), (.0085, .040), (0, .040)], (X - .012, -.034, h + .003), (1, 0, 0), 26)
for i in range(16): box('box', 'steel', X - .050 + i * .0049, X - .0462 + i * .0049, -.024, -.012 + .0004 * i, h + .0062, h + .0072, 0)
R = np.random.default_rng(2)
for i in range(70): t = R.random() * TAU; x = X - .012 - .038 + .076 * R.random(); q = Vector((x, -.034 + .0088 * math.cos(t), h + .003 + .0088 * math.sin(t))); box('box', 'steel', q.x - .0004, q.x + .0004, q.y - .0004, q.y + .0004, q.z - .0004, q.z + .0004, 0)
box('lid', 'wood', X - w, X + w, -d, d, h + .0006, h + .0130, .004, 3); box('lid', 'mirror', X - w + .014, X + w - .014, -d + .012, d - .012, h - .0006, h + .0012, .0004); box('lid', 'brass', X - .007, X + .007, -d - .003, -d + .002, h - .006, h + .008, .001)
for a in (-1, 1): box('lid', 'brass', X + a * .055 - .010, X + a * .055 + .010, d - .003, d + .0024, h - .003, h + .006, .001)
lathe('crank', 'brass', [(0, .020), (.0032, .020), (.0032, 0), (.0060, 0), (.0060, -.002), (0, -.002)], (X + w, 0, .036), (1, 0, 0), 14); tube('crank', 'brass', [(X + w + .0185, 0, .036), (X + w + .0185, 0, .066)], .0027); lathe('crank', 'light', [(0, 0), (.0036, .001), (.0058, .009), (.0050, .017), (.0036, .021), (0, .022)], (X + w + .020, 0, .066), (1, 0, 0), 18)
z = h + .004; lathe('dancer', 'brass', [(0, .003), (.0055, .003), (.0070, 0)], (X, .004, z), (0, 0, 1), 20); tube('dancer', 'skin', [(X, .004, z + .003), (X + .0004, .004, z + .0125), (X, .004, z + .0245)], .0013); tube('dancer', 'skin', [(X, .004, z + .0245), (X + .009, .006, z + .0205), (X + .001, .0045, z + .0140)], .0012)
lathe('dancer', 'tulle', [(.0024, .0300), (.0060, .0278), (.0125, .0258), (.0170, .0246), (.0174, .0236), (.0120, .0238), (.0050, .0240), (0, .0240)], (X, .004, z), (0, 0, 1), 44); lathe('dancer', 'tulle', [(0, .0240), (.0026, .0245), (.0026, .0300), (.0034, .0350), (.0030, .0378), (.0014, .0384), (.0012, .0400), (0, .0402)], (X, .004, z), (0, 0, 1), 18); lathe('dancer', 'skin', [(0, .0392), (.0018, .0400), (.0029, .0424), (.0028, .0444), (.0016, .0460), (0, .0464)], (X, .004, z), (0, 0, 1), 18); lathe('dancer', 'wood', [(0, .0440), (.0025, .0446), (.0027, .0456), (.0012, .0468), (.0014, .0476), (0, .0482)], (X, .0046, z), (0, 0, 1), 16)
for a in (-1, 1): tube('dancer', 'skin', [(X + a * .0030, .004, z + .0366), (X + a * .0078, .0012, z + .0400), (X + a * .0072, .0002, z + .0452), (X + a * .0018, .0006, z + .0500)], .0009)
META['box'] = dict(at=[X, 0, 0], lid=[X, d, h + .0006], crank=[X + w, 0, .036], dancer=[X, .004, z], size=[w, d, h])

SC.render.engine = 'CYCLES'; SC.cycles.max_bounces = 5; SC.view_settings.view_transform = 'Standard'; WD = bpy.data.worlds.new('w'); SC.world = WD; WD.use_nodes = True; WD.node_tree.nodes['Background'].inputs[0].default_value = (.62, .66, .78, 1); WD.node_tree.nodes['Background'].inputs[1].default_value = .55
def sun(p, q, e, size, c=(1, .90, .76)): L = bpy.data.lights.new('a', 'AREA'); L.energy = e; L.size = size; L.color = c; o = bpy.data.objects.new('a', L); COL.objects.link(o); o.location = p; o.rotation_euler = (Vector(q) - Vector(p)).to_track_quat('-Z', 'Y').to_euler()
sun((-1.2, -2.2, 3.0), (0, 0, 1.0), 95, 1.2); sun((X - .45, -.60, .85), (X, 0, .04), 5.2, .35)
if MODE == 'look':
    import cv2; pics = []
    for i, (p, q, f) in enumerate((((.7, -3.0, 1.5), (0, 0, 1.12), 40), ((X + .16, -.34, .30), (X, 0, .055), 52))): C = bpy.data.cameras.new('c'); C.lens = f; C.clip_start = .01; o = bpy.data.objects.new('c', C); COL.objects.link(o); o.location = p; o.rotation_euler = (Vector(q) - Vector(p)).to_track_quat('-Z', 'Y').to_euler(); SC.camera = o; SC.cycles.samples = 40; SC.cycles.use_denoising = True; SC.render.resolution_x, SC.render.resolution_y = 640, 760; SC.render.filepath = str(WORK / f'p{i}.png'); bpy.ops.render.render(write_still=True); pics.append(cv2.imread(str(WORK / f'p{i}.png')))
    cv2.imwrite(str(WORK / 'props.png'), np.hstack(pics)); sys.exit()
import cv2, xatlas; sys.path.insert(0, str(pathlib.Path(__file__).parent)); from pack import Pack, weld
# the lid is lifted off while the light is measured, so that it falls into the box
for o in OBJ:
    if o['part'] == 'lid': o.data.transform(__import__('mathutils').Matrix.Translation((0, 0, .32)))
# the small box gets a fair share of the picture: its triangles are laid out as if it were larger
bpy.ops.object.select_all(action='DESELECT'); part = []
for o in OBJ: bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.triangulate(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free(); o.select_set(True)
OBJ.sort(key=lambda o: o['part'] != 'frame'); names = ['frame', 'leaf', 'box', 'lid', 'crank', 'dancer']
for o in OBJ: a = o.data.attributes.new('part', 'INT', 'FACE'); a.data.foreach_set('value', [names.index(o['part'])] * len(o.data.polygons))
bpy.context.view_layer.objects.active = OBJ[0]; bpy.ops.object.join(); T = bpy.context.view_layer.objects.active; me = T.data; nf = len(me.polygons); pt = np.empty(nf, np.int32); me.attributes['part'].data.foreach_get('value', pt); co = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3); vi = np.empty(nf * 3, int); me.loops.foreach_get('vertex_index', vi); big = co.copy(); sm = np.unique(vi.reshape(-1, 3)[pt >= 2]); big[sm] = (co[sm] - (X, 0, 0)) * 6.5 + (9, 0, 0); dn = np.unique(vi.reshape(-1, 3)[pt == 5]); big[dn] = (co[dn] - (X, 0, 0)) * 9 + (12, 0, 0)
at = xatlas.Atlas(); at.add_mesh(big.astype(np.float32), vi.reshape(-1, 3).astype(np.uint32)); po = xatlas.PackOptions(); po.resolution = SIZE; po.padding = 3; po.create_image = False; at.generate(xatlas.ChartOptions(), po); _, ix, uv = at[0]; print('atlas', at.width, at.height, 'charts', at.chart_count, 'used %.2f' % at.utilization)
L = me.uv_layers.new(name='atlas'); L.data.foreach_set('uv', uv[ix.ravel()].astype(np.float32).ravel()); me.uv_layers.active = L; im = bpy.data.images.new('b', SIZE, SIZE, float_buffer=True, alpha=False); im.colorspace_settings.name = 'Non-Color'
for m in me.materials: n = m.node_tree.nodes.new('ShaderNodeTexImage'); n.image = im; m.node_tree.nodes.active = n
SC.cycles.samples = 90; SC.cycles.use_denoising = False; bpy.ops.object.bake(type='COMBINED', use_clear=True, margin=5); a = np.empty(SIZE * SIZE * 4, np.float32); im.pixels.foreach_get(a); a = a.reshape(SIZE, SIZE, 4)[::-1, :, :3]; a = np.round(np.clip(np.where(a <= .0031308, 12.92 * a, 1.055 * np.maximum(a, 1e-9) ** (1 / 2.4) - .055), 0, 1) * 255).astype(np.uint8)[:, :, ::-1]; a = cv2.fastNlMeansDenoisingColored(a, None, 3, 3, 5, 13); cv2.imwrite(str(OUT / 'props.jpg'), a, [cv2.IMWRITE_JPEG_QUALITY, 88])
nor = np.empty(nf * 9); me.corner_normals.foreach_get('vector', nor); nor = nor.reshape(-1, 3); yup = lambda q: np.stack([q[:, 0], q[:, 2], -q[:, 1]], 1); UV = uv[ix.ravel()]; UV = np.stack([UV[:, 0], 1 - UV[:, 1]], 1); K = Pack(); P = co[vi].copy(); P[np.repeat(pt == 3, 3), 2] -= .32
for i, n in enumerate(names): s = np.repeat(pt == i, 3); p, q, u, idx = weld(yup(P[s] - ((X, 0, 0) if i >= 2 else (0, 0, 0))), yup(nor[s]), UV[s]); K.mesh(n, p, q, u, idx)
y = lambda q: [round(q[0], 5), round(q[2], 5), round(-q[1], 5)]; B = META['box']; K.save(OUT / 'props', hinge=y(META['hinge']), door=META['door'], lid=y([0, B['lid'][1], B['lid'][2]]), crank=y([B['crank'][0] - X, 0, B['crank'][2]]), dancer=y([0, B['dancer'][1], B['dancer'][2]]), size=B['size'])
