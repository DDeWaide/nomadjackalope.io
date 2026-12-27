"""The music: three quiet pieces for an empty store (day, night, danger) and the small touches (success, found, new day, danger, death).   python3 _shelflife/audio/music.py DIR
DIR is what fetch.sh brought; the players are the VS Chamber Orchestra: Community Edition (CC0, github.com/sgossner/VSCO-2-CE): an old upright piano, harp, strings, clarinet, flute, marimba, glockenspiel, timpani.
Nothing here is synthesised: every note is a recording of that instrument, tuned to the note wanted, in a hall. Each piece ends where it begins and goes round (see LEAD in sounds.py). SOLO=piano plays one part alone."""
import glob, os, re, sys, warnings
import numpy as np
from scipy import signal
from scipy.io import wavfile
import sounds as Q
warnings.filterwarnings('ignore'); SR = Q.SR; db = Q.db; T = Q.T; PC = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}; SOLO = os.environ.get('SOLO')
def midi(n):
    if not isinstance(n, str): return n
    m = re.match(r'([A-G])([#b]?)(-?\d)$', n); return 12 * (int(m.group(3)) + 1) + PC[m.group(1)] + {'#': 1, 'b': -1, '': 0}[m.group(2)]
def off_by(x, sr, note):
    """how far a recording is from the note it is named for, in semitones: its strongest tone within reach of that note"""
    n = min(len(x), int(sr * 1.5)); s = int(len(x) * .12); g = x[s:s + n].sum(1); g = (g - g.mean()) * np.hanning(len(g)); N = 1 << 19; S = np.abs(np.fft.rfft(g, N)); f = np.fft.rfftfreq(N, 1 / sr); best = o = 0.
    for k in (1, 2, 3):
        q = 440 * 2 ** ((note - 69) / 12) * k; a, b = np.searchsorted(f, q * .966), np.searchsorted(f, q * 1.035); i = a + int(np.argmax(S[a:b]))
        if S[i] > best * (1.6 if k > 1 else 1): best, o = S[i], 12 * np.log2(f[i] / q)
    return o
def comb(x, sr, note):
    """the same for a bowed note, from its first eight overtones together: a tremolo has no one strongest tone"""
    g = x[int(.3 * sr):int(2.3 * sr)].sum(1); g = g * np.hanning(len(g)); N = 1 << 19; S = np.log(np.abs(np.fft.rfft(g, N)) + 1e-6); f = 440 * 2 ** ((note - 69) / 12) * N / sr
    return max((sum(S[int(f * 2 ** (c / 12) * k * .998):int(f * 2 ** (c / 12) * k * 1.002) + 2].mean() for k in range(1, 9)), c) for c in np.arange(-.3, .301, .02))[1]
class Player:
    def __init__(s, name, pattern, note, even=True):
        s.name = name; s.notes = {}
        for f in sorted(glob.glob(str(Q.D / 'vsco' / pattern))):
            n = note(os.path.basename(f))
            if n is None or n in s.notes or (name == 'trem' and n < 43): continue
            sr, d = wavfile.read(f); x = d.astype(np.float64) / np.iinfo(d.dtype).max; x = x if x.ndim > 1 else np.stack([x, x], 1); on = np.flatnonzero(np.abs(x).max(1) > np.abs(x).max() * .02)[0]; x = x[max(0, on - int(.004 * sr)):]; k = np.abs(x).max() if not even else np.sqrt((x[:sr] ** 2).mean()) * 4; s.notes[n] = (x / k * .4, (comb if name in ('trem', 'bass') else off_by)(x, sr, n), sr)
        assert s.notes, pattern
    def play(s, note, start=0., secs=None, fi=.004, fo=.3):
        w = midi(note); k = min(s.notes, key=lambda q: abs(q - w)); x, o, sr = s.notes[k]; r = 2 ** ((w - (k + o)) / 12) * sr / SR; a = int(start * SR * r); n = int((len(x) - a) / r) - 2; n = n if secs is None else min(n, T(secs)); t = a + np.arange(n) * r; i = t.astype(int); f = (t - i)[:, None]; y = x[i] * (1 - f) + x[np.minimum(i + 1, len(x) - 1)] * f; m, b = min(n, T(fi)), min(n, T(fo)); y[:m] *= (.5 - .5 * np.cos(np.pi * np.arange(m) / m))[:, None]; y[n - b:] *= (.5 + .5 * np.cos(np.pi * np.arange(b) / b))[:, None]; return y
