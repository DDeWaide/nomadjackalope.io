"""Is the green trail the only way up?   python3 _badlands/test/reach.py
Opens the page, lays a 1.5 m lattice over the plateau and the ground round it, and lets a walker spread from the foot of the green trail by
the game's own rules (src/60_player.js): a step is taken if it lands on a marked trail, or on ground no steeper than the climb limit, or
does not go up. Then the same again with the trail's own gap in the rim walled off. Passes if the walker reaches the mark by the trail,
reaches no part of the plateau's top without it, and the player's own feet get up the trail and along the top to the mark without being stopped."""
import functools, http.server, pathlib, sys, threading, time
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parents[2]
JS = r"""(() => { const W = BL.world, STEP = 1.5, O = {}; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
  for (let j = 0; j < W.h; j++) for (let i = 0; i < W.w; i++) if (W.mk[(j * W.w + i) * 4] >= 128) { const x = (i + .5) * W.cell - W.hx, z = (j + .5) * W.cell - W.hz; x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
  const s = W.places[0]; x0 = Math.min(x0, s.x) - 320; x1 = Math.max(x1, s.x) + 320; z0 = Math.min(z0, s.z) - 320; z1 = Math.max(z1, s.z) + 320;
  const nx = Math.ceil((x1 - x0) / STEP), nz = Math.ceil((z1 - z0) / STEP), n = nx * nz, H = new Float32Array(n), ok = new Uint8Array(n), top = new Uint8Array(n), gap = new Uint8Array(n);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = x0 + i * STEP, z = z0 + j * STEP, o = W.spot(x, z, 1, O), k = j * nx + i; H[k] = o.h; top[k] = o.sd > 12 ? 1 : 0; gap[k] = o.trail < 45 && Math.abs(o.sd) < 14 ? 1 : 0; ok[k] = o.trail < W.trailWide || W.steep(x, z) <= W.climb ? 1 : 0; }
  const cell = (x, z) => Math.round((z - z0) / STEP) * nx + Math.round((x - x0) / STEP), q = new Int32Array(n);
  const spread = wall => { const seen = new Uint8Array(n); let a = 0, b = 0; const st = cell(s.x, s.z); seen[st] = 1; q[b++] = st;
    while (a < b) { const k = q[a++], i = k % nx, j = (k - i) / nx; for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { if (!di && !dj) continue; const ii = i + di, jj = j + dj; if (ii < 0 || jj < 0 || ii >= nx || jj >= nz) continue; const m = jj * nx + ii; if (seen[m] || (wall && gap[m])) continue; if (ok[m] || H[m] <= H[k] + .002) { seen[m] = 1; q[b++] = m; } } }
    let t = 0, r = 0; for (let k = 0; k < n; k++) if (top[k]) { t++; r += seen[k]; } return { walked: b, top: t, topReached: r, mark: !!seen[cell(W.mark[0], W.mark[1])] }; };
  const open = spread(false), shut = spread(true); return { lattice: nx + ' x ' + nz, step: STEP, climb: W.climb, tooSteep: +(100 - 100 * ok.reduce((a, b) => a + b, 0) / n).toFixed(1), open, shut }; })()"""
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
WALK = r"""(() => { const W = BL.world, m = BL.me, pts = W.trail.concat(W.spine, [W.mark]); BL.goTo(pts[0][0], pts[0][1], 0); let walked = 0, stopped = 0;
  for (const p of pts) for (let i = 0; i < 4000; i++) { const dx = p[0] - m.x, dz = p[1] - m.z, d = Math.hypot(dx, dz); if (d < .3) break; const s = Math.min(.25, d), x = m.x, z = m.z; if (!BL.tryStep(dx / d * s, dz / d * s)) { stopped++; break; } walked += Math.hypot(m.x - x, m.z - z); }
  return { walked: Math.round(walked), stopped, left: Math.hypot(W.mark[0] - m.x, W.mark[1] - m.z) }; })()"""
h = functools.partial(Quiet, directory=str(ROOT))
s = http.server.ThreadingHTTPServer(('127.0.0.1', 0), h); threading.Thread(target=s.serve_forever, daemon=True).start()
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox', '--mute-audio'])
    pg = b.new_page(viewport={'width': 640, 'height': 360}); pg.goto(f'http://127.0.0.1:{s.server_address[1]}/badlands/?hold=1&fresh=1&q=low'); pg.wait_for_function('window.BL && (BL.ready || BL.dead)', timeout=240000)
    pg.set_default_timeout(900000); t = time.time(); r = pg.evaluate(JS); w = pg.evaluate(WALK); b.close()
o, c = r['open'], r['shut']
print('lattice %s at %.1f m, climb limit %s degrees, %.1f %% of it too steep to climb, %.0f s' % (r['lattice'], r['step'], r['climb'], r['tooSteep'], time.time() - t))
print('with the trail:    reaches the mark: %s; %.1f %% of the plateau top (%d of %d points)' % (o['mark'], 100 * o['topReached'] / max(1, o['top']), o['topReached'], o['top']))
print('trail gap walled:  reaches the mark: %s; %d of %d points of the plateau top' % (c['mark'], c['topReached'], c['top']))
print('on foot, a quarter metre at a time: %d m along the green trail and on to the mark, stopped %d times, ended %.1f m from the mark' % (w['walked'], w['stopped'], w['left']))
good = o['mark'] and not c['mark'] and c['topReached'] == 0 and w['stopped'] == 0 and w['left'] < 2
print('PASS: the green trail is the only way up' if good else 'FAIL'); sys.exit(0 if good else 1)
