"""The pictures in the field book (src/66_album.js).   python3 _badlands/test/album.py [OUTDIR] [query, q=solo]
On the page, without a headset:
1. Whoever arrives at the floor of the old sea and looks at the sea lizard finds it, and its entry gets a picture: 512 by 384, not empty, with the lizard's bank in it. No shader is made
   a second time for it, the chip reports no error, and the picture the eyes get right after is the same as without it.
2. The sign, the book and the blinders are no part of a picture: one taken with all three before the head is the same as one taken without them.
3. The book lays the picture beside its entry. With all 72 found and every one with a picture, no page runs over its bottom edge and no line is cut off.
4. A thing that stands in the book from an earlier visit without a picture gets one the next time it is looked at, and is not counted twice. So it does when the chip's points have to
   be read at once (?album=sync), which is what the game falls back to.
5. Emptying the book takes the pictures with it.
6. Kept: without ?fresh=1 the picture is still there after the page is loaded again, the front page counts it and shows it with a link that saves it, and emptying the book there
   removes it for good.
7. Nothing is missing at the edge of a picture. Plants are laid out only where the eyes look (view.wide), and a picture is turned toward its thing; so it is taken turned as far as the
   album allows, then the head is turned that way and the same picture is taken again: the two must be alike. The same camera turned 40 degrees further shows what the test would
   see if plants were missing. Once as on a screen, once with the wider view a headset has.
8. A herd behind a bank is written down when it is looked at, as ever, but its picture waits until the land no longer hides it (BL.clear).
9. The lights: their entry is written at dawn, when they are gone. The picture is taken while the great stone sings, held, and given to the entry when it comes.
In an emulated Quest 3 (IWER, as test/emu.py):
10. A picture taken with the headset on is not empty, shows no sign and no book although both hang before the head, and both eyes go on getting their pictures.
OUTDIR gets the pictures to look at. Exits non-zero if one of these is wrong. ONLY=abcd in the environment runs a part: a 1 to 5, b 7 to 9, c 6, d 10 (the whole takes about a quarter of an hour without a graphics card)."""
import base64, io, json, os, pathlib, sys, time
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent)); from look import serve
from playwright.sync_api import sync_playwright
from PIL import Image
import numpy as np
ROOT = pathlib.Path(__file__).resolve().parents[2]
ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox', '--mute-audio', '--autoplay-policy=no-user-gesture-required', '--disable-gpu-watchdog', '--disable-gpu-process-crash-limit']
# helpers that live in the page: T(n) draws n pictures with a breath after each (the chip tells that it is done only between two tasks); URL(blob) turns a picture into text
HELP = r"""window.T = async (n, dt = 1 / 30) => { for (let i = 0; i < n; i++) { BL.tick(dt); await new Promise(r => setTimeout(r, 12)); } };
window.URLOF = b => new Promise(ok => { if (!b) return ok(''); const f = new FileReader(); f.onload = () => ok(f.result); f.readAsDataURL(b); });
window.UNTIL = async (f, n = 240, dt = 1 / 30) => { for (let i = 0; i < n && !f(); i++) await T(1, dt); return !!f(); };
window.EYES = () => document.getElementById('c').toDataURL('image/png');
window.SEA = () => { BL.setSize('hare', true); BL.sky.doy = 200; BL.setTime(10); BL.sky.paused = true; BL.weather.act = 'fair'; BL.weather.len = 1e9; BL.goPlace(9); BL.me.veil = 0; BL.flat.yaw = 0; BL.flat.pitch = .06; BL.playerStep(0); BL.settle(); };"""
FIND = r"""async () => { const A = BL.album, r = BL.renderer; SEA(); delete BL.book.got.mosa; await T(2, 1e-4); const before = r.info.programs.length, n0 = Object.keys(BL.book.got).length;
  const found = await UNTIL(() => BL.book.got.mosa, 120), had = await UNTIL(() => A.has.mosa, 120, 1e-4), b = await A.get('mosa');
  return { found, had, way: A.sync ? 'at once' : 'through the chip\'s own buffer', n: Object.keys(BL.book.got).length - n0, bytes: b ? b.size : 0, type: b ? b.type : '', url: await URLOF(b), programs: [before, r.info.programs.length], gl: BL.gl.getError(), faults: BL.faults.slice(0, 4), on: A.on, bad: A.bad, pend: !!A.pend, rt: !!A.rt }; }"""
