// ---------------------------------------------------------------------------
// Theme: the lift shaft under the estate. Twelve furnished floors cut open like
// an ant farm, with the ground between them, all hanging in one long strip.
// Strip pixel q stands on screen at y = q - depth + SHAFT_TOP, so a room is
// level with the lift when depth equals its q. The place is invented.
// ---------------------------------------------------------------------------
const SHAFT_RH = 234, SHAFT_TOP = 56, SHAFT_WALL = 1440;                 // 56: a stopped lift leaves the sign over the room in view

// gap: rock above the room in px. src: where in the wall picture that rock is cut from.
// amb: the light that falls on him there. lights: [x, y, r, colour, power, flicker] in room px.
const SHAFT_ROOMS = [
  { id: 'lobby', gap: 0, src: 0, sheet: 'shaft_rooms_a', sign: 'LOBBY', amb: '#d2b48c',
    lights: [[231, 62, 78, '#ffc873', 0.8, 0.04], [361, 62, 78, '#ffc873', 0.8, 0.05], [220, 104, 46, '#ffb75a', 0.5, 0], [125, 96, 70, '#ffb24d', 0.5, 0]] },
  { id: 'cinema', gap: 260, src: 0, sheet: 'shaft_rooms_a', sign: 'CINEMA', amb: '#a98d9e',
    lights: [[442, 96, 170, '#8fdcff', 0.75, 0.16], [150, 80, 56, '#ff9a55', 0.6, 0.03], [243, 80, 56, '#ff9a55', 0.6, 0.03], [336, 80, 56, '#ff9a55', 0.6, 0.03], [20, 112, 48, '#ffb04a', 0.7, 0.04]] },
  { id: 'dogpark', gap: 200, src: 280, sheet: 'shaft_rooms_a', sign: 'DOG PARK', amb: '#bcd0c4',
    lights: [[151, 15, 130, '#dff4ff', 0.6, 0.02], [330, 15, 130, '#dff4ff', 0.6, 0.12]] },
  { id: 'bowling', gap: 84, src: 500, sheet: 'shaft_rooms_a', sign: 'BOWLING', amb: '#a08cc0',
    lights: [[255, 62, 120, '#ff4fc0', 0.6, 0.05], [255, 101, 120, '#5fc8ff', 0.5, 0.02], [30, 24, 60, '#ffd9a0', 0.6, 0], [117, 33, 60, '#ffd9a0', 0.6, 0], [440, 122, 70, '#ff6fd0', 0.7, 0.03]] },
  { id: 'pool', gap: 280, src: 520, sheet: 'shaft_rooms_a', sign: 'POOL', amb: '#a9c8ea',
    lights: [[232, 54, 230, '#5aa2ff', 0.55, 0.02], [97, 168, 90, '#4fe6f0', 0.7, 0.03], [212, 168, 90, '#4fe6f0', 0.7, 0.03], [332, 168, 90, '#4fe6f0', 0.7, 0.03], [44, 112, 46, '#ffc070', 0.5, 0], [432, 112, 46, '#ffc070', 0.5, 0]] },
  { id: 'garden', gap: 320, src: 800, sheet: 'shaft_rooms_a', sign: 'GARDEN', amb: '#c09ad8',
    lights: [[66, 40, 110, '#e060ff', 0.75, 0.02], [174, 56, 110, '#e060ff', 0.75, 0.02], [416, 40, 110, '#e060ff', 0.75, 0.02], [312, 128, 96, '#4fe0f0', 0.75, 0.03]] },
  { id: 'armoury', gap: 200, src: 300, sheet: 'shaft_rooms_b', sign: 'ARMORY', amb: '#b89090',
    lights: [[78, 38, 90, '#ff4a3a', 0.8, 0.05], [275, 43, 90, '#ff4a3a', 0.8, 0.05], [466, 43, 90, '#ff4a3a', 0.8, 0.05]] },
  { id: 'cellar', gap: 84, src: 640, sheet: 'shaft_rooms_b', sign: 'SEEDS AND WINE', amb: '#a6a4b4',
    lights: [[131, 20, 130, '#8fd0ff', 0.75, 0.02], [285, 34, 80, '#ffb052', 0.8, 0.04], [436, 34, 80, '#ffb052', 0.8, 0.04]] },
  { id: 'pantry', gap: 280, src: 720, sheet: 'shaft_rooms_b', sign: 'PANTRY', amb: '#c4ac98',
    lights: [[215, 8, 160, '#fff2d8', 0.7, 0.1], [453, 62, 56, '#ff5a3a', 0.8, 0.04]] },
  { id: 'medbay', gap: 320, src: 1010, sheet: 'shaft_rooms_b', sign: 'MED BAY', amb: '#a2ccd2',
    lights: [[110, 124, 100, '#5ff0ff', 0.7, 0.05], [240, 22, 110, '#bff6ff', 0.65, 0], [80, 12, 70, '#9fe8f0', 0.5, 0.02], [388, 14, 70, '#9fe8f0', 0.5, 0.02]] },
  { id: 'staff', gap: 240, src: 1080, sheet: 'shaft_rooms_b', sign: 'STAFF ONLY', amb: '#b4a68c',
    lights: [[283, 5, 170, '#ffe6b0', 0.65, 0.14], [50, 96, 34, '#ffb84a', 0.6, 0], [176, 96, 34, '#ffb84a', 0.6, 0], [303, 96, 34, '#ffb84a', 0.6, 0], [430, 96, 34, '#ffb84a', 0.6, 0]] },
  { id: 'servers', gap: 300, src: 1140, sheet: 'shaft_rooms_b', sign: 'SERVERS', amb: '#8c98cc',
    lights: [[237, 102, 96, '#5fe3ff', 0.7, 0.03], [40, 120, 70, '#4fa8ff', 0.35, 0.05], [430, 120, 70, '#6fe08a', 0.35, 0.05], [330, 120, 60, '#4fa8ff', 0.3, 0.05]] },
];
const SHAFT_BY = {};
(function () {
  let q = 0;
  SHAFT_ROOMS.forEach((r, i) => { if (i) q += SHAFT_RH + r.gap; r.q = q; r.n = i + 1; SHAFT_BY[r.id] = r; });
})();
const SHAFT_BOTTOM = SHAFT_BY.servers.q + 1000;                 // the depth where the lift meets the buffers
function shaftFeet(depth) { return Math.round(40 + depth * 0.22); }
function shaftNum(n) { const s = String(n); return n > 999 ? s.slice(0, -3) + ',' + s.slice(-3) : s; }

