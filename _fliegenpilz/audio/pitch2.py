import librosa,numpy as np,json,sys,warnings; warnings.filterwarnings('ignore')
W=json.load(open('words.json'))
def f0(x,sr): # autocorrelation, strongest frames only
    n=int(.06*sr); h=int(.015*sr); e=[]; 
    for i in range(0,len(x)-n,h):
        w=x[i:i+n]*np.hanning(n); r=np.fft.irfft(np.abs(np.fft.rfft(w,4*n))**2); r/=r[0]+1e-9; a,b=int(sr/600),int(sr/55); k=a+int(np.argmax(r[a:b])); p=r[k]
        for m in (2,3): # prefer the longest period that explains it nearly as well
            q=k*m
            if q<b and r[q-3:q+4].max()>p*.92: k=q-3+int(np.argmax(r[q-3:q+4])); break
        if p>.35: e.append((np.sqrt((w**2).mean()),sr/k))
    if not e: return None
    e=np.array(e); g=e[e[:,0]>e[:,0].max()*.3,1]; return int(np.percentile(g,20)),int(np.median(g)),int(np.percentile(g,80))
def segs(i,sr=16000):
    y,_=librosa.load(f'raw/{i}.mp3',sr=sr); out=[]; cur=None
    for q in W[i]:
        if q['text'].startswith('[long'):
            if cur: out.append(cur); cur=None
            continue
        if q['text'].startswith('pause'): continue
        if cur is None: cur=[q['start'],q['end'],'']
        cur[1]=q['end']; cur[2]+=q['text']+' '
    if cur: out.append([cur[0],len(y)/sr,cur[2]])
    return y,sr,out
if __name__=='__main__':
    for n,i in [a.split('=') for a in sys.argv[1:]]:
        y,sr,S=segs(i); print(n)
        for a,b,t in S:
            x=y[int(a*sr):int(b*sr)]; P=np.abs(np.fft.rfft(x))**2; fr=np.fft.rfftfreq(len(x),1/sr); lo=P[(fr>60)&(fr<250)].sum()/P[fr>60].sum(); print(f'  {b-a:4.1f}s pitch {f0(x,sr)} low-end {lo:.2f}  {t[:75]}')
