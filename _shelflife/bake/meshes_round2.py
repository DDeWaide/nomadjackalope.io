"""Round two: broken pieces, parts that join things, single-burner stove, more shapes for the labels' variants."""
from meshes_parts import *
from meshes_home import solidbox, label
from meshes_tools import grip, bolt
from meshes_big import tube, star, heapm, pebble
from meshes_packs import rr2, ovalbottle, carton
from meshes_produce import metal, patch, SKIN, LO, HI
CL = lambda L, *a: q3(L, *a)
# ---------- broken glass and china ----------
def shard(pts, t, L, mat, bend=0, bend2=0, bev=.04, lay=None):
    """splinter of a curved wall: outline in x, z, thickness t, bent like the thing it came from"""
    P = np.array(pts, float); n = q3(L, 3, 1, 1); Q = []
    for i in range(len(P)):
        a, b = P[i], P[(i + 1) % len(P)]
        for k in range(n): Q.append(a + (b - a) * k / n + (rng(i * 7 + k).normal(size=2) * .05 * np.linalg.norm(b - a) if 0 < k else 0))
    Q = np.array(Q); Q = Q if area2(Q) > 0 else Q[::-1]; c = Q.mean(0); K = 2 if L == 0 else 1; rings = [c + (Q - c) * s for s in np.linspace(1, 0, K + 1)[:-1]]; N = len(Q); m = M()
    top = np.vstack(rings + [c[None]]); T = []
    for k in range(K - 1): j = np.arange(N); a = k * N + j; b = k * N + (j + 1) % N; T += [np.stack([a, b, b + N], 1), np.stack([a, b + N, a + N], 1)]
    j = np.arange(N); T.append(np.stack([(K - 1) * N + j, (K - 1) * N + (j + 1) % N, np.full(N, K * N)], 1)); T = np.vstack(T); h = lambda q: bend * q[:, 0] ** 2 + bend2 * q[:, 1] ** 2
    A = np.stack([top[:, 0], h(top) + t, -top[:, 1]], 1); B = np.stack([top[:, 0], h(top), -top[:, 1]], 1); m.add(A, T, None, mat, crease=50, lay=lay, fin=POLISH); m.add(B, T[:, ::-1], None, mat, crease=50, lay=lay, fin=POLISH); E = np.vstack([B[:N], A[:N]]); m.add(E, np.vstack([np.stack([j, (j + 1) % N, (j + 1) % N + N], 1), np.stack([j, (j + 1) % N + N, j + N], 1)]), None, mat, crease=10, ao=.72, lay=lay); return m
GL = [((7, .5, 5), [(-3.4, -1.6), (-.6, -2.3), (3.5, -.4), (1.4, 1.0), (-1.2, 2.2)], .03, 0), ((4.5, .4, 9), [(-1.1, -4.4), (1.6, -3.1), (2.1, .6), (.3, 4.4), (-1.9, 1.2)], .05, 0), ((10, .6, 6), [(-4.9, -.4), (-2.6, -2.7), (1.1, -2.1), (4.9, -2.6), (3.0, .9), (-.4, 2.8)], .022, 0), ((3, .35, 4), [(-1.4, -1.8), (1.4, -1.1), (.5, 1.9)], .02, 0), ((6, .5, 11), [(-2.9, -5.3), (.4, -4.4), (2.8, 5.3), (.2, 1.6), (-1.6, .2)], .035, 0)]
for i_, (dm, pts, b1, b2) in enumerate(GL):
    def mk(i_, pts, b1, b2):
        @shape('x_shard%d' % i_, dims=dm)
        def f(w, h, d, L, pid=None): return shard(pts, .3, L, CLEAR, b1, b2)
    mk(i_, pts, b1, b2)
@shape('x_shardc0', dims=(6, 1.4, 5))
def x_shardc0(w, h, d, L, pid=None): return shard([(-3, -1.8), (.4, -2.5), (3, -1), (1.6, 1.7), (-1.2, 2.5)], .5, L, WHITE, .1)
@shape('x_shardc1', dims=(8, 2, 7))
def x_shardc1(w, h, d, L, pid=None): return shard([(-4, -2.4), (-1, -3.5), (3.4, -2.8), (4, 1.2), (.6, 1.2), (-.4, 3.5), (-2.8, 1.6)], .5, L, WHITE, .09, .01)
@shape('x_shardc2', dims=(6, 7.5, 5))
def x_shardc2(w, h, d, L, pid=None):
    """piece of a mug with its handle"""
    m = shard([(-2.4, -3), (.6, -3.7), (2.6, -2.2), (2.2, 1.4), (.4, 3.6), (-1.9, 2.8)], .5, L, WHITE, .1).rx(90); m += sweep(spline([(0, 2.4, .3), (0, 2.6, 2.4), (0, 1., 3.9), (0, -1.2, 3.6), (0, -2.2, 1.6), (0, -2., .2)], q3(L, 12, 5, 3)), (.46, .7), q3(L, 9, 6, 4), WHITE, crease=70); return m
def jagged(prof_in, prof_out, L, mat, y0, amp, seed, seg=None, up=1):
    """a round piece of a bottle: smooth at one end, torn off in points at the other. Both walls are seen"""
    n = seg or q3(L, 28, 18, 9); a = np.arange(n + 1) / n * tau; g = rng(seed); j = np.abs(vnoise(np.stack([np.cos(a) * 2.2, np.sin(a) * 2.2, 0 * a], 1), seed)) * .8 + .75 * g.random(n + 1) ** 1.6; j[-1] = j[0]; m = M()
    def rows(P): return [np.stack([np.sin(a) * r, 0 * a + y, np.cos(a) * r], 1) for r, y in P]
    A = rows(prof_out); r1, r2 = prof_out[-1][0], prof_out[-2][0]; A.append(np.stack([np.sin(a) * (r1 + (r1 - r2) * .0), prof_out[-1][1] + up * amp * j, np.cos(a) * r1], 1)); B = rows(prof_in); ri = prof_in[-1][0]; B.append(np.stack([np.sin(a) * ri, prof_out[-1][1] + up * amp * j * .96, np.cos(a) * ri], 1)); A, B = np.array(A), np.array(B); o = 1 if up > 0 else -1
    m += grid(M(), A if o > 0 else A[::-1], None, mat, crease=60, fin=POLISH); m += grid(M(), B[::-1] if o > 0 else B, None, mat, crease=60, fin=POLISH); e = np.array([A[-1], B[-1]]); m += grid(M(), e if o > 0 else e[::-1], None, mat, crease=10, ao=.75); return m
