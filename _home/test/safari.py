"""Opens the page in WebKit (the engine inside Safari), on a virtual screen: apt-get install webkit2gtk-driver xvfb, pip install selenium. Site served on port 8300."""
import pathlib; pathlib.Path('shots').mkdir(exist_ok=True)
import os, subprocess, sys, time, json, base64
from selenium import webdriver
from selenium.webdriver.webkitgtk.options import Options
from selenium.webdriver.webkitgtk.service import Service
os.environ.update(DISPLAY=':77', LIBGL_ALWAYS_SOFTWARE='1', WEBKIT_DISABLE_SANDBOX_THIS_IS_DANGEROUS='1', no_proxy='127.0.0.1,localhost', NO_PROXY='127.0.0.1,localhost')
x=subprocess.Popen(['Xvfb',':77','-screen','0','1400x1250x24','+extension','GLX'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1.5)
o=Options(); o.binary_location='/usr/lib/x86_64-linux-gnu/webkit2gtk-4.1/MiniBrowser'; o.add_argument('--automation')
d=None
try:
    d=webdriver.WebKitGTK(options=o,service=Service('/usr/bin/WebKitWebDriver')); d.set_page_load_timeout(60)
    print('engine:',d.capabilities.get('browserName'),d.capabilities.get('browserVersion'))
    for name,w,h in (('ipad',820,1180),('phone',430,820)):
        d.set_window_rect(0,0,w,h); d.get('http://127.0.0.1:8300/index.html'); time.sleep(4)
        r=d.execute_script("""const c=document.querySelector('#scene'),g=c.getContext('webgl'),i=g&&g.getExtension('WEBGL_debug_renderer_info');return {inner:[innerWidth,innerHeight],walking:document.documentElement.className,canvas:[c.width,c.height,c.style.width,c.className],gl:!!g&&!g.isContextLost(),hw:i?g.getParameter(i.UNMASKED_RENDERER_WEBGL):'',err:g?g.getError():-1,over:document.documentElement.scrollWidth-innerWidth,fonts:[...document.fonts].map(f=>f.family+':'+f.status),ua:navigator.userAgent}"""); print(name,json.dumps(r))
        for s in (0,1,2,4,5,10):
            d.execute_script("const w=document.querySelector('.walk'),k=(w.offsetHeight-document.querySelector('.stage').clientHeight)/(w.querySelectorAll('.stop').length-1);scrollTo({top:w.offsetTop+arguments[0]*k,behavior:'instant'})",s); time.sleep(2.2); d.save_screenshot(f'shots/s_{name}_{s}.png')
        d.execute_script("document.querySelector('#everything').scrollIntoView({behavior:'instant'})"); time.sleep(1); d.save_screenshot(f'shots/s_{name}_list.png')
        f=d.execute_async_script("""const done=arguments[0],w=document.querySelector('.walk'),k=(w.offsetHeight-innerHeight)/(w.querySelectorAll('.stop').length-1);let n=0,t0=performance.now(),worst=0,last=t0;(function f(t){worst=Math.max(worst,t-last);last=t;scrollTo({top:(n/90)*k*3,behavior:'instant'});if(++n<90)requestAnimationFrame(f);else done({fps:Math.round(90000/(performance.now()-t0)),worst:Math.round(worst)})})(t0)"""); print('  while scrolling (software graphics):',f)
finally:
    if d: d.quit()
    x.terminate()
