"""hang.py REPO SCRIPT.js [query] [seconds]: runs the game of REPO without pictures, hands the script small jobs, and when one of them does not come back, stops the program and says where it runs in circles"""
import sys, threading, http.server, pathlib, json, time
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(sys.argv[1]).resolve(); js = open(sys.argv[2]).read(); q = sys.argv[3] if len(sys.argv) > 3 else 'as=mothman&sky=evening'; LIM = float(sys.argv[4]) if len(sys.argv) > 4 else 300
sys.path.insert(0, str(ROOT / '_cryptids/world')); sys.dont_write_bytecode = True; import build
code = build.join(); html = (ROOT / '_cryptids/world/src/00_shell.html').read_text(encoding='utf-8').replace('block.js?v=%STAMP%', 'hang-try.js').replace('%STAMP%', 'try').encode(); lines = code.split('\n')
class Q(http.server.SimpleHTTPRequestHandler):
    def __init__(s, *k, **w): super().__init__(*k, directory=str(ROOT), **w)
    def log_message(s, *a): pass
    def do_GET(s):
        own = {'/cryptids/hang-try.html': (html, 'text/html'), '/cryptids/hang-try.js': (code.encode(), 'text/javascript')}.get(s.path.split('?')[0])
        if not own: return super().do_GET()
        s.send_response(200); s.send_header('content-type', own[1]); s.send_header('content-length', str(len(own[0]))); s.end_headers(); s.wfile.write(own[0])
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), Q); srv.daemon_threads = True; threading.Thread(target=srv.serve_forever, daemon=True).start()
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio']); g = b.new_page(viewport=dict(width=160, height=90)); g.set_default_timeout(400000)
    t = time.time(); g.goto(f'http://127.0.0.1:{srv.server_address[1]}/cryptids/hang-try.html?hold=1&around=0&quick=1&{q}'); g.evaluate("() => { WD.once = () => { }; WD.start(); }"); g.wait_for_function('WD.ready', timeout=400000); g.evaluate("() => { WD.hold = true; WD.draw = () => { }; }"); print('ready after %.0f s' % (time.time() - t), g.evaluate('WD.faults'), flush=True)
    c = g.context.new_cdp_session(g); c.send('Debugger.enable'); c.send('Runtime.enable'); got = []
    c.on('Debugger.paused', lambda e: got.append(e)); c.on('Runtime.consoleAPICalled', lambda e: print('  >', ' '.join(str(a.get('value')) for a in e['args'])[:400], flush=True) if e['type'] == 'log' else None)
    g.evaluate("(js) => { window.JOB = new Function('return (async () => { ' + js + ' })()'); }", js)
    done = []; c.on('Runtime.bindingCalled', lambda e: done.append(e['payload'])); c.send('Runtime.addBinding', {'name': 'OVER'}); g.evaluate("() => { window.BEAT = 0; JOB().then(r => OVER('done ' + JSON.stringify(r)), e => OVER('error ' + e + ' ' + (e.stack || '').slice(0, 600))); }")
    beat, since, t0 = -1, time.time(), time.time()
    while not done and time.time() - t0 < LIM:
        g_ = []; 
        try:
            r = None; import concurrent
            c.send('Runtime.evaluate', {'expression': '1'}) if False else None
        except Exception: pass
        g.context.pages; time.sleep(.5)
        # a page that hangs does not answer: ask in a way that can be given up
        c2 = got; 
        try: v = g.evaluate('window.BEAT', timeout=1) if False else None
        except Exception: v = None
        import json as J
        f = pathlib.Path('/tmp/play/beat.txt')
        try: b.contexts[0].pages[0].wait_for_timeout(200)
        except Exception: pass
        if done: break
        # every ten seconds look where it is
        if time.time() - since > 10:
            since = time.time(); c.send('Debugger.pause'); w = time.time()
            while not got and time.time() - w < 3: g.wait_for_timeout(100)
            if got:
                e = got.pop(); fr = [(x['functionName'] or '?', x['location']['lineNumber'], x['location']['columnNumber']) for x in e['callFrames'][:9]]
                val = c.send('Debugger.evaluateOnCallFrame', {'callFrameId': e['callFrames'][0]['callFrameId'], 'expression': 'window.BEAT + " " + window.WHAT + " " + Math.round(performance.now() - window.SINCE) + " ms in this step"'})['result'].get('value')
                print('at', '%.0f s' % (time.time() - t0), val, flush=True)
                if val and int(val.split(' ms')[0].split(' ')[-1]) > 4000:
                    print('IT HANGS HERE:'); [print('   ', n, 'line', l + 1, ':', lines[l][max(0, k - 90):k + 130].replace('\n', ' ')) for n, l, k in fr]
                    loc = c.send('Runtime.getProperties', {'objectId': e['callFrames'][0]['scopeChain'][0]['object']['objectId']})['result']; print('    values', {x['name']: (x.get('value') or {}).get('value', (x.get('value') or {}).get('description', ''))for x in loc[:24]}); break
                c.send('Debugger.resume')
    print('over', done[:1] or 'no end within the time', flush=True); b.close()
