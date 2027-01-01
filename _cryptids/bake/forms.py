"""Parts that many creatures share: a two-legged skeleton, arms, hands, legs, feet, wings, necks.
Names of the bones: root spine chest neck head jaw | armL1 (shoulder) armL2 (elbow) handL (wrist) fingL1 fingL2 thumL | legL1 (hip) legL2 (knee) [legL3 (hock)] footL toeL |
wingL1..L3 (shoulder, elbow, wrist) and its rays wingL4.. | tail1.. and the same with R. Arms are laid out half raised, palms down, thumbs to the front."""
import numpy as np
from clay import Beast, nor, lin
V = lambda *a: np.array(a, float)
S2 = 2 ** -.5

def biped(name, H=1.8, hip=.53, chest=.70, neck=.825, head=.875, sh=.115, shy=.80, arm=(.165, .145), leg=None, wide=.058, hunch=0., spread=45, dig=False, fingers=True, extra=(), **k):
    """joints of a two-legged creature H tall. hunch leans the upper body forward. dig: it walks on its toes, with a hock"""
    a = np.radians(spread); f = V(np.sin(a), -np.cos(a), 0); z = lambda y: hunch * max(0, (y - hip)) * 1.0
    B = [('root', None, (0, hip * H, 0)), ('spine', 'root', (0, (hip + (chest - hip) * .42) * H, z(hip + (chest - hip) * .42) * H)), ('chest', 'spine', (0, chest * H, z(chest) * H)), ('neck', 'chest', (0, neck * H, z(neck) * H * 1.1)), ('head', 'neck', (0, head * H, z(head) * H * 1.25 + .004 * H)), ('jaw', 'head', (0, (head + .012) * H, z(head) * H * 1.25 + .02 * H))]
    b = Beast(name, B, **k); s = V(sh * H, shy * H, z(shy) * H - .004 * H); e = s + f * arm[0] * H + V(0, 0, -.004 * H); w = e + f * arm[1] * H + V(0, 0, .010 * H)
    b.pair('armL1', 'chest', s); b.pair('armL2', 'armL1', e); b.pair('handL', 'armL2', w)
    if fingers: b.pair('fingL1', 'handL', w + f * .048 * H); b.pair('fingL2', 'fingL1', w + f * .072 * H); b.pair('thumL', 'handL', w + f * .018 * H + V(0, 0, .020 * H))
    hp = V(wide * H, (hip - .02) * H, 0)
    if dig: L = leg or ((.018, .30, .060), (.010, .135, -.085), (.012, .022, -.030)); b.pair('legL1', 'root', hp); b.pair('legL2', 'legL1', V(wide + L[0][0], L[0][1], L[0][2]) * H); b.pair('legL3', 'legL2', V(wide + L[1][0], L[1][1], L[1][2]) * H); b.pair('footL', 'legL3', V(wide + L[2][0], L[2][1], L[2][2]) * H)
    else: L = leg or ((.006, .275, .012), (.008, .042, -.012)); b.pair('legL1', 'root', hp); b.pair('legL2', 'legL1', V(wide + L[0][0], L[0][1], L[0][2]) * H); b.pair('footL', 'legL2', V(wide + L[1][0], L[1][1], L[1][2]) * H); b.pair('toeL', 'footL', V(wide + L[1][0] + .004, .012, .062) * H)
    for q in extra: (b.pair if len(q) > 3 and q[3] else b.bone)(*q[:3])
    b.H = H; b.arm = f; b.back = V(np.cos(a), np.sin(a), 0); b.meta.update(dir=[float(x) for x in f], back=[float(x) for x in b.back], handL=['handL', 'fingL1', 'fingL2', 'thumL'], handR=['handR', 'fingR1', 'fingR2', 'thumR'], H=H)
    return b

def arms(b, r, col, melt=.05, mat='hide', hair=0., low=None, muscle=1., **k):
    """r: thickness at shoulder, upper arm, elbow, forearm, wrist"""
    J = b.J; s, e, w = J['armL1'], J['armL2'], J['handL']; u = nor(e - s); v = nor(w - e); c2 = low or col; h = dict(hair=hair, mat=mat, **k)
    def f():
        b.egg(s + u * r[0] * .25 + V(0, .1, 0) * r[0], (r[0] * 1.05, r[0] * 1.12, r[0] * 1.05), melt, 'armL1', col, flow=u, **h); b.cone(s, s + (e - s) * .55, r[0], r[1], melt, 'armL1', col, **h); b.cone(s + (e - s) * .5, e, r[1], r[2], melt * .7, 'armL1', col, **h)
        b.egg(s + (e - s) * .50 + V(0, 0, r[1] * .45), (r[1] * .72, r[1] * 1.5 * muscle, r[1] * .72), melt * .6, 'armL1', col, turn=(0, 0, np.arctan2(u[0], -u[1])), flow=u, **h)
        b.cone(e, e + (w - e) * .35, r[2], r[3], melt * .6, 'armL2', c2, **h); b.cone(e + (w - e) * .3, w, r[3], r[4], melt * .5, 'armL2', c2, **h)
    b.both(f)

