"""contact sheet of made things: node things.mjs LIST.json && python3 shot.py OUT.png "cols=5&rows=5&w=320&h=280"   (LIST: see sample.json)"""
import sys,http.server,functools,threading,os
from playwright.sync_api import sync_playwright
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
    def translate_path(s,p):
        p=p.split('?')[0]
        return '/home/claude/sl/shelflife'+p if p.startswith('/data/') else '/home/claude/lib/node_modules'+p if p.startswith('/three/') else ('/tmp/rules_look_things.json' if p=='/things.json' else os.path.dirname(os.path.abspath(__file__))+'/index.html')
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),H); threading.Thread(target=s.serve_forever,daemon=True).start()
q=sys.argv[2] if len(sys.argv)>2 else ''; import re
g=lambda k,d:int((re.search(k+r'=(\d+)',q) or [0,d])[1]); W=g('cols',5)*g('&w',320); Hh=g('rows',4)*g('&h',300)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox']); pg=b.new_page(viewport=dict(width=W,height=Hh)); pg.on('pageerror',lambda e:print('ERR',e)); pg.on('console',lambda m:print(m.text[:300]) if m.type=='error' else None)
    pg.goto(f'http://127.0.0.1:{s.server_address[1]}/?{q}'); pg.wait_for_function('window.done',timeout=120000); pg.screenshot(path=sys.argv[1]); b.close()
