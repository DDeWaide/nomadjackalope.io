"""The game without a screen: the whole page, joined from src/ in memory, in a browser whose clock stands still between your commands.
   nice -n 10 python3 _cryptids/world/try_play.py OUT.jpg [W H] [-q "as=mothman&sky=evening&skip=plants"] [-e "script"] [-f script.js] [-w SECONDS] [-n] [-x src/62_bits.js=/tmp/mine.js]
OUT.jpg: the pictures are written next to it as OUT-name.jpg. W H: 960 540 if left out. -q: what stands in the address of the page:
   as=mothman   sky=afternoon|evening|dusk   at=east,north,compass,height,tilt   place=lat,lon   low=1 (the form for a Quest 2)   skip=plants,people,things,houses (leaves them out: faster)   around=0 is always on (no land beyond)
-g: counts what the graphics chip has to keep; gpu() in the script gives it back as a line.
The page leaves its getting ready out here (?quick=1: a third less waiting); full=1 in -q does it as for a player.
-n: no picture is ever drawn (only numbers: fast). -x A=B: takes the file B in place of the source A (or adds it, by its name).
The script is JavaScript (await allowed) and may use:
   await go(seconds, each)          runs the clock in steps of 1/72 s without drawing; each(t) is called before every step
   key('KeyW', 1), key('KeyW', 0)   holds a key down, lets it go. look(yaw degrees by the compass, tilt degrees up): where the head looks. put(east, north, height over the ground)
   hand(0 or 1, { p: [right, up, forward] in meters from the head, grip, trig })   a hand in the air, as a controller would hold it; hand(0, null) lets go
   cam(east, north, up, look east, look north, look up, field of view)   a camera of your own for the next pictures; up counts from sea level of the scene (WD.ground.h(x, z) is the ground there). cam() goes back to the player's eye
   await shot('name')               one picture
   await sheet('name', n, seconds, each)   n pictures, that far apart, side by side in one file (each one a third as wide)
   WD, THREE, print(...)            print goes to this console. slow(f) returns the milliseconds that f() took
-v: in an emulated Quest 3 (-v2: a Quest 2). Then every step is a frame of the headset, and the script may also use:
   dev.position.set(x, y, z), dev.quaternion   the head, meters in the room (starts at 0, 1.68, 0)    turn(yaw to the left, tilt up)  the head, degrees
   at('left' or 'right', x, y, z)   a controller, meters in the room    stick('left', x, y)    press('right', 'a-button', 1)   ('trigger' 'squeeze' 'thumbstick' 'x-button' 'y-button' 'a-button' 'b-button')
   the pictures show both eyes; what is drawn then: both together
Two runs that draw may go on at the same time on this machine: the others wait in line. Runs with -n do not wait."""
import os, base64, fcntl, http.server, pathlib, sys, threading, time
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parents[2]; SRC = pathlib.Path(__file__).resolve().parent / 'src'; a = sys.argv[1:]; out = pathlib.Path(a.pop(0)); W, H, q, js, wait, swap, blind, vr, count = 960, 540, '', '', 600, {}, False, '', False
if a and a[0].isdigit(): W, H = int(a.pop(0)), int(a.pop(0))
while a:
    x = a.pop(0)
    if x == '-q': q = a.pop(0)
    elif x == '-e': js += a.pop(0) + '\n'
    elif x == '-f': js += pathlib.Path(a.pop(0)).read_text() + '\n'
    elif x == '-w': wait = int(a.pop(0))
    elif x == '-n': blind = True
    elif x == '-g': count = True
    elif x in ('-v', '-v2'): vr = 'metaQuest2' if x == '-v2' else 'metaQuest3'
    elif x == '-x': k, v = a.pop(0).split('='); swap[pathlib.Path(k).name] = pathlib.Path(v)
    else: sys.exit('what is ' + x + '?')
