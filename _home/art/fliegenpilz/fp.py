"""Takes the woodsman, his reindeer, the sleigh and the fly agarics out of the Fliegenpilz game, lit plainly so the page can colour them by the hour.
   python3 fp.py [PAGE]     PAGE is the folder with the game's index.html (default: ../../../fliegenpilz). Writes fp_*.png, four dots to a pixel"""
import base64, functools, http.server, json, os, pathlib, sys, threading, time
from playwright.sync_api import sync_playwright
HERE=pathlib.Path(__file__).resolve().parent; SITE=HERE.parents[2]
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=str(SITE))); threading.Thread(target=srv.serve_forever,daemon=True).start()
SETUP=r'''
window.shoot=(o)=>{ // o: what to add, w,h in final pixels, ppm pixels a unit, foot = how far the ground is from the bottom, yaw and pitch of the eye
  const T=THREE, sc=new T.Scene(), S=4, W=o.w*S, H=o.h*S, g=new T.Group(); sc.add(g); o.fill(g);
  U.uHazeR.value.set(1e5,2e5); U.uTrip.value=0; U.uSnow.value=0; U.uXmas.value=0; U.uFly.value=0; U.uBend.value.set(0,0); U.uSeen.value.z=0; U.uRim.value.setRGB(.55,.55,.6);
  sc.add(new T.HemisphereLight(0xffffff,0x8a8a92,2.1)); const d=new T.DirectionalLight(0xffffff,3.1); d.position.set(-4,7,5); sc.add(d); U.uSunD&&U.uSunD.value.copy(d.position).normalize();
  const hw=o.w/o.ppm/2, up=(o.h-o.foot)/o.ppm, dn=o.foot/o.ppm, cam=new T.OrthographicCamera(-hw,hw,up,-dn,.1,80), p=o.pitch||.16; cam.position.set(0,Math.sin(p)*30,Math.cos(p)*30); cam.rotation.x=-p;
  g.rotation.y=o.yaw||0; g.updateMatrixWorld(true);
  const rt=new T.WebGLRenderTarget(W,H,{type:T.FloatType,samples:4}); const sh=renderer.shadowMap.enabled; renderer.shadowMap.enabled=false; renderer.setRenderTarget(rt); renderer.setClearColor(0,0); renderer.autoClear=true; renderer.clear(); renderer.render(sc,cam);
  const b=new Float32Array(W*H*4); renderer.readRenderTargetPixels(rt,0,0,W,H,b); renderer.setRenderTarget(null); renderer.shadowMap.enabled=sh; rt.dispose();
  const c=document.createElement('canvas'); c.width=W; c.height=H; const x=c.getContext('2d'), im=x.createImageData(W,H), e=v=>255*Math.pow(Math.min(1,Math.max(0,v)),1/2.2);
  for(let y=0;y<H;y++)for(let i=0;i<W;i++){const s=(y*W+i)*4,t=((H-1-y)*W+i)*4,a=Math.min(1,Math.max(0,b[s+3])); for(let k=0;k<3;k++)im.data[t+k]=e(a?b[s+k]/a:0); im.data[t+3]=a*255;} x.putImageData(im,0,0); return c.toDataURL('image/png'); };
window.person=(t,pose)=>g=>{ man.t=-1; man.grow(t); man.root.position.set(0,0,0); man.root.rotation.set(0,0,0); man.n.axe.visible=!!pose.axe; man.set(pose,10,50); g.add(man.root); };
window.deer=(up,look)=>g=>{ DEER.list.forEach((d,i)=>{d.gone=i>0}); const d=DEER.list[0]; d.root.position.set(0,0,0); d.root.rotation.set(0,0,0); d.up=up; d.phase=.6; d.tackS=1; d.s=1; d.col.setScalar(1.15); for(let i=0;i<60;i++)DEER.pose(d,.05,0,{look}); DEER.sync(); DEER.to(g); };
window.sled1=g=>{ sleigh.pieces.forEach(p=>{p.visible=true;p.scale.setScalar(1)}); sleigh.sack.scale.setScalar(1); sleigh.root.position.set(0,0,0); sleigh.root.rotation.set(0,0,0); M.sleigh.color.copy(COL.sleigh); M.coat.color.copy(COL.red); g.add(sleigh.root); };
window.agaric=(k,open,s,ry)=>g=>{ const m=new THREE.Mesh(forest.heroGeo[k],M.agaric); openTo(m,open); m.rotation.set(.04,ry,-.05); m.scale.setScalar(s); g.add(m); };
'''
SHOTS={}      # name -> javascript that makes the options
for i,t in enumerate((0,.29,.56,.72,1)):
    for k,extra in enumerate(('y:0,mo:.12','y:-.02,mo:1.3,hx:-.12,lean:-.05')):
        SHOTS[f'man{i}{"ab"[k]}']=f'({{w:84,h:112,ppm:50,foot:6,yaw:-.62,fill:person({t},{{axe:{1 if i<2 else 0},rx:-.62,rf:-1.9,rz:-.12,ax:1.42,lx:.05,lz:.3,lf:-.75,{extra}}})}})'
SHOTS['deer0']='({w:124,h:150,ppm:50,foot:8,yaw:-1.12,fill:deer(1,-.35)})'
SHOTS['deer1']='({w:156,h:110,ppm:50,foot:8,yaw:-1.12,fill:deer(0,0)})'
SHOTS['sleigh']='({w:236,h:122,ppm:50,foot:16,yaw:-1.22,pitch:.2,fill:sled1})'
for n,(k,o,s,r,w,h) in dict(agaric0=(0,1,1.8,.4,150,150),agaric1=(2,1,.8,2,110,100),agaric2=(1,.8,.62,1,80,80),agaric3=(1,.2,.42,3,60,60)).items(): SHOTS[n]=f'({{w:{w},h:{h},ppm:50,foot:8,yaw:0,pitch:.12,fill:agaric({k},{o},{s},{r})}})'
if __name__=='__main__':
    page=sys.argv[1] if len(sys.argv)>1 else '/fliegenpilz/'
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox']); pg=b.new_page(viewport={'width':320,'height':240}); logs=[]; pg.on('pageerror',lambda e:logs.append(str(e)[:400])); pg.on('console',lambda m:logs.append(m.text[:300]) if m.type=='error' else None)
        pg.add_init_script('window.FPTEST=1'); pg.goto(f'http://127.0.0.1:{srv.server_port}{page}?nostats',wait_until='domcontentloaded'); pg.wait_for_function('typeof G!=="undefined"&&G.ok',timeout=240000); pg.evaluate(SETUP)
        for n,js in SHOTS.items():
            if len(sys.argv)>2 and not n.startswith(sys.argv[2]): continue
            d=pg.evaluate('(js)=>shoot((0,eval)(js))',js); (HERE/f'fp_{n}.png').write_bytes(base64.b64decode(d.split(',')[1]))
        print(len(SHOTS),'pictures',logs[:4]); b.close()
