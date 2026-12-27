"""Measures the finished sounds of the game, as they are served.   nice -n 10 python3 -I _cryptids/audio/game_check.py [bray | medusa | minotaur] [PICTURES_DIR] [NAME,NAME ...]
With the name of a creature its own tape (kits.py), without one the tape of the game (game.py).
First what street_check.py measures, on game.json: takes, seconds, loudness, peaks, beginnings, ends, hiss, takes that are alike, rounds over their seam.
Then what a cut could leave behind: does a take begin and end at zero (the first and the last sample against its peak), is the tape silent between two takes, is there a step where a round closes, and do the last
and the first 50 ms of a round fit (loudness, balance of the third octaves, against 200 places inside the same round that lie 50 ms apart).
Last what each sound is in life: LUFS where it is `near` meters away, how far it carries, and its reach over the evening (evening, road and crickets together are -33 LUFS).
None of this is a pair of ears."""
import json, pathlib, sys
import numpy as np
sys.dont_write_bytecode = True; HERE = pathlib.Path(__file__).resolve(); KIT = 'game_' + sys.argv.pop(1) if len(sys.argv) > 1 and (HERE.parents[2] / 'cryptids' / 'audio' / ('game_' + sys.argv[1] + '.json')).exists() else 'game'; src = HERE.with_name('street_check.py').read_text().replace("'street.json'", repr(KIT + '.json')).rsplit('main()', 1)[0]; M = {'__file__': str(HERE), '__name__': 'check'}; exec(compile(src, 'street_check.py', 'exec'), M); SR, OUT, tape, lufs = (M[k] for k in ('SR', 'OUT', 'tape', 'lufs')); dB = lambda v: 20 * np.log10(np.asarray(v) + 1e-9)
def main():
    M['main'](); only = sys.argv[2].split(',') if len(sys.argv) > 2 else None; J = json.loads((OUT / (KIT + '.json')).read_text()); y = tape(J['file']); first = []; last = []; gap = []; n = 0
    for k, s in J['s'].items():
        for a, d, l in s['t']:
            i, m = int(round(a * SR)), int(round(d * SR)); x = y[i:i + m]; p = np.abs(x).max(); first.append((float(dB(np.abs(x[:4]).max() / p)), k)); last.append((float(dB(np.abs(x[-4:]).max() / p)), k)); gap.append((float(dB(np.abs(y[i + m + int(.012 * SR):i + m + int(.055 * SR)]).max())), k)); n += 1
    print('\n%d takes. The first four samples of a take against its peak: at most %.0f dB (%s); the last four: at most %.0f dB (%s); the loudest sample between two takes: %.0f dB (after %s)' % (n, *max(first), *max(last), *max(gap)))
    print('takes that begin above -30 dB:', sorted({k for v, k in first if v > -30}) or 'none', '  that end above -45 dB:', sorted({k for v, k in last if v > -45}) or 'none'); f3 = np.geomspace(80, 12000, 20); w = int(.05 * SR); q = np.random.default_rng(1)
    def bands(s): S = np.abs(np.fft.rfft(s * np.hanning(len(s)))) ** 2; return 10 * np.log10(np.array([S[int(u * len(s) / SR):int(v * len(s) / SR) + 1].sum() for u, v in zip(f3[:-1], f3[1:])]) + 1e-9)
    for k, r in J['beds'].items():
        x = tape(r['f']); a, L = int(round(r['lead'] * SR)), int(round(r['loop'] * SR)); z = x[a:a + L]; D = lambda s, t: (abs(float(dB(np.sqrt((s ** 2).mean())) - dB(np.sqrt((t ** 2).mean())))), float(np.sqrt(((bands(s) - bands(t)) ** 2).mean()))); e = D(z[-w:], z[:w]); U = np.array([D(z[i:i + w], z[i + w:i + 2 * w]) for i in q.integers(0, L - 2 * w, 200)]); st = abs(z[0] - z[-1]); g = np.abs(np.diff(z))
        print('round %-10s last and first 50 ms: loudness differs by %.1f dB (inside the round usually %.1f, 95%% below %.1f), balance by %.1f dB (%.1f, %.1f); step at the seam %.4f (usual %.4f, 99%% below %.4f)' % (k, e[0], np.median(U[:, 0]), np.percentile(U[:, 0], 95), e[1], np.median(U[:, 1]), np.percentile(U[:, 1], 95), st, np.median(g), np.percentile(g, 99)))
    print('\nin life: LUFS at `near`, near (m), carries (m)'); E = []
    for k, s in J['s'].items(): E.append((np.mean([l for _, _, l in s['t']]) + float(dB(s['g'])), k, s['n'], s['f']))
    for k, r in J['beds'].items(): E.append((r['l'] + float(dB(r['g'])), k + ' (round)', r['n'], r['far']))
    print('\n'.join('%6.1f  %-18s %4.1f m %5.0f m' % e for e in sorted(E, reverse=True))); print('size on the wire: %d KB' % (sum((OUT / f).stat().st_size for f in [KIT + '.json', J['file']] + [r['f'] for r in J['beds'].values()]) // 1024))
main()
