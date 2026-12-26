"""Every sound of the ghost hunt.   python3 _ghosts/audio/bank.py RAW VSCO_DIR
RAW: what ElevenLabs made for this game: the voices (lines.json says who says what) and 37 noises. VSCO_DIR: github.com/sgossner/VSCO-2-CE (CC0), for the music:
harp, glockenspiel, strings and flute, every note a recording. The music box is one recorded tine of a music box, tuned up and down.
Writes ghosts/audio/voices.mp3, bank.mp3, the rounds and bank.json, which says where on its tape each piece lies."""
import json, pathlib, subprocess, sys
import numpy as np
from scipy import signal
HERE = pathlib.Path(__file__).resolve(); sys.path.insert(0, str(HERE.parents[2] / '_badlands' / 'audio')); sys.path.insert(0, str(HERE.parent)); from music import Player, midi, gain, SR; from cut import load, takes, env   # noqa: E402
RAW = pathlib.Path(sys.argv[1]); VS = sys.argv[2]; OUT = HERE.parents[2] / 'ghosts' / 'audio'; OUT.mkdir(parents=True, exist_ok=True); J = dict(voices={}, bank={}, loops={})
def save(name, x, rate='112k'): x = np.clip(np.asarray(x), -1, 1); ch = 1 if x.ndim == 1 else 2; subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', str(ch), '-i', '-', '-c:a', 'libmp3lame', '-b:a', rate, str(OUT / (name + '.mp3'))], input=x.astype('<f4').tobytes(), check=True)
def band(x, lo=None, hi=None, n=2):
    if lo: x = signal.sosfilt(signal.butter(n, lo, 'high', fs=SR, output='sos'), x)
    if hi: x = signal.sosfilt(signal.butter(n, hi, fs=SR, output='sos'), x)
    return x
def fade(x, i=.004, o=.05): x = x.copy(); n = min(len(x), int(i * SR)); m = min(len(x), int(o * SR)); x[:n] *= np.linspace(0, 1, n); x[-m:] *= np.linspace(1, 0, m) ** 1.5; return x
def norm(x, db=-3): return x * gain(db) / max(np.abs(x).max(), 1e-6)
def speed(x, r): i = np.arange(int(len(x) / r) - 1) * r; j = i.astype(int); f = i - j; return x[j] * (1 - f) + x[np.minimum(j + 1, len(x) - 1)] * f
def room(x, t=1.1, wet=.25, hi=4200, seed=3, pre=.012): r = np.random.default_rng(seed); n = int(t * SR); h = r.standard_normal(n) * np.exp(-6.9 * np.arange(n) / n); h[:int(pre * SR)] = 0; h = band(h, 180, hi); h /= np.sqrt((h ** 2).sum()); y = np.concatenate([x, np.zeros(n)]); return y + signal.fftconvolve(y, h)[:len(y)] * wet
def even(x, db=-20., top=-1.5):
    """as loud as the next one: loud parts held back, quiet ones lifted a little"""
    e = env(x, .02); q = e[e > e.max() * .08]; x = x * gain(db) / np.sqrt((q ** 2).mean()); e = np.maximum(env(x, .02), 1e-5); w = np.interp(np.arange(len(x)) / SR, (np.arange(len(e)) + .5) * .02, signal.filtfilt(*signal.butter(1, .12), 20 * np.log10(e))); g = np.clip((db + 1 - w) * .42, -9, 7); g = np.where(w < db - 24, 0, g); x = x * gain(g); pk = gain(top); return np.where(np.abs(x) > pk * .7, np.sign(x) * (pk * .7 + (pk * .3) * np.tanh((np.abs(x) - pk * .7) / (pk * .3))), x)
class Tape:
    def __init__(s): s.x = [np.zeros(int(.3 * SR))]; s.n = len(s.x[0])
    def put(s, x): a = s.n / SR; s.x += [x, np.zeros(int(.16 * SR))]; s.n += len(x) + int(.16 * SR); return [round(a, 4), round(len(x) / SR, 4)]
    def all(s): return np.concatenate(s.x)

