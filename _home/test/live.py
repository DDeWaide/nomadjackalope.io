"""The daily pDoom reading, with pretend answers: same day, a new day (blue cards), a broken answer, and a broken answer a week after the build"""
import json, cv2, numpy as np
from playwright.sync_api import sync_playwright
import os, tempfile; TMP=tempfile.mkdtemp(); SITE=os.path.abspath(os.path.dirname(os.path.abspath(__file__))+'/../..'); D0=json.load(open(SITE+'/_home/reading.json')); real={'date':D0['date'],'doom':{'percentage':float(D0['doom'])},'dawn':{'percentage':float(D0['dawn'])}}; H={'Access-Control-Allow-Origin':'*'}
def run(p,name,body,status=200,card=None,later=0):
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox'])
    c=b.new_context(viewport={'width':820,'height':1106}); c.add_init_script(f'(()=>{{const n=Date.now;Date.now=()=>n()+{later}*864e5}})()') if later else None; pg=c.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e))); asked=[]
    def api(r):
        u=r.request.url; asked.append(u.split('/pdoom-data/')[1])
        if u.endswith('today.json'): r.fulfill(status=status,headers=H,content_type='application/json',body=body)
        else: r.fulfill(status=200,headers=H,content_type='image/png',body=open(card,'rb').read())
    pg.route('https://ddewaide.github.io/**',api); pg.goto('http://127.0.0.1:8300/index.html#pdoom'); pg.wait_for_timeout(3500)
    print(name,'| words:',pg.evaluate("document.querySelector('.stop.on p').textContent.trim().slice(-42)"),'| asked for:',asked,'| errors:',errs); pg.screenshot(path=f'{TMP}/{name}.png'); b.close()
with sync_playwright() as p:
    run(p,'same-day',json.dumps(real))
    d=json.loads(json.dumps(real)); d['date']='2099-01-01'; d['doom']['percentage']=41.25; d['dawn']['percentage']=58.75
    blue=np.zeros((1536,1024,3),np.uint8); blue[...]=(200,90,20); cv2.imwrite(TMP+'/blue.png',blue); run(p,'next-day',json.dumps(d),card=TMP+'/blue.png')
    run(p,'broken','<html>not json</html>'); run(p,'week-later-broken','<html>not json</html>',later=7); run(p,'missing','{}',404); print('pictures in',TMP)
