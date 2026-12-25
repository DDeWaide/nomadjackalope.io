"""Lets the flat games' own test players play inside the VR page, with the chest drawn every few seconds of the game.
usage: [VIEW=chest|god|first] bots.py fp | rash | fly | kn | wreck     Passing: fp ends in "launch" with 56 wood, 8 deer, 12 mushrooms, 12 presents; rash catches none; fly lights 40 and ends in "end"; kn takes 17 children; wreck leaves nothing standing and every child where it was"""
import sys, os, re, time, threading, functools, http.server, socketserver, pathlib, json
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parents[2]; what = sys.argv[1]; q = sys.argv[2] if len(sys.argv) > 2 else 'q=low&hold=1'
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.ThreadingTCPServer(('127.0.0.1', 0), functools.partial(Q, directory=str(ROOT))); srv.daemon_threads = True; threading.Thread(target=srv.serve_forever, daemon=True).start()
fp, kn = ROOT / '_fliegenpilz/test', ROOT / '_krampusnacht/test'; src = {'bot3': (fp / 'bot3.js').read_text(), 'pilot': (fp / 'pilot.js').read_text(), 'night': (kn / 'bot.js').read_text(), 'wreck': re.search(r"JS=r'''(.*?)'''", (kn / 'wreck.py').read_text(), re.S).group(1)}
HOOK = """window.__n = 0; if (!window.__s0) { window.__s0 = step; step = dt => { window.__s0(dt); if (++window.__n % %d === 0) window.__look(dt); }; }"""
JS = {
 'fp': "E(B.bot3); E(HOOK(300)); return E('window.bot3(900)');",
 'rash': "E(B.bot3); E(HOOK(300)); return E('window.bot3(300, { rash: 1, deerfirst: 1 })');",
 'fly': "E(B.pilot); g.test.win(1); g.test.trip(1); E('G.sled = G.parked = true; G.toys = 12; G.mush = 12; G.wood = 56; G.deer = 8;'); S(30); E('launch()'); E(HOOK(60)); E('for (let k = 0; k < 400 && G.mode === \"launch\"; k++) step(.033);'); const a = E('window.pilot(6000)'); E('for (let k = 0; k < 900 && G.mode !== \"end\"; k++) step(.033);'); return [a, g.G.mode, g.hud().end];",
 'kn': "E(B.night); E(HOOK(300)); return E('window.playNight(.9)');",
 'wreck': "E(HOOK(300)); return JSON.parse(E(B.wreck));"}[what]
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox', '--mute-audio']); pg = b.new_context(viewport={'width': 300, 'height': 200}).new_page(); pg.set_default_timeout(1500000); logs = []
    pg.on('console', lambda m: logs.append(m.type + ': ' + m.text[:600]) if m.type in ('error', 'warning') and not re.search('GPU stall|deprecated with|404|ReadPixels', m.text) else None); pg.on('pageerror', lambda e: logs.append('PAGEERROR ' + str(e)[:900]))
    t = time.time(); pg.goto(f'http://127.0.0.1:{srv.server_address[1]}/vr/index.html?{q}'); pg.wait_for_function('window.VR && VR.ready', timeout=60000)
    r = pg.evaluate("""async ([what, B, hook, js, view]) => { VR.hold = true; const id = /kn|wreck/.test(what) ? 'kn' : 'fp'; await VR.pack(id); VR.choose(id); for (let i = 0; i < 30; i++) VR.tick(.1); if (view !== 'chest') { VR.setPersp(view, true); for (let i = 0; i < 3; i++) VR.tick(.1); } const g = VR.cur, E = g.test.eval, S = n => { for (let i = 0; i < n; i++) g.step(.033); }, HOOK = n => hook.replace('%d', n); let looks = 0, most = 0, tri = 0, both = 0, bad = [], top = [0, ''];
      /* what the eyes draw, without the small pictures the games paint for themselves; and what it was made of when it was most */
      const R = VR.renderer, rd = R.render, rb = R.renderBufferDirect; let eye = null; R.renderBufferDirect = function (cam, sc, geo, mat, o, grp) { const a = R.info.render.calls, b = R.info.render.triangles; rb.call(R, cam, sc, geo, mat, o, grp); if (!eye) return; const sh = mat.isMeshDepthMaterial || o.name === 'shade', k = (sh ? 'shadow ' : '') + (o.name || (mat.name || mat.type)), e = eye.by[k] = eye.by[k] || [0, 0], c = R.info.render.calls - a, n = R.info.render.triangles - b, f = sh ? 1 : 2; e[0] += c * f; e[1] += n * f; eye.c += c * f; eye.t += n * f; }; R.render = function (s, c) { eye = VR.eyes ? { c: 0, t: 0, by: {} } : null; rd.call(R, s, c); if (eye) { most = Math.max(most, eye.c); both = Math.max(both, eye.t); if (eye.t > top[0]) top = [eye.t, Object.entries(eye.by).sort((x, y) => y[1][1] - x[1][1]).slice(0, 14).map(([k, v]) => `${k} ${v[0]}/${Math.round(v[1] / 1000)}k`).join(', ')]; eye = null; } };
      g.env.args.window.__look = () => { try { VR.mode = 'bot'; if (g.id === 'kn') g.test.eval('vkDraw(.001)'); /* who has left the stage leaves the picture too */ VR.tick(.001); const h = g.hud(); looks++; tri = Math.max(tri, VR.renderer.info.render.triangles); if (![VR.S, seen.x, seen.y, seen.z].every(isFinite)) bad.push('NaN view'); } catch (e) { if (bad.length < 5) bad.push(String(e && e.stack || e).slice(0, 400)); } };
      const out = new Function('E', 'B', 'HOOK', 'S', 'g', js)(E, B, HOOK, S, g); return { out, looks, callsBothEyes: most, trisOneEye: tri, trisBothEyes: both, fullest: top[1], bad, view: VR.persp, faults: VR.faults }; }""", [what, src, HOOK, JS, os.environ.get('VIEW', 'chest')])
    print(json.dumps(r, indent=None)[:4000]); print('%.0f s' % (time.time() - t)); [print('  ', l) for l in logs[:10]]; b.close()
