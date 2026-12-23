import sys; sys.path.insert(0,'/home/claude/krampus/v2/test')
from kn import *
with sync_playwright() as p:
    b,pg,logs=open_page(p,300,400,True); pg.add_script_tag(path=ROOT+'/v2/test/trap.js'); pg.set_default_timeout(280000); pg.evaluate("begin0()")
    for dt in (1/60,.05): print('dt',round(dt,3)); print(pg.evaluate(f"trapTest({dt},120)"))
    [print(l) for l in logs if 'GL Driver' not in l and 'deprecated' not in l]; b.close()
