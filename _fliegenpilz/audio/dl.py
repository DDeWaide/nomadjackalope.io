import json,sys,subprocess,glob,os
f=sys.argv[1]; d=json.load(open(f)); 
for g in d.get('generation_links',[]):
    p=f"raw/{g['generation_id']}.mp3"
    if not os.path.exists(p):
        r=subprocess.run(['curl','-sS','-m','90','-L','-o',p,'-w','%{http_code} %{size_download}',g['download_url']],capture_output=True,text=True); print(g['generation_id'],r.stdout,r.stderr[:120])
W={}
for m in d.get('media',[]):
    if m.get('words'): W[m['generation_id']]=m['words']
if W:
    old=json.load(open('words.json')) if os.path.exists('words.json') else {}; old.update(W); json.dump(old,open('words.json','w'))
print([ (s['id'],s['status'],s.get('duration_secs')) for s in d['generations']])
