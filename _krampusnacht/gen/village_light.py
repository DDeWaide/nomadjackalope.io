bg.inputs[0].default_value=(.035,.075,.2,1); bg.inputs[1].default_value=.8
sun=light('SUN','moon',(0,30,0),(.42,.60,1.),1.35,"moon",angle=.03); aim(sun,(.42,-.80,.36))
for i,l in enumerate(meta['lamps']):
    if 'nx' in l:
        o=light('AREA',f'w{i}',(l['x'],l['y'],l['z']),WARM,34*l['k'],'lamps',shape='RECTANGLE',size=l['w'],size_y=l['h']); aim(o,(l['nx'],-.35,l['nz'])); o.data.spread=2.7; o.visible_camera=False
    else: light('POINT',f'l{i}',(l['x'],l['y'],l['z']),WARM,40*l['k'],'lamps',shadow_soft_size=.1).visible_camera=False
for i,(x,y,z,c) in enumerate(meta['fairy']): light('POINT',f'f{i}',(x,y+.02,z+.03),srgb(c),3.2,'lamps',shadow_soft_size=.05).visible_camera=False
for i,f in enumerate(meta['fires']):
    for k,(dy,p) in enumerate(((.55,900),(1.3,600))): light('POINT',f'fi{i}{k}',(f['x'],f['y']+dy,f['z']),(1.,.36,.08),p,'fire',shadow_soft_size=.45).visible_camera=False
