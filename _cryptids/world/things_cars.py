"""The cars of things.py as numbers: curves of the solid, lines drawn on it, what is fitted to it. z forward, y up, x to the car's left; meters. Made-up designs."""
import numpy as np
from things import *
from shapely.geometry import Polygon, Point, box as Box
from shapely.ops import unary_union
poly = lambda g: np.array((g if g.geom_type == 'Polygon' else max(g.geoms, key=lambda k: k.area)).exterior.coords)[:-1]
Aview = lambda P: [((x - z) / R2, y) for x, z, y in P]; Bview = lambda P: [((x + z) / R2, y) for x, z, y in P]
def hit(B, p, d, far=1.2):
    """from outside along d to the skin"""
    p, d = np.array(p, float), unit(np.array(d, float)); t = np.linspace(0, far, 800); P = p + d * t[:, None]; P[:, 0] = np.abs(P[:, 0]); f = B.f(*P.T); i = np.argmax(f < 0); 
    if f[i] >= 0: return p
    a, b = t[max(i - 1, 0)], t[i]
    for _ in range(20): m = (a + b) / 2; q = p + d * m; q[0] = abs(q[0]); a, b = (a, m) if B.f(*q[:, None])[0] < 0 else (m, b)
    return p + d * b
def fwd(a, tilt=0, turn=0): R = ry(turn) @ rx(-tilt) @ ry(-np.pi / 2); return lambda v, n: (v @ R.T + a, n @ R.T)
def arch(z, y, r, sq=2.0, flat=0, n=40): a = np.linspace(0, 2 * np.pi, n, endpoint=False); c, s = np.cos(a), np.sin(a); return [(z + np.sign(i) * abs(i) ** (2 / sq) * r, y + np.sign(j) * abs(j) ** (2 / sq) * (r - flat)) for i, j in zip(c, s)]
def doors(q, lower, dlo, split, frame=.045, cut=.034, end=None):
    """front and rear door as outlines in the side view: what lies below the windows, joined with the frame round the windows, parted at the middle post"""
    a = unary_union([Polygon(lower).buffer(0), Polygon(dlo).buffer(frame)]) if frame else Polygon(lower).buffer(0)
    for z in (q['zf'], q['zr']): a = a.difference(Polygon(arch(z, q['yw'], q['arch'] + cut, q.get('archsq', 2.0))))
    if end: a = a.intersection(Polygon([*end, (5, end[-1][1]), (5, end[0][1])]))
    r = [round_(poly(a.intersection(Polygon([*split, (5, split[-1][1]), (5, split[0][1])]))), .02)]; b = a.intersection(Polygon([*split, (-5, split[-1][1]), (-5, split[0][1])])); return r + ([round_(poly(b), .02)] if b.area > .1 else [])
def seat(O, x, y, z, w=.50, h=.62, back=.30, skin='cloth', head=True):
    O.add('seats', skin, *soft((x, y + .12 + h / 2, z - .20), (w * .96, h, .15), .055, rx(-back))); head and O.add('seats', skin, *soft((x, y + .19 + h, z - .33), (.27, .17, .11), .04, rx(-back)))
def lines(q, B, O):
    """the gaps between the parts for the middle distance: thin ribbons laid on the skin instead of cuts"""
    import embreex.rtcore_scene as rs; from embreex.mesh_construction import TriangleMesh
    K = np.concatenate([[p[1]] * len(p[4]) for p in O.p]); sc = rs.EmbreeScene(); TriangleMesh(sc, np.concatenate([p[2][p[4]] for p in O.p]).astype(np.float32)); under = lambda p, n: K[max(0, sc.run((p + n * .06).astype(np.float32)[None], (-n).astype(np.float32)[None], query='INTERSECT')[0])]
    s2 = 2 ** -.5; ray = dict(S=lambda u, v: ((1.5, v, u), (-1, 0, 0)), T=lambda u, v: ((u, 2.6, v), (0, -1, 0)), R=lambda u, v: ((u, v, -3.5), (0, 0, 1)), F=lambda u, v: ((u, v, 3.5), (0, 0, -1)))
    for view, P, closed, o in q.get('lines', []):
        P = np.array(P, float); P = np.vstack([P, P[:1]]) if closed else P
        from shapely.geometry import LineString
        P = np.array(LineString(P).simplify(.011).coords); Q = [P[0]]
        for a, b in zip(P[:-1], P[1:]): n = max(1, int(np.ceil(np.linalg.norm(b - a) / .34))); Q += [a + (b - a) * k / n for k in range(1, n + 1)]
        V, N = [], []
        for u, v in Q:
            if view != 'S' and u < 0: V.append(None); N.append(None); continue
            p, d = ray[view](u, v); h = hit(B, p, d, 4.5); ok = B.f(*h[:, None])[0] < .01; n = B.normals(np.array([h]))[0]; c = VIEW[view][1](np.array([h]), np.array([n]))[0]; y = o.get('y', (0, 9)); z = o.get('z', (-9, 9)); ok = ok and c and y[0] < h[1] < y[1] and z[0] < h[2] < z[1]; V.append(h if ok else None); N.append(n)
        w = o.get('w', .008) / 2; sk = o.get('skin', 'gap')
        for a, b, m, n in zip(V[:-1], V[1:], N[:-1], N[1:]):
            if a is None or b is None or np.linalg.norm(a - b) > .6 or (sk == 'gap' and under((a + b) / 2, unit(m + n)) not in ('paint', 'paint#')): continue
            t = unit(b - a); s0, s1 = unit(np.cross(m, t)) * w, unit(np.cross(n, t)) * w; v = np.array([a - s0, b - s1, b + s1, a + s0]) + np.array([m, n, n, m]) * (.013 if sk == 'gap' else .010); f = np.cross(v[1] - v[0], v[2] - v[0]) @ m > 0; O.add('body', sk, v, [m, n, n, m], [(0, 1, 2), (0, 2, 3)] if f else [(0, 2, 1), (0, 3, 2)], True, 'thin')
