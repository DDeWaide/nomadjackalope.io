// ---------------------------------------------------------------------------
// Theme: a Siberian city at three in the morning, thirty below. Violet snow
// clouds, sodium lamps, tram wires, a frozen river. The wind blows to the left.
// ---------------------------------------------------------------------------
(function () {
  const FAR = 864, MID = 1536, FF = 0.12, MF = 0.42;
  // what the houses of the middle layer hide: [left, right, top], so that far lights do not shine through walls
  const WALLS = [[18, 326, 62], [556, 728, 176], [776, 902, 220], [966, 1086, 10], [1250, 1400, 190], [1312, 1336, 46]];
  function hidden(x, y, cam) {
    const m = mod(x + Math.round(cam * MF), MID);
    for (let i = 0; i < WALLS.length; i++) if (m >= WALLS[i][0] && m < WALLS[i][1] && y >= WALLS[i][2]) return true;
    return false;
  }
  const BEACONS = [[667, 90, 0], [667, 112, 0], [304, 133, 0.9], [250, 144, 1.4]];     // radio mast, two chimneys: far x, y, phase
  const MOUTHS = [[304, 117], [250, 128]];
  const LAMPS = [[430, 114, 0], [944, 114, 1], [1532, 122, 0]];                        // middle layer; the second one is failing

  THEMES.street = {
    assets: ['bg_street_far', 'bg_street_mid', 'fg_street', 'tiles_street', 'props_street'],
    layers: [{ img: 'bg_street_far', f: FF }, { img: 'bg_street_mid', f: MF, y: 0 }],
    front: [{ img: 'fg_street', f: 1.3, y: 0, a: 1 }],
    ambient: '#8a90cc',
    weather: 'snow',
    surface: 'snow',
    props: [
      { part: 'lamp', every: 13, light: { dx: 0, dy: -104, r: 96, col: '#ffb060', p: 0.95, flicker: 0.05 } },
      { part: 'tall', every: 34, light: { dx: 14, dy: -166, r: 120, col: '#ffa552', p: 0.9, flicker: 0.03 } },
      { part: 'kiosk', every: 40, light: { dx: 0, dy: -40, r: 64, col: '#ffcf7a', p: 0.8, flicker: 0.02 } },
      { part: 'stop', every: 42, light: { dx: 2, dy: -66, r: 66, col: '#bfe4ff', p: 0.7, flicker: 0.14 } },
      { part: 'birch', every: 22 }, { part: 'bench', every: 27 }, { part: 'bin', every: 30 },
      { part: 'wood', every: 34 }, { part: 'drift', every: 26 }, { part: 'car', every: 48 },
    ],
    back(ctx, cam, t) {
      const x0 = -mod(Math.round(cam * FF), FAR), m0 = -mod(Math.round(cam * MF), MID);
      for (let ox = x0; ox < W; ox += FAR) {
        // steam that keeps leaving the chimneys
        for (let c = 0; c < 2; c++) for (let i = 0; i < 5; i++) {
          const k = mod(t * 0.07 + i / 5 + c * 0.37, 1), x = Math.round(ox + MOUTHS[c][0] - k * 96), y = Math.round(MOUTHS[c][1] - k * 34 - Math.sin(k * 7 + i) * 3), s = 3 + Math.round(k * 11);
          if (x < -20 || x > W || hidden(x + 4, y, cam)) continue;
          ctx.globalAlpha = 0.3 * (1 - k) * Math.min(1, k * 8);
          R(ctx, x, y - (s >> 1), s + 3, s, '#8d92cf'); R(ctx, x + 2, y - (s >> 1) - 1, s - 1, 1, '#c3c7f2');
        }
        ctx.globalAlpha = 1;
        // warning lights
        for (let i = 0; i < BEACONS.length; i++) {
          const b = BEACONS[i], x = Math.round(ox + b[0]);
          if (x < -12 || x > W + 12 || hidden(x, b[1], cam)) continue;
          if (REDUCED || mod(t + b[2], 2.6) < 1.1) { glow(ctx, x, b[1], 12, '#ff3b4e', 0.75); R(ctx, x, b[1], 1, 1, '#ffd0c8'); } else R(ctx, x, b[1], 1, 1, '#7d1c34');
        }
      }
      for (let ox = m0; ox < W; ox += MID) {
        for (let i = 0; i < LAMPS.length; i++) {
          const q = LAMPS[i], x = ox + q[0];
          if (x < -60 || x > W + 60) continue;
          const bad = q[2] && !REDUCED && hash01(Math.floor(t * 11) + i) < 0.22;
          glow(ctx, x, q[1], 48, '#ff9a3c', bad ? 0.1 : 0.34); glow(ctx, x, q[1], 12, '#ffc27a', bad ? 0.12 : 0.42);
        }
        // someone stands at the window for a while, then does not
        const wx = ox + 83, k = mod(t, 19);
        if (wx > -20 && wx < W && k > 6 && k < 13) {
          const s = k < 6.4 || k > 12.6 ? 1 : 0;
          R(ctx, wx + 3 + s, 99, 3, 3, '#2a1720'); R(ctx, wx + 2 + s, 102, 5, 7, '#2a1720');
        }
      }
    },
    frontFx(ctx, cam, t) {
      // veils of loose snow that the wind drags along the ground
      for (let i = 0; i < 9; i++) {
        const h = hash01(i + 900), h2 = hash01(i + 950), len = 22 + Math.round(h * 46), x = Math.round(mod(h2 * 1100 - t * (52 + h * 66) - cam, W + 180) - 90), y = 247 + (i % 4) * 3;
        ctx.globalAlpha = 0.1 + 0.16 * h2;
        R(ctx, x, y, len, 1, '#e8efff'); R(ctx, x + 6, y + 1, len - 4, 1, '#c9d6f5');
      }
      ctx.globalAlpha = 1;
    },
    arena: null,
  };
})();
