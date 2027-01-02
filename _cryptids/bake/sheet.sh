#!/bin/sh
# sheet.sh OUT NAME NAME NAME : quick pictures of up to three creatures under each other
o=$1; shift; python3 look.py "$@" && python3 -c "
import cv2, numpy as np, sys
cv2.imwrite('/tmp/look/$o.jpg', np.vstack([cv2.imread('/tmp/look/%s.jpg' % n) for n in sys.argv[1:]]))" "$@"
