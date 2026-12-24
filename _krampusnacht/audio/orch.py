# A small orchestra: plays notes with real recordings (VSCO 2 Community Edition, CC0) and a few FluidR3 GM sounds (CC BY 3.0).
import json,subprocess,re,numpy as np
from scipy.signal import fftconvolve,butter,sosfilt
SR=44100; V='/home/claude/sgossner/vsco-2-ce/'; BANK=json.load(open('bank.json')); NM={'C':0,'D':2,'E':4,'F':5,'G':7,'A':9,'B':11}; rng=np.random.default_rng(1763)
OFF={k:12 for k in('vln','vlnS','vlnP','vla','vlaS','vc','vcS','vcP','cb','cbP','horn','tpt','tptS','tbn','tbnS','fl','ob','cl','glock')}
S={}
for r in BANK:
    if r['name'] is None: continue
    p=r['name']+OFF.get(r['k'],0); p2=r['pitch']; p=p2 if p2 is not None and abs(p2-p)<.45 else p; S.setdefault(r['k'],[]).append(dict(r,p=p))
_c={}
def rd(f,ss=0):
    if f not in _c: x=subprocess.run(['ffmpeg','-v','error','-i',f,'-f','f32le','-ac','2','-ar',str(SR),'-'],capture_output=True).stdout; _c[f]=np.frombuffer(x,np.float32).reshape(-1,2)
    return _c[f]
def midi(s): m=re.match(r'([A-G])([#b]*)(-?\d)',s); return NM[m[1]]+m[2].count('#')-m[2].count('b')+12*(int(m[3])+1)
def seq(s):
    o=[]; t=0
    for w in s.split(): p,d=w.split(':'); d=float(d); p=='r' or o.append((t,midi(p),d)); t+=d
    return o
def shift(x,r): # play a recording faster or slower, with a smooth curve between samples
    n=int(len(x)/r)-4
    if n<8: return x
    t=np.arange(n)*r+1; i=t.astype(int); f=(t-i)[:,None].astype(np.float32); i=np.minimum(i,len(x)-3); a,b,c,d=x[i-1],x[i],x[i+1],x[i+2]; return b+.5*f*(c-a+f*(2*a-5*b+4*c-d+f*(3*(b-c)+d-a)))
