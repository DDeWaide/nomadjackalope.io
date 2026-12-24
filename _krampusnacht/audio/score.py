# The three pieces, arranged for the little orchestra.  python score.py [village|bells|musicbox]  ->  raw/mus_NAME.wav and marks.json
import sys,json,os; from orch import *
TB={60:'C4_v4',72:'C5_v4',77:'F5_v3',67:'G4_v4'}; TIMP={1:41.46,2:46.84,3:49.5,4:52.42,5:54.56}
def bell(m,t,p,g=1.,d=4.5): b=min(TB,key=lambda q:abs(q-p)); m.hit(f'Percussion/TB_hit_{TB[b]}_rr1.wav',t,g,.25,.6,p=p-b,d=d,lvl=.2)
def timp(m,t,p,v=3,g=1.,d=1.6): i=min(TIMP,key=lambda q:abs(TIMP[q]-p)); v=3 if i==1 else v; m.hit(f'Percussion/Timpani/Timpani{i}_Hit_v{v}_rr{rng.integers(1,3)}_Sum.wav',t,g,-.2,.35,p=p-TIMP[i],d=d,lvl=.32)
def roll(m,t,p,d,g=1.): i=min([2,3,4],key=lambda q:abs(TIMP[q]-p)); m.hit(f'Percussion/Timpani/Rolls/Timpani{i}_Roll_v5_rr1_Sum.wav',t,g,-.2,.4,p=p-TIMP[i],d=d,lvl=.3)
def sleigh(m,t,g=1.): m.hit(['Percussion/Sleighbells_Hit_v1_rr1_Mid.wav','Percussion/Sleighbells_Hit_v1_rr2_Mid.wav','VSCO 1 Percussion/varMetal/various/sleighbell2_hit_2.wav','VSCO 1 Percussion/varMetal/various/sleighbell2_hit_1.wav'][rng.integers(4)],t,g,.35,.22,d=1.1,lvl=.21)
def tri(m,t,g=1.): m.hit('Percussion/Triangle6-Hit_v1_rr1_Sum.wav',t,g,.45,.4,d=2.5,lvl=.05)
def bd(m,t,v=5,g=1.): m.hit(f'Percussion/BDrumNewhit_v{v}_rr{rng.integers(1,3)}_Sum.wav',t,g,0,.25,d=1.4,lvl=.42)
def cym(m,t,k='mf',g=1.,d=3.5): m.hit(f'Percussion/cymbal-crash1_{k}_rr1.wav',t,g,-.3,.3,d=d,lvl=.16)
def swell(m,t,d,g=1.): f=rd(V+'Percussion/susCymb1-cresc-Short_v1.wav'); pk=int(np.abs(f).max(1).argmax())/SR; m.hit('Percussion/susCymb1-cresc-Short_v1.wav',t+d-min(d,pk),g,-.3,.3,d=min(d,pk)+1.2,skip=max(0,pk-d),lvl=.14)
class Part: # a stretch of music at one speed, starting at t0
    def __init__(s,m,t0,bpm): s.m=m; s.t0=t0; s.b=60/bpm
    def T(s,b): return s.t0+b*s.b
    def line(s,k,notes,up=0,v=.6,pan=0.,wet=.35,g=1.,at=0,leg=.05,cut=1.,shape=.08):
        n=len(notes)
        for i,(b,p,d) in enumerate(notes): s.m.note(k,s.T(b+at),p+up,d*s.b*cut+(leg if cut==1 else 0),min(.99,v+shape*np.sin(np.pi*i/max(1,n-1))+(.05 if b%1==0 else 0)),pan,wet,g)
    def pad(s,k,vo,v=.45,pan=0.,wet=.45,g=1.,at=0,spread=.12):
        for b,d,ps in vo:
            for j,p in enumerate(ps): s.m.note(k,s.T(b+at),p,d*s.b+.08,v,pan+spread*(j-(len(ps)-1)/2),wet,g)
    def bass(s,k,ch,mid,v=.5,g=1.,pan=.15,wet=.25,at=0,cut=1.):
        for b,d,r,T,q in ch: s.m.note(k,s.T(b+at),near(q,mid),d*s.b*cut+.05,v,pan,wet,g)