def named(rx, octave):                                       # octave: what the makers call middle C
    def f(b): m = re.search(rx, b); return 12 * (int(m.group(3)) + 1 + 4 - octave) + PC[m.group(1)] + (1 if m.group(2) else 0) if m else None
    return f
class Tape:
    """round: what rings past the end comes back in at the start"""
    def __init__(s, secs, round_=False): s.n = T(secs); s.round = round_; s.dry = np.zeros((s.n, 2)); s.wet = np.zeros((s.n, 2)); s.r = np.random.default_rng(5)
    def put(s, P, note, at, g=0., pan=0., wet=.4, late=.0, hi=None, **k):
        if SOLO and P.name != SOLO: return
        x = P.play(note, **k); x = Q.band(x, None, hi, 1) if hi else x; a = (pan + 1) * np.pi / 4; x = x * np.array([np.cos(a), np.sin(a)]) * 1.414 * db(g); i = T(max(0, at + s.r.uniform(-1, 1) * late))
        for buf, q in ((s.dry, 1 - wet * .5), (s.wet, wet)):
            y, j = x * q, i % s.n if s.round else i
            while len(y) and j < s.n: m = min(len(y), s.n - j); buf[j:j + m] += y[:m]; y = y[m:]; j = 0 if s.round else s.n
    def mix(s, hall=3.6, hi=4800):
        r = np.random.default_rng(11); n = T(hall * 1.4); t = np.arange(n) / SR; h = r.standard_normal((n, 2)) * np.exp(-6.9 * t / hall)[:, None]; h[:T(.015)] = 0; h = Q.band(h, 160, hi, 1); h /= np.sqrt((h ** 2).sum(0)).mean()
        w = np.fft.irfft(np.fft.rfft(s.wet, axis=0) * np.fft.rfft(h, s.n, axis=0), s.n, axis=0) if s.round else signal.fftconvolve(s.wet, h, axes=0)[:s.n]; y = s.dry + w * .9
        if s.round: y = Q.band(np.concatenate([y[-SR:], y]), 38, 9000, 1)[SR:]
        else: y = Q.band(y, 38, 9000, 1)
        return y
def band_of_players():
    b = {}
    b['piano'] = Player('piano', 'Keys/Upright Piano/Player_dyn1_rr1_*.wav', lambda f: min(108, 21 + 2 * int(f[-7:-4])), even=False)
    b['harp'] = Player('harp', 'Strings/Harp/KSHarp_*.wav', named(r'KSHarp_([A-G])(#?)(\d)_', 4)); b['cello'] = Player('cello', 'Strings/Cello Section/susvib/susvib_*_v1_1.wav', named(r'susvib_([A-G])(#?)(\d)_', 3)); b['viola'] = Player('viola', 'Strings/Viola Section/susvib/ViolaEns_susvib_*_v1_1.wav', named(r'susvib_([A-G])(#?)(\d)_', 3)); b['violin'] = Player('violin', 'Strings/Violin Section/susVib/VlnEns_susVib_*_v1.wav', named(r'susVib_([A-G])(#?)(\d)_', 3))
    b['bass'] = Player('bass', 'Strings/Solo Contrabass/SusVib/BKCtbss_SusVib_*_v1_rr1.wav', named(r'SusVib_([A-G])(#?)(\d)_', 3)); b['trem'] = Player('trem', 'Strings/Cello Section/trem/trem_*_v1_1.wav', named(r'trem_([A-G])(#?)(\d)_', 3)); b['clarinet'] = Player('clarinet', 'Woodwinds/Clarinet/susLong/DCClar_susLong_*_v1_rr1_sum.wav', named(r'susLong_([A-G])(#?)(\d)_', 3)); b['flute'] = Player('flute', 'Woodwinds/Flute/expvib/LDFlute_expvib_*_v1_1.wav', named(r'expvib_([A-G])(#?)(\d)_', 3))
    b['glock'] = Player('glock', 'Percussion/Glock/glock_medium_*.wav', named(r'medium_([A-G])(#?)(\d)', 4)); b['marimba'] = Player('marimba', 'Percussion/Marimba/Marimba_hit_*.wav', named(r'Outrigger_([A-G])(#?)(\d)', 4)); return b
