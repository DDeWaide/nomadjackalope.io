"""Turns the light shapes into what the headset loads: python gen/bake.py PLACE
Finds which sides can be seen, which of them the flat picture already shows (page A) and paints the rest into a page of its own (page S)
from renders at other angles. Writes site/vr/kn/PLACE.bin, PLACE_s.webp, PLACE_sl.webp"""
import sys, json, math, os, time, numpy as np, cv2
sys.path.insert(0,'/home/claude/work-kn'); from vkn import *; from numba import njit, prange
W_='/home/claude/work-kn/'; OUT=W_+'out/'; SITE=W_+'site/vr/kn/'; K='/home/claude/nomadjackalope.io/krampusnacht/'; CP,SP=math.cos(.7),math.sin(.7); FF=np.array([0,-SP,-CP])
name=sys.argv[1]; room=name.startswith('room'); t0=time.time(); log=lambda *a: print(f'{time.time()-t0:6.1f}',*a,flush=True)
J=json.load(open(OUT+name+'.low.json')); raw=open(OUT+name+'.low.bin','rb').read(); nv,nt=J['nv'],J['nt']; VV=np.frombuffer(raw,np.float32,nv*8).reshape(-1,8).astype(np.float64); TT=np.frombuffer(raw,np.uint32,nt*3,offset=nv*32).reshape(-1,3).astype(np.int64); TC=np.frombuffer(raw,np.uint32,nt,offset=nv*32+nt*12).astype(np.int64)
S0=json.load(open(K+'stage.json')); D=S0['village'] if not room else S0['rooms'][int(name[4:])]; M=D['map']; N=len(D['things']); PAT=J['patches']
# ------------------------------------------------------------------ pictures: colour, place in space
import OpenEXR
def exr(p):
    f=OpenEXR.File(p); ch={}
    for part in f.parts:
        for k,c in part.channels.items(): ch[k]=c.pixels
    return ch
def pos_of(ch): x,y,z=[ch['ViewLayer.Position.'+c].astype(np.float32) for c in 'XYZ']; bad=~np.isfinite(x)|(np.abs(x)>300)|(np.abs(y)>300); p=np.stack([x,z,-y],-1); p[bad]=1e4; return p
aces=lambda x: np.clip((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0,1)
EXP=1.12
def tone(c): im=aces(np.maximum(c,0)*EXP)**(1/2.2); g=cv2.GaussianBlur(im,(0,0),1.0); return np.clip(im+(im-g)*.4,0,1).astype(np.float32)
A8=cv2.imread(K+name+'.webp')[...,::-1].astype(np.float32)/255; B8=cv2.resize(cv2.imread(K+name+'_b.webp'),(A8.shape[1],A8.shape[0]),interpolation=cv2.INTER_CUBIC)[...,::-1].astype(np.float32)/255; L8=cv2.imread(K+name+'_l.webp')[...,::-1].astype(np.float32)/255; H8=cv2.imread(K+name+'_h.webp'); HH,HW=A8.shape[:2]; PXA=HW/(M['x1']-M['x0'])
class View:
    def __init__(s,vn,col,share,pos,cam): s.n,s.col,s.share,s.pos=vn,col,share,pos; s.R,s.U,s.f=[np.array(cam[k]) for k in 'RUf']; s.u0,s.w1,s.px=cam['u0'],cam['w1'],cam['px']; s.h,s.w=pos.shape[:2]; dep=(pos@s.f.astype(np.float32)).astype(np.float32); k=5 if vn in('F','Fb') else 7; near=cv2.erode(dep,np.ones((k,k),np.uint8)); s.conf=((dep-near)<.28).astype(np.float32) # spots beside something nearer carry some of its colour
    def uv(s,P): return (P@s.R-s.u0)*s.px,(s.w1-P@s.U)*s.px
    def off(s,P,x,y): # how far in front of (+) or behind (-) what the camera saw there
        xi=np.clip(x.astype(np.int64),0,s.w-1); yi=np.clip(y.astype(np.int64),0,s.h-1); q=s.pos[yi,xi]; d=-((P-q)@s.f); d[(x<0)|(y<0)|(x>=s.w)|(y>=s.h)]=1e4; return d
camF=dict(R=[1,0,0],U=[0,CP,-SP],f=[0,-SP,-CP],u0=M['x0'],w1=M['v1'],px=PXA)
def heights_pos(g): # place in space from the shipped 8-bit heights
    h=(H8[...,g].astype(np.float32)/255)**2*21-1; h=cv2.bilateralFilter(cv2.medianBlur(h,3),0,.1,1.5); h=cv2.resize(h,(HW,HH),interpolation=cv2.INTER_NEAREST); X=M['x0']+(np.arange(HW)+.5)/PXA; V=M['v1']-(np.arange(HH)+.5)/PXA; X,V=np.meshgrid(X.astype(np.float32),V.astype(np.float32)); return np.stack([X,h,(h*CP-V)/SP],-1)
def ready(p): return os.path.exists(OUT+p+'.done') and os.path.exists(OUT+p+'_r.exr') and os.path.getsize(OUT+p+'_r.exr')>4e6
bn=name.replace('room','roomb') if room else 'villageb'
pF=pos_of(exr(OUT+name+'_F_r.exr')) if ready(name+'_F') else heights_pos(2); pB=pos_of(exr(OUT+bn+'_F_r.exr')) if ready(bn+'_F') else heights_pos(1); pF=pF[:HH,:HW]; pB=pB[:HH,:HW]
code=cv2.resize(H8[...,0],(HW,HH),interpolation=cv2.INTER_NEAREST).astype(np.int32); BB=np.where(code[...,None]>0,B8,A8)
Lbig=cv2.resize(L8,(HW,HH),interpolation=cv2.INTER_LINEAR); VF=View('F',A8,Lbig,pF,camF); VB=View('Fb',BB,Lbig,pB,camF); views_w=[VF]; views_b=[VB]
def lamps_in(c): # spots far brighter than what is round them: a lamp or a bulb, never the colour of something dark
    l=(c*np.float32([.3,.55,.15])).sum(-1); m=cv2.medianBlur((l*255).astype(np.uint8),31).astype(np.float32)/255; return cv2.dilate(((l>.45)&(l>2*m+.12)).astype(np.uint8),np.ones((3,3),np.uint8))>0
VF.lamp=lamps_in(A8); VB.lamp=lamps_in(BB)
def side(nm,vn,lst):
    if not ready(f'{nm}_{vn}'): log('no view',nm,vn); return
    ch=exr(OUT+f'{nm}_{vn}_r.exr'); cam=json.load(open(OUT+f'{nm}_{vn}.json')); lum=lambda a:(np.maximum(a,0)*np.array([.299,.587,.114],np.float32)).sum(-1); sh=np.stack([lum(ch['ViewLayer.Combined_'+g][...,:3].astype(np.float32)) for g in('moon','lamps','fire')],-1)+1e-5; sh=cv2.GaussianBlur(sh,(0,0),2.); sh/=sh.sum(-1,keepdims=True); lst.append(View(vn,tone(ch['ViewLayer.Combined'][...,:3].astype(np.float32)),sh.astype(np.float32),pos_of(ch),cam))
for vn in 'LRT': side(name,vn,views_w)
for vn in 'LRT': side(bn,vn,views_b)
# which thing stands in front at each spot of the picture
own=np.zeros(code.shape,np.int32); lut=np.zeros(256,np.int32); lut[1:N+1]=np.arange(1,N+1)
for n,(i,j,_,_) in enumerate(D['pairs']): lut[N+1+n]=i+1
own=lut[code]; log('pictures',HW,HH,'views',[v.n for v in views_w],[v.n for v in views_b])
# exposure of the side renders: match what they share with the picture
def match(v,ref):
    s=v.pos[::7,::7].reshape(-1,3).astype(np.float64); c=v.col[::7,::7].reshape(-1,3); ok=np.abs(s[:,0])<100; s,c=s[ok],c[ok]; x,y=ref.uv(s); d=np.abs(ref.off(s,x,y)); g=(d<.05)&(x>2)&(y>2)&(x<ref.w-2)&(y<ref.h-2); 
    if g.sum()<500: return
    a=ref.col[y[g].astype(int),x[g].astype(int)]; b=c[g]; k=[]
    for i in range(3): q=(b[:,i]>.05)&(b[:,i]<.9)&(a[:,i]>.05)&(a[:,i]<.9); k.append(np.median(a[q,i]**2.2/b[q,i]**2.2))
    v.col=np.clip(v.col**2.2*np.array(k,np.float32),0,1)**(1/2.2); log('match',v.n,np.round(k,3))
for v in views_w[1:]: match(v,VF)
for v in views_b[1:]: match(v,VB)

# ------------------------------------------------------------------ what can be seen from where a head can be
@njit(cache=True)
def zfill(X,Y,Z,T,w,h,zb):
    for t in range(len(T)):
        a,b,c=T[t]; x0,y0,x1,y1,x2,y2=X[a],Y[a],X[b],Y[b],X[c],Y[c]; ar=(x1-x0)*(y2-y0)-(x2-x0)*(y1-y0)
        if abs(ar)<1e-9: continue
        i0=max(0,int(math.ceil(min(x0,x1,x2)-.5))); i1=min(w-1,int(math.floor(max(x0,x1,x2)-.5))); j0=max(0,int(math.ceil(min(y0,y1,y2)-.5))); j1=min(h-1,int(math.floor(max(y0,y1,y2)-.5)))
        for j in range(j0,j1+1):
            for i in range(i0,i1+1):
                px,py=i+.5,j+.5; u=((x1-px)*(y2-py)-(x2-px)*(y1-py))/ar; v=((x2-px)*(y0-py)-(x0-px)*(y2-py))/ar; q=1-u-v
                if u>=-1e-6 and v>=-1e-6 and q>=-1e-6:
                    z=u*Z[a]+v*Z[b]+q*Z[c]
                    if z>zb[j,i]: zb[j,i]=z
@njit(cache=True)
def seen(X,Y,Z,T,nd,w,h,zb,eps,out):
    B=((1/3,1/3,1/3),(.8,.1,.1),(.1,.8,.1),(.1,.1,.8),(.45,.45,.1),(.45,.1,.45),(.1,.45,.45))
    for t in range(len(T)):
        if nd[t]<=.02 or out[t]: continue
        a,b,c=T[t]
        for u,v,q in B:
            x=u*X[a]+v*X[b]+q*X[c]; y=u*Y[a]+v*Y[b]+q*Y[c]; z=u*Z[a]+v*Z[b]+q*Z[c]; i=int(x); j=int(y)
            if x<0 or y<0 or i>=w or j>=h: continue
            if z>=zb[j,i]-eps: out[t]=1; break
def visible(P,T,tid,after,px,ground=None):
    vis=np.zeros(len(T),np.uint8); n=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]); n/=np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-12); st=(tid==0)
    order=np.argsort(tid,kind='stable'); ids,starts=np.unique(tid[order],return_index=True)
    for yaw in (0,-22,22,-45,45,-66,66,-84,84):
        for ph in ((.32,.62,.95,1.3) if abs(yaw)<70 else (.6,1.0)):
            y=math.radians(yaw); f=np.array([-math.sin(y)*math.cos(ph),-math.sin(ph),-math.cos(y)*math.cos(ph)]); R=np.array([math.cos(y),0,-math.sin(y)]); U=np.cross(R,f); X=P@R; Y=P@U; Z=-(P@f); x0,y0=X.min(),Y.min(); w=int((X.max()-x0)*px)+2; h=int((Y.max()-y0)*px)+2; Xs=(X-x0)*px; Ys=(Y-y0)*px; zb=np.full((h,w),-1e9,np.float64); zfill(Xs,Ys,Z,T[st],w,h,zb)
            if ground is not None: GP,GT=ground; zfill((GP@R-x0)*px,(GP@U-y0)*px,-(GP@f),GT,w,h,zb)
            nd=-(n@f); o=vis[st].copy(); seen(Xs,Ys,Z,T[st],nd[st],w,h,zb,.016,o); vis[st]=o
            for k,i in enumerate(ids): # each thing against the set and itself
                if i==0: continue
                s=order[starts[k]:starts[k+1] if k+1<len(ids) else len(order)]
                if vis[s].all(): continue
                q=T[s]; vx=q.ravel(); a0,a1=max(0,int(Xs[vx].min())-1),min(w,int(Xs[vx].max())+2); b0,b1=max(0,int(Ys[vx].min())-1),min(h,int(Ys[vx].max())+2); z2=zb[b0:b1,a0:a1].copy(); zfill(Xs-a0,Ys-b0,Z,q,a1-a0,b1-b0,z2); o=vis[s].copy(); seen(Xs-a0,Ys-b0,Z,q,nd[s],a1-a0,b1-b0,z2,.016,o); vis[s]=o
    return vis.astype(bool)
