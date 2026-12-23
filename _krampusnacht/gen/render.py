# Renders one set: python render.py NAME PX_PER_UNIT SAMPLES [x0 x1 v0 v1]
import bpy, numpy as np, json, sys, math, time, os
from mathutils import Matrix, Vector
OUT='/home/claude/krampus/v2/out/'; name=sys.argv[1]; PX=float(sys.argv[2]); SPP=int(sys.argv[3]); rect=[float(a) for a in sys.argv[4:8]]; PITCH=0.70
t0=time.time(); bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
J=json.load(open(OUT+name+'.json')); raw=open(OUT+name+'.bin','rb').read(); meta=J['meta']; ROOM=name.startswith('room')
def arr(d,t): return np.frombuffer(raw,dtype=t,count=d[1],offset=d[0])
C=np.array([[1,0,0],[0,0,-1],[0,1,0]],np.float32)   # js (x,y,z) -> blender (x,-z,y)
def tob(v): return v@C.T
def srgb(h): c=[((h>>16)&255)/255,((h>>8)&255)/255,(h&255)/255]; return [(x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4) for x in c]
# ---------- materials ----------
_im={}
def IMG(n):
    if n not in _im: _im[n]=bpy.data.images.load(OUT+n+'.png'); _im[n].colorspace_settings.name='Non-Color'
    return _im[n]
def N(nt,t,**k):
    n=nt.nodes.new(t)
    for a,b in k.items():
        if a.startswith('i_'): n.inputs[a[2:].replace('_',' ')].default_value=b
        else: setattr(n,a,b)
    return n
def mat(nm,base=None,rough=.6,metal=0,**o):
    m=bpy.data.materials.new(nm); m.use_nodes=True; nt=m.node_tree; nt.nodes.clear(); L=nt.links.new; out=N(nt,'ShaderNodeOutputMaterial'); p=N(nt,'ShaderNodeBsdfPrincipled'); L(p.outputs[0],out.inputs[0]); p.inputs['Roughness'].default_value=rough; p.inputs['Metallic'].default_value=metal
    vc=N(nt,'ShaderNodeVertexColor',layer_name='Col'); pos=N(nt,'ShaderNodeNewGeometry'); col=vc.outputs[0]
    def noise(scale,detail=4,vec=None,rough=.55,dim=None):
        n=N(nt,'ShaderNodeTexImage'); hi=scale>8 and vec is None; n.image=IMG('n_hi' if hi else 'n_fine' if rough>.6 else 'n_soft'); mp=N(nt,'ShaderNodeMapping'); k=scale/(64 if hi else 8); mp.inputs['Scale'].default_value=(k,k,k); mp.inputs['Location'].default_value=(scale*.37,scale*.11,scale*.23); L(vec or pos.outputs['Position'],mp.inputs[0]); L(mp.outputs[0],n.inputs[0])
        if vec is None: n.projection='BOX'; n.projection_blend=.25
        return n
    def ramp(f,a,b,c0=(0,0,0,1),c1=(1,1,1,1)):
        r=N(nt,'ShaderNodeValToRGB'); r.color_ramp.elements[0].position=a; r.color_ramp.elements[1].position=b; r.color_ramp.elements[0].color=c0; r.color_ramp.elements[1].color=c1; L(f,r.inputs[0]); return r.outputs[0]
    def mul(a,b,f=1.,mode='MULTIPLY'):
        x=N(nt,'ShaderNodeMix',data_type='RGBA',blend_type=mode); x.inputs[0].default_value=f if not hasattr(f,'links') else 0
        if hasattr(f,'links'): L(f,x.inputs[0])
        for s,v in ((6,a),(7,b)):
            if hasattr(v,'links'): L(v,x.inputs[s])
            else: x.inputs[s].default_value=v
        return x.outputs[2]
    def bump(h,dist,strength=1.,nrm=None):
        b=N(nt,'ShaderNodeBump'); b.inputs['Distance'].default_value=dist; b.inputs['Strength'].default_value=strength; L(h,b.inputs['Height'])
        if nrm: L(nrm,b.inputs['Normal'])
        return b.outputs[0]
    return m,nt,L,p,col,pos,noise,ramp,mul,bump,out
