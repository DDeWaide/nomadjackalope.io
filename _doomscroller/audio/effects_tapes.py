"""The effects of the lost tapes (episodes 7 to 9): ice, tape, paper, flaps, and a crowd of himself.

The rules are those of effects.py, and its recipes() adds this table to its own. Nothing new was recorded: these are pieces of
the recordings that were there, cut finer, and a few small machines at the top that throw, stretch and tear them.
"""
import json
import pathlib
import numpy as np
from dsp import *
from effects import bit, head, raw
from rooms import band, drop_in, ring, turn


# ---- small machines -----------------------------------------------------------------------------
def scatter(sec, rate, make, seed, wrap=False):
    """Many small sounds thrown over some seconds. rate(k) is how many a second at k = 0..1, make(k, r) gives one of them and
    its level in dB. wrap: for a loop, what rings past the end comes back in at the start."""
    r, at, parts = np.random.default_rng(seed), 0.0, []
    while True:
        at += r.exponential(1 / rate(at / sec))
        if at >= sec:
            break
        parts.append((*make(at / sec, r), at))
    if not wrap:
        return mix(parts)
    y = np.zeros(int(round(sec * SR)))
    for x, g, t in parts:
        drop_in(y, x, t, gain(g))
    return y


def cloud(x, sec, grain, seed):
    """A steady texture made of overlapping pieces of a recording. It closes as a loop."""
    r, n, g = np.random.default_rng(seed), int(round(sec * SR)), int(grain * SR)
    m, w, y = 2 * int(round(n / g)), np.sin(np.pi * (np.arange(g) + 0.5) / g), np.zeros(n)
    for i in range(m):
        a = r.integers(0, len(x) - g)
        drop_in(y, x[a:a + g] * w, i * n / m / SR)
    return y


def splinter(f, d):
    """One ringing tick of something hard: f Hz, gone in a few times d seconds."""
    t = tt(min(0.1, d * 7))
    return np.sin(TAU * f * t) * np.exp(-t / d)


def plip(f, d=48):
    """A drop falls into water."""
    t = tt(0.1)
    return fade(np.sin(phase(f * (1 + 1.3 * t / 0.09))) * np.exp(-t * d), 0.0008, 0.02)


def slips(f, seed, rough=0.5, body=0.0022, alike=0.4):
    """Stick and slip: one little jerk for every turn of f (Hz, one per sample). Tape, hinges and ice all talk like this.
    alike: how much one jerk sounds like the next, 1 for a machine."""
    r, m = np.random.default_rng(seed), int(body * 5 * SR)
    i = np.flatnonzero(np.diff(np.floor(np.cumsum(f) / SR)) > 0)
    j = np.clip(i + (r.normal(0, 0.12 * rough, len(i)) * SR / f[i]).astype(int), 0, len(f) - 1)
    y, e = np.zeros(len(f)), np.exp(-np.arange(m) / (body * SR))
    y[j] = r.uniform(1 - rough, 1, len(i))
    return alike * np.convolve(y, r.standard_normal(m) * e)[:len(f)] + (1 - alike) * np.convolve(y, e)[:len(f)] * r.standard_normal(len(f))


