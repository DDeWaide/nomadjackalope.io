"""Room tone: nine places, each a recorded bed plus layers made to measure.

Every added layer is periodic over exactly one loop (noise is shaped in the frequency domain, slow movements make a whole
number of turns, single events wrap round), so the only seam is in the recording, and that one is cross-faded.
"""
import numpy as np
from dsp import *

UNIT = 147                                                  # loops are whole multiples of 1/300 s: exact at 44.1 and at 48 kHz
SEC = 8.28                                                  # the recordings run 9 s: the rest is spent on the cross-fade


def ring(n, seed, shape):
    """Periodic noise. shape(f) gives the level at each frequency."""
    r = np.random.default_rng(seed)
    f = np.fft.rfftfreq(n, 1 / SR)
    z = np.exp(1j * r.uniform(0, TAU, len(f))) * shape(np.maximum(f, 1.0))
    z[0] = 0
    y = np.fft.irfft(z, n)
    return y / (np.std(y) + 1e-12)


def band(lo, hi, slope=0.0, soft=2.0):
    return lambda f: 1 / (1 + (lo / f) ** (2 * soft)) / (1 + (f / hi) ** (2 * soft)) * (f / 1000.0) ** slope


def turn(n, cycles, ph=0.0):
    """A slow sine that makes a whole number of turns in the loop."""
    return np.sin(TAU * cycles * np.arange(n) / n + ph)


def hum(n, f0, parts):
    """Mains hum at the nearest frequency that closes the loop."""
    c = round(f0 * n / SR)
    t = np.arange(n) / n
    return sum(a * np.sin(TAU * c * k * t + k * 1.7) for k, a in parts)


def drop_in(y, x, at, g=1.0):
    i = int(at * SR) % len(y)
    idx = (i + np.arange(len(x))) % len(y)
    np.add.at(y, idx, x * g)


def recorded(raw, name, n, a=0.0, xf=0.7):
    """The recording cut to n samples with its tail folded under its head."""
    x = load(raw / f"{name}.mp3", 1)
    x = np.concatenate([x[int(a * SR):], x[:int(a * SR)]])
    f = int(xf * SR)
    if len(x) < n + f:                                       # already seamless, so it may be continued with itself
        x = np.concatenate([x, x])
    k = np.linspace(0, np.pi / 2, f)
    y = x[:n].copy()
    y[:f] = x[:f] * np.sin(k) + x[n:n + f] * np.cos(k)
    return y


def drops(n, count, seed, lo, hi, ms, spread=0.5):
    """Rain on a hard surface: many tiny ringing ticks."""
    r = np.random.default_rng(seed)
    y = np.zeros(n)
    for _ in range(count):
        f, d = np.exp(r.uniform(np.log(lo), np.log(hi))), r.uniform(0.4, 1.0) * ms / 1000
        m = int(d * 5 * SR)
        t = np.arange(m) / SR
        drop_in(y, np.sin(TAU * f * t + r.uniform(0, 6)) * np.exp(-t / d) * (1 - np.exp(-t * 6000)), r.uniform(0, n / SR), np.exp(r.normal(0, spread)))
    return y / (np.std(y) + 1e-12)


def drip(f=900, seed=0):
    """One drop into standing water, in a tiled corridor."""
    t = tt(0.09)
    x = np.sin(phase(f * (1 + 1.3 * t / 0.09))) * np.exp(-t * 48)
    return room(fade(x, 0.0008, 0.01), 1.6, 0.5, 0.4, seed)


def basement(raw, n):
    y = norm(recorded(raw, "amb_basement", n), -6)
    glass = drops(n, 520, 1, 1500, 5200, 2.2, 0.8) * (1 + 0.35 * turn(n, 2) + 0.2 * turn(n, 5, 1))
    soft = ring(n, 2, band(500, 3200, -0.4)) * (1 + 0.25 * turn(n, 1, 2) + 0.15 * turn(n, 3))
    h = hum(n, 60, ((1, .5), (2, 1), (3, .45), (4, .4), (6, .3), (8, .12), (10, .08))) * (1 + 0.06 * turn(n, 7))
    y = y + 0.030 * glass + 0.022 * soft + 0.030 * h
    pipe = room(np.sin(TAU * 187 * tt(0.2)) * np.exp(-tt(0.2) * 30), 1.4, 0.5, 0.15, 3)            # the boiler, thinking
    drop_in(y, pipe, 6.1, 0.05)
    return y, dict(loud=-33, room=[0.10, 0])


