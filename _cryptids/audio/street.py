"""Every sound of the street.   nice -n 10 python3 -I _cryptids/audio/street.py [evening,wind ...]   (then street_check.py measures the result; with names only these rounds are made anew)
Nothing is synthesized: each sound is a recording that its maker gave to the public domain, cut, tuned up or down, filtered, and laid over others.
Writes to cryptids/audio: street.mp3 (all single sounds in a row), street_NAME.mp3 (the rounds that lie in the air), street.json (where each one lies, how loud, how far it carries) and street_credits.txt (every clip that was used).

Where the recordings come from (WORK = /home/claude/work, or the variable STREET_WORK):
  WORK/esc             github.com/karolpiczak/ESC-50; only clips that its LICENSE marks [CC0]. More of them in WORK/sounds/esc
  WORK/vsco            github.com/sgossner/VSCO-2-CE (CC0), only the bass drums, for weight
  WORK/sounds/oga*     github.com/zuujis-cc0/opengameart-sound-effect and -2 ... -12: OpenGameArt entries licensed CC0; README.md names maker and page of each
  WORK/sounds/lav      github.com/lavenderdotpet/CC0-Public-Domain-Sounds: the packs of Kenney, Benjamin Burnes and Team Forbidden, each with its own CC0 note
  WORK/sounds/blanket  the CC0 and public domain recordings of github.com/rafaelmardojai/blanket (SOUNDS_LICENSING.md) and github.com/codybrom/Blankie (Resources/sounds.json)
All were cloned with --filter=blob:none and a sparse checkout. They are untrusted files: hence python3 -I.
Left out on purpose: anything whose spectrum looks made by a machine (sirens, alarms, some electric effects), and every pack whose own text names another license."""
import glob, html, json, os, pathlib, re, subprocess, sys
from fractions import Fraction
import numpy as np
from scipy import signal
HERE = pathlib.Path(__file__).resolve(); OUT = HERE.parents[2] / 'cryptids' / 'audio'; WORK = pathlib.Path(os.environ.get('STREET_WORK', '/home/claude/work')); SND = WORK / 'sounds'; SR = 44100; USE = {}; NOW = ['']; RAW = {}

# ---------- who made it, and may we? ----------
ESC = {m[1]: (m[2], m[4], m[3]) for m in re.finditer(r'- \[(\S+?)\.ogg\]: clip derived from (.*?) \((http\S+)\) by (.*?) \[CC0\]', (WORK / 'esc' / 'LICENSE').read_text(errors='replace'))}
OGA = {}
for d in sorted(SND.glob('oga*')):
    t = (d / 'README.md').read_text() if (d / 'README.md').exists() else ''
    if 'licensed CC0' in t: OGA.update({m[1]: (html.unescape(m[2]), html.unescape(m[3]), m[4], d) for m in re.finditer(r'<b><a href="([^"]+)">(?!<img)(.*?)</a></b><br><sub>by (.*?) · <a href="([^"]+)">source', t)})
KEN = {'impact': ('kenney_impactsounds', 'Impact Sounds', 'https://kenney.nl/assets/impact-sounds'), 'rpg': ('kenney_rpgaudio', 'RPG Audio', 'https://kenney.nl/assets/rpg-audio')}
AIR = {'forest': ('blankie-forest.m4a', 'Wind_pine.wav', 'sinewave1kHz', 'https://freesound.org/s/202989/', 'CC0 1.0'), 'birds': ('birds.ogg', 'WoodThrushinMorningShawneeForestMay272012.wav', 'kvgarlic', 'https://freesound.org/s/156826/', 'CC0 1.0'), 'night': ('summer-night.ogg', 'Crickets Chirping At Night', 'Lisa Redfern', 'https://soundbible.com/2083-Crickets-Chirping-At-Night.html', 'public domain'), 'stream': ('stream.ogg', 'stream2.wav', 'gluckose', 'https://freesound.org/s/333987/', 'CC0 1.0')}
def find(k):
    """a short name of a recording -> (file, title, maker, page, license)"""
    w, n = k.split(':', 1)
    if w == 'esc': assert n in ESC, n + ' is not CC0'; f = (glob.glob(str(WORK / 'esc' / 'audio' / (n + '-*.wav'))) + glob.glob(str(SND / 'esc' / (n + '-*.wav'))))[0]; return f, *ESC[n], 'CC0 1.0'
    if w == 'oga':
        item, name = n.split('/', 1); t, by, url, d = OGA[item]; f = sorted((p for p in (d / item).rglob('*') if p.is_file() and '__MACOSX' not in str(p) and re.fullmatch(re.escape(name) + r'\.(flac|wav|aif|ogg|mp3)', p.name)), key=lambda p: '.flac .wav .aif .ogg .mp3'.split().index(p.suffix)); assert f, k; return str(f[0]), t + ' / ' + f[0].name, by, url, 'CC0 1.0'
    if w == 'ken': pack, name = n.split('/'); d, t, url = KEN[pack]; assert 'zero/1.0' in (SND / 'lav' / d / 'License.txt').read_text(errors='replace'); return str(SND / 'lav' / d / 'Audio' / (name + '.ogg')), t + ' / ' + name + '.ogg', 'Kenney', url, 'CC0 1.0'
    if w == 'bb': d, name = n.split('/'); p = next(x for x in (SND / 'lav').iterdir() if d in x.name); assert 'public domain (Creative Commons 0)' in (p / '_README.txt').read_text(errors='replace'); return str(p / (name + '.wav')), p.name + ' / ' + name + '.wav', 'Benjamin Burnes' + (' with NazdyNate' if 'Nazdy' in p.name else ''), 'https://gumroad.com/ben_burnes', 'CC0 1.0'
    if w == 'war': assert 'CC0 1.0' in (SND / 'lav' / 'warfork-cc0' / 'warfork_assets_cc0.txt').read_text(errors='replace'); return str(SND / 'lav' / 'warfork-cc0' / 'sounds' / 'players' / (n + '.ogg')), 'Warfork CC0 assets / players/' + n + '.ogg', 'Team Forbidden', 'https://github.com/lavenderdotpet/CC0-Public-Domain-Sounds/tree/main/warfork-cc0', 'CC0 1.0'
    if w == 'air': f, t, by, url, lic = AIR[n]; return str(SND / 'blanket' / f), t, by, url, lic
    if w == 'vs': return str(WORK / 'vsco' / 'Percussion' / (n + '.wav')), 'VS Chamber Orchestra: Community Edition / Percussion/' + n + '.wav', 'Versilian Studios', 'https://github.com/sgossner/VSCO-2-CE', 'CC0 1.0'
    raise KeyError(k)
def load(k, a=0, d=None):
    """one recording as a row of numbers, or only the d seconds of it from second a"""
    f, *c = find(k); USE.setdefault(k, [c, set()])[1].add(NOW[0]); read = lambda *cut: np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', *cut, '-i', f, '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True, check=True).stdout, np.float32)
    if d is not None and os.path.getsize(f) > 4e6: return read('-ss', str(a), '-t', str(d)).astype(np.float64)
    if k not in RAW: RAW[k] = read()
    x = RAW[k]; return x[int(a * SR):None if d is None else int((a + d) * SR)].astype(np.float64)

# ---------- the bench: small tools for cutting ----------
G = lambda db: 10 ** (db / 20)
def band(x, lo=None, hi=None, n=2):
    if lo: x = signal.sosfilt(signal.butter(n, lo, 'high', fs=SR, output='sos'), x)
    if hi: x = signal.sosfilt(signal.butter(n, hi, fs=SR, output='sos'), x)
    return x
def speed(x, r):
    """slower and lower (r below 1) or faster and higher, like a tape"""
    if abs(r - 1) < 1e-3: return x
    q = Fraction(1 / r).limit_denominator(160); return signal.resample_poly(np.concatenate([x, np.zeros(64)]), q.numerator, q.denominator)
def rms(x, w=.02, hop=None):
    n = max(1, int(w * SR)); h = int(hop * SR) if hop else n; c = np.concatenate([[0], np.cumsum(np.concatenate([x, np.zeros(n)]) ** 2)]); i = np.arange(0, max(1, len(x)), h); return np.sqrt((c[np.minimum(i + n, len(c) - 1)] - c[i]) / n + 1e-14)
def quiet(x, db=12, q=12):
    """takes the steady hiss of a recording down, gently: at most db"""
    f, t, Z = signal.stft(x, SR, nperseg=1024, noverlap=768); P = np.abs(Z) ** 2; N = np.percentile(P, q, axis=1, keepdims=True) * 2.2; g = np.sqrt(np.clip(1 - N / (P + 1e-20), G(-db) ** 2, 1)); g = signal.convolve2d(g, np.ones((3, 5)) / 15, mode='same', boundary='symm'); y = signal.istft(Z * np.maximum(g, G(-db)), SR, nperseg=1024, noverlap=768)[1]; return y[:len(x)] if len(y) >= len(x) else np.pad(y, (0, len(x) - len(y)))
