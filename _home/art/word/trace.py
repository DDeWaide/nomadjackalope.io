"""Outline of a bitmap as squared-off paths."""
import numpy as np
def contours(a):
    h,w=a.shape; A=np.pad(a,1); E={}
    def add(p,q): E.setdefault(p,[]).append(q)
    for y in range(h):
        for x in range(w):
            if not a[y,x]: continue
            if not A[y,x+1]: add((x,y),(x+1,y))
            if not A[y+1,x+2]: add((x+1,y),(x+1,y+1))
            if not A[y+2,x+1]: add((x+1,y+1),(x,y+1))
            if not A[y+1,x]: add((x,y+1),(x,y))
    out=[]
    while E:
        s=next(iter(E)); p=s; d=None; c=[]
        while True:
            o=E[p]
            if len(o)>1 and d is not None:
                r=(-d[1],d[0]); q=next((q for q in o if (q[0]-p[0],q[1]-p[1])==r),o[0])
            else: q=o[0]
            o.remove(q); 
            if not o: del E[p]
            nd=(q[0]-p[0],q[1]-p[1])
            if nd!=d: c.append(p)
            d=nd; p=q
            if p==s and (p not in E or True): break
        if len(c)>2:
            # drop a start point that lies on a straight run
            a0,b0,c0=c[-1],c[0],c[1]
            if (b0[0]-a0[0])*(c0[1]-b0[1])==(b0[1]-a0[1])*(c0[0]-b0[0]): c=c[1:]
        out.append(c)
    return out
