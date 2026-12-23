"""Share picture and icons for the site page, taken from the page itself. Run after build_site.py. Needs playwright with Chromium."""
import pathlib, re, threading, functools, http.server, socketserver
from playwright.sync_api import sync_playwright
root = pathlib.Path(__file__).resolve().parents[2]; out = root / 'fliegenpilz'
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s, *a): pass
srv = socketserver.ThreadingTCPServer(('127.0.0.1', 0), functools.partial(Q, directory=str(root))); srv.daemon_threads = True; threading.Thread(target=srv.serve_forever, daemon=True).start(); URL = 'http://127.0.0.1:%d/' % srv.server_address[1]
cap = re.search(r'<button id="start".*?(<svg.*?</svg>)', (out / 'index.html').read_text(), re.S).group(1)
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    pg = b.new_page(viewport={'width': 1200, 'height': 630}); pg.add_init_script('window.FPTEST=1'); pg.goto(URL + 'fliegenpilz/'); pg.wait_for_function('typeof G!=="undefined"&&G.ok', timeout=120000)
    pg.add_style_tag(content='#title>div,.studio{display:none!important}#title{justify-content:flex-start!important;padding-top:26px!important;background:linear-gradient(180deg,rgba(28,18,8,.5),rgba(28,18,8,0) 45%)!important}h1{font-size:176px!important}')
    pg.evaluate('()=>{for(let i=0;i<30;i++)step(.033);for(let i=0;i<4;i++)draw(.03)}'); pg.wait_for_timeout(300); pg.screenshot(path=str(out / 'og.jpg'), type='jpeg', quality=88)
    for n, s in (('icon.png', 512), ('apple-touch-icon.png', 180)):
        q = b.new_page(viewport={'width': s, 'height': s}); q.set_content(f'<body style="margin:0;background:radial-gradient(circle at 50% 38%,#7a5a2c,#1c140c 78%)"><style>svg{{position:absolute;left:7%;width:86%;top:14%;height:auto;overflow:visible}}.st{{position:absolute;left:37%;width:26%;top:42%;height:42%;border-radius:22% 22% 34% 34%/8% 8% 22% 22%;background:linear-gradient(90deg,#d9c9a4,#fff5e2 40%,#e6d6b2)}}.sk{{position:absolute;left:31%;width:38%;top:50%;height:9%;border-radius:30% 30% 60% 60%/20% 20% 90% 90%;background:#f3e6c6;box-shadow:0 .01em 0 #b89b6a}}</style><div class="st"></div><div class="sk"></div>{cap}</body>'); q.screenshot(path=str(out / n))
    b.close()