THEMES.shaft = {
  assets: ['shaft_rooms_a', 'shaft_rooms_b', 'shaft_wall', 'shaft_lift', 'shaft_parts', 'shaft_near', 'shaft_bay'],
  layers: [], front: [], ambient: '#6f7494', weather: null, surface: 'metal', props: [], arena: null,
};

// ---- things built once: slabs from code, rails and pipes from their sheet ---------------------
const SHAFT_C = {};
function shaftSlab() {                                          // a cast floor sawn through: reinforcing bars, hairline cracks, a lit lip
  if (SHAFT_C.slab) return SHAFT_C.slab;
  const c = makeCanvas(W, 20), g = c.getContext('2d'), r = rng(77);
  R(g, 0, 0, W, 20, '#2b2c37');
  for (let i = 0; i < 1500; i++) { const y = 1 + ((r() * 18) | 0); R(g, (r() * W) | 0, y, 1 + ((r() * 3) | 0), 1, ['#32333f', '#262733', '#3a3b48', '#20212b'][(r() * 4) | 0]); }
  for (let i = 0; i < 26; i++) { const x = (r() * W) | 0, y = 4 + ((r() * 11) | 0); R(g, x, y, 3, 2, '#1c1d26'); R(g, x, y, 2, 1, '#4b4c5b'); }          // gravel
  for (let i = 0; i < 9; i++) { let x = (r() * W) | 0; for (let y = 2; y < 18; y++) { R(g, x, y, 1, 1, '#191a22'); x += ((r() * 3) | 0) - 1; } }
  for (let x = 14; x < W; x += 30) { R(g, x - 1, 12, 5, 5, '#15100e'); R(g, x, 13, 3, 3, '#8a4a2a'); R(g, x, 13, 1, 1, '#d98a55'); }                    // bars, cut
  R(g, 0, 0, W, 1, '#6d7088'); R(g, 0, 1, W, 1, '#464858'); R(g, 0, 18, W, 2, '#0d0d14');
  SHAFT_C.slab = c;
  return c;
}
function shaftShade(low) {                                       // the shadow under a ceiling, or over a floor
  if (SHAFT_C['shade' + low]) return SHAFT_C['shade' + low];
  const c = SHAFT_C['shade' + low] = makeCanvas(W, 14), g = c.getContext('2d');
  for (let k = 0; k < 7; k++) { g.globalAlpha = 0.5 - k * 0.07; R(g, 0, low ? 12 - k * 2 : k * 2, W, 2, '#06060c'); }
  return c;
}
// Steel that lies on its sheet, stood upright once. Its lit edge then faces right; the right half of the screen gets the mirror image.
function shaftCut(part) { const m = Assets.meta('shaft_near'); return m && m.parts && m.parts[part]; }
function shaftStand(part, flip, dim) {                             // dim: the same thing after the power cut
  const key = part + (flip ? '<' : '>') + (dim ? '-' : '');
  if (SHAFT_C[key]) return SHAFT_C[key];
  const im = Assets.img('shaft_near'), r = shaftCut(part);
  if (!im || !r) return null;
  const c = makeCanvas(r[3], r[2]), g = c.getContext('2d');
  if (flip) { g.translate(r[3], 0); g.scale(-1, 1); }
  g.translate(r[3], 0); g.rotate(Math.PI / 2); g.drawImage(im, r[0], r[1], r[2], r[3], 0, 0, r[2], r[3]);
  if (dim) shaftDim(c);
  SHAFT_C[key] = c;
  return c;
}
function shaftDim(c, k) { const g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-atop'; g.globalAlpha = k || 0.62; R(g, 0, 0, c.width, c.height, '#05030a'); }
function shaftBit(sheet, part, dim) {                             // one part of a sheet on a canvas of its own, as it is or in the dark
  const key = part + (dim ? '-' : '');
  if (!SHAFT_C[key]) { const r = Assets.meta(sheet).parts[part], c = SHAFT_C[key] = makeCanvas(r[2], r[3]); c.getContext('2d').drawImage(Assets.img(sheet), r[0], r[1], r[2], r[3], 0, 0, r[2], r[3]); if (dim) shaftDim(c, sheet === 'shaft_parts' ? 0.78 : 0); }
  return SHAFT_C[key];
}

// ---- small signs of life in the rooms ----------------------------------------------
// x, y: the room's corner on screen. s: { hx, hy } where he is, ring: bells, strike: seconds since the last strike.
function shaftFlick(t, seed, amt) { return REDUCED || !amt ? 1 : 1 - amt * hash01(Math.floor(t * 17) + seed * 31) - (hash01(Math.floor(t * 5) + seed * 7) > 0.93 ? amt * 1.6 : 0); }
const SHAFT_LIFE = {
  lobby(g, x, y, t) {
    const k = mod(t * 0.4, 3);
    if (k < 0.24) { const f = Math.round(k / 0.24 * 14); R(g, x + 246 + f, y + 126 - Math.round(Math.sin(k / 0.24 * 3.1) * 5), 2, 5, '#fff3cf'); }        // a page turns by itself
    if (mod(t, 2.6) < 0.12) R(g, x + 279, y + 130, 2, 1, '#ffffff');
  },
  cinema(g, x, y, t) {
    const n = 5 - Math.floor(mod(t * 1.1, 5)), f = mod(t * 1.1, 1), b = shaftFlick(t, 3, 0.35);
    g.globalCompositeOperation = 'lighter'; g.fillStyle = '#7fd0f0';
    for (let i = 0; i < 4; i++) {                              // the beam, dusty and unsteady
      g.globalAlpha = 0.055 * b;
      g.beginPath(); g.moveTo(x + 84, y + 33); g.lineTo(x + 420, y + 44 + i * 9); g.lineTo(x + 420, y + 164 - i * 9); g.closePath(); g.fill();
    }
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 0.5;
    const cx = x + 442, cy = y + 97;                            // the leader counts down to a film that never starts
    R(g, cx, cy - 66, 1, 134, '#2b6f90'); R(g, x + 418, cy, 48, 1, '#2b6f90');
    const a = f * 6.2832 - 1.5708;
    line(g, cx, cy, cx + Math.cos(a) * 20, cy + Math.sin(a) * 52, '#2b6f90');
    g.globalAlpha = 0.85; g.save(); g.translate(cx, cy - 13); g.scale(0.62, 1.1); txt(g, String(n), 1, 0, 'big', '#1a4a66', { align: 'c' }); g.restore();
    g.globalAlpha = 1;
  },
  dogpark(g, x, y, t) { if (!REDUCED && hash01(Math.floor(t * 9)) > 0.86) { g.globalAlpha = 0.6; R(g, x + 284, y + 12, 92, 6, '#5a7a86'); g.globalAlpha = 1; } },
  bowling(g, x, y, t, s) {
    if (!REDUCED && hash01(Math.floor(t * 12) + 5) > 0.9) { g.globalAlpha = 0.75; for (let i = 0; i < 218; i += 6) R(g, x + 146 + i, y + 49 + Math.round(i * 0.138), 6, 3, '#4a1a40'); g.globalAlpha = 1; }
    if (s.strike < 1.1) {                                       // the end of the world still keeps score
      const k = s.strike;
      txt(g, 'STRIKE', x + 330, y + 26 - Math.round(k * 6), 'head', mod(k * 9, 1) < 0.5 ? '#ff8fe0' : '#8fe8ff', { align: 'c', shadow: '#1a0a24' });
    }
  },
  pool(g, x, y, t) {
    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 26; i++) {                              // light nets on the tiles
      const h = hash01(i), px = x + 48 + mod(h * 700 + Math.sin(t * 0.7 + i) * 14, 384), py = y + 152 + Math.round(hash01(i + 60) * 74 + Math.sin(t * 1.3 + i * 2) * 3);
      g.globalAlpha = 0.16 + 0.12 * Math.sin(t * 2 + i); R(g, Math.round(px), py, 8 + Math.round(h * 16), 1, '#9ff6ff');
    }
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    for (let i = 0; i < 9; i++) {                               // the sky is made of screens, and some of them are tired
      const c = i % 7, r = (i * 5) % 3, k = hash01(i * 13 + Math.floor(t * (REDUCED ? 0.4 : 7)));
      if (k > 0.9) { const sx = x + 102 + c * 44, sy = y + 36 + r * 34; g.globalAlpha = 0.55; R(g, sx, sy, 42, 31, k > 0.95 ? '#0a1a5a' : '#dfeeff'); g.globalAlpha = 1; }
    }
    const a = Math.floor(t * 8) % 8;                            // one of them is still loading the weather
    for (let i = 0; i < 8; i++) { const q = i * 0.7854; R(g, x + 122 + Math.round(Math.cos(q) * 7), y + 51 + Math.round(Math.sin(q) * 7), 2, 2, mod(i - a, 8) < 3 ? '#ffffff' : '#3f7ad0'); }
  },
  garden(g, x, y, t) {
    for (let i = 0; i < 12; i++) { const k = mod(t * (0.22 + hash01(i) * 0.2) + hash01(i + 9), 1); g.globalAlpha = 0.8 - k * 0.4; R(g, x + 262 + Math.round(hash01(i + 30) * 98 + Math.sin(t * 3 + i) * 2), y + 164 - Math.round(k * 66), i % 3 ? 1 : 2, i % 3 ? 1 : 2, '#c8fbff'); }
    g.globalAlpha = 1;
    const d = mod(t * 1.7, 1); R(g, x + 326, y + 56 + Math.round(d * d * 26), 1, 3, '#9ff0ff');
  },
  cellar(g, x, y, t) {
    for (let i = 0; i < 9; i++) { const k = mod(t * 0.05 + hash01(i), 1), w = 60 + Math.round(hash01(i + 4) * 70); g.globalAlpha = 0.13 * Math.sin(k * 3.14); R(g, Math.round(x + 10 + k * 210 - w / 2), y + 188 + (i % 5) * 8, w, 5, '#bfe4ff'); }
    g.globalAlpha = 1;
  },
  pantry(g, x, y, t, s) {                                      // something lives where the missing tin was
    const k = mod(t, 4.2);
    if (k > 0.8 && !(k > 2.6 && k < 2.75)) { const d = clamp(Math.round((s.hx - (x + 204)) / 90), -1, 1); R(g, x + 199 + d, y + 109, 2, 2, '#ffe28a'); R(g, x + 206 + d, y + 109, 2, 2, '#ffe28a'); }
  },
  medbay(g, x, y, t) {
    [205, 327].forEach((mx, j) => {
      R(g, x + mx + 3, y + 70, 54, 40, '#04110f');
      const k = mod(t * 0.5 + j * 0.4, 1) * 54;
      for (let i = 0; i < 54; i++) {
        const u = mod(i + j * 11, 27), v = u === 12 ? -9 : (u === 13 ? 11 : (u === 14 ? -4 : 0)), age = mod(k - i, 54);
        if (age < 40) { g.globalAlpha = 1 - age / 44; R(g, x + mx + 3 + i, y + 92 + v, 1, 2, '#7dffb0'); }
      }
      g.globalAlpha = 1;
    });
    const a = t * 2.2;                                          // the scanner keeps turning round nobody
    glow(g, x + 110 + Math.cos(a) * 28, y + 124 + Math.sin(a) * 46, 16, '#bfffff', 0.6);
  },
  staff(g, x, y, t, s) {
    [32, 160, 286, 414].forEach((wx, i) => {                    // behind the bars somebody walks up and down
      const k = mod(t * 0.23 + i * 0.31, 1);
      if (k < 0.3) { const px = x + wx + 2 + Math.round(k / 0.3 * 24); g.globalAlpha = 0.72; R(g, px, y + 88, 7, 20, '#2a1c0e'); R(g, px + 1, y + 84, 5, 5, '#2a1c0e'); g.globalAlpha = 1; }
    });
    if (s.ring > 0) [69, 196, 322, 447].forEach((bx, i) => {
      const d = Math.sin(t * 34 + i) > 0 ? 1 : -1;
      R(g, x + bx - 13 - d, y + 30, 2, 5, '#ffe7a0'); R(g, x + bx + 12 + d, y + 30, 2, 5, '#ffe7a0'); R(g, x + bx - 18, y + 27, 1, 11, '#c08a3a'); R(g, x + bx + 18, y + 27, 1, 11, '#c08a3a');
    });
  },
  servers(g, x, y, t, s) {
    const n = Math.floor(t * 11);
    for (let i = 0; i < 46; i++) {
      const h = hash01(i * 7 + (REDUCED ? 0 : n) * 13), a = hash01(i * 3), left = i % 2, px = left ? x + 4 + Math.round(a * 175) : x + 292 + Math.round(a * 184), py = y + 46 + Math.round(hash01(i + 200) * 136);
      if (h > 0.45) R(g, px, py, 1, 1, h > 0.8 ? '#bfffd0' : (h > 0.62 ? '#5fc8ff' : '#3fe07a'));
    }
    shaftEye(g, x + SHAFT_EYE_AT[0], y + SHAFT_EYE_AT[1], s, t, !!s.wake);
  },
};
// The doorman's own eye, the one that waits at the last door, hung up among the machines. Its brass ring is in the picture; here
// are its glass, the iris that follows him and two heavy lids. s: { lid 0..1, gx, gy }. dim: after the power cut only the iris is bright.
let SHAFT_EYE = null;
const SHAFT_EYE_AT = [237, 102], SHAFT_EYE_COL = '#5fe3ff';       // where it hangs in the server room
function shaftEye(g, x, y, s, t, dim) {
  const m = 28, n = 56, L = s.lid === undefined ? 0.5 : s.lid, col = SHAFT_EYE_COL, r = Math.round(9.5 + 3 * L), ix = Math.round(m + (s.gx || 0)), iy = Math.round(m + (s.gy || 0));
  if (!SHAFT_EYE) SHAFT_EYE = [makeCanvas(n, n), vaultDisc(m)];
  const e = SHAFT_EYE[0].getContext('2d'), up = shaftBit('shaft_parts', 'eye_up', dim), low = shaftBit('shaft_parts', 'eye_low', dim), o = Math.round(L * 29);
  e.globalCompositeOperation = 'source-over'; e.globalAlpha = 1; e.drawImage(shaftBit('shaft_parts', 'eye_glass', dim), 0, 0);
  if (L > 0.03) {
    const c = irisSprite(col, r, REDUCED ? 0 : Math.floor(mod(t * 0.3, 1) * 4) & 3);
    glow(e, ix, iy, r + 20, col, 0.45); e.drawImage(c, ix - (c.width >> 1), iy - (c.height >> 1));
    R(e, ix - Math.round(r * 0.44), iy - Math.round(r * 0.5), 2, 2, '#ffffff'); glow(e, ix, iy, 9, col, 0.4);
  }
  e.globalAlpha = dim ? 0.15 : 0.5; for (let i = 0; i < 5; i++) R(e, m - 20 + i, m - 13 - i * 2, 7 - i, 1, '#dfe9f5');
  e.globalAlpha = 1;
  e.drawImage(up, m - (up.width >> 1), m - o - up.height + (L < 0.1 ? 1 : 0)); e.drawImage(low, m - (low.width >> 1), m + Math.round(Math.min(1, L * 1.12) * 29));
  if (L > 0.03) { e.globalAlpha = 0.5; R(e, 0, m - o, n, 3, '#05060c'); e.globalAlpha = 1; }          // the shadow of the upper lid on the glass
  e.globalCompositeOperation = 'destination-in'; e.drawImage(SHAFT_EYE[1], 0, 0);
  g.drawImage(SHAFT_EYE[0], x - m, y - m);
  glow(g, x + (s.gx || 0), y + (s.gy || 0), 46, col, (dim ? 0.4 : 0.24) * L);
}

