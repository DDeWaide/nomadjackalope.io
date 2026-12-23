from bl import *
reset(); W,H,ROW=236,250,224; camera(W,H,0,ROW); ground_plane()
steel=mat('#6b4a3a',.85,var=.45,scale=7,bump=.1); dk=mat('#20201e',.8,var=.3,scale=4); wood=mat('#8a6a48',.9,var=.45,scale=4,stretch=(1,6,6)); trim=mat('#c9bfa8',.7,var=.3,scale=9); lampm=mat('#2b3a33',.5)
Y=2.6; BW,BH,Z=4.7,2.36,1.95
for x in (-1.55,0,1.55): box(.17,.2,Z+BH-.1,x,Y+.2,0,steel,bevel=.01); 
for x in (-1.55,1.55): tube([(x,Y+1.7,0),(x,Y+.3,Z+1.2)],.05,steel)
for z in (.55,1.2): box(3.3,.06,.1,0,Y+.12,z,steel,bevel=.005)
box(BW+.22,.16,BH+.22,0,Y,Z-.11,trim,bevel=.02); box(BW,.04,BH,0,Y-.09,Z,dk,bevel=0)
# catwalk and lamps
box(BW,.5,.05,0,Y-.42,Z-.3,wood,bevel=0); 
for i in range(8): x=-BW/2+.1+i*(BW-.2)/7; box(.03,.03,.42,x,Y-.65,Z-.27,steel,bevel=0); tube([(x,Y-.65,Z-.32),(x,Y-.05,Z-.55)],.02,steel)
tube([(-BW/2,Y-.65,Z+.14),(BW/2,Y-.65,Z+.14)],.016,steel)
warm=mat('#fff0c0',.4,emit=14,ecol='#ffd890')
for x in (-1.6,0,1.6):
    tube([(x,Y-.1,Z-.05),(x,Y-.75,Z+.0),(x,Y-.95,Z+.16)],.02,lampm); cyl(.15,.16,x,Y-.98,Z+.1,lampm,(38,0,0),r2=.05,n=16)
    light('SPOT',x,Y-.95,Z+.2,150,'#ffd890',.08,to=(x,Y,Z+1.5),angle=105)
# ladder
for s in (-.14,.14): box(.03,.03,2.1,2.15+s,Y-.1,0,steel,bevel=0)
for i in range(8): box(.28,.03,.03,2.15,Y-.12,.15+i*.24,steel,bevel=0)
# a crow
c=mat('#14141a',.6); ball(.13,-1.9,Y-.02,Z+BH+.23,c,(1.35,.8,.9)); ball(.075,-1.74,Y-.02,Z+BH+.37,c); cyl(.025,.1,-1.68,Y-.02,Z+BH+.365,mat('#3a3a40'),(0,95,0),r2=.004,n=8); prism([(0,0),(-.28,-.06),(-.27,.03)],.1,-2.0,Y-.02,Z+BH+.22,c,.005)
sun(30,26,3.2,2)
render('board',sky=.65,samples=40,ground='#a07a4e')
