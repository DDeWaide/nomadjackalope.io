"""Every sound but the music.   python3 _shelflife/audio/sounds.py DIR [group ...]        DIR: what fetch.sh brought
Nothing is synthesised: each sound is a recording given to the public domain (CC0), cut, levelled and, where the list says so, laid over another one. The only thing that is
calculated is the answer of the hall itself (hall.mp3, small.mp3): the echoes of a room of this store's size, for the player to put round the recordings.
Writes shelflife/audio/*.mp3 and sounds.json: { files, ids: { ID: { f file, g level, near metres, v: [[start, length], ...] , lo?, hi?, loop? } }, credits }.
Sources: a number is a Freesound id (the CC0 part of FSD50K, packed in rezsfx), 1-2345-A an ESC-50 clip that its LICENSE marks CC0, g: a game pack in rezsfx, b: a pack by Ben Burnes and guests, o: OpenGameArt, f: Free-SFX."""
import glob, json, os, pathlib, re, subprocess, sys
import numpy as np
from scipy import signal
from scipy.io import wavfile
D = pathlib.Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else None; OUT = pathlib.Path(__file__).resolve().parents[2] / 'shelflife' / 'audio'; SR = 32000
IDS, FILES, CRED, GROUP = {}, {}, {}, {}
db = lambda x: 10 ** (x / 20); T = lambda s: int(round(s * SR)); lev = lambda x: 20 * np.log10(np.sqrt((x ** 2).mean()) + 1e-12)

# ---------- where a recording comes from, and who made it ----------
def _index():
    G = {}; j = json.loads((D / 'rezsfx/packs/field/index.json').read_text())
    for s in j['sounds']:
        assert s.get('license', 'CC0-1.0').startswith('CC0'), s; G[s['id'].rsplit('-', 1)[1]] = (D / 'rezsfx/packs/field' / s['file'], f"{s['original']} by {s['creator']} (freesound.org/s/{s['id'].rsplit('-', 1)[1]}, CC0)")
    j = json.loads((D / 'rezsfx/packs/game/index.json').read_text()); P = {p['id']: p for p in j['packs']}
    for s in j['sounds']: p = P[s['pack']]; assert p['license'].startswith('CC0'); G['g:' + s['file'].split('/')[-1].rsplit('.', 1)[0]] = (D / 'rezsfx/packs/game' / s['file'], f"{p['title']} by {p['creator']} (opengameart.org / kenney.nl, CC0)")
    for m in re.finditer(r'\[(\d-\d+-[A-Z])\.ogg\]:\s+clip derived from (.*?) \((http\S+?)\) by (.*?) \[CC0\]', (D / 'esc/LICENSE').read_text()): f = next((D / 'esc/audio').glob(m.group(1) + '-*.wav'), None); G[m.group(1)] = (f, f'{m.group(2)} by {m.group(4)} ({m.group(3)}, CC0)')
    return G
REC = _index() if D else {}
OGA = {}
if D:
    for r in D.glob('opengameart*/README.md'):
        for m in re.finditer(r'<a href="([^"/]+)">([^<]+)</a></b><br><sub>by (.*?) · <a href="([^"]+)">', r.read_text()): OGA[m.group(1)] = f'{m.group(2)} by {m.group(3)} ({m.group(4)}, CC0)'
CACHE = {}
def rec(k):
    """a recording as one channel at 32 kHz, and its maker noted"""
    if k in CACHE: return CACHE[k]
    if k in REC: p, who = REC[k]
    elif k[:2] == 'b:': p = next((D / 'free-sfx-library/sounds/lavender-cc0-sounds').glob(k[2:] + '.*')); who = f"{p.parent.name} by Ben Burnes and guests (abstractionmusic.com, CC0)"
    elif k[:2] == 'o:': p = next(q for r in sorted(D.glob('opengameart*')) for q in sorted(r.glob(k[2:] + '.*')) if q.suffix in ('.wav', '.ogg', '.mp3', '.flac')); s = k[2:].split('/')[0]; who = OGA.get(s) or OGA[next(a for a in OGA if a.startswith(s.rstrip('*')))]
    elif k[:2] == 'f:': p = next((D / 'Free-SFX').glob(k[2:] + '.opus')); m = re.match(r'(\d+)__(.*?)__(.*)', p.stem); who = f'{m.group(3)} by {m.group(2)} (freesound.org/s/{m.group(1)}, CC0)' if m else 'Sound Effects Pack by OwlishMedia (opengameart.org/content/sound-effects-pack, CC0)'
    else: raise KeyError(k)
    CRED[who] = CRED.get(who, 0) + 1; r = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', str(p), '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    x = np.frombuffer(r, np.float32).astype(np.float64); CACHE[k] = x - x.mean(); return CACHE[k]

# ---------- the scissors ----------
def band(x, lo=None, hi=None, n=2):
    if lo: x = signal.sosfilt(signal.butter(n, lo, 'high', fs=SR, output='sos'), x, axis=0)
    if hi and hi < SR * .49: x = signal.sosfilt(signal.butter(n, hi, fs=SR, output='sos'), x, axis=0)
    return x
def fade(x, a=.002, b=.03): x = x.copy(); n, m = min(len(x), T(a)), min(len(x), T(b)); x[:n] *= .5 - .5 * np.cos(np.pi * np.arange(n) / max(n, 1)); x[len(x) - m:] *= .5 + .5 * np.cos(np.pi * np.arange(m) / max(m, 1)); return x
def slow(x, r): n = int(len(x) / r) - 1; t = np.arange(n) * r; i = t.astype(int); f = t - i; return x[i] * (1 - f) + x[np.minimum(i + 1, len(x) - 1)] * f          # the tape at another speed
def env(x, w=.01): n = T(w); return np.sqrt(np.convolve(x ** 2, np.ones(n) / n, 'same') + 1e-14)
def cut(k, a=0., b=None, r=1., fo=.05, fi=.003): x = rec(k) if isinstance(k, str) else k; return fade(slow(x[T(a):T(b) if b else None], r) if r != 1 else x[T(a):T(b) if b else None], fi, fo)
def trim(x, d=-38, tail=.05):
    """silence off both ends"""
    e = env(x); on = np.flatnonzero(e > e.max() * db(d)); return fade(x[max(0, on[0] - T(.006)):on[-1] + T(tail)], .003, min(tail, .08))
def whole(*ks, r=1., d=-38, most=None): return [trim(cut(k, r=r)[:T(most) if most else None], d) for k in ks]
def events(k, n, most=.4, least=.02, gap=.12, d=-24, pre=.008, r=1., tail=.09, skip=0):
    """the n most even single happenings of a longer recording"""
    x = rec(k); e = env(x)[::T(.005)]; on = e > e.max() * db(d); ev = []; i = 0; g = int(gap / .005)
    while i < len(on):
        if on[i]:
            j = last = i
            while j < len(on) and j - last <= g:
                if on[j]: last = j
                j += 1
            ev.append((i * .005, last * .005)); i = j
        else: i += 1
    ev = [(a, b) for a, b in ev if b - a >= least][skip:]; out = []
    for i, (a, b) in enumerate(ev): nx = ev[i + 1][0] if i + 1 < len(ev) else len(x) / SR; s = x[max(0, T(a - pre)):T(min(b + tail, a + most, nx - .02))]; out.append((env(s).max(), len(out), s))
    if not out: raise ValueError(k)
    m = np.median([o[0] for o in out]); out.sort(key=lambda o: abs(np.log(o[0] / m))); return [fade(slow(s, r) if r != 1 else s, .003, min(.08, len(s) / SR / 3)) for _, _, s in sorted(out[:n], key=lambda o: o[1])]