def fade(x, i=.0015, o=.05): x = x.copy(); n = min(len(x), max(2, int(i * SR))); m = min(len(x), int(o * SR)); x[:n] *= np.sin(np.linspace(0, np.pi / 2, n)) ** 2; x[len(x) - m:] *= np.cos(np.linspace(0, np.pi / 2, m)) ** 2; return x
def trim(x, th=-29, tail=-50, pre=.0015):
    """away with the silence before it begins and after it has died"""
    e = rms(x, .0006, .0002); a = int(np.argmax(e > e.max() * G(th)) * .0002 * SR); e = rms(x, .03, .01); b = np.nonzero(e > e.max() * G(tail))[0][-1] + 3; return x[max(0, a - int(pre * SR)):int(b * .01 * SR)]
def S(k, a=None, d=None, r=1., lo=45, hi=None, i=.0015, o=.05, dn=0, th=-29, tail=-50):
    """one piece of a recording: from second a, d seconds long, cleaned, filtered, slowed, trimmed to where it begins"""
    x = load(k); x = quiet(x, dn) if dn else x; x = x[int((a or 0) * SR):None if d is None else int(((a or 0) + d) * SR)]; x = np.concatenate([x[:1] * 0, fade(x, .0008, .004)]); return fade(trim(band(speed(x, r), lo, hi), th, tail), i, min(o, len(x) / SR * .5))
def hits(k, d=.5, n=99, gap=.14, up=9, under=-20, r=1., lo=60, hi=None, dn=0, o=.08, skip=0, lead=.0015):
    """all the single blows in a recording, each cut out by itself"""
    x = load(k); x = quiet(x, dn) if dn else x; y = band(x, 90); e = 20 * np.log10(rms(y, .004, .001)); m = e.max(); T = []; t = 0
    while t < len(e) - 8:
        if e[t] > m + under and e[t] - np.median(e[max(0, t - 40):max(1, t - 6)]) > up: T.append(t * .001); t += int(gap * 1000)
        else: t += 1
    W = []
    for j, a in enumerate(T[skip:skip + n]): b = min(a + d, (T[skip + j + 1] - .012) if skip + j + 1 < len(T) else len(x) / SR); W.append(fade(band(speed(x[max(0, int((a - lead) * SR)):int(b * SR)], r), lo, hi), .0015, min(o, (b - a) * .5)))
    return W
def norm(x): return x / max(rms(x, .05, .01).max(), 1e-9)
def lay(*xs):
    """lays recordings over each other: (second, recording, loudness in dB against the first)"""
    n = max(int(a * SR) + len(x) for a, x, _ in xs); y = np.zeros(n)
    for a, x, g in xs: i = int(a * SR); y[i:i + len(x)] += norm(x) * G(g)
    return y
def cap(x, c):
    """holds the highest peaks down to c, looking 2 ms ahead"""
    p = np.abs(x)
    if p.max() <= c: return x
    n = int(.002 * SR); g = np.minimum(1, c / np.maximum(p, 1e-9)); g = signal.order_filter(g, np.ones(2 * n + 1), 0) if len(g) < 4e5 else -signal.fftconvolve(-g, np.ones(1), 'same'); w = np.hanning(2 * n + 3); w /= w.sum(); g = np.convolve(np.pad(g, n + 1, mode='edge'), w, 'valid'); return x * g[:len(x)]
def shelf(f0, dbg, q):
    A = 10 ** (dbg / 40); w = 2 * np.pi * f0 / SR; a = np.sin(w) / (2 * q); c = np.cos(w); s = 2 * np.sqrt(A) * a; b = np.array([A * ((A + 1) + (A - 1) * c + s), -2 * A * ((A - 1) + (A + 1) * c), A * ((A + 1) + (A - 1) * c - s)]); d = np.array([(A + 1) - (A - 1) * c + s, 2 * ((A - 1) - (A + 1) * c), (A + 1) - (A - 1) * c - s]); return np.concatenate([b / d[0], d / d[0]])
KW = np.vstack([shelf(1681.97, 3.99984, .7071752), (lambda w, a: np.array([(1 + np.cos(w)) / 2, -(1 + np.cos(w)), (1 + np.cos(w)) / 2, 1 + a, -2 * np.cos(w), 1 - a]) / (1 + a))(2 * np.pi * 38.1355 / SR, np.sin(2 * np.pi * 38.1355 / SR) / (2 * .5003270))])
def lufs(x, whole=False):
    """loudness as people hear it (ITU-R BS.1770): of the loudest 0.4 s, or of all of it"""
    y = signal.sosfilt(KW, np.concatenate([x, np.zeros(int(.4 * SR))])); return -.691 + 10 * np.log10((y[:len(x)] ** 2).mean() + 1e-14) if whole else -.691 + 20 * np.log10(rms(y, .4, .01).max())
def wave(x, pts): return x * np.interp(np.arange(len(x)) / SR, *zip(*pts))

# ---------- the single sounds ----------
O = lambda k, **a: S('oga:' + k, **a)
K = lambda k, **a: S('ken:' + k, **a)
E = lambda k, a, d, **q: S('esc:' + k, a, d, **q)
BFH, MW, SX, S2 = '75-cc0-breaking-falling-hit-sfx/bfh1_', '100-cc0-metal-and-wood-sfx/', '100-cc0-sfx/', '100-cc0-sfx-2/sfx100v2_'
WD, HT, MT, WS = '35-wooden-crackshitsdestructions/', '37-hitspunches/hit%02d.mp3', '27-metal-audio-samples-sfx/%s_44k_32bit_stereo', '68-workshop-sounds/workshop - '
def boom(n, r=1., hi=160, d=.7):
    """weight: something heavy that lands, only its low part, slowed"""
    k = ['oga:moving-boulder/boulder_drop_0', 'oga:' + HT % 24, 'vs:BDrumNewhit_v6_rr1_Sum', 'oga:' + HT % 31, 'ken:impact/impactPunch_heavy_001', 'oga:' + HT % 22, 'vs:BDrumNewhit_v6_rr2_Sum', 'ken:impact/impactPunch_heavy_003'][n % 8]; return S(k, 0, d, r=r, lo=28, hi=hi, o=.25)
B = {}; ORDER = []
def sound(f): ORDER.append(f); return f
@sound
def steps():
    def lead(x, most=.07):
        """the blow comes first: a rustle before it would make the foot late"""
        p = int(np.argmax(rms(x, .01, .001)) * .001 * SR); return x if p < most * SR else x[p - int(.045 * SR):]
    F = lambda k, d, **a: [fade(x, .003, .14) for x in map(lead, hits('esc:' + k, d, 20, **{**dict(gap=.3, up=7, under=-16, lo=90, dn=10), **a})) if len(x) > .19 * SR]; B['step_asphalt'] = F('5-244310-A', .36)[:5] + F('3-94343-A', .34)[:3]
    B['step_grass'] = F('4-117630-A', .4, hi=8000) + F('4-218304-B', .4, hi=7500)[:5]
    B['step_gravel'] = F('4-117627-A', .42)[:5] + F('3-94344-A', .4)[:3]
    B['step_porch'] = [lay((0, K(f'rpg/footstep0{n}', lo=95), 0), (.002, K(f'impact/impactPlank_medium_00{n % 5}', lo=90, hi=1500, d=.25, r=1.05 + n * .02, o=.12), -7)) for n in (3, 7, 8)] + [fade(x, .003, .12) for x in map(lead, hits('esc:5-51149-A', .38, 9, gap=.3, up=9, under=-12, lo=85, dn=6)) if len(x) > .19 * SR][1:4] + [lay((0, E('1-223162-A', 0, .3, lo=85, o=.1), 0), (.004, K('impact/impactPlank_medium_002', lo=90, hi=1500, d=.25, o=.12), -8))]
    B['step_shingle'] = [lay((0, O(f'fantozzis-footsteps-grasssand-stone/Fantozzi-Sand{s}{n}', lo=350, o=.1), 0), (.003, O(MW + f'wood_hit_0{m}', lo=90, hi=700, d=.2, r=.85, o=.1), -5)) for (s, n), m in zip((('L', 1), ('R', 1), ('L', 2), ('R', 2), ('L', 3), ('R', 3)), (8, 9, 4, 8, 9, 4))]