def hand(b, size, col, n=4, claw=.0, ccol=(38, 32, 28), thick=1., long=1., mat='hide', step=None, tris=900, thumb=True, spread=.30, palm=None, gloss=.12, web=0., knuckle=None, hair=0., lump=True, **k):
    """palm, n fingers of two joints and a thumb. size: from wrist to the fingertips. claw: how long"""
    f, u, t = b.arm, b.back, V(0, 0, 1); w = b.J['handL']; z = size; pc = palm or col; kc = knuckle or col; h = dict(mat=mat, gloss=gloss, **k)
    if lump: b.clay(step=step or size * .042, tris=tris)
    def go():
        P = w + f * z * .24; b.egg(P, (z * .165 * thick, z * .30, z * .21), z * .07, 'handL', col, turn=(0, 0, np.arctan2(f[0], -f[1])), flow=f, hair=hair, **h); b.cone(w - f * z * .10, w + f * z * .15, z * .125 * thick, z * .135 * thick, z * .06, 'handL', col, hair=hair, **h); b.egg(P - u * z * .06 * thick, (z * .10 * thick, z * .24, z * .16), z * .05, 'handL', pc, turn=(0, 0, np.arctan2(f[0], -f[1])), flow=f, **h)
        for i in range(n):
            q = (i - (n - 1) / 2) / max(1, n - 1) * 2 if n > 1 else 0; zz = -q; a = w + f * z * (.44 - .035 * q * q) + t * z * .165 * zz; d = nor(f + t * spread * zz * .9); l = z * .56 * long * (1 - .16 * abs(q) - (.10 if zz < -.6 else 0)); r = z * .070 * thick * (1 if zz > -.6 else .88); m = a + d * l * .46 + u * z * .035; e = a + d * l + u * z * -.012
            b.cone(a - d * z * .12, m, r * 1.18, r, z * .035, 'fingL1', col, **h); b.cone(m, e, r * .98, r * .74, z * .018, 'fingL2', col, **h); b.egg(m, (r * 1.10,) * 3, z * .015, 'fingL2', kc, **h)
            if web and i < n - 1: q2 = (i + 1 - (n - 1) / 2) / max(1, n - 1) * 2; b.cone(w + f * z * .5 + t * z * -.165 * (q + q2) / 2, w + f * z * (.5 + web * .35) + t * z * -.175 * (q + q2) / 2 * (1 + spread), z * .035, z * .012, z * .05, 'fingL1', pc, **h)
            if claw: b.spike(e - d * r * .5 + u * r * .3, e + d * claw - u * claw * .30, r * .62, 'fingL2', ccol, tip=np.array(ccol) * .6 + 40, bend=u * claw * .10 + d * claw * .1, gloss=.6, mat='plain')
        if thumb: a = w + f * z * .10 + t * z * .13; d = nor(f * .75 + t * .85 - u * .25); m = a + d * z * .25; e = m + nor(d + f * .5) * z * .20; r = z * .082 * thick; b.cone(a, m, r * 1.25, r, z * .05, 'thumL', col, **h); b.cone(m, e, r, r * .74, z * .02, 'thumL', col, **h); (b.spike(e, e + nor(d + f * .5) * claw * .9 - u * claw * .2, r * .6, 'thumL', ccol, tip=np.array(ccol) * .6 + 40, gloss=.6) if claw else None)
    b.both(go)

def legs(b, r, col, melt=.06, mat='hide', hair=0., low=None, **k):
    """plain legs. r: thigh top, thigh, knee, calf, ankle"""
    J = b.J; h, n, a = J['legL1'], J['legL2'], J['footL']; c2 = low or col; o = dict(mat=mat, hair=hair, **k)
    def f(): b.cone(h + V(0, .02, 0), h + (n - h) * .5, r[0], r[1], melt, 'legL1', col, **o); b.cone(h + (n - h) * .45, n, r[1], r[2], melt * .8, 'legL1', col, **o); b.egg(n + V(0, 0, r[2] * .3), (r[2] * .95, r[2] * 1.15, r[2]), melt * .4, 'legL2', col, **o); b.cone(n, n + (a - n) * .35, r[2] * .95, r[3], melt * .6, 'legL2', c2, **o); b.egg(n + (a - n) * .33 - V(0, 0, r[3] * .45), (r[3] * .85, r[3] * 1.8, r[3] * .8), melt * .5, 'legL2', c2, **o); b.cone(n + (a - n) * .33, a, r[3], r[4], melt * .5, 'legL2', c2, **o)
    b.both(f)

def dogleg(b, r, col, melt=.06, mat='hide', hair=0., low=None, **k):
    """legs that walk on their toes. r: haunch, thigh, knee, shin, hock, instep"""
    J = b.J; h, n, c, a = J['legL1'], J['legL2'], J['legL3'], J['footL']; c2 = low or col; o = dict(mat=mat, hair=hair, **k)
    def f(): b.egg(h + (n - h) * .30, (r[0] * .92, r[0] * 1.45, r[0] * 1.15), melt, 'legL1', col, turn=(-.25, 0, 0), flow=n - h, **o); b.cone(h, n, r[0], r[2], melt, 'legL1', col, **o); b.cone(n, n + (c - n) * .4, r[2], r[3], melt * .6, 'legL2', col, **o); b.cone(n + (c - n) * .35, c, r[3], r[4], melt * .5, 'legL2', c2, **o); b.egg(c, (r[4] * 1.05, r[4] * 1.15, r[4] * 1.2), melt * .3, 'legL3', c2, **o); b.cone(c, a, r[4], r[5], melt * .4, 'legL3', c2, **o)
    b.both(f)

