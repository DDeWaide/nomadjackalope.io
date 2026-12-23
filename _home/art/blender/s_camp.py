from bl import *
import random; random.seed(9)
reset(); W,H,ROW=280,150,122; camera(W,H,.1,ROW); ground_plane()
canvas=mat('#c79a5e',.9,var=.2,scale=3,bump=.15); canvas2=mat('#a87a45',.9,var=.2,scale=3); dk=mat('#1a1210',.9); pole=mat('#6b4a2c',.8,var=.3); stone=mat('#77706c',.95,var=.35,scale=7,bump=.3); log=mat('#5d3d26',.95,var=.45,scale=4,stretch=(1,10,10)); cut=mat('#c79c68',.9,var=.25,scale=10); red=mat('#a32a22',.7,var=.2); enamel=mat('#2f5f8f',.4,var=.1)
# tent
X,Y=-1.55,2.6; h,w,d=1.75,1.25,2.1
v=[(-w,0,0),(w,0,0),(0,0,h),(-w,d,0),(w,d,0),(0,d,h)]
mesh([(a+X,b+Y,c) for a,b,c in v],[(0,2,5,3),(1,4,5,2),(3,5,4)],canvas); 
mesh([(X-w,Y,0),(X-.12,Y,0),(X,Y,h)],[(0,1,2)],canvas2); mesh([(X+w,Y,0),(X+.55,Y+.02,0),(X,Y,h)],[(0,1,2)],canvas2); mesh([(X+.62,Y-.22,.02),(X+.95,Y-.1,.0),(X+.02,Y-.02,h*.98)],[(0,1,2)],canvas2)
mesh([(X-.12,Y+.3,0),(X+.6,Y+.3,0),(X,Y+.3,h*.9)],[(0,1,2)],dk)
tube([(X-.13,Y-.03,-.02),(X+.03,Y-.02,h+.14)],.03,pole); tube([(X+.13,Y-.03,-.02),(X-.03,Y-.02,h+.14)],.03,pole)
for s in (-1,1): tube([(X,Y,h),(X+s*1.75,Y-.35,0)],.01,pole); cyl(.02,.16,X+s*1.75,Y-.35,0,pole,n=6)
# lantern on a crate
box(.5,.4,.36,X-1.75+.1,Y+.0,0,log,bevel=.01); cyl(.09,.05,X-1.65,Y,.36,dk,n=14); cyl(.065,.16,X-1.65,Y,.41,mat('#fff0c0',.4,emit=9,ecol='#ffbf5a'),n=14); cyl(.09,.06,X-1.65,Y,.57,dk,r2=.03,n=14); light('POINT',X-1.65,Y-.35,.55,8,'#ffbf5a',.08)
# fire ring (flames are drawn live on top)
FX,FY=1.15,1.75
for i in range(13):
    a=i/13*2*math.pi; ball(.13+.03*random.random(),FX+.5*math.cos(a),FY+.5*math.sin(a),.05,stone,(1.1,.9,.75),sub=2,rough=.5,seed=i)
for i in range(6):
    a=i/6*2*math.pi+.3; tube([(FX+.36*math.cos(a),FY+.36*math.sin(a),.03),(FX+.05*math.cos(a),FY+.05*math.sin(a),.42)],.05,log)
ball(.26,FX,FY,.02,mat('#3a1206',.8,emit=5,ecol='#ff5a14'),(1,1,.35))
# seats
cyl(.2,1.25,.05,2.95,.2,log,(0,90,0),n=18); cyl(.17,.02,1.3,2.95,.2,cut,(0,90,0),n=18)
cyl(.19,1.0,2.05,1.55,.19,log,(0,90,28),n=18); cyl(.165,.02,2.05,1.55,.19,cut,(0,-90,28),n=18)
# coffee pot and a mug
cyl(.13,.24,.32,1.35,0,enamel,r2=.09,n=18); cyl(.095,.04,.32,1.35,.24,enamel,r2=.02,n=18); ball(.02,.32,1.35,.29,dk,sub=1); tube([(.2,1.35,.08),(.12,1.35,.17),(.1,1.35,.22)],.018,enamel); tube([(.44,1.35,.21),(.52,1.35,.17),(.45,1.35,.06)],.014,dk)
cyl(.05,.09,.62,1.2,0,mat('#e9e4d6',.4),n=14)
for i in range(5): tube([(2.75+.05*i,2.5-.03*i,.05+.0*i),(2.75+.05*i+.0,3.2,.05+.0*i)],.055,log)
for i in range(4): tube([(2.77+.055*i,2.5,.15),(2.77+.055*i,3.2,.15)],.055,log)
light('POINT',FX,FY-.15,.55,95,'#ff8a2a',.22); light('POINT',FX,FY-.1,1.0,30,'#ffb04a',.3)
sun(155,16,1.6,4)
render('camp',sky=.55,samples=48,ground='#a07a4e')