# ---- Aisle Nine, the till and the freezer (7) ------------------------------------------------------------
def freeze():
    # frost runs over the water, faster and finer, and sings a little, as lakes do. Then it is shut
    T, chips = 0.76, hp(raw("glass", 0.40, 0.86), 1200)
    t, s = tt(T), tt(0.2)
    run = scatter(T, lambda k: 130 + 620 * k ** 1.3, lambda k, r: (splinter(1100 * 3.8 ** (k + r.normal(0, 0.26)), r.uniform(0.0006, 0.0026)), r.uniform(-12, 0)), 4)
    def chip(k, r):
        m, i = int(r.uniform(0.012, 0.035) * SR), r.integers(0, len(chips) - 2000)
        return semis(norm(fade(chips[i:i + m], 0.0004, 0.006), -3), r.uniform(-8, -3) + 11 * k), r.uniform(-9, 0)
    tiny = scatter(T, lambda k: 40 + 90 * k, chip, 9)
    up = 0.22 + 0.78 * (np.arange(int((T + 0.2) * SR)) / (T * SR)) ** 1.2
    breath = sweep(noise(T, 5), 600 * 10 ** (t / T), "bp", 0.9) * (0.06 + 0.94 * (t / T) ** 1.4)
    parts = [(fade(drive(norm(run), 3.0) * up[:len(run)], 0.0005, 0.01), -5, 0), (norm(tiny) * up[:len(tiny)], -4, 0), (norm(fade(breath, 0.004, 0.02), -1), -12, 0)]
    for f0, f1, g, at in ((6200, 1175, -23, 0.10), (7400, 1760, -22, 0.41)):
        parts.append((fade(np.sin(phase(f1 + (f0 - f1) * np.exp(-s * 60))) * np.exp(-s * 24), 0.0008, 0.05), g, at))
    for i, (n, at) in enumerate(zip(("D6", "F6", "A6", "D7"), (0.06, 0.30, 0.49, 0.64))):
        parts.append((musicbox(n, 0.5, 0.6, seed=i) * np.exp(-tt(0.5) * 5), -19 + 1.5 * i, at))
    ring = np.exp(-tt(0.45) * 9)
    parts += [(semis(hp(bit("glass", 0.2385, 0.27, 0.0004, 0.02, -1), 1200), 3), -6, 0), (hp(bit("glass", 0.2385, 0.34, 0.0004, 0.05, -1), 700), 0, T), (semis(bit("crumble", 0.2245, 0.27, 0.0004, 0.03, -1), 5), -6, T),
              (musicbox("D7", 0.45, 1, seed=6) * ring, -9, T), (musicbox("A6", 0.45, 1, seed=7) * ring, -8, T), (boom(0.12, 300, 170, 28), -7, T)]
    return [fade(room(mix(parts), 0.7, 0.12, 0.6, tail=0.12)[:int(1.24 * SR)], 0.0004, 0.2)]


def _ice(st, ring=0.08):
    """Thick ice cracks: glass, much bigger than glass is."""
    return norm(fade(drive(semis(hp(norm(raw("glass", 0.2385, 0.34)), 250), st), 1.5), 0.0004, ring), -2)


def _drops(sec, rate, seed):
    return scatter(sec, rate, lambda k, r: (plip(hz(("D5", "F5", "A5", "D6")[r.integers(0, 4)]) * r.uniform(0.97, 1.03)), r.uniform(-12, 0)), seed)


def drip():
    # one drop, into the water it came from. The room is large, cold and empty
    return [fade(room(mix([(plip(hz(n), 40), 0, 0), (plip(hz(n) * 1.62, 70), -13, 0.052), (splinter(3400, 0.0008), -20, 0)]), 1.5, 0.30, 0.35, 3, tail=0.32), 0.0004, 0.2) for n in ("A5", "F5", "D5")]


def thaw():
    # the last second and a half of the ice: it ticks, it drips, it will not hold
    cracks = [(_ice(s, 0.05), g, at) for s, g, at in ((-4, -4, 0.0), (1, -13, 0.09), (-7, -7, 0.36), (3, -12, 0.60), (-3, -5, 0.80), (2, -11, 0.98), (-8, -3, 1.13), (0, -8, 1.24), (-5, -4, 1.33))]
    return [fade(room(mix(cracks + [(_drops(1.35, lambda k: 5 + 17 * k, 7), -6, 0.10)]), 0.8, 0.14, 0.4, tail=0.1), 0.0004, 0.1)]


def melt():
    # it lets go: a crack right through, it sits down in its own water, and drips
    t = tt(0.6)
    wet = sweep(noise(0.6, 8), 4200 * np.exp(-t * 10) + 220, "lp", 0.9) * np.minimum(1, t / 0.010) * np.exp(-t * 8)
    blub = scatter(0.36, lambda k: 70 - 45 * k, lambda k, r: (plip(r.uniform(230, 680), 30), r.uniform(-9, 0) - 6 * k), 9)
    parts = [(_ice(-12), 0, 0), (_ice(-6), -6, 0.045), (_ice(-9), -5, 0.10), (boom(0.35, 120, 52, 11), -6, 0.10), (norm(fade(hp(wet, 100), 0.004, 0.2), -1), 0, 0.10), (norm(blub, -1), -4, 0.13), (_drops(1.0, lambda k: 20 - 14 * k, 7), -11, 0.34), (_ice(-3, 0.05), -17, 0.52)]
    return [fade(room(mix(parts), 0.8, 0.14, 0.4, tail=0.1), 0.0004, 0.25)]


