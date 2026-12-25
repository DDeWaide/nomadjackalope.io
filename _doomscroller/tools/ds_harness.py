"""Shared Playwright harness for the Doomscroller tests: serves a build and drives the game with its manual clock."""
import functools
import http.server
import json
import pathlib
import threading

CHROME = "/usr/bin/google-chrome"
GL = ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"]        # the CRT shader without a graphics card
QUIET = ("ERR_TUNNEL_CONNECTION_FAILED", "net::ERR_FAILED", "fonts.g", "GPU stall due to ReadPixels", "Automatic fallback to software WebGL", "willReadFrequently")


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def serve(root, port=0):
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", port), functools.partial(Quiet, directory=str(root)))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv


class Game:
    """plain=True leaves the CRT shader out (about three times faster); ratings={} fakes the ratings service."""

    def __init__(self, pw, url, viewport=None, ratings=None, manual=True, plain=True, dpr=1):
        self.browser = pw.chromium.launch(executable_path=CHROME, headless=True, args=GL)
        self.ctx = self.browser.new_context(viewport=viewport or {"width": 1100, "height": 900}, device_scale_factor=dpr)
        self.page = self.ctx.new_page()
        self.errors, self.posts = [], []
        self.page.on("pageerror", lambda e: self.errors.append("pageerror: " + str(e) + " " + str(getattr(e, "stack", ""))[:300]))
        self.page.on("console", lambda m: m.type in ("error", "warning") and self.errors.append(m.type + ": " + m.text))
        self.page.route("https://fonts.g*/**", lambda r: r.abort())
        self.page.route("https://api.nomadjackalope.io/**", self._ratings(ratings) if ratings is not None else (lambda r: r.abort()))
        if manual:
            self.page.add_init_script("window.__DS_MANUAL = true;")
        self.page.goto(url + ("?plain" if plain else ""), wait_until="load")
        self.page.wait_for_function("() => window.__ds || !window.__DS_MANUAL", timeout=20000)
        self.page.wait_for_timeout(200)

    def _ratings(self, ratings):
        def handle(route, request):
            hdr = {"Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type"}
            if request.method == "OPTIONS":
                route.fulfill(status=204, headers=hdr)
            elif request.method == "POST":
                self.posts.append(request.post_data)
                body = json.loads(request.post_data or "{}")
                k = str(body.get("ep"))
                cur = ratings.get(k, {"sum": 0, "n": 0})
                ratings[k] = {"sum": cur["sum"] + int(body.get("stars", 0)), "n": cur["n"] + 1}
                route.fulfill(status=200, content_type="application/json", body=json.dumps(ratings[k]), headers=hdr)
            else:
                route.fulfill(status=200, content_type="application/json", body=json.dumps(ratings), headers=hdr)
        return handle

    def bots(self):
        for f in ("ds_bots.js", "bots_modes_a.js", "bots_modes_b.js", "bots_modes_c.js"):
            p = pathlib.Path(__file__).parent / f
            if p.exists():
                self.page.add_script_tag(content=p.read_text(encoding="utf-8"))

    def real_errors(self):
        return [e for e in self.errors if not any(s in e for s in QUIET)]

    def js(self, code, arg=None):
        return self.page.evaluate(code, arg)

    def scene(self):
        return self.js("() => window.__ds.G.sceneName")

    def adv(self, sec):
        self.js("(s) => window.__ds.advance(s)", sec)

    def loaded(self, tries=200):
        """Pictures arrive in real time while the game's clock stands still: wait until nothing asked for is missing."""
        for _ in range(tries):
            if self.js("() => { const A = window.__ds.Assets; return Object.keys(A.asked).every((n) => !A.asked[n] || A.got[n] || A.bad[n]); }"):
                return True
            self.page.wait_for_timeout(50)
        return False

    def tap_key(self, k, settle=0.05):
        # k is an engine key: 'j' (A), 't' (B), 'l', 'r', 'start'
        self.js("(k) => { window.__ds.G.queued[k] = true; }", k)
        self.adv(settle)

    def until(self, name, key="j", tries=260, step=0.4):
        seen = []
        for _ in range(tries):
            s = self.scene()
            if not seen or seen[-1] != s:
                seen.append(s)
                self.loaded()
            if s == name:
                return seen
            self.tap_key(key, step)
        raise RuntimeError("never reached %s; saw %s; errors %s" % (name, seen, self.errors[:5]))

    def shot(self, path):
        self.js("() => window.__ds.render()")
        self.page.locator("#ds-screen").screenshot(path=str(path))

    def close(self):
        self.browser.close()