# ---------- the voices ----------
T = Tape(); V = takes(RAW)
for k, (x, words, who) in V.items():
    x = band(x, 90 if who != 'hollow' else 40, 13000)
    if who == 'wick': x = np.tanh(band(x, 170, 7600) * 1.6) / 1.6; x = even(x, -19); x = room(x, .22, .10, 5200)          # out of the little grille of the detector
    elif who == 'hollow': x = speed(x, .84); x = room(even(x, -19), 2.4, .42, 1900); x = x + band(np.roll(speed(np.concatenate([x, x]), .5)[:len(x)], 900), None, 300) * .5
    else: x = room(even(x, -19), dict(adelaide=1.6, pip=.8, rattle=1.0, tapper=.8)[who], dict(adelaide=.15, pip=.08, rattle=.11, tapper=.13)[who], 5200)
    at = T.put(fade(np.clip(x, -1, 1), .006, .08)); q = env(np.concatenate([x, np.zeros(400)]), .04); J['voices'][k] = dict(at=at, who=who, words=words, loud=[int(min(9, v / .16 * 9)) for v in q])   # how loud, 25 times a second: mouths and flames move with it
    J['voices'][k]['loud'] = ''.join(map(str, J['voices'][k]['loud']))
save('voices', T.all(), '80k'); print('voices', len(V), 'lines', round(T.n / SR), 's')

# ---------- the noises ----------
B = Tape(); raw = {f.stem: load(f) for f in RAW.glob('*.mp3') if f.stem not in {t[0] for t in json.load(open(HERE.parent / 'lines.json'))['takes']}}
def hits(n, least=.18, pre=.02, long=.5, keep=8):
    """a take with several knocks in it, parted"""
    x = raw[n]; e = env(x, .01); th = e.max() * .22; at = []; i = 0
    while i < len(e):
        if e[i] > th: at.append(i); i += int(least * 100)
        i += 1
    out = []
    for a, b in zip(at, at[1:] + [len(e)]): s = max(0, a - int(pre * 100)); z = min(b - 2, a + int(long * 100)); y = x[int(s * .01 * SR):int(z * .01 * SR)]; (out.append(fade(norm(y, -3), .003, .06)) if len(y) > .04 * SR else None)
    return out[:keep]
trim = lambda x, th=.006: x[max(0, np.flatnonzero(np.abs(x) > th * np.abs(x).max() * 3)[0] - 200):np.flatnonzero(np.abs(x) > th * np.abs(x).max() * 3)[-1] + 400]
one = lambda n, db=-3, a=0, d=99, r=1., lo=None, hi=None, o=.12: fade(norm(speed(band(trim(raw[n])[int(a * SR):int((a + d) * SR)], lo, hi), r), db), .004, o)
S = dict(wake=[one('wake')], tick=hits('tick', .10, .004, .07, 7), ping=[one('ping')], echo=[one('echo', -6)], tape=hits('tape', .12, .01, .16, 9), lock=[one('lock')], bloom=[one('bloom', -2)], lamp=[one('lamp')], trill=[one('trill')], meow=[one('meow', -4)], knock=hits('knock', .30, .01, .42, 7), plaster=[one('plaster')], bounce=[one('bounce', d=.7), one('bounce', d=.7, r=1.12)], whirl=[one('whirl', -4), one('whirl', -4, r=.86), one('whirl', -4, r=1.18)], catch=[one('catch'), one('catch', r=1.1), one('catch', r=.9)], smash=[one('smash'), one('smash', r=1.14)], step=hits('step', .3, .01, .4, 8), door=[one('door', -2, o=.5)], frost=[one('frost', -5)], breath=[one('breath', -8)], flare=[one('flare')], creak=[one('creak', d=1.0), one('creak', a=1.0, d=1.1), one('creak', r=.8)], wind=[one('wind', -5)], tine=[one('tine')], tink=hits('tink', .1, .01, .3, 4), snap=[one('snap')], growl=[one('growl', -3, r=.8)])
for n, L in S.items(): J['bank'][n] = [B.put(x) for x in L]
save('bank', B.all(), '112k'); print('noises', {n: len(L) for n, L in S.items()}, round(B.n / SR), 's')
# rounds: the end is laid over the beginning, so that nothing is heard where they meet
def rounds(name, x, cross=.35, db=-6, rate='80k'):
    n = int(cross * SR); L = len(x) - n; w = np.linspace(0, 1, n); w = w if x.ndim == 1 else w[:, None]; y = x[:L].copy(); y[:n] = y[:n] * np.sqrt(w) + x[L:L + n] * np.sqrt(1 - w); y = y * gain(db) / np.abs(y).max(); m = int(.5 * SR); save(name, np.concatenate([y[-m:], y, y[:m]]), rate); J['loops'][name] = dict(lead=.5, loop=round(L / SR, 5))
for n, db in dict(hum=-8, static=-10, flutter=-8, purr=-5, roll=-5, cups=-6, beyond=-6, whispers=-8, flame=-10, night=-8).items(): x = raw[n]; x = x[int(.05 * SR):len(x) - int(.05 * SR)]; rounds(n, band(x, 40), min(.5, len(x) / SR * .15), db)

