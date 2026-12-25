"""A small wood carver: draws ornaments as height pictures (metres). Everything here is drawn from formulas, nothing is copied."""
import numpy as np, math
from scipy.spatial import cKDTree
from scipy import ndimage as ndi

def ss(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def smax(a, b, k): h = np.clip(.5 + .5 * (a - b) / k, 0, 1); return b + (a - b) * h + k * h * (1 - h)
def bez(*p, n=60):
    t = np.linspace(0, 1, n)[:, None]; p = [np.array(q, float) for q in p]
    if len(p) == 3: return (1 - t) ** 2 * p[0] + 2 * t * (1 - t) * p[1] + t * t * p[2]
    return (1 - t) ** 3 * p[0] + 3 * t * (1 - t) ** 2 * p[1] + 3 * t * t * (1 - t) * p[2] + t ** 3 * p[3]
def spiral(c, r0, r1, a0, turns, n=140, sg=1, p=1.): t = np.linspace(0, 1, n); a = a0 + sg * t * turns * 2 * np.pi; r = r0 + (r1 - r0) * t ** p; return np.stack([c[0] + r * np.cos(a), c[1] + r * np.sin(a)], 1)

class Cv:
    def __init__(s, w, h, px=2000):
        s.px = px; s.w = w; s.h = h; s.nx = int(round(w * px)) + 1; s.ny = int(round(h * px)) + 1; s.H = np.zeros((s.ny, s.nx)); s.M = np.zeros((s.ny, s.nx)); s.hole = np.zeros((s.ny, s.nx), bool)
    def win(s, x0, y0, x1, y1):
        a = max(0, int(x0 * s.px)); b = min(s.nx, int(x1 * s.px) + 2); c = max(0, int(y0 * s.px)); d = min(s.ny, int(y1 * s.px) + 2)
        if b <= a or d <= c: return None
        X, Y = np.meshgrid(np.arange(a, b) / s.px, np.arange(c, d) / s.px); return (slice(c, d), slice(a, b)), X, Y
    def add(s, sl, h, mode='max', k=.001, m=None):
        o = s.H[sl]
        if mode == 'max': r = np.maximum(o, h)
        elif mode == 'smax': r = np.where(h > -1, smax(o, h, k), o)
        elif mode == 'min': r = np.minimum(o, h)
        elif mode == 'add': r = o + h
        else: r = np.where(np.isfinite(h) & (h > 0), h, o)
        if m is not None: s.M[sl] = np.where(r != o, m, s.M[sl])
        s.H[sl] = r
    # ---------- a band along a path; w(t) half width, f(t, u, side) height over t = 0..1 along and u = 0..1 across
    def ribbon(s, pts, w, f, mode='max', base=0., m=None, k=.001, ends=True):
        pts = np.asarray(pts, float); d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(pts, axis=0), axis=1))]; n = max(8, int(d[-1] * s.px * 2.5)); q = np.linspace(0, d[-1], n); P = np.stack([np.interp(q, d, pts[:, i]) for i in (0, 1)], 1); T = np.gradient(P, axis=0); T /= np.maximum(np.linalg.norm(T, axis=1, keepdims=True), 1e-12); t = q / d[-1]; W = np.broadcast_to(np.asarray(w(t) if callable(w) else w, float), t.shape); mw = W.max() + 2 / s.px
        r = s.win(P[:, 0].min() - mw, P[:, 1].min() - mw, P[:, 0].max() + mw, P[:, 1].max() + mw)
        if r is None: return
        sl, X, Y = r; Q = np.stack([X.ravel(), Y.ravel()], 1); dd, i = cKDTree(P).query(Q, distance_upper_bound=mw); ok = np.isfinite(dd); i = np.where(ok, i, 0); v = Q - P[i]; sd = np.sign(T[i, 0] * v[:, 1] - T[i, 1] * v[:, 0]); u = np.where(ok, dd / np.maximum(W[i], 1e-9), 9.); al = (v * T[i]).sum(1)
        if not ends: u = np.where(((i == 0) | (i == n - 1)) & (np.abs(al) > 1.5 / s.px), 9., u)
        h = np.where(u < 1, f(t[i], np.minimum(u, 1), sd), -9.); h = np.where(u < 1, h + base, -9.); s.add(sl, h.reshape(X.shape), mode, k, m)
    def vine(s, pts, r0, r1=None, h=None, base=0., groove=0., **k):
        r1 = r0 if r1 is None else r1; w = lambda t: r0 + (r1 - r0) * t; hh = h or 1.; s.ribbon(pts, w, lambda t, u, sd: hh * w(t) * np.sqrt(1 - u * u) * (1 - groove * np.exp(-(u / .22) ** 2)), base=base, **k)
    def leaf(s, pts, W, h, lobes=5, base=0., curl=.5, m=None, side=0, tip=1.3, sharp=.62):
        """a carved leaf along a spine: scalloped edge, hollow blade, raised rib, veins running out to each point"""
        def env(t): return np.sin(np.pi * np.clip(t, 0, 1) ** .72) ** .8 * (1 - t ** 6) + .06
        def wd(t): z = (t * lobes) % 1; return W * env(t) * (sharp + (1 - sharp) * (z ** .7) * (1.18 - .18 * z))
        def f(t, u, sd):
            z = (t * lobes + u * .42) % 1.; blade = .30 + .62 * u ** 1.6; vein = .5 + .5 * np.cos(2 * np.pi * (z - .55)); rim = np.clip((1 - u) / .20, 0, 1) ** .55; rib = np.exp(-(u / .11) ** 2) * (1 - t * .7); lift = .55 + .45 * np.sin(np.pi * np.clip(t * .92 + .08, 0, 1)) + curl * ss(.62, .98, t) * .5
            v = h * lift * (np.maximum(blade * (.72 + .28 * vein), rib * .82)) * rim
            return np.where(side == 0, v, np.where(sd * side >= 0, v, v * .55))
        s.ribbon(pts, wd, f, base=base, m=m)
    def dome(s, c, rx, h, ry=None, a=0., base=0., p=.5, m=None, mode='max'):
        ry = ry or rx; r = max(rx, ry) + 1 / s.px; q = s.win(c[0] - r, c[1] - r, c[0] + r, c[1] + r)
        if q is None: return
        sl, X, Y = q; x, y = X - c[0], Y - c[1]; x, y = x * math.cos(a) + y * math.sin(a), -x * math.sin(a) + y * math.cos(a); u = (x / rx) ** 2 + (y / ry) ** 2; s.add(sl, np.where(u < 1, base + h * np.maximum(1 - u, 0) ** p, -9.), mode, m=m)
    def ring(s, c, r, w, h, base=0., m=None):
        q = s.win(c[0] - r - w, c[1] - r - w, c[0] + r + w, c[1] + r + w); 
        if q is None: return
        sl, X, Y = q; u = np.abs(np.hypot(X - c[0], Y - c[1]) - r) / w; s.add(sl, np.where(u < 1, base + h * np.sqrt(np.maximum(1 - u * u, 0)), -9.), m=m)
    def polar(s, c, R, f, base=0., m=None, mode='max'):
        q = s.win(c[0] - R, c[1] - R, c[0] + R, c[1] + R); sl, X, Y = q; r = np.hypot(X - c[0], Y - c[1]) / R; a = np.arctan2(Y - c[1], X - c[0]); h = f(r, a); s.add(sl, np.where((r < 1) & (h > 0), base + h, -9.), mode, m=m)
    def star(s, c, R, n=8, inner=.42, h=.006, a0=math.pi / 2, base=0., m=None, second=.0):
        """a star with a sharp ridge down every ray"""
        def f(r, a):
            k = np.pi / n; q = (a - a0) % (2 * k); q = np.where(q > k, 2 * k - q, q); long = 1.
            if second: idx = np.round((a - a0) / (2 * k)).astype(int) % 2; long = np.where(idx == 0, 1., second)
            x = r * np.cos(q); y = r * np.sin(q); ix, iy = inner * math.cos(k), inner * math.sin(k); edge = iy * (long - x) / np.maximum(long - ix, 1e-6); return np.where((y < edge) & (x < long), h * (1 - y / np.maximum(edge, 1e-6)) * (1 - .72 * x / long), 0) + 0.
        s.polar(c, R, f, base, m)
    def rosette(s, c, R, n=6, h=.006, base=0., turn=0., m=None):
        def f(r, a):
            q = np.cos((a + turn) * n) ; e = .72 + .28 * np.abs(np.cos((a + turn) * n / 2)) ** .6; u = r / e; pet = np.where(u < 1, (.35 + .65 * np.sin(np.pi * np.clip(u, 0, 1) ** .8)) * (.78 + .22 * np.abs(np.cos((a + turn) * n / 2))) * np.clip((1 - u) / .18, 0, 1) ** .5, 0); eye = np.where(r < .26, 1.05 * np.sqrt(np.maximum(1 - (r / .26) ** 2, 0)) * .8 + .35, 0); return h * np.maximum(pet, eye)
        s.polar(c, R, f, base, m)
    def beads(s, x0, y0, x1, y1, r, h=None, gap=1.12, base=0., m=None):
        L = math.hypot(x1 - x0, y1 - y0); n = max(1, int(round(L / (2 * r * gap)))); p = L / n; ux, uy = (x1 - x0) / L, (y1 - y0) / L; q = s.win(min(x0, x1) - r, min(y0, y1) - r, max(x0, x1) + r, max(y0, y1) + r); sl, X, Y = q; a = (X - x0) * ux + (Y - y0) * uy; b = -(X - x0) * uy + (Y - y0) * ux; z = (a % p) - p / 2; u = (z / r) ** 2 + (b / r) ** 2; s.add(sl, np.where((u < 1) & (a >= 0) & (a <= L), base + (h or r) * np.sqrt(np.maximum(1 - u, 0)), -9.), m=m)
    def rope(s, x0, y0, x1, y1, r, h=None, pitch=2.2, base=0., m=None, hand=1):
        L = math.hypot(x1 - x0, y1 - y0); n = max(1, round(L / (r * pitch))); p = L / n; ux, uy = (x1 - x0) / L, (y1 - y0) / L; sl, X, Y = s.win(min(x0, x1) - r, min(y0, y1) - r, max(x0, x1) + r, max(y0, y1) + r); a = (X - x0) * ux + (Y - y0) * uy; b = (-(X - x0) * uy + (Y - y0) * ux) / r; tw = np.abs(np.sin(np.pi * (a / p + hand * np.arcsin(np.clip(b, -1, 1)) / np.pi * .95))) ** .6; s.add(sl, np.where((np.abs(b) < 1) & (a >= 0) & (a <= L), base + (h or r) * np.sqrt(np.maximum(1 - b * b, 0)) * (.62 + .38 * tw), -9.), m=m)
    def bar(s, x0, y0, x1, y1, h, soft=.0012, m=None, mode='max', base=0.):
        """a flat raised field with soft edges"""
        q = s.win(x0, y0, x1, y1); sl, X, Y = q; d = np.minimum(np.minimum(X - x0, x1 - X), np.minimum(Y - y0, y1 - Y)); s.add(sl, np.where(d >= 0, base + h * np.sqrt(np.clip(1 - (1 - np.clip(d / soft, 0, 1)) ** 2, 0, 1)), -9.), mode, m=m)
    def half(s, x0, y0, x1, y1, h, base=0., m=None):
        """a half-round moulding filling this rectangle, along its longer side"""
        q = s.win(x0, y0, x1, y1); sl, X, Y = q; u = np.abs(Y - (y0 + y1) / 2) / ((y1 - y0) / 2) if x1 - x0 > y1 - y0 else np.abs(X - (x0 + x1) / 2) / ((x1 - x0) / 2); s.add(sl, np.where(u <= 1, base + h * np.sqrt(np.clip(1 - u * u, 0, 1)), -9.), m=m)
    def sink(s, x0, y0, x1, y1, d, soft=.003):
        """cut a field down by d"""
        q = s.win(x0, y0, x1, y1); sl, X, Y = q; e = np.minimum(np.minimum(X - x0, x1 - X), np.minimum(Y - y0, y1 - Y)); s.H[sl] = np.where(e >= 0, s.H[sl] - d * ss(0, soft, e), s.H[sl])
    def cut(s, x0, y0, x1, y1): a, b, c, d = [int(round(v * s.px)) for v in (x0, y0, x1, y1)]; s.hole[b:d + 1, a:c + 1] = True
    def flipx(s): s.H = np.maximum(s.H, s.H[:, ::-1]); s.M = np.maximum(s.M, s.M[:, ::-1])
    def hand(s, amt=.00025, seed=3, size=.006):
        """the marks of the knife: nothing is quite even"""
        r = np.random.default_rng(seed); n = ndi.gaussian_filter(r.normal(size=s.H.shape), size * s.px, mode='wrap'); n /= n.std() + 1e-9; f = ndi.gaussian_filter(r.normal(size=s.H.shape), (.0006 * s.px, .003 * s.px)); f /= f.std() + 1e-9; k = ss(0, .001, s.H - s.H.min()); s.H = s.H + (n * amt + f * amt * .25) * (.35 + .65 * k); return s