def zap():
    # the cable in the puddle: a spark that strikes again at every half wave, and the water boils round it
    out = []
    for s, seed in ((0, 3), (-2, 8), (1.6, 14)):
        r, t = np.random.default_rng(seed), tt(0.46)
        y = np.zeros(len(t))
        for i in range(int(0.44 * 110)):                                    # 110 a second: an A
            m, a = int(r.uniform(0.0015, 0.006) * SR), int(i / 110 * SR)
            if r.random() > 0.2:
                y[a:a + m] += (r.standard_normal(m) * np.exp(-np.arange(m) / (m / 4)) * r.uniform(0.3, 1))[:len(y) - a]
        y = eq(lp(hp(y, 700), 7000), "pk", 2300, 0.8, 4) * np.exp(-t * 3.6) * (0.25 + 0.75 * (np.sin(TAU * 11 * t + seed) > -0.35))
        buzz = lp(hp(saw(110.0, len(t), 0.2) + 0.7 * saw(220.6, len(t), 0.5), 160), 1700) * np.exp(-t * 6)
        boil = scatter(0.3, lambda k: 70 - 50 * k, lambda k, r: (plip(r.uniform(300, 900), 42), r.uniform(-9, 0) - 9 * k), seed + 1)
        x = norm(fade(head(hp(raw("vent_arc", 0.235, 0.62), 180)), 0.0005, 0.16), -1)
        out.append(fade(mix([(semis(x, s), 0, 0), (norm(fade(y, 0.0005, 0.08), -1), -2, 0), (fade(drive(buzz, 1.5), 0.001, 0.1), -15, 0), (norm(boil, -1), -8, 0.015), (boom(0.25, 140, 60, 15), -10, 0)]), 0.0004, 0.06))
    return out


def thermo():
    # the dial: four heavy teeth and the stop. Behind the panel a relay pulls in
    tooth, k = hp(raw("type2", 1.4485, 1.52), 160), raw("select", 0.2985, 0.40)
    t = tt(0.22)
    coil = sum(a * np.sin(TAU * 110 * n * t) for n, a in ((1, 1), (2, .7), (3, .5), (5, .3), (7, .2))) * np.exp(-t * 15)
    parts = []
    for i in range(4):
        parts += [(semis(norm(fade(drive(norm(tooth), 2.5), 0.0004, 0.03), -2), -6 + i * 0.8), -3 + i * 0.7, 0.040 * i), (boom(0.05, 260 + 14 * i, 150, 60), -11 + i * 0.7, 0.040 * i)]
    parts += [(semis(norm(fade(drive(norm(k), 1.6), 0.0005, 0.06), -1), -6), 0, 0.17), (boom(0.18, 135, 66, 16), -8, 0.17), (semis(norm(fade(k, 0.0005, 0.02), -1), 3), -7, 0.172), (semis(bit("back", 0.0, 0.14), 3), -2, 0.31), (semis(bit("type2", 0.8945, 0.93), -2), -5, 0.31), (fade(coil, 0.002, 0.05), -21, 0.312)]
    return [mix(parts)]


def beep():
    # the till, on the fifth of the key
    t = tt(0.10)
    y = np.sin(TAU * hz("A6") * t) + 0.14 * np.sin(TAU * 2 * hz("A6") * t) + 0.08 * np.sin(TAU * 3 * hz("A6") * t)
    return [fade(room(mix([(fade(y, 0.0015, 0.010), -3, 0), (semis(bit("back", 0.0, 0.05), 5), -13, 0)]), 0.4, 0.06, tail=0.1), 0.0004, 0.08)]


