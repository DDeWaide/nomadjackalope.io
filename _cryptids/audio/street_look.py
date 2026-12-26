"""Looks at recordings, for someone who cannot hear them.   python3 -I street_look.py OUT.png [--cols 6] [--span SECONDS] FILE[:START[:LENGTH]] ...
One picture a file: time to the right, pitch upward (40 Hz to 18 kHz, evenly by octaves), bright = loud (70 dB from black to white), the green line is the loudness over time.
Under it: name, length, highest peak, loudness of the loud part, quiet between the sounds (against the loud part), and where most of the energy lies."""
import subprocess, sys
import numpy as np
import cv2
SR = 44100
def read(f, ch=1, a=None, d=None, sr=SR):
    c = ['ffmpeg', '-v', 'error'] + (['-ss', str(a)] if a else []) + (['-t', str(d)] if d else []) + ['-i', str(f), '-f', 'f32le', '-ac', str(ch), '-ar', str(sr), '-']
    x = np.frombuffer(subprocess.run(c, capture_output=True, check=True).stdout, np.float32).astype(np.float64)
    return x if ch == 1 else x.reshape(-1, ch)
def level(x, w=.02):
    n = int(w * SR); m = len(x) // n
    return 10 * np.log10((x[:m * n].reshape(m, n) ** 2).mean(1) + 1e-12) if m else np.array([-120.])
def tile(x, name, W=300, H=150, span=None):
    d = len(x) / SR; T = span or max(d, .05); n = 1024; hop = max(1, int(T * SR / W)); pad = np.concatenate([np.zeros(n // 2), x, np.zeros(n)]); w = np.hanning(n); im = np.zeros((H, W)); fr = 40 * (18000 / 40) ** (np.arange(H)[::-1] / (H - 1)); big = n * 4
    for i in range(min(W, int(len(x) / hop) + 1)):
        s = pad[i * hop:i * hop + n]
        if len(s) < n: break
        S = np.abs(np.fft.rfft(s * w, big)); f = fr / SR * big; j = f.astype(int); im[:, i] = S[j] * (1 - (f - j)) + S[j + 1] * (f - j)
    im = 20 * np.log10(im + 1e-9); im -= im.max(); g = np.clip(im / 70 + 1, 0, 1); a = cv2.applyColorMap((g * 255).astype(np.uint8), cv2.COLORMAP_INFERNO); L = level(x, max(.005, T / W)); q = L.max(); pts = np.array([[int(i / max(1, len(L)) * W * min(1, d / T)), int(H - 1 - np.clip((v - q) / 60 + 1, 0, 1) * (H - 1))] for i, v in enumerate(L)], np.int32); cv2.polylines(a, [pts], False, (80, 220, 80), 1)
    for hz in (100, 1000, 10000): y = int(np.argmin(np.abs(fr - hz))); a[y, ::6] = (160, 160, 160)
    L2 = level(x); loud = np.percentile(L2, 95); quiet = np.percentile(L2, 5); S = np.abs(np.fft.rfft(x[:SR * 20])) ** 2; f = np.fft.rfftfreq(len(x[:SR * 20]), 1 / SR); c = np.cumsum(S) / (S.sum() + 1e-20); mid = f[np.searchsorted(c, .5)] if len(f) > 1 else 0; hi = f[min(len(f) - 1, np.searchsorted(c, .999))]
    b = np.full((34, W, 3), 24, np.uint8); cv2.putText(b, name[-46:], (3, 12), cv2.FONT_HERSHEY_SIMPLEX, .36, (255, 255, 255), 1, cv2.LINE_AA); cv2.putText(b, f'{d:.2f}s pk{20 * np.log10(np.abs(x).max() + 1e-9):.0f} loud{loud:.0f} floor{quiet - loud:.0f} mid{mid:.0f} top{hi:.0f}', (3, 27), cv2.FONT_HERSHEY_SIMPLEX, .36, (140, 220, 255), 1, cv2.LINE_AA); return np.vstack([a, b])
def sheet(out, items, cols=6, span=None, W=300, H=150):
    T = [tile(x, n, W, H, span) for n, x in items]; T += [np.zeros_like(T[0])] * (-len(T) % cols); cv2.imwrite(out, np.vstack([np.hstack([np.pad(t, ((0, 4), (0, 4), (0, 0))) for t in T[i:i + cols]]) for i in range(0, len(T), cols)]))
if __name__ == '__main__':
    a = sys.argv[1:]; out = a.pop(0); cols = 6; span = None; W, H = 300, 150
    while a and a[0].startswith('--'):
        k, v = a.pop(0), a.pop(0)
        if k == '--cols': cols = int(v)
        if k == '--span': span = float(v)
        if k == '--size': W, H = map(int, v.split('x'))
    it = []
    for s in a:
        p = s.split(':'); x = read(p[0], 1, *(float(v) for v in p[1:3])); it.append(('/'.join(p[0].split('/')[-2:]) if len(p[0].split('/')[-1]) < 24 else p[0].split('/')[-1], x))
        if len(p) > 1: it[-1] = (it[-1][0] + ':' + ':'.join(p[1:]), x)
    sheet(out, [i for i in it if len(i[1]) > 200], cols, span, W, H)