@shape('x_neck', dims=(6.4, 11, 6.4))
def x_neck(w, h, d, L, pid=None):
    """bottle neck held like a handle, mouth down, points up"""
    out = [(1.45, 0), (1.5, .1), (1.5, 1.2), (1.3, 1.4), (1.3, 4.2), (1.7, 5.4), (2.7, 6.8), (3.2, 7.8)]; m = jagged([(1.1, 0), (1.05, 1.), (1.02, 4.2), (1.42, 5.5), (2.4, 6.95), (2.95, 7.8)], out, L, CLEAR, 7.8, 3.2, 5); m += lathe([(1.1, 0), (1.45, 0)][::1], q3(L, 24, 14, 8), CLEAR); return m
@shape('x_bottom', dims=(7, 6, 7))
def x_bottom(w, h, d, L, pid=None):
    out = [(0, .5), (2.2, .3), (2.9, 0), (3.35, .25), (3.5, .9), (3.5, 2.4)]; return jagged([(0, 1.1), (2.6, 1.0), (3.15, 1.4), (3.2, 2.4)], out, L, CLEAR, 2.4, 3.4, 9)
def crumbs(w, h, d, L, mat, seed, n=60):
    m = M(); g = rng(seed); P = []; T = []; k = 0
    for i in range(q3(L, n, 34, 14)):
        q = sqrt(g.random()) ** 1.25; a = g.random() * tau; s = (.35 + 1.25 * g.random() ** 2.4) * (1.25 - .5 * q) * (1 if L == 0 else 1.25); c = V(cos(a) * q * w / 2 * .97, 0, sin(a) * q * d / 2 * .97); b = g.random() * tau; r = [s * (.55 + .6 * g.random()) for _ in range(3)]; p = [c + V(cos(b + j * 2.09) * r[j], .0, sin(b + j * 2.09) * r[j]) for j in range(3)]; t = c + V(g.normal() * .2 * s, h * (.35 + .65 * g.random()) * min(1, s), g.normal() * .2 * s); P += p + [t]; T += [[k, k + 3, k + 1], [k + 1, k + 3, k + 2], [k + 2, k + 3, k]]; k += 4
    P += [V(-w / 2, 0, 0), V(-w / 2 + .5, 0, .3), V(-w / 2 + .4, h, -.1), V(w / 2, 0, 0), V(w / 2 - .5, 0, -.3), V(w / 2 - .4, .3, .1), V(0, 0, -d / 2), V(-.4, 0, -d / 2 + .5), V(.3, .3, -d / 2 + .4), V(0, 0, d / 2), V(.4, 0, d / 2 - .5), V(-.3, .3, d / 2 - .4)]; T += [[k + j * 3, k + j * 3 + 1, k + j * 3 + 2] for j in range(4)]; return m.add(np.array(P), T, None, mat, crease=5, fin=POLISH)
@shape('x_crumb', dims=(40, .8, 40))
def x_crumb(w, h, d, L, pid=None): return crumbs(w, h, d, L, CLEAR, 3)
@shape('x_crumbc', dims=(40, .8, 40))
def x_crumbc(w, h, d, L, pid=None): return crumbs(w, h, d, L, WHITE, 8)
@shape('x_plasticbit0', dims=(7, 1.4, 5))
def x_plasticbit0(w, h, d, L, pid=None): return shard([(-3.5, -1.6), (.8, -2.5), (3.5, -.6), (1.4, .4), (1.8, 2.3), (-1.4, 1.6)], .22, L, C1, .09)
@shape('x_plasticbit1', dims=(5, 2.4, 4))
def x_plasticbit1(w, h, d, L, pid=None):
    """corner of a housing with a screw post"""
    m = shard([(-2.5, -2), (1.6, -2), (2.5, .6), (.2, 2), (-2.5, .8)], .25, L, C1); m += shard([(-1.9, -.2), (1.6, -.3), (.8, 1.2), (-1.4, 1.9)], .25, L, C1).rx(90).mv(-.3, .3, 1.8); m += lathe([(.2, 1.5), (.2, .3)][::-1] if False else [(.45, .2), (.45, 1.5), (.2, 1.5), (.2, .6), (0, .6)], q3(L, 10, 6, 4), C1, crease=40).mv(-.8, 0, -.3); return m
def splat(w, h, d, L, seed, amp=.22):
    n = q3(L, 56, 26, 12); a = np.arange(n + 1) / n * tau; k = 1 + amp * np.sin(a * 5 + seed) * .6 + amp * np.sin(a * 9 + seed * 2) + amp * .9 * np.sin(a * 13 + 1) * (np.sin(a * 2) > 0); k = k / k.max(); return lambda q, y, e=1.: np.stack([np.sin(a) * w / 2 * lerp(1, k, e) * q, 0 * a + y, np.cos(a) * d / 2 * lerp(1, k, e) * q], 1)
@shape('x_yolk', dims=(13, 1.7, 12))
def x_yolk(w, h, d, L, pid=None):
    """an egg on the floor: thin white, yolk, bits of shell"""
    P = splat(w, h, d, L, 1, .1); m = loft([(None, P(1, 0)), (None, P(.985, .16)), (None, P(.8, .26)), (None, P(.4, .3)), (None, P(.001, .32))], None, CLEAR, crease=80, fin=POLISH); m += patch(ball((2.2, 1.15, 2.1), *q3(L, (20, 9), (12, 6), (8, 4)), SKIN).mv(.7, .52, -.5), 'yellow')
    if L < 2:
        for i, (x, z, r) in enumerate(((-3.6, 2.4, 30), (3.9, 2.7, 200), (-1.4, -4., 100))): s = ball((1.5, 1.7, 1.5), 9, 6, WHITE); c = s.c[0]; keep = c['P'][c['T']].mean(1)[:, 1] < -.55 + .35 * np.sin(np.arange(len(c['T'])) * 1.7); c['T'] = c['T'][keep]; c['mat'] = c['mat'][keep]; c['part'] = c['part'][keep]; q = s.copy(); q.c[0]['T'] = q.c[0]['T'][:, ::-1]; s += q; m += s.rx(24).ry(r).mv(x, 1.62, z)
    return m
