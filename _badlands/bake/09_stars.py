"""The night over the basin.   python3 _badlands/bake/09_stars.py SOURCES_DIR [PREVIEW.jpg]
SOURCES_DIR holds bsc5-short.json: the Yale Bright Star Catalog, public domain, as put into JSON by B. Wrensch. Writes into badlands/data:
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
# ---- the Milky Way, in its own coordinates (l along it from the middle, b away from its plane): a band that swells toward the middle, star clouds, and the dark rift that splits it
W, H = 2048, 1024
yy, xx = np.mgrid[0:H, 0:W]; ra = (xx + .5) / W * 2 * np.pi; de = np.pi / 2 - (yy + .5) / H * np.pi; v = np.stack([np.cos(de) * np.cos(ra), np.cos(de) * np.sin(ra), np.sin(de)], -1)
pole = np.array([-.8676661, -.1980764, .4559838]); mid = np.array([-.0548756, -.8734371, -.4838350]); third = np.cross(pole, mid); b = np.arcsin(np.clip(v @ pole, -1, 1)); l = np.arctan2(v @ third, v @ mid); cb = np.cos(b); q = np.stack([cb * np.cos(l), cb * np.sin(l), np.sin(b)], -1)
rng = np.random.default_rng(5); T = rng.random((64, 64, 64)).astype(np.float32)
def n3(p):
    i = np.floor(p).astype(int); f = p - i; f = f * f * (3 - 2 * f); o = 0
    for c in range(8): d = [(c >> k) & 1 for k in range(3)]; o = o + T[(i[..., 0] + d[0]) % 64, (i[..., 1] + d[1]) % 64, (i[..., 2] + d[2]) % 64] * np.prod([f[..., k] if d[k] else 1 - f[..., k] for k in range(3)], 0)
    return o
fbm = lambda p, o: sum(n3(p * 2.03 ** k + k * 17.3) * .55 ** k for k in range(o)) / sum(.55 ** k for k in range(o)); st = np.array([1, 1, 2.6])
cl = fbm(q * st * 7, 6); fine = fbm(q * st * 26 + 3, 5); du = fbm(q * np.array([1, 1, 4.2]) * 5 + 9, 6); hump = lambda x, m, w: np.exp(-((x - m) / w) ** 2)
al = .20 + .55 * hump(l, 0, .95) + .30 * hump(l, 1.33, .30) + .14 * hump(l, 2.2, .35) + .25 * hump(l, -1.3, .4); wd = .085 + .045 * hump(l, 0, .5) + .02 * np.sin(l * 3 + 1); bw = b + .035 * (cl - .5) * 2
band = al * np.exp(-(np.abs(bw) / wd) ** 1.35); core = np.exp(-(l / .24) ** 2 - ((b + .02) / .12) ** 2); a = (band + .8 * core) * (.40 + 1.0 * np.clip((cl - .28) * 2.0, 0, 1)) * (.75 + .5 * fine)
mid_ = .030 * np.clip(l / .9, 0, 1) + .012 * np.sin(l * 4.3); rift = np.exp(-((b - mid_) / (.026 + .030 * hump(l, .55, .5))) ** 2) * np.clip((du - .36) * 5.5, 0, 1) * (hump(l, .45, .85) + .4 * hump(l, -.6, .6)); a *= 1 - .90 * np.clip(rift, 0, 1); a *= 1 - .45 * np.clip((du - .56) * 6, 0, 1) * np.exp(-(b / .16) ** 2)
warm = np.clip(core * 1.1 + .35 * np.exp(-(b / .10) ** 2) * hump(l, 0, .8), 0, 1)[..., None]; c = np.clip(a, 0, 1.25)[..., None] * (np.array([.84, .92, 1.08]) * (1 - warm) + np.array([1.12, .95, .76]) * warm); c = np.sqrt(np.clip(c / 1.25, 0, 1)); im = Image.fromarray((c * 255).astype(np.uint8)); im.save(OUT / 'milkyway.webp', quality=82, method=6)
print(len(out), 'stars', (OUT / 'stars.bin').stat().st_size // 1024, 'KB, milky way', (OUT / 'milkyway.webp').stat().st_size // 1024, 'KB')
if len(sys.argv) > 2: Image.fromarray((np.clip(c, 0, 1) ** 2 * 255).astype(np.uint8)).resize((1024, 512)).save(sys.argv[2], quality=85)