def fit(q, B, O, lv):
    if lv == 1: lines(q, B, O)
    side = lambda z, y: hit(B, (1.4, y, z), (-1, 0, 0)); front = lambda x, y: hit(B, (x, y, 3.4), (0, 0, -1), 4); back = lambda x, y: hit(B, (x, y, -3.4), (0, 0, 1), 4); up = lambda x, z: hit(B, (x, 2.3, z), (0, -1, 0), 2.2)
    # mirrors
    if 'mirror' in q:
        z, y, w, h = q['mirror']; p = side(z, y); c = p + [w * .5 + .035, .035, .02]
        if lv < 2:
            t = lambda V: V * np.where(V[:, 2:3] > 0, [[.80, .78, 1]], [[1, 1, 1]]); O.add('mirror*', q.get('mirskin', 'paint'), *soft(c, (w, h, .105), .036, ry(-.16) @ rx(.05), t), True)
            if lv == 0: R = ry(-.16); v = np.array([[-1, -1], [1, -1], [1, 1], [-1, 1]]) * [w * .5 - .022, h * .5 - .02]; V = np.concatenate([v, np.full((4, 1), -.0535)], 1) @ (ry(-.16) @ rx(.05)).T + c; O.add('mirror*', 'mirror', V, np.tile((ry(-.16) @ rx(.05)) @ [0, 0, -1.], (4, 1)), [(0, 2, 1), (0, 3, 2)], True); O.add('mirror*', 'plastic', *soft(p + [.03, .005, .015], (.12, .05, .07), .015), True)
        else: O.add('mirror*', q.get('mirskin', 'paint'), *facet(np.array([[-.5, -.5, -.5], [.5, -.5, -.5], [.5, .5, -.5], [-.5, .5, -.5], [0, 0, .5]]) * [w, h, .1] + c, [(0, 2, 1), (0, 3, 2), (0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)]), True)
    # handles
    for i, (z, y) in enumerate(q.get('handles', [])):
        if lv == 2: break
        l = q.get('handle', .20); a, b = side(z + l / 2, y + .004), side(z - l / 2, y); n = B.normals(np.array([(a + b) / 2]))[0]; m = (a + b) / 2 + n * .013; d = unit(a - b); up_ = unit(np.cross(d, n)); up_ = up_ if up_[1] > 0 else -up_; R = np.stack([n, up_, np.cross(n, up_)], 1); nm = 'door' + ('F' if i == 0 else 'R') + '*'
        if lv == 0:
            O.add(nm, q.get('hskin', 'paint'), *soft(m, (.026, .030, l), .011, R), True); k = np.arange(10) / 10 * 2 * np.pi; v = (a + b) / 2 + n * .0015 + np.outer(np.cos(k) * l * .30, d) + np.outer(np.sin(k) * .026, up_); t = [(0, j, j + 1) for j in range(1, 9)]; f = np.cross(v[1] - v[0], v[2] - v[0]) @ n > 0; O.add(nm, 'under', v, np.tile(n, (10, 1)), t if f else [x[::-1] for x in t], True)
        else: v = np.array([m + d * e * l / 2 + up_ * g * .015 for e, g in ((-1, -1), (1, -1), (1, 1), (-1, 1))]); t = [(0, 1, 2), (0, 2, 3)]; f = np.cross(v[1] - v[0], v[2] - v[0]) @ n > 0; O.add(nm, q.get('hskin', 'paint'), v, np.tile(n * .6 + up_ * .5, (4, 1)), t if f else [x[::-1] for x in t], True, 'thin')
    # wipers
    if lv == 0 and 'wipers' in q:
        for x0, x1 in q['wipers']:
            P = []
            for x in np.linspace(x0, x1, 5): t = (x - x0) / (x1 - x0); g = q['wipy'](abs(x)) + .012 + .055 * t; p = front(x, g); n = B.normals(np.array([[abs(p[0]), p[1], p[2]]]))[0]; P.append(p + n * [np.sign(p[0]) or 1, 1, 1] * .012)
            O.add('body', 'plastic', *tube(P, .007, 4)); a = P[0]; O.add('body', 'plastic', *tube([a + [0, -.02, .035], a + [0, .012, .01], P[2] + [0, .012, .008]], .009, 4))
    # front plate or its place, rear plate
    for nm, f, k in (('plateR', back, -1), ('plateF', front, 1)):
        if nm not in q: continue
        y = q[nm][0]; d = q[nm][1]; p = f(0, y); d = d + .030 * (lv > 0); w, h = .1525, .0765; tl = q[nm][2] if len(q[nm]) > 2 else 0; z = p[2] + k * d; v = np.array([[-w * k, y - h, z + k * tl * h], [w * k, y - h, z + k * tl * h], [w * k, y + h, z - k * tl * h], [-w * k, y + h, z - k * tl * h]]); O.add('body', 'plate' if nm == 'plateR' or q.get('frontplate') else 'plastic', v, np.tile([0, tl, k], (4, 1)), [(0, 1, 2), (0, 2, 3)])
        if lv == 0: O.add('body', 'plastic', v * [1.05, 1, 1] + np.array([[0, -.005, -k * .003], [0, -.005, -k * .003], [0, .005, -k * .003], [0, .005, -k * .003]]), np.tile([0, tl, k], (4, 1)), [(0, 1, 2), (0, 2, 3)])
    # head lamps: bowls behind the glass
    if lv == 0:
        for x, y, r, kind in q.get('bowls', []):
            p = front(x, y); c = p - [0, 0, q.get('bowld', .030)]; W = fwd(c, 0, q.get('bowlt', .25) * min(1, x)); T_ = Out(); T_.add('lampF*', 'bowl', *spin([(-.034, .004), (-.020, r * .72), (.004, r)], 10)); T_.p = [(a, b, v, -n, t[:, ::-1], ao) for a, b, v, n, t, ao in T_.p]; T_.p = [(a, b, v, np.where(n[:, :1] < 0, -n, n), t[:, ::-1], ao) for a, b, v, n, t, ao in T_.p]
            T_.add('lampF*', 'barrel', *spin([(.003, r * 1.12), (-.055, r * 1.16)], 10)); T_.add('lampF*', 'chrome' if kind != 'amber' else 'amber', *spin([(.004, r), (.003, r * 1.12)], 10)); T_.add('lampF*', 'glass' if kind == 'eye' else 'amber' if kind == 'amber' else 'bulb', *spin([(.004, .001), (-.004, r * .36), (-.022, r * .52)] if kind == 'eye' else [(-.004, .001), (-.02, .011)], 7)); T_.move(W)
            for a, b, v, n, t, ao in T_.p: O.add(a, b, v, n, t, True)
        for x, y, r in q.get('tails', []):
            p = back(x, y); c = p + [0, 0, .026]; W = fwd(c, 0, np.pi - .2 * x); T_ = Out(); T_.add('lampR*', 'redin', *spin([(-.02, .004), (0, r)], 10)); T_.add('lampR*', 'bowl', *spin([(-.004, .001), (-.016, .014)], 6)); T_.move(W)
            for a, b, v, n, t, ao in T_.p: O.add(a, b, v, n, t, True)
        # grille bars that follow the nose
        for y, x0, x1, h, sk, d in q.get('bars', []):
            X = np.linspace(x0, x1, 7); Pz = np.array([front(x, y)[2] for x in X]) - d; R = np.array([[[x, y - h / 2, z - .016], [x, y - h / 2, z - .002], [x, y - h * .1, z], [x, y + h / 2, z - .004], [x, y + h / 2, z - .018]] for x, z in zip(X, Pz)]).transpose(1, 0, 2); v, n, t = grid(R); s_ = n[:, 2].mean() < 0; O.add('body', sk, v, -n if s_ else n, t[:, ::-1] if s_ else t, True)
        for x, y0, y1, w, sk, d in q.get('posts', []):
            Y = np.linspace(y0, y1, 4); Pz = np.array([front(x, y)[2] for y in Y]) - d; R = np.array([[[x - w / 2, y, z - .014], [x - w / 2, y, z], [x + w / 2, y, z], [x + w / 2, y, z - .014]] for y, z in zip(Y, Pz)]); v, n, t = grid(R); s_ = n[:, 2].mean() < 0; O.add('body', sk, v, -n if s_ else n, t[:, ::-1] if s_ else t, x > .01)
    # from the middle distance two bars of chrome are enough
    if lv == 1:
        for y, x0, x1, h, sk, d in q.get('bars', []):
            if sk != 'chrome': continue
            X = np.linspace(x0, x1, 3); Z = [front(x, y)[2] + .004 for x in X]; [O.add('body', sk, [(X[i], y - h / 2, Z[i]), (X[i + 1], y - h / 2, Z[i + 1]), (X[i + 1], y + h / 2, Z[i + 1]), (X[i], y + h / 2, Z[i])], np.tile([0, .25, 1.], (4, 1)), [(0, 1, 2), (0, 2, 3)], True, 'thin') for i in range(2)]
    # inside
    if lv == 0:
        s = q['seats']; sk = q.get('seatskin', 'cloth'); [seat(O, x, s['y'], s['front'], .50, s.get('h', .60), skin=sk) for x in (.37, -.37)]
        for zb, w in s.get('rear', []): O.add('seats', sk, *soft((0, s['y'] + .36, zb - .18), (w, s.get('hr', .54), .14), .05, rx(-.38))); [O.add('seats', sk, *soft((x, s['y'] + .17 + s.get('hr', .54), zb - .31), (.24, .13, .10), .035, rx(-.35)), True) for x in (.36,)]
        yd, zd = q['dash']; O.add('dash', 'dash', *soft((0, yd - .14, zd), (1.36, .30, .46), .07)); O.add('dash', 'dash', *soft((.37, yd + .035, zd - .13), (.36, .09, .16), .035)); c = np.array([.37, yd + .02, zd - .33]); a = np.arange(13) / 12 * 2 * np.pi; T_ = rx(.42); O.add('dash', 'dash', *tube(np.stack([np.cos(a) * .185, np.sin(a) * .185, 0 * a], 1) @ T_.T + c, .015, 4, False)); O.add('dash', 'dash', *soft(c + [0, -.005, .012], (.35, .055, .03), .012, T_)); O.add('dash', 'dash', *soft((0, q['ws_top'][0] - .045, q['ws_top'][1] - .02), (.24, .06, .03), .012))
        if 'shelf' in q: x, y, z0, z1 = q['shelf']; O.add('seats', 'dash', *soft((0, y, (z0 + z1) / 2), (x * 2, .04, abs(z1 - z0)), .012))
    if lv == 0 and 'fuel' in q:
        z, y, sg = q['fuel']; w, h = .085, .08; P = round_([(z - w, y - h), (z + w, y - h), (z + w, y + h), (z - w, y + h)], .03, 2); I = grow(P, -.006, 2); at = lambda a, b: hit(B, (1.4, b, a), (-1, 0, 0)) + [.0012, 0, 0]; k = len(P); q_ = [at(*p) for p in P]; j = [at(*min(I, key=lambda c: (c[0] - p[0]) ** 2 + (c[1] - p[1]) ** 2)) for p in P]; v = np.array(q_ + j) * [sg, 1, 1]; t = [x for i in range(k) for x in ((i, (i + 1) % k, k + (i + 1) % k), (i, k + (i + 1) % k, k + i))]; f = np.cross(v[t[0][1]] - v[t[0][0]], v[t[0][2]] - v[t[0][0]])[0] * sg > 0; O.add('body', 'gap', v, np.tile([sg, 0, 0], (len(v), 1)), t if f else [x[::-1] for x in t])
    if lv < 2 and 'fin' in q: z, x = q['fin']; p = up(x, z); O.add('body', 'paint', *facet(np.array([[-.020, -.006, .085], [.020, -.006, .085], [.020, -.006, -.060], [-.020, -.006, -.060], [0, .042, -.056], [0, .036, -.022]]) + p, [(0, 1, 5), (1, 2, 4), (1, 4, 5), (2, 3, 4), (3, 0, 5), (3, 5, 4)]))
    if lv == 0 and 'mast' in q: z, x = q['mast']; p = up(x, z); O.add('body', 'plastic', *tube([p, p + [0, .07, -.05], p + [0, .22, -.19]], [.012, .006, .003], 4))
    if lv < 2 and 'wire' in q: z, x = q['wire']; p = up(abs(x), z) * [np.sign(x), 1, 1]; O.add('body', 'gloss', *tube([p, p + [0, .05, -.004], p + [0, .72, -.10]], [.011, .004, .0025], 4 if lv == 0 else 3))
    if lv == 1:
        s = q['seats']; bx = lambda c, w, h, d, t: O.add('seats', q.get('seatskin', 'cloth'), *facet((np.array([[x, y, z] for x in (-1, 1) for y in (0, 1) for z in (-1, 1)]) * [w / 2, h, d / 2]) @ rx(-t).T + c, [(0, 1, 3), (0, 3, 2), (4, 6, 7), (4, 7, 5), (1, 5, 7), (1, 7, 3), (0, 2, 6), (0, 6, 4), (2, 3, 7), (2, 7, 6)]))
        for x in (.37, -.37): bx((x, s['y'] + .12, s['front'] - .1), .46, s.get('h', .6) + .20, .14, .30)
        for zb, w in s.get('rear', []): bx((0, s['y'] + .12, zb - .08), w, s.get('hr', .54) + .08, .14, .38)
        yd, zd = q['dash']; bx((0, yd - .28, zd), 1.36, .28, .44, 0)
    for x, y, z, r, l in q.get('exhaust', []):
        if lv == 0: O.add('body', 'satin', *tube([(x, y, z + l), (x, y, z)], r, 10, False)); O.add('body', 'well', *(lambda a: (a[0], -a[1], a[2][:, ::-1]))(tube([(x, y, z + l), (x, y, z)], r * .88, 10, False)))
    for g in q.get('more', []): g(q, B, O, lv)
