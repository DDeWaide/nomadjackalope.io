"""python3 close.py OUT NAME... : heads from near"""
import sys; import numpy as np, cv2; import clay, beasts, props
rows = []
for n in sys.argv[2:]:
    b = beasts.make(n); M = b.build(); h = b.J['head']; k = .22 if b.H < 2.2 else .30; rows.append(clay.picture(M, w=400, h=400, views=(0, 35, 80), box=(h + np.array([-k, -.10 * k / .2, -k]), h + np.array([k, 1.55 * k, k])))[:, :, ::-1])
cv2.imwrite('/tmp/look/%s.jpg' % sys.argv[1], np.vstack([np.hstack(rows[i:i + 2]) for i in range(0, len(rows) - 1, 2)]), [1, 90])
