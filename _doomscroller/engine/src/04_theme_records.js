// ---------------------------------------------------------------------------
// Theme: the records hall in the cellar (boss room of episode 10), New Year's Eve.
// Under the black board: two bands of cellar window, desks, shelves of boxes. At
// each wall a shredder, and a log without end runs down into it. Somebody hung up
// a paper chain and three golden balloons, and went home. After midnight the sky
// behind the bars goes off in colours. The fight is in 08j_board_sim.js and
// 08k_shred_sim.js, the board in 16l_boss_board.js. The room: art/ep10_records.py.
// ---------------------------------------------------------------------------
const REC = { feed: [0, 0], last: 0, dt: 0, wind: 0, fall: 0, bursts: [] };          // how far the logs have run, the clock, and where the loose strips are
// What goes off outside: [when, x, y, colour, size], seconds after the light changes. The first one is always early.
const REC_SHOW = [[0, 112, 188, 0, 46], [0.45, 372, 192, 1, 50], [0.8, 74, 193, 2, 40], [1.15, 418, 187, 3, 46], [1.4, 150, 194, 4, 52], [1.75, 338, 188, 0, 44], [2.05, 92, 187, 1, 56], [2.3, 398, 194, 2, 50], [2.55, 62, 190, 3, 44],
  [2.75, 328, 193, 4, 54], [3.0, 128, 189, 0, 50], [3.2, 412, 190, 1, 44], [3.45, 80, 191, 2, 58], [3.65, 356, 187, 3, 56], [3.85, 154, 188, 1, 46], [4.05, 386, 192, 0, 58], [4.3, 104, 190, 4, 60], [4.5, 330, 189, 2, 50], [4.75, 66, 188, 0, 54], [4.95, 420, 191, 4, 56], [5.2, 140, 190, 3, 58]];
const REC_FIRE = ['#ffd35a', '#ff5a6a', '#6affd0', '#7ab0ff', '#ff8ae0'];
const REC_STRIP = ['#e6e0cc', '#c4bfae', '#f6f1de', '#a9b2a8'];

// How bright the sky is right now, and in what colour: for the panes, the floor and the light.
function recShow(go) {
  const out = REC.bursts; out.length = 0;
  if (go < 0) return out;
  for (let i = 0; i < REC_SHOW.length; i++) { const q = REC_SHOW[i], t = go - q[0]; if (t >= 0 && t < 1.9) out.push(q, t); }
  return out;
}
function recBurst(g, x, y, t, col, r, seed) {                      // one of them, over the whole sky; the panes cut out what can be seen
  const n = 22, k = 1 - Math.exp(-t * 3.6), a = clamp((1.9 - t) * 1.2, 0, 1);
  if (t < 0.1) { glow(g, x, y, 14, '#ffffff', 0.6); R(g, x - 1, y - 1, 3, 3, '#ffffff'); }
  glow(g, x, y, r * 1.3, col, 0.3 * a * Math.max(0, 1 - t / 1.3));
  for (let i = 0; i < n; i++) {
    const h = hash01(i + seed * 37), b = i / n * 6.283 + h * 0.2, d = r * k * (i % 2 ? 1 : 0.62), cx = Math.cos(b), cy = Math.sin(b) * 0.72, dy = 7 * t * t;
    if (!REDUCED && t > 1 && hash01(i + Math.floor(t * 17) * 31) < 0.4) continue;          // it crackles as it dies
    const tail = Math.max(0, 1 - t * 1.1) * 0.5;                     // young sparks draw a line behind them
    g.globalAlpha = a; for (let q = 0; q < 4; q++) { const e = d * (1 - tail * q / 3); R(g, Math.round(x + cx * e), Math.round(y + cy * e + dy), q || i % 2 === 0 ? 1 : 2, q || i % 2 === 0 ? 1 : 2, q === 0 && t < 0.5 ? '#fffbe8' : col); if (tail <= 0) break; }
  }
  g.globalAlpha = 1;
}

