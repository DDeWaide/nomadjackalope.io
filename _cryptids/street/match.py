import json, subprocess, cv2, numpy as np
from shoot import shoot
photo=cv2.imread('./mapillary/opensfm/data/lund/images/22.jpg')[:,:,::-1]
P={('yellow','wall'):[(905,400,16),(780,390,8)],('gable','wall'):[(700,300,6),(705,430,6)],('yellow','roof'):[(770,160,14)],('gable','roof'):[(740,130,14)],('yellow','plinth'):[(965,565,12)],('gable','plinth'):[(690,466,4)],
   ('gray','wall'):[(118,330,9),(20,180,8)],('white','wall'):[(272,360,5),(300,300,4)],('white','roof'):[(215,170,16)],('gray','roof'):[(40,130,7)],('yellow','trim'):[(828,356,3),(930,250,3)]}
lin=lambda c:np.where((c/255)<=.04045,(c/255)/12.92,((c/255+.055)/1.055)**2.4)
srgb=lambda l:np.clip(np.where(l<=.0031308,l*12.92,1.055*np.clip(l,1e-6,None)**(1/2.4)-.055),0,1)*255
def med(im,ps): return np.median(np.concatenate([im[y-r:y+r+1,x-r:x+r+1].reshape(-1,3) for x,y,r in ps]),0)
def lab(c): return cv2.cvtColor(np.uint8([[np.clip(c,0,255)]]).astype(np.float32)/255,cv2.COLOR_RGB2LAB)[0,0]
col={k:[] for k in P}; cur={('yellow','wall'):'#cf9a1d',('gable','wall'):'#cf9a1d',('yellow','roof'):'#b4513f',('gable','roof'):'#b4513f',('yellow','plinth'):'#35332f',('gable','plinth'):'#35332f',('gray','wall'):'#c3bab0',('white','wall'):'#eceaea',('white','roof'):'#34343a',('gray','roof'):'#34343a',('yellow','trim'):'#e6e8ec'}
hx=lambda h:np.array([int(h[i:i+2],16) for i in(1,3,5)],float)
for it in range(4):
    C={}
    for (h,k),v in cur.items(): C.setdefault(h,{})[k]=v
    C['gable']['trim']=C['yellow']['trim']; C['gray']['band']='#c9bba4'; C['yellow']['sash']=C['gable']['sash']='#2a343c'; C['white']['sash']='#2f4362'; C['gray']['sash']='#35525f'
    C['glass']={'yellow':'#7d8890','gable':'#7d8890','gray':'#56605a','white':'#46525c'}
    json.dump(C,open('colors.json','w'))
    shoot([('m',{'w':1024,'h':768,'colors':C,'noCars':False})]); im=cv2.imread('out_m.jpg')[:,:,::-1]
    for k,ps in P.items():
        a,b=med(photo,ps),med(im,ps); d=float(np.linalg.norm(lab(a)-lab(b)))
        if it==3: print(it,k,'photo',a.astype(int).tolist(),'build',b.astype(int).tolist(),'dE',round(d,1),cur[k])
        r=lin(a)/np.maximum(lin(b),1e-4); n=np.clip(srgb(lin(hx(cur[k]))*np.clip(r,.25,4)),6,246)
        if it<3: cur[k]='#%02x%02x%02x'%tuple(int(round(x)) for x in n)
