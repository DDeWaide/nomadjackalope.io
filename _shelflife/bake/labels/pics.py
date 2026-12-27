# Food and things for the packs, modelled and rendered in Blender (Cycles, transparent ground).
#   python3 pics.py [name ...]      -> $LAB/pics/NAME.webp, cut to what is seen
import bpy, bmesh, math, random, sys, os, time
import numpy as np
from mathutils import Vector, noise, Euler, Matrix
LAB = os.environ.get('LAB', '/tmp/lab'); OUT = LAB + '/pics'; PI = math.pi; TAU = 2 * PI
rnd = random.Random(1); U = rnd.uniform
PIC = {}
import builtins; PIC = builtins.__dict__.setdefault("PIC_", {})
def pic(f): PIC[f.__name__] = f; return f
def hexc(h, a=1):
    h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]; return tuple([(v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4) for v in c] + [a])
def reset(cam=(0, -6, 3.2), at=(0, 0, .5), lens=70, res=420, sun=1, ortho=0, world=.55):
    bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; S.render.engine = 'CYCLES'; c = S.cycles; c.device = 'CPU'; c.samples = 16; c.use_adaptive_sampling = True; c.adaptive_threshold = .06; c.use_denoising = True; c.max_bounces = 5; c.transmission_bounces = 6; c.transparent_max_bounces = 8
    S.render.film_transparent = True; S.render.resolution_x = S.render.resolution_y = res; S.view_settings.view_transform = 'AgX' if 0 else 'Standard'; S.render.image_settings.file_format = 'PNG'; S.render.image_settings.color_mode = 'RGBA'; S.render.threads_mode = 'AUTO'
    w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (1, .97, .93, 1); w.node_tree.nodes['Background'].inputs[1].default_value = world
    cd = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cd); S.collection.objects.link(co); co.location = cam; co.rotation_euler = (Vector(at) - Vector(cam)).to_track_quat('-Z', 'Y').to_euler(); cd.lens = lens; S.camera = co
    if sun:
        for p, e, s, col in (((-3.5, -1.5, 5.5), 330, 2.2, (1, .95, .88)), ((4.5, -3, 3), 70, 4, (.9, .95, 1)), ((1.5, 4.5, 4), 260, 1.6, (1, .93, .82))): area(p, e * sun, s, col)
def area(p, e, s, col=(1, 1, 1), at=(0, 0, .4)):
    l = bpy.data.lights.new('l', 'AREA'); l.energy = e; l.size = s; l.color = col; o = bpy.data.objects.new('l', l); bpy.context.scene.collection.objects.link(o); o.location = p; o.rotation_euler = (Vector(at) - Vector(p)).to_track_quat('-Z', 'Y').to_euler(); return o
