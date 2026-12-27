"""The sounds of the game itself, above all Mothman's.   nice -n 10 python3 -I _cryptids/audio/game.py [NAME,NAME ...]   (then game_check.py measures the result)
Nothing is synthesized: each sound is a recording that its maker gave to the public domain, cut, tuned up or down (also while it runs, like a hand on the reel), filtered, turned round, and laid over others. The tools are those of street.py.
Writes to cryptids/audio: game.mp3 (all single sounds in a row), game_NAME.mp3 (the rounds), game.json (where each one lies, how loud, how far it carries) and game_credits.txt (every clip that was used).
With names it only makes those and puts them as wav files into WORK/game_tools/try, to be looked at.

Where the recordings come from, besides those that street.py names (all of it the same CC0 collections, more folders of them, cloned anew into WORK/sounds/game/...):
  game/oga*   github.com/zuujis-cc0/opengameart-sound-effect and -3 ... -12        game/lav   github.com/lavenderdotpet/CC0-Public-Domain-Sounds
  game/esc    github.com/karolpiczak/ESC-50, only clips that its LICENSE marks [CC0]   game/vsco  github.com/sgossner/VSCO-2-CE (bowed basses, big drums, gongs)
They are untrusted files: hence python3 -I.
Left out on purpose: what a machine has made (its spectrum shows it), and what a collection gives as CC0 while a note beside the files says something else (two packs of wet towels under MIT/zlib/BSD, a gorilla from mediacollege.com, a rumble under a stock library's number)."""
import glob, importlib.util, json, os, pathlib, re, subprocess, sys
import numpy as np
from scipy import signal
sys.dont_write_bytecode = True; HERE = pathlib.Path(__file__).resolve(); sp = importlib.util.spec_from_file_location('street', HERE.with_name('street.py')); T_ = importlib.util.module_from_spec(sp); sp.loader.exec_module(T_)
from types import SimpleNamespace
SR, SND, WORK, OUT, NOW, USE, RAW = T_.SR, T_.SND, T_.WORK, T_.OUT, T_.NOW, T_.USE, T_.RAW; G, band, speed, rms, quiet, fade, trim, S, hits, norm, lay, cap, lufs, wave, ring, even, over, raw, level = (getattr(T_, n) for n in 'G band speed rms quiet fade trim S hits norm lay cap lufs wave ring even over raw level'.split())
NEW = SND / 'game'
for d in sorted(NEW.glob('oga*')):
    t = (d / 'README.md').read_text() if (d / 'README.md').exists() else ''
    if 'under [CC0]' in t or 'licensed CC0' in t: T_.OGA.update({m[1]: (T_.html.unescape(m[2]), T_.html.unescape(m[3]), m[4], d) for m in re.finditer(r'<b><a href="([^"]+)">(?!<img)(.*?)</a></b><br><sub>by (.*?) · <a href="([^"]+)">source', t) if (d / m[1]).is_dir()})
old = T_.find
def find(k):
    """street.py's names of recordings, and three more places: esc also in game/esc, vq: the orchestra's other folders, bg: Benjamin Burnes' other packs"""
    w, n = k.split(':', 1)
    if w == 'esc' and glob.glob(str(NEW / 'esc' / 'audio' / (n + '-*.wav'))): assert n in T_.ESC, n + ' is not CC0'; return glob.glob(str(NEW / 'esc' / 'audio' / (n + '-*.wav')))[0], *T_.ESC[n], 'CC0 1.0'
    if w == 'vq': assert 'CC0 1.0' in (NEW / 'vsco' / 'LICENSE').read_text(errors='replace'); return str(NEW / 'vsco' / (n + '.wav')), 'VS Chamber Orchestra: Community Edition / ' + n + '.wav', 'Versilian Studios', 'https://github.com/sgossner/VSCO-2-CE', 'CC0 1.0'
    if w == 'bg': d, name = n.split('/'); p = next(x for x in (NEW / 'lav').iterdir() if d in x.name); assert 'public domain (Creative Commons 0)' in (p / '_README.txt').read_text(errors='replace'); return str(p / (name + '.wav')), p.name + ' / ' + name + '.wav', 'Benjamin Burnes', 'https://gumroad.com/ben_burnes', 'CC0 1.0'
    if w == 'oga' and n.count('/') > 1: item, sub = n.split('/', 1); t, by, url, d = T_.OGA[item]; f = next(p for p in sorted((d / item).rglob('*')) if str(p.with_suffix('')).endswith('/' + sub)); return str(f), t + ' / ' + sub + f.suffix, by, url, 'CC0 1.0'
    return old(k)
T_.find = find; T_.AIR['wind'] = ('wind.ogg', 'Wind blowing in a field in Texas, USA', 'felix.blume', 'https://freesound.org/s/217506/', 'CC0 1.0')

# ---------- more tools for the bench ----------
def bend(x, pts):
    """a hand on the reel: speed over time (of the result), as (second, speed) pairs"""
    n = int(len(x) / min(p[1] for p in pts)) + 2; r = np.interp(np.arange(n) / SR, *zip(*pts)); at = np.concatenate([[0], np.cumsum(r)[:-1]]); at = at[at < len(x) - 2]; hi = max(p[1] for p in pts); x = band(x, None, min(20000, SR / 2 / hi * .92), 4) if hi > 1.05 else x; i = at.astype(int); f = at - i; p0 = x[np.maximum(i - 1, 0)]; p1 = x[i]; p2 = x[i + 1]; p3 = x[np.minimum(i + 2, len(x) - 1)]; return p1 + .5 * f * (p2 - p0 + f * (2 * p0 - 5 * p1 + 4 * p2 - p3 + f * (3 * (p1 - p2) + p3 - p0)))
def rev(x): return x[::-1].copy()
def swell(x, i, o): return fade(x, min(i, len(x) / SR * .8), min(o, len(x) / SR * .8))
def cut(k, a, d, r=1., lo=None, hi=None, dn=0, i=.005, o=.05): x = T_.load(k, a, d); x = quiet(x, dn) if dn else x; return fade(band(speed(x, r), lo, hi), i, min(o, len(x) / SR / r * .5))
def dark(x, pts):
    """a filter that closes or opens while the sound runs: (second, highest frequency) pairs"""
    f, t, Z = signal.stft(x, SR, nperseg=1024, noverlap=768); c = np.exp(np.interp(t, [p[0] for p in pts], np.log([p[1] for p in pts]))); Z = Z / np.sqrt(1 + (f[:, None] / c[None]) ** 4); y = signal.istft(Z, SR, nperseg=1024, noverlap=768)[1]; return y[:len(x)] if len(y) >= len(x) else np.pad(y, (0, len(x) - len(y)))
def tilt(x, f0, db):
    """turns the balance of low and high: db for each octave above f0"""
    n = len(x); X = np.fft.rfft(x, 2 ** int(np.ceil(np.log2(n + 1)))); f = np.fft.rfftfreq(2 * (len(X) - 1), 1 / SR); return np.fft.irfft(X * 10 ** (db / 20 * np.log2(np.maximum(f, f0) / f0)))[:n]
def like(x, pts, w=.5):
    """gives a round the balance of a wanted spectrum: (Hz, dB) pairs, in third octaves"""
    f, P = signal.welch(x, SR, nperseg=8192); c = np.geomspace(30, 18000, 60); have = np.array([10 * np.log10(P[(f > v / 1.19) & (f < v * 1.19)].mean() + 1e-20) if ((f > v / 1.19) & (f < v * 1.19)).any() else -200 for v in c]); want = np.interp(np.log(c), [np.log(p[0]) for p in pts], [p[1] for p in pts]); d = want - have; d -= np.median(d[(c > 150) & (c < 3000)]); d = np.clip(d, -40, 24); n = len(x); X = np.fft.rfft(x, 2 ** int(np.ceil(np.log2(n + 1)))); g = np.fft.rfftfreq(2 * (len(X) - 1), 1 / SR); return np.fft.irfft(X * 10 ** (np.interp(np.log(np.maximum(g, 20)), np.log(c), d) / 20))[:n]
def over(x, y, db):
    """lays y under x. A y that is too short goes round first, so that it does not jump where it begins anew"""
    if len(y) < len(x): y = ring(y, min(.8, len(y) / SR / 4))
    return T_.over(x, y, db)
def still(x, most=1.25):
    """takes the single clicks out of a wind (drops, twigs, a microphone that pops): in four bands no moment may stand out of its own half second"""
    f, t, Z = signal.stft(x, SR, nperseg=512, noverlap=448); A = np.abs(Z)
    for a, b in ((700, 1800), (1800, 4000), (4000, 8500), (8500, 23000)): k = (f >= a) & (f < b); e = np.sqrt((A[k] ** 2).mean(0)); m = signal.medfilt(e, 301); g = np.minimum(1, most * m / (e + 1e-12)); g = np.array([g[max(0, i - 3):i + 4].min() for i in range(len(g))]); Z[k] *= np.convolve(np.pad(g, 3, mode='edge'), np.ones(7) / 7, 'valid')
    y = signal.istft(Z, SR, nperseg=512, noverlap=448)[1]; return y[:len(x)] if len(y) >= len(x) else np.pad(y, (0, len(x) - len(y)))
def strew(W, L, n, seed, db=(-8, 0), r=(.9, 1.1), i=.02, o=.1):
    """many short pieces, thrown over L seconds by chance: what goes on by itself (fire, spitting wires, flapping)"""
    q = np.random.default_rng(seed); y = np.zeros(int(L * SR))
    for t in np.sort((np.arange(n) + q.uniform(0, 1, n)) / n * (L - .02)): x = W[int(q.integers(len(W)))]; x = norm(fade(speed(x, float(q.uniform(*r))), min(i, len(x) / SR * .3), min(o, len(x) / SR * .4))) * G(q.uniform(*db)); a = int(t * SR); y[a:a + len(x)] += x[:len(y) - a]
    return y
O = lambda k, **a: S('oga:' + k, **a)
K = lambda k, **a: S('ken:' + k, **a)
E = lambda k, a, d, **q: S('esc:' + k, a, d, **q)
BFH, MW, SX, S2, WD, HT, MT, WS = T_.BFH, T_.MW, T_.SX, T_.S2, T_.WD, T_.HT, T_.MT, T_.WS
boom = T_.boom; B = {}; ORDER = []
def sound(f): ORDER.append(f); return f

# ---------- the single sounds ----------
WF = 'large-wings-flap/wings_flap_large'
def peak(x, at, w=.03):
    """moves a sound so that it is loudest at the second `at`: cuts its beginning or puts silence before it"""
    p = int(np.argmax(rms(x, w, .002)) * .002 * SR + w * SR / 2); d = int(at * SR) - p; return np.concatenate([np.zeros(d), x]) if d >= 0 else fade(x[-d:], .02, .02)
