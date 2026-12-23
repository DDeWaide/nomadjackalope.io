import sys; sys.path.insert(0,'/home/claude/flieg/bl')
from lib import *
S=float(sys.argv[1]) if len(sys.argv)>1 else 1; sc=reset(); M=Mesh()
# cells 1 x 1, each growing up from its bottom edge. 0 bracken (0,1), 1 birch spray (1,1), 2 grass (0,0), 3 holly (1,0)
def frond(x0,y0,H,lean,W):
    n=13; t=np.linspace(0,1,n); mx=x0+lean*t**1.6; my=y0+H*t; tubes(M,np.stack([mx,my,.02*np.sin(t*3)],-1),np.linspace(.008,.002,n),lin(0x7a4a1c)); 
    for i in range(12):
        f=.13+.85*(i/11)**.9; L=W*(1-f)**.8*(1 if f>.2 else .85)+.015; x,y=np.interp(f,t,mx),np.interp(f,t,my)
        for s in (-1,1):
            ang=.42+.25*f; k=max(3,int(L/.026)); tubes(M,[(x+s*L*q*math.cos(ang),y+L*q*math.sin(ang)-.05*L*q*q,.02*q) for q in np.linspace(0,1,5)],np.linspace(.003,.001,5),lin(0x8a5a22),4)
            for j in range(k):
                q=(j+.5)/k; px,py=x+s*L*q*math.cos(ang),y+L*q*math.sin(ang)-.05*L*q*q; l=.046*(1-q*.72)*(1-f*.4)+.007; c=(lin(0xb8702a)*(1-q)+lin(0xd29a3c)*q)*rng.uniform(.7,1.15)
                for u in (-1,1): leaf(M,(px+s*l*.25,py+u*l*.5,.01+rng.uniform(0,.02)),math.atan2(u*1.0,s*.55),l*1.35,'beech',c,.35,0,u*.25,5,3)
frond(.5,1.01,.95,.03,.46)
def spray(p,yaw,L,d):
    n=6; t=np.linspace(0,1,n); b=rng.uniform(-.3,.3); pts=[(p[0]+math.sin(yaw+b*q)*L*q,p[1]+math.cos(yaw+b*q)*L*q-.05*q*q,p[2]+rng.uniform(-.01,.01)) for q in t]; tubes(M,pts,np.linspace(.0045+.002*d,.0022,n),lin(0x4c342a),5)
    if d>0:
        for i in range(4): q=rng.uniform(.25,.98); k=min(n-1,int(q*n)); spray(pts[k],yaw+rng.uniform(-.85,.85),L*rng.uniform(.45,.68),d-1)
    m=int(9*L/.25)+3
    for i in range(m):
        q=rng.uniform(.2,1.05); k=min(n-1,int(q*(n-1))); P=pts[k]; a=rng.uniform(0,TAU); c=(lin(0xe0a526) if rng.random()<.62 else lin(0xc9801c) if rng.random()<.6 else lin(0xeec84a))*rng.uniform(.65,1.1); s=rng.uniform(.045,.066); leaf(M,(P[0]+math.cos(a)*s*.7,P[1]+math.sin(a)*s*.7-.01,P[2]+rng.uniform(-.05,.09)),a,s,'birch',c,rng.uniform(.1,.5),rng.normal(0,.4),rng.normal(0,.5),6,5)
for yaw,L in ((-.62,.4),(-.2,.5),(.18,.5),(.55,.4),(0,.36),(-.85,.3),(.8,.28),(-.4,.42),(.38,.42)): spray((1.5,1.03,0),yaw,L,2)
for i in range(120):
    x=.5+rng.normal(0,.12); H=rng.uniform(.35,.95); b=rng.normal(0,.2)+(x-.5)*.9; t=np.linspace(0,1,8); w=rng.uniform(.006,.012); P=np.stack([x+b*t**2*H,.01+H*t*(1-.12*abs(b)*t),rng.uniform(-.05,.05)*np.ones(8)],-1); wd=w*(1-t)**.6+.0008; V=np.concatenate([np.stack([P[:,0]-wd,P[:,1],P[:,2]],-1),np.stack([P[:,0]+wd,P[:,1],P[:,2]+.004],-1)]); c0,c1=lin(0x5d6326),lin(0xd3ac58) if rng.random()<.7 else lin(0x9aa04a); c=(c0*(1-t[:,None])+c1*t[:,None])*rng.uniform(.6,1.15); M.add(V,[[i_,i_+8,i_+9,i_+1] for i_ in range(7)],np.concatenate([c,c]))
def holly(p,yaw,s,z,c):
    nx,ny=15,5; t=np.linspace(0,1,nx); v=np.linspace(-1,1,ny); sp=1+.55*np.abs(np.sin(t*np.pi*4.5))**3; w=.27*np.sin(np.pi*t**.9)*sp+.004; X_=np.repeat(t[:,None],ny,1); Y_=w[:,None]*v[None]; Z_=np.abs(v)[None]*.12*sp[:,None]-.1*(t[:,None]-.4)**2+.04*np.sin(t*np.pi*9)[:,None]*np.abs(v)[None]; P=np.stack([X_,Y_,Z_],-1).reshape(-1,3)*s; a=np.array([[math.cos(yaw),-math.sin(yaw),0],[math.sin(yaw),math.cos(yaw),0],[0,0,1]]); r=rng.normal(0,.5); b=np.array([[1,0,0],[0,math.cos(r),-math.sin(r)],[0,math.sin(r),math.cos(r)]]); P=P@(a@b).T+np.array([p[0],p[1],z]); F=[[i*ny+j,(i+1)*ny+j,(i+1)*ny+j+1,i*ny+j+1] for i in range(nx-1) for j in range(ny-1)]; k=1+.7*(np.abs(v)<.05)[None]*np.ones((nx,1))+.25*(np.abs(v)>.9)[None]*np.ones((nx,1)); M.add(P,F,c[None]*k.reshape(-1,1))
for i in range(120): 
    a=rng.uniform(0,TAU); r=rng.uniform(0,1)**.6; x=1.5+math.cos(a)*.36*r; y=.47+math.sin(a)*.36*r; holly((x,y),rng.uniform(0,TAU) if r<.5 else a+rng.normal(0,.6),rng.uniform(.1,.155),i/120*.25,lin(0x1c5a30)*rng.uniform(.6,1.35))
for i in range(9): tubes(M,[(1.5+rng.uniform(-.05,.05),.02,-.05),(1.5+rng.uniform(-.2,.2),.3,-.03),(1.5+rng.uniform(-.34,.34),.7,-.02)],[.012,.008,.004],lin(0x4a3a26))
M.obj(); camera(sc,0,0,2,2); print('faces',sum(len(f) for f in M.f)); render(sc,'plant',int(1024*S),int(1024*S),40)