# the same moment drawn three times: plainly, with a picture taken before it, and plainly again. dt is next to nothing, so nothing moves in between
SAME = r"""async () => { const A = BL.album; SEA(); await T(3, 1e-4); const a = EYES(); A.next = 0; A.ask('snow', null, false, true); BL.tick(1e-4); const b = EYES(), took = !!(A.pend || A.raw); await UNTIL(() => A.early.snow, 60, 1e-4); await T(1, 1e-4); const c = EYES();
  /* a minute without a find: the sheet the pictures are drawn on is given back, and the next picture gets a new one */
  BL.now += 61; await T(2, 1e-4); const gone = !A.rt; A.next = 0; A.ask('storm', null, false, true); const again = await UNTIL(() => A.early.storm, 60, 1e-4); return { a, b, c, took, got: !!A.early.snow, gone, again, gl: BL.gl.getError() }; }"""
BOOK = r"""async () => { const B = BL.book, A = BL.album, cv = document.querySelector('#book canvas'); B.open = true; B.want = 'mosa'; B.draw(); await new Promise(r => setTimeout(r, 400)); B.draw(); const one = cv.toDataURL('image/png'), page = B.page, pages = B.pages().length;
  /* every entry found, every one with the same picture: the fullest the book can get */
  const rec = { t: Date.now(), type: 'image/jpeg', data: await (await A.get('mosa')).arrayBuffer() }; let k = 0; for (const id of B.ids()) { if (!B.got[id]) B.got[id] = { t: Date.now() - 1e6 + k++, clock: '10:00 am', x: 0, z: 0 }; if (!A.has[id]) A.shelve(id, rec); }
  B.page = 0; B.drawn = ''; B.draw(); const full = B.pages().length, out = [], cut = B.ids().filter(id => B.fit(id).cut), small = B.ids().filter(id => B.fit(id).px < 27).length; for (let i = 0; i < full; i++) { B.page = i; B.draw(); await new Promise(r => setTimeout(r, 250)); B.draw(); out.push(cv.toDataURL('image/png')); }
  return { one, page, pages, full, out, cut, small, most: Math.max(...B.pages().map(p => p.L.length)), faults: BL.faults.slice(0, 4) }; }"""
OLD = r"""async sync => { const A = BL.album, B = BL.book; BL.newBook(); const emptied = A.list().length === 0 && !Object.keys(A.has).length && B.pages().length; A.sync = sync; SEA(); B.got.mosa = { t: 5, clock: '9:00 am', x: 0, z: 0 }; const n0 = Object.keys(B.got).length; let said = ''; const say = BL.say; BL.say = (t, s) => { said = t; say(t, s); };
  const had = await UNTIL(() => A.has.mosa, 200); BL.say = say; const b = await A.get('mosa'); return { emptied, had, n: Object.keys(B.got).length - n0, said, t: B.got.mosa && B.got.mosa.t, url: await URLOF(b), sync: A.sync, bad: A.bad, gl: BL.gl.getError(), faults: BL.faults.slice(0, 4) }; }"""
KEPT = r"""async () => { const A = BL.album; await new Promise(r => setTimeout(r, 600)); const b = await A.get('mosa'); BL.pageStep(); const line = document.getElementById('mybook').textContent, pics = document.getElementById('pics'); pics.click(); await new Promise(r => setTimeout(r, 900));
  const im = document.querySelector('#reel img'), a = document.querySelector('#reel a'); return { has: !!A.has.mosa, bytes: b ? b.size : 0, got: !!BL.book.got.mosa, line, shown: document.querySelectorAll('#reel figure').length, wide: im ? im.naturalWidth : 0, alt: im ? im.alt : '', save: a ? a.download : '', open: !document.getElementById('shots').hidden }; }"""
