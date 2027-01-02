"""Every sound but the music: the place itself, and the visitors.   python3 _badlands/audio/sounds.py VSCO_DIR ESC_DIR CREEK_DIR NPS_DIR
The place is made of field recordings: most by the National Park Service and its partners (public domain, see parks()), the rest each given to the public domain (CC0) by the person who made it; the visitors sing with the same
recorded harp, strings and flute as the music (see music.py for VSCO_DIR). ESC_DIR is a clone of github.com/karolpiczak/ESC-50: of its clips only those are used
that its LICENSE file marks CC0.   python3 _badlands/audio/sounds.py --water CREEK_DIR   makes only the feet in the creek and leaves all others as they are (they alone are made, with ElevenLabs, see water()); --parks NPS_DIR ESC_DIR only the recordings of the National Park Service, see parks(), and the feet in the snow. Writes badlands/audio/*.mp3 and sounds.json, which also says who recorded what."""
import json, os, pathlib, subprocess, sys
import numpy as np
from scipy.io import wavfile
from scipy import signal
sys.path.insert(0, str(pathlib.Path(__file__).parent)); from music import Player, midi, gain, SR
OUT = pathlib.Path(__file__).resolve().parents[2] / 'badlands' / 'audio'; LIST = {}; NOTE = 1.45
def band(x, lo=None, hi=None, n=2):
    if lo: b, a = signal.butter(n, lo / (SR / 2), 'high'); x = signal.lfilter(b, a, x, axis=0)
    if hi: b, a = signal.butter(n, hi / (SR / 2)); x = signal.lfilter(b, a, x, axis=0)
    return x
class Tape:
    def __init__(s, secs): s.n = int(secs * SR); s.dry = np.zeros((s.n, 2)); s.wet = np.zeros((s.n, 2))
    def put(s, x, at, db=0., pan=0., wet=.5):
        a = (pan + 1) * np.pi / 4; x = x * np.array([np.cos(a), np.sin(a)]) * 1.414 * gain(db); i = int(at * SR)
        if i < 0: x = x[-i:]; i = 0
        m = min(len(x), s.n - i)
        if m > 0: s.dry[i:i + m] += x[:m] * (1 - wet * .5); s.wet[i:i + m] += x[:m] * wet
    def mix(s, hall=5.5, hi=4200, amount=1.):
        r = np.random.default_rng(4); n = int(hall * 1.4 * SR); t = np.arange(n) / SR; h = r.standard_normal((n, 2)) * np.exp(-6.9 * t / hall)[:, None]; h[:int(.02 * SR)] = 0; h = band(h, 140, hi); h /= np.sqrt((h ** 2).sum(0)).mean()
        return s.dry + signal.fftconvolve(s.wet, h, axes=0)[:s.n] * .9 * amount
def out(name, y, db=-20., loop=None, kbps=80, who=None, mono=False, lead=.5):
    """loop: seconds of crossfade; the file then holds a bit before and after the round, so that it can be cut without a gap"""
    if y.ndim == 1: y = np.stack([y, y], 1)
    e = {}
    if loop:
        F = int(loop * SR); L = len(y) - F; k = np.sin(np.linspace(0, np.pi / 2, F))[:, None]; z = y[:L].copy(); z[:F] = y[:F] * k + y[L:L + F] * k[::-1]; q = int(lead * SR); y = np.concatenate([z[-q:], z, z[:q]]); e = dict(lead=lead, loop=round(L / SR, 6))
    y = y * gain(db) / (np.sqrt((y ** 2).mean()) + 1e-9); p = np.abs(y).max()
    if p > .8: y = np.tanh(y / p * 1.3) / np.tanh(1.3) * .8
    if mono: y = y.mean(1)
    w = OUT / (name + '.wav'); wavfile.write(w, SR, (y * 32767).astype(np.int16)); subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', str(w), '-codec:a', 'libmp3lame', '-b:a', f'{kbps}k', str(OUT / (name + '.mp3'))], check=True); w.unlink(); LIST[name] = dict(e, secs=round(len(y) / SR, 2), who=who or 'VS Chamber Orchestra: Community Edition (CC0)')
