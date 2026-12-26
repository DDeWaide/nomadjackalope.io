"""nice -n 10 python3 _cryptids/world/pack_proof.py [name ...]
Does a browser really get out of cryptids/world/*.astc what pack.py put in? Three questions, one after the other:
 1. do places and lengths in pack.json agree with the definition of the format (16 bytes a block, blocks rounded up, every layer, every level)?
 2. does Chrome, through 15_pack.js and three.js, show the same bytes as Arm's own unpacker, in every level and layer? (Chrome's usual software chip does not read ASTC. Mesa's does, as OpenGL ES on a virtual screen.)
 3. does a Quest 2 (?low=1) really leave the biggest level on the server, with a server that knows parts of files and with one that does not?
browser(...) and Server are also useful for looking at the whole page with packed pictures: see street() below:  pack_proof.py --street OUT.jpg SITE [query]"""
import base64, fcntl, http.server, json, os, pathlib, subprocess, sys, threading, time, zlib
import numpy as np
HERE = pathlib.Path(__file__).resolve().parent; ROOT = HERE.parents[1]; sys.path.insert(0, str(HERE)); import pack
from playwright.sync_api import sync_playwright

def queue(): f = open('/tmp/stage.lock', 'w'); fcntl.flock(f, fcntl.LOCK_EX); return f   # one browser at a time on this machine, together with stage.py
class Server:
    """a plain file server; parts=True: understands Range. sent: how many bytes went out for each file"""
    def __init__(s, root=ROOT, parts=True, pages=None):
        s.sent = {}; own = s; pages = pages or {}
        class H(http.server.SimpleHTTPRequestHandler):
            def __init__(h, *k, **w): super().__init__(*k, directory=str(root), **w)
            def log_message(h, *k): pass
            def do_GET(h):
                p = h.path.split('?')[0]
                if p in pages: b = pages[p]; b = b() if callable(b) else b; b = b.encode() if isinstance(b, str) else b; h.send_response(200); h.send_header('Content-Type', 'text/html' if p.endswith('.html') else 'application/octet-stream'); h.send_header('Content-Length', str(len(b))); h.end_headers(); h.wfile.write(b); return
                f = pathlib.Path(h.translate_path(h.path)); r = h.headers.get('Range')
                if not p.endswith('.astc') or not f.exists(): return super().do_GET()
                b = f.read_bytes(); n = len(b)
                if parts and r: a, e = r.split('=')[1].split('-'); a, e = int(a), int(e or n - 1); b = b[a:e + 1]; h.send_response(206); h.send_header('Content-Range', f'bytes {a}-{min(e, n - 1)}/{n}')
                else: h.send_response(200)
                h.send_header('Content-Type', 'application/octet-stream'); h.send_header('Content-Length', str(len(b))); h.end_headers()
                try:
                    for i in range(0, len(b), 65536): h.wfile.write(b[i:i + 65536]); own.sent[f.name] = own.sent.get(f.name, 0) + len(b[i:i + 65536])
                except (BrokenPipeError, ConnectionResetError): pass
        T = type('T', (http.server.ThreadingHTTPServer,), dict(request_queue_size=64)); s.s = T(('127.0.0.1', 0), H); s.s.daemon_threads = True; threading.Thread(target=s.s.serve_forever, daemon=True).start(); s.at = f'http://127.0.0.1:{s.s.server_port}'

