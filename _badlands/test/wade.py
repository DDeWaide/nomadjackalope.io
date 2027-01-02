"""Do feet in the creek sound like water, and feet on land like land?   python3 _badlands/test/wade.py [query, q=solo]
As a hare and as a person one walks straight through eight creeks, on a fair day and while they run after a storm. Whatever is played for a foot is written down with the depth of the water at that spot, taken once more from
the page's own ground and level. On the dry bank of a creek BL.deep must say how far above the water one stands (more than -1), for that is when the splashes are fetched. Also: is each splash there, and does it sound like water (a sound of its own, louder than nought, no click at its start or end)?"""
import json, pathlib, subprocess, sys
import numpy as np
from look import serve
from playwright.sync_api import sync_playwright
WALK = r"""([size, flood, n0, fast]) => { const W = BL.world, A = W.wa, me = BL.me, out = []; let k = 11 + n0 * 131; const rnd = () => (k = (k * 16807) % 2147483647) / 2147483647; let x, z;
  for (let t = 0; t < 1e6; t++) { const i = 200 + Math.floor(rnd() * (W.w - 400)), j = 200 + Math.floor(rnd() * (W.h - 400)); x = (i + rnd()) * W.cell - W.hx; z = (j + rnd()) * W.cell - W.hz; if (BL.deep(x, z) > .06) break; }
  BL.u.uFlood.value = flood; BL.setSize(size, true); let best = [1e9]; for (let a = 0; a < 6.28; a += .1) { let m = 0; for (let s = -14; s <= 14; s++) m += Math.abs(W.ground(x + s * Math.sin(a), z + s * Math.cos(a), 1) - W.ground(x, z, 1)); if (m < best[0]) best = [m, a]; }
  const a = best[1], play = BL.play; BL.play = n => { if (/^(wade|dash|step)/.test(n)) out.push([n.replace(/\d/, ''), +BL.deep(me.x, me.z).toFixed(3)]); return Promise.resolve(null); };
  BL.goTo(x - 14 * Math.sin(a), z - 14 * Math.cos(a), Math.atan2(-Math.sin(a), -Math.cos(a)) * 57.29578); const v = fast || (size === 'hare' ? 3.5 : 1.4); for (let t = 0; t < 28 / v; t += 1 / 60) { me.x += v / 60 * Math.sin(a); me.z += v / 60 * Math.cos(a); me.walked += v / 60; me.speed = v; BL.feetHeard(); } BL.play = play; BL.u.uFlood.value = 0; me.speed = 0; return out; }"""
NEAR = r"""() => { const W = BL.world; let k = 77, dry = 0, lo = 9, hi = -9, none = 0; const rnd = () => (k = (k * 16807) % 2147483647) / 2147483647, s = {}; BL.u.uFlood.value = 0; for (let t = 0; t < 4e5 && dry < 400; t++) { const x = (rnd() - .5) * 2 * (W.hx - 300), z = (rnd() - .5) * 2 * (W.hz - 300); if (!W.waterAt(x, z)) { if (BL.deep(x, z) !== -1) none++; continue; } W.spot(x, z, 1, s); if (s.pool > .45) continue; dry++; const d = BL.deep(x, z); lo = Math.min(lo, d); hi = Math.max(hi, d); } return { dry, lo, hi, none }; }"""
ICE = r"""([day, run]) => { const W = BL.world, me = BL.me, E = BL.events, w = BL.weather; BL.toDay(day); BL.sky.paused = true; BL.sky.hours = 13; w.act = 'fair'; w.t = 0; w.len = 1e9; w.rain = w.wet = 0; E.flood = run ? 1 : 0; let k = 5; const rnd = () => (k = (k * 16807) % 2147483647) / 2147483647; let at = null, best = 0;
  for (let t = 0; t < 4e5; t++) { const x = W.places[2].x + (rnd() - .5) * 900, z = W.places[2].z + (rnd() - .5) * 900; if (!(BL.deep(x, z) > .05)) continue; let n = 0; for (let i = 0; i < 24; i++) if (BL.deep(x + Math.cos(i * 2.4) * .2 * Math.sqrt(i), z + Math.sin(i * 2.4) * .2 * Math.sqrt(i)) > .03) n++; if (n > best) { best = n; at = [x, z]; if (n === 24) break; } }
  BL.setSize('person', true); BL.goTo(at[0], at[1], 0); BL.flat.pitch = -1.45; for (const q of BL.beasts.all) q.show = 0; BL.casts.on = false;     /* a bush on the bank throws a shadow that sways */ w.base = BL.sky.cloud = 0; BL.sky.rush = 0; const R = BL.renderer.render, on = n => { BL.renderer.render = () => { }; for (let i = 0; i < n; i++) BL.tick(1 / 60); BL.renderer.render = R; }; on(600); if (run && day < 300) E.flood = 1; BL.settle(); const c = document.getElementById('c'), cv = document.createElement('canvas'); cv.width = 320; cv.height = 240; const g = cv.getContext('2d'), look = () => { BL.tick(1 / 60); BL.u.uFlake.value = BL.u.uMote.value = 0; g.drawImage(c, 0, 0, 320, 240); return g.getImageData(0, 0, 320, 240).data; };
  const a = look(); on(180); if (run && day < 300) BL.events.flood = 1; BL.settle(); const b = look(); let n = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 3) n++; window.LAST = c.toDataURL('image/jpeg', .9); return { moved: n / (320 * 240), wet: best / 24, flood: BL.u.uFlood.value }; }"""
