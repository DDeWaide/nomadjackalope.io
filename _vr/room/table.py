"""The heavy table, in rig space: top at y = -0.075. leg = 1 on every point that goes down with the floor when the table is made higher."""
import numpy as np, math
from geo import *
from chest import quad, nails, offset, XR, YR, ZR, BRASS, WALNUT, GOLD
import carve as cv
from carve import Cv, bez

H0 = .62                             # the table setting the legs are modelled at
Y = -.075; X0, X1, Z0, Z1 = -1.48, 1.48, -.80, .79; TH = .046
FOOT = (-.712, -.545, .712, .598)    # under the chest: never seen
OAK = (0, .42, 0)
def top():
    o = []; fx0, fz0, fx1, fz1 = FOOT; m = .012; bb = .115     # breadboard ends
    zs = [Z0 + m, -.50, -.215, .075, .355, .598, Z1 - m]
    def board(x0, x1, z0, z1, dens, na=1, nb=1, axis='x', col=(1, 1, 1)):
        g = .0009; b = .0016; P = np.array([[(x, Y - (b if e else 0), z) for z, e in ((z0 + g, 1), (z0 + g + b, 0), (z1 - g - b, 0), (z1 - g, 1))] for x in np.linspace(x0, x1, na + 1)]); N = np.array([[nrm((0, 1, s)) for s in (-.9, 0, 0, .9)]] * (na + 1)); q = [grid(P, N, np.linspace(0, x1 - x0, na + 1), np.array([0, b, z1 - z0 - 2 * g - b, z1 - z0 - 2 * g]), mat='oak', rt=OAK, dens=dens, col=col)]; return fixwind(wood(q, 'x'))
    rng = np.random.default_rng(5)
    for i in range(6):
        a, b = zs[i], zs[i + 1]; tone = tuple(rng.uniform(.80, 1.16) * np.array([1, rng.uniform(.95, 1.03), rng.uniform(.9, 1.05)])); spans = [(X0 + bb, X1 - bb)] if i == 5 or b <= fz0 or a >= fz1 - .001 else [(X0 + bb, fx0), (fx1, X1 - bb)]
        if i == 0: b0 = b; spans = [(X0 + bb, X1 - bb)]
        cut = lambda s: [(s[0] + (s[1] - s[0]) * j / 3, s[0] + (s[1] - s[0]) * (j + 1) / 3) for j in range(3)] if s[1] - s[0] > 1.5 else [s]
        for s in spans:
            q = [p for c in cut(s) for p in board(*c, a, b, 1.5 if i == 5 else .60 if i == 0 else 1.05, 2, col=tone)]
            for p in q: p.W = p.P + np.array([i * 3.7, 0, i * 5.1])      # one plank: the grain runs on
            o += q
    for s in (-1, 1):      # the end boards run the other way
        q = board(Z0 + m, Z1 - m, 0, bb - m, .8, 3, col=tuple(rng.uniform(.85, 1.1) * np.ones(3))); move(q, y=-Y); axes(q, ZR, YR, (-1, 0, 0)) if s > 0 else axes(q, (0, 0, -1), YR, XR); a, b = bounds(q); move(q, (X1 - m - b[0]) if s > 0 else (X0 + m - a[0]), Y, (Z0 + m - a[2])); o += q
        o += [k for z in (-.66, -.36, -.07, .21, .48, .69) for k in shared(nails([(s * (1.48 - bb * .55), Y + .0004, z)], .0050, .18, 7, (0, 1, 0)), 'peg')]
    # a dark board under the planks, so that no light shows through the joints
    for a, b, p, q in ((X0 + .02, Z0 + .02, X1 - .02, fz0 + .01), (X0 + .02, fz1 - .01, X1 - .02, Z1 - .02), (X0 + .02, fz0, fx0 + .01, fz1), (fx1 - .01, fz0, X1 - .02, fz1)): o += quad((a, Y - .0060, q), (p - a, 0, 0), (0, 0, b - q), mat='soot', rt=(0, 0, 3), dens=.06)
    # the moulded edge
    P = path([(-.034, -.0500), (-.030, -.0460)], arc(-.0220, -.0400, .0065, -90, 0, 2), [(-.0150, -.0345)], arc(-.0125, -.0185, .0135, -80, 60, 6), arc(-.0118, -.0060, .0058, -10, 90, 3), [(-.0190, -.0014)]); xs = [X0 + (X1 - X0) * j / 3 for j in range(4)]; e = sweep(P, [(x, -Z1) for x in xs] + [(X1, 0)] + [(x, -Z0) for x in xs[::-1]] + [(X0, 0)], True, mat='oak', rt=OAK, dens=1.0); axes(e, XR, (0, 0, -1), YR); move(e, y=Y - .0002); o += e
    # apron with a scalloped lower edge
    for (x0, z0, x1, z1) in ((-1.26, .62, 1.26, .62), (1.26, -.62, -1.26, -.62), (1.26, .62, 1.26, -.62), (-1.26, -.62, -1.26, .62)):
        L = math.hypot(x1 - x0, z1 - z0); n = int(L / .21); t = np.linspace(0, L, n * 6 + 1); low = -.150 + .022 * np.abs(np.sin(t / L * n * np.pi)) ** .8; g = grid(np.stack([np.stack([t, low, np.zeros_like(t)], 1), np.stack([t, np.full_like(t, -.048), np.zeros_like(t)], 1)], 1), np.tile([0, 0, 1.], (len(t), 2, 1)), t, np.array([0, .10]), mat='oak', rt=OAK, dens=.3); d = np.array([(x1 - x0) / L, 0, (z1 - z0) / L]); q = [g]; axes(q, d, YR, np.cross(d, YR)); move(q, x0, Y, z0); o += fixwind(wood(q, 'x'))
    return o
