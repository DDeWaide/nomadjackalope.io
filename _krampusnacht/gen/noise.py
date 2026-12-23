import numpy as np, cv2
rng=np.random.default_rng(3); n=1024
def layer(f):
    g=rng.random((f,f)).astype(np.float32); g=np.pad(g,2,mode='wrap'); s=n//f; b=cv2.resize(g,((f+4)*s,)*2,interpolation=cv2.INTER_CUBIC); return b[2*s:2*s+n,2*s:2*s+n]
for nm,base,octv,rough in (('soft',8,7,.55),('fine',16,6,.7),('hi',64,4,.6)):
    a=np.zeros((n,n),np.float32); w=1.; f=base; 
    for i in range(octv):
        if f>n: break
        a+=w*(layer(f)-.5); w*=rough; f*=2
    a=(a-a.mean())/a.std()*.115+.5; cv2.imwrite(f'out/n_{nm}.png',(np.clip(a,0,1)*65535).astype(np.uint16))
