"""Films the game itself, picture by picture, by moving its clock on. For the store's trailer and its five screenshots.
python3 _badlands/store/film.py look  OUT 2560x1440 storm 3.4,6.45     pictures of a scene at those seconds, as OUT/storm_0.png ...
python3 _badlands/store/film.py first OUT 960x540 storm,peak           the fifth picture of each scene, made exactly as the film will be. Look at these before filming: stills made another way
                                                                       had the right sky once, and the film did not
python3 _badlands/store/film.py film  OUT 1920x1080 storm,peak         each scene as OUT/storm.mp4, as long as cut.py needs it. Without a graphics chip 1.3 s a picture; two runs side by side on two cores
Q=high before it: the PC's setting. Otherwise the headset's own, so that the pictures show what a Quest shows. The scenes are in scenes.js"""
import base64, os, pathlib, subprocess, sys, time
HERE = pathlib.Path(__file__).resolve().parent; sys.path[:0] = [str(HERE.parent / 'test'), str(HERE)]
from look import serve; from cut import CUT, H; from playwright.sync_api import sync_playwright
mode, out, size, names = sys.argv[1:5]; w, h = map(int, size.split('x')); FPS = 30; os.makedirs(out, exist_ok=True); s = serve(); NEED = {n: a + k * H for n, a, k in CUT}
SEED = "(() => { let a = 7; Math.random = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; })();"
OFF = "() => { window.KEEP = {}; for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'clear', 'generateMipmap']) { KEEP[k] = BL.gl[k]; BL.gl[k] = () => {}; } }"; ON = "() => { for (const k in KEEP) delete BL.gl[k]; }"
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox', '--mute-audio', '--disable-gpu-watchdog', '--disable-gpu-process-crash-limit'])
    for n in names.split(','):
        pg = b.new_page(viewport={'width': w, 'height': h}); pg.set_default_timeout(1800000); pg.add_init_script(SEED); er = []; pg.on('pageerror', lambda e: er.append(str(e)[:300]))
        pg.goto(f'http://127.0.0.1:{s.server_address[1]}/badlands/?hold=1&shots=1&fresh=1&fix=1&q={os.environ.get("Q", "solo")}'); pg.wait_for_function('window.BL && (BL.ready || BL.dead)'); pg.evaluate((HERE / 'scenes.js').read_text(encoding='utf-8') + '; 0'); r = pg.evaluate('n => START(n)', n); T = pg.evaluate('n => FILM[n].T', n); N = round(T * FPS); t0 = time.time()
        def save(name): u = pg.evaluate("BL.renderer.domElement.toDataURL('image/png')"); pathlib.Path(out, name).write_bytes(base64.b64decode(u.split(',')[1]))
        if mode == 'look':
            at = [float(x) for x in sys.argv[5].split(',')] if len(sys.argv) > 5 else [0, T / 2, T - .1]; i = 0; pg.evaluate('READY()')
            for k, t in enumerate(at):
                j = min(N - 1, round(t * FPS)); pg.evaluate(OFF); pg.evaluate('([a, b, f]) => { for (let i = a; i < b; i++) STEP(i, f); }', [i, j, FPS]); pg.evaluate(ON); pg.evaluate('([i, f]) => { STEP(i, f); BL.settle(); BL.tick(1e-6); }', [j, FPS]); i = j + 1; save(f'{n}_{k}.png')
        elif mode == 'first':
            pg.evaluate('READY()')
            for i in range(5): pg.evaluate('([i, f]) => STEP(i, f)', [i, FPS])
            save(f'{n}.png')
        else:
            pg.evaluate('READY()'); N = min(N, round(NEED[n] * FPS) + 2) if n in NEED else N; tmp = f'{out}/{n}.part.mp4'
            f = subprocess.Popen(['ffmpeg', '-y', '-v', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', str(FPS), '-i', '-', '-vf', 'scale=in_range=full:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '16', '-r', str(FPS), '-color_range', 'tv', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', tmp], stdin=subprocess.PIPE)
            for i in range(N):
                u = pg.evaluate("([i, f]) => { STEP(i, f); return BL.renderer.domElement.toDataURL('image/jpeg', .93); }", [i, FPS]); f.stdin.write(base64.b64decode(u.split(',')[1]))
                if i % 30 == 29: print(n, i + 1, 'of', N, f'{time.time() - t0:.0f} s', flush=True)
            f.stdin.close()
            if f.wait() == 0: os.replace(tmp, f'{out}/{n}.mp4')
        print(n, r, f'{time.time() - t0:.0f} s', er, pg.evaluate('BL.faults.slice(0, 2)'), flush=True); pg.close()
    b.close()
s.shutdown()
