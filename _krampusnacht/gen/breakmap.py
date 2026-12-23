# Which breakable thing owns each spot of the picture, and what is behind it.  python breakmap.py PLACE   (village, room0..7)
# writes page/PLACE_h.webp (red: height whole, green: height smashed, blue: owner code), PLACE_b.webp (the smashed picture),
# PLACE_c.webp + PLACE_ch.webp (patches of things that stand behind others) and out/PLACE_break.json
import sys, json, os, math, glob, numpy as np, cv2
from scipy.spatial import cKDTree
sys.path.insert(0,'/home/claude/krampus/v2/gen'); from post import *
name=sys.argv[1]; P='/home/claude/krampus/v2/page/'; room=name.startswith('room'); bn=name.replace('room','roomb') if room else 'villageb'; cn=name.replace('room','roomc') if room else 'villagec'; EXP=float(json.load(open(OUT+'exp.json')).get(name,1.25)) if os.path.exists(OUT+'exp.json') else 1.25
CP,SP=math.cos(.7),math.sin(.7); cam=json.load(open(OUT+name+'_pack.json')); X0,X1,V0,V1=cam['x0'],cam['x1'],cam['v0'],cam['v1']
def look(ch): # toned picture and position, js axes
    C=get(ch,'ViewLayer.Combined.') if any('ViewLayer.Combined.' in k for k in ch) else get({k:v for k,v in ch.items() if k=='ViewLayer.Combined'},'ViewLayer.Combined'); p=get(ch,'Position'); Y=p[...,2]; bad=~np.isfinite(Y)|(np.abs(p[...,0])>400); pos=np.stack([p[...,0],np.where(bad,0,Y),-p[...,1]],-1); pos[bad]=0
    im=tone(C,EXP); g=cv2.GaussianBlur(im,(0,0),1.1*max(1,im.shape[1]/2600)); return np.clip(im+(im-g)*.45,0,1).astype(np.float32),pos.astype(np.float32)
A,PA=look(load(name)); B,PB=look(load(bn)); f=max(1,round(A.shape[1]/2000)); H,W=A.shape[0]//f,A.shape[1]//f
ph=lambda p: cv2.resize(p,(W,H),interpolation=cv2.INTER_NEAREST); a=cv2.resize(A,(W,H),interpolation=cv2.INTER_AREA); b=cv2.resize(B,(W,H),interpolation=cv2.INTER_AREA if B.shape[1]>W else cv2.INTER_LINEAR); pa,pb=ph(PA),ph(PB); hA=cv2.imread(P+name+'_h.webp')[...,2]
if hA.shape!=(H,W): raise SystemExit(('size',hA.shape,H,W))
J=json.load(open(OUT+bn+'_things.json')); T=J['things']; pts=[np.array(q,np.float32).reshape(-1,3) for q in J['pts']]; N=len(T)
K3=np.ones((3,3),np.uint8); K5=np.ones((5,5),np.uint8)
def out_of(u,v,t): # u is unlike anything near the same spot in v
    lo=cv2.erode(v,K5); hi=cv2.dilate(v,K5); return np.maximum(u-hi,lo-u)>t
