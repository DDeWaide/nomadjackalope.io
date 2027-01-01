"""Does water lie level?   python3 _badlands/test/water.py [query, q=solo]
Until December 27, 2026 the creeks were only a colour on the bumpy ground of the laser scan: a tenth of their water stood steeper than 18 degrees. Now every creek has a level (bake/12_water.py).
1. On the page: wherever the ground is under water, how steep is the water's face, does anything of it stick out over its level, and does it run downhill only?
2. On the chip: at eight creeks what the shader has written down for the ground near you is read back. Where it says water it must be at the page's level, and look straight up.
3. When the creek runs it rises as one: the drawn water is level + rise, on the page and in the triangles.
4. A telephone loads the land at 4 m (fine4.webp) in place of 2 m (fine-0 to fine-7.webp). Is it the same land? On December 31, 2026 it was not: 2,460 spots lay up to ten metres too low, left by earlier runs of the bake."""
import pathlib, sys
import numpy as np
from PIL import Image
from look import serve
from playwright.sync_api import sync_playwright
PAGE = r"""() => { const W = BL.world, A = W.wa, o = { cells: 0, wet: 0, deg: [], over: 0, deep: [] }; let k = 5; const rnd = () => (k = (k * 16807) % 2147483647) / 2147483647, cells = []; for (let j = 1; j < W.h - 2; j++) for (let i = 1; i < W.w - 2; i++) { const q = (j * W.w + i) * 4; if (A[q] * 256 + A[q + 1]) cells.push([i, j]); } o.cells = cells.length;
  for (let n = 0; n < 60000; n++) { const [i, j] = cells[Math.floor(rnd() * cells.length)], x = (i + rnd()) * W.cell - W.hx, z = (j + rnd()) * W.cell - W.hz, l = W.waterAt(x, z); if (!l) continue; const s = {}; W.spot(x, z, 2, s, .1); if (s.pool <= .5) continue; o.wet++; const gx = (W.waterAt(x + .5, z) || l) - (W.waterAt(x - .5, z) || l), gz = (W.waterAt(x, z + .5) || l) - (W.waterAt(x, z - .5) || l); o.deg.push(Math.atan(Math.hypot(gx, gz)) * 57.2958); if (Math.abs(s.h - l) > .02 && s.e > .999) o.over++; }
  o.deg.sort((a, b) => a - b); const at = p => +o.deg[Math.floor(p * (o.deg.length - 1))].toFixed(2); return { cells: o.cells, wet: o.wet, half: at(.5), tenth: at(.9), hundredth: at(.99), most: at(1), over: o.over }; }"""
CHIP = r"""async n0 => { const W = BL.world, S = BL.sheets, gl = BL.gl, n = BL.tier.sheet, out = []; let k = 11 + n0; const rnd = () => (k = (k * 16807) % 2147483647) / 2147483647, A = W.wa; let x, z; for (let t = 0; t < 1e6; t++) { const i = 200 + Math.floor(rnd() * (W.w - 400)), j = 120 + Math.floor(rnd() * (W.h - 240)), q = (j * W.w + i) * 4; if (!(A[q] * 256 + A[q + 1])) continue; x = (i + .5) * W.cell - W.hx; z = (j + .5) * W.cell - W.hz; const s = {}; W.spot(x, z, 2, s, .1); if (s.pool > .7) break; }
  BL.setSize('person', true); BL.goTo(x, z, 0); for (let i = 0; i < 3; i++) BL.tick(1 / 60); BL.settle(); BL.tick(1 / 60);
  const read = (T, lay, f) => { const fb = gl.createFramebuffer(), old = gl.getParameter(gl.FRAMEBUFFER_BINDING), d = f ? new Float32Array(n * n) : new Uint8Array(n * n * 4); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, T.gl, 0, lay); gl.readPixels(0, 0, n, n, f ? gl.RED : gl.RGBA, f ? gl.FLOAT : gl.UNSIGNED_BYTE, d); gl.bindFramebuffer(gl.FRAMEBUFFER, old); gl.deleteFramebuffer(fb); return d; };
  for (const l of S.lv.slice(0, 2)) { const H = read(S.H, l.lay, true), N = read(S.N, l.lay, false), r = { place: [Math.round(x), Math.round(z)], wide: l.w, wet: 0, off: 0, most: 0, lean: 0 }; for (let j = 2; j < n - 2; j += 3) for (let i = 2; i < n - 2; i += 3) { const q = j * n + i; if (N[q * 4 + 3] < 134 || [1, -1, n, -n].some(e => N[(q + e) * 4 + 3] < 130)) continue;     /* not its very edge: there the bank next to it leans */
      const X = l.x + ((i + .5) / n - .5) * l.w, Z = l.z + ((j + .5) / n - .5) * l.w, w = W.waterAt(X, Z); r.wet++; const d = Math.abs(H[q] - w); r.most = Math.max(r.most, d); if (d > .02) r.off++; if (Math.abs(N[q * 4] - 127.5) > 6 || Math.abs(N[q * 4 + 1] - 127.5) > 6) r.lean++; } out.push(r); }
  BL.u.uFlood.value = 1; const w = W.waterAt(x, z), t = W.tide; out.push({ rise: +t.toFixed(3), stands: +(W.flood(x, z) - w).toFixed(3) }); BL.u.uFlood.value = 0; return out; }"""
