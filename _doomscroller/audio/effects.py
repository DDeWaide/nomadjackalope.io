"""The effects, one recipe each: recorded pieces, trimmed and layered with a few tuned synthetic parts.

Everything with a pitch belongs to D minor, the key of the score. The score's motif is a question, D F E A, that never
comes home: clues play it note by note, a fact answers it (A to D), and the ending lets it rest.

Each recipe returns a list of takes (mono arrays). R, at the end, says how each clip behaves in the game (effects_tapes.py goes on
with the sounds of episodes 7 to 9):
  loud   level of its loudest 100 ms, on the LUFS scale, when the game plays it at full volume
  j      random pitch spread, seq = takes in order instead of shuffled, ui = no room echo, gap = shortest time between two
  key    has a pitch: follows the key and the tape speed of the song that plays
  dip    [music level, seconds]: the music steps back
  loop   sounds while it is asked for; whole = always from its first beat, hold = seconds it lasts after each call,
         once = seconds it lasts when it is called only once
"""
import pathlib
import numpy as np
from dsp import *

RAW = None                                                  # folder of raw recordings, set by build_audio.py
_cache = {}


def raw(name, a=0.0, b=None):
    if name not in _cache:
        _cache[name] = load(pathlib.Path(RAW) / f"{name}.mp3", 1)
    x = _cache[name]
    return x[int(a * SR):None if b is None else int(b * SR)].copy()


def bit(name, a, b, fa=0.002, fb=0.02, peak=-3):
    return norm(fade(raw(name, a, b), fa, fb), peak)


def slices(name, spans, low=70, fb=0.03):
    return [hp(bit(name, a, b, 0.002, fb), low) for a, b in spans]


def head(x, under=-26, keep=0.0012):
    """Cut the hesitation before a hit, so the sound answers the button at once."""
    lim = np.max(np.abs(x)) * gain(under)
    i = max(0, int(np.argmax(np.abs(x) > lim)) - int(keep * SR))
    return fade(x[i:], 0.0006, 0.0)


def vary(x, *st):
    return [semis(x, s) if s else x for s in st]


# ---- moving about --------------------------------------------------------------
def steps():
    out = {
        "step_snow": slices("step_snow", [(1.115, 1.45), (1.93, 2.27), (2.57, 2.98), (0.25, 0.62)], 90, 0.06),
        "step_metal": slices("step_metal", [(1.838, 2.06), (2.370, 2.60), (2.874, 3.08), (1.364, 1.56)], 110, 0.06),
        "step_tile": slices("step_tile", [(0.965, 1.05), (1.872, 1.99), (2.396, 2.50), (1.475, 1.56)], 130),
        "step_dirt": slices("step_dirt", [(1.334, 1.57), (2.012, 2.29), (2.746, 2.88), (0.555, 0.76)], 90, 0.05),
        "step_grass": slices("step_grass", [(0.80, 1.09), (1.84, 2.02), (2.31, 2.53), (2.71, 2.90)], 160, 0.07),
        "step_concrete": slices("step_concrete", [(0.642, 0.74), (1.596, 1.72), (2.436, 2.55), (1.082, 1.20)], 100),
    }
    # On the Moon he hears himself through the suit: the recording is all chest, so a little fabric is added for small speakers.
    cloth = lp(hp(raw("land", 0.70, 0.95), 350), 1500)
    out["step_moon"] = [mix([(drive(norm(fade(raw("step_moon", a, b), 0.004, 0.08), -2), 2.2), 0, 0), (norm(fade(semis(cloth, s), 0.01, 0.1), -3), -14, 0.012)])
                        for a, b, s in ((0.42, 0.70, 0), (1.04, 1.32, 1.5), (2.235, 2.50, -1.5), (1.71, 1.98, 0.7))]
    return out


def jump():
    robe = hp(raw("jump", 1.045, 1.42), 150)
    out = []
    for st, f0, f1 in ((0, 196, 392), (1.4, 208, 440), (-1.2, 185, 370)):
        t = tt(0.13)
        lift = np.sin(phase(f0 * (f1 / f0) ** (t / 0.13))) * np.exp(-t * 15)                       # the hop itself: a soft rising note
        out.append(mix([(norm(fade(semis(robe, st), 0.002, 0.16), -3), 0, 0), (fade(drive(lift, 1.6), 0.004, 0.03), -9, 0)]))
    return out


def land():
    x = hp(raw("land", 0.645, 0.92), 60)
    return [norm(fade(y, 0.001, 0.12), -3) for y in vary(x, 0, 1.3, -1.1)]


def toss():
    x = hp(raw("toss", 0.585, 0.80), 300)
    return [norm(fade(eq(head(y, -20), "hs", 5000, g=3), 0.003, 0.08), -3) for y in vary(x, 0, 1.8, -1.5)]


def tick():
    a, b = hp(raw("tick", 0.436, 0.50), 400), hp(raw("tick", 1.118, 1.18), 400)
    c = hp(raw("hit", 0.322, 0.37), 900)
    return [norm(fade(eq(v, "pk", 2600, 0.9, 4), 0.001, 0.03), -3) for v in (a, b, semis(c, 3))]


def stomp():
    x = head(raw("stomp", 0.968, 1.22))
    out = []
    for st, f in ((0, 620), (-1.0, 540)):
        t = tt(0.085)                                        # a small undignified squeak
        sq = np.sin(phase(f * (1 + 0.75 * np.sin(np.pi * np.minimum(1, t / 0.075)) ** 1.5)) + 1.6 * np.sin(phase(f * 2.01 * np.ones(len(t))))) * np.sin(np.pi * t / 0.085)
        out.append(mix([(norm(fade(drive(semis(x, st), 1.7), 0.0006, 0.1), -1), 0, 0), (boom(0.22, 110, 48, 13), -7, 0), (fade(hp(sq, 500), 0.004, 0.02), -20, 0.018)]))
    return out


def hit():
    return [norm(fade(head(hp(raw("hit", a, b), 120)), 0.0006, 0.04), -2) for a, b in ((0.322, 0.40), (0.706, 0.80))]


def poof():
    x = head(hp(raw("poof", 0.255, 0.80), 110), -11)
    return [norm(fade(eq(y, "hs", 4000, g=4), 0.003, 0.2), -3) for y in vary(x, 1.5, 3.5)]


def hurt():
    x = raw("hurt", 0.0, 0.42)
    t = tt(0.34)
    f = np.exp(-t * 3.2)
    sting = sweep(saw(hz("D4") * f, len(t), 0.2) + saw(hz("Eb4") * f, len(t), 0.7), 2600 * np.exp(-t * 7) + 200, q=1.4) * np.exp(-t * 7)      # a semitone, falling
    return [mix([(norm(fade(semis(x, s), 0.0005, 0.12), -1), 0, 0), (fade(sting, 0.002, 0.05), -11, 0)]) for s in (0, -1.4)]