# ---------- the lines that every car has, from its outlines ----------
def dress(q, s):
    """s: outlines by name. dlo: all side glass in one, panes: where the posts stand [(z below, z above, width, skin before), ...] front to back"""
    if len(q.get('crease', [])) > 1: h = max(b for _, b in q['crease'][1]['h']); q['crease'][1]['h'] = [(q['zf'] + .25, 0), (q['zf'] - .15, h), (q['zr'] + .15, h), (q['zr'] - .25, 0)]
    F, dlo = [], Polygon(round_(s['dlo'], s.get('dr', .025))); f = lambda *a: F.append(a); y0, y1 = q['yb'][0][1] - .2, q['size'][1]; arF, arR = [arch(z, q['yw'], q['arch'], q.get('archsq', 2.0)) for z in (q['zf'], q['zr'])]; q['arches'] = dict(F=arF, R=arR)
    if 'clad' in s: f('below', 'X', line(s['clad']), dict(skin='plastic')); [f('fill', 'S', arch(z, q['yw'], q['arch'] + s['cladw'], q.get('archsq', 2.0)), dict(skin='plastic')) for z in (q['zf'], q['zr'])]; q['lipskin'] = 'plastic'
    f('below', 'X', line(s['sill']), dict(skin='under'))
    for i, d in enumerate(doors(q, s['low'], poly(dlo), s['split'], s.get('frame', .045), s.get('cut', .034), s.get('end'))): nm = 'door' + 'FR'[i] + '*'; f('gap', 'S', d, dict(part=nm, lv=1))
    if 'cowl' in s: f('fill', 'T', s['cowl'], dict(skin='plastic', lv=1))
    f('gap', 'T', round_(s['hood'], .02), dict(part='hood', lv=1))
    if 'trunkT' in s: f('gap', 'T', s['trunkT'], dict(part='trunk', y=(.9, 9), lv=1))
    if 'trunkR' in s: f('gap', 'R', s['trunkR'], dict(part='trunk', y=s.get('trunky', (0, 9)), lv=1))
    for k, v, nm in (('ws', 'F', 'glassW'), ('bl', 'R', 'glassB')):
        if k in s: g = round_(s[k], s.get('gr', .02)); sk = s.get(k + 'skin', 'glass'); f('fill', v, g, dict(part=nm, skin='frit', lv=1)); f('fill', v, grow(g, -.022), dict(part=nm, skin=sk, lv=1)); f('fill', v, grow(g, -.012), dict(part=nm, skin='far', **{'from': 2}))
    f('fill', 'S', grow(poly(dlo), s.get('seal', .013)), dict(skin=s.get('sealskin', 'gloss'), lv=1)); f('fill', 'S', poly(dlo), dict(skin='far', **{'from': 2}))
    if s.get('sealskin') == 'chrome': f('fill', 'S', grow(poly(dlo), .003), dict(skin='gloss', lv=1))
    ps = [(9, 9, 0, 'glass')] + s['panes'] + ([(-9, -9, 0, 'glass')] if s['panes'][-1][0] > -5 else [])
    for i in range(len(ps) - 1):
        a, b = ps[i], ps[i + 1]; slab = Polygon([(a[0] - a[2] / 2, y0), (a[1] - a[2] / 2, y1), (b[1] + b[2] / 2, y1), (b[0] + b[2] / 2, y0)]); g = dlo.buffer(-.004).intersection(slab)
        if g.area > .004: f('fill', 'S', round_(poly(g), .016), dict(part=s['names'][i] if 'names' in s else 'glass' + 'FRQQ'[i] + '*', skin=b[3], lv=0))
    from shapely.geometry import LineString
    f('fill', 'S', poly(dlo), dict(part='glassF*', skin='glass', lv=1, **{'from': 1})); posts = []
    if ps[-1][3] == 'tint': a = [p for p in s['panes'] if p[0] > -5][0 if len(s['panes']) < 4 else 1]; f('fill', 'S', poly(dlo.intersection(Polygon([(a[0], y0), (a[1], y1), (-9, y1), (-9, y0)]))), dict(part='glassR*', skin='tint', lv=1, **{'from': 1}))
    for p in s['panes']:
        if p[2] > 0: c = LineString([(p[0], y0), (p[1], y1)]).intersection(dlo.buffer(.012)); posts.append(('S', list(c.coords), False, dict(w=p[2], skin='gloss')))
    for e in s.get('slits', []): f('slit', e[0], e[1], dict(dict(lv=1), **(e[2] if len(e) > 2 else {})))
    for e in s.get('fills', []): f('fill', e[0], round_(e[1], e[3] if len(e) > 3 else .012), e[2])
    if 'lampF' in s: v, P = s['lampF']; f('fill', v, round_(P, .006), dict(part='lampF*', skin='house', lv=0)); f('fill', v, round_(P, .006), dict(part='lampF*', skin='lampf', **{'from': 1}))
    if 'lampR' in s: v, P = s['lampR']; f('fill', v, round_(P, .012), dict(part='lampR*', skin='redr', lv=0)); I = Polygon(round_(P, .012)).buffer(-.011); f('fill', v, round_(poly(I), .010), dict(part='lampR*', skin='redin', lv=0)); u, w = s.get('clear', (.0, .30)); y = [k[1] for k in P]; h = max(y) - min(y); c = I.buffer(-.004).intersection(Box(-9, min(y) + h * u, 9, min(y) + h * w)); c.area > 4e-4 and f('fill', v, round_(poly(c), .005), dict(part='lampR*', skin='rear', lv=0)); f('fill', v, round_(P, .008), dict(part='lampR*', skin='redd', **{'from': 1}))
    if 'roofline' in s: f('slit', 'T', s['roofline'], dict(w=.012, skin='seal', lv=1))
    for e in s.get('last', []): F.append(e)
    q['lines'] = posts; G = []
    for op in F:
        o = op[3] if len(op) > 3 else {}
        if op[0] in ('gap', 'slit') and o.get('lv', 2) >= 1 and o.get('w') != .022: q['lines'].append((op[1], op[2], op[0] == 'gap', o)); op = (*op[:3], dict(o, lv=0))
        elif op[0] == 'fill' and o.get('lv') == 1 and (o.get('skin') in ('redd', 'frit', 'gloss') or (o.get('skin') in ('plastic', 'chrome') and op[1] == 'F') or (o.get('skin') == 'plastic' and op[1] == 'T' and 'bed' not in str(q.get('more')))): op = (*op[:3], dict(o, lv=0))
        G.append(op)
    F = G; F += [('hole', 'X', arF), ('hole', 'X', arR)]; q['ops'] = F; q['inset'] = {**{('lampF', 'house'): (.055, 'gloss', 'lens'), ('lampR', 'redin'): (.016, 'redin', 'red'), 'mesh': ((0, 0, -.03), 'plastic', None), 'paint#': ((0, 0, .02), 'paint', None)}, **s.get('inset', {})}; q['fit'] = fit; q['side0'] = lambda z: float(Body(q).W(np.array([z]))[0]) + .002; return q
bow = lambda P, n=4: curve(P, n).tolist()
# ====================================================================== a mid-size sedan of about 2012
def sedan():
    q = dict(name='sedan', fcrease=[dict(y=[(0, .475), (.9, .505)], h=[(0, .007), (.9, .012)], up=.05, dn=.08)], rcrease=[dict(y=[(0, .53), (.9, .545)], h=[(0, .009), (.9, .011)], up=.05, dn=.09)], plateF=(.505, .017, 0), frontplate=1, fuel=(-1.66, .775, -1), fin=(-.93, 0), size=(.915, 1.47, 2.41), zf=1.44, zr=-1.34, yw=.328, tire=(.332, .215, .224), rim='ten', arch=.372, track=.787, wellx=.56, faces=[1720, 640, 150],
        top=[(2.42, .66), (2.25, .752), (2.0, .825), (1.6, .905), (1.2, .955), (.95, .985), (0, .97), (-1.2, 1.0), (-1.7, 1.065), (-2.0, 1.08), (-2.3, 1.07), (-2.42, 1.055)], crown=[(2.3, .05), (1.5, .035), (1.0, .03), (0, .03), (-1.5, .02), (-2.2, .03)],
        W=[(2.4, .80), (2.0, .868), (1.44, .895), (.6, .898), (0, .902), (-.7, .905), (-1.34, .900), (-1.9, .868), (-2.4, .80)], yU=.74, hU=.22, tU=.075, yL=.58, hL=.36, tL=.058, bottom=[(2.4, .23), (1.9, .175), (1.0, .17), (-1.0, .175), (-1.8, .21), (-2.4, .28)],
        crease=[dict(y=[(2.1, .70), (1.4, .772), (0, .80), (-1.3, .845), (-2.2, .875)], h=[(2.25, 0), (1.7, .006), (.5, .010), (-1.3, .013), (-2.1, .006)], up=.07, dn=.10), dict(y=[(1.0, .30), (-.9, .37)], h=[(1.15, 0), (.8, .008), (-.5, .011), (-.95, 0)], up=.05, dn=.05)],
        hood=[dict(x=[(2.2, .42), (1.0, .60)], h=[(2.3, .002), (1.9, .010), (1.0, .009), (.8, 0)], w=.11)], flare=(.012, .055),
        front=[(.17, 2.26), (.25, 2.33), (.36, 2.375), (.47, 2.395), (.56, 2.395), (.64, 2.375), (.72, 2.335), (.80, 2.26)], planF=(.30, 3.2, .85), rear=[(.2, -2.28), (.3, -2.34), (.45, -2.39), (.58, -2.395), (.66, -2.365), (.72, -2.34), (.85, -2.33), (.98, -2.33), (1.07, -2.345), (1.12, -2.36)], planR=(.26, 3.0, .85),
        ws=[(.92, 1.12), (1.0, .985), (1.2, .655), (1.41, .28), (1.5, .11)], cw=.17, roof=[(.5, 1.36), (.25, 1.425), (0, 1.452), (-.35, 1.462), (-.8, 1.44), (-1.1, 1.40), (-1.4, 1.34)], cr=.11, bl=[(1.0, -1.86), (1.08, -1.70), (1.25, -1.36), (1.40, -1.07), (1.5, -.88)], cb=.10,
        yb=[(1, .94), (-1.3, .99)], yt=1.36, gb=[(1.1, .80), (.3, .815), (-.5, .81), (-1.3, .765), (-1.9, .70)], gt=[(1.0, .60), (.2, .60), (-.4, .595), (-1.2, .555), (-1.9, .50)], bulge=.018, k=dict(top=.06, front=.16, rear=.14, roof=.12, side=.07, join=.02, bl=.10, bot=.05),
        mirror=(.70, .985, .19, .135), handles=[(.02, .845), (-.90, .868)], wipers=[(.62, .08), (-.02, -.58)], wipy=lambda x: 1.0 - .05 * x * x, plateR=(.80, -.003, -.05), bowls=[(.60, .690, .040, 'eye'), (.71, .705, .036, 'bulb'), (.785, .725, .022, 'amber')], tails=[(.66, .90, .05)], bars=[(.645, 0, .43, .010, 'chrome', .010), (.678, 0, .42, .010, 'chrome', .010), (.33, 0, .47, .012, 'plastic', .012)],
        seats=dict(front=.02, y=.34, rear=[(-.98, 1.24)]), dash=(.965, .78), ws_top=(1.40, .24), shelf=(.56, 1.03, -1.32, -1.75), exhaust=[(-.55, .27, -2.33, .03, .25)])
    s = dict(dlo=[(.80, .962), (.50, 1.155), (.18, 1.330), (-.25, 1.366), (-.70, 1.347), (-1.02, 1.28), (-1.29, 1.125), (-1.36, 1.045), (-1.28, 1.008), (-.3, .985)], panes=[(-.145, -.12, .14, 'glass'), (-.995, -.965, .03, 'glass')], names=['glassF*', 'glassR*', 'body'],
        low=[(.90, .285), (.955, .50), (.945, .75), (.86, .955), (-1.30, 1.01), (-1.285, .85), (-1.20, .74), (-.90, .285)], split=[(-.165, .2), (-.14, .9), (-.115, 1.45)], sill=[(2.4, 0.279), (1.9, 0.216), (-1.9, 0.231), (-2.4, 0.329)],
        cowl=[(-.1, .95), (.35, .94), (.74, .86), (.775, .93), (.735, .985), (.35, 1.05), (-.1, 1.07)], hood=[(-.3, 1.075), (.35, 1.055), (.70, .995), (.748, 1.03), (.738, 1.3), (.705, 1.7), (.66, 2.0), (.60, 2.20), (.40, 2.295), (-.3, 2.33)],
        trunkT=[(-.3, -1.715), (.5, -1.68), (.635, -1.73), (.655, -1.9), (.645, -2.2), (.63, -2.7), (-.3, -2.7)], trunkR=[(-.3, .70), (.47, .70), (.505, .74), (.51, .95), (.62, .99), (.635, 1.4), (-.3, 1.4)], trunky=(.6, 1.075),
        ws=[(-.1, 1.004), (.3, 1.0), (.55, .987), (.715, .965), (.735, .985), (.68, 1.08), (.60, 1.24), (.548, 1.362), (.53, 1.383), (.3, 1.402), (-.1, 1.408)], bl=[(-.1, 1.105), (.5, 1.09), (.625, 1.075), (.64, 1.095), (.56, 1.25), (.50, 1.36), (.47, 1.378), (-.1, 1.395)],
        slits=[('S', [(1.755, .50), (1.80, .60), (1.90, .715)], dict(z=(1.6, 2.2))), ('S', [(-1.68, .50), (-1.74, .62), (-1.90, .66), (-2.3, .665)], dict(z=(-2.5, -1.6))), ('R', [(1.0, .665), (.5, .675), (-.1, .675)], dict(y=(.6, .7)))], roofline=[(.563, .20), (.574, -.3), (.548, -1.05)],
        fills=[('F', [(-.1, .600), (.41, .610), (.475, .650), (.455, .712), (-.1, .727)], dict(skin='chrome', lv=1), .02), ('F', [(-.1, .613), (.405, .622), (.458, .652), (.44, .701), (-.1, .714)], dict(skin='mesh')), ('F', [(-.1, .262), (.42, .262), (.52, .30), (.50, .385), (-.1, .395)], dict(skin='mesh'), .02), ('F', [(.60, .30), (.745, .325), (.755, .405), (.62, .385)], dict(skin='plastic', lv=1), .02),
            ('R', [(-.1, .712), (.24, .712), (.27, .882), (-.1, .892)], dict(part='trunk', skin='paint#', lv=0)), ('R', [(-.1, .900), (.37, .893), (.39, .917), (-.1, .926)], dict(part='trunk', skin='chrome', lv=1), .006), ('R', [(.50, .42), (.68, .43), (.68, .465), (.50, .455)], dict(skin='redd', lv=1))],
        lampF=('A', bow([(-1.285, .655), (-1.12, .640), (-.97, .655), (-.84, .70), (-.735, .775)]) + bow([(-.80, .792), (-.95, .768), (-1.12, .738), (-1.29, .700)])), lampR=('B', bow([(-1.31, .83), (-1.1, .815), (-.97, .82), (-.82, .865), (-.745, .945)]) + bow([(-.80, .985), (-.97, .988), (-1.12, .978), (-1.31, .955)])))
    return dress(q, s)
