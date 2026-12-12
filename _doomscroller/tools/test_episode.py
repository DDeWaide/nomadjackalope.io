#!/usr/bin/env python3
"""Ship test for one Doomscroller episode. An episode ships only if this passes.

  1. Simulated: the planner bot finishes every platform level (and the boss, if any)
     with every hero, from several start timings; every evidence board solves cleanly
     and tangles when the hearts run out; every signal level solves cleanly, wipes its
     log when the hearts run out, and its text fits the panel.
  2. Real scenes, one full run per hero: title -> board -> pick the episode -> hero ->
     every level through its own bot -> ending -> reality -> rate it -> back on the board.
     Fact cards must appear, the rating must be stored and sent once, and the console
     must stay clean.

Usage: test_episode.py <dir with index.html> <screenshot dir> --ep N [--heroes 0,1,2] [--offsets 0,13,29] [--quick]
       --quick skips part 1.
"""
import argparse
import json
import pathlib
import sys
import time

sys.path.insert(0, str(pathlib.Path(__file__).parent))
from ds_harness import Game, serve  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402

ap = argparse.ArgumentParser()
ap.add_argument("root")
ap.add_argument("shots")
ap.add_argument("--ep", type=int, required=True)
ap.add_argument("--heroes", default="0,1,2")
ap.add_argument("--offsets", default="0,13,29")
ap.add_argument("--quick", action="store_true")
ap.add_argument("--port", type=int, default=8781)
A = ap.parse_args()
ROOT, SHOTS = pathlib.Path(A.root).resolve(), pathlib.Path(A.shots).resolve()
SHOTS.mkdir(parents=True, exist_ok=True)
HEROES = [int(x) for x in A.heroes.split(",")]
OFFSETS = [int(x) for x in A.offsets.split(",")]
BOTS = (pathlib.Path(__file__).parent / "ds_bots.js").read_text()
BOTS += """
window.__botPlatformOffset = function (args) {
  const d = window.__ds, save = d.newState;
  d.newState = function (lv, hero, bd) { const st = save(lv, hero, bd); st.sim = true; for (let f = 0; f < args.offset; f++) d.stepWorld(lv, st, { l: false, r: false, j: false, t: false }, bd); return st; };
  try { return window.__botPlatform(args); } finally { d.newState = save; }
};
"""
srv = serve(ROOT, A.port)
URL = f"http://127.0.0.1:{A.port}/index.html"
fails = []


def ok(cond, msg):
    print(("PASS " if cond else "FAIL ") + msg, flush=True)
    if not cond:
        fails.append(msg)


def real_errors(g):
    skip = ("ERR_TUNNEL_CONNECTION_FAILED", "net::ERR_FAILED", "fonts.g")
    return [e for e in g.errors if not any(s in e for s in skip)]


def use_ep(g):
    info = g.js("""(n) => { const d = window.__ds, ep = d.EPISODES.find((e) => e.number === n);
      if (!ep) return null; d.useEpisode(ep);
      return { stages: ep.stages.map((s) => s.mode || 'platform'), names: ep.stages.map((s) => s.name), boss: !!ep.boss, heroes: ep.heroes.map((h) => h.id), facts: (ep.facts || []).length }; }""", A.ep)
    if not info:
        sys.exit("episode %d is not in this build" % A.ep)
    return info


