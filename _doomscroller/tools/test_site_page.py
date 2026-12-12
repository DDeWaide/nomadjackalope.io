#!/usr/bin/env python3
"""Serve the site repo locally and check /doomscroller/ the way a visitor would see it.

Usage: test_site_page.py <site repo root> <screenshot dir>
"""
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
PORT = 8765
URL = f"http://localhost:{PORT}/doomscroller/"
SHARE_URL = "https://nomadjackalope.io/doomscroller/"


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


server = http.server.ThreadingHTTPServer(("127.0.0.1", PORT), functools.partial(Quiet, directory=str(ROOT)))
threading.Thread(target=server.serve_forever, daemon=True).start()

problems = []
report = {}


RATINGS_HOST = "api.nomadjackalope.io"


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
    log = {"errors": [], "failed": [], "offsite": [], "bad_status": []}
    fake_ratings(page)

    def on_console(m):
        if m.type in ("error", "warning"):
            log["errors"].append(f"console.{m.type}: {m.text}")

    page.on("console", on_console)
    page.on("pageerror", lambda e: log["errors"].append(f"pageerror: {e}"))
    page.on("requestfailed", lambda r: log["failed"].append(f"{r.url} ({r.failure})"))

    def on_request(r):
        host = urlparse(r.url).hostname
        if host not in ("localhost", "127.0.0.1", RATINGS_HOST) and not r.url.startswith("data:"):
            log["offsite"].append(r.url)

    page.on("request", on_request)
    page.on("response", lambda r: r.status >= 400 and log["bad_status"].append(f"{r.status} {r.url}"))
    report[tag] = log
    return log


MODE_SCENE = {"feed": "feed", "deduce": "deduce", "signal": "signal", "platform": "play"}


def first_scene(page, number=None):
    info = page.evaluate("""(n) => { const d = window.__ds, eps = d.EPISODES;
        const ep = n ? eps.find((e) => e.number === n) : eps[eps.length - 1];
        return { number: ep.number, mode: ep.stages[0].mode || 'platform', count: eps.length }; }""", number)
    info["scene"] = MODE_SCENE.get(info["mode"], "play")
    return info


def moves(page, scene):
    """Hold right for a moment; true if the level reacted (hero ran, or the cursor moved)."""
    probe = {"deduce": "window.__ds.G.scene.st.cur", "signal": "window.__ds.G.scene.st.x * 400"}.get(scene, "window.__ds.G.scene.st.p.x")
    a = page.evaluate(probe)
    if scene == "deduce":
        page.wait_for_timeout(4500)                     # let the opening thought finish
        page.keyboard.press("ArrowRight")
        page.wait_for_timeout(300)
    else:
        page.keyboard.down("ArrowRight")
        page.wait_for_timeout(2500)
        page.keyboard.up("ArrowRight")
    b = page.evaluate(probe)
    return a, b, (b != a) if scene == "deduce" else (b > a + 40)


def press_until(page, scene, key="z", tries=60, wait=350):
    seen = []
    for _ in range(tries):
        name = page.evaluate("window.__ds && window.__ds.G.sceneName")
        if not seen or seen[-1] != name:
            seen.append(name)
        if name == scene:
            return seen
        page.keyboard.press("Enter" if name == "crawl" else key)  # the crawl skips on Start
        page.wait_for_timeout(wait)
    problems.append(f"never reached scene '{scene}'; saw {seen}")
    return seen


