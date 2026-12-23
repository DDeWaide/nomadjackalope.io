from bl import *
import random; random.seed(5)
reset(); W,H,ROW=226,246,216; camera(W,H,0,ROW); ground_plane()
pipe=mat('#b7bcc6',.35,.7,var=.25,scale=8); plank=mat('#c08a4c',.85,var=.4,scale=4,stretch=(1,8,8)); gold=mat('#ffbe2e',.28,.55); gold2=mat('#e08a12',.3,.55); face=mat('#ffd04a',.35,.35); dk=mat('#2a1a10',.6); orange=mat('#ff6a1a',.6); white=mat('#f6f2e6',.6); yel=mat('#f5c21c',.55); blk=mat('#17171b',.7)
Y=2.6
# scaffold
for x in (-1.75,0,1.75):
    for y in (Y-.55,Y+.75): cyl(.045,3.95,x,y,0,pipe,n=10)
for z in (1.15,2.35,3.5):
    for y in (Y-.55,Y+.75): cyl(.035,3.7,-1.85,y,z,pipe,(0,90,0),n=8)
    for x in (-1.75,0,1.75): cyl(.035,1.4,x,Y-.6,z,pipe,(-90,0,0),n=8)
tube([(-1.75,Y-.57,.1),(0,Y-.57,1.15)],.028,pipe); tube([(0,Y-.57,1.2),(-1.75,Y-.57,2.35)],.028,pipe); tube([(1.75,Y-.57,1.2),(0,Y-.57,2.35)],.028,pipe)
for z,a,b in ((1.2,-1.8,1.8),(2.4,-1.8,.1),(3.55,-1.8,1.8)): 
    for j in range(3): box(b-a,.34,.05,(a+b)/2+random.uniform(-.04,.04),Y-.36+j*.4,z,plank,bevel=.005)
# coins being stacked into a tower
def coin(x,y,z,r,t=.12,rot=(0,0,0),m=gold): o=cyl(r,t,x,y,z,m,rot,n=36,bevel=.015); return o
for i in range(8): coin(.95+random.uniform(-.03,.03),Y+.05,1.25+i*.14,.56,.125,m=gold if i%2 else gold2)
for i in range(7): coin(-.95+random.uniform(-.03,.03),Y+.1,.0+i*.145,.6,.13,m=gold if i%2 else gold2)
for i in range(4): coin(-1.0+random.uniform(-.03,.03),Y+.1,2.45+i*.14,.5,.125,m=gold if i%2 else gold2)
# the big one on the hook
cx,cz=.95,3.05
cyl(.62,.16,cx,Y+.02,cz,gold,(90,0,0),n=44,bevel=.02); cyl(.52,.03,cx,Y-.15,cz,face,(90,0,0),n=44)
for s in (-.19,.19): ball(.075,cx+s,Y-.19,cz+.13,dk,(1,.4,1.5))
tube([(cx+.32*math.cos(math.radians(a)),Y-.2,cz+.32*math.sin(math.radians(a))) for a in range(200,341,14)],.035,dk)
# crane arm
tube([(cx,Y+.02,cz+.6),(cx,Y+.02,cz+1.2)],.018,blk); box(2.9,.12,.12,.1,Y+.02,4.22,yel,bevel=.01); box(.14,.14,.9,-1.3,Y+.02,3.55,yel,bevel=.01)
# road barrier in front
for x in (-1.0,.55): 
    box(.07,.07,.95,x-.0,.95,0,white,bevel=.005); box(.12,.6,.07,x,.95,0,white,bevel=.005)
for z in (.42,.72):
    box(2.1,.05,.2,-.22,.9,z,white,bevel=.005)
    for i in range(7): prism([(-.09,0),(.05,0),(.15,.2),(.01,.2)],.02,-1.14+i*.3,.868,z,orange,0)
lampm=mat('#ff9d1a',.4,emit=12,ecol='#ffa01a')
for x in (-1.0,.55): cyl(.09,.12,x,.95,.95,lampm,n=14); light('POINT',x,.7,1.1,5,'#ffa01a',.1)
for x,y in ((1.45,1.0),(1.95,1.5),(-1.85,1.15)):
    box(.36,.36,.04,x,y,0,orange,bevel=.01); cyl(.14,.46,x,y,.04,orange,r2=.03,n=16); cyl(.105,.1,x,y,.17,white,r2=.08,n=16)
sun(24,18,3.4,2)
render('site',sky=.6,samples=40,ground='#a07a4e')
