from bl import *
import random; random.seed(2)
reset(); W,H,ROW=300,246,214; camera(W,H,.1,ROW); ground_plane()
side=mat('#e7ddc6',.7,var=.12,scale=3); trim=mat('#fbf8ee',.6); roof=mat('#5d4a52',.95,var=.35,scale=14); door=mat('#c63f2b',.5); glass=mat('#6fa3bd',.12,.2); brick=mat('#9a5b46',.95,var=.35,scale=14); wood=mat('#b98a58',.8,var=.35,scale=5,stretch=(8,8,1)); wd=mat('#8a5f38',.8,var=.35,scale=5,stretch=(8,8,1)); white=mat('#f6f3ea',.65)
# house
X,Y=1.35,3.75; hw,hh=3.3,1.86
prism([(-hw/2,0),(hw/2,0),(hw/2,hh),(0,hh+1.42),(-hw/2,hh)],2.4,X,Y+1.2,.25,side,.01); box(hw+.1,2.5,.25,X,Y+1.2,0,brick,bevel=0)
for i in range(16): box(hw+.0,.02,.015,X,Y-.01,.36+i*.125,mat('#b9ae96',.9),bevel=0)
for s in (-1,1):
    L=math.hypot(hw/2+.3,1.42+.26); box(L,2.8,.1,X+s*(hw/4+.12),Y+1.2,hh+.25+.78-.13,roof,(0,s*math.degrees(math.atan2(1.42,hw/2)),0),bevel=.01)
    box(L,.06,.16,X+s*(hw/4+.12),Y-.22,hh+.25+.72-.13,trim,(0,s*math.degrees(math.atan2(1.42,hw/2)),0),bevel=0)
box(.42,.42,1.0,X+.95,Y+1.3,hh+.95,brick,bevel=.01)
box(.78,.05,1.5,X-.7,Y-.03,.3,trim,bevel=.01); box(.62,.05,1.4,X-.7,Y-.06,.3,door,bevel=.01); ball(.035,X-.48,Y-.11,.98,mat('#e8c25a',.3,.8),sub=2); box(.3,.03,.3,X-.7,Y-.09,1.25,glass,bevel=.01)
def window(x,z,w,h):
    box(w+.14,.05,h+.14,x,Y-.03,z-.07,trim,bevel=.01); box(w,.05,h,x,Y-.05,z,glass,bevel=0); box(.035,.05,h,x,Y-.07,z,trim,bevel=0); box(w,.05,.035,x,Y-.07,z+h/2,trim,bevel=0); box(w+.2,.12,.05,x,Y-.08,z-.12,trim,bevel=0)
window(X+.62,.9,.84,.8); window(X,2.28,.48,.48)
for i in range(7): ball(.09,X+.28+i*.115,Y-.16,.86,mat(['#d8432f','#f2c230','#e87fae'][i%3],.8),sub=1); 
box(.95,.2,.14,X+.62,Y-.17,.72,wd,bevel=.01)
# porch and steps
box(1.5,.7,.24,X-.7,Y-.4,0,mat('#a89f90',.9,var=.2),bevel=.01); box(1.0,.3,.12,X-.7,Y-.86,0,mat('#a89f90',.9,var=.2),bevel=.01)
box(1.7,.95,.07,X-.7,Y-.42,1.9,roof,(8,0,0),bevel=.01)
for s in (-.72,.72): box(.09,.09,1.68,X-.7+s,Y-.72,.22,trim,bevel=.005)
# picket fence, with a gap for the path
for i in range(38):
    x=-3.75+i*.2
    if -.0<x<.75: continue
    prism([(-.06,0),(.06,0),(.06,.62),(0,.72),(-.06,.62)],.03,x,2.75,0,white,.004)
for a,b in ((-3.85,-.05),(.75,3.75)):
    for z in (.18,.48): box(b-a,.03,.06,(a+b)/2,2.78,z,white,bevel=0)
# dog house
dx,dy=-1.95,1.75
prism([(-.52,0),(.52,0),(.52,.62),(0,1.06),(-.52,.62)],.95,dx,dy+.48,.05,mat('#c8472f',.7,var=.18,scale=4),.01); prism([(-.24,0),(.24,0),(.24,.36)]+[(.24*math.cos(math.radians(a)),.36+.24*math.sin(math.radians(a))) for a in range(20,161,20)]+[(-.24,.36)],.03,dx,dy-.005,.06,mat('#120c0c',.9),0)
for s in (-1,1): box(.78,1.15,.07,dx+s*.31,dy+.45,.83-.035,mat('#40353d',.9,var=.3,scale=12),(0,s*40,0),bevel=.008)
box(.12,1.17,.06,dx,dy+.45,1.09,mat('#40353d',.9,var=.3,scale=12),bevel=.01); box(.46,.03,.13,dx,dy-.03,.74,white,bevel=.005)
# hydrant
hx,hy=2.75,1.25; R=mat('#d2321f',.45,var=.1); cyl(.21,.07,hx,hy,0,R,n=20); cyl(.15,.56,hx,hy,.05,R,n=20); cyl(.19,.06,hx,hy,.6,R,n=20); ball(.16,hx,hy,.65,R,(1,1,.8)); cyl(.05,.08,hx,hy,.76,R,n=6); cyl(.075,.5,hx-.25,hy,.43,R,(0,90,0),n=14); cyl(.1,.07,hx,hy-.13,.42,mat('#e9d9a0',.5),(90,0,0),n=14)
# the evidence: a burst pillow and a chewed slipper
pil=mat('#7fb0d8',.95,var=.15); ball(.3,-.72,1.05,.13,pil,(1.25,.8,.42),rough=.35,seed=3)
for i in range(26): ball(.03+.035*random.random(),-.42+random.gauss(0,.24),.85+random.gauss(0,.22),.03+random.random()*.08,white,(1,1,.7),sub=1)
sun(35,40,3.0,1.6)
render('yard',sky=.8,samples=40,local=False)