@sound
def wings():
    """a beat: the air that a large skin pushes down (something broad swung fast, slowed down; a stick whirled round, slowed to less than half; a storm, let in and shut out again within half a second, its filter closing), its body (a piece of leather that drops, slowed to half: soft at the edge, broad, no ring), under it the pressure (a bending mat), on it a skin that rustles (cloth), and the way up again, lighter"""
    storm = lambda a, r, d, lo=170, hi=6000: cut('esc:5-117773-A', a, d * r + .05, r, lo, hi, i=.01, o=.05)
    whirl = [x for n in (1, 2, 3, 4) for x in hits('bb:Organic Wooshes/Twirl %d' % n, .16, 9, gap=.12, up=3, under=-9, lo=90, dn=8, lead=.06, o=.07)]
    whup = lambda n, r, at, hi=2600: peak(swell(band(speed(whirl[n % len(whirl)], r), 55, hi), .07, .16), at)
    body = lambda k, r, at, hi=1300, **a: peak(S(('ken:rpg/dropLeather', 'bb:Organic Wooshes/Thunk 2', 'bb:Organic Wooshes/Thunk 1')[k], r=r, lo=45, hi=hi, i=.05, o=.2, th=-40, tail=-40, **a), at)
    press = lambda n, d=.34, hi=105: S('bg:Chairmat/Woom %d' % n, 0, d, r=.8, lo=30, hi=hi, i=.045, o=.2, th=-30, tail=-60)
    down = lambda a, r, p=.17, L=.66, fall=2.3: dark(wave(storm(a, r, L), ((0, 0), (p * .5, .25), (p, 1), (p * 1.35, .85), (p * fall, .25), (L, 0))), ((0, 900), (p, 4200), (p * 2, 1100), (.5, 420)))
    up = lambda a, r, t=.13: dark(wave(storm(a, r, .3, 500, 9000), ((0, 0), (t, 1), (.3, 0))), ((0, 1500), (.13, 5200), (.3, 1800)))
    skin = lambda n, a, d, r=.8, lo=300, hi=6500, i=.05, o=.15: cut('oga:202-more-sound-effects/Cloth_0%d' % n, a, d, r, lo, hi, i=i, o=o); flap = lambda r, at, hi=2600: peak(swell(cut('oga:' + WF, 0, .86, r, 45, hi, 0, .04, .2), .05, .3), at); page = lambda n, a, d, r, lo=200, hi=9000, i=.004, o=.12: cut('bg:Books, Paper/Page Turn %d' % n, a, d, r, lo, hi, i=i, o=o)
    V = []
    for n, (a, ra, c, ca, m, w, rw, p, fr) in enumerate(((0, .55, 2, .10, 3, .2, 1.5, .165, .62), (1, .46, 3, .35, 4, .9, 1.35, .175, .55), (0, .53, 2, .60, 3, 1.7, 1.6, .165, .60), (2, .42, 3, .75, 2, 2.4, 1.45, .18, .58), (0, .50, 2, .95, 3, 3.1, 1.3, .17, .66), (2, .45, 3, 1.10, 4, 2.7, 1.40, .17, .57), (0, .58, 2, .30, 6, .55, 1.4, .17, .74), (2, .48, 3, .55, 2, 2.05, 1.65, .175, .60))):
        x = lay((0, flap(fr, p), 0), (0, down(w, rw, p), -2), (0, whup((0, 3, 18, 9, 12, 21, 16, 23)[n], .42 + .02 * (n % 4), p + .01), -4), (.0, body(a, ra, p + .02), -9), (p * .4, press(m), -9), (p * .5, skin(c, ca, .26), -15), (p + .2, up(4.2 - w, 1.3 + .1 * (n % 3)), -13), (p + .19, skin(5 - c, ca + .05, .2, 1.), -18))[:int((p + .5) * SR)]
        V.append(fade(tilt(wave(x, ((0, 0), (p * .35, .18), (p * .8, 1), (9, 1))), 300, 2.5), .05, .2))
    B['wing_beat'] = V
    leather = lambda n, r=1., **a: O('fantasy-weapons-and-apparel-sfx-library/quiver-leather-squeeze-%02d' % n, r=r, lo=120, i=.01, o=.12, **a); plume = lambda n, r=1.: O('fantasy-weapons-and-apparel-sfx-library/arrow-feathers-%02d' % n, r=r, lo=500, hi=9000, i=.01, o=.12)
    B['wing_fold'] = [fade(lay((0, skin(c, ca, .6, .75, 250, 3600, .05, .3), -5), (.02, flap(.9, .1, 1800), -6), (.05, leather(l, .7, hi=3800), 0), (.18, plume(f, .55), -7), (.32, leather(l2, .62, hi=2600), -6), (.42, body(0, .6 + .02 * t, .06, 900), -9), (.46, plume(3, .6), -12))[:int(.85 * SR)], .015, .25) for c, ca, l, l2, f, t in ((2, .1, 2, 9, 1, 4), (3, .45, 10, 1, 3, 6), (2, .7, 6, 11, 1, 10))]
    B['wing_open'] = [fade(lay((0, whup(w, .7, .07, 7000), -5), (.05, page(pg, pa, .30, pr), 0), (.0, body(0, .7 + .003 * t, .1, 3200), -3), (.05, S('bb:Organic Wooshes/Slash', r=.5 + .03 * n, lo=200, hi=7000, i=.01, o=.15), -6), (.0, flap(.95, .11, 5000), -1), (.03, down(.4 + w * .2, 1.5, .09, .8, 3.2), -1), (.07, press(m, .4, 130), -10), (.10, skin(2 + n % 2, .3 * n, .5, .9, 350, 8000, .02, .3), -6))[:int(.95 * SR)], .01, .4) for n, (w, t, m, pg, pa, pr) in enumerate(((1, 15, 4, 1, 1.28, .5), (4, 23, 3, 2, .64, .55), (8, 17, 6, 1, 1.30, .62), (11, 30, 1, 3, .84, .5)))]
    foot = lambda h, r=.8, hi=1500: O(HT % h, r=r, lo=45, hi=hi, o=.18)
    B['land_soft'] = [fade(lay((0, foot(h, .85, 900), 0), (.0, boom(n + 1, .85, 130, .5), -3), (.055 + .01 * n, foot(h2, .8, 800), -3), (.01, O('20-rustles-dry-leaves/rustle%02d' % l, d=.5, r=.7, lo=300, hi=4000, i=.01, o=.3), -15), (.02, whup(n * 2 + 1, .5, .06, 1500), -7), (.10, skin(2 + n % 2, .2 + .2 * n, .5, .75, 250, 4500, .05, .3), -11))[:int(.8 * SR)], .002, .3) for n, (h, h2, l) in enumerate(((2, 7, 9), (8, 27, 13), (21, 29, 16), (26, 2, 18)))]
    grit = [O(BFH + 'rock_falling_0%d' % n, lo=400, hi=5000, r=.85) for n in (3, 4, 8, 6, 7)]
    B['land_hard'] = [fade(lay((0, foot(h, .66, 1300), 0), (0, boom(n, .62, 120, 1.), 4), (.0, S('vq:VSCO 1 Percussion/drums/bass/bdrum_muted_fff_%d' % (1 + n % 2), 0, .9, r=.7, lo=26, hi=150, o=.5), 2), (.035, foot(h2, .7, 1500), -3), (.004, O('5-break-crunch-impacts/impactcrunch0%d.mp3' % (1 + n), r=.75, lo=80, hi=3200, d=.8, o=.4), -7), (.09, grit[n], -14), (.2, grit[n + 1], -17), (.02, down(n * .9, 1.5, .09, .7), -8), (.08, skin(2 + n % 2, .1 + .25 * n, .5, .7, 250, 5000, .03, .35), -12))[:int(1.35 * SR)], .0015, .6) for n, (h, h2) in enumerate(((6, 16), (10, 3), (14, 24), (31, 22)))]
    B['take_off'] = [fade(lay((0, foot(h, .8, 1100), -4), (0, boom(n + 3, .8, 130, .5), -4), (.01, O(f'fantozzis-footsteps-grasssand-stone/Fantozzi-Sand{s}', r=.6, lo=200, hi=4500, o=.2), -10), (.0, flap(.5 + .05 * n, .19, 3000), 0), (.02, whup(n * 4 + 2, .36, .17, 3000), -3), (.0, down(n * 1.1, 1.35, .19, .8), -1), (.06, body(k, .44 + .03 * n, .16, 1100), -4), (.06, press(m, .5, 110), -4), (.05, skin(2 + n % 2, .2 * n, .5, .7, 250, 5000, .08, .3), -12), (.42, up(1 + n * .8, 1.2), -12))[:int(.95 * SR)], .004, .35) for n, (h, s, k, m) in enumerate(((3, 'L2', 0, 3), (16, 'R3', 1, 4), (10, 'L3', 0, 6), (24, 'R1', 2, 1)))]

@sound
def dread():
    """somebody freezes: a short breath in (two people, slowed), a drum, a gong and a bowed bass turned round, so that they swell and then are cut off: the world holds its breath"""
    br = lambda a, d, r, k='3-112557-A': cut('esc:' + k, a, d, r, 260, 6500, 10, .06, .05); bow = lambda n, d, r: rev(cut('vq:Strings/Solo Contrabass/' + n, .25, d * r, r, 60, 1800, 0, .01, .1)); gong = lambda n, d, r: rev(cut('vq:VSCO 1 Percussion/varMetal/Gong/' + n, .05, d * r, r, 90, 2600, 0, .01, .15)); drum = lambda n, r: rev(cut('vq:VSCO 1 Percussion/drums/bass/' + n, .0, .5 * r, r, 30, 260, 0, .002, .2))
    B['stare_hit'] = [fade(lay((0, g, -3), (.02, w, -2), (L - len(d) / SR, d, 0), (L - len(b) / SR, b, -1), (L - .02, S('vq:VSCO 1 Percussion/drums/other/ethnic/giant/hand/EthnicLargeHand_hit_pp_%d' % h, 0, .5, r=.55, lo=35, hi=300, o=.3), -7)), .03, .2) for L, g, w, b, d, h in ((.62, gong('gong_hit_p', .6, .8), br(2.55, .5, .8), bow('Trem/BKCtbss_Trem_E1_v2_rr1', .55, .75), drum('bdrum_mp_1', .6), 1), (.70, gong('gong_hit_mp', .66, .7), br(.02, .55, .82, '3-166125-A'), bow('SusNV/BKCtbss_SusNV_F#1_v3_rr1', .6, .6), drum('bdrum_p_1', .55), 2), (.58, gong('gong_smack_light1', .55, .75), br(.0, .5, .85, '1-30709-C'), bow('Trem/BKCtbss_Trem_G#1_v2_rr1', .5, .7), drum('bdrum_mp_2', .6), 3))]
