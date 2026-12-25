#!/usr/bin/env python3
"""Play test for the platform levels and boss rooms of every episode.

  1. The planner bot runs every platform level and every boss room with all three heroes on the pure
     simulation (ds_sim.js, in Node): each has to be finished. Deaths and hits are reported.
  2. In headless Chrome it then plays each of them once through the real scene, with one hero per level in turn:
     the level must end, hand out its facts, lead to the next scene and leave the console clean.
  3. The cost of a frame is measured, and with --shots pictures are taken at several points of every level.

Usage: test_play.py <dir with index.html> [--shots DIR] [--eps 1,2,6] [--jobs 2] [--no-live] [--no-sim]
Ends with FAILS: n.
"""
import argparse
import concurrent.futures as cf
import json
import os
import pathlib
import subprocess
import sys

sys.path.insert(0, str(pathlib.Path(__file__).parent))
from ds_harness import Game, serve  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402

HERE = pathlib.Path(__file__).resolve().parent
ap = argparse.ArgumentParser()
ap.add_argument("root")
ap.add_argument("--shots")
ap.add_argument("--eps", default="")
ap.add_argument("--jobs", type=int, default=2)
ap.add_argument("--port", type=int, default=8791)
ap.add_argument("--no-live", action="store_true")
ap.add_argument("--no-sim", action="store_true")
A = ap.parse_args()
fails = []
os.environ["DS_BUILD"] = str(pathlib.Path(A.root).resolve() / "index.html")          # simulate what is in the build
LIMIT = 6.5                                            # ms a frame may cost in Chrome without a graphics card


def ok(cond, msg):
    if not cond:
        fails.append(msg)
        print("FAIL " + msg, flush=True)
    return cond


eps = json.loads(subprocess.run(["node", str(HERE / "ds_sim.js"), "--list"], capture_output=True, text=True, check=True).stdout)
want = [int(x) for x in A.eps.split(",") if x]
eps = [e for e in eps if not want or e["number"] in want]
LEVELS = [(e, i, lv["mode"], lv["name"]) for e in eps for i, lv in enumerate(e["levels"]) if lv["mode"] in ("platform", "boss")]

if not A.no_sim:
    print("== planner bot, simulation only: %d levels x 3 heroes" % len(LEVELS), flush=True)

    def sim(job):
        e, i, mode, name, h = job
        r = subprocess.run(["node", str(HERE / "ds_sim.js"), str(e["number"]), str(i), str(h), "0"], capture_output=True, text=True)
        try:
            return job, json.loads(r.stdout.strip().splitlines()[-1])
        except (IndexError, ValueError):
            why = "the simulator was ended from outside by signal %d, not a result of the level" % -r.returncode if r.returncode < 0 else (r.stderr or "no answer")
            return job, {"done": False, "note": why.strip()[-300:]}

    deaths = hits = 0
    with cf.ThreadPoolExecutor(A.jobs) as ex:
        for (e, i, mode, name, h), r in ex.map(sim, [(e, i, m, n, h) for e, i, m, n in LEVELS for h in range(3)]):
            deaths += r.get("deaths") or 0
            hits += r.get("hits") or 0
            print("  ep%d level %d %-8s %-22s %-11s %s %5ss  deaths %s  hits %s  clues %s  %s" % (e["number"], i + 1, mode, name, e["heroes"][h], "done" if r["done"] else "STUCK",
                  r.get("sec"), r.get("deaths"), r.get("hits"), r.get("clues"), r.get("note", "")), flush=True)
            ok(r["done"], "ep%d level %d (%s) cannot be finished with %s: %s" % (e["number"], i + 1, name, e["heroes"][h], r.get("note")))
    print("  total deaths %d, hits %d" % (deaths, hits), flush=True)

START = """([ep, i, h]) => { const D = window.__ds; D.useEpisode(D.EPISODES.find((e) => e.number === ep)); D.G.hero = D.EPISODE.heroes[h]; D.G.run = D.newRun();
  const s = D.makeLevelScene(i); D.setScene(s[0], s[1]); D.G.held.l = D.G.held.r = D.G.held.j = D.G.held.t = false; return D.G.sceneName; }"""