Bb='Bb'
TANN=seq("C4:.5 F4:.75 F4:.25 F4:1.5 G4:.5 A4:.75 A4:.25 A4:1.5 A4:.5 G4:.5 A4:.5 Bb4:1 E4:1 G4:1 F4:1 r:.5 C5:.5 C5:.5 A4:.5 D5:1.5 C5:.5 C5:.5 Bb4:.5 Bb4:1.5 Bb4:.5 Bb4:.5 G4:.5 C5:1.5 Bb4:.5 Bb4:.5 A4:.5 A4:1.5 C4:.5 F4:.75 F4:.25 F4:1.5 G4:.5 A4:.75 A4:.25 A4:1.5 A4:.5 G4:.5 A4:.5 Bb4:1 E4:1 G4:1 F4:1.5")
TCH="F:3 F:2 D7:1 Gm:1 C7:2 C7:1 F:2 F:1 Bb:2 C7:3 C7:1 F:2 F:3 F:3 F:2 D7:1 Gm:1 C7:2 C7:1 F:2"
REST=seq("E4:1 E4:1 B4:1 B4:1 A4:1 G4:1 F#4:1 E4:1 D4:1 E4:1 F#4:1 G4:1 A4:1 B4:3 E4:1 E4:1 B4:1 B4:1 A4:1 G4:1 F#4:1 E4:1 D4:1 E4:1 F#4:1 G4:1 A4:1 B4:3 B4:1 C5:1 A4:1 B4:1 C5:1 D5:1 E5:1 B4:1 A4:1 G4:1 E4:1 F#4:1 G4:1 A4:2 G4:1 A4:1 B4:2 C5:1 B4:1 B4:1 A4:1 G4:1 F#4:1 E4:2 G4:.5 F#4:.5 E4:1 A4:2 G4:1 A4:1 B4:1 C5:1 D5:1 E5:1 B4:1 A4:1 G4:1 F#4:1 E4:3")
RCH="Em:3 D:1 Em:2 C:1 G:1 C:1 D:1 Em:1 Am:1 B7:4 Em:3 D:1 Em:2 C:1 G:1 C:1 D:1 Em:1 Am:1 B7:3 G:1 Am:1 D:1 G:1 Am:1 G:1 C:1 G:1 D:1 Em:1 C:1 D:1 Em:1 D:2 C:1 D:1 G:2 Am:1 G:1 Em:1 Am:1 Em:1 B7:1 Em:2 Em:1 C:1 D:2 C:1 D:1 G:1 Am:1 G:1 C:1 Em:1 Am:1 Em:1 B7:1 Em:3 r:1"
DECK=seq("C5:1.5 Bb4:.5 A4:1 G4:1 F4:1 G4:1 A4:1 F4:1 G4:.5 A4:.5 Bb4:.5 G4:.5 A4:1.5 G4:.5 F4:1 E4:1 F4:2 C5:1.5 Bb4:.5 A4:1 G4:1 F4:1 G4:1 A4:1 F4:1 G4:.5 A4:.5 Bb4:.5 G4:.5 A4:1.5 G4:.5 F4:1 E4:1 F4:2 G4:1.5 A4:.5 Bb4:1 G4:1 A4:1.5 Bb4:.5 C5:1 G4:1 A4:.5 B4:.5 C5:1 D5:.5 E5:.5 F5:1 E5:1 D5:1 C5:2 C5:1.5 Bb4:.5 A4:1 G4:1 F4:1 G4:1 A4:1 F4:1 D5:.5 D5:.5 D5:.5 D5:.5 C5:1.5 Bb4:.5 A4:1 G4:1 F4:2")
DCH="F:3 C:1 F:1 C:1 F:2 C7:2 F:2 F:1 C7:1 F:2 F:3 C:1 F:1 C:1 F:2 C7:2 F:2 F:1 C7:1 F:2 C:2 C7:2 F:3 C:1 F:1 C:1 G7:2 C:1 G7:1 C:2 F:3 C:1 F:1 C:1 F:2 Bb:2 F:1.5 C7:.5 F:1 C7:1 F:2"
WISH=seq("D4:1 G4:1 G4:.5 A4:.5 G4:.5 F#4:.5 E4:1 E4:1 E4:1 A4:1 A4:.5 B4:.5 A4:.5 G4:.5 F#4:1 D4:1 D4:1 B4:1 B4:.5 C5:.5 B4:.5 A4:.5 G4:1 E4:1 D4:.5 D4:.5 E4:1 A4:1 F#4:1 G4:2")
TID=seq("D4:1 G4:1 G4:1 G4:1 F#4:2 F#4:1 G4:1 F#4:1 E4:1 D4:2 A4:1 B4:1 A4:1 G4:1 D5:1 D4:1 D4:.5 D4:.5 E4:1 A4:1 F#4:1 G4:2")
WCH="G:3 C:3 A7:3 D:3 B7:3 Em:3 C:1 D7:2 G:3"; TIC="G:3 D:3 G:1 D7:1 A7:1 D:3 G:3 G:3 C:1 D7:2 G:3"
def tr(notes,k): return [(b,p+k,d) for b,p,d in notes]
def trc(ch,k): return [(b,d,(r+k)%12,[(x+k)%12 for x in T],(q+k)%12) for b,d,r,T,q in ch]
def village():
    m=Mix(150); mk={}; t=.0
    # 1. O Tannenbaum, twice: first the little bells and a clarinet, then the whole band
    a=Part(m,t+.4,98); c=chords(TCH); up=[(b-.5,p,d) for b,p,d in TANN]
    a.line('cl',up,0,.5,-.2,.4,.9); a.line('celesta',up,12,.45,.3,.45,.85); vo=lead(c,55,69,2); a.pad('vla',vo,.3,-.15,.45,.38); a.bass('vc',c,46,.35,.75)
    for b,d,r,T,q in c:
        for j in range(int(d*2)): a.m.note('harp',a.T(b+j*.5),near([q,T[1],T[2],r][j%4],[43,53,57,60][j%4]),1.2,.42,.4,.4,.6)
    for b in range(0,36,3): sleigh(m,a.T(b),.6); 
    for b in (11,23): tri(m,a.T(b),.8)
    a2=Part(m,a.T(36),98); mk['tann']=a2.T(-.5)-.06; a2.line('vln',up,12,.62,-.35,.42,1.28); a2.line('fl',up,12,.5,.1,.45,.4); a2.line('horn',[(b,near(T[2] if near(T[2],60)<63 else r,58),d) for b,d,r,T,q in c],0,.45,.3,.5,.75)
    vo=lead(c,58,72,3); a2.pad('vla',vo,.42,-.05,.45,.36); a2.pad('choir_aahs',lead(c,60,74,3),.35,0,.7,.42,spread=.4); a2.bass('vc',c,46,.5,.95); a2.bass('cb',c,36,.45,.8)
    for b in range(0,36): sleigh(m,a2.T(b),.85 if b%3==0 else .45)
    for b,p,d in up:
        if d>=1 and b>=0: m.note('glock',a2.T(b),p+24,2,.4,.35,.5,.5)
    for b in range(0,36,3):
        q=[x for x in c if x[0]<=b][-1]; m.note('cbP',a2.T(b),near(q[4],36),1,.6,.1,.25,1.)
        for j in (1,2): m.note('vcP',a2.T(b+j),near(q[3][1],54),.6,.45,.2,.3,.6)
    bell(m,a2.T(0),65,.6); bell(m,a2.T(24),65,.6); swell(m,a2.T(33),1.2,.35)
    # 2. God Rest Ye Merry, in the related minor
    p2=Part(m,a2.T(36)+.35,124); mk['rest']=p2.T(-1)-.06; c=trc(chords(RCH.replace(' r:1','')),-2); up=[(b-1,p-2,d) for b,p,d in REST]; A=[x for x in up if x[0]<15]; B=[x for x in up if 15<=x[0]<31]; C=[x for x in up if 31<=x[0]<46]; D=[x for x in up if x[0]>=46]
    p2.line('ob',A,0,.55,.15,.38,.95); p2.line('ob',B,0,.55,.15,.38,.8); p2.line('cl',B,0,.5,-.2,.38,.7); p2.line('fl',B,12,.5,-.05,.45,.55)
    for b,d,r,T,q in c:
        for j in range(int(d)):
            x=b+j; m.note('cbP',p2.T(x),near(q if j%2==0 else T[2],38),.9,.6,.1,.25,.9)
            for z,u in enumerate((T[1],T[2])): m.note('vlnP' if x>=16 else 'vcP',p2.T(x+.5),near(u,62 if x>=16 else 57),.5,.45,-.3+.2*z,.32,.62)
    p2.line('vln',C,12,.6,-.35,.42,.95); p2.line('vla',C,0,.55,.05,.42,.8); vo=[x for x in lead(c,55,70,3)]; p2.pad('horn',[x for x in vo if 32<=x[0]<46],.35,.3,.5,.4)
    p2.line('vln',D,12,.72,-.35,.42,1.05); p2.line('vln',D,0,.6,-.25,.42,.7); p2.line('tpt',D,0,.4,.2,.45,.5); p2.pad('horn',[x for x in vo if x[0]>=46],.5,.3,.5,.4); p2.pad('choir_aahs',[x for x in lead(c,60,74,3) if x[0]>=46],.45,0,.7,.5,spread=.4); p2.bass('vc',[x for x in c if x[0]>=32],46,.6,.95); p2.bass('cb',[x for x in c if x[0]>=46],36,.55,.8)
    for b in range(0,76): (b%2==0 or b>=32) and sleigh(m,p2.T(b),.8 if b%2==0 else .45)
    for b,p,d in D: (b%1==0) and m.note('glock',p2.T(b),p+24,1.5,.4,.35,.5,.42)
    for b,q in ((46,50),(48,43),(56,50),(60,48),(64,43),(71,45),(72,38)): timp(m,p2.T(b),q,3,.5)
    bell(m,p2.T(48),62,.55); bell(m,p2.T(64),67,.55); bell(m,p2.T(72),62,.7)
    # 3. Deck the Halls
    p3=Part(m,p2.T(75.5),138); mk['deck']=p3.t0-.04; c=chords(DCH); L=lambda a,b,s=DECK:[x for x in s if a<=x[0]<b]
    p3.line('fl',L(0,16),12,.55,-.05,.42,1.35); p3.line('glock',L(0,16),12,.45,.35,.5,.9); p3.line('vln',L(16,32),12,.62,-.35,.4,1.15); p3.line('ob',L(16,32),0,.5,.15,.4,.6); p3.line('horn',L(32,48),0,.55,.3,.45,.9); p3.line('cl',L(32,48),12,.45,-.2,.42,.6); p3.line('vln',L(48,64),12,.75,-.35,.42,1.05); p3.line('tpt',L(48,64),0,.45,.2,.42,.65); p3.line('glock',L(48,64),12,.45,.35,.5,.5)
    vo=lead(c,57,72,3); p3.pad('vla',[x for x in vo if x[0]>=16],.4,0,.42,.42); p3.pad('choir_aahs',[x for x in lead(c,60,74,3) if x[0]>=48],.4,0,.7,.42,spread=.4); p3.bass('vc',[x for x in c if x[0]>=32],46,.5,.8)
    for b,d,r,T,q in c:
        for j in range(int(np.ceil(d))):
            x=b+j; m.note('cbP',p3.T(x),near(q if j%2==0 else T[2],38),.7,.6,.1,.25,.9)
            for z,u in enumerate((T[0],T[1],T[2])): m.note('vlnP',p3.T(x+.5),near(u,64),.4,.42,-.35+.2*z,.32,.45)
    for b in np.arange(0,64,.5): sleigh(m,p3.T(b),.8 if b%2==0 else .5 if b%1==0 else .3)
    for b in range(0,64,4): m.note('timp',0,0,0) if 0 else (b>=32 and timp(m,p3.T(b),41 if (b//4)%2==0 else 36+12,3,.4))
    swell(m,p3.T(44),1.7,.35); cym(m,p3.T(48),'mf',.35)
    # 4. We Wish You a Merry Christmas
    p4=Part(m,p3.T(64)+.05,164); mk['wish']=p4.T(-1)-.05; k=-2; up=lambda s,at:[(b-1+at,p+k,d) for b,p,d in s]; W1,TI,W2=up(WISH,0),up(TID,24),up(WISH,48); c1,ct,c2=trc(chords(WCH),k),trc(chords(TIC),k),trc(chords(WCH),k); c=c1+[(b+24,*x) for b,*x in ct]+[(b+48,*x) for b,*x in c2]
    p4.line('vln',W1,12,.65,-.35,.4,.9); p4.line('horn',W1,0,.55,.3,.45,.75); p4.line('glock',W1,12,.42,.35,.5,.5); p4.line('ob',TI,0,.52,.15,.4,.95); p4.line('fl',TI,12,.52,-.05,.42,1.); p4.line('vln',W2,12,.85,-.35,.42,1.1); p4.line('tpt',W2,0,.6,.2,.42,.8); p4.line('horn',W2,0,.6,.3,.45,.8); p4.line('glock',W2,12,.5,.35,.5,.55)
    vo=lead(c,57,72,3); p4.pad('vla',vo,.45,0,.42,.3); p4.pad('choir_aahs',[x for x in lead(c,60,74,3) if x[0]>=48],.5,0,.7,.5,spread=.4); p4.bass('vc',c,46,.55,.85); p4.bass('cb',[x for x in c if x[0]>=48],36,.55,.85); p4.pad('tbn',[x for x in lead(c,50,62,2) if x[0]>=48],.4,.35,.45,.4)
    for b in range(0,72,3):
        q=[x for x in c if x[0]<=b][-1]; m.note('cbP',p4.T(b),near(q[4],36),.9,.65,.1,.25,1.)
        for j in (1,2):
            for z,u in enumerate(q[3][:3]): m.note('vlnP',p4.T(b+j),near(u,64),.4,.42,-.35+.2*z,.32,.42)
        if b>=48: timp(m,p4.T(b),near(q[4],44),3,.5)
    for b in range(72): sleigh(m,p4.T(b),.9 if b%3==0 else .5)
    for b,q in ((0,65),(12,69),(21,65),(48,65),(51,70),(57,72),(60,69),(63,74),(69,77)): bell(m,p4.T(b),q,.6)
    swell(m,p4.T(44),1.4,.4); cym(m,p4.T(48),'mf',.45); cym(m,p4.T(69),'mf',.4)
    end=p4.T(72)+.9; m.note('harp',p4.T(71.6),41,3,.5,.4,.4,.8); return m,end,mk
MOT="Bb4:1 A4:.5 Bb4:.5 G4:1"; HI="D5:1 C5:.5 D5:.5 Bb4:1"
BELLS=' '.join([MOT]*16+[HI]*4+["G5:1 G5:.5 G5:.5 F5:.5 Eb5:.5","D5:1 D5:.5 D5:.5 C5:.5 Bb4:.5","C5:1 C5:.5 C5:.5 D5:.5 C5:.5","G4:1 G4:.5 G4:.5 G4:1"]+["D4:.5 E4:.5 F#4:.5 G4:.5 A4:.5 Bb4:.5","C5:.5 D5:.5 C5:1 Bb4:1"]*2+[MOT]*4)
LOW=[None]*4+['G3']*1+['F3','Eb3','D3']+['G3 Eb4','F3 Bb3','Eb3 C4','D3 G3','Eb3 C4','G3 D4','C3 Eb4','G3 D4','G3 D4','G3 E4','G3 F4','G3 G4','Bb3 D4 Eb4','Bb3 D4','Bb3 Eb4','Bb3 D4','D3 Bb3','D3 Bb3','D3 Bb3','D3 Bb3','F3 D4','Eb3 C4','D3 G3','C3 G3']
def bells():
    m=Mix(80); p=Part(m,.35,178); S=seq(BELLS); bar=lambda a,b,s=S:[(x-a*3,q,d) for x,q,d in s if a*3<=x<b*3]; mk={}
    def go(at,a,b,full):
        L=bar(a,b); q=Part(m,p.T(at*3),178); q.line('vlnS',L,0 if not full else 12,.75,-.35,.3,1.1); q.line('vlnS',L,12 if not full else 0,.7,-.3,.3,.75); q.line('vlaS',L,0,.7,.0,.3,.8); q.line('glock',L,12,.5,.35,.45,.72); q.line('celesta',L,12,.6,.3,.35,.45)
        if full: q.line('tptS',L,0,.8,.2,.32,.85); q.line('vln',L,12,.8,-.4,.35,.6)
        for i in range(a,b):
            t=(i-a)*3; n=[midi(x) for x in (LOW[i] or 'G3').split()]; lo=n[0]; g=1. if full else .8
            for j in range(6): m.note('vcS',q.T(t+j*.5),lo-12,.3,.75 if j%2==0 else .55,.2,.28,.95*g)
            for j in range(3): m.note('cbP' if not full else 'cb',q.T(t+j),lo-24 if lo-24>=30 else lo-12,.33,.7,.1,.25,1.*g)
            for z,x in enumerate(n[1:] or [lo+7 if (lo%12) in (7,2,5) else lo+4]): m.note('horn',q.T(t),x,3*q.b,.6 if full else .45,.3+.1*z,.42,.75*g); full and m.note('choir_aahs',q.T(t),x+12,3*q.b,.6,-.2+.3*z,.7,.6)
            m.note('choir_aahs',q.T(t),lo+12,3*q.b,.5,.1,.7,.62*g)
            if full: m.note('tbn',q.T(t),lo-12 if lo-12>=34 else lo,2.4*q.b,.7,.35,.35,.95); m.note('tbn',q.T(t),lo,2.4*q.b,.6,.4,.35,.6)
            timp(m,q.T(t),near(lo%12,44),4 if full else 3,.8 if full else .6); (full or i%2==0) and bd(m,q.T(t),7 if full else 5,.8); full and timp(m,q.T(t+2),near(lo%12,44),3,.5)
            for j in range(3): sleigh(m,q.T(t+j),1.2 if j==0 else .75)
            if i%2==0: bell(m,q.T(t),{7:67,5:65,3:75,2:74,0:72,10:70}.get(lo%12,67),1.7 if full else 1.5,3.5)
    go(0,0,4,0); bell(m,p.T(0),67,1.9); bell(m,p.T(0),55,1.7); cym(m,p.T(0),'ff',.7)
    go(4,4,16,0); swell(m,p.T(45),1.0,.6); go(16,16,28,1); cym(m,p.T(48),'mf',.7); cym(m,p.T(60),'ff',.7); roll(m,p.T(72),50,2.,.7); swell(m,p.T(78),2.,.8)
    go(28,4,16,1); cym(m,p.T(84),'ff',.8); cym(m,p.T(108),'mf',.6); go(40,16,32,1); cym(m,p.T(120),'ff',.7); cym(m,p.T(132),'ff',.8); roll(m,p.T(144),50,4.,.8); swell(m,p.T(150),2.,.8); cym(m,p.T(156),'ff',.7)
    go(56,0,4,0); roll(m,p.T(171),55,2.6,.8); swell(m,p.T(172),2.6,.9); return m,p.T(180)-.35+.0,mk
SIL=seq("G4:1.5 A4:.5 G4:1 E4:3 G4:1.5 A4:.5 G4:1 E4:3 D5:2 D5:1 B4:3 C5:2 C5:1 G4:3 A4:2 A4:1 C5:1.5 B4:.5 A4:1 G4:1.5 A4:.5 G4:1 E4:3 A4:2 A4:1 C5:1.5 B4:.5 A4:1 G4:1.5 A4:.5 G4:1 E4:3 D5:2 D5:1 F5:1.5 D5:.5 B4:1 C5:3 E5:3 C5:1 G4:1 E4:1 G4:1.5 F4:.5 D4:1 C4:6")
SCH="C:12 G7:6 C:6 F:6 C:6 F:6 C:6 G7:6 C:6 C:3 G7:3 C:6"
def musicbox():
    m=Mix(75); a=Part(m,.5,138); c=chords(SCH)
    def arp(q,k,g,pan):
        for b,d,r,T,x in c:
            for j in range(int(d)): m.note(k,q.T(b+j),near([x,T[1],T[2]][j%3],[60,64,67][j%3])+(12 if k=='music_box' else 0),2.2,.4,pan,.35,g)
    a.line('music_box',SIL,24,.62,.05,.4,1.,shape=.05); arp(a,'music_box',.42,-.15)
    b=Part(m,a.T(72)+.2,134); b.line('music_box',SIL,24,.62,.05,.4,1.1,shape=.05); arp(b,'music_box',.42,-.15); arp(b,'harp',.28,.4); b.pad('voice_oohs',lead(c,60,74,3),.35,0,.8,.2,spread=.45); b.pad('vla',lead(c,55,67,2),.25,-.2,.5,.16); b.bass('vc',c,43,.3,.24)
    for x,p,d in SIL: d>=2 and m.note('celesta',b.T(x),p+12,2,.4,.3,.45,.45)
    # the comb ticking round
    return m,b.T(72)+.9,{}
if __name__=='__main__':
    import soundfile as sf
    M=json.load(open('marks.json')) if os.path.exists('marks.json') else {}
    for n in sys.argv[1:] or ['village','bells','musicbox']:
        m,end,mk=globals()[n](); y=m.out(end,{'village':2.2,'bells':1.9,'musicbox':1.8}[n]); e=int(end*SR); tail=y[e:]; y=y[:e].copy(); k=min(len(tail),e); y[:k]+=tail[:k]; mid=y.mean(1,keepdims=True); y=mid+(y-mid)*.68  # the last notes ring on over the start, so the loop has no gap
        pk=np.abs(y).max(); sf.write(f'raw/mus_{n}.wav',y/pk*.89,SR); M[n]=dict(len=len(y)/SR,**{a:round(b,3) for a,b in mk.items()}); print(n,round(len(y)/SR,2),'s peak',round(float(pk),2),'rms',round(20*np.log10(np.sqrt((y**2).mean())/pk),1),mk)
    json.dump(M,open('marks.json','w'))
