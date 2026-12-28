"""A slow piece for harp, low strings and a flute, played from recordings of real instruments: harp.mp3. It was the game's music until December 27, 2026, when Damon asked for something more peaceful
(score.py makes what is there now). The trailer is still cut to it (../store/cut.py), and sounds.py plays the visitors' voices with the player in here.
  python3 _badlands/audio/music.py SAMPLES_DIR [OUT.mp3]
SAMPLES_DIR holds part of the VS Chamber Orchestra: Community Edition (CC0, github.com/sgossner/VSCO-2-CE). To fetch only what is used:
  git clone --depth 1 --filter=blob:none --sparse https://github.com/sgossner/VSCO-2-CE.git SAMPLES_DIR && cd SAMPLES_DIR &&
  git sparse-checkout set --no-cone '/Strings/Harp/' '/Woodwinds/Flute/expvib/' '/Strings/Cello Section/susvib/' '/Strings/Viola Section/susvib/'
Nothing here is synthesized: every note is one of those recordings, tuned to the note wanted, in a hall. The piece ends where it begins, so it can go round:
the file starts half a second before the round and ends half a second after it, and harp.json says how long the round is, so a page can
loop it without the small gap an mp3 otherwise leaves.
Needs numpy, scipy and ffmpeg."""
import glob, json, os, re, subprocess, sys, warnings
import numpy as np
from scipy.io import wavfile
from scipy import signal
warnings.filterwarnings('ignore')
SR = 44100; BPM = 56.0; BEAT = 60 / BPM; BAR = 4 * BEAT
PC = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
def midi(name):                                              # 'F#4' -> 66, middle C is C4
    m = re.match(r'([A-G])([#b]?)(-?\d)$', name); return 12 * (int(m.group(3)) + 1) + PC[m.group(1)] + {'#': 1, 'b': -1, '': 0}[m.group(2)]
def gain(db): return 10 ** (db / 20)

def pitch_of(x, note):                                       # how far this recording is from the note it is named for, in semitones: its strongest tone within reach of that note
    n = min(len(x), int(SR * 1.5)); s = int(len(x) * .22); seg = x[s:s + n, 0] + x[s:s + n, 1]; seg = (seg - seg.mean()) * np.hanning(len(seg)); N = 1 << 19
    S = np.abs(np.fft.rfft(seg, N)); fr = np.fft.rfftfreq(N, 1 / SR); best, off = 0.0, 0.0
    for k in (1, 2, 3):                                      # the note itself and the two tones above it: a low string speaks loudest an octave up
        f = 440 * 2 ** ((note - 69) / 12) * k; lo, hi = np.searchsorted(fr, f * .966), np.searchsorted(fr, f * 1.035); i = lo + int(np.argmax(S[lo:hi]))
        if S[i] > best * (1.6 if k > 1 else 1): best, off = S[i], 12 * np.log2(fr[i] / f)
    return off

class Player:
    """One instrument: its recordings by note. octave: what its makers call middle C (4, or 3 for most of this library)."""
    def __init__(self, pattern, name_re, octave_of_middle_c):
        self.notes = {}
        for f in sorted(glob.glob(pattern)):
            m = re.search(name_re, os.path.basename(f))
            if not m: continue
            sr, d = wavfile.read(f); assert sr == SR, f; x = d.astype(np.float64) / np.iinfo(d.dtype).max
            if x.ndim == 1: x = np.stack([x, x], axis=1)
            n = 12 * (int(m.group(2)) + 1 + (4 - octave_of_middle_c)) + PC[m.group(1)]
            if n not in self.notes: self.notes[n] = (x / (np.sqrt((x ** 2).mean()) + 1e-9) * .1, pitch_of(x, n))   # every recording as loud as the next
        assert self.notes, pattern
    def play(self, note, start=0.0, secs=None, fade_in=.01, fade_out=.3):
        """The note wanted, from the nearest recording, slowed or sped to pitch."""
        want = midi(note) if isinstance(note, str) else note; near = min(self.notes, key=lambda k: abs(k - want)); x, off = self.notes[near]
        r = 2 ** ((want - (near + off)) / 12); a = int(start * SR * r); n_out = int(((len(x) - a) / r) if secs is None else min(secs * SR, (len(x) - a) / r))
        t = a + np.arange(n_out) * r; i = np.minimum(t.astype(np.int64), len(x) - 2); f = (t - i)[:, None]; y = x[i] * (1 - f) + x[i + 1] * f
        k = np.ones(n_out); a_ = min(n_out, int(fade_in * SR)); b_ = min(n_out, int(fade_out * SR))
        if a_ > 1: k[:a_] *= .5 - .5 * np.cos(np.pi * np.arange(a_) / a_)
        if b_ > 1: k[-b_:] *= .5 + .5 * np.cos(np.pi * np.arange(b_) / b_)
        return y * k[:, None]