GONE = r"""async () => { await new Promise(r => setTimeout(r, 600)); return { has: Object.keys(BL.album.has), got: Object.keys(BL.book.got), line: document.getElementById('mybook').hidden }; }"""
# at the creek, as a hare among the willows. P1: turned toward a spot 30 degrees aside, as far as the album allows. P1b: the same once more (what changes by itself from one picture
# to the next). P2: the very same camera with the head turned its way. P3 and P4: the same pair with the camera 40 degrees further round
EDGE = r"""async vr => { const A = BL.album, me = BL.me, V = THREE.Vector3; BL.view.vr = vr; BL.setSize('hare', true); BL.sky.doy = 170; BL.setTime(15); BL.sky.paused = true; BL.weather.act = 'fair'; BL.weather.len = 1e9; BL.goPlace(2); me.veil = 0; BL.flat.yaw = 0; BL.flat.pitch = .02; BL.playerStep(0); BL.settle(); await T(40, 1e-4);
  const shot = async (at, same) => { delete A.early.hanger; delete A.doing.hanger; /* whatever was found on the way here had asked first, and then this one came too late */ A.asks.length = 0; A.next = 0; if (same) { A.doing.hanger = 1; A.asks.push({ id: 'hanger', early: true, old: false, t: BL.now, at: null, same: true }); } else A.ask('hanger', at, false, true); await UNTIL(() => A.early.hanger, 80, 1e-4); const r = A.early.hanger; return r ? URLOF(new Blob([r.data], { type: 'image/jpeg' })) : ''; };
  const turn = d => { BL.flat.yaw = Math.atan2(-d.x, -d.z) - me.yaw; BL.flat.pitch = Math.asin(d.y); BL.playerStep(0); BL.settle(); }, fwd = () => new V(0, 0, -1).applyQuaternion(BL.head.q).applyAxisAngle(new V(0, 1, 0), me.yaw), f0 = fwd(), a = 30 * Math.PI / 180, y0 = Math.atan2(-f0.x, -f0.z), E = BL.eye;
  const p1 = await shot({ x: E.x - Math.sin(y0 + a) * 12, y: E.y + 2.5, z: E.z - Math.cos(y0 + a) * 12, r: 6 }), L = A.lens, d1 = new V(0, 0, -1).applyQuaternion(L.quaternion), rot = Math.acos(Math.min(1, d1.dot(f0))) * 180 / Math.PI, fov = L.fov, wide = Math.acos(BL.view.wide) * 180 / Math.PI, p1b = await shot(null, true);
  turn(d1); await T(2, 1e-4); const p2 = await shot(null, true);
  /* and wrong on purpose */ turn(f0); await T(2, 1e-4); const q = new THREE.Quaternion().setFromAxisAngle(new V(0, 1, 0), 40 * Math.PI / 180), keep = L.quaternion.clone(); L.quaternion.premultiply(q); const d3 = new V(0, 0, -1).applyQuaternion(L.quaternion), p3 = await shot(null, true); turn(d3); await T(2, 1e-4); const p4 = await shot(null, true); L.quaternion.copy(keep); BL.view.vr = false;
  return { p1, p1b, p2, p3, p4, rot: +rot.toFixed(1), fov: +fov.toFixed(1), wide: +wide.toFixed(1), faults: BL.faults.slice(0, 4) }; }"""