def paw(b, size, col, n=4, claw=.03, ccol=(36, 31, 28), mat='hide', bone='footL', at=None, tris=700, hair=0., gloss=.1, spread=.32, lump=True, high=.42):
    """a broad foot with toes, flat on the ground"""
    p = np.array(at if at is not None else b.J[bone], float); z = size
    if lump: b.clay(step=size * .05, tris=tris)
    def f():
        b.egg((p[0], z * high * .62, p[2] + z * .18), (z * .33, z * high * .62, z * .46), z * .12, bone, col, mat=mat, hair=hair, gloss=gloss, flow=(0, -.2, 1)); b.cone(p, (p[0], z * high * .6, p[2] + z * .1), z * .22, z * .26, z * .1, bone, col, mat=mat, hair=hair, gloss=gloss)
        for i in range(n):
            q = (i - (n - 1) / 2) / max(1, (n - 1) / 2); d = nor(V(q * spread, 0, 1)); a = V(p[0] + q * z * .23, z * high * .36, p[2] + z * (.52 - .07 * q * q)); e = a + d * z * .30 - V(0, z * high * .12, 0); b.cone(a, e, z * .125, z * .095, z * .04, bone, col, mat=mat, gloss=gloss, hair=hair * .5)
            if claw: b.spike(e + V(0, z * .03, 0), e + d * claw - V(0, z * high * .16, 0), z * .055, bone, ccol, tip=np.array(ccol) * .5 + 50, bend=V(0, claw * .22, 0), gloss=.55)
    b.both(f)

def hoof(b, size, col=(40, 34, 30), bone='footL', at=None, tuft=None, hair=.05):
    """a cloven hoof under the ankle"""
    p = np.array(at if at is not None else b.J[bone], float); z = size
    def f():
        for q in (-1, 1): b.cone((p[0] + q * z * .22, p[1] * .9, p[2] + z * .02), (p[0] + q * z * .27, z * .22, p[2] + z * .22), z * .25, z * .30, z * .05, bone, col, mat='plain', gloss=.4)
        if tuft is not None: b.egg((p[0], p[1] + z * .10, p[2]), (z * .42, z * .36, z * .42), z * .12, bone, tuft, mat='fur', hair=hair)
    b.both(f)

def batwing(b, sh, el, wr, tips, body, col, vein, arm=.026, claw=True, low=None, mat='hide', sag=.10, nu=7, nv=6, rip=0., edge=None, glow=0., lead=None):
    """a wing of skin, spread: shoulder, elbow, wrist, the ends of its fingers from the front one to the back one, and points down the body where it is fastened. For x > 0"""
    b.pair('wingL1', 'chest', sh); b.pair('wingL2', 'wingL1', el); b.pair('wingL3', 'wingL2', wr); n = len(tips)
    for i in range(n): b.pair('wingL%d' % (4 + i), 'wingL3', V(*wr) + (V(*tips[i]) - V(*wr)) * .06)
    sh, el, wr = V(*sh), V(*el), V(*wr); tips = [V(*t) for t in tips]; body = [V(*p) for p in body]; I = b.I; R = b.R; c0 = np.array(col, float); c1 = np.array(low if low is not None else col, float); ve = np.array(vein, float)
    def f():
        b.tube([sh, sh + (el - sh) * .5, el], [arm * 1.5, arm * 1.25, arm], ['wingL1', 'wingL1', 'wingL2'], vein, sides=6, mat=mat); b.tube([el, el + (wr - el) * .5, wr], [arm * 1.05, arm * .9, arm * .85], ['wingL2', 'wingL2', 'wingL3'], vein, sides=6, mat=mat)
        for i, t in enumerate(tips): q = nor(np.cross(t - wr, V(0, 0, 1))) * np.linalg.norm(t - wr) * (.05 if i else .07); m = [wr + (t - wr) * u + q * np.sin(np.pi * u) for u in (0, .3, .65, 1)]; b.tube(m, [arm * .75, arm * .55, arm * .38, arm * .10], 'wingL%d' % (4 + i), vein, sides=5, mat=mat, cap=False)
        if claw: b.spike(wr, wr + nor(wr - el) * .05 + V(0, .10, .03), arm * .7, 'wingL3', (30, 26, 24), bend=V(0, .02, .02), gloss=.6)
        # the skin between two rays, or between the last ray, the arm and the body
        def web(A, B, ba, bb, deep):
            rows = []; bo = []; w = []; cc = []; ao = []; sw = []
            for i in range(nu + 1):
                u = i / nu; r = []
                for j in range(nv + 1):
                    v = j / nv; p = A(u) + (B(u) - A(u)) * v; o = np.sin(np.pi * v); scal = 1 - deep * o * u ** 3; p = A(0) * (1 - scal) * .5 + B(0) * (1 - scal) * .5 + p * scal; p = p + V(0, 0, -sag * o * np.sqrt(u) * .6); r.append(p); bo.append([I[ba(u)], I[bb(u)], 0, 0]); q = v * v * (3 - 2 * v); w.append([1 - q, q, 0, 0]); m = abs(np.sin((u * 2.3 + v * 1.7) * 6.0 + 1.3 * np.sin(v * 7))) ** 14; cc.append(np.clip(c0 + (c1 - c0) * (u * .75 + .25 * o) + (ve - c0) * .55 * m + (R.random() - .5) * 7, 0, 255)); ao.append(.65 + .35 * u); sw.append(.35 * u * o)
                rows.append(r)
            b.sheet(rows, bo, w, cc, mat=mat, ao=ao, sway=sw, glow=glow, phase=.2)
        ray = lambda t, k: (lambda u: wr + (t - wr) * u + nor(np.cross(t - wr, V(0, 0, 1))) * np.linalg.norm(t - wr) * k * np.sin(np.pi * u))
        for i in range(n - 1): web(ray(tips[i], .05 if i else .07), ray(tips[i + 1], .05), (lambda i: lambda u: 'wingL%d' % (4 + i) if u > .12 else 'wingL3')(i), (lambda i: lambda u: 'wingL%d' % (5 + i) if u > .12 else 'wingL3')(i), .20)
        # from the last ray to the body: the arm is the front edge, the flank the inner one
        last = ray(tips[-1], .05); path = lambda u: el + (wr - el) * (1 - u) if False else None
        rows = []; bo = []; w = []; cc = []; ao = []; sw = []; m = len(body); nb = nu
        for i in range(nb + 1):
            u = i / nb; r = []; inner = body[min(m - 1, int(u * (m - 1)))] + (body[min(m - 1, int(u * (m - 1)) + 1)] - body[min(m - 1, int(u * (m - 1)))]) * (u * (m - 1) - int(u * (m - 1))); outer = last(u)
            for j in range(2 * nv + 1):
                v = j / (2 * nv); top = (sh + (el - sh) * v * 2) if v < .5 else (el + (wr - el) * (v - .5) * 2); low_ = inner + (outer - inner) * v; edge_ = body[-1] + (tips[-1] - body[-1]) * v; p = top * (1 - u) + edge_ * u; o = np.sin(np.pi * v); p = p + (top - edge_) * .24 * o * u ** 3; p = p + V(0, 0, -sag * o * np.sqrt(u)); r.append(p); bo.append([I['chest'], I['wingL1'], I['wingL2'], I['wingL4'.replace('4', str(3 + n))]]); h = [max(0, 1 - v * 3.2) * (.35 + .65 * u), max(0, 1 - abs(v - .28) * 3.4) * (1 - .55 * u), max(0, 1 - abs(v - .70) * 3.0) * (1 - .55 * u), max(0, (v - .35) * 1.5) * u + max(0, v - .8) * 3]; h = np.array(h) + 1e-4; w.append(h / h.sum()); mm = abs(np.sin((u * 1.9 + v * 3.7) * 5.2 + 1.1 * np.sin(v * 9))) ** 14; cc.append(np.clip(c0 + (c1 - c0) * (u * .8 + .2 * o) + (ve - c0) * .5 * mm + (R.random() - .5) * 7, 0, 255)); ao.append(.5 + .5 * max(u, v)); sw.append(.35 * u * o)
            rows.append(r)
        b.sheet(rows, bo, w, cc, mat=mat, ao=ao, sway=sw, glow=glow, phase=.55)
    b.both(f); b.meta['rays'] = n

