"""The sounds of the second wave of creatures: the Siren, Circe, the Jersey Devil, the Van Meter Visitor, Cerberus, Bigfoot, the Cyclops, Poseidon, Talos.   nice -n 15 python3 -I _cryptids/audio/kits2.py [NAME,NAME ... | siren | circe ...]   (then game_check.py KIT measures the result)
As in kits.py, whose tools and names of recordings are used here: nothing is synthesized, every sound is cut, tuned, filtered and laid over others out of recordings that their makers gave to the public domain, and every creature has a tape of its own.
New places where recordings come from:
  vox:NUMBER   voices from freesound.org, all CC0 (checked sound by sound on their pages by who put them together: github.com/AndrewZarudny/party-band, src/gig/vocalPack.json). Only grown-up people, and nothing that calls itself a synthesizer
  pi:NAME      the samples of Sonic Pi (github.com/sonic-pi-net/sonic-pi, etc/samples), CC0, with their makers"""
import importlib.util, json, pathlib, re, sys
import numpy as np
from scipy import signal
sys.dont_write_bytecode = True; HERE = pathlib.Path(__file__).resolve(); sp = importlib.util.spec_from_file_location('kits', HERE.with_name('kits.py')); K_ = importlib.util.module_from_spec(sp); sp.loader.exec_module(K_); globals().update({n: v for n, v in vars(K_).items() if not n.startswith('__') and n not in ('HERE', 'main', 'tape', 'sp')})
TITLE = dict(siren='The Siren', circe='Circe', jersey='The Jersey Devil', vanmeter='The Van Meter Visitor', cerberus='Cerberus', bigfoot='Bigfoot', cyclops='Polyphemus the Cyclops', poseidon='Poseidon', talos='Talos')
FIRST, ALSO, AWAY = K_.FIRST, K_.ALSO, K_.AWAY; PB = WORK / 'sounds' / 'partyband'; PI = WORK / 'sounds' / 'sonicpi' / 'etc' / 'samples'; VOX = {}; PIS = {}; before = T_.find
def find(k):
    w, n = k.split(':', 1)
    if w == 'vox':
        if not VOX: VOX.update({x['file'].split('-')[0]: x for x in json.loads((PB / 'src' / 'gig' / 'vocalPack.json').read_text())['sounds']})
        x = VOX[n]; assert x['src']['license'] == 'CC0-1.0', n; return str(PB / 'public' / 'samples' / 'vocals' / x['file']), x['src']['title'], x['src']['author'], x['src']['url'], 'CC0 1.0'
    if w == 'pi':
        if not PIS: t = (PI / 'README.md').read_text(); assert 'Creative Commons 0 License' in t; PIS.update({m[1]: m[2] for m in re.finditer(r'\* `:(\w+)`\s+- (http\S+)', t)})
        u = PIS[n]; return str(PI / (n + '.flac')), n + '.flac (Sonic Pi)', re.search(r'/people/([^/]+)/', u)[1], u, 'CC0 1.0'
    return before(k)
T_.find = find

# ---------- the bench for a voice ----------
def track(x, lo, hi, hop=.01):
    """the melody of a clean voice that nobody has told beforehand: (second, Hz)"""
    n = int(.04 * SR); w = np.hanning(n); W = np.fft.irfft(np.abs(np.fft.rfft(w, 4 * n)) ** 2); R = []
    for i in range(0, len(x) - n, int(hop * SR)):
        c = np.fft.irfft(np.abs(np.fft.rfft(x[i:i + n] * w, 4 * n)) ** 2) / (W + 1e-9); a, b = int(SR / hi), int(SR / lo); k = a + int(np.argmax(c[a:b]))
        for j in (3, 2):
            z = int(round(k / j))
            if z >= a and c[z - 1:z + 2].max() > .88 * c[k]: k = z - 1 + int(np.argmax(c[z - 1:z + 2])); break
        if c[k] > .45 * c[0]: R.append((i / SR + .02, SR / k))
    return R
def marks(x, f0, wide=.45):
    """where each period of a clean voice begins: the turning of its lowest tone, in samples"""
    t = np.arange(len(x)) / SR; f = np.interp(t, *zip(*f0)); z = x * np.exp(-2j * np.pi * np.cumsum(f) / SR); b = signal.butter(3, min(.49, float(np.median(f)) * wide / SR), output='sos'); z = signal.sosfiltfilt(b, z.real) + 1j * signal.sosfiltfilt(b, z.imag); ph = 2 * np.pi * np.cumsum(f) / SR + np.unwrap(np.angle(z)); return np.interp(np.arange(np.ceil(ph[0] / 2 / np.pi), np.floor(ph[-1] / 2 / np.pi)) * 2 * np.pi, ph, np.arange(len(x)))
def relay(x, f0, want, take=None, throat=1., Q=4):
    """a voice at another height with the throat it has: its own periods, set closer together or farther apart. want: (second, Hz) of the result; take: (second of the result, second of the recording), which moment is heard when; throat: 1.1 is a smaller one"""
    X = signal.resample_poly(x, Q, 1); S_ = SR * Q; m = marks(x, f0) * Q; T = want[-1][0]; n = int(T * S_) + S_ // 4; y = np.zeros(n); w = np.zeros(n); wt, wf = zip(*want); at, au = zip(*(take or [(0, f0[0][0]), (T, f0[0][0] + T)])); mt = m / S_; per = np.gradient(m); t = 0.
    while t < T:
        i = int(np.clip(np.searchsorted(mt, np.interp(t, at, au)), 1, len(m) - 2)); k = np.arange(-int(per[i] / throat), int(per[i] / throat) + 1); s = m[i] + k * throat; a = np.floor(s).astype(int); f = s - a; ok = (a >= 0) & (a + 1 < len(X)); g = np.zeros(len(k)); g[ok] = X[a[ok]] * (1 - f[ok]) + X[a[ok] + 1] * f[ok]; v = np.hanning(len(k)); j = int(round(t * S_)) + k; q = (j >= 0) & (j < n); y[j[q]] += (g * v)[q]; w[j[q]] += v[q]; t += 1 / np.interp(t, wt, wf)
    e = np.hanning(int(.02 * S_)); return signal.resample_poly(y / np.maximum(signal.fftconvolve(w, e / e.sum(), 'same'), .3), 1, Q)[:int(T * SR)]
NOTE = {n + str(o): 440 * 2 ** ((i - 9) / 12 + o - 4) for o in range(2, 7) for i, n in enumerate(('C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'))}
one = lambda x: x / np.sqrt((x ** 2).mean() + 1e-14)
def space(sec, lo, hi, pre=.05, a=.3, fall=5.5):
    """a place that answers: a stretch of a recorded storm that dies away"""
    n = int(sec * SR); q = band(T_.load('esc:5-117773-A', a, 4.6)[:n], lo, hi); q = np.pad(q, (0, n - len(q))) * np.exp(-np.arange(n) / n * fall); p = int(pre * SR); q[:p] = 0; q[p:p + int(.03 * SR)] *= np.linspace(0, 1, int(.03 * SR)); return q / np.sqrt((q ** 2).sum())
def rolled(x, q, db, round_=False):
    """x and, db under it, what the place gives back. For a round in a circle"""
    if round_: Q = np.zeros(len(x)); [Q.__setitem__(slice(0, len(z)), Q[:len(z)] + z) for z in (q[i:i + len(x)] for i in range(0, len(q), len(x)))]; return x + one(np.fft.irfft(np.fft.rfft(x) * np.fft.rfft(Q), len(x))) * np.sqrt((x ** 2).mean()) * G(db)
    n = len(x) + len(q); w = signal.fftconvolve(x, q)[:n - 1]; y = np.pad(x, (0, len(w) - len(x))); return y + w * G(db) * np.sqrt((x ** 2).mean() / ((w[:len(x)] ** 2).mean() + 1e-14))
def circle(L, parts):
    """a round that has no seam: what reaches over its end lies on its beginning"""
    y = np.zeros(int(L * SR)); [np.add.at(y, (int(t * SR) + np.arange(len(x))) % len(y), x * G(db)) for x, t, db in parts]; return y
def calm_(x, L=-23): x = x * G(L - lufs(x, True)); return T_.cap(x, .8)
def go(L, parts, i=.002, o=.2): return fade(lay(*parts)[:int(L * SR)], i, o)

# ---------- the Siren ----------
SHE = {}
def she():
    """the woman who sings: one long note, and at its end she lets it fall, trembling. Her melody, looked up once"""
    if not SHE: x = T_.load('vox:628801'); SHE.update(x=x, f=track(x, 180, 400))
    T_.load('vox:628801', 0, .1); return SHE['x'], SHE['f'], 258.7
def aah(notes, fall, stretch=1., a=0., slide=.09):
    """she sings: notes (name, seconds) on her long note, one sliding into the next, then her own fall, from the height `fall`. Her drift and her tremble stay as they are"""
    x, f, C = she(); T1 = sum(d for _, d in notes); T = T1 + 1.19 * stretch; P = [(0, NOTE[notes[0][0]] / C)]; t = 0
    for (n0, d), (n1, _) in zip(notes, notes[1:] + [(fall, 0)]): t += d; P += [(t, NOTE[n0] / C), (t + slide, NOTE[n1] / C)]
    P.append((max(T, t + slide + .01), NOTE[fall] / C)); take = [(0, a), (T1, 1.86), (T, 3.05)]; u = np.arange(0, T, .004); w = np.interp(np.interp(u, *zip(*take)), *zip(*f)) * np.interp(u, *zip(*P)); y = one(band(relay(x, f, [(float(p), float(q)) for p, q in zip(u, w)], take), 190)); return y * np.interp(np.arange(len(y)) / SR, (0, .08, .35, T * .45, T - .45, T), (0, .6, .85, 1, .75, 0)), T
inhale = lambda a=.12, d=.68: one(fade(band(quiet(T_.load('vox:65621', a, d), 10), 350, 7000), .18, .15))
def song():
    """the song, a round of sixteen seconds: one woman without words, four slow phrases that fall, a breath before each. Close: she herself. And far at the same time: the same phrases over a second later, dull, rolled out over the water.
    How: a trained soprano on one long note was heard by a machine that names sounds as a theremin; this woman, who lets her note fall at the end by herself, as humming, a lullaby, singing"""
    N = []
    for (nt, fl, st), t in zip((((('E4', .95), ('G4', .75), ('E4', .55)), 'E4', 1.1), ((('A4', 1.15), ('G4', .6)), 'G4', 1.12), ((('F4', .9), ('E4', .8)), 'E4', 1.15), ((('D4', .95), ('E4', .95)), 'D4', 1.2)), (.8, 4.95, 8.75, 12.55)): N += [(aah(list(nt), fl, st)[0], t, 0), (inhale(), t - .72, -17)]
    near = circle(16.6, N); r = np.sqrt((near ** 2).mean()); far = np.roll(band(near, 250, 1700), int(1.3 * SR)); far = rolled(far, space(3.6, 220, 2200, .1, .9, 4.6), 20, True); return dict(x=calm_(rolled(near, space(2.4, 200, 4500, .04), -9, True) + one(far) * r * G(-8)), hz=16000, kb=56, at='point', lufs=-22, near=12, far=200, fade=.5)
ROUNDS['siren_song'] = ('siren', song)
@of('siren')
def calls():
    """her call: the beginning of the song, short"""
    C = [aah([('E4', .32), ('A4', .5)], 'A4', .95, .9)[0], aah([('A4', .7)], 'G4', 1.02, .9)[0], aah([('C4', .28), ('G4', .52)], 'G4', 1., .9)[0]]
    put('siren', 'siren_call', [fade(rolled(x, space(1.2, 220, 4000, .05), -9), .01, .5) for x in C], (-16, 10, 300, .01)); put('siren', 'siren_call_far', [fade(rolled(band(x, 230, 2300), space(2., 240, 2000, .09, .9), -3), .02, .7) for x in C], (-17, 20, 500, .01))
SOP = {}
def note(f, t0, T, deep=1.4, low=1.):
    """the soprano, eleven seconds on one note with a natural tremble: a piece of it at the height f. low: how far below it she begins and slides up"""
    if not SOP: x = T_.load('vox:315942'); h = np.array(follow(x, ((.05, 803), (11.4, 803)), reach=.12)); SOP.update(x=x, f=h, m=np.convolve(np.pad(h[:, 1], 40, mode='edge'), np.ones(81) / 81, 'valid'))
    T_.load('vox:315942', 0, .1); h = SOP['f']; u = np.arange(0, T, .004); w = f * np.interp(u, (0, .20, .30), (low, 1 - (1 - low) * .07, 1)) * (1 + (np.interp(t0 + u, h[:, 0], h[:, 1] / SOP['m']) - 1) * deep * np.clip(u / .6, .2, 1)); return one(relay(SOP['x'], [(float(a), float(b)) for a, b in h], [(float(a), float(b)) for a, b in zip(u, w)], [(0, t0), (T, t0 + T)]))
rub = lambda f, a, d, i=.1, o=.1: one(swell(cut('pi:ambi_glass_rub', a, min(d * f / 738, 3.1 - a), f / 738, 300, None), i, o))
@of('siren')
def highs():
    """the high note: a breath drawn in, then a soprano (twice, a hair apart) higher than she sang, and the rim of a wine glass at the same height and one octave over it; it swells and breaks off, the glass goes on. And panes that ring just before they burst: the glass, and small glass that is struck, turned round, so that it grows toward the blow"""
    tk = [K('impact/impactGlass_light_00%d' % n, r=1.7, lo=2000, d=.04, o=.03) for n in range(5)]
    def high(f, t0, a): sw = lambda x: x * np.interp(np.arange(len(x)) / SR, (0, .08, .8, 1.36, 1.40), (0, .35, .8, 1.1, 0)); y = lay((.02, inhale(.2, .5)[:int(.31 * SR)] * .25, 0), (.33, sw(note(f, t0, 1.42, 1.4, .6)), 0), (.33, sw(note(f * 1.004, t0 + 4, 1.42, 1.4, .6)), -7), (.42, rub(f, a, 1.7, .9, .35), -10), (.45, rub(f * 2, a, 1.5, .8, .4), -16)); return fade(rolled(y, space(.9, 500, 6000, .03), -13), .01, .5)[:int(2.45 * SR)]
    put('siren', 'high_note', [high(NOTE['C#6'], .6, .1), high(NOTE['C6'], 5.2, .5)], (-13, 5, 320, .005), True)
    def pane(f, a, g, r, seed): q = np.random.default_rng(seed); b = fade(rev(K('impact/impactGlass_' + g, r=r, lo=700, d=.5, o=.2))[-int(.45 * SR):], .05, .012); return go(.52, [(0, rub(f, a, .5, .40, .03), -6), (.50 - len(b) / SR, b, 0)] + [(float(s), tk[int(q.integers(5))], -22 - 6 * float(q.uniform())) for s in np.sort(q.uniform(.1, .47, 5))], .02, .03)
    put('siren', 'glass_ring', [pane(2080, .3, 'medium_002', 1.1, 3), pane(2790, .6, 'heavy_001', 1.1, 2), pane(2080, .9, 'medium_000', .8, 4)], (-22, 3, 80, .06), True)
SL = lambda n, r=.8, d=1., o=.25, lo=80, hi=9000: O('40-cc0-water-splash-slime-sfx/' + n, r=r, lo=lo, hi=hi, d=d, o=o); EZ = lambda n, r=.9, lo=120, hi=10000, d=.9, o=.3: O('6-short-water-splashes/water_splash-0%d' % n, r=r, lo=lo, hi=hi, d=d, o=o)
@of('siren')
def tails():
    """one stroke of a heavy wet tail: it slaps down, water under it, and slides. And how she comes down after a leap"""
    sl = {g: scales(g) for g in ('asphalt', 'grass')}; blow = lambda h, r=.8: O(HT % h, r=r, lo=45, hi=700, o=.14)
    for g, w, life in (('asphalt', 'road', (-25, 2, 70, .05)), ('grass', 'grass', (-27, 2, 55, .05))):
        W, U = sl[g]; put('siren', 'tail_' + w, [go(.56, ((0, SL(k, r), 0), (0, blow((20, 14, 32, 6)[n]), -5), (.10, swell(W[(n * 2 + 1) % len(W)][:int(.42 * SR)], .10, .2), -11), (.12, swell(U[(n * 3) % len(U)][:int(.4 * SR)], .08, .2), -14 if g == 'asphalt' else -6)), .002, .2) for n, (k, r) in enumerate((('splash_02', .9), ('splash_11', .9), ('splash_02', 1.02), ('slime_03', .85)))], life)
    put('siren', 'tail_splash', [go(.95, ((0, SL(a, .62, 1.3, .4, 50), 0), (0, blow(h, .7), -4), (0, boom(n, .8, 140, .4), -7), (.03, SL(b, .68), -3), (.18, SL('splash_12', 1.2), -10)), .001, .35) for n, (a, b, h) in enumerate((('splash_02', 'splash_13', 20), ('splash_04', 'splash_14', 14), ('splash_02', 'splash_07', 31)))], (-17, 3, 130, .05))
