import librosa,numpy as np,soundfile as sf,subprocess,json,os
SR=44100
B={'autumn':('SLTI9EiXpzc8UTECL13J',.10),'winter':('2Vn2SPwB5HWQ1fEYaHK9',.10),'fire':('SIwEqLw7TwY7PfqLG4Xx',.11),'wind':('45B38lxrhp2IIjaZflgn',.12),'sled':('86IpeOuThIax6mDUhitA',.13),'sneak':('ZGAUAMUlINRnARJ0Ej5k',.12)}
out=[np.zeros(4410)]; t=.1; m={}
for k,(i,r) in B.items():
    x=librosa.load(f'raw/{i}.mp3',sr=SR)[0]; x=x[int(.05*SR):-int(.05*SR)]; f=int(.6*SR); a=np.linspace(0,1,f); y=x[:-f].copy(); y[:f]=x[:f]*np.sqrt(a)+x[-f:]*np.sqrt(1-a); y*=r/np.sqrt((y**2).mean()); y=np.tanh(y*1.1)/1.1
    p=int(.25*SR); z=np.concatenate([y[-p:],y,y[:p]]); m[k]=[round(t+.12,3),round(len(y)/SR,5)]; out+=[z,np.zeros(4410)]; t+=len(z)/SR+.1; print(k,len(y)/SR)
sf.write('/tmp/beds.wav',np.concatenate(out),SR); subprocess.run('ffmpeg -y -v error -i /tmp/beds.wav -ac 1 -b:a 80k out/beds.mp3',shell=True); json.dump(m,open('out/beds.json','w'),separators=(',',':'))
M=[('m6','tyIiZuUHqQ6CAzVRgWGa','volume=0dB'),('m0','ff7pR55JwRupkhXDAL6c','volume=4dB'),('m1','xWSsyVdkkPGhyRQD6er0','volume=1.5dB'),('m2','DLj3nrYPdqo952KyMF4j','acompressor=threshold=-34dB:ratio=2.6:attack=12:release=320:makeup=5,volume=5.5dB'),('m3','spOoefyANSaFmOJim7pL','volume=0dB'),('m4','BZtS7ilL54uFYEoyfVIv','volume=0dB'),('m5','50cIsnwozVLnOH4jVsVW','acompressor=threshold=-30dB:ratio=2:attack=20:release=400:makeup=3,volume=0dB')]
for n,i,f in M:
    subprocess.run(['ffmpeg','-y','-v','error','-i',f'raw/{i}.mp3','-af',f+',alimiter=limit=0.92:level=false','-b:a','112k',f'out/{n}.mp3']); r=subprocess.run(['ffmpeg','-i',f'out/{n}.mp3','-af','ebur128','-f','null','-'],capture_output=True,text=True).stderr; I=[l for l in r.split('\n') if ' I: ' in l][-1].strip(); LR=[l for l in r.split('\n') if 'LRA:' in l][-1].strip(); print(n,I,LR,os.path.getsize(f'out/{n}.mp3')//1024,'KB')
y=librosa.load('raw/4tTPSvpTFGlptnBmp79D.mp3',sr=SR)[0][int(.25*SR):int(1.2*SR)]; S=np.abs(np.fft.rfft(y*np.hanning(len(y)),1<<17)); fr=np.fft.rfftfreq(1<<17,1/SR); top=[]
for j in np.argsort(-S):
    if all(abs(fr[j]-q)>40 for q,_ in top): top.append((fr[j],S[j]/S.max()))
    if len(top)>7: break
print('ding partials',[(round(a),round(float(b),2)) for a,b in top])