P=VV[:,:3]; pid=np.zeros(nt,np.int64); vid=np.zeros(nv,np.int64); 
for k,p in enumerate(PAT): pid[p['t'][0]:p['t'][1]]=k; vid[p['v'][0]:p['v'][1]]=k
p_id=np.array([p['id'] for p in PAT]); p_after=np.array([p['after'] for p in PAT]); p_kind=np.array([p['kind'] for p in PAT]); p_small=np.array([p['small'] for p in PAT]); p_tol=np.array([p['tol'] or .12 for p in PAT]); p_quad=np.array([p['quad'] for p in PAT]); p_prim=np.array([p['prim'] for p in PAT])
# ground of the village: a net over the finest heights
G=None
if not room:
    g=J['ground']; b=open(OUT+name+'.ground.bin','rb').read(); n=g['n']; GH=np.frombuffer(b,np.float32,n*n).reshape(n,n); GI=np.frombuffer(b,np.float32,n*n,offset=n*n*4).reshape(n,n); GS=cv2.GaussianBlur(GH,(0,0),1.6)
    def gh(x,z): return cv2.remap(GS,((x-g['x0'])/g['st']).astype(np.float32),((z-g['z0'])/g['st']).astype(np.float32),cv2.INTER_LINEAR)
    st=.5; gx=np.arange(-26.25,26.26,st); gz=np.arange(-31,21.51,st); X,Z=np.meshgrid(gx,gz); Y=gh(X,Z); e=.18; NX=(gh(X-e,Z)-gh(X+e,Z))/(2*e); NZ=(gh(X,Z-e)-gh(X,Z+e))/(2*e); NN=np.stack([NX,np.ones_like(NX),NZ],-1); NN/=np.linalg.norm(NN,axis=-1,keepdims=True); GP=np.stack([X,Y,Z],-1).reshape(-1,3).astype(np.float64); r,c=X.shape; q=np.arange(r*c).reshape(r,c); a,b_,c_,d=q[:-1,:-1].ravel(),q[:-1,1:].ravel(),q[1:,:-1].ravel(),q[1:,1:].ravel(); GT=np.stack([a,c_,b_,b_,c_,d],1).reshape(-1,3); G=(GP,GT)
tid=np.where(p_after[pid]>0,1000+p_id[pid],p_id[pid]); vis=visible(P,TT,tid,p_after[pid],16 if not room else 26,G); log('visible',vis.sum(),'of',nt)

# ------------------------------------------------------------------ cells: which picture shows them
P=VV[:,:3].copy(); NR=VV[:,3:6].copy(); UD=VV[:,6:8].copy()
if room: # nothing beyond what the window can show
    b0=P[TT].min(1); b1=P[TT].max(1); vis&=(b1[:,0]>-13.6)&(b0[:,0]<13.6)&(b1[:,2]>-10.9)&(b0[:,2]<11.2)
T=TT[vis]; C=TC[vis]; TP=pid[vis]
# the ground joins as squares of 8 by 8 cells
if G is not None:
    GP,GT=G; r,c=X.shape; cell=np.arange(len(GT))//2; ci=cell%(c-1); cj=cell//(c-1); blk=(cj//8)*1000+(ci//8); ub,bi=np.unique(blk,return_inverse=True); base=len(P); k0=len(PAT); newP=[];newN=[];newU=[];newT=[];newC=[];newTP=[]; NF=NN.reshape(-1,3); cb=C.max()+1; o=base
    ice=cv2.remap(cv2.GaussianBlur(GI,(0,0),2),((GP[:,0]-g['x0'])/g['st']).astype(np.float32).reshape(r,c),((GP[:,2]-g['z0'])/g['st']).astype(np.float32).reshape(r,c),cv2.INTER_LINEAR).ravel()
    for b in range(len(ub)):
        s=bi==b; t=GT[s]; u,inv=np.unique(t.ravel(),return_inverse=True); newP.append(GP[u]); newN.append(NF[u]); newU.append(np.stack([GP[u,0]-GP[u,0].min(),GP[u,2]-GP[u,2].min()],1)); newT.append(inv.reshape(-1,3)+o); newC.append(cell[s]+cb); newTP.append(np.full(s.sum(),k0+b)); o+=len(u); PAT.append(dict(mat='ground',fn='ground',id=0,after=0,kind=4 if ice[u].mean()>.5 else 2,small=0,tol=.2,quad=0,prim=2e6+b,sem='',c=[.8,.85,.95]))
    P=np.concatenate([P]+newP); NR=np.concatenate([NR]+newN); UD=np.concatenate([UD]+newU); T=np.concatenate([T]+newT); C=np.concatenate([C]+newC); TP=np.concatenate([TP]+newTP)