@shape('x_splat', dims=(26, 3, 24), hero=1, lim0=1300)
def x_splat(w, h, d, L, pid=None):
    """burst fruit: wet flesh in colour 1, torn skin in colour 3, seeds"""
    P = splat(w, h, d, L, 4, .3); g = rng(4); m = loft([(None, P(1, 0)), (None, P(.98, .25)), (None, P(.72, .5)), (None, P(.42, .9, .7)), (None, P(.15, 1.3, .4)), (None, P(.001, 1.35))], None, C1, crease=70, fin=POLISH)
    for i in range(q3(L, 12, 5, 2)): a = i * 2.4; q = sqrt((i + .3) / 12) * w * .27; s = 1.1 + g.random() * 1.1; m += ball((s, s * .55, s * .8), q3(L, 8, 6, 4), q3(L, 5, 4, 3), C1, lambda A, F, G: G * (1 + .3 * vnoise(G + i * 4, 3))[..., None], fin=POLISH).ry(g.random() * 360).mv(q * cos(a), .8, q * sin(a))
    for i in range(q3(L, 5, 3, 2)): a = i * 1.35 + .4; m += shard([(-2.6, -1.8), (.3, -2.6), (2.7, -.8), (1.2, 2.1), (-1.6, 1.7)], .28, L, C3, .11).rx(g.normal() * 14).ry(g.random() * 360).mv(cos(a) * w * .22, .8 + .3 * g.random(), sin(a) * d * .23)
    if L == 0:
        for i in range(16): a = i * 2.4 + 1; q = sqrt((i + .5) / 16) * w * .36; m += patch(ball((.2, .1, .32), 5, 3, SKIN), 'straw').ry(g.random() * 360).mv(q * cos(a), .62 + .3 * (1 - q / w * 2), q * sin(a))
    return m
# ---------- gas ----------
def knob(r, h, L, mat=RUB, n=10): a = np.arange(n * 2) / (n * 2) * tau; k = np.where(np.arange(n * 2) % 2, r, r * .88); return plate([np.stack([k * np.cos(a), k * np.sin(a)], 1)] if L == 0 else [ell(r, r, q3(L, 20, 10, 6))], h, .12 if L == 0 else 0, mat, crease=30).rx(-90).mv(0, h / 2, 0)
def nutthread(r, h, L): return metal(lathe([(r * .75, 0), (r, 0), (r, h), (r * .75, h), (r * .72, .1)], q3(L, 24, 14, 6), METAL, crease=35), 'brass')
@shape('x_regulator', dims=(5.2, 8.4, 9))
def x_regulator(w, h, d, L, pid=None):
    """screws down on a 1 lb cylinder (its axis is x = 0, z = 0 of the shape's own middle: see `valve`), a stem to the front"""
    m = metal(lathe(fil([(1.35, 0), (1.95, 0, .15), (1.95, 1.9, .15), (1.35, 2.2), (0, 2.2)], 2 if L == 0 else 1), 6 if L == 2 else 12, METAL, crease=20), 'brass'); m += lathe([(1.35, 2), (1.35, 0)], q3(L, 18, 10, 6), RUB); m += metal(lathe([(1.2, 2.1), (1.2, 3.1), (0, 3.1)], q3(L, 16, 9, 6), METAL, crease=40), 'brass')
    m += lathe(fil([(0, 2.9), (2.3, 2.9, .3), (2.6, 3.4, .3), (2.6, 4.6, .3), (2.2, 5.1, .3), (0, 5.2)], 2 if L == 0 else 1), q3(L, 28, 16, 8), RUB, crease=40); m += metal(lathe([(2.62, 3.85), (2.66, 3.9), (2.66, 4.1), (2.62, 4.15)], q3(L, 28, 16, 8), METAL), 'zinc')
    m += metal(rod((0, 5.1, 0), (0, 6.6, 0), .5, q3(L, 10, 6, 4), METAL), 'brass'); m += knob(1.5, 1.7, L).mv(0, 6.7, 0); m += metal(rod((0, 4., 2.3), (0, 4., 4.2), .85, 6, METAL), 'brass'); m += metal(rod((0, 4., 4.2), (0, 4., 6.4), .55, q3(L, 12, 7, 5), METAL), 'brass')
    if L == 0: m += plate([rr2(1.8, .5, .1)], .05, 0, C3, back=False).rx(-90).mv(0, 8.43, 0)
    m.pt = dict(valve=(0, 0, 0), out=(0, 4., 6.4)); return m
@shape('x_gashose', dims=(3, 4, 46))
def x_gashose(w, h, d, L, pid=None):
    """rubber hose with brass nuts, lying in a slack bow from back to front"""
    P = spline([(0, 2.2, -d / 2 + 3), (.2, 1.6, -d * .3), (-.2, .9, -d * .1), (.1, .9, d * .12), (0, 1.7, d * .32), (0, 2.6, d / 2 - 3)], q3(L, 22, 10, 5)); m = sweep(P, .62, q3(L, 10, 7, 4), RUB, crease=80)
    for e, s in ((P[0], -1), (P[-1], 1)): m += metal(merge(lathe(fil([(0, 0), (.95, 0), (.95, 1.5, .1), (.65, 1.6), (.65, 2.8), (0, 2.8)], 1), 6 if L else 12, METAL, crease=20)), 'brass').rx(90 * s).mv(e[0], e[1], e[2] + s * .2)
    m.pt = dict(gas=(P[0][0], P[0][1], -d / 2), out=(P[-1][0], P[-1][1], d / 2)); return m