def uvvec(nt,L,sx,sy):
    u=N(nt,'ShaderNodeUVMap'); u.uv_map='UV'; mp=N(nt,'ShaderNodeMapping'); mp.inputs['Scale'].default_value=(sx,sy,1); L(u.outputs[0],mp.inputs[0]); return mp.outputs[0]
MT={}
def build():
    # snow
    m,nt,L,p,col,pos,noise,ramp,mul,bump,out=mat('snow',rough=.55); n1=noise(2.2,6); n2=noise(26,3); n3=noise(140,2); L(mul(ramp(n1.outputs[0],.3,.75,(.70,.78,.90,1),(.90,.93,.97,1)),col,1),p.inputs['Base Color']); L(bump(n3.outputs[0],.006,.55,bump(n2.outputs[0],.03,.5,bump(n1.outputs[0],.10,.5))),p.inputs['Normal']);  p.inputs['Specular IOR Level'].default_value=.35; MT['snow']=m
    # ground: snow, trodden snow, ice (uv.x = trodden, uv.y = ice)
    m,nt,L,p,col,pos,noise,ramp,mul,bump,out=mat('ground',rough=.6); u=N(nt,'ShaderNodeUVMap'); u.uv_map='UV'; sx=N(nt,'ShaderNodeSeparateXYZ'); L(u.outputs[0],sx.inputs[0]); n1=noise(1.3,7); n2=noise(17,4); n3=noise(120,2); clean=ramp(n1.outputs[0],.3,.75,(.68,.76,.89,1),(.90,.93,.97,1)); dirt=ramp(n2.outputs[0],.35,.7,(.26,.25,.27,1),(.66,.68,.74,1)); f=N(nt,'ShaderNodeMath',operation='MULTIPLY'); f.inputs[1].default_value=.8; L(sx.outputs[0],f.inputs[0]); c=mul(clean,dirt,f.outputs[0],'MIX')
    v=N(nt,'ShaderNodeTexVoronoi',feature='DISTANCE_TO_EDGE'); v.inputs['Scale'].default_value=.62; w=noise(1.6,5); vm=N(nt,'ShaderNodeVectorMath',operation='ADD'); L(pos.outputs['Position'],vm.inputs[0]); sc_=N(nt,'ShaderNodeVectorMath',operation='SCALE'); sc_.inputs['Scale'].default_value=.9; L(w.outputs[0],sc_.inputs[0]); L(sc_.outputs[0],vm.inputs[1]); L(vm.outputs[0],v.inputs['Vector']); crack=ramp(v.outputs[0],.0,.022,(.8,.9,1,1),(0,0,0,1)); frost=ramp(n1.outputs[0],.45,.72); ice=mul(mul((.035,.11,.17,1),(.5,.62,.72,1),frost,'MIX'),crack,.6,'ADD'); L(mul(c,ice,sx.outputs[1],'MIX'),p.inputs['Base Color']); r=N(nt,'ShaderNodeMapRange'); r.inputs['To Min'].default_value=.62; r.inputs['To Max'].default_value=.12; L(sx.outputs[1],r.inputs[0]); L(r.outputs[0],p.inputs['Roughness']); bs=N(nt,'ShaderNodeMapRange'); bs.inputs['To Min'].default_value=.7; bs.inputs['To Max'].default_value=.05; L(sx.outputs[1],bs.inputs[0]); b1=N(nt,'ShaderNodeBump'); b1.inputs['Distance'].default_value=.035; L(n2.outputs[0],b1.inputs['Height']); L(bs.outputs[0],b1.inputs['Strength']); b2=N(nt,'ShaderNodeBump'); b2.inputs['Distance'].default_value=.007; L(n3.outputs[0],b2.inputs['Height']); L(bs.outputs[0],b2.inputs['Strength']); L(b1.outputs[0],b2.inputs['Normal']); L(b2.outputs[0],p.inputs['Normal']); MT['ground']=m
    # timber, planks, bark
    for nm,sx_,sy_,rg,dark in (('wood',26,1.6,.55,.45),('planks',30,1.5,.5,.42),('floor',30,1.3,.34,.4),('bark',9,3,.85,.35)):
        m,nt,L,p,col,pos,noise,ramp,mul,bump,out=mat(nm,rough=rg); uv=uvvec(nt,L,sx_,sy_); g=noise(1.0,6,uv,.62); g2=noise(3.5,3,uv); c=mul(col,ramp(g.outputs[0],.28,.72,(dark,dark*.9,dark*.82,1),(1.25,1.22,1.18,1))); c=mul(c,ramp(noise(.9,3).outputs[0],.3,.7,(.72,.7,.68,1),(1.12,1.1,1.08,1))); h=g.outputs[0]
        if nm in('planks','floor'):
            uv2=uvvec(nt,L,1,1); br=N(nt,'ShaderNodeTexBrick'); br.offset=.37; br.inputs['Scale'].default_value=1; br.inputs['Mortar Size'].default_value=.0035; br.inputs['Brick Width'].default_value=1.3; br.inputs['Row Height'].default_value=.125 if nm=='planks' else .085; br.inputs['Color1'].default_value=(.78,.78,.78,1); br.inputs['Color2'].default_value=(1.12,1.1,1.05,1); br.inputs['Mortar'].default_value=(.06,.05,.045,1); rot=N(nt,'ShaderNodeMapping'); rot.inputs['Rotation'].default_value=(0,0,math.pi/2); L(uv2,rot.inputs[0]); L(rot.outputs[0],br.inputs['Vector']); c=mul(c,br.outputs[0]); nb=bump(br.outputs[1],-.02,1.); L(bump(h,.012,.6,nb),p.inputs['Normal'])
        else: L(bump(g2.outputs[0],.012,.5,bump(h,.03 if nm=='bark' else .014,.8)),p.inputs['Normal'])
        L(c,p.inputs['Base Color'])
        if nm=='floor': p.inputs['Coat Weight'].default_value=.18; p.inputs['Coat Roughness'].default_value=.3
        MT[nm]=m
    # plaster, stone
    m,nt,L,p,col,pos,noise,ramp,mul,bump,out=mat('plaster',rough=.85); a=noise(1.1,7); b=noise(9,5); c=noise(60,3); L(mul(mul(col,ramp(a.outputs[0],.3,.72,(.62,.58,.55,1),(1.1,1.08,1.05,1))),ramp(b.outputs[0],.35,.6,(.86,.85,.84,1),(1.05,1.05,1.05,1))),p.inputs['Base Color']); L(bump(c.outputs[0],.006,.6,bump(b.outputs[0],.035,.6)),p.inputs['Normal']); MT['plaster']=m
    for nm,k in (('stone',1),('cobble',1.0)):
        m,nt,L,p,col,pos,noise,ramp,mul,bump,out=mat(nm,rough=.72); a=noise(5,8,None,.65); b=noise(38,4)
        if nm=='cobble': oi=N(nt,'ShaderNodeObjectInfo'); col=ramp(oi.outputs['Random'],0,1,(.10,.10,.11,1),(.30,.275,.26,1)); p.inputs['Roughness'].default_value=.42
        L(mul(col,ramp(a.outputs[0],.3,.72,(.42,.42,.45,1),(1.25,1.22,1.18,1))),p.inputs['Base Color']); L(bump(b.outputs[0],.012,.7,bump(a.outputs[0],.05,.7)),p.inputs['Normal']); MT[nm]=m
    # simple surfaces
    def simple(nm,rough,metal=0,bs=None,bd=.004,vary=.25,**o):
        m,nt,L,p,col,pos,noise,ramp,mul,bump,out=mat(nm,rough=rough,metal=metal); n=noise(6,5); L(mul(col,ramp(n.outputs[0],.3,.7,(1-vary,)*3+(1,),(1+vary*.5,)*3+(1,))),p.inputs['Base Color'])
        if bs: L(bump(noise(bs,3).outputs[0],bd,.6),p.inputs['Normal'])
        for k,v in o.items(): p.inputs[k.replace('_',' ')].default_value=v
        MT[nm]=m; return p
    simple('iron',.38,.8,40,.004); simple('metal',.3,.9,40,.003); simple('gold',.2,1,30,.002,.12); simple('glass',.06,.35,None,0,.05,Coat_Weight=1.,Coat_Roughness=.03); simple('paint',.32,0,18,.004,.16,Coat_Weight=.55,Coat_Roughness=.18); simple('paper',.42,0,14,.004,.1); simple('ribbon',.35,0,30,.003,.12,Sheen_Weight=.5); simple('cloth',.92,0,70,.01,.22,Sheen_Weight=.35); simple('felt',.95,0,90,.008,.15,Sheen_Weight=.6); simple('bread',.62,0,22,.012,.4,Coat_Weight=.25); simple('coal',.5,0,60,.006,.3); simple('char',.95,0,30,.02,.5); simple('wax',.4,0,None,0,.05); simple('straw',.8,0,60,.01,.35); simple('wool',1,0,34,.03,.12,Sheen_Weight=.8)
    m,nt,L,p,col,pos,noise,ramp,mul,bump,out=mat('ice',rough=.08); p.inputs['Base Color'].default_value=(.75,.87,.98,1); p.inputs['Transmission Weight'].default_value=.75; p.inputs['IOR'].default_value=1.31; L(bump(noise(12,4).outputs[0],.03,.6),p.inputs['Normal']); MT['ice']=m
    m,nt,L,p,col,pos,noise,ramp,mul,bump,out=mat('needle',rough=.5); oi=N(nt,'ShaderNodeObjectInfo'); L(mul(ramp(noise(3,4).outputs[0],.3,.7,(.02,.075,.04,1),(.075,.19,.075,1)),ramp(oi.outputs['Random'],0,1,(.7,.75,.8,1),(1.35,1.25,1.1,1))),p.inputs['Base Color']); p.inputs['Specular IOR Level'].default_value=.4; MT['needle']=m
    for nm in ('rug','quilt'):
        m,nt,L,p,col,pos,noise,ramp,mul,bump,out=mat(nm,rough=.95); im=N(nt,'ShaderNodeTexImage'); im.image=bpy.data.images.load(OUT+nm+'.png'); u=N(nt,'ShaderNodeUVMap'); u.uv_map='UV'; L(u.outputs[0],im.inputs[0]); L(mul(im.outputs[0],ramp(noise(8,5).outputs[0],.3,.7,(.7,.7,.7,1),(1.1,1.1,1.1,1))),p.inputs['Base Color']); L(bump(noise(90,3).outputs[0],.012,.8),p.inputs['Normal']); p.inputs['Sheen Weight'].default_value=.4; MT[nm]=m
    # things that glow
    def glow(nm,strength,src='col'):
        m,nt,L,p,col,pos,noise,ramp,mul,bump,out=mat(nm); e=N(nt,'ShaderNodeEmission'); e.inputs[1].default_value=strength; c=col
        if src=='pane': im=N(nt,'ShaderNodeTexImage'); im.image=bpy.data.images.load(OUT+'pane.png'); u=N(nt,'ShaderNodeUVMap'); u.uv_map='UV'; L(u.outputs[0],im.inputs[0]); c=im.outputs[0]
        if src=='stained':
            u=N(nt,'ShaderNodeUVMap'); u.uv_map='UV'; v=N(nt,'ShaderNodeTexVoronoi'); v.inputs['Scale'].default_value=9; L(u.outputs[0],v.inputs['Vector']); vd=N(nt,'ShaderNodeTexVoronoi',feature='DISTANCE_TO_EDGE'); vd.inputs['Scale'].default_value=9; L(u.outputs[0],vd.inputs['Vector']); h=N(nt,'ShaderNodeSeparateColor'); L(v.outputs['Color'],h.inputs[0]); r=N(nt,'ShaderNodeValToRGB'); r.color_ramp.interpolation='CONSTANT'; el=r.color_ramp.elements; cs=[(0,(1,.12,.03,1)),(.22,(1,.55,.08,1)),(.42,(.06,.2,1,1)),(.6,(1,.8,.25,1)),(.78,(.05,.6,.2,1)),(.9,(.7,.05,.5,1))]; el[0].position=0; el[0].color=cs[0][1]; el[1].position=cs[1][0]; el[1].color=cs[1][1]
            for a,b in cs[2:]: q=el.new(a); q.color=b
            L(h.outputs[0],r.inputs[0]); c=mul(r.outputs[0],ramp(vd.outputs[0],.02,.035))
        L(c,e.inputs[0]); L(e.outputs[0],out.inputs[0]); m.cycles.emission_sampling='NONE'; MT[nm]=m
    glow('bulb',7); glow('starglow',7); glow('lampglass',9); glow('flame',9); glow('ember',5); glow('pane',2.6,'pane'); glow('stained',2.2,'stained'); glow('rose',3,'stained'); glow('clock',1.5); glow('nightpane',.5); glow('hotiron',5)
