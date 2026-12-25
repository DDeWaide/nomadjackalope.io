#!/usr/bin/env python3
"""What does a frame cost, level by level? The heaviest level of the first six episodes is the yardstick.

Every platform level and boss room is played through the real scene with the recorded keys of a beginner who got to the
end (test_beginner.js --keys), what follows the last hit on a boss included; the other modes get seeded random keys. In
twelve stretches of a level every frame is drawn and measured in two ways:
  cpu      milliseconds of work for the page's main thread, game step and drawing together. Other programs on this
           machine cannot make it longer, so this is what counts. "worst" is the most expensive stretch of the twelve
  at 1/4   what a frame then takes by the clock when Chrome slows the machine down four times
           (CDP Emulation.setCPUThrottlingRate). It is only shown: on a busy machine it swings by a third
A level fails when its average or its worst stretch costs over 20 percent more than those of any old level.

Usage: test_speed.py <build dir> [--eps 7,8,9] [--base 5.2,2.1 | --ref FILE] [--passes 2] [--save FILE]
       --base  the old levels to measure as well (default: all of them)
       --ref   take the old levels from a file written by --save instead of measuring them again
Ends with FAILS: n.
"""
import argparse
import json
import os
import pathlib
import subprocess
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from ds_harness import Game, serve  # noqa: E402
from playwright.sync_api import Error, sync_playwright  # noqa: E402

HERE = pathlib.Path(__file__).resolve().parent
ap = argparse.ArgumentParser()
ap.add_argument("root")
ap.add_argument("--eps", default="7,8,9")
ap.add_argument("--base", default="")
ap.add_argument("--ref", default="")
ap.add_argument("--passes", type=int, default=2)
ap.add_argument("--save", default="")
A = ap.parse_args()
OLD, PARTS, SPAN = (1, 2, 3, 4, 5, 6), 12, 24
fails = []
os.environ["DS_BUILD"] = str(pathlib.Path(A.root).resolve() / "index.html")          # recorded runs fit the build, not the working tree

START = """([ep, i, keys]) => { const D = window.__ds, G = D.G; D.useEpisode(D.EPISODES.find((e) => e.number === ep)); G.hero = D.EPISODE.heroes[0]; G.run = D.newRun(); G.t = 50; D.FX.seq = 0;
  const s = D.makeLevelScene(i); D.setScene(s[0], s[1]); G.held.l = G.held.r = G.held.j = G.held.t = false; window.__rp = { n: 0, keys: keys, sc: G.scene, sim: false }; }"""
# the room is put together in one long frame: do that, but not one step of the game, before anything is measured
BUILD = """() => { const D = window.__ds, R = window.__rp, sc = R.sc; for (let n = 0; n < 30 && sc.st && sc.st.p && sc.lv && !sc.V; n++) D.tick(1 / 60); D.render(); R.sim = !!(sc.lv && sc.st && sc.st.p); }"""
# plays on until key number `to`; draw: every frame is drawn as well and timed
RUN = """([to, draw]) => { const D = window.__ds, G = D.G, R = window.__rp, sc = R.sc, h = G.held, wall = [];
  while (R.n < to && G.scene === sc) {
    const k = R.n < R.keys.length && !(sc.st && sc.st.done) ? parseInt(R.keys[R.n], 16) : 0, was = R.sim ? sc.st.t : 0;
    for (let q = 0; q < 400 && G.scene === sc; q++) {
      if (sc.card) { h.l = h.r = h.j = h.t = false; if (sc.card.t > 0.75) G.queued.start = true; D.tick(1 / 60); continue; }
      h.l = !!(k & 1); h.r = !!(k & 2); h.j = !!(k & 4); h.t = !!(k & 8);
      if (draw) { const a = performance.now(); D.tick(1 / 60); D.render(); wall.push(performance.now() - a); } else D.tick(1 / 60);
      if (!R.sim || sc.st.t !== was || sc.st.done) break;
    }
    R.n++;
  }
  h.l = h.r = h.j = h.t = false; return { wall: wall, over: G.scene !== sc, done: !!(sc.st && sc.st.done) }; }"""


