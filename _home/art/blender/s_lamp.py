from bl import *
import bl; reset(); W,H,ROW=170,150,116; camera(W,H,0,ROW); ground_plane()
iron=mat('#1c1e26',.5,.4); sn=mat('#f3f7ff',.8); red=mat('#c02a22',.6)
x=0; tube([(x,0,-.05),(x,0,2.25)],.05,iron,[1.3,.9]); cyl(.12,.12,x,0,0,iron,r2=.07,n=10); tube([(x,0,2.15),(x+.3,0,2.35),(x+.5,0,2.2)],.028,iron); cyl(.11,.3,x+.5,0,1.8,mat('#ffe0a0',.4,emit=2.6,ecol='#ffb850'),r2=.15,n=8); cyl(.19,.12,x+.5,0,2.1,iron,r2=.03,n=8); ball(.15,x+.5,0,2.2,sn,(1.2,1.2,.5),sub=2); ball(.09,x,0,2.28,sn,(1.2,1.2,.7),sub=2)
for a in range(4): cyl(.012,.31,x+.5+.13*math.cos(a*1.57+.78),.13*math.sin(a*1.57+.78),1.8,iron,n=6)
for a in (-1,1): ball(.09,x+a*.08,-.06,1.55,red,(1.2,.5,.8),sub=2)
light('POINT',x+.5,-.3,1.8,13,'#ffb850',.12); sun(150,34,2.7,2); render('lamp',sky=.5,samples=36,ground='#dfe8fa')
