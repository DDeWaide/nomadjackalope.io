"""The mountains behind the village: a real height field seen from the valley, in moonlight. python gen/peaks.py -> site/vr/kn/peaks.webp
Azimuth -64..64 degrees across, height -4..20 degrees up; colour as the eye sees it at night, alpha where there is no sky."""
import numpy as np, math, cv2, sys, time
from numba import njit, prange
W,H=3072,576; A0,A1=-64.,64.; E0,E1=-4.,20.; SITE='/home/claude/work-kn/site/vr/kn/'; t0=time.time()
@njit(inline='always')
def h2(i,j,s):
    n=(i*374761393+j*668265263+s*982451653)&0xffffffff; n=((n^(n>>13))*1274126177)&0xffffffff; return ((n^(n>>16))&0xffffff)/16777216.
@njit(inline='always')
def gn(x,y,s):
    i=math.floor(x); j=math.floor(y); u=x-i; v=y-j; i=int(i); j=int(j); a=u*u*u*(u*(u*6-15)+10); b=v*v*v*(v*(v*6-15)+10); r=0.
    for dj in (0,1):
        for di in (0,1):
            t=h2(i+di,j+dj,s)*6.2831853; g=math.cos(t)*(u-di)+math.sin(t)*(v-dj); r+=g*(a if di else 1-a)*(b if dj else 1-b)
    return r*1.5
@njit(inline='always')
def ridge(x,y,oc,s,sharp):
    f=1.; am=.5; w=1.; r=0.
    for o in range(oc):
        n=max(0.,1.-abs(gn(x*f+3.1*o,y*f-1.7*o,s+o))); n=n**sharp; n*=w; w=min(1.,max(0.,n*1.9)); r+=n*am; f*=2.03; am*=.47
    return r
@njit(inline='always')
def fbm(x,y,oc,s):
    f=1.; am=.5; r=0.
    for o in range(oc): r+=gn(x*f,y*f,s+o)*am; f*=2.1; am*=.5
    return r
@njit(inline='always')
def land(x,z): # kilometres; the eye stands at 0,0 and looks toward -z
    r=math.hypot(x,z); wx=x+.55*fbm(x*.55,z*.55,3,70); wz=z+.55*fbm(x*.55+9.,z*.55,3,80)
    up=min(1.,max(0.,(r-2.1)/5.2)); up=up*up*(3-2*up); a=math.atan2(x,-z)
    big=.78+.42*fbm(a*1.9+4.4,.3,2,5)*2.+.20*math.cos(a*2.6-.9) # higher here, lower there, a gap in the middle for the great tree's star
    h=ridge(wx*.42,wz*.42,10,11,1.7); h=h*2.45*up*max(big,.25); h+=.10*fbm(x*2.2,z*2.2,4,31)*min(1.,r/2.5); return h
NR=1700; RR=1.2*(15./1.2)**(np.arange(NR)/(NR-1)); AA=np.radians(A0+(np.arange(W)+.5)*(A1-A0)/W)
@njit(parallel=True)
def polar():
    G=np.zeros((W,NR),np.float32)
    for i in prange(W):
        s,c=math.sin(AA[i]),math.cos(AA[i])
        for k in range(NR): G[i,k]=land(RR[k]*s,-RR[k]*c)
    return G
G=polar(); print('land',round(time.time()-t0,1),G.max())
# light from the upper left, a little behind the peaks; shadows on a square net
L=np.array([-.80,.45,.16]); L/=np.linalg.norm(L); GX=np.linspace(-14,14,1800); GZ=np.linspace(-15.5,-.8,950)
@njit(parallel=True)
def flat(GX,GZ):
    F=np.zeros((len(GZ),len(GX)),np.float32)
    for j in prange(len(GZ)):
        for i in range(len(GX)): F[j,i]=land(GX[i],GZ[j])
    return F
