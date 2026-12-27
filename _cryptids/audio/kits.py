"""The sounds of the other creatures: the Beast of Bray Road, Medusa, the Minotaur.   nice -n 10 python3 -I _cryptids/audio/kits.py [NAME,NAME ... | bray | medusa | minotaur]   (then game_check.py KIT measures the result)
As in game.py nothing is synthesized: every sound is cut, tuned, filtered and laid over others out of recordings that their makers gave to the public domain. Tools and names of recordings are those of street.py and game.py.
Each creature has a tape of its own, so that only who plays it (or plays against it) has to fetch and unpack it: 70_sound.js does that by itself when WD.me.as or WD.rival.as says so.
Writes to cryptids/audio: game_bray.mp3 and .json, game_medusa.*, game_minotaur.* (single sounds), game_NAME.mp3 (the rounds), and its own part of game_credits.txt.
With names it only makes those and puts them as wav files into WORK/game_tools/try. The name of a creature makes that creature's tape alone (the credits then keep what the others had)."""
import importlib.util, json, pathlib, re, subprocess, sys
import numpy as np
from scipy import signal
sys.dont_write_bytecode = True; HERE = pathlib.Path(__file__).resolve(); sp = importlib.util.spec_from_file_location('game', HERE.with_name('game.py')); G_ = importlib.util.module_from_spec(sp); sp.loader.exec_module(G_); T_ = G_.T_
SR, WORK, OUT, NOW, USE, RAW, NEW, G, band, speed, rms, quiet, fade, trim, S, hits, norm, lay, lufs, wave, ring, even, over, raw, level, small, bend, rev, swell, cut, dark, tilt, like, still, strew, peak, follow, sing, O, K, E, boom, BFH, MW, SX, S2, WD, HT, MT, WS = (getattr(G_, n, None) or getattr(T_, n) for n in 'SR WORK OUT NOW USE RAW NEW G band speed rms quiet fade trim S hits norm lay lufs wave ring even over raw level small bend rev swell cut dark tilt like still strew peak follow sing O K E boom BFH MW SX S2 WD HT MT WS'.split())
old = T_.find
def find(k):
    """one more place: lav: what the owner of the third collection recorded herself (a dog that is angry)"""
    w, n = k.split(':', 1)
    if w == 'lav': assert 'CC0 1.0' in (NEW / 'lav' / 'LICENSE').read_text(errors='replace'); return str(NEW / 'lav' / (n + '.ogg')), n + '.ogg', 'lavenderdotpet', 'https://github.com/lavenderdotpet/CC0-Public-Domain-Sounds', 'CC0 1.0'
    return old(k)
T_.find = find
FW, FA, CL = 'fantasy-weapons-and-apparel-sfx-library/', 'fantasy-accessory-sfx-library/', '202-more-sound-effects/'; RT, V1 = 'bg:Retail Therapy/', 'vq:VSCO 1 Percussion/'
B = {}; KIT = {}; ORDER = []; LIFE = {}; KEEP = set(); ROUNDS = {}; WHO = {}; WIDE = set()
def of(kit):
    def f(g): ORDER.append((kit, g)); return g
    return f
def put(kit, name, takes, life, keep=False, who=None, wide=False): B[name] = takes; KIT[name] = kit; LIFE[name] = life; keep and KEEP.add(name); who and WHO.update({name: who}); wide and WIDE.add(name)     # who: m1, w2 ... for each take. wide: in one's own ears these are two. life: LUFS at `near` meters, near, how far it carries, how much the pitch may wander. In one's own ears it is as loud as at `near`: what a creature shouts itself is therefore given for a greater distance (-15 at 14 m is -9 at 7 m)
def voice(k, about, dn=8, lo=180, hi=None, a=0, d=None): x = band(quiet(T_.load(k, a, d), dn), lo, hi); return x, follow(x, about)
def wob(m, seed, deep=.008, rate=5.5, rough=.006):
    """a melody that a living throat sings: a slow tremble and some unrest"""
    L = m[-1][0]; t = np.arange(0, L + .01, .02); q = np.random.default_rng(seed); return list(zip(t, np.interp(t, *zip(*m)) * (1 + deep * np.sin(2 * np.pi * rate * t + seed) * np.clip(t * 1.5, 0, 1) + rough * np.convolve(q.normal(0, 1, len(t)), np.ones(5) / 5, 'same'))))
def hall(x, sec=1.5, db=-9, lo=180, hi=1800, pre=.05):
    """what comes back from houses, trees and the evening when something loud was far away: the sound rolled through a stretch of a recorded storm that dies away (single echoes, laid over each other, ring like a guitar)"""
    n = int(sec * SR); h = band(T_.load('esc:5-117773-A', .3, 3.2)[:n], lo, hi) * np.exp(-np.arange(n) / n * 4.6); h[:int(pre * SR)] = 0; y = np.concatenate([x, np.zeros(n)]); w = signal.fftconvolve(x, h)[:len(y)]; w = np.pad(w, (0, len(y) - len(w))); return y + w * G(db) * np.sqrt((x ** 2).mean() / ((w[:len(x)] ** 2).mean() + 1e-12))

# ---------- the Beast of Bray Road ----------
@of('bray')
def howls():
    """the howl: a dog that whines, two phrases of it, slowed to half and bent onto the melody of a wolf, which breaks upward in the middle; under it the same an octave deeper, and a growl in the throat.
    A machine that names sounds decided about the mixture: with more than this under it, it heard a theremin or a whale"""
    SAD = 'oga:dog-sounds/Sad Dog'; one = voice(SAD, ((.88, 960), (.95, 882), (1.1, 860), (1.2, 760), (1.3, 711), (1.55, 711)), 16, 380); two = voice(SAD, ((1.75, 816), (1.85, 816), (1.95, 760), (2.05, 735), (2.2, 780), (2.35, 770), (2.45, 750), (2.55, 690), (2.62, 740)), 16, 380)
    snarl = lambda n, r=.5: dark(cut('oga:dog-snarl-grunt-grumble/' + n, 0, .7, r, 60, 2600, 0, .05, .5), ((0, 1800), (1.2, 700)))
    H = []
    for n, (m, a, b, w, other) in enumerate([(((0, 190), (.25, 330), (.46, 352), (.54, 425), (1.15, 418), (1.55, 360), (1.9, 280), (2.2, 215)), two, one, 'dog-snarl', None), (((0, 184), (.26, 320), (.48, 341), (.56, 412), (1.2, 405), (1.61, 349), (1.98, 272), (2.29, 209)), one, two, 'dog-growl', -10), (((0, 175), (.18, 300), (.7, 318), (.8, 400), (1.35, 395), (1.75, 330), (2.05, 255), (2.3, 195)), two, one, 'dog-grumble', None)]):
        m = wob(m, 7, .005, 5, .004); half = [(t, f / 2) for t, f in m]; H.append(fade(lay((0, sing(*a, m, .45), 0), (0, sing(*b, half, .5), -12), (0, sing(*a, half, .5), -15), (0, snarl(w), -13), *([(.04, sing(*b, [(t, f * 1.008) for t, f in m], .45), other)] if other else [])), .02, .4))
    put('bray', 'howl', H, (-15, 14, 700, .02)); put('bray', 'howl_far', [fade(hall(band(x, *b), .9, -16, *h), .02, .5) for x, b, h in zip(H, ((150, 3600), (110, 2400), (150, 3600)), ((300, 3000), (180, 1800), (300, 3000)))], (-13, 20, 1000, .02))
