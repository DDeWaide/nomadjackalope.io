import sys; sys.path.insert(0,'/home/claude/krampus/v2/test')
from shots import *
# look.py name w h dpr touch js
with sync_playwright() as p:
    n,w,h,dpr,touch,js=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),float(sys.argv[4]),sys.argv[5]=='1',sys.argv[6]
    b,pg,logs=open_page(p,w,h,touch,dpr); snap(pg,n,js); print(pg.evaluate("JSON.stringify([Post.w,Post.h,foes.length])")); 
    if len(sys.argv)>7: pg.evaluate(sys.argv[7]); pg.screenshot(path=S+n+'_ui.png')
    [print(l) for l in logs if 'GL Driver' not in l and 'deprecated' not in l][:20]; b.close()
