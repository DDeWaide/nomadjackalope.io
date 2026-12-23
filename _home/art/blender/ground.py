"""Ground the jackalope walks on: strips that repeat every 512 pixels. 46 px of ground behind his feet, 74 in front."""
from bl import *
from terrain import pnoise,hexc,ss,leafmesh
import numpy as np, sys, random, bl
W=512; LX=W/PPM; H=120; ROW=46; D0,D1=-7.2,4.6
def base(z,col,name='g'):
    ny,nx=z.shape; xs=np.linspace(0,LX,nx+1)-LX/2; ys=np.linspace(D0,D1,ny); Z=np.concatenate([z,z[:,:1]],1); C=np.concatenate([col,col[:,:1]],1)
    for off in (-LX,0,LX):
        X,Y=np.meshgrid(xs+off,ys); v=np.stack([X,Y,Z],-1).reshape(-1,3).astype(np.float32); n=nx+1
        i=(np.arange(ny-1)[:,None]*n+np.arange(nx)[None,:]).ravel(); f=np.stack([i,i+1,i+n+1,i+n],-1).astype(np.int32)
        me=bpy.data.meshes.new(name); me.vertices.add(len(v)); me.vertices.foreach_set('co',v.ravel()); me.loops.add(f.size); me.loops.foreach_set('vertex_index',f.ravel()); me.polygons.add(len(f)); me.polygons.foreach_set('loop_start',np.arange(0,f.size,4,dtype=np.int32)); me.update(calc_edges=True)
        a=me.color_attributes.new('Col','FLOAT_COLOR','POINT'); a.data.foreach_set('color',np.concatenate([C.reshape(-1,3),np.ones((len(v),1))],1).astype(np.float32).ravel())
        o=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(o); m=bpy.data.materials.get('vc')
        if not m:
            m=bpy.data.materials.new('vc'); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; b.inputs['Roughness'].default_value=1; b.inputs['Specular IOR Level'].default_value=0
            at=m.node_tree.nodes.new('ShaderNodeVertexColor'); at.layer_name='Col'; m.node_tree.links.new(at.outputs[0],b.inputs['Base Color'])
        me.materials.append(m)
NX,NY=900,820
def scatter(n,fn,seed,clear=.0):
    r=random.Random(seed)
    for i in range(n):
        x=r.uniform(-LX/2,LX/2); y=r.uniform(D0,D1)
        if abs(y+.1)<clear: continue
        for off in ([0]+([LX] if x<-LX/2+.6 else [])+([-LX] if x>LX/2-.6 else [])): fn(x+off,y,random.Random(seed*1000+i),i)
def shot(name,az=48,el=26,power=2.9,sky=.45): bl.PITCH=16; bl.SS=4; camera(W,H,0,ROW); sun(az,el,power,1.5); render(name,sky=sky,samples=28,local=False)
Yg=np.linspace(D0,D1,NY)[:,None]; PATH=np.exp(-((Yg+.15)/.75)**2)
def sand():
    reset(); n=pnoise((NY,NX),1.7,61); m=pnoise((NY,NX),.9,62,lo=30); cr=np.abs(pnoise((NY,NX),1.1,63,lo=9)); crack=ss(.05,.0,cr)*(1-PATH)
    z=.10*n*(1-.7*PATH)+.022*m-.03*crack; c=hexc('#c07c4a')*(1+.30*m[...,None]+.25*n[...,None]); c=c*(1-.45*crack[...,None]); c=c*(1-.0*PATH[...,None])+hexc('#d79a62')*.28*PATH[...,None]
    base(z,np.clip(c,.01,1)); rk=[mat(k,.95,var=.3,scale=8) for k in ('#8f5336','#b3714a','#6d4030')]; gr=mat('#8c8a52',.95)
    scatter(330,lambda x,y,r,i:ball(r.uniform(.014,.05),x,y,.0,rk[i%3],(1.3,1,.8),sub=1,rough=.6,seed=i),7,.35)
    def tuft(x,y,r,i): 
        for k in range(11): a=r.uniform(-.6,.6); tube([(x+r.uniform(-.05,.05),y,0),(x+a*.22,y+r.uniform(-.06,.06),r.uniform(.12,.26))],.007,gr,res=2)
    scatter(26,tuft,9,.7); shot('g_sand')
