"""The carols, one for each part of the game. All tunes are old enough to belong to everyone. usage: carols.py [name ...]"""
import sys, json, subprocess, numpy as np, soundfile as sf
from orch import *
def split(m,beats):
    """cut a melody at a beat"""
    a=[];p=0
    for i,(n,b) in enumerate(m):
        if p>=beats-1e-6: return a,m[i:]
        a.append((n,b)); p+=b
    return a,[]
def up(m,k): return [(None if n is None else n+k,b) for n,b in m]
def third(m,ch,k=-1):
    """a second voice under the tune, on the nearest chord note a third or more below"""
    o=[]; p=0
    for n,b in m:
        pcs=next((c[2] for c in ch if c[0]<=p+1e-6<c[0]+c[1]),[0,4,7]); o.append((None if n is None else next(n-d for d in range(3,10) if (n-d)%12 in pcs),b)); p+=b
    return o

# ---- O Tannenbaum: the woodsman alone in the firs. Celesta and harp, then warm strings
def tannenbaum():
    A="1:.75 1:.25 1:1 2:1 | 3:.75 3:.25 3:1.5 3:.5 | 2:.5 3:.5 4:1 7,:1 | 2:1 1:1"; Bt="5:.5 3:.5 6:1.5 5:.5 | 5:.5 4:.5 4:1.5 4:.5 | 4:.5 2:.5 5:1.5 4:.5 | 4:.5 3:.5 3:1"
    M=lambda:mel(f"5,:.5 | {A} r:.5 5,:.5 | {A} r:.5 5:.5 | {Bt} r:.5 5,:.5 | {A} r:.5"); c="I:3 I:2 VI7:1 IIm:2 V7:1 V7:1 I:2 | "; C=chords(c+c+"I:1 IV:1 I:1 V7:3 V7:3 I:3 | "+c)
    bars=48; o=Orch(2*bars*60/88+1,3); s=Score(o,65,88,.5*60/88); m=M()
    # first time: celesta, answered by harp, over held strings
    s.lead('celesta',m,-.5,1,.8); s.lead('music_box',m,-.5,1,.26); s.arp('harp',C,53,77,1,0,.42,'updown'); s.pad(['vcq','vla','vlnq'],C,50,69,3,0,.30); s.bass('cbP',C,36,0,.42,'one')
    a,b=split(m,24.5); s.lead('fl',b,24,1,.30)
    # second time: the strings sing it, a horn answers, celesta sparkles on top
    T=bars; s.lead('vln',m,T-.5,1,.62); s.lead('vlnq',m,T-.5,0,.50); s.lead('vc',third(m[1:],C),T,-1,.38); s.pad(['vcq','vla','vla'],C,48,66,3,T,.40); s.pad('horn',C,53,65,2,T,.17); s.bass('cb',C,36,T,.50,'hold'); s.bass('cbP',C,36,T,.38,'one'); s.arp('harp',C,60,86,.5,T,.40,'updown'); a,b=split(m,24.5); s.lead('ob',b,T+24,1,.32); s.lead('celesta',b,T+24,2,.34)
    for k in range(32): s.sleigh(1,k*3,.10 if k<16 else .16,3)
    for k in (0,12,24,36,48,60,72,84): s.tri(k,.10)
    s.rise(48,3,.12); return o,2*bars,s,[(0,C),(bars,C)],-16.8