// ---- the strip: ground, rooms, slabs, signs -------------------------------------------
function shaftRock(g, src, q0, q1, y0) {                        // a cut of the wall picture, wrapped where it runs out
  const im = Assets.img('shaft_wall');
  if (!im) { R(g, 0, q0 - y0, W, q1 - q0, '#171620'); return; }
  for (let q = q0, s = mod(src, SHAFT_WALL); q < q1;) {
    const h = Math.min(q1 - q, SHAFT_WALL - s), y = q - y0;
    if (y < H && y + h > 0) g.drawImage(im, 0, s, W, h, 0, y, W, h);
    q += h; s = 0;
  }
}
function drawShaftStrip(g, depth, t, s, signs) {
  const y0 = Math.round(depth) - SHAFT_TOP;                      // strip pixel at the top of the screen
  if (y0 < 0) shaftRock(g, 120, -140, 0, y0);
  for (let i = 0; i < SHAFT_ROOMS.length; i++) {
    const r = SHAFT_ROOMS[i], y = r.q - y0;
    if (y - r.gap > H || y + SHAFT_RH + 20 < 0) continue;
    if (r.gap) shaftRock(g, r.src, r.q - r.gap, r.q, y0);
    if (r.gap >= 200) {                                         // stencilled depth marks, half eaten by damp
      const f = shaftNum(Math.round(shaftFeet(r.q - r.gap / 2) / 10) * 10), qy = y - Math.round(r.gap / 2) - 16;
      g.globalAlpha = 0.34; txt(g, '-' + f + ' FT', i % 2 ? 58 : 330, qy, 'big', '#d9cda8'); g.globalAlpha = 1;
    }
    if (y < H && y + SHAFT_RH > 0) {
      drawPart(g, r.sheet, r.id, 0, y);
      if (SHAFT_LIFE[r.id]) SHAFT_LIFE[r.id](g, 0, y, t, s);
      g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
      g.drawImage(shaftShade(0), 0, y); g.drawImage(shaftShade(1), 0, y + SHAFT_RH - 14);          // the room lies back behind its frame
    }
    g.drawImage(shaftSlab(), 0, y - 18); g.drawImage(shaftSlab(), 0, y + SHAFT_RH);
    if (y - 58 < H && y > -20) shaftSign(g, r, y, t, signs && signs[r.id]);
  }
  const last = SHAFT_ROOMS[SHAFT_ROOMS.length - 1], q1 = last.q + SHAFT_RH + 20, bay = SHAFT_BOTTOM - SHAFT_TOP;
  if (bay - y0 > 0 && q1 - y0 < H) shaftRock(g, 745, q1, bay, y0);
}
// The floor's name over the opening, on a brass plate under its own little lamp.
function shaftSignFont(code, name) { return txtW(code + ' ' + name, 'body') <= 134 ? 'body' : 'ui'; }
function shaftSign(g, r, y, t, w) {
  const name = String((w && w.sign) || r.sign).toUpperCase(), l = (w && w.line) || '', key = r.id + '|' + name + '|' + l, x = 240, h = 60;
  if (!SHAFT_C[key]) {                                          // plate and print are set once
    const c = SHAFT_C[key] = makeCanvas(W, h), q = c.getContext('2d'), code = 'B' + r.n, top = h - 57;
    drawPart(q, 'shaft_parts', 'sign', x, h - 17);
    const font = shaftSignFont(code, name), cw = txtW(code, font), tw = cw + 7 + txtW(name, font), tx = Math.round(x - tw / 2), ty = top + (font === 'body' ? 18 : 20);
    txt(q, code, tx, ty, font, '#ffb347'); txt(q, name, tx + cw + 7, ty, font, '#f3ead2');
    if (l) { const lw = txtW(l, 'ui'), lx = x - (lw >> 1) - 7; R(q, lx, h - 16, lw + 14, 14, '#14131c'); R(q, lx, h - 16, lw + 14, 1, '#5b5e74'); txt(q, l, x, h - 14, 'ui', '#d8cba6', { align: 'c' }); }          // his kind of fine print, cast into the slab
  }
  g.drawImage(SHAFT_C[key], 0, y - h);
  glow(g, x, y - 49, 44, '#ffcf80', 0.34 * shaftFlick(t, r.n + 40, 0.18));
}

