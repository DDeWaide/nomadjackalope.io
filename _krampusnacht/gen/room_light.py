HD=meta['D']/2; HW=meta['W']/2
bg.inputs[0].default_value=(.035,.075,.2,1); bg.inputs[1].default_value=.34
sun=light('SUN','moon',(0,30,0),(.42,.60,1.),.30,'moon',angle=.05); aim(sun,(.42,-.80,.36))
fill=light('AREA','fill',(0,9,HD+7),(1.,.76,.52),620,'lamps',shape='RECTANGLE',size=HW*2,size_y=5); aim(fill,(0,-.62,-.78)); fill.visible_camera=False; fill.visible_glossy=False
for i,l in enumerate(meta['lamps']): light('POINT',f'l{i}',(l['x'],l['y'],l['z']),(1.,.55,.22),36*l['k'],'lamps',shadow_soft_size=.1).visible_camera=False
for i,(x,y,z,c) in enumerate(meta['fairy']): light('POINT',f'f{i}',(x,y+.02,z+.03),srgb(c),1.5,'lamps',shadow_soft_size=.05).visible_camera=False
for f in meta['fires']:
    for k,(dy,dz,p) in enumerate(((.55,.15,150),(.95,.75,210))): light('POINT',f'fi{k}',(f['x'],f['y']+dy,f['z']+dz),(1.,.37,.09),p,'fire',shadow_soft_size=.32).visible_camera=False
for x in (-HW*.4,HW*.4): o=light('AREA','win',(x,2.7,-HD+.5),(.4,.6,1.),18,'moon',shape='SQUARE',size=1.2); aim(o,(0,-.5,1)); o.visible_camera=False