def phone():
    D = pathlib.Path(__file__).resolve().parents[2] / 'badlands' / 'data'; said = lambda v: (lambda q: np.sign(q) * q * q)((v.astype(np.float32) - 128) / 14); e2 = np.vstack([np.asarray(Image.open(D / f'fine-{i}.webp').convert('L')) for i in range(8)]); nz, nx = e2.shape
    d = np.abs(said(np.asarray(Image.open(D / 'fine4.webp').convert('L'))) - said(e2).reshape(nz // 2, 2, nx // 2, 2).mean((1, 3))); print(f'   the 4 m land of a telephone against the 2 m land: {int((d > .5).sum())} spots off by more than half a metre, the most {d.max():.2f} m'); return int((d > .5).sum())
def main():
    q = sys.argv[1] if len(sys.argv) > 1 else 'q=solo'; bad = []; s = serve()
    if phone(): bad.append('the land of a telephone is not the land')
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox', '--mute-audio']); pg = b.new_page(viewport={'width': 64, 'height': 36}); pg.set_default_timeout(900000)
        pg.goto(f'http://127.0.0.1:{s.server_address[1]}/badlands/?hold=1&fresh=1&fix=1&dome=128&novisit=1&{q}'); pg.wait_for_function('window.BL && (BL.ready || BL.dead)'); r = pg.evaluate(PAGE)
        print(q, 'build', pg.evaluate('BL.stamp'), f"| {r['wet']} spots under water: half of them under {r['half']} degrees, one in ten over {r['tenth']}, one in a hundred over {r['hundredth']}, the steepest {r['most']}; {r['over']} not at the level")
        if r['half'] > .4 or r['tenth'] > 1 or r['hundredth'] > 2: bad.append('water on a slope')
        if r['over'] > r['wet'] * .001: bad.append('water that is not at its level')
        wet = 0
        for k in range(8):
            for l in pg.evaluate(CHIP, k * 97):
                if 'rise' in l:
                    if abs(l['rise'] - l['stands']) > .002 and l['rise'] > .02: bad.append(f'the creek does not rise as one: {l}')
                    continue
                wet += l['wet']
                if l['wet'] > 200 and (l['off'] > .01 * l['wet'] or l['lean'] > .01 * l['wet']): bad.append(f'on the chip: {l}')
                if k < 3: print('  ', l)
        print('  ', wet, 'spots of water read back from the chip'); assert wet > 5000, 'hardly any water was looked at'; b.close()
    s.shutdown(); print('PASS' if not bad else 'FAIL: ' + '; '.join(bad)); sys.exit(bool(bad))
if __name__ == '__main__': main()
