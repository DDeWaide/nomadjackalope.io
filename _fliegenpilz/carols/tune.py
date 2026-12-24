"""Does a recording really play the carol? Finds each carol's phrases in it, in any key and at any speed, and scores them.
usage: tune.py FILE.mp3 [...]   Score: 1 = every note where it should be, chance level is about .45 to .55"""
import sys, numpy as np, librosa, warnings; warnings.filterwarnings('ignore')
P={ # phrases: (semitones above the key note, beats)
'tannenbaum A':[(-5,.5),(0,.75),(0,.25),(0,1),(2,1),(4,.75),(4,.25),(4,1.5),(4,.5),(2,.5),(4,.5),(5,1),(-1,1),(2,1),(0,1)],
'tannenbaum B':[(7,.5),(7,.5),(4,.5),(9,1.5),(7,.5),(7,.5),(5,.5),(5,1.5),(5,.5),(5,.5),(2,.5),(7,1.5),(5,.5),(5,.5),(4,.5),(4,1)],
'deck':[(7,1.5),(5,.5),(4,1),(2,1),(0,1),(2,1),(4,1),(0,1),(2,.5),(4,.5),(5,.5),(2,.5),(4,1.5),(2,.5),(0,1),(-1,1),(0,2)],
'deck B':[(2,1.5),(4,.5),(5,1),(2,1),(4,1.5),(5,.5),(7,1),(2,1),(4,.5),(6,.5),(7,1),(9,.5),(11,.5),(12,1),(11,1),(9,1),(7,2)],
'bells':[(0,1),(-1,.5),(0,.5),(-3,1)]*5,
'wish':[(-5,1),(0,1),(0,.5),(2,.5),(0,.5),(-1,.5),(-3,1),(-3,1),(-3,1),(2,1),(2,.5),(4,.5),(2,.5),(0,.5),(-1,1),(-5,1),(-5,1),(4,1),(4,.5),(5,.5),(4,.5),(2,.5),(0,1),(-3,1),(-5,.5),(-5,.5),(-3,1),(2,1),(-1,1),(0,2)],
'jingle chorus':[(4,1),(4,1),(4,2),(4,1),(4,1),(4,2),(4,1),(7,1),(0,1.5),(2,.5),(4,4),(5,1),(5,1),(5,1.5),(5,.5),(5,1),(4,1),(4,1),(4,1),(4,1),(2,1),(2,1),(4,1),(2,2),(7,2)],
'jingle verse':[(-5,1),(4,1),(2,1),(0,1),(-5,3.5),(-5,.5),(-5,1),(4,1),(2,1),(0,1),(-3,4),(-3,1),(5,1),(4,1),(2,1),(-1,4),(7,1),(7,1),(5,1),(2,1),(4,4)],
'joy':[(12,2),(11,1.5),(9,.5),(7,3),(5,1),(4,2),(2,2),(0,3),(7,1),(9,3),(9,1),(11,3),(11,1),(12,3)],
'silent':[(7,1.5),(9,.5),(7,1),(4,3),(7,1.5),(9,.5),(7,1),(4,3),(14,2),(14,1),(11,3),(12,2),(12,1),(7,3)],
'silent B':[(9,2),(9,1),(12,1.5),(11,.5),(9,1),(7,1.5),(9,.5),(7,1),(4,3),(9,2),(9,1),(12,1.5),(11,.5),(9,1),(7,1.5),(9,.5),(7,1),(4,3)],
'first noel':[(4,.5),(2,.5),(0,1.5),(2,.5),(4,.5),(5,.5),(7,2),(9,.5),(11,.5),(12,1),(11,1),(9,1),(7,2)],
'god rest':[(0,1),(0,1),(7,1),(7,1),(5,1),(3,1),(2,1),(0,1),(-2,1),(0,1),(2,1),(3,1),(5,1),(7,3)]}
HOP=1024; FR=22050/HOP
def prep(f):
    y,sr=librosa.load(f,sr=22050); h=librosa.effects.harmonic(y,margin=2); C=np.abs(librosa.cqt(h,sr=sr,hop_length=HOP,fmin=librosa.note_to_hz('C4'),n_bins=48,bins_per_octave=12)); C=np.log1p(30*C/C.max()); C=np.maximum(C-np.median(C,0,keepdims=True)*1.2,0)
    ch=np.stack([sum(C[k*12+p] for k in range(4)) for p in range(12)]); on=np.maximum(np.diff(ch,axis=1,prepend=ch[:,:1]),0); on=on/(on.max(0).mean()+1e-6); ch=ch/np.maximum(ch.max(0,keepdims=True),ch.max()*.08); return ch,np.minimum(on,1.5),len(y)/sr
def match(ch,on,ph,n=1):
    N=ch.shape[1]; M=1<<int(np.ceil(np.log2(N*2))); Z=np.fft.rfft(ch-ch.mean(0),M,axis=1); O=np.fft.rfft(on-on.mean(0),M,axis=1); out=[]; tot=sum(b for _,b in ph)
    for sp in np.geomspace(.22,.95,74):
        L=int(tot*sp*FR)
        if L>N*.97 or L<20: continue
        t=np.zeros((12,L)); u=np.zeros((12,L)); p=0
        for note,b in ph:
            a,e=int(p*sp*FR),int((p+b)*sp*FR); t[note%12,a:max(a+1,int(a+(e-a)*.9))]=1; u[note%12,max(0,a-1):a+2]=1; p+=b
        T=np.conj(np.fft.rfft(t,M,axis=1))/t.sum(); Q=np.conj(np.fft.rfft(u,M,axis=1))/u.sum()
        for key in range(12):
            r=np.fft.irfft((np.roll(Z,-key,0)*T).sum(0),M)[:N-L+1]+.6*np.fft.irfft((np.roll(O,-key,0)*Q).sum(0),M)[:N-L+1]
            j=int(r.argmax()); out.append((float(r[j]),key,round(float(sp),3),round(j/FR,1),round((j+L)/FR,1)))
    return max(out) if out else (0,0,0,0,0)
if __name__=='__main__':
    KEY='C C# D Eb E F F# G Ab A Bb B'.split(); rng=np.random.default_rng(1)
    for f in sys.argv[1:]:
        ch,on,d=prep(f); base=[]
        for p in list(P.values()):
            n=np.array([a for a,_ in p]); base.append(match(ch,on,[(int(a),b) for a,(_,b) in zip(rng.permutation(n),p)])[0])
        m,sd=np.mean(base),np.std(base)+1e-6; r=sorted(((match(ch,on,p),n) for n,p in P.items()),reverse=True); print(f.split('/')[-1][:22],f'{d:.0f}s   scrambled carols score {m:.2f} +- {sd:.2f}')
        for (v,*o),n in r[:5]: print(f'   {v:.2f} ({(v-m)/sd:+.1f} sd) {n:15s} key {KEY[o[0]]:2s} {o[1]} s/beat, {o[2]} to {o[3]} s')
