"""The same places before and after, quickly.   [ROOT=/tmp/lw] [Q=quest] [W=560 H=400] python3 shots.py OUT.jpg HOUR[,cloud,rain,snow] ['x,z,yaw,pitch' ...] ['@js']      no places: the six of notes/light.md"""
import base64, functools, http.server, os, pathlib, sys, threading, time
from playwright.sync_api import sync_playwright
import cv2, numpy as np
ROOT = os.environ.get('ROOT', str(pathlib.Path(__file__).resolve().parents[3])); W, H = int(os.environ.get('W', 560)), int(os.environ.get('H', 400)); SIX = ['-0.4,-7,60,-6', '-21.2,-9,-80,-8', '0,18.6,0,-5', '-13.4,-2.4,25,-5', '4,12,20,-8', '-21.8,5.6,30,-14']
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=ROOT)); threading.Thread(target=srv.serve_forever, daemon=True).start()
out, hour = sys.argv[1], [float(v) for v in sys.argv[2].split(',')]; rest = [a for a in sys.argv[3:] if a]; js = ' '.join(a[1:] for a in rest if a[0] == '@'); spots = [a for a in rest if a[0] != '@'] or SIX
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox', '--mute-audio']); pg = b.new_context(viewport=dict(width=W, height=H), device_scale_factor=1).new_page(); pg.set_default_timeout(500000); t = time.time(); seen = set()
    def log(m):
        s = m.text[:900]
        if (m.type in ('error', 'log') or 'WebGL' in s and 'stall' not in s) and '404' not in s and s not in seen and len(seen) < 12: seen.add(s); print(m.type, s)
    pg.on('console', log); pg.on('pageerror', lambda e: print('ERR', str(e)[:300]))
    pg.goto(f"http://127.0.0.1:{srv.server_address[1]}/shelflife/index.html?shots=1&q={os.environ.get('Q', 'quest')}"); pg.wait_for_function('window.SL && (SL.ready || SL.dead)')
    pg.evaluate("([h]) => { window.F = n => new Promise(ok => { const a = SL.frameN + n, t = setInterval(() => { if (SL.frameN >= a) { clearInterval(t); ok(); } }, 5); }); SL.dry = true; SL.hold = .033; document.body.classList.add('in'); SL.say = () => {}; SL.begin(true, 1); SL.hourFix = h[0]; const u = SL.LIGHT.update; SL.LIGHT.update = (dt, o) => u(dt, Object.assign(o, h[1] === undefined ? { cloud: .25, rain: 0, snow: 0 } : { cloud: h[1], rain: h[2] || 0, snow: h[3] || 0 })); }", [hour])
    if js: pg.evaluate('(async () => { ' + js + ' })()')
    I = []
    for s in spots:
        a = [float(v) for v in s.split(',')]; t1 = time.time(); pg.evaluate("a => { SL.ME.goto(a[0], a[1]); SL.ME.yaw2 = a[2] * Math.PI / 180 - SL.ME.yaw; SL.ME.pitch = a[3] * Math.PI / 180; if (a[4] !== undefined) SL.ME.y = a[4]; SL.STOCK.dirty = true; SL.LIGHT.hour = undefined; }", a); pg.evaluate('F(14)'); pg.evaluate('SL.LIGHT.hour = undefined'); pg.evaluate('F(1)')
        u = pg.evaluate("(async () => { for (const o of SL.scene.children) if (/board|note|sheet|card/.test(o.name)) o.visible = false; if (window.PRE) PRE(); const r = SL.renderer; r.render(SL.scene, SL.camera); return document.getElementById('c').toDataURL('image/jpeg', .93); })()"); I.append(cv2.imdecode(np.frombuffer(base64.b64decode(u.split(',')[1]), np.uint8), 1)); print(s, '%.0f s' % (time.time() - t1), pg.evaluate("[SL.LIGHT.exposure.toPrecision(3), SL.LIGHT.now.adapt.toPrecision(3), Math.round(SL.LIGHT.now.out), SL.renderer.info.render.calls]"), flush=True)
    c = 1 if len(I) == 1 else 2 if len(I) < 5 else 3; I += [np.zeros_like(I[0])] * (-len(I) % c); cv2.imwrite(out, np.vstack([np.hstack(I[i:i + c]) for i in range(0, len(I), c)]), [1, 90]); print('faults', pg.evaluate('SL.faults'), '%.0f s' % (time.time() - t)); b.close()
