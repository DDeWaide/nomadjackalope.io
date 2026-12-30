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
# a headset alone has a rule of its own (soloPace). Its picture begins at step 4, eighty percent, and is never smaller than step 6, seventy
SOLO = [
    dict(name='headset alone, no misses: grows to full size', gap='13.9', secs=120, want=(1, 0, False), pace=72),
    dict(name='headset alone, one picture in sixteen late whatever is drawn: left as it is', gap='i % 16 ? 13.9 : 27.8', secs=300, want=(4, 0, False), pace=72, quiet=True),
    dict(name='headset alone, the clock turned for a minute, half pace: left as it is', gap='27.8', rush=True, secs=60, want=(4, 0, False), pace=72, quiet=True),
    dict(name='headset alone, pixels are late: fits from step 5', gap='m.view < 5 && i % 3 === 0 ? 27.8 : 13.9', secs=300, near=True, want=(5, 0, False), pace=72),
    dict(name='headset alone, pixels are late above step 3: fits there', gap='m.view < 3 && i % 3 === 0 ? 27.8 : 13.9', secs=300, near=True, want=(3, 0, False), pace=72),
    dict(name='headset alone, plants are late: fits from thinning 1', gap='m.shed < 1 && i % 3 === 0 ? 27.8 : 13.9', secs=60, want=(4, 1, False), pace=72),
    dict(name='headset alone, nothing helps: everything is given back', gap='i % 3 ? 13.9 : 27.8', secs=66, want=(4, 0, False), pace=72),
    dict(name='headset alone, the page itself is late: left as it is', gap='i % 4 ? 13.9 : 27.8', page='i % 4 ? 3 : 20', secs=120, want=(1, 0, False), pace=72),
]

JS = """(c) => { const real = performance.now.bind(performance), t0 = real() + 1e7, m = BL.meter, own0 = BL.own, V = [1, .88, .76, .66, .56]; let t = t0, i = 0; performance.now = () => t;
  const gap = new Function('i', 'm', 'V', 'return ' + c.gap), chip = new Function('m', 'V', 'return ' + (c.chip || '0')), log = [];
  BL.xr = { inputSources: [], frameRate: c.rate }; BL.own = !!c.own;
  Object.assign(m, { view: 1, wait: 6, bad: 0, good: 0, noHelp: 0, locked: false, noView: false, noShed: false, kind: '', upKind: '', avoid: '', need: 15, upAt: -1e9, pace: 0, last: 0, win: [], mark: t, n: 0, i: 0 });
  BL.setShed(c.shed || 0); if (c.solo) Object.assign(m, { view: 4, need: 5, from: 0, shedAt: 0, viewOff: 0, shedOff: 0, busy: false }); const page = new Function('i', 'return ' + (c.page || '1')); BL.sky.rush = c.rush ? 1 : 0; let was = m.view + '/' + m.shed;
  try { for (; t - t0 < c.secs * 1000; i++) { BL.chip.ms = chip(m, V); t += gap(i, m, V); BL.t0 = t - page(i); BL.stats(.011, {});
      const st = m.view + '/' + m.shed + (m.locked ? ' left alone' : ''); if (st !== was) { log.push(Math.round((t - t0) / 1000) + ' s ' + st); was = st; } }
    return { view: m.view, shed: m.shed, locked: m.locked, pace: m.rate, log }; }
  finally { performance.now = real; BL.xr = null; BL.own = own0; BL.chip.ms = 0; m.locked = false; m.view = 1; BL.setShed(0); BL.sky.rush = 0; } }"""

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
                r = pg.evaluate(JS, dict({k: v for k, v in c.items() if k not in ('want', 'pace', 'quiet', 'near')}, **(dict(solo=True, own=True, rate=72) if tier == 'solo' else {}))); got = (r['view'], r['shed'], r['locked'])
                ok = (got == c['want'] or c.get('near') and got[1:] == c['want'][1:] and abs(got[0] - c['want'][0]) < 2) and r['pace'] == c['pace'] and not (c.get('quiet') and r['log']); bad += not ok
                print(('ok   ' if ok else 'FAIL ') + c['name']); print('       ends picture step %d, thinning %d%s, pace %d' % (r['view'], r['shed'], ', left alone' if r['locked'] else '', r['pace']) + ('' if ok else '   wanted %s pace %d' % (c['want'], c['pace'])))
                if r['log']: print('       ' + ', '.join(r['log']))
            pg.close()
        b.close()
    print('PASS' if not bad else 'FAIL: %d of %d' % (bad, len(CASES) + len(SOLO))); sys.exit(1 if bad else 0)

if __name__ == '__main__': main()