@of('bray')
def growls():
    """short growls and a snarl: two dogs (one of them angry, so near that one hears its throat), slowed to half or more, a bear far under them"""
    P = 'dog-snarl-grunt-grumble/'; d = lambda k, r, hi=5200: cut('oga:' + P + k, 0, 1.4, r, 45, hi, 0, .03, .2); ang = lambda k, a, n, r=.55: cut('lav:angerdog/angerdog%d' % k, a, n, r, 60, 6500, 8, .05, .2); bear = lambda n, r: O('bear-growls/bear_0%d' % n, r=r, d=1.2, lo=45, hi=800, i=.05, o=.4, th=-30, tail=-40)
    put('bray', 'growl', [fade(lay(*x)[:int(1.35 * SR)], .03, .35) for x in (((0, ang(5, 3., .8, .7), 0), (.0, d('dog-snarl', .58), -5), (0, bear(1, .55), -13)), ((0, ang(6, 3.2, .72, .55), 0), (.03, d('dog-growl', .5), -4), (0, bear(2, .5), -14)), ((0, ang(3, .95, .6), 0), (.02, d('dog-grumble', .52), -5), (.05, bear(1, .5), -13)), ((0, d('dog-growl', .5), 0), (.02, ang(2, 2.35, .8, .6), -3), (0, bear(2, .55), -14)))], (-20, 2, 110, .05))
    put('bray', 'snarl', [fade(lay(*x)[:int(1.7 * SR)], .008, .45) for x in (((0, ang(1, 4.75, .8, .62), 0), (.0, ang(5, 1.65, 1.1, .7), -4), (.05, d('dog-snarl', .5), -4), (0, bear(1, .6), -9)), ((0, ang(4, 5.05, .62, .5), 0), (.02, ang(6, 3.2, .9, .7), -3), (.0, d('dog-grumble', .5), -5), (0, bear(2, .6), -9)), ((0, ang(5, 1.65, 1.1, .75), 0), (.10, ang(1, 2.5, .6, .55), -3), (.0, d('dog-growl', .55), -4), (0, bear(1, .5), -9)))], (-15, 3, 220, .04))
@of('bray')
def pounces():
    """he leaps: the breath that is pressed out of him, fur, claws that tear loose from the ground, the air behind him"""
    puff = lambda k, a, n, r: cut('esc:' + k, a, n, r, 160, 5200, 10, .02, .2); fur = lambda n, a, d_, r=.7: cut('oga:' + CL + 'Cloth_0%d' % n, a, d_, r, 200, 5500, 0, .03, .2); tear = lambda n, a, r=.9: cut('oga:scrapes/scrape-%d' % n, a, .16, r, 500, 9000, 0, .004, .1); storm = lambda a, r=1.3: dark(wave(cut('esc:5-117773-A', a, .75 * r, r, 150, 7000, 0, .01, .1), ((0, .1), (.16, 1), (.34, .4), (.7, 0))), ((0, 1400), (.17, 5200), (.6, 900)))
    push = lambda h, r=.7: O(HT % h, r=r, lo=42, hi=700, o=.18); gr = lambda k, r=.6: cut('oga:dog-snarl-grunt-grumble/' + k, .05, .42, r, 70, 3200, 0, .03, .25); twirl = lambda n, a, r=.5: peak(cut('bb:Organic Wooshes/Twirl %d' % n, a, .3, r, 80, 4000, 0, .05, .2), .19)
    put('bray', 'pounce', [fade(lay((0, push(h), -3), (0, boom(n + 2, .8, 150, .35), -4), (.004, tear(s, a), -9), (.03, tear(s + 1, a + .1, 1.05), -13), (.0, puff(*p), -4), (.01, gr(g), -5), (.0, storm(.5 + 1.3 * n), -1), (.0, twirl(1 + n, .35 + .2 * n), -4), (.05, fur(2 + n % 2, .3 * n + .1, .4), -8))[:int(.78 * SR)], .003, .3) for n, (h, s, a, p, g) in enumerate(((3, 3, .1, ('5-234335-A', .26, .45, .8), 'dog-growl'), (16, 5, .2, ('2-95567-A', .12, .5, .85), 'dog-grumble'), (10, 7, .12, ('5-235593-A', 1.0, .45, .75), 'dog-snarl')))], (-19, 2.5, 110, .05))
@of('bray')
def paws():
    """soft, heavy paws: the pad, the weight on it, four claws that touch the ground a moment later, and the ground"""
    pad = lambda n, r=.62, hi=900: K('impact/footstep_carpet_00%d' % (n % 5), r=r, lo=50, hi=hi, d=.3, o=.12); soft = lambda n, r=.7: K('impact/impactSoft_heavy_00%d' % (n % 5), r=r, lo=45, hi=420, d=.3, o=.14); q = np.random.default_rng(8); tick = [x for k in ('dice-two-roll-01', 'dice-two-roll-02', 'dice-two-roll-03') for x in hits('oga:' + FA + k, .05, 6, gap=.05, up=8, under=-18, r=.85, lo=900, o=.03)]
    def claws(hi=9000, n=4): return band(lay(*[(.004 + .011 * i + float(q.uniform(0, .006)), tick[int(q.integers(len(tick)))], -float(q.uniform(0, 7))) for i in range(n)]), 1200, hi)
    F = lambda *k, **a: [fade(x, .003, .12) for y in k for x in hits('esc:' + y, .3, 8, gap=.3, up=7, under=-16, dn=10, **a) if len(x) > .15 * SR]; grass = F('4-117630-A', '4-218304-B', lo=150, hi=6500, r=.8); grav = F('4-117627-A', '3-94344-A', lo=150, hi=8000, r=.85); stone = [O('fantozzis-footsteps-grasssand-stone/Fantozzi-Stone' + s, r=.75, lo=120, hi=5000, o=.12) for s in ('L1', 'R1', 'L2', 'R2', 'L3', 'R3')]; shin = [O('fantozzis-footsteps-grasssand-stone/Fantozzi-Sand' + s, r=.72, lo=260, hi=6500, o=.14) for s in ('L1', 'R1', 'L2', 'R2', 'L3', 'R3')]
    P = lambda n, *more: fade(lay((0, pad(n, .58 + .022 * n), 0), (.002, soft(n + 2, .78 - .025 * n), -3), *more)[:int(.34 * SR)], .002, .12)
    put('bray', 'paw_asphalt', [P(n, (0, stone[n], -16), (.0, claws(), -10)) for n in range(6)], (-28, 1.8, 60, .05)); put('bray', 'paw_grass', [P(n, (0, grass[n], -7), (.0, claws(3000, 2), -26)) for n in range(6)], (-31, 1.8, 45, .05))
    put('bray', 'paw_gravel', [P(n, (0, grav[n], -3), (.0, claws(7000, 3), -18)) for n in range(6)], (-28, 1.8, 60, .05)); put('bray', 'paw_shingle', [P(n, (0, shin[n], -9), (0, O(MW + 'wood_hit_0%d' % (8, 9, 4, 8, 9, 4)[n], lo=80, hi=520, d=.2, r=.7, o=.1), -6), (.0, claws(), -9)) for n in range(6)], (-27, 1.8, 70, .05))
