"""A held page of the host with Krampusnacht loaded. from lab import *; with Lab() as L: L.js('..'); L.snap('name', eye=(x,y,z), at=(x,y,z), fov=50)"""
import sys, time, base64, json
sys.path.insert(0,'/home/claude/work-kn/dev')
from playwright.sync_api import sync_playwright
ARGS=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox','--mute-audio','--disable-background-networking','--disable-component-update','--disable-sync','--no-first-run']
SH='/home/claude/work-kn/shots/'
class Lab:
    def __init__(s,w=1200,h=800,q='mid',extra='&room=0',start=True,url='http://127.0.0.1:8432/vr/index.html'): s.w,s.h,s.q,s.extra,s.start,s.url=w,h,q,extra,start,url
    def __enter__(s):
        s.pw=sync_playwright().start(); s.b=s.pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=ARGS); s.pg=s.b.new_context(viewport={'width':s.w,'height':s.h}).new_page(); s.logs=[]; pg=s.pg
        pg.on('console', lambda m: s.logs.append(m.type+': '+m.text[:2500]) if m.type in('error','warning','log') and not any(k in m.text for k in('GPU stall','deprecated with','ReadPixels','AudioContext','Failed to load resource')) else None); pg.on('pageerror', lambda e: s.logs.append('PAGEERROR '+str(e)[:2500]))
        t=time.time(); pg.goto(f'{s.url}?hold=1&shots=1&q={s.q}{s.extra}'); pg.set_default_timeout(280000); pg.wait_for_function('window.VR && VR.ready',timeout=90000)
        r=pg.evaluate("""async()=>{ VR.hold=true; try{ const g=await VR.load('kn'); window.A=g; window.ev=g.test.eval; return 'ok'; }catch(e){ return 'ERR '+e.stack } }"""); print('load',r,round(time.time()-t,1),'s')
        if s.start and r=='ok': s.pg.evaluate("""()=>{ VR.cur=A; VR.stage=true; VR.fade=1; try{ opening.t=opening.want=1; Rm.sky.forEach(m=>{ m.material=A.sky()||m.material; }); }catch(e){ console.warn('flow '+e) } A.start(true); VR.mode='play'; window.S=(n,d=1/45)=>{ for(let i=0;i<n;i++) A.step(d); }; window.INFO=()=>({calls:VR.renderer.info.render.calls,tris:VR.renderer.info.render.triangles,shadow:VR.shadowInfo,world:[A.VkWorld.draws,A.VkWorld.tris],prog:VR.renderer.info.programs.length}); S(12); try{ ui.say.mesh.visible=false; }catch(e){} }""")
        return s
    def js(s,c): return s.pg.evaluate('()=>{ '+c+' }')
    def snap(s,name,js='',eye=(0,.62,.92),at=(0,.04,0),fov=50,ticks=1,ui=False):
        t=time.time(); r=s.pg.evaluate("""([js,e,a,f,n,u])=>{ if(js) (0,eval)(js); Object.assign(flatHead,{up:0,x:e[0],y:e[1],z:e[2],tx:a[0],ty:a[1],tz:a[2],fov:f}); let r; for(let i=0;i<n;i++){ VR.tick(1e-4); } if(!u){ try{ for(const k of ['say','menu','stats']) ui[k].a=0; }catch(e){} } r=INFO(); return r; }""",[js,list(eye),list(at),fov,ticks,ui])
        d=s.pg.evaluate('document.getElementById("c").toDataURL("image/png")'); open(SH+name+'.png','wb').write(base64.b64decode(d.split(',')[1])); print(name,json.dumps(r),round(time.time()-t,1),'s'); return r
    def __exit__(s,*a):
        seen=set()
        for l in s.logs:
            if l not in seen: seen.add(l); print('  ',l[:1600])
            if len(seen)>12: break
        s.b.close(); s.pw.stop()
