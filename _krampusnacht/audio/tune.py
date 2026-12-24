# Which carol does a recording play, and where?  python tune.py FILE [seconds]   Compares the harmony-and-melody print of the file with each tune in every key and speed.
import sys, numpy as np, librosa, carols
HOP=1024
def print_of(f):
    y,sr=librosa.load(f,sr=22050,mono=True); h=librosa.effects.harmonic(y,margin=2); C=np.abs(librosa.cqt(h,sr=sr,hop_length=HOP,fmin=librosa.note_to_hz('C4'),n_bins=36,bins_per_octave=12)); C=librosa.amplitude_to_db(C,ref=np.max,top_db=45)/45+1
    ch=C.reshape(3,12,-1).max(0); ch=ch-ch.mean(0,keepdims=True); ch=np.maximum(ch,0); return ch/(np.linalg.norm(ch,axis=0)+1e-6), sr
def tmpl(s,fpb):
    r=[]
    for n,d in s:
        k=max(1,int(round(d*fpb))); v=np.zeros((12,k))
        if n is not None: v[n%12]=1
        r.append(v)
    return np.concatenate(r,1)
def best(ch,s,bpms,sr,span=None):
    B=[]
    for bpm in bpms:
        fpb=sr/HOP*60/bpm; t=tmpl(s,fpb); L=t.shape[1]
        if L>ch.shape[1]: continue
        for k in range(12):
            tt=np.roll(t,k,0); X=np.zeros(ch.shape[1]-L+1)
            for p in range(12):
                if tt[p].any(): X+=np.convolve(ch[p],tt[p][::-1],'valid')
            i=int(X.argmax()); B.append((float(X[i]/L),bpm,k,round(i*HOP/sr,1),round((i+L)*HOP/sr,1)))
    return max(B) if B else None
if __name__=='__main__':
    ch,sr=print_of(sys.argv[1]); rng=np.random.default_rng(1)
    for nm,s,b in (('Silent Night',carols.SILENT[:24],range(66,132,3)),('O Tannenbaum',carols.TANN[:20],range(60,132,3)),('God Rest Ye',carols.REST[:28],range(90,190,4)),('Carol of the Bells',carols.BELLS[:32],range(140,200,3)),('Bells motif x4',carols.BELLS[:16],range(140,200,3)),('We Wish You',carols.WISH[:22],range(90,180,4))):
        r=best(ch,s,b,sr); base=[]
        for _ in range(4): q=[s[i] for i in rng.permutation(len(s))]; base.append(best(ch,q,list(b)[::2],sr)[0])
        print(f"{nm:20s} score {r[0]:.3f}  scrambled {np.mean(base):.3f}  x{r[0]/np.mean(base):.2f}  bpm {r[1]} key +{r[2]} at {r[3]}-{r[4]} s")