def die():
    chord = strings(["D3", "A3", "F4", "Eb4"], 2.4, 1900, 0.01, 0.1, 5, 0.009, 3).mean(axis=1) + 0.5 * np.concatenate([musicbox("A5", 1.2, seed=1), np.zeros(int(1.3 * SR))])
    stop = tapestop(norm(drive(chord, 1.8), -2), 1.05, 1.35)
    thud = norm(fade(raw("die", 1.31, 1.56), 0.001, 0.1), -1)
    click = bit("back", 0.0, 0.12)
    return [room(mix([(click, -14, 0), (stop, -4, 0.01), (thud, 0, 0.93), (boom(0.5, 80, 34, 7), -6, 0.94)]), 0.5, 0.16)]


def fall():
    x = hp(raw("fall", 0.0, 0.92), 70)
    whistle = theremin([("A5", 0.04), ("D4", 0.62)], 0.24, 0.02, 0.15)
    return [mix([(norm(fade(x, 0.004, 0.35), -2), 0, 0), (whistle, -13, 0.03)])]


# ---- finding things ---------------------------------------------------------------
MOTIF = ["D6", "F6", "E6", "A6"]


def pop():
    return norm(fade(hp(raw("clue", 0.636, 0.76), 140), 0.0005, 0.05), -2)


def clue():
    p = pop()
    return [room(mix([(semis(p, s), 0, 0), (musicbox(n, 0.6, 1.2, seed=i), -5, 0.004)]), 0.4, 0.10, tail=0.12) for i, (n, s) in enumerate(zip(MOTIF, (0, 1, 0.5, 2)))]


def cocoa():
    sip, sigh = raw("cocoa", 0.13, 0.46), raw("cocoa", 0.878, 1.62)
    warm = mix([(felt("F4", 1.1, 0.3, 1), -3, 0), (felt("A4", 1.1, 0.3, 2), -3, 0.09), (felt("D5", 1.2, 0.35, 3), -2, 0.18)])
    return [mix([(norm(fade(hp(sip, 160), 0.01, 0.03), -4), 0, 0), (norm(fade(hp(sigh, 160), 0.012, 0.3), -5), 0, 0.42), (warm, -8, 0.30)])]


def frenzy():
    whip = norm(fade(hp(raw("frenzy", 0.45, 1.05), 90), 0.01, 0.15), -2)
    k, sel, parts = hp(raw("type2", 0.250, 0.30), 200), hp(raw("select", 0.285, 0.34), 120), [(whip, 0, 0)]
    at, gap, i = 0.24, 0.105, 0
    while at < 1.16:                                        # everything clicks into place, faster and faster
        parts.append((semis(norm(fade(k if i % 3 else sel, 0.0005, 0.02), -3), -3 + i * 0.75), -9 + min(4, i * 0.3), at))
        at += gap
        gap = max(0.034, gap * 0.885)
        i += 1
    for j, n in enumerate(["D5", "F5", "A5", "D6", "F6", "A6", "D7"]):
        parts.append((musicbox(n, 0.9, 1.1, seed=j), -9 + j * 0.4, 0.26 + 0.128 * j))
    t = tt(1.0)
    rise = sweep(noise(1.0, 8), 300 * (24 ** (t / 1.0)), "bp", 1.4) * (t / 1.0) ** 2
    parts += [(fade(rise, 0.01, 0.03), -15, 0.2), (boom(0.7, 95, 40, 5), -6, 1.19), (norm(fade(sel, 0.0005, 0.02), -1), -2, 1.19)]
    return [room(mix(parts), 0.5, 0.12, tail=0.35)]


def frenzy_end():
    return [norm(fade(hp(raw("frenzyEnd", 0.0, 0.52), 90), 0.001, 0.2), -2)]


def checkpoint():
    click = norm(fade(hp(raw("checkpoint", 0.225, 0.36), 200), 0.001, 0.05), -2)
    t = tt(1.1)
    hum = sum(a * np.sin(TAU * 60 * k * t) for k, a in ((2, 1), (3, .4), (4, .7), (6, .35), (8, .2))) * np.minimum(1, t / 0.25) * np.exp(-np.maximum(0, t - 0.3) * 4)
    bell = mix([(vibes("D5", 1.1), 0, 0), (vibes("A5", 1.2), -1, 0.11), (musicbox("D6", 1.0, 0.7), -8, 0.11)])
    return [room(mix([(click, 0, 0), (fade(hum, 0.01, 0.1), -27, 0.02), (bell, -4, 0.07)]), 0.7, 0.14, tail=0.4)]


def box():
    knock = norm(fade(drive(hp(raw("box", 0.53, 0.74), 70), 1.5), 0.0006, 0.08), -1)
    flap = norm(fade(hp(raw("page", 1.08, 1.37), 500), 0.01, 0.08), -4)
    return [mix([(knock, 0, 0), (flap, -7, 0.03), (musicbox("A5", 0.6, 1, seed=1), -9, 0.02), (musicbox("D6", 0.8, 1, seed=2), -7, 0.10)])]


def bump():
    x = head(raw("bump", 0.244, 0.44))
    return [norm(fade(hp(y, 90), 0.0006, 0.08), -2) for y in vary(x, 0, -1.6)]


def spring():
    x = norm(fade(hp(raw("boing", 0.0, 0.55), 110), 0.0006, 0.25), -2)
    t = tt(0.6)
    wob = 1 + (0.32 * np.exp(-t * 5)) * np.sin(phase(26 - 16 * np.minimum(1, t / 0.5)))
    b = np.sin(phase((150 + 190 * np.minimum(1, t / 0.12)) * wob) + 0.9 * np.sin(phase(310 * wob))) * np.exp(-t * 6.5)
    return [mix([(x, -2, 0), (fade(drive(b, 1.4), 0.003, 0.1), -4, 0)])]


def combo():
    # the margin bell of a typewriter, tuned to A
    x = raw("combo", 0.028, 0.95)
    sp = np.abs(np.fft.rfft(x[int(0.05 * SR):] * np.hanning(len(x) - int(0.05 * SR)), 1 << 18))
    f = np.fft.rfftfreq(1 << 18, 1 / SR)
    m = (f > 1500) & (f < 5000)
    f0 = f[m][np.argmax(sp[m])]
    return [mix([(norm(fade(hp(speed(x, hz("A6") * 2 / f0), 500), 0.0005, 0.3), -3), 0, 0), (musicbox("A6", 0.7, 0.8), -9, 0)])]


