"""Shared Playwright harness for Doomscroller engine tests (manual clock)."""
import functools
import http.server
import threading

from playwright.sync_api import sync_playwright


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def serve(root, port):
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", port), functools.partial(Quiet, directory=str(root)))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv


class Game:
    def __init__(self, pw, url, viewport=None, ratings=None, manual=True):
        self.browser = pw.chromium.launch(executable_path="/usr/bin/google-chrome", headless=True)
        self.ctx = self.browser.new_context(viewport=viewport or {"width": 1100, "height": 900})
        self.page = self.ctx.new_page()
        self.errors = []
        self.page.on("pageerror", lambda e: self.errors.append("pageerror: " + str(e)))
        self.page.on("console", lambda m: m.type in ("error", "warning") and self.errors.append(m.type + ": " + m.text))
        self.posts = []
        if ratings is not None:
            import json

            def handle(route, request):
                if request.method == "POST":
                    self.posts.append(request.post_data)
                    body = json.loads(request.post_data or "{}")
                    k = str(body.get("ep"))
                    cur = ratings.get(k, {"sum": 0, "n": 0})
                    ratings[k] = {"sum": cur["sum"] + int(body.get("stars", 0)), "n": cur["n"] + 1}
                    route.fulfill(status=200, content_type="application/json", body=json.dumps(ratings[k]),
                                  headers={"Access-Control-Allow-Origin": "*"})
                elif request.method == "OPTIONS":
                    route.fulfill(status=204, headers={"Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
                                                       "Access-Control-Allow-Headers": "Content-Type"})
                else:
                    route.fulfill(status=200, content_type="application/json", body=json.dumps(ratings),
                                  headers={"Access-Control-Allow-Origin": "*"})
            self.page.route("https://api.nomadjackalope.io/**", handle)
        else:
            self.page.route("https://api.nomadjackalope.io/**", lambda r: r.abort())
        if manual:
            self.page.add_init_script("window.__DS_MANUAL = true;")
        self.page.goto(url, wait_until="load")
        self.page.wait_for_timeout(300)

    def js(self, code, arg=None):
        return self.page.evaluate(code, arg)

    def scene(self):
        return self.js("() => window.__ds.G.sceneName")

    def adv(self, sec):
        self.js("(s) => window.__ds.advance(s)", sec)

    def tap_key(self, k, settle=0.05):
        # k is an engine key: 'j' (A), 't' (B), 'l', 'r', 'start'
        self.js("(k) => { const G = window.__ds.G; G.queued[k] = true; }", k)
        self.adv(settle)

    def until(self, name, key="j", tries=200, step=0.4):
        seen = []
        for _ in range(tries):
            s = self.scene()
            if not seen or seen[-1] != s:
                seen.append(s)
            if s == name:
                return seen
            self.tap_key(key, step)
        raise RuntimeError("never reached %s; saw %s; errors %s" % (name, seen, self.errors[:5]))

    def shot(self, path):
        self.js("() => window.__ds.render()")
        self.page.locator("#ds-screen").screenshot(path=str(path))

    def close(self):
        self.browser.close()
