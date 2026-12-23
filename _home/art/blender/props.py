"""Things along the way: one long row, cut into sprites afterwards. NAMES holds x-centre and size of each."""
from bl import *
from terrain import leafmesh, pnoise
import numpy as np, random, json, sys, bl
def ribbed(path,rad,m,ribs=11,depth=.2,seg=44):
    P=[Vector(p) for p in path]; n=len(P); v=[]; f=[]
    for i,p in enumerate(P):
        t=((P[min(i+1,n-1)]-P[max(i-1,0)]).normalized()); a=t.cross(Vector((0,1,0))); a=a.normalized() if a.length>.01 else Vector((1,0,0)); b=t.cross(a).normalized()
        for k in range(seg):
            q=k/seg*2*math.pi; r=rad[i]*(1-depth*(.5-.5*math.cos(q*ribs))); v.append(tuple(p+a*(r*math.cos(q))+b*(r*math.sin(q))))
    for i in range(n-1):
        for k in range(seg): f.append((i*seg+k,i*seg+(k+1)%seg,(i+1)*seg+(k+1)%seg,(i+1)*seg+k))
    f.append(tuple(range((n-1)*seg,n*seg))); return mesh(v,f,m,True)
def dome(path,r,k=6):
    """close the end of a stem with a rounded cap"""
    P=[Vector(p) for p in path]; t=(P[-1]-P[-2]).normalized(); R=[r]*len(P)
    for i in range(1,k+1):
        a=i/k*math.pi/2; P.append(P[len(path)-1]+t*(r*math.sin(a))); R.append(max(.01,r*math.cos(a)))
    return [tuple(p) for p in P],R
def arc(c,r,a0,a1,n=7): return [(c[0]+r*math.cos(math.radians(a0+(a1-a0)*i/n)),c[1],c[2]+r*math.sin(math.radians(a0+(a1-a0)*i/n))) for i in range(n+1)]
SAG=None
def saguaro(x,y,h,r,arms,m):
    p,R=dome([(x,y,-.05+h*i/8) for i in range(9)],r); ribbed(p,R,m)
    for s,z,out,up,ar in arms:
        q=[(x+s*r*.4,y,z)]+arc((x+s*(r+out-.2),y,z+.2),.2,-90,-90+s*90) if s>0 else [(x+s*r*.4,y,z)]+arc((x+s*(r+out-.2),y,z+.2),.2,270,180); q.append((q[-1][0],y,z+.2+up)); q,Q=dome(q,ar); ribbed(q,Q,m,9)
def spiky(c,r,n,m,seed,up=0):
    g=np.random.default_rng(seed); d=g.normal(size=(n,3)); d[:,2]=d[:,2]+up; d/=np.linalg.norm(d,axis=1,keepdims=True); c=np.array(c); w=r*.10; s=np.cross(d,g.normal(size=(n,3))); s/=np.linalg.norm(s,axis=1,keepdims=True)
    v=np.stack([c-s*w,c+s*w,c+d*r*g.uniform(.75,1.1,(n,1))],1).reshape(-1,3); mesh(v.tolist(),np.arange(3*n).reshape(-1,3).tolist(),m)
