"""python bake.py geo | near A N Lo Lc Li | shell A L [res=1024] [spp=32]
geo builds and packs everything into the work folder. The rest bakes one picture each (float, .npy) from the fine meshes."""
import sys, os, pickle, time, math, json
import numpy as np
import bpy
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import scene as S, chest, table, shell, pack
from chest import quad
from geo import *
ONLY = None; WORK = os.environ.get('ROOM_WORK', '/home/claude/work-room/bake/'); os.makedirs(WORK, exist_ok=True); H0 = table.H0; OPEN = math.radians(155)
# the light sets. Every bake codes three lamps as red, green and blue on grey surfaces, so one picture holds three of them.
#   near, open (Lo) and shut (Lc): candles, room (lamp + fire), moon        near, open (Li): light from the little world itself
#   room, open (L) and shut (L0): candles and the lamp over the table, fire and small lights, moon
def xform(op):
    def xf(P, N, p):
        if p.part == 1: c, s = math.cos(-op * math.pi / 2), math.sin(-op * math.pi / 2); y, z = P[:, 1] - chest.LIDY, P[:, 2] - chest.LIDZ; n1, n2 = N[:, 1], N[:, 2]; return np.stack([P[:, 0], chest.LIDY + y * c - z * s, chest.LIDZ + y * s + z * c], 1), np.stack([N[:, 0], n1 * c - n2 * s, n1 * s + n2 * c], 1)
        if p.part in (2, 3): sg = 1 if p.part == 2 else -1; th = -sg * op * OPEN; c, s = math.cos(th), math.sin(th); x, z = P[:, 0] + sg * chest.HX, P[:, 2] - chest.HZ; n0, n2 = N[:, 0], N[:, 2]; return np.stack([-sg * chest.HX + x * c + z * s, P[:, 1], chest.HZ - x * s + z * c], 1), np.stack([n0 * c + n2 * s, N[:, 1], -n0 * s + n2 * c], 1)
        return P, N
    return xf
def sky_patches():
    """the six flat panels, so that they are there to catch and stop light, and get a place in the light picture"""
    o = []
    for i, s in enumerate((-1, 1)):      # the pictures themselves, to stop the light and to be lit
        P_ = chest.PIC; g = quad((-P_['w'] / 2, -P_['h'] / 2, 0), (P_['w'], 0, 0), (0, P_['h'], 0), 6, 5, mat='panel', dens=.42); rot(g, 'x', P_['rx']); rot(g, 'y', -s * P_['ry']); move(g, s * P_['x'], P_['y'], P_['z']); g[0].part = 14 + i; g[0].tag = 'pic' + 'LR'[i]; g[0].rnd = .5; o += g
    for k, (part, q) in chest.panels().items():
        q = np.array(q); w = np.linalg.norm(q[1] - q[0]); h = np.linalg.norm(q[3] - q[0]); n = nrm(np.cross(q[1] - q[0], q[3] - q[0])); u = np.linspace(0, 1, 7); v = np.linspace(0, 1, 5); P = q[0] + (q[1] - q[0]) * u[:, None, None] + (q[3] - q[0]) * v[None, :, None]; g = grid(P, np.broadcast_to(n, P.shape), u * w, v * h, mat='panel', dens=.42); g.part = part; g.tag = k; g.rnd = .5; o.append(g)
    A = chest.LIDY; Z = chest.LIDZ
    for tag, part, q in (('skyB', 0, [(-.65, -.065, -.505), (.65, -.065, -.505), (.65, .34, -.505), (-.65, .34, -.505)]), ('skyL', 1, [(-.65, A, Z), (.65, A, Z), (.65, A, .50), (-.65, A, .50)])):
        q = np.array(q, float); w = 1.3; h = np.linalg.norm(q[3] - q[0]); n = nrm(np.cross(q[1] - q[0], q[3] - q[0])); u = np.linspace(0, 1, 13); v = np.linspace(0, 1, 9); P = q[0] + (q[1] - q[0]) * u[:, None, None] + (q[3] - q[0]) * v[None, :, None]; g = grid(P, np.broadcast_to(n, P.shape), u * w, v * h, mat='panel', dens=.25); g.part = part; g.tag = tag; g.rnd = .5; o.append(g)
    return o
