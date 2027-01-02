"""Both eyes at once against one after the other (12_views.js), on an emulated Quest 3 with a real (slow) chip.   python3 _vr/test/views.py OUTDIR [scenes: first,god,trip,tripg,fly,flyg,chest] [PAGE=/fliegenpilz/vr/] [GAME=fp]
The same moment of the same scene is drawn both ways and laid one above the other: OUTDIR/SCENE.jpg, above the old way, below the new one, left eye and right eye. In the sleigh the moment is not quite the same, for it flies.
It says how far the two differ (after a blur, for the test chip has no soft edges in the new way), how far the two eyes differ in each, how many draws it took, and whether the chip complained. Exits non-zero if something is wrong. Five minutes."""
import os, sys, json, base64, io, threading, functools, http.server, socketserver, pathlib
from playwright.sync_api import sync_playwright
from PIL import Image, ImageChops, ImageFilter
ROOT = pathlib.Path(__file__).resolve().parents[2]; out = pathlib.Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True); scenes = (sys.argv[2] if len(sys.argv) > 2 else 'first,god,trip,tripg,fly,flyg,chest').split(','); PAGE = os.environ.get('PAGE', '/fliegenpilz/vr/'); GAME = os.environ.get('GAME', 'fp')
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.ThreadingTCPServer(('127.0.0.1', 0), functools.partial(Q, directory=str(ROOT))); srv.daemon_threads = True; threading.Thread(target=srv.serve_forever, daemon=True).start(); U = f'http://127.0.0.1:{srv.server_address[1]}'
UA = 'Mozilla/5.0 (X11; Linux x86_64; Quest 3) AppleWebKit/537.36 (KHTML, like Gecko) OculusBrowser/44.0.0.1.2 Chrome/150.0.0.0 VR Safari/537.36'
SETUP = (ROOT / '_vr/test/lib/iwer.min.js').read_text(encoding='utf-8') + ";window.dev = new IWER.XRDevice(IWER.metaQuest3, { stereoEnabled: true }); dev.installRuntime({ forceInstall: true }); dev.position.set(0, 1.62, 0); Object.defineProperty(navigator, 'userAgent', { configurable: true, get: () => '" + UA + "' });\n" + (ROOT / '_vr/test/lib/layers.js').read_text(encoding='utf-8') + "\n{ let s = 7; Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647; }"
GO = r"""async ([s, game]) => { const nap = ms => new Promise(r => setTimeout(r, ms)), F = async n => { const f = VR.frameN; while (VR.frameN < f + n) await nap(15); }, E = q => VR.cur.test.eval(q), t0 = performance.now();
  if (!VR.cur) { VR.choose(game); while (VR.mode !== 'play' || VR.storm.on) await nap(30); }
  const view = /^(first|trip|fly)$/.test(s) ? 'first' : s === 'chest' ? 'chest' : 'god'; VR.setPersp(view, true);
  if (game === 'fp') { if (/^trip/.test(s)) { VR.cur.test.trip(.85); E('G.winter = .7; 0'); }; if (/^fly/.test(s) && VR.cur.G.mode !== 'fly') { VR.cur.test.startFlight(); while (VR.cur.G.mode !== 'fly') await nap(30); } }
  await F(25); 
  const o = { shot: await new Promise(ok => { const f = VR.stats; VR.stats = (...a) => { f && f(...a); VR.stats = f; ok(EYES().toDataURL('image/png')); }; }), calls: VR.renderer.info.render.calls, tris: VR.renderer.info.render.triangles, err: VR.gl.getError(), faults: VR.faults, on: VR.mv.on, tex: VR.renderer.info.memory.textures }; return o; }"""