def attrs():
    global p_id,p_after,p_kind,p_small,p_tol,p_quad,p_prim,p_mat; p_id=np.array([p['id'] for p in PAT]); p_after=np.array([p['after'] for p in PAT]); p_kind=np.array([p['kind'] for p in PAT]); p_small=np.array([p['small'] for p in PAT]); p_tol=np.array([p['tol'] or .12 for p in PAT]); p_quad=np.array([p['quad'] for p in PAT]); p_prim=np.array([p['prim'] for p in PAT],np.int64); p_mat=np.array([p['mat'] for p in PAT])
attrs()
B7=np.array([(1/3,1/3,1/3),(.7,.15,.15),(.15,.7,.15),(.15,.15,.7),(.44,.44,.12),(.44,.12,.44),(.12,.44,.44)]); g_=[(i/7,j/7,1-(i+j)/7) for i in range(1,7) for j in range(1,7-i)]; B28=np.array(g_)
def probe(T,TP):
    """for each triangle: share seen in the whole picture, in the smashed one, and who stands in front"""
    a=P[T]; n=np.cross(a[:,1]-a[:,0],a[:,2]-a[:,0]); ar=np.linalg.norm(n,axis=1)/2; n/=np.maximum(2*ar,1e-12)[:,None]; face=-(n@FF); fa=np.zeros(len(T)); fb=np.zeros(len(T)); who=np.zeros(len(T),np.int64); tol=p_tol[TP]
    for big,Bq in ((False,B7),(True,B28)):
        s=np.nonzero((ar>.35)==big)[0]
        if not len(s): continue
        pts=np.einsum('kq,tqc->tkc',Bq,a[s]).reshape(-1,3); k=len(Bq); x,y=VF.uv(pts); oa=VF.off(pts,x,y).reshape(-1,k); ob=VB.off(pts,x,y).reshape(-1,k); tl=tol[s][:,None]; A_=np.abs(oa)<tl; B_=np.abs(ob)<tl; fa[s]=A_.mean(1); fb[s]=(A_|B_).mean(1); xi=np.clip(x.astype(int),0,HW-1); yi=np.clip(y.astype(int),0,HH-1); w=own[yi,xi].reshape(-1,k); w=np.where((~A_)&B_,w,0)
        for q in range(k): who[s]=np.where(w[:,q]>0,w[:,q],who[s])
    return fa,fb,who,face,ar
fa,fb,who,face,ar=probe(T,TP)
# big flat sides that are only partly in the picture are cut into smaller ones
qs=np.unique(TP[p_quad[TP]>0]); cut=0; keep=np.ones(len(T),bool); addT=[];addC=[];addTP=[]; Pn=[];Nn=[];Un=[]; o=len(P); cn=C.max()+1; byp={}; 
for t in np.nonzero(p_quad[TP]>0)[0]: byp.setdefault(TP[t],[]).append(t)
for k,ts in byp.items():
    f=fa[ts].mean() if not p_after[k] else fb[ts].mean(); vs=np.unique(T[ts]); 
    if len(vs)!=4: continue
    u=UD[vs]; w,h=np.ptp(u[:,0]),np.ptp(u[:,1]); fo=face[ts].mean()
    if max(w,h)<1.3 or w*h<.5 or not(.06<f<.93) or fo<.1: continue
    ou=u[:,0]>u[:,0].mean(); ov=u[:,1]>u[:,1].mean(); q=[vs[np.nonzero((ou==a)&(ov==b))[0]] for a,b in((0,0),(1,0),(0,1),(1,1))]
    if any(len(z)!=1 for z in q): continue
    q=[z[0] for z in q]; sz=1.05; nu,nv_=max(1,round(w/sz)),max(1,round(h/sz)); a=np.linspace(0,1,nu+1); b=np.linspace(0,1,nv_+1); A_,B_=np.meshgrid(a,b); W4=np.stack([(1-A_)*(1-B_),A_*(1-B_),(1-A_)*B_,A_*B_],-1).reshape(-1,4); Pn.append(W4@P[q]); Nn.append(W4@NR[q]); Un.append(W4@UD[q]); i=np.arange((nu+1)*(nv_+1)).reshape(nv_+1,nu+1)+o; o+=i.size
    a_,b_,c_,d_=i[:-1,:-1].ravel(),i[:-1,1:].ravel(),i[1:,:-1].ravel(),i[1:,1:].ravel(); t2=np.stack([a_,b_,d_,a_,d_,c_],1).reshape(-1,3); t0_=T[ts[0]]; n0=np.cross(P[t0_[1]]-P[t0_[0]],P[t0_[2]]-P[t0_[0]]); p4=Pn[-1]; tt=t2[0]-(o-i.size); n1=np.cross(p4[tt[1]]-p4[tt[0]],p4[tt[2]]-p4[tt[0]])
    if n0@n1<0: t2=t2[:,::-1]
    addT.append(t2); addC.append(np.repeat(np.arange(len(a_)),2)+cn); cn+=len(a_); addTP.append(np.full(len(t2),k)); keep[ts]=False; cut+=1
if cut: P=np.concatenate([P]+Pn); NR=np.concatenate([NR]+Nn); UD=np.concatenate([UD]+Un); T=np.concatenate([T[keep]]+addT); C=np.concatenate([C[keep]]+addC); TP=np.concatenate([TP[keep]]+addTP)
fa,fb,who,face,ar=probe(T,TP); log('cut',cut,'sides; tris',len(T))
# by cell
uc,ci=np.unique(C,return_inverse=True); w=np.maximum(ar,1e-6); cw=np.bincount(ci,w); cA=np.bincount(ci,w*fa)/cw; cB=np.bincount(ci,w*fb)/cw; cF=np.bincount(ci,w*face)/cw; cP=np.zeros(len(uc),np.int64); cP[ci]=TP; cW=np.zeros(len(uc),np.int64); cW[ci]=np.maximum(cW[ci],who)
thing_r=np.array([0]+[t['r'] if not t.get('hang') else .1 for t in D['things']]); set_=(p_id[cP]==0); aft=p_after[cP]>0
page=np.full(len(uc),1); fc=cF>.09                      # 0: the flat picture, 1: a page of its own, 2: both, by whether the thing in front still stands
page[fc&~set_&~aft&(cA>=(.985 if room else .85))]=0; page[fc&aft&(cB>=.6)]=0; isg_=p_mat[cP]=='ground'; need=np.where(isg_,.985,.965 if room else .90); page[fc&set_&(cB>=need)&((cA>=.55)|(thing_r[cW]<1.))]=0; two=fc&set_&(page==1)&(cB>=need)&(cW>0); page[two]=2
# small things borrow the side they do show
pr=p_prim[cP]; sm=p_small[cP]>0; shown=np.zeros(len(uc),bool); up,ip=np.unique(pr,return_inverse=True); has=np.bincount(ip,(page==0)&sm)>0; cu0=np.full((len(uc),2),1e9); cu1=np.full((len(uc),2),-1e9)
for q in range(3): np.minimum.at(cu0,ci,UD[T[:,q]]); np.maximum.at(cu1,ci,UD[T[:,q]])
thin=(cu1-cu0).min(1); hasA=np.bincount(ip,page==0)>0; matc=p_mat[cP]; stripe=(matc=='cloth')&(np.array([p['fn'] for p in PAT])[cP]=='rbox')&((cu1-cu0).max(1)>.8)&(cF>.09); borrow=(page==1)&~stripe&((sm&has[ip])|((thin<np.where(np.isin(matc,['stone','wood','planks','iron','cloth','paint']),.27,.17))&hasA[ip])); page[borrow]=3
sem_=np.array([p.get('sem','') for p in PAT]); flat=(page==1)&((np.char.find(sem_.astype(str),'firTree')>=0)[cP]|((sm)&(thin<.05))); page[flat]=4
log('cells',len(uc),'picture',(page==0).sum(),'own page',(page==1).sum(),'both',two.sum(),'borrowed',borrow.sum(),'flat',flat.sum())
tpage=page[ci]; tw=cW[ci]
def uvA(p): return np.stack([(p[:,0]-M['x0'])/(M['x1']-M['x0']),(p[:,1]*CP-p[:,2]*SP-M['v0'])/(M['v1']-M['v0'])],1)
def snap(p,pos,tol,R=4,conf=None,lamp=None,dark=None): # corner -> the nearest spot of the picture that really shows it
    x,y=VF.uv(p); xi=np.clip(x.astype(int),0,HW-1); yi=np.clip(y.astype(int),0,HH-1); best=np.full(len(p),1e9); bx=x.copy(); by=y.copy()
    for dy in range(-R,R+1):
        for dx in range(-R,R+1):
            X_=np.clip(xi+dx,0,HW-1); Y_=np.clip(yi+dy,0,HH-1); q=pos[Y_,X_]; t=np.abs((p-q)@FF); d=math.hypot(dx,dy); s=d+np.where(t<tol,0,50+t)+(0 if conf is None else np.where(conf[Y_,X_]>.5,0,2.5))+(0 if lamp is None else np.where(lamp[Y_,X_]&dark,60,0)); m=s<best; best=np.where(m,s,best); bx=np.where(m&(d>0),X_+.5,np.where(m,x,bx)); by=np.where(m&(d>0),Y_+.5,np.where(m,y,by))
    ok=best<50; return np.stack([np.where(ok,bx,x)/HW,1-np.where(ok,by,y)/HH],1),ok

