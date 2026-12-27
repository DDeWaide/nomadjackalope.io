# Draws every picture of layout.json in headless Chrome, keeps each as a png (only what changed is drawn again), lays them on their pages and writes labels.json.
#   python3 bake.py [--only id,id] [--audit] [--no-pages]
# Works in $LAB (/tmp/lab): fonts/x/*, pics/*.webp, cat.json, layout.json -> parts/*.png, page0.png .. page2.png
import json, os, sys, hashlib, glob, re, time, io
import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright
Image.MAX_IMAGE_PIXELS = None
HERE = os.path.dirname(os.path.abspath(__file__)); LAB = os.environ.get('LAB', '/tmp/lab'); DATA = os.path.join(HERE, '../../../shelflife/data')
only = set(sys.argv[sys.argv.index('--only') + 1].split(',')) if '--only' in sys.argv else None; SS = 2
os.makedirs(LAB + '/parts', exist_ok=True)
FAMS = {'baloo-2': 'Baloo 2', 'exo-2': 'Exo 2', 'dm-serif-display': 'DM Serif Display', 'libre-barcode-39': 'Libre Barcode 39', 'covered-by-your-grace': 'Covered By Your Grace', 'shadows-into-light': 'Shadows Into Light'}
def fonts():
    out = []
    for d in sorted(glob.glob(LAB + '/fonts/x/*/package/files')):
        n = re.search(r'fontsource-(.+?)-\d+\.\d+\.\d+/', d).group(1); fam = FAMS.get(n, ' '.join(w.capitalize() for w in n.split('-')))
        for f in glob.glob(f'{d}/{n}-latin-[0-9]*.woff2'):
            m = re.search(r'-latin-(\d+)-(normal|italic)\.woff2$', f); out.append((fam, m.group(1), m.group(2), f))
    return out