def desert():
    reset(); L=[]; x=0
    G=mat('#4d7a4a',.75,col2='#3b6340',scale=3); G2=mat('#6d8f55',.8,var=.25); pr=mat('#6f9a5e',.75,var=.2,scale=5); fr=mat('#c8325a',.6); rk=mat('#a85a38',.95,col2='#7d3f2a',scale=2.4,bump=.5); rk2=mat('#b98a62',.95,var=.35,scale=2.6,bump=.5); sage=mat('#8f9c7c',.95); sage2=mat('#71805f',.95); tw=mat('#5a4433',.95); yu=mat('#6f8a4a',.8); bark=mat('#6b4d38',.95,var=.4,scale=5,bump=.5); wood=mat('#7a5a40',.9,var=.4,scale=4,stretch=(6,6,1)); bone=mat('#eadfc6',.7,var=.15)
    def add(name,w,h): L.append((name,x,w,h))
    x=1.6; saguaro(x,0,4.0,.25,[(-1,1.35,.42,1.25,.16),(1,1.85,.4,.95,.15)],G); add('sag1',2.1,4.5)
    x=4.2; saguaro(x,0,2.7,.2,[(1,1.05,.34,.75,.13)],G); add('sag2',1.6,3.1)
    x=6.4; saguaro(x,0,3.2,.23,[(-1,.95,.38,1.5,.15),(1,1.3,.36,.55,.13),(-1,1.9,.7,.5,.11)],G); add('sag3',2.4,3.7)
    x=8.6
    for dx,z,rx,rz,an in ((0,.32,.3,.36,0),(-.34,.72,.24,.3,-22),(.3,.78,.26,.31,20),(-.02,.98,.22,.27,4),(-.55,1.12,.17,.22,-34),(.52,1.2,.18,.23,32),(.1,1.38,.16,.2,-8)):
        o=ball(1,x+dx,.06*dx,z,pr,(rx,.075,rz),sub=3); o.rotation_euler=(0,math.radians(an),0)
    for dx,z in ((-.6,1.36),(-.5,1.36),(.6,1.45),(.5,1.45),(.08,1.6),(.17,1.58),(-.3,1.03)): ball(.05,x+dx,-.02,z,fr,(1,1,1.3),sub=2)
    add('prickly',1.8,1.8)
    x=10.4; p=[(x,0,.0+i*.05) for i in range(2)]; R=[]; Q=[]
    for i in range(13): a=-70+i*13.3; Q.append((x,0,.36+.36*math.sin(math.radians(a)))); R.append(max(.02,.36*math.cos(math.radians(a))))
    ribbed(Q,R,G2,14,.16,56)
    for i in range(7): a=i/7*6.28; ball(.045,x+.12*math.cos(a),.12*math.sin(a),.71,mat('#f0c23a',.6),(1,1,1.5),sub=2)
    add('barrel',1.0,1.0)
    for k,(nm,xx,s) in enumerate((('sage1',12.0,1.0),('sage2',13.7,.75))):
        x=xx; 
        for i in range(14): a=i/14*6.28; tube([(x,0,0),(x+.42*s*math.cos(a),.35*s*math.sin(a),.4*s+.12*(i%3)*s)],.016,tw,res=2)
        cs=[(x+.36*s*math.cos(i*.9)*(.4+.6*((i*37%10)/10)),.3*s*math.sin(i*.9),(.34+.2*((i*53%10)/10))*s) for i in range(16)]; leafmesh(cs,[.17*s]*16,1500,.026,sage,k+1); leafmesh(cs,[.13*s]*16,700,.034,sage2,k+4); add(nm,1.3*s+.2,.95*s+.1)
    x=15.4; ball(.62,x,.1,.24,rk,(1.25,.8,.78),sub=4,rough=.5,seed=2); ball(.36,x+.72,-.1,.12,rk,(1.1,.8,.75),sub=4,rough=.6,seed=5); ball(.2,x-.8,-.15,.06,rk,(1.2,1,.8),sub=3,rough=.6,seed=8); add('rock1',2.4,1.1)
    x=17.7; ball(.4,x,0,.14,rk2,(1.3,.8,.72),sub=4,rough=.6,seed=11); ball(.18,x+.55,-.1,.06,rk2,(1.2,1,.8),sub=3,rough=.6,seed=12); add('rock2',1.6,.8)
    x=20.0      # joshua tree
    tube([(x,0,-.05),(x+.05,0,.6),(x-.03,0,1.25)],.14,bark,[1.25,1,.9]); T=[(-.62,0,2.15),(.52,.05,2.4),(-.05,.1,2.75),(.95,0,1.75),(-1.0,-.05,1.65)]; B=[(-.28,0,1.7),(.2,.02,1.75),(0,.05,1.95),(.45,0,1.55),(-.55,0,1.5)]
    for t,b in zip(T,B): tube([(x-.03,0,1.2),(x+b[0],b[1],b[2]),(x+t[0],t[1],t[2])],.1,bark,[1,.85,.75]); spiky((x+t[0],t[1],t[2]+.05),.36,420,yu,int(abs(t[0])*50)+3,.35); spiky((x+t[0]*.8+b[0]*.2,t[1],t[2]-.2),.24,160,mat('#a08a58',.9),7,-.5)
    add('joshua',2.9,3.3)
    x=22.6; spiky((x,0,.02),.62,150,mat('#7fa08a',.7,var=.2),21,.9); add('agave',1.4,.8)
    x=24.6      # dead juniper
    tube([(x,0,-.05),(x+.06,0,.5),(x-.08,0,1.0),(x+.1,0,1.5)],.1,wood,[1.3,1,.8,.5])
    for a in ([(.0,0,.7),(.4,0,1.1),(.85,0,1.25)],[(-.05,0,.95),(-.5,0,1.35),(-.7,0,1.85)],[(.03,0,1.3),(.35,0,1.8),(.3,0,2.2)],[(-.35,0,1.22),(-.75,0,1.2),(-.95,0,1.4)],[(.4,0,1.1),(.55,0,1.5),(.75,0,1.7)]): tube([(x+p[0],p[1],p[2]) for p in a],.05,wood,[1,.7,.3])
    add('dead',2.2,2.4)
    x=27.0      # signpost
    tube([(x,0,-.05),(x+.03,0,2.0)],.06,wood)
    for z,s,an in ((1.62,1,3),(1.25,-1,-5),(.9,1,-2)): prism([(-.5*s,0),(.38*s,0),(.55*s,.12),(.38*s,.24),(-.5*s,.24)],.05,x+.08*s,-.08,z,wood,.005).rotation_euler=(0,math.radians(an),0)
    add('signpost',1.5,2.2)
    x=29.4      # telephone pole
    tube([(x,0,-.05),(x,0,5.4)],.085,wood,[1.2,.85]); box(1.7,.1,.12,x,-.06,4.75,wood); box(1.3,.1,.12,x,-.06,4.25,wood); 
    for dx in (-.75,-.35,.35,.75): cyl(.045,.12,x+dx,-.06,4.87,mat('#9fc7c4',.3),n=10)
    add('pole',1.9,5.6)
    x=31.6      # a skull on the ground
    ball(.2,x,0,.2,bone,(.9,.8,1.15),sub=3); ball(.12,x+.03,-.12,.08,bone,(.8,1,1.2),sub=3); tube([(x-.12,0,.32),(x-.34,0,.36),(x-.46,0,.56)],.04,bone,[1.2,1,.3]); tube([(x+.12,0,.32),(x+.36,0,.36),(x+.48,0,.56)],.04,bone,[1.2,1,.3]); 
    for s in (-1,1): ball(.05,x+s*.085,-.16,.2,mat('#20140e',.9),(1,.6,1.2),sub=2)
    add('skull',1.3,.8)
    json.dump(L,open('out/p_desert.json','w')); X1=33; bl.PITCH=16; bl.SS=4; ground_plane(); W=int(X1*PPM); camera(W,250,X1/2,236); sun(38,24,3.2,1.6); render('p_desert',sky=.42,samples=32,local=False)
