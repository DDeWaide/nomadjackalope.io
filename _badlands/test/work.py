"""How long is the page itself busy with one picture, and with what?   python3 _badlands/test/work.py [query, q=high] [another copy of the repository to hold against this one]
Someone runs through five places. Nothing is drawn, so only the page's own sums are timed: the middle picture, the slowest tenth, the slowest hundredth, in milliseconds. Then the steps that
took most. On December 26, 2026 a round of better looks had made it two to three times as much (1.3 to 3 ms) without anybody noticing; run it before and after every such round.
A single picture of several seconds is the software chip catching up, not the page."""
import pathlib, sys
from look import serve
from playwright.sync_api import sync_playwright
HERE = pathlib.Path(__file__).resolve().parents[2]
JS = r"""async () => { const nop = () => { }; BL.renderer.render = nop; for (const k of ['skyPress', 'hillStep', 'cloudStep', 'sheetStep', 'castStep', 'groundStep', 'stats', 'keep']) BL[k] = nop; const me = BL.me, out = {}, key = (c, d) => dispatchEvent(new KeyboardEvent(d ? 'keydown' : 'keyup', { code: c })), run = d => { key('KeyW', d); key('ShiftLeft', d); };
  const P = [['start', -2540, -930, 0], ['creek', -2596, -916, 90], ['juniper draw', -2620, -348, 0], ['stony flats', -2184, -936, 60], ['willows', -3306, -222, 0]], walk = async (p, n, f) => { BL.goTo(p[1], p[2], p[3]); run(1); for (let i = 0; i < n; i++) { if (i % 60 === 0) me.yaw += .4; const t = performance.now(); BL.tick(1 / 60); f(i, performance.now() - t); if (i % 200 === 0) await new Promise(r => setTimeout(r, 0)); } run(0); };
  for (const p of P) { const L = []; await walk(p, 900, (i, t) => { if (i > 100) L.push(t); }); L.sort((a, b) => a - b); out[p[0]] = [.5, .9, .99].map(q => +L[Math.floor(L.length * q)].toFixed(2)); }
  const T = BL.steps.map(f => ({ n: 0, t: 0, f: String(f).replace(/\s+/g, ' ').slice(0, 100) })); BL.steps.forEach((f, i) => { BL.steps[i] = function (...a) { const t = performance.now(), r = f.apply(this, a); T[i].n++; T[i].t += performance.now() - t; return r; }; }); for (const p of P) await walk(p, 500, () => { });
  return [out, T.map(q => [+(q.t / q.n).toFixed(3), q.f]).sort((a, b) => b[0] - a[0]).slice(0, 6), BL.stamp]; }"""
def main():
    q = sys.argv[1] if len(sys.argv) > 1 else 'q=high'
    for root in [HERE] + [pathlib.Path(a) for a in sys.argv[2:]]:
        s = serve(root)
        with sync_playwright() as p:
            b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox', '--mute-audio']); pg = b.new_page(viewport={'width': 480, 'height': 270}); pg.set_default_timeout(900000)
            pg.goto(f'http://127.0.0.1:{s.server_address[1]}/badlands/?hold=1&shots=1&fresh=1&fix=1&t=10&day=140&{q}'); pg.wait_for_function('window.BL && (BL.ready || BL.dead)'); r, top, stamp = pg.evaluate(JS); b.close()
        s.shutdown(); print(root, q, 'build', stamp); [print('  %-14s' % k, v) for k, v in r.items()]; [print('   ', *v) for v in top]
if __name__ == '__main__': main()
