# The leaderboard, on the built site page at its real address, against the real service running on this computer.
#   cd _api && npx wrangler dev --port 8787      then      python3 test/board.py [0|1|2]
import sys,time,json,mimetypes,pathlib,urllib.request,urllib.error
from playwright.sync_api import sync_playwright
SITE=pathlib.Path('/home/claude/nomadjackalope.io'); S='/home/claude/krampus/v2/shots/'; down=[0]; posts=[]
def route(r):
    q=r.request; u=q.url.split('?')[0].split('#')[0]
    if u.startswith('https://api.nomadjackalope.io'):
        if down[0]: return r.abort()
        a=urllib.request.Request('http://127.0.0.1:8787'+u[len('https://api.nomadjackalope.io'):],data=q.post_data_buffer if q.method=='POST' else None,method=q.method,headers={'Origin':q.headers.get('origin','')})
        try: x=urllib.request.urlopen(a,timeout=20)
        except urllib.error.HTTPError as e: x=e
        b=x.read(); posts.append((q.method,u.split('.io')[1],x.status,b[:90])); return r.fulfill(status=x.status,body=b,headers={k:v for k,v in x.headers.items() if k.lower() in('access-control-allow-origin','content-type','cache-control','vary')})
    if u.startswith('https://nomadjackalope.io'):
        f=SITE/u[len('https://nomadjackalope.io/'):]; f=f/'index.html' if f.is_dir() else f
        return r.fulfill(path=str(f),content_type=mimetypes.guess_type(f.name)[0] or 'application/octet-stream') if f.is_file() else r.fulfill(status=404,body='')
    r.abort()
def seed(n): # other people's times, straight into the local service's database
    import subprocess; q=''.join(f"INSERT OR IGNORE INTO scores (game,who,dev,t,made,run) VALUES ('krampusnacht','{w}','seed{i:04d}aa',{t},0,'seed{i}');" for i,(w,t) in enumerate([('MAX',7231),('IVY',8046),('JON',8390),('KAT',8877),('LEO',9102),('ZOE',9455),('BEN',9871),('AMY',10233),('GUS',10980),('NED',12044),('WES',13920),('ROY',15511)][:n])); print('seed',subprocess.run(['npx','wrangler','d1','execute','nomadjackalope','--local','--command',q],cwd='/home/claude/api',capture_output=True,text=True).returncode)
with sync_playwright() as p:
    for touch,w,h,dpr in [((False,1280,720,1),(True,390,844,2),(True,740,360,2))[int(i)] for i in (sys.argv[1:] or '012')]:
        b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox']); c=b.new_context(viewport={'width':w,'height':h},device_scale_factor=dpr,has_touch=touch,is_mobile=touch); pg=c.new_page(); logs=[]; pg.on('pageerror',lambda e:logs.append(str(e)[:300])); pg.on('console',lambda m:logs.append(m.text[:200]) if m.type=='error' else None); pg.route('**/*',route); pg.add_init_script('window.KNTEST=1'); hit=(lambda q:pg.tap(q)) if touch else (lambda q:pg.click(q)); vis=lambda q:pg.evaluate(f"!!document.querySelector('{q}').offsetParent||getComputedStyle(document.querySelector('{q}')).position==='fixed'&&!document.querySelector('{q}').hidden"); note=lambda:pg.evaluate("$('bNote').textContent")
        go=lambda:(pg.goto('https://nomadjackalope.io/krampusnacht/'),pg.wait_for_function('G.ready',timeout=90000),pg.evaluate("requestAnimationFrame(t=>{lastT=t;frame(t)})"),time.sleep(1.5))
        down[0]=1; go(); print('==',w,h,'server down: board button',vis('#fast'),'ready',pg.evaluate('G.ready')); down[0]=0; logs.clear(); go()
        print('title says',pg.evaluate("$('fast').textContent")); pg.screenshot(path=S+f'b_title_{w}.png'); hit('#fast'); time.sleep(.6); print('empty or not:',note(),pg.evaluate("$('bList').children.length")); 
        if not touch: pg.keyboard.press('Enter'); time.sleep(.3); print('Enter on Back closes it, night not begun:',pg.evaluate('Board.on+" "+G.mode')); hit('#fast'); pg.keyboard.press('w'); pg.keyboard.press('Escape'); print('Esc ->',pg.evaluate('Board.on+" "+G.mode'))
        else: hit('#bClose')
        hit('#start'); t0=time.time(); time.sleep(1); print('ticket',pg.evaluate('!!Board.run')); pg.evaluate("G.kids=17;G.kills=41;G.smashed=66;hud.dirty=1;for(const f of foes)f.b.root.removeFromParent();foes=[]"); hit('#bPause')
        pg.wait_for_timeout(max(0,34-(time.time()-t0))*1000); hit('#resume'); T=46.37+{1280:3,390:1.5,740:2}[w]; pg.evaluate(f"G.t={T};finish('win')"); time.sleep(4.5); print('buttons',pg.evaluate("[...$('ends').children].filter(b=>!b.hidden).map(b=>b.textContent+' '+b.className).join(' | ')"),'focus',pg.evaluate('document.activeElement.id')); pg.screenshot(path=S+f'b_end_{w}.png')
        hit('#mark'); time.sleep(.4); print('form',pg.evaluate("$('bTime').textContent"),'focus',pg.evaluate('document.activeElement.id')); pg.keyboard.type('d4'); hit('#bAdd'); time.sleep(.2); print('short ->',note()); pg.evaluate("$('bIni').value=''"); pg.keyboard.type('kkk'); print('typed',pg.evaluate("$('bIni').value"),'mode',pg.evaluate('G.mode')); pg.screenshot(path=S+f'b_form_{w}.png'); hit('#bAdd'); time.sleep(1); print('rude ->',note())
        pg.evaluate("$('bIni').value=''"); hit('#bIni'); pg.keyboard.type('dam'); down[0]=1; pg.keyboard.press('Enter'); time.sleep(.8); print('server lost ->',note()); down[0]=0; pg.keyboard.press('Enter'); time.sleep(1.2); print('added ->',note(),'| form',vis('#bForm'),'| me',pg.evaluate("(document.querySelector('#bList .me')||{}).textContent")); pg.screenshot(path=S+f'b_done_{w}.png')
        print('fits',pg.evaluate("[$('board').scrollHeight,$('board').clientHeight,document.querySelector('#bClose').getBoundingClientRect().bottom|0].join()")); hit('#bClose'); time.sleep(.3); print('after',pg.evaluate("[...$('ends').children].filter(b=>!b.hidden).map(b=>b.textContent+' '+b.className).join(' | ')"),'focus',pg.evaluate('document.activeElement.id')); hit('#fast2'); time.sleep(.5); print('look again',pg.evaluate("$('bList').children.length"),vis('#bForm')); hit('#bClose')
        hit('#again'); time.sleep(1); print('again',pg.evaluate('G.mode+" "+!!Board.run')); pg.evaluate("G.kids=3;finish('mob')"); time.sleep(5); print('lost',pg.evaluate("[...$('ends').children].filter(b=>!b.hidden).map(b=>b.textContent+' '+b.className).join(' | ')"),pg.evaluate("$('eText').textContent")); pg.screenshot(path=S+f'b_lost_{w}.png'); print('faults',pg.evaluate('G.faults||0'),'errors',[l for l in logs if 'ERR_' not in l and 'deprecated' not in l and '400' not in l]); b.close(); seed(12)
print(*posts,sep='\n')
