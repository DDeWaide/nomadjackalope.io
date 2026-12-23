from bl import *
import bl; reset(); W,H,ROW=120,64,50; camera(W,H,0,ROW)
hull=mat('#9aa6b8',.25,.8,var=.1); dome=mat('#7fd9c8',.1,.0,emit=1.6,ecol='#6affd0'); dk=mat('#2a3040',.4,.6)
ball(1,0,0,.42,hull,(1.12,1.12,.2),sub=4); ball(1,0,0,.36,dk,(.8,.8,.2),sub=4); ball(1,0,0,.54,hull,(.62,.62,.15),sub=4); ball(.36,0,0,.58,dome,(1,1,.9),sub=4)
for i in range(16):
    a=i/16*6.283; c=['#ff5a4a','#ffd24a','#5affb0'][i%3]; ball(.05,1.05*math.cos(a),1.05*math.sin(a),.42,mat(c,.4,emit=14,ecol=c),sub=2)
cyl(.34,.05,0,0,.17,mat('#d8fff0',.4,emit=9,ecol='#b8ffe6'),n=24)
sun(150,45,2.4,3); render('ufo',sky=.5,samples=32)
