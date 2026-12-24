"""A small orchestra: plays notes with real recorded instruments in a made-up concert hall."""
import json, glob, os, numpy as np, soundfile as sf, soxr, functools, collections
SR=44100; HERE=os.path.dirname(os.path.abspath(__file__))+'/'; V='/home/claude/lib_audio/vsco/'
B=collections.defaultdict(list)
for r in json.load(open(HERE+'bank.json')):
    n=r['named']; h=r['heard']
    if r['i'] in('harp','tb'): n-=12
    if n is None: root=h
    elif abs(h-n)<(1.2 if r['dur']>3.5 and r['i'] not in('harp','tb') else .3): root=h
    else: root=n
    r['root']=root; B[r['i']].append(r)
# seat: (pan -1..1, level, distance 0..1 = how much hall)
SEAT={'vln':(-.5,1,.5),'vlnq':(-.45,.9,.55),'vlnS':(-.5,.9,.45),'vlnP':(-.5,1,.45),'vla':(.2,.9,.5),'vlaS':(.22,.8,.45),'vlaP':(.22,.9,.45),'vc':(.45,1,.5),'vcq':(.42,.9,.5),'vcS':(.45,.9,.45),'vcP':(.45,1,.45),'cb':(.55,.9,.4),'cbP':(.5,1,.4),'harp':(-.62,.95,.5),
'horn':(-.28,.85,.85),'hornf':(-.28,.95,.8),'hornS':(-.28,.85,.8),'tpt':(.18,.8,.7),'tptS':(.18,.8,.65),'tbn':(.36,.8,.7),'tbnS':(.36,.8,.65),'tuba':(.5,.9,.6),'tubaS':(.5,.95,.55),'fl':(-.12,.8,.6),'flS':(-.12,.75,.55),'ob':(.08,.7,.6),'cl':(-.08,.8,.6),'clS':(-.08,.75,.55),'bn':(.14,.8,.6),'bnS':(.14,.8,.55),'pic':(-.15,.4,.6),
'glock':(-.38,.42,.7),'tb':(.62,.5,.9),'organ':(0,.55,.9),'pedal':(0,.7,.8),'celesta':(-.3,.75,.6),'music_box':(-.18,.7,.55),'choir_aahs':(0,.8,.95)}
PLUCK={'vlnP','vlaP','vcP','cbP','harp','glock','tb','celesta','music_box'}; SHORT={'vlnS','vlaS','vcS','hornS','tptS','tbnS','tubaS','flS','clS','bnS'}
REL={'horn':.28,'hornf':.25,'organ':.35,'pedal':.35,'choir_aahs':.5,'vln':.24,'vlnq':.3,'vla':.26,'vc':.28,'vcq':.3,'cb':.3}
@functools.lru_cache(None)
def raw(f): 
    y,sr=sf.read(f,always_2d=True,dtype='float32'); 
    if y.shape[1]==1: y=np.repeat(y,2,1)
    return y if sr==SR else soxr.resample(y,sr,SR,'HQ')
@functools.lru_cache(3000)
def pitched(i,j,cents):
    r=B[i][j]; y=raw(r['f'])[max(0,r['on']-90):]; k=2**(cents/1200); y=soxr.resample(y,SR*k,SR,'HQ') if abs(k-1)>1e-4 else y
    return y[:int(16*SR)]/max(r['lv'],1e-4)*.1, r['sp']/k/SR
