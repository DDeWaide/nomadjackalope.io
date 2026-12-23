import time, sys, glob, threading, functools, http.server, socketserver
from playwright.sync_api import sync_playwright
here='/home/claude/flieg'; lib=open(here+'/lib/three.min.js').read()
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
srv=socketserver.ThreadingTCPServer(('127.0.0.1',0),functools.partial(Q,directory=here)); srv.daemon_threads=True; threading.Thread(target=srv.serve_forever,daemon=True).start(); URL='http://127.0.0.1:%d/'%srv.server_address[1]
def run(phone):
    with sync_playwright() as p:
        b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=user-gesture-required'])
        c=b.new_context(viewport={'width':300,'height':520} if phone else {'width':420,'height':260},has_touch=phone,is_mobile=phone); pg=c.new_page(); errs=[]
        pg.on('pageerror',lambda e:errs.append(str(e)[:300])); pg.on('console',lambda m:errs.append(m.text[:300]) if m.type=='error' and 'ERR_FAILED' not in m.text else None)
        pg.route('**/*',lambda r:r.fulfill(body=lib,content_type='application/javascript') if 'three' in r.request.url and 'http' in r.request.url[:4] and 'jsdelivr' in r.request.url else (r.continue_() if r.request.url.startswith(URL) or r.request.url[:4]=='data' else r.abort()))
        pg.goto(URL+'index.html'); pg.wait_for_function('typeof G!=="undefined"&&G.ok',timeout=150000); g=lambda e:pg.evaluate(e); say=lambda *a:print(*a,flush=True)
        g('Post.aoOn=false;quality=.4;resize()'); say('PHONE' if phone else 'DESK',g('G.mode'),'|',g('$("how").textContent'))
        scr=lambda q:g(f'(()=>{{const q={q};_v.set(q.x,(q.y||0)+(q.h||1),q.z).project(camera);return [(_v.x*.5+.5)*vw,(-_v.y*.5+.5)*vh]}})()')
        T0='forest.trees.filter(t=>!t.st).sort((a,b)=>Math.hypot(a.x-K.x,a.z-K.z)-Math.hypot(b.x-K.x,b.z-K.z)).find(t=>{_v.set(t.x,t.y+1,t.z).project(camera);return Math.abs(_v.x)<.8&&_v.y<.5&&_v.y>-.4})'
        def wait(e,t=40):
            t0=time.time()
            while time.time()-t0<t:
                if g(e): return round(time.time()-t0,1)
                time.sleep(.3)
            return 'TIMEOUT'
        if phone:
            pg.tap('#start'); time.sleep(2); say('mode',g('G.mode'),'audio',g('Snd.ctx.state')); say('sounds loaded',wait('Snd.buf.sfx&&Snd.buf.voice&&Snd.buf.m0&&!!Snd.beds.fire',30),g('Object.keys(Snd.buf).map(k=>k+":"+(Snd.buf[k]?Snd.buf[k].duration.toFixed(1):0))'))
            cd=c.new_cdp_session(pg); T=lambda t,pts:cd.send('Input.dispatchTouchEvent',{'type':t,'touchPoints':pts}); p0=g('[K.x,K.z]')
            T('touchStart',[{'x':60,'y':330,'id':1}]); T('touchMove',[{'x':75,'y':325,'id':1}]); T('touchMove',[{'x':122,'y':310,'id':1}]); time.sleep(4); say('drag walks',p0,g('[K.x,K.z,In.x,In.z]')); T('touchMove',[{'x':82,'y':326,'id':1}]); time.sleep(3); say('creep',g('K.creep')); T('touchEnd',[]); time.sleep(.5); say('stopped',g('[In.x,In.z]'))
            g('(()=>{K.x=12;K.z=6;K.vx=K.vz=0;G.snap=1})()'); time.sleep(3); q=scr(T0); say('tap a tree at',[round(v) for v in q],); pg.touchscreen.tap(*q); time.sleep(.6); say('sent to',g('In.go&&In.go.k')); say('felled after',wait('forest.trees.some(t=>t.st)',60),'chain',g('G.chain'))
            g('(()=>{sprout(K.x+1.6,K.z+1.2);})()'); time.sleep(3); q=scr('shrooms.find(s=>s.st==="up")'); m0=g('G.mush'); pg.touchscreen.tap(*q); say('tap a mushroom:',wait(f'G.mush>{m0}',40)); 
            g('(()=>{const t=forest.trees.filter(t=>!t.st)[3];K.x=t.x;K.z=t.z+1.35;K.vx=K.vz=0;G.snap=1;In.go=null})()'); time.sleep(2); bb=pg.locator('#bAct').bounding_box(); say('button says',g('$("actL").textContent')); T('touchStart',[{'x':bb['x']+40,'y':bb['y']+40,'id':2}]); time.sleep(4); T('touchEnd',[]); say('button chops: hp',g('forest.trees.map(t=>t.hp).filter(h=>h<5)'))
            H='(()=>{for(const s of shrooms){s.st="off";s.mesh.visible=false}const gr=groups[1];gr.d.forEach((d,i)=>{d.st="graze";d.x=gr.x+i*1.6;d.z=gr.z});K.x=gr.x;K.z=gr.z+(gr.z>0?-8.5:8.5);K.vx=K.vz=0;K.act=null;In.go=null;gr.st="graze";gr.t=60;gr.up=0;gr.notice=0;G.snap=1;window.gr_=gr;})()'
            g(H); time.sleep(2.5); say('near a herd the button says',g('$("actL").textContent'),'dist',g('gr_.near.toFixed(1)')); bb=pg.locator('#bAct').bounding_box(); T('touchStart',[{'x':bb['x']+40,'y':bb['y']+40,'id':3}]); time.sleep(5); say('holding: creeping',g('[K.creep.toFixed(2),gr_.near.toFixed(1),In.go&&In.go.k,Snd.beds.sneak.gain.value.toFixed(2)]')); g('gr_.st="look",gr_.t=30,0'); T('touchEnd',[]); time.sleep(2); say('let go, heads up: still there?',g('[gr_.st,gr_.notice.toFixed(2),$("actL").textContent,Math.hypot(K.vx,K.vz).toFixed(2)]')); g('gr_.st="graze",gr_.t=60,0'); time.sleep(1); T('touchStart',[{'x':bb['x']+40,'y':bb['y']+40,'id':4}]); say('roped by holding on:',wait('K.lead.length>0',40)); T('touchEnd',[]); time.sleep(.5); say('the others',g('gr_.d.map(d=>d.st)')); g('gr_.st="graze",gr_.t=90,0'); T('touchStart',[{'x':bb['x']+40,'y':bb['y']+40,'id':5}]); say('all three by holding on:',wait('K.lead.length>=3',50),g('gr_.d.map(d=>d.st)')); T('touchEnd',[])
            pg.tap('#bPause'); time.sleep(.5); say('pause',g('G.mode')); pg.tap('#pause [data-gentle]'); say('gentle',g('G.gentle')); pg.tap('#resume'); time.sleep(1); say('resume',g('G.mode')); pg.tap('#bSnd'); say('sound off',g('Snd.on')); pg.tap('#bSnd')
        else:
            pg.click('#start'); time.sleep(2); say('mode',g('G.mode')); wait('Snd.buf.voice',30); p0=g('[K.x,K.z]'); pg.mouse.move(120,60); pg.mouse.down(); time.sleep(4); say('hold walks',p0,g('[K.x,K.z,In.to]')); pg.mouse.up(); time.sleep(.3); say('released',g('In.to'))
            g('(()=>{K.x=12;K.z=6;K.vx=K.vz=0;G.snap=1;In.go=null})()'); time.sleep(3); q=scr(T0); pg.mouse.click(*q); time.sleep(.5); say('click sends to',g('In.go&&In.go.k'),'felled',wait('forest.trees.some(t=>t.st)',60)); 
            g('(()=>{const t=forest.trees.filter(t=>!t.st)[3];K.x=t.x;K.z=t.z+1.35;K.vx=K.vz=0;G.snap=1;In.go=null})()'); time.sleep(2); pg.mouse.move(210,60); pg.mouse.down(button='right'); time.sleep(3); pg.mouse.up(button='right'); say('right button chops',g('forest.trees.map(t=>t.hp).filter(h=>h<5)'))
            g('(()=>{for(const s of shrooms){s.st="off";s.mesh.visible=false}const gr=groups[1];gr.d.forEach((d,i)=>{d.st="graze";d.x=gr.x+i*1.6;d.z=gr.z});K.x=gr.x;K.z=gr.z+8.5;K.vx=K.vz=0;K.act=null;In.go=null;gr.st="graze";gr.t=60;gr.up=0;gr.notice=0;G.snap=1;window.gr_=gr;})()'); time.sleep(2.5); q=scr('gr_.d[0]'); pg.mouse.move(*q); pg.mouse.down(); time.sleep(4); say('mouse held near a herd creeps',g('[K.creep.toFixed(2),gr_.near.toFixed(1),gr_.st]')); pg.mouse.up(); time.sleep(.5)
            p0=g('[K.x,K.z]'); pg.keyboard.down('d'); time.sleep(3); pg.keyboard.up('d'); say('keys',p0,g('[K.x,K.z]')); pg.keyboard.press('Escape'); time.sleep(.4); say('pause',g('G.mode')); pg.keyboard.press('Escape')
            g('(()=>{G.wood=30;G.pile=22;G.sled=true;G.mush=5;G.toys=2;G.t=90;save()})()'); pg.reload(); pg.wait_for_function('typeof G!=="undefined"&&G.ok',timeout=150000); say('after reload:',g('$("start").lastElementChild.textContent')); pg.click('#start'); time.sleep(1.5); say('restored',g('[G.wood,G.mush,G.toys,G.sled,goal()]'))
            g(open(here+'/test/fl.js').read()+';launch();run_=1' if False else '0'); g("(()=>{for(let i=0;i<8;i++){const d=DEER.list[i];d.st='rail';d.slot=i;d.x=RAIL.x-1.25;d.z=RAIL.z-3.9+i*1.1;}G.deer=8;G.wood=56;G.parked=true;G.ready=1;K.x=STOCKS.x-2;K.z=STOCKS.z+1;for(let i=0;i<5;i++)step(.03);launch();for(let i=0;i<330;i++)step(.033);})()"); time.sleep(1); say('flight',g('G.mode')); pg.mouse.move(400,120); time.sleep(3); a=g('F.lat'); pg.mouse.move(20,120); time.sleep(4); say('follows the pointer: right',round(a,1),'left',round(g('F.lat'),1)); n=g('F.gifts.length+F.missed+F.streak'); pg.mouse.click(60,120); time.sleep(.5); say('click drops',n,g('F.gifts.length+F.missed+F.streak'),'cue',g('Snd.cur'))
        say('ERRORS',errs); b.close()
run(True); run(False)
