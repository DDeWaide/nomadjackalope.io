"""Every sound of the museum.   python3 _cryptids/audio/bank.py VSCO_DIR ESC_DIR
Nothing is synthesized: each sound is a recording that its maker gave to the public domain (CC0), cut, tuned up or down, and laid over others.
VSCO_DIR: github.com/sgossner/VSCO-2-CE (Keys/Organ/Quiet, Percussion, Percussion/Glock, Strings/Harp, Strings/Solo Contrabass/Pizz, Woodwinds/Flute/expvib).
ESC_DIR: a clone of github.com/karolpiczak/ESC-50; of its clips only those are used that its LICENSE file marks CC0.
Writes cryptids/audio/bank.mp3 with bank.json (where each short sound lies in it), the loops, the music, and credits.txt."""
import json, pathlib, re, subprocess, sys, wave
import numpy as np
from scipy.io import wavfile
from scipy import signal
HERE = pathlib.Path(__file__).resolve(); sys.path.insert(0, str(HERE.parents[2] / '_badlands' / 'audio')); from music import Player, midi, gain, SR
VS, ESC = sys.argv[1], pathlib.Path(sys.argv[2]); OUT = HERE.parents[2] / 'cryptids' / 'audio'; OUT.mkdir(exist_ok=True, parents=True); USED = {}
LIC = {m[1]: (m[2], m[4], m[3]) for m in re.finditer(r'- \[(\S+?)\.ogg\]: clip derived from (.*?) \((http\S+)\) by (.*?) \[CC0\]', (ESC / 'LICENSE').read_text(errors='replace'))}
def clip(n):
    f = next((ESC / 'audio').glob(n + '-*.wav')); assert n in LIC, n + ' is not CC0'; USED[n] = LIC[n]; w = wave.open(str(f)); return np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(float) / 32768
def perc(n):
    sr, d = wavfile.read(VS + '/Percussion/' + n + '.wav'); x = d.astype(float) / np.iinfo(d.dtype).max; x = x.mean(1) if x.ndim == 2 else x; USED['VSCO'] = ('VS Chamber Orchestra: Community Edition', 'Versilian Studios', 'https://github.com/sgossner/VSCO-2-CE'); return x if sr == SR else signal.resample_poly(x, SR, sr)
def band(x, lo=None, hi=None, n=2):
    if lo: x = signal.sosfilt(signal.butter(n, lo, 'high', fs=SR, output='sos'), x)
    if hi: x = signal.sosfilt(signal.butter(n, hi, fs=SR, output='sos'), x)
    return x
def speed(x, r): i = np.arange(int(len(x) / r) - 1) * r; j = i.astype(int); f = i - j; return x[j] * (1 - f) + x[np.minimum(j + 1, len(x) - 1)] * f
def cut(x, a, d): return x[int(a * SR):int((a + d) * SR)].copy()
def fade(x, i=.004, o=.05): x = x.copy(); n = min(len(x), int(i * SR)); m = min(len(x), int(o * SR)); x[:n] *= np.linspace(0, 1, n); x[-m:] *= np.linspace(1, 0, m) ** 1.5; return x
def shape(x, pts): t = np.arange(len(x)) / SR; return x * np.interp(t, *zip(*pts))
def norm(x, db=-3): return x * gain(db) / max(np.abs(x).max(), 1e-6)
def lay(*xs):
    n = max(int(a * SR) + len(x) for a, x, _ in xs); y = np.zeros(n)
    for a, x, g in xs: i = int(a * SR); y[i:i + len(x)] += norm(x, 0) * gain(g)
    return y
