"""Measures the finished sounds of the street, as they are served.   python3 -I street_check.py [PICTURES_DIR] [NAME,NAME ...]
Reads street.json, takes every take off the tape (street.mp3 decoded again) and prints for each sound: takes, seconds, loudness of the quietest and the loudest take (LUFS, loudest 0.4 s),
highest peak, crest, silence before it begins, what is left at its very end, where half of its energy lies, share below 60 Hz, hiss, and the two takes that are most alike.
Then every round: does it hold still over the seam? Level and spectrum just before and after it, against the usual change from one moment to the next in the same round.
With PICTURES_DIR it draws all takes, and the seams."""
import json, pathlib, subprocess, sys
import numpy as np
from scipy import signal
OUT = pathlib.Path(__file__).resolve().parents[2] / 'cryptids' / 'audio'; SR = 44100
def shelf(f0, dbg, q): A = 10 ** (dbg / 40); w = 2 * np.pi * f0 / SR; a = np.sin(w) / (2 * q); c = np.cos(w); s = 2 * np.sqrt(A) * a; b = np.array([A * ((A + 1) + (A - 1) * c + s), -2 * A * ((A - 1) + (A + 1) * c), A * ((A + 1) + (A - 1) * c - s)]); d = np.array([(A + 1) - (A - 1) * c + s, 2 * ((A - 1) - (A + 1) * c), (A + 1) - (A - 1) * c - s]); return np.concatenate([b / d[0], d / d[0]])
def high(f0, q): w = 2 * np.pi * f0 / SR; a = np.sin(w) / (2 * q); return np.array([(1 + np.cos(w)) / 2, -(1 + np.cos(w)), (1 + np.cos(w)) / 2, 1 + a, -2 * np.cos(w), 1 - a]) / (1 + a)
KW = np.vstack([shelf(1681.97, 3.99984, .7071752), high(38.1355, .5003270)])
def rms(x, w, hop): n = int(w * SR); h = int(hop * SR); c = np.concatenate([[0], np.cumsum(np.concatenate([x, np.zeros(n)]) ** 2)]); i = np.arange(0, max(1, len(x)), h); return np.sqrt((c[i + n] - c[i]) / n + 1e-14)
def lufs(x): return -.691 + 20 * np.log10(rms(signal.sosfilt(KW, np.concatenate([x, np.zeros(int(.4 * SR))])), .4, .01).max())
def tape(n): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', str(OUT / n), '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True, check=True).stdout, np.float32).astype(np.float64)
def alike(T):
    """the two takes that share the most: wave laid on wave at every offset, also up to 18% slower or faster. 1 = the same recording, below .4 = two recordings"""
    N = 16384; X = [signal.resample_poly(x[:int(1.1 * SR)], 80, 441) for x in T]; X = [signal.sosfilt(signal.butter(2, 150, 'high', fs=8000, output='sos'), x) for x in X]; F = [np.fft.rfft(x, N) for x in X]; E = [np.sqrt((x ** 2).sum()) + 1e-9 for x in X]; best = (0, 0, 0)
    for j, x in enumerate(X):
        for r in np.concatenate([[1.], np.geomspace(.85, 1.18, 25)]) if j < len(X) - 1 else []:
            y = np.interp(np.arange(0, len(x) - 1, r), np.arange(len(x)), x); f = np.conj(np.fft.rfft(y, N)); e = np.sqrt((y ** 2).sum()) + 1e-9
            for i in range(j + 1, len(X)): c = np.abs(np.fft.irfft(F[i] * f, N)).max() / (E[i] * e); best = max(best, (float(c), i, j))
    return best