ya,yb=pa[...,1],pb[...,1]; allp=np.concatenate(pts); own=np.concatenate([np.full(len(q),i,np.int32) for i,q in enumerate(pts)]); t3=cKDTree(allp)
obj=out_of(ya,yb,.05)|out_of(pa[...,2],pb[...,2],.09); q=obj; d,_=t3.query(pa[q],workers=2); dd=np.zeros((H,W),np.float32); dd[q]=d; db_,_=t3.query(pb[q],workers=2); d2_=np.zeros((H,W),np.float32); d2_[q]=db_; obj&=(dd<.3)|(d2_<.22)   # needles of far trees shift between renders: not ours
# with everything gone the light bounces a little differently all over: bring the smashed picture back to the light of the whole one, so only true shadows differ
la,lb=cv2.GaussianBlur(a,(0,0),1.),cv2.GaussianBlur(b,(0,0),1.); raw=np.abs(la-lb).max(-1); ok=((cv2.dilate(obj.astype(np.uint8),np.ones((7,7),np.uint8))==0)&(raw<(.13 if room else .11))).astype(np.float32); num=np.zeros_like(a); den=np.zeros_like(a)
for sg,k in ((3.5,1.),(10,.03),(30,.0008),(90,2e-6)): num+=k*cv2.GaussianBlur(la*ok[...,None],(0,0),sg); den+=k*cv2.GaussianBlur(lb*ok[...,None],(0,0),sg)
gain=np.clip((num+1e-7)/(den+1e-7),.6,1.5); lg=np.clip(num.sum(-1,keepdims=True)/np.maximum(den.sum(-1,keepdims=True),1e-9),.85,1.15); wn=np.clip(cv2.GaussianBlur(ok,(0,0),9.)*2.2,0,1)[...,None]; gain=(lg+(gain-lg)*wn).astype(np.float32); wl=np.zeros((H,W),np.float32); q=obj; _,i=t3.query(pa[q],workers=2); wl[q]=np.array([t['k'] in('window','door') for t in T])[own[i]]; wl=np.clip(cv2.GaussianBlur(cv2.dilate(wl,K5),(0,0),1.5),0,1)[...,None]; gain=gain*(1-wl)+wl; b=np.clip(b*gain,0,1); B=np.clip(B*cv2.resize(gain,(B.shape[1],B.shape[0]),interpolation=cv2.INTER_LINEAR),0,1); lb=cv2.GaussianBlur(b,(0,0),1.); dc=np.zeros((H,W),np.float32)
for c in range(3): lo=cv2.erode(lb[...,c],K3); hi=cv2.dilate(lb[...,c],K3); dc=np.maximum(dc,np.maximum(la[...,c]-hi,lo-la[...,c]))
col=cv2.GaussianBlur(dc,(0,0),1.5)>.032; n,l,st,_=cv2.connectedComponentsWithStats((col|obj).astype(np.uint8),connectivity=8); keep=np.zeros(n,bool); hasobj=np.bincount(l[obj],minlength=n)>0; keep[(st[:,4]>=260)|hasobj]=True; keep[0]=False; mask=keep[l]
low=cv2.GaussianBlur(dc,(0,0),1.5)>.017; near=cv2.dilate(mask.astype(np.uint8),cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(45,45)))>0; n,l,st,_=cv2.connectedComponentsWithStats((mask|(low&near)).astype(np.uint8),connectivity=4); hit=np.bincount(l[mask],minlength=n)>0; hit[0]=False; mask=cv2.morphologyEx(hit[l].astype(np.uint8),cv2.MORPH_CLOSE,np.ones((9,9),np.uint8))>0   # follow each shadow out to its soft edge
L=np.array([.12,.95,.3] if room else [-.42,.8,-.36]); L/=np.linalg.norm(L)
sh=allp-L*(np.maximum(allp[:,1:2],0)/L[1]); t2=cKDTree(np.concatenate([allp[:,[0,2]],sh[:,[0,2]]])); own2=np.concatenate([own,own])
idm=np.full((H,W),-1,np.int32); q=obj&mask; d,i=t3.query(pa[q],workers=2); d2,i2=t3.query(pb[q],workers=2); idm[q]=np.where(d<=d2+.25,own[i],own[i2]); far=d.min() if len(d) else 0
q=mask&~obj; pq=pa[q]; d3,i3=t3.query(pq,workers=2); d4,i4=t2.query(pq[:,[0,2]],workers=2); s=np.where(d3<.25,own[i3],own2[i4]); s=np.where((d3>=.25)&(d4>(1.6 if room else 1.2)),-1,s); idm[q]=s
# grow each piece a little so no fringe of it is left behind, the nearer thing winning
dep=pa[...,1]*SP+pa[...,2]*CP; objo=np.where(obj,idm,-1)
for it in range(2):
    best=np.where(objo>=0,dep,-1e9).astype(np.float32); new=objo.copy(); bd=np.where(objo>=0,dep,-1e9).astype(np.float32)
    for dy in(-1,0,1):
        for dx in(-1,0,1):
            if dx or dy: M=np.float32([[1,0,dx],[0,1,dy]]); o2=cv2.warpAffine(objo.astype(np.float32),M,(W,H),flags=cv2.INTER_NEAREST,borderValue=-1).astype(np.int32); z2=cv2.warpAffine(bd,M,(W,H),flags=cv2.INTER_NEAREST,borderValue=-1e9); g=(o2>=0)&(z2>best+.12); new[g]=o2[g]; best[g]=z2[g]
    chg=(new!=objo)&(new>=0); idm[chg]=new[chg]; objo=np.where(chg,new,objo); dep=np.where(chg,best,dep)