build()
GLOW={'bulb','starglow','lampglass','flame','ember','pane','stained','rose','clock','nightpane','hotiron'}
# ---------- meshes ----------
def mesh(nm,P,I,Nn=None,U=None,Cc=None,smooth=True,m=None):
    me=bpy.data.meshes.new(nm); nv=len(P); nt_=len(I)//3; me.vertices.add(nv); me.vertices.foreach_set('co',P.astype(np.float32).ravel()); me.loops.add(len(I)); me.loops.foreach_set('vertex_index',I.astype(np.int32)); me.polygons.add(nt_); me.polygons.foreach_set('loop_start',np.arange(0,len(I),3,dtype=np.int32)); me.update(calc_edges=True); me.validate()
    if smooth: me.polygons.foreach_set('use_smooth',np.ones(len(me.polygons),bool))
    if U is not None and len(me.loops)==len(I): uv=me.uv_layers.new(name='UV'); uv.data.foreach_set('uv',U[I].astype(np.float32).ravel())
    if Cc is not None: a=me.color_attributes.new('Col','FLOAT_COLOR','POINT'); a.data.foreach_set('color',np.concatenate([Cc,np.ones((nv,1),np.float32)],1).astype(np.float32).ravel())
    if Nn is not None and np.abs(Nn).sum()>0: me.normals_split_custom_set_from_vertices(Nn.astype(np.float32))
    ob=bpy.data.objects.new(nm,me); sc.collection.objects.link(ob); ob.data.materials.append(m or MT.get(nm) or MT['paint']); return ob