# ------------------------------------------------------------------ the page of hidden sides
RHO=float(os.environ.get('RHO',40 if not room else 46)); PAD=2
s_=np.nonzero((tpage==1)|(tpage==2))[0]; ts=T[s_]; tp=TP[s_]
# pieces that hang together within one patch
par=np.arange(len(P)); 
@njit(cache=True)
def unite(par,T):
    def f(a):
        while par[a]!=a: par[a]=par[par[a]]; a=par[a]
        return a
    for t in range(len(T)):
        a=f(T[t,0]); b=f(T[t,1]); c=f(T[t,2]); m=min(a,b,c); par[a]=m; par[b]=m; par[c]=m
    for i in range(len(par)): par[i]=f(i)
unite(par,ts); root=par[ts[:,0]]; ur,ri=np.unique(root,return_inverse=True); nc=len(ur); vx=np.unique(ts.ravel()); comp=np.full(len(P),-1); comp[vx]=np.searchsorted(ur,par[vx]); cv=comp[vx]
umin=np.full((nc,2),1e9); umax=np.full((nc,2),-1e9); np.minimum.at(umin,cv,UD[vx]); np.maximum.at(umax,cv,UD[vx]); cpatch=np.zeros(nc,np.int64); cpatch[ri]=tp; carea=np.bincount(ri,ar[s_],minlength=nc); cface=np.bincount(ri,ar[s_]*face[s_],minlength=nc)/np.maximum(carea,1e-9)
rho=np.full(nc,RHO); rho[p_small[cpatch]>0]*=.8; ext=np.maximum(umax-umin,1e-3); pm=p_mat[cpatch]; rho=np.where(pm=='ground',RHO*.8,rho); rho=np.where(np.isin(pm,['snow','ice']),RHO*.62,rho); rho=np.where(pm=='plaster',RHO*(.5 if not room else .48),rho)
if room:
    ncv=np.maximum(np.bincount(cv,minlength=nc),1); ccp=np.stack([np.bincount(cv,P[vx,k],minlength=nc)/ncv for k in range(3)],1); ccn=np.stack([np.bincount(cv,NR[vx,k],minlength=nc)/ncv for k in range(3)],1); hw,hd=J['W']/2,J['D']/2
    outer=((np.abs(ccp[:,0])>hw+.1)&(ccn[:,0]*np.sign(ccp[:,0])>.6))|((ccp[:,2]<-hd-.1)&(ccn[:,2]<-.6))|(ccn[:,1]<-.8); far=(pm=='snow')&(ext.max(1)>3); rho=np.where(outer,rho*.3,np.where(far,rho*.5,rho)); log('outer',int(outer.sum()),'far snow',int(far.sum()))
size=np.ceil(ext*rho[:,None]).astype(int)+2*PAD+1; size=np.maximum(size,2*PAD+2)
log('own page: pieces',nc,'Mpx',round((size[:,0]*size[:,1]).sum()/1e6,2)); by={}
for k in np.unique(p_mat[cpatch]): m=p_mat[cpatch]==k; by[k]=(int(m.sum()),round((size[m,0]*size[m,1]).sum()/1e6,3))
print(sorted(by.items(),key=lambda q:-q[1][1])[:16])

# ------------------------------------------------------------------ pack: shelves, tallest first
def pack(size,W):
    o=np.lexsort((-size[:,0],-size[:,1])); at=np.zeros((len(size),2),np.int64); x=y=rh=0; shelves=[]
    for k in o:
        w,h=size[k]; done=False
        for sh in shelves[-60:]:
            if W-sh[1]>=w and sh[2]>=h: at[k]=(sh[1],sh[0]); sh[1]+=w; done=True; break
        if done: continue
        at[k]=(0,y); shelves.append([y,w,h]); y+=h
    return at,y
SW=int(os.environ.get('SW',4096 if not room else 1024)); SHM=int(os.environ.get('SHM',2048 if not room else 1024)); scale=1.
for it in range(12):
    r2=rho*scale; size=np.maximum(np.ceil(ext*r2[:,None]).astype(int)+2*PAD+1,2*PAD+2); size[:,0]=np.minimum(size[:,0],SW); at,hgt=pack(size,SW)
    if hgt<=SHM-8: break
    scale*=max(.86,math.sqrt((SHM-8)/hgt)*.985)
rho=r2; log('packed',SW,'x',hgt,'density',round(RHO*scale,1),'fill',round((size[:,0]*size[:,1]).sum()/SW/hgt,2)); SH_=SHM
# every spot of the page: where it is in space
@njit(cache=True)
def paint(px,py,T,Pm,Nm,comp,w,h,wp,wn,wc,wt):
    for t in range(len(T)):
        a,b,c=T[t]; x0,y0,x1,y1,x2,y2=px[a],py[a],px[b],py[b],px[c],py[c]; ar=(x1-x0)*(y2-y0)-(x2-x0)*(y1-y0)
        if abs(ar)<1e-7: continue
        l0=math.hypot(x2-x1,y2-y1); l1=math.hypot(x0-x2,y0-y2); l2=math.hypot(x1-x0,y1-y0); A=abs(ar); e0=1.8*l0/A; e1=1.8*l1/A; e2=1.8*l2/A
        i0=max(0,int(min(x0,x1,x2)-2)); i1=min(w-1,int(max(x0,x1,x2)+2)); j0=max(0,int(min(y0,y1,y2)-2)); j1=min(h-1,int(max(y0,y1,y2)+2))
        for j in range(j0,j1+1):
            for i in range(i0,i1+1):
                X=i+.5; Y=j+.5; u=((x1-X)*(y2-Y)-(x2-X)*(y1-Y))/ar; v=((x2-X)*(y0-Y)-(x0-X)*(y2-Y))/ar; q=1-u-v
                if u<-e0 or v<-e1 or q<-e2: continue
                out=max(0.,-min(u/e0,v/e1,q/e2)) if (u<0 or v<0 or q<0) else 0.
                if out<wt[j,i]:
                    wt[j,i]=out; wc[j,i]=comp[a]; 
                    u=min(max(u,0.),1.); v=min(max(v,0.),1.); q=min(max(q,0.),1.); s=u+v+q; u/=s; v/=s; q/=s
                    for k in range(3): wp[j,i,k]=u*Pm[a,k]+v*Pm[b,k]+q*Pm[c,k]; wn[j,i,k]=u*Nm[a,k]+v*Nm[b,k]+q*Nm[c,k]
