"""Doomscroller sound: loading, measuring, filters and a small set of synthetic instruments.

Everything works on float arrays at 44.1 kHz. Mono is (n,), stereo is (n, 2).
Needs ffmpeg on the path, numpy, scipy and pyloudnorm (pip install pyloudnorm soundfile librosa).
"""
import os
import subprocess
import tempfile
import numpy as np
import scipy.signal as ss
import pyloudnorm as pyln

SR = 44100
TAU = 2 * np.pi


# ---- files and measures ------------------------------------------------------
def load(path, ch=2):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-f", "f32le", "-ac", str(ch), "-ar", str(SR), "-"], capture_output=True, check=True).stdout
    x = np.frombuffer(raw, dtype=np.float32).astype(np.float64)
    return x.reshape(-1, ch) if ch > 1 else x


def encode(path, x, kbps):
    """mp3 through ffmpeg's lame, at a constant bit rate so every decoder agrees on the length."""
    x = np.asarray(x, dtype=np.float32)
    ch = 1 if x.ndim == 1 else x.shape[1]
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", str(ch), "-i", "-", "-c:a", "libmp3lame", "-b:a", f"{kbps}k",
                    "-compression_level", "0", "-map_metadata", "-1", "-id3v2_version", "0", str(path)], input=x.tobytes(), check=True)


def join(path, s, d):
    """Where a finished loop wraps best: the moment in the 0.2 s before s at which its decoded end and start agree most closely.
    Whole multiples of 1/300 s, so it falls on a sample at 44.1 and at 48 kHz."""
    x, n = load(path), int(round(d * SR))
    at = [int(round((s - k / 300) * SR)) for k in range(1, 61)]
    miss = [np.abs(x[i - 3:i + 4] - x[i + n - 3:i + n + 4]).max() for i in at]
    return round(s - (int(np.argmin(miss)) + 1) / 300, 9)


def db(v):
    return 20 * np.log10(np.maximum(np.abs(v), 1e-12))


def gain(d):
    return 10 ** (d / 20)


def true_peak(x):
    return float(db(np.max(np.abs(ss.resample_poly(np.asarray(x), 4, 1, axis=0)))))


def lufs(x):
    x = np.asarray(x)
    if len(x) < SR * 0.8:
        x = np.concatenate([x] * int(np.ceil(SR * 0.8 / len(x))))
    return float(pyln.Meter(SR).integrated_loudness(x))


def kweight(x):
    m = pyln.Meter(SR)
    y = np.asarray(x, dtype=np.float64)
    y = y[:, None].copy() if y.ndim == 1 else y.copy()
    for f in m._filters.values():
        for c in range(y.shape[1]):
            y[:, c] = f.apply_filter(y[:, c])
    return y


def punch(x, win=0.1):
    """Loudest 100 ms of a short sound, on the LUFS scale: what the ear takes as its level."""
    y = np.concatenate([np.asarray(x), np.zeros((int(SR * win),) + np.shape(x)[1:])])
    p = np.sum(kweight(y) ** 2, axis=1)
    n = int(win * SR)
    c = np.concatenate([[0], np.cumsum(p)])
    return float(-0.691 + 10 * np.log10(max((c[n:] - c[:-n]).max() / n, 1e-12)))