def leave():
    m = hp(raw("exit"), 350)
    a, b, n = m[int(0.12 * SR):int(0.86 * SR)], m[int(1.44 * SR):int(2.07 * SR)], int(0.05 * SR)
    a[-n:] = a[-n:] * np.linspace(1, 0, n) + b[:n] * np.linspace(0, 1, n)
    modem = np.concatenate([a, b[n:]])
    t = tt(len(modem) / SR)
    rise = sweep(noise(len(modem) / SR, 5), 250 * 40 ** (t / t[-1]), "bp", 1.2) * (t / t[-1]) ** 2.2
    suck = strings(["D3", "A3", "D4", "F4"], 1.15, 1400, 0.9, 0.1, 5, 0.01, 7).mean(axis=1)
    y = mix([(norm(fade(modem, 0.01, 0.06), -4), -2, 0), (fade(rise, 0.02, 0.02), -14, 0), (fade(suck, 0.02, 0.03), -6, 0.08), (boom(0.6, 120, 36, 5.5), -4, 1.29), (musicbox("D6", 0.6, 1, seed=3), -8, 1.30), (musicbox("A6", 0.6, 1, seed=4), -10, 1.38)])
    return [room(y, 0.7, 0.14, tail=0.15)]


# ---- menus and paper ------------------------------------------------------------------
def select():
    x = norm(fade(head(hp(raw("select", 0.283, 0.47), 60), -18), 0.0006, 0.03), -1)
    return [mix([(x, 0, 0), (boom(0.12, 130, 70, 22), -12, 0)]), semis(x, -0.7)]


def move():
    x = norm(fade(head(hp(raw("move", 0.286, 0.37), 180), -18), 0.0006, 0.04), -2)
    return vary(x, 0, 0.9, -0.8)


def back():
    return [norm(fade(hp(raw("back", 0.0, 0.16), 90), 0.0006, 0.07), -2)]


def typing():
    hits = [(0.248, 0.34), (0.889, 0.965), (1.444, 1.53), (1.912, 1.99), (2.370, 2.45)]
    keys = [norm(fade(head(lp(hp(raw("type2", a, b), 260), 7500)), 0.0006, 0.04), -3) for a, b in hits]
    return keys


def type_low():
    return [norm(fade(lp(semis(k, -5.5), 3600), 0.001, 0.05), -3) for k in typing()[:4]]


def scribble():
    return [norm(fade(hp(eq(raw("scribble", a, b), "pk", 3200, 0.8, 5), 220), 0.012, 0.05), -3) for a, b in ((0.42, 0.80), (1.22, 1.66), (2.02, 2.36))]


def string():
    # the red string pulled tight: D, F, A flat. Each new pin makes it worse
    low = norm(fade(hp(raw("string", 0.0, 1.2), 45), 0.001, 0.5), -4)
    out = []
    for i, n in enumerate(("D2", "F2", "Ab2")):
        s = pluck(n, 1.35, 0.42, 0.7, seed=i + 2, bend=0.035)
        o = pluck(n[:-1] + str(int(n[-1]) + 1), 1.2, 0.25, 0.2, seed=i + 12)
        out.append(room(mix([(drive(s, 1.8), 0, 0), (o, -12, 0.003), (semis(low, (0, 3, 6)[i]), -8, 0)]), 1.0, 0.2, 0.35, tail=0.3))
    return out


def pinup():
    slap = norm(fade(hp(raw("page", 1.235, 1.36), 160), 0.001, 0.05), -2)
    return [mix([(semis(slap, s), 0, 0), (semis(pop(), s * 0.5), -1, 0.085 + 0.02 * i)]) for i, s in enumerate((0, 1.5))]


def heart():
    th = norm(fade(drive(raw("heart", 0.0, 0.17), 2.4), 0.003, 0.08), -1)
    return [mix([(th, 0, 0), (boom(0.25, 74, 44, 12), -5, 0), (semis(th, -1.5), -5, 0.235), (boom(0.25, 66, 40, 13), -10, 0.235)])]


def glitch():
    g, m, r = hp(raw("glitch", 0.25, 0.95), 80), raw("exit", 0.2, 1.9), raw("radio", 1.0, 3.5)
    rnd, out = np.random.default_rng(11), []
    for k in range(3):
        parts, at = [], 0.0
        for _ in range(4 + k):
            src = [g, m, r][rnd.integers(0, 3)]
            n = int(rnd.uniform(0.016, 0.05) * SR)
            i = rnd.integers(0, len(src) - n)
            c = norm(fade(src[i:i + n], 0.0005, 0.001), -2)
            c = np.round(c * 7) / 7                                      # a few bits only
            hold = int(rnd.integers(1, 9))
            c = np.repeat(c[::hold], hold)[:n]
            for _ in range(int(rnd.integers(1, 4))):                      # and it gets stuck
                parts.append((c, rnd.uniform(-5, 0), at))
                at += n / SR
            at += rnd.uniform(0, 0.022)
        out.append(norm(fade(lp(mix(parts), 9000), 0.0005, 0.01), -2))
    return out


def crt_on():
    clunk = norm(fade(drive(raw("select", 0.283, 0.42), 1.8), 0.0005, 0.06), -1)
    t = tt(1.5)
    gauss = sum(a * np.sin(TAU * 60 * k * t + k) for k, a in ((1, 1), (2, .9), (3, .6), (4, .4), (5, .5), (7, .3))) * np.exp(-t * 4.2) * (1 + 0.4 * np.sin(TAU * 11 * t))      # the degauss coil
    whine = np.sin(phase(2200 + 5600 * (1 - np.exp(-t * 3.2)))) * np.minimum(1, t / 0.3) * np.exp(-np.maximum(0, t - 0.7) * 5)
    st = crackle(1.4, 160, 3) * np.exp(-tt(1.4) * 2.6)
    return [room(mix([(semis(clunk, -4), 0, 0), (fade(drive(gauss, 0.8), 0.004, 0.2), -10, 0.03), (fade(whine, 0.05, 0.3), -33, 0.1), (fade(st, 0.01, 0.3), -16, 0.05), (norm(raw("crt_on", 0.45, 1.55), -6), -12, 0.25)]), 0.4, 0.10, tail=0.1)]


def crt_off():
    zap = norm(fade(hp(raw("crt_off", 0.345, 0.62), 70), 0.001, 0.12), -1)
    t = tt(0.6)
    fallw = np.sin(phase(7800 * np.exp(-t * 6) + 160)) * np.exp(-t * 6)
    return [mix([(bit("back", 0.0, 0.1), -4, 0), (zap, 0, 0.035), (fade(fallw, 0.002, 0.1), -18, 0.05), (crackle(0.5, 90, 6) * np.exp(-tt(0.5) * 8), -14, 0.08)])]


def page():
    return [norm(fade(hp(raw("page", a, b), 200), 0.012, 0.1), -3) for a, b in ((0.62, 1.04), (1.07, 1.42))]


