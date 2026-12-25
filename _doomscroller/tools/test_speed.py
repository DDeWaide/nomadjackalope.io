#!/usr/bin/env python3
"""What does a frame cost, level by level, compared with the heaviest level of the first six episodes?

Every platform level and boss room is played through the real scene with the recorded keys of a beginner who got to the
end (test_beginner.js --keys), what follows the last hit on a boss included; the other modes get seeded random keys. In
twelve stretches of a level (and eight more after a boss is beaten) every frame is drawn and measured:
  cpu      milliseconds of work for the page's main thread, game step and drawing together, and "worst" for the most
           expensive stretch. Clock time would mostly tell how busy this machine is with something else
  at 1/4   what a frame takes by the clock when Chrome slows the machine down four times (CDP
           Emulation.setCPUThrottlingRate). Only shown: on a busy machine it swings by a third
Other programs still make the cpu time drift, so the yardstick, episode 2 level 2, is measured in turn with every level,
and only the two numbers from the same minute are compared. A level fails when its average or its worst stretch costs over
20 percent more than the yardstick's.

With --hitches it looks for single long frames instead: things made on first use, like the texture of the first ice. The page
is loaded afresh, the whole run is played and every frame timed, twice, and the shorter time of the two counts. Printed are the
time a level needs to put itself together, how much its first 0.3 seconds add to that behind the black of the scene change, and
every later frame of over 25 ms (four times as much on a slow phone). Over 40 ms fails.

Usage: test_speed.py <build dir> [--eps 7,8,9] [--levels 1,3] [--ref 2.2] [--passes 3] [--rank] [--save FILE] [--hitches]
       --rank  first measures all old levels once and says which one is the heaviest (it was 2.2 on Dec 24, 2026)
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
ap.add_argument("--levels", default="")
ap.add_argument("--ref", default="2.2")
ap.add_argument("--passes", type=int, default=3)
ap.add_argument("--rank", action="store_true")
ap.add_argument("--hitches", action="store_true")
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


# the whole run, every frame drawn and timed; what happened in it is written down by the events of the simulation
ALL = """() => { const D = window.__ds, G = D.G, R = window.__rp, sc = R.sc, h = G.held, out = [], ev = {}; let f = 0;
  if (sc.onEvent) { const on = sc.onEvent; sc.onEvent = function (e) { if (e[0] !== 'step' && e[0] !== 'jump' && e[0] !== 'score' && e[0] !== 'land') (ev[f] = ev[f] || []).push(e[0]); return on.call(this, e); }; }
  const go = () => { const a = performance.now(); D.tick(1 / 60); if (G.scene === sc) D.render(); out.push(+(performance.now() - a).toFixed(1)); f++; };
  for (let n = 0; n < R.keys.length + 60 * 11 && G.scene === sc; n++) {
    const over = n >= R.keys.length || (sc.st && sc.st.done), k = over ? 0 : parseInt(R.keys[n], 16), was = R.sim ? sc.st.t : 0;
    for (let q = 0; q < 400 && G.scene === sc; q++) {
      if (sc.card) { h.l = h.r = h.j = h.t = false; if (sc.card.t > 0.75) G.queued.start = true; go(); continue; }
      h.l = !!(k & 1); h.r = !!(k & 2); h.j = !!(k & 4); h.t = !!(k & 8); go();
      if (!R.sim || over || sc.st.t !== was) break;
    }
  }
  h.l = h.r = h.j = h.t = false; return { f: out, ev: ev }; }"""


class Level:
    """One level, the keys it is played with, and the least every stretch of it has cost so far."""

    def __init__(self, ep, i, d):
        self.ep, self.i, self.mode, self.name, self.cost, self.wall, self.done = ep, i, d["mode"], d["name"], {}, [], True
        self.keys = random_keys(ep * 10 + i, 60 * 60)
        if self.mode in ("platform", "boss"):
            r = subprocess.run(["node", str(HERE / "test_beginner.js"), "--keys", str(ep), str(i + 1)], capture_output=True, text=True)
            self.keys = (json.loads(r.stdout) if r.stdout.startswith("{") else {}).get("keys")
            if not self.keys:
                fails.append("ep%d level %d (%s): no recorded run (%s)" % (ep, i + 1, self.name, (r.stdout or r.stderr).strip()[:160]))
                return
        n = len(self.keys)
        self.spots = [(int(n * k / PARTS), int(n * k / PARTS) + SPAN) for k in range(PARTS)]
        if self.mode == "boss":                                    # the end of a boss: the lid, the last screen, the clock
            self.spots += [(n + 40 + k * 70, n + 40 + k * 70 + 12) for k in range(8)]

    def play(self, slow=False):
        cdp.send("Emulation.setCPUThrottlingRate", {"rate": 1})
        g.js(START, [self.ep, self.i, self.keys])
        g.loaded()
        g.js(BUILD)
        for s, (a, b) in enumerate(self.spots):
            r = g.js(RUN, [a, False])
            if r["over"]:
                break
            if slow:
                cdp.send("Emulation.setCPUThrottlingRate", {"rate": 4})
            t0 = work()
            r = g.js(RUN, [b, True])
            t1 = work()
            if slow:
                cdp.send("Emulation.setCPUThrottlingRate", {"rate": 1})
                self.wall += r["wall"]
            elif r["wall"]:
                self.cost[s] = min((t1 - t0) / len(r["wall"]), self.cost.get(s, 1e9))
        if self.mode in ("platform", "boss"):
            self.done = g.js(RUN, [len(self.keys) + 5, False])["done"]
        if g.real_errors():
            fails.append("ep%d level %d: console errors %s" % (self.ep, self.i + 1, g.real_errors()[:1]))
            g.errors.clear()

    def cpu(self):
        return sum(self.cost.values()) / len(self.cost)

    def worst(self):
        return max(self.cost.values())

    def __str__(self):
        w = sorted(self.wall)
        return "ep%d level %d %-8s %-22s cpu %4.1f ms a frame, worst stretch %4.1f (no. %2d of %d)%s%s" % (
            self.ep, self.i + 1, self.mode, self.name, self.cpu(), self.worst(), max(self.cost, key=self.cost.get) + 1, len(self.spots), "   at 1/4: %5.1f ms" % w[len(w) // 2] if w else "",
            "" if self.done else "  (the scene did not play the recorded run to its end)")


def work():
    return next(q["value"] for q in cdp.send("Performance.getMetrics")["metrics"] if q["name"] == "TaskDuration") * 1000


levels = json.loads(subprocess.run(["node", str(HERE / "ds_sim.js"), "--list"], capture_output=True, text=True, check=True).stdout)
find = {(e["number"], i): l for e in levels for i, l in enumerate(e["levels"])}
want = [(ep, i) for ep in [int(x) for x in A.eps.split(",") if x] for i in range(3) if (ep, i) in find and (not A.levels or str(i + 1) in A.levels.split(","))]
srv = serve(pathlib.Path(A.root).resolve())
rows = []
with sync_playwright() as pw:
    g = Game(pw, "http://127.0.0.1:%d/index.html" % srv.server_address[1], ratings={})
    cdp = g.ctx.new_cdp_session(g.page)
    cdp.send("Performance.enable", {"timeDomain": "threadTicks"})
    r = tuple(int(x) for x in A.ref.split("."))
    ref = (r[0], r[1] - 1)
    if A.hitches:
        for ep, i in [ref] + [k for k in want if k != ref]:
            q, runs, build = Level(ep, i, find[(ep, i)]), [], []
            for _ in range(2 if q.keys else 0):
                g.page.reload(wait_until="load")
                g.page.wait_for_function("() => window.__ds", timeout=20000)
                g.js(START, [ep, i, q.keys])
                g.loaded()
                t0 = work()
                g.js(BUILD)
                build.append(work() - t0)
                runs.append(g.js(ALL))
            if not runs:
                continue
            n = min(len(x["f"]) for x in runs)
            t = [min(x["f"][k] for x in runs) for k in range(n)]
            long = [(k, t[k]) for k in range(18, n) if t[k] > 25]
            print("  ep%d level %d %-8s %-22s put together in %4.0f ms, then %4.0f ms in the first moments; %d frames, %d of them long%s" % (ep, i + 1, q.mode, q.name, min(build), sum(ms for ms in t[:18] if ms > 25), n, len(long),
                  "".join("\n      %5.1f s: %3.0f ms %s" % (k / 60, ms, ", ".join(sum((runs[0]["ev"].get(str(j), []) for j in range(k - 1, k + 1)), []))) for k, ms in long[:14])), flush=True)
            if ep not in OLD and any(ms > 40 for _, ms in long):
                fails.append("ep%d level %d (%s) stutters, at worst %.0f ms" % (ep, i + 1, q.name, max(ms for _, ms in long)))
        want = []
    if A.rank:
        old = [Level(ep, i, find[(ep, i)]) for ep, i in sorted(find) if ep in OLD]
        for q in old * 2:
            q.play()
        for q in sorted(old, key=lambda q: -q.cpu()):
            print("  " + str(q), flush=True)
        top = max(old, key=lambda q: q.cpu())
        ref = (top.ep, top.i)
    for ep, i in want:
        q, y = Level(ep, i, find[(ep, i)]), Level(ref[0], ref[1], find[ref])
        if not q.keys:
            continue
        try:
            for _ in range(A.passes):                              # in turn, so that both see the same weather
                y.play()
                q.play()
            q.play(slow=True)
            if not rows:                                           # once: what the yardstick itself takes on the slow machine
                y.play(slow=True)
                print("  yardstick: " + str(y), flush=True)
        except Error as e:                                         # one broken level must not hide the others
            fails.append("ep%d level %d (%s) broke off: %s" % (ep, i + 1, q.name, str(e).splitlines()[0][:160]))
            print("  " + fails[-1], flush=True)
            continue
        a, b = q.cpu() / y.cpu(), q.worst() / y.worst()
        rows.append({"ep": ep, "level": i + 1, "mode": q.mode, "name": q.name, "cpu": q.cpu(), "worst": q.worst(), "ref": y.cpu(), "refworst": y.worst(), "share": a, "shareworst": b, "wall": sorted(q.wall)[len(q.wall) // 2] if q.wall else 0})
        print("  " + str(q) + "   = %3.0f%% of the yardstick (%.1f), worst %3.0f%% (%.1f)" % (a * 100, y.cpu(), b * 100, y.worst()), flush=True)
        if max(a, b) > 1.2 and ep not in OLD:
            fails.append("ep%d level %d (%s) costs %.0f%% more than the heaviest old level, %s" % (ep, i + 1, q.name, (max(a, b) - 1) * 100, "on average" if a >= b else "in stretch %d of %d" % (max(q.cost, key=q.cost.get) + 1, len(q.spots))))
    g.close()
srv.shutdown()
if A.save:
    pathlib.Path(A.save).write_text(json.dumps(rows))
print("FAILS:", len(fails))
for f in fails:
    print("  -", f)
sys.exit(1 if fails else 0)
