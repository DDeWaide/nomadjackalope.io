"""One view or more at many hours in one go.   ROOT=/tmp/lw BOX=1 python3 hours.py OUT.jpg 'hour,cloud,rain' ... -- 'x,z,yaw,pitch' ... ['@js']"""
import base64, functools, http.server, os, pathlib, re, sys, threading
from playwright.sync_api import sync_playwright
import cv2, numpy as np
HERE = pathlib.Path(__file__).resolve().parent; ROOT = os.environ.get('ROOT', str(HERE.parents[2])); W, H = int(os.environ.get('W', 800)), int(os.environ.get('H', 460))
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=ROOT)); threading.Thread(target=srv.serve_forever, daemon=True).start()
out, a = sys.argv[1], sys.argv[2:]; k = a.index('--'); hours = [[float(v) for v in s.split(',')] for s in a[:k]]; rest = a[k + 1:]; spots = [s for s in rest if s[0] != '@']; js = ' '.join(s[1:] for s in rest if s[0] == '@')
box = re.search(r"const B = .*?SL\.STORE\.group\.visible = false;", (HERE / 'look.sh').read_text(), re.S).group(0) if os.environ.get('BOX') else ''
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox', '--mute-audio']); pg = b.new_context(viewport=dict(width=W, height=H), device_scale_factor=1).new_page(); pg.set_default_timeout(300000); pg.on('console', lambda m: print(m.text[:600]) if m.type == 'log' else None); pg.on('pageerror', lambda e: print('ERR', str(e)[:300]))
    pg.goto(f"http://127.0.0.1:{srv.server_address[1]}/shelflife/index.html?shots=1&q={os.environ.get('Q', 'pc')}"); pg.wait_for_function('window.SL && (SL.ready || SL.dead)')
    pg.evaluate("window.F = n => new Promise(ok => { const a = SL.frameN + n, t = setInterval(() => { if (SL.frameN >= a) { clearInterval(t); ok(); } }, 10); }); SL.dry = true; SL.hold = .033; document.body.classList.add('in'); SL.say = () => {}; SL.begin(true, 1); const u = SL.LIGHT.update; SL.LIGHT.update = (dt, o) => u(dt, Object.assign(o, window.WX || {})); 0")
    pg.evaluate('(async () => { ' + box + js + ' })()'); rows = []
    for h in hours:
        r = []
        for s in spots:
            c = [float(v) for v in s.split(',')]; pg.evaluate("([a, h]) => { SL.hourFix = h[0]; window.WX = { cloud: h[1] === undefined ? .25 : h[1], rain: h[2] || 0, snow: h[3] || 0 }; if (h[4] !== undefined) WX.day = h[4]; SL.LIGHT.hour = undefined; SL.ME.goto(a[0], a[1]); SL.ME.yaw2 = a[2] * Math.PI / 180 - SL.ME.yaw; SL.ME.pitch = a[3] * Math.PI / 180; if (a[4] !== undefined) SL.ME.y = a[4]; SL.STOCK.dirty = true; }", [c, h])
            pg.evaluate('F(8)'); pg.evaluate('SL.LIGHT.hour = undefined'); u = pg.evaluate("(async () => { await F(2); SL.dry = false; await F(1); await F(1); const r = SL.renderer; r.render(SL.scene, SL.camera); const u = document.getElementById('c').toDataURL('image/jpeg', .92); SL.dry = true; return u; })()"); r.append(cv2.imdecode(np.frombuffer(base64.b64decode(u.split(',')[1]), np.uint8), 1))
        rows.append(np.hstack(r)); print(h, pg.evaluate("[SL.LIGHT.exposure.toPrecision(3), SL.LIGHT.now.adapt.toPrecision(3), Math.round(SL.LIGHT.now.out), +SL.LIGHT.lux(-14.8, .1, -2.5).toPrecision(3), Math.round(SL.LIGHT.now.el)].join(' ')"), flush=True)
    cv2.imwrite(out, np.vstack(rows), [1, 88]); print('faults', pg.evaluate('SL.faults')); b.close()
