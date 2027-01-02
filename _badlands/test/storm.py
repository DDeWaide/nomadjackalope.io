"""Does a storm get dark, and bright again when it has passed?   python3 _badlands/test/storm.py [query, q=solo]
A storm is called and lived through from beginning to end, and the brightness of the pictures themselves is measured. (On December 26, 2026 Damon asked that "the storm should get darker in the
experience and then brighten as it passes". The sun and the sky had gone dark all along, but the eye that gets used to the dark had taken all of it back: the pictures stayed between 113 and 135 of 255
from the first cloud to the last.) And by night: does the dark cloud keep its shades? A headset's chip has nought for the faintest numbers of a picture kept in half precision; on December 27, 2026 each colour
of the cloud fell to nought by itself there, and the sky lay in patches of grey, navy, purple and black. So this runs with ?flush=1, which does the same on any machine. Also: does its edge ever jump, does it rain, does the creek run, does it hurry off when it is sent away, and does nothing of it stay behind?
Exits non-zero if one of them is wrong."""
import base64, io, pathlib, sys
import numpy as np
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent)); from look import serve
from playwright.sync_api import sync_playwright
from PIL import Image, ImageFilter, ImageStat
SET = r"""() => { let a = 7; Math.random = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  BL.setSize('hare', true); BL.sky.doy = 209; BL.setTime(15); BL.sky.cloud = .35; BL.sky.paused = false; BL.goTo(-2540, -929, -110); BL.flat.yaw = 0; BL.flat.pitch = .10; BL.weather.act = 'fair'; BL.weather.t = 0; BL.weather.len = 1e9; BL.playerStep(0); BL.skyStep(0); BL.settle();
  const S = BL.sky, w = BL.weather, was = {}; window.T = { t: 0, jump: 0, flick: 0, wet: 0, rain: 0, flood: 0 };
  window.live = s => { const d = 1 / 15; for (let e = T.t + s; T.t < e - 1e-6;) { T.t += d; BL.now += d; const L = S.lead, H = S.trail, D = S.deck, X = BL.u.uExpo.value; BL.skyStep(d); w.strike = 1e9; for (const g of BL.steps) g(d); if (D > .02 && S.deck > .02) T.jump = Math.max(T.jump, Math.abs(S.lead - L), Math.abs(S.trail - H)); T.flick = Math.max(T.flick, Math.abs(Math.log(BL.u.uExpo.value / X))); T.rain = Math.max(T.rain, w.rain); T.wet = Math.max(T.wet, w.wet); T.flood = Math.max(T.flood, BL.events.flood); } }; }"""
NIGHT = r"""(el) => { const w = BL.weather; BL.sky.paused = true; let dark = 9; for (let d = 196; d < 226; d++) { BL.sky.doy = d; BL.setTime(21); BL.skyStep(0); const p = Math.min(BL.sky.phase, 1 - BL.sky.phase); if (p < dark) { dark = p; w.moonless = d; } } BL.sky.doy = w.moonless; for (let h = 18; h < 24; h += .05) { BL.setTime(h); BL.skyStep(0); if (BL.sky.sunEl < el) break; } w.hold = [30, -40]; w.act = 'storm'; w.t = 0; w.len = 1e9; for (let i = 0; i < 12; i++) live(1); BL.flat.pitch = .75; BL.playerStep(0); w.drops.visible = w.splash.visible = false; w.fire.visible = false; w.bolt = null; BL.sky.flash = 0; BL.u.uFlash.value = 0; BL.skyStep(0); BL.settle(); const on = [BL.u.uRain.value]; BL.u.uRain.value = 0; w.drops.visible = false; BL.tick(1e-5); return document.getElementById('c').toDataURL('image/png'); }"""
def patches(url):
    """how much of the sky lies on an edge where one colour falls by a third and another stays, in thousandths, and how bright the sky is"""
    a = np.asarray(Image.open(io.BytesIO(base64.b64decode(url.split(',')[1]))).convert('RGB').filter(ImageFilter.BoxBlur(1))).astype(np.float32)[:150]; e = 0
    for p, q in ((a[:, 4:], a[:, :-4]), (a[4:], a[:-4])): r = 2 * np.abs(p - q) / (p + q + 2); e += ((r.max(2) > .30) & (r.min(2) < .09)).sum()
    return 1000 * e / a.shape[0] / a.shape[1], a.mean()
