"""The headset picture from the flat game's own direction, beside the flat picture"""
from lab import *; import math, numpy as np, cv2
K='/home/claude/nomadjackalope.io/krampusnacht/'
def grade(c):
    c=c*.97; m=c.max(-1,keepdims=True); c=np.where(m<=1,c*.78+.22*c*c*(3-2*np.minimum(c,1)),c); l=(c*[.299,.587,.114]).sum(-1,keepdims=True); c=np.maximum(l+(c-l)*1.08,0); h=np.maximum(c-.72,0); c=np.minimum(c,.72)+h/(1+h*2.6); return np.maximum(c,0)**(1/2.2)
def flat(name,m,cx,cv,hw,hv,w,h):
    A=cv2.imread(K+name+'.webp')[...,::-1].astype(np.float32)/255; px=A.shape[1]/(m['x1']-m['x0']); x0,x1=(cx-hw-m['x0'])*px,(cx+hw-m['x0'])*px; y0,y1=(m['v1']-cv-hv)*px,(m['v1']-cv+hv)*px; M=np.float32([[w/(x1-x0),0,-x0*w/(x1-x0)],[0,h/(y1-y0),-y0*h/(y1-y0)]]); a=cv2.warpAffine(A,M,(w,h),flags=cv2.INTER_AREA); return grade(a**2.2)
def compare(L,tag,name='village'):
    c=L.js("const c=ev('cam'); A.scn.traverse(m=>{ if(/foe|kid|kramp|shade|debris|snow|glow|ghost|props/.test(m.name)) m.visible=false; }); return {x:c.x,v:c.v,hw:c.hw,hv:c.hv,S:VR.S,m:ev('Stage').cur.map}"); S=c['S']; D=900; at=(0,0,0); hv=c['hv']; ez=math.cos(.7)*D/S; ey=math.sin(.7)*D/S
    L.snap('_c_'+tag,eye=(0,ey,ez),at=at,fov=math.degrees(2*math.atan(hv/D)))
    v=cv2.imread(SH+'_c_'+tag+'.png'); h,w=v.shape[:2]; f=flat(name,c['m'],c['x'],c['v'],hv*w/h,hv,w,h); f8=(np.clip(f,0,1)[...,::-1]*255).astype(np.uint8); cv2.imwrite(SH+'c_'+tag+'.png',np.concatenate([v,f8],0)); a,b=v.astype(float),f8.astype(float); k=slice(int(h*.12),int(h*.88)),slice(int(w*.1),int(w*.9)); print(tag,'mean',a[k].mean((0,1)).round(1),b[k].mean((0,1)).round(1),'abs',round(np.abs(a[k]-b[k]).mean(),1)); return v,f8
if __name__=='__main__':
    with Lab(1200,600) as L:
        compare(L,'start'); L.js("A.K.x=0; A.K.z=-2.5; A.G.snap=1; S(3)"); compare(L,'mid'); L.js("A.K.x=-12; A.K.z=-3; A.G.snap=1; S(3)"); compare(L,'left')
