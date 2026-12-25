"""The night over the basin.   python3 _badlands/bake/09_stars.py SOURCES_DIR [PREVIEW.jpg]
SOURCES_DIR holds bsc5-short.json (the Yale Bright Star Catalog, public domain, as put into JSON by B. Wrensch) and mw.json (outlines of the Milky Way
by J. R. Vieira, from d3-celestial, BSD licence). Writes into badlands/data:
  stars.bin       8 bytes a star: right ascension, declination, brightness * 1000, tint (B-V) * 1000
  milkyway.webp   the Milky Way on a plate carree sheet in the sky's own coordinates; the page squares it"""
import json, pathlib, re, struct, sys
import numpy as np, cv2
from PIL import Image
S = pathlib.Path(sys.argv[1]); OUT = pathlib.Path(__file__).resolve().parents[2] / 'badlands' / 'data'; out = []
for s in json.loads((S / 'bsc5-short.json').read_text()):
    if not s.get('V') or not s.get('RA') or float(s['V']) > 6.6: continue
    h, m, c = map(float, re.findall(r'[\d.]+', s['RA'])); d = list(map(float, re.findall(r'[\d.]+', s['Dec']))); de = (d[0] + d[1] / 60 + d[2] / 3600) * (-1 if '-' in s['Dec'] or '\u2212' in s['Dec'] else 1); K = float(s.get('K') or 6500)
    bv = np.interp(np.log10(K), [np.log10(k) for k in (3000, 3500, 4200, 5000, 5800, 6500, 7500, 9500, 15000, 30000)], [1.65, 1.5, 1.2, .9, .65, .45, .28, .0, -.17, -.3]); out.append((h * 15 + m / 4 + c / 240, de, float(s['V']), bv))
out.sort(key=lambda s: s[2]); (OUT / 'stars.bin').write_bytes(b''.join(struct.pack('<Hhhh', int(ra / 360 * 65536) % 65536, int(round(de / 90 * 32767)), int(v * 1000), int(bv * 1000)) for ra, de, v, bv in out))
# ---- the Milky Way: its five outlines one on another, softened, then broken into star clouds and dark lanes along its own plane
W, H = 2048, 1024; a = np.zeros((H, W), np.float32)
for f, lv in zip(json.loads((S / 'mw.json').read_text())['features'], (.16, .30, .46, .66, .92)):
    m = np.zeros((H, W), np.uint8)
    for poly in f['geometry']['coordinates']:
        lay = np.zeros((H, W * 3), np.uint8)
        for k, ring in enumerate(poly):
            p = np.array(ring, float); lo = np.unwrap(np.radians(p[:, 0])); x = (np.degrees(lo) / 360 + 1) * W; y = (90 - p[:, 1]) / 180 * H
            for o in (-W, 0, W): one = np.zeros((H, W * 3), np.uint8); cv2.fillPoly(one, [np.stack([x + o, y], 1).round().astype(np.int32)], 1); lay ^= one
        m |= lay[:, W:2 * W] | lay[:, :W] | lay[:, 2 * W:]
    a = np.maximum(a, m * lv)
blur = lambda q, s: cv2.GaussianBlur(np.hstack([q[:, -200:], q, q[:, :200]]).astype(np.float32), (0, 0), s)[:, 200:-200]
yy, xx = np.mgrid[0:H, 0:W]; ra = (xx + .5) / W * 2 * np.pi; de = np.pi / 2 - (yy + .5) / H * np.pi; v = np.stack([np.cos(de) * np.cos(ra), np.cos(de) * np.sin(ra), np.sin(de)], -1)
pole = np.array([-.8676661, -.1980764, .4559838]); mid = np.array([-.0548756, -.8734371, -.4838350]); third = np.cross(pole, mid); b = np.arcsin(np.clip(v @ pole, -1, 1)); l = np.arctan2(v @ third, v @ mid); cb = np.cos(b); q = np.stack([cb * np.cos(l), cb * np.sin(l), np.sin(b)], -1)
rng = np.random.default_rng(5); T = rng.random((64, 64, 64)).astype(np.float32)
def n3(p):
    i = np.floor(p).astype(int); f = p - i; f = f * f * (3 - 2 * f); o = 0
    for c in range(8): d = [(c >> k) & 1 for k in range(3)]; o = o + T[(i[..., 0] + d[0]) % 64, (i[..., 1] + d[1]) % 64, (i[..., 2] + d[2]) % 64] * np.prod([f[..., k] if d[k] else 1 - f[..., k] for k in range(3)], 0)
    return o
fbm = lambda p, o: sum(n3(p * 2.03 ** k + k * 17.3) * .55 ** k for k in range(o)) / sum(.55 ** k for k in range(o)); st = np.array([1, 1, 2.6])
cl = fbm(q * st * 7, 6); du = fbm(q * np.array([1, 1, 4.2]) * 5 + 9, 6); core = np.exp(-((l / .55) ** 2) - (b / .16) ** 2); a = np.maximum(blur(a, 5), .6 * blur(a, 16)) ; a = a * (.45 + 1.1 * cl) + core * .55 * (.5 + cl)
lane = np.exp(-((b + .02 * np.sin(l * 2.1)) / .055) ** 2) * np.clip((du - .43) * 6.5, 0, 1) * np.exp(-(l / 1.7) ** 2); a *= 1 - .86 * lane; a *= 1 - .5 * np.clip((du - .55) * 5, 0, 1) * np.exp(-(b / .2) ** 2)
warm = np.clip(core * 1.1 + .25 * np.exp(-(b / .12) ** 2), 0, 1)[..., None]; c = np.clip(a, 0, 1.25)[..., None] * (np.array([.84, .92, 1.08]) * (1 - warm) + np.array([1.12, .95, .76]) * warm); c = np.sqrt(np.clip(c / 1.35, 0, 1)); im = Image.fromarray((c * 255).astype(np.uint8)); im.save(OUT / 'milkyway.webp', quality=82, method=6)
print(len(out), 'stars', (OUT / 'stars.bin').stat().st_size // 1024, 'KB, milky way', (OUT / 'milkyway.webp').stat().st_size // 1024, 'KB')
if len(sys.argv) > 2: Image.fromarray((np.clip(c, 0, 1) ** 2 * 255).astype(np.uint8)).resize((1024, 512)).save(sys.argv[2], quality=85)
