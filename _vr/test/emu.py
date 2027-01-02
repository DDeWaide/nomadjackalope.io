"""Runs the page inside an emulated Quest 3 (IWER) and photographs both eyes.
usage: [W=640 H=340] [PACK=1: enter VR when both games are packed, as a visitor does; PACK=kn or fp: when that one is] emu.py OUT.png "js to run once the session has started" [query]
The script can also be a file. Whole visits: PACK=1 W=640 H=340 emu.py OUT.png _vr/test/xr/krampus.js (or fliegenpilz.js, throw.js) "q=low&scale=.35&room=0"
SHADERS=/tmp/some-folder: keeps the compiled shaders there from one run to the next.
UA=win: the way it goes with a PC (Chrome on Windows, no layers granted). UA=quest: the headset's own browser. FAKE=1: a graphics chip that draws nothing,
so that a whole visit takes a minute or two; what is broken in a shader is seen only without it. Whole visits that say what they checked:
UA=win FAKE=1 emu.py OUT.png _vr/test/xr/visit_kn.js "q=high&room=0" (or visit_fp.js; UA=quest and q=mid for the headset alone). Their tools: xr/kit.js.
In the page: dev = the emulated headset, F(n) waits for n headset frames, HEAD(x, y, z, tx, ty, tz) moves the head (metres, floor at 0), BTN(hand, name, v), PUSH(hand, x, y) leans a stick, POINT(hand, tx, ty, tz) aims a hand at a point of the chest."""
import json, os, re, sys, time, threading, functools, http.server, socketserver, pathlib, base64
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parents[2]
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.ThreadingTCPServer(('127.0.0.1', 0), functools.partial(Q, directory=str(ROOT))); srv.daemon_threads = True
threading.Thread(target=srv.serve_forever, daemon=True).start()
out, js = sys.argv[1], sys.argv[2]; assert out.endswith('.png'), 'first the picture, then the script'; js = open(js, encoding='utf-8').read() if js.endswith('.js') else js; q = sys.argv[3] if len(sys.argv) > 3 else 'q=mid&scale=.5&game=fp'
SETUP = (ROOT / '_vr/test/lib/iwer.min.js').read_text(encoding='utf-8') + """
;window.dev = new IWER.XRDevice(IWER.metaQuest3, { stereoEnabled: true }); dev.installRuntime({ forceInstall: true });
window.HEAD = (x, y, z, tx, ty, tz) => { const T = THREE, m = new T.Matrix4().lookAt(new T.Vector3(x, y, z), new T.Vector3(tx, ty, tz), new T.Vector3(0, 1, 0)), r = new T.Quaternion().setFromRotationMatrix(m); dev.position.set(x, y, z); dev.quaternion.set(r.x, r.y, r.z, r.w); };
window.F = n => new Promise(ok => { const a = VR.frameN + n; const t = setInterval(() => { if (VR.frameN >= a) { clearInterval(t); ok(); } }, 20); });
window.BTN = (h, b, v) => dev.controllers[h].updateButtonValue(b, v); window.PUSH = (h, x, y) => dev.controllers[h].updateAxes('thumbstick', x, y);
window.POINT = (h, tx, ty, tz) => { const T = THREE, inv = xrToRig.clone().invert(), p = new T.Vector3(h === 'left' ? -.18 : .18, .30, .78).applyMatrix4(inv), t = new T.Vector3(tx, ty, tz).applyMatrix4(inv), r = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(p, t, new T.Vector3(0, 1, 0))); dev.controllers[h].position.set(p.x, p.y, p.z); dev.controllers[h].quaternion.set(r.x, r.y, r.z, r.w); };
"""
way = os.environ.get('UA'); NAME = {'win': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36', 'quest': 'Mozilla/5.0 (X11; Linux x86_64; Quest 3) AppleWebKit/537.36 (KHTML, like Gecko) OculusBrowser/44.0.0.1.2 Chrome/150.0.0.0 VR Safari/537.36'}.get(way)
if NAME: SETUP += "Object.defineProperty(navigator, 'userAgent', { configurable: true, get: () => '" + NAME + "' });"   # the emulator gives itself out as a Quest: here the page hears the name that is meant
if way == 'win': SETUP += """
{ const ask = navigator.xr.requestSession.bind(navigator.xr); Object.defineProperty(navigator.xr, 'requestSession', { configurable: true, value: async (m, o) => { const s = await ask(m, o), f = [...(o.requiredFeatures || []), ...(o.optionalFeatures || [])].filter(k => k !== 'layers'); Object.defineProperty(s, 'enabledFeatures', { configurable: true, get: () => f }); return s; } }); }
"""
if os.environ.get('LAYERS'): SETUP += (ROOT / '_vr/test/lib/layers.js').read_text(encoding='utf-8')   # a Quest's own way with two layers (12_views.js). Needs the real, slow chip: not with FAKE
if os.environ.get('FAKE'): SETUP = re.search(r'FAKE = r"""(.*?)"""', (ROOT / '_vr/test/alone.py').read_text(encoding='utf-8'), re.S).group(1) + SETUP
KIT = (ROOT / '_vr/test/xr/kit.js').read_text(encoding='utf-8')
with sync_playwright() as p:
    ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox', '--mute-audio', '--autoplay-policy=no-user-gesture-required']; VIEW = dict(viewport={'width': int(os.environ.get('W', 1400)), 'height': int(os.environ.get('H', 740))}, device_scale_factor=1, **({'user_agent': NAME} if NAME else {})); keep = os.environ.get('SHADERS')
    b = p.chromium.launch_persistent_context(keep, executable_path='/usr/bin/google-chrome', args=ARGS, **VIEW) if keep else p.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS).new_context(**VIEW)
    pg = b.new_page(); logs = []
    pg.on('console', lambda m: logs.append(m.type + ': ' + m.text[:900]) if (m.type in ('error', 'warning') or m.text.startswith('VR') or 'GL_INVALID' in m.text) and 'GPU stall' not in m.text and 'deprecated with r150' not in m.text and '404' not in m.text else None); pg.on('pageerror', lambda e: logs.append('PAGEERROR ' + str(e)[:1200]))
    save = lambda i, u: open(out.replace('.png', f'_{i}.jpg'), 'wb').write(base64.b64decode(u.split(',')[1])); pg.expose_function('__save', save)   # at once: a run that takes too long still leaves its pictures
    pg.add_init_script(SETUP); pg.add_init_script(KIT); t = time.time(); pg.goto(f'http://127.0.0.1:{srv.server_address[1]}{os.environ.get("PAGE", "/vr/")}index.html?{q}&shots=1'); pg.wait_for_function('window.VR && VR.ready', timeout=90000)
    try:
        pg.set_default_timeout(560000); print('result:', pg.evaluate('(async () => { ' + ("while (!" + json.dumps([os.environ['PACK']] if os.environ.get('PACK') in ('fp', 'kn') else ['fp', 'kn']) + ".every(k => VR.state[k] && (VR.state[k].ok || VR.state[k].err))) await new Promise(r => setTimeout(r, 100)); " if os.environ.get('PACK') else '') + 'HEAD(.2, 1.22, .1, .2, .7, -.9); await VR.enter(false); await F(3); ' + js + ' })()'))
        d = pg.evaluate('new Promise(ok => { const f = VR.stats; VR.stats = (...a) => { f && f(...a); VR.stats = f; ok(document.getElementById("c").toDataURL("image/png")); }; })'); open(out, 'wb').write(base64.b64decode(d.split(',')[1]))
    except Exception as e: print('SCRIPT ERROR', str(e)[:1500], pg.evaluate('window.REPORT ? REPORT() : ""'))
    for i, u in enumerate(pg.evaluate('window.__pics || []')): save(i, u)
    print('saved', out, '%.1f s' % (time.time() - t))
    for l in logs[:14]: print('  ', l)
    b.close()
