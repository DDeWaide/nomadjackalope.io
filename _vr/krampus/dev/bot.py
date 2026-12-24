"""A night played through the adapter only (input, step). python bot.py SKILL ..."""
from lab import *
BOT=r"""window.night=(skill,maxT=300)=>{ const g=A, e=ev; g.start(true); const G=g.G,K=g.K; let n=0,stuck=0,lx=0,lz=0,side=1,det=0,log=[],ent=0,minhp=100,maxC=0; const dt=1/30, near=e('near'), dist=e('dist'), reachable=e('reachable'), village=g.village; const t0=performance.now(); window.NL=[];
 while(G.mode==='play'&&n<30*900){ n++; let tx=0,tz=0; const foe=near(3.4)[0]; const i={mx:0,mz:0,act:0,act2:0,actHeld:0,act2Held:0,pick:0,ray:null};
  if(G.room){ if(!ent)ent=G.t; const k=G.room.kids.filter(k=>k.st!=='gone'&&k.st!=='grab').sort((a,b)=>Math.hypot(a.x-K.x,a.z-K.z)-Math.hypot(b.x-K.x,b.z-K.z))[0]; if(k){tx=k.x;tz=k.z;}else{tx=0;tz=8;if(Math.abs(K.x)>1&&K.z>3.6)tz=3.8;} const q=reachable(); if(foe&&Math.random()<skill)i.act=1; else if(q&&!K.atk&&(!foe||Math.random()<.3))i.act2=1; }
  else { if(ent){log.push(+(G.t-ent).toFixed(1));ent=0;} let b=1e9; for(const h of village.houses)if(!h.cleared){const d=Math.hypot(h.at[0]-K.x,h.at[1]-K.z);if(d<b){b=d;tx=h.at[0];tz=h.at[1];}} if(foe&&dist(foe,K)<2.8&&Math.random()<skill)i.act=1; }
  let dx=tx-K.x,dz=tz-K.z,d=Math.hypot(dx,dz)||1; if(det>0){det--;const a=Math.atan2(dx,dz)+side*1.4;i.mx=Math.sin(a);i.mz=Math.cos(a);}else{i.mx=dx/d;i.mz=dz/d;}
  if(n%14===0){ if(!K.atk&&!G.fade&&Math.hypot(K.x-lx,K.z-lz)<.5){stuck++;det=15;side=Math.random()<.5?1:-1;} lx=K.x;lz=K.z; }
  g.input(i); g.step(dt); if(n%5===0){ g.view(window.VO=window.VO||{}); } minhp=Math.min(minhp,G.hp); maxC=Math.max(maxC,g.foes.length); if(![K.x,K.z].every(Number.isFinite))return 'NaN at '+n; }
 for(let i=0;i<8;i++) g.step(.03); const h=e('[...VkRest.heaps.values()].map(h=>[h.v,h.i,h.list.length])'); return JSON.stringify({mode:G.mode,t:Math.round(G.t),kids:G.kids,kills:G.kills,hp:Math.round(G.hp),minhp:Math.round(minhp),stuck,maxFoes:maxC,smashed:G.smashed,faults:G.faults||0,rest:h,figs:e('VkFigs.size'),kidsRigs:e('VkKids.size'),houses:log,ms:Math.round((performance.now()-t0)/n*10)/10}); };"""
if __name__=='__main__':
    with Lab(400,300) as L:
        L.pg.evaluate("c=>{ (0,eval)(c); }",BOT); L.pg.set_default_timeout(900000)
        for sk in [float(x) for x in sys.argv[1:]] or [.9]: t=time.time(); print(sk,L.js(f"return night({sk})"),round(time.time()-t,1),'s',flush=True)
