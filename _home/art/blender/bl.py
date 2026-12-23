"""Small Blender kit for the walk's set pieces. Each piece is rendered twice:
   K = sky + sun/moon light only, with see-through shadows on the ground   (blended)
   L = only its own lamps, windows and screens, on objects and ground      (added)"""
import bpy, math, random, sys, os
from mathutils import Vector, noise
PPM=40; PITCH=16; SS=4
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s=bpy.context.scene; s.render.engine='CYCLES'; c=s.cycles; c.device='CPU'; c.use_denoising=True; c.denoiser='OPENIMAGEDENOISE'
    c.max_bounces=4; c.diffuse_bounces=3; c.glossy_bounces=2; c.transmission_bounces=2; c.transparent_max_bounces=4; c.caustics_reflective=False; c.caustics_refractive=False
    s.render.threads_mode='AUTO'; s.view_settings.view_transform='Standard'; s.view_settings.look='None'
    s.render.image_settings.file_format='PNG'; s.render.image_settings.color_mode='RGBA'; s.render.image_settings.color_depth='8'
    w=bpy.data.worlds.new('w'); s.world=w; w.use_nodes=True
    return s
MATS={}
def lin(h):
    h=h.lstrip('#'); r=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    return tuple(((x/12.92) if x<=.04045 else ((x+.055)/1.055)**2.4) for x in r)+(1,)
def mat(col,rough=.75,metal=0,emit=0,ecol=None,var=0,scale=6,stretch=(1,1,1),bump=0,col2=None,key=None):
    k=(col,rough,metal,emit,ecol,var,scale,stretch,bump,col2,key)
    if k in MATS and MATS[k].name in bpy.data.materials: return MATS[k]
    m=bpy.data.materials.new('m'); m.use_nodes=True; nt=m.node_tree; b=nt.nodes.get('Principled BSDF')
    c=lin(col); b.inputs['Base Color'].default_value=c; b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal
    if var or bump or col2:
        tc=nt.nodes.new('ShaderNodeTexCoord'); mp=nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=stretch
        nz=nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value=scale; nz.inputs['Detail'].default_value=4
        nt.links.new(tc.outputs['Object'],mp.inputs[0]); nt.links.new(mp.outputs[0],nz.inputs['Vector'])
        if var or col2:
            r=nt.nodes.new('ShaderNodeValToRGB'); c2=lin(col2) if col2 else tuple(x*(1-var) for x in c[:3])+(1,)
            r.color_ramp.elements[0].position=.38; r.color_ramp.elements[1].position=.62
            r.color_ramp.elements[0].color=c2; r.color_ramp.elements[1].color=c
            nt.links.new(nz.outputs[0],r.inputs[0]); nt.links.new(r.outputs[0],b.inputs['Base Color'])
        if bump:
            bp=nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=bump; bp.inputs['Distance'].default_value=.06
            nt.links.new(nz.outputs[0],bp.inputs['Height']); nt.links.new(bp.outputs[0],b.inputs['Normal'])
    if emit:
        b.inputs['Emission Color'].default_value=lin(ecol or col); b.inputs['Emission Strength'].default_value=emit; m['emit']=emit
    MATS[k]=m; return m
def _fin(o,m,bevel=0,seg=2,smooth=False):
    if m: o.data.materials.append(m)
    if bevel:
        b=o.modifiers.new('b','BEVEL'); b.width=bevel; b.segments=seg; b.limit_method='ANGLE'; b.angle_limit=math.radians(40)
    if smooth:
        for p in o.data.polygons: p.use_smooth=True
    return o
def box(sx,sy,sz,x,y,z,m,rot=(0,0,0),bevel=.015,seg=2):
    """box with its base centre at x,y,z"""
    bpy.ops.mesh.primitive_cube_add(size=1); o=bpy.context.object; o.scale=(sx,sy,sz); bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    for v in o.data.vertices: v.co.z+=sz/2
    o.location=(x,y,z); o.rotation_euler=[math.radians(a) for a in rot]; return _fin(o,m,bevel,seg)
def cyl(r,h,x,y,z,m,rot=(0,0,0),r2=None,n=20,smooth=True,bevel=0):
    bpy.ops.mesh.primitive_cone_add(vertices=n,radius1=r,radius2=r if r2 is None else r2,depth=h); o=bpy.context.object
    for v in o.data.vertices: v.co.z+=h/2
    o.location=(x,y,z); o.rotation_euler=[math.radians(a) for a in rot]; _fin(o,m,bevel); 
    if smooth:
        for p in o.data.polygons: p.use_smooth=len(p.vertices)==4
    return o
def ball(r,x,y,z,m,scale=(1,1,1),sub=3,rough=0,seed=0):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=sub,radius=r); o=bpy.context.object
    if rough:
        for v in o.data.vertices:
            n=v.co.normalized(); v.co+=n*rough*r*noise.noise(n*1.7+Vector((seed*7.3,seed,3)))+n*rough*.45*r*noise.noise(n*4.1+Vector((seed*3,9,1)))
    o.scale=scale; o.location=(x,y,z); return _fin(o,m,0,0,not rough or rough<.4)
def tube(pts,r,m,taper=None,res=6):
    c=bpy.data.curves.new('c','CURVE'); c.dimensions='3D'; c.bevel_depth=r; c.bevel_resolution=res//2; c.resolution_u=8; c.use_fill_caps=True
    s=c.splines.new('POLY'); s.points.add(len(pts)-1)
    for i,p in enumerate(pts): s.points[i].co=(*p,1); s.points[i].radius=1 if taper is None else taper[i]
    o=bpy.data.objects.new('t',c); bpy.context.collection.objects.link(o); c.materials.append(m); return o
