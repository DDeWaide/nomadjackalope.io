// ---------------------------------------------------------------------------
// The other eye: how the wall of nine screens looks, sounds and ends. It plays
// inside the common play scene through BOSS_LOOKS.screens; the fight itself is
// in 08i_screens_sim.js. Every screen is a small canvas of its own that shows
// him from another side, painted from his sprite and a small copy of the room,
// a little late, and only one or two of them are painted again per frame.
// ---------------------------------------------------------------------------
// What the nine cameras see. The one that shows the room without him never gets lost: if its screen is taped, another takes over.
const SCR_CAMS = ['behind', 'above', 'close', 'late', 'empty', 'bare', 'heat', 'feet', 'home'];
const SCR_HZ = 30, SCR_MEM = 128;                                // how often his pose is written down, and how many of them are kept
const SCR_HOT = '#ff3b4e', SCR_WAKE = '#ffc45a';
// Two skins: his own room on nine cameras (tape 008), and nine copies of him in nine tubes (episode 011, 16p_copies.js).
const SCR_SKINS = {
  eyes: { cams: null, cool: '#b7a6ff', words: ['#1c0d28', '#a884c0', '#ffc4e0'], plate: ['#7d6bd0', '#cfc4ff', '#0e0a18', '#8f7bff'], room: ['#9db4ff', '#dfe6ff', '#7f98ff', '#8fa6ff'] },
  copies: { cams: ['tube0', 'tube1', 'tube2', 'tube3', 'tube4', 'tube5', 'tube6', 'tube7', 'tube8'], cool: '#ffc27a', words: ['#2a1606', '#c08a4a', '#ffe6b8'], plate: ['#c08a3a', '#ffe0a0', '#181006', '#ffae4a'], room: ['#ffcf8a', '#fff0d0', '#ffb45a', '#ffc47a'] },
};
function scrSkin() { const d = G.scene && G.scene.bossDef; return (d && SCR_SKINS[d.skin]) || SCR_SKINS.eyes; }
function scrArena() { const d = G.scene && G.scene.bossDef, T = d && THEMES[d.theme]; return (T && T.arena) || 'arena_eyes'; }
function scrReveals(sc) { return !!(sc && sc.bossDef && sc.bossDef.reveal); }          // something else than a man asleep
const SCR_TINT = { behind: '#8f86d8', above: '#7fa8c0', close: '#c09a7a', late: '#79b48a', empty: '#8791b8', bare: '#b0a0b8', feet: '#8f9cc8', home: '#6fb0ac' };

function newScreensView() {
  const V = { c: [], cam: (scrSkin().cams || SCR_CAMS).slice(), n: 0, acc: 0, turn: 0, gx: 0, gy: 0, seen: 9, ouch: 9, word: 9, red: 0, gloom: 0, blink: 0, on: new Float32Array(9), fuzz: new Float32Array(9), lid: new Float32Array(9), tape: new Float32Array(9).fill(-1), peel: -1, sleep: 0, push: 0, tick: 0, air: -1, told: 0, high: 0,
    x: new Float32Array(SCR_MEM), y: new Float32Array(SCR_MEM), f: new Int8Array(SCR_MEM), q: new Uint8Array(SCR_MEM), b: new Float32Array(SCR_MEM), sx: new Float32Array(SCR_MEM), sy: new Float32Array(SCR_MEM) };
  for (let i = 0; i < 9; i++) V.c.push(makeCanvas(SCR[i].px[2], SCR[i].px[3]));
  return V;
}

// ---- small copies ------------------------------------------------------------------------------------------
const SCR_SMALL = {};
// A picture at another size, with soft pixels: what a cheap camera makes of it.
function scrSmall(key, im, w, h, fn) {
  if (SCR_SMALL[key]) return SCR_SMALL[key];
  if (!im) return null;
  const c = makeCanvas(w, h), g = c.getContext('2d');
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, w, h);
  if (fn) fn(g, w, h);
  return (SCR_SMALL[key] = c);
}
function scrRoom(k) { return scrSmall(scrArena() + k, Assets.img(scrArena()), Math.round(W * k), Math.round(H * k)); }
function scrHalf() { const n = heroArt(), im = Assets.img(n); return scrSmall(n + '/2', im, im ? im.width / 2 : 0, im ? im.height / 2 : 0); }
// What a heat camera makes of him: skin is hot, cloth is warm, tin foil and rubber are stone cold.
function scrHeat() {
  const n = heroArt(), im = Assets.img(n);
  return scrSmall(n + '/heat', im, im ? im.width / 2 : 0, im ? im.height / 2 : 0, (g, w, h) => {
    try {
      const m = g.getImageData(0, 0, w, h), d = m.data, R3 = ['#1c1a58', '#7a1f7e', '#d8423a', '#ff9a2e', '#ffe98a', '#ffffff'].map(hexRgb);
      for (let i = 0; i < d.length; i += 4) {
        if (d[i + 3] < 90) { d[i + 3] = 0; continue; }
        const r = d[i], gg = d[i + 1], b = d[i + 2], l = (r * 0.3 + gg * 0.6 + b * 0.1) / 255, skin = clamp((r - b) / 70, 0, 1) * clamp(l * 2.4, 0, 1), foil = Math.max(r, gg, b) - Math.min(r, gg, b) < 46 && l > 0.42 ? 1 : 0;
        const v = foil ? 0.4 + l * 0.5 : clamp(2.1 + l * 1.3 + skin * 2.3, 0, 5), k = Math.min(4, Math.floor(v)), q = v - k;
        for (let j = 0; j < 3; j++) d[i + j] = R3[k][j] + (R3[k + 1][j] - R3[k][j]) * q;
        d[i + 3] = 255;
      }
      g.putImageData(m, 0, 0);
    } catch (err) { /* a browser may refuse to read pixels: then he is simply not hot */ }
  });
}
function scrId() { return (G.hero && G.hero.id) || ''; }
function scrArt(k) { return ((Assets.meta('boss_screens') || {})[k]) || null; }
// The same sheet without the hat: 27 little squares go over 27 heads.
function scrBare() {
  const n = heroArt(), im = Assets.img(n), B = Assets.img('boss_screens'), H0 = (scrArt('heads') || {})[scrId()], p = (scrArt('parts') || {})['bare_' + scrId()], N = scrArt('bare');
  if (!im || !B || !H0 || !p) return im;
  return scrSmall(n + '/bare', im, im.width, im.height, (g) => { H0.at.forEach((q, f) => { if (q[0] < 0) return; const x = (f % 8) * 80 + q[0], y = (f >> 3) * 72 + q[1]; g.clearRect(x, y, N, N); g.drawImage(B, p[0] + f * N, p[1], N, N, x, y, N, N); }); });
}
let SCR_FUZZ = null, SCR_GLASS = null;
function scrFuzz() {                                             // a sheet of snow: each frame another part of it is shown
  if (SCR_FUZZ) return SCR_FUZZ;
  const c = SCR_FUZZ = makeCanvas(256, 128), g = c.getContext('2d'), im = g.createImageData(256, 128), d = im.data;
  for (let y = 0; y < 128; y++) for (let x = 0; x < 256; x++) { const h = hash01(y * 256 + (x >> 1) + 9000), v = h * h * 255, i = (y * 256 + x) * 4; d[i] = v * 0.92; d[i + 1] = v * 0.94; d[i + 2] = v; d[i + 3] = 255; }
  g.putImageData(im, 0, 0);
  return c;
}
function scrGlass(w, h) {                                        // what lies over every picture: lines, a dark rim, the window of some other room
  if (SCR_GLASS) return SCR_GLASS;
  const c = SCR_GLASS = makeCanvas(w, h), g = c.getContext('2d'), im = g.createImageData(w, h), d = im.data;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const u = Math.abs((x + 0.5) / w * 2 - 1), v = Math.abs((y + 0.5) / h * 2 - 1), e = clamp(Math.pow(u, 5) * 0.55 + Math.pow(v, 5) * 0.55, 0, 0.75), s = x + y, i = (y * w + x) * 4;
    const shine = (s > 34 && s < 46) || (s > 50 && s < 54) ? 1 : 0;
    if (shine && y < h * 0.62) { d[i] = d[i + 1] = 215; d[i + 2] = 240; d[i + 3] = y & 1 ? 7 : 13; if (e > 0.12) d[i + 3] = 0; } else { d[i + 3] = Math.round(255 * clamp(e + (y & 1 ? 0.2 : 0), 0, 0.85)); }
  }
  g.putImageData(im, 0, 0);
  return c;
}

