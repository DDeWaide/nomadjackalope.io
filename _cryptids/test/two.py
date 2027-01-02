"""WORKERD=/path/to/workerd python3 _cryptids/test/two.py OUT.jpg: runs the room server on this machine and two visitors in one room (and a third who must stay outside)"""
import sys, os, threading, http.server, functools, pathlib, json, base64, subprocess, time, urllib.request, signal
import cv2, numpy as np
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parents[2]; out = sys.argv[1]
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=str(ROOT))); threading.Thread(target=srv.serve_forever, daemon=True).start()
import socket; k = socket.socket(); k.bind(('127.0.0.1', 0)); PORT = k.getsockname()[1]; k.close()
import tempfile, shutil; D = pathlib.Path(tempfile.mkdtemp()); shutil.copy(ROOT / '_cryptids/server/worker.js', D / 'worker.js'); (D / 'c.capnp').write_text("""using Workerd = import "/workerd/workerd.capnp";
const config :Workerd.Config = (services = [(name = "main", worker = .w)], sockets = [(name = "http", address = "127.0.0.1:%d", http = (), service = "main")]);
const w :Workerd.Worker = (modules = [(name = "worker.js", esModule = embed "worker.js")], compatibilityDate = "2026-08-01", compatibilityFlags = ["no_web_socket_compression"], durableObjectNamespaces = [(className = "Room", uniqueKey = "rooms", enableSql = true)], durableObjectStorage = (inMemory = void), bindings = [(name = "ROOMS", durableObjectNamespace = "Room")]);
""" % PORT)
W = subprocess.Popen([os.environ.get('WORKERD', 'workerd'), 'serve', 'c.capnp'], cwd=D, stdout=open('/tmp/rooms.log', 'w'), stderr=subprocess.STDOUT, start_new_session=True)
try:
    for _ in range(30):
        try: print('server:', urllib.request.build_opener(urllib.request.ProxyHandler({})).open(f'http://127.0.0.1:{PORT}/', timeout=2).read().decode()); break
        except Exception: time.sleep(.5)
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio']); logs = []
        def page(n):
            g = b.new_context(viewport=dict(width=700, height=560)).new_page(); g.on('console', lambda m: logs.append(n + ' ' + m.text[:300]) if m.type == 'error' and '404' not in m.text else None); g.on('pageerror', lambda e: logs.append(n + ' PAGE ' + str(e)[:300])); g.goto(f'http://127.0.0.1:{srv.server_address[1]}/cryptids/?hold=1&shots=1&rooms=ws://127.0.0.1:{PORT}'); g.wait_for_function('CZ.ready || CZ.dead', timeout=240000); g.add_style_tag(content='#front{display:none!important}'); return g
        A, B = page('A'), page('B')
        def run(g, js): return g.evaluate('(async () => { const T = async s => { CZ.dry = true; for (let i = 0; i < s * 20; i++) { CZ.tick(.05); if (i % 2) await new Promise(ok => setTimeout(ok, 30)); } CZ.dry = false; }; const SHOT = () => { CZ.tick(.02); return CZ.renderer.domElement.toDataURL("image/jpeg", .9); }; ' + js + ' })()')
        code = run(A, "CZ.table.open(); for (let i = 0; i < 40 && !CZ.net.on; i++) await T(.1); return [CZ.net.on, CZ.net.code, CZ.table.say2]"); print('A opens', code)
        print('B joins', run(B, "CZ.table.code = %s.split(''); CZ.table.join(); for (let i = 0; i < 40 && !CZ.net.on; i++) await T(.1); return [CZ.net.on, CZ.net.n, CZ.table.say2, !!CZ.net.peer]" % json.dumps(code[1])))
        print('A hears', run(A, "await T(.6); return [CZ.table.say2, !!CZ.net.peer]"))
        C = page('C'); print('C, the third', run(C, "CZ.table.code = %s.split(''); CZ.table.join(); await T(1.5); return [CZ.net.on, CZ.table.say2]" % json.dumps(code[1]))); C.close()
        run(A, "CZ.you.x = -2.2; CZ.you.z = 3.2; CZ.you.yaw = -Math.PI / 2; await T(.3); CZ.goSee('minotaur', 2.3); await T(.3); CZ.become(CZ.stalls.find(s => s.name === 'minotaur'), 1); await T(1); CZ.you.x = -1.3; CZ.you.z = 3.4; CZ.you.yaw = -Math.PI / 2; CZ.flat.yaw = 0; CZ.flat.pitch = -.1; CZ.table.zip = '53150'; CZ.table.go('53150'); return 1")
        run(B, "CZ.goSee('arachne', 2.3); await T(.3); CZ.become(CZ.stalls.find(s => s.name === 'arachne'), 1); await T(1); CZ.you.x = 1.3; CZ.you.z = 3.4; CZ.you.yaw = Math.PI / 2; CZ.flat.yaw = 0; CZ.flat.pitch = -.1; CZ.you.reachT = 99; return 1")
        import concurrent.futures as cf
        I = []
        for g, n in ((A, 'A'), (B, 'B')):
            for _ in range(4): run(A, 'await T(.3); return 1'); run(B, 'CZ.you.reachT = 99; await T(.3); return 1')
            d, r = run(g, "const w = CZ.net.peer && CZ.net.peer.w; return [SHOT(), { as: CZ.you.as, friend: CZ.net.peer && CZ.net.peer.as, at: w && w.head.toArray().map(v => +v.toFixed(2)), me: CZ.you.head.toArray().map(v => +v.toFixed(2)), zip: CZ.table.zip, name: CZ.table.name, say: CZ.table.say2, sent: CZ.net.sent, faults: CZ.faults }]"); print(n, json.dumps(r)); I.append(cv2.imdecode(np.frombuffer(base64.b64decode(d.split(',')[1]), np.uint8), 1))
        print('A leaves', run(A, 'CZ.net.leave(); await T(.3); return CZ.table.say2')); print('B is told', run(B, 'await T(.6); return [CZ.table.say2, !!CZ.net.peer, CZ.net.on]')); cv2.imwrite(out, np.hstack(I), [1, 88]); [print('LOG', l) for l in dict.fromkeys(logs)]; b.close()
finally: os.killpg(W.pid, signal.SIGTERM)