# ====================================================================== a compact hatchback of about 2013
def hatch():
    q = dict(name='hatch', fcrease=[dict(y=[(0, .525), (.9, .56)], h=[(0, .008), (.9, .013)], up=.05, dn=.07)], rcrease=[dict(y=[(0, .52), (.9, .54)], h=[(0, .010), (.9, .012)], up=.05, dn=.09)], plateF=(.535, .017, 0), frontplate=1, fuel=(-1.62, .80, 1), mast=(-1.42, 0), size=(.89, 1.48, 2.13), zf=1.27, zr=-1.37, yw=.313, tire=(.317, .205, .216), rim='twin', arch=.357, track=.770, wellx=.55, faces=[1700, 620, 150],
        top=[(2.14, .665), (2.02, .755), (1.8, .845), (1.45, .930), (1.1, .985), (.9, 1.005), (0, .985), (-1.2, 1.02), (-1.8, 1.03), (-2.0, 1.02), (-2.14, 1.0)], crown=[(2.05, .06), (1.5, .04), (1.0, .03), (0, .03), (-2.2, .03)],
        W=[(2.12, .79), (1.8, .845), (1.27, .876), (.6, .876), (0, .880), (-.7, .885), (-1.37, .884), (-1.8, .862), (-2.12, .81)], yU=.76, hU=.24, tU=.085, yL=.58, hL=.36, tL=.055, bottom=[(2.1, .21), (1.75, .165), (1.0, .16), (-1.0, .165), (-1.7, .20), (-2.1, .27)],
        crease=[dict(y=[(1.9, .70), (1.2, .775), (0, .835), (-1.3, .905), (-2.0, .945)], h=[(1.95, 0), (1.4, .006), (.5, .010), (-1.3, .014), (-1.95, .004)], up=.06, dn=.10), dict(y=[(.9, .30), (-.9, .40)], h=[(1.0, 0), (.7, .008), (-.6, .013), (-.95, 0)], up=.06, dn=.05)],
        hood=[dict(x=[(1.95, .36), (1.0, .56)], h=[(2.05, .002), (1.7, .010), (1.0, .009), (.8, 0)], w=.10)], flare=(.014, .055),
        front=[(.17, 1.99), (.24, 2.06), (.34, 2.105), (.46, 2.125), (.56, 2.12), (.64, 2.095), (.72, 2.05), (.80, 1.97)], planF=(.32, 2.9, .85), rear=[(.2, -2.02), (.3, -2.075), (.42, -2.115), (.56, -2.125), (.64, -2.10), (.70, -2.075), (.85, -2.07), (.95, -2.062), (1.05, -2.03)], planR=(.22, 3.0, .85),
        ws=[(.93, 1.155), (1.02, 1.00), (1.22, .665), (1.43, .29), (1.52, .12)], cw=.17, roof=[(.45, 1.39), (.2, 1.445), (-.1, 1.470), (-.5, 1.475), (-1.0, 1.455), (-1.5, 1.41), (-1.95, 1.345)], cr=.10, bl=[(.95, -2.04), (1.05, -2.00), (1.2, -1.915), (1.38, -1.77), (1.5, -1.66)], cb=.13,
        yb=[(1, .955), (-1.3, 1.02)], yt=1.38, gb=[(1.1, .785), (.3, .80), (-.5, .80), (-1.4, .765), (-2.0, .70)], gt=[(1.0, .60), (.2, .60), (-.4, .60), (-1.2, .57), (-2.0, .51)], bulge=.02, k=dict(top=.05, front=.16, rear=.12, roof=.11, side=.07, join=.035, bl=.07, bot=.05),
        mirror=(.79, 1.005, .185, .135), handles=[(.0, .885), (-.93, .925)], wipers=[(.60, .06), (-.02, -.58)], wipy=lambda x: 1.018 - .05 * x * x, plateR=(.79, -.003, .05), bowls=[(.585, .700, .042, 'eye'), (.69, .725, .034, 'bulb'), (.755, .748, .02, 'amber')], tails=[(.70, .96, .045)], bars=[(.31, 0, .50, .014, 'plastic', .010), (.37, 0, .50, .014, 'plastic', .010), (.665, 0, .40, .012, 'chrome', .008)],
        seats=dict(front=.02, y=.33, rear=[(-.92, 1.20)]), dash=(.985, .80), ws_top=(1.42, .25), shelf=(.52, 1.0, -1.25, -1.85), exhaust=[(-.52, .25, -2.07, .027, .25)])
    s = dict(dlo=[(.90, .985), (.60, 1.175), (.24, 1.350), (-.2, 1.387), (-.75, 1.372), (-1.15, 1.325), (-1.48, 1.235), (-1.60, 1.155), (-1.48, 1.085), (-.9, 1.05), (0, 1.012)], panes=[(-.125, -.10, .13, 'glass'), (-1.06, -1.02, .05, 'glass')], names=['glassF*', 'glassR*', 'body'], end=[(-1.33, .2), (-1.31, 1.06), (-1.06, 1.5)],
        low=[(.92, .28), (.975, .50), (.965, .78), (.90, .985), (-1.30, 1.06), (-1.30, .88), (-1.22, .74), (-.93, .28)], split=[(-.145, .2), (-.12, .9), (-.095, 1.45)], sill=[(2.1, 0.259), (1.75, 0.206), (-1.7, 0.226), (-2.1, 0.319)],
        cowl=[(-.1, .97), (.35, .955), (.73, .875), (.765, .945), (.725, 1.0), (.35, 1.07), (-.1, 1.09)], hood=[(-.3, 1.095), (.35, 1.075), (.69, 1.01), (.735, 1.045), (.722, 1.3), (.685, 1.6), (.63, 1.82), (.55, 1.97), (.38, 2.03), (-.3, 2.06)],
        trunkR=[(-.3, .665), (.56, .665), (.60, .70), (.595, .82), (.63, .86), (.665, 1.05), (.59, 1.30), (.54, 1.40), (.49, 1.435), (-.3, 1.45)],
        ws=[(-.1, 1.025), (.3, 1.02), (.55, 1.005), (.70, .985), (.72, 1.005), (.67, 1.10), (.60, 1.255), (.552, 1.378), (.53, 1.40), (.3, 1.42), (-.1, 1.426)], bl=[(-.1, 1.055), (.50, 1.05), (.60, 1.06), (.61, 1.09), (.535, 1.29), (.50, 1.355), (.45, 1.375), (-.1, 1.388)],
        slits=[('S', [(1.575, .48), (1.61, .60), (1.70, .72)], dict(z=(1.4, 2.0))), ('S', [(-1.70, .48), (-1.77, .62), (-1.95, .655), (-2.2, .655)], dict(z=(-2.5, -1.6)))], roofline=[(.565, .20), (.575, -.3), (.562, -1.0), (.53, -1.62)],
        fills=[('F', [(-.1, .632), (.39, .642), (.44, .665), (.42, .700), (-.1, .712)], dict(skin='mesh')), ('F', [(-.1, .25), (.46, .25), (.55, .29), (.50, .43), (-.1, .45)], dict(skin='mesh'), .025), ('F', [(.60, .29), (.735, .32), (.745, .42), (.63, .40)], dict(skin='plastic', lv=1), .02),
            ('R', [(-.1, .702), (.24, .702), (.27, .872), (-.1, .884)], dict(part='trunk', skin='paint#', lv=0)), ('R', [(-.1, .15), (.66, .15), (.60, .40), (-.1, .40)], dict(skin='plastic', lv=1), .03), ('R', [(.55, .47), (.70, .48), (.70, .51), (.55, .50)], dict(skin='redd', lv=1))],
        lampF=('A', bow([(-1.105, .672), (-.98, .655), (-.84, .675), (-.72, .735), (-.60, .845)]) + bow([(-.665, .855), (-.80, .815), (-.95, .765), (-1.105, .725)])), lampR=('B', bow([(-.975, .845), (-.86, .835), (-.76, .87), (-.675, .985), (-.64, 1.06)]) + bow([(-.72, 1.085), (-.82, 1.085), (-.90, 1.075), (-.935, .97)])))
    def spoiler(q, B, O, lv): 
        if lv < 2: X = np.linspace(-.52, .52, 9); P = np.array([[[x, 1.408 - .10 * x * x, -1.60 + .10 * x * x], [x, 1.402 - .10 * x * x, -1.72 + .13 * x * x], [x, 1.390 - .10 * x * x, -1.795 + .16 * x * x], [x, 1.362 - .10 * x * x, -1.79 + .16 * x * x], [x, 1.345 - .10 * x * x, -1.70 + .13 * x * x]] for x in X]).transpose(1, 0, 2); v, n, t = grid(P[::-1] if False else P); up_ = n[:9, 1].mean() < 0; O.add('trunk', 'paint', v, -n if up_ else n, t[:, ::-1] if up_ else t); O.add('trunk', 'redd', np.array([[-.12, 1.370, -1.797], [.12, 1.370, -1.797], [.12, 1.383, -1.799], [-.12, 1.383, -1.799]]), np.tile([0, 0, -1.], (4, 1)), [(0, 2, 1), (0, 3, 2)])
    q['more'] = [spoiler]; return dress(q, s)
def rails(x, z0, z1, h=.045, r=.013, sk='satin'):
    """bars along the roof"""
    def f(q, B, O, lv):
        if lv > 1: return
        Z = np.linspace(z0, z1, [7, 4][lv]); top = lambda z: hit(B, (x, 2.4, z), (0, -1, 0), 2.2)[1]; P = [[x, top(z0) - .005, z0 + .03]] + [[x, top(z) + h, z] for z in Z] + [[x, top(z1) - .005, z1 - .03]]; O.add('body', sk, *tube(P, r, 5 if lv == 0 else 3, False), True)
    return f
