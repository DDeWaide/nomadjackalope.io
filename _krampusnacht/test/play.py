# plays the live page (its own loop, sound on) and watches for held-but-not-moving. usage: play.py touch|mouse SECONDS
import sys; sys.path.insert(0,'/home/claude/krampus/v2/test')
import kn; from kn import *
MODE=sys.argv[1]; SEC=float(sys.argv[2])
BOT="""()=>{ window.RR={still:0,worst:0,log:[],held:0,moved:0}; const v=$('view'),T0=performance.now(); let n=0,px=0,pz=0,pt=0,turn=0,fid=1,down=false; const fing={}; const send=(type,ch)=>{const l=Object.values(fing); (ch.target||v).dispatchEvent(new TouchEvent(type,{touches:l,targetTouches:l,changedTouches:[ch],bubbles:true,cancelable:true}))}; const mk=(id,x,y,t)=>new Touch({identifier:id,target:t||v,clientX:x,clientY:y}); const mev=(type,x,y,b=0)=>v.dispatchEvent(new PointerEvent(type,{pointerType:'mouse',pointerId:999,clientX:x,clientY:y,button:type==='pointermove'?-1:b,bubbles:true,cancelable:true}));
 const goal=()=>{ if(G.room){const k=G.room.kids.filter(k=>k.st!=='gone'&&k.st!=='grab').sort((a,b)=>Math.hypot(a.x-K.x,a.z-K.z)-Math.hypot(b.x-K.x,b.z-K.z))[0]; if(k)return [k.x,k.z]; return Math.abs(K.x)>1&&K.z>3.6?[0,3.8]:[0,9]; } let b=1e9,o=[0,0]; for(const h of village.houses)if(!h.cleared){const d=Math.hypot(h.at[0]-K.x,h.at[1]-K.z);if(d<b){b=d;o=[h.at[0],h.at[1]]}} return o; };
 window.IV=setInterval(()=>{ if(G.mode!=='play')return; n++; const g=goal(); let a=Math.atan2(g[0]-K.x,g[1]-K.z); if(turn>0){turn--;a+=RR.side*1.4;} const foe=near(2.9).length, kid=reachable();
  if(MODE==='touch'){ const X=70,Y=vh-110; if(!fing[fid]){fing[fid]=mk(fid,X,Y);send('touchstart',fing[fid]);} fing[fid]=mk(fid,X+46*Math.sin(a),Y+46*Math.cos(a)); send('touchmove',fing[fid]); const el=foe&&n%3?$('bAtk'):kid?$('bGrab'):null; if(el&&!fing[77]){fing[77]=mk(77,250,400,el);send('touchstart',fing[77]);} else if(fing[77]){const t=fing[77];delete fing[77];if(Math.random()<.85)send('touchend',t);} if(Math.random()<.01){const t=fing[fid];delete fing[fid];if(Math.random()<.5)send('touchend',t);fid+=100;} }
  else { const r=Math.min(5,Math.hypot(g[0]-K.x,g[1]-K.z)+.8); const wx=K.x+Math.sin(a)*r,wz=K.z+Math.cos(a)*r; let x=((wx-cam.x)/cam.hw*.5+.5)*vw,y=(.5-(toV(K.y,wz)+.55-cam.v)/cam.hv*.5)*vh; x=clamp(x,4,vw-4);y=clamp(y,4,vh-4); mev('pointermove',x,y); if(foe&&n%3===0){mev('pointerdown',x,y,0);down=true;} else if(kid&&n%3===1)mev('pointerdown',x,y,2); if(down&&n%3===2){mev('pointerup',x,y,0);down=false;} }
  const want=Math.hypot(In.x,In.z)>.5&&!K.atk&&!G.fade&&!G.winT, d=Math.hypot(K.x-px,K.z-pz), dt=G.t-pt; if(want&&dt>.01){RR.held+=dt;RR.moved+=d; if(d<dt*1.2){RR.still+=dt;if(RR.still>RR.worst){RR.worst=RR.still;RR.at=[K.x.toFixed(1),K.z.toFixed(1),G.room?G.room.kind:'village'].join()} if(RR.still>.5&&turn<=0){turn=6;RR.side=Math.random()<.5?1:-1}} else RR.still=0;} px=K.x;pz=K.z;pt=G.t; },60); }"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox','--autoplay-policy=user-gesture-required'])
    t=MODE=='touch'; c=b.new_context(viewport={'width':300,'height':520} if t else {'width':520,'height':300}, has_touch=t, is_mobile=t); pg=c.new_page(); logs=[]
    pg.on('console', lambda m: logs.append(m.text[:500]) if m.type=='error' and 'ERR_FAILED' not in m.text else None); pg.on('pageerror', lambda e: logs.append('PAGEERROR '+str(e)[:300]))
    pg.route(re.compile('^https://'), lambda r: r.fulfill(path=ROOT+'/node_modules/three/build/three.min.js', content_type='text/javascript') if 'three.min' in r.request.url else r.abort())
    kn.serve(); pg.goto('http://127.0.0.1:8123/index.html'); t0=time.time()
    while not pg.evaluate('typeof G!=="undefined"&&!!G.ready') and time.time()-t0<60: time.sleep(.3)
    (pg.tap if t else pg.click)('#start'); pg.evaluate("window.MODE='%s'"%MODE); pg.evaluate(BOT); t0=time.time()
    while time.time()-t0<SEC:
        time.sleep(15); s=pg.evaluate("JSON.stringify({mode:G.mode,t:+G.t.toFixed(0),kids:G.kids,kills:G.kills,hp:Math.round(G.hp),avgSpeed:+(RR.moved/RR.held).toFixed(2),longestStuck:+RR.worst.toFixed(2),at:RR.at,faults:G.faults||0,q:+quality.toFixed(2)})"); print(s)
        if '"play"' not in s: break
    print('errors',logs[:5]); b.close()
