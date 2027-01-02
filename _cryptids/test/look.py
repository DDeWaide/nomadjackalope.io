"""python3 _cryptids/test/look.py OUT W H 'name[:seconds[:distance]]' ... : opens the page, stands in front of an alcove, lets it run and takes a picture. A name can also be x,z,yaw,pitch"""
import os, sys, threading, http.server, functools, pathlib, json, time
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parents[2]; out, W, H = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=str(ROOT))); threading.Thread(target=srv.serve_forever, daemon=True).start(); port = srv.server_address[1]
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio']); g = b.new_page(viewport=dict(width=W, height=H)); log = []; g.on('console', lambda m: log.append(m.text) if m.type in ('error', 'warning') else None); g.on('pageerror', lambda e: log.append('PAGE ' + str(e))); t = time.time(); g.goto(f'http://127.0.0.1:{port}/cryptids/?hold=1&shots=1'); g.wait_for_function('CZ.ready || CZ.dead', timeout=240000); print('open after %.1f s' % (time.time() - t), g.evaluate('CZ.dead || ""')); g.add_style_tag(content='#front{display:none!important}')
    import base64, cv2, numpy as np
    ims = []
    for a in sys.argv[4:]:
        if a.startswith('@'):
            print('js', g.evaluate('(async () => { const T = n => { CZ.dry = true; for (let i = 0; i < n * 30; i++) CZ.tick(1 / 30); CZ.dry = false; }, V = (x, y, z) => new THREE.Vector3(x, y, z); ' + a[1:] + ' })()')); continue
        q = a.split(':'); n = q[0]; sec = float(q[1]) if len(q) > 1 and q[1] else 1; d = float(q[2]) if len(q) > 2 and q[2] else 2.9; pit = float(q[3]) if len(q) > 3 else -3
        r = g.evaluate('''([n, sec, d, pit]) => { if (n === '.') { CZ.pitch = CZ.flat.pitch * 180 / Math.PI; } else if (n.includes(',')) { const [x, z, y, p] = n.split(',').map(Number); CZ.you.x = x; CZ.you.z = z; CZ.you.yaw = (y || 0) * Math.PI / 180; CZ.pitch = p || 0; } else { CZ.goSee(n, d); CZ.pitch = pit; const S = CZ.stalls.find(s => s.name === n); S.t = 0; } CZ.flat.pitch = CZ.pitch * Math.PI / 180; CZ.flat.yaw = 0; let s = 0; const st = 1 / 30; while (s < sec) { CZ.dry = s < sec - st * 1.5; CZ.tick(st); s += st; } const c = CZ.renderer.domElement; return [c.toDataURL('image/jpeg', .92), CZ.calls, CZ.tris, CZ.faults.slice(0, 6)]; }''', [n, sec, d, pit]); im = cv2.imdecode(np.frombuffer(base64.b64decode(r[0].split(',')[1]), np.uint8), 1); os.environ.get('PLAIN') or cv2.putText(im, a, (10, 24), 0, .6, (255, 255, 255), 1, cv2.LINE_AA); ims.append(im); print(a, 'draws', r[1], 'triangles', r[2], r[3] or '')
    c = 2 if len(ims) > 1 else 1; c = 3 if len(ims) > 4 else c
    while len(ims) % c: ims.append(np.zeros_like(ims[0]))
    cv2.imwrite(out, np.vstack([np.hstack(ims[i:i + c]) for i in range(0, len(ims), c)]), [1, 88]); [print('LOG', l[:400]) for l in dict.fromkeys(log)]; b.close()