def day(b):
    """Morning in aisle nine: an upright piano that takes its time, a clarinet that thinks of something, strings one hardly notices"""
    B = 4 * 60 / 60; form = ['F', 'C/E', 'Dm', 'Bb', 'F', 'Am', 'Bb', 'C'] * 2 + ['Gm', 'Am', 'Bb', 'F', 'Gm', 'Dm', 'Bb', 'C'] + ['F', 'C/E', 'Dm', 'Bb', 'F', 'Am', 'Bb', 'F']; R = Tape(len(form) * B, True); r = np.random.default_rng(3)
    C = {'F': ('F2', ['C3', 'A3', 'C4', 'E4', 'G4'], 'A3'), 'C/E': ('E2', ['C3', 'G3', 'C4', 'D4', 'G4'], 'G3'), 'Dm': ('D2', ['A2', 'F3', 'A3', 'C4', 'E4'], 'F3'), 'Bb': ('Bb1', ['Bb2', 'F3', 'A3', 'D4', 'F4'], 'D3'), 'Am': ('A1', ['A2', 'E3', 'G3', 'C4', 'E4'], 'E3'), 'C': ('C2', ['G2', 'E3', 'G3', 'D4', 'E4'], 'E3'), 'Gm': ('G1', ['G2', 'D3', 'Bb3', 'D4', 'F4'], 'Bb3')}
    tune = {0: [(2, 'C5'), (3, 'A4')], 1: [(1, 'G4')], 2: [(2, 'E5'), (3.5, 'D5')], 3: [(1, 'C5'), (2.5, 'A4')], 4: [(2, 'G4')], 5: [(1.5, 'E5'), (3, 'C5')], 6: [(1, 'D5')], 7: [(2, 'G4'), (3, 'A4')]}
    for i, c in enumerate(form):
        bass, n, third = C[c]; t = i * B; sec = i // 8; soft = -2.5 if sec in (0, 3) else 0; b_ = b['piano']; R.put(b_, bass, t, -4 + soft, -.25, .4, .02, fo=1.6)
        for k, at in enumerate([(1, 2, 2.5), (.5, 1.5, 3), (1, 1.5, 3.5), (1, 2.5)][(i * 3 + sec) % 4]): R.put(b_, n[(k * 2 + i) % 5], t + at, -8 + soft + r.uniform(-2, .5), -.1 + .1 * k, .45, .025, fo=1.4)
        if sec != 0 or i % 2 == 0:
            for at, m in tune[i % 8]:
                if r.random() < (.95 if sec == 1 else .7): R.put(b_, m, t + at, -5.5 + soft + r.uniform(-1.5, .5), .2, .5, .03, fo=1.4)
        if sec in (1, 2) and i % 2 == 0: R.put(b['harp'], midi(n[4]) + 12, t + 3, -14, .45, .7, .03); R.put(b['harp'], midi(n[3]) + 12, t + 3.5, -15, .5, .7, .03)
        if sec > 0 and i % 2 == 0: R.put(b['cello'], midi(bass) + (12 if midi(bass) < 40 else 0), t - .5, -17, .25, .6, fi=1.8, fo=2.6, secs=min(2 * B + 1.6, 7.8), start=.3)
        if sec in (1, 2): R.put(b['viola'], third, t - .3, -23, -.35, .65, fi=1.6, fo=2., secs=B + 1.4, start=.3)
    for at, m, ln, g in [(17, 'F4', 3.6, 0), (18.2, 'G4', 2.4, -1), (19, 'A4', 5., 0), (20.6, 'C5', 3.4, 0), (21.5, 'A4', 4.6, -1), (23, 'G4', 5.2, -1)]: R.put(b['clarinet'], m, at * B, -9 + g, .1, .6, fi=.5, fo=1.3, secs=ln, start=.05)
    for at, m, ln in [(9.5, 'E5', 5.), (11.2, 'D5', 4.4), (13.4, 'C5', 5.2), (26.4, 'A5', 4.6), (28.2, 'G5', 5.)]: R.put(b['flute'], m, at * B, -17, -.2, .75, fi=.9, fo=1.6, secs=ln, start=.3)
    return R.mix(3.4)
