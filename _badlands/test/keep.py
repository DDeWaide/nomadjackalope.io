"""Two things a player sees at once and a still picture does not show.   python3 _badlands/test/keep.py [query, q=solo]
1. Does a list of plants run full? A list that is filled up from one side and then ends leaves a bare half of the land: until December 26, 2026 the far junipers were missing to the south at 32 of 39 places.
   So at 39 places every list must stay under its length, and where trees are thinned out it must happen evenly on all sides.
2. Does the fine ground keep up with a runner? The land near you is laid out on three sheets (a headset alone: four) that are drawn anew ahead of you, a little with every picture. At a walk (1.6 m/s), the hare's usual pace (3.5), a person's (6) and a run (12)
   this measures how far each sheet still reaches (full: BL.sheets.R). When one falls behind, you run over the coarse far land."""
import json, sys
from look import serve
from playwright.sync_api import sync_playwright
LISTS = """() => { const W = BL.world, P = W.places.map((p, i) => ['place ' + (i + 1), p.x, p.z]), out = {}; let k = 7; const rnd = () => (k = (k * 16807) % 2147483647) / 2147483647; while (P.length < 39) P.push(['', (rnd() - .5) * 11000, (rnd() - .5) * 6400]);
  for (const [n, x, z] of P) { BL.eye.set(x, W.ground(x, z, 1) + .3, z); for (const s of BL.plants.sets) { const g = BL.plants.choose(s, x, z); while (!g.next().done); s.kinds.forEach((q, j) => { const o = out[(s.kind || 'salt ' + s.salt) + ' to ' + s.range + ' m, kind ' + j] ||= { max: s.max, most: 0, full: 0 }; o.most = Math.max(o.most, q.n); if (q.n >= s.max) o.full++; }); } }
  return Object.entries(out).map(([k, o]) => [k, o.max, o.most, o.full]).sort((a, b) => b[2] / b[1] - a[2] / a[1]); }"""
RUN = """async v => { for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'clear', 'generateMipmap']) BL.gl[k] = () => {}; /* nothing is drawn here, so there is nothing to take a picture of for the field book (src/66_album.js) */ BL.album.on = false; const me = BL.me, T = BL.u.uReach.value, full = BL.sheets.R, sum = full.map(() => 0), least = full.map(() => 1e9); let n = 0; BL.goTo(-4000, -2600, -90); BL.tick(1 / 72); BL.settle();
  for (let i = 0; i < 72 * 40; i++) { me.x += v / 72; me.vx = v; me.vz = 0; me.y = BL.world.ground(me.x, me.z, 1); me.speed = v; BL.tick(1 / 72); if (i > 200) { T.toArray().slice(0, full.length).forEach((q, k) => { sum[k] += q; least[k] = Math.min(least[k], q); }); n++; } if (i % 200 === 0) await new Promise(r => setTimeout(r, 0)); }
  return { full, wide: +(BL.sheets.lv[0].w / BL.sheets.W[0]).toFixed(2), mean: sum.map(q => +(q / n).toFixed(1)), least: least.map(q => +q.toFixed(1)) }; }"""
def main():
    q = sys.argv[1] if len(sys.argv) > 1 else 'q=solo'; bad = []; s = serve()
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox', '--mute-audio']); pg = b.new_page(viewport={'width': 64, 'height': 36}); pg.set_default_timeout(900000)
        pg.goto(f'http://127.0.0.1:{s.server_address[1]}/badlands/?hold=1&fresh=1&fix=1&dome=128&{q}'); pg.wait_for_function('window.BL && (BL.ready || BL.dead)')
        L = pg.evaluate(LISTS); print(q, 'build', pg.evaluate('BL.stamp'), '| fullest lists:', '; '.join(f'{k}: {m} of {n}' for k, n, m, f in L[:3])); bad += [f'{k} is full at {f} places' for k, n, m, f in L if f]
        for v in (1.6, 3.5, 6, 12):
            r = pg.evaluate(RUN, v); print(f'at {v} m/s the sheets reach', r['mean'], 'm on average,', r['least'], 'at the least; the finest is', r['wide'], 'times as wide as at rest'); bad += [f"the ground at your feet is laid coarser at {v} m/s"] if v < 4 and r['wide'] != 1 else []; part = (.93, .95, .97, .97) if v < 2 else (.87, .92, .95, .95) if v < 4 else (.85, .90, .95, .95) if v < 7 else (.80, .92, .95, .95); want = [round(f * a, 1) for f, a in zip(r['full'], part)]
            bad += [f'sheet {k + 1} at {v} m/s: {a} m, wanted {w}' for k, (a, w) in enumerate(zip(r['mean'], want)) if a < w]
        b.close()
    s.shutdown(); print('PASS' if not bad else 'FAIL: ' + '; '.join(bad)); sys.exit(bool(bad))
if __name__ == '__main__': main()