@shape('burner', hero=1, dims=(14, 9, 14), lim1=560)
def burner(w, h, d, L, pid=None):
    """little camp stove that sits on a 1 lb cylinder: nut below, valve knob to the front, head, four pot arms"""
    m = metal(lathe(fil([(1.35, 0), (1.95, 0, .12), (1.95, 1.7, .15), (1.1, 2.1), (1.1, 3.), (0, 3.)], 2 if L == 0 else 1), q3(L, 24, 14, 8), METAL, crease=35), 'brass'); m += lathe([(1.35, 1.8), (1.35, 0)], q3(L, 16, 9, 5), RUB); s = q3(L, 26, 16, 8)
    m += metal(rod((0, 2.5, 0), (0, 2.5, 3.4), .6, q3(L, 10, 6, 4), METAL), 'brass'); m += rod((0, 2.5, 3.2), (0, 2.5, 4.6), .32, q3(L, 8, 5, 3), METAL); m += knob(1.35, 1.3, L).rx(90).mv(0, 2.5, 4.5)
    m += lathe([(.75, 2.9), (.8, 3.9), (.65, 4.2), (.65, 5.1)], q3(L, 16, 10, 5), METAL, crease=45)
    if L == 0:
        for i in range(4): m += plate([ell(.18, .28, 6)], .02, 0, RUB, back=False).mv(0, 3.5, .8).ry(i * 90 + 45)
    hd = lathe(fil([(.65, 5.0), (1.7, 5.5, .3), (2.35, 6.1, .2), (2.4, 6.8, .1), (2.2, 7.0, .1), (1.9, 6.85), (0, 6.95)], 2 if L == 0 else 1), s, METAL, crease=45); m += metal(hd, 'steel')
    if L == 0:
        for i in range(24): m += plate([ell(.1, .22, 5)], .02, 0, RUB, back=False).mv(0, 6.45, 2.42).ry(i * 15)
        for i in range(12): m += plate([ell(.11, .11, 5)], .01, 0, RUB, back=False).rx(-90).mv(0, 6.93, 1.4).ry(i * 30)
    for i in range(4):  # arms: folded steel strip, teeth on top
        a = i * 90 + 45; o = [(1.0, 4.4), (2.7, 4.7), (6.6, 7.6), (w / 2, h - .3), (w / 2 - .1, h)] + ([(6.2 - k * .8, h - (.28 if k % 2 == 0 else 0)) for k in range(5)] if L == 0 else []) + [(2.9, h), (2.8, h - .7), (4.7, h - .9), (2.5, 5.7), (1.0, 5.3)]; m += metal(plate([V(*o)], .22, .05 if L == 0 else 0, METAL, crease=20), 'steel').ry(a)
    m += metal(lathe([(1.05, 4.3), (1.3, 4.35), (1.3, 5.3), (1.05, 5.35)], q3(L, 16, 10, 5), METAL, crease=35), 'steel'); m.flame = (0, 7.1, 0); m.lens = (0, 6.9, 0); m.pt = dict(gas=(0, 0, 0)); return m
@shape('x_gasbase', dims=(17, 3.4, 17))
def x_gasbase(w, h, d, L, pid=None):
    """plastic foot a cylinder clicks into, three legs"""
    m = lathe(fil([(4.7, .5), (5.6, .5, .2), (5.6, 3.2, .3), (5.0, 3.4, .1), (4.95, 1.4), (0, 1.3)], 2 if L == 0 else 1), q3(L, 30, 18, 9), C1, crease=45); m += lathe([(0, .5), (4.7, .5)], q3(L, 30, 18, 9), C1)
    for i in range(3): m += solidbox(2.6, 1.5, 4.4, .6, (1, 1, 2), q3(L, 2, 1, 0), C1, lambda G: G + np.stack([0 * G[..., 0], np.clip(2.2 - G[..., 2], 0, 4.4) / 4.4 * .9 * (G[..., 1] > .7), 0 * G[..., 0]], -1), y=.12).mv(0, 0, 6.2).ry(i * 120 + 60); m += cyl(1.1, .35, q3(L, 12, 8, 4), RUB, .1).mv(0, 0, 7.2).ry(i * 120 + 60)
    m.pt = dict(gas=(0, 1.35, 0)); return m
# ---------- current ----------
def clamp(L, mt, big=1.):
    """jumper clamp, jaws to +z, handles to -z, lies on its side"""
    m = M(); s = q3(L, 10, 7, 4)
    for u in (1, -1):
        J = [(.25, 9.2), (.3, 8.2), (1.15, 6.6), (1.55, 3.8), (.95, .4), (-.1, -.6), (-.2, .8), (.55, 3.6), (.45, 5.6)] + ([(-.02 + .22 * (k % 2), 6.2 + k * .5) for k in range(6)] if L == 0 else [(0, 6.4), (0, 9)]); m += metal(plate([V(*[(x * u, z) for x, z in J])], 1.5, .12 if L == 0 else 0, METAL, crease=25), 'copper').rx(90)
        P = spline([(u * .5, 0, 2.6), (u * 1.5, 0, .4), (u * 2.0, 0, -2.4), (u * 1.7, 0, -5.4)], q3(L, 9, 4, 2)); k = np.linspace(0, 1, len(P)); m += sweep(P, (np.interp(k, [0, .2, .8, 1], [.8, 1.05, 1.05, .7]), np.interp(k, [0, .3, 1], [.5, .62, .5])), s, mt, 'round' if L == 0 else 'flat', up=(0, 1, 0), crease=60)
    m += metal(rod((0, -.95, .8), (0, .95, .8), .5, q3(L, 12, 8, 5), METAL), 'zinc')
    if L == 0: H = helix(.62, -.7, .7, 5, 40); m += metal(sweep(H + V(0, 0, .8), .12, 4, METAL), 'steel')
    m += sweep(spline([(1.7, 0, -4.6), (1.5, 0, -7), (.6, .0, -9.4)], q3(L, 6, 3, 1)), .5, q3(L, 9, 6, 4), mt); return m.mv(0, 1, 0)
@shape('x_clampred', dims=(5.6, 2.1, 19), lim1=420)
def x_clampred(w, h, d, L, pid=None):
    m = clamp(L, SKIN)
    for c in m.c:
        if c['mat'][0] == SKIN: P = c['P']; c['lay'] = 'tomato_pepper'; c['uv'] = np.stack([.3 + .02 * P[:, 0], .24 + .01 * P[:, 2]], 1)
    m.pt = dict(wire=(.6, 1, -9.4), bite=(0, 1, 8.2)); return m