for lg in ('moon','lamps','fire'): bpy.context.view_layer.lightgroups.add(name=lg)
for k,b in J['meshes'].items():
    P=tob(arr(b['p'],np.float32).reshape(-1,3)); Nn=tob(arr(b['n'],np.float32).reshape(-1,3)); U=arr(b['u'],np.float32).reshape(-1,2); Cc=arr(b['c'],np.float32).reshape(-1,3); I=arr(b['i'],np.uint32)
    if k not in MT: print('no material',k)
    ob=mesh(k,P,I,Nn,U,Cc)
    if k in GLOW:
        ob.visible_diffuse=False; ob.visible_shadow=False; ob.lightgroup='fire' if k=='ember' else 'lamps'
        if k not in('pane','stained','rose'): ob.visible_glossy=k in('starglow','lampglass','flame')
print('meshes',round(time.time()-t0,1))
# ---------- instances: fir sprigs, boughs, cobbles ----------
rng=np.random.default_rng(7)
def needles(paths,ln,wd,per):  # paths: list of (p0,p1) twigs; returns thin quads around them, js axes
    V_=[];F=[]
    for p0,p1,k in paths:
        p0=np.array(p0,float); p1=np.array(p1,float); d=p1-p0; L_=np.linalg.norm(d); d/=L_+1e-9; n=max(3,int(L_*per)); up=np.array([0,1,0.]) if abs(d[1])<.9 else np.array([1,0,0.]); s=np.cross(d,up); s/=np.linalg.norm(s); u=np.cross(s,d)
        t=rng.random(n); a=rng.random(n)*2*np.pi; rad=np.cos(a)[:,None]*s+np.abs(np.sin(a))[:,None]*u*.8-.15*u; dr=d*.75+rad*rng.uniform(.6,1.1,(n,1)); dr/=np.linalg.norm(dr,axis=1)[:,None]; o=p0+d*(t*L_)[:,None]; l=ln*k*rng.uniform(.7,1.1,n)[:,None]*(1-.35*t[:,None]); w=np.cross(dr,rng.normal(size=(n,3))); w/=np.linalg.norm(w,axis=1)[:,None]+1e-9; w*=wd*k; b=len(V_)*0+sum(len(v) for v in V_); V_.append(np.stack([o-w,o+w,o+dr*l+w*.25,o+dr*l-w*.25],1).reshape(-1,3)); q=b+np.arange(n)[:,None]*4; F.append(np.concatenate([q,q+1,q+2,q,q+2,q+3],1).reshape(-1))
    return np.concatenate(V_),np.concatenate(F)