def main():
    pics = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else None; only = sys.argv[2].split(',') if len(sys.argv) > 2 else None; J = json.loads((OUT / 'street.json').read_text()); y = tape(J['file']); bad = []; tiles = []
    print(f"{'sound':14s} takes   sec  LUFS lo..hi     peak  crest  begins(ms)  end(dB)   mid Hz  <60Hz  hiss  alike")
    for n, s in J['s'].items():
        if only and n not in only: continue
        T = []
        for a, d, l in s['t']: i = int(round(a * SR)); T.append(y[i:i + int(round(d * SR))])
        L = [lufs(x) for x in T]; P = [20 * np.log10(np.abs(x).max() + 1e-9) for x in T]; b = []; e = []; mid = []; low = []; hs = []; C = []
        for x in T:
            p = np.abs(x).max(); b.append(np.argmax(np.abs(x) > p * .03) / SR * 1000); k = int(.012 * SR); e.append(20 * np.log10(np.sqrt((x[-k:] ** 2).mean()) / np.sqrt((x ** 2).mean()) + 1e-9)); S = np.abs(np.fft.rfft(x)) ** 2; f = np.fft.rfftfreq(len(x), 1 / SR); c = np.cumsum(S) / S.sum(); mid.append(f[np.searchsorted(c, .5)]); low.append(c[np.searchsorted(f, 60)] * 100); q = signal.sosfilt(signal.butter(4, 6000, 'high', fs=SR, output='sos'), x); r = rms(q, .02, .02); hs.append(20 * np.log10(np.percentile(r[:max(1, len(r) - 2)], 10) / np.sqrt((x ** 2).mean()) + 1e-9)); C.append(P[len(C)] - 20 * np.log10(np.sqrt((x ** 2).mean())))
        best = alike(T); w = []
        if max(L) - min(L) > 1: w.append('uneven')
        if max(b) > 5 and n not in ('car_pass', 'saw_far', 'bird'): w.append('late')
        if best[0] > .55: w.append('twins')
        if max(e) > -18: w.append('cut end')
        if w: bad.append((n, w))
        print(f"{n:14s} {len(T):4d} {sum(map(len, T)) / SR:6.1f}  {min(L):6.1f}..{max(L):5.1f} {max(P):6.1f} {np.mean(C):6.1f} {max(b):8.1f} {max(e):9.0f} {np.median(mid):9.0f} {np.median(low):5.0f}% {max(hs):5.0f}  {best[0]:.2f} {best[2]}-{best[1]}  {' '.join(w)}"); tiles += [(f'{n} {i}', x) for i, x in enumerate(T)]
    print('all together %.0f s' % (len(y) / SR)); print('to look at:', bad); seams = []
    for n, r in J['beds'].items():
        if only and n not in only: continue
        x = tape(r['f']); a = int(round(r['lead'] * SR)); L = int(round(r['loop'] * SR)); z = x[a:a + L]; f3 = np.geomspace(60, 12000, 24); w = int(.25 * SR); D = lambda s: 10 * np.log10(np.array([(np.abs(np.fft.rfft(s * np.hanning(len(s)))) ** 2)[int(u * len(s) / SR):int(v * len(s) / SR) + 1].sum() for u, v in zip(f3[:-1], f3[1:])]) + 1e-9); zz = np.concatenate([z, z]); lv = lambda i: 20 * np.log10(np.sqrt((zz[i:i + w] ** 2).mean()) + 1e-9); act = D(z[:w * 8]); act = act > act.max() - 45; st = lambda i: (abs(lv(i) - lv(i - w)), np.sqrt(((D(zz[i:i + w]) - D(zz[i - w:i]))[act] ** 2).mean())); seam = st(L); us = np.array([st(i) for i in range(w, L - w, w)]); j = abs(zz[L] - zz[L - 1]); jj = np.percentile(np.abs(np.diff(z)), 99); e = 20 * np.log10(rms(z, 1., .25)[:-4] + 1e-9)
        print(f"round {n:9s} {L / SR:5.1f} s  {lufs(z):6.1f} LUFS peak {20 * np.log10(np.abs(z).max()):5.1f}  over the seam: level {seam[0]:.1f} dB (usual {np.median(us[:, 0]):.1f}, 95% {np.percentile(us[:, 0], 95):.1f}), spectrum {seam[1]:.1f} dB (usual {np.median(us[:, 1]):.1f}, 95% {np.percentile(us[:, 1], 95):.1f}), step {j:.4f} (99% {jj:.4f}); swells {np.percentile(e, 95) - np.percentile(e, 5):.1f} dB {'LOOK' if seam[0] > np.percentile(us[:, 0], 97) + .3 or seam[1] > np.percentile(us[:, 1], 97) + .3 or j > jj * 2 else 'ok'}"); seams.append((n + ' whole', z)); seams.append((n + ' seam +-3s', zz[L - 3 * SR:L + 3 * SR]))
    if pics:
        import importlib.util; sp = importlib.util.spec_from_file_location('look', pathlib.Path(__file__).with_name('street_look.py')); lk = importlib.util.module_from_spec(sp); sp.loader.exec_module(lk); pics.mkdir(exist_ok=True, parents=True)
        for i in range(0, len(tiles), 81): lk.sheet(str(pics / f'takes{i // 81}.png'), tiles[i:i + 81], 9, None, 210, 110)
        if seams: lk.sheet(str(pics / 'rounds.png'), seams, 2, None, 940, 130)
main()
