"""python3 _cryptids/bake/medusa_face.py: the head that the street gives Medusa (gorgon in world/src/63_beast.js). Out of CC0 shapes (MakeHuman's base mesh and targets, see world/people/SOURCES.md): a made-up woman, nobody's likeness.
Takes the left half of head and neck, fits it to her body, thins it out (many points at eyes, nose and mouth, few at the back), and writes places, leans and five numbers a point (lip, painted lid, jaw, open to the sky, scales) into the line that begins with const GORGON. Then: node _cryptids/bake/near.js medusa, and both build.py"""
import sys, pathlib, base64, glob, re
import numpy as np, cv2, pyfqmr
from scipy.spatial import cKDTree
from embreex import rtcore_scene as rs
from embreex.mesh_construction import TriangleMesh
ROOT = pathlib.Path(__file__).resolve().parents[1]; sys.path.insert(0, str(ROOT / 'world/people')); import mh
# what makes the face: high cheekbones, a straight nose, eyes that rise outward, brows drawn together
FACE={'head/head-oval':.55,'head/head-scale-horiz':-.15,'head/head-fat':-.35,'cheek/l-cheek-bones':.85,'cheek/l-cheek-volume':-.55,'cheek/l-cheek-inner':-.35,'cheek/l-cheek-trans':.3,
 'chin/chin-width':-.35,'chin/chin-prominent':.55,'chin/chin-height':.05,'chin/chin-prognathism':.15,'chin/chin-bones':-.3,'nose/nose-scale-horiz':-.35,'nose/nose-hump':-.1,'nose/nose-greek':.35,'nose/nose-scale-depth':-.35,'nose/nose-scale-vert':-.15,'nose/nose-point':.15,'nose/nose-point-width':-.4,'nose/nose-nostrils-width':-.25,'nose/nose-width2':-.3,
 'mouth/mouth-upperlip-volume':.3,'mouth/mouth-lowerlip-volume':.6,'mouth/mouth-cupidsbow':.5,'mouth/mouth-angles':-.35,'mouth/mouth-scale-horiz':.35,'mouth/mouth-scale-depth':-.25,'mouth/mouth-lowerlip-height':.25,'mouth/mouth-upperlip-height':-.05,
 'eyes/l-eye-scale':.8,'eyes/l-eye-corner2':.75,'eyes/l-eye-corner1':-.25,'eyes/l-eye-eyefold':.2,'eyebrows/eyebrows-angle':.7,'eyebrows/eyebrows-trans':-.15,'neck/neck-scale-horiz':-.2}
UNITS={'eyebrows-left-down':.35,'eyebrows-right-down':.35,'eyebrows-left-extern-up':.5,'eyebrows-right-extern-up':.5,'eye-left-slit':.20,'eye-right-slit':.20,'mouth-compression':0}
def head():
    V=mh.body('female',23,muscle=.55,weight=.38,race={'caucasian':.6,'asian':.25,'african':.15},face=FACE)
    for n,w in UNITS.items():
        t=mh.target('expression/units/caucasian/'+n)
        if t is None: print('no',n); continue
        V[t[0]]+=t[1]*w
    return V