# ---- Deck the Halls: the red coat, and he starts to chuckle. Plucked strings, bells, then everybody
def deck():
    A="5:1.5 4:.5 3:1 2:1 | 1:1 2:1 3:1 1:1 | 2:.5 3:.5 4:.5 2:.5 3:1.5 2:.5 | 1:1 7,:1 1:2"; Bt="2:1.5 3:.5 4:1 2:1 | 3:1.5 4:.5 5:1 2:1 | 3:.5 4#:.5 5:1 6:.5 7:.5 1':1 | 7:1 6:1 5:2"; Z="5:1.5 4:.5 3:1 2:1 | 1:1 2:1 3:1 1:1 | 6:.5 6:.5 6:.5 6:.5 5:1.5 4:.5 | 3:1 2:1 1:2"
    M=mel(f"{A} | {A} | {Bt} | {Z}"); a="I:4 I:4 V7:2 I:2 I/5:1 V7:1 I:2 | "; C=chords(a+a+"V7:4 I:3 V:1 II7:1 V:1 II7:1 I:1 V/5:1 II7:1 V:2 | I:4 I:4 IV:2 I:1.5 V7:.5 I/5:1 V7:1 I:2")
    n=64; q=60/176; o=Orch(3*n*q+1,4); s=Score(o,65,176)
    s.lead('vlnP',M,0,1,.95); s.lead('glock',M,0,2,.58); s.lead('celesta',M,0,2,.40); s.lead('vlaP',third(M,C),0,1,.5); s.bass('cbP',C,36,0,.62,'oom'); s.comp('vcP',C,48,65,3,(1,3),0,.42); s.sleigh(n,0,.30); 
    T=n; s.lead('fl',M,T,1,.68,'flS'); s.lead('cl',third(M,C),T,1,.42,'clS'); s.lead('vlnP',M,T,1,.42); s.bass('bnS',C,41,T,.55,'oom'); s.bass('cbP',C,36,T,.55,'oom'); s.comp('hornS',C,53,68,3,(1,3),T,.24); s.pad(['vcq','vla','vlnq'],C,52,70,3,T,.24); s.sleigh(n,T,.36,4,.35); a_,b_=split(M,32); s.lead('ob',b_[:len(b_)],T+32,1,.30); s.lead('celesta',b_,T+32,2,.40)
    T=2*n; s.lead('vln',M,T,1,.70,'vlnS'); s.lead('tpt',M,T,0,.42,'tptS'); s.lead('vlnq',third(M,C),T,1,.45,'vlnS'); s.lead('glock',M,T,2,.42); s.lead('pic',M,T,2,.30); s.comp('hornS',C,53,68,3,(1,3),T,.42); s.pad(['tbn','tbn','horn'],C,46,65,3,T,.20); s.bass('tubaS',C,34,T,.55,'oom'); s.bass('cbP',C,36,T,.6,'oom'); s.comp('vlaS',C,55,72,3,(0,1,2,3),T,.34); s.sleigh(n,T,.45,4,.4)
    for b in range(16):
        for k in (1,3): s.tamb(T+b*4+k,.22)
        s.timp(T+b*4,0 if b not in(6,8,11) else 7,.32); s.tri(T-n+b*4,.10)
    s.rise(2*n,4,.22); s.crash(2*n,.20,'mp'); s.timp(3*n-2,0,.5); return o,3*n,s,[(0,C),(n,C),(2*n,C)],-16

