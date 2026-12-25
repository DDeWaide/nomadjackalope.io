// ---------------------------------------------------------------------------
// Theme: the departure hall (boss room). A black board as wide as the wall, six
// lamps over it, and behind the glass every plane there is, parked in the fog.
// Their beacons blink out of step, faster as the minutes run out. When the board
// says ON TIME they fall into step and the taxiway lights come on, one by one.
// The fight, the flaps and the sunrise are in 08j_board_sim.js and 16l_boss_board.js.
// ---------------------------------------------------------------------------
(function () {
  const LAMP_X = [72, 143, 210, 275, 343, 410], BAD = 4;          // one of them is loose
  const LIGHTS = LAMP_X.map((x) => ({ x: x, y: 34, r: 104, col: '#ffd6a0', p: 0.62 }));          // for the light buffer, screen px
  LIGHTS.push({ x: 240, y: 214, r: 260, col: '#8fa8d8', p: 0.3 });                                 // and the pale window
  // The cone of one lamp, in steps, made once.
  let CONE = null;
  function cone() {
    if (CONE) return CONE;
    const w = 132, h = 138; CONE = makeCanvas(w, h);
    const q = CONE.getContext('2d'), im = q.createImageData(w, h), d = im.data;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const half = 9 + y * 0.42, e = 1 - Math.abs(x + 0.5 - w / 2) / half;
      if (e <= 0) continue;
      const f = Math.pow(e, 0.9) * Math.pow(1 - y / h, 1.6) * 7, b = Math.floor(f), up = (f - b) * 16 > LDITHER[(x & 3) + ((y & 3) << 2)] ? 1 : 0, i = (y * w + x) * 4;
      d[i] = 255; d[i + 1] = 205; d[i + 2] = 148; d[i + 3] = Math.round((b + up) / 7 * 92);
    }
    q.putImageData(im, 0, 0);
    return CONE;
  }
  function boss() { const s = G.scene, st = s && s.st; return st && st.boss && s.def && THEMES[s.def.theme] === THEMES.gatehall ? st.boss : null; }
  const GO_AT = 4;                                                // seconds after the last hit: they may go (just before the light, BRD_END.light)
  function loose(t) { return !REDUCED && hash01(Math.floor(t * 11)) < (mod(t, 9) < 1.3 ? 0.55 : 0.03) ? 0.25 : 1; }
  // Out of step, each plane with a period of its own; once they may go, all at once.
  function beaconOn(q, i, t, late, go) {
    if (REDUCED) return true;
    const ph = go > 0 ? mod(go, 1.6) / 1.6 : mod(t * (1 + 0.9 * late) / (1.9 - 0.5 * hash01(i + 70)) + hash01(i * 7 + 5), 1);
    return ph < (q[2] ? 0.13 : 0.34);
  }
  THEMES.gatehall = {
    assets: ['arena_gatehall', 'arena_gatehall_near', 'tiles_gatehall'],
    layers: [], front: [], props: [],
    ambient: '#9aa2c0',
    weather: null,
    surface: 'tile',
    lights: LIGHTS,
    back(g, cam, t) {
      const ox = -cam, oy = shakeY(), m = Assets.meta('arena_gatehall') || {}, b = boss(), late = b ? 1 - b.hp / b.maxHp : 0, go = b && b.state === 'down' ? b.t - GO_AT : -1, B = m.beacons || [], M = m.masts || [], bad = loose(t);
      LIGHTS[BAD].p = 0.62 * bad;
      arenaEdges(g, 'arena_gatehall', ox, oy);
      g.save(); g.translate(ox, oy);
      for (let i = 0; i < 8; i++) {                               // fog drifts over the field, thicker near the ground
        const h = hash01(i + 2500), h2 = hash01(i + 2550), low = i % 3, w = 190 + low * 60, x = mod(h * 1100 + t * (4 + h2 * 6) * (low === 1 ? -1 : 1), W + w) - w, y = [182, 198, 211][low] + Math.sin(t * 0.23 + i * 2.1) * 4;
        fogBank(g, x, y, w, 26 + low * 5, '#7f95b8', 0.11 + 0.05 * low + 0.04 * Math.sin(t * 0.37 + i));
      }
      if (go > 0) for (let i = 0; i < 30; i++) {                  // the taxiway comes on, lamp by lamp
        const k = clamp(go * 22 - i, 0, 1), x = 6 + i * 16 + (i % 3);
        if (k <= 0) break;
        R(g, x, 230, 2, 1, '#b8ffd0'); glow(g, x + 1, 230, 5, '#3dff8e', 0.5);
        g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.16; R(g, x, 239, 1, 9, '#3dff8e'); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
      }
      for (let i = 0; i < B.length; i++) {                        // a beacon that is on, upside down in the polished floor
        if (!beaconOn(B[i], i, t, late, go)) continue;
        const q = B[i];
        g.globalCompositeOperation = 'lighter';
        for (let r = 238; r < 256; r += 2) { const z = hash01(r * 3 + i * 17 + Math.floor(t * 6)); if (z < 0.35) continue; g.globalAlpha = 0.5 * q[3] * (q[2] ? 0.5 : 1) * z * (1 - (r - 238) / 26); R(g, q[0] - (z > 0.7 ? 1 : 0), r, z > 0.7 ? 3 : 1, 1, '#ff2030'); }
        g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
      }
      drawImg(g, 'arena_gatehall_near', 0, 0);                    // everything on this side of the glass, and the planes once more, so that the fog lies behind and before them
      for (let i = 0; i < B.length; i++) {                        // [x, y, which light on the plane, how near]
        const q = B[i], x = q[0], y = q[1], n = q[3];
        if (!beaconOn(q, i, t, late, go)) { R(g, x, y, 1, 1, '#54202a'); continue; }
        glow(g, x + 0.5, y + 0.5, (q[2] ? 4 : 5) + 5 * n, '#ff0c14', 0.22 + 0.34 * n); glow(g, x + 0.5, y + 0.5, 3, '#ff5a40', 0.5);
        R(g, x, y, n > 0.7 ? 2 : 1, 1, '#ffb09a');
      }
      for (let i = 0; i < M.length; i++) glow(g, M[i][0] + 0.5, M[i][1] + 0.5, 12, '#c8dcff', 0.14 + 0.03 * Math.sin(t * 1.3 + i * 2));
      // --- the lamps ---------------------------------------------------------------
      if (bad < 1) { g.globalAlpha = 0.72; R(g, LAMP_X[BAD] - 6, 12, 13, 5, '#2a2320'); g.globalAlpha = 1; }
      for (let i = 0; i < 6; i++) { const k = i === BAD ? bad : 1; glow(g, LAMP_X[i], 15, 13, '#ffe2b0', 0.42 * k); glow(g, LAMP_X[i], 17, 30, '#ffb866', 0.2 * k); }
      g.restore();
    },
    frontFx(g, cam, t) {                                          // their light falls through the dust in front of the board
      const c = cone(), bad = loose(t);
      g.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 6; i++) { g.globalAlpha = 0.55 * (i === BAD ? bad : 1); g.drawImage(c, LAMP_X[i] - 66 - cam, 18); }
      g.globalCompositeOperation = 'source-over';
      for (let i = 0; i < 30; i++) {
        const h = hash01(i + 2600), h2 = hash01(i + 2650), l = i % 6, y = 24 + mod(h * 120 + t * (3 + h2 * 5), 120), x = LAMP_X[l] + (h2 - 0.5) * (16 + y * 0.7) + Math.sin(t * 0.6 + i) * 4;
        g.globalAlpha = (0.16 + 0.3 * (0.5 + 0.5 * Math.sin(t * 1.1 + i * 2))) * (1 - y / 160) * (l === BAD ? bad : 1);
        R(g, Math.round(x - cam), Math.round(y), 1, 1, '#ffe6c0');
      }
      g.globalAlpha = 1;
    },
    arena: 'arena_gatehall',
  };
})();
