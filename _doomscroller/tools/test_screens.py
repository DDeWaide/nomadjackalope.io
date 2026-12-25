#!/usr/bin/env python3
"""Checks the menu and story screens of every episode (the levels have their own test, test_episode.py).

  1. Texts: on every screen every text stays inside its box and inside the picture, first with the packs as they
     are, then with the longest texts the pack format allows.
  2. Keys: title to results and back to the wall, with the levels jumped over. One press leaves every screen.
  3. Taps: the same walk on a touch screen, tapping the picture where a player would.
  4. Hands off: how long each screen takes by itself.
  5. Wall: the stories there are, then 13 and 18, fit without covering each other, and either arrow alone visits all of
     them. The title and the wall count the lost tapes, and a tape that has been played is no longer counted.
  6. One visit, many episodes: every screen looks exactly as it does in a fresh visit, whatever was opened before,
     whoever was picked, and however late the ratings and the pictures arrive.
  7. Rank stamps: the wear never reaches the inside of a letter.
  8. Page: nothing off screen, no sideways scroll at 1100x900, 390x844, 360x740 and 844x390.

Usage: test_screens.py <build dir> <screenshot dir> [--eps 1,2,3] [--shader]      ends with FAILS: n
"""
import argparse
import base64
import io
import json
import pathlib
import sys

from PIL import Image, ImageChops

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from ds_harness import CHROME, GL, Game, serve  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402

ap = argparse.ArgumentParser()
ap.add_argument("root")
ap.add_argument("shots")
ap.add_argument("--eps", default="")
ap.add_argument("--shader", action="store_true", help="screenshots through the CRT shader (slower)")
A = ap.parse_args()
SHOTS = pathlib.Path(A.shots).resolve()
SHOTS.mkdir(parents=True, exist_ok=True)
SIZES = [("desk", 1100, 900), ("phone", 390, 844), ("small", 360, 740), ("side", 844, 390)]
fails = []


class Phone(Game):
    """The same page in a browser with a touch screen."""

    def __init__(self, pw, url, viewport):
        self.browser = pw.chromium.launch(executable_path=CHROME, headless=True, args=GL)
        self.ctx = self.browser.new_context(viewport=viewport, has_touch=True)
        self.page = self.ctx.new_page()
        self.errors, self.posts = [], []
        self.page.on("pageerror", lambda e: self.errors.append("pageerror: " + str(e)))
        self.page.on("console", lambda m: m.type in ("error", "warning") and self.errors.append(m.type + ": " + m.text))
        self.page.route("https://fonts.g*/**", lambda r: r.abort())
        self.page.route("https://api.nomadjackalope.io/**", self._ratings({}))
        self.page.add_init_script("window.__DS_MANUAL = true;")
        self.page.goto(url + "?plain", wait_until="load")
        self.page.wait_for_function("() => window.__ds", timeout=20000)


def ok(cond, msg):
    print(("PASS " if cond else "FAIL ") + msg, flush=True)
    if not cond:
        fails.append(msg)


def pick(g, ep):
    g.js("(n) => { const d = window.__ds; d.useEpisode(d.EPISODES.find((e) => e.number === n)); d.G.run = d.newRun(); d.G.hero = d.EPISODE.heroes[0]; }", ep)


def goto(g, name, i=0):
    g.js("([n, i]) => window.__ds.HOOKS.uiGoto(n, i)", [name, i])
    g.loaded()


def texts(g):
    return g.js("() => window.__ds.HOOKS.uiTexts()")


