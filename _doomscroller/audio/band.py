"""The studio: a cue on an exact beat grid, players the synth library lacks, loop cutting and mastering."""
import numpy as np
from dsp import *
from dsp import _bq

UNIT = 147                                                  # loop lengths are whole multiples of 1/300 s: exact at 44.1 and 48 kHz
# The motif. A question: down a semitone where it should rise, then a leap that hangs on the fifth. Its rhythm never changes.
ASK = (0, 1, 1.5, 2.5)                                       # beats
Q = ["D", "F", "E", "A"]


class Cue:
    """A stereo buffer that thinks in beats. In a loop, whatever rings past the end comes back in at the start."""

    def __init__(self, bpm, bars, loop=True, tail=0.0, swing=0.0):
        n = bars * 240 / bpm * SR
        self.loop, self.bpm, self.bars, self.swing = loop, bpm, bars, swing
        self.n = int(round(n / UNIT)) * UNIT if loop else int(n + tail * SR)
        self.spb = (self.n if loop else n) / (bars * 4)     # samples in a beat
        self.y = np.zeros((self.n, 2))

    def at(self, beat):
        f = (beat * 2) % 1                                   # swing pushes the off sixteenths back
        w = self.swing * self.spb / 4 if abs(f - 0.5) < 1e-6 else 0
        return int(round(beat * self.spb + w))

    def put(self, x, beat, g=0.0, pan=0.0):
        if isinstance(x, Wet):
            dry, w = self.y, x
            self.put(w.x, beat, g, pan)
            self.y = self.pool(w.space)
            self.put(w.x, beat, g + 20 * np.log10(w.wet + 1e-9), pan)
            self.y = dry
            return
        x = np.asarray(x)
        if x.ndim == 1:
            a = (pan + 1) * np.pi / 4
            x = np.stack([x * np.cos(a), x * np.sin(a)], axis=1) * 1.414
        x = x * gain(g)
        i = self.at(beat)
        if self.loop:
            i %= self.n
            while len(x):
                m = min(len(x), self.n - i)
                self.y[i:i + m] += x[:m]
                x, i = x[m:], 0
        elif i < self.n:
            m = min(len(x), self.n - i)
            self.y[i:i + m] += x[:m]

    def sec(self, beats):
        return beats * self.spb / SR

    def turn(self, cycles, ph=0.0):
        return np.sin(TAU * cycles * np.arange(self.n) / self.n + ph)

    def hiss(self, g, lo=1500, hi=11000, seed=77, crackles=14):
        """Tape hiss and a little dust, periodic with the loop, different left and right."""
        import rooms
        for c in (0, 1):
            self.y[:, c] += rooms.ring(self.n, seed + c, rooms.band(lo, hi, 0.1)) * gain(g)
        d = crackle(self.n / SR + 0.01, crackles, seed)[:self.n]
        for c in (0, 1):
            self.y[:, c] += np.roll(d, c * 9973) * gain(g + 16)


def wide(x, ms=11.0, side=0.35, cut=250, seed=0):
    """Mono in, stereo out: a phase-scrambled copy above `cut` goes to the sides, the bottom stays in the middle."""
    r = np.random.default_rng(seed)
    n = int(ms / 1000 * SR)
    h = r.standard_normal(n) * np.exp(-np.arange(n) / n * 4)
    h /= np.sqrt(np.sum(h ** 2))
    m = x if x.ndim == 1 else x.mean(axis=1)
    s = hp(ss.fftconvolve(m, h)[:len(m)], cut) * side
    if x.ndim > 1:
        return x + np.stack([s, -s], axis=1)
    return np.stack([m + s, m - s], axis=1)


class Wet:
    """A sound and the room it wants. The cue pools everything that shares a room and convolves it once."""

    def __init__(self, x, space, wet):
        self.x, self.space, self.wet = x, space, wet


def hall(x, secs=1.8, wet=0.25, bright=0.35, seed=5, tail=None):
    return Wet(x, (secs, bright, seed), wet)


def ring_out(y, space, loop):
    """A whole part through its room; in a loop the tail comes round again."""
    room(np.zeros((8, 2)), space[0], 0, space[1], space[2], 0.0)      # makes sure the impulse exists
    h = ir(space)
    n = len(y)
    if not loop:
        return ss.fftconvolve(y, h, axes=0)[:n]
    m = max(n, 1)
    return np.fft.irfft(np.fft.rfft(y, axis=0) * np.fft.rfft(h[:m], m, axis=0), m, axis=0)


