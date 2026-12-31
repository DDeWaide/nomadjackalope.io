"""What one picture costs the page on a headset of its own, as far as a test machine can tell.
usage: work.py OUT.json [query] [seconds a scene] [scenes]        e.g. work.py /tmp/x/w.json 'q=mid' 5 first,god,fly
It enters the emulated Quest (IWER, both eyes) with a chip that draws nothing, puts the player into each scene and writes down for every scene
  - the page's own work a picture in ms (on this machine; a Quest 3 needs three to five times as long), and which functions it comes from,
  - every call to the chip a picture: draws, uniforms, textures, programs, bytes sent.
Scenes of Fliegenpilz: first, god, chest (the forest by the camp), chop (one tree after the other), trip1, tripg (at the height of the trip, first person or god), fly, flyg. Of Krampusnacht: kn1, kng.
REAL=1 takes a chip that knows its shaders but draws nothing: only then the uniforms are counted (the first run compiles for minutes).
TOP=30 how many functions are listed. SLOW=4 slows the processor down as well."""
import os, sys, time, json, threading, functools, http.server, socketserver, pathlib, re
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parents[2]
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
FAKE = re.search(r'FAKE = r"""(.*?)"""', (ROOT / '_vr/test/alone.py').read_text(encoding='utf-8'), re.S).group(1)
UA = 'Mozilla/5.0 (X11; Linux x86_64; Quest 3) AppleWebKit/537.36 (KHTML, like Gecko) OculusBrowser/44.0.0.1.2 Chrome/150.0.0.0 VR Safari/537.36'
SETUP = (ROOT / '_vr/test/lib/iwer.min.js').read_text(encoding='utf-8') + ";window.dev = new IWER.XRDevice(IWER.metaQuest3, { stereoEnabled: true }); dev.installRuntime({ forceInstall: true }); Object.defineProperty(navigator, 'userAgent', { configurable: true, get: () => '" + UA + "' });"
COUNT = r"""() => { /* counts for a while what is asked of the chip; __uncount() takes the counters off again */
  const gl = VR.gl, W = window.__calls = { n: {}, bytes: 0 }, own = [], P = WebGL2RenderingContext.prototype;
  for (const k of Object.getOwnPropertyNames(P)) { const d = Object.getOwnPropertyDescriptor(P, k); if (typeof d.value !== 'function' || k === 'constructor') continue; const had = Object.prototype.hasOwnProperty.call(gl, k), f = gl[k], kind = /^uniform[^B]/.test(k) ? 'uniform' : /^draw/.test(k) && k !== 'drawBuffers' ? 'draw' : k; own.push([k, had, f]);
    gl[k] = function (...a) { W.n[kind] = (W.n[kind] || 0) + 1; if (/^buffer(Sub)?Data$|^tex(Sub)?Image/.test(k)) for (const x of a) if (x && x.byteLength) W.bytes += x.byteLength; return f.apply(this, a); }; }
  window.__uncount = () => { for (const [k, had, f] of own) if (had) gl[k] = f; else delete gl[k]; }; }"""
REAL = r"""(() => { /* a chip that knows its shaders but draws nothing: what the page sends is then the same as on a headset */
  const P = WebGL2RenderingContext.prototype; for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements', 'clear', 'blitFramebuffer', 'generateMipmap', 'clearBufferfv']) { const f = P[k]; P[k] = function (...a) { if (!window.__still) return f.apply(this, a); }; } window.__still = true;
  const g0 = P.getParameter; P.getParameter = function (k) { return k === 3106 ? new Float32Array(4) : k === 2931 ? 1 : k === 2961 ? 0 : g0.call(this, k); }; /* the emulator asks these three in every picture, a headset does not */ })();"""
GO = r"""async s => { const nap = ms => new Promise(r => setTimeout(r, ms)), kn = s[0] === 'k', id = kn ? 'kn' : 'fp', E = q => VR.cur.test.eval(q), view = /^(first|trip1|chop|fly|kn1)$/.test(s) ? 'first' : s === 'chest' ? 'chest' : 'god';
  if (VR.cur && VR.cur.id !== id) { VR.setPersp('chest', true); VR.toDoors(); while (VR.mode !== 'doors') await nap(20); } if (!VR.cur) { VR.choose(id); while (VR.mode !== 'play') await nap(20); await nap(300); }
  VR.setPersp(view, true); await nap(200); if (s === 'chop') E('(() => { G.wood = 0; const go = () => { if (!window.__chop) return; if (!K.act) { const t = forest.trees.filter(t => !t.st && t.kind[0] !== "k").sort((a, b) => Math.hypot(a.x - K.x, a.z - K.z) - Math.hypot(b.x - K.x, b.z - K.z))[0]; K.x = t.x + t.r + .8; K.z = t.z; K.vx = K.vz = 0; K.rot = -Math.PI / 2; K.act = { k: "chop", t: 0, tree: t }; } setTimeout(go, 15); }; window.__chop = 1; go(); })()'); else window.__chop = 0; if (/^trip/.test(s)) { VR.cur.test.win ? E('G.trip = 1; G.mush = 9; 0') : 0; } if (/^fly/.test(s) && VR.cur.G.mode !== 'fly') { VR.cur.test.startFlight(); while (VR.cur.G.mode !== 'fly') await nap(20); await nap(1500); } const f = VR.frameN; while (VR.frameN < f + 170) await nap(20); /* by then every material has its own kind (48_warm.js) */ return [VR.persp, VR.cur.G.mode, VR.level]; }"""
