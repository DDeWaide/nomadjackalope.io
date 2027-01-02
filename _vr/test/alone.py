"""The page on a headset of its own, as far as a test machine can tell.
usage: alone.py OUT.json [query] [slower] [games]     e.g. alone.py /tmp/x/a.json 'q=mid' 5 kn,fp
It opens the page as a player would, with the page's processor slowed down `slower` times (5 is about a Quest 3 beside this machine), waits until
the games named are packed, opens each of them once, and writes down
  - every stretch in which the page did not answer, how much of it was waiting for the graphics chip, and which functions it came from,
  - how many seconds it took until the doors stood there, until a game could be opened, and until its first picture,
  - what the page holds afterwards: heap, arrays, canvases and decoded pictures, pictures and shapes on the chip, the two processes of the browser.
FAKE=1 puts a chip that does nothing in its place, for the page's own work alone. The chip is a software one here: waiting for it says nothing about a headset, the page's own work does. OPEN=1 opens the games even with the software chip (minutes). VIEW=first|god|chest chooses the view, TOP=20 how many stretches are listed."""
import os, sys, time, json, threading, functools, http.server, socketserver, pathlib, re
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parents[2]
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass

FAKE = r"""(() => {
  /* a chip that says yes to everything and draws nothing: what is left is the page's own work, and it takes half a minute instead of five */
  const P = WebGL2RenderingContext.prototype, C = WebGL2RenderingContext, N = { 3379: 8192, 34076: 8192, 34930: 16, 35660: 16, 35661: 32, 36347: 1024, 36348: 30, 36349: 1024, 36183: 4, 34921: 16, 34852: 8, 32883: 2048, 35071: 2048, 34024: 8192, 7936: 'nobody', 7937: 'nothing', 7938: 'WebGL 2.0 (nothing)', 35724: 'WebGL GLSL ES 3.00', 34047: 16, 34045: 16, 35376: 65536, 35375: 72, 35371: 14, 35373: 14 };
  const own = { getParameter: p => N[p] !== undefined ? N[p] : p === 2978 || p === 3088 ? new Int32Array(4) : 0, getExtension: n => !/^(EXT_texture_filter_anisotropic|EXT_color_buffer_(half_)?float|OES_texture_(half_)?float_linear|KHR_parallel_shader_compile)$/.test(n) ? null : /* nothing that wants more than a yes */ { COMPLETION_STATUS_KHR: 37297, TEXTURE_MAX_ANISOTROPY_EXT: 34046, MAX_TEXTURE_MAX_ANISOTROPY_EXT: 34047 }, getSupportedExtensions: () => [], getContextAttributes: () => ({ alpha: true, antialias: true, depth: true }), getShaderPrecisionFormat: () => ({ precision: 23, rangeMin: 127, rangeMax: 127 }), getProgramParameter: (p, q) => q === 35718 || q === 35721 || q === 35382 ? 0 : true, getShaderParameter: () => true, getShaderInfoLog: () => '', getProgramInfoLog: () => '', getError: () => 0, checkFramebufferStatus: () => 36053, isContextLost: () => false, getSyncParameter: () => 37145, clientWaitSync: () => 37146, getAttribLocation: () => 0, getTexParameter: () => 9729, getActiveUniform: () => null, getUniformBlockIndex: () => 0 };
  for (const k of Object.getOwnPropertyNames(P)) { const d = Object.getOwnPropertyDescriptor(P, k); if (k === 'constructor' || typeof d.value !== 'function') continue; const f = own[k] || (/^(create|fence|getUniformLocation)/.test(k) ? () => ({}) : () => undefined); Object.defineProperty(P, k, { configurable: true, writable: true, enumerable: true, value: function (...a) { return f(...a); } }); }
  const g0 = HTMLCanvasElement.prototype.getContext, had = new WeakMap(); HTMLCanvasElement.prototype.getContext = function (t, o) { if (!/webgl/.test(t)) return g0.call(this, t, o); if (t !== 'webgl2') return null; let g = had.get(this); if (!g) { g = Object.create(P); const c = this; for (const [k, f] of [['canvas', () => c], ['drawingBufferWidth', () => c.width], ['drawingBufferHeight', () => c.height], ['drawingBufferColorSpace', () => 'srgb'], ['unpackColorSpace', () => 'srgb']]) Object.defineProperty(g, k, { get: f, set() { } }); had.set(this, g); } return g; };
})();"""

