import sys; sys.path.insert(0,'/home/claude/krampus/v2/test')
from kn import *
with sync_playwright() as p:
    b,pg,logs=open_page(p,300,400,True)
    print(pg.evaluate("""()=>{ G.room=null; const n=NAV.get(null); return village.houses.map(h=>{ let best=99,bx,bz; for(let k=0;k<n.open.length;k++)if(n.open[k]){const x=n.x0+(k%n.nx)*CELL,z=n.z0+(k/n.nx|0)*CELL,d=Math.hypot(x-h.at[0],z-h.at[1]);if(d<best){best=d;bx=x;bz=z}} const o={x:h.at[0]+h.out[0]*.7,z:h.at[1]+h.out[1]*.7}; const hits=village.col.filter(c=>c.t==='c'&&Math.hypot(c.x-h.at[0],c.z-h.at[1])<c.r+.9).map(c=>[c.x.toFixed(1),c.z.toFixed(1),c.r]); return h.name+' at '+h.at.map(v=>v.toFixed(1))+' nearest walkable '+best.toFixed(2)+' ('+bx.toFixed(1)+','+bz.toFixed(1)+') exit open '+openAt(o.x,o.z)+' near '+JSON.stringify(hits); }).join('\\n'); }""")); b.close()
