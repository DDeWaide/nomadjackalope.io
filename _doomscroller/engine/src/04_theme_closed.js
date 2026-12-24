// ---------------------------------------------------------------------------
// Theme: a fenced city that is on no map, in snow, played by torchlight. What
// burns by itself (stack lamps, three windows) is drawn again after the dark.
// ---------------------------------------------------------------------------
(function () {
  const FAR = 864, MID = 1760, FF = 0.12, MF = 0.42;
  // red lamps on the cooling towers, the stacks, the dome and the water tower: far x, y, group (one group blinks together)
  const LAMPS = [[205, 74, 0], [221, 72, 0], [248, 72, 0], [263, 74, 0], [296, 77, 1], [310, 75, 1], [337, 75, 1], [351, 77, 1], [418, 53, 2], [427, 53, 2], [423, 82, 2], [423, 110, 2],
    [448, 55, 3], [457, 55, 3], [452, 84, 3], [452, 110, 3], [478, 56, 4], [487, 56, 4], [483, 85, 4], [483, 111, 4], [569, 87, 5], [713, 110, 6]];
  const ROOMS = [[356, 164], [509, 163], [558, 164]];                                 // somebody lives here. Three somebodies.
  const MOUTHS = [[234, 70], [324, 73]];
  const WALLS = [[406, 512, 92], [566, 905, 150], [1083, 1147, 164], [935, 1330, 199], [1245, 1430, 142], [1405, 1742, 172]];   // what the middle layer hides: left, right, top
  function hidden(x, y, cam) {
    const m = mod(x + Math.round(cam * MF), MID);
    for (let i = 0; i < WALLS.length; i++) if (m >= WALLS[i][0] && m < WALLS[i][1] && y >= WALLS[i][2]) return true;
    return false;
  }
  function lampOn(g, t) { return REDUCED || mod(t + g * 0.37, 2.8) < 1.5; }

  THEMES.closed = {
    assets: ['bg_closed_far', 'bg_closed_mid', 'fg_closed', 'tiles_closed', 'props_closed'],
    layers: [{ img: 'bg_closed_far', f: FF }, { img: 'bg_closed_mid', f: MF, y: 0 }],
    front: [{ img: 'fg_closed', f: 1.3, y: 0, a: 1 }],
    ambient: '#98a6c8',
    weather: 'snow',
    surface: 'snow',
    props: [
      { part: 'lamp', every: 19 }, { part: 'birch', every: 22 }, { part: 'barrels', every: 26 }, { part: 'radsign', every: 29 }, { part: 'speaker', every: 35 },
      { part: 'mosaic', every: 46 }, { part: 'barrier', every: 49 }, { part: 'sentry', every: 44 }, { part: 'bollards', every: 33 }, { part: 'pipes', every: 39 },
      { part: 'drift', every: 30 }, { part: 'bench', every: 38 }, { part: 'sandbags', every: 36 }, { part: 'phone', every: 48 },
    ],
    back(ctx, cam, t) {
      const x0 = -mod(Math.round(cam * FF), FAR);
      for (let ox = x0; ox < W; ox += FAR) {
        // the towers keep steaming: whatever happened, it did not happen here
        for (let c = 0; c < 2; c++) for (let i = 0; i < 6; i++) {
          const k = mod(t * 0.045 + i / 6 + c * 0.4, 1), x = Math.round(ox + MOUTHS[c][0] - 16 - k * 60 + Math.sin(k * 8 + i) * 4), y = Math.round(MOUTHS[c][1] - 4 - k * 66), s = 10 + Math.round(k * 22);
          if (x < -40 || x > W + 10 || hidden(x + 10, y, cam)) continue;
          ctx.globalAlpha = 0.13 * (1 - k) * Math.min(1, k * 7);
          R(ctx, x, y - (s >> 1), s + 6, s, '#a3a9bd'); R(ctx, x + 4, y - (s >> 1) - 3, s - 3, 3, '#c6cbdb');
        }
        ctx.globalAlpha = 1;
      }
    },
    // After the darkness: only what makes its own light. Optional extras as in the servers theme: his feet (screen px)
    // and covered(x, y) = true where a prop or a tile stands in front.
    glowFx(ctx, cam, t, hx, hy, covered) {
      const cut = (x, y) => (hx !== undefined && x > hx - 13 && x < hx + 13 && y > hy - 58 && y < hy) || (covered ? covered(x, y) : false);
      const x0 = -mod(Math.round(cam * FF), FAR), m0 = -mod(Math.round(cam * MF), MID);
      for (let ox = x0; ox < W; ox += FAR) {
        for (let i = 0; i < LAMPS.length; i++) {
          const q = LAMPS[i], x = ox + q[0];
          if (x < -8 || x > W + 8 || hidden(x, q[1], cam) || cut(x, q[1])) continue;
          if (lampOn(q[2], t)) { R(ctx, x, q[1], 2, 2, '#ff5a4e'); if (i % 4 === 1 || q[2] > 4) glow(ctx, x, q[1], 14, '#ff2f3a', 0.4); } else R(ctx, x, q[1], 2, 1, '#5a1420');
        }
        for (let i = 0; i < ROOMS.length; i++) {
          const x = ox + ROOMS[i][0], y = ROOMS[i][1];
          if (x < -12 || x > W + 12 || hidden(x, y, cam) || cut(x, y)) continue;
          if (i === 1 && !REDUCED && mod(t, 23) > 20) continue;                       // the middle one goes dark for three seconds
          R(ctx, x - 2, y - 2, 4, 5, '#ffd27a'); R(ctx, x - 2, y, 4, 1, '#7a5a2a'); glow(ctx, x, y, 14, '#ffb347', 0.35);
        }
      }
      // the locomotive has no driver and no battery. Its headlight tries anyway.
      const k = mod(t, 29);
      if (!REDUCED && k > 24 && k < 25.1 && hash01(Math.floor(t * 14)) > 0.4) for (let ox = m0; ox < W; ox += MID) {
        const x = ox + 896;
        if (x > -120 && x < W + 60 && !cut(x, 164)) { glow(ctx, x, 164, 40, '#ffe2a0', 0.5); R(ctx, x - 3, 160, 6, 9, '#fff3cf'); }
      }
    },
    frontFx(ctx, cam, t) {
      for (let i = 0; i < 7; i++) {                                                   // loose snow running along the ground
        const h = hash01(i + 830), h2 = hash01(i + 870), len = 20 + Math.round(h * 44), x = Math.round(mod(h2 * 1100 - t * (40 + h * 52) - cam, W + 160) - 80), y = 247 + (i % 4) * 3;
        ctx.globalAlpha = 0.05 + 0.08 * h2;
        R(ctx, x, y, len, 1, '#dfe8f7'); R(ctx, x + 6, y + 1, len - 4, 1, '#b9c8e2');
      }
      ctx.globalAlpha = 1;
    },
    arena: null,
  };
})();