# ---- materials: two or three colours mixed by noise, bump by noise
def mat(c1, c2=None, sc=4, rough=.45, sss=0, bump=0, bsc=30, coat=0, trans=0, metal=0, emit=0, detail=4, ramp=(.35, .65), c3=None, ior=1.45, sheen=0, sssr=(1, .4, .25), wave=None, obj=1, alpha=1):
    m = bpy.data.materials.new('m'); m.use_nodes = True; N = m.node_tree.nodes; Lk = m.node_tree.links.new; b = N['Principled BSDF']; b.inputs['Base Color'].default_value = hexc(c1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal; b.inputs['IOR'].default_value = ior
    if sss: b.inputs['Subsurface Weight'].default_value = sss; b.inputs['Subsurface Radius'].default_value = sssr; b.inputs['Subsurface Scale'].default_value = .12
    if coat: b.inputs['Coat Weight'].default_value = coat; b.inputs['Coat Roughness'].default_value = .08
    if trans: b.inputs['Transmission Weight'].default_value = trans
    if sheen: b.inputs['Sheen Weight'].default_value = sheen
    if emit: b.inputs['Emission Color'].default_value = hexc(c1); b.inputs['Emission Strength'].default_value = emit
    if alpha < 1: b.inputs['Alpha'].default_value = alpha
    tc = N.new('ShaderNodeTexCoord'); co = tc.outputs['Object']
    if c2:
        n = N.new('ShaderNodeTexNoise') if not wave else N.new('ShaderNodeTexWave'); n.inputs['Scale'].default_value = sc
        if not wave: n.inputs['Detail'].default_value = detail
        else: n.bands_direction = wave[0]; n.inputs['Distortion'].default_value = wave[1]; n.inputs['Detail'].default_value = 3; n.inputs['Detail Scale'].default_value = 1.5
        if obj:
            oi = N.new('ShaderNodeObjectInfo'); ad = N.new('ShaderNodeVectorMath'); ad.operation = 'ADD'; sm = N.new('ShaderNodeVectorMath'); sm.operation = 'SCALE'; sm.inputs[0].default_value = (17, 23, 31); Lk(oi.outputs['Random'], sm.inputs['Scale']); Lk(co, ad.inputs[0]); Lk(sm.outputs[0], ad.inputs[1]); Lk(ad.outputs[0], n.inputs['Vector'])
        else: Lk(co, n.inputs['Vector'])
        r = N.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position, r.color_ramp.elements[1].position = ramp; r.color_ramp.elements[0].color = hexc(c1); r.color_ramp.elements[1].color = hexc(c2)
        if c3: e = r.color_ramp.elements.new((ramp[0] + ramp[1]) / 2); e.color = hexc(c3)
        Lk(n.outputs[0], r.inputs[0]); Lk(r.outputs[0], b.inputs['Base Color'])
        if emit: Lk(r.outputs[0], b.inputs['Emission Color'])
    if bump:
        n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = bsc; n.inputs['Detail'].default_value = 5; Lk(co, n.inputs['Vector']); q = N.new('ShaderNodeBump'); q.inputs['Strength'].default_value = min(1, bump); q.inputs['Distance'].default_value = .02 * max(1, bump); Lk(n.outputs[0], q.inputs['Height']); Lk(q.outputs[0], b.inputs['Normal'])
    return m
def glass(c='#ffffff', rough=.02, ior=1.45): return mat(c, rough=rough, trans=1, ior=ior)
def glow(c, e): return mat(c, emit=e)
# ---- meshes
def link(me, m=None, loc=(0, 0, 0), rot=(0, 0, 0), sc=1, smooth=1):
    o = bpy.data.objects.new('o', me); bpy.context.scene.collection.objects.link(o); o.location = loc; o.rotation_euler = rot; o.scale = (sc, sc, sc) if not hasattr(sc, '__len__') else sc
    if m is not None and not me.materials: me.materials.append(m)
    if smooth and me.polygons: me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    return o
def mesh(v, f): me = bpy.data.meshes.new('m'); me.from_pydata([tuple(q) for q in v], [], f); me.update(); return me
def nz(p, s, seed=0): return noise.noise(Vector((p[0] * s + seed * 7.3, p[1] * s + seed * 3.1, p[2] * s - seed * 5.7)))
def ico(sub=3, fn=None):
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=1)
    if fn:
        for v in bm.verts: v.co = Vector(fn(v.co))
    me = bpy.data.meshes.new('i'); bm.to_mesh(me); bm.free(); return me
def lathe(prof, n=64, fn=None, cap=0):
    V, F = [], []; m = len(prof)
    for i in range(n):
        a = i * TAU / n
        for r, z in prof: p = (r * math.cos(a), r * math.sin(a), z); V.append(fn(p, a) if fn else p)
    for i in range(n):
        for j in range(m - 1): a, b = i * m + j, ((i + 1) % n) * m + j; F.append((a, b, b + 1, a + 1))
    return mesh(V, F)
def smoothp(P, k=6):
    out = []; n = len(P)
    for i in range(n - 1):
        p0, p1, p2, p3 = P[max(0, i - 1)], P[i], P[i + 1], P[min(n - 1, i + 2)]
        for j in range(k):
            t = j / k; out.append(tuple(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3) for a, b, c, d in zip(p0, p1, p2, p3)))
    return out + [P[-1]]
def tube(P, r, m, k=1, res=8, cyc=0):
    cu = bpy.data.curves.new('t', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r if not callable(r) else 1; cu.bevel_resolution = 4; cu.use_fill_caps = True; s = cu.splines.new('NURBS' if k else 'POLY'); s.points.add(len(P) - 1)
    for i, p in enumerate(P): s.points[i].co = (*p, 1); s.points[i].radius = r(i / (len(P) - 1)) if callable(r) else 1
    s.order_u = 4; s.use_endpoint_u = True; s.resolution_u = res; s.use_cyclic_u = bool(cyc); cu.materials.append(m); o = bpy.data.objects.new('t', cu); bpy.context.scene.collection.objects.link(o); return o
def rbox(w, d, h, b=.05, seg=4, fn=None, sub=0):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=(w, d, h), verts=bm.verts); bmesh.ops.bevel(bm, geom=bm.edges[:], offset=b, segments=seg, profile=.5, affect='EDGES')
    if sub: bmesh.ops.subdivide_edges(bm, edges=[e for e in bm.edges if e.calc_length() > sub], cuts=int(max(w, d, h) / sub), use_grid_fill=True); bmesh.ops.triangulate(bm, faces=bm.faces)
    if fn:
        for v in bm.verts: v.co = Vector(fn(v.co))
    me = bpy.data.meshes.new('b'); bm.to_mesh(me); bm.free(); return me