bad = []; got = {}
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox', '--mute-audio', '--autoplay-policy=no-user-gesture-required'])
    for m in '01':
        g = b.new_page(viewport={'width': 400, 'height': 300}, user_agent=UA); g.set_default_timeout(500000); L = []; g.on('pageerror', lambda e: L.append(str(e)[:300])); g.on('console', lambda c: L.append(c.text[:300]) if c.type == 'error' or 'GL_INVALID' in c.text or c.text.startswith('VR') else None); g.add_init_script(SETUP)
        g.goto(f'{U}{PAGE}index.html?q=mid&room=0&shots=1&scale=.8&mv={m}&first={GAME}'); g.wait_for_function(f"window.VR && VR.state && VR.state.{GAME} && VR.state.{GAME}.ok"); g.evaluate('VR.noSave = true; VR.enter(false).then(() => 1)'); g.wait_for_function('VR.heads > 3')
        for s in scenes:
            o = g.evaluate(GO, [s, GAME]); o['img'] = Image.open(io.BytesIO(base64.b64decode(o.pop('shot').split(',')[1]))).convert('RGB'); got[s, m] = o; print(m, s, {k: v for k, v in o.items() if k != 'img'}, flush=True)
            if o['on'] != (m == '1'): bad.append('the wrong way in ' + s)
            if o['err'] or o['faults']: bad.append(f'{s}: {o["err"]} {o["faults"]}')
        if m == '1':   # the headset comes off, the page shows its own picture again, and he goes in a second time
            o = g.evaluate('''async () => { const nap = ms => new Promise(r => setTimeout(r, ms)), px = () => new Promise(ok => { const f = VR.stats; VR.stats = (...a) => { f && f(...a); VR.stats = f; const c = document.createElement('canvas'); c.width = 64; c.height = 48; const x = c.getContext('2d'); x.drawImage(document.getElementById('c'), 0, 0, 64, 48); const d = x.getImageData(0, 0, 64, 48).data; let n = 0; for (let i = 0; i < d.length; i += 4) n += d[i] + d[i + 1] + d[i + 2]; ok(Math.round(n / 9216)); }; });
              await VR.xr.end(); await nap(1500); const flat = await px(), left = VR.mv.fb.size; VR.enter(false); const n = VR.heads; while (!VR.xr || VR.heads < 12) await nap(30); await nap(500); const c = EYES(), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let k = 0; for (let i = 0; i < d.length; i += 400) k += d[i] + d[i + 1] + d[i + 2]; return { flat, left, again: Math.round(k / (d.length / 400) / 3), frames: VR.mv.fb.size, err: VR.gl.getError(), faults: VR.faults, want: VR.sharp }; }'''); print('off and on again:', o)
            if o['flat'] < 4 or o['again'] < 4 or o['left'] or o['frames'] != 3 or o['err'] or o['faults']: bad.append('off and on again: ' + str(o))
        for l in dict.fromkeys(L): print('   page:', l); bad.append(l) if 'favicon' not in l and '404' not in l else None
        g.close()
    b.close()
blur = lambda i: i.filter(ImageFilter.BoxBlur(7)); mean = lambda a, b: (lambda h: sum(i * n for i, n in enumerate(h)) / sum(h))(ImageChops.difference(blur(a), blur(b)).convert('L').histogram())
for s in scenes:
    a, c = got[s, '0'], got[s, '1']; A, C = a['img'], c['img']; w, h = A.size; l, r = (0, 0, w // 2, h), (w // 2, 0, w, h); im = Image.new('RGB', (w, h * 2)); im.paste(A, (0, 0)); im.paste(C, (0, h)); im.save(out / f'{s}.jpg', quality=90)
    d = mean(A, C); e0, e1 = mean(A.crop(l), A.crop(r)), mean(C.crop(l), C.crop(r)); print(f'{s}: old against new {d:.2f}; left against right eye {e0:.2f} before, {e1:.2f} now; draws {a["calls"]} -> {c["calls"]}')
    if e1 < e0 * .6: bad.append(s + ': the two eyes see the same')
print('\n'.join(['WRONG:'] + bad) if bad else 'all as it should be'); sys.exit(bool(bad))