@of('siren')
def seas():
    """the sea comes into the street: a wave draws back over pebbles, then one rolls up and breaks. Rocks that break up through the road, water that runs off them. A ship far away in the fog: a steam whistle, slowed to a quarter"""
    B_ = 'beach-ocean-waves/wave_0%d_cc0-18363__jasinski__alkaibeach'; Wv = lambda n, r=1., lo=60, hi=9000: raw('oga:' + B_ % n, .02, None, r, lo, hi); peb = hits('esc:4-117627-A', .10, 9, gap=.1, up=5, under=-18, r=1., lo=600, dn=8, o=.04); q = np.random.default_rng(4); L = 4.1; t = lambda x, *p: x * np.interp(np.arange(len(x)) / SR, *zip(*p))
    back = t(Wv(2, .92, 200), (0, .2), (.5, 1), (1.4, .5), (2.2, 0)); up = lay((0, t(Wv(1, .8, 50), (0, .1), (1.6, 1), (2.6, .8), (4., 0)), 0), (.4, t(Wv(4, .7, 45, 6000), (0, .2), (1.2, 1), (3., .4), (4., 0)), 1), (.9, EZ(5, .5, 60, 5000, 2.), -4), (1.15, EZ(2, .62, 80, 7000, 1.6), -6), (.2, fade(cut('esc:4-161519-A', 1.4, 1.6, .8, 32, 200, 0, .4, .9), .4, .9), -6))
    put('siren', 'sea_in', [go(L, [(0, one(back), -4), (1.25, one(up), 2)] + [(.25 + 1.5 * float(u), peb[int(q.integers(len(peb)))], -16 - 8 * float(q.uniform())) for u in np.sort(q.uniform(0, 1, 46))], .25, .9)], (-15, 7, 260, 0), True)
    W = rubble_(); run = lambda n: fade(raw('oga:water-waves/wave_0%d_cc0-11505__transitking__wavesound' % (2, 4, 2)[n], (.3, .2, 1.2)[n], 1.3, 1., 300, 9000), .1, .6)
    put('siren', 'rock_up', [go(1.45, ((0, low_crack(n, (.66, .6, .7)[n]), 0), (0, boom(n + 1, .7, 140, .6), -1), (.02, grit(.62, 30, 70 + n, W, (-12, 0), (.62, 1.), lambda u: u ** .9), -1), (.12, O(BFH + 'rock_falling_0%d' % (3, 6, 8)[n], r=.75, lo=70), -3), (.42, low_crack(n + 1, .74), -5), (.30, run(n), -5), (.55, EZ(n + 1, .8, 200), -9)), .002, .5) for n in range(3)], (-13, 5, 260, .04))
    def horn(r): x = one(cut('oga:steam-whistle/steam_whistle', .08, min(2.2, 2.7 * r + .1), r, 45, 1100, 0, .25, .5))[:int(2.7 * SR)]; return fade(rolled(lay((0, x, 0), (0, band(one(speed(np.concatenate([x, x]), .5)[:len(x)]), 40, 400), -14)), space(1.6, 60, 1100, .12, .9), -6), .3, 1.)[:int(3.7 * SR)]
    put('siren', 'fog_horn', [horn(.22), horn(.26)], (-26, 60, 900, 0), True)
@of('siren')
def dreams():
    """somebody who walks in his sleep: a soft sigh"""
    N = 'oga:voice-clip-packs-for-visual-novels-and-rpgs/'; f = lambda x: fade(band(quiet(x, 8), 110, 6500), .03, .3); put('siren', 'dream', [f(T_.load(N + 'sigh1')), f(speed(T_.load(N + 'sigh2'), .96)), f(speed(T_.load('vox:850703'), .93)), f(speed(T_.load('vox:65619'), .88)[:int(1.1 * SR)])], (-31, 1.4, 30, .03), who=['w1', 'w1', 'm1', 'm2'])
def swell_sea():
    """the sea in the street, a round: small waves on a stony bank, the swell under them, and very far away a bell that hangs on a buoy and strikes when it likes"""
    L = 13.2; a = raw('oga:sea-and-river-wave-sounds/VistulaShort_0', 118, L + 2.5, .9, 90, 7000); x = ring(even(a, 3., .5), 2., -26)[:int(L * SR)]; L = len(x) / SR; sw = np.zeros(len(x)); BW = 'oga:beach-ocean-waves/wave_0%d_cc0-18363__jasinski__alkaibeach'; q = np.random.default_rng(2)
    S_ = circle(L, [(swell(one(raw(BW % n, .02, None, r, 50, 5000)), 1.2, 1.6), t, db) for n, r, t, db in ((1, .7, .2, 0), (4, .62, 4.4, -1), (3, .5, 8.3, 0), (2, .66, 11.4, -4))]); bell = [dark(one(K('impact/impactBell_heavy_00%d' % n, r=r, lo=250, hi=2400, d=2.2, o=1.4)), ((0, 2200), (1.5, 700))) for n, r in ((1, .52), (3, .5), (1, .515))]
    b = circle(L, [(bell[i % 3], t, -float(q.uniform(0, 6))) for i, t in enumerate((1.1, 1.75, 5.2, 7.9, 8.4, 11.6))]); b = rolled(b, space(1.8, 250, 1500, .1, .9), 0, True); return dict(x=calm_(one(x) + one(S_) * G(-1) + one(b) * G(-15)), hz=22050, kb=56, at='point', lufs=-26, near=6, far=140, fade=.8)
ROUNDS['sea'] = ('siren', swell_sea)
FIRST['siren'] = 'tail_splash'; AWAY['siren'] = dict(siren_call=['siren_call_far', 45])

# ---------- the Jersey Devil ----------
WHIN = 'oga:baby-animals-sounds-pack/Whinny'
neigh = lambda r, a=.18, lo=300: one(band(speed(T_.load(WHIN)[int(a * SR):], r), lo))
bray_ = lambda r, k=1, lo=180: one(cut('oga:donkey-bray/donkey_bray_-_starninjas_0', (.2, .66)[k], (.32, .66)[k], r, lo, 9000, 6, .02, .15))
croak = lambda n, r: one(cut('oga:evil-screech-1/evil_screech_1', (.4, 1.93, 3.85, 5.67)[n], (.85, 1.05, .95, .95)[n], r, 120, 10000, 0, .02, .2))
@of('jersey')
def shrieks():
    """the scream that bursts windows: a horse that whinnies, a cat in a fight and a woman's scream at once, bats on top: a machine that names sounds hears a horse and a scream in it, and no person. The call: the same horse, larger, with a donkey and a hoarse throat under it. The snort: a pig, a little slowed, and breath"""
    cat = lambda r: one(cut('esc:3-146972-A', .62, 1.4, r, 250, 11000, 6, .02, .2)); she_ = lambda r: one(band(speed(T_.load('oga:sound-effects-pack/SCREAM'), r), 300))[:int(1.5 * SR)]; bat = lambda n: one(band(T_.load('oga:bat-screeches/bat_0%d' % n)[:int(1.3 * SR)], 1800))
    X = [go(1.55, ((0, neigh(w), 0), (0, cat(c), cd), (0, she_(1.), od), (.05, bat(1 + n % 3), -20)), .012, .35) for n, (w, c, cd, od) in enumerate(((1.2, .95, -6, -40), (1.35, .95, -6, -10), (1.35, 1.1, -3, -10), (1.05, 1.1, -3, -40)))]
    put('jersey', 'shriek', X, (-13, 7, 420, .03)); put('jersey', 'shriek_far', [fade(hall(band(x, 200, 3200), 1., -13, 300, 2600), .012, .5) for x in X], (-14, 20, 700, .03))
    C = [go(2.1, ((0, neigh(r, .12, 140), 0), (.05, croak(k, .62), kd), (.85, bray_(.62), dd), (.0, cow('1-202111-A', .6, 1.2, .8, 900), cw)), .02, .5) for r, k, kd, dd, cw in ((.78, 1, -7, -40, -40), (.62, 1, -40, -3, -9), (.70, 2, -12, -40, -40))]
    put('jersey', 'jersey_call', C, (-16, 9, 380, .02)); put('jersey', 'jersey_call_far', [fade(hall(band(x, 160, 2600), 1.1, -12, 260, 2200), .02, .6) for x in C], (-16, 20, 600, .02))
    pig = lambda k, a, d, r: dark(cut('esc:' + k, a, d, r, 90, 6500, 6, .01, .15), ((0, 6500), (.25, 4000), (.6, 1500))); put('jersey', 'jersey_snort', [go(.66, ((0, pig(*p), 0), (.01, blow_(b, q), -6), (.02, neigh(1.05, 1.05)[:int(.4 * SR)], -11)), .006, .2) for p, b, q in ((('1-260640-A', 1.5, .5, .84), 4, 1.5), (('1-260640-C', 1.2, .5, .88), 1, 1.45), (('1-260640-C', .6, .45, .8), 0, 1.6))], (-24, 1.8, 70, .05))
@of('jersey')
def clops():
    """small hard hooves: a horse's, a little quicker than it was, wood, and what lies under them. On a roof the attic answers. And one that leaves fire behind"""
    H = hooves(); h = lambda k, n, r=1.: speed(H[k][n % len(H[k])], r); P = lambda *x, L=.32: go(L, x, .002, .12); kn = lambda n, r=1.45: h('wood', n * 3, r)
    put('jersey', 'clop_asphalt', [P((0, h('horse', n * 2, 1.25 - .03 * n), 0), (0, kn(n), -9), (0, h('earth', n, 1.3), -9)) for n in range(6)], (-25, 2, 100, .05)); put('jersey', 'clop_grass', [P((0, h('earth', n, 1.35), 0), (0, band(h('horse', n * 2 + 1, 1.2), 70, 2400), -1), (.004, h('sand', n, 1.5), -15), (.004, O('20-rustles-dry-leaves/rustle%02d' % (2, 9, 13, 17, 19, 6)[n], d=.25, r=.95, lo=350, hi=7000, i=.005, o=.15), -11)) for n in range(6)], (-29, 2, 60, .05))
    put('jersey', 'clop_gravel', [P((0, h('gravel', n, 1.3), 0), (0, h('horse', n * 2, 1.2), -2), (.03, h('pebble', n, 1.2), -10)) for n in range(6)], (-26, 2, 90, .05)); roof = lambda n: O(MW + ('wood_hit_08', 'wood_hit_09', 'wood_hit_04', 'wood_misc_06', 'wood_hammer_01', 'wood_hit_04')[n % 6], r=.92, lo=90, hi=2400, d=.25, o=.12); sh = lambda n: P((0, h('horse', n * 2 + 1, 1.22), 0), (0, h('sand', n, 1.45), -12), (0, roof(n), -7), (.002, kn(n + 2, 1.3), -9))
    put('jersey', 'clop_shingle', [sh(n) for n in range(6)], (-22, 2.5, 130, .05)); sz = lambda n: one(cut('oga:catching-fire/flame_0', .03 * n, .3, .9, 500, 9000, 0, .02, .2))
    put('jersey', 'clop_fire', [P((0, sh(n), 0), (.012, sz(n), -7), (.03, one(cut('esc:4-181563-A', .5 + .7 * n, .35, 1.1, 700, 11000, 0, .01, .2)), -6), L=.46) for n in range(4)], (-20, 2.5, 130, .05)); SHELF['sh'] = [sh(n) for n in range(6)]
SHELF = {}
def gallop():
    """over the roofs at a gallop, a round: three beats and a leap, shingles that come loose, the empty attic under them. Closed in a circle"""
    if 'sh' not in SHELF: clops()
    q = np.random.default_rng(12); st, N = .47, 10; L = st * N; E_ = []; W = [O(BFH + 'rock_falling_0%d' % n, r=1.3, lo=900, d=.35, o=.15) for n in (3, 4, 7)] + [speed(x, 1.5) for x in hooves()['sand']]
    for i in range(N):
        for t, g in ((0, -4), (.115, -2), (.235, 0)): E_.append((speed(SHELF['sh'][int(q.integers(6))], float(q.uniform(.93, 1.07))), i * st + t + float(q.uniform(-.008, .008)), g - float(q.uniform(0, 1.5))))
        E_.append((one(boom(i, 1.05, 180, .25)), i * st + .235, -14)); E_.append((one(W[int(q.integers(len(W)))]), i * st + .26 + float(q.uniform(0, .1)), -14 - 5 * float(q.uniform())))
        if i % 2 == 0: E_.append((one(blow_(int(q.integers(5)), 1.6, .12)), i * st + .02, -15))
    return dict(x=calm_(circle(L, [(one(x) if False else norm(x), t, g) for x, t, g in E_]), -24), hz=22050, kb=56, at='point', lufs=-20, near=3, far=150, fade=.12)
ROUNDS['gallop_roof'] = ('jersey', gallop)
@of('jersey')
def snaps():
    """its wings: short, hard, a skin that is pulled tight: large wings, quickened, a leather that drops, cloth, a cat that shakes its ears"""
    fl = hits('oga:large-wings-flap/wings_flap_large', .5, 3, gap=.4, up=6, under=-14, lo=70, o=.1); lt = lambda n, r: S(('ken:rpg/dropLeather', 'bb:Organic Wooshes/Thunk 2', 'bb:Organic Wooshes/Thunk 1')[n % 3], r=r, lo=70, hi=3800, i=.01, o=.12, th=-34, tail=-40); cl = lambda n, r: cut('oga:202-more-sound-effects/Cloth_0%d' % (2 + n % 2), .1 + .13 * n, .3, r, 150, 8000, 0, .02, .12); air = lambda a, r: dark(wave(cut('esc:5-117773-A', a, .32 * r, r, 220, 8000, 0, .01, .1), ((0, .1), (.07, 1), (.16, .4), (.32, 0))), ((0, 1500), (.07, 6500), (.3, 900))); ear = lambda r: one(band(speed(T_.load('oga:cat-flapping-ears-sound/cat flap ears')[int(.06 * SR):int(.30 * SR)], r), 200, 7000))
    put('jersey', 'wing_snap', [go(.36, ((0, one(peak(swell(speed(fl[n % len(fl)], r), .03, .1), .075)), 0), (.02, one(cl(n, 1.)), -4), (.03, fade(ear(.7 + .02 * n), .005, .1), -13), (.035, one(lt(n, q)), -5), (.0, one(air(.4 + .4 * n, 1.5)), -3)), .012, .12) for n, (r, q) in enumerate(((1.2, .9), (1.35, 1.), (1.28, .85), (1.4, .95), (1.15, 1.05), (1.38, .9), (1.3, 1.), (1.24, .8)))], (-20, 2.2, 90, .06), wide=True)
@of('jersey')
def flues():
    """down one chimney: hooves and claws on brick, the air goes in after it, soot. Inside: a hollow rumble that runs through the house. And out of another: soot and bricks burst up, a wing opens, it rains crumbs. The hollow is a short stretch of a storm: whatever goes through the chimney is rolled through that"""
    tube = space(.42, 80, 900, .002, .5, 4.); hol = lambda x, db=4: one(rolled(x, tube, db)); W = rubble_(); sc = lambda n, a, d, r=1.: one(cut('oga:scrapes/scrape-%d' % n, a, d, r, 260, 8000, 0, .01, .12)); st = lambda a, L, r=1.2: one(cut('esc:5-117773-A', a, L * r, r, 140, 6000, 0, .02, .1)); soot = lambda L, n, seed, u=1.: band(grit(L, n, seed, W, (-14, -2), (1.1, 1.6), lambda v: v ** u), 700); H = hooves(); hk = lambda n: speed(H['horse'][n], 1.1); br = [O(BFH + 'brick_%s' % k, r=.95, lo=140) if False else O(BFH + 'rock_hit_01', r=r, lo=150, hi=7000, o=.15) for k, r in (('a', .95), ('b', 1.15), ('c', 1.3))]
    put('jersey', 'chimney_in', [go(.92, ((0, hk(n), -4), (.06, hk(n + 3), -6), (.05, sc(1 + n, .1, .34, 1.1), -4), (.16, sc(4 + n, .15, .3, 1.2), -7), (.02, hol(dark(wave(st(.4 + n, .75), ((0, .1), (.32, 1), (.55, .6), (.75, 0))), ((0, 5000), (.3, 2600), (.7, 400)))), 0), (.1, soot(.6, 16, n), -8), (.62, O(HT % (7, 21, 27)[n], r=.8, lo=45, hi=320, o=.16), -3)), .004, .25) for n in range(3)], (-19, 3, 120, .05))
    put('jersey', 'chimney_run', [go(1.35, ((0, hol(band(wave(st(1. + n, 1.3, .9), ((0, 0), (.3, 1), (.9, .8), (1.3, 0))), 60, 1100)), 0), *[(t, hol(band(hk(m), 60, 1300)), g) for t, m, g in ((.12, 1, -5), (.34, 4, -4), (.52, 2, -7), (.78, 5, -5), (1.0, 3, -9))], (.2, hol(band(sc(2 + n, .1, .5, .8), 80, 1200)), -6), (.3, soot(.8, 12, 20 + n), -17)), .06, .4) for n in range(2)], (-22, 4, 90, .05), True)
    put('jersey', 'chimney_out', [go(1.25, ((0, one(boom(n + 2, .95, 200, .5)), -3), (0, one(dark(wave(st(2.2 + .6 * n, .8, 1.4), ((0, .3), (.05, 1), (.25, .5), (.8, 0))), ((0, 1200), (.05, 7000), (.5, 1500)))), -1), (.01, br[n], -3), (.09, br[(n + 1) % 3], -7), (.17, br[(n + 2) % 3], -11), (.02, soot(1.1, 34, 40 + n, 1.5), -5), (.12, SHELF_wing(n), -4)), .002, .4) for n in range(3)], (-15, 4, 200, .05))