class Round:
    """A stereo tape that is a loop: what rings past its end comes back in at its start."""
    def __init__(self, bars): self.n = int(round(bars * BAR * SR)); self.dry = np.zeros((self.n, 2)); self.wet = np.zeros((self.n, 2))
    def put(self, x, beat, db=0.0, pan=0.0, wet=.3, late=0.0):
        a = (pan + 1) * np.pi / 4; x = x * np.array([np.cos(a), np.sin(a)]) * 1.414 * gain(db); i = int(round((beat * BEAT + late) * SR)) % self.n
        for buf, g in ((self.dry, 1 - wet * .5), (self.wet, wet)):
            y, j = x * g, i
            while len(y): m = min(len(y), self.n - j); buf[j:j + m] += y[:m]; y, j = y[m:], 0
    def mix(self, hall_secs=3.4):
        r = np.random.default_rng(11); n = int(hall_secs * 1.6 * SR); t = np.arange(n) / SR; h = r.standard_normal((n, 2)) * np.exp(-6.9 * t / hall_secs)[:, None]      # the hall: a long soft tail
        h[:int(.012 * SR)] *= 0; b, a = signal.butter(2, [180 / (SR / 2), 5200 / (SR / 2)], 'band'); h = signal.lfilter(b, a, h, axis=0); h /= np.sqrt((h ** 2).sum(axis=0)).mean()
        w = np.fft.irfft(np.fft.rfft(self.wet, axis=0) * np.fft.rfft(h, self.n, axis=0), self.n, axis=0) if n <= self.n else None       # round the loop, so the tail of the end lies under the start
        y = self.dry + w * .9; b, a = signal.butter(1, 9000 / (SR / 2)); y = signal.lfilter(b, a, np.concatenate([y[-SR:], y]), axis=0)[SR:]; b, a = signal.butter(2, 45 / (SR / 2), 'high'); y = signal.filtfilt(b, a, np.concatenate([y, y, y]), axis=0)[self.n:2 * self.n]
        return y