def void():
    # no, a semitone down. And the slip that says so
    t, p = tt(0.25), tt(0.15)
    f = np.where(t < 0.10, hz("F3"), hz("E3"))
    e = np.where(t < 0.10, np.minimum(1, t / 0.003) * np.clip((0.10 - t) / 0.012, 0, 1), np.minimum(1, np.maximum(0, t - 0.10) / 0.004) * np.exp(-np.maximum(0, t - 0.10) * 10))
    no = lp(saw(f, len(t), 0.2) + 0.7 * np.sign(np.sin(phase(f / 2))), 880, 2) * e
    feed = lp(slips(np.full(len(p), 88.0), 4, 0.4, 0.0030, 0.9), 5200)
    slip = norm(fade(hp(raw("page", 1.235, 1.40), 350), 0.001, 0.08), -2)
    return [mix([(norm(fade(hp(drive(no, 1.5), 90), 0.001, 0.03), -1), 0, 0), (norm(fade(hp(feed, 700), 0.004, 0.008), -1), -9, 0.20), (slip, -2, 0.345)])]


def _seal(sec, seed=3):
    """Rubber on steel."""
    return norm(lp(hp(noise(sec, seed), 180), 760, 2) * np.exp(-tt(sec) * 32), -1)


def lid():
    # forty kilos of lid on a rubber seal, and everything in the wire baskets jumps
    t = tt(0.85)
    x = lp(raw("slam", 0.0, 0.85), 2600)[:len(t)] * np.exp(-t * 3.2)
    body = norm(fade(drive(semis(x, -1), 1.8), 0.0005, 0.3), -1)
    wires = [hp(raw("tin", 0.10, 0.25), 800), hp(raw("step_metal", 2.37, 2.52), 600), hp(raw("step_metal", 1.842, 1.97), 600)]
    def wire(k, r):
        return semis(norm(fade(wires[r.integers(0, 3)], 0.0005, 0.06), -3), r.uniform(-2, 6)), r.uniform(-7, 0) - 15 * k
    rattle = scatter(0.72, lambda k: 58 * np.exp(-2.4 * k), wire, 5)
    second = semis(body[:int(0.22 * SR)], 3)
    return [mix([(body, 0, 0), (boom(0.6, 92, 38, 7), -5, 0), (_seal(0.12), -5, 0.004), (fade(second, 0.0005, 0.1), -9, 0.125), (_seal(0.12), -13, 0.127), (drive(norm(rattle), 2.5), -4, 0.022)])]


def lid_up():
    # the seal lets go with a smack, it takes a breath, and the hinge complains
    t, b = tt(0.10), tt(0.42)
    suck = sweep(noise(0.42, 5), 500 + 1500 * np.exp(-b * 6), "bp", 0.8) * np.minimum(1, b / 0.03) * np.exp(-b * 7)
    hinge = norm(fade(semis(hp(raw("creak", 0.62, 1.10), 200), -5), 0.05, 0.12), -1)
    pop = fade(drive(np.sin(phase(95 + 1100 * t)) * np.exp(-t * 34), 2.0), 0.001, 0.02)
    return [mix([(_seal(0.10, 6), 0, 0), (pop, -2, 0), (semis(bit("back", 0.0, 0.10), -4), -5, 0), (norm(suck, -1), -9, 0.01), (hinge, -3, 0.05)])]


def letgo():
    # up on the ceiling an icicle creaks, and lets go
    T = 0.17
    t = tt(T)
    c = slips(60 * 3.4 ** (t / T), 4, 0.6, alike=0.7)
    c = (eq(c, "bp", 1250, 3) + 0.6 * eq(c, "bp", 2500, 4) + 0.3 * eq(c, "bp", 680, 3)) * (0.4 + 0.6 * t / T)
    return [mix([(norm(fade(c, 0.002, 0.006), -1), -5, 0), (_ice(5, 0.04), -2, T)])]


