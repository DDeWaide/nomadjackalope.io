"""WORKERD=/path/to/workerd python3 _cryptids/test/duel.py OUT.jpg [as1] [as2]: the room server on this machine and two players on one street, both without a screen. Their clocks run by hand, one after the other"""
import sys, os, threading, http.server, pathlib, json, base64, subprocess, time, urllib.request, signal, socket, tempfile, shutil, mimetypes
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parents[2]; out = pathlib.Path(sys.argv[1]); WHO = (sys.argv[2:4] + ['mothman', 'mothman'])[:2]; sys.path.insert(0, str(ROOT / '_cryptids/world')); sys.dont_write_bytecode = True; import build
code = build.join().encode(); html = (ROOT / '_cryptids/world/src/00_shell.html').read_text(encoding='utf-8').replace('block.js?v=%STAMP%', 'duel-try.js').replace('%STAMP%', 'try').encode()
class Q(http.server.SimpleHTTPRequestHandler):
    def __init__(s, *k, **w): super().__init__(*k, directory=str(ROOT), **w)
    def log_message(s, *a): pass
    def do_GET(s):
        u = s.path.split('?')[0]; own = {'/cryptids/duel-try.html': (html, 'text/html'), '/cryptids/duel-try.js': (code, 'text/javascript')}.get(u)
        if not own: return super().do_GET()
        s.send_response(200); s.send_header('content-type', own[1]); s.send_header('content-length', str(len(own[0]))); s.end_headers(); s.wfile.write(own[0])
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), Q); srv.daemon_threads = True; threading.Thread(target=srv.serve_forever, daemon=True).start()
k = socket.socket(); k.bind(('127.0.0.1', 0)); PORT = k.getsockname()[1]; k.close()
D = pathlib.Path(tempfile.mkdtemp()); shutil.copy(ROOT / '_cryptids/server/worker.js', D / 'worker.js'); (D / 'c.capnp').write_text("""using Workerd = import "/workerd/workerd.capnp";
const config :Workerd.Config = (services = [(name = "main", worker = .w)], sockets = [(name = "http", address = "127.0.0.1:%d", http = (), service = "main")]);
const w :Workerd.Worker = (modules = [(name = "worker.js", esModule = embed "worker.js")], compatibilityDate = "2026-08-01", compatibilityFlags = ["no_web_socket_compression"], durableObjectNamespaces = [(className = "Room", uniqueKey = "rooms", enableSql = true)], durableObjectStorage = (inMemory = void), bindings = [(name = "ROOMS", durableObjectNamespace = "Room")]);
""" % PORT)
W = subprocess.Popen([os.environ.get('WORKERD', 'workerd'), 'serve', 'c.capnp'], cwd=D, stdout=open('/tmp/duel-rooms.log', 'w'), stderr=subprocess.STDOUT, start_new_session=True)
JS = """window.T = { pos: () => [WD.me.p.x, WD.me.p.y, WD.me.p.z].map(v => +v.toFixed(2)), go: async (s, f) => { const n = Math.round(s * 30); for (let i = 0; i < n; i++) { if (f) f(i / 30); WD.sim(1 / 30); if (i % 2) await new Promise(r => setTimeout(r, 20)); } }, look: (x, z, t = 0) => { WD.you.yaw = -Math.atan2(x - WD.me.p.x, -(z - WD.me.p.z)); WD.you.pitch = t; }, key: (k, v) => { WD.in.keys[k] = v; }, shot: () => { WD.draw(0); return document.getElementById('c').toDataURL('image/jpeg', .9); }, R: () => { const R = WD.rival; return R ? { as: R.as, seen: R.seen, p: [R.p.x, R.p.y, R.p.z].map(v => +v.toFixed(2)), mode: R.mode, s: R.s, life: +R.life.toFixed(2), body: !!R.body } : null; } };"""
try:
    for _ in range(40):
        try: print('server:', urllib.request.build_opener(urllib.request.ProxyHandler({})).open(f'http://127.0.0.1:{PORT}/', timeout=2).read().decode()); break
        except Exception: time.sleep(.5)
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio']); logs = []
        def page(n, who, more=''):
            g = b.new_context(viewport=dict(width=800, height=450)).new_page(); g.set_default_timeout(600000); g.on('console', lambda m: logs.append(n + ' ' + m.text[:300]) if m.type == 'error' and '404' not in m.text and '403' not in m.text else None); g.on('pageerror', lambda e: logs.append(n + ' PAGE ' + str(e)[:300]))
            t = time.time(); g.goto(f'http://127.0.0.1:{srv.server_address[1]}/cryptids/duel-try.html?hold=1&around=0&as={who}&sky=evening&rooms=ws://127.0.0.1:{PORT}{more}'); g.evaluate("() => { WD.start(); }"); g.wait_for_function('WD.ready', timeout=600000); g.evaluate("() => { WD.hold = true; document.getElementById('front').style.display = 'none'; }"); g.evaluate(JS); print(n, 'ready after %.0f s' % (time.time() - t), g.evaluate('WD.faults')); return g
        run = lambda g, js: g.evaluate('(async () => { ' + js + ' })()')
        A = page('A', WHO[0]); exec(compile(pathlib.Path(sys.argv[4]).read_text(), sys.argv[4], 'exec')) if len(sys.argv) > 4 else None
        for l in logs[:20]: print('LOG', l)
        b.close()
finally:
    os.killpg(W.pid, signal.SIGTERM); print(open('/tmp/duel-rooms.log').read()[-600:])
