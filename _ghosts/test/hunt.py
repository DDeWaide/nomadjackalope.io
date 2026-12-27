"""python3 _ghosts/test/hunt.py OUT.jpg [QUERY] [FROM] [MAXSECS] : somebody plays the whole evening on the screen, much faster than real, and a picture is taken at every new stage.
Prints what was said and when, and every fault. FROM: how many lamps burn already, or 'rounds' (the night rounds), 'curtain' (what follows the door), 'ball' (the dance). UNTIL=curtain, or the night to be reached (2).
FENCE=x,z,r in the environment: the player cannot get further than r metres from that point, so most of the ghosts have to come nearer"""
import base64, functools, json, http.server, os, pathlib, sys, threading, time
import cv2, numpy as np
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parents[2]; out = sys.argv[1]; q = sys.argv[2] if len(sys.argv) > 2 else ''; frm = sys.argv[3] if len(sys.argv) > 3 else '0'; most = float(sys.argv[4]) if len(sys.argv) > 4 else 1500
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=str(ROOT))); threading.Thread(target=srv.serve_forever, daemon=True).start(); port = srv.server_address[1]
BOT = open(pathlib.Path(__file__).parent / 'bot.js').read()
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio', '--autoplay-policy=no-user-gesture-required']); g = b.new_page(viewport=dict(width=int(os.environ.get("W", 760)), height=int(os.environ.get("H", 560)))); log = []
    g.on('console', lambda m: log.append(m.text) if m.type in ('error', 'warning') and 'GPU stall' not in m.text and 'deprecated' not in m.text else None); g.on('pageerror', lambda e: log.append('PAGE ' + str(e))); g.goto(f'http://127.0.0.1:{port}/ghosts/?hold=1&shots=1&{q}'); g.wait_for_function('window.GH && (GH.ready || GH.dead)', timeout=240000); print(g.evaluate('GH.dead || ""')); g.add_style_tag(content='#front{display:none!important}'); g.set_default_timeout(560000)
    g.evaluate('(async () => { GH.wake(); for (let i = 0; i < 400 && !GH.snd.J; i++) await new Promise(o => setTimeout(o, 50)); })()'); g.evaluate(BOT + "; 0"); g.evaluate("window.FENCE = " + (json.dumps([float(v) for v in os.environ["FENCE"].split(",")]) if os.environ.get("FENCE") else "null")); g.evaluate("window.ONLY = " + (json.dumps(os.environ["ONLY"].split(",")) if os.environ.get("ONLY") else "null")); g.evaluate('window.UNTIL = ' + json.dumps(os.environ.get('UNTIL', '2'))); g.evaluate('(async () => { ' + (f'GH.start({frm})' if frm.isdigit() else "GH.start('rounds')" if frm == 'rounds' else f'GH.start(0); GH.dry = true; for (let i = 0; i < 90; i++) GH.tick(1 / 30); GH.dry = false; GH.toEnd({json.dumps(frm)})') + ' })()'); ims = []; t0 = time.time(); said = 0
    while True:
        r = g.evaluate('BOT(12)'); ims += [(cv2.imdecode(np.frombuffer(base64.b64decode(d.split(',')[1]), np.uint8), 1), n) for n, d in r['shots']]
        for l in r['log']: print(l)
        if r['end'] or r['now'] > most: print('ends at %.0f s of the game, %s, lamps %s, faults %s, missing sounds %s, took %.0f s\n%s' % (r['now'], r['stage'], r['lamps'], r['faults'], r['missing'], time.time() - t0, r['book'])); break
    ims = [cv2.putText(i, n, (10, 20), 0, .5, (255, 255, 255), 1, cv2.LINE_AA) for i, n in ims]; c = 4
    if ims:
        while len(ims) % c: ims.append(np.zeros_like(ims[0]))
        cv2.imwrite(out, np.vstack([np.hstack(ims[i:i + c]) for i in range(0, len(ims), c)]), [1, 84])
    [print('LOG', l[:500]) for l in list(dict.fromkeys(log))[:14]]; b.close()