def icicle():
    # glass on concrete, and the pieces that run
    g, chips = norm(fade(hp(raw("glass", 0.2385, 0.98), 260), 0.0004, 0.25), -1), hp(raw("glass", 0.40, 0.86), 1200)
    def piece(k, r):
        m, i = int(r.uniform(0.015, 0.045) * SR), r.integers(0, len(chips) - 2200)
        return semis(norm(fade(chips[i:i + m], 0.0004, 0.01), -3), r.uniform(-7, 3)), r.uniform(-8, 0) - 12 * k
    out = []
    for s, seed in ((1.5, 3), (-0.7, 4), (3.2, 6)):
        run = scatter(0.5, lambda k: 55 * np.exp(-2.2 * k), piece, seed)
        out.append(mix([(semis(g, s), 0, 0), (semis(g[:int(0.4 * SR)], s - 6), -7, 0.010), (semis(bit("step_concrete", 2.4515, 2.55, 0.0004, 0.05, -1), s - 4), -5, 0), (boom(0.2, 150, 70, 15), -12, 0), (norm(run, -1), -13, 0.06)]))
    return out


# ---- cameras, the polygraph and the last screen (8) ------------------------------------------------------
def servo_cam():
    """The little motor under a camera, out of the recording of a bigger one, with a gear on D and A."""
    n = int(1.5 * SR)
    y = norm(cloud(semis(hp(raw("servo", 0.17, 0.88), 200), 2.64), 1.5, 0.30, 3), -4)
    w = 0.8 * turn(n, 3) + 0.4 * turn(n, 7, 1)                              # a slightly bent shaft
    c = TAU * np.arange(n) / n
    gear = np.sin(880 * c + w) + 0.5 * np.sin(1320 * c + 1.5 * w + 1) + 0.25 * np.sin(2640 * c + 3 * w)
    return [y + gain(-19) * gear * (0.75 + 0.25 * turn(n, 33))]


def tape():
    # off the roll and onto the glass
    T, slap, palm, out = 0.055, norm(fade(hp(raw("page", 1.250, 1.36), 260), 0.001, 0.05), -1), bit("hit", 0.3265, 0.39, 0.0004, 0.04, -1), []
    t = tt(T)
    for s, seed in ((0, 2), (-1.4, 6)):
        y = slips(230 * 2.4 ** (t / T), seed, 0.7, 0.0014)
        y = eq(y, "bp", 1900, 1.4) + 0.9 * eq(y, "bp", 3600, 1.6) + 0.3 * eq(y, "bp", 7000, 1.2)
        rip = semis(hp(raw("tear", 0.25, 0.40), 500), 4 + s)[:len(t)]
        out.append(mix([(norm(fade(y, 0.0008, 0.004), -1), -3, 0), (norm(fade(rip, 0.0008, 0.008), -1), -6, 0), (semis(palm, s), 0, T), (semis(slap, s), -5, T), (boom(0.12, 230, 110, 24), -9, T)]))
    return out


def peel():
    # one corner lets go, then the rest, and it hangs there
    T = 0.93
    t = tt(T)
    y = slips(24 * 4.2 ** (t / T) * (1 + 0.3 * np.sin(TAU * 3.1 * t + 1)), 5, 0.8, 0.0020, 0.3)
    y = eq(y, "bp", 1500, 1.2) + 0.7 * eq(y, "bp", 3100, 1.4) + 0.2 * eq(y, "bp", 6200, 1.2)
    skin = np.resize(cloud(hp(raw("tear", 0.25, 0.40), 600), 0.5, 0.05, 4), len(t))
    flick = norm(fade(hp(raw("page", 1.250, 1.33), 500), 0.001, 0.04), -1)
    return [mix([(norm(fade(drive(norm(y), 1.6) * (0.4 + 0.6 * t / T), 0.004, 0.01), -1), 0, 0), (norm(fade(skin * (t / T) ** 2, 0.01, 0.02), -1), -12, 0), (semis(flick, 4), -3, T)])]


