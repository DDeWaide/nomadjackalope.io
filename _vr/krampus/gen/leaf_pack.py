import json, numpy as np, cv2, OpenEXR
f=OpenEXR.File('/home/claude/work-kn/out/leaf_r.exr'); ch={}
for part in f.parts:
    for k,c in part.channels.items(): ch[k]=c.pixels
c=ch['ViewLayer.Combined'].astype(np.float32); a=np.clip(c[...,3],0,1); rgb=np.clip(c[...,:3]/np.maximum(a,1e-3)[...,None],0,1); L=json.load(open('/home/claude/work-kn/out/leaf.json')); A=np.zeros_like(a); lum=(rgb*[.3,.55,.15]).sum(-1); nd=np.clip((.34-lum)/.12,0,1)[...,None]; rgb=rgb*(1-nd*.52)
for k,(x,y,w,h,*_) in L.items():
    q=a[y:y+h,x:x+w]; soft=np.clip(cv2.GaussianBlur(q,(0,0),.95)*1.9,0,1); A[y:y+h,x:x+w]=np.maximum(q,soft)
img=rgb*(a>.3)[...,None]; m=(a>.3).astype(np.float32); hole=m<.5; out=img.copy()
for s in (1,2,4,8,20): w=cv2.GaussianBlur(m,(0,0),s); q=cv2.GaussianBlur(img,(0,0),s)/np.maximum(w,1e-5)[...,None]; e=hole&(w>.01); out[e]=q[e]; hole&=~e
v=(np.clip(out,0,1)**(1/2.2)*255+.5).astype(np.uint8); im=np.dstack([v[...,::-1],(A*255+.5).astype(np.uint8)])[:860]; print(im.shape)
im=np.pad(im,((0,1024-860),(0,0),(0,0))); cv2.imwrite('/home/claude/work-kn/site/vr/kn/leaf.webp',im,[cv2.IMWRITE_WEBP_QUALITY,82])
import os; print(os.path.getsize('/home/claude/work-kn/site/vr/kn/leaf.webp')//1024,'KB')