def stamp():
    x = head(raw("stamp", 0.945, 1.26))
    return [mix([(norm(fade(drive(semis(x, s), 1.6), 0.0006, 0.12), -1), 0, 0), (boom(0.3, 100, 44, 9), -7, 0.004), (bit("select", 0.405, 0.45), -15, 0.10)]) for s in (0, -1.3)]


def shred():
    return [norm(fade(hp(raw("shred", 0.0, 1.62), 80), 0.03, 0.3), -3)]


def fact():
    # the answer to the motif: A to D, over an open fifth. A file closing on something true
    y = mix([(felt("D3", 1.35, 0.35, 1), -3, 0), (felt("A3", 1.3, 0.3, 2), -7, 0.004), (felt("A4", 0.9, 0.5, 3), -3, 0), (vibes("A4", 0.8), -9, 0), (felt("D5", 1.3, 0.55, 4), 0, 0.17), (vibes("D5", 1.25), -6, 0.17),
             (musicbox("D6", 1.0, 0.7), -14, 0.17), (norm(fade(raw("stamp", 0.945, 1.15), 0.001, 0.08), -1), -12, 0)])
    return [room(y, 0.9, 0.16, 0.4, tail=0.3)]


def rate():
    return [mix([(vibes("D5", 0.9), 0, 0), (musicbox("D6", 0.8, 1.0), -6, 0), (bit("move", 0.286, 0.36), -8, 0)])]


# ---- the radio and the machines -----------------------------------------------------------
def _ping(n, sec, seed):
    t = tt(sec)
    y = np.sin(TAU * hz(n) * t + 0.7 * np.exp(-t * 40) * np.sin(TAU * hz(n) * 2 * t)) * np.exp(-t * 20)
    y = fade(y, 0.002, 0.02) + 0.05 * bp(noise(sec, seed), 1800) * np.exp(-t * 14)
    return room(y, 0.35, 0.18, tail=0.12)


def bp(x, f, q=0.8):
    return eq(x, "bp", f, q)


def lock_a():
    return [_ping("D5", 0.14, 1)]


def lock_b():
    return [mix([(_ping("D5", 0.14, 1), -2, 0), (_ping("A5", 0.2, 2), 0, 0.055)])]


def geiger():
    return [norm(fade(hp(raw("geiger", a, b), 250), 0.0004, 0.012), -2) for a, b in ((0.418, 0.445), (0.867, 0.893), (0.950, 0.978), (1.332, 1.360))]


def belt():
    x = raw("belt")
    return [eq(eq(hp(x, 70), "pk", 600, 6, -13), "pk", 1200, 5, -5)]          # its motor whine would drill into the ear


def radio():
    return [hp(raw("radio"), 160)]


def vent_warn():
    hiss = hp(raw("vent_warn", 0.0, 0.8), 300)[::-1]                      # turned round: the pressure builds instead of leaving
    rat, parts = hp(raw("step_metal", 1.842, 1.93), 250), [(norm(fade(hiss, 0.1, 0.02), -3), 0, 0)]
    r = np.random.default_rng(4)
    for i in range(13):
        parts.append((semis(norm(fade(rat, 0.0005, 0.04), -3), r.uniform(-2, 4)), -20 + i * 0.95, 0.06 + i * 0.056 + r.uniform(0, 0.012)))
    return [norm(mix(parts), -1)]


def vent_steam():
    return [norm(fade(hp(raw("vent_steam", 0.0, 1.05), 90), 0.004, 0.2), -1)]


def vent_blast():
    return [norm(fade(drive(raw("vent_blast", 0.0, 0.62), 1.5), 0.001, 0.2), -1)]


def vent_arc():
    t = tt(0.55)
    buzz = np.sign(np.sin(TAU * 120 * t)) * (0.5 + 0.5 * np.random.default_rng(2).uniform(0, 1, len(t))) * np.exp(-t * 7)
    return [mix([(norm(fade(raw("vent_arc", 0.235, 0.85), 0.0005, 0.2), -1), 0, 0), (fade(hp(lp(buzz, 5200), 220), 0.001, 0.1), -15, 0.01)])]


def laser():
    return [norm(fade(hp(raw("laser", 0.0, 0.58), 60), 0.001, 0.12), -2)]


def alarm():
    return [room(norm(fade(raw("alarm", 0.0, 1.25), 0.004, 0.5), -2), 1.2, 0.12, tail=0.2)]


# ---- the boss ---------------------------------------------------------------------------------
def bosshit():
    x = head(raw("bosshit", 0.295, 0.62))
    return [mix([(norm(fade(drive(semis(x, s), 1.6), 0.0006, 0.14), -1), 0, 0), (boom(0.35, 125, 46, 8), -5, 0.002)]) for s in (0, -1.8)]


def bossjump():
    return [mix([(norm(fade(hp(raw("bossjump", 0.16, 0.66), 45), 0.01, 0.15), -2), 0, 0), (boom(0.4, 44, 120, 7), -12, 0.05)])]


def quake():
    x = raw("quake", 0.0, 1.7)
    return [mix([(norm(fade(drive(x, 1.8), 0.0006, 0.6), -1), 0, 0), (boom(1.1, 85, 30, 3.4), -4, 0), (crackle(1.0, 60, 9, 600, 5000) * np.exp(-tt(1.0) * 4), -10, 0.05)])]


def bubble():
    return [norm(fade(hp(raw("bubble", a, b), 140), 0.0006, 0.02), -2) for a, b in ((0.165, 0.215), (0.245, 0.31))]


def summon():
    x = norm(fade(hp(raw("summon", 0.35, 1.278), 60), 0.15, 0.015), -1)
    low = strings(["D2", "Eb2", "A2"], 0.86, 900, 0.8, 0.06, 5, 0.012, 9).mean(axis=1)
    return [mix([(x, 0, 0), (fade(low, 0.05, 0.02), -5, 0)])]


def bossdown():
    x = norm(fade(drive(raw("bossdown", 0.245, 2.5), 1.5), 0.001, 0.9), -1)
    chord = strings(["D2", "A2", "D3", "F3", "Ab3"], 3.0, 1500, 0.01, 0.1, 5, 0.01, 4).mean(axis=1)
    return [room(mix([(x, 0, 0), (tapestop(norm(chord, -2), 1.7, 1.2), -7, 0), (boom(1.8, 90, 28, 2.0), -3, 0), (norm(fade(raw("stamp", 0.945, 1.26), 0.001, 0.1), -1), -6, 1.62)]), 1.0, 0.12, tail=0.15)]


def deflect():
    x = hp(raw("deflect", 0.0, 0.42), 400)
    return [norm(fade(y, 0.0005, 0.2), -2) for y in vary(x, 0, 2.2)]