def room(x, t=1.1, wet=.25, hi=4200, seed=3): r = np.random.default_rng(seed); n = int(t * SR); h = r.standard_normal(n) * np.exp(-6.9 * np.arange(n) / n); h[:int(.012 * SR)] = 0; h = band(h, 180, hi); h /= np.sqrt((h ** 2).sum()); y = np.concatenate([x, np.zeros(n)]); return y + signal.fftconvolve(y, h)[:len(y)] * wet
E = lambda n, a, d, r=1., lo=None, hi=None, i=.004, o=.06: fade(speed(band(cut(clip(n), a, d), lo, hi), r), i, o)
P = lambda n, d=9, r=1., lo=None, hi=None, o=.08: fade(speed(band(cut(perc(n), 0, d), lo, hi), r), .001, o)
B = {}
def bank():
    wind = clip('5-117773-A'); gustw = lambda r, L, pk, a=0, lo=None, hi=None: shape(speed(band(cut(wind, a, L * r + .1), lo, hi), r)[:int(L * SR)], [(0, 0), (pk, 1), (L, 0)])
    B['buzz'] = [fade(E('5-195517-A', a, .30, .42, 60), .01, .06) for a in (.2, .9)]
    B['creak'] = [E('1-51805-A', .74, 1.10, .8), E('3-103401-A', 0, .72, .7)]
    B['wings'] = [lay((0, gustw(1.7, .26, .07, .3, 90, 2600), 0), (.02, E('3-94342-A', .02, .16, .6, 200, 3000), -13)), lay((0, gustw(1.5, .30, .09, 1.7, 80, 2300), 0), (.03, E('3-94342-A', .80, .13, .55, 200, 3000), -13))]
    B['burst'] = [lay((0, E('2-117616-A', 0, .53, .62, None, 5200, o=.3), 0), (.05, E('1-103995-A', .02, .9, .7), -9), (.16, E('3-94344-A', .49, .47, .7), -12))]
    B['scream'] = [lay((0, E('1-260640-A', 0, 1.9, .62, 200, 5200, i=.02, o=.4), 0), (.03, E('3-146972-A', .17, .54, .42, i=.03, o=.3), -6)), lay((0, E('1-260640-A', 3.47, .45, .5, 200, 5200, i=.02, o=.3), 0), (0, E('4-120160-A', 1.32, .72, .5, o=.3), -5))]
    B['glass'] = [E('3-203373-A', 0, .9, 1., o=.3), E('2-173607-A', .03, 1.2, 1., o=.4)]
    B['hoof'] = [lay((0, P('LogDrumLo_MedM_v2_rr1_Sum', .25, .9), 0), (0, P('Claves1_Hit_v1_rr1_Sum', .06, .45), -10)), lay((0, P('LogDrumLo_MedM_v2_rr2_Sum', .25, .82), 0), (0, P('Claves1_Hit_v1_rr2_Sum', .06, .42), -10))]
    B['brick'] = [lay((0, P('Claves1_Hit_v2_rr1_Sum', .08, .36), 0), (.01, E('3-94344-A', 1.25, .20, .8), -8)), lay((0, P('Claves1_Hit_v2_rr2_Sum', .08, .31), 0), (.02, E('3-94344-A', 1.96, .22, .7), -8))]
    B['scrape'] = [E('1-9886-A', .51, .77, .42, 80, 3600, i=.05, o=.2), E('4-251645-A', .61, .31, .3, 80, 3400, i=.05, o=.2)]
    B['hiss'] = [E('4-133047-A', 1.11, .98, .85, 700, None, i=.03, o=.3), E('4-133047-A', 2.72, .61, .8, 700, None, i=.03, o=.3), E('2-144031-A', .25, .40, .45, 900, None, i=.02, o=.3)]
    B['growl'] = [E('1-59513-A', .83, .93, .52, 40, 2600, i=.04, o=.3), E('1-59513-A', 2.06, .52, .46, 40, 2600, i=.04, o=.3)]
    B['roar'] = [lay((0, E('3-163727-A', 0, 1.98, .56, 35, 2200, i=.05, o=.6), 0), (.1, E('1-59513-A', .83, .93, .36, 40, 3000, i=.1, o=.6), -3)), lay((0, E('1-202111-A', .66, 1.27, .5, 35, 2400, i=.05, o=.5), 0), (.05, E('1-59513-A', 2.06, .52, .3, 40, 3000, i=.1, o=.5), -3))]
    B['chew'] = [E('3-94342-A', .02, .40, .75, 120, 5000), E('3-94342-A', 1.95, .36, .8, 120, 5000)]
    B['fuse'] = [E('2-144031-A', .25, .40, .30, 1200, None, i=.02, o=.4)]
    B['boom'] = [lay((0, E('2-117616-A', .77, .87, .55, None, 4200, o=.6), 0), (0, P('BDrumNewhit_v7_rr1_Sum', 1.6, .7), -1), (.12, E('5-156999-A', 1.2, 1.6, .8, None, 1600, i=.05, o=1.), -7))]
    B['sneeze'] = [E('2-82538-A', .30, .68, .62, 60, 5200, o=.2)]
    B['thud'] = [lay((0, P('BDrumNewhit_v4_rr1_Sum', .5, .9, None, 700), 0), (0, E('1-223162-A', .02, .16, .6), -4)), lay((0, P('BDrumNewhit_v4_rr2_Sum', .5, .8, None, 700), 0), (0, E('1-223162-A', .02, .16, .52), -4))]
    B['click'] = [E('1-81851-A', 1.11, .10, .8), E('1-81851-A', 1.47, .10, .7)]
    B['goat'] = [E('1-121951-A', .80, .86, 1.12, 200, None, i=.02, o=.15), E('5-200329-A', 0, .77, 1.15, 200, None, i=.02, o=.15)]
    B['crack'] = [E('2-123712-A', .02, .43, .8), lay((0, P('Claves1_Hit_v3_rr1_Sum', .1, .55), 0), (.02, E('2-123712-A', 3.61, .24, .7), -3))]
    B['whoosh'] = [gustw(1.25, .55, .22, .4, 120, 3400), gustw(1.1, .62, .26, 2.0, 120, 3000)]
    B['stone'] = [lay((0, E('3-94344-A', .49, .47, .42, 60, 3200, i=.03, o=.3), 0), (.05, E('4-251645-A', .20, .23, .25, 60, 2000, i=.05, o=.3), -4), (.9, P('LogDrumLo_MedM_v3_rr1_Sum', .3, .5, None, 900), -7))]
    B['grunt'] = [E('3-257858-A', .75, .26, .52, 50, 2600, i=.02, o=.12), E('3-257858-A', 2.77, .27, .5, 50, 2600, i=.02, o=.12), E('3-257858-A', 3.47, .26, .48, 50, 2600, i=.02, o=.12)]
    B['screech'] = [E('3-117293-A', .58, .48, .72, 300, None, i=.01, o=.15), E('3-117293-A', 3.75, .50, .66, 300, None, i=.01, o=.15)]
    B['clang'] = [P('Anvil_Hit1_v2_Sum', 1.4, .62, o=.8), P('BrakeDrum1_Hammer_v2_Sum', 1.2, .55, o=.7)]
    B['zap'] = [lay((0, E('5-195518-A', 3.79, .42, .9, 200, None, o=.12), 0), (0, E('2-117617-A', 1.36, .29, 1.5, 900), -2), (.10, E('2-117617-A', .17, .08, 1.3, 900), -3)), lay((0, E('5-195518-A', 3.90, .30, 1.1, 200, None, o=.12), 0), (.02, E('2-117617-A', .53, .08, 1.4, 900), -2), (.12, E('2-117617-A', .87, .07, 1.6, 900), -3))]
    B['gulp'] = [E('3-145387-A', 1.70, .16, .75), E('1-87565-A', 1.16, .45, .8)]
    B['snap'] = [lay((0, P('Claves1_Hit_v3_rr2_Sum', .07, .8), 0), (0, E('1-103999-A', .02, .10, .8), -4))]
    B['croak'] = [E('5-187201-A', 0, .56, .62, 80, 3600, i=.02, o=.1), E('5-187201-A', 1.54, .59, .56, 80, 3600, i=.02, o=.1)]
    B['sand'] = [E('1-61534-A', 2.12, .91, .55, 300, 6000, i=.08, o=.4), E('1-61534-A', 3.72, .75, .5, 300, 6000, i=.08, o=.4)]
    B['tv'] = [E('4-146200-A', .5, .7, 1.25, 1500, None, i=.01, o=.1)]
    B['step'] = [E('1-223162-A', .02, .16, .85), E('1-155858-A', 4.01, .12, .8)]
    B['rattle'] = [E('2-118817-A', .04, .33, .9, 500), P('Guiro-Fast_v1_Sum', .5, 1.2, 400)]
    B['squeak'] = [E('1-51805-A', .41, .07, .62, 400), E('1-51805-A', 2.90, .22, 1.7, 900)]
    B['snort'] = [E('3-257858-A', 4.47, .26, .7, 60, 4200), E('2-166644-A', 2.22, .22, .7, 60, 4200)]
    B['sheep'] = [E('2-182508-A', 2.52, .47, 1., 200, None, i=.02, o=.1), E('5-200329-A', 1.93, 1.0, 1., 200, None, i=.02, o=.2)]
    B['knock'] = [P('LogDrumHi_MedM_v2_rr1_Sum', .3, .8), P('LogDrumHi_MedM_v2_rr2_Sum', .3, .72)]
    B['bite'] = [lay((0, P('Claves1_Hit_v2_rr1_Sum', .06, .7), 0), (.02, E('3-94342-A', 2.74, .22, .7, 150, 4500), -2))]
    B['squelch'] = [E('2-122763-A', .14, .18, .6), E('1-51147-A', .03, .20, .6, 100, 5000)]
    B['splash'] = [E('3-164593-A', .13, .55, .8, o=.3), E('3-164592-A', 0, .44, .8, o=.2)]
    B['bark'] = [E('1-32318-A', .14, .20, .62), E('1-32318-A', 2.99, .24, .58), E('1-59513-A', 4.16, .26, .62)]
    B['snore'] = [E('4-183882-A', .17, 1.12, .62, 40, 2600, i=.1, o=.4), E('5-233312-A', 3.22, 1.26, .7, 40, 2600, i=.1, o=.4)]
    fire = clip('3-158476-A'); B['flame'] = [lay((0, gustw(.62, 1.5, .25, 0, 50, 1800), 0), (0, fade(speed(cut(fire, .58, 1.0), .7), .05, .5), -9)), lay((0, gustw(.75, 1.1, .16, 1.4, 60, 2200), 0), (0, fade(speed(cut(fire, 3.37, .58), .6), .03, .4), -9))]
    B['yawn'] = [lay((0, E('1-30709-A', 1.84, .70, .42, 60, 2400, i=.15, o=.5), 0), (.1, E('2-104877-A', .1, 1.2, .5, 40, 900, i=.2, o=.6), -10))]
    B['gust'] = [gustw(.85, 2.2, .8, .2, 60, 2200)]
    B['snatch'] = [lay((0, gustw(2.0, .17, .05, 1.1, 200, 4200), 0), (.03, P('Quinto-Tap1_v1_rr1_Sum', .12, .9), -6))]
    B['tick'] = [lay((0, E('1-62849-A', 1.29, .11, .55), 0), (0, P('BrakeDrum1_Hammer_v1_Sum', .10, .8, 300), -13)), lay((0, E('1-62849-A', 2.30, .12, .5), 0), (0, P('BrakeDrum1_Hammer_v1_Sum', .10, .7, 300), -13))]
    B['steam'] = [E('2-81112-A', 1.51, .33, .28, 500, None, i=.02, o=.7)]
    B['clink'] = [E('2-173607-A', 1.68, .24, .8, 600), E('3-147342-A', .83, .13, .7, 600)]
    B['poof'] = [lay((0, E('5-160614-A', .84, .64, .8, 60, 2600, i=.004, o=.4), 0), (.02, gustw(1.2, .5, .06, .8, 200, 4000), -5))]
    B['pig'] = [E('1-260640-A', 2.62, .20, 1.), E('1-260640-A', 3.47, .45, 1.05), E('2-158746-A', .04, .6, 1.)]
    B['pour'] = [E('1-50625-A', .77, 1.44, .95, 200, None, i=.05, o=.3)]
    B['loom'] = [lay((0, P('LogDrumHi_MedM_v1_rr1_Sum', .3, .7), 0), (.10, E('2-118624-A', .02, .22, .8), -5), (.30, P('Ratchet1-Crank_v1_rr1_Sum', .25, .9, 300), -10)), lay((0, P('LogDrumHi_MedM_v1_rr2_Sum', .3, .62), 0), (.12, E('2-118624-A', .30, .25, .8), -5))]
    B['laugh'] = [room(E('3-118487-A', .97, 1.37, .94, 150, None, i=.01, o=.2), 1.4, .3)]
    B['quake'] = [lay((0, E('4-161519-A', 1.88, .86, .5, None, 500, i=.1, o=.9), 0), (.2, E('4-161519-A', 1.36, 1.3, .6, None, 400, i=.2, o=.9), -3))]
    B['wave'] = [E('2-133863-A', 2.2, 1.6, .7, 80, 4200, i=.5, o=.9)]
    B['high'] = [lay((0, E('3-94344-A', .49, .47, .42, 60, 3200, i=.03, o=.3), -6), (0, P('Anvil_Hit1_v1_Sum', 1.6, .42, 200, o=1.1), 0))]
    bt = perc('BellTree_Stroke2_v1_Sum'); rv = fade(cut(bt, 0, 1.3)[::-1], .4, .02); B['take'] = [lay((0, rv, -4), (1.22, fade(cut(bt, 0, 2.2), .002, 1.4), 0), (1.22, P('BDrumNewhit_v3_rr1_Sum', .8, .8, None, 500), -4))]
    B['hum'] = [fade(speed(band(cut(clip('3-182710-A'), .3, .9), 30, 420), .45), .4, .7)]
    B['key'] = [lay((0, E('1-62594-A', 1.22, .09, .9), 0), (0, P('Claves1_Hit_v1_rr1_Sum', .04, .6), -9)), lay((0, E('1-62594-A', 1.69, .09, .85), 0), (0, P('Claves1_Hit_v1_rr2_Sum', .04, .55), -9))]
    B['paper'] = [E('3-94342-A', .02, .60, 1.35, 700, None, i=.02, o=.2)]
    LOUD = dict(hum=-9, buzz=-14, wings=-5, creak=-8, step=-10, tv=-14, squeak=-12, sheep=-7, goat=-6, tick=-9, sand=-8, snore=-8, click=-10, clink=-9, key=-9, paper=-10, hiss=-7, gust=-6, whoosh=-7, pour=-9, stone=-6, scrape=-8, knock=-6, chew=-8, gulp=-6, rattle=-10)
    T = []; at = .05; J = {}
    for n, V in B.items():
        J[n] = []
        for x in V: x = norm(band(x, 35), -1.5 + LOUD.get(n, -2) * .75); J[n].append([round(at, 4), round(len(x) / SR, 4)]); T.append((at, x)); at += len(x) / SR + .09
    y = np.zeros(int((at + .1) * SR)); [y.__setitem__(slice(int(a * SR), int(a * SR) + len(x)), x) for a, x in T]; put('bank', y, 96); return J
