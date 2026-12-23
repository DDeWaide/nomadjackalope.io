from bl import *
reset(); W,H,ROW=236,214,186; camera(W,H,0,ROW); ground_plane()
steel=mat('#5b6270',.6,.4,var=.35,scale=6); white=mat('#d9d9e0',.8); frame=mat('#20222c',.7); rust=mat('#7d4a2c',.9,var=.5,scale=10); chrome=mat('#d5d8de',.18,1); dark=mat('#15151b',.6)
Y=3.7; SW=2.24; SH=1.91; Z0=.9
for cx in (-1.24,1.24):
    box(SW+.16,.14,SH+.16,cx,Y,Z0-.08,frame,bevel=.02); box(SW,.02,SH,cx,Y-.08,Z0,white,bevel=0)
    for dx in (-.85,.85):
        box(.12,.12,Z0+.3,cx+dx,Y+.1,0,steel); tube([(cx+dx,Y+1.3,0),(cx+dx,Y+.15,Z0+1.9)],.045,steel)
    tube([(cx-.85,Y+.1,.05),(cx+.85,Y+.1,Z0-.1)],.03,steel); tube([(cx+.85,Y+.1,.05),(cx-.85,Y+.1,Z0-.1)],.03,steel)
    # letter board on top of each picture
    box(1.9,.12,.44,cx,Y,Z0+SH+.1,frame,bevel=.02); box(1.8,.02,.35,cx,Y-.075,Z0+SH+.145,mat('#e9dfc6',.6,emit=.55,ecol='#fff0cc'),bevel=0)
    for i in range(9):
        q=mat('#fff0c0',.4,emit=5,ecol='#ffc860'); ball(.032,cx-.9+i*.225,Y-.07,Z0+SH+.57,q,sub=1)
# speaker posts
for x,y in ((-2.45,1.5),(2.45,1.75),(-.75,2.3)):
    box(.07,.07,.95,x,y,0,rust,bevel=.01); box(.2,.13,.26,x-.12,y-.06,.72,mat('#8d929c',.5,.3),bevel=.04); box(.2,.13,.26,x+.13,y-.06,.72,mat('#8d929c',.5,.3),bevel=.04)
# a finned saloon, seen from behind
X=.95; y=1.0; body=mat('#2b8c93',.25,.15,var=.12,scale=3); cream=mat('#e9e0c9',.35)
box(1.86,1.5,.5,X,y+.7,.3,body,bevel=.13,seg=3); box(1.7,1.4,.12,X,y+.7,.72,body,bevel=.05)
prism([(-.74,0),(-.58,.5),(.58,.5),(.74,0)],1.0,X,y+1.05,.8,cream,.06); prism([(-.6,0),(-.48,.38),(.48,.38),(.6,0)],.03,X,y+.54,.85,mat('#101820',.1),.01)
for s in (-1,1):
    prism([(-.05,0),(-.03,.36),(.03,.36),(.05,0)],1.2,X+s*.86,y+.65,.66,body,.02)
    cyl(.075,.12,X+s*.86,y+.02,.72,mat('#5a0d0d',.3,emit=7,ecol='#ff2a1a'),(90,0,0),r2=.05,n=12); ball(.05,X+s*.86,y-.0,.9,mat('#5a0d0d',.3,emit=7,ecol='#ff2a1a'),(1,2,1),sub=2)
    cyl(.3,.24,X+s*.74,y+.16,.3,mat('#111',.9) if 0 else dark,(0,90,0),n=20)
cyl(.05,1.9,X-.95,y-.06,.42,chrome,(0,90,0),n=12); box(.42,.02,.2,X,y-.06,.48,cream,bevel=.01)
for s in (-.22,.22): ball(.11,X+s,y+.5,1.0,dark,(1,.3,1.15)); 
for s in (-.27,-.17): box(.035,.02,.2,X+s,y+.5,1.08,dark,(0,-8 if s<-.2 else 8,0),bevel=.01)
light('POINT',X-.86,y-.35,.7,3,'#ff2a1a',.1); light('POINT',X+.86,y-.35,.7,3,'#ff2a1a',.1)
for cx in (-1.24,1.24): light('AREA',cx,Y-1.0,1.7,9,'#fff0d0',1.6,to=(cx,Y-3,0))
sun(28,14,3.0,3)
render('drivein',sky=.6,samples=40,ground='#8d7a66')