# ---------- ornaments made of the above ----------
def scroll(c, p, r, a0, sg, th=.0045, h=1.1, turns=1.35, leaves=5, base=0., fruit='rose', big=1.):
    """a spiral of vine with leaves on its outside and something in its eye"""
    S = spiral(p, r, r * .30, a0, turns, sg=sg, p=.9); c.vine(S, th, th * .55, h, base, groove=.25); n = len(S)
    for i in range(leaves):
        t = .04 + i / leaves * .56; j = int(t * n); q = S[j]; d = S[min(j + 2, n - 1)] - S[max(j - 2, 0)]; d = d / np.linalg.norm(d); o = (q - np.array(p)); o /= np.linalg.norm(o); L = r * (.72 - .42 * t) * big; e = q + d * L * .72 + o * L * .55; m = q + d * L * .55 + o * L * .02; c.leaf(bez(q, m, e, n=40), L * .27, th * 1.5 * h, 4, base=base + th * .1)
    e = r * .30
    if fruit == 'rose': c.rosette(p, e * 1.25, 6, th * 1.8, base)
    if fruit == 'berry':
        for k in range(5): a = k * 2 * math.pi / 5; c.dome((p[0] + math.cos(a) * e * .52, p[1] + math.sin(a) * e * .52), e * .42, th * 1.5, base=base)
        c.dome(p, e * .45, th * 2.1, base=base)
    if fruit == 'star': c.star(p, e * 1.45, 8, .45, th * 2.0, base=base)
    return S