def echo(x, step, times=4, fb=0.5, dark=0.75, spread=0.8):
    """Tape echo: every repeat is duller and lands on the other side."""
    d = int(step * SR)
    y = np.zeros((len(x) + d * times, 2))
    y[:len(x)] += np.stack([x, x], axis=1) if x.ndim == 1 else x
    m, f = (x if x.ndim == 1 else x.mean(axis=1)), 6500.0
    for k in range(1, times + 1):
        m = lp(hp(m, 160), f) * fb
        f *= dark
        p = spread * (1 if k % 2 else -1)
        y[k * d:k * d + len(m), 0] += m * (1 - p) * 0.8
        y[k * d:k * d + len(m), 1] += m * (1 + p) * 0.8
    return y


def wireless(x, lo=420, hi=2900, dirt=3.0):
    """Heard over a small, tired radio."""
    y = lp(hp(x, lo, 2), hi, 2)
    return drive(y / (np.max(np.abs(y)) + 1e-9), dirt) * np.max(np.abs(y))


# ---- players -------------------------------------------------------------------------
def upright(note, sec=0.6, seed=0, hard=0.5):
    """A worn double bass: a dull string, a wooden body, a finger, and a sine under it all for weight."""
    f = hz(note)
    s = pluck(note, max(sec, 0.25) + 0.35, 0.8 - 0.25 * hard, 0.9, seed, 0.012)
    t = tt(len(s) / SR)
    sub = np.sin(TAU * f * t) * np.minimum(1, t / 0.012) * np.exp(-t * 2.2)
    y = 0.75 * lp(s, 1500) + 0.6 * sub
    th = lp(noise(0.03, seed + 5), 900) * np.exp(-tt(0.03) * 160)
    y[:len(th)] += 0.25 * hard * th
    y *= np.where(t > sec, np.exp(-(t - sec) * 16), 1)
    return fade(drive(y, 1.5), 0.002, 0.04) * 0.8


def pizz(note, seed=0, sec=0.35):
    s = pluck(note, sec + 0.2, 0.75, 0.7, seed)
    o = pluck(hz(note) * 1.003, sec + 0.2, 0.8, 0.5, seed + 40)
    m = min(len(s), len(o))
    return fade(hp(s[:m] + 0.7 * o[:m], 120) * np.exp(-tt(m / SR)[:m] * 6), 0.001, 0.05) * 0.6


def brass(notes, sec, bright=2400, att=0.035, seed=0, release=0.12):
    """Synthetic brass section: saws, a filter that opens as they lean in."""
    r, n = np.random.default_rng(seed), int((sec + release) * SR)
    t, y = tt(sec + release), np.zeros((n, 2))
    n = len(t)
    y = np.zeros((n, 2))
    e = np.minimum(1, t / att) * (0.75 + 0.25 * np.exp(-t * 5)) * np.where(t > sec, np.exp(-(t - sec) / release * 4), 1)
    for note in (notes if isinstance(notes, (list, tuple)) else [notes]):
        f = hz(note)
        for d in (-0.0045, 0.0, 0.0052):
            s = saw(f * (1 + d) * (1 - 0.012 * np.exp(-t * 26)), n, r.uniform())            # the scoop into the note
            p = r.uniform(-0.6, 0.6)
            y[:, 0] += s * np.sqrt((1 - p) / 2)
            y[:, 1] += s * np.sqrt((1 + p) / 2)
    y /= np.sqrt(3 * (len(notes) if isinstance(notes, (list, tuple)) else 1))
    y = sweep(y, 260 + bright * np.minimum(1, t / (att * 2.2)) * (0.45 + 0.55 * np.exp(-t * 3.5)), q=0.8)
    return fade(drive(y * e[:, None], 1.6), 0.003, 0.02) * 0.5


def timpani(note, sec=1.4, seed=0):
    f, t = hz(note), tt(sec)
    y = sum(a * np.sin(TAU * f * k * t * (1 + 0.02 * np.exp(-t * 30))) * np.exp(-t * d) for k, a, d in ((1, 1, 2.4), (1.5, .55, 3.2), (1.98, .35, 4.5), (2.44, .2, 6)))
    h = lp(noise(0.05, seed), 700) * np.exp(-tt(0.05) * 90)
    y[:len(h)] += 0.7 * h
    return fade(drive(y, 1.5), 0.001, 0.2) * 0.7