@sound
def blackout():
    """the street's power goes: a big breaker, then one after the other down the street, each darker, softer and with more of the houses in it; under them the hum, a vacuum cleaner and a machine room running down like a reel that somebody holds"""
    pool = ['sfx-circuit-breaker/switch off', '7-mechanical-clicks-and-buzzes/mechanical_clicks-04', 'sfx-circuit-breaker/switch on', '7-mechanical-clicks-and-buzzes/mechanical_clicks-05', '7-mechanical-clicks-and-buzzes/mechanical_clicks-02']; latch = [MW + 'metal_close_01', SX + 'slam_02', MW + 'metal_open_01', MW + 'metal_slam_01']
    def far(x, k): e = [(0, x, 0)] + [(t * (1 + .3 * k), band(x, 120, 1500 - 700 * k), -14 + 8 * k + g) for t, g in ((.09, 0), (.17, -3), (.29, -6), (.43, -9))]; return lay(*e)
    clunk = lambda n, k: far(lay((0, O(pool[n % 5], r=.56 - .06 * k, lo=90, hi=5200 * (1 - k) + 700, d=.05, o=.05), -3), (.045 + .006 * (n % 3), O(latch[n % 4], r=.5 - .05 * k, lo=70, hi=3400 * (1 - k) + 500, d=.11, o=.12), 0), (.045 + .006 * (n % 3), boom(n, .8, 150, .2), -4)), k)
    off = lambda a, d, pts, hi=2600: dark(bend(band(T_.load('esc:3-159348-A', a, d), 60, 7000), pts), ((0, hi), (1.6, 900), (3, 260))); hum = lambda pts, a=0: bend(band(raw('oga:electronic-device-loop/qubodup-edev'), 60, 3000), pts)
    def down(v):
        H = np.tile(T_.load('bb:NazdyNate/NazdyNate - EM Room Noise 1', 2 + v, 3.), 2); h = dark(bend(band(H, 70, 5000), ((0, 1.), (.35, .97), (1.4, .62), (2.9, .16))), ((0, 3800), (1.5, 1100), (3, 220))); h = wave(h[:int(3.1 * SR)], ((0, 1), (.4, .9), (1.6, .5), (3, 0))); m = wave(off(.9 + .3 * v, 3.9, ((0, .95), (.3, .9), (1.6, .5), (2.8, .22)))[:int(2.9 * SR)], ((0, .7), (.3, 1), (1.6, .6), (2.8, 0))); T = [(0, 0), (.24, .12), (.49, .28), (.75, .42), (1.04, .56), (1.38, .70), (1.78, .84), (2.28, .97)]
        return fade(lay((0, clunk(v, 0), 1), (.0, fade(cut('esc:2-117617-A', 1.36, .29, .8, 700), .001, .1), -15), (.0, band(h, 85, 2600), -10), (.0, band(m, 130, 1200), -18), *[(t + .012 * ((i * 7 + v) % 3), clunk(i + v, k), 0 - 9 * k) for i, (t, k) in enumerate(T[1:], 1)])[:int(3.4 * SR)], .001, .6)
    B['power_down'] = [down(0), down(1)]
@sound
def crash():
    """a body goes through a wooden wall at speed: the blow, boards that split at once and one after the other, plaster, and what falls after it"""
    iw = lambda n, hi=9000, **a: O(WD + 'impactwood%02d.mp3' % n, hi=hi, **a); ck = lambda n, hi=9500, **a: O(WD + 'crack%02d.mp3' % n, hi=hi, **a); cr = lambda n, **a: O('5-break-crunch-impacts/impactcrunch0%d.mp3' % n, **a); wf = lambda n, r, **a: O(MW + 'wood_falling_0%d' % n, r=r, lo=80, hi=7500, **a); rk = lambda n, r=.85: O(BFH + 'rock_falling_0%d' % n, r=r, lo=150, hi=7000); q = np.random.default_rng(21)
    chips = [O(MW + n, lo=160, r=1.05) for n in ('wood_cracking_01', 'wood_cracking_02', 'wood_cracking_03', 'wood_cracking_04', 'wood_breaking_01', 'wood_breaking_02')] + [O(BFH + n, lo=160) for n in ('wood_breaking_01', 'wood_breaking_02', 'wood_breaking_03')]
    drum = lambda n, r=.62: S('vq:VSCO 1 Percussion/drums/bass/bdrum_%s' % ('fff_1', 'muted_fff_1', 'fff_2', 'muted_fff_2', 'ff_1', 'muted_ff_1')[n], 0, 1.4, r=r, lo=26, hi=170, o=.9)
    def one(v, big, c1, c2, c3, crn, fall, L):
        x = [(0, iw(big[0], lo=32, d=2.4, o=.7), 0), (0, iw(big[1], r=.68, lo=28, hi=420, d=2., o=.8), 1), (0, drum(v), 1), (.004, O(HT % (6, 10, 14, 24, 31, 3)[v], r=.72, lo=45, hi=1800, o=.2), -2), (.0, cr(crn, lo=120, hi=10000, r=.95), -2), (.045, ck(c1, lo=110, r=.95, d=1.4, o=.4), -2), (.16, ck(c2, lo=110, r=.85, d=1.6, o=.5), -4), (.36, ck(c3, lo=100, r=.78, d=1.5, o=.5), -7)]
        x += [(float(t), chips[int(q.integers(len(chips)))], float(-5 - 9 * t - 3 * q.uniform())) for t in np.sort(q.uniform(.02, .75, 9))]                                       # splinters, thick at first
        x += [(.42 + .22 * i + float(q.uniform(0, .12)), wf(f, .62 + .05 * i), -8 - 1.5 * i) for i, f in enumerate(fall)] + [(.7 + .3 * i, rk((3, 4, 6, 7, 8)[(v * 2 + i * 3) % 5]), -14 - 1.2 * i) for i in range(4)]     # boards and plaster that fall after it
        x += [(.06, dark(wave(cut('esc:5-117773-A', .4 * v, 2.2, 1.3, 90, 6000), ((0, 0), (.12, 1), (.5, .5), (1.6, 0))), ((0, 700), (.15, 3000), (.8, 900))), -13)]     # the air that the wall pushes away
        return fade(lay(*x)[:int(L * SR)], .001, .9)
    B['crash_wall'] = [one(0, (1, 15), 2, 4, 6, 1, (4, 1, 3), 2.7), one(1, (7, 2), 3, 1, 8, 2, (5, 2, 1), 2.5), one(2, (12, 24), 1, 5, 9, 3, (1, 4, 5), 2.8), one(3, (23, 5), 4, 2, 7, 5, (2, 5, 3), 2.6), one(4, (13, 3), 5, 8, 2, 4, (3, 1, 4), 2.9), one(5, (14, 10), 8, 3, 5, 1, (6, 2, 5), 2.6)]

def follow(x, about, hop=.008, win=.045, reach=.14):
    """the exact melody of a cry, looked for near a rough one (second, Hz): the period at which each moment repeats itself best"""
    n = int(win * SR); F = 4 * n; w = np.hanning(n); W = np.fft.irfft(np.abs(np.fft.rfft(w, F)) ** 2); at, hz = zip(*about); T = np.arange(at[0], min(at[-1], (len(x) - n) / SR), hop); R = []
    for t in T:
        s = x[int(t * SR):int(t * SR) + n] * w; c = np.fft.irfft(np.abs(np.fft.rfft(s, F)) ** 2) / (W + 1e-9); f = float(np.interp(t, at, hz)); a, b = int(SR / f / (1 + reach)), int(SR / f * (1 + reach)) + 1; k = a + int(np.argmax(c[a:b])); y0, y1, y2 = c[k - 1], c[k], c[k + 1]; R.append(SR / (k + (.5 * (y0 - y2) / (y0 - 2 * y1 + y2) if a < k < b - 1 and abs(y0 - 2 * y1 + y2) > 1e-12 else 0)) if a < k < b - 1 else f)
    R = signal.medfilt(np.array(R), 7) if len(R) > 7 else np.array(R); R = np.convolve(np.pad(R, 2, mode='edge'), np.ones(5) / 5, 'valid'); return list(zip(T + win / 2, R))
def sing(x, have, want, o=.12):
    """makes a cry follow another melody: have = (second in the recording, Hz) pairs, want = (second, Hz) pairs of the result. The reel turns faster or slower as it needs to, so that several animals become one voice"""
    ht, hf = zip(*have); wt, wf = zip(*want); u = ht[0]; P = []; t = 0.; dt = .004
    while t < wt[-1] and u < ht[-1]: r = float(np.interp(t, wt, wf) / np.interp(u, ht, hf)); P.append((t, r)); u += r * dt; t += dt
    y = bend(x[int(ht[0] * SR):int((ht[-1] + .05) * SR)], P + [(t + 1, P[-1][1])])[:int(t * SR)]; return fade(y, .012, min(o, t * .4))
@sound
def cry():
    """Mothman's call. A cat in a fight, a pig and a peacock, each bent so closely onto one melody that they become one throat; crows for the rasp; a man's screech slowed to a roar, a rooster slowed to a howl, a screaming pig and a bear in the chest. Which of them, and how loud, was tried in some hundreds of mixtures with a machine that names sounds: it hears a roar, a howl, a wild animal, and hardly any more those it is made of"""
    c = lambda k, about, dn=8, lo=180, hi=None: (lambda x: (x, follow(x, about)))(band(quiet(T_.load(k), dn), lo, hi))
    pea = c('oga:peacock-scream/peacockscream', ((0, 640), (.1, 711), (.15, 816), (.2, 882), (.35, 918), (.45, 918), (.5, 882), (.55, 848), (.6, 787), (.7, 735), (.8, 668), (.91, 640)), 6)
    pig = c('esc:1-260640-A', ((.02, 648), (.3, 668), (.5, 668), (.65, 690), (.75, 740), (.9, 770), (1., 787), (1.45, 800), (1.86, 816)), 6, 240)
    cat = c('esc:3-146964-A', ((0, 344), (.1, 408), (.3, 441), (.5, 450), (.6, 420), (.7, 440), (.8, 367), (1, 344), (1.2, 320), (1.5, 306), (2, 322), (2.5, 310), (3, 275), (3.6, 262), (4.5, 272), (4.9, 262)), 14, 200)
    tom = c('esc:3-146965-A', ((0, 350), (.1, 393), (.25, 424), (.6, 416), (.75, 400), (.85, 393), (1, 340), (1.25, 310), (1.5, 306), (1.9, 340), (2.2, 340), (2.6, 310), (3, 290), (3.5, 277), (4, 256), (4.6, 240)), 14, 200)
    hog = lambda a, r: cut('esc:3-233151-A', a, 1.4, r, 200, None, 0, .03, .2); bear = lambda n, r: O('bear-growls/bear_0%d' % n, r=r, d=9, lo=60, hi=1500, i=.08, o=.4, th=-30, tail=-40)
    imp = lambda a, r: cut('oga:evil-screech-1/evil_screech_1', a, 1.25, r, 160, None, 0, .03, .4); rook = lambda r, a=.2, d=1.9: fade(bend(band(T_.load('esc:5-233160-A', a, d), 280), ((0, r), (.9, r * 1.05), (1.5, r * .86), (2.3, r * .5)))[:int(2.6 * SR)], .03, .7); crow = lambda a, d, r: cut('esc:4-173865-B', a, d, r, 300, None, 0, .02, .2)
    M = ((((0, 520), (.08, 760), (.30, 1010), (.75, 1040), (1.10, 900), (1.45, 640), (1.80, 420)), cat, dict(cat=0, pea=-9), ((imp(5.75, .5), -9), (rook(.45), -12), (crow(1.62, .3, .6), -2), (hog(0, .5), -6), (bear(1, .6), -8))),
         (((0, 900), (.10, 1180), (.22, 1000), (.30, 620), (.42, 860), (.62, 1150), (1.05, 1120), (1.4, 900), (1.75, 600), (2.05, 380)), tom, dict(cat=0, pig=0, pea=-9), ((imp(4., .5), 0), (crow(1.62, .3, .6), -8), (hog(0, .5), -12), (bear(2, .55), -4))),
         (((0, 480), (.25, 700), (.55, 840), (.92, 860), (1.00, 1240), (1.3, 1260), (1.55, 980), (1.9, 600), (2.25, 380)), cat, dict(cat=0, pig=-6, pea=-9), ((imp(5.75, .5), 0), (rook(.47), -9), (crow(1.62, .3, .6), -3), (bear(1, .6), -6))),
         (((0, 1250), (.12, 1330), (.45, 1180), (.8, 900), (1.2, 700), (1.6, 540), (1.95, 400)), tom, dict(cat=0, pig=-6, pea=-9), ((imp(4., .55), 2), (crow(2.08, .3, .55), -3), (bear(2, .55), -4))))
    q = np.random.default_rng(4); C = []; N = []
    for n, (m, who, g, low) in enumerate(M):
        L = m[-1][0]; end = 1.62 if n == 2 else L; t = np.arange(0, L + .01, .02); wob = 1 + .010 * np.sin(2 * np.pi * (6.2 + n * .5) * t + n) * np.clip(t * 2, 0, 1) + .008 * np.convolve(q.normal(0, 1, len(t)), np.ones(4) / 4, 'same'); m = list(zip(t, np.interp(t, *zip(*m)) * wob)); half = [(a, f / 2) for a, f in m]
        V = dict(cat=sing(*who, m, .35), pig=sing(*pig, m, .3), pea=sing(*pea, m, .25)); top = [(0, V[k], v) for k, v in g.items()]
        C.append(fade(lay(*top, *[(.03, x, v) for x, v in low])[:int((end + .3) * SR)], .015, .55))
        N.append(fade(band(lay(*[(a, dark(x, ((0, 2200), (.6, 3200), (2, 1300))), v) for a, x, v in top], *[(.02, dark(x, ((0, 2600), (2, 1400))), v + 5) for x, v in low], (.01, sing(*(tom if who is cat else cat), half, .4), -5), (.0, bear(1 + n % 2, .5), -4))[:int((end + .4) * SR)], 70), .03, .65))
    B['call'] = C; B['call_near'] = N

