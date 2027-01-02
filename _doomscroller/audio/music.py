"""The score. Twenty-two cues around one motif: D F E A, a question that is only answered when his mother sends him to bed.

Most cues start from a recording (made with ElevenLabs, always on an exact grid), cut to a whole number of bars. On top
play the same few instruments everywhere: a worn music box, tired analogue strings, a double bass, a theremin, and the
sounds of his desk. wall, signal, reality, muzak, gate, poly, silent, ident and clear are written here from the first note.
"""
import pathlib
from functools import lru_cache
import numpy as np
from band import *
from band import Wet, ring_out
import effects as fx
import rooms

RAW = None


class Song(Cue):
    """A cue with separate groups, so their balance can be measured before they are summed."""

    def __init__(self, *a, **k):
        super().__init__(*a, **k)
        self.stems, self.sends, self.now, self.note = {}, {}, "", ""

    def stem(self, name):
        if name not in self.stems:
            self.stems[name] = np.zeros((self.n, 2))
        return self.stems[name]

    def pool(self, space):
        k = (self.now, space)
        if k not in self.sends:
            self.sends[k] = np.zeros((self.n, 2))
        return self.sends[k]

    def play(self, stem, x, beat, g=0.0, pan=0.0):
        self.y, self.now = self.stem(stem), stem
        self.put(x, beat, g, pan)

    def ask(self, stem, make, bar, notes=("D5", "F5", "E5", "A5"), g=0.0, pan=0.0, stretch=1.0, rhythm=ASK):
        """The motif, in its own rhythm."""
        for b, n in zip(rhythm, notes):
            self.play(stem, make(n), bar * 4 + b * stretch, g, pan)

    def air(self, g, *a, **k):
        self.y = self.stem("air")
        self.hiss(g, *a, **k)

    def sum(self):
        for (name, space), y in self.sends.items():
            self.stems[name] += ring_out(y, space, self.loop)
        self.sends = {}
        return sum(self.stems.values())

    def weigh(self, **lv):
        """Set groups to a loudness each (LUFS, while they play), so the balance is written down and not guessed."""
        self.sum()
        for k, v in lv.items():
            self.stems[k] *= gain(v - lufs(self.stems[k]))

    def lean(self, amount):
        """Lean the whole mix toward the common balance, as the recordings are."""
        h, moved = balance(self.sum(), amount)
        for k in self.stems:
            self.stems[k] = ring_filter(self.stems[k], h)
        self.note = f"eq {moved}"

    def levels(self):
        full = lufs(self.sum())
        return " ".join(f"{k} {lufs(v) - full:+.0f}" for k, v in self.stems.items())


def bed(name, bpm, first, bars, cue, amount=0.6, lv=-17.0, stereo=0.0, extra=(), **k):
    """The recording as a loop, leaned toward the common balance and set to a level."""
    y, like = cut(load(RAW / f"{name}.mp3"), bpm, first, bars, cue.n, **k)
    if stereo:
        y = wide(np.concatenate([y, y]), side=stereo)[cue.n:]
    h, moved = balance(y, amount)
    y = ring_filter(y, h)
    for kind, f, q, g in extra:
        y = eq(np.concatenate([y, y]), kind, f, q, g)[cue.n:]
    y *= gain(lv - lufs(np.concatenate([y, y])))
    cue.stem("bed")[:] += y
    cue.note = f"likeness at the seam {like:.2f}; eq {moved}"
    return y


def box(c, step=0.75, times=4, fb=0.46, sec=1.5, bright=1.0, wet=0.16):
    """A music-box voice with tape echo in time and a room round it."""
    k = [0]

    def make(n):
        k[0] += 1
        return hall(echo(musicbox(n, sec, bright, 1.0, seed=k[0]), c.sec(step), times, fb), 1.6, wet, 0.3, tail=0.9)
    return make


def key(i):
    """One stroke of his typewriter."""
    a, b = ((0.248, 0.34), (0.889, 0.965), (1.444, 1.53), (1.912, 1.99), (2.370, 2.45))[i % 5]
    return norm(fade(hp(fx.raw("type2", a, b), 260), 0.0006, 0.04), -3)


def shoe(i=0, semi=0.0, man=1.0):
    """One footfall on a terminal floor: the recorded heel, and the weight of the man in it."""
    a, b = ((0.965, 1.05), (1.872, 1.99), (2.396, 2.50), (1.475, 1.56))[i % 4]
    x = norm(fade(fx.head(semis(hp(fx.raw("step_tile", a, b), 260), semi), -14), 0.0005, 0.03), -3)
    t = tt(0.14)
    return mix([(lp(x, 5200), 0, 0), (fade(np.sin(phase(92 * (1 + 0.6 * np.exp(-t * 55)))) * np.exp(-t * 36), 0.001, 0.02) * man, -4, 0.001)])


def under(n):
    """The same note an octave down."""
    return n[:-1] + str(int(n[-1]) - 1)


# ---- composed here ------------------------------------------------------------------------------
def wall():
    c, four = Song(88, 16), Song(88, 4)
    bed("wall", 88, 7, 4, four, xf=0.12, amount=0.3, lv=-24, stereo=0.3)
    c.stem("bed")[:] = np.resize(four.stems["bed"], (c.n, 2))                   # his clock, and a drone on D and A
    c.note = four.note
    chords = [["D3", "A3", "F4", "E5"], ["C3", "A3", "F4", "D5"], ["Bb2", "F3", "A4", "D5"], ["Bb2", "F3", "A4", "E5"],
              ["G2", "Bb3", "D4", "A4"], ["G2", "Bb3", "D4", "E4"], ["A2", "E3", "D4", "G4"], ["A2", "E3", "C#4", "Bb4"],
              ["D3", "A3", "F4", "E5"], ["C3", "A3", "F4", "D5"], ["Bb2", "F3", "A4", "D5"], ["Eb3", "Bb3", "G4", "D5"],
              ["G2", "Bb3", "D4", "A4"], ["Bb2", "D4", "E4", "G4"], ["A2", "E3", "D4", "G4"], ["A2", "E3", "C#4", "Bb4"]]
    line = [("D2", "D2", "A1", "C#2"), ("C2", "C2", "A1", "B1"), ("Bb1", "Bb1", "F2", "A1"), ("Bb1", "Bb1", "F2", "Ab1"),
            ("G1", "G1", "D2", "F#1"), ("G1", "G1", "D2", "G#1"), ("A1", "A1", "E2", "G#1"), ("A1", "G2", "E2", "C#2"),
            ("D2", "D2", "A1", "C#2"), ("C2", "C2", "A1", "B1"), ("Bb1", "Bb1", "F2", "D2"), ("Eb2", "Eb2", "Bb1", "Ab1"),
            ("G1", "G1", "D2", "A1"), ("Bb1", "Bb1", "D2", "B1"), ("A1", "A1", "E2", "Bb1"), ("A1", "C#2", "E2", "C#2")]
    for b in range(16):
        c.play("strings", hall(strings(chords[b], c.sec(4.0), 780, 0.45, 0.7, 5, 0.008, b, 0.3), 2.0, 0.22, 0.25, tail=0.8), b * 4, -13.5)
        for (t, d), n in zip(((0, 1.2), (1.5, 0.42), (2.5, 0.42), (3.5, 0.40)), line[b]):
            c.play("bass", upright(n, c.sec(d), b * 4 + int(t)), b * 4 + t, -5 if t == 0 else -8.5, -0.06)
        c.play("drum", kick(0.4, 45, 7, 9), b * 4, -13)
        c.play("drum", kick(0.3, 52, 6, 14), b * 4 + 2.5, -19)
    m = box(c)
    c.ask("box", m, 0, g=-9, pan=-0.12)
    c.ask("box", m, 2, ("D5", "F5", "E5", "C6"), -10.5, 0.15)
    for t, n in ((12, "Bb5"), (13.5, "A5"), (14.5, "F5")):
        c.play("box", m(n), t, -13, 0.1)
    c.ask("box", m, 4, ("G5", "Bb5", "A5", "D6"), -10, -0.12)
    c.ask("box", m, 6, ("E5", "G5", "F5", "Bb5"), -10.5, 0.12)
    for t, n in ((28, "A5"), (29.5, "E5"), (30.5, "C#5")):
        c.play("box", m(n), t, -13, -0.05)
    c.ask("box", m, 8, ("D6", "F6", "E6", "A6"), -15, 0.3)
    for t, n in ((46.5, "D6"), (50.5, "A5"), (54.5, "E6"), (62.5, "Bb5"), (63.5, "C#6")):
        c.play("box", m(n), t, -16, -0.3)
    s = c.sec
    ghost = theremin([("D4", s(2)), ("F4", s(1)), ("E4", s(2)), ("A4", s(9.5))], 0.13, 0.011, 0.6)
    answer = theremin([("G4", s(2)), ("Bb4", s(1)), ("A4", s(2)), ("D5", s(5.5)), ("C#5", s(4.5))], 0.13, 0.012, 0.6)
    for x, b in ((ghost, 32), (answer, 48)):
        c.play("ghost", hall(lp(x, 2600), 2.4, 0.5, 0.25, tail=1.4), b, -22, 0.22)
    r = np.random.default_rng(4)
    for b0 in (3, 7, 11, 14):                                                    # he is typing something
        for i in range(int(r.integers(5, 9))):
            c.play("desk", hall(key(int(r.integers(0, 5))), 0.6, 0.18, tail=0.2), b0 * 4 + 1.5 + i * 0.25, -12 - r.uniform(0, 5), 0.45)
    c.air(-56)
    return c, dict(press=1.8, warm=1.2)