def night(b):
    """The lamps are out: one low string, a few notes from the piano a long way off, a harp that forgets what it wanted to say"""
    B = 4.8; N = 30; R = Tape(N * B, True); r = np.random.default_rng(8); form = ['Am', 'Am', 'F', 'F', 'Dm', 'Dm', 'E', 'E', 'Am', 'Am', 'F', 'F', 'C', 'C', 'G', 'G', 'Dm', 'Dm', 'F', 'F', 'Am', 'Am', 'E', 'E', 'F', 'F', 'Dm', 'Dm', 'Am', 'Am']
    C = {'Am': ('A1', 'A2', 'C4', ['A3', 'E4', 'B4', 'C5', 'E5']), 'F': ('F1', 'F2', 'A3', ['F3', 'C4', 'E4', 'G4', 'A4']), 'Dm': ('D2', 'D2', 'F3', ['D4', 'F4', 'A4', 'E5', 'C5']), 'E': ('E1', 'E2', 'B3', ['E3', 'B3', 'F#4', 'A4', 'B4']), 'C': ('C2', 'C2', 'G3', ['C4', 'E4', 'G4', 'B4', 'D5']), 'G': ('G1', 'G2', 'D3', ['G3', 'B3', 'D4', 'A4', 'B4'])}
    for i, c in enumerate(form):
        lo, ce, vi, n = C[c]; t = i * B
        if i % 2 == 0: R.put(b['bass'], lo, t - .6, -11, -.1, .5, fi=2.2, fo=3., secs=9.4, start=.3); R.put(b['cello'], ce, t - .2, -16, .25, .65, fi=2.4, fo=3., secs=7.6, start=.3)
        if i % 2 == 1 and i > 6: R.put(b['viola'], vi, t - 1.5, -20.5, -.3, .75, fi=2.2, fo=2.8, secs=7., start=.3)
        k = i % 5
        for at, q in {0: [(0, 1), (1.6, 3)], 1: [(2.4, 2)], 2: [(.4, 4), (1.4, 3), (3., 1)], 3: [], 4: [(1.2, 2), (2.8, 4)]}[k]: R.put(b['piano'], n[q], t + at, -7.5 + r.uniform(-2.5, .5), .15 - .1 * q, .75, .06, hi=2600, fo=2.)
        if i % 4 == 3: R.put(b['harp'], midi(n[1]), t + 2., -15, .4, .8, .05); R.put(b['harp'], midi(n[3]), t + 2.7, -17, .45, .8, .05)
        if i % 10 == 7: R.put(b['glock'], midi(n[4]) + 24 if midi(n[4]) < 72 else midi(n[4]) + 12, t + 3.4, -29, -.4, .95, .05)
    for at, m, ln in [(10.3, 'E4', 5.), (11.5, 'C4', 5.6), (14.2, 'D4', 6.), (20.4, 'A3', 5.4), (21.6, 'B3', 5.8), (26.2, 'F4', 5.), (27.3, 'E4', 6.4)]: R.put(b['clarinet'], m, at * B, -12, -.1, .8, fi=.9, fo=1.8, secs=ln, start=.05)
    return R.mix(5., 3800)