def agaric(c, p, r, h, a=0., base=0.):
    """a fly agaric: stem with a skirt, domed cap with warts"""
    up = np.array([math.sin(a), math.cos(a)]); rt = np.array([up[1], -up[0]]); p = np.array(p, float); L = r * 1.75; c.vine(np.array([p, p + up * L]), r * .30, r * .20, h / r * 1.4, base); c.dome(p + up * r * .1, r * .42, h * .55, r * .30, a=-a, base=base); c.ribbon(bez(p + up * L * .62 - rt * r * .40, p + up * L * .52, p + up * L * .62 + rt * r * .40), r * .12, lambda t, u, s: h * .62 * (1 - u * u), base=base)
    top = p + up * L; q = c.win(top[0] - r * 1.4, top[1] - r * 1.4, top[0] + r * 1.4, top[1] + r * 1.4)
    if q is None: return
    sl, X, Y = q; x = (X - top[0]) * rt[0] + (Y - top[1]) * rt[1]; y = (X - top[0]) * up[0] + (Y - top[1]) * up[1]; k = np.where(y > -r * .18 * (1 - (x / r) ** 2), (x / (r * 1.12)) ** 2 + (np.maximum(y, y * 2.2) / (r * .86)) ** 2, 9.); hh = np.where(k < 1, h * 1.05 * np.sqrt(np.maximum(1 - k, 0)) + h * .12, -9.)
    for u, v, s in ((-.62, .22, .13), (-.28, .52, .15), (.12, .30, .16), (.48, .46, .12), (.74, .16, .11), (-.12, .08, .10), (.36, .06, .10), (.10, .72, .10)):
        d = np.hypot((x - u * r), (y - v * r * .92)) / (s * r); hh = np.where((d < 1) & (k < .96), hh + h * .16 * np.sqrt(np.maximum(1 - d * d, 0)), hh)
    c.add(sl, np.where(hh > -1, base + hh, -9.))