sys.path.insert(0, str(SRC.parent)); import build
code = build.join(swap)
GPU = r'''
(() => { const P = WebGL2RenderingContext.prototype, size = new WeakMap(), bound = {}, C = window.GPU = { buffers: 0, pictures: 0, targets: 0 }; let unit = 0; const wrap = (n, f) => { const old = P[n]; if (old) P[n] = function (...a) { const r = old.apply(this, a); f(...a); return r; }; }, put = (o, v, k, add) => { if (!o) return; const was = size.get(o) || 0; C[k] += (add ? 0 : -was) + v; size.set(o, (add ? was : 0) + v); }, gone = k => o => { if (o && size.has(o)) { C[k] -= size.get(o); size.delete(o); } };
  const B = { 0x8229: 1, 0x822B: 2, 0x8051: 3, 0x8058: 4, 0x8C43: 4, 0x822D: 2, 0x822F: 4, 0x881A: 8, 0x822E: 4, 0x8230: 8, 0x8814: 16, 0x8D70: 16, 0x81A6: 4, 0x8CAC: 4, 0x88F0: 4, 0x81A5: 2, 0x1908: 4, 0x8C3A: 4, 0x8D7C: 4, 0x8C41: 3 }, px = f => B[f] || (f >= 0x93B0 && f <= 0x93DD ? { 0: 1, 4: 16 / 36, 7: 16 / 64 }[(f - 0x93B0) % 0x20] || .5 : 4), tx = t => bound['t' + unit + (t >= 0x8515 && t <= 0x851A ? 0x8513 : t)], mips = (n, w, h, d) => { let s = 0; for (let i = 0; i < n; i++) s += Math.max(1, w >> i) * Math.max(1, h >> i) * d; return s; };
  wrap('bindBuffer', (t, b) => { bound['b' + t] = b; }); wrap('activeTexture', u => { unit = u; }); wrap('bindTexture', (t, o) => { bound['t' + unit + t] = o; }); wrap('bindRenderbuffer', (t, o) => { bound.r = o; }); wrap('bufferData', (t, d, u, o, l) => put(bound['b' + t], typeof d === 'number' ? d : d ? (l ? l * (d.BYTES_PER_ELEMENT || 1) : d.byteLength) : 0, 'buffers')); wrap('deleteBuffer', gone('buffers')); wrap('deleteTexture', gone('pictures')); wrap('deleteRenderbuffer', gone('targets'));
  wrap('texStorage2D', (t, n, f, w, h) => put(tx(t), mips(n, w, h, t === 0x8513 ? 6 : 1) * px(f), 'pictures')); wrap('texStorage3D', (t, n, f, w, h, d) => put(tx(t), mips(n, w, h, d) * px(f), 'pictures')); wrap('texImage2D', (t, l, f, ...a) => { const w = a.length > 4 ? a[0] : a[2].width, h = a.length > 4 ? a[1] : a[2].height; put(tx(t), w * h * px(f), 'pictures', l > 0); }); wrap('texImage3D', (t, l, f, w, h, d) => put(tx(t), w * h * d * px(f), 'pictures', l > 0)); wrap('compressedTexImage2D', (t, l, f, w, h, b, d) => put(tx(t), d.byteLength || d, 'pictures', l > 0)); wrap('compressedTexImage3D', (t, l, f, w, h, d, b, v) => put(tx(t), v.byteLength || v, 'pictures', l > 0)); wrap('renderbufferStorageMultisample', (t, n, f, w, h) => put(bound.r, w * h * n * px(f), 'targets')); wrap('renderbufferStorage', (t, f, w, h) => put(bound.r, w * h * px(f), 'targets'));
  window.gpu = () => 'chip: forms ' + (C.buffers / 1e6).toFixed(0) + ' MB, pictures ' + (C.pictures / 1e6).toFixed(0) + ' MB, targets ' + (C.targets / 1e6).toFixed(0) + ' MB; browser ' + Math.round(performance.memory.usedJSHeapSize / 1e6) + ' MB'; })();'''
