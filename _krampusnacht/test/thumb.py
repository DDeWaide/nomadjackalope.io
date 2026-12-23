# plays the live page (its own loop, sound on) with real touch events, and watches for moments when the stick is held but Krampus stands still
import sys, math; sys.path.insert(0,'/home/claude/krampus/v2/test')
import kn; from kn import *
SEC=float(sys.argv[1]) if len(sys.argv)>1 else 90
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox','--autoplay-policy=user-gesture-required'])
    c=b.new_context(viewport={'width':300,'height':520}, has_touch=True, is_mobile=True); pg=c.new_page(); logs=[]
    pg.on('console', lambda m: logs.append(m.type+': '+m.text[:600]) if m.type=='error' else None); pg.on('pageerror', lambda e: logs.append('PAGEERROR '+str(e)[:300]+' | '+str(getattr(e,'stack',''))[:700]))
    pg.route(re.compile('^https://'), lambda r: r.fulfill(path=ROOT+'/node_modules/three/build/three.min.js', content_type='text/javascript') if 'three.min' in r.request.url else r.abort())
    kn.serve(); pg.goto('http://127.0.0.1:8123/index.html'); t=time.time()
    while not pg.evaluate('typeof G!=="undefined"&&!!G.ready') and time.time()-t<60: time.sleep(.3)
    pg.tap('#start'); cd=c.new_cdp_session(pg); time.sleep(.5); pg.evaluate("""window.EV=[]; for(const t of ['pointerdown','pointerup','pointercancel','touchcancel','blur','resize','lostpointercapture']) addEventListener(t,e=>{EV.push([t,e.pointerId,e.target&&(e.target.id||e.target.tagName||'win'),+G.t.toFixed(2),stick.id]); if(EV.length>60)EV.shift()},true)""")
    T=lambda typ,pts: cd.send('Input.dispatchTouchEvent',{'type':typ,'touchPoints':pts})
    bx=pg.evaluate("(()=>{const r=$('bAtk').getBoundingClientRect(),q=$('bGrab').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2,q.x+q.width/2,q.y+q.height/2]})()")
    AIM="""(()=>{ let tx,tz; if(G.room){const k=G.room.kids.filter(k=>k.st!=='gone'&&k.st!=='grab').sort((a,b)=>Math.hypot(a.x-K.x,a.z-K.z)-Math.hypot(b.x-K.x,b.z-K.z))[0]; if(k){tx=k.x;tz=k.z}else{tx=0;tz=8;if(Math.abs(K.x)>1&&K.z>3.6)tz=3.8}} else {let b=1e9;for(const h of village.houses)if(!h.cleared){const d=Math.hypot(h.at[0]-K.x,h.at[1]-K.z);if(d<b){b=d;tx=h.at[0];tz=h.at[1]}}} return {x:tx-K.x,z:tz-K.z,kx:K.x,kz:K.z,mode:G.mode,room:G.room?G.room.idx:-1,atk:K.atk?K.atk.k+' '+K.atk.t.toFixed(2):'',fade:!!G.fade,kids:G.kids,hp:Math.round(G.hp),ix:In.x,iz:In.z,id:stick.id,foe:near(3.2).length,grab:!!reachable(),t:G.t,q:quality,fr:frames,scale:G.scale}})()"""
    X,Y=80,380; T('touchStart',[{'x':X,'y':Y,'id':1}]); still=0; t0=time.time(); last=None; n=0; turn=0
    while time.time()-t0<SEC:
        s=pg.evaluate(AIM); n+=1
        if s['mode']!='play': print('mode',s['mode'],s); break
        a=math.atan2(s['x'],s['z'])+(1.3 if turn>0 else 0); turn-=1; px,py=X+46*math.sin(a),Y+46*math.cos(a); pts=[{'x':px,'y':py,'id':1}]; T('touchMove',pts)
        if s['foe'] and n%2==0: T('touchStart',pts+[{'x':bx[0],'y':bx[1],'id':2}]); T('touchMove',pts)
        elif s['grab']: T('touchStart',pts+[{'x':bx[2],'y':bx[3],'id':3}]); T('touchMove',pts)
        if last and not s['atk'] and not s['fade'] and s['t']-last['t']>.02 and math.hypot(s['kx']-last['kx'],s['kz']-last['kz'])<.02:
            still+=1
            if still==6: turn=5
            if still in(8,25): print(pg.evaluate('JSON.stringify(EV.slice(-10))')); print('STUCK',{k:(round(v,2) if isinstance(v,float) else v) for k,v in s.items()})
        elif last and math.hypot(s['kx']-last['kx'],s['kz']-last['kz'])>.02: still=0
        if n%40==0: print(round(s['t'],1),'room',s['room'],'kids',s['kids'],'hp',s['hp'],'stick',s['id'],round(s['ix'],2),round(s['iz'],2),'q',round(s['q'],2),s['atk'])
        last=s; time.sleep(.09)
        if logs and len(logs)>3: break
    print('errors',logs[:5],'faults',pg.evaluate('G.faults||0'),'kids',pg.evaluate('G.kids')); b.close()