def check(g, label):
    """Reads the log of the frames drawn since the last call and reports what does not fit."""
    bad = {}
    n = 0
    log = texts(g)
    for t in log:
        n += 1
        if t.get("alone"):                                            # the rank stamp and the stars share their space with nothing
            for q in log:
                if q is not t and q["scene"] == t["scene"] and q["s"] != t["s"] and min(q["x1"], t["x1"]) > max(q["x0"], t["x0"]) and min(q["y1"], t["y1"]) > max(q["y0"], t["y0"]):
                    bad[(t["scene"], t["s"][:50] + " over " + q["s"][:30])] = (t["x0"], t["y0"], t["x1"], t["y1"], "box", [q["x0"], q["y0"], q["x1"], q["y1"]], "overlap")
        x, y, w, h = t["box"]
        out = t["x0"] < x - 1 or t["x1"] > x + w + 1 or t["y0"] < y - 1 or t["y1"] > y + h + 1
        off = t.get("screen", True) and (t["x0"] < 2 or t["x1"] > 478 or t["y0"] < 2 or t["y1"] > 318)
        if out or off:
            bad[(t["scene"], t["s"][:50])] = (t["x0"], t["y0"], t["x1"], t["y1"], "box", t["box"], "off screen" if off else "")
    for k, v in list(bad.items())[:8]:
        print("   ", k, v)
    return n, len(bad)


def play_all(g, label, shots=None):
    """Every screen of the episode in use, sampled at several moments, with the text log on."""
    total = wrong = 0
    g.js("() => window.__ds.HOOKS.uiLog(true)")

    def look(name, times, pre=0.0):
        nonlocal total, wrong
        if pre:
            g.adv(pre)
            texts(g)
        for k, dt in enumerate(times):
            g.adv(dt)
            if shots:
                g.page.locator("#ds-screen").screenshot(path=str(SHOTS / f"{shots}_{name}_{k}.png"))
        n, b = check(g, label)
        total += n
        wrong += b

    goto(g, "title"); look("title", [1.4, 1.0])
    goto(g, "board"); look("wall", [0.8])
    if g.js("() => !!window.__ds.EPISODE.lost"):                      # a lost tape first has to go into the machine
        g.js("() => window.__ds.HOOKS.tapeIn()")
        g.loaded()
        look("tape", [0.4, 0.3, 0.3, 0.3])
    goto(g, "ident"); look("ident", [0.2, 0.3, 0.3, 0.4, 1.2])
    goto(g, "coldopen")
    for b in range(4):
        g.js("(b) => { const d = window.__ds; for (let i = 0; i < 900 && d.G.scene.beat < b; i++) d.tick(1 / 30); }", b)
        look("cold%d" % b, [0.5, 1.4])
    g.js("() => { const d = window.__ds; for (let i = 0; i < 900 && d.G.scene.mode !== 'snap'; i++) d.tick(1 / 30); }")
    look("snap", [1.0])
    goto(g, "crawl"); look("crawl", [0.8, 3.0, 5.0])
    goto(g, "select")
    for i in range(3):
        look("lineup%d" % i, [0.6])
        g.js("() => { window.__ds.G.queued.r = true; }")
    for i in range(g.js("() => window.__ds.levelCount()")):
        goto(g, "stageintro", i)
        look("card%d" % i, [0.5, 1.3])
    for i in range(g.js("() => window.__ds.EPISODE.facts.length")):
        goto(g, "stageintro", 0)
        g.adv(1.0)
        g.js("""(i) => { const d = window.__ds, c = d.uncoverFact(i), b = d.G.scene; d.G.scene = { update(dt) { c.update(dt); }, draw(x) { b.draw(x); c.draw(x); } }; }""", i)
        look("fact%d" % i, [1.0])
    goto(g, "ending")
    for i in range(g.js("() => window.__ds.EPISODE.ending.length")):
        g.js("(i) => { const d = window.__ds; for (let k = 0; k < 900 && d.G.sceneName === 'ending' && d.G.scene.i < i; k++) d.tick(1 / 30); }", i)
        look("end%d" % i, [1.0])
    goto(g, "reality"); look("news", [1.6])
    for score, found in ((250, 0), (128450, 9)):
        g.js("""([s, f]) => { const d = window.__ds; d.G.run = d.newRun(); Object.assign(d.G.run, { score: s, time: s / 40, deaths: 12, kos: 131 });
          for (let i = 0; i < Math.min(f, d.EPISODE.facts.length); i++) d.G.run.found[i] = true; }""", [score, found])
        goto(g, "results"); look("file%d" % found, [2.0])
    ok(total > 60 and wrong == 0, f"{label}: {total} texts drawn, {wrong} do not fit")