def legs():
    """turned legs: square block, vase, long plain shaft that takes up the change in height, ball, foot"""
    o = []; yt = Y - .048; yb = -H0
    vase = path([(.030, 0), (.038, .004), (.040, .012), (.034, .018), (.026, .024), (.030, .034), (.044, .058), (.050, .080), (.046, .098), (.034, .112), (.030, .120), (.036, .126), (.036, .134)])
    for sx in (-1, 1):
        for sz in (-1, 1):
            x, z = sx * 1.20, sz * .56; k = dict(mat='oak', rt=OAK, dens=.45); b = box(.092, .100, .092, .006, 'y', **k); move(b, x, yt - .050, z); v = lathe(vase, 10, sharp=60, **k); move(v, x, yt - .234, z); sh = lathe([(.0285, 0), (.0285, 1)], 10, **k)
            for p in sh: p.P[:, 1] = np.where(p.P[:, 1] > .5, yt - .234, yb + .160); p.leg_w = (p.P[:, 1] < yt - .3).astype(float) if yt - .234 - (yb + .16) > .02 else np.zeros(len(p.P)); p.P += np.array([x, 0, z])
            low = np.array([p.P[:, 1].min() for p in sh]).min()
            for p in sh: p.leg_w = (np.abs(p.P[:, 1] - low) < 1e-6).astype(float); p.h = .2; p.UV[:, 1] *= .2 / max(p.UV[:, 1].max(), 1e-6)
            f = lathe(path([(.030, .160), (.044, .152), (.046, .144), (.034, .136), (.034, .134)][::-1]), 12, sharp=60, **k) + box(.084, .084, .084, .006, 'y', **k); move(f[-3:], y=.094) if False else None; o += put(b + v, leg=0.) + sh
            q = lathe(path([(.034, .134), (.034, .137), (.047, .146), (.030, .160)]), 10, sharp=60, **k); bx = box(.086, .082, .086, .006, 'y', **k); move(bx, y=.093); ft = lathe(path([(.030, .0), (.044, .006), (.050, .022), (.044, .040), (.032, .052)]), 10, sharp=60, **k); g = q + bx + ft; move(g, x, yb, z); put(g, leg=1.); o += g
    for sx in (-1, 1): s = box(.062, .040, 1.04, .006, 'z', mat='oak', rt=OAK, dens=.35); move(s, sx * 1.20, yb + .093, 0); put(s, leg=1.); o += s
    s = box(2.34, .044, .085, .006, 'x', mat='oak', rt=OAK, dens=.35); move(s, 0, yb + .093, .0); put(s, leg=1.); o += s
    return o