SU=np.zeros((len(P),2)); c_=comp[vx]; SU[vx]=(UD[vx]-umin[c_])*rho[c_][:,None]+at[c_]+PAD+.5
wp=np.zeros((SH_,SW,3),np.float32); wn=np.zeros((SH_,SW,3),np.float32); wc=np.full((SH_,SW),-1,np.int32); wt=np.full((SH_,SW),9.,np.float32); paint(SU[:,0],SU[:,1],ts,P,NR,comp,SW,SH_,wp,wn,wc,wt); jj,ii=np.nonzero(wc>=0); PP=wp[jj,ii].astype(np.float64); NNt=wn[jj,ii].astype(np.float64); NNt/=np.maximum(np.linalg.norm(NNt,axis=1,keepdims=True),1e-9); cc=wc[jj,ii]; kp=cpatch[cc]; isT=p_id[kp]>0; isA=p_after[kp]>0; tl=p_tol[kp]; isTwo=np.zeros(nc,bool); isTwo[ri]=tpage[s_]==2; isTwo=isTwo[cc]; log('spots',len(PP))
def gather(views,sel,W=None,C_=None,L_=None):
    for v in views:
        x,y=v.uv(PP[sel]); o=np.abs(v.off(PP[sel],x,y)); fc=np.clip(-(NNt[sel]@v.f),0,1); vis_=np.clip(1.6-o/(tl[sel]*.8),0,1); w=vis_*(np.maximum(fc-.06,0)**1.6)*(v.px/44)**.7*v.conf[np.clip(y.astype(np.int64),0,v.h-1),np.clip(x.astype(np.int64),0,v.w-1)]; k=np.nonzero(w>1e-4)[0]
        if not len(k): continue
        mx=x[k].astype(np.float32)-.5; my=y[k].astype(np.float32)-.5; n=len(k); r=int(math.ceil(n/8192)); pad=r*8192-n; mx=np.pad(mx,(0,pad)).reshape(r,8192); my=np.pad(my,(0,pad)).reshape(r,8192); col=cv2.remap(v.col,mx,my,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE).reshape(-1,3)[:n]; sh=cv2.remap(v.share,mx,my,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE).reshape(-1,3)[:n]; ww=(w[k]**2)[:,None]; g=sel[k]; C_[g]+=ww*col.astype(np.float64)**2.2; L_[g]+=ww*sh; W[g]+=ww[:,0]
m=len(PP); W1=np.zeros(m); C1=np.zeros((m,3)); L1=np.zeros((m,3)); allw=np.nonzero(~isA)[0]; gather(views_w,allw,W1,C1,L1)
W2=np.zeros(m); C2=np.zeros((m,3)); L2=np.zeros((m,3)); st=np.nonzero(~isT|isA)[0]; gather(views_b,st,W2,C2,L2); use2=(W1<1e-3)&(W2>1e-3)
if not room: # ground behind and under things: the sharp cobbles of the smashed picture, with the shade that the side views saw there
    a=np.nonzero((p_mat[kp]=='ground')&(W1>1e-3)&(W2>1e-3))[0]; I1=np.zeros((SH_,SW,3),np.float32); I2=I1.copy(); Mb=np.zeros((SH_,SW),np.float32); I1[jj[a],ii[a]]=C1[a]/W1[a][:,None]; I2[jj[a],ii[a]]=C2[a]/W2[a][:,None]; Mb[jj[a],ii[a]]=1; n_=0
    for c in np.unique(cc[a]):
        x,y=at[c]; w,h=size[c]; sg=max(1.5,.20*rho[c]); m_=Mb[y:y+h,x:x+w]; b_=cv2.GaussianBlur(m_,(0,0),sg)+1e-4; q1=cv2.GaussianBlur(I1[y:y+h,x:x+w]*m_[...,None],(0,0),sg)/b_[...,None]; q2=cv2.GaussianBlur(I2[y:y+h,x:x+w]*m_[...,None],(0,0),sg)/b_[...,None]; l1=q1@np.float32([.3,.55,.15]); l2=q2@np.float32([.3,.55,.15]); r_=np.clip((l1+.004)/(l2+.004),.25,1.8)[...,None]; I1[y:y+h,x:x+w]=np.where(m_[...,None]>0,I2[y:y+h,x:x+w]*r_,I1[y:y+h,x:x+w]); n_+=1
    C1[a]=I1[jj[a],ii[a]].astype(np.float64)*W1[a][:,None]; log('sharp ground in',n_,'pieces',len(a),'spots'); del I1,I2,Mb
W1=np.where(use2,W2,W1); C1=np.where(use2[:,None],C2,C1); L1=np.where(use2[:,None],L2,L1)
known=W1>1e-3; col=np.zeros((m,3)); shr=np.zeros((m,3)); col[known]=C1[known]/W1[known][:,None]; shr[known]=L1[known]/W1[known][:,None]; log('known',round(known.mean(),3),'of the spots')
# fill what no picture shows: first within the piece, then from the same stuff nearby, darker
pg=np.zeros((SH_,SW,3),np.float32); ps=np.zeros((SH_,SW,3),np.float32); kn=np.zeros((SH_,SW),np.float32); pg[jj,ii]=col; ps[jj,ii]=shr; kn[jj,ii]=known; nk=np.bincount(cc,known,minlength=nc); nt_=np.bincount(cc,minlength=nc); frac=nk/np.maximum(nt_,1)
matI={k:i for i,k in enumerate(np.unique(p_mat))}; cm=np.array([matI[k] for k in p_mat[cpatch]]); ccen=np.stack([np.bincount(cc,PP[:,k],minlength=nc) for k in range(3)],1)/np.maximum(nt_,1)[:,None]; mcol=np.stack([np.bincount(cc[known],col[known,k],minlength=nc) for k in range(3)],1)/np.maximum(nk,1)[:,None]; mshr=np.stack([np.bincount(cc[known],shr[known,k],minlength=nc) for k in range(3)],1)/np.maximum(nk,1)[:,None]
from scipy.spatial import cKDTree
fcol=np.zeros((nc,3)); fshr=np.zeros((nc,3)); good=nk>6
for k in range(len(matI)):
    a=np.nonzero(good&(cm==k))[0]; b=np.nonzero(~good&(cm==k))[0]
    if not len(b): continue
    src=a if len(a) else np.nonzero(good)[0]
    if not len(src): fcol[b]=.01; fshr[b]=(.6,.4,0); continue
    q=min(6,len(src)); d,i=cKDTree(ccen[src]).query(ccen[b],k=q); d=np.atleast_2d(d.reshape(len(b),q)); i=np.atleast_2d(np.reshape(i,(len(b),q))); w=1/(d+.3)**2; w/=w.sum(1,keepdims=True); fcol[b]=(mcol[src[i]]*w[...,None]).sum(1)*(.62 if len(a) else .3); fshr[b]=(mshr[src[i]]*w[...,None]).sum(1)
for c in np.nonzero(good&(frac<.999))[0]:
    x,y=at[c]; w,h=size[c]; K_=kn[y:y+h,x:x+w]; a=pg[y:y+h,x:x+w]; b=ps[y:y+h,x:x+w]; s=a*0; t=b*0; k=K_*0+1e-12
    for sg,ww in ((.8,1.),(2.5,.02),(8,3e-4),(25,3e-6),(80,1e-8)): 
        if sg>max(w,h)*1.5: break
        s+=ww*cv2.GaussianBlur(a*K_[...,None],(0,0),sg).reshape(s.shape); t+=ww*cv2.GaussianBlur(b*K_[...,None],(0,0),sg).reshape(t.shape); k+=ww*cv2.GaussianBlur(K_,(0,0),sg)
    e=K_<.5; f_=np.where((k>1e-11)[...,None],s/k[...,None],mcol[c]); a[e]=(f_*.9)[e]; b[e]=np.where((k>1e-11)[...,None],t/k[...,None],mshr[c])[e]
