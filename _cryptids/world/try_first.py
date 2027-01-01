"""try_first.py REPO "as=circe&sky=evening" [script.js]: what does the graphics chip meet for the first time while one plays? late.py only looks at programs that are made late; this one plays (near a neighbor, a car, a house, a tree, all three powers, a grab, another hour) and notes every draw whose program, kinds of numbers and target have not been drawn together before the street was ready. Each such thing can hold a picture for up to a second on a real chip: it needs a stand-in (WD.warm, or a mesh that stands in the scene unseen before WD.once)"""
import sys, threading, http.server, pathlib, time
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(sys.argv[1]).resolve(); q = sys.argv[2] if len(sys.argv) > 2 else 'as=mothman&sky=evening'; own_js = pathlib.Path(sys.argv[3]).read_text() if len(sys.argv) > 3 else None
sys.path.insert(0, str(ROOT / '_cryptids/world')); sys.dont_write_bytecode = True; import build
code = build.join(); html = (ROOT / '_cryptids/world/src/00_shell.html').read_text(encoding='utf-8').replace('block.js?v=%STAMP%', 'hang-try.js').replace('%STAMP%', 'try').encode()
class Q(http.server.SimpleHTTPRequestHandler):
    def __init__(s, *k, **w): super().__init__(*k, directory=str(ROOT), **w)
    def log_message(s, *a): pass
    def do_GET(s):
        own = {'/cryptids/hang-try.html': (html, 'text/html'), '/cryptids/hang-try.js': (code.encode(), 'text/javascript')}.get(s.path.split('?')[0])
        if not own: return super().do_GET()
        s.send_response(200); s.send_header('content-type', own[1]); s.send_header('content-length', str(len(own[0]))); s.end_headers(); s.wfile.write(own[0])
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), Q); srv.daemon_threads = True; threading.Thread(target=srv.serve_forever, daemon=True).start()
HOOK = r"""(() => { const P = WebGL2RenderingContext.prototype, wrap = (n, f) => { const o = P[n]; P[n] = function (...a) { f.call(this, a); return o.apply(this, a); }; }; let prog = null, vao = null, fbo = null, ids = 0; const V = new Map(), I = new Map(), S = new Map(), A = new Map(); window.SEEN = new Map(); window.PHASE = 'load'; window.LATE = [];
 const state = () => { let s = V.get(vao); if (!s) V.set(vao, s = {}); return s; };
 wrap('shaderSource', a => S.set(a[0], a[1])); wrap('attachShader', a => { if (!A.has(a[0])) A.set(a[0], []); A.get(a[0]).push(a[1]); });
 wrap('useProgram', a => { prog = a[0]; }); wrap('bindVertexArray', a => { vao = a[0]; }); wrap('bindFramebuffer', a => { if (a[0] !== 36008) fbo = a[1]; });
 wrap('vertexAttribPointer', a => { state()[a[0]] = a[1] + 't' + a[2] + (a[3] ? 'n' : ''); }); wrap('vertexAttribIPointer', a => { state()[a[0]] = a[1] + 'i' + a[2]; });
 const kinds = gl => { let L = I.get(prog); if (!L) { L = []; const n = gl.getProgramParameter(prog, 35721); for (let i = 0; i < n; i++) { const q = gl.getActiveAttrib(prog, i); L.push([q.name, gl.getAttribLocation(prog, q.name)]); } I.set(prog, L); L.id = ++ids; } const s = state(); return L.id + '|' + L.map(([n, k]) => n + ':' + (k < 0 ? '-' : s[k] || 'const')).join(','); };
 for (const n of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'drawRangeElements']) wrap(n, function (a) { note.call(this, a[0]); });
 const note = function (mode) { if (!prog) return; const key = kinds(this) + '|' + mode + '|' + (fbo ? 'target' : 'screen'); if (!SEEN.has(key)) { SEEN.set(key, PHASE); if (PHASE !== 'load') LATE.push([PHASE, window.NOWM || '?', key.slice(0, 400)]); } };
 const ext = P.getExtension; P.getExtension = function (n) { const e = ext.call(this, n); if (e && n === 'WEBGL_multi_draw' && !e.my) { e.my = 1; const gl = this; for (const k of ['multiDrawArraysWEBGL', 'multiDrawElementsWEBGL', 'multiDrawElementsInstancedWEBGL', 'multiDrawArraysInstancedWEBGL']) if (e[k]) { const o = e[k].bind(e); e[k] = (...a) => { note.call(gl, 'multi' + a[0]); return o(...a); }; } } return e; };
})();"""
PLAY = r"""
const A = WD.me, K = WD.in.keys; let c = 0; const go = (n, w) => { PHASE = w; for (let i = 0; i < n; i++) { WD.sim(1 / 72); if (++c % 9 === 0) WD.draw(1 / 72); } WD.draw(1 / 72); }, tick = () => new Promise(r => setTimeout(r, 0));
const face = (x, z, t = -.1) => { WD.you.yaw = Math.atan2(-(x - A.p.x), -(z - A.p.z)); WD.you.pitch = t; }, crowd = () => WD.crowd.filter(w => w.p && w.p.group.visible && !/gone|held|down/.test(w.state)).map(w => [Math.hypot(w.p.group.position.x - A.p.x, w.p.group.position.z - A.p.z), w]).sort((a, b) => a[0] - b[0]).map(q => q[1]);
const by = (r = 2.2) => { const w = crowd()[0]; if (!w) return null; const g = w.p.group.position; WD.place_(g.x + r * .8, g.z + r * .6, 0); face(g.x, g.z); return w; }, press = (k, n, w) => { K[k] = 1; go(n, w); K[k] = 0; };
go(30, 'stand'); await tick();
for (const hour of ['', 'dusk']) { const h = hour ? ' at ' + hour : ''; if (hour) { await WD.hour(hour); go(20, 'the hour' + h); await tick(); }
  by(1.9 * A.s); go(4, 'near' + h); press('KeyR', 110, 'first power' + h); go(90, 'first power, after' + h); await tick();
  by(3); go(3, 'near' + h); press('KeyF', 90, 'second power' + h); go(150, 'second power, after' + h); await tick();
  by(5); A.charge = 1; press('KeyB', 4, 'last power' + h); go(620, 'last power' + h); await tick();
  by(1.3 * A.s); go(3, 'near' + h); press('Digit1', 10, 'claw on a neighbor' + h); go(40, 'claw on a neighbor' + h); press('Digit2', 10, 'claw on a neighbor' + h); go(80, 'claw on a neighbor' + h); await tick();
  by(1.2 * A.s); go(2, 'near' + h); K.KeyG = 1; go(60, 'grab' + h); K.KeyG = 0; go(90, 'throw' + h); await tick();
  const car = WD.stuff.list.filter(q => q.car && q.on !== false).map(q => [Math.hypot(q.at[0] - A.p.x, q.at[2] - A.p.z), q]).sort((a, b) => a[0] - b[0])[hour ? 1 : 0]; if (car) { const q = car[1]; WD.place_(q.at[0] + 2.4, q.at[2] + 1.2, 0); face(q.at[0], q.at[2], -.3); for (let i = 0; i < 4; i++) { press(i % 2 ? 'Digit1' : 'Digit2', 8, 'car' + h); go(20, 'car' + h); } WD.hit({ at: new THREE.Vector3(q.at[0], q.at[1] + .8, q.at[2]), dir: new THREE.Vector3(-1, .2, 0), power: 4, r: 1.2, kind: 'dive', by: 'me' }); go(160, 'car thrown' + h); } await tick();
  const H = WD.homes.list.map(q => [Math.hypot(q.at[0] - A.p.x, q.at[2] - A.p.z), q]).sort((a, b) => a[0] - b[0])[hour ? 1 : 0][1], d = (H.doors || [])[0]; if (d) { const l = Math.hypot(...d.out), ox = d.out[0] / l, oz = d.out[1] / l; WD.place_(d.at[0] + ox * 4 - oz * 2.4, d.at[2] + oz * 4 + ox * 2.4, 0); face(d.at[0] - oz * 2.4, d.at[2] + ox * 2.4); for (const p of [1, 3, 3]) { WD.hit({ at: new THREE.Vector3(d.at[0] - oz * 2.4, d.at[1] + 1.4, d.at[2] + ox * 2.4), dir: new THREE.Vector3(-ox, 0, -oz), power: p, r: p * .45, kind: 'dive', by: 'me' }); go(70, 'house' + h); } WD.place_(d.at[0] - ox * 2 - oz * 2.4, d.at[2] - oz * 2 + ox * 2.4, .4); go(60, 'in the house' + h); } await tick();
  const P = (WD.touch.trees || WD.plants.all || []).slice(0, 1); go(20, 'end' + h); }
return LATE.length;
"""
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio']); g = b.new_page(viewport=dict(width=200, height=112)); g.set_default_timeout(900000)
    g.on('console', lambda m: print('page:', m.text[:300], flush=True) if m.type == 'error' and '404' not in m.text else None)
    g.add_init_script(HOOK); t = time.time(); g.goto(f'http://127.0.0.1:{srv.server_address[1]}/cryptids/hang-try.html?hold=1&around=0&{q}'); g.evaluate("() => { WD.start(); }"); g.wait_for_function('WD.ready', timeout=900000); print('ready after %.0f s' % (time.time() - t), g.evaluate('[SEEN.size, WD.faults]'), flush=True)
    g.evaluate("() => { WD.hold = true; const R = WD.R, was = R.renderBufferDirect; R.renderBufferDirect = function (c, f, g, m, o, k) { NOWM = (o.name || o.type) + ' / ' + (m.name || m.type); return was.call(this, c, f, g, m, o, k); }; }")
    r = g.evaluate("(js) => (async () => { " + "return await (new Function('return (async () => { ' + js + ' })()'))(); })()", own_js or PLAY)
    for ph, m, k in g.evaluate('LATE'): print('LATE', ph, '|', m, '|', k[:260])
    print('late:', r, 'faults:', g.evaluate('WD.faults'), '%.0f s' % (time.time() - t)); b.close()
