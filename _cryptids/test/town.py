"""python3 _cryptids/test/town.py OUT.jpg: the whole way of a zip code through the page, with a made-up town in place of all the services on the net
(the outline, the houses, the photo from above, the street photos). Says what the table says and saves pictures of it. SLOW=1: every map tile takes a second. Needs mapbox-vector-tile (see street/try_scout.mjs)."""
import sys, os, re, json, math, threading, http.server, functools, pathlib, base64, subprocess, tempfile, urllib.parse, time
import cv2, numpy as np
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parents[2]; out = sys.argv[1]; D = pathlib.Path(tempfile.mkdtemp()); S = ROOT / '_cryptids/street'
subprocess.run(['node', str(S / 'try_scout.mjs'), 'make', str(D)], check=True, stdout=subprocess.DEVNULL); subprocess.run([sys.executable, str(S / 'try_scout.py'), str(D)], check=True, stdout=subprocess.DEVNULL)
T = json.loads(subprocess.run(['node', '--input-type=module', '-e', f"import {{ town }} from '{S}/town.mjs'; const t = town(); console.log(JSON.stringify({{ h: t.houses.map(h => h.p), s: t.streets }}))"], check=True, capture_output=True, text=True).stdout)
LA, LO = 42.88, -88.16; K = 111320 * math.cos(math.radians(LA)); ll = lambda x, y: (LA + y / 111320, LO + x / K); xy = lambda la, lo: ((lo - LO) * K, (la - LA) * 111320)
H = [dict(id=900000 + i, p=[ll(*q) for q in p] + [ll(*p[0])], c=ll(sum(q[0] for q in p) / 4, sum(q[1] for q in p) / 4)) for i, p in enumerate(T['h'])]; asked = []; how = dict(library=True, houses=True)
def above(s, w, n, e, size):
    a, b = xy(s, w), xy(n, e); f = lambda x, y: [int((x - a[0]) / (b[0] - a[0]) * size * 16), int((b[1] - y) / (b[1] - a[1]) * size * 16)]; m = size / (b[0] - a[0]); im = np.full((size, size, 3), (62, 104, 84), np.uint8); rs = np.random.RandomState(4); im = np.clip(im + cv2.resize(rs.randint(-22, 22, (size // 4, size // 4, 1)).astype(np.float32), (size, size))[..., None], 0, 255).astype(np.uint8)
    for q in T['s']: cv2.line(im, f(q[0], q[1]), f(q[2], q[3]), (128, 126, 124), max(1, int(8 * m)), cv2.LINE_AA, 4)
    for i, p in enumerate(T['h']): cv2.fillPoly(im, [np.array([f(*q) for q in p])], [(74, 82, 104), (96, 98, 104), (62, 66, 74), (112, 122, 140)][i % 4], cv2.LINE_AA, 4)
    return cv2.imencode('.jpg', im, [1, 85])[1].tobytes()
PH = {}; J = json.loads((D / 'town.json').read_text()); THUMB = []
for k, L in J.items():
    z, X, Y = map(int, k.split('-')); n = 2 ** z
    for f in L.get('image', []): PH[f['p']['id']] = dict(at=[(X + f['point'][0] / 4096) / n * 360 - 180, math.degrees(math.atan(math.sinh(math.pi * (1 - 2 * (Y + f['point'][1] / 4096) / n))))], h=f['p']['compass_angle'], t=f['p']['captured_at'], pano=f['p']['is_pano'])
for w, h in ((256, 160), (256, 128)): im = np.zeros((h, w, 3), np.uint8); im[:] = (225, 180, 130); im[int(h * .3):, :w // 2] = (44, 48, 165); im[int(h * .3):, w // 2:] = (160, 120, 84); im[int(h * .72):] = (50, 120, 84); THUMB.append(cv2.imencode('.jpg', im, [1, 92])[1].tobytes())
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s, *a): pass
    def do_GET(s):
        # the cards of photos, and the photos: a red house to the left, a blue one to the right, wherever one looks
        m = re.match(r'/mly/photos/([\d,]+)', s.path)
        if m or s.path.startswith('/thumb'):
            asked.append(s.path[:30]); b = json.dumps([dict(id=i, captured_at=PH[i]['t'], geometry=dict(coordinates=PH[i]['at']), compass_angle=PH[i]['h'], camera_parameters=[.6, 0, 0], is_pano=PH[i]['pano'], camera_type='spherical' if PH[i]['pano'] else 'perspective', width=256, height=128 if PH[i]['pano'] else 160, sequence='one', thumb_256_url=f'http://127.0.0.1:{PORT}/thumb{int(PH[i]["pano"])}.jpg') for i in m.group(1).split(',') if i in PH]).encode() if m else THUMB[int(s.path[6])]
            s.send_response(200); s.send_header('content-type', 'application/json' if m else 'image/jpeg'); s.send_header('content-length', str(len(b))); s.end_headers(); s.wfile.write(b); return
        m = re.match(r'/mly/(\d+)/(\d+)/(\d+)(?:\?.*)?$', s.path)
        if not m: return super().do_GET()
        f = D / ('-'.join(m.groups()) + '.mvt'); asked.append(s.path); time.sleep(float(os.environ.get('SLOW', 0))); b = b'The key to the photo library is not in yet.' if not how['library'] else f.read_bytes() if f.exists() else b''; s.send_response(503 if not how['library'] else 200 if f.exists() else 404); s.send_header('content-length', str(len(b))); s.end_headers(); s.wfile.write(b)
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=str(ROOT))); threading.Thread(target=srv.serve_forever, daemon=True).start(); PORT = srv.server_address[1]
def answer(route):
    u = route.request.url; asked.append(u.split('?')[0][:70]); cors = {'access-control-allow-origin': '*'}
    if 'tigerweb' in u: r = [ll(*q) for q in [(-500, -500), (5500, -500), (5500, 4200), (-500, 4200), (-500, -500)]]; return route.fulfill(json=dict(features=[dict(attributes={}, geometry=dict(rings=[[[lo, la] for la, lo in r]]))]), headers=cors)
    if 'overpass' in u:
        q = urllib.parse.parse_qs(route.request.post_data)['data'][0]; bs = [list(map(float, b.split(','))) for b in re.findall(r'way\["building"\]\(([-\d.,]+)\)', q)]; inb = lambda c: any(b[0] <= c[0] <= b[2] and b[1] <= c[1] <= b[3] for b in bs); hs = H if how['houses'] else []
        if 'out:csv' in q: return route.fulfill(body='\n'.join('%.6f %.6f' % h['c'] for h in hs if inb(h['c'])), headers=cors)
        m = re.search(r'around:(\d+),([-\d.]+),([-\d.]+)\)', q); el = []
        if m: r, la, lo = map(float, m.groups()); near = [h for h in hs if math.dist(xy(*h['c']), xy(la, lo)) < r]; el = [dict(type='count', tags=dict(total=str(len(near))))] if 'out count' in q else near
        else: el = [h for h in hs if inb(h['c'])]
        return route.fulfill(json=dict(elements=[e if 'type' in e else dict(type='way', id=e['id'], tags=dict(building='yes'), geometry=[dict(lat=a, lon=b) for a, b in e['p']]) for e in el]), headers=cors)
    if 'basemap' in u: z, y, x = map(int, u.split('/')[-3:]); n = 2 ** z; la = lambda v: math.degrees(math.atan(math.sinh(math.pi * (1 - 2 * v / n)))); return route.fulfill(body=above(la(y + 1), x / n * 360 - 180, la(y), (x + 1) / n * 360 - 180, 256), content_type='image/jpeg', headers=cors)
    if 'imagery' in u: w, s, e, n = map(float, urllib.parse.parse_qs(urllib.parse.urlparse(u).query)['bbox'][0].split(',')); return route.fulfill(body=above(s, w, n, e, 1024), content_type='image/jpeg', headers=cors)
    route.abort()
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio']); cx = b.new_context(viewport=dict(width=1100, height=760)); logs = []; [cx.route(re.compile(h), answer) for h in ('tigerweb', 'overpass', 'nationalmap')]
    g = cx.new_page(); g.on('console', lambda m: logs.append(m.text[:300]) if m.type == 'error' and '404' not in m.text and '503' not in m.text else None); g.on('pageerror', lambda e: logs.append('PAGE ' + str(e)[:300])); g.goto(f'http://127.0.0.1:{PORT}/cryptids/?hold=1&shots=1&rooms=ws://127.0.0.1:{PORT}'); g.wait_for_function('CZ.ready || CZ.dead', timeout=240000); g.add_style_tag(content='#front{display:none!important}'); I = []
    def go(zip_, name, shot=True):
        asked.clear(); t = time.time(); r = g.evaluate("""async zip => { const T = async s => { CZ.dry = true; for (let i = 0; i < s * 20; i++) { CZ.tick(.05); if (i % 2) await new Promise(ok => setTimeout(ok, 15)); } CZ.dry = false; }, said = []; CZ.you.x = 0; CZ.you.z = 1.25; CZ.you.yaw = 0; CZ.flat.yaw = 0; CZ.flat.pitch = -.62; CZ.table.zip = zip; const done = CZ.table.go(zip); let end = false; done.then(() => end = true); let ring = null; for (let i = 0; i < 900 && !end; i++) { await T(.05); await new Promise(ok => setTimeout(ok, 30)); const s = CZ.table.say; if (said[said.length - 1] !== s) said.push(s); if (CZ.table.seek && !ring && i > 2) { CZ.tick(.02); ring = CZ.renderer.domElement.toDataURL('image/jpeg', .9); } } await T(3); CZ.tick(.02); said.push(CZ.table.say); return { said, at: CZ.table.at && [CZ.table.at.lat, CZ.table.at.lon], spot: CZ.table.at && CZ.table.at.spot && { known: CZ.table.at.spot.known, houses: CZ.table.at.spot.houses, near: CZ.table.at.spot.near, street: CZ.table.at.spot.street, seen: CZ.table.at.spot.seen.slice(0, 2), did: CZ.table.at.spot.did, roads: CZ.table.at.spot.roads.length }, blocks: CZ.table.nH, why: CZ.table.why, ring, shot: CZ.renderer.domElement.toDataURL('image/jpeg', .9), faults: CZ.faults }; }""", zip_)
        for k in ('ring', 'shot'):
            d = r.pop(k)
            if d and shot: I.append(cv2.imdecode(np.frombuffer(base64.b64decode(d.split(',')[1]), np.uint8), 1))
        r['at m'] = [round(v) for v in xy(*r.pop('at'))] if r['at'] else None; print(name, '%.1f s' % (time.time() - t), json.dumps(r)); print('    asked:', len(asked), {k: sum(k in a for a in asked) for k in ('/mly/1', '/mly/photos', '/thumb', 'tigerweb', 'overpass', 'basemap', 'imagery')})
    go('53130', 'found'); go('53130', 'again, from memory', False); g.evaluate("localStorage.removeItem('cz:spots')"); how['library'] = False; go('53130', 'no key', False); how['library'] = True; how['houses'] = False; go('53130', 'no houses', False); how['houses'] = True; go('53150', 'one that comes with the page')
    h = max(i.shape[0] for i in I); cv2.imwrite(out, np.hstack([cv2.copyMakeBorder(i, 0, h - i.shape[0], 0, 0, cv2.BORDER_CONSTANT) for i in I]), [1, 90]); [print('LOG', l) for l in dict.fromkeys(logs)]; b.close()