def bell(c, p, r, h, a=0., base=0.):
    """an Alpine cow bell on its strap"""
    q = c.win(p[0] - r * 2, p[1] - r * 2.2, p[0] + r * 2, p[1] + r * 2.2)
    if q is None: return
    sl, X, Y = q; x = (X - p[0]) * math.cos(a) + (Y - p[1]) * math.sin(a); y = -(X - p[0]) * math.sin(a) + (Y - p[1]) * math.cos(a); t = np.clip((y + r) / (2 * r), 0, 1); w = r * (1.02 - .34 * t ** 1.4 + .10 * np.exp(-((t - .02) / .09) ** 2)); u = np.abs(x) / w; b = np.where((u < 1) & (y > -r) & (y < r), h * np.sqrt(1 - np.minimum(u, 1) ** 2) * (.55 + .45 * np.clip((r - y) / (r * .25), 0, 1) ** .5) + h * .10 * np.exp(-((t - .16) / .035) ** 2) + h * .08 * np.exp(-((t - .80) / .03) ** 2), -9.); c.add(sl, np.where(b > -1, base + b, -9.)); up = np.array([-math.sin(a), math.cos(a)]); P = np.array(p); c.dome(P - up * r * 1.08, r * .24, h * .8, base=base); c.ring(P + up * r * 1.16, r * .34, r * .13, h * .6, base)