def cold():
    reset(); L=[]; gd,gd2,sn=mat('#1f4a44',.9),mat('#2f6152',.9),mat('#f3f7ff',.8); bark=mat('#4a3424',.95); wood=mat('#6b4a30',.9,var=.4,scale=4,stretch=(1,6,6)); iron=mat('#1c1e26',.5,.4); rk=mat('#6a7088',.95,var=.3,scale=3,bump=.4); red=mat('#c02a22',.6)
    def pine(x,h,seed):
        A,B=[],[]; tube([(x,0,-.05),(x,0,h*.9)],.09*h/3,bark,[1,.2]); K=int(7+h*2.2)
        for k in range(K):
            t=k/K; R=h*.27*(1-t)**.9+.05; n=int(8*(1-t)+3)
            for i in range(n): a=i/n*6.28+k*1.3; A.append((x+R*.62*math.cos(a),R*.62*math.sin(a),h*(.13+t*.84)-R*.16,R*.52)); B.append((x+R*.62*math.cos(a),R*.62*math.sin(a),h*(.13+t*.84)-R*.02,R*.46))
        leafmesh([q[:3] for q in A],[q[3] for q in A],len(A)*95,.05,gd,seed,.45); leafmesh([q[:3] for q in A],[q[3] for q in A],len(A)*35,.05,gd2,seed+9,.5); leafmesh([q[:3] for q in B],[q[3] for q in B],len(B)*70,.055,sn,seed+3,.38,True); ball(.1,x,0,h*.98,sn,(1,1,1.6),sub=2)
    for nm,x,h,s in (('pine1',1.7,4.4,1),('pine2',4.9,3.3,2),('pine3',7.3,2.3,3),('pine4',9.5,5.0,4)): pine(x,h,s); L.append((nm,x,h*.62+.3,h+.3))
    x=11.9; tube([(x,0,-.05),(x,0,2.25)],.05,iron,[1.3,.9]); cyl(.12,.12,x,0,0,iron,r2=.07,n=10); tube([(x,0,2.15),(x+.3,0,2.35),(x+.5,0,2.2)],.028,iron); cyl(.12,.3,x+.5,0,1.8,mat('#ffe0a0',.4,emit=11,ecol='#ffb850'),r2=.15,n=8); cyl(.19,.12,x+.5,0,2.1,iron,r2=.03,n=8); ball(.15,x+.5,0,2.2,sn,(1.2,1.2,.5),sub=2); ball(.09,x,0,2.28,sn,(1.2,1.2,.7),sub=2)
    for a in (-1,1): o=ball(.09,x+a*.08,-.06,1.55,red,(1.2,.5,.8),sub=2)
    light('POINT',x+.5,-.25,1.85,26,'#ffb850',.1); L.append(('lamp',x+.2,1.6,2.6))
    x=13.9
    for i in range(4):
        X=x-.75+i*.5; box(.09,.07,.85,X,0,0,wood,(0,(-3,2,-1,4)[i],0)); ball(.075,X,0,.88,sn,(1,1,.6),sub=2)
    for z in (.32,.62): box(1.8,.05,.09,x,-.04,z,wood,(0,1.5,0)); box(1.75,.07,.035,x,-.04,z+.09,sn,(0,1.5,0),bevel=.015)
    L.append(('fence',x,2.0,1.1))
    x=16.1; ball(.55,x,0,.2,rk,(1.3,.8,.8),sub=4,rough=.5,seed=4); ball(.5,x-.02,.04,.46,sn,(1.28,.8,.42),sub=3,rough=.25,seed=4); ball(.24,x+.72,-.1,.08,rk,(1.2,.9,.8),sub=3,rough=.5,seed=6); ball(.2,x+.72,-.08,.2,sn,(1.15,.85,.4),sub=3); L.append(('snowrock',x+.15,2.1,1.0))
    x=18.3      # snowman with a scarf
    ball(.42,x,0,.36,sn,(1,1,.92)); ball(.31,x,0,.92,sn); ball(.22,x,0,1.36,sn); cyl(.14,.05,x,0,1.2,red,n=16,r2=.16); tube([(x+.1,-.14,1.22),(x+.16,-.26,1.0),(x+.13,-.3,.84)],.04,red); cyl(.05,.2,x,-.2,1.37,mat('#f0801e',.6),(100,0,0),r2=.005,n=8)
    for s in (-.08,.08): ball(.026,x+s,-.2,1.43,iron,sub=1)
    for z in (.82,.96,1.1): ball(.026,x,-.32+abs(z-.96)*.1,z,iron,sub=1)
    cyl(.24,.03,x,0,1.54,iron,n=18); cyl(.16,.24,x,0,1.56,iron,n=18); cyl(.165,.05,x,0,1.58,red,n=18); tube([(x-.25,0,1.0),(x-.6,-.05,1.25),(x-.7,-.05,1.4)],.02,bark); tube([(x+.25,0,1.0),(x+.6,-.05,1.12),(x+.74,-.05,1.05)],.02,bark); L.append(('snowman',x,1.7,1.95))
    json.dump(L,open('out/p_cold.json','w')); X1=19.6; bl.PITCH=16; bl.SS=4; ground_plane(); camera(int(X1*PPM),236,X1/2,222); sun(150,34,2.7,2); render('p_cold',sky=.5,samples=32,ground='#dfe8fa')
