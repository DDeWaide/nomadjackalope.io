"""WORKERD=... duel_first.py REPO AS1 AS2 [secs]: two players on one street; what does each chip meet for the first time after the other one came?"""
import sys, os, threading, http.server, pathlib, json, subprocess, time, urllib.request, signal, socket, tempfile, shutil, re
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(sys.argv[1]).resolve(); WHO = sys.argv[2:4]; sys.path.insert(0, str(ROOT / '_cryptids/world')); sys.dont_write_bytecode = True; import build
HOOK = re.search(r'HOOK = r"""(.*?)"""', (ROOT / '_cryptids/world/try_first.py').read_text(), re.S).group(1)
code = build.join().encode(); html = (ROOT / '_cryptids/world/src/00_shell.html').read_text(encoding='utf-8').replace('block.js?v=%STAMP%', 'duel-try.js').replace('%STAMP%', 'try').encode()
class Q(http.server.SimpleHTTPRequestHandler):
    def __init__(s, *k, **w): super().__init__(*k, directory=str(ROOT), **w)
    def log_message(s, *a): pass
    def do_GET(s):
        own = {'/cryptids/duel-try.html': (html, 'text/html'), '/cryptids/duel-try.js': (code, 'text/javascript')}.get(s.path.split('?')[0])
        if not own: return super().do_GET()
        s.send_response(200); s.send_header('content-type', own[1]); s.send_header('content-length', str(len(own[0]))); s.end_headers(); s.wfile.write(own[0])
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), Q); srv.daemon_threads = True; threading.Thread(target=srv.serve_forever, daemon=True).start()
k = socket.socket(); k.bind(('127.0.0.1', 0)); PORT = k.getsockname()[1]; k.close()
D = pathlib.Path(tempfile.mkdtemp()); shutil.copy(ROOT / '_cryptids/server/worker.js', D / 'worker.js'); (D / 'c.capnp').write_text("""using Workerd = import "/workerd/workerd.capnp";
const config :Workerd.Config = (services = [(name = "main", worker = .w)], sockets = [(name = "http", address = "127.0.0.1:%d", http = (), service = "main")]);
const w :Workerd.Worker = (modules = [(name = "worker.js", esModule = embed "worker.js")], compatibilityDate = "2026-08-01", compatibilityFlags = ["no_web_socket_compression"], durableObjectNamespaces = [(className = "Room", uniqueKey = "rooms", enableSql = true)], durableObjectStorage = (inMemory = void), bindings = [(name = "ROOMS", durableObjectNamespace = "Room")]);
""" % PORT)
W = subprocess.Popen([os.environ['WORKERD'], 'serve', 'c.capnp'], cwd=D, stdout=open('/tmp/duel-rooms%d.log' % PORT, 'w'), stderr=subprocess.STDOUT, start_new_session=True)
JS = """window.T = { t: performance.now() + 1e5, go: async (s, w) => { if (w) window.PHASE = w; const n = Math.round(s * 24); for (let i = 0; i < n; i++) { WD.hold = false; WD.tick(T.t += 1000 / 24); WD.hold = true; if (WD.faults.length && !T.told) { T.told = 1; console.error('FAULT ' + WD.faults[0] + ' drawn ' + window.NOWM); } await new Promise(r => setTimeout(r, 3)); } }, look: (x, z, t = -.05) => { WD.you.yaw = -Math.atan2(x - WD.me.p.x, -(z - WD.me.p.z)); WD.you.pitch = t; }, press: async (k, s, w) => { WD.in.keys[k] = 1; await T.go(s, w); WD.in.keys[k] = 0; } };"""
try:
    for _ in range(40):
        try: urllib.request.build_opener(urllib.request.ProxyHandler({})).open(f'http://127.0.0.1:{PORT}/', timeout=2).read(); break
        except Exception: time.sleep(.5)
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'])
        def page(n, who, more=''):
            c = b.new_context(viewport=dict(width=200, height=112)); c.add_init_script(HOOK); g = c.new_page(); g.set_default_timeout(600000); g.on('console', lambda m: print('SAYS', n, m.text[:900], flush=True) if 'FAULT' in m.text else None); g.on('pageerror', lambda e: print('PAGE', n, str(e)[:300]))
            t = time.time(); g.goto(f'http://127.0.0.1:{srv.server_address[1]}/cryptids/duel-try.html?hold=1&around=0&as={who}&sky=evening&rooms=ws://127.0.0.1:{PORT}{more}'); g.evaluate("() => { WD.start(); }"); g.wait_for_function('WD.ready', timeout=600000)
            g.evaluate("() => { WD.hold = true; const R = WD.R, was = R.renderBufferDirect; R.renderBufferDirect = function (c, f, g, m, o, k) { NOWM = (o.name || o.type) + ' / ' + (m.name || m.type) + ' of ' + (o.parent ? o.parent.name || o.parent.type : '-'); return was.call(this, c, f, g, m, o, k); }; }"); g.evaluate(JS); print(n, who, 'ready after %.0f s' % (time.time() - t), g.evaluate('WD.faults'), flush=True); return g
        run = lambda g, js: g.evaluate('(async () => { ' + js + ' })()')
        def both(js1, js2): # both pages at the same time
            A.evaluate("(js) => { window.DONE = 0; (new Function('return (async () => { ' + js + ' })()'))().then(() => { window.DONE = 1; }, e => { window.DONE = String(e) + ' ' + String(e.stack).slice(0, 700); }); }", js1); B.evaluate("(js) => { window.DONE = 0; (new Function('return (async () => { ' + js + ' })()'))().then(() => { window.DONE = 1; }, e => { window.DONE = String(e) + ' ' + String(e.stack).slice(0, 700); }); }", js2)
            for g in (A, B): g.wait_for_function('window.DONE', timeout=600000); r = g.evaluate('window.DONE'); r = r if r == 1 else str(r) + ' DRAWN ' + str(g.evaluate('window.NOWM')); r == 1 or print('ERROR', 'A' if g is A else 'B', js1[:60] if g is A else js2[:60], r)
        A = page('A', WHO[0]); room = run(A, "WD.place_(-45, -34, 0); await T.go(.5, 'alone'); WD.net.open(); for (let i = 0; i < 60 && !WD.net.on; i++) await new Promise(r => setTimeout(r, 100)); return WD.net.code"); B = page('B', WHO[1], '&room=' + room)
        run(B, "for (let i = 0; i < 60 && !WD.net.on; i++) await new Promise(r => setTimeout(r, 100)); WD.place_(-38, -30, 0); T.look(-45, -34); await T.go(.5, 'alone')"); run(A, "T.look(-38, -30)")
        both("await T.go(6, 'he comes')", "await T.go(6, 'he comes')")
        for who in (1, 0):
            for key, s, after, n in (('KeyR', 1.4, 2.5, 'first'), ('KeyF', .8, 3, 'second'), ('KeyB', .06, 11, 'last'), ('Digit1', .1, 1.5, 'claw')):
                act = f"WD.me.charge = 1; T.look(WD.rival.p.x, WD.rival.p.z); await T.press('{key}', {s}, 'my {n}'); await T.go({after}, 'my {n}')"; see = f"T.look(WD.rival.p.x, WD.rival.p.z); await T.go({s + after}, 'his {n}')"
                both(*((act, see) if who == 0 else (see, act)))
        for n, g, o in (('A ' + WHO[0], A, WHO[1]), ('B ' + WHO[1], B, WHO[0])):
            L = [x for x in g.evaluate('LATE') if x[0] != 'alone']; print(n, 'meets', len(L), 'things for the first time after', o, 'came; faults', g.evaluate('WD.faults'))
            for ph, m, key in L: print('   ', ph, '|', m, '|', key[:150])
        b.close()
finally:
    os.killpg(W.pid, signal.SIGTERM)