def sprig(c, p, a, L, th, n=9, base=0., bend=.3):
    """a fir sprig: a stem with needles on both sides"""
    e = (p[0] + math.cos(a) * L, p[1] + math.sin(a) * L); m = (p[0] + math.cos(a + bend) * L * .55, p[1] + math.sin(a + bend) * L * .55); S = bez(p, m, e, n=60); c.vine(S, th, th * .5, 1.2, base)
    for i in range(n):
        t = .1 + .86 * i / n; j = int(t * 59); q = S[j]; d = S[min(59, j + 1)] - S[j - 1]; b = math.atan2(d[1], d[0]); l = L * .30 * (1 - t * .55)
        for sg in (-1, 1): r = b + sg * .62; c.vine(np.array([q, q + l * np.array([math.cos(r), math.sin(r)])]), th * .95, th * .45, 1.15, base)

def arcp(p, r, a0, a1, n=60): a = np.linspace(a0, a1, n); return np.stack([p[0] + r * np.cos(a), p[1] + r * np.sin(a)], 1)
def rinceau(c, xs, y, R, sg=1, th=.0045, h=1.15, fruit=('star',), lead=None, dirx=1, leaf=1., tail=True):
    """a running vine: it swings over one circle and under the next, and in every circle a branch curls up around a fruit. xs = circle centres"""
    k = len(xs)
    for i, x in enumerate(xs):
        D = abs(xs[1] - xs[0]) if k > 1 else 2.3 * R; psi = math.asin(min(.985, 2 * R / D)); s = sg * (1 if i % 2 == 0 else -1); X = lambda P: np.stack([x + (P[:, 0] - x) * dirx, P[:, 1]], 1)
        ain = math.pi / 2 + psi; aout = math.pi / 2 - psi; f = lambda a: a if s > 0 else -a; p = (x, y)
        if i > 0 or lead is None: c.vine(X(arcp(p, R, f(ain), f(aout))), th, th, h, groove=.25)
        else: c.vine(X(np.concatenate([np.array(lead, float) * [1, 1], arcp(p, R, f(math.pi * .5 + .25), f(aout))])), th, th, h, groove=.25)
        if i < k - 1: a = np.array([x + R * math.cos(f(aout)), y + R * math.sin(f(aout))]); q = np.array([x + D - R * math.cos(f(aout)), y - R * math.sin(f(aout))]); c.vine(X(np.linspace(a, q, 30)), th, th, h, groove=.25)
        elif tail: a = np.array([x + R * math.cos(f(aout)), y + R * math.sin(f(aout))]); d = np.array([math.cos(psi), -s * math.sin(psi)]); c.leaf(X(bez(a - d * R * .1, a + d * R * .55, a + d * R * .75 + np.array([R * .5, s * R * .25]), n=40)), R * .22, th * 1.7, 5)
        S = spiral(p, R, R * .36, f(aout), 1.12, sg=-s, p=.85); c.vine(X(S), th * .95, th * .5, h, groove=.25); n = len(S)
        def lf(q, d, o, L, w, m=4, hh=1.6): q = np.array(q); c.leaf(X(bez(q, q + d * L * .55 + o * L * .02, q + d * L * .72 + o * L * .55, n=40)), w, th * hh, m, base=th * .12)
        for t, L, w, side in ((.02, .95, .23, 1), (.14, .80, .20, 1), (.27, .78, .19, 1), (.40, .62, .17, 1), (.52, .50, .14, 1), (.20, .42, .11, -1), (.36, .38, .10, -1)):
            j = int(t * n); q = S[j]; d = S[min(j + 2, n - 1)] - S[max(j - 2, 0)]; d /= np.linalg.norm(d); o = q - np.array(p); o /= np.linalg.norm(o); lf(q, d, o * side, R * L * leaf, R * w * leaf, 4 if side > 0 else 3)
        a = np.array([x + R * math.cos(f(aout + .5)), y + R * math.sin(f(aout + .5))]); d = np.array([math.sin(f(aout + .5)) * s, -math.cos(f(aout + .5)) * s]); o = (a - np.array(p)) / R; lf(a, d, o, R * .9 * leaf, R * .22 * leaf, 5, 1.8); a = np.array([x + R * math.cos(f(ain - .25)), y + R * math.sin(f(ain - .25))]); d = np.array([math.sin(f(ain - .25)) * s, -math.cos(f(ain - .25)) * s]); o = (a - np.array(p)) / R; lf(a, d, o, R * .62 * leaf, R * .17 * leaf, 4, 1.7)
        e = R * .36; fr = fruit[i % len(fruit)]; q = (x, y)
        if fr == 'rose': c.rosette(q, e * 1.15, 6, th * 1.9)
        if fr == 'berry':
            for j in range(6): a = j * math.pi / 3; c.dome((q[0] + math.cos(a) * e * .56, q[1] + math.sin(a) * e * .56), e * .36, th * 1.5)
            c.dome(q, e * .42, th * 2.1)
        if fr == 'star': c.star(q, e * 1.3, 8, .45, th * 2.2)
        if fr == 'agaric': c.dome(q, e * .9, .0006, p=.2); agaric(c, (x - .001, y - R * .52), R * .36, th * 1.9, .10)
        if fr == 'bell': bell(c, (x, y - R * .05), R * .34, th * 1.9, .08)
