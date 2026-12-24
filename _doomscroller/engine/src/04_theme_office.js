// ---------------------------------------------------------------------------
// Theme: the top-floor office (boss room). One picture, the snow outside, one
// green lamp, and a clock that has been at 3:07 for a very long time.
// ---------------------------------------------------------------------------
(function () {
  const BARS = [[143, 151], [192, 201], [287, 296], [337, 345]];                // window bars: nothing falls in front of them
  const TIPS = [[307, 87, 0], [324, 85, 1.3]];                                  // the two chimneys far below
  THEMES.office = {
    assets: ['arena_office', 'tiles_office'],
    layers: [], front: [], props: [],
    ambient: '#b9b8e0',
    weather: null,
    surface: 'tile',
    lights: [{ x: 203, y: 158, r: 78, col: '#8dff9e', p: 0.8 }, { x: 240, y: 90, r: 170, col: '#8f9cff', p: 0.45 }],      // for the light buffer, in screen px
    back(ctx, cam, t) {
      for (let i = 0; i < 44; i++) {                                            // snow behind the glass
        const h = hash01(i + 1200), h2 = hash01(i + 1300), x = Math.round(118 + mod(h * 251 - t * (5 + h2 * 9), 251)), y = Math.round(mod(h2 * 300 + t * (9 + h * 13), 138));
        if (y > 20 && y < 27) continue;
        let bar = false;
        for (let k = 0; k < BARS.length; k++) if (x >= BARS[k][0] && x <= BARS[k][1]) bar = true;
        if (bar) continue;
        ctx.globalAlpha = 0.3 + 0.45 * h;
        R(ctx, x, y, 1, 1, '#d5dcff');
      }
      ctx.globalAlpha = 1;
      for (let c = 0; c < 2; c++) {
        for (let i = 0; i < 4; i++) {
          const k = mod(t * 0.08 + i / 4 + c * 0.4, 1), x = Math.round(TIPS[c][0] + k * 26), y = Math.round(TIPS[c][1] - 2 - k * 40), s = 2 + Math.round(k * 4);
          if (x > 333 && x < 346) continue;
          ctx.globalAlpha = 0.28 * (1 - k); R(ctx, x, y, s, s, '#aab2e6');
        }
        ctx.globalAlpha = 1;
        if (REDUCED || mod(t + TIPS[c][2], 2.6) < 1.2) { glow(ctx, TIPS[c][0], TIPS[c][1] + 2, 8, '#ff2a3a', 0.6); R(ctx, TIPS[c][0], TIPS[c][1] + 2, 1, 1, '#ffc4bb'); }
      }
      const d = mod(t, 31) / 20;                                                // a light without an aeroplane goes past
      if (d < 1) {
        const x = Math.round(118 + d * 250), y = 62 - Math.round(Math.sin(d * 3) * 8);
        let bar = false;
        for (let k = 0; k < BARS.length; k++) if (x >= BARS[k][0] && x <= BARS[k][1]) bar = true;
        if (!bar && mod(t, 0.9) < 0.45) { R(ctx, x, y, 1, 1, '#ff6a6a'); glow(ctx, x, y, 6, '#ff2a3a', 0.45); }
      }
      glow(ctx, 203, 155, 48, '#4dff7a', REDUCED ? 0.2 : 0.19 + 0.03 * Math.sin(t * 7) * Math.sin(t * 1.7));
      glow(ctx, 203, 168, 24, '#8dff9e', 0.16);
      // the second hand tries, and falls back
      const a = (REDUCED ? 0 : (mod(t, 1) < 0.16 ? 0.1 : 0)) + 5.2;
      line(ctx, 61, 51, 61 + Math.sin(a) * 9, 51 - Math.cos(a) * 9, '#c2263c');
    },
    frontFx(ctx, cam, t) {
      for (let i = 0; i < 16; i++) {                                            // dust in the window light
        const h = hash01(i + 1400), h2 = hash01(i + 1450);
        ctx.globalAlpha = 0.1 + 0.2 * (0.5 + 0.5 * Math.sin(t * 0.9 + i * 2));
        R(ctx, Math.round(40 + mod(h * 400 + t * (2 + h2 * 4), 400)), Math.round(120 + h2 * 126 + Math.sin(t * 0.5 + i) * 7), 1, 1, '#cfd6ff');
      }
      ctx.globalAlpha = 1;
    },
    arena: 'arena_office',
  };
})();