@shape('x_clampblack', dims=(5.6, 2.1, 19), lim1=420)
def x_clampblack(w, h, d, L, pid=None): m = clamp(L, RUB); m.pt = dict(wire=(.6, 1, -9.4), bite=(0, 1, 8.2)); return m
@shape('x_plug', dims=(3, 3, 9))
def x_plug(w, h, d, L, pid=None):
    """mains plug, pins to +z, cable stub to -z"""
    m = solidbox(2.9, 2.9, 3.4, .7, (1, 1, 1), q3(L, 3, 1, 0), RUB, y=.05).mv(0, 0, .9); m += lathe([(1.2, -.8), (.8, -1.4), (.85, -1.7), (.55, -2.), (.6, -2.3), (.45, -2.7), (.4, -4.4), (0, -4.4)][::-1], q3(L, 14, 9, 5), RUB, crease=40).rx(90).mv(0, 1.5, .1)
    for x in (-.62, .62): m += metal(rbox(.16, .64, 1.9, .03, 0, METAL, y=1.55).mv(x, 0, 3.5), 'brass')
    m += metal(rod((0, .85, 2.5), (0, .85, 4.5), .24, q3(L, 8, 5, 3), METAL), 'brass'); m.pt = dict(wire=(0, 1.5, -4.3)); return m
@shape('x_socketstrip', dims=(30, 3.6, 6))
def x_socketstrip(w, h, d, L, pid=None):
    m = solidbox(w, h, d, .9, (1, 1, 1), q3(L, 3, 1, 0), WHITE)
    if L == 2: return m
    for i in range(6):
        x = -10.2 + i * 3.9; m += plate([rr2(2.9, 3.6, .9)], .14, .05, WHITE, back=False).rx(-90).mv(x, h + .06, 0)
        if L == 0:
            for a in (-.55, .55): m += plate([rr2(.24, .85, .05, 0)], .02, 0, RUB, back=False).rx(-90).mv(x + a, h + .15, -.35)
            m += plate([ell(.27, .27, 8)], .02, 0, RUB, back=False).rx(-90).mv(x, h + .15, .85)
    m += solidbox(1.6, .8, 2.6, .25, (1, 1, 1), 1, LENS, y=h - .35).mv(12.9, 0, 0).rz(0); m += lathe([(0, 0), (.75, 0), (.55, 1.6), (.5, 2.), (0, 2.)], q3(L, 12, 8, 4), RUB, crease=40).rz(90).mv(-w / 2 + .2, h * .5, 0); m.lens = (12.9, h, 0); m.pt = dict(wire=(-w / 2 - 1.6, h * .5, 0)); return m
@shape('x_cable', dims=(100, 1.1, 14))
def x_cable(w, h, d, L, pid=None): t = np.linspace(-1, 1, q3(L, 34, 16, 7)); return sweep(np.stack([t * w / 2, .45 + .1 * np.sin(t * 9) ** 2, d * .42 * np.sin(t * 4.2 + .4) * (1 - t * t * .3)], 1), .42, q3(L, 8, 6, 3), RUB, crease=80)
@shape('x_hoseend', dims=(3.6, 3.6, 7))
def x_hoseend(w, h, d, L, pid=None):
    """brass hose coupling, thread to +z"""
    s = q3(L, 24, 14, 7); p = [(.9, -3.5), (1.25, -3.5), (1.25, -1.2), (1.4, -1.1)]; m = metal(lathe(p + [(1.1, -1.1), (.9, -3.5)][:0], s, METAL, crease=35), 'brass'); m += metal(knob(1.75, 1.9, L, METAL, 12), 'brass').rx(90).mv(0, 0, -1.); th = [(1.3, .9)] + [(1.3 if k % 2 == 0 else 1.45, 1.1 + k * .28) for k in range(8)] + [(1.3, 3.5), (.95, 3.5), (.9, 1.)]; m += metal(lathe(th if L == 0 else [(1.4, .9), (1.4, 3.5), (.95, 3.5), (.9, 1)], s, METAL, crease=35), 'brass'); m += lathe([(.9, 1.2), (0, 1.2)], s, RUB); return m.rx(90).mv(0, 1.8, 0)
# ---------- fire ----------
@shape('x_coals', dims=(30, 5, 30), hero=1, lim0=1700)
def x_coals(w, h, d, L, pid=None):
    """bed of briquets for a grill or fire bowl"""
    m = heapm(w, h * .7, d, L, RUB, None, 21, rough=.2); g = rng(21); n = q3(L, 38, 18, 8)
    for i in range(n): a = i * 2.4; q = sqrt((i + .5) / n) * w * .44; b = lambda A, F, G: np.sign(G) * np.abs(G / V(2.5, 1.5, 2.3)) ** .8 * V(2.5, 1.5, 2.3) * (1 + .1 * vnoise(G + i * 3, 4))[..., None]; m += ball((2.5, 1.5, 2.3), *q3(L, (8, 5), (6, 3), (5, 3)), RUB if i % 3 else C1, b, crease=60, lay=None if i % 3 else 'grain', ao=.7 + .3 * g.random()).rx(g.normal() * 22).rz(g.normal() * 22).ry(g.random() * 360).mv(q * cos(a), h * .62 * max(.1, 1 - (q / w * 2) ** 2) + .9, q * sin(a))
    m.flame = (0, h * .8, 0); return m
def log(l, r, L, seed, char=0):
    n = q3(L, 18, 9, 5); a = np.arange(n) / n * tau; g = rng(seed); f = r * (.88 + .2 * g.random(n) + .06 * np.sin(a * 2 + seed)); hf = n // 2 + 1; z = np.linspace(-l / 2, l / 2, q3(L, 6, 3, 1) + 1); sec = np.stack([np.cos(a) * f, np.sin(a) * f * .9], 1); G = np.array([np.c_[np.vstack([sec, sec[:1]]) * (1 + .05 * vnoise(np.array([[zz / 3, seed, 0]]), 2)[0]) + V(.25 * sin(zz * .4 + seed), 0), np.full(n + 1, zz)] for zz in z]); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(np.vstack([sec, sec[:1]]), axis=0), axis=1))]; U = np.stack([np.repeat(z[:, None], n + 1, 1), np.repeat(s[None], len(z), 0)], 2); m = M(); grid(m, G[:, :hf + 1], U[:, :hf + 1], WOOD, lay='bark', crease=45); grid(m, G[:, hf:], U[:, hf:], WOOD, lay='wood', crease=40)
    for j, up in ((0, 0), (-1, 1)): c = G[j][:-1]; o = np.arange(n); T = np.stack([o, (o + 1) % n, np.full(n, n)], 1); m.add(np.vstack([c, c.mean(0)]), T if up else T[:, ::-1], np.vstack([sec, [[0, 0]]]) + V(6, 6), WOOD, lay='woodend')
    return m