def seen():
    # it has him: a low stab through a small speaker, and once more, quieter, a semitone too high
    t = tt(0.80)
    up = np.where(t < 0.20, 1.0, 2 ** (1 / 12))
    y = sum(a * saw(hz(n) * d * up, len(t), p) for n, d, a, p in (("D2", 1, .7, .1), ("D3", 1.004, 1, .4), ("D3", .996, 1, .8), ("A3", 1, .9, .6)))
    def hit(at, d):
        return np.where(t >= at, np.minimum(1, (t - at) / 0.005) * np.exp(-np.maximum(0, t - at) * d), 0)
    y = sweep(hp(y, 90), 300 + 2300 * hit(0, 10) + 1500 * hit(0.20, 9), q=1.0) * (np.where(t < 0.185, 1, np.exp(-(t - 0.185) * 60)) * hit(0, 9) + 0.62 * hit(0.20, 7))
    return [fade(room(mix([(norm(fade(drive(y * 0.5, 1.8), 0.002, 0.2), -1), 0, 0), (boom(0.35, 100, 50, 10), -8, 0), (semis(bit("select", 0.295, 0.42), -3), -7, 0)]), 0.7, 0.14, 0.35, tail=0.05), 0.0004, 0.12)]


def pen():
    """Three pens on running paper. They never quite stop."""
    n = int(2.0 * SR)
    scratch = lp(hp(np.concatenate([raw("scribble", a, b) for a, b in ((0.42, 0.52), (0.66, 0.80), (0.93, 1.05), (1.27, 1.37), (1.75, 1.86))]), 1500), 6500)
    y = norm(cloud(scratch, 2.0, 0.07, 6), 0) * np.maximum(0.12, 0.55 + 0.30 * turn(n, 7) + 0.25 * turn(n, 11, 2)) ** 1.3
    y = y + 0.055 * ring(n, 21, band(1700, 5200, -0.6)) * np.maximum(0.1, 0.5 + 0.5 * turn(n, 9, 1)) + 0.035 * ring(n, 23, band(260, 900, -0.5)) * (1 + 0.5 * turn(n, 8))
    k = lp(hp(raw("tick", 0.436, 0.50), 300), 2600)
    for i in range(16):                                                    # the paper is fed by a small toothed wheel
        drop_in(y, norm(fade(k, 0.0005, 0.03), -3), i / 8 + 0.03, 0.16 if i % 2 else 0.24)
    return [y]


def pen_jump():
    strokes = [hp(raw("scribble", a, b), 900) for a, b in ((0.42, 0.52), (0.55, 0.63), (0.82, 0.89), (0.93, 1.05), (1.10, 1.20))]
    knock, out = bit("type2", 0.8945, 0.95, 0.0004, 0.03, -1), []
    for f, seed, m in ((3000, 1, 5), (2600, 2, 4), (3400, 3, 6)):
        r, parts, at = np.random.default_rng(seed), [], 0.0
        for i in range(m):                                                 # up, down, up, shorter every time
            d = 0.032 + 0.008 * i + r.uniform(0, 0.006)
            t = tt(d)
            z = sweep(noise(d, seed * 10 + i), f * (1.2 if i % 2 else 0.8) * (1 + 0.5 * np.sin(np.pi * t / d)), "bp", 1.2) * np.sin(np.pi * t / d) ** 0.7
            q = semis(strokes[(seed + i) % 5], 5 + (3 if i % 2 else 0))[:len(t)]
            parts += [(norm(z, -1), -4 - 2.0 * i, at), (norm(fade(q, 0.002, 0.004), -1), -2 - 2.0 * i, at)]
            at += d * 0.93
        parts += [(semis(knock, -5), -3, 0.02), (splinter(hz("A4"), 0.016), -19, 0.020)]
        out.append(fade(mix(parts), 0.0005, 0.02))
    return out


def breath():
    """He is in bed after all, and breathes. Meant to be played at 0.42 for in and 0.33 for out, so here everything is that much
    faster and higher."""
    k, sec = 1 / 0.375, 1.75
    t = tt(sec) / sec
    y = eq(noise(sec, 41), "bp", 640, 1.0) + 0.55 * eq(noise(sec, 42), "bp", 1700, 1.3) + 0.25 * eq(noise(sec, 43), "bp", 300, 1.2)
    y = lp(y, 3000) * np.sin(np.pi * t ** 0.8) ** 1.6 * (1 + 0.35 * np.sin(phase(np.full(len(t), 23.0))) * np.sin(np.pi * t) ** 4)
    return [fade(speed(y, k), 0.004, 0.02)]