# ---------- the music ----------
class Round:
    """a stereo tape that goes round: what rings past the end comes in again at the start"""
    def __init__(s, secs): s.n = int(round(secs * SR)); s.dry = np.zeros((s.n, 2)); s.wet = np.zeros((s.n, 2))
    def put(s, x, t, db=0., pan=0., wet=.3):
        x = np.stack([x, x], 1) if x.ndim == 1 else x; a = (pan + 1) * np.pi / 4; x = x * np.array([np.cos(a), np.sin(a)]) * 1.414 * gain(db); i = int(round(t * SR)) % s.n
        for buf, g in ((s.dry, 1 - wet * .5), (s.wet, wet)):
            y, j = x * g, i
            while len(y): m = min(len(y), s.n - j); buf[j:j + m] += y[:m]; y, j = y[m:], 0
    def mix(s, hall=3.2, wet=.9, hi=5200): r = np.random.default_rng(11); n = min(s.n, int(hall * 1.6 * SR)); t = np.arange(n) / SR; h = r.standard_normal((n, 2)) * np.exp(-6.9 * t / hall)[:, None]; h[:int(.012 * SR)] = 0; b, a = signal.butter(2, [180 / (SR / 2), hi / (SR / 2)], 'band'); h = signal.lfilter(b, a, h, axis=0); h /= np.sqrt((h ** 2).sum(0)).mean(); return s.dry + np.fft.irfft(np.fft.rfft(s.wet, axis=0) * np.fft.rfft(h, s.n, axis=0), s.n, axis=0) * wet
P = lambda *a: Player(*a); harp = P(VS + '/Strings/Harp/KSHarp_*.wav', r'KSHarp_([A-G])(\d)_', 4); glock = P(VS + '/Percussion/Glock/glock_medium_*.wav', r'medium_([A-G])(\d)', 4); cello = P(VS + '/Strings/Cello Section/susvib/susvib_*_v1_1.wav', r'susvib_([A-G])(\d)_', 3); viola = P(VS + '/Strings/Viola Section/susvib/ViolaEns_susvib_*_v1_1.wav', r'susvib_([A-G])(\d)_', 3); flute = P(VS + '/Woodwinds/Flute/expvib/LDFlute_expvib_*_v1_1.wav', r'expvib_([A-G])(\d)_', 3)
tine = norm(trim(raw['tine']), 0); tine_at = midi('B5') + 12 * np.log2(985 / 987.77); R = np.random.default_rng(8)
def box(note, v=1.): y = speed(tine, 2 ** ((midi(note) - tine_at) / 12)); return fade(y * v * .34, .001, .2)
# Adelaide's waltz. 24 bars, turning from A minor to C and back
MEL = '''E5 A5 C6|B5 - A5|F5 A5 D6|C6 - A5|D5 G5 B5|A5 - G5|E5 G5 C6|E6 - -|F6 E6 C6|A5 C6 D6|B5 D6 F6|E6 - G#5|A5 C6 E6|D6 A5 F5|E5 G#5 B5|A5 - -|C6 A5 F5|B5 G5 D5|C6 E6 G6|E6 - C6|D6 F6 A6|G#6 E6 B5|A5 E5 C5|A4 - E5'''.split('|')
HAR = 'Am Am Dm Dm G G C C F F E7 E7 Am Dm E7 Am F G C Am Dm E7 Am Am'.split(); CH = dict(Am=('A3', 'C5', 'E5'), Dm=('D4', 'A4', 'F5'), G=('G3', 'B4', 'D5'), C=('C4', 'G4', 'E5'), F=('F3', 'A4', 'C5'), E7=('E4', 'G#4', 'D5'))
def waltz(bpm=126):
    b = 60 / bpm; r = Round(24 * 3 * b)
    for i, (m, h) in enumerate(zip(MEL, HAR)):
        for k, n in enumerate(m.split()):
            if n != '-': r.put(box(n, 1.0 if k == 0 else .82), (i * 3 + k) * b + R.normal(0, .006), 0, .12, .25)
        c = CH[h]; r.put(box(c[0], .8), i * 3 * b + R.normal(0, .005), -3, -.18, .25); [r.put(box(c[j], .55), (i * 3 + j) * b + R.normal(0, .006), -6, -.05, .25) for j in (1, 2)]
    y = r.mix(1.3, .5); y = signal.sosfilt(signal.butter(1, 180, 'high', fs=SR, output='sos'), np.concatenate([y[-SR:], y]), axis=0)[SR:]; return y