class Orch:
    def __init__(s,secs,seed=1): s.n=int((secs+5)*SR); s.d=np.zeros((s.n,2),np.float32); s.w=np.zeros((s.n,2),np.float32); s.r=np.random.default_rng(seed); s.rr=collections.Counter(); s.log=[]
    def put(s,y,t,pan,g,hall):
        a=int(t*SR); 
        if a<0: y=y[-a:]; a=0
        y=y[:s.n-a]; th=(pan+1)*np.pi/4; m=y.mean(1,keepdims=True); st=(y*.6+m*.4)*np.array([np.cos(th),np.sin(th)],np.float32)*1.414*g; s.d[a:a+len(y)]+=st*(1-.35*hall); s.w[a:a+len(y)]+=st*hall
    def note(s,i,m,t,d,v=.7,loose=1):
        L=B[i]; near=sorted(range(len(L)),key=lambda j:abs(L[j]['root']-m)); b=abs(L[near[0]]['root']-m); C=[j for j in near if abs(L[j]['root']-m)<=b+1.1]
        if abs(L[near[0]]['root']-m)>9: return
        same=[j for j in C if round(L[j]['root'])==round(L[near[0]]['root'])]; s.rr[i]+=1; j=same[s.rr[i]%len(same)]
        y,sp=pitched(i,j,round((m-L[j]['root'])*100)); pan,lv,hall=SEAT[i]; t+=s.r.normal(0,.006)*loose; v*=1+s.r.normal(0,.06)
        lead=min(sp,.13)*.75; s.log.append((i,m,t,d))
        if i in PLUCK: n=min(len(y),int((d*1.0+2.8)*SR)) if i!='cbP' else min(len(y),int((d+.6)*SR)); e=np.ones(n,np.float32); k=int(.5*SR); e[-min(k,n):]*=np.linspace(1,0,min(k,n)); lead=0
        elif i in SHORT: n=min(len(y),int(1.2*SR)); e=np.ones(n,np.float32); k=int(.25*SR); e[-k:]*=np.linspace(1,0,k)[:n]; lead=min(sp,.06)
        else:
            rel=REL.get(i,.16); hold=d+lead+.03; n=min(len(y),int((hold+rel*2.2)*SR)); x=np.arange(n)/SR; e=np.where(x<hold,1,np.exp(-np.maximum(x-hold,0)/(rel*.42))).astype(np.float32)
            if d>.9: u=np.clip(x/hold,0,1); e*=(.86+.2*np.sin(np.pi*u**.8)).astype(np.float32)          # long notes swell and settle
            if len(y)<int((hold+rel)*SR): k=min(int(.4*SR),n); e[-k:]*=np.linspace(1,0,k)
        s.put(y[:n]*e[:n,None],t-lead,pan,v*lv,hall)
    def hit(s,f,t,g=1,pan=0,hall=.6,cut=None,peak=.5,rate=1,skip=0):
        y=raw(V+f); m=np.abs(y).max(1); on=int(np.argmax(m>m.max()*.04)); y=y[max(0,on-60)+int(skip*SR):]
        if rate!=1: y=soxr.resample(y,SR*rate,SR,'HQ')
        if cut: y=y[:int(cut*SR)].copy(); k=min(len(y),int(cut*.5*SR)); y[-k:]*=np.linspace(1,0,k)[:,None]
        s.put(y/np.abs(y).max()*peak,t+s.r.normal(0,.004),pan,g,hall)
    def master(s,wet=.42,lufs=-17.5,bright=.55,low=.5,tail=3.2,end=None):
        import pyloudnorm; from scipy.signal import fftconvolve, butter, sosfilt
        r=np.random.default_rng(5); n=int(2.6*SR); x=np.arange(n)/SR; ir=np.zeros((n,2),np.float32)
        for lo,hi,rt,g in ((90,400,2.5,1.0),(400,1500,2.2,1.0),(1500,4500,1.7,.8),(4500,11000,.95,.5)):
            z=sosfilt(butter(2,[lo,hi],'band',fs=SR,output='sos'),r.normal(size=(n,2)),axis=0); ir+=(z/np.sqrt((z**2).mean())*np.exp(-6.9*x/rt)[:,None]*g).astype(np.float32)
        ir*=np.minimum(1,x/.018)[:,None]; ir/=np.sqrt((ir**2).sum(0)); pre=int(.024*SR); er=np.zeros((int(.09*SR),2),np.float32)
        for ms,l,rr in ((11,.5,.2),(17,.2,.5),(23,.4,.25),(31,.22,.42),(41,.3,.2),(53,.18,.3),(67,.2,.15),(79,.1,.2)): er[int(ms*SR/1000)]=(l,rr)
        W=np.stack([fftconvolve(s.w[:,c],ir[:,c])[:s.n] for c in (0,1)],1); W=np.concatenate([np.zeros((pre,2)),W])[:s.n]; E=np.stack([fftconvolve(s.w[:,c],er[:,c])[:s.n] for c in (0,1)],1); y=s.d+E*.55+W*wet*3.2*.33
        y=sosfilt(butter(2,38,'high',fs=SR,output='sos'),y,axis=0)
        y=y+low*sosfilt(butter(1,120,'low',fs=SR,output='sos'),y,axis=0)+bright*sosfilt(butter(1,4200,'high',fs=SR,output='sos'),y,axis=0)
        if end: y=y[:int((end+tail)*SR)]; k=int(1.2*SR); y[-k:]*=np.linspace(1,0,k)[:,None]**1.5
        M=pyloudnorm.Meter(SR); body=y[:int(end*SR)] if end else y; y=y*10**((lufs-M.integrated_loudness(body))/20)
        # gentle levelling, then a soft ceiling
        lvl=np.sqrt(np.convolve((y**2).mean(1),np.ones(int(.05*SR))/int(.05*SR),'same')+1e-9); th=10**(-15/20); g=np.where(lvl>th,(lvl/th)**-.4,1); a=np.exp(-1/(.12*SR)); from scipy.signal import lfilter; g=lfilter([1-a],[1,-a],g-1)+1; y=y*g[:,None]; c=.93; y=np.where(np.abs(y)>.7,np.sign(y)*(.7+(c-.7)*np.tanh((np.abs(y)-.7)/(c-.7))),y); return y.astype(np.float32)
