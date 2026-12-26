"""Starts the page as a package from Meta's store would, in an emulated Quest 3 (IWER, borrowed from _vr/test/lib), and watches the way in, the menu and the way out.
usage: [PC=1] [W=1200 H=640] python3 _badlands/test/wait.py OUTDIR [query, q=solo&scale=.4]
1. ?app=1 goes in by itself. How long until the first picture that turns with the head (Meta: within 4 seconds), and the longest time without a new one while the land is laid out.
   Pictures of both eyes on the way: OUTDIR/wait1.jpg, wait2.jpg, wait3.jpg, and the land when it stands: land.jpg.
2. The headset's menu opens: clock, animals and player must stand still, buttons count for nothing, the pictures go on and follow the head. Then all of it goes on.
Exits non-zero if something is not so. All of it runs without a graphics chip, so the times say how things are divided, not how long a headset takes."""
import base64, functools, http.server, json, os, pathlib, socketserver, sys, threading, time
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parents[2]; out = pathlib.Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True); q = sys.argv[2] if len(sys.argv) > 2 else 'q=solo&scale=.4'
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.ThreadingTCPServer(('127.0.0.1', 0), functools.partial(Q, directory=str(ROOT))); srv.daemon_threads = True; threading.Thread(target=srv.serve_forever, daemon=True).start()
SETUP = open(ROOT / '_vr/test/lib/iwer.min.js').read() + """
;window.dev = new IWER.XRDevice(IWER.metaQuest3, { stereoEnabled: true }); dev.installRuntime({ forceInstall: true }); dev.position.set(0, 1.62, 0);""" + ("Object.defineProperty(navigator, 'userAgent', { configurable: true, get: () => 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36' });" if os.environ.get('PC') else "") + """
window.SEEN = { first: 0, last: 0, gap: 0, n: 0, shots: {}, at: '' };
const hook = setInterval(() => { if (!window.BL || !BL.waitDraw || !BL.waiting) return; clearInterval(hook); const f = BL.waitDraw; BL.waitDraw = (t, xf) => { const n = performance.now(), S = SEEN; if (S.last && n - S.last > S.gap) { S.gap = n - S.last; S.at = BL.loading; } S.last = n; if (!S.first) S.first = n; S.n++; f(t, xf); for (const [k, v] of [['wait1', .12], ['wait2', .5], ['wait3', .85]]) if (!S.shots[k] && BL.waiting.shown > v) S.shots[k] = document.getElementById('c').toDataURL('image/jpeg', .9); }; }, 5);
window.F = n => new Promise(ok => { const a = BL.frameN + n; const t = setInterval(() => { if (BL.frameN >= a) { clearInterval(t); ok(); } }, 10); });
window.BTN = (h, b, v) => dev.controllers[h].updateButtonValue(b, v); window.STICK = (h, x, y) => dev.controllers[h].updateAxes('thumbstick', x, y);
window.NOW = () => ({ hours: +BL.sky.hours.toFixed(5), x: +BL.me.x.toFixed(3), z: +BL.me.z.toFixed(3), now: +BL.now.toFixed(3), place: BL.me.place, size: BL.me.size, beasts: BL.beasts.all.filter(b => b.kind !== 'hare').reduce((a, b) => a + b.x + b.z + b.yaw, 0).toFixed(3), yaw: +BL.head.yaw.toFixed(3), n: BL.frameN });"""
bad = []; say = lambda ok, t: (print(('ok   ' if ok else 'BAD  ') + t, flush=True), bad.append(t) if not ok else None)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox', '--mute-audio', '--autoplay-policy=no-user-gesture-required']); pg = b.new_context(viewport={'width': int(os.environ.get('W', 1200)), 'height': int(os.environ.get('H', 640))}).new_page(); pg.set_default_timeout(900000); logs = []
    pg.on('console', lambda m: logs.append(m.type + ': ' + m.text[:600]) if m.type == 'error' and '404' not in m.text else None); pg.on('pageerror', lambda e: logs.append('PAGEERROR ' + str(e)[:900])); pg.add_init_script(SETUP)
    pg.goto(f'http://127.0.0.1:{srv.server_address[1]}/badlands/index.html?app=1&shots=1&fresh=1&place=1&t=9&{q}'); pg.wait_for_function('window.BL && (BL.ready || BL.dead)'); S = pg.evaluate('({ ...SEEN, dead: BL.dead || "", xr: !!BL.xr, ready: performance.now() })')
    for k, v in S.pop('shots').items(): (out / f'{k}.jpg').write_bytes(base64.b64decode(v.split(',')[1]))
    say(S['xr'] and not S['dead'], f"it went in by itself, way {pg.evaluate('BL.way')}, quality {pg.evaluate('BL.tier.id')} {S['dead']}"); say(0 < S['first'] < 4000, f"first picture after {S['first'] / 1000:.1f} s"); print(f"     {S['n']} pictures while loading, the longest gap {S['gap'] / 1000:.1f} s ({S['at']}), the land after {S['ready'] / 1000:.1f} s")
    pg.evaluate('F(24)'); d = pg.evaluate('new Promise(ok => { const f = BL.stats; BL.stats = (...a) => { f(...a); BL.stats = f; ok(document.getElementById("c").toDataURL("image/jpeg", .9)); }; })'); (out / 'land.jpg').write_bytes(base64.b64decode(d.split(',')[1]))
    r = pg.evaluate("""async () => { STICK('left', 0, -1); await F(6); const a = NOW(); dev.updateVisibilityState('visible-blurred'); await F(3); const b = NOW(), snd = BL.ear.ctx ? BL.ear.ctx.state : 'none'; BTN('right', 'b-button', 1); BTN('left', 'y-button', 1); dev.quaternion.set(0, .38268, 0, .92388); await F(6); BTN('right', 'b-button', 0); BTN('left', 'y-button', 0); await F(2); const c = NOW(); dev.updateVisibilityState('visible'); await F(8); const d = NOW(); STICK('left', 0, 0); return [a, b, c, d, snd, BL.faults]; }"""); a, b1, c, d, snd, faults = r
    still = lambda p, q: all(p[k] == q[k] for k in ('hours', 'x', 'z', 'now', 'place', 'size', 'beasts'))
    say(still(b1, c), 'the menu is open, and nothing moves' + ('' if still(b1, c) else ': ' + json.dumps([b1, c]))); say(c['n'] - b1['n'] >= 8 and abs(c['yaw'] - b1['yaw']) > .5, 'but the pictures go on and follow the head'); say(d['now'] > c['now'] and (d['x'] != c['x'] or d['z'] != c['z']), 'the menu is closed, and it goes on'); say(snd in ('suspended', 'none'), 'sound with the menu open: ' + snd); say(not faults, 'faults: ' + json.dumps(faults))
    r = pg.evaluate("async () => { await BL.xr.end(); await new Promise(ok => setTimeout(ok, 1200)); return [!!BL.xr, document.getElementById('vr').disabled, document.getElementById('note').textContent, BL.faults]; }"); say(not r[0] and not r[1] and not r[3], 'out again: ' + r[2]); b.close()
for l in logs[:8]: print('  ', l)
say(not logs, 'no errors on the page'); print('PASS' if not bad else 'FAILED'); sys.exit(1 if bad else 0)
