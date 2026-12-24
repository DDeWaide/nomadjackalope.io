// ---------------------------------------------------------------------------
// Theme: Iowa at night in late November. A sky that is far too big, one bulb on
// a red barn, corn that stands where nobody cut it, turbines that blink together.
// ---------------------------------------------------------------------------
(function () {
  const FAR = 864, MID = 1600, FF = 0.12, MF = 0.42;
  const WALLS = [[118, 154, 56], [72, 200, 90], [32, 238, 142], [268, 352, 58], [368, 452, 58], [676, 890, 96], [930, 1070, 140], [1072, 1180, 176], [1332, 1412, 24]];
  function hidden(x, y, cam) {
    const m = mod(x + Math.round(cam * MF), MID);
    for (let i = 0; i < WALLS.length; i++) if (m >= WALLS[i][0] && m < WALLS[i][1] && y >= WALLS[i][2]) return true;
    return false;
  }
  const HUBS = [[101, 173, 15, 0.55], [849, 179, 13, 0.7], [197, 186], [402, 186], [450, 189], [553, 189], [688, 189], [771, 187], [794, 187], [237, 192], [416, 192], [460, 195]];
  const STARS = [[40, 31], [122, 66], [188, 18], [231, 52], [292, 84], [351, 37], [410, 12], [476, 71], [545, 27], [598, 58], [655, 40], [719, 77], [777, 22], [830, 49]];
  THEMES.farm = {
    assets: ['bg_farm_far', 'bg_farm_mid', 'fg_farm', 'tiles_farm', 'props_farm'],
    layers: [{ img: 'bg_farm_far', f: FF }, { img: 'bg_farm_mid', f: MF, y: 0 }],
    front: [{ img: 'fg_farm', f: 1.3, y: 0, a: 1 }],
    ambient: '#86a9ba',
    weather: 'dust',
    surface: 'dirt',
    props: [
      { part: 'bulb', every: 17, light: { dx: 10, dy: -117, r: 104, col: '#ffb14a', p: 1, flicker: 0.05 } },
      { part: 'hay', every: 25 }, { part: 'corn', every: 14 }, { part: 'fence', every: 19 }, { part: 'mail', every: 43 },
      { part: 'crow', every: 38 }, { part: 'tractor', every: 52 }, { part: 'pump', every: 45 }, { part: 'cans', every: 36 }, { part: 'gate', every: 38 },
    ],
    back(ctx, cam, t) {
      const x0 = -mod(Math.round(cam * FF), FAR), blink = REDUCED || mod(t, 2.4) < 0.8;
      for (let ox = x0; ox < W; ox += FAR) {
        for (let i = 0; i < STARS.length; i++) {                       // a few stars shimmer
          const x = ox + STARS[i][0], y = STARS[i][1], a = Math.sin(t * (1.1 + (i % 5) * 0.4) + i * 2);
          if (a < 0.2 || x < 0 || x >= W || hidden(x, y, cam)) continue;
          ctx.globalAlpha = a; R(ctx, x, y, 1, 1, '#ffffff');
          if (a > 0.85) { ctx.globalAlpha = 0.45; R(ctx, x - 1, y, 3, 1, '#bfeaff'); R(ctx, x, y - 1, 1, 3, '#bfeaff'); }
        }
        ctx.globalAlpha = 1;
        for (let i = 0; i < HUBS.length; i++) {                        // every turbine for miles blinks in the same second
          const q = HUBS[i], x = ox + q[0], y = q[1];
          if (x < -20 || x > W + 20 || hidden(x, y, cam)) continue;
          if (q[2]) for (let b = 0; b < 3; b++) {
            const an = (REDUCED ? 0.4 : t * q[3]) + b * 2.0944;
            line(ctx, x, y, x + Math.cos(an) * q[2], y + Math.sin(an) * q[2], '#8fb6bd');
          }
          if (blink) { glow(ctx, x, y, q[2] ? 10 : 6, '#ff2436', 0.55); R(ctx, x, y, 1, 1, '#ffc4bb'); }
        }
      }
      // something without a number on it crosses the sky, slowly
      const hk = mod(t, 46) / 30;
      if (hk < 1) {
        const x = Math.round(W + 20 - hk * (W + 40)), y = 78 + Math.round(Math.sin(t * 0.4) * 3);
        if (!hidden(x, y, cam)) {
          R(ctx, x, y, 4, 1, '#0a1418'); R(ctx, x + 4, y - 1, 1, 1, '#0a1418');
          if (mod(t, 1.3) < 0.12 && !REDUCED) glow(ctx, x + 1, y, 12, '#ffffff', 0.8);
          if (mod(t + 0.5, 1.3) < 0.5) { R(ctx, x + 3, y, 1, 1, '#ff5a5a'); glow(ctx, x + 3, y, 7, '#ff3b4e', 0.6); }
        }
      }
      const sk = mod(t, 17.3);
      if (sk < 0.45 && !REDUCED) {                                     // a shooting star
        const n = Math.floor(t / 17.3), sx = 60 + hash01(n + 31) * 340, sy = 14 + hash01(n + 77) * 40, d = sk * 110;
        ctx.globalAlpha = 1 - sk / 0.45; line(ctx, sx + d - 16, sy + (d - 16) * 0.34, sx + d, sy + d * 0.34, '#dff6ff'); ctx.globalAlpha = 1;
      }
      for (let ox = -mod(Math.round(cam * MF), MID); ox < W; ox += MID) {
        const bx = ox + 135, wx = ox + 1032, lx = ox + 1244, tx = ox + 1371;
        if (bx > -70 && bx < W + 70) {                                 // the barn bulb and the moth that lives there
          glow(ctx, bx, 168, 62, '#ff9d3a', 0.4 + (REDUCED ? 0 : 0.05 * Math.sin(t * 9)));
          R(ctx, Math.round(bx + Math.cos(t * 5.1) * 8 + Math.sin(t * 2.3) * 3), Math.round(170 + Math.sin(t * 6.7) * 6), 1, 1, '#ffe9c0');
        }
        if (lx > -50 && lx < W + 50) glow(ctx, lx, 141, 44, '#ff9d3a', 0.4);
        if (tx > -30 && tx < W + 30 && blink) glow(ctx, tx, 18, 14, '#ff2436', 0.6);
        if (wx > -20 && wx < W + 20) {                                 // the upstairs light goes out now and then
          if (mod(t, 21) > 18.6) R(ctx, wx, 167, 13, 21, '#101a20'); else glow(ctx, wx + 6, 177, 26, '#ff9d3a', 0.32);
        }
      }
      // ground fog between the yard and the fields
      for (let i = 0; i < 6; i++) {
        const h = hash01(i + 610), h2 = hash01(i + 650), len = 260 + (i % 3) * 70;
        fogBank(ctx, mod(h2 * 1300 + t * (3 + h * 5) - cam * (0.46 + 0.05 * (i % 3)), W + 480) - 400, 204 + (i % 4) * 9, len, 26, '#9fd6d8', 0.17 + 0.05 * Math.sin(t * 0.4 + i));
      }
    },
    frontFx(ctx, cam, t) {
      for (let i = 0; i < 5; i++) {                                    // and a little of it around his slippers
        const h = hash01(i + 700), h2 = hash01(i + 740);
        fogBank(ctx, mod(h2 * 1000 + t * (4 + h * 7) - cam * (0.95 + (i % 3) * 0.1), W + 320) - 250, 240 + (i % 3) * 4, 150 + (i % 2) * 70, 18, '#bfeeee', 0.15 + 0.06 * Math.sin(t * 0.5 + i));
      }
    },
    arena: null,
  };
})();