@shape('x_logs', dims=(34, 22, 34), hero=1)
def x_logs(w, h, d, L, pid=None):
    """split wood laid for a fire: two below, two across, one leaning"""
    m = M()
    for i, (x, y, z, ry_, rx_, l, r) in enumerate(((-6.5, 3.6, 0, 6, 0, 32, 4.), (6.3, 3.6, 0, -5, 0, 31, 3.9), (0, 10.3, -5.5, 86, 0, 32, 3.7), (0, 10.2, 5.6, 97, 0, 31, 3.6), (1, 16., 0, 38, -7, 30, 3.4))): m += log(l, r, L, i + 3).rz(i * 70).rx(rx_).ry(ry_).mv(x, y, z)
    m.flame = (0, h * .5, 0); return m
@shape('x_embers', dims=(28, 3.4, 28), lim0=1450)
def x_embers(w, h, d, L, pid=None):
    """glowing bits (mat 10) in ash"""
    m = heapm(w, h * .7, d, max(L, 1), WHITE, 'grain', 31, rough=.2); g = rng(31); n = q3(L, 46, 20, 8)
    for i in range(n): a = i * 2.4; q = sqrt((i + .5) / n) * w * .4; s = .8 + g.random() * .9; m += pebble(s, i, *q3(L, (6, 4), (5, 3), (4, 3)), LENS if i % 5 < 3 else RUB, None, .35, crease=30).ry(g.random() * 360).mv(q * cos(a), h * .55 * (1 - (q / w * 2) ** 2) + .4, q * sin(a))
    m.lens = (0, h * .6, 0); m.flame = (0, h * .7, 0); return m
@shape('x_stream', dims=(2, 100, 2), lim0=400, lim1=200, lim2=60)
def x_stream(w, h, d, L, pid=None):
    """liquid being poured, thinner towards the bottom"""
    t = np.linspace(0, 1, q3(L, 15, 9, 4)); s = 8; a = np.arange(s + 1) / s * tau; r = (.62 + .38 * t ** .6) * (1 + .05 * np.sin(t * 23)); G = np.array([np.stack([w / 2 * q * (1 + .06 * sin(y * 17)) * np.sin(a), np.full(s + 1, y * h), d / 2 * q * np.cos(a)], 1) for q, y in zip(r, t)]); G = np.concatenate([np.repeat(V(0, 0, 0)[None, None], s + 1, 1), G, np.repeat(V(0, h, 0)[None, None], s + 1, 1)]); m = grid(M(), G, None, LIQ, crease=80); m.liq = (0, h); return m
@shape('x_wick', dims=(1, 5, 1))
def x_wick(w, h, d, L, pid=None): m = sweep(spline([(0, 0, 0), (.05, h * .6, 0), (.18, h * .85, .05), (.3, h, .1)], q3(L, 8, 4, 2)), .2, q3(L, 7, 5, 3), WHITE, lay='rope', tile=1.6); m += rod((.17, h * .84, .05), (.31, h, .1), .23, q3(L, 7, 5, 3), RUB); m.flame = (.3, h, .1); return m
@shape('x_batterydoor', dims=(7, .9, 6))
def x_batterydoor(w, h, d, L, pid=None):
    m = solidbox(w, .45, d, .2, (1, 1, 1), q3(L, 2, 1, 0), C1, y=.25)
    if L < 2:
        for i in range(4): m += solidbox(2.4, .12, .22, .05, (1, 1, 1), 0, C1, y=.68).mv(0, 0, d * .3 - i * .5)
        m += solidbox(1.6, .3, .9, .1, (1, 1, 1), 1, C1).mv(0, 0, d / 2 - .3)
        for x in (-1.6, 1.6): m += metal(lathe([(0, .05), (.7, .1), (.3, .27)][::-1], 8, METAL), 'zinc').lin(np.diag([1, -1, 1]), (x, .3, -d * .1))
    return m
@shape('x_carabiner', dims=(5, 1, 9))
def x_carabiner(w, h, d, L, pid=None):
    P = np.array(fil([(-1.4, -4.2, 1.2), (1.6, -4.2, 1.2), (2.1, 3.9, 1.8), (-1.2, 4.1, 1.8), (-2.1, 2.4, .8)], q3(L, 5, 3, 1), True)); P = np.c_[P[:, 0], np.full(len(P), .5), P[:, 1]]; m = sweep(P, .45, q3(L, 9, 6, 4), C1, closed=False, crease=70); m += metal(rod(P[-1], P[0], .32, q3(L, 8, 5, 3), METAL), 'steel').set(part=3); m += metal(rod((-1.98, .02, 2.2), (-1.98, .98, 2.2), .55, q3(L, 8, 5, 4), METAL), 'steel'); return m
# ---------- more shapes for variants ----------
from meshes_packs import bottlebody
@shape('bottletall', 'wrap', dims=(6.5, 30, 6.5), lim1=480, lim2=150)
def bottletall(w, h, d, L, pid=None):
    """slim glass bottle: syrup, olive oil, sparkling water"""
    r = w / 2; s = q3(L, 32, 22, 12); rn = r * .4; hc = h * .085; yt = h - hc; lab = (h * .1, h * .52)
    m = lathe(fil([(0, .9), (r * .55, .5), (r * .88, 0, .25), (r, .5, .4), (r, h * .1), (r, h * .52), (r, h * .6, 2.), (rn * 1.35, h * .76, 3.), (rn, h * .82, 1.), (rn, yt - .5), (rn * 1.25, yt - .4, .1), (rn * 1.25, yt, .1), (rn * .9, yt)] if L < 2 else [(0, 0), (r, 0), (r, h * .1), (r, h * .52), (r, h * .58), (rn, h * .8), (rn, h), (0, h)], q3(L, 4, 2, 0)), s, CLEAR, label=lab, mats=(lambda a, y, i: C3 if y > yt else CLEAR) if L == 2 else None, crease=60)
    if L < 2: m += neck(rn * .95, yt - .3, h - .3, L, CLEAR); m += cap(rn * 1.3, hc, L, C3, yt, 24)
    m.liq = (.8, h * .74); return m
