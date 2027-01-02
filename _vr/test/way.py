"""Does a picture reach the headset, whichever way the browser wants it handed over?
usage: way.py win|quest OUT.png [query] [root of another checkout]
  win    Chrome or Edge on a Windows PC: a projection layer is on offer, the session is not granted 'layers', and once such a layer
         is used the headset never asks for a frame again. That is the real browser's fault (Chromium 470685252 and 579302690).
  quest  a headset's own browser: 'layers' is granted, and the page has to draw into a texture that the browser hands out.
Prints the way that was taken, how many looks the headset had, and how bright its picture is. OUT.png shows both eyes.
THEN=file.js: what to do in the headset before the picture is taken (F(n) waits for n looks); what it returns is printed as 'then'."""
import os, sys, functools, http.server, socketserver, threading, pathlib, base64, time
from playwright.sync_api import sync_playwright
mode, out = sys.argv[1], sys.argv[2]; q = sys.argv[3] if len(sys.argv) > 3 else 'q=mid&scale=.5&room=0&warm=0&game=fp'
HERE = pathlib.Path(__file__).resolve().parents[2]; ROOT = pathlib.Path(sys.argv[4]) if len(sys.argv) > 4 else HERE
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.ThreadingTCPServer(('127.0.0.1', 0), functools.partial(Q, directory=str(ROOT))); srv.daemon_threads = True
threading.Thread(target=srv.serve_forever, daemon=True).start()
UA = {'win': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36',
      'quest': 'Mozilla/5.0 (X11; Linux x86_64; Quest 3) AppleWebKit/537.36 (KHTML, like Gecko) OculusBrowser/44.0.0.1.2 Chrome/150.0.0.0 VR Safari/537.36'}[mode]
