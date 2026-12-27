"""python3 make.py : the whole way from the CC0 library to what ships: cryptids/world/people.bin, people_c.webp, people_n.jpg and people_w.webp (the cloths, cloth.py). Afterwards ../pack.py people_c people_n. Needs /tmp/people/tools.so (see tools.c) and /tmp/people/moves.pkl (moves.py; the clothes fall in the standing pose, so from scratch: moves.py, then make.py, with the cache empty). About five minutes; people that did not change are taken from /tmp/people/cache."""
import sys, pathlib, time, pickle, os
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import numpy as np, cv2, io, hashlib
from PIL import Image
import paint, write, cloth
OUT = pathlib.Path(__file__).resolve().parents[3] / 'cryptids' / 'world'
mark = lambda b: hashlib.sha1(b).hexdigest()[:12]   # as in pack.py: so the page can tell whether the packed pictures belong to these shapes
def ship(path, data): t = path.with_name('.' + path.name + '.new'); t.write_bytes(data); os.replace(t, path); print(f'{path.name}: {len(data) / 1e6:.2f} MB', flush=True)
if __name__ == '__main__':
    t0 = time.time(); a = [x for x in sys.argv[1:] if x[0] != '-']
    if '-geo' not in sys.argv:
        SS, col, nor = paint.run(); pickle.dump(SS, open('/tmp/people/people.pkl', 'wb')); np.save('/tmp/people/col.npy', col); np.save('/tmp/people/nor.npy', nor)
        b = io.BytesIO(); Image.fromarray(col, 'RGBA').save(b, 'WEBP', quality=90, alpha_quality=92, method=4, exact=True); c = io.BytesIO(); Image.fromarray(nor).save(c, 'JPEG', quality=91, subsampling=0, optimize=True); cv2.imwrite('/tmp/people/col.jpg', cv2.resize(col[..., 2::-1], (1600, 1600), interpolation=cv2.INTER_AREA)); cv2.imwrite('/tmp/people/nor.jpg', cv2.resize(nor[..., ::-1], (1200, 1200), interpolation=cv2.INTER_AREA)); print(f'pictures {time.time() - t0:.0f} s', flush=True)
        g = write.pack(SS, dict(c=mark(b.getvalue()), n=mark(c.getvalue()))); ship(OUT / 'people_c.webp', b.getvalue()); ship(OUT / 'people_n.jpg', c.getvalue()); ship(OUT / 'people_w.webp', cloth.packed()); ship(OUT / 'people.bin', g)
    else: SS = pickle.load(open('/tmp/people/people.pkl', 'rb')); ship(OUT / 'people.bin', write.pack(SS, dict(c=mark((OUT / 'people_c.webp').read_bytes()), n=mark((OUT / 'people_n.jpg').read_bytes()))))
    print(f'done {time.time() - t0:.0f} s')