// ---- his poses, written down ---------------------------------------------------------------------------------
function scrRecord(V, sc) {
  const st = sc.st, p = st.p, b = st.boss, h = heroPose(st, sc.A), m = Assets.meta(heroArt()), i = V.n = V.n + 1, k = i % SCR_MEM;
  V.x[k] = p.x; V.y[k] = p.y - (p.dead > 0 ? 0 : 0); V.f[k] = p.face; V.q[k] = m && m.anims ? animFrame(m, h.anim, h.t, h.frame) : 0;
  V.b[k] = b.state === 'dizzy' && b.t > SCR_WARM ? b.bx : -99; V.sx[k] = -99;
  for (let j = 0; j < st.shots.length; j++) if (st.shots[j].type === 'paper') { V.sx[k] = st.shots[j].x; V.sy[k] = st.shots[j].y - 3; }
}
function scrAgo(V, sec) { return ((Math.max(1, V.n - SCR_MEM + 2, V.n - Math.round(sec * SCR_HZ))) % SCR_MEM + SCR_MEM) % SCR_MEM; }
// Pose k of the memory with its feet at x, y. im: the sheet to take him from, s: its size against the original, z: how large to show it.
function scrHim(g, V, k, im, s, z, x, y, flip) {
  const m = Assets.meta(heroArt());
  if (!im || !m || !m.cell) { R(g, Math.round(x - 5 * z), Math.round(y - 22 * z), Math.round(10 * z), Math.round(22 * z), '#c9c4ea'); return; }
  const cw = m.cell[0] * s, ch = m.cell[1] * s, q = V.q[k], cols = m.cols || 1, l = (V.f[k] < 0) !== !!flip;
  g.save(); g.translate(Math.round(x), Math.round(y)); if (l) g.scale(-1, 1);
  g.drawImage(im, (q % cols) * cw, Math.floor(q / cols) * ch, cw, ch, Math.round(-m.anchor[0] * s * z), Math.round(-m.anchor[1] * s * z), Math.round(cw * z), Math.round(ch * z));
  g.restore();
}
// The room from the side at half size (one pixel per unit), with everything that lives on the wall in it once more, and smaller.
function scrSide(g, V, w, h, x, y, k) {
  const im = scrRoom(0.5), cx = Math.round(clamp(x - w / 2, 0, VW - w)), cy = Math.round(clamp(y - 42, 30, 139 - h));
  R(g, 0, 0, w, h, '#0b0914');
  if (im) g.drawImage(im, cx, cy, w, h, 0, 0, w, h);
  for (let i = 3; i < 9; i++) { const q = SCR[i], sx = Math.round(q.x - q.w / 2 - cx), sy = Math.round(q.y - q.h - cy); if (sx > -44 && sx < w && sy < h && V.tape[i] < 0) { g.globalAlpha = 0.7; g.drawImage(V.c[i], sx, sy, Math.round(q.w), Math.round(q.h)); g.globalAlpha = 1; } }
  for (let c = 0; c < 2; c++) { const lx = (c ? 192 : 0) - cx; R(g, lx, 96 - cy, 48, 3, '#6d6796'); R(g, lx, 96 - cy, 48, 1, '#b5aee0'); }
  if (V.b[k] > -50) { const bx = Math.round(V.b[k] - cx); g.globalAlpha = 0.5; R(g, bx - 6, 118 - cy, 12, 10, SCR_HOT); g.globalAlpha = 1; R(g, bx - 4, 126 - cy, 8, 2, '#ffd9c0'); }
  if (V.sx[k] > -50) R(g, Math.round(V.sx[k] - cx) - 2, Math.round(V.sy[k] - cy) - 2, 4, 4, '#dfe3ee');
  return [cx, cy];
}
function scrGrade(g, w, h, tint, k, dark) {                      // one colour per camera, and never brighter than the man in front of it
  if (tint) { g.globalCompositeOperation = 'color'; g.globalAlpha = k; R(g, 0, 0, w, h, tint); }
  if (dark) { g.globalCompositeOperation = 'multiply'; g.globalAlpha = 1; R(g, 0, 0, w, h, dark); }
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
}

