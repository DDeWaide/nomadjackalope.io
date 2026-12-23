import json, numpy as np, sys, math, cv2
from scipy.spatial import cKDTree
def over(name, px=14, thr=.06, idx=False):
    J=json.load(open(f'/home/claude/krampus/v2/out/{name}_things.json')); T=J['things']; cp,sp=math.cos(.7),math.sin(.7); res=[]
    masks=[]
    for P in J['pts']:
        P=np.array(P); u=P[:,0]; v=P[:,1]*cp-P[:,2]*sp; d=P[:,1]*sp+P[:,2]*cp; x=((u+40)*px).astype(int); y=((v+20)*px).astype(int); m=np.zeros((60*px,80*px),np.uint8); D=np.full(m.shape,-99.,np.float32); np.maximum.at(D,(y.clip(0,60*px-1),x.clip(0,80*px-1)),d); m=(D>-90).astype(np.uint8); m=cv2.morphologyEx(cv2.dilate(m,np.ones((3,3))),cv2.MORPH_CLOSE,np.ones((5,5))); D=cv2.dilate(D,np.ones((9,9))); masks.append((m>0,D))
    for i in range(len(T)):
        for j in range(len(T)):
            if i==j: continue
            both=masks[i][0]&masks[j][0]
            c=(both&(masks[i][1]>masks[j][1]+.05)).sum()/masks[j][0].sum()
            if c>thr: res.append((round(float(c),3),i,j) if idx else (round(float(c),2),T[i]['k'],i,T[j]['k'],j))
    return sorted(res,reverse=True)
over2=lambda n,t: over(n,thr=t,idx=True)
def layers(name, thr=.012):
    J=json.load(open(f'/home/claude/krampus/v2/out/{name}_things.json')); import builtins
    pairs=over2(name,thr); cov=set(j for _,i,j in pairs); left=set(cov); K=[]
    front={j:set(i for _,i,q in pairs if q==j) for j in cov}
    while left:
        k=[]; 
        for j in sorted(left,key=lambda j:-len(front[j])):
            if not (front[j]&set(k)) and not any(j in front.get(q,()) for q in k): k.append(j)
        K.append(k); left-=set(k)
    json.dump(K,open(f'/home/claude/krampus/v2/out/{name}_k.json','w')); print(name,'pairs',len(pairs),'layers',[len(k) for k in K])
if __name__=='__main__':
    if sys.argv[1]=='layers': [layers(n) for n in sys.argv[2:]]
    else:
        for n in sys.argv[1:]: r=over(n); print(n,len(r)); print(' ; '.join(f'{c} {a}#{i}>{b}#{j}' for c,a,i,b,j in r[:60]))