bad=~good[cc]; pg[jj[bad],ii[bad]]=fcol[cc[bad]]; ps[jj[bad],ii[bad]]=fshr[cc[bad]]
if not room: # the land under houses: seen when a house folds away. Its colour runs in from around it
    r8=8.; gw,gh_=int(56*r8),int(56*r8); gx0,gz0=-28.,-33.; q=pB[::2,::2].reshape(-1,3); cB=(BB[::2,::2].reshape(-1,3))**2.2; sB=Lbig[::2,::2].reshape(-1,3); ok=(np.abs(q[:,0])<27)&(q[:,2]>-32)&(q[:,2]<22); q,cB,sB=q[ok],cB[ok],sB[ok]; n_=len(q); r_=int(math.ceil(n_/8192)); pd_=r_*8192-n_; hg=gh(np.pad(q[:,0].astype(np.float64),(0,pd_)).reshape(r_,8192),np.pad(q[:,2].astype(np.float64),(0,pd_)).reshape(r_,8192)).ravel()[:n_]; lm=(cB*[.3,.55,.15]).sum(-1); ok=(np.abs(q[:,1]-hg)<.10)&(lm>.13); q,cB,sB=q[ok],cB[ok],sB[ok]
    ix=((q[:,0]-gx0)*r8).astype(int)+gw*((q[:,2]-gz0)*r8).astype(int); n=np.bincount(ix,minlength=gw*gh_).astype(np.float32); Mc=np.stack([np.bincount(ix,cB[:,k],minlength=gw*gh_) for k in range(3)]+[np.bincount(ix,sB[:,k],minlength=gw*gh_) for k in range(3)],-1).astype(np.float32); n=n.reshape(gh_,gw); Mc=Mc.reshape(gh_,gw,6); hs=np.zeros((gh_,gw),np.float32)
    acc=np.zeros_like(Mc); wt_=np.zeros_like(n)+1e-12
    for sg,ww in ((1.5,1.),(5,.03),(14,1e-3),(40,1e-5),(110,1e-8)): acc+=ww*np.dstack([cv2.GaussianBlur(Mc[...,k],(0,0),sg) for k in range(6)]); wt_+=ww*cv2.GaussianBlur(n,(0,0),sg)
    Gm=acc/wt_[...,None]; rn=np.random.default_rng(3); nz=cv2.GaussianBlur(rn.random((gh_,gw)).astype(np.float32),(0,0),1.2); nz=(nz-nz.mean())/nz.std()*.05; nz2=cv2.GaussianBlur(rn.random((gh_,gw)).astype(np.float32),(0,0),7); nz2=(nz2-nz2.mean())/nz2.std()*.07; Gm[...,:3]*=(1+nz+nz2)[...,None]
    isg=(p_mat[kp]=='ground')&(~known); a=np.nonzero(isg)[0]; mx=((PP[a,0]-gx0)*r8-.5).astype(np.float32); my=((PP[a,2]-gz0)*r8-.5).astype(np.float32); m_=len(a); r_=int(math.ceil(m_/8192)); pad=r_*8192-m_; g6=np.concatenate([cv2.remap(Gm[...,:3],np.pad(mx,(0,pad)).reshape(r_,8192),np.pad(my,(0,pad)).reshape(r_,8192),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE).reshape(-1,3)[:m_],cv2.remap(Gm[...,3:],np.pad(mx,(0,pad)).reshape(r_,8192),np.pad(my,(0,pad)).reshape(r_,8192),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE).reshape(-1,3)[:m_]],1); pg[jj[a],ii[a]]=g6[:,:3]; ps[jj[a],ii[a]]=g6[:,3:]
log('filled')
# one plain spot for each stuff, for pieces too small to matter
plain={}; py=hgt+1
fl=np.nonzero(tpage==4)[0]; mats=np.unique(p_mat[TP[fl]]) if len(fl) else []; X0=0
for k in mats:
    g_=good&(cm==matI[k]); a=mcol[g_].mean(0)*.6 if g_.any() else np.array([PAT[TP[fl[p_mat[TP[fl]]==k][0]]]['c']])[0]*.05; sh=mshr[g_].mean(0) if g_.any() else np.array([.6,.4,0]); 
    if k=='bark': a=np.array([.012,.010,.012])
    y0=min(py,SH_-7); pg[y0:y0+6,X0:X0+6]=a; ps[y0:y0+6,X0:X0+6]=sh; wc[y0:y0+6,X0:X0+6]=0; plain[k]=((X0+3)/SW,1-(y0+3)/SH_); X0+=6
