// ---------------------------------------------------------------------------
// Theme: an airport terminal on the night every plane was stopped. A leaning wall
// of glass, the apron behind it in fog, a floor so polished that it shows both
// again, upside down. What moves outside is drawn between the far layer and the
// hall, so the hall hides it by itself: that is why back() draws the hall.
// ---------------------------------------------------------------------------
(function () {
  const FAR = 900, MID = 1980, FF = 0.12, MF = 0.42, GLASS = 219, FLOOR = 226, SQUEEZE = 3.7, HALL = { img: 'bg_gate_mid', f: MF };
  // red beacons on fins, roofs, masts and the tower: far x, y, seconds per turn, phase. No two of them agree.
  const BEACONS = [[2, 131, 2.3, 0], [58, 131, 2.9, 0.4], [169, 161, 2.1, 1.3], [192, 88, 3.4, 0.2], [287, 131, 2.6, 1.9], [404, 161, 2.2, 0.7], [574, 161, 3.1, 1.1], [626, 45, 1.7, 0.5], [674, 131, 2.4, 1.6], [772, 88, 3.7, 2.4], [794, 161, 2.7, 0.9]];
  // the blue lights along the taxiway, near row
  const TAXI = [12, 53, 98, 199, 285, 329, 411, 460, 502, 555, 633, 676, 761, 862];
  const BOARD = { x: 710, y: 62, dx: 5.72, dy: 8.05, cols: 50, rows: 6 };           // the first cell of the departure board and the way to the next one
  const TUBES = [429, 1089];                                                         // two of the fifteen ceiling lamps still try
  const BAYS = [[36, 336], [638, 1066], [1098, 1398], [1762, 1990]];                 // where the wall is glass

  function streak(ctx, x, y, w, col, a) { if (a <= 0 || x > W || x + w < 0) return; ctx.globalAlpha = a; R(ctx, Math.round(x), y, w, 1, col); ctx.globalAlpha = 1; }

  // ---- out on the apron ----------------------------------------------------------------
  function outside(ctx, cam, t, ox) {
    // up there they go round and round: 3,100 of them, and nowhere to put them
    for (let i = 0; i < 6; i++) {
      const a = (REDUCED ? 0 : t * (0.05 + i * 0.006)) + i * 1.9, x = Math.round(ox + 420 + (i % 3) * 60 + Math.cos(a) * (190 + i * 34)), y = Math.round(72 + (i % 3) * 13 + Math.sin(a) * (7 + i * 2));
      if (x < 0 || x > W) continue;
      ctx.globalAlpha = 0.75; R(ctx, x, y, 1, 1, '#d9e8ff');
      if (REDUCED || mod(t * 0.9 + i * 0.37, 1) < 0.16) { R(ctx, x + (Math.sin(a) > 0 ? 2 : -2), y, 1, 1, '#ff5a4e'); glow(ctx, x, y, 6, '#ff3b30', 0.3); }
    }
    ctx.globalAlpha = 1;
    // the tower: one floor awake, somebody walks up and down in it
    glow(ctx, ox + 627, 72, 26, '#ffa63d', 0.4);
    if (ox + 640 > 0 && ox + 610 < W) {
      const k = REDUCED ? 0.3 : Math.abs(mod(t * 0.045, 2) - 1), wx = Math.round(ox + 618 + 17 * ease(k));
      R(ctx, wx, 70, 2, 5, '#2a1708');
    }
    // the taxiway lights. Now and then something that is not there rolls past them
    const roll = REDUCED ? -99 : 960 - mod(t, 17) * 150;
    for (let i = 0; i < TAXI.length; i++) {
      const x = ox + TAXI[i], near = 1 - Math.min(1, Math.abs(TAXI[i] - roll) / 70);
      if (x < -16 || x > W + 16) continue;
      glow(ctx, x, 202, near > 0 ? 18 : 9, '#4fa8ff', 0.32 + 0.45 * near);
      if (near > 0) R(ctx, x, 201, 2, 2, '#e6f4ff');
      for (let k = 0; k < 3; k++) {                                       // and their light trembles in the wet
        const h = REDUCED ? 0.5 : hash01(i * 7 + k * 3 + Math.floor(t * 5 + i) * 31);
        streak(ctx, x - (h > 0.6 ? 1 : 0), 207 + k * 4, h > 0.8 ? 3 : 2, '#4fa8ff', 0.15 + 0.4 * h + 0.3 * near);
      }
    }
    for (let i = 0; i < BEACONS.length; i++) {
      const b = BEACONS[i], x = ox + b[0], y = b[1];
      if (x < -16 || x > W + 16) continue;
      const k = REDUCED ? 0.7 : Math.pow(Math.max(0, Math.sin((t / b[2] + b[3]) * 6.2832)), 3);       // it turns: it swells and is gone
      R(ctx, x, y, 2, 2, k > 0.25 ? '#ff7a66' : '#5a1a22');
      if (k < 0.05) continue;
      glow(ctx, x + 1, y + 1, 15, '#ff2f2a', 0.75 * k);
      streak(ctx, x - 1, 199, 3, '#ff4a3a', 0.5 * k); streak(ctx, x, 204, 2, '#ff4a3a', 0.4 * k); streak(ctx, x - 1, 211, 3, '#ff4a3a', 0.3 * k);
      const my = Math.round(FLOOR + (GLASS + 3 - y) / SQUEEZE);
      if (my < 252) streak(ctx, x - 1, my, 4, '#ff5a48', 0.5 * k);        // once more in the floor of the hall
    }
    // a tug crawls along the apron. It has been on its way since the afternoon
    const tx = ox + mod(REDUCED ? 330 : t * 6.5 + 330, FAR), on = REDUCED ? 0.6 : Math.pow(Math.max(0, Math.sin(t * 5.2)), 2);
    if (tx > -40 && tx < W + 40) {
      const x = Math.round(tx);
      R(ctx, x - 6, 194, 12, 3, '#0a0f18'); R(ctx, x + 1, 192, 3, 2, '#0a0f18'); R(ctx, x - 5, 197, 2, 1, '#05070c'); R(ctx, x + 3, 197, 2, 1, '#05070c');
      R(ctx, x + 6, 195, 2, 1, '#fff0c8'); glow(ctx, x + 13, 197, 9, '#ffe2a8', 0.3);
      R(ctx, x + 2, 190, 2, 2, on > 0.3 ? '#ffc46a' : '#7a4a16'); glow(ctx, x + 3, 191, 16, '#ff9a2e', 0.2 + 0.6 * on);
      for (let k = 0; k < 4; k++) streak(ctx, x + 1 + (k & 1), 200 + k * 4, 3, '#ffa640', (0.18 + 0.4 * on) * (1 - k * 0.2));
    }
  }

  // ---- in the hall ----------------------------------------------------------------------
  function board(ctx, m0, t) {
    const x0 = m0 + BOARD.x;
    if (x0 > W || x0 + 290 < 0) return;
    // dead cells that still twitch: a row clatters through, and settles on nothing
    const n = Math.floor(t / 7), row = Math.floor(hash01(n * 5 + 2) * BOARD.rows), front = mod(t, 7) * 46;
    if (!REDUCED) for (let k = 0; k < 9; k++) {
      const c = Math.floor(front) - k * (1 + (k & 1));
      if (c < 0 || c >= BOARD.cols || hash01(c + n * 91) < 0.25) continue;
      const x = Math.round(x0 + c * BOARD.dx) - 2, y = Math.round(BOARD.y + row * BOARD.dy) - 2;
      ctx.globalAlpha = 0.9 - k * 0.09; R(ctx, x, y, 4, 2, '#4d5b70'); R(ctx, x, y + 3, 4, 2, '#232c3a');
    }
    ctx.globalAlpha = 1;
    for (let i = 0; i < 7; i++) {                                         // seven amber dots that cannot decide
      const p = 5 + i * 0.83, s = REDUCED ? i : Math.floor(t / p + i * 0.31), k = REDUCED ? 0.5 : mod(t / p + i * 0.31, 1);
      if (k < 0.05 || (k < 0.12 && hash01(Math.floor(t * 20) + i) < 0.5)) continue;
      const x = Math.round(x0 + Math.floor(hash01(s * 13 + i * 7) * BOARD.cols) * BOARD.dx), y = Math.round(BOARD.y + Math.floor(hash01(s * 29 + i * 3 + 1) * BOARD.rows) * BOARD.dy);
      R(ctx, x - 1, y - 1, 2, 2, '#ffc266'); glow(ctx, x, y, 9, '#ff9a2e', 0.55);
    }
    for (let i = 0; i < 4; i++) streak(ctx, x0 + 70 + i * 42 + (REDUCED ? 0 : Math.sin(t * 0.7 + i * 2) * 5), 233 + (i * 5) % 14, 14 + (i % 3) * 7, '#c98a3e', 0.13);
  }
  function inside(ctx, cam, t, m0) {
    const x = m0 + 468;                                                   // the gate. It is always the same gate
    if (x > -60 && x < W + 60) {
      const off = !REDUCED && hash01(Math.floor(t * 11)) < (mod(t, 9) < 1.1 ? 0.5 : 0.015);
      glow(ctx, x, 131, 44, '#ff9a2e', off ? 0.1 : 0.24);
      txt(ctx, 'GATE 13', x, 137, 'ui', off ? '#5c3a14' : '#ffb347', { align: 'c' });
      for (let i = 0; i < 3; i++) streak(ctx, x - 26 + i * 15, 232 + i * 5, 24 - i * 4, '#d08a36', off ? 0.05 : 0.16);
      R(ctx, m0 + 534, 206, 1, 1, REDUCED || mod(t, 2) < 0.2 ? '#ff5a4e' : '#4a1218');
    }
    const lx = m0 + 1717;                                                 // the carousel's lamp turns, the belt does not
    if (lx > -40 && lx < W + 40) { const k = REDUCED ? 0.5 : Math.pow(Math.max(0, Math.sin(t * 4.1)), 2); glow(ctx, lx, 175, 32, '#ff9a2e', 0.18 + 0.5 * k); streak(ctx, lx - 16, 240, 30, '#d08a36', 0.1 + 0.2 * k); }
    const ex = m0 + 1156;                                                 // the escalator stopped, and says so
    if (ex > -20 && ex < W + 20) glow(ctx, ex, 238, 11, '#ff2f2a', REDUCED ? 0.4 : 0.2 + 0.4 * Math.max(0, Math.sin(t * 1.9)));
    for (let i = 0; i < TUBES.length; i++) {
      const q = m0 + TUBES[i], c = mod(t + i * 4.3, 9 + i * 4);
      if (q < -90 || q > W + 20 || REDUCED || c > 1.6 || hash01(Math.floor(t * 17) + i * 9) < 0.5) continue;
      R(ctx, q, 15, 66, 2, '#dcecff'); glow(ctx, q + 16, 17, 30, '#8fc0ff', 0.4); glow(ctx, q + 50, 17, 30, '#8fc0ff', 0.4); glow(ctx, q + 33, 30, 70, '#6fa4e6', 0.16);
      for (let k = 0; k < 3; k++) streak(ctx, q + 6 + k * 14, 231 + k * 6, 40 - k * 9, '#a9cdf5', 0.3);
    }
  }
  // The two signs under the ceiling hang blank in the painting. They show the way: 13 is to the left, and 13 is to the right.
  const SIGNS = [121, 1841], HALVES = {}, JET = ['....##.....', '.....##....', '#....###...', '##...####..', '###########', '###########', '##...####..', '#....###...', '.....##....', '....##.....'];
  function signHalf(d, bg, top, col) {                                    // painted once. d: which way its arrow points
    if (HALVES[col]) return HALVES[col];
    const c = HALVES[col] = makeCanvas(63, 16), g = c.getContext('2d'), a = d < 0 ? 6 : 56, p = d < 0 ? 17 : 35;
    R(g, 0, 0, 63, 16, bg); R(g, 0, 0, 63, 1, top);
    for (let i = 0; i < 5; i++) { R(g, a - d * i, 7 - i, 2, 1, col); R(g, a - d * i, 8 + i, 2, 1, col); } R(g, d < 0 ? a + 1 : a - 7, 7, 8, 2, col);
    JET.forEach((row, j) => { for (let i = 0; i < 11; i++) if (row[i] === '#') R(g, d < 0 ? p + 10 - i : p + i, 3 + j, 1, 1, col); });
    txt(g, '13', d < 0 ? 38 : 14, 3, 'ui', col);
    return c;
  }
  function signs(ctx, t, m0) {
    for (let i = 0; i < SIGNS.length; i++) {
      const x = m0 + SIGNS[i], off = !REDUCED && hash01(Math.floor(t * 12) + i * 57) < (mod(t + i * 6, 13) < 0.8 ? 0.5 : 0.01);
      if (x > W + 40 || x + 170 < 0) continue;
      ctx.drawImage(signHalf(-1, '#0b2a56', '#18467f', '#9dbce8'), x, 67); ctx.drawImage(signHalf(1, '#0a0b10', '#1a1d28', off ? '#5c3a14' : '#f0a43c'), x + 67, 67);
      glow(ctx, x + 31, 75, 34, '#5b95e0', 0.12); glow(ctx, x + 98, 75, 34, '#ff9a2e', off ? 0.04 : 0.14);
    }
  }
  // long slow lights sliding over the stone. The nearer to him, the faster they pass, as on any floor
  function sheen(ctx, cam, t) {
    for (let i = 0; i < 15; i++) {
      const h = hash01(i + 1301), h2 = hash01(i + 1351), y = 228 + (i * 7) % 27, f = lerp(MF, 0.98, (y - FLOOR) / 30), w = 22 + Math.round(h * 54);
      const x = mod(h2 * 2300 - cam * f + (REDUCED ? 0 : t * (3 + h * 7) * (i & 1 ? 1 : -1)), W + 320) - 160;
      streak(ctx, x, y, w, '#a9c8ee', 0.05 + 0.1 * h2); streak(ctx, x + w * 0.3, y, Math.round(w * 0.4), '#dcebff', 0.05 + 0.09 * h);
    }
  }

  // Not the same holiday at every gate: every second and third light box shows another picture. Laid over the finished ground.
  function posters(g, V, cam) {
    const L = V.posters || (V.posters = V.props.filter((p) => p.part === 'lightbox'));
    for (let i = 0; i < L.length; i++) { const x = L[i].x - cam; if (i % 3 && x > -20 && x < W + 20) drawPart(g, 'props_gate', 'poster' + i % 3, x, GROUND_Y - 11); }
  }

  THEMES.gate = {
    assets: ['bg_gate_far', 'bg_gate_mid', 'fg_gate', 'tiles_gate', 'props_gate'],
    layers: [{ img: 'bg_gate_far', f: FF }],                              // the hall itself follows in back()
    front: [{ img: 'fg_gate', f: 1.3, y: 0, a: 1 }],
    ambient: '#93a6cc',
    weather: null,
    surface: 'tile', platSurface: 'metal',
    // Seats, ropes and suitcases are not among them: here those are blocks one can stand on (drawGateBlock).
    props: [
      { part: 'lightbox', every: 31, light: { dx: -3, dy: -44, r: 80, col: '#ffe0c0', p: 0.42, flicker: 0.12 } },          // a holiday nobody flies to any more
      { part: 'kiosk', every: 37, light: { dx: 0, dy: -50, r: 38, col: '#4fa8ff', p: 0.8, flicker: 0.03 } },
      { part: 'polisher', every: 61, light: { dx: 13, dy: -38, r: 44, col: '#ff9f36', p: 0.85, flicker: 0.3 } },
      { part: 'detector', every: 57, light: { dx: 0, dy: -83, r: 34, col: '#ff3b3b', p: 0.75, flicker: 0 } },
      { part: 'tug', every: 79, light: { dx: -37, dy: -53, r: 46, col: '#ff9f36', p: 0.85, flicker: 0.3 } },
      { part: 'plant', every: 43 }, { part: 'trolleys', every: 67 }, { part: 'trolley', every: 59 }, { part: 'wheelchair', every: 83 }, { part: 'bin', every: 47 }, { part: 'cups', every: 37 },
    ],
    lights(cam) {                                                         // the pale light that falls in through the glass, and does not reach the walls between
      for (let ox = -mod(Math.round(cam * MF), MID); ox < W; ox += MID) for (let i = 0; i < BAYS.length; i++) {
        const a = ox + BAYS[i][0], b = ox + BAYS[i][1], n = Math.round((b - a) / 150);
        for (let k = 0; k < n; k++) { const x = a + (k + 0.5) * (b - a) / n; if (x > -130 && x < W + 130) Light.point(x, 214, 150, '#7fa6e0', 0.24); }
      }
    },
    back(ctx, cam, t) {
      for (let ox = -mod(Math.round(cam * FF), FAR); ox < W; ox += FAR) outside(ctx, cam, t, ox);
      for (let i = 0; i < 5; i++) {                                       // fog drifts over the apron and takes the planes one by one
        const h = hash01(i + 900), h2 = hash01(i + 940), w = 250 + (i % 3) * 90;
        fogBank(ctx, mod(h2 * 1400 - (REDUCED ? 0 : t * (4 + h * 6)) - cam * (0.13 + 0.02 * i), W + w) - w, 142 + (i % 4) * 13, w, 44, '#7f9fc8', 0.17 + 0.06 * Math.sin(t * 0.3 + i * 1.7));
      }
      ctx.fillStyle = '#a9ccf5';
      for (let i = 0; i < 4; i++) {                                       // the glass itself: a few pale reflections that lean with it
        const x = Math.round(mod(i * 211 - cam * 0.3, W + 220)) - 120, w = 16 + (i % 3) * 13;
        ctx.globalAlpha = 0.045; ctx.beginPath(); ctx.moveTo(x, GLASS); ctx.lineTo(x + 36, 38); ctx.lineTo(x + 36 + w, 38); ctx.lineTo(x + w, GLASS); ctx.fill();
      }
      ctx.globalAlpha = 1;
      drawLoop(ctx, HALL, cam, 0);
      for (let ox = -mod(Math.round(cam * MF), MID); ox < W; ox += MID) { board(ctx, ox, t); signs(ctx, t, ox); inside(ctx, cam, t, ox); }
      sheen(ctx, cam, t);
    },
    frontFx(ctx, cam, t) {
      for (let i = 0; i < 12; i++) {                                      // dust, in light that nobody stands in
        const h = hash01(i + 1500), h2 = hash01(i + 1540), x = mod(h * 900 - cam * (0.6 + h2 * 0.5) + t * (2 + h * 4), W + 8) - 4, y = 96 + h2 * 146 + Math.sin(t * 0.4 + i * 1.3) * 8;
        ctx.globalAlpha = (0.12 + 0.2 * h2) * (0.6 + 0.4 * Math.sin(t * 1.1 + i * 2.1));
        R(ctx, Math.round(x), Math.round(y), 1, 1, '#cfe2ff');
      }
      ctx.globalAlpha = 1;
    },
    posters: posters,
    block: drawGateBlock,                                                 // the solid blocks of the crowd rule, see below
    arena: null,
  };

  // ---- how the ground is put together (see 03_tiles.js) ------------------------------------------
  HOLD.gate = ['rod', '#0b111c', '#34496a'];
  CLIFF.gate = ['#7fa0cc', 0.28];
  ROW_FALL.gate = [0.05, 0.1, 0.3];
  START_CLEAR.gate = ['lightbox', 'plant', 'polisher', 'tug'];
})();

