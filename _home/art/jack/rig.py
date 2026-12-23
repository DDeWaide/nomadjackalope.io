"""Cuts the brand-art jackalope into parts and poses them into a walk cycle, at true pixel size."""
import cv2, numpy as np, math, sys
src=cv2.imread('cut.png',-1).astype(np.float32); H,W=src.shape[:2]
PADX,PADY=60,60
def pad(a): return cv2.copyMakeBorder(a,PADY,40,PADX,60,cv2.BORDER_CONSTANT,value=(0,0,0,0))
S=pad(src); HH,WW=S.shape[:2]
def P(pts): return np.array([[x+PADX,y+PADY] for x,y in pts],np.int32)
def part(pts,sub=None):
    m=np.zeros((HH,WW),np.uint8); cv2.fillPoly(m,[P(pts)],255)
    if sub is not None: 
        n=np.zeros((HH,WW),np.uint8); cv2.fillPoly(n,[P(sub)],255); m[n>0]=0
    o=S.copy(); o[...,3]=np.minimum(o[...,3],m); return o
antler_clip=[(232,20),(400,20),(480,40),(486,150),(430,172),(424,210),(400,215),(330,215),(300,190),(262,160),(240,150)]
parts={
 'bindle':part([(0,200),(200,200),(200,330),(168,330),(150,345),(196,380),(210,560),(0,560)]),
 'stick': part([(150,300),(190,300),(330,380),(450,455),(480,470),(500,478),(560,540),(640,570),(640,625),(560,612),(480,540),(440,510),(290,440),(210,395),(150,350)]),
 'head':  part([(160,100),(300,100),(300,20),(480,20),(530,130),(530,190),(440,250),(520,340),(520,440),(470,470),(440,470),(330,420),(270,395),(262,320),(180,250)],antler_clip),
 'torso': part([(262,420),(330,425),(440,475),(480,480),(560,470),(575,560),(540,640),(470,690),(445,700),(480,725),(500,790),(470,850),(400,870),(330,880),(280,890),(230,850),(205,800),(212,745),(228,700),(214,650),(190,560),(200,470)]),
 'arm':   part([(130,540),(205,540),(222,640),(222,700),(212,745),(190,785),(130,785)]),
 'tail':  part([(232,712),(300,712),(345,790),(340,850),(290,858),(235,840)]),
 'thighR':part([(335,765),(400,735),(470,712),(515,770),(515,860),(480,930),(430,955),(350,945),(352,880),(330,840)]),
 'shankR':part([(335,880),(475,880),(462,930),(447,985),(440,1012),(372,1016),(335,985)]),
 'footR': part([(366,985),(400,962),(446,985),(505,968),(540,1020),(540,1065),(372,1065),(360,1015)]),
 'thighL':part([(196,770),(260,770),(320,850),(335,890),(262,928),(140,932),(140,885),(186,840)]),
 'shankL':part([(135,880),(268,880),(242,930),(244,1000),(250,1015),(158,1020),(135,940)]),
 'footL': part([(140,985),(246,985),(296,1016),(300,1070),(155,1070),(140,1010)]),
}
def M(angle,pivot,to):
    """rotate by angle (deg, clockwise on screen) about pivot, then move pivot to `to`"""
    a=math.radians(angle); c,s=math.cos(a),math.sin(a); px,py=pivot[0]+PADX,pivot[1]+PADY; tx,ty=to[0]+PADX,to[1]+PADY
    return np.array([[c,-s,tx-c*px+s*py],[s,c,ty-s*px-c*py]],np.float32)
def warp(p,m):
    q=p.copy(); q[...,:3]*=q[...,3:]/255
    return cv2.warpAffine(q,m,(WW,HH),flags=cv2.INTER_LINEAR)
def over(dst,q):
    a=q[...,3:]/255; dst[...,:3]=dst[...,:3]*(1-a)+q[...,:3]; dst[...,3:]=np.maximum(dst[...,3:],q[...,3:]*1.0)
