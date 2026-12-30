"""Do the short lists of the light's squares leave out a shadow that should be there?   python3 _badlands/test/shade.py [query, q=high]
Every square of the light draws only what can throw a shadow into it (shadeLists in 40_plants.js). Here each view is drawn twice, once so and once with everything in every square, and the points are compared.
Any difference is a missing shadow. The wind stands still between the two."""
import pathlib, sys
from look import serve
from playwright.sync_api import sync_playwright
JS = r"""async ([x, z, yaw, t, day, size]) => { const r = BL.renderer, gl = BL.gl; BL.sky.doy = day; BL.setSize(size, true); BL.setTime(t); BL.goTo(x, z, yaw); BL.flat.pitch = -.35; for (let i = 0; i < 3; i++) { BL.tick(1 / 60); await new Promise(q => setTimeout(q, 0)); } BL.settle();
  const W = gl.drawingBufferWidth, H = gl.drawingBufferHeight, shot = () => { BL.castStep(r, BL.eye, null, true); r.setRenderTarget(null); r.render(BL.scene, BL.cam); const a = new Uint8Array(W * H * 4); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, a); return a; };
  let few = 0, all = 0; const a = shot(); for (const s of BL.plants.sets) if (s.tall) for (const k of s.kinds) for (const c of k.sh || []) { few += c.g.instanceCount; all += k.live; c.a.array.set(k.ac.array.subarray(0, k.live * 4)); c.a.clearUpdateRanges(); c.a.needsUpdate = true; c.g.instanceCount = k.live; c.m.visible = true; }
  const b = shot(); let n = 0, top = 0; for (let i = 0; i < a.length; i += 4) { const d = Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2])); if (d > 3) n++; if (d > top) top = d; }
  BL.settle(); return [few, all, n, top, W * H, +BL.sky.sunEl.toFixed(1)]; }"""
V = [(-2540, -930, 0, 10, 140, 'hare'), (-2540, -930, 90, 6.4, 140, 'person'), (-2620, -348, 0, 9, 170, 'hare'), (-2620, -348, 180, 19.6, 170, 'person'), (-3668, 1012, -120, 8.1, 209, 'person'), (-3668, 1012, 40, 17.5, 290, 'hare'), (517, 2610, 60, 7.0, 209, 'hare'), (-2600, -1560, 90, 16, 355, 'person'), (-3306, -222, 0, 18.5, 120, 'person'), (-2824.8, -1393.7, 112, 12.5, 172, 'hare')]
def main():
    q = sys.argv[1] if len(sys.argv) > 1 else 'q=high'; s = serve(); bad = 0
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox', '--mute-audio']); pg = b.new_page(viewport={'width': 640, 'height': 400}); pg.set_default_timeout(900000)
        pg.goto(f'http://127.0.0.1:{s.server_address[1]}/badlands/?hold=1&shots=1&fresh=1&fix=1&{q}'); pg.wait_for_function('window.BL && (BL.ready || BL.dead)')
        for v in V: few, al, n, top, px, el = pg.evaluate(JS, list(v)); bad += n > px * 2e-4; print(f'{v}  sun {el}: {few} of {al} things drawn for the light, {n} of {px} points differ, by {top} at most' + ('   MISSING' if n > px * 2e-4 else ''), flush=True)
        b.close()
    s.shutdown(); sys.exit(1 if bad else 0)
if __name__ == '__main__': main()