# ---- filters and effects -----------------------------------------------------
def _bq(kind, f0, q, g):
    A = 10 ** (g / 40)
    w = TAU * min(f0, SR * 0.49) / SR
    c, s = np.cos(w), np.sin(w)
    al = s / (2 * q)
    r = 2 * np.sqrt(A) * al
    b, a = {
        "lp": ([(1 - c) / 2, 1 - c, (1 - c) / 2], [1 + al, -2 * c, 1 - al]),
        "hp": ([(1 + c) / 2, -(1 + c), (1 + c) / 2], [1 + al, -2 * c, 1 - al]),
        "bp": ([al, 0, -al], [1 + al, -2 * c, 1 - al]),
        "pk": ([1 + al * A, -2 * c, 1 - al * A], [1 + al / A, -2 * c, 1 - al / A]),
        "ls": ([A * ((A + 1) - (A - 1) * c + r), 2 * A * ((A - 1) - (A + 1) * c), A * ((A + 1) - (A - 1) * c - r)], [(A + 1) + (A - 1) * c + r, -2 * ((A - 1) + (A + 1) * c), (A + 1) + (A - 1) * c - r]),
        "hs": ([A * ((A + 1) + (A - 1) * c + r), -2 * A * ((A - 1) + (A + 1) * c), A * ((A + 1) + (A - 1) * c - r)], [(A + 1) - (A - 1) * c + r, 2 * ((A - 1) - (A + 1) * c), (A + 1) - (A - 1) * c - r]),
    }[kind]
    b, a = np.array(b) / a[0], np.array(a) / a[0]
    return np.concatenate([b, a])[None, :]


def eq(x, kind, f0, q=0.707, g=0.0):
    return ss.sosfilt(_bq(kind, f0, q, g), x, axis=0)


def hp(x, f, n=1):
    for _ in range(n):
        x = eq(x, "hp", f)
    return x


def lp(x, f, n=1):
    for _ in range(n):
        x = eq(x, "lp", f)
    return x


def sweep(x, fc, kind="lp", q=0.9, block=64):
    """A filter whose cut-off moves: fc is one value per sample. Runs block by block and keeps its state."""
    fc = np.broadcast_to(np.asarray(fc, dtype=float), (len(x),))
    y, zi = np.empty_like(x), np.zeros((1, 2) + x.shape[1:])
    for i in range(0, len(x), block):
        y[i:i + block], zi = ss.sosfilt(_bq(kind, float(np.clip(fc[i], 20, 18000)), q, 0), x[i:i + block], axis=0, zi=zi)
    return y


def drive(x, amount):
    """Soft saturation. Adds the upper harmonics that let small speakers suggest a low note."""
    return np.tanh(x * amount) / np.tanh(amount)


def fade(x, a=0.002, b=0.01):
    y = np.array(x, dtype=np.float64)
    na, nb = min(len(y), int(a * SR)), min(len(y), int(b * SR))
    sh = (slice(None),) + (None,) * (y.ndim - 1)
    if na:
        y[:na] *= (0.5 - 0.5 * np.cos(np.pi * np.arange(na) / na))[sh]
    if nb:
        y[-nb:] *= (0.5 + 0.5 * np.cos(np.pi * np.arange(1, nb + 1) / nb))[sh]
    return y


def speed(x, r):
    """Play at speed r, like tape: pitch and time together. r may be one value per input sample's worth of output."""
    if np.ndim(r) == 0:
        n = int(len(x) / r)
        pos = np.arange(n) * r
    else:
        pos = np.cumsum(r)
        pos = pos[pos < len(x) - 2]
    return resample_at(x, pos)


def resample_at(x, pos):
    """Read x at fractional positions with a cubic, after a gentle low-pass when it is being sped up."""
    i = np.clip(pos.astype(int), 1, len(x) - 3)
    f = pos - i
    if x.ndim > 1:
        f = f[:, None]
    a, b, c, d = x[i - 1], x[i], x[i + 1], x[i + 2]
    return b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)))


def semis(x, n):
    return speed(x, 2 ** (n / 12))


_ir = {}


def ir(space):
    return _ir[(space[0], space[1], space[2], 2)]