# edges grow a little so small versions of the page do not bleed
hole=wc<0; img=pg.copy(); shp=ps.copy(); mk=(~hole).astype(np.float32)
for sg in (1.,2.,4.,9.): w_=cv2.GaussianBlur(mk,(0,0),sg)[...,None]; q=cv2.GaussianBlur(pg*mk[...,None],(0,0),sg)/np.maximum(w_,1e-6); q2=cv2.GaussianBlur(ps*mk[...,None],(0,0),sg)/np.maximum(w_,1e-6); e=hole&(w_[...,0]>.02); img[e]=q[e]; shp[e]=q2[e]; hole&=~e
img[hole]=(.02,.03,.06); s8=(np.clip(img,0,1)**(1/2.2)*255+.5).astype(np.uint8); os.makedirs(SITE,exist_ok=True); cv2.imwrite(SITE+name+'_s.webp',s8[...,::-1],[cv2.IMWRITE_WEBP_QUALITY,int(os.environ.get('QS',80))]); sm_=cv2.resize(shp,(SW//4,SH_//4),interpolation=cv2.INTER_AREA); sm_/=np.maximum(sm_.sum(-1,keepdims=True),1e-6); cv2.imwrite(SITE+name+'_sl.webp',(sm_[...,::-1]*255+.5).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,82]); log('page saved',os.path.getsize(SITE+name+'_s.webp')//1024,'KB')
# ------------------------------------------------------------------ feet: what folds away together at the window's edges
FEET=[[0,0,0,-1]]; OB_T=np.zeros(N+1,np.int64); trees=[t for t in J['trees'] if t['id']==0]
if not room:
    HS=D['houses']; g1=lambda x,z: float(gh(np.array([[x]]),np.array([[z]]))[0,0]); hb=N+1; tree_i=[i for i,t in enumerate(D['things']) if t['k']=='greattree'][0]+1
    def house_of(x,z,mx=1.7,mz=2.3):
        for i,h in enumerate(HS):
            c,s_=math.cos(h['r']),math.sin(h['r']); dx,dz=x-h['x'],z-h['z']; lx,lz=c*dx-s_*dz,s_*dx+c*dz
            if abs(lx)<h['w']/2+mx and -h['d']/2-1.6<lz<h['d']/2+mz: return hb+i
        if abs(x)<6.5 and z<-15.8: return hb+8
        if math.hypot(x-5.4,z-2.8)<2: return hb+9
        return 0
    for i,t in enumerate(D['things']):
        FEET.append([t['x'],g1(t['x'],t['z']),t['z'],min(t['r'],4) if not t.get('hang') else 2.6]); OB_T[i+1]=tree_i if t['k']=='string' else house_of(t['x'],t['z'],.6,.6) if t['k'] in('window','door') else 0 if t['k']=='fence' else i+1
    FEET[tree_i][3]=3.8
    for h in HS: FEET.append([h['x'],g1(h['x'],h['z']),h['z'],3.9])
    FEET+= [[0,g1(0,-20),-23.,6.],[5.4,g1(5.4,2.8),2.8,1.4]]; tb=len(FEET)
    for t in trees: FEET.append([t['p'][0],g1(t['p'][0],t['p'][2]),t['p'][2],t['h']*.33])
    TK=cKDTree(np.array([[t['p'][0],t['p'][2]] for t in trees]))
pcen=np.zeros((len(PAT),3)); pn=np.zeros(len(PAT)); vv=T.ravel(); vpq=np.repeat(TP,3); 
for k in range(3): pcen[:,k]=np.bincount(vpq,P[vv,k],minlength=len(PAT))
pn=np.maximum(np.bincount(vpq,minlength=len(PAT)),1); pcen/=pn[:,None]; p_ob=np.zeros(len(PAT),np.int64)
if not room:
    for k in np.unique(TP):
        if p_mat[k]=='ground': continue
        if p_id[k]: p_ob[k]=OB_T[p_id[k]]
        elif 'firTree' in PAT[k].get('sem',''): p_ob[k]=tb+TK.query(pcen[k][[0,2]])[1]
        else: p_ob[k]=house_of(pcen[k][0],pcen[k][2])
# ------------------------------------------------------------------ corners with their places in the pictures
ids=p_id[TP]; aft_t=p_after[TP]>0; base_id=np.where(aft_t,512+ids,ids); T3=[];PG=[];ID=[]
one=tpage!=2; T3.append(T[one]); PG.append(tpage[one]); ID.append(base_id[one]); tq=np.nonzero(tpage==2)[0]; T3+= [T[tq],T[tq]]; PG+=[np.ones(len(tq),int),np.zeros(len(tq),int)]; ID+=[1024+tw[tq],512+tw[tq]]; KN=np.concatenate([p_kind[TP[one]],p_kind[TP[tq]],p_kind[TP[tq]]]); MT_=np.concatenate([TP[one],TP[tq],TP[tq]]); T3=np.concatenate(T3); PG=np.concatenate(PG); ID=np.concatenate(ID)
key=T3.ravel()*8+np.repeat(PG,3); key2=np.stack([key,np.repeat(ID,3),np.repeat(KN,3)],1); u,inv=np.unique(key2,axis=0,return_inverse=True); inv=inv.reshape(-1); F3=inv.reshape(-1,3); vi=u[:,0]//8; vp=u[:,0]%8; vid_=u[:,1]; vk=u[:,2]; vpat=np.zeros(len(u),np.int64); vpat[F3.ravel()]=np.repeat(MT_,3); UV=np.zeros((len(u),2)); PV=P[vi]; NV=NR[vi]
a=vp==0; stat=(vid_==0)|(vid_>=512); clean=np.ones(len(u),bool); dark_=(np.array([(np.array(p['c'])*[.3,.55,.15]).sum() for p in PAT])<.3)[vpat]; q=np.nonzero(a&stat)[0]; UV[q],clean[q]=snap(PV[q],VB.pos,p_tol[vpat[q]],4,VB.conf,VB.lamp,dark_[q]); q=np.nonzero(a&~stat)[0]; UV[q],clean[q]=snap(PV[q],VF.pos,p_tol[vpat[q]],4,VF.conf,VF.lamp,dark_[q]); q=vp==1; UV[q]=np.stack([SU[vi[q],0]/SW,1-SU[vi[q],1]/SH_],1)
q=np.nonzero(vp==4)[0]; 
if len(q): UV[q]=np.array([plain[k] for k in p_mat[vpat[q]]])
prv=p_prim[vpat]; bq=np.nonzero((vp==3)|(a&~clean))[0]; aq=np.nonzero(a&clean)[0]; log('corners without a clean spot',int((a&~clean).sum())) # those take the colour of a neighbour close by that has one
if len(aq)==0: aq=np.nonzero(a)[0]
oa=aq[np.argsort(prv[aq],kind='stable')]; pa=prv[oa]
for pr_ in np.unique(prv[bq]):
    b=bq[prv[bq]==pr_] if len(bq)<2000 else None
    break
aq0=np.nonzero(a)[0]; ob=bq[np.argsort(prv[bq],kind='stable')]; pb=prv[ob]; ub_,sb=np.unique(pb,return_index=True); sb=np.append(sb,len(pb))
for k,pr_ in enumerate(ub_):
    b=ob[sb[k]:sb[k+1]]; l,r_=np.searchsorted(pa,pr_),np.searchsorted(pa,pr_,'right'); c=oa[l:r_]
    if r_<=l:
        d_=b[vp[b]==3]; e_=aq0[prv[aq0]==pr_]
        if len(e_): UV[d_]=UV[e_[((PV[d_][:,None]-PV[e_][None])**2).sum(-1).argmin(1)]]
        else: UV[d_]=0
        continue
    d=((PV[b][:,None]-PV[c][None])**2).sum(-1); n_=(vp[b]==3)|(d.min(1)<.5); UV[b[n_]]=UV[c[d.argmin(1)]][n_]
if not room: # the great tree's ornaments hang a little clear of its boughs
    sm2=np.array(['bauble' in p.get('sem','') or p['mat'] in('gold','flame','wax') for p in PAT])[vpat]&(vid_==tree_i); d=PV[sm2]-np.array([0,0,-4.4]); l=np.hypot(d[:,0],d[:,2]); PV[sm2,0]+=d[:,0]/np.maximum(l,.3)*.17; PV[sm2,2]+=d[:,2]/np.maximum(l,.3)*.17
page01=np.where((vp==1)|(vp==4),1,0); flag=page01+2*vk; log('corners',len(u),'tris',len(F3))
vob=np.where(vid_>=1024,0,p_ob[vpat]); O=Out(); ce=PV[F3].mean(1); ts_=8.6 if not room else 60.; tx=np.floor((ce[:,0]+26)/ts_).astype(int); tz=np.floor((ce[:,2]+31)/ts_).astype(int)
def addtile(PV,NV,UV,F3,vid_,flag,sel,m,C_=None,ob=None):
    f=F3[sel]; uu,iv=np.unique(f.ravel(),return_inverse=True); O.add(PV[uu],NV[uu],UV[uu],iv.reshape(-1,3),vid_[uu],flag[uu],m,C=None if C_ is None else C_[uu],ob=ob[uu])
for k in sorted(set(zip(tx,tz))): addtile(PV,NV,UV,F3,vid_,flag,(tx==k[0])&(tz==k[1]),'set',ob=vob)
# ------------------------------------------------------------------ needles: every bough of every tree, folded along its spine, lit like the picture
IN=J['inst']; LC=json.load(open(OUT+'leaf.json')); lf=exr(OUT+'leaf_r.exr')['ViewLayer.Combined'].astype(np.float32); la=lf[...,3]; lrgb=lf[...,:3]/np.maximum(la,1e-3)[...,None]
alb={}
for k,(x,y,w,h,s,ox,oy) in LC.items(): a_=la[y:y+h,x:x+w]; alb[k]=(lrgb[y:y+h,x:x+w]*a_[...,None]).sum((0,1))/max(a_.sum(),1e-3)
KP=[(-.05,0,0),(1.05,-.015,0),(.26,-.07,.34),(.80,-.055,.30),(.26,-.07,-.34),(.80,-.055,-.30)]; KT=[(0,2,3),(0,3,1),(0,5,4),(0,1,5)]; KP2=[(-.05,0,0),(1.05,-.02,0),(.5,-.05,.36),(.5,-.05,-.36)]; KT2=[(0,2,1),(0,1,3)]; SP_=[(0,-.07,0),(0,.98,.0),(.25,.42,-.03),(-.25,.42,-.03)]; ST_=[(0,2,1),(0,1,3)]
rngk=np.random.default_rng(5); gnd0=lambda x,z: 0.
for t in [t for t in J['trees'] if room or t['h']>9]: # between the rings of the dressed trees more boughs grow, so the trunk stays hidden
    pt=np.array(t['p']); bs=[q for q in J['inst'] if q['k']=='bough' and q['id']==t['id'] and math.hypot(q['m'][12]-pt[0],q['m'][14]-pt[2])<t['h']*.3]; ring={}
    for q in bs: ring.setdefault(round(q['m'][13],1),[]).append(q)
    for y_,qs_ in ring.items():
        h_=(y_-pt[1])/t['h']
        if h_<(.2 if room else .42): continue
        for q in qs_:
            M4=np.array(q['m']).reshape(4,4).T; dl=math.pi/len(qs_)+rngk.uniform(-.12,.12); c_d,s_d=math.cos(dl),math.sin(dl); Ry=np.array([[c_d,0,s_d],[0,1,0],[-s_d,0,c_d]]); A3=Ry@M4[:3,:3]; o3=pt+Ry@(M4[:3,3]-pt)+np.array([0,.5*(.3 if not room else .2)*t['h']/11.5*(1 if not room else 11.5/3.8),0]); up_=.10+.35*max(0,h_-.7)/.3; X_,Y_,Z_=A3[:,0].copy(),A3[:,1].copy(),A3[:,2].copy(); lx_=np.linalg.norm(X_); X2=(math.cos(up_)*X_/lx_+math.sin(up_)*Y_/np.linalg.norm(Y_))*lx_*rngk.uniform(.86,1.0); m4=np.eye(4); m4[:3,0]=X2; m4[:3,1]=Y_; m4[:3,2]=Z_; m4[:3,3]=o3; IN.append(dict(q,m=[float(v) for v in m4.T.ravel()]))
log('boughs',len(IN))
lv=[];lu=[];ln=[];lt=[];li=[];lk=[];lz=[];o=0; cnt={'g':0,'w':0,'s':0}
for n,q in enumerate(IN):
    M4=np.array(q['m']).reshape(4,4).T; A3=M4[:3,:3]; org=M4[:3,3]; L_=np.linalg.norm(A3[:,0])
    if q['k']=='bough':
        big=L_>=1.35; var=int(q['e'])>>1; sn=int(q['e'])&1; c=f"{'b' if big else 'a'}{var}{sn}"; d_=A3[:,0]/L_
        if not q['id'] and not room and d_[2]<-.5 and abs(d_[0])<.75 and org[1]-gnd0(org[0],org[2])>.0 and rngk.random()<.8: continue
        kp,kt=(KP,KT) if (L_>.62 and q['id']) or room else (KP2,KT2); loc=np.array(kp); uvl=loc[:,[0,2]]; up=A3[:,1]/np.linalg.norm(A3[:,1]); nn=np.repeat((up*.8+A3[:,0]/L_*.45)[None],len(kp),0)
    else:
        sem=q['sem']; g_='g' if 'garland' in sem else 'w' if 'wreath' in sem else 's'; cnt[g_]+=1
        if cnt[g_]%(2 if g_!='w' else 3): continue
        c=f"s{n%3}{int(q['e']>.5)}"; kp,kt=SP_,ST_; loc=np.array(kp); loc=loc*np.array([1.35,1.2,1.]); uvl=np.array(SP_)[:,[0,1]]; z_=A3[:,2]/np.linalg.norm(A3[:,2]); nn=np.repeat((z_*.5+np.array([0,.6,.4]))[None],len(kp),0)
    x,y,w,h,s,ox,oy=LC[c]; pw=loc@A3.T+org; lu.append(np.stack([(x+np.clip((uvl[:,0]+ox)*s,1,w-1))/1024,1-(y+np.clip((uvl[:,1]+oy)*s,1,h-1))/1024],1)); lv.append(pw); ln.append(nn); lt.append(np.array(kt)+o); li.append(np.full(len(kp),q['id'])); lk.append(np.full(len(kp),n)); lz.append(np.repeat([(alb[c],sn if q['k']=='bough' else int(q['e']>.5))],1).tolist() if False else [(tuple(alb[c]),(int(q['e'])&1) if q['k']=='bough' else int(q['e']>.5))]*len(kp)); o+=len(kp)
if lv:
    LP=np.concatenate(lv); LU=np.concatenate(lu); LN=np.concatenate(ln); LT=np.concatenate(lt); LI=np.concatenate(li); LAB=np.array([z[0] for q in lz for z in q]); LSN=np.array([z[1] for q in lz for z in q])>0; m=len(LP); LC_=np.zeros((m,3)); LW=np.zeros(m); LS=np.zeros((m,3))
    for v in views_w:
        s=.13*v.px; lin=v.col.astype(np.float32)**2.2; gl=cv2.GaussianBlur(lin,(0,0),s); lu_=(lin*[.3,.55,.15]).sum(-1).astype(np.float32); m0=cv2.GaussianBlur(lu_,(0,0),s); br=np.clip((lu_-m0*.95)/(m0*.3+.004),0,1) if LSN.any() else np.clip((m0*1.0-lu_)/(m0*.35+.002),0,1); gl=(cv2.GaussianBlur(lin*br[...,None],(0,0),s)+gl*.02)/(cv2.GaussianBlur(br,(0,0),s)+.02)[...,None]; x,y=v.uv(LP); of=v.off(LP,x,y); r_=LP-LP.mean(0); w=np.clip(1.3-np.abs(of)/.55,0,1)*(1. if v is VF else .25); k=np.nonzero(w>.02)[0]; xi,yi=np.clip(x[k].astype(int),0,v.w-1),np.clip(y[k].astype(int),0,v.h-1); LC_[k]+=w[k][:,None]*gl[yi,xi]; LS[k]+=w[k][:,None]*v.share[yi,xi]; LW[k]+=w[k]
    kn_=LW>.05; Li=np.zeros((m,3)); Li[kn_]=LC_[kn_]/LW[kn_][:,None]; Sh=np.zeros((m,3)); Sh[kn_]=LS[kn_]/LW[kn_][:,None]; snowy=LSN if LSN.any() else np.ones(m,bool); src=np.nonzero(kn_&snowy)[0]
    if not LSN.any(): alb_=np.maximum(LAB,.02)*.62
    else: alb_=np.maximum(LAB*1.12,.05)
    lum=np.zeros((m,3)); lum[src]=Li[src]/alb_[src]; rest=np.setdiff1d(np.arange(m),src); d,i=cKDTree(LP[src]).query(LP[rest],k=5); w=1/(d+.15)**2; w/=w.sum(1,keepdims=True); dk=np.clip(1.05-.22*d.mean(1),.35,1)[:,None]; lum[rest]=(lum[src[i]]*w[...,None]).sum(1)*dk; Sh[rest]=(Sh[src[i]]*w[...,None]).sum(1); tip=np.concatenate([np.array([.50,1.06,.86,1.02,.86,1.02])[:len(q)] if len(q)==6 else np.array([.55,1.05,.95,.95]) for q in lv])[:,None]; lum=lum*tip; rgb=np.sqrt(np.clip(lum/4,0,1))*255; warm=(Sh[:,1]+Sh[:,2])/np.maximum(Sh.sum(1),1e-6); LCOL=np.concatenate([rgb,warm[:,None]*255],1); LN/=np.linalg.norm(LN,axis=1,keepdims=True); ce=LP[LT].mean(1); tl_=13. if not room else 60.; tx=np.floor((ce[:,0]+26)/tl_).astype(int); tz=np.floor((ce[:,2]+31)/tl_).astype(int); tx=np.clip(tx,-1,4); tz=np.clip(tz,-1,4); log('needles',len(LT))
    LO=np.zeros(m,np.int64)
    if not room:
        inst_o={}
        for n in np.unique(np.concatenate(lk)):
            q=IN[n]; org=np.array(q['m'])[12:15]
            inst_o[n]=OB_T[q['id']] if q['id'] else tb+TK.query(org[[0,2]])[1] if q['k']=='bough' else house_of(org[0],org[2])
        LO=np.array([inst_o[n] for n in np.concatenate(lk)])
    keepz=(ce[:,2]>-36)&(np.abs(ce[:,0])<31)&(ce[:,2]<22)
    for k in sorted(set(zip(tx[keepz],tz[keepz]))): addtile(LP,LN,LU,LT,LI,np.zeros(m),keepz&(tx==k[0])&(tz==k[1]),'leaf',LCOL,ob=LO)
# small lights, and the light that falls through each window
gl=[g for g in J['glow'] if room or (abs(g[0])<27 and -33<g[2]<22)]; ga=np.array(gl,np.float64).reshape(-1,9); 
for l in D['lamps']:
    if abs(l[4]-5.2)<.01 and not room: ga=np.concatenate([ga,[[l[0],l[1],l[2],5,1,.62,.25,0,1.]]])
gp=np.zeros((len(ga),4),np.int16); gp[:,:3]=np.clip(np.round(ga[:,:3]*600),-32767,32767); gp[:,3]=ga[:,7]; gc=np.zeros((len(ga),4),np.uint8); gc[:,:3]=np.clip(ga[:,4:7],0,1)**(1/2.2)*255; gc[:,3]=ga[:,3]; go=np.zeros(len(ga),np.int64)
if not room:
    for i,g in enumerate(ga):
        k=int(g[7]); go[i]=OB_T[k] if k else house_of(g[0],g[2])
        if not go[i] and not k and g[3]==2: d_,j_=TK.query([g[0],g[2]]); go[i]=tb+j_ if d_<3 else 0
gx_=np.zeros((len(ga),2),np.uint16); gx_[:,0]=go; gx_[:,1]=np.clip(ga[:,8]*1000,0,65535); od=np.lexsort((ga[:,2],ga[:,0],ga[:,3])); GLOW=dict(n=len(ga),p=O.put(pk(gp[od],2)),c=O.put(pk(gc[od],1)),x=O.put(pk(gx_[od],2))); log('lights',len(ga),np.bincount(ga[:,3].astype(int)))
O.write(SITE+name+'.bin',dict(glow=GLOW,place=name,s=[SW,SH_],feet=[[round(float(v),2) for v in f] for f in FEET]))
# ------------------------------------------------------------------ the owner map: red says whose shadow or shape lies there, green where the thing itself hides the set
cd_=H8[...,0]; dh=np.abs(H8[...,2].astype(int)-H8[...,1].astype(int))>3; hid=((cd_>0)&dh).astype(np.uint8); hid=cv2.morphologyEx(hid,cv2.MORPH_CLOSE,np.ones((3,3),np.uint8)); hid=cv2.dilate(hid,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(5,5))); soft=cv2.GaussianBlur(hid.astype(np.float32),(0,0),.8)
lab=(cd_>0).astype(np.uint8); dist,li=cv2.distanceTransformWithLabels(1-lab,cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL); lt2=np.zeros(li.max()+1,np.uint8); ys,xs=np.nonzero(lab); lt2[li[ys,xs]]=cd_[ys,xs]; grown=np.where(lab>0,cd_,np.where(dist<=2.5,lt2[li],0)).astype(np.uint8); cv2.imwrite(SITE+name+'_k.webp',cv2.merge([np.zeros_like(grown),(np.clip(soft*1.15,0,1)*255/17+.5).astype(np.uint8)*17,grown]),[cv2.IMWRITE_WEBP_QUALITY,101]); log('owner map',os.path.getsize(SITE+name+'_k.webp')//1024,'KB'); log('done')
