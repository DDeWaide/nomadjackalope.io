"""Both eyes in one walk (src/17_eyes.js) against Three.js's own way, one eye after the other: the same moment is drawn both ways and compared point by point.
usage: python3 _badlands/test/pair.py OUTDIR [WIDTHxHEIGHT] name=query[@js] ...     Prints how far the pictures are apart, saves both, and a third drawn at 80 % through the eyes' own picture."""
import base64, pathlib, sys, time
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent)); from look import serve
from playwright.sync_api import sync_playwright
JS = r"""(() => { const T = THREE, r = BL.renderer, cv = r.domElement, W = cv.width / 2 | 0, H = cv.height, L = new T.PerspectiveCamera(), R = new T.PerspectiveCamera(), A = new T.ArrayCamera([L, R]), m = new T.Matrix4(), rd = Math.PI / 180, S = BL.me.S, cam = BL.cam, n = cam.near, f = cam.far; L.viewport = new T.Vector4(0, 0, W, H); R.viewport = new T.Vector4(W, 0, W, H); for (const c of [A, L, R]) c.matrixAutoUpdate = false;
  const see = (M, l, q, u, d) => M.makePerspective(-Math.tan(l * rd) * n, Math.tan(q * rd) * n, Math.tan(u * rd) * n, -Math.tan(d * rd) * n, n, f);
  const at = () => { cam.parent.updateMatrixWorld(); cam.updateMatrixWorld(); for (const [c, s, a, b] of [[L, -1, 54, 44], [R, 1, 44, 54]]) { c.matrixWorld.copy(cam.matrixWorld).multiply(m.makeTranslation(s * .032 * S, 0, 0)); c.matrixWorldInverse.copy(c.matrixWorld).invert(); see(c.projectionMatrix, a, b, 44, 53); c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); c.near = n; c.far = f; c.layers.mask = cam.layers.mask; } A.matrixWorld.copy(cam.matrixWorld); A.matrixWorldInverse.copy(A.matrixWorld).invert(); see(A.projectionMatrix, 55, 55, 44, 53); A.projectionMatrixInverse.copy(A.projectionMatrix).invert(); A.near = n; A.far = f; A.layers.mask = cam.layers.mask; L.viewport.set(0, 0, W, H); R.viewport.set(W, 0, W, H); };
  const pix = () => { const g = BL.gl, d = new Uint8Array(cv.width * cv.height * 4); g.bindFramebuffer(g.READ_FRAMEBUFFER, null); g.readPixels(0, 0, cv.width, cv.height, g.RGBA, g.UNSIGNED_BYTE, d); return [d, cv.toDataURL('image/jpeg', .9)]; };
  BL.view.vr = true; BL.anew = true; BL.tick(1 / 60); r.xr.enabled = false; const go = (two, k) => { at(); r.setRenderTarget(null); r.info.reset(); let one = false; if (k) { const to = new T.WebGLRenderTarget(cv.width, cv.height, { depthBuffer: false }), q = new T.WebGLRenderTarget(1, 1); BL.sized.on = true; BL.sized.k = k; BL.headDraw(A, to, w => { one = w; r.render(BL.scene, A); }, two); const d = new Uint8Array(cv.width * cv.height * 4); r.readRenderTargetPixels(to, 0, 0, cv.width, cv.height, d); BL.sized.on = false; const c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height; const x = c.getContext('2d'), I = x.createImageData(c.width, c.height); for (let j = 0; j < c.height; j++) I.data.set(d.subarray((c.height - 1 - j) * c.width * 4, (c.height - j) * c.width * 4), j * c.width * 4); x.putImageData(I, 0, 0); return { url: c.toDataURL('image/jpeg', .9), one }; } BL.headDraw(A, null, w => { one = w; r.render(BL.scene, A); }, two); const calls = r.info.render.calls, [d, url] = pix(); return { d, url, one, calls, err: BL.gl.getError() }; };
  const a = go(false), b = go(true); let sum = 0, far = 0; const N = a.d.length / 4; for (let i = 0; i < a.d.length; i += 4) { const e = Math.max(Math.abs(a.d[i] - b.d[i]), Math.abs(a.d[i + 1] - b.d[i + 1]), Math.abs(a.d[i + 2] - b.d[i + 2])); sum += e; if (e > 24) far++; } const c = go(true, .8);
  return { a: a.url, b: b.url, c: c.url, one: [a.one, b.one, c.one], calls: [a.calls, b.calls], err: [a.err, b.err, BL.gl.getError()], mean: +(sum / N).toFixed(2), far: +(100 * far / N).toFixed(2), faults: BL.faults }; })()"""
def main():
    out = pathlib.Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True); args = sys.argv[2:]; w, h = 1000, 550
    if args and 'x' in args[0] and '=' not in args[0]: w, h = map(int, args.pop(0).split('x'))
    s = serve(); base = f'http://127.0.0.1:{s.server_address[1]}/badlands/?hold=1&shots=1&fresh=1&fix=1&dome=512&pair=1&'
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox', '--mute-audio', '--disable-gpu-watchdog', '--disable-gpu-process-crash-limit'])
        for a in args:
            name, rest = a.split('=', 1); q, _, js = rest.partition('@'); pg = b.new_page(viewport={'width': w, 'height': h}); msgs = []; pg.set_default_timeout(560000)
            pg.on('console', lambda m: msgs.append(m.text[:1500]) if m.type in ('error', 'warning') and 'GPU stall' not in m.text and 'r150' not in m.text else None); pg.on('pageerror', lambda e: msgs.append('PAGE ERROR ' + str(e)[:1500])); t = time.time()
            pg.goto(base + q); pg.wait_for_function('window.BL && (BL.ready || BL.dead)', timeout=240000)
            if js: pg.evaluate(js)
            o = pg.evaluate(JS); print(f"{name}: mean {o['mean']} of 255, far apart {o['far']} % of the points, one walk {o['one']}, calls {o['calls']}, errors {o['err']}, faults {o['faults'] or 'none'}, {time.time() - t:.0f} s")
            for k in 'abc': (out / f'{name}_{k}.jpg').write_bytes(base64.b64decode(o[k].split(',', 1)[1]))
            for m in dict.fromkeys(msgs): print('   ', m[:700])
            pg.close()
        b.close()
    s.shutdown()
if __name__ == '__main__': main()
