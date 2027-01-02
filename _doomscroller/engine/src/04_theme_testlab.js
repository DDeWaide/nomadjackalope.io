// ---------------------------------------------------------------------------
// Theme: the test lab, as a man in a bathrobe pictures a "test environment" on
// Christmas Eve (episode 011). The old lab of episode 1 in amber and slate, with
// a string of lights that somebody put up before going home. Somebody floats in
// the big tubes, and he has his posture. At the far end of the level the tubes
// are empty. Painted by art/ep11_testlab.py.
// ---------------------------------------------------------------------------
const BULB = ['#ff4a4a', '#ffc24a', '#5fd46a', '#5aa8ff', '#ff7ad0'];
// The string of lights: each bulb fades on its own, and now and then a colour runs along. Also hung over the nine screens.
function bulbOn(i, t) { return REDUCED ? 0.8 : 0.35 + 0.65 * Math.pow(0.5 + 0.5 * Math.sin(t * (1.1 + hash01(i + 60) * 0.9) + i * 2.1), 2); }
function drawBulbs(g, L, ox, oy, loop, t, k) {
  for (let i = 0; i < L.length; i++) {
    let x = L[i][0] + ox;
    if (loop) x = mod(x + 8, loop) - 8;
    if (x < -8 || x > W + 8) continue;
    const y = L[i][1] + oy, c = BULB[L[i][2]], a = bulbOn(i, t) * k;
    glow(g, x, y, 11, c, 0.5 * a);
    g.globalAlpha = a; R(g, x - 1, y - 1, 3, 3, c); g.globalAlpha = Math.min(1, a * 1.2); R(g, x, y - 1, 1, 2, '#fff6e6'); g.globalAlpha = 1;
  }
}
(function () {
  const FAR = 864, MID = 1344, FF = 0.14, MF = 0.42;
  const UV = [[445, 38], [919, 38]], CAGES = [[176, 46], [552, 46], [783, 64], [811, 46], [941, 58], [1187, 46], [1234, 64]];
  const SIL = { flip: false, a: 0.5, sx: 1, sy: 1, rot: 0, sil: '#2a1404', frame: 0 };
  Object.assign(HOLD, { testlab: ['rod', '#0c1117', '#3a4654'] });
  ONE_WAY_ART.testlab = 1; ROW_FALL.testlab = ROW_FALL.lab; START_CLEAR.testlab = ['gas', 'crt', 'trolley', 'gifts'];
  // Where the view stands when the level ends: the tube next to the way out is empty. (The level is as long as it is so that
  // one stands there: two tubes at the left of the last view. Check it when its chunks change.)
  function lastView() { const s = G.scene, lv = s && s.lv; return lv ? Math.round(Math.max(0, lv.w * TPX - W) * MF) : 1e9; }
  function bodyIn(g, x, y, t, i, empty) {                          // x, y: the middle of the glass
    glow(g, x, y, 92, '#ffae3c', REDUCED ? 0.14 : 0.13 + 0.045 * Math.sin(t * 0.9 + i * 2.1));
    if (!empty && hasSheet('hero_researcher')) {
      const bob = REDUCED ? 0 : Math.sin(t * 0.55 + i * 1.9), twitch = !REDUCED && hash01(Math.floor(t * 1.7) + i * 31) < 0.06;
      SIL.flip = i % 2 === 1; SIL.sx = SIL.sy = 1.5; SIL.rot = bob * 0.05 + (twitch ? 0.05 : 0); SIL.frame = twitch ? 1 : 0;
      g.save(); g.beginPath(); g.rect(x - 34, y - 78, 68, 156); g.clip();
      drawSpr(g, 'hero_researcher', 'idle', 0, x + 2, Math.round(y + 52 + bob * 4), SIL);
      g.restore();
      glow(g, x - 8, y - 42 + bob * 4, 16, '#ffdf9a', 0.18);          // the foil takes the light
    }
    for (let k = 0; k < 5; k++) {
      const p = mod(t * (0.1 + 0.03 * k) + k * 0.27 + i * 0.4, 1), bx = Math.round(x - 20 + mod(k * 13 + i * 7, 40) + Math.sin(t * 2 + k) * 2), by = Math.round(y + 72 - p * 138);
      g.globalAlpha = (empty ? 0.2 : 0.6) * Math.min(1, (1 - p) * 5);
      R(g, bx, by, 2, 2, '#ffd88a'); R(g, bx, by, 1, 1, '#fffbe8');
    }
    g.globalAlpha = 1;
    if (empty) {                                                    // the level has dropped, and there is a crack in the glass
      g.globalAlpha = 0.62; R(g, x - 34, y - 72, 68, 104, '#080d14'); g.globalAlpha = 0.9; R(g, x - 34, y + 32, 68, 1, '#ffcf7a'); g.globalAlpha = 1;
      line(g, x - 6, y - 30, x + 7, y - 12, '#cfe0f0'); line(g, x + 7, y - 12, x - 2, y + 4, '#cfe0f0'); line(g, x + 7, y - 12, x + 20, y - 6, '#8fa3b8'); line(g, x - 6, y - 30, x - 16, y - 36, '#8fa3b8');
    }
  }
  THEMES.testlab = {
    assets: ['bg_testlab_far', 'bg_testlab_mid', 'fg_testlab', 'tiles_testlab', 'props_testlab', 'hero_researcher'],
    layers: [{ img: 'bg_testlab_far', f: FF }, { img: 'bg_testlab_mid', f: MF, y: 0 }],
    front: [{ img: 'fg_testlab', f: 1.3, y: 0, a: 1 }],
    ambient: '#98a2b6',
    weather: null,
    surface: 'metal',
    props: [
      { part: 'tree', every: 34, light: { dx: 0, dy: -52, r: 74, col: '#ffc88a', p: 0.9, flicker: 0.05 } },
      { part: 'crt', every: 33, light: { dx: 0, dy: -47, r: 56, col: '#ffb04a', p: 0.8, flicker: 0.1 } },
      { part: 'trolley', every: 29, light: { dx: 0, dy: -38, r: 34, col: '#ffb44a', p: 0.7, flicker: 0.03 } },
      { part: 'sapling', every: 41 }, { part: 'gifts', every: 24 }, { part: 'bench', every: 34 }, { part: 'gas', every: 37 }, { part: 'sink', every: 46 }, { part: 'sign', every: 45 }, { part: 'papers', every: 22 },
    ],
    back(ctx, cam, t) {
      const far = Assets.meta('bg_testlab_far') || {}, mid = Assets.meta('bg_testlab_mid') || {}, m0 = Math.round(cam * MF), end = lastView();
      for (let ox = -mod(m0, MID), n = Math.floor(m0 / MID); ox < W; ox += MID, n++) {
        (mid.tubes || []).forEach((q, i) => {
          const x = ox + q[0], at = n * MID + q[0] - end;
          if (x > -110 && x < W + 110) bodyIn(ctx, x, q[1], t, n * 3 + i, at > 150 && at < W + 40);
        });
        for (let i = 0; i < UV.length; i++) { const x = ox + UV[i][0]; if (x > -90 && x < W + 90) glow(ctx, x, 44, 70, '#7f9cff', !REDUCED && i === 1 && hash01(Math.floor(t * 13)) < 0.3 ? 0.06 : 0.3); }
        for (let i = 0; i < CAGES.length; i++) { const x = ox + CAGES[i][0]; if (x > -30 && x < W + 30) glow(ctx, x, CAGES[i][1], 20, '#ffd9a0', 0.4); }
      }
      if (mid.bulbs) drawBulbs(ctx, mid.bulbs, -m0, 0, MID, t, 1);
      if (far.bulbs && !REDUCED) for (let i = Math.floor(t * 20) % 2; i < far.bulbs.length; i += 2) {        // the far string only twinkles
        const q = far.bulbs[i], x = mod(q[0] - Math.round(cam * FF), FAR);
        if (x < W && bulbOn(i + 300, t) > 0.6) R(ctx, x, q[1], 1, 1, BULB[q[2]]);
      }
    },
    frontFx(ctx, cam, t) {
      const s = G.scene, V = s && s.V, B = (Assets.meta('props_testlab') || {}).bulbs || {}, st = s && s.st;
      if (V && V.props) for (let i = 0; i < V.props.length; i++) {        // the little trees switch their lights on, except where he stands in front of them
        const p = V.props[i], L = B[p.part], x = p.x - cam;
        if (!L || x < -50 || x > W + 50) continue;
        const hx = st.p.x * S - cam, hy = st.p.y * S;
        for (let k = 0; k < L.length; k++) {
          const q = L[k], bx = Math.round(x + (p.flip ? -q[0] : q[0])), by = GROUND_Y + q[1], a = bulbOn(k + i * 7, t);
          if (bx > hx - 14 && bx < hx + 14 && by > hy - 60 && by < hy) continue;
          glow(ctx, bx, by, 8, BULB[q[2]], 0.4 * a); ctx.globalAlpha = a; R(ctx, bx - 1, by - 1, 2, 2, '#fff3dc'); ctx.globalAlpha = 1;
        }
      }
      const lv = s && s.lv;
      if (lv && lv.exit) {                                          // something wet came this way, and stopped at the door
        const ex = Math.round(lv.exit.x * S - cam);
        if (ex < W + 300) {
          for (let x = ex - 206; x < ex - 14; x++) {                 // a skin of amber on the edge of the floor, thinner toward the door, and it runs over
            const k = (x - ex + 206) / 192, h = hash01((x - ex) >> 2), d = hash01(((x - ex) >> 2) * 7 + 3);
            if (k > 0.45 && h < (k - 0.45) * 1.5) continue;
            ctx.globalAlpha = 0.85; R(ctx, x, GROUND_Y - 1, 1, 4, '#a85e14'); R(ctx, x, GROUND_Y - 1, 1, 1, h > 0.5 ? '#ffe2a0' : '#f0a83c');
            if (d > 0.72 && (x - ex) % 4 === 0) { const l = Math.round((6 + d * 16) * (1 - k * 0.6)); ctx.globalAlpha = 0.8; R(ctx, x, GROUND_Y + 3, 2, l, '#c87820'); R(ctx, x, GROUND_Y + 3, 1, l, '#f0a83c'); R(ctx, x - 1, GROUND_Y + 2 + l, 3, 2, '#ffd88a'); }
          }
          ctx.globalAlpha = 1;
          for (let i = 0; i < 4; i++) glow(ctx, ex - 190 + i * 36, GROUND_Y, 26, '#ffae3c', 0.26 - i * 0.05);
          if (!REDUCED) { const q = mod(t * 0.9, 1); ctx.globalAlpha = 1 - q; R(ctx, ex - 150, GROUND_Y + 14 + q * 30, 2, 3, '#ffd88a'); ctx.globalAlpha = 1; }
        }
      }
      for (let i = 0; i < 6; i++) {                                // cold vapour that lies on the floor
        const h = hash01(i + 700), h2 = hash01(i + 740);
        fogBank(ctx, mod(h2 * 1000 + t * (5 + h * 8) - cam * (0.92 + (i % 3) * 0.1), W + 320) - 250, 239 + (i % 3) * 4, 140 + (i % 3) * 50, 20, '#a9bcd8', 0.13 + 0.05 * Math.sin(t * 0.5 + i));
      }
    },
    arena: null,
  };
})();
