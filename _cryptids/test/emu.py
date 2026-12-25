"""Runs the museum inside an emulated Quest (IWER, from _vr/test/lib) and saves what both eyes are shown.
usage: [OLD=1] [PC=1] [W=1400 H=740] python3 _cryptids/test/emu.py OUT.jpg "js to run once the session has started" [query]
In the page: dev = the headset, F(n) waits for n headset frames, HEAD(x, y, z, tx, ty, tz) moves the head in the room and looks at a place, HAND(i, x, y, z, qx, qy, qz, qw) puts a hand
(0 left, 1 right), BTN(hand, name, v): trigger, squeeze, thumbstick, a-button ...; STICK(hand, x, y); SHOT() keeps a picture of both eyes. OLD=1: a Quest 2. What the js returns is printed."""
import os, sys, time, threading, functools, http.server, socketserver, pathlib, base64
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parents[2]
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.ThreadingTCPServer(('127.0.0.1', 0), functools.partial(Q, directory=str(ROOT))); srv.daemon_threads = True
threading.Thread(target=srv.serve_forever, daemon=True).start()
out, js = sys.argv[1], sys.argv[2]; js = open(js[1:]).read() if js.startswith('@') else js; q = sys.argv[3] if len(sys.argv) > 3 else 'scale=.6'
SETUP = open(ROOT / '_vr/test/lib/iwer.min.js').read() + """
;window.dev = new IWER.XRDevice(IWER.""" + ('metaQuest2' if os.environ.get('OLD') else 'metaQuest3') + """, { stereoEnabled: true }); dev.installRuntime({ forceInstall: true });""" + ("Object.defineProperty(navigator, 'userAgent', { configurable: true, get: () => 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36' });" if os.environ.get('PC') else '') + """
/* the headset stands where the hall put it: places in the room are turned into the headset's own */
const own = (x, y, z) => { const y0 = CZ.you.yaw, c = Math.cos(y0), s = Math.sin(y0), dx = x - CZ.you.x, dz = z - CZ.you.z; return [c * dx - s * dz, y, s * dx + c * dz]; };
window.HEAD = (x, y, z, tx, ty, tz) => { const T = THREE, p = own(x, y, z), t = own(tx, ty, tz), m = new T.Matrix4().lookAt(new T.Vector3(...p), new T.Vector3(...t), new T.Vector3(0, 1, 0)), r = new T.Quaternion().setFromRotationMatrix(m); dev.position.set(...p); dev.quaternion.set(r.x, r.y, r.z, r.w); };
window.HAND = (i, x, y, z, tx, ty, tz) => { const T = THREE, p = own(x, y, z), t = own(tx, ty, tz), m = new T.Matrix4().lookAt(new T.Vector3(...p), new T.Vector3(...t), new T.Vector3(0, 1, 0)), r = new T.Quaternion().setFromRotationMatrix(m), c = dev.controllers[i ? 'right' : 'left']; c.position.set(...p); c.quaternion.set(r.x, r.y, r.z, r.w); };
window.TIP = async (i, p, d) => { const h = p.clone().addScaledVector(d, -.085); HAND(i, h.x, h.y, h.z, p.x, p.y, p.z); await F(2); for (let k = 0; k < 3; k++) { const e = p.clone().sub(CZ.hands[i].tip); if (e.length() < .002) break; h.add(e); HAND(i, h.x, h.y, h.z, h.x + d.x, h.y + d.y, h.z + d.z); await F(2); } return p.distanceTo(CZ.hands[i].tip); };
window.F = (n, draw) => new Promise(ok => { CZ.dry = !draw; const a = CZ.frameN + n; const t = setInterval(() => { if (CZ.frameN >= a) { clearInterval(t); ok(); } }, 15); });
window.BTN = (h, b, v) => dev.controllers[h].updateButtonValue(b, v); window.STICK = (h, x, y) => dev.controllers[h].updateAxes('thumbstick', x, y); window.SHOTS = [];
window.SHOT = () => new Promise(ok => { CZ.dry = false; const f = CZ.stats; CZ.stats = (...a) => { f(...a); CZ.stats = f; CZ.dry = true; SHOTS.push(document.getElementById('c').toDataURL('image/jpeg', .92)); ok(); }; });
"""
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox', '--mute-audio', '--autoplay-policy=no-user-gesture-required'])
    pg = b.new_context(viewport={'width': int(os.environ.get('W', 1400)), 'height': int(os.environ.get('H', 740))}, device_scale_factor=1).new_page(); logs = []
    pg.on('console', lambda m: logs.append(m.type + ': ' + m.text[:900]) if m.type in ('error', 'warning') and 'GPU stall' not in m.text and 'deprecated with r150' not in m.text and '404' not in m.text else None); pg.on('pageerror', lambda e: logs.append('PAGEERROR ' + str(e)[:1200]))
    pg.add_init_script(SETUP); t = time.time(); pg.goto(f'http://127.0.0.1:{srv.server_address[1]}/cryptids/index.html?{q}&shots=1'); pg.wait_for_function('window.CZ && (CZ.ready || CZ.dead)', timeout=240000)
    try:
        pg.set_default_timeout(560000); print('result:', pg.evaluate('(async () => { CZ.wake && CZ.wake(); await CZ.enter(); await F(4); ' + js + ' ;})()')); S = pg.evaluate('SHOTS')
        if not S: pg.evaluate('SHOT()'); S = pg.evaluate('SHOTS')
        import cv2, numpy as np
        I = [cv2.imdecode(np.frombuffer(base64.b64decode(d.split(',')[1]), np.uint8), 1) for d in S]; c = 1 if len(I) < 2 else 2; I += [np.zeros_like(I[0])] * (-len(I) % c); cv2.imwrite(out, np.vstack([np.hstack(I[i:i + c]) for i in range(0, len(I), c)]), [1, 88])
    except Exception as e: print('SCRIPT ERROR', str(e)[:1500])
    print('faults:', pg.evaluate('[CZ.dead, CZ.faults, CZ.missing, CZ.way, CZ.tier.id]'), 'saved', out, '%.1f s' % (time.time() - t))
    for l in logs[:14]: print('  ', l)
    b.close()