def sleigh(seed=0, hard=1.0):
    r, t = np.random.default_rng(seed), tt(0.17)
    y = np.zeros(len(t))
    for _ in range(3):
        d = int(r.uniform(0, 0.02) * SR)
        for _ in range(9):
            f = r.uniform(4300, 11500)
            y[d:] += (np.sin(TAU * f * t + r.uniform(0, 6)) * np.exp(-t * r.uniform(28, 60)))[:len(t) - d] * r.uniform(0.3, 1)
    return fade(hp(y, 3500), 0.001, 0.03) * 0.07 * hard


def hat(sec=0.045, seed=0, tone=7000):
    t = tt(sec)
    return fade(hp(noise(sec, seed), tone, 2) * np.exp(-t * 95), 0.0004, 0.008) * 0.35


# a supermarket
def tines(note, sec=1.0, hard=0.5, seed=0, release=0.12):
    """An electric piano. A steel tine swings past a magnet that sits off centre: a soft touch is nearly a sine, a hard one barks."""
    f, t = hz(note), tt(sec + release)
    a, p = (0.2 + hard) * np.exp(-t * (0.8 + f / 420)), TAU * f * t
    x = a * np.sin(p) + 0.32
    y = a * np.cos(p) * x / (1 + 2.4 * x * x) ** 2
    y = y / np.max(np.abs(y)) + (0.05 + 0.12 * hard) * np.sin(6.27 * p + seed) * np.exp(-t * 45)
    return fade(y * np.where(t > sec, np.exp(-(t - sec) / release * 5), 1), 0.0015, 0.02) * 0.5


def flute(note, sec, seed=0, air=0.10):
    """A session flute: almost a sine, a vibrato that is mostly breath, and a little air before the note speaks."""
    f, t, r = hz(note), tt(sec + 0.09), np.random.default_rng(seed)
    v = np.sin(TAU * 5.2 * t + r.uniform(0, 6)) * np.clip((t - 0.16) / 0.22, 0, 1)
    p = phase(f * (1 - 0.02 * np.exp(-t * 45) + 0.004 * v))
    y = np.sin(p) + (0.28 + 0.08 * v) * np.sin(2 * p) + 0.12 * np.sin(3 * p) + 0.04 * np.sin(4 * p)
    y += air * eq(r.standard_normal(len(t)), "bp", min(f * 2, 4200), 0.8) * (1 + 3 * np.exp(-t * 28))
    return fade(y * (1 - np.exp(-t * 46)) * np.where(t > sec, np.exp(-(t - sec) * 50), 1) * (1 + 0.1 * v), 0.004, 0.02) * 0.4


def brush(sec=0.11, seed=0, tap=0.0):
    """Wire brushes: a stroke that swells and lifts. With tap the wires land on the skin first."""
    t = tt(sec)
    y = lp(hp(noise(sec, seed), 1300), 6200) * np.sin(np.pi * (t / sec) ** 0.7) ** 1.5
    if tap:
        y = 0.5 * y + tap * (1.5 * lp(hp(noise(sec, seed + 50), 700), 4300) * np.exp(-t * 52) + 1.6 * np.sin(phase(186 * (1 + 0.25 * np.exp(-t * 60)))) * np.exp(-t * 34))
    return fade(y, 0.002, 0.012) * 0.3


def rim(seed=0):
    """A stick laid across the skin, clicked on the hoop."""
    t = tt(0.1)
    y = sum(a * np.sin(TAU * f * t + p) * np.exp(-t * d) for f, a, d, p in ((455, .8, 60, 0), (1120, .55, 85, 1), (1690, .8, 125, 2), (2540, .18, 190, 3)))
    y[:90] += 0.4 * lp(noise(0.003, seed), 3800)[:90] * np.exp(-np.arange(90) / 22)
    return fade(y, 0.0004, 0.02) * 0.4


def around(y, f):
    """Run a filter over a loop as if it had been playing for ever."""
    return f(np.concatenate([y, y]))[len(y):]


