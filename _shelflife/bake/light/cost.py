"""What a point costs, on the processor's own drawing (not a Quest, but good for before and after).   python3 cost.py 10_shade.js [other 10_shade.js ...]      ms for 1 million points"""
import functools, http.server, pathlib, sys, threading
from playwright.sync_api import sync_playwright
R = pathlib.Path(__file__).resolve().parents[3]; S = R / '_shelflife' / 'src'
CASES = {'wall': 'vec3 p = vec3(-20. + u.x * 8., .5 + u.y * 4., -20.9), n = vec3(0., 0., 1.); float r = .7;', 'floor': 'vec3 p = vec3(-9.5 + u.x * 2., 0., -8. + u.y * 9.), n = vec3(0., 1., 0.); float r = .3;', 'pack on a shelf': 'vec3 p = vec3(-24.6 + u.x * .02, 1. + u.y * .15, -12. + u.x * 2.), n = vec3(1., 0., 0.); float r = .36;', 'back of a shelf': 'vec3 p = vec3(-24.95, .2 + u.y * 1.6, -14. + u.x * 8.), n = vec3(1., 0., 0.); float r = .7;', 'clothes': 'vec3 p = vec3(-5. + u.x, 1. + u.y * .4, 3.), n = normalize(vec3(.3, .2, 1.)); float r = .92;'}
PAGE = '''<body><script src="/shelflife/lib.js"></script><script>const T = %s; %s</script><script>%s
window.go = (code, lamps, cheap) => { const c = document.createElement('canvas'), R = new THREE.WebGLRenderer({ canvas: c, antialias: false }); R.setSize(700, 700, false); const U = SL.U.uS.value; U[36] = lamps; U[38] = cheap; for (let i = 0; i < 6; i++) { U.set([-22 + i, 1, -9, 14], (26 + i * 3) * 4); U.set([.1, .1, .1, 0], (27 + i * 3) * 4); U.set([0, 0, 1, -1], (28 + i * 3) * 4); } U.set([.3, .5, .8, 1], 8); U.set([3, 3, 3, 0], 12);
 const m = SL.shader({ vertex: 'out vec2 q; void main(){ q = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragment: 'in vec2 q; void main(){ vec2 u = q; ' + code + ' vec3 v = normalize(vec3(-22., 1.6, -6.) - p); if (dot(v, n) < 0.) v = reflect(v, n); frag = slOut(slShade(p, n, v, vec3(.4), r, 0., 1.), 1.); }' }), o = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m), s = new THREE.Scene(), k = new THREE.Camera(); o.frustumCulled = false; s.add(o); const g = R.getContext(), px = new Uint8Array(4); let b = 1e9; for (let i = 0; i < 9; i++) { const t = performance.now(); R.render(s, k); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); const d = performance.now() - t; if (i > 1) b = Math.min(b, d); } R.dispose(); return b / .49; };</script>'''
files = sys.argv[1:] or [str(S / '10_shade.js')]; pages = {f'/{i}.html': PAGE % (i, (S / '05_base.js').read_text() + ";SL.tier = { id: 'quest'" + (', low: 1' if f.endswith(':low') else '') + ' };', pathlib.Path(f.replace(':low', '')).read_text()) for i, f in enumerate(files)}
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def do_GET(self):
        if self.path in pages: b = pages[self.path].encode(); self.send_response(200); self.send_header('Content-Type', 'text/html'); self.end_headers(); self.wfile.write(b)
        else: super().do_GET()
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=str(R))); threading.Thread(target=srv.serve_forever, daemon=True).start()
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox']); G = []
    for i in range(len(files)): g = b.new_page(); g.on('console', lambda m: print(m.text[:600]) if m.type == 'error' and '404' not in m.text else None); g.goto(f'http://127.0.0.1:{srv.server_address[1]}/{i}.html'); G.append(g)
    print(f'{"":34}', *[pathlib.Path(f).name[:22].rjust(24) for f in files])
    for n, c in CASES.items():
        for l, ch in ((0, 0), (2, 0), (0, 2)): print(f'{n + (", two lamps" if l else "") + (", cheap(2)" if ch else ""):34}', *[f"{g.evaluate('([c, l, k]) => go(c, l, k)', [c, l, ch]):24.0f}" for g in G], flush=True)
    b.close()
