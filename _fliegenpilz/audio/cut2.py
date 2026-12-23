import librosa,numpy as np,json,soundfile as sf,subprocess,os,sys,warnings; warnings.filterwarnings('ignore')
sys.path.insert(0,'.'); from pitch2 import f0,segs
SR=44100; W=json.load(open('words.json')); clips={}
def load(i): return librosa.load(f'raw/{i}.mp3',sr=SR)[0]
def trim(x,db=-46,pre=.02,post=.12,rel=38):
    e=librosa.feature.rms(y=x,frame_length=1024,hop_length=256)[0]; L=20*np.log10(e+1e-6); m=np.where(L>max(db,L.max()-rel))[0]; a=max(0,int(m[0]*256-pre*SR)); b=min(len(x),int((m[-1]+4)*256+post*SR)); return x[a:b]
def fin(x,peak=.89,rms=None):
    x=x.copy(); n=int(.005*SR); x[:n]*=np.linspace(0,1,n); k=min(int(.05*SR),len(x)//4); x[-k:]*=np.linspace(1,0,k)
    if rms: e=librosa.feature.rms(y=x,frame_length=4096,hop_length=1024)[0]; r=np.sqrt(np.mean(np.sort(e)[-max(1,len(e)//3):]**2)); x=np.tanh(x*rms/r*1.05)/1.05
    return x*min(1,peak/np.abs(x).max()) if rms else x*peak/np.abs(x).max()
def ff(x,af):
    sf.write('/tmp/i.wav',x,SR); subprocess.run(['ffmpeg','-y','-v','error','-i','/tmp/i.wav','-af',af,'-ar',str(SR),'/tmp/o.wav'],check=True); return sf.read('/tmp/o.wav')[0].astype(np.float32)
def big(x,target,keep=.55): # lower him to the target pitch: up to 16% by a larger body, the rest by pitch alone
    p0=f0(librosa.resample(x,orig_sr=SR,target_sr=16000),16000); m=p0[1] if p0 else target; r=float(np.clip(target/m,.56,.97)); f=max(r,.84); p=r/f; af=[]
    if p<.985: af.append(f'rubberband=pitch={p:.4f}:formant=preserved:pitchq=quality:window=standard')
    af+=[f'asetrate={int(SR*f)}',f'aresample={SR}',f'atempo={(1/f)**keep:.4f}','highpass=f=45','equalizer=f=125:t=q:w=0.9:g=4.5','equalizer=f=420:t=q:w=1.2:g=-2','equalizer=f=2600:t=q:w=1:g=2','acompressor=threshold=-20dB:ratio=2.5:attack=8:release=120:makeup=2']
    y=ff(x,','.join(af)); q=f0(librosa.resample(y,orig_sr=SR,target_sr=16000),16000); return y,m,(q[1] if q else 0)
V=[('v0','cvC1hrghqw1gPM9DTpAK',[108]*12),('v1','tMBtWv0hoBLB6r4uUNgE',[118,128,128,135,142,135,112,135,135,120]),('v2','xqk8ud1KfuRXe0Hu9Oi4',[165,172,170,120,140,170,125,180,115]),('v3','1ipkztrLn21oTXYKpm5n',[135,108,118,140,128,135,130,118,118,135]),('vg','lQ0BxoG1XxyukPFZmVzZ',[130,140,120,130,125,100])]
for s,i,T in V:
    y,_,S=segs(i,SR)
    for k,(a,b,t) in enumerate(S):
        nx=S[k+1][0] if k+1<len(S) else len(y)/SR; pe=S[k-1][1]+.15 if k else 0; q=a-.05
        while q>pe and a-q<.4 and 20*np.log10(np.sqrt(np.mean(y[max(0,int((q-.01)*SR)):int((q+.01)*SR)+1]**2))/np.abs(y).max()+1e-6)>-46: q-=.01
        x=trim(y[int(max(0,q-.02)*SR):int(min(nx-.05,b+.35)*SR)]); z,m0,m1=big(x,T[k]); clips[f'{s}_{k}']=fin(z,.9,.13 if s=='vg' else .18); print(f'{s}_{k}',f'{len(z)/SR:.2f}s',m0,'->',m1,t[:60])
y=load('dqaStJjst1PoU0NdNQWc'); S=json.load(open('santa_seg.json')); G=[(1,1,112,'ho slow'),(2,2,115,'ho slow 2'),(3,3,122,'ho'),(4,4,118,'ho'),(5,5,120,'ho'),(6,7,125,'ho, Merry Christmas'),(8,8,130,'Fly my beauties'),(9,9,145,'Wahoo ho ho'),(10,10,140,'Down the chimney'),(11,11,120,'ho to giggle'),(12,12,135,'Bullseye'),(13,13,138,'Right down the middle'),(14,15,112,'Sleep tight'),(16,16,160,'Wheee'),(17,17,108,'Ho. Ho. Ho.'),(18,18,138,'Merry Christmas to all')]
for k,(a,b,t,n) in enumerate(G):
    x=trim(y[int(max(0,S[a][0]-.06)*SR):int((S[b][1]+.2)*SR)]); z,m0,m1=big(x,t); clips[f'v4_{k}']=fin(z,.92,.2); print(f'v4_{k}',f'{len(z)/SR:.2f}s',m0,'->',m1,n)
def hits(y,n,L,sep,pre=.025,db=None):
    h=256; o=librosa.onset.onset_strength(y=y,sr=SR,hop_length=h); e=librosa.feature.rms(y=y,frame_length=1024,hop_length=h)[0]; sc=o[:len(e)]/o.max()*.5+e[:len(o)]/e.max(); c=[]
    for i in np.argsort(-sc):
        if all(abs(i-j)*h/SR>sep for j in c): c.append(i)
        if len(c)>=n: break
    r=[]
    for i in sorted(c):
        k=max(0,i-int(.12*SR/h)); g=e[k:i+1]; q=k+int(np.argmax(g>g.max()*.25)); a=max(0,int(q*h-pre*SR)); x=y[a:a+int(L*SR)].copy(); f=int(.5*len(x)); x[-f:]*=np.linspace(1,0,f)**1.5; r.append(x)
    return r
def quiet(x,fl): return ff(x,f'afftdn=nr=18:nf={fl}')
def lay(*p):
    n=max(int(d*SR)+len(x) for x,g,d in p); o=np.zeros(n,np.float32)
    for x,g,d in p: a=int(d*SR); o[a:a+len(x)]+=x/np.abs(x).max()*g
    return o
old=hits(load('wcq1ExveTnCKNt0sZKLk'),6,.42,.6); new=hits(load('U2yzm8CpPTAxY1VvAo0O'),3,.95,1.2)
for k in range(6): n=new[k%3]; n=librosa.resample(n,orig_sr=SR,target_sr=int(SR*(1.0 if k<3 else 1.09))); clips[f'chop_{k}']=fin(lay((n,1,0),(old[k],.45,0)),.9)
for k,x in enumerate(hits(quiet(load('TEK0wYYSgnrxc9uN5Vc5'),-62),7,.46,.7)): clips[f'leaf_{k}']=fin(x,.8)
for k,x in enumerate(hits(quiet(load('p868fFjgrX9jv9ABGUSP'),-56),7,.5,.7)): clips[f'snow_{k}']=fin(x,.8)
for k,x in enumerate(hits(load('oTqOnVB4GU2H1I8qX2pb'),5,.85,.8)): clips[f'bell_{k}']=fin(x,.8)
lo=hits(load('cTytqzk1KNiG3Vaa95tU'),2,.5,.4)+hits(load('j8Sp1hadCCUNlECEVEz2'),4,.34,.5)
for k,x in enumerate(lo): clips[f'log_{k}']=fin(x,.85)
for k,x in enumerate(hits(load('QoaiSmLhX702EsRq7i4M'),3,.55,.5)): clips[f'crack_{k}']=fin(lay((x,.8,0),(new[k],1,0)),.92)
for k,i in enumerate(('5XsCBlynNORAAS8THd5Y','kdcYFdL6cRzkweUN5oP2')):
    x=load(i); e=librosa.feature.rms(y=x,frame_length=2048,hop_length=512)[0]; pk=int(np.argmax(e>e.max()*.55))*512/SR; a=max(0,pk-1.18); z=x[int(a*SR):int((pk+2.0)*SR)].copy(); f=int(.9*SR); z[-f:]*=np.linspace(1,0,f); z=ff(z,'bass=g=5:f=80'); clips[f'fall_{k}']=fin(z,.95); print('fall',k,'crash at',round(pk,2),'cut from',round(a,2))
for s,(i,a,b) in {'pop_0':('GoFrDdGSWchhp4FZXWp5',.62,2.3),'grunt_0':('j9hS2uhJx8NmvSBMmEdx',5.35,6.75),'drop_0':('88SYcGp4CGEFCD0dRo5S',.55,1.5),'thump_0':('swc5RmIHdKGXgnFDWua8',.85,1.35),'ding_0':('4tTPSvpTFGlptnBmp79D',.18,2.3),'squirrel_0':('RZAQM20m4hb7dZCKqAC4',.1,.95),'owl_0':('RZAQM20m4hb7dZCKqAC4',2.75,3.6),'got_0':('m0or9GVmSzRQjUS59Zxm',.95,2.9),'gift_0':('Q4pSIsLtZfFtSNF6MpJC',.15,1.6)}.items(): clips[s]=fin(load(i)[int(a*SR):int(b*SR)],.85)
clips['glass_0']=fin(ff(load('bRLt5aYc5KByZQHlqaNY'),'afftdn=nr=20:nf=-60'),.75); w=load('n4nuXFpOp1EEvxpRWy1W')[int(.2*SR):int(1.7*SR)]; c=trim(load('gYrfXbxyMx1Ywiu2l7GA'),-90); clips['chim_0']=fin(lay((w,1,0),(c,.55,.12)),.9)
for s,i in {'munch_0':'cGZvXyq82BYLCtdMkadE','shimmer_0':'8ngQNrZzhmKvTLvi9ROw','shimmer_1':'50nnUO5x9bUiZjf1D5EI','bolt_0':'ssyzClIVOX1UpNUdfWd9','rope_0':'jMmetfaebs4DmUK0WsZz','hammer_0':'LHwanmef5EOLkWX3wzy2','reward_0':'xGUpr2g8GhfegyOoL1Dg','reward_1':'LtjUvdjQBkiLLaIkxXQP','bonk_0':'I8PWY5QU0PNw3veXHxwC','riser_0':'ge08IieMmGOAiDklTE7J','church_0':'1JmLsETmOlnKaXamIEdZ','stage_1':'BDB3us85CbLG8FdTtXNU','stage_2':'vNWQ92KWOQt7SOfJsqqZ','stage_3':'PeU2X15SlCeptz4rqzxn','stage_4':'D5qVVQOoFptckshmQyln'}.items(): clips[s]=fin(trim(load(i),-60),.88)
isv=lambda k:k[0]=='v'
for name,sel,br in (('voice',isv,'96k'),('sfx',lambda k:not isv(k),'112k')):
    out=[np.zeros(int(.1*SR))]; m={}; t=.1
    for k,x in clips.items():
        if sel(k): m[k]=[round(t,3),round(len(x)/SR,3)]; out+=[x,np.zeros(int(.12*SR))]; t+=len(x)/SR+.12
    sf.write(f'/tmp/{name}.wav',np.concatenate(out),SR); subprocess.run(['ffmpeg','-y','-v','error','-i',f'/tmp/{name}.wav','-ac','1','-b:a',br,f'out/{name}.mp3']); json.dump(m,open(f'out/{name}.json','w'),separators=(',',':')); print(name,round(t,1),'s',os.path.getsize(f'out/{name}.mp3')//1024,'KB')