def ico():
    import bmesh; bm=bmesh.new(); bmesh.ops.create_icosphere(bm,subdivisions=2,radius=1); v=np.array([x.co[:] for x in bm.verts]); f=np.array([[q.index for q in x.verts] for x in bm.faces]).ravel(); bm.free(); return v,f
IV,IF=ico()
def lumps(cs): # flattened snow clumps
    V_=[];F=[];b=0
    for c,r in cs: v=IV*np.array([r*rng.uniform(.8,1.5),r*rng.uniform(.42,.7),r*rng.uniform(.8,1.3)])*(1+.12*np.sin(IV[:,[1,2,0]]*4+rng.random()*6)); V_.append(v+np.array(c)); F.append(IF+b); b+=len(v)
    return np.concatenate(V_),np.concatenate(F)
def bough(big,var):
    tw=[((0,0,0),(1,.02,0),1.)]; n=17 if big else 10; pts=[]
    for i in range(n):
        x=.08+.88*(i/n)+rng.uniform(-.02,.02)
        for s in(-1,1):
            l=(.40 if big else .44)*(1-x*.82)*rng.uniform(.75,1.15)*(min(1,x*5)); a=rng.uniform(.75,1.05); e=(x+math.cos(a)*l,rng.uniform(-.03,.035)-l*.1,s*math.sin(a)*l); o=(x,.02*x,0); tw.append((o,e,.95)); pts.append((o,e))
            if big:
                m=int(l/.05)
                for j in range(1,m):
                    t=j/m; q=[o[c]+(e[c]-o[c])*t for c in range(3)]
                    for s2 in(-1,1): b=a+s2*.75; l2=.085*(1-t*.55)*rng.uniform(.7,1.2); tw.append((q,(q[0]+math.cos(b)*l2,q[1]-.008,q[2]+s*math.sin(b)*l2),.8))
    V_,F=needles(tw,.036 if big else .075,.0022 if big else .0048,300 if big else 125); cs=[]
    for o,e in pts:
        for t in np.linspace(.25,1,6 if big else 4):
            if rng.random()<.62: cs.append(([o[c]+(e[c]-o[c])*t+rng.uniform(-.012,.012)+(0.022 if c==1 else 0) for c in range(3)],rng.uniform(.018,.036) if big else rng.uniform(.045,.085)))
    for x in np.linspace(.15,1,14 if big else 8):
        if rng.random()<.7: cs.append(((x,.03,rng.uniform(-.02,.02)),rng.uniform(.02,.036) if big else rng.uniform(.05,.085)))
    return (V_,F),lumps(cs)