def room(x, secs=0.6, wet=0.2, bright=0.5, seed=5, tail=None):
    """A generated room. Mono in, mono out; stereo in, stereo out."""
    key = (secs, bright, seed, 1 if np.ndim(x) == 1 else 2)
    if key not in _ir:
        r = np.random.default_rng(seed)
        n = int(secs * SR)
        k = np.arange(n) / n
        h = r.standard_normal((n, key[3]))
        h = sweep(h, 700 + (bright * 11000) * (1 - k) ** 2, q=0.6) * ((1 - k) ** 3.2 * np.minimum(1, np.arange(n) / 80))[:, None]
        for t in (0.0071, 0.0113, 0.0179, 0.0263, 0.0397):
            h[int(t * SR)] += r.uniform(-3, 3, key[3])
        h /= np.sqrt(np.sum(h ** 2, axis=0))
        _ir[key] = h if key[3] == 2 else h[:, 0]
    h = _ir[key]
    n = len(x) + int((secs if tail is None else tail) * SR)
    y = np.zeros((n,) + np.shape(x)[1:])
    y[:len(x)] = x
    w = ss.fftconvolve(y, h, axes=0)[:n]
    return y + w * wet


def mix(parts, length=None):
    """parts: (signal, gain in dB, start in seconds). Mono."""
    n = max(int(t * SR) + len(s) for s, _, t in parts) if length is None else int(length * SR)
    y = np.zeros(n)
    for s, g, t in parts:
        i = int(t * SR)
        s = s[:max(0, n - i)]
        y[i:i + len(s)] += s * gain(g)
    return y


def norm(x, peak=-1.0):
    return x * gain(peak) / (np.max(np.abs(x)) + 1e-12)


# ---- notes -------------------------------------------------------------------
_N = {"C": 0, "D": 2, "E": 4, "F": 5, "G": 7, "A": 9, "B": 11}


def hz(n):
    if not isinstance(n, str):
        return float(n)
    s, i = _N[n[0]], 1
    if n[1] in "#b":
        s += 1 if n[1] == "#" else -1
        i = 2
    return 440.0 * 2 ** ((s - 9) / 12 + int(n[i:]) - 4)


def tt(sec):
    return np.arange(int(sec * SR)) / SR


def phase(f):
    return TAU * np.cumsum(np.asarray(f, dtype=float)) / SR


def saw(f, n, ph=0.0):
    """Band-limited saw. f may be one number or one per sample."""
    d = np.broadcast_to(np.asarray(f, dtype=float) / SR, (n,))
    t = (np.cumsum(d) + ph) % 1
    y = 2 * t - 1
    a = t < d
    u = t[a] / d[a]
    y[a] -= u + u - u * u - 1
    b = t > 1 - d
    u = (t[b] - 1) / d[b]
    y[b] -= u * u + u + u + 1
    return y


def noise(sec, seed=1):
    return np.random.default_rng(seed).standard_normal(int(sec * SR))


# ---- instruments -------------------------------------------------------------
def musicbox(note, sec=1.3, bright=1.0, worn=0.6, seed=0):
    """A steel comb tooth: a clear fundamental, a ringing sixth-ish overtone that dies fast, a tiny pick click, and a slightly bent spindle."""
    f, t = hz(note), tt(sec)
    r = np.random.default_rng(seed)
    w = 1 + worn * 0.0016 * np.sin(TAU * 5.1 * t + r.uniform(0, 6)) + worn * 0.0011 * np.sin(TAU * 0.8 * t + r.uniform(0, 6))
    p = phase(f * w)
    y = np.sin(p) * np.exp(-t * 3.1) + 0.32 * np.sin(p * 1.0027 + 1) * np.exp(-t * 2.4) + 0.16 * np.sin(2 * p) * np.exp(-t * 6)
    if f * 6.267 < 17000:
        y += bright * 0.24 * np.sin(6.267 * p) * np.exp(-t * 24)
    if f * 17.55 < 17000:
        y += bright * 0.05 * np.sin(17.55 * p) * np.exp(-t * 60)
    c = hp(noise(0.006, seed + 9), 2500) * np.exp(-tt(0.006) * 900)
    y[:len(c)] += 0.12 * bright * c
    return fade(y, 0.0006, 0.08) * 0.6


def vibes(note, sec=1.6, trem=4.6):
    f, t = hz(note), tt(sec)
    y = np.sin(TAU * f * t) * np.exp(-t * 2.0) + 0.2 * np.sin(TAU * 4 * f * t) * np.exp(-t * 9) + 0.06 * np.sin(TAU * 10 * f * t) * np.exp(-t * 30)
    return fade(y * (1 + 0.18 * np.sin(TAU * trem * t)), 0.002, 0.1) * 0.6


