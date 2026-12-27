"""Runs the game in an emulated Quest 3 that stands in a simulated room (IWER and its Synthetic Environment Module: planes, things, rays, depth) and saves what both eyes see, the room included.
usage: [ROOM=living|bedroom|kitchen|office|none] [NODEPTH=1] [NOPLANES=1] [NOHIT=1] [NOANCHOR=1] [NOWIDE=1] [W=1400 H=740] python3 _ghosts/test/emu.py OUT.jpg "js or @file" [query]
Needs /home/claude/emu/sem.bundle.js (esbuild of @iwer/sem with its rooms) and iwer.min.js, see README. In the page: HEAD(x, y, z, tx, ty, tz) puts the head there and looks at a place, TOOLAT(x, y, z, tx, ty, tz, roll)
puts the right controller, REST() holds the detector in front of the chest, EYE() holds it to the eye, F(n) lets n frames pass (the distance camera only works while window.WET is true: it is slow here), BTN(name, v), SHOT() keeps a picture. What the js returns is printed."""
import base64, functools, http.server, os, pathlib, sys, threading, time
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parents[2]; EMU = pathlib.Path(os.environ.get('EMU', '/home/claude/emu')); IW = pathlib.Path(os.environ.get('IWER', '/home/claude/npm/node_modules/iwer/build/iwer.min.js')); E = os.environ
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=str(ROOT))); threading.Thread(target=srv.serve_forever, daemon=True).start()
out, js = sys.argv[1], sys.argv[2]; js = open(js[1:]).read() if js.startswith('@') else js; q = sys.argv[3] if len(sys.argv) > 3 else 'scale=.6'; room = E.get('ROOM', 'living')
SETUP = "{ let n = 0; const off = new Set(); window.requestAnimationFrame = cb => { const c = new MessageChannel(), i = ++n; c.port1.onmessage = () => { if (!off.delete(i)) cb(performance.now()); }; c.port2.postMessage(0); return i; }; window.cancelAnimationFrame = i => off.add(i); }\n" * bool(E.get('FAST')) + IW.read_text() + """
;(() => { const C = Object.assign({}, IWER.metaQuest3); const drop = %s; C.supportedFeatures = C.supportedFeatures.filter(f => !drop.includes(f)); window.dev = new IWER.XRDevice(C, { stereoEnabled: %s }); dev.installRuntime({ forceInstall: true }); })();
const quat = (p, t, roll = 0) => { const T = THREE, m = new T.Matrix4().lookAt(new T.Vector3(...p), new T.Vector3(...t), new T.Vector3(0, 1, 0)), r = new T.Quaternion().setFromRotationMatrix(m); return r.multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), roll)); };
window.HEAD = (x, y, z, tx, ty, tz) => { const r = quat([x, y, z], [tx, ty, tz]); dev.position.set(x, y, z); dev.quaternion.set(r.x, r.y, r.z, r.w); };
/* the controller's own place is its grip; the ray it points with is turned against it. This finds the grip that makes the ray stand where it is wanted */
window.TOOLAT = (x, y, z, tx, ty, tz, roll = 0) => { const T = THREE, c = dev.controllers.right, want = new T.Matrix4().compose(new T.Vector3(x, y, z), quat([x, y, z], [tx, ty, tz], roll), new T.Vector3(1, 1, 1)); c.position.set(want.elements[12], want.elements[13], want.elements[14]); const r = new T.Quaternion().setFromRotationMatrix(want); c.quaternion.set(r.x, r.y, r.z, r.w); };
window.REST = (dx = .12, dy = -.42, dz = -.42, roll = 0) => { const h = GH.you.head, y = Math.atan2(-GH.you.fwd.x, -GH.you.fwd.z), c = Math.cos(y), s = Math.sin(y), p = [h.x + dx * c + dz * s, h.y + dy, h.z - dx * s + dz * c]; TOOLAT(...p, p[0] - s * 2, p[1] - .1, p[2] - c * 2, roll); };
window.EYE = (d = .27, roll = 0) => { const h = GH.you.head, f = GH.you.fwd, u = new THREE.Vector3(0, 1, 0).applyQuaternion(GH.you.q), p = h.clone().addScaledVector(f, d).addScaledVector(u, -.16); TOOLAT(p.x, p.y, p.z, p.x + f.x * 3, p.y + f.y * 3, p.z + f.z * 3, roll); };
window.F = n => new Promise(ok => { GH.dry = true; GH.wet = !!window.WET; const a = GH.frameN + n, t = setInterval(() => { if (GH.frameN >= a) { clearInterval(t); ok(); } }, 8); }); window.S = async s => { const a = GH.now + s; while (GH.now < a) await F(2); };
window.BTN = (b, v, h = 'right') => dev.controllers[h].updateButtonValue(b, v); window.PULL = async () => { BTN('trigger', 1); await F(3); BTN('trigger', 0); await F(3); }; window.WANT = 0; window.SHOT = async () => { window.ROOMON = true; GH.dry = false; const n = GH.frameN + 2; while (GH.frameN < n) await new Promise(o => setTimeout(o, 10)); window.WANT++; while (window.WANT > 0) await new Promise(o => setTimeout(o, 20)); GH.dry = true; window.ROOMON = false; };
""" % (str([f for k, f in (('NODEPTH', 'depth-sensing'), ('NOPLANES', 'plane-detection'), ('NOPLANES', 'mesh-detection'), ('NOWIDE', 'unbounded'), ('NOHIT', 'hit-test'), ('NOANCHOR', 'anchors')) if E.get(k)]), 'true' if E.get('STEREO') else 'false')
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox', '--mute-audio', '--autoplay-policy=no-user-gesture-required'])
    pg = b.new_context(viewport=dict(width=int(E.get('W', 1400)), height=int(E.get('H', 740))), device_scale_factor=1).new_page(); logs = []
    pg.on('console', lambda m: logs.append(m.type + ': ' + m.text[:600]) if m.type in ('error', 'warning') and not any(x in m.text for x in ('GPU stall', 'deprecated', '404', 'Multiple instances')) else None); pg.on('pageerror', lambda e: logs.append('PAGEERROR ' + str(e)[:900]))
    pg.add_init_script(SETUP); t = time.time(); pg.goto(f'http://127.0.0.1:{srv.server_address[1]}/ghosts/index.html?{q}&shots=1'); pg.wait_for_function('window.GH && (GH.ready || GH.dead)', timeout=240000); pg.set_default_timeout(560000); pics = []
    try:
        if room != 'none': pg.add_script_tag(path=str(EMU / 'sem.bundle.js')); print('room:', pg.evaluate(f"(async () => {{ try {{ const s = await SEMGO(dev, '{room}'); const r = s.render.bind(s); s.render = t => {{ if (window.ROOMON) r(t); }}; const d = s.computeDepthBuffer.bind(s); /* the emulator measures before it moves the head, so its distances are one frame old. A headset lays them on the present view: so is it done here (LAG=1 leaves them old) */ const M = THREE.Matrix4, H = () => new M().compose(new THREE.Vector3(dev.position.x, dev.position.y, dev.position.z), new THREE.Quaternion(dev.quaternion.x, dev.quaternion.y, dev.quaternion.z, dev.quaternion.w), new THREE.Vector3(1, 1, 1)); let was = null, is = null, f = -1; s.computeDepthBuffer = (v, ...r) => {{ if (f !== GH.frameN) {{ f = GH.frameN; was = is || H(); is = H(); }} if (!(window.WET || window.ROOMON)) return null; return d(window.LAG ? v : is.clone().multiply(was.clone().invert()).multiply(new M().fromArray(v).invert()).invert().elements, ...r); }}; return 'loaded'; }} catch (e) {{ return String(e && e.stack || e).slice(0, 600); }} }})()"))
        pg.evaluate("(async () => { window.DONE = null; try { GH.wake(); HEAD(0, 1.35, 0, 0, 1.25, -2); TOOLAT(.12, .95, -.42, .12, .85, -2.5); await GH.enter('%s'); document.body.classList.add('in'); await F(6); window.DONE = await (async () => { %s ;})(); window.DONE = window.DONE === undefined ? 'ok' : window.DONE; } catch (e) { window.DONE = 'ERROR ' + (e && e.stack || e); } })(); 0" % (E.get('MODE', 'immersive-ar'), js))
        tp = time.time(); cdp = pg.context.new_cdp_session(pg) if E.get('PROF') else None
        if cdp: time.sleep(float(E.get('PROF'))); cdp.send('Profiler.enable'); cdp.send('Profiler.start'); time.sleep(5); P = cdp.send('Profiler.stop')['profile']; dt = P['timeDeltas']; N = {n['id']: n for n in P['nodes']}; T = {}; [T.__setitem__(k, T.get(k, 0) + d) for s_, d in zip(P['samples'], dt) for k in [N[s_]['callFrame']['functionName'] + ':' + str(N[s_]['callFrame']['lineNumber'])]]; print('  time spent:', [(k, round(v / 1000)) for k, v in sorted(T.items(), key=lambda q: -q[1])[:14]])
        while True:
            if time.time() - tp > 20: tp = time.time(); print('   ', pg.evaluate('[GH.now.toFixed(0), GH.tale.stage, GH.frameN, GH.said[GH.said.length - 1], GH.faults]'), flush=True)
            d, w = pg.evaluate('[window.DONE, window.WANT]')
            if w > 0: pics.append(pg.screenshot(type='jpeg', quality=93)); pg.evaluate('window.WANT = 0')
            if d is not None: print('result:', d); break
            if time.time() - t > float(E.get('LIM', 420)): print('out of time', pg.evaluate('[GH.now, GH.tale.stage, GH.faults]')); break
            time.sleep(.03)
        if not pics: pg.evaluate('window.ROOMON = true; GH.dry = false'); time.sleep(1.5); pics.append(pg.screenshot(type='jpeg', quality=93))
        import cv2, numpy as np
        I = [cv2.imdecode(np.frombuffer(x, np.uint8), 1) for x in pics]; c = 1 if len(I) < 2 else 2; I += [np.zeros_like(I[0])] * (-len(I) % c); cv2.imwrite(out, np.vstack([np.hstack(I[i:i + c]) for i in range(0, len(I), c)]), [1, 88])
    except Exception as e: print('SCRIPT ERROR', str(e)[:1500])
    print('faults:', pg.evaluate('[GH.dead, GH.faults, GH.missing, GH.way, GH.tier.id, GH.blend, GH.asked]'), '%.1f s' % (time.time() - t))
    for l in logs[:14]: print('  ', l)
    b.close()
