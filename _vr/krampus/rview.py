# Renders one set from several fixed directions in one go:  python rview.py NAME VIEW[:px:spp[:mode]] ...
# A view is a yaw (degrees, + = seen from the right) and a pitch. mode 'pos' = positions only.
import sys, os, json, math, time
V2='/home/claude/work-kn/krampus/v2/'; name=sys.argv[1]; views=sys.argv[2:]
src=open(V2+'gen/render.py').read(); head=src[:src.index('# ---------- camera')]
sys.argv=['render.py',name,'10','1','-26','26','-13.5','19.5']; exec(compile(head,'render_head','exec'))
W_OUT='/home/claude/work-kn/out/'
VIEWS=json.load(open('/home/claude/work-kn/views.json'))
r=sc.render; r.engine='CYCLES'; cy=sc.cycles; cy.device='CPU'; cy.use_adaptive_sampling=True; cy.adaptive_threshold=.05; cy.adaptive_min_samples=6; cy.use_denoising=True; cy.denoiser='OPENIMAGEDENOISE'; cy.denoising_input_passes='RGB_ALBEDO_NORMAL'; cy.max_bounces=4; cy.diffuse_bounces=2; cy.glossy_bounces=1; cy.transmission_bounces=2; cy.transparent_max_bounces=4; cy.sample_clamp_indirect=4; cy.sample_clamp_direct=30; cy.caustics_reflective=False; cy.caustics_refractive=False; cy.use_light_tree=True; cy.blur_glossy=1.; r.threads_mode='AUTO'; r.film_transparent=False; cy.filter_width=1.3; r.use_persistent_data=len(views)>1 and ROOM
vl=bpy.context.view_layer; vl.use_pass_position=True; vl.use_pass_normal=True; vl.use_pass_diffuse_color=False; vl.use_pass_material_index=True
for i,m in enumerate(bpy.data.materials): m.pass_index=i+1
json.dump({m.name:m.pass_index for m in bpy.data.materials},open(W_OUT+name+'_mats.json','w'))
r.image_settings.media_type='MULTI_LAYER_IMAGE' if hasattr(r.image_settings,'media_type') else 'IMAGE'; r.image_settings.file_format='OPEN_EXR_MULTILAYER'; r.image_settings.color_depth='16'; r.image_settings.exr_codec='ZIP'
cd=bpy.data.cameras.new('c'); cd.type='ORTHO'; cam=bpy.data.objects.new('c',cd); sc.collection.objects.link(cam); sc.camera=cam; cd.clip_end=500
for q in views:
    a=q.split(':'); vn=a[0]; px=float(a[1]) if len(a)>1 else None; spp=int(a[2]) if len(a)>2 else 12; mode=a[3] if len(a)>3 else ''
    v=VIEWS[('room_' if ROOM else '')+vn]; yaw=math.radians(v['yaw']); ph=v['pitch']; u0,u1,w0,w1=v['rect']; px=px or v['px']
    # js axes. the eye looks along f; R is to the right in the picture, U up
    f=np.array([-math.sin(yaw)*math.cos(ph),-math.sin(ph),-math.cos(yaw)*math.cos(ph)]); R_=np.array([math.cos(yaw),0,-math.sin(yaw)]); U_=np.cross(R_,f)
    W=round((u1-u0)*px); H=round((w1-w0)*px); W+=W%2; H+=H%2; r.resolution_x=W; r.resolution_y=H; r.resolution_percentage=100; cd.ortho_scale=max(W,H)/px
    p=R_*(u0+W/px/2)+U_*(w1-H/px/2)-f*180; M=Matrix(np.concatenate([np.stack([C@R_,C@U_,-(C@f)],1),(C@p)[:,None]],1).tolist()+[[0,0,0,1]]); cam.matrix_world=M
    out=W_OUT+f'{name}_{vn}'; json.dump(dict(yaw=v['yaw'],pitch=ph,u0=u0,u1=u0+W/px,w0=w1-H/px,w1=w1,w=W,h=H,px=px,f=f.tolist(),R=R_.tolist(),U=U_.tolist()),open(out+'.json','w'))
    if mode=='pos': cy.samples=1; cy.use_denoising=False; cy.max_bounces=0; cy.diffuse_bounces=0; cy.glossy_bounces=0; cy.filter_width=.01
    else: cy.samples=spp; cy.use_denoising=True; cy.max_bounces=4; cy.diffuse_bounces=2; cy.glossy_bounces=1; cy.filter_width=1.3
    r.filepath=out+'_r.exr'; t1=time.time(); bpy.ops.render.render(write_still=True); print('VIEW',vn,W,H,'s',round(time.time()-t1,1),flush=True); open(out+'.done','w').write('1')
print('DONE',round(time.time()-t0,1))