def ang(a,b): return math.degrees(math.atan2(b[1]-a[1],b[0]-a[0]))
def ik(hip,ank,l1,l2,bend):
    dx,dy=ank[0]-hip[0],ank[1]-hip[1]; d=min(math.hypot(dx,dy),(l1+l2)*.998); base=math.atan2(dy,dx)
    c=(l1*l1+d*d-l2*l2)/(2*l1*d); c=max(-1,min(1,c)); a=base-bend*math.acos(c)
    knee=(hip[0]+l1*math.cos(a),hip[1]+l1*math.sin(a)); return knee
LEG={'R':dict(hip=(405,780),knee=(432,905),ank=(405,1000)),'L':dict(hip=(252,800),knee=(196,905),ank=(205,1003))}
def leg(k,phi,bob,front=78,back=112,lift=58,walk=1):
    j=LEG[k]; phi%=1; st=.56
    gx=j['hip'][0]+(6 if k=='R' else -10)
    if phi<st:
        u=phi/st; x=front-(front+back)*u; heel=max(0,(u-.6)/.4)**1.3; y=-34*heel; pitch=34*heel-10*max(0,1-u*7)
        x+=16*heel
    else:
        u=(phi-st)/(1-st); e=u*u*(3-2*u); x=-back+16+(front+back-16)*e; y=-34*(1-u)**1.5-lift*math.sin(math.pi*min(1,u*1.08))**1.2; pitch=34*(1-u)**1.2*(1-u*.4)-14*u
    ank=(gx+x*walk,1000+y*walk); hip=(j['hip'][0],j['hip'][1]+bob)
    l1=math.dist(j['hip'],j['knee']); l2=math.dist(j['knee'],j['ank'])
    d=math.dist(hip,ank)
    knee=ik(hip,ank,l1,l2,1)
    if d>(l1+l2):   # keep the ankle on the bone when the leg is stretched
        t=(l1+l2)*.998/d; ank=(hip[0]+(ank[0]-hip[0])*t,hip[1]+(ank[1]-hip[1])*t)
    # pictures: turn each bone from its drawn angle to the new one
    # the drawn left knee points back, the drawn right knee points forward
    m1=M(ang(hip,knee)-ang(j['hip'],j['knee']),j['hip'],hip)
    m2=M(ang(knee,ank)-ang(j['knee'],j['ank']),j['knee'],knee)
    m3=M(pitch*walk,j['ank'],ank)
    return [('thigh'+k,m1),('shank'+k,m2),('foot'+k,m3)]
def pose(phi,walk=1,breath=0):
    F=np.zeros((HH,WW,4),np.float32)
    bob=(-9*math.cos(4*math.pi*(phi-.06))*walk)+2 + breath*8
    sway=math.sin(2*math.pi*phi)*walk; lag=math.sin(2*math.pi*(phi-.14)); 
    T=lambda a,p,dx=0,dy=0: M(a,p,(p[0]+dx,p[1]+dy+bob))
    order=[]
    order+=[('arm',M(-13*sway-2,(192,575),(192,575+bob)))]
    order+=leg('L',phi+.5,bob,walk=walk)
    order+=[('torso',T(0,(350,700)))]
    order+=[('tail',T(5*lag*walk,(285,790),0,-4*math.cos(4*math.pi*(phi-.2))*walk))]
    order+=leg('R',phi,bob,walk=walk)
    hb=-4*math.cos(4*math.pi*(phi-.16))*walk+breath*3
    order+=[('head',T(1.6*math.sin(2*math.pi*(phi+.1))*walk,(360,430),0,hb))]
    order+=[('stick',T(.9*lag*walk,(520,545)))]
    order+=[('bindle',M(5.5*lag*walk+(breath*2),(122,322),(122+2*lag*walk,322+bob-9*.0+ -5.5*lag*walk)))]
    for n,m in order: over(F,warp(parts[n],m))
    return F,bob+hb,1.6*math.sin(2*math.pi*(phi+.1))*walk
