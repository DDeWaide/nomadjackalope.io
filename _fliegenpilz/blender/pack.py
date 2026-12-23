import cv2,numpy as np,os
O='/home/claude/flieg/bl/out/'; A='/home/claude/flieg/a/'
def rd(n): x=cv2.imread(O+n+'.png',-1).astype(np.float32)/65535; return cv2.cvtColor(x,cv2.COLOR_BGRA2RGBA)
def srgb(x): x=np.clip(x,0,1); return np.where(x<=.0031308,x*12.92,1.055*x**(1/2.4)-.055)
def bleed(c,a): # colour spreads out under the transparent parts so edges never go dark
    w=(a>.5).astype(np.float32); c=c*w[...,None]; L=[(c,w)]
    while min(L[-1][1].shape)>2: p,q=L[-1]; L.append((cv2.resize(p,None,fx=.5,fy=.5,interpolation=cv2.INTER_AREA),cv2.resize(q,None,fx=.5,fy=.5,interpolation=cv2.INTER_AREA)))
    f=L[-1][0]/np.maximum(L[-1][1],1e-4)[...,None]
    for p,q in L[-2::-1]: u=cv2.resize(f,(p.shape[1],p.shape[0]),interpolation=cv2.INTER_LINEAR); k=np.clip(q*4,0,1)[...,None]; f=p/np.maximum(q,1e-4)[...,None]*k+u*(1-k)
    return f
def save(n,x,q=86): x=(np.clip(x,0,1)*255+.5).astype(np.uint8); cv2.imwrite(A+n+'.webp',cv2.cvtColor(x,cv2.COLOR_RGBA2BGRA if x.shape[2]==4 else cv2.COLOR_RGB2BGR),[cv2.IMWRITE_WEBP_QUALITY,q]); print(n,x.shape,os.path.getsize(A+n+'.webp')//1024,'KB','mean',x[...,:3].mean((0,1)).round())
def unpre(x): return x[...,:3]/np.maximum(x[...,3:],1e-3)
def nrm(x,a=None,k=1): v=x[...,:3]*2-1; v[...,:2]*=k; v[...,2]=np.maximum(v[...,2],.15); v/=np.linalg.norm(v,axis=2,keepdims=True); return v
for n,g in (('fir',2.6),('plant',1.35)):
    c=rd(n+'_col'); a=c[...,3]; col=bleed(unpre(c),a); col=srgb(col*g); save(n,np.dstack([col,a]),88)
    m=rd(n+'_normal'); v=nrm(bleed(unpre(m),m[...,3])); save(n+'_n',v*.5+.5,84)
for n,g in (('g_leaf',1.25),('g_moss',1.7)):
    c=rd(n+'_col'); save(n,srgb(c[...,:3]*g),84); m=nrm(rd(n+'_normal')); h=rd(n+'_height')[...,0]; lo,hi=np.percentile(h,[1,99]); h=np.clip((h-lo)/(hi-lo),0,1); save(n+'_n',np.dstack([m[...,0]*.5+.5,m[...,1]*.5+.5,h]),84)
im=[cv2.imread(A+f+'.webp',-1) for f in ('fir','plant','g_leaf','g_moss')]
def ov(x):
    if x.shape[2]==4: a=x[...,3:]/255.; x=(x[...,:3]*a+np.array([150,140,130])*(1-a)).astype(np.uint8)
    return cv2.resize(x,(720,720),interpolation=cv2.INTER_AREA)
q=[ov(x) for x in im]; cv2.imwrite('/tmp/sheet.jpg',np.vstack([np.hstack(q[:2]),np.hstack(q[2:])]),[cv2.IMWRITE_JPEG_QUALITY,88])