@sound
def power():
    """the lamps: a tick, a buzz that chokes, gone. And the street's power coming back: a breaker, a motor that starts, the hum that finds its note, a tube or two that catch"""
    tick = lambda k, r=1., **a: O(k, r=r, lo=400, o=.06, **a); sw = ('light-switch-turn-on-and-off-sfx-0/light_switch_turn_off', 'various-sound-effects/switch_off', 'mechanical-sounds/lightclunk1', 'light-switch-turn-on-and-off-sfx-0/light_switch_turn_on', 'various-sound-effects/switch_on', 'mechanical-sounds/lightclunk2')
    bz = lambda a, d, r=1.: cut('oga:electric-buzz/buzz_0', a, d * r, r, 180, 7000, 0, .004, .04); tower = lambda a, d, r=1.: cut('bb:NazdyNate/NazdyNate -Computer Tower 4', a, d * r, r, 90, 6000, 0, .004, .05); glass = lambda n, r=1.: S('ken:impact/impactGlass_light_00%d' % n, r=r, lo=900, o=.12)
    B['lamp_die'] = [fade(lay((0, tick(sw[n], r), 0), (.015, bz(a, d, rb), -7), (.012, tower(a * 2 + .4, d, 1.1), -1), (d + .01, tick(sw[(n + 3) % 6], r * 1.3), -7), (d + .02, glass(n % 5, 1.25), -13)), .001, .07) for n, (r, a, d, rb) in enumerate(((1., .10, .30, 1.), (.9, .42, .17, 1.12), (1.1, .60, .42, .94), (1.05, .25, .12, 1.2), (.95, .72, .24, .9), (1., .05, .36, 1.06)))]
    clunk = lambda n, hi, r=.5: lay((0, O(('sfx-circuit-breaker/switch on', '7-mechanical-clicks-and-buzzes/mechanical_clicks-02', '7-mechanical-clicks-and-buzzes/mechanical_button-01')[n % 3], r=r, lo=50, hi=hi, d=.5, o=.25), 0), (0, O(MW + 'metal_close_01', r=.5, lo=60, hi=hi * .7, d=.5, o=.3), -6), (0, boom(n, .7, 150, .6), -4))
    H = np.tile(T_.load('bb:NazdyNate/NazdyNate - EM Room Noise 1', 2.2, 3.), 2); hum = wave(dark(bend(band(H, 70, 5000), ((0, .35), (.5, .62), (1.3, .96), (1.9, 1.02), (2.3, 1.), (3.4, 1.))), ((0, 260), (.7, 900), (1.6, 3600), (3.4, 2400)))[:int(3.3 * SR)], ((0, 0), (.25, .25), (.42, .1), (.6, .5), (.72, .2), (1.2, .9), (1.9, 1), (3.3, 0))); start = wave(dark(bend(band(T_.load('esc:2-141682-A', .25, 3.6), 60, 6000), ((0, .55), (1.6, .9), (3, 1.))), ((0, 500), (1.2, 1600), (3, 900)))[:int(3. * SR)], ((0, 0), (.2, .6), (1.3, 1), (3, 0)))
    B['power_up'] = [fade(lay((0, clunk(0, 4200), 0), (.05, dark(band(hum, 85), ((0, 900), (3, 1100))), -13), (.05, band(start, 120), -4), (.52, clunk(1, 1800, .46), -8), (.95, clunk(2, 1100, .42), -12), (.62, tick(sw[2], 1.4), -13), (.70, bz(.1, .16, 1.1), -15), (.93, tick(sw[0], 1.5), -14), (1.02, bz(.4, .1, 1.2), -16), (1.35, tick(sw[4], 1.4), -16), (1.62, glass(2, 1.3), -20))[:int(3.4 * SR)], .001, .9)]
@sound
def ruin():
    """what is larger than a wall: through a roof, and a part of a house that comes down: it groans, cracks run through it, thicker and thicker, then the mass, thunder and drums at the bottom of it, and stones and boards for a while after"""
    iw = lambda n, r=.8, hi=9000, **a: O(WD + 'impactwood%02d.mp3' % n, r=r, hi=hi, **a); ck = lambda n, r=.8, hi=9000, **a: O(WD + 'crack%02d.mp3' % n, r=r, hi=hi, **a); long = lambda n, a, d, r=.75, lo=70, hi=9000: fade(O('2-wooden-squish-splatter-sequences/crack%d.mp3' % n, a=a, d=d, r=r, lo=lo, hi=hi, th=-60, tail=-60), .03, .5); q = np.random.default_rng(33)
    drum = lambda n, r=.5, d=2.4: S('vq:VSCO 1 Percussion/drums/bass/' + ('bdrum_fff_1', 'bdrum_fff_2', 'bdrum3_fff_1', 'bdrum_ff_1')[n % 4], 0, d, r=r, lo=24, hi=140, o=1.4); sky = lambda k, a, d, r=.7, hi=160: fade(cut('esc:' + k, a, d, r, 26, hi), .06, 1.5); slate = lambda n, r=.7: O('fantozzis-footsteps-grasssand-stone/Fantozzi-Sand' + ('L1', 'R2', 'L2', 'R3')[n % 4], r=r, lo=250, hi=4200, o=.2); groan = lambda a, d, r=.45: O('tree-creaking/tree_creak', a=a, d=d, r=r, lo=70, hi=4000, dn=10, i=.1, o=.5)
    P = [O(BFH + 'rock_falling_0%d' % n, lo=90, hi=7000) for n in (3, 4, 6, 7, 8)] + [O(S2 + 'stones_0%d' % n, lo=90, hi=7000) for n in (1, 2, 3)] + [O(MW + 'wood_falling_0%d' % n, lo=80, hi=7000) for n in (1, 2, 4, 5)] + [O(BFH + n, lo=80, hi=7000) for n in ('wood_falling_01', 'wood_falling_02', 'breaking_01', 'breaking_02', 'falling_03')]   # not rock_falling 1, 2, 5, 9: slowed down they ring like glass
    rest = lambda a, b, n, g0, g1: [(float(t), speed(P[int(q.integers(len(P)))], float(q.uniform(.5, .85))), float(g0 + (g1 - g0) * (t - a) / (b - a) - 4 * q.uniform())) for t in np.sort(a + (b - a) * q.uniform(0, 1, n) ** 1.3)]
    def roof(v, w1, w2, c1, c2, seq): return fade(lay((0, iw(w1, .82, lo=36, d=2.2, o=.6), 0), (0, drum(v, .62, 1.6), 0), (0, slate(v), -10), (.03, slate(v + 1, .55), -11), (.05, iw(w2, .62, hi=700, lo=30, d=2., o=.6), -1), (.06, ck(c1, .85, lo=90, d=1.6, o=.4), -2), (.22, ck(c2, .75, lo=80, d=1.6, o=.5), -4), (.10, long(11 + v % 2, seq, 1.3, .8), -5), (.45, groan(.4 + v * 1.1, .9, .6), -12), *rest(.5, 2.0, 11, -8, -15))[:int(2.7 * SR)], .001, .8)
    B['crash_roof'] = [roof(0, 17, 3, 9, 2, .3), roof(1, 18, 13, 1, 8, 1.4), roof(2, 12, 7, 6, 4, 3.2), roof(3, 23, 2, 8, 5, 4.6)]
    def down(v, T, seqs, w, thunder):
        run = np.cumsum(np.geomspace(.42, .09, 9)); run = run / run[-1] * (T - .25)     # the cracks come faster and faster
        x = [(0, groan(.1 + v * 1.2, 1.5, .5), -9), (.35, groan(3.4 + v * .6, 1.2, .42), -11)] + [(float(t), ck(int(q.integers(1, 10)), float(q.uniform(.62, .9)), lo=70, d=1.1, o=.35), float(-10 + 7 * i / 8)) for i, t in enumerate(run)] + [(T * .55, long(11 + v % 2, seqs[0], 2.2, .72), -7)]
        x += [(T, iw(w[0], .66, lo=28, d=2.6, o=.9), 0), (T + .02, drum(v), 3), (T, long(12 - v % 2, seqs[1], 2.4, .62), -2), (T + .22, iw(w[1], .58, lo=28, d=2.6, o=.9), -2), (T + .3, drum(v + 1, .44), 1), (T + .02, sky(*thunder), 1), (T + .5, iw(w[2], .6, hi=5000, lo=30, d=2., o=.9), -5), (T + .1, O(MW + 'metal_sheet_03', r=.5, lo=60, o=.5), -14), (T + .05, dark(wave(cut('esc:5-117773-A', .3 * v, 3.4, 1.05, 60, 6000), ((0, 0), (.25, 1), (.9, .7), (3, 0))), ((0, 500), (.3, 2600), (1.6, 800))), -8)]
        return fade(lay(*x, *rest(T + .3, T + 2.7, 24, -7, -17))[:int((T + 3.5) * SR)], .02, 1.4)
    B['collapse'] = [down(0, 1.45, (.4, 2.2), (15, 1, 17), ('5-156999-C', .4, 3.4)), down(1, 1.1, (3.4, 1.), (2, 13, 7), ('4-161519-A', 1.3, 3.4)), down(2, 1.8, (4.8, 3.2), (18, 24, 1), ('5-156999-B', .5, 3.4)), down(3, 1.3, (.9, 4.4), (13, 5, 12), ('1-101296-A', .6, 3.6))]