lab=(idm>=0).astype(np.uint8); dist,li=cv2.distanceTransformWithLabels(1-lab,cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL); lut=np.zeros(li.max()+1,np.int32); ys,xs=np.nonzero(lab); lut[li[ys,xs]]=idm[ys,xs]; grow=(dist>0)&(dist<=4); idm[grow]=lut[li[grow]]
code=(idm+1).astype(np.int32); hC=None; brk=dict(pairs=[],patches={},cs=None)
# ---- patches of what stands behind
bx=json.load(open(OUT+bn+'_box.json')) if os.path.exists(OUT+bn+'_box.json') else dict(pairs=[],layers=[]); boxes=[b for k in bx['layers'] for b in k]; pat=[]
for bb in boxes:
    fn=OUT+f"{cn}_p{bb['j']}_r.exr"
    if not os.path.exists(fn): print('no patch',bb['j'],T[bb['j']]['k']); continue
    c,pc=look(load(f"{cn}_p{bb['j']}")); x0,y0,x1,y1=bb['box']; c=c[:y1-y0,:x1-x0]; pc=pc[:y1-y0,:x1-x0]; gb=cv2.resize(gain,(bx['w'],bx['h']),interpolation=cv2.INTER_LINEAR)[y0:y1,x0:x1][:c.shape[0],:c.shape[1]]; c=np.clip(c*gb,0,1); pat.append((bb['j'],bb['box'],c,pc))
if pat:
    fx=bx['w']/W; fy=bx['h']/H; order=sorted(pat,key=lambda p:-p[2].shape[0]); aw=2048 if sum(p[2].shape[0]*p[2].shape[1] for p in pat)>6e5 else 512; aw=max(aw,max(p[2].shape[1] for p in pat)); x=y=rowh=0; place={}
    for j,bo,c,pc in order:
        h_,w_=c.shape[:2]
        if x+w_>aw: x=0; y+=rowh; rowh=0
        place[j]=(x,y); x+=w_; rowh=max(rowh,h_)
    ah=y+rowh; at=np.zeros((ah,aw,3),np.float32); atl=np.zeros((ah,aw),np.uint8); pid={}; zbest=np.full((H,W),-1e9,np.float32); who=np.full((H,W),-1,np.int32)
    for j,bo,c,pc in pat:
        X,Y_=place[j]; h_,w_=c.shape[:2]; at[Y_:Y_+h_,X:X+w_]=c; atl[Y_:Y_+h_,X:X+w_]=(np.sqrt(np.clip((pc[...,1]+1)/21,0,1))*255+.5).astype(np.uint8)
        hx=np.arange(int(np.ceil(bo[0]/fx)),min(W,int(bo[2]/fx))); hy=np.arange(int(np.ceil(bo[1]/fy)),min(H,int(bo[3]/fy)))
        if not len(hx) or not len(hy): continue
        gx=np.clip(((hx+.5)*fx-bo[0]).astype(int),0,w_-1); gy=np.clip(((hy+.5)*fy-bo[1]).astype(int),0,h_-1); s=np.ix_(hy,hx); pj=pc[np.ix_(gy,gx)]; cj=cv2.GaussianBlur(c,(0,0),1.)[np.ix_(gy,gx)]; there=out_of(pj[...,1],yb[s],.05)|out_of(pj[...,2],pb[...,2][s],.09)
        there=cv2.dilate(there.astype(np.uint8),K3)>0; there|=np.abs(cj-lb[s]).max(-1)>.09; z=pj[...,1]*SP+pj[...,2]*CP; fronts=set(p['i'] for p in bx['pairs'] if p['j']==j); ok=there&np.isin(idm[s],list(fronts))&(idm[s]!=j)&(z>zbest[s]); zb=zbest[s]; wb=who[s]; zb[ok]=z[ok]; wb[ok]=j; zbest[s]=zb; who[s]=wb
    cnt={}; yy,xx=np.nonzero(who>=0); 
    for i_,j_ in zip(idm[yy,xx],who[yy,xx]): cnt[(int(i_),int(j_))]=cnt.get((int(i_),int(j_)),0)+1
    pl=sorted([k for k,v in cnt.items() if v>=6],key=lambda k:-cnt[k])[:254-N]; pid={k:N+1+n for n,k in enumerate(pl)}; c2=code.copy()
    for k,v in pid.items(): c2[(idm==k[0])&(who==k[1])]=v
    code=c2; brk['pairs']=[[int(i_),int(j_),place[j_][0]-[p for p in pat if p[0]==j_][0][1][0],place[j_][1]-[p for p in pat if p[0]==j_][0][1][1]] for i_,j_ in pl]; brk['cs']=[bx['w'],bx['h'],aw,ah]
    cv2.imwrite(P+name+'_c.webp',(at[...,::-1]*255+.5).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,84]); cv2.imwrite(P+name+'_ch.webp',cv2.merge([atl]*3),[cv2.IMWRITE_WEBP_QUALITY,101])