def sprigm():
    tw=[((0,-.06,0),(0,.9,0),1.)]
    for i in range(7):
        y=.08+i*.1
        for s in(-1,1): a=rng.uniform(.5,.95); l=.3*(1-y*.7); tw.append(((0,y,0),(s*math.sin(a)*l,y+math.cos(a)*l,rng.uniform(-.08,.08)),.9))
    V_,F=needles(tw,.15,.011,60); cs=[((rng.uniform(-.13,.13),rng.uniform(.1,.85),rng.uniform(.02,.09)),rng.uniform(.035,.08)) for _ in range(9)]; return (V_,F),lumps(cs)
def inst(nm,ob,M):
    M=M.reshape(-1,4,4).transpose(0,2,1); A=M[:,:3,:3]; s=np.linalg.norm(A,axis=1); Rj=A/s[:,None,:]; Rb=C@Rj@C.T; P=tob(M[:,:3,3]); sb=s[:,[0,2,1]]
    # euler XYZ from matrix
    sy=np.sqrt(Rb[:,0,0]**2+Rb[:,1,0]**2); E=np.stack([np.arctan2(Rb[:,2,1],Rb[:,2,2]),np.arctan2(-Rb[:,2,0],sy),np.arctan2(Rb[:,1,0],Rb[:,0,0])],1)
    me=bpy.data.meshes.new(nm+'_pts'); me.vertices.add(len(P)); me.vertices.foreach_set('co',P.astype(np.float32).ravel()); a=me.attributes.new('rot','FLOAT_VECTOR','POINT'); a.data.foreach_set('vector',E.astype(np.float32).ravel()); a=me.attributes.new('scl','FLOAT_VECTOR','POINT'); a.data.foreach_set('vector',sb.astype(np.float32).ravel()); me.update(); o=bpy.data.objects.new(nm+'_inst',me); sc.collection.objects.link(o)
    ng=bpy.data.node_groups.new(nm+'_gn','GeometryNodeTree'); ng.interface.new_socket('Geometry',in_out='INPUT',socket_type='NodeSocketGeometry'); ng.interface.new_socket('Geometry',in_out='OUTPUT',socket_type='NodeSocketGeometry'); nn=ng.nodes; L=ng.links.new; gi=nn.new('NodeGroupInput'); go=nn.new('NodeGroupOutput'); oi=nn.new('GeometryNodeObjectInfo'); oi.inputs['Object'].default_value=ob; oi.inputs['As Instance'].default_value=True; ip=nn.new('GeometryNodeInstanceOnPoints'); r=nn.new('GeometryNodeInputNamedAttribute'); r.data_type='FLOAT_VECTOR'; r.inputs[0].default_value='rot'; q=nn.new('GeometryNodeInputNamedAttribute'); q.data_type='FLOAT_VECTOR'; q.inputs[0].default_value='scl'; e2r=nn.new('FunctionNodeEulerToRotation'); L(r.outputs[0],e2r.inputs[0]); L(gi.outputs[0],ip.inputs['Points']); L(oi.outputs['Geometry'],ip.inputs['Instance']); L(e2r.outputs[0],ip.inputs['Rotation']); L(q.outputs[0],ip.inputs['Scale']); L(ip.outputs[0],go.inputs[0]); md=o.modifiers.new('i','NODES'); md.node_group=ng
