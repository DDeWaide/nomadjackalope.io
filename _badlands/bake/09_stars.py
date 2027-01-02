"""The night over the basin.   python3 _badlands/bake/09_stars.py SOURCES_DIR [PREVIEW.jpg]        (SOURCES_DIR - : the stars stay as they are, only the Milky Way is made)
SOURCES_DIR holds bsc5-short.json: the Yale Bright Star Catalog, public domain, as put into JSON by B. Wrensch. Writes into badlands/data:
  stars.bin       8 bytes a star: right ascension, declination, brightness * 1000, tint (B-V) * 1000
  milkyway.webp   the Milky Way in its own coordinates: once round from left to right, its middle (Sagittarius) at both ends, 32 degrees of each side of its plane from top (north) to bottom; the page squares it"""
import json, pathlib, re, struct, sys
import numpy as np, cv2
from PIL import Image
S = pathlib.Path(sys.argv[1]); OUT = pathlib.Path(__file__).resolve().parents[2] / 'badlands' / 'data'; out = []
if str(S) != '-':
    for s in json.loads((S / 'bsc5-short.json').read_text()):
        if not s.get('V') or not s.get('RA') or float(s['V']) > 6.6: continue
        h, m, c = map(float, re.findall(r'[\d.]+', s['RA'])); d = list(map(float, re.findall(r'[\d.]+', s['Dec']))); de = (d[0] + d[1] / 60 + d[2] / 3600) * (-1 if '-' in s['Dec'] or '\u2212' in s['Dec'] else 1); K = float(s.get('K') or 6500)
        bv = np.interp(np.log10(K), [np.log10(k) for k in (3000, 3500, 4200, 5000, 5800, 6500, 7500, 9500, 15000, 30000)], [1.65, 1.5, 1.2, .9, .65, .45, .28, .0, -.17, -.3]); out.append((h * 15 + m / 4 + c / 240, de, float(s['V']), bv))
    out.sort(key=lambda s: s[2]); (OUT / 'stars.bin').write_bytes(b''.join(struct.pack('<Hhhh', int(ra / 360 * 65536) % 65536, int(round(de / 90 * 32767)), int(v * 1000), int(bv * 1000)) for ra, de, v, bv in out))
# ---- the Milky Way in its own coordinates (l along it, b away from its plane, in degrees). Its light along the way, its star clouds, the swelling in the middle and the dark clouds before it stand where they stand in the sky;
#      only the small folds of them are made up
W, H, HALF = 4096, 512, 32.
lat = HALF - (np.arange(H) + .5) / H * 2 * HALF; lon = (np.arange(W) + .5) / W * 360.; l, b = np.meshgrid(lon, lat); L_ = (l + 180) % 360 - 180; lr, br = np.radians(l), np.radians(b); q = np.stack([np.cos(br) * np.cos(lr), np.cos(br) * np.sin(lr), np.sin(br)], -1)
rng = np.random.default_rng(5); T = rng.random((64, 64, 64)).astype(np.float32)
def n3(p):
    i = np.floor(p).astype(int); f = p - i; f = f * f * (3 - 2 * f); o = 0
    for c in range(8): d = [(c >> k) & 1 for k in range(3)]; o = o + T[(i[..., 0] + d[0]) % 64, (i[..., 1] + d[1]) % 64, (i[..., 2] + d[2]) % 64] * np.prod([f[..., k] if d[k] else 1 - f[..., k] for k in range(3)], 0)
    return o