COUNT = r"""(() => {
  /* what lies on the chip, and every call that has to wait for it */
  const W = window.__alone = { tex: new Map(), buf: new Map(), rb: new Map(), waits: [], long: [], marks: {}, cv: [], bm: [], peak: 0 }, P = WebGL2RenderingContext.prototype, unit = { n: 0, b: {} }, on = {}; let rbNow = null;
  const F = { 0x8058: 4, 0x8C43: 4, 0x8051: 4, 0x8C41: 4, 0x881A: 8, 0x8814: 16, 0x8229: 1, 0x822B: 2, 0x822D: 2, 0x822F: 4, 0x822E: 4, 0x8230: 8, 0x81A5: 2, 0x81A6: 4, 0x88F0: 4, 0x8CAC: 4, 0x8D70: 16, 0x8C3A: 4, 0x8D62: 2, 0x1908: 4, 0x1907: 4, 0x1903: 1, 0x8D7C: 4, 0x8232: 1, 0x8D76: 8 }, bpp = f => F[f] || ((f >= 0x93B0 && f <= 0x93DD) || f === 0x8E8C || f === 0x8E8D ? 1 : 4);
  const add = (M, k, v) => { if (!k) return; const o = M.get(k) || { n: 0 }; Object.assign(o, v); M.set(k, o); const all = W.sum(); if (all > W.peak) W.peak = all; };
  let total = 0; W.sum = () => total; const put = (M, k, n, info) => { if (!k) return; const o = M.get(k); total += n - (o ? o.n : 0); M.set(k, Object.assign(o || {}, info, { n })); if (total > W.peak) W.peak = total; }, del = (M, k) => { const o = M.get(k); if (o) { total -= o.n; M.delete(k); } };
  const wrap = (n, f) => { const f0 = P[n]; P[n] = function (...a) { const r = f0.apply(this, a); f(a, r); return r; }; }, cur = t => (unit.b[unit.n] || {})[t >= 0x8515 && t <= 0x851A ? 0x8513 : t];
  wrap('activeTexture', a => { unit.n = a[0]; }); wrap('bindTexture', a => { (unit.b[unit.n] = unit.b[unit.n] || {})[a[0]] = a[1]; }); wrap('bindBuffer', a => { on[a[0]] = a[1]; }); wrap('bindRenderbuffer', a => { rbNow = a[1]; });
  const many = (f, w, h, l) => { let s = 0; for (let i = 0; i < l; i++) s += Math.max(1, w >> i) * Math.max(1, h >> i) * bpp(f); return s; };
  wrap('texStorage2D', a => put(W.tex, cur(a[0]), many(a[2], a[3], a[4], a[1]) * (a[0] === 0x8513 ? 6 : 1), { w: a[3], h: a[4], f: a[2], l: a[1] })); wrap('texStorage3D', a => put(W.tex, cur(a[0]), many(a[2], a[3], a[4], a[1]) * a[5], { w: a[3], h: a[4], d: a[5], f: a[2], l: a[1] }));
  wrap('texImage2D', a => { const s = a.length < 8 ? a[5] : null, w = s ? s.width || s.videoWidth : a[3], h = s ? s.height || s.videoHeight : a[4], k = cur(a[0]); if (!k || a[1]) return; put(W.tex, k, w * h * bpp(a[2]) * (a[0] >= 0x8515 && a[0] <= 0x851A ? 6 : 1), { w, h, f: a[2], l: 1 }); });
  wrap('compressedTexImage2D', a => { if (!a[1]) put(W.tex, cur(a[0]), a[3] * a[4] * bpp(a[2]), { w: a[3], h: a[4], f: a[2], l: 1 }); }); wrap('generateMipmap', a => { const k = cur(a[0]), o = W.tex.get(k); if (o && o.l === 1) put(W.tex, k, o.n * 4 / 3, { l: 99 }); }); wrap('deleteTexture', a => del(W.tex, a[0]));
  wrap('bufferData', a => put(W.buf, on[a[0]], typeof a[1] === 'number' ? a[1] : a[4] ? a[4] * a[1].BYTES_PER_ELEMENT : a[1] ? a[1].byteLength : 0, { t: a[0] })); wrap('deleteBuffer', a => del(W.buf, a[0]));
  wrap('renderbufferStorage', a => put(W.rb, rbNow, a[2] * a[3] * bpp(a[1]), { w: a[2], h: a[3], f: a[1] })); wrap('renderbufferStorageMultisample', a => put(W.rb, rbNow, a[3] * a[4] * bpp(a[2]) * Math.max(1, a[1]), { w: a[3], h: a[4], f: a[2], s: a[1] })); wrap('deleteRenderbuffer', a => del(W.rb, a[0]));
  for (const n of ['readPixels', 'getError', 'getProgramParameter', 'getShaderParameter', 'getShaderInfoLog', 'getProgramInfoLog', 'checkFramebufferStatus', 'finish', 'getParameter', 'getTexParameter', 'clientWaitSync', 'getBufferSubData', 'getActiveUniform', 'getActiveAttrib', 'getUniformLocation', 'getAttribLocation', 'getExtension', 'getSyncParameter', 'getQueryParameter', 'texImage2D', 'texSubImage2D', 'compressedTexSubImage2D', 'texStorage2D', 'bufferData', 'bufferSubData', 'drawElementsInstanced', 'drawArraysInstanced', 'drawElements', 'drawArrays', 'linkProgram', 'compileShader', 'shaderSource', 'generateMipmap']) { const f0 = P[n]; P[n] = function (...a) { const t = performance.now(), r = f0.apply(this, a), d = performance.now() - t; if (d > 3) W.waits.push([t, d, n]); return r; }; }
  /* shaders that were used before anybody had asked whether the driver was done with them: the page stands still until they are */
  { const pg = new Map(), sh = new Map(), s0 = P.shaderSource, a0 = P.attachShader, l0 = P.linkProgram, q0 = P.getProgramParameter, i0 = P.getProgramInfoLog; W.raw = []; W.links = 0; P.shaderSource = function (o, src) { { const d = k => (new RegExp('#define ' + k + ' ?([^\\n]*)').exec(src) || [0, ''])[1]; sh.set(o, [d('SHADER_TYPE'), d('SHADER_NAME'), ...['USE_INSTANCING', 'USE_INSTANCING_COLOR', 'USE_SKINNING', 'USE_COLOR', 'USE_MAP', 'USE_ALPHATEST', 'USE_SHADOWMAP', 'DOUBLE_SIDED', 'FLIP_SIDED', 'USE_FOG'].filter(k => src.includes('#define ' + k + '\n')).map(k => k.slice(4).toLowerCase()), (/NUM_DIR_LIGHTS|directionalLights\[ \d+/.exec(src) || [''])[0]].filter(x => x).join(' ') || src.slice(0, 60)); } return s0.call(this, o, src); }; P.attachShader = function (p, o) { const q = pg.get(p) || { n: '' }; q.n = q.n || sh.get(o); pg.set(p, q); return a0.call(this, p, o); }; P.linkProgram = function (p) { const q = pg.get(p) || {}; q.t = performance.now(); W.links++; pg.set(p, q); return l0.call(this, p); }; P.getProgramParameter = function (p, q) { const r = q0.call(this, p, q), o = pg.get(p); if (o && q === 37297 && r) o.done = 1; return r; };
    P.getProgramInfoLog = function (p) { const o = pg.get(p), t = performance.now(), r = i0.call(this, p); if (o && !o.done && !o.said) { o.said = 1; W.raw.push([Math.round(t), Math.round(performance.now() - t), o.n + ' for ' + W.now, String(new Error().stack).split('\n').slice(2).map(x => x.trim().replace(/^at /, '').replace(/\(?https?:.*\/([\w.]+)\.js.*?:(\d+):(\d+)\)?/, '$1:$2')).filter(x => !/three/.test(x)).slice(0, 5).join(' < ')]); } return r; }; }
  /* canvases and decoded pictures */
  { const c0 = document.createElement.bind(document); document.createElement = function (t, o) { const e = c0(t, o); if (String(t).toLowerCase() === 'canvas') W.cv.push(new WeakRef(e)); return e; }; const O = window.OffscreenCanvas; if (O) window.OffscreenCanvas = function (w, h) { const e = new O(w, h); W.cv.push(new WeakRef(e)); return e; }; const b0 = window.createImageBitmap; window.createImageBitmap = async (...a) => { const b = await b0(...a); W.bm.push([new WeakRef(b), b.width, b.height]); return b; }; }
  W.held = () => { const cv = W.cv.map(r => r.deref()).filter(c => c && c.width * c.height > 1), bm = W.bm.filter(q => { const b = q[0].deref(); return b && b.width; }); return { canvases: cv.length, canvasMB: +(cv.reduce((s, c) => s + c.width * c.height * 4, 0) / 1048576).toFixed(1), bitmaps: bm.length, bitmapMB: +(bm.reduce((s, q) => s + q[1] * q[2] * 4, 0) / 1048576).toFixed(1), big: cv.map(c => [c.width, c.height]).sort((a, b) => b[0] * b[1] - a[0] * a[1]).slice(0, 12).join(' '), bigBitmaps: bm.map(q => q[1] + ',' + q[2]).join(' ') }; };
  /* whose picture is it? */
  W.names = () => { const M = new Map(), pr = window.VR && VR.renderer && VR.renderer.properties, add = (t, n) => { if (!t || !t.isTexture) return; const g = pr.get(t).__webglTexture; if (g && !M.has(g)) M.set(g, n + (t.name ? ' (' + t.name + ')' : '')); }; if (!pr) return M; for (const s of window.__scenes ? window.__scenes() : []) s.traverse(o => { for (const m of [].concat(o.material || [])) { const n = (m.name || o.name || m.type) + '.'; for (const k in m) if (m[k] && m[k].isTexture) add(m[k], n + k); if (m.uniforms) for (const k in m.uniforms) { const v = m.uniforms[k] && m.uniforms[k].value; if (Array.isArray(v)) v.forEach(x => add(x, n + k)); else add(v, n + k); } } if (o.isLight && o.shadow && o.shadow.map) { const g = pr.get(o.shadow.map.texture).__webglTexture, d = o.shadow.map.depthTexture; M.set(g, 'shadow of ' + (o.name || o.type)); if (d) M.set(pr.get(d).__webglTexture, 'shadow depth of ' + (o.name || o.type)); } }); return M; };
  W.chip = () => { const N = W.names(), mb = M => +([...M.values()].reduce((s, o) => s + o.n, 0) / 1048576).toFixed(1); return { pictures: mb(W.tex), shapes: mb(W.buf), targets: mb(W.rb), most: +(W.peak / 1048576).toFixed(1), top: [...W.tex.entries()].sort((a, b) => b[1].n - a[1].n).slice(0, 60).map(([g, o]) => `${o.w}x${o.h}${o.d ? 'x' + o.d : ''} ${(o.n / 1048576).toFixed(1)} MB ${o.f.toString(16)} ${N.get(g) || ''}`) }; };
  /* arrays of shapes that are still in the page, and which of them are already on the chip and never change */
  W.arrays = () => { const seen = new Map(), T = window.THREE, look = (g, n) => { if (!g || !g.attributes) return; for (const k of [...Object.keys(g.attributes), '#index']) { let a = k === '#index' ? g.index : g.attributes[k]; if (!a) continue; if (a.isInterleavedBufferAttribute) a = a.data; if (a.array && a.array.byteLength && !seen.has(a.array)) seen.set(a.array, n + '.' + k); } }; const V = window.VR, S = []; for (const id in V.games) { const g = V.games[id]; try { S.push(...(g.warm ? [] : [])); } catch (e) { } } const roots = window.__scenes ? window.__scenes() : []; for (const s of roots) s.traverse(o => { look(o.geometry, o.name || o.type); if (o.instanceMatrix && !seen.has(o.instanceMatrix.array)) seen.set(o.instanceMatrix.array, (o.name || o.type) + '.instances'); if (o.instanceColor && !seen.has(o.instanceColor.array)) seen.set(o.instanceColor.array, (o.name || o.type) + '.colours'); }); let n = 0; const L = []; for (const [a, k] of seen) { n += a.byteLength; L.push([a.byteLength, k]); } L.sort((a, b) => b[0] - a[0]); return { MB: +(n / 1048576).toFixed(1), top: L.slice(0, 14).map(q => (q[0] / 1048576).toFixed(1) + ' ' + q[1]) }; };
  try { new PerformanceObserver(l => { for (const e of l.getEntries()) W.long.push([e.startTime, e.duration]); }).observe({ type: 'longtask', buffered: true }); } catch (e) { }
  const mark = (k, v) => { if (v && !W.marks[k]) W.marks[k] = Math.round(performance.now()); }; setInterval(() => { const V = window.VR; if (!V) return; if (V.renderer && !W.held0) { W.held0 = 1; V.hold = true; const pen = V.renderer.renderBufferDirect; V.renderer.renderBufferDirect = function (a, b, c, d, e, f) { const q = e.parent || {}; W.now = [e.name || e.type, q.name || q.type, d.name || d.type, 'corners ' + ((c.attributes.position || {}).count)].join('/'); return pen.call(this, a, b, c, d, e, f); }; } /* the pictures of the page itself would only keep the software chip busy */ mark('host', V.state); mark('doors', V.ready); if (V.state) for (const k of ['fp', 'kn']) mark(k + ' packed', V.state[k] && V.state[k].ok); }, 10);
})();"""

