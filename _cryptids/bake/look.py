"""python3 look.py NAME... : a quick picture of creatures, from four sides, into /tmp/look/"""
import sys, time, pathlib; import numpy as np, cv2; import clay, beasts, props
out = pathlib.Path('/tmp/look'); out.mkdir(exist_ok=True)
for n in sys.argv[1:]:
    t = time.time(); b = beasts.make(n); M = b.build(); im = clay.picture(M); cv2.imwrite(str(out / (n + '.jpg')), im[:, :, ::-1], [1, 90]); print(n, 'points', len(M['v']), 'triangles', len(M['f']), 'bones', len(b.B), 'size', np.round(np.ptp(M['v'], 0), 2), '%.1f s' % (time.time() - t))
