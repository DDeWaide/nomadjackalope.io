"""Runs the page inside an emulated Quest 3 (IWER, borrowed from _vr/test/lib) and saves what both eyes are shown.
usage: [PC=1] [W=1400 H=740] python3 _badlands/test/emu.py OUT.jpg "js to run once the session has started" [query]
In the page: dev = the emulated headset, F(n) waits for n headset frames, HEAD(x, y, z, tx, ty, tz) moves the head (metres, floor at 0),
BTN(hand, name, v) with names trigger, squeeze, thumbstick, a-button, b-button, x-button, y-button; STICK(hand, x, y). What the js returns is printed.
PC=1: the page believes it runs in Chrome on a PC with the headset linked to it, and draws the way it does there (src/17_eyes.js)."""
import os, sys, time, threading, functools, http.server, socketserver, pathlib, base64
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parents[2]
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.ThreadingTCPServer(('127.0.0.1', 0), functools.partial(Q, directory=str(ROOT))); srv.daemon_threads = True
threading.Thread(target=srv.serve_forever, daemon=True).start()
out, js = sys.argv[1], sys.argv[2]; q = sys.argv[3] if len(sys.argv) > 3 else 'q=mid&scale=.5&place=1&t=18.6'
SETUP = open(ROOT / '_vr/test/lib/iwer.min.js').read() + """
;window.dev = new IWER.XRDevice(IWER.metaQuest3, { stereoEnabled: true }); dev.installRuntime({ forceInstall: true });""" + ("Object.defineProperty(navigator, 'userAgent', { configurable: true, get: () => 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36' });" if os.environ.get('PC') else '') + """
window.HEAD = (x, y, z, tx, ty, tz) => { const T = THREE, m = new T.Matrix4().lookAt(new T.Vector3(x, y, z), new T.Vector3(tx, ty, tz), new T.Vector3(0, 1, 0)), r = new T.Quaternion().setFromRotationMatrix(m); dev.position.set(x, y, z); dev.quaternion.set(r.x, r.y, r.z, r.w); };
window.F = n => new Promise(ok => { const a = BL.frameN + n; const t = setInterval(() => { if (BL.frameN >= a) { clearInterval(t); ok(); } }, 20); });
window.BTN = (h, b, v) => dev.controllers[h].updateButtonValue(b, v); window.STICK = (h, x, y) => dev.controllers[h].updateAxes('thumbstick', x, y);
window.EYES = () => { const c = BL.renderer.xr.getCamera().cameras, a = new THREE.Vector3().setFromMatrixPosition(c[0].matrixWorld), b = new THREE.Vector3().setFromMatrixPosition(c[1].matrixWorld), m = BL.me; for (const v of [a, b]) { v.x += BL.org.x; v.z += BL.org.z; } return { apart: +a.distanceTo(b).toFixed(4), overGround: +((a.y + b.y) / 2 - BL.world.ground((a.x + b.x) / 2, (a.z + b.z) / 2, 1)).toFixed(3), x: +m.x.toFixed(2), z: +m.z.toFixed(2), yaw: +(m.yaw * 57.2958).toFixed(1), S: +m.S.toFixed(4), clock: BL.clock(), way: BL.way, faults: BL.faults.slice(0, 3) }; };
"""
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox', '--mute-audio', '--autoplay-policy=no-user-gesture-required'])
    pg = b.new_context(viewport={'width': int(os.environ.get('W', 1400)), 'height': int(os.environ.get('H', 740))}, device_scale_factor=1).new_page(); logs = []
    pg.on('console', lambda m: logs.append(m.type + ': ' + m.text[:900]) if m.type in ('error', 'warning') and 'GPU stall' not in m.text and 'deprecated with r150' not in m.text and '404' not in m.text else None); pg.on('pageerror', lambda e: logs.append('PAGEERROR ' + str(e)[:1200]))
    pg.add_init_script(SETUP); t = time.time(); pg.goto(f'http://127.0.0.1:{srv.server_address[1]}/badlands/index.html?{q}&shots=1&fresh=1'); pg.wait_for_function('window.BL && (BL.ready || BL.dead)', timeout=240000)
    try:
        pg.set_default_timeout(560000); print('result:', pg.evaluate('(async () => { HEAD(0, 1.62, 0, 0, 1.5, -1); await BL.enter(); await F(4); ' + js + ' })()'))
        d = pg.evaluate('new Promise(ok => { const f = BL.stats; BL.stats = (...a) => { f(...a); BL.stats = f; ok(document.getElementById("c").toDataURL("image/jpeg", .9)); }; })'); open(out, 'wb').write(base64.b64decode(d.split(',')[1]))
    except Exception as e: print('SCRIPT ERROR', str(e)[:1500])
    print('saved', out, '%.1f s' % (time.time() - t))
    for l in logs[:14]: print('  ', l)
    b.close()