@sound
def iron():
    """cars: the blow, sheet metal that folds, glass, springs. A car that lands: all its weight, then the springs, then what was loose. Poles, wires, and a tire or a tank that gives up"""
    dc = 'dull_metal_collision_%02d'; mt = lambda n, r=.75, **a: O(MT % (dc % n), r=r, lo=50, **a); sh = lambda n, r=.6, **a: O(MW + 'metal_sheet_0%d' % n, r=r, lo=70, **a); drum = lambda n, r=.6, d=1.5: S('vq:VSCO 1 Percussion/drums/bass/' + ('bdrum_muted_fff_1', 'bdrum_fff_1', 'bdrum_muted_ff_1', 'bdrum_fff_2')[n % 4], 0, d, r=r, lo=26, hi=150, o=.8); spring = lambda n, r=.8, **a: O('spring-sounds/door spring - Region #%d' % n, r=r, lo=120, hi=6000, d=.9, o=.4, **a); fall = lambda n, r=.8: O(BFH + 'metal_falling_0%d' % n, r=r, lo=120, hi=8000, o=.3)
    gl = (('esc:2-173559-A', 0, 1.6), ('esc:2-112213-A', .53, 1.4), ('esc:4-204777-A', 1.89, .95), ('esc:2-173607-A', 0, 1.5), ('esc:2-112213-B', 1.01, 1.6), ('esc:4-204777-C', 1.6, 1.4)); glass = lambda n, r=.95: S(gl[n % 6][0], gl[n % 6][1], gl[n % 6][2], r=r, lo=300, o=.4)
    B['crash_car'] = [fade(lay((0, mt(a, .7, d=1.2, o=.4), 0), (0, drum(v), 1), (.0, O('crash-collision/qubodup-crash', r=.72 + .03 * v, lo=60, hi=9000), -3), (.006, sh(s1, .55), 0), (.05, mt(b, .82, d=.9, o=.3), -1), (.04, glass(v), -13), (.09, sh(s2, .48, o=.3), -2), (.16, O(SX + 'metal_%02d' % m, r=.7, lo=70, o=.4), -4), (.30, spring(1 + v % 6), -15), (.42, fall(1 + v % 3), -12), (.75, O(WS + 'metal clatter', a=.2 * v, d=.9, r=.85, lo=150, dn=8, o=.5), -15))[:int(1.9 * SR)], .001, .6) for v, (a, b, s1, s2, m) in enumerate(((7, 3, 3, 6, 12), (11, 5, 6, 2, 9), (10, 1, 5, 3, 7), (12, 4, 3, 5, 11), (9, 7, 6, 4, 12), (6, 11, 2, 3, 8)))]
    B['car_land'] = [fade(lay((0, drum(v + 1, .5, 1.6), 3), (0, mt(a, .58, d=1.4, o=.5), 0), (.0, O(HT % h, r=.6, lo=45, hi=1500, o=.25), -1), (.012, sh(s, .42), -2), (.07, mt(b, .66, d=1., o=.4), -4), (.10, spring(1 + v, .62), -9), (.26, spring(4 + v % 3, .5), -12), (.05, glass(v + 2, .85), -17), (.40, mt(b, .75, d=.7, o=.3), -8), (.42, drum(v, .62, .9), -8), (.62, fall(1 + v % 3, .7), -14), (.8, O(WS + 'loud clatter', a=.1, d=.9, r=.75, lo=120, dn=8, o=.5), -16))[:int(2.1 * SR)], .001, .7) for v, (a, b, h, s) in enumerate(((10, 7, 6, 3), (12, 11, 16, 6), (7, 9, 10, 5), (11, 10, 24, 2)))]
    ck = lambda n, r, **a: O(WD + 'crack%02d.mp3' % n, r=r, **a); iw = lambda n, r, **a: O(WD + 'impactwood%02d.mp3' % n, r=r, **a); groan = lambda a, d, r: O('tree-creaking/tree_creak', a=a, d=d, r=r, lo=80, hi=4500, dn=10, i=.05, o=.3)
    B['pole_snap'] = [fade(lay((0, ck(c1, .58, lo=45, d=1., o=.4), 0), (0, drum(v, .75, .9), -3), (.0, O(MW + 'wood_breaking_0%d' % (1 + v % 2), r=.55, lo=60, hi=7000), -2), (.05, ck(c2, .66, lo=60, d=1.1, o=.4), -2), (.16, iw(w, .7, lo=60, hi=6000, d=1., o=.4), -7), (.2, groan(g, 1.1, .5), -7), (.38, ck(c3, .8, lo=90, d=.7, o=.3), -9), (.8, O(MW + 'wood_cracking_0%d' % (1 + v), r=.7, lo=90), -13))[:int(1.8 * SR)], .001, .6) for v, (c1, c2, c3, w, g) in enumerate(((1, 8, 6, 14, 2.1), (6, 9, 5, 10, .1), (9, 2, 7, 12, 3.7), (8, 1, 4, 11, 4.8)))]
    wh = lambda n, r, hi=9000: S('bb:Organic Wooshes/Whistle %d' % n, r=r, lo=200, hi=hi, i=.02, o=.08); ring_ = lambda n, r, d=.7: O('fantasy-weapons-and-apparel-sfx-library/sword-table-leg-scrape-0%d' % n, r=r, lo=140, hi=6500, d=d, o=.5)
    B['wire_whip'] = [fade(lay((0, wh(w, r, 7000), 0), (.02, S('bb:Organic Wooshes/Swish %d' % sw, r=.8, lo=300, i=.02, o=.1), 0), (.11, O('thwack-sounds/thwack-0%d' % (9 - v), r=.9, lo=200), -2), (.112, ring_(n, .42 + .04 * v), -10), (.112, spring(5 if v % 2 else 2, 1.1), -8), (.26, wh(2 + (w + 2) % 5, r * 1.2, 6000), -6), (.29, S('bb:Organic Wooshes/Swish %d' % (sw + 1), r=1., lo=300, i=.02, o=.1), -7), (.36, ring_(1 + n % 4, .5, .5), -18))[:int(.95 * SR)], .004, .4) for v, (w, r, sw, n, im) in enumerate(((2, .7, 2, 1, 'metal-impact-sounds/clink3'), (6, .8, 4, 4, 'metal-impact-sounds/clink1_0'), (5, .6, 1, 3, MW + 'metal_hit_03'), (3, .75, 3, 2, MW + 'metal_hit_04')))]
    B['car_pop'] = [fade(lay((0, O('25-cc0-bang-firework-sfx/bang_0%d' % b, r=.5, lo=34, hi=1500, o=.5), 0), (0, drum(v, .66, 1.2), 1), (0, sh(s, .5), -7), (.03, dark(cut('esc:3-159347-A' if v else 'esc:3-159346-B', .4, 1.5, 1.1, 500, 9000, 0, .02, .9), ((0, 6500), (.5, 3000), (1.3, 900))), -13), (.10, mt(5, .7, d=.6, o=.3), -10), (.45, fall(2 + v, .8), -17))[:int(1.7 * SR)], .001, .7) for v, (b, s) in enumerate(((4, 3), (6, 6)))]
@sound
def claws():
    """four claws at once: a blow, and the same scratch four times, a little apart. Wall: something that tears, and splinters. Metal: a knife drawn over metal, a sheet. Ground: a shovel, stones. Body (two creatures fight): a punch, leather, cloth that tears, feathers"""
    four = lambda x, gap=.011, spread=.05: lay(*[(i * gap, speed(x, 1 + spread * (i - 1.5)), -i * 1.2) for i in range(4)]); hit = lambda n, r=.85, hi=2200: O(HT % n, r=r, lo=60, hi=hi, d=.4, o=.12)
    rip = lambda k, a, d, r, hi=7000: swell(cut('oga:' + k, a, d, r, 160, hi), .006, .14); chip = lambda n: O(MW + ('wood_cracking_01', 'wood_cracking_02', 'wood_breaking_02', 'wood_cracking_04', 'wood_breaking_01', 'wood_cracking_03')[n], lo=130, r=.95)
    R = (('202-more-sound-effects/Velcro_02', .22, .30, .55), ('5-break-crunch-impacts/impactcrunch03.mp3', .18, .34, .8), ('202-more-sound-effects/Stationery_07', .5, .26, .5), ('202-more-sound-effects/Velcro_02', .36, .26, .48), ('202-more-sound-effects/Stationery_08', .42, .26, .5), ('5-break-crunch-impacts/impactcrunch03.mp3', .30, .36, .7))
    B['claw_wall'] = [fade(lay((0, K('impact/impactPlank_medium_00%d' % (v % 5), r=.8, lo=70, hi=2500), 0), (.0, hit(h), -2), (.010, four(rip(*R[v])), -1), (.02, chip(v), -3), (.13, O(BFH + 'wood_breaking_0%d' % (1 + v % 3), lo=200, r=1.1), -8), (.28, O(MW + 'wood_falling_0%d' % (1 + v % 6), lo=200, r=1.1), -15))[:int(.8 * SR)], .001, .25) for v, h in enumerate((14, 20, 26, 31, 24, 6))]
    scr = lambda n, a, d, r=.8: swell(cut('oga:scrapes/scrape-%d' % n, a, d, r, 180, 9000), .008, .14); knife = lambda n, r=.7: O('fantasy-weapons-and-apparel-sfx-library/sword-table-leg-scrape-0%d' % n, r=r, lo=250, hi=9000, d=.5, o=.3)
    cutlery = lambda n, r: S('bg:Kitchen Knives/Big Knife - Scrape %d' % n, r=r, lo=300, hi=9500, d=.45, i=.008, o=.14)
    B['claw_metal'] = [fade(lay((0, O(MT % ('dull_metal_collision_%02d' % m), r=.85, lo=70, d=.6, o=.3), 0), (.0, hit(h, .85, 1500), -4), (.006, O(MW + 'metal_sheet_0%d' % s_, r=.8, lo=150), -3), (.012, four(cutlery(1 + v, .72), .013), -3), (.015, scr(n, a, .34), -5), (.05, knife(1 + v % 4, .6 + .05 * v), -14))[:int(.75 * SR)], .001, .25) for v, (m, h, s_, n, a) in enumerate(((1, 14, 1, 3, .1), (3, 20, 2, 5, .3), (5, 26, 4, 8, .2), (4, 31, 6, 6, .5), (9, 2, 5, 4, .15), (6, 24, 3, 7, .4)))]
    earth = lambda n, a, d, r=.8: swell(cut('oga:scrapes/scrape-%d' % n, a, d, r, 90, 6000), .01, .14); stone = lambda n, r=.9: O(S2 + 'stones_0%d' % n, r=r, lo=150, hi=8000)
    B['claw_ground'] = [fade(lay((0, hit(h, .75, 1300), 0), (0, boom(v, .9, 160, .4), -3), (.0, O('shovel-sound/shovel_0', d=.2, r=.62 + .05 * v, lo=120, hi=6000, o=.1), -9), (.012, four(earth(1 + v % 2, .2 + .1 * v, .32, .7 + .04 * v), .014), -2), (.012, four(rip('202-more-sound-effects/Velcro_02', .2 + .05 * v, .26, .42, 4500), .014), -7), (.05, stone(1 + v % 3), -7), (.22, O(BFH + 'rock_falling_0%d' % (3, 4, 6, 7, 8, 3)[v], r=1., lo=200), -13))[:int(.8 * SR)], .001, .25) for v, h in enumerate((3, 16, 10, 22, 7, 27))]
    squeeze = lambda n, r=.6: O('fantasy-weapons-and-apparel-sfx-library/quiver-leather-squeeze-%02d' % n, r=r, lo=140, hi=4000, i=.005, o=.15, d=.5); down_ = lambda n: O('fantasy-weapons-and-apparel-sfx-library/arrow-feathers-%02d' % n, r=.7, lo=500, hi=8000, i=.005, o=.15)
    B['claw_body'] = [fade(lay((0, K('impact/impactPunch_heavy_00%d' % v, r=.62, lo=50, hi=1400, d=.4, o=.15), 0), (0, hit(h, .7, 1500), -1), (.010, four(rip('202-more-sound-effects/Velcro_02', a, .3, .5, 5000), .013), -4), (.012, four(rip('202-more-sound-effects/Cloth_03', .2 + .3 * v, .3, .8, 6000), .013), -4), (.02, squeeze(l), -6), (.02, O('25-cc0-mud-sfx/mud_%02d' % m, r=.7, lo=140, hi=3200, d=.4, o=.15), -13), (.10, down_(1 + v % 3), -12))[:int(.8 * SR)], .001, .3) for v, (h, a, l, m) in enumerate(((14, .22, 2, 24), (31, .30, 6, 8), (24, .38, 9, 18), (6, .26, 11, 25)))]
