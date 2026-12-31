"""How many triangles does a picture weigh, and which plants and stones make them?   python3 _badlands/test/weigh.py [query, q=high] [another copy of the repository to hold against this one]
Over the PC and Link the card's time goes with the triangles, not with the points: on December 26, 2026 a build of 13 to 16 million a picture missed a quarter of the pictures in the headset, while the
same build had looked fine on the screen beside it. So this walks to the nine places and to thirty others all over the map, and prints what one picture weighs there: seen things, and the shadows as they are
drawn in turns (the nearest sheet every picture, the wider ones every second, fourth and twelfth). Ends with an error when the heaviest place is over the limit: 9 million on q=high, .9 on q=solo."""
import pathlib, sys
from look import serve
from playwright.sync_api import sync_playwright
HERE = pathlib.Path(__file__).resolve().parents[2]
JS = r"""async () => { for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'clear', 'generateMipmap']) BL.gl[k] = () => { }; /* nothing is drawn here, so there is nothing to take a picture of for the field book (src/66_album.js) */ BL.album.on = false;     /* counted, not drawn: that makes it a matter of seconds */
  const r = BL.renderer, RB = r.renderBufferDirect, out = [], P = BL.world.places.map(p => [p.name, p.x, p.z]); let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  while (P.length < 39) { const x = (rnd() - .5) * 2 * (BL.world.hx - 80), z = (rnd() - .5) * 2 * (BL.world.hz - 80); P.push([Math.round(x) + ', ' + Math.round(z), x, z]); }
  BL.sky.doy = 170; let sheet = -1, G = {}; const add = (k, n) => { const v = G[k] = G[k] || 0; G[k] = v + n; };
  r.renderBufferDirect = function (cam, sc, g, m, o, gr) { const t = r.info.render.triangles; RB.call(r, cam, sc, g, m, o, gr); const n = r.info.render.triangles - t, part = o.parent === BL.casts.scene ? [1, .5, .25, 1 / 12][BL.casts.cam.indexOf(cam)] : 1; add((part && o.parent === BL.casts.scene ? 'shadow ' : '') + 'o' + o.renderOrder + ' i' + (g.index ? g.index.count / 3 : 0), n * part); };
  for (const [name, x, z] of P) { let best = null; for (const size of ['hare', 'person']) { BL.setSize(size, true); BL.setTime(size === 'hare' ? 9 : 14); BL.goTo(x, z, rnd() * 360); for (let i = 0; i < 2; i++) { BL.tick(1 / 60); await new Promise(q => setTimeout(q, 0)); } BL.settle(); G = {}; BL.castStep(r, BL.eye, null, true); r.setRenderTarget(null); r.render(BL.scene, BL.cam); let sum = 0, sh = 0; for (const k in G) { sum += G[k]; if (k[0] === 's') sh += G[k]; } if (!best || sum > best.sum) best = { name, size, sum, sh, by: (() => { const o = { ground: 0, grass: 0, stones: 0, flowers: 0, trees: 0, willows: 0, rocks: 0, other: 0 }; for (const k in G) { if (k[0] === 's') continue; const n = +k.slice(1).split(' ')[0], g = k.split(' i')[1]; o[n >= 100 && n < 120 ? 'ground' : n === 33 || n === 34 ? 'stones' : n === 35 ? 'flowers' : n >= 17 && n <= 19 ? 'rocks' : n === 20 || n === 24 || n === 28 ? 'trees' : n === 29 ? 'willows' : n >= 30 && n <= 32 ? 'grass' : 'other'] += G[k]; } return Object.entries(o).map(q => q[0] + ' ' + (q[1] / 1e6).toFixed(2)).join(', '); })(), top: Object.entries(G).sort((a, b) => b[1] - a[1]).slice(0, 9).map(q => q[0] + ' ' + Math.round(q[1] / 1000)) }; } out.push(best); }
  r.renderBufferDirect = RB; return [out.sort((a, b) => b.sum - a.sum), BL.stamp]; }"""
def main():
    q = sys.argv[1] if len(sys.argv) > 1 else 'q=high'; lim = .9e6 if 'solo' in q else 9e6; bad = 0
    for n, root in enumerate([HERE] + [pathlib.Path(a) for a in sys.argv[2:]]):
        s = serve(root)
        with sync_playwright() as p:
            b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox', '--mute-audio']); pg = b.new_page(viewport={'width': 160, 'height': 160}); pg.set_default_timeout(1800000)
            pg.goto(f'http://127.0.0.1:{s.server_address[1]}/badlands/?hold=1&shots=1&fresh=1&fix=1&{q}'); pg.wait_for_function('window.BL && (BL.ready || BL.dead)'); L, stamp = pg.evaluate(JS); b.close()
        s.shutdown(); m = [a['sum'] for a in L]; print(root, q, 'build', stamp, '| heaviest %.2f, middle %.2f, lightest %.2f million' % (m[0] / 1e6, m[len(m) // 2] / 1e6, m[-1] / 1e6))
        for a in L[:8]: print('  %-22s %-7s %6.2f M, shadows %5.2f | %s' % (a['name'], a['size'], a['sum'] / 1e6, a['sh'] / 1e6, a['by'] + ' | ' + ' | '.join(a['top'])))
        if n == 0 and m[0] > lim: bad = 1; print('TOO HEAVY: over', lim / 1e6, 'million')
    sys.exit(bad)
if __name__ == '__main__': main()