def frames(prof):
    N = {n['id']: n for n in prof['nodes']}; up = {}
    for n in prof['nodes']:
        for c in n.get('children', []): up[c] = n['id']
    t, at = prof['startTime'], []
    for d in prof['timeDeltas']: t += d; at.append(t)
    return N, up, at, prof['samples']

def told(N, up, at, S, a, b):
    """where a stretch from a to b (microseconds) was spent: the way down as long as one branch holds most of it, then the branches"""
    import bisect
    i0, i1 = bisect.bisect_left(at, a), bisect.bisect_right(at, b); cnt, kids = {}, {}
    for i in range(i0, i1):
        n = S[i]; way = []
        while n is not None: way.append(n); n = up.get(n)
        for q in way: cnt[q] = cnt.get(q, 0) + 1
        for q, p in zip(way, way[1:]): kids.setdefault(p, set()).add(q)
    tot = max(1, i1 - i0); name = lambda n: (N[n]['callFrame']['functionName'] or '?') + ('' if not N[n]['callFrame']['url'] else '@' + N[n]['callFrame']['url'].split('/')[-1].split('?')[0].replace('.js', '') + ':' + str(N[n]['callFrame']['lineNumber'] + 1)); root = [n for n in cnt if n not in up]; out = []
    if not root: return 'nothing seen'
    n = max(root, key=lambda q: cnt[q])
    while True:
        k = sorted(kids.get(n, []), key=lambda q: -cnt[q])
        if not k or cnt[k[0]] < .55 * tot: break
        n = k[0]; out.append(name(n))
    # the same function reached by different ways belongs together
    by = {}
    for q in kids.get(n, []): by[name(q)] = by.get(name(q), 0) + cnt[q]
    rest = ', '.join('%s %d%%' % (k, 100 * v / tot) for k, v in sorted(by.items(), key=lambda q: -q[1])[:5])
    return ' > '.join(out[-5:]) + (' [' + rest + ']' if rest else '')

