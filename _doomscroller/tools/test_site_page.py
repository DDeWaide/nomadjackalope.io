#!/usr/bin/env python3
"""Serve the site repo locally and check /doomscroller/ the way a visitor would see it: real clock, real keys, real taps.

Usage: test_site_page.py <site repo root> <screenshot dir>
Ends with "No problems found." or a list of problems. Also prints how long a frame takes and how much the page loads.
"""
import base64
import functools
import http.server
import json
import pathlib
import sys
import threading
from urllib.parse import urlparse

from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(sys.argv[1]).resolve()
SHOTS = pathlib.Path(sys.argv[2]).resolve()
SHOTS.mkdir(parents=True, exist_ok=True)
SHARE_URL = "https://nomadjackalope.io/doomscroller/"
RATINGS_HOST = "api.nomadjackalope.io"
GL = ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"]
QUIET = ("GPU stall due to ReadPixels", "Automatic fallback to software WebGL")


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=str(ROOT)))
threading.Thread(target=server.serve_forever, daemon=True).start()
URL = "http://localhost:%d/doomscroller/" % server.server_address[1]
problems, report = [], {}


def fake_ratings(page):
    def handle(route, request):
        hdr = {"Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type"}
        if request.method == "OPTIONS":
            route.fulfill(status=204, headers=hdr)
        elif request.method == "POST":
            route.fulfill(status=200, content_type="application/json", body='{"sum":9,"n":2}', headers=hdr)
        else:
            route.fulfill(status=200, content_type="application/json", body='{"1":{"sum":31,"n":8},"2":{"sum":52,"n":13},"3":{"sum":9,"n":2}}', headers=hdr)
    page.route("https://" + RATINGS_HOST + "/**", handle)


def watch(page, tag):
    log = {"errors": [], "failed": [], "offsite": [], "bad_status": [], "bytes": 0}
    fake_ratings(page)
    page.on("console", lambda m: m.type in ("error", "warning") and not any(q in m.text for q in QUIET) and log["errors"].append(f"console.{m.type}: {m.text}"))
    page.on("pageerror", lambda e: log["errors"].append(f"pageerror: {e}"))
    page.on("requestfailed", lambda r: "ERR_ABORTED" not in str(r.failure) and log["failed"].append(f"{r.url} ({r.failure})"))      # leaving a page cancels its downloads

    def on_request(r):
        host = urlparse(r.url).hostname
        if host not in ("localhost", "127.0.0.1", RATINGS_HOST) and not r.url.startswith(("data:", "blob:")):
            log["offsite"].append(r.url)

    def on_response(r):
        if r.status >= 400:
            log["bad_status"].append(f"{r.status} {r.url}")
        log["bytes"] += int(r.headers.get("content-length") or 0)

    page.on("request", on_request)
    page.on("response", on_response)
    report[tag] = log
    return log


MODE_SCENE = {"platform": "play", "boss": "play"}


def first_scene(page, number=None):
    info = page.evaluate("""(n) => { const d = window.__ds, eps = d.EPISODES;
        const ep = n ? eps.find((e) => e.number === n) : eps.filter((e) => !e.lost).pop() || eps[eps.length - 1];          // tonight's story, never a lost tape
        return { number: ep.number, mode: ep.stages[0].mode || 'platform', count: eps.length }; }""", number)
    info["scene"] = MODE_SCENE.get(info["mode"], info["mode"])
    return info


def moves(page, scene):
    """Press what a player would; true if the level reacted."""
    page.wait_for_function("() => { const s = window.__ds.G.scene; return s.st && (s.V === undefined || s.V); }", timeout=30000)
    if scene == "stamp":
        page.wait_for_function("() => window.__ds.G.scene.st.phase === 'read'", timeout=20000)
        a = page.evaluate("window.__ds.G.scene.st.score + window.__ds.G.scene.st.slips")
        page.keyboard.press("z")
        page.wait_for_timeout(700)
        b = page.evaluate("window.__ds.G.scene.st.score + window.__ds.G.scene.st.slips")
        return a, b, b != a
    probe = {"signal": "window.__ds.G.scene.st.x * 400"}.get(scene, "window.__ds.G.scene.st.p.x")
    a = page.evaluate(probe)
    page.keyboard.down("ArrowRight")
    page.wait_for_timeout(2500)
    page.keyboard.up("ArrowRight")
    b = page.evaluate(probe)
    return a, b, b > a + 30


