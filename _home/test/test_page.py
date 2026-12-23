"""Checks the built page in headless Chrome. Usage: python3 test_page.py [URL]   (default: port 8300, for example from: python3 -m http.server 8300 -d SITE_FOLDER)"""
import sys, re
from playwright.sync_api import sync_playwright
U=sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:8300/index.html'; bad=[]
def ok(c,m): print(('  ok    ' if c else '  FAIL  ')+m); (None if c else bad.append(m))
STOP='(()=>{const w=document.querySelector("#walk"),s=document.querySelector(".stage");return (scrollY-w.offsetTop)/((w.offsetHeight-s.offsetHeight)/(w.querySelectorAll(".stop").length-1))})()'
ON='[...document.querySelectorAll(".stop")].findIndex(e=>e.classList.contains("on"))'
def nr(pg,i): return pg.evaluate('i=>[...document.querySelectorAll(".mark")].findIndex(e=>e.id===i)',i)
def noise(l): return [x for x in l if 'ReadPixels' not in x and 'ERR_TUNNEL' not in x and 'net::' not in x and '404' not in x and 'GPU stall' not in x]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox'])
    def page(w=1280,h=800,hash='',init=None,**k):
        c=b.new_context(viewport={'width':w,'height':h},**k); pg=c.new_page(); pg.logs=[]
        pg.on('console',lambda m:pg.logs.append(m.text) if m.type in('error','warning') else None); pg.on('pageerror',lambda e:pg.logs.append('PAGEERROR '+str(e)))
        if init: pg.add_init_script(init)
        pg.goto(U+hash); pg.wait_for_timeout(1600); return pg
    print('Links and movement'); pg=page()
    ok(pg.title().startswith('NomadJackalope'),'title'); ok(pg.evaluate(ON)==0,'starts at the start')
    pg.click('.trail a[href="#pdoom"]'); pg.wait_for_timeout(1800); n=nr(pg,'pdoom'); ok(abs(pg.evaluate(STOP)-n)<.03 and pg.evaluate(ON)==n,'trail icon goes to its stop')
    pg.keyboard.press('ArrowRight'); pg.wait_for_timeout(1500); ok(pg.evaluate(ON)==n+1,'right arrow walks on'); pg.keyboard.press('ArrowLeft'); pg.wait_for_timeout(1500); ok(pg.evaluate(ON)==n,'left arrow walks back')
    pg.evaluate('document.querySelector("[data-stat=watch-narrowing]").focus()'); pg.wait_for_timeout(1800); ok(pg.evaluate(ON)==nr(pg,'the-narrowing'),'tabbing to a hidden link walks to it')
    pg.click('.trail a[href="#camp"]'); pg.wait_for_timeout(1800); pg.click('.stop.on a[href="#everything"]'); pg.wait_for_timeout(1500); ok(abs(pg.evaluate('document.querySelector("#everything").getBoundingClientRect().top'))<4,'See everything goes to the list')
    t=pg.evaluate('[...document.querySelectorAll(".stop")].map((s,i)=>{const a=document.querySelectorAll(".trail a")[i],m=document.querySelectorAll(".mark")[i];return !!a&&!!m&&a.hash==="#"+m.id&&(i?a.getAttribute("aria-label")===s.querySelector("h2").textContent:true)})'); ok(all(t) and pg.evaluate('document.querySelectorAll(".trail a").length')==len(t),f'one mark on the trail for each of the {len(t)} stops, with its name')
    pg.evaluate('scrollTo({top:0,behavior:"instant"})'); pg.wait_for_timeout(700); y0=pg.evaluate('document.querySelector(".poke").style.transform'); pg.click('.poke'); pg.wait_for_timeout(140); y1=pg.evaluate('document.querySelector(".poke").style.transform'); ok(y0!=y1,'he hops when tapped')
    dead=pg.evaluate('[...document.querySelectorAll("a[href^=\'#\']")].map(a=>a.getAttribute("href").slice(1)).filter(i=>!document.getElementById(i))'); ok(not dead,'every # link has a target '+str(dead)); dup=pg.evaluate('(()=>{const s={};document.querySelectorAll("[id]").forEach(e=>s[e.id]=(s[e.id]||0)+1);return Object.keys(s).filter(k=>s[k]>1)})()'); ok(not dup,'no repeated ids '+str(dup))
    ok(not noise(pg.logs),'no errors '+str(noise(pg.logs)[:3])); pg.context.close()
    pg=page(hash='#the-narrowing'); ok(pg.evaluate(ON)==nr(pg,'the-narrowing'),'a link to one stop opens there'); pg.context.close()
    print('Shapes and sizes')
    for w,h in ((320,520),(360,600),(390,664),(430,740),(744,1000),(820,1106),(1024,700),(1180,740),(844,340),(1366,640),(1920,970),(2560,1300)):
        pg=page(w,h); o=pg.evaluate('document.documentElement.scrollWidth-innerWidth'); r=pg.evaluate('''(()=>{const st=document.querySelector('.stage').getBoundingClientRect(),W=document.querySelector('.words').getBoundingClientRect(),t=document.querySelector('.trail').getBoundingClientRect(),bad=[];document.querySelectorAll('.stop').forEach((s,i)=>{const r=s.getBoundingClientRect(),q=s.querySelector('.go')||s;const e=q.getBoundingClientRect();if(r.bottom>t.top+2)bad.push(i+':'+Math.round(r.bottom-t.top));s.querySelectorAll('h1,h2,p,a').forEach(x=>{const k=x.getBoundingClientRect();if(k.right>innerWidth+1)bad.push(i+' wide')})});return {bad,scene:Math.round(W.top-st.top),h:innerHeight}})()''')
        ok(o<=0 and not r['bad'] and r['scene']>=min(190,h*.42),f'{w}x{h}: scene {r["scene"]}px of {h}, overflow {o}, clashes {r["bad"]}'); pg.context.close()
    pg=page(390,664); pg.evaluate('scrollTo({top:2600,behavior:"instant"})'); pg.wait_for_timeout(500); pg.set_viewport_size({'width':844,'height':340}); pg.wait_for_timeout(900); ok(pg.evaluate('document.querySelector("#scene").clientWidth>=innerWidth') and not noise(pg.logs),'turning the phone redraws the scene'); 
    print('Hard cases'); pg.evaluate('(()=>{const e=document.querySelector("#scene").getContext("webgl").getExtension("WEBGL_lose_context");window.__e=e;e.loseContext();setTimeout(()=>e.restoreContext(),300)})()'); pg.wait_for_timeout(1500)
    import cv2, numpy as np; px=float(cv2.imdecode(np.frombuffer(pg.screenshot(clip={'x':0,'y':0,'width':844,'height':150}),np.uint8),1).mean()); ok(px>40,'the picture comes back after the graphics chip was taken away (%.1f)'%px); ok(not [l for l in noise(pg.logs) if 'PAGEERROR' in l],'no errors after that'); pg.context.close()
    pg=page(reduced_motion='reduce'); pg.evaluate('(()=>{const w=document.querySelector("#walk"),s=document.querySelector(".stage");scrollTo({top:(w.offsetHeight-s.offsetHeight)/(w.querySelectorAll(".stop").length-1)*4.2})})()'); pg.wait_for_timeout(500); ok(pg.evaluate(ON)==4,'reduced motion: stops still change'); pg.screenshot(path='shots/t_reduced.png'); pg.context.close()
    pg=page(init='HTMLCanvasElement.prototype.getContext=()=>null'); ok(not pg.evaluate('document.documentElement.classList.contains("walking")') and pg.evaluate('getComputedStyle(document.querySelectorAll(".stop")[5]).opacity')=='1','no graphics: the stops become a list'); pg.screenshot(path='shots/t_nogl.png'); pg.context.close()
    c=b.new_context(viewport={'width':1000,'height':900},java_script_enabled=False); pg=c.new_page(); pg.goto(U); pg.wait_for_timeout(600); ok(pg.locator('.stop h2').nth(3).is_visible(),'no script: the stops are a list'); pg.screenshot(path='shots/t_nojs.png'); c.close(); b.close()
print('\n'+('ALL GOOD' if not bad else f'{len(bad)} PROBLEMS: '+'; '.join(bad))); sys.exit(bool(bad))
