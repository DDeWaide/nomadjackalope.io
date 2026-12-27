"""Photographs of the game on a flat screen, without a graphics chip.
usage: [Q=quest] [HOUR=11] [PLAY=1] [W=1280 H=720] python3 _shelflife/test/look.py OUT.jpg 'x,z,yaw,pitch[,eye]' ... ['@js to run first']      yaw in degrees: 0 looks north (into the store), 90 west. Several places make a sheet"""
import base64, functools, http.server, os, pathlib, sys, threading, time
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parents[2]; E = os.environ
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=str(ROOT))); threading.Thread(target=srv.serve_forever, daemon=True).start()
out = sys.argv[1]; spots = [a for a in sys.argv[2:] if not a.startswith('@')]; js = ' '.join(a[1:] for a in sys.argv[2:] if a.startswith('@')); W, H = int(E.get('W', 1280)), int(E.get('H', 720))
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox', '--mute-audio', '--autoplay-policy=no-user-gesture-required'])
    pg = b.new_context(viewport=dict(width=W, height=H), device_scale_factor=1).new_page(); logs = []; pg.set_default_timeout(400000)
    pg.on('console', lambda m: logs.append(m.type + ': ' + m.text[:1500]) if m.type in ('error', 'warning') and 'GPU stall' not in m.text else None); pg.on('pageerror', lambda e: logs.append('PAGEERROR ' + str(e)[:900]))
    t = time.time(); pg.goto(f"http://127.0.0.1:{srv.server_address[1]}/shelflife/index.html?shots=1&q={E.get('Q', 'pc')}"); 
    try:
        for _ in range(900):
            r = pg.evaluate('window.SL ? [!!(SL.ready || SL.dead), JSON.stringify(SL.took || {})] : [false, ""]')
            if r[0]: break
            time.sleep(1)
        print(r[1], flush=True); print('loaded in %.1f s' % (time.time() - t))
        pg.evaluate("window.F = n => new Promise(ok => { const a = SL.frameN + n, t = setInterval(() => { if (SL.frameN >= a) { clearInterval(t); ok(); } }, 15); }); SL.dry = true; SL.hold = .033; document.body.classList.add('in');")
        if E.get('PLAY', '1') == '1': pg.evaluate('SL.begin(true, 1)')
        if E.get('HOUR'): pg.evaluate(f"SL.hourFix = {E['HOUR']}")
        if js: print('js:', pg.evaluate('(async () => { ' + js + ' })()'))
        pics = []
        for s in spots or ['0,18.6,0,-4']:
            a = [float(v) for v in s.split(',')]; pg.evaluate("a => { SL.ME.goto(a[0], a[1]); SL.ME.yaw2 = a[2] * Math.PI / 180 - SL.ME.yaw; SL.ME.pitch = a[3] * Math.PI / 180; if (a[4] !== undefined) SL.ME.y = a[4]; SL.STOCK.dirty = true; }", a)
            pg.evaluate('F(16)'); d = pg.evaluate("(async () => { SL.dry = false; await F(1); await F(1); const c = document.getElementById('c'); const r = SL.renderer; r.render(SL.scene, SL.camera); const u = c.toDataURL('image/jpeg', .92); SL.dry = true; return [u, SL.calls, SL.trisN, SL.STOCK.shown]; })()"); print(s, 'draws', d[1], 'triangles', d[2], 'goods', d[3], '%.0f s' % (time.time() - t), flush=True); pics.append(base64.b64decode(d[0].split(',')[1]))
        import cv2, numpy as np
        I = [cv2.imdecode(np.frombuffer(x, np.uint8), 1) for x in pics]; c = 1 if len(I) == 1 else 2; I += [np.zeros_like(I[0])] * (-len(I) % c); cv2.imwrite(out, np.vstack([np.hstack(I[i:i + c]) for i in range(0, len(I), c)]), [1, 90])
    except Exception as e: print('SCRIPT ERROR', str(e)[:1500])
    try: print('faults:', pg.evaluate('SL.faults'), pg.evaluate('SL.dead || ""'), '%.1f s' % (time.time() - t))
    except Exception as e: print(e)
    seen = set()
    for l in logs:
        if l not in seen and len(seen) < 14: seen.add(l); print('  ', l)
    b.close()
