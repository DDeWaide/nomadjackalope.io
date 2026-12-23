from bl import *
import random
random.seed(4)
reset()
W,H,ROW=304,214,184          # final pixels; ROW = path line
camera(W,H,-.2,ROW); ground_plane()
cream=mat('#cfc4a4',.55,var=.22,scale=3,bump=.05); teal=mat('#2f7f80',.5,var=.3,scale=4); alu=mat('#b9bec4',.3,.7,var=.25,scale=8); dark=mat('#16161c',.8); rub=mat('#141414',.9)
rust=mat('#7a4326',.9,var=.5,scale=12); foil=mat('#d5d9e2',.25,.9,bump=.9,scale=22); wood=mat('#6e4a2c',.85,var=.45,scale=5,stretch=(1,8,8)); red=mat('#b3261e',.5)
Y=2.1     # trailer centre depth
# body: a canned-ham trailer
prof=rrect(4.5,2.15,.95,10,(.35,1,.8,.35))
b=prism(prof,1.9,-.15,Y,.5,cream,.03)
low=prism(rrect(4.54,.82,.3,6,(1,0,0,1)),1.94,-.15,Y,.5,teal,.02)
box(4.56,1.96,.05,-.15,Y,1.3,alu,bevel=.01)
for x in (-2.25,1.95): box(.05,1.97,.8,x+.02,Y,.55,alu)
# wheel, arch, steps, tongue, tanks
cyl(.36,.24,.55,Y-1.0,.36,rub,(90,0,0),n=28,bevel=.03); cyl(.18,.26,.55,Y-1.02,.36,alu,(90,0,0),n=20)
prism([(-.55,0),(-.5,.36),(-.3,.5),(.3,.5),(.5,.36),(.55,0)],.12,.55,Y-.97,.42,alu,.02)
box(1.1,.12,.1,-2.85,Y,.42,dark); box(.12,.12,.42,-3.3,Y,0,dark)
for dx in (0,.28): cyl(.13,.42,-2.62-dx,Y-.1,.52,mat('#c9c9c4',.5,.2),n=16,bevel=.03)
for x in (-1.9,1.6): box(.16,.16,.5,x,Y-.7,0,mat('#77716a',.95,var=.3)); 
box(.62,.4,.12,-1.05,Y-1.25,.26,alu); box(.62,.4,.12,-1.05,Y-1.5,.08,alu)
# door with a little window
door=mat('#d8cfb4',.5,var=.15); box(.66,.05,1.62,-1.05,Y-.96,.56,door,bevel=.03); box(.72,.03,1.7,-1.05,Y-.945,.53,alu,bevel=.03)
glow=mat('#0b2a22',.4,emit=1.5,ecol='#4dffb0'); warm=mat('#2a1c08',.4,emit=1.7,ecol='#ffb347')
box(.36,.03,.42,-1.05,Y-.995,1.5,glow); cyl(.03,.05,-.8,Y-1.0,1.25,alu,(90,0,0))
# the big window: CRT light through half-taped foil
box(1.5,.05,.82,.55,Y-.955,1.45,alu,bevel=.03); box(1.36,.03,.68,.55,Y-.985,1.52,glow)
box(.5,.03,.68,1.0,Y-1.005,1.52,foil,(0,3,0)); box(.34,.03,.36,.08,Y-1.005,1.84,foil,(0,-6,0)); box(.03,.05,.7,.55,Y-1.0,1.51,alu)
# someone at the screen
ball(.13,.42,Y-1.0,1.78,dark,(1,.2,1.1)); box(.36,.02,.2,.42,Y-1.004,1.52,dark,bevel=.05); cyl(.16,.2,.42,Y-1.0,1.86,dark,r2=.02)
box(.42,.05,.3,1.62,Y-.96,1.68,alu,bevel=.03); box(.34,.03,.22,1.62,Y-.985,1.72,warm)
# awning with a string of bulbs
aw=mat('#c8502e',.8,var=.2)
for i in range(9):
    x=-.12+i*.17; box(.17,.62,.025,x,Y-1.28,2.36,aw if i%2 else mat('#e8dcc0',.8,var=.1),(24,0,0),bevel=0)
