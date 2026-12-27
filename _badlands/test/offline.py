"""What one sees without the internet (Meta's store: VRC.Quest.Functional.7).
usage: python3 _badlands/test/offline.py OUTDIR [query, q=solo&scale=.4]
1. The page has been open once, and there is no connection the next time: it must say that it needs the internet, and come up by itself when the connection is back. Pictures: none.jpg, none-phone.jpg.
2. The connection goes while the land is being laid out, in an emulated Quest 3 that went in by itself: the page and the waiting place must say so (cut.jpg), and the loading must go on by itself afterwards.
Exits non-zero if something is not so."""
import base64, functools, http.server, os, pathlib, sys, threading, time
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parents[2]; out = pathlib.Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True); q = sys.argv[2] if len(sys.argv) > 2 else 'q=solo&scale=.4'
class Q(http.server.SimpleHTTPRequestHandler):
    cut = False; after = None; seen = []
    def log_message(self, *a): pass
    def do_GET(self):
        if Q.after and Q.after in self.path: Q.cut = True
        if Q.cut: Q.seen.append(self.path); self.close_connection = True; self.connection.close(); return
        super().do_GET()
    do_HEAD_ = http.server.SimpleHTTPRequestHandler.do_HEAD
    def do_HEAD(self):
        if Q.cut: self.close_connection = True; self.connection.close(); return
        self.do_HEAD_()
    def finish(self):
        try: super().finish()
        except (OSError, ValueError): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=str(ROOT))); srv.handle_error = lambda *a: None; threading.Thread(target=srv.serve_forever, daemon=True).start(); base = f'http://127.0.0.1:{srv.server_address[1]}/badlands/'
IWER = open(ROOT / '_vr/test/lib/iwer.min.js').read() + """
;window.dev = new IWER.XRDevice(IWER.metaQuest3, { stereoEnabled: true }); dev.installRuntime({ forceInstall: true }); dev.position.set(0, 1.62, 0);
const hook = setInterval(() => { if (!window.BL || !BL.waitDraw || !BL.waiting) return; clearInterval(hook); const f = BL.waitDraw; BL.waitDraw = (t, xf) => { f(t, xf); if (BL.cut && BL.waiting.dim === 0) window.CUT = [BL.waiting.line, window.CUT ? CUT[1] : document.getElementById('c').toDataURL('image/jpeg', .9)]; }; }, 5);"""
bad = []; say = lambda ok, t: (print(('ok   ' if ok else 'BAD  ') + t, flush=True), bad.append(t) if not ok else None)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox', '--mute-audio', '--autoplay-policy=no-user-gesture-required'])
    pg = b.new_context(viewport={'width': 1280, 'height': 720}).new_page(); pg.set_default_timeout(120000)
    pg.goto(base + '?sw=1&sessions=1'); pg.evaluate('navigator.serviceWorker.ready.then(() => 1)'); Q.cut = True; pg.reload(); t = pg.inner_text('main'); say('needs the internet' in t and 'Jackalope in the Badlands' in t, 'no connection: ' + ' | '.join(x for x in t.split('\n') if x)); pg.screenshot(path=str(out / 'none.jpg'), type='jpeg', quality=90)
    pg.set_viewport_size({'width': 390, 'height': 780}); pg.screenshot(path=str(out / 'none-phone.jpg'), type='jpeg', quality=90); say(pg.evaluate('document.documentElement.scrollHeight <= innerHeight + 1'), 'it fits on a phone'); pg.set_viewport_size({'width': 1280, 'height': 720}); say(pg.evaluate('caches.keys().then(k => k.length)') == 0, 'no copy of anything is kept')
    t0 = time.time(); Q.cut = False; pg.wait_for_function('!!window.BL'); say(True, f'the connection is back, and the page came up by itself after {time.time() - t0:.1f} s'); pg.context.close()
    pg = b.new_context(viewport={'width': 1200, 'height': 640}).new_page(); pg.set_default_timeout(900000); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:600])); pg.add_init_script(IWER); Q.after = 'surfaces.json'
    pg.goto(f'{base}?app=1&shots=1&fresh=1&place=1&t=9&{q}'); pg.wait_for_function('window.CUT || window.BL && (BL.ready || BL.dead)'); say(pg.evaluate('!!window.CUT && !BL.ready && !BL.dead'), 'the connection goes while the land is laid out, and it waits'); time.sleep(3)
    c = pg.evaluate('window.CUT || ["", ""]'); say('needs the internet' in c[0], 'in the headset: ' + c[0]); (out / 'cut.jpg').write_bytes(base64.b64decode(c[1].split(',')[-1])); n = pg.inner_text('#note'); say('needs the internet' in n, 'on the page: ' + n)
    k = len(Q.seen); Q.after = None; Q.cut = False; pg.wait_for_function('BL.ready || BL.dead'); say(not pg.evaluate('BL.dead || ""') and pg.evaluate('BL.cut') == 0, f"the connection is back, and the land stands ({k} requests had failed) {pg.evaluate('BL.dead || String()')}"); say(not errs, 'no errors ' + str(errs[:2])); b.close()
print('PASS' if not bad else 'FAILED'); sys.exit(1 if bad else 0)
