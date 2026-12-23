import sys; sys.path.insert(0,'/home/claude/flieg/bl')
from lib import *
which=sys.argv[1]; S=float(sys.argv[2]) if len(sys.argv)>2 else 1; T=4.0; sc=reset(); M=Mesh()
def wrap(x,y,r): return [(x+a*T,y+b*T) for a in (-1,0,1) for b in (-1,0,1) if -r<x+a*T<T+r and -r<y+b*T<T+r]
# rolling soil under everything, tiling
n=161; g=np.linspace(0,T,n); X,Y=np.meshgrid(g,g,indexing='ij'); H=np.zeros((n,n))
for k in range(1,9):
    for _ in range(3): a,b=rng.integers(-k,k+1,2); H+=np.sin(TAU*(a*X+b*Y)/T+rng.uniform(0,TAU))/(k*k+2)*.13
F=[[i*n+j,(i+1)*n+j,(i+1)*n+j+1,i*n+j+1] for i in range(n-1) for j in range(n-1)]; hz=lambda x,y: float(H[int((x%T)/T*(n-1)),int((y%T)/T*(n-1))])
def pile(items):
    for it in items:
        for x,y in wrap(it[0],it[1],.3): it[2](x,y)
if which=='leaf':
    M.add(np.stack([X,Y,H*.5-.02],-1).reshape(-1,3),F,lin(0x4a3220)[None]*(1+.5*rng.random((n*n,1))-.25)); k=9000; b=np.stack([rng.uniform(-.1,T+.1,k),rng.uniform(-.1,T+.1,k),rng.uniform(0,.03,k)],-1); b[:,2]+=[hz(*q[:2])*.5 for q in b]; a=rng.uniform(0,TAU,k); needles(M,b,np.stack([np.cos(a),np.sin(a),rng.uniform(-.1,.2,k)],-1),rng.uniform(.05,.11,k),.004,lin(0x8a5a2c)[None]*rng.uniform(.5,1.3,(k,1)))
    C=[0xb06a26,0xc98a2e,0x9a4a1e,0xd6a13c,0x7c4a26,0xa85a24,0xbf7a2a,0x8c2f1a,0x6a4428,0xc4953f,0xdcb24a,0x93602e]; it=[]
    for i in range(2900):
        x,y=rng.uniform(0,T,2); kd=['birch','beech','oak','beech','birch','maple'][int(rng.integers(0,6))]; s={'birch':.105,'beech':.13,'oak':.17,'maple':.15}[kd]*rng.uniform(.75,1.2); c=lin(C[int(rng.integers(0,len(C)))])*rng.uniform(.55,1.12); yaw,cu,pi,ro=rng.uniform(0,TAU),rng.uniform(-.15,.55),rng.normal(0,.24),rng.normal(0,.28); z=hz(x,y)*.5+.012+i/2900*.075; it.append((x,y,lambda X_,Y_,s=s,kd=kd,c=c,yaw=yaw,cu=cu,pi=pi,ro=ro,z=z: leaf(M,(X_,Y_,z),yaw,s,kd,c,cu,pi,ro)))
    pile(it); it=[]
    for i in range(46):
        x,y=rng.uniform(0,T,2); a=rng.uniform(0,TAU); L=rng.uniform(.2,.6); z=hz(x,y)*.5+rng.uniform(.05,.1); b=rng.uniform(-.25,.25); r=rng.uniform(.006,.013); it.append((x,y,lambda X_,Y_,a=a,L=L,z=z,b=b,r=r: tubes(M,[(X_+math.cos(a+b*q)*L*(q-.5),Y_+math.sin(a+b*q)*L*(q-.5),z+.01*math.sin(q*9)) for q in np.linspace(0,1,7)],np.linspace(r,r*.5,7),lin(0x5c4030)*1.1)))
    pile(it); zr=(-.12,.2)
elif which=='moss':
    M.add(np.stack([X,Y,H*1.0-.02],-1).reshape(-1,3),F,lin(0x2f3a16)); k=78000; b=np.stack([rng.uniform(-.06,T+.06,k),rng.uniform(-.06,T+.06,k),np.zeros(k)],-1); ii=((b[:,0]%T)/T*(n-1)).astype(int); jj=((b[:,1]%T)/T*(n-1)).astype(int); b[:,2]=H[ii,jj]-.01; a=rng.uniform(0,TAU,k); t=rng.uniform(.1,.9,k); tone=.5+.5*np.sin(b[:,0]*TAU/T*3+np.sin(b[:,1]*TAU/T*2)*2); c=lin(0x55702a)[None]*(1-tone[:,None])+lin(0x8a9a3a)[None]*tone[:,None]; needles(M,b,np.stack([np.cos(a)*t,np.sin(a)*t,np.ones(k)*.9],-1),rng.uniform(.028,.06,k),.0052,c*rng.uniform(.5,1.25,(k,1)))
    k=2600; b=np.stack([rng.uniform(-.1,T+.1,k),rng.uniform(-.1,T+.1,k),np.zeros(k)],-1); b[:,2]=[hz(*q[:2])+.04 for q in b]; a=rng.uniform(0,TAU,k); needles(M,b,np.stack([np.cos(a),np.sin(a),rng.uniform(-.1,.15,k)],-1),rng.uniform(.05,.1,k),.0045,lin(0xa06a34)[None]*rng.uniform(.6,1.3,(k,1)))
    it=[]
    for i in range(110):
        x,y=rng.uniform(0,T,2); c=lin([0xb06a26,0xc98a2e,0x9a4a1e,0xd6a13c][int(rng.integers(0,4))])*rng.uniform(.6,1); s=rng.uniform(.08,.14); yaw=rng.uniform(0,TAU); z=hz(x,y)+.055; it.append((x,y,lambda X_,Y_,s=s,c=c,yaw=yaw,z=z: leaf(M,(X_,Y_,z),yaw,s,'birch',c,.3,.1,.15)))
    pile(it); zr=(-.3,.42)
M.obj(); camera(sc,0,0,T,T); print('faces',sum(len(f) for f in M.f)); render(sc,'g_'+which,int(1024*S),int(1024*S),36,zr)