LONGEST = """() => {
  const d = window.__ds, e = d.EPISODE, src = 'nobody measures a whole basement twice unless the first number was the wrong one and somebody asked about it later on the record in writing';
  const cut = (n, up) => { const s = (src + '. ' + src).slice(0, n).trim(); return up ? s.toUpperCase() : s[0].toUpperCase() + s.slice(1); };
  const ep = Object.assign({}, e, { number: e.number, title: 'THE PARTICULARLY DANGEROUS INFECTION', board: cut(44), snap: cut(24, true), select: cut(24, true),
    cold: [0, 1, 2, 3].map(() => ({ head: cut(64), ring: 'basement twice', note: cut(34, true) })), crawl: [cut(120), cut(120), cut(100)],
    heroes: e.heroes.map((h) => Object.assign({}, h, { name: cut(16, true), tag: cut(36, true) })),
    stages: e.stages.map((s) => Object.assign({}, s, { name: cut(20, true), line: cut(46, true) })),
    boss: e.boss ? Object.assign({}, e.boss, { name: cut(20, true), line: cut(46, true) }) : null,
    facts: e.facts.map((f) => ({ text: cut(110), src: [0, 1, 2] })), ending: [['HIM', 'neutral'], ['MOM', 'mom'], ['SOMEBODY', ''], ['HIM', 'smug']].map((w) => ({ who: w[0], face: w[1], text: cut(62, true) })),
    reality: { real: [0, 1, 2, 3].map(() => cut(74)), fake: [0, 1, 2].map(() => cut(64)), open: cut(90) }, ranks: e.ranks.map((r) => ({ max: r.max, name: cut(18, true) })) });
  d.EPISODES[d.EPISODES.indexOf(e)] = ep; d.useEpisode(ep); d.G.hero = ep.heroes[0];
}"""

WALK = [  # scene, press, seconds of the game's clock before the press, what must follow within a second
    ("title", "j", 0.4, "board"), ("board", "j", 0.4, "ident"), ("ident", "j", 0.3, "coldopen"), ("coldopen", "start", 0.4, "crawl"), ("crawl", "j", 0.6, "select"),
    ("select", "j", 0.5, "stageintro"), ("stageintro", "j", 0.4, None), ("ending", "start", 0.6, "reality"), ("reality", "j", 0.9, "results"), ("results", "j", 1.6, "board")]


def walk(g, ep, tap=False):
    """One press per screen. Taps go through the browser's touch input at the place a player would touch."""
    box = g.page.locator("#ds-screen").bounding_box()

    def press(key, spot):
        if tap and key != "start":
            g.page.touchscreen.tap(box["x"] + spot[0] / 480 * box["width"], box["y"] + spot[1] / 320 * box["height"])
        elif tap:
            b = g.page.locator("#ds-start").bounding_box()
            g.page.touchscreen.tap(b["x"] + b["width"] / 2, b["y"] + b["height"] / 2)
        else:
            g.page.keyboard.press({"j": "z", "start": "Enter", "l": "ArrowLeft", "r": "ArrowRight"}[key])
        g.adv(0.05)

    how = "tap" if tap else "key"
    goto(g, "title")
    for scene, key, wait, then in WALK:
        if g.scene() != scene:
            ok(False, f"EP {ep} by {how}: expected {scene}, on {g.scene()}")
            return
        g.adv(wait)
        g.loaded()
        spot = (240, 300)
        if scene == "board":
            for _ in range(20):                                       # find the story, then open it
                now = g.js("() => { const s = window.__ds.G.scene; return s.list[s.sel].number; }")
                if now == ep:
                    break
                if tap:
                    c = g.js("(n) => { const c = window.__ds.G.scene.cards.find((q) => q.ep.number === n); return [c.x + c.w / 2, c.y + c.h / 2]; }", ep)
                    press("j", c)
                else:
                    press("r", None)
                g.adv(0.2)
        if scene == "select" and tap:
            press("j", (385, 180))                                    # the third man steps forward
            ok(g.js("() => window.__ds.G.scene.sel") == 2, f"EP {ep}: tapping a hero selects him")
            g.adv(0.3)
            spot = (385, 180)
        if scene == "results":
            for k in range(4):
                if tap:
                    b = g.js("() => window.__ds.G.scene.starBox()")
                    press("j", (b[0] + 36 * k + 16, b[1] + 16))
                else:
                    press("r", None)
            ok(g.js("() => window.__ds.G.scene.stars") == 4, f"EP {ep} by {how}: four stars chosen")
            if tap:
                spot = (430, 300)
        press(key, spot)
        g.adv(1.0)
        if then:
            ok(g.scene() == then, f"EP {ep} by {how}: one press leads from {scene} to {then} (got {g.scene()})")
            if scene == "board":
                ok(g.js("() => window.__ds.EPISODE.number") == ep, f"EP {ep} by {how}: the wall opens the right story")
        else:
            lvl = g.scene()
            ok(lvl not in ("stageintro", "title"), f"EP {ep} by {how}: the card opens the level ({lvl})")
            g.js("() => { const d = window.__ds; d.G.run.found = { 0: true, 1: true, 2: true }; d.HOOKS.uiGoto('ending'); }")
            g.loaded()