@shape('bottleround', 'wrap', dims=(10, 19, 10), lim1=480, lim2=150)
def bottleround(w, h, d, L, pid=None):
    """bellied bottle with a small ring handle at the neck: maple syrup, juice, sauce"""
    r = w / 2 * .97; s = q3(L, 34, 22, 12); rn = r * .33; hc = h * .12; yt = h - hc; lab = (h * .12, h * .5); m = lathe(fil([(0, .7), (r * .6, .4), (r * .84, 0, .4), (r * .97, h * .08, 1.2), (r, h * .12), (r, h * .5), (r * .97, h * .56, 1.6), (r * .6, h * .72, 2.), (rn, h * .8, .8), (rn, yt)] if L < 2 else [(0, 0), (r * .85, 0), (r, h * .12), (r, h * .5), (rn, h * .78), (rn, h), (0, h)], q3(L, 4, 2, 0)), s, CLEAR, label=lab, mats=(lambda a, y, i: C3 if y > yt else CLEAR) if L == 2 else None, crease=60)
    if L < 2: m += neck(rn * .95, yt - .2, h - .3, L, CLEAR); m += cap(rn * 1.25, hc, L, C3, yt, 22); a = np.linspace(-.6, pi + .1, q3(L, 11, 6, 3)); m += sweep(np.stack([rn * .9 + r * .22 * np.sin(a) + .3, h * .8 + h * .055 * np.cos(a), 0 * a], 1), .28, q3(L, 8, 6, 4), CLEAR)
    m.liq = (.5, h * .68); return m
@shape('jarwide', 'wrap', dims=(11, 9, 11), lim1=480, lim2=150)
def jarwide(w, h, d, L, pid=None):
    """low wide jar with a metal lid: salsa, cream, pickles"""
    r = w / 2; s = q3(L, 38, 22, 12); hc = h * .19; yt = h - hc; rc = r * .93; lab = (h * .12, h * .66)
    if L == 2: return lathe([(0, 0), (r, 0), (r, h * .12), (r, h * .66), (r, yt - .4), (rc, yt), (rc, h), (0, h)], s, C1, label=lab, mats=lambda a, y, i: C3 if y > yt else C1)
    m = lathe(fil([(0, .5), (r * .75, .4), (r * .88, 0, .2), (r, .8, .5), (r, h * .12), (r, h * .66), (r, h * .72, .4), (rc * .92, yt - .05, .2)], 3 if L == 0 else 2), s, CLEAR, label=lab, crease=50); m += neck(rc * .9, yt - .1, h - .25, L, CLEAR, inside=False); m += lathe([(rc * .78, h - .26), (rc * .78, h * .6)], s, CLEAR, part=2); m += lumps(rc * .8, rc * .8, h * .74, .16, 2.2, C1, L, 4); m += lathe(fil([(rc * .97, yt), (rc * 1.0, yt + .08, .05), (rc, h - .2, .15), (rc - .35, h, .1), (rc * .85, h - .08), (rc * .3, h - .05), (0, h)], 2 if L == 0 else 1), s, C3, part=1, crease=35)
    m.liq = (.4, h * .7); return m
@shape('tubecap', 'flat', dims=(6, 17, 4))
def tubecap(w, h, d, L, pid=None):
    """soft tube standing on its cap, crimped flat at the top: toothpaste, lotion, sun cream. front u 0 .. .5"""
    n = q3(L, 28, 20, 10); hc = h * .13; u = np.arange(n + 1) / n; ang = (u - .25) * tau; R0 = min(w, d) * .5 * .98; ts = q3(L, (0, .02, .06, .2, .4, .6, .8, .93, .932, .96, 1), (0, .04, .3, .6, .93, 1), (0, .5, 1)); G = []
    for t in ts: k = np.clip(t / .93, 0, 1) ** 1.35; a, b = lerp(R0, w / 2, k), lerp(R0, .12, k); sh = .82 + .18 * min(1, t / .06); G.append(np.stack([np.sin(ang) * a * sh, 0 * ang + hc + t * (h - hc), np.cos(ang) * b * sh], 1))
    G = np.array(G); U = np.stack([np.repeat(np.where(u <= .5, u, u)[None], len(ts), 0) * .996 + .002, np.repeat(np.array(ts)[:, None], n + 1, 1)], 2); m = grid(M(), G, U, LABEL, crease=60, fin=POLISH); rc = R0 * .92; m += lathe(fil([(0, 0), (rc * .98, 0, .15), (rc, hc, .1), (rc * .7, hc + .02)], 2 if L == 0 else 1), q3(L, 28, 18, 9), WHITE, part=1, crease=40); m += neck(rc * .45, 0.02, hc, L, WHITE).lin(np.diag([1, -1, 1]), (0, hc, 0)) if L < 2 else M(); return m
@shape('cancap', 'wrap', dims=(5.5, 15, 5.5), lim1=480, lim2=150)
def cancap(w, h, d, L, pid=None):
    """short spray can with a full-width cap"""
    r = w / 2; s = q3(L, 32, 22, 12); yc = h * .78; lab = (h * .04, h * .76)
    if L == 2: return lathe([(0, 0), (r, 0), (r, h * .04), (r, h * .76), (r, h), (0, h)], s, C3, label=lab)
    m = lathe(fil([(0, .5), (r * .78, .35), (r * .88, 0, .08), (r, .06, .06), (r, .3, .06), (r * .985, h * .04), (r * .985, h * .76), (r, yc - .1, .06), (r * .95, yc, .05), (r * .6, yc + .9, .5), (.8, yc + 1.1), (.8, yc + 1.3), (0, yc + 1.3)], 2 if L == 0 else 1), s, METAL, label=lab, crease=45); m += lathe(fil([(r * .97, yc), (r, yc + .1, .05), (r * .985, h - .5, .4), (r * .7, h, .3), (0, h)], 3 if L == 0 else 2), s, C3, part=1, crease=40); m += lathe(fil([(.3, yc + 1.2), (.3, yc + 1.5), (.65, yc + 1.5, .05), (.6, yc + 2.2, .15), (0, yc + 2.2)], 1), q3(L, 12, 8, 5), WHITE); return m