@of('bray')
def hearts():
    """his own heart, one beat at a time (the hunt asks for each beat, faster and faster): a real one, with the body of a melon that somebody knocked on, so that small speakers have something of it"""
    h = lambda r=1., a=.0: cut('oga:heartbeat-single-sound/heartbeat.mp3_', a, .85, r, 38, 420, 14, .03, .3); mel = lambda n, r, hi=300: S('bg:CaptSubtle - Melon/Knock the Melon %d' % n, 0, .3, r=r, lo=50, hi=hi, o=.12); w = lambda n, r=1.1: S('bg:Chairmat/Woom %d' % n, 0, .3, r=r, lo=45, hi=160, i=.01, o=.15, th=-30, tail=-40)
    put('bray', 'heartbeat', [fade(lay((0, h(r), 0), (.07 / r, mel(a, .62 * r, 240), -4), (.30 / r, mel(b, .75 * r, 300), -8), (.06 / r, w(c, r), -5), (.29 / r, w(d, 1.2 * r), -10))[:int(.5 * SR)], .02, .15) for r, a, b, c, d in ((1., 2, 3, 3, 4), (1.05, 3, 2, 4, 6), (.97, 2, 2, 6, 3), (1.08, 3, 3, 1, 4))], (-22, 1.5, 20, .02), True)

@of('bray')
def hunt_():
    """the hunt, a round: how the beast breathes when it runs. A dog's throat and people out of breath, slowed to little more than half, in and out; under them a bass drum that a hand rubs, slowed, swelling with every breath"""
    def make():
        L = 10.4; n = int((L + 1.2) * SR); q = np.random.default_rng(5); y = np.zeros(n); D = np.zeros(n); br = lambda k, a, d, r=.62: cut('esc:' + k, a, d, r, 130, 4200, 10, .06, .12)
        IN = [br('5-234335-A', 1.33, .42), br('3-112557-B', .05, .45), br('5-234335-A', 3.14, .40), br('1-30709-B', 2.42, .55, .7)]; OUT_ = [br('1-30709-A', .55, .62), br('3-108160-A', .5, .55), br('5-233260-A', .6, .6), br('1-30709-B', 1.5, .6)]; thr = [cut('lav:angerdog/angerdog%d' % k, a, d, .46, 55, 1500, 8, .10, .25) for k, a, d in ((5, 3., .5), (6, 3.2, .5), (3, .95, .45), (2, 2.35, .5))]
        t = .02; i = 0
        while t < L + .4:
            for W, g, w in ((IN, -4, .56), (OUT_, 0, .74)):
                x = norm(speed(W[int(q.integers(len(W)))], float(q.uniform(.94, 1.06)))) * G(g - 3 * q.uniform()); a = int(t * SR); y[a:a + len(x)] += x[:max(0, n - a)]
                if W is OUT_: z = norm(thr[i % 4]) * G(-5 - 3 * q.uniform()); y[a:a + len(z)] += z[:max(0, n - a)]; e = np.hanning(int(.9 * SR)); b = max(0, a - int(.12 * SR)); D[b:b + len(e)] += e[:max(0, n - b)]; i += 1
                t += w * float(q.uniform(.94, 1.06))
        rub = ring(raw('vs:bassdrum_rub3_v1', 1.2, 4.6, .8, 38, 420), .8); rub = np.tile(rub, 4)[:n]; return dict(x=ring(over(y, norm(rub) * (.25 + .75 * np.clip(D, 0, 1)), -3), 1.1, -23), hz=16000, kb=48, at='point', lufs=-23, near=3, far=60, fade=.25, lasts=20)
    ROUNDS['hunt'] = ('bray', make)

