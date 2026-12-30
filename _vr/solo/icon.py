"""The icon of Fliegenpilz alone: a fly agaric whose cap is Santa's hat, before the moon.   python3 _vr/solo/icon.py   ->   fliegenpilz/vr/icon-512.png, icon-192.png (needs playwright)
All that counts lies inside the middle 80 %, because some places cut icons round."""
import json, pathlib
from playwright.sync_api import sync_playwright
HERE = pathlib.Path(__file__).resolve().parent; OUT = HERE.parents[1] / json.loads((HERE / 'app.json').read_text())['address'].strip('/'); OUT.mkdir(parents=True, exist_ok=True)
fir = lambda x, y, s, c: f'<path fill="{c}" transform="translate({x} {y}) scale({s})" d="M0-150 26-96 12-100 42-48 22-54 58 0H-58L-22-54-42-48-12-100-26-96z"/>'
SVG = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
<defs>
<linearGradient id="n" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0c1533"/><stop offset=".62" stop-color="#27407c"/><stop offset="1" stop-color="#5b78b4"/></linearGradient>
<radialGradient id="m"><stop offset="0" stop-color="#fff8e0"/><stop offset=".8" stop-color="#f7e3a8"/><stop offset="1" stop-color="#eccf86"/></radialGradient><radialGradient id="h"><stop offset=".5" stop-color="#ffeebb" stop-opacity=".5"/><stop offset="1" stop-color="#ffeebb" stop-opacity="0"/></radialGradient>
<linearGradient id="r" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f2402a"/><stop offset=".5" stop-color="#d11c11"/><stop offset="1" stop-color="#8e0c08"/></linearGradient>
<linearGradient id="s" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#cdbb93"/><stop offset=".38" stop-color="#fff6e3"/><stop offset="1" stop-color="#cbb88f"/></linearGradient>
<radialGradient id="w" cx=".4" cy=".3" r=".8"><stop offset="0" stop-color="#fff"/><stop offset=".7" stop-color="#f1ead9"/><stop offset="1" stop-color="#cfc6b4"/></radialGradient>
<linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fafcff"/><stop offset="1" stop-color="#bccbe8"/></linearGradient>
</defs>
<path fill="url(#n)" d="M0 0H512V512H0z"/><circle cx="256" cy="212" r="236" fill="url(#h)"/><circle cx="256" cy="212" r="168" fill="url(#m)"/>
<g fill="#fff" opacity=".9"><circle cx="52" cy="70" r="3.4"/><circle cx="106" cy="34" r="2.4"/><circle cx="452" cy="52" r="3.2"/><circle cx="404" cy="24" r="2.2"/><circle cx="30" cy="176" r="2.4"/><circle cx="484" cy="150" r="2.6"/><circle cx="474" cy="240" r="2"/></g>
{fir(26, 408, .95, '#16244c')}{fir(92, 412, .78, '#1b2c5a')}{fir(486, 408, 1., '#16244c')}{fir(424, 412, .74, '#1b2c5a')}
<path fill="url(#g)" d="M0 400Q120 372 256 392T512 392V512H0z"/><ellipse cx="256" cy="424" rx="92" ry="14" fill="#7f95c4" opacity=".55"/>
<path fill="url(#s)" d="M214 262H298Q300 356 314 410 256 436 198 410 212 356 214 262z"/><path fill="#fffaf0" stroke="#c9b78f" stroke-width="3" d="M192 300Q256 322 320 300L330 326Q318 334 306 327 292 341 276 332 256 346 236 332 220 341 206 327 194 334 182 326z"/>
<path fill="url(#r)" d="M112 262Q116 150 214 104 292 66 366 112 414 142 410 190 392 160 356 158 392 200 400 262 256 300 112 262z"/>
<path fill="none" stroke="#7e0a07" stroke-width="7" stroke-linecap="round" opacity=".5" d="M356 158Q330 144 296 150"/>
<g fill="url(#w)"><ellipse cx="176" cy="190" rx="21" ry="17" transform="rotate(-24 176 190)"/><ellipse cx="236" cy="146" rx="24" ry="18" transform="rotate(-14 236 146)"/><ellipse cx="256" cy="206" rx="19" ry="15"/><ellipse cx="322" cy="196" rx="22" ry="17" transform="rotate(20 322 196)"/><ellipse cx="308" cy="118" rx="16" ry="12" transform="rotate(10 308 118)"/><ellipse cx="206" cy="226" rx="12" ry="9"/><ellipse cx="358" cy="232" rx="13" ry="10" transform="rotate(24 358 232)"/></g>
<g fill="url(#w)"><path d="M98 262Q92 236 116 236 256 268 396 236 420 238 414 264 412 286 392 288 256 318 120 288 100 286 98 262z"/><circle cx="412" cy="206" r="30"/></g>
<g fill="none" stroke="#c8bfae" stroke-width="4" stroke-linecap="round" opacity=".75"><path d="M130 262q10 8 20 6M182 274q10 7 22 4M238 280q12 7 24 2M294 276q12 5 22-2M350 266q12 2 20-6M398 204q8 10 20 8M408 224q8 2 14-4"/></g>
</svg>'''
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    for n in (512, 192): g = b.new_page(viewport={'width': n, 'height': n}); g.set_content(f'<body style="margin:0"><style>svg{{display:block;width:{n}px;height:{n}px}}</style>{SVG}'); g.screenshot(path=str(OUT / f'icon-{n}.png'))
    b.close()