def wind(raw, n):
    y = norm(recorded(raw, "amb_wind", n), -6)
    howl = sum(ring(n, s, lambda f, c=c, w=w: np.exp(-((f - c) / w) ** 2)) * np.maximum(0, 0.45 + 0.55 * turn(n, k, p)) ** 1.6
               for s, c, w, k, p in ((3, 410, 26, 1, 0.3), (4, 560, 30, 2, 2.2), (5, 735, 34, 1, 4.0), (6, 300, 30, 3, 1.2)))
    snow = ring(n, 7, band(3500, 12000, 0.2)) * np.maximum(0.12, 0.5 + 0.3 * turn(n, 2, 1) + 0.25 * turn(n, 5, 3)) ** 2
    return y + 0.075 * howl + 0.030 * snow, dict(loud=-30, room=[0.04, 0])


def lab(raw, n):
    y = norm(recorded(raw, "amb_lab", n), -8)
    tube = hum(n, 120, tuple((k, 1.0 / k ** 0.8) for k in range(1, 26)))
    tube = tube * (1 + 0.05 * ring(n, 8, band(2, 9)))
    air = ring(n, 9, band(120, 900, -0.6)) * (1 + 0.1 * turn(n, 1))
    y = y + 0.016 * hp(tube, 200) + 0.05 * air
    for at, f, g in ((1.3, 880, .10), (4.6, 1040, .07), (7.7, 820, .09)):
        drop_in(y, drip(f, 4), at, g)
    t = tt(0.16)
    drop_in(y, room(fade(np.sin(TAU * 988 * t), 0.01, 0.05), 1.8, 0.7, 0.3, 6), 5.9, 0.012)            # a machine that still has a patient
    return y, dict(loud=-34, room=[0.30, 1])


def field(raw, n):
    y = norm(recorded(raw, "amb_field", n), -6)
    r = np.random.default_rng(12)
    for f, rate, g in ((4250, 13, .020), (4720, 11, .014), (3890, 9, .012)):             # three more crickets, none of them in time
        at = r.uniform(0, 0.5)
        while at < n / SR:
            t = tt(0.055)
            chirp = np.sin(TAU * f * t) * np.sin(np.pi * t / 0.055) ** 2 * (0.6 + 0.4 * np.sign(np.sin(TAU * 62 * t)))
            for k in range(3):
                drop_in(y, chirp, at + k * 0.062, g * r.uniform(0.6, 1))
            at += 1.0 / rate * r.uniform(5.5, 8)
    corn = ring(n, 10, band(1400, 7000, -0.2)) * np.maximum(0, 0.3 + 0.5 * turn(n, 1, 1) + 0.35 * turn(n, 3, 2)) ** 2
    return y + 0.040 * corn, dict(loud=-33, room=[0.03, 0])


def moon(raw, n):
    y = norm(recorded(raw, "amb_moon", n), -8)
    air = ring(n, 11, band(450, 1700, -0.3))
    e, t = np.zeros(n), np.arange(n) / SR
    for c in (0.0, n / SR / 2):                                  # his own breath, twice a loop: in, a pause, out
        for a, d, g in ((0.35, 1.15, 0.7), (2.0, 1.75, 1.0)):
            k = ((t - c - a) % (n / SR)) / d
            e += g * np.where(k < 1, np.sin(np.pi * np.minimum(k, 1)) ** 2, 0)
    fan = hum(n, 47, ((1, 1), (2, .7), (3, .35), (5, .2)))
    return y + 0.060 * air * e + 0.030 * fan, dict(loud=-33, room=[0.0, 0])


def servers(raw, n):
    y = norm(recorded(raw, "amb_servers", n), -6)
    fans = ring(n, 13, band(260, 5200, -0.5))
    h = hum(n, 120, ((1, .8), (2, 1), (3, .4), (5, .3), (7, .25), (12, .12))) + 0.4 * hum(n, 733, ((1, 1), (2, .3))) * (1 + 0.3 * turn(n, 4))
    y = y + 0.055 * fans + 0.020 * h
    r = np.random.default_rng(14)
    for _ in range(9):                                             # discs, muttering
        at = r.uniform(0, n / SR)
        for k in range(int(r.integers(3, 9))):
            c = hp(noise(0.008, int(r.integers(1, 999))), 1800) * np.exp(-tt(0.008) * 700)
            drop_in(y, c, at + k * 0.034 + r.uniform(0, 0.012), 0.022 * r.uniform(0.4, 1))
    return y, dict(loud=-32, room=[0.20, 1])


