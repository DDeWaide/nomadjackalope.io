#!/usr/bin/env python3
"""Test the two showpiece levels of episode 6: the ride down (descent) and the door with manners (boss look 'door').

  1. Content: signs, printed lines, thoughts and everything the door says fit their places; every room is painted.
  2. Rules: a careful and a careless bot ride down with every hero; the careless one meets every danger and runs out of
     foil at least once. The planner opens the door with every hero in 55 to 150 seconds, and so does somebody who only
     jumps and throws.
  3. Scenes: the ride with every hero and the door with every hero through the keys, the picture drawn now and then;
     dying puts him back at the last of the six checkpoints with all his hearts; the last fact card comes before the
     door rolls open; pausing works; the console stays clean, also with reduced motion.

Usage: test_modes_b.py <built dir> [--shots DIR] [--quick]     (--quick: one hero, no simulations)
"""
import argparse
import base64
import json
import pathlib
import sys
import time

sys.path.insert(0, str(pathlib.Path(__file__).parent))
from ds_harness import Game, serve  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402

ap = argparse.ArgumentParser()
ap.add_argument("root")
ap.add_argument("--shots", default="")
ap.add_argument("--quick", action="store_true")
ap.add_argument("--port", type=int, default=0)
A = ap.parse_args()
RIDE, DOOR = 1, 2
fails = []


def ok(cond, msg):
    print(("PASS " if cond else "FAIL ") + msg, flush=True)
    if not cond:
        fails.append(msg)


def shot(g, name):
    if not A.shots:
        return
    d = pathlib.Path(A.shots)
    d.mkdir(parents=True, exist_ok=True)
    data = g.js("() => { window.__ds.render(); return window.__ds.G.buf.toDataURL('image/png').split(',')[1]; }")
    (d / f"{name}.png").write_bytes(base64.b64decode(data))


USE = "(h) => { const d = window.__ds; d.useEpisode(d.EPISODES.find((e) => e.number === 6)); d.G.hero = d.EPISODE.heroes[h || 0]; d.G.run = d.newRun(); }"
# one frame in ten is drawn while the bots play, so a drawing fault cannot hide
DRAWN = "() => { const d = window.__ds, t = d.tick; let n = 0; d.tick = (s) => { t(s); if (++n % 10 === 0) d.render(); }; }"
SIMPLE = """(h) => {                                       // stands still, hops on a beat and throws all the time
  const d = window.__ds, B = d.EPISODE.boss, lv = d.buildLevel({ theme: B.theme, chunks: ['arena'], slots: {}, thoughts: [] }), st = d.newState(lv, d.EPISODE.heroes[h], B);
  st.sim = true; let n = 0;
  while (!st.done && n < 60 * 300) { d.stepWorld(lv, st, { l: false, r: st.p.x < 70, j: (n % 70) < 16, t: (n % 14) < 3 }, B); n++; }
  return { done: st.done, sec: +(n / 60).toFixed(1), deaths: st.deaths, hits: st.hits };
}"""


def start(g, level, hero):
    g.js(USE, hero)
    g.js("(i) => { const d = window.__ds, s = d.makeLevelScene(i); d.setScene(s[0], s[1]); }", level)
    for _ in range(200):
        g.adv(1 / 60)
        if g.js("() => !!window.__ds.G.scene.V"):
            break
        g.page.wait_for_timeout(40)
    bad = g.js("() => window.__ds.G.scene.need.filter((n) => window.__ds.Assets.bad[n])")
    ok(not bad, f"level {level + 1}: all its pictures are in the build {bad or ''}")


def play(g, bot, args):
    t0 = time.time()
    r = g.js(f"(a) => window.{bot}(a)", args)
    print("  ", "scene" if args["live"] else "rules", json.dumps(r), f"{time.time() - t0:.0f}s", flush=True)
    return r