# ---- doors, lifts, weather, Mom -------------------------------------------------------------------
def door_big():
    c = drive(raw("door_big", 0.60, 1.45), 1.5)
    small, big = norm(fade(raw("door_big", 0.38, 0.66), 0.002, 0.08), -2), norm(fade(c, 0.001, 0.4), -1)
    parts = [(semis(small, s), g, t) for s, g, t in ((2, -7, 0.0), (0.5, -6, 0.34), (1.2, -5, 0.66), (-0.6, -4, 0.96))]
    for s, g, t in ((3, -6, 0.17), (1, -5, 0.50), (2, -4, 0.81)):
        parts.append((semis(norm(fade(raw("select", 0.285, 0.40), 0.0005, 0.05), -1), s - 9), g, t))
    parts += [(semis(big, -2.5), 0, 1.30), (boom(1.3, 70, 32, 3.0), -3, 1.32), (norm(fade(semis(raw("creak", 0.55, 1.10), -12), 0.1, 0.4), -3), -15, 1.5)]
    return [room(mix(parts), 1.6, 0.2, 0.35, tail=0.35)]


def servo():
    return [norm(fade(hp(raw("servo", a, b), 200), 0.012, 0.05), -3) for a, b in ((0.16, 0.52), (0.62, 1.02))]


def eye():
    motor, snap = hp(raw("eye", 0.27, 0.77), 250), norm(fade(hp(raw("eye", 0.765, 0.86), 150), 0.0005, 0.04), -1)
    t = tt(0.55)
    low = np.sin(phase(70 + 120 * (t / 0.55) ** 2)) * np.minimum(1, t / 0.1)
    return [room(mix([(norm(fade(motor, 0.02, 0.02), -4), -3, 0), (fade(drive(low, 2.0), 0.02, 0.05), -13, 0), (semis(snap, -3), -3, 0.49)]), 0.8, 0.14, tail=0.25)]


def _motor(sec, f, seed=1):
    f = np.broadcast_to(f, (int(sec * SR),))
    y = sum(a * np.sin(k * phase(f)) for k, a in ((1, 1), (2, .8), (3, .35), (4, .5), (6, .25), (9, .12)))
    return y + 0.35 * lp(noise(sec, seed), 420)


def lift_start():
    j = norm(fade(drive(raw("lift_start", 0.36, 1.05), 1.4), 0.004, 0.25), -1)
    t = tt(1.7)
    m = _motor(1.7, 24 + 31 * (1 - np.exp(-t * 2.6))) * np.minimum(1, t / 0.5) * np.where(t > 1.25, np.exp(-(t - 1.25) * 4), 1)
    return [mix([(j, 0, 0), (fade(m, 0.05, 0.2), -17, 0.12), (semis(norm(fade(raw("drop", 0.19, 0.36), 0.001, 0.05), -1), -3), -5, 0.0)])]


def lift_run():
    # the recording breathes, so its steady stretch is folded over itself, then given a motor with a whole number of turns
    x = raw("lift_run")
    x = np.concatenate([x[int(3.3 * SR):], x[:int(0.95 * SR)]])
    n, f = int(2.0 * SR), int(0.6 * SR)
    k = np.linspace(0, np.pi / 2, f)
    y = x[:n].copy()
    y[:f] = x[:f] * np.sin(k) + x[n:n + f] * np.cos(k)
    y = norm(hp(y, 45), -4)
    m = sum(a * np.sin(TAU * 55 * kk * np.arange(n) / SR) for kk, a in ((1, 1), (2, .8), (3, .35), (4, .5), (6, .25), (9, .12)))
    return [y + m * gain(-20)]


def lift_stop():
    b = norm(fade(raw("lift_stop", 0.215, 0.85), 0.01, 0.2), -2)
    t = tt(0.9)
    m = _motor(0.9, 55 * np.exp(-t * 1.6), 5) * np.exp(-t * 2.2)
    end = norm(fade(drive(raw("stamp", 0.945, 1.26), 1.8), 0.001, 0.12), -1)
    return [room(mix([(b, -2, 0), (fade(m, 0.02, 0.1), -16, 0), (semis(end, -5), 0, 0.72), (boom(0.6, 72, 34, 6), -5, 0.72)]), 0.9, 0.12, tail=0.3)]


def thunder():
    return [mix([(norm(fade(drive(raw("thunder", 0.24, 3.5), 1.4), 0.002, 1.2), -1), 0, 0), (boom(1.6, 60, 28, 1.8), -7, 0.05)])]


def mug():
    x = norm(fade(hp(raw("mug", 0.0, 0.22), 90), 0.0005, 0.08), -1)
    t = tt(0.25)
    ring = sum(a * np.sin(TAU * f * t) * np.exp(-t * d) for f, a, d in ((1870, 1, 26), (3120, .5, 34), (4660, .25, 45)))
    return [mix([(x, 0, 0), (fade(ring, 0.0005, 0.05), -20, 0.001)])]


def door_mom():
    click = norm(fade(hp(raw("door_mom", 0.30, 0.70), 90), 0.002, 0.1), -3)
    cr = norm(fade(hp(raw("creak", 0.05, 1.46), 180), 0.05, 0.15), -3)
    return [room(mix([(click, -3, 0), (cr, -1, 0.24)]), 0.9, 0.2, 0.3, tail=0.35)]


def stairs():
    x = raw("stairs", 0.06, 2.05)
    return [room(norm(fade(drive(hp(x, 50), 1.6), 0.004, 0.1), -2), 0.6, 0.14, 0.3, tail=0.2)]


def crumble():
    x = norm(fade(drive(raw("crumble", 0.205, 0.42), 1.3), 0.0005, 0.08), -1)
    r, out = np.random.default_rng(6), []
    grit = [hp(raw("step_dirt", a, b), 500) for a, b in ((1.36, 1.46), (2.03, 2.13), (2.76, 2.83))] + [hp(raw("type2", 0.889, 0.93), 900)]
    for k in range(2):
        parts = [(semis(x, -1.5 * k), 0, 0)]
        for i in range(11):
            parts.append((semis(norm(fade(grit[r.integers(0, 4)], 0.0005, 0.03), -3), r.uniform(-4, 5)), -8 - i * 1.3 + r.uniform(-2, 1), 0.05 + i * 0.045 + r.uniform(0, 0.03)))
        out.append(mix(parts))
    return out


def drop():
    return [norm(fade(drive(head(raw("drop", 0.195, 0.42), -14), 1.5), 0.002, 0.1), -1)]


def spray():
    x = hp(raw("spray", 0.0, 0.66), 400)
    return [norm(fade(eq(semis(x[int(o * SR):int((o + 0.42) * SR)], s), "pk", 2400, 0.8, 4), 0.004, 0.16), -3) for o, s in ((0.0, 0), (0.2, -1.5))]