def ceiling(y, low=0.2, wet=0.14):
    """A paper cone in a ceiling tile, and more of them further down the shop, each a little later and duller. low: how much bottom gets past it."""
    def cone(z):
        z = eq(eq(eq(lp(hp(hp(z, 210), 170), 6500), "pk", 1150, 0.8, 3.0), "pk", 2700, 1.5, 1.5), "pk", 420, 1.0, -1.5)
        g = gain(-19 - lufs(z))
        return drive(z * g, 1.8) / g / 1.5
    out = around(y, cone) + low * around(y, lambda z: lp(z, 170, 2))
    m = out.mean(axis=1)
    for ms, g, p, dark in ((17, -10, -0.8, 3600), (29, -11, 0.8, 3000), (47, -14, -0.6, 2400), (71, -16, 0.7, 1900)):
        d = np.roll(around(m, lambda z: lp(hp(z, 260), dark)), int(ms / 1000 * SR)) * gain(g)
        out += np.stack([d * (1 - p), d * (1 + p)], axis=1)
    return out + ring_out(around(out, lambda z: hp(z, 220)), (1.9, 0.3, 5), True) * wet


def lid(seed=0, hard=1.0):
    """Somebody knocks on the lid of a chest freezer. From below."""
    r, t = np.random.default_rng(seed), tt(0.7)
    y = sum(a * np.sin(TAU * f * r.uniform(0.99, 1.01) * t + i) * np.exp(-t * d) for i, (f, a, d) in enumerate(((98, .55, 11), (147, .7, 13), (231, .9, 15), (338, 1, 19), (507, .9, 24), (742, .75, 32), (1090, .5, 46), (1610, .22, 75))))
    k = lp(noise(0.03, seed + 1), 900) * np.exp(-tt(0.03) * 150)
    y[:len(k)] += 1.2 * k
    return fade(drive(y * 0.6 * hard, 1.6), 0.0008, 0.12) * 0.6


def tape(y, spb, sags=(), halt=None, wow=7.0):
    """A loop off a tired machine, never quite level (wow, in cents). sags: (beat, how many beats, how many cents): it goes flat, catches itself and
    runs a little fast until it is back in time. halt: (from, to): the motor gives up, and starts again as if nothing had happened."""
    n, t, vol = len(y), np.arange(len(y)) / spb, 1.0
    turns = np.arange(n) / n
    w = 2 ** (wow * (np.sin(TAU * round(0.38 * n / SR) * turns + 1) + 0.6 * np.sin(TAU * round(2.6 * n / SR) * turns)) / 1200)
    off = np.zeros(n)                                        # how far the head is ahead of the beat, in samples
    for a, d, deep in sags:
        dip = (2 ** (deep / 1200) - 1) * np.sin(np.pi * np.clip((t - a) / d, 0, 1) ** 0.7) ** 2
        fix = np.sin(np.pi / 2 * np.clip(np.minimum(t - a - d, a + 4.2 * d - t) / (0.6 * d), 0, 1)) ** 2          # long and gentle: never more than 30 cents sharp
        off += np.cumsum(dip - fix * dip.sum() / fix.sum())
    if halt:
        a, b = halt
        up = 0.65 * (np.clip((t - b) / 2.2, 0, 1) ** 0.6 - 1) + 0.03 * np.sin(np.pi * np.clip((t - b - 1.4) / 2.6, 0, 1)) ** 2
        off = np.where(t < b, off - np.cumsum(np.clip((t - a) / 2.9, 0, 1) ** 1.3), -np.cumsum(up[::-1])[::-1])
        vol = np.where(t < b, 1 - np.clip((t - a - 1.8) / 1.1, 0, 1) ** 1.5, np.clip((t - b) / 0.35, 0, 1))[:, None]
    off += np.cumsum(w - w.mean())
    return resample_at(np.concatenate([y[-SR:], y, y[:SR]]), np.arange(n) + np.clip(off, 9 - SR, SR - 9) + SR) * vol


# a terminal
def gong(note, sec=1.7, seed=0):
    """What a terminal plays before it says your flight is late: an electric gong, clean and a little too kind."""
    f, t = hz(note), tt(sec)
    p, k = TAU * f * t, np.random.default_rng(seed).uniform(0.0025, 0.004)
    y = np.sin(p) * np.exp(-t * 2.7) + 0.4 * np.sin(p * (1 + k)) * np.exp(-t * 2.1) + 0.30 * np.sin(2 * p + 0.6) * np.exp(-t * 4.2) + 0.13 * np.sin(3 * p) * np.exp(-t * 7) + 0.07 * np.sin(4.03 * p) * np.exp(-t * 12)
    y += 0.05 * np.sin(6.3 * p) * np.exp(-t * 30) * (f * 6.3 < 9000)
    return fade(y, 0.004, 0.2) * 0.45


