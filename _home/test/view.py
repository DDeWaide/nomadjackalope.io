"""python3 view.py NAME WxH[@dpr] stop[,stop...]  -> shots/NAME_stop.png in the current folder. Site served on port 8300."""
import sys, time
from playwright.sync_api import sync_playwright
name,sz,stops=sys.argv[1:4]; dpr=1.0
if '@' in sz: sz,d=sz.split('@'); dpr=float(d)
w,h=map(int,sz.split('x')); touch=w<1100
import os; os.makedirs('shots',exist_ok=True)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox'])
    c=b.new_context(viewport={'width':w,'height':h},device_scale_factor=dpr,has_touch=touch,is_mobile=touch); pg=c.new_page(); logs=[]
    pg.on('console',lambda m:logs.append(m.type+': '+m.text[:600]) if m.type in('error','warning') and 'ReadPixels' not in m.text else None); pg.on('pageerror',lambda e:logs.append('PAGEERROR '+str(e)[:900]))
    pg.goto('http://127.0.0.1:8300/index.html'); pg.wait_for_timeout(2500)
    for s in stops.split(','):
        if s=='end': pg.evaluate('scrollTo({top:document.documentElement.scrollHeight,behavior:"instant"})')
        elif s.startswith('y'): pg.evaluate(f'scrollTo({{top:document.querySelector("#everything").offsetTop+{s[1:]},behavior:"instant"}})')
        else: pg.evaluate(f'(()=>{{const w=document.querySelector("#walk"),st=document.querySelector(".stage"),n=w.querySelectorAll(".stop").length-1;scrollTo({{top:(w.offsetHeight-st.offsetHeight)/n*{s},behavior:"instant"}})}})()')
        pg.wait_for_timeout(1500); pg.screenshot(path=f'shots/{name}_{s}.png')
    print(name,'ok',pg.evaluate('[document.querySelector("#scene").width,document.querySelector("#scene").height,document.documentElement.scrollWidth,innerWidth]')); [print('  ',l) for l in logs[:8]]; b.close()