def main():
    q = sys.argv[1] if len(sys.argv) > 1 else 'q=solo'; bad = []; s = serve(); A = pathlib.Path(__file__).resolve().parents[2] / 'badlands' / 'audio'; L = json.loads((A / 'sounds.json').read_text())
    def want(ok, what): print(('ok    ' if ok else 'WRONG ') + what, flush=True); bad.append(what) if not ok else None
    for f in [n + str(i) for n in ('wade', 'dash') for i in range(1, 7)]:
        y = np.frombuffer(subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', str(A / f'{f}.mp3'), '-f', 'f32le', '-ac', '1', '-ar', '44100', '-'], capture_output=True, check=True).stdout, np.float32); n = np.abs(np.fft.rfft(y)) ** 2; h = np.fft.rfftfreq(len(y), 1 / 44100); low = n[(h > 80) & (h < 600)].sum() / n[h > 80].sum(); want(f in L and L[f]['who'] and low < .1 and .3 < len(y) / 44100 < 1 and abs(y).max() > .3 and max(abs(y[:40]).max(), abs(y[-40:]).max()) < .03, f'{f}: {len(y) / 44100:.2f} s, loudest {abs(y).max():.2f}, begins and ends still, {low:.0%} of it under 600 Hz (the gloop of the first ones: 62 to 88 %)')
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox', '--mute-audio']); pg = b.new_page(viewport={'width': 64, 'height': 36}); pg.set_default_timeout(400000)
        pg.goto(f'http://127.0.0.1:{s.server_address[1]}/badlands/?hold=1&fresh=1&fix=1&dome=128&novisit=1&{q}'); pg.wait_for_function('window.BL && (BL.ready || BL.dead)')
        n = pg.evaluate(NEAR); want(n['dry'] == 400 and -1 < n['lo'] and n['hi'] <= .009 and not n['none'], f"on a fair day the bank of a creek knows that water is near, so the splashes are fetched before the first foot is in: {n}")
        for size in ('hare', 'person'):
            for flood in (0, 1):
                r = [x for n in range(8) for x in pg.evaluate(WALK, [size, flood, n])]; w = [d for n, d in r if n == 'wade']; l = [d for n, d in r if n == 'step']; print(f"      {size}, {'the creeks run' if flood else 'a fair day'}: {len(w)} steps in water, {min(w):.2f} to {max(w):.2f} m deep, {len(l)} on land")
                want(len(w) > 8 and min(w) > 0, 'a splash only where there is water'); want(len(l) > 8 and max(l) <= .009, 'and on land a foot on clay')
        # a run has the fuller splashes; on ice there is nothing to hear, and dry land sounds as ever
        r = [x for n in range(8) for x in pg.evaluate(WALK, ['hare', 0, n, 12])]; w = {n for n, d in r if d > .008}; want(w == {'dash'}, f'a hare that runs through a creek makes the fuller splash: {sorted(w)}')
        pg.evaluate("BL.sky.doy = 359"); r = [x for n in range(8) for v in (3.5, 12) for x in pg.evaluate(WALK, ['hare', 0, n, v])]; want(len(r) > 20 and not [1 for n, d in r if d > .008 or n != 'step'], f'in winter no sound on the ice, and {len(r)} steps on the land beside it')
        pg.close()
        # does the water move, and does the ice lie still? A creek looked at from straight above, twice, three seconds apart
        pg = b.new_page(viewport={'width': 320, 'height': 240}); pg.set_default_timeout(400000); pg.goto(f'http://127.0.0.1:{s.server_address[1]}/badlands/?hold=1&fresh=1&fix=1&dome=128&novisit=1&shots=1&album=0&place=3&t=13&{q}'); pg.wait_for_function('window.BL && (BL.ready || BL.dead)')
        for day, name, still in ((140, 'spring', False), (209, 'summer', False), (359, 'winter', True)):
            for run in (False, True):
                m = pg.evaluate(ICE, [day, run]); want((m['moved'] < .002 if still else m['moved'] > .02) and m['wet'] > .8, f"{name}{', right after a storm that made the creeks run' if run else ''}: {m['moved']:.1%} of the picture of the creek changes in three seconds (creek under {m['wet']:.0%} of it, running {m['flood']:.2f})")
        want(not pg.evaluate('BL.faults.length'), 'no fault'); b.close()
    s.shutdown(); print('PASS' if not bad else 'FAIL: ' + '; '.join(bad)); sys.exit(bool(bad))
if __name__ == '__main__': main()
