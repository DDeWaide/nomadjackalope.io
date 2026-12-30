"""Is anything too loud, does anything crack? Half minutes of both games, recorded as in ears.py, with the music on a track of its own.
usage: loud.py OUTDIR [scene scene ...]      without names: all of them (SCENES below); LOUD=6 how many decibels over the music are allowed
For every scene: how loud the whole is, its peak, samples at the limit; the music by itself; for how long everything else together was more than
LOUD decibels louder than the music, and when. Then the sounds that begin, end or go round with a step (a step is heard as a click).
QUERY='q=high&hold=1&room=0&ears=0': the same with the flat games' own balance, to compare with.
OUTDIR/scene.wav: channels 1 and 2 are what he hears, 3 and 4 the same before the limiter, 5 and 6 the music alone."""
import sys, os, pathlib, json, base64, threading, functools, socketserver, time
import numpy as np
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent)); import ears
from playwright.sync_api import sync_playwright
from scipy.io import wavfile
from scipy.signal import lfilter
MORE = r"""
/* six channels in place of two, for the next recording only */
{ const O = window.OfflineAudioContext, real = Object.getOwnPropertyDescriptor(BaseAudioContext.prototype, 'destination').get; window.OfflineAudioContext = class extends O { constructor(n, len, sr) { const six = window.STEMS; super(six ? 6 : n, len, sr); if (six) { window.STEMS = 0; const mix = this.createGain(), sp = this.createChannelSplitter(2), mg = this.__mg = this.createChannelMerger(6); mix.channelCount = 2; mix.channelCountMode = 'explicit'; mix.connect(sp); sp.connect(mg, 0, 0); sp.connect(mg, 1, 1); mg.connect(real.call(this)); Object.defineProperty(this, 'destination', { configurable: true, get: () => mix }); } } }; }
window.TAPS = () => { const S = VR.cur.Snd, X = S.vkEars, c = S.ctx, mg = c.__mg; if (!mg || c.__on || !S.out || (VR.ears.on && !(X && X.tune))) return; c.__on = 1; const put = (n, k) => { const g = c.createGain(), sp = c.createChannelSplitter(2); g.channelCount = 2; g.channelCountMode = 'explicit'; n.connect(g); g.connect(sp); sp.connect(mg, 0, k); sp.connect(mg, 1, k + 1); }; put(S.out, 2); put(VR.ears.on ? X.tune : S.duck || S.song, 4); };
/* every sound that is started while the tape runs: with what does it begin and end, and where does it go round */
window.STARTS = {}; window.EV = []; { const to = new WeakMap(), c0 = AudioNode.prototype.connect; AudioNode.prototype.connect = function (d, ...a) { if (!to.has(this)) to.set(this, d); return c0.call(this, d, ...a); };
  for (const k of ['setValueAtTime', 'linearRampToValueAtTime', 'exponentialRampToValueAtTime', 'setValueCurveAtTime']) { const f = AudioParam.prototype[k]; AudioParam.prototype[k] = function (...q) { this.__env = 1; return f.apply(this, q); }; }
  const s0 = AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start = function (t = 0, off = 0, dur) { try { const b = this.buffer; if (b && this.context.taped) { const y = b.getChannelData(0), sr = b.sampleRate, i0 = Math.min(y.length - 2, Math.max(0, Math.round(off * sr))), i1 = dur ? Math.min(y.length, i0 + Math.round(dur * sr)) : y.length, L = Math.min(i1, i0 + .06 * sr), at = i => Math.abs(y[i] || 0); let pk = 1e-9, tail = 0; for (let i = i0; i < L; i++) pk = Math.max(pk, at(i)); let g = 1, n = to.get(this), gains = [], soft = 0; { let q = n; for (let k = 0; k < 2 && q; k++) { if (q.gain && q.gain.__env) soft = 1; q = to.get(q); } } /* its first gain has a curve of its own: no step is heard */ for (let k = 0; k < 4 && n; k++) { if (n.gain && n.gain.value !== undefined && n.type === undefined) { g *= n.gain.value; gains.push(+n.gain.value.toFixed(3)); } n = to.get(n); }
      const who = new Error().stack.split('\n').slice(2, 6).map(q => q.trim().replace(/^at /, '').replace(/https?:\S*\/|\?v=\w+/g, '')).filter(q => !/clip|link/i.test(q.split(' ')[0]) || 1).slice(0, 3).join(' < '), key = (this.loop ? 'loop ' : '') + who + ' @' + off.toFixed(3); let seam = 0, step = 0; if (this.loop) { const a = Math.round((this.loopStart || 0) * sr), e = this.loopEnd ? Math.round(this.loopEnd * sr) : y.length; seam = Math.abs((y[a] || 0) - (y[Math.min(y.length, e) - 1] || 0)); let q = 0; for (let i = 1; i < 4000; i++) q += Math.abs((y[a + i] || 0) - (y[a + i - 1] || 0)); step = q / 4000; }
      const r = STARTS[key] || (STARTS[key] = { n: 0, first: 0, last: 0, peak: 0, seam: 0, step: 0, gains }); EV.push([+Math.max(t, this.context.currentTime).toFixed(2), +(pk * g).toFixed(3), key.replace(/\(?\w+\.js:[\d:]*\)?/g, '').replace(/ +/g, ' ')]); r.n++; r.first = Math.max(r.first, soft ? 0 : Math.max(at(i0), at(i0 + 1)) * g); r.last = Math.max(r.last, this.loop || soft ? 0 : Math.max(at(i1 - 1), at(i1 - 2)) * g); r.peak = Math.max(r.peak, pk * g); r.seam = Math.max(r.seam, seam * g); r.step = Math.max(r.step, step * g); } } catch (e) { } return s0.apply(this, arguments); }; }
const seed = s => { let a = s >>> 0; Math.random = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const keys = (...k) => { flatIn.keys = {}; for (const q of k) flatIn.keys[q] = 1; }, turn = d => Math.atan2(Math.sin(d), Math.cos(d));
const face = (x, z) => { const e = VR.me.eye; flatLook.yaw += Math.max(-.12, Math.min(.12, turn(Math.atan2(-(x - e.x), -(z - e.z)) - VR.me.yaw))); }, calm = () => { flatLook.yaw = 0; flatLook.pitch = -.05; VR.turn = 0; keys(); };
const TAKE = (name, sec, f) => { window.STEMS = 1; return REC(name, sec, (t, i) => { TAPS(); f && f(t, i); }); }, alone = 'foes.forEach(f => { if (f.st !== "sing" && f.st !== "skate") f.b.root.removeFromParent(); }); foes = foes.filter(f => f.st === "sing" || f.st === "skate");';
window.SCENES = {
  /* over the snow and the cobbles, past the fire and the singers, nobody after him */
  async village(n) { await PLAY('kn', 'first'); seed(1); calm(); E('reset(); G.mode = "play"; populate(); ' + alone + ' G.spawnT = 1e9; K.x = 0; K.z = 12;'); T(8); await TAKE(n, 30, t => { E('G.spawnT = 1e9; G.hp = 100;'); const P = t < 7 ? [1, 2] : t < 14 ? [7, 6.4] : t < 22 ? [-7, 5] : [0, 12], k = E('K'); face(...P); keys(...(Math.hypot(P[0] - k.x, P[1] - k.z) > 1.4 ? ['KeyW'] : [])); }); },
  async fight(n) { await PLAY('kn', 'first'); seed(2); calm(); E('reset(); G.mode = "play"; G.spawnT = 1e9; K.x = 0; K.z = 6; for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; new Foe(["fork", "torch", "axe"][i % 3], K.x + Math.sin(a) * (4 + i * .7), K.z + Math.cos(a) * (4 + i * .7)); }'); T(6);
    await TAKE(n, 30, (t, i) => { E('G.hp = Math.max(G.hp, 60); G.spawnT = 1e9; if (foes.filter(f => f.standing && f.kind !== "lamp").length < 4) { const a = Math.random() * TAU; new Foe(["fork", "torch", "axe"][Math.random() * 3 | 0], K.x + Math.sin(a) * 6, K.z + Math.cos(a) * 6); }'); const f = E('near(9)[0] || null'); if (f) face(f.x, f.z); if (i % 16 === 0) flatIn.press = 1; }); },
  /* into the baker's house, two villagers, two children, and out again */
  async house(n) { await PLAY('kn', 'first'); seed(3); calm(); E('reset(); G.mode = "play"; ' + alone + ' G.spawnT = 1e9; { const h = village.houses[0]; K.x = h.at[0] + h.out[0] * 2.6; K.z = h.at[1] + h.out[1] * 2.6; K.door = null; }'); T(6);
    await TAKE(n, 30, (t, i) => { E('G.hp = 100; G.spawnT = 1e9;'); if (!E('G.room')) { const h = E('village.houses[0].at'); if (t < 20) { face(h[0], h[1]); keys('KeyW'); } else keys(); return; } const k = E('G.room.kids.filter(k => !["grab", "gone"].includes(k.st))[0] || null'), f = E('near(3.4)[0] || null'), q = f || k; if (q) { face(q.x, q.z); const e = VR.me.eye; keys(...(Math.hypot(q.x - e.x, q.z - e.z) > (f ? 1.6 : 3) ? ['KeyW'] : [])); } else { face(0, 99); keys('KeyW'); } if (f && i % 16 === 0) flatIn.press = 1; else if (!f && i % 24 === 0) flatIn.alt = 1; }); },
  /* the camp in deep winter: by the fire, to the trimmings, a tree is felled */
  async camp(n) { await PLAY('fp', 'first'); seed(4); calm(); VR.cur.test.trip(.6); VR.cur.test.win(1); E('K.x = .8; K.z = 4.6; K.act = null; G.snap = 1;'); T(20);
    await TAKE(n, 30, (t, i) => { if (t < 8) { flatLook.yaw = Math.sin(t) * .5; keys(); return; } const q = E('nearestTree(3) || forest.trees.filter(t => !t.st).sort((a, b) => Math.hypot(a.x - K.x, a.z - K.z) - Math.hypot(b.x - K.x, b.z - K.z))[0]'), k = E('K'); face(q.x, q.z); keys(...(Math.hypot(q.x - k.x, q.z - k.z) > 1.5 && !k.act ? ['KeyW'] : [])); if (i % 13 === 0) flatIn.press = 1; }); },
  async flight(n) { await PLAY('fp', 'first'); seed(6); calm(); VR.cur.test.trip(1); VR.cur.test.win(1); VR.cur.test.startFlight(); T(100); flatLook.pitch = -.25;
    await TAKE(n, 30, t => { flatLook.yaw = Math.sin(t * .4) * .5; E('{ let b = null, bx = 1e9; const a = aimAt(); for (const h of village.all) { if (h.lit || h.aimed) continue; const x = alongTo(h, a.s); if (x > -2 && x < bx) { bx = x; b = h; } } F.lat += ((b && bx < 30 ? b.lat : 0) - F.lat) * .06; if (b && Math.abs(alongTo(b, a.s)) < 2 && Math.abs(b.lat - a.lat) < 2.2) drop(); }'); }); },
  /* the storm from one pair of eyes into another: snow with embers, then leaves */
  async storm_kn(n) { await PLAY('kn', 'first'); seed(7); calm(); E('reset(); G.mode = "play"; ' + alone + ' G.spawnT = 1e9; K.x = 0; K.z = 9;'); T(30); await TAKE(n, 12, (t, i) => { E('G.spawnT = 1e9; G.hp = 100;'); if (i === 72) VR.setPersp('god'); if (i === 252) VR.setPersp('first'); }); },
  async storm_fp(n) { await PLAY('fp', 'first'); seed(8); calm(); VR.cur.test.trip(0); VR.cur.test.win(0); E('K.x = 2; K.z = 6; K.act = null; G.snap = 1;'); T(30); await TAKE(n, 12, (t, i) => { if (i === 72) VR.setPersp('god'); if (i === 252) VR.setPersp('first'); }); },
  /* the long walk home: the dark and the steps, and later the morning */
  async finale(n) { await PLAY('kn', 'first'); seed(9); calm(); E('reset(); G.mode = "play"; G.kids = 17; finish("win"); 0'); for (let i = 0; i < 400 && !E('VkHome.on'); i++) { T(1); await nap(20); } if (!E('VkHome.on')) console.log('no finale'); await TAKE(n, 34, () => { flatLook.yaw = 0; }); },
  async morning(n) { if (!window.VR.cur || VR.cur.id !== 'kn' || !E('VkHome.on')) { await SCENES.finale('finale0'); delete TAPES.finale0; } E('VkHome.t = Math.max(VkHome.t, 56)'); T(4); await TAKE(n, 30, () => { flatLook.yaw = 0; }); } };
"""
def moment(x, sr):
    f0, G, Qf = 1681.974450955533, 3.999843853973347, .7071752369554196; K = np.tan(np.pi * f0 / sr); Vh = 10 ** (G / 20); Vb = Vh ** .4996667741545416; a0 = 1 + K / Qf + K * K
    y = lfilter([(Vh + Vb * K / Qf + K * K) / a0, 2 * (K * K - Vh) / a0, (Vh - Vb * K / Qf + K * K) / a0], [1, 2 * (K * K - 1) / a0, (1 - K / Qf + K * K) / a0], x, axis=0)
    f0, Qf = 38.13547087602444, .5003270373238773; K = np.tan(np.pi * f0 / sr); a0 = 1 + K / Qf + K * K; y = lfilter([1, -2, 1], [1, 2 * (K * K - 1) / a0, (1 - K / Qf + K * K) / a0], y, axis=0); n, h = int(.4 * sr), int(.1 * sr)
    c = np.concatenate([[0], np.cumsum((y ** 2).sum(1))]); i = np.arange(0, max(1, len(y) - n), h); return -.691 + 10 * np.log10((c[np.minimum(i + n, len(y))] - c[i]) / n + 1e-12)