for i,(x,c) in enumerate(zip([-2.2,-1.85,-1.5,-1.15,-.8,-.45],['#ff5b3a','#ffd23a','#5ad1ff','#ff5b3a','#ffd23a','#5ad1ff'])):
    ball(.045,x,Y-1.05,2.42-.16*math.sin((i+.5)/6*math.pi),mat(c,.4,emit=16,ecol=c),sub=2)
tube([(-2.35,Y-1.03,2.5)]+[(x,Y-1.05,2.47-.16*math.sin((i+.5)/6*math.pi)) for i,x in enumerate([-2.2,-1.85,-1.5,-1.15,-.8,-.45])]+[(-.2,Y-1.03,2.5)],.012,dark)
# roof: vent, dishes, aerials
box(.5,.5,.16,-.9,Y,2.62,alu); cyl(.05,.7,1.1,Y,2.55,alu)
def dish(r,x,y,z,az,el):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=24,ring_count=16,radius=1); o=bpy.context.object
    import bmesh; bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.delete(bm,geom=[v for v in bm.verts if v.co.z>-.62],context='VERTS'); bm.to_mesh(o.data); bm.free()
    s=o.modifiers.new('s','SOLIDIFY'); s.thickness=.05; o.scale=(r/.78,)*3; o.location=(x,y,z); o.rotation_euler=(math.radians(el),0,math.radians(az)); o.data.materials.append(mat('#d9d6cc',.5,var=.25,scale=5)); 
    for p in o.data.polygons: p.use_smooth=True
    R=o.rotation_euler.to_matrix(); f=R@Vector((0,0,r*.55)); c=Vector((x,y,z)); base=R@Vector((0,0,-r*1.0))
    for a in (0,120,240):
        e=R@Vector((r*.8*math.cos(math.radians(a)),r*.8*math.sin(math.radians(a)),-r*.72)); tube([tuple(c+e),tuple(c+f)],.012,dark)
    ball(.06,*(c+f),red,sub=2); return o
dish(.62,1.1,Y,3.62,-35,38); dish(.8,-2.75,Y+.9,2.75,35,36); cyl(.07,2.2,-2.75,Y+1.0,0,rust)
cyl(.025,1.35,-.25,Y+.2,2.6,alu)
for i,z in enumerate((3.35,3.55,3.72,3.86)): cyl(.014,.95-.18*i,-.25-(.95-.18*i)/2,Y+.2,z,alu,(0,90,0),n=8)
# lawn chair, cooler, crate with a TV
for s in (-1,1):
    tube([(2.55+s*.0,Y-1.25+s*.26,.02),(2.95,Y-1.25+s*.26,.46),(2.42,Y-1.25+s*.26,.4),(3.02,Y-1.25+s*.26,1.05)],.018,alu); tube([(2.98,Y-1.25+s*.26,.02),(2.5,Y-1.25+s*.26,.46)],.018,alu)
for i in range(4): box(.09,.5,.015,2.52+i*.12,Y-1.25,.42+i*.008,mat('#3a8f5a',.8) if i%2 else mat('#e6e0c8',.8),bevel=0)
for i in range(5): box(.012,.5,.09,2.93+i*.022,Y-1.25,.5+i*.115,mat('#3a8f5a',.8) if i%2 else mat('#e6e0c8',.8),(0,8,0),bevel=0)
box(.46,.3,.3,3.55,Y-1.3,0,mat('#b8322a',.5),bevel=.03); box(.48,.32,.09,3.55,Y-1.3,.3,mat('#e8e4d8',.5),bevel=.03)
# keep-out sign on a stick
box(.06,.05,1.0,-2.2,Y-1.35,0,wood,(0,4,0)); box(.72,.05,.42,-2.16,Y-1.4,.72,wood,(0,-5,0))
# lights and shots
light('AREA',.55,Y-1.06,1.85,34,'#4dffb0',1.1,to=(.55,Y-4,0)); light('POINT',-1.05,Y-1.35,1.7,7,'#4dffb0',.15); light('POINT',1.6,Y-1.35,1.8,8,'#ffb347',.1); light('POINT',.55,Y-1.5,1.7,10,'#4dffb0',.2); light('POINT',-1.3,Y-1.3,2.35,6,'#ff9a55',.2)
sun(150,38,2.6,3)
# lettering on the sign
try:
    pass
except Exception: pass
render('trailer',sky=.55,samples=40,ground='#8d7a66')
