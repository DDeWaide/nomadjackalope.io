"""The sounds of the last eleven creatures: the Hodag, El Chupacabra, the Flatwoods Monster, Lizard Man, the Loveland Frogman, the Mongolian Death Worm, the Fresno Nightcrawler, the Hydra, the Chimera, the Harpy, Arachne.   nice -n 15 python3 -I _cryptids/audio/kits3.py [NAME,NAME ... | hodag | harpy ...]   (then game_check.py KIT measures the result)
As in kits.py and kits2.py, whose tools and names of recordings are used here: nothing is synthesized, every sound is cut, tuned, filtered and laid over others out of recordings that their makers gave to the public domain, and every creature has a tape of its own. The names stand in world/PLAY.md, section Sound: they were there first, the powers are built against them."""
import importlib.util, pathlib, sys
import numpy as np
from scipy import signal
sys.dont_write_bytecode = True; HERE = pathlib.Path(__file__).resolve(); sp = importlib.util.spec_from_file_location('kits2', HERE.with_name('kits2.py')); K2 = importlib.util.module_from_spec(sp); sp.loader.exec_module(K2); globals().update({n: v for n, v in vars(K2).items() if not n.startswith('__') and n not in ('HERE', 'sp', 'TITLE')})
TITLE = dict(hodag='The Hodag', chupacabra='El Chupacabra', flatwoods='The Flatwoods Monster', lizard='Lizard Man', frogman='The Loveland Frogman', worm='The Mongolian Death Worm', fresno='The Fresno Nightcrawler', hydra='The Hydra of Lerna', chimera='The Chimera', harpy='The Harpy', arachne='Arachne')

# ---------- tools for all eleven ----------
GROUNDS = ('asphalt', 'grass', 'gravel', 'shingle'); LEAF = ((2, .75), (9, .7), (2, .85), (9, .8), (5, .7), (4, .7)); SWISH = lambda n, r=1., lo=250, hi=9000: one(S('bb:Organic Wooshes/Swish %d' % n, r=r, lo=lo, hi=hi, i=.015, o=.08))
def tread(kit, name, sole, r=1., weight=0, L=.35, life=((-25, 2.5, 100), (-27, 2.5, 80), (-25, 2.5, 100), (-24, 2.5, 120)), more=lambda g, n: (), under=(-10, -5, -2, -8), wob_=.05):
    """the steps of one creature on the four grounds: its own sole (n), and what gives way under it. r: how fast the ground's own sound runs, weight: louder or softer than usual"""
    H = hooves(); st = lambda w, n, q=1.: one(speed(H[w][n % len(H[w])], r * q)); scuff = hits('esc:5-244310-A', .3, 8, gap=.3, up=7, under=-16, lo=120, dn=10)[:6]; board = lambda n: one(O(MW + 'wood_hit_0%d' % (9, 4)[n % 2], lo=60, hi=700, d=.3, r=.66 * r ** .3, o=.14)); u = [w + weight for w in under]
    P = dict(asphalt=lambda n: ((.003, st('stone', n), u[0] - 3), (0, one(speed(scuff[n % len(scuff)], .85 * r ** .5)), u[0] + 4)), grass=lambda n: ((0, st('earth', n), u[1]), (.008, RUSTLE(*LEAF[n % 6], .35, 5500, .015, .2), u[1] - 4)), gravel=lambda n: ((0, st('gravel', n), u[2]), (.03, st('gravel', n + 3, .9), u[2] - 7)), shingle=lambda n: ((0, st('sand', n), u[3]), (0, board(n), u[3] + 3)))
    for g, (a, b, c) in zip(GROUNDS, life): put(kit, name + '_' + g, [go(L, ((0, sole(n), 0),) + P[g](n) + tuple(more(g, n)), .002, L * .4) for n in range(6)], (a, b, c, wob_))