# ---- one visit, many episodes --------------------------------------------------------------
# Every frame is drawn at the same moment of a clock that starts at the same time, so two visits must give the same picture.
SEEN = [("title", 0, 1.9), ("board", 0, 1.2), ("ident", 0, 2.2), ("coldopen", 0, 2.6), ("crawl", 0, 0.9), ("crawl", 0, 5.0), ("select", 0, 0.8),
        ("stageintro", 0, 1.9), ("stageintro", 2, 1.9), ("fact", 5, 1.0), ("ending", 0, 2.4), ("reality", 0, 1.6), ("results", 0, 2.0)]
HERO_SEEN = [("select", 0, 0.8), ("ending", 0, 2.4), ("stageintro", 1, 1.9)]
SET = """([name, i, ep, hero]) => { const d = window.__ds, G = d.G, e = d.EPISODES.find((q) => q.number === ep);
  localStorage.clear(); d.useEpisode(e); G.hero = e.heroes[hero]; G.run = d.newRun();
  Object.assign(G.run, { score: 8450, time: 300, deaths: 2, kos: 31, found: { 0: true, 1: true, 2: true } });
  G.t = 50; d.FX.seq = 0; d.HOOKS.uiGoto(name === 'fact' ? 'stageintro' : name, name === 'fact' ? 0 : i); }"""
PIC = "() => { window.__ds.render(); return window.__ds.G.buf.toDataURL('image/png'); }"


def frame(g, name, i, sec, ep, hero=0):
    g.js(SET, [name, i, ep, hero])
    g.loaded()
    if name == "fact":
        g.adv(1.0)
        g.js("(i) => { const d = window.__ds, c = d.uncoverFact(i), b = d.G.scene; d.G.scene = { update(dt) { c.update(dt); }, draw(x) { b.draw(x); c.draw(x); } }; }", i)
    g.adv(sec)
    return g.js(PIC)


def picture(data):
    return Image.open(io.BytesIO(base64.b64decode(data.split(",", 1)[1]))).convert("RGB")


def same(a, b, name):
    """None when two pictures are equal, otherwise where they differ; both are kept side by side."""
    if a == b:
        return None
    x, y = picture(a), picture(b)
    where = ImageChops.difference(x, y).getbbox()
    if where:
        o = Image.new("RGB", (x.width * 2 + 8, x.height), "#ff00ff")
        o.paste(x, (0, 0))
        o.paste(y, (x.width + 8, 0))
        o.save(SHOTS / f"stale_{name}.png")
    return where