def book(w, h, d, col, tilt=0., **k):
    """a closed old book lying flat: w along the spine, d deep, h thick"""
    o = []; t = .0032
    for y in (0, h - t): o += move(box(w, t, d, .0008, 'x', mat='hide', rt=(0, .3, 3), col=col, dens=1.), 0, y + t / 2, 0)
    a = np.radians(np.linspace(90, 270, 7)); P = np.array([[(x, h / 2 + h / 2 * math.sin(q), -d / 2 + .004 + h * .28 * math.cos(q)) for q in a] for x in np.linspace(-w / 2, w / 2, 6)]); N = np.array([[(0, math.sin(q), math.cos(q)) for q in a]] * 6); o += fixwind([grid(P, N, np.linspace(0, w, 6), a * h * .6, mat='hide', rt=(0, .3, 3), col=col, dens=1.)])
    for x in (-w * .32, -w * .10, w * .10, w * .32): r = np.array([[(x + dx, h / 2 + (h / 2 + .0016) * math.sin(q), -d / 2 + .004 + (h * .28 + .0018) * math.cos(q)) for q in a] for dx in (-.0022, .0022)]); o += fixwind([grid(r, np.array([[(0, math.sin(q), math.cos(q)) for q in a]] * 2), np.array([0, .0044]), a * h * .6, mat='hide', rt=(0, .35, 3), col=tuple(np.array(col) * 1.5), dens=.8)])
    o += quad((-w / 2 + .004, t, d / 2 - .005), (w - .008, 0, 0), (0, h - 2 * t, 0), mat='pages', rt=(0, 0, 3), dens=1.); o += quad((w / 2 - .004, t, d / 2 - .005), (0, 0, -d + .01), (0, h - 2 * t, 0), mat='pages', rt=(0, 0, 3), dens=.8); o += quad((-w / 2 + .004, t, -d / 2 + .005), (0, 0, d - .01), (0, h - 2 * t, 0), mat='pages', rt=(0, 0, 3), dens=.8); return o
def shroom(r, h, seg=9, col=(.42, .055, .02), stem=(.62, .50, .34), mat='dried', dens=1.):
    c = lathe(path([(r * .16, h * .66), (r * .62, h * .60), (r * .98, h * .66), (r * 1.0, h * .72), (r * .82, h * .88), (r * .45, h * .985), (0, h)]), seg, sharp=70, mat=mat, rt=(0, .3, 3), col=col, dens=dens); s = lathe(path([(0, 0), (r * .26, h * .02), (r * .30, h * .08), (r * .19, h * .25), (r * .16, h * .68)]), max(5, seg - 3), sharp=100, mat=mat, rt=(0, .1, 3), col=stem, dens=dens); return c + s