with sync_playwright() as p:
    browser = p.chromium.launch(executable_path="/usr/bin/google-chrome", headless=True)

    # --- layouts -------------------------------------------------------------
    layouts = {
        "phone_portrait": dict(viewport={"width": 390, "height": 844}, device_scale_factor=3, is_mobile=True, has_touch=True),
        "phone_landscape": dict(viewport={"width": 844, "height": 390}, device_scale_factor=3, is_mobile=True, has_touch=True),
        "desktop_light": dict(viewport={"width": 1280, "height": 800}, color_scheme="light"),
        "desktop_dark": dict(viewport={"width": 1280, "height": 800}, color_scheme="dark"),
    }
    for tag, opts in layouts.items():
        ctx = browser.new_context(**opts)
        page = ctx.new_page()
        log = watch(page, tag)
        page.goto(URL, wait_until="networkidle")
        page.evaluate("document.fonts.ready")
        page.wait_for_timeout(600)
        info = page.evaluate("""() => ({
            title: document.title,
            loadedFonts: [...document.fonts].filter(f => f.status === 'loaded').map(f => f.family.replace(/"/g,'') + ' ' + f.weight).sort(),
            brandFont: getComputedStyle(document.querySelector('.brandbar')).fontFamily,
            scene: window.__ds && window.__ds.G.sceneName,
            epLabel: document.getElementById('ds-ep').textContent,
            studio: !!document.querySelector('.printout .studio a[href="/"]'),
            canvasBox: (() => { const r = document.getElementById('ds-screen').getBoundingClientRect(); return [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)]; })(),
            keysVisible: ['ds-a','ds-b','ds-start','ds-mute'].every(id => { const r = document.getElementById(id).getBoundingClientRect(); return r.width > 0 && r.right <= innerWidth + 1 && r.left >= -1; }),
            hScroll: document.documentElement.scrollWidth > innerWidth + 1,
        })""")
        log["info"] = info
        page.screenshot(path=str(SHOTS / f"{tag}.png"), full_page=tag != "phone_landscape")
        if info["hScroll"]:
            problems.append(f"{tag}: page scrolls sideways")
        if not info["keysVisible"]:
            problems.append(f"{tag}: an on-screen key is off screen")
        ctx.close()

    # --- play both episodes on a phone-sized touch screen and on desktop keys --
    ctx = browser.new_context(viewport={"width": 1280, "height": 800})
    page = ctx.new_page()
    log = watch(page, "gameplay")
    page.goto(URL, wait_until="networkidle")
    page.wait_for_timeout(400)
    newest = first_scene(page)
    path2 = press_until(page, newest["scene"])
    ep_now = page.evaluate("window.__ds.EPISODE.number")
    x0, x1, moved = moves(page, newest["scene"])
    page.screenshot(path=str(SHOTS / "gameplay_ep_default.png"))
    log["default_episode"] = {"scenes": path2, "episode": ep_now, "before": x0, "after": x1}
    if ep_now != newest["number"]:
        problems.append(f"default episode is {ep_now}, expected {newest['number']} (newest)")
    if not moved:
        problems.append(f"the first level of the newest episode did not react to the arrows ({x0} -> {x1})")

    # result line carries the URL
    share_val = page.evaluate("window.__dsDone('DOOMSCROLLER | TEST'); document.getElementById('ds-share-text').value")
    log["share_line"] = share_val
    if not share_val.endswith(SHARE_URL):
        problems.append(f"result line has no URL: {share_val!r}")

    # the oldest story still pinned, picked on the corkboard
    page.goto(URL, wait_until="networkidle")
    page.wait_for_timeout(400)
    press_until(page, "board")
    page.wait_for_timeout(500)
    oldest = page.evaluate("(() => { const s = window.__ds.G.scene; return s.list[s.list.length - 1].number; })()")
    for _ in range(40):
        sel = page.evaluate("(() => { const s = window.__ds.G.scene; return s.list[s.sel].number; })()")
        if sel == oldest:
            break
        page.keyboard.press("ArrowRight")
        page.wait_for_timeout(250)
    sel = page.evaluate("(() => { const s = window.__ds.G.scene; return s.list[s.sel].number; })()")
    page.screenshot(path=str(SHOTS / "corkboard.png"))
    if sel != oldest:
        problems.append(f"could not select episode {oldest} on the corkboard")
    old = first_scene(page, oldest)
    path1 = press_until(page, old["scene"])
    ep1 = page.evaluate("window.__ds.EPISODE.number")
    label1 = page.evaluate("document.getElementById('ds-ep').textContent")
    notes1 = page.evaluate("document.querySelector('#ds-notes h2').textContent")
    a, b, moved = moves(page, old["scene"])
    page.screenshot(path=str(SHOTS / "gameplay_oldest.png"))
    want = "EP %03d" % oldest
    log["oldest_on_board"] = {"scenes": path1, "episode": ep1, "label": label1, "notes_shown": notes1, "before": a, "after": b}
    if ep1 != oldest or label1 != want or not notes1.startswith(want):
        problems.append(f"episode {oldest} did not load cleanly: {ep1}, {label1}, notes {notes1}")
    if not moved:
        problems.append(f"the first level of episode {oldest} did not react to the arrows ({a} -> {b})")
    ctx.close()

    # --- the dated list under the screen -------------------------------------
    ctx = browser.new_context(viewport={"width": 1280, "height": 800})
    page = ctx.new_page()
    log = watch(page, "episode_list")
    page.goto(URL, wait_until="networkidle")
    page.wait_for_timeout(500)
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
    page.wait_for_timeout(400)
    after = page.evaluate("({ scene: window.__ds.G.sceneName, ep: window.__ds.EPISODE.number, notes: document.querySelector('#ds-notes h2').textContent })")
    log["play_from_list"] = after
    if str(after["ep"]) != pick or after["scene"] not in ("ident", "coldopen"):
        problems.append(f"Play in the list did not start episode {pick}: {after}")
    ctx.close()

    # --- touch: tap Start on a phone to get past the title --------------------
    ctx = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=3, is_mobile=True, has_touch=True)
    page = ctx.new_page()
    log = watch(page, "touch")
    page.goto(URL, wait_until="networkidle")
    page.wait_for_timeout(400)
    box = page.locator("#ds-a").bounding_box()
    page.touchscreen.tap(box["x"] + box["width"] / 2, box["y"] + box["height"] / 2)
    page.wait_for_timeout(500)
    log["after_tap_scene"] = page.evaluate("window.__ds.G.sceneName")
    if log["after_tap_scene"] == "title":
        problems.append("tapping A on a phone did not leave the title screen")
    ctx.close()

    # --- share-preview image: the title screen, scaled up without blur --------
    ctx = browser.new_context(viewport={"width": 1280, "height": 800})
    ctx.add_init_script("window.__DS_MANUAL = true;")
    page = ctx.new_page()
    page.goto(URL, wait_until="networkidle")
    page.evaluate("window.__ds.advance(0.35)")
    data = page.evaluate("document.getElementById('ds-screen').toDataURL('image/png')")
    import base64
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