CLAWS = []
def claws_(q, n=4, spread=.012, hi=7000, r=1.):
    """claws that touch a hard ground one after the other"""
    x = [T_.load('oga:' + FA + k, 0, .1) for k in ('dice-two-roll-01', 'dice-two-roll-02', 'dice-two-roll-03')]
    if not CLAWS: CLAWS.extend(x for k in ('dice-two-roll-01', 'dice-two-roll-02', 'dice-two-roll-03') for x in hits('oga:' + FA + k, .06, 6, gap=.05, up=8, under=-18, r=.62, lo=600, o=.04))
    return one(band(lay(*[(.003 + spread * i + float(q.uniform(0, spread * .6)), speed(CLAWS[int(q.integers(len(CLAWS)))], r), -float(q.uniform(0, 7))) for i in range(n)]), 700, hi))
def away(kit, name, X, life, sec=1.4, lo=90, hi=1700, db=-7, far=1000):
    """what somebody calls, and how it sounds from the other end of the street"""
    put(kit, name, X, life); put(kit, name + '_far', [fade(hall(band(x, lo, hi), sec, db, lo + 20, hi * .85), .02, .8)[:int((len(x) / SR + .8) * SR)] for x in X], (life[0] - 5, 25, far, .03)); AWAY.setdefault(kit, {})[name] = [name + '_far', 45]

# ---------- the Hodag ----------
FROG = lambda k, a, d, r, hi=5000, i=.03, o=.3: one(cut(k, a, d * r, r, 60, hi, 0, i, o)); MOUTH = 'oga:80-cc0-creature-sfx/80-CC0-creature-SFX_0/'; SWALLOW = 'oga:liquid-bottle-drink-set/qubodup-bottle-and-drink-sounds/qubodup-bottle-and-drink-sounds/swallow-0%d'
def armour(q, n=9, L=.5, r=(.8, 1.2), lo=300, hi=6500):
    """spikes that knock against each other: bones and claves"""
    W = [T_.load('oga:bones-rattle/%d' % k) for k in range(10)] + [vs('Claves1_Hit_v%d_rr1' % k, 0, .09, .5, 200, 6000, .001, .06) * .5 for k in (1, 2, 3)]; return one(band(lay(*[(float(t), one(speed(W[int(q.integers(len(W)))], float(q.uniform(*r)))), -float(q.uniform(0, 11))) for t in np.sort(q.uniform(0, L, n))]), lo, hi))
@of('hodag')
def hodags():
    """its voice: a cow, a quarter slower, and at the end of the breath a frog as large as a dog. It blows through its nose; when it is hurt the bull is louder than the frog"""
    bull = lambda k, a, r, d=1.9: one(cut('esc:' + k, a, d * r, r, 55, 5000, 6, .04, .4)); X = [go(2.3, x, .02, .5) for x in (((0, bull('5-194899-C', .1, .79), 0), (1.1, FROG('esc:5-187201-A', .4, 1.2, .45), -5), (0, THROAT(1.85, 1.1, .6), -10)), ((0, bull('3-163727-A', .1, .79), 0), (1.05, FROG('esc:5-187201-A', 1.6, 1.2, .62), -7), (0, THROAT(.05, 1.05, .6), -10)), ((0, bull('4-181955-A', .1, .82), 0), (.5, FROG('oga:mutant-frog/mutant_frog/mutant_frog-1', 0, 1.1, .72), -2), (1.2, FROG('esc:5-187201-A', .9, 1., .5), -7), (0, THROAT(3.6, 1., .6), -10)))]
    away('hodag', 'hodag_call', X, (-12, 5, 420, .03)); put('hodag', 'hodag_snort', [go(.8, ((0, one(blow_(n, .82)), 0), (.12, FROG('oga:frog-croaks/croak_04', .05 * n, .5, .6), -12 - n)), .01, .3) for n in range(4)], (-25, 2.5, 80, .05))
    put('hodag', 'hodag_hurt', [go(1., ((0, bull(k, a, r, .8), 0), (.02, one(cut('esc:' + SQUEALS[(1, 2, 0)[n]][0], SQUEALS[(1, 2, 0)[n]][1], .42, .58, 90, 5000, 5, .01, .25)), -2), (.05, FROG('oga:mutant-frog/mutant_frog/mutant_frog-%d' % (1 + n % 2), 0, .6, .8), -7)), .008, .35) for n, (k, a, r) in enumerate((('5-194899-C', .5, 1.12), ('5-194899-A', .4, 1.15), ('4-181955-A', .5, 1.1)))], (-14, 3.5, 200, .05))
