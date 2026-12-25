#!/usr/bin/env python3
"""Test the feed, stamp, signal and poly levels of every episode, whatever they look like (desk or checkout, plane, logs or tower).

  1. Content: every label, document and station fits its space, facts and thoughts are all there.
  (A fact that falls past twice in the feed is lost for that run, so the careless bot may miss some there.)
  2. Rules: a careful and a careless bot finish every one of these levels with every hero, from three seeds. The
     careless one runs out of foil once: the losing path must recover.
  3. Scenes: the same two bots play the real scenes through the keys, with the picture drawn now and then, and the
     level must hand over to the next one with its facts found and the console clean.

Usage: test_modes_a.py <built dir> [--shots DIR] [--ep N] [--quick]     (--quick: one hero and one seed)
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
ap.add_argument("--ep", type=int, default=0)
ap.add_argument("--quick", action="store_true")
ap.add_argument("--port", type=int, default=8792)
A = ap.parse_args()
BOTS = "\n".join((pathlib.Path(__file__).parent / f).read_text(encoding="utf-8") for f in ("bots_modes_a.js", "bots_modes_c.js"))
CAP = {"feed": "Feed", "stamp": "Stamp", "signal": "Signal", "poly": "Poly"}
fails = []


def ok(cond, msg):
    print(("PASS " if cond else "FAIL ") + msg, flush=True)
    if not cond:
        fails.append(msg)


def real_errors(g):
    skip = ("ERR_TUNNEL", "net::ERR_FAILED", "fonts.g", "ERR_CONNECTION", "ERR_PROXY", "ERR_BLOCKED", "GPU stall", "Autoplay", "AudioContext")
    return [e for e in g.errors if not any(s in e for s in skip)]


START = """([ep, stage, hero]) => { const d = window.__ds; d.useEpisode(d.EPISODES.find((e) => e.number === ep)); d.G.hero = d.EPISODE.heroes[hero]; d.G.run = d.newRun();
  const s = d.makeLevelScene(stage); d.setScene(s[0], s[1]); d.tick(1 / 60); return d.G.scene.need || []; }"""


def start(g, ep, stage, hero):
    need = g.js(START, [ep, stage, hero])
    for _ in range(200):
        g.adv(1 / 60)
        if g.js("() => window.__ds.G.scene.ok !== false"):
            break
        g.page.wait_for_timeout(40)
    missing = g.js("(l) => l.filter((n) => window.__ds.Assets.bad[n])", need)
    mine = [n for n in missing if n.startswith(("feed_", "thumbs_", "scene_", "stamp_", "hero_"))]
    ok(not mine, f"ep {ep} level {stage + 1}: its pictures are in the build {mine or ''}")
    if len(missing) > len(mine):
        print("     note: not in this build yet:", [n for n in missing if n not in mine])


def shot(g, name):
    if not A.shots:
        return
    d = pathlib.Path(A.shots)
    d.mkdir(parents=True, exist_ok=True)
    g.js("() => window.__ds.render()")
    data = g.js("() => window.__ds.G.buf.toDataURL('image/png').split(',')[1]")
    (d / f"{name}.png").write_bytes(base64.b64decode(data))


srv = serve(pathlib.Path(A.root).resolve(), A.port)
URL = f"http://127.0.0.1:{A.port}/index.html?plain"
with sync_playwright() as pw:
    g = Game(pw, URL)
    g.page.add_script_tag(content=BOTS)
    levels = g.js("""() => { const o = []; window.__ds.EPISODES.forEach((e) => e.stages.forEach((s, i) => { if (['feed', 'stamp', 'signal', 'poly'].includes(s.mode)) o.push([e.number, i, s.mode, e.heroes.map((h) => h.id)]); })); return o; }""")
    levels = [q for q in levels if not A.ep or q[0] == A.ep]
    print("levels:", [f"ep{e} level {i + 1} {m}" for e, i, m, _ in levels])
    for ep, si, mode, heroes in levels:
        g.js("(n) => { const d = window.__ds; d.useEpisode(d.EPISODES.find((e) => e.number === n)); d.G.run = d.newRun(); }", ep)
        bad = g.js(f"(s) => window.__check{CAP[mode]}(s)", si)
        ok(not bad, f"ep {ep} level {si + 1} ({mode}): the words fit and nothing is missing")
        for b in bad:
            print("     -", b)
        for h, hid in list(enumerate(heroes))[: 1 if A.quick else 3]:
            for seed in (11,) if A.quick else (11, 4242, 990001):
                for how in ("clean", "sloppy"):
                    t0 = time.time()
                    r = g.js(f"(a) => window.__bot{CAP[mode]}(a)", {"stage": si, "hero": h, "seed": seed, "live": False, "mode": how})
                    good = r["done"] and r["facts"] >= (3 if how == "clean" or mode != "feed" else 1) and ((how == "clean" and r["deaths"] == 0) or (how == "sloppy" and r["deaths"] >= 1))
                    print("  rules", json.dumps(r), f"{time.time() - t0:.1f}s", flush=True)
                    ok(good, f"ep {ep} level {si + 1} ({mode}): {how} bot finishes the rules with {hid}, seed {seed}")
    ok(not real_errors(g), f"no errors in the simulations {real_errors(g)[:3]}")
    g.close()

    for ep, si, mode, heroes in levels:
        for h, hid in list(enumerate(heroes))[: 1 if A.quick else 3]:
            for how in ("clean", "sloppy"):
                g = Game(pw, URL)
                g.page.add_script_tag(content=BOTS)
                start(g, ep, si, h)
                g.adv(1.2)
                shot(g, f"ep{ep}_{mode}_{hid}_{how}")
                # draw one frame in ten while the bot plays, so a drawing fault cannot hide
                g.js("() => { const d = window.__ds, t = d.tick; let n = 0; d.tick = (s) => { t(s); if (++n % 10 === 0) d.render(); }; }")
                t0 = time.time()
                r = g.js(f"(a) => window.__bot{CAP[mode]}(a)", {"stage": si, "hero": h, "seed": 0, "live": True, "mode": how})
                print("  scene", json.dumps(r), f"{time.time() - t0:.1f}s", flush=True)
                ok(r["done"] and r["facts"] >= (3 if how == "clean" or mode != "feed" else 1) and (how == "clean" or r["deaths"] >= 1), f"ep {ep} level {si + 1} ({mode}): {how} bot clears the real scene with {hid}")
                run = g.js("() => { const r = window.__ds.G.run; return [r.deaths, r.score, r.hits, Math.round(r.time)]; }")
                ok(run[0] == r["deaths"] and run[1] == r["score"], f"ep {ep} level {si + 1} ({mode}): the run keeps the result {run}")
                ok(not real_errors(g), f"ep {ep} level {si + 1} ({mode}) with {hid}: clean console {real_errors(g)[:3]}")
                g.close()

srv.shutdown()
print("FAILS:", len(fails))
for f in fails:
    print("  -", f)
sys.exit(1 if fails else 0)