def SHELF_wing(n): fl = hits('oga:large-wings-flap/wings_flap_large', .5, 3, gap=.4, up=6, under=-14, lo=70, o=.1); return one(speed(fl[n % len(fl)], 1.1))
@of('jersey')
def fires():
    """shingles that catch fire: the flame jumps up with the air that it draws, then it cracks"""
    fl = lambda r, lo=120, hi=10000: one(cut('oga:catching-fire/flame_0', .0, .44, r, lo, hi, 0, .02, .5)); cr = lambda k, a, d, r=1.: one(cut('esc:' + k, a, d, r, 300, 12000, 0, .02, .3)); st = lambda a: one(wave(cut('esc:5-117773-A', a, .8, .9, 160, 2600, 0, .02, .3), ((0, 0), (.17, 1), (.42, .35), (.85, 0))))
    put('jersey', 'fire_catch', [go(1.45, ((.0, st(1 + n), -5), (.04, fl(b), -4), (.05, one(wave(cut('esc:4-181563-A', .4 + n, 1.35, .9, 120, 12000, 0, .02, .3), ((0, 0), (.16, 1), (.5, .8), (1.5, .5)))), 0), (.25, cr('4-182368-A', 1. + n, 1.1, .8), -10)), .01, .5) for n, b in enumerate((.42, .36, .5))], (-18, 3.5, 150, .05))
def roof():
    """a burning roof, a round: a fire, slowed, twice, its roar, wood that cracks"""
    L = 9.6; f = lambda k, a, r: one(ring(even(raw(k, a, None, r, 60, 11000), 2., .5), 1.2)); w = [O(MW + 'wood_cracking_0%d' % n, r=.85, lo=150, hi=9000) for n in (1, 2, 3, 4)]; q = np.random.default_rng(3)
    def long(x): n = int(L * SR); return np.tile(x, int(np.ceil(n / len(x))) + 1)[:n + int(1.2 * SR)]
    a = long(f('esc:4-181563-A', .1, .74)); b = long(f('esc:4-181563-A', 1.3, .95)); c = long(f('oga:fireplace-sound-loop/fire', 0, .8)); d = band(long(f('esc:5-117773-A', .1, .6)), 50, 380); m = min(map(len, (a, b, c, d))); y = one(a[:m]) + one(b[:m]) * G(-5) + one(c[:m]) * G(-7) + one(d[:m]) * G(-9); y = ring(y, 1.1, -26); return dict(x=calm_(y + circle((len(y) + .5) / SR, [(one(w[int(q.integers(4))]), float(t), -13 - 7 * float(q.uniform())) for t in np.sort(q.uniform(0, L - 1, 9))])[:len(y)]), hz=24000, kb=64, at='point', lufs=-19, near=5, far=200, fade=.9)
ROUNDS['roof_fire'] = ('jersey', roof)
FIRST['jersey'] = 'clop_asphalt'; AWAY['jersey'] = dict(shriek=['shriek_far', 45], jersey_call=['jersey_call_far', 45])

# ---------- Circe ----------
PIG = lambda k, a, d, r=1., lo=160, hi=11000, i=.012, o=.1: one(cut('esc:' + k, a, d, r, lo, hi, 5, i, o))
GRUNTS = (('3-257858-A', .22, .27), ('3-257858-A', .74, .30), ('3-257858-A', 2.76, .30), ('3-257858-A', 3.47, .30), ('3-257858-A', 4.46, .30), ('1-260640-A', 4.55, .22)); SQUEALS = (('4-132383-A', 2.21, .80), ('1-260640-B', 1.04, .72), ('1-260640-B', 3.64, .62), ('4-132383-A', 3.12, .80), ('1-260640-A', 2.60, .52))
pfft = lambda a, L=.42: one(dark(wave(cut('esc:5-117773-A', a, L, 1., 200, 6000, 0, .01, .1), ((0, 0), (.05, 1), (.14, .55), (L, 0))), ((0, 5000), (.12, 2600), (L, 700))))
def tatter(H, n, r=1.75, soft=0): h = lambda k, m, q: speed(H[k][m % len(H[k])], q); return go(.40, [(t, h('horse', n * 4 + i, r * (1 + .04 * i)), g) for i, (t, g) in enumerate(((0, 0), (.055, -3), (.165, -1), (.225, -4)))] + ([(t, band(h('earth', n + i, 1.6), 80, 1400), -4) for i, t in enumerate((0, .06, .165, .23))] if soft else [(t, h('wood', n * 3 + i, 2.), -13) for i, t in enumerate((0, .055, .165, .225))]), .002, .1)
@of('circe')
def pigs_():
    """pigs: running and frightened, snuffling, held up and protesting. Their small hooves"""
    put('circe', 'pig_squeal', [bend_up(PIG(k, a, d), u) for (k, a, d), u in zip(SQUEALS, ((1.05, 1.2), (1.05, 1.2), (1.1, 1.25), (1.12, 1.02), (1.05, 1.25)))], (-20, 3, 170, .06)); put('circe', 'pig_grunt', [PIG(k, a, d, r, 90) for (k, a, d), r in zip(GRUNTS, (1.05, 1.12, 1., 1.08, 1.15, 1.1))], (-27, 2, 60, .06))
    held = lambda parts: go(1.45, parts, .01, .15); q = lambda n, r=1.: PIG(*SQUEALS[n], r); g = lambda n, r=1.: PIG(*GRUNTS[n], r, 90)
    put('circe', 'pig_held', [held(((0, bend_up(PIG('1-260640-A', .15, 1.15, 1.02), (1., 1.15)), 0), (.98, g(1), -3))), held(((0, g(2), -4), (.24, bend_up(PIG('1-260640-A', .7, .62), (1.05, 1.25)), 0), (.80, bend_up(PIG('1-260640-A', 3.42, .5), (1.1, 1.)), -1))), held(((0, q(2, 1.1), -2), (.42, bend_up(PIG('1-260640-A', .9, .9), (1.2, 1.)), 0)))], (-19, 3, 150, .04))
    H = hooves(); put('circe', 'trot_road', [tatter(H, n) for n in range(4)], (-28, 1.6, 70, .06)); put('circe', 'trot_grass', [tatter(H, n + 4, 1.6, 1) for n in range(4)], (-32, 1.6, 45, .06))
def bend_up(x, u): n = len(x) / SR; return one(fade(bend(x, ((0, u[0]), (n / u[0] * .6, (u[0] + u[1]) / 2), (n / min(u), u[1]))), .012, .08))
def herd():
    """twenty pigs at a run, a round: hooves, grunts, now and then a squeal, the ground under them"""
    H = hooves(); L = 9.6; q = np.random.default_rng(21); u = lambda a, b: float(q.uniform(a, b)); T = [tatter(H, n, 1.6 + .05 * n, n % 2) for n in range(10)]; P = []
    for k in range(20):
        st = u(.34, .46); m = int(round(L / st)); st = L / m; off = u(0, st); g = u(-15, -5)
        for i in range(m): P.append((norm(speed(T[int(q.integers(10))], u(.9, 1.1))), off + i * st + u(-.02, .02), g - u(0, 2)))
    for t in np.arange(.1, L, .34): k = GRUNTS[int(q.integers(6))]; P.append((norm(PIG(*k, u(.95, 1.25), 100)), float(t) + u(0, .25), 1 - u(0, 8)))
    for t in np.arange(.4, L, .8): k = SQUEALS[int(q.integers(5))]; P.append((norm(bend_up(PIG(*k), (u(.95, 1.2), u(.95, 1.25)))), float(t) + u(0, .5), 1 - u(0, 5)))
    y = circle(L, P); r = one(band(ring(raw('esc:5-156999-C', .4, 4.4, .7), .8), 35, 160)); r = np.tile(r, 6)[:len(y)]; w = int(.5 * SR); r[:w] *= np.linspace(0, 1, w); r[-w:] *= np.linspace(1, 0, w); return dict(x=calm_(y + r * np.sqrt((y ** 2).mean()) * G(-15), -22), hz=22050, kb=64, at='point', lufs=-20, near=6, far=180, fade=.4)
ROUNDS['pigs'] = ('circe', herd)
vs = lambda n, a=0, d=None, r=1., lo=60, hi=None, i=.002, o=.2: one(cut('vs:' + n + '_Sum', a, d, r, lo, hi, 0, i, o)) if d else one(fade(band(speed(T_.load('vs:' + n + '_Sum'), r), lo, hi), i, o))
@of('circe')
def spells():
    """the tap: a dry knock, and a bell tree that a hand has only just touched. A person who becomes a pig: a soft puff, clothes that fall, a pig that is surprised; and back again: the puff turned round, and somebody coughs"""
    stick = lambda n: one(K('impact/impactWood_light_00%d' % n, r=1.35, lo=250, d=.1, o=.05)); bt = lambda n, a, d, r=1.: vs('BellTree_Stroke%d_v1' % n, a, d, r, 1500, None, .002, .12)
    put('circe', 'wand', [go(.45, ((0, vs('Claves1_Hit_v%d_rr1' % (n + 1), 0, .12, .8, 300, 7000, .001, .08), -2), (0, stick(n), 0), (.012, bt(1 + n, (.25, .5, .1)[n], .4, 1.1), -15)), .001, .18) for n in range(3)], (-24, 2, 60, .05))
    cloth = lambda n, a, r=.9: one(cut('oga:202-more-sound-effects/Cloth_0%d' % (2 + n % 2), a, .42, r, 180, 7000, 0, .03, .15)); drop = lambda n: S(('ken:rpg/dropLeather', 'bb:Organic Wooshes/Thunk 2', 'bb:Organic Wooshes/Thunk 1')[n % 3], r=.9, lo=70, hi=2600, i=.01, o=.12, th=-34, tail=-40)
    put('circe', 'pig_turn', [go(.95, ((0, pfft(.5 + n), -3), (.02, bt(1 + n % 4, .3, .4, 1.2), -22), (.10, cloth(n, .15 + .25 * n), -10), (.24, drop(n), -12), (.40, bend_up(PIG(*SQUEALS[(1, 2, 0, 4)[n]][:2], .56), ((1.15, 1.4), (1.2, 1.45), (1.15, 1.35), (1.2, 1.5))[n]), 0)), .006, .12) for n in range(4)], (-20, 2.5, 100, .05))
    co = lambda k, a, d, r: one(cut(k, a, d, r, 110, 8000, 6, .01, .12)); put('circe', 'pig_back', [go(.95, ((0, one(rev(pfft(.7 + n))), 0), (.05, bt(1 + n, .3, .35, 1.1), -20), (.12, cloth(n + 1, .2 + .2 * n), -9), (.40, co(*c), -1)), .02, .15) for n, c in enumerate(COUGHS)], (-23, 2, 70, .03), who=[c[0] for c in WHOSE])
COUGHS = (('esc:2-87412-A', .79, .48, 1.), ('esc:3-146873-A', .10, .44, 1.), ('esc:5-208761-A', 1.29, .55, 1.)); WHOSE = (('w1',), ('m1',), ('m2',))
@of('circe')
def cups():
    """the cup: it turns as it flies, it strikes the road and hops, and what was in it runs out and foams. Iron pans and an anvil, a stick that somebody whirls; a can that is opened, for the foam"""
    pan = lambda n, r, d=.7, o=.4: one(cut('oga:33-metal-clang-sounds-cast-iron-pans/cast iron clangs - Marker #%d' % n, .0, d, r, 150, 7500, 0, .001, o)); an = lambda n, r: vs('Anvil_Hit1_v%d' % n, 0, .6, r, 400, 12000, .001, .4); tw = lambda n, a: one(cut('bb:Organic Wooshes/Twirl %d' % n, a, .42, 1.15, 180, 7000, 0, .05, .12))
    put('circe', 'cup_throw', [go(.44, ((0, tw(n + 1, .4), 0), (.05, fade(rev(an(1, 1.5)[:int(.32 * SR)]), .15, .06), -16)), .02, .1) for n in range(2)], (-25, 2, 60, .05))
    def land(n): r = (1.1, .9, .72)[n]; m = (16, 7, 15)[n]; t, P = 0., [(0, O(HT % (21, 27, 7)[n], r=1.1, lo=90, hi=900, d=.2, o=.1), -6)]; [P.append((float(np.interp(i, range(7), (0, .19, .33, .43, .50, .55, .585))), pan(m, r * (1 + .025 * i), .5 if i < 2 else .2, .3), -3.2 * i)) for i in range(7)]; return go(1.15, P + [(0, an(3, 1.2), -16), (.02, SL(('splash_12', 'splash_05', 'splash_13')[n], 1.1, .8, .3), -5), (.35, SL('splash_09', 1.2), -14)], .001, .35)
    put('circe', 'cup_land', [land(n) for n in range(3)], (-16, 3, 160, .05))
    beer = lambda a, d, r: one(wave(cut('esc:5-215634-A', a, d, r, 300, None, 0, .02, .5), ((0, 1), (d / r * .4, .55), (d / r, .1)))); can = one(cut('esc:2-144031-A', .47, .55, .9, 2500, None, 0, .005, .25)); bub = lambda n: one(cut('oga:boiling-water-loops/cooking_without_cover_01_0', .5 + n, 1.8, 1.25, 700, 12000, 0, .05, .6))
    put('circe', 'wine_fizz', [go(1.9, ((0, SL('splash_12', 1.15, .5, .2), -9), (.03, can, -16 - 5 * n), (.05, beer((.95, 1.5)[n], 2., (1., 1.12)[n]), -6), (.03, dark(bub(n), ((0, 12000), (1.6, 3500))), 0)), .01, .7) for n in range(2)], (-27, 2, 50, .04))
def low_laugh(k, a, d, f, r=1., lo=250, hi=900):
    """a woman who laughs, lower: her own periods, farther apart"""
    x = T_.load(k, max(0, a - .1), d + .2); h = track(x, lo, hi); t = np.arange(.05, d + .14, .01); m = signal.medfilt(np.interp(t, *zip(*h)), 9); have = [(float(p), float(q)) for p, q in zip(t, m)]; T = d; return one(fade(speed(relay(x, have, [(float(p), float(np.interp(p + .1, t, m)) * f) for p in np.arange(0, T, .005)] + [(T, float(m[-1]) * f)], [(0, .1), (T, .1 + T)]), r), .01, .2))
@of('circe')
def hostess():
    """her call: a low laugh, amused. And the last of her powers: a rod struck on the ground, a deep bell, and a rustling that runs away down the street, with small bells in it"""
    L = [go(1.35, ((0, x, 0), (0, one(rolled(x, space(.5, 250, 4000, .02), 6)), -17)), .01, .3) for x in (one(fade(band(speed(quiet(T_.load('esc:1-73123-A', 0, 1.1), 8), .77), 120, 9000), .01, .25)), one(fade(band(speed(quiet(T_.load('esc:1-72695-A', .92, 1.25), 8), .82), 120, 9000), .01, .25)), low_laugh('esc:1-73123-A', 1.4, 1.1, .70, .95))]
    put('circe', 'circe_call', L, (-19, 5, 160, .015)); gong = one(fade(band(speed(T_.load('vs:gongHit_mf'), .62), 45, 2200), .003, 1.2)); q = np.random.default_rng(8); ru = [one(O('20-rustles-dry-leaves/rustle%02d' % n, r=.95, lo=500, hi=11000, d=.5, i=.02, o=.25)) for n in (2, 6, 9, 13, 16, 18)]; away = [(.35 + 2.1 * float(v) ** 1.1, dark(ru[int(q.integers(6))], ((0, 11000 * (1 - .8 * v)), (1, 9000 * (1 - .85 * v)))), -4 - 13 * float(v)) for v in np.linspace(0, 1, 19)]
    put('circe', 'circe_spell', [go(2.75, [(0, K('impact/impactWood_heavy_001', r=.75, lo=70, hi=5000, d=.3, o=.15), 0), (0, boom(2, .75, 150, .7), -1), (0, low_crack(1, .8), -8), (.02, gong, -2), (.12, vs('BellTree_Stroke2_v1', .0, 2., .8, 1200, None, .05, .9), -17)] + away, .001, .7)], (-13, 6, 320, 0), True)
FIRST['circe'] = 'cup_land'

