# Real mouse clicks and real key presses against the village: how many does it take to smash things, and does the count reach the end screen?
import sys; sys.path.insert(0,'/home/claude/krampus/v2/test')
from kn import *
with sync_playwright() as p:
    b,pg,logs=open_page(p,960,540); pg.evaluate("requestAnimationFrame(t=>{lastT=t;frame(t)})"); pg.click('#start'); time.sleep(1.5)
    for kind in ('stall','well','window','snowman','greattree'):
        pg.evaluate("""k=>{ for(const f of foes)f.b.root.removeFromParent(); foes=[]; G.spawnT=999; G.t=5; const t=village.things.filter(t=>t.k===k&&!t.dead).sort((a,b)=>dist(a,{x:0,z:0})-dist(b,{x:0,z:0}))[0]; window.TT=t; const n=t.n||[0,1]; const o={x:t.x+n[0]*(t.r+.8),z:t.z+n[1]*(t.r+.8),hit:0}; collide(village.col,o,.52); K.x=o.x;K.z=o.z;K.vx=K.vz=0;K.atk=null;K.door=null;nearestOpen(K); G.snap=1; }""",kind); time.sleep(.5); n=0
        while n<30 and not pg.evaluate("TT.dead"):
            q=pg.evaluate("(()=>{const v=toV(G.floorAt(TT.x,TT.z)+.9,TT.z); return [((TT.x-cam.x)/cam.hw*.5+.5)*innerWidth,(-(v-cam.v)/cam.hv*.5+.5)*innerHeight]})()"); x=min(950,max(5,q[0])); y=min(530,max(5,q[1])); pg.mouse.move(x,y); pg.mouse.down(); pg.mouse.up(); n+=1; time.sleep(.55)
        print(kind,'clicks',n,'dead',pg.evaluate("TT.dead"))
    time.sleep(2.5); print('smashed',pg.evaluate("G.smashed"),'faults',pg.evaluate("G.faults||0")); pg.evaluate("finish('dawn')"); time.sleep(4); print(pg.evaluate("[...document.querySelectorAll('#tally>div')].map(d=>d.innerText.replace(/\\n/g,' ')).join(' | ')")); pg.screenshot(path='/home/claude/krampus/v2/shots/end_d.png'); [print(l) for l in logs if 'GL Driver' not in l and 'deprecated' not in l]; b.close()
    b,pg,logs=open_page(p,390,844,True,2); pg.evaluate("begin0(); for(let i=0;i<10;i++)step(.03); G.kids=17;G.kills=112;G.smashed=146; finish('win')"); time.sleep(.6); pg.evaluate("for(let i=0;i<30;i++){step(.05); if(i%6==0)draw(.05)}"); time.sleep(2); pg.evaluate("for(let i=0;i<10;i++){step(.05); if(i%6==0)draw(.05)}"); pg.screenshot(path='/home/claude/krampus/v2/shots/end_p.png'); b.close()