def random_keys(seed, n):
    a, out = seed * 7919 + 17, []
    while len(out) < n:
        a = a * 16807 % 2147483647
        k = (1 if a % 10 < 3 else (2 if a % 10 < 7 else 0)) | (4 if a // 10 % 5 == 0 else 0) | (8 if a // 100 % 9 == 0 else 0)
        out += ["%x" % k] * (6 + a // 1000 % 22)
    return "".join(out[:n])


levels = json.loads(subprocess.run(["node", str(HERE / "ds_sim.js"), "--list"], capture_output=True, text=True, check=True).stdout)
want = [int(x) for x in A.eps.split(",") if x]
base = [tuple(map(int, x.split("."))) for x in A.base.split(",") if x]
jobs = []
for e in levels:
    for i, l in enumerate(e["levels"]):
        n = e["number"]
        if n in want or (n in OLD and not A.ref and (not base or (n, i + 1) in base)):
            keys = random_keys(n * 10 + i, 60 * 60)
            if l["mode"] in ("platform", "boss"):
                r = subprocess.run(["node", str(HERE / "test_beginner.js"), "--keys", str(n), str(i + 1)], capture_output=True, text=True)
                keys = (json.loads(r.stdout) if r.stdout.startswith("{") else {}).get("keys")
                if not keys:
                    print("  ep%d level %d %s: no recorded run (%s)" % (n, i + 1, l["name"], (r.stdout or r.stderr).strip()[:160]), flush=True)
                    fails.append("ep%d level %d (%s): nobody got to the end, nothing measured" % (n, i + 1, l["name"]))
                    continue
            jobs.append((n, i, l["mode"], l["name"], keys))

srv = serve(pathlib.Path(A.root).resolve())
rows = []
with sync_playwright() as pw:
    g = Game(pw, "http://127.0.0.1:%d/index.html" % srv.server_address[1], ratings={})
    cdp = g.ctx.new_cdp_session(g.page)
    cdp.send("Performance.enable", {"timeDomain": "threadTicks"})

    def work():
        return next(q["value"] for q in cdp.send("Performance.getMetrics")["metrics"] if q["name"] == "TaskDuration") * 1000

    def measure(ep, i, mode, name, keys):
        n, boss = len(keys), mode == "boss"
        spots = [(int(n * k / PARTS), int(n * k / PARTS) + SPAN) for k in range(PARTS)]
        if boss:                                                   # the end of a boss: the lid, the last screen, the clock
            spots += [(n + 40 + k * 70, n + 40 + k * 70 + 12) for k in range(8)]
        cost, wall, end = {}, [], None
        for p in range(A.passes + 1):                              # the last pass is the slowed-down one
            slow = p == A.passes
            cdp.send("Emulation.setCPUThrottlingRate", {"rate": 1})
            g.js(START, [ep, i, keys])
            g.loaded()
            g.js(BUILD)
            for s, (a, b) in enumerate(spots):
                g.js(RUN, [a, False])
                if slow:
                    cdp.send("Emulation.setCPUThrottlingRate", {"rate": 4})
                t0 = work()
                r = g.js(RUN, [b, True])
                t1 = work()
                if slow:
                    cdp.send("Emulation.setCPUThrottlingRate", {"rate": 1})
                    wall += r["wall"]
                elif r["wall"]:
                    c = (t1 - t0) / len(r["wall"])
                    cost[s] = min(c, cost.get(s, 1e9))
                if r["over"]:
                    break
            if p == 0:                                             # did the recorded run really fit this build?
                end = g.js(RUN, [n + 5, False])
        c = sorted(cost.values())
        wall.sort()
        q = {"ep": ep, "level": i + 1, "mode": mode, "name": name, "cpu": sum(c) / len(c), "worst": c[-1], "where": max(cost, key=cost.get), "wall": wall[len(wall) // 2] if wall else 0}
        rows.append(q)
        note = "" if mode not in ("platform", "boss") or end["done"] else "  (the scene did not play the recorded run to its end)"
        print("  ep%d level %d %-8s %-22s cpu %4.1f ms a frame, worst stretch %4.1f (no. %d of %d)   at 1/4: %5.1f ms%s" % (ep, i + 1, mode, name, q["cpu"], q["worst"], q["where"] + 1, len(spots), q["wall"], note), flush=True)
        if g.real_errors():
            print("    console:", g.real_errors()[:2], flush=True)
            fails.append("ep%d level %d: console errors %s" % (ep, i + 1, g.real_errors()[:1]))
            g.errors.clear()

    for job in jobs:
        try:
            measure(*job)
        except Error as e:                                         # one broken level must not hide the others
            print("  ep%d level %d %s broke off: %s" % (job[0], job[1] + 1, job[3], str(e).splitlines()[0]), flush=True)
            fails.append("ep%d level %d (%s) broke off: %s" % (job[0], job[1] + 1, job[3], str(e).splitlines()[0][:160]))
    g.close()
srv.shutdown()
ref = [r for r in rows if r["ep"] in OLD]
if A.ref:
    ref += [r for r in json.loads(pathlib.Path(A.ref).read_text()) if r["ep"] in OLD]
if ref:
    top = {k: max(ref, key=lambda r: r[k]) for k in ("cpu", "worst")}
    print("heaviest old level: %.1f ms a frame (ep%d level %d), worst stretch %.1f ms (ep%d level %d)" % (top["cpu"]["cpu"], top["cpu"]["ep"], top["cpu"]["level"], top["worst"]["worst"], top["worst"]["ep"], top["worst"]["level"]))
    for r in rows:
        if r["ep"] not in OLD:
            a, b = r["cpu"] / top["cpu"]["cpu"], r["worst"] / top["worst"]["worst"]
            print("  ep%d level %d %-22s %3.0f%% of it on average, %3.0f%% in the worst stretch" % (r["ep"], r["level"], r["name"], a * 100, b * 100))
            if max(a, b) > 1.2:
                fails.append("ep%d level %d (%s) costs %.0f%% more than the heaviest old level (%s)" % (r["ep"], r["level"], r["name"], (max(a, b) - 1) * 100, "on average" if a >= b else "in stretch %d" % (r["where"] + 1)))
if A.save:
    pathlib.Path(A.save).write_text(json.dumps(rows))
print("FAILS:", len(fails))
for f in fails:
    print("  -", f)
sys.exit(1 if fails else 0)