def main():
    lay = json.load(open(LAB + '/layout.json')); cat = open(LAB + '/cat.json').read(); FL = fonts()
    css = ''.join(f'@font-face{{font-family:"{a}";font-weight:{w};font-style:{s};src:url("file://{f}")}}' for a, w, s, f in FL)
    pics = {os.path.basename(f)[:-5]: f'file://{f}?{int(os.path.getmtime(f))}' for f in glob.glob(LAB + '/pics/*.webp')}
    js = ['lib.js', 'generic.js'] + sorted(os.path.basename(f) for f in glob.glob(HERE + '/art_*.js')) + ['price.js', 'signs.js', 'boot.js']
    src = '\n'.join(open(f'{HERE}/{f}').read() for f in js if os.path.exists(f'{HERE}/{f}'))
    faults = {}; drawn = 0; t0 = time.time()
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--disable-lcd-text', '--allow-file-access-from-files', '--font-render-hinting=none', '--force-color-profile=srgb', '--disable-gpu'])
        pg = b.new_page(viewport={'width': 1700, 'height': 1600}, device_scale_factor=SS); pg.on('console', lambda m: print('  page:', m.text) if m.type == 'error' else None); pg.on('pageerror', lambda e: print('  page error:', e))
        open(LAB + '/page.html', 'w').write(open(HERE + '/page.html').read().replace('<style>', '<style>' + css)); pg.goto('file://' + LAB + '/page.html')
        need = sorted({(a, w, s) for a, w, s, f in FL if f'{a}' in src})
        pg.evaluate('L => Promise.all(L.map(([a, w, s]) => document.fonts.load(`${s} ${w} 40px "${a}"`)))', [list(x) for x in need])
        pg.add_script_tag(content=f'window.CATJ = {cat}; window.PICS = {json.dumps(pics)}; window.PRICE_SIZE = 1;\n' + src + '\nwindow.sheet = sheet; window.hasArt = id => !!ART[id];')
        if '--try' in sys.argv:
            e, W, H, out = sys.argv[sys.argv.index('--try') + 1:][:4]; W, H = int(W), int(H); pg.set_viewport_size({'width': W, 'height': H}); pg.evaluate('([e, w, h]) => { const q = panel(w, h, new Function("W", "H", "return " + e)); show(`<svg viewBox="0 0 ${w} ${h}" style="left:0;top:0;width:${w}px;height:${h}px">${q.svg}</svg>`, w, h); }', [e, W, H]); pg.wait_for_timeout(400); pg.screenshot(path=out); return
        ids = [i for i in lay['size'] if not only or i in only]
        for i in ids:
            w, h = lay['size'][i]
            try: html = pg.evaluate('([i, w, h]) => i.startsWith("price:") ? priceTag(i.slice(6), w, h) : i.startsWith("sign:") ? signArt(i.slice(5), w, h) : sheet(i, w, h)', [i, w, h])
            except Exception as e: print('FAULT', i, str(e)[:400]); continue
            key = hashlib.md5((html + f'{w}x{h}').encode()).hexdigest()[:12]; fn = f"{LAB}/parts/{i.replace(':', '_')}.png"; kf = fn[:-3] + 'key'
            if os.path.exists(fn) and os.path.exists(kf) and open(kf).read() == key and '--audit' not in sys.argv: continue
            pg.evaluate('([h, w, y]) => show(h, w, y)', [html, w, h])
            pg.evaluate('() => Promise.all([...document.querySelectorAll("image")].map(e => { const i = new Image(); i.src = e.getAttribute("href"); return i.decode().catch(() => 0); }))')
            if '--audit' in sys.argv:
                f = pg.evaluate('() => audit()')
                if f: faults[i] = f
            im = Image.open(io.BytesIO(pg.screenshot(clip={'x': 0, 'y': 0, 'width': w, 'height': h}))).convert('RGB').resize((w, h), Image.LANCZOS)
            im.save(fn); open(kf, 'w').write(key); drawn += 1
        miss = pg.evaluate('() => [...(window.MISSING || [])]'); noart = pg.evaluate('L => L.filter(i => !i.includes(":") && !hasArt(i))', ids); b.close()
    print(f'drawn {drawn} in {time.time() - t0:.0f}s; missing pictures: {" ".join(miss)}\nno art yet ({len(noart)}): {" ".join(noart)}')
    for i, f in faults.items(): print(i, '\n   ' + '\n   '.join(f[:14]))
    if '--no-pages' in sys.argv: return
    SZ = [4096, 4096, 2048]; pages = [np.full((s, s, 3), 128, np.uint8) for s in SZ]; rects, price, signs = {}, {}, {}
    for i, (n, x, y) in lay['at'].items():
        fn = f"{LAB}/parts/{i.replace(':', '_')}.png"
        if not os.path.exists(fn): continue
        a = np.asarray(Image.open(fn)); h, w = a.shape[:2]; S = SZ[n]; e = 3 if n == 2 or i.startswith('price') else 6; q = np.pad(a, ((e, e), (e, e), (0, 0)), 'edge'); y0, x0 = max(0, y - e), max(0, x - e); q = q[y0 - y + e:, x0 - x + e:]; H2, W2 = pages[n][y0:y0 + q.shape[0], x0:x0 + q.shape[1]].shape[:2]; pages[n][y0:y0 + H2, x0:x0 + W2] = q[:H2, :W2]
        r = [n] + [round(v / S, 6) for v in (x, S - y - h, w, h)]; (price if i.startswith('price:') else signs if i.startswith('sign:') else rects)[i.split(':')[-1]] = r
    for n, a in enumerate(pages): Image.fromarray(a).save(f'{LAB}/page{n}.png', compress_level=1)
    sys.path.insert(0, HERE); from signs_list import AISLES, S as SL
    J = {'pages': ['labels0.ktx2', 'labels1.ktx2', 'labels2.ktx2'], 'px': SZ, 'rects': rects, 'price': price, 'signs': signs, 'signSize': {k: [v[0] / 1000, v[1] / 1000] for k, v in SL.items()}, 'aisles': [{'n': n, 'x': x} for n, x in AISLES]}
    json.dump(J, open(LAB + '/labels.json', 'w'), separators=(',', ':')); print('pages done', len(rects), len(price), len(signs))
main()
