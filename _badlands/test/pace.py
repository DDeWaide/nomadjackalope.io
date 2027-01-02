"""Plays frame patterns to the rules that draw less when frames are missed, and checks what they decide.   python3 _badlands/test/pace.py
No headset and no drawing: the page is held, its clock is stepped by hand, and BL.stats is fed the gaps between frames.
Each case says what machine it is (a headset's own browser, or a desk machine with or without the graphics chip's clock),
how long a frame takes for a given picture step and plant thinning, and where the rules must end up. near: a step beside it will do, since the rules try the next one now and then.
Exits non-zero on a miss."""
import functools, http.server, pathlib, sys, threading
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parents[2]

LATE = 'i % 5 ? 13.9 : 27.8'          # 72 a second with every fifth frame missed
CASES = [
    dict(name='desk, no chip clock, steady 90', gap='11.1', secs=60, want=(1, 0, False), pace=90),
    dict(name='desk, no chip clock, link at half pace (45 of 90)', gap='22.2', secs=90, want=(1, 0, True), pace=90),
    dict(name='desk, chip clock 3 ms, link at half pace', gap='22.2', chip='3', secs=90, want=(1, 0, False), pace=90, quiet=True),
    dict(name='desk, no chip clock, every fifth frame missed at 72', gap=LATE, secs=90, want=(1, 0, True), pace=72),
    dict(name='desk, chip clock 3 ms, every fifth frame missed', gap=LATE, chip='3', secs=90, want=(1, 0, False), pace=72, quiet=True),
    dict(name='desk, chip clock 3 ms, plants thinned on an earlier visit', gap='13.9', chip='3', shed=2, secs=60, want=(1, 0, False), pace=72),
    dict(name='desk, chip clock, pixels are late: fits from picture step 3', gap='m.view < 3 ? 27.8 : 13.9', chip='12 * V[m.view - 1] * V[m.view - 1]', secs=200, want=(3, 0, False), pace=72),
    dict(name='desk, chip clock, plants are late: fits from thinning 2', gap='m.shed < 2 ? 27.8 : 13.9', chip='m.shed < 2 ? 12 : 5', secs=75, want=(1, 2, False), pace=72),
]
# A headset alone has a rule of its own (soloPace). Its picture begins at step 4, 80 %, and is never smaller than step 9, 50 %. late: how many of the beats may go by without a new picture over the last minute at the most, in percent.
# chip: how long its chip takes for a picture, from the size S, the rim's step R (1 the finest) and the thinning T (1 all the plants). The time that is too long for one beat is carried on until a whole beat is lost: that is how Damon's Quest 3
# behaved in the speed test of December 30, 2026 (15.2 ms a picture gave 65.7 a second, 22 ms 45.4)
# So it is counted in beats there. His forty-five minutes of January 2, 2027 showed the other way, and it is the usual one: at 16.4 ms a picture every one of them comes after 16.4 ms, 61 a second, and hardly a whole beat is lost (even)
def even(t): return 'Math.max(13.9, (%s)) * (.985 + .03 * ((i * 7919) %% 101) / 101)' % t
def chip(fixed, dots, plants=0): return '(m.debt = Math.max(0, (m.debt || 0) + (%s + %s * S * S * R + %s * T) * (.97 + .06 * ((i * 7919) %% 101) / 101) - 13.9), m.debt >= 13.9 ? (m.debt -= 13.9, 27.8) : 13.9)' % (fixed, dots, plants)
SOLO = [
    dict(name='headset alone, no misses: grows to full size', gap='13.9', secs=200, want=(1, 0, False), pace=72),
    dict(name='headset alone, one picture in twenty-six late whatever is drawn: left as it is', gap='i % 26 ? 13.9 : 27.8', secs=300, want=(4, 0, False), pace=72, quiet=True),
    dict(name='headset alone, one picture in twelve late whatever is drawn: tried, and given back', gap='i % 12 ? 13.9 : 27.8', secs=400, want=(4, 0, False), pace=72),
    dict(name='headset alone, a chip that is late in every picture above 68 %: backs off within ten seconds and stays', gap=chip(4, 25), secs=14, want=(6, 0, False), near=True, pace=72),
    dict(name='the same after ten minutes: hardly a beat is empty', gap=chip(4, 25), secs=600, want=(6, 0, False), near=True, pace=72, late=5),
    dict(name='headset alone, 15 ms a picture at 80 %: smaller until it fits', gap=chip(6, 15.5), secs=600, want=(5, 0, False), near=True, pace=72, late=5),
    dict(name='headset alone, late at all sizes but the least: goes there, gives nothing back', gap=chip(6, 44), secs=600, want=(9, 0, False), near=True, pace=72, late=5),
    dict(name='headset alone, the least is still too much: plants are thinned as well, and stay so', gap=chip(5, 28, 6), secs=600, want=(9, 2, False), near=True, pace=72, late=6),
    dict(name='headset alone, a chip with time to spare: finds 93 %', gap=chip(3, 13), secs=600, want=(2, 0, False), near=True, pace=72, late=5),
    dict(name='headset alone, the clock turned for a minute, a few missed: left as it is', gap='i % 7 ? 13.9 : 27.8', rush=True, secs=60, want=(4, 0, False), pace=72, quiet=True),
    dict(name='headset alone, the clock turned for a minute, half of them missed: backs off', gap='27.8', rush=True, secs=20, want=(8, 0, False), pace=72, near=True),
    dict(name='headset alone, the page itself is late now and then: left alone, grows', gap='i % 4 ? 13.9 : 27.8', page='i % 4 ? 3 : 20', secs=200, want=(1, 0, False), pace=72),
    dict(name='headset alone, the page waits for the chip in most pictures: that counts', gap='m.view < 8 ? 27.8 : 13.9', page='m.view < 8 ? 24 : 4', secs=60, want=(8, 0, False), pace=72, near=True),
    dict(name='what the rain left standing (January 2, 2027): a steady 61 a second at 87 %, smooth again within six seconds', gap=even('4.4 + 18.2 * S * S * R'), begin=3, secs=21, want=(5, 0, False), near=True, pace=72, smooth=6),
    dict(name='after the lights: 150 s far too dear, then an ordinary night. Back to the usual size within 25 seconds', gap=even('s < 150 ? 5 + 36 * S * S * R : 4.4 + 12.4 * S * S * R'), each='BL.visit.on = s < 150', secs=175, want=(2, 0, False), near=True, pace=72, late=5),
    dict(name='the same, and one picture in forty is late all the time, as in his run', gap='i % 40 ? ' + even('s < 150 ? 5 + 36 * S * S * R : 4.4 + 12.4 * S * S * R') + ' : 27.8', each='BL.visit.on = s < 150', secs=175, want=(2, 0, False), near=True, pace=72),
    dict(name='another place after one that was far too dear: begins at the usual size', gap=even('s < 60 ? 4.4 + 44 * S * S * R : 4.4 + 12.4 * S * S * R'), each='BL.me.x = s < 60 ? 0 : 900', secs=66, want=(4, 0, False), near=True, pace=72),
    dict(name='headset alone, plants are late, one in nine: fits from thinning 1, the size comes back', gap='m.shed < 1 && i % 9 === 0 ? 27.8 : 13.9', secs=44, want=(4, 1, False), pace=72, near=True),
]