def signal():
    c = Song(64, 8)
    n = c.n
    for ch, sd, a, b in ((0, 21, 2, 5), (1, 22, 3, 7)):
        c.stem("static")[:, ch] = rooms.ring(n, sd, rooms.band(300, 3000, -0.3)) * (1 + 0.4 * c.turn(a, ch * 2) + 0.25 * c.turn(b, 1.2)) * gain(-37)
    old = hp(np.tile(load(RAW.parent / "sfx" / "radio.mp3", 1), 8)[:n + SR], 300)
    c.stem("static")[:] += wide(seam(np.stack([old, old], axis=1), SR).mean(axis=1), side=0.5) * gain(-9)
    for f0, sp, cyc, p, pan, g in ((910, 260, 1, 0, -0.5, -33), (1490, 420, 2, 2.0, 0.6, -36), (640, 90, 3, 4.0, 0.2, -34)):      # carriers drifting past each other
        ph = phase(f0 + sp * c.turn(cyc, p) + 6 * c.turn(31, p))
        ph *= np.round(ph[-1] / TAU) * TAU / ph[-1]
        c.play("whistle", np.sin(ph) * np.maximum(0, 0.3 + 0.7 * c.turn(cyc + 1, p + 1)) ** 2, 0, g, pan)
    c.play("strings", strings(["D2", "A2", "D3"], c.sec(32), 420, 2.0, 1.5, 5, 0.006, 3, 0.5), 0, -11)
    c.play("strings", hall(strings(["Eb4", "A4"], c.sec(8), 900, 3.5, 3.0, 5, 0.009, 8), 2.6, 0.4, 0.2, tail=1.5), 16, -21)
    for b in range(8):
        c.play("pulse", boom(0.9, 62, 40, 4.5), b * 4, -9)
        c.play("pulse", boom(0.6, 58, 38, 7), b * 4 + 0.5, -15)
    r = np.random.default_rng(3)

    def tooth(nm):                                                               # the station's call sign: the same music box, heard over the air
        x = musicbox(nm, 1.4, 0.8, 2.2, seed=int(r.integers(1, 99)))
        i = np.arange(len(x))
        x = resample_at(np.concatenate([x, np.zeros(200)]), i + 18 * np.sin(TAU * 0.9 * i / SR + r.uniform(0, 6)) + 20)
        return hall(wireless(x, 480, 3100, 2.2), 1.9, 0.28, 0.25, tail=1.0)
    for b, notes, g in ((0, ("D5", "F5", "E5", "A5"), -14), (1, ("D5", "F5", "E5", "A5"), -18), (4, ("D5", "F5", "E5", "A5"), -14), (5, ("D5", "F5", "E5", "Bb5"), -17), (7, ("G4", "Bb4", "A4", "D5"), -18)):
        c.ask("box", tooth, b, notes, g, 0.05)
    for at in (8.5, 24.5):                                                       # between the calls somebody keys one word in Morse, over and over: BED
        for ch in "-... . -..":
            if ch == " ":
                at += 0.25
                continue
            d = 0.375 if ch == "-" else 0.125
            x = fade(np.sin(TAU * hz("A5") * tt(c.sec(d) * 0.9)), 0.004, 0.006)
            c.play("key", hall(wireless(x, 500, 2600, 1.6), 1.2, 0.2, 0.2, tail=0.4), at, -29, -0.35)
            at += d + 0.125
    return c, dict(press=1.6, warm=1.2, target=-18.5)


def reality():
    """The facts, said plainly. The motif is there, and this time every phrase of it is answered."""
    c = Song(72, 8)
    s = c.sec
    ch = [("D2", "A2", "F3", "C4"), ("Bb1", "F2", "D3", "A3"), ("F2", "C3", "A3", "E4"), ("C2", "G2", "E3", "D4"),
          ("G1", "D2", "Bb2", "A3"), ("Bb1", "F2", "D3", "C4"), ("A1", "E2", "D3", "G3"), ("D2", "A2", "D3", "F#3")]
    for b, (ro, fi, x, y) in enumerate(ch):
        for t, nm, g in ((0, ro, -8), (0, fi, -13), (1, x, -14), (2, y, -14), (3, x, -16)):
            c.play("piano", hall(felt(nm, 3.2, 0.35, b * 5 + int(t)), 1.4, 0.15, 0.3, tail=0.6), b * 4 + t, g, -0.1 + 0.05 * t)
        c.play("strings", hall(strings([fi[:-1] + "3", y], s(4), 700, 0.9, 1.1, 5, 0.006, b, 0.25), 2.2, 0.3, 0.25, tail=1.0), b * 4, -19)
        c.play("bass", upright(ro, s(2.6), b, 0.3), b * 4, -12)
    mel = [(0, "D5"), (1, "F5"), (1.5, "E5"), (2.5, "A5"), (5, "G5"), (6, "F5"), (7, "D5"), (8, "A4"), (9, "C5"), (9.5, "B4"), (10.5, "E5"), (13, "D5"), (14, "E5"), (15, "G5"),
           (16, "Bb4"), (17, "D5"), (17.5, "C#5"), (18.5, "F5"), (21, "E5"), (22, "D5"), (23, "C5"), (24, "A4"), (25, "D5"), (25.5, "C#5"), (26.5, "E5"), (28, "A4"), (29, "D5")]
    for i, (t, nm) in enumerate(mel):
        c.play("piano", hall(felt(nm, 2.4, 0.5, 60 + i), 1.6, 0.2, 0.35, tail=0.7), t, -8, 0.08)
    c.play("box", hall(musicbox("D6", 1.6, 0.8, 0.6, 3), 1.8, 0.3, tail=0.9), 29, -20, 0.2)
    c.air(-60, crackles=6)
    return c, dict(press=1.5, warm=1.1, target=-18.0, v=0.84)