// ---- the nine angles ----------------------------------------------------------------------------------------------
const SCR_FEED = {
  // Over his shoulder. There is the wall, and he is on it, and there is the wall.
  behind(g, V, w, h, t) {
    const k = scrAgo(V, 0.12), dx = (VW / 2 - V.x[k]) * 0.2, up = (128 - V.y[k]) * 0.4, id = 'back_' + scrId(), run = Math.abs(V.x[k] - V.x[scrAgo(V, 0.2)]) > 2;
    R(g, 0, 0, w, h, '#15112a'); for (let i = 0; i < 4; i++) { g.globalAlpha = 0.5 - i * 0.1; R(g, 0, h - 4 - i * 4, w, 4, '#2c2550'); } g.globalAlpha = 1;
    for (let i = 0; i < 9; i++) {
      const x = Math.round(w / 2 - 40 + dx + (i % 3) * 28), y = 1 + Math.floor(i / 3) * 17 + Math.round(up * 0.3);
      R(g, x - 1, y - 1, 26, 17, '#3a3260'); if (V.tape[i] < 0) { g.drawImage(V.c[i], x, y, 24, 15); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.2; R(g, x, y, 24, 15, '#4a4488'); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; } else { R(g, x, y, 24, 15, '#08070d'); line(g, x + 3, y + 11, x + 20, y + 3, '#9a9db0'); line(g, x + 3, y + 12, x + 20, y + 4, '#5f6274'); }
    }
    const y = h + 1 + (run ? Math.round(Math.sin(V.x[k] * 0.42) * 1.6) + 1 : 0) - Math.round(up);
    if (!drawPart(g, 'boss_screens', id, w / 2 + V.f[k] * 2, y, { flip: V.f[k] < 0 })) { for (let i = 0; i < 22; i++) { const q = Math.round(8 + Math.sqrt(i) * 3.4); R(g, w / 2 - q, y - 22 + i, q * 2, 1, '#0a0812'); } for (let i = 0; i < 16; i++) R(g, w / 2 - Math.round(1 + i * 0.52), y - 38 + i, Math.round(2 + i * 1.04), 1, '#5f6880'); }
  },
  // From the ceiling: a hat with feet.
  above(g, V, w, h, t, sc) {
    const k = scrAgo(V, 0.1), b = sc.st.boss, z = 0.8, cx = clamp(V.x[k] - w / 2 / z, 0, VW - w / z), hi = (128 - V.y[k]) / 40, X = (x) => Math.round((x - cx) * z);
    R(g, 0, 0, w, h, '#1d1930');
    for (let x = 0; x <= VW; x += 24) R(g, X(x), 9, 1, h - 9, '#2b2646'); for (let y = 9; y < h; y += 15) R(g, 0, y, w, 1, '#2b2646');
    R(g, 0, 0, w, 9, '#0c0a16');
    for (let c = 0; c < 3; c++) { let n = 0; for (let r = 0; r < 3; r++) if (V.tape[c + r * 3] < 0) n++; if (n) { g.globalAlpha = 0.25 + 0.25 * n; R(g, X(SCR[c].x - 21), 6, Math.round(42 * z), 3, '#c3b8ff'); g.globalAlpha *= 0.3; R(g, X(SCR[c].x - 21), 9, Math.round(42 * z), 8, '#c3b8ff'); g.globalAlpha = 1; } }
    for (let c = 0; c < 2; c++) { const x = X(c ? 192 : 0); g.globalAlpha = 0.5; R(g, x + 3, 27, Math.round(48 * z), 20, '#06050c'); g.globalAlpha = 1; R(g, x, 22, Math.round(48 * z), 20, '#4a4470'); R(g, x, 22, Math.round(48 * z), 1, '#8d86bd'); }
    if (V.b[k] > -50) { const x = X(V.b[k]); g.globalAlpha = 0.35; R(g, x - 8, 26, 17, 13, SCR_HOT); g.globalAlpha = 0.9; R(g, x - 5, 28, 11, 9, '#ffb48a'); R(g, x - 3, 30, 7, 5, '#ffffff'); g.globalAlpha = 1; }
    if (b.zone) for (let c = 0; c < 3; c++) if (b.zone & (1 << c)) { g.globalAlpha = b.t > b.wind ? 0.7 : 0.16 + 0.16 * (((t * 10) | 0) % 2); R(g, X(c * SCR_THIRD), 9, Math.round(SCR_THIRD * z), h, b.t > b.wind ? '#bfe9ff' : SCR_WAKE); g.globalAlpha = 1; }
    for (let i = 0; i < sc.st.ents.length; i++) { const e = sc.st.ents[i], x = X(e.x); R(g, x - 4, 29, 8, 8, '#0a0812'); R(g, x - 3, 30, 6, 6, '#c9c4d8'); R(g, x - 1, 32, 3, 3, SCR_HOT); }
    if (V.sx[k] > -50) { const x = X(V.sx[k]); R(g, x - 2, 31, 5, 5, '#0a0812'); R(g, x - 1, 32, 3, 3, '#dfe3ee'); }
    const x = X(V.x[k]), s = 1 + hi * 0.35, step = Math.abs(V.x[k] - V.x[scrAgo(V, 0.2)]) > 2 ? ((V.x[k] / 9) | 0) & 1 : 0;
    g.globalAlpha = 0.5; R(g, x - 9 + Math.round(hi * 10), 25 + Math.round(hi * 11), 19, 19, '#06050c'); g.globalAlpha = 1;
    if (!drawPart(g, 'boss_screens', 'top_' + scrId() + step, x, 34, { flip: V.f[k] < 0, sx: s, sy: s })) { R(g, x - 5, 27, 10, 14, '#0a0812'); R(g, x - 4, 28, 8, 12, '#4a7a5a'); R(g, x - 4, 31, 8, 7, '#c9d2e2'); }
  },
  // Much too close.
  close(g, V, w, h, t) {
    const k = scrAgo(V, 0.2), im = Assets.img(heroArt()), m = Assets.meta(heroArt()), z = 6, H0 = (scrArt('heads') || {})[scrId()];
    R(g, 0, 0, w, h, '#2a2036'); for (let i = 0; i < 5; i++) { g.globalAlpha = 0.25; R(g, 0, i * 11, w, 5, '#3a2c48'); } g.globalAlpha = 1;
    if (!im || !m || !m.cell) return;
    const q = V.q[k], c = (H0 && H0.face[q]) || [44, 18], col = q % m.cols, row = Math.floor(q / m.cols), l = V.f[k] < 0, j = REDUCED ? 0 : Math.sin(t * 2.1) * 1.4, n = Math.ceil(w / z) + 2, o = Math.ceil(h / z) + 2;
    g.save(); if (l) { g.translate(w, 0); g.scale(-1, 1); }
    g.drawImage(im, col * m.cell[0] + Math.round(c[0] - n / 2), row * m.cell[1] + Math.round(c[1] - o / 2), n, o, Math.round(-z + j * 2), Math.round(-z + j), n * z, o * z);
    g.restore();
  },
  // Two seconds late.
  late(g, V, w, h) {
    const k = scrAgo(V, 2), o = scrSide(g, V, w, h, V.x[k], V.y[k], k);
    scrHim(g, V, k, scrHalf(), 0.5, 1, V.x[k] - o[0], V.y[k] - o[1]); R(g, 3, 3, 27, 13, '#0a120e'); txt(g, '-2 S', 5, 5, 'ui', '#b9ffc4');
  },
  // The whole room, and nobody in it. Tape flies out of nowhere.
  empty(g, V, w, h, t, sc) {
    const im = scrRoom(0.175), k = scrAgo(V, 0.1), z = 0.35, st = sc.st, y0 = Math.round(h - 56 + 3);
    R(g, 0, 0, w, h, '#0b0914'); if (im) g.drawImage(im, 0, y0);
    for (let i = 0; i < 9; i++) if (V.tape[i] < 0) { const q = SCR[i].px; g.globalAlpha = 0.6; g.drawImage(V.c[i], Math.round(q[0] * 0.175), y0 + Math.round(q[1] * 0.175), 15, 9); g.globalAlpha = 1; }
    for (let c = 0; c < 2; c++) R(g, c ? 67 : 0, y0 + 33, 17, 2, '#9a93c6');
    if (V.b[k] > -50) { const x = Math.round(V.b[k] * z); R(g, x - 3, y0 + 42, 6, 3, SCR_HOT); R(g, x - 1, y0 + 43, 3, 2, '#fff0dc'); }
    if (V.sx[k] > -50) R(g, Math.round(V.sx[k] * z) - 1, y0 + Math.round(V.sy[k] * z) - 1, 3, 3, '#ffffff');
    for (let i = 0; i < st.ents.length; i++) { const e = st.ents[i]; R(g, Math.round(e.x * z) - 2, y0 + Math.round(e.y * z) - 4, 4, 4, '#ff8a96'); }
  },
  // Without his hat. He has never seen this angle.
  bare(g, V, w, h) {
    const k = scrAgo(V, 0.15), im = Assets.img(scrArena()), cx = Math.round(clamp(V.x[k] * S - w / 2, 0, W - w)), cy = Math.round(Math.min(262 - h, V.y[k] * S - 59)), b = scrBare();
    R(g, 0, 0, w, h, '#120f1e'); if (im) { g.globalAlpha = 0.8; g.drawImage(im, cx, Math.max(0, cy), w, h, 0, 0, w, h); g.globalAlpha = 1; }
    scrHim(g, V, k, b || Assets.img(heroArt()), 1, 1, V.x[k] * S - cx, V.y[k] * S - cy);
  },
  // Warm. Except for the foil: it works.
  heat(g, V, w, h, t) {
    const k = scrAgo(V, 0.15), cx = clamp(V.x[k] - w / 2, 0, VW - w), cy = clamp(V.y[k] - 42, 60, 139 - h);
    R(g, 0, 0, w, h, '#0c0a2e');
    for (let i = 3; i < 9; i++) { const q = SCR[i], x = Math.round(q.x - q.w / 2 - cx), y = Math.round(q.y - q.h - cy); R(g, x - 2, y - 2, q.w + 4, q.h + 4, '#17124a'); if (V.tape[i] < 0) { R(g, x, y, q.w, q.h, '#3a1a6a'); R(g, x + 5, y + 4, q.w - 10, q.h - 8, '#5a1f74'); } }
    R(g, 0, Math.round(128 - cy), w, h, '#141046'); for (let c = 0; c < 2; c++) R(g, Math.round((c ? 192 : 0) - cx), Math.round(96 - cy), 48, 3, '#2a2068');
    for (let i = 3; i > 0; i--) { const q = scrAgo(V, i * 0.8 + mod(V.n, 24) / SCR_HZ); if (V.y[q] > 127) { g.globalAlpha = 0.75 - i * 0.18; R(g, Math.round(V.x[q] - cx) - 5, Math.round(128 - cy), 10, 2, '#d8423a'); R(g, Math.round(V.x[q] - cx) - 2, Math.round(128 - cy), 5, 1, '#ff9a2e'); } } g.globalAlpha = 1;       // where he has just stood
    if (V.b[k] > -50) R(g, Math.round(V.b[k] - cx) - 6, Math.round(124 - cy), 12, 4, '#ffffff');
    scrHim(g, V, k, scrHeat(), 0.5, 1, V.x[k] - cx, V.y[k] - cy);
  },
  // Slippers.
  feet(g, V, w, h) {
    const k = scrAgo(V, 0.12), im = Assets.img(heroArt()), y = h - 13, off = Math.round(V.x[k] * 4);
    R(g, 0, 0, w, h, '#14111f'); for (let i = 0; i < 4; i++) { g.globalAlpha = 0.5 - i * 0.1; R(g, 0, y - 5 - i * 7, w, 6, '#221d38'); } g.globalAlpha = 1;
    for (let x = -mod(off * 0.5, 40); x < w; x += 40) R(g, Math.round(x), 8, 24, y - 16, '#1c1830');
    R(g, 0, y, w, 13, '#2f2a4c'); R(g, 0, y, w, 1, '#8d86bd');
    for (let i = -1; i < 4; i++) line(g, -mod(off, 52) + i * 52 + 14, y + 1, -mod(off, 52) + i * 52 - 4, h, '#1c1830');
    g.save(); g.beginPath(); g.rect(0, y, w, 13); g.clip(); g.globalAlpha = 0.25; g.translate(0, y * 2 + 2); g.scale(1, -1); scrHim(g, V, k, im, 1, 2, w / 2, y + (128 - V.y[k]) * 4 * -1); g.restore();
    scrHim(g, V, k, im, 1, 2, w / 2, y + 2 - (128 - V.y[k]) * 4);
  },
  // And one of them looks back. This is not the room. This is who sits in front of the screen at home.
  home(g, V, w, h, t, sc) {
    const b = sc.st.boss, f = V.ouch < 1.3 ? 'alarmed' : (b.eye >= 0 ? 'suspicious' : 'neutral'), m = Assets.meta('faces'), im = Assets.img('faces'), l = 0.75 + 0.25 * hash01(Math.floor(t * 7));
    R(g, 0, 0, w, h, '#101c26'); R(g, 0, 0, w, 20, '#152631');
    [[6, 5, 13, 9], [23, 9, 9, 12], [60, 4, 16, 11], [66, 19, 10, 8]].forEach((q) => { R(g, q[0], q[1], q[2], q[3], '#2a4450'); R(g, q[0] + 1, q[1] + 1, q[2] - 2, 1, '#3f6470'); }); line(g, 12, 7, 27, 13, '#7d2a38'); line(g, 27, 13, 68, 8, '#7d2a38');
    if (!im || !m || !m.anims) return;
    const q = animFrame(m, f, t), cw = m.cell[0], ch = m.cell[1], x = Math.round(w / 2 - cw / 2), look = sc.st.p.x < SCR[8].x ? -1 : 1;
    g.save(); if (look < 0) { g.translate(w, 0); g.scale(-1, 1); } g.drawImage(im, (q % m.cols) * cw, Math.floor(q / m.cols) * ch, cw, ch, x, h - ch + 1, cw, ch); g.restore();
    g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.16 * l; R(g, 0, 0, w, h, '#5fffe0'); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  },
};