def extr(pts, h, b=.04, seg=3):
    bm = bmesh.new(); vs = [bm.verts.new((x, y, 0)) for x, y in pts]; f = bm.faces.new(vs); r = bmesh.ops.extrude_face_region(bm, geom=[f]); bmesh.ops.translate(bm, vec=(0, 0, h), verts=[v for v in r['geom'] if isinstance(v, bmesh.types.BMVert)]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if b: bmesh.ops.bevel(bm, geom=[e for e in bm.edges if e.calc_face_angle(0) > .8], offset=b, segments=seg, profile=.5, affect='EDGES')
    me = bpy.data.meshes.new('e'); bm.to_mesh(me); bm.free(); return me
def subd(o, n=2): q = o.modifiers.new('s', 'SUBSURF'); q.levels = 1; q.render_levels = n; return o
def ground_nothing(): pass
# ---- piles by real physics: things fall into a shape that is not drawn
def drop(objs, cols, frames=70, mass=.1, shape='CONVEX_HULL', fric=.7):
    S = bpy.context.scene; bpy.ops.rigidbody.world_add(); S.rigidbody_world.point_cache.frame_end = frames + 5; S.frame_end = frames + 5
    try: S.rigidbody_world.substeps_per_frame = 8; S.rigidbody_world.solver_iterations = 20
    except Exception: pass
    for o, k in [(o, 'ACTIVE') for o in objs] + [(o, 'PASSIVE') for o in cols]:
        bpy.context.view_layer.objects.active = o; bpy.ops.rigidbody.object_add(); rb = o.rigid_body; rb.type = k; rb.collision_shape = shape if k == 'ACTIVE' else 'MESH'; rb.friction = fric; rb.use_margin = True; rb.collision_margin = .003; rb.restitution = .05
        if k == 'ACTIVE': rb.mass = mass; rb.linear_damping = .2; rb.angular_damping = .3
    for f in range(1, frames + 1): S.frame_set(f)
    dg = bpy.context.evaluated_depsgraph_get(); M = [o.evaluated_get(dg).matrix_world.copy() for o in objs]; bpy.ops.rigidbody.world_remove()
    for o, m in zip(objs, M): o.matrix_world = m
def hidden(me): o = link(me); o.hide_render = True; return o
def dish(R=1.6, h=.7, rim=0): return hidden(lathe([(.01, 0), (R * .5, 0), (R * .8, h * .35), (R, h), (R * 1.02, h + 3)], 40))
def floorp(R=9): return hidden(mesh([(-R, -R, 0), (R, -R, 0), (R, R, 0), (-R, R, 0)], [(0, 1, 2, 3)]))
def pile(mk, n, R=1.1, h=.6, z0=.6, dz=.06, frames=80, fric=.7, col=None, jit=1, spread=.6):
    """mk(i) -> object. they rain into a wide shallow dish so that they come to lie in a heap"""
    objs = []
    for i in range(n):
        o = mk(i); a = U(0, TAU); r = R * spread * math.sqrt(U(0, 1)); o.location = (r * math.cos(a), r * math.sin(a), z0 + i * dz); o.rotation_euler = (U(0, TAU), U(0, TAU), U(0, TAU)); objs.append(o)
    c = col if col is not None else [dish(R, h)]; drop(objs, c, frames, fric=fric)
    for o in list(objs):
        l = o.matrix_world.translation
        if l.z < -.15 or math.hypot(l.x, l.y) > R * 1.7: objs.remove(o); bpy.data.objects.remove(o)
    return objs
def bowl(R=1.45, h=.95, c='#f4f1ea', rough=.18, m=None, t=.06, foot=.55):
    P = smoothp([(.01, .1), (R * foot * .8, .1), (R * .72, h * .36), (R * .93, h * .74), (R, h)], 6); Q = smoothp([(R + t, h + .01), (R * .95 + t, h * .7), (R * .74 + t, h * .3), (R * foot + t, .07), (R * foot + .02, 0), (R * foot - .06, 0), (.01, .03)], 6)
    o = link(lathe(P + [(R + t * .5, h + .035)] + Q, 80), m or mat(c, rough=rough, coat=.4)); o['in'] = 1; return o
def inner(R=1.45, h=.95, foot=.55): return hidden(lathe(smoothp([(.01, .1), (R * foot * .8, .1), (R * .72, h * .36), (R * .93, h * .74), (R, h)], 4) + [(R * 1.02, h + 4)], 40))
def liquid(R, z, m, wav=.01, seed=0, n=48):
    V, F = [(0, 0, z)], []
    K = 14
    for k in range(1, K + 1):
        for i in range(n): a = i * TAU / n; r = R * k / K; V.append((r * math.cos(a), r * math.sin(a), z + wav * nz((r * math.cos(a), r * math.sin(a), 0), 3, seed) + (.018 if k == K else 0)))
    for i in range(n): F.append((0, 1 + i, 1 + (i + 1) % n))
    for k in range(K - 1):
        for i in range(n): a, b = 1 + k * n + i, 1 + k * n + (i + 1) % n; F.append((a, a + n, b + n, b))
    return link(mesh(V, F), m)
def leafm(w=.5, l=1, bend=.4, fold=.25, ruff=.03, n=14, k=10, tip=1.4, seed=0):
    V, F = [], []
    for i in range(n + 1):
        t = i / n; ww = w * math.sin(PI * t ** (.75)) ** .8 * (1 - .15 * t) if 0 < t < 1 else .012
        for j in range(-k, k + 1): s = j / k; x = ww * s; V.append((x, l * t, bend * -t * t * l + abs(s) * fold * ww + ruff * abs(s) ** 2 * math.sin(t * 26 + seed + s * 2) + .012 * math.cos(s * PI * 1) * math.sin(t * 40)))
    W = 2 * k + 1
    for i in range(n):
        for j in range(W - 1): a = i * W + j; F.append((a, a + 1, a + W + 1, a + W))
    return mesh(V, F)
def leaves(n, ms, w, l, at, R=.1, tilt=(.2, .9), **k):
    for i in range(n): a = i * TAU / n + U(-.25, .25); o = link(leafm(w * U(.85, 1.15), l * U(.85, 1.15), seed=i, **k), ms[i % len(ms)], (at[0] + math.sin(-a) * R, at[1] + math.cos(a) * R, at[2]), (U(*tilt), U(-.15, .15), a)); subd(o, 1)
def fit(S):
    # aims and zooms the camera so that everything shown fills the frame and nothing is cut
    from bpy_extras.object_utils import world_to_camera_view as wc
    c = S.camera; c.data.shift_x = c.data.shift_y = 0; bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); P = []
    for o in S.objects:
        if o.hide_render or o.type not in ('MESH', 'CURVE'): continue
        e = o.evaluated_get(dg); me = e.to_mesh(); n = len(me.vertices)
        if n:
            a = np.empty(n * 3, np.float32); me.vertices.foreach_get('co', a); a = a.reshape(-1, 3)[:: max(1, n // 400)]
            for v in a: q = wc(S, c, e.matrix_world @ Vector(v)); P.append((q.x, q.y))
        e.to_mesh_clear()
    P = np.array(P); x0, x1, y0, y1 = P[:, 0].min(), P[:, 0].max(), P[:, 1].min(), P[:, 1].max(); w = max(x1 - x0, y1 - y0) * 1.03; c.data.lens /= w; c.data.shift_x = ((x0 + x1) / 2 - .5) / w; c.data.shift_y = ((y0 + y1) / 2 - .5) / w
def render(name, res=None, opaque=0, exposure=0, crop=1):
    S = bpy.context.scene; S.view_settings.exposure = exposure; S.view_settings.look = 'None'
    if opaque: S.render.film_transparent = False
    if not opaque: fit(S)
    fn = f'{LAB}/pics_png/{name}.png'; S.render.filepath = fn; t = time.time(); bpy.ops.render.render(write_still=True)
    from PIL import Image
    from PIL import ImageEnhance as IE
    im = Image.open(fn); al = im.getchannel('A'); im = IE.Contrast(IE.Color(im.convert('RGB')).enhance(1.18)).enhance(1.07); im.putalpha(al)
    if crop and not opaque: bb = im.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox(); im = im.crop(bb) if bb else im
    im.save(f'{OUT}/{name}.webp', quality=93, method=4, exact=True); print(f'{name} {im.size} {time.time() - t:.0f}s', flush=True)