# ---------------------------------------------------------------- heads
def eye(b, c, r, bone, iris, white=(226, 220, 206), look=(0, 0, 1), glow=0., pupil='round', size=.52, dark=(8, 7, 7), gloss=.95, seg=12, both=True):
    """an eyeball in rings round the way it looks, so that the iris has a sharp edge"""
    def f():
        l = nor(look); s = nor(np.cross((0, 1, 0), l)); u = np.cross(l, s); ang = np.array([0, .42 * size, .42 * size, size, size, size * 1.12, size * 1.12, 1.0, 1.75]); cols = [dark, dark, iris, iris, np.array(iris) * .35, np.array(iris) * .35, white, white, np.array(white) * .8] if pupil == 'round' else [iris, iris, iris, iris, np.array(iris) * .35, np.array(iris) * .35, white, white, np.array(white) * .8]; gl = np.array([glow * .3 if pupil == 'round' else glow] * 2 + [glow] * 2 + [glow * .6] * 5); v = []; n = []; col = []; g = []
        for a, q, e in zip(ang, cols, gl):
            for j in range(seg): t = 2 * np.pi * j / seg; d = l * np.cos(a) + (s * np.cos(t) + u * np.sin(t)) * np.sin(a); v.append(np.array(c) + d * r * (1.05 if a <= size else 1.)); n.append(d); col.append(q); g.append(e)
        F = [q for i in range(len(ang) - 1) for j in range(seg) for q in ([i * seg + j, (i + 1) * seg + j, (i + 1) * seg + (j + 1) % seg], [i * seg + j, (i + 1) * seg + (j + 1) % seg, i * seg + (j + 1) % seg]) if ang[i + 1] - ang[i] > 1e-6]; b.part(v, F, bone, col, n=n, gloss=gloss, glow=np.array(g))
        if pupil == 'slit': b.sheet([[np.array(c) + nor(l * .80 + u * y * .42 + s * x * .09 * (1 - y * y)) * r * 1.075 for x in (-1, 0, 1)] for y in (-1, -.5, 0, .5, 1)], np.tile([b.I[bone], 0, 0, 0], (15, 1)), np.tile([1., 0, 0, 0], (15, 1)), dark, gloss=.9)
        if pupil == 'bar': b.sheet([[np.array(c) + nor(l * .80 + s * y * .42 + u * x * .13 * (1 - .6 * y * y)) * r * 1.075 for x in (-1, 0, 1)][::-1] for y in (-1, -.5, 0, .5, 1)], np.tile([b.I[bone], 0, 0, 0], (15, 1)), np.tile([1., 0, 0, 0], (15, 1)), dark, gloss=.9)
    (b.both if both else lambda q: q())(f)