@sound
def heavy():
    grit = [O(BFH + 'rock_falling_0%d' % n, lo=500, hi=6000) for n in (1, 2, 8, 5, 9)]
    B['big_asphalt'] = [lay((0, boom(n, .8, 170), 2), (0, O(f'fantozzis-footsteps-grasssand-stone/Fantozzi-Stone{s}', r=.56, lo=60, hi=4200, o=.2), 0), (0, O(HT % h, r=.8, lo=50, hi=1400, o=.15), -4), (.07, grit[n], -13)) for n, (s, h) in enumerate((('L1', 6), ('R2', 10), ('L3', 16), ('R1', 14), ('L2', 3)))]
    B['big_grass'] = [lay((0, boom(n + 2, .75, 140), 2), (0, O(HT % h, r=.75, lo=40, hi=800, o=.2), 0), (.004, O('20-rustles-dry-leaves/rustle%02d' % m, d=.6, r=.65, lo=220, hi=5000, i=.008, o=.35), -6)) for n, (m, h) in enumerate(((2, 2), (9, 7), (13, 8), (17, 26), (19, 29)))]
    g = [x for x in hits('esc:3-94344-A', .42, 9, gap=.38, up=8, under=-14, lo=80, dn=10) if len(x) > .3 * SR]; B['big_gravel'] = [lay((0, boom(n + 4, .8, 150), 1), (0, speed(g[n % len(g)], .6), 0), (.05, speed(g[(n + 3) % len(g)], .75), -5)) for n in range(5)]
    B['big_porch'] = [lay((0, boom(n + 1, .8, 190), 1), (0, O(MW + w, r=.62, lo=45, hi=2600, o=.2), 0), (.015, O(c, lo=250, hi=7000, **q), -8), (.12, O('tree-creaking/tree_creak', a=f * 1.1 + a, d=.4, r=.7, lo=250, hi=5000, dn=10, i=.03, o=.2), -13)) for n, (w, c, q, f, a) in enumerate((('wood_slam_01', WD + 'crack10.mp3', dict(d=.5), 1, .5), ('wood_slam_04', MW + 'wood_cracking_02', {}, 2, .5), ('wood_misc_03', WD + 'crack07.mp3', dict(d=.4), 3, .35), ('wood_slam_03', MW + 'wood_cracking_04', {}, 1, .9), ('wood_misc_07', WD + 'crack09.mp3', dict(d=.5), 2, 1.1)))]
    B['big_shingle'] = [lay((0, boom(n + 3, .85, 180), 0), (0, O(f'fantozzis-footsteps-grasssand-stone/Fantozzi-Sand{s}', r=.6, lo=200, hi=6000, o=.2), 0), (0, O(MW + w, r=.7, lo=60, hi=1600, o=.15), -2), (.03, O(c, r=.9, lo=300, hi=6000), -10)) for n, (s, w, c) in enumerate((('L1', 'wood_hit_08', MW + 'wood_cracking_02'), ('R2', 'wood_hit_09', BFH + 'wood_breaking_01'), ('L2', 'wood_slam_02', MW + 'wood_cracking_04'), ('R1', 'wood_hammer_01', BFH + 'wood_breaking_03'), ('R3', 'wood_misc_06', MW + 'wood_cracking_02')))]
@sound
def cars():
    rd = 'high-traffic-road-sounds/gatve Varniu_2'; p = lambda x, i, o: fade(x, i, o)
    B['car_pass'] = [p(O(rd, a=15.2, d=4.7, lo=55, th=-90, tail=-90), 1.2, 1.6), p(O('car-1-1/car1', a=5.2, d=5.6, lo=55, th=-90, tail=-90), 1.3, 1.9), p(O(S2 + 'loop_highway', a=.8, d=4.6, lo=55, hi=6500, th=-90, tail=-90), 1.1, 1.8), p(O(S2 + 'loop_highway', a=8.9, d=4.4, lo=55, hi=6500, r=.93, th=-90, tail=-90), 1.2, 1.7)]
    cd = 'car-sound-effects-pack-low-quality/Car_'; B['car_open'] = [O('cardoorsfx/door_opening', a=.1, d=.45, lo=60, dn=8), O(cd + 'Door_Open', lo=60), O(cd + 'Trunk_Open', lo=60)]
    B['car_close'] = [O('cardoorsfx/door_closing', lo=45, d=.5, dn=8), O(cd + 'Door_Close', lo=45), lay((0, O(cd + 'Hood_Close', lo=45, d=.6), 0), (0, boom(1, 1., 160, .4), -4)), lay((0, O(SX + 'slam_02', lo=45), 0), (.01, O(MW + 'metal_close_01', lo=300, hi=6000, d=.3), -12))]
    st = lambda a, d, **q: O(cd + 'Engine_Start_Up', a=a, d=d, lo=40, **q); rv = lambda a, d, r=1.: E('3-141240-A', a, d, r=r, lo=40, hi=5000, i=.08, o=.5, th=-60, tail=-60)
    B['car_start'] = [st(0, 1.95, o=.5), lay((0, st(0, .95, o=.12, r=.94), 0), (.88, rv(3.45, 1.45), 2)), lay((0, st(0, .7, o=.2, r=.9), -1), (1.05, st(0, .9, o=.12, r=.96), 0), (1.9, rv(3.7, 1.25, .9), 1))]
    B['horn'] = [E('4-178402-A', .06, .62, lo=150, o=.08, tail=-34), E('4-178402-A', .8, 1.2, lo=150, o=.1, tail=-34), E('2-125520-A', 1.05, 2.3, lo=150, o=.1, tail=-34), E('2-54086-A', 1.02, 1.1, lo=150, o=.1, tail=-30)]
    B['car_alarm'] = [alarm('esc:2-125520-A', 1.05, 2.3, 1., .40, .43, 3), alarm('esc:4-178402-A', .8, 1.2, .94, .30, .36, 4)]
def alarm(k, a, d, r, on, off, n):
    """no free recording of a car alarm exists that is not made by a machine. Many American cars simply sound their own horn in pulses: that is what this is, one real horn, its own start and its own end"""
    h = S(k, a, d, r=r, lo=150, tail=-30, o=.04); m = int(on * SR * .7); c = int(.05 * SR); w = np.linspace(0, 1, c); e = h[-int(on * SR * .45):]; p = h[:m + c].copy(); p[m:] = p[m:] * np.sqrt(1 - w); e = e.copy(); e[:c] *= np.sqrt(w); one = np.zeros(m + len(e)); one[:m + c] += p; one[m:] += e; step = int((on + off) * SR); y = np.zeros(step * n); one = fade(one, .002, .03)[:step]; [y.__setitem__(slice(j * step, j * step + len(one)), one) for j in range(n)]; return y
@sound
def yard():
    far = lambda x: fade(band(x, 220, 2600), .004, .25)
    B['dog_far'] = [far(E(k, a, d, dn=12, o=.2)) for k, a, d in (('2-122104-A', .24, 1.6), ('2-122104-B', .14, 1.05), ('2-122104-B', 1.88, .75), ('4-183992-A', .66, .95), ('4-184575-A', .98, .75), ('3-163459-A', .29, .85), ('5-231762-A', .04, 1.3), ('4-191687-A', .28, .85))]
    th = lambda a, d: S('air:birds', a, d, lo=1300, dn=16, i=.02, o=.25, th=-26, tail=-30); B['bird'] = [th(70.2, 1.75), th(76.1, 1.6), th(94.3, 1.5), th(120.2, 1.65)] + [S('oga:ambient-bird-sounds/birds-isaiah658_0', a, d, lo=1200, i=.02, o=.15, th=-26, tail=-34) for a, d in ((1.2, 1.6), (8.2, 1.6), (12.6, 1.5), (25., 1.7))]
    B['saw_far'] = [fade(E('5-170338-' + c, .3, 4.1, lo=110, hi=2600, dn=6, th=-90, tail=-90), .8, 1.1) for c in 'AB']
@sound
def doors():
    dq = 'door-open-door-close-set/qubodup-Door'; B['door_open'] = [K('rpg/doorOpen_1', lo=60), K('rpg/doorOpen_2', lo=60, d=1.2, o=.4), O(dq + 'Open03', lo=60), O('various-sound-effects/door_open', lo=60), O('door-open-door-close/door-06', lo=60)]
    B['door_close'] = [K('rpg/doorClose_4', lo=55), O(SX + 'door_close_03', lo=55), O(SX + 'door_close_04', lo=55), O('door-open-door-close/door-07', lo=55), O('door-open-door-close/door-04', lo=55), O('various-sound-effects/door_close', lo=55, dn=6)]
    B['door_slam'] = [lay((0, O(a, lo=45), 0), (0, boom(n, 1., 200, .5), -2), (.02, O(b, lo=200, hi=5000), -10)) for n, (a, b) in enumerate(((SX + 'slam_01', MW + 'wood_close_01'), (SX + 'slam_03', SX + 'door_close_01'), (SX + 'slam_06', MW + 'wood_close_02'), (S2 + 'door_03', MW + 'wood_slam_02'), (SX + 'slam_07', S2 + 'door_01')))]
    B['knock'] = [E('3-144510-A', .03, .95, lo=80, o=.12), E('2-140841-A', 0, 1.0, lo=80, o=.15, dn=6), E('1-52290-A', .07, 1.3, lo=120, o=.12, dn=6), E('5-256512-A', 0, 1.02, lo=110, o=.12), E('4-261068-A', .82, 1.1, lo=130, o=.15), E('3-180147-A', .13, 1.05, lo=80, o=.12, dn=6)]
    B['creak'] = [O('tree-creaking/tree_creak', a=a, d=d, r=r, lo=140, dn=10, i=.03, o=.3) for a, d, r in ((.1, 1.15, .8), (3.9, 1.15, .85))] + [O('creaky-door-hinge-spooky/creaky_door_hinge', a=a, d=1.2, r=.9, lo=200, i=.02, o=.25) for a in (.2,)] + [O('tree-creaking/tree_creak', a=2.2, d=1.1, r=.7, lo=140, dn=10, i=.03, o=.3)] + [E('2-91912-A', a, 1.2, r=.9, lo=300, hi=7000, dn=8, i=.03, o=.3) for a in (.3, 2.9)]
