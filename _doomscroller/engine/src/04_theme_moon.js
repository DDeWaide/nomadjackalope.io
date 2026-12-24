// ---------------------------------------------------------------------------
// Theme: the south pole of the Moon, the way he remembers it. The sun is low
// and hard, the Earth hangs over the ridge, and somebody left a film set here.
// ---------------------------------------------------------------------------
(function () {
  const FAR = 864, MID = 1600, FF = 0.12, MF = 0.42;
  const STARS = [[33, 40], [96, 14], [146, 28], [187, 73], [321, 63], [430, 57], [497, 40], [568, 73], [623, 94], [798, 70], [836, 108], [849, 35], [60, 78], [214, 128]];

  THEMES.moon = {
    assets: ['bg_moon_far', 'bg_moon_mid', 'fg_moon', 'tiles_moon', 'props_moon'],
    layers: [{ img: 'bg_moon_far', f: FF }, { img: 'bg_moon_mid', f: MF, y: 0 }],
    front: [{ img: 'fg_moon', f: 1.3, y: 0, a: 1 }],
    ambient: '#a9b2d0',
    weather: 'moondust',
    surface: 'moon',
    props: [
      { part: 'studiolamp', every: 38, light: { dx: 2, dy: -82, r: 130, col: '#fff3d6', p: 1, flicker: 0.01 } },
      { part: 'stake', every: 21, light: { dx: 0, dy: -69, r: 52, col: '#cfe4ff', p: 0.9, flicker: 0 } },
      { part: 'sensor', every: 40, light: { dx: 1, dy: -38, r: 26, col: '#eaf3ff', p: 0.6, flicker: 0.1 } },
      { part: 'flag', every: 43 }, { part: 'dish', every: 42 }, { part: 'camera', every: 48 }, { part: 'chair', every: 51 }, { part: 'drill', every: 58 },
      { part: 'slab', every: 45 }, { part: 'boulder', every: 24 }, { part: 'rocks', every: 21 }, { part: 'crate', every: 40 }, { part: 'wheel', every: 50 }, { part: 'cable', every: 46 },
    ],
    back(ctx, cam, t) {
      const x0 = -mod(Math.round(cam * FF), FAR), m0 = -mod(Math.round(cam * MF), MID);
      for (let ox = x0; ox < W; ox += FAR) {
        if (ox + 718 > -90 && ox + 718 < W + 90) glow(ctx, ox + 704, 104, 88, '#2f7dff', 0.13);                 // earthshine
        for (let i = 0; i < STARS.length; i++) {                                                                // a few stars that will not keep still
          const x = ox + STARS[i][0], y = STARS[i][1];
          if (x < 0 || x > W || (!REDUCED && Math.sin(t * (0.8 + (i % 5) * 0.3) + i * 2.1) < 0.35)) continue;
          R(ctx, x, y, 1, 1, '#ffffff'); ctx.globalAlpha = 0.45; R(ctx, x - 1, y, 3, 1, '#bcd2ff'); R(ctx, x, y - 1, 1, 3, '#bcd2ff'); ctx.globalAlpha = 1;
        }
      }
      // a satellite crosses, on time, every time
      const s = mod(t, 38) / 24;
      if (s < 1) { const x = Math.round(-10 + s * (W + 20)), y = Math.round(66 - Math.sin(s * Math.PI) * 34); R(ctx, x, y, 2, 1, '#dfe8ff'); if (REDUCED || mod(t, 1.2) < 0.15) glow(ctx, x, y, 8, '#ff5a5a', 0.8); }
      const m = mod(t + 5, 17);                                                                                 // a meteor, no sound
      if (!REDUCED && m < 0.45) { const k = m / 0.45, x = Math.round(330 - k * 150), y = Math.round(16 + k * 62); ctx.globalAlpha = 1 - k; line(ctx, x + 26, y - 11, x, y, '#cfe0ff'); R(ctx, x, y, 2, 2, '#ffffff'); ctx.globalAlpha = 1; }
      for (let ox = m0; ox < W; ox += MID) {
        const x = ox + 668;                                                                                     // the lander still answers
        if (x > -40 && x < W + 40 && (REDUCED || mod(t, 3.1) < 0.14)) { glow(ctx, x, 151, 26, '#ffffff', 0.7); R(ctx, x, 150, 2, 2, '#ffffff'); }
        const px = ox + 1511;                                                                                   // sun on the solar wing
        if (px > -30 && px < W + 30) glow(ctx, px, 172, 16 + Math.round(3 * Math.sin(t * 0.7)), '#ffffff', 0.4);
      }
    },
    // Every so often a boom microphone dips into the shot, notices, and leaves.
    frontFx(ctx, cam, t) {
      const c = mod(t + 31, 53), k = c < 1 ? ease(c) : (c < 3.6 ? 1 : (c < 4 ? 1 - ease((c - 3.6) / 0.4) : 0));
      if (k > 0) { const h = hash01(Math.floor((t + 31) / 53) + 5); drawPart(ctx, 'props_moon', 'boom', 150 + Math.round(h * 220), Math.round(-26 + k * 68 + (REDUCED ? 0 : Math.sin(t * 2.2) * 1.5))); }
    },
    arena: null,
  };
})();
