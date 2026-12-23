"""Far and middle distance: heightfields, repeating every 1024 pixels, lit from behind on the right."""
from bl import *
import numpy as np, sys
W=1024; LX=W/PPM
def pnoise(shape,beta,seed,lo=0,sx=1,sy=1):
    """periodic noise with a 1/f^beta spectrum"""
    r=np.random.default_rng(seed); f=np.fft.fft2(r.normal(size=shape)); ky=np.fft.fftfreq(shape[0])*shape[0]*sy; kx=np.fft.fftfreq(shape[1])*shape[1]*sx
    k=np.hypot(*np.meshgrid(ky,kx,indexing='ij')); k[0,0]=1; a=1/k**beta; a[k<lo]=0; a[0,0]=0; n=np.real(np.fft.ifft2(f*a)); return n/np.abs(n).max()
def field(z,col,ly,y0,name):
    ny,nx=z.shape; xs=np.linspace(0,LX,nx+1)-LX/2; ys=np.linspace(0,ly,ny)+y0
    Z=np.concatenate([z,z[:,:1]],1); C=np.concatenate([col,col[:,:1]],1)
    # three copies so shadows and edges wrap round
    for off in (-LX,0,LX):
        X,Y=np.meshgrid(xs+off,ys); v=np.stack([X,Y,Z],-1).reshape(-1,3).astype(np.float32); n=nx+1
        i=(np.arange(ny-1)[:,None]*n+np.arange(nx)[None,:]).ravel(); f=np.stack([i,i+1,i+n+1,i+n],-1).astype(np.int32)
        me=bpy.data.meshes.new(name); me.vertices.add(len(v)); me.vertices.foreach_set('co',v.ravel()); me.loops.add(f.size); me.loops.foreach_set('vertex_index',f.ravel()); me.polygons.add(len(f)); me.polygons.foreach_set('loop_start',np.arange(0,f.size,4,dtype=np.int32)); me.update(calc_edges=True)
        a=me.color_attributes.new('Col','FLOAT_COLOR','POINT'); a.data.foreach_set('color',np.concatenate([C.reshape(-1,3),np.ones((len(v),1))],1).astype(np.float32).ravel())
        o=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(o)
        m=bpy.data.materials.get('vc')
        if not m:
            m=bpy.data.materials.new('vc'); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; b.inputs['Roughness'].default_value=1; b.inputs['Specular IOR Level'].default_value=0
            at=m.node_tree.nodes.new('ShaderNodeVertexColor'); at.layer_name='Col'; m.node_tree.links.new(at.outputs[0],b.inputs['Base Color'])
        me.materials.append(m)
