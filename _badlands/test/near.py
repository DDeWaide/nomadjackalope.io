"""Does anything fly into the player's eyes?   python3 _badlands/test/near.py [q=solo]
Runs through the July grass for four minutes at a walk, a run and a leap, without drawing, and measures how near a grasshopper or a butterfly comes to the eyes. The Christmas build: 2 cm, and some
800 pictures with one nearer than 45 cm; in a headset that is a thing before the face. Exits non-zero if one comes nearer than 40 cm."""
import json, sys; from look import serve; from playwright.sync_api import sync_playwright
q = sys.argv[1] if len(sys.argv) > 1 else 'q=solo'; s = serve(); bad = 0
JS = """v => { const m = BL.me, S = BL.small, E = BL.eye, PS = BL.playerStep, STEP = BL.steps.find(f => /small\\.hopAt/.test(String(f))), dt = 1 / 60, o = { hopper: 9, butterfly: 9, near: 0, hoppers: 0 }, was = S.hops.map(() => 0); BL.weather.act = 'fair'; BL.sky.paused = true; BL.goTo(-2540, -929, 40); let x = m.x, z = m.z, a = .7;
 for (let i = 0; i < 60 * 240; i++) { a += (.35 * Math.sin(i * .011) + .25 * Math.sin(i * .0037)) * dt; const vx = -Math.sin(a) * v, vz = -Math.cos(a) * v; if (Math.hypot(x + 2540, z + 929) > 260) { x = -2540; z = -929; } x += vx * dt; z += vz * dt; m.x = x; m.z = z; m.yaw = a; m.vx = m.vz = 0; PS(0); m.vx = vx; m.vz = vz; m.speed = v; BL.now += dt; STEP(dt);
  S.hops.forEach((h, k) => { if (h.on && !was[k]) o.hoppers++; was[k] = h.on; if (h.on) { const D = Math.hypot(h.x - E.x, h.y - E.y, h.z - E.z); o.hopper = Math.min(o.hopper, D); if (D < .45) o.near++; } }); for (const b of S.flies) if (b.on) o.butterfly = Math.min(o.butterfly, Math.hypot(b.x - E.x, b.y - E.y, b.z - E.z)); } return o; }"""
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox', '--mute-audio']); pg = b.new_page(viewport={'width': 320, 'height': 200}); pg.set_default_timeout(600000)
    pg.goto(f'http://127.0.0.1:{s.server_address[1]}/badlands/?hold=1&fresh=1&fix=1&t=16&day=209&{q}'); pg.wait_for_function('window.BL && (BL.ready || BL.dead)')
    for v in (2.5, 6, 11):
        o = pg.evaluate(JS, v); no = min(o['hopper'], o['butterfly']) < .4; bad += no; print(('BAD  ' if no else 'ok   ') + f"{v} m/s: {o['hoppers']} grasshoppers, the nearest at {o['hopper']:.2f} m ({o['near']} pictures under .45); the nearest butterfly at {o['butterfly']:.2f} m", flush=True)
    b.close()
print('FAILED' if bad else 'PASS'); sys.exit(1 if bad else 0)