def runs(M, limit):
    L, a = [], None
    for i, v in enumerate(list(M) + [-99]):
        if v > limit and a is None: a = i
        elif v <= limit and a is not None: L.append((a / 10, i / 10 + .3, float(max(M[a:i])))); a = None
    return L
def main():
    out = pathlib.Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True); want = sys.argv[2:]; more = float(os.environ.get('LOUD', 6)); sr = 48000; bad = 0
    srv = socketserver.ThreadingTCPServer(('127.0.0.1', 0), functools.partial(ears.Q, directory=str(ears.ROOT))); srv.daemon_threads = True; threading.Thread(target=srv.serve_forever, daemon=True).start()
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox', '--mute-audio', '--autoplay-policy=no-user-gesture-required']); pg = b.new_context(viewport={'width': 320, 'height': 240}).new_page(); logs = []; pg.set_default_timeout(1500000)
        if os.environ.get('FAKE', '1') == '1': import re; pg.add_init_script(re.search(r'FAKE = r"""(.*?)"""', (ears.ROOT / '_vr/test/alone.py').read_text(encoding='utf-8'), re.S).group(1))
        pg.on('console', lambda m: logs.append(m.type + ': ' + m.text[:600]) if m.type in ('error', 'warning', 'log') and not any(w in m.text for w in ('GPU stall', 'deprecated with', '404', 'ReadPixels', 'Canvas2D')) else None); pg.on('pageerror', lambda e: logs.append('PAGEERROR ' + str(e)[:900]))
        pg.goto(f'http://127.0.0.1:{srv.server_address[1]}{os.environ.get("PAGE", "/vr/")}index.html?{os.environ.get("QUERY", "q=high&hold=1&room=0")}'); pg.wait_for_function('window.VR && VR.ready', timeout=60000); pg.evaluate('(() => { ' + ears.HELP + ' })()'); pg.add_script_tag(content='{ const nap = ms => new Promise(r => setTimeout(r, ms)); ' + MORE + ' }')
        for n in want or pg.evaluate('Object.keys(SCENES)'):
            t0 = time.time()
            try: pg.evaluate(f'(async () => {{ await SCENES[{json.dumps(n)}]({json.dumps(n)}); }})()')
            except Exception as e: print('SCENE ERROR', n, str(e)[:700]); bad += 1; continue
            x = np.stack([np.frombuffer(base64.b64decode(pg.evaluate(f'BYTES({json.dumps(n)}, {k})')), np.float32) for k in range(6)], 1); wavfile.write(out / f'{n}.wav', sr, x); pg.evaluate(f'delete TAPES[{json.dumps(n)}]'); g = pg.evaluate('VR.cur.Snd.out.gain.value'); mix, music, rest = x[:, :2], x[:, 4:] * g, x[:, 2:4] - x[:, 4:] * g
            Lm, Lr, Mr, Mm = ears.loud(music, sr), ears.loud(rest, sr), moment(rest, sr), moment(music, sr); over = [q for q in runs(Mr, Lm + more) if q[1] - q[0] > .9]; hot = int((np.abs(mix) > .985).sum()); peak = float(np.abs(mix).max()); worst = np.argsort(Mr)[::-1][:1][0]; bad += bool(over) + (hot > 0)
            EV = pg.evaluate('EV.splice(0)'); print(f'{n:9s} whole {ears.loud(mix, sr):6.1f} LUFS, peak {peak:.2f}, at the limit {hot} | music {Lm:6.1f}, all else {Lr:6.1f} | loudest .4 s of all else {Mr.max() - Lm:+5.1f} dB over the music, at {worst / 10:.1f} s | more than {more:.0f} dB over it for {sum(q[1] - q[0] for q in over):.1f} s in one go' + ('   WRONG ' + ', '.join(f'{a:.1f} to {c:.1f} s ({m - Lm:+.1f})' for a, c, m in over[:6]) if over else '   ok') + f'   [{time.time() - t0:.0f} s]', flush=True)
            for a, c, m in over[:6]:
                for q in sorted([q for q in EV if a - .6 < q[0] < c], key=lambda q: -q[1])[:5]: print(f'            {q[0]:5.1f} s  {q[1]:.2f}  {q[2][:150]}')
        S = pg.evaluate('STARTS'); print('sounds by where they are started:', len(S)); L = []
        for k, r in S.items():
            if r['first'] > .02 and r['first'] > .12 * r['peak']: L.append((r['first'], 'begins with a step', k, r))
            if r['last'] > .02 and r['last'] > .12 * r['peak']: L.append((r['last'], 'ends with a step', k, r))
            if r['seam'] > .02 and r['seam'] > 8 * r['step']: L.append((r['seam'], 'goes round with a step', k, r))
        for v, w, k, r in sorted(L, key=lambda q: -q[0])[:24]: print(f'  {w} of {v:.3f} (peak {r["peak"]:.2f}, {r["n"]} times, gains {r["gains"]}): {k[:210]}')
        f = pg.evaluate('VR.faults'); print('faults:', f); [print('  ', l) for l in logs[:12]]; b.close(); print('something is off' if bad or f else 'all right')
if __name__ == '__main__': main()