def prism(prof,depth,x,y,z,m,bevel=.02,axis='y'):
    """extrude an x-z outline along y"""
    n=len(prof); v=[(p[0],-depth/2,p[1]) for p in prof]+[(p[0],depth/2,p[1]) for p in prof]
    f=[tuple(range(n)),tuple(range(2*n-1,n-1,-1))]+[(i,(i+n),(i+1)%n+n,(i+1)%n) for i in range(n)]
    me=bpy.data.meshes.new('p'); me.from_pydata(v,[],f); me.update(); o=bpy.data.objects.new('p',me); bpy.context.collection.objects.link(o)
    bpy.context.view_layer.objects.active=o; o.location=(x,y,z)
    import bmesh; bm=bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(me); bm.free()
    return _fin(o,m,bevel)
def mesh(v,f,m,smooth=False):
    me=bpy.data.meshes.new('q'); me.from_pydata(v,[],f); me.update(); o=bpy.data.objects.new('q',me); bpy.context.collection.objects.link(o); return _fin(o,m,0,0,smooth)
def rrect(w,h,r,n=8,corners=(1,1,1,1)):
    p=[]
    for (cx,cz,a0,k) in ((w/2,0,-90,0),(w/2,h,0,1),(-w/2,h,90,2),(-w/2,0,180,3)):
        rr=r*corners[k]; sx=-1 if cx>0 else 1; sz=1 if cz==0 else -1
        if rr<=0: p.append((cx,cz)); continue
        for i in range(n+1):
            a=math.radians(a0+90*i/n); p.append((cx+sx*rr+rr*math.cos(a),cz+sz*rr+rr*math.sin(a)))
    return p
def light(kind,x,y,z,power,col='#ffffff',size=.1,to=None,angle=None):
    d=bpy.data.lights.new('l',kind); d.color=lin(col)[:3]; d.energy=power
    if kind=='SUN': d.angle=math.radians(angle or 1)
    elif kind=='AREA': d.size=size
    else: d.shadow_soft_size=size
    if kind=='SPOT': d.spot_size=math.radians(angle or 60); d.spot_blend=.5
    o=bpy.data.objects.new('l',d); bpy.context.collection.objects.link(o); o.location=(x,y,z)
    if to is not None: o.rotation_euler=(Vector(to)-Vector((x,y,z))).to_track_quat('-Z','Y').to_euler()
    return o
def sun(az,el,power=3,angle=2):
    """light coming FROM azimuth az (0 = from the right, 90 = from behind the scene, -90 = from the viewer) at height el"""
    a,e=math.radians(az),math.radians(el); d=Vector((math.cos(a)*math.cos(e),math.sin(a)*math.cos(e),math.sin(e)))
    return light('SUN',*(d*30),power,'#ffffff',to=(0,0,0),angle=angle)
def ground_plane(m=None,catcher=True):
    bpy.ops.mesh.primitive_plane_add(size=80); g=bpy.context.object; g.location=(0,0,0); g.data.materials.append(m or mat('#808080',1)); g.is_shadow_catcher=catcher; g.name='GROUND'; return g
def camera(w,h,cx,row):
    """w,h in final pixels; ground point (cx,0,0) lands at row `row` from the top, centred"""
    s=bpy.context.scene; cd=bpy.data.cameras.new('cam'); cam=bpy.data.objects.new('cam',cd); s.collection.objects.link(cam); s.camera=cam
    cd.type='ORTHO'; cd.ortho_scale=max(w,h)/PPM; cd.clip_end=200
    p=math.radians(PITCH); cam.rotation_euler=(math.radians(90-PITCH),0,0)
    up=Vector((0,math.sin(p),math.cos(p))); back=Vector((0,-math.cos(p),math.sin(p)))
    off=(row-h/2)/PPM      # how far the path sits below the middle of the frame
    cam.location=Vector((cx,0,0))+up*off+back*40
    s.render.resolution_x=int(w*SS); s.render.resolution_y=int(h*SS); s.render.resolution_percentage=100; return cam
def render(name,sky=.9,samples=40,ground='#8a6a4a',local=True):
    s=bpy.context.scene; bg=s.world.node_tree.nodes['Background']; bg.inputs[0].default_value=(1,1,1,1)
    keys=[o for o in bpy.data.objects if o.type=='LIGHT' and o.data.type=='SUN']; lamps=[o for o in bpy.data.objects if o.type=='LIGHT' and o.data.type!='SUN']
    g=bpy.data.objects.get('GROUND'); s.cycles.samples=samples
    def emis(k):
        for m in bpy.data.materials:
            if 'emit' in m: m.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value=m['emit']*k
    out=os.path.join(os.path.dirname(os.path.abspath(__file__)),'out',name)
    # K
    emis(0); bg.inputs[1].default_value=sky; s.render.film_transparent=True
    for o in lamps: o.hide_render=True
    for o in keys: o.hide_render=False
    if g: g.is_shadow_catcher=True
    s.render.filepath=out+'_K.png'; bpy.ops.render.render(write_still=True)
    if local:
        emis(1); bg.inputs[1].default_value=0
        for o in lamps: o.hide_render=False
        for o in keys: o.hide_render=True
        if g: g.is_shadow_catcher=False; g.data.materials[0]=mat(ground,1)
        s.render.filepath=out+'_L.png'; bpy.ops.render.render(write_still=True)