# ---- the lift goes down (episode 6) -----------------------------------------------------------------
def ding():
    y = mix([(musicbox("A5", 1.3, 0.8, 0.3, 2), 0, 0), (vibes("A5", 1.3, 0.1), -3, 0), (musicbox("E6", 0.8, 0.8, 0.3, 3), -14, 0)])
    return [room(y, 0.9, 0.2, 0.4, tail=0.3)]


def bells():
    """One bell of a servants' bell board, shaken on its coiled spring by a wire from upstairs."""
    r, t = np.random.default_rng(8), tt(0.55)
    ring = sum(a * np.sin(TAU * 1180 * k * t + r.uniform(0, 6)) * np.exp(-t * d) for k, a, d in
               ((1, .9, 8), (1.19, .3, 11), (1.71, .25, 13), (2, .8, 12), (2.74, .45, 19), (3.76, .3, 27), (4.07, .2, 33), (5.6, .12, 48)))
    tap = hp(noise(0.55, 8), 3500) * np.exp(-t * 420)
    hits, at = [], 0.0
    for i in range(9):
        hits.append((ring + 0.5 * tap, -1.5 * i - r.uniform(0, 3) * (i > 0), at))
        at += 0.068 + 0.011 * i * r.uniform(0.6, 1.2)
    return [norm(room(fade(mix(hits), 0.0005, 0.08), 0.8, 0.16, 0.4, tail=0.25), -2)]


def metal_creak():
    x = hp(raw("metal_creak", 0.12, 1.55), 60)
    return [norm(fade(drive(norm(y, 0), 2.2), 0.06, 0.4), -2) for y in vary(x, 0, 2.5)]


def cable_snap():
    x = norm(fade(raw("cable_snap", 0.105, 0.95), 0.001, 0.3), -1)
    w = pluck("D3", 0.9, 0.05, 0.1, 3, 0.9)
    return [mix([(x, 0, 0), (drive(hp(w, 300), 2.5), -7, 0.01), (boom(0.5, 120, 40, 7), -5, 0)])]


def crash():
    x = norm(fade(drive(raw("crash", 0.0, 2.0), 1.7), 0.0005, 0.7), -1)
    r, parts = np.random.default_rng(21), [(x, 0, 0), (boom(1.8, 100, 28, 2.2), -2, 0)]
    bits = [hp(raw("tin", 0.10, 0.28), 300), hp(raw("glass", 0.225, 0.45), 900), hp(raw("step_metal", 2.37, 2.55), 200)]
    for i in range(12):                                     # and everything that was on the shelves
        parts.append((semis(norm(fade(bits[i % 3], 0.0005, 0.05), -3), r.uniform(-5, 4)), -10 - i * 1.1, 0.10 + 0.11 * i + r.uniform(0, 0.07)))
    return [room(mix(parts), 1.4, 0.16, 0.35, tail=0.3)]


def roll():
    x = hp(raw("roll", 0.0, 1.70), 45)
    return [norm(fade(drive(norm(x, 0), 2.4), 0.25, 0.4), -2)]


def strike():
    return [norm(fade(hp(raw("strike", 0.163, 1.40), 55), 0.0006, 0.4), -1)]


def laser_hit():
    x = head(raw("vent_arc", 0.235, 0.62))
    t = tt(0.3)
    z = np.sin(phase(2600 * np.exp(-t * 9) + 180)) * np.exp(-t * 11)
    return [mix([(norm(fade(hp(semis(x, 4), 200), 0.0005, 0.12), -1), 0, 0), (fade(z, 0.001, 0.05), -8, 0)])]


def whoosh():
    x = raw("whoosh", 0.19, 0.62)
    t = tt(0.55)
    a = sweep(noise(0.55, 6), 260 + 1300 * np.sin(np.pi * t / 0.55) ** 2, "bp", 0.9) * np.sin(np.pi * t / 0.55) ** 2.5
    return [mix([(norm(fade(semis(x, s), 0.02, 0.15), -2), 0, 0.03), (norm(fade(semis(a, s * 2), 0.02, 0.05), -3), -8, 0)]) for s in (0, -2)]


def tin():
    x = head(raw("tin", 0.09, 0.42))
    return [norm(fade(hp(y, 130), 0.0005, 0.12), -1) for y in vary(x, 0, 2.6, -2.2)]


def slam():
    return [mix([(norm(fade(drive(raw("slam", 0.0, 0.9), 1.6), 0.0005, 0.4), -1), 0, 0), (boom(0.8, 95, 34, 5), -4, 0)])]


def power_down():
    t = tt(1.5)
    f = 118 * np.exp(-t * 1.5) + 14
    h = sweep(saw(f, len(t), 0.1) + 0.6 * saw(f * 2.01, len(t), 0.4), 2400 * np.exp(-t * 2.4) + 90, q=1.1) * np.exp(-t * 1.5)
    fan = lp(noise(1.5, 4), 900) * np.exp(-t * 3)
    return [mix([(norm(fade(drive(h, 1.5), 0.004, 0.3), -3), 0, 0.02), (fan, -13, 0), (semis(bit("select", 0.295, 0.45), -7), -3, 0), (semis(bit("back", 0, 0.14), -5), -8, 0.9)])]


def power_up():
    t = tt(1.1)
    f = 26 + 94 * (1 - np.exp(-t * 3))
    h = sweep(saw(f, len(t), 0.1) + 0.6 * saw(f * 2.01, len(t), 0.4), 160 + 2100 * (1 - np.exp(-t * 2.6)), q=1.1) * np.minimum(1, t / 0.5) * np.where(t > 0.8, np.exp(-(t - 0.8) * 9), 1)
    return [mix([(semis(bit("select", 0.295, 0.45), -5), -2, 0), (norm(fade(drive(h, 1.5), 0.02, 0.1), -4), -3, 0.05), (semis(bit("select", 0.295, 0.36), -2), -6, 0.42)])]


def scan():
    n = int(2.0 * SR)                                       # one sweep of the door's laser, forever
    t = np.arange(n) / SR
    m = 0.5 + 0.5 * np.sin(TAU * t / 2.0)
    y = 0.5 * np.sin(TAU * 110 * t) + 0.3 * np.sin(TAU * 220 * t + 2 * np.sin(TAU * 60 * t)) + 0.16 * np.sin(TAU * 1500 * t + 9 * np.sin(TAU * 0.5 * t)) * (0.3 + 0.7 * m) + 0.08 * np.sin(TAU * 3010 * t) * m ** 2
    return [drive(y, 1.4) * (0.7 + 0.3 * np.sin(TAU * 8 * t))]