def hexc(h): return np.array(lin(h)[:3])
def ss(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def shot(name,H,row,pitch,az,el,power,sky,samples=24,cx=0):
    import bl; bl.PITCH=pitch; bl.SS=3; camera(W,H,cx,row); sun(az,el,power,1.2); render(name,sky=sky,samples=samples,local=False)
def mesas():
    reset(); NX,NY=1536,300; LY=11; x=np.linspace(0,LX,NX,endpoint=False); y=np.linspace(0,LY,NY); X,Y=np.meshgrid(x,y)
    n1=pnoise((NY,NX),1.6,1); n2=pnoise((NY,NX),1.0,2,lo=30); flu=pnoise((NY,NX),.55,3,lo=70,sy=.25); big=pnoise((NY,NX),2.2,4)
    z=.10+.16*big+.05*n1; body=np.zeros_like(z); cl=np.zeros_like(z)
    B=[(2.75,3.0,.5,.5,1.62),(16.2,7.0,.8,.7,1.55),(2.1,3.2,1.15,.7,2.15),(3.55,4.4,.24,.24,1.75),(6.1,7.2,2.0,1.1,1.5),(12.2,5.2,1.5,.8,2.2),(14.35,4.0,.2,.2,1.9),(14.9,4.3,.16,.18,1.45),(17.4,8.0,2.3,1.2,1.25),(19.8,3.0,.8,.55,1.85),(22.7,6.0,1.25,.9,2.1),(24.6,2.2,.33,.3,1.2)]
    for cx,cy,a,b,h in B:
        dx=(X-cx+LX/2)%LX-LX/2; dy=Y-cy; d=(np.abs(dx/a)**2.6+np.abs(dy/b)**2.6)**(1/2.6); s=.35/min(a,1.2)
        d=d*(1+.10*n1)+flu*.20*s*2+n2*.05*s*2
        cliff=1-ss(1,1.0+.10*s*2,d); tal=np.exp(-np.maximum(d-1,0)*(1.55*max(a,.45)))*.40; top=(1+.02*n2)*cliff
        h_=h*np.maximum(top,tal*(1+.10*flu)); step=ss(1.0,1.02,1/np.maximum(d,.01)); z=np.maximum(z,h_+z*.4); body=np.maximum(body,cliff)
    lay=np.sin(z*21+n1*2.2)*.5+.5 
    red,dkr,tan,sand=hexc('#b04a2a'),hexc('#7c2f1f'),hexc('#d07a48'),hexc('#b56a42')
    c=red+(dkr-red)*(lay[...,None]**2)*.9; c=c+(tan-c)*(ss(.72,.95,np.sin(z*9.3+1)*.5+.5)[...,None])*.55
    t=ss(.02,.6,body)[...,None]; c=sand*(1-t)+c*t; c*= (1+.18*n2[...,None]); field(z,np.clip(c,.01,1),LY,0,'mesa'); shot('t_mesa',122,116,5,24,17,4.2,.30)
def band(shape,f,seed,ay=1.0):
    r=np.random.default_rng(seed); F=np.fft.fft2(r.normal(size=shape)); ky=np.fft.fftfreq(shape[0])*shape[0]*ay; kx=np.fft.fftfreq(shape[1])*shape[1]
    k=np.hypot(*np.meshgrid(ky,kx,indexing='ij')); a=np.exp(-((k-f)/(f*.38))**2); a[0,0]=0; n=np.real(np.fft.ifft2(F*a)); return n/n.std()
def alps():
    """real mountains: peaks with straight flanks, ridges running down from each, snow lying between the rocks"""
    reset(); NX,NY=1536,300; LY=10; x=np.linspace(0,LX,NX,endpoint=False); y=np.linspace(0,LY,NY); X,Y=np.meshgrid(x,y); sh=(NY,NX); AR=LX/LY
    w1,w2=band(sh,10,1,AR)*.10+band(sh,26,2,AR)*.045,band(sh,10,3,AR)*.10+band(sh,26,4,AR)*.045; r=np.random.default_rng(11)
    P=[(1.4,6.2,2.7),(3.6,7.4,3.5),(5.5,5.4,2.2),(7.6,7.0,3.2),(9.9,6.0,2.6),(11.6,7.8,3.9),(13.9,5.8,2.5),(15.8,7.2,3.3),(18.1,6.2,2.8),(20.2,7.6,3.7),(22.4,5.8,2.3),(24.3,7.0,3.0),(2.6,3.6,1.1),(6.7,3.4,1.3),(10.8,3.7,1.2),(14.8,3.3,1.0),(19.0,3.6,1.35),(23.4,3.5,1.1)]
    z=np.full(sh,.04); rk=np.zeros(sh)
    for cx,cy,h in P:
        dx=(X+w1-cx+LX/2)%LX-LX/2; dy=Y+w2-cy; d=np.hypot(dx,dy*1.05); a=np.arctan2(dy,dx); p1,p2=r.uniform(0,6.28,2); m=np.cos(5*a+p1)*.17+np.cos(11*a+p2)*.075; H=h-d*1.18*(1+m)-.10*np.sin(d*5+p1)*np.exp(-d); k=H>z; z=np.where(k,H,z); rk=np.where(k,-m*3.2,rk)
    z=np.maximum(z+band(sh,60,8,AR)*.018,.03); hi=(z/3.6).clip(0,1); rock=ss(.10,.62,rk+band(sh,40,9,AR)*.16+band(sh,110,10,AR)*.12-.05)*ss(.03,.16,hi); c=hexc('#f3f7ff')*(1-rock[...,None])+hexc('#4d5674')*rock[...,None]
    field(z,c,LY,0,'alp'); shot('t_alps',178,174,4,152,24,3.3,.34,28)
def dunes():
    reset(); NX,NY=1536,160; LY=5; n=pnoise((NY,NX),2.1,21); m=pnoise((NY,NX),1.0,22,lo=26); z=.42+.75*ss(-.5,.8,n)*np.linspace(.35,1,NY)[:,None]+.035*m
    c=hexc('#b8703f')*(1+.25*m[...,None]); field(z,np.clip(c,.01,1),LY,0,'dune')
    import random; random.seed(3); rk=mat('#8d4a2e',.95,var=.4,scale=5); gr=mat('#5b6e4a',.9,var=.3); br=mat('#8a7a4a',.95,var=.3)
    def at(x,y): return z[int(np.clip(y/LY*NY,0,NY-1)),int(((x+LX/2)/LX)%1*NX)]
    for i in range(70):
        x=random.uniform(-LX/2,LX/2); y=random.uniform(.2,4.6); h=at(x,y); k=random.random()
        for off in ([0]+([LX] if x<-LX/2+1 else [])+([-LX] if x>LX/2-1 else [])):
            if k<.45: ball(random.uniform(.05,.14),x+off,y,h,rk,(1.3,1,.8),sub=2,rough=.7,seed=i)
            elif k<.85: ball(random.uniform(.06,.11),x+off,y,h+.03,br if k<.65 else gr,(1.2,1,.8),sub=2,rough=.9,seed=i)
            else:
                H=random.uniform(.35,.75); tube([(x+off,y,h-.05),(x+off,y,h+H)],.055,gr); s=random.choice((-1,1)); tube([(x+off,y,h+H*.45),(x+off+s*.16,y,h+H*.5),(x+off+s*.17,y,h+H*.8)],.036,gr)
                if random.random()<.6: tube([(x+off,y,h+H*.55),(x+off-s*.14,y,h+H*.6),(x+off-s*.15,y,h+H*.85)],.032,gr)
    shot('t_dune',74,72,7,48,17,3.4,.36)
def leafmesh(cs,rad,n,size,m,seed,flat=1.0,upper=False,loose=0):
    """many small leaf cards scattered over blobs; one mesh"""
    r=np.random.default_rng(seed); k=len(cs); idx=r.integers(0,k,n); d=r.normal(size=(n,3)); d/=np.linalg.norm(d,axis=1,keepdims=True)
    if upper: d[:,2]=np.abs(d[:,2])
    c=np.array(cs)[idx]; R=np.array(rad)[idx][:,None]; p=c+d*R*((.72-loose*.3)+(.33+loose*.75)*r.random((n,1)))*np.array([1,1,flat])
    a=r.normal(size=(n,3)); a-=d*(a*d).sum(1,keepdims=True)*.8; a/=np.linalg.norm(a,axis=1,keepdims=True); b=np.cross(d,a); s=size*(.6+.8*r.random((n,1)))
    v=np.stack([p-a*s-b*s*.7,p+a*s-b*s*.7,p+a*s+b*s*.7,p-a*s+b*s*.7],1).reshape(-1,3); f=np.arange(4*n).reshape(-1,4)
    me=bpy.data.meshes.new('leaf'); me.from_pydata(v.tolist(),[],f.tolist()); me.update(); o=bpy.data.objects.new('leaf',me); bpy.context.collection.objects.link(o); me.materials.append(m); return o
def woods():
    """wooded hills for the foraging stop"""
    reset(); NX,NY=1024,160; LY=7; n=pnoise((NY,NX),2.2,31); z=.1+1.55*ss(-.6,.9,n)*np.linspace(.15,1,NY)[:,None]**.8; field(z,np.ones((NY,NX,3))*hexc('#3e5a2c'),LY,0,'h')
    r=np.random.default_rng(5); gs=[mat(c,.9) for c in ('#4f7a34','#6b8f3a','#3d6a3a','#8a9a3c','#557f45')]; dk=mat('#24401f',.9)
    G=[[] for _ in gs]; 
    for i in range(1500):
        x=r.uniform(-LX/2,LX/2); y=LY*r.random()**.8; h=z[int(y/LY*(NY-1)),int(((x+LX/2)/LX)%1*NX)]; R=r.uniform(.10,.2); g=r.integers(0,5)
        for off in ([0]+([LX] if x<-LX/2+.5 else [])+([-LX] if x>LX/2-.5 else [])): G[g].append((x+off,y,h+R*.8,R))
    for g,m in zip(G,gs): leafmesh([q[:3] for q in g],[q[3] for q in g],len(g)*26,.05,m,1,1.15); 
    allq=sum(G,[]); leafmesh([q[:3] for q in allq],[q[3]*.72 for q in allq],len(allq)*8,.075,dk,2,1.1)
    shot('t_woods',128,124,9,40,30,3.0,.6)
def farm():
    """soft green hills with a barn, a silo and a water tower"""
    reset(); NX,NY=1024,160; LY=7; n=pnoise((NY,NX),2.6,41); z=.1+1.0*ss(-.7,.9,n)*np.linspace(.2,1,NY)[:,None]; st=pnoise((NY,NX),1.8,42); c=np.where((np.sin(st*34)>0)[...,None],hexc('#7fa347'),hexc('#93b356')); c=np.where((st>.25)[...,None],hexc('#c8b45e'),c); field(z,c,LY,0,'h')
    r=np.random.default_rng(8); gs=[mat(k,.9) for k in ('#4a7a35','#5f8f3d')]; cs=[[],[]]
    def at(x,y): return z[int(np.clip(y/LY*(NY-1),0,NY-1)),int(((x+LX/2)/LX)%1*NX)]
    for row in range(9):
        y=r.uniform(.6,6.6); x0=r.uniform(-LX/2,LX/2); 
        for j in range(r.integers(6,22)):
            x=(x0+j*.2+LX/2)%LX-LX/2; R=r.uniform(.08,.17)
            for off in ([0]+([LX] if x<-LX/2+.5 else [])+([-LX] if x>LX/2-.5 else [])): cs[row%2].append((x+off,y,at(x,y)+R*.7,R))
    for q,m in zip(cs,gs): leafmesh([k[:3] for k in q],[k[3] for k in q],len(q)*30,.045,m,3,1.1)
    red=mat('#b23a26',.8,var=.15); wh=mat('#f0ece0',.7); rf=mat('#6d6a70',.8); al=mat('#c3c8cf',.4,.3)
    for bx,by in ((-8.2,3.2),(4.4,4.4)):
        h=at(bx,by)-.04; prism([(-.38,0),(.38,0),(.38,.36),(.24,.56),(0,.66),(-.24,.56),(-.38,.36)],.7,bx,by,h,red,0); 
        for s in (-1,1): box(.3,.74,.03,bx+s*.33,by,h+.43,rf,(0,s*56,0),bevel=0); box(.3,.74,.03,bx+s*.13,by,h+.6,rf,(0,s*24,0),bevel=0)
        box(.2,.02,.24,bx,by-.36,h,wh,bevel=0); cyl(.15,.86,bx+.66,by+.1,h,al,n=14); ball(.15,bx+.66,by+.1,h+.86,al,(1,1,.7))
    wx,wy=-1.2,5.2; h=at(wx,wy); 
    for s in ((-.16,-.16),(.16,-.16),(-.16,.16),(.16,.16)): tube([(wx+s[0]*1.3,wy+s[1]*1.3,h),(wx+s[0]*.8,wy+s[1]*.8,h+1.0)],.016,al)
    cyl(.26,.3,wx,wy,h+1.0,mat('#9fc0d4',.5),n=18); cyl(.27,.14,wx,wy,h+1.3,mat('#7fa6bf',.5),r2=.02,n=18)
    shot('t_farm',98,94,8,38,34,3.0,.62)
def pines():
    """a row of snowy pines for the middle distance"""
    reset(); r=np.random.default_rng(12); NX,NY=1024,90; LY=4; n=pnoise((NY,NX),2.2,51); z=.1+.5*ss(-.6,.9,n)*np.linspace(.3,1,NY)[:,None]; field(z,np.ones((NY,NX,3))*hexc('#e6eefc'),LY,0,'h')
    gd,sn=mat('#23423f',.9),mat('#f1f6ff',.8); A,B=[],[]
    for i in range(190):
        x=r.uniform(-LX/2,LX/2); y=r.uniform(.3,3.9); H=r.uniform(.6,1.35)*(.8+.1*y); h=z[int(y/LY*(NY-1)),int(((x+LX/2)/LX)%1*NX)]
        for off in ([0]+([LX] if x<-LX/2+.6 else [])+([-LX] if x>LX/2-.6 else [])):
            for k in range(7):
                t=k/7; R=H*.24*(1-t)+.02; A.append((x+off,y,h+H*(.12+t*.86),R)); B.append((x+off,y,h+H*(.17+t*.86),R*.93))
    leafmesh([q[:3] for q in A],[q[3] for q in A],len(A)*22,.034,gd,1,.42); leafmesh([q[:3] for q in B],[q[3] for q in B],len(B)*15,.032,sn,2,.36,True)
    shot('t_pines',92,90,8,150,30,2.8,.5)
if __name__=='__main__':
    for n in sys.argv[1:]: globals()[n]()
