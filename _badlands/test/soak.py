"""A long day out, without drawing it: someone wanders, looks about, changes size, calls storms and seasons, and the page must never trip.
usage: python3 _badlands/test/soak.py [minutes for each season, 12]      Prints what was met, how many animals there were, and every error. Exits non-zero if there was one."""
import json, pathlib, sys
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent)); from look import serve
from playwright.sync_api import sync_playwright
JS = r"""async ([day, hour, mins, seed]) => { const nop = () => { }; if (!window.QUIET) { window.QUIET = 1; BL.renderer.render = nop; for (const k of ['skyPress', 'hillStep', 'cloudStep', 'sheetStep', 'castStep', 'groundStep', 'stats', 'keep']) BL[k] = nop; }
  let s = seed; const R = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }, key = (c, d) => dispatchEvent(new KeyboardEvent(d ? 'keydown' : 'keyup', { code: c })), tap = c => { key(c, 1); key(c, 0); }, err = {}, dt = .05, me = BL.me, all = BL.beasts.all; let turn = 0, n0 = all.length, most = 0, bad = 0, t0 = performance.now(), sizes = 0;
  BL.sky.doy = day; BL.setTime(hour); const N = Math.round(mins * 60 / dt), seen = {}; key('KeyW', 1); for (let i = 0; i < N; i++) { if (i % 40 === 0) turn = (R() - .5) * 1.6; me.yaw += turn * dt; if (i % 600 === 0) { const run = R() < .4; key('ShiftLeft', run); } if (i % 1500 === 750) tap('Digit' + (1 + Math.floor(R() * 9))); if (i % 4000 === 2000) { tap('KeyG'); sizes++; } if (i % 5200 === 5100) tap('KeyT'); if (i % 9000 === 8900) tap('KeyL'); if (i % 9000 === 8950) tap('KeyL');
    if (i % 3000 === 1000 && !BL.events.rut.on) { const h = BL.life.herds.filter(q => q.kind === 'bison' && q.m.length > 5).sort((p, q) => p.d - q.d)[0]; if (h && h.d < 400 && me.size !== 'giant') BL.startRut(h); } if (i % 7000 === 3000) BL.callDevil(); if (i % 9000 === 4000) BL.callSled(); if (i === Math.floor(N * .7)) tap('Digit7'); if (i === Math.floor(N * .72)) for (let k = 0; k < 1; k++) BL.setTime(23);
    try { BL.tick(dt); } catch (e) { bad++; const m = String(e.stack || e).split('\n').slice(0, 3).join(' | ').slice(0, 420); err[m] = (err[m] || 0) + 1; key('KeyW', 1); }
    if (!isFinite(me.x + me.y + me.z + me.yaw)) { err['not a number: where you are, step ' + i] = 1; break; } if (all.length > most) most = all.length; if (i % 2000 === 0) await new Promise(ok => setTimeout(ok, 0)); }
  key('KeyW', 0); key('ShiftLeft', 0); return { day: BL.clock(), ms: +((performance.now() - t0) / N).toFixed(2), animals: [n0, all.length, most], met: Object.keys(BL.book.got).length, which: Object.keys(BL.book.got).join(' '), errors: err, bad, faults: BL.faults.slice(0, 3) }; }"""
if __name__ == '__main__':
    mins = float(sys.argv[1]) if len(sys.argv) > 1 else 12; s = serve(); fail = 0
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox', '--mute-audio']); pg = b.new_page(viewport={'width': 160, 'height': 100}); pg.on('pageerror', lambda e: print('PAGE ERROR', str(e)[:600])); pg.set_default_timeout(1200000)
        pg.goto(f'http://127.0.0.1:{s.server_address[1]}/badlands/?hold=1&shots=1&fresh=1&dome=256&day=140'); pg.wait_for_function('window.BL && (BL.ready || BL.dead)')
        for k, (day, hour) in enumerate(((140, 17), (209, 13), (283, 6), (359, 15))):
            r = pg.evaluate(JS, [day, hour, mins, 1234 + k * 77]); fail += r['bad'] + len(r['faults']); print(json.dumps(r)[:1500], flush=True)
        b.close()
    s.shutdown(); sys.exit(1 if fail else 0)
