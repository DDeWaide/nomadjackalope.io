"""Does the far land have its heights?   python3 _badlands/test/heights.py [name=query ...]
From half a kilometre on the land is drawn from one picture of heights and its smaller copies. On December 26, 2026 those copies had stayed empty on a Quest 3: the land beyond sank to nought, lay in
the hills' shadow and looked like a dark blue sea. And on every machine the first strip of that picture, a kilometre in the north, had no heights. No test had looked: here the picture is read back.
1. The picture itself against the measured heights: on average less than a metre off, and nowhere more than 25.   2. Every smaller copy against the one before it.
Three machines: a headset alone, one whose chip will not give a picture of heights back (the page then takes the measured ones), and a PC. Exits non-zero if something is not so."""
import sys; from look import serve; from playwright.sync_api import sync_playwright
RUNS = [('headset', 'q=solo', ''), ('headset that gives nothing back', 'q=solo', 'const f = WebGL2RenderingContext.prototype.readPixels; WebGL2RenderingContext.prototype.readPixels = function (...a) { if (a[5] === 5126 && !window.seesHeights) return; return f.apply(this, a); };'), ('PC', 'q=high', '')]
JS = """() => { window.seesHeights = 1; const gl = BL.gl, W = BL.world, t = BL.renderer.properties.get(BL.u.tFarH.value).__webglTexture, fb = gl.createFramebuffer(), out = []; gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.bindTexture(gl.TEXTURE_2D, t); const n = gl.getTexParameter(gl.TEXTURE_2D, gl.TEXTURE_IMMUTABLE_LEVELS);
 const read = l => { gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, l); const w = Math.max(1, w0 >> l), h = Math.max(1, h0 >> l), q = new Float32Array(w * h * 4), a = new Float32Array(w * h); gl.readPixels(0, 0, w, h, gl.RGBA, gl.FLOAT, q); for (let i = 0; i < a.length; i++) a[i] = q[i * 4]; return { a, w, h }; };
 const w0 = Math.round(2 * W.hx / W.FC), h0 = Math.round(2 * W.hz / W.FC); let was = read(0), s = 0, m = 0, k = 0, worst = '', strip = [0, 0, 0, 0, 0, 0, 0, 0];
 for (let j = 0; j < h0; j += 3) for (let i = 0; i < w0; i += 3) { const x = (i + .5) * W.FC - W.hx, z = (j + .5) * W.FC - W.hz, d = Math.abs(was.a[j * w0 + i] - W.worn(x, z)); s += d; k++; strip[j * 8 / h0 | 0] += d; if (!(d <= m)) { m = d; worst = x.toFixed(0) + ',' + z.toFixed(0); } }
 out.push(`${w0}x${h0}, ${n} sizes. Off the measured heights by ${(s / k).toFixed(2)} m on average, ${m.toFixed(1)} at most (${worst}); by strips ${strip.map(v => (v / k * 8).toFixed(1)).join(' ')}`); let bad = !(s / k < 1) || !(m < 25) || strip.some(v => !(v / k * 8 < 2)) ? 1 : 0, far = 0, first = '';
 for (let l = 1; l < n; l++) { const q = read(l); let e = 0, mean = 0; for (let j = 0; j < q.h; j++) for (let i = 0; i < q.w; i++) { const x = Math.min(2 * i, was.w - 1), y = Math.min(2 * j, was.h - 1), u = Math.min(x + 1, was.w - 1), v = Math.min(y + 1, was.h - 1); const d = Math.abs(q.a[j * q.w + i] - .25 * (was.a[y * was.w + x] + was.a[y * was.w + u] + was.a[v * was.w + x] + was.a[v * was.w + u])); e = Math.max(e, d); mean += d / q.a.length; } if (l === 1 && BL.press.gave === false){ if (!(mean < 1)) bad = 1; first = `, the first of them from the measured heights (${mean.toFixed(2)} m apart on average)`; was = q; continue; }     /* these are smoother than the land at a cliff's edge */
  if (!(e < .02)) bad = 1; far = Math.max(far, e); was = q; }
 out.push(`the ${n - 1} smaller copies are the sums of the ones before them to ${far.toFixed(4)} m${first}`); gl.deleteFramebuffer(fb); BL.renderer.resetState(); return { out, bad, gave: BL.press.gave, faults: BL.faults }; }"""
bad = 0; s = serve(); runs = [(a.split('=', 1)[0], a.split('=', 1)[1], '') for a in sys.argv[1:]] or RUNS
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox', '--mute-audio', '--disable-gpu-watchdog', '--disable-gpu-process-crash-limit'])
    for name, q, js in runs:
        pg = b.new_page(viewport={'width': 480, 'height': 300}); pg.set_default_timeout(900000); er = []; pg.on('pageerror', lambda e: er.append(str(e)[:300]))
        if js: pg.add_init_script(js)
        pg.goto(f'http://127.0.0.1:{s.server_address[1]}/badlands/?hold=1&fresh=1&fix=1&{q}'); pg.wait_for_function('window.BL && (BL.ready || BL.dead)'); dead = pg.evaluate('BL.dead || ""')
        if dead: print(f'{name}: the page did not start: {dead}', er); bad = 1; pg.close(); continue
        r = pg.evaluate(JS); given = {True: 'read back from the chip', False: 'from the measured heights', None: 'drawn on the chip'}[r['gave']]
        print(f'{name}: ' + '. '.join(r['out']) + f' ({given})', r['faults'] or '', er or ''); bad |= r['bad'] or bool(er) or bool(r['faults']); pg.close()
    b.close()
s.shutdown(); print('FAILED' if bad else 'the far land has its heights'); sys.exit(bad)