# ---------- the Van Meter Visitor ----------
EM = 'bb:NazdyNate/NazdyNate -'
def buzz(L, r=1., a=1., lo=70, hi=9000): return one(band(speed(T_.load(EM + 'Computer Tower 3', a, L * r + .1), r), lo, hi))[:int(L * SR)]
fry = lambda a, L, r=1.35: one(band(speed(T_.load('oga:boiling-water-loops/cooking_without_cover_01_0', a, L * r + .1), r), 1200, 14000))[:int(L * SR)]
@of('vanmeter')
def lights():
    """the light on its horn: the hum of a computer, as a coil hears it, a relay that strikes, a singing glass; off again: the same, falling, and a hot lamp that ticks. What it touches: a fire, quickened, and gas that escapes"""
    clk = lambda n: one(K('rpg/metal%s' % ('Click', 'Latch')[n], r=.8, lo=200, hi=9000, d=.12, o=.06)); fall = lambda x: bend(x, ((0, 1.), (.10, .9), (.34, .35), (1, .3))); tk = hits('oga:' + FA + 'dice-two-roll-01', .04, 5, gap=.05, up=8, under=-18, r=1.5, lo=2500, o=.03)
    put('vanmeter', 'beam_on', [go(.62, ((0, clk(n), -12), (0, one(cut('oga:electricity-sound-effects-0/spark', 0, .3, .8, 300, 9000, 0, .001, .15)), -11), (.03, buzz(.58, .9, 1 + 3 * n) * np.interp(np.arange(int(.58 * SR)) / SR, (0, .12, .3, .58), (.05, .3, 1, .8)), 0), (.05, rub(1480, .4 + n, .5, .35, .1), -17)), .001, .12) for n in range(2)], (-21, 2.5, 90, .02)); put('vanmeter', 'beam_off', [go(.62, ((0, fade(fall(buzz(.55, .95, 2 + 3 * n)), .004, .3)[:int(.45 * SR)], 0), (.0, clk(1 - n), -14)) + tuple((t, tk[i % len(tk)], -17 - 3 * i) for i, t in enumerate((.20, .29, .43, .55))), .004, .15) for n in range(2)], (-24, 2.5, 70, .02))
    leak = lambda a: one(wave(cut('oga:compressed-gas-leak-sfx/compressed_gas_leak_0', a, 1.14, 1.2, 2500, None, 0, .04, .3), ((0, .1), (.12, 1), (.5, .5), (.95, 0)))); put('vanmeter', 'scorch', [go(1., ((0, one(wave(cut('esc:4-181563-A', .6 + .8 * n, 1.5, 1.5, 1500, None, 0, .02, .35), ((0, .4), (.1, 1), (.6, .7), (1, .3)))), 0), (0, leak(.2 + .15 * n), -10), (.05, buzz(.6, 1.1, 3 + n), -20)), .01, .35) for n in range(4)], (-22, 2.5, 80, .06))
def beam():
    """the light while it burns, a round: the hum, twice, a little apart, so that it beats; something fries in it; a glass that sings very quietly"""
    L = 8.4; x = one(ring(even(raw(EM + 'Computer Tower 3', .6, 9.6, .95, 60, 8000), 1.5, .7), 1.2, -24)); y = one(ring(even(raw(EM + 'Cell Reception 1', 1.5, 12., .97, 60, 8000), 1.5, .7), 1.6, -24)); m = min(len(x), len(y), int(L * SR)); w = int(.35 * SR)
    def shut(v): v = v[:m + w].copy(); v = np.pad(v, (0, max(0, m + w - len(v))), mode='wrap'); k = np.linspace(0, np.pi / 2, w); v[:w] = v[:w] * np.sin(k) + v[m:m + w] * np.cos(k); return v[:m]
    f = shut(one(band(speed(np.tile(T_.load('oga:boiling-water-loops/cooking_without_cover_01_0'), 3), 1.3), 1500, 13000))); g = shut(np.tile(rub(1480, .3, 1.35, .02, .02), 9)[:m + 2 * w]); return dict(x=calm_(shut(x) + shut(y) * G(-6) + one(f) * G(-15) + one(g) * G(-25), -24), hz=24000, kb=56, at='point', lufs=-23, near=3, far=130, fade=.08)
ROUNDS['beam'] = ('vanmeter', beam)
@of('vanmeter')
def stenches():
    """a cloud of stench: gas that escapes, something wet that bubbles up. And people who cough in it, three women and three men"""
    leak = lambda a, L, r: one(cut('oga:compressed-gas-leak-sfx/compressed_gas_leak_0', a, L * r, r, 350, 11000, 0, .08, .5)); mud = lambda n, r: O('25-cc0-mud-sfx/mud_%02d' % n, r=r, lo=70, hi=4500, d=.6, o=.3); sl = lambda n, r=.7: SL('slime_%02d' % n, r, .7, .3, 60, 6000); bu = lambda n, r=.6: SL('bubble_0%d' % n, r, .7, .3, 60, 4000)
    put('vanmeter', 'stench', [go(2., ((0, wave(leak(.1 + .3 * n, 1.8, .9), ((0, .1), (.25, 1), (.8, .6), (1.8, 0))), 0), (.02, sl((16, 3, 16)[n], .6), -3), (.22, mud((5, 8, 18)[n], .6), -4), (.48, bu(1 + n), -6), (.7, sl((3, 16, 6)[n], .75), -9), (1.0, bu(3 - n, .75), -12), (.0, one(speed(T_.load('pi:misc_burp'), .5))[:int(1.2 * SR)], -11)), .02, .6) for n in range(3)], (-20, 3, 110, .05))
    co = lambda k, a, d, r=1.: one(cut('esc:' + k, a, d, r, 110, 8000, 6, .01, .15)); put('vanmeter', 'cough', [co(*c) for c in (('2-87412-A', .22, .98), ('1-63679-A', 2.55, 1.0), ('2-87412-A', .79, 1.05, .93), ('3-146873-A', .10, .82), ('5-208761-A', 1.28, .95), ('3-125418-A', .62, 1.0))], (-24, 1.6, 60, .04), who=['w1', 'w2', 'w3', 'm1', 'm2', 'm3'])
def cloud():
    """the cloud while it stands, a round: slow bubbles, gas, flies"""
    L = 9.; q = np.random.default_rng(6); u = lambda a, b: float(q.uniform(a, b)); P = []
    for t in np.arange(0, L, .42): n = int(q.integers(4)); P.append(((SL('bubble_0%d' % (1 + n % 3), u(.5, .8), .7, .3, 60, 3500) if n < 3 else SL('slime_16', u(.5, .7), .7, .3, 60, 3500)), float(t) + u(0, .3), -4 - u(0, 10)))
    y = one(circle(L, [(one(x), t, g) for x, t, g in P])); n = len(y); w = int(.8 * SR)
    def shut(v): v = np.tile(v, int(np.ceil((n + w) / len(v))) + 1)[:n + w].copy(); k = np.linspace(0, np.pi / 2, w); v[:w] = v[:w] * np.sin(k) + v[n:n + w] * np.cos(k); return one(v[:n])
    gas = shut(ring(even(raw('oga:compressed-gas-leak-sfx/compressed_gas_leak_0', .3, 2., .75, 300, 6000), .6, .9), .5)); fly = shut(ring(raw('esc:' + FLY, .1, 4.6, .92, 150, 7000), .6)); return dict(x=calm_(y + gas * G(-7) + fly * G(-11), -24), hz=22050, kb=48, at='point', lufs=-27, near=3, far=60, fade=.8)
ROUNDS['stench_cloud'] = ('vanmeter', cloud); FLY = '5-198278-A'
@of('vanmeter')
def leathers():
    """its wings, half a second each: slower than the Devil's, dry skin that creaks; and its feet, three toes with claws"""
    fl = hits('oga:large-wings-flap/wings_flap_large', .55, 3, gap=.4, up=6, under=-14, lo=50, o=.14); sq = lambda n, r=.8: O('fantasy-weapons-and-apparel-sfx-library/quiver-leather-squeeze-%02d' % n, r=r, lo=140, hi=6000, i=.02, o=.12); lt = lambda n, r: S(('ken:rpg/dropLeather', 'bb:Organic Wooshes/Thunk 2', 'bb:Organic Wooshes/Thunk 1')[n % 3], r=r, lo=50, hi=2600, i=.02, o=.16, th=-34, tail=-40); air = lambda a, r, L=.5: dark(wave(cut('esc:5-117773-A', a, L * r, r, 150, 6500, 0, .01, .1), ((0, .1), (.13, 1), (.28, .4), (L, 0))), ((0, 1000), (.13, 4600), (L, 700)))
    cl_ = lambda n, r: cut('oga:202-more-sound-effects/Cloth_0%d' % (2 + n % 2), .1 + .13 * n, .45, r, 120, 6000, 0, .04, .2)
    put('vanmeter', 'wing_leather', [go(.56, ((0, one(peak(swell(speed(fl[n % len(fl)], r), .06, .16), .14)), 0), (.04, one(cl_(n, .8)), -5), (.07, one(lt(n, q)), -12), (0, one(air(.3 + .45 * n, 1.2)), -2), (.06, one(sq((2, 9, 10, 1, 6, 11, 2, 9)[n], .8)), -17)), .02, .2) for n, (r, q) in enumerate(((.82, .62), (.9, .7), (.86, .58), (.94, .66), (.8, .72), (.92, .6), (.88, .68), (.84, .64)))], (-20, 2.5, 90, .05), wide=True)
    q = np.random.default_rng(18); tick = [x for k in ('dice-two-roll-01', 'dice-two-roll-02', 'dice-two-roll-03') for x in hits('oga:' + FA + k, .06, 6, gap=.05, up=8, under=-18, r=.7, lo=600, o=.04)]; cl = lambda hi=9000: band(lay(*[(.009 * i + float(q.uniform(0, .008)), tick[int(q.integers(len(tick)))], -float(q.uniform(0, 5))) for i in range(3)]), 700, hi); pad = lambda n, hi=1400: K('impact/footstep_carpet_00%d' % (n % 5), r=.8 + .03 * n, lo=60, hi=hi, d=.24, o=.1); st = lambda w, s, r, lo=200: O('fantozzis-footsteps-grasssand-stone/Fantozzi-' + w + s, r=r, lo=lo, hi=7000, o=.1); s6 = ('L1', 'R1', 'L2', 'R2', 'L3', 'R3'); P = lambda *x: go(.32, x, .002, .12)
    put('vanmeter', 'talon_asphalt', [P((0, pad(n), -2), (0, cl(), -4), (0, st('Stone', s6[n], .9), -12)) for n in range(6)], (-28, 1.8, 70, .05)); put('vanmeter', 'talon_grass', [P((0, pad(n), 0), (.002, st('Sand', s6[n], .8), -10), (.004, O('20-rustles-dry-leaves/rustle%02d' % (2, 9, 13, 17, 19, 6)[n], d=.25, r=.9, lo=300, hi=7000, i=.005, o=.15), -8), (0, cl(3000), -20)) for n in range(6)], (-31, 1.8, 50, .05))
    put('vanmeter', 'talon_gravel', [P((0, pad(n), -4), (0, fade(speed(GRV()[n % len(GRV())], 1.15), .002, .1), 0), (0, cl(), -10)) for n in range(6)], (-28, 1.8, 65, .05)); put('vanmeter', 'talon_shingle', [P((0, pad(n), -3), (0, st('Sand', s6[n], .95), -9), (0, cl(), -9), (0, O(MW + ('wood_hit_08', 'wood_hit_09', 'wood_hit_04')[n % 3], r=.8, lo=90, hi=1200, d=.2, o=.1), -8)) for n in range(6)], (-27, 2, 90, .05))
GRV_ = []
def GRV():
    if not GRV_: GRV_.extend(hooves()['gravel'])
    return GRV_
@of('vanmeter')
def visits():
    """its call: bats and a crow, slowed to half, something raspy, a camel that groans under them"""
    bat = lambda n, r: one(band(speed(T_.load('oga:bat-screeches/bat_0%d' % n)[:int(1.9 * r * SR)], r), 250)); ras = lambda r: one(band(speed(T_.load('oga:small-dino-raspy-calls/small_dino_raspy_calls'), r), 120)); cam = lambda n, r, a: one(cut('oga:camel-groan/camel_0%d' % n, a, 1.6 * r, r, 60, 3000, 0, .05, .4)); crow = lambda k, a, r: one(cut('esc:' + k, a, 1.5 * r, r, 150, 8000, 6, .02, .3))
    X = [go(2., ((0, bat(b, r), 0), (.0, crow(k, a, q), kd), (0, cam(c, .8, .3), cd), (.04, ras(.62), -14)), .015, .5) for b, r, k, a, q, kd, c, cd in ((2, .55, '1-75162-A', 0., .75, -5, 2, -3), (3, .60, '1-75162-A', 0., .60, -2, 1, -6), (3, .60, '1-56234-A', .2, .75, -5, 2, -3))]
    put('vanmeter', 'visitor_call', X, (-16, 9, 380, .03)); put('vanmeter', 'visitor_call_far', [fade(hall(band(x, 180, 2800), 1.2, -11, 240, 2300), .015, .6) for x in X], (-16, 20, 600, .03))
@of('vanmeter')
def shafts():
    """the old mine opens under the road: it cracks, the timbers break, everything goes down, and one hears it arrive far below. A second one climbs out: claws on wood and stone, what it kicks loose falls back"""
    W = rubble_(); deep = space(1.9, 60, 900, .06, .7, 4.2); wd = [O(MW + 'wood_cracking_0%d' % n, r=.7, lo=80, hi=8000) for n in (1, 2, 3, 4)]; sn = [K('impact/impactPlank_medium_00%d' % n, r=.55, lo=70, hi=5000, d=.35, o=.2) for n in range(5)]; big = [O(BFH + 'rock_falling_0%d' % m, r=.72, lo=50) for m in (3, 4, 6, 7, 8)]; far = lambda x, k: one(rolled(band(x, 50, 1500 - 900 * k), deep, 2 + 3 * k))
    def shaft_(n): q = np.random.default_rng(50 + n); return go(3.3, [(0, low_crack(n, .6), 0), (0, boom(n, .62, 130, 1.), 0), (.05, grit(1.1, 55, 90 + n, W, (-12, 0), (.6, 1.), lambda u: u ** 1.2), -1), (.12, sn[n], -2), (.30, one(wd[n]), -5), (.46, sn[n + 2], -4), (.70, one(wd[n + 2]), -7), (.2, big[n], -3), (.55, big[n + 2], -5)] + [(1.0 + .9 * i / 6 + float(q.uniform(0, .1)), far(big[int(q.integers(5))] if i % 2 else sn[int(q.integers(5))], i / 6), -7 - 1.8 * i) for i in range(7)] + [(1.75, far(low_crack(n + 1, .55), .8), -7), (1.75, one(boom(n + 2, .55, 110, 1.)), -9)], .002, 1.)
    put('vanmeter', 'shaft_open', [shaft_(n) for n in range(2)], (-12, 6, 360, 0), True); sc = lambda n, a, d, r: one(cut('oga:scrapes/scrape-%d' % n, a, d, r, 160, 7000, 0, .01, .12)); cr = lambda n: one(cut('oga:tree-creaking/tree_creak', .4 + 1.3 * n, .8, .8, 120, 6000, 0, .03, .2)); kn = lambda n: O(HT % (7, 21, 27, 14)[n % 4], r=.8, lo=60, hi=1200, o=.15)
    put('vanmeter', 'climb_out', [go(1.75, ((0, one(rolled(sc(1 + n, .1, .3, .8), deep, -4))[:int(.8 * SR)], -6), (.30, kn(n), -7), (.32, sc(3 + n, .15, .32, .85), -4), (.38, cr(n), -7), (.72, kn(n + 1), -4), (.74, sc(5 + n, .1, .34, .9), -2), (1.05, kn(n + 2), -2), (1.08, sc(2 + n, .2, .3, 1.), -1), (.5, one(rolled(grit(.7, 9, 120 + n, W, (-8, 0), (.7, 1.1)), deep, 0)), -9), (1.12, grit(.4, 14, 130 + n, W, (-12, -2), (.8, 1.2)), -6)), .01, .3) for n in range(2)], (-19, 4, 130, .03))
def breath_():
    """what comes up out of the shaft, a round: air out of the deep, drops, timber that works"""
    L = 11.; q = np.random.default_rng(16); a = raw('esc:5-117773-A', .1, 4.8, .5, 60, 520); x = one(ring(even(a, 1.2, .5), 1.2)); n = int(L * SR); w = int(1.2 * SR); v = np.tile(x, 3)[:n + w].copy(); k = np.linspace(0, np.pi / 2, w); v[:w] = v[:w] * np.sin(k) + v[n:n + w] * np.cos(k); v = v[:n]; dr = lambda r: one(band(speed(T_.load('oga:water-drops/water drops', .1, .9), r), 300, 7000)); wd = lambda m, r: one(cut('oga:tree-creaking/tree_creak', .4 + m, 1.1, r, 100, 2500, 0, .1, .4))
    y = circle(L, [(dr(float(q.uniform(.8, 1.1))), t, -15 - 4 * float(q.uniform())) for t in (1.3, 4.1, 6.8, 9.2)] + [(wd(m, .55), t, -13) for m, t in ((0, 2.4), (2, 7.6))]); return dict(x=calm_(rolled(v + y[:n], space(2.6, 60, 1300, .05, .7, 4.4), -3, True), -24), hz=16000, kb=48, at='point', lufs=-28, near=4, far=70, fade=.9)
ROUNDS['shaft'] = ('vanmeter', breath_)
FIRST['vanmeter'] = 'talon_asphalt'; AWAY['vanmeter'] = dict(visitor_call=['visitor_call_far', 45])