@of('hodag')
def stumps():
    """four short legs under a heavy trunk, with claws"""
    q = np.random.default_rng(61); sole = lambda n: one(lay((0, one(K('impact/footstep_concrete_00%d' % (n % 5), r=.62 + .02 * n, lo=70, hi=2400, d=.25, o=.1)), 0), (0, one(K('impact/impactSoft_heavy_00%d' % ((n + 1) % 5), r=.8, lo=60, hi=900, d=.25, o=.12)), -2), (0, one(boom(n % 4, 1., 170, .25)), -9)))
    tread('hodag', 'stump', sole, .85, 0, .35, ((-21, 3, 140), (-23, 3, 110), (-21, 3, 140), (-20, 3, 160)), lambda g, n: ((0, claws_(q, 4, .012), -12 if g == 'asphalt' else -17),) if g in ('asphalt', 'shingle') else ())
@of('hodag')
def spikes():
    """the tail comes up and its spikes knock against each other; a handful of them flies: arrows; and each sticks in something: wood that quivers, sheet metal, the road"""
    q = np.random.default_rng(62); AR = 'oga:medieval-sound-effects-weapon-textures/medieval_sfx_textures_1_of_2/'; pas = lambda k, r: one(peak(cut(AR + k, 0, 1.2, r, 250, 10000, 0, .02, .1), .12)[:int(.4 * SR)]); twang = lambda n, r: one(O('thwack-sounds/thwack-0%d' % (1 + n % 9), r=r, lo=180, hi=8000, d=.3, o=.15))
    put('hodag', 'tail_rattle', [go(.8, ((0, armour(q, 13, .55), 0), (.03, one(swell(cut('bb:Organic Wooshes/Twirl %d' % (1 + n), .2, .35, .5, 90, 3000, 0, .1, .2), .2, .25)), -4)), .02, .2) for n in range(3)], (-23, 2.5, 90, .05))
    fl = ('Scythian Recurve Arrow Pass', 'Crossbow Bolt Pass', 'Scythian Recurve Heavy Arrow Pass', 'Scythian Recurve Arrow Passby'); put('hodag', 'spikes_off', [go(.75, [(0, one(peak(cut('bb:Organic Wooshes/Twirl %d' % (1 + n), .3, .36, .7, 120, 5000, 0, .05, .15), .09)), 0), (.02, armour(q, 5, .1), -7)] + [(.05 + .045 * i + float(q.uniform(0, .02)), SWISH(1 + (n + i) % 6, 1.15 + .1 * i), -2 - 2 * i) for i in range(4)] + [(.10 + .06 * i, pas(fl[(n + i) % 4], 1. + .1 * i), -4 - 2 * i) for i in range(2)], .004, .2) for n in range(4)], (-18, 3, 160, .05))
    stick = lambda n: go(.42, ((0, twang(n, .95), 0), (0, one(O(MW + 'wood_hit_0%d' % (1, 4, 6, 9)[n], r=1.05, lo=120, hi=6000, d=.2, o=.12)), 0), (.012, one(O(WD + 'crack0%d.mp3' % (2, 5, 9, 6)[n], r=1.1, lo=400, hi=9000, d=.09, o=.05)), -7)), .001, .15); put('hodag', 'spike_wood', [stick(n) for n in range(4)], (-19, 3, 130, .06))
    put('hodag', 'spike_metal', [go(.45, ((0, twang(n + 3, 1.05), -4), (0, one(K('impact/impactMetal_medium_00%d' % n, r=.95, lo=200, hi=9000, d=.35, o=.2)), 0), (0, one(O(MW + 'metal_sheet_0%d' % (1 + n), r=1.1, lo=250, hi=8000, d=.3, o=.2)), -8)), .001, .2) for n in range(4)], (-19, 3, 150, .06)); put('hodag', 'spike_road', [go(.4, ((0, twang(n + 5, 1.1), -6), (0, one(O(S2 + 'stones_0%d' % (1 + n % 3), a=.0, d=.2, r=1.2 + .1 * n, lo=300, hi=9000, o=.1)), 0), (0, one(K('impact/impactMining_00%d' % n, r=1.1, lo=200, hi=9000, d=.25, o=.12)), -2)), .001, .15) for n in range(4)], (-20, 3, 120, .06))

