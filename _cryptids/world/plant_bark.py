"""Bark for the trees, side by side: 0 maple and ash (long ridges that part and join), 1 oak (deep, broken across), 2 paper birch, 3 spruce (scales).   python3 plant_bark.py OUTDIR
plantbark.jpg color, plantbarkn.jpg lean of the surface (half the size). A picture is .62 m around and 1.24 m up, and fits to itself on all sides"""
import sys, pathlib, numpy as np, cv2
OUT = pathlib.Path(sys.argv[1]); W, H = 512, 1024
def noise(seed, cx, cy, soft=2.2):
    """cx, cy: how many blobs across and up"""
    r = np.random.default_rng(seed); f = np.fft.fft2(r.standard_normal((H, W))); fx, fy = np.fft.fftfreq(W)[None] * W, np.fft.fftfreq(H)[:, None] * H; k = np.sqrt((fx / cx) ** 2 + (fy / cy) ** 2); q = np.real(np.fft.ifft2(f * np.where(k > 0, np.exp(-(np.log(np.maximum(k, 1e-6)) ** 2) * soft), 0))); return q / q.std()
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); mix = lambda a, b, t: np.asarray(a) * (1 - t[..., None]) + np.asarray(b) * t[..., None]
def wrap(im, dx, dy): X, Y = np.meshgrid(np.arange(W, dtype=np.float32), np.arange(H, dtype=np.float32)); p = cv2.copyMakeBorder(im.astype(np.float32), 64, 64, 64, 64, cv2.BORDER_WRAP); return cv2.remap(p, (X + 64 + dx).astype(np.float32), (Y + 64 + dy).astype(np.float32), cv2.INTER_LINEAR)
def blur(a, s): n = int(s * 3) + 1; p = cv2.copyMakeBorder(a.astype(np.float32), n, n, n, n, cv2.BORDER_WRAP); return cv2.GaussianBlur(p, (0, 0), s)[n:-n, n:-n]
def finish(h, c, deep):
    """h in millimeters"""
    mm = 620 / W; occ = np.zeros((H, W), np.float32)
    for s in (2.5, 7, 18): occ += np.clip((blur(h, s) - h) / (s * mm * 1.1), 0, 1.5)
    ao = np.exp(-occ * deep); gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) / (2 * mm); gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) / (2 * mm); n = 1 / np.sqrt(1 + gx * gx + gy * gy); return c * ao[..., None], np.dstack([-gx * n, gy * n])
def ridged(seed, cx, cy, depth, light, dark, across, fine):
    """long ridges that part and join: three fields of furrows, the wide ones deep, the narrow ones shallow, none of them a thin black line"""
    dx, dy = noise(seed + 1, 5, 4) * 6 + noise(seed + 2, 14, 9) * 3, noise(seed + 2, 6, 5) * 9; f = lambda k, m, w: 1 - np.exp(-(wrap(noise(seed + k, cx * m, cy * m ** .7, 2.4), dx, dy) / w) ** 2); a, b, c_ = f(0, 1., .50), f(3, 1.9, .40), f(12, 3.4, .36); furrow = a * (.45 + .55 * b) * (.70 + .30 * c_); cr = noise(seed + 4, cx * 1.5, cy * across, 2.6); furrow *= 1 - .45 * (across > 5) * np.exp(-(cr / .20) ** 2) * sm(.3, .8, furrow); fib = noise(seed + 5, 90, 16, 1.) * .5 + noise(seed + 6, 40, 50, 1.) * .5; h = furrow * depth * (1 + .16 * noise(seed + 7, 9, 6)) + fib * fine; t = np.clip(sm(.02, .92, furrow) * .86 + .10 + fib * .06, 0, 1); c = mix(dark, light, t) * (1 + .12 * noise(seed + 8, 6, 5) + .12 * fib + .07 * noise(seed + 10, 30, 12, 1.4))[..., None]; li = sm(.95, 1.5, noise(seed + 9, 16, 26, 1.2)) * sm(.5, .9, furrow); c = mix(c, (.21, .225, .17), li * .55); return finish(h, c, .50)
