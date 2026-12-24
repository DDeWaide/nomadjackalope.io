"""Turns the built artifact page into the page nomadjackalope.io serves.
usage: python3 _krampusnacht/tools/build_site.py PAGE_FOLDER    (PAGE_FOLDER holds the built index.html and its pictures and sounds)"""
import sys, re, shutil, pathlib, hashlib
page = pathlib.Path(sys.argv[1]); out = pathlib.Path(__file__).resolve().parents[2] / 'krampusnacht'; out.mkdir(exist_ok=True)
for f in page.iterdir():
    if f.name != 'index.html': shutil.copy2(f, out / f.name)
h = (page / 'index.html').read_text()
def swap(a, b, n=1):
    global h
    assert h.count(a) == n, (h.count(a), a[:80]); h = h.replace(a, b)
DESC = "Be Krampus for one night in 1763. Run from house to house through a snowbound Christmas village, fill the sack and fight off the pitchforks before the bell tolls six. Free, in your browser. Blood and gore."
HEAD = f'''<title>Krampusnacht: be Krampus for one night</title>
<meta name="description" content="{DESC}">
<link rel="canonical" href="https://nomadjackalope.io/krampusnacht/">
<meta name="theme-color" content="#081226">
<meta property="og:type" content="website">
<meta property="og:site_name" content="NomadJackalope">
<meta property="og:title" content="Krampusnacht: be Krampus for one night">
<meta property="og:description" content="{DESC}">
<meta property="og:url" content="https://nomadjackalope.io/krampusnacht/">
<meta property="og:image" content="https://nomadjackalope.io/krampusnacht/og.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Krampus creeping up on carol singers round a candlelit tree in a snowy village square">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" type="image/png" href="/krampusnacht/icon.png">
<link rel="apple-touch-icon" href="/krampusnacht/apple-touch-icon.png">
<meta name="apple-mobile-web-app-title" content="Krampusnacht">'''
swap('<title>Krampusnacht</title>', HEAD)
stamp = hashlib.sha1(b''.join(p.read_bytes() for p in sorted(page.iterdir()) if p.name != 'index.html')).hexdigest()[:8]; swap("const VER = '';", f"const VER = '?v={stamp}';")   # new pictures, new addresses
h, n = re.subn(r'<meta name="claude:search"[^>]*>\n', '', h); assert n == 1
h, n = re.subn(r'<link rel="stylesheet" href="https://fonts\.googleapis\.com[^>]*>', '''<style>
@font-face{font-family:"Grenze Gotisch";font-weight:500 700;font-display:swap;src:url("/krampusnacht/fonts/grenze-gotisch-latin-700-normal.woff2") format("woff2")}
@font-face{font-family:"Grenze Gotisch";font-weight:800;font-display:swap;src:url("/krampusnacht/fonts/grenze-gotisch-latin-800-normal.woff2") format("woff2")}
@font-face{font-family:"IM Fell English";font-style:normal;font-display:swap;src:url("/krampusnacht/fonts/im-fell-english-latin-400-normal.woff2") format("woff2")}
@font-face{font-family:"IM Fell English";font-style:italic;font-display:swap;src:url("/krampusnacht/fonts/im-fell-english-latin-400-italic.woff2") format("woff2")}
.studio{position:absolute;left:16px;top:calc(12px + env(safe-area-inset-top,0px));font-size:16px;color:var(--snow);opacity:.85;text-shadow:0 1px 6px #081226;touch-action:auto;padding:6px 0}
#title .gore{margin:10px auto 0;font-size:15px;font-style:italic;opacity:.8}
</style>''', h); assert n == 1
h, n = re.subn(r'<script src="https://cdn\.jsdelivr\.net/npm/three@[^"]*"></script>', '<script src="/krampusnacht/three.min.js"></script>', h); assert n == 1
swap('<section id="title" class="veil boot">', '<section id="title" class="veil boot">\n  <a class="studio" href="/">NomadJackalope</a>')
swap('<p id="how" hidden></p>', '<p id="how" hidden></p>\n    <p class="gore">Blood and gore. Not for small children.</p>')
swap("const HOME = '';", "const HOME = '/#krampusnacht';")   # Exit goes back to the game's stop on the front page
swap("const SCORES = '';", "const SCORES = 'https://api.nomadjackalope.io/scores/krampusnacht';")   # the board, see _api/
swap('</body>', '<script src="/stats.js" async></script>\n</body>')
left = [u for u in re.findall(r'https://[^\s"\')]+', h) if 'nomadjackalope.io' not in u]; print('outside addresses left:', left)
(out / 'index.html').write_text(h); print('built', out / 'index.html', len(h))
