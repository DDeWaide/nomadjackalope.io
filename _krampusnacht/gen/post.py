import OpenEXR, numpy as np, json, sys, cv2
OUT='/home/claude/krampus/v2/out/'
def load(name):
    f=OpenEXR.File(OUT+name+'_r.exr'); ch={}
    for part in f.parts:
        for k,c in part.channels.items(): ch[k]=c.pixels
    return ch
def get(ch,key):
    for k in ch:
        if key in k:
            p=ch[k]
            if p.ndim==3: return p[...,:3].astype(np.float32)
    ks=[k for k in ch if key in k]; g={k.split('.')[-1]:ch[k] for k in ks}; a=[c for c in (('R','G','B') if 'R' in g else ('X','Y','Z'))]; return np.stack([g[c] for c in a],-1).astype(np.float32)
def aces(x): return np.clip((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0,1)
def tone(c,exp=1.): c=np.maximum(c,0)*exp; return aces(c)**(1/2.2)
if __name__=='__main__':
    n=sys.argv[1]; e=float(sys.argv[2]) if len(sys.argv)>2 else 1.; ch=load(n); print(list(ch)[:30]); c=get(ch,'Combined'); im=tone(c,e); cv2.imwrite(f'/home/claude/krampus/v2/shots/{n}_c.png',(im[...,::-1]*255).astype(np.uint8)); print(c.shape,np.percentile(c,[5,50,95,99.9]))
