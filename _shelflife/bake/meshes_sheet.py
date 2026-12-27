"""contact sheets from the real binaries, three.js in headless Chrome:  python3 meshes_sheet.py OUT.png name,name,... [key=value ...]   keys: cols w h lod open yaw pit clay zoom real(=1: the real labels)
names: product ids or shape names"""
import sys, os, threading, http.server, functools; from playwright.sync_api import sync_playwright
ROOT = '/home/claude/sl'
class Hd(http.server.SimpleHTTPRequestHandler):
    def __init__(s, *a, **k): super().__init__(*a, directory=ROOT, **k)
    def translate_path(s, p): return '/tmp/cat.json' if p.startswith('/tmpcat') else super().translate_path(p)
    def log_message(s, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), Hd); threading.Thread(target=srv.serve_forever, daemon=True).start()
def shots(jobs):
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox', '--disable-background-networking', '--disable-component-update', '--disable-sync', '--no-first-run'])
        for out, names, kw in jobs:
            n = len(names.split(',')); c = int(kw.get('cols', 5)); w, h = int(kw.get('w', 380)), int(kw.get('h', 380)); pg = b.new_page(viewport=dict(width=c * w, height=-(-n // c) * h)); pg.on('console', lambda m: print(m.text[:400]) if 'ERR' in m.text or m.type == 'error' else None); pg.goto(f'http://127.0.0.1:{srv.server_port}/_shelflife/bake/meshes_sheet.html?n={names}&' + '&'.join(f'{k}={v}' for k, v in kw.items())); pg.wait_for_function("document.title=='done'", timeout=120000); pg.screenshot(path=out); pg.close(); print(out)
        b.close()
if __name__ == '__main__': shots([(sys.argv[1], sys.argv[2], dict(a.split('=') for a in sys.argv[3:]))])