def lids(b, c, r, bone, col, up=.55, low=.35, tilt=0., look=(0, 0, 1), both=True, mat='hide', thick=1.09):
    """two shells over an eyeball: how far each one comes down over it"""
    def f():
        l = nor(look); s = nor(np.cross((0, 1, 0), l)); u = np.cross(l, s)
        for sg, open_ in ((1, up), (-1, low)):
            rows = []
            for i in range(4):
                a = (1 - i / 3) * open_ + i / 3 * 1.65; row = []
                for j in range(9): t = -1.45 + 2.9 * j / 8; el = a * np.cos(t * .62) + tilt * t * (1 if sg > 0 else -1); d = l * np.cos(el) * np.cos(t) + s * np.sin(t) + u * sg * np.sin(el) * np.cos(t * .5); row.append(np.array(c) + nor(d) * r * (thick + (.05 if i == 0 else 0)))
                rows.append(row if sg < 0 else row[::-1])
            b.sheet(rows, np.tile([b.I[bone], 0, 0, 0], (36, 1)), np.tile([1., 0, 0, 0], (36, 1)), np.array(col) * .92, mat=mat, gloss=.25)
    (b.both if both else lambda q: q())(f)

def fangs(b, pts, d, bone, col=(228, 220, 196), r=.006, tip=None, jitter=.12, sides=4, bend=None):
    for p, l in pts: q = np.array(d, float) * l * (1 + (b.R.random() - .5) * jitter); b.spike(p, np.array(p) + q, r * (l ** .5 * 4 if l > .06 else 1), bone, col, tip=tip, sides=sides, gloss=.7, bend=bend, ao=.9)

def face(b, k=1., skin=(196, 160, 134), lip=(150, 78, 74), brow=(70, 48, 36), eyes=(96, 120, 92), male=0., glow=0., white=(224, 218, 206), step=.0044, tris=1900, at=None, pupil='round', blush=None, ears=True, stern=0., mat='plain', gloss=.22, liner=(34, 24, 26)):
    """a person's head on the head joint; k is its size, 1 = 23 cm from chin to crown"""
    o = np.array(at if at is not None else b.J['head'], float); P = lambda x, y, z: o + V(x, y, z) * k; m = male; h = dict(mat=mat, gloss=gloss); sk = np.array(skin, float); bl = np.array(blush if blush is not None else sk * [1.0, .88, .84], float); b.clay(step=step * k, tris=tris); lump = len(b.lumps) - 1; q = .01 * k
    b.egg(P(0, .142, -.012), V(.071, .090, .094) * k, 2 * q, 'head', skin, **h); b.egg(P(0, .094, .022), V(.053 + .008 * m, .074, .058) * k, 2.4 * q, 'head', skin, **h); b.cone(b.J['neck'] if 'neck' in b.J else P(0, -.08, -.03), P(0, .055, -.014), (.034 + .026 * m) * k, (.033 + .021 * m) * k, 2 * q, 'neck' if 'neck' in b.J else 'head', skin, **h)
    b.cone(P(-.030 - .010 * m, .1255, .066), P(.030 + .010 * m, .1255, .066), (.010 + .006 * m) * k, (.010 + .006 * m) * k, 1.8 * q, 'head', skin, **h); b.egg(P(0, .024 - .003 * m, .064 + .003 * m), V(.014 + .011 * m, .012 + .006 * m, .012 + .003 * m) * k, 1.6 * q, 'jaw', skin, **h); b.egg(P(0, .058, .062), V(.026, .022, .019) * k, 1.6 * q, 'head', skin, **h)
    def side(): b.cone(P(.044 + .011 * m, .060, .000), P(.010 + .010 * m, .027 - .003 * m, .055), (.016 + .008 * m) * k, (.013 + .008 * m) * k, 2 * q, 'jaw', skin, **h); b.egg(P(.040, .089, .053), V(.016, .012, .013) * k, 1.8 * q, 'head', bl, **h); (b.egg(P(.069, .100, -.012), V(.006, .023, .014) * k, .5 * q, 'head', bl, turn=(-.2, .35, 0), **h) if ears else None)
    b.both(side); b.both(lambda: b.cut(P(.0315, .1090, .0885), V(.0205, .0120, .0165) * k, 1.0 * q))
    b.cone(P(0, .119, .071), P(0, .0835, .0945 + .006 * m), (.0062 + .003 * m) * k, (.0082 + .0035 * m) * k, .9 * q, 'head', skin, **h); b.both(lambda: b.egg(P(.0080 + .001 * m, .0800, .0885), V(.0062 + .002 * m, .0054, .0075) * k, .5 * q, 'head', skin, **h))
    c = P(.0315, .1085, .0590); r = .0160 * k; eye(b, c, r, 'head', eyes, white=white, glow=glow, pupil=pupil, size=.56, look=(.02, -.02, 1)); lids(b, c, r, 'head', bl * .96, up=.58 - .20 * stern, low=.44, tilt=.05 + .10 * stern, mat=mat)
    on = lambda x, y, up=.0006: b.touch(P(x, y, .22), (0, 0, -1), lump=lump, sink=-up * k)
    def more():
        # the line of the lashes, and the brow, both lying on the skin
        l = [c + nor(V(np.sin(t), np.sin((.58 - .20 * stern) * np.cos(t * .62) + (.05 + .10 * stern) * t), np.cos(t) * np.cos(.5))) * r * 1.16 for t in np.linspace(-1.05, 1.15, 8)]; b.tube(l, np.array([.0006, .0011, .0014, .0015, .0016, .0017, .0015, .0004]) * k, 'head', liner, sides=4, cap=False)
        if brow is not None: X = np.array([.0105, .0190, .0290, .0400, .0500, .0570]); Y = np.array([.1290, .1335, .1360, .1362, .1330, .1270]) - np.array([.0065, .0045, .0020, 0, 0, 0]) * stern + .0; b.tube([on(x, y, .0002) for x, y in zip(X, Y)], np.array([.0020, .0030, .0031, .0026, .0019, .0005]) * k * (1 + .7 * m), 'head', brow, sides=5, mat='fur', up=(0, 1, 0), flat=.8)
    b.both(more); w = .0235 + .002 * m; X = np.linspace(-1, 1, 11); ry = 1 - X ** 2; lp = np.array(lip, float)
    up = [.0598 + .0034 * ry ** .8 - .0018 * np.exp(-(X / .16) ** 2), .0578 + .0018 * ry, .0553 + .0004 * ry]; lo = [.0549 - .0002 * ry, .0545 - .0036 * ry ** .7, .0538 - .0082 * ry ** .6]
    for rows, bone, bulge in ((up, 'head', (0, .0026, .0006)), (lo, 'jaw', (.0004, .0032, 0))): G = [[on(x * w, y, .0008 + g * r_ ** .5) for x, y, r_ in zip(X, row, ry)] for row, g in zip(rows, bulge)]; b.sheet(G, np.tile([b.I[bone], 0, 0, 0], (33, 1)), np.tile([1., 0, 0, 0], (33, 1)), [[lp * f] * 11 for f in ((.92, 1.06, .62) if bone == 'head' else (.55, 1.10, .92))], gloss=.55)
    return P

