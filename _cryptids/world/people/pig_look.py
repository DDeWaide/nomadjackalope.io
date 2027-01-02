import numpy as np, cv2
def view(p,I,N,c,az,el,w=640,h=420,k=430,mid=(0,.34,.10),flat=False):
    A,E=np.radians(az),np.radians(el); R1=np.array([[np.cos(A),0,-np.sin(A)],[0,1,0],[np.sin(A),0,np.cos(A)]]); R2=np.array([[1,0,0],[0,np.cos(E),-np.sin(E)],[0,np.sin(E),np.cos(E)]]); R=R2@R1; q=(p-np.array(mid))@R.T; m=N@R.T; x=q[:,0]*k+w/2; y=h/2-q[:,1]*k; z=q[:,2]; img=np.full((h,w,3),.62); Z=np.full((h,w),-1e9); L=np.array([.4,.75,.55]); L/=np.linalg.norm(L)
    for t in I:
        X,Y=x[t],y[t]; x0,x1=int(max(X.min(),0)),int(min(X.max()+1,w-1)); y0,y1=int(max(Y.min(),0)),int(min(Y.max()+1,h-1))
        if x1<x0 or y1<y0: continue
        gx,gy=np.meshgrid(np.arange(x0,x1+1)+.5,np.arange(y0,y1+1)+.5); D_=(X[1]-X[0])*(Y[2]-Y[0])-(X[2]-X[0])*(Y[1]-Y[0])
        if abs(D_)<1e-6: continue
        b=((gx-X[0])*(Y[2]-Y[0])-(X[2]-X[0])*(gy-Y[0]))/D_; g=((X[1]-X[0])*(gy-Y[0])-(gx-X[0])*(Y[1]-Y[0]))/D_; a_=1-b-g; ins=(a_>=-1e-4)&(b>=-1e-4)&(g>=-1e-4)
        if not ins.any(): continue
        zz=a_*z[t[0]]+b*z[t[1]]+g*z[t[2]]; s=Z[y0:y1+1,x0:x1+1]; ok=ins&(zz>s)
        if not ok.any(): continue
        nn=a_[...,None]*m[t[0]]+b[...,None]*m[t[1]]+g[...,None]*m[t[2]]
        if flat: f=np.cross(q[t[1]]-q[t[0]],q[t[2]]-q[t[0]]); nn=np.broadcast_to(f,nn.shape)
        nn=nn/(np.linalg.norm(nn,axis=-1,keepdims=True)+1e-9); nn=np.where(nn[...,2:3]<0,-nn,nn); li=.32+.80*np.clip(nn@L,0,1); cc=(a_[...,None]*c[t[0]]+b[...,None]*c[t[1]]+g[...,None]*c[t[2]])*li[...,None]; s[ok]=zz[ok]; img[y0:y1+1,x0:x1+1][ok]=np.clip(cc,0,1)[ok]
    return (img*255).astype(np.uint8)[...,::-1]
def sheet(out,p,I,N,c,flat=False): cv2.imwrite(out,np.vstack([np.hstack([view(p,I,N,c,90,8,flat=flat),view(p,I,N,c,35,12,flat=flat)]),np.hstack([view(p,I,N,c,0,5,k=620,mid=(0,.40,.1),flat=flat),view(p,I,N,c,150,20,flat=flat)])]))
if __name__=='__main__':
    d=np.load('fine.npz'); p,I,N=d['p'],d['t'],d['g']; c=np.tile(np.array([[.86,.62,.55]]),(len(p),1)); f=np.cross(p[I[:,1]]-p[I[:,0]],p[I[:,2]]-p[I[:,0]]); print('outward', ((f*N[I[:,0]]).sum(1)>0).mean()); sheet('fine.jpg',p,I,N,c); sheet('fineflat.jpg',p,I,N,c,True)