# ---------- Medusa ----------
STRIKES, BITES = ((5, 1.1, 1.3, 0, 5), (1, 1.2, 1.15, 3, 8), (2, 1.1, 1.3, 2, 7), (3, 1.5, 1.4, 0, 6)), ((32, 2, 8, 4, 3), (24, 1, 12, 0, 1), (6, 3, 8, 3, 6)); WOOD_ = V1 + 'varWood/'; RAW_ = 'vq:Miscellania Raw/Misc 1/'
@of('medusa')
def snakes():
    """many snakes at once: air that escapes from a narrow place, at different speeds, short and long, each with a breath of its own; a maraca, shaken by a quicker hand, for the rattle. The strike: a hiss that shoots up, something thin that whips past, jaws that snap (a twig). The bite: the snap, a dull blow, a little wet"""
    AIR, MIS, STE = 'oga:100-cc0-sfx-2/sfx100v2_air_01', 'oga:100-cc0-sfx-2/sfx100v2_misc_02', 'esc:3-159346-B'
    def one(k, r, d, up=None, lo=1100):
        x = band(speed(T_.load(k, q.uniform(0, .5) if k == AIR else 0. if k == MIS else q.uniform(.2, 3.5), d * r + .1), r), lo, None)[:int(d * SR)]; n = len(x); d = n / SR; u = q.uniform(.02, .08) if up is None else up; t = np.arange(n) / SR; m = max(5, int(d * 30)); f = np.interp(t, np.linspace(0, d, m), q.uniform(.45, 1., m)); return x / (rms(x, .05).max() + 1e-9) * np.interp(t, (0, u, u + .08, d * .55, d), (0, 1, .7, .75, 0)) * f
    rat = lambda a, d, r=1.25, i=.08, o=.3: cut(WOOD_ + 'maraca_shake', a, d * r, r, 1500, None, 0, i, o); H = []
    for sd, n in ((10, 2), (5, 1), (7, 3), (38, 2)):
        q = np.random.default_rng(sd); L = [(0., one(AIR, (1.1, 1., .9, 1.25)[n], .5), 0)]; t = .10
        for i in range(9): L.append((t, one((AIR, AIR, MIS, AIR, STE, AIR, MIS)[(i + n) % 7], float(q.choice([.7, .85, 1., 1.2, 1.45, 1.75])), float(q.choice([.14, .2, .3, .45, .6])), lo=float(q.choice([1100, 2200, 3500]))), -float(q.uniform(0, 8)))); t += float(q.uniform(.05, .17))
        H.append(fade(lay(*L, (.05, rat(.6 + 1.2 * n, .9), (-8, -13, -10, -16)[n]))[:int(1.45 * SR)], .012, .3))
    put('medusa', 'hiss', H, (-19, 2.5, 100, .05))
    whip = lambda n, r=1.35: peak(S('bb:Organic Wooshes/Swish %d' % n, r=r, lo=700, i=.02, o=.06), .13); snap = lambda n: lay((0, O(WD + 'crack0%d.mp3' % (2, 5, 9, 6)[n % 4], r=1.6, lo=1300, hi=11000, d=.05, o=.03), 0), (.0, K('impact/impactPlank_medium_00%d' % (n % 5), r=1.7, lo=600, hi=5000, d=.05, o=.035), -7)); punch = lambda h: O(HT % h, r=1.05, lo=90, hi=1100, d=.22, o=.1)
    def strike(w, r1, r2, sn, sd): nonlocal q; q = np.random.default_rng(sd); return fade(lay((0, one(AIR, r1, .30, .10), 0), (.01, one(MIS, r2, .26, .09), -4), (.0, whip(w), -2), (.155, snap(sn), 1), (.16, one(AIR, 1.5, .2, .01), -9))[:int(.42 * SR)], .006, .1)
    def bite(h, sn, m, t, sd): nonlocal q; q = np.random.default_rng(sd); return fade(lay((0, snap(sn), 0), (.0, punch(h), -1), (.004, O('25-cc0-mud-sfx/mud_%02d' % m, r=1.15, lo=260, hi=5000, d=.25, o=.1), -9), (.002, toast[t], -3 if t else -30), (.03, one(AIR, 1.2, .3, .02), -12))[:int(.38 * SR)], .001, .12)
    toast = hits('oga:crunch-sounds-burnt-toast/crunch_7', .10, 6, gap=.05, up=5, under=-18, o=.05, lo=300)
    put('medusa', 'snake_strike', [strike(*x) for x in STRIKES], (-20, 2, 60, .05)); put('medusa', 'snake_bite', [bite(*x) for x in BITES], (-21, 2, 70, .05))
def grit(L, n, seed, W, db=(-14, 0), r=(.55, .95), when=None):
    """stones that crack and rub: n short pieces thrown over L seconds. when(u): where on the way (0..1) the u-th share of them lies"""
    q = np.random.default_rng(seed); y = np.zeros(int(L * SR) + SR)
    for i in range(n): u = (i + q.uniform()) / n; a = int((when(u) if when else u) * L * SR); x = norm(speed(W[int(q.integers(len(W)))], float(q.uniform(*r)))) * G(float(q.uniform(*db))); y[a:a + len(x)] += x[:len(y) - a]
    return y
def rubble_():
    """what grit is made of: short pieces of a crushing blow, of pebbles, of breaking rock and of very dry toast"""
    h = lambda k, d, n, **a: hits('oga:' + k, d, n, gap=.05, up=5, under=-18, o=d * .5, **a); return h('5-break-crunch-impacts/impactcrunch03.mp3', .16, 5, lo=110) + h(S2 + 'stones_01', .14, 4, lo=200) + h('80-cc0-rpg-sfx/stones_02', .16, 4, lo=200) + h(BFH + 'rock_breaking_02', .15, 5, lo=110) + h(BFH + 'rock_breaking_01', .15, 4, lo=110) + h('crunch-sounds-burnt-toast/crunch_7', .10, 6, lo=300)
def low_crack(n, r=.62): return lay((0, O('5-break-crunch-impacts/impactcrunch0%d.mp3' % (3, 1, 2, 5)[n % 4], r=r, lo=50, hi=4200, d=.5, o=.2), 0), (0, O('breaking-rock/rock_break_0', r=r, lo=50, hi=4000, d=.44, o=.15), -2), (.0, boom(n, .8, 170, .5), -1))
@of('medusa')
def stones():
    """flesh that becomes stone: a crackling that runs together, thicker and slower, a brick that is pushed over another, and a low crack when it stands. A statue that breaks. And the front that runs away over the street: all of that, farther and darker with every moment, over a thunder"""
    W = rubble_(); ro = lambda n, r=.8, lo=120, hi=8000: O(BFH + 'rock_falling_0%d' % n, r=r, lo=lo, hi=hi); brick = lambda k, r, lo=140: cut(RAW_ + ('brick_scrape', 'brick_scrape2')[k], (.0, .24)[k], (.92, .82)[k], r, lo, 7000, 6, .03, .12)
    def turn(sd, k, c, r, f, db, lo, L=1.2): at = L - .28; g = grit(at, 38, sd, W, (-14, 0), (.68, 1.08), lambda u: u ** .62); g = wave(g[:int((at + .1) * SR)], ((0, .12), (at * .5, .5), (at, 1), (at + .1, .4))); return fade(lay((0, band(g, lo, None), 0), (.05, wave(brick(k, .72), ((0, 0), (at * .8, 1), (at, .6), (2, 0))), db), (at, low_crack(c, r), 1), (at + .10, ro(f, .85, 300), -10))[:int((L + .2) * SR)], .02, .3)
    put('medusa', 'stone_turn', [turn(*x) for x in ((27, 0, 2, .62, 3, -9, 160), (32, 1, 1, .70, 4, -9, 160), (16, 0, 2, .68, 6, -5, 300), (33, 0, 2, .62, 3, -9, 160))], (-18, 3, 150, .05))
    RB = lambda n, r=.72: O(BFH + 'rock_breaking_0%d' % n, r=r, lo=60, hi=9000, o=.3); st = lambda n, r=.9: O(S2 + 'stones_0%d' % n, r=r, lo=160, hi=8500)
    put('medusa', 'stone_break', [fade(lay((0, RB(a, .7), 0), (0, O(BFH + 'rock_hit_01', r=r, lo=45, hi=3000, o=.2), -1), (0, boom(n + 1, .75, 150, .7), 0), (.0, O('stonecutter-sfx/stonecutter_0', d=.4, a=(.02, .46, .92, .02)[n], r=.7, lo=120, hi=8000, o=.2), -5), (.04, RB(b, .85), -4), (.17, ro(c, .8), -6), (.33, st(1 + n % 3, .85), -8), (.52, ro(e, .72), -11), (.74, st(1 + (n + 1) % 3, .7), -15))[:int(1.5 * SR)], .001, .5) for n, (a, b, c, e, r) in enumerate(((1, 2, 3, 6, .7), (2, 3, 4, 7, .62), (3, 1, 6, 8, .75), (1, 3, 7, 4, .55)))], (-13, 4, 260, .05))
    def front(L=2.7):
        n = int(L * SR); tm = np.arange(n) / SR; away = lambda x: dark(x[:n], ((0, 16000), (.35, 14000), (1.2, 9000), (L, 4500))) * np.interp(tm[:len(x)], (0, .08, .45, 1.3, L), (0, 1, .9, .5, .14)); rock = [ro(m, .8, 60) for m in (3, 4, 6, 7, 8)] + [O(BFH + 'rock_breaking_0%d' % m, r=.75, lo=60, hi=9000) for m in (1, 2, 3)] + [O(S2 + 'stones_0%d' % m, r=.8, lo=120) for m in (1, 2, 3)]
        return fade(lay((0, away(grit(L * .92, 70, 31, W, (-14, 0), (.7, 1.1))), 0), (0, away(grit(L * .9, 12, 7, rock, (-10, 0), (.85, 1.15))), 0), (0, low_crack(0, .6), 2), (0, boom(3, .7, 130, .9), 0), (.05, fade(cut('esc:5-156999-C', .4, 2.4, .85, 32, 220), .03, 1.2), -6), (.5, low_crack(1, .62), -4), (1.05, low_crack(2, .6), -9), (1.6, low_crack(0, .55), -14))[:n], .004, .7)
    put('medusa', 'stone_wave', [front()], (-14, 6.5, 400, 0), True)

