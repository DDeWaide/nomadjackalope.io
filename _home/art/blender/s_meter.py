from bl import *
reset(); W,H,ROW=190,206,180; camera(W,H,.35,ROW); ground_plane()
grey=mat('#7f8792',.42,.35,var=.2,scale=7); dk=mat('#2b2f38',.5,.4,var=.2,scale=7); conc=mat('#a39d92',.95,var=.25,scale=9,bump=.2); orange=mat('#f4731c',.4); chrome=mat('#d9dce2',.15,1); face=mat('#1b1c24',.5); white=mat('#f2efe6',.5); red=mat('#d3261c',.45)
def meter(x,y,k,detail=True):
    b=[]
    cyl(.3*k,.07*k,x,y,.0,conc,n=6 if 0 else 24,bevel=.01); cyl(.085*k,2.05*k,x,y,.05*k,grey,n=18); cyl(.15*k,.12*k,x,y,.07*k,dk,r2=.09*k,n=18); cyl(.17*k,.16*k,x,y,2.02*k,dk,r2=.24*k,n=20)
    zb=2.16*k
    pr=[(-.3,0),(.3,0),(.46,.2),(.48,.85)]+[(.48*math.cos(math.radians(a)),.85+.5*math.sin(math.radians(a))) for a in range(10,171,10)]+[(-.48,.85),(-.46,.2)]
    prism([(p[0]*k,p[1]*k) for p in pr],.44*k,x,y,zb,grey,.05*k)
    # the clock, 11:58
    cz=zb+.86*k; yf=y-.23*k
    cyl(.41*k,.05*k,x,yf,cz,orange,(90,0,0),n=40); cyl(.36*k,.03*k,x,yf-.035*k,cz,face,(90,0,0),n=40)
    if detail:
        for i in range(12):
            a=math.radians(90-30*i); L=.07 if i%3==0 else .04; r=.305*k
            box((.034 if i%3==0 else .02)*k,.02*k,L*k,x+r*math.cos(a),yf-.07*k,cz+r*math.sin(a)-0,white,(0,30*i,0),bevel=0)
        box(.035*k,.02*k,.27*k,x,yf-.085*k,cz,white,(0,-12,0),bevel=0); box(.045*k,.02*k,.18*k,x,yf-.09*k,cz,white,(0,-1,0),bevel=0); cyl(.045*k,.03*k,x,yf-.07*k,cz,orange,(90,0,0),n=14)
    box(.3*k,.03*k,.13*k,x,yf-.01*k,zb+.2*k,dk,bevel=.02*k); box(.05*k,.04*k,.1*k,x-.07*k,yf-.03*k,zb+.215*k,chrome,bevel=.005); cyl(.05*k,.06*k,x+.08*k,yf-.03*k,zb+.265*k,chrome,(90,0,0),n=14)
meter(0,1.0,1.18); meter(1.55,2.7,.8,False); meter(2.35,3.9,.62,False)
# things that expire: milk, a tin, a passport
box(.3,.3,.42,-.95,.75,0,white,(0,0,18),bevel=.01); prism([(-.15,0),(.15,0),(0,.16)],.3,-.95,.75,.42,mat('#2f6fd0',.6),.005).rotation_euler[2]=math.radians(18); box(.02,.3,.08,-.95,.75,.56,white,(0,0,18),bevel=0); box(.31,.31,.13,-.95,.75,.12,mat('#2f6fd0',.6),(0,0,18),bevel=0)
cyl(.13,.3,-1.38,.95,0,mat('#c9cdd3',.25,.8),n=18,bevel=.01); cyl(.133,.18,-1.38,.95,.06,mat('#c8402a',.6),n=18)
box(.26,.04,.36,-.5,.5,.0,mat('#1d3a6e',.6),(-68,0,-24),bevel=.01)
box(.9,.5,.1,0,1.0,-.04,conc,bevel=.02)
sun(38,52,3.1,1.2)
render('meter',sky=.75,samples=40,local=False)
