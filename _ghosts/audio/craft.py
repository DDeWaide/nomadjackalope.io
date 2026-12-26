"""What bank.py and voices.py share: filters, fades, a little room round a voice, everybody equally loud."""
import json, pathlib, subprocess, sys
import numpy as np
from scipy import signal
HERE = pathlib.Path(__file__).resolve(); sys.path.insert(0, str(HERE.parents[2] / '_badlands' / 'audio')); sys.path.insert(0, str(HERE.parent)); from music import gain, SR; from cut import load, takes, env   # noqa: E402,F401
OUT = HERE.parents[2] / 'ghosts' / 'audio'; OUT.mkdir(parents=True, exist_ok=True)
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
