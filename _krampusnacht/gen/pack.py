# Turns a render into what the page loads: colour, light shares, height, and a light map over the ground.
# usage: pack.py NAME [SRC] [EXPOSURE]
import sys, json, numpy as np, cv2, os
sys.path.insert(0,'/home/claude/krampus/v2/gen'); from post import *
name=sys.argv[1]; src=sys.argv[2] if len(sys.argv)>2 else name; EXP=float(sys.argv[3]) if len(sys.argv)>3 else 1.25; P='/home/claude/krampus/v2/page/'; ch=load(src); room=name.startswith('room')
C=get(ch,'ViewLayer.Combined.') if any('ViewLayer.Combined.' in k for k in ch) else get({k:v for k,v in ch.items() if k=='ViewLayer.Combined'},'ViewLayer.Combined'); H,W=C.shape[:2]
one=lambda k: np.maximum(get(ch,k),0)
moon,lamps,fire=one('Combined_moon'),one('Combined_lamps'),one('Combined_fire'); pos=get(ch,'Position'); Y=pos[...,2]; X=pos[...,0]; Z=-pos[...,1]; bad=~np.isfinite(Y)|(np.abs(X)>400); Y=np.where(bad,0,Y)
cam=json.load(open(OUT+src+'_cam.json')) if os.path.exists(OUT+src+'_cam.json') else dict(x0=-26,x1=26,v0=-13.5,v1=19.5)
if len(sys.argv)>4: cam=json.loads(sys.argv[4])
im=tone(C,EXP); g=cv2.GaussianBlur(im,(0,0),1.1*max(1,W/2600)); im=np.clip(im+(im-g)*.45,0,1)   # a touch of sharpening after the denoiser
im8=(im[...,::-1]*255+.5).astype(np.uint8); cv2.imwrite(P+name+'.webp',im8,[cv2.IMWRITE_WEBP_QUALITY,84])
lum=lambda a:(a*np.array([.299,.587,.114],np.float32)).sum(-1)
s=np.stack([lum(moon),lum(lamps),lum(fire)],-1)+1e-5; h2,w2=H//4,W//4; k=cv2.resize(s,(w2,h2),interpolation=cv2.INTER_AREA); k=cv2.GaussianBlur(k,(0,0),1.6*W/3952+.6); k/=k.sum(-1,keepdims=True); cv2.imwrite(P+name+'_l.webp',(k[...,::-1]*255+.5).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,88])
f=max(1,round(W/2000)); Ym=Y[:H//f*f,:W//f*f].reshape(H//f,f,W//f,f).transpose(0,2,1,3).reshape(H//f,W//f,-1); Ym=np.median(Ym,-1); q=(np.sqrt(np.clip((Ym+1)/21,0,1))*255+.5).astype(np.uint8); cv2.imwrite(P+name+'_h.webp',cv2.merge([q,q,q]),[cv2.IMWRITE_WEBP_QUALITY,101])
# light arriving at the ground, as seen by a white surface
alb=np.maximum(get(ch,'Diffuse Color'),.03) if any('Diffuse Color' in k for k in ch) else None
if alb is None:
    c2=load('villalb'); alb=np.maximum(get(c2,'Diffuse Color'),.03); alb=cv2.resize(alb,(W,H),interpolation=cv2.INTER_LINEAR)
if room: rx0,rz0,rw,rd=-12.,-8.,24.,18.; G=(128,96); ground=np.abs(Y)<.12
else: rx0,rz0,rw,rd=-34.,-34.,68.,58.; G=(272,232); m=json.load(open(OUT+'village_final.json'))['meta']['gh']; gh=np.array(m['h'],np.float32).reshape(m['m'],m['n']); mx=((X-m['x0'])/m['w']*(m['n']-1)).astype(np.float32); mz=((Z-m['z0'])/m['d']*(m['m']-1)).astype(np.float32); ground=np.abs(Y-cv2.remap(gh,mx,mz,cv2.INTER_LINEAR))<.14
ground&=~bad&(alb.max(-1)>.05); ix=((X-rx0)/rw*G[0]).astype(int); iz=((Z-rz0)/rd*G[1]).astype(int); ok=ground&(ix>=0)&(ix<G[0])&(iz>=0)&(iz<G[1]); idx=(iz*G[0]+ix)[ok]; n=np.bincount(idx,minlength=G[0]*G[1]).astype(np.float32)
out=[]
for grp in (moon,lamps,fire):
    e=lum(grp)/np.maximum(lum(alb),.05) if room else lum(grp/alb); e=np.minimum(e,np.percentile(e[ok],99.7)); a=np.bincount(idx,weights=e[ok],minlength=G[0]*G[1]).reshape(G[1],G[0]).astype(np.float32); out.append(a)
n=n.reshape(G[1],G[0]); acc=np.zeros((G[1],G[0],3),np.float32); wt=np.zeros((G[1],G[0]),np.float32); A=np.stack(out,-1)
for sg,ww in ((.7,1.),(2,.02),(5,.0004),(14,1e-6)): acc+=ww*cv2.GaussianBlur(A,(0,0),sg); wt+=ww*cv2.GaussianBlur(n,(0,0),sg)
E=acc/np.maximum(wt,1e-12)[...,None]; E=np.nan_to_num(E); mxv=[float(np.percentile(E[...,i],99.8))+1e-4 for i in range(3)]; cv2.imwrite(P+name+'_e.png',(np.sqrt(np.clip(E/np.array(mxv),0,1))[...,::-1]*255+.5).astype(np.uint8))
hue=[]
for grp in (moon,lamps,fire): w=lum(grp)*ok; t=(grp/alb*w[...,None]).sum((0,1)); hue.append((t/lum(t[None])[0]).round(3).tolist())
if room: hue=[[.7,1.,1.75],[1.5,.88,.42],[1.9,.7,.17]]
json.dump(dict(x0=cam['x0'],x1=cam['x1'],v0=cam['v0'],v1=cam['v1'],w=W,h=H,rect=[rx0,rz0,rw,rd],max=[round(v,4) for v in mxv],hue=hue),open(OUT+name+'_pack.json','w'))
import glob; print(name,W,H,'E',np.round(mxv,3),'hue',hue,[f'{os.path.basename(x)} {os.path.getsize(x)//1024}k' for x in sorted(glob.glob(P+name+'[._]*'))])