def leader():
    """Not a sound. The sheet opens with its quietest clip, and this one is nothing for a moment: so the click before it stays the
    loudest thing in the first 0.4 s. The engine looks for it there, to learn how much silence a decoder has put in front."""
    return [np.concatenate([np.zeros(int(0.11 * SR)), 0.1 * np.hanning(int(0.01 * SR))])]


# ---- the airport (9) -------------------------------------------------------------------------------------
def chime():
    # the motif, as every airport would play it
    y = mix([((vibes(n, s, 0.05) + 0.22 * musicbox(n, s, 0.25, 0.3, i)) * np.exp(-tt(s) * d), g, 0.37 * b) for i, (n, b, g, s, d) in enumerate((("D5", 0, -1, 0.8, 5.5), ("F5", 1, -1, 0.5, 9), ("E5", 1.5, -2, 0.7, 6), ("A5", 2.5, 0, 1.5, 0.8)))])
    y = eq(lp(hp(y, 330), 4600), "pk", 1500, 0.9, 3)                         # a speaker in a high ceiling
    return [fade(room(fade(y, 0.002, 0.3), 1.9, 0.22, 0.3, 2, tail=0.05), 0.0004, 0.4)]


def crowd():
    """Everybody in it is him: his own lines from the opening crawls, sixteen at a time, no two alike, and all those slippers."""
    n, r, here = int(4.0 * SR), np.random.default_rng(16), pathlib.Path(__file__).resolve().parent
    sheets, talk = json.loads((here / "voice.json").read_text()), []
    for k in ("ep1", "ep2", "ep3", "ep4", "ep5", "ep6"):
        x = load(here / "out" / sheets[k]["f"], 1)
        talk += [x[int((a + 0.1) * SR):int((a + d - 0.1) * SR)] for a, d in (sheets[k]["lines"][f"crawl{i}"][:2] for i in range(3))]
    y = np.zeros(n)
    for v in range(16):
        at, g, dark = r.uniform(0, 4), r.uniform(-7, 0), r.uniform(900, 2300)
        end = at + 4.0
        while at < end - 0.2:
            src, d = talk[r.integers(0, len(talk))], r.uniform(0.35, 1.0)
            i = r.integers(0, max(1, len(src) - int(d * SR)))
            drop_in(y, lp(fade(semis(src[i:i + int(d * SR)], r.uniform(-1.6, -0.4)), 0.05, 0.08), dark), at, gain(g))
            at += d * r.uniform(0.8, 1.25)
    y = eq(hp(np.concatenate([y, y]), 130), "pk", 900, 0.7, 4)[n:]                  # filters settle in the first copy, the second is kept
    y = y / (np.std(y) + 1e-9)
    soles = [lp(hp(raw(s, a, b), 140), 3200) for s, a, b in (("step_tile", 0.965, 1.05), ("step_tile", 2.396, 2.50), ("step_concrete", 1.082, 1.20), ("step_concrete", 1.596, 1.72), ("step_concrete", 2.04, 2.15))]
    def step(k, r):
        return semis(norm(fade(soles[r.integers(0, 5)], 0.001, 0.04), 0), r.uniform(-4, 1)), r.uniform(-14, 0)
    def drag(k, r):
        d = r.uniform(0.09, 0.19)
        return eq(noise(d, int(r.integers(1, 9999))), "bp", r.uniform(900, 2400), 0.9) * np.sin(np.pi * tt(d) / d) ** 2, r.uniform(-12, 0)
    y = y + 3.2 * scatter(4.0, lambda k: 13, step, 5, True) + 0.55 * scatter(4.0, lambda k: 9, drag, 6, True)
    return [room(np.concatenate([y, y]), 1.3, 0.35, 0.25, tail=0)[n:]]


def radar():
    # the sweep passes something. An F, so that a little faster is a G and slower is the D below
    t = tt(0.7)
    p = np.sin(TAU * hz("F6") * t + 0.45 * np.exp(-t * 30) * np.sin(TAU * hz("F6") * 2 * t)) * np.exp(-t * 11)
    p = fade(p, 0.005, 0.1)
    s = sweep(noise(0.7, 7), 900 + 1500 * np.exp(-t * 5), "bp", 1.6) * np.minimum(1, t / 0.05) * np.exp(-t * 6)
    return [fade(room(mix([(p, 0, 0), (p, -12, 0.15), (p, -22, 0.30), (norm(s, -1), -22, 0)]), 1.2, 0.20, 0.3, tail=0.05), 0.0004, 0.25)]


