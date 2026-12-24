"""Turns the built artifact page into the page nomadjackalope.io serves.
usage: python3 _fliegenpilz/tools/build_site.py PAGE_FOLDER    (PAGE_FOLDER holds the built index.html and the folder a/)"""
import sys, re, shutil, pathlib
page = pathlib.Path(sys.argv[1]); out = pathlib.Path(__file__).resolve().parents[2] / 'fliegenpilz'; (out / 'a').mkdir(parents=True, exist_ok=True)
for f in (page / 'a').iterdir(): shutil.copy2(f, out / 'a' / f.name)
for f in (out / 'a').iterdir():
    if not (page / 'a' / f.name).exists(): print('no longer used, removed:', f.name); f.unlink()
h = (page / 'index.html').read_text()
def swap(a, b, n=1):
    global h
    assert h.count(a) == n, (h.count(a), a[:80]); h = h.replace(a, b)
DESC = "A woodsman, a forest and twelve red mushrooms. Chop wood, sneak up on reindeer and turn, bite by bite, into Santa Claus. Then fly and drop presents down forty chimneys. A psychedelic Christmas game, free in your browser."
HEAD = f'''<title>Fliegenpilz: how the woodsman became Santa Claus</title>
<meta name="description" content="{DESC}">
<link rel="canonical" href="https://nomadjackalope.io/fliegenpilz/">
<meta name="theme-color" content="#1c140c">
<meta property="og:type" content="website">
<meta property="og:site_name" content="NomadJackalope">
<meta property="og:title" content="Fliegenpilz: how the woodsman became Santa Claus">
<meta property="og:description" content="{DESC}">
<meta property="og:url" content="https://nomadjackalope.io/fliegenpilz/">
<meta property="og:image" content="https://nomadjackalope.io/fliegenpilz/og.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="A bearded woodsman with an axe in an autumn forest, beside giant red mushrooms with white patches">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" type="image/png" href="/fliegenpilz/icon.png">
<link rel="apple-touch-icon" href="/fliegenpilz/apple-touch-icon.png">
<meta name="apple-mobile-web-app-title" content="Fliegenpilz">'''
swap('<title>Fliegenpilz</title>', HEAD)
h, n = re.subn(r'<meta name="claude:search"[^>]*>\n', '', h); assert n == 1
h, n = re.subn(r'<link rel="stylesheet" href="https://fonts\.googleapis\.com[^>]*>', '''<style>
@font-face{font-family:"UnifrakturCook";font-weight:700;font-display:swap;src:url("/fliegenpilz/fonts/unifrakturcook-latin-700-normal.woff2") format("woff2")}
@font-face{font-family:"Fondamento";font-style:normal;font-display:swap;src:url("/fliegenpilz/fonts/fondamento-latin-400-normal.woff2") format("woff2")}
@font-face{font-family:"Fondamento";font-style:italic;font-display:swap;src:url("/fliegenpilz/fonts/fondamento-latin-400-italic.woff2") format("woff2")}
.studio{position:absolute;left:16px;top:calc(8px + env(safe-area-inset-top,0px));font-size:17px;color:var(--ink);opacity:.88;text-shadow:0 1px 6px #1c0f04;touch-action:auto;padding:8px 0}
#title .note{margin:2px auto 0;font-size:16px;font-style:italic;opacity:.85;text-wrap:balance}
@media(max-width:560px){div#title{padding-top:max(54px,calc(env(safe-area-inset-top,0px) + 48px))}}
@media(max-height:560px){#title .note{margin-top:-4px;font-size:15px}}
</style>''', h); assert n == 1
h, n = re.subn(r'<script src="https://cdn\.jsdelivr\.net/npm/three@[^"]*"></script>', '<script src="/fliegenpilz/three.min.js"></script>', h); assert n == 1
swap('<div id="title" class="veil boot">', '<div id="title" class="veil boot">\n  <a class="studio" href="/">NomadJackalope</a>')
h, n = re.subn(r'(<button class="opt" data-gentle role="switch" aria-checked="false" hidden><i></i>Gentler visuals</button>)', r'\1\n    <p class="note">Strong, moving colors. Real fly agarics are poisonous.</p>', h); assert n == 1
swap('<div id="title" class="veil boot">', '<script>window.FP_HOME = "/#fliegenpilz";</script>\n<div id="title" class="veil boot">')   # where Exit game goes
swap('</body>', '<script src="/stats.js" async></script>\n</body>')
left = [u for u in re.findall(r'https://[^\s"\')]+', h) if 'nomadjackalope.io' not in u]; print('outside addresses left:', left)
(out / 'index.html').write_text(h); print('built', out / 'index.html', len(h))