@sound
def glass():
    B['glass_crack'] = [O('ice-breakingshattering/LedasLuzta', lo=250, o=.2), O('ice-breakingshattering/LedasLuzta2', lo=250, o=.15), lay((0, O(BFH + 'glass_hit_01', lo=200), 0), (.03, O('ice-breakingshattering/LedasLuzta33', a=0, d=.4, lo=900), -5)), E('5-233605-A', .3, .55, lo=200, o=.12), lay((0, O(BFH + 'glass_hit_02', lo=200, r=.9), 0), (.05, O('ice-breakingshattering/LedasLuzta4', a=.2, d=.45, lo=700), -4))]
    B['glass_break'] = [E('2-173559-A', 0, 1.6, lo=70, o=.5), E('2-173607-A', 0, 1.6, lo=70, o=.4), E('2-112213-A', .53, 1.5, lo=70, o=.4), E('2-112213-B', 1.01, 1.7, lo=70, o=.5), O('glass-break/glass_breaking', lo=70, o=.35), O('unleeched-sound-effects-pack/glass-break3', lo=70, d=1.05, o=.3), E('4-204777-A', 1.89, .95, lo=70, o=.3), E('2-112213-A', 2.79, 1.4, lo=70, o=.4)]
    B['glass_pane'] = [lay((0, E('4-204777-C', 1.6, 1.7, r=.82, lo=60, o=.7), 0), (0, E('2-173618-A', 0, 1.8, r=.78, lo=60, o=.9), -3), (.0, boom(0, .9, 220), -6), (.75, O(BFH + 'glass_falling_02', lo=900), -12)), lay((0, E('4-204777-B', 2.73, 1.5, r=.8, lo=60, o=.5), 0), (.05, E('2-173559-A', 0, 2.1, r=.72, lo=60, o=.8), -3), (0, boom(3, .9, 220), -6), (.8, O(BFH + 'glass_breaking_03', lo=900), -12)), lay((0, E('2-112213-B', 1.01, 1.75, r=.76, lo=60, o=.7), 0), (.1, E('4-204777-A', 2.94, 1.15, r=.85, lo=60, o=.4), -2), (0, boom(5, .9, 220), -6), (1., O(BFH + 'glass_falling_04', lo=900), -13))]
    sh = [O(BFH + n, lo=700) for n in ('glass_falling_01', 'glass_falling_02', 'glass_falling_03', 'glass_falling_04', 'glass_breaking_03', 'glass_breaking_04', 'glass_breaking_05', 'glass_breaking_06')] + [O('ice-breakingshattering/LedasLuzta5', lo=800, r=1.1)]; B['glass_settle'] = [lay((0, sh[a], 0), (t, speed(sh[b], .82), -6), (u, speed(sh[c], 1.16), -9)) for a, b, c, t, u in ((1, 0, 3, .3, .6), (2, 6, 0, .25, .5), (8, 3, 7, .35, .6), (7, 1, 6, .4, .7), (5, 2, 4, .3, .55))]
@sound
def wood():
    B['wood_snap'] = [lay((0, x, 0), (0, boom(n + 1, 1.3, 260, .25), -11)) for n, x in enumerate(hits('oga:' + WD + 'crack06.mp3', .34, 3, gap=.3, lo=90, up=12, under=-16) + [O(MW + 'wood_cracking_02', lo=80), O(MW + 'wood_cracking_04', lo=80), O(MW + 'wood_breaking_01', lo=80), O(BFH + 'wood_breaking_02', lo=80, r=.85)])]
    sc = lambda a, d, r=.8: E('2-123712-A', a, d, r=r, lo=250, hi=8000, dn=8, i=.004, o=.1); B['siding'] = [lay((0, sc(0, .42), -3), (.12, O('5-break-crunch-impacts/impactcrunch02.mp3', lo=90, d=.95), 0), (.55, O(MW + 'wood_breaking_02', lo=100), -3), (.8, O(MW + 'wood_falling_03', lo=100, r=.85), -8)), lay((0, O('5-break-crunch-impacts/impactcrunch01.mp3', lo=90, r=.9), 0), (.1, sc(3.55, .4, .7), -4), (.5, O(MW + 'wood_breaking_01', lo=100, r=.85), -2), (.8, O(MW + 'wood_falling_05', lo=100), -9)), lay((0, O(WD + 'crack04.mp3', a=0, d=1.3, lo=100, o=.3), 0), (.06, sc(1.2, .5, .75), -5), (.45, O('5-break-crunch-impacts/impactcrunch03.mp3', lo=90, r=.85), -2), (.95, O(BFH + 'wood_falling_01', lo=100, r=.9), -8)), lay((0, sc(2.3, .5, .85), -4), (.1, O(WD + 'crack01.mp3', a=0, d=1.2, lo=100, r=.95, o=.3), 0), (.55, O('5-break-crunch-impacts/impactcrunch02.mp3', lo=90, r=.8), -3))]
    iw = lambda n, hi=9000, **a: O(WD + 'impactwood%02d.mp3' % n, hi=hi, **a); ck = lambda n, hi=8000, **a: O(WD + 'crack%02d.mp3' % n, hi=hi, **a)
    B['wall_break'] = [lay((0, iw(1, lo=32, o=.6, d=2.6), 0), (0, iw(15, r=.66, lo=28, hi=260, o=.6), 0), (.18, ck(2, lo=120, o=.3), -6), (.9, O(BFH + 'wood_falling_01', r=.8, lo=80), -11), (1.35, O(BFH + 'rock_falling_03', r=.8, lo=120), -15)), lay((0, iw(7, lo=32), 0), (.02, iw(2, r=.75, lo=28, hi=300, d=2., o=.7), 0), (.3, ck(3, lo=120, d=1.6, o=.4), -5), (1., O(MW + 'wood_falling_05', r=.7, lo=80), -10)), lay((0, iw(12, r=.9, lo=32, o=.6), 0), (0, iw(24, r=.68, lo=28, hi=300, o=.7), 0), (0, boom(0, .6, 150), 1), (.25, ck(1, lo=120, r=.85, o=.4), -5), (.8, O(MW + 'wood_falling_01', r=.75, lo=80), -10), (1.3, O(BFH + 'falling_03', r=.8, lo=150), -14)), lay((0, iw(23, r=.92, lo=32, o=.6), 0), (.04, iw(5, r=.72, lo=28, hi=320, d=2., o=.8), 0), (.5, ck(4, lo=120, r=.9, d=1.8, o=.4), -5), (1.4, O(BFH + 'rock_falling_01', r=.8, lo=120), -14)), lay((0, iw(13, lo=32), 0), (0, iw(3, r=.7, lo=28, hi=280, d=1.8, o=.7), 1), (.22, ck(5, lo=120, r=.85, o=.4), -4), (.9, O(MW + 'wood_falling_04', r=.65, lo=80), -9), (1.3, O(BFH + 'rock_falling_09', r=.8, lo=120), -14))]
    tc = lambda a, d, r: O('tree-creaking/tree_creak', a=a, d=d, r=r, lo=90, dn=10, i=.05, o=.3); B['roof_crack'] = [lay((0, tc(.1, 1.3, .62), -7), (.35, ck(1, r=.72, lo=70, o=.4), 0), (.4, iw(14, r=.6, lo=30, hi=500, o=.5), -2), (1.5, ck(10, r=.8, lo=70, d=1., o=.4), -4)), lay((0, ck(6, r=.72, lo=70, o=.4), 0), (0, tc(2., 1.4, .6), -8), (.05, iw(10, r=.6, lo=30, hi=420, d=1.4, o=.5), -2), (1.3, ck(7, r=.75, lo=60, d=1., o=.4), -4)), lay((0, ck(8, r=.74, lo=60, o=.5), 0), (.3, ck(4, r=.8, lo=90, d=1.8, o=.4), -4), (.0, iw(23, r=.6, lo=30, hi=420, o=.5), -2), (.4, tc(3.6, 1.2, .6), -9)), lay((0, ck(9, r=.7, lo=55, d=1.3, o=.4), 0), (.5, ck(3, r=.78, lo=90, d=1.7, o=.4), -3), (0, boom(5, .6, 170), 0), (.9, tc(4.9, 1.1, .62), -10))]
    B['beam_fall'] = [lay((0, iw(n, r=.74, lo=32, d=1.3, o=.5), 0), (0, boom(b, .66, 140), 2), (.16, O(f, r=.72, lo=80, hi=6000), -6), (.42, O(g, r=.7, lo=70, hi=5000), -9)) for n, b, f, g in ((11, 0, MW + 'wood_falling_04', MW + 'wood_hit_08'), (12, 1, MW + 'wood_falling_02', MW + 'wood_slam_01'), (10, 5, MW + 'wood_falling_03', MW + 'wood_misc_07'), (23, 3, BFH + 'wood_falling_02', MW + 'wood_hit_04'))]
    B['wood_fall'] = [lay((0, O(MW + 'wood_falling_0%d' % n, lo=70, hi=6000, r=.68), 0), (0, O(MW + 'wood_hit_0%d' % h, lo=70, hi=1200, r=.8, o=.1), -4)) for n, h in ((1, 8), (2, 4), (3, 9), (5, 7), (6, 8))] + [O(WS + 'wood clatter', lo=80, hi=7000, r=.9, d=.9, dn=8, o=.25)]