def one_visit(pw, url, eps):
    """Plays every episode in a single visit and holds each screen against the same screen of a fresh visit."""
    g = Game(pw, url)
    fresh = {}
    for ep in eps:
        g.page.reload(wait_until="load")
        g.page.wait_for_function("() => window.__ds", timeout=20000)
        for hero, l in ((0, SEEN), (2, HERO_SEEN)):
            for name, i, sec in l:
                fresh[(ep, hero, name, i, sec)] = frame(g, name, i, sec, ep, hero)
    g.page.reload(wait_until="load")
    g.page.wait_for_function("() => window.__ds", timeout=20000)
    stale = []
    order = [(ep, 0) for ep in reversed(eps)] + [(ep, 2) for ep in eps] + [(ep, 0) for ep in eps[-2:]]
    for ep, hero in order:
        for name, i, sec in (SEEN if hero == 0 else HERO_SEEN):
            at = same(frame(g, name, i, sec, ep, hero), fresh[(ep, hero, name, i, sec)], f"{name}{i}_ep{ep}")
            if at:
                stale.append(f"{name} {i} of EP {ep}, hero {hero}: {at}")
    ok(len(fresh) > 20 and not stale, f"{len(order)} episodes opened in one visit, every screen as in a fresh visit {stale[:8]}")

    # the page around the game follows as well
    a, b = eps[-1], eps[0]
    r = g.js("""([a, b]) => { const d = window.__ds, ep = (n) => d.EPISODES.find((e) => e.number === n), locked = () => !!document.querySelector('#ds-notes .fact-locked');
      const dug = () => Number(/dug up: (\\d+) of/.exec(document.getElementById('ds-notes').textContent)[1]);
      localStorage.clear(); d.G.run = d.newRun(); d.useEpisode(ep(a)); d.uncoverFact(0); d.uncoverFact(1); const own = dug(); d.useEpisode(ep(b)); const theirs = dug();
      localStorage.clear(); d.G.run = d.newRun();
      d.useEpisode(ep(a)); const first = locked(); document.querySelector('#ds-notes .linkish').click(); const opened = !locked();
      d.useEpisode(ep(b)); const other = locked(); d.useEpisode(ep(a)); const back = !locked();
      const best = () => document.querySelector('.ep-play[data-ep="' + b + '"]').closest('.ep-row').querySelector('.ep-meta').textContent.includes('your best');
      d.useEpisode(ep(b)); d.G.run = d.newRun(); const before = best(); d.HOOKS.uiGoto('results'); const after = best();
      document.getElementById('ds-copy').textContent = 'Copied'; d.HOOKS.uiGoto('results');
      return { own: own, theirs: theirs, first: first, opened: opened, other: other, back: back, bestShown: !before && after, copy: document.getElementById('ds-copy').textContent }; }""", [a, b])
    ok(r == {"own": 2, "theirs": 0, "first": True, "opened": True, "other": True, "back": True, "bestShown": True, "copy": "Copy"}, f"the page keeps each episode's own facts, best result and copy button {r}")
    ok(not g.real_errors(), f"no console errors over many episodes {g.real_errors()[:2]}")
    g.close()

    # what arrives while the wall is open must end up looking as if it had been there from the start
    new, body = eps[-1], json.dumps({str(e): {"sum": 9 * e, "n": 2 * e} for e in eps})
    good = lambda r: r.fulfill(status=200, content_type="application/json", headers={"Access-Control-Allow-Origin": "*"}, body=body)  # noqa: E731

    def service(q, works):
        q.page.unroute("https://api.nomadjackalope.io/**")
        q.page.route("https://api.nomadjackalope.io/**", good if works else (lambda r: r.abort()))

    def wall(q):
        q.js(SET, ["board", 0, new, 0])
        q.loaded()
        q.adv(1.2)
        q.adv(0.5)
        return q.js(PIC)

    g = Game(pw, url)
    bare = wall(g)
    service(g, True)
    g.js("() => window.__ds.fetchRatings()")
    g.page.wait_for_function("(n) => window.__ds.ratingFor(n)", arg=new, timeout=8000)
    rated = wall(g)
    g.page.reload(wait_until="load")
    g.page.wait_for_function("() => window.__ds", timeout=20000)
    service(g, False)
    g.page.reload(wait_until="load")
    g.page.wait_for_function("() => window.__ds", timeout=20000)
    g.js(SET, ["board", 0, new, 0])
    g.loaded()
    g.adv(1.2)
    service(g, True)
    g.js("() => window.__ds.fetchRatings()")
    g.page.wait_for_function("(n) => window.__ds.ratingFor(n)", arg=new, timeout=8000)
    g.adv(0.5)
    ok(rated != bare and not same(g.js(PIC), rated, "late_ratings"), "ratings that arrive late are drawn on the wall that is open")
    g.close()

    g = Game(pw, url)
    held = []
    g.page.route(f"**/a/ep{new}_art.*", lambda r: held.append(r))
    g.js(SET, ["board", 0, new, 0])
    for _ in range(100):
        g.page.wait_for_timeout(50)
        if held and g.js("() => window.__ds.EPISODES.every((e) => window.__ds.Assets.got['ep' + e.number + '_card']) && !!window.__ds.Assets.got.scene_wall && !!window.__ds.Assets.got.stringset && !!window.__ds.Assets.got.logo_small"):
            break
    g.adv(1.2)
    stand_in = picture(g.js(PIC))
    for r in held:
        r.continue_()
    g.loaded()
    g.adv(0.5)
    late = g.js(PIC)
    ok(bool(held) and ImageChops.difference(stand_in, picture(late)).crop((167, 62, 301, 126)).getbbox() is not None and not same(late, bare, "late_cover"), "a cover that arrives late replaces its stand-in on the wall")
    g.close()


