# The boughs and sprigs of the set, seen from above in even light, with and without snow -> out/leaf.png (RGBA) + leaf.json
import sys, os, json, math
V2='/home/claude/work-kn/krampus/v2/'; src=open(V2+'gen/render.py').read(); a=src.index('# ---------- meshes'); b=src.index('def inst(nm,ob,M)')
sys.argv=['render.py','room0','10','1','-26','26','-13.5','19.5']; head=src[:a]; exec(compile(head,'h','exec'))
mid=src[a:b]; i0=mid.index("for lg in ("); i1=mid.index("# ---------- instances"); exec(compile(mid[:i0]+mid[i1:],'m','exec'))
bpy.context.view_layer.lightgroups.add(name='moon')
rng=np.random.default_rng(7); protos=[('s%d'%v,)+sprigm() for v in range(3)]+[(('b' if big else 'a')+str(v),)+bough(big,v) for big in (0,1) for v in range(3)]
# cells: name -> (x0,y0,w,h px, scale px/unit, origin)
S_=1024; cells={}; objs=[]
def cell(n,x,y,w,h,k,ox,oy): cells[n]=[x,y,w,h,k,ox,oy]
for v in range(3):
    for s in (0,1): cell(f'b{v}{s}',v*340,s*282,336,278,300,.06,.46); cell(f'a{v}{s}',v*168,566+s*142,164,138,146,.06,.47); cell(f's{v}{s}',512+v*76+s*232,566,72,142,132,.27,.10)
for n,leaf_,snow_ in protos:
    for s in (0,1):
        x,y,w,h,k,ox,oy=cells[f'{n}{s}']
        for g,m in ((leaf_,'needle'),)+(((snow_,'snow'),) if s else ()):
            Pj=np.asarray(g[0],np.float64); # boughs: along x, up y, across z. sprigs: along y, across x, toward z
            q=np.stack([Pj[:,0]+ox,Pj[:,2]+oy,Pj[:,1]],1) if n[0] in 'ab' else np.stack([Pj[:,0]+ox,Pj[:,1]+oy,Pj[:,2]],1); q=q*k; q[:,0]+=x; q[:,1]=S_-(y+q[:,1]); q[:,2]=q[:,2]; ob=mesh(f'{n}{s}{m}',q.astype(np.float32)/100.,g[1],None,None,np.ones((len(q),3),np.float32),True,MT[m])
MT['needle'].node_tree  # as in the set
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; bg=w.node_tree.nodes.get('Background') or w.node_tree.nodes.new('ShaderNodeBackground'); bg.inputs[0].default_value=(1,1,1,1); bg.inputs[1].default_value=.8
l=bpy.data.lights.new('s','SUN'); l.energy=1.1; l.angle=.6; o=bpy.data.objects.new('s',l); o.rotation_euler=(.5,.35,0); sc.collection.objects.link(o)
cd=bpy.data.cameras.new('c'); cd.type='ORTHO'; cam=bpy.data.objects.new('c',cd); sc.collection.objects.link(cam); sc.camera=cam; cd.ortho_scale=S_/100.; cam.location=(S_/200.,S_/200.,20); cam.rotation_euler=(0,0,0)
r=sc.render; r.engine='CYCLES'; cy=sc.cycles; cy.device='CPU'; cy.samples=24; cy.use_denoising=True; cy.max_bounces=3; r.film_transparent=True; r.resolution_x=r.resolution_y=S_; r.resolution_percentage=100; cy.filter_width=1.2
sc.view_settings.view_transform='Raw'; r.image_settings.media_type='MULTI_LAYER_IMAGE' if hasattr(r.image_settings,'media_type') else 'IMAGE'; r.image_settings.file_format='OPEN_EXR_MULTILAYER'; r.image_settings.color_depth='16'; r.filepath='/home/claude/work-kn/out/leaf_r.exr'; bpy.ops.render.render(write_still=True); json.dump(cells,open('/home/claude/work-kn/out/leaf.json','w')); print('LEAF DONE')