@sound
def metal():
    mt = lambda n, **a: O(MT % n, **a); dc = 'dull_metal_collision_%02d'; bm = lambda n, **a: O(BFH + n, **a)
    B['metal_hit'] = [lay((0, a, 0), (0, boom(n, .9, 200), -1), (.03, b, -8)) for n, (a, b) in enumerate(((mt(dc % 7, lo=60, r=.9), O(MW + 'metal_sheet_01', lo=300)), (bm('metal_hit_01', lo=60, r=.85), O(MW + 'metal_sheet_05', lo=200)), (mt(dc % 11, lo=60, d=.9, o=.3), O(MW + 'metal_sheet_02', lo=300)), (mt(dc % 12, lo=60, d=.8, o=.3), bm('metal_falling_03', lo=300)), (O(SX + 'metal_09', lo=60, r=.9), O(MW + 'metal_sheet_04', lo=300)), (bm('metal_hit_05', lo=60, r=.8), O(MW + 'metal_sheet_06', lo=200, r=.9))))]
    B['metal_dent'] = [lay((0, mt(dc % a, lo=70, r=r), 0), (.008, O(MW + b, lo=150, r=.8), -5), (0, K(f'impact/impactPlate_heavy_00{p}', lo=50, hi=900, d=.35, o=.15), -6)) for a, r, b, p in ((1, .8, 'metal_sheet_05', 0), (3, .8, 'metal_sheet_03', 2), (4, .85, 'metal_slam_01', 4), (5, .8, 'metal_sheet_06', 1), (9, .7, 'metal_sheet_02', 3), (6, .75, 'metal_open_01', 0))]
    B['metal_drag'] = [fade(O(WS + 'dragging metal', a=a, d=d, lo=220, th=-60, tail=-60, dn=6), .06, .35) for a, d in ((.55, 1.9), (6.3, 1.9))] + [fade(O('misc-sfx-pack/DraggingMetallicObject', a=.4, d=1.7, lo=120, r=.9, th=-60, tail=-60), .08, .4), fade(O(WS + 'scrapes', a=3.9, d=1.6, lo=120, r=.85, th=-60, tail=-60, dn=6), .05, .4)]
    B['hubcap'] = [hubcap(n) for n in range(3)]
    B['garage'] = [lay((0, O(MW + 'metal_sheet_03', r=.55, lo=45, o=.4), 0), (0, boom(0, .7, 190), 1), (.05, O(WD + 'impactwood07.mp3', r=.85, lo=60, hi=3500, d=1.3, o=.5), -4), (.35, O(WS + 'loud clatter', r=.7, lo=90, d=1.5, dn=8, o=.5), -2), (1.0, O(MW + 'metal_slam_01', r=.6, lo=70, o=.4), -6)), lay((0, O(MW + 'metal_sheet_06', r=.5, lo=45, o=.4), 0), (0, boom(3, .7, 190), 1), (.12, O(MW + 'metal_sheet_05', r=.5, lo=70, o=.3), -4), (.3, O(WS + 'metal clatter', r=.75, lo=90, d=1.4, dn=8, o=.5), -2), (.9, O(MW + 'metal_falling_01', r=.8, lo=150, o=.5), -9)), lay((0, O(SX + 'metal_12', r=.6, lo=45, o=.4), 0), (.02, O(MT % (dc % 10), r=.6, lo=50, o=.5), -1), (0, boom(5, .7, 190), 1), (.5, O(BFH + 'metal_falling_02', r=.65, lo=80, o=.4), -5), (.95, O(MW + 'metal_sheet_03', r=.6, lo=70, o=.4), -7))]
    B['mailbox'] = [lay((0, O(a, lo=120, r=r), 0), (0, O(b, lo=150, hi=5000), -5), (.0, K(f'impact/impactPlank_medium_00{n}', lo=70, hi=800, d=.25, o=.1), -7)) for n, (a, b, r) in enumerate(((MW + 'metal_hit_03', SX + 'metal_10', 1.1), (SX + 'metal_07', MW + 'metal_sheet_01', 1.25), ('metal-impact-sounds/thud3', MW + 'metal_sheet_04', 1.), (SX + 'metal_06', 'metal-impact-sounds/thud2', 1.2), (S2 + 'metal_hit_01', MW + 'metal_sheet_02', 1.2)))]
    im = 'metal-impact-sounds/'; B['sign'] = [lay((0, O(a, lo=120, r=r, o=.2, **q), 0), (0, O(MW + b, lo=150, r=.85), -2), (.13, O(MW + c, lo=200, r=1.1), -9)) for a, r, q, b, c in ((im + 'clink3', .62, {}, 'metal_sheet_03', 'metal_sheet_02'), (im + 'clink1_0', .6, {}, 'metal_sheet_06', 'metal_sheet_01'), (im + 'thud2', .85, {}, 'metal_sheet_02', 'metal_sheet_04'), (SX + 'metal_05', .72, {}, 'metal_sheet_05', 'metal_sheet_01'), (im + 'bong1', 1.15, dict(d=.8), 'metal_sheet_04', 'metal_sheet_05'))]
def hubcap(v):
    """no recording of a rolling hubcap was found: single real clinks of metal, laid closer and closer together as a turning disc does when it falls over"""
    r = np.random.default_rng(11 + v); W = [O('wood-and-metal-sound-effects-volume-2/metal%d' % n, lo=250, hi=7000, r=.8 + .05 * v, d=.2, o=.12) for n in (3, 4, 5, 6, 7, 1)]; roll = fade(O('various-sound-effects/grind_metal', a=.1, d=1.2, lo=300, hi=5000, r=1.15 - .1 * v, dn=8, th=-60, tail=-60), .1, .5); L = [(0, O(MW + 'metal_hit_0%d' % (4 + v % 2), lo=200, r=.85), 0), (.03, K('rpg/metalPot%d' % (v + 1), lo=200, d=.5, o=.2), -5), (.18, roll, -15)]; t = .34; g = -3.; gap = .2 - .02 * v; n = 0
    while gap > .034: L.append((t, W[(n * 5 + v) % 6], g + r.uniform(-1.5, 1.5) - (2.5 if n % 2 else 0))); t += gap * r.uniform(.93, 1.07); gap *= .905; g -= .8; n += 1
    return fade(lay(*L), .0015, .12)
@sound
def stone():
    st = lambda n, **a: O(BFH + 'rock_' + n, **a); B['brick'] = [lay((0, x, 0), (0, K(f'impact/impactPlank_medium_00{n}', lo=80, hi=700, d=.2, r=.9, o=.1), -7)) for n, x in enumerate((st('falling_04', lo=90, r=.85), st('falling_05', lo=90, r=.8), st('falling_06', lo=90, r=.8), st('falling_07', lo=90, r=.85), lay((0, st('hit_01', lo=90, r=.7), 0), (.12, O(S2 + 'stones_02', lo=90, r=.8), -4))))] + [O(S2 + 'stones_01', lo=90, r=.8), O(S2 + 'stones_03', lo=90, r=.75)]
    cr = lambda n, **a: O('5-break-crunch-impacts/impactcrunch0%d.mp3' % n, **a); B['stone'] = [lay((0, boom(0, .7, 160), 1), (0, O('breaking-rock/rock_break_0', r=.7, lo=50, hi=7000, o=.25), 0), (.18, st('falling_09', r=.7, lo=90, hi=6000), -5)), lay((0, boom(5, .7, 160), 1), (0, cr(4, r=.66, lo=50, hi=7000, o=.3), 0), (.35, st('falling_03', r=.62, lo=90, hi=6000), -7)), lay((0, boom(1, .65, 160), 1), (0, st('breaking_03', r=.6, lo=50), 0), (.12, O(S2 + 'stones_02', r=.6, lo=80, hi=6000), -4)), lay((0, boom(3, .65, 160), 1), (0, st('breaking_02', r=.6, lo=60), 0), (.1, O(S2 + 'stones_01', r=.6, lo=60, hi=6000), -3))]
    r = np.random.default_rng(5); P = [st('falling_0%d' % n, lo=90, hi=7000) for n in (3, 5, 6, 7, 8, 9)] + [O(S2 + 'stones_0%d' % n, lo=90, hi=7000) for n in (1, 2, 3)] + [O(BFH + n, lo=90, hi=7000) for n in ('falling_01', 'breaking_02')]; big = [cr(3, r=.6, lo=60, hi=6000, o=.3), cr(4, r=.6, lo=60, hi=6000, o=.3), O(BFH + 'falling_01', r=.62, lo=60, hi=6000, o=.3), O(BFH + 'breaking_01', r=.55, lo=60, hi=6000, o=.4)]
    def pour(m, k, dust, L=1.75):
        """rubble coming down: one slow crunch, then stones upon stones, thinning out, and dust"""
        t = np.sort(r.uniform(.03, 1., 13) ** 1.4 * (L - .45)); return fade(lay((0, big[m], 0), (0, boom(k, .6, 130), -1), (.1, O('cave-in/cave_in_-_starninjas_0', a=dust, d=1.4, lo=200, hi=2600, r=.8, th=-60, tail=-60, i=.1, o=1.), -13), *[(float(q), speed(P[int(r.integers(len(P)))], float(r.uniform(.55, .85))), float(-3 - 7 * q / L - 3 * r.uniform())) for q in t])[:int(L * SR)], .002, .6)
    B['rubble'] = [pour(0, 0, .2), pour(1, 1, 1.4), pour(2, 5, 2.4), pour(3, 3, .9)]