# ---------- Cerberus ----------
WOOFS = {}
def woof(k, i=0, r=.62, L=.6):
    """one bark out of a recording, slowed"""
    key = (k, i)
    if key not in WOOFS: WOOFS[key] = hits(k if ':' in k else 'esc:' + k, .6, 6, gap=.25, up=8, under=-14, lo=70, dn=8, o=.08)
    H = WOOFS[key]; x = speed(H[i % len(H)], r)[:int(L * SR)]; return one(fade(x, .002, min(.2, len(x) / SR * .5)))
PACK = ('4-184575-A', '5-203128-A', '3-155312-A', '4-199261-A', '5-203128-B', '4-192236-A', '2-114587-A', 'oga:dog-sounds/Dog Bark 2')
grr = lambda k, a, d, r, hi=5200, lo=48: one(cut(k, a, d, r, lo, hi, 6 if 'anger' in k else 0, .04, .2))
@of('cerberus')
def barks():
    """a bark like a blow: three dogs at once, slowed to two thirds, a chest under them, the air that they push. One head alone. Jaws: three, one after the other. Three throats that growl, and two heads that quarrel over whose turn it is"""
    ro = lambda a, d=.6, r=.8: one(cut('oga:wolf-monster-sound/wolf_monster_6', a, d * r, r, 50, 2600, 0, .01, .25)); push = lambda n: one(dark(wave(cut('esc:5-117773-A', .4 + n, .5, 1., 90, 5000, 0, .003, .1), ((0, .6), (.03, 1), (.2, .3), (.5, 0))), ((0, 5000), (.4, 500))))
    X = [go(.82, ((0, woof(PACK[a], i, .56), 0), (.016, woof(PACK[b], i + 1, .64), -1), (.034, woof(PACK[c], i, .74), -3), (0, one(boom(n + 1, .7, 150, .6)), -2), (0, ro(.1 + .2 * n), -6), (0, push(n), -5)), .001, .3) for n, (a, b, c, i) in enumerate(((7, 4, 5, 1), (0, 2, 4, 0), (7, 4, 0, 2), (7, 3, 4, 1)))]
    put('cerberus', 'bark', X, (-10, 6, 480, .04)); put('cerberus', 'bark_far', [fade(hall(band(x, 100, 2600), 1., -11, 200, 2000), .002, .5) for x in X], (-14, 20, 800, .03)); put('cerberus', 'bark_one', [go(.5, ((0, woof(PACK[k], i, r), 0), (0, one(boom(i, .9, 160, .3)), -9)), .001, .15) for k, i, r in ((4, 3, .66), (0, 2, .66), (6, 3, .6), (1, 3, .6), (2, 0, .62), (0, 1, .62))], (-18, 3, 200, .05))
    tooth = dict(b=lambda n, r: one(speed(T_.load('oga:bones-rattle/%d' % (n % 10)), r)), w=lambda n, r: one(O(MW + 'wood_hit_0%d' % (1 + n % 9), r=r, lo=250, hi=8000, d=.12, o=.06)), c=lambda n, r: one(O(WD + 'crack0%d.mp3' % (1 + n % 9), r=r, lo=300, hi=9000, d=.1, o=.06)), p=lambda n, r: one(K('impact/impactPlank_medium_00%d' % (n % 5), r=r, lo=250, hi=6000, d=.1, o=.06))); jaw = lambda n, r=.85, k='cw': one(lay((0, tooth[k[0]](n, r), 0), (.001, tooth[k[1]](n, r), -2), (0, one(speed(T_.load('oga:dog-o-sfx/dog-o-sfx/Dog-O SFX/chomp')[:int(.3 * SR)], .85)), -3)))
    def snap(a, b, i, k, n, r, ga, gb): g = grr('lav:angerdog/angerdog6', a, .6 * .78, .78); return go(.66, ((0, g, ga), (.03, woof(PACK[b], i, .7, .18), gb), (.06, jaw(n, r, k), -2), (.20, jaw(n + 1, r * 1.06, k), -3), (.33, jaw(n + 2, r * 1.12, k), -1), (.28, fade(g, .05, .2), ga - 3)), .01, .18)
    put('cerberus', 'snap3', [snap(1.65, 7, 0, 'wp', 24, .77, 1, -2), snap(1.65, 4, 1, 'bc', 2, .87, -2, -6), snap(.8, 2, 2, 'cw', 9, .78, 1, -6)], (-17, 3, 140, .05))
    three = lambda n: go(1.6, ((0, grr('lav:angerdog/angerdog%d' % (5, 6, 1)[n], (3., 3.2, 4.75)[n], .85, .52), 0), (.06, grr('oga:dog-snarl-grunt-grumble/' + ('dog-snarl', 'dog-growl', 'dog-grumble')[n], 0, .8, .5), -1), (.15, grr('lav:angerdog/angerdog%d' % (3, 2, 1)[n], (.95, 2.35, 2.4)[n], .7, .6), -3), (0, O('bear-growls/bear_0%d' % (1 + n % 2), r=.5, d=1.3, lo=45, hi=700, i=.05, o=.4, th=-30, tail=-40), -10)), .03, .45); put('cerberus', 'snarl3', [three(n) for n in range(3)], (-18, 3, 160, .04))
    quarrel = lambda n: go(1.95, ((0, grr('lav:angerdog/angerdog%d' % (1, 3)[n], (4.75, 4.7)[n], .5, .66), 0), (.42, woof(PACK[1 + n], n, .72), 0), (.62, grr('lav:angerdog/angerdog%d' % (5, 6)[n], (1.65, 3.2)[n], .5, .8), -2), (.98, woof(PACK[3 + n], n + 1, .8), -1), (1.16, woof(PACK[1 + n], n + 1, .7), 0), (1.34, grr('oga:dog-snarl-grunt-grumble/' + ('dog-snarl', 'dog-growl')[n], 0, .4, .7), -2), (1.62, jaw(3 + n, 1.), -3)), .01, .2); put('cerberus', 'argue', [quarrel(n) for n in range(2)], (-20, 3, 150, .04))
@of('cerberus')
def pads():
    """paws of a hound as large as a horse, with claws, on the four grounds"""
    pad = lambda n, hi=700: K('impact/footstep_carpet_00%d' % (n % 5), r=.5 + .018 * n, lo=42, hi=hi, d=.36, o=.14); soft = lambda n: K('impact/impactSoft_heavy_00%d' % (n % 5), r=.62 - .02 * n, lo=40, hi=360, d=.36, o=.16); q = np.random.default_rng(28); tick = [x for k in ('dice-two-roll-01', 'dice-two-roll-02', 'dice-two-roll-03') for x in hits('oga:' + FA + k, .06, 6, gap=.05, up=8, under=-18, r=.62, lo=600, o=.04)]; cl = lambda hi=6500: band(lay(*[(.004 + .013 * i + float(q.uniform(0, .008)), tick[int(q.integers(len(tick)))], -float(q.uniform(0, 7))) for i in range(4)]), 800, hi); H = hooves(); scuff = hits('esc:5-244310-A', .3, 8, gap=.3, up=7, under=-16, lo=120, dn=10)[:6]; P = lambda n, *x: go(.36, ((0, wave(band(lay((0, pad(n, 1100), 0), (.002, soft(n + 1), -3)), 75, None), ((0, 1), (.07, .8), (.17, .2), (.4, 0))), 0),) + x, .002, .14); st = lambda w, n, r: speed(H[w][n % len(H[w])], r)
    put('cerberus', 'hound_asphalt', [go(.33, ((0, fade(one(pad(n, 750)), .008, .1), 0), (0, one(st('stone', n, 1.)), -10), (.004, one(cl()), -11), (0, one(speed(scuff[n % len(scuff)], .8)), -4)), .008, .16) for n in range(6)], (-24, 2.5, 110, .05)); put('cerberus', 'hound_grass', [P(n, (0, st('earth', n, .9), -4), (.005, O('20-rustles-dry-leaves/rustle%02d' % (2, 9, 13, 17, 19, 6)[n], d=.35, r=.75, lo=260, hi=5500, i=.006, o=.2), -10)) for n in range(6)], (-26, 2.5, 90, .05))
    put('cerberus', 'hound_gravel', [P(n, (0, st('gravel', n, .95), -2), (0, cl(5000), -17)) for n in range(6)], (-24, 2.5, 110, .05)); put('cerberus', 'hound_shingle', [P(n, (0, st('sand', n, 1.), -8), (0, O(MW + 'wood_hit_0%d' % (9, 4, 9, 4, 9, 4)[n], lo=60, hi=560, d=.25, r=.62, o=.12), -3), (0, cl(), -12)) for n in range(6)], (-23, 2.5, 130, .05))
def soil_(): return hits('oga:5-break-crunch-impacts/impactcrunch03.mp3', .16, 5, gap=.05, up=5, under=-18, o=.08, lo=90) + [O(HT % h, r=.85, lo=60, hi=1600, d=.2, o=.1) for h in (2, 7, 8, 26, 27)] + [O('25-cc0-mud-sfx/mud_%02d' % n, r=.8, lo=90, hi=3500, d=.25, o=.12) for n in (5, 8, 18, 24)] + rubble_()[:6]
ROOT_ = [1, 2, 3, 4]
@of('cerberus')
def graves_():
    """the ground breaks open from below: earth, roots that tear, stones that roll off. And the whole street, one place after another, farther and farther away, over a thunder, and at the end those who come out of it. When one of them falls apart: bones"""
    W = soil_(); root = lambda n: one(O(MW + 'wood_cracking_0%d' % (1 + n % 4), r=.75, lo=120, hi=5000, d=.6, o=.25)); br = lambda n, L=1.1: go(L + .25, ((0, one(boom(n, .75, 140, .5)), -2), (.0, one(grit(L * .8, 34, 300 + n, W, (-12, 0), (.62, 1.05), lambda u: u ** .8)), 0), (.10, root(n), -6), (.38, root(n + 1), -8), (.50, one(O(HT % (26, 27, 29)[n % 3], r=.65, lo=45, hi=900, o=.2)), -2), (.66, one(grit(.4, 9, 320 + n, rubble_(), (-10, 0), (.7, 1.1))), -9)), .004, .35)
    put('cerberus', 'earth_break', [br(n) for n in range(3)], (-17, 4, 180, .05)); q = np.random.default_rng(31); G_far = lambda x, k: dark(x, ((0, 9000 * (1 - .8 * k)), (2, 6000 * (1 - .82 * k)))); dead = [one(m) for m in MOANS('m')[:3]]
    put('cerberus', 'graves', [go(4.2, [(0, low_crack(0, .55), 0), (0, one(boom(3, .6, 130, 1.1)), 0), (.05, one(fade(cut('esc:5-156999-C', .4, 2.6, .85, 32, 220), .05, 1.4)), -4)] + [(.12 + .33 * i, G_far(fade(br(i % 5, .8), .09, .3), i / 8), -2 - 1.7 * i) for i in range(9)] + [(.1, one(fade(grit(2.6, 90, 333, W, (-10, 0), (.5, .8)), .5, 1.)), -1)] + [(2.3 + .35 * i, G_far(x, .55), -13 - 2 * i) for i, x in enumerate(dead)], .003, 1.1)], (-11, 7, 520, 0), True)
    def heap(seed, n=13, L=.5):
        q = np.random.default_rng(seed); t = np.sort(q.uniform(0, 1, n) ** 1.7 * L); t[0] = 0; return [(float(t[i]), one(band(speed(T_.load('oga:bones-rattle/%d' % int(q.integers(10))), float(q.uniform(.5, .9))), 150, 7000)), -float(q.uniform(0, 9)) - 6 * float(t[i]) / L) for i in range(n)]
    put('cerberus', 'bones', [go(.75, heap(z) + [(0, one(O('deep-bone-crackbreak-sfx/deep_breaks/Deep Break %d' % k, lo=90, hi=3500, r=.9, d=.3, o=.12)), -5), (.02, one(O(HT % (14, 20, 32, 6)[n], r=.9, lo=70, hi=900, d=.2, o=.1)), -8)], .001, .25) for n, (z, k) in enumerate(((3, 8), (1, 4), (2, 1), (5, 9)))], (-22, 2.5, 100, .06))
def MOANS(who):
    """the dead: men and women who groan, slowed"""
    f = lambda k, a, d, r, hi=5000: one(cut(k, a, d, r, 80, hi, 5, .06, .4))
    if who == 'm': return [f(k, a, 1.7, r) for k, a, r in (('oga:undead-moans/undead-2', 0, .9), ('oga:undead-moans/undead-4', 0, .86), ('oga:undead-moans/undead-3', 0, .84), ('oga:zombies-sound-pack/zombie-10', 0, .82))]
    return [f('oga:female-hurt-grunts-groans/female_hurt_grunts_groans_1', a, 1.15, .8) for a in (0, 1.8, 5.4, 11.7)]
@of('cerberus')
def moaners():
    """those who come up: four men and a woman, who groan, slowed, with the ground still round them"""
    M = MOANS('m') + MOANS('w'); put('cerberus', 'moan', [fade(rolled(x, space(.8, 120, 2200, .02, .7), -11), .05, .4)[:int(2.4 * SR)] for x in M], (-23, 3, 140, .05), who=['m1', 'm2', 'm3', 'm4', 'w1', 'w1', 'w1', 'w1'])
def choir_():
    """many of them, far off, a round: groans that overlap, a low chant, slowed, under them"""
    L = 12.4; q = np.random.default_rng(44); u = lambda a, b: float(q.uniform(a, b)); M = MOANS('m') + MOANS('w'); P = [(speed(M[int(q.integers(len(M)))], u(.8, 1.05)), float(t) + u(0, .5), -2 - u(0, 9)) for t in np.arange(0, L, .62)]; y = circle(L, P); n = len(y); c = one(band(speed(T_.load('vox:319253')[int(.3 * SR):], .84), 70, 1400)); w = int(1.2 * SR); c = np.tile(c, 2)[:n + w].copy(); k = np.linspace(0, np.pi / 2, w); c[:w] = c[:w] * np.sin(k) + c[n:n + w] * np.cos(k); return dict(x=calm_(rolled(one(y) + one(c[:n]) * G(-7), space(2., 120, 1700, .05, .7, 4.6), -4, True), -24), hz=16000, kb=48, at='point', lufs=-26, near=6, far=160, fade=1.)
ROUNDS['moans'] = ('cerberus', choir_)
FIRST['cerberus'] = 'bark'; AWAY['cerberus'] = dict(bark=['bark_far', 45])

# ---------- Poseidon ----------
def weave(L, W, seed, w=3.2):
    """a round out of stretches of recordings that have no tune: each comes while the one before goes, from another place every time"""
    q = np.random.default_rng(seed); n = max(2, int(round(L / (w / 2)))); m = int(2 * L / n * SR); y = np.zeros(int(L * SR)); e = np.sin(np.linspace(0, np.pi, m))
    for i in range(n): x = W[int(q.integers(len(W)))]; x = x if len(x) > m else np.tile(ring(x, .3), int(np.ceil(m / len(x))) + 2); a = int(q.integers(len(x) - m)); np.add.at(y, (int(i * L / n * SR) + np.arange(m)) % len(y), one(x[a:a + m]) * e)
    return one(y)
RAIN = 'oga:rain-long-thunder/rain-thunder'; SURF = 'oga:beach-ocean-waves/wave_0%d_cc0-18363__jasinski__alkaibeach'; RIVER = 'oga:sea-and-river-wave-sounds/VistulaShort_0'; TAP = 'oga:waterflow-sound/waterflow'; ZING = 'oga:metal-clang-explosions-zing/psii-metal-play-set-1/psii-metal-play-set-1/'
CLOUDBURST = 'esc:4-161127-A'; GUTTER = 'oga:rain-gutter-loop/rain-gutter-loop_0'
def mass(L, seed=1, g=(0, -4, -4, 0, 0)):
    """a great deal of water that moves: a cloudburst (slowed, a machine that names sounds calls it a waterfall), surf on a beach, a river at half its speed, and a far storm under them"""
    W = ([raw(CLOUDBURST, .05, 4.7, .8, 60, 10000)], [raw(CLOUDBURST, .05, 4.7, .48, 45, 8000)], [raw(SURF % n, .05, None, .8, 50, 9000) for n in (1, 2, 3, 4)], [raw(RIVER, a, 9, .6, 50, 7000) for a in (5, 40, 80, 120)], [band(speed(T_.load('esc:' + k), .7), 32, 200) for k in ('4-161519-A', '5-156999-C')])
    return one(sum(weave(L, w, seed + i) * G(d) for i, (w, d) in enumerate(zip(W, g))))
def wreck_():
    """what a flood has torn off and carries along: boards, posts, sheet metal, stones"""
    return [O(MW + 'wood_cracking_0%d' % n, r=.7, lo=90, hi=3500, d=.4, o=.2) for n in (1, 2, 3, 4)] + [O(MW + 'wood_hit_0%d' % n, r=.6, lo=60, hi=1800, d=.3, o=.15) for n in (4, 6, 9)] + [O(MT % ('dull_metal_collision_%02d' % n), r=.6, lo=70, hi=2400, d=.6, o=.3) for n in (1, 3, 5, 9)] + soil_()[:8] + rubble_()[:6]
