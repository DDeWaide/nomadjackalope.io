"""Plays the sounds of the game through the page's own player, in a real Chrome without a window, faster than life, and keeps what would come out of the headphones.
   nice -n 10 python3 _cryptids/audio/game_try.py OUT.wav [SECONDS] [-e "at(1, () => play('crash_wall', { at: [6, 1, -4] }));"] [-low] [-kits bray,minotaur]
Like street_try.py, but it waits for the game's own tape, and it knows more words: at(second, function), ear(x, y, z, turn), play(name, { ... }), beds({ ... }), S (= WD.sound), and
fly(from, to, second => [speed, dive]) which calls S.air as the game does, only less often. RAW = 1 takes compressor and soft top away, to see what goes into them. STILL = 1: the head hardly moves (quicker to draw).
-kits: the tapes of these creatures too (the first is WD.me, the second WD.rival).
Without -e a flight over the street runs: up, beating, gliding, a dive through a wall, the stare, the call, the blackout.
Prints loudness and peaks of both ears, how much was held down, the largest step from one sample to the next, and what the player says about itself. Draws both ears next to OUT."""
import base64, functools, http.server, importlib.util, json, pathlib, subprocess, sys, threading
import numpy as np
sys.dont_write_bytecode = True; ROOT = pathlib.Path(__file__).resolve().parents[2]; a = sys.argv[1:]; out = pathlib.Path(a.pop(0)).resolve(); T = float(a.pop(0)) if a and a[0][0] != '-' else 30.; js = ''; low = False; kits = []
while a:
    x = a.pop(0)
    if x == '-e': js += a.pop(0) + '\n'
    if x == '-low': low = True
    if x == '-kits': kits = a.pop(0).split(',')
js = js or """beds({ evening: 1, wind: .6, road: 1, crickets: .25, birds: 1, dogs: 1, cars: 1 }, .5); at(.6, () => play('take_off')); for (let t = 1.1; t < 5; t += .47) at(t, () => play('wing_beat', { gain: .35 + .5 * Math.max(.2, 1 - t / 6) }));
fly(.6, 14, t => t < 5 ? [Math.min(15, (t - .6) * 5), 0] : t < 8 ? [14, 0] : t < 10 ? [Math.min(36, 14 + (t - 8) * 24), 1] : t < 10.3 ? [9, 0] : t < 12.5 ? [7, 0] : [0, 0]); for (let t = .6; t < 10; t += .1) at(t, () => ear(0, 1.6 + Math.min(14, t * 4), -t * 6, 0));
at(8, () => play('whoosh', { rate: .8 })); at(10, () => { const p = [ear.x, ear.y, ear.z - 2]; play('crash_wall', { at: p }); play('glass_break', { at: p }); play('boom_low', {}); }); at(10.35, () => play('wing_open')); at(12.4, () => { play('land_soft', { at: [ear.x, ear.y - 2, ear.z] }); play('big_grass', { at: [ear.x, ear.y - 2, ear.z] }); });
at(14, () => { S.V = play('stare', { gain: .8 }); }); at(15.6, () => play('stare_hit', { at: [ear.x + 3, ear.y, ear.z - 14] })); at(18, () => S.V && S.V.stop(.4)); at(19, () => play('call_near')); at(22.5, () => play('call', { at: [ear.x - 40, ear.y, ear.z - 30] })); at(25.5, () => play('power_down'));"""
page = '<!doctype html><meta charset="utf-8"><body><script>(() => {\n' + (ROOT / '_cryptids/world/src/10_data.js').read_text() + '\nWD.faults = []; WD.at = "/cryptids/"; WD.low = LOW;\n'.replace('LOW', 'true' if low else 'false') + 'WD.KITS = ' + json.dumps(kits) + ';\n' + (ROOT / '_cryptids/world/src/70_sound.js').read_text() + '''
window.GO = async (T, js) => { const S = WD.sound, sr = 48000, A = new OfflineAudioContext(2, sr * T, sr), L = []; const t0 = performance.now(); let RAW = 0; if (/RAW = 1/.test(js)) { const n = A.createDynamicsCompressor.bind(A), w = A.createWaveShaper.bind(A); A.createDynamicsCompressor = () => { const g = A.createGain(); g.threshold = g.knee = g.ratio = g.attack = g.release = {}; return g; }; A.createWaveShaper = () => { const g = A.createGain(); g.gain.value = 2.5; return g; }; }
S.load(); S.test = true; await S.load(A); const took = performance.now() - t0; const extra = await S.more; for (const [i, k] of WD.KITS.entries()) { await S.kit(k); if (i < 2) WD[i ? 'rival' : 'me'] = { as: k, p: { x: 0, y: 0, z: 0 }, s: 1.17 }; } const took2 = performance.now() - t0, slim = S.memory(); /* here time runs faster than unpacking: everything has to be there before */ S.lid = 1e5; S.rest = 1e6; await S.all(); await new Promise(r => setTimeout(r, 50)); let count = 0, most = 0, none = 0, names = {};
const ear = (x, y, z, turn = 0) => { ear.x = x; ear.y = y; ear.z = z; const h = turn * Math.PI / 180; S.listen({ x, y, z }, { x: Math.sin(h), y: 0, z: -Math.cos(h) }, { x: 0, y: 1, z: 0 }); }, at = (t, f) => L.push([t, f]), play = (n, o) => { const v = S.play(n, o); if (v) { count++; names[n] = (names[n] || 0) + 1; } else none++; most = Math.max(most, S.voices.length); return v; }, beds = (...q) => S.beds(...q), fly = (a, b, f) => { for (let t = a; t < b; t += 1 / 18) at(t, () => S.air(...f(t))); }; ear(0, 1.6, 0, 0);
eval(js); for (let t = 0; t < T; t += /STILL = 1/.test(js) ? .4 : .1) at(t, () => ear(ear.x, ear.y, ear.z, ear.turn || 0)); const G = {}; for (const [t, f] of L) { const q = Math.ceil(t * sr / 128) * 128 / sr; if (q < T) (G[q] = G[q] || []).push(f); } for (const q in G) A.suspend(+q).then(() => { for (const f of G[q]) try { f(); } catch (e) { WD.faults.push(String(e.stack || e)); } A.resume(); }); const r0 = performance.now(), b = await A.startRendering(), draw = Math.round(performance.now() - r0), l = b.getChannelData(0), r = b.getChannelData(1), o = new Float32Array(l.length * 2); for (let i = 0; i < l.length; i++) { o[2 * i] = l[i]; o[2 * i + 1] = r[i]; } let s = ''; const u = new Uint8Array(o.buffer); for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return { extra, took: Math.round(took), all: Math.round(took2), draw, shifts: S.packs.map(t => +(t.q * 1000).toFixed(3)), whole: S.packs.map(t => !!t.whole), slim, count, none, most, names, faults: WD.faults, missing: S.missing, mb: S.memory().total, wav: btoa(s) }; }; })();</script>'''
class Q(http.server.SimpleHTTPRequestHandler):
    def __init__(s, *k, **w): super().__init__(*k, directory=str(ROOT), **w)
    def log_message(s, *k): pass
    def log_error(s, *k): print('the server:', s.path, *k[1:])
    def do_GET(s):
        if s.path == '/try.html': b = page.encode(); s.send_response(200); s.send_header('Content-Type', 'text/html'); s.send_header('Content-Length', str(len(b))); s.end_headers(); s.wfile.write(b)
        elif s.path == '/favicon.ico': s.send_response(204); s.end_headers()
        else: super().do_GET()
