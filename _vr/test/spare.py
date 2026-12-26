"""The same moments of the Santa game with the full painting and with the lean one of a headset on its own (src/46_thin.js, src/fp/zz_spare.js), side by side.
usage: spare.py OUTDIR [autumn,trip,winter,fly]      writes OUTDIR/SCENE.jpg (full | lean | what differs, three times as strong) and says how far apart they are.
It also counts how often each rule found its place in the shaders: one that finds nothing any more helps nobody, and says so with its name.
The scenes are lit by moving clouds and falling leaves, so a mean difference of 1 to 4 of 255 is only time; look at the third column for shapes."""
import sys, re, ast, pathlib, subprocess, os
from concurrent.futures import ThreadPoolExecutor
from PIL import Image, ImageChops, ImageStat
HERE = pathlib.Path(__file__).resolve().parent; out = pathlib.Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True); scenes = (sys.argv[2] if len(sys.argv) > 2 else 'autumn,trip,winter,fly').split(',')
SEED = "/* chance that is the same in every run */ { let s = 7; Math.random = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }"
JS = r"""
await VR.pack('fp'); VR.busy = false; VR.choose('fp'); T(80, .05); const E = q => VR.cur.test.eval(q), P = VR.q.get('pre'), want = VR.q.get('sc').split(','), KEEP = (n, y, p) => { flatLook.yaw = y; flatLook.pitch = p; T(2, .001); SNAP(P + n); }, GO = (v, n = 30) => { VR.setPersp(v, true); T(n, .04); VR.sortKinds([VR.cur.scene()]); T(3, .03); };
const views = n => { GO('first'); KEEP(n + '_1', 0, -.12); KEEP(n + '_2', 2.3, -.30); KEEP(n + '_3', .4, -.95); GO('god'); KEEP(n + '_4', 0, -.45); GO('chest', 10); KEEP(n + '_5', 0, 0); };
if (want.includes('autumn')) views('autumn');
if (want.includes('trip')) { E('G.mush = 9; G.trip = G.tripT = .75; G.wood = 28; G.deer = 4; G.toys = 6; G.winter = .5; 0'); T(40, .05); E('G.trip = G.tripT = .75; G.winter = .5; 0'); views('trip'); }
if (want.includes('winter')) { E('G.mush = 12; G.trip = G.tripT = 1; G.wood = 56; G.deer = 8; G.toys = 12; G.winter = 1; 0'); T(40, .05); E('G.trip = G.tripT = 1; G.winter = 1; 0'); views('winter'); }
if (want.includes('fly')) { VR.setPersp('first', true); T(10, .04); VR.cur.test.startFlight(); for (let i = 0; i < 400 && VR.cur.G.mode !== 'fly'; i++) T(2, .05); T(40, .05); VR.sortKinds([VR.cur.scene()]); T(3, .03); KEEP('fly_1', 0, -.12); KEEP('fly_2', .8, -.4); GO('god', 10); KEEP('fly_3', 0, -.45); GO('chest', 10); KEEP('fly_4', 0, 0); }
return { rules: (VR.spareRules || []).filter(r => r.game === 'fp').map(r => [r.name, r.n]), faults: VR.faults };"""
def run(pre, q):
    (out / 'seed.js').write_text(SEED); r = subprocess.run([sys.executable, str(HERE / 'look.py'), str(out / f'{pre}.png'), JS, '640', '660', f'q=mid&hold=1&room=0&pre={pre}_&sc={",".join(scenes)}{q}'], capture_output=True, text=True, env={**os.environ, 'EARLY': str(out / 'seed.js'), 'KEEP': os.environ.get('KEEP', '') and os.environ['KEEP'] + pre}); m = re.search(r'^result: (\{.*\})$', r.stdout, re.M)
    if not m: raise SystemExit(pre + ': ' + (r.stdout + r.stderr)[-900:])
    return ast.literal_eval(m.group(1))
with ThreadPoolExecutor(2) as ex: full, lean = ex.map(run, ('full', 'lean'), ('&spare=0&front=0', ''))
for n in scenes:
    rows = []
    for i in range(1, 6):
        a, b = out / f'full_{n}_{i}.jpg', out / f'lean_{n}_{i}.jpg'
        if not a.exists() or not b.exists(): continue
        A, B = Image.open(a).convert('RGB'), Image.open(b).convert('RGB'); d = ImageChops.difference(A, B); print(f'{n} {i}: mean difference {sum(ImageStat.Stat(d).mean) / 3:.1f} of 255'); w = Image.new('RGB', (A.width * 3, A.height)); w.paste(A, (0, 0)); w.paste(B, (A.width, 0)); w.paste(d.point(lambda v: min(255, v * 3)), (A.width * 2, 0)); rows.append(w); a.unlink(); b.unlink()
    if rows: o = Image.new('RGB', (rows[0].width, sum(r.height for r in rows))); [o.paste(r, (0, i * r.height)) for i, r in enumerate(rows)]; o.save(out / f'{n}.jpg', quality=88)
idle = [n for n, k in lean['rules'] if not k]; print(f"{len(lean['rules'])} rules, " + ('all found their place' if not idle else 'NOTHING FOUND BY: ' + ', '.join(idle))); f = full['faults'] + lean['faults']; print('faults:', f or 'none'); sys.exit(1 if f or idle else 0)
