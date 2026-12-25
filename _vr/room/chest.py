"""The travelling showman's chest. Rig space in metres, modelled closed. Parts: 0 body, 1 lid, 2 left door, 3 right door, 4..13 candles."""
import numpy as np, math
from geo import *
import carve as cv
from carve import Cv, bez

XI, XO, ZB, YF, YT, YB = .655, .700, -.505, -.065, .340, -.075
LIDY, LIDZ = .340, -.520            # the lid's hinge line
HX, HZ, DW, DY0, DY1 = .700, .620, .695, -.060, .338    # door hinge, width, bottom, top
CARD = (.055, .048, .640, .350); WING = (.045, .045, .650, .353)     # x0 y0 x1 y1 on the door, from its hinge and bottom edge
CANDLES = [((-1 if i % 2 == 0 else 1) * .735, .352, -.40 + .20 * (i // 2)) for i in range(10)]     # 0 1 are the back pair: they burn longest
CH = .066                            # a candle's height
GOLD, WALNUT, BRASS = (.9, .55, 1), (0, .35, 0), (1., .75, 2)       # metal, gloss, which fine grain (0 wood, 1 gilding, 2 metal, 3 cloth)
XR, YR, ZR = (1, 0, 0), (0, 1, 0), (0, 0, 1)
def quad(o, a, b, na=1, nb=1, **k):
    """flat piece: corner o, edges a and b, normal a x b"""
    o, a, b = [np.array(v, float) for v in (o, a, b)]; u = np.linspace(0, 1, na + 1); v = np.linspace(0, 1, nb + 1); P = o + a * u[:, None, None] + b * v[None, :, None]; n = nrm(np.cross(a, b)); g = b if k.get('gv') else a; return fixwind(wood([grid(P, np.broadcast_to(n, P.shape), u * np.linalg.norm(a), v * np.linalg.norm(b), **k)], 'xyz'[int(np.argmax(np.abs(g)))]))
def nails(pts, r=.0035, h=.6, seg=5, n=(0, 0, 1), **k):
    """round nail heads; all share one little picture"""
    out = []; n = nrm(n); u = nrm(np.cross(n, (0, 1, 0) if abs(n[1]) < .9 else (1, 0, 0))); w = np.cross(n, u)
    for p in pts: b = ball(r, seg, 2, ry=r * h, y0=0, mat='brass', rt=BRASS, dens=.6, **k); axes(b, u, n, np.cross(u, n)); move(b, *p); shared(b, 'nail'); out += b
    return out
def offset(prof, d):
    """an outline pushed out along its normal"""
    p = np.asarray(prof, float); t = nrm(np.gradient(p, axis=0)); return p + np.stack([t[:, 1], -t[:, 0]], 1) * d

def body():
    o = []; V = dict(mat='velvet', rt=(0, 0, 3), dens=.22)
    o += quad((-XI, YF, .515), (2 * XI, 0, 0), (0, 0, -1.02), 6, 4, **V)
    for s in (-1, 1): o += quad((s * XI, YF, ZB if s > 0 else .606), (0, 0, 1.111 * s), (0, .391, 0), 6, 3, **V)
    # a brass edge along the top of the velvet
    for s in (-1, 1):
        pr = path([(0, -.0120), (.0012, -.0112)], arc(.0010, -.0060, .0040, -90, 90, 5), [(-.0024, -.0018)]); p = extrude(pr * [1, 1], 1.111, 0, closed=False, sharp=60, cuts=6, mat='brass', rt=BRASS, dens=.9); axes(p, (0, 0, 1), XR, YR); p = p if s < 0 else mat3(p, np.diag([-1., 1, 1])); move(p, s * XI, .3385, ZB); o += p
    o += quad((-XO, YF, ZB - .002), (2 * XO, 0, 0), (0, .403, 0), 4, 1, **V)
    # ----- the sloping rail: green leather with gilt tooling, held by brass
    L = 1.31; hl = math.hypot(.080, .085); w = hl - .010; c = Cv(L, w, 2000)
    for d, t in ((.0052, .0007), (.0074, .0003)):
        for a in ((d, d, L - d, d), (d, w - d, L - d, w - d), (d, d, d, w - d), (L - d, d, L - d, w - d)): q = c.win(min(a[0], a[2]) - t, min(a[1], a[3]) - t, max(a[0], a[2]) + t, max(a[1], a[3]) + t); c.H[q[0]] = -.0005; c.M[q[0]] = 1
    for x in np.arange(.0145, L - .01, .0117):       # a stamped border of little stars and dots
        for y in (.0135, w - .0135): s0 = c.H.copy() if False else None; q = c.win(x - .003, y - .003, x + .003, y + .003); X, Y = q[1] - x, q[2] - y; r = np.hypot(X, Y); a = np.arctan2(Y, X); m = r < .0026 * (.45 + .55 * np.abs(np.cos(a * 2)) ** 2.2); c.H[q[0]] = np.where(m, -.0005, c.H[q[0]]); c.M[q[0]] = np.maximum(c.M[q[0]], m); q = c.win(x + .0045, y - .0014, x + .0075, y + .0014); m = np.hypot(q[1] - x - .00585, q[2] - y) < .0008; c.M[q[0]] = np.maximum(c.M[q[0]], m)
    for x in (.045, L - .045):
        q = c.win(x - .024, w / 2 - .024, x + .024, w / 2 + .024); r = np.hypot(q[1] - x, q[2] - w / 2) / .022; a = np.arctan2(q[2] - w / 2, q[1] - x); k = np.pi / 8; z = np.abs((a % (2 * k)) - k); m = ((r < .98 * (.46 + .54 * (1 - z / k) ** 1.5)) & (r > .30)) | (r < .16) | (np.abs(r - .235) < .025); m &= ~(np.abs(z - k) < .10) | (r < .3); c.H[q[0]] = np.where(m, -.0004, c.H[q[0]]); c.M[q[0]] = np.maximum(c.M[q[0]], m)
    Yd = nrm((0, .080, -.085)); Zd = np.cross((1, 0, 0), Yd); lea = relief(c.H, 2000, 26, mask=c.M, step=.001, edge=.12, mat='leather', rt=(0, .42, 3), dens=1.75); axes(lea, XR, Yd, Zd); move(lea, -L / 2, -.045 + Yd[1] * .005 - .0006 * Zd[1], .600 + Yd[2] * .005 - .0006 * Zd[2]); o += lea
    # brass along both long edges and at the ends: profile in (z, y), pushed along x
    def bar(prof, **k): p = extrude(np.array(prof)[:, ::-1] * [1, 1], 2 * XI, 0, closed=False, sharp=50, cuts=8, mat='brass', rt=BRASS, **k); return move(p, x=-XI)
    top = path([(.505, -.065), (.505, .0300)], arc(.5105, .0318, .0056, 180, 20, 6), [(.5185, .0318), (.5205, .0290)]); bot = path([(.5945, -.0402), (.5975, -.0395)], arc(.6005, -.0430, .0046, 100, -60, 5), [(.6035, -.0500), (.6035, -.0560)])
    # extrude wants (y, z) with the normal on the right of the walk; these run from the inside over the top to the front
    o += fixout(bar(top, dens=1.2), (0, .0, .56)); o += fixout(bar(bot, dens=1.3), (0, -.08, .55))
    bl = Cv(1.306, .0100, 2400); bl.beads(.002, .0050, 1.304, .0050, .0030, .0026, 1.06); bl.bar(0, 0, 1.306, .0010, .0011, .0004); bl.bar(0, .0090, 1.306, .0100, .0011, .0004); bs = relief(bl.H, 2400, 24, step=.0005, edge=.2, err=.004, mat='brass', rt=BRASS, dens=1.5); axes(bs, XR, Yd, Zd); move(bs, -.653, -.045 + Yd[1] * (hl - .0165) + Zd[1] * .0012, .600 + Yd[2] * (hl - .0165) + Zd[2] * .0012); o += bs
    o += quad((-XI, -.075, .6035), (2 * XI, 0, 0), (0, .021, 0), 4, 1, mat='walnut', rt=WALNUT, dens=.8)
    for x in (-XI + .004, XI - .004):
        e = box(.008, hl - .012, .0030, .0010, 'y', mat='brass', rt=BRASS, dens=1.2); axes(e, XR, Yd, Zd); move(e, x, -.045 + .040, .600 - .0425); o += e
    o += nails([(x, -.045 + Yd[1] * hl * t + Zd[1] * .0008, .600 + Yd[2] * hl * t + Zd[2] * .0008) for x in (-XI + .004, XI - .004) for t in (.14, .5, .86)], .0022, .7, 6, Zd)
    # ----- posts beside the doors: a climbing vine cut into the front end of each side wall
    pw, ph = XO - XI, .375; c = Cv(pw, ph, 2000); c.bar(-.01, -.01, pw + .01, ph + .01, .0055, .0015); c.sink(.0045, .008, pw - .0045, ph - .008, .0055, .0022); y = np.linspace(.014, ph - .016, 300); S = np.stack([pw / 2 + .0058 * np.sin((y - .014) / .030 * np.pi), y], 1); c.vine(S, .0016, .0012, 1.4, groove=.2); n = int((ph - .035) / .030)
    for i in range(n): sg = 1 if i % 2 == 0 else -1; y0 = .014 + i * .030; a = (pw / 2 + .003 * sg, y0 + .004); c.leaf(bez(a, (pw / 2 + .013 * sg, y0 + .010), (pw / 2 + .0145 * sg, y0 + .030), n=30), .0054, .0044, 4); c.dome((pw / 2 - .0085 * sg, y0 + .019), .0030, .0036); c.vine(np.array([(pw / 2 + .002 * sg, y0 + .010), (pw / 2 - .0085 * sg, y0 + .017)]), .0009, .0008, 1.3)
    c.star((pw / 2, ph - .0135), .0085, 8, .45, .0042); p = relief(c.hand(.00012).H, 2000, 240, step=.0009, edge=.03, mat='gild', rt=GOLD, gv=True, dens=1.25)
    for s in (-1, 1): q = clone(p); move(q, (XI if s > 0 else -XO), -.045, .6005); o += q
    o += [f for s in (-1, 1) for f in quad((XI if s > 0 else -XO, -.075, .6055), (pw, 0, 0), (0, .031, 0), mat='walnut', rt=WALNUT, dens=.6)] + [f for s in (-1, 1) for f in quad((XI if s > 0 else -XO, .329, .6055), (pw, 0, 0), (0, .006, 0), mat='walnut', rt=WALNUT, dens=.6)]
    # ----- the rim: interlaced rings between two rows of beads
    rl, rw = 1.156, pw + .002; c = Cv(rl, rw, 2000); c.bar(-.01, -.01, rl + .01, rw + .01, .0020, .0010); c.sink(.0082, .004, rl - .004, rw - .0082, .0020, .0012) if False else None
    c.beads(.003, .0040, rl - .003, .0040, .0028, .0030, 1.05, .0014); c.beads(.003, rw - .0040, rl - .003, rw - .0040, .0028, .0030, 1.05, .0014); k = 38; pz = rl / k
    for i in range(k): x = (i + .5) * pz; c.ring((x, rw / 2), pz * .60, .0021, .0024, .0016); c.rosette((x, rw / 2), pz * .30, 6, .0030, .0018)
    c.H = c.H * .92; rim = relief(c.hand(.00008).H, 2000, 260, step=.0009, edge=.05, mat='gild', rt=GOLD, dens=1.2)
    for s in (-1, 1): q = clone(rim); axes(q, ZR, XR, YR); move(q, (XI - .001 if s > 0 else -XO - .001), .3338, -.550); o += q
    # ----- outer sides: frame, moulding and raised field
    M = path([(0, .0), (0, .0025)], arc(.0045, .0025, .0045, 180, 90, 3), [(.0085, .0060)], arc(.0085, .0015, .0045, 90, 0, 3), [(.0130, -.0030), (.0155, -.0050)])
    def panel(w, h, st=.05, n=2, mid=.05, rt=WALNUT, d=.5):
        q = [];  pw_ = (w - 2 * st - (n - 1) * mid) / n
        for a, b, e, f in [(0, 0, w, st), (0, h - st, w, st)]: q += quad((a, b, 0), (e, 0, 0), (0, f, 0), mat='walnut', rt=rt, dens=d)
        for i in range(n + 1): x = 0 if i == 0 else w - st if i == n else st + i * (pw_ + mid) - mid; q += quad((x, st, 0), (st if i in (0, n) else mid, 0, 0), (0, h - 2 * st, 0), mat='walnut', rt=rt, dens=d, gv=True)
        for i in range(n):
            x = st + i * (pw_ + mid); q += quad((x, st, -.0049), (pw_, 0, 0), (0, h - 2 * st, 0), mat='walnut', rt=rt, dens=d * .8); fr = sweep(M * [-1, 1], rectpath(pw_, h - 2 * st), True, mat='walnut', rt=rt, dens=d); move(fr, x + pw_ / 2, h / 2); q += fr; f = .034; fw, fh = pw_ - 2 * f, h - 2 * st - 2 * f; bev = sweep(np.array([(0., -.0040), (-.018, .0030)]), rectpath(fw, fh), True, mat='walnut', rt=rt, dens=d); move(bev, x + pw_ / 2, h / 2); q += bev; q += quad((x + pw_ / 2 - fw / 2 + .018, st + f + .018, .0030), (fw - .036, 0, 0), (0, fh - .036, 0), mat='walnut', rt=rt, dens=d)
        return fixwind(q)
    sw, sh = 1.156, .379; sp = panel(sw, sh); so = clone(sp); axes(so, (0, 0, -1), YR, XR); move(so, XO, -.045, .606); o += so; so = clone(sp); axes(so, (0, 0, 1), YR, (-1, 0, 0)); move(so, -XO, -.045, -.550); o += so
    for s in (-1, 1):       # a small carved star on each raised field
        c = Cv(.12, .12, 1600); cv.medal(c, (.06, .06), .056, .55); c.hole = np.hypot(*(np.meshgrid(np.arange(c.nx) / 1600 - .06, np.arange(c.ny) / 1600 - .06))) > .0565; m = relief(c.H, 1600, 100, hole=c.hole, step=.0012, edge=.05, cut=[(.06, .06, 28, 0)], mat='gild', rt=GOLD, dens=.75)
        for x in (.30, .856):
            q = clone(m); axes(q, (0, 0, -s), YR, (s, 0, 0)); move(q, s * (XO + .0028), sh / 2 - .045 - .06, (.606 - x + .06) if s > 0 else (-.55 + x - .06)); o += q
    o += quad((XO, -.075, -.550), (-2 * XO, 0, 0), (0, .412, 0), mat='walnut', rt=(0, .2, 0), dens=.22); o += quad((-XO, .3345, ZB - .015), (2 * XO, 0, 0), (0, 0, -.030), mat='walnut', rt=WALNUT, dens=.4)
    P = path([(.018, 0), (.018, .010)], arc(.012, .010, .006, 0, 90, 3), [(.0095, .0162)], arc(.0095, .0252, .009, 270, 180, 3), [(0, .0300)]); pl = sweep(P, [(XO, -.606), (XO, .550), (-XO, .550), (-XO, -.606)], False, mat='walnut', rt=WALNUT, dens=.6); axes(pl, XR, (0, 0, -1), YR); move(pl, y=YB); o += pl
    # ----- the sill the doors stand over, with a brass nose
    s = extrude(path([(-.0750, .6420)], arc(-.0688, .6420, .0062, 180, 0, 5)[::1] * [1, 1]), 1.436, 0, closed=False, sharp=60, cuts=1, mat='brass', rt=BRASS, dens=1.) if False else []
    n_ = path([(.0, -.0750)], arc(0, -.0688, .0062, -90, 90, 6)); g = grid(np.array([[(x, b, .640 + a) for a, b in n_] for x in np.linspace(-.718, .718, 9)]), np.array([[(0, (b + .0688) / .0062, a / .0062) for a, b in n_] for x in range(9)]), np.linspace(0, 1.436, 9), np.linspace(0, .0195, len(n_)), mat='brass', rt=BRASS, dens=1.1); o += fixwind([g]); o += quad((-.718, -.0626, .640), (1.436, 0, 0), (0, 0, -.0365), 8, 1, mat='walnut', rt=WALNUT, dens=1.1)
    for s in (-1, 1): o += quad((s * .718, -.075, .640 if s > 0 else .6035), (0, 0, -.0365 * s), (0, .0124, 0), mat='walnut', rt=WALNUT, dens=.6)
    # ----- hinges
    for s in (-1, 1):
        for y in (.015, .135, .255):
            b = lathe(path([(0, -.030), (.0030, -.0285), (.0032, -.0262), (.0060, -.025)], [(.0060, -.0085), (.0050, -.008), (.0060, -.0075), (.0060, .0075), (.0050, .008), (.0060, .0085), (.0060, .025), (.0032, .0262), (0, .030)]), 7, sharp=40, mat='brass', rt=BRASS, dens=.7); move(b, s * HX, y, HZ); shared(b, 'hinge'); o += b
    rod = tube([(-.695, .3385, -.524), (.695, .3385, -.524)], .0042, 7, mat='brass', rt=BRASS, dens=.4); o += rod
    # ----- candle arms
    arm = lathe(path([(0, .0), (.0052, .0035), (.0030, .009), (.0100, .0165), (.0178, .0200), (.0174, .0216), (.0092, .0194), (.0080, .0230), (.0096, .0250), (.0086, .0325), (.0100, .0350), (.0074, .0360)]), 8, sharp=48, mat='brass', rt=BRASS, dens=.9); move(arm, y=-.0285); S = bez((-.035, -.034, 0), (-.020, -.050, 0), (.004, -.052, 0), (0, -.026, 0), n=8) if False else None
    t = np.linspace(0, 1, 6)[:, None]; p0, p1, p2, p3 = [np.array(q, float) for q in ((-.036, -.040, 0), (-.018, -.062, 0), (.006, -.056, 0), (0, -.027, 0))]; S = (1 - t) ** 3 * p0 + 3 * t * (1 - t) ** 2 * p1 + 3 * t * t * (1 - t) * p2 + t ** 3 * p3; arm += tube(S, np.linspace(.0040, .0030, 6), 5, mat='brass', rt=BRASS, dens=.9, cap=False); d = lathe(path([(0, .0042), (.0050, .0038), (.0115, 0)][::-1]), 7, sharp=181, mat='brass', rt=BRASS, dens=.9); axes(d, (0, 0, -1), (1, 0, 0), (0, -1, 0)); move(d, -.0352, -.040, 0); arm += d
    for i, (x, y, z) in enumerate(CANDLES):
        a = clone(arm) if x > 0 else mirror(arm); move(a, x, y, z); shared(a, 'arm'); o += a
    return put(o, part=0)
def fixout(ps, c):
    """turn normals and triangles away from the point c (in the y-z plane)"""
    for p in ps:
        d = p.P - np.array(c); d[:, 0] = 0
        if (d * p.N).sum() < 0: p.N = -p.N
    return fixwind(ps)

def upward(ps):
    for p in ps:
        if p.N[:, 1].mean() < 0: p.N = -p.N
    return fixwind(ps)
def lid():
    o = []; T = .040       # board thickness before the carving on top
    # ----- under side: two carved posts and the head
    sl, sw = 1.019, .0497; c = Cv(sl, sw, 2000); c.bar(-.01, -.01, sl + .01, sw + .01, .0085, .0012); c.sink(.0, .0050, sl, sw - .0062, .0085, .0022); c.rope(0, sw / 2, sl, sw / 2, .0098, .0078, 2.9); c.beads(.002, sw - .0100, sl - .002, sw - .0100, .0028, .0034, 1.08); c.beads(.002, .0092, sl - .002, .0092, .0028, .0034, 1.08); H = np.minimum(c.hand(.00010).H, .0086); st = relief(H, 2000, 270, step=.0010, edge=.08, mat='gild', rt=GOLD, dens=1.12)
    a = clone(st); axes(a, ZR, (-1, 0, 0), (0, -1, 0)); move(a, .6998, LIDY + .0086, -.519); o += a; a = clone(st); a = mat3(a, np.diag([1, -1., 1])); axes(a, ZR, (-1, 0, 0), (0, -1, 0)); move(a, -.6998, LIDY + .0086, -.519); o += a
    hw, hh = 1.3996, .1360; c = Cv(hw, hh, 2000); f = cv.frieze(1.300, .108); y0 = int(.0128 * 2000); x0 = int(.0498 * 2000); c.H[y0:y0 + f.ny, x0:x0 + f.nx] = f.H; b = .0098
    c.bar(-.01, hh - .0085, hw + .01, hh + .01, b, .0012); c.beads(.004, hh - .0118, hw - .004, hh - .0118, .0030, .0040, 1.08); c.bar(-.01, -.01, hw + .01, .0040, b, .0012); c.rope(0, .0078, hw, .0078, .0040, .0066, 2.6)
    for x in (0, hw - .046):       # a small flower field over each post
        c.bar(x + .001, .0128, x + .045, hh - .0150, .0045, .0012); c.sink(x + .0045, .0165, x + .0415, hh - .0188, .0045, .002); c.star((x + .023, hh / 2 - .001), .0165, 8, .42, .0075, second=.72); c.leaf(bez((x + .023, hh / 2 + .018), (x + .024, hh / 2 + .030), (x + .023, hh - .022), n=30), .0072, .006, 5); c.leaf(bez((x + .023, hh / 2 - .020), (x + .024, hh / 2 - .032), (x + .023, .020), n=30), .0072, .006, 5)
    for x in (-.01, hw - .0026): c.bar(x, -.01, x + .0126, hh + .01, b, .0012)
    hd = relief(c.hand(.00010).H, 2000, 1250, step=.0009, edge=.08, mat='gild', rt=GOLD, dens=1.32); axes(hd, XR, ZR, (0, -1, 0)); move(hd, -hw / 2, LIDY + .0098, .4995); o += hd
    # ----- the top: a leafy border, a painted night sky, the great star
    tw, td = 1.336, 1.094; px = 1000; c = Cv(tw, td, px); bw = .098; R = .0285; D = R * 2.36; ny, nx = c.H.shape
    for d, r in ((.006, .0040), (bw - .0065, .0036)):
        for a in ((d, d, tw - d, d), (d, td - d, tw - d, td - d), (d, d, d, td - d), (tw - d, d, tw - d, td - d)): c.beads(*a, r, r * 1.1, 1.06)
    def edge(L, n):
        q = Cv(L, bw, px); m = L / 2; q2 = [m + .055 + R + i * D for i in range(n // 2)]; cv.rinceau(q, q2, bw / 2, R, 1, .0040, 1.2, ('star', 'agaric', 'rose', 'bell', 'berry', 'star', 'agaric'), lead=bez((m + .030, bw / 2 - .020), (m + .042, bw / 2 - .016), (q2[0] - R * 1.02, bw / 2 + R * .10), (q2[0] - R * .85, bw / 2 + R * .62), n=40), leaf=1.06); q.H = np.maximum(q.H, q.H[:, ::-1]); cv.medal(q, (m, bw / 2), .036, .62); return q.H
    H = edge(tw, 16); h = H.shape[0]; c.H[:h] = np.maximum(c.H[:h], H[:, :nx]); c.H[-h:] = np.maximum(c.H[-h:], H[::-1, :nx]); H = edge(td - 2 * bw + .012, 10).T; h = H.shape[1]; a = (ny - H.shape[0]) // 2; c.H[a:a + H.shape[0], :h] = np.maximum(c.H[a:a + H.shape[0], :h], H); c.H[a:a + H.shape[0], -h:] = np.maximum(c.H[a:a + H.shape[0], -h:], H[:, ::-1])
    for x in (bw / 2, tw - bw / 2):
        for y in (bw / 2, td - bw / 2): c.H[int((y - bw / 2 + .011) * px):int((y + bw / 2 - .011) * px), int((x - bw / 2 + .011) * px):int((x + bw / 2 - .011) * px)] = 0; c.rosette((x, y), .034, 8, .0085); c.ring((x, y), .0375, .0022, .003)
    c.cut(bw, bw, tw - bw, td - bw); k = [(x * px, y * px) for x in np.linspace(bw, tw - bw, 40) for y in (bw, td - bw)] + [(x * px, y * px) for y in np.linspace(bw, td - bw, 31) for x in (bw, tw - bw)]; G0 = c.H < .0004
    top = relief(c.hand(.00015).H, px, 1060, hole=c.hole, ground=G0, step=.0010, edge=.12, keep=k, rim=.013, mat='gildnight', rt=(.8, .5, 1), dens=.84); top[0].gap = [(bw, bw, tw - 2 * bw, td - 2 * bw)]; axes(top, XR, (0, 0, -1), YR); move(top, -tw / 2, LIDY + T, .6045); o += top; zc = .6045 - td / 2
    fw, fd = tw - 2 * bw, td - 2 * bw; P = path([(-.0140, -.0020)], arc(-.0070, .0010, .0070, 200, 90, 4, ry=.0060), arc(-.0070, .0010, .0052, 90, 0, 3, ry=.0060), [(-.0010, .0002)], arc(.0014, .0002, .0024, 180, 0, 3, ry=.0026), [(.0052, -.0020)]); mo = sweep(P[::-1], rectpath(fw, fd), True, sharp=60, mat='gild', rt=GOLD, dens=1.); axes(mo, XR, (0, 0, -1), YR); move(mo, 0, LIDY + T, zc); o += upward(mo)
    # the field: painted rays, a ring of moons, stars; the great star is carved
    fw, fd = fw - .020, fd - .020; c = Cv(fw, fd, px); mx, my = fw / 2, fd / 2; rng = np.random.default_rng(24)
    def paint(m, sl): c.M[sl] = np.maximum(c.M[sl], m)
    sl, X, Y = c.win(0, 0, fw, fd); r = np.hypot(X - mx, Y - my); an = np.arctan2(Y - my, X - mx); k = 48; q = np.abs(((an / (2 * np.pi) * k) % 1) - .5) * 2 * np.pi / k * r; ln = np.where((np.round(an / (2 * np.pi) * k - .5).astype(int) % 2) == 0, .345, .305); paint((q < .0013 * (1 - .6 * (r - .2) / .15)) & (r > .215) & (r < ln), sl); paint((np.abs(r - .2075) < .0015) | (np.abs(r - .2130) < .0008), sl); pts = []
    for d, t in ((.016, .0016), (.022, .0008)): e = np.minimum(np.minimum(X, fw - X), np.minimum(Y, fd - Y)); paint(np.abs(e - d) < t, sl)
    for _ in range(4000):
        p = (rng.uniform(.045, fw - .045), rng.uniform(.045, fd - .045))
        if math.hypot(p[0] - mx, p[1] - my) < .365 or any(math.hypot(p[0] - a, p[1] - b) < .038 for a, b in pts): continue
        pts.append(p)
    for j, p in enumerate(pts):
        R_ = (.0125, .0085, .0060, .0060)[j % 4]; s2, X, Y = c.win(p[0] - R_, p[1] - R_, p[0] + R_, p[1] + R_); r = np.hypot(X - p[0], Y - p[1]) / R_; a = np.arctan2(Y - p[1], X - p[0]) + .2 * (j % 5); n = 8 if j % 4 == 0 else 6 if j % 4 == 1 else 4; k = np.pi / n; z = np.abs(((a) % (2 * k)) - k) / k; paint(r < .20 + .80 * z ** 2.6, s2)
    cv.medal(c, (mx, my), .185, 1.); c.ring((mx, my), .191, .0055, .0065, .001); n = 40
    for i in range(n): a = i * 2 * math.pi / n; c.dome((mx + .1995 * math.cos(a), my + .1995 * math.sin(a)), .0044, .0050, base=.001)
    G0 = c.H < .0003; f = relief(c.hand(.00012, 4).H, px, 420, mask=c.M, ground=G0, step=.0010, edge=.3, err=.0007, mat='gildnight', rt=(.8, .5, 1), dens=.84); axes(f, XR, (0, 0, -1), YR); move(f, -fw / 2, LIDY + T - .0012, zc + fd / 2); o += f
    # ----- the edge all round, and brass over the corners
    P = path([(.0000, .0)], [(.0000, .0045)], arc(-.0005, .0105, .0062, -60, 60, 4), [(.0008, .0172)], arc(.0008, .0262, .0088, 270, 360, 3) * [1, 1], [(.0098, .0300)], arc(-.0002, .0300, .0100, 0, 90, 5), [(-.0080, .0402), (-.0110, .0432)], arc(-.0170, .0432, .0060, 0, 90, 3), arc(-.0170, .0402, .0090, 90, 180, 4), [(-.0268, .0385), (-.0330, .0385)]); P[:, 0] -= .0040; w_, z0, z1 = .7035, .519, -.6395; rp = [(w_, z1), (w_, z0), (-w_, z0), (-w_, z1)]; e = sweep(P, rp, True, sharp=48, mat='walnut', rt=(0, .5, 0), dens=.85); axes(e, XR, (0, 0, -1), YR); move(e, y=LIDY); o += e
    Q = offset(P[4:-2], .0013); Lc = .085
    for (x, z, dx, dz) in ((w_, z1, -1, 1), (w_, z0, -1, -1), (-w_, z0, 1, -1), (-w_, z1, 1, 1)):
        pp = [(x + dx * Lc, z), (x, z), (x, z + dz * Lc)]; ar = (pp[1][0] - pp[0][0]) * (pp[2][1] - pp[1][1]) - (pp[1][1] - pp[0][1]) * (pp[2][0] - pp[1][0]); pp = pp if ar > 0 else pp[::-1]; k = sweep(Q, pp, False, sharp=48, mat='brass', rt=BRASS, dens=.85); axes(k, XR, (0, 0, -1), YR); move(k, y=LIDY); o += k
        o += [q for a, b in ((.030, 0), (.070, 0), (0, .030), (0, .070)) for q in nails([(x + dx * (a + (.0205 if a == 0 else 0)), LIDY + .0500, -(z + dz * (b + (.0205 if b == 0 else 0))))], .0040, .6, 6, (0, 1, 0))]
    return put(o, part=1)

def door():
    """the left door, about its hinge line (x = 0, z = 0), bottom edge at y = 0"""
    o = []; w, h = DW, DY1 - DY0; F, B = .0085, -.0045        # outer and inner flat faces before the carving
    # ----- outside: moulded edge, a vine all round, a moulding down to the painted panel
    P = path([(0, -.006), (0, .0010)], arc(-.0038, .0014, .0042, 0, 90, 4), [(-.0072, .0044)], arc(-.0072, .0010, .0034, 90, 180, 3), [(-.0112, -.0014)]); e = sweep(P, rectpath(w, h), True, mat='gild', rt=GOLD, dens=1.05); move(e, w / 2, h / 2, F); o += e
    x0, y0, x1, y1 = CARD; I = path([(0, .0002)], arc(.0040, .0004, .0040, 180, 90, 3), arc(.0040, .0004, .0040, 90, 20, 3), [(.0092, -.0012), (.0110, -.0040)]); I = path([(-.0118, -.0014), (-.0110, .0004)], arc(-.0066, .0006, .0044, 180, 0, 6), [(-.0008, -.0010), (0., -.0045)]); i_ = sweep(I * [-1, 1], rectpath(x1 - x0, y1 - y0), True, mat='gild', rt=GOLD, dens=1.05); move(i_, (x0 + x1) / 2, (y0 + y1) / 2, F); o += i_
    def band(xa, ya, xb, yb, X0, Y0, X1, Y1, z, n, hg, dens, seed, lock=0):
        c = Cv(X1 - X0, Y1 - Y0, 2000); bw = min(xa - X0, ya - Y0); cv.border(c, 0, 0, X1 - X0, Y1 - Y0, bw, .0030, hg)
        if lock: gx, gy = np.meshgrid(np.arange(c.nx) / 2000 - (.6655 - X0), np.arange(c.ny) / 2000 - (h / 2 - Y0)); c.H = np.where((np.abs(gx) < .026) & (np.abs(gy) < .047), 0, c.H)      # bare wood under the lock
        c.H += .0003; c.cut(xa - X0, ya - Y0, xb - X0, yb - Y0); k = [(x * 2000, y * 2000) for x in np.linspace(xa - X0, xb - X0, 50) for y in (ya - Y0, yb - Y0)] + [(x * 2000, y * 2000) for y in np.linspace(ya - Y0, yb - Y0, 27) for x in (xa - X0, xb - X0)]; r = relief(c.hand(.00010, seed).H, 2000, n, hole=c.hole, step=.0010, edge=.05, keep=k, rim=.0055, mat='gild', rt=GOLD, dens=dens); move(r, X0, Y0, z); return r
    o += band(x0 - .0095, y0 - .0095, x1 + .0095, y1 + .0095, .0070, .0070, w - .0070, h - .0070, F - .0004, 600, .0062, 1.12, 5, 1)
    # ----- inside, seen when the wings stand open: the same, a little deeper
    x0, y0, x1, y1 = WING; P2 = path([(0, .0)], [(0, .0022)], arc(-.0036, .0022, .0036, 0, 90, 4), [(-.0068, .0052), (-.0084, .0015), (-.0092, -.0014)]); e = sweep(P2, rectpath(w, h), True, mat='gild', rt=GOLD, dens=1.2); I2 = path([(-.0108, -.0016), (-.0100, .0)], arc(-.0060, .0010, .0038, 170, 0, 6), [(-.0012, -.0004), (0, -.0030)]); e2 = sweep(I2 * [-1, 1], rectpath(x1 - x0, y1 - y0), True, mat='gild', rt=GOLD, dens=1.2); move(e2, (x0 + x1) / 2 - w / 2, (y0 + y1) / 2 - h / 2); inn = e + e2; b = band(x0 - .0088, y0 - .0088, x1 + .0088, y1 + .0088, .0078, .0078, w - .0078, h - .0078, -.0004, 640, .0056, 1.26, 6); move(b, -w / 2, -h / 2); inn += b; axes(inn, (-1, 0, 0), YR, (0, 0, -1)); move(inn, w / 2, h / 2, B); o += inn
    # ----- the narrow edges: brass along the top, wood elsewhere
    t0, t1 = B - .0002, F - .0060; pr = path([(t0, 0)], arc((t0 + t1) / 2, 0, (t1 - t0) / 2, 180, 0, 5, ry=.0016)); g = grid(np.array([[(x, h + b, a) for a, b in pr] for x in np.linspace(0, w, 5)]), np.array([[nrm((0, 1, (a - (t0 + t1) / 2) * 90)) for a, b in pr] for _ in range(5)]), np.linspace(0, w, 5), np.linspace(0, .014, len(pr)), mat='brass', rt=BRASS, dens=1.); o += fixwind([g])
    o += quad((w, 0, t1 + .0062), (0, 0, t0 - t1 - .0062), (0, h, 0), mat='walnut', rt=WALNUT, dens=.8, gv=True); o += quad((0, 0, t0), (0, 0, t1 - t0 + .0062), (0, h, 0), mat='walnut', rt=WALNUT, dens=.5, gv=True); o += quad((0, 0, t0), (w, 0, 0), (0, 0, t1 - t0 + .0062), mat='walnut', rt=WALNUT, dens=.3)
    # ----- brass on the outer corners
    Q = offset(P[1:], .0012); Lc = .052
    for (x, y, dx, dy) in ((0, 0, 1, 1), (w, 0, -1, 1), (w, h, -1, -1), (0, h, 1, -1)):
        pp = [(x + dx * Lc, y), (x, y), (x, y + dy * Lc)]; ar = (pp[1][0] - pp[0][0]) * (pp[2][1] - pp[1][1]) - (pp[1][1] - pp[0][1]) * (pp[2][0] - pp[1][0]); pp = pp if ar > 0 else pp[::-1]; k = sweep(Q, pp, False, mat='brass', rt=BRASS, dens=1.05); move(k, z=F); o += k
        c = Cv(.050, .050, 2000); X, Y = np.meshgrid(np.arange(c.nx) / 2000, np.arange(c.ny) / 2000); r = np.hypot(X, Y); a = np.arctan2(Y, X); edge = .0445 * (.80 + .20 * np.abs(np.cos(a * 4)) ** .7); c.H = np.where(r < edge, .0014 * np.clip((edge - r) / .0012, 0, 1) ** .5, 0); c.hole = r > edge + .0004; c.H += np.where(r < edge, .0010 * np.exp(-((r - edge * .80) / .0012) ** 2), 0); c.leaf(bez((.006, .006), (.014, .013), (.027, .027), n=30), .0070, .0032, 4, base=.0010)
        for a in ((.0300, .0085), (.0085, .0300)): c.dome(a, .0030, .0026, base=.0012)
        q = relief(c.H, 2000, 96, hole=c.hole, step=.0008, edge=.02, cut=[(.016, .016, 40, 0)], rim=.0016, mat='brass', rt=BRASS, dens=1.05); q = mat3(q, np.diag([dx, dy, 1.])); move(q, x + dx * .0066, y + dy * .0066, F + .0042); o += q
    return o
def lockplate():
    """the lock: a shaped brass plate with a keyhole, and a ring to pull"""
    c = Cv(.046, .092, 2400); X, Y = np.meshgrid(np.arange(c.nx) / 2400 - .023, np.arange(c.ny) / 2400 - .046); e = .0165 + .0050 * np.cos(Y / .046 * np.pi * 2.) + .0016 * np.cos(Y / .046 * np.pi * 6); e = np.where(np.abs(Y) > .040, e * np.sqrt(np.clip(1 - ((np.abs(Y) - .040) / .0058) ** 2, 0, 1)), e); d = e - np.abs(X); c.H = np.where(d > 0, .0020 * np.clip(d / .0016, 0, 1) ** .5 + .0010 * np.exp(-((d - .0032) / .0009) ** 2), 0); c.hole = d < -.0003; kh = (np.hypot(X, Y - .006) < .0032) | ((np.abs(X) < .0016 + (.006 - Y) * .06) & (Y < .006) & (Y > -.0075)); c.H = np.where(kh, -.004, c.H); c.M = kh * 1.; c.dome((.023, .046 + .0335), .0028, .0026, base=.0018); c.dome((.023, .046 - .0335), .0028, .0026, base=.0018); return relief(c.H, 2400, 140, hole=c.hole, mask=c.M, step=.0007, edge=.02, cut=[(.023, .046, 56, 0)], rim=.0014, mat='brass', rt=BRASS, dens=1.2)
def doors():
    L = door(); R = mirror(L); h = DY1 - DY0
    a = grid(np.array([[(DW + .0040 + r * math.cos(t), y, .0085 + .0046 + r * .8 * math.sin(t)) for r, t in [(.0078, q) for q in np.radians(np.linspace(180, 0, 7))]] for y in np.linspace(0, h, 4)]), np.array([[(math.cos(t), 0, math.sin(t)) for t in np.radians(np.linspace(180, 0, 7))]] * 4), np.linspace(0, h, 4), np.linspace(0, .024, 7), mat='gild', rt=GOLD, dens=1.); cap = polygon(np.array([(DW + .0040 + .0078 * math.cos(t), .0131 + .00624 * math.sin(t)) for t in np.radians(np.linspace(180, 0, 7))]), 0, 1, mat='gild', rt=GOLD, dens=1.); axes(cap, XR, (0, 0, 1), (0, -1, 0)); [setattr(p, 'N', -p.N) for p in cap]; move(cap, y=h); a = fixwind([a] + cap); a = mirror(a); R += wood(a, 'y')
    p = lockplate(); move(p, -.6655 - .023, h / 2 - .046, .0085 + .0004); R += p
    p2 = [q for q in lockplate()]; move(p2, .6655 - .023, h / 2 - .046, .0085 + .0004); L += p2
    for D, s in ((L, 1), (R, -1)):      # a ring on each door, hanging from a knob
        t = np.linspace(0, 2 * np.pi, 15); k = tube(np.stack([.0125 * np.sin(t), -.0125 + .0125 * np.cos(t) - .0, .0035 * np.ones(15) + .002 * np.cos(t)], 1), .0019, 6, cap=False, mat='brass', rt=BRASS, dens=.8); b = ball(.0044, 8, 4, mat='brass', rt=BRASS, dens=.8); move(b, z=.0035); k += b; move(k, s * .6655, h / 2 - .014, .0085 + .0042); D += k
    move(L, -HX, DY0, HZ); move(R, HX, DY0, HZ); return put(L, part=2) + put(R, part=3)

def candle():
    r = .0072; H = CH; pr = path([(r, 0), (r * .98, H * .80), (r * 1.02, H * .955), (r * .80, H * .985), (r * .40, H * .955), (0, H * .948)]); b = lathe(pr, 8, sharp=181, mat='wax', rt=(0, .45, 3), dens=.9)
    for a, l, q in ((.6, .022, .0016), (2.7, .034, .0019), (4.6, .014, .0015)):      # wax that ran down
        n = 4; t = np.linspace(0, 1, n); y = H * .955 - l * t; rr = q * (.7 + .5 * t ** 2); rr[-1] *= .5; d = tube(np.stack([math.cos(a) * r * .98 * np.ones(n), y, math.sin(a) * r * .98 * np.ones(n)], 1), rr, 4, mat='wax', rt=(0, .45, 3), dens=.9, cap=False); b += d
    w = tube(np.array([(0, H * .945, 0), (.0002, H * .99, 0), (.0010, H * 1.035, .0003)]), [.00075, .0007, .0004], 3, mat='wick', rt=(0, 0, 3), dens=.9); return b + w
def candles():
    o = []; c = candle()
    for i, (x, y, z) in enumerate(CANDLES): q = clone(c); rot(q, 'y', i * 1.3); move(q, x, y + .0006, z); put(shared(q, 'candle'), part=4 + i); o += q
    return o
PIC = dict(w=.60, h=.47, x=.325, y=.614, z=-.02, rx=-.24, ry=.20)      # where the host leans its pictures
def frame():
    """one carved and gilded picture frame, about its own middle, the picture in the plane z = 0"""
    w, h = PIC['w'] + .012, PIC['h'] + .012; f = .033; o = []; P = path([(0, -.010), (0, .0085)], arc(-.0045, .0085, .0045, 0, 90, 3), [(-.0085, .0110), (-.0105, .0080), (-.0114, .0058)]); e = sweep(P, rectpath(w, h), True, mat='gild', rt=GOLD, dens=.72); o += e
    ow, oh = w - 2 * f, h - 2 * f; I = path([(-.0094, .0055), (-.0085, .0072)], arc(-.0040, .0072, .0040, 180, 0, 5), [(0, .0008)]); o += sweep(I * [-1, 1], rectpath(ow, oh), True, mat='gild', rt=GOLD, dens=.72); m = .0095; W, H_ = w - 2 * m, h - 2 * m; c = Cv(W, H_, 1600); bw = f - m - .0080; cv.border(c, 0, 0, W, H_, bw, .0030, .0052); c.H += .0004
    for x in (.012, W - .012):
        for y in (.012, H_ - .012): c.rosette((x, y), .0135, 8, .0075)
    c.cut(bw, bw, W - bw, H_ - bw); k = [(x * 1600, y * 1600) for x in np.linspace(bw, W - bw, 30) for y in (bw, H_ - bw)] + [(x * 1600, y * 1600) for y in np.linspace(bw, H_ - bw, 23) for x in (bw, W - bw)]; r = relief(c.hand(.0001, 8).H, 1600, 300, hole=c.hole, step=.0011, edge=.06, keep=k, rim=.004, mat='gild', rt=GOLD, dens=.80); r[0].gap = [(bw, bw, W - 2 * bw, H_ - 2 * bw)]; move(r, -W / 2, -H_ / 2, .0066); o += r
    return o + quad((w / 2, -h / 2, -.010), (-w, 0, 0), (0, h, 0), mat='walnut', rt=WALNUT, dens=.12)
def frames():
    o = []; f = frame()
    for i, s in enumerate((-1, 1)): q = clone(f); rot(q, 'x', PIC['rx']); rot(q, 'y', -s * PIC['ry']); move(q, s * PIC['x'], PIC['y'], PIC['z']); put(shared(q, 'frame'), part=14 + i); o += q
    return o
def panels():
    """the six flat pieces the host may re-dress. Returned as corners in the closed position with their part"""
    x0, y0, x1, y1 = CARD; a, b, c, d = WING; zc = HZ + .0085 - .0042; zw = HZ - .0045 + .0028
    return dict(cardL=(2, [(-HX + x0, DY0 + y0, zc), (-HX + x1, DY0 + y0, zc), (-HX + x1, DY0 + y1, zc), (-HX + x0, DY0 + y1, zc)]), cardR=(3, [(HX - x1, DY0 + y0, zc), (HX - x0, DY0 + y0, zc), (HX - x0, DY0 + y1, zc), (HX - x1, DY0 + y1, zc)]),
        wingL=(2, [(-HX + c, DY0 + b, zw), (-HX + a, DY0 + b, zw), (-HX + a, DY0 + d, zw), (-HX + c, DY0 + d, zw)]), wingR=(3, [(HX - a, DY0 + b, zw), (HX - c, DY0 + b, zw), (HX - c, DY0 + d, zw), (HX - a, DY0 + d, zw)]))
def build(): return body() + lid() + doors() + candles() + frames()
if __name__ == '__main__':
    import time; t = time.time()
    for n, f in (('body', body), ('lid', lid), ('doors', doors), ('candles', candles), ('frames', frames)):
        p = f(); a, b = bounds(p); print(n, 'patches', len(p), 'tris', ntri(p), 'verts', sum(len(q.P) for q in p), 'hi', sum(len(q.hi.F) for q in p if q.hi is not None), np.round(a, 3), np.round(b, 3), 'area', round(sum(q.w * q.h * q.dens ** 2 for q in p if q.share is None or True), 2), round(time.time() - t, 1), flush=True)
