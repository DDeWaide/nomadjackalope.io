"""Draws the Badlands for the front page, straight at its pixel size: the walls on the horizon, two stems of clay with their stones on, and the agate that comes at night.
   python3 walls.py     reads ground.npz (made by ground.py), writes ../renders/t_badl_K.png, ../renders/bl_stem0_K.png, bl_stem1_K.png, bl_agate_K.png and bl_agate_L.png"""
import pathlib, cv2, numpy as np
HERE = pathlib.Path(__file__).resolve().parent; OUT = HERE.parent / 'renders'; G = np.load(HERE / 'ground.npz'); S = 3
smooth = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); BEDS = G['beds'].astype(np.float32) / 255
def bed(y):         # the colour of the ground at a height, as it is in the game, a little stronger, as a picture of this size needs it
    i = np.clip((y - 60) / .25, 0, 1022.9); k = i.astype(int); f = (i - k)[..., None]; c = BEDS[k] * (1 - f) + BEDS[k + 1] * f; m = c.mean(-1, keepdims=True); return np.clip(m + (c - m) * 1.75, 0, 1)
def noise(h, w, cell, seed): r = np.random.default_rng(seed); g = r.random((h // cell + 3, w // cell + 3)).astype(np.float32); return cv2.resize(g, ((w // cell + 3) * cell, (h // cell + 3) * cell), interpolation=cv2.INTER_CUBIC)[:h, :w]
# ---- the walls, looked at from the south across the prairie: 1024 pixels, a metre and a third to each, joined to itself at the ends
MPP, WIDE, HIGH = 1.36, 1024, 128
h = G['h'].astype(np.float32) / 20; need = int(WIDE * MPP); lap = 100; h = h[:, 4:4 + need + lap]; t = smooth(0, 1, np.linspace(0, 1, lap))[None]; h = np.hstack([h[:, need:] * (1 - t) + h[:, :lap] * t, h[:, lap:need]])
nx = WIDE * S; H = cv2.resize(np.hstack([h[:, -4:], h, h[:, :4]]), (int(round((need + 8) / need * nx)), h.shape[0]), interpolation=cv2.INTER_CUBIC); e = (H.shape[1] - nx) // 2; H = H[:, e:e + nx]; st = need / nx
gx = (np.roll(H, -2, 1) - np.roll(H, 2, 1)) / (4 * st); gz = np.gradient(cv2.GaussianBlur(H, (0, 0), 1), axis=0); n = 1 / np.sqrt(1 + gx * gx + gz * gz); L = np.array([-.62, .52, .59]); lit = np.clip((-gx * L[0] + L[1] - gz * L[2]) * n, 0, 1)
sh = np.ones_like(H); M = H.copy()           # shadows: what stands to the left, a step at a time
for k in range(1, 60): d = k * 5; sh = np.minimum(sh, 1 - smooth(0, 3, np.roll(H, d, 1) - H - d * st * .62))
hollow = np.clip(1 + (H - cv2.GaussianBlur(np.hstack([H[:, -90:], H, H[:, :90]]), (0, 0), 18)[:, 90:-90]) * .055, .45, 1.25); steep = np.hypot(gx, gz); wob = noise(H.shape[0], nx, 40, 4) * 2.2 + noise(H.shape[0], nx, 9, 5) * .8
c = bed(H + wob - 1.4) * (.93 + .14 * noise(H.shape[0], nx, 3, 6)[..., None]); sod = np.maximum(smooth(.42, .16, steep), smooth(101, 97, H))[..., None]; c = c * (1 - sod * .8) + np.array([.56, .49, .27]) * sod * .8 * (.85 + .3 * noise(H.shape[0], nx, 5, 8)[..., None])
c = c * (np.array([.46, .47, .62]) * hollow[..., None] + np.array([1.02, .90, .72]) * (lit * sh)[..., None] * 1.02)
pitch = np.deg2rad(2.2); depth = np.arange(H.shape[0])[::-1][:, None]; sy = (H - H[-60:].min()) * np.cos(pitch) + depth * np.sin(pitch); hh = HIGH * S; scale = S / MPP; row = sy * scale + 2 * S
out = np.zeros((hh, nx, 4), np.float32); near = row[::-1]; top = np.maximum.accumulate(near, 0); col = c[::-1]
for x in range(nx):
    r = np.arange(hh); i = np.searchsorted(top[:, x], r); ok = i < top.shape[0]; out[hh - 1 - r[ok], x, :3] = col[i[ok], x]; out[hh - 1 - r[ok], x, 3] = 1
print('walls: highest', int(row.max() / S), 'px, lowest crest', int(top[-1].min() / S))
a = cv2.resize(out, (WIDE, HIGH), interpolation=cv2.INTER_AREA); a[..., :3] = np.clip(a[..., :3], 0, 1) * 235; a[..., 3] *= 255; cv2.imwrite(str(OUT / 't_badl_K.png'), np.clip(np.round(a[..., [2, 1, 0, 3]]), 0, 255).astype(np.uint8))
# ---- a stem of clay with a stone on it: a thing turned round an upright line, out of round, worn by runnels
def stem(name, w, h, base, waist, cap, lean, seed, y0):
    R = np.random.default_rng(seed); W, HH = w * S, (h + 10) * S; y, x = np.mgrid[0:HH, 0:W].astype(np.float32); y = (HH - 10 * S - y) / S; x = (x + .5) / S - w / 2; u = np.clip(y / (h - cap[1] * 1.25), 0, 1); r = waist + (base - waist) * (1 - u) ** 2.6 + .9 * np.sin(y * .33 + seed) + .5 * np.sin(y * .9 + seed * 2); cx = lean * u * u; q = (x - cx) / np.maximum(r, .1); on = (np.abs(q) < 1) & (y > -2.5 * (1 - q * q)) & (y < h - cap[1] * .9); an = np.arcsin(np.clip(q, -1, 1)); rill = np.sin(an * 9 + np.sin(y * .12) * 1.4 + seed) * .5 + np.sin(an * 17 + y * .05) * .25
    nx_, nz_ = np.sin(an + rill * .30), np.cos(an + rill * .30); li = np.clip(-nx_ * .66 + nz_ * .50 + .18, 0, 1) * (1 - .55 * smooth(h - cap[1] * 1.1 - 22, h - cap[1] * 1.1, y)); c = bed(y0 + y * .12 + .3 * np.sin(x * .3) + noise(HH, W, 12, seed) * .5) * (np.array([.44, .45, .60]) + np.array([.98, .86, .70]) * li[..., None]); c *= (.92 + .16 * noise(HH, W, 3, seed + 1))[..., None]; o = np.dstack([c, np.ones_like(x)]) * on[..., None]
    X, Y = x - lean - cap[2], y - (h - cap[1]); bump = 1 + .10 * np.sin(np.arctan2(Y, X) * 3 + seed) + .06 * np.sin(np.arctan2(Y, X) * 5 + 2 * seed); d = np.hypot(X / cap[0], Y / cap[1]) / bump; on2 = (d < 1) & (Y > -cap[1] * .62); nz2 = np.sqrt(np.clip(1 - d * d, 0, 1)); l2 = np.clip(-X / cap[0] * .55 + Y / cap[1] * .62 + nz2 * .42, 0, 1); c2 = np.array([.50, .40, .31]) * (.86 + .28 * noise(HH, W, 5, seed + 2))[..., None] * (np.array([.42, .43, .56]) + np.array([1.05, .92, .74]) * l2[..., None]); o = np.where(on2[..., None], np.dstack([c2, np.ones_like(x)]), o)
    a = cv2.resize(o.astype(np.float32), (w, h + 10), interpolation=cv2.INTER_AREA); a[..., :3] = np.clip(a[..., :3], 0, 1) * 240; a[..., 3] *= 255; cv2.imwrite(str(OUT / f'{name}_K.png'), np.clip(np.round(a[..., [2, 1, 0, 3]]), 0, 255).astype(np.uint8))
stem('bl_stem0', 66, 118, 25, 8.5, (21, 11, 1), 3, 3, 150); stem('bl_stem1', 44, 70, 16, 6, (13, 7, -1), -2, 8, 172)
# ---- the agate, seen from below its edge: a flat stone, banded round a grey heart, with lights along the rim
w, h = 84, 40; W, HH = w * S, h * S; y, x = np.mgrid[0:HH, 0:W].astype(np.float32); X = ((x + .5) / S - w / 2) / 39; Y = ((y + .5) / S - 18) / 15.5; an = np.arctan2(Y, X); r = np.hypot(X, Y); wv = 1 + .05 * np.sin(an * 5 + 1) + .035 * np.sin(an * 9 + 2) + .02 * np.sin(an * 16); k = r / wv; on = r < 1
ramp = np.array([[.42, .42, .44], [.62, .60, .58], [.78, .16, .06], [.95, .86, .74], [.86, .30, .08], [.60, .07, .05], [.96, .58, .22], [.80, .22, .06], [.98, .90, .80], [.70, .12, .05], [.92, .46, .12], [.50, .07, .05], [.86, .34, .10], [.42, .12, .07], [.30, .10, .08]]); i = np.clip((k * 14.4).astype(int), 0, 14); c = ramp[i] * (.62 + .5 * np.clip(Y * .7 + .5, 0, 1))[..., None]; o = np.dstack([c, np.ones_like(x)]) * on[..., None]
a = cv2.resize(o.astype(np.float32), (w, h), interpolation=cv2.INTER_AREA); a[..., :3] = np.clip(a[..., :3], 0, 1) * 245; a[..., 3] *= 255; cv2.imwrite(str(OUT / 'bl_agate_K.png'), np.clip(np.round(a[..., [2, 1, 0, 3]]), 0, 255).astype(np.uint8))
z = np.zeros((h, w, 3), np.float32); z += a[..., :3] * .42
for j in range(22):
    t = j / 22 * 6.2832; px, py = w / 2 + np.cos(t) * 38.5, 18 + np.sin(t) * 15; yy, xx = np.mgrid[0:h, 0:w]; z += np.exp(-((xx + .5 - px) ** 2 + (yy + .5 - py) ** 2) / 1.6)[..., None] * np.array([255, 214, 140]) * (1 if j % 2 else .62)
cv2.imwrite(str(OUT / 'bl_agate_L.png'), np.dstack([np.clip(np.round(z[..., ::-1]), 0, 255), np.full((h, w), 255)]).astype(np.uint8))