S=.106; EY=1.7285; EZ=.064; V0=head(); BD=mh.BODY; B=BD[:,:,0]; ey=V0[np.unique(mh.BF[mh.BG==mh.BN.index('helper-l-eye')][:,:,0])]; c=(ey.min(0)+ey.max(0))/2
fit=lambda V:(V-np.array([0,c[1],c[2]]))*S+np.array([0,EY,EZ]); W=fit(V0); EC=np.array([c[0]*S,EY,EZ]); ER=float((ey.max(0)-ey.min(0)).mean()/2*S); print('eye',EC,ER)
ease=lambda a,b,x: (lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
t=mh.target('expression/units/caucasian/mouth-open'); MO=np.zeros(len(W)); MO[t[0]]=np.linalg.norm(t[1],axis=1); MO/=np.percentile(MO[MO>0],97); MO=MO.clip(0,1)
# lips: the mask of the CC0 data, asked at every corner
uvs=np.zeros((len(W),2)); uvs[BD[:,:,0].ravel()]=mh.BT[BD[:,:,1].ravel()]; import glob; lp=glob.glob(str(mh.MH/'mpfb2/src/mpfb/**/mpfb_lips.jpg'),recursive=True)[0]; L=cv2.imread(lp,0); LIP=L[((1-uvs[:,1])*(L.shape[0]-1)).astype(int).clip(0,L.shape[0]-1),(uvs[:,0]*(L.shape[1]-1)).astype(int).clip(0,L.shape[1]-1)]/255.; print('lips',(LIP[B].max(1)>.5).sum())
# the left half of head and neck
H=B[(W[B][:,:,1].min(1)>1.535)&(W[B][:,:,0].min(1)>-1e-4)&(np.abs(W[B][:,:,0]).max(1)<.095)]
# smooth leans of the whole mesh
N=np.zeros_like(W); fn=np.cross(W[B[:,1]]-W[B[:,0]],W[B[:,2]]-W[B[:,0]]); [np.add.at(N,B[:,k],fn) for k in range(3)]; N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-12
# what nobody sees: deep in the mouth, in the nose, behind the eyes
C=W[H].mean(1); n_=N[H].mean(1); r_eye=np.linalg.norm(C-EC,axis=1); inside=(r_eye<ER*.93); 
sc=rs.EmbreeScene(); A=np.concatenate([H,H[:,::-1]]); M=W*np.array([-1,1,1]); TriangleMesh(sc,np.concatenate([W[H],M[H][:,::-1]]).astype(np.float32)); 
rng=np.random.default_rng(1)
def occ(P,Nn,k=160,far=.09):
    D=rng.normal(size=(k,3)); D/=np.linalg.norm(D,axis=1,keepdims=True); o=np.zeros(len(P))
    for d in D: q=Nn+d; q/=np.linalg.norm(q,axis=1,keepdims=True)+1e-9; o+=sc.run((P+Nn*.0006).astype(np.float32),q.astype(np.float32),output=True)['tfar']>far
    return o/k
ao_t=occ(C,n_,96,.3); deep=(ao_t<.035)&(C[:,1]<EY-.02)&(C[:,2]>.02); H=H[~inside&~deep]; C=W[H].mean(1); print('half',len(H),'without inside',inside.sum(),deep.sum())
x,y,z=C[:,0],C[:,1]-EY,C[:,2]; ear=(x>.066)&(z<.02)&(y<.03)&(y>-.05); front=(z>.040)&(y<.034)&(y>-.100)&(x<.060); brows=(z>.030)&(y>=.034)&(y<.085)
def simp(F,share):
    u,i=np.unique(F,return_inverse=True); i=i.reshape(-1,3); s=pyfqmr.Simplify(); s.setMesh(W[u],i); s.simplify_mesh(target_count=max(8,int(len(F)*share)),aggressiveness=4,preserve_border=True,verbose=0); v,f,_=s.getMesh(); return v,f
parts=[(front,.56),(brows,.55),(ear&~front&~brows,.14),(~ear&~front&~brows,.34)]; P,F=[],[]; n=0
for m,sh in parts: v,f=simp(H[m],sh); print('part',m.sum(),len(f)); P.append(v); F.append(f+n); n+=len(v)
P=np.concatenate(P); F=np.concatenate(F); k=np.round(P*2e4).astype(int); u,i,j=np.unique(k,axis=0,return_index=True,return_inverse=True); P=P[i]; F=j.reshape(-1)[F]; F=F[(F[:,0]!=F[:,1])&(F[:,1]!=F[:,2])&(F[:,0]!=F[:,2])]
P[np.abs(P[:,0])<3e-4,0]=0
# what each point gets from the fine mesh
us=np.unique(H); tr=cKDTree(W[us]); d,q=tr.query(P,k=3); w=1/(d+1e-5); w/=w.sum(1,keepdims=True); get=lambda a:(a[us][q]*(w[...,None] if a.ndim>1 else w)).sum(1); Np=get(N); mid=P[:,0]==0; Np[mid,0]=0; Np/=np.linalg.norm(Np,axis=1,keepdims=True); lip=get(LIP); jaw=get(MO); ao=occ(P,Np,256,.10)
lash=lambda n: W[np.unique(mh.BF[mh.BG==mh.BN.index(n)][:,:,0])]; up=cKDTree(lash('helper-l-eyelashes-2')); lo=cKDTree(lash('helper-l-eyelashes-1')); du=up.query(P)[0]; dl=lo.query(P)[0]
x,y,z=P[:,0],P[:,1]-EY,P[:,2]; az=np.degrees(np.arctan2(x,z+.005)); eyeo=EC[0]+ER
kohl=np.maximum(ease(.0052,.0022,du),.55*ease(.0042,.0018,dl)); kohl=np.maximum(kohl,.9*np.exp(-((y-.006-.55*(x-.042))/.0028)**2)*ease(.040,.046,x)*ease(.062,.052,x)*(z>.02))
# scales: the hairline with a point in the middle, temples and the rim of the cheek, a brow ridge, the jaw, the nape
line=.064-.016*np.exp(-(x/.011)**2)-.030*ease(.030,.062,x); hair=np.maximum(ease(-.010,.012,y-line),ease(62,82,az)*ease(-.075,-.045,y)); 
brow=np.exp(-((y-(.0155+.20*(x-.010)-4.2*(np.maximum(0,x-.034))**2))/.0042)**2)*ease(.007,.014,x)*ease(.058,.046,x)*(z>.03)
temple=ease(40,68,az)*ease(-.055,-.020,y)*.62; cheek=.50*np.exp(-((y+.030+.35*(x-.050))/.010)**2)*ease(.030,.052,x)*(z>-.02); jawl=.50*ease(.020,.040,x)*np.exp(-((y+.085-.8*np.maximum(0,x-.03))/.012)**2)
neck=np.where(y<-.100,np.maximum(ease(35,100,np.abs(az))*.85,.0),0); f=np.maximum.reduce([hair,brow*.9,temple,cheek,jawl,neck]); f*=1-np.clip(lip*2,0,1)
Q=np.stack([lip,np.clip(kohl,0,1),jaw.clip(0,1),ao,f],1).clip(0,1); print('points',len(P),'triangles',len(F),'whole',2*len(F),'x',P[:,0].max())
# neighbors close in the list
o=np.lexsort((x,-y)); r=np.empty(len(o),int); r[o]=np.arange(len(o)); P=P[o];Np=Np[o];Q=Q[o];F=r[F]; F=F[np.argsort(F.min(1))]
txt = base64.b64encode(np.round(P*10000-np.array([0,15000,0])).astype('<i2').tobytes()+np.round(Np*127).astype('i1').tobytes()+np.round(Q*255).astype('u1').tobytes()+F.astype('<u2').tobytes()).decode().replace('/', '_') # (two slashes would look like a comment)
f = ROOT / 'world/src/63_beast.js'; s = f.read_text(); s, k = re.subn(r"const GORGON = \{ n: \d+, i: \d+,(.*?) b: '[^']*'", lambda m: "const GORGON = { n: %d, i: %d,%s b: '%s'" % (len(P), len(F), m[1], txt), s); assert k == 1; f.write_text(s); print(len(P), 'points', len(F), 'triangles, left half')