def loop_out(name, y, db, rate='112k'): y = y * gain(db) / np.abs(y).max(); m = int(.5 * SR); save(name, np.concatenate([y[-m:], y, y[:m]]), rate); J['loops'][name] = dict(lead=.5, loop=round(len(y) / SR, 5))
loop_out('waltz', waltz(), -4)
# while one walks: hardly there. A harp that thinks between its notes, a bell far off, low strings that come and go
def walk(bpm=54):
    b = 60 / bpm; bars = [('A2', ['E3', 'C4', 'B4', 'E5'], 'E3', 'C4'), ('F2', ['C3', 'A3', 'E4', 'C5'], 'C3', 'A3'), ('D2', ['A3', 'F4', 'E5', 'C5'], 'A2', 'F3'), ('E2', ['B3', 'G4', 'D5', 'B4'], 'B2', 'G3'), ('A2', ['E3', 'B3', 'C4', 'G4'], 'E3', 'C4'), ('C3', ['G3', 'E4', 'D5', 'G4'], 'G2', 'E3'), ('F2', ['C4', 'A4', 'B4', 'E5'], 'C3', 'A3'), ('E2', ['B3', 'E4', 'A4', 'G#4'], 'B2', 'G#3')]; r = Round(len(bars) * 2 * 4 * b); q = 0
    for turn in range(2):
        for i, (lo, up, c, v) in enumerate(bars):
            t = q * 4 * b; r.put(harp.play(lo, fade_out=1.2), t, -9, -.2, .5)
            for k, (n, at) in enumerate(zip(up, ((1, 1.5, 2.5, 3.5), (.5, 2, 2.5, 3), (1, 2, 3, 3.5), (1.5, 2, 3, 3.75))[(i + turn) % 4])):
                if (i * 3 + k + turn) % 5 != 4: r.put(harp.play(n, fade_out=1.0), t + at * b + R.normal(0, .02), -13 + (k == 3) * 2, .15, .6)
            r.put(cello.play(c, .1, 4.6 * b, 1.6, 1.8), t - .4, -21, -.35, .7); r.put(viola.play(v, .1, 4.6 * b, 1.8, 1.8), t - .2, -24, .35, .7)
            if (i + turn * 3) % 4 == 2: r.put(glock.play(up[-1].replace('4', '6').replace('5', '6'), fade_out=1.5), t + 2.75 * b, -24, .5, .95)
            q += 1
    return r.mix(3.8, 1.)
loop_out('walk', walk(), -7)
# the door is open: the same waltz, slowly, for everybody
def home(bpm=88):
    b = 60 / bpm; r = Round(24 * 3 * b); root = dict(Am=('A2', 'E3', 'C4'), Dm=('D2', 'A2', 'F3'), G=('G2', 'D3', 'B3'), C=('C3', 'G3', 'E4'), F=('F2', 'C3', 'A3'), E7=('E2', 'B2', 'G#3')); down = lambda n: n[:-1] + str(int(n[-1]) - 1)
    for i, (m, h) in enumerate(zip(MEL, HAR)):
        N = m.split(); t = i * 3 * b; c = CH[h]
        for k, n in enumerate(N):
            if n == '-': continue
            d = 1 + sum(1 for z in N[k + 1:] if z == '-') if N[k + 1:k + 2] == ['-'] else 1; r.put(flute.play(down(n), .05, (d + .25) * b, .06, .3), t + k * b, -13, .15, .6); r.put(viola.play(down(down(n)), .1, (d + .4) * b, .12, .4), t + k * b, -13, .3, .6); r.put(harp.play(down(n), fade_out=.8), t + k * b, -14, -.1, .5)
        r.put(cello.play(root[h][0], .1, 3.3 * b, .25, .6), t, -11, -.35, .55); r.put(cello.play(root[h][1], .1, 3.3 * b, .3, .6), t, -17, -.2, .55); r.put(viola.play(root[h][2], .1, 3.3 * b, .4, .6), t, -18, .4, .55); [r.put(harp.play(c[j], fade_out=.6), t + j * b, -17, -.3, .5) for j in (1, 2)]; r.put(harp.play(root[h][0], fade_out=1.), t, -12, -.25, .5)
        if i % 4 == 3: r.put(glock.play(N[0].replace('5', '6'), fade_out=1.2), t, -22, .5, .9)
    return r.mix(3.2, 1.)
loop_out('home', home(), -3); J['loops']['home']['whole'] = True
(OUT / 'bank.json').write_text(json.dumps(J, separators=(',', ':'))); print({f.name: f.stat().st_size // 1024 for f in sorted(OUT.iterdir())}, 'KB, together', sum(f.stat().st_size for f in OUT.iterdir()) // 1024)