def scales(ground):
    """what lies on the ground when a heavy snake goes over it: coarse cloth and a smooth hard thing that somebody strokes, slowed (the scales); and the ground itself: leaves, sand and grit, a pencil on paper"""
    c = lambda n, a, d, r=.7, lo=250, hi=7000: swell(cut(RT + n, a, d, r, lo, hi, 10), .10, .16); W = [c('Course Fabric 1', .0, .62), c('Course Fabric 3', .0, .85), c('Course Fabric 3', 1.0, .9), c('Scratchy Fabric 3', .15, .45), c('Scratchy Fabric 3', 1.1, .6), c('Scratchy Fabric 3', 2.1, .55), c('Smooth Texture 1', .95, 1., .8), c('Smooth Texture 1', 1.9, 1., .8)]
    leaf = [swell(O('20-rustles-dry-leaves/rustle%02d' % n, r=.8, lo=350, hi=7500, d=.7), .08, .2) for n in (2, 6, 9, 13, 16, 18)]; sand = [swell(cut('oga:water-splash-and-sand-footsteps/sand_footsteps_0', a, .42, .8, 700, 9000, 8), .10, .16) for a in (.62, 1.23, 1.84, 2.45, 3.06)] + [swell(cut('bg:Books, Paper/Mech Pencil Writing 1', a, .5, .75, 900, 9000, 10), .08, .14) for a in (.4, 1.6, 6.2)]; pebble = [swell(x, .02, .10) for x in hits('esc:4-117627-A', .2, 8, gap=.2, up=6, under=-18, r=.95, lo=500, dn=8)]
    return W, dict(grass=leaf, asphalt=sand, gravel=pebble + sand)[ground]
def glide(ground, L=7.2, seed=1):
    W, U = scales(ground); g = strew(W, L + 1., 17, seed, (-6, 0), (.85, 1.15), .08, .16); u = strew(U, L + 1., 26 if ground != 'gravel' else 60, seed + 5, (-9, 0), (.8, 1.15), .05 if ground != 'gravel' else .01, .12); return ring(even(over(band(g, 200), u, {'grass': 1, 'asphalt': -1, 'gravel': 0}[ground]), 1., .6), 1., -24)
@of('medusa')
def slides():
    """one thrust of her body over the ground: she has no steps, so each of these takes the place of one"""
    for ground, n, life in (('grass', 4, (-33, 2, 40, .05)), ('asphalt', 4, (-32, 2, 45, .05)), ('gravel', 4, (-30, 2, 50, .05))):
        x = glide(ground, 7.2, 11); V = []
        for i in range(n): a = int((.4 + 1.6 * i) * SR); y = x[a:a + int(.95 * SR)]; V.append(fade(y * np.interp(np.arange(len(y)) / SR, (0, .22, .5, .95), (0, 1, .7, 0)), .05, .3))
        put('medusa', 'slither_' + ground, V, life)
ROUNDS['glide_grass'] = ('medusa', lambda: dict(x=glide('grass'), hz=22050, kb=48, at='point', lufs=-34, near=2, far=40, fade=.25)); ROUNDS['glide_road'] = ('medusa', lambda: dict(x=glide('asphalt', seed=3), hz=22050, kb=48, at='point', lufs=-33, near=2, far=45, fade=.25))

# ---------- the Minotaur ----------
cow = lambda k, a, d, r=.75, hi=6000, i=.03, o=.3: cut('esc:' + k, a, d, r, 42, hi, 6, i, o)
NOSE = (('3-108160-A', .5, .55, .55), ('3-108160-A', 1.6, .7, .75), ('2-54961-A', .2, .6, .72), ('3-112557-A', 2.6, .6, .55), ('4-205526-B', .3, .7, .75))
def blow_(n, r=1., o=.25):
    """air out of a very large nose: people who breathe hard, slowed"""
    k, a, d, q = NOSE[n % 5]; x = cut('esc:' + k, a, d, q * r, 110, 6500, 8, .01, .15); return fade(dark(x, ((0, 6500), (.18, 4200), (.7, 1500))), .012, o)