@sound
def flesh():
    """people who are hit or fall: short, dull, clothed; the wet is only a shade of it. A phone, a shoe"""
    cl = [K('rpg/cloth%d' % n, lo=200, o=.15) for n in (1, 2, 3, 4)]; hit = lambda n, r, hi=1600: O(HT % n, r=r, lo=45, hi=hi, d=.5, o=.15); wet = lambda k, r=.8: O(k, r=r, lo=140, hi=3800, d=.4, o=.12); drop = lambda r: K('rpg/dropLeather', r=r, lo=60, hi=3500)
    W = ['25-cc0-mud-sfx/mud_%02d' % n for n in (8, 24, 25, 18, 6, 12)]
    B['body_hit'] = [fade(lay((0, hit(h, .85, 1500), 0), (0, K('impact/impactPunch_heavy_00%d' % (v % 5), r=.8, lo=50, hi=900, d=.35, o=.12), -3), (.006, wet(W[v]), -10), (.01, cl[v % 4], -10))[:int(.42 * SR)], .0015, .16) for v, h in enumerate((32, 20, 31, 19, 14, 15))]
    B['body_fall'] = [fade(lay((0, hit(h, .75, 800), 0), (0, boom(v + 2, .85, 140, .5), -5), (.0, drop(.7 + .04 * v), -3), (.02, cl[v % 4], -7), (.085 + .015 * (v % 3), hit(h2, .8, 900), -5), (.10 + .015 * (v % 3), cl[(v + 1) % 4], -10), (.24, drop(.95), -14))[:int(.72 * SR)], .001, .25) for v, (h, h2) in enumerate(((18, 29), (26, 7), (27, 33), (33, 26), (35, 18), (13, 27)))]
    pc = lambda n, r=1.: S('bg:Retail Therapy/Plastic Case %d' % n, r=r, lo=300, d=.3, o=.1); pt = lambda n, r=1.2: S('bg:Retail Therapy/Plastic Thump %d' % n, r=r, lo=250, d=.25, o=.1); tk = lambda n, r=1.1: K('impact/impactGlass_medium_00%d' % n, r=r, lo=700, d=.25, o=.12)
    B['phone_drop'] = [fade(lay((0, pt(a, 1.25), 0), (.0, K('impact/impactGeneric_light_00%d' % v, r=1.05, lo=300), -3), (.002, tk(v, 1.2), -17), (t, pt(b, 1.4), -5), (t + .002, tk(v + 1, 1.4), -20), (t + u, pt(a, 1.55), -10), (t + u * 1.6, pc(1 + v, 1.3), -15))[:int(.7 * SR)], .001, .15) for v, (a, b, t, u) in enumerate(((2, 5, .19, .12), (4, 8, .16, .10), (9, 3, .23, .13)))]
    B['shoe'] = [fade(lay((0, K('impact/footstep_carpet_00%d' % v, r=1.05, lo=80, hi=4500, d=.3, o=.1), 0), (0, K('impact/impactSoft_medium_00%d' % v, r=1.2, lo=110, hi=3000, d=.25, o=.1), -4), (t, K('impact/footstep_carpet_00%d' % (v + 1), r=1.35, lo=120, hi=5000, d=.2, o=.1), -5), (t + .07, K('impact/impactSoft_medium_00%d' % (v + 2), r=1.4, lo=150, hi=3500, d=.2, o=.1), -12)), .001, .1) for v, t in enumerate((.21, .17, .26))]; B['shoe'][2] = speed(B['shoe'][2], .88)
@sound
def chest():
    """for the chest: large drums and the bottom of a thunder. Most of it lies between 50 and 160 Hz: what is lower than that the small speakers of a headset only swallow"""
    d = lambda k, r, hi=260, L=1.6: S('vq:VSCO 1 Percussion/drums/' + k, 0, L, r=r, lo=38, hi=hi, o=.9); sky = lambda k, a, r=.95: fade(cut('esc:' + k, a, 1.6, r, 45, 220), .01, 1.); shape = lambda x: fade(like(x, ((30, -16), (42, -5), (55, 0), (110, 0), (160, -3), (240, -9), (400, -18), (800, -30), (2000, -46))) * np.interp(np.arange(len(x)) / SR, (0, .12, .5, 1., 1.8), (1, .85, .42, .16, .03)), .001, .5)
    B['boom_low'] = [shape(lay((0, d('bass/bdrum_fff_1', .95), 0), (0, d('other/ethnic/giant/mallet/EthnicLargeMallet_hit_ff_1', .85, 300), -3), (.0, sky('5-156999-C', .5), -6), (0, O('dull-explosion/explosion_dull', r=.7, lo=50, hi=600), -7))), shape(lay((0, d('bass/bdrum_fff_2', .88), 0), (.004, d('other/ethnic/giant/sticks/EthnicLargeSticks_hit_fff_1', .7, 300), -4), (0, sky('4-161519-A', 1.4), -6))), shape(lay((0, d('bass/bdrum3_fff_1', .82), 0), (0, d('bass/bdrum_muted_fff_1', 1., 320), -3), (.0, sky('5-156999-B', .6, .85), -5)))]

WHO = {}; OLD = {}     # who cries in each take (w: a woman, m: a man), and which takes of the same name on the street's tape stay, and whose they are
@sound
def voices():
    """grown people only. Women: w1 Nocturnal_Vanguard, w2 WuxiaScrub, w3 Ferk, w4 Warfork's woman, w5 SkyRae, w6 cicifyre. Men: m1 HaelDB, m2 mieki256, m3 xathien, m4 Warfork's man, m5 thebardofblasphemy, m6 Aharabada, m7 wolfwoot, m8 qubodup. x: a breath, which may be anybody's.
    There are few free screams of women: some come twice, the second time bent onto another melody, so that it is another scream of the same woman.
    Two more packs of men (Badre-Eddine, Unleeched) turned out to be HaelDB and thebardofblasphemy again, sample for sample: left out"""
    v = lambda k, a=None, d=None, r=1., lo=110, hi=None, o=.12, dn=8, tail=-36: S(k, a, d, r=r, lo=lo, hi=hi, dn=dn, i=.004, o=o, th=-26, tail=tail)
    def other(k, a, d, pts, lo=200, o=.25, dn=8): x = T_.load(k)[int(a * SR):int((a + d) * SR)]; return fade(trim(bend(band(quiet(x, dn), lo), pts), -26, -36), .004, o)
    def put(n, *L): B[n] = [x for _, x in L]; WHO[n] = [w for w, _ in L]
    N, SK, EX, RP = 'oga:%s', 'oga:female-warrior-cheer/weirdwarriornosieslol', 'oga:female-exasperated-yell/female_exasperated_yell', 'oga:female-rpg-voice-starter-pack/'; WX, FK, HL, WF_, WM = 'oga:female-high-pitched-scream-sfx/screams_0', 'oga:girly-scream/wscream_2_0', 'oga:please-help-somebody/please_help_somebody', 'war:female/', 'war:male/'; ED, XA, WO = 'oga:male-dead-voice/enemy_dead_', 'oga:steampunk-fantasy-voices/', 'oga:voice-clip-pack-male-adventurer-rpg/'; TB_ = 'oga:grunts-male-death-and-pain/death pain grunts'
    put('scream', ('w3', v(FK, lo=300)), ('w4', v(WF_ + 'death', lo=200, o=.15)), ('w5', v(SK, .35, .98, lo=180, o=.2)), ('w1', other('oga:female-scream-1/female_scream_1', .5, 1.1, ((0, 1.12), (.25, 1.02), (.55, .80), (1.2, .72)), 250)), ('w3', other(FK, 0, .69, ((0, .78), (.18, .92), (.5, .90), (.95, .66)), 300)), ('w2', other(WX, 1.72, 1.5, ((0, .80), (.2, .93), (.45, .84), (1.5, .74)), 350, .45, 14)), ('w4', other(WF_ + 'death', 0, .96, ((0, 1.05), (.3, 1.30), (.6, 1.18), (1., .95)), 220)), ('w5', other(SK, 1.68, .9, ((0, 1.02), (.3, 1.16), (.8, .95)), 200, .2)), ('w1', v(EX, .66, .72, lo=220, o=.2)))
    put('scream_man', ('m5', v(TB_, 3.93, 1.9, o=.3)), ('m3', v(XA + 'Minion_OnFire_002', .04, 1.7, r=.93, o=.35)), ('m4', v(WM + 'falldeath', .16, 1.45, o=.2)), ('m5', v(TB_, 14.44, 1.6, o=.25)), ('m7', v(WO + 'death1', 0, 1.1, o=.2)), ('m3', v(XA + 'Pikeman_Die_001', .09, 1.5, o=.25)), ('m5', v(TB_, 20.35, 1.4, o=.25)), ('m4', other(WM + 'falldeath', .16, 1.45, ((0, .94), (.3, 1.12), (.8, 1.05), (1.5, .8)), 130, .25)), ('m5', v(TB_, 33.5, 1.4, r=.97, o=.3)))
    put('shout', ('w1', v(HL, 2.44, .52, lo=170)), ('w1', v(HL, 4.04, .95, lo=170)), ('w5', v(SK, 3.2, .62, lo=170)), ('w1', v('oga:female-distressed-no-no-no/female_distressed_no_no_no', 5.08, .85, lo=170)), ('w6', v(RP + 'Type 1/damaged3', lo=200)), ('w1', v('oga:come-on-lets-run/come_on_lets_run', .36, 1.35, lo=170)), ('w6', v(RP + 'Type 2/damaged1', lo=200)), ('w4', v(WF_ + 'pain100', lo=180)), ('w1', v(HL, 10.0, 1.12, lo=170)), ('w6', v(RP + 'Type 1/attack3', lo=200)),
        ('m3', v(XA + 'Minion_Feared_001', None, 1.2, o=.2)), ('m4', v(WM + 'death', .05, .85)), ('m6', v('oga:man-hurt-sounds/ManHurt', 2.14, .58)), ('m5', v(TB_, 29.84, .5)), ('m3', v(XA + 'Minion_DieSpike_002', None, 1.2, o=.2)), *[('m2', tilt(v(ED + n, None, .9), 700, 5)) for n in ('46', '11', '09')], ('m8', v('oga:15-vocal-male-strainhurtpainjump-sounds/slightscream-10', None, .7)), ('m7', v(WO + 'hurt0', 0, .5)))
    put('gasp', ('x1', v('esc:5-234335-A', .25, .55, lo=220, dn=12, r=1.05)), ('x2', v('esc:2-95567-A', .1, .8, lo=220, dn=12, r=1.12)), ('w1', v('oga:female-hurt-grunts-groans/female_hurt_grunts_groans_1', 2.08, .62, lo=180)), ('m4', v(WM + 'pain100', None, .5, r=.96)), ('m8', v('oga:15-vocal-male-strainhurtpainjump-sounds/slightscream-03', None, .6)), ('m7', v(WO + 'hurt5', 0, .62)))
    pant = lambda k, a, d, r=1.: fade(trim(cut(k, a, d, r, 230, None, 12, .03, .2), -24, -40), .025, .2)      # quick, shallow, through the mouth: somebody hides
    put('breath', ('x1', pant('esc:5-234335-A', 1.33, 1.85)), ('x2', pant('esc:3-112557-B', .0, 2.12, .97)), ('x1', pant('esc:5-234335-A', 3.12, 1.86, .94)), ('x3', pant('esc:1-30709-B', 2.4, 2.5, 1.1)))
    OLD.update(scream={0: 'w1', 1: 'w2'}, scream_man={0: 'm1', 1: 'm1', 3: 'm1'}, shout={0: 'm1', 1: 'm1', 3: 'm1', 4: 'm1', 5: 'm1', 6: 'm1', 7: 'w4', 8: 'w4'}, gasp={0: 'w4', 1: 'm4', 2: 'w6', 3: 'x4'}, breath={0: 'x5', 1: 'x5', 2: 'x4', 3: 'x5'})
