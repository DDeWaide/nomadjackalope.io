// ---------------------------------------------------------------------------
// Theme: the old anti-plague institute. Tiled halls, culture tanks that glow a
// sick green, ultraviolet tubes, dripping pipes.
// ---------------------------------------------------------------------------
(function () {
  const FAR = 864, MID = 1344, FF = 0.14, MF = 0.42;
  const TANKS = [[67, 116], [174, 116], [1084, 116]];                       // centres of the big tanks on the middle layer
  const TUBES = [[445, 38], [919, 38]], CAGES = [[176, 46], [552, 46], [783, 64], [811, 46], [941, 58], [1187, 46], [1234, 64]];
  THEMES.lab = {
    assets: ['bg_lab_far', 'bg_lab_mid', 'fg_lab', 'tiles_lab', 'props_lab'],
    layers: [{ img: 'bg_lab_far', f: FF }, { img: 'bg_lab_mid', f: MF, y: 0 }],
    front: [{ img: 'fg_lab', f: 1.3, y: 0, a: 1 }],
    ambient: '#8fb39c',
    weather: 'drips',
    surface: 'metal',
    props: [
      { part: 'uv', every: 17, light: { dx: 0, dy: -76, r: 92, col: '#a05cff', p: 1, flicker: 0.06 } },
      { part: 'crt', every: 30, light: { dx: 0, dy: -47, r: 56, col: '#6dffa0', p: 0.8, flicker: 0.1 } },
      { part: 'trolley', every: 27, light: { dx: 0, dy: -38, r: 34, col: '#9dff5a', p: 0.7, flicker: 0.03 } },
      { part: 'drum', every: 25 }, { part: 'bench', every: 32 }, { part: 'gas', every: 31 }, { part: 'cage', every: 35 },
      { part: 'sink', every: 46 }, { part: 'sign', every: 34 }, { part: 'papers', every: 18 },
    ],
    back(ctx, cam, t) {
      for (let ox = -mod(Math.round(cam * MF), MID); ox < W; ox += MID) {
        // the tanks breathe, and something in them lets go of a bubble now and then
        for (let i = 0; i < TANKS.length; i++) {
          const x = ox + TANKS[i][0], y = TANKS[i][1];
          if (x < -110 || x > W + 110) continue;
          glow(ctx, x, y, 92, '#3dff6a', REDUCED ? 0.13 : 0.12 + 0.05 * Math.sin(t * 0.9 + i * 2.1));
          for (let k = 0; k < 4; k++) {
            const p = mod(t * (0.1 + 0.03 * k) + k * 0.27 + i * 0.4, 1), bx = Math.round(x - 18 + mod(k * 13 + i * 7, 36) + Math.sin(t * 2 + k) * 2), by = Math.round(186 - p * 126);
            ctx.globalAlpha = 0.55 * Math.min(1, (1 - p) * 5);
            R(ctx, bx, by, 2, 2, '#c8ffb0'); R(ctx, bx, by, 1, 1, '#f4fff0');
          }
          ctx.globalAlpha = 1;
        }
        for (let i = 0; i < TUBES.length; i++) {
          const x = ox + TUBES[i][0];
          if (x < -90 || x > W + 90) continue;
          const off = !REDUCED && i === 1 && hash01(Math.floor(t * 13)) < 0.3;           // one ultraviolet tube is dying
          if (off) { ctx.globalAlpha = 0.6; R(ctx, x - 34, 36, 68, 5, '#1b1430'); ctx.globalAlpha = 1; } else glow(ctx, x, 44, 70, '#8a4bff', 0.36);
        }
        for (let i = 0; i < CAGES.length; i++) { const x = ox + CAGES[i][0]; if (x > -30 && x < W + 30) glow(ctx, x, CAGES[i][1], 20, '#c8ff9a', 0.4); }
      }
    },
    frontFx(ctx, cam, t) {
      // cold vapour that lies on the floor
      for (let i = 0; i < 6; i++) {
        const h = hash01(i + 700), h2 = hash01(i + 740);
        fogBank(ctx, mod(h2 * 1000 + t * (5 + h * 8) - cam * (0.92 + (i % 3) * 0.1), W + 320) - 250, 239 + (i % 3) * 4, 140 + (i % 3) * 50, 20, '#b8ffcc', 0.15 + 0.06 * Math.sin(t * 0.5 + i));
      }
    },
    arena: null,
  };
})();
