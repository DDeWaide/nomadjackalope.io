"""Makes the share picture, the band on top of the reading pages, and the icons. First: python3 _home/build.py --copy /tmp/nj --open, then python3 -m http.server 8300 -d /tmp/nj
   python3 pictures.py PATH_TO_APP_FACTORY"""
import base64, cv2, numpy as np, sys
from playwright.sync_api import sync_playwright
import os; HERE=os.path.dirname(os.path.abspath(__file__)); H=HERE+'/../../home/'; ART=sys.argv[1].rstrip('/')+'/active/emojitap/app/assets/images/splash.png'
GRAB='''(o)=>new Promise(r=>requestAnimationFrame(()=>{const c=document.querySelector('#scene');NJ.paint(o.t);const d=document.createElement('canvas');d.width=c.width;d.height=c.height;d.getContext('2d').drawImage(c,0,0);r(d.toDataURL('image/png'))}))'''
def png(u): return cv2.imdecode(np.frombuffer(base64.b64decode(u.split(',')[1]),np.uint8),1)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox'])
    pg=b.new_page(viewport={'width':1200,'height':630}); pg.goto('http://127.0.0.1:8300/index.html'); pg.add_style_tag(content='.trail,.stop div,.skip{display:none!important}.walking .stop{display:block!important}.walking .stop h1,.walking .logo{width:660px!important;margin:0 auto}.walking .words{padding:6px 0 26px!important}.poke{display:none!important}'); pg.wait_for_timeout(4200); pg.screenshot(path=H+'og.png')
    pg=b.new_page(viewport={'width':2400,'height':900}); pg.goto('http://127.0.0.1:8300/index.html'); pg.wait_for_timeout(2500); pg.evaluate("NJ.World.list=NJ.World.list.filter(o=>!['signpost','skull'].includes(o.n))"); a=png(pg.evaluate(GRAB,dict(t=3))); path=pg.evaluate('NJ.World.path'); s=a[path-108:path+14,40:760]; cv2.imwrite(H+'strip.png',s,[cv2.IMWRITE_PNG_COMPRESSION,9]); print('strip',s.shape); b.close()
im=cv2.imread(ART); c=im[640:1340,420:1120]; cv2.imwrite(H+'apple-touch-icon.png',cv2.resize(c,(180,180),interpolation=cv2.INTER_AREA))
sys.path.insert(0,HERE+'/jack'); from sprites import ICONS,IL,bake
k=bake(ICONS['start'],IL); k=cv2.resize(k,(64,64),interpolation=cv2.INTER_NEAREST); cv2.imwrite(H+'icon.png',k)
[print(f,os.path.getsize(H+f)//1024,'KB') for f in ('og.png','strip.png','apple-touch-icon.png','icon.png')]