def alarm_loop():
    n = int(1.5 * SR)
    x = alarm()[0]
    y = np.zeros(n)
    np.add.at(y, np.arange(len(x)) % n, x)
    return [y]


def jam():
    x = hp(raw("jam", 0.05, 0.88), 80)
    t = tt(0.5)
    sq = np.sin(phase(1250 + 420 * np.sin(TAU * 17 * t) + 700 * t)) * np.exp(-t * 3.5)
    return [mix([(norm(fade(drive(norm(x, 0), 3.0), 0.004, 0.2), -2), 0, 0), (fade(sq, 0.01, 0.1), -17, 0.02), (semis(bit("select", 0.295, 0.45), -8), 0, 0.42), (boom(0.4, 90, 40, 9), -5, 0.42)])]


def piston():
    x = hp(raw("piston", 0.035, 0.60), 70)
    return [mix([(norm(fade(x, 0.001, 0.12), -2), 0, 0), (semis(norm(fade(raw("slam", 0.0, 0.3), 0.0005, 0.1), -1), 4), -3, 0.40)])]


def update():
    # everything is fine, everything is f-
    y = mix([(vibes(n, 0.9) + 0.5 * musicbox(n, 0.9, 1, seed=i), 0, 0.12 * i) for i, n in enumerate(("F5", "A5", "C6"))])
    last = vibes("F6", 1.1) + 0.6 * musicbox("F6", 1.1, 1, seed=9)
    t = np.arange(len(last)) / SR
    last = speed(last, 1 - 0.42 * np.clip((t - 0.16) / 0.5, 0, 1) ** 1.3)
    last = np.round(last * 14) / 14 * np.exp(-np.maximum(0, np.arange(len(last)) / SR - 0.4) * 3)
    return [mix([(y * np.where(np.arange(len(y)) / SR > 0.55, np.exp(-(np.arange(len(y)) / SR - 0.55) * 9), 1), 0, 0), (fade(last, 0.002, 0.1), -1, 0.36), (glitch()[0], -13, 0.86)])]


def bolt():
    small = norm(fade(head(raw("door_big", 0.38, 0.66)), 0.001, 0.1), -1)
    c = semis(bit("select", 0.295, 0.45), -9)
    return [room(mix([(semis(small, s), 0, 0), (c, -2, 0.05), (boom(0.25, 100, 50, 12), -9, 0.05)]), 1.1, 0.2, 0.35, tail=0.25) for s in (0, -1.7)]


def door_roll():
    x = semis(hp(raw("door_roll", 0.40, 2.40), 35), -4)
    t = tt(3.0)
    rum = lp(noise(3.0, 12), 130, 2) * np.minimum(1, t / 0.5) * np.where(t > 2.3, np.exp(-(t - 2.3) * 4), 1)
    return [room(mix([(norm(fade(drive(norm(x, 0), 2.0), 0.15, 0.6), -2), 0, 0), (norm(rum, -3), -5, 0), (semis(norm(fade(raw("slam", 0.0, 0.7), 0.0005, 0.3), -1), -5), -2, 2.35)], 3.1), 1.6, 0.18, 0.3, tail=0.3)]


# ---- paper, glass and small electrics for the menus ------------------------------------------------------
def card():
    return [mix([(norm(fade(hp(raw("page", 1.08, 1.37), 300), 0.004, 0.08), -3), 0, 0), (norm(fade(raw("land", 0.655, 0.85), 0.001, 0.08), -3), -4, 0.13)])]


def crack():
    x = hp(head(raw("glass", 0.215, 0.30)), 700)
    r = np.random.default_rng(3)
    return [mix([(norm(fade(semis(x, s), 0.0004, 0.03), -2), 0, 0)] + [(norm(fade(semis(x[:int(0.012 * SR)], r.uniform(2, 8)), 0.0003, 0.006), -3), -9 - 2 * i, 0.03 + 0.028 * i + r.uniform(0, 0.02)) for i in range(5)]) for s in (0, 2)]


def cut():
    b = norm(fade(hp(raw("glitch", 0.40, 0.46), 200), 0.0005, 0.004), -2)
    return [mix([(bit("move", 0.290, 0.36), -2, 0), (b, -7, 0.004)])]


def glass():
    return [norm(fade(hp(head(raw("glass", 0.215, 1.0)), 180), 0.0005, 0.3), -1)]


def lamp():
    t = tt(0.5)
    h = sum(a * np.sin(TAU * 120 * k * t) for k, a in ((1, 1), (2, .6), (3, .4), (5, .25))) * np.minimum(1, t / 0.03) * np.exp(-t * 6)
    return [mix([(norm(fade(head(hp(raw("checkpoint", 0.225, 0.34), 250), -16), 0.0006, 0.05), -1), 0, 0), (fade(h, 0.004, 0.1), -26, 0.01)])]


def shutter():
    x = norm(fade(hp(raw("shutter", 0.048, 0.20), 90), 0.0006, 0.04), -1)
    t = tt(0.7)
    return [mix([(x, 0, 0), (fade(np.sin(phase(2600 + 3600 * (1 - np.exp(-t * 3)))) * np.minimum(1, t / 0.1) * np.exp(-t * 4), 0.02, 0.1), -30, 0.09)])]


def thump():
    return [mix([(norm(fade(lp(semis(bump()[0], -5), 900), 0.0008, 0.08), -2), 0, 0), (boom(0.3, 80, 42, 10), -4, 0)])]


def tear():
    x = hp(raw("tear", 0.232, 0.43), 250)
    return [norm(fade(y, 0.004, 0.03), -2) for y in vary(x, -3.5, -5.5)]


ALIAS = {"lift_go": "lift_start", "iris": "eye", "steam": "vent_steam", "laser_on": "laser", "static": "radio", "door": "door_mom", "marker": "scribble", "paper": "page", "pin": "pinup",
         "star": "rate", "tube": "crt_on", "tubeoff": "crt_off", "dizzy": "drop", "blip": "type", "blipHead": "type", "blipLow": "typeLow"}