@of('minotaur')
def bulls():
    """the bellow: a cow, slowed to three quarters, and another that roars more than it calls; a rush of air before it (with a third cow in it, a machine heard a didgeridoo). The snort: pigs, slowed to two thirds, and the air of a very large nose"""
    roar = lambda a, r=.75: cow('1-202111-A', a, 1.55, r); air = lambda n: blow_(n, 1., .3)
    put('minotaur', 'bellow', [fade(lay(*x)[:int(2.25 * SR)], .02, .55) for x in (((0, cow('5-194899-B', .1, 1.75, .76), 0), (.03, roar(.45), -3), (0, air(1), -13)), ((0, cow('5-194899-C', .78, 1.7, .74), 0), (.02, roar(3., .7), -1), (.12, cow('1-81269-A', .05, 1.7, .74), -7), (0, air(3), -13)), ((0, cow('4-174860-B', .2, 1.6, .74), 0), (.03, roar(.45, .74), -3), (0, air(3), -13)))], (-15, 11, 600, .02))
    pig = lambda k, a, d, r, o=.2: dark(cut('esc:' + k, a, d, r, 70, 5200, 6, .012, o), ((0, 5200), (.25, 3000), (.7, 1300))); chest = lambda a, r=.6: cow('1-202111-A', a, .45, r, 700, .03, .3)
    put('minotaur', 'snort', [fade(lay(*x)[:int(1.05 * SR)], .008, .3) for x in (((0, pig('1-260640-A', 1.5, .5, .62), 0), (.01, blow_(1), -7), (0, chest(.6), -14)), ((0, pig('1-260640-C', 1.2, .5, .62), 0), (.02, blow_(4), -5), (.55, blow_(2, 1.1), -9)), ((0, pig('1-260640-C', .6, .5, .64), 0), (.02, blow_(4, 1.12), -5), (0, chest(3.2), -15)), ((0, pig('2-158746-A', .6, .55, .68), 0), (.03, blow_(3, 1.15), -9), (0, blow_(1, 1.1), -10)), ((0, blow_(4, 1.1), -5), (.05, pig('2-158746-B', 1.8, .55, .66), 0), (.42, blow_(2), -8)))], (-20, 2, 90, .05))
def hooves():
    """a hoof that carries a ton and a half, in its parts: a horse's (slowed), wood that knocks on something hard, stone, sand and gravel under a boot, earth that is struck. With a drum as its weight a machine that names sounds heard somebody beatboxing: what is heavy here is the earth"""
    P = {}; P['horse'] = hits('oga:horse-trotting/Trot', .2, 14, gap=.13, up=5, under=-14, lo=60, o=.08); P['wood'] = [K('impact/impactWood_heavy_00%d' % n, r=.72, lo=70, hi=4200, d=.22, o=.1) for n in range(5)] + [K('impact/impactPlank_medium_00%d' % n, r=.62, lo=80, hi=3800, d=.24, o=.1) for n in range(5)]
    F = lambda w, r, lo, hi, o: [O('fantozzis-footsteps-grasssand-stone/Fantozzi-' + w + x, r=r, lo=lo, hi=hi, o=o) for x in ('L1', 'R1', 'L2', 'R2', 'L3', 'R3')]; P['stone'] = F('Stone', .62, 140, 6000, .14); P['sand'] = F('Sand', .6, 240, 6500, .16); P['earth'] = [O(HT % h, r=.7, lo=45, hi=900, o=.18) for h in (2, 7, 8, 26, 27, 29)]
    P['gravel'] = [fade(x, .003, .14) for y in ('4-117627-A', '3-94344-A') for x in hits('esc:' + y, .36, 8, gap=.3, up=7, under=-16, r=.68, lo=130, hi=8000, dn=10) if len(x) > .2 * SR]; P['pebble'] = hits('esc:4-117627-A', .12, 9, gap=.1, up=5, under=-18, r=.9, lo=300, dn=8, o=.05); return P
@of('minotaur')
def steps_():
    """his hooves on the four grounds"""
    H = hooves(); h = lambda k, n, r=1.: speed(H[k][n % len(H[k])], r); chip = [O(BFH + 'rock_falling_0%d' % n, r=1.05, lo=700, hi=9000, d=.3) for n in (3, 4, 6, 7, 8, 3)]; leaf = lambda n: O('20-rustles-dry-leaves/rustle%02d' % (2, 9, 13, 17, 19, 6)[n], d=.4, r=.7, lo=260, hi=5500, i=.006, o=.25)
    P = lambda *x: fade(lay(*x)[:int(.5 * SR)], .004, .2); low = lambda n: boom(n, .72, 140, .4)
    put('minotaur', 'hoof_asphalt', [P((0, h('horse', n * 2, .74), 0), (0, h('wood', n * 3), -2), (0, h('stone', n), -12), (0, h('earth', n), -6), (0, low(n), -10), (.03, chip[n], -18)) for n in range(6)], (-20, 3, 150, .05)); put('minotaur', 'hoof_grass', [P((0, h('earth', n, .95), 0), (0, band(h('horse', n * 2 + 1, .72), 60, 1600), -2), (0, low(n + 1), -10), (.004, h('sand', n), -12), (.006, leaf(n), -9)) for n in range(6)], (-22, 3, 130, .05))
    put('minotaur', 'hoof_gravel', [P((0, h('gravel', n), 0), (0, h('earth', n + 2), -2), (0, band(h('horse', n * 2, .72), 60, 2600), -3), (0, low(n + 2), -10), (.05, h('gravel', n + 3), -9), (.07, h('pebble', n), -15)) for n in range(6)], (-20, 3, 150, .05)); put('minotaur', 'hoof_shingle', [P((0, h('horse', n * 2 + 1, .72), 0), (0, h('sand', n), -11), (0, O(MW + ('wood_hit_08', 'wood_hit_09', 'wood_slam_02', 'wood_hammer_01', 'wood_misc_06', 'wood_hit_04')[n], r=.62, lo=60, hi=1800, o=.16), -2), (0, low(n + 3), -10), (.03, O(MW + 'wood_cracking_0%d' % (1 + n % 4), r=.8, lo=250, d=.35), -14)) for n in range(6)], (-19, 3, 170, .05))
