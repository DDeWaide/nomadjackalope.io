import base64, time, sys
from playwright.sync_api import sync_playwright
JS=r'''
(o)=>{ const T=THREE, K=new Krampus(); const sc=new T.Scene();
 const set=(g,v)=>g.rotation.set(v[0],v[1],v[2]);
 K.root.traverse(m=>{ if(m.isMesh){ const g=m.geometry, bright=m.material&&m.material===M.glow; m.material=bright?new T.MeshBasicMaterial({color:0xffc24a}):new T.MeshStandardMaterial({vertexColors:!!g.attributes.color,roughness:.85,side:T.DoubleSide}); } });
 K.ghosts.forEach(g=>g.parent&&g.parent.remove(g));
 const p=o.pose; set(K.chest,p.c); set(K.head,p.h); K.arm&&0;
 const arms=[]; K.chest.children.forEach(c=>{ if(c.fore) arms.push(c)}); const [aL,aR]=arms; if(aL){ set(aL,p.l); aL.fore.rotation.x=p.l[3]; } if(aR){ set(aR,p.r); aR.fore.rotation.x=p.r[3]; }
 K.jaw.rotation.x=p.j; K.root.rotation.y=o.yaw; sc.add(K.root);
 if(o.k){ sc.add(new T.HemisphereLight(0xffffff,0x777777,4.2)); const d=new T.DirectionalLight(0xffffff,7); d.position.set(-3,6,-1); sc.add(d);} else { const f=new T.DirectionalLight(0xff9a3a,5.5); f.position.set(-5,1.2,3); sc.add(f); } K.root.traverse(m=>{ if(m.isMesh&&m.material.isMeshBasicMaterial&&o.k) m.material=new T.MeshBasicMaterial({color:0x201004}); });
 const H=4.6,W=o.w/o.h*H, cam=new T.OrthographicCamera(-W/2,W/2,H*.93,-H*.07,.1,60); cam.position.set(0,Math.sin(.28)*20,Math.cos(.28)*20); cam.rotation.x=-.28; 
 const rt=new T.WebGLRenderTarget(o.w,o.h); renderer.setRenderTarget(rt); const ca=renderer.autoClear; renderer.autoClear=true; renderer.setClearColor(0,0); renderer.shadowMap.enabled=false; renderer.render(sc,cam);
 const b=new Uint8Array(o.w*o.h*4); renderer.readRenderTargetPixels(rt,0,0,o.w,o.h,b); renderer.setRenderTarget(null);
 const c=document.createElement('canvas'); c.width=o.w; c.height=o.h; const x=c.getContext('2d'), im=x.createImageData(o.w,o.h); for(let y=0;y<o.h;y++) for(let i=0;i<o.w*4;i++) im.data[(o.h-1-y)*o.w*4+i]=b[y*o.w*4+i]; x.putImageData(im,0,0); return c.toDataURL('image/png'); }
'''
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox'])
    pg=b.new_page(viewport={'width':640,'height':400}); logs=[]
    pg.on('pageerror',lambda e:logs.append(str(e)[:300])); pg.goto('http://127.0.0.1:8200/krampusnacht/?nostats'); t=time.time()
    while time.time()-t<240:
        try:
            if pg.evaluate('typeof G!=="undefined" && !!G.ready') or pg.evaluate('document.getElementById("load").hidden'): break
        except Exception as e: pass
        time.sleep(.5)
    print('boot',round(time.time()-t,1),logs[:3])
    P=dict(c=[.3,0,0],h=[-.3,0,0],l=[-1.9,0,.75,-1.0],r=[-.35,0,-.35,-.8],j=.35)
    for k,n in ((1,'krampus_K'),(0,'krampus_L')):
        d=pg.evaluate(JS,dict(w=640,h=736,yaw=-1.15,pose=P,k=k)); open(n+'.png','wb').write(base64.b64decode(d.split(',')[1]))
    print(logs[:5]); b.close()