def put(name, y, kbps=80):
    w = OUT / (name + '.wav'); y = np.clip(y, -1, 1); wavfile.write(w, SR, (y * 32767).astype(np.int16)); subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', str(w), '-codec:a', 'libmp3lame', '-b:a', f'{kbps}k', str(OUT / (name + '.mp3'))], check=True); w.unlink(); print(name, '%.1f s' % (len(y) / SR), (OUT / (name + '.mp3')).stat().st_size // 1024, 'KB')
def loop(name, x, F=.8, db=-20, kbps=64, lead=.3):
    """a round without a seam: its end is laid over its beginning; a little before and after stays in the file, so that it can be cut cleanly"""
    n = int(F * SR); L = len(x) - n; k = np.sin(np.linspace(0, np.pi / 2, n)); z = x[:L].copy(); z[:n] = x[:n] * k + x[L:L + n] * k[::-1]; z *= gain(db) / np.sqrt((z ** 2).mean()); p = np.abs(z).max(); z = np.tanh(z / p * 1.2) / np.tanh(1.2) * .8 if p > .8 else z; q = int(lead * SR); put(name, np.concatenate([z[-q:], z, z[:q]]), kbps); return dict(lead=lead, loop=round(L / SR, 6))
def loops():
    J = {}; g = lambda n, r=1., lo=None, hi=None: speed(band(clip(n), lo, hi), r)
    J['fire'] = loop('fire', g('4-181563-A', .92, 40), db=-23); J['sea'] = loop('sea', g('5-208810-A', .85, 50, 5200), F=1.4, db=-24); J['cave'] = loop('cave', room(g('2-139748-A', .9, 100), 2.2, .7)[:int(5.4 * SR)], F=1., db=-30); J['night'] = loop('night', g('5-195517-A', 1., 60)[:0] if False else crickets(), F=.8, db=-29); J['wind'] = loop('wind', g('3-117504-A', .8, 40, 2600), F=1.6, db=-26); J['swamp'] = loop('swamp', swamp(), F=1., db=-28); J['tvs'] = loop('tvs', g('4-146200-A', 1.2, 900), F=.6, db=-34, kbps=56); J['hum'] = loop('hum', g('3-182710-A', .45, 30, 420), F=1.5, db=-25, kbps=56); return J
def crickets():
    f = sorted(k for k in LIC if list((ESC / 'audio').glob(k + '-13.wav')))
    return clip(f[0]) if f else speed(clip('5-195517-A'), 1.)
def swamp(): a = crickets(); b = clip('5-187201-A'); n = min(len(a), len(b)); return a[:n] * .6 / max(np.abs(a).max(), 1e-6) + band(b, 80, 4000)[:n] * .5 / np.abs(b).max()
if __name__ == '__main__':
    J = dict(bank=bank(), loops=loops())
    if '--no-music' not in sys.argv: import museum; J['music'] = museum.make(sys.modules[__name__])
    (OUT / 'bank.json').write_text(json.dumps(J, separators=(',', ':'))); (OUT / 'credits.txt').write_text('Recordings used in the museum of cryptids and myths. Each was given to the public domain (CC0 1.0) by its maker.\n\n' + '\n'.join(f'{t} by {w}: {u}' for t, w, u in sorted(USED.values())) + '\n'); print(len(USED), 'recordings')