def swell(P, n, secs, back=.55, **k):
    """a note that comes out of its own echo: first the recording backwards, then forwards"""
    x = P.play(n, secs=secs, fade_in=.02, fade_out=secs * .5, **k)
    r = x[:int(back * SR)][::-1] * (np.linspace(0, 1, len(x[:int(back * SR)])) ** 2.2)[:, None]; return np.concatenate([r, x]), back

def visitors(V):
    harp = Player(V + '/Strings/Harp/KSHarp_*.wav', r'KSHarp_([A-G])(\d)_', 4); cello = Player(V + '/Strings/Cello Section/susvib/susvib_*_v1_1.wav', r'susvib_([A-G])(\d)_', 3); viola = Player(V + '/Strings/Viola Section/susvib/ViolaEns_susvib_*_v1_1.wav', r'susvib_([A-G])(\d)_', 3); flute = Player(V + '/Woodwinds/Flute/expvib/LDFlute_expvib_*_v1_1.wav', r'expvib_([A-G])(\d)_', 3)
    def deep(P, n, secs, k=2., **a): x = P.play(n, secs=secs / k, **a); i = np.arange(int(len(x) * k) - 2) / k; j = i.astype(int); f = (i - j)[:, None]; return x[j] * (1 - f) + x[np.minimum(j + 1, len(x) - 1)] * f          # the tape at half speed
    # the hum: cellos at half speed, so low that it is felt, with a breath of violas far above
    T = Tape(24); r = np.random.default_rng(2)
    for k in range(5): T.put(deep(cello, 'D2', 9.6, start=.4, fade_in=1.6, fade_out=1.8), k * 4.6 - 1, -3, -.3, .5); T.put(deep(cello, 'A2', 9.2, start=.5, fade_in=1.8, fade_out=1.8), k * 4.6 + 1.3, -8, .4, .6); T.put(viola.play('E4', start=.6, secs=5.6, fade_in=2, fade_out=2.4), k * 4.6 + .6, -19, .1, .9)
    y = T.mix(7, 2600); out('hum', y[int(2 * SR):int(21 * SR)], -19, loop=3.5, kbps=96)
    # five notes, the fourth one strange; the same five as they ought to be; and what they make of it
    def five(T, ns, t0, db=0.):
        for i, n in enumerate(ns):
            ln = 2.3 if i < 4 else 4.6; x, b = swell(cello, midi(n), ln, start=.12); T.put(x, t0 + i * NOTE - b, -1 + db, -.15, .75); x, b = swell(viola, midi(n) + 12, ln, start=.12); T.put(x, t0 + i * NOTE - b, -9 + db, .3, .85); x, b = swell(harp, midi(n) - 12, 3.2); T.put(x, t0 + i * NOTE - b, -5 + db, .0, .7); T.put(harp.play(midi(n) + 24, fade_out=1.5), t0 + i * NOTE + .03, -17 + db, .4, .95)
    T = Tape(15); five(T, ['F#3', 'E3', 'D3', 'A#2', 'A2'], .3); out('call', T.mix(6.5), -18, kbps=96)
    T = Tape(12)
    for i, n in enumerate(['F#5', 'E5', 'D5', 'B4', 'A4']): T.put(flute.play(n, start=.10, secs=1.75 if i < 4 else 3.6, fade_in=.10, fade_out=.5 if i < 4 else 1.6), .3 + i * NOTE, 0, 0, .5); T.put(harp.play(midi(n) - 12, fade_out=1.5), .3 + i * NOTE, -11, .2, .6)
    out('answer', T.mix(3.4, 5000), -20, kbps=80)
    T = Tape(26); five(T, ['F#3', 'E3', 'D3', 'B2', 'A2'], .3); run = [38, 45, 50, 54, 57, 62, 66, 69, 74, 78, 81, 86, 90, 93, 98]
    for i, n in enumerate(run): T.put(harp.play(n, fade_out=2.5), 7.6 + i * .17, -4 - i * .25, (i / 7 - 1) * .6, .6)
    for n, db, p, P in (('D2', 0, -.3, cello), ('A2', -2, .2, cello), ('D3', -3, -.1, cello), ('F#3', -3, .4, viola), ('A3', -4, -.4, viola), ('D4', -5, .2, viola), ('F#4', -7, 0, viola)):
        for k in range(3): T.put(P.play(n, start=.2, secs=6.6, fade_in=1.2, fade_out=2.6), 7.7 + k * 3.7, db - k * 2.5, p, .65)
    T.put(flute.play('A5', start=.3, secs=5.5, fade_in=.8, fade_out=2), 9.2, -9, 0, .8); T.put(flute.play('F#5', start=.3, secs=5.5, fade_in=.8, fade_out=2), 12.6, -9, .2, .8); T.put(deep(cello, 'D2', 12, start=.3, fade_in=1.4, fade_out=2.5), 7.6, 0, 0, .5); out('chord', T.mix(6.5, 5200), -17.5, kbps=112)
    # borne up: harp notes backwards, each a little higher, over violas that hold still
    T = Tape(42); sc = [50, 54, 57, 59, 62, 64, 66, 69, 71, 74, 76, 78, 81, 83, 86, 88, 90, 93]
    for i in range(62): x = harp.play(sc[int(min(i, 40) / 40 * 11) + int(r.integers(0, 6))], secs=2.2, fade_out=.8); T.put(x[::-1] * (np.linspace(0, 1, len(x)) ** 1.5)[:, None] if i % 2 else x, 1 + i * .56 + r.uniform(-.08, .08), -13 + r.uniform(-3, 1) - 6 * max(0, i - 48) / 14, r.uniform(-.7, .7), .9)
    for k in range(7): T.put(viola.play(['D4', 'F#4', 'A4', 'F#4', 'E4', 'F#4', 'D4'][k], start=.4, secs=6.8, fade_in=2.4, fade_out=2.8), k * 5.0, -11, .25 * (-1) ** k, .8); T.put(cello.play(['D3', 'D3', 'G2', 'G2', 'A2', 'B2', 'D3'][k], start=.4, secs=6.8, fade_in=2.2, fade_out=2.8), k * 5.0 + .4, -8, -.2, .7)
    out('rise', T.mix(6), -21, kbps=96)
    # they go: everything drawn backwards into one point, and the lowest strings of the harp when it closes
    T = Tape(22)
    for i, n in enumerate([38, 45, 50, 54, 57, 62, 66, 69, 74]): P = cello if n < 55 else viola; x = P.play(n, start=.1, secs=5.4, fade_in=.01, fade_out=.3)[::-1]; T.put(x * (np.linspace(0, 1, len(x)) ** 2.4)[:, None], 9.3 - len(x) / SR, -2 - i * .3, (i / 4 - 1) * .6, .5)
    for i in range(26): x = harp.play(sc[i % 18] + 12 * (i // 18), secs=.9, fade_out=.3); T.put(x[::-1], 5.4 + 3.6 * (i / 26) ** .7, -12, (-1) ** i * .5, .8)
    T.put(deep(harp, 'E1', 9, fade_out=3), 9.3, 3, 0, .6); T.put(deep(cello, 'D2', 9, start=.0, fade_in=.02, fade_out=3), 9.3, 0, 0, .7); T.put(harp.play('D2'), 9.3, 0, 0, .7); out('go', T.mix(7, 4000), -19, kbps=112)
    T = Tape(4); T.put(flute.play('A5', start=.4, secs=2.2, fade_in=.7, fade_out=1.2), .1, -6, 0, .7); x, b = swell(harp, 'A5', 2.4, back=.8); T.put(x, .1, 0, 0, .8); out('orb', T.mix(3.5, 6000), -23, kbps=64, mono=True)

def tools(E):
    lic = (pathlib.Path(E) / 'LICENSE').read_text(); import re
    def clip(n):
        m = re.search(r'\[' + n + r'\.ogg\]:\s+clip derived from (.*?) \((http\S+?)\) by (.*?) \[CC0\]', lic); assert m, n + ' is not marked CC0'; f = next((pathlib.Path(E) / 'audio').glob(n + '-*.wav')); sr, x = wavfile.read(f); assert sr == SR; return x.astype(np.float64) / 32768, f'{m.group(1)} by {m.group(3)} (freesound.org, CC0)'
    def join(ns, F=.5):
        y, who = clip(ns[0])
        for n in ns[1:]: x, w = clip(n); f = int(F * SR); k = np.sin(np.linspace(0, np.pi / 2, f)); y = np.concatenate([y[:-f], y[-f:] * k[::-1] + x[:f] * k, x[f:]])
        return y, who
    def wide(y, d=.013): k = int(d * SR); a = np.roll(y, k) * .5 + y * .7; b = np.roll(y, -int(k * 1.7)) * .5 + y * .7; return np.stack([a, b], 1)          # one microphone made two, a little apart
    def fade(y, a=.01, b=.2): n, m = int(a * SR), int(b * SR); k = np.ones(len(y)); k[:n] = np.linspace(0, 1, n); k[-m:] *= np.linspace(1, 0, m); return y * (k if y.ndim == 1 else k[:, None])
    cut = lambda y, a, b: y[int(a * SR):int(b * SR)]; slow = lambda y, r: np.interp(np.arange(int(len(y) / r)) * r, np.arange(len(y)), y)
    return clip, join, wide, fade, cut, slow
def place(E):
    clip, join, wide, fade, cut, slow = tools(E)
    snow(E); y, w = clip('5-198278-A'); out('flies', band(y, 120), -26, loop=1., who=w, mono=True, kbps=56)
    y, w = clip('3-157149-A'); out('rain', wide(band(y, 150)), -22, loop=1.2, who=w)
    for i, n in enumerate(['4-156993-A']): y, w = clip(n); y = slow(y, .82); t = np.concatenate([y, np.zeros(int(3 * SR))]); T = Tape(len(t) / SR); T.put(np.stack([t, t], 1), 0, 0, 0, .8); out(f'thunder{i + 1}', fade(T.mix(6, 900), .02, 2), -17, who=w)
    y, w = clip('4-174860-B'); out('herd', fade(band(cut(y, .3, 2.6), 40, 2500), .05, .5), -22, who=w, mono=True, kbps=64)
    y, w = clip('4-181563-A'); out('fire', y, -25, loop=1., who=w, mono=True, kbps=64)
    # a prairie dog's bark, from a small bird's: two of its chirps, taken down to a prairie dog's pitch. The alarm is the same, over and over
    y, w = clip('3-181132-A'); y = band(y, 1500); e = np.convolve(np.abs(y), np.ones(600) / 600, 'same'); p, _ = signal.find_peaks(e, distance=int(.18 * SR)); p = sorted([q for q in p if .1 * SR < q < len(y) - .2 * SR], key=lambda q: -e[q])[:2]; ch = [fade(slow(y[q - int(.05 * SR):q + int(.09 * SR)], .62), .008, .06) for q in p]
    for i, c in enumerate(ch): c = c / np.abs(c).max(); two = np.zeros(int(.42 * SR)); two[:len(c)] += c; d = slow(c, .80) * .7; two[int(.11 * SR):int(.11 * SR) + len(d)] += d[:len(two) - int(.11 * SR)]; ch[i] = two; out(f'chirp{i + 1}', two, -22, who=w, mono=True, kbps=64)
    a = np.zeros(int(5.2 * SR)); r = np.random.default_rng(3)
    for k in range(17): c = slow(ch[k % 2], r.uniform(.94, 1.1)); i = int((k * .27 + r.uniform(0, .05)) * SR); m = min(len(c), len(a) - i); a[i:i + m] += c[:m] * r.uniform(.5, 1)
    out('bark', a, -21, who=w, mono=True, kbps=64)
    # a rattle: one crunch of dry leaves, fifty times a second, never twice the same
    y, w = clip('4-218304-A'); y = band(y, 3800); e = np.convolve(np.abs(y), np.ones(300) / 300, 'same'); p, _ = signal.find_peaks(e, distance=int(.10 * SR)); p = sorted([q for q in p if 2000 < q < len(y) - 3000], key=lambda q: -e[q])[:9]; T_ = np.zeros(int(3.4 * SR)); t = 0.
    while t < 3.25: q = p[int(r.integers(0, len(p)))] + int(r.integers(-300, 900)); g = y[q:q + 560] * np.hanning(560); i = int(t * SR); T_[i:i + 560] += g / (np.abs(g).max() + 1e-6) * r.uniform(.5, 1.) * (.8 + .2 * np.sin(t * 9)); t += 1 / r.uniform(46, 56)
    out('rattle', T_, -23, loop=.4, who=w, mono=True, kbps=80)
    y, w = clip('4-218304-A'); e = np.convolve(np.abs(y), np.ones(900) / 900, 'same'); p, _ = signal.find_peaks(e, distance=int(.22 * SR), height=np.percentile(e, 70)); p = [q for q in p if .12 * SR < q < len(y) - .2 * SR][:4]
    for i, q in enumerate(p): out(f'step{i + 1}', fade(band(y[q - int(.06 * SR):q + int(.14 * SR)], 180), .01, .08), -27, who=w, mono=True, kbps=56)

def snow(E):
    """feet in the snow: six steps of one walk"""
    clip, join, wide, fade, cut, slow = tools(E); y, w = clip('5-263501-A'); y = band(y, 130); e = np.convolve(np.abs(y), np.ones(1300) / 1300, 'same'); up = [q for q in range(1, len(e)) if e[q] > .22 * e.max() >= e[q - 1]]; on = [q for k, q in enumerate(up) if k == 0 or q - up[k - 1] > .22 * SR][:6]
    for i, q in enumerate(on): m = min(len(y), q + int(.30 * SR)); out(f'snow{i + 1}', fade(y[max(0, q - int(.03 * SR)):m], .01, .09), -28, who=w, mono=True, kbps=56)

def parks(N, E):
    """Recordings made in the national parks by the National Park Service and its partners, which it gives to everybody: "in the public domain and may be downloaded and used without limitation", with the wish that it be named. From the sound libraries of Yellowstone
    (nps.gov/yell/learn/photosmultimedia/soundlibrary.htm) and Rocky Mountain (nps.gov/romo/learn/photosmultimedia/soundlibrary.htm) and the sound gallery of the Natural Sounds and Night Skies Division (nps.gov/subjects/sound/gallery.htm), fetched on January 2, 2027.
    NPS_DIR holds the files under the names they have there. Until then a European thrush sang for the meadowlark, a dog for the coyotes, pigs and bulls for the bison. Each call is cut out where it stands clear, what rustled behind it is taken away, and nothing of it is changed in pitch or speed"""
    clip, join, wide, fade, cut, slow = tools(E); YE, RO, GA = 'National Park Service, Yellowstone', 'National Park Service, Rocky Mountain', 'National Park Service, Natural Sounds and Night Skies Division'; MSU = 'National Park Service and MSU Acoustic Atlas, Yellowstone'
    def tape(n, ch=1, at=0., secs=1e4): r = subprocess.run(['ffmpeg', '-loglevel', 'error', '-ss', str(at), '-i', str(pathlib.Path(N) / (n + '.mp3')), '-t', str(secs), '-f', 'f32le', '-ac', str(ch), '-ar', str(SR), '-'], capture_output=True, check=True); y = np.frombuffer(r.stdout, np.float32).astype(np.float64); return y if ch == 1 else y.reshape(-1, ch)
    def clear(y, a, b, lo, hi, k=2.2, rest=.05):
        """the piece from a to b without the noise that is there all the time: of every pitch only what stands out of its usual strength"""
        o = max(0., a - 14); y = y[int(o * SR):int((b + 14) * SR)]; a -= o; b -= o; x = signal.sosfiltfilt(signal.butter(4, [lo / (SR / 2), min(.98, hi / (SR / 2))], 'band', output='sos'), y); f, t, Z = signal.stft(x, SR, nperseg=1024, noverlap=768); M = np.abs(Z); n = np.percentile(M, 42, axis=1, keepdims=True); g = np.clip((M - k * n) / (M + 1e-12), rest, 1); g = signal.convolve2d(g, np.ones((3, 3)) / 9, 'same', 'symm'); _, o = signal.istft(Z * g, SR, nperseg=1024, noverlap=768); return o[int(a * SR):int(b * SR)]
    def calls(name, f, L, lo, hi, db, who, kbps=64, k=2.2, i0=0, a=.012, b=.10):
        y = tape(f)
        for i, (t0, t1) in enumerate(L): out(f'{name}{i0 + i + 1}', fade(clear(y, t0, t1, lo, hi, k), a, b), db, who=who, mono=True, kbps=kbps)
    def bed(name, y, secs, db, who, F=2.5, **k): n = int((secs + F) * SR); assert len(y) >= n, (name, len(y) / SR, secs + F); out(name, y[:n], db, loop=F, who=who, **k)
    # the singers of the prairie, spring and early summer
    calls('lark', 'yell-YELLWEME20150425ms', [(2.02, 3.66), (11.58, 13.12), (21.02, 22.62)], 1350, 9500, -24, 'Western meadowlark, by Jennifer Jerrett (' + MSU + ', public domain)')
    calls('sparrow', 'romo-VESP2ROMO5192016UpperBeaverMeadows', [(2.3, 5.0), (17.6, 20.75), (32.05, 34.95), (44.15, 47.1)], 1900, 11000, -26, 'Vesper sparrow, by Jacob Job (' + RO + ', public domain)')
    calls('bluebird', 'romo-MOBLROMO5232017UppearBeaverMeadows', [(.58, 2.35), (8.45, 9.45), (12.45, 13.95)], 1300, 9000, -27, 'Mountain bluebird, by Jacob Job (' + RO + ', public domain)')
    calls('killdeer', 'nri-KILLDEER1', [(.08, 1.34), (1.62, 3.5)], 1500, 9000, -25, 'Killdeer (' + GA + ', public domain)'); calls('swallow', 'romo-VGSW2ROMO5192016AlluvialFan', [(11.35, 13.85), (14.45, 16.75), (6.95, 9.95)], 2200, 9500, -28, 'Violet-green swallows, by Jacob Job (' + RO + ', public domain)')
    calls('gobble', 'romo-WITU2ROMO5192016AlluvialFan', [(.66, 1.85), (4.08, 5.45), (9.52, 10.9)], 260, 9000, -22, 'Wild turkey, by Jacob Job (' + RO + ', public domain)')
    # by night: the poorwill of the summer; over the land in spring and fall: cranes
    calls('poorwill', 'nri-CommonPoorwillGRBA', [(1.02, 4.85), (2.66, 6.2)], 800, 5000, -25, 'Common poorwill (' + GA + ', public domain)'); calls('crane', 'yell-YELLFLBCSACR20075171', [(5.9, 11.15), (11.35, 16.7), (2.4, 5.7)], 380, 6000, -23, 'Sandhill cranes (' + YE + ', public domain)', b=.5)
    # those who stay the winter
    calls('raven', 'yell-RavenBlackSandBasin', [(3.84, 6.1), (6.5, 8.9)], 320, 9000, -23, 'Common raven, by David Restivo (' + YE + ', public domain)'); calls('raven', 'romo-CORAROMO6222015CubLakeTrail', [(1.05, 2.72), (5.55, 6.52)], 620, 5200, -23, 'Common raven, by Jacob Job (' + RO + ', public domain)', i0=2)
    calls('magpie', 'romo-BBMAROMO6242015MorainePark', [(2.97, 3.62), (5.3, 6.28), (1.05, 1.6)], 1500, 10000, -25, 'Black-billed magpie, by Jacob Job (' + RO + ', public domain)'); calls('magpie', 'romo-BBMA2ROMO6242015MorainePark', [(15.2, 16.9), (19.68, 21.35)], 900, 10000, -25, 'Black-billed magpie, by Jacob Job (' + RO + ', public domain)', i0=3)
    calls('solitaire', 'yell-YELLTSOL20160506SM3', [(.72, 1.3), (2.18, 2.85), (3.9, 4.55), (7.6, 8.25)], 2000, 9000, -27, "Townsend's solitaire, by Jennifer Jerrett (" + MSU + ', public domain)', k=3.)
    # the bison: bulls in the rut, what they say among themselves, and grass torn off
    b = 'Bison, by Shan Burson (' + YE + ', public domain)'; calls('bellow', 'yell-YELLMM8K2005914Bison', [(1.55, 3.1), (5.42, 6.6), (9.2, 10.2)], 45, 6000, -17, b, 80, 1.5, b=.25); calls('bellow', 'yell-YELLMM8K2005918Bison', [(6.02, 7.6), (9.52, 11.1), (22.95, 25.0), (26.0, 28.35)], 45, 6000, -17, b, 80, 1.5, 3, b=.25)
    calls('grunt', 'yell-YELLMM8K2005914Bison', [(.92, 1.5), (4.82, 5.5), (8.5, 9.2)], 45, 3000, -23, b, 64, 1.6, b=.15); b = 'Bison eating, by Jennifer Jerrett (' + YE + ', public domain)'; calls('graze', 'yell-YELLBisonEating150313', [(10.2, 12.0), (17.4, 19.1), (26.0, 28.0), (43.0, 44.9)], 160, 9000, -25, b, 64, 1.4, b=.3); calls('snort', 'yell-YELLBisonEating150313', [(24.05, 25.3)], 90, 9000, -21, b, 64, 1.5, b=.35)
    # coyotes: one begins, two more fall in, and then all of them; and one by itself
    y = tape('yell-YELLCoyotes150315'); z = clear(y, 2.35, 32.5, 330, 6000, 1.7, .04); out('howl1', fade(z, .05, 3.5), -20, who='Coyotes near Blacktail Pond, by Jennifer Jerrett (' + MSU + ', public domain)', kbps=72, mono=True); y = tape('yell-Coyotes'); out('howl2', fade(clear(y, 12.4, 33.2, 330, 6000, 1.7, .04), .4, 3.), -20, who='Coyotes along the Gibbon River, by Neal Herbert (' + YE + ', public domain)', kbps=72, mono=True)
    calls('yip', 'nri-CoyotesChaseGRSA', [(.3, 2.95), (8.2, 11.35)], 420, 4200, -22, 'Coyote, Great Sand Dunes (' + GA + ', public domain)', k=2.6, b=.4)
    # two rams run at each other in the late fall, somewhere among the walls; and thunder that rolls
    calls('rams', 'nri-BighornSheepRammingHeadsZION', [(5.02, 8.6)], 70, 9000, -24, 'Bighorn sheep, Zion (' + GA + ', public domain)', k=1.6, a=.004, b=1.4)
    y = tape('romo-ThunderstormROMO662017HollowellPark1', 1, 985, 95); w = 'Thunder, by Jacob Job (' + RO + ', public domain)'
    for i, (a, z) in enumerate(((15.6, 28.5), (64.4, 78.))): out(f'thunder{i + 2}', fade(clear(y, a, z, 28, 1500, 1.2), .05, 4), -17, who=w, mono=True, kbps=80)
    # beds: wind at the foot of a canyon wall, the same in the grass, a strong one; crickets; frogs in the spring, and the spadefoots that come up after a great rain
    y = tape('romo-WindAmbientGemLakeROMO52516Final1', 2); w = 'Wind by a canyon wall, by Jacob Job (' + RO + ', public domain)'; bed('wind', band(y[int(14 * SR):], 130, None, 3), 24, -23, w, kbps=72); bed('gust', band(y[int(212.5 * SR):], 130, None, 3), 22, -22, w, kbps=72); bed('rustle', band(y[int(100 * SR):], 1300, 9000, 3), 21, -25, w, kbps=72)
    y = tape('nri-Cricket', 2); y = np.stack([signal.sosfiltfilt(signal.butter(4, [3800 / (SR / 2), 6000 / (SR / 2)], 'band', output='sos'), y[:, c]) for c in (0, 1)], 1); bed('crickets', y[int(5.2 * SR):], 17, -27, 'Crickets, Mojave (' + GA + ', public domain)', kbps=72)
    y = tape('romo-MoraineParkWesternchorusfrogsROMO51916Final', 1, 31, 30); bed('frogs', band(y, 800, 7000, 3), 24, -25, 'Chorus frogs, by Jacob Job (' + RO + ', public domain)', F=1.2, kbps=64, mono=True); y = tape('yell-YELLSpadefootToads20150520T14ms'); bed('spadefoots', band(y[int(8 * SR):], 700, 6500, 3), 22, -25, 'Spadefoot toads, by Jennifer Jerrett (' + MSU + ', public domain)', F=1.5, kbps=64, mono=True)
    y = tape('nri-GrasshopperYOSE'); out('hopper1', fade(band(y, 900)[int(.80 * SR):int(1.42 * SR)], .02, .2), -26, who='Grasshopper, Yosemite (' + GA + ', public domain)', mono=True, kbps=64)

def water(C):
    """feet in the creek, made with ElevenLabs (eleven_text_to_sound_v3) in Damon's own account on January 1, 2027. CREEK_DIR holds three takes, which are not in this repository: walk-1.mp3 and walk-2.mp3, two of slow steps in shallow water
    (flow seL4nGigtByA4zWEZRVd), and rush.mp3, the first of two of a run, for the rush of the water in it (flow qGWfbooeF8YQraGEkNec). Single steps are cut out of the takes. What made the four hand splashes of
    December 31 sound "gloopy" (Damon) was measured first: up to nine tenths of their strength lay under 600 Hz and rang there on one note, as a bubble does. So the steps chosen are those that ring least, all below 420 Hz is taken away,
    the first slap is rounded off, and under each lies a breath of the rushing water, little for a walk (wade1 to wade6), more for a run (dash1 to dash6)"""
    who = 'made with ElevenLabs'; D = pathlib.Path(C)
    def take(n): r = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', str(D / (n + '.mp3')), '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True, check=True); return np.frombuffer(r.stdout, np.float32).astype(float)
    def only(x, lo, hi, n=4): return signal.sosfilt(signal.butter(n, [lo / (SR / 2), hi / (SR / 2)], 'band', output='sos'), x)
    walk = {k: only(take(f'walk-{k}'), 420, 15000) for k in (1, 2)}; rush = only(take('rush'), 700, 7000, 2)[int(2.2 * SR):int(7.2 * SR)]; rush /= np.sqrt((rush ** 2).mean()); r = np.random.default_rng(7)
    def step(k, at, run):
        y = walk[k]; e = np.sqrt(np.convolve(y ** 2, np.ones(441) / 441, 'same')); q = int((at - .05) * SR) + int(e[int((at - .05) * SR):int((at + .05) * SR)].argmax()); a = max(0, q - int(.05 * SR)); z = y[a:q + int(.42 * SR)].copy(); v = np.sqrt(np.convolve(z ** 2, np.ones(660) / 660, 'same')) + 1e-5
        z *= (v / v.max()) ** -.38; z /= np.sqrt((z ** 2).mean()); t = np.arange(len(z)) / SR; n = int(.012 * SR); z[:n] *= np.linspace(0, 1, n) ** 2; z *= np.exp(-np.maximum(0, t - .06) / .13)     # louder parts held back a little, and still sooner than it was
        i = int(r.integers(0, len(rush) - len(z))); t0, up, down = (.045, .030, .10) if run else (.05, .035, .07); w = rush[i:i + len(z)] * np.where(t < t0, np.exp(-((t - t0) / up) ** 2), np.exp(-(t - t0) / down)); z = z + w * (1.5 if run else .75)
        b, c = signal.butter(1, (6500 if run else 7500) / (SR / 2)); z = signal.lfilter(b, c, z); z[:n] *= np.linspace(0, 1, n) ** 2; m = int(.10 * SR); z[-m:] *= np.linspace(1, 0, m) ** 2; return np.concatenate([np.zeros(int(.006 * SR)), z, np.zeros(int(.004 * SR))])
    for i, (k, at) in enumerate(((1, 1.47), (1, 1.94), (1, 5.11), (2, .37), (2, 1.42), (2, 6.25))): out(f'wade{i + 1}', step(k, at, False), -26, who=who, mono=True, kbps=64)
    for i, (k, at) in enumerate(((1, 4.05), (1, 3.58), (2, 3.84), (2, 5.65), (1, 7.26), (2, 10.39))): out(f'dash{i + 1}', step(k, at, True), -25, who=who, mono=True, kbps=64)

if __name__ == '__main__':
    if sys.argv[1] == '--parks': LIST.update(json.loads((OUT / 'sounds.json').read_text())); parks(sys.argv[2], sys.argv[3]); snow(sys.argv[3]); (OUT / 'sounds.json').write_text(json.dumps(LIST, indent=0)); sys.exit()
    if sys.argv[1] == '--water': LIST.update(json.loads((OUT / 'sounds.json').read_text())); water(sys.argv[2]); (OUT / 'sounds.json').write_text(json.dumps(LIST, indent=0)); sys.exit()
    OUT.mkdir(exist_ok=True); visitors(sys.argv[1]); place(sys.argv[2]); water(sys.argv[3]); parks(sys.argv[4], sys.argv[2]); (OUT / 'sounds.json').write_text(json.dumps(LIST, indent=0)); print(len(LIST), 'sounds,', sum(f.stat().st_size for f in OUT.glob('*.mp3')) // 1024, 'KB with the music')