def medal(c, p, R, k=1.):
    """a star in a ring, with rays behind it"""
    c.polar(p, R, lambda r, a: np.where(r < 1, .0035 * k * np.clip((1 - r) / .05, 0, 1) ** .5, 0)); c.ring(p, R * .94, R * .07, .0042 * k, .003 * k)
    for i in range(16): a = i * math.pi / 8 + math.pi / 16; c.vine(np.array([[p[0] + math.cos(a) * R * .30, p[1] + math.sin(a) * R * .30], [p[0] + math.cos(a) * R * .82, p[1] + math.sin(a) * R * .82]]), R * .020, R * .040, 1.2, .0035 * k)
    c.star(p, R * .92, 8, .40, .0125 * k, base=.0030 * k, second=.74); c.dome(p, R * .16, .0150 * k, base=.0015 * k)
def frieze(w=1.30, h=.125, px=2000):
    """the carved head above the sky: a star in the middle, vines rolling away from it, bells and mushrooms in the eyes"""
    c = Cv(w, h, px); m = w / 2; y = h / 2; R = h * .325; x0 = m + h * .52 + R; n = int((w - R * 1.75 - x0) / (R * 2.3)) + 1; D = (w - R * 1.75 - x0) / (n - 1); xs = [x0 + i * D for i in range(n)]
    rinceau(c, xs, y, R, 1, .0044, 1.2, ('agaric', 'star', 'bell', 'rose', 'agaric', 'berry', 'star'), lead=bez((m + h * .38, y - h * .20), (m + h * .50, y - h * .16), (xs[0] - R * 1.02, y + R * .10), (xs[0] - R * .85, y + R * .62), n=40)); H = c.H.copy(); c.H = np.maximum(H, H[:, ::-1]); medal(c, (m, y), h * .47); return c
