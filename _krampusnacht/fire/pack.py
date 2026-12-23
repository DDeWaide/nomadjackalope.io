import numpy as np, cv2, sys
NX,NY=224,336
def black(T): # colour of hot gas
    t=np.clip(T,0,1.6)[...,None]; return np.clip(np.concatenate([t**1.0*2.6,t**2.1*1.5,t**4.2*.75],-1),0,4)
for nm in ('big','torch'):
    a=np.fromfile(nm+'.raw',np.float32).reshape(-1,2,NY,NX)[:,:,::-1]; T=a[:,0]; n=64; m=len(T)-n; w=np.linspace(0,1,m)[:,None,None]; L=T[m:m+n].copy(); L[n-m:]=L[n-m:]*(1-w)+T[:m]*w; L=np.roll(L,0,0)
    # sequence: frames m..m+n-1 with the last m blended into frames 0..m-1, so it wraps
    print(nm,T.max(),np.percentile(T,[90,99])); g=np.clip(L/1.45,0,1)**.8; S=(128,192); at=np.zeros((8*S[1],8*S[0]),np.uint8)
    for i in range(n): im=cv2.resize(g[i],S,interpolation=cv2.INTER_AREA); im[:3]=0; im[:,:2]=0; im[:,-2:]=0; at[i//8*S[1]:(i//8+1)*S[1],i%8*S[0]:(i%8+1)*S[0]]=(im*255).astype(np.uint8)
    cv2.imwrite(f'../page/fire_{nm}.jpg',at,[cv2.IMWRITE_JPEG_QUALITY,84]); pv=np.concatenate([black((at[0:192,i*128:(i+1)*128]/255.)**1.25*1.45) for i in range(8)],1); cv2.imwrite(f'../shots/fire_{nm}.png',(np.clip(pv/(1+pv*.35),0,1)[...,::-1]**(1/2.2)*255).astype(np.uint8))