def main():
    out = pathlib.Path(sys.argv[1]); q = sys.argv[2] if len(sys.argv) > 2 else 'q=mid'; q += '' if 'warm=' in q else '&warm=1'; slower = float(sys.argv[3]) if len(sys.argv) > 3 else 5; games = [g for g in (sys.argv[4] if len(sys.argv) > 4 else 'fp,kn').split(',') if g]; view = os.environ.get('VIEW', 'god'); top = int(os.environ.get('TOP', 22)); out.parent.mkdir(parents=True, exist_ok=True)
    srv = socketserver.ThreadingTCPServer(('127.0.0.1', 0), functools.partial(Q, directory=str(ROOT))); srv.daemon_threads = True; threading.Thread(target=srv.serve_forever, daemon=True).start()
    with sync_playwright() as p:
        home = os.environ.get('ALONE_KEEP', '/tmp/keep-alone')   # the browser keeps its compiled shaders here, as a headset does after the first visit
        c = b = p.chromium.launch_persistent_context(home, executable_path='/usr/bin/google-chrome', viewport={'width': 240, 'height': 160}, device_scale_factor=1, args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox', '--mute-audio', '--autoplay-policy=no-user-gesture-required']); pg = c.new_page(); logs = []; pg.set_default_timeout(1500000); T0 = time.time(); so_far = open(str(out) + '.sofar', 'w'); say = lambda *a: [print('[%5.0f s]' % (time.time() - T0), *a, flush=True, file=f) for f in (sys.stdout, so_far)]
        pg.on('console', lambda m: logs.append(m.type + ': ' + m.text[:600]) if m.type in ('error', 'warning') and not re.search('GPU stall|deprecated with|404|ReadPixels', m.text) else None); pg.on('pageerror', lambda e: logs.append('PAGEERROR ' + str(e)[:900]))
        cdp = c.new_cdp_session(pg); pg.add_init_script('try { localStorage.clear(); } catch (e) { }'); os.environ.get('FAKE') and pg.add_init_script(FAKE); pg.add_init_script(COUNT); cdp.send('Performance.enable'); cdp.send('Profiler.enable'); cdp.send('Profiler.setSamplingInterval', {'interval': 1000}); cdp.send('Emulation.setCPUThrottlingRate', {'rate': slower}); cdp.send('Profiler.start')
        pg.goto(f'http://127.0.0.1:{srv.server_address[1]}{os.environ.get("PAGE", "/vr/")}index.html?{q}', wait_until='commit'); res = {'query': q, 'slower': slower}
        pg.wait_for_function('window.VR && VR.ready', polling=200); say('the doors')
        for g in games: pg.wait_for_function(f'VR.state.{g}.ok || VR.state.{g}.err', polling=200); say(g, 'packed')
        nav = {m['name']: m['value'] for m in cdp.send('Performance.getMetrics')['metrics']}['NavigationStart'] * 1e6
        def memory(k):
            cdp.send('HeapProfiler.collectGarbage'); cdp.send('HeapProfiler.collectGarbage'); h = cdp.send('Runtime.getHeapUsage'); r = {'heapMB': round(h['usedSize'] / 1048576, 1), 'arraysMB': round(h.get('backingStorageSize', 0) / 1048576, 1)}
            r['chip'] = pg.evaluate('__alone.chip()'); r['held'] = pg.evaluate('__alone.held()'); r['shapes'] = pg.evaluate('__alone.arrays()')
            for x in os.listdir('/proc'):
                if not x.isdigit(): continue
                try:
                    a = open(f'/proc/{x}/cmdline').read(); kind = 'renderer' if '--type=renderer' in a else 'GPU' if '--type=gpu-process' in a else None
                    if kind and home in a or kind and open(f'/proc/{open(f"/proc/{x}/stat").read().split()[3]}/cmdline').read().find(home) >= 0: v = round(int(re.search(r'VmRSS:\s+(\d+)', open(f'/proc/{x}/status').read()).group(1)) / 1024); r[kind + 'MB'] = max(v, r.get(kind + 'MB', 0))
                except OSError: pass
            res.setdefault('memory', {})[k] = r
        res['nav'] = nav; res['packed'] = pg.evaluate('Object.assign({}, __alone.marks, { now: Math.round(performance.now()) })')
        pg.evaluate("window.__scenes = () => { const L = new Set(); for (const id in VR.games) { const g = VR.games[id]; for (const n of id === 'kn' ? ['out.scene', 'inn.scene', 'village.scene', 'scene', '...rooms.map(r => r.scene)'] : ['forest.scene', 'village.scene', 'scene']) { try { for (const s of g.test.eval('[' + n + ']')) if (s && s.isScene) L.add(s); } catch (e) { } } } let p = VR.rig; while (p.parent) p = p.parent; if (p.isScene) L.add(p); return [...L]; }")
        memory('packed')
        for g in (games if os.environ.get('OPEN', '1' if os.environ.get('FAKE') else '0') == '1' else []):   # with the software chip the doors alone take minutes to open
            if pg.evaluate(f'!!VR.state.{g}.err'): res['error ' + g] = pg.evaluate(f'VR.state.{g}.err'); continue
            t = pg.evaluate("""async ([g, v]) => { const nap = ms => new Promise(r => setTimeout(r, ms)); VR.busy = false; VR.hold = false; VR.rememberView && VR.rememberView(g, v); const t0 = performance.now(), at = {}; if (VR.cur && VR.cur.id !== g) { VR.toDoors(); while (VR.mode !== 'doors') await nap(30); } if (!VR.cur) VR.choose(g); while (VR.mode !== 'play') await nap(10); at.play = Math.round(performance.now() - t0); const n = VR.frameN; while (VR.frameN < n + 3) await nap(10); at.three = Math.round(performance.now() - t0); await nap(2500); VR.hold = true; return Object.assign(at, { from: Math.round(t0) }); }""", [g, view]); res['open ' + g] = t; memory('playing ' + g); say(g, 'opened', t)
        prof = cdp.send('Profiler.stop')['profile']; L = pg.evaluate('__alone.long'); Wt = pg.evaluate('__alone.waits'); res['faults'] = pg.evaluate('VR.faults'); res['tier'] = pg.evaluate('VR.tier.id'); res['packInfo'] = pg.evaluate('VR.packInfo'); res['raw'] = pg.evaluate('__alone.raw'); res['links'] = pg.evaluate('__alone.links'); N, up, at, S = frames(prof)
        cdp.send('Emulation.setCPUThrottlingRate', {'rate': 1}); rows = []
        for s, d in L: w = sum(x[1] for x in Wt if x[0] >= s and x[0] < s + d); rows.append({'at': round(s), 'ms': round(d), 'chip': round(min(w, d)), 'own': round(max(0, d - w)), 'where': None, 's': s, 'd': d})
        rows.sort(key=lambda r: -r['ms'])
        for r in rows[:top * 2]: r['where'] = told(N, up, at, S, nav + r['s'] * 1000, nav + (r['s'] + r['d']) * 1000); c_ = {}; [c_.__setitem__(x[2], c_.get(x[2], 0) + x[1]) for x in Wt if x[0] >= r['s'] and x[0] < r['s'] + r['d']]; r['calls'] = ', '.join('%s %d' % (k, v) for k, v in sorted(c_.items(), key=lambda q: -q[1])[:3])
        res['stretches'] = [{k: v for k, v in r.items() if k not in 'sd'} for r in rows]; res['over150'] = sum(r['ms'] > 150 for r in rows); res['ownOver150'] = sum(r['own'] > 150 for r in rows); json.dump(res, open(out, 'w'), indent=1); json.dump(prof, open(str(out) + '.prof', 'w'))
        print('tier', res['tier'], '| slowed', slower, 'times | faults', res['faults']); print('marks ms', res['packed'], {k: v for k, v in res.items() if k.startswith('open')}); print('longest', rows[0]['ms'] if rows else 0, 'ms, longest own', max([r['own'] for r in rows] or [0]), 'ms; stretches over 150 ms:', res['over150'], ', over 150 ms of its own work:', res['ownOver150'], '; pictures packed', res['packInfo'])
        for r in rows[:top]: print('  %6d ms at %6.1f s (chip %5d) %s%s' % (r['ms'], r['at'] / 1000, r['chip'], r['where'], ' | ' + r['calls'] if r['calls'] else ''))
        for k, m in res['memory'].items(): print(k, '| heap', m['heapMB'], 'arrays', m['arraysMB'], '| canvases', m['held']['canvases'], m['held']['canvasMB'], 'bitmaps', m['held']['bitmaps'], m['held']['bitmapMB'], '| chip: pictures', m['chip']['pictures'], 'shapes', m['chip']['shapes'], 'targets', m['chip']['targets'], 'most', m['chip']['most'], '| shape arrays', m['shapes']['MB'], '| processes: page', m.get('rendererMB'), 'chip', m.get('GPUMB'))
        for k in list(res['memory'])[:1]: print('canvases', res['memory'][k]['held']['big'], '| bitmaps', res['memory'][k]['held']['bigBitmaps'], '| shape arrays', res['memory'][k]['shapes']['top'])
        for k in list(res['memory'])[:1]: print('largest pictures:', *res['memory'][k]['chip']['top'][:int(os.environ.get('PICS', 0))], sep='\n   ')
        print('shaders', res['links'], 'of them used before they were asked for:', len(res['raw'])); [print('  ', *r) for r in res['raw'][:int(os.environ.get('RAW', 0))]]
        [print('  ', l) for l in logs[:10]]; b.close()
if __name__ == '__main__': main()