# two spots 60 m off, one that the land hides and one in plain view, each looked at for a good second as the game looks at things (BL.look)
HID = r"""async () => { const A = BL.album, B = BL.book, me = BL.me, E = BL.eye; BL.newBook(); SEA(); let hid = null, open = null; for (let i = 0; i < 72 && !(hid && open); i++) { const a = i / 72 * 6.283, x = E.x + Math.cos(a) * 60, z = E.z + Math.sin(a) * 60, y = BL.world.ground(x, z, 1) + .3; if (BL.clear(x, y + .12, z)) open = open || [x, y, z]; else hid = hid || [x, y, z]; } if (!hid || !open) return { none: true };
  const gaze = async (q, n = 40) => { BL.flat.yaw = Math.atan2(-(q[0] - me.x), -(q[2] - me.z)) - me.yaw; BL.flat.pitch = Math.asin((q[1] - E.y) / Math.hypot(q[0] - E.x, q[1] - E.y, q[2] - E.z)); BL.playerStep(0); BL.settle(); for (let i = 0; i < n && !A.has.ring; i++) { BL.look('ring', q[0], q[1], q[2], 200, 1 / 30, .9); await T(1); } };
  await gaze(hid); const hidden = { found: !!B.got.ring, pic: !!A.has.ring, asked: A.asks.length + (A.pend ? 1 : 0) + (A.raw ? 1 : 0) }; /* a hidden thing is asked about again after a second and a half at the earliest, so the look in plain view takes up to three */ await gaze(open, 150); const later = !!A.has.ring; return { hidden, later, n: Object.keys(B.got).length, faults: BL.faults.slice(0, 4) }; }"""
LIGHTS = r"""async () => { const A = BL.album, B = BL.book; BL.newBook(); BL.setSize('hare', true); BL.sky.doy = 170; BL.setTime(23); BL.weather.act = 'fair'; BL.weather.len = 1e9; BL.visit.jump('chord', 8.6); BL.me.veil = 0; BL.flat.pitch = .35; BL.playerStep(0); BL.settle(); const early = await UNTIL(() => A.early.lights, 120), before = !!B.got.lights, had = !!A.has.lights, r = A.early.lights, url = r ? await URLOF(new Blob([r.data], { type: 'image/jpeg' })) : '';
  BL.find('lights'); const after = !!A.has.lights && !A.early.lights, b = await A.get('lights'); BL.visit.end(); return { early, before, had, after, same: !!b && !!r && b.size === r.data.byteLength, url, faults: BL.faults.slice(0, 4) }; }"""
# in the emulated headset: a picture with nothing before the head, then one with the sign up and the book open. No time passes in between, so nothing moves. Both stand for entries
# that take in the same 60 degrees (snow, the creek that runs)
HEAD = r"""async () => { const A = BL.album, wait = async (f, n = 400) => { for (let i = 0; i < n && !f(); i++) await F(1); return !!f(); }; BL.sky.paused = true; BL.weather.act = 'fair'; BL.weather.len = 1e9; await F(100); const loop = BL.tick; let dt0 = null; BL.tick = (dt, xf, off) => loop(dt0 === null ? dt : dt0, xf, off);
  dt0 = 0; await F(3); A.ask('snow', null, false, true); const a = await wait(() => A.early.snow); BL.say('THIS SIGN IS NO PART OF THE LAND', 99); BL.book.open = true; await F(4); const up = BL.book.mesh.visible; A.next = 0; A.ask('flood', null, false, true); const b = await wait(() => A.early.flood); dt0 = null; BL.tick = loop; await F(6);
  const u = async id => URLOF(A.early[id] ? new Blob([A.early[id].data], { type: 'image/jpeg' }) : null); return { a, b, up, plain: await u('snow'), busy: await u('flood'), heads: BL.heads, way: BL.way, faults: BL.faults.slice(0, 4), gl: BL.gl.getError(), on: A.on, sync: A.sync, bad: A.bad }; }"""

def img(url): return np.asarray(Image.open(io.BytesIO(base64.b64decode(url.split(',', 1)[1]))).convert('RGB')).astype(np.float32)
def save(url, path): path.write_bytes(base64.b64decode(url.split(',', 1)[1]))
def apart(a, b): return float(np.abs(a - b).mean())

