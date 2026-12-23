import sys; sys.path.insert(0,'/home/claude/krampus/v2/test')
from kn import *
S='/home/claude/krampus/v2/shots/'
def snap(pg,n,js=''):
    if js: pg.evaluate(js)
    pg.evaluate("G.snap=1; for(let i=0;i<5;i++){step(.03);draw(.03)}"); d=pg.evaluate("(()=>{draw(.03); return $('view').toDataURL('image/jpeg',.9)})()"); open(S+n+'.jpg','wb').write(base64.b64decode(d.split(',')[1]))
if __name__=='__main__':
    with sync_playwright() as p:
        b,pg,logs=open_page(p,1280,720)
        snap(pg,'v_title'); print(pg.evaluate("JSON.stringify([renderer.info.render, vw, vh, px])"))
        snap(pg,'v_play',"begin0(); for(let i=0;i<60;i++)step(.03); G.sayT=0.01")
        pg.evaluate("place(rooms[1]); K.x=0;K.z=3;G.roomT=0;K.rot=Math.PI"); snap(pg,'v_room',"for(let i=0;i<3;i++)step(.03)")
        [print(l) for l in logs if 'ReadPixels' not in l][:20]; b.close()
