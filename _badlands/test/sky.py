"""Does the sky ever break?   python3 _badlands/test/sky.py [another copy of the repository to hold against this one]
On January 2, 2027 half the sky was still the night of the scene before when the dark lifted in the headset, with a straight edge through it ("sky breaks", Damon). No picture taken here had shown it: they were all taken after BL.settle(), which draws
the whole dome, and the game draws it in 256 squares, one a picture. So this plays the headset's own way (q=solo) picture by picture, leaps in every way the game knows, and holds the sky that is shown as the dark lifts, and one, three and six seconds later,
against one that is drawn whole at that moment. What counts is the share of the sky that an eye would call different. Ends with an error when that is more than 4 % after a leap in the dark (12 % three seconds into a storm, which goes on moving while the next
dome is drawn), 8 % three seconds after the clock was turned by hand, or when an old sky goes over into a new one by halves."""
import pathlib, sys
from look import serve
from playwright.sync_api import sync_playwright
HERE = pathlib.Path(__file__).resolve().parents[2]
JS = r"""() => { const B = BL, P = B.puffs, gl = B.gl, N = P.n, K = B.press, U = B.u, X = K.texture({ w: N, h: N, f: 'RGBA16F' }), to = K.target([X]), fb = gl.createFramebuffer(), M = 32, S = N / M;
  const no = () => { }; for (const k of ['hillStep', 'castStep', 'sheetStep', 'feetStep', 'stats', 'sheetsStep']) if (B[k]) B[k] = no; B.renderer.render = no; B.album.on = false;
  const read = (t, w, h) => { const a = new Float32Array(w * h * 4); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.readPixels(0, 0, w, h, gl.RGBA, gl.FLOAT, a); gl.bindFramebuffer(gl.FRAMEBUFFER, null); return a; }, tex = T => B.renderer.properties.get(T).__webglTexture;
  const film = x => { const v = x * (x + .0245786) / (x * (.983729 * x + .432951) + .238081); return Math.pow(Math.min(1, Math.max(0, v)), .4545); };
  /* the sky as an eye has it, in 32 by 32 fields of the dome: with the air behind the clouds */
  const fields = (at, bare) => { /* bare: only how much sky the clouds let through, whatever the light is */ const V = read(B.sky.view.gl, 256, 160), E = U.uExpo.value, o = new Float32Array(M * M), c = [0, 0, 0, 0]; for (let j = 0; j < N; j += 2) for (let i = 0; i < N; i += 2) { const px = (i + .5) / N * 2 - 1, py = (j + .5) / N * 2 - 1, x = (px + py) * .5, z = (px - py) * .5, y = 1 - Math.abs(x) - Math.abs(z), l = Math.hypot(x, y, z); at(x, y, z, i, j, c); if (bare) { o[Math.floor(j / S) * M + Math.floor(i / S)] += c[3] / (S * S / 4); continue; }
      const u = Math.min(255, Math.max(0, Math.floor((Math.atan2(x, -z) / 6.2831853 + .5) * 256))), v = Math.min(159, Math.floor(Math.sqrt((Math.asin(y / l) * 57.29578 + 5) / 95) * 160)), k = (v * 256 + u) * 4; let s = 0; for (let q = 0; q < 3; q++) s += [.2126, .7152, .0722][q] * (V[k + q] * c[3] + c[q]) / 1024; o[Math.floor(j / S) * M + Math.floor(i / S)] += film(s * E) / (S * S / 4); } return o; };
  const pick = (A, x, y, z, w, c, q, k) => { x += w[0] * y; z += w[1] * y; const l = Math.abs(x) + y + Math.abs(z), i = Math.min(N - 1, Math.floor(((x + z) / l * .5 + .5) * N)), j = Math.min(N - 1, Math.floor(((x - z) / l * .5 + .5) * N)), a = (j * N + i) * 4; for (let n = 0; n < 4; n++) c[n] += A[a + n] * (n < 3 ? q['xyz'[n]] : 1) * k; };
  window.SHOWN = bare => { K.end(); const a = read(tex(U.tDomeA.value), N, N), b = read(tex(U.tDomeB.value), N, N), m = U.uDomeMix.value, w = U.uCarry ? U.uCarry.value : { x: 0, y: 0, z: 0, w: 0 }, r = fields((x, y, z, i, j, c) => { c[0] = c[1] = c[2] = c[3] = 0; pick(a, x, y, z, [w.x, w.y], c, U.uTintA.value, 1 - m); pick(b, x, y, z, [w.z, w.w], c, U.uTintB.value, m); }, bare); B.renderer.resetState(); return r; };
  window.WHOLE = bare => { K.begin(); K.run(P.dp, to, Object.assign({ uTurn: .3, uEast: 0 }, P.where ? { uWind: P.where() } : {})); K.end(); const a = read(X.gl, N, N), r = fields((x, y, z, i, j, c) => { const k = (j * N + i) * 4; for (let n = 0; n < 4; n++) c[n] = a[k + n]; }, bare); B.renderer.resetState(); return r; };
  window.OFF = () => { const s = SHOWN(), w = WHOLE(); let bad = 0, top = 0; for (let i = 0; i < s.length; i++) { const d = Math.abs(s[i] - w[i]); if (d > .09) bad++; top = Math.max(top, d); } return [+(100 * bad / s.length).toFixed(1), +top.toFixed(2)]; };
  window.RUN = async (secs, each) => { for (let i = 0; i < secs * 72; i++) { B.tick(1 / 72); if (each && each(i)) return i; if (i % 24 === 0) await new Promise(ok => setTimeout(ok, 0)); } return -1; };
  const fair = (doy, h, cloud) => { Object.assign(B.weather, { act: 'fair', t: 0, len: 1e9, s: 0, wet: 0, rain: 0, gust: 0, base: cloud, hold: null, after: 0 }); Object.assign(B.sky, { doy, hours: h, cloud, deck: 0, storm: 0, deep: 0, lead: -99, trail: -99, paused: false, rush: 0, glow: 0 }); B.me.veil = 0; B.skyStep(0); }, storm = (a, b) => { Object.assign(B.weather, { act: 'storm', t: 0, len: 1e9, hold: [a, b], s: 1, rain: 1 }); Object.assign(B.sky, { storm: 1, deck: 1, lead: a, trail: b, deep: 1 }); };
  const calm = () => { K.begin(); B.skyPress(); B.cloudStep(0, true); K.end(); }, dark = () => B.me.veil * 1.4 > .5 || B.me.white > .5, after = async o => { const r = []; if (o.dark !== false) { const n = await RUN(8, () => !dark()); r.push(['dark for s', +((n + 1) / 72).toFixed(2)]); r.push(['as it lifts', ...OFF()]); } let t = 0; for (const s of [1, 3, 6]) { await RUN(s - t); t = s; r.push([s + ' s later', ...OFF()]); } return r; };
  window.WAYS = {
    'menu, night to noon': async () => { fair(150, 1, .4); calm(); await RUN(.5); B.setTime(13); B.anew = true; B.me.veil = .8; return after({}); },
    'menu, noon to night': async () => { fair(219, 13, .45); calm(); await RUN(.5); B.setTime(23.4); B.anew = true; B.me.veil = .8; return after({}); },
    'another season out of a storm by night': async () => { fair(200, 23, .3); storm(46, -46); B.skyStep(0); calm(); await RUN(.5); B.weather.hold = null; B.nextSeason(0); return after({}); },
    'into the back of a storm': async () => { fair(210, 1, .3); calm(); await RUN(.5); B.me.veil = 1; fair(202, 18.4, .4); storm(52, 2); B.sky.deep = .2; B.me.veil = 1; B.anew = true; return after({}); },
    'the morning after the lights': async () => { fair(200, 23, .3); B.visit.jump('go', 8.6); calm(); const n = await RUN(20, () => B.visit.seg >= 12 && !dark()); const r = [['white for s', +((n + 1) / 72).toFixed(2)], ['as it lifts', ...OFF()]]; let t = 0; for (const s of [1, 3, 6]) { await RUN(s - t); t = s; r.push([s + ' s later', ...OFF()]); } B.visit.end(); return r; },
    'the clock turned by hand, 1 pm to 9 pm': async () => { fair(170, 13, .4); calm(); await RUN(.5); await RUN(8 / 2.2, () => { B.setTime(B.sky.hours + 2.2 / 72); }); return after({ dark: false }); },
  };
  /* nothing dark before it: a storm is over in a moment, in plain view. Then the old sky has to go over into the new one as a whole: how far on each field is, from the old to the new, and how far apart the slowest and the quickest tenth are */
  window.MELT = async () => { fair(170, 14, .5); storm(40, -40); B.skyStep(0); calm(); await RUN(.2); const old = SHOWN(true); fair(170, 14, .5); let worst = 0, at = 0, done = 0; for (let i = 1; i <= 40; i++) { await RUN(.25); const s = SHOWN(true), w = WHOLE(true), f = []; for (let k = 0; k < s.length; k++) if (Math.abs(w[k] - old[k]) > .6) f.push((s[k] - old[k]) / (w[k] - old[k])); f.sort((a, b) => a - b); const q = p => f[Math.floor(f.length * p)], d = q(.9) - q(.1); if (d > worst) { worst = d; at = i / 4; } if (!done && q(.1) > .95) done = i / 4; } return [+worst.toFixed(2), at, done]; };
  return B.stamp; }"""