# ---- reading music. Melody: scale step, marks , ' # b, then :beats
D={'1':0,'2':2,'3':4,'4':5,'5':7,'6':9,'7':11}
def mel(t):
    o=[]
    for w in t.replace('|',' ').split():
        p,b=w.split(':'); 
        if p=='r': o.append((None,float(b))); continue
        n=D[p[0]]+12*p.count("'")-12*p.count(',')+p.count('#')-p.count('b'); o.append((n,float(b)))
    return o
Q={'':(0,4,7),'m':(0,3,7),'7':(0,4,7,10),'m7':(0,3,7,10),'d':(0,3,6),'M7':(0,4,7,11),'s':(0,5,7)}
RN={'I':0,'bII':1,'II':2,'bIII':3,'III':4,'IV':5,'V':7,'bVI':8,'VI':9,'bVII':10,'VII':11}
def chords(t):
    """'I:4 V7:2 I/3:2' -> (start beat, beats, pitch classes, bass pitch class, root)"""
    o=[]; p=0
    for w in t.replace('|',' ').split():
        c,b=w.split(':'); b=float(b); bass=None
        if '/' in c: c,x=c.split('/'); bass=(D[x[0]]+x.count('#')-x.count('b'))%12
        k=sorted((r for r in RN if c.startswith(r)),key=len)[-1]; q=c[len(k):]; r=RN[k]; pcs=[(r+z)%12 for z in Q[q]]; o.append((p,b,pcs,r if bass is None else bass,r)); p+=b
    return o