def things():
    """what lies on the table, clear of the doors when they swing"""
    o = []; b = book(.205, .034, .148, (.055, .014, .010)); rot(b, 'y', .30); move(b, -1.13, Y, -.36); o += b; b = book(.182, .026, .130, (.012, .026, .018)); rot(b, 'y', -.12); move(b, -1.125, Y + .0342, -.355); o += b
    # a brass hand bell on the books
    B = lathe(path([(.0225, 0), (.0238, .002), (.0205, .0100), (.0165, .0215), (.0140, .0300), (.0085, .0365), (.0030, .0385)]), 14, sharp=60, mat='brass', rt=BRASS, dens=1.1) + lathe(path([(.0030, .0385), (.0052, .0405), (.0030, .0430)]), 10, sharp=80, mat='brass', rt=BRASS, dens=1.) + lathe(path([(.0036, .0430), (.0062, .0520), (.0074, .0640), (.0056, .0740), (.0062, .0790), (.0040, .0840), (0, .0850)]), 10, sharp=60, mat='walnut', rt=(0, .5, 0), dens=1.); move(B, -1.10, Y + .0604, -.352); o += B
    # a turned bowl with walnuts and dried fly agarics
    W = lathe(path([(0, .0062), (.050, .0070), (.078, .0230), (.0885, .0440), (.0920, .0455), (.0945, .0440), (.0850, .0190), (.0560, .0030), (.0480, .0), ][::-1]), 20, sharp=70, mat='walnut', rt=(0, .45, 0), dens=1.); move(W, 1.12, Y, -.30); o += W; rng = np.random.default_rng(8)
    for i, (a, r, y) in enumerate(((.2, .046, .026), (1.4, .050, .027), (2.5, .044, .026), (3.7, .050, .028), (5.0, .047, .026), (0.9, .018, .040), (4.4, .016, .042))): n = ball(.0160, 9, 6, ry=.0150, mat='nut', rt=(0, .25, 3), dens=.9); scale(n, (1.12, 1, .96)); rot(n, 'z', rng.uniform(-.8, .8)); rot(n, 'y', rng.uniform(0, 6)); move(n, 1.12 + r * math.cos(a), Y + y, -.30 + r * math.sin(a)); o += shared(n, 'nut')
    for x, z, a, b, r in ((1.105, -.255, 1.2, .5, .024), (1.150, -.310, 1.35, 2.6, .021)): m = shroom(r, .050); rot(m, 'z', a); rot(m, 'y', b); move(m, x, Y + .050, z); o += m
    # the chest's key on a red ribbon
    t = np.linspace(0, 2 * np.pi, 13); k = tube(np.stack([.0110 * np.cos(t), .0020 * np.ones(13), .0085 * np.sin(t)], 1), .0021, 6, cap=False, mat='brass', rt=BRASS, dens=1.) + tube(np.array([(.0110, .0020, 0), (.030, .0020, 0), (.056, .0020, 0)]), .0023, 6, mat='brass', rt=BRASS, dens=1.); k += move(box(.0115, .0028, .0120, .0005, 'x', mat='brass', rt=BRASS, dens=1.), .0490, .0020, .0070); k += move(ball(.0034, 7, 4, mat='brass', rt=BRASS, dens=.9), .0140, .0024, 0); rot(k, 'y', .55); move(k, .93, Y + .0006, .33); o += k
    s = np.linspace(0, 1, 15); C = np.stack([.93 - .010 - .085 * s + .02 * np.sin(s * 7), Y + .0022 + .0035 * np.abs(np.sin(s * 9)) * (1 - s) + .0002, .335 + .035 * np.sin(s * 5) - .03 * s], 1); D = nrm(np.gradient(C, axis=0)); S = nrm(np.cross(D, (0, 1, 0))); P = np.stack([C - S * .0052, C + S * .0052], 1); o += fixwind([grid(P, np.tile([0, 1., 0], (15, 2, 1)), s * .13, np.array([0, .0104]), mat='cloth', rt=(0, .1, 3), col=(.20, .010, .010), dens=1.)])
    return o
def build():
    o = top() + legs() + things()
    for p in o:
        if not hasattr(p, 'leg_w'): p.leg_w = np.full(len(p.P), p.leg)
    return o
if __name__ == '__main__':
    for n, f in (('top', top), ('legs', legs), ('things', things)): p = f(); a, b = bounds(p); print(n, len(p), 'tris', ntri(p), 'verts', sum(len(q.P) for q in p), np.round(a, 3), np.round(b, 3), 'area', round(sum(q.w * q.h * q.dens ** 2 for q in p), 2))
