"""The background music since December 27, 2026: six calm pieces, one after another by the hour of the day, with a good while of only the land's own sounds between them.
  python3 _badlands/audio/score.py RAW_DIR      # RAW_DIR holds the pieces as ElevenLabs gave them, NAME.mp3; writes badlands/audio/m-*.mp3 and score.json
The pieces were made with ElevenLabs Music (eleven_music_v2_5) in Damon's own account, without words and without a singer, each from a written wish (PIECES below, in README.md). They belong to this game: its terms
allow them in an indie game, but nobody may take them out of it and offer them as music of its own. Everything else one hears is recorded (sounds.py).
What is done to them here, so that they stay in the background: the bright and the very low is taken off, swells are held down and quiet spots lifted, slowly, so that nothing ever jumps out;
each comes out of silence and goes back into it; and all are equally loud, about 4 LU below the round for harp that was here before (music.py)."""
import json, pathlib, re, subprocess, sys
import numpy as np
from scipy import signal
from scipy.ndimage import gaussian_filter1d
SR, OUT, LOUD = 32000, pathlib.Path(__file__).resolve().parents[2] / 'badlands' / 'audio', -24.0
# name, file here, from which hour to which it may be played, how loud against the others (a held tone seems louder than a plucked one), loudest swing that is left (LU to each side)
PIECES = [('dawn1', 'dawn', 4.4, 9.5, -.5, 3.5), ('piano1', 'morning', 7.0, 12.5, 0, 4), ('day1', 'noon', 10.0, 17.5, 0, 4), ('steel2', 'afternoon', 13.0, 20.0, 0, 4), ('strings1', 'evening', 18.0, 23.5, -1.0, 3.5), ('night1', 'night', 21.0, 5.0, -1.0, 4)]
def load(f): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', str(f), '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).reshape(-1, 2).astype(np.float64)
def heard(x):      # what the ear weighs: the K curve of ITU-R BS.1770, near enough, as power
    b, a = signal.butter(2, 60 / (SR / 2), 'high'); y = signal.lfilter(b, a, x, axis=0); b, a = signal.butter(1, 1700 / (SR / 2), 'high'); return ((y + .55 * signal.lfilter(b, a, y, axis=0)) ** 2).sum(1)
def loudness(x):   # of the whole, as ffmpeg measures it
    r = subprocess.run(['ffmpeg', '-hide_banner', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-af', 'ebur128=peak=true', '-f', 'null', '-'], input=x.astype(np.float32).tobytes(), capture_output=True).stderr.decode(); g = lambda k: float(re.findall(k + r':\s+(-?[\d.]+)', r)[-1]); return g('I'), g('LRA'), g('Peak')
def master(x, swing):
    x = signal.sosfiltfilt(signal.butter(1, 45 / (SR / 2), 'high', output='sos'), x, axis=0); x = signal.sosfiltfilt(signal.butter(1, 6500 / (SR / 2), 'low', output='sos'), x, axis=0)
    H = SR // 10; n = len(x) // H; p = heard(x)[:n * H].reshape(n, H).mean(1); L = 10 * np.log10(np.convolve(p, np.ones(20) / 20, 'same') + 1e-12)     # every tenth of a second, over two seconds
    live = L > L.max() - 38; a, b = np.flatnonzero(live)[[0, -1]]; a = max(0, a - 5); b = min(n, b + 10); mid = np.percentile(L[a:b], 60)
    D = np.maximum(L, mid - 24) - mid; want = np.sign(D) * swing * np.tanh(np.abs(D) / swing * .75)      # how far from the middle it may be; a true silence between two phrases stays one
    g = gaussian_filter1d(want - D, 22, mode='nearest'); g[L < mid - 24] = np.minimum(g[L < mid - 24], 6); g = gaussian_filter1d(g, 12, mode='nearest'); t = (np.arange(len(x)) / H - .5); x = x * 10 ** (np.interp(t, np.arange(n), g) / 20)[:, None]; x = x[a * H:b * H]
    m = len(x); i, o = 7 * SR, 14 * SR; f = np.ones(m); f[:i] = np.sin(np.linspace(0, np.pi / 2, i)) ** 2; f[-o:] *= np.cos(np.linspace(0, np.pi / 2, o)) ** 2; return x * f[:, None]
if __name__ == '__main__':
    raw = pathlib.Path(sys.argv[1]); L = []
    for k, name, h0, h1, d, swing in PIECES:
        x = master(load(raw / (k + '.mp3')), swing); x *= 10 ** ((LOUD + d - loudness(x)[0]) / 20); I, R, P = loudness(x); assert P < -6, (k, P); f = OUT / f'm-{name}.mp3'
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '80k', '-map_metadata', '-1', '-id3v2_version', '0', '-write_xing', '1', str(f)], input=x.astype(np.float32).tobytes(), check=True)
        L.append({'file': f.name, 'from': h0, 'to': h1, 'secs': round(len(x) / SR, 1)}); print(f'{k:9s} -> {f.name:16s} {len(x) / SR:6.1f} s, {I:.1f} LUFS, range {R:.1f}, peak {P:.1f} dB, {f.stat().st_size // 1024} KB')
    (OUT / 'score.json').write_text(json.dumps(L, indent=0) + '\n')
