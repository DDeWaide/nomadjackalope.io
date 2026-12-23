import bpy, numpy as np, math, os, sys, time
OUT='/home/claude/flieg/bl/out/'; rng=np.random.default_rng(1763); TAU=math.tau
def lin(h): c=np.array([(h>>16)&255,(h>>8)&255,h&255])/255.; return np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)
class Mesh:
    def __init__(s): s.v=[];s.f=[];s.c=[];s.n=0
    def add(s,v,f,c):
        v=np.asarray(v,float); f=np.asarray(f,int); c=np.asarray(c,float); 
        if c.ndim==1: c=np.tile(c,(len(v),1))
        s.v.append(v); s.f.append(f+s.n); s.c.append(c); s.n+=len(v)
    def obj(s,name='m',rough=.8,smooth=True,trans=0):
        v=np.concatenate(s.v); f=np.concatenate(s.f); c=np.concatenate(s.c); me=bpy.data.meshes.new(name); me.vertices.add(len(v)); me.vertices.foreach_set('co',v.ravel()); k=f.shape[1]
        me.loops.add(f.size); me.loops.foreach_set('vertex_index',f.ravel()); me.polygons.add(len(f)); me.polygons.foreach_set('loop_start',np.arange(0,f.size,k)); me.update(calc_edges=True)
        a=me.color_attributes.new('Col','FLOAT_COLOR','POINT'); a.data.foreach_set('color',np.c_[c,np.ones(len(c))].ravel()); me.polygons.foreach_set('use_smooth',np.full(len(f),smooth)); o=bpy.data.objects.new(name,me); bpy.context.scene.collection.objects.link(o)
        m=bpy.data.materials.new(name); m.use_nodes=True; nt=m.node_tree; nt.nodes.clear(); at=nt.nodes.new('ShaderNodeAttribute'); at.attribute_name='Col'; d=nt.nodes.new('ShaderNodeBsdfDiffuse'); out=nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(at.outputs['Color'],d.inputs['Color'])
        if trans:
            t=nt.nodes.new('ShaderNodeBsdfTranslucent'); mx=nt.nodes.new('ShaderNodeMixShader'); mx.inputs[0].default_value=trans; nt.links.new(at.outputs['Color'],t.inputs['Color']); nt.links.new(d.outputs[0],mx.inputs[1]); nt.links.new(t.outputs[0],mx.inputs[2]); nt.links.new(mx.outputs[0],out.inputs['Surface'])
        else: nt.links.new(d.outputs[0],out.inputs['Surface'])
        me.materials.append(m); return o
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.device='CPU'; sc.cycles.use_denoising=False; sc.render.film_transparent=True; sc.cycles.max_bounces=3; sc.cycles.diffuse_bounces=2; sc.cycles.transparent_max_bounces=4; sc.render.image_settings.file_format='PNG'; sc.render.image_settings.color_mode='RGBA'; sc.render.image_settings.color_depth='16'; sc.render.use_persistent_data=True
    w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; nt=w.node_tree; bg=next(n for n in nt.nodes if n.type=='BACKGROUND'); bg.inputs[0].default_value=(1,1,1,1); bg.inputs[1].default_value=1.0; return sc
def camera(sc,x0,y0,w,h,z=10):
    c=bpy.data.cameras.new('c'); c.type='ORTHO'; c.ortho_scale=max(w,h); c.clip_end=50; o=bpy.data.objects.new('c',c); sc.collection.objects.link(o); o.location=(x0+w/2,y0+h/2,z); sc.camera=o
def emit(kind,zr=(0,1)):
    m=bpy.data.materials.new('ov_'+kind); m.use_nodes=True; nt=m.node_tree; nt.nodes.clear(); g=nt.nodes.new('ShaderNodeNewGeometry'); e=nt.nodes.new('ShaderNodeEmission'); o=nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(e.outputs[0],o.inputs[0])
    if kind=='normal':
        # faces seen from behind get their normal turned to the camera
        a=nt.nodes.new('ShaderNodeVectorMath'); a.operation='MULTIPLY_ADD'; a.inputs[1].default_value=(.5,.5,.5); a.inputs[2].default_value=(.5,.5,.5); nt.links.new(g.outputs['Normal'],a.inputs[0]); nt.links.new(a.outputs[0],e.inputs[0])
    else:
        s=nt.nodes.new('ShaderNodeSeparateXYZ'); r=nt.nodes.new('ShaderNodeMapRange'); r.inputs['From Min'].default_value=zr[0]; r.inputs['From Max'].default_value=zr[1]; nt.links.new(g.outputs['Position'],s.inputs[0]); nt.links.new(s.outputs[2],r.inputs['Value']); nt.links.new(r.outputs[0],e.inputs[0])
    return m
