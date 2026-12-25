"""Checks the page's picture packing (11_squeeze.js): the headset's form (ASTC) and the PC's (BC7) are packed by the page's own shader and unpacked by another program.
usage: pack.py [picture under the site's root]     needs: pip install texture2ddecoder"""
import sys, base64, threading, functools, http.server, socketserver, pathlib, time
import numpy as np, texture2ddecoder as td
from PIL import Image
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parents[2]; pic = sys.argv[1] if len(sys.argv) > 1 else 'krampusnacht/room0.webp'
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.ThreadingTCPServer(('127.0.0.1', 0), functools.partial(Q, directory=str(ROOT))); srv.daemon_threads = True; threading.Thread(target=srv.serve_forever, daemon=True).start()
want = np.asarray(Image.open(ROOT / pic).convert('RGB')).astype(int); h, w = want.shape[:2]
psnr = lambda a, b: 10 * np.log10(255 ** 2 / max(1e-9, ((a - b) ** 2).mean()))
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox', '--mute-audio']); pg = b.new_page(); pg.on('console', lambda m: print('  ', m.type, m.text[:1500]) if m.type in ('error', 'warning') and 'GPU stall' not in m.text else None)
    pg.goto(f'http://127.0.0.1:{srv.server_address[1]}/vr/index.html?q=mid&hold=1&room=0'); pg.wait_for_function('window.VR && VR.ready', timeout=60000)
    r = pg.evaluate("""async url => { const im = await createImageBitmap(await (await fetch(url)).blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }), out = {}, b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); };
      const tex = () => { const t = new THREE.Texture(im); t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.needsUpdate = true; VR.renderer.initTexture(t); return t; };
      for (const k of ['astc', 'bc7']) { const t = tex(), t0 = performance.now(), u = VR.squeeze.raw(t, k); out[k] = b64(u); out[k + 'ms'] = performance.now() - t0; }
      /* the whole way, as the page does it, read back from the packed picture */
      const t = tex(); out.ok = VR.squeeze(t); out.info = VR.packInfo; const read = l => { const s = new THREE.Scene(), W = Math.max(1, im.width >> l), H = Math.max(1, im.height >> l), rt = new THREE.WebGLRenderTarget(W, H), m = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: { t: { value: t } }, vertexShader: 'in vec3 position; void main(){ gl_Position = vec4(position.xy * 2., 0., 1.); }', fragmentShader: 'precision highp float; precision highp sampler2D; uniform sampler2D t; out vec4 o; void main(){ o = texelFetch(t, ivec2(gl_FragCoord.xy), ' + l + '); }' }); s.add(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m)); s.children[0].frustumCulled = false; VR.renderer.setRenderTarget(rt); VR.renderer.render(s, new THREE.Camera()); const px = new Uint8Array(W * H * 4); VR.renderer.readRenderTargetPixels(rt, 0, 0, W, H, px); VR.renderer.setRenderTarget(null); return b64(px); };
      out.l0 = read(0); out.l1 = read(1); out.l3 = read(3); return out; }""", '/' + pic)
    b.close()
raw = {k: base64.b64decode(r[k]) for k in ('astc', 'bc7')}; W, H = (w + 3) // 4 * 4, (h + 3) // 4 * 4; bad = 0
for k in raw:
    d = td.decode_astc(raw[k], W, H, 4, 4) if k == 'astc' else td.decode_bc7(raw[k], W, H); a = np.frombuffer(d, np.uint8).reshape(H, W, 4)[:h, :w]; got = a[..., [2, 1, 0]].astype(int); q = psnr(got, want); worst = np.abs(got - want).max(); al = a[..., 3].min(); bad += q < 36 or al != 255
    print(f'{k}: {q:.1f} dB, worst {worst}, alpha {al}, {r[k + "ms"]:.0f} ms, {len(raw[k]) / w / h:.2f} bytes a pixel'); Image.fromarray(got.astype(np.uint8)).save(f'/tmp/pack_{k}.png')
print('in the page:', r['ok'], r['info'])
for l in (0, 1, 3):
    g = np.frombuffer(base64.b64decode(r[f'l{l}']), np.uint8).reshape(max(1, h >> l), max(1, w >> l), 4)[..., :3].astype(int); ref = want if l == 0 else np.asarray(Image.fromarray(want.astype(np.uint8)).resize((max(1, w >> l), max(1, h >> l)), Image.BOX)).astype(int); q = psnr(g, ref); bad += q < 32; print(f'  size {l}: {q:.1f} dB')
print('PASSED' if not bad else 'FAILED'); sys.exit(1 if bad else 0)