STAMPS = """() => { const d = window.__ds, words = d.HOOKS.uiStampWords, bad = [], worst = { share: 1 }; let n = 0;
  if (!words) return { n: 0, bad: ['no uiStampWords hook'], worst: worst };
  const names = ['ON RECORD', 'WWMD OF THE HOUSES', 'QUIET DOG ON A BOX', 'JUMPY FIX: 100%']; d.EPISODES.forEach((e) => e.ranks.forEach((r) => names.push(r.name)));
  names.forEach((s) => { const a = words(s, false), b = words(s, true), f = a.font, w = a.width, h = a.height, px = (c) => c.getContext('2d').getImageData(0, 0, w, h).data, A = px(a), B = px(b);
    const on = (x, y) => x >= 0 && y >= 0 && x < w && y < h && A[(y * w + x) * 4 + 3] > 0; let x0 = Math.round(w / 2 - d.txtW(s, f) / 2);
    for (const ch of s) { const x1 = x0 + d.txtW(ch + 'I', f) - d.txtW('I', f); let all = 0, kept = 0, inside = 0;
      for (let y = 0; y < h; y++) for (let x = x0; x < x1; x++) if (on(x, y)) { all++; const v = B[(y * w + x) * 4 + 3] / 255; kept += v > 0.75 ? 1 : 0;
        if (v < 0.6 && on(x - 1, y) && on(x + 1, y) && on(x, y - 1) && on(x, y + 1)) inside++; }
      if (all) { n++; const q = kept / all; if (q < worst.share) { worst.share = +q.toFixed(3); worst.at = ch + ' in ' + s; } if (q < 0.92 || inside) bad.push(ch + ' in ' + s + ' ' + q.toFixed(2) + ' ' + inside); }
      x0 = x1; } });
  return { n: n, bad: bad, worst: worst }; }"""


