#!/usr/bin/env python3
"""Ship test for one Doomscroller episode. An episode ships only if this ends with FAILS: 0.

  1. Content: every text fits its place, every fact has a source and a level, every picture exists.
  2. Simulated (Node, no browser): bots finish every level with every hero from several starts, and a
     clumsy bot that runs out of hearts still gets to the end of the feed, stamp, signal, descent and poly levels.
     A level with a rule of its own is also walked with one hand tied: without ever throwing (thaw, cams) or without
     ever stopping (crowd). And forty hurried beginners per hero try every platform level and boss room: it may not
     cost them more than the hardest level of the first six episodes (test_beginner.js).
  3. Screens: every text on the wall, the cold open, the overture, the line-up, the level cards, the ending,
     the paper and the file stays inside its box.
  4. Real scenes, one full run per hero: title, wall, pick the episode, every level through its own bot, ending,
     what is real, rate it, back on the wall. Facts must turn up, the rating is stored and sent once, no console errors.
  5. Beginners and monkeys in the real scenes: for every hero two recorded beginners, the quickest and the one that was hit
     most, play each platform level and boss room again. The scene must end as the simulation did, wipeouts and score
     included, and lead on. Then random keys on every level, once more with reduced motion; nothing may crash.
  6. The neighbours, whatever --ep says: all modules share one scope, so a change for one episode can break another. Every
     level of every episode starts and takes a few random keys, and right after it an ending runs by itself, line by line, to
     what is real, the file and the wall: every episode's own, and in turn after every level there is. (On Dec 24, 2026 a line
     for a new boss asked for EPISODE.boss.look and froze the endings of the three episodes that have no boss.)

Usage: test_episode.py <build dir> <screenshot dir> --ep N [--heroes 0,1,2] [--offsets 0,13,29] [--quick] [--jobs 2] [--parts 1,2,3,4,5,6]
       --quick skips part 2.
"""
import argparse
import concurrent.futures
import json
import os
import pathlib
import subprocess
import sys
import time

HERE = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from ds_harness import Game, serve  # noqa: E402
from playwright.sync_api import Error, sync_playwright  # noqa: E402

ap = argparse.ArgumentParser()
ap.add_argument("root")
ap.add_argument("shots")
ap.add_argument("--ep", type=int, required=True)
ap.add_argument("--heroes", default="0,1,2")
ap.add_argument("--offsets", default="0,13,29")
ap.add_argument("--quick", action="store_true")
ap.add_argument("--jobs", type=int, default=2)
ap.add_argument("--port", type=int, default=0)
ap.add_argument("--parts", default="1,2,3,4,5,6")
A = ap.parse_args()
PARTS = {int(x) for x in A.parts.split(",")} - ({2} if A.quick else set())
ROOT, SHOTS = pathlib.Path(A.root).resolve(), pathlib.Path(A.shots).resolve()
SHOTS.mkdir(parents=True, exist_ok=True)
HEROES = [int(x) for x in A.heroes.split(",")]
OFFSETS = [int(x) for x in A.offsets.split(",")]
SCENE = {"platform": "play", "boss": "play"}             # a mode's scene has the mode's name otherwise
BOT = {"platform": "__botPlatform", "boss": "__botPlatform", "feed": "__botFeed", "stamp": "__botStamp", "signal": "__botSignal", "descent": "__botDescent", "poly": "__botPoly"}
TIED = {"thaw": "noB", "cams": "noB", "crowd": "onlyright"}       # what a level with this rule must be possible without
fails = []


def ok(cond, msg):
    print(("PASS " if cond else "FAIL ") + msg, flush=True)
    if not cond:
        fails.append(msg)


def run_node(script, *args):                               # the modules come out of the build that is tested, not out of the working tree
    return subprocess.run(["node", str(HERE / script), *map(str, args)], capture_output=True, text=True, env=dict(os.environ, DS_BUILD=str(ROOT / "index.html")))


def node(*args):
    r = run_node("ds_sim.js", *args)
    if r.returncode or not r.stdout.strip():
        return {"done": False, "note": "simulation crashed: " + (r.stderr or r.stdout)[:500], "bad": [r.stderr[:500]]}
    return json.loads(r.stdout.strip().splitlines()[-1])


eps = node("--list")
EP = next((e for e in eps if e["number"] == A.ep), None)
if not EP:
    sys.exit("episode %d is not in this build" % A.ep)
LEVELS = [l["mode"] for l in EP["levels"]]
RULES = [l.get("rules") or [] for l in EP["levels"]]
print("episode", A.ep, json.dumps(EP))

