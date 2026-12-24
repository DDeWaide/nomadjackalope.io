# How loud the tune is against everything else, and how loud each instrument is, stretch by stretch
import sys; import score; from orch import *; from scipy.signal import butter,sosfilt
A=sos=butter(2,[250,6000],'band',fs=SR,output='sos'); db=lambda x: 20*np.log10(np.sqrt((x**2).mean())+1e-9)
def run(n,marks):
    st={}; o_note,o_hit=Mix.note,Mix.hit; cur=['x']
    class M2(Mix):
        def __init__(s,sec): super().__init__(sec); s.st={}
        def put(s,x,t,g,pan,wet):
            k=cur[0]; b=s.st.setdefault(k,np.zeros((s.n,),np.float32)); i=max(0,int(t*SR)); y=x.mean(1)[:max(0,s.n-i)]*g; b[i:i+len(y)]+=y
        def note(s,k,*a,**q): cur[0]=k; o_note(s,k,*a,**q)
        def hit(s,f,*a,**q): cur[0]='*'+f.split('/')[-1].split('_')[0]; o_hit(s,f,*a,**q)
    score.Mix=M2; m,e,mk=getattr(score,n)(); T=marks(e,mk)
    print('==',n); ks=sorted(m.st); print('sec'.ljust(14),' '.join(k[:7].rjust(7) for k in ks))
    for a,b in zip(T,T[1:]): print(f'{a:5.0f}-{b:<5.0f}'.ljust(14),' '.join((f'{db(sosfilt(A,m.st[k][int(a*SR):int(b*SR)])):7.0f}' if np.abs(m.st[k][int(a*SR):int(b*SR)]).max()>0 else '      .') for k in ks))
run('village',lambda e,mk:[0,22.4,mk['rest'],mk['rest']+15,mk['rest']+22.5,mk['deck'],mk['deck']+14,mk['deck']+21,mk['wish'],mk['wish']+8.8,mk['wish']+17.5,e]); run('bells',lambda e,mk:[0,4.4,8.5,16.5,28.6,40.7,56.9,e]); run('musicbox',lambda e,mk:[0,32,e])