@sound
def tree():
    ck = lambda n, hi=6500, **a: O(WD + 'crack%02d.mp3' % n, hi=hi, **a); ru = lambda n, **a: O('20-rustles-dry-leaves/rustle%02d' % n, **a); lf = lambda n, r=.85, o=.4, hi=6000, **a: ru(n, r=r, lo=260, hi=hi, i=.03, o=o, **a)
    B['branch'] = [lay((0, x, 0), (.03, lf(m, .9, .25, d=.6), -11)) for x, m in zip((ck(5, a=.45, d=.7, lo=110, o=.2), ck(2, a=.0, d=.45, lo=110, o=.15), O(MW + 'wood_cracking_02', lo=110, r=.8), ck(4, a=.15, d=.6, lo=110, o=.2), ck(8, a=.1, d=.7, lo=110, r=1.15, o=.2), O(BFH + 'wood_breaking_01', lo=110, r=.8)), (9, 5, 15, 16, 18, 2))]
    B['leaves'] = [lf(n, 1., .35, 10000, a=a, d=d) for n, a, d in ((8, .1, 1.2), (2, 0, .85), (3, .2, 1.2), (7, .4, 1.2), (6, .1, 1.1), (11, 0, 1.1), (4, .5, 1.2))]
    B['tree_fall'] = [fade(lay((0, O('tree-creaking/tree_creak', a=a, d=1.7, r=.62, lo=80, dn=10, i=.08, o=.4), -8), (.3, ck(c1, r=.72, lo=60, o=.4), -2), (1.0, ck(c2, r=.7, lo=60, d=1.6, o=.4), -3), (1.25, lf(l1, .62, .5, d=1.3), -6), (1.5, lf(l2, .6, .6, d=1.2), -4), (2.45, O(WD + 'impactwood%02d.mp3' % iw, r=.6, lo=30, hi=2000, d=1.2, o=.8), 1), (2.45, boom(bo, .55, 130), 4), (2.5, lf(l3, .62, .9), -5), (2.62, ck(c3, r=.8, lo=90, d=1.2, o=.4), -8))[:int(4.3 * SR)], .002, 1.1) for a, c1, c2, c3, l1, l2, l3, iw, bo in ((.1, 1, 8, 4, 1, 7, 13, 11, 0), (2.2, 6, 3, 2, 6, 3, 14, 12, 1), (3.9, 4, 9, 5, 8, 4, 7, 23, 5))]
@sound
def power():
    fw = lambda a, d, r=1.: E('2-117617-A', a, d, r=r, lo=900, o=.06); vi = lambda a, d, r=1.: S('bb:Record Fuzzies/Big Crackle', a, d, r=r, lo=1400, i=.002, o=.15); hm = lambda a, d: fade(band(S('bb:NazdyNate/NazdyNate - EM Room Noise 1', a, d, lo=100, th=-90, tail=-90), 100, 4200), .002, .1); sp = O('electricity-sound-effects-0/spark', a=.12, lo=400, o=.12)
    B['spark'] = [lay((0, sp, 0), (.01, vi(.3, .5, 1.3), -8), (0, hm(2., .16), -15)), lay((0, fw(1.36, .29, 1.4), 0), (.02, vi(.8, .5, 1.4), -7), (0, hm(3., .22), -15)), lay((0, fw(.17, .08, 1.2), 0), (.07, fw(.53, .08, 1.35), -2), (.13, speed(sp, 1.2), -4), (0, hm(4., .2), -15)), lay((0, speed(sp, .85), 0), (.09, fw(.87, .07, 1.5), -3), (.02, vi(1.3, .6, 1.2), -7), (0, hm(5., .12), -15)), lay((0, fw(1.36, .29, 1.15), 0), (.1, speed(sp, 1.35), -3), (.05, hm(6., .3), -17)), lay((0, fw(.53, .08, 1.), 0), (.05, fw(.17, .08, 1.5), -1), (.1, fw(.87, .07, 1.2), -3), (.03, vi(.5, .5, 1.5), -7))]
    bg = lambda n, **a: O('25-cc0-bang-firework-sfx/' + n, **a); tail = lambda n, **a: bg(n, lo=700, **a)
    B['transformer'] = [lay((0, bg('bang_04', lo=35, o=.4), 0), (0, bg('bang_09', r=.6, lo=28, hi=260, o=.6), 1), (.05, tail('fw_02', r=.9, o=.5), -9), (.02, wave(hm(1., 1.6), ((0, 1), (.3, .8), (1.6, 0))), -19), (.5, vi(.2, 1.2, 1.2), -13)), lay((0, bg('bang_06', lo=35, o=.5), 0), (0, bg('cannon_02', r=.7, lo=28, hi=260, o=.7), 1), (.12, fw(.1, 1.7, .9), -9), (0, wave(hm(7., 1.8), ((0, 1), (.5, .7), (1.8, 0))), -20)), lay((0, bg('bang_01', lo=35, o=.4), 0), (.09, bg('bang_07', lo=35, r=.85, o=.4), -2), (0, bg('cannon_04', r=.6, lo=28, hi=240, o=.6), 1), (.3, tail('fw_03', o=.6), -10), (0, wave(hm(9., 1.5), ((0, 1), (.2, .8), (1.5, 0))), -19))]
@sound
def body():
    cl = [K('rpg/cloth%d' % n, lo=280, o=.15) for n in (1, 2, 3, 4)] + [O('202-more-sound-effects/Cloth_0%d' % n, lo=320, o=.15, dn=6) for n in (4, 5, 7)]; B['cloth'] = cl
    B['thud_grass'] = [lay((0, O(HT % h, lo=45, hi=1200, r=.9), 0), (0, boom(n + 2, .95, 150, .5), -3), (.01, cl[c], -9), (.012, O('20-rustles-dry-leaves/rustle%02d' % l, d=.45, lo=350, hi=5000, i=.01, o=.25), -8)) for n, c, l, h in ((0, 0, 9, 2), (1, 1, 15, 7), (2, 2, 16, 21), (3, 3, 17, 27), (4, 4, 18, 29))]
    B['thud_asphalt'] = [lay((0, O(HT % h, lo=45, hi=5000), 0), (0, K(f'impact/impactPunch_medium_00{n}', lo=70, hi=2500), -3), (.02, cl[c], -9)) for n, (h, c) in enumerate(((2, 4), (14, 0), (20, 5), (26, 3), (31, 6)))]
    B['wet'] = [lay((0, O(HT % h, lo=70, hi=4200, r=r, d=.4), 0), (.008, O(f'25-cc0-mud-sfx/mud_{m:02d}', lo=150, hi=4500), -8)) for h, r, m in ((32, .9, 8), (28, .9, 24), (22, .95, 25), (30, .9, 18), (12, .9, 6))]
    B['whoosh'] = [O('swish-bamboo-stick-weapon-swhoshes/swosh-%02d' % n, r=r, lo=90, i=.01, o=.15, th=-26, tail=-34) for n, r in ((43, .62), (22, .5), (19, .5), (5, .62), (14, .7), (20, .6))]