with sync_playwright() as pw:
    srv = serve(A.root)
    URL = f"http://127.0.0.1:{srv.server_address[1]}/index.html"

    g = Game(pw, URL, plain=not A.shader)
    eps = [int(x) for x in A.eps.split(",")] if A.eps else g.js("() => window.__ds.EPISODES.map((e) => e.number)")
    for ep in eps:
        pick(g, ep)
        play_all(g, f"EP {ep}", f"ep{ep}")
    pick(g, eps[-1])
    g.js(LONGEST)
    play_all(g, "longest texts", "longest")
    ok(not g.real_errors(), f"no console errors on the screens {g.real_errors()[:3]}")
    g.close()

    ratings = {}
    g = Game(pw, URL, ratings=ratings)
    for ep in eps:
        g.js("() => localStorage.clear()")
        walk(g, ep)
        ok(('"%d":4' % ep) in (g.js("() => localStorage.getItem('doomscroller.rated.v1')") or ""), f"EP {ep}: rating kept on the device")
        ok(str(ep) in (g.js("() => localStorage.getItem('doomscroller.best.v1')") or ""), f"EP {ep}: best result kept")
        ok(("#%03d" % ep) in g.js("() => document.getElementById('ds-share-text').value"), f"EP {ep}: result line on the page")
        ok(g.js("() => document.querySelector('#ds-notes h2').textContent").startswith("EP %03d" % ep), f"EP {ep}: notes follow the story")
    ok(len(g.posts) == len(eps), f"one rating sent per episode ({len(g.posts)})")
    ok(not g.real_errors(), f"no console errors by key {g.real_errors()[:3]}")

    r = g.js(STAMPS)
    ok(r["n"] > 100 and not r["bad"], f"every letter of every rank stamp reads ({r['n']} letters, the most worn keeps {r['worst']}) {r['bad'][:5]}")

    # hands off: the clock runs, nobody presses anything
    lim = {"ident": 3.0, "coldopen": 19, "crawl": 20, "stageintro": 2.8}
    for ep in sorted(set(eps[-2:]) | set([e for e in eps if g.js("(n) => !!window.__ds.EPISODES.find((e) => e.number === n).lost", e)][:1])):
        pick(g, ep)
        for name, most in lim.items():
            if name == "crawl" and g.js("() => window.__ds.soundLive()"):       # with sound he reads it aloud: no dead air around the recording
                most = max(most, g.js("() => window.__ds.HOOKS.uiVoiceLen('crawl')") + 1.6)
            goto(g, name)
            sec = g.js("(n) => { const d = window.__ds; let s = 0; while (d.G.sceneName === n && s < 60) { d.tick(1 / 60); s += 1 / 60; } return s; }", name)
            ok(sec <= most, f"EP {ep}: {name} takes {sec:.1f} s by itself (at most {most:.1f})")

    # lost tapes: counted on the title until they are played, marked on the wall, never the one the wall opens with
    lost = g.js("() => window.__ds.EPISODES.filter((e) => e.lost).map((e) => e.number)")
    if lost:
        g.js("() => { localStorage.clear(); const d = window.__ds; d.useEpisode(d.EPISODES.find((e) => !e.lost)); d.HOOKS.uiGoto('title'); d.advance(2); }")
        n0 = g.js("() => window.__ds.G.scene.tapes")
        g.js("() => { window.__ds.HOOKS.uiGoto('board'); window.__ds.advance(1); }")
        r = g.js("""() => { const d = window.__ds, c = d.G.scene.cards; return { taped: c.filter((q) => q.tape).map((q) => q.ep.number).sort(), first: c[0].ep.lost ? 'lost' : 'tonight' }; }""")
        ok(n0 == len(lost) and r["taped"] == sorted(lost) and r["first"] == "tonight", f"{len(lost)} lost tapes are announced ({n0}), marked on the wall {r['taped']}, and tonight's story hangs in the middle")
        for ep in lost:                                               # his own version of it begins: from then on it counts as played
            g.js("(n) => { const d = window.__ds; d.useEpisode(d.EPISODES.find((e) => e.number === n)); d.G.hero = d.EPISODE.heroes[0]; d.G.run = d.newRun(); d.HOOKS.uiGoto('stageintro', 0); }", ep)
            g.loaded()
            g.adv(1)
            n0 -= 1
            left = g.js("() => { const d = window.__ds; d.HOOKS.uiGoto('title'); d.advance(0.5); return d.G.scene.tapes; }")
            ok(left == n0, f"EP {ep} has been played: {left} lost tapes left on the title")
        g.js("() => localStorage.clear()")

    # the wall as it fills up
    for n in sorted({len(g.js("() => window.__ds.EPISODES.map((e) => e.number)")), 13, 18}):
        r = g.js("""(n) => { const d = window.__ds, E = d.EPISODES, last = E[E.length - 1];
          while (E.length < n) { const k = E.length + 1, day = new Date(Date.UTC(2026, 11, 24 + (k - 6) * 5)); E.push(Object.assign({}, last, { number: k, iso: day.toISOString().slice(0, 10), date: 'JAN ' + k + ', 2027' })); }
          d.useEpisode(E[E.length - 1]); d.HOOKS.uiGoto('board'); d.advance(1);
          const c = d.G.scene.cards, over = []; let small = 99;
          c.forEach((a, i) => { small = Math.min(small, a.w); if (a.x < 40 || a.x + a.w > 440 || a.y < 20 || a.y + a.h > 256) over.push('out ' + a.ep.number);
            c.forEach((b, j) => { if (j <= i) return; const w = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x), h = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y); if (w > 6 && h > 6) over.push(a.ep.number + ' on ' + b.ep.number); }); });
          return { shown: c.length, want: d.G.scene.list.length, over: over, small: small }; }""", n)
        ok(r["shown"] == r["want"] and not r["over"], f"wall with {n} stories: {r}")
        g.page.locator("#ds-screen").screenshot(path=str(SHOTS / f"wall_{n}.png"))
        # the arrows go by where the cards hang: from the big one in the middle, and round the whole wall with one key
        r = g.js("""() => { const d = window.__ds, s = d.G.scene, n = s.list.length, x = (i) => s.cards[i].x + s.cards[i].w / 2, start = s.sel;
          const go = (key) => { const out = [s.sel]; for (let k = 0; k < n; k++) { d.G.queued[key] = true; d.tick(1 / 60); d.tick(1 / 60); out.push(s.sel); } return out; };
          const r = go('r'), l = go('l'), eps = (a) => a.map((i) => s.list[i].number);
          let back = 0; for (let k = 0; k < n; k++) if (x(r[k + 1]) < x(r[k]) + 15) back++;
          return { all: new Set(r).size === n && new Set(l).size === n && r[n] === start && l[n] === start, mirror: l.join() === r.slice().reverse().join(), right: x(r[1]) - x(start), left: x(l[1]) - x(start), rows: back, tour: eps(r) }; }""")
        ok(r["all"] and r["mirror"] and r["right"] > 40 and r["left"] < -40 and r["rows"] <= 6, f"wall with {n} stories: RIGHT alone and LEFT alone visit every card {r}")
    g.close()

    one_visit(pw, URL, eps)

    # touch, and the page at every size
    for tag, w, h in SIZES:
        g = Game(pw, URL, viewport={"width": w, "height": h}, ratings={}, plain=not A.shader)
        g.js("() => window.__ds.HOOKS.uiGoto('title')")
        g.loaded()
        g.adv(1.6)
        r = g.js("""() => { const q = (id) => { const r = document.getElementById(id).getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; }, s = q('ds-screen'), hit = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
          const keys = ['ds-a', 'ds-b', 'ds-start', 'ds-mute'].map(q), pad = document.querySelector('[data-pad]').getBoundingClientRect(); keys.push([pad.left, pad.top, pad.right, pad.bottom]);
          return { wide: document.documentElement.scrollWidth - innerWidth, screen: [s[2] - s[0], s[3] - s[1]], low: Math.max(...keys.map((k) => k[3])), off: keys.filter((k) => k[0] < 0 || k[2] > innerWidth).length, over: keys.filter((k) => hit(k, s)).length,
            twins: keys.filter((a, i) => keys.some((b, j) => j > i && hit(a, b))).length, vh: innerHeight }; }""")
        ok(r["wide"] <= 0 and not r["off"] and not r["over"] and not r["twins"], f"page {w}x{h}: keys on screen, clear of the picture and of each other {r}")
        ok(abs(r["screen"][0] / r["screen"][1] - 1.5) < 0.02 and r["low"] <= r["vh"], f"page {w}x{h}: picture is 3:2 and the keys show without scrolling (picture {r['screen'][0]:.0f} px wide)")
        g.page.screenshot(path=str(SHOTS / f"page_{tag}.png"))
        ok(not g.real_errors(), f"no console errors at {w}x{h} {g.real_errors()[:2]}")
        g.close()
    for tag, w, h in (SIZES[1], SIZES[3]):
        g = Phone(pw, URL, {"width": w, "height": h})
        walk(g, eps[0], tap=True)
        ok(not g.real_errors(), f"no console errors by tap at {w}x{h} {g.real_errors()[:2]}")
        g.close()
    srv.shutdown()

print("FAILS:", len(fails))
for f in fails:
    print("  -", f)
sys.exit(1 if fails else 0)
