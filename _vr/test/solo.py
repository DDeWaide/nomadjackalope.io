"""Fliegenpilz alone (fliegenpilz/vr/): what a store looks at and the visits in visit_fp.js do not.   python3 _vr/test/solo.py OUTDIR
1. Nothing of the other game is asked for: every request of a whole packing, from page to flight, stays inside fliegenpilz/. The app details file and its icons are as they should be.
2. A package starts by itself (?app=1): into the headset without a finger, the first picture within four seconds, the question by itself, and the next time straight on with his last view.
   My sessions opens by itself after a visit on a test address and tells the scenes and the slow moments.
3. No connection when it is opened: the page says so and comes up by itself. The connection goes in the middle of the packing: page and headset say so, and the packing goes on.
No graphics chip is needed (FAKE of alone.py), so nothing here says how it looks or how fast it is. A minute and a half. Exits non-zero if something is not so."""
import functools, http.server, json, pathlib, re, socketserver, struct, sys, threading, time
from playwright.sync_api import sync_playwright
HERE = pathlib.Path(__file__).resolve().parent; ROOT = HERE.parents[1]; out = pathlib.Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True); APP = json.loads((ROOT / '_vr/solo/app.json').read_text()); BASE = APP['address']
class Q(http.server.SimpleHTTPRequestHandler):
    cut = False; after = None; seen = []
    def log_message(self, *a): pass
    def gone(self):
        if Q.after and Q.after in self.path: Q.cut = True; Q.after = None
        if Q.cut: self.close_connection = True; self.connection.close()
        else: Q.seen.append(self.path)
        return Q.cut
    def do_GET(self): self.gone() or super().do_GET()
    def do_HEAD(self): self.gone() or super().do_HEAD()
    def finish(self):
        try: super().finish()
        except (OSError, ValueError): pass