// The solid blocks of the crowd rule, painted: q = [kind, from, to, row] out of lv.gate, for its tiles() view. dir: which way a belt runs.
// Returns false when there is no picture for it.
const GATE_ROWS = { 4: 'seats4', 5: 'seats5' };
function drawGateBlock(g, q, cam, t, dir) {
  const n = 'props_gate', x = q[1] * TPX - cam, y = q[3] * TPX, w = q[2] - q[1];
  if (x > W + 60 || x + w * TPX < -60) return true;
  if (!partSize(n, 'plane')[0]) return false;
  if (q[0] === 'plane' && w === 14) {
    drawPart(g, n, 'plane', x, y);
    if (REDUCED || mod(t, 1.9) < 0.3) glow(g, x + 256, y - 3, 13, '#ff2f2a', 0.8);
    return true;
  }
  if (q[0] === 'bridge' && w === 4) return drawPart(g, n, 'bridge', x, y);
  if (q[0] === 'seat' && GATE_ROWS[w]) return drawPart(g, n, GATE_ROWS[w], x, y);
  if (q[0] === 'rope' || q[0] === 'bags') { for (let k = 0; k < w; k++) drawPart(g, n, q[0], x + k * TPX, y); return true; }
  if (q[0] === 'belt' && q[3] === 7) {
    for (let k = 0; k < w; k++) drawPart(g, n, k ? (k === w - 1 ? 'belt_r' : 'belt_m') : 'belt_l', x + k * TPX, y);
    const s = REDUCED ? 0 : mod(t * 76 * (dir || 1), 6.4);                // its ridges run with it (38 units a second)
    g.globalAlpha = 0.5;
    for (let k = 1; k < w * 5 - 1; k++) R(g, Math.round(x + k * 6.4 + s), y + 2, 2, 8, k % 5 ? '#2c3648' : '#56657e');
    g.globalAlpha = 1;
    return true;
  }
  return false;
}