def peaks(k, n, ln=.4, pre=.06, sep=None, r=1., a=0., b=None):
    """n slices round the loudest moments of something that goes on and on (gravel, a rattle)"""
    x = rec(k)[T(a):T(b) if b else None]; e = env(x, .03); p, _ = signal.find_peaks(e, distance=T(sep or ln)); p = [q for q in p if q > T(pre) and q + T(ln - pre) < len(x)]; p = sorted(sorted(p, key=lambda q: -e[q])[:n]); return [fade(slow(x[q - T(pre):q + T(ln - pre)], r), min(pre * .7, .03), ln * .45) for q in p]
def over(a, b, g=0., at=0.): n = max(len(a), T(at) + len(b)); y = np.zeros(n); y[:len(a)] += a; y[T(at):T(at) + len(b)] += b * db(g); return y
def alike(x, to): return x * (env(to, .05).max() / (env(x, .05).max() + 1e-9))

# ---------- putting them on the tape ----------
def loud(x):
    """how loud it seems: the loudest twentieth of a second, bass counted less"""
    y = band(np.concatenate([x, np.zeros(T(.05))]), 180, None, 1); return 20 * np.log10(env(y, .05).max() + 1e-9)
def level(x, to):
    x = x * db(to - loud(x)); p = np.abs(x).max()
    if p > .7: k = .7; y = np.abs(x); x = np.sign(x) * np.where(y > k, k + (.88 - k) * np.tanh((y - k) / (.88 - k)), y)
    return x
def put(group, id, clips, g=0., near=1.6, lo=70, hi=None, to=-16.):
    """g: how loud it is in the world, in dB against a hammer blow close by"""
    clips = [level(fade(band(c, lo, hi), .002, .012), to) for c in clips]; assert clips, id
    GROUP.setdefault(group, []); IDS[id] = dict(f=group, g=round(db(g), 4), near=near, v=[])
    for c in clips: GROUP[group].append((id, c))
def mp3(name, y, kbps):
    OUT.mkdir(exist_ok=True); w = OUT / (name + '.wav'); wavfile.write(w, SR, (np.clip(y, -1, 1) * 32767).astype(np.int16)); subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', str(w), '-map_metadata', '-1', '-codec:a', 'libmp3lame', '-b:a', f'{kbps}k', '-compression_level', '0', str(OUT / (name + '.mp3'))], check=True); w.unlink(); FILES[name] = dict(secs=round(len(y) / SR, 2), kb=round((OUT / (name + '.mp3')).stat().st_size / 1024), ch=1 if y.ndim == 1 else 2)
def tape(group, kbps=64):
    y = [np.zeros(T(.1))]; at = .1
    for id, c in GROUP[group]: IDS[id]['v'].append([round(at, 4), round(len(c) / SR, 4)]); n = len(c) + T(.09); n += -n % 32; y += [c, np.zeros(n - len(c))]; at += n / SR
    mp3(group, np.concatenate(y + [np.zeros(T(.2))]), kbps)
LEAD = .25
def round_(x, F):
    """a piece that ends where it begins"""
    L = len(x) - T(F); k = np.sin(np.linspace(0, np.pi / 2, T(F))); k = k if x.ndim == 1 else k[:, None]; z = x[:L].copy(); z[:T(F)] = x[:T(F)] * k + x[L:L + T(F)] * k[::-1]; return z
def join(xs, F=.4):
    y = xs[0]; k = np.sin(np.linspace(0, np.pi / 2, T(F)))
    for x in xs[1:]: y = np.concatenate([y[:-T(F)], y[-T(F):] * k[::-1] + x[:T(F)] * k, x[T(F):]])
    return y
def even(x, w=.4, much=.7):
    """takes the swells out of a recording, so that nothing in the round calls attention to itself"""
    e = env(x, w); m = np.median(e); return x * (m / np.maximum(e, m * .1)) ** much