def wheel(seed=0):
    """A suitcase wheel meets the joint between two tiles, and then the other wheel does."""
    r, t = np.random.default_rng(seed), tt(0.085)
    y = np.zeros(len(t))
    for d, g in ((0, 1.0), (r.uniform(0.018, 0.024), 0.6)):
        i, k = int(d * SR), r.uniform(0.94, 1.06)
        u = t[:len(t) - i]
        y[i:] += g * (0.5 * np.sin(TAU * 610 * k * u) * np.exp(-u * 115) + np.sin(TAU * 1240 * k * u + 1) * np.exp(-u * 165) + 0.35 * np.sin(TAU * 2150 * k * u) * np.exp(-u * 260) + 0.25 * lp(noise(0.085, seed + i), 2600)[:len(u)] * np.exp(-u * 240))
    return fade(y, 0.0006, 0.015) * 0.45


def flutter(count=14, step=0.036, seed=0):
    """A row of the departure board turns over: leaves falling on leaves, the last ones slower."""
    r = np.random.default_rng(seed)
    y, at = np.zeros(int((count * step * 1.5 + 0.12) * SR)), 0.004
    for i in range(count):
        t = tt(0.03)
        x = (lp(hp(noise(0.03, seed * 40 + i), 650), 3000) * np.exp(-t * 330) + 0.8 * np.sin(TAU * r.uniform(780, 980) * t) * np.exp(-t * 210)) * r.uniform(0.55, 1)
        k = int(at * SR)
        y[k:k + len(x)] += x[:max(0, len(y) - k)]
        at += step * (1 + 1.3 * max(0, i / count - 0.6)) * r.uniform(0.85, 1.15)
    return fade(y, 0.0005, 0.02) * 0.35


def doo(note, sec, seed=0, mouth=0.5):
    """A man who sings to himself without knowing it: scooped into every note, never quite in tune. mouth 0 hums, 1 sings."""
    f, t, r = hz(note), tt(sec + 0.1), np.random.default_rng(seed)
    late = np.clip((t - 0.2) / 0.3, 0, 1)
    p = phase(f * 2 ** ((r.uniform(-9, 9) - 95 * np.exp(-t * 20) + 24 * late * np.sin(TAU * r.uniform(4.9, 5.6) * t + r.uniform(0, 6)) + 7 * np.sin(TAU * 0.9 * t + r.uniform(0, 6))) / 1200))
    y = np.zeros(len(t))
    for k in range(1, 24):
        q = f * k
        if q > 5200:
            break
        a = sum(g / (1 + ((q - c) / w) ** 2) for c, w, g in ((330 + 60 * mouth, 110, 1.0), (850, 130, 0.42 * mouth + 0.06), (2350, 260, 0.10 * mouth + 0.02)))
        y += a / k ** 0.35 * np.sin(k * p + r.uniform(0, 6))
    y += 0.012 * eq(r.standard_normal(len(t)), "bp", 900, 0.6)
    e = (1 - np.exp(-t * 34)) * (0.78 + 0.22 * np.exp(-t * 6)) * np.where(t > sec, np.exp(-(t - sec) * 38), 1)
    return fade(y * e, 0.004, 0.02) * 0.45


