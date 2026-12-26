"""python3 _ghosts/test/look.py OUT.jpg W H 'x,z,yaw,pitch[:seconds]' '@js' ... : opens the page on a screen, stands in the practice house, lets it run and takes pictures.
'.' or '.:seconds' stays where it is. '@...' runs a piece of JavaScript first: T(s) lets s seconds pass without drawing. QUERY=... adds to the address. PLAIN=1 leaves the captions off"""
import base64, functools, http.server, os, pathlib, sys, threading, time
import cv2, numpy as np
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parents[2]; out, W, H = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=str(ROOT))); threading.Thread(target=srv.serve_forever, daemon=True).start(); port = srv.server_address[1]
GO = '''([n, sec]) => { const D = Math.PI / 180; if (n !== '.') { const [x, z, y, p] = n.split(',').map(Number); GH.you.x = x; GH.you.z = z; GH.you.yaw = 0; GH.flat.yaw = (y || 0) * D; GH.flat.pitch = (p || 0) * D; } let s = 0; const st = 1 / 30; while (s < sec) { GH.dry = s < sec - st * 1.5; GH.tick(st); s += st; } return [GH.renderer.domElement.toDataURL('image/jpeg', .93), GH.calls, GH.tris, GH.faults.slice(0, 6)]; }'''
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio', '--autoplay-policy=no-user-gesture-required']); g = b.new_page(viewport=dict(width=W, height=H)); log = []
    g.on('console', lambda m: log.append(m.text) if m.type in ('error', 'warning') and 'GPU stall' not in m.text else None); g.on('pageerror', lambda e: log.append('PAGE ' + str(e))); t = time.time(); g.goto(f'http://127.0.0.1:{port}/ghosts/?hold=1&shots=1&{os.environ.get("QUERY", "")}'); g.wait_for_function('window.GH && (GH.ready || GH.dead)', timeout=240000); print('open after %.1f s' % (time.time() - t), g.evaluate('GH.dead || ""')); g.add_style_tag(content='#front{display:none!important}'); g.set_default_timeout(560000); ims = []
    if not g.evaluate('GH.dead || ""'):
        for a in sys.argv[4:]:
            if a.startswith('@'): print('js', g.evaluate('(async () => { const T = n => { GH.dry = true; for (let i = 0; i < n * 30; i++) GH.tick(1 / 30); GH.dry = false; }, V = (x, y, z) => new THREE.Vector3(x, y, z); ' + a[1:] + ' })()')); continue
            q = a.split(':'); t = time.time(); r = g.evaluate(GO, [q[0], float(q[1]) if len(q) > 1 and q[1] else .07]); im = cv2.imdecode(np.frombuffer(base64.b64decode(r[0].split(',')[1]), np.uint8), 1); os.environ.get('PLAIN') or cv2.putText(im, a, (10, 20), 0, .5, (255, 255, 255), 1, cv2.LINE_AA); ims.append(im); print(a, 'draws', r[1], 'triangles', r[2], '%.1f s' % (time.time() - t), r[3] or '')
    if ims:
        c = 3 if len(ims) > 4 else 2 if len(ims) > 1 else 1
        while len(ims) % c: ims.append(np.zeros_like(ims[0]))
        cv2.imwrite(out, np.vstack([np.hstack(ims[i:i + c]) for i in range(0, len(ims), c)]), [1, 88])
    [print('LOG', l[:700]) for l in list(dict.fromkeys(log))[:14]]; b.close()
