"""How much of what a scene of the tour is about can really be seen?
python3 _badlands/test/seen.py OUT [SEED] [ids]
At three moments of every scene the view is turned to what it is about and drawn twice, once without animals, birds, finds and houses. What differs near the middle is what can be seen of it: hills, trees, darkness and a coat of the ground's own colour count by themselves. On January 2, 2027 Damon marked three scenes in which "in view" meant a lion behind a rise and a badger fourteen metres off in the grass.
A scene passes when at its best moment at least .25 square degrees of it stand out (a full moon has .2). The pictures lie in OUT. All seventy scenes take half an hour."""
import sys, json, base64, pathlib
ROOT = pathlib.Path(__file__).resolve().parents[2]; sys.path.insert(0, str(ROOT / '_badlands' / 'test')); from look import serve
from playwright.sync_api import sync_playwright
out = pathlib.Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True); seed = int(sys.argv[2]) if len(sys.argv) > 2 else 7; only = sys.argv[3].split(',') if len(sys.argv) > 3 else None
# what is not one thing that stands somewhere (the land itself, the sky, the light, prints in the dust) or is drawn with the plants
WIDE = {'trail', 'edge', 'climb', 'haven', 'snow', 'snowfall', 'whitedawn', 'sunrise', 'wade', 'ice', 'flood', 'night', 'stars', 'aurora', 'bow', 'storm', 'devil', 'wander', 'lights', 'sign', 'cobbles', 'giant', 'nests', 'sleigh', 'hanger', 'ring'}
SET = r"""([seed, only]) => { const T = BL.tour; window.REAL = {}; for (const k of ['skyPress', 'hillStep', 'cloudStep', 'sheetStep', 'castStep', 'groundStep', 'stats']) REAL[k] = BL[k]; window.RR = BL.renderer.render.bind(BL.renderer); window.MUTE = on => { for (const k in REAL) BL[k] = on ? () => { } : REAL[k]; BL.renderer.render = on ? () => { } : RR; BL.album.on = false; }; MUTE(true); T.ask = String(seed); T.flat = true; if (only) T.plan = () => only.map(id => Object.assign({}, T.scenes.find(o => o.id === id))).map(o => (o.part = o.part || 'summer', o.twice = true, o)); BL.tick(.05); if (only) T.LEN = T.list.reduce((t, s) => t + s.T + 2.4, 12); window.DONE = {}; return T.list.length; }"""
GO = r"""async () => { const T = BL.tour; let n = 0; while (T.on && n++ < 60000) { BL.tick(.05); const s = T.s; if (T.phase === 'run' && s && s.look) { const k = s.t < s.secs * .2 ? -1 : s.t < s.secs * .45 ? 0 : s.t < s.secs * .7 ? 1 : 2, id = T.i + '/' + k; if (k >= 0 && !DONE[id]) { DONE[id] = 1; return [T.i + 1, s.id, s.part, k, +s.t.toFixed(1), BL.clock().replace(/ +/g, ' '), +BL.sky.sunEl.toFixed(1), !!s.look()]; } } if (n % 300 === 0) await new Promise(ok => setTimeout(ok, 0)); } return null; }"""
PIC = r"""() => { MUTE(false); const T = BL.tour, q = T.s.look(), f = BL.flat, me = BL.me, was = [f.yaw, f.pitch], x = q.x - BL.eye.x, z = q.z - BL.eye.z, d = Math.hypot(x, z), a = Math.atan2(-x, -z) - me.yaw, off = Math.atan2(Math.sin(a), Math.cos(a)); f.yaw = off; f.pitch = Math.atan2(q.y - BL.eye.y, d); const st = T.step; T.step = () => { }; me.veil = 0; BL.anew = true; BL.sky.expo = 0; BL.playerStep(0); BL.skyStep(0); BL.tick(1e-6); BL.settle(); BL.tick(1e-6);
  const c = document.getElementById('c'), W = c.width, H = c.height, K = document.createElement('canvas'); K.width = W; K.height = H; const g = K.getContext('2d', { willReadFrequently: true }); g.drawImage(c, 0, 0); const A = g.getImageData(0, 0, W, H).data.slice(), url = c.toDataURL('image/jpeg', .85);
  const hid = []; BL.scene.traverse(o => { if (o.isMesh && o.visible && (o.renderOrder >= 14 && o.renderOrder < 20 || o === (BL.small && BL.small.fly && BL.small.fly.m))) hid.push(o); }); BL.renderer.render = (s, k) => { const w = hid.map(o => o.visible); hid.forEach(o => o.visible = false); RR(s, k); hid.forEach((o, i) => o.visible = w[i]); }; BL.tick(1e-6); g.drawImage(c, 0, 0); const B = g.getImageData(0, 0, W, H).data; BL.renderer.render = RR;
  const px = BL.cam.fov / H, r = Math.max(9, Math.min(24, 57.3 * 1.6 / d)) / px; let n = 0, sum = 0, lum = 0, m = 0; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (Math.hypot(x - W / 2, y - H / 2) >= r) continue; const i = (y * W + x) * 4, e = Math.abs(A[i] - B[i]) + Math.abs(A[i + 1] - B[i + 1]) + Math.abs(A[i + 2] - B[i + 2]); lum += A[i] * .3 + A[i + 1] * .59 + A[i + 2] * .11; m++; if (e > 24) { n++; sum += e; } }
  T.step = st; f.yaw = was[0]; f.pitch = was[1]; MUTE(true); BL.playerStep(0); return { url, seen: +(n * px * px).toFixed(2), contrast: n ? Math.round(sum / n / 3) : 0, light: Math.round(lum / m), d: +d.toFixed(1) }; }"""
S = serve(ROOT); bad = []; now = [None, []]
def told():
    """what came of the scene that is over"""
    k, L = now
    if not k: return
    i, id_, part = k; top = max((q[0] for q in L), default=0); good = id_ in WIDE or top >= .25
    if not good: bad.append(id_)
    print('ok  ' if good else 'FAIL', f'{i:2d} {id_:10s} {part:7s}', ' | '.join(f'{s:6.2f} sq deg, {c:3d} off, light {l:3d}, {d:5.1f} m' for s, c, l, d, t in L) or 'nobody there', L[0][4] if L else '', flush=True)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox', '--mute-audio', '--disable-gpu-watchdog']); pg = b.new_page(viewport={'width': 600, 'height': 400}); pg.set_default_timeout(590000); pg.on('pageerror', lambda e: print('ERR', str(e)[:400], flush=True))
    pg.goto(f'http://127.0.0.1:{S.server_address[1]}/badlands/?hold=1&shots=1&fresh=1&dome=256&fix=1&album=0&q=solo'); pg.wait_for_function('window.BL && (BL.ready || BL.dead)'); print(pg.evaluate(SET, [seed, only]), 'scenes, build', pg.evaluate('BL.stamp'), flush=True)
    while True:
        r = pg.evaluate(GO)
        if not r: break
        k = (r[0], r[1], r[2])
        if k != now[0]: told(); now = [k, []]
        if not r[7]: continue
        u = pg.evaluate(PIC); (out / f'{r[0]:02d}_{r[1]}{r[3]}.jpg').write_bytes(base64.b64decode(u.pop('url').split(',', 1)[1])); now[1].append((u['seen'], u['contrast'], u['light'], u['d'], r[5]))
    told(); faults = pg.evaluate('BL.faults'); b.close()
print('ok  ' if not faults else 'FAIL', 'no faults', faults); S.shutdown()
print('PASS' if not bad and not faults else f'FAIL {bad}'); sys.exit(1 if bad or faults else 0)