def danger(b):
    """Not chased, only watched: low strings that tremble, two notes too close to each other, and a drum far below"""
    B = 4.; N = 30; R = Tape(N * B, True); r = np.random.default_rng(4); low = ['D2', 'D2', 'Eb2', 'D2', 'Bb1', 'Bb1', 'C#2', 'D2']; tim = Player('timpani', 'Percussion/Timpani/Timpani2_Hit_v1_rr1_Sum.wav', lambda f: 45, even=False)
    for i in range(N):
        n = low[i % 8]; t = i * B; swell = [-5, -2, 0, -2][i // 2 % 4]
        if i % 2 == 0: R.put(b['bass'], midi(n) - 12 if midi(n) > 36 else n, t - .5, -9, 0, .4, fi=1.4, fo=2.4, secs=8.8, start=.3)
        R.put(b['trem'], midi(n) + 12, t - .4, -17 + swell, .3, .55, fi=1.6, fo=1.8, secs=5.4, start=.2)
        if i % 4 in (1, 2): R.put(b['viola'], midi(n) + 25, t - .2, -22 + swell, -.4, .7, fi=1.8, fo=2., secs=5.4, start=.3); R.put(b['viola'], midi(n) + 24, t + .6, -23 + swell, .4, .7, fi=1.8, fo=2., secs=5., start=.3)
        for at in (0, .42): R.put(tim, 45 - 5, t + at, -4 - (4 if at else 0) + swell * .5, 0, .5, .01, hi=600)
        if i % 8 == 5: R.put(b['piano'], 'Bb4', t + 1, -13, .3, .9, .04, hi=2200); R.put(b['piano'], 'A4', t + 2.2, -14, .3, .9, .04, hi=2200)
        if i % 8 == 2: R.put(b['clarinet'], 'Eb3', t + .5, -11, -.2, .7, fi=.9, fo=1.6, secs=4.6, start=.05)
        if i % 8 == 7: R.put(b['piano'], 'D1', t + .02, -4, 0, .7, .02, hi=900)
    return R.mix(4.6, 3600)
def touches(b):
    out = {}; h, p, g, m = b['harp'], b['piano'], b['glock'], b['marimba']
    t = Tape(3.2); [t.put(h, n, .02 + i * .085, -5 - i * .6, -.2 + i * .1, .5) for i, n in enumerate(['F4', 'A4', 'C5', 'E5', 'A5'])]; t.put(p, 'F3', .02, -9, 0, .5); t.put(p, 'C4', .02, -11, 0, .5); t.put(g, 'A6', .36, -24, .2, .8); out['success'] = t.mix(2.2)
    t = Tape(2.8); t.put(m, 'C5', .02, -7, -.1, .5); t.put(m, 'G5', .17, -6, .1, .5); t.put(h, 'G5', .17, -12, .2, .7); t.put(p, 'E5', .30, -10, .1, .6); out['found'] = t.mix(2.)
    t = Tape(8.5); [t.put(b['viola'], n, .0, -13, q, .7, fi=1.4, fo=3., secs=6.4, start=.3) for n, q in (('F3', -.3), ('A3', .3))]; t.put(b['cello'], 'F2', 0, -11, .1, .6, fi=1.2, fo=3., secs=6.4, start=.3); t.put(b['clarinet'], 'C4', .6, -12, .0, .6, fi=.4, fo=.9, secs=1.9, start=.05); t.put(b['clarinet'], 'A4', 2.0, -11, .0, .6, fi=.3, fo=1.8, secs=4.2, start=.05); [t.put(h, n, 2.05 + i * .16, -11 - i, .3, .7) for i, n in enumerate(['F4', 'C5', 'E5', 'G5'])]; out['newday'] = t.mix(3.4)
    t = Tape(5.5); t.put(b['trem'], 'D3', 0, -8, .2, .5, fi=.25, fo=2.4, secs=3.6, start=.15); t.put(b['trem'], 'Eb3', .25, -11, -.3, .5, fi=.5, fo=2.2, secs=3.2, start=.15); t.put(b['bass'], 'D2', 0, -7, 0, .4, fi=.05, fo=2.4, secs=3.6, start=.1); t.put(p, 'D1', .02, -3, 0, .7, hi=1200); out['danger'] = t.mix(3.)
    t = Tape(12.); [t.put(p, n, .1 + i * 1.05, -5 - i * .8, 0, .7, fo=3.) for i, n in enumerate(['A4', 'G4', 'E4', 'C4', 'A3'])]; [t.put(b['cello'], n, at, -12, q, .7, fi=1.4, fo=3.4, secs=7., start=.3) for n, at, q in (('A2', .4, .2), ('E3', 1.4, -.2), ('C3', 2.4, 0))]; t.put(p, 'A1', 4.35, -6, 0, .7, fo=3.); t.put(b['bass'], 'A1', 4.1, -10, 0, .5, fi=1., fo=3., secs=6., start=.3); out['death'] = t.mix(4.6)
    return out
if __name__ == '__main__':
    import json; b = band_of_players(); J = json.loads((Q.OUT / 'sounds.json').read_text()); only = sys.argv[2:]
    for k, f, to, g in (('day', day, -23, -13), ('night', night, -24, -13), ('danger', danger, -23, -12)):
        if only and k not in only: continue
        y = f(b); y *= db(to) / np.sqrt((y ** 2).mean()); y = np.where(np.abs(y) > .75, np.sign(y) * (.75 + .2 * np.tanh((np.abs(y) - .75) / .2)), y); L = len(y); q = T(Q.LEAD); Q.mp3('music-' + k, np.concatenate([y[-q:], y, y[:q]]), 64); J['ids']['m:' + k] = dict(f='music-' + k, g=round(db(g), 4), near=1, loop=[Q.LEAD, round(L / SR, 6)], song=1); print(k, round(L / SR, 1), 's, peak %.2f' % np.abs(y).max(), Q.FILES['music-' + k])
    if not only or 'touches' in only:
        y = [np.zeros((T(.1), 2))]; at = .1
        for k, x in touches(b).items(): x = x * db(-17 - Q.loud(x.mean(1))); e = np.abs(x).max(1); x = x[:np.flatnonzero(e > e.max() * db(-46))[-1]]; x[-T(.5):] *= np.linspace(1, 0, T(.5))[:, None]; x = np.clip(x, -.97, .97); J['ids'][k] = dict(f='touch', g=round(db({'danger': -5, 'death': -3}.get(k, -8)), 4), near=2, v=[[round(at, 4), round(len(x) / SR, 4)]]); y += [x, np.zeros((T(.1), 2))]; at += len(x) / SR + T(.1) / SR
        Q.mp3('touch', np.concatenate(y), 80)
    J['files'].update(Q.FILES); w = 'VS Chamber Orchestra: Community Edition, recorded by Sam Gossner and Simon Dalzell, cut by Elan Hickler (github.com/sgossner/VSCO-2-CE, CC0)'; J['credits'] = sorted(set(J['credits']) | {w}); (Q.OUT / 'sounds.json').write_text(json.dumps(J, indent=0, separators=(',', ':'), ensure_ascii=False)); print(sum(f.stat().st_size for f in Q.OUT.glob('*.mp3')) // 1024, 'KB in all')