def main():
    bad = 0
    for n, root in enumerate([HERE] + [pathlib.Path(a) for a in sys.argv[1:]]):
        s = serve(root)
        with sync_playwright() as p:
            b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox', '--mute-audio', '--disable-gpu-watchdog']); pg = b.new_page(viewport={'width': 160, 'height': 100}); pg.set_default_timeout(1800000); pg.on('pageerror', lambda e: print('PAGE ERROR', str(e)[:600], flush=True))
            pg.goto(f'http://127.0.0.1:{s.server_address[1]}/badlands/?hold=1&shots=1&fresh=1&fix=1&q=solo&dome=256'); pg.wait_for_function('window.BL && (BL.ready || BL.dead)'); print(root, 'build', pg.evaluate(JS), flush=True)
            for w in pg.evaluate('Object.keys(WAYS)'):
                r = pg.evaluate('w => WAYS[w]()', w); lim = lambda q: 8 if 'by hand' in w else 12 if 'back of a storm' in w and q[0][0] in '36' else 4; off = [q for q in r if len(q) == 3 and q[1] > lim(q) and not ('by hand' in w and q[0][0] == '1')];     # a storm goes on moving while the next dome is drawn: seconds later it is a little behind, and whole
                print('  %-42s %s%s' % (w, '; '.join(f'{q[0]} {q[1]}' + (f' % (at most {q[2]})' if len(q) == 3 else '') for q in r), '   BROKEN' if off else ''), flush=True); bad += bool(off) and n == 0
            m = pg.evaluate('MELT()'); off = m[0] > .25 or not m[2]; bad += off and n == 0; print('  %-42s the quickest and the slowest tenth of the sky are at most %s of the way apart (after %s s); new after %s s%s' % ('a storm over in a moment, in plain view', m[0], m[1], m[2] or 'more than 10', '   BROKEN' if off else ''), flush=True)
            f = pg.evaluate('BL.faults'); print('  faults', f); bad += bool(f) and n == 0; b.close()
        s.shutdown()
    sys.exit(1 if bad else 0)
if __name__ == '__main__': main()