@sound
def people():
    vc = 'voice-clip-packs-for-visual-novels-and-rpgs/'; B['gasp'] = [S('war:female/gasp', lo=120, o=.12), S('war:male/gasp', lo=110, o=.15, d=1.0), O(vc + 'gasp1', lo=130, o=.1), E('3-112557-A', 2.55, .52, lo=200, o=.12, dn=12)]
    ws = lambda a, d, r: O('female-high-pitched-scream-sfx/screams_0', a=a, d=d, r=r, lo=300, dn=16, i=.006, o=.45); B['scream'] = [O('female-scream-1/female_scream_1', lo=180, o=.2), ws(.05, 1.35, .99), ws(1.78, 1.3, .90), ws(3.4, 1.3, .84), ws(5.2, 1.3, .93)]
    y = lambda k, **a: O('male-gruntyelling-sounds/' + k, lo=110, dn=10, o=.12, tail=-36, **a); B['scream_man'] = [y('3yell14', d=1.7), y('yell11'), y('yell10', d=1.7), y('3yell11'), y('3yell9')]
    B['shout'] = [y(k) for k in ('1yell3', '1yell8', '2yell1', '3yell3', '3yell4', 'yell12', 'yell13')] + [S('war:female/death', lo=180, o=.15), S('war:female/falldeath', lo=180, o=.3, d=1.2)]
    B['breath'] = [E('1-30709-C', .0, 2.1, lo=160, o=.25, dn=8), E('1-30709-A', .1, 2.2, lo=160, o=.25, dn=8), E('3-112557-A', 2.55, 2.2, lo=200, o=.25, dn=12), E('1-30709-B', .3, 2.2, lo=160, o=.25, dn=8, r=.95)]
@sound
def water():
    B['splash'] = [O('40-cc0-water-splash-slime-sfx/splash_%02d' % n, lo=120, r=r, o=.2) for n, r in ((1, .8), (2, .8), (8, .8), (13, .8), (14, .75), (11, .85))]

# how loud each is in life, in LUFS where it is `near` meters away, how far it carries, and how much the pitch may wander (share)
LIFE = dict(step_asphalt=(-31, 1.6, 45, .05), step_grass=(-34, 1.6, 35, .05), step_gravel=(-30, 1.6, 45, .05), step_porch=(-29, 1.6, 50, .05), step_shingle=(-30, 1.6, 50, .05),
    big_asphalt=(-21, 3, 140, .05), big_grass=(-23, 3, 120, .05), big_gravel=(-20, 3, 140, .05), big_porch=(-19, 3, 140, .05), big_shingle=(-20, 3, 140, .05),
    car_pass=(-25, 6, 160, .06), car_open=(-28, 2, 60, .03), car_close=(-24, 2.5, 100, .03), car_start=(-24, 3, 90, .03), horn=(-15, 4, 260, .0), car_alarm=(-16, 4, 260, .0), dog_far=(-27, 25, 400, .04), bird=(-28, 14, 160, .03), saw_far=(-33, 40, 500, .03),
    door_open=(-29, 1.5, 45, .03), door_close=(-26, 2, 70, .03), door_slam=(-19, 2.5, 130, .04), knock=(-26, 1.5, 60, .03), creak=(-29, 2, 60, .06),
    glass_crack=(-24, 2, 70, .05), glass_break=(-17, 3, 180, .05), glass_pane=(-14, 4, 240, .05), glass_settle=(-28, 2, 60, .06), wood_snap=(-20, 2.5, 120, .06), siding=(-18, 3, 140, .05), wall_break=(-11, 5, 380, .05), roof_crack=(-13, 5, 320, .05), beam_fall=(-13, 4, 300, .05), wood_fall=(-22, 2.5, 100, .06),
    metal_hit=(-15, 4, 240, .05), metal_dent=(-18, 3, 150, .06), metal_drag=(-20, 3, 130, .05), hubcap=(-24, 2, 90, .04), garage=(-12, 5, 320, .05), mailbox=(-20, 2.5, 120, .06), sign=(-20, 2.5, 120, .06), brick=(-22, 2.5, 100, .07), stone=(-15, 4, 240, .06), rubble=(-19, 4, 170, .06),
    branch=(-21, 2.5, 120, .06), leaves=(-29, 2.5, 60, .06), tree_fall=(-13, 6, 350, .04), spark=(-22, 2, 110, .08), transformer=(-10, 6, 500, .05), splash=(-25, 2, 70, .06),
    cloth=(-37, 1.2, 25, .06), thud_grass=(-23, 2, 90, .05), thud_asphalt=(-21, 2, 100, .05), wet=(-26, 1.5, 60, .06), whoosh=(-27, 2, 60, .08), gasp=(-28, 1.5, 45, .03), scream=(-15, 3, 260, .03), scream_man=(-16, 3, 260, .03), shout=(-19, 3, 200, .03), breath=(-31, 1.2, 25, .03))

# ---------- the rounds: they lie in the air and go on until told otherwise ----------
def ring(x, F=2., db=-26, align=.0, beat=False):
    """a round without a seam: its end is laid over its beginning. align: how far (s) to look for the place where both fit best: wave on wave for things that hum, or (beat) pulse on pulse for crickets"""
    n = int(F * SR); L = len(x) - n
    if align and beat: e = rms(x, .02, .005); e = e - e.mean(); H = int(.005 * SR); nn, m, l0 = n // H, int(align / .005), L // H; c = [(e[:nn] * e[l0 - j:l0 - j + nn]).sum() for j in range(m)]; L = (l0 - int(np.argmax(c))) * H
    elif align: m = int(align * SR); h = x[:n]; c = signal.correlate(x[L - m:L + n], h, 'valid') / (np.sqrt(np.convolve(x[L - m:L + n] ** 2, np.ones(n), 'valid')) + 1e-9); L = L - m + int(np.argmax(c))
    k = np.linspace(0, np.pi / 2, n); a, b = x[:n], x[L:L + n]; rho = float(np.clip((a * b).sum() / np.sqrt((a ** 2).sum() * (b ** 2).sum() + 1e-12), 0, 1)); w1, w2 = np.sin(k), np.cos(k); q = np.sqrt(w1 ** 2 + w2 ** 2 + 2 * rho * w1 * w2); z = x[:L].copy(); z[:n] = (a * w1 + b * w2) / q; z *= G(db - lufs(z, True)); return cap(z, .8)
def even(x, w=4., much=.6):
    """evens out slow swells, so that a round does not breathe"""
    e = rms(x, w, .1); t = np.arange(len(e)) * .1 + w / 2; m = np.median(e[:max(1, int(len(e) - w * 10))]); g = (m / np.maximum(e, 1e-9)) ** much; k = max(1, int(len(e) - w * 10)); return x * np.interp(np.arange(len(x)) / SR, t[:k], g[:k])
def raw(k, a=0, d=None, r=1., lo=None, hi=None, dn=0): x = load(k, a, d); x = quiet(x, dn) if dn else x; return band(speed(x, r), lo, hi)
def calm(x, lo, hi, db, least, F=.35):
    """only the stretches where nothing calls between lo and hi, laid end over end"""
    e = 20 * np.log10(rms(band(x, lo, hi, 4), .1, .05)); ok = e < np.percentile(e, 35) + db; n = int(F * SR); y = np.zeros(0); i = 0; k = np.linspace(0, np.pi / 2, n)
    while i < len(ok):
        j = i
        while j < len(ok) and ok[j]: j += 1
        if (j - i) * .05 > least:
            z = x[int(i * .05 * SR):int(j * .05 * SR)].copy()
            if len(y): z[:n] = z[:n] * np.sin(k) + y[-n:] * np.cos(k); y = np.concatenate([y[:-n], z])
            else: y = z
        i = j + 1
    return y
