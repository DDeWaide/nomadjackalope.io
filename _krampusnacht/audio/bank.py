# Measures every orchestra recording once: true pitch, where the note starts, how loud it is.  Writes bank.json
import glob,re,json,os,subprocess,numpy as np,librosa
from concurrent.futures import ProcessPoolExecutor
V='/home/claude/sgossner/vsco-2-ce/'; G='/home/claude/krampus/v2/audio/gm/'; N={'C':0,'D':2,'E':4,'F':5,'G':7,'A':9,'B':11}
SETS={'vln':'Strings/Violin Section/susVib','vlnS':'Strings/Violin Section/Spic','vlnP':'Strings/Violin Section/Pizz','vla':'Strings/Viola Section/susvib','vlaS':'Strings/Viola Section/spic','vc':'Strings/Cello Section/susvib','vcS':'Strings/Cello Section/spic','vcP':'Strings/Cello Section/pizzT','cb':'Strings/Solo Contrabass/SusVib','cbP':'Strings/Solo Contrabass/Pizz','harp':'Strings/Harp','horn':'Brass/F Horn/sus','tpt':'Brass/Trumpet/sus','tptS':'Brass/Trumpet/stac','tbn':'Brass/Tenor Trombone/sus','tbnS':'Brass/Tenor Trombone/stac','fl':'Woodwinds/Flute/susvib','ob':'Woodwinds/Oboe/Vib','cl':'Woodwinds/Clarinet/susLong','glock':'Percussion/Glock','timp':'Percussion/Timpani'}
def rd(f): r=subprocess.run(['ffmpeg','-v','error','-i',f,'-f','f32le','-ac','1','-ar','44100','-'],capture_output=True).stdout; return np.frombuffer(r,np.float32)
def one(a):
    k,f=a; x=rd(f); b=os.path.basename(f); m=re.search(r'(?:^|_)([A-G])(#|b)?(-?\d)(?:_|\.)',b) or re.match(r'([A-G])(b)?(\d)\.',b); nm=None
    if m: nm=N[m[1]]+(1 if m[2]=='#' else -1 if m[2]=='b' else 0)+12*(int(m[3])+1)
    e=np.sqrt(np.convolve(x**2,np.ones(441)/441,'same')); pk=e.max(); on=int(np.argmax(e>pk*.08)); on=max(0,on-220); s=x[on+int(.12*44100):on+int(.9*44100)]; p=None
    if len(s)>9000 and nm is not None:
        guess=nm+12 if k not in('harp','timp') and not f.startswith(G) else nm; lo=librosa.midi_to_hz(guess-15); hi=librosa.midi_to_hz(guess+15); hi=min(hi,11000)
        try: q=librosa.yin(s,fmin=max(28,lo),fmax=hi,sr=44100,frame_length=8192 if guess<48 else 4096); p=float(np.median(librosa.hz_to_midi(q)))
        except Exception as ex: p=None
    r=np.sqrt((x[on:on+int(.6*44100)]**2).mean()); v=re.search(r'_v(\d)',b); return dict(k=k,f=f,name=nm,pitch=p,on=on,rms=float(r),v=int(v[1]) if v else 1,len=round((len(x)-on)/44100,2))
if __name__=='__main__':
    J=[(k,f) for k,d in SETS.items() for f in sorted(glob.glob(V+d+'/*.wav'))]+[(d,f) for d in ('music_box','choir_aahs','voice_oohs','tubular_bells','celesta','church_organ') for f in sorted(glob.glob(G+d+'/*.mp3'))]
    with ProcessPoolExecutor(2) as ex: R=list(ex.map(one,J,chunksize=8))
    json.dump(R,open('bank.json','w'))
    for k in dict.fromkeys(r['k'] for r in R):
        q=[r for r in R if r['k']==k]; d=[r['pitch']-r['name'] for r in q if r['pitch'] is not None and r['name'] is not None]; print(k,len(q),'offset median',round(float(np.median(d)),2) if d else None,'spread',[round(float(x),1) for x in np.percentile(d,[5,95])] if d else None,'len',min(r['len'] for r in q),max(r['len'] for r in q),'v',sorted(set(r['v'] for r in q)),'names',min((r['name'] or 0) for r in q),max((r['name'] or 0) for r in q))
