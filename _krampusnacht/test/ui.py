import sys; sys.path.insert(0,'/home/claude/krampus/v2/test')
import kn
from kn import *
src=open(ROOT+'/v2/test/kn.py').read()
HARD="""()=>{ // the ways a phone can lose a finger
  const o=[], v=$('view'), mk=(id,x,y,el)=>new Touch({identifier:id,target:el||v,clientX:x,clientY:y}), ev=(t,list,ch)=>(( (ch&&ch[0]&&ch[0].target)||v)).dispatchEvent(new TouchEvent(t,{touches:list,targetTouches:list,changedTouches:ch||list,bubbles:true,cancelable:true})), io=()=>[stick.id,In.x.toFixed(1),In.z.toFixed(1),In.atk].join('/'); reset(); G.mode='play';
  ev('touchstart',[mk(1,80,300)]); ev('touchmove',[mk(1,80,250)]); o.push('hold '+io());
  ev('touchstart',[mk(9,90,300)]); ev('touchmove',[mk(9,130,300)]); o.push('lift never reported, new thumb '+io());
  dispatchEvent(new Event('blur')); o.push('focus lost '+io()); ev('touchmove',[mk(9,140,300)]); ev('touchmove',[mk(9,190,300)]); o.push('same thumb still down '+io());
  const b=$('bAtk'); ev('touchstart',[mk(9,190,300),mk(4,280,380,b)],[mk(4,280,380,b)]); o.push('attack with other thumb '+io()+' '+(K.atk?K.atk.k:'none')); ev('touchmove',[mk(9,190,300)]); o.push('attack lift never reported '+io());
  quality=.7; resize(); o.push('quality change '+io()+' '+$('stick').classList.contains('live')); ev('touchend',[],[mk(9,190,300)]); o.push('all up '+io()+' '+$('stick').classList.contains('live')); return o.join('\\n'); }"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox','--autoplay-policy=user-gesture-required'])
    for touch in (False,True):
        c=b.new_context(viewport={'width':320,'height':420} if touch else {'width':420,'height':280}, has_touch=touch, is_mobile=touch); pg=c.new_page(); logs=[]
        pg.on('console', lambda m: logs.append(m.type+': '+m.text[:600]) if m.type=='error' else None); pg.on('pageerror', lambda e: logs.append('PAGEERROR '+str(e)[:900]))
        pg.route(re.compile('^https://'), lambda r: r.fulfill(path=ROOT+'/node_modules/three/build/three.min.js', content_type='text/javascript') if 'three.min' in r.request.url else r.abort())
        kn.serve(); pg.goto('http://127.0.0.1:8123/index.html'); t=time.time()
        while not pg.evaluate('!!G.ready') and time.time()-t<100: time.sleep(.3)
        print('touch' if touch else 'keys','ready',round(time.time()-t,1),'s', pg.evaluate("[G.mode,$('start').textContent,$('how').textContent,document.activeElement.id].join(' | ')"))
        (pg.tap if touch else pg.click)('#start'); pg.wait_for_timeout(1500)
        print(pg.evaluate("[G.mode,Snd.ctx&&Snd.ctx.state,frames,quality.toFixed(2)].join(' | ')"))
        if touch:
            cd=c.new_cdp_session(pg); z0=pg.evaluate('K.z'); cd.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':80,'y':300,'id':1}]}); cd.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':80,'y':250,'id':1}]}); pg.wait_for_timeout(1500)
            bx=pg.evaluate("(()=>{const r=$('bAtk').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()"); cd.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':80,'y':250,'id':1},{'x':bx[0],'y':bx[1],'id':2}]}); pg.wait_for_timeout(500); print('stick moved',round(z0-pg.evaluate('K.z'),2),'attack',pg.evaluate("K.atk?K.atk.k:'none'"),'stick',pg.evaluate('[In.x.toFixed(2),In.z.toFixed(2)].join()')); cd.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]}); pg.wait_for_timeout(300); print('released',pg.evaluate('[In.x,In.z,In.atk].join()')); print(pg.evaluate(HARD))
        else:
            z0=pg.evaluate('K.z'); pg.keyboard.down('w'); pg.wait_for_timeout(1800); pg.keyboard.up('w'); print('moved',round(z0-pg.evaluate('K.z'),2)); pg.keyboard.press('Space'); pg.wait_for_timeout(200); print('attack',pg.evaluate("K.atk?K.atk.k:'none'")); pg.keyboard.press('p'); print('pause',pg.evaluate("G.mode+' '+$('pause').hidden")); pg.click('#resume'); print('resume',pg.evaluate("G.mode"))
            pk=pg.evaluate("""async()=>{const t0=performance.now();while(!Snd.fire&&performance.now()-t0<20000)await new Promise(r=>setTimeout(r,200));const a=Snd.ctx.createAnalyser();a.fftSize=2048;Snd.out.connect(a);const d=new Float32Array(2048),o={};G.mode='pause';for(const g of [Snd.wind,Snd.fire,Snd.mob,Snd.song])g.gain.value=0;await Snd.ctx.resume();Snd.tick=()=>{};const run=async(n,f)=>{Snd.last={};f();let m=0,e=0,c=0;const t=performance.now();while(performance.now()-t<650){a.getFloatTimeDomainData(d);for(const x of d){m=Math.max(m,Math.abs(x));e+=x*x;c++}await new Promise(r=>setTimeout(r,20));}o[n]=m.toFixed(2)+'/'+Math.sqrt(e/c).toFixed(3);};for(const [k,q] of [['step',{}],['step',{wood:1}],['swing',{}],['lash',{}],['flesh',{}],['rip',{}],['stomp',{}],['growl',{}],['roar',{}],['squeal',{i:0,r:1}],['squeal',{i:3,r:1}],['mmph',{}],['hurt',{}],['door',{}],['bell',{n:1}],['smash',{}]])await run(k+(q.wood?'W':'')+(q.i||''),()=>Snd.play(k,q));for(const f of [false,true])for(const h of ['long','short','die','yell'])await run((f?'F':'M')+h,()=>Snd.cry({f,vox:{i:1,r:1},x:0},h));for(const k of ['calm','fight'])await run('music '+k,()=>{Snd.song.gain.value=.55;Snd['m_calm'].gain.value=k==='calm'?1:0;Snd['m_fight'].gain.value=k==='fight'?1:0;});G.mode='play';return JSON.stringify({loaded:Object.keys(Snd.mus),dur:Snd.buf.duration.toFixed(1),rate:Snd.buf.sampleRate,...o})}"""); print('peaks',pk)
        for kind in ('dawn','mob','win'):
            pg.evaluate("G.mode==='end'?($('again').click()):0"); pg.evaluate(f"finish('{kind}')"); t=time.time()
            while pg.evaluate("$('end').hidden") and time.time()-t<25: pg.wait_for_timeout(300)
            print(kind, pg.evaluate("[$('eTitle').textContent,$('eText').textContent,$('eKids').textContent,$('eFell').textContent,$('eTime').textContent].join(' | ')"))
        (pg.tap if touch else pg.click)('#again'); pg.wait_for_timeout(800); print('again',pg.evaluate("[G.mode,G.hp,G.kids,G.t.toFixed(1),$('end').hidden].join(' | ')"))
        print('errors:',[l for l in logs if 'ERR_FAILED' not in l]); c.close()
    b.close()