def main():
    out = pathlib.Path(sys.argv[1]); assert out.suffix == '.json', 'first the file, then the query'; q = (sys.argv[2] if len(sys.argv) > 2 else 'q=mid') + '&room=0&first=fp'; sec = float(sys.argv[3]) if len(sys.argv) > 3 else 5; scenes = (sys.argv[4] if len(sys.argv) > 4 else 'first,god,fly').split(','); top = int(os.environ.get('TOP', 26)); slow = float(os.environ.get('SLOW', 1))
    srv = socketserver.ThreadingTCPServer(('127.0.0.1', 0), functools.partial(Q, directory=str(ROOT))); srv.daemon_threads = True; threading.Thread(target=srv.serve_forever, daemon=True).start(); res = {}
    with sync_playwright() as p:
        b = p.chromium.launch_persistent_context(os.environ.get('SHADERS', '/tmp/keep-work'), executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--mute-audio', '--autoplay-policy=no-user-gesture-required', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'], viewport={'width': 480, 'height': 260}, user_agent=UA); pg = b.new_page(); logs = []; pg.on('pageerror', lambda e: logs.append('PAGEERROR ' + str(e)[:700])); pg.on('console', lambda m: logs.append(m.text[:400]) if m.type == 'error' and '404' not in m.text else None)
        pg.set_default_timeout(300000); pg.add_init_script(REAL if os.environ.get('REAL') else FAKE); pg.add_init_script(SETUP); pg.goto(f'http://127.0.0.1:{srv.server_address[1]}{os.environ.get("PAGE", "/vr/")}index.html?{q}'); pg.wait_for_function('window.VR && VR.ready'); pg.evaluate("VR.q.set('hold', '1')"); print('the doors', flush=True)
        need = sorted({'kn' if s[0] == 'k' else 'fp' for s in scenes}); pg.wait_for_function('(' + json.dumps(need) + ').every(k => VR.state[k].ok || VR.state[k].err)'); pg.evaluate("async () => { dev.position.set(.2, 1.5, .1); for (const [h, x] of [['left', -.05], ['right', .45]]) { dev.controllers[h].position.set(x, 1.1, -.3); } await VR.enter(false); }"); print('in the headset', flush=True)
        pg.evaluate("() => { const t0 = VR.tick; window.__js = []; VR.tick = (dt, xf) => { const a = performance.now(); t0(dt, xf); __js.push(performance.now() - a); }; }"); cdp = pg.context.new_cdp_session(pg); cdp.send('Profiler.enable'); cdp.send('Profiler.setSamplingInterval', {'interval': 200}); slow != 1 and cdp.send('Emulation.setCPUThrottlingRate', {'rate': slow})
        for s in scenes:
            at = pg.evaluate(GO, s); pg.evaluate("n => { __js.length = 0; }", 0); time.sleep(sec); r = pg.evaluate("() => { const a = __js.slice(), n = a.length, s = a.slice().sort((x, y) => x - y); return { pictures: n, ms: +(a.reduce((x, y) => x + y, 0) / n).toFixed(2), mid: +s[n >> 1].toFixed(2), low: +s[n * .1 | 0].toFixed(2), p95: +s[n * .95 | 0].toFixed(2), draws: VR.renderer.info.render.calls, k: Math.round(VR.renderer.info.render.triangles / 1000), shadow: VR.shadowInfo }; }")
            pg.evaluate(COUNT); f0 = pg.evaluate('VR.frameN'); time.sleep(1.2); r['calls'], r['kB'] = pg.evaluate("f0 => { const n = VR.frameN - f0, c = {}; for (const k in __calls.n) c[k] = +(__calls.n[k] / n).toFixed(1); __uncount(); return [c, Math.round(__calls.bytes / n / 1024)]; }", f0); r['at'] = at
            f0 = pg.evaluate('VR.frameN'); cdp.send('Profiler.start'); time.sleep(min(sec, 4)); pr = cdp.send('Profiler.stop')['profile']; seen_ = pg.evaluate('VR.frameN') - f0
            N = {n['id']: n for n in pr['nodes']}; up = {c: n['id'] for n in pr['nodes'] for c in n.get('children', [])}; own, inc = {}, {}; name = lambda n: (N[n]['callFrame']['functionName'] or '?') + '@' + N[n]['callFrame']['url'].split('/')[-1].split('?')[0].replace('.js', '') + ':' + str(N[n]['callFrame']['lineNumber'] + 1) + ':' + str(N[n]['callFrame']['columnNumber'] + 1)
            for i, d in zip(pr['samples'], pr['timeDeltas']):
                own[name(i)] = own.get(name(i), 0) + d; seen = set(); n = i
                while n is not None:
                    k = name(n)
                    if k not in seen: inc[k] = inc.get(k, 0) + d; seen.add(k)
                    n = up.get(n)
            per = lambda M: [[round(v / 1000 / max(1, seen_), 3), k] for k, v in sorted(M.items(), key=lambda q: -q[1]) if not k.startswith(('(idle', '(root', '(program'))][:top]; r['own'], r['with'] = per(own), per(inc); res[s] = r
            c = r['calls']; print(f"== {s} {at}  page {r['mid']} ms in the middle (mean {r['ms']}, best tenth {r['low']}, 95 % {r['p95']})  draws {r['draws']}  {r['k']}k triangles  shadow {r['shadow']}  sent {r['kB']} kB"); print('   calls a picture:', ', '.join(f'{k} {v}' for k, v in sorted(c.items(), key=lambda q: -q[1])[:14])); print('   own work:', ' | '.join(f'{v:.2f} {k}' for v, k in r['own'][:top])); print('   with what they call:', ' | '.join(f'{v:.2f} {k}' for v, k in r['with'][:top]))
        json.dump(res, open(out, 'w'), indent=1); print('faults', pg.evaluate('VR.faults')); [print('  ', l) for l in logs[:8]]; b.close()
main()
