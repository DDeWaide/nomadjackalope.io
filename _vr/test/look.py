"""Photographs the VR page without a headset. usage: look.py OUT.png "js to run once" [w h] [hash-query]
The page's own loop is held; the script steps it. Helpers in the page: T(n, dt) whole frames (only the last two are drawn, which is much faster; D(n, dt) draws them all), S(n, dt) game steps only, SNAP(name) keeps a picture beside OUT, INFO() counts. The last picture is taken at the end."""
import os, sys, time, threading, functools, http.server, socketserver, pathlib
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parents[2]
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.ThreadingTCPServer(('127.0.0.1', 0), functools.partial(Q, directory=str(ROOT))); srv.daemon_threads = True
threading.Thread(target=srv.serve_forever, daemon=True).start()
out, js = sys.argv[1], sys.argv[2]; w, h = (int(sys.argv[3]), int(sys.argv[4])) if len(sys.argv) > 4 else (1200, 800); q = sys.argv[5] if len(sys.argv) > 5 else 'q=mid&hold=1'
q += '&shots=1'
with sync_playwright() as p:
    ARGS = dict(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox', '--mute-audio'])
    keep = os.environ.get('KEEP')   # a folder where the browser keeps its compiled shaders from one look to the next
    b = p.chromium.launch_persistent_context(keep, viewport={'width': w, 'height': h}, device_scale_factor=1, **ARGS) if keep else p.chromium.launch(**ARGS)
    pg = b.new_page() if keep else b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1).new_page(); logs = []
    pg.on('console', lambda m: logs.append(m.type + ': ' + m.text[:1200]) if m.type in ('error', 'warning', 'log') and 'GPU stall' not in m.text and 'deprecated with r150' not in m.text else None); pg.on('pageerror', lambda e: logs.append('PAGEERROR ' + str(e)[:1500]))
    if os.environ.get('EARLY'): pg.add_init_script(path=os.environ['EARLY'])   # a script that runs before the page's own
    t = time.time(); pg.goto(f'http://127.0.0.1:{srv.server_address[1]}{os.environ.get("PAGE", "/vr/")}index.html?{q}'); pg.wait_for_function('window.VR && VR.ready', timeout=60000)
    pg.evaluate('VR.hold = true; window.D = (n, d = .033) => { for (let i = 0; i < n; i++) VR.tick(d); }; window.T = (n, d = .033) => { VR.blind = true; for (let i = 0; i < n - 2; i++) VR.tick(d); VR.blind = false; D(Math.min(n, 2), d); }; window.S = (n, d = .033) => { for (let i = 0; i < n; i++) VR.cur.step(d); }; window.SNAPS = []; window.SNAP = n => SNAPS.push([n, document.getElementById("c").toDataURL("image/jpeg", .92)]); window.INFO = () => ({ calls: VR.renderer.info.render.calls, tris: VR.renderer.info.render.triangles, pts: VR.renderer.info.render.points, shadow: VR.shadowInfo, clip: !!VR.clipHW, prog: VR.renderer.info.programs.length });')
    try: r = pg.evaluate('(async () => { ' + js + ' })()'); print('result:', r)
    except Exception as e: print('SCRIPT ERROR', str(e)[:1500])
    import base64; d = pg.evaluate('document.getElementById("c").toDataURL("image/png")'); open(out, 'wb').write(base64.b64decode(d.split(',')[1])); print('saved', out, '%.1f s' % (time.time() - t))
    for n, u in pg.evaluate('SNAPS'): f = str(pathlib.Path(out).with_name(n + '.jpg')); open(f, 'wb').write(base64.b64decode(u.split(',')[1])); print('   snap', f)
    for l in logs[:14]: print('  ', l)
    b.close()