def geo():
    t = time.time(); c = chest.build() + sky_patches(); tb = table.build(); sh = shell.build(); pr = shell.props(); print('built', round(time.time() - t, 1), 'chest', ntri(c), 'table', ntri(tb), 'shell', ntri(sh), 'props', ntri(pr), flush=True)
    for p in c:      # frames with an empty middle hold other charts
        if p.hi is not None and p.part in (2, 3) and p.w > .6 and p.h > .3 and not hasattr(p, 'gap'): p.gap = [(.048, .042, p.w - .096, p.h - .084)]
    for p in tb: pass
    pack.pack(c, name='chest'); pack.pack(tb, name='table'); pack.pack(sh, pad=2, name='shell', lo=30.); pack.pack(pr, pad=2, name='props', lo=30.)
    pickle.dump(dict(chest=c, table=tb, shell=sh, props=pr), open(WORK + 'geo.pkl', 'wb'), 4); print('packed', round(time.time() - t, 1), flush=True)
def load(): return pickle.load(open(WORK + 'geo.pkl', 'rb'))

def bake(objs, img, kind, spp, bounces=4):
    sc = S.cycles(spp, False, bounces); sc.render.bake.margin = 0; sc.render.bake.use_clear = False; sc.cycles.use_adaptive_sampling = False
    for o in bpy.context.scene.objects: o.select_set(False)
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]; k = {}
    if kind == 'light': k = dict(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'})
    if kind == 'emit': k = dict(type='EMIT')
    if kind == 'normal': k = dict(type='NORMAL', normal_space='OBJECT')
    bpy.ops.object.bake(margin=0, use_clear=False, target='IMAGE_TEXTURES', **k); R = img.size[0]; a = np.empty(R * R * 4, np.float32); img.pixels.foreach_get(a); return a.reshape(R, R, 4)
def image(n, R): im = bpy.data.images.new(n, R, R, alpha=True, float_buffer=True); im.colorspace_settings.name = 'Non-Color'; im.pixels.foreach_set(np.zeros(R * R * 4, np.float32)); return im
def lights(which, op=1.):
    """red, green, blue = three separate lamps in one go"""
    L = shell.LAMP; r, g, b = (1, 0, 0), (0, 1, 0), (0, 0, 1)
    def lamp(c):
        S.light('POINT', (L[0], L[1] - H0 + .02, L[2]), 22, c, shadow_soft_size=.028); l = S.light('AREA', (-.35, 1.95 - H0, 2.15), 8.5, c, shape='RECTANGLE', size=2.2, size_y=.9); S.aim(l, (.10, -.42, -1))
    def fire(c, k=1.):
        A, X, Z = shell.STOVE[2], shell.STOVE[0], shell.STOVE[1]; f = np.array([math.sin(A), 0, math.cos(A)]); q = np.array([X, 0, Z]) + f * .40; S.light('POINT', (q[0], .53 - H0, q[2]), 7.5 * k, c, shadow_soft_size=.045); q = np.array([X, 0, Z]) + f * .30; S.light('POINT', (q[0], .50 - H0, q[2]), 5 * k, c, shadow_soft_size=.06)
        x, y, z = shell.SCONCE; S.light('POINT', (x, y + .085 - H0, z), 4.2 * k, c, shadow_soft_size=.007); [S.light('POINT', (a, .998 + .215 - H0, shell.ZF + .272), 2.6 * k, c, shadow_soft_size=.007) for a in shell.DCAND]; [S.light('POINT', (tx, ty + .072 - H0, tz), .75 * k, c, shadow_soft_size=.006) for tx, ty, tz in shell.treecandles()]; x, y, z = shell.LANTERN; S.light('POINT', (x - .02, y + .11 - H0, z), 3.6 * k, c, shadow_soft_size=.012); [S.light('POINT', (shell.WREATH[0] + dx, shell.WREATH[1] + h + .022 - H0, shell.WREATH[2] + dz), .95 * k, c, shadow_soft_size=.007) for dx, dz, h in shell.wcandles()]
    def moon(c):
        x0, y0, x1, y1 = shell.WIN; l = S.light('AREA', ((x0 + x1) / 2 + .5, (y0 + y1) / 2 - H0 + .5, shell.ZF - shell.WD - 1.5), 90, c, shape='RECTANGLE', size=2.6, size_y=2.0); S.aim(l, (-.30, -.30, 1)); l = S.light('SUN', (0, 0, 0), 1.1, c, angle=math.radians(1.3)); S.aim(l, (-1.72, -1.02, 2.25))
    def cand(c, k=1.):
        for x, y, z in chest.CANDLES: S.light('POINT', (x, y + chest.CH + .020, z), .60 * k, c, shadow_soft_size=.0045)
    def inner(c):
        l = S.light('AREA', (0, .03, 0), 6, c, shape='RECTANGLE', size=1.26, size_y=.96); S.aim(l, (0, 1, 0)); l = S.light('AREA', (0, .60, -.500), 3, c, shape='RECTANGLE', size=1.26, size_y=.9); S.aim(l, (0, 0, 1))
    if which == 'Lo': cand(r); lamp(g); fire(g, .55); moon(b)
    if which == 'Lc': cand(r); lamp(g); fire(g, .55); moon(b)
    if which == 'Li': inner(b)
    if which in ('L', 'L0'): lamp(r); cand(r, 2.); fire(g); moon(b)
def stage(ps, shut): return ps if shut else [p for p in ps if p.part < 14]
def split(ps): return [p for p in ps if p.bake], [p for p in ps if not p.bake]
def near(what, R, spp):
    G = load(); t = time.time(); S._mat.clear(); S.reset(); use = 'A' if what == 'A' else 'L'; op = 0. if what in ('N', 'Lc') else 1.; xf = xform(op); out = {}
    for w in ('chest', 'table'):
        if ONLY and w not in ONLY: S.mesh(w, G[w], use, False, None, '_o', xf if w == 'chest' else None); continue
        im = image(w + what, R); a, b = split(stage(G[w], what in ('N', 'Lc', 'A'))); mv = xf if w == 'chest' else None
        if what in ('Lc', 'Li') or what == 'Lo': pass
        o = S.mesh(w, a, use, True, im, '_' + w, mv); out[w] = (o, im)
        if b and what != 'N': S.mesh(w + '_rest', b, use, True, None, '_r', mv)
    if what not in ('A', 'N'): S.mesh('shell', G['shell'] + G['props'], 'L', False, None, '_s', None, -H0); lights(what, op)
    print(what, 'scene', round(time.time() - t, 1), flush=True); kind = {'A': 'emit', 'N': 'normal'}.get(what, 'light')
    for w, (o, im) in out.items():
        a = bake([o], im, kind, spp); np.save(f'{WORK}{w}_{what}.npy', a.astype(np.float32 if kind == 'light' else np.float16)); print(w, what, R, spp, 'mean', a[..., :3].mean((0, 1)).round(4), 'covered', round(float((a[..., 3] > 0).mean()), 3), round(time.time() - t, 1), flush=True)
def shell_(what, R, spp):
    G = load(); t = time.time(); S._mat.clear(); S.reset(); use = 'A' if what == 'A' else 'L'; out = {}
    for w in ONLY or ('shell', 'props'):
        im = image(w + what, R); a, b = split(G[w]); out[w] = (S.mesh(w, a, use, True, im, '_' + w, None, -H0), im)
        if b: S.mesh(w + '_rest', b, use, True, None, '_r', None, -H0)
    if what != 'A': S.mesh('chest', stage(G['chest'], what == 'L0'), 'L', False, None, '_c', xform(0. if what == 'L0' else 1.)); S.mesh('table', G['table'], 'L', False, None, '_t'); lights(what)
    other = [w for w in ('shell', 'props') if w not in out]
    for w in other: S.mesh(w, G[w], use, False, None, '_o', None, -H0)
    print(what, 'scene', round(time.time() - t, 1), flush=True)
    for w, (o, im) in out.items(): a = bake([o], im, 'emit' if what == 'A' else 'light', spp); np.save(f'{WORK}{w}_{what}.npy', a.astype(np.float16 if what == 'A' else np.float32)); print(w, what, R, spp, 'mean', a[..., :3].mean((0, 1)).round(4), 'covered', round(float((a[..., 3] > 0).mean()), 3), round(time.time() - t, 1), flush=True)
if __name__ == '__main__':
    kv = dict(x.split('=') for x in sys.argv[1:] if '=' in x); w = [x for x in sys.argv[1:] if '=' not in x]; R = int(kv.get('res', 1024)); spp = int(kv.get('spp', 32)); ONLY = kv['only'].split(',') if 'only' in kv else None
    if w[0] == 'geo': geo()
    if w[0] == 'near': [near(x, R, spp if x[0] == 'L' else int(kv.get('aa', 4))) for x in w[1:]]
    if w[0] == 'shell': [shell_(x, R, spp if x[0] == 'L' else int(kv.get('aa', 4))) for x in w[1:]]