// ---- the eye --------------------------------------------------------------------------------------------------------
const SCR_BALL = {}, SCR_IRIS = {};
function scrBall(w, h) {                                         // the white of it, with too little sleep in it
  const key = w + 'x' + h;
  if (SCR_BALL[key]) return SCR_BALL[key];
  const c = SCR_BALL[key] = makeCanvas(w, h), g = c.getContext('2d'), im = g.createImageData(w, h), d = im.data;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const u = (x + 0.5 - w / 2) / (w * 0.46), v = (y + 0.5 - h / 2) / (h * 0.5), e = u * u * 0.75 + v * v * 0.6, th = (LDITHER[(x & 3) + ((y & 3) << 2)] / 16 - 0.5) * 0.12, k = clamp(1.02 - e * 0.72 + th, 0.16, 1), i = (y * w + x) * 4;
    d[i] = 246 * k; d[i + 1] = 222 * Math.pow(k, 1.25); d[i + 2] = 176 * Math.pow(k, 1.6); d[i + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  for (let i = 0; i < 9; i++) {                                  // veins
    const l = i % 2 ? 1 : -1; let x = w / 2 + l * w * 0.45, y = h * (0.3 + hash01(i + 40) * 0.42);
    for (let s = 0; s < 5; s++) { const nx = x - l * (2 + hash01(i * 9 + s) * 4), ny = y + (hash01(i * 13 + s) - 0.5) * 6; g.globalAlpha = 0.75 - s * 0.12; line(g, x, y, nx, ny, '#b8402a'); x = nx; y = ny; }
  }
  return c;
}
function scrIris(r, hot) {
  const key = r + (hot ? '!' : '');
  if (SCR_IRIS[key]) return SCR_IRIS[key];
  const n = r * 2 + 3, c = SCR_IRIS[key] = makeCanvas(n, n), g = c.getContext('2d'), im = g.createImageData(n, n), d = im.data, ramp = (hot ? ['#2a0408', '#7d1020', '#d8263a', '#ff5a4a', '#ffc08a'] : ['#2a1004', '#7d3a0a', '#d8801a', '#ffb83a', '#fff0b0']).map(hexRgb);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const dx = x + 0.5 - n / 2, dy = y + 0.5 - n / 2, l = Math.sqrt(dx * dx + dy * dy) / r, i = (y * n + x) * 4;
    if (l > 1.02) continue;
    const a = Math.atan2(dy, dx), fib = 0.5 + 0.5 * Math.sin(a * 17 + Math.sin(a * 5) * 2 + l * 4), up = dy < 0 ? 0 : 0.6 * (dy / r);
    let v = l > 0.93 ? 0.2 : (l > 0.84 ? 1 : (l < 0.44 ? 0 : 1.3 + fib * 1.5 + up + (l < 0.54 ? 1 : 0)));
    v = clamp(v, 0, 4); const k = Math.min(3, Math.floor(v)), q = v - k > LDITHER[(x & 3) + ((y & 3) << 2)] / 16 ? 1 : 0;
    for (let j = 0; j < 3; j++) d[i + j] = l < 0.43 ? [9, 5, 9][j] : ramp[k + q][j];
    d[i + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  return c;
}
// lid 0..1, gx and gy: where it looks, in px from the middle.
function scrEye(g, w, h, lid, gx, gy, hot, t) {
  const cx = w / 2, cy = Math.round(h / 2) + 1, a = w * 0.455, up = h * 0.47 * lid, low = h * 0.4 * lid, wob = REDUCED ? 0 : Math.round(Math.sin(t * 39) * (hot ? 0.8 : 0.4)), skin = hot ? '#1d070d' : '#170c12', rim = hot ? '#ff6a52' : '#e8a94a';
  R(g, 0, 0, w, h, skin);
  if (lid > 0.05) {
    g.drawImage(scrBall(w, h), 0, 0);
    const ir = scrIris(Math.round(h * 0.3), hot), x = Math.round(cx + gx - ir.width / 2) + wob, y = Math.round(cy - 1 + gy - ir.height / 2);
    const r0 = ir.width / 2; g.globalAlpha = 0.4; for (let q = -r0; q < r0; q++) { const c = Math.round(Math.sqrt(Math.max(0, r0 * r0 - q * q))); R(g, x + r0 - c - 1, Math.round(y + r0 + q), c * 2 + 3, 1, '#7a3a1a'); } g.globalAlpha = 1;
    g.drawImage(ir, x, y); R(g, x + Math.round(ir.width * 0.32), y + Math.round(ir.height * 0.24), 4, 4, '#ffffff'); R(g, x + Math.round(ir.width * 0.62), y + Math.round(ir.height * 0.66), 2, 2, hot ? '#ffc0a0' : '#ffe9b0');
  }
  for (let x = 0; x < w; x++) {                                  // the lids, a column at a time
    const u = (x + 0.5 - cx) / a, k = Math.abs(u) < 1 ? 1 - u * u : 0, y0 = Math.round(cy - up * Math.pow(k, 0.8)), y1 = Math.round(cy + low * Math.pow(k, 0.95));
    R(g, x, 0, 1, y0, skin); R(g, x, y1, 1, h - y1, skin);
    if (k > 0) {
      if (y1 > y0 + 3) { g.globalAlpha = 0.45; R(g, x, y0, 1, 3, '#2a0d08'); g.globalAlpha = 1; }          // the shadow of the upper lid
      R(g, x, y0 - 2, 1, 2, rim); if (k > 0.12) R(g, x, y1, 1, 1, hot ? '#8f2a26' : '#8f5a26');
      g.globalAlpha = 0.35; R(g, x, y0 - 7 - Math.round(3 * k), 1, 1, rim); g.globalAlpha = 1;
    }
  }
  if (lid > 0.2) for (let i = 0; i < 9; i++) { const u = -0.8 + i * 0.2, k = 1 - u * u, x = cx + u * a, y = cy - up * Math.pow(k, 0.8) - 2; line(g, x, y, x + u * 5, y - 4 - k * 2, rim); }          // lashes
}

// ---- one screen, painted again ----------------------------------------------------------------------------------------
const SCR_CUT = {};
function scrCut(word) {                                          // 'HOLD' -> H, OL, D: no letter is cut by a frame
  if (SCR_CUT[word]) return SCR_CUT[word];
  const n = word.length, a = Math.floor(n / 3), r = n % 3, l = n < 3 ? ['', word, ''] : [word.slice(0, a + (r === 2 ? 1 : 0)), '', ''];
  if (n > 2) { const b = a + (r === 1 ? 1 : 0); l[1] = word.slice(l[0].length, l[0].length + b); l[2] = word.slice(l[0].length + b); }
  return (SCR_CUT[word] = l);
}
function scrFit(l, w, h) { let z = Math.min((h - 10) / 25, 1.8); for (let i = 0; i < 3; i++) if (l[i]) z = Math.min(z, (w - 10) / txtW(l[i], 'big')); return z; }          // one size for the whole word
const SCR_BIG = {};
function scrLetters(s, w, h, z) {                                // a few letters as large as the glass allows
  const key = s + z.toFixed(2);
  if (SCR_BIG[key]) return SCR_BIG[key];
  const c = SCR_BIG[key] = makeCanvas(w, h), g = c.getContext('2d'), tw = Math.max(1, txtW(s, 'big')), a = makeCanvas(tw * 3, 26 * 3), q = a.getContext('2d');
  q.imageSmoothingEnabled = false; txt(q, s, 0, 0, 'big', '#ffffff', { scale: 3 });
  g.imageSmoothingEnabled = true; g.drawImage(a, 0, 0, tw * 3, 75, Math.round((w - tw * z) / 2), Math.round((h - 25 * z) / 2), Math.round(tw * z), Math.round(25 * z));
  try { const im = g.getImageData(0, 0, w, h), d = im.data; for (let i = 3; i < d.length; i += 4) d[i] = d[i] > 127 ? 255 : 0; g.putImageData(im, 0, 0); } catch (err) { /* a browser may refuse to read pixels: then their edges stay soft */ }
  return c;
}
function scrPaint(sc, V, i, t) {
  const c = V.c[i], g = c.getContext('2d'), w = c.width, h = c.height, b = sc.st.boss, cam = V.cam[i];
  g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = false; g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  let fuzz = V.fuzz[i];
  if (V.lid[i] > 0.04 || (b.state === 'aim' && b.eye === i)) {
    scrEye(g, w, h, V.lid[i], V.gx, V.gy, V.red > 0.5 && b.state !== 'dizzy', t);
    fuzz = Math.max(fuzz * 0.5, b.state === 'aim' ? 0.16 : 0.05);
  } else if (V.seen < 0.9 && b.state !== 'down') {                // they all got that
    const im = Assets.img(heroArt()), m = Assets.meta(heroArt()), q = m && m.anims ? animFrame(m, 'hurt', 0) : 0, f = ((scrArt('heads') || {})[scrId()] || { face: [] }).face[q] || [40, 20], z = 2, a = Math.ceil(w / z), o = Math.ceil(h / z), sx = clamp(Math.round(f[0] - a / 2), 0, 80 - a), sy = Math.max(0, Math.round(f[1] - o * 0.45));
    R(g, 0, 0, w, h, '#7a1626'); for (let r = 0; r < 4; r++) { g.globalAlpha = 0.3; R(g, 0, r * 14, w, 7, '#a02236'); } g.globalAlpha = 1;
    if (im && m && m.cell) g.drawImage(im, (q % m.cols) * m.cell[0] + sx, Math.floor(q / m.cols) * m.cell[1] + sy, a, o, 0, 0, a * z, o * z);
    scrGrade(g, w, h, '#ff4a5a', 0.72); if (V.seen < 0.12) R(g, 0, 0, w, h, '#ffffff');          // the shutter
  } else if (b.state === 'bubbles' && b.t < 3.1 && (REDUCED || ((t * 9 + i * 0.4) | 0) % 17 !== 0)) {
    const l = (sc.bossDef.taunts[b.taunt % sc.bossDef.taunts.length] || '').split(' '), cut = scrCut(l[Math.floor(i / 3)] || ''), s = cut[i % 3], j = !REDUCED && ((t * 21 + i) | 0) % 9 === 0 ? 3 : 0, gone = b.n > Math.floor(i / 3);
    R(g, 0, 0, w, h, scrSkin().words[0]); if (s) { const c = scrLetters(s, w, h, scrFit(cut, w, h)); g.globalAlpha = 0.4; g.drawImage(c, 2 + j, 1); g.globalAlpha = gone ? 0.45 : 1; g.drawImage(c, j, 0); g.globalAlpha = 1; }
    scrGrade(g, w, h, '', 0, scrSkin().words[gone ? 1 : 2]); fuzz = Math.max(fuzz, 0.1);          // a word that has flown off stays as a ghost
  } else {
    (SCR_FEED[cam] || SCR_FEED.late)(g, V, w, h, t, sc);
    g.setTransform(1, 0, 0, 1, 0, 0);
    if (SCR_TINT[cam]) scrGrade(g, w, h, SCR_TINT[cam], 0.42);
    g.globalCompositeOperation = 'lighter'; g.globalAlpha = 1; R(g, 0, 0, w, h, '#14142a'); g.globalCompositeOperation = 'source-over';                      // a tube is never quite black
    const y = Math.round(mod(t * 17 + i * 31, h + 26)) - 20; g.globalAlpha = 0.06; R(g, 0, y, w, 14, '#ffffff'); g.globalAlpha = 1;       // the bar that wanders over every cheap picture
    fuzz = Math.max(fuzz, 0.06);
  }
  if (fuzz > 0.01) { const n = (REDUCED ? 0 : Math.floor(t * 30)) + i * 7; g.globalAlpha = Math.min(1, fuzz); g.globalCompositeOperation = fuzz > 0.5 ? 'source-over' : 'screen'; g.drawImage(scrFuzz(), Math.floor(hash01(n) * 170), Math.floor(hash01(n + 50) * 72), w, h, 0, 0, w, h); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; }
  g.drawImage(scrGlass(w, h), 0, 0);
}

// ---- the wall -------------------------------------------------------------------------------------------------------------
function scrView() { const sc = G.scene; return sc && sc.isBoss && sc.bossDef && sc.bossDef.look === 'screens' ? sc.D : null; }
const SCR_SHADE = { sil: '#120e26', a: 0.3, rot: 0, sy: 0 };
// Strip i, its middle at x, y. k 0..1: how much of it is on the glass already.
function scrTape(g, i, x, y, k, o) {
  const tilt = ((scrArt('tilt') || [])[i] || -20) * Math.PI / 180;
  if (k < 1) { g.save(); g.translate(Math.round(x), Math.round(y)); g.rotate(tilt); g.beginPath(); g.rect(-62, -20, 124 * k, 40); g.clip(); g.rotate(-tilt); g.translate(-Math.round(x), -Math.round(y)); }
  if (drawPart(g, 'boss_screens', 'tape' + i, x, y, o)) { const V = scrView(), q = SCR_SHADE; q.rot = (o && o.rot) || 0; q.sy = (o && o.sy) || 0; q.a = 0.26 + 0.3 * (V ? V.gloom : 0); drawPart(g, 'boss_screens', 'tape' + i, x, y, q); }          // tape does not shine: it takes the shade of the room
  else { g.save(); g.translate(Math.round(x), Math.round(y)); g.rotate(tilt); R(g, -52, -10, 104, 20, '#8b8f9e'); R(g, -52, -10, 104, 2, '#d6dae6'); g.restore(); }
  if (k < 1) g.restore();
}
// The last strip hangs on by one corner, swings, and drops to the desk.
function scrPeel(g, i, x, y, k) {
  const tilt = ((scrArt('tilt') || [])[i] || -20) * Math.PI / 180, l = tilt > 0 ? -1 : 1, px = x + l * Math.cos(tilt) * 48, py = y + l * Math.sin(tilt) * 48;          // the higher end is the one that holds
  const a = Math.min(k, 0.75), swing = (1.15 * ease(a / 0.5) + Math.sin(a * 17) * 0.14 * Math.exp(-a * 3)) * -l, f = Math.max(0, k - 0.75), rot = swing - l * f * 2.4, dx = x - px, dy = y - py, c = Math.cos(rot), s = Math.sin(rot);
  const X = px + dx * c - dy * s + l * f * 16, Y = py + dx * s + dy * c + 420 * f * f;
  if (Y < 238) scrTape(g, i, X, Y, 1, { rot: rot }); else { g.save(); g.translate(Math.round(X), 241); g.scale(1, 0.45); scrTape(g, i, 0, 0, 1, { rot: Math.round((rot + tilt) / Math.PI) * Math.PI - tilt }); g.restore(); }
}
function drawScrWall(g, ox, oy, t) {
  const V = scrView(), sc = G.scene;
  if (V && V.push >= 1) return;                                    // the picture is all there is by now
  if (V && V.gloom > 0.01) { g.globalAlpha = 0.62 * V.gloom; R(g, 0, 0, W, H, '#05040c'); g.globalAlpha = 1; }          // every screen that goes dark takes a little light out of the room
  const led = Assets.meta(scrArena()) && Assets.meta(scrArena()).standby;
  for (let i = 0; i < 9; i++) {
    const q = SCR[i].px, x = q[0] + ox, y = q[1] + oy, w = q[2], h = q[3];
    if (!V) { continue; }
    const on = V.on[i], T = V.tape[i], eye = V.lid[i] > 0.04;
    if (on > 0) {
      const v = on < 0.5 ? 1 : Math.max(2, Math.round(h * ease((on - 0.5) * 2))), u = on < 0.5 ? Math.max(2, Math.round(w * on * 2)) : w, px = x + ((w - u) >> 1), py = y + ((h - v) >> 1);
      R(g, x, y, w, h, '#050409');
      if (on < 0.5) R(g, px, py, u, 2, '#f4f0ff');
      else {
        g.globalAlpha = eye || V.seen < 0.9 ? 1 : 1 - V.blink * 0.55;                    // while one of them looks, the others go quiet
        g.drawImage(V.c[i], 0, 0, w, h, px, py, u, v);
        if (on < 1) { g.globalAlpha = 1 - on; R(g, px, py, u, v, '#ffffff'); }
        g.globalAlpha = 1;
      }
    }
    if (T >= 0) { if (i === scrLast(sc) && V.peel >= 0) scrPeel(g, i, x + w / 2, y + h / 2, V.peel); else scrTape(g, i, x + w / 2, y + h / 2, clamp(T / 0.1, 0, 1)); }
    if (led) R(g, led[i][0] + ox, led[i][1] + oy, 2, 1, T >= 0 && on <= 0 ? (((t * 1.3 + i) | 0) % 4 ? '#3a0c16' : '#ff3b4e') : (eye ? '#ffd35a' : '#7dffa0'));
    if (eye) { const a = clamp(V.lid[i] * 1.6, 0, 1); g.globalAlpha = a; const c = V.red > 0.5 && sc.st.boss.state !== 'dizzy' ? SCR_HOT : SCR_WAKE; R(g, x - 2, y - 2, w + 4, 2, c); R(g, x - 2, y + h, w + 4, 2, c); R(g, x - 2, y, 2, h, c); R(g, x + w, y, 2, h, c); g.globalAlpha = 1; }
  }
}
function scrLast(sc) { const b = sc.st.boss; return b.state === 'down' ? b.last : -1; }

// ---- its moods, once a frame ----------------------------------------------------------------------------------------------
function screensUpdate(sc, dt) {
  const st = sc.st, b = st.boss, p = st.p, t = G.t;
  if (!sc.D) { sc.D = newScreensView(); }
  const V = sc.D, down = b.state === 'down';
  V.acc += dt; while (V.acc >= 1 / SCR_HZ) { V.acc -= 1 / SCR_HZ; scrRecord(V, sc); }
  V.seen += dt; V.ouch += dt; V.word += dt;
  for (let i = 0; i < 9; i++) if (scrDark(b, i) && V.tape[i] < 0) V.tape[i] = 1;
  const dark = 9 - scrLeft(b);
  V.gloom += ((down ? 1 : dark / 9 * 0.6) - V.gloom) * Math.min(1, dt * 1.6);
  V.red += ((b.state === 'calm' || (b.ph === 2 && !down) ? 1 : 0) - V.red) * Math.min(1, dt * 4);
  const open = b.state === 'dizzy' ? b.eye : -1, wake = b.state === 'aim' ? b.eye : -1;
  V.blink += ((open >= 0 || wake >= 0 || (b.cl > 0 && b.ct < COPY.fall + 0.3) ? 1 : 0) - V.blink) * Math.min(1, dt * 7);
  // where it looks: at the place its light falls on, before that at him
  const e = b.eye >= 0 ? SCR[b.eye] : SCR[4], tx = b.state === 'dizzy' ? b.bx : p.x, ty = b.state === 'dizzy' ? 128 : p.y - 12, dx = tx - e.x, dy = ty - (e.y - e.h / 2), l = Math.max(1, Math.hypot(dx, dy)), k = Math.min(1, dt * 9);
  V.gx += (dx / l * 17 - V.gx) * k; V.gy += (dy / l * 8 - V.gy) * k;
  for (let i = 0; i < 9; i++) {
    let lid = 0;
    if (i === open && b.hop <= 0) lid = b.ph === 2 && b.stay < 0.3 ? 0.55 : 1;
    else if (i === open) lid = b.hop < 0.2 ? 0.3 : 0;             // it is on its way here
    else if (i === wake) lid = b.t < 0.16 ? 0 : 0.16 + 0.1 * Math.sin(t * 40);
    else if (b.state === 'calm' && V.tape[i] < 0) lid = b.t > 0.35 + (i % 3) * 0.08 && b.t < 1.6 ? 0.92 : 0;        // between the rounds all of them look at him at once
    V.lid[i] += (lid - V.lid[i]) * Math.min(1, dt * (lid ? 16 : 13)); if (V.lid[i] < 0.02) V.lid[i] = 0;
    // power: they come on one after the other, and go out like a tube
    if (V.tape[i] >= 0) { V.tape[i] += dt; if (!(down && i === b.last)) { if (V.tape[i] > 0.42) V.on[i] = Math.max(0, V.on[i] - dt * 5); V.fuzz[i] = V.tape[i] < 0.42 ? 0.75 : 1; } }
    else { const at = 0.35 + SCR_ORDER_ON.indexOf(i) * 0.19; if (b.state !== 'intro' || b.t > at) { if (V.on[i] === 0) { descSfx(['crt_on'], { vol: 0.16, rate: 1.5 + i * 0.06 }); sfx('blip', { vol: 0.6, rate: 0.7 + i * 0.05 }); V.fuzz[i] = 1; } V.on[i] = Math.min(1, V.on[i] + dt * 4.5); } }
    if (V.tape[i] < 0) V.fuzz[i] = Math.max(0, V.fuzz[i] - dt * 2.6);
  }
  if (b.state === 'dizzy' && b.t > SCR_WARM && !st.done) sfx('scan', { vol: 0.8, rate: 0.9 + b.ph * 0.12, pan: (b.bx - 120) / 150 });
  if (b.state === 'dizzy' && b.t > SCR_WARM && !REDUCED && ((t * 30) | 0) % 3 === 0) fx('spark', b.bx * S - b.bd * 6, 255, { n: 1, dir: -b.bd, pow: 0.5 });
  if (down) screensEnd(sc, V, dt);
  // two pictures a frame are painted again; whichever has an eye in it, always
  for (let n = 0, m = 0; n < 9 && m < (b.state === 'bubbles' ? 3 : 2); n++) { V.turn = (V.turn + 1) % 9; if (V.on[V.turn] > 0.4 && V.lid[V.turn] === 0 && V.turn !== scrLast(sc)) { scrPaint(sc, V, V.turn, t); m++; } }
  for (let i = 0, one = -1; i < 9; i++) {                          // when they all look at him it is one eye, copied
    if (!(V.lid[i] > 0 || wake === i)) continue;
    if (one >= 0 && b.state === 'calm' && Math.abs(V.lid[i] - V.lid[one]) < 0.04) { const g = V.c[i].getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.drawImage(V.c[one], 0, 0); } else { scrPaint(sc, V, i, t); one = i; }
  }
}
const SCR_ORDER_ON = [0, 1, 2, 5, 8, 7, 6, 3, 4];                 // round the wall, the middle one last

// ---- what it does to the senses ----------------------------------------------------------------------------------------------
const SCR_AT = SCR.map((q) => [q.px[0] + q.px[2] / 2, q.px[1] + q.px[3] / 2]);
function scrMid(i) { return SCR_AT[i]; }
function screensOn(sc, e) {
  const V = sc.D || (sc.D = newScreensView()), k = e[0], x = e[1] * S, y = e[2] * S, q = e[3], b = sc.st.boss, pan = clamp((x - 240) / 300, -0.7, 0.7);
  switch (k) {
    case 'aim': descSfx(['servo_cam', 'servo'], { pan: (scrMid(q)[0] - 240) / 300, rate: 1.1 }); V.fuzz[q] = 1; return true;
    case 'dizzy': descSfx(['iris', 'eye'], { pan: pan }); sc.shout('NOW.', GOLD, 0.7); fx('ring', x, y, { r: 56, col: SCR_WAKE }); kick(1.5, 0.1); return true;
    case 'sweep': descSfx(['laser_on', 'laser'], { vol: 0.7, rate: 0.8 }); return true;
    case 'turn': descSfx(['servo_cam', 'servo'], { pan: pan }); return true;
    case 'shut': descSfx(['shutter', 'iris'], { pan: pan }); return true;
    case 'hop': descSfx(['blip'], { pan: pan }); V.fuzz[q[1]] = 1; return true;
    case 'arrive': descSfx(['iris', 'eye'], { pan: pan, rate: 1.2, vol: 0.8 }); fx('ring', x, y, { r: 46, col: SCR_WAKE }); return true;
    case 'words': V.word = 0; descSfx(['glitch'], { vol: 1.1 }); for (let i = 0; i < 9; i++) if (V.tape[i] < 0) V.fuzz[i] = 0.9; return true;
    case 'summon': V.fuzz[q] = 1; fx('ring', x, y, { r: 36, col: '#ff8a96' }); fx('shard', x, y, { n: 6 }); return false;
    case 'charge': descSfx(['vent_warn'], { vol: 1.1 }); return true;
    case 'zap':
      descSfx(['zap', 'vent_arc'], { vol: 1.2 }); kick(6, 0.25); flash('#bfe9ff', 0.2, 0.12);
      for (let c = 0; c < 3; c++) if (q & (1 << c)) for (let i = 0; i < 4; i++) { fx('spark', (c + 0.14 + i * 0.24) * 160, 255, { n: 5, col: ['#ffffff', '#9fe4ff', '#5fb0ff'], pow: 1.1 }); if (i < 3) V.fuzz[c + i * 3] = 0.8; }          // the column that pays for it loses its picture
      return true;
    case 'phase':
      sfx('alarm'); Post.glitch(0.7, 0.4); kick(6, 0.5); flash('#ff2a3f', 0.25, 0.4); for (let i = 0; i < 9; i++) if (V.tape[i] < 0) V.fuzz[i] = 1;
      Post.set({ bloom: 0.38 + 0.04 * q, sat: 1.05 + 0.04 * q }); return true;
    case 'hurt': V.ouch = 0; if (q && q.by === 'beam') { V.seen = 0; descSfx(['seen', 'shutter'], { vol: 1.1 }); flash('#ffffff', 0.4, 0.14); } return false;
    case 'die': for (let i = 0; i < 9; i++) V.fuzz[i] = 1; return false;
    case 'deflect': return true;                                   // a second roll that came along with the first
    case 'bosshit': return true;                                   // 'taped' follows at once, and it is louder
    case 'taped': {
      V.tape[q] = 0; V.fuzz[q] = 0.8; sc.due = 0.55; sc.msg = null;
      descSfx(['tape', 'tear']); sfx('bosshit', { vol: 0.8 }); hitStop(0.1); sc.slowmo(0.5, 0.16); kick(6, 0.28); flash('#ffffff', 0.22, 0.1); Post.glitch(0.3, 0.14);
      fx('spark', x, y, { n: 12, pow: 1.2 }); fx('shard', x, y, { n: 9, col: ['#c9cdd8', '#8d91a0', '#ffffff'] }); fx('ring', x, y, { r: 66, col: '#ffffff' }); Pops.pop(x, q < 3 ? y + 86 : y - 20, 'TAPED.', PAPER, 1);
      if (V.cam[q] === 'empty') for (let i = 0; i < 9; i++) if (i !== q && V.tape[i] < 0 && i !== 4) { V.cam[i] = 'empty'; break; }
      if (scrLeft(b) === 1 && !scrSkin().cams) for (let i = 0; i < 9; i++) if (V.tape[i] < 0) V.cam[i] = 'empty';                      // the last one left: he is not on it
      return true;
    }
    case 'tick':                                                   // a roll that found nothing: once or twice he is told what he missed
      descSfx(['tick'], { pan: pan }); fx('shard', x, y - 6, { n: 3, pow: 0.5, col: ['#c9cdd8', '#8d91a0', '#ffffff'] });
      if (!sc.msg && b.state !== 'down') { if (b.state === 'dizzy' && b.eye >= 0 && b.eye < 3 && V.high < 2) { V.high++; sc.shout('HIGHER.', PAPER, 1.1); } else if (b.state !== 'dizzy' && b.hp === b.maxHp && V.told < 2) { V.told++; sc.shout(sc.look.hint, PAPER, 1.4); } }
      return true;
    case 'score': if (y < 70 && b.state !== 'down') { Pops.pop(x, y < 0 ? 188 : 168, q, GOLD); return true; } return false;                // up there the number would lie on the tape
    case 'bossdown': return true;                                  // 'last' follows
    case 'last':
      V.tape[q] = 0; V.fuzz[q] = 0.9; sc.cap = sc.next = sc.msg = null; sc.due = 0;
      descSfx(['tape', 'tear'], { vol: 1.1 }); sfx('bossdown', { vol: 0.7 }); stopSong(true); hitStop(0.24); sc.slowmo(0.3, 0.6); kick(9, 0.6); flash('#ffffff', 0.6, 0.3); Post.glitch(0.7, 0.35);
      fx('ring', x, y, { r: 130 }); fx('shard', x, y, { n: 16, col: ['#c9cdd8', '#8d91a0', '#ffffff'], pow: 1.3 }); fx('spark', x, y, { n: 16, pow: 1.4 }); return true;
    case 'dead': descSfx(['power_down', 'crt_off'], { vol: 0.9 }); Post.set({ bloom: 0.42, vignette: 0.62, sat: 0.95 }); if (typeof ambience === 'function') ambience(null); return true;
    case 'back': descSfx(['tubeoff', 'crt_on'], { vol: 0.5, rate: 0.7 }); return true;
    case 'peel': V.peel = 0; descSfx(['peel', 'tear'], { vol: 0.8, rate: 0.8 }); return true;
    case 'lastcard': sc.checkBossFacts(); return true;
    case 'clear': descSfx(['crt_on'], { vol: 0.45, rate: 0.8 }); if (typeof ambience === 'function') ambience('basement'); Post.set({ bloom: 0.36, vignette: 0.55, sat: 1 }); return true;
    case 'push': return true;
    case 'copysoon': case 'copy': case 'copyland': case 'copyhome': return copyOn(sc, V, e, x, y, pan);          // one of the nine is out (16p_copies.js)
    default: return false;
  }
}

// ---- light ---------------------------------------------------------------------------------------------------------------------
function screensLight(st, cam, sc) {
  const V = sc.D, b = st.boss;
  if (!V || V.push >= 1) return;
  for (let c = 0; c < 3; c++) {                                    // each column lights the floor in front of it
    let n = 0; for (let r = 0; r < 3; r++) n += V.on[c + r * 3] * (0.3 + 0.2 * r);
    if (n > 0) Light.point(SCR[c].x * S, 214, 150, scrSkin().cool, 0.42 * n * (1 - 0.45 * V.blink));
  }
  for (let i = 0; i < 9; i++) if (V.lid[i] > 0.05) { const m = scrMid(i); Light.point(m[0], m[1] + 20, 190, V.red > 0.5 && b.state !== 'dizzy' ? '#ff5a5a' : '#ffcf8a', 0.7 * V.lid[i]); }
  if (b.state === 'dizzy') { const hot = b.t > SCR_WARM; Light.point(b.bx * S, 240, hot ? 100 : 60, hot ? '#ff7a4a' : '#ffc45a', hot ? 1 : 0.5); }
  if (b.state === 'shock') { const hot = b.t > b.wind && b.t < b.wind + SCR_ZAP; for (let c = 0; c < 3; c++) if (b.zone & (1 << c)) Light.point((c + 0.5) * 160, 246, 170, hot ? '#bfe9ff' : '#ffb347', hot ? 1 : 0.35 + 0.35 * clamp(b.t / b.wind, 0, 1)); }
  if (V.red > 0) { const a = REDUCED ? 0.5 : 0.5 + 0.5 * Math.sin(G.t * 5.2); Light.point(30, 60, 240, '#ff3a3a', 0.4 * V.red * a); Light.point(450, 60, 240, '#ff3a3a', 0.4 * V.red * a); }
  if (V.sleep > 0) { const m = scrMid(b.last), a = V.sleep; Light.point(m[0], 226, 210, scrSkin().room[0], 0.95 * a); Light.point(m[0], 190, 110, scrSkin().room[1], 0.6 * a); }
}

// ---- what shines by itself -----------------------------------------------------------------------------------------------------------
const SCR_PLATES = {};
function scrPlate(g, s, t, red) {                                  // his words fly as pieces of the picture: light letters on black glass
  const word = s.word, key = word + (red ? '!' : '') + (s.vx < 0 ? '<' : '>');
  let c = SCR_PLATES[key];
  if (!c) {
    const w = txtW(word, 'ui', 1) + 22, h = 27, q = (c = SCR_PLATES[key] = makeCanvas(w + 2, h + 8)).getContext('2d'), K = scrSkin().plate, rim = red ? '#c0384a' : K[0], hi = red ? '#ff9aa6' : K[1], tx = s.vx < 0 ? w - 15 : 7;
    R(q, 1, 0, w, h + 1, '#050408'); R(q, 0, 1, w + 2, h - 1, '#050408'); for (let i = 0; i < 7; i++) R(q, tx + (s.vx < 0 ? i : -i) + 1, h + i, 10 - i, 1, '#050408');
    R(q, 2, 1, w - 2, h - 2, rim); R(q, 1, 2, w, h - 4, rim); R(q, 2, 1, w - 2, 1, hi); for (let i = 0; i < 5; i++) R(q, tx + (s.vx < 0 ? i : -i) + 3, h - 2 + i, 6 - i, 1, rim);
    R(q, 3, 3, w - 4, h - 6, K[2]); q.globalAlpha = 0.5; for (let y = 4; y < h - 4; y += 2) R(q, 3, y, w - 4, 1, '#050408'); q.globalAlpha = 1;
    txt(q, word, (w + 2) / 2, 9, 'ui', red ? '#ffc4cc' : '#efeaff', { align: 'c', sp: 1 });
  }
  g.drawImage(c, Math.round(s.x * S - c.width / 2), Math.round(s.y * S) - 25 + (REDUCED ? 0 : Math.round(Math.sin(t * 14 + s.x * S * 0.02))));
  glow(g, s.x * S, s.y * S - 11, 40, red ? '#ff4a5a' : scrSkin().plate[3], 0.25);
}
function scrArc(g, x0, y0, x1, y1, n, amp, seed) {                 // one bolt, two pixels wide, white in the middle
  let px = x0, py = y0;
  for (let i = 1; i <= n; i++) { const k = i / n, j = i < n ? (hash01(seed + i * 7) - 0.5) * amp : 0, x = x0 + (x1 - x0) * k + (y1 === y0 ? 0 : j), y = y0 + (y1 - y0) * k + (y1 === y0 ? j : 0); line(g, px, py + 1, x, y + 1, '#4f9fff'); line(g, px + 1, py, x + 1, y, '#9fe4ff'); line(g, px, py, x, y, '#ffffff'); px = x; py = y; }
}
function screensGlow(g, st, cam, sc) {
  const V = sc.D, b = st.boss, t = G.t;
  if (!V || V.push >= 1) return;
  for (let i = 0; i < 9; i++) { const m = scrMid(i); if (V.lid[i] > 0.05) glow(g, m[0], m[1], 92, V.red > 0.5 && b.state !== 'dizzy' ? '#ff4a4a' : '#ffb347', 0.36 * V.lid[i]); }
  if (V.sleep > 0 && V.push < 0.5) { const m = scrMid(b.last); glow(g, m[0], m[1], 110, scrSkin().room[2], 0.3 * V.sleep); lightBeam(g, m[0], m[1] + 10, Math.PI / 2, 220, 0.42, scrSkin().room[3], 0.16 * V.sleep); }          // the only light left falls on him
  for (let i = 0; i < st.shots.length; i++) if (st.shots[i].type === 'bubble') scrPlate(g, st.shots[i], t, V.red > 0.4);
  if (b.state === 'aim' || b.state === 'dizzy') scrBeam(g, V, b, t);
  if (b.state === 'shock') scrShock(g, b, t);
}
// First a dotted line that says where, and which way; then the light itself, as high as one has to jump.
function scrBeam(g, V, b, t) {
  const aim = b.state === 'aim', hot = !aim && b.t > SCR_WARM, x = Math.round(b.bx * S), m = scrMid(b.eye), ex = m[0] + V.gx, ey = m[1] + V.gy, on = aim ? 0.35 : clamp(b.t / SCR_WARM, 0, 1), way = b.bd, hi = SCR_LOW * S, hw = SCR_POOL * S;
  if (!hot) {
    const n = 22, a = ((t * 16) | 0) % 2 || REDUCED ? 1 : 0.6;
    for (let i = 3; i < n; i++) { const k = (i + (REDUCED ? 0 : mod(t * 6, 1))) / n; if (k > 1) continue; g.globalAlpha = a * (0.35 + 0.65 * k); const z = k > 0.5 ? 3 : 2; R(g, Math.round(lerp(ex, x, k)) - 1, Math.round(lerp(ey, 254, k)) - 1, z, z, SCR_WAKE); }
    g.globalAlpha = 1; R(g, x - hw, 254, hw * 2, 3, SCR_WAKE); R(g, x - hw, 246, 3, 9, SCR_WAKE); R(g, x + hw - 3, 246, 3, 9, SCR_WAKE);
    for (let i = 0; i < 3; i++) {                                  // which way it will go
      const f = mod(t * 3 - i * 0.33, 1), cx = x + way * (28 + i * 15); g.globalAlpha = 0.3 + 0.7 * (1 - f);
      for (let q = 0; q < 6; q++) { R(g, cx + way * q, 240 + q, 3, 1, SCR_WAKE); R(g, cx + way * q, 251 - q, 3, 1, SCR_WAKE); }
    }
    g.globalAlpha = 1; glow(g, x, 252, 30 + on * 20, SCR_WAKE, 0.3 + 0.35 * on);
    return;
  }
  if (b.hop <= 0) { const w = Math.atan2(258 - ey, x - ex); lightBeam(g, ex, ey, w, 330, 0.1, '#ffb060', 0.5); lightBeam(g, ex, ey, w, 330, 0.045, '#ffe0b0', 0.5); }
  glow(g, x, 246, 50, '#ff3a2a', 0.65); glow(g, x, 252, 26, '#ffb070', 0.6);
  g.globalCompositeOperation = 'lighter';
  const n = REDUCED ? 0 : Math.floor(t * 20);
  for (let d = -hw; d < hw; d += 2) {                              // it burns on the floor like the flame of a stove, and that is how high it reaches
    const u = (d + 1) / hw, k = Math.sqrt(1 - u * u), y = Math.round(hi * k * (REDUCED ? 0.9 : 0.74 + 0.26 * hash01(n * 7 + d)));
    g.globalAlpha = 0.5; R(g, x + d, 256 - y, 2, y, '#ff3a2a'); g.globalAlpha = 0.75; R(g, x + d, 256 - Math.round(y * 0.55), 2, Math.round(y * 0.55), '#ff8a4a'); g.globalAlpha = 0.9; R(g, x + d, 256 - Math.round(y * 0.22), 2, Math.round(y * 0.22), '#ffe9c8');
  }
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  R(g, x - hw - 4, 256, hw * 2 + 8, 1, '#ff8a5a'); R(g, x - hw + 2, 255, hw * 2 - 4, 2, '#ffffff'); R(g, x - hw + 6, 257, hw * 2 - 12, 1, '#ffd9b0');
}
// The floor under him is about to be live: stripes that fill up, then the current.
function scrShock(g, b, t) {
  const k = clamp(b.t / b.wind, 0, 1), hot = b.t > b.wind && b.t < b.wind + SCR_ZAP, late = b.t >= b.wind + SCR_ZAP, seed = (REDUCED ? 5 : Math.floor(t * 24)) * 13;
  if (late) return;
  for (let c = 0; c < 3; c++) {
    if (!(b.zone & (1 << c))) continue;
    const x0 = c * 160 + 3, w = 154, on = REDUCED || ((t * (6 + k * 12)) | 0) % 2, dark = scrColDark(c), sx = SCR[c + 6].x * S;
    if (!hot) {
      g.globalAlpha = 0.95; R(g, x0, 255, w, 5, '#1a1208');
      for (let x = -8; x < w; x += 12) for (let y = 0; y < 5; y++) { const px = clamp(x + 5 - y, 0, w), qx = clamp(x + 11 - y, 0, w); if (qx > px) R(g, x0 + px, 255 + y, qx - px, 1, on ? '#ffc45a' : '#c98a2b'); }
      g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 5; i++) { g.globalAlpha = (0.05 + 0.13 * k) * (1 - i / 5); R(g, x0, 255 - (i + 1) * 5, w, 5, '#ffb347'); } g.globalCompositeOperation = 'source-over';
      g.globalAlpha = 1; const q = Math.round(w / 2 * k); R(g, x0 + w / 2 - q, 251, q * 2, 2, '#fff2c4');                                             // the time that is left
      R(g, x0, 236, 2, 19, '#ffc45a'); R(g, x0 + w - 2, 236, 2, 19, '#ffc45a'); R(g, x0, 236, 8, 2, '#ffc45a'); R(g, x0 + w - 8, 236, 8, 2, '#ffc45a');
      if (on && !dark) { const j = (hash01(seed) - 0.5) * 60; scrArc(g, sx + j, 216, sx + j + 6, 226 + hash01(seed + 1) * 10, 3, 8, seed); }
    } else {
      scrArc(g, sx, 214, x0 + w * hash01(seed), 254, 9, 26, seed); scrArc(g, sx + 20, 214, x0 + w * hash01(seed + 5), 254, 9, 22, seed + 60);
      for (let i = 0; i < 3; i++) scrArc(g, x0, 252 - i * 3, x0 + w, 252 - i * 3, 22, 13 - i * 2, seed + 100 + i * 40);
      glow(g, x0 + 38, 250, 70, '#5fb0ff', 0.6); glow(g, x0 + w - 38, 250, 70, '#5fb0ff', 0.6); R(g, x0, 255, w, 2, '#ffffff');
    }
  }
}
function scrColDark(c) { const V = scrView(); return !V || V.tape[c + 6] >= 0; }
// Behind him: a little shade, or he would be one more figure on the wall.
function screensBack(g, st, cam, sc) {
  const p = st.p, k = clamp((236 - p.y * S) / 60, 0, 1);
  if (p.dead <= 0) drawHalo(g, p.x * S, p.y * S - 26, 46, 0.5 + 0.2 * k);
  for (let i = 0; i < st.ents.length; i++) drawHalo(g, st.ents[i].x * S, st.ents[i].y * S - 10, 28, 0.5);
}

// ---- the end ----------------------------------------------------------------------------------------------------------------------------------
// It goes dark. It does not stay dark. The tape lets go, the picture clears, and there he is. In bed.
function screensEnd(sc, V, dt) {
  const st = sc.st, b = st.boss, t = b.t, E = SCR_END, i = b.last < 0 ? 4 : b.last, A = sc.A;
  sc.due = t < E.card ? 0 : sc.due;
  if (V.peel >= 0) V.peel += dt;
  if (t < E.dark) { V.on[i] = 1; V.fuzz[i] = 0.85; }
  else if (t < E.back) { V.on[i] = Math.max(0, V.on[i] - dt * 5.5); }
  else { V.on[i] = Math.min(1, V.on[i] + dt * 3.2); V.fuzz[i] = t < E.clear ? (0.72 + 0.28 * hash01(Math.floor(t * 9))) : Math.max(0.05, 1 - (t - E.clear) * 0.9); if (t < E.clear) sfx('static', { vol: 0.5 }); }
  V.sleep = clamp((t - E.clear) / 1.1, 0, 1);
  V.push = clamp((t - E.push) / (E.near - E.push), 0, 1);
  A.pose = b.walk ? 'run' : (t > E.back ? 'idle' : ''); A.poseT = G.t; A.poseF = b.walk ? Math.floor(st.p.x * S / 14.5) % 8 : undefined;
  if (scrReveals(sc)) { keyReveal(sc, V, t - E.clear); if (V.push === 0) scrPaintKey(V, i, t - E.clear); return; }          // not a man asleep but a door (16p_copies.js)
  if (V.sleep > 0.6 && !G.paused) {                                // the clock, and somebody breathing: slow air
    const s = Math.floor(G.t), c = mod(G.t / SCR_BREATH, 1) < 0.44 ? 0 : 1;
    if (s !== V.tick) { V.tick = s; sfx('tick', { vol: 0.3, rate: 0.6 }); }
    if (c !== V.air) { V.air = c; descSfx(['breath', 'whoosh'], { vol: c ? 0.2 : 0.3, rate: c ? 0.33 : 0.42 }); }
  }
  if (V.push === 0) scrPaintSleep(sc, V, i, G.t);
}
const SCR_BREATH = 4.4;                                            // seconds for one breath
function scrPaintSleep(sc, V, i, t) {
  const c = V.c[i], g = c.getContext('2d'), w = c.width, h = c.height;
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.imageSmoothingEnabled = true;
  R(g, 0, 0, w, h, '#0a0f1e'); drawAsleep(g, w, h, t); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.55; g.drawImage(SCR_BED || c, 0, 0, SCR_BED ? W : w, SCR_BED ? H : h, 0, 0, w, h); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.imageSmoothingEnabled = false;          // small, it has to shine a little more
  const n = REDUCED ? 3 : Math.floor(t * 30), f = V.fuzz[i]; if (f > 0.02) { g.globalAlpha = f; g.drawImage(scrFuzz(), Math.floor(hash01(n) * 170), Math.floor(hash01(n + 50) * 72), w, h, 0, 0, w, h); g.globalAlpha = 1; }
}
// The picture itself, at any size. The quilt lies on a layer of its own and rises with his chest, a column at a time.
let SCR_BED = null, SCR_BED_AT = '';
function drawAsleep(g, w, h, t) {
  const n = 'reveal_asleep', im = Assets.img(n), m = Assets.meta(n);
  if (!im || !m) { R(g, 0, 0, w, h, '#16203c'); R(g, 0, h * 0.55, w, h * 0.45, '#2c3a66'); R(g, w * 0.2, h * 0.32, w * 0.3, h * 0.28, '#7f8fc0'); R(g, w * 0.78, h * 0.36, w * 0.14, h * 0.12, '#ff3b4e'); return; }
  if (!SCR_BED) { SCR_BED = makeCanvas(W, H); SCR_BED.getContext('2d').imageSmoothingEnabled = false; }
  const q = SCR_BED.getContext('2d'), P = m.parts, A = m.at, c = mod(t / SCR_BREATH, 1), air = c < 0.42 ? ease(c / 0.42) : 1 - ease((c - 0.42) / 0.5), Q = P.quilt, k = air > 0.72 ? 0 : (air > 0.3 ? 1 : 2);          // in, and a longer way out
  const key = Math.round(air * 26) + '/' + k + (mod(t, 1) > 0.5 ? '.' : ':');
  if (key === SCR_BED_AT) { g.drawImage(SCR_BED, 0, 0, W, H, 0, 0, w, h); return; }
  SCR_BED_AT = key; q.drawImage(im, 0, 0, W, H, 0, 0, W, H);
  if (k) { const J = P['jaw' + k]; q.drawImage(im, J[0], J[1], J[2], J[3], A.jaw[0], A.jaw[1], J[2], J[3]); }
  for (let x = 0, a = 0, was = -1; x <= Q[2]; x += 2) {            // columns that rise by the same go together
    const d = x < Q[2] ? Math.round(air * (6.5 * Math.exp(-Math.pow((x - 92) / 58, 2)) + 3 * Math.exp(-Math.pow((x - 192) / 70, 2)))) : -2;
    if (d === was) continue;
    if (was >= 0) q.drawImage(im, Q[0] + a, Q[1], x - a, Q[3], A.quilt[0] + a, A.quilt[1] - was, x - a, Q[3] + was);
    a = x; was = d;
  }
  if (mod(t, 1) > 0.5) { const C = A.colon; R(q, C[0], C[1], C[2], C[3], '#1a0609'); }
  g.drawImage(SCR_BED, 0, 0, W, H, 0, 0, w, h);
}
let SCR_TMP = null;
function drawScrFront(g) {
  const sc = G.scene, V = scrView();
  if (!V || !(V.push > 0)) return;
  const b = sc.st.boss, q = SCR[b.last < 0 ? 4 : b.last].px, z = V.push, e = z * z * (3 - 2 * z), mx = q[0] + q[2] / 2, my = q[1] + q[3] / 2, k = Math.exp(Math.log(H / q[3]) * e), cx = lerp(mx, W / 2, e), cy = lerp(my, H / 2, e);
  if (!SCR_TMP) SCR_TMP = makeCanvas(W, H);
  if (z < 1) { const c = SCR_TMP.getContext('2d'); c.globalCompositeOperation = 'copy'; c.drawImage(G.buf, 0, 0); }
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = false;
  if (z < 1) g.drawImage(SCR_TMP, cx - mx * k, cy - my * k, W * k, H * k);
  const w = q[2] * k, h = q[3] * k; g.beginPath(); g.rect(cx - w / 2, cy - h / 2, w, h); g.clip();
  g.translate(cx - w / 2, cy - h / 2); if (scrReveals(sc)) drawKey(g, w, h, b.t - SCR_END.clear); else drawAsleep(g, w, h, G.t);
  if (!REDUCED) { g.globalAlpha = 0.05; R(g, 0, mod(G.t * 60, h + 60) - 40, w, 40, '#cfd8ff'); g.globalAlpha = 1; }
  if (mod(G.t, 1.4) < 0.9) { const u = w / W; R(g, 20 * u, 18 * u, 10 * u, 10 * u, '#2a060c'); R(g, 21 * u, 19 * u, 8 * u, 8 * u, SCR_HOT); R(g, 22 * u, 20 * u, 3 * u, 3 * u, '#ffb0b8'); }
  g.restore();
}

// The painter's room keeps its own back and front; the wall hangs itself in between.
['eyes', 'copies'].forEach((n) => {
  const T = THEMES[n], back = T.back, front = T.frontFx;
  T.back = function (g, cam, t) { if (back) back.call(T, g, cam, t); drawScrWall(g, -cam, shakeY(), t); };
  T.frontFx = function (g, cam, t) { if (front) front.call(T, g, cam, t); drawScrFront(g); };
});
Object.assign(BOSS_LOOKS.screens, { draw: copyDraw, down() {}, back: screensBack, light: screensLight, glow: screensGlow, on: screensOn, update: screensUpdate });