def piece(S):
    harp = Player(S + '/Strings/Harp/KSHarp_*.wav', r'KSHarp_([A-G])(\d)_', 4); cello = Player(S + '/Strings/Cello Section/susvib/susvib_*_v1_1.wav', r'susvib_([A-G])(\d)_', 3)
    viola = Player(S + '/Strings/Viola Section/susvib/ViolaEns_susvib_*_v1_1.wav', r'susvib_([A-G])(\d)_', 3); flute = Player(S + '/Woodwinds/Flute/expvib/LDFlute_expvib_*_v1_1.wav', r'expvib_([A-G])(\d)_', 3)
    r = np.random.default_rng(5); solo = os.environ.get('SOLO'); on = lambda name: not solo or solo == name
    # the harmony, a bar each: name, bass, the harp's notes low to high, a third for the violas
    CH = {'D': ('D2', ['D3', 'A3', 'D4', 'E4', 'F#4', 'A4'], 'F#3'), 'Bm': ('B1', ['B2', 'F#3', 'B3', 'D4', 'F#4', 'A4'], 'D3'), 'G': ('G1', ['G2', 'D3', 'G3', 'B3', 'D4', 'F#4'], 'B2'), 'A': ('A1', ['A2', 'E3', 'A3', 'D4', 'E4', 'A4'], 'E3'),
          'D/F#': ('F#2', ['F#2', 'D3', 'A3', 'D4', 'F#4', 'A4'], 'A3'), 'Em': ('E2', ['E2', 'B2', 'E3', 'G3', 'B3', 'D4'], 'G3')}
    A = ['D', 'D', 'Bm', 'Bm', 'G', 'G', 'A', 'A']; B = ['G', 'D/F#', 'Em', 'A', 'Bm', 'G', 'D', 'D']; form = A + A + B + A + B + A; R = Round(len(form))
    # the harp: one broken chord to the bar, never twice quite the same, with room to ring
    shapes = [[(0, 0), (1, 1), (2, 2), (3, 4), (3.5, 3), (2.5, 5)][:5], [(0, 0), (1.5, 2), (2, 3), (3, 4)], [(0, 0), (.5, 1), (1, 2), (2, 4), (3, 5), (3.5, 4)], [(0, 0), (1, 2), (2.5, 3), (3, 5)], [(0, 1), (1, 2), (2, 3), (2.5, 4), (3.5, 2)]]
    for bar, ch in enumerate(form):
        bass, notes, third = CH[ch]; sh = shapes[(bar * 3 + bar // 8) % len(shapes)]; sec = bar // 8; quiet = -3.0 if sec in (0, 5) else 0.0
        for beat, k in sorted(sh) if on('harp') else []:
            n = notes[k]; hi = midi(n) > 62
            R.put(harp.play(n, fade_out=1.2), bar * 4 + beat, db=-7.5 + quiet - (0 if beat == 0 else 2.5) + r.uniform(-1.5, 1), pan=(midi(n) - 57) / 40, wet=.38, late=r.uniform(-.012, .018) + (.02 if hi else 0))
        if bar % 8 in (3, 7) and sec not in (0,) and on('harp'):                                # a few high notes where a phrase turns
            for j, n in enumerate([notes[4], notes[5]]): R.put(harp.play(midi(n) + 12, fade_out=.8), bar * 4 + 2 + j * .75, db=-15 + r.uniform(-1, 1), pan=.3, wet=.5)
        # the cellos hold the ground under every two bars; the violas come in above them from the second time round
        if bar % 2 == 0:
            long_ = 2 * BAR + 1.4
            if sec >= 1 and on('cello'): R.put(cello.play(bass if midi(bass) >= 36 else midi(bass) + 12, start=.25, secs=min(long_, 7.6), fade_in=1.6, fade_out=2.2), bar * 4 - .6, db=-8.5 + (1.5 if sec in (2, 4) else 0), pan=.2, wet=.45)
            if sec >= 2 and on('viola'): R.put(viola.play(third, start=.3, secs=min(long_, 7.4), fade_in=1.8, fade_out=2.4), bar * 4 - .5, db=-12.5 + (1.5 if sec in (2, 4) else 0), pan=-.25, wet=.5)
    # the flute, twice, far off: a few long notes over the middle sections
    tune = {2: [(1, 'F#5', 5.0), (9, 'E5', 4.2), (14, 'D5', 5.6), (21, 'B4', 4.6), (26, 'A4', 5.2)], 4: [(1, 'A5', 4.6), (8, 'F#5', 4.4), (13.5, 'E5', 5.2), (20.5, 'D5', 4.0), (25, 'E5', 3.4), (28.5, 'D5', 6.0)]}
    for sec, notes in tune.items() if on('flute') else []:
        for beat, n, secs in notes: R.put(flute.play(n, start=.9, secs=secs, fade_in=.9, fade_out=1.6), sec * 32 + beat, db=-13, pan=-.05, wet=.62)
    return R.mix()

def main():
    S = sys.argv[1]; out = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(__file__), 'harp.mp3'); y = piece(S)
    if os.environ.get('SOLO'): print('%s alone: level %.1f dB, peak %.1f dB' % (os.environ['SOLO'], 20 * np.log10(np.sqrt((y ** 2).mean()) + 1e-12), 20 * np.log10(np.abs(y).max() + 1e-12))); return
    y *= gain(-20.5) / np.sqrt((y ** 2).mean()); peak = np.abs(y).max()               # background level: quiet, with headroom; nothing is clipped
    if peak > .93: y *= .93 / peak
    lead = int(.5 * SR); loop = len(y) / SR; y = np.concatenate([y[-lead:], y, y[:lead]])
    wav = out[:-4] + '.wav'; wavfile.write(wav, SR, (y * 32767).astype(np.int16)); open(out[:-4] + '.json', 'w').write(json.dumps({'lead': .5, 'loop': round(loop, 6), 'source': 'VS Chamber Orchestra: Community Edition (CC0), recorded by Sam Gossner and Simon Dalzell'}))
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', wav, '-codec:a', 'libmp3lame', '-b:a', '112k', out], check=True); os.remove(wav)
    print('%s: %.1f s, peak %.2f, level %.1f dB, %d KB' % (out, len(y) / SR, np.abs(y).max(), 20 * np.log10(np.sqrt((y ** 2).mean())), os.path.getsize(out) // 1024))
if __name__ == '__main__': main()
