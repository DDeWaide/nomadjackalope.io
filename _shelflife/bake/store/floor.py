"""Layer 15: a map of the whole floor.  red: worn and dirty (1 = clean), green: scuffs and dried spills (1 = none), blue: shadow under and beside things. x -30..46, z -31..25, row 0 = z -31 (v = 0 at the TOP here: the shader reads it that way)
   python3 floor.py WORK"""
import sys, os, numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
W = sys.argv[1]; N = 1024; r = np.random.default_rng(3); fy = np.fft.fftfreq(N)[:, None] * N; fx = np.fft.fftfreq(N)[None, :] * N
def noise(lo, hi, b): f = np.hypot(fx, fy); a = np.where((f >= lo) & (f <= hi), 1 / np.maximum(f, .5) ** b, 0); n = np.fft.ifft2(np.fft.fft2(r.standard_normal((N, N))) * a).real; return n / n.std()
def ss(a, b, x): x = np.clip((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x)
ao = nd.zoom(np.fromfile(W + '/floor_ao.bin', np.uint8).reshape(512, 512).astype(np.float32) / 255, 2, order=1, mode='nearest', grid_mode=True) ** .8 if os.path.exists(W + '/floor_ao.bin') else np.ones((N, N), np.float32)
X = lambda x: (x + 30) / 76 * N; Z = lambda z: (z + 31) / 56 * N
# dirt gathers where nobody walks close to things, and is carried in from the door
near = 1 - nd.gaussian_filter(ao, 3); dirt = .10 * ss(-.5, 2, noise(3, 60, .8)) + .55 * ss(.12, .5, near) * (.5 + .5 * ss(-1, 1, noise(20, 300, .4))); path = Image.new('L', (N, N), 0); d = ImageDraw.Draw(path)
for p, w in (([(0, 25), (0, 19), (-9.6, 12), (-9.6, -2), (-9.6, -18), (-24, -18)], 34), ([(0, 19), (9.9, 12), (9.9, -2), (9.9, -18), (27, -18)], 30), ([(-27.6, 12), (-27.6, -18)], 26), ([(-27, -2), (28, -2)], 30), ([(-27, 12), (28, 12)], 34), ([(-9.7, -18), (-9.7, -25), (-26, -25)], 26), ([(10.3, -18), (10.3, -25), (26, -25)], 26), ([(-10, -25), (12, -25)], 22)): d.line([(X(a), Z(b)) for a, b in p], fill=150, width=w, joint='curve')
walk = nd.gaussian_filter(np.asarray(path, np.float32) / 255, 7) * (1 + .3 * noise(8, 200, .6)); dirt += .16 * np.clip(walk, 0, 1)
sp = Image.new('L', (N * 2, N * 2), 0); d = ImageDraw.Draw(sp); rr = np.random.default_rng(9)
for _ in range(150):
    x, z = rr.uniform(-29, 43), rr.uniform(-30, 24); a = rr.uniform(2, 10); v = int(rr.uniform(50, 170))
    for k in range(9): q = rr.uniform(0, 6.28); e = a * rr.uniform(.2, .75); c = (X(x) * 2 + np.cos(q) * a * .6, Z(z) * 2 + np.sin(q) * a * .6); d.ellipse([c[0] - e, c[1] - e, c[0] + e, c[1] + e], fill=v)
for _ in range(420):      # trails of cart wheels, heel marks
    x, z, q = rr.uniform(-29, 43), rr.uniform(-30, 24), rr.uniform(0, 6.28); L = rr.uniform(4, 40); p = [(X(x) * 2, Z(z) * 2)]
    for k in range(6): q += rr.uniform(-.25, .25); p.append((p[-1][0] + np.cos(q) * L / 3, p[-1][1] + np.sin(q) * L / 3))
    d.line(p, fill=int(rr.uniform(20, 90)), width=1)
for lx, lz in ((-3.75, -3.5), (18.75, 3.5), (-18.75, -10.5)):      # where the roof drips: rings of a puddle that came and went
    for k in range(7): e = rr.uniform(8, 26); c = (X(lx) * 2 + rr.uniform(-16, 16), Z(lz) * 2 + rr.uniform(-16, 16)); d.ellipse([c[0] - e, c[1] - e * .8, c[0] + e, c[1] + e * .8], outline=int(rr.uniform(60, 130)), width=2)
spill = nd.gaussian_filter(np.asarray(sp.resize((N, N), Image.BOX), np.float32) / 255, .7)
Image.fromarray((np.stack([1 - np.clip(dirt, 0, 1), 1 - np.clip(spill, 0, 1), ao], -1) * 255).astype(np.uint8)).save(W + '/a_15.png'); Image.fromarray(np.full((N, N, 3), 128, np.uint8)).save(W + '/n_15.png')
