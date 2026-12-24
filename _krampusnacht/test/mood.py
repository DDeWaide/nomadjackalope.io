# How long each tune plays during a bot night, and how often it changes
import sys; sys.path.insert(0,'/home/claude/krampus/v2/test')
from kn import *
with sync_playwright() as p:
    b,pg,logs=open_page(p,400,300); pg.add_script_tag(path='/home/claude/krampus/v2/test/bot.js'); pg.set_default_timeout(280000)
    pg.evaluate("window.MD={carols:0,fight:0,musicbox:0,changes:0,longest:{}};window.LASTM='';window.RUN=0;{const o=Snd.tick.bind(Snd);Snd.tick=(dt,q)=>{o(dt,q);if(q.title)return;const k={fight:'fight',indoors:'musicbox',calm:'carols'}[Snd.mood];MD[k]+=dt;RUN+=dt;if(k!==LASTM){MD.changes++;LASTM=k;RUN=0}MD.longest[k]=Math.max(MD.longest[k]||0,RUN)}};0")
    for sk in (.9,.4): print(sk,pg.evaluate(f"playNight({sk})")); print(pg.evaluate("(()=>{const f=v=>typeof v==='number'?+v.toFixed(1):v;const o={};for(const k in MD)o[k]=typeof MD[k]==='object'?Object.fromEntries(Object.entries(MD[k]).map(([a,b])=>[a,f(b)])):f(MD[k]);MD.carols=MD.fight=MD.musicbox=MD.changes=0;MD.longest={};return JSON.stringify(o)})()")); pg.evaluate("G.mode='title'")
    b.close()