def over(x, y, db): n = len(x); y = np.tile(y, n // len(y) + 1)[:n] if len(y) < n else y[:n]; return x + y * G(db + lufs(x, True) - lufs(y, True))
def small(k, r=1., lo=None, hi=None, a=0, d=None, F=.8, x=None): """a short clip made long: a round of itself"""; return ring(raw('esc:' + k, a, d, r, lo, hi) if x is None else x, F)
def rounds(want=None):
    """the four of the evening are short (20 to 30 seconds) and unpacked at the lowest rate that holds them: each is heard from three or four sides at different moments, so nobody hears it go round, and it lies in the memory of a headset"""
    R = {}; go = lambda n: want is None or n in want
    if go('evening'): NOW[0] = 'evening'; t = calm(raw('air:birds', 0, 129, lo=300), 1700, 4600, 3.5, 1.4)[:int(27 * SR)]; t = over(quiet(t, 6), raw('oga:park-ambiences/park_ambience_birds', 196, 27, lo=1500, hi=9500, dn=5), -1); t = over(t, small('3-129678-A', 1., 2600, 9000), -15); R['evening'] = dict(x=ring(t, 3., -30), hz=22050, kb=60, at='round', lufs=-35)
    if go('wind'):
        NOW[0] = 'wind'; w = even(raw('air:forest', 0, 22, .97, 90, 7500), 6, .2); r = np.random.default_rng(8); q = np.zeros(len(w)); L = [band(load('oga:20-rustles-dry-leaves/rustle%02d' % n), 700, 7000) for n in (2, 3, 6, 7, 8, 9, 11, 14)]
        for t in np.sort(r.uniform(0, len(w) / SR - 4, 46)): x = L[int(r.integers(len(L)))]; x = fade(speed(x, float(r.uniform(.8, 1.1))), .25 * min(1, len(x) / SR), .5 * len(x) / SR); i = int(t * SR); q[i:i + len(x)] += x[:len(q) - i] / rms(x, .1).max() * r.uniform(.3, 1)
        swell = np.interp(np.arange(len(w)) / SR, np.arange(0, 60, 2.5), .55 + .45 * r.uniform(0, 1, 24)); R['wind'] = dict(x=ring(over(w * (.75 + .25 * swell), q * swell, -11), 3., -26), hz=16000, kb=56, at='round', lufs=-36)
    if go('road'): NOW[0] = 'road'; R['road'] = dict(x=ring(even(raw('oga:high-traffic-road-sounds/gatve Varniu_2', 8., 31, .92, 60, 1100), 5, .55), 4., -24), hz=8000, kb=40, at='road', lufs=-37)
    if go('crickets'): NOW[0] = 'crickets'; c = raw('air:night', .4, 22.6, lo=1500, dn=4); c = over(c, small('4-202749-A', .94, 2000, 12000), -7); c = over(c, small('4-163697-A', .9, 2500, 12000, F=1.), -12); R['crickets'] = dict(x=ring(c, 3., -28, 1.6, True), hz=22050, kb=56, at='round', lufs=-33)
    if go('murmur'): NOW[0] = 'murmur'; R['murmur'] = dict(x=ring(even(raw('oga:crowd-shoutingspeaking-ambience/crowd_shouting_0', .8, 26, .97, 170, 2400), 3, .5), 2.5, -24), hz=16000, kb=40, at='point', lufs=-31, near=12, far=220)
    if go('cooler'): NOW[0] = 'cooler'; R['cooler'] = dict(x=ring(raw('bb:Fans and Drones/Outdoor AC Unit', 2., 17., lo=110, hi=6000), 2., -24, .03), hz=16000, kb=40, at='point', lufs=-35, near=2, far=45)
    if go('hum'): NOW[0] = 'hum'; R['hum'] = dict(x=ring(even(band(raw('bb:NazdyNate/NazdyNate - EM Room Noise 1', 1., 11., lo=110, hi=7000), 90, n=4), 1.5, .85), 2.5, -24, .03), hz=16000, kb=48, at='point', lufs=-35, near=2, far=40)
    if go('engine'): NOW[0] = 'engine'; R['engine'] = dict(x=ring(raw('esc:3-154758-A', .3, 4.2, 1., 40, 6000), 1., -24, .09), hz=16000, kb=40, at='point', lufs=-32, near=2, far=60)
    if go('hydrant'): NOW[0] = 'hydrant'; h = raw('air:stream', 20, 13., .74, 60); h = over(h, small('X', x=raw('oga:40-cc0-water-splash-slime-sfx/loop_rain', 0, None, .72, 60)), -2); h = over(h, raw('oga:rain-gutter-loop/rain-gutter-loop_0', 6., 13., .8, 60), -5); h = over(h, small('X', x=raw('oga:waterflow-sound/waterflow', .3, 5., .75, 100)), -6); R['hydrant'] = dict(x=ring(h, 1.8, -22), hz=24000, kb=64, at='point', lufs=-20, near=3, far=120)
    if go('hose'): NOW[0] = 'hose'; h = raw('oga:waterflow-sound/waterflow', .2, 5.2, 1., 150); h = over(raw('air:stream', 60, 10., 1.1, 200), small('X', x=h), 1); h = over(h, small('X', x=raw('oga:40-cc0-water-splash-slime-sfx/loop_rain', 0, None, 1.05, 400)), -7); R['hose'] = dict(x=ring(h, 1.5, -24), hz=24000, kb=56, at='point', lufs=-29, near=1.5, far=40)
    return R

# ---------- onto the tape ----------
KEEP = {'car_pass', 'car_alarm', 'saw_far', 'bird'}   # these swell, or must keep their length
def mp3(name, x, kb, q=None):
    r = subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-codec:a', 'libmp3lame', *(['-q:a', str(q)] if q is not None else ['-b:a', f'{kb}k']), str(OUT / (name + '.mp3'))], input=np.clip(x, -1, 1).astype(np.float32).tobytes(), check=True); return (OUT / (name + '.mp3')).stat().st_size
def back(name): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', str(OUT / (name + '.mp3')), '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True, check=True).stdout, np.float32).astype(np.float64)
def level(V, keep=False, top=.8, squeeze=5.):
    """all takes of a sound equally loud: as loud as the most spiky of them can be when at most `squeeze` dB of its peaks are held down"""
    V = [x if keep else trim(x, -26, -54, .001) for x in V]; V = [fade(x, .001, min(.02, len(x) / SR * .3)) for x in V]; L = min(lufs(x) - 20 * np.log10(np.abs(x).max() / top) + squeeze for x in V); L = min(L, -13.); W = []
    for x in V:
        g = L - lufs(x); y = x * G(g)
        for _ in range(4): y = cap(y, top); y = y * G(np.clip(L - lufs(y), -3, 3))
        W.append(cap(y, .84))
    return L, W
def one_round(n, r): x = r['x']; q = int(.3 * SR); s = mp3('street_' + n, np.concatenate([x[-q:], x, x[:q]]), r['kb']); L = lufs(x, True); print('street_%s.mp3 %.1f s %d KB, %.1f LUFS' % (n, len(x) / SR, s // 1024, L)); return s, dict(f='street_' + n + '.mp3', lead=.3, loop=round(len(x) / SR, 6), hz=r['hz'], at=r['at'], g=round(G(r['lufs'] - L), 4), l=round(L, 1), **({'n': r['near'], 'far': r['far']} if 'near' in r else {}))
def main():
    if len(sys.argv) > 1: J = json.loads((OUT / 'street.json').read_text()); J['beds'].update({n: one_round(n, r)[1] for n, r in rounds(sys.argv[1].split(',')).items()}); (OUT / 'street.json').write_text(json.dumps(J, separators=(',', ':'))); return     # only some rounds, out of the same recordings
    for f in ORDER:
        NOW[0] = f.__name__; f(); RAW.clear()
    T = []; J = {}; at = .12; A = []
    for n, V in B.items():
        L, W = level(V, n in KEEP); gn, near, far, wob = LIFE[n]; J[n] = dict(t=[], g=round(G(gn - L), 4), n=near, f=far, w=wob); A.append((n, gn, L, W))
        for x in W: J[n]['t'].append([round(at, 4), round(len(x) / SR, 4), round(lufs(x), 1)]); T.append((at, x)); at += len(x) / SR + .07
    y = np.zeros(int((at + .15) * SR)); [y.__setitem__(slice(int(round(a * SR)), int(round(a * SR)) + len(x)), x) for a, x in T]; size = mp3('street', y, 0, 6); print('street.mp3 %.1f s %d KB, %d sounds, %d takes' % (len(y) / SR, size // 1024, len(B), len(T)))
    R = rounds(); D = {}; tot = size
    for n, r in R.items():
        s, D[n] = one_round(n, r); tot += s
    z = back('street'); first = J['step_asphalt']['t'][0][0]; h = z[:int((first + .25) * SR)]; mark = float(np.argmax(np.abs(h) > np.abs(h).max() * .2)) / SR; lag = int(np.argmax(signal.correlate(z[:SR], y[:SR], 'full'))) - SR + 1; assert abs(lag) < 3, lag   # the tape begins where we think it does
    line = next(l.split('|')[3] for l in (HERE.parents[1] / 'world' / 'data' / 'roads.txt').read_text().splitlines() if l.startswith('Janesville Road')); road = [round(v, 1) for p in line.split(',') for v in (float(p.split()[0]), -float(p.split()[1]))]
    (OUT / 'street.json').write_text(json.dumps(dict(file='street.mp3', first=first, mark=round(mark, 5), road=road, s=J, beds=D), separators=(',', ':'))); print('together', tot // 1024, 'KB')
    C = {}
    for k, ((t, by, url, lic), names) in USE.items(): C.setdefault((by, url, lic), []).append((t, names))
    lines = ['Recordings used in the street. Every one was given to the public domain by its maker. Nothing is synthesized.', 'They were cut, filtered, tuned up or down and laid over each other by _cryptids/audio/street.py.', '%d recordings by %d makers. After each: where it is heard.' % (len(USE), len({c[0] for c in C})), '']
    for (by, url, lic), v in sorted(C.items(), key=lambda c: (c[0][0].lower(), c[0][1])): lines += [f'{by} | {lic} | {url}'] + [f'    {t}   ({", ".join(sorted(n))})' for t, n in sorted(v, key=lambda e: e[0])]
    (OUT / 'street_credits.txt').write_text('\n'.join(lines) + '\n')
if __name__ == '__main__': main()