def felt(note, sec=1.8, hard=0.5, seed=0):
    """A felted upright piano: soft hammer, slightly stretched partials, the thump of the key bed."""
    f, t = hz(note), tt(sec)
    r = np.random.default_rng(seed)
    y = np.zeros(len(t))
    for k in range(1, 13):
        fk = f * k * np.sqrt(1 + 0.0004 * k * k)
        if fk > 9000:
            break
        a = np.exp(-(k - 1) * (1.05 - 0.55 * hard)) * (1 if k % 7 else 0.3)
        y += a * (np.sin(TAU * fk * t + r.uniform(0, 6)) + 0.6 * np.sin(TAU * fk * 1.0011 * t + r.uniform(0, 6))) * np.exp(-t * (0.9 + 0.55 * k + f / 900))
    th = lp(noise(0.05, seed + 3), 260) * np.exp(-tt(0.05) * 90)
    y[:len(th)] += th * 0.5
    return fade(y, 0.003, 0.15) * 0.4


def pluck(note, sec=1.6, damp=0.35, body=0.5, seed=0, bend=0.0):
    """A taut string, Karplus-Strong with a tuned fractional delay. damp 0 bright .. 1 dull."""
    f, n = hz(note), int(sec * SR)
    period = SR / f - 0.5
    L = int(period)
    fr = period - L
    ap = (1 - fr) / (1 + fr)
    r = np.random.default_rng(seed)
    b = r.uniform(-1, 1, L)
    b = np.convolve(np.concatenate([b, b]), np.hanning(3 + int(damp * 22)) / np.hanning(3 + int(damp * 22)).sum(), "same")[L // 2:L // 2 + L]
    b -= b.mean()
    out = _ks(b, n, ap, 0.5 * gain(-60 * L / SR / max(sec * 1.5, 0.3)) * 1.0, damp)
    if bend:
        t = tt(sec)
        out = speed(out, 1 + bend * np.exp(-t * 9))
    wood = eq(out, "pk", 190, 1.2, 7) - out
    return fade(out + body * wood, 0.0008, 0.12) / (np.max(np.abs(out)) + 1e-9) * 0.7


try:
    os.environ.setdefault("NUMBA_CACHE_DIR", os.path.join(tempfile.gettempdir(), "doomscroller-numba"))      # compiled code stays out of the repo
    from numba import njit
except ImportError:                                        # slower, same sound
    def njit(*a, **k):
        return a[0] if a and callable(a[0]) else (lambda f: f)


@njit(cache=True)
def _ks(b, n, ap, g, damp):
    L = len(b)
    y = np.empty(n)
    buf = b.copy()
    i = 0
    last = 0.0
    xa = 0.0
    ya = 0.0
    g2 = g * 2
    s = 0.5 * damp
    for k in range(n):
        v = buf[i]
        y[k] = v
        a = g2 * ((1 - 0.5 - 0.0) * v + 0.5 * last) if damp > 0.5 else g2 * ((1 - s) * v + s * last)
        last = v
        o = ap * a + xa - ap * ya                          # all-pass: the fraction of a sample that tunes the string
        xa = a
        ya = o
        buf[i] = o
        i += 1
        if i == L:
            i = 0
    return y


def theremin(notes, glide=0.09, vib=0.012, sec_after=0.4, seed=0):
    """notes: (name, seconds). One gliding voice with a slow-starting vibrato."""
    total = sum(d for _, d in notes) + sec_after
    t = tt(total)
    f = np.empty(len(t))
    e = np.zeros(len(t))
    i = 0
    for name, d in notes:
        n = int(d * SR)
        f[i:i + n] = np.log(hz(name))
        e[i:i + n] = 1
        i += n
    f[i:] = f[i - 1]
    k = 1 - np.exp(-1 / (glide * SR))
    f = ss.lfilter([k], [1, k - 1], f, zi=[f[0] * (1 - k)])[0]
    e = ss.lfilter([0.0006], [1, -0.9994], e)
    since = np.minimum(1, t / 0.5)
    p = phase(np.exp(f) * (1 + vib * since * np.sin(TAU * 5.4 * t + 0.4 * np.sin(TAU * 0.7 * t))))
    y = np.sin(p) + 0.22 * np.sin(2 * p) + 0.09 * np.sin(3 * p) + 0.03 * np.sin(4 * p)
    return fade(eq(y * e, "pk", 1100, 1.0, 3), 0.01, 0.1) * 0.4


def strings(notes, sec, cut=900, attack=0.25, release=0.3, voices=5, spread=0.007, seed=0, move=0.35):
    """Detuned analogue strings: a wall of saws through one tired filter."""
    r = np.random.default_rng(seed)
    n, t = int((sec + release) * SR), tt(sec + release)
    y = np.zeros((n, 2))
    for note in notes:
        f = hz(note)
        for v in range(voices):
            d = 1 + spread * (2 * v / (voices - 1) - 1) + 0.0008 * np.sin(TAU * r.uniform(0.2, 0.7) * t + r.uniform(0, 6))
            s = saw(f * d, n, r.uniform())
            p = r.uniform(-0.8, 0.8)
            y[:, 0] += s * np.sqrt((1 - p) / 2)
            y[:, 1] += s * np.sqrt((1 + p) / 2)
    y /= np.sqrt(len(notes) * voices)
    y = sweep(y, cut * (1 + move * np.sin(TAU * 0.23 * t + r.uniform(0, 6))), q=0.8)
    y = lp(y, cut * 2.5)
    e = np.minimum(1, t / attack) * np.where(t > sec, np.exp(-(t - sec) / (release / 3)), 1)
    return fade(y * e[:, None], 0.004, 0.05) * 0.5


def synthbass(note, sec=0.3, cut=420, bite=3.0, release=0.05, seed=0):
    """One saw, one sub, a filter that snaps shut."""
    f, t = hz(note), tt(sec + release)
    x = 0.6 * saw(f, len(t), 0.1) + 0.4 * saw(f * 1.006, len(t), 0.6) + 0.7 * np.sin(TAU * f * t)
    y = sweep(x, cut * (1 + bite * np.exp(-t * 14)), q=1.3)
    return fade(drive(y * np.where(t > sec, np.exp(-(t - sec) / release * 3), 1), 1.6), 0.003, 0.02) * 0.6


def kick(sec=0.35, f0=48, snap=9.0, decay=11):
    t = tt(sec)
    y = np.sin(TAU * (f0 * t + snap * (1 - np.exp(-t * 34)))) * np.exp(-t * decay)
    y[:200] += 0.25 * noise(200 / SR, 4) * np.exp(-np.arange(200) / 40)
    return fade(drive(y, 1.8), 0.0005, 0.03) * 0.9


def boom(sec=1.2, f0=70, f1=34, decay=3.2):
    """A sub drop with enough overtones to be noticed on a phone."""
    t = tt(sec)
    p = phase(f1 + (f0 - f1) * np.exp(-t * 7))
    return fade(drive(np.sin(p) * np.exp(-t * decay), 2.6), 0.002, 0.1) * 0.8


def tapestop(x, secs=0.9, curve=1.6):
    """The motor loses power: speed falls to nothing."""
    n = int(secs * SR)
    k = np.arange(n) / n
    return fade(speed(x, np.maximum(0.0, (1 - k) ** curve)), 0.002, 0.02)


def crackle(sec, rate=30, seed=2, lo=1500, hi=9000):
    """Random small clicks: dust, static, a tube warming up."""
    r = np.random.default_rng(seed)
    x = np.zeros(int(sec * SR))
    k = r.poisson(rate * sec)
    x[r.integers(0, len(x), k)] = r.normal(0, 1, k) * r.uniform(0.1, 1, k) ** 2
    return lp(hp(x, lo), hi) * 6