def main():
    args = sys.argv[1:]; out = pathlib.Path(args.pop(0)) if args and '=' not in args[0] else pathlib.Path('/tmp/album'); out.mkdir(parents=True, exist_ok=True); q = args[0] if args else 'q=solo'; s = serve(); fail = 0; t0 = time.time()
    def say(ok, *a): nonlocal fail; fail += not ok; print('ok  ' if ok else 'FAIL', *a, flush=True)
    only = os.environ.get('ONLY', 'abcd')
    base = f'http://127.0.0.1:{s.server_address[1]}/badlands/'
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS)
        def page(query, w=640, h=400, ctx=None):
            pg = ctx.new_page() if ctx else b.new_page(viewport={'width': w, 'height': h}); pg.set_viewport_size({'width': w, 'height': h}); pg.set_default_timeout(900000); pg.on('pageerror', lambda e: say(False, 'page error', str(e)[:400])); pg.on('console', lambda m: say(False, 'the page complains:', m.text[:400]) if m.type == 'error' and '404' not in m.text else None)
            pg.add_init_script(HELP); pg.goto(base + '?' + query); pg.wait_for_function('window.BL && (BL.ready || BL.dead)'); dead = pg.evaluate('BL.dead || ""'); assert not dead, dead; return pg
        pg = page(f'hold=1&shots=1&fresh=1&fix=1&{q}'); print(q, 'build', pg.evaluate('BL.stamp'), flush=True)
        if 'a' in only:
            # 1
            r = pg.evaluate(FIND); say(r['found'] and r['had'] and r['n'] == 1, 'looking at the sea lizard writes it into the book, and a picture is taken', r['way'], f"({r['bytes'] // 1024} KB, {r['type']})")
            if r['url']:
                save(r['url'], out / 'find.jpg'); a = img(r['url']); say(a.shape == (384, 512, 3) and a.std() > 12 and a[:, :, 1].max() - a[:, :, 1].min() > 60, f'the picture is {a.shape[1]} by {a.shape[0]} and not empty: its points differ by {a.std():.0f} of 255 on average, sky above ({a[:60].mean():.0f}) and ground below ({a[-60:].mean():.0f})')
            say(r['programs'][0] == r['programs'][1], 'no shader was made a second time for it:', r['programs']); say(not r['gl'] and not r['faults'] and r['on'] and not r['bad'], 'no error from the chip, no fault', r['gl'], r['faults'])
            r2 = pg.evaluate(SAME); A, B, C = img(r2['a']), img(r2['b']), img(r2['c']); say(r2['took'] and r2['got'] and apart(A, B) < .6 and apart(A, C) < .6 and not r2['gl'], f"the eyes' picture is the same with a picture taken before it: {apart(A, B):.2f} of 255 apart, and {apart(A, C):.2f} afterwards")
            save(r2['b'], out / 'eyes_with.png'); say(r2['gone'] and r2['again'], 'after a minute without a find the sheet the pictures are drawn on is given back, and the next picture is taken all the same')
            # 3
            r3 = pg.evaluate(BOOK); save(r3['one'], out / 'book_one.png'); one = img(r3['one']); paper = np.array([239, 227, 198], np.float32); col = one[150:1096, 74:354]; pic = (np.abs(col - paper).max(axis=2) > 60).mean()
            say(pic > .10, f'the book shows the picture beside its entry: {100 * pic:.0f} % of the left column is no paper (page {r3["page"] + 1} of {r3["pages"]})')
            over = []
            for i, u in enumerate(r3['out']):
                save(u, out / f'book_full_{i + 1:02d}.png'); im = img(u); band = im[1098:1114, 40:984]; over += [i + 1] if (band.min(axis=2) < 150).any() else []
            say(not over and not r3['cut'] and r3['most'] <= 4, f"with all 72 found and pictured the book has {r3['full']} pages, at most {r3['most']} entries on one, none runs over the bottom edge, and no text is cut off ({r3['small']} are set smaller to fit)", over, r3['cut'])
            # 4 and 5
            for sync in (False, True):
                r4 = pg.evaluate(OLD, sync); say(r4['emptied'] and r4['had'] and r4['n'] == 0 and r4['t'] == 5 and 'picture' in r4['said'] and r4['sync'] == sync and not r4['bad'] and not r4['gl'] and not r4['faults'], ('read at once: ' if sync else '') + 'emptying the book empties the pictures; an old entry without a picture gets one when it is looked at again, and it is said:', repr(r4['said']), r4['faults'], r4['gl'])
                if r4['url']: save(r4['url'], out / ('old_sync.jpg' if sync else 'old.jpg')); a = img(r4['url']); say(a.std() > 12, f'and that picture is not empty either ({a.std():.0f})')
            pg.evaluate('BL.album.sync = false')
        if 'b' in only:
            if 'a' not in only: pg.evaluate(FIND)
            # 7
            for vr in (False, True):
                e = pg.evaluate(EDGE, vr); n = 'vr' if vr else 'flat'
                K = ('p1', 'p1b', 'p2', 'p3', 'p4')
                if not all(e[k] for k in K): say(False, 'no pictures for the edge', {k: v for k, v in e.items() if not k.startswith('p')}); continue
                P = [img(e[k]) for k in K]; [save(e[k], out / f'edge_{n}_{k}.jpg') for k in K]
                # the third of the picture that lies farthest from where the head looks, below the clouds (which are drawn anew when the head has turned): how many of its points differ plainly
                off = lambda a, b: 100 * float((np.abs(a - b).max(axis=2)[130:, :171] > 30).mean()); own, good, bad = off(P[0], P[1]), off(P[0], P[2]), off(P[3], P[4])
                say(e['rot'] > 5 and good < max(.8, own + .5) and bad > 3 and not e['faults'], f"{'as in a headset' if vr else 'as on a screen'} (laid out to {e['wide']:.0f} degrees): a picture turned {e['rot']} degrees aside, {e['fov']:.0f} degrees high, lacks nothing at its far edge: {good:.2f} % of the points there differ from the same picture with the head turned that way ({own:.2f} % differ from one picture to the next anyway). Turned 40 degrees further it would lack plants, and that shows: {bad:.1f} %")
            # 8
            h = pg.evaluate(HID)
            if h.get('none'): say(False, 'no hidden and no open spot 60 m from the old sea: that a picture waits could not be tried')
            else: say(h['hidden']['found'] and not h['hidden']['pic'] and not h['hidden']['asked'] and h['later'] and not h['faults'], 'a thing that the land hides is written down when it is looked at, but no picture is taken; in plain view it gets its picture', h['hidden'], h['n'], h['faults'])
            # 9
            l = pg.evaluate(LIGHTS); say(l['early'] and not l['before'] and not l['had'] and l['after'] and l['same'] and not l['faults'], 'the picture of the lights is taken while the stone sings and held; when the entry is written, it is given to it', {k: v for k, v in l.items() if k != 'url'})
            if l['url']: save(l['url'], out / 'lights.jpg'); a = img(l['url']); say(a.std() > 12, f'and it is not empty ({a.std():.0f})')
        pg.close()
        if 'c' in only:
            # 6: kept from one visit to the next
            ctx = b.new_context(); pg = page(f'hold=1&shots=1&fix=1&{q}', ctx=ctx); r = pg.evaluate(FIND); say(r['found'] and r['had'], 'without ?fresh: found and pictured'); pg.evaluate('new Promise(r => setTimeout(r, 800))'); pg.close()
            pg = page(f'hold=1&shots=1&fix=1&{q}', 900, 700, ctx=ctx); k = pg.evaluate(KEPT); say(k['has'] and k['got'] and k['bytes'] == r['bytes'], f"after the page is loaded again the picture is still there, the same {k['bytes']} bytes")
            say('1 with a picture' in k['line'] and k['open'] and k['shown'] == 1 and k['wide'] == 512 and k['save'].endswith('mosa.jpg') and k['alt'], 'the front page counts it and shows it, with a link that saves it:', repr(k['line']), k['save'], repr(k['alt'])); pg.screenshot(path=str(out / 'front.png'))
            pg.evaluate('BL.newBook()'); pg.evaluate('new Promise(r => setTimeout(r, 800))'); pg.close(); pg = page(f'hold=1&shots=1&fix=1&{q}', ctx=ctx); g = pg.evaluate(GONE); say(not g['has'] and not g['got'] and g['line'], 'emptied there, it is gone for good', g); pg.close(); ctx.close()
        if 'd' in only:
            # 10: with a headset on
            setup = open(ROOT / '_vr/test/lib/iwer.min.js').read() + ";window.dev = new IWER.XRDevice(IWER.metaQuest3, { stereoEnabled: true }); dev.installRuntime({ forceInstall: true });window.HEAD = (x, y, z, tx, ty, tz) => { const T = THREE, m = new T.Matrix4().lookAt(new T.Vector3(x, y, z), new T.Vector3(tx, ty, tz), new T.Vector3(0, 1, 0)), r = new T.Quaternion().setFromRotationMatrix(m); dev.position.set(x, y, z); dev.quaternion.set(r.x, r.y, r.z, r.w); };window.F = n => new Promise(ok => { const a = BL.frameN + n; const t = setInterval(() => { if (BL.frameN >= a) { clearInterval(t); ok(); } }, 20); });"
            for name, ua in (('headset alone', ''), ('headset on a PC', 'pc')):
                pg = b.new_context(viewport={'width': 1200, 'height': 640}, device_scale_factor=1).new_page(); pg.set_default_timeout(900000); pg.on('pageerror', lambda e: say(False, 'page error', str(e)[:400])); pg.add_init_script(setup + HELP)
                pg.goto(base + '?' + ('q=high&pair=1' if ua else q) + '&scale=.5&place=10&t=10&day=200&shots=1&fresh=1'); pg.wait_for_function('window.BL && (BL.ready || BL.dead)'); pg.evaluate('(async () => { HEAD(0, 1.62, 0, 0, 1.5, -1); await BL.enter(); await F(4); })()')
                h = pg.evaluate(HEAD); ok = h['a'] and h['b'] and h['up'] and h['plain'] and h['busy']
                if ok:
                    A, B = img(h['plain']), img(h['busy']); save(h['plain'], out / f"head_{'pc' if ua else 'solo'}.jpg"); save(h['busy'], out / f"head_{'pc' if ua else 'solo'}_busy.jpg"); d = apart(A, B)
                    say(A.std() > 12 and d < 1.5 and not h['faults'] and not h['gl'] and h['on'] and not h['bad'], f"{name} ({h['way']} way): a picture taken with the headset on is not empty ({A.std():.0f}), and with the sign up and the book open it is the same ({d:.2f} of 255 apart)", h['faults'], h['gl'])
                else: say(False, name + ': no picture in the headset', {k: v for k, v in h.items() if k not in ('plain', 'busy')})
                n0 = pg.evaluate('BL.heads'); pg.evaluate('F(20)'); n1 = pg.evaluate('BL.heads'); say(n1 - n0 >= 18, f'{name}: both eyes go on getting their pictures ({n1 - n0} in 20 frames)'); save(pg.evaluate('new Promise(ok => { const f = BL.stats; BL.stats = (...a) => { f(...a); BL.stats = f; ok(document.getElementById("c").toDataURL("image/jpeg", .9)); }; })'), out / f"eyes_{'pc' if ua else 'solo'}.jpg"); pg.close()
        b.close()
    s.shutdown(); print(('PASS' if not fail else f'FAIL ({fail})') + f', {time.time() - t0:.0f} s, pictures in {out}'); sys.exit(1 if fail else 0)
if __name__ == '__main__': main()
