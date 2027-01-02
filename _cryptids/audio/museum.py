"""The museum's own music, a slow waltz for a quiet church organ, a glockenspiel, a flute, a harp and a plucked double bass, and the siren's song.
Every note is a recording of a real instrument (VS Chamber Orchestra: Community Edition, CC0), tuned to the note wanted."""
import glob
import numpy as np
from scipy.io import wavfile
from scipy import signal
from music import Player, midi, gain, pitch_of, SR
def make(K):
    V = K.VS
    class Organ(Player):
        def __init__(s):
            s.notes = {}
            for f in sorted(glob.glob(V + '/Keys/Organ/Quiet/NT5_Man3Quiet_*_rr1.wav')):
                n = int(f.split('_')[-2]) - 86; sr, d = wavfile.read(f); x = d.astype(float) / np.iinfo(d.dtype).max; x = np.stack([x, x], 1) if x.ndim == 1 else x
                if sr != SR: x = signal.resample_poly(x, SR, sr)
                s.notes[n] = (x / (np.sqrt((x ** 2).mean()) + 1e-9) * .1, pitch_of(x, n))
    organ = Organ(); print('organ, off by', [round(o, 2) for _, o in organ.notes.values()][:12])
    glock = Player(V + '/Percussion/Glock/glock_medium_*.wav', r'medium_([A-G])(\d)', 4); harp = Player(V + '/Strings/Harp/KSHarp_*.wav', r'KSHarp_([A-G])(\d)_', 4); flute = Player(V + '/Woodwinds/Flute/expvib/LDFlute_expvib_*_v1_1.wav', r'expvib_([A-G])(\d)_', 3); bass = Player(V + '/Strings/Solo Contrabass/Pizz/BKCtbss_Pizz_*_v1_rr1.wav', r'Pizz_([A-G])(\d)_', 3)
    print('glock', [(n, round(o, 2)) for n, (_, o) in glock.notes.items()], 'bass', [(n, round(o, 2)) for n, (_, o) in bass.notes.items()][:4])
    BPM = 86; q = 60 / BPM; bar = 3 * q; R = np.random.default_rng(8)
    CH = {'Am': 'A3 C4 E4', 'Dm': 'A3 D4 F4', 'F': 'A3 C4 F4', 'E7': 'G#3 D4 E4', 'C': 'G3 C4 E4', 'G': 'G3 B3 D4', 'B0': 'A3 B3 F4'}; RT = {'Am': 'A2 E2', 'Dm': 'D2 A2', 'F': 'F2 C2', 'E7': 'E2 B2', 'C': 'C2 G2', 'G': 'G2 D2', 'B0': 'B2 F2'}
    song = [('Am', 'E5 2 A5 1'), ('Am', 'C6 1 B5 1 A5 1'), ('Dm', 'F5 2 A5 1'), ('Am', 'E5 3'), ('F', 'D5 1 F5 1 A5 1'), ('E7', 'G#5 2 B5 1'), ('Am', 'A5 3'), ('E7', 'E5 1 G#5 1 B5 1'),
            ('Am', 'E5 2 A5 1'), ('Am', 'C6 1 B5 1 C6 1'), ('Dm', 'D6 2 C6 .5 B5 .5'), ('Am', 'C6 1 A5 2'), ('F', 'F5 1 A5 1 C6 1'), ('E7', 'B5 1 G#5 1 E5 1'), ('Am', 'A5 3'), ('Am', '- 3'),
            ('C', 'G5 1.5 A5 .5 G5 1'), ('G', 'D5 2 G5 1'), ('Dm', 'F5 1.5 G5 .5 F5 1'), ('Am', 'C5 2 E5 1'), ('F', 'A5 1 G5 1 F5 1'), ('C', 'E5 2 G5 1'), ('B0', 'F5 1 D5 1 B4 1'), ('E7', 'E5 3'),
            ('Am', 'E5 2 A5 1'), ('Am', 'C6 1 B5 1 A5 1'), ('Dm', 'D6 1 C6 1 A5 1'), ('Am', 'E5 3'), ('F', 'F5 1 A5 1 D6 1'), ('E7', 'C6 1 B5 1 G#5 1'), ('Am', 'A5 3'), ('E7', '- 3')]
    n = int(len(song) * bar * SR); dry = np.zeros((n, 2)); wet = np.zeros((n, 2))
    def put(x, at, db, pan=0., w=.5):
        a = (pan + 1) * np.pi / 4; x = x * np.array([np.cos(a), np.sin(a)]) * 1.414 * gain(db); i = int(at * SR) % n; m = len(x)
        for k in range(0, m, n): seg = x[k:k + n]; e = min(len(seg), n - i); dry[i:i + e] += seg[:e] * (1 - w * .5); wet[i:i + e] += seg[:e] * w; r = seg[e:]; dry[:len(r)] += r * (1 - w * .5); wet[:len(r)] += r * w
    for b, (c, tune) in enumerate(song):
        t = b * bar + .02; second = 16 <= b < 24
        for note in CH[c].split(): put(organ.play(note, start=.15, secs=bar + .25, fade_in=.18, fade_out=.45), t - .05, -25 if not second else -22, R.uniform(-.3, .3), .8)
        lo, hi = RT[c].split(); put(bass.play(lo if b % 2 == 0 or c != song[b - 1][0] else hi, secs=1.6, fade_out=.8), t + R.uniform(-.008, .008), -9, -.12, .25)
        for k in (1, 2):
            for j, note in enumerate(CH[c].split()): put(harp.play(midi(note) + (12 if j == 0 else 0), secs=1.0, fade_in=.002, fade_out=.6), t + k * q + .012 * j + R.uniform(-.008, .01), -19 - R.random() * 2, .35, .45)
        at = 0.; w = tune.split()
        for note, L in zip(w[::2], map(float, w[1::2])):
            if note != '-':
                if second: put(flute.play(midi(note), start=.05, secs=L * q + .35, fade_in=.05, fade_out=.32), t + at * q, -14, -.25, .65)
                else: put(glock.play(midi(note) + 12, secs=2.6, fade_in=.001, fade_out=1.4), t + at * q + R.uniform(-.01, .012), -15, -.30 + .1 * R.random(), .6)
                if b >= 24: put(flute.play(midi(note) - 12, start=.05, secs=L * q + .3, fade_in=.07, fade_out=.3), t + at * q, -21, .2, .7)
            at += L
    h = R.standard_normal((int(2.6 * SR), 2)) * np.exp(-6.9 * np.arange(int(2.6 * SR)) / SR / 2.6)[:, None]; h[:int(.02 * SR)] = 0; h = signal.sosfilt(signal.butter(2, (160, 4200), 'band', fs=SR, output='sos'), h, axis=0); h /= np.sqrt((h ** 2).sum(0)).mean(); F = np.fft.rfft
    ir = np.zeros((n, 2)); ir[:len(h)] = h; y = dry + np.fft.irfft(F(wet, axis=0) * F(ir, axis=0), n, axis=0) * .75; y *= gain(-21) / np.sqrt((y ** 2).mean()); p = np.abs(y).max(); y = np.tanh(y / p * 1.15) / np.tanh(1.15) * min(p, .85); ld = int(.3 * SR); K.put('waltz', np.concatenate([y[-ld:], y, y[:ld]]), 96); J = {'waltz': dict(lead=.3, loop=round(n / SR, 6))}
    # the siren: a flute as low and close as a voice, a harp like water under it
    q2 = .92; tune = [('D4', 2), ('F4', 1), ('A4', 3), ('G4', 1), ('F4', 1), ('E4', 1), ('D4', 3), ('A4', 2), ('C5', 1), ('D5', 3), ('C5', 1), ('A4', 1), ('B4', 1), ('A4', 3), ('F4', 1), ('G4', 1), ('A4', 1), ('E4', 3), ('F4', 1.5), ('E4', .5), ('C4', 1), ('D4', 3)]; beats = sum(L for _, L in tune) + 3; n = int(beats * q2 * SR); dry = np.zeros((n, 2)); wet = np.zeros((n, 2)); at = 0.
    for note, L in tune: put(flute.play(midi(note), start=.04, secs=L * q2 + .5, fade_in=.12, fade_out=.5), at * q2 + .1, -9, 0, .85); put(flute.play(midi(note) + (3 if note[0] in 'DEA' else 4), start=.1, secs=L * q2 + .5, fade_in=.3, fade_out=.6), at * q2 + .14, -20, .3, .95); at += L
    arp = ['D3', 'A3', 'D4', 'F4', 'A4', 'F4']; arp2 = ['C3', 'G3', 'C4', 'E4', 'G4', 'E4']
    for i in range(int(beats * 2)): bar_ = int(i // 6); a = arp2 if bar_ % 4 == 2 else arp; put(harp.play(a[i % 6], secs=2.2, fade_in=.002, fade_out=1.4), i * q2 / 2 + R.uniform(-.01, .01), -21 + 2 * (i % 6 == 0), -.2 + .4 * (i % 2), .8)
    ir = np.zeros((n, 2)); ir[:len(h)] = h; y = dry + np.fft.irfft(F(wet, axis=0) * F(ir, axis=0), n, axis=0) * 1.0; y = y.mean(1); y *= gain(-19) / np.sqrt((y ** 2).mean()); p = np.abs(y).max(); y = np.tanh(y / p * 1.2) / np.tanh(1.2) * min(p, .85); ld = int(.3 * SR); K.put('song', np.concatenate([y[-ld:], y, y[:ld]]), 72); J['song'] = dict(lead=.3, loop=round(n / SR, 6)); return J