# ====================================================================== a family SUV of about 2014
def suv():
    q = dict(name='suv', fcrease=[dict(y=[(0, .575), (.9, .60)], h=[(0, .009), (.9, .014)], up=.05, dn=.08)], rcrease=[dict(y=[(0, .62), (.9, .635)], h=[(0, .010), (.9, .012)], up=.05, dn=.09)], plateF=(.585, .016, 0), frontplate=1, fuel=(-1.72, .93, -1), fin=(-1.72, 0), size=(.985, 1.79, 2.48), zf=1.525, zr=-1.335, yw=.372, tire=(.377, .245, .246), rim='twin', arch=.425, track=.835, wellx=.60, faces=[1675, 620, 150],
        top=[(2.49, .84), (2.36, .945), (2.05, 1.045), (1.6, 1.105), (1.2, 1.135), (.9, 1.145), (0, 1.13), (-1.5, 1.16), (-2.1, 1.15), (-2.48, 1.12)], crown=[(2.4, .055), (1.5, .035), (0, .03), (-2.4, .03)],
        W=[(2.47, .86), (2.0, .938), (1.525, .960), (.6, .958), (0, .962), (-.7, .966), (-1.335, .963), (-1.9, .940), (-2.47, .87)], yU=.92, hU=.26, tU=.085, yL=.70, hL=.42, tL=.05, bottom=[(2.4, .28), (1.95, .22), (1.0, .215), (-1.0, .22), (-1.9, .245), (-2.4, .33)],
        crease=[dict(y=[(2.1, .90), (1.4, .955), (0, .99), (-1.3, 1.02), (-2.2, 1.04)], h=[(2.3, 0), (1.7, .008), (.5, .011), (-1.3, .013), (-2.1, .006)], up=.08, dn=.10), dict(y=[(1.0, .42), (-.9, .47)], h=[(1.2, 0), (.6, .006), (-.3, .007), (-.95, 0)], up=.09, dn=.07)],
        hood=[dict(x=[(2.3, .40), (1.1, .62)], h=[(2.38, .002), (2.0, .013), (1.1, .011), (.9, 0)], w=.11)], flare=(.018, .06),
        front=[(.22, 2.33), (.30, 2.39), (.42, 2.445), (.56, 2.465), (.70, 2.465), (.84, 2.44), (.94, 2.39), (1.02, 2.30)], planF=(.27, 3.2, .9), rear=[(.24, -2.32), (.34, -2.40), (.46, -2.455), (.60, -2.47), (.70, -2.45), (.76, -2.425), (.95, -2.42), (1.10, -2.41), (1.2, -2.385)], planR=(.20, 3.2, .9),
        ws=[(1.05, 1.265), (1.15, 1.11), (1.4, .745), (1.67, .345), (1.8, .16)], cw=.17, roof=[(.5, 1.655), (.2, 1.725), (-.2, 1.755), (-.9, 1.76), (-1.6, 1.73), (-2.2, 1.675)], cr=.09, bl=[(1.05, -2.405), (1.2, -2.37), (1.4, -2.29), (1.65, -2.14), (1.8, -2.03)], cb=.11,
        yb=[(1, 1.13), (-2, 1.17)], yt=1.655, gb=[(1.2, .855), (.3, .872), (-.6, .872), (-1.6, .85), (-2.3, .80)], gt=[(1.2, .66), (.3, .672), (-.6, .675), (-1.6, .655), (-2.3, .61)], bulge=.02, k=dict(top=.06, front=.15, rear=.11, roof=.12, side=.075, join=.03, bl=.07, bot=.05),
        mirror=(.80, 1.20, .215, .175), mirskin='paint', handles=[(.17, 1.035), (-1.10, 1.06)], handle=.215, wipers=[(.70, .08), (-.02, -.66)], wipy=lambda x: 1.168 - .06 * x * x, plateR=(.92, -.003, 0), bowls=[(.60, .865, .046, 'eye'), (.715, .895, .042, 'bulb'), (.80, .93, .025, 'amber')], tails=[(.76, 1.07, .05)],
        bars=[(.72, 0, .42, .022, 'chrome', .008), (.80, 0, .41, .022, 'chrome', .008), (.37, 0, .54, .014, 'plastic', .010), (.45, 0, .54, .014, 'plastic', .010)], seats=dict(front=.12, y=.62, h=.60, rear=[(-.82, 1.34), (-1.62, 1.22)], hr=.50), dash=(1.13, .90), ws_top=(1.66, .34), exhaust=[(-.62, .33, -2.42, .032, .25)], more=[rails(.615, .05, -2.0)])
    s = dict(dlo=[(1.00, 1.165), (.70, 1.355), (.34, 1.570), (-.1, 1.632), (-1.0, 1.638), (-1.7, 1.605), (-1.99, 1.53), (-2.07, 1.37), (-2.02, 1.25), (-1.0, 1.21), (0, 1.187)], panes=[(-.03, .03, .14, 'glass'), (-1.28, -1.20, .10, 'tint'), (-9, -9, 0, 'tint')], names=['glassF*', 'glassR*', 'body'], end=[(-1.42, .2), (-1.40, 1.2), (-1.30, 1.8)],
        low=[(1.02, .375), (1.07, .60), (1.06, .95), (.98, 1.16), (-1.42, 1.225), (-1.40, 1.02), (-1.30, .88), (-.90, .375)], split=[(-.06, .3), (-.035, 1.1), (.03, 1.75)], sill=[(2.4, 0.329), (1.9, 0.266), (-1.9, 0.286), (-2.4, 0.379)], clad=[(2.4, .43), (1.6, .36), (-1.3, .36), (-2.4, .47)], cladw=.042,
        cowl=[(-.1, 1.08), (.4, 1.06), (.80, .955), (.845, 1.03), (.805, 1.10), (.4, 1.18), (-.1, 1.205)], hood=[(-.3, 1.215), (.4, 1.19), (.765, 1.11), (.815, 1.145), (.805, 1.45), (.765, 1.85), (.70, 2.12), (.62, 2.28), (.42, 2.36), (-.3, 2.39)],
        trunkR=[(-.3, .755), (.66, .755), (.70, .79), (.69, .93), (.715, .97), (.755, 1.2), (.685, 1.50), (.64, 1.635), (.58, 1.675), (-.3, 1.695)],
        ws=[(-.1, 1.168), (.4, 1.158), (.66, 1.138), (.795, 1.115), (.815, 1.14), (.76, 1.27), (.675, 1.50), (.625, 1.63), (.60, 1.655), (.35, 1.68), (-.1, 1.688)], bl=[(-.1, 1.205), (.55, 1.20), (.70, 1.21), (.715, 1.245), (.645, 1.50), (.605, 1.595), (.555, 1.62), (-.1, 1.64)], blskin='tint',
        slits=[('S', [(1.90, .62), (1.95, .72), (2.02, .87)], dict(z=(1.8, 2.4))), ('S', [(-1.74, .62), (-1.82, .72), (-2.0, .745), (-2.5, .75)], dict(z=(-2.6, -1.7)))], roofline=[(.60, .25), (.612, -.3), (.60, -1.4), (.56, -2.0)],
        fills=[('F', [(-.1, .652), (.41, .662), (.475, .75), (.45, .872), (-.1, .89)], dict(skin='chrome', lv=1), .03), ('F', [(-.1, .668), (.40, .678), (.456, .75), (.433, .857), (-.1, .874)], dict(skin='mesh'), .025), ('F', [(-.1, .32), (.52, .32), (.60, .38), (.56, .50), (-.1, .52)], dict(skin='mesh'), .025), ('F', [(.66, .42), (.80, .45), (.80, .55), (.67, .52)], dict(skin='plastic', lv=1), .02),
            ('R', [(-.1, .832), (.24, .832), (.27, 1.002), (-.1, 1.015)], dict(part='trunk', skin='paint#', lv=0)), ('R', [(-.1, 1.025), (.42, 1.02), (.44, 1.055), (-.1, 1.065)], dict(part='trunk', skin='chrome', lv=1), .006), ('R', [(-1, .15), (.86, .15), (.78, .56), (-1, .56)], dict(skin='plastic', lv=1), .03), ('R', [(.62, .62), (.80, .63), (.80, .665), (.62, .655)], dict(skin='redd', lv=1))],
        lampF=('A', bow([(-1.365, .815), (-1.19, .80), (-1.02, .83), (-.88, .885), (-.75, .965)]) + bow([(-.81, .985), (-.97, .965), (-1.17, .925), (-1.365, .885)])), lampR=('B', bow([(-1.27, 1.02), (-1.13, .985), (-1.0, .99), (-.86, 1.05), (-.795, 1.15)]) + bow([(-.86, 1.185), (-1.0, 1.185), (-1.14, 1.175), (-1.24, 1.15)])))
    return dress(q, s)
