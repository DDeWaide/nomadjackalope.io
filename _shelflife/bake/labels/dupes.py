# names that two art files declare: they share one page, so each may stand only once
import re,glob,collections
D=collections.defaultdict(set)
for f in ['lib.js','generic.js']+sorted(glob.glob('art_*.js'))+['price.js','signs.js','boot.js']:
    for l in open(f):
        if l.startswith(('const ','let ')):
            d=0; cur=''; parts=[]
            for ch in l.split(' ',1)[1]:
                if ch in '([{': d+=1
                if ch in ')]}': d-=1
                if ch==',' and d==0: parts.append(cur); cur=''
                else: cur+=ch
            for q in parts+[cur]:
                m=re.match(r'\s*([A-Za-z_$][\w$]*)\s*=',q)
                if m: D[m[1]].add(f)
for k,v in D.items():
    if len(v)>1: print(k,v)
