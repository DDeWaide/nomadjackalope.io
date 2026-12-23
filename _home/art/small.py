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
# the Krampusnacht village, from the game itself
v=cv2.imread(W+'krampusnacht/village.webp'); k=1/12.4; v=cv2.resize(v,None,fx=k,fy=k,interpolation=cv2.INTER_AREA); hh,ww=v.shape[:2]; f=v.astype(np.float32); f=np.clip((f-128)*1.10+134,0,255)
y,x=np.mgrid[0:hh,0:ww]; B=np.array([[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]])/16; e=np.minimum(np.clip(np.minimum(x,ww-1-x)/34,0,1),np.clip((y-3+5*np.sin(x*.21)+3*np.sin(x*.53+1))/52,0,1)*np.clip(1.25-(np.abs(x-ww*.5)/(ww*.5))**2*np.clip(1.15-y/(hh*.55),0,1),0,1)); al=np.round(e*e*(3-2*e)*15)/15; al=al[...,None]
o=np.dstack([np.clip(np.round(f/6)*6,0,255)[...,::-1],al*255]).astype(np.uint8); Image.fromarray(o).save(H/'village.webp',lossless=True,method=6)
# what the drive-in shows until the page has fetched the day's own cards
if len(sys.argv)>2:
    for n in ('doom','dawn'): Image.open(f'{sys.argv[2]}/{n}.png').convert('RGB').crop((4,76,1020,942)).resize((90,74),Image.LANCZOS).save(H/f'{n}.webp',lossless=True,method=6)