@sound
def feet():
    """somebody runs away: real steps on a pavement, set closer, softer and darker with the distance. One take is two seconds"""
    T = [x for k, d in (('esc:5-244310-A', .30), ('esc:3-94343-A', .28)) for x in hits(k, d, 20, gap=.3, up=7, under=-16, lo=90, dn=10) if len(x) > .16 * SR]; T = [x[max(0, int(np.argmax(rms(x, .01, .001)) * .001 * SR) - int(.03 * SR)):] for x in T]; q = np.random.default_rng(6)
    def run(p, n=8):
        L = []; t = 0.
        for i in range(n): k = i / (n - 1); x = fade(speed(T[int(q.integers(len(T)))], float(q.uniform(1.02, 1.14))), .002, .1); L.append((t, dark(x, ((0, 9000 - 5500 * k), (1, 7000 - 5000 * k))), -11 * k - (1.6 if i % 2 else 0) - float(q.uniform(0, 1.5)))); t += p * float(q.uniform(.95, 1.05))
        return fade(lay(*L), .002, .1)
    B['run_away'] = [run(p) for p in (.29, .27, .31, .28)]
@sound
def guest():
    """somebody comes into the room (a friend who plays along): three knocks on a heavy door, slowed, and the room that answers: the same knocks rolled through a stretch of a recorded storm that dies away. It is the last on the tape, so that nothing else had to move for it"""
    x = cut('esc:5-251426-B', .36, .60, .8, 55, 7000, 8, .002, .05); n = int(.9 * SR); h = band(T_.load('esc:5-117773-A', .3, 3.2)[:n], 120, 2600) * np.exp(-np.arange(n) / n * 5.5); h[:int(.012 * SR)] = 0; y = np.concatenate([x, np.zeros(n)]); w = signal.fftconvolve(x, h)[:len(y)]; w = np.pad(w, (0, len(y) - len(w))); B['knock_room'] = [fade(y + w * G(-15) * np.sqrt((x ** 2).mean() / ((w[:len(x)] ** 2).mean() + 1e-12)), .002, .4)]

# ---------- the rounds ----------
PARTS = {}
def rounds(want=None):
    R = {}; go = lambda n: want is None or n in want
    if go('air_glide'):
        # the air in the ears: a field in Texas in the wind, a storm in Scotland, a roaring wind; evened out, and given the balance that a wind of 12 m/s has in one's own ears
        NOW[0] = 'air_glide'; w = even(raw('air:wind', .1, 14.6, 1., 60), 1.2, .8); s = even(raw('oga:storm-arwen-2022/storm_arwen_2022', 3.2, 18, 1.25, 150), 1.5, .8); r = even(T_.small('5-117773-A', 1.1, 60, 9000, F=1.2), 1.5, .8); x = still(over(over(w, s, -1), r, -2)); x = like(x, ((40, -10), (90, -2), (180, 0), (420, 0), (800, -5), (1500, -12), (3000, -21), (6000, -33), (12000, -50))); R['air_glide'] = dict(x=ring(even(x, .8, .5), 2.2, -23), hz=16000, kb=56, at='point', lufs=-29, near=2, far=99)
    if go('air_dive'):
        # the same storms, faster, with the high rush of 35 m/s, and a skin that flutters in it
        NOW[0] = 'air_dive'; s = even(raw('oga:storm-arwen-2022/storm_arwen_2022', 32, 19, 1.6, 120), 1., .85); w = even(raw('air:wind', .1, 14.6, 1.45, 90), .8, .85); r = even(T_.small('5-117773-A', 1.7, 90, 14000, F=.8), 1., .85); x = still(over(over(s, w, -2), r, 0)); x = like(x, ((40, -9), (90, -3), (200, 0), (700, 0), (1400, -4), (2800, -9), (5000, -15), (9000, -25), (15000, -42)))
        V = [cut('oga:' + WF, .02, .4, r, 90, 3500, 0, .02, .1) for r in (1.6, 1.9, 2.2)] + [cut('bb:Organic Wooshes/Twirl 1', t, .16, .9, 90, 4000, 0, .04, .06) for t in (.42, .57, .72, .88, 1.04, 1.2)] + [cut('oga:202-more-sound-effects/Cloth_03', t, .16, 1.2, 250, 5000, 0, .03, .06) for t in (.3, .5, .75, .95)]
        f = strew(V, len(x) / SR, int(len(x) / SR * 13), 5, (-7, 0), (.85, 1.2), .03, .08); R['air_dive'] = dict(x=ring(over(x, f, -7), 1.6, -22), hz=24000, kb=80, at='point', lufs=-19, near=2, far=99)
    if go('stare'):
        # low and uneasy: two cats that threaten each other, slowed until they hum like something large, a half tone apart, so that they grate; over them, louder, a bowed bass and one that trembles, under them a purr as slow as breath. (With the cats in front a machine ear took it for an idling motor)
        NOW[0] = 'stare'; L = 11.6; t = np.arange(0, L, .05); q = np.random.default_rng(12); drift = lambda f, k: list(zip(t, f * (1 + .022 * np.sin(2 * np.pi * t / L * k + k) + .008 * np.convolve(q.normal(0, 1, len(t)), np.ones(9) / 9, 'same'))))
        tom = lambda k, about, a: (lambda x: (x, [(u, f) for u, f in follow(x, about) if u >= a]))(band(quiet(T_.load(k), 14), 120)); A = tom('esc:3-146964-A', ((0, 344), (.1, 408), (.3, 441), (.5, 450), (.6, 420), (.7, 440), (.8, 367), (1, 344), (1.2, 320), (1.5, 306), (2, 322), (2.5, 310), (3, 275), (3.6, 262), (4.5, 272), (4.9, 262)), 1.); C = tom('esc:3-146965-A', ((0, 350), (.1, 393), (.25, 424), (.6, 416), (.75, 400), (.85, 393), (1, 340), (1.25, 310), (1.5, 306), (1.9, 340), (2.2, 340), (2.6, 310), (3, 290), (3.5, 277), (4, 256), (4.6, 240)), 1.05)
        one, two = even(sing(*A, drift(98., 1), .05), 1.2, .8), even(sing(*C, drift(104., 2), .05), 1.2, .8); n = min(len(one), len(two)); b = lambda m, r, a, d: even(raw('vq:Strings/Solo Contrabass/' + m, a, d, r, 40, 2200), 1.2, .7); lowb = b('SusNV/BKCtbss_SusNV_F#0_v1_rr1', 1.06, .5, 10.6); tr = b('Trem/BKCtbss_Trem_E0_v1_rr1', 1.19, .4, 7.4); pr = ring(raw('oga:cat-purr-meow/cat_purrsleepy_loop', .1, 5.4, .5, 60, 900), .8)
        x = one[:n] / rms(one, .3).max() + .8 * two[:n] / rms(two, .3).max(); x = tilt(x, 110, 2.2); x = over(x, lowb, 3); x = over(x, tr, 6); x = over(x, pr, -10); R['stare'] = dict(x=ring(even(band(x, 45, 3200), 1.6, .6), 2.2, -22, align=.12), hz=12000, kb=48, at='point', lufs=-25, near=3, far=60, fade=.3); PARTS.update(one=one, two=two, lowb=lowb, tr=tr, pr=pr)
    if go('arc'):
        # a live wire on the ground: it strikes, holds for a moment with the hum of the mains in it, spits, lets go again and lies still
        NOW[0] = 'arc'; L = 11.6; n = int(L * SR); q = np.random.default_rng(43); H = ring(raw('bb:NazdyNate/NazdyNate - EM Room Noise 1', 2., 3., 1., 80, 5000), .5, align=.03); H = np.tile(H, 9)[:n]; Z = ring(raw('oga:electric-buzz/buzz_0', .05, .9, .9, 160, 9000), .15, align=.02); Z = np.tile(Z, 40)[:n]; F = even(np.tile(T_.small('2-117617-A', 1.15, 900, 12000, F=.5), 4)[:n], .5, .8); K_ = raw('bb:Record Fuzzies/Big Crackle', .1, 6.3, 1.2, 700, 13000); K_ = np.tile(ring(K_, .5), 4)[:n]
        sp = [fade(O('electricity-sound-effects-0/spark', r=r, lo=300)[:int((.04 + .05 * i) * SR)], .0005, .025 + .035 * i) for r in (.5, .64, .8, .95) for i in (0, 1)] + [O('electricity-sound-effects-0/continuousspark', a=.0, d=.04, r=r, lo=500, o=.02) for r in (.6, .75, .9)] + [cut('esc:2-117617-A', a, .07, 1.1, 1100, 12000, 0, .001, .04) for a in (.42, 1.37, 2.61, 3.84)]; e = np.zeros(n); S_ = np.zeros(n); t = .15
        while t < L - .3:
            hold = float(q.choice([.03, .06, .12, .25, .45, .8], p=[.26, .24, .2, .16, .09, .05])) * float(q.uniform(.8, 1.25)); a, b = int(t * SR), min(n, int((t + hold) * SR)); u = np.arange(b - a) / SR; e[a:b] = float(q.uniform(.4, 1)) * (.22 + .78 * np.exp(-u / float(q.uniform(.03, .2)))) * np.interp(u, np.arange(0, hold + .05, .023), q.uniform(.25, 1.3, len(np.arange(0, hold + .05, .023))))
            for u in [t] + list(t + np.sort(q.uniform(.01, hold + .15, int(1 + hold * 9)))): x = norm(sp[int(q.integers(8 if u == t else len(sp)))]) * (float(q.uniform(.6, 1)) if u == t else G(-20 * q.uniform() - 2)); i = int(u * SR); S_[i:i + len(x)] += x[:max(0, n - i)]
            t += hold + float(q.choice([.03, .08, .2, .5, 1.], p=[.32, .27, .2, .15, .06])) * float(q.uniform(.7, 1.3))
        k = np.hanning(int(.006 * SR)); e = np.convolve(e, k / k.sum(), 'same'); fz = norm(over(over(F, Z, -3), K_, 2)) * e; x = S_ * .8 + fz * .75 + norm(K_) * .06 + norm(H) * (.012 + .16 * e); R['arc'] = dict(x=ring(band(x, 110, 13000), .6, -24), hz=24000, kb=56, at='point', lufs=-21, near=3, far=120, fade=.03)
    pops = lambda: [y for k in ('3-158476-A', '3-145774-A', '4-182368-A', '5-189212-A') for y in hits('esc:' + k, .09, 12, gap=.08, up=9, under=-14, lo=500, dn=6, o=.04)]
    def crackle(L, n, seed, W, r):
        """a fire crackles in flurries, and most of it is faint: single cracks of four recorded fires, thrown over L seconds that way"""
        q = np.random.default_rng(seed); y = np.zeros(int(L * SR)); t = 0.
        while t < L:
            for i in range(int(q.integers(1, 9))):
                a = int((t + q.exponential(.05) * i) * SR); x = norm(speed(W[int(q.integers(len(W)))], float(q.uniform(*r)))) * G(-22 * q.uniform() ** .8)
                if a < len(y): y[a:a + len(x)] += x[:len(y) - a]
            t += q.exponential(4.5 / n)
        return y
    camp = lambda k, r, L: even(np.tile(T_.small(k, r, 40, 14000, F=1.), 6)[:int(L * SR)], 1.5, .5)
    if go('fire'):
        # a fire as large as a car or a porch: a camp fire and a fireplace, slowed, so that they grow, their crackling, and now and then a beam that gives
        NOW[0] = 'fire'; L = 12.5; x = over(over(camp('1-17808-A', .8, L), camp('1-17808-B', .7, L), -3), even(raw('oga:fireplace-sound-loop/fire', .5, L * .7 + .1, .7, 45, 700)[:int(L * SR)], 1.5, .5), -3); x = like(x, ((40, -8), (90, -1), (200, 0), (400, -2), (800, -6), (1600, -11), (3200, -14), (6400, -17), (12000, -25)))
        W_ = strew([O(MW + 'wood_cracking_0%d' % n, r=.8, lo=120, hi=8000) for n in (1, 2, 3, 4)], L, 5, 8, (-9, -1), (.7, 1.), .002, .2); R['fire'] = dict(x=ring(over(over(x, crackle(L, 15, 3, pops(), (.65, 1.1)), 1), W_, -9), 1.8, -26), hz=24000, kb=64, at='point', lufs=-23, near=4, far=140, fade=.8)
    if go('fire_small'):
        # as large as a waste bin
        NOW[0] = 'fire_small'; L = 9.8; x = over(camp('4-182368-A', 1.02, L), camp('4-181563-A', 1.1, L), -4); x = like(x, ((60, -14), (120, -5), (250, 0), (500, -1), (1000, -5), (2000, -9), (4000, -12), (8000, -15), (14000, -26))); R['fire_small'] = dict(x=ring(over(x, crackle(L, 11, 31, pops(), (.85, 1.35)), 1), 1.5, -23), hz=24000, kb=56, at='point', lufs=-31, near=2, far=45, fade=.6)
    if go('panic'):
        # grown people, some hundred meters off: a crowd that calls, and over it single screams and shouts, all of them with the street between them and the ear
        NOW[0] = 'panic'; keep = dict(B), dict(WHO), dict(OLD); voices(); L = 16.5; q = np.random.default_rng(19); P = [x for n in ('scream', 'shout', 'scream', 'shout', 'scream_man') for x in B[n]]; q.shuffle(P); B.clear(); B.update(keep[0]); y = np.zeros(int((L + 2) * SR))
        for i, t in enumerate(np.sort((np.arange(38) + q.uniform(-.3, 1.3, 38)) / 38 * L)): t = max(0., float(t)); x = norm(speed(P[i % len(P)], float(q.uniform(.92, 1.06)))); d = float(q.uniform(0, 1)); x = band(x, 180, 3600 - 2200 * d) * G(-12 * d); a = int(t * SR); y[a:a + len(x)] += x[:len(y) - a]
        e = y.copy()
        for k in range(14): t = .03 + .62 * ((k + q.uniform(0, .8)) / 14) ** 1.25; m = int(t * SR); e[m:] += band(y, 200, 2600 - 130 * k)[:-m] * G(-15 - 14 * t) * (1 if q.random() < .5 else -1)     # what the houses throw back
        e = e[:int(L * SR)]; w = even(raw('oga:crowd-shoutingspeaking-ambience/crowd_shouting_0', 3., L + .5, .94, 200, 1700), 1.5, .5); x = over(band(e, 200, 2800), w, -9); R['panic'] = dict(x=ring(even(x, 2., .4), 1.6, -23), hz=12000, kb=40, at='point', lufs=-26, near=30, far=420, fade=.8)
    return R

