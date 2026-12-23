import sys, os, time, base64, re
from playwright.sync_api import sync_playwright
ROOT='/home/claude/krampus'
import subprocess, urllib.request
def serve():
    try: urllib.request.urlopen('http://127.0.0.1:8123/stage.json',timeout=2)
    except Exception: subprocess.Popen(['python3','-m','http.server','8123','--bind','127.0.0.1','--directory',ROOT+'/v2/page'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL,start_new_session=True); time.sleep(1)
def open_page(p, w=1280, h=720, touch=False, dpr=1):
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox'])
    c=b.new_context(viewport={'width':w,'height':h}, device_scale_factor=dpr, has_touch=touch, is_mobile=touch)
    pg=c.new_page(); logs=[]
    pg.on('console', lambda m: logs.append(m.type+': '+m.text[:1500]) if m.type in('error','warning') else None); pg.on('pageerror', lambda e: logs.append('PAGEERROR '+str(e)[:1500]))
    def route(r):
        u=r.request.url
        if 'three.min.js' in u: r.fulfill(path=ROOT+'/node_modules/three/build/three.min.js', content_type='text/javascript')
        elif 'fonts.googleapis' in u:
            r.fulfill(content_type='text/css', body="@font-face{font-family:'Grenze Gotisch';font-weight:500 800;src:url(https://local.test/g.woff2)}@font-face{font-family:'IM Fell English';src:url(https://local.test/i.woff2)}@font-face{font-family:'IM Fell English';font-style:italic;src:url(https://local.test/ii.woff2)}", headers={'access-control-allow-origin':'*'})
        elif 'local.test' in u:
            f={'g':'grenze-gotisch/files/grenze-gotisch-latin-700-normal.woff2','i':'im-fell-english/files/im-fell-english-latin-400-normal.woff2','ii':'im-fell-english/files/im-fell-english-latin-400-italic.woff2'}[u.split('/')[-1].split('.')[0]]
            r.fulfill(path=ROOT+'/node_modules/@fontsource/'+f, content_type='font/woff2', headers={'access-control-allow-origin':'*'})
        else: r.continue_()
    pg.route(re.compile('^https://'), route); pg.add_init_script('window.KNTEST=1')
    serve(); pg.goto('http://127.0.0.1:8123/index.html'); t=time.time()
    while time.time()-t<120:
        if pg.evaluate('typeof G!=="undefined" && !!G.ready') or pg.evaluate('document.getElementById("load").hidden'): break
        time.sleep(.3)
    print('boot', round(time.time()-t,1),'s'); [print(l) for l in logs[:12]]
    return b,pg,logs