def snow():
    reset(); n=pnoise((NY,NX),2.0,71); m=pnoise((NY,NX),1.2,72,lo=16); z=.17*n*(1-.6*PATH)+.022*m-.06*PATH; c=hexc('#eaf1ff')*(1+.03*m[...,None])
    base(z,np.clip(c,.01,.95)); tw=mat('#5a4636',.95); 
    def tuft(x,y,r,i):
        for k in range(5): tube([(x+r.uniform(-.05,.05),y,0),(x+r.uniform(-.14,.14),y+r.uniform(-.05,.05),r.uniform(.12,.3))],.008,tw,res=2)
    scatter(12,tuft,3,.8); shot('g_snow',150,24,2.7,.5)
def grass():
    reset(); n=pnoise((NY,NX),1.8,81); m=pnoise((NY,NX),.9,82,lo=24); z=.06*n; dirt=ss(.25,.85,PATH+.25*m)[...,None]
    c=(hexc('#5f9440')*(1+.3*m[...,None]))*(1-dirt)+hexc('#b59468')*(1+.25*m[...,None])*dirt; base(z,np.clip(c,.01,1))
    gs=[mat(k,.9) for k in ('#6fa548','#4f8437','#8dbb55')]; r=np.random.default_rng(4); N=15000; x=r.uniform(-LX/2,LX/2,N); y=r.uniform(D0,D1,N); keep=(np.exp(-((y+.15)/.75)**2)+.2*r.normal(size=N))<.42
    x,y=x[keep],y[keep]; 
    for g,mt in enumerate(gs):
        s=np.arange(len(x))%3==g; X,Y=x[s],y[s]; h=r.uniform(.06,.15,len(X)); w=.014; t=r.uniform(-.05,.05,len(X)); v=np.stack([np.stack([X-w,Y,0*X],-1),np.stack([X+w,Y,0*X],-1),np.stack([X+t,Y,h],-1)],1).reshape(-1,3); mesh(v.tolist(),np.arange(len(v)).reshape(-1,3).tolist(),mt)
    fl=[mat(k,.8) for k in ('#f5f0e0','#f0c83a','#d88ad0')]; scatter(60,lambda x,y,r,i:ball(.03,x,y,.13,fl[i%3],sub=1),5,.9); shot('g_grass',40,34,2.9,.6)
def forest():
    reset(); n=pnoise((NY,NX),1.8,91); m=pnoise((NY,NX),.9,92,lo=20); z=.08*n; d=ss(.2,.8,PATH+.3*m)[...,None]; mo=ss(.0,.4,n+.4*m)[...,None]
    c=(hexc('#4a3b26')*(1-mo)+hexc('#4f6b2c')*mo)*(1+.4*m[...,None]); c=c*(1-d)+hexc('#7c5f40')*(1+.3*m[...,None])*d; base(z,np.clip(c,.01,1))
    lf=[mat(k,.9) for k in ('#a8622a','#c98a35','#6f7d35','#7e4a26','#58702f')]; r=random.Random(6)
    P=[(r.uniform(-LX/2,LX/2),r.uniform(D0,D1)) for i in range(2600)]
    for g,mt in enumerate(lf):
        v=[];f=[]
        for i,(x,y) in enumerate(P):
            if i%5!=g: continue
            s=r.uniform(.03,.06); a=r.uniform(0,6.28); k=len(v); v+=[(x+s*math.cos(a),y+s*math.sin(a)*1.4,.03+r.uniform(0,.05)),(x+s*math.cos(a+1.57)*.6,y+s*math.sin(a+1.57),.03),(x-s*math.cos(a),y-s*math.sin(a)*1.4,.03+r.uniform(0,.04)),(x-s*math.cos(a+1.57)*.6,y-s*math.sin(a+1.57),.03)]; f.append((k,k+1,k+2,k+3))
        mesh(v,f,mt)
    fern=mat('#5d8f38',.9)
    def fr(x,y,r,i):
        for k in range(9):
            a=k/9*6.28; L=r.uniform(.2,.34); tube([(x,y,0),(x+.5*L*math.cos(a),y+.5*L*math.sin(a),L*.7),(x+L*math.cos(a),y+L*math.sin(a),L*.55)],.016,fern,[1,1.4,.3],res=2)
    scatter(30,fr,8,.9); shot('g_forest',60,36,2.8,.55)
if __name__=='__main__':
    for n in sys.argv[1:]: globals()[n]()