def mumble(sec, seed=0, pitch=196):
    """An announcement nobody has ever understood: all the tune of a sentence and none of the words."""
    r, n = np.random.default_rng(seed), int(sec * SR)
    t, at, a = np.arange(n) / SR, [], 0.0
    while a < sec - 0.15:                                    # syllables: when each starts, and how long it is held
        d = r.uniform(0.10, 0.16) * (1.7 if len(at) % 6 == 5 else 1)
        at.append((a, d))
        a += d + (0.14 if len(at) % 6 == 0 else 0.025)
    vowels = ((700, 1150, 2500), (430, 1950, 2600), (330, 2200, 2900), (480, 880, 2400), (340, 800, 2300), (560, 1500, 2500))
    pick, on = [vowels[int(r.integers(0, 6))] for _ in at], [a + d / 2 for a, d in at]
    f1, f2, f3 = (ss.sosfiltfilt(_bq("lp", 11, 0.6, 0), np.interp(t, on, [v[j] for v in pick])) for j in range(3))
    tune = ss.sosfiltfilt(_bq("lp", 7, 0.6, 0), np.interp(t, on, [1.14 - 0.24 * a / sec + r.uniform(-.09, .11) for a in on]))
    e = sum(np.where((t >= a) & (t < a + d), np.sin(np.pi * np.clip((t - a) / d, 0, 1) ** 0.55) ** 0.8, 0) * r.uniform(0.6, 1) for a, d in at)
    x = lp(saw(pitch * tune, n), 1500) * e
    hiss = 0.10 * hp(lp(r.standard_normal(n), 5000), 1500) * sum(np.exp(-((t - a) / 0.018) ** 2) for i, (a, d) in enumerate(at) if i % 3 != 1)
    y = sweep(x, f1, "bp", 5) + 0.8 * sweep(x, f2, "bp", 8) + 0.4 * sweep(x, f3, "bp", 9) + hiss
    return fade(y / np.max(np.abs(y)), 0.01, 0.08) * 0.6


# a lie detector
def tock(low=False, seed=0):
    """The clock of an interview room: the click of the pallet, then the wood behind it."""
    t, s = tt(0.14), 0.80 if low else 1.0
    y = sum(a * np.sin(TAU * f * s * t + i) * np.exp(-t * d) for i, (f, a, d) in enumerate(((1480, .8, 190), (2260, .4, 330), (3300, .10, 420), (720, .7, 95), (318, .5, 60))))
    y[:60] += 0.3 * lp(noise(0.002, seed), 5000)[:60] * np.exp(-np.arange(60) / 14)
    return fade(y, 0.0003, 0.03) * 0.4


def pen(v, seed=0, lo=500, hi=2600):
    """The sound of a line being drawn. v: how fast the pen moves at each moment, 0 to 1. The faster, the louder and the brighter."""
    r = np.random.default_rng(seed)
    x = r.standard_normal(len(v)) * (1 + 0.5 * r.standard_normal(len(v)) ** 2)                             # paper has a grain
    return around(x, lambda z: hp(sweep(z, np.tile(lo + (hi - lo) * v, 2), "bp", 0.9), 300)) * v ** 1.3


def held(notes, n, pull, cut, seed=0, voices=3, spread=5.0):
    """A cluster that sounds for a whole loop. pull: how many cents each note leans at each moment, cut: the filter, one value per sample."""
    r, y = np.random.default_rng(seed), np.zeros((n, 2))
    for note, c in zip(notes, pull):
        for v in range(voices):
            f = hz(note) * 2 ** ((c + spread * (v - (voices - 1) / 2) * 2 / max(1, voices - 1)) / 1200)
            f = f * np.round(f.sum() / SR) / (f.sum() / SR)                       # a whole number of turns, or it would click where the loop closes
            s, p = saw(f, n, r.uniform()), r.uniform(-0.75, 0.75)
            y += np.stack([s * np.sqrt((1 - p) / 2), s * np.sqrt((1 + p) / 2)], axis=1)
    y /= np.sqrt(len(notes) * voices)
    return around(y, lambda z: lp(sweep(z, np.tile(cut, 2), q=0.8), 3200)) * 0.5


def riser(n, seed=0, lo=36.7, voices=7, width=1.25):
    """A string glissando that climbs an octave per loop and never arrives: every voice hands over to the one above."""
    t = np.arange(n) / n
    y, ph = np.zeros((n, 2)), 0.0
    r = np.random.default_rng(seed)
    for k in range(voices):
        f = lo * 2 ** (k + t)
        a = np.exp(-((np.log2(f / 260) / width) ** 2))
        for d, p in ((0.996, -0.7), (1.004, 0.7)):
            c = np.cumsum(f * d) / SR
            q = (r.uniform() if k == 0 else 0)
            s = np.zeros(n)
            for h in range(1, 9):
                s += np.sin(TAU * h * (c + q)) / h * (f * h < 9000)
            y[:, 0] += s * a * np.sqrt((1 - p) / 2)
            y[:, 1] += s * a * np.sqrt((1 + p) / 2)
    # the octave hand-over is exact in pitch and level; a short fold hides the phase
    return y / voices


