// tap-and-hold player. o.rash: runs at reindeer; o.late: seconds before he reacts to raised heads; o.first: what he goes for
window.bot3=(maxS,o={})=>{ hud.live=0; const ev={},mark=k=>{if(!ev[k])ev[k]=Math.round(G.t)}; let n=0,bolts=0,catches=0,lastLook=0,wasLead=0; const dt=1/30; const b0=bolt; const st=[0,0,0,0,0];
 const go=q=>send(q), near=(L,f)=>L.map(q=>[Math.hypot(q.x-K.x,q.z-K.z)+(f?f(q):0),q]).sort((a,b)=>a[0]-b[0])[0]; let bs=0,runs=[],prev=groups.map(g=>g.st);
 while(G.mode==='play'&&G.t<maxS&&n++<maxS*30+50){ const h=G.herd; groups.forEach((g,i)=>{if(g.st==='bolt'&&prev[i]!=='bolt')bolts++;prev[i]=g.st;}); st[stage()]+=dt;
  if(In.x||In.z){In.x=In.z=0;}
  if(K.act){ if(o.sweet&&K.act.k==='chop'&&K.act.tree&&!K.act.good&&K.act.t>TUNE.chopTime*.56-.12&&Math.random()<o.sweet)beat(); }
  else { const q=todo(),need=q.wood===0&&G.sled?0:(G.sled?WOOD_ALL:TUNE.sledLogs)-G.wood-K.carry-logs.filter(l=>l.st==='toPile').length, sh=near(shrooms.filter(s=>s.st==='up'&&s.t>.5)), fd=near(finds.filter(f=>f.st==='lie')), dr=near(DEER.list.filter(d=>d.st==='graze'));
   const hunting=In.go&&In.go.k==='stalk';
   if(hunting){ const g=In.go.o.gr; if(g.st==='look'){ lastLook+=dt; if(lastLook>(o.late===undefined?.25:o.late)) letGo(); } else lastLook=0; }
   else if(!In.go&&n%6===0){ const c=cap();
    if(G.ready){go({k:'climb',o:0,x:STOCKS.x,z:STOCKS.z});mark('ready');}
    else if((K.carry>=c&&Math.hypot(K.x,K.z)>7)||(K.carry>0&&need<=0)||K.lead.length>=(o.herd||3)||(K.lead.length&&!wanted()))go({k:'spot',x:-3.5+Math.random(),z:4.2+Math.random()});
    else if(sh&&sh[0]<16&&!o.nomush)go({k:'mush',o:sh[1],x:sh[1].x,z:sh[1].z});
    else if(fd&&fd[0]<(q.gift&&need<=0&&!wanted()?99:9))go({k:'find',o:fd[1],x:fd[1].x,z:fd[1].z});
    else if(wanted()&&(need<=0||o.deerfirst||(dr&&dr[0]<15))&&dr){ if(o.rash)go({k:'spot',x:dr[1].x,z:dr[1].z}),mark('rash'); else if(dr[0]>TUNE.earshot+1.6)go({k:'deer',o:dr[1],x:dr[1].x,z:dr[1].z}); else if(dr[1].gr.st==='graze'&&dr[1].gr.t>.35)act(); }
    else if(need>0&&K.carry<c){const lg=near(logs.filter(l=>l.st==='ground'));if(lg&&lg[0]<14)go({k:'spot',x:lg[1].x,z:lg[1].z});else{const t=near(forest.trees.filter(t=>!t.st),t=>Math.hypot(t.x,t.z)*.4)[1];go({k:'tree',o:t,x:t.x,z:t.z});}}
    else go({k:'spot',x:MR(-9,9),z:MR(9,14)}); } }
  if(o.rash&&target()&&target().k==='deer')grab(); if(K.lead.length>wasLead)catches++;if(K.lead.length<wasLead&&wasLead>(window._mx||0))0;if(wasLead&&!K.lead.length){runs.push(window._pk);window._pk=0;}window._pk=Math.max(window._pk||0,K.lead.length); wasLead=K.lead.length;
  step(dt); if(G.sled)mark('sled');if(G.deer>=8)mark('deer8');if(G.wood>=56)mark('wood56');if(G.toys>=12)mark('gift12');for(const m of [1,3,6,9,12])if(G.mush>=m)mark('mush'+m); if(![K.x,K.z,G.trip,G.winter].every(isFinite))return{bad:'NaN'}; }
 window.dbg={go:In.go&&{k:In.go.k,x:In.go.x,z:In.go.z,tries:In.go.tries,stuck:In.go.stuck},act:K.act&&K.act.k,lg:logs.filter(l=>l.st==='ground').map(l=>[l.x.toFixed(1),l.z.toFixed(1)]).slice(0,4),fd:finds.filter(f=>f.st==='lie').map(f=>[f.x.toFixed(1),f.z.toFixed(1)]),sh:shrooms.filter(s=>s.st==='up').map(s=>[s.x.toFixed(1),s.z.toFixed(1)])}; return {groups:runs,mode:G.mode,t:Math.round(G.t),wood:G.wood,deer:G.deer,mush:G.mush,toys:G.toys,bolts,catches,ev,stages:st.map(Math.round),goal:goal(),lead:K.lead.length,carry:K.carry,pos:[Math.round(K.x),Math.round(K.z)]}; };