def muzak():
    """Aisle nine, three in the morning: the question as a bossa nobody asked for, off a tape that has run since the shop opened.
    It sags and catches itself, and once it stops for a bar. What beats underneath was never on the tape."""
    c = Song(116, 24)
    s, r = c.sec, np.random.default_rng(31)
    book = [b.split() for b in (                                                 # bass, its fifth, and what the piano holds
        "F2 C3 A3 C4 E4 G4", "D2 A2 F3 A3 C4 E4", "G2 D3 Bb3 D4 F4 A4", "C2 G2 Bb3 D4 E4 A4", "A2 E2 G3 C4 E4 A4", "D2 A2 F#3 C4 F4 A4", "G2 D2 Bb3 D4 F4 G4", "C2 G2 Bb3 Db4 E4 G4",
        "Bb2 F2 A3 C4 D4 F4", "Bb2 F2 G3 Db4 F4 Bb4", "A2 E2 G3 C4 E4 G4", "D2 A2 F#3 C4 Eb4 A4", "G2 D2 Bb3 D4 F4 A4", "C2 G2 Bb3 D4 F4 G4", "E2 Bb2 G3 Bb3 D4 E4", "A2 E2 G3 C#4 F4 Bb4",
        "D2 A2 F3 A3 C4 E4", "C2 G2 E3 A3 C4 F4", "Bb2 F2 Ab3 D4 F4 G4", "A2 E2 G3 C#4 F4 Bb4", "A2 E2 G3 C#4 F4 Bb4", "G2 D2 Bb3 D4 F4 A4", "C2 G2 Bb3 D4 F4 G4", "C2 G2 Bb3 Db4 E4 G4")]

    def late(t):
        return t + r.normal(0, 0.007)
    for b, (ro, fi, *ch) in enumerate(book):
        nxt = book[(b + 1) % 24]
        for t, n, d, g in ((0, ro, 1.35, 0), (1.5, fi, 0.4, -4), (2, fi, 1.35, -1.5), (3.5, nxt[0], 0.4, -4)):
            c.play("bass", upright(n, s(d), b * 4 + int(t), 0.6), late(b * 4 + t), g)
            c.play("kit", kick(0.26, 56, 5, 17), b * 4 + t, 1 + 1.5 * g)
        for t, d, g in (((0, 0.9, 0), (1.5, 0.3, -3.5), (3, 0.65, -2)) if b % 2 == 0 else ((0.5, 0.8, -1), (2, 0.35, -3.5), (3.5, 0.45, -1))):
            for i, n in enumerate(nxt[2:] if t == 3.5 else ch):
                c.play("keys", tines(n, s(d), 0.62 + g * 0.05, i), late(b * 4 + t) + i * 0.012, g, -0.25 + 0.12 * i)
        for t in ((0, 1.5, 3) if b % 2 == 0 else (1, 2.5)):
            c.play("kit", rim(b), late(b * 4 + t), 0, 0.35)
        for i in range(16):
            tap = i in ((4, 10, 12, 14, 15) if b in (3, 7, 13, 23) else (4, 12))                               # a small roll now and then: somebody was paid for this
            x = brush(0.13, i + b, 0.7) if tap else brush(0.085 if i % 2 else 0.125, i + b % 3)
            c.play("kit", x, late(b * 4 + i / 4), (0.5 - 2.5 * (i > 12) if tap else (-4.5, -12, -7.5, -10)[i % 4]) + r.uniform(-1, 1), -0.3)

    def tune(n, at, d, g=0.0):                                                   # vibraphone and electric piano in unison: the sound of waiting
        c.play("tune", vibes(n, 1.5, 4.8), late(at), g, 0.15)
        c.play("tune", tines(n, s(d), 0.75, 3), late(at), g - 1, 0.0)
    for b, ns in ((0, "D5 F5 E5 A5"), (2, "G5 Bb5 A5 D6"), (4, "E5 G5 F5 C6"), (6, "D5 F5 E5 Bb5"), (12, "D5 F5 E5 A5"), (16, "D5 F5 E5 A5"), (18, "D5 F5 E5 Ab5"), (22, "G5 Bb5 A5 D6")):
        for t, n, d, g in zip(ASK, ns.split(), (0.9, 0.45, 0.9, 1.6), (2.5, 0, 0, 0.5)):
            tune(n, b * 4 + t, d, g)
    for i, n in enumerate("E5 G5 Bb5 Db6 C6 Bb5 G5 E5".split()):                 # the run back to the top
        tune(n, 28 + i / 2, 0.45, -3.5)
        tune(n, 92 + i / 2, 0.45, -3.5)

    def pair(at, line, stem="flutes", g=0.0):                                    # two flutes in thirds. They cannot help it
        for w in line.split():
            ns, d = w.split(":")[0].split("/"), float((w + ":.5").split(":")[1])
            for k, n in enumerate(ns):
                x = flute(n, s(d) * 0.94, int(at * 4) + k) if stem == "flutes" else tines(n, s(d) * 0.8, 0.7, 2)
                c.play(stem, x, at + 0.01 * k, g - 1.5 * k, -0.15 - 0.2 * k)
            at += d
    pair(5.5, "C6/A5 Bb5/G5 A5/F5 G5/E5 A5/F5", "keys", 1.5)
    for at, line in ((13.5, "D6/Bb5 C6/A5 Bb5/G5 A5/F5 Bb5/G5"), (21.5, "C6/A5 Bb5/F#5 A5/F#5 Ab5/F5 G5/Eb5"), (53.5, "D6/Bb5 C6/A5 Bb5/G5:1.5"),
                     (32, "A5/F5:2.5 G5/D5 F5/D5:1 G5/Db5:2.5 F5/Db5 Db5/Bb4:1 E5/C5:2.5 G5/E5 C6/A5:3 Bb5/F#5 A5/F#5:1.5"), (56, "G5/E5:2.5 A5/F5 Bb5/G5:1 A5/F5:2 G5/E5 F5/C#5:1.5"),
                     (69.5, "C6/Ab5 Bb5/F#5 A5/F5 G5/Eb5 A5/F5"), (76, "C#6/F5:4"), (85.5, "A5/F5 Bb5/G5 C6/A5 D6/Bb5:1")):
        pair(at, line)
    c.stems["keys"] *= 1 + 0.16 * np.stack([c.turn(258), -c.turn(258)], axis=1)     # the piano's own tremolo, side to side
    c.weigh(bass=-21, keys=-25, kit=-20.5, tune=-26, flutes=-27.5)
    y = sum(c.stems.pop(k) for k in ("bass", "keys", "kit", "tune", "flutes"))
    c.stem("tape")[:] = ceiling(tape(y, c.spb, ((44, 1.6, -55), (59, 2.6, -150), (70, 1.5, -70)), (76.6, 84)))             # the shop rings on when the tape has stopped

    for i in range(192):                                                         # under the floor
        arc = np.interp(i / 8, [0, 4, 8, 12, 16, 19, 21, 22.5, 24], [0.10, 0.18, 0.36, 0.58, 0.8, 1.0, 1.0, 0.5, 0.10])
        c.play("floor", synthbass("D2", s(0.3), 95 + 420 * arc ** 1.5, 1.2 + 2.6 * arc, 0.05, i), i / 2, -11 + 11 * arc + (0, -5, -2.5, -5, -1, -5, -2.5, -4)[i % 8])
        if i % 2 == 0:
            c.play("floor", kick(0.34, 37, 4 + 3 * arc, 9), i / 2, -11 + 10 * arc - (0 if i % 8 == 0 else 2))
        for k in range(2):
            c.play("frost", lp(hat(0.035, (i * 2 + k) % 19, 6000), 8000, 2), i / 2 + k / 4, -14 + 14 * arc + ((0, -7), (-3, -7))[i % 2][k] + r.uniform(-1, 1), 0.35 * (-1) ** i)
    c.ask("lid", lambda k: hall(lid(k), 1.7, 0.3, 0.3, tail=0.8), 20, range(4), 0, 0.2)                                # and while the tape is quiet, somebody asks from inside
    c.weigh(floor=-20, frost=-34, lid=-20)
    c.air(-53, 1500, 7000, 61, 5)
    c.lean(0.4)
    return c, dict(press=1.8, warm=1.2)