JS = """(c) => { const real = performance.now.bind(performance), t0 = real() + 1e7, m = BL.meter, own0 = BL.own, V = [1, .88, .76, .66, .56]; let t = t0, i = 0; performance.now = () => t;
  const late = [], gap = new Function('i', 'm', 'V', 'S', 'R', 'T', 's', 'return ' + c.gap), each = new Function('s', c.each || ''), at0 = BL.me.x, chip = new Function('m', 'V', 'return ' + (c.chip || '0')), log = [];
  BL.xr = { inputSources: [], frameRate: c.rate }; BL.own = !!c.own;
  Object.assign(m, { view: 1, wait: 6, bad: 0, good: 0, noHelp: 0, locked: false, noView: false, noShed: false, kind: '', upKind: '', avoid: '', need: 15, upAt: -1e9, pace: 0, last: 0, win: [], mark: t, n: 0, i: 0 });
  BL.setShed(c.shed || 0); if (c.solo) Object.assign(m, { view: c.begin || BL.tier.view, wait: 4, need: 5, from: 0, shedAt: 0, viewOff: 0, shedOff: 0, offFor: 45000, debt: 0, busy: false, turning: false, slow: [], home: BL.tier.view, px: undefined, on_: 0, hold: 0, holdAt: 0, holdFor: 20000, upFrom: 1 }); const page = new Function('i', 'm', 'return ' + (c.page || '1')); BL.sky.rush = c.rush ? 1 : 0; let was = m.view + '/' + m.shed;
  try { for (; t - t0 < c.secs * 1000; i++) { each((t - t0) / 1000); BL.chip.ms = chip(m, V); { const W = BL.sizes || [[1, 1]], w = W[m.view - 1] || W[0], g = gap(i, m, V, w[0], w[1] < .5 ? .9 : w[1] < .9 ? .78 : .64, [1, .8, .65, .5][m.shed], (t - t0) / 1000); t += g; late.push([t, g > 20 ? 1 : 0, g]); } BL.t0 = t - page(i, m); BL.stats(.011, {});
      const st = m.view + '/' + m.shed + (m.locked ? ' left alone' : ''); if (st !== was) { log.push(Math.round((t - t0) / 1000) + ' s ' + st); was = st; } }
    return { view: m.view, shed: m.shed, locked: m.locked, pace: m.rate, log, slow: (l => 1000 * l.length / l.reduce((a, b) => a + b[2], 0))(late.filter(q => q[0] - t0 > 1000 * (c.smooth || 0))), late: (l => 100 * l.reduce((a, b) => a + b[1], 0) / Math.max(1, l.length + l.reduce((a, b) => a + b[1], 0)))(late.filter(q => q[0] > t - 6e4 && true)) }; }
  finally { performance.now = real; BL.xr = null; BL.own = own0; BL.chip.ms = 0; m.locked = false; m.view = 1; BL.setShed(0); BL.sky.rush = 0; BL.me.x = at0; BL.visit.on = false; } }"""

