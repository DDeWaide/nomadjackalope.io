// a player with human reactions: sees the next chimney after a delay, slides there at finger speed, taps a little early or late
window.human=(laps,o={})=>{const D=o.react||.45,N=()=>{let s=0;for(let i=0;i<6;i++)s+=Math.random();return (s-3)/.707;};const miss=new Array(40).fill(0);let hit=0,tot=0;
 for(let r=0;r<laps;r++){ G.mode='fly';scene=village.scene;villageDark();const s0=segL()*7.93;Object.assign(F,{s:s0,s0,lat:0,v:0,alt:0,t:0,gifts:[],streak:0,best:0,cool:0,missed:0,throw:0,roll:0,done:0,want:0,boost:0,barrel:0,lap:0});
  let cur=null,since=0,noise=0,tn=0,want=0,tapped=0;const H=village.houses; let n=0;
  while(F.lap===0&&G.mode==='fly'&&n++<4000){ const a=aimAt(); let b=null,bx=1e9;for(const h of H){const x=alongTo(h,F.s+8);if(x>-4&&x<bx&&!h.lit&&!h.aimed&&!h.skip){bx=x;b=h;}}
   if(b!==cur){cur=b;since=0;noise=N()*(o.aim||.8);tn=N()*(o.tap||.13);tapped=0;} since+=1/30;
   if(cur&&since>D&&bx<34){const t=cur.lat+noise;want+=clamp(t-want,-16/30,16/30);} F.want=want;
   if(cur&&!tapped&&bx<tn*11){tapped=1;drop();if(!cur.aimed)cur.skip=1;} step(1/30); if(F.s-F.s0>course.L*.999)break; }
  H.forEach(h=>{h.skip=0;tot++;if(h.lit||h.aimed)hit++;else miss[h.i]++;}); F.gifts.forEach(g=>g.m.removeFromParent());F.gifts=[]; }
 return {rate:(hit/tot*100).toFixed(1)+'%',worst:miss.map((m,i)=>[i,Math.round(m/laps*100)]).sort((a,b)=>b[1]-a[1]).slice(0,12).map(q=>q[0]+':'+q[1]+'%').join(' ')};};