def jungle(raw, n):
    y = norm(recorded(raw, "amb_jungle", n), -8)
    rain = ring(n, 15, band(700, 8500, -0.35)) * (1 + 0.16 * turn(n, 1) + 0.1 * turn(n, 4, 2))
    leaves = drops(n, 420, 16, 420, 1700, 5.0, 0.8)
    near = drops(n, 26, 17, 300, 800, 12.0, 0.5)
    bugs = np.sin(phase(5150 + 40 * turn(n, 6))) * (0.5 + 0.5 * np.sign(turn(n, 41 * 9))) * np.maximum(0, turn(n, 2, 1)) ** 1.5
    return y + 0.085 * rain + 0.050 * leaves + 0.020 * near + 0.006 * lp(bugs, 9000), dict(loud=-29, room=[0.05, 0])


def shaft(raw, n):
    x = recorded(raw, "amb_shaft", n)
    e = np.sqrt(ss.fftconvolve(np.concatenate([x, x, x]) ** 2, np.hanning(int(0.9 * SR)) / np.hanning(int(0.9 * SR)).sum(), "same")[n:2 * n] + 1e-9)
    x = x / (e + np.max(e) * 0.12)                                 # the recording comes and goes: hold it level
    y = norm(x, -9)
    drone = hum(n, 41, ((1, 1), (2, .8), (3, .55), (4, .3), (7, .12))) * (1 + 0.25 * turn(n, 1) + 0.1 * turn(n, 3, 2))
    air = ring(n, 18, band(90, 700, -0.8)) * (1 + 0.3 * turn(n, 2, 1))
    y = y + 0.055 * drone + 0.070 * air
    for at, st, g in ((2.2, 0, .045), (6.7, -4, .06)):                # chain and steel, far below
        t = tt(0.5)
        c = sum(a * np.sin(TAU * f * 2 ** (st / 12) * t) * np.exp(-t * d) for f, a, d in ((311, 1, 9), (742, .6, 13), (1163, .4, 18), (1890, .2, 26)))
        drop_in(y, room(fade(c, 0.002, 0.05), 2.6, 0.9, 0.12, 9), at, g)
    return y, dict(loud=-30, room=[0.34, 1])


def morning(raw, n):
    """The only room with daylight in it: a refrigerator, a window, somebody else's birds."""
    x = recorded(raw, "amb_morning", n)
    birds = hp(np.concatenate([x, x]), 1900, 2)[n:]
    y = norm(x, -8) + birds * gain(-8) / (np.max(np.abs(x)) + 1e-9) * 7
    fridge = hum(n, 100, ((1, 1), (2, .55), (3, .3), (4, .12))) * (1 + 0.05 * turn(n, 5))
    air = ring(n, 19, band(300, 2600, -0.6)) * (1 + 0.2 * turn(n, 1))
    r = np.random.default_rng(23)
    for at, f in ((1.1, 3300), (1.45, 3700), (4.7, 2900), (5.0, 3250), (5.25, 3600)):                # a few notes of a dawn chorus, far off
        t = tt(0.13)
        c = np.sin(phase(f * (1 + 0.16 * np.sin(np.pi * t / 0.13) * r.choice([-1, 1])))) * np.sin(np.pi * t / 0.13) ** 2
        drop_in(y, room(c, 1.6, 0.8, 0.4, 7), at, 0.018)
    return y + 0.020 * fridge + 0.016 * air, dict(loud=-34, room=[0.08, 0])


ALL = {"morning": morning, "basement": basement, "wind": wind, "lab": lab, "field": field, "moon": moon, "servers": servers, "jungle": jungle, "shaft": shaft}


def build(raw, out, only=()):
    n = int(SEC * SR) // UNIT * UNIT
    pad, man = int(0.25 * SR), {}
    for name, f in ALL.items():
        if only and name not in only:
            continue
        y, m = f(raw, n)
        y = np.concatenate([y, y, y])                              # filters settle in the first copy, the second is kept
        y = hp(y, 32)[n:2 * n]
        y = y * gain(-23 - lufs(np.concatenate([y, y])))
        tp = true_peak(y)
        if tp > -3:
            y = drive(y * gain(-1.5), 1.2) * gain(-1.0)
        file = out / f"amb_{name}.mp3"
        encode(file, fade(np.concatenate([y[-pad:], y, y[:pad]]), 0.004, 0.004), 64)
        lv = lufs(np.concatenate([y, y]))
        man[name] = {"f": file.name, "s": 0.25, "w": join(file, 0.25, n / SR), "d": round(n / SR, 9), "v": round(float(gain(m["loud"] - lv)), 3), "room": m["room"]}
        jump = abs(y[0] - y[-1]) / (np.percentile(np.abs(np.diff(y)), 99) + 1e-9)
        print(f"{file.name}  {n / SR:.2f} s  {lv:.1f} LUFS, played at {m['loud']}  peak {true_peak(y):.1f} dB  seam step {jump:.2f} of a normal step  {file.stat().st_size / 1024:.0f} KB")
    return man