carried = lambda L, n, seed, a=0., b=1., db=(-12, 0): (lambda q, W: [(float(t), one(speed(W[int(q.integers(len(W)))], float(q.uniform(.7, 1.)))), float(q.uniform(*db))) for t in np.sort(q.uniform(a * L, b * L, n))])(np.random.default_rng(seed), wreck_())
def flood_():
    """a wall of water that goes down a street, a round: the mass of it, that comes in surges, and in it what it has torn off, that strikes and grinds"""
    L = 12.6; y = mass(L, 1); t = np.arange(len(y)) / SR; y = y * G(2. * np.sin(4 * np.pi * t / L) + 1.3 * np.sin(10 * np.pi * t / L + 1)); q = np.random.default_rng(8); R = rubble_(); grind = circle(L, [(speed(R[int(q.integers(len(R)))], float(q.uniform(.4, .7))), float(u), -float(q.uniform(0, 12))) for u in q.uniform(0, L, 170)]); return dict(x=calm_(y + one(circle(L, [(x, t, d) for t, x, d in carried(L, 38, 5)])) * G(-9) + one(band(grind, 70, 2600)) * G(-12), -20), hz=22050, kb=64, at='point', lufs=-11, near=8, far=420, fade=.8)
ROUNDS['flood'] = ('poseidon', flood_)
@of('poseidon')
def floods():
    """it rises out of the ground in one second, breaks, and goes; and at the end it loses its strength, runs off through the gutters and leaves lying what it carried. And what it does to a house on its way"""
    sp = lambda n, r, L=1.6: one(SL('splash_%02d' % n, r, L, .5, 50, 9000)); up = dark(wave(mass(5.2, 11, (0, -4, -4, 0, -5)), ((0, .08), (.35, .4), (1.05, .9), (3., 1.), (4.6, .35))), ((0, 700), (.5, 3000), (1., 10000), (3., 7500), (4.6, 2500))); deep = one(fade(cut('esc:5-156999-C', .4, 2.6, .8, 32, 220), .12, 1.5))
    put('poseidon', 'flood_in', [go(4.6, [(0, up, 0), (0, deep, -9), (.15, sp(13, .52), -5), (.42, sp(2, .5), -3), (.74, sp(14, .58), 0), (.98, sp(13, .42, 2.2), 2), (1.25, sp(5, .5), -1), (1.6, sp(11, .5), -1), (2.0, sp(2, .56), -2), (2.45, sp(14, .5), -3), (2.9, sp(13, .6), -6)] + [(t + .6, x, d - 11) for t, x, d in carried(3., 13, 12)], .03, 1.)], (-10, 8, 460, 0), True)
    gone = dark(wave(mass(5.2, 21), ((0, .5), (.25, 1), (.9, .8), (1.8, .32), (3., .12), (4.6, 0))), ((0, 8000), (1., 5000), (2.2, 1800), (4.6, 900))); drain = one(cut(TAP, .4, 4.2, .8, 180, 8000, 0, .8, 1.2)); gurgle = lambda n, r=.8: one(cut('oga:swamp-environment-audio/swamp_sounds/bubbling_%d' % n, 0, 1.4, r, 90, 5000, 0, .05, .4))
    put('poseidon', 'flood_out', [go(4.8, [(0, gone, 0), (.7, wave(drain, ((0, 0), (1., 1), (2.4, .7), (4.1, 0))), -13), (1.5, gurgle(1), -13), (2.4, gurgle(3, .7), -15), (3.1, gurgle(2, .75), -18)] + [(t, x, d - 9) for t, x, d in carried(3.2, 12, 22, .05, 1.)], .2, 1.2)], (-13, 8, 360, 0), True)
    put('poseidon', 'wave_hit', [go(1.35, ((0, one(boom(n, .72, 120, .7)), g), (0, sp(a, u), 0), (.05, sp(b, v), -2), (.10, one(EZ(e, .5, 60, 9000, 1.4)), -7), (.02, one(O(MW + 'wood_cracking_0%d' % (1 + n), r=.6, lo=80, hi=1800, d=.5, o=.25)), -14)), .003, .5) for n, (a, u, b, v, e, g) in enumerate(((14, .61, 13, .52, 2, -8), (13, .52, 5, .57, 4, -8), (5, .45, 11, .43, 3, -5), (2, .55, 5, .54, 3, -9)))], (-12, 5, 280, .05))
@of('poseidon')
def tridents():
    """an iron staff driven into the road: an anvil and a pan, slowed, asphalt that breaks, stones that hop. And the crack that starts there: it runs away down the street, blow after blow, each farther off, and stones fall after it"""
    W = rubble_(); far = lambda x, k: dark(x, ((0, 9500 * (1 - .82 * k)), (1., 5500 * (1 - .82 * k))))
    put('poseidon', 'trident', [go(.95, ((0, vs('Anvil_Hit1_v%d' % a, 0, .8 * u, u, 70, h, .001, .5), g[0]), (0, one(cut('oga:33-metal-clang-sounds-cast-iron-pans/cast iron clangs - Marker #%d' % p, .0, .8 * v, v, 70, h, 0, .001, .5)), g[1]), (0, low_crack(c, .74), g[2]), (0, one(K('impact/impactMetal_heavy_00%d' % k, r=.6, lo=60, hi=3000, d=.4, o=.2)), g[3]), (0, one(boom(n, .8, 150, .5)), -2), (.05, one(grit(.5, 13, 410 + n, W, (-12, 0), (.7, 1.1))), -15)), .001, .3) for n, (a, u, h, p, v, g, c, k) in enumerate(((1, .33, 1500, 13, .45, (0, -4, -10, -4), 2, 2), (2, .36, 2600, 19, .55, (-6, 0, 0, 0), 0, 4), (2, .37, 4500, 16, .53, (0, -4, -5, -8), 0, 3), (1, .35, 4500, 19, .33, (-4, -4, -4, -14), 3, 0)))], (-12, 4, 320, .04))
    def run(n): q = np.random.default_rng(420 + n); t = np.cumsum(np.r_[0, q.uniform(.12, .26, 13)]); t = t[t < 2.5]; return go(3.1, [(float(u), far(one(low_crack(int(q.integers(4)), float(q.uniform(.62, .95)))), u / 2.7), -5.5 * u) for u in t] + [(float(u) + .05, far(one(grit(.5, 12, 430 + i, W, (-12, 0), (.7, 1.2))), u / 2.7), -8 - 5. * u) for i, u in enumerate(t)] + [(0, one(fade(cut('esc:5-156999-C', .4, 2.4, .9, 34, 240), .02, 1.4)), -7)], .001, .7)
    put('poseidon', 'crack_run', [run(n) for n in range(2)], (-13, 5, 420, .03), True)
@of('poseidon')
def conches():
    """a shell, blown once, very low: two notes of a French horn, slowed, a hair apart so that they beat, that slide up into the pitch and sink at the end, the breath of a man before it, and the water that gives it back"""
    Q = space(2.6, 70, 1100, .07, .9); H = 'vq:Brass/F Horn/sus/MOHorn_sus_'; blow = one(fade(band(quiet(T_.load('vox:65621', .12, .68), 10), 220, 3000), .06, .35))
    def shell(f, r, up, sec, hi): x = one(bend(one(cut(f, 0, sec * r + .5, r, 55, hi, 0, .02, .3)), ((0, up), (.26, 1.), (sec * .75, 1.), (sec, .955)))[:int(sec * SR)]); return one(wave(x, ((0, .12), (.25, .7), (.8, 1), (sec * .8, .85), (sec, 0))))
    X = [rolled(lay((0, shell(H + 'A#1_v2_1', f / 116.5, .9, 1.8, hi), 0), (.01, shell(H + 'G1_v2_1', f * 1.004 / 98.2, .88, 1.75, hi), -3), (0, blow, -16)), Q, -4) for f, hi in ((88, 1100), (98, 750), (92, 900))]
    put('poseidon', 'flood_call', [fade(x[:int(2.8 * SR)], .02, .9) for x in X], (-13, 8, 600, .02)); put('poseidon', 'flood_call_far', [fade(hall(band(x, 75, 900), 1.4, -7, 90, 900), .03, .9)[:int(3.4 * SR)] for x in X], (-17, 25, 1100, .02))
@of('poseidon')
def pipes():
    """a hydrant that breaks off: cast iron, and the water that shoots up out of the pipe. A bare foot in shallow water. Drops that fall from him"""
    pan = lambda n, r, d=.6: one(cut('oga:33-metal-clang-sounds-cast-iron-pans/cast iron clangs - Marker #%d' % n, .0, d * r, r, 110, 7000, 0, .001, .35)); J = (raw(CLOUDBURST, .05, 4.7, 1.15, 120), raw('oga:compressed-gas-leak-sfx/compressed_gas_leak_0', .1, None, 1., 200), raw('air:stream', 20, 9, 1., 120, 12000), raw(TAP, .2, None, .95, 150, 12000), raw(GUTTER, 6., 9., 1., 120, 12000)); shot = lambda j, g: one(dark(wave(sum(weave(1.6, [x], 440 + i + 17 * j, .8) * G(d) for i, (x, d) in enumerate(zip(J, g))), ((0, 0), (.05, .5), (.16, 1), (.6, .7), (1.5, .3))), ((0, 2500), (.15, 12000), (1.5, 7000)))); sp = lambda n, r: one(SL('splash_%02d' % n, r, 1.1, .4, 100, 11000))
    put('poseidon', 'hydrant_burst', [go(1.5, ((0, pan(p, .7), -5), (0, one(O(MT % ('dull_metal_collision_%02d' % m), r=.75, lo=60, hi=6000, d=.5, o=.25)), -1), (0, one(boom(1, .9, 170, .4)), -5), (.03, shot(j, g), -1), (.04, sp(a, ra), v), (.22, sp(b, .8), v - 4)), .001, .5) for p, m, j, g, a, ra, b, v in ((7, 11, 1, (-5, -5, -5, 0, -10), 13, .59, 14, 3), (19, 11, 0, (0, 0, -5, 0, -10), 5, .87, 2, 3), (13, 12, 0, (0, -5, 0, -10, -10), 2, .66, 13, 0))], (-14, 4, 260, .05))
    pad = lambda n: one(K('impact/footstep_carpet_00%d' % (n % 5), r=.62 + .02 * n, lo=60, hi=900, d=.25, o=.12)); put('poseidon', 'puddle', [go(.5, ((0, pad(n), g), (0, one(SL('splash_%02d' % k, u, .6, .25, 60, 9500)), 0)), .002, .2) for n, (k, u, g) in enumerate(((14, .9, -8), (2, .9, -6), (14, .62, -6), (12, .62, -8), (3, .9, -9), (2, .66, -5)))], (-22, 2.5, 90, .06))
    D = {k: hits(k, .4, 9, gap=.2, up=8, under=-18, lo=150, o=.15) for k in ('oga:water-drops/water drops', 'esc:2-124564-A', 'esc:3-156907-A')}; W, T, F = D.values(); put('poseidon', 'drip', [fade(one(speed(x, r)), .001, .15)[:int(.42 * SR)] for x, r in ((W[3], 1.), (T[5], 1.), (T[3], 1.), (F[2], 1.), (T[4], .95), (W[3], .84))], (-31, 1.5, 40, .08))
def jet_():
    """several hoses at once that strike asphalt and sheet metal, a round: a cloudburst, rain on the roof of a car, a gas pipe that leaks, for the hiss, a gutter, and a loose sheet that drums under it"""
    L = 6.6; q = np.random.default_rng(6); J = ((CLOUDBURST, .1, 4.6, 1., 0), ('esc:3-140774-A', .1, 4.6, 1., -4), ('oga:compressed-gas-leak-sfx/compressed_gas_leak_0', .1, None, 1., -3), ('esc:2-82367-A', .1, 4.6, 1., -4), (RAIN, 24, 9., 1., -9), (GUTTER, 6., 9., 1., -9)); y = sum(weave(L, [raw(k, a, d, r, 90, None)], 460 + i, 1.7) * G(g) for i, (k, a, d, r, g) in enumerate(J)); W = [O(MW + 'metal_sheet_0%d' % n, r=.8, lo=120, hi=4000, d=.3, o=.2) for n in (1, 2, 3, 4, 5, 6)]
    return dict(x=calm_(one(y) + one(circle(L, [(one(speed(W[int(q.integers(6))], float(q.uniform(.7, 1.1)))), float(t) + float(q.uniform(0, .12)), -float(q.uniform(0, 14))) for t in np.arange(0, L, .13)])) * G(-14), -22), hz=24000, kb=64, at='point', lufs=-15, near=4, far=180, fade=.25)
ROUNDS['jet'] = ('poseidon', jet_)
FIRST['poseidon'] = 'trident'; AWAY['poseidon'] = dict(flood_call=['flood_call_far', 45])

# ---------- Talos ----------
AN = lambda n, r, hi=2600, d=.72, o=.4: one(fade(vs('Anvil_Hit1_v%d' % n, 0, d * r, r, 55, hi, .001, o), .001, o)); PAN = lambda n, r, hi=2600, d=.72, o=.4: one(cut('oga:33-metal-clang-sounds-cast-iron-pans/cast iron clangs - Marker #%d' % n, .0, d * r, r, 55, hi, 0, .001, o)); DULL = lambda n, r=.5, hi=2600, d=.6: one(O(MT % ('dull_metal_collision_%02d' % n), r=r, lo=50, hi=hi, d=d, o=d * .5)); BOW = lambda k, a, d, r, hi=3000, i=.1, o=.4: one(cut('vs:' + k, a, d * r, r, 45, hi, 0, i, o)); HOUSE = 'oga:general-household-sound-effects/'
SOLE = lambda n: one(band(lay((0, one(boom(n % 4, .85, 170, .4)), -4), (0, one(K('impact/footstep_concrete_00%d' % (n % 5), r=.5, lo=80, hi=2600, d=.3, o=.12)), 0), (0, one(K('impact/impactSoft_heavy_00%d' % (n % 5), r=.7, lo=60, hi=900, d=.3, o=.14)), -3)), 55, None))
@of('talos')
def treads():
    """three and a half meters of hollow bronze that walk: a heavy sole, and the shell that rings after it: an anvil at a fifth of its speed, dull sheet metal. On asphalt with grit, on a lawn, in gravel, over shingles"""
    U = (.20, .265, .172, .232, .29, .186); shell = lambda n: one(lay((0, AN(1 + n % 3, U[n]), 0), (.004, DULL((3, 1, 9, 12, 3, 1)[n]), 2))); H = hooves(); st = lambda w, n, r: one(speed(H[w][n % len(H[w])], r)); P = lambda n, g, *x: go(.8, ((0, SOLE(n), 0), (0, shell(n), g)) + x, .001, .35)
    put('talos', 'talos_step', [P(n, -2, (.004, st('stone', n, .7), -12)) for n in range(6)], (-18, 3.5, 320, .04)); put('talos', 'talos_step_grass', [P(n, -6, (0, st('earth', n, .7), -4), (.01, one(O('20-rustles-dry-leaves/rustle%02d' % (2, 9, 13, 17, 19, 6)[n], d=.4, r=.6, lo=200, hi=4500, i=.006, o=.25)), -12)) for n in range(6)], (-20, 3.5, 260, .05))
    put('talos', 'talos_step_gravel', [P(n, -4, (0, st('gravel', n, .7), -1), (.03, st('gravel', n + 2, .6), -6)) for n in range(6)], (-18, 3.5, 300, .05)); put('talos', 'talos_step_shingle', [P(n, -4, (0, st('sand', n, .75), -8), (0, one(O(MW + 'wood_hit_0%d' % (9, 4, 9, 4, 9, 4)[n], lo=50, hi=600, d=.4, r=.5, o=.2)), -2), (.03, one(O(MW + 'wood_cracking_0%d' % (1 + n % 4), r=.6, lo=90, hi=2600, d=.4, o=.25)), -9)) for n in range(6)], (-17, 3.5, 320, .05))
