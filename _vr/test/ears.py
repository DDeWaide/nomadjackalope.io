"""Hears the VR page: plays a scene and writes down exactly what reaches the two ears, sample for sample, as fast as the machine can.
usage: ears.py OUTDIR "js, or a .js file" [query]
The game's sound engine gets an offline recorder in place of the loudspeaker; the recorder stops before every picture, the page takes one step, and it goes on.
In the page: await PLAY('kn', 'first') starts a game in a view, T(n, dt) steps it, E('...') runs code inside it, and await REC(name, seconds, f, { dt, box }) records
while f(t, i) is called before every step (box: as in a headset beside the chest). Every recording is written as OUTDIR/name.wav, with its loudness, its peak and both ears in decibels, and OUTDIR/name.png if PIC=1."""
import os, sys, time, threading, functools, http.server, socketserver, pathlib, base64, json
import numpy as np
from playwright.sync_api import sync_playwright
from scipy.io import wavfile
from scipy.signal import lfilter, stft
ROOT = pathlib.Path(__file__).resolve().parents[2]
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass

def loud(x, sr):
    """integrated loudness (ITU-R BS.1770, with its gates), in LUFS"""
    def bi(b, a, y): return lfilter(b, a, y, axis=0)
    f0, G, Qf = 1681.974450955533, 3.999843853973347, .7071752369554196; K = np.tan(np.pi * f0 / sr); Vh = 10 ** (G / 20); Vb = Vh ** .4996667741545416; a0 = 1 + K / Qf + K * K
    y = bi([(Vh + Vb * K / Qf + K * K) / a0, 2 * (K * K - Vh) / a0, (Vh - Vb * K / Qf + K * K) / a0], [1, 2 * (K * K - 1) / a0, (1 - K / Qf + K * K) / a0], x)
    f0, Qf = 38.13547087602444, .5003270373238773; K = np.tan(np.pi * f0 / sr); a0 = 1 + K / Qf + K * K; y = bi([1, -2, 1], [1, 2 * (K * K - 1) / a0, (1 - K / Qf + K * K) / a0], y)
    n, h = int(.4 * sr), int(.1 * sr); p = np.array([(y[i:i + n] ** 2).mean(0).sum() for i in range(0, max(1, len(y) - n), h)]); L = -.691 + 10 * np.log10(p + 1e-12); q = p[L > -70]
    if not len(q): return -99.
    r = -.691 + 10 * np.log10(q.mean()) - 10; q = q[-.691 + 10 * np.log10(q) > r]; return float(-.691 + 10 * np.log10(q.mean()))
