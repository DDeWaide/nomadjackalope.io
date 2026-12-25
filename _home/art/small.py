"""The small pictures in ../../home: app icons, the Krampusnacht village and the pictures on the drive-in screens.
   python3 small.py PATH_TO_APP_FACTORY [FOLDER with doom.png and dawn.png, two share cards from pdoom-data/cards]"""
import pathlib, shutil, sys, cv2, numpy as np
from PIL import Image
SITE=pathlib.Path(__file__).resolve().parents[2]; H=SITE/'home'; (H/'apps').mkdir(parents=True,exist_ok=True)
# app icons
A=str(pathlib.Path(sys.argv[1]).resolve())+'/'; W=str(SITE)+'/'
for n,f in dict(foraging=A+'shipped/ForagingWithFriends/assets/images/icon.png',uhoh=A+'shipped/uh-oh-log/app/assets/images/icon.png',duereview=A+'shipped/deadlinr/app/assets/images/icon.png',pdoom=A+'active/pdoom/app/assets/images/icon.png',emojitap=A+'active/emojitap/app/assets/images/icon.png',krampusnacht=W+'krampusnacht/icon.png',fliegenpilz=W+'fliegenpilz/icon.png').items(): Image.open(f).convert('RGB').resize((160,160),Image.LANCZOS).save(H/f'apps/{n}.webp',quality=86,method=6)
shutil.copy(W+'doomscroller/icon.png',H/'apps/doomscroller.png'); p=Image.open(W+'narrowing/poster.jpg').convert('RGB'); 
q=Image.new('RGB',(160,160),(26,26,24)); 
from PIL import ImageDraw
d=ImageDraw.Draw(q)
for i,(v,cc) in enumerate(zip((.34,.52,.44,.70,.62,.92),('#5a5a54','#7c7c74','#6a6a62','#a3a298','#d9582a','#ff7a45'))): d.rectangle([20+i*21,140-int(v*112),35+i*21,140],fill=cc)
q.save(H/'apps/narrowing.webp',quality=90,method=6)
# the two for a headset: the jackalope before the walls (art/badlands/walls.py), and the tree in the Showman's Chest
R=pathlib.Path(__file__).resolve().parent; k=64; t=np.linspace(0,1,k)[:,None,None]; S=np.array([[10,14,54],[24,38,122],[88,48,150],[190,62,110],[250,118,74],[255,178,96]],np.float32); u=np.clip(t[...,0]*1.5,0,1)*5; i=np.minimum(u.astype(int),4); q=np.repeat(S[i[:,0]]*(1-(u-i))[...,None][:,0]+S[i[:,0]+1]*(u-i)[...,None][:,0],k,0).reshape(k,k,3)
B=np.array([[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]])/16; q=np.floor(q/14+np.tile(B,(16,16))[...,None])*14
w=cv2.imread(str(R/'renders/t_badl_K.png'),-1).astype(np.float32)[0:64,292:292+k]; al=w[...,3:]/255; q=q*(1-al)+w[...,[2,1,0]]*np.array([1.02,.74,.80])*al
j=np.load(R/'jack/idle.npy').astype(np.float32); ys,xs=np.where(j[...,3]>128); j=j[ys.min():ys.min()+60,xs.min():xs.max()+1]; al=(j[...,3:]>128).astype(np.float32); x0=(k-j.shape[1])//2; v=q[4:4+60,max(0,x0):max(0,x0)+min(k,j.shape[1])]; m=j[:,max(0,-x0):max(0,-x0)+v.shape[1]]; am=al[:,max(0,-x0):max(0,-x0)+v.shape[1]]; v[:]=v*(1-am)+m[...,[2,1,0]]*am*1.12 if m.shape[-1]==4 else v
Image.fromarray(np.clip(q,0,255).astype(np.uint8)).save(H/'apps/badlands.png'); Image.open(W+'vr/og.jpg').convert('RGB').crop((560,20,980,440)).resize((160,160),Image.LANCZOS).save(H/'apps/chest.webp',quality=88,method=6)
# the Krampusnacht village, from the game itself
v=cv2.imread(W+'krampusnacht/village.webp'); k=1/12.4; v=cv2.resize(v,None,fx=k,fy=k,interpolation=cv2.INTER_AREA); hh,ww=v.shape[:2]; f=v.astype(np.float32); f=np.clip((f-128)*1.10+134,0,255)
y,x=np.mgrid[0:hh,0:ww]; B=np.array([[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]])/16; e=np.minimum(np.clip(np.minimum(x,ww-1-x)/34,0,1),np.clip((y-3+5*np.sin(x*.21)+3*np.sin(x*.53+1))/52,0,1)*np.clip(1.25-(np.abs(x-ww*.5)/(ww*.5))**2*np.clip(1.15-y/(hh*.55),0,1),0,1)); al=np.round(e*e*(3-2*e)*15)/15; al=al[...,None]
o=np.dstack([np.clip(np.round(f/6)*6,0,255)[...,::-1],al*255]).astype(np.uint8); Image.fromarray(o).save(H/'village.webp',lossless=True,method=6)
# what the drive-in shows until the page has fetched the day's own cards
if len(sys.argv)>2:
    for n in ('doom','dawn'): Image.open(f'{sys.argv[2]}/{n}.png').convert('RGB').crop((4,76,1020,942)).resize((90,74),Image.LANCZOS).save(H/f'{n}.webp',lossless=True,method=6)