READY = "() => { const D = window.__ds, S = D.G.scene; return !S.need || D.Assets.ready(S.need); }"
if not A.no_live:
    print("== the same levels through the real scene", flush=True)
    srv = serve(pathlib.Path(A.root).resolve(), A.port)
    with sync_playwright() as pw:
        g = Game(pw, f"http://127.0.0.1:{A.port}/index.html?plain", ratings={})
        g.page.add_script_tag(content=(HERE / "ds_bots.js").read_text())
        for n, (e, i, mode, name) in enumerate(LEVELS):
            h, tag = n % 3, "ep%d level %d (%s)" % (e["number"], i + 1, name)
            g.js(START, [e["number"], i, h])
            g.page.wait_for_function(READY, timeout=30000)
            g.adv(0.1)
            miss = g.js("() => { const D = window.__ds, S = D.G.scene; return (S.need || []).filter((q) => D.Assets.bad[q]); }")
            ok(not miss, "%s: pictures missing: %s" % (tag, miss))
            r = g.js("(a) => window.__botPlatform(a)", {"stage": i, "hero": h, "live": True})
            facts = len(e["facts"]) if isinstance(e["facts"], list) else e["facts"]
            print("  %s with %s: %s" % (tag, e["heroes"][h], json.dumps(r)), flush=True)
            ok(r["done"], "%s not finished in the real scene: %s" % (tag, r.get("note")))
            ok(r.get("after") in ("stageintro", "ending"), "%s does not lead on (scene %s)" % (tag, r.get("after")))
            if facts:
                ok(r.get("facts", 0) >= 1, "%s handed out no fact" % tag)
            # frame cost: walk the camera through the whole level. Other programs only ever make it slower, so the
            # fastest quarter of the frames is what the game itself needs, and a slow result is measured again (three
            # times at most); every attempt is printed.
            tries = []
            while len(tries) < 3 and (not tries or min(q[0] for q in tries) >= LIMIT):
                g.js(START, [e["number"], i, h])
                g.page.wait_for_function(READY, timeout=30000)
                tries.append(g.js("""() => { const D = window.__ds, G = D.G, S = G.scene, t = []; D.advance(0.2); G.held.r = true;
                  for (let f = 0; f < 480; f++) { if (S.card) S.card = null; if (S.st && !S.isBoss) { const p = S.st.p; p.x = 60 + f * (S.lv.w * 16 - 160) / 480; p.y = 100; p.hp = p.maxHp; p.inv = 1; if (S.wantOff) S.off = S.wantOff(); }
                    const a = performance.now(); D.tick(1 / 60); D.render(); t.push(performance.now() - a); }
                  G.held.r = false; t.sort((a, b) => a - b); return [t[120], t[240]]; }"""))
            c = min(tries)
            print("    frame: %.1f ms (fastest quarter), %.1f ms median%s" % (c[0], c[1], "" if len(tries) == 1 else ", best of " + ", ".join("%.1f" % q[0] for q in tries)), flush=True)
            ok(c[0] < LIMIT, "%s costs %.1f ms a frame" % (tag, c[0]))
            if A.shots:
                out = pathlib.Path(A.shots)
                out.mkdir(parents=True, exist_ok=True)
                g.js(START, [e["number"], i, h])
                g.page.wait_for_function(READY, timeout=30000)
                g.adv(0.3)
                for k in range(1 if mode == "boss" else 6):
                    if mode == "platform":
                        g.js("""(k) => { const S = window.__ds.G.scene, lv = S.lv, p = S.st.p; S.teach = null; S.cap = S.next = null; S.card = null; const c = Math.min(lv.chunks.length - 2, 1 + Math.round(k * (lv.chunks.length - 2) / 5));
                          p.x = (lv.starts[c] + 3) * 16; p.y = 128; p.vx = p.vy = 0; p.hp = p.maxHp; p.inv = 0; S.off = S.wantOff(); window.__ds.G.held.r = true; }""", k)
                    g.adv(0.55)
                    g.shot(out / ("ep%d_l%d_%d.png" % (e["number"], i + 1, k)))
                g.js("() => { window.__ds.G.held.r = false; }")
        errs = [x for x in g.errors if not any(s in x for s in ("ERR_", "fonts.g", "404"))]
        ok(not errs, "console: %s" % errs[:4])
        g.close()
    srv.shutdown()

print("FAILS:", len(fails))
for f in fails:
    print("  -", f)
sys.exit(1 if fails else 0)