# ====================================================================== a minivan of about 2011
def van():
    q = dict(name='van', fcrease=[dict(y=[(0, .55), (.9, .575)], h=[(0, .008), (.9, .013)], up=.05, dn=.08)], rcrease=[dict(y=[(0, .585), (.9, .60)], h=[(0, .009), (.9, .011)], up=.05, dn=.09)], plateF=(.565, .016, 0), frontplate=1, fuel=(-1.90, .84, 1), fin=(-1.95, 0), size=(1.0, 1.77, 2.56), zf=1.55, zr=-1.47, yw=.353, tire=(.357, .235, .232), rim='seven', arch=.402, track=.845, wellx=.60, faces=[1700, 620, 150],
        top=[(2.56, .77), (2.42, .88), (2.15, .98), (1.85, 1.05), (1.55, 1.095), (1.2, 1.10), (0, 1.05), (-1.5, 1.06), (-2.2, 1.05), (-2.55, 1.03)], crown=[(2.4, .06), (1.5, .04), (0, .03), (-2.4, .03)],
        W=[(2.55, .85), (2.1, .925), (1.55, .962), (.6, .970), (0, .975), (-.8, .977), (-1.47, .972), (-2.0, .955), (-2.55, .895)], yU=.85, hU=.26, tU=.08, yL=.62, hL=.42, tL=.055, bottom=[(2.5, .22), (2.0, .175), (1.0, .17), (-1.0, .175), (-2.0, .20), (-2.5, .28)],
        crease=[dict(y=[(2.1, .84), (1.4, .885), (0, .915), (-1.3, .94), (-2.2, .955)], h=[(2.3, 0), (1.7, .006), (.5, .010), (-1.3, .011), (-2.2, .006)], up=.08, dn=.10), dict(y=[(1.0, .34), (-1.0, .38)], h=[(1.15, 0), (.8, .009), (-.6, .010), (-1.05, 0)], up=.06, dn=.05)],
        hood=[dict(x=[(2.35, .42), (1.5, .64)], h=[(2.42, .002), (2.1, .010), (1.5, .009), (1.3, 0)], w=.11)], flare=(.012, .06),
        front=[(.18, 2.42), (.26, 2.48), (.38, 2.53), (.50, 2.545), (.62, 2.54), (.74, 2.50), (.84, 2.43), (.92, 2.33)], planF=(.34, 2.9, .92), rear=[(.2, -2.43), (.3, -2.49), (.44, -2.54), (.58, -2.55), (.66, -2.535), (.72, -2.515), (.90, -2.51), (1.08, -2.495)], planR=(.15, 3.6, .92),
        ws=[(1.0, 1.70), (1.1, 1.53), (1.35, 1.09), (1.6, .64), (1.75, .38)], cw=.17, roof=[(.8, 1.585), (.4, 1.68), (0, 1.728), (-.8, 1.745), (-1.6, 1.73), (-2.3, 1.685)], cr=.08, bl=[(1.0, -2.505), (1.2, -2.475), (1.4, -2.425), (1.62, -2.34), (1.75, -2.27)], cb=.09,
        yb=[(1.5, 1.05), (-2.3, 1.06)], yt=1.625, gb=[(1.5, .86), (.5, .885), (-.6, .89), (-1.6, .878), (-2.4, .845)], gt=[(1.5, .67), (.5, .70), (-.6, .708), (-1.6, .70), (-2.4, .67)], bulge=.022, k=dict(top=.06, front=.16, rear=.10, roof=.13, side=.08, join=.03, bl=.07, bot=.05),
        mirror=(.93, 1.105, .205, .165), handles=[(.20, .955), (-1.02, .965)], handle=.21, wipers=[(.72, .08), (-.02, -.66)], wipy=lambda x: 1.135 - .06 * x * x, plateR=(.87, -.003, 0), bowls=[(.62, .80, .046, 'bulb'), (.73, .84, .042, 'bulb'), (.81, .895, .024, 'amber')], tails=[(.84, 1.08, .05)],
        bars=[(.70, 0, .42, .016, 'chrome', .008), (.74, 0, .41, .012, 'chrome', .008), (.34, 0, .52, .014, 'plastic', .010), (.41, 0, .52, .014, 'plastic', .010)], seats=dict(front=.28, y=.55, h=.60, rear=[(-.62, 1.36), (-1.50, 1.30)], hr=.50), dash=(1.09, 1.12), ws_top=(1.63, .62), exhaust=[(-.62, .27, -2.50, .03, .25)], more=[rails(.64, -.25, -2.05, .04)])
    s = dict(dlo=[(1.32, 1.115), (.92, 1.305), (.52, 1.500), (.12, 1.585), (-1.0, 1.612), (-1.9, 1.59), (-2.20, 1.52), (-2.27, 1.32), (-2.20, 1.155), (-1.0, 1.105), (0, 1.095)], panes=[(.99, .80, .055, 'glass'), (-.02, .04, .13, 'glass'), (-1.20, -1.16, .13, 'tint'), (-9, -9, 0, 'tint')], names=['body', 'glassF*', 'glassR*', 'body'], end=[(-1.33, .2), (-1.29, 1.1), (-1.23, 1.8)],
        low=[(1.03, .29), (1.10, .55), (1.10, .90), (1.04, 1.10), (-1.35, 1.12), (-1.33, .90), (-1.2, .76), (-1.02, .29)], split=[(-.045, .2), (-.03, 1.0), (.04, 1.75)], sill=[(2.5, 0.269), (2.0, 0.221), (-2.0, 0.246), (-2.5, 0.329)],
        cowl=[(-.1, 1.47), (.4, 1.45), (.80, 1.34), (.85, 1.41), (.80, 1.48), (.4, 1.57), (-.1, 1.60)], hood=[(-.3, 1.61), (.4, 1.58), (.775, 1.49), (.825, 1.53), (.80, 1.8), (.74, 2.05), (.66, 2.25), (.45, 2.37), (-.3, 2.41)],
        trunkR=[(-.3, .705), (.735, .705), (.77, .74), (.75, 1.0), (.755, 1.25), (.70, 1.55), (.655, 1.65), (.60, 1.68), (-.3, 1.695)],
        ws=[(-.1, 1.132), (.4, 1.122), (.70, 1.098), (.80, 1.08), (.82, 1.105), (.775, 1.25), (.705, 1.46), (.662, 1.595), (.635, 1.62), (.35, 1.65), (-.1, 1.658)], bl=[(-.1, 1.125), (.62, 1.125), (.70, 1.14), (.71, 1.18), (.65, 1.50), (.615, 1.585), (.565, 1.61), (-.1, 1.625)], blskin='tint',
        slits=[('S', [(1.90, .56), (1.95, .67), (2.04, .82)], dict(z=(1.8, 2.5))), ('S', [(-1.85, .56), (-1.92, .665), (-2.1, .69), (-2.6, .695)], dict(z=(-2.7, -1.8))), ('S', [(-1.32, 1.045), (-2.34, 1.055)], dict(w=.014))], roofline=[(.635, .55), (.655, -.3), (.655, -1.4), (.63, -2.15)],
        fills=[('F', [(-.1, .652), (.43, .668), (.49, .725), (.465, .785), (-.1, .80)], dict(skin='chrome', lv=1), .02), ('F', [(-.1, .665), (.425, .681), (.473, .725), (.452, .772), (-.1, .787)], dict(skin='mesh'), .018), ('F', [(-.1, .27), (.5, .27), (.58, .33), (.54, .46), (-.1, .48)], dict(skin='mesh'), .025), ('F', [(.68, .34), (.82, .37), (.82, .45), (.69, .43)], dict(skin='plastic', lv=1), .02),
            ('R', [(-.1, .782), (.24, .782), (.27, .952), (-.1, .965)], dict(part='trunk', skin='paint#', lv=0)), ('R', [(-.1, .975), (.42, .97), (.44, 1.0), (-.1, 1.008)], dict(part='trunk', skin='chrome', lv=1), .006), ('R', [(.64, .43), (.82, .44), (.82, .475), (.64, .465)], dict(skin='redd', lv=1))],
        lampF=('A', bow([(-1.40, .745), (-1.22, .74), (-1.04, .785), (-.88, .86), (-.735, .985)]) + bow([(-.80, .995), (-.97, .935), (-1.18, .87), (-1.40, .815)])), lampR=('B', [(-1.235, .82), (-1.13, .80), (-1.0, .83), (-.955, .90), (-.945, 1.24), (-1.0, 1.275), (-1.12, 1.27), (-1.20, 1.23)]))
    return dress(q, s)
# ====================================================================== a small crossover of about 2017
def cross():
    q = dict(name='cross', fcrease=[dict(y=[(0, .615), (.9, .64)], h=[(0, .009), (.9, .015)], up=.05, dn=.07)], rcrease=[dict(y=[(0, .61), (.9, .63)], h=[(0, .010), (.9, .013)], up=.05, dn=.09)], plateF=(.625, .016, 0), frontplate=1, fuel=(-1.62, .90, -1), fin=(-1.42, 0), size=(.92, 1.65, 2.23), zf=1.345, zr=-1.295, yw=.345, tire=(.350, .225, .235), rim='five', arch=.394, track=.785, wellx=.56, faces=[1700, 620, 150],
        top=[(2.23, .77), (2.1, .875), (1.85, .965), (1.45, 1.025), (1.1, 1.055), (.9, 1.065), (0, 1.045), (-1.3, 1.08), (-1.8, 1.07), (-2.0, 1.055), (-2.2, 1.03)], crown=[(2.1, .06), (1.5, .04), (0, .03), (-2.2, .03)],
        W=[(2.2, .795), (1.85, .866), (1.345, .892), (.6, .886), (0, .889), (-.7, .897), (-1.295, .900), (-1.8, .872), (-2.2, .815)], yU=.85, hU=.25, tU=.09, yL=.66, hL=.42, tL=.05, bottom=[(2.2, .27), (1.8, .205), (1.0, .20), (-1.0, .205), (-1.75, .235), (-2.2, .32)],
        crease=[dict(y=[(1.9, .845), (1.2, .895), (0, .945), (-1.3, 1.005), (-2.0, 1.04)], h=[(2.0, 0), (1.5, .010), (.5, .014), (-1.3, .019), (-1.95, .006)], up=.07, dn=.12), dict(y=[(.9, .42), (-.9, .53)], h=[(1.0, 0), (.7, .010), (-.6, .016), (-.95, 0)], up=.07, dn=.06)],
        hood=[dict(x=[(2.05, .36), (1.0, .57)], h=[(2.12, .002), (1.8, .014), (1.0, .012), (.8, 0)], w=.10)], flare=(.020, .06),
        front=[(.20, 2.06), (.28, 2.13), (.40, 2.185), (.54, 2.21), (.68, 2.21), (.80, 2.18), (.90, 2.11), (.97, 2.02)], planF=(.31, 2.8, .87), rear=[(.22, -2.07), (.32, -2.15), (.46, -2.205), (.60, -2.215), (.70, -2.19), (.76, -2.172), (.95, -2.16), (1.05, -2.135)], planR=(.23, 3.0, .87),
        ws=[(.98, 1.165), (1.07, 1.015), (1.3, .655), (1.53, .28), (1.65, .09)], cw=.17, roof=[(.4, 1.52), (.15, 1.58), (-.2, 1.615), (-.7, 1.618), (-1.3, 1.585), (-1.9, 1.515)], cr=.10, bl=[(1.0, -2.15), (1.12, -2.10), (1.3, -1.995), (1.5, -1.84), (1.62, -1.73)], cb=.14,
        yb=[(1, 1.02), (-1.5, 1.08)], yt=1.515, gb=[(1.1, .795), (.3, .81), (-.5, .812), (-1.4, .785), (-2.0, .72)], gt=[(1.0, .612), (.2, .618), (-.4, .618), (-1.2, .59), (-2.0, .53)], bulge=.02, k=dict(top=.055, front=.15, rear=.12, roof=.11, side=.07, join=.035, bl=.07, bot=.05),
        mirror=(.80, 1.095, .20, .155), handles=[(.01, .985), (-.94, 1.03)], wipers=[(.62, .06), (-.02, -.60)], wipy=lambda x: 1.082 - .05 * x * x, plateR=(.89, -.003, .05), bowls=[(.56, .845, .040, 'eye'), (.665, .87, .036, 'bulb'), (.745, .905, .022, 'amber')], tails=[(.68, 1.02, .045)],
        bars=[(.75, 0, .37, .020, 'gloss', .006), (.79, 0, .37, .014, 'chrome', .006), (.40, 0, .50, .014, 'plastic', .010), (.48, 0, .50, .014, 'plastic', .010)], seats=dict(front=.05, y=.50, h=.60, rear=[(-.90, 1.22)], hr=.52), dash=(1.045, .80), ws_top=(1.52, .25), exhaust=[(-.55, .31, -2.16, .03, .25)], more=[rails(.565, -.05, -1.65, .035, .011)])
    s = dict(dlo=[(.93, 1.068), (.60, 1.262), (.25, 1.452), (-.2, 1.503), (-.8, 1.494), (-1.3, 1.44), (-1.60, 1.345), (-1.68, 1.27), (-1.54, 1.195), (-.9, 1.142), (0, 1.095)], panes=[(-.115, -.07, .13, 'glass'), (-1.08, -1.0, .10, 'tint'), (-9, -9, 0, 'tint')], names=['glassF*', 'glassR*', 'body'], end=[(-1.31, .2), (-1.29, 1.15), (-1.04, 1.6)],
        low=[(.95, .345), (1.0, .55), (.99, .85), (.93, 1.068), (-1.29, 1.155), (-1.29, .98), (-1.20, .82), (-.87, .345)], split=[(-.135, .2), (-.11, .9), (-.065, 1.6)], sill=[(2.2, 0.319), (1.8, 0.251), (-1.75, 0.271), (-2.2, 0.369)], clad=[(2.2, .40), (1.4, .335), (-1.3, .335), (-2.2, .46)], cladw=.046,
        cowl=[(-.1, .98), (.35, .965), (.735, .885), (.775, .955), (.735, 1.015), (.35, 1.085), (-.1, 1.10)], hood=[(-.3, 1.11), (.35, 1.09), (.70, 1.02), (.745, 1.055), (.735, 1.35), (.705, 1.65), (.645, 1.88), (.55, 2.02), (.38, 2.07), (-.3, 2.095)],
        trunkR=[(-.3, .745), (.58, .745), (.62, .78), (.612, .89), (.635, .93), (.672, 1.12), (.605, 1.39), (.562, 1.48), (.51, 1.515), (-.3, 1.53)],
        ws=[(-.1, 1.085), (.3, 1.08), (.55, 1.065), (.71, 1.04), (.73, 1.065), (.68, 1.17), (.617, 1.35), (.572, 1.47), (.55, 1.495), (.3, 1.52), (-.1, 1.527)], bl=[(-.1, 1.135), (.52, 1.13), (.63, 1.145), (.64, 1.175), (.575, 1.385), (.535, 1.452), (.485, 1.475), (-.1, 1.487)], blskin='tint',
        slits=[('S', [(1.69, .55), (1.73, .68), (1.80, .83)], dict(z=(1.55, 2.1))), ('S', [(-1.68, .56), (-1.75, .68), (-1.92, .725), (-2.3, .73)], dict(z=(-2.4, -1.6)))], roofline=[(.565, .20), (.577, -.3), (.562, -1.0), (.535, -1.60)],
        fills=[('F', [(-.1, .70), (.365, .71), (.41, .765), (.38, .83), (-.1, .845)], dict(skin='mesh'), .02), ('F', [(-.1, .34), (.47, .34), (.56, .40), (.53, .54), (-.1, .555)], dict(skin='mesh'), .025), ('F', [(.62, .40), (.745, .43), (.75, .54), (.635, .51)], dict(skin='plastic', lv=1), .02),
            ('R', [(-.1, .802), (.24, .802), (.27, .972), (-.1, .985)], dict(part='trunk', skin='paint#', lv=0)), ('R', [(-1, .15), (.76, .15), (.68, .55), (-1, .55)], dict(skin='plastic', lv=1), .03), ('R', [(.56, .61), (.72, .62), (.72, .65), (.56, .64)], dict(skin='redd', lv=1))],
        lampF=('A', bow([(-1.225, .805), (-1.07, .79), (-.92, .815), (-.77, .87), (-.60, .955)]) + bow([(-.665, .985), (-.83, .955), (-1.03, .905), (-1.225, .858)])), lampR=('B', bow([(-1.115, .96), (-.98, .935), (-.86, .94), (-.72, .99), (-.615, 1.075)]) + bow([(-.68, 1.115), (-.84, 1.115), (-.98, 1.105), (-1.10, 1.08)])))
    return dress(q, s)
