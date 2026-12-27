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
        if '--signs' in sys.argv:
            sys.path.insert(0, HERE); from signs_list import S as SG; k = sys.argv.index('--signs'); out, WD = sys.argv[k + 1], int(sys.argv[k + 2]); x = y = rh = 0; IM = []
            for i in [i for i in SG if re.search(sys.argv[k + 3], i)]:
                H = int(WD * SG[i][1] / SG[i][0]); pg.evaluate('([i, w, h]) => show(signArt(i, w, h), w, h)', [i, WD, H]); pg.evaluate('() => Promise.all([...document.querySelectorAll("image")].map(e => { const i = new Image(); i.src = e.getAttribute("href"); return i.decode().catch(() => 0); }))')
                im = Image.open(io.BytesIO(pg.screenshot(clip={'x': 0, 'y': 0, 'width': WD, 'height': H}))).convert('RGB').resize((WD, H), Image.LANCZOS)
                if x + WD > 1500: x = 0; y += rh + 6; rh = 0
                IM.append((im, x, y)); x += WD + 6; rh = max(rh, H)
            S_ = Image.new('RGB', (1500, y + rh), '#777'); [S_.paste(im, (a, b)) for im, a, b in IM]; S_.save(out); return
        if '--sheet' in sys.argv:      # --sheet OUT.png HEIGHT id id ... or @Brand / %regex : the fronts side by side, to look at them
            k = sys.argv.index('--sheet'); out, HH, want = sys.argv[k + 1], int(sys.argv[k + 2]), sys.argv[k + 3:]; C = [q for q in json.loads(cat) if q['sp']]; sel = []
            for t in want: sel += [q for q in C if (q.get('brand') == t[1:] and q.get('base') if t[0] == '@' else re.search(t[1:], q['id']) if t[0] == '%' else q['id'] == t)]
            ims = []; faults2 = {}
            for q in sel:
                s_ = q['sp']; w = s_['c'] / 2 if s_['f'] == 'wrap' else s_['w']; h = s_['h'] / (.8 if s_['f'] == 'box' else 1); part = 'b' if '--back' in sys.argv else 'a'; H = HH; W = max(20, int(H * w / h)); W = W if part == 'a' or s_['f'] != 'box' else int(W * 1.5)
                if W > 900: H = int(H * 900 / W); W = 900
                try: pg.evaluate('([i, w, h, p]) => show(sheet(i, w, h, p), w, h)', [q['id'], W, H, part])
                except Exception as e: print('FAULT', q['id'], str(e)[:300]); continue
                pg.evaluate('() => Promise.all([...document.querySelectorAll("image")].map(e => { const i = new Image(); i.src = e.getAttribute("href"); return i.decode().catch(() => 0); }))')
                f = pg.evaluate('() => audit()'); f = [z for z in f if z.startswith('OUT')]; faults2.update({q['id']: f} if f else {})
                im = Image.open(io.BytesIO(pg.screenshot(clip={'x': 0, 'y': 0, 'width': W, 'height': H}))).convert('RGB').resize((W, H), Image.LANCZOS); ims.append(im.crop((0, int(H * .2), W, H)) if s_['f'] == 'box' and part == 'a' else im)
            WW = int(os.environ.get('W', 1560)); x = y = rh = 0; pos = []
            for im in ims:
                if x + im.width > WW: x = 0; y += rh + 6; rh = 0
                pos.append((x, y)); x += im.width + 6; rh = max(rh, im.height)
            S_ = Image.new('RGB', (WW, y + rh), '#777'); [S_.paste(im, q) for im, q in zip(ims, pos)]; S_.save(out); print(len(ims), 'fronts', S_.size, 'missing', pg.evaluate('() => [...(window.MISSING || [])]')); [print(k, v[:4]) for k, v in faults2.items()]; return
        if '--hi' in sys.argv:      # the front of every product once more, 768 x 768, for the thing in the hand -> $LAB/hi/ID.webp
            HI = LAB + '/hi'; os.makedirs(HI, exist_ok=True); tot = nn = 0; rnd = np.random.default_rng(3); g = rnd.normal(0, 1, (768, 768)).astype(np.float32); g += np.roll(g, 1, 0) + np.roll(g, 1, 1) + np.roll(g, 2, 1) * .7; f = Image.fromarray((np.clip(rnd.normal(0, 1, (96, 96)), -3, 3) * 40 + 128).astype(np.uint8)).resize((768, 768), Image.BICUBIC); grain = (g / g.std() * 1.5 + (np.asarray(f, np.float32) - 128) / 40 * .8)[..., None]
            for q in json.loads(cat):
                i = q['id']
                if not q['sp'] or only and i not in only: continue
                s_ = q['sp']; w = s_['c'] / 2 if s_['f'] == 'wrap' else s_['w']; h = s_['h'] / (.8 if s_['f'] == 'box' else 1); k = 768 / (w * h) ** .5; W, H = [int(max(300, min(1500, v * k))) for v in (w, h)]; fn = f'{HI}/{i}.webp'
                html = pg.evaluate('([i, w, h]) => sheet(i, w, h, "a")', [i, W, H]); key = hashlib.md5((html + f'{W}x{H}').encode()).hexdigest()[:12]
                if os.path.exists(fn) and os.path.exists(fn[:-4] + 'key') and open(fn[:-4] + 'key').read() == key: continue
                pg.evaluate('([h, w, y]) => show(h, w, y)', [html, W, H]); pg.evaluate('() => Promise.all([...document.querySelectorAll("image")].map(e => { const i = new Image(); i.src = e.getAttribute("href"); return i.decode().catch(() => 0); }))')
                a = np.asarray(Image.open(io.BytesIO(pg.screenshot(clip={'x': 0, 'y': 0, 'width': W, 'height': H}))).convert('RGB').resize((768, 768), Image.LANCZOS), np.float32); paper = s_['f'] == 'box' or q['shape'].split('_')[0] in ('can', 'canwide', 'canflat', 'jar', 'jarwide', 'canister', 'flourbag', 'sack', 'seedpacket', 'book', 'bookbig', 'notebook', 'jarclear', 'candlejar')
                if paper: a = a + grain
                Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save(fn, quality=int(os.environ.get('HQ', 86)), method=4); open(fn[:-4] + 'key', 'w').write(key); nn += 1
            L_ = glob.glob(HI + '/*.webp'); print('hi', nn, 'drawn,', len(L_), 'files,', round(sum(map(os.path.getsize, L_)) / len(L_) / 1024, 1), 'KB each'); print('missing', pg.evaluate('() => [...(window.MISSING || [])]')); return
        ids = [i for i in lay['size'] if not only or i.split('~')[0] in only]
        for i in ids:
            w, h = lay['size'][i]
            try: html = pg.evaluate('([i, w, h]) => i.startsWith("price:") ? priceTag(i.slice(6), w, h) : i.startsWith("sign:") ? signArt(i.slice(5), w, h) : sheet(i.split("~")[0], w, h, i.split("~")[1] || "")', [i, w, h])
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
        miss = pg.evaluate('() => [...(window.MISSING || [])]'); noart = sorted(set(pg.evaluate('L => L.map(i => i.split("~")[0]).filter(i => !i.includes(":") && !hasArt(i))', ids))); b.close()
    print(f'drawn {drawn} in {time.time() - t0:.0f}s; missing pictures: {" ".join(miss)}\nno art yet ({len(noart)}): {" ".join(noart)}')
    for i, f in faults.items(): print(i, '\n   ' + '\n   '.join(f[:14]))
    if '--no-pages' in sys.argv: return
    N = lay['pages']; SZ = [2048 if n == 2 else 4096 for n in range(N)]; pages = [np.full((s, s, 3), 128, np.uint8) for s in SZ]; rects, price, signs = {}, {}, {}
    for i, (n, x, y) in lay['at'].items():
        fn = f"{LAB}/parts/{i.replace(':', '_')}.png"
        if not os.path.exists(fn): continue
        a = np.asarray(Image.open(fn)); h, w = a.shape[:2]; S = SZ[n]; e = 2 if i.startswith('price') else 3 if n == 2 else 5; q = np.pad(a, ((e, e), (e, e), (0, 0)), 'edge'); y0, x0 = max(0, y - e), max(0, x - e); q = q[y0 - y + e:, x0 - x + e:]; H2, W2 = pages[n][y0:y0 + q.shape[0], x0:x0 + q.shape[1]].shape[:2]; pages[n][y0:y0 + H2, x0:x0 + W2] = q[:H2, :W2]
        r = [round(v / S, 6) for v in (x, S - y - h, w, h)]
        if i.startswith('price:'): price[i[6:]] = [n] + r
        elif i.startswith('sign:'): signs[i[5:]] = [n] + r
        elif '~' in i:
            k, q = i.split('~'); t = rects.setdefault(k, [0] * 9); o = 1 if q == 'a' else 5; t[o:o + 4] = r; t[0] += n if q == 'a' else 8 * n
        else: rects[i] = [n] + r
    bad = [k for k, r in rects.items() if len(r) == 9 and not (r[3] and r[7])]
    if bad: print('HALF', bad); [rects.pop(k) for k in bad]
    for n, a in enumerate(pages): Image.fromarray(a).save(f'{LAB}/page{n}.png', compress_level=1)
    sys.path.insert(0, HERE); from signs_list import AISLES, S as SL
    J = {'pages': [f'labels{n}.ktx2' for n in range(N)], 'px': SZ, 'split': 1 if lay['split'] else 0, 'signPage': 2, 'hi': 1 if os.path.isdir(DATA + '/hi') else 0, 'rects': rects, 'price': price, 'signs': signs, 'signSize': {k: [v[0] / 1000, v[1] / 1000] for k, v in SL.items()}, 'aisles': [{'n': n, 'x': x} for n, x in AISLES]}
    json.dump(J, open(LAB + '/labels.json', 'w'), separators=(',', ':')); print('pages done', len(rects), len(price), len(signs))
main()