srv = socketserver.ThreadingTCPServer(('127.0.0.1', 0), functools.partial(Q, directory=str(ROOT))); srv.daemon_threads = True; srv.handle_error = lambda *a: None; threading.Thread(target=srv.serve_forever, daemon=True).start(); URL = f'http://127.0.0.1:{srv.server_address[1]}'
FAKE = re.search(r'FAKE = r"""(.*?)"""', (HERE / 'alone.py').read_text(encoding='utf-8'), re.S).group(1)
IWER = FAKE + (HERE / 'lib/iwer.min.js').read_text(encoding='utf-8') + "\n;window.T0 = performance.now(); window.dev = new IWER.XRDevice(IWER.metaQuest3, { stereoEnabled: true }); dev.installRuntime({ forceInstall: true }); dev.position.set(0, 1.62, 0); { const t = setInterval(() => { if (window.VR && VR.heads > 0) { window.FIRST = performance.now(); clearInterval(t); } }, 5); }"
bad = []
def say(ok, t): print(('ok     ' if ok else 'WRONG  ') + t, flush=True); None if ok else bad.append(t)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox', '--mute-audio', '--autoplay-policy=no-user-gesture-required'])
    def page(xr, **k): c = b.new_context(viewport={'width': 1280, 'height': 720}, **k); g = c.new_page(); g.set_default_timeout(90000); g.errs = []; g.on('pageerror', lambda e: g.errs.append(str(e)[:300])); g.add_init_script(IWER if xr else FAKE); return g
    until = lambda g, js, ms=60000: g.wait_for_function(js, timeout=ms)
    # 1
    m = json.loads((ROOT / BASE.strip('/') / 'app.webmanifest').read_text()); size = lambda f: struct.unpack('>II', (ROOT / f.strip('/')).read_bytes()[16:24])
    say(all(size(i['src']) == tuple(map(int, i['sizes'].split('x'))) for i in m['icons']) and {i['sizes'] for i in m['icons']} == {'192x192', '512x512'}, 'icons of 192 and 512'); say(m['start_url'].startswith(m['scope']) and m['scope'] == BASE and m['name'] == APP['name'] and len(m['name']) <= 40, f'app details: {m["name"]} at {m["start_url"]}'); say((ROOT / (APP['privacy'].strip('/') + '.md')).exists(), 'its privacy page: ' + APP['privacy'])
    # 2
    g = page(1); g.goto(URL + BASE + '?app=1&q=mid&hz=72'); until(g, 'window.FIRST'); say(True, 'into the headset by itself'); ms = g.evaluate('FIRST - T0'); say(ms < 4000, f'the first picture in the headset after {ms / 1000:.1f} s (on this machine, without a chip)'); g.evaluate("VR.q.set('hold', 1)")
    until(g, 'ui.menuOn'); t = g.evaluate('[ui.title, ...[].concat(ui.sub), ...ui.list.map(b => b.t), VR.mode]'); say(t[0] == APP['short'] and any('poisonous' in x for x in t) and 'First person' in t, 'the first time it asks: ' + ' | '.join(t)); g.evaluate("ui.list.find(b => /First person/.test(b.t)).f()"); until(g, "VR.mode === 'play' && VR.persp === 'first' && !VR.storm.on"); say(True, 'and he stands in the forest')
    g.evaluate("VR.cur.test.trip(.5); VR.cur.K.x = 3; VR.cur.G.wood = 9; VR.cur.test.eval('save()')"); g.evaluate('VR.cur.test.win(1); VR.cur.test.startFlight()'); until(g, "VR.cur.G.mode === 'fly'"); g.wait_for_timeout(1500); g.evaluate('VR.cur.test.moon()'); g.wait_for_timeout(1500); say(not g.evaluate('VR.faults') and not g.errs, 'no fault: ' + str(g.evaluate('VR.faults') + g.errs))
    strange = sorted({s.split('?')[0] for s in Q.seen if not s.startswith('/fliegenpilz/')} - {'/favicon.ico'}); say(not strange, f'{len(set(Q.seen))} files asked for, all from fliegenpilz/' + (': no, also ' + ', '.join(strange) if strange else ''))
    g.evaluate("VR.noSave = false; VR.xr.end()"); g.evaluate("localStorage.setItem('vr:view:fp', 'god')"); g.goto(URL + BASE + '?app=1&q=mid'); until(g, "VR.mode === 'play' && VR.persp === 'god'"); say(True, 'the next time it goes straight on, with his last view and no question'); g.close()
    # an ordinary visit in the Quest's own browser, which has the store's payment interface and does not answer when nobody pressed: the button has to be there and work
    g = page(1); g.add_init_script("window.getDigitalGoodsService = () => { }; { const own = navigator.xr.requestSession.bind(navigator.xr); window.ASKED = 0; navigator.xr.requestSession = (...a) => { ASKED++; return navigator.userActivation.isActive ? own(...a) : new Promise(() => { }); }; }")
    g.goto(URL + BASE + '?q=mid'); until(g, "VR.state.fp.ok && !document.getElementById('vr').hidden"); g.wait_for_timeout(600); say(g.evaluate('ASKED') == 0 and g.is_enabled('#vr'), 'an ordinary visit: nothing starts by itself, and Enter VR can be pressed'); g.click('#vr', timeout=5000) if g.is_enabled('#vr') else None; until(g, 'VR.heads > 5', 15000) if g.evaluate('ASKED') else None; say(g.evaluate('VR.heads > 5'), 'and a press goes into the headset'); g.close()
    # My sessions: played in the headset's own browser, then everything on one screen by itself
    g = page(1, user_agent='Mozilla/5.0 (X11; Linux x86_64; Quest 3) AppleWebKit/537.36 (KHTML, like Gecko) OculusBrowser/44.0.0.1.2 Chrome/150.0.0.0 VR Safari/537.36'); g.goto(URL + BASE + '?q=mid&hz=72&view=first'); until(g, "VR.state.fp.ok && !document.getElementById('vr').hidden"); g.wait_for_timeout(400); g.click('#vr'); until(g, "VR.mode === 'play' && !VR.storm.on"); g.evaluate("VR.cur.test.trip(.9)")
    g.wait_for_timeout(3000); t0 = time.time(); g.evaluate("window.LATE = setInterval(() => { const t = performance.now(); while (performance.now() - t < 27); }, 28)")   # so slow that it has to be told
    g.wait_for_timeout(9000); g.evaluate('clearInterval(LATE)'); g.wait_for_timeout(500); g.evaluate('VR.xr.end()'); until(g, "!document.getElementById('visits').hidden", 8000); t = g.inner_text('#visits'); say('Forest, full colors, first person' in t and 'Lowest 2 s' in t, 'after a visit the numbers stand there by themselves'); say('Slowest moments' in t and ('standing' in t or 'chopping' in t), 'with the slow moments and what he was doing'); say(not g.errs, 'no fault: ' + str(g.errs)); g.screenshot(path=str(out / 'sessions.png')); g.close()
    # 3
    g = page(0); g.goto(URL + BASE + '?sw=1&q=mid'); g.evaluate('navigator.serviceWorker.ready.then(() => 1)'); Q.cut = True; g.reload(); t = g.inner_text('main'); say('needs the internet' in t and APP['name'] in t, 'no connection: ' + ' | '.join(x for x in t.split('\n') if x)); g.screenshot(path=str(out / 'none.jpg'), type='jpeg', quality=90)
    g.set_viewport_size({'width': 390, 'height': 780}); g.screenshot(path=str(out / 'none-phone.jpg'), type='jpeg', quality=90); Q.cut = False; until(g, 'window.VR && VR.ready'); say(True, 'the connection is back: the game comes up by itself'); g.close()
    g = page(1); Q.after = 'sfx3.mp3' if (ROOT / 'fliegenpilz/a/sfx3.mp3').exists() else '/fliegenpilz/a/'; g.goto(URL + BASE + '?app=1&q=mid'); until(g, 'window.VR && VR.cut && VR.heads > 30'); g.wait_for_timeout(800); n = g.inner_text('#note'); say('needs the internet' in n, 'cut off while packing: ' + n); say(int(g.evaluate("ui.cards[0].p.key.split('|')[1]") or 0) > 0, 'and the picture on the chest says so in the headset')
    Q.cut = False; until(g, 'VR.state.fp.ok'); say(not g.evaluate('VR.cut') and not g.evaluate('VR.faults') and not g.errs, 'the connection is back: the packing goes on to its end'); g.close(); b.close()
print('\n'.join(['WRONG:'] + bad) if bad else 'all as it should be'); sys.exit(1 if bad else 0)