def birch(seed):
    h = noise(seed, 20, 30) * .25 + noise(seed + 1, 7, 40, 1.6) * .35; c = np.tile([.52, .495, .45], (H, W, 1)) * (1 + .05 * noise(seed + 2, 4, 9) + .045 * noise(seed + 3, 8, 70, 1.2))[..., None]; c = mix(c, (.45, .34, .25), sm(.9, 2.2, noise(seed + 4, 3, 14)) * .55); r = np.random.default_rng(seed); m = np.zeros((H, W), np.float32)
    for i in range(210): x, y, l = r.uniform(0, W), r.uniform(0, H), r.uniform(6, 46) * r.uniform(.4, 1); [cv2.ellipse(m, (int(x + dx) * 8, int(y) * 8), (int(l * 8), int(r.uniform(1., 2.3) * 8)), r.normal(0, 2), 0, 360, float(r.uniform(.45, .95)), -1, cv2.LINE_AA, 3) for dx in (-W, 0, W)]
    k = np.zeros((H, W), np.float32)
    for i in range(5):                               # old branch scars: dark, pointed upward
        x, y, s = r.uniform(0, W), r.uniform(130, H - 90), r.uniform(26, 58); q = np.array([(-1.25, .30), (-.7, -.05), (-.25, -.55), (0, -.95), (.25, -.55), (.7, -.05), (1.25, .30), (.5, .22), (0, .38), (-.5, .22)]) * s * r.uniform(.8, 1.2, (10, 1)); [cv2.fillPoly(k, [((q + [x + dx, y]) * 8).astype(np.int32)], 1., cv2.LINE_AA, 3) for dx in (-W, 0, W)]
    k = wrap(blur(k, 2.2), noise(seed + 6, 40, 40) * 3, noise(seed + 7, 40, 40) * 4); c = mix(c, (.022, .019, .017), np.clip(np.maximum(m * .82, sm(.25, .7, k)), 0, 1)); peel = sm(1.35, 1.6, noise(seed + 8, 3, 11, 2.4)); e = np.clip(peel - np.roll(peel, 5, 0), 0, 1); c = mix(c, (.33, .20, .12), peel * .35); c = mix(c, (.06, .04, .03), blur(e, 1.2) * .8); return finish(h + peel * 1.1 - m * .5 - sm(.25, .7, k) * 1.5, c, .5)
def scales(seed):
    r = np.random.default_rng(seed); n = 330; P = np.stack([r.uniform(0, W, n), r.uniform(0, H, n)], 1); X, Y = np.meshgrid(np.arange(W), np.arange(H)); X = X + noise(seed + 1, 14, 20) * 5; Y = Y + noise(seed + 2, 14, 20) * 6; d1, d2, who = np.full((H, W), 1e9), np.full((H, W), 1e9), np.zeros((H, W), int)
    for i, (px, py) in enumerate(P): dx = np.abs(X - px); dx = np.minimum(dx, W - dx); dy = np.abs(Y - py); dy = np.minimum(dy, H - dy); d = np.sqrt(dx ** 2 + (dy * .72) ** 2); c = d < d1; d2 = np.where(c, d1, np.minimum(d2, d)); who = np.where(c, i, who); d1 = np.where(c, d, d1)
    e = sm(0, 9, d2 - d1); up = r.uniform(.4, 1, n)[who]; ly = ((Y - P[who, 1] + H / 2) % H - H / 2) / 26; h = e * 4.5 * up * (1 + .25 * np.clip(ly, -1, 1)) + noise(seed + 3, 60, 70, 1.) * .35; tone = r.uniform(.75, 1.2, n)[who]; hue = r.uniform(0, 1, n)[who]; c = mix((.120, .098, .080), (.150, .098, .070), hue) * (tone * (.35 + .65 * e) * (1 + .07 * noise(seed + 4, 50, 60, 1.)))[..., None]; return finish(h, c, .9)
if __name__ == '__main__':
    L = [ridged(1, 11, 3.2, 8, (.150, .132, .110), (.046, .037, .029), 3, .45), ridged(21, 8.5, 3.0, 13, (.128, .110, .089), (.036, .028, .021), 9, .55), birch(41), scales(61)]
    enc = lambda x: np.where(x < .0031308, x * 12.92, 1.055 * np.maximum(x, 1e-9) ** (1 / 2.4) - .055); c = (np.hstack([enc(np.clip(l[0], 0, 1)) for l in L]) * 255 + .5).astype(np.uint8)[..., ::-1]; n = np.hstack([cv2.resize(l[1].astype(np.float32), (W // 2, H // 2), interpolation=cv2.INTER_AREA) for l in L])
    def save(name, im, q): t = OUT / ('.new_' + name); cv2.imwrite(str(t), im, [cv2.IMWRITE_JPEG_QUALITY, q, cv2.IMWRITE_JPEG_SAMPLING_FACTOR, cv2.IMWRITE_JPEG_SAMPLING_FACTOR_444]); t.rename(OUT / name)
    save('plantbark.jpg', c, 87); save('plantbarkn.jpg', (np.dstack([np.zeros(n.shape[:2]) + .5, n[..., 1] * .5 + .5, n[..., 0] * .5 + .5]) * 255).clip(0, 255).astype(np.uint8), 88); print([round(float(l[0].mean()), 3) for l in L], {f.name: f.stat().st_size // 1024 for f in OUT.glob('plantbark*')}); cv2.imwrite('/tmp/plants/bark.jpg', cv2.resize(c, (1600, 800), interpolation=cv2.INTER_AREA))