with sync_playwright() as pw:
    g = Game(pw, URL)
    g.page.add_script_tag(content=BOTS)
    EP = use_ep(g)
    print("episode", A.ep, json.dumps(EP))
    ok(len(EP["stages"]) == 3 or EP["boss"], "episode has three levels")
    if not A.quick:
        for si, mode in enumerate(EP["stages"] + (["boss"] if EP["boss"] else [])):
            if mode not in ("platform", "boss"):
                continue
            for h in HEROES:
                for k in OFFSETS:
                    t0 = time.time()
                    r = g.js("(a) => window.__botPlatformOffset(a)", {"stage": si, "hero": h, "offset": k})
                    print("  sim", json.dumps({x: r[x] for x in ("stage", "hero", "done", "x", "w", "sec", "deaths", "hits", "clues")}), "offset", k, "%.1fs" % (time.time() - t0), flush=True)
                    ok(r["done"], "planner finishes level %d with %s (start offset %d)" % (si + 1, r["hero"], k))
        for si, mode in enumerate(EP["stages"]):
            if mode != "deduce":
                continue
            r = g.js("""(si) => {
              const d = window.__ds, E = d.EPISODE, def = E.stages[si], out = [];
              E.heroes.forEach((h) => {
                const st = d.newDeduceState(def, h, 1234); st.sim = true;
                const go = (i) => { while (st.cur !== i) d.dedAct(def, st, 'r'); };
                st.cards.forEach((c, i) => { if (!c.real) { go(i); d.dedAct(def, st, 'b'); } });
                st.chain.forEach((id) => { go(st.cards.findIndex((c) => c.id === id)); d.dedAct(def, st, 'a'); });
                const s2 = d.newDeduceState(def, h, 99); s2.sim = true;
                const later = s2.cards.findIndex((c) => c.id === s2.chain[Math.min(3, s2.chain.length - 1)]);
                while (s2.cur !== later) d.dedAct(def, s2, 'r');
                for (let k = 0; k < h.hp; k++) d.dedAct(def, s2, 'a');
                out.push({ hero: h.id, done: st.done, tangled: s2.deaths === 1 && s2.next === 0 && s2.hp === s2.maxHp });
              });
              let sorted = 0;
              for (let seed = 0; seed < 300; seed++) {
                const st = d.newDeduceState(def, E.heroes[0], seed);
                const pos = st.chain.map((id) => st.cards.findIndex((c) => c.id === id));
                if (pos.every((p, k) => k === 0 || p > pos[k - 1])) sorted++;
              }
              const heads = def.deduce.cards.filter((c) => c.head.length > 11).map((c) => c.head);
              return { heroes: out, sorted: sorted, longHeads: heads, cards: def.deduce.cards.length };
            }""", si)
            print("  deduce", json.dumps(r))
            ok(all(x["done"] for x in r["heroes"]), "evidence board %d solves for every hero" % (si + 1))
            ok(all(x["tangled"] for x in r["heroes"]), "evidence board %d tangles when hearts run out" % (si + 1))
            ok(r["sorted"] == 0, "evidence board %d never deals the story in reading order" % (si + 1))
            ok(not r["longHeads"] and r["cards"] <= 9, "evidence board %d cards fit (9 max, heads 11 characters max): %s" % (si + 1, r["longHeads"]))
        for si, mode in enumerate(EP["stages"]):
            if mode != "signal":
                continue
            r = g.js("""(si) => {
              const d = window.__ds, E = d.EPISODE, def = E.stages[si], cfg = def.signal, out = [], dt = 1 / 60;
              const wrap = (t) => { const o = []; let l = ''; String(t).split(' ').forEach((w) => { if (!l.length) l = w; else if ((l + ' ' + w).length <= 36) l += ' ' + w; else { o.push(l); l = w; } }); o.push(l); return o; };
              // steer to station k and sit on it until it reads clear (or give up)
              const tune = (st, k) => { for (let f = 0; f < 60 * 40; f++) { const s = st.stations[k], dx = s.pos - st.x;
                if (st.lock === k && s.clear >= 0.6) return true;
                d.stepSignal(def, st, { l: dx < -0.006, r: dx > 0.006, a: false, b: false }, dt); } return false; };
              const act = (st, key) => d.stepSignal(def, st, { l: false, r: false, a: key === 'a', b: key === 'b' }, dt);
              E.heroes.forEach((h) => {
                const st = d.newSignalState(def, h, 1234); st.sim = true;
                let frames = 0;
                st.stations.forEach((s, k) => { if (tune(st, k)) act(st, s.real ? 'a' : 'b'); });
                const s2 = d.newSignalState(def, h, 99); s2.sim = true;
                const fakes = s2.stations.filter((s) => !s.real).length;
                const real = s2.stations.findIndex((s) => s.real);
                const other = s2.stations.findIndex((s, k) => s.real && k !== real);
                tune(s2, other); act(s2, 'a');
                const loggedBefore = s2.logged;
                tune(s2, real);
                for (let k = 0; k < h.hp; k++) act(s2, 'b');
                out.push({ hero: h.id, done: st.done, slips: st.slips, deaths: st.deaths, sec: +st.t.toFixed(1),
                  wiped: loggedBefore === 1 && s2.deaths === 1 && s2.logged === 0 && s2.hp === s2.maxHp && s2.stations[other].state === 'open' });
              });
              const bad = [];
              cfg.stations.forEach((s) => {
                if (s.head.length > 11) bad.push('head ' + s.head);
                if (wrap(s.text).length > 3) bad.push('text ' + s.id);
                if (s.debunk && wrap(s.debunk).length > 3) bad.push('debunk ' + s.id);
              });
              Object.keys(cfg.factAt || {}).forEach((id) => {
                const s = cfg.stations.find((q) => q.id === id);
                if (!s || s.debunk) bad.push('factAt ' + id + ' is not a real signal');
                if ((def.facts || []).indexOf(cfg.factAt[id]) < 0) bad.push('factAt ' + id + ' points outside this level');
              });
              return { heroes: out, bad: bad, stations: cfg.stations.length, real: cfg.stations.filter((s) => !s.debunk).length };
            }""", si)
            print("  signal", json.dumps(r))
            ok(all(x["done"] and x["slips"] == 0 for x in r["heroes"]), "signal level %d solves cleanly for every hero" % (si + 1))
            ok(all(x["wiped"] for x in r["heroes"]), "signal level %d wipes its log when hearts run out" % (si + 1))
            ok(not r["bad"] and r["stations"] <= 9 and 0 < r["real"] < r["stations"], "signal level %d text fits (9 signals max, heads 11 characters, 3 lines): %s" % (si + 1, r["bad"]))
        for si, mode in enumerate(EP["stages"]):
            if mode != "feed":
                continue
            r = g.js("""(si) => { const def = window.__ds.EPISODE.stages[si].feed, bad = [];
              (def.scams || []).concat(def.junk || []).forEach((l) => l.split('|').forEach((p) => { if (p.length > 7) bad.push(l); }));
              return bad; }""", si)
            ok(not r, "feed %d labels fit their cards (7 characters a line): %s" % (si + 1, r))
    ok(not real_errors(g), "no errors in simulations %s" % real_errors(g)[:3])
    g.close()

    ratings = {}
    for h in HEROES:
        g = Game(pw, URL, ratings=ratings)
        g.page.add_script_tag(content=BOTS)
        g.js("() => localStorage.clear()")
        g.until("board", "j")
        g.adv(0.4)
        for _ in range(20):                                    # walk the board to the episode
            if g.js("() => { const s = window.__ds.G.scene; return s.list[s.sel].number; }") == A.ep:
                break
            g.tap_key("r", 0.2)
        ok(g.js("() => { const s = window.__ds.G.scene; return s.list[s.sel].number; }") == A.ep, "board can select episode %d" % A.ep)
        if h == HEROES[0]:
            g.shot(SHOTS / "board.png")
        g.until("select", "j", step=0.5)
        for _ in range(h):
            g.tap_key("r", 0.2)
        hero = g.js("() => window.__ds.EPISODE.heroes[window.__ds.G.scene.sel].id")
        levels = EP["stages"] + (["boss"] if EP["boss"] else [])
        for si, mode in enumerate(levels):
            g.until("stageintro", "j", step=0.4)
            g.adv(1.6)
            if h == HEROES[0]:
                g.shot(SHOTS / ("intro_%d.png" % (si + 1)))
            want = {"feed": "feed", "deduce": "deduce", "signal": "signal"}.get(mode, "play")
            g.until(want, "j", step=0.5)
            g.adv(1.0)
            if h == HEROES[0]:
                g.shot(SHOTS / ("level_%d_start.png" % (si + 1)))
            t0 = time.time()
            if mode == "feed":
                r = g.js("(a) => window.__botFeed(a)", {"limit": 60 * 300})
                passed = r["scene"] in ("stageintro", "ending")
            elif mode == "deduce":
                r = g.js("(a) => window.__botDeduce(a)", {"mode": ["clean", "sloppy", "stringfirst"][h % 3]})
                passed = bool(r["done"])
            elif mode == "signal":
                r = g.js("(a) => window.__botSignal(a)", {"mode": ["clean", "sloppy", "sweep"][h % 3]})
                passed = bool(r["done"])
            else:
                r = g.js("(a) => window.__botPlatform(a)", {"stage": si, "hero": h, "live": True})
                passed = bool(r["done"])
            print("  %s level %d %s" % (hero, si + 1, mode), json.dumps(r)[:400], "%.1fs" % (time.time() - t0), flush=True)
            ok(passed, "%s clears level %d (%s) in the real scene" % (hero, si + 1, mode))
            if not passed:
                break
        if fails and fails[-1].startswith(hero + " clears"):
            g.close()
            continue
        found = g.js("() => window.__ds.foundCount()")
        if EP["facts"]:
            ok(found >= 1, "%s uncovered facts (%d of %d)" % (hero, found, EP["facts"]))
        g.until("reality", "j", step=0.5)
        g.adv(0.3)
        if h == HEROES[0]:
            g.shot(SHOTS / "reality.png")
        g.until("results", "j", step=0.8)
        g.adv(1.8)
        for _ in range(4):
            g.tap_key("r", 0.15)
        if h == HEROES[0]:
            g.shot(SHOTS / "results.png")
        g.tap_key("j", 0.3)
        ok(g.scene() == "board", "%s rated the episode and is back on the board" % hero)
        g.page.wait_for_timeout(200)
        info = g.js("""() => ({ rated: localStorage.getItem('doomscroller.rated.v1'), share: document.getElementById('ds-share-text').value,
           notes: document.querySelector('#ds-notes h2') && document.querySelector('#ds-notes h2').textContent })""")
        print("  ", json.dumps(info))
        ok(('"%d":4' % A.ep) in (info["rated"] or ""), "%s rating stored on the device" % hero)
        ok(len(g.posts) == 1, "%s sent exactly one rating (%d)" % (hero, len(g.posts)))
        ok(not real_errors(g), "%s no console errors %s" % (hero, real_errors(g)[:3]))
        g.close()

srv.shutdown()
print("FAILS:", len(fails))
for f in fails:
    print("  -", f)
sys.exit(1 if fails else 0)
