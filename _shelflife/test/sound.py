"""Plays the sound owner's file in Chrome and listens to what comes out.   python3 _shelflife/test/sound.py [folder for wav files]"""
import functools, http.server, json, pathlib, sys, threading, wave
import numpy as np
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parents[2]; WAV = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else None
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(H, directory=str(ROOT / 'shelflife'))); threading.Thread(target=srv.serve_forever, daemon=True).start(); base = f'http://127.0.0.1:{srv.server_port}/'
code = '\n'.join((ROOT / '_shelflife/src' / f).read_text() for f in ('05_base.js', '12_catalog.js', '15_layout.js', '60_sound.js'))
page_html = '<!doctype html><title>sound</title><button id=b>go</button><script>window.long=[];new PerformanceObserver(l=>{for(const e of l.getEntries())long.push(Math.round(e.duration))}).observe({entryTypes:["longtask"]});(()=>{' + code.replace('</script', '<\\/script') + '\nwindow.SL=SL;window.LAY=LAY;SL.load0=SL.SOUND.load().catch(e=>SL.fault(e));document.getElementById("b").onclick=()=>SL.SOUND.unlock();})();</script>'
TAP = '''window.tap=()=>{const S=SL.SOUND,c=S.ctx,p=c.createScriptProcessor(4096,2,2);window.rec=null;p.onaudioprocess=e=>{if(rec)rec.push([e.inputBuffer.getChannelData(0).slice(),e.inputBuffer.getChannelData(1).slice()])};S.out.connect(p);p.connect(c.destination);window.keepP=p;};
window.hear=async(ms,f)=>{rec=[];if(f)f();await new Promise(o=>setTimeout(o,ms));const R=rec;rec=null;const out=[];for(const k of [0,1]){const a=new Int16Array(R.length*4096);R.forEach((b,i)=>{for(let j=0;j<4096;j++)a[i*4096+j]=Math.max(-32768,Math.min(32767,b[k][j]*32767))});let s='';const u=new Uint8Array(a.buffer);for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));out.push(btoa(s))}return out;};
window.head=(x,y,z,a=0)=>{const c=Math.cos(a),s=Math.sin(a);SL.SOUND.listener([c,0,-s,0, 0,1,0,0, s,0,c,0, x,y,z,1])};'''
import base64
bad = []; dB = lambda v: 20 * np.log10(v + 1e-9); rms = lambda x: dB(np.sqrt((x ** 2).mean()))
def top(x, sr=48000): n = int(.05 * sr); e = np.convolve((x ** 2).mean(1), np.ones(n) / n, 'same'); return dB(np.sqrt(e.max()))
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--mute-audio']); pg = br.new_page(); log = []; pg.on('console', lambda m: log.append(m.text)); pg.on('pageerror', lambda e: log.append('ERROR ' + str(e))); pg.route(base + 't.html', lambda r: r.fulfill(body=page_html, content_type='text/html')); pg.goto(base + 't.html')
    pg.evaluate('()=>SL.load0'); print('ready after', round(pg.evaluate('performance.now()')), 'ms'); pg.wait_for_function('SL.SOUND.all', timeout=60000); print('all unpacked after', round(pg.evaluate('performance.now()')), 'ms; longest hold-ups of the page:', pg.evaluate('long.sort((a,b)=>b-a).slice(0,5)')); pg.click('#b'); pg.wait_for_timeout(300); print('context', pg.evaluate('SL.SOUND.ctx.state+" "+SL.SOUND.ctx.sampleRate')); sr = pg.evaluate('SL.SOUND.ctx.sampleRate'); pg.evaluate(TAP + ';0'); pg.evaluate('tap()')
    def hear(ms, js='null', name=None):
        a = pg.evaluate(f'()=>hear({ms},()=>{{{js}}})'); x = np.stack([np.frombuffer(base64.b64decode(q), np.int16) / 32767 for q in a], 1)
        if WAV and name: WAV.mkdir(exist_ok=True); w = wave.open(str(WAV / (name + '.wav')), 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(int(sr)); w.writeframes((x * 32767).astype(np.int16).tobytes()); w.close()
        return x
    pg.evaluate('head(0,1.6,0)'); ids = pg.evaluate('SL.SOUND.list.ids'); P = lambda id, x, y, z, more='': f"SL.SOUND.play('{id}',{{x:{x},y:{y},z:{z}{more}}})"
    print('silence', round(rms(hear(400)), 1)); T = {}
    for id, e in ids.items():
        if id.startswith('m:') or id.startswith('bed') or e['f'] == 'touch': continue
        n = min(4000 if 'loop' in e else 1500, int((max(q[1] for q in e['v']) if 'v' in e else 4 if id in ('snore', 'alarm', 'heart') else 1) * 1000) + 250); x = hear(n, f"window.h={P(id, .3, 1.4, -1.2, ',loop:true' if 'loop' in e else '')}"); pg.evaluate('h.stop(.02)'); T[id] = top(x, sr)
        if T[id] < -52: bad.append(f'{id} cannot be heard ({T[id]:.0f} dB)')
        if np.abs(x).max() > 1.: bad.append(f'{id} too loud')
        pg.wait_for_timeout(90)
    print('as heard from an arm away, dB:', ', '.join(f'{k} {v:.0f}' for k, v in sorted(T.items(), key=lambda q: -q[1])))
    pg.evaluate("SL.SOUND.room('front')"); pg.wait_for_timeout(900); r = {}
    for nm, x, z in (('right', 2, 0), ('left', -2, 0), ('front', 0, -2), ('back', 0, 2), ('far', 0, -20)): y = hear(1500, P('hammer', x, 1.5, z)); r[nm] = (rms(y[:, 0]), rms(y[:, 1]), top(y, sr)); pg.wait_for_timeout(500)
    print('where it is (left, right, peak):', {k: tuple(round(q, 1) for q in v) for k, v in r.items()}); r['right'][1] > r['right'][0] + 2 or bad.append('right is not right'); r['left'][0] > r['left'][1] + 2 or bad.append('left is not left'); r['far'][2] < r['front'][2] - 8 or bad.append('distance does not count')
    for room in ('front', 'garden', 'toiletA', 'office'): pg.evaluate(f"SL.SOUND.room('{room}')"); pg.wait_for_timeout(1500); y = hear(2300, P('hammer', 1.5, 1.2, -2), 'room_' + room); n = int(sr * .05); e = np.sqrt(np.convolve((y ** 2).mean(1), np.ones(n) / n, 'same')); k = int(e.argmax()); d = [round(float(dB(e[min(len(e) - 1, k + int(sr * q))] / e[k])), 1) for q in (.1, .3, .6, 1., 1.4)]; print(f'  {room}: the hall .1 .3 .6 1.0 1.4 s after a blow', d)
    x = hear(2600, "SL.SOUND.room('middle');let k=0;const M=['tin','glass','plastic','card','metal','wood'];const t=setInterval(()=>{for(let i=0;i<12;i++)SL.SOUND.play('hit:'+M[k++%6],{x:Math.random()*6-3,y:.3,z:Math.random()*6-3,vol:Math.random()})},16);setTimeout(()=>clearInterval(t),1800)", 'collapse'); print('a shelf comes down: peak', round(np.abs(x).max(), 2), 'level', round(top(x, sr), 1), pg.evaluate('JSON.stringify(SL.SOUND.stats)+" voices "+SL.SOUND.voices.length')); pg.wait_for_timeout(600)
    guess = 'cartroll glassbreak join:tin drop:soft hit:sponge can_open can-open Match toilet eat step:tile open:can pour:water fire boil radio crunch pick:foil put:ceramic break:glass smoke tie wear repair unlock sound:nothing flush cut:card saw:wood zzz bird break cat chain click cloth crack crank crunch drip extinguisher glass grille hiss ignite knock match plane pluck power rat sizzle snap soil splash sprinkler sprout squirt tin wash water wind wood whistle boil creak thud alarm found glass:step break:ceramic break:screen break:jug break:soft pour:sand pour:rice pour:water spill sweep'.split(); print('names:', pg.evaluate('g=>g.map(k=>k+" -> "+SL.SOUND.name(k)).join(", ")', guess))
    pg.evaluate("window.q=SL.SOUND.play('sizzle',{x:1,y:1,z:1,secs:1})"); pg.wait_for_timeout(600); pg.evaluate('head(0,1.6,0)'); alive = pg.evaluate('!q.done'); [(pg.evaluate('head(0,1.6,0)'), pg.wait_for_timeout(400)) for _ in range(10)]; print('a loop asked for once: runs', alive, 'ends', pg.evaluate('q.done')); pg.evaluate('q.done') or bad.append('a loop asked for once does not end')
    mats = pg.evaluate("()=>{const o={};for(const p of SL.CATL)(o[SL.SOUND.mat(p.id)]=o[SL.SOUND.mat(p.id)]||[]).push(p.id);return o}"); [print('  ', k, len(v), ' '.join(v)) for k, v in mats.items()]
    for nm, o, ms in (('quiet_day', dict(hour=11, rain=0, wind=.2, smell=0, dread=0), 9000), ('storm_night', dict(hour=23, rain=.95, wind=.8, smell=0, dread=0), 12000), ('rot', dict(hour=15, rain=.25, wind=.3, smell=.9, dread=0), 7000), ('dying', dict(hour=2, rain=0, wind=.5, smell=.3, dread=.95), 14000)):
        pg.evaluate("o=>{SL.SOUND.room('grocery');clearInterval(window.amb);window.amb=setInterval(()=>{head(0,1.6,0);SL.SOUND.ambience(o)},400)}", o); pg.wait_for_timeout(5000); x = hear(ms, 'null', nm); print(f'{nm}: level {rms(x):.1f}, peak {dB(np.abs(x).max()):.1f};', 'playing', pg.evaluate("SL.SOUND.voices.map(h=>h.id+' '+h.v.toFixed(2)).join(', ')"))
    pg.evaluate('SL.SOUND.sleep(true)'); pg.wait_for_timeout(5000); x = hear(3000, 'null', 'asleep'); print('asleep', round(rms(x), 1)); pg.evaluate('SL.SOUND.sleep(false);SL.SOUND.music(false)'); pg.wait_for_timeout(2500); print('memory', pg.evaluate('Math.round(performance.memory.usedJSHeapSize/1e6)'), 'MB script; missing', pg.evaluate('[...SL.SOUND.missing]'), '; faults', pg.evaluate('SL.faults'), '; log', [l for l in log if 'favicon' not in l][:6], '; hold-ups', pg.evaluate('long.sort((a,b)=>b-a).slice(0,5)'))
    pg.evaluate("clearInterval(amb);SL.SOUND.hush(true)"); pg.wait_for_timeout(300); print('hushed:', pg.evaluate('SL.SOUND.ctx.state')); bad += pg.evaluate('SL.faults') + [l for l in log if l.startswith('ERROR')]; br.close()
print('\n'.join(bad) or 'nothing wrong'); sys.exit(1 if bad else 0)