def proto(nm,g,m): ob=mesh(nm,tob(g[0].astype(np.float32)),g[1],None,None,np.ones((len(g[0]),3),np.float32),True,MT[m]); ob.hide_render=True; ob.location=(0,0,-200); return ob
def rows(k): a=arr(J['inst'][k],np.float32).reshape(-1,17); return a
F_=rows('fir')
if len(F_):
    for v in range(3):
        g,s=sprigm(); sel=np.arange(len(F_))%3==v; inst(f'sprig{v}',proto(f'sprig{v}',g,'needle'),F_[sel][:,:16]); q=F_[sel&(F_[:,16]>.5)]; 
        if len(q): inst(f'sprigs{v}',proto(f'sprigs{v}',s,'snow'),q[:,:16])
B_=rows('bough')
if len(B_):
    ln=np.linalg.norm(B_[:,0:3],axis=1)
    for big in(0,1):
        for v in range(3):
            g,s=bough(big,v); sel=((B_[:,16].astype(int)>>1)==v)&((ln>=1.35)==bool(big))
            if not sel.any(): continue
            inst(f'b{big}{v}',proto(f'b{big}{v}',g,'needle'),B_[sel][:,:16]); q=B_[sel&(B_[:,16].astype(int)%2==1)]
            if len(q): inst(f'bs{big}{v}',proto(f'bs{big}{v}',s,'snow'),q[:,:16])
K_=rows('cobble')
if len(K_): inst('cob',proto('cob',(IV*(1+.10*np.sin(IV[:,[1,2,0]]*5)),IF),'cobble'),K_[:,:16])
print('instances',round(time.time()-t0,1))
# ---------- light ----------
def light(kind,nm,pos,col,power,group,**k):
    l=bpy.data.lights.new(nm,kind); l.color=col[:3]; l.energy=power
    for a,b in k.items(): setattr(l,a,b)
    o=bpy.data.objects.new(nm,l); o.location=Vector(tuple(C@np.array(pos,np.float32))); sc.collection.objects.link(o); o.lightgroup=group; return o