CELL=10.3
ANT=[ # antlers as strokes, in crop coordinates, relative to the head
 [(350,262),(338,215),(300,172),(262,146),(246,116),(244,78),(262,46)],
 [(318,190),(304,150),(303,112),(312,84),(330,58)],
 [(284,160),(272,128)],
 [(366,262),(384,200),(402,152),(412,122),(404,88),(380,48)],
 [(398,205),(440,170),(466,142),(474,108),(472,82),(460,68)],
 [(442,168),(438,136)],
]
def down(F,hy,ha):
    h=int(HH/CELL); w=int(WW/CELL); a=np.zeros((h,w,4),np.uint8)
    for y in range(h):
        for x in range(w):
            c=F[int(y*CELL+1):int((y+1)*CELL-1),int(x*CELL+1):int((x+1)*CELL-1)]
            m=c[...,3]>128
            if m.mean()>.5: a[y,x,:3]=np.median(c[m][:,:3],axis=0); a[y,x,3]=255
    # antlers: dark edge, then a lighter core on the lit side
    ov=np.zeros((h*4,w*4),np.uint8)
    def tr(p):
        r=math.radians(ha); dx,dy=p[0]-360,p[1]-430
        return ((360+dx*math.cos(r)-dy*math.sin(r)+PADX)/CELL,(430+dx*math.sin(r)+dy*math.cos(r)+hy+PADY)/CELL)
    out=np.zeros((h,w),np.uint8); core=np.zeros((h,w),np.uint8)
    for i,s in enumerate(ANT):
        q=[tr(p) for p in s]
        for k in range(len(q)-1):
            t=k/(len(q)-1); th=2.6 if (i in(0,3) and k<2) else 1.7 if k<len(q)-2 else 1.2
            n=int(math.dist(q[k],q[k+1])*4)+1
            for j in range(n+1):
                x=q[k][0]+(q[k+1][0]-q[k][0])*j/n; y=q[k][1]+(q[k+1][1]-q[k][1])*j/n
                r=th/2
                for yy in range(int(y-r-1),int(y+r+2)):
                    for xx in range(int(x-r-1),int(x+r+2)):
                        if 0<=yy<h and 0<=xx<w and (xx+.5-x)**2+(yy+.5-y)**2<=r*r+.05: out[yy,xx]=1
                xx,yy=int(x+.35),int(y); core[yy,xx]=1
    hd=a.copy()
    below=int((262+hy+PADY)/CELL)
    for y in range(h):
        for x in range(w):
            if out[y,x] and y<below+1:
                a[y,x]=(34,16,40,255) if core[y,x] else (22,8,16,255)
    # lit edge on the right of each beam
    for y in range(1,h):
        for x in range(1,w-1):
            if out[y,x] and core[y,x] and not out[y,x+1] and y<below-3: a[y,x]=(52,44,96,255)
    # one clean dark outline all round
    al=a[...,3]>0; pa=np.pad(al,1); edge=al&~(pa[:-2,1:-1]&pa[2:,1:-1]&pa[1:-1,:-2]&pa[1:-1,2:])
    for y,x in zip(*np.where(edge)):
        if out[y,x] and y<below-3: continue
        if a[y,x,:3].max()>52: a[y,x,:3]=(18,6,12)
    return a
if __name__=='__main__':
    N=int(sys.argv[1]) if len(sys.argv)>1 else 8
    fr=[]
    for i in range(N):
        F,hy,ha=pose(i/N); fr.append(down(F,hy,ha))
    np.save('walk.npy',np.array(fr))
    F,hy,ha=pose(0,walk=0); idle=down(F,hy,ha); np.save('idle.npy',idle)
    h,w=fr[0].shape[:2]; k=5
    sheet=np.full((h*k*2,w*k*4+0,3),(120,84,60),np.uint8)
    for i,f in enumerate(fr[:8]):
        v=np.where(f[...,3:]>0,f[...,:3],np.uint8([120,84,60])); v=cv2.resize(v,(w*k,h*k),interpolation=cv2.INTER_NEAREST)
        sheet[(i//4)*h*k:(i//4+1)*h*k,(i%4)*w*k:(i%4+1)*w*k]=v
    cv2.imwrite('walk_sheet.png',sheet); print(h,w)
    v=np.where(idle[...,3:]>0,idle[...,:3],np.uint8([120,84,60])); cv2.imwrite('idle_x.png',cv2.resize(v,(w*9,h*9),interpolation=cv2.INTER_NEAREST))