hB=(np.sqrt(np.clip((yb+1)/21,0,1))*255+.5).astype(np.uint8); hB=np.where(code>0,hB,hA); cv2.imwrite(P+name+'_h.webp',cv2.merge([code.astype(np.uint8),hB,hA]),[cv2.IMWRITE_WEBP_QUALITY,101])
# ---- the smashed picture, kept sharp only where it can ever be seen
m=cv2.resize((code>0).astype(np.uint8),(B.shape[1],B.shape[0]),interpolation=cv2.INTER_NEAREST); m=cv2.dilate(m,np.ones((9,9),np.uint8)).astype(np.float32); acc=np.zeros_like(B); wt=np.zeros(m.shape,np.float32)+1e-9
s=cv2.resize(B*m[...,None],None,fx=1/8,fy=1/8,interpolation=cv2.INTER_AREA); w=cv2.resize(m,None,fx=1/8,fy=1/8,interpolation=cv2.INTER_AREA)
fill=np.zeros_like(s); fw=np.zeros(w.shape,np.float32)
for sg,k in ((1.5,1.),(5,.02),(18,.0004),(60,1e-6)): fill+=k*cv2.GaussianBlur(s,(0,0),sg); fw+=k*cv2.GaussianBlur(w,(0,0),sg)
fill/=np.maximum(fw,1e-12)[...,None]; fill=cv2.resize(fill,(B.shape[1],B.shape[0]),interpolation=cv2.INTER_LINEAR); Bo=np.where(m[...,None]>0,B,np.clip(fill,0,1)); cv2.imwrite(P+name+'_b.webp',(Bo[...,::-1]*255+.5).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,82])
# ---- what the page needs to know about each thing
base=json.load(open(OUT+name+'.json'))['meta']; lamps=[[round(q[k],2) for k in('x','y','z','k','r')] for q in base['lamps']]; px=np.bincount(idm[idm>=0],minlength=N); th=[]
for i,t in enumerate(T):
    s=t['span']; o={k:(round(v,3) if isinstance(v,float) else [round(z,3) for z in v] if isinstance(v,list) else v) for k,v in t.items() if k!='span'}; o.update({k:s[k] for k in('lamps','fairy','col','hide') if s[k][1]>s[k][0]}); ys,xs=np.nonzero(idm==i)
    if len(xs): o['box']=[round(X0+(np.percentile(xs,.5)-2)/W*(X1-X0),2),round(V1-(np.percentile(ys,99.5)+2)/H*(V1-V0),2),round(X0+(np.percentile(xs,99.5)+3)/W*(X1-X0),2),round(V1-(np.percentile(ys,.5)-3)/H*(V1-V0),2)]
    if t.get('hang'): q=pts[i]; q=q[np.argsort(q[:,0])]; o['pts']=[[round(float(z),2) for z in q[int((k+.5)*len(q)/10)]] for k in range(10)]
    o['top']=round(float(np.percentile(pts[i][:,1],98)),2) if len(pts[i]) else 1; th.append(o)
brk.update(things=th,lamps=lamps); json.dump(brk,open(OUT+name+'_break.json','w')); low=[(T[i]['k'],i,int(px[i])) for i in range(N) if px[i]<60]
print(name,'things',N,'pairs',len(brk['pairs']),'owned',round(float((idm>=0).mean()),3),'few pixels',low,'atlas',brk['cs'],[f'{os.path.basename(x)} {os.path.getsize(x)//1024}k' for x in sorted(glob.glob(P+name+'_[bch]*.webp'))])
np.save(OUT+name+'_code.npy',code.astype(np.uint8))