SEE = "(yaw => { BL.me.yaw = yaw * Math.PI / 180; BL.playerStep(0); BL.settle(); BL.tick(1e-4); BL.tick(1e-4); return document.getElementById('c').toDataURL('image/jpeg', .9); })"
def main():
    q = sys.argv[1] if len(sys.argv) > 1 else 'q=solo'; s = serve(); fail = 0
    def say(ok, *a): nonlocal fail; fail += not ok; print('ok  ' if ok else 'FAIL', *a, flush=True)
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox', '--mute-audio', '--disable-gpu-watchdog', '--disable-gpu-process-crash-limit']); pg = b.new_page(viewport={'width': 360, 'height': 240}); pg.set_default_timeout(900000); pg.on('pageerror', lambda e: say(False, 'page error', str(e)[:300]))
        pg.goto(f'http://127.0.0.1:{s.server_address[1]}/badlands/?hold=1&shots=1&fresh=1&fix=1&flush=1&{q}'); pg.wait_for_function('window.BL && (BL.ready || BL.dead)'); dead = pg.evaluate('BL.dead || ""'); assert not dead, dead; pg.evaluate(SET)
        bright = lambda: [round(ImageStat.Stat(Image.open(io.BytesIO(base64.b64decode(pg.evaluate(f'{SEE}({y})').split(',')[1]))).convert('L')).mean[0]) for y in (60, -110)]
        now = lambda: pg.evaluate("[BL.weather.act, +T.t.toFixed(0), +BL.sky.sunEl.toFixed(0), +BL.sky.deck.toFixed(2)]")
        pg.evaluate('live(4)'); fair = bright(); print('    fair:', now(), fair); pg.evaluate("BL.callStorm(); live(41)"); print('    it stands in the west:', now(), bright()); pg.evaluate("live(1); BL.weather.len = 170; live(85)"); dark = bright(); print('    in the middle of it:', now(), dark); mid = pg.evaluate('({ rain: T.rain, flood: T.flood })'); pg.evaluate("live(86)"); edge = bright(); print('    its hind edge:', now(), edge); pg.evaluate("live(99)"); late = bright(); print('    it has passed:', now(), late)
        say(sum(dark) < .56 * sum(fair), f'the middle of it is dark: {dark} after {fair}'); say(sum(late) > 1.7 * sum(dark) and sum(late) > .85 * sum(fair), f'and it is bright again when it has passed: {late}')
        t = pg.evaluate('T'); say(mid['rain'] > .8, f"it rains: {mid['rain']:.2f}"); say(t['flood'] > .9, f"the creek runs: {t['flood']:.2f}"); say(t['jump'] < .4, f"its edges never jump: {t['jump']:.2f} km in a fifteenth of a second at most"); say(t['flick'] < .07, f"the light never jumps: {100 * t['flick']:.1f} % in a fifteenth of a second at most")
        pg.evaluate("live(330)"); r = pg.evaluate("[BL.sky.deck, BL.weather.rain, BL.weather.wet, BL.sky.gloom, BL.sky.glow, BL.events.flood, BL.lid(0)]"); say(max(r[:2] + r[3:5] + r[6:]) < .02 and r[5] < .2, 'nothing of it stays behind:', [round(v, 2) for v in r])
        pg.evaluate("BL.weather.act = 'fair'; BL.callStorm(); live(80)"); a = pg.evaluate('BL.lid(0)'); pg.evaluate("BL.inp.hit.storm = true; live(1 / 15); BL.inp.hit.storm = false; live(34)"); c = pg.evaluate('BL.lid(0)'); say(a > .9 and c < .05, f'sent away, it is gone after half a minute: {a:.2f}, then {c:.2f}'); w = [patches(pg.evaluate(f'({NIGHT})({h})')) for h in (-7, -11, -25)]; say(max(k[0] for k in w) < 1 and max(k[1] for k in w) < 70, 'after sunset the cloud is dark and keeps its shades:', '; '.join(f'{k[0]:.2f} thousandths of it on an edge of colour, {k[1]:.0f} of 255 bright' for k in w)); f = pg.evaluate('BL.faults.slice(0, 3)'); say(not f, 'no faults', f); b.close()
    s.shutdown(); sys.exit(1 if fail else 0)
if __name__ == '__main__': main()
