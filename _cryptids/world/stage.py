"""A look at a piece of the street in the real light, without a screen.
   nice -n 10 python3 _cryptids/world/stage.py OUT.jpg WIDTH HEIGHT [file.js ...] [-e "js"] [-s] [-w SECONDS]
Loads three.js, 10_data.js, 05_build.js, 20_light.js and the given files (paths from the repository's root or absolute) in one function, loads sky and surfaces, runs the js (may use await), draws the shadow map and one picture.
The js puts things into WD.scene (WD.casts(thing) if it throws a shadow) and sets WD.eye(x, y, z, lookx, looky, lookz, vertical field of view in degrees).
Several pictures of one scene: await WD.snap('name') inside the js, each one is written next to OUT as OUT-name.jpg.
A flat lawn with a road along the z axis lies at y = 0 unless the js sets WD.bare = true before its first await, or adds its own ground and calls WD.floor.visible = false.
-s: surfaces at half size, faster. What the page writes to the console comes out here. Only one picture is drawn at a time on this machine: the others wait in line."""
import sys, pathlib, json, base64, fcntl, threading, http.server, functools, time
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parents[2]; a = sys.argv[1:]; out = pathlib.Path(a.pop(0)); W, H = int(a.pop(0)), int(a.pop(0)); files, js, small, wait = [], '', False, 240
while a:
    x = a.pop(0)
    if x == '-e': js += a.pop(0) + '\n'
    elif x == '-s': small = True
    elif x == '-w': wait = int(a.pop(0))
    else: files.append(pathlib.Path(x) if x.startswith('/') else ROOT / x)
S = pathlib.Path(__file__).resolve().parent / 'src'; code = '\n'.join(p.read_text() for p in [S / '05_build.js', S / '10_data.js', S / '20_light.js'] + files if p.name not in () )
code = code.replace((S / '05_build.js').read_text() + '\n', '', 1); code = (S / '10_data.js').read_text() + '\n' + (S / '05_build.js').read_text() + '\n' + '\n'.join(p.read_text() for p in [S / '20_light.js'] + [f for f in files if f.name not in ('05_build.js', '10_data.js', '20_light.js')])
page = '''<!DOCTYPE html><meta charset="utf-8"><body style="margin:0;background:#000"><script src="/krampusnacht/three.min.js"></script><script>(() => {
'use strict';
''' + code + '''
const cv = document.createElement('canvas'); cv.width = ''' + str(W) + '''; cv.height = ''' + str(H) + '''; document.body.appendChild(cv); const R = WD.R = new THREE.WebGLRenderer({ canvas: cv, context: cv.getContext('webgl2', { alpha: false, antialias: true, preserveDrawingBuffer: true }), antialias: true, preserveDrawingBuffer: true }); R.setPixelRatio(1); R.setSize(cv.width, cv.height, false); R.outputColorSpace = THREE.SRGBColorSpace; const C = WD.camera = new THREE.PerspectiveCamera(60, cv.width / cv.height, .05, 6000);
WD.eye = (x, y, z, a, b, c, f = 60) => { C.position.set(x, y, z); C.fov = f; C.updateProjectionMatrix(); C.lookAt(a, b, c); C.updateMatrixWorld(); }; WD.eye(0, 1.65, 9, 0, 1.6, 0); WD.small = ''' + ('true' if small else 'false') + ''';
WD.snap = async name => { WD.scene.updateMatrixWorld(true); WD.shadows(R, WD.shadowHalf || 60, WD.shadowLow === undefined ? -4 : WD.shadowLow, WD.shadowHigh || 24); WD.shadowsMoving(R, C.position); C.layers.set(0); R.info.autoReset = false; R.info.reset(); R.render(WD.scene, C); const i = R.info.render; console.log('picture ' + (name || '') + ': ' + i.calls + ' draws, ' + i.triangles + ' triangles'); (window.SHOTS = window.SHOTS || []).push([name || '', cv.toDataURL('image/jpeg', .93)]); };
window.GO = (async () => { const t0 = performance.now(); await WD.light(WD.q.get('sky') || 'evening'); await WD.surfaces(); const user = (async () => {
''' + js + '''
})(); if (!WD.bare) { const b = new Build(); b.skin(SURF.lawn, '#ffffff'); b.quad([-60, 0, 60], [-3.6, 0, 60], [-3.6, 0, -60], [-60, 0, -60]); b.quad([3.6, 0, 60], [60, 0, 60], [60, 0, -60], [3.6, 0, -60]); b.skin(SURF.road, '#ffffff'); b.quad([-3.6, 0, 60], [3.6, 0, 60], [3.6, 0, -60], [-3.6, 0, -60]); WD.floor = b.mesh(); WD.scene.add(WD.floor); }
await user; if (!window.SHOTS) await WD.snap(''); console.log('ready after ' + Math.round(performance.now() - t0) + ' ms'); return true; })(); })();</script>'''
class Q(http.server.SimpleHTTPRequestHandler):
    def __init__(s, *k, **w): super().__init__(*k, directory=str(ROOT), **w)
    def log_message(s, *k): pass
    def do_GET(s):
        if s.path.startswith('/cryptids/stage'): b = page.encode(); s.send_response(200); s.send_header('Content-Type', 'text/html'); s.send_header('Content-Length', str(len(b))); s.end_headers(); s.wfile.write(b); return
        super().do_GET()
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), Q); threading.Thread(target=srv.serve_forever, daemon=True).start()
lock = open('/tmp/stage.lock', 'w'); t = time.time(); fcntl.flock(lock, fcntl.LOCK_EX)
if time.time() - t > 5: print(f'waited {time.time() - t:.0f} s in line')
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio']); g = b.new_page(viewport=dict(width=W, height=H)); bad = []
    g.on('console', lambda m: print(m.text[:3000])); g.on('pageerror', lambda e: (bad.append(1), print('PAGE ERROR', str(e)[:2000]))); g.goto(f'http://127.0.0.1:{srv.server_port}/cryptids/stage.html', wait_until='commit')
    try: g.wait_for_function('window.GO', timeout=60000); g.evaluate('GO', None) if False else g.evaluate('Promise.race([GO, new Promise((_, n) => setTimeout(() => n(new Error("too slow")), ' + str(wait * 1000) + '))])')
    except Exception as e: print('FAILED', str(e)[:2500]); bad.append(1)
    for n, d in (g.evaluate('window.SHOTS || []')): f = out if not n else out.with_name(out.stem + '-' + n + out.suffix); f.parent.mkdir(parents=True, exist_ok=True); f.write_bytes(base64.b64decode(d.split(',')[1])); print('wrote', f)
    b.close()
sys.exit(1 if bad else 0)