F=flat(GX,GZ)
@njit(parallel=True)
def shade(F,GX,GZ,L):
    S=np.ones_like(F); dx=GX[1]-GX[0]; dz=GZ[1]-GZ[0]; l=math.hypot(L[0],L[2]); ux,uz,uy=L[0]/l,L[2]/l,L[1]/l
    for j in prange(F.shape[0]):
        for i in range(F.shape[1]):
            h=F[j,i]; m=1.
            for q in range(1,130):
                t=q*.022*(1+q*.012); x=(GX[i]+ux*t-GX[0])/dx; z=(GZ[j]+uz*t-GZ[0])/dz
                if x<0 or z<0 or x>=F.shape[1]-1 or z>=F.shape[0]-1: break
                a=int(x); b=int(z); u=x-a; v=z-b; g=(F[b,a]*(1-u)+F[b,a+1]*u)*(1-v)+(F[b+1,a]*(1-u)+F[b+1,a+1]*u)*v; m=min(m,1-(g-(h+uy*t))/(.012+.03*t))
                if m<=0: m=0.; break
            S[j,i]=max(0.,min(1.,m))
    return S
SH=shade(F,GX,GZ,L); print('shadow',round(time.time()-t0,1))
dA=AA[1]-AA[0]; ga=np.gradient(G,axis=0)/(dA*RR[None]); gr=np.gradient(G,RR,axis=1); s_,c_=np.sin(AA)[:,None],np.cos(AA)[:,None]
dhx=gr*s_+ga*c_; dhz=-gr*c_+ga*s_; Nn=np.sqrt(dhx**2+1+dhz**2); NX,NY,NZ=-dhx/Nn,1/Nn,-dhz/Nn; X=RR*s_; Z=-RR*c_
lam=np.clip(NX*L[0]+NY*L[1]+NZ*L[2],0,1); shp=cv2.remap(SH,((X-GX[0])/(GX[1]-GX[0])).astype(np.float32),((Z-GZ[0])/(GZ[1]-GZ[0])).astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE); lam*=shp
@njit(parallel=True)
def rough(X,Z,G):
    o=np.zeros_like(G); p=np.zeros_like(G)
    for i in prange(G.shape[0]):
        for k in range(G.shape[1]): o[i,k]=fbm(X[i,k]*7.,Z[i,k]*7.+G[i,k]*3.,5,200); p[i,k]=fbm(X[i,k]*1.6+G[i,k]*2.,G[i,k]*26.,4,300)
    return o,p
RO,ST=rough(X.astype(np.float32),Z.astype(np.float32),G)
sn=np.clip((NY-(.50+.30*RO+.10*ST)-.10*np.clip(1.1-G,0,1))/.10,0,1) # snow lies where it is not too steep
rock=.085*(1+.9*ST+.6*RO); amb=.34+.30*NY-.10*NZ; hz=1-np.exp(-(RR-1.2)*.085*np.exp(-G*.9)) # haze thickens low and far
snowA=.86*(1+.10*RO); al=sn*snowA+(1-sn)*np.clip(rock,.02,.3)
moonC=np.array([.74,.86,1.10])*.40; ambC=np.array([.34,.56,1.0])*.088; hazeC=np.array([.046,.078,.172]); tint=np.where(sn[...,None]>.5,np.array([1.,1.,1.]),np.array([.74,.92,1.20])); C=al[...,None]*tint*(lam[...,None]*moonC+amb[...,None]*ambC); C=C*(1-hz[...,None])+hazeC*hz[...,None]
print('lit',round(time.time()-t0,1))
SSY=3; HS=H*SSY
@njit(parallel=True)
def draw(G,C,HS):
    I=np.zeros((HS,G.shape[0],3),np.float32); Al=np.zeros((HS,G.shape[0]),np.float32)
    for i in prange(G.shape[0]):
        top=-1e9; pc=C[i,0]; pe=-90.
        for k in range(G.shape[1]):
            e=math.degrees(math.atan2(G[i,k]-.02,RR[k])); y=(e-E0)/(E1-E0)*HS
            if y>top:
                y0=max(0,int(math.ceil(top-.5))) if top>-1e8 else 0; y1=min(HS-1,int(math.ceil(y-.5))-1)
                for yy in range(y0,y1+1):
                    t=0. if top<-1e8 else min(1.,max(0.,(yy+.5-top)/max(y-top,1e-6)))
                    for q in range(3): I[yy,i,q]=C[i,k,q]
                    Al[yy,i]=1.
                top=y
    return I,Al