def flap():
    """One leaf of a departure board: it lets go, falls, and claps down on the last one."""
    a, b, c, out = hp(raw("shutter", 0.055, 0.085), 900), hp(raw("type2", 0.8945, 0.93), 700), hp(raw("shutter", 0.116, 0.146), 600), []
    for i, (s, gap) in enumerate(((0, 0.022), (1.5, 0.019), (-1.4, 0.025), (2.6, 0.017), (-2.4, 0.023))):
        clap = mix([(norm(fade(b, 0.0003, 0.02), -1), 0, 0), (norm(fade(c, 0.0003, 0.015), -1), -4, 0), (splinter(1320 + 60 * i, 0.004), -10, 0.0005)])
        out.append(mix([(semis(norm(fade(a, 0.0005, 0.012), -1), s + 2), -9, 0), (semis(clap, s - 1), 0, gap)]))
    return out


def flap_all():
    # the whole board, from one end to the other: it comes, it is here, it is gone
    f, t = flap(), tt(1.5)
    def leaf(k, r):
        return semis(f[r.integers(0, 5)], r.uniform(-3, 3) - 1.5 + 3.5 * k), r.uniform(-13, 0) - 9 * (2 * k - 0.9) ** 2
    wave = scatter(1.42, lambda k: 34 + 210 * np.sin(np.pi * min(1, 0.05 + k)) ** 1.3, leaf, 12)
    rush = sweep(noise(1.5, 6), 700 + 1900 * t / 1.5, "bp", 0.8) * np.sin(np.pi * t / 1.5) ** 1.5
    last = [(f[i], g, at) for i, g, at in ((1, -6, 1.46), (3, -8, 1.525), (0, 0, 1.62))]
    return [fade(room(mix([(drive(norm(wave), 1.6), -1, 0), (norm(rush, -1), -14, 0)] + last), 1.0, 0.13, 0.4, tail=0.15), 0.0004, 0.12)]


R = {
    "freeze": (freeze, dict(loud=-18, j=.02, dip=[.8, .6])), "thaw": (thaw, dict(loud=-20, j=.02)), "melt": (melt, dict(loud=-19, j=.02)), "zap": (zap, dict(loud=-17, j=.04)), "thermo": (thermo, dict(loud=-17, j=.02)),
    "drip": (drip, dict(loud=-22, j=.02)), "beep": (beep, dict(loud=-20, j=0, key=1, ui=1)), "void": (void, dict(loud=-18, j=.01, ui=1)),
    "lid": (lid, dict(loud=-14, j=.02, dip=[.6, .3])), "lid_up": (lid_up, dict(loud=-19, j=.02)), "letgo": (letgo, dict(loud=-24, j=.06)), "icicle": (icicle, dict(loud=-17, j=.04)),
    "servo_cam": (servo_cam, dict(loud=-28, loop=1, once=.55)), "tape": (tape, dict(loud=-18, j=.03)), "peel": (peel, dict(loud=-22, j=.03)), "seen": (seen, dict(loud=-16.5, j=0, dip=[.6, .5])),
    "pen": (pen, dict(loud=-32, loop=1, ui=1)), "pen_jump": (pen_jump, dict(loud=-19, j=.04, ui=1)), "breath": (breath, dict(loud=-20, j=.03)),
    "chime": (chime, dict(loud=-17, j=0, key=1, dip=[.75, 1.0])), "crowd": (crowd, dict(loud=-24, loop=1, once=3.0)), "radar": (radar, dict(loud=-24, j=0, ui=1)),
    "flap": (flap, dict(loud=-23, j=.05, gap=.02)), "flap_all": (flap_all, dict(loud=-17, j=.01, dip=[.7, 1.0])), "leader": (leader, dict(loud=-90, j=0)),
}