# 1. content
if 1 in PARTS:
    bad = node("--check", A.ep)["bad"]
    ok(not bad, "content: every text fits and nothing is missing" + ("" if not bad else ":\n     " + "\n     ".join(bad)))
    unknown = [m for m in LEVELS if m not in BOT]
    ok(not unknown, "every mode has a bot %s" % (unknown or ""))

# 2. simulations
if 2 in PARTS:
    jobs = []
    for si, mode in enumerate(LEVELS):
        for h in HEROES:
            for k in OFFSETS:
                jobs.append((si, mode, h, k, "clean"))
            if mode not in ("platform", "boss"):
                jobs.append((si, mode, h, 5, "sloppy"))
            for how in sorted({TIED[q] for q in RULES[si] if q in TIED}):
                jobs.append((si, mode, h, 7, how))
    with concurrent.futures.ThreadPoolExecutor(A.jobs) as ex:
        for (si, mode, h, k, play), r in zip(jobs, ex.map(lambda j: node(A.ep, j[0], j[2], j[3], j[4]), jobs)):
            print("  sim", json.dumps(r), flush=True)
            ok(r.get("done"), "%s bot finishes level %d (%s) with %s, start %d %s" % (play, si + 1, mode, EP["heroes"][h], k, "" if r.get("done") else r.get("note", "")))
            if play == "sloppy":
                ok(r.get("deaths", 0) >= 1, "the clumsy run of level %d ran out of hearts and went on" % (si + 1))
            elif mode in ("platform", "boss"):
                ok(r.get("deaths", 9) <= 1, "level %d is fair to %s%s: %s wipeouts, %s hits" % (si + 1, EP["heroes"][h], {"noB": " without B", "onlyright": " who never stops"}.get(play, ""), r.get("deaths"), r.get("hits")))
    if any(m in ("platform", "boss") for m in LEVELS):
        r = run_node("test_beginner.js", "--eps", A.ep)
        rows = [x for x in r.stdout.splitlines() if x.startswith((" %d  " % A.ep, "ep level", "hardest", "  -"))]
        ok(r.returncode == 0, "no level is harder for a hurried beginner than the hardest old one\n     " + "\n     ".join(x[:200] for x in rows) + (r.stderr[-300:] if r.returncode else ""))

srv = serve(ROOT, A.port)
URL = "http://127.0.0.1:%d/index.html" % srv.server_address[1]
USE = "(n) => { const d = window.__ds; d.useEpisode(d.EPISODES.find((e) => e.number === n)); d.G.hero = d.EPISODE.heroes[0]; d.G.run = d.newRun(); }"


def story_screens(pw):
    """3. Does every text on the story screens stay in its box?"""
    g = Game(pw, URL)
    g.js(USE, A.ep)
    g.js("() => window.__ds.HOOKS.uiLog(true)")
    out = []
    for name, n in [("board", 1), ("coldopen", 1), ("crawl", 1), ("select", 3), ("stageintro", len(LEVELS)), ("ending", 1), ("reality", 1), ("results", 1)]:
        for i in range(n):
            g.js("([n, i]) => window.__ds.HOOKS.uiGoto(n, i)", [name, i])
            g.loaded()
            for step in range({"coldopen": 24, "crawl": 20, "ending": 30}.get(name, 5)):
                g.adv(0.7)
                if g.scene() != name:
                    break
                if name == "select" and step == 2:
                    for _ in range(i):
                        g.tap_key("r", 0.2)
            out += g.js("() => window.__ds.HOOKS.uiTexts()")
    seen = set()
    for t in out:
        b = t["box"]
        if t["x0"] < b[0] - 1 or t["y0"] < b[1] - 1 or t["x1"] > b[0] + b[2] + 1 or t["y1"] > b[1] + b[3] + 1:
            seen.add("%s: '%s' at %d..%d, %d..%d leaves its box %s" % (t["scene"], t["s"], t["x0"], t["x1"], t["y0"], t["y1"], b))
    ok(out and not seen, "%d texts on the story screens stay in their boxes" % len({(t["scene"], t["s"]) for t in out}) + "".join("\n     " + s for s in sorted(seen)[:12]))
    ok(not g.real_errors(), "no errors on the story screens %s" % g.real_errors()[:3])
    g.close()