R = {
    "jump": (jump, dict(loud=-25, j=.03)), "land": (land, dict(loud=-27, j=.05)), "toss": (toss, dict(loud=-26, j=.05)), "tick": (tick, dict(loud=-30, j=.07)),
    "stomp": (stomp, dict(loud=-15.5, j=.03)), "hit": (hit, dict(loud=-21, j=.05)), "poof": (poof, dict(loud=-20, j=.05)), "hurt": (hurt, dict(loud=-15, j=.02, dip=[.55, .35])),
    "die": (die, dict(loud=-14, j=0, dip=[.25, 1.2])), "fall": (fall, dict(loud=-18, j=.02)), "clue": (clue, dict(loud=-18, j=0, seq=1, gap=.02, key=1)), "cocoa": (cocoa, dict(loud=-18, j=.01, dip=[.7, .6])),
    "frenzy": (frenzy, dict(loud=-14, j=0, dip=[.45, 1.0])), "frenzyEnd": (frenzy_end, dict(loud=-20, j=.02)), "checkpoint": (checkpoint, dict(loud=-17, j=0, key=1)), "crumble": (crumble, dict(loud=-21, j=.05)),
    "drop": (drop, dict(loud=-19, j=.04)), "spray": (spray, dict(loud=-22, j=.05)), "box": (box, dict(loud=-17, j=0, key=1)), "bump": (bump, dict(loud=-19, j=.04)), "spring": (spring, dict(loud=-18, j=.03)),
    "combo": (combo, dict(loud=-21, j=0, key=1)), "exit": (leave, dict(loud=-15, j=0, dip=[.5, 1.8])),
    "select": (select, dict(loud=-20, j=.01, ui=1)), "move": (move, dict(loud=-25, j=.02, ui=1)), "back": (back, dict(loud=-22, j=.01, ui=1)), "type": (typing, dict(loud=-35, j=.05, ui=1, gap=.028)),
    "typeLow": (type_low, dict(loud=-33, j=.05, ui=1, gap=.028)), "scribble": (scribble, dict(loud=-25, j=.05, ui=1)), "string": (string, dict(loud=-18, j=0, seq=1, ui=1)), "pinup": (pinup, dict(loud=-20, j=.03, ui=1)),
    "heart": (heart, dict(loud=-20, j=0, ui=1)), "glitch": (glitch, dict(loud=-21, j=.04, ui=1)), "crt_on": (crt_on, dict(loud=-19, j=0, ui=1)), "crt_off": (crt_off, dict(loud=-18, j=0, ui=1)),
    "page": (page, dict(loud=-24, j=.03, ui=1)), "stamp": (stamp, dict(loud=-14.5, j=.02, ui=1)), "shred": (shred, dict(loud=-21, j=.02, ui=1)), "belt": (belt, dict(loud=-31, loop=1, ui=1)), "radio": (radio, dict(loud=-27, loop=1, ui=1)),
    "lockA": (lock_a, dict(loud=-26, j=0, ui=1)), "lockB": (lock_b, dict(loud=-23, j=0, ui=1)), "geiger": (geiger, dict(loud=-27, j=.06, gap=.012)),
    "vent_warn": (vent_warn, dict(loud=-24, j=.03)), "vent_steam": (vent_steam, dict(loud=-18, j=.04)), "vent_blast": (vent_blast, dict(loud=-16, j=.04)), "vent_arc": (vent_arc, dict(loud=-17, j=.04)),
    "laser": (laser, dict(loud=-22, j=.02)), "alarm": (alarm_loop, dict(loud=-20, loop=1, whole=1, hold=1.4)), "bosshit": (bosshit, dict(loud=-13, j=.03, dip=[.7, .15])), "bossjump": (bossjump, dict(loud=-18, j=.03)),
    "quake": (quake, dict(loud=-13, j=.02, dip=[.6, .3])), "bubble": (bubble, dict(loud=-25, j=.08)), "summon": (summon, dict(loud=-18, j=.02)), "bossdown": (bossdown, dict(loud=-12, j=0, dip=[.2, 1.9])),
    "deflect": (deflect, dict(loud=-22, j=.05)), "door_big": (door_big, dict(loud=-14, j=0, dip=[.5, 1.8])), "servo": (servo, dict(loud=-25, j=.04)), "eye": (eye, dict(loud=-19, j=.01)),
    "bells": (bells, dict(loud=-21, j=.01)), "lift_start": (lift_start, dict(loud=-17, j=0)), "lift_run": (lift_run, dict(loud=-29, loop=1)), "lift_stop": (lift_stop, dict(loud=-16, j=0)), "thunder": (thunder, dict(loud=-15, j=.04, dip=[.75, .8])),
    "mug": (mug, dict(loud=-21, j=.02, ui=1)), "door_mom": (door_mom, dict(loud=-21, j=0, ui=1)), "stairs": (stairs, dict(loud=-22, j=0, ui=1)), "fact": (fact, dict(loud=-16.5, j=0, ui=1, dip=[.6, .8])), "rate": (rate, dict(loud=-20, j=0, ui=1)),
    "ding": (ding, dict(loud=-19, j=0)), "metal_creak": (metal_creak, dict(loud=-20, j=.05)), "cable_snap": (cable_snap, dict(loud=-13, j=0, dip=[.5, .5])), "crash": (crash, dict(loud=-11.5, j=0, dip=[.25, 1.6])),
    "roll": (roll, dict(loud=-20, j=.04)), "strike": (strike, dict(loud=-15, j=.02)), "laser_hit": (laser_hit, dict(loud=-17, j=.04)), "whoosh": (whoosh, dict(loud=-19, j=.05)), "tin": (tin, dict(loud=-20, j=.06)),
    "slam": (slam, dict(loud=-14, j=.02, dip=[.6, .3])), "power_down": (power_down, dict(loud=-17, j=0, dip=[.35, 1.0])), "power_up": (power_up, dict(loud=-19, j=0)), "scan": (scan, dict(loud=-28, loop=1, once=1.4)),
    "jam": (jam, dict(loud=-16, j=.02)), "piston": (piston, dict(loud=-17, j=.03)), "update": (update, dict(loud=-18, j=0)), "bolt": (bolt, dict(loud=-16, j=.03)), "door_roll": (door_roll, dict(loud=-15, j=0, dip=[.5, 2.0])),
    "card": (card, dict(loud=-21, j=.02, ui=1)), "crack": (crack, dict(loud=-20, j=.04, ui=1)), "cut": (cut, dict(loud=-21, j=.04, ui=1)), "glass": (glass, dict(loud=-17, j=.02, ui=1)), "lamp": (lamp, dict(loud=-23, j=.02, ui=1)),
    "shutter": (shutter, dict(loud=-18, j=.02, ui=1)), "thump": (thump, dict(loud=-19, j=.03, ui=1)), "tear": (tear, dict(loud=-21, j=.04, ui=1)),
}
STEP = dict(loud=-32, j=.06)
STEP_LOUD = {"step_moon": -28, "step_snow": -30, "step_grass": -32, "step_metal": -31}


def recipes():
    """name -> (list of takes, behaviour)"""
    from effects_tapes import R as TAPES                    # episodes 7 to 9 have a file of their own
    out = {k: (f(), dict(m)) for k, (f, m) in {**R, **TAPES}.items()}
    for k, takes in steps().items():
        out[k] = (takes, dict(STEP, loud=STEP_LOUD.get(k, STEP["loud"])))
    return out
