// ---------------------------------------------------------------------------
// Theme: inside an old concrete igloo (boss room). Caged bulbs, empty shelves,
// crystals that should not have grown here, and a door that stands open.
// ---------------------------------------------------------------------------
(function () {
  const BULBS = [[240, 13, 78, 0.34], [240, 57, 48, 0.32], [240, 88, 30, 0.3]];
  const GLINTS = [[41, 24], [28, 47], [35, 63], [87, 84], [123, 106], [146, 151], [152, 188], [46, 209], [452, 38], [463, 58], [383, 77], [356, 112], [331, 127], [461, 186], [444, 205], [174, 254], [350, 251]];
  THEMES.bunker = {
    assets: ['arena_bunker', 'tiles_bunker'],
    layers: [], front: [], props: [],
    ambient: '#bdb6b0',
    weather: 'drips',
    surface: 'concrete',
    lights: [{ x: 240, y: 30, r: 150, col: '#ffc070', p: 0.6 }, { x: 240, y: 190, r: 110, col: '#86a8ff', p: 0.5 }],       // for the light buffer, in screen px
    back(ctx, cam, t) {
      for (let i = 0; i < BULBS.length; i++) {
        const q = BULBS[i], bad = i === 1 && !REDUCED && hash01(Math.floor(t * 12)) < 0.2;                                  // the middle one is loose
        if (bad) { ctx.globalAlpha = 0.6; R(ctx, 234, 50, 13, 14, '#14110d'); ctx.globalAlpha = 1; continue; }
        glow(ctx, q[0], q[1], q[2], '#ff9a3a', q[3]); glow(ctx, q[0], q[1], q[2] * 0.3, '#ffe2a8', 0.24);
      }
      for (let i = 0; i < GLINTS.length; i++) {                                 // the crystals answer the light
        const x = GLINTS[i][0], y = GLINTS[i][1], a = Math.sin(t * (0.8 + (i % 4) * 0.35) + i * 1.9);
        glow(ctx, x, y, 15, '#7fc4ff', 0.1 + 0.08 * a);
        if (a < 0.86) continue;
        ctx.globalAlpha = (a - 0.86) / 0.14; R(ctx, x - 2, y, 5, 1, '#d9f4ff'); R(ctx, x, y - 2, 1, 5, '#d9f4ff'); R(ctx, x, y, 1, 1, '#ffffff'); ctx.globalAlpha = 1;
      }
      const e = mod(t, 23);                                                     // something in the corn looks in
      if (e > 14 && e < 18.5 && mod(e, 2.1) > 0.12) { R(ctx, 222, 169, 1, 1, '#e8f0ff'); R(ctx, 226, 169, 1, 1, '#e8f0ff'); }
      for (let i = 0; i < 4; i++) {                                             // night fog comes in over the threshold
        const k = mod(t * 0.05 + i / 4, 1), w = 110 + i * 40;
        fogBank(ctx, 240 - w / 2 + Math.sin(t * 0.3 + i * 2) * 14, 186 + k * 48, w, 26, '#a8c0f0', 0.3 * Math.sin(k * Math.PI));
      }
    },
    frontFx(ctx, cam, t) {
      for (let i = 0; i < 4; i++) {
        const h = hash01(i + 1500), h2 = hash01(i + 1550);
        fogBank(ctx, mod(h2 * 900 + t * (4 + h * 6), W + 320) - 260, 238 + (i % 3) * 5, 180 + (i % 2) * 70, 20, '#b4c4e8', 0.15 + 0.05 * Math.sin(t * 0.5 + i));
      }
    },
    arena: 'arena_bunker',
  };
})();