fbm = lambda p, o, g=.55: sum(n3(p * 2.03 ** k + k * 17.3) * g ** k for k in range(o)) / sum(g ** k for k in range(o)); ridge = lambda p, o: sum((1 - np.abs(2 * n3(p * 2.1 ** k + k * 9.7) - 1)) ** 2 * .55 ** k for k in range(o)) / sum(.55 ** k for k in range(o))
along = lambda pts: (lambda P: np.interp(l, [p[0] + o for o in (-360, 0, 360) for p in P], [p[1] for p in P] * 3))(sorted(pts))
blob = lambda l0, b0, sl, sb, a=0.: (lambda x, y: np.exp(-((x * np.cos(a) + y * np.sin(a)) / sl) ** 2 - ((y * np.cos(a) - x * np.sin(a)) / sb) ** 2))(((l - l0 + 180) % 360 - 180) * np.cos(np.radians(b0)), b - b0)
st = np.array([1, 1, 1.9]); w1 = (fbm(q * st * 9, 5) - .5) * 9; w2 = (fbm(q * st * 9 + 31, 5) - .5) * 9; cloud = fbm(q * st * 16 + 5, 6, .62); fine = fbm(q * 60 + 3, 4, .7); bw = b + .30 * w1
# the light of the disc along its way
disc = along([(0, 1.), (15, .86), (30, .66), (45, .46), (60, .42), (75, .56), (90, .40), (110, .33), (135, .25), (160, .18), (180, .16), (205, .21), (235, .27), (262, .36), (287, .62), (305, .55), (330, .74), (350, .96)]); mid = along([(0, -1.6), (30, -1.4), (60, -.3), (90, .2), (130, 0.), (180, -.6), (230, -1.), (290, -.8), (330, -1.2)])
I = disc * (.72 * np.exp(-np.abs(bw - mid) / 3.1) + .34 * np.exp(-np.abs(bw - mid) / 8.5)); bulge = .95 * np.exp(-(np.abs(L_ / 11.5) ** 1.7) - np.abs((b + 2.2) / 6.3) ** 1.5); I = I + bulge
for l0, b0, sl, sb, a in [(3.5, -4.2, 5.5, 3., .50), (12.7, -1.5, 1.4, .7, .55), (27, -2.6, 4.2, 2.1, .52), (38, -3.5, 5, 2.2, .18), (67, 2.8, 5, 2.2, .22), (77, 1.8, 5, 2.1, .30), (115, -1.2, 7, 2.2, .12), (134.9, -3.7, .7, .5, .22), (287.3, -.7, 3., 1.2, .50), (309, 1.5, 6, 2.2, .20), (331, -2., 6, 2.2, .32), (345, -1., 5, 2., .25)]: I = I + a * blob(l0, b0, sl, sb)
near = np.exp(-(b / 11.) ** 2); I *= (1 - near) * .95 + near * (.42 + 1.25 * np.clip((cloud - .30) * 2.0, 0, 1)) * (.84 + .32 * fine)     # knotted near the plane, smooth away from it
# the dark clouds before it: the Great Rift from the Swan to the Archer, the arms that go up into the Serpent Bearer, the Coalsacks, and folds of dust everywhere near the plane
rl = along([(345, 1.0), (355, 1.6), (5, 2.0), (15, 2.6), (25, 3.4), (35, 3.2), (45, 2.3), (55, 1.5), (65, 1.1), (75, .9), (84, 1.2), (95, 2.4), (200, 0.), (300, 0.)]); rw = along([(345, 1.5), (355, 2.6), (5, 3.0), (20, 3.1), (35, 3.2), (48, 2.4), (60, 1.8), (75, 1.5), (90, 1.4), (200, 1.), (300, 1.)]); ra_ = along([(325, .5), (345, 1.5), (355, 2.4), (10, 2.7), (40, 2.6), (60, 2.1), (78, 1.9), (88, 1.3), (100, .6), (130, .35), (200, .25), (260, .4), (300, .6)])
dust = ridge(q * st * 13 + 7, 6); thin = ridge(q * st * 31 + 2, 5); tau = ra_ * np.exp(-np.abs((b + .42 * w2 - rl) / rw) ** 2.2) * np.clip(.62 + 1.7 * (dust - .38), .15, 1.6)
tau += 1.5 * np.exp(-np.abs((b + .5 * w1 - 9 - .25 * np.clip(L_ + 12, -20, 30)) / 4.2) ** 2) * np.exp(-((L_ - 2) / 13) ** 2) * np.clip((dust - .42) * 4, 0, 1.3)     # the Pipe, and the streams toward Antares
for l0, b0, sl, sb, a in [(303, -.4, 3.1, 2.6, 2.4), (91.5, 2.6, 3.2, 1.7, 1.5), (110, 8.5, 3.5, 2.6, .8), (172, -14, 5, 3.5, .9), (353, 16.5, 3, 2.4, 1.0)]: tau += a * blob(l0 + .0, b0, sl, sb) * np.clip(.5 + 1.6 * (dust - .35), .2, 1.4)
tau += (1.15 * np.clip((dust - .50) * 3.2, 0, 1) + .55 * np.clip((thin - .52) * 3, 0, 1)) * np.exp(-((b + .25 * w1) / 5.) ** 2); I = I * np.exp(-tau)
# the two galaxies and the glowing clouds that a dark-adapted eye or a camera finds
I += .20 * blob(121.2, -21.6, 1.35, .36, np.radians(-35 + 8))
red = sum(a * blob(x, y, s, s * k) for x, y, s, k, a in [(6., -1.2, .55, .8, .55), (15.1, -.7, .35, .8, .40), (17., .8, .4, .9, .30), (85.4, -1.1, 1.2, 1.3, .20), (78.2, 1.8, 1.8, .8, .12), (206.3, -2.1, .55, 1., .16), (160.4, -12.5, 1.1, .35, .12), (209., -19.4, .38, .9, .60), (287.5, -.6, .9, .7, .65), (305, .2, .5, .8, .15), (353.2, .7, .6, .7, .30), (351.2, .7, .5, .8, .30)])
# stars too faint for the list of single ones: the glitter in it
dots = np.zeros((H, W)); n = 150000; p = np.clip(I, 0, None).ravel() * np.cos(br).ravel(); k = rng.choice(W * H, n, p=p / p.sum()); np.add.at(dots.ravel(), k, (rng.pareto(1.6, n) + .25).clip(0, 7)); dots = .70 * dots + .15 * (np.roll(dots, 1, 1) + np.roll(dots, -1, 1)); I = I * .86 + dots * .036
warm = np.clip(1.05 * np.exp(-np.abs(L_ / 24) ** 2) * np.exp(-np.abs((b + 1) / 11) ** 2) + .22 * np.clip(tau, 0, 1.6), 0, 1)[..., None]; c = np.clip(I, 0, None)[..., None] * (np.array([.90, .95, 1.06]) * (1 - warm) + np.array([1.12, .96, .76]) * warm) + red[..., None] * np.array([.62, .20, .24]) * .55
edge = np.clip((HALF - np.abs(b)) / 7., 0, 1)[..., None]; c *= edge * edge * (3 - 2 * edge); c = np.sqrt(np.clip(c / 1.6, 0, 1)); im = Image.fromarray((c * 255 + rng.random(c.shape[:2])[..., None] * .9).clip(0, 255).astype(np.uint8)); im.save(OUT / 'milkyway.webp', quality=88, method=6)
print(len(out), 'stars', (OUT / 'stars.bin').stat().st_size // 1024, 'KB, milky way', (OUT / 'milkyway.webp').stat().st_size // 1024, 'KB')
if len(sys.argv) > 2: Image.fromarray((np.roll(np.clip(c, 0, 1), W // 2, 1) ** 1.3 * 255).astype(np.uint8)).resize((2048, 256)).save(sys.argv[2], quality=90)
