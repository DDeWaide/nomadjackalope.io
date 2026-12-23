"""Builds the home page from _home/src. Needs numpy, scipy, opencv-python-headless and Pillow.
   python3 _home/build.py                        writes ../index.html and the script, styles, logo and trail marks in ../home/
   python3 _home/build.py --copy DIR             writes a separate, private copy to DIR and leaves the site alone (its links point at nomadjackalope.io)
   python3 _home/build.py --copy DIR --open      the same, with window.NJ for art/pictures.py. Never put that one on the site"""
import json, os, pathlib, re, shutil, sys, cv2, numpy as np
from PIL import Image
R = pathlib.Path(__file__).resolve().parent; SITE = R.parent; HOME = SITE / 'home'
sys.path[:0] = [str(R / 'art/word'), str(R / 'art/jack')]
COPY = pathlib.Path(sys.argv[sys.argv.index('--copy') + 1]).resolve() if '--copy' in sys.argv else None
OPEN = '--open' in sys.argv
if OPEN and not COPY: sys.exit('--open only goes with --copy: it must not reach the site')

# the script: the files in src/ joined in order, with the map of the art and the pDoom reading of the day it was built
js = ''.join((R / 'src' / f).read_text() for f in sorted(os.listdir(R / 'src')) if f.endswith('.js'))
walk = ("/* NomadJackalope home page. Built from _home/src by _home/build.py; edit those files, not this one. */\n(() => {\n'use strict';\n"
        "const ART = document.currentScript.src.replace(/[^/]*$/, ''), READING = " + json.dumps(json.load(open(R / 'reading.json'))) + ", MAP = " + json.dumps(json.load(open(R / 'map.json')), separators=(',', ':')) + ";\n"
        + js + ("window.NJ = { World, Cast, Day, Page, V, Q, paint };\n" if OPEN else '') + "})();\n")

# the logo: the lettering of the splash art, traced to squares and coloured in the bands of the original
from trace import contours
import scipy.ndimage
hl=np.load(R/'art/word/half.npy'); c=cv2.imread(str(R/'art/word/crop.png'))[26:309,17:1242]; c=cv2.resize(cv2.medianBlur(c,7),(hl.shape[1],hl.shape[0]),interpolation=cv2.INTER_AREA)
ys,xs=np.where(hl); hl=hl[ys.min():ys.max()+1]; c=c[ys.min():ys.max()+1]; h,w=hl.shape; er=cv2.erode(hl,np.ones((3,3),np.uint8))
lab,n=scipy.ndimage.label(hl,np.ones((3,3))); J0=[k for k in range(1,n+1) if (np.where(lab==k)[1].min()>=74 and np.where(lab==k)[1].max()>90)]
isJ=np.isin(lab,J0)|((np.arange(w)[None,:]>=81)&(hl>0)); a=hl*(~isJ); b=hl*isJ
def path(q): return ''.join('M%d %d'%p[0]+''.join(('H%d'%y[0] if y[1]==x[1] else 'V%d'%y[1]) for x,y in zip(p,p[1:]))+'z' for p in contours(q))
def bands(q,i):
    s='';prev=None
    for y0 in range(0,h,3):
        k=(q[y0:y0+3]*er[y0:y0+3])>0
        if k.sum()<3: k=q[y0:y0+3]>0
        if k.sum()<1: continue
        col='#%02x%02x%02x'%tuple(int(v) for v in np.median(c[y0:y0+3][k],axis=0)[::-1]); s+='<stop offset="%.3f" stop-color="%s"/><stop offset="%.3f" stop-color="%s"/>'%(y0/h,col,min(1,(y0+3)/h),col)
    return f'<linearGradient id="{i}" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="{h}">{s}</linearGradient>'
LOGO=f'<svg class="logo" viewBox="0 0 {w} {h}" role="img" aria-label="NomadJackalope" shape-rendering="crispEdges"><defs>{bands(a,"lw")}{bands(b,"lc")}</defs><path fill="url(#lw)" fill-rule="evenodd" d="{path(a)}"/><path fill="url(#lc)" fill-rule="evenodd" d="{path(b)}"/></svg>'

# the trail map: one mark for each stop, in the order of the page
from sprites import ICONS, IL, bake
page = (R / 'src/index.html').read_text(); stops = re.findall(r'<section class="stop[^"]*" id="([^"]+)">\s*<h[12][^>]*>(.*?)</h[12]>', page)
assert len(stops) == page.count('<section class="stop'), 'every stop needs an id, and its heading right after the opening tag'
marks = np.hstack([bake(ICONS.get(i, ICONS['start']), IL) for i, _ in stops])[..., [2, 1, 0, 3]]
trail = '\n'.join(f'      <a href="#{i}" aria-label="{"Start" if k == 0 else name}"{" data-on" if k == 0 else ""}><i style="--n:{k}"></i></a>' for k, (i, name) in enumerate(stops))

html = page.replace('{{LOGO}}', LOGO).replace('{{TRAIL}}', trail).replace('{{STOPS}}', str(len(stops)))
if COPY:
    shutil.rmtree(COPY, ignore_errors=True); shutil.copytree(HOME, COPY / 'home', ignore=shutil.ignore_patterns('paper.css', 'strip.png')); HOME = COPY / 'home'
    about = 'The front page of NomadJackalope, a small studio of iPhone apps and browser games. Scrolling walks a pixel-art jackalope through a desert from sunset to the next dusk, past one scene for each app and game, with buttons to play or download them. A full list, support address and privacy links follow. A side-scrolling retro game style home page or landing page.'
    html = re.sub(r'(href|src)="/home/', r'\1="home/', html); html = re.sub(r'href="/(?!/)', 'href="https://nomadjackalope.io/', html); html = html.replace('<script src="/stats.js" async></script>\n', '').replace(', viewport-fit=cover', '')
    html = re.sub(r'<title>.*?</title>\n', '<title>NomadJackalope front page</title>\n<meta name="claude:search" content="' + about + '">\n', html)
HOME.mkdir(exist_ok=True); (HOME / 'walk.js').write_text(walk); shutil.copy(R / 'src/walk.css', HOME / 'walk.css')
if not COPY: shutil.copy(R / 'src/paper.css', HOME / 'paper.css')
(HOME / 'logo.svg').write_text(LOGO.replace('<svg class="logo"', '<svg xmlns="http://www.w3.org/2000/svg"')); Image.fromarray(marks).save(HOME / 'marks.png')
((COPY or SITE) / 'index.html').write_text(html); print('built', COPY or SITE, '%.1f KB page, %.0f KB in home/' % (len(html.encode()) / 1024, sum(f.stat().st_size for f in HOME.rglob('*') if f.is_file()) / 1024))
