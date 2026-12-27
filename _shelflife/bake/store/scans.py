"""Layer 14 from what scans.mjs took out.   python3 -I scans.py OUT"""
import sys, json, numpy as np
from PIL import Image
O = sys.argv[1]; A = Image.new('RGB', (1024, 1024)); Nn = Image.new('RGB', (1024, 1024), (128, 128, 128))
for s in json.load(open(O + '/scan_atlas.json')):
    x, y, w, h = s['rect']; a = Image.open(f"{O}/{s['a']}").convert('RGB').resize((w, h), Image.LANCZOS); A.paste(a, (x, y)); n = np.asarray(Image.open(f"{O}/{s['n']}").convert('RGB').resize((w, h), Image.LANCZOS)); r = np.asarray(Image.open(f"{O}/{s['r']}").convert('RGB').resize((w, h), Image.LANCZOS)); Nn.paste(Image.fromarray(np.stack([n[..., 0], n[..., 1], r[..., 1]], -1)), (x, y))
A.save(O + '/a_14.png'); Nn.save(O + '/n_14.png')