def torso(b, hip, waist, chest, deep, col, melt=.09, mat='hide', hair=0., neck=(.05, .042), pecs=0., belly=0., bust=0., low=None, back=0., spine=0., sho=1., **k):
    J = b.J; H = b.H; h = dict(mat=mat, hair=hair, **k); d = lambda q: V(0, -1, .05); lc = low or col; r, s, c = J['root'], J['spine'], J['chest']; up = nor(c - r)
    b.egg(r + V(0, .010, 0) * H, (hip, .070 * H, deep * .92), melt, 'root', lc, flow=(0, -1, 0), **h); b.cone(r, s, waist * .92, waist * .92, melt, 'root', lc, flow=(0, -1, 0), **h); b.egg(s + V(0, .01, belly * .5) * H, (waist, .085 * H, deep * .78 + belly * H), melt, 'spine', col, flow=(0, -1, 0), **h); m = (s + c) / 2 + V(0, .035 * H, 0); b.egg(m, (chest, .105 * H, deep), melt, 'chest', col, flow=(0, -1, 0), **h); b.egg(c + V(0, .035 * H, -.006 * H - back * H * .5), (chest * .96, .062 * H, deep * .92 + back * H), melt, 'chest', col, flow=(0, -1, .1), **h)
    def f():
        a = J['armL1']; b.cone(c + V(.02 * H, .065 * H, -.008 * H), a + V(-.004 * H, .004 * H, 0), .036 * H * sho, .040 * H * sho, melt * .8, 'chest', col, flow=(.5, -.8, 0), **h); b.cone(J['neck'] + V(0, .03 * H, -.01 * H), a + V(-.02 * H, .012 * H, -.008 * H), neck[1] * .8, .030 * H * sho, melt * .7, 'chest', col, flow=(.6, -.7, 0), **h)
        if pecs: b.egg(c + V(chest * .46, .012 * H, deep * .74), (chest * .50, .046 * H * pecs, deep * .30 * pecs), melt * .35, 'chest', col, turn=(.12, .30, -.12), flow=(0, -1, 0), **h)
        if bust: b.egg(c + V(chest * .47, -.012 * H, deep * .74), (chest * .40, .036 * H * bust, .036 * H * bust), melt * .5, 'chest', col, flow=(0, -1, 0), **h)
        if back: b.egg(c + V(chest * .55, .02 * H, -deep * .8), (chest * .42, .075 * H, deep * .4), melt * .6, 'chest', col, flow=(0, -1, 0), **h)
    b.both(f); b.cone(c + V(0, .06 * H, 0), J['head'] + V(0, .01 * H, 0), neck[0], neck[1], melt * .7, 'neck', col, flow=(0, -1, 0), **h)