def green():
    reset(); L=[]; g=np.random.default_rng(3); bk=mat('#6a4c34',.95,col2='#4b3424',scale=3.5,stretch=(5,5,1),bump=.7); bi=mat('#e9e4d8',.8,col2='#3a3430',scale=5,stretch=(1,1,5)); L1=[mat(k,.85) for k in ('#5f9a34','#86b83e','#3f7a30')]; L2=[mat(k,.85) for k in ('#d6b13a','#b8c04a','#8fae3e')]; moss=mat('#6d9a34',.95,var=.3)
    def tree(x,h,r,crown,mats,trunk,seed,lean=0,n=5200,roots=True):
        tube([(x,0,-.1),(x+lean*.3,0,h*.35),(x+lean*.8,0,h*.75),(x+lean,0,h)],r,trunk,[1.25,1,.8,.35],res=12); q=np.random.default_rng(seed)
        if roots:
            for a in (-70,-25,30,150,200): t=math.radians(a); tube([(x,0,.4),(x+r*1.4*math.cos(t),r*1.2*math.sin(t)-.02,.14),(x+r*3.0*math.cos(t),r*2.6*math.sin(t),-.06)],r*.42,trunk,[1,.9,.3])
        cs=[];rs=[]
        for i in range(crown[0]):
            d=q.normal(size=3); d/=np.linalg.norm(d); u=q.random()**(1/2.4); X=x+lean+crown[1]*d[0]*u; Z=h+crown[2]*(d[2]*u+.12); cs.append((X,crown[1]*.7*d[1]*u,Z)); rs.append(q.uniform(.30,.44)*min(crown[1],crown[2]*1.15))
            if i<9: tube([(x+lean*.75,0,h*.62+.04*i),((x+lean+X)/2,cs[-1][1]*.4,(h*.72+Z)/2),cs[-1]],r*.3,trunk,[1,.7,.2])
        for i,m in enumerate(mats): leafmesh(cs,rs,n,.066,m,seed*10+i,.86,loose=.62)
        leafmesh(cs,[k*.62 for k in rs],n//2,.10,mat('#2c4a22',.9),seed*10+7,.9)
    tree(2.6,3.5,.26,(34,1.75,1.15),L1,bk,1,.15,5600); L.append(('oak1',2.7,4.6,5.4))
    tree(7.4,3.7,.13,(26,1.0,1.55),L2,bi,2,-.2,3600,False); L.append(('birch1',7.2,3.2,5.8))
    tree(10.6,3.0,.11,(20,.85,1.2),L2,bi,3,.2,2600,False); L.append(('birch2',10.8,2.7,4.7))
    tree(14.4,2.9,.2,(28,1.4,.95),L1,bk,4,-.1,4200); L.append(('oak2',14.3,3.8,4.5))
    x=17.6; q=[(x+.42*math.cos(i*1.1)*((i%4)/4+.3),.25*math.sin(i*1.1),.26+.14*(i%3)) for i in range(14)]; [leafmesh(q,[.24]*14,1500,.05,m,40+i) for i,m in enumerate(L1)]; L.append(('bush',x,1.7,1.0))
    x=20.0; cyl(.24,1.5,x-.75,0,.24,bk,(0,90,0),n=20); cyl(.2,.02,x+.76,0,.24,mat('#c9a06c',.9,var=.25,scale=9),(0,90,0),n=20); ball(.3,x-.2,.02,.42,moss,(1.9,.7,.32),sub=3,rough=.4,seed=3); L.append(('log',x,2.0,.9))
    x=22.2; cyl(.34,.5,x,0,-.02,bk,r2=.3,n=20); cyl(.29,.02,x,0,.48,mat('#c9a06c',.9,var=.25,scale=9),n=20)
    for a in (-60,20,140,220): t=math.radians(a); tube([(x+.2*math.cos(t),.2*math.sin(t),.22),(x+.62*math.cos(t),.5*math.sin(t),-.05)],.13,bk,[1,.3])
    L.append(('stump',x,1.5,.8))
    json.dump(L,open('out/p_green.json','w')); X1=23.4; bl.PITCH=16; bl.SS=4; ground_plane(); camera(int(X1*PPM),262,X1/2,246); sun(42,38,3.0,2); render('p_green',sky=.62,samples=32,local=False)
if __name__=='__main__':
    for n in sys.argv[1:]: globals()[n]()
