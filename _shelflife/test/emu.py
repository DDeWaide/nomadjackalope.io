"""Plays in an emulated Quest 3 (IWER) and saves what both eyes see.
usage: [W=1400 H=740] [Q=quest] python3 _shelflife/test/emu.py OUT.jpg "js or @file"
In the page: HEAD(x, y, z, tx, ty, tz) head at a place of the STORE looking at another, HANDAT(side, x, y, z, tx, ty, tz) the controller's ray starts there and points there, F(n) lets n pictures pass, S(seconds) that much time, BTN(side, name, v), STICK(side, x, y),
GRAB(side, x, y, z) reaches there and takes hold, LET(side), SHOT() keeps a picture. What the js returns is printed"""
import base64, functools, http.server, os, pathlib, sys, threading, time
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parents[2]; E = os.environ
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=str(ROOT))); threading.Thread(target=srv.serve_forever, daemon=True).start()
out, js = sys.argv[1], sys.argv[2]; js = open(js[1:]).read() if js.startswith('@') else js
SETUP = "{ let n = 0; const off = new Set(); window.requestAnimationFrame = cb => { const c = new MessageChannel(), i = ++n; c.port1.onmessage = () => { if (!off.delete(i)) cb(performance.now()); }; c.port2.postMessage(0); return i; }; window.cancelAnimationFrame = i => off.add(i); }\n" + open(ROOT / '_shelflife/test/lib/iwer.min.js').read() + """
;window.dev = new IWER.XRDevice(IWER.metaQuest3, { stereoEnabled: %s }); dev.installRuntime({ forceInstall: true });
const quat = (p, t, roll = 0) => { const T = THREE, m = new T.Matrix4().lookAt(new T.Vector3(...p), new T.Vector3(...t), new T.Vector3(0, 1, 0)), r = new T.Quaternion().setFromRotationMatrix(m); return r.multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), roll)); };
/* places are given in the store; the headset thinks in its own room, so they are turned back through the rig */
const back = (x, y, z) => { SL.ME.rig.updateMatrixWorld(true); return new THREE.Vector3(x, y, z).applyMatrix4(SL.ME.rig.matrixWorld.clone().invert()).toArray(); };
window.HEAD = (x, y, z, tx, ty, tz) => { const p = back(x, y, z), t = back(tx, ty, tz), r = quat(p, t); dev.position.set(...p); dev.quaternion.set(r.x, r.y, r.z, r.w); };
window.HANDAT = (side, x, y, z, tx, ty, tz, roll = 0) => { const p = back(x, y, z), t = back(tx, ty, tz), r = quat(p, t, roll), c = dev.controllers[side]; c.position.set(...p); c.quaternion.set(r.x, r.y, r.z, r.w); };
window.F = n => new Promise(ok => { const a = SL.frameN + n, t = setInterval(() => { if (SL.frameN >= a) { clearInterval(t); ok(); } }, 5); }); window.S = async s => { const a = SL.now + s; while (SL.now < a) await F(1); };
window.BTN = (h, b, v) => dev.controllers[h].updateButtonValue(b, v); window.STICK = (h, x, y) => dev.controllers[h].updateAxes('thumbstick', x, y);
window.GRAB = async (side, x, y, z) => { const h = SL.ME.head; HANDAT(side, x, y, z, x + (x - h.x), y - .1, z + (z - h.z)); await F(6); BTN(side, 'squeeze', 1); await F(4); await S(.4); const I = SL.HANDS[side === 'left' ? 'L' : 'R'].item; return I ? I.p : null; }; window.LET = async side => { BTN(side, 'squeeze', 0); await F(3); };
window.PULL = async (side, s = .1) => { BTN(side, 'trigger', 1); await S(s); BTN(side, 'trigger', 0); await F(3); };
window.WANT = []; window.SHOT = async () => { SL.dry = false; await F(2); await new Promise(o => setTimeout(o, 30)); const u = await new Promise(ok => { const f = SL.STAT.frame; SL.STAT.frame = (...a) => { f(...a); SL.STAT.frame = f; ok(document.getElementById('c').toDataURL('image/jpeg', .92)); }; }); window.WANT.push(u); SL.dry = true; };
""" % ('true' if E.get('STEREO', '1') == '1' else 'false')
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox', '--mute-audio', '--autoplay-policy=no-user-gesture-required'])
    pg = b.new_context(viewport=dict(width=int(E.get('W', 1400)), height=int(E.get('H', 740))), device_scale_factor=1).new_page(); logs = []; pg.set_default_timeout(900000)
    pg.on('console', lambda m: logs.append(m.type + ': ' + m.text[:1200]) if m.type in ('error', 'warning') and 'GPU stall' not in m.text else None); pg.on('pageerror', lambda e: logs.append('PAGEERROR ' + str(e)[:900]))
    pg.add_init_script(SETUP); t = time.time(); pg.goto(f"http://127.0.0.1:{srv.server_address[1]}/shelflife/index.html?shots=1&q={E.get('Q', 'quest')}&scale={E.get('SCALE', '.6')}"); pg.wait_for_function('window.SL && (SL.ready || SL.dead)', timeout=300000)
    try:
        pg.evaluate("window.DONE = null; (async () => { try { dev.position.set(0, 1.62, 0); await SL.enter(); await F(3); SL.dry = true; SL.hold = .025; await F(5); window.DONE = [await (async () => { " + js + " })()]; } catch (e) { window.DONE = ['ERROR ' + (e && e.stack || e)]; } })(); 0"); seenp = 0
        while True:
            time.sleep(.5); d = pg.evaluate('[window.DONE, window.PROG ? window.PROG.slice(%d) : []]' % seenp)
            for l in d[1]: seenp += 1; print('  ', l, flush=True)
            if d[0] is not None: print('result:', d[0][0]); break
            if time.time() - t > float(E.get('LIM', 1500)): print('out of time', pg.evaluate('[SL.frameN, SL.now]')); break
        pics = pg.evaluate('window.WANT')
        if not pics: pg.evaluate('SHOT()'); pics = pg.evaluate('window.WANT')
        import cv2, numpy as np
        I = [cv2.imdecode(np.frombuffer(base64.b64decode(x.split(',')[1]), np.uint8), 1) for x in pics]; c = int(E.get("COLS", 1)); I += [np.zeros_like(I[0])] * (-len(I) % c); cv2.imwrite(out, np.vstack([np.hstack(I[i:i + c]) for i in range(0, len(I), c)]), [1, 90])
    except Exception as e: print('SCRIPT ERROR', str(e)[:1800])
    print('faults:', pg.evaluate('SL.faults'), 'dead' if pg.evaluate('!!SL.dead') else '', 'draws', pg.evaluate('SL.calls'), 'triangles', pg.evaluate('SL.trisN'), '%.1f s' % (time.time() - t)); seen = set()
    for l in logs:
        if l not in seen and len(seen) < 12: seen.add(l); print('  ', l)
    b.close()