# ====================================================================== an older boxy sedan of about 1992
def boxy():
    q = dict(ends='p', name='boxy', plateF=(.485, .012, 0), frontplate=1, fuel=(-1.72, .80, -1), wire=(1.02, .70), size=(.90, 1.41, 2.48), zf=1.45, zr=-1.29, yw=.318, tire=(.322, .195, .198), rim='cap', arch=.362, track=.755, wellx=.54, faces=[1700, 620, 150],
        top=[(2.46, .775), (2.36, .825), (2.0, .872), (1.5, .910), (1.0, .938), (0, .93), (-1.4, .965), (-2.0, .975), (-2.3, .965), (-2.46, .95)], crown=[(2.4, .022), (0, .02), (-2.4, .02)], W=[(2.46, .848), (1.9, .872), (1.45, .880), (0, .884), (-1.3, .882), (-1.9, .872), (-2.46, .842)], yU=.78, hU=.18, tU=.032, yL=.55, hL=.35, tL=.05, bottom=[(2.4, .22), (1.9, .18), (0, .175), (-1.9, .20), (-2.4, .26)],
        crease=[dict(y=[(2.3, .725), (0, .755), (-2.3, .775)], h=[(2.4, .004), (0, .006), (-2.4, .004)], up=.07, dn=.055, r=.016)], hood=[dict(x=[(2.4, .40), (1.0, .50)], h=[(2.42, .004), (2.0, .009), (1.0, .009), (.8, 0)], w=.05, r=.004)], flare=(.008, .03),
        front=[(.24, 2.36), (.33, 2.405), (.385, 2.455), (.42, 2.472), (.54, 2.472), (.575, 2.455), (.605, 2.395), (.66, 2.385), (.80, 2.372), (.86, 2.33)], planF=(.10, 3.4, .86), rear=[(.26, -2.33), (.35, -2.385), (.40, -2.44), (.44, -2.455), (.56, -2.455), (.595, -2.435), (.625, -2.385), (.70, -2.378), (.9, -2.368), (1.0, -2.36)], planR=(.07, 3.6, .86),
        ws=[(.87, 1.065), (.95, .94), (1.15, .63), (1.35, .32), (1.45, .165)], cw=.10, roof=[(.5, 1.33), (.25, 1.372), (-.1, 1.396), (-.6, 1.402), (-1.0, 1.388), (-1.3, 1.36)], cr=.07, bl=[(.95, -1.70), (1.05, -1.57), (1.2, -1.375), (1.35, -1.18), (1.45, -1.05)], cb=.05,
        yb=[(1, .92), (-1.3, .95)], yt=1.33, gb=[(1.1, .785), (.3, .795), (-.5, .795), (-1.3, .78), (-1.9, .75)], gt=[(1.0, .625), (.2, .63), (-.4, .63), (-1.2, .612), (-1.9, .59)], bulge=.012, k=dict(top=.035, front=.05, rear=.05, roof=.07, side=.045, join=.012, bl=.05, bot=.03),
        mirror=(.66, .97, .17, .11), mirskin='paint', handles=[(.01, .845), (-.93, .86)], handle=.15, hskin='chrome', wipers=[(.60, .06), (-.02, -.58)], wipy=lambda x: .965 - .05 * x * x, plateR=(.775, .004, 0), bowls=[(.505, .725, .050, 'bulb'), (.665, .725, .050, 'bulb')], bowld=.016, bowlt=.05, tails=[(.55, .775, .05), (.69, .775, .05)],
        bars=[(.725, 0, .375, .006, 'chrome', .012)], posts=[(x, .672, .782, .006, 'chrome', .010) for x in (0, .06, .12, .18, .24, .30, .355)], seats=dict(front=.02, y=.32, h=.56, rear=[(-.95, 1.24)], hr=.50), dash=(.93, .74), ws_top=(1.335, .26), shelf=(.58, .985, -1.28, -1.6), exhaust=[(-.5, .24, -2.40, .025, .25)], seatskin='tan', inset_lamp=.03)
    s = dict(dr=.012, gr=.012, seal=.016, sealskin='chrome', frame=.05, dlo=[(.71, .952), (.40, 1.160), (.20, 1.284), (-.4, 1.306), (-.93, 1.294), (-1.08, 1.262), (-1.31, 1.025), (-1.27, .982), (0, .966)], panes=[(-.135, -.105, .085, 'glass'), (-1.035, -1.02, .028, 'glass')], names=['glassF*', 'glassR*', 'body'],
        low=[(.80, .28), (.80, .90), (.74, .952), (-1.33, .985), (-1.32, .80), (-1.22, .70), (-.93, .28)], split=[(-.15, .2), (-.135, .9), (-.105, 1.45)], sill=[(2.4, 0.269), (1.9, 0.221), (-1.9, 0.236), (-2.4, 0.309)],
        cowl=[(-.1, .905), (.35, .895), (.72, .855), (.755, .92), (.715, .96), (.35, .995), (-.1, 1.0)], hood=[(-.3, 1.01), (.4, 1.0), (.72, .97), (.765, 1.0), (.76, 1.5), (.752, 2.0), (.745, 2.30), (.72, 2.335), (.4, 2.345), (-.3, 2.35)],
        trunkT=[(-.3, -1.60), (.55, -1.585), (.70, -1.63), (.718, -1.9), (.712, -2.7), (-.3, -2.7)], trunkR=[(-.3, .652), (.40, .652), (.405, .872), (.712, .875), (.712, 1.4), (-.3, 1.4)], trunky=(.6, .972),
        ws=[(-.1, .962), (.4, .957), (.66, .94), (.70, .955), (.66, 1.08), (.595, 1.27), (.575, 1.318), (.54, 1.332), (.3, 1.345), (-.1, 1.35)], bl=[(-.1, 1.0), (.55, .995), (.645, 1.0), (.65, 1.03), (.585, 1.26), (.56, 1.315), (.53, 1.33), (-.1, 1.342)],
        slits=[], roofline=[(.60, .24), (.606, -.3), (.598, -1.1)],
        fills=[('F', [(-.1, .652), (.395, .652), (.395, .80), (-.1, .80)], dict(skin='chrome', lv=1), .006), ('F', [(-.1, .666), (.381, .666), (.381, .786), (-.1, .786)], dict(skin='mesh'), .004), ('A', [(-1.045, .69), (-.90, .69), (-.90, .765), (-1.045, .765)], dict(skin='amber', lv=1), .004),
            ('A', [(-1.9, .465), (-.84, .465), (-.84, .512), (-1.9, .512)], dict(skin='plastic', lv=1), .004), ('B', [(-1.9, .475), (-.84, .475), (-.84, .522), (-1.9, .522)], dict(skin='plastic', lv=1), .004), ('A', [(-1.9, .512), (-.84, .512), (-.84, .524), (-1.9, .524)], dict(skin='chrome', lv=1), .002), ('S', [(2.05, .492), (2.05, .532), (-2.10, .545), (-2.10, .505)], dict(skin='plastic', lv=1), .003), ('S', [(2.05, .532), (2.05, .540), (-2.10, .553), (-2.10, .545)], dict(skin='chrome', lv=0), .001), ('F', [(-.1, .27), (.55, .27), (.58, .35), (-.1, .35)], dict(skin='mesh', lv=1), .01)],
        lampF=('F', [(.425, .665), (.752, .665), (.752, .785), (.425, .785)]), lampR=('R', [(.43, .69), (.80, .69), (.805, .72), (.80, .855), (.43, .862)]), inset={('lampF', 'house'): (.03, 'gloss', 'lens')})
    return dress(q, s)