I,Al=draw(G,C.astype(np.float32),HS); I=cv2.resize(I*Al[...,None],(W,H),interpolation=cv2.INTER_AREA); Al=cv2.resize(Al,(W,H),interpolation=cv2.INTER_AREA); print('drawn',round(time.time()-t0,1)) # row 0 = lowest
# ------------------------------------------------------------------ hills with firs before them, three rows, each nearer and darker
rng=np.random.default_rng(12); PXD=W/(A1-A0); SS=3; W3,H3=W*SS,H*SS
def yof(e): return (e-E0)/(E1-E0)*H3
def hill(base,amp,seed,f): a=np.linspace(A0,A1,W3); 
hx=np.arange(W3)/W3*(A1-A0)+A0
@njit
def line(hx,base,amp,f,s):
    o=np.zeros(len(hx))
    for i in range(len(hx)): o[i]=base+amp*fbm(hx[i]*f,.5,4,s)*2.
    return o
def fir(M,Lm,x,y0,h,lean): # a fir: tiers of drooping boughs, snow on the left of each
    w=h*rng.uniform(.23,.32); n=int(max(5,h/ (4.2*SS/3*2.2))); 
    for k in range(n):
        t=k/n; ya=y0+h*(.07+.93*t); r=w*(1-t)**.86*rng.uniform(.78,1.12); th=h/n*1.55; cx=x+lean*h*t
        L_=np.array([[cx-r,ya-th*.20],[cx-r*.52,ya+th*.10],[cx-r*.10,ya+th*.95],[cx+r*.10,ya+th*.95],[cx+r*.52,ya+th*.10],[cx+r,ya-th*.20],[cx+r*.30,ya+th*.02],[cx-r*.30,ya+th*.02]]); cv2.fillPoly(M,[np.round(L_*8).astype(np.int32)],1.,cv2.LINE_8,3)
        S_=np.array([[cx-r*.96,ya-th*.14],[cx-r*.50,ya+th*.13],[cx-r*.10,ya+th*.90],[cx+r*.02,ya+th*.70],[cx-r*.20,ya+th*.16],[cx-r*.52,ya-th*.02]]); cv2.fillPoly(Lm,[np.round(S_*8).astype(np.int32)],float(rng.uniform(.35,1.)),cv2.LINE_8,3)