class browser:
    """Chrome on a virtual screen with Mesa's OpenGL ES, which reads ASTC"""
    def __init__(s, w=960, h=640): s.size = (w, h)
    def __enter__(s):
        for n in range(80, 99):
            if not os.path.exists(f'/tmp/.X{n}-lock'): break
        s.x = subprocess.Popen(['Xvfb', f':{n}', '-screen', '0', '1400x1000x24'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1.2); s.p = sync_playwright().start()
        s.b = s.p.chromium.launch(executable_path='/usr/bin/google-chrome', headless=False, env=dict(os.environ, DISPLAY=f':{n}', LIBGL_ALWAYS_SOFTWARE='1', GALLIUM_DRIVER='llvmpipe'), args=['--use-gl=angle', '--use-angle=gles', '--ozone-platform=x11', '--ignore-gpu-blocklist', '--mute-audio', '--disable-gpu-sandbox', '--no-sandbox', '--disable-gpu-watchdog', '--disable-background-networking', '--enable-precise-memory-info'], timeout=60000)
        s.page = s.b.new_page(viewport=dict(width=s.size[0], height=s.size[1])); s.page.on('console', lambda m: print('   page:', m.text[:400])); s.page.on('pageerror', lambda e: print('   PAGE ERROR', str(e)[:900])); return s.page
    def __exit__(s, *k): s.b.close(); s.p.stop(); s.x.terminate(); s.x.wait()

PAGE = lambda: '<!DOCTYPE html><meta charset="utf-8"><canvas id="c" width="64" height="64"></canvas><script src="/krampusnacht/three.min.js"></script><script>(() => {\n"use strict";\n' + (HERE / 'src' / '10_data.js').read_text() + '\n' + (HERE / 'src' / '15_pack.js').read_text() + '''
WD.dir = '/cryptids/world/'; WD.low = WD.q.get('low') === '1'; const R = WD.R = new THREE.WebGLRenderer({ canvas: document.getElementById('c') }), S = new THREE.Scene(), C = new THREE.Camera(); R.outputColorSpace = THREE.LinearSRGBColorSpace;
window.LOAD = async (name, array, o) => { const t0 = performance.now(), t = await WD.pack[array ? 'array' : 'texture'](name, o); if (!t) return null; window.T = window.T || {}; window.T[name] = t; return { size: [t.image.width, t.image.height, t.image.depth || 0], levels: t.mipmaps.length, bytes: t.userData.bytes, kept: !!t.mipmaps[0].data, ms: Math.round(performance.now() - t0) }; };
/* every level and layer drawn point by point and laid beside what Arm's unpacker says */
window.TEST = async (name, array, light, skip) => { const t = window.T[name], q = new THREE.PlaneGeometry(2, 2), out = []; const m = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, uniforms: { t: { value: t }, l: { value: 0 }, k: { value: 0 } }, vertexShader: 'in vec3 position; void main(){ gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: `precision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DArray; uniform ${array ? 'sampler2DArray' : 'sampler2D'} t; uniform int l, k; out vec4 o; void main(){ vec4 c = texelFetch(t, ${array ? 'ivec3(gl_FragCoord.xy, k)' : 'ivec2(gl_FragCoord.xy)'}, l); ${light ? 'c.rgb = mix(c.rgb*12.92, 1.055*pow(max(c.rgb, vec3(1e-9)), vec3(1./2.4)) - .055, step(.0031308, c.rgb));' : ''} o = floor(clamp(c, 0., 1.)*255. + .5)/255.; }` }); const s = new THREE.Scene(); const mesh = new THREE.Mesh(q, m); mesh.frustumCulled = false; s.add(mesh);
  for (let l = 0; l < t.mipmaps.length; l++) { const { width: w, height: h } = t.mipmaps[l], g = new THREE.WebGLRenderTarget(w, h, { depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }), a = new Uint8Array(w * h * 4); let worst = 0, differ = 0; m.uniforms.l.value = l; for (let k = 0; k < Math.max(1, t.image.depth || 0); k++) { m.uniforms.k.value = k; R.setRenderTarget(g); R.render(s, C); R.readRenderTargetPixels(g, 0, 0, w, h, a); const b = new Uint8Array(await (await fetch(`/ref/${name}/${l + skip}/${k}`)).arrayBuffer()); if (b.length !== a.length) return 'reference has ' + b.length + ' bytes instead of ' + a.length; for (let i = 0; i < a.length; i++) { const d = Math.abs(a[i] - b[i]); if (d) { differ++; if (d > worst) worst = d; } } } R.setRenderTarget(null); g.dispose(); out.push([l, w, h, worst, differ]); } const e = R.getContext().getError(); return { levels: out, error: e }; };
window.ON = () => [WD.packed, WD.low]; })();</script>'''

def level(J, name, k):
    j = J[name]; at, n = j['levels'][k]; raw = (ROOT / 'cryptids' / 'world' / j['file']).read_bytes()[at:at + n]; w, h = max(1, j['size'][0] >> k), max(1, j['size'][1] >> k); full = -(-w // j['block']) * -(-h // j['block']) * 16 * (j['size'] + [1])[2]; return (raw if n == full else zlib.decompress(raw)), w, h, full
def paper(J, names):
    ok = True
    for name in names:
        j = J[name]; f = ROOT / 'cryptids' / 'world' / j['file']; end = 0; bad = [] if f.stat().st_size == j['bytes'] else ['length of the file']; full = 0
        for k in range(len(j['levels']) - 1, -1, -1):
            at, n = j['levels'][k]; bad += [f'level {k} begins at {at}, not {end}'] if at != end else []; end = at + n; b, w, h, size = level(J, name, k); full += size; bad += [f'level {k}: {len(b)} bytes, {size} by definition'] if len(b) != size else []
        bad += ['levels end before the file'] if end != j['bytes'] else []; ok &= not bad; print(f"{name:11s} {len(j['levels']):2d} levels, {full} bytes in the chip, {j['bytes']} in the file: {'as defined' if not bad else bad}")
    return ok

def main(names):
    J = json.loads((ROOT / 'cryptids' / 'world' / 'pack.json').read_text()); names = names or list(J); good = paper(J, names); cur = [None, None]
    def ref(path):
        _, _, name, k, lay = path.split('/'); k, lay = int(k), int(lay); j = J[name]
        if cur[0] != name: cur[0] = name; cur[1] = pack.Packer(pack.JOBS[name], 20.)
        b, w, h, size = level(J, name, k); n = size // (j['size'] + [1])[2]; return cur[1].unpack(b[lay * n:(lay + 1) * n], w, h).tobytes()
    class Pages(dict):
        def __contains__(s, p): return p == '/proof.html' or p.startswith('/ref/')
        def __getitem__(s, p): return PAGE() if p == '/proof.html' else ref(p)
        def __bool__(s): return True
    line = queue()
    with browser(400, 300) as g:
        for parts, low in ((True, 0), (True, 1), (False, 1)):
            S = Server(parts=parts, pages=Pages()); g.goto(f'{S.at}/proof.html?low={low}'); print(f"\nserver {'knows' if parts else 'does not know'} parts of files, {'Quest 2' if low else 'Quest 3'}: packed pictures possible: {g.evaluate('ON()')[0]}")
            for n in names:
                j = J[n]; arr = len(j['size']) > 2; r = g.evaluate('([n, a]) => LOAD(n, a, {})', [n, arr])
                if not r: print(f'{n:11s} NOT LOADED'); good = False; continue
                skip = j['low'] if low else 0; t = g.evaluate('([n, a, l, s]) => TEST(n, a, l, s)', [n, arr, j['light'], skip]) if not (low and not parts) else None; time.sleep(.05); sent = S.sent.get(j['file'], 0); line = f"{n:11s} {'x'.join(str(v) for v in r['size'] if v):12s} {r['levels']:2d} levels, {r['bytes'] / 1e6:5.2f} MB in the chip, {sent / 1e6:5.2f} of {j['bytes'] / 1e6:5.2f} MB sent"
                if isinstance(t, dict): w = max(x[3] for x in t['levels']); d = sum(x[4] for x in t['levels']); a = sum(x[1] * x[2] for x in t['levels']) * 4 * max(1, r['size'][2]); good &= w <= 1 and not t['error']; line += f", biggest difference to Arm's unpacker {w} of 255, in {d / a * 100:.3f} % of the numbers, errors {t['error']}"
                elif t: line += ' ' + str(t); good = False
                print(line, flush=True)
            S.s.shutdown()
    print('\nall is well' if good else '\nSOMETHING IS WRONG'); return good

def street(out, site, query=''):
    """one picture of the finished page (block.html in a copy of the site) with this browser. It waits in line with stage.py"""
    line = queue(); S = Server(root=site)
    with browser() as g:
        t = time.time(); g.goto(f'{S.at}/cryptids/block.html?{query}'); g.wait_for_function('/^Ready|could not|cannot/.test(document.getElementById("note").textContent)', timeout=900000, polling=500); print('   note:', g.evaluate('document.getElementById("note").textContent'), f'after {time.time() - t:.0f} s')
        r = g.evaluate("""() => { WD.hold = false; const t = performance.now(); WD.tick(t); WD.tick(t + 16); const u = document.getElementById('c').toDataURL('image/jpeg', .93); WD.hold = true; const m = WD.R.info; return [u, m.memory.textures, m.render.calls, m.render.triangles, WD.pack ? WD.pack.bytes : 0, WD.packed, WD.R.getContext().getError()]; }"""); pathlib.Path(out).write_bytes(base64.b64decode(r[0].split(',')[1])); print('wrote', out, dict(textures=r[1], draws=r[2], triangles=r[3], packed_bytes=r[4], packed=r[5], error=r[6]), 'sent', S.sent)
if __name__ == '__main__':
    a = sys.argv[1:]
    if a and a[0] == '--street': street(a[1], a[2], a[3] if len(a) > 3 else '')
    else: sys.exit(0 if main(a) else 1)