@of('minotaur')
def horns():
    """a horn that goes into something: wood knocks hard on wood, it cracks, the head behind it. The toss: what it costs him, and the air that goes up with it. And hooves that slide until he stands"""
    kn = lambda n, r: K('impact/impactWood_heavy_00%d' % n, r=r, lo=90, hi=6000, d=.3, o=.14); pl = lambda n, r=.7: K('impact/impactPlank_medium_00%d' % n, r=r, lo=80, hi=5000, d=.3, o=.12); ck = lambda n, r=.85: O(WD + 'crack%02d.mp3' % n, r=r, lo=140, hi=9000, d=.5, o=.2)
    put('minotaur', 'horn_hit', [fade(lay((0, kn(n, r), 0), (.0, pl((n + 2) % 5), -2), (.0, boom(n + 2, .75, 150, .5), 1), (0, O(HT % h, r=.75, lo=50, hi=1500, o=.16), -2), (.008, ck(c), -5), (.10, ck(c2, 1.05), -13))[:int(.62 * SR)], .001, .25) for n, (r, h, c, c2) in enumerate(((.72, 6, 2, 5), (.8, 14, 6, 9), (.66, 24, 8, 3), (.76, 31, 4, 1)))], (-13, 4, 240, .05))
    up = lambda a: dark(wave(cut('esc:5-117773-A', a, 1.0, 1.25, 140, 8000, 0, .01, .1), ((0, .05), (.22, .5), (.40, 1), (.58, .35), (.78, 0))), ((0, 700), (.40, 6500), (.75, 1500))); tw = lambda n, a: peak(cut('bb:Organic Wooshes/Twirl %d' % n, a, .3, .5, 80, 5000, 0, .06, .2), .38)
    put('minotaur', 'toss', [fade(lay((0, g, 0), (.02, blow_(n + 1, 1.1), -4), (.0, up(.4 + n), -2), (.0, tw(1 + n, .4), -5))[:int(.95 * SR)], .01, .3) for n, g in enumerate((cow('5-194899-A', .5, .55, .72, 3500, .03, .2), cow('1-202111-A', 3.1, .5, .8, 3500, .03, .2), cow('5-194899-C', 1.1, .55, .72, 3500, .04, .2)))], (-17, 3, 140, .04))
    drag = lambda n, a, r=.8: swell(cut('oga:scrapes/scrape-%d' % n, a, .5, r, 110, 7000), .02, .3); peb = hits('esc:4-117627-A', .12, 9, gap=.1, up=5, under=-18, r=.9, lo=300, dn=8, o=.05)
    put('minotaur', 'skid', [fade(lay((0, drag(a, .1, .72), 0), (.03, drag(b, .2, .66), -2), (0, O('shovel-sound/shovel_0', d=.5, r=.62, lo=110, hi=6000, o=.25), -3), (0, grit(.62, 26, 40 + n, peb + rubble_()[:5], (-14, 0), (.7, 1.05), lambda u: u ** 1.4), -3), (.0, boom(n, .75, 140, .4), -3), (.55, boom(n + 3, .8, 140, .35), -6))[:int(1.0 * SR)], .006, .35) for n, (a, b) in enumerate(((1, 5), (2, 6), (4, 8)))], (-18, 3, 150, .05))
@of('minotaur')
def mazes():
    """walls of stone that rise out of the ground: the ground shakes (a thunder), stone goes past stone, thicker and thicker, earth and pebbles run down it, and one wall after the other stands. And the way back: a crack, the same going down, and the ground closes over it"""
    W = rubble_(); big = [O(BFH + 'rock_falling_0%d' % m, r=.72, lo=50) for m in (3, 4, 6, 7, 8)] + [O(BFH + 'rock_breaking_0%d' % m, r=.66, lo=50, hi=9000) for m in (1, 2, 3)] + [O(S2 + 'stones_0%d' % m, r=.72, lo=100) for m in (1, 2, 3)] + [O('5-break-crunch-impacts/impactcrunch0%d.mp3' % m, r=.7, lo=60, d=.7, o=.3) for m in (1, 2, 3)]; door = lambda a, r=.8: cut('oga:stone-door/stone_door', a, 1.0, r, 45, 6000, 0, .1, .3); thun = lambda k, a, d, r=.85: cut('esc:' + k, a, d, r, 32, 260, 0, .15, .8); brk = lambda k, r=.85: cut(RAW_ + ('brick_scrape', 'brick_scrape2')[k], (.0, .24)[k], (.92, .82)[k], r, 110, 8000, 6, .1, .25)
    env = lambda x, *p: x * np.interp(np.arange(len(x)) / SR, *zip(*p))
    up = fade(lay((0, env(grit(2.1, 85, 51, W, (-14, 0), (.66, 1.05), lambda u: u ** .8)[:int(2.4 * SR)], (0, .25), (.5, .8), (1.7, 1), (2.15, .3), (2.4, 0)), 0), (0, env(grit(2.0, 20, 52, big, (-8, 0), (.85, 1.1), lambda u: u ** .85)[:int(2.6 * SR)], (0, .4), (.6, 1), (2., 1), (2.6, 0)), 1), (0, thun('5-156999-C', .4, 2.2), -1), *[(t, door(a), -5) for t, a in ((.05, .1), (.7, .3), (1.25, .15))], *[(t, brk(k), -9) for t, k in ((.2, 0), (.85, 1), (1.4, 0))], (1.72, low_crack(1, .62), -2), (1.94, low_crack(2, .58), 1), (2.02, boom(3, .62, 130, 1.), 2), (2.1, big[0], -9), (2.32, big[4], -14))[:int(2.95 * SR)], .03, .7)
    dn = fade(lay((0, low_crack(2, .6), 0), (.0, boom(1, .7, 130, .8), 0), (.04, env(grit(1.6, 60, 61, W, (-14, 0), (.6, 1.), lambda u: u ** 1.15)[:int(1.9 * SR)], (0, 1), (.8, .8), (1.9, .12)), -1), (.03, env(grit(1.5, 14, 62, big, (-8, 0), (.75, 1.05))[:int(2. * SR)], (0, 1), (1., .8), (2., .1)), 0), (.05, thun('4-161519-A', 1.4, 1.7), -2), (.1, door(.2, .7), -5), (.8, door(.1, .62), -8), (1.45, boom(5, .6, 120, .9), 0), (1.45, O(HT % 26, r=.6, lo=40, hi=600, o=.25), -3))[:int(2.15 * SR)], .004, .6)
    put('minotaur', 'maze_up', [up], (-12, 8, 500, 0), True); put('minotaur', 'maze_down', [dn], (-14, 8, 420, 0), True)
