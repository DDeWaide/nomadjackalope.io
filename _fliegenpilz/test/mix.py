import sys; sys.argv=['x','300','400','1']
src=open('/home/claude/flieg/test/shots.py').read().replace("'--ignore-gpu-blocklist'","'--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required'")
cut=src.index("    for a in sys.argv[4:]:"); src=src[:cut]+'''
    pg.evaluate("go();quality=.3;Post.aoOn=false;Snd.start()"); time.sleep(4)
    pg.evaluate("""()=>{const c=Snd.ctx;const mk=n=>{const a=c.createAnalyser();a.fftSize=2048;n.connect(a);return a;};window.A={out:mk(Snd.out),mus:mk(Snd.duck),vox:mk(Snd.vox),fx:mk(Snd.fx),bed:mk(Snd.bed)};window.meter=async(ms,fn)=>{const b=new Float32Array(2048),r={},t0=performance.now();for(const k in A)r[k]=[0,0,0];let i=0;while(performance.now()-t0<ms){if(fn)fn(i++);for(const k in A){A[k].getFloatTimeDomainData(b);let s=0,p=0;for(const v of b){s+=v*v;p=Math.max(p,Math.abs(v));}r[k][0]+=s/2048;r[k][1]=Math.max(r[k][1],p);r[k][2]++;}await new Promise(q=>setTimeout(q,40));}const o={};for(const k in r)o[k]=[+(10*Math.log10(r[k][0]/r[k][2]+1e-9)).toFixed(1),+r[k][1].toFixed(2)];return o;};
      window.S=(o)=>Snd.tick(.04,{stage:'woods',trip:0,winter:0,fire:.5,fly:0,sled:0,rush:0,...o});}""")
    print('loaded', pg.evaluate("Object.entries(Snd.buf).map(([k,v])=>k+':'+(v?v.duration.toFixed(1):v))"))
    T=lambda n,js:print(n.ljust(34),pg.evaluate('async()=>{'+js+'}'),flush=True)
    for st in range(5):
        T('stage %d music alone'%st,"G.mush=%d;G.trip=%s;for(const q of CUES)await Snd.load(q.f);const o={trip:%s,winter:%s};await meter(4500,()=>S(o));return CUES[Snd.cur].name+' '+JSON.stringify(await meter(3500,()=>S(o)))"%(st*3,st/4,st/4,st/4))
        T('   with his voice',"let m=[],o={trip:%s,winter:%s};for(const k of ['idle','timber']){Snd.recent=[];Snd.say(k,2);m.push((await meter(1500,()=>S(o))).vox.join('/'))}const w=await meter(300,()=>S(o));return m.join('  ')+'  out '+JSON.stringify(w.out)"%(st/4,st/4))
    T('loop join',"const o={trip:1,winter:1};Snd.nextT=Snd.ctx.currentTime+1.2;const nt=Snd.nextT,g=[];for(let i=0;i<8;i++){g.push((await meter(300,()=>S(o))).mus[0])}return 'planned '+nt.toFixed(3)+' began '+Snd.began.toFixed(3)+' levels '+g.join(' ')+' voices '+Snd.voices.length")
    T('bells in the chord?',"const o={trip:1,winter:1};let bad=0,n=0;const B=Snd.bell;Snd.bell=function(k,q){const q_=CUES[this.cur],at=(this.ctx.currentTime+((q&&q.delay)||0)-this.began)%q_.end;let c=q_.ch[0][1];for(const [t,p] of q_.ch)if(t<=at+.03)c=p;n++;if(!c.includes((k+2)%12))bad++;return B.call(this,k,q)};for(let i=0;i<40;i++){await meter(120,()=>S(o));Snd.play('chime')}Snd.bell=B;return n+' notes, '+bad+' outside the chord'")
    T('flight',"G.mode='fly';await meter(5000,()=>S({stage:'fly',fly:1,trip:1,winter:1,fire:0}));Snd.say('off',2);return CUES[Snd.cur].name+' '+JSON.stringify(await meter(3500,i=>{S({stage:'fly',fly:1,trip:1,winter:1,fire:0});if(i%25==0)Snd.play('chime')}))")
    T('the end',"G.mode='end';await meter(4000,()=>S({stage:'end',fly:1,trip:1,winter:1,fire:0}));return CUES[Snd.cur].name+' '+JSON.stringify(await meter(3000,()=>S({stage:'end',fly:1,trip:1,winter:1,fire:0})))")
    T('sneaking',"G.mode='play';G.mush=0;const o={sneak:1};await meter(5000,()=>S(o));return CUES[Snd.cur].name+' '+JSON.stringify(await meter(2500,()=>S(o)))")
    print([l for l in logs if 'rror' in l][:5]); b.close()
'''
exec(src)