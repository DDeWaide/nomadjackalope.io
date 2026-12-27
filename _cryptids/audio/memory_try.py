"""How much of the sounds lies in memory while somebody smashes a street, and whether what is cut out of the packed tapes is exactly what lies on them.
   nice -n 15 python3 _cryptids/audio/memory_try.py [SECONDS] [-low] [-rest S] [-old DIR] [-only exact|smash]
In a real Chrome without a window, with the page's own player and a context that really runs. First every take of every tape is cut out and laid against the same place of the tape unpacked as a whole. Then SECONDS (60) of smashing:
steps, claws, walls, glass, cars, trees, voices, sparks seventy-two times a second, with the ears turning and moving; each five seconds a line: megabytes, voices, what came late and how late, what did not come at all. -rest: seconds after which something unused goes (60).
-old: another player and its tapes, to compare with: DIR/70_sound.js and DIR/audio (from `git show`). The browser's own memory is read from outside (what the page's process keeps for itself, /proc/PID/smaps_rollup), because a page can only count what it knows of."""
import functools, http.server, json, os, pathlib, re, sys, threading, time
sys.dont_write_bytecode = True; ROOT = pathlib.Path(__file__).resolve().parents[2]; a = sys.argv[1:]; T = float(a.pop(0)) if a and a[0][0] != '-' else 60.; low = '-low' in a; rest = float(a[a.index('-rest') + 1]) if '-rest' in a else 60.; old = pathlib.Path(a[a.index('-old') + 1]).resolve() if '-old' in a else None; only = a[a.index('-only') + 1] if '-only' in a else None
page = '<!doctype html><meta charset="utf-8"><body><script>(() => {\n' + (ROOT / '_cryptids/world/src/10_data.js').read_text() + '\nWD.faults = []; WD.at = "/cryptids/"; WD.low = LOW;\n'.replace('LOW', 'true' if low else 'false') + (old / '70_sound.js' if old else ROOT / '_cryptids/world/src/70_sound.js').read_text() + '''
window.EXACT = async hz => { const S = WD.sound; S.hz = hz; await S.load(); await S.more; const slim = S.memory(); S.lid = 1e5; S.rest = 1e6; const t0 = performance.now(); await S.all(); const took = performance.now() - t0, whole = [], R = []; for (const [i, f] of ['street.mp3', 'game.mp3'].entries()) whole[i] = (await new OfflineAudioContext(1, 1, hz).decodeAudioData(await (await fetch('/cryptids/audio/' + f)).arrayBuffer())).getChannelData(0);
  for (const k in S.J.s) for (const t of S.J.s[k].t || []) { const x = t.b.getChannelData(0), y = whole[t[3] || 0], j = Math.round(t[0] * hz), n = Math.min(x.length, Math.floor(t[1] * hz)) - 8; let best = 9, at = 0; for (let s = -6; s <= 6; s++) { let e = 0, p = 0; for (let i = 6; i < n; i += 3) { const d = x[i] - y[j + i + s]; e += d * d; p += y[j + i + s] ** 2; } const q = Math.sqrt(e / (p + 1e-12)); if (q < best) { best = q; at = s; } } R.push([k, best, at, x.length - Math.floor(t[1] * hz)]); }
  R.sort((a, b) => b[1] - a[1]); return { hz, takes: R.length, took: Math.round(took), offsets: S.packs.map(p => +(p.q * 1000).toFixed(3)), whole: S.packs.map(p => !!p.whole), worst: R.slice(0, 5).map(r => [r[0], +r[1].toFixed(4), r[2]]), shifts: [...new Set(R.map(r => r[2]))], short: R.filter(r => r[3] < 0).length, first: slim, all: S.memory(), faults: WD.faults }; };
window.SMASH = async (T, rest) => { const S = WD.sound, A = new AudioContext(); if (!S.memory) S.memory = () => { let n = 0; for (const t of S.tapes || []) if (t) n += t.t.length * 4; for (const k in S.buf) if (S.buf[k]) n += S.buf[k].length * 4; return { total: Math.round(n / 1e5) / 10, voices: S.voices.length }; }; if (A.state !== 'running') await A.resume(); S.rest = rest; const t0 = performance.now(); await S.load(A); const listed = performance.now() - t0; S.beds({ evening: .9, crickets: .2, wind: .5, road: .7, birds: .9, dogs: .6, cars: .7 }, 2); await S.more; const ready = performance.now() - t0; let asked = 0, now = 0, late = 0, never = 0, no = 0, worst = 0, top = 0, busy = 0, longest = 0; const ago = [], L = [];
  const slow = [], timed = (n, f) => { const t = performance.now(), r = f(), d = performance.now() - t; if (d > 4) slow.push([n, +d.toFixed(1), +((t - begin) / 1000).toFixed(1)]); return r; }, say = (n, o) => { asked++; const h = timed(n, () => S.play(n, o)); if (!h) { no++; return h; } if (h.voice) { now++; return h; } if (!('voice' in h) || h.name === '') return h; const t = performance.now(); ago.push([h, t, n]); return h; };
  const R = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)], P = d => ({ x: Math.sin(tt * .1) * 40 + R(-d, d), y: R(.2, 3), z: tt * 2 + R(-d, d) }); let tt = 0, k = 0; const begin = performance.now(); let was = begin;
  const NAMES = Object.keys(S.J.s).filter(n => S.J.s[n].t && !/^step|^big/.test(n)), CORE = ['wall_break', 'wood_snap', 'glass_break', 'glass_crack', 'rubble', 'wood_fall', 'siding', 'metal_dent', 'metal_hit', 'claw_wall', 'claw_metal', 'crash_wall', 'boom_low', 'crash_car', 'body_hit', 'branch', 'leaves', 'beam_fall', 'thud_grass', 'thud_asphalt', 'wet', 'creak', 'brick', 'stone'];
  await new Promise(done => { const step = () => { const t = performance.now(), f = t - was; was = t; tt = (t - begin) / 1000; if (tt > T) return done(); const c0 = performance.now(); timed('(listen)', () => S.listen({ x: Math.sin(tt * .1) * 40, y: 1.6 + Math.max(0, Math.sin(tt * .3)) * 9, z: tt * 2 }, { x: Math.sin(tt), y: 0, z: -Math.cos(tt) }, { x: 0, y: 1, z: 0 })); timed('(air)', () => S.air(Math.max(0, Math.sin(tt * .3)) * 30, tt % 20 > 17 ? 1 : 0)); k++; say('spark', { at: P(6) }); if (k % 9 === 0) say(pick(CORE), { at: P(7) }); if (k % 23 === 0) say('wing_beat', { gain: .5 }); if (k % 31 === 0) say(pick(['step_asphalt', 'step_grass', 'big_asphalt', 'big_grass']), { at: P(4) }); if (k % 97 === 0) say(pick(['scream', 'scream_man', 'shout', 'gasp', 'breath']), { at: P(12), man: Math.random() < .5, who: Math.floor(R(0, 12)) }); if (k % 211 === 0) say(pick(NAMES), { at: P(12) }); if (k % 700 === 0) { const h = say(pick(['fire', 'arc', 'hydrant', 'hum', 'panic', 'stare']), { at: P(8) }); setTimeout(() => h && h.stop(.3), 9000); }
      for (let i = ago.length - 1; i >= 0; i--) { const [h, t1, n] = ago[i]; if (h.voice) { late++; worst = Math.max(worst, t - t1); ago.splice(i, 1); L.push([n, Math.round(t - t1)]); } else if (t - t1 > 2500) { never++; ago.splice(i, 1); } } const c = performance.now() - c0; busy += c; longest = Math.max(longest, c); const m = S.memory(); top = Math.max(top, m.total); if (k % 360 === 0) console.log(tt.toFixed(0) + ' s: ' + JSON.stringify(m) + ' asked ' + asked + ', at once ' + now + ', late ' + late + ' (at most ' + Math.round(worst) + ' ms), too late ' + never + ', refused ' + no + '; heap ' + (performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1e6) : '?')); setTimeout(step, Math.max(0, 13.9 - (performance.now() - t))); }; step(); });
  return { listed: Math.round(listed), ready: Math.round(ready), top, end: S.memory(), asked, now, late, never, refused: no, worst: Math.round(worst), 'ms a picture': +(busy / k).toFixed(3), longest: +longest.toFixed(1), 'calls over 4 ms': slow.sort((a, b) => b[1] - a[1]).slice(0, 8), latest: L.sort((a, b) => b[1] - a[1]).slice(0, 8), faults: WD.faults, missing: S.missing, state: A.state }; }; })();</script>'''
