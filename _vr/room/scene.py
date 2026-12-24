"""Turns patches into Blender objects."""
import bpy, numpy as np, time, warnings
import mats
warnings.filterwarnings('ignore', category=DeprecationWarning)
C = np.array([[1, 0, 0], [0, 0, -1], [0, 1, 0]], np.float64)     # game axes to Blender's
def tob(v): return np.asarray(v) @ C.T
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True); w = bpy.data.worlds.new('w'); bpy.context.scene.world = w; w.use_nodes = True; b = w.node_tree.nodes.get('Background') or w.node_tree.nodes.new('ShaderNodeBackground'); b.inputs[1].default_value = 0; o = next((n for n in w.node_tree.nodes if n.type == 'OUTPUT_WORLD'), None) or w.node_tree.nodes.new('ShaderNodeOutputWorld'); w.node_tree.links.new(b.outputs[0], o.inputs[0]); return b
_mat = {}
def mat(name, use, img=None, tag=''):
    k = (name, use, tag)
    if k not in _mat or _mat[k] not in list(bpy.data.materials): _mat[k] = mats.make(name, use, img, tag)
    return _mat[k]
def mesh(name, ps, use='V', hi=True, img=None, tag='', xf=None, dy=0., uvkey='A'):
    """one object from many patches. xf(points, normals, patch) moves parts"""
    ps = list(ps); src = [(p.hi if hi and p.hi is not None else p, p) for p in ps]; nv = sum(len(q.P) for q, _ in src); P = np.zeros((nv, 3)); N = np.zeros((nv, 3)); W = np.zeros((nv, 3), np.float32); Cc = np.zeros((nv, 3), np.float32); K = np.zeros((nv, 4), np.float32); U = np.zeros((nv, 2), np.float32); UM = np.zeros((nv, 3), np.float32); R = np.zeros((nv, 3), np.float32); NL = np.zeros((nv, 3), np.float32); F = []; MI = []; names = []; b = 0
    for q, p in src:
        n = len(q.P); s = slice(b, b + n); pp, nn = q.P, q.N; R[s] = q.P; NL[s] = q.N
        if xf: pp, nn = xf(pp, nn, p)
        P[s] = pp; N[s] = nn; Cc[s] = p.col; K[s] = q.K if q.K is not None else (.5, 1., 0, 0); K[s, 3] = p.rnd; UM[s, :2] = q.UV
        if q.W is not None: W[s] = q.W
        else: g = q.UV[:, ::-1] if p.gv else q.UV; W[s, :2] = g + np.array([p.rnd * 37 % 11, p.rnd * 91 % 13]); W[s, 2] = p.rnd * 57 % 17
        r = getattr(p, 'rect', None)
        if r is not None: a = q.UV / np.array([max(p.w, 1e-9), max(p.h, 1e-9)]); a = np.stack([a[:, 1], 1 - a[:, 0]], 1) if r[4] else a; U[s] = np.array(r[:2]) + a * np.array(r[2:4])
        if p.mat not in names: names.append(p.mat)
        F.append(q.F + b); MI.append(np.full(len(q.F), names.index(p.mat), np.int32)); b += n
    F = np.concatenate(F); MI = np.concatenate(MI); P = tob(P + np.array([0, dy, 0])); N = tob(N); me = bpy.data.meshes.new(name); me.vertices.add(nv); me.vertices.foreach_set('co', P.astype(np.float32).ravel()); me.loops.add(len(F) * 3); me.loops.foreach_set('vertex_index', F.astype(np.int32).ravel()); me.polygons.add(len(F)); me.polygons.foreach_set('loop_start', np.arange(0, len(F) * 3, 3, dtype=np.int32)); me.polygons.foreach_set('material_index', MI)
    for nm, a in (('W', W), ('col', Cc), ('rig', R), ('cm', UM), ('nl', NL)): t = me.attributes.new(nm, 'FLOAT_VECTOR', 'POINT'); t.data.foreach_set('vector', a.ravel())
    t = me.attributes.new('K', 'FLOAT_COLOR', 'POINT'); t.data.foreach_set('color', K.ravel()); uv = me.uv_layers.new(name='a'); uv.data.foreach_set('uv', U[F.ravel()].ravel()); me.update(calc_edges=True); me.polygons.foreach_set('use_smooth', np.ones(len(F), bool)); me.normals_split_custom_set_from_vertices(N.astype(np.float32)); ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob)
    for n in names: me.materials.append(mat(n, use, img, tag))
    ob['names'] = names; return ob
def light(kind, pos, power, col=(1, 1, 1), name='l', dy=0., **k):
    l = bpy.data.lights.new(name, kind); l.color = col; l.energy = power
    for a, b in k.items(): setattr(l, a, b)
    o = bpy.data.objects.new(name, l); o.location = tuple(tob(np.array(pos, float) + [0, dy, 0])); bpy.context.scene.collection.objects.link(o); return o
def aim(o, d):
    from mathutils import Vector
    o.rotation_euler = Vector(tuple(tob(np.array(d, float)))).to_track_quat('-Z', 'Y').to_euler()
def camera(pos, look, fov=90, w=960, h=960):
    from mathutils import Matrix, Vector
    cd = bpy.data.cameras.new('c'); cd.angle = np.radians(fov); cd.clip_start = .01; o = bpy.data.objects.new('c', cd); f = np.array(look, float) - np.array(pos, float); o.location = tuple(tob(np.array(pos, float))); o.rotation_euler = Vector(tuple(tob(f))).to_track_quat('-Z', 'Y').to_euler(); sc = bpy.context.scene; sc.collection.objects.link(o); sc.camera = o; sc.render.resolution_x = w; sc.render.resolution_y = h; return o
def cycles(spp=32, denoise=True, bounces=4):
    s = bpy.context.scene; s.render.engine = 'CYCLES'; c = s.cycles; c.device = 'CPU'; c.samples = spp; c.use_adaptive_sampling = False; c.use_denoising = denoise; c.max_bounces = bounces; c.diffuse_bounces = bounces; c.glossy_bounces = 2; c.sample_clamp_indirect = 3; c.caustics_reflective = False; c.caustics_refractive = False; c.use_light_tree = True; s.render.threads_mode = 'AUTO'; s.view_settings.view_transform = 'Standard'; return s
