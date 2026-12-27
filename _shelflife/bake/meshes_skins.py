"""Paints the skin layers (512 x 512, sRGB, cut-out in alpha) -> /tmp/mw/skins/NN_name.png. Row 0 of the array is v = 0. python3 meshes_skins.py [names]"""
import sys, os; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); sys.path.insert(0, '/home/claude/mpy')
import numpy as np, math
from numpy import pi, sin, cos
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter, map_coordinates, distance_transform_edt
from PIL import Image, ImageDraw
from meshes_kit import LAYERS
OUT = '/tmp/mw/skins/'; os.makedirs(OUT, exist_ok=True); tau = 2 * pi
def ss(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def C(s): return np.array([int(s[i:i + 2], 16) for i in (1, 3, 5)]) / 255.
def noise(w, h, sx, sy, seed):
    """periodic smooth noise, zero mean, deviation 1; sx, sy: size of the blots in pixels"""
    r = np.random.default_rng(seed).normal(size=(h, w)); n = gaussian_filter(r, (sy, sx), mode='wrap'); return (n - n.mean()) / n.std()
def frac(w, h, sx, sy, seed, o=4, k=.55): return sum(noise(w, h, max(sx / 2 ** i, .6), max(sy / 2 ** i, .6), seed + i * 11) * k ** i for i in range(o)) / math.sqrt(sum(k ** (2 * i) for i in range(o)))
def cells(w, h, n, seed, jx=1., jy=1., grid=None):
    """distance to the nearest and second nearest of n points (periodic), and whose cell it is"""
    g = np.random.default_rng(seed); P = g.random((n, 2)) * [w, h] if grid is None else grid; Y, X = np.mgrid[0:h, 0:w]; t = cKDTree(np.mod(P * [jx, jy], [w * jx, h * jy]), boxsize=[w * jx, h * jy]); d, i = t.query(np.stack([(X + .5) * jx, (Y + .5) * jy], -1).reshape(-1, 2) % [w * jx, h * jy], k=2); return d[:, 0].reshape(h, w), d[:, 1].reshape(h, w), i[:, 0].reshape(h, w)
def mix(a, b, t): t = np.clip(t, 0, 1)[..., None]; return a * (1 - t) + b * t
def flat(c, w, h): return np.broadcast_to(C(c), (h, w, 3)).copy()
def dots(w, h, n, r0, r1, seed, yr=(0, 1)):
    """soft round spots, 0..1"""
    g = np.random.default_rng(seed); A = np.zeros((h, w))
    for _ in range(n):
        x, y, r = g.random() * w, (yr[0] + (yr[1] - yr[0]) * g.random()) * h, r0 + (r1 - r0) * g.random() ** 2; R = int(r * 2 + 2); yy, xx = np.mgrid[-R:R + 1, -R:R + 1]; d = np.hypot(xx - (x % 1), yy - (y % 1)); v = np.clip(r - d + .6, 0, 1); iy = (int(y) + yy); ix = (int(x) + xx) % w; ok = (iy >= 0) & (iy < h); A[iy[ok], ix[ok]] = np.maximum(A[iy[ok], ix[ok]], v[ok])
    return A
W, H = 512, 256
def UV(w=W, h=H): return np.meshgrid((np.arange(w) + .5) / w, (np.arange(h) + .5) / h)
L = {}
def layer(f): L[f.__name__] = f; return f
def halves(a, b): return np.vstack([a, b])
def finish(c, lum=0): return np.clip(c, 0, 1)
# ---------- fruit ----------
def apple():
    u, v = UV(); st = frac(W, H, 2.2, 60, 1, 3) * .55 + noise(W, H, 5, 90, 2) * .5; big = noise(W, H, 60, 50, 3); c = mix(flat('#9c1420', W, H), flat('#d8902e', W, H), ss(.4, 2.2, st + big * .75 - .1)); c = mix(c, flat('#6e0a18', W, H), ss(.2, 1.8, -st - big * .5) * .7); c = mix(c, flat('#b7b24a', W, H), ss(.8, .97, v + .03 * st) * .8); c = mix(c, flat('#b9a044', W, H), ss(.13, .02, v + .02 * st) * .85)
    c = mix(c, flat('#e2c08a', W, H), dots(W, H, 420, .5, 1.25, 4, (.1, .92)) * .55); c = mix(c, flat('#7a5a2c', W, H), ss(.955, .99, v + .012 * noise(W, H, 6, 4, 5))); return c * (1 + .035 * noise(W, H, 1, 1, 6))[..., None]
def orange():
    u, v = UV(); d, d2, i = cells(W, H, 15000, 7, 1, .8); pore = ss(1.5, .2, d); c = mix(flat('#e07f12', W, H), flat('#f29a22', W, H), .5 + .3 * noise(W, H, 30, 30, 8)); c = c * (1 - .1 * pore + .03 * ss(.8, 2, d))[..., None]; c = mix(c, flat('#a9a32a', W, H), ss(1.1, 2.6, noise(W, H, 40, 30, 9)) * .35); c = mix(c, flat('#8a5a20', W, H), dots(W, H, 26, 1, 3.4, 10) * .5); return mix(c, flat('#8c8a34', W, H), ss(.965, .99, v))
def lemon():
    u, v = UV(); d, _, _ = cells(W, H, 11000, 12, 1, .8); c = mix(flat('#e9c51c', W, H), flat('#f6df4c', W, H), .5 + .35 * noise(W, H, 34, 34, 13)); c = c * (1 - .07 * ss(1.8, .3, d) + .025 * ss(1, 2.5, d))[..., None]; e = np.maximum(ss(.12, .0, v), ss(.9, 1., v)); c = mix(c, flat('#a7ad35', W, H), e * .75); return mix(c, flat('#a07c34', W, H), dots(W, H, 22, .8, 2.6, 14) * .55)
def avocado():
    d, d2, i = cells(W, H, 2600, 15); b = ss(5.6, 1., d); c = mix(flat('#1d2413', W, H), flat('#4a5a24', W, H), b * .8 + .12 * noise(W, H, 40, 40, 16)); c = mix(c, flat('#2a1a18', W, H), ss(.5, 1.8, noise(W, H, 50, 40, 17)) * .55); return mix(c, flat('#8f8f4c', W, H), dots(W, H, 500, .5, 1.1, 18) * .5)
def tomato():
    u, v = UV(); n = noise(W, H, 50, 40, 21); c = mix(flat('#c01f12', W, H), flat('#d93a1c', W, H), .5 + .35 * n); c = mix(c, flat('#cf6a20', W, H), ss(.74, .97, v + .03 * n) * .75); c = mix(c, flat('#a9a03a', W, H), ss(.9, .985, v + .02 * noise(W, H, 8, 8, 22)) * .8); c = mix(c, flat('#e08a50', W, H), dots(W, H, 900, .4, .8, 23) * .3); c = c * (1 - .06 * np.abs(sin(u * tau * 3)) ** 8)[..., None]; return mix(c, flat('#6a4a22', W, H), ss(.02, .0, v))
def pepper():
    u, v = UV(); n = noise(W, H, 26, 70, 26); c = mix(flat('#e08a0a', W, H), flat('#f2ae18', W, H), .5 + .3 * n); c = mix(c, flat('#cf5a0a', W, H), ss(.4, 2, noise(W, H, 40, 60, 27)) * .4); c = mix(c, flat('#7f9a2a', W, H), ss(1.1, 2.4, noise(W, H, 24, 50, 28) + .5 * ss(.6, 1, v)) * .7); gr = np.abs(cos(u * tau * 2)) ** 20; c = c * (1 - .1 * gr)[..., None]; c = mix(c, flat('#8f9a34', W, H), ss(.93, .99, v) * .7); return mix(c, flat('#a05a18', W, H), dots(W, H, 16, .7, 2, 29) * .5)
def potato():
    n = frac(W, H, 34, 28, 31, 5); c = mix(flat('#a87c46', W, H), flat('#c49a62', W, H), .5 + .3 * n); d, d2, _ = cells(W, H, 1500, 32); net = ss(1.6, .2, d2 - d); c = mix(c, flat('#7c5830', W, H), net * ss(-.6, .9, noise(W, H, 20, 20, 33)) * .55); c = mix(c, flat('#54391f', W, H), ss(1., 2.3, frac(W, H, 14, 10, 34)) * .6); g = np.random.default_rng(35); e = np.zeros((H, W)); y, x = np.mgrid[0:H, 0:W]
    for _ in range(9): cx, cy = g.random() * W, (.2 + .6 * g.random()) * H; dx = (x - cx + W / 2) % W - W / 2; dy = y - cy - .02 * dx * dx; e = np.maximum(e, np.exp(-(dx / 11) ** 2 - (dy / 2.6) ** 2))
    c = mix(c, flat('#4a2f18', W, H), e * .85); return c * (1 + .05 * noise(W, H, 1, 1, 36))[..., None]
def sweet():
    n = frac(W, H, 40, 14, 38, 5); c = mix(flat('#8f3f33', W, H), flat('#b8604a', W, H), .5 + .3 * n); c = mix(c, flat('#5a2a26', W, H), ss(1.1, 2.6, noise(W, H, 26, 1.6, 39)) * .7); c = mix(c, flat('#cf8a66', W, H), ss(1.2, 2.6, noise(W, H, 30, 20, 40)) * .5); c = mix(c, flat('#4a2a1c', W, H), ss(1.5, 2.6, frac(W, H, 10, 8, 41)) * .7); u, v = UV(); return mix(c, flat('#5f3a26', W, H), np.maximum(ss(.07, 0, v), ss(.93, 1, v)))
def onion():
    u, v = UV(); f = noise(W, H, 1.3, 70, 43) * .5 + noise(W, H, 4, 90, 44) * .5; c = mix(flat('#c0803a', W, H), flat('#e2aa5c', W, H), .5 + .28 * f + .22 * noise(W, H, 60, 60, 45)); ve = np.abs(sin((u + .006 * noise(W, H, 40, 40, 46)) * tau * 17)) ** 26; c = mix(c, flat('#8a4a1a', W, H), ve * .55); c = mix(c, flat('#e8c288', W, H), ss(1.1, 1.6, noise(W, H, 34, 60, 47)) * .55); c = mix(c, flat('#7a4a22', W, H), ss(.84, .98, v + .03 * f) * .8); return mix(c, flat('#5a4028', W, H), ss(.06, .0, v))
def garlic():
    u, v = UV(); f = noise(W, H, 1.5, 60, 49); c = mix(flat('#e6dccb', W, H), flat('#f4eee2', W, H), .5 + .3 * noise(W, H, 40, 40, 50)); c = mix(c, flat('#a883a0', W, H), ss(.5, 1.9, f + .7 * noise(W, H, 30, 60, 51)) * .55); c = c * (1 - .1 * np.abs(cos(u * tau * 4)) ** 14)[..., None]; c = mix(c, flat('#c2a878', W, H), ss(.82, 1, v) * .7); return mix(c, flat('#9a7c50', W, H), ss(.1, .0, v) * .8)
def carrot():
    u, v = UV(); c = mix(flat('#d9640f', W, H), flat('#ec8424', W, H), .5 + .28 * noise(W, H, 40, 26, 53)); r = ss(1.2, 2.4, noise(W, H, 22, .9, 54)); c = mix(c, flat('#a8480c', W, H), r * .65); c = mix(c, flat('#f3a858', W, H), ss(1.3, 2.4, noise(W, H, 10, 1.2, 55)) * .4); c = mix(c, flat('#7a8a34', W, H), ss(.07, .015, v + .012 * noise(W, H, 14, 5, 56)) * .8); return mix(c, flat('#9a5a28', W, H), ss(.9, 1, v) * .6)
def cucumber():
    u, v = UV(); s = (noise(W, H, 3, 60, 58) * .6 + noise(W, H, 9, 60, 57) * .6); c = mix(flat('#1f4a1c', W, H), flat('#3c6e2a', W, H), .45 + .3 * noise(W, H, 40, 40, 59)); e = ss(.62, 1.02, v + .1 * s) ; c = mix(c, flat('#9fb566', W, H), ss(-.6, 2.6, s + 1.2 * (v - .55)) * .5); c = mix(c, flat('#d3d8a0', W, H), dots(W, H, 150, .8, 1.9, 60) * .75); return mix(c, flat('#9a9a48', W, H), np.maximum(ss(.05, 0, v), ss(.96, 1, v)) * .7)
def banana():
    u, v = UV(); c = mix(flat('#e6b81e', W, H), flat('#f3cf44', W, H), .5 + .25 * noise(W, H, 40, 30, 62)); c = mix(c, flat('#a9ae3a', W, H), np.maximum(ss(.24, .06, v), ss(.86, .97, v)) * .75); ed = np.abs(cos(u * pi * 5)) ** 60; c = mix(c, flat('#9a7a1c', W, H), ed * .4); c = mix(c, flat('#5a3a16', W, H), dots(W, H, 150, .5, 1.7, 63, (.2, .85)) * .7); c = mix(c, flat('#6a4418', W, H), ss(1.7, 2.7, noise(W, H, 7, 9, 64)) * .6); return mix(c, flat('#33241a', W, H), np.maximum(ss(.955, .975, v + .006 * noise(W, H, 8, 3, 65)), ss(.03, .0, v) * .7))
def mushroom():
    u, v = UV(); c = mix(flat('#e6dccb', W, H), flat('#f3ede1', W, H), .5 + .3 * noise(W, H, 30, 24, 67)); gi = ss(.3, .34, v) * ss(.6, .56, v); c = mix(c, flat('#a98a72', W, H), gi * (.5 + .4 * np.abs(sin(u * tau * 40)))); c = mix(c, flat('#b89a78', W, H), ss(1., 2.4, frac(W, H, 16, 10, 68)) * .55 * (1 - gi)); c = mix(c, flat('#8a6a48', W, H), dots(W, H, 60, .6, 2.2, 69, (.6, 1)) * .4); return mix(c, flat('#8a6e50', W, H), ss(.06, 0, v) * .8)
@layer
def apple_orange(): return halves(apple(), orange())
@layer
def lemon_avocado(): return halves(lemon(), avocado())
@layer
def tomato_pepper(): return halves(tomato(), pepper())
@layer
def potato_sweet(): return halves(potato(), sweet())
@layer
def onion_garlic(): return halves(onion(), garlic())
@layer
def carrot_cucumber(): return halves(carrot(), cucumber())
@layer
def banana_mushroom(): return halves(banana(), mushroom())
@layer
def broccoli():
    h = 400; d, d2, i = cells(W, h, 9000, 71); g = np.random.default_rng(72).random(9000); b = ss(3.4, .5, d); big = noise(W, h, 12, 12, 77); c = mix(flat('#2a4a1e', W, h), flat('#64883c', W, h), b * .7 + .25 * g[i] - .06 + .1 * big); c = mix(c, flat('#8aa662', W, h), b ** 3 * (g[i] > .75) * .6); c = mix(c, flat('#3f6250', W, h), ss(.3, 2, noise(W, h, 40, 40, 73)) * .35); h2 = 112; s = mix(flat('#8fae62', W, h2), flat('#b3c88a', W, h2), .5 + .3 * noise(W, h2, 3, 50, 74)); s = mix(s, flat('#6f9450', W, h2), ss(.4, 1.8, noise(W, h2, 20, 20, 75)) * .5); u, v = UV(W, h2); s = mix(s, flat('#cdbb88', W, h2), ss(.1, 0, v) * .9); return np.vstack([c, s])
def leaf_v(w, h, xy, seed, n=9, ang=.9, thick=1.6):
    """veins of a leaf that fills the cell: middle rib and side veins. xy: x -1..1, t 0..1"""
    x, t = xy; rib = np.exp(-(x / (.045 * (1.15 - t))) ** 2); a = np.abs(x); s = (t - a * ang * .55 + .02 * noise(w, h, 9, 9, seed)) * n; k = np.abs((s % 1) - .5) * 2; side = ss(.86, 1., k) * ss(.95, .3, a); s2 = (t + a * 1.4) * n * 3.1; net = ss(.8, 1, np.abs((s2 % 1) - .5) * 2) * .35; return rib, side, net
@layer
def lettuce():
    out = np.zeros((512, 512, 4)); w, h = 256, 512; u, v = UV(w, h); x = (u - .5) * 2
    for k, (dk, lt, rb) in enumerate((('#6f9a34', '#a3c25a', '#e6ecc8'), ('#2f6a20', '#5f9438', '#d9e4b8'))):
        n = frac(w, h, 16, 22, 80 + k, 4); c = mix(flat(dk, w, h), flat(lt, w, h), .5 + .33 * n); wd = .30 * (1 - v) ** 1.3 + .035; rib = ss(wd * 1.3, wd * .55, np.abs(x)); c = mix(c, flat(lt, w, h), ss(.55, .0, v) * .6); s = (v - np.abs(x) * .42 + .012 * noise(w, h, 9, 9, 83)) * 13; side = ss(.8, 1., np.abs((s % 1) - .5) * 2) * ss(1., .1, np.abs(x)); c = mix(c, flat(rb, w, h), side * .55); d, d2, _ = cells(w, h, 900, 84 + k); c = c * (1 + .1 * (ss(1.5, 5, d2 - d) - .5))[..., None]; c = mix(c, flat(rb, w, h), rib * .92); c = c * (1 - .08 * rib * np.abs(sin(x * 60)))[..., None]
        ed = .93 - .05 * np.abs(sin(v * 46 + 1.5 * sin(v * 13))) - .06 * ss(.75, 1, v) * (v > 0); top = .985 - .3 * np.abs(x) ** 2.6 - .012 * np.abs(sin(x * 14)); a = ((np.abs(x) < ed + .06) & (v < top)).astype(float); out[:, k * 256:(k + 1) * 256, :3] = c; out[:, k * 256:(k + 1) * 256, 3] = a
    return out
@layer
def corn():
    u, v = UV(); cx, cy = 16, 30; U, V_ = u * cx, v * cy; fx, fy = np.abs((U + .5) % 1 - .5) * 2, np.abs((V_ + .5 * 0) % 1 - .5) * 2; r = (fx ** 3.2 + fy ** 3.) ** (1 / 3.1); g = np.random.default_rng(90).random((cy + 1, cx + 1)); q = g[np.minimum(V_.astype(int), cy), ((U + .5) % cx).astype(int)]; c = mix(flat('#e8b51e', W, H), flat('#f6db72', W, H), q); c = mix(c, flat('#fff0ae', W, H), ss(.55, .0, r) * .45); c = mix(c, flat('#8a5a12', W, H), ss(.82, 1.06, r) * .85); h1 = c
    s = noise(W, H, .9, 90, 91) * .5 + noise(W, H, 3, 90, 92) * .5; c = mix(flat('#7f9f3c', W, H), flat('#b6c878', W, H), .5 + .3 * s); c = mix(c, flat('#d9dcae', W, H), ss(.4, 0, v) * .5); c = mix(c, flat('#b09a58', W, H), ss(.86, 1, v + .03 * s)); return halves(h1, c)
def pumpkin():
    u, v = UV(); g = np.abs(cos(10 * (u - .25) * tau / 2 + .2 * sin((u - .25) * tau * 3))); f = noise(W, H, 6, 40, 94); c = mix(flat('#d0660e', W, H), flat('#e88a22', W, H), .5 + .28 * f + .2 * noise(W, H, 40, 40, 95)); c = mix(c, flat('#a84c0c', W, H), (1 - g ** .5) * .75); c = mix(c, flat('#efb060', W, H), dots(W, H, 340, .5, 1.6, 96) * .35); c = mix(c, flat('#9a7a48', W, H), ss(1.6, 2.6, frac(W, H, 18, 12, 97)) * .55); c = mix(c, flat('#8a7a3a', W, H), ss(.93, 1, v) * .7); return c
def melon():
    u, v = UV(); n = noise(W, H, 7, 12, 98) * .55 + noise(W, H, 3, 6, 99) * .35 + noise(W, H, 18, 40, 100) * .5; e = sin(v * pi) ** .4; s = np.abs(((u * 11 + .16 * n) % 1) - .5) * 2; c = mix(flat('#6f9a48', W, H), flat('#93b566', W, H), .5 + .3 * noise(W, H, 20, 20, 101)); dk = ss(.42 - .1 * n, .62 - .1 * n, s); c = mix(c, flat('#1b3d18', W, H), dk * .93 * ss(.0, .1, sin(v * pi))); c = mix(c, flat('#24451c', W, H), ss(1.1, 1.7, noise(W, H, 2.2, 3.5, 102)) * .5); sp = np.exp(-(((u - .52) / .13) ** 2 + ((v - .5) / .28) ** 2)); return mix(c, flat('#d9c88a', W, H), ss(.45, .75, sp + .06 * n) * .8)
@layer
def pumpkin_melon(): return halves(pumpkin(), melon())
@layer
def pineapple():
    w, h = 512, 512; u, v = UV(w, h); t = v / .6; nd = 8; a, b = u * nd * 2 + t * nd * 1.375, u * nd * 2 - t * nd * 1.375; k = cos(a * pi) * cos(b * pi); fa, fb = np.abs((a + .5) % 1 - .5) * 2, np.abs((b + .5) % 1 - .5) * 2; hi = ss(.12, .75, np.abs(k)); ia, ib = np.floor(a + .5).astype(int), np.floor(b + .5).astype(int); g = np.random.default_rng(110).random((64, 64)); q = g[ia % 64, ib % 64]
    eye = np.maximum(np.abs(((a + .5) % 1) - .5), np.abs(((b + .5) % 1) - .5)) * 2; c = mix(flat('#b8842a', w, h), flat('#c9a23c', w, h), q); c = mix(c, flat('#6f7a2e', w, h), ss(.35, .9, q * .6 + ss(.1, .9, t) * .5)); c = mix(c, flat('#4a3218', w, h), ss(.72, 1., eye)); c = mix(c, flat('#d9b878', w, h), ss(.42, .1, eye) * .45); fl = ((a + b) / 2 % 1); c = mix(c, flat('#8a6234', w, h), ss(.25, .08, eye) * .8); c = c * (1 + .1 * noise(w, h, 2, 2, 111))[..., None]
    t2 = (v - .62) / .37; s = noise(w, h, 5, 60, 112); l = mix(flat('#4f6f4a', w, h), flat('#86a077', w, h), .45 + .28 * s + .3 * np.abs(u - .5)); l = mix(l, flat('#c8cfae', w, h), ss(.44, .49, np.abs(u - .5)) * .8); l = mix(l, flat('#a89058', w, h), ss(.88, 1., t2) * .8); l = mix(l, flat('#dcdcb8', w, h), ss(.16, 0, t2) * .6); return np.where((v > .61)[..., None], l, c)
@layer
def grape_straw():
    u, v = UV(); n = noise(W, H, 30, 26, 115); c = mix(flat('#4a1026', W, H), flat('#8a2a44', W, H), .5 + .3 * n); c = mix(c, flat('#a39ab4', W, H), ss(-.4, 1.6, frac(W, H, 26, 20, 116)) * .42); c = mix(c, flat('#5a4a30', W, H), ss(.95, .99, v)); c = mix(c, flat('#c8a878', W, H), dots(W, H, 90, .4, .9, 117) * .3)
    g = [];
    for j in range(11):
        for i in range(17): g.append(((i + .5 * (j % 2)) * W / 17 + np.random.default_rng(j * 31 + i).normal() * 2, (j + .7) * H / 11))
    d, d2, i = cells(W, H, 0, 0, 1, .72, grid=np.array(g)); s = mix(flat('#b81420', W, H), flat('#d5303a', W, H), .5 + .3 * noise(W, H, 30, 24, 118)); s = s * (1 - .35 * ss(6.5, 2.5, d) + .1 * ss(7, 11, d))[..., None]; s = mix(s, flat('#e6c060', W, H), ss(3.1, 1.9, d)); s = mix(s, flat('#eebcb0', W, H), ss(.86, 1., v + .03 * noise(W, H, 10, 5, 119)) * .8); return halves(c, s)
@layer
def meat():
    # strands of mince, lying every which way, packed
    from PIL import ImageFilter
    K = 2; im = Image.new('RGB', (W * K, H * K), (70, 14, 18)); D = ImageDraw.Draw(im); g = np.random.default_rng(121)
    for q in range(3000):
        x, y = g.random() * W * K, g.random() * H * K; a = g.normal() * .28 + (0 if g.random() < .85 else .9); l = 40 + g.random() * 70; r = 6 + g.random() * 2.5; fat = g.random() < .07; base = np.array([214, 158, 146] if fat else [150 + g.random() * 50, 44 + g.random() * 26, 46 + g.random() * 22]) ; bend = g.normal() * .006; pts = [(x + math.cos(a + bend * t) * t, y + math.sin(a + bend * t) * t) for t in np.linspace(-l / 2, l / 2, 7)]
        for w_, k in ((r * 2.0, .6), (r * 1.6, .88), (r * .8, 1.05)):
            col = tuple(int(min(255, v * k)) for v in base)
            for ox in (-W * K, 0, W * K): D.line([(px + ox, py - (r * .25 if k > 1 else 0)) for px, py in pts], fill=col, width=int(w_), joint='curve')
    c = np.asarray(im.resize((W, H), Image.LANCZOS), float) / 255; c = c * (1 + .05 * noise(W, H, 1, 1, 123))[..., None]
    n = noise(W, H, 60, 6, 125) * .5 + noise(W, H, 40, 2, 126) * .5; k = mix(flat('#d69a86', W, H), flat('#ecc0ae', W, H), .5 + .28 * n); k = mix(k, flat('#f3dccf', W, H), ss(1.2, 2.4, noise(W, H, 50, 1.4, 127)) * .7); k = mix(k, flat('#c47c72', W, H), ss(.8, 2.4, noise(W, H, 26, 16, 128)) * .45); return halves(c, k)
# ---------- leaves ----------
S = 256
def draw(polys, w=S, h=S, k=4, soft=0):
    im = Image.new('L', (w * k, h * k), 0); D = ImageDraw.Draw(im)
    for p in polys: D.polygon([(float(x) * w * k, float(y) * h * k) for x, y in p], fill=255)
    a = np.asarray(im.resize((w, h), Image.BOX), float) / 255; return a
def lines(segs, w=S, h=S, k=4):
    im = Image.new('L', (w * k, h * k), 0); D = ImageDraw.Draw(im)
    for p, wd in segs: D.line([(float(x) * w * k, float(y) * h * k) for x, y in p], fill=255, width=max(1, int(wd * k)), joint='curve')
    return np.asarray(im.resize((w, h), Image.BOX), float) / 255
def outline(base, tip, width, prof, teeth=0, amp=0, n=60, bend=0):
    """leaflet from base to tip: prof(t) half width 0..1"""
    base, tip = np.array(base, float), np.array(tip, float); d = tip - base; l = np.hypot(*d); d = d / l; q = np.array([-d[1], d[0]]); t = np.linspace(0, 1, n); w = np.array([prof(a) for a in t]) * width; z = 1 + amp * (np.abs((t * teeth) % 1 - .2) - .4) if teeth else 1; c = base + np.outer(t * l, d) + np.outer(np.sin(t * pi) * bend, q); return np.vstack([c + np.outer(w * z, q), (c - np.outer(w * z, q))[::-1]]), c
ovate = lambda t: (np.sin(np.pi * min(t, 1) ** .62)) ** .85 * (1 - .15 * t)
def leafcol(w, h, dk, lt, seed, vein, vc, k=.5): c = mix(flat(dk, w, h), flat(lt, w, h), .45 + .25 * frac(w, h, 22, 22, seed) + .1 * noise(w, h, 2, 2, seed + 5)); sh = gaussian_filter(vein, 2.2); c = c * (1 - .22 * np.clip(sh - vein, 0, 1))[..., None]; return mix(c, flat(vc, w, h), np.clip(vein, 0, 1) * k)
def cell(rgb, a, t=.0): return np.dstack([rgb, a])
def sidev(b, tip, n, ln, ang, wd, t0=.12, t1=.88, prof=None, width=.4):
    b, tip = np.array(b, float), np.array(tip, float); d = tip - b; l = np.hypot(*d); d /= l; q = np.array([-d[1], d[0]]); S_ = [([b, tip], wd * 1.6)]
    for i in range(n):
        t = t0 + (t1 - t0) * i / (n - 1); p = b + d * l * t; r = (prof(min(t + .14, .99)) if prof else 1) * width * ln
        for s in (1, -1): e = p + (q * s * cos(ang) + d * sin(ang)) * r; m = (p + e) / 2 + d * r * .06; S_.append(([p, m, e], wd * .7))
    return S_
def tomleaf():
    P, V_ = [], []; b, t = (.5, .0), (.5, .97); P.append([(.492, 0), (.508, 0), (.505, .7), (.495, .7)]); V_.append(([b, (.5, .75)], 2.2))
    L_ = [(.5, .62, .5, .985, .15)] + [(.5, y, .5 + s * r, y + u, w) for y, r, u, w in ((.62, .4, .19, .115), (.4, .46, .15, .125), (.2, .4, .1, .1)) for s in (1, -1)] + [(.5, y, .5 + s * r, y + u, w) for y, r, u, w in ((.52, .13, .05, .045), (.3, .13, .04, .045)) for s in (1, -1)]
    for x0, y0, x1, y1, w in L_:
        lob = lambda q: ovate(q) * (1 - .34 * np.abs(np.sin(q * pi * 3.4)) ** 6); o, c = outline((x0 + (x1 - x0) * .1, y0 + (y1 - y0) * .1), (x1, y1), w, lob, 7, .5, 80, .0); P.append(np.clip(o, .004, .996)); V_ += sidev((x0, y0), (x1 * .96 + x0 * .04, y1 * .96 + y0 * .04), 5, .85, .75, 1.1, prof=lob, width=w)
    a = draw(P); return cell(leafcol(S, S, '#2c5a1e', '#56872e', 130, lines(V_), '#9fbf6a'), a)
def beanleaf():
    prof = lambda t: np.sin(pi * min(1, t ** .5 * 1.0)) ** .7 * (1.05 - .3 * t) if t > .02 else .25; o, c = outline((.5, .02), (.5, .985), .47, prof, 0, 0, 90); v = sidev((.5, 0), (.5, .97), 7, .95, .62, 1.5, .06, .8, prof, .47); return cell(leafcol(S, S, '#2f6420', '#64963a', 135, lines(v), '#a9c67c'), draw([o]))
def squashleaf():
    a = np.linspace(-pi * .93, pi * .93, 220); r = .47 * (1 - .2 * np.abs(np.sin(a * 1.62)) ** 5) * (1 - .07 * np.abs(((a * 9.5) % 1) - .5) * 2); c = np.array([.5, .46]); o = np.stack([c[0] + r * np.sin(a) * 1.03, c[1] + r * np.cos(a) * 1.1], 1); o = np.vstack([o, [[.5, .3]]]); V_ = []
    for q in (-2.25, -1.25, -.6, 0, .6, 1.25, 2.25): d = np.array([sin(q), cos(q)]); e = c - [0, .14] + d * (.5 if abs(q) < 2 else .36); b = c - [0, .14]; V_.append(([b, e], 2.6)); q_ = np.array([-d[1], d[0]]); V_ += [([b + (e - b) * t, b + (e - b) * t + (d * .6 + q_ * s * .8) * .12], 1.2) for t in (.35, .5, .65, .8) for s in (1, -1)]
    V_.append(([(.5, 0), c - [0, .14]], 4)); v = lines(V_); g = leafcol(S, S, '#2f5f22', '#5a8a34', 140, v, '#a8c47a'); sil = ss(.25, .9, gaussian_filter(v, 5) * 3.4 + .25 * noise(S, S, 6, 6, 141) - .1); g = mix(g, flat('#a3b79a', S, S), sil * .38 * (1 - v)); return cell(g, np.maximum(draw([np.clip(o, .004, .996)]), draw([[(.485, 0), (.515, 0), (.515, .34), (.485, .34)]])))
def basilleaf():
    o, c = outline((.5, .02), (.5, .985), .43, lambda t: np.sin(pi * t ** .72) ** .72, 0, 0, 90); v = lines(sidev((.5, 0), (.5, .95), 6, .95, .6, 1.6, .08, .8, lambda t: np.sin(pi * t ** .72) ** .72, .43)); pk = gaussian_filter(v, 6); c = leafcol(S, S, '#2f6b1c', '#6aa336', 145, v, '#b4d47e'); c = c * (1.12 - 1.1 * pk)[..., None]; return cell(c, draw([o]))
@layer
def leafA(): return np.vstack([np.hstack([tomleaf(), beanleaf()]), np.hstack([squashleaf(), basilleaf()])])
def carrotfrond():
    P, V_ = [], []
    def fr(b, d, l, w, lev):
        d = d / np.hypot(*d); q = np.array([-d[1], d[0]]); e = b + d * l; V_.append(([b, e], w))
        if lev == 0: P.append(outline(b, e, max(l * .13, .0075), ovate, 0, 0, 14)[0]); return
        n = 6 if lev == 2 else 4
        for i in range(n):
            t = (.22 if lev == 2 else .1) + (.78 if lev == 2 else .85) * i / n
            for s in (1, -1): fr(b + d * l * t, d * .5 + q * s * .85, l * (.46 if lev == 2 else .42) * (1.15 - .85 * t), w * .5, lev - 1)
        fr(e - d * l * .12, d, l * .16, w * .5, 0)
    fr(np.array([.5, .0]), np.array([0, 1.]), .93, 3.6, 2); v = lines(V_); a = np.maximum(draw([np.clip(p, .002, .998) for p in P]), (v > .3) * 1.); return cell(leafcol(S, S, '#3a6e22', '#6fa03c', 150, v, '#8fb35a', .4), a)
def radishleaf():
    prof = lambda t: float(np.interp(t, [0, .1, .14, .22, .27, .36, .42, .55, .7, .85, .95, 1], [.03, .03, .16, .2, .1, .3, .24, .72, 1., .86, .5, .05])); o, c = outline((.5, 0), (.5, .985), .4, prof, 15, .16, 200); v = lines(sidev((.5, 0), (.5, .95), 9, .85, .5, 1.8, .16, .9, prof, .4)); g = leafcol(S, S, '#3a6e24', '#75a240', 155, v, '#c4d69a'); u, vv = UV(S, S); g = mix(g, flat('#c86a7a', S, S), ss(.3, .0, vv) * ss(.05, .01, np.abs(u - .5)) * .8); return cell(g, np.maximum(draw([np.clip(o, .004, .996)]), draw([[(.482, 0), (.518, 0), (.505, .9), (.495, .9)]])))
def looseleaf(red=False):
    u, v = UV(S, S); x = (u - .5) * 2; an = np.arctan2(x, v - .02); o, c = outline((.5, 0), (.5, .985), .47, lambda t: float((.24 + .76 * ss(0, .55, t)) * np.sqrt(max(0, 1 - max(0, (t - .55) / .45) ** 2.4)) * (1 - (.42 * abs(math.sin(t * pi * 4.2)) ** 3 if red else 0))), 23 if not red else 9, .12, 240); ve = []
    for a in np.linspace(-.8, .8, 9): e = np.array([.5 + .5 * sin(a) * .95, .08 + .9 * cos(a)]); m = np.array([.5 + .12 * sin(a), .42]); ve.append(([(.5, 0), m, e], 2.2 if abs(a) < .1 else 1.4))
    vn = lines(ve); g = leafcol(S, S, '#6f9e30' if not red else '#4c6a2a', '#a8cc58' if not red else '#7d8f3c', 160, vn, '#dbe8b4', .6)
    if red: g = mix(g, flat('#5a1f2a', S, S), ss(.35, .85, v + .3 * np.abs(x) + .1 * noise(S, S, 14, 14, 161)) * .85)
    g = mix(g, flat('#eef0d0', S, S), ss(.35, 0, v) * ss(.24, .05, np.abs(x)) * .8); return cell(g, draw([np.clip(o, .004, .996)]))
@layer
def leafB(): return np.vstack([np.hstack([carrotfrond(), radishleaf()]), np.hstack([looseleaf(), looseleaf(True)])])
@layer
def leafC():
    o = np.zeros((512, 512, 4)); k = ('#5f8a34', '#5f4527', '#a9bd72', '#b8a060', '#c9b78e', '#33241a', '#b01f4a', '#e6b428')
    for i, c in enumerate(k): o[:36, i * 64:(i + 1) * 64, :3] = C(c) * (1 + .13 * noise(64, 36, 2, 5, 170 + i) + .06 * noise(64, 36, 1, 1, 180 + i))[..., None]; o[:36, i * 64:(i + 1) * 64, 3] = 1
    def strip(x0, x1, y0, y1, f): w, h = x1 - x0, y1 - y0; u, v = UV(w, h); o[y0:y1, x0:x1] = f(u, v, w, h)
    def blade(u, v, w, h): x = np.abs(u - .5) * 2; s = noise(w, h, .8, 60, 190); c = mix(flat('#3f7a26', w, h), flat('#74a544', w, h), .5 + .25 * s); c = mix(c, flat('#c4d69a', w, h), ss(.12, .03, x)); c = mix(c, flat('#a89a50', w, h), ss(.9, 1, v)); return cell(c, (x < np.minimum(.96, 1.15 * (1 - v) ** .55)) * (x < .55 + v * 4) * 1.)
    def onb(u, v, w, h): x = np.abs(u - .5) * 2; c = mix(flat('#4a7a3a', w, h), flat('#86ab66', w, h), .5 + .25 * noise(w, h, 1, 50, 192)); return cell(c, (x < np.minimum(.9, 1.2 * (1 - v) ** .5)) * 1.)
    def petal(u, v, w, h): x = np.abs(u - .5) * 2; s = noise(w, h, 2.5, 50, 194); c = mix(flat('#e8a010', w, h), flat('#fbd030', w, h), .3 + .5 * v + .22 * s); return cell(c, (x < .92 * np.sin(pi * np.clip(v * .86 + .13, 0, 1)) ** .7) * 1.)
    strip(0, 128, 38, 256, blade); strip(128, 256, 38, 256, onb); strip(256, 512, 38, 256, petal)
    def face(u, v, w, h):
        x, y = u - .5, v - .5; r = np.hypot(x, y); a = np.arctan2(y, x); n = 900; i = np.arange(n) + .5; rr = np.sqrt(i / n) * .24; th = i * 2.39996; P = np.stack([(.5 + rr * np.cos(th)) * w, (.5 + rr * np.sin(th)) * h], 1); t = cKDTree(P); d, j = t.query(np.stack([u * w, v * h], -1).reshape(-1, 2)); d = d.reshape(h, w); c = mix(flat('#2e1a0c', w, h), flat('#8a5a1e', w, h), ss(2., .4, d)); c = mix(c, flat('#c88a1e', w, h), ss(.17, .24, r) * ss(1.8, .3, d)); c = mix(c, flat('#5f6a24', w, h), ss(.08, .02, r) * .6); g = np.zeros((h, w)); pc = flat('#f0b41a', w, h)
        for q in range(2):
            m = 17; p = (a / tau * m + q * .5) % 1; e = np.abs(p - .5) * 2; ln = .47 - .03 * q; tt = np.clip((r - .2) / (ln - .2), 0, 1); on = (e < .95 * np.sin(pi * np.clip(tt * .8 + .16, 0, 1)) ** .8) & (r < ln) & (r > .15); cc = mix(flat('#e39a10', w, h), flat('#fbd236', w, h), tt - .25 * e * (q == 0) - .3 * (q == 0)); cc = cc * (1 - .1 * ss(.12, .0, e))[..., None]; pc = np.where((on & ((g < 1) | (q == 1)))[..., None], cc, pc); g = np.maximum(g, on)
        c = np.where((r > .245)[..., None], pc, c); return cell(c, np.maximum(g, r < .25))
    strip(0, 256, 256, 512, face)
    def strawl(u, v, w, h): pr = lambda t: np.sin(pi * t ** .8) ** .62; ol, c = outline((.5, .02), (.5, .98), .46, pr, 9, .3, 160); K = 4; im = Image.new('L', (w * K, h * K), 0); ImageDraw.Draw(im).polygon([(x * w * K, y * h * K) for x, y in ol], fill=255); a = np.asarray(im.resize((w, h), Image.BOX), float) / 255; vv = lines(sidev((.5, 0), (.5, .96), 8, .95, .75, 1.5, .06, .85, pr, .46), w, h); return cell(leafcol(w, h, '#2c5f26', '#5a9040', 196, vv, '#a4c484'), a)
    strip(256, 384, 256, 512, strawl)
    def bloss(u, v, w, h): x, y = (u - .5) * 2, (v - .5) * 2; r = np.hypot(x, y); a = np.arctan2(y, x); e = .55 + .42 * np.abs(cos(a * 2.5)) ** .7; c = mix(flat('#e88a10', w, h), flat('#fbc42a', w, h), ss(0, .8, r)); c = mix(c, flat('#c86a08', w, h), ss(.15, .0, np.abs(sin(a * 2.5))) * .4); c = mix(c, flat('#f6e070', w, h), ss(.2, .05, r)); return cell(c, (r < e) * 1.)
    strip(384, 512, 256, 512, bloss); return o
# ---------- stuff ----------
N = 512
def grey(x, k=.12):
    """a detail map: linear mean .5, x with deviation 1 scaled by k (linear)"""
    l = np.clip(.5 * (1 + k * (x - x.mean()) / x.std()), .02, 1); return np.repeat((np.where(l <= .0031308, l * 12.92, 1.055 * l ** (1 / 2.4) - .055))[..., None], 3, 2)
@layer
def cloth():
    y, x = np.mgrid[0:N, 0:N]; p = 8.; wv = sin(x / p * tau + pi * ((y // 4) % 2)) * .5; a = np.where(((x // 4) + (y // 4)) % 2 == 0, cos((x % 4 - 1.5) / 4 * pi) * 1.1, cos((y % 4 - 1.5) / 4 * pi) * .55); th = noise(N, N, .7, 90, 200) * .4 + noise(N, N, 90, .7, 201) * .4; return grey(a * 2.2 + th * .7 + noise(N, N, .7, .7, 202) * .35 + noise(N, N, 60, 60, 203) * .07, .15)
@layer
def fleece():
    n = 0
    for i in range(6): a = i * pi / 6; r = np.random.default_rng(210 + i).normal(size=(N, N)); r = np.roll(r, i * 37, 0); y, x = np.mgrid[-8:9, -8:9]; k = np.exp(-((x * cos(a) + y * sin(a)) / 5) ** 2 - ((-x * sin(a) + y * cos(a)) / .8) ** 2); n = n + np.maximum(0, np.real(np.fft.ifft2(np.fft.fft2(r) * np.fft.fft2(k, (N, N))))) ** 1.5 / k.sum()
    n = (n - n.mean()) / n.std(); return grey(n * .8 + noise(N, N, 5, 5, 220) * .9 + noise(N, N, 16, 16, 221) * .35, .13)
@layer
def card():
    y, x = np.mgrid[0:N, 0:N]; c = mix(flat('#a87c4c', N, N), flat('#bd9362', N, N), .5 + .1 * frac(N, N, 60, 60, 225) + .05 * noise(N, N, 7, 1, 226) + .05 * noise(N, N, 1.5, 1.5, 224)); c = c * (1 + .012 * sin(y / N * tau * 64))[..., None]; c = mix(c, flat('#7a5630', N, N), ss(2.2, 3.4, noise(N, N, 2, .8, 227)) * .4); c = mix(c, flat('#d9b688', N, N), ss(2.1, 3.2, noise(N, N, 3, .8, 228)) * .5); return c * (1 + .025 * noise(N, N, .7, .7, 229))[..., None]
@layer
def wood():
    y, x = np.mgrid[0:N, 0:N]; w1 = noise(N, N, 120, 14, 230) * 5 + noise(N, N, 60, 6, 231) * 1.6; g = np.random.default_rng(232); yy = y + w1; kn = np.zeros((N, N));
    for cx, cy, r in ((130, 150, 9), (390, 350, 12), (300, 60, 5)):
        dx = (x - cx + N / 2) % N - N / 2; dy = (y - cy + N / 2) % N - N / 2; d = np.hypot(dx * .55, dy); yy = yy + np.sign(dy) * r * 1.5 * np.exp(-(d / (r * 2.4)) ** 2) * -1; kn = np.maximum(kn, ss(r * 1.05, r * .75, d) * (.75 + .25 * sin(d * 1.6)))
    ph = yy / N * 26; r = (ph % 1); late = ss(.35, .95, r) * ss(1., .97, r); c = mix(flat('#d6ae78', N, N), flat('#ad7a42', N, N), late * .75); c = c * (1 + .05 * noise(N, N, 40, .8, 233) + .05 * noise(N, N, 90, 30, 234))[..., None]; c = mix(c, flat('#8a5a2c', N, N), ss(1.7, 3, noise(N, N, 22, .7, 235)) * .5); return mix(c, flat('#5c3418', N, N), kn * .9)
@layer
def woodend():
    y, x = np.mgrid[0:N, 0:N]; dx, dy = x - 256 + noise(N, N, 40, 40, 240) * 5, y - 256 + noise(N, N, 40, 40, 241) * 5; d = np.hypot(dx, dy * 1.08); a = np.arctan2(dy, dx); r = (d / 15) % 1; c = mix(flat('#dcb884', N, N), flat('#a9753f', N, N), ss(.45, .95, r) * ss(1., .97, r) * .8); c = c * (1 + .05 * noise(N, N, 1, 1, 242))[..., None]; g = np.random.default_rng(243); cr = np.zeros((N, N))
    for _ in range(5): q = g.random() * tau - pi; e = np.abs((a - q + pi) % tau - pi) * d; cr = np.maximum(cr, ss(2.2, .6, e) * ss(20, 60, d) * ss(230, 150, d))
    c = mix(c, flat('#5a3a1e', N, N), cr * .8); c = mix(c, flat('#8a5a30', N, N), ss(12, 2, d) * .7); s = ss(.9, 2.2, np.abs(noise(N, N, 1.2, 14, 244))) * .12; return c * (1 - s)[..., None]
@layer
def soil():
    d, d2, i = cells(N, N, 3400, 250); g = np.random.default_rng(251).random((3400, 2)); lum = .6 + .8 * g[i, 0]; c = flat('#33221a', N, N) * lum[..., None]; c = mix(c, flat('#5f4430', N, N), ss(.55, 1, g[i, 0]) * ss(5, 1, d) * .7); c = c * (1 - .62 * ss(2.2, .1, d2 - d))[..., None]; c = c * (1 + .16 * noise(N, N, .8, .8, 252) + .18 * noise(N, N, 26, 26, 253))[..., None]; p = dots(N, N, 70, 1., 3.4, 254); c = mix(c, flat('#cfc8b8', N, N), p * .85); f = ss(2.4, 3.2, noise(N, N, 9, .9, 255)) + ss(2.4, 3.2, noise(N, N, .9, 9, 256)); return mix(c, flat('#8a6a44', N, N), f * .8)
@layer
def bark():
    y, x = np.mgrid[0:N, 0:N]; X = x + noise(N, N, 14, 14, 260) * 7; Y = y + noise(N, N, 20, 10, 261) * 6; g = np.random.default_rng(262); d, d2, i = cells(N, N, 240, 263, .34, 1.); e = map_coordinates(d2 - d, [Y % N, X % N], order=1, mode='wrap'); k = map_coordinates(g.random(240)[i], [Y % N, X % N], order=0, mode='wrap'); c = mix(flat('#5c4a3a', N, N), flat('#8a7460', N, N), k); c = c * (.62 + .45 * ss(0, 9, e))[..., None]; c = mix(c, flat('#241a12', N, N), ss(3.4, .4, e) * .9); c = c * (1 + .13 * frac(N, N, 10, 2.4, 264))[..., None]; return mix(c, flat('#93a070', N, N), ss(1.4, 2.6, frac(N, N, 24, 20, 265)) * .35)
@layer
def grain():
    d, d2, i = cells(N, N, 9000, 270); g = np.random.default_rng(271).random(9000); return grey(g[i] * 2.2 + 2.2 * ss(0, 1.8, d2 - d) + .4 * noise(N, N, 1, 1, 272) + .3 * noise(N, N, 40, 40, 273), .2)
@layer
def rope():
    y, x = np.mgrid[0:N, 0:N]; a = (x / N * 6 + y / N * 6); s = np.abs((a % 1) - .5) * 2; f = noise(N, N, 1.2, 1.2, 280); b = sin((x / N * 48 - y / N * 24) * tau) * .35; return grey(-2.6 * ss(.55, 1, s) + b * 1.2 + f * .35, .3)
@layer
def paper():
    y, x = np.mgrid[0:N, 0:N]; a, b = (x + y) / N * 10, (x - y) / N * 10; q = np.minimum(np.abs(a % 1 - .5), np.abs(b % 1 - .5)) * 2; e = ss(.86, 1., 1 - np.minimum(1 - np.abs(a % 1 - .5) * 2, 1 - np.abs(b % 1 - .5) * 2) * 1.); return grey(-1.7 * e + .5 * noise(N, N, .8, .8, 290) + .3 * noise(N, N, 8, 8, 291), .075)
@layer
def mesh():
    y, x = np.mgrid[0:N, 0:N]; p = 16; a, b = (x % p) - 7.5, (y % p) - 7.5; wx, wy = np.abs(a) < 2.6, np.abs(b) < 2.6; over = ((x // p) + (y // p)) % 2 == 0; sh = np.where(wx & (over | ~wy), 1 - (a / 3.4) ** 2 * .8, 1 - (b / 3.4) ** 2 * .8); c = flat('#c4c8cc', N, N) * (.35 + .65 * sh)[..., None]; return np.dstack([c, (wx | wy) * 1.])
@layer
def fur():
    """plush: short tufts lying one way"""
    n = 0
    for i, (a, l, wd) in enumerate(((1.35, 5, 1.5), (1.95, 4, 1.4), (.8, 4, 1.4), (2.6, 4, 1.4))): r = np.random.default_rng(310 + i).normal(size=(N, N)); y, x = np.mgrid[-14:15, -14:15]; k = np.exp(-((x * cos(a) + y * sin(a)) / l) ** 2 - ((-x * sin(a) + y * cos(a)) / wd) ** 2) * (1 + .7 * np.tanh((x * cos(a) + y * sin(a)) / 4)); n = n + np.maximum(0, np.real(np.fft.ifft2(np.fft.fft2(r) * np.fft.fft2(k, (N, N))))) ** 1.3 / k.sum()
    n = (n - n.mean()) / n.std(); return grey(n * .9 + noise(N, N, 7, 7, 320) * .35 + noise(N, N, 34, 34, 321) * .15, .17)
@layer
def metal():
    """eight bands of 64 rows, colour itself: brass, copper, galvanised, brushed steel, rust, cast iron, blued steel, foil"""
    out = np.zeros((N, N, 3)); C8 = ('#c39a4a', '#b8693c', '#a9aeb0', '#b9babb', '#6e3a1e', '#2c2b2a', '#39424e', '#d4d6d8')
    for i, c in enumerate(C8): h = 64; s = noise(N, h, 60, .8, 330 + i); b = noise(N, h, 14, 9, 340 + i); k = (.05, .06, .1, .05, .22, .14, .07, .04)[i]; q = C(c) * (1 + k * s * .6 + k * b)[..., None]; q = mix(q, flat('#4a2f1c' if i < 2 else '#3a3634', N, h), ss(1.6, 2.8, noise(N, h, 5, 4, 350 + i)) * (.5 if i in (0, 1, 4) else .2)); out[i * h:(i + 1) * h] = q
    return out
if __name__ == '__main__':
    want = sys.argv[1:]
    for i, n in enumerate(LAYERS):
        if want and n not in want: continue
        a = L[n](); a = np.dstack([a, np.ones(a.shape[:2])]) if a.shape[2] == 3 else a; b = (np.clip(a, 0, 1) * 255 + .5).astype(np.uint8); assert b.shape == (512, 512, 4), (n, b.shape)
        if (b[..., 3] < 250).any():  # colour runs on past the cut edge
            m = b[..., 3] > 128; _, (iy, ix) = distance_transform_edt(~m, return_indices=True); d = distance_transform_edt(~m); near = (d < 14) & ~m; b[near, :3] = b[iy[near], ix[near], :3]
        Image.fromarray(b[::-1]).save(f'{OUT}{i:02d}_{n}.png'); b.tofile(f'{OUT}{i:02d}_{n}.rgba'); print(i, n)