def border(c, x0, y0, x1, y1, w, th=.0030, h=.0052, turn=None):
    """a leafy vine running round a frame of width w (outer rectangle given), a flower at each corner"""
    r = w / 2; X0, Y0, X1, Y1 = x0 + r, y0 + r, x1 - r, y1 - r
    def run(p, q, flip):
        p = np.array(p, float); q = np.array(q, float); L = np.linalg.norm(q - p); d = (q - p) / L; n = np.array([-d[1], d[0]]) * flip; k = max(2, int(round(L / (w * 1.35)))); k += k % 2; t = np.linspace(0, 1, 60 * k); amp = w * .20; S = p + d * (t * L)[:, None] + n * (np.sin(t * k * np.pi) * amp)[:, None]; c.vine(S, th * .62, th * .62, 1.25, groove=.2)
        for i in range(k):
            sg = 1 if i % 2 == 0 else -1; a = p + d * L * (i + .16) / k + n * amp * sg * .45; e = p + d * L * (i + 1.02) / k + n * w * .36 * sg; m = p + d * L * (i + .45) / k + n * w * .50 * sg; c.leaf(bez(a, m, e, n=40), w * .19, h, 5)
            a2 = p + d * L * (i + .52) / k + n * amp * sg; e2 = a2 + d * w * .20 - n * w * .42 * sg; m2 = a2 + d * w * .32 - n * w * .06 * sg; c.leaf(bez(a2, m2, e2, n=30), w * .135, h * .9, 4); b = p + d * L * (i + .62) / k + n * w * .37 * sg; c.dome(b + d * w * .12, w * .062, h * .9)
    run((X0 + r * .9, Y0), (X1 - r * .9, Y0), 1); run((X1 - r * .9, Y1), (X0 + r * .9, Y1), 1); run((X1, Y0 + r * .9), (X1, Y1 - r * .9), 1); run((X0, Y1 - r * .9), (X0, Y0 + r * .9), 1)
    for x in (X0, X1):
        for y in (Y0, Y1): c.rosette((x, y), r * .84, 8, h * 1.25)

def look(c, path, ex=1.4):
    """a quick picture of a carving, lit from the upper left"""
    from PIL import Image
    H = ndi.gaussian_filter(c.H, .8); gy, gx = np.gradient(H, 1 / c.px); n = np.stack([-gx, -gy, np.ones_like(gx)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True); L = np.array([-.55, .6, .58]); L /= np.linalg.norm(L); d = np.clip((n * L).sum(-1), 0, 1); cav = np.clip(1 + (H - ndi.gaussian_filter(H, 6 * c.px / 2000)) / .0035, .25, 1.4); hg = ss(0, .0025, H - H.min()); col = np.array([.10, .055, .03]) * (1 - hg[..., None]) + np.array([.80, .53, .20]) * hg[..., None]; q = col * (d * ex * cav)[..., None]; q[c.hole] = 0; Image.fromarray((np.clip(q, 0, 1) ** (1 / 2.2) * 255).astype(np.uint8)[::-1]).save(path)
if __name__ == '__main__':
    import time; t = time.time(); c = frieze(); print('frieze', time.time() - t, c.H.max()); look(c, '/home/claude/work-room/out/c_frieze.png')
    c = Cv(.695, .398); border(c, .006, .006, .689, .392, .042); c.cut(.055, .048, .640, .350); print('border', time.time() - t); look(c, '/home/claude/work-room/out/c_border.png')