def charge_():
    """the charge, a round: his hooves at full run, two and two, earth and stones that fly from under them, his breath on every fourth (pigs, slowed, and a very large nose). It closes in a circle: what reaches over the end lies on the beginning, so it has no seam"""
    H = hooves(); beat, N = .27, 26; n = int(round(N * beat * SR)); y = np.zeros(n); q = np.random.default_rng(9); u = lambda a, b: float(q.uniform(a, b)); c = lambda k, a=1., b=1.: speed(H[k][int(q.integers(len(H[k])))], u(a, b))
    pig = [dark(cut('esc:' + k, a, .36, r, 75, 4200, 6, .02, .14), ((0, 4200), (.4, 2200))) for k, a, r in (('1-260640-A', 1.5, .68), ('3-233151-A', 1.2, .64), ('2-158746-A', .6, .7), ('3-257858-A', 3.9, .74), ('2-158746-B', 1.8, .68))]; draw = [cut('esc:5-234335-A', 1.33, .42, .62, 150, 3000, 10, .08, .16), cut('esc:3-108160-A', 1.6, .34, .7, 140, 3000, 8, .08, .16)]
    def on(x, t, g): i = (int(t * SR) + np.arange(len(x))) % n; np.add.at(y, i, norm(x) * G(g))
    for i in range(N):
        t = i * beat + (.03 if i % 2 else 0) + u(-.014, .014); w = -1.5 if i % 2 else 0
        on(c('earth', .88, 1.12), t, w - u(0, 1.5)); on(c('stone', .9, 1.1), t + u(0, .006), w - 3 - u(0, 3)); on(c('horse', .7, .82), t, w - 5 - u(0, 2)); on(c('wood', .85, 1.1), t, w - 9 - u(0, 3)); on(c('sand', .9, 1.1), t + u(.01, .05), w - 7 - u(0, 3)); on(c('gravel', .9, 1.15), t + u(.03, .09), w - 8 - u(0, 4))
        for m in range(3): on(c('pebble'), t + u(.02, .24), -15 - u(0, 8))
        if i % 4 == 0: on(speed(pig[i // 4 % 5], u(.95, 1.08)), t + .02, -2 - u(0, 1.5)); on(blow_(int(q.integers(5)), u(1.05, 1.25), .15), t + .04, -10)
        if i % 4 == 2: on(draw[int(q.integers(2))], t + .02, -10 - u(0, 2))
    r = speed(band(T_.load('esc:5-156999-C', .4, 4.4), 30, 170), .62); w = int(.8 * SR); r = np.resize(r, n + w); f = np.linspace(0, 1, w); z = r[:n].copy(); z[:w] = r[:w] * np.sqrt(f) + r[n:n + w] * np.sqrt(1 - f); y = y + z * G(-11) * np.sqrt((y ** 2).mean() / ((z ** 2).mean() + 1e-12))
    e = y * G(-24 - lufs(y, True)); return dict(x=T_.cap(e, .8), hz=22050, kb=56, at='point', lufs=-20, near=3, far=130, fade=.15)
ROUNDS['charge'] = ('minotaur', charge_)

# ---------- onto the tapes ----------
TITLE = dict(bray='The Beast of Bray Road', medusa='Medusa', minotaur='The Minotaur')
FIRST = dict(bray='paw_asphalt', medusa='stone_break', minotaur='horn_hit')     # the first on a tape is a hard, short blow: by it the page finds out where its own decoder puts the beginning
ALSO = dict(medusa=dict(gray='stone_wave', slither='slither_asphalt', slither_shingle='slither_asphalt'), minotaur=dict(labyrinth='maze_up'))     # other words for the same
AWAY = dict(bray=dict(howl=['howl_far', 45]))     # from so many meters on one hears this one instead
def tape(kit):
    B.clear(); USE.clear(); T = []; J = {}; D = {}; at = .12; name = 'game_' + kit
    for k, f in ORDER:
        if k == kit: NOW[0] = f.__name__; f(); RAW.clear()
    for n, V in sorted(B.items(), key=lambda e: e[0] != FIRST[kit]):
        L, W = level(V, n in KEEP); gn, near, far, wob_ = LIFE[n]; assert n not in WHO or len(WHO[n]) == len(W), n; J[n] = dict(t=[], g=round(G(gn - L), 4), n=near, f=far, w=wob_, **({'wide': 1} if n in WIDE else {}), **({'who': WHO[n]} if n in WHO else {}))
        for x in W: J[n]['t'].append([round(at, 4), round(len(x) / SR, 4), round(lufs(x), 1)]); T.append((at, x)); at += len(x) / SR + .07
    y = np.zeros(int((at + .15) * SR)); [y.__setitem__(slice(int(round(a * SR)), int(round(a * SR)) + len(x)), x) for a, x in T]; tot = size = T_.mp3(name, y, 0, 6); print('%s.mp3 %.1f s %d KB, %d sounds, %d takes' % (name, len(y) / SR, size // 1024, len(B), len(T)))
    for n, (k, f) in ROUNDS.items():
        if k != kit: continue
        NOW[0] = n; r = f(); x = r['x']; q = int(.3 * SR); z = T_.mp3('game_' + n, np.concatenate([x[-q:], x, x[:q]]), r['kb']); tot += z; L = lufs(x, True); D[n] = dict(f='game_' + n + '.mp3', lead=.3, loop=round(len(x) / SR, 6), hz=r['hz'], at=r['at'], g=round(G(r['lufs'] - L), 4), l=round(L, 1), n=r['near'], far=r['far'], fade=r['fade'], **({'lasts': r['lasts']} if 'lasts' in r else {})); print('game_%s.mp3 %.1f s %d KB, %.1f LUFS' % (n, len(x) / SR, z // 1024, L)); RAW.clear()
    z = T_.back(name); first = next(iter(J.values()))['t'][0][0]; h = z[:int((first + .25) * SR)]; mark = float(np.argmax(np.abs(h) > np.abs(h).max() * .2)) / SR; lag = int(np.argmax(signal.correlate(z[:SR], y[:SR], 'full'))) - SR + 1; assert abs(lag) < 3, lag
    (OUT / (name + '.json')).write_text(json.dumps(dict(file=name + '.mp3', first=first, mark=round(mark, 5), s=J, beds=D, **({'also': ALSO[kit]} if kit in ALSO else {}), **({'away': AWAY[kit]} if kit in AWAY else {})), separators=(',', ':'))); g = OUT / 'game.json'; j = json.loads(g.read_text()); j['kits'] = G_.kits(); g.write_text(json.dumps(j, separators=(',', ':'))); C = {}     # the page asks for the tapes that are listed there
    for k, ((t, by, url, lic), names) in USE.items(): C.setdefault((by, url, lic), []).append((t, names))
    lines = ['%s %s (%s) ----------' % (G_.PART, TITLE[kit], ', '.join([name + '.mp3'] + [d['f'] for d in D.values()])), '%d recordings by %d makers. After each: where it is heard. Cut by _cryptids/audio/%s.' % (len(USE), len({c[0] for c in C}), pathlib.Path(sys.argv[0]).name), '']
    for (by, url, lic), v in sorted(C.items(), key=lambda c: (c[0][0].lower(), c[0][1])): lines += [f'{by} | {lic} | {url}'] + [f'    {t}   ({", ".join(sorted(m.strip("_") for m in n))})' for t, n in sorted(v, key=lambda e: e[0])]
    G_.credits(kit, TITLE[kit], '\n'.join(lines) + '\n'); print('   together', tot // 1024, 'KB'); return tot
def main():
    want = sys.argv[1].split(',') if len(sys.argv) > 1 else None; tapes = [k for k in TITLE if not want or k in want]
    if tapes: print('all', sum(tape(k) for k in tapes) // 1024, 'KB'); return
    for kit, f in ORDER:
        if f.__name__ in want: NOW[0] = f.__name__; f(); RAW.clear()
    for n, V in B.items(): L, W = level(V, n in KEEP); print(n, len(W), 'takes', [round(len(x) / SR, 2) for x in W], 'at', round(L, 1), 'LUFS'); [G_.wav(f'{n}_{i}', x) for i, x in enumerate(W)]
    for n in list(ROUNDS):
        if n in want or n + '_' in want: NOW[0] = n; r = ROUNDS[n][1](); x = r['x']; G_.wav('round_' + n, np.concatenate([x, x])); print('round', n, round(len(x) / SR, 2), 's, twice in the file')
if __name__ == '__main__': main()
