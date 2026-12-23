import sys; sys.path.insert(0,'/home/claude/flieg/bl')
from lib import *
S=float(sys.argv[1]) if len(sys.argv)>1 else 1
sc=reset(); M=Mesh(); bark=lin(0x5a3d26)
def twig(p0,yaw,L,dz,dens=230,nl=.055,tip=.35,rad=.006):
    n=8; t=np.linspace(0,1,n); sway=rng.uniform(-.06,.06); pts=np.stack([p0[0]+np.sin(yaw+sway*t)*L*t,p0[1]+np.cos(yaw+sway*t)*L*t,p0[2]+dz*t*L-.12*L*t*t],-1); tubes(M,pts,np.linspace(rad,rad*.4,n),bark)
    k=int(L*dens*4); u=rng.random(k)**.92; base=np.stack([np.interp(u,t,pts[:,i]) for i in range(3)],-1); d=np.array([math.sin(yaw),math.cos(yaw),0]); s=np.array([math.cos(yaw),-math.sin(yaw),0]); a=rng.uniform(-.35,math.pi+.35,k); ang=rng.uniform(.62,1.02,k)*(1-.45*u); dirs=d*np.cos(ang)[:,None]+(s*np.cos(a)[:,None]+np.array([0,0,1.])*np.sin(a)[:,None]*.85)*np.sin(ang)[:,None]
    fresh=np.clip((u-.72)*3.2,0,1)*rng.uniform(.4,1,k); c=lin(0x24502c)[None]*rng.uniform(.65,1.25,(k,1)); c=c*(1-fresh[:,None])+lin(0x7fa446)[None]*fresh[:,None]*rng.uniform(.8,1.1,(k,1)); needles(M,base,dirs,rng.uniform(.75,1.15,k)*nl*(1-.25*u),.0042,c); return pts
# the bough: a stem with pairs of side twigs, each with twiglets. It fills x -.46..+.46, y 0..2
def bough(x0,y0,H,W,seed):
    main=twig((x0,y0,0),0,H*.985,.02,dens=210,rad=.013); n=15
    for i in range(n):
        f=.05+.86*i/(n-1); y=y0+H*f; L=W*(1-f)**.62*rng.uniform(.88,1.08)*(1 if f>.12 else .72)
        for s in (-1,1):
            yaw=s*rng.uniform(.88,1.08)*(1-.25*f); xm=float(np.interp(y,main[:,1],main[:,0])); p=twig((xm,y+rng.uniform(-.02,.02),rng.uniform(-.02,.03)),yaw,L,rng.uniform(-.08,.08))
            for j in range(int(L/.105)):
                g=(j+1)/(L/.105+1); q=np.array([np.interp(g,np.linspace(0,1,8),p[:,m]) for m in range(3)])
                for s2 in (-1,1): twig(q,yaw+s2*rng.uniform(.62,.9),L*.36*(1-g*.72)*rng.uniform(.75,1.15),rng.uniform(-.1,.12),nl=.048,rad=.004)
bough(.5,.03,1.94,.56,1)
# right half: nothing but dense needles, for the dark inside of the tree
k=26000; b=np.stack([rng.uniform(1,2,k),rng.uniform(-.05,2.05,k),rng.uniform(-.25,.12,k)],-1); a=rng.normal(0,.75,k); d=np.stack([np.sin(a),-np.cos(a)*.8,rng.uniform(-.2,.55,k)],-1); c=lin(0x1f4526)[None]*rng.uniform(.45,1.3,(k,1)); needles(M,b,d,rng.uniform(.05,.1,k),.0055,c)
M.add([[1,-.1,-.3],[2.1,-.1,-.3],[2.1,2.1,-.3],[1,2.1,-.3]],[[0,1,2,3]],lin(0x0d1c10))
M.obj(); camera(sc,0,0,2,2); print('faces',sum(len(f) for f in M.f)); render(sc,'fir',int(1024*S),int(1024*S),40)