DRAGGED = 'oga:' + WS + 'dragging metal'
@of('hodag')
def plows():
    """his forehead meets a car: the blow, sheet metal that gives way, glass. And the car comes loose again: springs, and it rocks on its tires"""
    sheet = lambda n, r, d=.7: one(O(MW + 'metal_sheet_0%d' % n, r=r, lo=70, hi=7000, d=d, o=d * .5)); spring = lambda n, r: one(O('spring-sounds/door spring - Region #%d' % n, r=r, lo=120, hi=5000, d=.8, o=.4)); pane = lambda k, a: one(cut('esc:' + k, a, .8, 1., 500, None, 0, .003, .35)); tug = lambda a: one(swell(cut(DRAGGED, a, .6, .8, 80, 6000), .1, .35))
    put('hodag', 'plow_hit', [go(1.05, ((0, DULL(a, u, 7000, .7), g[0]), (.004, sheet(b, v), g[1]), (0, one(O(HT % h, r=w, lo=60, hi=1800, d=.3, o=.15)), g[2]), (0, one(boom(1, .85, 170, .5)), g[3]), (0, one(O('crash-collision/qubodup-crash', r=.8, lo=70, hi=9000)), g[4]), (.03, pane(('2-173559-A', '2-112213-A', '2-173607-A')[n], (.02, .53, .02)[n]), -17), (.16, tug(1.5 + 2 * n), -8)), .001, .4) for n, (a, u, b, v, h, w, g) in enumerate(((9, .97, 5, .62, 6, .7, (-8, 0, -3, -6, -6)), (3, .97, 5, .74, 16, .72, (-8, -8, 0, -12, -6)), (5, .98, 5, .85, 31, .79, (0, 0, -8, -12, -1))))], (-13, 4, 260, .05))
    put('hodag', 'plow_off', [go(1.3, ((0, tug(3. + 4 * n), 0), (.22, DULL((3, 9)[n], .7, 4000, .5), -1), (.26, spring(1 + n, .75), -8), (.55, spring(4 + n, .65), -11), (.62, DULL((5, 1)[n], .6, 2500, .4), -7)), .02, .45) for n in range(2)], (-17, 3.5, 160, .05))
def plow_():
    """he pushes it before him, a round: tires that do not turn, on asphalt, metal that is dragged, now and then a knock, and his breath, twice in every push"""
    L = 5.8; q = np.random.default_rng(64); y = sum(weave(L, w, 900 + i, 1.4) * G(g) for i, (w, g) in enumerate((([raw(DRAGGED, .05, None, .8, 70, 7000)], 0), ([raw(DRAGGED, .05, None, .5, 50, 6000)], -9), ([raw('oga:scrapes/scrape-%d' % n, .02, None, .6, 80, 6000) for n in range(1, 6)], -9), ([raw('oga:misc-sfx-pack/SFX/SFX/DraggingMetallicObject', .02, None, .8, 70, 8000)], -10), ([raw('oga:frequency-static-sound-effects/static11', 30, 6, 1., 60, 5000)], -9)))); K = [(DULL(int(q.choice([1, 3, 5, 9])), float(q.uniform(.55, .8)), 3500, .5), float(t) + float(q.uniform(0, .3)), -9 - float(q.uniform(0, 9))) for t in np.arange(0, L, .42)]; B_ = [(one(blow_(i, .8 + .04 * (i % 2))), i * L / 6, -8 - 2 * (i % 2)) for i in range(6)]
    return dict(x=calm_(one(y) + circle(L, K) + circle(L, B_), -24), hz=22050, kb=56, at='point', lufs=-17, near=3.5, far=160, fade=.2)