@shape('boxwide', 'box', dims=(26, 14, 8))
def boxwide(w, h, d, L, pid=None):
    """low wide carton with a perforated window lid that hinges back"""
    if L == 2: return gbox(w, h, d, 0, (1, 1, 1), 0)
    m = carton(w, h, d, L)
    if L == 0: yy = h * .72; m += seam((-w / 2 + .1, yy, d / 2), (w / 2 - .1, yy, d / 2), .05, (0, 0, 1), .55, uv=(.2, .7)); [m.__iadd__(seam((s * w / 2, yy, d / 2 - .1), (s * w / 2, h - .3, -d / 2 + .3), .05, (s, 0, 0), .55, uv=(.45 if s > 0 else .95, .7))) for s in (1, -1)]
    return m
@shape('bagstand', 'flat', dims=(16, 24, 9))
def bagstand(w, h, d, L, pid=None):
    """stand-up pouch with a gusset, zip and round corners: nuts, coffee, granola"""
    from meshes_packs import STUFF; from meshes_parts import bag
    m = bag(w, h, d, L, (0, 1.5), 3.4, wr=.2, seed=11, pinch=.03, low=.5, tear=h * .16, stuff=pieces_(blob((.9, .6, .6), C1, None, .15), 1.3, 50), fill=lambda t: np.clip(t * 22 + .55, 0, 1) ** .5 * np.clip((1 - t) * 1.45, 0, 1) ** .75)
    if L < 2:  # gusset floor and zip
        a = np.linspace(-1, 1, q3(L, 13, 7, 3)); r = np.clip(1 - np.abs(a) ** 3, 0, 1) ** .5 * d * .4; G = np.array([np.stack([a * w * .47, .12 + 1.1 * (1 - abs(e)) * (1 - a * a), e * r], 1) for e in (1, .5, 0, -.5, -1)]); m += grid(M(), G[::-1], None, C1, crease=70)
        if L == 0: m += seam((-w * .46, h * .87, d * .2), (w * .46, h * .87, d * .2), .18, (0, 0, 1), .8, uv=(.2, .87), part=1)
    return m
@shape('mugcurve', dims=(12, 9, 9), lim1=480, lim2=150)
def mugcurve(w, h, d, L, pid=None):
    """bellied mug with a big ear"""
    r = d / 2; s = q3(L, 36, 22, 12); x = -w / 2 + r; m = lathe(fil([(0, .35), (r * .5, .3), (r * .56, 0, .1), (r * .64, .15, .2), (r * .97, h * .3, 2), (r, h * .5, 2), (r * .84, h * .85, 1.5), (r * .86, h - .1, .1), (r * .82, h, .1), (r * .78, h - .2, .1), (r * .76, h * .84, 1.4), (r * .9, h * .5, 2), (r * .86, h * .3, 1.8), (r * .5, .7), (0, .6)] if L < 2 else [(0, 0), (r * .6, 0), (r, h * .4), (r * .86, h), (r * .78, h), (r * .88, h * .4), (0, .7)], q3(L, 3, 2, 0)), s, C1, crease=65, fin=POLISH).mv(x)
    if L < 2: m += lathe([(r * .872, h * .9), (r * .885, h * .93), (r * .872, h * .96)], s, C2).mv(x)
    m += sweep(spline([(x + r * .8, h * .82, 0), (x + r * 1.2, h * .9, 0), (w / 2 - .55, h * .68, 0), (w / 2 - .75, h * .38, 0), (x + r * 1.12, h * .2, 0), (x + r * .88, h * .26, 0)], q3(L, 16, 8, 4)), (.42, .7), q3(L, 10, 7, 4), C1, crease=70, fin=POLISH); m.liq = (.6, h * .86); return m
@shape('bowldeep', dims=(16, 8, 16), lim1=480, lim2=150)
def bowldeep(w, h, d, L, pid=None):
    """cereal bowl on a foot ring"""
    r = w / 2; s = q3(L, 38, 22, 12); m = lathe(fil([(0, .7), (r * .42, .65), (r * .44, 0, .1), (r * .52, 0, .1), (r * .54, .7, .1), (r * .86, h * .42, 2.5), (r * .985, h - .15), (r * .985, h, .12), (r * .94, h, .12), (r * .8, h * .42, 2.5), (r * .45, 1.15, 1), (0, 1.05)] if L < 2 else [(0, 0), (r * .52, 0), (r * .86, h * .42), (r, h), (r * .94, h), (r * .8, h * .45), (0, 1.1)], q3(L, 3, 2, 0)), s, C1, crease=60, fin=POLISH)
    if L < 2: m += lathe([(r * .952, h * .82), (r * .977, h * .86), (r * .982, h * .92)], s, C2)
    m.liq = (1.1, h * .85); return m
@shape('vase', dims=(13, 26, 13), lim1=620, lim2=150)
def vase(w, h, d, L, pid=None):
    r = w / 2; s = q3(L, 36, 22, 12); o = [(r * .5, 0), (r * .62, h * .08), (r * .95, h * .3), (r, h * .42), (r * .8, h * .62), (r * .42, h * .8), (r * .4, h * .88), (r * .6, h)]; k = q3(L, 18, 10, 5); O = spline([(a, b, 0) for a, b in o], k)[:, :2]; I = O[::-1] * V(1, 1) - np.c_[np.full(len(O), .35), np.zeros(len(O))]; I = I[I[:, 1] > .8]; m = lathe(np.vstack([[(0, .3), (r * .46, .25)], O, I, [(0, 1.)]]), s, C1, crease=60, fin=POLISH)
    if L < 2:
        for y in (.235, .25): m += lathe([(np.interp(h * y, O[:, 1], O[:, 0]) + .005, h * y - .1), (np.interp(h * y, O[:, 1], O[:, 0]) + .06, h * y), (np.interp(h * y + .1, O[:, 1], O[:, 0]) + .005, h * y + .1)], s, C2)
    m.liq = (1., h * .8); return m