def main():
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    s = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(ROOT))); threading.Thread(target=s.serve_forever, daemon=True).start()
    bad = 0
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox', '--mute-audio'])
        for tier, cases in (('low', CASES), ('solo', SOLO)):
            pg = b.new_page(viewport={'width': 640, 'height': 360}); pg.goto(f'http://127.0.0.1:{s.server_address[1]}/badlands/?hold=1&fresh=1&q={tier}')
            pg.wait_for_function('window.BL && (BL.ready || BL.dead)', timeout=240000)
            for c in cases:
                r = pg.evaluate(JS, dict({k: v for k, v in c.items() if k not in ('want', 'pace', 'quiet', 'near', 'late')}, **(dict(solo=True, own=True, rate=72) if tier == 'solo' else {}))); got = (r['view'], r['shed'], r['locked'])
                ok = (got == c['want'] or c.get('near') and got[2] == c['want'][2] and abs(got[0] - c['want'][0]) < 2 and (got[1] == c['want'][1] or c['want'][1] > 1 and abs(got[1] - c['want'][1]) < 2)) and r['pace'] == c['pace'] and not (c.get('quiet') and r['log']) and r['late'] <= c.get('late', 100) and not (c.get('smooth') and r['slow'] < 69.5); bad += not ok
                print(('ok   ' if ok else 'FAIL ') + c['name']); print('       ends picture step %d, thinning %d%s, pace %d, %.1f %% missed at the end%s' % (r['view'], r['shed'], ', left alone' if r['locked'] else '', r['pace'], r['late'], ', %.1f a second after %d s' % (r['slow'], c['smooth']) if c.get('smooth') else '') + ('' if ok else '   wanted %s pace %d' % (c['want'], c['pace'])))
                if r['log']: print('       ' + ', '.join(r['log']))
            pg.close()
        b.close()
    print('PASS' if not bad else 'FAIL: %d of %d' % (bad, len(CASES) + len(SOLO))); sys.exit(1 if bad else 0)

if __name__ == '__main__': main()
