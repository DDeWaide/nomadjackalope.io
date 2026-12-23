import sys; sys.path.insert(0,'/home/claude/krampus/v2/test')
from shots import *
CL="for(const f of foes.slice()){f.b.root.removeFromParent()} foes=[]; G.spawnT=99;"
JS={'title':"0",
'zoom':"begin0(); G.sayT=.01; K.x=-3;K.z=2.6; for(let i=0;i<40;i++){step(.03);if(i%4==0)draw(.03)}",
'crash0':"begin0(); "+CL+"G.sayT=.01; K.x=5.2;K.z=-4.2;K.rot=2.6; for(let i=0;i<24;i++){step(.03);if(i%4==0)draw(.03)} const t=village.things.filter(t=>t.k==='stall').sort((a,b)=>dist(a,K)-dist(b,K))[0]; Wreck.crash(t,.3,-1,1.1); for(let i=0;i<9;i++){step(.03);draw(.03)}",
'crash1':"begin0(); "+CL+"G.sayT=.01; K.x=5.2;K.z=-4.2;K.rot=2.6; for(let i=0;i<24;i++){step(.03);if(i%4==0)draw(.03)} for(const t of village.things.filter(t=>dist(t,K)<7&&t.k!=='greattree'&&t.k!=='door'&&!t.hang))Wreck.crash(t,.3,-1,1.1); for(let i=0;i<150;i++){step(.03);if(i%3==0)draw(.03)}",
'crash2':"begin0(); "+CL+"G.sayT=.01; K.x=-7;K.z=6.4;K.rot=-1; for(const t of village.things.filter(t=>dist(t,K)<7&&!t.hang))Wreck.crash(t,-.6,-.3,1); for(let i=0;i<10;i++){step(.03);draw(.03)}",
'tree0':"begin0(); G.sayT=.01; K.x=-3.4;K.z=-2.6;K.rot=1.7; for(let i=0;i<24;i++){step(.03);if(i%4==0)draw(.03)} Wreck.crash(village.things.find(t=>t.k==='greattree'),1,0); for(let i=0;i<34;i++){step(.03);if(i%2==0)draw(.03)}",
'tree1':"begin0(); G.sayT=.01; K.x=-3.4;K.z=-2.6;K.rot=1.7; for(let i=0;i<24;i++){step(.03);if(i%4==0)draw(.03)} Wreck.crash(village.things.find(t=>t.k==='greattree'),1,0); for(let i=0;i<150;i++){step(.03);if(i%2==0)draw(.03)}",
'roomcrash':"begin0(); place(rooms[0]); K.x=0;K.z=2.4;K.rot=Math.PI; G.roomT=1; G.sayT=.01; for(const t of rooms[0].things)Wreck.crash(t,0,-1); for(let i=0;i<10;i++){step(.03);draw(.03)}",
'roomcrash1':"begin0(); place(rooms[0]); K.x=0;K.z=2.4;K.rot=Math.PI; G.roomT=1; G.sayT=.01; for(const t of rooms[0].things)Wreck.crash(t,0,-1); for(let i=0;i<150;i++){step(.03);if(i%3==0)draw(.03)}",
'pond':"begin0(); G.sayT=.01; for(let i=0;i<6;i++){step(.03);draw(.03)}",
'fight':"begin0(); K.x=-1;K.z=3; for(const f of foes.slice())if(f.kind!=='lamp'){f.b.root.removeFromParent();foes.splice(foes.indexOf(f),1)} for(const [x,z,k] of [[1.2,3.4,'fork'],[-3,2,'torch'],[.5,5.2,'axe'],[-2.6,4.8,'fork'],[2.6,1.4,'torch']])new Foe(k,x,z); for(let i=0;i<260;i++){ if(!K.atk&&i>20)attack(); step(.03); if(i%6==0)draw(.03)}",
'room':"begin0(); place(rooms[1]); K.x=0;K.z=4.2;K.rot=Math.PI; G.roomT=0; G.sayT=.01; rooms[1].met=0; for(const p of rooms[1].posts.slice(0,3)) new Foe(['fork','torch','axe'][foes.length%3],p[0],p[1],{wait:.8}); for(let i=0;i<30;i++){step(.03); if(i%5==0)draw(.03)}",
'roomfight':"begin0(); place(rooms[1]); K.x=1;K.z=3;K.rot=Math.PI; G.roomT=0; for(const p of rooms[1].posts) new Foe(['fork','torch','axe'][foes.length%3],p[0],p[1],{wait:.3}); for(let i=0;i<200;i++){ if(!K.atk&&i>10)attack(); step(.03); if(i%6==0)draw(.03)}",
'end':"begin0(); G.kids=17; kr.sackN=17; for(let i=0;i<20;i++)step(.03); finish('win'); G.mode='ending'; place(null); foes.forEach(f=>f.b.root.removeFromParent()); foes=[]; K.x=0;K.z=8.6;K.y=groundH(0,8.6);K.rot=.15;K.vx=K.vz=0; G.pose={a:{dur:9,keys:[[0,{c:[.05,0,0],h:[-.6,0,0],l:[-.7,0,.9,-.6],r:[-.7,0,-.9,-.6],j:[.9]}]]},t:1}; G.mode='end'; $('hud').classList.remove('on'); $('eTitle').textContent='The sack is full'; $('eText').textContent='Not one child left in the village. The mountain is a long walk, and the sack is heavy.'; $('eKids').textContent=17;$('eFell').textContent=52;$('eTime').textContent='2:41'; $('end').hidden=false; for(let i=0;i<40;i++){step(.05);if(i%8==0)draw(.05)}",
'north':"begin0(); K.x=-6.4;K.z=-8.2; for(let i=0;i<20;i++){step(.03);draw(.03)}",
'hid':"begin0(); place(rooms[2]); K.x=0;K.z=3.4;K.rot=Math.PI; G.roomT=1; G.sayT=.01; for(let i=0;i<90;i++){step(.03); if(i%15==0)draw(.03)}",
'legend':"begin0(); K.x=2;K.z=5; for(let i=0;i<60;i++){step(.03); if(i%10==0)draw(.03)}",
'mid':"begin0(); K.x=-8;K.z=-9.6; new Foe('fork',-6.2,-8.6);new Foe('torch',-4.2,-8.8); for(let i=0;i<12;i++){step(.03);draw(.03)}",
'behind':"begin0(); K.x=15.2;K.z=-14.6; for(let i=0;i<20;i++){step(.03);draw(.03)}"}
with sync_playwright() as p:
    w,h,dpr,touch=int(sys.argv[1]),int(sys.argv[2]),float(sys.argv[3]),sys.argv[4]=='1'
    for n in sys.argv[5].split(','):
        b,pg,logs=open_page(p,w,h,touch,dpr); snap(pg,'m_'+n,JS[n]); 
        if len(sys.argv)>6: pg.screenshot(path=S+'m_'+n+'_ui.png')
        [print(l) for l in logs if 'GL Driver' not in l and 'deprecated' not in l][:20]; b.close()
