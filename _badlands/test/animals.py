"""Do the animals behave?   python3 _badlands/test/animals.py [query, q=solo]
1. Somebody walks up to every herd while half of it lies down, and to towns and coyotes. Nobody may travel lying, sitting or on its hind legs. (On Christmas morning 2026 Damon saw a
   bighorn "with tiny legs running around": the one that leads a herd was never told to get up, and ran lying down.)
2. The ground's heights are read back from the graphics chip and put into the triangles it draws. W.drawn, on which the animals stand, has to say the same.
3. Nine herds graze, walk to another place and run away. Nobody may stand in another. (On December 26, 2026 Damon saw bison "stuck inside each other" in the headset: a herd walked in one file with
   2.1 m from one to the next, and a bison is 3.2 m long. While they walked, some touched in 83 of 100 looks, up to 18 pairs at once. Until January 2, 2027 this test moved the hare and not the eye, so it judged herds from a kilometre off, where they are
   kept apart more coarsely: BL.playerStep(0) after every BL.goTo.)
4. Every animal is one piece. (The bison's tail hung in the air a hand's breadth behind it, the pronghorn's ears an inch off its head.)
5. Paws stand on the ground: a coyote that howls, lies or crouches, a hare that sits, and everybody who just stands. (On December 27, 2026 Damon saw howling coyotes whose front paws were up in the air.)
Exits non-zero if one of them is wrong."""
import json, pathlib, sys
import numpy as np
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent)); from look import serve
from playwright.sync_api import sync_playwright
WALK = r"""async () => { const L = BL.life, bad = {}, D = .05; BL.setTime(13); BL.setSize('hare', true); let t = 0, moved = 0;
  const tick = () => { BL.now += D; t += D; for (const f of BL.steps) f(D); for (const a of BL.beasts.all) { if (a.self || a.kind === 'visitor' || a.d > 300 || !(a.v > .35)) continue; moved++; for (const [n, v, lim] of [['lying', a.lie, .2], ['sitting', a.sit, .35], ['upright', a.rear, .35]]) if (v > lim) { const b = bad[a.kind + ' ' + n] = bad[a.kind + ' ' + n] || { steps: 0, worst: 0 }; b.steps++; b.worst = Math.max(b.worst, +v.toFixed(2)); } } };
  for (const h of L.herds.filter(h => h.m.length > 2).slice(0, 14)) { BL.goTo(h.x + 30, h.z + 12, 0); BL.playerStep(0); for (let i = 0; i < 20; i++) tick(); h.m.forEach((b, i) => { if (b.role !== 'calf' && i % 2 === 0) { b.v = 0; b.act = 'rest'; b.at = 60; b.lieTo = 1; b.lie = 1; } }); for (let i = 0; i < 30; i++) tick(); BL.goTo(h.x + 2, h.z + 2, 0); BL.playerStep(0); for (let i = 0; i < 20; i++) tick(); if (h.mode !== 'walk') h.flee(); for (let i = 0; i < 260; i++) tick(); }
  for (const p of L.packs.slice(0, 3)) { BL.goTo(p.t.x + 20, p.t.z, 0); BL.playerStep(0); for (let i = 0; i < 600; i++) tick(); } for (const c of L.dogs.slice(0, 8)) { BL.goTo(c.b.x + 14, c.b.z, 0); BL.playerStep(0); for (let i = 0; i < 500; i++) tick(); }
  return { minutes: +(t / 60).toFixed(1), moved, bad, faults: BL.faults.slice(0, 3) }; }"""