SETUP = (HERE / '_vr/test/lib/iwer.min.js').read_text(encoding='utf-8') + ";const MODE = '" + mode + "', NAME = '" + UA + "';" + """
window.dev = new IWER.XRDevice(IWER.metaQuest3, { stereoEnabled: true }); dev.installRuntime({ forceInstall: true }); Object.defineProperty(navigator, 'userAgent', { configurable: true, get: () => NAME });
{ const P = XRSession.prototype, ask = navigator.xr.requestSession.bind(navigator.xr), up = P.updateRenderState, raf = P.requestAnimationFrame; let L = []; const w = 420, h = 440;
  Object.defineProperty(navigator.xr, 'requestSession', { configurable: true, value: async (m, o) => { const s = await ask(m, o), f = [...(o.requiredFeatures || []), ...(o.optionalFeatures || [])].filter(k => MODE !== 'win' || k !== 'layers'); L = []; window.__s = s; window.__asked = o.optionalFeatures; Object.defineProperty(s, 'enabledFeatures', { configurable: true, get: () => f }); return s; } });
  Object.defineProperty(XRRenderState.prototype, 'layers', { configurable: true, get: () => L });
  P.updateRenderState = function (o) { if (o.layers) { L = o.layers; window.__proj = L[0]; up.call(this, { baseLayer: new XRWebGLLayer(this, L[0].gl) }); } else up.call(this, o); };
  P.requestAnimationFrame = function (f) { return MODE === 'win' && L.length ? 0 : raf.call(this, f); };
  window.XRWebGLBinding = class { constructor(s, gl) { this.gl = gl; }
    createProjectionLayer() { const gl = this.gl, tex = gl.createTexture(), was = gl.getParameter(gl.TEXTURE_BINDING_2D); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, 2 * w, h); gl.bindTexture(gl.TEXTURE_2D, was); return { gl, tex, textureWidth: 2 * w, textureHeight: h, ignoreDepthValues: true, fixedFoveation: 0 }; }
    getViewSubImage(l, v) { return { colorTexture: l.tex, viewport: { x: v.eye === 'right' ? w : 0, y: 0, width: w, height: h } }; } }; }
window.HEAD = (x, y, z, tx, ty, tz) => { const T = THREE, m = new T.Matrix4().lookAt(new T.Vector3(x, y, z), new T.Vector3(tx, ty, tz), new T.Vector3(0, 1, 0)), r = new T.Quaternion().setFromRotationMatrix(m); dev.position.set(x, y, z); dev.quaternion.set(r.x, r.y, r.z, r.w); };
"""
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox', '--mute-audio', '--autoplay-policy=no-user-gesture-required'])
    pg = b.new_context(viewport={'width': 840, 'height': 440}, device_scale_factor=1, user_agent=UA).new_page(); logs = []
    pg.on('console', lambda m: logs.append(m.type + ': ' + m.text[:400]) if m.type in ('error', 'warning') and 'GPU stall' not in m.text and 'r150' not in m.text and '404' not in m.text else None); pg.on('pageerror', lambda e: logs.append('PAGEERROR ' + str(e)[:600]))
    pg.add_init_script(SETUP); pg.set_default_timeout(400000); pg.goto(f'http://127.0.0.1:{srv.server_address[1]}{os.environ.get("PAGE", "/vr/")}index.html?{q}&shots=1'); pg.wait_for_function('window.VR && VR.ready', timeout=120000); pg.evaluate('t => { window.__then = t; }', open(os.environ['THEN'], encoding='utf-8').read() if os.environ.get('THEN') else '')
    r = pg.evaluate("""(async () => {
      HEAD(.2, 1.22, .1, .2, .7, -.9); let looks = 0; const tick = VR.tick; VR.tick = (dt, xf) => { if (xf) looks++; return tick(dt, xf); };
      let err = null; try { await VR.enter(false); } catch (e) { err = String(e); } const t0 = performance.now(); while (looks < 12 && performance.now() - t0 < 20000) await new Promise(ok => setTimeout(ok, 100));
      window.F = n => new Promise(ok => { const a = looks + n, t = setInterval(() => { if (looks >= a) { clearInterval(t); ok(); } }, 20); }); let then = null; if (window.__then) { try { then = await (0, eval)('(async () => { ' + window.__then + ' })()'); } catch (e) { then = 'ERROR ' + e; } }
      const gl = VR.gl, c = document.getElementById('c'); let w, h, px, shot = null;
      if (window.__proj) { w = __proj.textureWidth; h = __proj.textureHeight; px = new Uint8Array(w * h * 4); const f = gl.createFramebuffer(), was = gl.getParameter(gl.FRAMEBUFFER_BINDING); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, __proj.tex, 0); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px); gl.bindFramebuffer(gl.FRAMEBUFFER, was); }
      else await new Promise(ok => { const f = VR.stats, t = setTimeout(ok, 5000); VR.stats = (...a) => { f && f(...a); VR.stats = f; clearTimeout(t); w = c.width; h = c.height; px = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px); ok(); }; });
      let sum = 0; if (px) { for (let i = 0; i < px.length; i += 4) sum += px[i] + px[i + 1] + px[i + 2]; const k = document.createElement('canvas'); k.width = w; k.height = h; const g = k.getContext('2d'), d = g.createImageData(w, h); for (let y = 0; y < h; y++) d.data.set(px.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4); for (let i = 3; i < d.data.length; i += 4) d.data[i] = 255; g.putImageData(d, 0, 0); shot = k.toDataURL('image/png'); }
      const how = document.getElementById('how'); return { way: VR.way || '(old build)', asked: window.__asked, looks, seconds: +((performance.now() - t0) / 1000).toFixed(1), bright: px ? +(sum / (px.length / 4) / 3).toFixed(1) : 0, size: [w, h], own: Object.prototype.hasOwnProperty.call(__s, 'renderState'), err, then, faults: VR.faults, page: how && how.textContent, shot }; })()""")
    s = r.pop('shot'); print(mode, r)
    if s: open(out, 'wb').write(base64.b64decode(s.split(',')[1]))
    e = pg.evaluate("(async () => { try { await __s.end(); } catch (e) { return String(e); } await new Promise(ok => setTimeout(ok, 700)); return { back: !document.body.classList.contains('in'), xr: !!VR.xr, canvas: [document.getElementById('c').width, document.getElementById('c').height], note: localStorage.getItem('vr:classic') }; })()"); print('   after leaving', e)
    for l in logs[:8]: print('  ', l)
    b.close()