def bend_(x, *p): return one(bend(x, p))
@of('talos')
def bronzes():
    """his voice: a cymbal that somebody bows, at a third of its speed, which opens and closes like a throat, over a drum skin that is rubbed. His joints: the same bow, short, and a file. A blow on him: a gong and an anvil"""
    T = lambda k, a, d, r, up: bend_(BOW(k, a, d + .5, r, 4200, .25, .6), (0, up), (.5, 1.), (d * .7, 1.02), (d + .5, .9))[:int(d * SR)]; skin = lambda a, d, r=1.: one(cut('vs:bassdrum_rub3_v1', a, d * r, r, 40, 900, 0, .25, .7)); mouth = lambda x, d: dark(wave(x, ((0, .1), (.35, .8), (d * .5, 1), (d * .8, .7), (d, 0))), ((0, 420), (.55, 3400), (d * .55, 2600), (d, 420))); Q = space(2., 70, 1500, .06, .7)
    X = [fade(rolled(mouth(lay((0, T(k, a, 2.5, r, u), 0), (0, skin(b, 2.5), -4), (.05, T(k2, a2, 2.3, r2, u), -7)), 2.5), Q, -9), .03, .7)[:int(3.0 * SR)] for k, a, r, u, b, k2, a2, r2 in (('susCymb1-bow-1', 2.6, .33, .86, .9, 'susCymb1-bow-3', 5.2, .25), ('susCymb1-bow-3', 5.0, .30, .90, 2.6, 'susCymb1-bow-1', 3.0, .28), ('susCymb1-bow-1', 3.1, .27, .84, 4.4, 'susCymb1-bow-4', 3.6, .22))]
    put('talos', 'talos_call', X, (-12, 7, 600, .03)); put('talos', 'talos_call_far', [fade(hall(band(x, 80, 1500), 1.4, -7, 100, 1300), .03, .9)[:int(3.6 * SR)] for x in X], (-16, 25, 1100, .03))
    hinge = lambda a, d, r: one(cut('oga:creaky-door-hinge-spooky/creaky_door_hinge', a, d * r, r, 300, 5500, 0, .03, .2)); tree = lambda a, d: one(cut('oga:tree-creaking/tree_creak', a, d * .9, .9, 200, 5000, 8, .03, .2)); squeak = lambda n, a, d, r: one(cut('oga:' + MW + 'wood_squeak_0%d' % n, a, d * r, r, 200, 6000, 0, .03, .15)); C1, C2 = 'susCymb1-scrape1_v1', 'susCymb1-scrape2_v1'
    put('talos', 'bronze_creak', [go(d, x, .02, .2) for d, x in ((.55, ((0, squeak(1, 0, .53, .87), 0), (0, BOW(C2, 0, .53, .33, 4500, .05, .25), -9))), (.55, ((0, squeak(1, 0, .54, .99), 0), (0, BOW(C2, 0, .54, .37, 4500, .05, .25), -8))), (.8, ((0, squeak(1, .01, .79, .58), 0), (0, BOW(C2, 0, .79, .33, 4500, .05, .25), -4))), (.73, ((0, hinge(2.11, .73, .88), 0), (0, BOW(C2, 0, .73, .39, 3500, .05, .25), -4))), (.58, ((0, hinge(2.33, .58, 1.03), 0), (0, BOW(C1, 0, .58, .28, 3500, .05, .25), -5), (0, tree(2.72, .58), -8))), (.56, ((0, squeak(2, .03, .54, .61), 0), (0, BOW('susCymb1-bow-1', 3.4, .54, .36, 4500, .05, .25), -7))))], (-24, 2.5, 90, .06))
    put('talos', 'bronze_hit', [go(1.25, ((0, one(cut('vs:gongHit_f', 0, 1.25 * g, g, 60, 5000, 0, .001, .8)), -4), (0, AN(1 + n % 3, v, 4500, 1.1, .7), -2), (0, DULL((7, 11, 12, 5)[n], .6, 3500), 0), (0, one(boom(n, .8, 150, .4)), -3)), .001, .7) for n, (g, v) in enumerate(((.8, .38), (.65, .45), (.95, .33), (.72, .52)))], (-13, 4, 320, .05))
TICKS = []; PINGS = 'oga:31-pings-and-metal-filing-sounds/pings_and_scrapes/pings and scrapes/pings and scrapes - Marker #%d'
def ticks_():
    """metal that ticks because it grows hot or cold: the first fortieth of a second of single pings"""
    x = [T_.load(PINGS % n, 0, .1) for n in (30, 11, 25, 12, 21)]
    if not TICKS: TICKS.extend(one(fade(band(y[:int(.025 * SR)], 400, 5200), .0006, .015)) for y in x)
    return TICKS
def ticking(L, n, seed, when, db=(-14, 0), r=(.9, 1.4)): q = np.random.default_rng(seed); W = ticks_(); return [(float(t), speed(W[int(q.integers(len(W)))], float(q.uniform(*r))), float(q.uniform(*db))) for t in L * when(np.sort(q.uniform(0, 1, n)))]
def heat(L, seed, torch=.8, fan=0): F = [raw('bb:Fans and Drones/Furnace Fan', a, 6., .5, 38, 1400) for a in (1, 6)]; T = [raw('oga:ogazuhl-sound-effects/ogazuhl_sndfx_0/ogazuhl_sndfx/torchBurning', a, 8., torch, 70, 9000) for a in (4, 15, 32)]; W = [raw('esc:4-181563-A', .1, None, .6, 60, 7000)]; return one(weave(L, F, seed) * G(fan) + weave(L, T, seed + 1) * G(-1) + weave(L, W, seed + 2) * G(-3))
FRY = lambda a, d, r=1., lo=300: one(cut(HOUSE + 'fryingpan01', a, d * r, r, lo, None, 0, .004, .3)); STEAM = lambda n, d, r=.8: one(cut('oga:steam-release-sounds/steam_hisses/steam hisses - Marker #%d' % n, .0, d * r, r, 250, None, 0, .003, .4))
@of('talos')
def furnaces():
    """the heat in him: the fan of a real furnace at half its speed, a torch and a fire that grow over it, metal that ticks, air that is drawn in. After 2.4 s it breaks out of him. And how it goes out"""
    draw = lambda n, d: one(wave(rev(cut('esc:5-117773-A', .6 + n, d, .9, 160, 4500, 0, .01, .02)), ((0, .05), (d * .8, 1), (d / .9, 0)))); T = lambda u: u ** .6; q = np.array
    put('talos', 'talos_heat', [go(1.75, [(0, dark(wave(heat(1.9, 520 + n, .9, -7), ((0, .1), (.55, .8), (1.0, 1), (1.7, .5))), ((0, 700), (.6, 8000), (1.7, 4000))), 0), (0, draw(n, .55), -3), (.30, FRY((44.5, 25.8)[n], 1.25, .8), -4), (0, BOW('susCymb1-bow-%d' % (3, 1)[n], (5.4, 3.2)[n], 1.7, .3, 1800, .5, .7), -8)] + [(t, x, d - 8) for t, x, d in ticking(1.4, 12, 530 + n, T)], .02, .6) for n in range(2)], (-19, 2.5, 110, .03))
    big = dark(wave(heat(4.6, 540, .62), ((0, .05), (1.2, .35), (2.3, .75), (2.45, 1.), (3.2, .85), (4.4, .3))), ((0, 350), (1.6, 2200), (2.4, 9500), (4.4, 3500))); out = one(wave(cut('oga:catching-fire/flame_0', 0, .44, .32, 60, 7000, 0, .02, .6), ((0, .4), (.2, 1), (1.3, 0)))); gong = dark(BOW('susCymb1-bow-1', 2.9, 4.2, .25, 2600, 1.8, 1.4), ((0, 300), (2.3, 2600), (4.2, 700)))
    put('talos', 'talos_glow', [go(4.5, [(0, big, 0), (0, gong, -5), (1.55, draw(2, .8), -5), (2.36, out, -1), (2.38, one(boom(1, .5, 110, 1.5)), -2)] + [(t, x, d - 7) for t, x, d in ticking(3.9, 44, 550, lambda u: u ** .7)], .05, 1.)], (-13, 5, 300, 0), True)
    cool = dark(wave(heat(3.6, 560, .7), ((0, 1), (.7, .5), (1.8, .18), (3.3, 0))), ((0, 6000), (1., 1500), (3.3, 400))); put('talos', 'talos_cool', [go(3.4, [(0, cool, 0), (.1, one(wave(STEAM(4, 1.8, .7), ((0, .3), (.4, 1), (2.2, 0)))), -9), (.2, one(wave(FRY(34.3, 2.6, .8), ((0, .2), (.5, 1), (2.6, 0)))), -9)] + [(t, x, d - 9) for t, x, d in ticking(3.1, 22, 570, lambda u: u ** 1.3)], .1, .7)], (-24, 3, 90, 0), True)
    put('talos', 'sizzle', [go(1.15, ((0, one(cut(HOUSE + 'fryingpan01', a, .92, .8, 150, None, 0, .02, .45)), 0), (0, STEAM(1 + n, .8, .8), -13)), .012, .5) for n, a in enumerate((44.5, 25.8, 34.3, 10.5))], (-22, 2, 90, .05))
    put('talos', 'quench', [go(1.8, ((0, one(SL('splash_%02d' % (13, 14)[n], (.62, .75)[n], 1.2, .4, 80, 9000)), -1), (.05, one(wave(FRY((44.5, 34.3)[n], 1.7, .7, 160), ((0, .5), (.12, 1), (.6, .7), (1.7, .1)))), 0), (.10, one(fade(STEAM((3, 5)[n], 1.4, .6), .15, .8)), -5), (.2, one(SL('bubble_01', .6, 1.2)), -12)), .002, .8) for n in range(2)], (-16, 3, 180, .04))
def inside():
    """the fire in his chest while he is hot, a round"""
    L = 9.2; y = heat(L, 580, .66); return dict(x=calm_(y + one(circle(L, [(x, t, d) for t, x, d in ticking(L, 26, 590, lambda u: u)])) * G(-17), -28), hz=22050, kb=56, at='point', lufs=-21, near=4, far=130, fade=.8)
ROUNDS['furnace'] = ('talos', inside)
def boulders(kit):
    """a boulder that is torn out of the ground: the turf breaks, roots, earth that falls off it. A boulder that comes down, on earth and on the road"""
    W = soil_(); R = rubble_(); root = lambda n: one(O(MW + 'wood_cracking_0%d' % (1 + n % 4), r=.7, lo=110, hi=4500, d=.6, o=.25)); fall = lambda n, r=.55, hi=5000: one(O(BFH + 'rock_falling_0%d' % (3, 8, 4, 6, 7, 3)[n % 6], r=r, lo=45, hi=hi, d=1., o=.5)); dull = lambda n: one(O(HT % (26, 2, 29, 26, 7, 8)[n % 6], r=(.5, .55, .5, .43, .5, .5)[n % 6], lo=40, hi=800, d=.5, o=.3)); deep = lambda n: one(band(boom(n % 4, .62, 150, .9), 45, None))
    put(kit, 'rock_out', [go(1.4, ((0, low_crack(1 + n % 2, .6), -9), (0, one(grit(.55, 30, (603, 601, 602)[n], W, (-10, 0), (.5, .9), lambda u: u ** .7)), 0), (.05, root(n), -6), (.18, root(n + 1), -8), (.32, deep(n), -6), (.40, one(grit(.9, 26, 610 + n, W + R, (-14, 0), (.5, 1.), lambda u: u ** 1.5)), -5)), .003, .45) for n in range(3)], (-14, 3.5, 220, .05))
    put(kit, 'boulder_land', [go(1.4, ((0, deep(n), -4), (0, dull(n), 0), (0, fall(n, .55, 3500), -3), (.05, one(grit(.8, 22, 620 + n, W, (-14, 0), (.5, .9), lambda u: u ** 1.5)), -7)), .001, .6) for n in range(6)], (-11, 5, 380, .05))
    put(kit, 'boulder_road', [go(1.5, ((0, deep(n + 1), -5), (0, low_crack((0, 1, 2, 1)[n], .52 + .05 * n), 0), (0, one(O('breaking-rock/rock_break_0', r=.5 + .04 * n, lo=45, hi=6000, d=1., o=.5)), 0), (.12, fall(n, .7, 7000), -5), (.08, one(grit(1.1, 26, 630 + n, R, (-14, 0), (.6, 1.1), lambda u: u ** 1.6)), -7)), .001, .6) for n in range(4)], (-10, 5, 420, .05))
@of('talos')
def rocks_():
    """his boulders, and the moment one leaves his hand: air, and bronze that creaks"""
    boulders('talos'); wh = lambda n: one(peak(cut('bb:Organic Wooshes/Twirl %d' % (1 + n), .3, .42, .42, 60, 3600, 0, .08, .3), .24)); put('talos', 'talos_throw', [go(.95, ((0, wh(n), 0), (.0, BOW('susCymb1-bow-%d' % (2, 4, 1)[n], (1., 4.3, 3.7)[n], .4, .42, 3500, .04, .2), -8), (.04, one(boom(n, .75, 130, .5)), -6), (.02, DULL((9, 3, 1)[n], .45, 1800), -7)), .01, .3) for n in range(3)], (-17, 3, 150, .05))
FIRST['talos'] = 'talos_step'; AWAY['talos'] = dict(talos_call=['talos_call_far', 45])

# ---------- Bigfoot ----------
TROLL = 'oga:big-scary-troll-sounds/troll-%s_0'; RUSTLE = lambda n, r, d=.5, hi=5000, i=.01, o=.25: one(O('20-rustles-dry-leaves/rustle%02d' % n, d=d, r=r, lo=180, hi=hi, i=i, o=o)); THROAT = lambda a, d, r, hi=4200, w='roars', i=.03, o=.35: one(cut(TROLL % w, a, d, r, 48, hi, 0, i, o))
@of('bigfoot')
def strides():
    """bare feet half a meter long, and hardly to be heard: a soft sole, its weight, and what gives way under it"""
    sole = lambda n: one(wave(band(lay((0, one(K('impact/footstep_carpet_00%d' % (n % 5), r=(.70, .80, .66, .86, .75, .92)[n], lo=60, hi=2200, d=.4, o=.16)), 0), (.004, one(K('impact/impactSoft_heavy_00%d' % ((n + 2) % 5), r=(.8, .72, .9, .76, .84, .7)[n], lo=60, hi=900, d=.3, o=.14)), (-4, -2, -6, -3, -5, -1)[n])), 85, None), ((0, 1), (.09, .8), (.2, .2), (.45, 0)))); H = hooves(); st = lambda w, n, r: one(speed(H[w][n % len(H[w])], r)); P = lambda n, *x: go(.52, ((0, sole(n), 0),) + x, .003, .2)
    put('bigfoot', 'foot_asphalt', [P(n, (.004, st('stone', n, .9), -14)) for n in range(6)], (-27, 2.5, 80, .06)); put('bigfoot', 'foot_grass', [P(n, (0, st('earth', n, .8), -9), (.01, RUSTLE((2, 9, 2, 9, 5, 4)[n], (.75, .7, .85, .8, .7, .7)[n], .4, 5000, .02, .2), -5)) for n in range(6)], (-28, 2.5, 80, .06))
    put('bigfoot', 'foot_gravel', [P(n, (0, st('gravel', n, .8), 0), (.03, st('gravel', n + 3, .7), -7)) for n in range(6)], (-25, 2.5, 100, .06)); put('bigfoot', 'foot_shingle', [P(n, (0, st('sand', n, .85), -7), (0, one(O(MW + 'wood_hit_0%d' % (9, 4, 9, 4, 9, 4)[n], lo=60, hi=600, d=.3, r=.6, o=.14)), -4), (.03, one(O(MW + 'wood_cracking_0%d' % (1 + n % 4), r=.7, lo=110, hi=2600, d=.3, o=.2)), -13)) for n in range(6)], (-25, 2.5, 100, .06))
def forest(x, db=-8, sec=1.9): return rolled(x, space(sec, 220, 2600, .10, 1.7, 4.6), db)
def woods(x, db=-14, hi=2600):
    """what the woods give back of a short blow: trunk after trunk, each farther off and duller"""
    return lay((0, x, 0), *[(t, band(x, 140, hi * (1 - .16 * i)), db - g) for i, (t, g) in enumerate(((.115, 0), (.19, 2), (.31, 4), (.47, 8), (.66, 12)))])
