"""Do the animals behave?   python3 _badlands/test/animals.py [query, q=solo]
1. Somebody walks up to every herd while half of it lies down, and to towns and coyotes. Nobody may travel lying, sitting or on its hind legs. (On Christmas morning 2026 Damon saw a
   bighorn "with tiny legs running around": the one that leads a herd was never told to get up, and ran lying down.)
2. The ground's heights are read back from the graphics chip and put into the triangles it draws. W.drawn, on which the animals stand, has to say the same.
Exits non-zero if either is wrong."""
import json, pathlib, sys
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent)); from look import serve
from playwright.sync_api import sync_playwright
WALK = r"""async () => { const L = BL.life, bad = {}, D = .05; BL.setTime(13); BL.setSize('hare', true); let t = 0, moved = 0;
  const tick = () => { BL.now += D; t += D; for (const f of BL.steps) f(D); for (const a of BL.beasts.all) { if (a.self || a.kind === 'visitor' || a.d > 300 || !(a.v > .35)) continue; moved++; for (const [n, v, lim] of [['lying', a.lie, .2], ['sitting', a.sit, .35], ['upright', a.rear, .35]]) if (v > lim) { const b = bad[a.kind + ' ' + n] = bad[a.kind + ' ' + n] || { steps: 0, worst: 0 }; b.steps++; b.worst = Math.max(b.worst, +v.toFixed(2)); } } };
  for (const h of L.herds.filter(h => h.m.length > 2).slice(0, 14)) { BL.goTo(h.x + 30, h.z + 12, 0); for (let i = 0; i < 20; i++) tick(); h.m.forEach((b, i) => { if (b.role !== 'calf' && i % 2 === 0) { b.v = 0; b.act = 'rest'; b.at = 60; b.lieTo = 1; b.lie = 1; } }); for (let i = 0; i < 30; i++) tick(); BL.goTo(h.x + 2, h.z + 2, 0); for (let i = 0; i < 20; i++) tick(); if (h.mode !== 'walk') h.flee(); for (let i = 0; i < 260; i++) tick(); }
  for (const p of L.packs.slice(0, 3)) { BL.goTo(p.t.x + 20, p.t.z, 0); for (let i = 0; i < 600; i++) tick(); } for (const c of L.dogs.slice(0, 8)) { BL.goTo(c.b.x + 14, c.b.z, 0); for (let i = 0; i < 500; i++) tick(); }
  return { minutes: +(t / 60).toFixed(1), moved, bad, faults: BL.faults.slice(0, 3) }; }"""
GROUND = r"""async () => { const W = BL.world, S = BL.sheets, gl = BL.gl, T = BL.tier, n = T.sheet, out = {}, F = async k => { for (let i = 0; i < k; i++) { BL.tick(1 / 60); await new Promise(r => setTimeout(r, 0)); } }, ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }; BL.setSize('person', true);
  for (const h of BL.life.herds.filter(h => h.kind === 'ram')) { BL.goTo(h.x, h.z, 0); await F(3); BL.settle(); await F(2); const E = BL.eye;
    const Q = [0, 1, 2].map(k => { const l = S.lv[k], fb = gl.createFramebuffer(), old = gl.getParameter(gl.FRAMEBUFFER_BINDING), d = new Float32Array(n * n); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, S.H.gl, 0, l.k * 2 + l.cur); gl.readPixels(0, 0, n, n, gl.RED, gl.FLOAT, d); gl.bindFramebuffer(gl.FRAMEBUFFER, old); gl.deleteFramebuffer(fb); return { d, x: l.x, z: l.z, w: l.w }; });
    const sh = (k, x, z) => { const q = Q[k], u = ((x - q.x) / q.w + .5) * n - .5, v = ((z - q.z) / q.w + .5) * n - .5, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, g = (i, j) => q.d[Math.min(n - 1, Math.max(0, j)) * n + Math.min(n - 1, Math.max(0, i))]; return (g(i, j) * (1 - a) + g(i + 1, j) * a) * (1 - b) + (g(i, j + 1) * (1 - a) + g(i + 1, j + 1) * a) * b; }, reach = [17, 96, 480];
    const at = (x, z) => { const d = Math.hypot(x - E.x, z - E.z), k = d < 17 ? 0 : d < 96 ? 1 : 2, r = reach[k], t = ss(r * .84, r, d); let a = sh(k, x, z); if (t > 0 && k < 2) a = a * (1 - t) + sh(k + 1, x, z) * t; return a; }, H = T.n / 2;
    for (let i = 0; i < 3000; i++) { const a = Math.random() * 6.283, d = 8 + Math.random() * 84, x = E.x + Math.cos(a) * d, z = E.z + Math.sin(a) * d; let L = 0, c = T.cell; for (; L < T.levels - 1; L++, c *= 2) { const s2 = 2 * c, q = Math.max(Math.abs(x - Math.round(E.x / s2) * s2), Math.abs(z - Math.round(E.z / s2) * s2)); if (q < H * .70 * c) break; if (q < H * .94 * c) { L = -1; break; } } if (L < 0 || c < .5) continue;     /* where a ring slides over to the next one it is not compared */
      const gx = x / c, gz = z / c, I = Math.floor(gx), J = Math.floor(gz), u = gx - I, v = gz - J, h = (i, j) => at(i * c, j * c), y = (I + J) & 1 ? (u + v < 1 ? h(I, J) + (h(I + 1, J) - h(I, J)) * u + (h(I, J + 1) - h(I, J)) * v : h(I + 1, J + 1) + (h(I, J + 1) - h(I + 1, J + 1)) * (1 - u) + (h(I + 1, J) - h(I + 1, J + 1)) * (1 - v)) : v > u ? h(I, J) + (h(I, J + 1) - h(I, J)) * v + (h(I + 1, J + 1) - h(I, J + 1)) * u : h(I, J) + (h(I + 1, J) - h(I, J)) * u + (h(I + 1, J + 1) - h(I + 1, J)) * v;
      const r = out[c] = out[c] || { n: 0, off: 0, true_: 0 }; r.n++; r.off += Math.abs(W.drawn(x, z) - y); r.true_ += Math.abs(W.ground(x, z, 1) - y); } }
  return Object.entries(out).map(([c, r]) => [+c, r.n, +(r.off / r.n).toFixed(3), +(r.true_ / r.n).toFixed(3)]); }"""
def main():
    q = sys.argv[1] if len(sys.argv) > 1 else 'q=solo'; s = serve(); fail = 0
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox', '--mute-audio']); pg = b.new_page(viewport={'width': 480, 'height': 270}); pg.set_default_timeout(560000); pg.on('pageerror', lambda e: print('PAGE ERROR', str(e)[:400]))
        pg.goto(f'http://127.0.0.1:{s.server_address[1]}/badlands/?hold=1&shots=1&fresh=1&fix=1&{q}'); pg.wait_for_function('window.BL && (BL.ready || BL.dead)')
        for c, n, off, was in pg.evaluate(GROUND): ok = off < .05; fail += not ok; print(f"{'ok  ' if ok else 'FAIL'} triangles {c} m wide, {n} spots: an animal's ground is {off} m off the drawn one (the true ground {was} m)")
        r = pg.evaluate(WALK); ok = not r['bad'] and not r['faults'] and r['moved'] > 1000; fail += not ok; print('ok  ' if ok else 'FAIL', 'nobody travels lying, sitting or upright:', json.dumps(r)); b.close()
    s.shutdown(); print('PASS' if not fail else 'FAIL'); sys.exit(1 if fail else 0)
if __name__ == '__main__': main()