def press_until(page, scene, key="z", tries=90, wait=350):
    seen = []
    for _ in range(tries):
        name = page.evaluate("window.__ds && window.__ds.G.sceneName")
        if not seen or seen[-1] != name:
            seen.append(name)
        if name == scene:
            return seen
        page.keyboard.press("Enter" if name in ("crawl", "coldopen") else key)      # those two skip on Start
        page.wait_for_timeout(wait)
    problems.append(f"never reached scene '{scene}'; saw {seen}")
    return seen


with sync_playwright() as p:
    browser = p.chromium.launch(executable_path="/usr/bin/google-chrome", headless=True, args=GL)

    # --- layouts ---------------------------------------------------------------------------------
    layouts = {
        "phone_portrait": dict(viewport={"width": 390, "height": 844}, device_scale_factor=3, is_mobile=True, has_touch=True),
        "phone_small": dict(viewport={"width": 360, "height": 740}, device_scale_factor=2, is_mobile=True, has_touch=True),
        "phone_landscape": dict(viewport={"width": 844, "height": 390}, device_scale_factor=3, is_mobile=True, has_touch=True),
        "tablet": dict(viewport={"width": 820, "height": 1180}, device_scale_factor=2, is_mobile=True, has_touch=True),
        "desktop_light": dict(viewport={"width": 1280, "height": 800}, color_scheme="light"),
        "desktop_dark": dict(viewport={"width": 1280, "height": 800}, color_scheme="dark"),
        "desktop_reduced_motion": dict(viewport={"width": 1280, "height": 800}, reduced_motion="reduce"),
    }
    for tag, opts in layouts.items():
        ctx = browser.new_context(**opts)
        page = ctx.new_page()
        log = watch(page, tag)
        page.goto(URL, wait_until="load")
        page.evaluate("document.fonts.ready")
        page.wait_for_timeout(1800)
        info = page.evaluate("""() => ({
            title: document.title,
            loadedFonts: [...document.fonts].filter(f => f.status === 'loaded').map(f => f.family.replace(/"/g,'') + ' ' + f.weight).sort(),
            scene: window.__ds && window.__ds.G.sceneName,
            epLabel: document.getElementById('ds-ep').textContent,
            studio: !!document.querySelector('.printout .studio a[href="/"]'),
            canvasBox: (() => { const r = document.getElementById('ds-screen').getBoundingClientRect(); return [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)]; })(),
            keysVisible: ['ds-a','ds-b','ds-start','ds-mute'].every(id => { const r = document.getElementById(id).getBoundingClientRect(); return r.width > 0 && r.right <= innerWidth + 1 && r.left >= -1; }),
            keysInView: ['ds-a','ds-b','ds-start','ds-mute'].every(id => document.getElementById(id).getBoundingClientRect().bottom <= innerHeight + 1),
            hScroll: document.documentElement.scrollWidth > innerWidth + 1,
        })""")
        log["info"] = info
        page.screenshot(path=str(SHOTS / f"{tag}.png"), full_page=tag != "phone_landscape")
        if info["hScroll"]:
            problems.append(f"{tag}: page scrolls sideways")
        if not info["keysVisible"]:
            problems.append(f"{tag}: an on-screen key is off screen")
        if tag.startswith("phone") and not info["keysInView"]:
            problems.append(f"{tag}: the keys do not fit on the first screen")
        if not info["studio"]:
            problems.append(f"{tag}: the studio line is missing")
        if len(info["loadedFonts"]) < 2:
            problems.append(f"{tag}: page fonts did not load: {info['loadedFonts']}")
        ctx.close()

    # --- play the newest episode, then the oldest one from the wall ---------------------------------
    ctx = browser.new_context(viewport={"width": 1280, "height": 800})
    page = ctx.new_page()
    log = watch(page, "gameplay")
    page.goto(URL, wait_until="load")
    page.wait_for_timeout(800)
    newest = first_scene(page)
    path2 = press_until(page, newest["scene"])
    ep_now = page.evaluate("window.__ds.EPISODE.number")
    x0, x1, moved = moves(page, newest["scene"])
    page.screenshot(path=str(SHOTS / "gameplay_newest.png"))
    log["newest"] = {"scenes": path2, "episode": ep_now, "before": x0, "after": x1}
    if ep_now != newest["number"]:
        problems.append(f"default episode is {ep_now}, expected {newest['number']} (newest)")
    if not moved:
        problems.append(f"the first level of the newest episode did not react to the keys ({x0} -> {x1})")

    share_val = page.evaluate("window.__dsDone('DOOMSCROLLER | TEST'); document.getElementById('ds-share-text').value")
    log["share_line"] = share_val
    if not share_val.endswith(SHARE_URL):
        problems.append(f"result line has no URL: {share_val!r}")

    page.goto(URL, wait_until="load")
    page.wait_for_timeout(600)
    press_until(page, "board")
    page.wait_for_timeout(700)
    pick = "(() => { const s = window.__ds.G.scene; return s.list[s.sel].number; })()"
    oldest = page.evaluate("(() => { const s = window.__ds.G.scene; return s.list[s.list.length - 1].number; })()")
    for _ in range(40):
        if page.evaluate(pick) == oldest:
            break
        page.keyboard.press("ArrowRight")
        page.wait_for_timeout(250)
    page.screenshot(path=str(SHOTS / "wall.png"))
    if page.evaluate(pick) != oldest:
        problems.append(f"could not select episode {oldest} on the wall")
    old = first_scene(page, oldest)
    path1 = press_until(page, old["scene"])
    ep1 = page.evaluate("window.__ds.EPISODE.number")
    label1 = page.evaluate("document.getElementById('ds-ep').textContent")
    notes1 = page.evaluate("document.querySelector('#ds-notes h2').textContent")
    a, b, moved = moves(page, old["scene"])
    page.screenshot(path=str(SHOTS / "gameplay_oldest.png"))
    want = "EP %03d" % oldest
    log["oldest"] = {"scenes": path1, "episode": ep1, "label": label1, "notes_shown": notes1, "before": a, "after": b}
    if ep1 != oldest or label1 != want or not notes1.startswith(want):
        problems.append(f"episode {oldest} did not load cleanly: {ep1}, {label1}, notes {notes1}")
    if not moved:
        problems.append(f"the first level of episode {oldest} did not react to the keys ({a} -> {b})")
    ctx.close()

    # --- the dated list under the screen -----------------------------------------------------------
    ctx = browser.new_context(viewport={"width": 1280, "height": 800})
    page = ctx.new_page()
    log = watch(page, "episode_list")
    page.goto(URL, wait_until="load")
    page.wait_for_timeout(800)
    page.locator("#ds-eplist > summary").click()
    page.wait_for_timeout(200)
    rows = page.evaluate("""() => [...document.querySelectorAll('#ds-eplist-items .ep-row')].map((li) => ({
        date: li.querySelector('.ep-date').textContent, title: li.querySelector('.ep-title').textContent,
        href: li.querySelector('a.ep-title') && li.querySelector('a.ep-title').href, target: li.querySelector('a.ep-title') && li.querySelector('a.ep-title').target,
        stars: li.querySelector('.ds-stars') && li.querySelector('.ds-stars').getAttribute('aria-label') }))""")
    log["rows"] = rows
    page.screenshot(path=str(SHOTS / "episode_list.png"), full_page=True)
    count = page.evaluate("window.__ds.EPISODES.length")
    if len(rows) != count or not all(r["href"] and r["href"].startswith("https://") and r["target"] == "_blank" for r in rows):
        problems.append(f"episode list rows look wrong: {rows}")
    pick = page.evaluate("document.querySelectorAll('#ds-eplist-items .ep-play')[document.querySelectorAll('#ds-eplist-items .ep-play').length - 1].getAttribute('data-ep')")
    page.locator(f'#ds-eplist-items .ep-play[data-ep="{pick}"]').click()
    page.wait_for_timeout(500)
    after = page.evaluate("({ scene: window.__ds.G.sceneName, ep: window.__ds.EPISODE.number, notes: document.querySelector('#ds-notes h2').textContent })")
    log["play_from_list"] = after
    if str(after["ep"]) != pick or after["scene"] not in ("ident", "coldopen"):
        problems.append(f"Play in the list did not start episode {pick}: {after}")
    ctx.close()

    # --- touch: from the title into the first level of the newest episode with taps alone, then a thumb on the pad ---
    ctx = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=3, is_mobile=True, has_touch=True)
    page = ctx.new_page()
    log = watch(page, "touch")
    page.goto(URL, wait_until="load")
    page.wait_for_timeout(1200)

    def tap(sel):
        box = page.locator(sel).bounding_box()
        page.touchscreen.tap(box["x"] + box["width"] / 2, box["y"] + box["height"] / 2)

    seen = []
    for _ in range(90):
        name = page.evaluate("window.__ds.G.sceneName")
        if not seen or seen[-1] != name:
            seen.append(name)
        if name == newest["scene"]:
            break
        tap("#ds-start" if name in ("crawl", "coldopen") else "#ds-a")
        page.wait_for_timeout(400)
    log["touch_scenes"] = seen
    if seen[-1] != newest["scene"]:
        problems.append(f"taps alone did not reach the first level: {seen}")
    else:
        page.wait_for_function("() => { const s = window.__ds.G.scene; return s.st && (s.V === undefined || s.V); }", timeout=30000)
        page.wait_for_timeout(500)
        if newest["scene"] == "play":
            x0 = page.evaluate("window.__ds.G.scene.st.p.x")
            cdp = ctx.new_cdp_session(page)
            box = page.locator("[data-pad]").bounding_box()
            pt = {"x": box["x"] + box["width"] * 0.75, "y": box["y"] + box["height"] / 2}
            cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [pt]})
            page.wait_for_timeout(1200)
            cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
            x1 = page.evaluate("window.__ds.G.scene.st.p.x")
            log["thumb"] = [x0, x1]
            if x1 < x0 + 30:
                problems.append(f"holding the right side of the pad did not move him ({x0} -> {x1})")
        page.screenshot(path=str(SHOTS / "touch_level.png"))
        # what a frame costs without a graphics card; a phone does the shader part in hardware
        log["frame_ms"] = page.evaluate("""() => { const d = window.__ds, n = 60; let a = performance.now(); for (let i = 0; i < n; i++) d.tick(1 / 60); const t = (performance.now() - a) / n;
            a = performance.now(); for (let i = 0; i < n; i++) d.render(); return { simulate: +t.toFixed(2), draw: +((performance.now() - a) / n).toFixed(2) }; }""")
    ctx.close()

    # --- the title frame for the share picture and icons (tools/make_images.py) -------------------------
    ctx = browser.new_context(viewport={"width": 1280, "height": 800})
    ctx.add_init_script("window.__DS_MANUAL = true;")
    page = ctx.new_page()
    page.goto(URL, wait_until="load")
    page.wait_for_timeout(1500)
    page.evaluate("window.__ds.advance(2.5)")
    data = page.evaluate("window.__ds.G.buf.toDataURL('image/png')")
    (SHOTS / "title_frame.png").write_bytes(base64.b64decode(data.split(",", 1)[1]))
    ctx.close()
    browser.close()

server.shutdown()

# Anything off-site, failed or erroring counts as a problem.
for tag, log in report.items():
    for k in ("errors", "failed", "offsite", "bad_status"):
        for item in log.get(k, []):
            problems.append(f"{tag}: {k}: {item}")

print(json.dumps(report, indent=1, default=str))
print("\nPROBLEMS:" if problems else "\nNo problems found.")
for pr in problems:
    print(" -", pr)
sys.exit(1 if problems else 0)