class Q(http.server.SimpleHTTPRequestHandler):
    def __init__(s, *k, **w): super().__init__(*k, directory=str(ROOT), **w)
    def log_message(s, *k): pass
    def translate_path(s, path):
        p = path.split('?')[0]; return str(old / 'audio' / p.rsplit('/', 1)[1]) if old and p.startswith('/cryptids/audio/') else super().translate_path(path)
    def do_GET(s):
        if s.path == '/try.html': b = page.encode(); s.send_response(200); s.send_header('Content-Type', 'text/html'); s.send_header('Content-Length', str(len(b))); s.end_headers(); s.wfile.write(b)
        elif s.path == '/favicon.ico': s.send_response(204); s.end_headers()
        else: super().do_GET()
from playwright.sync_api import sync_playwright
h = http.server.ThreadingHTTPServer(('127.0.0.1', 0), Q); h.daemon_threads = True; threading.Thread(target=h.serve_forever, daemon=True).start()
def mine():
    """megabytes that the page's process holds for itself. Its process: the renderer that descends from this one and has the most"""
    up = {}; best = 0
    for d in os.listdir('/proc'):
        if d.isdigit():
            try: up[int(d)] = (int(re.search(r'PPid:\s*(\d+)', open(f'/proc/{d}/status').read())[1]), open(f'/proc/{d}/cmdline').read())
            except OSError: pass
    for d, (pp, c) in up.items():
        if '--type=renderer' not in c: continue
        k = d
        while k in up and k != os.getpid(): k = up[k][0]
        if k != os.getpid(): continue
        try: best = max(best, int(re.search(r'Private_Dirty:\s*(\d+)', open(f'/proc/{d}/smaps_rollup').read())[1]) / 1000)
        except OSError: pass
    return best
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--disable-background-networking', '--mute-audio', '--autoplay-policy=no-user-gesture-required', '--no-proxy-server', '--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1'], timeout=60000); u = f'http://127.0.0.1:{h.server_port}/try.html'
    for what, js, arg in (('exact', 'a => EXACT(a)', 44100), ('smash', '([T, rest]) => SMASH(T, rest)', [T, rest])):
        if only and what != only or old and what == 'exact': continue
        g = b.new_page(); g.on('console', lambda m: print('page:', m.text, flush=True)); g.on('pageerror', lambda e: print('error:', e)); g.set_default_timeout(int((T + 300) * 1000)); g.goto(u); g.evaluate('([js, a]) => { window.OUT = null; eval(js)(a).then(r => { window.OUT = r; }, e => { window.OUT = { error: String(e.stack || e) }; }); }', ['(' + js + ')', arg]); empty = mine(); top = 0; end = time.time() + T + 280; r = None; L = []
        while r is None and time.time() < end: g.wait_for_timeout(700); m = mine(); top = max(top, m); L.append(m); r = g.evaluate('() => window.OUT')
        g.wait_for_timeout(1200); print(what, json.dumps(r)); print('the browser itself: empty page %.0f MB, at most %.0f MB, at the end %.0f MB; every few seconds: %s' % (empty, top, mine(), ' '.join('%.0f' % v for v in L[::6])), flush=True); g.close()
    b.close()