def seam(y, xf):
    """Fold a buffer that is xf samples too long into a loop."""
    n = len(y) - xf
    k = np.linspace(0, np.pi / 2, xf)[:, None]
    o = y[:n].copy()
    o[:xf] = y[:xf] * np.sin(k) + y[n:n + xf] * np.cos(k)
    return o


# ---- cutting a loop from a recording -------------------------------------------------------
def cut(x, bpm, first, bars, n, t0=0.0, xf=0.25, mode="fold", semi=0.0, lead=None):
    """Bars `first` .. `first + bars` of x as exactly n samples.

    fold: what follows the last bar is cross-faded into the first bar, at the level their likeness calls for.
    ring: the piece ends there, so its ring-out is simply laid under the first bar.
    borrow: the piece ends on a closing chord that must not be heard, so the loop opens with the start of bar `lead`, which
            still has the ring of the bar before it, and slides from there into the first bar.
    """
    r = 2 ** (semi / 12)
    L = bars * 240 / bpm * SR                                  # the loop, in samples of the recording
    a = (t0 + first * 240 / bpm) * SR
    rate = L / n                                              # includes the pitch change, if n was made for it
    extra = int((xf if mode == "fold" else min(3.2, (len(x) - a - L) / SR - 0.02)) * SR / r)
    pos = a + np.arange(n + extra) * rate
    y = resample_at(np.concatenate([np.zeros((8, 2)), x, np.zeros((int(SR * 4), 2))]), pos + 8)
    o, k = y[:n].copy(), np.linspace(0, 1, extra)[:, None]
    if mode == "ring":
        o[:110] *= (0.5 - 0.5 * np.cos(np.pi * np.arange(110) / 110))[:, None]          # recordings may begin in the middle of a hit
        o[:extra] += y[n:] * (0.5 + 0.5 * np.cos(np.pi * k))
        return o, 0.0
    if mode == "borrow":
        e = int(0.006 * SR)
        p2 = (t0 + lead * 240 / bpm) * SR + np.arange(-e, extra) * rate
        z = resample_at(np.concatenate([np.zeros((8, 2)), x, np.zeros((SR, 2))]), p2 + 8)
        w = np.linspace(0, 1, e)[:, None]
        o[n - e:] = o[n - e:] * (1 - w) + z[:e] * w
        y = np.concatenate([y[:n], z[e:]])
    A, B = y[:extra], y[n:n + extra]
    c = float(np.sum(A * B) / (np.sqrt(np.sum(A ** 2) * np.sum(B ** 2)) + 1e-12))
    s = 0.5 - 0.5 * np.cos(np.pi * k)
    o[:extra] = (A * s + B * (1 - s)) / np.sqrt(s ** 2 + (1 - s) ** 2 + 2 * max(c, 0) * s * (1 - s))
    return o, c


# ---- finishing ---------------------------------------------------------------------------
# What a dark but complete mix looks like, in dB per third of an octave.
def _goal(f):
    d = -3.6 * np.log2(np.maximum(f, 60) / 100)
    d = d - 9 * np.maximum(0, np.log2(46 / np.maximum(f, 8))) - 2.5 * np.maximum(0, np.log2(f / 7000))
    return d


def balance(x, amount=0.6, top=6.0, cap=7.0):
    """A smooth equaliser that leans a track toward the common balance, so all of them sound like one record."""
    m = x.mean(axis=1) if x.ndim > 1 else x
    f, p = ss.welch(m, SR, nperseg=8192)
    c = np.exp(np.arange(np.log(28), np.log(15500), np.log(2) / 3))
    lv = np.array([10 * np.log10(np.mean(p[(f >= q / 1.122) & (f < q * 1.122)] * q) + 1e-14) if ((f >= q / 1.122) & (f < q * 1.122)).any() else np.nan for q in c])
    lv = np.interp(np.log(c), np.log(c)[~np.isnan(lv)], lv[~np.isnan(lv)])
    d = _goal(c) - lv
    w = 10 ** (lv / 20)
    d = d - np.sum(d * w) / np.sum(w)                         # where the energy is, nothing changes
    d = np.convolve(np.pad(d, 2, "edge"), np.ones(5) / 5, "valid")
    d = np.clip(d * amount, -cap, top)
    d = np.minimum(d, np.interp(np.log(c), np.log([30, 45, 70, 7000, 10000]), [0, 1.5, top, top, 3.0]))          # nothing is gained by raising rumble or codec dust
    g = np.interp(np.log(np.maximum(np.fft.rfftfreq(4096, 1 / SR), 1)), np.log(c), d)
    h = np.fft.irfft(10 ** (g / 20))
    h = np.roll(h, 2048)[:4096] * np.hanning(4096)
    return h, " ".join(f"{int(q)}:{v:+.1f}" for q, v in zip(c[::3], d[::3]))


