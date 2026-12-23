# Which picture patches are needed of things that stand behind other breakable things.  python boxes.py NAME PX [limit]
import json, numpy as np, sys, math, cv2, glob, os
OUT='/home/claude/krampus/v2/out/'
def run(name,PX,rect,room):
    J=json.load(open(OUT+name+'_things.json')); T=J['things']; cp,sp=math.cos(.7),math.sin(.7); px=14; W=int((rect[1]-rect[0])*px); H=int((rect[3]-rect[2])*px); M=[]
    for P in J['pts']:
        P=np.array(P); u=P[:,0]; v=P[:,1]*cp-P[:,2]*sp; d=P[:,1]*sp+P[:,2]*cp; x=((u-rect[0])*px).astype(int); y=((rect[3]-v)*px).astype(int); ok=(x>=0)&(x<W)&(y>=0)&(y<H); D=np.full((H,W),-99.,np.float32); np.maximum.at(D,(y[ok],x[ok]),d[ok]); m=(D>-90).astype(np.uint8); m=cv2.morphologyEx(cv2.dilate(m,np.ones((3,3))),cv2.MORPH_CLOSE,np.ones((5,5))); M.append((m>0,cv2.dilate(D,np.ones((9,9)))))
    pairs=[]
    for j in range(len(T)):
        n=M[j][0].sum()
        if n==0: continue
        for i in range(len(T)):
            if i==j: continue
            b=M[i][0]&M[j][0]&(M[i][1]>M[j][1]+.05); c=int(b.sum())
            if c>=10 and c/n>.01: ys,xs=np.nonzero(b); pairs.append(dict(i=i,j=j,c=round(c/n,3),n=c,box=[int(xs.min()),int(ys.min()),int(xs.max())+1,int(ys.max())+1]))
    pairs.sort(key=lambda p:-p['c']*p['n']**.5); lim=250-len(T); pairs=pairs[:lim]; cov=sorted(set(p['j'] for p in pairs)); front={j:set(p['i'] for p in pairs if p['j']==j) for j in cov}; allf={j:set(p['i'] for p in pairs if p['j']==j) for j in cov}
    left=set(cov); K=[]
    while left:
        k=[]
        for j in sorted(left,key=lambda j:-len(front[j])):
            if not (front[j]&set(k)) and not any(j in front.get(q,()) for q in k): k.append(j)
        K.append(k); left-=set(k)
    L=[]; f=PX/px; pw=round((rect[1]-rect[0])*PX); ph=round((rect[3]-rect[2])*PX); ar=0
    for k in K:
        b=[]
        for j in k:
            q=[p['box'] for p in pairs if p['j']==j]; x0=min(a[0] for a in q); y0=min(a[1] for a in q); x1=max(a[2] for a in q); y1=max(a[3] for a in q); x0=max(0,int(x0*f)-12); y0=max(0,int(y0*f)-12); x1=min(pw,int(x1*f)+12); y1=min(ph,int(y1*f)+12); b.append(dict(j=j,box=[x0,y0,x1,y1])); ar+=(x1-x0)*(y1-y0)
        L.append(b)
    json.dump(dict(pairs=pairs,layers=L,w=pw,h=ph),open(OUT+name+'_box.json','w')); json.dump(K,open(OUT+name+'_k.json','w')); print(name,'things',len(T),'pairs',len(pairs),'layers',[len(k) for k in K],'Mpx',round(ar/1e6,2),sorted([(round((b['box'][2]-b['box'][0])*(b['box'][3]-b['box'][1])/1e3),T[b['j']]['k']) for l in L for b in l],reverse=True)[:8])
if __name__=='__main__':
    run('villageb',54,[-26,26,-13.5,19.5],False)
    for i in range(8): run(f'roomb{i}',88,[-12,12,-6.7,8.3],True)