ROUNDS['plow'] = ('hodag', plow_)
def fuse_():
    """a fuse that burns, a round: a fuse, a sparkler, fat that spits"""
    L = 4.2; y = sum(weave(L, w, 910 + i, 1.2) * G(g) for i, (w, g) in enumerate((([raw('oga:simple-fuse-sound/fuse_0', 0, None, .8, 400, None)], -9), ([raw('esc:2-117617-A', .1, 4., 1.1, 900, None)], 0), ([raw(HOUSE + 'fryingpan01', 24, 6, 1.1, 800, None)], -4)))); return dict(x=calm_(y, -27), hz=24000, kb=56, at='point', lufs=-27, near=1.5, far=60, fade=.15)
ROUNDS['fuse'] = ('hodag', fuse_)
@of('hodag')
def dynamite():
    """he swallows it, and it goes off in him: a blow behind a thick wall of flesh, everything on him rattles, and it grumbles on. Then he hiccups: a frog's croak and a pig, cut off short, and each time a small rest of the blast"""
    q = np.random.default_rng(65); belly = lambda n, r=.55, d=.9: one(cut(SWALLOW % n, 0, .8, r, 60, 2200, 0, .01, .3))[:int(d * SR)]; put('hodag', 'gulp', [go(.9, ((0, one(cut(SWALLOW % (3 - n), 0, .45, .9, 120, 6000, 0, .01, .1)), -3), (.18, belly(5 - 4 * n, .62), 0), (.34, one(O(HT % (21, 13)[n], r=.7, lo=60, hi=500, d=.3, o=.15)), -7)), .01, .3) for n in range(2)], (-21, 2, 60, .04))
    put('hodag', 'belly_boom', [go(2.4, ((0, one(cut('oga:25-cc0-bang-firework-sfx/bang_0%d' % (4 + 2 * n), 0, 1.6 * .4, .4, 34, 420, 0, .002, .9)), 0), (0, one(boom(n, .55, 170, 1.4)), 0), (.01, one(fade(cut('esc:5-156999-C', .4, 1.5, .7, 34, 260), .01, 1.2)), -5), (.05, armour(q, 16, .5), -13), (.10, one(blow_(n, .5)), -12), (.65, belly(5, .42, 1.4), -9), (1.25, belly(1, .5), -13)), .001, .8) for n in range(2)], (-11, 4, 260, .03))
    hic = lambda n: one(fade(band(bend(speed(T_.load(MOUTH + 'hurt_03')[int(.03 * SR):], (.98, .88, 1.08, .92, 1.02)[n]), ((0, 1.), (.2, (1.5, 1.35, 1.5, 1.25, 1.4)[n])))[:int((.2, .22, .18, .21, .19)[n] * SR)], 100, 7000), .004, .012)); put('hodag', 'hiccup', [go(.95, ((0, hic(n), 0), (.0, FROG('oga:ribbit-frog-sounds/ribbit_03', .02, .17, .85 + .05 * n, 6000, .004, .02), -11), (.02, one(cut('esc:3-257858-A', (.22, .74, 2.76, 3.47, 4.46)[n], .12, .8, 120, 5000, 5, .004, .02)), -9), (.23, one(cut('oga:25-cc0-bang-firework-sfx/bang_0%d' % (3 + n % 4), 0, .5, .6, 60, 1000, 0, .001, .3)), -5), (.24, one(blow_(n, .9)), -9), (.25, armour(q, 5, .2), -15)), .002, .35) for n in range(5)], (-17, 3, 130, .05))
FIRST['hodag'] = 'plow_hit'

K_.TITLE = TITLE
if __name__ == '__main__': K_.main()
