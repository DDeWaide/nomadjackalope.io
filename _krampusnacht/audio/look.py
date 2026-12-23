import subprocess,numpy as np,glob,os
def load(p,sr=32000):
    r=subprocess.run(['ffmpeg','-v','error','-i',p,'-ac','1','-ar',str(sr),'-f','f32le','-'],capture_output=True).stdout; return np.frombuffer(r,np.float32),sr
for p in sorted(glob.glob('raw/*.mp3')):
    x,sr=load(p); h=int(sr*.02); n=len(x)//h; e=np.sqrt((x[:n*h].reshape(n,h)**2).mean(1)+1e-12); db=20*np.log10(e/e.max()); act=np.where(db>-30)[0]; seg=np.split(act,np.where(np.diff(act)>6)[0]+1); S=np.abs(np.fft.rfft(x*np.hanning(len(x))))**2; f=np.fft.rfftfreq(len(x),1/sr); c=(S*f).sum()/S.sum(); lo=S[f<200].sum()/S.sum()
    # rough pitch of the loudest half second
    i=int(np.argmax(np.convolve(e,np.ones(15),'same')))*h; w=x[max(0,i-4096):i+4096]; ac=np.correlate(w,w,'full')[len(w)-1:]; a,b=int(sr/1400),int(sr/70); pk=a+np.argmax(ac[a:b]); 
    print(f"{os.path.basename(p)[:-4]:11s} {len(x)/sr:5.1f}s peak{np.abs(x).max():.2f} centroid{c:5.0f} low{lo*100:3.0f}% f0~{sr/pk:4.0f}({ac[pk]/ac[0]:.2f}) parts:"+' '.join(f"{s[0]*.02:.1f}-{s[-1]*.02:.1f}" for s in seg[:9]))
