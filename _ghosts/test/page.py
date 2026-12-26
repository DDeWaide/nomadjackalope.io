"""python3 _ghosts/test/page.py OUT_PREFIX : the start page as a PC, a phone and a Quest's own browser show it"""
import functools, http.server, pathlib, sys, threading
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parents[2]; out = sys.argv[1]
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=str(ROOT))); threading.Thread(target=srv.serve_forever, daemon=True).start(); port = srv.server_address[1]
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'])
    for n, w, h, js in (('pc', 1440, 900, ''), ('phone', 412, 915, ''), ('quest', 1100, 700, "Object.defineProperty(navigator, 'xr', { value: { isSessionSupported: async m => true } }); localStorage.setItem('gh:at', '3'); localStorage.setItem('gh:set', JSON.stringify({ scare: 'spooky', name: 'Sam' }));")):
        g = b.new_context(viewport=dict(width=w, height=h), device_scale_factor=1).new_page(); log = []; g.on('console', lambda m: log.append(m.text) if m.type == 'error' else None); g.on('pageerror', lambda e: log.append('PAGE ' + str(e))); js and g.add_init_script(js); g.goto(f'http://127.0.0.1:{port}/ghosts/'); g.wait_for_function('window.GH && (GH.ready || GH.dead)', timeout=120000); g.wait_for_timeout(9000); g.evaluate('GH.hold = true'); g.wait_for_timeout(300); g.screenshot(path=f'{out}_{n}.png'); print(n, g.evaluate('[GH.dead, GH.faults, document.documentElement.scrollWidth, innerWidth]'), [l[:200] for l in log[:4]])
        if n == 'quest': g.evaluate("document.querySelector('#grown').open = true; document.querySelector('#front').scrollTop = 1e6"); g.wait_for_timeout(200); g.screenshot(path=f'{out}_{n}2.png')
    b.close()