def run():
    from playwright.sync_api import sync_playwright
    h = http.server.ThreadingHTTPServer(('127.0.0.1', 0), Q); h.daemon_threads = True; threading.Thread(target=h.serve_forever, daemon=True).start()
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--disable-background-networking', '--mute-audio', '--no-proxy-server', '--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1'], timeout=60000); g = b.new_page(); g.on('console', lambda m: print('page:', m.text, flush=True)); g.on('pageerror', lambda e: print('error:', e)); g.goto(f'http://127.0.0.1:{h.server_port}/try.html'); g.evaluate('([T, js]) => { window.RUN = GO(T, js); window.RUN.catch(e => console.log(String(e.stack || e))); }', [T, js]); r = None
        for i in range(1500):
            r = g.evaluate('() => Promise.race([RUN, new Promise(r => setTimeout(() => r(null), 300))])')
            if r: break
        b.close()
    if not r: sys.exit('the page did not finish')
    return r
def main():
    r = run(); x = np.frombuffer(base64.b64decode(r.pop('wav')), np.float32).reshape(-1, 2); print(json.dumps(r)); out.parent.mkdir(parents=True, exist_ok=True); subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', '48000', '-ac', '2', '-i', '-', '-c:a', 'pcm_f32le', str(out)], input=x.tobytes(), check=True); d = lambda v: 20 * np.log10(v + 1e-9); w = 24000; n = len(x) // w; print('highest peak left %.1f right %.1f dB' % tuple(d(np.abs(x).max(0)))); print('loudness each half second, left/right dB:', ' '.join('%.0f/%.0f' % tuple(d(np.sqrt((x[i * w:(i + 1) * w] ** 2).mean(0)))) for i in range(n))); print('samples at the bend (over .72): %.3f %%, over .95: %.4f %%; largest step from one sample to the next: %.3f' % ((np.abs(x) > .72).mean() * 100, (np.abs(x) > .95).mean() * 100, np.abs(np.diff(x, axis=0)).max()))
    sp = importlib.util.spec_from_file_location('look', pathlib.Path(__file__).with_name('street_look.py')); lk = importlib.util.module_from_spec(sp); sp.loader.exec_module(lk); from scipy import signal; y = [signal.resample_poly(x[:, c].astype(float), 147, 160) for c in (0, 1)]; lk.sheet(str(out.with_suffix('.png')), [('left', y[0]), ('right', y[1])], 1, None, 1500, 240)
if __name__ == '__main__': main()