def gate():
    """Gate 13, nobody there. The chime asks the question, one man walks through it with a suitcase. Every four bars there are twice as
    many of him: they sing his tune a bar behind, then a beat behind, until nobody else fits. He stops. So do they. Nearly."""
    c = Song(124, 24)
    s, r, t = c.sec, np.random.default_rng(13), np.arange(c.n) / c.spb
    ask = ((0, "D5", 1), (1, "F5", .5), (1.5, "E5", 1), (2.5, "A5", 1.5))
    line = ask + ((6, "G5", 1), (7, "F5", .5), (7.5, "C5", .5), (8, "A4", 1), (9, "C5", 1), (10, "E5", 1))                 # and a bar of nothing: a round for as many as you like

    def bell(n, d, far=0.3, k=0, sec=1.7):
        return hall(gong(n, sec, k), 2.6, far, 0.3, tail=1.4)

    @lru_cache(None)
    def him(n, d, k):                                                            # one of his voices
        return hall(doo(under(n), s(d) * 0.9, k * 31 + int(hz(n)), 0.5 + 0.12 * (k % 4)), 2.2, 0.2, 0.3, tail=1.0)

    def walk(stem, make, first, last, g, pan, *a):                               # he goes round, from one bar to another
        for b in range(first, last, 4):
            for at, n, d in line:
                if b * 4 + at < last * 4:
                    c.play(stem, make(n, d, *a), b * 4 + at, g, pan)
    for at, n, d in line:                                                        # alone, the chime comes back from every wall
        c.play("chime", hall(echo(gong(n, 1.9), s(0.75), 4, 0.5, 0.7), 2.8, 0.3, 0.3, tail=1.6), at, 0)
    walk("chime", bell, 4, 20, 1, 0.0)
    walk("round", bell, 5, 20, 0, -0.6, 0.5, 1, 1.3)
    walk("round", bell, 10, 20, 0, 0.6, 0.5, 2, 1.3)
    for k, (first, last, g, pan) in enumerate(((5, 12, -3, -0.4), (12, 20, 0, 0.1), (13, 20, -1, -0.5), (14, 20, -1, 0.5), (15, 20, -2, -0.8), (16, 20, -2, 0.8), (17, 20, -3, -0.25))):
        walk("him", him, first, last, g, pan, k)
    for q, (at, n, d) in ((q, x) for q in range(12) for x in ask if q + x[0] < 12):                  # no longer a bar behind: a beat
        c.play("chime" if q % 4 == 0 else "round", bell(n if q % 3 else n[0] + "6", d, 0.35, q % 5, 1.2), 80 + q + at, 1 if q % 3 else -1, (0, -0.6, 0.6, -0.3)[q % 4])
        for k in range(1 + q // 4):
            c.play("him", him(n, d, (q + 3 * k) % 7), 80 + q + at, -1, (0.5, -0.5, 0.8, -0.8, 0)[(q + k * 2) % 5])
    c.play("call", hall(wireless(mumble(s(3.4), 5), 480, 2700, 2.0), 2.8, 0.7, 0.3, tail=1.8), 12.3, 0, 0.25)

    # how many of him there are: each keeps his own time, his own side and his own weight
    feet = [[shoe(j, 0.9 * i - 3.6, (1.0, 0.35, 0)[min(2, i % 3)]) for j in range(4)] for i in range(9)]
    crowd = [(0, 0, 0, 4)] + [(4, 0.5, -0.45, 2), (8, 0.25, 0.5, 5), (8, 0.75, -0.2, 1)]
    crowd += [(12 if k < 4 else 16, (.5, 0, .25, .75)[k % 4] + r.uniform(-.045, .06), r.uniform(-.9, .9), (2, 5, 8)[k % 3]) for k in range(12)]
    for k, (first, late, pan, i) in enumerate(crowd):
        for q in range(first * 4, 92):
            c.play("steps", hall(feet[i][(q + k) % 4], 2.0, 0.2, 0.3, tail=0.8), q + late + r.normal(0, 0.006), (0 if k == 0 else -3 if k < 4 else -7.5) + (1 if q % 2 == 0 else 0), pan + 0.12 * (-1) ** q)
    for i in range(368):                                                         # the suitcase
        c.play("case", wheel(i % 23), i / 4, (0, -8, -3, -6)[i % 4] - (3 if i % 4 % 2 and i < 64 else 0) - r.uniform(0, 2), 0.2)
    for b, n in ((3, 10), (7, 14), (11, 20), (15, 26), (19, 32), (22, 40)):          # the board turns over when the number changes
        c.play("board", hall(flutter(n, s(1.4) / n / 1.25, b), 1.8, 0.25, 0.3, tail=0.8), b * 4 + 2.4, 0, 0.35 * (-1) ** b)

    chords = ["D2"] * 8 + ["Bb1 A4 D5", "Bb1 A4 D5", "G1 D5 G5", "G1 D5 A5", "D2 A4 E5", "Bb1 A4 D5", "G1 D5 G5", "A1 G4 E5", "D2 A4 E5", "C2 G4 D5", "Bb1 A4 D5", "A1 G4 E5", "Bb1 D5 A5", "C2 C5 G5", "A1 D5 A5"]
    for b, (ro, *up) in enumerate(x.split() for x in chords):
        full = np.interp(b, [0, 4, 8, 12, 16, 20, 22], [0, 0.15, 0.35, 0.55, 0.75, 0.9, 1.0])
        for i in range(8 if b >= 4 else 0):
            n = ro if i not in (3, 6) or b < 8 else ro[:-1] + str(int(ro[-1]) + 1)
            c.play("bass", synthbass(n, s(0.34), 120 + 420 * full ** 1.4, 1.5 + 1.8 * full, 0.05, i), b * 4 + i / 2, (0, -5, -2, -3, -1, -5, -2, -4)[i] + 5 * full - 5)
        if up:                                                                   # the hall itself, holding its breath
            c.play("pad", hall(hp(strings(up, s(4.0), 1300 + 1500 * full, 0.4, 0.6, 5, 0.008, b, 0.3), 700), 2.4, 0.4, 0.3, tail=1.0), b * 4, 10 * full - 10)
        for q in range(4):
            if up or q % 2 == 0:
                c.play("pulse", kick(0.32, 47, 8, 12) if up else boom(0.75, 66, 38, 5.5), b * 4 + q, -min(q, 1) if up else -1.5 - q / 2)
            if b >= 12:
                c.play("kit", hat(0.05, b * 3 + q, 5200), b * 4 + q + 0.5, -2, -0.25)
            if b >= 12 and q % 2:
                c.play("kit", brush(0.15, b * 4 + q, 1.0), b * 4 + q, 0, 0.1)
    c.sum()
    pump = 1 - 0.55 * np.exp(-(t % 1) * 5) * np.clip((t - 31) / 2, 0, 1) * (t < 92)                                        # everything leans back for the beat
    hush = np.where(t < 92, 1, np.exp(-(t - 92) * 2.4))
    for k in ("bass", "pad", "round", "him", "chime", "board", "case", "kit"):
        c.stems[k] *= (hush * (pump if k in ("bass", "pad", "round", "him") else 1))[:, None]
    for k in range(9):                                                           # everybody stops
        c.play("stop", hall(feet[k][k % 4], 2.8, 0.6, 0.35, tail=1.6), 92 + r.uniform(0, 0.07), -3, r.uniform(-0.8, 0.8))
    c.play("stop", hall(boom(1.3, 90, 36, 3.6), 2.4, 0.3, 0.2, tail=1.0), 92, 1)
    c.play("stop", hall(feet[1][1], 2.8, 0.5, 0.3, tail=1.4), 93.0, 8, 0.6)                                              # well
    c.play("steps", hall(feet[4][2], 2.0, 0.2, 0.3, tail=0.8), 94, 1, 0.12)
    c.play("steps", hall(feet[4][3], 2.0, 0.2, 0.3, tail=0.8), 95, 1, -0.12)
    c.weigh(chime=-22, round=-26, him=-26.5, steps=-23.5, case=-29.5, board=-28, bass=-22.5, pad=-29, pulse=-21, kit=-26, stop=-20, call=-27)
    c.stems["kit"] = around(c.stems["kit"], lambda z: lp(z, 11000, 2))
    c.air(-57, 1500, 8000, 71, 3)
    c.lean(0.4)
    return c, dict(press=1.8, warm=1.2)


def poly():
    """An interview room. The clock on the wall and the heart on the chart keep the same time, which no heart does. The question starts again
    and again and its last note never comes: the cluster leans toward it, almost gets there and sinks back.
    The pens scratch evenly here and nowhere jump: in the game a jump of the pens means a lie."""
    c = Song(84, 16)
    n, s, t = c.n, c.sec, np.arange(c.n) / c.spb                                 # t: the time in beats
    lean = np.zeros(n)
    for a, k in ((5, 0.80), (21, 0.88), (37, 1.0), (53, 1.08)):
        lean += k * np.interp(t, [a - 0.4, a + 1.6, a + 2.4, a + 6], [0, 1, 1, 0])
        c.play("low", boom(2.4, 58, 29, 1.7), a)
    lean = np.sin(lean * np.pi / 2.16) ** 2 * 1.08
    air = 0.5 - 0.5 * np.cos(TAU * t / 8 - 0.6)                                  # the room breathes, twice in four bars
    c.stem("cluster")[:] = held(["D4", "E4", "F4"], n, [-35 * lean, 40 * lean, 352 * lean], 560 + 120 * air + 1150 * lean, 3) * (0.26 + 0.20 * air + 0.75 * lean)[:, None]          # F leans up to A and stops short
    c.stem("drone")[:] = held(["D2", "A2", "D3"], n, [0 * t, 0 * t, -18 * lean], 230 + 90 * air, 5, spread=4) * (0.45 + 0.55 * air)[:, None]
    for b in range(64):
        c.play("clock", hall(tock(b % 2 == 1), 0.9, 0.16, 0.4, tail=0.3), b, 0 if b % 4 == 0 else -1.5, 0.3)
        if 32 <= b < 62:
            c.play("clock", hall(tock(b % 2 == 0, 3), 0.9, 0.2, 0.4, tail=0.3), b + 0.5, -9, 0.42)
        if b not in (6, 22, 38, 54, 63):                                         # while the cluster leans, it forgets a beat
            g = np.interp((b - 5) % 16, [0, 1, 2, 4, 10, 16], [-3, -2, 2, 1, -3, -3])
            c.play("heart", kick(0.42, 44, 7, 9), b, g)
            c.play("heart", kick(0.34, 41, 5, 11), b + 0.42, g - 5)
    draw = np.interp(t % 1, [.17, .21, .27, .31, .44, .49, .55, .62, .84, .90], [0, 1, 1, .5, .34, .22, .30, .14, .08, 0])         # up, down, and the notch: a pulse on paper
    even = np.sin(np.pi * ((t * 4) % 1)) * np.array([1, .5, .75, .5])[(t * 4).astype(int) % 4]
    c.play("pen", pen(draw, 5), 0, 0, -0.35)
    c.play("pen", pen(even, 6, 700, 2000), 0, -9, 0.35)
    for b0 in range(0, 64, 8):                                                   # somebody breathes, and holds it when it matters
        for a, d, f, g in ((0.4, 2.7, 1250, -2), (4.2, 3.3, 760, 0)):
            if not (b0 + a - 1 < 5 + 16 * int((b0 + a) // 16) < b0 + a + d):
                k = tt(s(d))
                x = lp(eq(noise(s(d), b0 + int(a)), "bp", f, 1.1), 2600) * np.sin(np.pi * (k / k[-1]) ** 0.8) ** 2
                c.play("breath", hall(x, 1.2, 0.2, 0.3, tail=0.4), b0 + a, g, -0.1)
    ask = [(at + b, nm, 0) for at, ns in ((0, "D6 F6 E6"), (16, "G5 Bb5 A5"), (32, "D6 F6 E6"), (48, "D6 F6 E6")) for b, nm in zip((0, 2, 3), ns.split())]
    for at, nm, g in ask + [(41.5, "Ab6", -5)]:                                  # an old piano with a music box above it, the last time only the box. The A flat is an answer, not the answer
        c.play("piano", hall(musicbox(nm, 1.9, 0.6, 1.4, int(at)), 2.4, 0.4, 0.3, tail=1.4), at, g - (4 if at >= 48 else 13), 0.25)
        if at < 48:
            c.play("piano", hall(felt(under(nm), 3.4, 0.4 + 0.03 * g, int(hz(nm))), 2.4, 0.3, 0.3, tail=1.4), at, g, -0.08)
    c.play("thin", hall(strings(["A5", "Bb5"], s(26), 3000, s(18), 1.2, 5, 0.006, 7), 2.4, 0.4, 0.4, tail=1.2), 32, 0, 0.2)
    c.weigh(cluster=-23, drone=-25, clock=-27, heart=-21.5, pen=-31, breath=-32, piano=-21, low=-24, thin=-34)
    c.air(-57, 1500, 8000, 81, 3)
    c.lean(0.25)
    return c, dict(press=1.6, warm=1.2)


def silent():
    """A carol everybody knows (Franz Xaver Gruber, 1818), in the wrong mode and too fast to sleep to: a waltz for an office at
    night. First the music box has it, over a bass that tiptoes. Then the lasers keep the time, a theremin sings along, and in
    every long note the box asks its own question instead. The last chord leans back to the top: nobody gets any peace."""
    c = Song(174, 36)                                                            # two rounds of 24 bars, three beats each
    s, r = c.sec, np.random.default_rng(24)
    # where it was major it is D minor now; where it came home it does not quite
    tune = [[("A5", 1.5), ("Bb5", .5), ("A5", 1), ("F5", 3)], [("A5", 1.5), ("Bb5", .5), ("A5", 1), ("F5", 3)], [("E6", 2), ("E6", 1), ("C#6", 3)], [("D6", 2), ("D6", 1), ("A5", 3)],
            [("Bb5", 2), ("Bb5", 1), ("D6", 1.5), ("C6", .5), ("Bb5", 1)], [("A5", 1.5), ("Bb5", .5), ("A5", 1), ("F5", 3)], [("Bb5", 2), ("Bb5", 1), ("D6", 1.5), ("C6", .5), ("Bb5", 1)], [("A5", 1.5), ("Bb5", .5), ("A5", 1), ("F5", 3)],
            [("E6", 2), ("E6", 1), ("G6", 1.5), ("E6", .5), ("C#6", 1)], [("D6", 3), ("F6", 3)], [("D6", 1.5), ("A5", .5), ("F5", 1), ("A5", 1.5), ("G5", .5), ("E5", 1)], [("D5", 6)]]
    book = [b.split() for b in (                                                 # bass, its fifth, what the strings hold
        "D2 A2 D4 F4 A4", "D2 A2 D4 F4 A4", "C2 A2 D4 F4 A4", "B1 F2 D4 F4 G#4", "A1 E2 C#4 E4 G4", "A1 E2 C#4 E4 Bb4", "D2 A2 D4 F4 A4", "D2 A2 C4 F4 A4",
        "G1 D2 Bb3 D4 G4", "G1 D2 Bb3 D4 F4", "D2 A2 D4 F4 A4", "Bb1 F2 D4 F4 A4", "G1 D2 Bb3 D4 G4", "G#1 D2 B3 D4 F4", "D2 A2 D4 F4 A4", "D2 A2 C4 F#4 Eb5",
        "A1 E2 C#4 E4 G4", "A1 E2 C#4 G4 Bb4", "D2 A2 D4 F4 A4", "Bb1 F2 D4 F4 Ab4", "A1 D2 D4 F4 A4", "A1 E2 C#4 G4 Bb4", "D2 A2 D4 F4 E5", "A1 E2 C#4 G4 Eb5")]
    bx, hi = box(c, 1.5, 3, 0.36, 1.5, 1.0, 0.18), box(c, 1, 3, 0.4, 1.2, 1.2, 0.3)
    for lap in (0, 1):
        o = lap * 72
        for m, bar in enumerate(tune):
            at = o + m * 6
            for n, d in bar:
                late = r.normal(0, 0.012)                                         # a spring that is almost run down
                c.play("box", bx(n), at + late, 0 if d > 1 else -2.5, -0.14)
                if d >= 1.5:
                    c.play("box", bx(under(n)), at + late + 0.02, -9, 0.1)
                if lap:                                                          # and somebody hums with it, in another room
                    c.play("ghost", hall(tines(under(n), s(d) * 0.9, 0.55, int(at)), 2.0, 0.35, 0.3, tail=0.8), at, -2, 0.3)
                at += d
        for b, (ro, fi, *ch) in enumerate(book):
            t, nxt = o + b * 3, book[(b + 1) % 24][0]
            walk = lap and b % 4 == 3
            c.play("bass", upright(ro, s(1.5 if not walk else 0.8), b, 0.6), t, 0)
            c.play("bass", upright(fi, s(0.5), b + 1, 0.4), t + (1.5 if lap else 2), -5)
            if walk:
                c.play("bass", upright(fi, s(0.6), b + 2, 0.5), t + 1, -3)
            if lap:
                c.play("bass", upright(nxt, s(0.35), b + 3, 0.35), t + 2.5, -7)
            for q in (1, 2):                                                      # the waltz: two light steps on the glass
                for i, n in enumerate(ch):
                    c.play("step", pizz(n, b * 3 + i + q, 0.22), t + q + i * 0.012, -1.5 * q, -0.3 + 0.25 * i)
            c.play("strings", hall(strings(ch, s(3.0), 620 + 260 * lap, s(0.9), 0.7, 5, 0.008, b, 0.3), 2.2, 0.28, 0.25, tail=0.9), t, 0)
            # bells on a harness that nobody is in
            for q, g in ((0, 0), (1, -6), (1.5, -8), (2, -4)) if lap else ((0, -2), (2, -6)):
                c.play("sleigh", sleigh(b * 4 + int(q * 2), 1.0), t + q, g, 0.38)
            c.play("drum", kick(0.34, 46, 7, 10), t, 0 if lap else -4)
            if lap:
                c.play("drum", kick(0.26, 52, 6, 15), t + 1.5, -7)
                for q in range(6):                                                # the grid: it ticks before it burns
                    c.play("tick", lp(hat(0.03, (b * 6 + q) % 23, 6400), 9000), t + q / 2, (0, -8, -4, -8, -3, -8)[q] + r.uniform(-1, 1), 0.2 * (-1) ** q)
                if b % 4 == 1:
                    c.play("drum", timpani(ro if ro[-1] == "2" else ro[:-1] + "2", 1.2, b), t + 2, -9)
    for lap, bars, g in ((0, (22,), -3), (1, (1, 3, 7, 11, 15, 22), -1)):         # in the long notes, his own question
        for b in bars:
            for q, n in zip(ASK, ("D6", "F6", "E6", "A6")):
                c.play("ask", hi(n), lap * 72 + b * 3 + q * 0.8 + (0 if b == 22 else 0.4), g, 0.34)
    c.play("song", hall(theremin([(n, s(d)) for bar in tune[8:] for n, d in bar], glide=0.12, seed=3), 2.4, 0.4, 0.3, tail=1.2), 72 + 48, 0, -0.25)
    c.play("song", hall(theremin([(n, s(d)) for bar in tune[2:4] for n, d in bar], glide=0.12, seed=4), 2.4, 0.4, 0.3, tail=1.2), 72 + 12, -3, -0.25)
    c.weigh(box=-20.5, bass=-20, step=-27, strings=-26.5, sleigh=-31, drum=-22, tick=-33, ask=-29, ghost=-29, song=-27)
    c.air(-55, 1500, 8000, 24, 6)
    c.lean(0.35)
    return c, dict(press=1.8, warm=1.2)


def ident():
    """Three and a half seconds of a news channel that does not exist."""
    c = Song(150, 1, loop=False, tail=1.95)
    r = np.random.default_rng(7)
    for i in range(24):                                                          # the teletype never stops
        c.play("tele", key(i * 3), i * 0.25 + 0.02, -6 - r.uniform(0, 5) - max(0, i - 15) * 1.8, 0.35 * (-1) ** i)
    hits = (("D3", "A3", "D4", "F4"), ("F3", "C4", "F4", "A4"), ("E3", "B3", "E4", "G4"), ("A3", "E4", "A4", "C#5"))
    for (b, d), nt in zip(((0, 0.8), (1, 0.4), (1.5, 0.8), (2.5, 1.2)), hits):
        c.play("brass", hall(brass(list(nt), c.sec(d) * 0.92, 3000, 0.018, int(b * 4)), 1.2, 0.18, 0.4, tail=0.4), b, -5)
        c.play("low", synthbass(under(nt[0]), c.sec(d) * 0.9, 500, 4), b, -7)
        c.play("low", kick(0.3, 50, 9, 12), b, -6)
        c.play("bell", musicbox(nt[2][:-1] + "6", 0.9, 1.2, seed=int(b * 2)), b, -13, 0.2)
    end = 4.0
    last = brass(["D2", "D3", "A3", "D4", "F4", "A4"], 1.15, 3600, 0.012, 9, 0.7)
    sag = 1 - 0.035 * np.clip((np.arange(len(last)) / SR - 0.75) / 0.7, 0, 1) ** 1.5          # the tape droops on the last chord
    last = resample_at(np.concatenate([last, np.zeros((400, 2))]), np.cumsum(sag))
    c.play("brass", hall(last, 1.8, 0.24, 0.4, tail=0.5), end, -3.5)
    c.play("low", boom(1.4, 95, 36, 3.2), end, -3)
    c.play("bell", hall(fx.combo()[0], 1.4, 0.3, tail=0.6), end, -8, 0.15)
    c.play("bell", vibes("D5", 1.5), end, -12)
    t = tt(c.sec(1.5))
    c.play("air", wide(fade(sweep(noise(c.sec(1.5), 4), 400 * 20 ** (t / t[-1]), "bp", 1.2) * (t / t[-1]) ** 2, 0.02, 0.01)), end - 1.5, -17)
    slam = norm(fx.raw("slam", 0.0, 0.5), -2)
    c.play("low", slam * np.exp(-np.arange(len(slam)) / SR * 5), end, -10)
    return c, dict(press=1.5, warm=1.2, target=-15.5, end=3.55)


def clear():
    """Dialled, ringing, connected."""
    c = Song(120, 1, loop=False, tail=0.75)
    for i, (a, b) in enumerate(((697, 1336), (770, 1477), (852, 1209), (941, 1336))):
        t = tt(0.062)
        c.play("line", wireless(fade(np.sin(TAU * a * t) + np.sin(TAU * b * t), 0.002, 0.004) * 0.3, 350, 3000, 1.5), i * 0.16, -7, -0.15)
    t = tt(0.30)
    c.play("line", wireless(fade((np.sin(TAU * 440 * t) + np.sin(TAU * 480 * t)) * 0.3, 0.01, 0.02), 350, 3000, 1.3), 0.72, -9, -0.1)
    c.play("line", norm(fade(fx.raw("select", 0.283, 0.47), 0.0006, 0.03), -1), 1.36, -8)
    go = 1.44                                                                    # somebody picks up: the question comes home, and the chord turns major
    for i, n in enumerate(("D3", "A3", "D4", "F#4", "A4")):
        c.play("warm", hall(felt(n, 1.5, 0.55, i), 1.3, 0.2, tail=0.4), go + 0.03 * i, -8)
    c.play("warm", hall(strings(["D3", "A3", "F#4", "E5"], 0.9, 2200, 0.05, 0.7, 5, 0.008, 2, 0.2), 1.6, 0.25, tail=0.4), go, -11)
    c.play("warm", boom(0.9, 90, 37, 4), go, -7)
    for b, n in ((0, "D5"), (0.33, "F#5"), (0.5, "E5"), (0.83, "A5"), (1.35, "D6")):
        c.play("box", hall(musicbox(n, 1.1, 1.1, 0.5, int(b * 9)), 1.4, 0.2, tail=0.4), go + b, -7.5, 0.12)
    return c, dict(press=1.4, warm=1.15, target=-16.0, end=2.62)


# ---- arranged over a recording ---------------------------------------------------------------------
def coldopen():
    c = Song(100, 8)
    bed("coldopen", 100, 0, 8, c, mode="ring", stereo=0.35, amount=0.7)
    c.stem("riser")[:] = lp(seam(riser(c.n + 4410, 2), 4410), 2400) * gain(-15)            # dread that keeps climbing and never gets there
    r = np.random.default_rng(5)
    for i in range(128):                                                         # the wire services, typing
        if r.uniform() < (0.75 if i % 16 < 11 else 0.2):
            c.play("tele", key(int(r.integers(0, 5))), i * 0.25, -8 - r.uniform(0, 7) + (3 if i % 4 == 0 else 0), -0.4 + 0.1 * r.uniform())
    for b in range(8):
        c.play("heart", kick(0.42, 43, 6, 8), b * 4, -9)
        c.play("heart", kick(0.35, 41, 5, 10), b * 4 + 0.55, -13)
    m = box(c, 0.75, 3, 0.42, 1.2)
    c.ask("box", m, 2, g=-14, pan=0.25)
    c.ask("box", m, 6, ("D5", "F5", "E5", "Bb5"), -14, 0.25)
    c.play("strings", hall(strings(["D5", "Eb5"], c.sec(28), 2600, 7, 2.5, 5, 0.006, 4), 2.2, 0.4, 0.4, tail=1), 2, -29)
    return c, dict(press=2.0, warm=1.25, lift=3.0)


def ep1():
    c = Song(124, 20)
    bed("ep1", 124, 0, 20, c, mode="ring", stereo=0.3, amount=0.55)
    for i in range(160):
        c.play("bells", sleigh(i % 13, 1.0 if i % 2 == 0 else 0.62), i * 0.5, -6 - (0 if i % 4 == 2 else 2.5), 0.22 * (-1) ** i)
    ice = box(c, 0.75, 5, 0.52, 1.1, 1.4, 0.2)
    for b, ns, g, p in ((0, ("D6", "F6", "E6", "A6"), -16, -0.2), (2, ("D6", "F6", "E6", "A6"), -19, 0.25), (8, ("D6", "F6", "E6", "A6"), -16, 0.2), (10, ("D6", "F6", "E6", "C7"), -19, -0.25),
                        (12, ("G5", "Bb5", "A5", "D6"), -15, -0.15), (16, ("D6", "F6", "E6", "A6"), -17, 0.0)):
        c.ask("ice", ice, b, ns, g, p)
    for b, d, ns in ((0, 4, ("A5", "D6")), (4, 3, ("A5", "D6")), (7, 1, ("G5", "C6")), (8, 4, ("A5", "D6")), (12, 3, ("Bb5", "D6")), (15, 1, ("G5", "C#6")), (16, 3, ("F5", "D6")), (19, 1, ("E5", "C6"))):
        x = strings(list(ns), c.sec(d * 4), 4200, 0.3, 0.25, 5, 0.007, b)
        tr = 0.55 + 0.45 * np.cos(TAU * np.arange(len(x)) / SR / c.sec(0.25))        # bows, shivering
        c.play("frost", hall(hp(x, 500) * tr[:, None], 2.0, 0.35, 0.5, tail=0.8), b * 4, -20)
    for b in (0, 8, 16):
        c.play("low", boom(1.6, 80, 34, 2.6), b * 4, -9)
    for b in (7, 15, 19):
        t = tt(c.sec(4))
        c.play("wind", wide(fade(sweep(noise(c.sec(4), b), 500 * 9 ** (t / t[-1]), "bp", 1.6) * (t / t[-1]) ** 2, 0.05, 0.02)), b * 4, -25)
    return c, dict(press=2.0, warm=1.2)


def ep2():
    c = Song(103.99, 12)
    bed("ep2", 103.99, 2, 12, c, t0=0.004, xf=0.14, amount=0.65)
    s = c.sec
    siren = theremin([("A4", s(3.4)), ("C5", s(1.8)), ("B4", s(2.8)), ("E5", s(7.0))], 0.42, 0.014, 0.8)            # the motif, as a siren two counties away
    c.play("siren", hall(lp(hp(siren, 350), 2300), 3.0, 0.75, 0.2, tail=2.2), 12, -24, 0.5)
    r = np.random.default_rng(9)
    for i in range(96):
        c.play("dust", hat(0.07, i % 17, 4800), i * 0.5 + (0.012 if i % 2 else 0), -13 - (4 if i % 2 == 0 else 0) - r.uniform(0, 2), -0.3)
    for b, n in ((3, 37), (7, 37), (11, 36)):
        c.play("low", boom(1.0, 75, n, 4), b * 4 + 2, -14)

    def twang(n):
        return hall(echo(drive(pluck(n, 1.3, 0.25, 0.6, 3), 2.0), s(0.5), 2, 0.3), 1.6, 0.35, 0.5, tail=0.8)
    c.ask("twang", twang, 7, ("A2", "C3", "B2", "E3"), -16, -0.35)
    c.ask("twang", twang, 11, ("D3", "F3", "E3", "A3"), -16, -0.35)
    return c, dict(press=1.8, warm=1.25)


def feed():
    c = Song(148 * 2 ** (0.15 / 12), 16)
    bed("feed", 148, 0, 16, c, xf=0.06, amount=0.5, semi=0.15)

    def note(n):                                                                 # a notification that will not stop
        x = musicbox(n, 0.5, 1.6, 0.4, 2)
        q = lp(fade(np.sign(np.sin(TAU * hz(n) / 2 * tt(0.11))) * np.exp(-tt(0.11) * 26), 0.001, 0.02) * 0.16, 5000)
        x[:len(q)] += q
        return echo(x, c.sec(0.75), 3, 0.42)
    for b, g in ((1, -18), (3, -15), (5, -18), (7, -15), (9, -18), (11, -15), (13, -18), (15, -14.5)):
        c.ask("ping", note, b, ("D6", "F6", "E6", "A6") if b % 4 == 3 else ("D5", "F5", "E5", "A5"), g, 0.35 if b % 4 == 1 else -0.35)
    modem, r = hp(fx.raw("exit", 0.2, 2.0), 500), np.random.default_rng(8)
    for b in (2, 6, 10, 14):
        for i in range(12):
            if r.uniform() < 0.62:
                k = int(r.integers(0, len(modem) - 4000))
                c.play("modem", fade(norm(modem[k:k + int(c.sec(0.22) * SR)], -6), 0.001, 0.004), b * 4 + i * 0.25 + 1, -19, r.uniform(-0.7, 0.7))
    g = fx.glitch()
    for i, b in enumerate((3.75, 7.75, 11.75, 15.5)):
        c.play("glitch", g[i % 3], b * 4, -17, 0.4 * (-1) ** i)
    for b in (0, 8):
        c.play("low", boom(0.9, 90, 38, 4), b * 4, -11)
    return c, dict(press=1.6, warm=1.15)


def moon():
    c = Song(72, 8)
    bed("moon", 72, 0, 8, c, mode="borrow", lead=4, xf=0.9, amount=0.55, stereo=0.35)
    m = box(c, 0.75, 6, 0.6, 2.0, 0.9, 0.3)
    c.ask("box", m, 0, g=-11, pan=-0.2)
    c.ask("box", m, 2, ("C5", "E5", "D5", "A5"), -15, 0.25)
    c.ask("box", m, 4, ("D6", "F6", "E6", "A6"), -18, 0.3)
    c.ask("box", m, 6, ("E5", "G5", "F5", "C6"), -15, -0.25)
    s = c.sec
    far = theremin([("A4", s(5)), ("D5", s(3)), ("C5", s(4)), ("Bb4", s(3.5))], 0.25, 0.010, 1.0)
    c.play("ghost", hall(lp(far, 1900), 3.2, 0.8, 0.2, tail=2.4), 16, -30, 0.4)
    for b, ns in enumerate((("A5", "E6"), ("A5", "D6"), ("G5", "C6"), ("A5", "D6")) * 2):
        c.play("dust", hall(hp(strings(list(ns), s(4), 5200, 1.4, 1.3, 5, 0.008, b), 900), 2.8, 0.5, 0.5, tail=1.4), b * 4, -29)
    for b in range(8):
        c.play("low", boom(1.5, 50, 36, 2.4), b * 4, -13)
    c.air(-55, 2500, 12000, 31, 5)
    return c, dict(press=1.6, warm=1.15)


def closed():
    c = Song(96 * 2 ** (1.06 / 12), 12)
    bed("closed", 96, 0, 12, c, mode="borrow", lead=6, xf=0.4, amount=0.6, semi=1.06, stereo=0.4, lv=-19)
    r = np.random.default_rng(12)
    g = fx.geiger()
    for b in range(12):                                                          # the counter: calm, calm, less calm, then not
        for _ in range(int(r.poisson((3, 3, 5, 14)[b % 4]))):
            c.play("geiger", g[int(r.integers(0, 4))], b * 4 + r.uniform(0, 4), -2 - r.uniform(0, 9), r.uniform(-0.6, 0.6))
        for i in (0.5, 1.5, 2.5, 3.0, 3.5):
            c.play("geiger", g[int(i * 2) % 4], b * 4 + i, -11, -0.25)
    rail = semis(hp(fx.raw("step_metal", 2.370, 2.60), 120), -14)
    for b, p in ((1.5, 0.5), (5, -0.5), (6.75, 0.3), (9.5, 0.6), (11, -0.4)):
        c.play("steel", hall(rail, 3.4, 0.9, 0.3, 8, 2.4), b * 4, -8, p)
    c.play("steel", hall(fade(fx.raw("metal_creak", 0.2, 1.55), 0.1, 0.4), 3.0, 0.6, 0.2, tail=2), 7.5 * 4, -2, -0.3)
    for b in (2, 6, 10):
        c.play("strings", hall(strings(["D4", "Eb4", "A4"], c.sec(5), 1100, 2.2, 1.8, 5, 0.010, b), 2.8, 0.45, 0.25, tail=1.4), b * 4, -20)

    def voice(n):
        x = strings([n, under(n)], c.sec(1.5), 1500, 0.03, 0.5, 3, 0.013, 5, 0.1).mean(axis=1)
        return hall(echo(x, c.sec(1.5), 3, 0.45), 2.4, 0.35, 0.25, tail=1.4)
    c.ask("synth", voice, 4, ("D4", "F4", "E4", "A4"), -16, 0.15, 2.0)
    c.ask("synth", voice, 8, ("D4", "F4", "E4", "Ab4"), -16, -0.15, 2.0)
    for b in (0, 4, 8):
        c.play("low", boom(2.0, 70, 30, 2.0), b * 4, -9)
    c.air(-54, 900, 9000, 41, 10)
    return c, dict(press=1.8, warm=1.25, lift=4.5)


def servers():
    c = Song(128 * 2 ** (-0.26 / 12), 16)
    bed("servers", 128, 4, 16, c, xf=0.05, amount=0.75, semi=-0.26, stereo=0.45, lv=-18)
    r = np.random.default_rng(16)
    for i in range(256):                                                         # sixteenths without mercy
        c.play("hats", hat(0.05 if i % 8 != 6 else 0.11, i % 23, 7200), i * 0.25, -7 + (0, -9, -4, -9)[i % 4] - r.uniform(0, 1.5), 0.28 * (-1) ** (i // 2))
    pent, pat = ("G5", "Bb5", "C6", "D6", "F6", "G6"), r.uniform(size=32) < 0.42
    for i in range(256):
        if pat[i % 32] and (i // 64) % 2 == 1:
            x = fade(np.sin(TAU * hz(pent[int(r.integers(0, 6))]) * tt(0.045)), 0.001, 0.01)
            c.play("data", echo(x, c.sec(0.75), 2, 0.35), i * 0.25, -25, r.uniform(-0.8, 0.8))

    def stab(n):
        return hall(strings([n, under(n)], c.sec(0.42), 2600, 0.006, 0.2, 5, 0.011, 3, 0.1), 1.5, 0.3, 0.3, tail=0.7)
    for b in (3, 7, 11, 15):
        c.ask("stabs", stab, b, ("G4", "Bb4", "A4", "D5") if b != 15 else ("G4", "Bb4", "A4", "Db5"), -12.5, 0.1)
    c.play("strings", hall(strings(["G2", "Db3", "G3"], c.sec(15), 800, 4.5, 1.2, 5, 0.01, 6), 2.2, 0.3, 0.2, tail=1), 32, -17)
    clank = semis(hp(fx.raw("step_metal", 1.842, 1.99), 300), -5)
    for b in range(16):
        c.play("steel", hall(clank, 1.1, 0.4, 0.4, tail=0.5), b * 4 + 2.75, -8, 0.4 * (-1) ** b)
    return c, dict(press=1.7, warm=1.3, lift=2.5)


def desk():
    c = Song(104, 12)
    bed("desk", 104, 0, 12, c, mode="borrow", lead=8, xf=0.2, amount=0.75, stereo=0.3, lv=-18, extra=(("pk", 73, 1.6, -5.0),))
    sw = 0.5                                                                     # the recording plays straight, whatever it was asked for
    st, knock, shred, page = fx.stamp(), fx.bump()[0], fx.shred()[0], fx.page()
    staple = mix([(norm(fx.raw("select", 0.295, 0.45), -2), 0, 0), (semis(knock, 5), -9, 0)])
    for b in range(12):
        c.play("office", st[b % 2], b * 4, -7)
        c.play("office", st[(b + 1) % 2], b * 4 + 2 + sw, -10)
        for t in (1, 3):
            c.play("office", hall(staple, 0.5, 0.2, tail=0.2), b * 4 + t, -11, 0.15)
        if b % 4 == 1:
            for i, t in enumerate((2.0, 2.25, sw + 2, 2.75, 3.0, 3.25, sw + 3)):
                c.play("office", key(i), b * 4 + t, -15 + i * 0.6, 0.4)
        if b % 4 == 2:
            c.play("office", page[b % 2], b * 4 + sw, -13, -0.4)
    for b in (3, 11):
        c.play("office", fade(shred[int(0.15 * SR):int(1.25 * SR)], 0.03, 0.25), b * 4 + 1.9, -14, -0.3)

    def dry(x):
        return hall(x, 0.8, 0.22, 0.4, tail=0.3)
    for b in range(12):
        for t in (1 + sw, 3 + sw):
            for n in (("F4", "A4") if b % 4 != 3 else ("E4", "Bb4")):
                c.play("pizz", dry(pizz(n, b)), b * 4 + t, -10.5, 0.3)
    beat = (0, 1, 1 + sw, 2 + sw)
    for b, ns in ((0, ("D4", "F4", "E4", "A4")), (2, ("D4", "F4", "E4", "C5")), (4, ("D5", "F5", "E5", "A5")), (6, ("D4", "F4", "E4", "A4")), (8, ("G4", "Bb4", "A4", "D5")), (10, ("D4", "F4", "E4", "Bb4"))):
        c.ask("pizz", lambda n: dry(pizz(n, 7, 0.45)), b, ns, -5, -0.25, rhythm=beat)
    for b, ns in ((5, ("A4", "C5", "B4", "E5")), (9, ("D5", "F5", "E5", "A5"))):
        c.ask("vibes", lambda n: dry(vibes(n, 0.9)), b, ns, -19, 0.2, rhythm=beat)
    return c, dict(press=1.8, warm=1.2)


def compound():
    c = Song(112, 16)
    bed("compound", 112, 0, 16, c, mode="borrow", lead=8, xf=0.25, amount=0.55, stereo=0.3)
    s = c.sec
    for b in (1, 5, 9, 13):                                                      # the bar where the bass steps on the wrong note
        for t, g in ((0.5, -20), (1.5, -23)):
            for i, n in enumerate(("D5", "F5", "Ab5", "B5")):
                c.play("vibes", hall(vibes(n, 1.4, 5.2), 1.8, 0.3, 0.35, tail=0.8), b * 4 + t + i * 0.012, g, 0.25)
    for b, last in ((2, "A5"), (10, "A5"), (14, "Ab5")):
        x = theremin([("D5", s(2)), ("F5", s(1)), ("E5", s(2)), (last, s(2.6))], 0.10, 0.013, 0.5)
        c.play("ghost", hall(lp(x, 3000), 2.4, 0.5, 0.25, tail=1.4), b * 4, -22, -0.2)
    c.ask("vibes", lambda n: hall(vibes(n, 1.2), 1.5, 0.25, tail=0.6), 6, ("D5", "F5", "E5", "A5"), -19, 0.3)
    r = np.random.default_rng(18)
    for i in range(128):
        c.play("rain", hat(0.03 + 0.05 * r.uniform(), i % 29, 6500), i * 0.5 + 0.25 + r.uniform(-0.01, 0.01), -15 - r.uniform(0, 5), r.uniform(-0.7, 0.7))
    for b, ns in ((4, ("D3", "A3", "C4", "F4")), (6, ("D3", "A3", "C4", "E4")), (12, ("D3", "A3", "C4", "F4")), (14, ("D3", "Ab3", "C4", "E4"))):
        c.play("strings", hall(strings(list(ns), s(7.6), 900, 1.8, 0.8, 5, 0.008, b), 2.0, 0.3, 0.25, tail=0.8), b * 4, -20)

    def skin(f):
        t = tt(0.22)
        return hall(fade(drive(np.sin(phase(f * (1 + 0.4 * np.exp(-t * 40)))) * np.exp(-t * 13), 1.5), 0.001, 0.03) * 0.6, 0.7, 0.15, tail=0.2)
    for b in range(16):
        for t, f, g in ((0.75, 196, -20), (1.5, 147, -17), (2.75, 196, -20), (3.25, 220, -21), (3.5, 147, -17)):
            c.play("skins", skin(f), b * 4 + t, g, 0.35 if f > 150 else -0.3)
    return c, dict(press=2.2, warm=1.25)


def descent():
    c = Song(120, 16)
    x = bed("descent", 120, 0, 16, c, mode="borrow", lead=8, xf=0.35, amount=0.5, stereo=0.25)
    # the tape goes bad on the way down: the wobble grows from nothing, and on the last beat the motor gives up
    n, t, b = c.n, np.arange(c.n) / c.n, int(c.spb)
    grow = np.clip((t - 0.42) / 0.5, 0, 1) ** 1.4 * np.clip((1 - t) / 0.03, 0, 1)
    k = np.clip((np.arange(n) - (n - b)) / b, 0, 1)
    pos = np.arange(n) + grow * (95 * np.sin(TAU * 23 * t) + 55 * np.sin(TAU * 61 * t + 1)) - np.cumsum(k ** 1.5) * 0.85
    y = resample_at(np.concatenate([x[-300:], x, x[:300]]), pos + 300)
    y[-b:] *= (1 - 0.75 * k[-b:] ** 2)[:, None]
    c.stems["bed"] = y

    def ding(nm, d):
        return hall(musicbox(nm, d, 0.6, 0.3, 2) + 0.7 * vibes(nm, d), 1.2, 0.2, tail=0.6)
    c.play("ding", ding("A5", 1.3), 0, -19, 0.2)
    c.play("ding", ding("F#5", 1.6), 0.6, -20, 0.2)
    for b0, g in ((2, -16), (6, -17)):                                           # the motif on its best behaviour, in major
        c.ask("vibes", lambda nm: hall(vibes(nm, 1.6, 5.5), 1.4, 0.22, 0.35, tail=0.6), b0, ("D5", "F#5", "E5", "A5"), g, 0.15)
    m = box(c, 0.75, 4, 0.55, 1.4, 1.0, 0.3)
    c.ask("box", m, 10, ("D5", "F5", "E5", "A5"), -17, -0.2)                       # and then it stops pretending
    c.ask("box", m, 14, ("D5", "F5", "E5", "Ab5"), -15.5, -0.2)
    s = c.sec
    c.play("strings", hall(strings(["D2", "A2", "Eb3", "Ab3"], s(27), 700, s(20), 0.4, 5, 0.012, 9, 0.6), 2.4, 0.3, 0.2, tail=0.6), 36.5, -9)
    c.play("low", boom(2.4, 60, 28, 1.5), 48, -9)
    c.play("low", boom(1.6, 70, 28, 2.2), 56, -8)
    c.play("steel", hall(fade(semis(fx.raw("metal_creak", 0.2, 1.55), -5), 0.15, 0.5), 2.6, 0.5, 0.2, tail=1.4), 44, -1, -0.4)
    return c, dict(press=1.9, warm=1.2)


def boss():
    c = Song(150, 24)
    bed("boss", 150, 0, 24, c, mode="ring", amount=0.5)

    def horn(n):
        return hall(brass([n, under(n)], c.sec(0.62), 2600, 0.02, 4), 1.3, 0.2, 0.35, tail=0.5)
    for b, ns in ((1, ("D3", "F3", "E3", "A3")), (3, ("D3", "F3", "E3", "A3")), (5, ("D3", "F3", "E3", "A3")), (7, ("F3", "Ab3", "G3", "C4")), (11, ("D3", "F3", "E3", "Bb3")), (15, ("D3", "F3", "E3", "A3")), (19, ("D3", "F3", "E3", "Bb3")), (23, ("D3", "F3", "E3", "C#4"))):
        c.ask("brass", horn, b, ns, -9.5 if b < 8 else -11.5)
    for b in (0, 8, 16):
        c.play("low", boom(1.6, 95, 36, 2.6), b * 4, -9)
        c.play("low", hall(norm(fx.raw("slam", 0.0, 0.8), -2), 1.8, 0.2, tail=0.6), b * 4, -12)
    for b in range(24):
        c.play("bell", hall(musicbox("D6" if b % 4 else "D5", 0.6, 1.6, seed=b), 1.0, 0.2, tail=0.3), b * 4, -20, 0.4 * (-1) ** b)
    return c, dict(press=1.6, warm=1.15)


def ending():
    c = Song(72, 8)
    bed("ending", 72, 0, 8, c, mode="borrow", lead=4, xf=0.5, amount=0.6, lv=-18.5)
    m = box(c, 1.0, 3, 0.3, 1.6, 1.0, 0.18)
    c.ask("box", m, 0, ("F5", "A5", "G5", "C6"), -14, 0.2)                         # the motif in F, unhurried
    c.ask("box", m, 2, ("D5", "F5", "E5", "A5"), -15.5, 0.2)
    c.ask("box", m, 4, ("F5", "A5", "G5", "C6"), -15, 0.2)
    c.ask("box", m, 6, ("F5", "A5", "G5", "F5"), -13, 0.2)                         # and at last it comes home
    r = np.random.default_rng(20)
    for i in range(32):
        x = lp(hp(noise(0.24, i), 2200), 7500) * np.sin(np.pi * np.clip(tt(0.24) / 0.24, 0, 1)) ** 2
        c.play("brush", x, i + (0.02 if i % 2 else 0), -29 + (2.5 if i % 2 else 0) + r.uniform(-1, 1), -0.25)
    for b in range(8):
        c.play("bass", upright("F1" if b % 4 != 3 else "C2", c.sec(2.2), b, 0.25), b * 4, -13)
        c.play("strings", hall(strings(["A4", "C5", "E5"] if b % 2 == 0 else ["A4", "C5", "G5"], c.sec(4), 1500, 1.2, 1.2, 5, 0.006, b, 0.2), 2.0, 0.35, 0.3, tail=1), b * 4, -26)
    c.air(-55, 1800, 11000, 51, 8)
    return c, dict(press=1.5, warm=1.1, target=-18.0)


def crawl():
    """His own overture. A pedal point, kettledrums, and a theremin that has been asked to calm down."""
    c = Song(95.347, 11, loop=False, tail=1.6)
    x = np.concatenate([load(RAW / "crawl.mp3"), np.zeros((SR * 2, 2))])[:c.n]
    t = np.arange(len(x)) / SR
    # the theremin sits between 600 and 1000 Hz and is far too proud of itself: turn that band down whenever it takes over
    b = eq(x, "bp", 770, 1.1)
    over = np.maximum(0, 10 * np.log10(ss.lfilter([0.0004], [1, -0.9996], np.mean(b ** 2, axis=1)) + 1e-9) + 27)
    x = x + b * (gain(-np.minimum(over * 0.75, 8.5)) - 1)[:, None]
    x = x * gain(np.interp(t, [0, 9.6, 10.3, 30], [4.5, 4.5, 0.0, 0.0]))[:, None]
    h, moved = balance(x, 0.5)
    x = ss.fftconvolve(x, h[:, None], axes=0)[2048:2048 + c.n]
    c.stem("bed")[:] = wide(x, side=0.3) * gain(-17 - lufs(x))
    c.note = f"eq {moved}"
    s = c.sec

    def pedal(d, notes, g0, g1):
        u = tt(d)
        y = sum(a * np.sin(TAU * hz(nm) * k * u + k) for nm in notes for k, a in ((1, 1), (2, .5), (3, .25), (4, .2), (6, .1), (8, .08)))
        return wide(fade(y * (1 + 0.06 * np.sin(TAU * 5.8 * u)) * np.interp(u, [0, d], [g0, g1]) * 0.12, 0.08, 0.25), side=0.4)
    c.play("organ", pedal(s(16), ("Bb1", "F2"), 0.35, 1.0), 0, -9)
    c.play("organ", pedal(s(16), ("Bb1", "F2", "Bb2"), 0.9, 1.0), 16, -9)
    c.play("organ", pedal(s(11.4), ("Bb1", "F2", "Bb2", "D3"), 0.9, 1.25), 32, -8)
    for b in range(11):
        for t0, nm, d, g in ((0, "Bb1", 1.6, -9), (2, "F1", 1.2, -13), (3, "F1", 0.8, -16)):
            c.play("drums", hall(timpani(nm, d, b + 20 * t0), 1.8, 0.2, 0.3, tail=0.5), b * 4 + t0, g)
    for a, d, g in ((14, 2, -13), (30, 2, -13), (37.5, 2.5, -10)):                 # rolls into every big moment
        k = int(d * 12)
        for i in range(k):
            c.play("drums", timpani("F1" if a < 36 else "Bb1", 0.6, i), a + i / 12, g - 13 * (1 - i / k))
    for b in (16, 32, 40):
        c.play("drums", boom(1.8, 85, 34, 2.4), b, -8)
        c.play("cymbal", wide(fade(hp(noise(2.2, b), 3500) * np.exp(-tt(2.2) * 2.2), 0.004, 0.4), side=0.8), b, -24)
    c.play("brass", hall(brass(["Bb1", "Bb2", "F3", "Bb3", "D4", "F4", "Bb4"], s(3.4), 3400, 0.05, 6, 0.9), 2.4, 0.3, 0.4, tail=0.8), 40, -7)
    return c, dict(press=1.8, warm=1.2, target=-16.5, end=30.4)


CUES = {f.__name__: f for f in (wall, coldopen, crawl, ep1, ep2, feed, moon, closed, servers, desk, signal, compound, descent, boss, ending, reality, muzak, gate, poly, silent, ident, clear)}
SHIFT = {"ep2": -5, "servers": 5}                                                # semitones from D: pitched pickups follow the key of the song


def build(raw, out, only=()):
    global RAW
    RAW = pathlib.Path(raw)
    fx.RAW = RAW.parent / "sfx"
    pad, man = int(0.25 * SR), {}
    for name, f in CUES.items():
        if only and name not in only:
            continue
        c, m = f()
        y = c.sum()
        if not c.loop:
            y = fade(y[:int(m["end"] * SR)], 0.001, 0.35)
        z = master(y, c.loop, m.get("target", -17.0), m.get("press", 2.0), m.get("warm", 1.2), m.get("lift", 0.0))
        file = out / f"mus_{name}.mp3"
        if c.loop:
            encode(file, fade(np.concatenate([z[-pad:], z, z[:pad]]), 0.003, 0.003), 112)
            man[name] = {"f": file.name, "loop": 1, "s": 0.25, "w": join(file, 0.25, c.n / SR), "d": round(c.n / SR, 9), "bpm": round(c.bpm, 2)}
        else:
            z = np.concatenate([np.zeros((int(0.02 * SR), 2)), z, np.zeros((int(0.05 * SR), 2))])
            encode(file, z, 112)
            man[name] = {"f": file.name, "loop": 0, "s": 0, "d": round(len(z) / SR, 3), "bpm": round(c.bpm, 2)}
        if name in SHIFT:
            man[name]["k"] = SHIFT[name]
        if "v" in m:
            man[name]["v"] = m["v"]
        print(f"{file.name}  {len(z) / SR:.2f} s  {c.bpm:.1f} bpm  {lufs(np.concatenate([z, z]) if c.loop else z):.1f} LUFS  peak {true_peak(z):.1f}  {file.stat().st_size / 1024:.0f} KB\n     parts: {c.levels()}\n     {c.note}", flush=True)
    return man
