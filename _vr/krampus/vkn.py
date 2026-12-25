"""The container of the world's shapes: header, JSON, arrays. Written gzipped."""
import json, gzip, struct, numpy as np
Q=600.
def pk(a,w):
    """columns, each as differences, low bytes before high ones: squeezes to about half"""
    a=a.view(np.uint16 if w==2 else np.uint8) if a.dtype in (np.int16,np.int8) else a; d=np.diff(a,axis=0,prepend=np.zeros((1,a.shape[1]),a.dtype)); 
    if w==1: return d.T.copy().astype(np.uint8)
    z=d.astype(np.int16); z=((z<<1)^(z>>15)).astype(np.uint16); return np.stack([(z&255).astype(np.uint8),(z>>8).astype(np.uint8)],0).transpose(2,0,1).copy()
class Out:
    def __init__(s): s.meshes=[]; s.buf=[]; s.at=0
    def put(s,a):
        b=a.tobytes(); pad=(-len(b))%4; o=s.at; s.buf.append(b+b'\0'*pad); s.at+=len(b)+pad; return o
    def add(s,P,N,U,I,ids,flags,name='set',extra=None,C=None,ob=None):
        """P (n,3) game units, N (n,3), U (n,2) 0..1, I (m,3), ids (n,), flags (n,)"""
        if len(I)==0: return
        P=np.asarray(P,np.float64); p=np.empty((len(P),4),np.int16); p[:,:3]=np.clip(np.round(P*Q),-32767,32767); p[:,3]=ids
        n=np.empty((len(P),4),np.int8); n[:,:3]=np.clip(np.round(N*127),-127,127); n[:,3]=flags; u=np.zeros((len(P),4),np.uint16); u[:,:2]=np.clip(np.round(np.asarray(U)*65535),0,65535); u[:,2]=0 if ob is None else ob
        I=np.asarray(I).reshape(-1); fi=np.full(len(P),-1,np.int64); uq,ft=np.unique(I,return_index=True); od=uq[np.argsort(ft)]; fi[od]=np.arange(len(od)); I=fi[I]; p=p[od]; n=n[od]; u=u[od]; C=None if C is None else np.asarray(C)[od]; P=P[od]; wide=len(P)>65535; assert not wide,('too many corners',len(P)); q=dict(m=name,nv=len(P),ni=int(I.size),wide=int(wide),box=[round(float(v),2) for v in [*P.min(0),*P.max(0)]],p=s.put(pk(p,2)),n=s.put(pk(n,1)),u=s.put(pk(u,2)))
        if C is not None: q['c']=s.put(pk(np.clip(np.round(C),0,255).astype(np.uint8),1))
        q['i']=s.put(pk(I.astype(np.uint16)[:,None],2)); q.update(extra or {}); s.meshes.append(q)
    def write(s,path,meta=None):
        j=json.dumps(dict(z=1,meshes=s.meshes,**(meta or {})),separators=(',',':')).encode(); j+=b' '*((-(len(j)+8))%4); raw=struct.pack('<4sI',b'VKN1',len(j))+j+b''.join(s.buf); g=gzip.compress(raw,9,mtime=0); open(path,'wb').write(g); t=sum(m['ni'] for m in s.meshes)//3; print(path.split('/')[-1],'meshes',len(s.meshes),'tris',t,'raw',len(raw)//1024,'KB gz',len(g)//1024,'KB'); return t
def compact(P,I,*att):
    u,inv=np.unique(I.ravel(),return_inverse=True); return (P[u],inv.reshape(-1,3),*[a[u] for a in att])
def vnormals(P,I):
    f=np.cross(P[I[:,1]]-P[I[:,0]],P[I[:,2]]-P[I[:,0]]); n=np.zeros_like(P,dtype=np.float64)
    for k in range(3): np.add.at(n,I[:,k],f)
    l=np.linalg.norm(n,axis=1,keepdims=True); return n/np.maximum(l,1e-12)
