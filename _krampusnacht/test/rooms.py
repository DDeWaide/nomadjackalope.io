import sys; sys.path.insert(0,'/home/claude/krampus/v2/test')
from shots import *
import cv2, numpy as np
with sync_playwright() as p:
    b,pg,logs=open_page(p,1120,630); pg.evaluate("begin0(); hud.live=0"); a=[]
    for i in range(8):
        snap(pg,f'r{i}',f"for(const f of foes)f.b.root.removeFromParent(); foes=[]; place(rooms[{i}]); K.x=0;K.z=4.3;K.rot=Math.PI;K.vx=K.vz=0;G.roomT=0;cam.tight=0; for(const p of rooms[{i}].posts.slice(0,3)) new Foe(['fork','torch','axe'][foes.length%3],p[0],p[1],{{wait:.8}}); for(let k=0;k<14;k++)step(.03)"); a.append(cv2.imread(S+f'r{i}.jpg'))
    cv2.imwrite(S+'rooms.jpg',np.concatenate([np.concatenate(a[k:k+2],1) for k in (0,2,4,6)],0),[cv2.IMWRITE_JPEG_QUALITY,88]); [print(l) for l in logs if 'GL Driver' not in l and 'deprecated' not in l]; b.close()