# attack: how early a slow-speaking instrument is started, seconds; rel: how it lets go
KIT={'vln':(.07,.28),'vla':(.07,.3),'vc':(.07,.3),'cb':(.06,.3),'horn':(.05,.25),'tpt':(.03,.18),'tbn':(.04,.2),'fl':(.04,.18),'ob':(.03,.16),'cl':(.04,.18),'choir_aahs':(.05,.4),'voice_oohs':(.06,.45),'church_organ':(.02,.3)}
RING={'harp','glock','music_box','celesta','tubular_bells','vlnP','vcP','cbP','vlnS','vlaS','vcS','tptS','tbnS'}
class Mix:
    def __init__(s,sec): s.n=int((sec+5)*SR); s.dry=np.zeros((s.n,2),np.float32); s.wet=np.zeros((s.n,2),np.float32)
    def put(s,x,t,g,pan,wet):
        i=int(t*SR); 
        if i<0: x=x[-i:]; i=0
        x=x[:max(0,s.n-i)]; l=np.cos((pan+1)*np.pi/4)*1.414; r=np.sin((pan+1)*np.pi/4)*1.414; y=x*np.array([l,r],np.float32)*g; s.dry[i:i+len(y)]+=y; s.wet[i:i+len(y)]+=y*wet
    def note(s,k,t,p,d,v=.6,pan=0.,wet=.35,g=1.,hum=.007):
        c=S[k]; b=min(abs(q['p']-p) for q in c); near=[q for q in c if abs(q['p']-p)<=b+1.1]; vs=sorted(set(q['v'] for q in near)); w=vs[min(len(vs)-1,int(v*len(vs)))]; near=[q for q in near if q['v']==w]; m=min(abs(q['p']-p) for q in near); near=[q for q in near if abs(q['p']-p)<=m+.6]; q=near[rng.integers(len(near))]; lead,rel=KIT.get(k,(.004,.12)); x=rd(q['f'])[q['on']:]; r=2**((p-q['p'])/12); ring=k in RING; need=int(((d if not ring else max(d,{'harp':2.2,'glock':2.4,'music_box':2.6,'celesta':1.8,'tubular_bells':3.,'vlnP':.7,'vcP':.9,'cbP':1.2}.get(k,.8)))+lead+rel)*SR*r)+8; x=shift(x[:need],r); n=len(x); e=np.ones(n,np.float32); a=int((.012 if not ring else .001)*SR); e[:a]=np.linspace(0,1,a); z=min(n,int(rel*SR)); e[-z:]*=np.linspace(1,0,z)**1.5
        s.put(x*e[:,None],t-lead+rng.normal(0,hum),g*(.055*(.35+v*1.0))/max(q['rms'],1e-4),pan,wet)
    def hit(s,f,t,g=1.,pan=0.,wet=.3,p=0.,d=9.,skip=0.,lvl=None):
        x=rd(f if f.startswith('/') else V+f); e=np.abs(x).max(1); pk=e.max(); on=max(0,int(np.argmax(e>pk*.05))-60)+int(skip*SR); x=x[on:on+int(d*SR*1.3)]; x=shift(x,2**(p/12)) if p else x; x=x[:int(d*SR)].copy(); z=min(len(x),int(.25*SR)); x[-z:]*=np.linspace(1,0,z)[:,None]; s.put(x/pk*(lvl or .3),t+rng.normal(0,.004),g,pan,wet)
    def out(s,sec,rt=2.1,bright=.42):
        n=int(rt*1.3*SR); t=np.arange(n)/SR; ir=[]
        for c in (0,1):
            w=np.random.default_rng(50+c).standard_normal(n).astype(np.float32); lo=sosfilt(butter(2,900,'low',fs=SR,output='sos'),w)*np.exp(-6.9*t/rt)*1.7; hi=sosfilt(butter(2,[900,6500],'band',fs=SR,output='sos'),w)*np.exp(-6.9*t/(rt*.62))*bright*1.6; y=lo+hi; y[:int(.018*SR)]=0
            for k in range(7): j=int((.012+.011*k+.004*((k*7+c*3)%5))*SR); y[j]+=(.9-.1*k)*(1 if (k+c)%2 else -1)*6
            ir.append(y/np.sqrt((y**2).sum()))
        w=np.stack([fftconvolve(s.wet[:,c],ir[c])[:s.n] for c in (0,1)],1); return (s.dry+w.astype(np.float32)*1.25)
# ---- chords
Q={'':(0,4,7),'m':(0,3,7),'7':(0,4,7,10),'m7':(0,3,7,10),'maj7':(0,4,7,11),'sus':(0,5,7)}
def chord(c): c,_,b=c.partition('/'); m=re.match(r'([A-G][#b]?)(.*)',c); r=(NM[m[1][0]]+(1 if '#' in m[1] else -1 if 'b' in m[1] else 0))%12; b=((NM[b[0]]+(1 if '#' in b else -1 if b.endswith('b') and len(b)>1 else 0))%12) if b else r; return r,[(r+i)%12 for i in Q[m[2]]],b
def chords(s): # "F:3 Gm:1" -> [(beat, beats, root, tones, bass)]
    o=[]; t=0
    for w in s.split(): c,d=w.rsplit(':',1); d=float(d); r,T,b=chord(c); o.append((t,d,r,T,b)); t+=d
    return o
def lead(ch,lo,hi,n,start=None): # n inner voices that move as little as they can
    import itertools
    prev=start; out=[]
    for t,d,r,T,b in ch:
        cand=[p for p in range(lo,hi+1) if p%12 in T]; best=None
        for c in itertools.combinations(cand,n):
            if any(y-x<3 or y-x>12 for x,y in zip(c,c[1:])): continue
            miss=len(set(T[:3])-{p%12 for p in c}|({T[3]} - {p%12 for p in c} if len(T)>3 else set())); mv=sum(abs(x-y) for x,y in zip(c,prev)) if prev else abs(np.mean(c)-(lo+hi)/2)*n; k=mv+miss*2.5
            if best is None or k<best[0]: best=(k,c)
        prev=best[1]; out.append((t,d,prev))
    return out
def near(pc,mid): p=pc+12*round((mid-pc)/12); return int(p)
