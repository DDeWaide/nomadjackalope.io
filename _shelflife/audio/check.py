"""Looks at what was baked, as the browser will get it: size, levels, clipping, silence round each cut, and whether a loop can be heard to close.   python3 _shelflife/audio/check.py"""
import json, pathlib, subprocess, sys
import numpy as np
from scipy import signal
D = pathlib.Path(__file__).resolve().parents[2] / 'shelflife' / 'audio'; J = json.loads((D / 'sounds.json').read_text()); SR = 32000; X = {}; bad = []
def tape(f):
    if f not in X: ch = J['files'][f]['ch']; r = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', str(D / (f + '.mp3')), '-f', 'f32le', '-ar', str(SR), '-ac', str(ch), '-'], capture_output=True).stdout; X[f] = np.frombuffer(r, np.float32).reshape(-1, ch)
    return X[f]
dull = signal.butter(4, 3500, fs=SR, output='sos')                     # above that an mp3 of a noise is itself noise and never the same twice
hp = signal.butter(1, 180, 'high', fs=SR, output='sos'); dB = lambda v: 20 * np.log10(v + 1e-9)
def loudest(x): y = signal.sosfilt(hp, x.mean(1)); n = int(.05 * SR); return dB(np.sqrt(np.convolve(y ** 2, np.ones(n) / n, 'same').max()))
print('%-14s %-9s %3s %6s %6s %6s' % ('id', 'file', 'n', 'secs', 'loud', 'heard'))
for id, e in J['ids'].items():
    x = tape(e['f']); g = dB(e['g'])
    if 'v' in e:
        L = []
        for a, n in e['v']:
            i, j = int(a * SR), int((a + n) * SR); s = x[i:j]; L.append(loudest(s)); lead = np.abs(x[max(0, i - 1000):i]).max(); pk = np.abs(s).max()
            if j > len(x): bad.append(f'{id}: past the end of {e["f"]}')
            if lead > .06: bad.append(f'{id}: noise before the cut {lead:.3f}')
            if pk > 1.25: bad.append(f'{id}: clipped {pk:.2f}')
            if np.abs(s[-60:]).max() > .03: bad.append(f'{id}: ends abruptly {np.abs(s[-60:]).max():.3f}')
            if np.abs(s[:3]).max() > .08: bad.append(f'{id}: begins with a click {np.abs(s[:3]).max():.3f}')
        print('%-14s %-9s %3d %6.2f %6.1f %6.1f%s' % (id, e['f'], len(L), max(n for _, n in e['v']), np.mean(L), np.mean(L) + g, '' if max(L) - min(L) < 4 else '   uneven %.1f' % (max(L) - min(L))))
    else:
        # the quarter second before the start and after the end are a copy of what lies on the other side of the joint: if they match, the joint cannot be heard
        a, n = e['loop']; i, j = int(round(a * SR)), int(round((a + n) * SR)); w = int(.1 * SR); lv = lambda s: dB(np.sqrt((s ** 2).mean()))
        if len(x) < j + w: bad.append(f'{id}: file too short for its loop'); continue
        full = x; x = signal.sosfiltfilt(dull, x, axis=0); r = max(lv(x[i:i + w] - x[j:j + w]) - lv(x[i:i + w]), lv(x[i - w:i] - x[j - w:j]) - lv(x[j - w:j])) if lv(x[i:i + w]) > -70 else -99; q = lv(x[i:i + w] - x[j:j + w]); x = full; k = abs(float(x[j - 1].mean() - x[i].mean())); d = np.percentile(np.abs(np.diff(x[i:j].mean(1))), 99.9)
        print('%-14s %-9s loop %5.1f %6.1f %6.1f   the two sides differ by %.0f dB, jump %.4f of %.4f' % (id, e['f'], n, lv(x[i:j]), lv(x[i:j]) + g, r, k, d))
        if r > -6 and q > -50: bad.append(f'{id}: the joint does not match ({r:.0f} dB)')
        if k > d * 1.5: bad.append(f'{id}: click at the joint')
kb = sum(f.stat().st_size for f in D.glob('*.mp3')) / 1024; mem = sum(tape(f).size * 4 * (24 / 32 if f.startswith('music') else 1) for f in J['files']) / 1e6; small = sum(tape(f).size * 4 for f in ('stuff', 'feet', 'tools', 'packs', 'heat', 'store', 'alive', 'broken', 'thunder', 'hall', 'small')) / 1e6
print(f'{len(J["ids"])} ids, {len(J["files"])} files, {kb:.0f} KB (limit 10100), unpacked {mem:.0f} MB if all at once, {small:.0f} MB always there'); kb < 10100 or bad.append('too big'); print('\n'.join(bad) or 'nothing wrong'); sys.exit(1 if bad else 0)
