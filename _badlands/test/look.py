"""Looks at the page without a headset.   python3 _badlands/test/look.py OUTDIR [WIDTHxHEIGHT] name=query[@js] ...
Serves the repo from this machine, opens badlands/ in Chrome with software 3D, steps the page by hand and saves what the canvas shows.
query is added to ?hold=1&shots=1&fresh=1 ; js, if given, runs before the picture is taken. Example:
  python3 _badlands/test/look.py /tmp/out 1280x720 "noon=t=12&place=1" "dusk=t=19.6&place=2@BL.setSize('person',true)" """
import base64, functools, http.server, pathlib, sys, threading, time
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parents[2]

def serve(root=ROOT):
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    h = functools.partial(Quiet, directory=str(root))
    s = http.server.ThreadingHTTPServer(('127.0.0.1', 0), h); threading.Thread(target=s.serve_forever, daemon=True).start(); return s

def main():
    out = pathlib.Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True); args = sys.argv[2:]; w, h = 1280, 720
    if args and 'x' in args[0] and '=' not in args[0]: w, h = map(int, args.pop(0).split('x'))
    s = serve(); base = f'http://127.0.0.1:{s.server_address[1]}/badlands/?hold=1&shots=1&fresh=1&fix=1&'
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox', '--mute-audio', '--disable-gpu-watchdog', '--disable-gpu-process-crash-limit'])
        for a in args:
            name, rest = a.split('=', 1); q, _, js = rest.partition('@'); pg = b.new_page(viewport={'width': w, 'height': h}); msgs = []
            pg.on('console', lambda m: msgs.append(m.text[:1500]) if m.type in ('error', 'warning') else None); pg.on('pageerror', lambda e: msgs.append('PAGE ERROR ' + str(e)[:1500]))
            t0 = time.time(); pg.goto(base + q + '&dome=512'); pg.wait_for_function('window.BL && (BL.ready || BL.dead)', timeout=240000); t1 = time.time()
            if pg.evaluate('BL.dead || ""'): print(name, 'DEAD:', pg.evaluate('BL.dead')); print('\n'.join(msgs[:12])); pg.close(); continue
            if js: pg.evaluate(js)
            url = pg.evaluate('(() => { BL.tick(1 / 60); BL.settle(); BL.tick(1 / 60); return document.getElementById("c").toDataURL("image/jpeg", .9); })()'); t2 = time.time(); (out / f'{name}.jpg').write_bytes(base64.b64decode(url.split(',', 1)[1]))
            info = pg.evaluate('(() => { const i = BL.renderer.info.render, m = BL.me; return `calls ${i.calls}, triangles ${Math.round(i.triangles / 1000)}k, at ${m.x.toFixed(0)},${m.z.toFixed(0)} ${((m.y + BL.world.base) * 3.28084).toFixed(0)} ft, sun ${BL.sky.sunEl.toFixed(1)} deg, ${BL.clock()}, faults ${BL.faults.length ? BL.faults.join(" | ") : "none"}${BL.gl.isContextLost() ? ", PICTURE LOST" : ""}`; })()')
            print(f'{name}: load {t1 - t0:.1f}s, 4 frames {t2 - t1:.1f}s | {info}')
            for m in dict.fromkeys(msgs): print('   ', m[:900])
            pg.close()
        b.close()
    s.shutdown()

if __name__ == '__main__': main()
