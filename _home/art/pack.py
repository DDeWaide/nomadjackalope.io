"""Shrinks the renders to true pixel size and packs them for the page.
   k.webp = things in daylight terms (coloured by the hour in the page), l.webp = their own lamps and fires (added on top)
   far.webp, near.webp = strips that repeat every 1024 pixels, jack.webp = the walk
   python3 pack.py PATH_TO_APP_FACTORY [OUTPUT FOLDER]   (without a folder it replaces the art in ../../home and ../map.json)"""
import cv2, numpy as np, json, sys, os
from PIL import Image
import scipy.ndimage as ndi
ART=os.path.dirname(os.path.abspath(__file__))+'/'; SITE=os.path.abspath(ART+'../..')+'/'; sys.path[:0]=[ART+'jack',ART+'word']
OUT=ART+'renders/'; BIG=ART+'blender/out/'; DST=(sys.argv[2] if len(sys.argv)>2 else SITE+'home').rstrip('/')+'/'; os.makedirs(DST,exist_ok=True); os.makedirs(OUT,exist_ok=True)
FWF=sys.argv[1].rstrip('/')+'/shipped/ForagingWithFriends/assets/images/pixel_art/'
import glob, shutil
for f in glob.glob(BIG+'*_[KL].png'):      # a fresh render from Blender is shrunk to pixel size and kept in renders/
    n=os.path.basename(f)[:-4]; S=3 if n.startswith('t_') else 4; a=cv2.imread(f,-1).astype(np.float32); a[...,:3]*=a[...,3:]/255; h,w=a.shape[:2]; cv2.imwrite(OUT+n+'.png',np.clip(np.round(cv2.resize(a,(w//S,h//S),interpolation=cv2.INTER_AREA)),0,255).astype(np.uint8))
for f in glob.glob(BIG+'*.json'): shutil.copy(f,OUT)
def load(n,S=4): return cv2.imread(OUT+n+'.png',-1).astype(np.float32)   # colour is already multiplied by cover
K={}; L={}      # name -> (array premultiplied, anchor x, anchor y)
def put(D,name,a,ax,ay,thr=5):
    m=(a[...,3]>thr) if D is K else (a[...,:3].max(2)>thr)
    if not m.any(): return
    ys,xs=np.where(m); y0,y1,x0,x1=ys.min(),ys.max()+1,xs.min(),xs.max()+1; D[name]=(a[y0:y1,x0:x1],ax-x0,ay-y0)
def feather(a,n=18,top=False):
    h,w=a.shape[:2]; x=np.minimum(np.arange(w),np.arange(w)[::-1]); y=np.arange(h)[::-1]; f=np.minimum(np.clip(x/n,0,1)[None,:],np.clip(y/n,0,1)[:,None]); return f[...,None]
def piece(n,W,H,ROW,cx=0,back=46,gain=1.0):
    k=load(n+'_K'); sh=k[...,3:]*(k[...,:3].max(2,keepdims=True)<6); body=k-0; f=feather(k)
    shadow=(k[...,:3].max(2)<4)&(k[...,3]<236); k2=np.where(shadow[...,None],k*f,k); put(K,n,k2,W/2-cx*40,ROW)
    if os.path.exists(OUT+n+'_L.png'):
        l=load(n+'_L'); obj=(k[...,3]>200)&~shadow; f=feather(k,min(64,k.shape[1]//3)); f=f*f*(3-2*f); g=np.ones(l.shape[:2],np.float32); r=np.arange(l.shape[0]); g*=np.clip((r-(ROW-back))/10,0,1)[:,None]; g=np.where(obj,1,g*f[...,0]); l=l*g[...,None]*gain; l[...,3]=0; put(L,n,l,W/2-cx*40,ROW,4)
def row(f,W,H,ROW):
    if not os.path.exists(OUT+f+'_K.png'): return
    k=load(f+'_K'); l=load(f+'_L') if os.path.exists(OUT+f+'_L.png') else None
    for n,x,w,h in json.load(open(OUT+f+'.json')):
        if n=='lamp': continue
        m0,m1=(.02,.02) if n.startswith('pine') else (.55,.35); a,b=max(0,int((x-w/2-m0)*40)),min(k.shape[1],int((x+w/2+m1)*40)); q=k[:,a:b].copy(); fx=feather(q,20); sh=(q[...,:3].max(2)<4)&(q[...,3]<236); q=np.where(sh[...,None],q*fx,q)
        # drop pieces of the neighbours that reach in from the sides
        lab,_=ndi.label((q[...,3]>90)&~sh,np.ones((3,3))); edge=set(lab[:,0])|set(lab[:,-1])|set(lab[:,1])|set(lab[:,-2]); mid=lab[:,int(x*40-a)-3:int(x*40-a)+4]; keep=set(mid[mid>0]); 
        for e in edge-{0}-keep: q[ndi.binary_dilation(lab==e,iterations=2)]=0
        put(K,n,q,x*40-a,ROW)
piece('trailer',304,214,184,-.2); piece('drivein',236,214,186); piece('meter',190,206,180,.35); piece('board',236,250,224,gain=.9); piece('yard',300,246,214,.1); piece('site',226,246,216); piece('camp',280,150,122,.1)
if os.path.exists(OUT+'ufo_K.png'): piece('ufo',120,64,50,back=999)
if os.path.exists(OUT+'lamp_K.png'): piece('lamp',170,150,116,back=60)
row('p_desert',1320,250,236); row('p_cold',784,236,222); row('p_green',936,262,246)
# the telephone pole loses a stretch of its middle, so its arms stay on a short screen
if 'pole' in K: a,ax,ay=K['pole']; K['pole']=(np.concatenate([a[:86],a[134:]]),ax,ay-48)
# ---- lettering on the billboard, in the site's own typeface
from font import text
def tiny(s):
    F={'S':'0111110000100000111000001000011111 0','o':0}
def paint(D,name,mask,x,y,col,a=1):
    q,ax,ay=D[name]; x=int(round(ax+x)); y=int(round(ay+y)); h,w=mask.shape; c0=max(0,-y); mask=mask[c0:]; y+=c0; h=mask.shape[0]; r=q[y:y+h,x:x+w]; mask=mask[:r.shape[0],:r.shape[1]]; m=(mask>0)[...,None]*a; r[...,:3]=r[...,:3]*(1-m)+np.array(col,np.float32)*m; r[...,3:]=np.maximum(r[...,3:],255*m) if D is K else r[...,3:]
def trimmed(s): t=text(s); ys,xs=np.where(t); return t[ys.min():ys.max()+1,xs.min():xs.max()+1]
F5={'S':['.###.','#...#','#....','.###.','....#','#...#','.###.'],'o':['.....','.....','.###.','#...#','#...#','#...#','.###.'],'w':['.....','.....','#...#','#...#','#.#.#','#.#.#','.#.#.'],'e':['.....','.....','.###.','#...#','#####','#....','.###.'],'c':['.....','.....','.###.','#....','#....','#....','.###.'],'u':['.....','.....','#...#','#...#','#...#','#..##','.##.#'],'n':['.....','.....','####.','#...#','#...#','#...#','#...#'],'t':['.#...','.#...','####.','.#...','.#...','.#..#','..##.'],'d':['....#','....#','.####','#...#','#...#','#...#','.####'],'.':['..','..','..','..','..','##','##'],' ':['...']*7}
def five(s): return np.hstack([np.pad(np.array([[c=='#' for c in r] for r in F5[ch]],np.uint8),((0,0),(0,1))) for ch in s])
if 'board' in K:
    Y=2.6; top=-((1.95+2.36)*38.45+2.51*11.03); a,b,c=trimmed('Songs got'),trimmed('dumber.'),five('So we counted.')
    for D,col,oc in ((K,(214,228,236),(38,92,222)),(L,(120,160,190),(10,50,150))):
        paint(D,'board',a,-a.shape[1]/2,top+8,col); paint(D,'board',b,-b.shape[1]/2,top+44,col); paint(D,'board',c,-c.shape[1]/2,top+81,oc)
# ---- hand-drawn sprites and the ones from Foraging with Friends
from sprites import dog,man,bake,ICONS,IL
def flat(name,a,ax=None,ay=None):
    a=a.astype(np.float32); a[...,:3]*=a[...,3:]/255; K[name]=(a,a.shape[1]/2 if ax is None else ax,a.shape[0] if ay is None else ay)
for i,(e,t) in enumerate(((0,0),(1,1),(2,0),(1,0))): flat(f'dog{i}',dog(e,t),18)
for i in (0,1): flat(f'man{i}',man(i),14)
for n in ('morel','chanterelle','mushrooms','chicken_of_the_woods','reishi','porcini','oyster','lions_mane','turkey_tail','forest_friend','char_mushling','honey_mushrooms','wood_blewit','shaggy_mane','herb_ramps','fruit_black_raspberry','fruit_strawberry','herb_wild_garlic','black_trumpet','crown_coral','herb_violet_flower','prickly_pear'):
    f=FWF+n+'.png'
    if not os.path.exists(f): print('no',n); continue
    a=cv2.imread(f,-1); 
    if a.shape[2]==3: a=np.dstack([a,np.full(a.shape[:2],255,np.uint8)])
    a[a[...,3]<110]=0; a[a[...,3]>0,3]=255; ys,xs=np.where(a[...,3]>0); a=a[ys.min():ys.max()+1,xs.min():xs.max()+1]; flat('f_'+n,a)
kr=ART+'krampus/krampus_'
if os.path.exists(kr+'K.png'):
    for D,s in ((K,'K'),(L,'L')):
        a=cv2.imread(kr+s+'.png',-1).astype(np.float32); a=cv2.resize(a,(160,184),interpolation=cv2.INTER_AREA)
        if D is L: a[...,3]=0
        put(D,'krampus',a*(.42 if D is L else 1),80,171)
# ---- the woodsman, his reindeer, the sleigh and the fly agarics, out of Fliegenpilz (art/fliegenpilz/fp.py)
FOOT=dict(sleigh=16)
for f in sorted(glob.glob(ART+'fliegenpilz/fp_*.png')):
    n=os.path.basename(f)[3:-4]; a=cv2.imread(f,-1).astype(np.float32); a[...,:3]*=a[...,3:]/255; h,w=a.shape[0]//4,a.shape[1]//4; a=cv2.resize(a,(w,h),interpolation=cv2.INTER_AREA); foot=h-FOOT.get(n,6 if n.startswith('man') else 8); put(K,'fp_'+n,a,w/2,foot,60)
    if n.startswith('agaric'):       # the red of the cap shines a little by itself, and into the air round it
        P=22; q=cv2.copyMakeBorder(a,P,P,P,P,cv2.BORDER_CONSTANT,value=(0,0,0,0)); red=np.clip((q[...,2]-np.maximum(q[...,0],q[...,1])*1.15)/90,0,1); cap=q[...,:3]*red[...,None]; r=max(2.,w/16)
        l=cap*.55*np.array([.5,.42,1.])+cv2.GaussianBlur(cap,(0,0),r)*.34*np.array([.7,.5,1.])+cv2.GaussianBlur(cap,(0,0),r*2.2)*.22*np.array([1.2,.6,1.]); put(L,'fp_'+n,np.dstack([l,np.zeros(l.shape[:2],np.float32)]).astype(np.float32),w/2+P,foot+P,4)
# ---- the stop with the headset (art/badlands/): the bison who wears one, the clay stems, and what he sees in it: the agate, and the sleigh and Krampus at half their size
def half(D,name,a,ax,ay): h,w=a.shape[:2]; a=a[:h//2*2,:w//2*2]; put(D,name,cv2.resize(a,(w//2,h//2),interpolation=cv2.INTER_AREA),ax/2,ay/2,60)
for f in sorted(glob.glob(ART+'badlands/bl_bison*.png')):
    n=os.path.basename(f)[:-4]; a=cv2.imread(f,-1).astype(np.float32); c=a[...,:3]/255; m=c.mean(2,keepdims=True); hide=np.clip((c[...,2:3]-c[...,:1]*1.12)*14,0,1)*np.clip((.75-m)*4,0,1); a[...,:3]=255*(c*(1-hide)+(np.clip(m+(c-m)*1.12,0,1)**.70*1.04)*hide); a[...,:3]=np.clip(a[...,:3],0,255)*a[...,3:]/255; h,w=a.shape[0]//4,a.shape[1]//4; a=cv2.resize(a,(w,h),interpolation=cv2.INTER_AREA); put(K,n,a,w/2,h-12,60)
    P=20; q=cv2.copyMakeBorder(a,P,P,P,P,cv2.BORDER_CONSTANT,value=(0,0,0,0)); cy=np.clip((np.minimum(q[...,0],q[...,1])-q[...,2]*1.3)/80,0,1); cap=q[...,:3]*cy[...,None]; l=cap*.6+cv2.GaussianBlur(cap,(0,0),2.4)*.9+cv2.GaussianBlur(cap,(0,0),7)*1.1; put(L,n,np.dstack([l,np.zeros(l.shape[:2],np.float32)]).astype(np.float32),w/2+P,h-12+P,4)
for n,ax,ay in (('bl_stem0',33,118),('bl_stem1',22,70),('bl_agate',42,18)): put(K,n,load(n+'_K'),ax,ay,60)
l=load('bl_agate_L'); l[...,3]=0; put(L,'bl_agate',l,42,18,4)
if 'fp_sleigh' in K: half(K,'bl_sleigh',*K['fp_sleigh'])
if 'krampus' in K: half(K,'bl_krampus',*K['krampus'])
# ---- light effects made here: a saucer beam, shafts of sun, a soft round glow, campfire frames
def add(name,a,ax,ay): L[name]=(np.dstack([a,np.zeros(a.shape[:2])]).astype(np.float32),ax,ay)
h,w=150,90; y,x=np.mgrid[0:h,0:w]; half=6+y*.24; d=np.abs(x+.5-w/2); b=np.clip(1-(d/half),0,1)**.6*np.clip(1-y/h,0,1)**.5*(.8+.2*np.sin(y*.45)); add('beam',b[...,None]*np.array([150,190,120])*.55,w/2,0)
h,w=230,300; y,x=np.mgrid[0:h,0:w]; r=np.random.default_rng(3); s=np.zeros((h,w))
for i in range(9): c=40+i*30+r.uniform(-8,8); wd=r.uniform(4,15); u=x+y*.62-c; s+=np.exp(-(u/wd)**2)*r.uniform(.35,1)
s*=np.clip(1-y/h,0,1)**.8*np.clip(y/16,0,1)*np.clip((x)/30,0,1)*np.clip((w-x)/30,0,1); add('rays',s[...,None]*np.array([120,200,225])*.36,w/2,h)
for n,R in (('glow',70),('glow2',26)):
    y,x=np.mgrid[0:2*R,0:2*R]; d=np.hypot(x+.5-R,(y+.5-R))/R; add(n,(np.clip(1-d,0,1)**2)[...,None]*np.array([255,255,255])*.9,R,R)
fb=cv2.imread(SITE+'krampusnacht/fire_big.jpg'); 
ramp=np.array([[0,0,0],[10,20,120],[14,58,214],[24,128,250],[70,196,255],[170,240,255]],np.float32)
for i in range(16):
    k=i*4; g=fb[(k//8)*192:(k//8+1)*192,(k%8)*128:(k%8+1)*128].max(2).astype(np.float32); g=cv2.resize(g,(34,50),interpolation=cv2.INTER_AREA)/255
    t=np.arange(50)[:,None]/50; v=np.clip((g-.16)*1.35*(.55+.55*t),0,1); q=np.clip((v*5.6).astype(int),0,5); f=ramp[q]; add(f'fire{i}',f,17,46)
# ---- shelf packing
def pack(D,W,name,extra=None):
    late=lambda n: n.startswith('bl_'); items=sorted(D.items(),key=lambda t:(late(t[0]),-t[1][0].shape[0])); x=y=sh=0; pos={}; H=None
    for n,(a,ax,ay) in items:          # what came later goes below, so the older ones keep their places, and a page that still holds yesterday's sheet shows them right
        h,w=a.shape[:2]
        if late(n) and H is None: H=y+sh+1; y=H+3; x=sh=0
        if x+w>W: x=0; y+=sh+1; sh=0
        pos[n]=(x,y); x+=w+1; sh=max(sh,h)
    end=y+sh+1; H=end if H is None else H; im=np.zeros((max(end,H+2) if H<end else H+2,W,4),np.float32); J={}
    for n,(a,ax,ay) in items: X,Y=pos[n]; h,w=a.shape[:2]; im[Y:Y+h,X:X+w]=a; J[n]=[X,Y,w,h,round(float(ax)),round(float(ay))]
    im[H:H+2,0:2]=255; J['_px']=[0,H,2,2,0,0]; return im,J
def save(im,name,add=False,q=None):
    a=np.clip(im,0,255)
    if add: rgb=a[...,:3]; o=np.dstack([rgb[...,::-1]]).astype(np.uint8); o=(o//4)*4+ (o//64); Image.fromarray(o).save(DST+name,lossless=True,quality=100,method=6)
    else:
        al=a[...,3:]; rgb=np.where(al>0,a[...,:3]*255/np.maximum(al,1),0); al8=np.clip(np.round(al/17)*17,0,255); rgb=np.clip(np.round(rgb/5)*5,0,255); o=np.dstack([rgb[...,::-1],al8]).astype(np.uint8); o[o[...,3]==0]=0; Image.fromarray(o).save(DST+name,lossless=True,quality=100,method=6,exact=True)
    print(name,a.shape[1],a.shape[0],os.path.getsize(DST+name)//1024,'KB')
J={}
im,J['k']=pack(K,1024,'k'); save(im,'k.webp'); im,J['l']=pack(L,1024,'l'); save(im,'l.webp',True)
# ---- repeating strips
def strip(n,S,w=1024):
    a=load(n+'_K',S); a=a[:,:w] if a.shape[1]>=w else a; return a
far={}; y=0; rows=[]
for n in ('t_mesa','t_alps','t_woods','t_farm','t_dune','t_pines','t_badl'):
    a=strip(n,3); J.setdefault('far',{})[n[2:]]=[y,a.shape[0]]; rows.append(a); y+=a.shape[0]
im=np.zeros((1024,1024,4),np.float32); y=0
for a in rows: im[y:y+a.shape[0]]=a; y+=a.shape[0]
print('far rows',y); save(im,'far.webp')
im=np.zeros((1024,1024,4),np.float32); y=0
for n in ('g_sand','g_snow','g_forest','g_grass'):
    a=load(n+'_K'); J.setdefault('near',{})[n[2:]]=[y,a.shape[0]]; im[y:y+a.shape[0]]=np.hstack([a,a])[:, :1024]; y+=a.shape[0]
# clouds: red = height inside the cloud, green = edge facing the sun, alpha = cover
def clouds(H,seed,n,big):
    r=np.random.default_rng(seed); W=1024; m=np.zeros((H,W)); hgt=np.zeros((H,W)); Y,X=np.mgrid[0:H,0:W]
    for i in range(n):
        cx=r.uniform(0,W); base=r.uniform(H*.45,H*.93); L_=r.uniform(26,90)*big; k=int(L_/6)+3; top=r.uniform(8,26)*big
        P=[]
        for j in range(k):
            t=(j+.5)/k*2-1; P.append((cx+t*L_,base-r.uniform(.1,.9)*top*(1-t*t),r.uniform(.35,.8)*top*(1-.6*t*t)+2.5))
        c=np.zeros((H,W),bool)
        for px,py,pr in P: dx=(X-px+W/2)%W-W/2; c|=(dx/1.5)**2+(Y-py)**2<pr*pr
        c&=(Y<=base); 
        if not c.any(): continue
        wob=((np.sin(X*.21+i)+np.sin(X*.083+i*2.1)*1.4)).astype(int); c&=(Y<=base-2+wob*.6); t=np.clip((base-Y)/(top*1.25),0,1); m[c]=1; hgt[c]=t[c]
    jag=np.random.default_rng(seed+5).random((H//2+1,W//3+1)); jag=np.repeat(np.repeat(jag,2,0),3,1)[:H,:W]; hgt=np.clip(hgt+(jag-.5)*.22*(m>0),0,1)
    up=np.zeros((H,W)); up[1:]=(m[1:]>0)&(m[:-1]==0); return m,hgt,up
for nm,H,sd,n,big in (('cloudA',150,2,26,1.0),('cloudB',90,9,34,.55)):
    m,hg,e=clouds(H,sd,n,big); a=np.zeros((H,1024,4),np.float32); a[...,2]=hg*255*m; a[...,1]=e*255; a[...,3]=m*255; J['near'][nm]=[y,H]; im[y:y+H]=a; y+=H
print('near rows',y); save(im,'near.webp')
# ---- the walk: eight steps and one standing still
w=np.load(ART+'jack/walk.npy'); i=np.load(ART+'jack/idle.npy'); fr=list(w)+[i]; h_,w_=i.shape[:2]; sh=np.zeros((h_,w_*len(fr),4),np.uint8)
for k,f in enumerate(fr): sh[:,k*w_:(k+1)*w_]=f
sh=sh.astype(np.float32); feet=int(np.where(i[...,3].any(1))[0].max())+1; J['jack']=[w_,h_,len(fr)-1,round(w_*.52),feet]; save(sh,'jack.webp')
json.dump(J,open((DST if len(sys.argv)>2 else SITE+'_home/')+'map.json','w'),separators=(',',':')); print({k:(len(v) if hasattr(v,'__len__') else v) for k,v in J.items()})
