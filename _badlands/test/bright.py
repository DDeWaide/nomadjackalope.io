"""Is the brightest thing white, and does a fence stand on the ground?   python3 _badlands/test/bright.py [query, q=solo]
A headset's chip reckons colours in short numbers that end at 65,504, and the film squares them: from December 30, 2026 the heart of a low sun was black on the Quest ("the sun is black again", Damon), and no picture drawn
on a computer showed it. ?flush=1 makes the short numbers short here too. So the sun and the moon are looked at from six in the morning until night, and no point near their middle may be darker than the sky around.
And the fence by each old homestead: 17 posts over 50 metres, each must stand on the ground at its own foot, as the shader places it (read back from a picture of the fence alone would need its colours; the
numbers it is given are taken instead, and the same sum is done with the page's own ground)."""
import base64, io, sys
import numpy as np
from PIL import Image
from look import serve
from playwright.sync_api import sync_playwright
SEE = r"""([h, doy, who]) => { const S = BL.sky; S.paused = true; S.doy = doy; BL.setTime(h); BL.skyStep(0); const d = who ? S.moon : S.sun; if (d.y < .02) return null; BL.me.yaw = Math.atan2(-d.x, -d.z); BL.flat.yaw = 0; BL.flat.pitch = Math.asin(d.y); BL.playerStep(0); BL.settle(); BL.tick(1e-4); BL.tick(1e-4); return [S.sunEl, Math.asin(d.y) * 57.3, document.getElementById('c').toDataURL('image/png')]; }"""
FENCE = r"""() => { const W = BL.world, out = []; let g = null; BL.scene.traverse(m => { if (m.geometry && m.geometry.attributes.aG) g = m; }); if (!g) return null; const G = g.geometry.attributes.aG, T = g.geometry.attributes.aT, P = g.geometry.attributes.position, posts = new Map(); for (let k = 0; k < P.count; k++) { const a = G.getX(k) + ',' + G.getY(k); if (G.getX(k) === G.getZ(k) && G.getY(k) === G.getW(k)) { const q = posts.get(a) || { x: G.getX(k), z: G.getY(k), lo: 9, off: 0 }; q.lo = Math.min(q.lo, P.getY(k)); q.off = Math.max(q.off, Math.hypot(P.getX(k) - q.x, P.getZ(k) - q.z)); posts.set(a, q); } }
  let wires = 0, wrong = 0; for (let k = 0; k < P.count; k++) if (G.getX(k) !== G.getZ(k)) { wires++; const t = T.getX(k), x = G.getX(k) + (G.getZ(k) - G.getX(k)) * t, z = G.getY(k) + (G.getW(k) - G.getY(k)) * t; if (Math.hypot(x - P.getX(k), z - P.getZ(k)) > .8 || P.getY(k) < -.05) wrong++; }
  const far = BL.places.houses.map(h => { let m = 0; const a = (h.r || 0) * 6.2831853, c = Math.cos(a), s = Math.sin(a); for (const q of posts.values()) m = Math.max(m, Math.abs(W.ground(h.x + c * q.x + s * q.z, h.z + c * q.z - s * q.x, 1) - W.ground(h.x, h.z, 1))); return +m.toFixed(1); }); const v = g.material.vertexShader; return { posts: posts.size, sunk: Math.max(...[...posts.values()].map(q => q.lo)), lean: Math.max(...[...posts.values()].map(q => q.off)), wires, wrong, far, own: v.includes('mix(standAt((aI.xy + turned(vec3(aG.x') && !v.includes('standAt(aI.xy + turned(vec3(aF.x') }; }"""
def main():
    q = sys.argv[1] if len(sys.argv) > 1 else 'q=solo'; bad = []; s = serve()
    def want(ok, what): print(('ok    ' if ok else 'WRONG ') + what, flush=True); bad.append(what) if not ok else None
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox', '--mute-audio']); pg = b.new_page(viewport={'width': 320, 'height': 320}); pg.set_default_timeout(400000)
        pg.goto(f'http://127.0.0.1:{s.server_address[1]}/badlands/?hold=1&shots=1&fresh=1&fix=1&novisit=1&flush=1&{q}'); pg.wait_for_function('window.BL && (BL.ready || BL.dead)'); f = pg.evaluate(FENCE)
        want(bool(f) and f['posts'] == 17 and f['sunk'] < -.2 and f['lean'] < .8 and f['own'] and not f['wrong'], f'each of the posts asks for the ground at its own foot: {f}')
        pg.evaluate("BL.setSize('giant', true); BL.weather.act = 'fair'; BL.weather.len = 1e9; BL.sky.cloud = 0; BL.cam.fov = 12; BL.cam.updateProjectionMatrix(); BL.goTo(-2251, -19)"); n = 0
        for doy in (20, 207):
            for who, hours in ((0, (5.2, 6.2, 7.5, 9, 12.5, 16, 18, 19.55, 20.2)), (1, (21, 23, 1, 4))):
                for h in hours:
                    r = pg.evaluate(SEE, [h, doy, who])
                    if not r: continue
                    a = np.asarray(Image.open(io.BytesIO(base64.b64decode(r[2].split(',')[1]))).convert('L')).astype(float); m = len(a) // 2; heart = a[m - 12:m + 13, m - 12:m + 13]; n += 1
                    if who: want(heart.max() > np.median(a) + 4 and heart.min() > .5 * np.median(a) - 3, f'day {doy}, {h:g} h: the moon at {r[1]:.0f} degrees, {heart.min():.0f} to {heart.max():.0f}, the sky {np.median(a):.0f}')
                    else: want(heart.min() > np.median(a) - 2 and heart[8:17, 8:17].min() > 235, f'day {doy}, {h:g} h: the sun at {r[1]:.0f} degrees, its heart {heart[8:17, 8:17].min():.0f} of 255, the sky {np.median(a):.0f}')
        want(n > 11, f'{n} looks at the sun and the moon'); b.close()
    s.shutdown(); print('PASS' if not bad else 'FAIL: ' + '; '.join(bad)); sys.exit(bool(bad))
if __name__ == '__main__': main()