def loop(id, x, g=0., near=1.6, F=.5, kbps=48, to=-24., lo=60, hi=None, name=None, wide=0., bed=False):
    """a loop has its own file: a quarter of a second of the round before its start and after its end, so that the joint is inside the sound whatever the mp3 adds"""
    x = band(x, lo, hi); z = round_(x, F)
    if wide: k = T(wide); z = np.stack([z * .75 + np.roll(z, len(z) // 2 + k) * .55, z * .75 + np.roll(z, len(z) // 3 - k) * .55], 1)
    z = z * db(to - lev(z)); p = np.abs(z).max(); z = z if p < .8 else np.tanh(z / .8) * .8; q = T(LEAD); y = np.concatenate([z[-q:], z, z[:q]]); f = name or id.replace(':', '-'); mp3(f, y, kbps); IDS[id] = dict(f=f, g=round(db(g), 4), near=near, loop=[LEAD, round(len(z) / SR, 6)], **(dict(bed=1) if bed else {}))

# ---------- the list ----------
def feet():
    p = lambda *a, **k: put('feet', *a, **k); E = events
    p('step:vinyl', E('170505', 8, .26, r=.96, tail=.13), -5, hi=9000); p('step:concrete', E('431902', 7, .28, .005), -5)
    p('step:gravel', peaks('267499', 4, .42, .08) + peaks('398778', 4, .42, .08), -4); p('step:soil', whole('223154', '166510') + [trim(cut('g:equipment-soil-steps-01', 0, .5))] + peaks('422854', 2, .45, .08), -5, hi=8000)
    v = E('170505', 5, .22, r=.8); c = [cut(k, a, a + .3, r=.8) for k, a in (('o:various-paper-sound-effects/paper_crushed_-_1', .05), ('o:various-paper-sound-effects/paper_crushed_-_1', .5), ('o:various-paper-sound-effects/paper_crushed_-_2', .1), ('g:props-paper-02', .02), ('g:props-paper-04', .05))]; p('step:card', [over(band(a, None, 1200), alike(b, a), -7) for a, b in zip(v, c)], -5, hi=7000)
    p('step:wet', whole('g:effects-footstep-wet-01', 'g:effects-footstep-wet-02', 'g:effects-footstep-wet-03') + E('335760', 3, .35), -4); p('step:metal', whole('421134', '421147') + E('422687', 2, .5) + peaks('50724', 2, .45, .05), -3); p('step:rug', E('371017', 3, .3, d=-18) + peaks('271925', 3, .3, .05, sep=.5), -9, lo=110, hi=5000); p('step:glass', peaks('404923', 3, .4, .05) + peaks('208696', 2, .35, .05, a=1.6), -4)
    p('cart:rattle', whole('b:BB_Retail*/Rattle 1', 'b:BB_Retail*/Rattle 2', 'b:BB_Retail*/Rattle 3') + peaks('b:BB_Retail*/Metal Rattling 1', 3, .6, .05), -11, near=2); p('cart:hit', [over(a, alike(b, a), -5) for a, b in zip(whole('b:BB_Retail*/Bang on Shelf 3', 'b:BB_Retail*/Bang on Shelf 4', 'b:BB_Retail*/Bang on Shelf 2'), whole('g:props-metal-09', 'g:props-metal-05', 'g:hardware-metal-slam-01'))], -4, near=2.5)
def stuff():
    p = lambda *a, **k: put('stuff', *a, **k); E, W = events, whole; can = 'b:Micro Pack - Small Can/Small '; bb = 'b:BB_Retail*/'; ow = 'g:household-'
    p('pick:tin', E(can + 'Can - Drag on Tile', 3, .16, r=.9), -14); p('put:tin', E(can + 'Can - Tap on Tile', 3, .2, r=.86), -11); p('hit:tin', W(can + 'Can - Dent 1', can + 'Can - Dent 2', 'g:props-pot-01', r=.9, most=.5) + E(can + 'Can - Crush 2', 1, .3), -6, near=2); p('hard:tin', W(can + 'Crushed Can - Clatter', can + 'Crushed Can - Clatter 3', 'g:props-metal-10', r=.88), -3, near=2.4)
    p('pick:glass', W('o:glass-bottle-open-close/glass_bottle_close', 'o:glass-bottle-open-close/glass_bottle_open_0', ow + 'kitchen-10'), -14); p('put:glass', W(ow + 'kitchen-12', '214188', 'g:effects-glass-04'), -12); p('hit:glass', W('g:effects-glass-02', 'g:effects-glass-03', '378846', most=.6), -7, near=2); p('hard:glass', W('f:Owlish/*/Impacts/clamour11', 'g:break-glass-falling-01', 'g:break-glass-falling-04'), -4, near=2.4)
    p('pick:plastic', W(ow + 'plastic-07', ow + 'plastic-09', ow + 'plastic-11', d=-26), -15); p('put:plastic', W(bb + 'Plastic Thump 9', bb + 'Plastic Thump 10', bb + 'Plastic Thump 3', "b:bb - Rubik*/Big Cube - Drop 1"), -13); p('hit:plastic', W(bb + 'Plastic Thump 6', bb + 'Plastic Clatter 1', bb + 'Plastic Case 3', bb + 'Plastic Thump 5', most=.5), -7, near=2); p('hard:plastic', W(bb + 'Plastic Rattle 2', bb + 'Plastic Rattle 3', bb + 'Plastic Clatter 2'), -4, near=2.2)
    p('pick:card', W('g:kenney-casino-cards-pack-take-out-2', ow + 'paper-stationery-35', ow + 'paper-stationery-10', d=-26), -15, hi=8000); p('put:card', W(ow + 'paper-stationery-15', ow + 'paper-stationery-14', ow + 'paper-stationery-18', most=.4), -13, hi=8000); p('hit:card', W(ow + 'paper-stationery-17', ow + 'paper-stationery-33', ow + 'paper-stationery-20', 'b:bb - Books*/Softcover Tap 2', most=.4), -8, near=2, hi=9000); p('hard:card', W('g:props-slam-04', bb + 'Good Thunk 2', 'b:bb - Toolbox*/Good Thunk', most=.5), -4, near=2.2, hi=7000)
    p('pick:bag', W('g:equipment-plastic-bag-pickup-01', 'g:equipment-plastic-bag-pickup-02', ow + 'plastic-12', ow + 'plastic-03', most=.75), -13); p('put:bag', W('g:equipment-plastic-bag-drop-01', 'g:equipment-plastic-bag-drop-02') + peaks(bb + 'Crinkle Plastic 3', 2, .5, .08), -13); p('hit:bag', peaks(bb + 'Crinkle Plastic 4', 2, .5, .05) + W('g:equipment-plastic-bag-drop-01', r=.85), -9, near=2)
    p('pick:paper', W(ow + 'paper-stationery-41', ow + 'paper-stationery-42', ow + 'paper-stationery-11', d=-26, most=.5), -16); p('put:paper', W('b:bb - Books*/Softcover Tap 1', ow + 'paper-stationery-12', 'g:props-paper-03', d=-28), -15); p('hit:paper', W('b:bb - Books*/Softcover Tap 2', ow + 'paper-stationery-20', 'g:props-paper-02', most=.45), -10)
    p('pick:wood', E(bb + 'Rattling Cheap Wood 1', 2, .22) + W('g:effects-wood-04'), -14); p('put:wood', W('g:hardware-wood-hit-04', 'g:hardware-wood-hit-05', 'g:break-wood-hit-01', most=.35), -11); p('hit:wood', W('g:hardware-wood-hit-08', 'g:hardware-wood-hit-09', 'g:effects-wood-hit-02', 'g:break-wood-hit-03', most=.4), -5, near=2); p('hard:wood', W('g:hardware-wood-falling-01', 'g:hardware-wood-falling-04', 'g:workshop-workshop-wood-clatter'), -3, near=2.6)
    p('pick:metal', W('g:effects-metal-06', 'g:break-metal-hit-01', bb + 'Silverware Ting 1', most=.35), -15); p('put:metal', W('g:hardware-metal-hit-03', 'g:props-metal-06', 'f:Owlish/*/Impacts/clamour5', most=.45), -11); p('hit:metal', W('g:props-metal-05', 'g:props-metal-03', 'g:effects-metal-hit-01', 'g:props-metal-07', most=.6), -5, near=2.2); p('hard:metal', W('g:hardware-metal-falling-01', 'g:hardware-metal-falling-02', 'g:workshop-workshop-loud-clatter'), -2, near=3)
    p('pick:cloth', W(ow + 'cloth-04', ow + 'cloth-05', ow + 'cloth-07', d=-26), -15, lo=100); p('put:cloth', W('g:kenney-rpg-cloth-1', 'g:kenney-rpg-cloth-3', 'o:sound-effects-pack/**/320144*', d=-28), -15, lo=100); p('hit:cloth', W('g:kenney-rpg-cloth-2', ow + 'cloth-06', 'g:kenney-rpg-cloth-1', r=.85, most=.5), -11, lo=90)
    p('pick:produce', E('b:Micro*Melon/Tap the Melon 2', 2, .25) + W('f:Owlish/*/Impacts/fruit3'), -15); p('put:produce', W('f:Owlish/*/Impacts/fruit1', 'f:Owlish/*/Impacts/fruit2', 'f:Owlish/*/Impacts/fruit3', r=1.1), -13); p('hit:produce', E('b:Micro*Melon/Knock the Melon 2', 2, .3) + W('b:Micro*Melon/Slap the Melon 2', most=.35), -8, near=2); p('hard:produce', W('o:break-pumpkin/pumpkin_break_01_0', 'o:break-pumpkin/pumpkin_break_02'), -4, near=2.2)
def tools():
    p = lambda *a, **k: put('tools', *a, **k); E, W = events, whole; bb = 'b:BB_Retail*/'; tb = 'b:bb - Toolbox*/'
    p('tape', [trim(cut(tb + 'Pull Tape 2')), trim(cut(tb + 'Pull Tape 3', 1.05, 2.45)), trim(cut(tb + 'Pull Tape 1', .1, 1.5))] + [cut('423775', 1.3, 1.75, fo=.08), cut('423775', 5.2, 5.7, fo=.08)], -6); p('tear:paper', W('o:various-paper-sound-effects/paper_ripped_-_1') + E('404497', 3, .7, .2, d=-26), -10); p('tear:card', W('g:equipment-cover-paper-tear-01', 'g:equipment-cover-paper-tear-02', r=.9), -7); p('tear:cloth', W('g:equipment-cover-paper-tear-02', 'g:equipment-cover-paper-tear-01', r=.66), -9, hi=5000); p('tear:bag', [trim(cut('o:chips-bag-sounds/opening_0', 0, 1.2)), trim(cut(bb + 'Crinkle Plastic 10', 0, 1.3))], -10); p('velcro', W('g:household-velcro-01', 'g:household-velcro-02', 'g:household-velcro-03'), -9)
    p('cut', [trim(cut('o:scissors/scissors_0', .05, .6)), trim(cut('397609'))] + E('412862', 3, .5, .08, r=1.05), -10); p('cut:knife', W(*[f'b:Micro Pack - Paper Cutter/Cut Paper {i}' for i in (2, 4, 5, 7)], d=-30, most=.9), -10); p('cut:food', W('g:equipment-apple-cut-01', 'g:equipment-apple-cut-02', 'g:equipment-apple-cut-03') + E('o:general-household-sound-effects/kitchencuttingboard01', 3, .3, .04), -9)
    p('saw', [cut('319640', .2, 1.75, fo=.12, fi=.02), cut('319640', 2.3, 3.9, fo=.12, fi=.02), cut('4-251645-A', 1.05, 2.7, fo=.12, fi=.02)], -5, near=2); p('hammer', E('419927', 6, .42, tail=.2), -1, near=3); p('drill', [trim(cut('262213', 8.05, 9.1)), trim(cut('262213', 6.55, 7.55)), trim(cut('262213', 5.05, 6.2))], -3, near=2.5); p('screw', E('b:bb - Smol*/Pipe Wrench 4', 3, .5, .08) + E('b:bb - Smol*/Pipe Wrench 3', 2, .4, .08), -10); p('ratchet', E('g:workshop-workshop-ratchet-2', 4, .36, .12), -9)
    p('zip', [trim(cut('403658', a, b)) for a, b in ((.45, 1.2), (1.9, 2.7), (5.08, 5.8), (9.3, 10.1))], -9); p('spray', E('f:Owlish/*/Water/spray-bottle', 5, .5), -11); p('spray:can', [trim(cut('g:equipment-compressed-air-spray-02', 0, .9)), trim(cut('g:equipment-compressed-air-spray-02', .9, 2.)), trim(cut('g:equipment-compressed-air-spray-01'))], -11, lo=300); p('rope', [cut('g:arsenal-quiver-leather-squeeze-07'), cut('g:arsenal-quiver-leather-squeeze-03'), cut('g:arsenal-quiver-leather-squeeze-09')], -13)
    p('sand', E('204948', 4, .6, .25), -11); p('broom', [fade(band(s, 500, 9000), .06, .25) for s in E('204948', 7, .65, .3, r=.72)[3:]] + [cut(bb + 'Scratchy Fabric 2', .1, 1., fo=.3, fi=.1)], -13); p('dig', [over(a, alike(b, a), -3) for a, b in zip(E('f:Freesound/Foley/260130*', 5, .8, .25, d=-20), [cut('o:shovel-sound/shovel_0', 0, .55), cut('223154'), cut('o:shovel-sound/shovel_0', .5), cut('g:equipment-soil-steps-01'), cut('166510')])], -8, near=2); p('plant', [trim(cut('o:sow-seeds/sow_0')), trim(cut('f:Freesound/Foley/260130*', 1.3, 1.85))], -13); p('watering', [cut('316778', .0, 2., fo=.4, fi=.1), cut('316778', 2.2, 4.4, fo=.4, fi=.1), cut('316778', 4.1, 6.2, fo=.4, fi=.1)], -12)
    p('write', [cut('425664', .95, 2.3, fo=.1), cut('425664', 2.9, 3.8, fo=.1), cut('235503', 1., 2.4, fo=.1), cut('235503', 6., 7.2, fo=.1)], -16, lo=200); p('page', [trim(cut('b:bb - Books*/Page Turn Fast', a, b), -30) for a, b in ((0, .95), (1.45, 2.35), (3., 3.65), (4.25, 5.), (5.45, 6.4))], -13); p('book', W('b:bb - Books*/Hardcover Tap 2', bb + 'Jostle Books 1', bb + 'Jostle Books 2', most=.7), -12); p('wash', [cut('333350', .2, 1.9, fo=.3, fi=.05), cut('333350', 2.6, 4.6, fo=.4, fi=.1)], -10)
def packs():
    p = lambda *a, **k: put('packs', *a, **k); E, W = events, whole; pb = 'b:bb - Pill*/'; qb = 'o:liquid-bottle-drink-set/**/'
    p('can:open', [trim(cut('5-250753-A', .9, 3.1)), trim(cut('2-130245-A', 1.3, 3.1))], -8); p('can:tab', [trim(cut(k, a, b), -34) for k, a, b in (('1-69165-A', .7, 1.4), ('2-144031-A', .2, .9), ('4-264453-A', 0., 1.3), ('5-236299-A', 0., 1.3))], -7); p('bottle:open', W('g:equipment-bottle-plastic-lid-unscrew-01', pb + 'Twist Cap 2') + [trim(cut(qb + 'bottle-open-05')), trim(cut(qb + 'bottle-open-01'))], -12); p('bottle:close', W('g:equipment-bottle-plastic-lid-screw-01') + [trim(cut(pb + 'Twist Cap 1', .05, 1.05))] + W(pb + 'Cap Click 2'), -13); p('jar:open', W('b:BB_Retail*/Metal Lid 1', 'b:BB_Retail*/Metal Lid 5', most=1.2) + E('b:BB_Retail*/Metal Lid 3', 1, 1.1), -11); p('cork', W('g:accessory-bottle-glass-uncork-02', 'g:accessory-bottle-glass-uncork-04'), -14)
    p('bag:open', [trim(cut('o:chips-bag-sounds/opening_0')), trim(cut('b:BB_Retail*/Crinkle Plastic 4')), trim(cut('b:BB_Retail*/Crinkle Plastic 10', 0, 2.))], -10); p('box:open', W('g:kenney-casino-cards-pack-open-1', 'g:kenney-casino-cards-pack-open-2') + [over(a, alike(b, a), -4) for a, b in zip(W('g:household-paper-stationery-13', 'g:household-paper-stationery-39'), W('g:equipment-cover-paper-tear-01', 'g:props-paper-04'))], -10); p('pills', W(pb + 'Multivitamin - Shake 1', pb + 'Vitamin D - Shake 1', pb + 'Prescription - Shake 1'), -12)
    p('pour', [cut('272216', .6, 3.4, fo=.4), cut('5-205589-A', .45, 2.9, fo=.4), cut('3-154439-A', .25, 2.6, fo=.4)], -9); p('fill', [cut('o:teapot-sounds/water_to_teapot', 3.1, 6.6, fo=.5, fi=.05), cut('4-182839-A', .3, 3.4, fo=.5, fi=.1)], -9); p('splash', W('148317', '143257', '390005', '317654'), -12, near=2); p('drip', W('g:equipment-water-drop-01', 'g:equipment-water-drop-02', 'g:equipment-water-drop-03') + E('273331', 4, .3), -13, near=2)
    p('drink', [trim(cut('f:Owlish/*/Human/drink-sip-and-swallow')), trim(cut('1-56270-A', .15, 2.05)), trim(cut('1-37226-A', 1., 2.45))], -13); p('gulp', W('f:Owlish/*/Impacts/gulp1', 'f:Owlish/*/Impacts/gulp2', 'g:household-drink-03', 'g:household-drink-02'), -13)
    c = 'o:7-eating-crunches/**/crunch.'; q = 'o:crunch-sounds-cucumber/crunch_'; b = 'o:crunch-sounds-burnt-toast/crunch_'; p('eat:crunch', W(c + '1', c + '2', c + '6', q + '1_0', q + '6_0', q + '5_0'), -11); p('eat:chips', W(b + '7', b + '9', b + '8', b + '10', c + '7'), -11); p('eat:soft', W(q + '3_0', 'o:crunchy-bite/crunchybite_0') + [trim(cut('3-169907-A', .05, .75)), trim(cut('3-169907-A', .75, 1.45)), trim(cut('5-204114-A', 0, .75))], -15, hi=6000)
def heat():
    p = lambda *a, **k: put('heat', *a, **k); E, W = events, whole
    p('match', [trim(cut('378633', .22, 2.1), -40), trim(cut('378632', 1.1, 3.), -40)], -8); p('lighter', W('g:equipment-lighter-light-01', '398977') + [trim(cut('235611', .2, .6)), trim(cut('202748', 1.5, 1.9))], -11); p('fire:start', [cut('381862', 0, 1.9, fo=.7, fi=.1), cut('381856', 0, 1.9, fo=.7, fi=.1)], -6, near=2); p('fire:out', [over(cut('351277', a, a + 2.4, fo=2.1), alike(cut(f'o:steam-release-sounds/**/steam hisses - Marker #{i}'), rec('351277')), 2) for a, i in ((2., 1), (6., 3), (10., 5))], -9, near=2); p('steam', W(*[f'o:steam-release-sounds/**/steam hisses - Marker #{i}' for i in (2, 4, 5)], d=-46), -11, near=2); p('extinguisher', [cut('371839', 3.8, 6.4, fo=.5), cut('371839', 8.5, 10.2, fo=.4)], -3, near=3)
    p('switch', W('o:light-switch*/**/light_switch_turn_on', 'o:light-switch*/**/light_switch_turn_off', 'g:effects-switch-01', 'g:effects-switch-02'), -12); p('click', E('b:bb - Smol*/Click Button 1', 1, .3, .01) + E('b:bb - Smol*/Click Button 2', 1, .3, .01) + E('b:bb - Smol*/Click Button 4', 1, .3, .01), -15); p('battery', W('b:bb - Smol*/Spring Loaded Plastic 1', 'b:bb - Smol*/Spring Loaded Plastic 2', 'b:bb - Smol*/Spring Loaded Plastic 4'), -13); p('plug', W('f:Owlish/*/Technology/plugpull') + E('f:Owlish/*/Technology/plugpull2', 1, .3), -12); p('spark', peaks('396240', 4, .5, .04, a=1.4), -8, near=2)
def store():
    p = lambda *a, **k: put('store', *a, **k); E, W = events, whole
    p('glass:break', [trim(cut('204185', 1.15, 2.9)), trim(cut('244238')), trim(cut('2-112213-A', .5, 2.4)), trim(cut('3-203371-A', 0, 1.6))], 0, near=3); p('wood:break', W('g:hardware-wood-breaking-01', 'g:hardware-wood-breaking-02', '109359', most=1.4), -2, near=3); p('door:open', W('g:doors-door-open-01', 'g:doors-door-open-02', 'g:doors-door-open-05'), -7, near=2.5); p('door:close', W('g:doors-door-close-01', 'g:doors-door-close-02', 'g:doors-door-close-03', 'g:doors-door-close-04'), -5, near=2.5)
    p('snap', [over(trim(cut('b:bb - Toolbox*/SNAP', 0, .3)), alike(trim(cut('g:hardware-metal-spring-02')), rec('b:bb - Toolbox*/SNAP')), -8), over(trim(cut('b:Micro Pack - Paper Cutter/Lid Snap')), alike(trim(cut('g:hardware-metal-spring-02')), rec('b:Micro Pack - Paper Cutter/Lid Snap')), -9)], -6, near=2.5)
    p('door:creak', [cut('382980', .02, 1.2, fo=.2, fi=.03), cut('382980', 1.45, 3.4, fo=.3, fi=.03), cut('104096', 0, 2.05, fo=.3, fi=.03), cut('o:creaky-door*/creaky_door_hinge', .05, 2.2, fo=.4, fi=.05)], -11, near=2.5); p('grille', [over(cut('b:BB_Retail*/Metal Rattling 2', 0, 1.9, r=.8, fo=.4), alike(cut('g:hardware-metal-sheet-03'), rec('b:BB_Retail*/Metal Rattling 2')), -6), over(cut('b:BB_Retail*/Metal Rattling 2', 2.2, 4.3, r=.8, fo=.4), alike(cut('g:hardware-metal-sheet-01'), rec('b:BB_Retail*/Metal Rattling 2')), -6), cut('b:BB_Retail*/Metal Rattling 1', .3, 2.4, r=.75, fo=.5)], -3, near=4); p('shelf', W(*[f'b:BB_Retail*/Bang on Shelf {i}' for i in (1, 2, 3, 4)]), -7, near=2.5)
    p('creak', [cut('o:tree-creaking/tree_creak', .1, 1.9, fo=.3, fi=.05, r=.85), cut('o:tree-creaking/tree_creak', 2.8, 3.6, fo=.2, fi=.05, r=.8), cut('b:bb - Toolbox*/Metal Hinge 2', 1.3, 2.35, fo=.3, fi=.05, r=.7), cut('o:creaky-door*/creaky_door_hinge', .05, 1.6, r=.6, fo=.4, fi=.05), cut('o:spring-sounds/**/door spring - Region #3', r=.7, fo=.4), trim(cut('b:BB_Retail*/Metal Clank 1', .4, 1.2, r=.7))], -9, near=5, hi=5000)
    p('knock', [over(cut('412857', .95, 3.1, fo=.2), alike(cut('b:BB_Retail*/Metal Rattling 1', .3, 2.4), rec('412857')), -12), over(cut('412856', 1.55, 2.9, fo=.2), alike(cut('b:BB_Retail*/Metal Rattling 1', 1.5, 3.), rec('412856')), -12)], -5, near=4); p('chain', [cut('147589', .15, 3., fo=.3), cut('147589', 3.5, 6., fo=.3)], -7, near=3); p('plane', [cut('341113', 2, 14, fo=5, fi=4)], -16, near=30, hi=900); p('whistle', [cut('407394', 0, 3.2, r=1.9, fo=.4, fi=.15)], -13, near=2)
    p('toilet', [cut('1-56269-A', 0, 5, fo=1.4)], -5, near=2)
def thunder():
    c = {k: cut(k, a, b, fo=2.5, fi=.05) for k, a, b in (('434155', .5, 11.2), ('353646', .1, 9.8), ('193333', .4, 9.5), ('341947', 4.6, 13.))}
    put('thunder', 'thunder', [c['434155'], c['353646']], 0, near=30, lo=28, hi=6000); put('thunder', 'thunder:far', [c['193333'], c['341947']], -7, near=30, lo=28, hi=3000)
def alive():
    p = lambda *a, **k: put('alive', *a, **k); E, W = events, whole; cat = 'b:Micro Pack - Cat Meows/Cat Meows - Food Time '
    p('cough', W('o:sound-effects-pack/**/cough2', 'o:sound-effects-pack/**/cough1') + [trim(cut('391284')), trim(cut('360890', 0, .8))], -9); p('yawn', [trim(cut('f:Owlish/*/Human/yawn2'), -34), trim(cut('f:Owlish/*/Human/yawn1'), -34)], -15); p('sneeze', [trim(cut('1-54505-A', 1.3, 2.4))], -8); p('shiver', [trim(cut('f:Owlish/*/Human/scared-breathing', .65, 2.95), -34), trim(cut('f:Owlish/*/Human/scared-breathing', 8.9, 11.3), -34)], -15); p('breath', [trim(cut('f:Owlish/*/Human/breath-male', a, b), -34) for a, b in ((.2, 1.85), (1.9, 3.3), (4.4, 5.65))], -18); p('sick', [trim(cut('o:sick-noises/sickness', 0, 3.3))], -10); p('gasp', W('401333', '344416'), -11)
    p('cat:meow', W('412017', cat + '8', cat + '9', cat + '12', cat + '16'), -9, near=2); p('rat', W('o:squeaky-rat/**/qubodupSqueakyRatPain', 'o:squeaky-rat/**/qubodupSqueakyRatAttack') + [trim(cut('o:mouse-imitation/mouse-2'))], -15, near=2); p('owl', [trim(cut('415153', .3, 1.7)), trim(cut('415153', 3., 5.4))], -14, near=8); p('bird', [trim(cut('2-122616-A', 0, 1.35)), trim(cut('2-122616-A', 2.5, 4.4))], -17, near=5); p('fly:by', [trim(cut('352075', .05, .85)), trim(cut('276549', .3, 2.4))], -17)
def broken():
    """round 2: things that break, spill, tear and seat"""
    p = lambda *a, **k: put('broken', *a, **k); W = whole; bb = 'b:BB_Retail*/'; sm = 'b:bb - Smol*/'; can = 'b:Micro Pack - Small Can/Small '; pl = 'b:bb - Pill*/'; q = 'o:8-wet-squish*/**/impactsplat0'; r = np.random.default_rng(9)
    def lay(first, *more):
        """several recordings over each other: (what, dB against the first one, seconds later)"""
        y = first
        for x, g, at in more: y = over(y, alike(x, first), g, at)
        return y
    def rain(pool, n, a, b, g, seed):
        """small things coming down one after another"""
        u = np.random.default_rng(seed); return [(slow(pool[int(u.integers(len(pool)))], u.uniform(.85, 1.2)), g - 9 * k / n + u.uniform(-3, 2), a + (b - a) * (k / n) ** 1.3 + u.uniform(0, .05)) for k in range(n)]
    bits = W('g:break-glass-falling-02', 'g:break-glass-falling-03', 'g:break-glass-falling-01', 'g:break-glass-breaking-03', 'g:props-glass-03', '199906')
    p('glass:crack', [lay(trim(cut('g:kenney-impact-impact-glass-heavy-00' + i)), (cut('404923', a, b), g, at)) for i, a, b, g, at in (('0', .22, .40, 1, .012), ('3', .48, .74, 1, .01), ('4', .78, 1.2, 0, .015), ('1', .22, .74, -1, .01))], -7, near=2.5)
    p('glass:big', [lay(trim(cut('171996', 0, 2.9)), (trim(cut('2-173618-A', 0, 2.7)), -4, .08), *rain(bits, 9, 1.1, 2.9, -13, 1)), lay(trim(cut('4-204777-C', 0, 1.6)), (trim(cut('2-112213-A', .5, 3.9)), -3, .12), *rain(bits, 9, 1.0, 2.8, -13, 2)), lay(trim(cut('389793', .05, 2.2)), (trim(cut('2-173559-A', .1, 1.9)), -2, .05), (trim(cut('2-173607-A', 0, 2.)), -6, .5), *rain(bits, 10, 1.2, 3., -12, 3))], 2, near=5)
    p('glass:screen', [lay(slow(trim(cut(a)), .8), (trim(cut(b, 0, 1.7)), 1, .015), *rain(bits, 5, .45, 1.2, -14, i)) for i, (a, b) in enumerate(((bb + 'Plastic Thump 5', '3-203371-A'), ('g:props-slam-03', '276938'), (bb + 'Good Thunk 2', '321143')))], -1, near=3.5)
    p('ceramic:break', [lay(slow(trim(cut('214188', 0, .16)), .8), (trim(cut('g:props-dishes-03')), 2, .01)), lay(trim(cut('214187', 0, .2)), (trim(cut('g:break-rock-breaking-01')), 1, .012), (trim(cut('g:break-rock-falling-05')), -8, .3)), trim(cut('370298', .985, 1.6)), lay(slow(trim(cut('f:Owlish/*/Impacts/clamour10')), .85), (trim(cut('g:break-rock-breaking-02')), -3, .02), (trim(cut('g:break-rock-falling-09')), -9, .25))], -4, near=2.4)
    p('jug:split', [lay(slow(trim(cut(bb + a)), .85), (trim(cut('195955')), 1, .01), (trim(cut(b, c, d)), 0, .03)) for a, b, c, d in (('Plastic Thump 6', '316744', 0, 1.45), ('Plastic Clatter 1', '415668', .1, 1.9), ('Plastic Thump 5', '148317', 0, 1.2))], -5, near=2.4)
    p('splat', [lay(trim(cut('o:break-pumpkin/pumpkin_break_01_0'), -30), (trim(cut(q + '3.mp3')), -4, .01)), trim(cut(q + '1.mp3', 0, .8)), trim(cut(q + '4.mp3', .12, .8)), lay(trim(cut('o:break-pumpkin/pumpkin_break_02'), -30), (trim(cut(q + '8.mp3')), -5, .015)), trim(cut(q + '5.mp3', .11, .85))], -8, near=2)
    p('tear:sack', [lay(slow(trim(cut(bb + 'Crinkle Plastic 10', 0, 1.5)), .8), (slow(trim(cut('g:equipment-cover-paper-tear-02')), .7), -3, .15), (cut('o:sow-seeds/sow_0', 0, .95), -12, 1.)), lay(slow(trim(cut(bb + 'Crinkle Plastic 3', 0, 1.7)), .75), (slow(trim(cut('g:equipment-cover-paper-tear-01')), .72), -2, .1), (cut('o:sow-seeds/sow_0', 0, .95), -12, .9)), lay(slow(trim(cut('b:Micro*Melon/Rip and Tear 1', 0, 1.45)), .9), (trim(cut(bb + 'Crumple Thick Plastic 2')), -4, .05), (cut('o:sow-seeds/sow_0', 0, .95), -11, .9))], -7, near=2, hi=9000)
    p('spill', [lay(trim(cut('195955')), (cut('415668', .3, 1.9, fo=.7), -4, .05)), cut('415668', .12, 2.1, fo=.8), lay(trim(cut('390005', .1, 1.)), (cut('415668', 2.1, 3.6, fo=.8), -8, .08)), trim(cut('389997', 1., 2.2))], -10, near=2)
    b = [fade(band(x, 400, 9000), .06, .22) for x in events('204948', 7, .65, .3, r=.72)[1:5]]; p('sweep', [lay(x, *rain(bits, 5, .05, .5, -5, 20 + i)) for i, x in enumerate(b)], -12)
    hiss = [cut(f'o:steam-release-sounds/**/steam hisses - Marker #{i}', .02, .42, fo=.25) for i in (2, 4, 5)]; p('gas:screw', [lay(trim(cut(bb + 'Metal Lid 3', 0, 1.05)), (hiss[0], -8, .85)), lay(trim(cut(bb + 'Metal Lid 5', 0, 1.55)), (hiss[1], -8, 1.2)), lay(slow(trim(cut(bb + 'Metal Lid 1', 0, 1.1)), .9), (hiss[2], -8, .95))], -13)
    p('clunk', [lay(trim(cut(bb + 'Metal Thunk 2')), (trim(cut('g:kenney-rpg-metal-latch')), -4, .012)), trim(cut('g:hardware-metal-close-01')), lay(trim(cut(bb + 'Metal Thunk 3')), (trim(cut('g:accessory-keyhole-lockbox-unlock-01')), -5, .01)), lay(trim(cut(bb + 'Metal Thunk 1', 0, .4)), (trim(cut('g:hardware-metal-hit-03')), -6, .01))], -11, near=2)
    p('snapin', [lay(trim(cut(sm + 'Spring Loaded Plastic 4')), (trim(cut(bb + 'Plastic Case 3')), -5, .008)), lay(trim(cut(pl + 'Cap Click 1')), (trim(cut(bb + 'Plastic Thump 9')), -4, .006)), lay(trim(cut(pl + 'Cap Click 2')), (trim(cut("b:bb - Rubik*/Small Cube - Drop 1")), -4, .008))], -14)
    p('battery:door', [lay(cut(bb + 'Smooth Texture 6', .05, .45, fo=.05), (trim(cut(pl + 'Cap Click 2')), 1, .33)), lay(cut(sm + 'Spring Loaded Plastic 5', .02, .5, fo=.08), (trim(cut(pl + 'Cap Click 1')), 2, .36)), trim(cut(sm + 'Spring Loaded Plastic 2'))], -16)
    tins = W(can + 'Crushed Can - Clatter', can + 'Crushed Can - Clatter 3', can + 'Can - Dent 1', 'g:props-pot-01', most=.4) + events(can + 'Can - Tap on Tile', 3, .2, r=.86); cards = W('g:household-paper-stationery-17', 'g:household-paper-stationery-33', 'g:household-paper-stationery-15', 'g:household-paper-stationery-14', bb + 'Plastic Clatter 1', most=.4)
    p('shelf:hit', [lay(trim(cut(bb + f'Bang on Shelf {k}')), (trim(cut(t)), -1, .02), *rain(tins, 7, .08, 1.25, -4, 40 + k), *rain(cards, 6, .05, 1., -4, 50 + k)) for k, t in ((3, 'g:props-slam-04'), (4, bb + 'Good Thunk 2'), (2, 'g:props-metal-09'))], -1, near=3)
    g = 'g:accessory-metal-pot-drop-grain-02'; w = rec('g:accessory-wood-bowl-drop-grain-01')[T(.4):T(2.8)]; m = band(rec(g)[T(.35):T(5.9)], None, 8000); w = w * db(lev(m) - lev(w)); loop('pour:grain', even(join([w, m, w], .4), .3, .7), -7, 1.5, .7, 56, lo=200)
    e = band(even(rec('f:Freesound/Foley/260130*')[T(.2):T(20)], .12, .95), 150, 5200, 1); ww = join([w, w[::-1], w, w[::-1]], .3); s = band(even(slow(ww, .5), .3, .8), 90, 2600, 1); n = min(len(e), len(s)); loop('pour:soil', e[:n] + s[:n] * db(lev(e[:n]) - lev(s[:n]) + 1), -8, 1.5, .8, 56, lo=100, hi=6500)
    a = rec('5-205589-A')[T(.5):T(4.9)]; c = rec('3-154439-A')[T(.3):T(3.1)]; x = even(join([a, c * db(lev(a) - lev(c))], .5), .4, .7); v = even(rec('o:teapot-sounds/water_to_teapot')[T(3.2):], .4, .7)[:len(x)]; loop('pour:water', x + v * db(lev(x) - lev(v) - 5), -9, 1.5, .7, 56, lo=120)
def loops():
    bb = 'b:BB_Retail*/'; ch = 'b:Micro Pack - Chairmat/Chair Roll '
    r = join([even(cut(ch + '1', .15, 2.6, fi=0, fo=0), .3, .5), even(cut(ch + '3', .15, 2.2, fi=0, fo=0), .3, .5), even(cut(ch + '1', .5, 2.5, fi=0, fo=0), .3, .5), even(cut(ch + '2', .2, 2.4, fi=0, fo=0), .3, .5)], .35); m = join([cut(bb + 'Metal Rattling 1', .1, 3.6, fi=0, fo=0), cut(bb + 'Metal Rattling 2', .2, 4.6, fi=0, fo=0)], .35)[:len(r)]; loop('cart:roll', over(r, m * db(lev(r) - lev(m)), -8), -10, 2, kbps=48)
    loop('fire:small', even(rec('400900')[T(3):T(17)], 1.5, .8), -11, 1.6, 1., 56); loop('fire:big', over(even(rec('249418')[T(1):T(15)], 1.5, .8), alike(even(rec('387924')[T(2):T(16)], 1.5, .8), rec('249418')), -11), -2, 3, 1., 56, lo=75); loop('gas', rec('342637')[T(2):T(9)], -16, 1.4, .8, 40); loop('boil', rec('353111')[T(2):T(12)], -13, 1.4, .8); loop('sizzle', rec('351277')[T(2):T(11)], -13, 1.4, .8, 56)
    loop('water:run', rec('f:Owlish/*/Water/tap-water-1')[T(2.2):T(9.6)], -10, 1.6, .7, 72); loop('fly', join([rec('1-46938-A')[T(.1):T(4.9)], rec('5-198278-A')[T(.3):T(4.6)] * db(lev(rec('1-46938-A')) - lev(rec('5-198278-A')) - 2)], .5), -19, 1.2, .5, 48, lo=120); loop('cat:purr', even(rec('376392')[T(3):T(12)], .8, .5), -14, 1, .6, 40, lo=30)
    x = rec('372087'); e = x[T(.0):T(2.)]; loop('alarm', np.concatenate([e[:T(1.94)], e[:T(1.07)] * 1., np.zeros(T(.05))]), -1, 5, .02, 48, lo=300); loop('crank', even(rec('155390')[T(3):T(13)], .5, .4), -10, 1.6, .5, 64); loop('fan', rec('b:bb - Fans*/Small Fan')[T(5):T(13)], -15, 1.8, .8, 40)
    x = rec('b:Micro*NazdyNate*/*EM Room Noise 3')[T(.5):T(12.5)]; loop('radio', over(x, alike(rec('b:Micro*NazdyNate*/*EM Room Noise 2')[T(.5):T(12.5)], x), -3), -15, 1.4, .4, 48, lo=300, hi=4800); loop('snore', rec('2-52001-A')[T(0):T(4.6)], -16, 1.4, .4, 40); h = rec('o:heartbeat-sounds/heartbeat_slow_0'); loop('heart', np.concatenate([h, h[:T(.02)]]), -15, 1, .02, 40, lo=25, to=-22)
def beds():
    # the hall: the air of a real, still building with a little of the world outside coming through the roof windows, and at night the same air an octave lower with crickets far behind the wall
    air = even(rec('b:bb - Fans*/Outside')[T(3):T(33)], 1.5, .9); birds = even(join([rec('4-187769-A')[T(.1):T(4.9)], rec('4-187769-B')[T(.1):T(4.9)], rec('4-182795-A')[T(.1):T(4.9)]] * 3, .6), 2, .3)
    n = T(26); a = band(air[:n], 40, 500, 1); b = np.zeros(n); q = band(birds, 700, 3200)[:n]; b[:len(q)] = q; loop('bed:day', a + b * db(lev(a) - lev(b) - 9), -19, F=3, kbps=56, lo=40, hi=6000, wide=.013, bed=True)
    a = band(slow(air, .5)[:n], 32, 260, 1); c = join([rec('3-129678-A')[T(.1):T(4.9)], rec('3-129678-A')[T(.4):T(4.6)]] * 4, .8)[:n]; c = np.pad(band(c, 1500, 4500), (0, max(0, n - len(c)))); loop('bed:night', a + c * db(lev(a) - lev(c) - 14), -19, F=3, kbps=56, lo=30, hi=5500, wide=.017, bed=True)
    w = rec('f:Freesound/Nature/557188*'); loop('bed:wind', even(w[T(4):T(32)], 2, .6), -13, F=3, kbps=64, lo=45, hi=7000, wide=.013, bed=True); loop('bed:rain', even(rec('390270')[T(.5):T(18.5)], 2, .7), -15, F=2, kbps=72, lo=90, hi=9000, wide=.011, bed=True); loop('bed:storm', over(even(rec('397409')[T(.5):T(17.8)], 2, .7), alike(even(rec('232731')[T(.3):T(15.9)], 2, .7), rec('397409')), -4), -10, F=2, kbps=80, lo=60, hi=10000, wide=.011, bed=True); loop('bed:drip', rec('o:dripping-water-loop/atmosbasement*'), -15, F=1.2, kbps=64, lo=150, wide=.02, bed=True)
def hall():
    """echoes of a room of 60 x 42 x 5.8 m (and of a tiled one of 4 x 4 x 3 m): every mirror image of the source up to a third of a second, then the dense tail that such a room has. One second and a half to die away, faster for high notes"""
    r = np.random.default_rng(7)
    for name, dim, src, ear, take, secs, rt in (('hall', (60., 5.8, 42.), (28., 1.2, 20.), (33., 1.6, 24.), .80, 2.3, (2.0, 1.55, .8)), ('small', (4., 3., 4.), (1.1, 1., 1.4), (2.6, 1.6, 2.3), .86, .9, (.8, .75, .45))):
        n = T(secs); h = np.zeros((n, 2)); c = 343.
        N = [int(np.ceil(.34 * c / d / 2)) + 1 if name == 'hall' else 9 for d in dim]
        for i in range(-min(N[0], 4), min(N[0], 4) + 1):
            for j in range(-min(N[1], 12), min(N[1], 12) + 1):
                for k in range(-min(N[2], 4), min(N[2], 4) + 1):
                    for sx in (1, -1):
                        for sy in (1, -1):
                            for sz in (1, -1):
                                p = [2 * a * d + s * q for a, d, s, q in zip((i, j, k), dim, (sx, sy, sz), src)]; hits = abs(2 * i - (sx < 0)) + abs(2 * j - (sy < 0)) + abs(2 * k - (sz < 0)); v = np.array(p) - ear; L = np.sqrt((v ** 2).sum()) + r.uniform(0, .12) * hits
                                if hits == 0 or L / c > .34: continue
                                g = take ** hits / L * r.uniform(.7, 1.); side = v[0] / L
                                for e in (0, 1): t = T(L / c + (side if e == 0 else -side) * .00032); h[t, e] += g * (1 + (-side if e == 0 else side) * .45) * (1 if (hits + e) % 2 else -1) if t < n else 0
        t = np.arange(n) / SR; z = r.standard_normal((n, 2)); w = sum(band(z, lo, hi) * np.exp(-6.9 * t / q)[:, None] for (lo, hi), q in zip(((80, 500), (500, 3000), (3000, 9000)), rt)); on = T(.05 if name == 'hall' else .012); w *= (np.clip((np.arange(n) - on * .4) / on, 0, 1) ** 1.5)[:, None]; e1 = np.sqrt((h ** 2).sum()); w *= e1 / np.sqrt((w ** 2).sum()) * (1.5 if name == 'hall' else 1.); y = band(h, 60, 7000, 1) + w; y -= y.mean(0); y[-T(.1):] *= np.linspace(1, 0, T(.1))[:, None]; y /= np.sqrt((y ** 2).sum(0)).mean(); FILES.pop(name, None); mp3(name, y / np.abs(y).max() * .8, 80)

if __name__ == '__main__':
    old = json.loads((OUT / 'sounds.json').read_text()) if (OUT / 'sounds.json').exists() else {}; only = sys.argv[2:]; keep = {k: v for k, v in old.get('ids', {}).items()}
    for f in (feet, stuff, tools, packs, heat, store, thunder, alive, broken, loops, beds, hall):
        if only and f.__name__ not in only: continue
        f(); GROUP.get(f.__name__) and tape(f.__name__, 72 if f.__name__ != 'thunder' else 56); print(f.__name__, len(IDS), 'ids', flush=True)
    ids = {**keep, **IDS} if only else {**{k: v for k, v in keep.items() if v['f'] == 'touch' or v['f'].startswith('music')}, **IDS}; files = {**old.get('files', {}), **FILES}; cred = sorted(set(CRED) | (set(old.get('credits', [])) if only else {c for c in old.get('credits', []) if 'VS Chamber' in c})); files = {k: v for k, v in files.items() if (OUT / (k + '.mp3')).exists()}
    (OUT / 'sounds.json').write_text(json.dumps(dict(note='Recordings only. All of them are CC0: given to the public domain by their makers, who are named here.', lead=LEAD, files=files, ids=ids, credits=cred), indent=0, separators=(',', ':'), ensure_ascii=False)); print(len(ids), 'ids,', len(files), 'files,', sum(f.stat().st_size for f in OUT.glob('*.mp3')) // 1024, 'KB')