# ---------- onto the tape ----------
# how loud each is in life, in LUFS where it is `near` meters away, how far it carries, and how much the pitch may wander (share)
LIFE = dict(knock_room=(-20, 2, 90, 0), scream=(-15, 3, 260, .03), scream_man=(-16, 3, 260, .03), shout=(-19, 3, 200, .03), gasp=(-28, 1.5, 45, .03), breath=(-31, 1.2, 25, .03), run_away=(-30, 2, 60, .04), power_up=(-20, 8, 300, 0), lamp_die=(-27, 3, 90, .06), crash_roof=(-10, 6, 420, .05), collapse=(-8, 9, 600, .04), crash_car=(-10, 5, 420, .05), car_land=(-9, 6, 450, .05), pole_snap=(-12, 5, 380, .05), wire_whip=(-19, 3, 150, .06), car_pop=(-10, 6, 450, .04), claw_wall=(-18, 2.5, 130, .06), claw_metal=(-17, 2.5, 150, .06), claw_ground=(-20, 2.5, 110, .06), claw_body=(-16, 3, 160, .06), body_hit=(-21, 2, 80, .06), body_fall=(-22, 2, 80, .06), phone_drop=(-26, 1.5, 45, .05), shoe=(-35, 1.2, 25, .06), boom_low=(-17, 4, 300, .04), wing_beat=(-18, 2.5, 90, .05), wing_fold=(-30, 1.5, 40, .05), wing_open=(-19, 2.5, 110, .05), land_soft=(-22, 2.5, 90, .05), land_hard=(-13, 4, 260, .05), take_off=(-19, 2.5, 110, .05), call=(-9, 10, 700, .03), call_near=(-16, 2, 300, .03), stare_hit=(-21, 5, 90, .04), power_down=(-14, 8, 400, 0), crash_wall=(-9, 6, 450, .05))
WIDE = {'wing_beat', 'wing_open', 'wing_fold'}   # in one's own ears these are two: one take on the left, another on the right
KEEP = {'power_down', 'stare_hit'}               # these begin softly or must keep their length
TRY = WORK / 'game_tools' / 'try'
def wav(name, x): TRY.mkdir(parents=True, exist_ok=True); subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', str(TRY / (name + '.wav'))], input=x.astype(np.float32).tobytes(), check=True)
PART = '----------'
def kits(): """the creatures that have a tape of their own"""; return sorted(f.stem[5:] for f in OUT.glob('game_*.json'))
def credits(kit, title, text):
    """the credits have a part for Mothman (kit None) and one for each other creature (kits.py): who writes one leaves the others as they are"""
    f = OUT / 'game_credits.txt'; P = re.split(r'(?m)^(?=%s )' % PART, f.read_text()) if f.exists() else ['']; rest = {p.split(' (')[0][len(PART) + 1:]: p for p in P[1:]}; own = P[0]
    if kit is None: own = text
    else: rest[title] = text
    f.write_text(''.join(p.rstrip('\n') + '\n\n' for p in [own] + [rest[t] for t in sorted(rest)]).rstrip('\n') + '\n')
def main():
    want = sys.argv[1].split(',') if len(sys.argv) > 1 else None
    for f in ORDER:
        if not want or want == ['all'] or f.__name__ in want: NOW[0] = f.__name__; f(); RAW.clear()
    if want:
        for n, V in B.items():
            L, W = level(V, n in KEEP); print(n, len(W), 'takes', [round(len(x) / SR, 2) for x in W], 'at', round(L, 1), 'LUFS'); [wav(f'{n}_{i}', x) for i, x in enumerate(W)]
        for n, r in rounds(want).items(): x = r['x']; wav('round_' + n, np.concatenate([x, x])); print('round', n, round(len(x) / SR, 2), 's, twice in the file')
        return
    T = []; J = {}; at = .12
    for n, V in sorted(B.items(), key=lambda e: e[0] != 'crash_wall'):
        L, W = level(V, n in KEEP); gn, near, far, wob = LIFE[n]; J[n] = dict(t=[], g=round(G(gn - L), 4), n=near, f=far, w=wob, **({'wide': 1} if n in WIDE else {}), **({'who': WHO[n], 'old': OLD[n]} if n in WHO else {})); assert n not in WHO or len(WHO[n]) == len(W)
        for x in W: J[n]['t'].append([round(at, 4), round(len(x) / SR, 4), round(lufs(x), 1)]); T.append((at, x)); at += len(x) / SR + .07
    y = np.zeros(int((at + .15) * SR)); [y.__setitem__(slice(int(round(a * SR)), int(round(a * SR)) + len(x)), x) for a, x in T]
    # the first thing on the tape is a hard, short blow: by it the page finds out where its own decoder puts the beginning
    size = T_.mp3('game', y, 0, 6); print('game.mp3 %.1f s %d KB, %d sounds, %d takes' % (len(y) / SR, size // 1024, len(B), len(T))); D = {}; tot = size
    for n, r in rounds().items():
        x = r['x']; q = int(.3 * SR); s = T_.mp3('game_' + n, np.concatenate([x[-q:], x, x[:q]]), r['kb']); tot += s; L = lufs(x, True); D[n] = dict(f='game_' + n + '.mp3', lead=.3, loop=round(len(x) / SR, 6), hz=r['hz'], at=r['at'], g=round(G(r['lufs'] - L), 4), l=round(L, 1), n=r['near'], far=r['far'], **({'fade': r['fade']} if 'fade' in r else {})); print('game_%s.mp3 %.1f s %d KB, %.1f LUFS' % (n, len(x) / SR, s // 1024, L))
    z = T_.back('game'); first = next(iter(J.values()))['t'][0][0]; h = z[:int((first + .25) * SR)]; mark = float(np.argmax(np.abs(h) > np.abs(h).max() * .2)) / SR; lag = int(np.argmax(signal.correlate(z[:SR], y[:SR], 'full'))) - SR + 1; assert abs(lag) < 3, lag
    (OUT / 'game.json').write_text(json.dumps(dict(file='game.mp3', first=first, mark=round(mark, 5), s=J, beds=D, kits=kits(), head={'knock': 'knock_room'}), separators=(',', ':'))); print('together', tot // 1024, 'KB'); C = {}
    for k, ((t, by, url, lic), names) in USE.items(): C.setdefault((by, url, lic), []).append((t, names))
    lines = ['Recordings used in the sounds of the game: Mothman and what he does to the street, then the other creatures. Every one was given to the public domain by its maker. Nothing is synthesized.', 'They were cut, filtered, tuned up or down, turned round and laid over each other by _cryptids/audio/game.py.', '%d recordings by %d makers. After each: where it is heard.' % (len(USE), len({c[0] for c in C})), '']
    for (by, url, lic), v in sorted(C.items(), key=lambda c: (c[0][0].lower(), c[0][1])): lines += [f'{by} | {lic} | {url}'] + [f'    {t}   ({", ".join(sorted(n))})' for t, n in sorted(v, key=lambda e: e[0])]
    credits(None, '', '\n'.join(lines) + '\n')
if __name__ == '__main__': main()