// ---- rails and near things, faster than the strip because they are closer -----------------
function drawShaftRails(g, depth) {
  const l = shaftStand('rail'), r = shaftStand('rail', true);
  if (!l) return;
  for (let y = -mod(Math.round(depth * 1.3), l.height); y < H; y += l.height) { g.drawImage(l, -1, y); g.drawImage(r, W + 1 - r.width, y); }
}
// Frames of girders with pipes or cables strung between them. They cross only where rock passes, never over a room he is
// meant to look at, and are measured in their own pixels: 2.5 of them for one of the strip.
const SHAFT_NK = 2.5, SHAFT_NEAR = [];
SHAFT_ROOMS.forEach((r, i) => {
  if (r.gap < 200) return;
  const c = (r.q - r.gap / 2) * SHAFT_NK;
  SHAFT_NEAR.push([i % 2 ? 'pipes' : 'cable', c - 226, 452, 0], [i % 2 ? 'cable' : 'pipes', c - 226, 452, 1], ['beam', c - 236], ['beam', c + 226]);
});
for (let k = 0; k < 4; k++) {                                   // below the last room there is nothing else to look at
  const c = (SHAFT_BY.servers.q + 356) * SHAFT_NK + k * 380;
  SHAFT_NEAR.push([k % 2 ? 'pipes' : 'cable', c, 380, 0], [k % 2 ? 'cable' : 'pipes', c, 380, 1], ['beam', c - 10]);
}
function drawShaftNear(g, depth, lamp) {
  const cam = (depth + 138) * SHAFT_NK - 160, m = shaftCut('beam');
  if (!m) return;
  for (let i = 0; i < SHAFT_NEAR.length; i++) {
    const n = SHAFT_NEAR[i], y = Math.round(n[1] - cam);
    if (n[0] === 'beam') {
      if (y > H || y < -m[3]) continue;
      g.drawImage(shaftBit('shaft_near', 'beam', !lamp), 240 - m[4], y);
      const k = lamp * clamp(1.15 - Math.abs(y + 14 - 292) / 90, 0, 1);          // the lift's own lamp runs over the steel
      if (k > 0.02) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = k; drawPart(g, 'shaft_near', 'beam_lit', 240, y + m[5]); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
    } else {
      if (y > H || y + n[2] < 0) continue;
      const c = shaftStand(n[0], n[3], !lamp), h = Math.min(n[2], c.height);
      g.drawImage(c, 0, 0, c.width, h, n[3] ? W + 34 - c.width : -34, y, c.width, h);
    }
  }
}
// Air rushing up past a falling lift.
function drawShaftWind(g, v, t) {
  const a = clamp((Math.abs(v) - 90) / 420, 0, 0.6);
  if (a <= 0.01) return;
  for (let i = 0; i < 20; i++) {
    const h = hash01(i + 70), len = 14 + Math.round(h * 34 * (1 + a * 3)), y = H - mod(hash01(i + 170) * 900 + t * (Math.abs(v) * (1.6 + h * 1.4)), H + 160);
    g.globalAlpha = a * (0.25 + h * 0.5); R(g, Math.round(hash01(i * 5 + Math.floor((t * Math.abs(v)) / 900)) * W), Math.round(y), 1, len, '#cfd8f4');
  }
  g.globalAlpha = 1;
}