def ring_filter(y, h):
    """Filter a loop with an impulse response, all the way round."""
    n = len(y)
    H = np.fft.rfft(np.concatenate([h, np.zeros(max(0, n - len(h)))]) if len(h) <= n else h[:n], n)
    H *= np.exp(2j * np.pi * np.fft.rfftfreq(n) * (len(h) // 2))
    return np.fft.irfft(np.fft.rfft(y, axis=0) * H[:, None], n, axis=0)


def squeeze(y, thr, ratio, att=0.02, rel=0.25, side=None):
    """Compression driven by loudness, not peaks."""
    k = np.sqrt(np.mean(kweight(y if side is None else side) ** 2, axis=1) + 1e-12)
    c = np.exp(-1 / (0.03 * SR))
    lv = 10 * np.log10(ss.lfilter([1 - c], [1, -c], k ** 2) + 1e-12)
    want = -np.maximum(0, lv - thr) * (1 - 1 / ratio)
    return y * gain(_smooth(want, att, rel))[:, None]


@njit(cache=True)
def _smooth(w, a, r):
    ca, cr = np.exp(-1 / (a * 44100)), np.exp(-1 / (r * 44100))
    o = np.empty(len(w))
    s = w[0]
    for i in range(len(w)):
        c = ca if w[i] < s else cr
        s = c * s + (1 - c) * w[i]
        o[i] = s
    return o


def limit(y, ceil=-1.8, ms=2.5):
    """Look-ahead limiter on true peaks (seen at twice the sample rate)."""
    up = np.max(np.abs(ss.resample_poly(y, 2, 1, axis=0)), axis=1)
    pk = up[:len(up) // 2 * 2].reshape(-1, 2).max(axis=1)
    pk = np.concatenate([pk, np.full(max(0, len(y) - len(pk)), pk[-1])])[:len(y)]
    need = np.minimum(1, gain(ceil) / np.maximum(pk, 1e-9))
    w = int(ms / 1000 * SR) | 1
    from scipy.ndimage import minimum_filter1d
    g = minimum_filter1d(need, w * 2 + 1)
    g = np.minimum(g, _release(g, np.exp(-1 / (0.09 * SR))))
    h = np.hanning(w * 2 + 1)
    g = np.convolve(np.pad(g, w, "edge"), h / h.sum(), "valid")
    return y * g[:, None]


@njit(cache=True)
def _release(g, c):
    o = np.empty(len(g))
    s = 1.0
    for i in range(len(g)):
        s = g[i] if g[i] < s else 1 - (1 - s) * c if (1 - (1 - s) * c) < g[i] else g[i]
        o[i] = s
    return o


def master(y, loop, target=-17.0, press=2.0, warm=1.25, lift=0.0, ceil=-1.8):
    """Glue, warmth, loudness, peaks. A loop gets a run-up of its own last seconds, so everything has settled at bar one.
    lift: dB more above the bass, for the dark tracks that would sink on a phone's speaker."""
    n, e = len(y), min(len(y), 3 * SR) if loop else 0
    z = np.concatenate([y[n - e:], y, y[:e // 3]]) if loop else y
    z = hp(z, 30)
    if lift:
        z = eq(z, "hs", 650, 0.6, lift)
    z = z * gain(-17 - lufs(z[e:e + n]))
    if press > 1:
        z = squeeze(z, -19, press)
    z = drive(z, warm)
    for _ in range(2):                                        # loudness and limiting pull on each other: settle them
        z = z * gain(target - lufs(z[e:e + n]))
        if np.max(np.abs(z)) > gain(ceil - 0.6):
            z = limit(z, ceil)
    return z[e:e + n]
