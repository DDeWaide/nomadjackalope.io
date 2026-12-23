import sys; sys.path.insert(0,'/home/claude/krampus/v2/test')
from kn import *
with sync_playwright() as p:
    b,pg,logs=open_page(p,400,300)
    pg.add_script_tag(path='/home/claude/krampus/v2/test/bot.js'); pg.set_default_timeout(280000)
    print(pg.evaluate("begin0(); JSON.stringify(reachTest())"))
    for sk in [float(x) for x in sys.argv[1:]]:
        t=time.time(); print(sk, pg.evaluate(f"playNight({sk})"), round(time.time()-t,1),'s')
        pg.evaluate("G.mode='title'")
    [print(l) for l in logs if 'ReadPixels' not in l and 'deprecated' not in l]
    b.close()