def render(sc,name,w,h,spp=48,zr=None):
    t=time.time(); sc.render.resolution_x=w; sc.render.resolution_y=h; vl=sc.view_layers[0]; sc.view_settings.view_transform='Raw'; sc.view_settings.look='None'
    for k,n in (('col',spp),('normal',10),('height',8)):
        if k=='height' and not zr: continue
        vl.material_override=None if k=='col' else emit(k,zr or (0,1)); sc.cycles.samples=n; sc.cycles.use_denoising=(k=='col'); sc.render.filepath=OUT+f'{name}_{k}.png'; bpy.ops.render.render(write_still=True)
    print(name,round(time.time()-t,1),'s',flush=True)
def tubes(M,pts,rad,col,sides=6):
    pts=np.asarray(pts,float); n=len(pts); rad=np.broadcast_to(rad,(n,)); t=np.gradient(pts,axis=0); t/=np.linalg.norm(t,axis=1)[:,None]; up=np.array([0,0,1.]); a=np.cross(t,up); l=np.linalg.norm(a,axis=1); a[l<1e-3]=[1,0,0]; a/=np.linalg.norm(a,axis=1)[:,None]; b=np.cross(a,t); q=np.arange(sides)/sides*TAU; V=(pts[:,None]+rad[:,None,None]*(np.cos(q)[None,:,None]*a[:,None]+np.sin(q)[None,:,None]*b[:,None])).reshape(-1,3); F=[]
    for i in range(n-1):
        for j in range(sides): k=(j+1)%sides; F.append([i*sides+j,i*sides+k,(i+1)*sides+k,(i+1)*sides+j])
    M.add(V,F,col)
def needles(M,base,direc,length,width,col):
    # many slim four-sided needles at once
    base=np.asarray(base,float); d=np.asarray(direc,float); d/=np.linalg.norm(d,axis=1)[:,None]; n=len(base); up=np.tile([0,0,1.],(n,1)); s=np.cross(d,up); l=np.linalg.norm(s,axis=1); s[l<1e-3]=[1,0,0]; s/=np.linalg.norm(s,axis=1)[:,None]; u=np.cross(s,d); L=np.broadcast_to(length,(n,))[:,None]; W=np.broadcast_to(width,(n,))[:,None]
    ring=lambda f,w:[base+d*L*f+s*W*w,base+d*L*f+u*W*w*.7,base+d*L*f-s*W*w,base+d*L*f-u*W*w*.7]; R=[ring(0,.5),ring(.45,1),ring(1,.12)]; V=np.stack([x for r in R for x in r],1).reshape(-1,3); F=[]
    for a in range(2):
        for j in range(4): k=(j+1)%4; F.append([a*4+j,a*4+k,a*4+4+k,a*4+4+j])
    F=np.array(F); FF=(F[None]+np.arange(n)[:,None,None]*12).reshape(-1,4); col=np.asarray(col); C=np.repeat(col,12,0); sh=np.tile(np.repeat([.72,1,1.12],4),n)[:,None]; M.add(V,FF,C*sh)
def leaf(M,pos,yaw,size,kind,col,curl=.3,pitch=0,roll=0,nx=7,ny=5):
    t=np.linspace(0,1,nx); v=np.linspace(-1,1,ny)
    if kind=='birch': w=.40*np.sin(np.pi*np.clip(t*1.02,0,1)**.62)**.9*(1-t*.35)
    elif kind=='oak': w=(.13+.25*np.sin(np.pi*t**1.2)**.8)*(1+.34*np.cos(t*TAU*3.6))*np.clip((1-t)*7,0,1)*np.clip(t*8+.15,0,1)
    elif kind=='maple': w=.55*np.abs(np.cos((t-.38)*3.4))*(1+.4*np.cos(t*TAU*2.6))*np.clip((1-t)*4,0,1)
    else: w=.31*np.sin(np.pi*t**.86)
    X=np.repeat(t[:,None]-.5,ny,1); Y=w[:,None]*v[None]; Z=np.abs(v)[None]*w[:,None]*.35*curl*2+curl*((t[:,None]-.5)**2)*1.1+np.sin(X*9+Y*13)*.02
    P=np.stack([X,Y,Z],-1).reshape(-1,3)*size; cr,sr,cp,sp,cy,sy=math.cos(roll),math.sin(roll),math.cos(pitch),math.sin(pitch),math.cos(yaw),math.sin(yaw); Rm=np.array([[cy,-sy,0],[sy,cy,0],[0,0,1]])@np.array([[cp,0,sp],[0,1,0],[-sp,0,cp]])@np.array([[1,0,0],[0,cr,-sr],[0,sr,cr]]); P=P@Rm.T+np.asarray(pos)
    F=[[i*ny+j,(i+1)*ny+j,(i+1)*ny+j+1,i*ny+j+1] for i in range(nx-1) for j in range(ny-1)]; vein=1-.33*(np.abs(v)<.05)[None]*np.ones((nx,1))-.10*(np.cos(t*40)[:,None]*np.abs(v)[None]); edge=1-.22*np.abs(v)[None]**3*np.ones((nx,1)); M.add(P,F,np.asarray(col)[None]*(vein*edge).reshape(-1,1))