GROUND = r"""async () => { const W = BL.world, S = BL.sheets, gl = BL.gl, T = BL.tier, n = T.sheet, out = {}, F = async k => { for (let i = 0; i < k; i++) { BL.tick(1 / 60); await new Promise(r => setTimeout(r, 0)); } }, ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }; BL.setSize('person', true);
  for (const h of BL.life.herds.filter(h => h.kind === 'ram')) { BL.goTo(h.x, h.z, 0); BL.playerStep(0); await F(3); BL.settle(); await F(2); const E = BL.eye;
    const Q = S.W.map((_, k) => { const l = S.lv[k], fb = gl.createFramebuffer(), old = gl.getParameter(gl.FRAMEBUFFER_BINDING), d = new Float32Array(n * n); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, S.H.gl, 0, l.lay); gl.readPixels(0, 0, n, n, gl.RED, gl.FLOAT, d); gl.bindFramebuffer(gl.FRAMEBUFFER, old); gl.deleteFramebuffer(fb); return { d, x: l.x, z: l.z, w: l.w }; });
    const sh = (k, x, z) => { const q = Q[k], u = ((x - q.x) / q.w + .5) * n - .5, v = ((z - q.z) / q.w + .5) * n - .5, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, g = (i, j) => q.d[Math.min(n - 1, Math.max(0, j)) * n + Math.min(n - 1, Math.max(0, i))]; return (g(i, j) * (1 - a) + g(i + 1, j) * a) * (1 - b) + (g(i, j + 1) * (1 - a) + g(i + 1, j + 1) * a) * b; }, reach = S.R;
    const at = (x, z) => { const d = Math.hypot(x - E.x, z - E.z), k = Math.min(S.W.length - 1, reach.findIndex(r => d < r)), r = reach[k], t = ss(r * .84, r, d); let a = sh(k, x, z); if (t > 0 && k < S.W.length - 1) a = a * (1 - t) + sh(k + 1, x, z) * t; return a; }, H = T.n / 2;
    for (let i = 0; i < 3000; i++) { const a = Math.random() * 6.283, d = 8 + Math.random() * 84, x = E.x + Math.cos(a) * d, z = E.z + Math.sin(a) * d; let L = 0, c = T.cell; for (; L < T.levels - 1; L++, c *= 2) { const s2 = 2 * c, q = Math.max(Math.abs(x - Math.round(E.x / s2) * s2), Math.abs(z - Math.round(E.z / s2) * s2)); if (q < H * .70 * c) break; if (q < H * .94 * c) { L = -1; break; } } if (L < 0 || c < .5) continue;     /* where a ring slides over to the next one it is not compared */
      const gx = x / c, gz = z / c, I = Math.floor(gx), J = Math.floor(gz), u = gx - I, v = gz - J, h = (i, j) => at(i * c, j * c), y = (I + J) & 1 ? (u + v < 1 ? h(I, J) + (h(I + 1, J) - h(I, J)) * u + (h(I, J + 1) - h(I, J)) * v : h(I + 1, J + 1) + (h(I, J + 1) - h(I + 1, J + 1)) * (1 - u) + (h(I + 1, J) - h(I + 1, J + 1)) * (1 - v)) : v > u ? h(I, J) + (h(I, J + 1) - h(I, J)) * v + (h(I + 1, J + 1) - h(I, J + 1)) * u : h(I, J) + (h(I + 1, J) - h(I, J)) * u + (h(I + 1, J + 1) - h(I + 1, J)) * v;
      const r = out[c] = out[c] || { n: 0, off: 0, true_: 0 }; r.n++; r.off += Math.abs(W.drawn(x, z) - y); r.true_ += Math.abs(W.ground(x, z, 1) - y); } }
  return Object.entries(out).map(([c, r]) => [+c, r.n, +(r.off / r.n).toFixed(3), +(r.true_ / r.n).toFixed(3)]); }"""
HERD = r"""async () => { const L = BL.life, D = .05, out = {}; BL.setTime(10); BL.setSize('hare', true); BL.weather.act = 'fair'; BL.weather.len = 1e9;
  /* each animal as a row of upright pillars from nose to rump, as wide as its own skin */
  const body = {}; for (const k in BL.beasts.kinds) { const K = BL.beasts.kinds[k], a = K.lod[0].g.attributes.aP, n = a.count; let f = 0, b = 0, r = 0; for (let i = 0; i < n; i++) { f = Math.max(f, -a.getZ(i)); b = Math.max(b, a.getZ(i)); if (a.getY(i) > .35) r = Math.max(r, Math.abs(a.getX(i))); } f *= K.scale; b *= K.scale; r *= K.scale; const m = Math.max(2, Math.ceil((f + b - 2 * r) / (1.2 * r)) + 1); body[k] = { r, z: [...Array(m)].map((_, i) => -f + r + (f + b - 2 * r) * i / (m - 1)), l: Math.max(f, b) }; }
  const deep = (p, q) => { const A = body[p.kind], B = body[q.kind], s1 = p.size, s2 = q.size, dx = q.x - p.x, dz = q.z - p.z; if (Math.hypot(dx, dz) > A.l * s1 + B.l * s2) return 0; let w = 0; for (const u of A.z) { const x = p.x + Math.sin(p.yaw) * u * s1, z = p.z + Math.cos(p.yaw) * u * s1; for (const v of B.z) { const d = A.r * s1 + B.r * s2 - Math.hypot(q.x + Math.sin(q.yaw) * v * s2 - x, q.z + Math.cos(q.yaw) * v * s2 - z); if (d > w) w = d; } } return w; };
  const run = (h, secs, tag) => { const o = out[tag] = out[tag] || { looks: 0, touching: 0, worst: 0, pairs: 0 }; let k = 0; for (let t = 0; t < secs; t += D) { BL.now += D; for (const f of BL.steps) f(D); if (++k % 5) continue; o.looks++; let hit = 0; for (let i = 0; i < h.m.length; i++) for (let j = i + 1; j < h.m.length; j++) { const a = h.m[i], b = h.m[j]; if (a.busy || b.busy) continue; const w = deep(a, b); if (w > .10) hit++; if (w > o.worst) o.worst = w; } if (hit) o.touching++; o.pairs = Math.max(o.pairs, hit); if (tag.includes('walks') && h.mode !== 'walk') break; } };
  for (const h of L.herds.filter(h => h.m.length > 3).slice(0, 9)) { BL.goTo(h.x + 26, h.z + 15, 0); BL.playerStep(0); const K = h.kind; run(h, 12, K + ' settles'); run(h, 70, K + ' grazes'); for (let i = 0; i < 40 && h.mode !== 'walk'; i++) { h.t = -1; for (const f of BL.steps) f(D); } BL.goTo(h.x + 26, h.z + 15, 0); BL.playerStep(0); run(h, 130, K + ' walks'); run(h, 40, K + ' grazes after a walk'); h.flee(); run(h, 32, K + ' runs away'); await new Promise(r => setTimeout(r, 0)); }
  return [Object.entries(out), BL.faults.slice(0, 3)]; }"""