def full_run(pw, h, ratings):
    """4. Title, wall, this episode's levels through their bots, ending, what is real, the rating, and back on the wall."""
    g = Game(pw, URL, ratings=ratings)
    g.bots()
    first = h == HEROES[0]
    g.js("() => localStorage.clear()")
    g.loaded()
    g.adv(1.5)
    if first:
        g.shot(SHOTS / "title.png")
    g.until("board", "j")
    g.adv(0.6)
    pick = "() => { const s = window.__ds.G.scene; return s.list[s.sel].number; }"
    if first:                                              # every story of the last three months hangs there, and every lost tape he has not played
        r = g.js("""() => { const d = window.__ds, day = (e) => Date.parse(e.iso + 'T00:00:00Z') / 864e5, top = d.EPISODES.filter((e) => !e.lost).pop() || d.EPISODES[d.EPISODES.length - 1];
           const want = d.EPISODES.filter((e) => e.lost || day(top) - day(e) < 91).map((e) => e.number), l = d.G.scene.list.map((e) => e.number); return { missing: want.filter((n) => l.indexOf(n) < 0), shown: l, middle: l[0], tonight: top.number }; }""")
        ok(not r["missing"] and r["middle"] == r["tonight"], "the wall shows %d stories, tonight's in the middle %s" % (len(r["shown"]), r if r["missing"] else ""))
    for _ in range(60):                                    # walk the wall to the episode
        if g.js(pick) == A.ep:
            break
        g.tap_key("r", 0.2)
    ok(g.js(pick) == A.ep, "the wall can select episode %d" % A.ep)
    if first:
        g.shot(SHOTS / "wall.png")
    g.until("coldopen", "j", step=0.5)
    g.adv(3.2)
    if first:
        g.shot(SHOTS / "coldopen.png")
    g.until("crawl", "j", step=0.5)
    g.adv(4)
    if first:
        g.shot(SHOTS / "crawl.png")
    g.until("select", "start", step=0.5)
    g.adv(0.8)
    for _ in range(h):
        g.tap_key("r", 0.25)
    if first:
        g.shot(SHOTS / "lineup.png")
    hero = g.js("() => window.__ds.EPISODE.heroes[window.__ds.G.scene.sel].id")
    ok(hero == EP["heroes"][h], "the line-up picks %s" % EP["heroes"][h])
    for si, mode in enumerate(LEVELS):
        g.until("stageintro", "j", step=0.4)
        g.adv(1.8)
        if first:
            g.shot(SHOTS / ("card_%d.png" % (si + 1)))
        g.until(SCENE.get(mode, mode), "j", step=0.5)
        g.adv(0.2)
        g.loaded()
        g.adv(1.2)
        if first:
            g.shot(SHOTS / ("level_%d.png" % (si + 1)))
        t0 = time.time()
        r = g.js("([f, a]) => window[f] ? window[f](a) : { done: false, note: 'no bot ' + f }", [BOT[mode], {"stage": si, "hero": h, "seed": h, "live": True, "mode": "sloppy" if h == 1 else "clean"}])
        print("  %s level %d %s" % (hero, si + 1, mode), json.dumps(r)[:400], "%.1fs" % (time.time() - t0), flush=True)
        ok(r.get("done"), "%s clears level %d (%s) in the real scene %s" % (hero, si + 1, mode, "" if r.get("done") else r.get("note", "")))
        ok(not g.real_errors(), "%s level %d: no console errors %s" % (hero, si + 1, g.real_errors()[:3]))
        if not r.get("done"):
            g.close()
            return
    found = g.js("() => window.__ds.foundCount()")
    ok(found >= max(1, EP["facts"] // 2), "%s uncovered facts (%d of %d)" % (hero, found, EP["facts"]))
    g.until("ending", "j", step=0.5)
    g.loaded()
    g.adv(4)
    if first:
        g.shot(SHOTS / "ending.png")
    g.until("reality", "j", step=0.5)
    g.loaded()
    g.adv(2.5)
    if first:
        g.shot(SHOTS / "reality.png")
    g.until("results", "j", step=0.8)
    g.loaded()
    g.adv(2.2)
    for _ in range(4):
        g.tap_key("r", 0.15)
    if first:
        g.shot(SHOTS / "results.png")
    g.tap_key("j", 0.3)
    ok(g.scene() == "board", "%s rated the episode and is back on the wall" % hero)
    g.page.wait_for_timeout(200)
    info = g.js("""() => ({ rated: localStorage.getItem('doomscroller.rated.v1'), share: document.getElementById('ds-share-text').value,
       notes: document.querySelector('#ds-notes h2') && document.querySelector('#ds-notes h2').textContent })""")
    print("  ", json.dumps(info))
    ok(('"%d":4' % A.ep) in (info["rated"] or ""), "%s rating stored on the device" % hero)
    ok(len(g.posts) == 1, "%s sent exactly one rating (%d)" % (hero, len(g.posts)))
    ok(not g.real_errors(), "%s no console errors %s" % (hero, g.real_errors()[:3]))
    g.close()


REPLAY = """([si, h, keys]) => { const d = window.__ds, G = d.G; d.G.run = d.newRun(); G.hero = d.EPISODE.heroes[h]; const s = d.makeLevelScene(si); d.setScene(s[0], s[1]); window.__rp = { sc: G.scene, keys: keys }; }"""
REPLAY2 = """() => { const d = window.__ds, G = d.G, R = window.__rp, sc = R.sc, st = sc.st, h = G.held; let f = 0, cards = 0;
  const go = () => { d.tick(1 / 60); if (++f % 10 === 0) d.render(); }, card = () => { h.l = h.r = h.j = h.t = false; if (sc.card.t > 0.75) G.queued.start = true; cards++; go(); };
  for (let n = 0; n < R.keys.length && G.scene === sc && !st.done; n++) {
    const k = parseInt(R.keys[n], 16), was = st.t;
    for (let q = 0; q < 600 && G.scene === sc && st.t === was && !st.done; q++) { if (sc.card) { card(); continue; } h.l = !!(k & 1); h.r = !!(k & 2); h.j = !!(k & 4); h.t = !!(k & 8); go(); }
  }
  h.l = h.r = h.j = h.t = false;
  const res = { done: st.done, deaths: st.deaths, hits: st.hits };
  for (let n = 0; n < 60 * 25 && G.scene === sc; n++) { if (sc.card) card(); else { if (sc.endT > (sc.isBoss ? 14 : 5)) G.queued.j = true; go(); } }
  res.score = st.score; res.after = G.sceneName; res.cards = cards > 0; return res; }"""


def beginners(pw):
    """5a. Recorded beginners: does the scene play what the simulation said, with everything that can happen to him on the way?"""
    g = Game(pw, URL)
    for si, mode in enumerate(LEVELS):
        if mode not in ("platform", "boss"):
            continue
        for h in HEROES:
            r = run_node("test_beginner.js", "--keys", A.ep, si + 1, h)
            q = json.loads(r.stdout) if r.stdout.startswith("{") else {}
            if not q.get("keys"):
                ok(False, "level %d: no beginner gets through with %s %s" % (si + 1, EP["heroes"][h], (r.stderr or r.stdout)[-200:]))
                continue
            for run in [q] + ([q["hard"]] if q["hard"]["keys"] != q["keys"] else []):
                g.js(USE, A.ep)
                g.js(REPLAY, [si, h, run["keys"]])
                g.loaded()
                g.js("() => { const d = window.__ds, sc = window.__rp.sc; for (let n = 0; n < 30 && !sc.V; n++) d.tick(1 / 60); }")
                t = g.js(REPLAY2)
                same = t["done"] and all(t[k] == run[k] for k in ("deaths", "hits", "score"))
                ok(same, "level %d with %s: the scene plays a beginner's run like the simulation (%d hits, %d wipeouts)%s" % (si + 1, EP["heroes"][h], run["hits"], run["deaths"], "" if same else ", but got " + json.dumps(t)))
                ok(t["after"] in ("stageintro", "ending"), "level %d with %s: it leads on (%s)" % (si + 1, EP["heroes"][h], t["after"]))
                ok(not g.real_errors(), "level %d with %s: no console errors %s" % (si + 1, EP["heroes"][h], g.real_errors()[:3]))
                g.errors.clear()
    g.close()


def monkey(pw, still=False):
    """5b. Random keys, 40 seconds of game time on every level, drawn now and then. still: for people who asked for less motion."""
    g = Game(pw, URL)
    if still:
        g.page.emulate_media(reduced_motion="reduce")
        g.page.reload(wait_until="load")
        g.page.wait_for_function("() => window.__ds", timeout=20000)
    for si, mode in enumerate(LEVELS):
        g.js(USE, A.ep)
        g.js("(i) => { const d = window.__ds; d.G.run = d.newRun(); d.G.hero = d.EPISODE.heroes[i % 3]; const s = d.makeLevelScene(i); d.setScene(s[0], s[1]); }", si)
        g.adv(0.1)
        g.loaded()
        g.js("""([seed, n]) => { const d = window.__ds, G = d.G; let a = seed; const r = () => { a = (a * 16807) % 2147483647; return a / 2147483647; };
          for (let f = 0; f < n; f++) {
            if (f % 9 === 0) { G.held.l = r() < 0.3; G.held.r = !G.held.l && r() < 0.6; G.held.j = r() < 0.4; G.held.t = r() < 0.3; if (r() < 0.02) G.queued.start = true; if (r() < 0.05) G.tap = { x: r() * 480, y: r() * 320 }; }
            d.tick(1 / 60); if (f % 30 === 0) d.render();
          }
          G.held.l = G.held.r = G.held.j = G.held.t = false; }""", [7 + si * 991, 1500 if still else 2400])
        ok(not g.real_errors(), "level %d survives random keys%s %s" % (si + 1, " with reduced motion" if still else "", g.real_errors()[:3]))
    g.close()


TASTE = """([ep, i, h]) => { const d = window.__ds, G = d.G; localStorage.clear(); d.useEpisode(d.EPISODES.find((e) => e.number === ep)); G.hero = d.EPISODE.heroes[h]; G.run = d.newRun(); const s = d.makeLevelScene(i); d.setScene(s[0], s[1]); }"""
TASTE2 = """(seed) => { const d = window.__ds, G = d.G; let a = seed; const r = () => { a = (a * 16807) % 2147483647; return a / 2147483647; };
  for (let f = 0; f < 240; f++) { if (f % 9 === 0) { G.held.l = r() < 0.2; G.held.r = !G.held.l && r() < 0.7; G.held.j = r() < 0.4; G.held.t = r() < 0.3; } d.tick(1 / 60); if (f % 20 === 0) d.render(); }
  G.held.l = G.held.r = G.held.j = G.held.t = false; }"""
ENDING = """([ep, h]) => { const d = window.__ds; d.useEpisode(d.EPISODES.find((e) => e.number === ep)); d.G.hero = d.EPISODE.heroes[h]; d.HOOKS.uiGoto('ending'); }"""
ENDING2 = """(tap) => { const d = window.__ds, G = d.G, want = d.EPISODE.ending.length; let seen = -1, f = 0;          // hands off, or one press a second
  for (; f < 60 * 120 && G.sceneName === 'ending'; f++) { seen = Math.max(seen, G.scene.i); if (tap && f % 60 === 59) G.queued.j = true; d.tick(1 / 60); if (f % 12 === 0) d.render(); }
  return { after: G.sceneName, lines: seen + 1, want: want, sec: Math.round(f / 60) }; }"""


def neighbours(pw):
    """6. Does every episode still hang together, from any level to any ending?"""
    g = Game(pw, URL)
    all_levels = [(e["number"], i, l["name"]) for e in eps for i, l in enumerate(e["levels"])]
    nums = [e["number"] for e in eps]
    ends = [(n, i, name, nums[k % len(nums)]) for k, (n, i, name) in enumerate(all_levels)]                 # every level is once in front of somebody's ending
    ends += [(n, i, name, n) for n, i, name in all_levels if i == len(next(e for e in eps if e["number"] == n)["levels"]) - 1]      # and every last level in front of its own
    bad, lines = {n: [] for n in nums}, 0
    for k, (n, i, name, end) in enumerate(ends):
        at = "level %d of episode %d (%s)" % (i + 1, n, name)
        try:
            g.js(TASTE, [n, i, k % 3])
            g.loaded()
            g.js(TASTE2, 101 + k * 17)
        except Error as err:
            bad[n].append("%s breaks: %s" % (at, str(err).splitlines()[0][15:140]))
        try:
            g.js(ENDING, [end, k % 3])
            g.loaded()
            r = g.js(ENDING2, k % 2 == 1)
            lines += r["lines"]
            if r["after"] != "reality" or r["lines"] != r["want"]:
                bad[end].append("the ending after %s stops at line %d of %d (%s)" % (at, r["lines"], r["want"], r["after"]))
            else:
                g.until("results", "j", tries=30, step=0.8)
                g.until("board", "j", tries=30, step=0.8)
        except (Error, RuntimeError) as err:
            bad[end].append("the ending after %s breaks: %s" % (at, str(err).splitlines()[0][:150]))
        if g.real_errors():
            bad[end].append("console: %s" % g.real_errors()[0][:150])
            g.errors.clear()
    for n in nums:
        ok(not bad[n], "episode %d: its levels start and its ending leads to what is real, the file and the wall%s" % (n, "".join("\n     " + b for b in bad[n][:4])))
    print("  %d endings ran, %d lines" % (len(ends), lines), flush=True)
    g.close()


with sync_playwright() as pw:
    if 3 in PARTS:
        story_screens(pw)
    if 4 in PARTS:
        rated = {}
        for hh in HEROES:
            full_run(pw, hh, rated)
    if 5 in PARTS:
        beginners(pw)
        monkey(pw)
        monkey(pw, still=True)
    if 6 in PARTS:
        neighbours(pw)

srv.shutdown()
print("FAILS:", len(fails))
for f in fails:
    print("  -", f)
sys.exit(1 if fails else 0)
