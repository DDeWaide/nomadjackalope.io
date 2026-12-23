import sys; sys.path.insert(0,'/home/claude/krampus/v2/test')
from kn import *; import cv2, numpy as np
S='/home/claude/krampus/v2/shots/'
SETUP="""(k,room)=>{ for(const f of foes)f.b.root.removeFromParent(); foes=[]; place(room>=0?rooms[room]:null); G.fade=null; G.hold=0; K.atk=null; K.queue=null; K.x=room>=0?1:-.6; K.z=room>=0?2.2:3.2; K.rot=Math.PI/2; K.vx=K.vz=0; G.slow=0; G.scale=1; G.mode='play'; G.hp=100; G.spawnT=99; for(const [dx,dz,kind] of [[2.1,-.3,'fork'],[-2.4,-.8,'torch'],[1.2,2.3,'axe'],[-1.4,1.9,'fork']]){const f=new Foe(kind,K.x+dx,K.z+dz);f.cool=9;f.spd=.01} for(let i=0;i<12;i++)step(.03); cam.tight=1; G.snap=1; draw(.016); foes.forEach(f=>f.cool=9); const t=near(5)[0]; const target=foes.find(f=>f.x>K.x&&f.standing)||t; begin(k,target); return ATK[k].dur; }"""
def crop(pg,w=520,h=480):
    d=pg.evaluate("""([w,h])=>{ draw(.016); const v=$('view'),c=document.createElement('canvas'); c.width=w;c.height=h; const q=V(K.x+.3,K.y+1.5,K.z).project(camera), X=(q.x*.5+.5)*v.width,Y=(-q.y*.5+.5)*v.height; c.getContext('2d').drawImage(v,X-w/2,Y-h/2,w,h,0,0,w,h); return c.toDataURL('image/jpeg',.9)}""",[w,h]); return cv2.imdecode(np.frombuffer(base64.b64decode(d.split(',')[1]),np.uint8),1)
def strip(pg,k,times,room=-1):
    pg.evaluate("a=>("+SETUP+")(a[0],a[1])",[k,room]); out=[]; t=0
    for T in times:
        pg.evaluate("T=>{let n=0; while(K.atk&&K.atk.t<T&&n++<200)step(1/60); if(!K.atk) step(1/60)}",T); out.append(crop(pg))
    return np.concatenate(out,1)
if __name__=='__main__':
    names=sys.argv[1].split(','); room=int(sys.argv[2]) if len(sys.argv)>2 else -1
    TT={'rake':[.2,.28,.34,.44,.6],'rakeL':[.2,.28,.34,.44,.6],'rend':[.28,.37,.43,.5,.7],'gore':[.2,.42,.5,.62,.85],'chain':[.2,.4,.55,.75,1.05],'birch':[.13,.25,.49,.64,.77],'hurl':[.2,.45,.74,.88,1.2],'tear':[.2,.6,.83,.92,1.35],'bite':[.25,.6,.77,.86,1.1],'stomp':[.2,.45,.63,.7,.95]}
    with sync_playwright() as p:
        b,pg,logs=open_page(p,1920,1080); pg.evaluate("begin0(); hud.live=0; step(.03)")
        rows=[strip(pg,k,TT[k],room) for k in names]; cv2.imwrite(S+'fight.jpg',np.concatenate(rows,0),[cv2.IMWRITE_JPEG_QUALITY,88]); [print(l) for l in logs if 'GL Driver' not in l and 'deprecated' not in l][:20]; b.close()