HELP = r'''
(() => { const pages = window.SHOTS = [], P = { yaw: null, pitch: null }; let own = null; const me = () => WD.you; const say = (v, d = 0) => v === undefined ? 'undefined' : v === null ? 'null' : typeof v === 'number' ? String(+v.toFixed(3)) : typeof v === 'function' ? 'function' : typeof v !== 'object' ? String(v) : v.isVector3 ? '(' + [v.x, v.y, v.z].map(q => +q.toFixed(3)).join(', ') + ')' : v.isQuaternion ? '(' + [v.x, v.y, v.z, v.w].map(q => +q.toFixed(3)).join(', ') + ')' : v.isObject3D ? 'object ' + (v.name || v.type) : d > 2 ? '...' : Array.isArray(v) || ArrayBuffer.isView(v) ? '[' + Array.from(v.slice(0, 40), q => say(q, d + 1)).join(', ') + (v.length > 40 ? ', ... ' + v.length : '') + ']' : '{ ' + Object.keys(v).slice(0, 24).map(k => k + ': ' + say(v[k], d + 1)).join(', ') + ' }'; window.print = (...a) => console.log('> ' + a.map(v => say(v)).join(' ').slice(0, 2800));
  window.key = (c, on) => dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code: c })); window.look = (yaw, tilt = 0) => { me().yaw = -yaw * Math.PI / 180; me().pitch = tilt * Math.PI / 180; }; window.put = (x, n, up = 0) => { if (WD.place_) WD.place_(x, -n, up); else { me().x = x; me().z = -n; me().up = up; } };
  window.hand = (i, o) => { (WD.fake = WD.fake || [null, null])[i] = o; }; window.go = async (s, each) => { const n = Math.max(1, Math.round(s * 72)); for (let i = 0; i < n; i++) { if (each) each(i / 72); WD.sim(1 / 72); if (i % 40 === 39) await new Promise(r => setTimeout(r)); } };
  window.cam = (x, n, y, lx, ln, ly, f = 60) => { own = x === undefined ? null : [x, y, -n, lx, ly, -ln, f]; }; window.slow = f => { const t = performance.now(); f(); return +(performance.now() - t).toFixed(2); };
  const picture = () => { if (BLIND) return null; const C = WD.camera, keep = [C.parent, C.position.clone(), C.quaternion.clone(), C.fov], R = WD.R; if (own) { if (C.parent) C.parent.remove(C); C.position.set(own[0], own[1], own[2]); C.fov = own[6]; C.lookAt(own[3], own[4], own[5]); C.updateProjectionMatrix(); C.updateMatrixWorld(true); if (WD.watch) WD.watch(C.position); } if (!/skip=[^&]*plants/.test(location.search) && WD.plants && WD.plants.work) { const e = new THREE.Vector3().setFromMatrixPosition(C.matrixWorld); WD.plants.work(1e9); for (let i = 0; i < 4; i++) { WD.plants.step(e, 0); WD.plants.work(1e9); } } { const e = new THREE.Vector3().setFromMatrixPosition(C.matrixWorld); if (WD.homes && WD.homes.step) WD.homes.step(e); if (WD.stuff) WD.stuff.step(e, 0); } WD.scene.updateMatrixWorld(); if (WD.sunBox && WD.sunBox.on) { WD.sunBox.last = 9; WD.sunAgain(R, 1); } R.info.reset(); WD.shadowsMoving(R, new THREE.Vector3().setFromMatrixPosition(C.matrixWorld)); R.render(WD.scene, C); const u = document.getElementById('c').toDataURL('image/jpeg', .92); if (own) { C.position.copy(keep[1]); C.quaternion.copy(keep[2]); C.fov = keep[3]; if (keep[0]) keep[0].add(C); C.updateProjectionMatrix(); } window.LAST = R.info.render.calls + ' draws, ' + R.info.render.triangles + ' triangles'; return u; };
  window.shot = async n => { const t = performance.now(), u = picture(); if (u) { pages.push([n, u]); console.log('picture ' + n + ': ' + LAST + ' (one eye), ' + Math.round(performance.now() - t) + ' ms'); } await new Promise(r => setTimeout(r)); };
  window.sheet = async (n, k, s, each) => { const im = []; for (let i = 0; i < k; i++) { const u = picture(); if (u) { const m = new Image(); m.src = u; await m.decode(); im.push(m); } await go(s, each); } if (!im.length) return; const w = Math.round(im[0].width / 3), h = Math.round(im[0].height / 3), cols = Math.min(k, 6), c = document.createElement('canvas'); c.width = w * cols; c.height = h * Math.ceil(k / cols); const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; im.forEach((m, i) => g.drawImage(m, (i % cols) * w, Math.floor(i / cols) * h, w, h)); pages.push([n, c.toDataURL('image/jpeg', .92)]); console.log('sheet ' + n + ': ' + k + ' pictures, ' + LAST); };
})();'''.replace('BLIND', 'true' if blind else 'false')
html = (SRC / '00_shell.html').read_text(encoding='utf-8').replace('block.js?v=%STAMP%', 'play-try.js').replace('%STAMP%', 'try')
VR = r'''
(() => { let job = null; WD.R.setAnimationLoop((t, xf) => { if (!xf || !job) return; const j = job; try { j(xf); } catch (e) { console.error('step: ' + e.stack); job = null; } }); const every = f => new Promise(ok => { job = xf => { if (f(xf)) { job = null; ok(); } }; });
  window.go = async (s, each) => { let i = 0; const n = Math.max(1, Math.round(s * 72)); await every(xf => { if (each) each(i / 72); WD.sim(1 / 72, xf); return ++i >= n; }); };
  window.turn = (yaw, tilt = 0) => { const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(tilt * Math.PI / 180, yaw * Math.PI / 180, 0, 'YXZ')); dev.quaternion.set(q.x, q.y, q.z, q.w); }; window.at = (h, x, y, z) => dev.controllers[h].position.set(x, y, z); window.stick = (h, x, y) => dev.controllers[h].updateAxes('thumbstick', x, y); window.press = (h, b, v) => dev.controllers[h].updateButtonValue(b, v);
  const picture = () => { let u = null; return every(xf => { WD.sim(1e-4, xf); if (WD.plants && WD.plants.work && !/skip=[^&]*plants/.test(location.search)) for (let i = 0; i < 4; i++) { WD.plants.step(WD.me.cam, 0); WD.plants.work(1e9); } if (WD.sunBox && WD.sunBox.on) { WD.scene.updateMatrixWorld(); WD.sunBox.last = 9; WD.sunAgain(WD.R, 1); } WD.draw(0); u = document.getElementById('c').toDataURL('image/jpeg', .92); window.LAST = WD.R.info.render.calls + ' draws, ' + WD.R.info.render.triangles + ' triangles'; return true; }).then(() => u); };
  window.shot = async n => { const t = performance.now(); window.SHOTS.push([n, await picture()]); console.log('picture ' + n + ': ' + LAST + ' (both eyes), ' + Math.round(performance.now() - t) + ' ms'); };
  window.sheet = async (n, k, s, each) => { const im = []; for (let i = 0; i < k; i++) { const m = new Image(); m.src = await picture(); await m.decode(); im.push(m); await go(s, each); } const w = Math.round(im[0].width / 3), h = Math.round(im[0].height / 3), cols = Math.min(k, 4), c = document.createElement('canvas'); c.width = w * cols; c.height = h * Math.ceil(k / cols); const g = c.getContext('2d'); im.forEach((m, i) => g.drawImage(m, (i % cols) * w, Math.floor(i / cols) * h, w, h)); window.SHOTS.push([n, c.toDataURL('image/jpeg', .92)]); }; dev.position.set(0, 1.68, 0); at('left', -.22, 1.1, -.25); at('right', .22, 1.1, -.25); })();'''
