"""The studio's own jackalope as a shadow, in eight steps of his walk: he crosses the horizon while the land is being laid out (src/85_wait.js).
python3 _badlands/bake/13_walker.py      Reads _home/art/jack/walk.npy, writes badlands/data/walker.png: eight pictures side by side, white where he is"""
import pathlib, cv2, numpy as np
from PIL import Image
R = pathlib.Path(__file__).resolve().parents[2]; w = np.load(R / '_home/art/jack/walk.npy')[..., 3]
sheet = np.hstack([np.pad(f, ((3, 3), (3, 2))) for f in w]).astype(np.float32); big = cv2.resize(sheet, None, fx=2, fy=2, interpolation=cv2.INTER_CUBIC)      # twice as large and a little rounder: seen as a shadow, steps of a whole dot would look like saw teeth
im = (np.clip((cv2.GaussianBlur(big, (0, 0), 1.6) - 104) / 48, 0, 1) * 255).round().astype(np.uint8); Image.fromarray(im, 'L').save(R / 'badlands/data/walker.png', optimize=True); print(im.shape, (R / 'badlands/data/walker.png').stat().st_size, 'bytes')
