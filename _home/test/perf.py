"""How long the script takes per frame while scrolling, and how many things it draws. Site served on port 8300."""
import sys
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox'])
    for w,h,d in ((390,664,3),(820,1106,2),(1440,900,1),(1920,1000,1)):
        c=b.new_context(viewport={'width':w,'height':h},device_scale_factor=d); pg=c.new_page()
        pg.add_init_script("""(()=>{const o=HTMLCanvasElement.prototype.getContext;window.__n=0;HTMLCanvasElement.prototype.getContext=function(...a){const g=o.apply(this,a);if(g&&a[0]==='webgl'&&!g.__w){g.__w=1;for(const k of ['drawArrays'])((f)=>{g[k]=function(...z){window.__n++;}})(g[k]);}return g;};const r=requestAnimationFrame;window.__t=[];window.requestAnimationFrame=f=>r(t=>{const a=performance.now();f(t);window.__t.push(performance.now()-a);});})()""")
        pg.goto('http://127.0.0.1:8300/index.html'); pg.wait_for_timeout(1500)
        r=pg.evaluate("""async()=>{const w=document.querySelector('#walk'),n=(w.offsetHeight-innerHeight);window.__t=[];window.__n=0;const t0=performance.now();for(let i=0;i<=160;i++){scrollTo({top:n*i/160,behavior:'instant'});await new Promise(r=>setTimeout(r,16));}const a=window.__t.slice().sort((x,y)=>x-y);return {frames:a.length,avg:a.reduce((x,y)=>x+y,0)/a.length,p95:a[Math.floor(a.length*.95)],max:a[a.length-1],draws:window.__n/a.length}}""")
        print(w,h,{k:round(v,2) for k,v in r.items()}); c.close()
    b.close()
