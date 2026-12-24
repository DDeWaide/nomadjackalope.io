"""Measures every sample once: real pitch, when it starts to sound, how loud it is. Writes bank.json."""
import glob, os, re, json, numpy as np, soundfile as sf, librosa, warnings; warnings.filterwarnings('ignore')
from multiprocessing import Pool
V='/home/claude/lib_audio/vsco/'; F='/home/claude/lib_audio/fluid/'
I={ # name: (folder, pattern, octave shift of the file names, lowest f0, highest f0)
'vln':('Strings/Violin Section/susVib','v2',12,170,1400),'vlnq':('Strings/Violin Section/susVib','v1',12,170,1400),'vlnS':('Strings/Violin Section/Spic','v2',12,170,1400),'vlnP':('Strings/Violin Section/Pizz','v2',12,170,1400),
'vla':('Strings/Viola Section/susvib','v2',12,115,1200),'vlaS':('Strings/Viola Section/spic','v2',12,115,1200),'vlaP':('Strings/Viola Section/pizz','',12,115,1200),
'vc':('Strings/Cello Section/susvib','v3',12,58,720),'vcq':('Strings/Cello Section/susvib','v1',12,58,720),'vcS':('Strings/Cello Section/spic','',12,58,720),'vcP':('Strings/Cello Section/pizzT','',12,58,720),
'cb':('Strings/Solo Contrabass/SusVib','v3',12,38,270),'cbP':('Strings/Solo Contrabass/Pizz','v1',12,38,270),
'harp':('Strings/Harp','',12,45,3000),
'horn':('Brass/F Horn/sus','v2',12,50,750),'hornf':('Brass/F Horn/sus','v3',12,50,750),'hornS':('Brass/F Horn/stac','v2',12,50,750),
'tpt':('Brass/Trumpet/susvib','v2',12,160,1100),'tptS':('Brass/Trumpet/stac','v2',12,160,1100),
'tbn':('Brass/Tenor Trombone/sus','v2',12,55,380),'tbnS':('Brass/Tenor Trombone/stac','v2',12,55,380),
'tuba':('Brass/Tuba/sus','v2',12,42,190),'tubaS':('Brass/Tuba/stac','v2',12,42,190),
'fl':('Woodwinds/Flute/susvib','',12,240,2200),'flS':('Woodwinds/Flute/stac','v2',12,240,2200),'ob':('Woodwinds/Oboe/Vib','v3',12,220,1500),'cl':('Woodwinds/Clarinet/susLong','v2',12,130,1600),'clS':('Woodwinds/Clarinet/stac','v2',12,130,1600),
'bn':('Woodwinds/Bassoon/vib','v2',12,55,560),'bnS':('Woodwinds/Bassoon/stac','v2',12,55,560),'pic':('Woodwinds/Piccolo/Sus','',12,500,4300),
'glock':('Percussion/Glock','',12,600,5000),'tb':('Percussion','TB_hit',12,200,1500),'organ':('Keys/Organ/Quiet','Man3',0,60,2200),'pedal':('Keys/Organ/Quiet','Pedal',0,30,400)}
N={'C':0,'C#':1,'Db':1,'D':2,'D#':3,'Eb':3,'E':4,'F':5,'F#':6,'G':7,'G#':8,'Ab':8,'A':9,'A#':10,'Bb':10,'B':11}
def one(a):
    k,f,named,lo,hi=a; y,sr=sf.read(f,always_2d=True); 
    if sr!=44100: y=np.stack([librosa.resample(y[:,c],orig_sr=sr,target_sr=44100) for c in range(y.shape[1])],1); sr=44100
    m=y.mean(1); e=np.sqrt(np.convolve(m**2,np.ones(220)/220,'same')); pk=e.max(); on=int(np.argmax(e>pk*.03)); w=e[on:on+int(.45*sr)]; early=w.max(); sp=int(np.argmax(w>early*.55)); a0=on+int(.12*sr); seg=m[a0:a0+int(1.2*sr)]
    if len(seg)<4000: seg=m[on:on+int(.6*sr)]
    n0=named
    try:
        f0=librosa.yin(seg,fmin=max(32,lo*.8),fmax=min(5000,hi*1.3),sr=sr,frame_length=4096 if lo<120 else 2048); f0=float(np.median(f0)); d=69+12*np.log2(f0/440)
    except Exception: d=named if named is not None else 60
    lv=float(np.sqrt((m[on+sp:on+sp+int(.35*sr)]**2).mean())+1e-9); return dict(i=k,f=f,named=n0,heard=round(d,2),on=on,sp=sp,lv=lv,dur=round((len(m)-on)/sr,2))
if __name__=='__main__':
    J=[]
    for k,(d,p,o,lo,hi) in I.items():
        for f in sorted(glob.glob(V+d+'/*.wav')):
            b=os.path.basename(f)
            if p and p not in b: continue
            t=re.findall(r'(?<![A-Za-z])([A-G]#?)(\d)(?!\d)',b.replace('_','  ')); named=N[t[0][0]]+12*(int(t[0][1])+1)+o if t and k not in('organ','pedal') else None; J.append((k,f,named,lo,hi))
    for k in ('celesta','music_box','choir_aahs'):
        for f in sorted(glob.glob(F+k+'_*.mp3')): t=re.search(r'_([A-G][b#]?)(\d)\.mp3',f); J.append((k,f,N[t[1]]+12*(int(t[2])+1),60,5000))
    with Pool(2) as p: R=p.map(one,J,chunksize=8)
    json.dump(R,open('bank.json','w'))
    import collections; C=collections.defaultdict(list)
    for r in R: C[r['i']].append(r)
    for k,L in C.items(): 
        off=[round(r['heard']-r['named'],1) if r['named'] is not None else None for r in L]; print(f"{k:10s} n={len(L):2d} range {min(r['named'] or round(r['heard']) for r in L)}-{max(r['named'] or round(r['heard']) for r in L)} heard-named {off} speak ms {[round(r['sp']/44.1) for r in L][:8]}")
