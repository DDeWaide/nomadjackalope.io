"""python3 bake_beasts.py [NAME...] : sculpts the creatures and writes cryptids/data/beasts.json and one file for each creature"""
import sys, json, gzip, pathlib, time
import numpy as np, beasts, props
OUT = pathlib.Path(__file__).resolve().parents[2] / 'cryptids' / 'data'; OUT.mkdir(parents=True, exist_ok=True); J = OUT / 'beasts.json'; D = json.loads(J.read_text()) if J.exists() else {}
r3 = lambda a: [round(float(x), 4) for x in a]
for n in sys.argv[1:] or list(beasts.MAKE):
    t = time.time(); b = beasts.make(n); M = b.build(); s = float(np.abs(M['v']).max() * 1.0005); q, nv, f, ni, hands = b.pack(s); (OUT / (n + '.bin')).write_bytes(gzip.compress(q + f, 9, mtime=0)); m = {k: v for k, v in b.meta.items() if k not in ('handL', 'handR')}
    D[n] = dict(s=round(s, 6), v=nv, i=ni, bones=b.B, par=b.P, at=[r3(b.J[x]) for x in b.B], hand=hands, H=round(float(b.H), 3), lo=r3(M['v'].min(0)), hi=r3(M['v'].max(0)), **{k: v for k, v in m.items() if k != 'H'}); print('%-11s %5d points %5d triangles %2d bones %4d KB  %.1f s' % (n, nv, ni // 3, len(b.B), (OUT / (n + '.bin')).stat().st_size // 1024, time.time() - t), flush=True)
J.write_text(json.dumps(D, separators=(',', ':')))
