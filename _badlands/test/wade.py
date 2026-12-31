"""Do feet in the creek sound like water, and feet on land like land?   python3 _badlands/test/wade.py [query, q=solo]
As a hare and as a person one walks straight through eight creeks, on a fair day and while they run after a storm. Whatever is played for a foot is written down with the depth of the water at that spot, taken once more from
the page's own ground and level. On the dry bank of a creek BL.deep must say how far above the water one stands (more than -1), for that is when the splashes are fetched. Also: is each splash there, and does it sound like water (a sound of its own, louder than nought, no click at its start or end)?"""
import json, pathlib, subprocess, sys
import numpy as np
from look import serve
from playwright.sync_api import sync_playwright
WALK = r"""([size, flood, n0]) => { const W = BL.world, A = W.wa, me = BL.me, out = []; let k = 11 + n0 * 131; const rnd = () => (k = (k * 16807) % 2147483647) / 2147483647; let x, z;
  for (let t = 0; t < 1e6; t++) { const i = 200 + Math.floor(rnd() * (W.w - 400)), j = 200 + Math.floor(rnd() * (W.h - 400)); x = (i + rnd()) * W.cell - W.hx; z = (j + rnd()) * W.cell - W.hz; if (BL.deep(x, z) > .06) break; }
  BL.u.uFlood.value = flood; BL.setSize(size, true); let best = [1e9]; for (let a = 0; a < 6.28; a += .1) { let m = 0; for (let s = -14; s <= 14; s++) m += Math.abs(W.ground(x + s * Math.sin(a), z + s * Math.cos(a), 1) - W.ground(x, z, 1)); if (m < best[0]) best = [m, a]; }
  const a = best[1], play = BL.play; BL.play = n => { if (/^(wade|step)/.test(n)) out.push([n.replace(/\d/, ''), +BL.deep(me.x, me.z).toFixed(3)]); return Promise.resolve(null); };
  BL.goTo(x - 14 * Math.sin(a), z - 14 * Math.cos(a), Math.atan2(-Math.sin(a), -Math.cos(a)) * 57.29578); const v = size === 'hare' ? 3.5 : 1.4; for (let t = 0; t < 28 / v; t += 1 / 60) { me.x += v / 60 * Math.sin(a); me.z += v / 60 * Math.cos(a); me.walked += v / 60; me.speed = v; BL.feetHeard(); } BL.play = play; BL.u.uFlood.value = 0; me.speed = 0; return out; }"""
NEAR = r"""() => { const W = BL.world; let k = 77, dry = 0, lo = 9, hi = -9, none = 0; const rnd = () => (k = (k * 16807) % 2147483647) / 2147483647, s = {}; BL.u.uFlood.value = 0; for (let t = 0; t < 4e5 && dry < 400; t++) { const x = (rnd() - .5) * 2 * (W.hx - 300), z = (rnd() - .5) * 2 * (W.hz - 300); if (!W.waterAt(x, z)) { if (BL.deep(x, z) !== -1) none++; continue; } W.spot(x, z, 1, s); if (s.pool > .45) continue; dry++; const d = BL.deep(x, z); lo = Math.min(lo, d); hi = Math.max(hi, d); } return { dry, lo, hi, none }; }"""
def main():
    q = sys.argv[1] if len(sys.argv) > 1 else 'q=solo'; bad = []; s = serve(); A = pathlib.Path(__file__).resolve().parents[2] / 'badlands' / 'audio'; L = json.loads((A / 'sounds.json').read_text())
    def want(ok, what): print(('ok    ' if ok else 'WRONG ') + what, flush=True); bad.append(what) if not ok else None
    for i in range(1, 5):
        y = np.frombuffer(subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', str(A / f'wade{i}.mp3'), '-f', 'f32le', '-ac', '1', '-ar', '44100', '-'], capture_output=True, check=True).stdout, np.float32); want(f'wade{i}' in L and 'CC0' in L[f'wade{i}']['who'] and .3 < len(y) / 44100 < 1 and abs(y).max() > .3 and max(abs(y[:40]).max(), abs(y[-40:]).max()) < .03, f'splash {i}: {len(y) / 44100:.2f} s, loudest {abs(y).max():.2f}, begins and ends still')
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox', '--mute-audio']); pg = b.new_page(viewport={'width': 64, 'height': 36}); pg.set_default_timeout(400000)
        pg.goto(f'http://127.0.0.1:{s.server_address[1]}/badlands/?hold=1&fresh=1&fix=1&dome=128&novisit=1&{q}'); pg.wait_for_function('window.BL && (BL.ready || BL.dead)')
        n = pg.evaluate(NEAR); want(n['dry'] == 400 and -1 < n['lo'] and n['hi'] <= .009 and not n['none'], f"on a fair day the bank of a creek knows that water is near, so the splashes are fetched before the first foot is in: {n}")
        for size in ('hare', 'person'):
            for flood in (0, 1):
                r = [x for n in range(8) for x in pg.evaluate(WALK, [size, flood, n])]; w = [d for n, d in r if n == 'wade']; l = [d for n, d in r if n == 'step']; print(f"      {size}, {'the creeks run' if flood else 'a fair day'}: {len(w)} steps in water, {min(w):.2f} to {max(w):.2f} m deep, {len(l)} on land")
                want(len(w) > 8 and min(w) > 0, 'a splash only where there is water'); want(len(l) > 8 and max(l) <= .009, 'and on land a foot on clay')
        b.close()
    s.shutdown(); print('PASS' if not bad else 'FAIL: ' + '; '.join(bad)); sys.exit(bool(bad))
if __name__ == '__main__': main()
