# usage: shots.py W H phone(0/1) name=js ... ; each js runs in the page, then the canvas (or the page, for names ending in !) is saved
import sys, os, json, time
from playwright.sync_api import sync_playwright
import threading, functools, http.server, socketserver
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
srv=socketserver.ThreadingTCPServer(('127.0.0.1',0),functools.partial(Q,directory='/home/claude/flieg')); srv.daemon_threads=True; threading.Thread(target=srv.serve_forever,daemon=True).start(); URL='http://127.0.0.1:%d/'%srv.server_address[1]
W, H, ph = int(sys.argv[1]), int(sys.argv[2]), sys.argv[3] == '1'
here = '/home/claude/flieg'; lib = open(here + '/lib/three.min.js').read()
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    c = b.new_context(viewport={'width': W, 'height': H}, has_touch=ph, is_mobile=ph, device_scale_factor=1)
    pg = c.new_page(); logs = []
    pg.on('console', lambda m: logs.append(m.type + ': ' + m.text) if m.type in ('error', 'warning', 'log') else None); pg.on('pageerror', lambda e: logs.append('PAGEERROR ' + str(e)))
    import glob
    def css(r):
        u=lambda n:'http://fonts.local/'+n
        r.fulfill(content_type='text/css', body="@font-face{font-family:'UnifrakturCook';font-weight:700;src:url(%s)}@font-face{font-family:'Fondamento';src:url(%s)}@font-face{font-family:'Fondamento';font-style:italic;src:url(%s)}"%(u('unifrakturcook-latin-700-normal.woff2'),u('fondamento-latin-400-normal.woff2'),u('fondamento-latin-400-italic.woff2')))
    pg.route('**/*', lambda r: css(r) if 'fonts.googleapis' in r.request.url else r.fulfill(body=open(glob.glob(here+'/lib/x_*/package/files/'+r.request.url.split('/')[-1])[0],'rb').read(), content_type='font/woff2', headers={'Access-Control-Allow-Origin':'*'}) if 'fonts.local' in r.request.url else r.fulfill(body=lib, content_type='application/javascript') if 'three@' in r.request.url or 'three.min' in r.request.url else (r.continue_() if r.request.url.startswith(URL) or r.request.url.startswith('data') else r.abort()))
    pg.add_init_script('window.FPTEST=1;')
    t = time.time(); pg.goto(URL + 'index.html')
    try: pg.wait_for_function('typeof G!=="undefined" && G.ok', timeout=120000)
    except Exception as e: print('BOOT FAIL', str(e)[:200])
    print('boot', round(time.time() - t, 1), 's', pg.evaluate('document.getElementById("loadmsg").textContent'))
    pg.evaluate('''()=>{ window.look=(x,y,z,a,b,c,fov=30,dt=.02)=>{ const mc=moveCamera; draw.call; const foc=Post.blur.uniforms.foc.value; if(scene===forest.scene) drawLogs(); mc(dt); DEER.sync(); Ropes.begin(); Ropes.end(); Bits.draw(); camera.position.set(x,y,z); camera.up.set(0,1,0); camera.fov=fov; camera.near=.05; camera.far=400; camera.lookAt(a,b,c); camera.updateProjectionMatrix(); camera.updateMatrixWorld(); U.uSeen.value.z=0; foc.z=0; foc.y=2; if(scene===forest.scene){ sun.target.position.set(a,0,c); sun.position.set(a-24,mix(23,33,G.winter),c+(window.sunz===undefined?12:window.sunz)); sun.target.updateMatrixWorld(); Stamps.flush(); } Post.render(scene,camera,.02); };
      window.run=(n,d=.033)=>{ for(let i=0;i<n;i++) step(d); }; window.go=()=>{ G.mode='title'; begin(); }; window.at=(x,z)=>{K.x=x;K.z=z;K.vx=K.vz=0;K.trail=[];G.snap=1;}; window.trip=t=>{G.mush=Math.round(t*12);G.trip=G.tripT=t;}; window.win=w=>{G.wood=Math.round(w*56);G.deer=Math.round(w*8);G.winter=w;G.pile=G.wood;}; }''')
    for a in sys.argv[4:]:
        n, js = a.split('=', 1); t = time.time()
        try:
            shot = not n.startswith('_') and not n.endswith('!')
            r = pg.evaluate('()=>{const r_=(()=>{' + js + '})();return [r_===undefined?null:r_,' + ('document.getElementById("view").toDataURL("image/jpeg",.9)' if shot else 'null') + ']}'); d = r[1]; r = r[0]
            if n.endswith('!'): pg.screenshot(path=f'{here}/shots/{n[:-1]}.jpg', type='jpeg', quality=88)
            elif not n.startswith('_'):
                import base64; open(f'{here}/shots/{n}.jpg', 'wb').write(base64.b64decode(d.split(',')[1]))
            print('ok', n, round(time.time() - t, 1), 's', '' if r is None else json.dumps(r)[:6000])
        except Exception as e: print('BAD', n, str(e)[:700])
    seen = set()
    for l in logs:
        if 'fonts.g' in l or 'ERR_FAILED' in l or 'GPU stall' in l: continue
        if l[:160] not in seen: seen.add(l[:160]); print(l[:1200])
    b.close()