# ---- Carol of the Bells: he cannot stop laughing. The four notes that never let go
def bells():
    X="3b:1 2:.5 3b:.5 1:1"; H="5:1 4:.5 5:.5 3b:1"; bar=3; q=60/182; s_=[]
    c1=chords("Im:3 Im:3 Im:3 Im:3"); c2=chords("Im:3 Im/7b:3 bVI:3 V7:3"); c3=chords("bVI:3 bIII/5:3 IVm:3 Im:3"); c4=chords("Im:3 IVm:3 V7:3 Im:3"); c5=chords("V7:3 V7:3 V7:3 V7:3")
    plan=[c1,c1,c2,c2,c3,c3,c4,c4,c2,c2,c3,c4,c5,c1,c2,c1]; n=len(plan)*12; o=Orch(n*q+1,5); s=Score(o,55,182); x=mel(X); h=mel(H)
    for i,C in enumerate(plan):
        T=i*12; loud=[.52,.55,.58,.62,.68,.71,.75,.78,.71,.75,.82,.87,.80,.92,.82,.64][i]
        for b in range(4):
            t=T+b*3
            if i!=12:
                if i<4 or i in(8,15): s.lead('celesta',x,t,2,loud*1.05); s.lead('glock',x,t,2,loud*.42)
                if i in(1,2,3,8,9,15): s.lead('vlnP',x,t,1,loud*.9)
                if 2<=i<15: s.lead('vlnS',x,t,1,loud*.95)
                if 4<=i<15: s.lead('vlnS',h,t,1,loud*.75); s.lead('vlaS',x,t,0,loud*.7)
                if i in(5,6,7,10,11,13,14): s.lead('glock',x,t,2,loud*.45); s.lead('flS',x,t,2,loud*.45)
                if i in(10,11,13): s.lead('tptS',x,t,0,loud*.42); s.lead('hornS',x,t,0,loud*.45)
            s.o.hit('Percussion/Sleighbells_Hit_v1_rr1_Mid.wav',s.t+t*q,loud*.42,.3,.5,cut=.8)
            for k in (1,2): s.o.hit('Miscellania Raw/Misc 2/sleighbell1_hit_2.wav',s.t+(t+k)*q,loud*.26,.3,.5,cut=.5)
        if i>=2 and i!=12: s.bass('cbP',C,36,T,loud*.7,'one',3); s.bass('vcP',C,43,T,loud*.55,'one',3)
        if i in(4,5,6,7,10,11,13,14): s.pad(['vcq','vc','vla'],C,48,64,3,T,loud*.42); s.bass('cb',C,36,T,loud*.55,'hold',3)
        if i in(6,7,10,11,13): s.pad(['tbn','horn','hornf'],C,48,64,3,T,loud*.30); s.bass('tuba',C,34,T,loud*.45,'hold',3)
        if i in(3,5,7,9,11,13): 
            for p,b,pcs,bs,r in C: s.o.note('tb',s.key+24+(pcs[0] if pcs[0]<8 else pcs[0]-12),s.t+(T+p)*q,2,loud*.42)
        if i>=6 and i!=12 and i<15:
            for b in range(4): s.timp(T+b*3,C[b][3],loud*.40)
        if i==12: # the bells run up the scale: "merry, merry, merry, merry Christmas"
            for r,ins in ((0,'vlnS'),(-1,'vlaS'),(1,'glock'),(0,'clS')): s.lead(ins,mel("5,:.5 6,:.5 7,:.5 1:.5 2:.5 3b:.5 | 4:.5 5:.5 4:.5 3b:.5 2:1 | 5,:.5 6,:.5 7,:.5 1:.5 2:.5 3b:.5 | 4:.5 5:.5 6:.5 7:.5 1':1"),T,1+r,.62 if ins!='glock' else .3)
            s.pad(['vc','vla','vla'],C,48,64,3,T,.34); s.timp(T+6,7,.42,6); s.rise(T+12,5,.42); s.crash(T+12,.34)
    s.rise(4*12,3,.16); s.rise(10*12,4,.26); s.crash(10*12,.22,'mp'); return o,n,s,[(i*12,C) for i,C in enumerate(plan)],-16.3