def total(m): return sum(b for _,b in m)
class Score:
    """One carol: key note (midi number of the tonic), speed, melody and chords. t0 = where the first downbeat falls."""
    def __init__(s,o,key,bpm,t0=0): s.o=o; s.key=key; s.q=60/bpm; s.t=t0
    def lead(s,ins,m,at=0,oct=0,v=.7,short=None,upto=9e9,frm=-9e9,swell=0,dbl=None):
        """short: instrument for quick notes. The long-note instrument plays the rest."""
        p=at; N=len(m)
        for k,(n,b) in enumerate(m):
            d=b*s.q
            if n is not None and frm<=p<upto:
                x=s.key+n+12*oct; vv=v*(1+.10*np.sin(np.pi*((p-at)%8)/8)+swell*(p-at)/max(1,total(m)))*(1.06 if (p-at)%4<.01 else 1)
                if short and d<.30: s.o.note(short,x,s.t+p*s.q,d,vv)
                else:
                    s.o.note(ins,x,s.t+p*s.q,d*.97,vv)
                    if short and d<.75: s.o.note(short,x,s.t+p*s.q,d,vv*.5)
            p+=b
    def voices(s,ch,lo,hi,n):
        """n chord notes between lo and hi, each part moving as little as it can"""
        out=[]; prev=None
        for (p,b,pcs,bass,root) in ch:
            C=[m for m in range(lo,hi+1) if (m-s.key)%12 in pcs]; best=None
            import itertools
            for V_ in itertools.combinations(C,n):
                pc={(m-s.key)%12 for m in V_}; need=pcs[1] in pc; cost=(0 if need else 6)+(0 if len(pc)>=min(n,3) else 3)+sum(1.5 for a,b_ in zip(V_,V_[1:]) if b_-a<3)+(sum(abs(a-b_) for a,b_ in zip(V_,prev)) if prev else abs(np.mean(V_)-(lo+hi)/2))+(V_[-1]-V_[0]>14)*3
                if best is None or cost<best[0]: best=(cost,V_)
            prev=best[1]; out.append((p,b,prev))
        return out
    def pad(s,ins,ch,lo,hi,n=3,at=0,v=.4):
        for p,b,V_ in s.voices(ch,lo,hi,n):
            for x in V_: s.o.note(ins if isinstance(ins,str) else ins[V_.index(x)%len(ins)],x,s.t+(at+p)*s.q,b*s.q*1.0,v)
    def comp(s,ins,ch,lo,hi,n,beats,at=0,v=.5,every=1,bar=4,d=.5):
        """chord stabs on the given beats of each bar"""
        VV=s.voices(ch,lo,hi,n); T=ch[-1][0]+ch[-1][1]
        for br in range(int(T//bar)):
            for bt in beats:
                p=br*bar+bt; V_=[x for q,b,x in VV if q<=p+1e-6<q+b]
                if V_:
                    for x in V_[0]: s.o.note(ins,x,s.t+(at+p)*s.q,d*s.q,v*(1.0 if bt==beats[0] else .92))
    def bass(s,ins,ch,lo,at=0,v=.7,pat='hold',bar=4,fifth=True):
        for p,b,pcs,bs,root in ch:
            f=lambda pc:min((m for m in range(lo,lo+12) if (m-s.key-pc)%12==0)); x=f(bs); y=f((root+7)%12) if fifth else x
            if pat=='hold': s.o.note(ins,x,s.t+(at+p)*s.q,b*s.q,v)
            elif pat=='oom': # root and fifth on the strong beats
                k=0; q=p
                while q<p+b-1e-6:
                    s.o.note(ins,(x if k%2==0 else (y if y<x+7 and b>=4 else x)),s.t+(at+q)*s.q,min(2,b)*s.q*.45,v*(1 if k%2==0 else .88)); q+=2; k+=1
            elif pat=='one': s.o.note(ins,x,s.t+(at+p)*s.q,min(b,1)*s.q*.9,v)
            elif pat=='walk':
                q=p; k=0; L=[x]+[f(pc)+(12 if f(pc)<x else 0) for pc in pcs[1:3]]+[x+12]
                while q<p+b-1e-6: s.o.note(ins,L[k%len(L)],s.t+(at+q)*s.q,s.q*.8,v*(1 if k==0 else .85)); q+=1; k+=1
    def arp(s,ins,ch,lo,hi,step=.5,at=0,v=.45,shape='up'):
        for p,b,pcs,bs,root in ch:
            C=[m for m in range(lo,hi+1) if (m-s.key)%12 in pcs]; k=0; q=p; seq=C if shape=='up' else C+C[-2:0:-1]
            while q<p+b-1e-6: s.o.note(ins,seq[k%len(seq)],s.t+(at+q)*s.q,step*s.q*2,v*(1 if k==0 else .82)); q+=step; k+=1
    def sleigh(s,beats,at=0,v=.5,bar=4,sub=None):
        P=['Percussion/Sleighbells_Hit_v1_rr1_Mid.wav','Percussion/Sleighbells_Hit_v1_rr2_Mid.wav','Miscellania Raw/Misc 2/sleighbell1_hit_1.wav','Miscellania Raw/Misc 2/sleighbell1_hit_2.wav','Miscellania Raw/Misc 2/sleighbell1_hit_3.wav']; n=int(np.floor(beats))
        for b in range(n):
            s.o.hit(P[b%5],s.t+(at+b)*s.q,v*(1.0 if b%bar==0 else .72),.3,.5,cut=.9)
            if sub: s.o.hit(P[(b+2)%5],s.t+(at+b+.5)*s.q,v*sub,.3,.5,cut=.5)
    def timp(s,p,pc,v=.7,roll=0):
        # drums as recorded, retuned to the note wanted
        T=[('Timpani1',0),('Timpani2',0),('Timpani3',0),('Timpani4',0),('Timpani5',0)]; x=[m for m in range(41,53) if (m-s.key-pc)%12==0][0]; k,root=min(TIMP.items(),key=lambda z:abs(z[1]-x))
        if roll: s.o.hit(f'Percussion/Timpani/Rolls/{k}_Roll_v3_rr1_Sum.wav',s.t+p*s.q,v,.25,.65,cut=roll*s.q,peak=.6,rate=2**((x-root)/12))
        else: s.o.hit(f'Percussion/Timpani/{k}_Hit_v3_rr{1+int(p)%2}_Sum.wav',s.t+p*s.q,v,.25,.65,cut=2.2,peak=.6,rate=2**((x-root)/12))
    def tri(s,p,v=.3): s.o.hit(f'Percussion/Triangle6-HitM_v2_rr{1+int(p)%2}_Sum.wav',s.t+p*s.q,v,-.3,.7,cut=2.5)
    def tamb(s,p,v=.35): s.o.hit(f'Percussion/Tamb1-Hit_v1_rr{1+int(p*2)%2}_Sum.wav',s.t+p*s.q,v,-.2,.6)
    def crash(s,p,v=.5,k='mf'): s.o.hit(f'Percussion/cymbal-crash1_{k}_rr1.wav',s.t+p*s.q,v,.05,.7,cut=5)
    def rise(s,p,beats,v=.4): # a cymbal that swells into beat p
        y=raw(V+'Percussion/susCymb1-cresc-Median_v1.wav'); m=np.abs(y).max(1); pk=int(np.argmax(np.convolve(m,np.ones(2000)/2000,'same'))); L=beats*s.q; a=max(0,pk-int(L*SR)); z=y[a:pk+int(1.2*SR)].copy(); z[:2000]*=np.linspace(0,1,2000)[:,None]; z[-int(1.0*SR):]*=np.linspace(1,0,int(1.0*SR))[:,None]; s.o.put(z/np.abs(z).max()*.5,s.t+p*s.q-(pk-a)/SR,.05,v,.7)
    def snare(s,p,v=.4,k=3): s.o.hit(f'Percussion/Snare2-HitSN_v{k}_rr{1+int(p*4)%2}_Sum.wav',s.t+p*s.q,v,.12,.55,cut=.7)
    def bd(s,p,v=.6): s.o.hit(f'Percussion/BDrumNewhit_v4_rr{1+int(p)%2}_Sum.wav',s.t+p*s.q,v,0,.55,cut=2)
    def bells(s,m,at=0,oct=0,v=.5,ins='tb'): s.lead(ins,m,at,oct,v)
def timp_pitch():
    import librosa; o={}
    for k in range(1,6):
        y=raw(V+f'Percussion/Timpani/Timpani{k}_Hit_v3_rr1_Sum.wav').mean(1); on=int(np.argmax(np.abs(y)>np.abs(y).max()*.1)); y=y[on+3000:on+3000+int(1.0*SR)]; S=np.abs(np.fft.rfft(y*np.hanning(len(y)),1<<18)); f=np.fft.rfftfreq(1<<18,1/SR); w=(f>60)&(f<240); o[f'Timpani{k}']=float(69+12*np.log2(f[w][S[w].argmax()]/440))
    return o
TIMP=timp_pitch()
if __name__=='__main__': print(TIMP)
