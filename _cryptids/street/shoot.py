import sys, json, threading, http.server, functools, base64, time, cv2, numpy as np
from playwright.sync_api import sync_playwright
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory='./')); threading.Thread(target=srv.serve_forever,daemon=True).start()
def shoot(jobs):
    with sync_playwright() as p:
        b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
        for name,o in jobs:
            pg=b.new_page(viewport={'width':o['w'],'height':o['h']}); errs=[]
            pg.on('console',lambda m:errs.append(m.text) if m.type in('error','warning') else None); pg.on('pageerror',lambda e:errs.append(str(e)))
            t=time.time(); pg.goto(f'http://127.0.0.1:{srv.server_port}/page.html'); 
            try: pg.wait_for_function('window.ready===true',timeout=20000); print('page ready',round(time.time()-t,1),flush=True)
            except Exception: print('not ready',errs[:5]); continue
            pg.evaluate('o=>{window.res=null;window.build(o).then(r=>window.res=r,e=>window.res={err:String(e.stack||e)})}',o); pg.wait_for_function('window.res',timeout=150000); r=pg.evaluate('window.res'); print('built',round(time.time()-t,1),flush=True); u=pg.evaluate("()=>document.querySelector('canvas').toDataURL('image/png')")
            im=cv2.imdecode(np.frombuffer(base64.b64decode(u.split(',')[1]),np.uint8),1); cv2.imwrite(f'out_{name}_full.png',im,[cv2.IMWRITE_PNG_COMPRESSION,1]); cv2.imwrite(f'out_{name}.jpg',cv2.resize(im,(1024,768),interpolation=cv2.INTER_AREA),[cv2.IMWRITE_JPEG_QUALITY,90])
            print(name,round(time.time()-t,1),'s',json.dumps(r),[e for e in errs if 'GPU stall' not in e][:4]); pg.close()
        b.close()
if __name__=='__main__': shoot(json.load(open(sys.argv[1])))