db = lambda v: float(20 * np.log10(max(1e-7, v)))
def tell(x, sr): return {'lufs': round(loud(x, sr), 1), 'peak': round(float(np.abs(x).max()), 3), 'L': round(db(np.sqrt((x[:, 0] ** 2).mean())), 1), 'R': round(db(np.sqrt((x[:, 1] ** 2).mean())), 1)}
def picture(f, x, sr, title=''):
    import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
    fig, ax = plt.subplots(3, 1, figsize=(15, 9), height_ratios=[1, 2, 2]); t = np.arange(len(x)) / sr; k = max(1, len(x) // 9000); n = len(x) // k * k
    for c, col in ((0, '#c23b22'), (1, '#2a5db0')): y = x[:n, c].reshape(-1, k); ax[0].fill_between(t[:n:k], y.min(1), y.max(1), color=col, alpha=.55, lw=0)
    ax[0].set_xlim(0, t[-1]); ax[0].set_ylabel('left red, right blue'); ax[0].set_title(title)
    for c in (0, 1): F, S, Z = stft(x[:, c], sr, nperseg=2048, noverlap=1536); ax[c + 1].pcolormesh(S, F[1:], 20 * np.log10(np.abs(Z[1:]) + 1e-7), vmin=-115, vmax=-35, cmap='magma', shading='auto', rasterized=True); ax[c + 1].set_yscale('log'); ax[c + 1].set_ylim(40, 16000); ax[c + 1].set_ylabel(('left', 'right')[c] + ', Hz')
    plt.tight_layout(); plt.savefig(f, dpi=70); plt.close()

HELP = r"""
VR.hold = true; window.TAPES = {}; window.WORK = {}; const nap = ms => new Promise(r => setTimeout(r, ms));
window.T = (n, d = .033) => { VR.blind = true; for (let i = 0; i < n; i++) VR.tick(d); }; window.E = c => VR.cur.test.eval(c);
window.PLAY = async (id, view) => { await VR.pack(id); VR.busy = false; if (VR.cur && VR.cur.id !== id) { VR.mode = 'doors'; VR.stage = false; VR.cur = null; } VR.choose(id); T(70, .05); VR.setPersp(view, true); T(6); };
/* the engine starts anew on a tape of its own */
window.TAPE = async (g, off) => {
  const S = g.Snd, need = ['sfx', 'voice', 'beds', 'c0', 'c1', 'c5', 'c6']; if (g.id === 'fp') { if (!S.ctx) S.ctx = off; for (const n of need) S.load(n); while (!need.every(n => S.buf[n])) await nap(40); } if (S.ctx && S.ctx.suspend && !S.ctx.taped && S.ctx !== off) S.ctx.suspend().catch(() => { }); off.taped = 1; Object.defineProperty(off, 'state', { get: () => 'running' }); delete S.vrBox; delete S.vkEars; S.on = true; S.tag = null;
  if (g.id === 'fp') { Object.assign(S, { ctx: off, cur: -1, voices: [], recent: [], line: null, quiet: 0, hold: 0, began: 0, nextT: 0, last: {}, beds: {}, owlT: 6 }); S.build(); await nap(30); }
  else { while (!S.buf || !S.mus.calm || !S.mus.fight || !S.mus.indoors) await nap(60); for (const k of ['fire', 'wind', 'mob', 'm_calm', 'm_fight', 'm_indoors', 's_calm', 's_fight', 's_indoors']) delete S[k]; Object.assign(S, { ctx: off, last: {}, live: 0, tk: 0, mood: undefined }); for (const f of g.foes) f.hush = 0; S.build(); S.beds(); S.music(); await nap(10); }
};
window.REC = async (name, sec, f, o = {}) => {
  const sr = 48000, dt = o.dt || 1 / 36, off = new OfflineAudioContext(2, Math.ceil(sr * sec), sr), g = VR.cur, go = () => OfflineAudioContext.prototype.resume.call(off).catch(() => { }); await TAPE(g, off); VR.xr = o.box ? (VR.xr || { taped: 1 }) : VR.xr && VR.xr.taped ? null : VR.xr;
  let i = 0, ms = 0; const n = Math.floor(sec / dt) - 1, one = () => { const t0 = performance.now(); try { f && f(i * dt, i); VR.blind = true; VR.tick(dt); } catch (e) { VR.fault('tape', e); } ms += performance.now() - t0; i++; if (i < n) off.suspend(i * dt).then(one, e => { VR.fault('tape stopped', e); go(); }); if (i > 1) go(); };
  let at = -1, idle = 0; const dog = setInterval(() => { if (off.currentTime !== at) { at = off.currentTime; idle = 0; } else if (++idle > 3) { console.log('tape', name, 'stood still at', at, 'step', i); idle = 0; go(); } }, 1000);
  const w0 = performance.now(); one(); const b = await off.startRendering(); clearInterval(dog); if (VR.xr && VR.xr.taped) VR.xr = null; TAPES[name] = b; WORK[name] = Math.round((performance.now() - w0 - ms) / sec) / 1000; return Math.round(ms / i * 10) / 10;
};
window.BYTES = (name, k) => { const a = new Uint8Array(TAPES[name].getChannelData(k).buffer), L = []; for (let i = 0; i < a.length; i += 32766) L.push(String.fromCharCode.apply(null, a.subarray(i, i + 32766))); return btoa(L.join('')); };
"""
def main():
    out, js = pathlib.Path(sys.argv[1]), sys.argv[2]; out.mkdir(parents=True, exist_ok=True); js = open(js, encoding='utf-8').read() if js.endswith('.js') else js; q = sys.argv[3] if len(sys.argv) > 3 else 'q=high&hold=1&room=0'
    srv = socketserver.ThreadingTCPServer(('127.0.0.1', 0), functools.partial(Q, directory=str(ROOT))); srv.daemon_threads = True; threading.Thread(target=srv.serve_forever, daemon=True).start()
    with sync_playwright() as p:
        ARGS = dict(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox', '--mute-audio', '--autoplay-policy=no-user-gesture-required']); keep = os.environ.get('KEEP')
        b = p.chromium.launch_persistent_context(keep, viewport={'width': 320, 'height': 240}, device_scale_factor=1, **ARGS) if keep else p.chromium.launch(**ARGS).new_context(viewport={'width': 320, 'height': 240}); pg = b.new_page(); logs = []; pg.set_default_timeout(1500000)
        pg.on('console', lambda m: logs.append(m.type + ': ' + m.text[:900]) if m.type in ('error', 'warning', 'log') and not any(w in m.text for w in ('GPU stall', 'deprecated with', '404', 'ReadPixels')) else None); pg.on('pageerror', lambda e: logs.append('PAGEERROR ' + str(e)[:1200]))
        t = time.time(); pg.goto(f'http://127.0.0.1:{srv.server_address[1]}{os.environ.get("PAGE", "/vr/")}index.html?{q}'); pg.wait_for_function('window.VR && VR.ready', timeout=60000); pg.evaluate('(() => { ' + HELP + ' })()')
        try: print('result:', json.dumps(pg.evaluate('(async () => { ' + js + ' })()'))[:6000])
        except Exception as e: print('SCRIPT ERROR', str(e)[:1800])
        print('faults:', pg.evaluate('VR.faults')); print('seconds of work for the sound engine in one second of sound (it waits for the pictures in between, so this is the most it can be):', pg.evaluate('WORK'))
        for n in pg.evaluate('Object.keys(TAPES)'):
            x = np.stack([np.frombuffer(base64.b64decode(pg.evaluate(f'BYTES({json.dumps(n)}, {k})')), np.float32) for k in (0, 1)], 1); sr = 48000; wavfile.write(out / f'{n}.wav', sr, x); print(f'  {n:22s}', tell(x, sr)); os.environ.get('PIC') and picture(out / f'{n}.png', x, sr, n)
        print('%.0f s' % (time.time() - t)); [print('  ', l) for l in logs[:int(os.environ.get("LOG", 12))]]; b.close()
if __name__ == '__main__': main()
