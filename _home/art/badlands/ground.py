"""Reads a piece of the real ground out of the Badlands game, for walls.py: heights to a metre, 1500 m wide and 1000 m deep, and the colours of the beds.   python3 ground.py     writes ground.npz here"""
import base64, functools, http.server, io, json, pathlib, sys, threading, numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright
HERE = pathlib.Path(__file__).resolve().parent; SITE = HERE.parents[2]; X0, Z0, NX, NZ = 2076, 440, 1500, 1000
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=str(SITE))); threading.Thread(target=srv.serve_forever, daemon=True).start()
JS = '''async ([x0, z0, nx, nz]) => { const W = BL.world, o = new Uint16Array(nx * nz); for (let j = 0; j < nz; j++) { for (let i = 0; i < nx; i++) o[j * nx + i] = Math.round(W.ground(x0 + i, z0 + j, 1) * 200); if (j % 20 === 0) await new Promise(r => setTimeout(r, 0)); } const b = new Uint8Array(o.buffer); let s = ''; for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode.apply(null, b.subarray(i, i + 32768)); return btoa(s); }'''
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox', '--mute-audio']); pg = b.new_page(viewport={'width': 320, 'height': 200}); pg.set_default_timeout(400000)
    pg.goto(f'http://127.0.0.1:{srv.server_port}/badlands/?hold=1&shots=1&fresh=1&dome=512&q=high&novisit=1'); pg.wait_for_function('window.BL && (BL.ready || BL.dead)'); d = pg.evaluate(JS, [X0, Z0, NX, NZ]); b.close()
h = np.frombuffer(base64.b64decode(d), np.uint16).reshape(NZ, NX).astype(np.float32) / 200; beds = np.array(Image.open(SITE / 'badlands/data/beds.png').convert('RGB'))[0].astype(np.uint8)
np.savez_compressed(HERE / 'ground.npz', h=(h * 20).round().astype(np.uint16), beds=beds, at=np.array([X0, Z0])); print(h.shape, h.min(), h.max(), beds.shape, (HERE / 'ground.npz').stat().st_size // 1024, 'KB')