# ---- We Wish You a Merry Christmas: the first ho ho hos. Brass band and strings
def wish():
    V_="1:1 1:.5 2:.5 1:.5 7,:.5 | 6,:1 6,:1 6,:1 | 2:1 2:.5 3:.5 2:.5 1:.5 | 7,:1 5,:1 5,:1 | 3:1 3:.5 4:.5 3:.5 2:.5 | 1:1 6,:1 5,:.5 5,:.5 | 6,:1 2:1 7,:1 | 1:2"; R="1:1 1:1 1:1 | 7,:2 7,:1 | 1:1 7,:1 6,:1 | 5,:2 2:1 | 3:1 2:1 1:1 | 5:1 5,:1 5,:.5 5,:.5 | 6,:1 2:1 7,:1 | 1:2"
    M=mel(f"5,:1 | {V_} 5,:1 | {R} 5,:1 | {V_} r:1"); cv="I:3 IV:3 II7:3 V:3 III7:3 VIm:3 IV:1 IIm:1 V7:1 I:3 | "; C=chords(cv+"I:3 V:3 II7:3 V:3 I:3 V:3 IV:1 IIm:1 V7:1 I:3 | "+cv); n=72; q=60/164; o=Orch(3*n*q+1.5,6); s=Score(o,65,164,q); ch2=C
    s.lead('hornf',M,-1,0,.62,'hornS'); s.lead('bn',M,-1,-1,.42,'bnS'); s.lead('vlnP',M,-1,1,.50); s.comp('vlaP',C,53,69,3,(1,2),0,.42,bar=3); s.bass('cbP',C,36,0,.62,'one',3); s.sleigh(n,0,.34,3)
    a,b=split(M,25); s.lead('fl',b,24,1,.42,'flS'); s.lead('glock',split(b,24)[0],24,2,.32)
    T=n; s.lead('vln',M,T-1,1,.68,'vlnS'); s.lead('vlnq',third(M[1:],C),T,1,.45,'vlnS'); s.lead('cl',M,T-1,1,.35,'clS'); s.comp('hornS',C,53,68,3,(1,2),T,.32,bar=3); s.pad(['vcq','vla','vla'],C,50,68,3,T,.28); s.bass('cbP',C,36,T,.62,'one',3); s.bass('bnS',C,41,T,.5,'one',3); s.sleigh(n,T,.40,3,.3); a,b=split(M,25); s.lead('tpt',split(b,24)[0],T+24,0,.42,'tptS')
    T=2*n; s.lead('tpt',M,T-1,0,.58,'tptS'); s.lead('vln',M,T-1,1,.70,'vlnS'); s.lead('pic',M,T-1,2,.30); s.lead('glock',M,T-1,2,.36); s.lead('tbn',third(M[1:],C),T,-1,.36,'tbnS'); s.comp('hornS',C,53,68,3,(1,2),T,.42,bar=3); s.pad(['tbn','horn','horn'],C,48,65,3,T,.24); s.bass('tubaS',C,34,T,.60,'one',3); s.bass('cb',C,36,T,.45,'hold',3); s.comp('vlaS',C,55,72,3,(0,1,2),T,.34,bar=3); s.sleigh(n,T,.50,3,.4)
    for b in range(24):
        s.timp(T+b*3,[0,5,2,7,4,9,5,0][b%8] if b//8!=1 else [0,7,2,7,0,7,5,0][b%8],.40); s.bd(T+b*3,.24)
        for k in (1,2): s.snare(T+b*3+k,.20); s.tamb(T+b*3+k,.18)
    for k in (0,24,48,60): 
        s.o.note('tb',s.key+12,s.t+(T+k)*q,3,.40)
    s.rise(n,3,.18); s.rise(2*n,4,.32); s.crash(2*n,.32); s.crash(2*n+48,.22,'mp'); return o,3*n,s,[(0,C),(n,C),(2*n,C)],-16

J_V="5,:1 3:1 2:1 1:1 | 5,:3 5,:.5 5,:.5 | 5,:1 3:1 2:1 1:1 | 6,:4 | 6,:1 4:1 3:1 2:1 | 7,:4 | 5:1 5:1 4:1 2:1 | 3:4 | 5,:1 3:1 2:1 1:1 | 5,:4 | 5,:1 3:1 2:1 1:1 | 6,:3 6,:1 | 6,:1 4:1 3:1 2:1 | 5:1 5:1 5:1 5:1 | 6:1 5:1 4:1 2:1 | 1:2 5:2"
J_C="3:1 3:1 3:2 | 3:1 3:1 3:2 | 3:1 5:1 1:1.5 2:.5 | 3:4 | 4:1 4:1 4:1.5 4:.5 | 4:1 3:1 3:1 3:.5 3:.5 | 3:1 2:1 2:1 3:1 | 2:2 5:2 | 3:1 3:1 3:2 | 3:1 3:1 3:2 | 3:1 5:1 1:1.5 2:.5 | 3:4 | 4:1 4:1 4:1.5 4:.5 | 4:1 3:1 3:1 3:.5 3:.5 | 5:1 5:1 4:1 2:1 | 1:4"
J_CV="I:4 I:4 I:4 IV:4 IIm:4 V7:4 V7:4 I:4 | I:4 I:4 I:4 IV:4 IIm:4 V:4 V7:4 I:2 V7:2"; J_CC="I:4 I:4 I:4 I7:4 IV:4 I:4 II7:4 V7:4 | I:4 I:4 I:4 I7:4 IV:4 I:4 V7:4 I:4"
def march(s,T,bars,v=1,snare=True):
    for b in range(bars):
        s.bd(T+b*4,.26*v); s.bd(T+b*4+2,.18*v)
        if snare:
            for k,g in ((1,.26),(1.5,.12),(1.75,.12),(3,.28)): s.snare(T+b*4+k,g*v)
def jingle_full(s,T,v=1,choir=False):
    """the chorus with the whole orchestra"""
    M=mel(J_C); C=chords(J_CC); s.lead('tpt',M,T,0,.74*v,'tptS'); s.lead('vln',M,T,1,.84*v,'vlnS'); s.lead('vlnq',third(M,C),T,1,.48*v,'vlnS'); s.lead('glock',M,T,2,.42*v); s.lead('pic',M,T,2,.30*v); s.comp('hornS',C,53,68,3,(1,3),T,.34*v); s.pad(['tbn','tbn','horn'],C,47,64,3,T,.20*v); s.bass('tubaS',C,34,T,.62*v,'oom'); s.bass('cbP',C,36,T,.6*v,'oom'); s.comp('vlaS',C,55,72,3,(0,1,2,3),T,.27*v); s.sleigh(64,T,.60*v,4,.5); march(s,T,16,v)
    if choir: s.pad('choir_aahs',C,60,76,3,T,.34*v)
    for b in range(16): s.timp(T+b*4,C[min(b,len(C)-1)][3],.36*v)
    for b in (0,8): s.crash(T+b*4,.30*v)
    for k,p in ((12,0),(28,7),(44,0)): s.lead('flS',mel("1:.5 3:.5 5:.5 1':.5 5:.5 3:.5 5:.5 1':.5" if p==0 else "5,:.5 7,:.5 2:.5 4:.5 5:.5 4:.5 2:.5 7,:.5"),T+k,2,.34*v)      # flutes run in the gaps
    return C
# ---- Jingle Bells: he is Santa Claus now
def jingle():
    q=60/204; n=64; o=Orch(4*n*q+1.5,7); s=Score(o,67,204); MV=mel(J_V); MC=mel(J_C); CV=chords(J_CV); CC=chords(J_CC)
    s.lead('vln',MV,0,1,.66,'vlnS'); s.lead('cl',MV,0,1,.38,'clS'); s.lead('hornf',MV,0,0,.34); s.bass('cbP',CV,36,0,.62,'oom'); s.bass('bnS',CV,41,0,.5,'oom'); s.comp('vlaP',CV,55,71,3,(1,3),0,.45); s.comp('hornS',CV,53,68,3,(1,3),0,.24); s.sleigh(n,0,.55,4,.45)
    s.lead('glock',MC,n,2,.62); s.lead('fl',MC,n,1,.60,'flS'); s.lead('vlnP',MC,n,1,.85); s.lead('vlnS',MC,n,1,.36); s.lead('cl',third(MC,CC),n,1,.36,'clS'); s.bass('cbP',CC,36,n,.62,'oom'); s.comp('vcP',CC,50,66,3,(1,3),n,.44); s.comp('hornS',CC,53,68,3,(1,3),n,.26); s.sleigh(n,n,.58,4,.5)
    s.lead('tbn',up(MV,0),2*n,0,.44,'tbnS'); s.lead('hornf',MV,2*n,0,.55); s.lead('vln',MV,2*n,1,.55,'vlnS'); s.bass('tubaS',CV,34,2*n,.6,'oom'); s.bass('cbP',CV,36,2*n,.55,'oom'); s.comp('tptS',CV,60,74,3,(1,3),2*n,.24); s.comp('vlaS',CV,55,72,3,(0,1,2,3),2*n,.32); s.sleigh(n,2*n,.58,4,.5); march(s,2*n,16,.8); s.pad(['vcq','vla','vlnq'],CV,52,70,3,2*n,.26)
    s.rise(3*n,5,.42); s.timp(3*n-3,7,.36,3); C=jingle_full(s,3*n); return o,4*n,s,[(0,CV),(n,CC),(2*n,CV),(3*n,CC)],-15.8

# ---- the flight: Joy to the World, Angels We Have Heard on High, then Jingle Bells at a gallop
def flight():
    J="1':1 7:.75 6:.25 | 5:1.5 4:.5 | 3:1 2:1 | 1:1.5 5:.5 | 6:1.5 6:.5 | 7:1.5 7:.5 | 1':1.5 1':.5 | 1':.5 7:.5 6:.5 5:.5 | 5:.75 4:.25 3:.5 1':.5 | 1':.5 7:.5 6:.5 5:.5 | 5:.75 4:.25 3:.5 3:.5 | 3:.5 3:.5 3:.5 3:.25 4:.25 | 5:1.5 4:.25 3:.25 | 2:.5 2:.5 2:.5 2:.25 3:.25 | 4:1.5 3:.25 2:.25 | 1:.5 1':1 6:.5 | 5:.75 4:.25 3:.5 4:.5 | 3:1 2:1 | 1:4"
    JC=chords("I:2 I:1.5 IV:.5 I/5:1 V7:1 I:2 IV:2 V:2 I:2 I:2 I:2 I:2 I:2 I:2 I:2 V7:2 V7:2 I:1.5 IV:.5 I:1.5 IIm:.5 I/5:1 V7:1 I:4")
    Av="3:1 3:1 3:1 5:1 | 5:1.5 4:.5 3:2 | 3:1 2:1 3:1 5:1 | 3:1.5 2:.5 1:2"; G="5:2 6:.5 5:.5 4:.5 3:.5 | 4:2 5:.5 4:.5 3:.5 2:.5 | 3:2 4:.5 3:.5 2:.5 1:.5 | 2:1.5 5,:.5 5,:2 | 1:1 2:1 3:1 4:1 |"
    AV=mel(f"{Av} | {Av}"); AC=chords("I:4 V7:2 I:2 I:1 V:1 I:2 I/5:1 V7:1 I:2 | I:4 V7:2 I:2 I:1 V:1 I:2 I/5:1 V7:1 I:2"); GM=mel(f"{G} 3:2 2:2 | {G} 3:2 2:2 | 1:4"); g_="I:2 VI7:2 IIm:2 V7:2 I:2 IV:2 V:4 I:1 V:1 I:1 IV:1 I/5:2 V7:2 | "; GC=chords(g_+g_+"I:4")
    JM=mel(J); q=60/116; o=Orch(40*q*2+84*60/138+128*60/212+3,8); s=Score(o,62,116); lay=[]
    # Joy to the World, twice: strings and choir, then brass
    s.lead('vln',JM,0,1,.70,'vlnS'); s.lead('vlnq',third(JM,JC),0,1,.45,'vlnS'); s.lead('hornf',JM,0,0,.42); s.pad('choir_aahs',JC,57,74,4,0,.52); s.pad(['vc','vla','vla'],JC,50,67,3,0,.42); s.bass('cb',JC,36,0,.6,'hold'); s.arp('harp',JC,62,86,.5,0,.40,'updown'); s.lead('glock',JM,0,1,.30); s.sleigh(40,0,.46,2,.4); s.crash(0,.26); s.timp(0,0,.45); s.timp(12,7,.4); s.timp(14,0,.4)
    T=40; s.lead('tpt',JM,T,0,.62,'tptS'); s.lead('vln',JM,T,1,.74,'vlnS'); s.lead('tbn',third(JM,JC),T,-1,.42,'tbnS'); s.lead('pic',JM,T,1,.30); s.lead('glock',JM,T,1,.40); s.pad(['tbn','horn','hornf'],JC,50,67,3,T,.34); s.pad('choir_aahs',JC,57,74,4,T,.52); s.bass('tuba',JC,34,T,.55,'hold'); s.bass('cb',JC,36,T,.55,'hold'); s.comp('vlaS',JC,57,74,3,(0,.5,1,1.5),T,.34,bar=2); s.sleigh(40,T,.56,2,.5); s.crash(T,.36); s.crash(T+30,.24,'mp'); s.rise(T,3,.34)
    for b in range(20): s.timp(T+b*2,JC[[k for k,c in enumerate(JC) if c[0]<=b*2+1e-6][-1]][3],.36)
    for k,x in ((0,0),(8,9),(16,0),(24,4),(30,0)): o.note('tb',s.key+12+x,s.t+(T+k)*q,2,.42)
    lay+=[(s.t/q,q,s.key,JC),(s.t/q+T,q,s.key,JC)]; t1=s.t+80*q
    # Angels We Have Heard on High, with its long Gloria
    q2=60/138; s=Score(o,65,138,t1); s.lead('fl',AV,0,1,.55); s.lead('celesta',AV,0,2,.50); s.lead('cl',third(AV,AC),0,1,.36); s.arp('harp',AC,60,84,.5,0,.46,'updown'); s.pad(['vcq','vla','vlnq'],AC,52,70,3,0,.36); s.bass('cbP',AC,36,0,.6,'oom'); s.sleigh(32,0,.44,4,.3); s.lead('vln',split(AV,16)[1],16,1,.45)
    s.lead('vln',GM,32,1,.74,'vlnS'); s.lead('tpt',GM,32,0,.48,'tptS'); s.lead('vlnq',third(GM,GC),32,1,.5,'vlnS'); s.lead('glock',GM,32,2,.36); s.pad('choir_aahs',GC,60,77,4,32,.62); s.pad(['tbn','horn','hornf'],GC,50,67,3,32,.32); s.bass('cb',GC,36,32,.6,'hold'); s.bass('tuba',GC,34,32,.5,'hold'); s.arp('harp',GC,60,89,.5,32,.42,'updown'); s.sleigh(52,32,.54,4,.45); s.rise(32,4,.36); s.crash(32,.32); s.crash(56,.24,'mp')
    for b in range(12): s.timp(32+b*4,GC[[k for k,c in enumerate(GC) if c[0]<=b*4+1e-6][-1]][3],.36); o.note('tb',s.key+12+[0,2,0,7,0,0][b%6],s.t+(32+b*4)*q2,2,.36)
    lay+=[(t1/q2,q2,65,AC),(t1/q2+32,q2,65,GC)]; t2=t1+84*q2
    # Jingle Bells, twice round
    q3=60/212; s=Score(o,67,212,t2); s.rise(0,6,.4); CC=jingle_full(s,0,.92,True); MV=mel(J_V); CV=chords(J_CV); T=64
    M2=mel(J_C); s.key=69; jingle_full(s,T,1.0,True); s.crash(T,.34); lay+=[(t2/q3,q3,67,CC),(t2/q3+T,q3,69,CC)]; s.end=t2+128*q3; s.lay=lay; return o,None,s,None,-15.6

# ---- Silent Night: over the sleeping village
def silent():
    M=mel("5:1.5 6:.5 5:1 | 3:3 | 5:1.5 6:.5 5:1 | 3:3 | 2':2 2':1 | 7:3 | 1':2 1':1 | 5:3 | 6:2 6:1 | 1':1.5 7:.5 6:1 | 5:1.5 6:.5 5:1 | 3:3 | 6:2 6:1 | 1':1.5 7:.5 6:1 | 5:1.5 6:.5 5:1 | 3:3 | 2':2 2':1 | 4':1.5 2':.5 7:1 | 1':3 | 3':3 | 1':1.5 5:.5 3:1 | 5:1.5 4:.5 2:1 | 1:3 | 1:3"); M=M[:-2]+[(0,6.)]
    C=chords("I:3 I:3 I:3 I:3 V7:3 V7:3 I:3 I:3 | IV:3 IV:3 I:3 I:3 IV:3 IV:3 I:3 I:3 | V7:3 V7:3 I:3 I:3 I:3 V7:3 I:3 I:3"); n=72; q=60/92; o=Orch(2*n*q+2,9); s=Score(o,60,92)
    s.lead('celesta',M,0,1,.72); s.lead('music_box',M,0,1,.28); s.arp('harp',C,48,72,1,0,.42,'up'); s.pad('organ',C,48,67,3,0,.22); s.pad(['vcq','vla','vlnq'],C,52,69,3,0,.30); s.bass('pedal',C,36,0,.20,'hold'); a,b=split(M,48); s.lead('vln',b,48,0,.42); s.lead('fl',b,48,1,.28)
    T=n; s.lead('choir_aahs',M,T,0,.95); s.lead('choir_aahs',third(M,C),T,0,.60); s.pad('choir_aahs',C,48,64,3,T,.40); s.lead('vln',M,T,0,.55); s.lead('vlnq',M,T,1,.30); s.lead('vc',third(M,C),T,-1,.36); s.pad(['vcq','vla','horn'],C,48,66,3,T,.34); s.pad('organ',C,48,67,3,T,.22); s.bass('cb',C,36,T,.45,'hold'); s.bass('pedal',C,36,T,.24,'hold'); s.arp('harp',C,55,84,.5,T,.36,'updown'); s.lead('celesta',M,T,1,.34)
    for k in (0,12,24,36,48,60): o.note('tb',s.key+12,s.t+(T+k)*q,3,.30); s.tri(k,.08)
    for k in range(48): s.sleigh(1,k*3,.07,3)
    s.rise(T,3,.12); s.rise(T+48,3,.14); return o,2*n,s,[(0,C),(n,C)],-16.8
ALL={'c0':tannenbaum,'c1':deck,'c2':bells,'c3':wish,'c4':jingle,'c5':flight,'c6':silent}
if __name__=='__main__':
    names=sys.argv[1:] or list(ALL); T=json.load(open('table.json')) if __import__('os').path.exists('table.json') else {}
    for k in names:
        o,n,s,L,lu=ALL[k](); end=s.end if n is None else n*s.q+0; q=s.q; tab=[]
        if L is None:
            for off,q_,key,C in s.lay: tab+=[[round((off+p)*q_,2),sorted((key+x)%12 for x in pcs)] for p,b,pcs,bs,r in C]
        else: tab=[[round(s.t+(off+p)*q,2),sorted((s.key+x)%12 for x in pcs)] for off,C in L for p,b,pcs,bs,r in C]
        y=o.master(lufs=lu,end=end+(s.t if n is not None else 0)*0); sf.write(f'/tmp/{k}.wav',y,SR); T[k]=dict(end=round(end,3),chords=[c for i,c in enumerate(tab) if i==0 or c[1]!=tab[i-1][1]]); print(k,ALL[k].__name__,'loops at',round(end,2),'s, file',round(len(y)/SR,1),'s, notes',len(o.log),'peak',round(float(np.abs(y).max()),2),flush=True)
    json.dump(T,open('table.json','w'),separators=(',',':'))
