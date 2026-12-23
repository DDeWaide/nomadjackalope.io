import json,glob,subprocess,os,re
from concurrent.futures import ThreadPoolExecutor
K=[('Old window pane','glass'),('Wooden fence rail','crack'),('Big packed snowman','crump'),('Low stone wall','stone'),('Glass Christmas ornaments','tinkle'),('Enormous old fir','timber'),('Giant claw striking','knock'),('Adult man screaming','m_long'),('Adult woman screaming','f_long'),('Adult man short','m_short'),('Adult woman short','f_short'),('Elderly man','m_old'),('Older woman','f_old'),('Man collapsing','m_die'),('Woman collapsing','f_die'),('Angry villager man','m_yell'),('Furious woman','f_yell'),('Little girl','k_girl'),('Little boy','k_boy'),('Muffled','k_sack'),('Huge demon beast','growl'),('Gigantic horned','roar'),('Large monster exertion','grunt'),('Claws slashing','slash'),('Horror gore','rip'),('Thick liquid','splat'),('Heavy iron chain swung','whip'),('Bundle of birch','lash'),('Massive heavy arm','swing'),('Heavy body slammed','slam'),('Giant monster jaws','bite'),('Wooden chair','smash'),('Single heavy footstep','snow'),('Single heavy hoof','hoof'),('Large crackling','fire'),('Cold winter','wind'),('Angry mob','mob'),('Single deep church','bell'),('Heavy old wooden door','door'),('Heavy iron chains jingling','chain'),('Gigantic foot','stomp'),('Pitchfork','jab'),('Sinister Alpine','mus_calm'),('Brutal dark','mus_fight')]
jobs=[];n={}; ONLY=__import__('sys').argv[1:]
for f in sorted(glob.glob('/tmp/claude-tool-results/*/*.txt')):
    try: d=json.load(open(f))
    except Exception: continue
    if 'generation_links' not in d or 'media' not in d: continue
    P={m['generation_id']:m for m in d['media']}
    for g in d['generation_links']:
        m=P.get(g['generation_id']); 
        if not m: continue
        nm=next((b for a,b in K if m['prompt'].startswith(a)),None)
        if not nm or (ONLY and nm not in ONLY) or any(j[3]==g['generation_id'] for j in jobs): continue
        n[nm]=n.get(nm,0)+1; jobs.append((nm+str(n[nm]),g['download_url'],g.get('fallback_download_url'),g['generation_id']))
def go(j):
    p=f'raw/{j[0]}.mp3'
    for u in j[1:3]:
        if u and subprocess.run(['curl','-sSfL','-m','60','-o',p,u],capture_output=True).returncode==0 and os.path.getsize(p)>2000: return j[0],os.path.getsize(p)
    return j[0],0
with ThreadPoolExecutor(6) as e: r=list(e.map(go,jobs))
print(len(r),'files',sum(x[1] for x in r)//1024,'KB; failed:',[x[0] for x in r if not x[1]]); print(n)
M=json.load(open('manifest.json')) if os.path.exists('manifest.json') else {}; M.update({j[0]:j[3] for j in jobs}); json.dump(M,open('manifest.json','w'))