def robe(b, top, hem, r0, r1, col, folds=17, deep=.06, low=None, mat='cloth', rows=11, cols=68, centre=(0, 0), hemcol=None, swing=0., open_=0., bones=('root', 'legL1', 'legR1', 'legL2', 'legR2'), seed=0, gloss=.05, flare=1.5, trail=0., sway=.25, thighs=True, under=(0,)):
    """cloth hanging from a waist: folds that start small and grow, moved by the legs under it"""
    R = np.random.default_rng(seed + 5); ph = R.random(4) * 6.28; G = []; B = []; W = []; C = []; A = []; S = []; I = [b.I[q] for q in bones]; c0 = np.array(col, float); c1 = np.array(low if low is not None else col, float) * 1.0; ca = np.array(hemcol if hemcol is not None else c1, float)
    for i in range(rows):
        u = i / (rows - 1); y = top + (hem - top) * u; g = []
        for j in range(cols + 1):
            a = 2 * np.pi * j / cols; rx = r0[0] + (r1[0] - r0[0]) * u ** flare; rz = r0[1] + (r1[1] - r0[1]) * u ** flare; w = np.sin(folds * a + ph[0] + 1.4 * np.sin(a * 3 + ph[1])) * .65 + np.sin(folds * .5 * a + ph[2]) * .35; dd = deep * u ** .8 * w; x = np.sin(a) * (rx + dd) + centre[0]; z = np.cos(a) * (rz + dd) + centre[1] - (trail * u ** 2 if np.cos(a) < 0 else 0) * -np.cos(a); g.append((x, y + (.012 * w if i == rows - 1 else 0), z)); L = .5 + .5 * np.tanh(x / (.45 * r1[0] + 1e-6) * 2.2); t = u if thighs else 0; k2 = np.clip((u - .45) * 1.6, 0, 1); q = np.array([1 - .80 * min(1, t * 1.8), .80 * min(1, t * 1.8) * L * (1 - k2), .80 * min(1, t * 1.8) * (1 - L) * (1 - k2), .80 * L * k2 * min(1, t * 1.8), .80 * (1 - L) * k2 * min(1, t * 1.8)]); o = np.argsort(-q)[:4]; B.append([I[z_] for z_ in o]); W.append(q[o] / q[o].sum()); sh = .60 + .40 * (w * .5 + .5) ** .8; A.append(sh if u > .05 else .8); C.append((c0 + (c1 - c0) * u) if u < .93 or hemcol is None else ca); S.append(sway * u * u)
        g = np.array(g); aw = np.stack([np.sin(2 * np.pi * np.arange(cols + 1) / cols), np.zeros(cols + 1), np.cos(2 * np.pi * np.arange(cols + 1) / cols)], 1); G.append(b.outside(g, aw, margin=.010 + .012 * u, lumps=under))
    return b.sheet(G, B, W, C, mat=mat, ao=A, sway=S, gloss=gloss, phase=.1)

def locks(b, k, col, n=26, long=.42, r=.017, bones=('head', 'neck', 'chest'), back=(0, -.16, -.10), seed=3, sway=.3, front=True, tip=None, curl=.03, crown=True, cap=True, wild=0., o=None):
    """hair: a cap on the skull and locks that fall from the parting"""
    R = np.random.default_rng(seed); o = b.J['head'] if o is None else o; P = lambda x, y, z: o + V(x, y, z) * k; c = np.array(col, float)
    if cap:
        b.clay(step=.0085 * k, tris=700); b.egg(P(0, .152, -.018), V(.082, .092, .100) * k, .03 * k, 'head', col, mat='fur', gloss=.35, flow=(0, -1, -.4)); b.egg(P(0, .100, -.055), V(.074, .080, .062) * k, .03 * k, 'head', col, mat='fur', gloss=.35, flow=(0, -1, -.2)); b.cut(P(0, .100, .082), V(.056, .064, .075) * k, .012 * k)
    for i in range(n):
        t = (i + .5) / n; a = (t * 2 - 1) * (2.45 if front else 1.75) + np.pi; y = .150 + .04 * np.cos(a - np.pi) + R.random() * .02; p0 = P(np.sin(a) * .066, y, np.cos(a) * .080 - .018); d = V(np.sin(a), 0, np.cos(a)); L = long * (.75 + .4 * R.random()); pts = [p0]; out = .024 + .016 * R.random(); w1, w2 = R.random(2) * 6.28
        for j in range(1, 7): u = j / 6; pts.append(p0 + d * (out * np.sin(min(1, u * 2.2) * np.pi / 2) + wild * u) * k + V(back[0], back[1] * 0 - L * u, (back[2] * .35 if np.cos(a) < .35 else .02) * u) * k + V(np.sin(u * 7 + w1), 0, np.cos(u * 6 + w2)) * curl * u * k)
        q = R.random() * .35 + .82; b.tube(pts, [r * k * z for z in (.7, 1.1, 1.15, 1.05, .85, .55, .12)], [(bones[0], bones[1], min(1, j / 3)) if j < 3 else (bones[1], bones[2], min(1, (j - 2) / 3)) for j in range(7)], [c * q * (.72 + .28 * j / 6) if tip is None else (c + (np.array(tip) - c) * j / 6) * q for j in range(7)], sides=5, flat=.55, up=d, mat='fur', gloss=.4, sway=[sway * (j / 6) ** 1.5 for j in range(7)], ao=[.55, .7, .8, .85, .9, .95, 1.], phase=R.random())