def aim(o,d): o.rotation_euler=Vector(tuple(C@np.array(d,np.float32))).to_track_quat('-Z','Y').to_euler()
WARM=(1.,.50,.17); w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; bg=w.node_tree.nodes.get('Background') or w.node_tree.nodes.new('ShaderNodeBackground'); w.lightgroup='moon'
exec(open('/home/claude/krampus/v2/gen/'+('room_light.py' if ROOM else 'village_light.py')).read())
# ---------- camera: fixed diorama angle, no perspective ----------
x0,x1,v0,v1=rect; cd=bpy.data.cameras.new('c'); cd.type='ORTHO'; cam=bpy.data.objects.new('c',cd); sc.collection.objects.link(cam); sc.camera=cam; W=round((x1-x0)*PX); H=round((v1-v0)*PX); W+=W%2; H+=H%2; sc.render.resolution_x=W; sc.render.resolution_y=H; sc.render.resolution_percentage=100; cd.ortho_scale=max(W,H)/PX; cd.clip_end=400
cx=(x0+x1)/2; cv=(v0+v1)/2; f=np.array([0,-math.sin(PITCH),-math.cos(PITCH)]); u=np.array([0,math.cos(PITCH),-math.sin(PITCH)]); p=np.array([cx,0,0])+u*cv-f*150; cam.location=Vector(tuple(C@p)); aim(cam,f)
r=sc.render; r.engine='CYCLES'; cy=sc.cycles; cy.device='CPU'; cy.samples=SPP; cy.use_adaptive_sampling=True; cy.adaptive_threshold=.04; cy.adaptive_min_samples=12; cy.use_denoising=True; cy.denoiser='OPENIMAGEDENOISE'; cy.denoising_input_passes='RGB_ALBEDO_NORMAL'; cy.max_bounces=5; cy.diffuse_bounces=2; cy.glossy_bounces=2; cy.transmission_bounces=4; cy.transparent_max_bounces=6; cy.sample_clamp_indirect=4; cy.sample_clamp_direct=30; cy.caustics_reflective=False; cy.caustics_refractive=False; cy.use_light_tree=True; cy.blur_glossy=1.; r.threads_mode='AUTO'; r.film_transparent=False; cy.filter_width=1.3; r.use_persistent_data=False
vl=bpy.context.view_layer; vl.use_pass_position=True; vl.use_pass_normal=False; vl.use_pass_diffuse_color=True
r.image_settings.media_type='MULTI_LAYER_IMAGE' if hasattr(r.image_settings,'media_type') else 'IMAGE'; r.image_settings.file_format='OPEN_EXR_MULTILAYER'; r.image_settings.color_depth='16'; r.image_settings.exr_codec='ZIP'; r.filepath=OUT+name+'_r.exr'
json.dump({'x0':x0,'x1':x0+W/PX,'v0':v1-H/PX,'v1':v1,'w':W,'h':H,'px':PX,'pitch':PITCH},open(OUT+name+'_cam.json','w'))
exec(os.environ.get('KTWEAK','')); print('scene ready',round(time.time()-t0,1),W,H)
BX=os.environ.get('KBOX')   # file:layer -> only small patches of the picture
if BX:
    fn,li=BX.split(':'); r.use_persistent_data=True; r.use_border=True; r.use_crop_to_border=True
    for b in json.load(open(fn))['layers'][int(li)]:
        X0,Y0,X1,Y1=b['box']; r.border_min_x=X0/W; r.border_max_x=X1/W; r.border_min_y=1-Y1/H; r.border_max_y=1-Y0/H; r.filepath=OUT+name.split('_')[0]+f"_p{b['j']}_r.exr"; bpy.ops.render.render(write_still=True); print('patch',b['j'],round(time.time()-t0,1),flush=True)
else: bpy.ops.render.render(write_still=True)
print('DONE',round(time.time()-t0,1))