(function () {
  const PANE = [];                                                // the openings, from the picture's notes
  function panes() { if (!PANE.length) { const r = (Assets.meta('arena_records') || {}).rects || {}; for (let i = 0; i < 8; i++) if (r['pane' + i]) PANE.push(r['pane' + i]); } return PANE; }
  function boss() { const s = G.scene, st = s && s.st; return st && st.boss && s.def && s.def.theme === 'records' ? st.boss : null; }
  function goOf(b) { return b && b.state === 'down' ? b.t - BRD_END.light : -1; }          // seconds of the new year
  const LIGHTS = [];
  function flick(t) { return !REDUCED && hash01(Math.floor(t * 12) + 5) < (mod(t, 8) < 1.1 ? 0.5 : 0.02) ? 0.3 : 1; }          // the lamp on the right has a loose bulb

  // The log: fan-fold paper with pale green bars, holes along both edges, a line of print now and then.
  let LOG = null;
  function logPaper() {
    if (LOG) return LOG;
    const c = LOG = makeCanvas(16, 192), g = c.getContext('2d');
    for (let y = 0; y < 192; y++) {
      const k = y % 32, bar = (y >> 2) % 2;
      R(g, 0, y, 16, 1, bar ? '#8fae98' : '#bdc4b2'); R(g, 0, y, 3, 1, '#a7aea0'); R(g, 13, y, 3, 1, '#a7aea0');
      if (y % 4 === 1) { R(g, 1, y, 1, 2, '#2f3f3b'); R(g, 14, y, 1, 2, '#2f3f3b'); }
      if (y % 4 === 2) { const h = hash01(y + 40), w = 3 + Math.floor(h * 6); if (h > 0.2) R(g, 4, y, w, 1, '#4c5c55'); if (hash01(y + 90) > 0.6) R(g, 4 + w + 1, y, 2, 1, '#8a4a40'); }
      if (k === 0) R(g, 0, y, 16, 1, '#5f7068'); else if (k === 1) R(g, 0, y, 16, 1, '#dfe4d2');
      if (Math.floor(y / 32) % 2) { g.globalAlpha = 0.16; R(g, 0, y, 16, 1, '#0a1614'); g.globalAlpha = 1; }          // every other fold leans back
    }
    return c;
  }
  function logDown(g, x, off, t, run) {                           // it comes out of a slot in the ceiling and goes into the hopper
    const c = logPaper(), y0 = 27, y1 = 170, o = Math.floor(mod(-off, 192));
    R(g, x - 3, y0 - 4, 22, 4, '#16201f'); R(g, x - 3, y0 - 4, 22, 1, '#7d918d'); g.globalAlpha = 0.4; R(g, x - 3, y0, 3, y1 - y0, '#050b0b'); g.globalAlpha = 1;
    for (let y = y0; y < y1; y += 8) {
      const w = REDUCED ? 0 : Math.round(Math.sin(y * 0.03 + t * (run ? 9 : 0.9)) * (run ? 1.8 : 0.9) * Math.sin((y - y0) / (y1 - y0) * Math.PI)), s = (o + y - y0) % 192, h = Math.min(8, y1 - y);
      const a = Math.min(h, 192 - s); g.drawImage(c, 0, s, 16, a, x + w, y, 16, a); if (a < h) g.drawImage(c, 0, 0, 16, h - a, x + w, y + a, 16, h - a);
    }
    g.drawImage(shade('recTop', 20, 143, '#071312', (u, v) => 0.34 + 0.5 * Math.pow(1 - v, 2.2)), x - 2, y0);          // out of the dark
  }
  function balloon(g, part, x, y, ground, t, i) {                 // losing heart: it hangs on its string and nods
    const bx = Math.round(x + (REDUCED ? 0 : Math.sin(t * 0.7 + i * 2) * 2.4)), by = Math.round(y + (REDUCED ? 0 : Math.sin(t * 0.9 + i) * 2));
    line(g, bx, by, Math.round((bx + x) / 2) + 1, Math.round((by + ground) / 2), '#8c9a92'); line(g, Math.round((bx + x) / 2) + 1, Math.round((by + ground) / 2), x, ground, '#8c9a92');
    drawPart(g, 'arena_records_parts', part, bx, by, { rot: REDUCED ? 0 : Math.sin(t * 0.7 + i * 2 + 0.6) * 0.1 });
  }
  // The mouth: two rollers in the dark. They come out as far as b.te says.
  function mouth(g, sd, turn, out, t) {
    const x = sd > 0 ? 480 - 25 + Math.round((1 - out) * 6) : 25 - Math.round((1 - out) * 6), dx = -sd * Math.round(out * 11);
    for (let i = 0; i < 3; i++) {
      const y = 221 + i * 13, f = Math.floor(mod((i % 2 ? -turn : turn) * (sd > 0 ? -1 : 1), 4)), j = out > 0.5 && !REDUCED ? Math.round(Math.sin(t * 70 + i * 2)) : 0;
      if (out > 0.05) R(g, sd > 0 ? x + dx : x - 4, y - 2, Math.abs(dx) + 4, 4, '#3a4a48');
      drawPart(g, 'arena_records_parts', 'roll' + f, x + dx, y + j);
    }
    if (out < 1) { g.globalAlpha = 0.62 * (1 - out); R(g, sd > 0 ? 441 : 14, 213, 25, 38, '#04090a'); g.globalAlpha = 1; }          // at rest they are only a glint
  }
  THEMES.records = Object.assign(THEMES.records || {}, {
    assets: ['arena_records', 'arena_records_near', 'arena_records_parts', 'tiles_records'],
    layers: [], front: [], props: [],
    ambient: '#8fa8a4',
    weather: null,
    surface: 'concrete',
    lights: LIGHTS,
    back(g, cam, t) {
      const ox = -cam, oy = shakeY(), b = boss(), go = goOf(b), P = panes(), dt = clamp(t - REC.last, 0, 0.1), shred = b && b.state === 'shred', live = shred ? b.te : 0;
      REC.last = t; REC.dt = dt;
      for (let i = 0; i < 2; i++) { const mine = shred && (b.sd > 0) === (i === 1); REC.feed[i] = mod(REC.feed[i] + dt * (b && b.state === 'down' ? (b.t < BRD_END.stop ? 9 : 0) : (mine ? 9 + 130 * live : 9)), 768); }
      arenaEdges(g, 'arena_records', ox, oy);
      g.save(); g.translate(ox, oy);
      const dark = go > 0 ? clamp(go / 1.2, 0, 1) : 0;             // the new year brings its own light: the lamps of the old one go down
      if (dark) { g.globalAlpha = 0.5 * dark; R(g, 0, 0, W, 256, '#050c12'); g.globalAlpha = 1; }
      // --- the night outside -------------------------------------------------------
      g.save(); g.beginPath(); P.forEach((q) => g.rect(q[0], q[1], q[2], q[3])); g.clip();
      for (let i = 0; i < 46; i++) {                              // a skyline, low down: roofs, a chimney, a few who are still up
        const h = hash01(i + 300), x = 40 + i * 9 + (i > 14 ? -2 : 0), top = 197 - Math.round(h * 6);
        R(g, x, top, 9, 10, '#0a141a'); R(g, x, top, 9, 1, '#24424a');
        if (h > 0.55) { R(g, x + 3, top + 3, 1, 2, go > 0.6 ? '#ffd98a' : '#c08a3a'); }
      }
      if (go >= 0) {
        const S1 = recShow(go);
        for (let i = 0; i < S1.length; i += 2) { const q = S1[i], a = Math.max(0, 1 - S1[i + 1] / 0.7); if (a > 0) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.13 * a; R(g, q[1] < 240 ? 40 : 300, 178, 140, 30, REC_FIRE[q[3]]); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; } }
        for (let i = 0; i < S1.length; i += 2) { const q = S1[i]; recBurst(g, q[1], q[2], S1[i + 1], REC_FIRE[q[3]], q[4] * 0.56, Math.round(q[0] * 20)); }
      } else {                                                    // before that: snow, and far away somebody who cannot wait
        const c = mod(t, 9.5) - 5.2, i = Math.floor(t / 9.5), x = 60 + hash01(i + 40) * 360;
        if (c > 0 && c < 1.3 && (!b || b.state !== 'down')) { const k = 1 - Math.exp(-c * 4); for (let j = 0; j < 9; j++) { g.globalAlpha = 0.7 * (1 - c / 1.3); R(g, Math.round(x + Math.cos(j * 0.7) * 7 * k), Math.round(189 + Math.sin(j * 0.7) * 5 * k + c * c * 2), 1, 1, REC_FIRE[i % 5]); } g.globalAlpha = 1; glow(g, x, 189, 12, REC_FIRE[i % 5], 0.3 * (1 - c / 1.3)); }
      }
      for (let i = 0; i < 34; i++) { const h = hash01(i + 700), h2 = hash01(i + 750); g.globalAlpha = 0.35 + 0.4 * h; R(g, Math.round(mod(h * 420 + Math.sin(t * 0.8 + i) * 4 - t * 5, 410) + 36), Math.round(178 + mod(h2 * 30 + (REDUCED || (b && b.state === 'down' && go < 0 && b.t > BRD_END.stop) ? 0 : t * (7 + h * 7)), 30)), 1, 1, '#cfe6e4'); }
      g.globalAlpha = 1; g.restore();
      drawImg(g, 'arena_records_near', 0, 0);
      // --- the two logs, and where they go -------------------------------------------
      logDown(g, 10, REC.feed[0], t, shred && b.sd < 0 && live > 0.2); logDown(g, 454, REC.feed[1], t, shred && b.sd > 0 && live > 0.2);
      for (let i = 0; i < 2; i++) {
        const sd = i ? 1 : -1, x = i ? 462 : 18, mine = shred && b.sd === sd, out = b && b.sd === sd ? b.te || 0 : 0;
        mouth(g, sd, mine ? t * (6 + 22 * out) : t * 0.6, out, t);
        // the lamp on top: a slow red blink, or round and round when it is this one's turn
        const on = mine || (b && b.state === 'dizzy' && out > 0) ? 1 : 0, p = REDUCED ? (on ? 1 : 0.4) : (on ? 0.55 + 0.45 * Math.sin(t * 17) : (mod(t + i * 1.3, 2.6) < 0.25 ? 0.8 : 0.12));
        R(g, x - 5, 160, 10, 2, '#26302f'); R(g, x - 4, 154, 8, 6, p > 0.5 ? '#ff4a46' : '#6d1a1e'); R(g, x - 3, 153, 6, 1, p > 0.5 ? '#ff9a8a' : '#8a2a2a'); R(g, x - 2, 155, 2, 3, p > 0.5 ? '#ffe0d0' : '#a8403c');
        glow(g, x, 157, on ? 40 : 18, '#ff2a30', 0.55 * p);
        if (on && !REDUCED) { g.globalCompositeOperation = 'lighter'; for (let k = 0; k < 2; k++) { const a = Math.cos(t * 8.5 + k * Math.PI), l = 96 * Math.abs(a); if (a * sd > 0 && i === (sd > 0 ? 1 : 0)) continue; g.globalAlpha = 0.16; g.fillStyle = '#ff3a3a'; g.beginPath(); g.moveTo(x, 157); g.lineTo(x + Math.sign(a) * l, 157 - 13); g.lineTo(x + Math.sign(a) * l, 157 + 21); g.closePath(); g.fill(); } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
      }
      // --- somebody meant well ----------------------------------------------------------
      balloon(g, 'gold', 150, 214, 236, t, 0); balloon(g, 'gold2', 336, 219, 236, t, 1);
      drawPart(g, 'arena_records_parts', 'flat', 341, 199 + (REDUCED ? 0 : Math.round(Math.sin(t * 0.5) * 0.6)), { rot: 1.35 });          // the third one gave up on the window sill
      const f = flick(t), m = 1 - 0.75 * dark;
      LIGHTS[0].p = 0.75 * m; LIGHTS[1].p = 0.75 * m * f; LIGHTS[4].p = 0.42 - 0.2 * dark;
      glow(g, 98, 209, 30, '#ffb850', 0.4 * m); glow(g, 396, 204, 30, '#ffb850', 0.4 * f * m); R(g, 94, 207, 8, 1, '#fff0c0'); if (f === 1) R(g, 392, 202, 8, 1, '#fff0c0');
      g.restore();
    },
    frontFx(g, cam, t) {                                          // strips that never settle: they turn in the air, and when a mouth opens they fly to it
      const b = boss(), go = goOf(b), still = b && b.state === 'down' && b.t > BRD_END.stop && go < 0, pull = b && b.belt ? b.belt * S : 0;
      REC.wind += pull * REC.dt * 0.9;
      if (!still) REC.fall += REC.dt;
      const q = REC.fall;
      for (let i = 0; i < 18; i++) {
        const h = hash01(i + 2100), h2 = hash01(i + 2150), x = Math.round(mod(h * 520 + REC.wind * (0.7 + h2 * 0.6) + Math.sin(q * 0.9 + i) * 12, 500) - 10 - cam), y = Math.round(176 + mod(h2 * 80 + q * (5 + h * 6), 80)), w = 1 + Math.round(3 * Math.abs(Math.sin(q * 2.2 + i * 1.7)));
        g.globalAlpha = 0.55; R(g, x, y, w + (pull ? 2 : 0), 1, REC_STRIP[i % 4]);
      }
      g.globalAlpha = 1;
    },
    arena: 'arena_records',
  });
  // Lamps for the light buffer. The array stays the same one, its numbers follow the fight.
  LIGHTS.push({ x: 98, y: 216, r: 130, col: '#ffbe6a', p: 0.75 }, { x: 396, y: 212, r: 130, col: '#ffbe6a', p: 0.75 }, { x: 110, y: 200, r: 190, col: '#9fe0d8', p: 0.4 }, { x: 372, y: 200, r: 190, col: '#9fe0d8', p: 0.4 }, { x: 240, y: 236, r: 230, col: '#a8d0c4', p: 0.42 },
    { x: 18, y: 176, r: 120, col: '#ff6a5a', p: 0.3 }, { x: 462, y: 176, r: 120, col: '#ff6a5a', p: 0.3 }, { x: 18, y: 90, r: 120, col: '#b8d8c8', p: 0.3 }, { x: 462, y: 90, r: 120, col: '#b8d8c8', p: 0.3 });
})();
