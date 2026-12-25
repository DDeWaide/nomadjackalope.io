"""Where the crests are sharp enough to carry pinnacles.   python3 _badlands/bake/11_spires.py [PREVIEW.jpg]
Opens the built page in Chrome with software 3D, asks its own height function for the whole map, looks for crests that fall away on both sides, sets teeth
along them, and writes badlands/data/spires.bin: x, z (metres), height, and how it is turned (0 to 1), four floats to a pinnacle. Run after 01 to 05 and a build."""
import base64, pathlib, sys
import numpy as np
from scipy import ndimage as ndi
from scipy.spatial import cKDTree
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parents[2]; sys.path.insert(0, str(ROOT / '_badlands' / 'test')); from look import serve
s = serve(); STEP = 4.
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox', '--mute-audio']); pg = b.new_page(viewport={'width': 320, 'height': 200}); pg.set_default_timeout(900000)
    pg.goto(f'http://127.0.0.1:{s.server_address[1]}/badlands/?hold=1&fresh=1&q=low'); pg.wait_for_function('window.BL && (BL.ready || BL.dead)', timeout=240000); hx, hz = pg.evaluate('[BL.world.hx, BL.world.hz]'); nx, nz = int(2 * hx / STEP) + 1, int(2 * hz / STEP) + 1; rows = []
    for j0 in range(0, nz, 120):
        t = pg.evaluate("""([j0, j1, nx, st]) => { const W = BL.world, a = new Float32Array((j1 - j0) * nx); for (let j = j0; j < j1; j++) for (let i = 0; i < nx; i++) a[(j - j0) * nx + i] = W.ground(i * st - W.hx, j * st - W.hz, 1); const u = new Uint8Array(a.buffer); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return btoa(s); }""", [j0, min(nz, j0 + 120), nx, STEP]); rows.append(np.frombuffer(base64.b64decode(t), np.float32).reshape(-1, nx))
    H = np.vstack(rows); print('heights', H.shape, H.min(), H.max())
    yy, xx = np.mgrid[0:nz, 0:nx].astype(np.float32); best = np.full(H.shape, -9., np.float32); wide = best.copy(); ang = np.zeros_like(best); top = np.zeros(H.shape, bool)
    at = lambda dx, dz: ndi.map_coordinates(H, [yy + dz / STEP, xx + dx / STEP], order=1, mode='nearest')
    for k in range(8):
        a = k * np.pi / 8; c, q = np.cos(a), np.sin(a); d = H - np.maximum(at(c * 8, q * 8), at(-c * 8, -q * 8)); w = H - np.maximum(at(c * 17, q * 17), at(-c * 17, -q * 17)); near = H - np.maximum(at(c * 4, q * 4), at(-c * 4, -q * 4)); m = d > best; best[m] = d[m]; wide[m] = w[m]; ang[m] = a; top[m] = near[m] > 0
    r = np.random.default_rng(5); noise = ndi.gaussian_filter(r.standard_normal(H.shape), 9); noise = noise / noise.std(); ok = top & (best > 2.3) & (wide > 5.) & (noise > -.55); z, x = np.nonzero(ok); sc = best[ok] * .7 + wide[ok] * .15; print('crest points', len(x))
    order = np.argsort(-sc * r.uniform(.55, 1., len(sc))); P = np.stack([x[order] * STEP - hx + r.uniform(-1.6, 1.6, len(x)), z[order] * STEP - hz + r.uniform(-1.6, 1.6, len(x))], 1); A = ang[ok][order]; B = best[ok][order]; keep = np.ones(len(P), bool); gap = r.uniform(3.4, 6.5, len(P)) * (1 + .25 * np.maximum(0, .3 - noise[ok][order])); t = cKDTree(P)
    for i in range(len(P)):
        if not keep[i]: continue
        for j in t.query_ball_point(P[i], gap[i]):
            if j > i: keep[j] = False
    P, A, B = P[keep], A[keep], B[keep]; M = 9000; P, A, B = P[:M], A[:M], B[:M]; print('chosen', len(P))
    # each is moved to the very top of its crest, and kept off the trails and the places people stand at
    out = pg.evaluate("""([P, A]) => { const W = BL.world, r = []; P.forEach((p, i) => { const c = Math.cos(A[i]), s = Math.sin(A[i]); let b = [p[0], p[1]], h = -1e9; for (let t = -4; t <= 4; t += .4) { const x = p[0] + c * t, z = p[1] + s * t, q = W.ground(x, z, 1); if (q > h) { h = q; b = [x, z]; } } const far = W.places.every(q => Math.hypot(q.x - b[0], q.z - b[1]) > 14) && W.trailAt(b[0], b[1]) > 5 && Math.abs(b[0]) < W.hx - 60 && Math.abs(b[1]) < W.hz - 60; const f = Math.max(W.ground(b[0] + c * 2.2, b[1] + s * 2.2, 1), W.ground(b[0] - c * 2.2, b[1] - s * 2.2, 1)); r.push([b[0], b[1], far ? 1 : 0, h - f]); }); return r; }""", [P.tolist(), A.tolist()]); b.close()
s.shutdown(); out = np.array(out); k = (out[:, 2] > 0) & (out[:, 3] > .35); out, A, B = out[k], A[k], B[k]; size = np.clip(.8 + .52 * B * r.uniform(.45, 1.15, len(B)), 1.1, 7.2); turn = ((-(A + np.pi / 2) + r.integers(0, 2, len(A)) * np.pi + r.normal(0, .16, len(A))) / (2 * np.pi)) % 1.
np.stack([out[:, 0], out[:, 1], size, turn], 1).astype('<f4').tofile(ROOT / 'badlands' / 'data' / 'spires.bin'); print(len(out), 'pinnacles,', round(float(size.mean()), 2), 'm high on average, tallest', round(float(size.max()), 1))
if len(sys.argv) > 1:
    import cv2
    g = np.gradient(H); sh = np.clip(150 - 60 * g[1] + 60 * g[0], 0, 255).astype(np.uint8); im = cv2.cvtColor(sh, cv2.COLOR_GRAY2BGR)
    for x, z in out[:, :2]: cv2.circle(im, (int((x + hx) / STEP), int((z + hz) / STEP)), 1, (0, 0, 255), -1)
    cv2.imwrite(sys.argv[1], cv2.resize(im, None, fx=.55, fy=.55, interpolation=cv2.INTER_AREA))