rows=[(1.55,.55,.045,41,.55,1.05,1500,[.0245,.0425,.094],[.050,.079,.150]),(.35,.55,.055,51,.95,1.75,760,[.0150,.0270,.062],[.044,.070,.135]),(-1.35,.50,.07,61,1.6,2.9,330,[.0085,.0165,.040],[.037,.060,.118])]
glows=[]
for q,(base,amp,f,s,h0,h1,n,cd,cs) in enumerate(rows):
    M=np.zeros((H3,W3),np.float32); Lm=np.zeros((H3,W3),np.float32); ln=line(hx,base,amp,f,s); ys=yof(ln); yy=np.arange(H3)[:,None]; ground=(yy<ys[None]).astype(np.float32)
    xs=np.sort(rng.uniform(0,W3,n)); gap=np.array([fbm(x/W3*9.,.2,3,s+7) for x in xs]); dg=PXD*SS
    for x,g in zip(xs,gap):
        if g<-.16 and rng.random()<.85: continue # a clearing
        h=rng.uniform(h0,h1)*dg*(1. if rng.random()<.8 else .6); fir(M,Lm,x,ys[int(x)]-rng.uniform(0,.35)*dg,h,rng.uniform(-.02,.02))
    A_=np.maximum(M,ground); gsn=np.clip(1-(ys[None]-yy)/(dg*.55),0,1)*ground*(1-M); col=np.array(cd)[None,None]*(1-Lm[...,None]*.85)+np.array(cs)[None,None]*Lm[...,None]*.85; col=col*(1-gsn[...,None]*.9)+np.array(cs)[None,None]*1.12*gsn[...,None]*.9; dp=np.clip((ys[None]-yy)/(dg*2.6),0,1)[...,None]*ground[...,None]; col=col*(1-dp*.8)+hazeC*[.8,.82,.86]*dp*.8
    a2=cv2.resize(A_,(W,H),interpolation=cv2.INTER_AREA); c2=cv2.resize((col*A_[...,None]).astype(np.float32),(W,H),interpolation=cv2.INTER_AREA); I=I*(1-a2[...,None])+c2; Al=Al*(1-a2)+a2
    if q==1: # a hamlet far down the valley: a church and a few lit windows
        cx=(17.5-A0)/(A1-A0)*W; cy=(ln[int(cx*SS)]-E0)/(E1-E0)*H-1.0
        def quad(p,c,soft=.0): m=np.zeros((H,W),np.float32); cv2.fillPoly(m,[np.round(np.array(p)*16).astype(np.int32)],1.,cv2.LINE_AA,4); m=np.minimum(m,1); I[:]=I*(1-m[...,None])+np.array(c)*m[...,None]
        u=PXD/24.; wall=[.030,.042,.080]; roof=[.085,.120,.215]
        for dx,wd,hh in ((-46,17,8),(-23,14,7),(16,15,8),(38,18,9),(61,13,7)): x=cx+dx*u; y=(ln[int(np.clip(x,0,W-1)*SS)]-E0)/(E1-E0)*H-3.*u; quad([[x-wd/2*u,y],[x+wd/2*u,y],[x+wd/2*u,y+hh*u],[x-wd/2*u,y+hh*u]],wall); quad([[x-(wd/2+1.6)*u,y+hh*u],[x+(wd/2+1.6)*u,y+hh*u],[x+wd*.22*u,y+hh*1.85*u],[x-wd*.22*u,y+hh*1.85*u]],roof); glows+= [(x-wd*.2*u,y+hh*.55*u,1.),(x+wd*.22*u,y+hh*.55*u,.8)]
        x,y=cx,cy-1*u; quad([[x-4*u,y],[x+4*u,y],[x+4*u,y+26*u],[x-4*u,y+26*u]],[.040,.056,.105]); quad([[x-5.4*u,y+26*u],[x+5.4*u,y+26*u],[x,y+53*u]],roof); glows+=[(x,y+20*u,1.3),(x-1*u,y+8*u,.7)]
    print('row',q,round(time.time()-t0,1))
for x,y,k in glows: # warm windows with a breath of light round them
    yy,xx=np.mgrid[0:H,0:W][:, max(0,int(y)-30):int(y)+30, max(0,int(x)-30):int(x)+30]; d2=(xx+.5-x)**2+((yy+.5-y)*.8)**2; g=(np.exp(-d2/2.0)*.85+np.exp(-d2/60.)*.035)*k; I[yy,xx]+=g[...,None]*np.array([1.,.50,.15])
# mist lies on the valley floor
v=(np.arange(H)+.5)/H*(E1-E0)+E0; m=np.clip((-.6-v)/3.0,0,1)**.8; I=I*(1-m[:,None,None])+hazeC*[.78,.80,.86]*m[:,None,None]*Al[...,None]
C8=I/np.maximum(Al[...,None],1e-3); hole=Al<.02; bl=cv2.GaussianBlur(I,(0,0),3)/np.maximum(cv2.GaussianBlur(Al,(0,0),3),1e-3)[...,None]; C8[hole]=bl[hole]
im=np.clip(np.maximum(C8,0)**(1/2.2)*1.6,0,1); im=np.concatenate([im,Al[...,None]],-1)[::-1]; im+=rng.uniform(-.5,.5,im.shape)*[1/255,1/255,1/255,0]; im8=np.clip(im*255+.5,0,255).astype(np.uint8); cv2.imwrite(SITE+'peaks.webp',im8[...,[2,1,0,3]],[cv2.IMWRITE_WEBP_QUALITY,84])
import os; print('peaks.webp',os.path.getsize(SITE+'peaks.webp')//1024,'KB',round(time.time()-t0,1)); sky=np.array([.030,.055,.130]); v_=(C8*Al[...,None]+sky*(1-Al[...,None]))[::-1]; cv2.imwrite('/home/claude/work-kn/shots/peaks.png',(np.clip(v_,0,1)**(1/2.2)*255).astype(np.uint8)[...,::-1])