@of('bigfoot')
def callers():
    """a branch as thick as an arm that strikes a trunk, once or twice, and the woods answer. His call: a man who sings one long oo, whose throat is made larger, up from a growl; and his roar and his grunts: somebody who plays a troll, very well, slowed, over a bear"""
    chop = lambda r: one(fade(band(speed(hits('oga:tree-chop-fall-thud/chop-tree-fall', .4, 1, gap=.2, up=8, under=-20, lo=80, o=.2)[0], r), 80, 5000), .001, .15)); ck = lambda r: one(O(WD + 'crack02.mp3', r=r, lo=150, hi=6000, d=.2, o=.12)); wh = lambda n, r: one(O(MW + 'wood_hit_0%d' % n, r=r, lo=80, hi=4500, d=.3, o=.15)); log = lambda n, r=1.: one(go(.6, ((0, chop(r), 0), (0, ck(.96 * r), -9)) if n == 0 else ((0, wh(4, .67 * r), 0), (0, ck(.61 * r), -4)) if n == 1 else ((0, chop(.87 * r), 0), (0, one(K('impact/impactWood_heavy_002', r=.73 * r, lo=90, hi=5000, d=.3, o=.14)), -4)) if n == 2 else ((0, wh(1, .97 * r), 0), (0, ck(.86 * r), -4)), .001, .25))
    X = [go(1.0, x, .001, .4) for x in (((0, log(0), 0),), ((0, log(1), 0), (.42, log(1, .97), -2)), ((0, log(2), 0),), ((0, log(3), 0), (.36, log(3, 1.03), -1)))]; put('bigfoot', 'wood_knock', [fade(woods(x)[:int(1.6 * SR)], .001, .6) for x in X], (-15, 5, 500, .03)); put('bigfoot', 'wood_knock_far', [fade(woods(band(x, 150, 1900), -8, 1500)[:int(1.9 * SR)], .001, .7) for x in X], (-19, 25, 900, .03))
    man = 'vox:763894'; h = track(T_.load(man), 120, 240); a0 = h[0][0] + .4
    def whoop(f0, f1, T, shape, throat, g, a): u = np.arange(0, T, .01); w = f0 + (f1 - f0) * np.clip(u / (T * .88), 0, 1) ** shape; y = one(wave(one(relay(T_.load(man), h, [(float(p), float(v)) for p, v in zip(u, w)], [(0, a0), (T, a0 + T)], throat)), ((0, 0), (.12, .5), (T * .7, 1), (T * .95, .9), (T, 0)))); r = one(fade(band(speed(T_.load(TROLL % 'roars')[int(a * SR):int((a + T * .7) * SR)], .7), 90, 2600), .1, .15))[:len(y)]; return fade(forest(one(band(np.tanh(one(lay((0, y, 0), (.02, wave(r, ((0, .2), (T * .7, 1), (T, .1))), g))) * .6), 80, 4500)), -9)[:int((T + 1.1) * SR)], .02, .7)
    W = [whoop(117, 337, 1.38, 2.3, .81, -4, 0), whoop(105, 259, 1.48, 2.6, .85, -10, 3.55), whoop(124, 326, 1.4, 2.7, .8, -4, 7.)]; put('bigfoot', 'whoop', W, (-14, 6, 600, .03)); put('bigfoot', 'whoop_far', [fade(forest(band(x, 120, 1400), -4, 2.6), .03, .9)[:int(3. * SR)] for x in W], (-18, 25, 1100, .03))
    bear = lambda n, r: one(fade(band(speed(T_.load('oga:bear-growls/bear_0%d' % n), r), 45, 2200), .05, .5)); R = [go(2.3, ((0, THROAT(a, d, r), 0), (.10, bear(1 + n % 2, .55), -7), (d / r * .55, THROAT(a2, d2, r * 1.05), -4)), .02, .5) for n, (a, d, r, a2, d2) in enumerate(((1.85, 1.15, .72, 9.4, .8), (.05, 1.05, .66, 5.35, 1.), (7.05, 1.65, .8, 3.6, .9)))]; put('bigfoot', 'ape_roar', [fade(forest(x, -13), .02, .5)[:int(2.6 * SR)] for x in R], (-11, 5, 480, .03)); put('bigfoot', 'ape_roar_far', [fade(forest(band(x, 90, 1700), -5, 2.4), .02, .9)[:int(3.3 * SR)] for x in R], (-15, 20, 900, .03))
    put('bigfoot', 'ape_grunt', [go(.75, ((0, THROAT(a, d, r, 3200, w, .02, .2), 0),), .01, .2) for a, d, r, w in ((21.7, .55, .8, 'idle-noises'), (19.05, .55, .8, 'idle-noises'), (6.95, .5, .75, 'idle-noises'), (9.4, .45, .7, 'roars'))], (-24, 2.5, 90, .05))
def flights(kit):
    """a boulder that leaves two hands, and one that comes down out of the sky: air, lower and louder the nearer it is"""
    tw = lambda n, a, r=.45: one(peak(cut('bb:Organic Wooshes/Twirl %d' % n, a, .36, r, 70, 4200, 0, .06, .3), .2)); puff = lambda n: one(blow_(n, .8)); st = lambda a, d: one(cut('esc:5-117773-A', a, d, 1.1, 110, 7000, 0, .01, .02))
    put(kit, 'hurl', [go(.72, ((0, tw(1 + n, .25 + .05 * n), 0), (.0, one(cut('oga:202-more-sound-effects/Cloth_0%d' % (2 + n % 2), .2 * n, .3, .7, 160, 4000, 0, .02, .15)), -8), (.05, puff(n), -9)), .01, .25) for n in range(4)], (-19, 3, 130, .05))
    wh = lambda n: one(bend(cut('bb:Organic Wooshes/Whistle %d' % n, 0, .5, .5, 160, 5000, 0, .1, .02), ((0, 1.25), (.9, .72)))); put(kit, 'boulder_whistle', [go(.92, ((0, wave(bend(st(.4 + n, 1.3), ((0, 1.3), (.9, .7))), ((0, .03), (.5, .3), (.86, 1), (.92, .7))), 0), (0, wave(wh((2, 5, 3)[n]), ((0, .1), (.5, .5), (.86, 1), (1.2, .5))), -5)), .03, .05) for n in range(3)], (-17, 6, 260, .05), True)
@of('bigfoot')
def hides():
    """he steps against a tree and is gone: fur on bark, leaves that close behind him. And out again: leaves, a twig, his breath"""
    boulders('bigfoot'); flights('bigfoot'); fur = lambda n, a, d, r=.7: one(cut('oga:202-more-sound-effects/Cloth_0%d' % (2 + n % 2), a, d * r, r, 180, 4200, 0, .08, .2)); bark = lambda n, a: one(swell(cut('oga:scrapes/scrape-%d' % (1 + n), a, .4, .8, 200, 5000), .05, .2)); twig = lambda n: one(O(MW + 'wood_cracking_0%d' % (1 + n), r=1.05, lo=250, hi=9000, d=.15, o=.1))
    put('bigfoot', 'hide', [go(1.05, ((0, fur(n, .1 + .2 * n, .6), -1), (.08, bark(n, .1), -9), (.10, RUSTLE(2, (.7, .64, .58)[n], .8, 7000, .14, .35), 0), (.42, RUSTLE((9, 2, 9)[n], (.62, .75, .8)[n], .5, 4500, .12, .3), -8)), .03, .4) for n in range(3)], (-26, 2, 60, .05)); put('bigfoot', 'unhide', [go(1.05, ((0, (one, one, rev)[n](RUSTLE((2, 9, 2)[n], (.85, .8, .95)[n], .8, 9000, .05, .3)), 0), (.12, twig(n), -9), (.15, fur(n + 1, .15, .5), -5), (.34, one(blow_(n, .75)), -10)), .015, .4) for n in range(3)], (-23, 2, 80, .05))
FIRST['bigfoot'] = 'boulder_road'; ALSO['bigfoot'] = dict(rock_wrench='rock_out'); AWAY['bigfoot'] = dict(wood_knock=['wood_knock_far', 45], whoop=['whoop_far', 45], ape_roar=['ape_roar_far', 45])

# ---------- the Cyclops ----------
HOME_ = {}
def homes():
    """the houses that come down in the street, as game.py makes them: groans, cracks that come faster and faster, then the mass"""
    old = dict(G_.B); G_.ruin(); R = [x.copy() for x in G_.B['collapse']]; G_.B.clear(); G_.B.update(old); return R
@of('cyclops')
def giants():
    """five meters of man: soles as wide as a door, and the ground that gives way a little. And the stomp: the road breaks under it, stones hop, and it rolls away through the ground"""
    sole = lambda n: one(band(lay((0, one(boom((0, 1, 2, 1, 0, 2)[n], .72, 160, .4)), -5), (0, one(K('impact/footstep_concrete_00%d' % (n % 5), r=.40, lo=70, hi=2200, d=.4, o=.16)), 0), (0, one(O(HT % (26, 2, 29, 7, 8, 26)[n], r=.55, lo=50, hi=900, d=.4, o=.2)), -3)), 50, None)); H = hooves(); st = lambda w, n, r: one(speed(H[w][n % len(H[w])], r)); W = rubble_(); P = lambda n, *x: go(.8, ((0, sole(n), 0),) + x, .001, .32)
    put('cyclops', 'giant_asphalt', [P(n, (0, one(band(low_crack((0, 2, 3)[n % 3], .64 - .02 * n), 50, 3200)), -9), (.05, one(band(grit(.45, 10, 700 + n, W, (-12, 0), (.55, .85)), 90, 4000)), -13)) for n in range(6)], (-17, 3.5, 320, .05)); put('cyclops', 'giant_grass', [P(n, (0, st('earth', n, .6), -3), (.02, RUSTLE((2, 9, 2, 9, 5, 4)[n], .62, .5, 4500, .02, .25), -9)) for n in range(6)], (-19, 3.5, 260, .05))
    put('cyclops', 'giant_gravel', [P(n, (0, st('gravel', (0, 1, 2, 5, 4, 0)[n], (.6, .6, .6, .64, .6, .55)[n]), 0), (.05, st('gravel', n + 2 + (n == 1), .55), -5)) for n in range(6)], (-17, 3.5, 300, .05)); put('cyclops', 'giant_shingle', [P(n, (0, st('sand', n, .7), -8), (0, one(O(MW + 'wood_hit_0%d' % (9, 4, 9, 4, 9, 4)[n], lo=50, hi=600, d=.4, r=.46, o=.2)), -1), (.02, one(O(MW + 'wood_cracking_0%d' % (1 + n % 4), r=.66, lo=90, hi=3500, d=.5, o=.3)), -10)) for n in range(6)], (-17, 3.5, 320, .05))
    deep = lambda n: one(boom(n, .5, 150, 1.3)); far = lambda n: one(fade(cut('esc:' + ('5-156999-C', '4-161519-A', '5-156999-B')[n], (.4, 1.3, .5)[n], 1.8, .75, 34, 260), .02, 1.2)); put('cyclops', 'stomp', [go(2.0, ((0, deep(n), -3), (0, sole(n), 0), (0, one(low_crack((0, 2, 3)[n], .55)), 0), (.02, one(O('breaking-rock/rock_break_0', r=.5 + .05 * n, lo=50, hi=6000, d=1., o=.5)), -3), (.10, one(grit(1.4, 40, 710 + n, W, (-14, 0), (.6, 1.2), lambda u: u ** 1.7)), -6), (.04, far(n), -6)), .001, .8) for n in range(3)], (-8, 6, 520, .03))
@of('cyclops')
def giant_voice():
    """a man who yells, at half his speed, with a troll and a bear in the same chest"""
    def man(k): x = quiet(T_.load('oga:male-gruntyelling-sounds/' + k), 8); e = rms(x, .03); return x[max(0, int(np.argmax(e > e.max() * .25) / len(e) * len(x)) - int(.03 * SR)):]     # from where he really begins
    yell = lambda k, r, L=2.6: one(fade(band(speed(man(k), r)[:int(L * SR)], 60, 5000), .02, .5)); bear = lambda n, r: one(fade(band(speed(T_.load('oga:bear-growls/bear_0%d' % n), r), 40, 2500), .05, .6))
    R = [go(2.7, ((0, yell(k, r), 0), (0, THROAT(a, 2.6 * u, u, 4000, 'roars', .05, .6), g), (.05, bear(b, v), h)), .02, .6) for k, r, a, u, g, b, v, h in (('3yell11', .6, 6.1, .47, -5, 1, .44, -14), ('3yell14', .59, 3.5, .57, -5, 2, .55, -3), ('3yell9', .46, 3.2, .55, -10, 2, .49, -8))]
    put('cyclops', 'cyclops_roar', [fade(rolled(x, space(1.8, 90, 2000, .07, .6), -11), .02, .6)[:int(3.0 * SR)] for x in R], (-9, 6, 560, .03)); put('cyclops', 'cyclops_roar_far', [fade(hall(band(x, 80, 1600), 1.4, -7, 100, 1400), .02, .9)[:int(3.7 * SR)] for x in R], (-14, 25, 1000, .03))
    put('cyclops', 'cyclops_grunt', [go(.95, ((0, one(fade(band(speed(man(k)[int(a * SR):int((a + d) * SR)], r), 70, 3800), .02, .3)), 0), (.01, THROAT(b, .5, .58, 2600, 'idle-noises', .03, .3), -5)), .01, .3) for k, a, d, r, b in (('3yell11', .0, .5, .55, 21.7), ('3yell9', .05, .5, .52, 19.05), ('yell11', .0, .5, .5, 6.95), ('3yell14', .1, .5, .5, 14.2))], (-20, 3, 130, .05))
@of('cyclops')
def lifts():
    """a bus that is picked up: it groans, seats and panes rattle, springs. A house that he takes hold of: beams, cracks. Then it is torn out of its ground: the walls let go of the earth, pipes break, water runs, and earth falls out from under it. And it comes down again"""
    boulders('cyclops'); flights('cyclops'); sheet = lambda n, r, d=.8: one(O(MW + 'metal_sheet_0%d' % n, r=r, lo=70, hi=5000, d=d, o=d * .5)); spring = lambda n, r: one(O('spring-sounds/door spring - Region #%d' % n, r=r, lo=120, hi=5000, d=.9, o=.4)); hinge = lambda a, d, r: one(cut('oga:creaky-door-hinge-spooky/creaky_door_hinge', a, d * r, r, 200, 4500, 0, .05, .3)); pane = lambda k, a, d: one(cut('esc:' + k, a, d, .9, 400, None, 0, .01, .3)); drag = lambda n, a: one(swell(cut('oga:scrapes/scrape-%d' % n, a, .9, .5, 80, 4000), .1, .5))
    put('cyclops', 'bus_lift', [go(2.0, ((0, DULL((7, 11)[n], .5, 3000, .9), -2), (0, one(boom(n, .7, 140, .6)), -6), (.05, BOW('susCymb1-bow-%d' % (1, 3)[n], (3.2, 5.6)[n], 1.6, .36, 3500, .3, .6), -8), (.10, drag(1 + n, .1), -3), (.18, hinge((2.0, 2.3)[n], 1.1, .8), -4), (.30, sheet(3 + n, .5), -5), (.25, pane(('2-173559-A', '2-112213-A')[n], (.1, .53)[n], 1.2), -15), (.55, spring(1 + n, .7), -9), (.85, DULL((3, 9)[n], .6, 3500, .6), -6), (1.1, spring(4 + n, .6), -11)), .003, .5) for n in range(2)], (-13, 5, 260, .04))
    H = homes(); W = soil_(); R = rubble_(); water = one(dark(wave(weave(3.4, [raw(CLOUDBURST, .05, 4.7, 1.1, 150, None)], 720, .8), ((0, 0), (.25, 1), (1.6, .6), (3.2, .2))), ((0, 9000), (3.2, 5000)))); root = lambda n: one(O(MW + 'wood_cracking_0%d' % (1 + n % 4), r=.55, lo=80, hi=4000, d=.9, o=.4)); pipe = lambda n: one(O(MT % ('dull_metal_collision_%02d' % (3, 9)[n % 2]), r=.42, lo=50, hi=2400, d=1., o=.5))
    beam = lambda a, d, u: one(O('tree-creaking/tree_creak', a=a, d=d, r=u, lo=60, hi=4000, dn=10, i=.12, o=.5)); snap = lambda n, u: one(O(WD + 'crack%02d.mp3' % n, r=u, lo=70, hi=8000, d=1., o=.35))
    put('cyclops', 'house_creak', [go(1.75, [(0, beam(.1 + 1.6 * v, 1.0, .5), -1), (.35, beam(3.4 + .8 * v, .9, .42), 0), (.72, beam(1.9 + 2.4 * v, .7, .6), -2), (.1, one(fade(cut('esc:5-156999-C', .4 + v, 1.3, .7, 32, 220), .4, .9)), -8)] + [(t, snap(c, u), g) for t, c, u, g in C], .05, .5) for v, C in enumerate((((.17, 4, .62, -6), (.61, 1, .7, -4), (.80, 7, .66, -7), (1.22, 9, .58, -2)), ((.31, 8, .6, -5), (.48, 2, .72, -7), (.99, 6, .62, -2))))], (-15, 5, 220, .03))
    out = lambda v: go(4.4, [(0, one(fade(H[v][int((1.45, 1.1)[v] * SR):][:int(3.2 * SR)], .001, 1.8)), -4), (0, one(low_crack(2 * v, .5)), 0), (0, one(boom(v, .5, 140, 1.3)), -4), (.02, one(grit(1.1, 46, 730 + v, W, (-10, 0), (.45, .85), lambda u: u ** .8)), 0), (.05, root(v), -4), (.20, pipe(v), -4), (.30, root(v + 1), -5), (.55, pipe(v + 1), -8), (.35, water, -11), (.45, one(band(grit(2.7, 240, 740 + v, W + R, (-24, -8), (.8, 1.6), lambda u: u ** 1.4), 90, 6000)), -6), (.35, beam(3.4 + .8 * v, 1., .42), -5), (.9, beam(.4 + 2 * v, 1.6, .5), -7), (1.9, beam(1.9 + 2.4 * v, 1.2, .55), -10), (.8, pane(('2-112213-B', '2-173607-A')[v % 2], (1.01, 0)[v % 2], 1.2), -17), (.2, one(fade(cut('esc:5-156999-C', .4, 2.4, .7, 32, 220), .1, 1.8)), -8)], .002, 1.2)
    put('cyclops', 'house_out', [out(0), out(1)], (-8, 7, 480, .02), True)
    put('cyclops', 'house_land', [go(3.9, ((0, one(fade(H[2][int(1.8 * SR):][:int(3.9 * SR)], .002, 1.)), 0), (0, one(boom(2, .45, 140, 1.6)), -1), (0, one(low_crack(1, .5)), -3), (.05, pane('2-173607-A', 0, 1.5), -9), (.18, pane('2-112213-B', 1.01, 1.4), -13), (.3, one(grit(2.6, 50, 750, R, (-16, 0), (.6, 1.1), lambda u: u ** 1.5)), -8)), .001, 1.2)], (-7, 7, 560, .02), True)
FIRST['cyclops'] = 'boulder_road'; ALSO['cyclops'] = dict(rock_wrench='rock_out'); AWAY['cyclops'] = dict(cyclops_roar=['cyclops_roar_far', 45])

K_.TITLE = TITLE
if __name__ == '__main__': K_.main()
