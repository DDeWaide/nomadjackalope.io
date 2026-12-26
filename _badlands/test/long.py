"""Does a long visit fill the memory?   python3 _badlands/test/long.py [minutes of drawing, 6] [query, q=solo] [another copy of the repository]
test/soak.py walks for hours but draws nothing. Here every picture is drawn, small, while someone walks, turns, jumps, changes size and season and calls storms. Every 500 pictures it says
what the chip holds, what the page holds, and how many shapes, sheets and shaders there are. The numbers may go up and down; they must not only go up."""
import json, pathlib, sys, time
from look import serve
from memory import WATCH, HERE
from playwright.sync_api import sync_playwright
RUN = r"""async ([n, seed]) => { let s = seed; const R = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }, key = (c, d) => dispatchEvent(new KeyboardEvent(d ? 'keydown' : 'keyup', { code: c })), tap = c => { key(c, 1); key(c, 0); }, me = BL.me; key('KeyW', 1); let worst = 0, at = -1;
  for (let i = 0; i < n; i++) { if (i % 30 === 0) window.TURN = (R() - .5) * 2.4; me.yaw += (window.TURN || 0) / 30; if (i % 120 === 0) key('ShiftLeft', R() < .5); if (i % 260 === 130) tap(['KeyB', 'KeyG', 'KeyK', 'KeyT', 'KeyL', 'KeyB', 'KeyB'][Math.floor(R() * 7)]); if (i % 90 === 0) BL.setTime(R() * 24); if (me.size === 'giant' && R() < .01) tap('KeyG'); const t = performance.now(); BL.tick(1 / 30); const d = performance.now() - t; if (d > worst) { worst = d; at = i; } if (i % 10 === 0) await new Promise(r => setTimeout(r, 0)); }
  key('KeyW', 0); const S = m => { let q = 0; for (const v of m.values()) q += v; return q / 1e6; }, f = BL.renderer.info; return { chip: S(CHIP.tex) + S(CHIP.buf) + S(CHIP.rb), shapes: f.memory.geometries, sheets: f.memory.textures, shaders: f.programs.length, scene: BL.scene.children.length, animals: BL.beasts.all.length, worst, at, faults: BL.faults.slice(0, 2), dead: BL.dead || '' }; }"""
def main():
    mins = float(sys.argv[1]) if len(sys.argv) > 1 else 6; q = sys.argv[2] if len(sys.argv) > 2 else 'q=solo'; root = pathlib.Path(sys.argv[3]) if len(sys.argv) > 3 else HERE; s = serve(root)
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox', '--mute-audio', '--js-flags=--expose-gc']); pg = b.new_page(viewport={'width': 160, 'height': 96}); pg.set_default_timeout(1800000); pg.add_init_script(WATCH); c = pg.context.new_cdp_session(pg); c.send('Runtime.enable')
        pg.goto(f'http://127.0.0.1:{s.server_address[1]}/badlands/?hold=1&fresh=1&fix=1&t=10&day=140&{q}'); pg.wait_for_function('window.BL && (BL.ready || BL.dead)'); t0 = time.time(); n = 0; seed = 7
        while time.time() - t0 < mins * 60:
            r = pg.evaluate(RUN, [500, seed]); seed += 101; n += 500; pg.evaluate('gc()'); h = c.send('Runtime.getHeapUsage')
            print(f"{n:6d} pictures, {time.time() - t0:5.0f} s | chip {r['chip']:.1f} MB, page {h['usedSize'] / 1e6:.1f} + {h.get('backingStorageSize', 0) / 1e6:.1f} MB | shapes {r['shapes']}, sheets {r['sheets']}, shaders {r['shaders']}, things {r['scene']}, animals {r['animals']} | slowest {r['worst']:.0f} ms at {r['at']}" + (f" FAULT {r['faults']} {r['dead']}" if r['faults'] or r['dead'] else ''), flush=True)
        b.close()
    s.shutdown()
if __name__ == '__main__': main()