class Q(http.server.SimpleHTTPRequestHandler):
    def __init__(s, *k, **w): super().__init__(*k, directory=str(ROOT), **w)
    def log_message(s, *k): pass
    def do_GET(s):
        b = {'/cryptids/play-try.js': code, '/cryptids/play-try.html': html}.get(s.path.split('?')[0])
        if b is None: return super().do_GET()
        b = b.encode(); s.send_response(200); s.send_header('Content-Type', 'text/html' if s.path.split('?')[0].endswith('html') else 'text/javascript'); s.send_header('Content-Length', str(len(b))); s.end_headers(); s.wfile.write(b)
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), Q); srv.daemon_threads = True; threading.Thread(target=srv.serve_forever, daemon=True).start(); t = time.time(); slots = [open(f'/tmp/play{i}.lock', 'w') for i in ((0, 1) if not os.environ.get('PLAY_SLOT') else (os.environ['PLAY_SLOT'],))]
while not blind:
    for f in slots:
        try: fcntl.flock(f, fcntl.LOCK_EX | fcntl.LOCK_NB); break
        except OSError: pass
    else: time.sleep(.7); continue
    if time.time() - t > 5: print(f'waited {time.time() - t:.0f} s in line')
    break
bad = 0; t = time.time()
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio', '--autoplay-policy=no-user-gesture-required']); g = b.new_page(viewport=dict(width=W, height=H)); vr and g.add_init_script((ROOT / '_vr/test/lib/iwer.min.js').read_text() + ';window.dev = new IWER.XRDevice(IWER.' + vr + ', { stereoEnabled: true }); dev.installRuntime({ forceInstall: true });'); count and g.add_init_script(GPU); g.set_default_timeout(wait * 1000)
    def says(m):
        s = m.text
        if 'GPU stall' in s or 'three.min.js' in s and 'deprecated' in s or 'r150' in s or 'GL Driver' in s: return
        print(('' if m.type == 'log' else m.type + ': ') + s[:3000], flush=True)
    g.on('console', says); g.on('pageerror', lambda e: print('PAGE ERROR', str(e)[:1500])); g.goto(f'http://127.0.0.1:{srv.server_address[1]}/cryptids/play-try.html?around=0&{'' if 'salt=' in q or 'full=1' in q else 'quick=1&'}{'scale=.6&' if vr else ''}{q}', wait_until='commit')
    try:
        g.wait_for_function('window.WD && (WD.ready || /could not/.test((document.getElementById("note") || {}).textContent || ""))'); g.evaluate('WD.hold = true'); print(f'ready after {time.time() - t:.0f} s: ' + g.inner_text('#note'), g.evaluate('WD.faults')); g.evaluate("document.getElementById('front').style.display = 'none'"); g.evaluate(HELP); vr and (g.evaluate("document.getElementById('front').style.display = ''"), g.click('#vr'), g.wait_for_function('WD.xr'), g.evaluate(VR)); g.evaluate('(async () => {\n' + js + '\n})()'); f = g.evaluate('WD.faults')
        if f: print('FAULTS', f); bad = 1
    except Exception as e: print('FAILED', str(e)[:2500]); bad = 1
    for n, d in g.evaluate('window.SHOTS || []'): f = out.with_name(out.stem + '-' + n + (out.suffix or '.jpg')); f.parent.mkdir(parents=True, exist_ok=True); f.write_bytes(base64.b64decode(d.split(',')[1])); print('wrote', f)
    b.close()
print(f'{time.time() - t:.0f} s'); sys.exit(bad)