srv = serve(pathlib.Path(A.root).resolve(), A.port)
URL = "http://127.0.0.1:%d/index.html" % srv.server_address[1]
with sync_playwright() as pw:
    g = Game(pw, URL)
    g.bots()
    g.js(USE, 0)
    names = g.js("() => window.__ds.EPISODE.heroes.map((h) => h.id)")
    H = list(enumerate(names))[: 1 if A.quick else 3]
    # 1. content
    for fn, lvl, what in (("__checkDescent", RIDE, "the ride"), ("__checkBoss", DOOR, "the door")):
        bad = g.js(f"(s) => window.{fn}(s)", lvl)
        ok(not bad, f"{what}: the words fit and nothing is missing" + "".join("\n     - " + b for b in bad))
    # 2. rules
    if not A.quick:
        for h, hid in H:
            r = play(g, "__botDescent", {"stage": RIDE, "hero": h, "seed": 11, "live": False, "mode": "clean"})
            ok(r["done"] and r["deaths"] == 0 and r["facts"] == 3 and 80 <= r["sec"] <= 92, f"ride: the careful bot arrives with {hid}, no wipeout, three facts")
            r = play(g, "__botDescent", {"stage": RIDE, "hero": h, "seed": 5, "live": False, "mode": "sloppy"})
            met = [k for k in ("orb", "ball", "laser", "weight", "tin", "claw") if k not in r["note"]]
            ok(r["done"] and r["deaths"] >= 1 and not met, f"ride: the careless bot meets every danger, runs out of foil and still arrives with {hid} {met or ''}")
            r = play(g, "__botPlatform", {"stage": DOOR, "hero": h, "offset": 0, "live": False})
            ok(r["done"] and r["deaths"] <= 1 and 55 <= r["sec"] <= 150, f"door: the planner opens it with {hid} in {r['sec']} s")
            r = g.js(SIMPLE, h)
            print("   simple", json.dumps(r), flush=True)
            ok(r["done"] and r["sec"] <= 150, f"door: jumping and throwing is enough with {hid} ({r['sec']} s, {r['deaths']} wipeouts)")
    ok(not g.real_errors(), f"no errors in the simulations {g.real_errors()[:3]}")
    g.close()

    # 3. the ride on screen
    for h, hid in H:
        g = Game(pw, URL)
        g.bots()
        start(g, RIDE, h)
        g.js(DRAWN)
        r = play(g, "__botDescent", {"stage": RIDE, "hero": h, "seed": h, "live": True, "mode": "sloppy" if h == 1 else "clean"})
        ok(r["done"] and r["facts"] >= 2 and r["cards"], f"ride: arrives in the real scene with {hid}, then {r.get('after')}")
        ok(not g.real_errors(), f"ride with {hid}: clean console {g.real_errors()[:3]}")
        g.close()
    # dying: from each of the six checkpoints he starts again right there, with all his hearts
    g = Game(pw, URL)
    start(g, RIDE, 0)
    cps = g.js("() => window.__ds.HOOKS.descent.checkpoints")
    for i, at in enumerate(cps):
        r = g.js("""([i, at]) => { const d = window.__ds, G = d.G, s = G.scene, st = s.st, free = () => { if (s.card) G.queued.start = true; };
          let n = 0;
          while (st.d.T < at + 4 && n++ < 9000) { free(); st.p.hp = st.p.maxHp; st.p.inv = 1; d.tick(1 / 60); }        // ride on unhurt for four seconds
          const was = st.deaths; let k = 0; st.p.inv = 0; st.p.hp = 1;
          while (st.deaths === was && k++ < 60 * 30) { free(); if (st.p.dead <= 0) { st.p.hp = 1; } d.tick(1 / 60); }           // then with one heart until something gets him
          const cp = st.d.cp, diedAt = st.d.T; let m = 0;
          while (st.p.dead > 0 && m++ < 600) { free(); d.tick(1 / 60); }
          d.tick(1 / 60); d.render();
          const res = { cp: cp, diedAt: +diedAt.toFixed(1), back: +st.d.T.toFixed(2), hp: st.p.hp, max: st.p.maxHp, clear: st.d.hz.length + st.ents.length, deaths: st.deaths - was };
          return res; }""", [i, at])
        ok(r["deaths"] == 1 and abs(r["back"] - cps[r["cp"]]) < 0.2 and r["hp"] == r["max"] and r["clear"] == 0,
           f"ride: wiped out at {r['diedAt']} s, starts again at {r['back']} s (checkpoint {r['cp'] + 1} of {len(cps)}) with {r['hp']} hearts")
    g.js("() => { const G = window.__ds.G; G.queued.start = true; window.__ds.tick(1 / 60); }")
    t0 = g.js("() => window.__ds.G.scene.st.d.T")
    g.adv(1)
    ok(g.js("() => window.__ds.G.paused") and g.js("() => window.__ds.G.scene.st.d.T") == t0, "ride: pausing stops the lift")
    g.js("() => { const G = window.__ds.G; G.queued.start = true; window.__ds.tick(1 / 60); window.__ds.render(); }")
    g.adv(0.5)
    ok(g.js("() => window.__ds.G.scene.st.d.T") > t0, "ride: and it goes on")
    ok(not g.real_errors(), f"dying and pausing: clean console {g.real_errors()[:3]}")
    if A.shots:
        for s in range(2, 92, 5):
            g.js("(t) => { const d = window.__ds, st = d.G.scene.st; if (st.d.T > t) { st.d.T = 0.6; st.d.ei = 0; st.d.cp = 0; st.d.hz = []; st.ents = []; } let n = 0; while (d.G.sceneName === 'descent' && st.d.T < t && n++ < 9000) { st.p.hp = st.p.maxHp; if (d.G.scene.card) d.G.queued.start = true; d.tick(1 / 60); } }", s)
            if g.scene() != "descent":
                break
            shot(g, f"ride_{s:02d}")
    g.close()

    # 4. the door on screen, to the end
    for h, hid in H:
        g = Game(pw, URL)
        g.bots()
        start(g, DOOR, h)
        g.js(DRAWN)
        g.js("""() => { const sc = window.__ds.G.scene, up = sc.update, L = window.__order = []; let was = '';
          sc.update = function (dt) { up.call(this, dt); const b = this.st.boss, k = this.card ? 'card' : (b.state === 'down' ? (this.D.roll > 0.02 ? 'open' : (this.D.bolts > 9 ? 'bolts' : 'down')) : 'fight'); if (k !== was) L.push(was = k); }; }""")
        r = play(g, "__botPlatform", {"stage": DOOR, "hero": h, "live": True})
        order = g.js("() => window.__order")
        ok(r["done"] and r.get("after") == "ending", f"door: opened in the real scene with {hid} ({r['sec']} s, {r['deaths']} wipeouts), then {r.get('after')}")
        ok(r["facts"] == 3 and "card" in order and order[-1] == "open" and order[-2] in ("bolts", "card") and "card" in order[-4:], f"door: the last card is read before it rolls open {order}")
        ok(not g.real_errors(), f"door with {hid}: clean console {g.real_errors()[:3]}")
        g.close()

    # 5. reduced motion: both levels still draw
    g = Game(pw, URL)
    g.page.emulate_media(reduced_motion="reduce")
    g.page.reload(wait_until="load")
    g.page.wait_for_function("() => window.__ds", timeout=20000)
    for lvl, name in ((RIDE, "ride"), (DOOR, "door")):
        start(g, lvl, 0)
        g.js("() => { const d = window.__ds; for (let i = 0; i < 60 * 30; i++) { const s = d.G.scene; if (s.st) { s.st.p.hp = s.st.p.maxHp; } if (s.card) d.G.queued.start = true; d.G.held.t = i % 30 < 3; d.tick(1 / 60); if (i % 15 === 0) d.render(); } d.G.held.t = false; }")
        shot(g, "still_" + name)
    ok(not g.real_errors(), f"reduced motion: clean console {g.real_errors()[:3]}")
    g.close()

srv.shutdown()
print("FAILS:", len(fails))
for f in fails:
    print("  -", f)
sys.exit(1 if fails else 0)