# ====================================================================== a full-size pickup of about 2013
def bed(q, B, O, lv):
    """the bed of a pickup: a floor with ribs along it, walls with a ledge and posts, the inside of the tailgate with its pressed panel; steps along the sills; the handle outside"""
    x, y0, y1, z0, z1 = .795, .86, 1.335, -1.145, -2.835
    def band(sk, P, Q):
        """a strip between two lines, faces to the side that looks into the bed"""
        P, Q = np.array(P, float), np.array(Q, float); c = np.array([0, 1.25, (z0 + z1) / 2])
        for a, b, d, e in zip(P[:-1], P[1:], Q[1:], Q[:-1]): n = unit(np.cross(b - a, e - a)); f = n @ (c - (a + d) / 2) > 0; O.add('bed', sk, [a, b, d, e], np.tile(n if f else -n, (4, 1)), [(0, 1, 2), (0, 2, 3)] if f else [(0, 2, 1), (0, 3, 2)])
    if lv == 2: X = [(-x, y0), (x, y0)]
    else:
        m = 9 if lv == 0 else 5; X = [(-x, y0)]
        for k in range(m): c = (k - (m - 1) / 2) * 1.50 / m; w = .75 / m; X += [(c - w * .62, y0), (c - w * .46, y0 + .016), (c + w * .46, y0 + .016), (c + w * .62, y0)]
        X.append((x, y0))
    for k, (a, b) in enumerate(zip(X[:-1], X[1:])): band('bedl' if lv < 2 and k % 4 == 2 else 'bed', [(*a, z1), (*b, z1)], [(*a, z0), (*b, z0)])
    W = [(0, y0), (0, 1.06), (.022, 1.075), (.022, 1.10), (.004, 1.115), (0, y1)] if lv < 2 else [(0, y0), (0, y1)]
    for sg in (-1, 1): band('bed', [(sg * (x - a), b, z0) for a, b in W], [(sg * (x - a), b, z1) for a, b in W])
    for z, k in ((z0, -1), (z1, 1)):
        if lv == 2: band('bed', [(-x, y0, z), (x, y0, z)], [(-x, y1, z), (x, y1, z)]); continue
        a = np.array([(-x, y0), (x, y0), (x, y1), (-x, y1)]); b = np.array([(-x + .10, y0 + .10), (x - .10, y0 + .10), (x - .10, y1 - .075), (-x + .10, y1 - .075)]); c = b * [.965, 1] + [[0, .02], [0, .02], [0, -.02], [0, -.02]]; r = lambda P, d: [(u, v, z + k * d) for u, v in np.vstack([P, P[:1]])]
        band('bed', r(a, .022), r(b, .022)); band('bedl', r(b, .022), r(c, .004)); band('bedd', [r(c, .004)[0], r(c, .004)[1]], [r(c, .004)[3], r(c, .004)[2]])
        if lv == 0: [band('bedl', [(u - .011, y0 + .12, z + k * .005), (u, y0 + .12, z + k * .014), (u + .011, y0 + .12, z + k * .005)], [(u - .011, y1 - .095, z + k * .005), (u, y1 - .095, z + k * .014), (u + .011, y1 - .095, z + k * .005)]) for u in (-.42, -.14, .14, .42)]
    if lv < 2:
        O.add('bed', 'bed', *soft((.69, .95, q['zr']), (.22, .20, .95), .05), True); O.add('body', 'plastic', *soft((.965, .425, .20), (.13, .045, 2.25), .018), True); zt = -float(hit(B, (0, 1.2, -3.4), (0, 0, 1), 4)[2]); O.add('trunk', 'plastic', *soft((0, 1.205, -zt - .004), (.27, .095, .026), .010))
    if lv == 0:
        O.add('trunk', 'gloss', *soft((0, 1.218, -zt - .016), (.17, .034, .014), .006)); [O.add('bed', 'bed', *soft((x - .016, 1.215, z), (.034, .20, .07), .010), True) for z in (-1.32, -2.0, -2.66)]
def pickup():
    q = dict(ends='p', name='pickup', plateF=(.655, .010, 0), frontplate=1, fuel=(-2.42, 1.0, 1), wire=(1.55, -.80), size=(1.03, 1.94, 2.96), zf=1.995, zr=-1.685, yw=.402, tire=(.408, .275, .245), rim='six', arch=.478, archsq=2.3, track=.862, wellx=.62, faces=[1750, 620, 150], h=.019,
        top=[(2.96, 1.00), (2.82, 1.115), (2.45, 1.195), (2.0, 1.235), (1.5, 1.262), (1.2, 1.272), (0, 1.285), (-.95, 1.31), (-1.3, 1.335), (-2.0, 1.345), (-2.95, 1.35)], crown=[(2.8, .05), (2.0, .035), (1.0, .03), (0, .02), (-1.2, .012), (-2.9, .012)],
        W=[(2.95, .925), (2.4, .985), (2.0, .998), (1.2, .992), (0, .993), (-1.0, .995), (-1.7, 1.0), (-2.4, .995), (-2.95, .965)], yU=1.08, hU=.22, tU=.05, yL=.78, hL=.40, tL=.045, bottom=[(2.9, .40), (2.3, .36), (1.2, .355), (-1.0, .36), (-2.2, .42), (-2.9, .54)],
        crease=[dict(y=[(2.6, 1.045), (1.9, 1.085), (0, 1.105), (-1.7, 1.125), (-2.9, 1.135)], h=[(2.75, 0), (2.2, .008), (0, .010), (-1.7, .010), (-2.9, .008)], up=.07, dn=.09), dict(y=[(1.3, .60), (-1.0, .62)], h=[(1.45, 0), (1.1, .011), (-.8, .011), (-1.1, 0)], up=.06, dn=.06)],
        hood=[dict(x=[(2.8, .46), (1.4, .60)], h=[(2.85, .004), (2.5, .020), (1.4, .018), (1.2, 0)], w=.10)], flare=(.022, .055),
        front=[(.40, 2.79), (.48, 2.845), (.55, 2.915), (.61, 2.943), (.67, 2.953), (.73, 2.944), (.785, 2.915), (.825, 2.88), (.95, 2.878), (1.08, 2.862), (1.16, 2.82), (1.24, 2.72)], planF=(.19, 3.4, .95), rear=[(.54, -2.82), (.595, -2.915), (.64, -2.944), (.695, -2.955), (.75, -2.944), (.785, -2.915), (.81, -2.885), (1.0, -2.888), (1.15, -2.892), (1.33, -2.884)], planR=(.05, 4, .95),
        ws=[(1.15, 1.63), (1.27, 1.445), (1.5, 1.115), (1.80, .675), (1.95, .45)], cw=.15, roof=[(.9, 1.79), (.5, 1.868), (.1, 1.90), (-.4, 1.905), (-1.0, 1.875)], cr=.07, bl=[(1.2, -1.03), (1.5, -.995), (1.85, -.92), (1.95, -.885)], cb=.05,
        yb=[(1.4, 1.255), (-1, 1.29)], yt=1.80, gb=[(1.5, .875), (.5, .89), (-1, .885)], gt=[(1.5, .71), (.5, .728), (-1, .722)], bulge=.02, k=dict(top=.05, front=.085, rear=.045, roof=.10, side=.07, join=.022, bl=.06, bot=.05),
        mirror=(1.08, 1.345, .215, .245), mirskin='plastic', handles=[(.46, 1.165), (-.70, 1.185)], handle=.22, hskin='plastic', wipers=[(.74, .08), (-.02, -.70)], wipy=lambda x: 1.305 - .06 * x * x, plateR=(.70, .006, 0), bowls=[(.735, .97, .058, 'bulb'), (.86, .965, .050, 'bulb'), (.92, 1.04, .020, 'amber')], bowlt=.12, tails=[(.87, 1.19, .05), (.87, .98, .05)],
        bars=[(.93, 0, .565, .034, 'chrome', .004), (1.01, 0, .56, .034, 'chrome', .004), (.88, 0, .55, .008, 'plastic', .016), (.97, 0, .56, .008, 'plastic', .016), (1.05, 0, .55, .008, 'plastic', .016)], seats=dict(front=.45, y=.78, h=.60, rear=[(-.62, 1.42)], hr=.52), dash=(1.28, 1.22), ws_top=(1.80, .70), exhaust=[(-.72, .45, -2.72, .035, .3)], more=[bed])
    s = dict(dlo=[(1.27, 1.315), (1.0, 1.475), (.62, 1.702), (.32, 1.752), (-.5, 1.754), (-.76, 1.735), (-.835, 1.66), (-.85, 1.375), (-.80, 1.345), (0, 1.325)], panes=[(.27, .33, .15, 'glass'), (-9, -9, 0, 'tint')], names=['glassF*', 'glassR*'],
        low=[(1.32, .47), (1.37, .80), (1.36, 1.10), (1.27, 1.31), (-.93, 1.345), (-.945, .9), (-.93, .47)], split=[(.255, .3), (.27, 1.2), (.325, 1.95)], sill=[(2.9, 0.444), (2.3, 0.424), (-1.0, 0.406), (-2.2, 0.484), (-2.9, 0.589)],
        cowl=[(-.1, 1.40), (.4, 1.375), (.825, 1.275), (.875, 1.345), (.835, 1.41), (.4, 1.50), (-.1, 1.53)], hood=[(-.3, 1.54), (.4, 1.51), (.80, 1.42), (.865, 1.46), (.862, 1.9), (.835, 2.4), (.78, 2.66), (.72, 2.755), (.5, 2.795), (-.3, 2.815)],
        trunkT=[(-.3, -2.843), (.765, -2.843), (.765, -3.2), (-.3, -3.2)], trunkR=[(-.3, .82), (.765, .82), (.765, 1.6), (-.3, 1.6)],
        ws=[(-.1, 1.308), (.4, 1.298), (.70, 1.275), (.83, 1.252), (.852, 1.275), (.80, 1.42), (.735, 1.65), (.705, 1.74), (.68, 1.76), (.35, 1.785), (-.1, 1.792)], bl=[(-.1, 1.38), (.60, 1.37), (.70, 1.38), (.715, 1.41), (.675, 1.66), (.64, 1.71), (.59, 1.728), (-.1, 1.738)], blskin='tint',
        slits=[('S', [(-1.052, .30), (-1.052, 1.5)], dict(w=.022, z=(-1.2, -.9), lv=2)), ('T', [(-.2, -1.052), (1.2, -1.052)], dict(w=.022, y=(1.2, 1.42)))], roofline=[(.665, .60), (.68, .1), (.68, -.4), (.672, -.86)],
        fills=[('T', [(-.2, -1.075), (.865, -1.075), (.865, -2.84), (-.2, -2.84)], dict(skin='plastic', lv=1, y=(1.24, 1.5)), .02), ('F', [(-.1, .845), (.56, .845), (.625, .90), (.605, 1.065), (.56, 1.10), (-.1, 1.112)], dict(skin='chrome'), .02), ('F', [(-.1, .872), (.55, .872), (.594, .912), (.576, 1.045), (.545, 1.073), (-.1, 1.085)], dict(skin='mesh'), .015),
            ('A', [(-2.3, .565), (-1.09, .565), (-1.09, .805), (-2.3, .805)], dict(skin='chrome'), .01), ('A', [(-2.3, .30), (-1.09, .30), (-1.09, .565), (-2.3, .565)], dict(skin='plastic'), .004), ('F', [(-.1, .60), (.33, .60), (.36, .70), (-.1, .70)], dict(skin='mesh', lv=1), .01), ('B', [(-2.3, .60), (-1.27, .60), (-1.27, .79), (-2.3, .79)], dict(skin='chrome'), .01), ('R', [(-.1, .615), (.21, .615), (.22, .785), (-.1, .785)], dict(skin='plastic', lv=1), .01), ('R', [(-.1, .895), (.60, .895), (.645, .94), (.645, 1.055), (.60, 1.10), (-.1, 1.10)], dict(part='trunk', skin='paint#', lv=0), .02)],
        lampF=('A', [(-1.60, .85), (-1.38, .845), (-1.20, .86), (-1.155, .93), (-1.175, 1.075), (-1.30, 1.095), (-1.60, 1.095)]), lampR=('B', [(-1.478, .86), (-1.36, .855), (-1.265, .87), (-1.245, .92), (-1.245, 1.24), (-1.275, 1.30), (-1.37, 1.305), (-1.478, 1.30)]), inset={'paint#': ((0, 0, .013), 'paint', None)}, last=[('hole', 'T', [(-.3, -1.145), (.795, -1.145), (.795, -2.835), (-.3, -2.835)], dict(y=(1.2, 1.45)))])
    return dress(q, s)
CARS = dict(sedan=sedan, hatch=hatch, suv=suv, van=van, pickup=pickup, boxy=boxy, cross=cross)
