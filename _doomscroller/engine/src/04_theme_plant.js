// ---------------------------------------------------------------------------
// Theme: an army ammunition plant. Sodium haze, chimneys, rows of concrete
// igloos without doors, floodlights, and foam over whatever is still in there.
// ---------------------------------------------------------------------------
(function () {
  const FAR = 864, MID = 1600, FF = 0.12, MF = 0.42;
  const WALLS = [[60, 236, 152], [20, 276, 210], [284, 306, 34], [676, 806, 160], [640, 846, 205], [1062, 1126, 40], [1186, 1370, 176], [1426, 1448, 34], [900, 1000, 192]];
  function hidden(x, y, cam) {
    const m = mod(x + Math.round(cam * MF), MID);
    for (let i = 0; i < WALLS.length; i++) if (m >= WALLS[i][0] && m < WALLS[i][1] && y >= WALLS[i][2]) return true;
    return false;
  }
  const LAMPS = [[323, 106, 0], [481, 126, 0.7], [104, 130, 1.5], [744, 129, 0.3], [231, 135, 1.1], [387, 136, 0.5], [625, 121, 1.9]];
  const MOUTHS = [[103, 129], [323, 104], [625, 119], [744, 128]];
  const IGLOOS = [[150, 179], [748, 184], [1270, 191]], MASTS = [295, 1436];
  THEMES.plant = {
    assets: ['bg_plant_far', 'bg_plant_mid', 'fg_plant', 'tiles_plant', 'props_plant'],
    layers: [{ img: 'bg_plant_far', f: FF }, { img: 'bg_plant_mid', f: MF, y: 0 }],
    front: [{ img: 'fg_plant', f: 1.3, y: 0, a: 1 }],
    ambient: '#a59a78',
    weather: 'dust',
    surface: 'concrete',
    props: [
      { part: 'flood', every: 17, light: { dx: 2, dy: -121, r: 116, col: '#fff0c4', p: 1, flicker: 0.02 } },
      { part: 'siren', every: 39, light: { dx: 11, dy: -138, r: 52, col: '#ff3b3b', p: 0.9, flicker: 0.35 } },
      { part: 'blink', every: 28, light: { dx: 0, dy: -43, r: 48, col: '#ffa23a', p: 0.9, flicker: 0.4 } },
      { part: 'barrier', every: 23 }, { part: 'barrels', every: 24 }, { part: 'bags', every: 22 }, { part: 'sign', every: 32 },
      { part: 'reel', every: 40 }, { part: 'crates', every: 28 }, { part: 'cart', every: 45 },
    ],
    back(ctx, cam, t) {
      for (let ox = -mod(Math.round(cam * FF), FAR); ox < W; ox += FAR) {
        for (let c = 0; c < MOUTHS.length; c++) for (let i = 0; i < 4; i++) {      // smoke, lit from below
          const k = mod(t * 0.06 + i / 4 + c * 0.31, 1), x = Math.round(ox + MOUTHS[c][0] - k * 84), y = Math.round(MOUTHS[c][1] - k * 40 - Math.sin(k * 6 + i) * 3), s = 3 + Math.round(k * 10);
          if (x < -20 || x > W || hidden(x + 4, y, cam)) continue;
          ctx.globalAlpha = 0.26 * (1 - k) * Math.min(1, k * 8);
          R(ctx, x, y - (s >> 1), s + 3, s, '#8a5a2e'); R(ctx, x + 1, y + (s >> 1) - 1, s, 1, '#d08a44');
        }
        ctx.globalAlpha = 1;
        for (let i = 0; i < LAMPS.length; i++) {
          const q = LAMPS[i], x = ox + q[0];
          if (x < -12 || x > W + 12 || hidden(x, q[1], cam)) continue;
          if (REDUCED || mod(t + q[2], 2.8) < 1.3) { glow(ctx, x, q[1], 10, '#ff2a30', 0.6); R(ctx, x, q[1], 1, 1, '#ffd0c0'); }
        }
      }
      for (let ox = -mod(Math.round(cam * MF), MID); ox < W; ox += MID) {
        for (let i = 0; i < IGLOOS.length; i++) {
          const x = ox + IGLOOS[i][0];
          if (x > -60 && x < W + 60) glow(ctx, x, IGLOOS[i][1], 34, '#ff3018', 0.4 + (REDUCED ? 0 : 0.12 * Math.sin(t * 2.2 + i * 2)));
        }
        for (let i = 0; i < MASTS.length; i++) {                                   // floodlight masts: two fixed beams each
          const x = ox + MASTS[i];
          if (x < -170 || x > W + 170) continue;
          lightBeam(ctx, x - 20, 24, 1.95, 270, 0.2, '#ffe9b0', 0.42); lightBeam(ctx, x + 20, 24, 1.19, 270, 0.2, '#ffe9b0', 0.42);
          for (let k = -1; k < 2; k++) glow(ctx, x + k * 20, 23, 22, '#ffe2a0', 0.5);
        }
        const sx = ox + 1058;                                                      // the tower looks for someone
        if (sx > -60 && sx < W + 330) {
          const a = REDUCED ? 2.4 : 2.38 + Math.sin(t * 0.45) * 0.46;
          lightBeam(ctx, sx, 65, a, 340, 0.13, '#fff4d0', 0.62); glow(ctx, sx, 65, 22, '#fff4d0', 0.7);
        }
      }
      for (let i = 0; i < 5; i++) {                                                // sour mist between the igloos
        const h = hash01(i + 810), h2 = hash01(i + 850);
        fogBank(ctx, mod(h2 * 1300 + t * (3 + h * 5) - cam * (0.46 + 0.05 * (i % 3)), W + 480) - 400, 212 + (i % 4) * 8, 250 + (i % 3) * 70, 26, '#c9a860', 0.14 + 0.05 * Math.sin(t * 0.4 + i));
      }
    },
    frontFx(ctx, cam, t) {
      for (let i = 0; i < 5; i++) {
        const h = hash01(i + 870), h2 = hash01(i + 890);
        fogBank(ctx, mod(h2 * 1000 + t * (5 + h * 7) - cam * (0.95 + (i % 3) * 0.1), W + 320) - 250, 240 + (i % 3) * 4, 150 + (i % 2) * 70, 18, '#e2cf98', 0.13 + 0.05 * Math.sin(t * 0.5 + i));
      }
    },
    arena: null,
  };
})();
