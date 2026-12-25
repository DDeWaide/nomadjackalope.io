#!/usr/bin/env python3
"""Do the old levels still look exactly as they did? Pixel by pixel, between two builds. (test_same.js compares the rules.)

Every level of the episodes that both builds know is played in both with the same keys: platform levels and boss rooms with
the recorded run of a beginner, the other modes with seeded random keys. Every 15th picture is compared. Nothing in the
drawing is random, so any difference is a change somebody made; where it is wanted, look at the pictures and say so.

Usage: test_same.py <old build> <new build> <folder for differences> [--eps 1,2,3,4,5,6] [--levels 1,2,3]
       an old build: git archive <commit> _doomscroller | tar -x -C /tmp/old && python3 /tmp/old/_doomscroller/tools/build.py /tmp/old_build
Ends with FAILS: n.
"""
import argparse
import base64
import io
import json
import os
import pathlib
import subprocess
import sys

from PIL import Image, ImageChops

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from ds_harness import Game, serve  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402

HERE = pathlib.Path(__file__).resolve().parent
ap = argparse.ArgumentParser()
ap.add_argument("old")
ap.add_argument("new")
ap.add_argument("out")
ap.add_argument("--eps", default="")
ap.add_argument("--levels", default="")
ap.add_argument("--every", type=int, default=15)
A = ap.parse_args()
OUT = pathlib.Path(A.out)
OUT.mkdir(parents=True, exist_ok=True)
os.environ["DS_BUILD"] = str(pathlib.Path(A.new).resolve() / "index.html")
fails = []

START = """([ep, i]) => { const D = window.__ds, G = D.G; localStorage.clear(); D.useEpisode(D.EPISODES.find((e) => e.number === ep)); G.hero = D.EPISODE.heroes[0]; G.run = D.newRun(); G.t = 50; D.FX.seq = 0;
  const s = D.makeLevelScene(i); D.setScene(s[0], s[1]); G.held.l = G.held.r = G.held.j = G.held.t = false; }"""
# plays the keys and returns a check sum of every n-th picture; with `want` the pictures themselves for those numbers
PLAY = """([keys, every, want]) => { const D = window.__ds, G = D.G, sc = G.scene, h = G.held, out = [], pics = {}; let shot = 0, f = 0;
  const look = () => { if (++f % every) return; D.render(); const k = shot++;
    if (want) { if (want.includes(k)) pics[k] = G.buf.toDataURL('image/png'); return; }
    const d = new Uint32Array(G.ctx.getImageData(0, 0, 480, 320).data.buffer); let a = 2166136261; for (let i = 0; i < d.length; i++) a = Math.imul(a ^ d[i], 16777619); out.push(a >>> 0); };
  const sim = sc.st && sc.st.p && sc.lv;
  for (let n = 0; n < keys.length && G.scene === sc; n++) {
    const k = parseInt(keys[n], 16), was = sim ? sc.st.t : 0;
    for (let q = 0; q < 400; q++) {
      if (sc.card) { h.l = h.r = h.j = h.t = false; if (sc.card.t > 0.75) G.queued.start = true; } else { h.l = !!(k & 1); h.r = !!(k & 2); h.j = !!(k & 4); h.t = !!(k & 8); }
      D.tick(1 / 60); if (G.scene !== sc) break; look();
      if (!sim || sc.st.t !== was || sc.st.done) break;
    }
  }
  h.l = h.r = h.j = h.t = false;
  for (let n = 0; n < 60 * 14 && G.scene === sc; n++) { if (sc.card && sc.card.t > 0.75) G.queued.start = true; D.tick(1 / 60); if (G.scene === sc) look(); }
  return want ? pics : out; }"""


def random_keys(seed, n):
    a, out, k = seed * 7919 + 17, [], 0
    while len(out) < n:
        a = a * 16807 % 2147483647
        k = (1 if a % 10 < 3 else (2 if a % 10 < 7 else 0)) | (4 if a // 10 % 5 == 0 else 0) | (8 if a // 100 % 9 == 0 else 0)
        out += ["%x" % k] * (6 + a // 1000 % 22)
    return "".join(out[:n])


def pic(d):
    return Image.open(io.BytesIO(base64.b64decode(d.split(",", 1)[1]))).convert("RGB")


srvs = [serve(pathlib.Path(x).resolve()) for x in (A.old, A.new)]
with sync_playwright() as pw:
    G = [Game(pw, "http://127.0.0.1:%d/index.html" % s.server_address[1], ratings={}) for s in srvs]
    lists = [g.js("() => window.__ds.EPISODES.map((e) => { window.__ds.useEpisode(e); const o = []; for (let i = 0; i < window.__ds.levelCount(); i++) o.push([window.__ds.levelMode(i), window.__ds.levelDef(i).name]); return [e.number, o]; })") for g in G]
    both = [(n, l) for n, l in lists[0] if n in {m for m, _ in lists[1]} and (not A.eps or str(n) in A.eps.split(","))]
    for ep, levels in both:
        for i, (mode, name) in enumerate(levels):
            if A.levels and str(i + 1) not in A.levels.split(","):
                continue
            if mode in ("platform", "boss"):
                r = subprocess.run(["node", str(HERE / "test_beginner.js"), "--keys", str(ep), str(i + 1)], capture_output=True, text=True)
                keys = json.loads(r.stdout)["keys"]
            else:
                keys = random_keys(ep * 10 + i, 60 * 70)
            res = []
            for g in G:
                g.js(START, [ep, i])
                g.loaded()
                res.append(g.js(PLAY, [keys, A.every, None]))
            diff = [k for k in range(min(map(len, res))) if res[0][k] != res[1][k]]
            same = not diff and len(res[0]) == len(res[1])
            note = ""
            if diff:                                              # play it again and keep the first and the middle different picture
                want = [diff[0], diff[len(diff) // 2]]
                two = []
                for g in G:
                    g.js(START, [ep, i])
                    g.loaded()
                    two.append(g.js(PLAY, [keys, A.every, want]))
                for k in sorted(set(want)):
                    x, y = pic(two[0][str(k)]), pic(two[1][str(k)])
                    d = ImageChops.difference(x, y)
                    o = Image.new("RGB", (x.width * 2 + 8, x.height), "#ff00ff")
                    o.paste(x, (0, 0))
                    o.paste(y, (x.width + 8, 0))
                    o.save(OUT / ("ep%d_l%d_%d.png" % (ep, i + 1, k)))
                    note += " picture %d differs in %s," % (k, d.getbbox())
            msg = "ep%d level %d (%s, %s): %d pictures%s" % (ep, i + 1, mode, name, len(res[0]), " alike" if same else (", %d differ:%s" % (len(diff), note) if diff else ", then one run is longer (%d and %d)" % (len(res[0]), len(res[1]))))
            print(("PASS " if same else "FAIL ") + msg, flush=True)
            if not same:
                fails.append(msg)
    for g in G:
        if g.real_errors():
            print("console:", g.real_errors()[:3])
            fails.append("console errors")
        g.close()
for s in srvs:
    s.shutdown()
print("FAILS:", len(fails))
for f in fails:
    print("  -", f)
sys.exit(1 if fails else 0)
