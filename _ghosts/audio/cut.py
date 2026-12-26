"""Finds each spoken line in its take.   from cut import takes; takes(RAW) -> {line: (samples, words, who)}
Most takes came with the time of every word. The longest ones did not: there the pauses are found by ear, so to speak, and the ones that part the lines are
picked so that every line gets the length its letters ask for. python3 cut.py RAW checks that second way on the takes where the first one is known."""
import json, pathlib, re, subprocess, sys
import numpy as np
SR = 44100; HERE = pathlib.Path(__file__).resolve().parent
def load(p): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', str(p), '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], stdout=subprocess.PIPE, check=True).stdout, np.float32).astype(float)
plain = lambda t: re.sub(r'\s+', ' ', re.sub(r'\[[^\]]*\]', '', t)).strip()
def env(x, w=.01): n = int(w * SR); k = len(x) // n; return np.sqrt((x[:k * n].reshape(k, n) ** 2).mean(1) + 1e-12)
def gaps(x, least=.16, floor=None):
    e = env(x); q = np.convolve(e, np.ones(3) / 3, 'same'); th = floor or max(np.percentile(q, 97) * .022, 1.2e-4); s = q < th; out = []; i = 0
    while i < len(s):
        if s[i]:
            j = i
            while j < len(s) and s[j]: j += 1
            if (j - i) * .01 >= least and i > 0 and j < len(s): out.append((i * .01, j * .01))
            i = j
        else: i += 1
    return out
def by_ear(x, lines):
    """the pauses that part the lines"""
    G = gaps(x); N = len(lines); end = len(x) / SR; w = np.array([len(plain(t)) + 6 + 14 * t.count('pause]') + 5 * t.count('.') + 5 * t.count('...') for _, t in lines], float); P = [(0, 0)] + G + [(end, end)]; m = len(P); voiced = end - .55 * (N - 1); per = voiced / w.sum(); C = np.full((N + 1, m), 1e18); B = np.zeros((N + 1, m), int); C[0, 0] = 0
    for i in range(1, N + 1):
        for j in range(i, m):
            if i == N and j != m - 1: continue
            for k in range(i - 1, j):
                if C[i - 1, k] > 1e17: continue
                d = P[j][0] - P[k][1]; g = P[j][1] - P[j][0]; c = C[i - 1, k] + ((d - w[i - 1] * per) / (.35 + .28 * w[i - 1] * per)) ** 2 - (0 if j == m - 1 else 2.6 * min(g, 1.1))
                if c < C[i, j]: C[i, j] = c; B[i, j] = k
    j = m - 1; cut = []
    for i in range(N, 0, -1): k = B[i, j]; cut.append((P[k][1], P[j][0])); j = k
    return cut[::-1]
def by_word(W, lines):
    i = 0; out = []
    for k, t in lines:
        q = t.split(); a = W[i]['start']
        for s in q: assert W[i]['text'] == s, (k, s, W[i]); e = W[i]['end']; i += 1
        while i < len(W) and W[i]['text'] in ('[long', 'pause]'): i += 1
        out.append((a, e))
    return out
def takes(raw):
    J = json.load(open(HERE / 'lines.json')); out = {}
    for n, who, lines in J['takes']:
        x = load(pathlib.Path(raw) / (n + '.mp3')); f = pathlib.Path(raw) / (n + '.json'); C = by_word(json.load(open(f)), lines) if f.exists() else by_ear(x, lines)
        for i, ((k, t), (a, b)) in enumerate(zip(lines, C)):
            lo = (C[i - 1][1] + a) / 2 if i else 0; hi = (b + C[i + 1][0]) / 2 if i < len(C) - 1 else len(x) / SR; y = x[int(lo * SR):int(hi * SR)]; e = env(y); on = np.flatnonzero(e > max(e.max() * .012, 1.5e-4)); s, z = max(0, on[0] - 3), min(len(e), on[-1] + 9); out[k] = (y[int(s * .01 * SR):int(z * .01 * SR)], plain(t), who)
    return out
if __name__ == '__main__':
    raw = pathlib.Path(sys.argv[1]); J = json.load(open(HERE / 'lines.json'))
    for n, who, lines in J['takes']:
        x = load(raw / (n + '.mp3')); f = raw / (n + '.json'); E = by_ear(x, lines)
        if f.exists():
            W = by_word(json.load(open(f)), lines); bad = [k for (k, _), (a, b), (c, d), i in zip(lines, W, E, range(99)) if i and not (W[i - 1][1] - .25 <= (E[i - 1][1] + c) / 2 <= a + .45)]; print(n, 'by ear agrees with the word times' if not bad else 'WRONG at ' + ' '.join(bad))
        else: print(n, ' '.join(f'{k}:{b - a:.2f}s/{len(plain(t))}' for (k, t), (a, b) in zip(lines, E)))