PAWS = r"""async () => { const B = BL.beasts, W = BL.world, D = B.data, out = {}; BL.setTime(17); BL.setSize('person', true); let at = null; for (let i = 0; i < 4000 && !at; i++) { const x = -2400 + (i % 70) * 6, z = -1000 + Math.floor(i / 70) * 6; if (W.steep(x, z, null, 1) < 2.5 && W.steep(x, z, null, 3) < 3) at = [x, z]; }
  /* every point of a paw, moved as the chip moves it; how far its lowest is off the ground under it */
  const paws = a => { const g = a.k.lod[0].g.attributes, s = a.k.scale, r = a.row * 27 * 12; return [12, 16, 20, 24].map(i => { let low = 9; for (let v = 0; v < g.aP.count; v++) { let own = 0; for (let k = 0; k < 4; k++) if (g.aB.getComponent(v, k) === i) own += g.aW.getComponent(v, k); if (own < .6) continue; let x = 0, y = 0, z = 0; const X = g.aP.getX(v) * s, Y = g.aP.getY(v) * s, Z = g.aP.getZ(v) * s; for (let k = 0; k < 4; k++) { const w = g.aW.getComponent(v, k); if (!w) continue; const o = r + g.aB.getComponent(v, k) * 12; x += w * (D[o] * X + D[o + 1] * Y + D[o + 2] * Z + D[o + 3]); y += w * (D[o + 4] * X + D[o + 5] * Y + D[o + 6] * Z + D[o + 7]); z += w * (D[o + 8] * X + D[o + 9] * Y + D[o + 10] * Z + D[o + 11]); } low = Math.min(low, y - W.drawn(x + BL.org.x, z + BL.org.z)); } return +low.toFixed(3); }); };
  for (const [kind, way, o] of [['coyote', 'howls', { sit: 1, nod: -.14, tilt: .3 }], ['coyote', 'lies', { lie: 1 }], ['coyote', 'crouches', { crouch: 1 }], ['hare', 'sits', { sit: 1 }], ...Object.keys(B.kinds).filter(k => !['visitor', 'pdogup'].includes(k)).map(k => [k, 'stands', {}])]) { /* nobody of that kind about: one is made. Until January 2, 2027 such a kind was stepped over, and a hare's front paws hung in the air */ let a = B.all.find(q => q.kind === kind && !q.self); if (!a) { a = new B.all[0].constructor(kind, at[0], at[1], {}); B.all.push(a); } const was = Object.assign({}, a); BL.goTo(at[0] + 3, at[1] + 2, 0); Object.assign(a, { x: at[0], z: at[1], show: 1, v: 0, gait: 0, up: 0, down: 0, leap: null, rear: 0, rearTo: 0, sit: 0, sitTo: 0, lie: 0, lieTo: 0, crouch: 0, nod: 0, nodTo: 0, turn: 0, turnTo: 0, yaw: 1 }); BL.tick(1e-4); BL.tick(1e-4); if (!(a.row >= 0)) { out[kind + ' ' + way] = 'not drawn'; Object.assign(a, was); continue; }
    Object.assign(a, { x: at[0], z: at[1], sit: 0, lie: 0, crouch: 0, nod: 0, tilt: 0 }, o, { sitTo: o.sit || 0, lieTo: o.lie || 0, nodTo: o.nod || 0 }); B.pose(a, 0, true); B.pose(a, 0, true); out[kind + ' ' + way] = { paws: paws(a), high: +(a.k.high * a.size).toFixed(2) }; const row = a.row; Object.assign(a, was); a.row = row; }
  return out; }"""
