import numpy as np, subprocess, json, os
from scipy.signal import butter, sosfilt, resample_poly
SR=44100
def load(n,ch=1):
    r=subprocess.run(['ffmpeg','-v','error','-i',f'raw/{n}.mp3','-ac',str(ch),'-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout; a=np.frombuffer(r,np.float32).copy(); return a if ch==1 else a.reshape(-1,ch)
def filt(x,k,f,o=2): return sosfilt(butter(o,f,k,fs=SR,output='sos'),x,axis=0)
def pitch(x,r): # r<1 lower and longer
    n=int(len(x)/r); return np.interp(np.linspace(0,len(x)-1,n),np.arange(len(x)),x).astype(np.float32)
def trim(x,th=-34,pre=.012,post=.06):
    h=int(SR*.005); n=len(x)//h; e=np.sqrt((x[:n*h].reshape(n,h)**2).mean(1)+1e-12); db=20*np.log10(e/e.max()); a=np.where(db>th)[0]; return x[max(0,int(a[0]*h-pre*SR)):min(len(x),int(a[-1]*h+post*SR))]
def cut(x,a,b): return x[int(a*SR):int(b*SR)]
def fade(x,i=.004,o=.05): x=x.copy(); a,b=int(i*SR),min(len(x)//2,int(o*SR)); x[:a]*=np.linspace(0,1,a); x[-b:]*=np.linspace(1,0,b)**1.5; return x
def lev(x,db): # loudness of the busiest 200 ms, then soft limit
    h=int(SR*.2); e=np.sqrt(np.convolve(x**2,np.ones(min(h,len(x)))/min(h,len(x)),'same').max()+1e-12); y=x*10**(db/20)/e; return np.tanh(y*1.05)/1.05
def warm(x,lo=2.,drive=1.5): # body: lift the lows and add harmonics that small speakers can play
    b=filt(x,'low',220); return x+b*(lo-1)+.35*np.tanh(b*drive*4)*np.abs(b).max()
def add(*p): n=max(int(o*SR)+len(x) for x,o,g in p); y=np.zeros(n,np.float32); [y.__setitem__(slice(int(o*SR),int(o*SR)+len(x)),y[int(o*SR):int(o*SR)+len(x)]+x*g) for x,o,g in p]; return y
nz=lambda x:x/np.abs(x).max()
def thump(f0,f1,d,a=1.): t=np.arange(int(SR*d))/SR; f=f1+(f0-f1)*np.exp(-t*22); return (np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t*7/d)*a).astype(np.float32)
C={}
for g in ('m_long','f_long'): C[g]=[lev(fade(trim(load(f'{g}{i}'))[:int(SR*(2.3+i*.15))],.004,.5),-15) for i in (1,2,3,4)]
for g in ('m_short','f_short'): C[g]=[lev(fade(trim(load(f'{g}{i}')),.004,.12),-15) for i in (1,2,3,4)]
C['m_old']=[lev(fade(trim(load(f'm_old{i}'))[:int(SR*2.6)],.01,.5),-15) for i in (1,2,3,4)]
C['f_old']=[lev(fade(trim(load(f'f_old{i}'))[:int(SR*2.8)],.01,.4),-15) for i in (1,2,3,4)]
C['m_die']=[lev(fade(trim(load(f'm_die{i}'))[:int(SR*2.2)],.004,.5),-17) for i in (1,2,3,4)]
C['f_die']=[lev(fade(trim(load(f'f_die{i}'))[:int(SR*2.0)],.004,.5),-17) for i in (1,2,3,4)]
for g in ('m_yell','f_yell'): C[g]=[lev(fade(trim(load(f'{g}{i}'))[:int(SR*1.6)],.004,.25),-18) for i in (1,2,3,4)]
# eight different children: each voice is used by one or two of the seventeen
kid=[]
for n,a in (('k_girl1',0),('k_boy1',1.1),('k_girl2',0),('k_boy2',0),('k_girl3',0),('k_boy3',0),('k_girl4',0),('k_boy4',0)): kid.append(lev(fade(trim(load(n))[:int(SR*(a or 1.4))],.004,.12),-16))
C['kid']=kid; C['sack']=[lev(fade(warm(trim(load(f'k_sack{i}'))[:int(SR*1.7)],1.4),.01,.2),-18) for i in (1,2,3,4)]
C['growl']=[lev(fade(warm(trim(load(f'growl{i}')),1.6),.01,.3),-14) for i in (1,2,3)]
C['roar']=[lev(fade(warm(add((nz(pitch(trim(load(f'roar{i}')),.86)),0,1),(nz(trim(load('growl4'))),.05,.9)),1.5),.01,.6),-12) for i in (1,2,3)]
C['grunt']=[lev(fade(warm(trim(load(f'grunt{i}')),1.5),.004,.15),-15) for i in (1,2,3,4)]
hoof=[nz(trim(load(f'hoof{i}'),-26)) for i in (1,2,3,4)]
C['slash']=[lev(fade(warm(add((nz(trim(load(f'slash{i}'),-24)),0,1),(nz(trim(load('slash4'),-26)),0,.5),(thump(120,58,.22),0,.8)),1.3)),-13) for i in (1,2,3,4)]
rp=[(1,2.7,4.2),(2,2.35,3.6),(3,1.9,3.4),(4,2.5,3.8)]; bt=[nz(trim(load(f'bite{i}'),-28)) for i in (1,2)]
C['rip']=[lev(fade(warm(add((filt(nz(pitch(cut(load(f'rip{i}'),a,b),.8)),'low',7500),.03,.9),(bt[i%2],0,.75),(nz(trim(load('slash4'),-26)),.14,.7),(thump(110,50,.3),.1,.9)),1.5),.004,.25),-13) for i,a,b in rp]
C['splat']=[lev(fade(warm(add((filt(nz(pitch(trim(load(f'splat{i}'),-28),.78)),'low',7000),0,1),(thump(140,70,.14),0,.5)),1.4)),-17) for i in (1,2,3,4)]
sw=[nz(trim(load(f'swing{i}'),-28)) for i in (1,2,3)]
C['whip']=[lev(fade(warm(add((filt(nz(pitch(cut(load(f'whip{i}'),a,b),.82)),'low',8000),0,.9),(sw[i%3],0,.8),(sw[(i+1)%3],.38,.7)),1.3),.01,.3),-14) for i,a,b in ((1,.65,2.1),(2,.35,1.6),(3,1.1,2.4),(4,.85,2.2))]
C['lash']=[lev(fade(warm(add((nz(trim(load(f'lash{i}'),-24))[:int(SR*.5)],0,1),(thump(200,90,.1),.04,.6)),1.3)),-15) for i in (1,2,3)]
wh=[nz(filt(cut(load(f'whip{i}'),a,a+.5),'band',[250,3000])) for i,a in ((2,.4),(3,1.2),(4,1.2))]
C['swing']=[lev(fade(add((sw[i],0,1),(wh[i],.02,.5)),.02,.12),-17) for i in range(3)]
sl=[nz(trim(load(f'slam{i}'),-30)) for i in (1,2,3)]; C['slam']=[lev(fade(warm(x,1.2)),-14) for x in sl]
C['bite']=[lev(fade(warm(add((x,0,1),(thump(130,60,.2),.02,.7)),1.3),.004,.15),-13) for x in bt]
sm=[trim(load(f'smash{i}'),-30)[:int(SR*1.7)] for i in (1,2,3,4)]; C['smash']=[lev(fade(warm(add((nz(x),0,1),(thump(120,55,.25),0,.6)),1.4),.002,.35),-14) for x in sm]
C['stomp']=[lev(fade(warm(add((nz(trim(load(f'stomp{i}'))[:int(SR*1.3)]),0,.6),(sl[i],0,1),(nz(sm[i][:int(SR*.9)]),.02,.35),(thump(150,48,.5),0,1)),1.4),.002,.4),-10) for i in (1,2)]
st=[(1,.1),(1,1.1),(4,.2),(4,1.1),(2,.3),(3,.8)]; C['snow']=[]
for k,(i,a) in enumerate(st):
    x=load(f'snow{i}'); y=cut(x,a,a+.34); t=np.arange(len(y))/SR; y=nz(y)*np.minimum(1,t/.02)*np.exp(-t*7.5); C['snow'].append(lev(fade(add((y,0,1),(thump(95,52,.16),.01,.55)),.004,.08),-20))
C['hoof']=[lev(fade(warm(x[:int(SR*.45)],1.3)),-17) for x in hoof]
C['chain']=[lev(fade(filt(nz(pitch(cut(load(f'chain{i}'),a,a+.9),.72)),'low',6000),.01,.25),-24) for i,a in ((2,.7),(2,2.2),(1,.4),(3,.7),(4,1.4))]
C['jab']=[lev(fade(warm(add((nz(filt(trim(load(f'jab{i}'),-24),'low',6500))[:int(SR*.3)],0,.8),(thump(150,70,.14),0,.8)),1.4)),-16) for i in (1,2,3)]
C['door']=[lev(fade(warm(trim(load(f'door{i}'),-32)[:int(SR*1.2)],1.1),.002,.3),-14) for i in (1,2)]
C['bell']=[lev(fade(warm(add((nz(load('bell1')),0,1),(nz(pitch(load('bell2'),.94)),0,.5)),1.6),.002,2.5),-15)]
# things breaking: each gets a low thump and harmonics, so it has weight on a phone speaker
ck=[nz(trim(load(f'crack{i}'),-30)) for i in (1,2,3,4)]
C['glass']=[lev(fade(warm(add((filt(nz(trim(load(f'glass{i}'),-34)[:int(SR*1.3)]),'low',8500),0,1),(ck[i%4][:int(SR*.35)],0,.55),(thump(150,70,.16),0,.6)),1.4),.002,.35),-16) for i in (1,2,3,4)]
C['crack']=[lev(fade(warm(add((filt(nz(pitch(ck[i],.82)),'low',8500),0,1),(thump(140,62,.2),0,.7)),1.5),.002,.12),-14) for i in range(4)]
C['crump']=[lev(fade(warm(add((filt(nz(pitch(trim(load(f'crump{i}'),-30)[:int(SR*.8)],.85)),'low',6500),0,1),(thump(105,50,.24),.01,.8)),1.4),.004,.2),-14) for i in (1,2,3)]
C['stone']=[lev(fade(warm(add((nz(pitch(trim(load(f'stone{i}'),-30)[:int(SR*1.7)],.84)),0,1),(sl[i],0,.6),(thump(95,45,.35),.02,.7)),1.6),.003,.35),-13) for i in (1,2)]
C['tinkle']=[lev(fade(add((filt(nz(trim(load(f'tinkle{i}'),-32)),'low',9000),0,1),(filt(nz(pitch(trim(load(f'tinkle{i}'),-32),.7)),'low',7000),.03,.5)),.004,.3),-22) for i in (1,2,3)]
C['timber']=[lev(fade(warm(add((nz(pitch(load(f'timber{i}'),.88))[:int(SR*3.4)],0,1),(thump(70,40,.7),1.3,.8)),1.6),.01,.8),-13) for i in (1,2)]
C['knock']=[lev(fade(warm(add((nz(trim(load(f'knock{i}'),-30)),0,.7),(filt(nz(pitch(ck[i%4],.7)),'low',4500)[:int(SR*.3)],0,.55),(sl[i%3][:int(SR*.3)],0,.5)),1.3),.002,.1),-15) for i in (1,2,3,4)]
# loops: wrapped with spare seconds on both ends so a small decoding offset cannot click
def loop(x,db,xf=.6):
    n=int(xf*SR); w=np.linspace(0,1,n); y=x[n:].copy(); 
    if x.ndim==2: w=w[:,None]
    y[-n:]=y[-n:]*np.sqrt(1-w)+x[:n]*np.sqrt(w); r=np.sqrt((y**2).mean()); y=np.tanh(y*10**(db/20)/r); return y
L={'fire':loop(warm(load('fire1'),1.2),-21),'wind':loop(warm(load('wind1'),1.8),-24),'mob':loop(filt(warm(load('mob1'),1.),'low',5000),-23)}
G=int(.12*SR); out=[np.zeros(G,np.float32)]; pos=G; idx={}
for k,v in C.items():
    idx[k]=[]
    for x in v: idx[k].append([round(pos/SR,4),round(len(x)/SR,4)]); out+= [x.astype(np.float32),np.zeros(G,np.float32)]; pos+=len(x)+G
P=int(.25*SR); lp={}
for k,x in L.items(): y=np.concatenate([x[-P:],x,x[:P]]); lp[k]=[round((pos+P)/SR,4),round(len(x)/SR,4)]; out+=[y.astype(np.float32),np.zeros(G,np.float32)]; pos+=len(y)+G
a=np.concatenate(out); os.makedirs('../page',exist_ok=True)
def enc(x,ch,p,br): subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac',str(ch),'-i','-','-b:a',br,p],input=x.astype(np.float32).tobytes(),check=True); print(p,len(x)/SR,os.path.getsize(p)//1024,'KB')
enc(a,1,'../page/sfx.mp3','88k'); mus={}
marks=json.load(open('marks.json'))
for k,n,db,ch,br in (('calm','village',-18.5,2,'112k'),('fight','bells',-16.5,2,'112k'),('indoors','musicbox',-20.5,1,'80k')): # carols made by score.py; the last notes already ring on over the start
    p=subprocess.run(['ffmpeg','-v','error','-i',f'raw/mus_{n}.wav','-f','f32le','-ac','2','-ar',str(SR),'-'],capture_output=True).stdout; x=np.frombuffer(p,np.float32).reshape(-1,2); x=x if ch==2 else x.mean(1); b=filt(x,'low',160); x=x+.18*np.tanh(b*3); r=np.sqrt((x**2).mean()); y=np.tanh(x*10**(db/20)/r*.9)/.9; z=np.concatenate([y[-P:],y,y[:P]]); mus[k]=[.25,round(len(y)/SR,4)]; enc(z,ch,f'../page/{k}.mp3',br); print(k,'peak',round(float(np.abs(y).max()),2))
v=marks['village']; mus['wish']=v['wish']; mus['carols']=[0,v['rest'],v['deck'],v['wish'],v['tann']]
json.dump({'clips':idx,'loops':lp,'music':mus},open('../page/sfx.json','w')); print({k:len(v) for k,v in idx.items()})
