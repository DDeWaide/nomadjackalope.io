// ---------------------------------------------------------------------------
// Theme: the room with nine screens (boss room). Cables like veins, one magenta
// lamp, a chair turned to the wall. The light follows the fight: every screen
// throws its glow on the desk and the floor, and a taped one throws none. The
// fight itself is in 08i_screens_sim.js and 16k_boss_screens.js.
// ---------------------------------------------------------------------------
// A shaking room moves a few pixels aside. The gap it leaves is filled with the border of its own picture.
function arenaEdges(g, name, ox, oy) {
  if (ox > 0) drawImg(g, name, 0, oy, { src: [0, 0, 1, H], w: ox, h: H }); else if (ox < 0) drawImg(g, name, W + ox, oy, { src: [W - 1, 0, 1, H], w: -ox, h: H });
  if (oy > 0) drawImg(g, name, ox, 0, { src: [0, 0, W, 1], w: W, h: oy }); else if (oy < 0) drawImg(g, name, ox, H + oy, { src: [0, H - 1, W, 1], w: W, h: -oy });
}
(function () {
  // Two skins: the night of tape 008, and the nine copies of episode 011, where a string of lights still hangs over the wall.
  const SKINS = {
    eyes: { art: 'arena_eyes', ambient: '#a29bcb', glow: '#9fb2ff', lamp: '#ff4fa0', lampLight: '#ff5fae', lampHot: '#ffa6d6', lampOff: '#3a1028', haze: '#6f4fd6', mist: '#8468e0', vein: ['#9a6cff', '#8a62d8', '#cdb4ff'], led: ['#1d1530', '#b65cff'], rope: ['#120e19', '#5b4f78', '#2f2938', '#8579a0'], dust: ['#ff9ccb', '#b9b2ff'] },
    copies: { art: 'arena_copies', ambient: '#9db0b4', glow: '#ffc27a', lamp: '#ff8a3c', lampLight: '#ff9a4a', lampHot: '#ffd9a6', lampOff: '#33190a', haze: '#2f7f84', mist: '#4f9a9c', vein: ['#5fd0c8', '#3f9f9a', '#c8fff2'], led: ['#0e1c20', '#7dffb0'], rope: ['#0b1416', '#4a6a70', '#26363a', '#7fa0a6'], dust: ['#ffd0a0', '#b8e0e0'] },
  };
  // Where light runs through the cables, screen px, traced on the picture. Speed below zero: up and out of the room.
  const VEINS = [
    { p: [[400, 0], [400, 60], [399, 110], [401, 130], [401, 152], [398, 167], [394, 177], [389, 181]], v: -74, every: 3.7 },
    { p: [[413, 0], [413, 165], [411, 180], [407, 192], [402, 200], [400, 208], [400, 219]], v: 92, every: 5.3 },
    { p: [[445, 0], [445, 215], [444, 232], [441, 244]], v: -118, every: 6.1 },
    { p: [[82, 0], [82, 155], [84, 168], [88, 177], [92, 181]], v: -80, every: 4.4 },
    { p: [[37, 0], [37, 140], [39, 170], [41, 195], [44, 215], [49, 226]], v: 104, every: 5.9 },
    { p: [[189, 26], [189, 219]], v: 66, every: 4.1 },
    { p: [[289, 26], [289, 219]], v: 66, every: 4.9 },
  ];
  VEINS.forEach((c) => { c.at = [0]; for (let i = 1; i < c.p.length; i++) c.at.push(c.at[i - 1] + Math.hypot(c.p[i][0] - c.p[i - 1][0], c.p[i][1] - c.p[i - 1][1])); c.len = c.at[c.at.length - 1]; });
  const LAMP = [83, 208];
  const make = (K) => {
  const GLOW = K.glow, PINK = K.lamp;
  const LIGHTS = [{ x: 86, y: 220, r: 128, col: K.lampLight, p: 0.95 }, { x: 240, y: 170, r: 250, col: GLOW, p: 0.15 }];          // for the light buffer, screen px: the lamp, the wall
  // How much light screen i gives, 0..1. Without a fight going on they are all on.
  function lit(i) {
    const st = G.scene && G.scene.st, b = st && st.boss;
    if (!b || !(THEMES[G.scene.def && G.scene.def.theme] || {}).wall) return 1;
    if (b.state === 'down') return i === b.last && (b.t < 0.55 || b.t > 1.45) ? 0.8 + 0.2 * Math.sin(G.t * 1.5) : 0;       // the last one: he is asleep, it breathes
    return (b.dark || 0) & (1 << i) ? 0 : 1;
  }
  function pulse(g, c, t, k, a) {                                // a spark of light on its way through a cable, with a short tail
    const run = mod(t + k * 1.7, c.every) * Math.abs(c.v);
    if (run > c.len + 14) return;
    for (let q = 0; q < 4; q++) {
      const d = c.v > 0 ? run - q * 3 : c.len - run + q * 3;
      if (d < 0 || d > c.len) continue;
      let i = 1;
      while (i < c.at.length - 1 && c.at[i] < d) i++;
      const u = (d - c.at[i - 1]) / (c.at[i] - c.at[i - 1]), x = Math.round(lerp(c.p[i - 1][0], c.p[i][0], u)), y = Math.round(lerp(c.p[i - 1][1], c.p[i][1], u));
      if (!q) glow(g, x, y, 6, K.vein[0], 0.32 * a);
      g.globalAlpha = a * (0.7 - q * 0.16); R(g, x, y - 1, 1, 3, q ? K.vein[1] : K.vein[2]);
    }
    g.globalAlpha = 1;
  }
  return {
    wall: true,                                                  // nine screens hang here
    assets: [K.art, 'tiles_eyes'],
    layers: [], front: [], props: [],
    ambient: K.ambient,
    weather: null,
    surface: 'metal',
    lights: LIGHTS,
    back(g, cam, t) {
      const ox = -cam, oy = shakeY(), m = Assets.meta(K.art) || {};
      let on = 0;
      arenaEdges(g, K.art, ox, oy);
      g.save(); g.translate(ox, oy);
      // haze hangs between the racks
      for (let i = 0; i < 5; i++) {
        const h = hash01(i + 2100), h2 = hash01(i + 2150), w = 170 + (i % 3) * 50, x = mod(h * 900 + t * (3 + h2 * 5) * (i & 1 ? 1 : -1), W + w) - w, y = 96 + (i % 3) * 40 + Math.sin(t * 0.21 + i * 2) * 8;
        fogBank(g, x, y, w, 58, K.haze, 0.10 + 0.04 * Math.sin(t * 0.4 + i * 1.7));
      }
      // what the screens throw on the desk and the floor, column by column
      g.save(); g.beginPath(); g.rect(-8, 219, W + 16, 38); g.clip();
      for (let c = 0; c < 3; c++) {
        const a = lit(c), b = lit(c + 3), d = lit(c + 6), flick = REDUCED ? 1 : 0.92 + 0.08 * Math.sin(t * 9.1 + c * 2.1) * Math.sin(t * 2.3 + c), k = (0.3 * a + 0.5 * b + 1.2 * d) * 0.5 * flick, x = 140 + c * 100;
        on += a + b + d;
        if (k <= 0) continue;
        glow(g, x, 221, 56, GLOW, 0.13 * k); glow(g, x, 254, 40, GLOW, 0.10 * k);
        g.globalCompositeOperation = 'lighter';                  // the polished panels give it back
        for (let y = 249; y < 256; y++) { const w = 74 + (y - 249) * 3; g.globalAlpha = k * (0.03 + 0.09 * hash01(y * 7 + c * 31 + Math.floor(t * 5))); R(g, x - (w >> 1), y, w, 1, GLOW); }
        g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
      }
      g.restore();
      on /= 9; LIGHTS[1].p = 0.15 * on;
      // little lamps on the racks, each in its own rhythm
      const L = m.leds || [];
      for (let i = 0; i < L.length; i++) {
        const q = L[i], n = Math.floor(t * (0.7 + hash01(i * 5 + 3) * 1.9) + hash01(i) * 9);
        if (!REDUCED && hash01(n * 13 + i * 101) < 0.38) { g.globalAlpha = 0.78; R(g, q[0], q[1], q[2], q[3], K.led[0]); g.globalAlpha = 1; } else if (q[2] * q[3] > 1) glow(g, q[0] + q[2] / 2, q[1] + q[3] / 2, 7, K.led[1], 0.35);
      }
      // the ledges hang on steel ropes, wherever his floor plan has them
      const lv = G.scene && G.scene.lv;
      if (lv && lv.tiles && lv.w === 15) for (let k = 0; k < 2; k++) if (lv.tiles[6 * lv.w + (k ? 12 : 2)] === T_ONEWAY) {
        const x = k ? 390 : 88;
        R(g, x, 0, 2, 192, K.rope[0]); R(g, x + (k ? 1 : 0), 0, 1, 192, K.rope[1]); R(g, x - 1, 184, 4, 8, K.rope[2]); R(g, x - 1, 184, 4, 1, K.rope[3]);
      }
      // the wall talks through its cables; the fewer screens, the less it has to say
      for (let i = 0; i < VEINS.length; i++) if (on * 7.4 > i) pulse(g, VEINS[i], t, i, REDUCED ? 0.5 : 0.85);
      // the lamp has a loose contact
      const n = Math.floor(t * 13), k = !REDUCED && hash01(n) < 0.035 ? 0.4 : 1;
      LIGHTS[0].p = 0.95 * k;
      if (k < 1) { g.globalAlpha = 0.55; R(g, 77, 205, 9, 7, K.lampOff); g.globalAlpha = 1; }
      glow(g, LAMP[0], LAMP[1] + 1, 13, K.lampHot, 0.45 * k); glow(g, LAMP[0] + 6, LAMP[1] + 14, 40, PINK, (0.15 + 0.02 * Math.sin(t * 3.1)) * k); glow(g, 82, 253, 16, PINK, 0.2 * k);
      if (m.bulbs) drawBulbs(g, m.bulbs, 0, 0, 0, t, 0.35 + 0.65 * on);        // a string of lights, if the picture has one: it dims with the wall
      g.restore();
    },
    frontFx(g, cam, t) {
      for (let i = 0; i < 4; i++) {                              // a low mist over the floor panels
        const h = hash01(i + 2200), h2 = hash01(i + 2250);
        fogBank(g, mod(h2 * 900 + t * (4 + h * 5) * (i & 1 ? -1 : 1), W + 300) - 250 - cam, 236 + (i % 3) * 5, 190 + (i % 2) * 60, 22, K.mist, 0.10 + 0.04 * Math.sin(t * 0.5 + i));
      }
      for (let i = 0; i < 26; i++) {                             // dust: pink near the lamp, blue in the light of the wall
        const h = hash01(i + 2300), h2 = hash01(i + 2350), x = Math.round(mod(h * W + t * (2 + h2 * 5) * (h2 > 0.5 ? 1 : -1), W)), y = Math.round(100 + h2 * 150 + Math.sin(t * 0.5 + i * 1.3) * 8), near = Math.max(0, 1 - Math.hypot(x - LAMP[0], y - LAMP[1]) / 60);
        g.globalAlpha = (0.12 + 0.20 * (0.5 + 0.5 * Math.sin(t * 0.9 + i * 2))) * (1 + near);
        R(g, x, y, 1, 1, near > 0.15 ? K.dust[0] : K.dust[1]);
      }
      g.globalAlpha = 1;
    },
    arena: K.art,
  };
  };
  THEMES.eyes = make(SKINS.eyes); THEMES.copies = make(SKINS.copies);
})();