def far(P, A, B, C):
    """from each of the points P to the nearest of the triangles A B C. From point to point would not do: on a plain body the triangles are wider than an ear"""
    ab, ac, d = B - A, C - A, P[:, None] - A[None]; n = np.cross(ab, ac); l = np.linalg.norm(n, axis=1) + 1e-12; up = np.abs((d * n).sum(2)) / l; q = [np.cross(b - a, P[:, None] - a[None]) for a, b in ((A, B), (B, C), (C, A))]; best = np.where(np.all([(x * n).sum(2) >= 0 for x in q], 0), up, 9e9)
    for a, b in ((A, B), (B, C), (C, A)): e = b - a; r = P[:, None] - a[None]; t = np.clip((r * e).sum(2) / ((e * e).sum(1) + 1e-12), 0, 1); best = np.minimum(best, np.linalg.norm(r - t[..., None] * e, axis=2))
    return best.min(1)
def whole():
    """what of an animal hangs in the air: its bone, how many points, how far from the rest"""
    d = pathlib.Path(__file__).resolve().parents[2] / 'badlands' / 'data'; J = json.loads((d / 'beasts.json').read_text()); B = (d / 'beasts.bin').read_bytes(); bad = []
    for k, q in J['kinds'].items():
        for l in q['lod'][:2]:
            n = l['n']; a = np.frombuffer(B, 'u1', n * 32, l['at']).reshape(n, 32); P = np.round(a[:, :8].copy().view('<i2').reshape(n, 4)[:, :3] * (q['scale'] / 32767), 5); u, at = np.unique(P, axis=0, return_inverse=True); at = at.reshape(-1); f = at[np.frombuffer(B, '<u2', l['m'], l['idx']).reshape(-1, 3).astype(int)]; lab = np.arange(len(u))
            while True:
                m = lab[f].min(1); new = lab.copy(); [np.minimum.at(new, f[:, c], m) for c in range(3)]; new = new[new]
                if (new == lab).all(): break
                lab = new
            big = np.bincount(lab).argmax()
            for i in np.unique(lab):
                S = u[lab == i]
                if i == big or len(S) < 8: continue
                T = f[lab[f[:, 0]] != i]; gap = far(S, *(u[T[:, c]] for c in range(3))).min(); bone = J['bones'][np.bincount(a[np.isin(at, np.where(lab == i)[0]), 16]).argmax()]
                if gap > .015 * q['high']: bad.append(f'{k}: {bone}, {len(S)} points, {gap * 100:.1f} cm off')
    return bad
def main():
    q = sys.argv[1] if len(sys.argv) > 1 else 'q=solo'; s = serve(); fail = 0
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox', '--mute-audio']); pg = b.new_page(viewport={'width': 480, 'height': 270}); pg.set_default_timeout(560000); pg.on('pageerror', lambda e: print('PAGE ERROR', str(e)[:400]))
        pg.goto(f'http://127.0.0.1:{s.server_address[1]}/badlands/?hold=1&shots=1&fresh=1&fix=1&{q}'); pg.wait_for_function('window.BL && (BL.ready || BL.dead)'); dead = pg.evaluate('BL.dead || ""'); assert not dead, dead
        for c, n, off, was in pg.evaluate(GROUND): ok = off < .05; fail += not ok; print(f"{'ok  ' if ok else 'FAIL'} triangles {c} m wide, {n} spots: an animal's ground is {off} m off the drawn one (the true ground {was} m)")
        r = pg.evaluate(WALK); ok = not r['bad'] and not r['faults'] and r['moved'] > 1000; fail += not ok; print('ok  ' if ok else 'FAIL', 'nobody travels lying, sitting or upright:', json.dumps(r))
        r, faults = pg.evaluate(HERD); fail += bool(faults)
        for tag, o in r: ok = o['touching'] <= .003 * o['looks'] and o['worst'] < .25; fail += not ok; print('ok  ' if ok else 'FAIL', f"{tag}: in {o['looks']} looks animals stood in each other in {o['touching']}, {o['worst']:.2f} m deep, up to {o['pairs']} pairs at once")
        for k, v in pg.evaluate(PAWS).items(): ok = isinstance(v, dict) and all(abs(q) < max(.045 * v['high'], .012) for q in v['paws']); fail += not ok; print('ok  ' if ok else 'FAIL', k + ': paws off the ground by', v if isinstance(v, str) else ' '.join(f'{q * 100:.1f}' for q in v['paws']) + f" cm, at {v['high']} m of leg")
        b.close()
    bad = whole(); fail += bool(bad); print('ok  ' if not bad else 'FAIL', 'every animal is one piece', bad or '')
    s.shutdown(); print('PASS' if not fail else 'FAIL'); sys.exit(1 if fail else 0)
if __name__ == '__main__': main()
