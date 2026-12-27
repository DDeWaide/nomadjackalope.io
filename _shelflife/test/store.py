"""The bare store, without goods, hands and rules: loads faster than look.py and prints what the store alone costs.
usage: [HOUR=11] [CLOUD=.3] [W=1100 H=700] [Q=quest] python3 _shelflife/test/store.py OUTDIR 'name:x,z,yaw,pitch[,eye[,fov]]' ... ['@js to run first']      yaw in degrees: 0 looks north, 90 west"""
import base64, functools, http.server, os, pathlib, sys, threading, time
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parents[2]; SRC = ROOT / '_shelflife' / 'src'; E = os.environ; W, H = int(E.get('W', 1100)), int(E.get('H', 700))
code = "(() => { 'use strict';\n" + '\n'.join((SRC / f).read_text() for f in ('05_base.js', '10_shade.js', '12_catalog.js', '15_layout.js', '18_light.js', '19_sky.js', '20_store.js') if (SRC / f).exists()) + """
const Rr = SL.renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('c'), antialias: true, preserveDrawingBuffer: true }); Rr.toneMapping = THREE.NoToneMapping; Rr.info.autoReset = false; Rr.setSize(innerWidth, innerHeight, false); const S = SL.scene = new THREE.Scene(), cam = SL.camera = new THREE.PerspectiveCamera(74, innerWidth / innerHeight, .04, 140); SL.dataAt = 'data/'; SL.tier = { id: '%Q%' }; SL.now = 0;
SL.json = u => fetch(u).then(r => { if (!r.ok) throw new Error(u); return r.json(); }); SL.bytes = u => fetch(u).then(r => r.arrayBuffer()); const ktx = new THREE.KTX2Loader().setTranscoderPath('basis/').detectSupport(Rr); SL.tex = async (u, o = {}) => { const t = /ktx2/.test(u) ? await ktx.loadAsync(u) : await new THREE.TextureLoader().loadAsync(u); if (o.srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = o.aniso || 1; t.needsUpdate = true; return t; };
SL.ME = { head: new THREE.Vector3(0, 1.65, 18), dir: new THREE.Vector3(0, 0, -1) };
(async () => { try { SL.LIGHT.tune && SL.LIGHT.tune(SL.tier); await SL.LIGHT.load(); if (SL.SKY && SL.SKY.load) await SL.SKY.load(); await SL.STORE.load(); S.add(SL.STORE.group); SL.ready = true; } catch (e) { SL.dead = String(e.stack || e); } })();
SL.shot = (x, z, yaw, pitch, y = 1.65, fov = 74, hour = 11, cloud = .3) => { cam.fov = fov; cam.updateProjectionMatrix(); cam.position.set(x, y, z); cam.rotation.set(pitch * PI / 180, yaw * PI / 180, 0, 'YXZ'); cam.updateMatrixWorld(true); SL.ME.head.copy(cam.position); cam.getWorldDirection(SL.ME.dir); for (let i = 0; i < 12; i++) { SL.now += .1; SL.LIGHT.update(.1, { hour, day: 0, cloud, rain: 0, snow: 0, head: SL.ME.head, dir: SL.ME.dir }); SL.STORE.update(null, .1); SL.SKY && SL.SKY.update && SL.SKY.update(.1, SL.ME.head); } Rr.info.reset(); const t = performance.now(); Rr.render(S, cam); const r = document.getElementById('c').toDataURL('image/jpeg', .93); return [r, Rr.info.render.calls, Rr.info.render.triangles, performance.now() - t]; };
})();""".replace('%Q%', E.get('Q', 'quest'))
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def do_GET(self):
        if self.path.startswith('/shelflife/_store'):
            b = (b'<!doctype html><style>body{margin:0;overflow:hidden}canvas{width:100vw;height:100vh;display:block}</style><canvas id=c></canvas><script src=lib.js></script><script src=_store.js></script>' if self.path.endswith('.html') else code.encode()); self.send_response(200); self.send_header('Content-Type', 'text/html' if self.path.endswith('.html') else 'text/javascript'); self.end_headers(); self.wfile.write(b)
        else: super().do_GET()
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=str(ROOT))); threading.Thread(target=srv.serve_forever, daemon=True).start()
out = sys.argv[1]; os.makedirs(out, exist_ok=True); js = ' '.join(a[1:] for a in sys.argv[2:] if a.startswith('@'))
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox', '--disable-background-networking', '--disable-component-update', '--disable-sync', '--no-first-run'])
    pg = b.new_page(viewport=dict(width=W, height=H)); pg.set_default_timeout(400000); logs = []; pg.on('console', lambda m: logs.append(m.type + ': ' + m.text[:1800]) if m.type in ('error', 'warning') and 'GPU stall' not in m.text else None); pg.on('pageerror', lambda e: logs.append('PAGEERROR ' + str(e)[:900])); t = time.time()
    pg.goto(f'http://127.0.0.1:{srv.server_address[1]}/shelflife/_store.html'); pg.wait_for_function('window.SL && (SL.ready || SL.dead)'); print('loaded %.1f s' % (time.time() - t), pg.evaluate('SL.dead || ""'), flush=True)
    if js: print('js:', pg.evaluate('(async () => { ' + js + ' })()'))
    for a in [a for a in sys.argv[2:] if not a.startswith('@')]:
        n, v = a.split(':'); v = [float(q) for q in v.split(',')]; v += [1.65, 74][len(v) - 4:]; r = pg.evaluate('a => SL.shot(...a)', v + [float(E.get('HOUR', 11)), float(E.get('CLOUD', .3))]); open(f'{out}/{n}.jpg', 'wb').write(base64.b64decode(r[0].split(',')[1])); print(n, 'draws', r[1], 'triangles', r[2], '%.0f ms' % r[3], flush=True)
    print('faults', pg.evaluate('SL.faults')); seen = set(); [(seen.add(l), print('  ', l)) for l in logs if l not in seen and len(seen) < 10]; b.close()
