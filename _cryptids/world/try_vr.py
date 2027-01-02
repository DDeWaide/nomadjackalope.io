"""Walks the street in an emulated Quest (IWER, from _vr/test/lib) and saves what both eyes see. It shows whether everything runs in VR, not how fast a headset is.
usage: [OLD=1] nice python3 _cryptids/world/try_vr.py OUT.jpg [query, e.g. sky=dusk&at=-46,-20,180] [seconds to walk]      OLD=1: a Quest 2"""
import os, sys, time, threading, functools, http.server, socketserver, pathlib, base64
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parents[2]
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.ThreadingTCPServer(('127.0.0.1', 0), functools.partial(Q, directory=str(ROOT))); srv.daemon_threads = True; threading.Thread(target=srv.serve_forever, daemon=True).start()
out = sys.argv[1]; q = sys.argv[2] if len(sys.argv) > 2 else ''; walk = float(sys.argv[3]) if len(sys.argv) > 3 else 0
SETUP = open(ROOT / '_vr/test/lib/iwer.min.js').read() + ";window.dev = new IWER.XRDevice(IWER." + ('metaQuest2' if os.environ.get('OLD') else 'metaQuest3') + ", { stereoEnabled: true }); dev.installRuntime({ forceInstall: true });"
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox', '--mute-audio', '--autoplay-policy=no-user-gesture-required']); pg = b.new_context(viewport={'width': 1300, 'height': 700}, device_scale_factor=1).new_page(); logs = []
    pg.on('console', lambda m: logs.append(m.type + ': ' + m.text[:700]) if m.type in ('error', 'warning') and 'GPU stall' not in m.text and 'deprecated with r150' not in m.text else None); pg.on('pageerror', lambda e: logs.append('PAGEERROR ' + str(e)[:1200])); pg.on('response', lambda r: logs.append(f'{r.status} {r.url[-60:]}') if r.status >= 400 else None)
    pg.add_init_script(SETUP); t = time.time(); pg.set_default_timeout(560000); pg.goto(f'http://127.0.0.1:{srv.server_address[1]}/cryptids/block.html?scale=.6&{q}'); pg.wait_for_function('window.WD && (WD.ready || /could not/.test(document.getElementById("note").textContent))'); print('ready after %.1f s:' % (time.time() - t), pg.inner_text('#note')); pg.click('#vr')
    r = pg.evaluate('''async walk => { const n = f => new Promise(ok => { let k = 0; const o = WD.R.render.bind(WD.R); WD.R.render = (s, c) => { o(s, c); if (s === WD.scene && c === WD.camera && ++k >= f) { WD.R.render = o; WD.shot = document.getElementById('c').toDataURL('image/jpeg', .9); ok(); } }; });
      dev.position.set(0, 1.68, 0); await n(4); if (WD.ran) WD.ran.skip = 1; if (walk) { dev.controllers.left.updateAxes('thumbstick', 0, -1); const e = performance.now() + walk * 1000; while (performance.now() < e) await n(1); dev.controllers.left.updateAxes('thumbstick', 0, 0); } if (WD.plants.work) WD.plants.work(1e9); await n(6); const g = WD.R.getContext(); return { xr: !!WD.xr, low: WD.low, packed: WD.packed, you: [WD.you.x, WD.you.z, WD.you.y].map(v => +v.toFixed(2)), draws: WD.R.info.render.calls, tris: WD.R.info.render.triangles, faults: WD.faults, gl: g.getError(), sound: WD.ears && WD.ears.state, ease: WD.ease && [WD.ease.step, WD.ease.told, WD.U.uFine.value], textures: WD.R.info.memory.textures, geometries: WD.R.info.memory.geometries }; }''', walk)
    print(r); open(out, 'wb').write(base64.b64decode(pg.evaluate('WD.shot').split(',')[1])); pg.evaluate('WD.xr.end()'); pg.wait_for_timeout(1500); print('after:', pg.inner_text('#note'), '%.1f s' % (time.time() - t))
    for l in logs[:14]: print('  ', l)
    b.close()