def snakehead(b, o, d, k, bone, col, belly=(206, 198, 150), jaw=None, up=(0, 1, 0), eyes=(230, 190, 60), tongue=True, glow=0., open_=.0, both=False, sides=8, pat=None, mat='scales'):
    """a small snake's head at o, pointing along d; k is its length"""
    d = nor(d); u = nor(np.array(up, float) - d * np.dot(up, d)); s = np.cross(u, d); o = np.array(o, float); P = lambda x, y, z: o + (s * x + u * y + d * z) * k; c = np.array(col, float)
    b.tube([P(0, 0, -.10), P(0, .05, .12), P(0, .09, .38), P(0, .07, .66), P(0, .02, .92)], np.array([.17, .24, .29, .22, .12]) * k, bone, [c, c, c * 1.08, c, c * .9], sides=sides, up=u, flat=.62, mat=mat, gloss=.45); jb = jaw or bone; b.tube([P(0, -.06, .02), P(0, -.10, .36), P(0, -.10 - open_ * .3, .64), P(0, -.07 - open_ * .55, .86)], np.array([.19, .25, .18, .09]) * k, jb, belly, sides=sides, up=u, flat=.40, mat=mat, gloss=.4)
    for q in (-1, 1): b.ball(P(q * .21, .20, .52), k * .075, bone, eyes, fine=1, glow=glow, gloss=1.); b.spike(P(q * .08, .0, .84), P(q * .08, -.17 - open_ * .1, .80), k * .022, bone, (240, 232, 210), sides=3)
    if tongue: b.tube([P(0, -.03, .85), P(0, -.05, 1.12), P(.05, -.03, 1.30)], np.array([.03, .025, .008]) * k, jb, (120, 20, 30), sides=3, flat=.4, sway=[0, .3, .8]); b.tube([P(0, -.05, 1.12), P(-.05, -.03, 1.30)], np.array([.022, .008]) * k, jb, (120, 20, 30), sides=3, flat=.4, sway=[.3, .8])

def birdwing(b, sh, el, wr, tip, col, tipc, low=None, prim=9, sec=8, long=.62, arm=.03, body='chest', drop=(0, -1, 0), names=('wingL1', 'wingL2', 'wingL3', 'wingL4'), own=True, coverts=True, skin=None):
    """a feathered wing, spread: shoulder, elbow, wrist, tip. For x > 0"""
    n1, n2, n3, n4 = names; sh, el, wr, tip = V(*sh), V(*el), V(*wr), V(*tip)
    if own: b.pair(n1, body, sh); b.pair(n2, n1, el); b.pair(n3, n2, wr)
    b.pair(n4, n3, wr + (tip - wr) * .45); R = b.R; c = np.array(col, float); t = np.array(tipc, float); lo = np.array(low if low is not None else col, float); dn = nor(drop); out = nor(tip - wr); z = V(0, 0, 1)
    def f():
        b.tube([sh, (sh + el) / 2, el, (el + wr) / 2, wr, tip * .5 + wr * .5], np.array([1.5, 1.3, 1.1, 1.0, .9, .4]) * arm, [n1, n1, n2, n2, n3, n4], skin if skin is not None else col, sides=6, mat='feather')
        for i in range(prim): u = i / (prim - 1); a = wr + (tip - wr) * (.96 - .9 * u); d = nor(out * (1 - u) * 1.25 + dn * (.42 + .9 * u)); L = long * (1.12 - .30 * abs(u - .28)); b.feather(a, a + d * L, .085 * long / .62, z, n4 if u < .5 else n3, c * (.86 + .1 * R.random()), tip=t, curl=.05, sway=[.0] * 3 + [.1] * 3 + [.25] * 3 + [.4] * 3)
        for i in range(sec): u = i / (sec - 1); a = wr + (el - wr) * u * 1.0 if u < .62 else el + (sh - el) * (u - .62) / .55; d = nor(dn * 1. + out * .22 * (1 - u) - out * .12 * u); L = long * (.80 - .22 * u); b.feather(a, a + d * L, .105 * long / .62, z, n2 if u < .62 else n1, c * (.86 + .12 * R.random()), tip=(c + t) / 2, curl=.06)
        if coverts:
            for row, (l2, w2, zz, m) in enumerate(((.40, .09, .012, 12), (.22, .075, .022, 13))):
                for i in range(m): u = i / (m - 1); a = (tip + (wr - tip) * (.25 + u * 2.2 * .75)) if u < .33 else (wr + (el - wr) * (u - .33) / .34) if u < .67 else (el + (sh - el) * (u - .67) / .36); d = nor(dn + out * (.9 - 1.0 * u)); q = lo if row else (c + lo) / 2; [b.feather(a + z * zz * s, a + z * zz * s + d * long * l2 * (1.05 - .2 * u), w2 * long / .62, z * s, n4 if u < .2 else n3 if u < .33 else n2 if u < .67 else n1, q * (.86 + .2 * R.random()), tip=q * .8, curl=.04) for s in (1, -1)]
    b.both(f)

def foreleg(b, names, pts, r, col, melt=.05, mat='fur', hair=.03, low=None, **k):
    """one leg of a four-legged creature through its joints; for x > 0, on both sides"""
    c2 = low or col
    def f():
        for i in range(len(pts) - 1): p, q = V(*pts[i]), V(*pts[i + 1]); b.cone(p, p + (q - p) * .55, r[i], (r[i] + r[i + 1]) * .5 * 1.02, melt / (1 + .6 * i), names[i], col if i == 0 else c2, mat=mat, hair=hair, **k); b.cone(p + (q - p) * .5, q, (r[i] + r[i + 1]) * .5, r[i + 1], melt / (1.4 + .8 * i), names[i], col if i == 0 else c2, mat=mat, hair=hair, **k)
    b.both(f)
