// ---------------------------------------------------------------------------
// HOLDING PATTERN: a signal level seen from the cab of a control tower at night. Rules, band, needle and text are
// those of 16f; this file is only the place. The nine signals show up again wherever he looks: a signal's spot
// on the band is also the bearing of its blip on the radar and of its light in the windows, and the drift he
// fights on the band is that plane going round in its pattern. The first one touches down when all are accounted for.
// The number on the counter is signal.up, or else the first number in the level's line.
// ---------------------------------------------------------------------------
const TW_TURN = 3.4, TW_OTHERS = 40, TW_FULL = 85;                    // seconds a turn of the radar; planes nobody asked about; seconds until the sky is full
const TW_CALM = 0.6, TW_DOWN = 2.8, TW_LOOK = 1, TW_REST = 6.1;       // the end, in seconds: the line forms, the first one touches down, so long he watches it roll, the card may come
const TW_TUNE = [0.841, 1, 0.944, 1.26];                               // D F E A: his four notes, off the F the radar is tuned to
const TW_TOP = { src: [0, 0, W, 178] };                                // the part of the painting with glass in it
const TW_TAU = Math.PI * 2, TW_AT = { b: 0, r: 0, u: 0 }, TW_XY = { x: 0, y: 0, v: 0 };
const TW_RAMP = ['#000000', '#03140a', '#062813', '#0b4020', '#125c30', '#1c8245', '#31ad60', '#5cd986', '#a4ffb4', '#f2fff2'];      // the phosphor, dark to hot
// Where things stand in the painting. A name in the picture's own rects wins.
const TW_ROOM = {
  // the glass, as outlines; an outline inside another is a hole. And the two brackets the display hangs from
  panes: [[[0, 8], [18, 8], [28, 46], [0, 46]], [[37, 8], [441, 8], [403, 175], [130, 175], [130, 46], [46, 46]], [[462, 8], [480, 8], [480, 178], [420, 178]], [[136, 18], [356, 18], [356, 139], [136, 139]]],
  posts: [[[156, 8], [171, 8], [171, 18], [156, 18]], [[315, 8], [330, 8], [330, 18], [315, 18]]],
  sky: [358, 34, 122, 48], horizon: 83, sill: 176, free: [356, 436, 60], span: 33,          // where the far lights hang; where a near plane may (left, right, height) and half its span
  glide: [360, 12, 387, 87], roll: 480, breath: [402, 90],               // the way down, the end of the runway, his mouth in the glass
  lamp: [37, 199], mug: [377, 250], count: [203, 140, 86, 19],
  slips: [[31, 232, 38, 12], [29, 245, 38, 11], [27, 258, 38, 10], [23, 277, 39, 10], [20, 289, 40, 12], [80, 232, 39, 12], [80, 245, 39, 11], [79, 258, 39, 10], [77, 277, 40, 10]],
  // parked planes that are not in the painting: far ones (nose, wheels), and tails that stand up from right below the tower (x, height, stripe).
  // Lamps on the painted tails. Lights of the taxiway, in the order they run
  rows: [[360, 91], [381, 89], [441, 91], [462, 90]], fins: [[128, 24, '#7a3a30'], [160, 22, '#2c5e5c'], [192, 17, '#74602c'], [274, 17, '#2c5e5c'], [303, 22, '#7a3a30'], [334, 24, '#74602c'], [366, 22, '#2c5e5c']], tails: [[468, 113], [404, 93]],
  taxi: [[148, 141], [147, 147], [146, 152], [173, 161], [172, 165], [168, 170], [184, 140], [187, 146], [195, 143], [203, 144], [211, 146], [220, 145], [234, 142], [234, 147], [240, 152], [244, 158], [244, 164], [244, 171]],
};

// ---- the planes ------------------------------------------------------------------------
// b: bearing 0..1, the same scale as the band. r: range on the scope 0..1. a, q: half the width and depth of its round. u, w: where it
// is on it and how fast. h: height in the window 0..1. at: how full the sky has to be before it turns up.
function twFleet(st) {
  const rnd = rng(1113), L = [];
  st.stations.forEach((s, k) => L.push({ b: s.mid, r: [0.62, 0.84, 0.5][k % 3] + rnd() * 0.06, a: 0.012, q: 0.07, u: s.ph, w: 0.6 + rnd() * 0.2, h: 0.34 + ((k * 4) % 9) / 9 * 0.5, at: -1, ph: rnd() * 9, per: 1.1 + rnd() * 0.5 }));
  for (let i = 0; i < TW_OTHERS; i++) {                                // in the gaps between the signals, the first few from the start
    const gap = (i * 5) % 9;
    L.push({ b: (gap + 0.5 + (rnd() < 0.5 ? -0.42 : 0.42) + (rnd() - 0.5) * 0.3) / 9, r: 0.34 + rnd() * 0.62, a: 0.008 + rnd() * 0.012, q: 0.045 + rnd() * 0.05, u: rnd() * TW_TAU, w: (0.42 + rnd() * 0.3) * (i % 4 ? 1 : -1), h: 0.06 + rnd() * 0.9,
      at: i < 9 ? -1 : (i - 9) / (TW_OTHERS - 9) * 0.92, ph: rnd() * 9, per: 1 + rnd() * 0.8 });
  }
  return L;
}
// Bearing and range of plane k right now, in one shared object.
function twWhere(sc, k) {
  const tw = sc.tw, p = tw.fleet[k], s = sc.st.stations[k], o = TW_AT;
  if (s && s.state === 'open') { o.b = s.pos; o.u = s.ph; o.r = p.r + p.q * (1 + s.clear) * Math.cos(s.ph); }          // the drift on the band IS its round
  else { o.b = p.b + p.a * Math.sin(p.u); o.u = p.u; o.r = p.r + p.q * Math.cos(p.u); }
  o.r *= 1 - 0.42 * tw.crowd;
  if (tw.line > 0) {                                                   // cleared to land: out of the circles and into one long line
    const e = twJoin(tw, k), j = tw.slot[k] - tw.queue;
    o.b = lerp(o.b, 0.25, e); o.r = lerp(o.r, clamp(j < 6 ? j * 0.1 : 0.6 + (j - 6) * 0.03, 0.01, 0.97), e);
  }
  return o;
}
function twJoin(tw, k) { return ease(clamp(tw.line * 2 - tw.slot[k] * 0.022, 0, 1)); }
function twGone(sc, k) { const s = sc.st.stations[k]; return s ? s.state === 'cut' : sc.tw.fleet[k].at > sc.tw.most; }            // cut: there never was a plane

// ---- the radar -------------------------------------------------------------------------
// The tube is made pixel by pixel: the sweep's afterglow, rings that light up as it passes, and clutter that is thrown anew at every pass.
function twTube(w, h) {
  const R0 = Math.min(w, h) / 2 - 2, at = [], ang = [], grid = [], seed = [], dth = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dx = x + 0.5 - w / 2, dy = y + 0.5 - h / 2, d = Math.hypot(dx, dy), a = mod(Math.atan2(dy, dx) / TW_TAU + 0.25, 1), deg = a * 360, arc = d * Math.PI / 180;
    if (d > R0) continue;
    let v = Math.abs(dx) < 0.6 || Math.abs(dy) < 0.6 ? 0.13 : 0;
    for (let k = 1; k < 4; k++) if (Math.abs(d - R0 * k / 4) < 0.52) v = 0.2;
    if (d > R0 - 1.1) v = 0.36;
    if (d > R0 - 7 && Math.abs(mod(deg + 15, 30) - 15) * arc < 0.6) v = 0.5; else if (d > R0 - 4 && Math.abs(mod(deg + 5, 10) - 5) * arc < 0.55) v = 0.32;
    at.push(y * w + x); ang.push(Math.floor(a * 1024) & 1023); grid.push(v); seed.push(hash2(x >> 1, y * 3 + 1) & 1023); dth.push(LDITHER[(x & 3) + ((y & 3) << 2)] / 16);
  }
  const cu = (c) => { const q = hexRgb(c); return (255 << 24 | q[2] << 16 | q[1] << 8 | q[0]) >>> 0; }, im = makeCanvas(w, h).getContext('2d').createImageData(w, h), t = { w: w, h: h, R: R0, n: at.length, im: im, px: new Uint32Array(im.data.buffer),
    at: Int32Array.from(at), ang: Uint16Array.from(ang), grid: Float32Array.from(grid), seed: Uint16Array.from(seed), dth: Float32Array.from(dth), ramp: Uint32Array.from(TW_RAMP.map(cu)), red: Uint32Array.from(['#2a040a', '#6a0e1c', '#b81c32', '#ff4a5c'].map(cu)),
    tail: new Float32Array(1024), lit: new Float32Array(1024), dust: new Float32Array(1024), noise: Float32Array.from({ length: 1024 }, (q, i) => hash01(i * 7 + 3)) };
  for (let i = 0; i < 1024; i++) { const u = i / 1024; t.tail[i] = i < 5 ? 0.86 : 0.56 * Math.exp(-u * 12) + 0.12 * Math.exp(-u * 3.6); t.lit[i] = 0.6 + 0.95 * Math.exp(-u * 4); t.dust[i] = 0.62 * Math.exp(-u * 3); }
  return t;
}
function twSweep(sc) {
  const tw = sc.tw, T = tw.tube, base = Math.floor(tw.turn), W0 = Math.floor((tw.turn - base) * 1024), J = sc.st.jam, dens = tw.fuzz * 0.075, bad = 1 - J * 0.16, px = T.px, on = tw.power;
  for (let i = 0; i < T.n; i++) {
    const a = T.ang[i], d = (W0 - a) & 1023, n = T.noise[(T.seed[i] + (a <= W0 ? base : base - 1) * 389) & 1023];
    if (n > bad) { px[T.at[i]] = T.red[Math.min(3, (T.dust[d] * 6) | 0)]; continue; }
    let v = T.grid[i] * T.lit[d] + T.tail[d];
    if (n < dens) v += T.dust[d];
    px[T.at[i]] = T.ramp[Math.min(9, (v * on * 9 + T.dth[i]) | 0)];
  }
}

// Everything on the tube that is not the tube itself.
function twScope(g, sc) {
  const tw = sc.tw, st = sc.st, T = tw.tube, q = sc.S, w = q[2], h = q[3], cx = w / 2, cy = h / 2, c = sc.scope.getContext('2d'), X = q[0] + cx, Y = q[1] + cy, dark = tw.power < 0.05;
  g.save(); g.beginPath(); g.arc(X, Y, T.R + 1, 0, 6.2832); g.clip();
  g.globalAlpha = 0.72; R(g, q[0], q[1], w, h, '#010805'); g.globalAlpha = 1;
  if (!dark) {
    twSweep(sc); c.putImageData(T.im, 0, 0);
    R(c, cx - 4, cy, 9, 1, '#5cd986'); R(c, cx, cy - 3, 1, 7, '#31ad60');                                   // the field itself, two short runways
    for (let k = 0; k < tw.fleet.length; k++) {
      if (twGone(sc, k)) continue;
      const mine = k < 9, s = mine ? st.stations[k] : null, live = mine && (st.lock === k || s.state === 'logged');
      twWhere(sc, k);
      const a = (TW_AT.b - 0.25) * TW_TAU, r = TW_AT.r * T.R, x = Math.round(cx + Math.cos(a) * r), y = Math.round(cy + Math.sin(a) * r), age = mod(tw.turn - TW_AT.b, 1);
      for (let j = 3; j >= 0; j--) {                                   // the last four echoes, fading: together they draw its round
        const i = k * 4 + j, v = Math.exp(-1.15 * (age + j)) * (j ? 0.72 : 1) * (mine ? 1 : 0.62);
        if (j >= tw.seen[k] || v < 0.05) continue;
        const col = TW_RAMP[clamp(Math.round(2 + v * 7), 2, 9)], ex = Math.round(cx + tw.ex[i]), ey = Math.round(cy + tw.ey[i]);
        if (mine && !j) { R(c, ex - 1, ey - 1, 3, 3, col); if (v > 0.6) { R(c, ex - 2, ey, 5, 1, col); R(c, ex, ey - 2, 1, 5, col); } } else if (mine || !j) R(c, ex, ey, 2, 2, col); else R(c, ex, ey, 1, 1, col);
      }
      if (live) { tw.hx[k] = x; tw.hy[k] = y; }
    }
  }
  if (!dark) {
    maAdd(g, 1, () => g.drawImage(sc.scope, q[0], q[1]));
    const a = (sc.nx - 0.25) * TW_TAU, hot = st.lock >= 0, ca = Math.cos(a), sa = Math.sin(a);
    for (let d = 5; d < T.R - 2; d += 3) R(g, Math.round(X + ca * d), Math.round(Y + sa * d), 1, 1, hot ? '#ffffff' : '#ff4a5c');        // the needle again, as a bearing
    R(g, Math.round(X + ca * (T.R - 2)) - 1, Math.round(Y + sa * (T.R - 2)) - 1, 3, 3, hot ? '#ffffff' : RED);
    for (let k = 0; k < 9; k++) {
      const s = st.stations[k], x = Math.round(q[0] + tw.hx[k]), y = Math.round(q[1] + tw.hy[k]);
      if (s.state === 'logged' && tw.line > 0.3) { if (tw.slot[k] >= tw.queue) twDot(g, x, y, 3, '#b8ffc4', 1); } else if (s.state === 'logged') { R(g, x - 3, y - 3, 7, 1, GREEN); R(g, x - 3, y + 3, 7, 1, GREEN); R(g, x - 3, y - 3, 1, 7, GREEN); R(g, x + 3, y - 3, 1, 7, GREEN); R(g, x, y, 1, 1, '#ffffff'); }
      if (st.lock !== k || s.state !== 'open' || st.done) continue;
      twTarget(g, sc, s, x, y);
    }
    if (tw.pop && tw.pop.t < 0.5) {                                    // there never was a plane
      const u = tw.pop.t / 0.5, x = Math.round(q[0] + tw.pop.x), y = Math.round(q[1] + tw.pop.y), n = 3 + Math.round(u * 5);
      g.globalAlpha = 1 - u; line(g, x - n, y - n, x + n, y + n, RED); line(g, x - n, y + n, x + n, y - n, RED);
      g.strokeStyle = '#ff8b96'; g.lineWidth = 1; g.beginPath(); g.arc(x + 0.5, y + 0.5, 4 + u * 20, 0, 6.2832); g.stroke(); g.globalAlpha = 1;
    }
  }
  if (st.jam > 0.3) { g.globalAlpha = (st.jam - 0.3) * 0.36; R(g, q[0], q[1], w, h, '#c4102a'); g.globalAlpha = 1; }
  g.restore();
  glow(g, X, Y, w * 0.95, sc.tw.him > 0.35 ? '#ff4a5c' : '#8dff9e', (dark ? 0 : 0.1 + 0.13 * sc.sig) * sc.shine);
}
// The one he is listening to: it stops fading and gets a box round it. A plane's box is steady. A voice's box talks.
function twTarget(g, sc, s, x, y) {
  const cl = Math.min(1, s.clear / SIG_READ), t = G.t, his = !s.real && s.clear > 0.72, col = his ? '#ff4a5c' : (cl >= 1 ? GOLD : '#a4ffb4');
  const talk = s.real || REDUCED ? 0 : Math.abs(Math.sin(t * 9.1) * Math.sin(t * 5.3 + 1)) * 3 * cl, n = Math.round(9 - 3 * cl + talk);
  R(g, x - 1, y - 1, 3, 3, '#ffffff'); twDot(g, x, y, 5 + Math.round(cl * 3), col, 0.7 + 0.3 * cl); glow(g, x, y, 16, col, 0.16 * cl);
  for (let i = 0; i < 4; i++) { const sx = i & 1 ? 1 : -1, sy = i & 2 ? 1 : -1; R(g, x + sx * n - (sx > 0 ? 2 : 0), y + sy * n, 3, 1, col); R(g, x + sx * n, y + sy * n - (sy > 0 ? 2 : 0), 1, 3, col); }
  const u = mod(t * 0.9, 1);
  if (s.real) { g.globalAlpha = (1 - u) * 0.7 * cl; g.strokeStyle = col; g.lineWidth = 1; g.beginPath(); g.arc(x + 0.5, y + 0.5, 5 + u * 14, 0, 6.2832); g.stroke(); g.globalAlpha = 1; }
}

// ---- the windows -----------------------------------------------------------------------
function twGlass(g, tw) {                                             // only the glass: posts, sets and the ceiling stay in front
  g.beginPath();
  const add = (p) => { p.forEach((q, i) => { if (i) g.lineTo(q[0], q[1]); else g.moveTo(q[0], q[1]); }); g.closePath(); };
  tw.at.panes.forEach(add); tw.at.posts.forEach(add);
  g.clip('evenodd');
}
// Where the light of plane k hangs in the sky, and how strongly it shines (0..1). It flares whenever the round turns its nose to the tower.
function twSky(sc, k) {
  const tw = sc.tw, A = tw.at, p = tw.fleet[k], o = twWhere(sc, k), z = TW_XY, y0 = A.sky[1] + 4, y1 = A.horizon - 5;
  z.x = lerp(A.sky[0] + 8, A.sky[0] + A.sky[2] - 8, sc.st.stations[k] || !tw.line ? o.b : p.b) + (k > 8 ? Math.sin(p.u) * 7 : 0);
  z.y = lerp(y1, y0, p.h * (1 - 0.22 * tw.crowd)) + Math.cos(o.u) * (1.5 + p.h * 2.5);
  z.v = (0.34 + 0.4 * p.h) * (0.55 + 0.75 * Math.pow(Math.max(0, Math.sin(o.u + p.ph)), 3));
  if (tw.line > 0) {                                                   // on the way in: beads on a string, down to the threshold and along the runway
    const e = twJoin(tw, k), j = tw.slot[k] - tw.queue, G0 = A.glide;
    if (j > 0) { const d = 1 - Math.pow(0.84, j); z.x = lerp(z.x, lerp(G0[2], G0[0], d), e); z.y = lerp(z.y, lerp(G0[3], G0[1], d * (1.12 - 0.12 * d)), e); z.v = lerp(z.v, 0.95 - 0.5 * d, e); }
    else { const d = 1 - Math.pow(1 - clamp(-j / 1.9, 0, 1), 2); z.x = lerp(G0[2], A.roll, d); z.y = G0[3] + d; z.v = Math.max(0, 0.9 - d * 1.1); }
  }
  return z;
}
// The parked ones: rows of them, all asleep, every beacon to its own clock.
const TW_JET = ['................FF.', '...............Fff.', '..hhhhhhhhhh..Ffff.', '.hbwbwbvwbwbhhfff..', 'bbbbbbbbbbbbbbbbff.', '.dddWWWWdddddd.....', '...e..eeWW.........'];
const TW_JETC = { F: '#3f608c', f: '#1f3654', h: '#34537c', b: '#172a43', d: '#0b1626', w: '#e8a85c', v: '#6e5a48', W: '#122138', e: '#03060b' }, TW_ART = {};
function twJet() {
  if (TW_ART.jet) return TW_ART.jet;
  const c = TW_ART.jet = makeCanvas(TW_JET[0].length, TW_JET.length), g = c.getContext('2d');
  TW_JET.forEach((row, y) => { for (let x = 0; x < row.length; x++) if (row[x] !== '.') R(g, x, y, 1, 1, TW_JETC[row[x]]); });
  return c;
}
function twFin(h, col) {                                               // a tail and a bit of back, right below the tower: its front edge catches the sky, its stripe is no airline's
  const key = h + col, N = 15, w = Math.round(h * 0.92) + N + 5;       // N: how much of the back shows in front of it
  if (TW_ART[key]) return TW_ART[key];
  const c = TW_ART[key] = makeCanvas(w, h), g = c.getContext('2d'), tone = (k) => mixHex('#04070e', '#16263d', clamp(k, 0, 1));
  for (let y = 0; y < h; y++) {
    const u = y / h, x0 = N + Math.round(Math.pow(1 - u, 1.12) * (w - N - 10)), x1 = w - 4 + Math.round(u * 2), hump = y - (h - 5);
    if (hump >= 0) { const l = Math.round(N * (1 - Math.pow(1 - (hump + 0.6) / 5, 2)) * 1.1); R(g, x0 - l, y, l, 1, '#070d18'); R(g, x0 - l, y, 2, 1, '#2a4263'); }
    for (let x = x0; x < x1; x++) {
      const v = (x - x0) / Math.max(1, x1 - x0), band = u * 1.5 - v * 0.55, dth = LDITHER[(x & 3) + ((y & 3) << 2)] / 16;
      let q = tone(0.85 - u * 0.9 + (dth - 0.5) * 0.3 - (v > 0.7 ? 0.25 : 0));
      if (band > 0.18 && band < 0.52) q = mixHex(q, col, 0.75 - u * 0.4);
      R(g, x, y, 1, 1, q);
    }
    R(g, x0, y, 1, 1, mixHex('#6d95c8', '#1b2c45', Math.min(1, u * 1.25))); if (y > 1 && y < h - 5) R(g, x0 + Math.round((x1 - x0) * 0.72), y, 1, 1, '#05080f');
  }
  R(g, N + (w - N - 10) + 1, 0, 5, 1, '#56789f');
  return c;
}
function twBeacon(t, k) { return REDUCED ? 0.55 : Math.exp(-mod(t / (1.25 + hash01(k * 7 + 1) * 0.7) + hash01(k * 3), 1) * 7); }
function twField(g, sc) {                                              // the apron: the parked rows and a low mist that never quite moves off
  const A = sc.tw.at, t = REDUCED ? 0 : G.t;
  A.rows.forEach((q) => { const c = twJet(); g.globalAlpha = 0.6; R(g, q[0] + 2, q[1], 14, 1, '#02040a'); g.globalAlpha = 1; g.drawImage(c, q[0], q[1] - c.height); });
  for (let k = 0; k < 4; k++) { const w = 150 + (k % 2) * 60; fogBank(g, mod(k * 190 + t * (3 + k * 1.3), W + w) - w, A.horizon + 4 + (k % 3) * 22, w, 26, '#5b86b8', 0.13 + 0.05 * Math.sin(t * 0.5 + k * 2)); }
  A.fins.forEach((q) => g.drawImage(twFin(q[1], q[2]), q[0], A.sill - q[1]));
}
function twFieldLights(g, sc) {
  const A = sc.tw.at, t = G.t, lamp = (x, y, k) => { const v = twBeacon(t, k); if (v < 0.08) return; twDot(g, x, y, 5, '#ff3030', v); R(g, x, y, 1, 1, v > 0.4 ? '#ffd0c4' : '#ff5a4a'); };
  A.tails.forEach((q, k) => lamp(q[0], q[1], k + 40)); A.rows.forEach((q, k) => lamp(q[0] + 17, q[1] - 7, k)); A.fins.forEach((q, k) => lamp(q[0] + twFin(q[1], q[2]).width - 6, A.sill - q[1] - 1, k + 20));
  const n = A.taxi.length, at = REDUCED ? -9 : mod(t * 7, n + 14);
  A.taxi.forEach((q, i) => { const d = at - i; if (d > 0 && d < 5) twDot(g, q[0], q[1], 3, '#5fb0ff', (1 - d / 5) * 0.9); });         // follow the blue lights. Nobody does
}

// A far lamp: a hard point and a few steps of light around it. Far too small for the dithered halos of glow().
const TW_DOT = {};
function twDot(g, x, y, r, col, p) {
  const key = r + col;
  let c = TW_DOT[key];
  if (!c) {
    c = TW_DOT[key] = makeCanvas(r * 2 + 1, r * 2 + 1);
    const q = c.getContext('2d');
    for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
      const d = Math.hypot(i, j) / (r + 0.6), v = Math.max(Math.pow(Math.max(0, 1 - d), 2.4), i && j ? 0 : 0.42 * Math.max(0, 1 - d));
      if (v > 0.03) { q.globalAlpha = Math.ceil(v * 7) / 7; R(q, r + i, r + j, 1, 1, col); }
    }
  }
  const op = g.globalCompositeOperation, ga = g.globalAlpha;
  g.globalCompositeOperation = 'lighter'; g.globalAlpha = Math.min(1, p); g.drawImage(c, Math.round(x) - r, Math.round(y) - r); g.globalCompositeOperation = op; g.globalAlpha = ga;
}
// The first one down is a plane and not a lamp: windows lit, nose up, then the wheels are on the ground and it rolls out of the picture.
const TW_LAND = ['.FFF.............................', '..FFf............................', '..FFFf...........................', '...FFff..........................', '...hhhhhhhhhhhhhhhhhhhhhhhhh.....', 'fFhbbbbbbbbbbbbbbbbbbbbbbbbbhh...', '.fbbbwbwbwbwbwbwbwbwbwbwbwbbbvvh.', '...dbbbbbWWWWWbbbbbbbbbbbbbbbbbbb', '.....dddWWWWWWWWdddddddddddddddd.', '.......WWWWWWeee........g........', '...........g.g..........g........', '..........oo.oo........oo........'];
const TW_LANDC = { F: '#8db0de', f: '#4f719f', h: '#b4d0f5', b: '#5f83b4', w: '#ffd88f', v: '#e6f4ff', d: '#2c4568', W: '#1b2d49', e: '#0a1322', g: '#8ea6c6', o: '#04060a' };
function twFirst(sc) { const tw = sc.tw; return sc.st.done && tw.line > 0.9 && tw.queue < 2.4 ? clamp((tw.queue + 1.7) * 2.2, 0, 1) : 0; }          // how much of it is to be seen
function twRolled(tw) { return Math.max(0, tw.queue - 0.9) * 17; }        // it does not stop at the edge of the glass
function twNoseUp(tw) { return 4 * clamp(1 - tw.queue * 2.2, 0, 1); }
function twLander(g, sc) {
  const tw = sc.tw, a = twFirst(sc), k = tw.slot.indexOf(0);
  if (a <= 0 || k < 0) return;
  if (!TW_ART.land) { const c = TW_ART.land = makeCanvas(33, 12), q = c.getContext('2d'); TW_LAND.forEach((row, y) => { for (let x = 0; x < 33; x++) if (row[x] !== '.') R(q, x, y, 1, 1, TW_LANDC[row[x]]); }); }
  const z = twSky(sc, k), up = twNoseUp(tw), x = Math.round(z.x + twRolled(tw)) - 12, y = Math.round(z.y) - 10;
  glow(g, x + 16, y + 6, 34, '#5f8fd0', 0.2 * a);
  g.globalAlpha = a;
  for (let i = 0; i < 33; i += 3) g.drawImage(TW_ART.land, i, 0, 3, 12, x + i, y - Math.round(up * (i - 11) / 21), 3, 12);
  if (tw.queue > 0) for (let i = 0; i < 7; i++) { g.globalAlpha = 0.5 * (1 - i / 7) * clamp(1.6 - tw.queue, 0, 1); R(g, x + 8 - i * 4 - (i & 1), y + 11 - (i % 3), 3, 1, '#b9d2f2'); }          // the runway is wet
  g.globalAlpha = 1;
}
function twLights(g, sc) {
  const tw = sc.tw, st = sc.st, t = G.t;
  for (let k = tw.fleet.length - 1; k >= 0; k--) {
    if (twGone(sc, k)) continue;
    const p = tw.fleet[k], near = k < 9 ? tw.near[k] : 0, z = twSky(sc, k), mine = k < 9, done = mine && st.stations[k].state === 'logged';
    if (near > 0.04 || z.v < 0.05) continue;
    const x = Math.round(z.x), y = Math.round(z.y), v = Math.min(1, z.v * (mine ? 1.4 : 0.9)), beat = mod(t / p.per + p.ph, 1), pop = !REDUCED && (beat < 0.06 || (beat > 0.12 && beat < 0.17));
    const down = tw.slot[k] ? 0 : twFirst(sc);                         // the one one sees as a plane: its lamp sits in the nose
    if (down > 0.5) { const X = x + 20 + Math.round(twRolled(tw)), Y = y - 4 - Math.round(twNoseUp(tw)); twDot(g, X, Y, 6, '#eaf4ff', 1); g.globalAlpha = 0.35; R(g, X, Y, 12, 1, '#cfe2ff'); g.globalAlpha = 1; for (let i = 0; i < 8; i++) { g.globalAlpha = 0.4 * (1 - i / 8) * (0.6 + 0.4 * hash01(i * 7 + Math.floor(t * 8))); R(g, X - (i % 3 === 1 ? 1 : 0), tw.at.glide[3] + 3 + i * 2, i % 2 ? 1 : 2, 1, '#cfe2ff'); } g.globalAlpha = 1; if (beat < 0.08) twDot(g, X - 30, y - 9, 4, '#ff3b3b', 1); continue; }
    if (mine) twDot(g, x, y, v > 0.75 ? 5 : 4, done ? '#7dffa0' : '#ffe2a8', 0.35 + 0.65 * v); else if (v > 0.4) twDot(g, x, y, 3, '#ffdf9e', v); else { g.globalAlpha = 0.3 + v; R(g, x, y, 1, 1, '#cdb98e'); g.globalAlpha = 1; }
    if (mine) R(g, x, y, 1, 1, '#ffffff');
    const j = tw.line > 0.9 ? tw.slot[k] - tw.queue : 9;
    if (j < 1.4 && j > -1.6) {                                         // the one that is landing: its lamps, and the streak they draw on the wet ground
      const u = tw.slot[k] ? 0.55 : 1, a = Math.min(1, (1.4 - j) * 1.6) * Math.min(1, (j + 1.6) * 0.9) * u, G0 = tw.at.glide[3] + 2;
      twDot(g, x, y, u < 1 ? 5 : 8, '#eaf4ff', a);
      for (let i = 0; i < 9; i++) { g.globalAlpha = 0.5 * a * (1 - i / 9) * (0.6 + 0.4 * hash01(i * 7 + Math.floor(t * 8))); R(g, x - (i % 3 === 1 ? 1 : 0), G0 + i * 2, i % 2 ? 1 : 2, 1, '#cfe2ff'); }
      g.globalAlpha = 1;
    }
    if (pop && !done) twDot(g, x, y, mine ? 6 : 4, '#ffffff', mine ? 0.9 : 0.6); else if (beat > 0.5 && beat < 0.62) twDot(g, x, y + (mine ? 2 : 1), 2, '#ff3b3b', 0.9);
  }
}
// The light he is tuned to comes nearer: a spark, a pair of lamps, a whole plane with its nose to the glass.
function twNearAt(sc, k) {
  const tw = sc.tw, A = tw.at, a = tw.near[k], e = Math.pow(a, 1.5), z = twSky(sc, k), o = tw.nose, s = 2 + e * A.span, sway = REDUCED ? 0 : 1;
  o.a = a; o.s = s;
  o.x = lerp(z.x, clamp(z.x, A.free[0] + A.span * 0.7, A.free[1] - A.span * 0.7), e) + Math.sin(G.t * 1.1 + k) * 3 * e * sway;
  o.y = lerp(z.y, A.free[2], e) + Math.sin(G.t * 1.7 + k * 2) * 2 * e * sway;
  o.tilt = Math.sin(G.t * 0.9 + k) * 0.05 * sway;
  return o;
}
function twHull(g, o) {                                               // the dark shape behind the lamps, seen from the front
  const s = o.s, x = Math.round(o.x), y = Math.round(o.y), r = Math.max(2, Math.round(s * 0.15)), body = '#070d18', rim = '#4a6da3';
  if (s < 9) return;
  glow(g, x, y, s * 1.7, '#3a5f96', 0.42 * o.a * o.k);                  // haze lit from the front, so the shape stands out
  g.globalAlpha = clamp((o.a - 0.35) * 2.4, 0, 1) * o.k;
  for (let d = -Math.round(s); d <= s; d++) {                          // wings: a shallow V, thicker at the root, tipped by the bank
    const u = Math.abs(d) / s, th = 1 + Math.round((1 - u) * s * 0.075), yy = Math.round(y + r * 0.35 - u * s * 0.1 + d * o.tilt);
    R(g, x + d, yy, 1, th, body); R(g, x + d, yy - 1, 1, 1, rim);
  }
  const f = Math.round(s * 0.42), t = Math.round(s * 0.27), fx0 = x - Math.round(o.tilt * f);
  for (let d = -t; d <= t; d++) R(g, fx0 + d, Math.round(y - r * 1.1 + d * o.tilt), 1, 1, rim);              // tailplane and fin
  for (let d = 0; d < f; d++) R(g, x - Math.round(o.tilt * d), y - r - d, d < f * 0.6 ? 2 : 1, 1, d % 5 ? body : rim);
  for (let d = -r; d <= r; d++) { const w = Math.round(Math.sqrt(r * r - d * d)); R(g, x - w, y + d, w * 2 + 1, 1, body); if (d < 0) { R(g, x - w, y + d, 1, 1, rim); R(g, x + w, y + d, 1, 1, rim); } }
  R(g, x - 1, y - r, 3, 1, rim); if (r > 4) { R(g, x - 3, y - Math.round(r * 0.45), 3, 1, '#ffcf8a'); R(g, x + 1, y - Math.round(r * 0.45), 3, 1, '#ffcf8a'); }
  const e = Math.max(1, Math.round(s * 0.06)), ex = Math.round(s * 0.36), ey = Math.round(y + r * 0.75);                         // engines
  if (e > 1) [-1, 1].forEach((q) => { R(g, x + q * ex - e, ey - e + 1, e * 2 + 1, e * 2 - 1, rim); R(g, x + q * ex - e + 1, ey - e + 1, e * 2 - 1, e * 2 - 1, '#04070e'); });
  g.globalAlpha = 1;
}
function twLamps(g, o) {
  const t = G.t, s = o.s, a = o.a, x = o.x, y = o.y, r = Math.max(2, s * 0.15), p = o.k, beat = mod(t * 0.9, 1);
  const lamp = (dx, dy, q) => {
    const X = Math.round(x + dx), Y = Math.round(y + dy + dx * o.tilt), n = q > 0.7 && s > 18 ? 3 : 2, l = Math.round(3 + s * 0.42 * q);
    glow(g, X, Y, 5 + s * 0.3 * q, '#8fb4f6', 0.36 * p * q); glow(g, X, Y, 3 + s * 0.1 * q, '#e8f1ff', 0.62 * p);
    g.globalAlpha = 0.3 * p * q; R(g, X - l, Y, l * 2 + 1, 1, '#cfe0ff'); R(g, X, Y - (l >> 1), 1, l + 1, '#cfe0ff'); g.globalAlpha = 0.6 * p * q; R(g, X - (l >> 1), Y, l + 1, 1, '#ffffff');        // the glass smears it
    g.globalAlpha = p; R(g, X - (n >> 1), Y - (n >> 1), n, n, '#ffffff'); g.globalAlpha = 1;
  };
  glow(g, x, y + r, 20 + s * 1.5, '#4a72b4', 0.16 * a * p);
  if (a > 0.3) for (let i = 0; i < 26; i++) {                          // and once more, upside down, on the wet apron
    const h = hash01(i * 13 + Math.floor(t * 6 + i)), w = Math.round((2 + h * 7) * a);
    g.globalAlpha = 0.34 * (a - 0.3) * p * (1 - i / 26); R(g, Math.round(x + (h - 0.5) * (4 + i * 0.5)) - (w >> 1), 88 + i * 2, w, 1, '#a9c6ff');
  }
  g.globalAlpha = 1;
  if (s < 7) { lamp(0, 0, 0.8); return; }
  const w = s * 0.3;
  lamp(-w, r * 0.7, 1); lamp(w, r * 0.7, 1); if (a > 0.45) lamp(0, r * 1.7, 0.55);
  const tx = Math.round(s), ty = Math.round(y + r * 0.35 - s * 0.1);
  g.globalAlpha = p; R(g, Math.round(x) - tx, ty - Math.round(tx * o.tilt), 2, 2, '#6dff9a'); R(g, Math.round(x) + tx - 1, ty + Math.round(tx * o.tilt), 2, 2, '#ff4a4a'); g.globalAlpha = 1;
  twDot(g, x - tx, ty, 5, '#4dff8a', 0.9 * p); twDot(g, x + tx, ty, 5, '#ff3b3b', 0.9 * p);
  if (!REDUCED && (beat < 0.05 || (beat > 0.1 && beat < 0.15))) { twDot(g, x - tx, ty, 9, '#ffffff', 0.9 * p); twDot(g, x + tx, ty, 9, '#ffffff', 0.9 * p); }
}

// His own voice has no plane. What comes nearer is him: his face in the black glass, lit by his own lamp.
const TW_FACE = {};
function twFace(name, t) {                                             // the portrait at twice its size, mirrored and broken up into a few cold tones
  const key = name + (t || 0);
  if (TW_FACE[key] !== undefined) return TW_FACE[key];
  const im = Assets.img('faces'), m = Assets.meta('faces');
  if (!im || !m) return null;
  let c = null;
  try {
    const f = animFrame(m, name, t || 0), cw = m.cell[0], ch = m.cell[1], w = cw * 2, h = ch * 2, q = makeCanvas(w, h), g = q.getContext('2d');
    g.imageSmoothingEnabled = true; g.translate(w, 0); g.scale(-1, 1); g.drawImage(im, (f % m.cols) * cw, Math.floor(f / m.cols) * ch, cw, ch, 0, 0, w, h);
    const px = g.getImageData(0, 0, w, h), d = px.data;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4, v = (d[i] * 0.4 + d[i + 1] * 0.45 + d[i + 2] * 0.15) / 255 * d[i + 3] / 255 * Math.min(1, (h - y) / 26) * 6, n = clamp(Math.floor(v) + ((v - Math.floor(v)) * 16 > LDITHER[(x & 3) + ((y & 3) << 2)] ? 1 : 0), 0, 6);
      d[i] = 22 * n + n * n * 2; d[i + 1] = 30 * n + n * n * 1.5; d[i + 2] = 40 * n; d[i + 3] = n ? 255 : 0;
    }
    g.putImageData(px, 0, 0); c = q;
  } catch (err) { c = null; }
  return (TW_FACE[key] = c);
}
function twBack(g, x, y, a) { g.globalAlpha = a; g.drawImage(shade('twback', 128, 128, '#030812', (u, v) => 1.5 * (1 - Math.hypot(u * 2 - 1, v * 2 - 1))), Math.round(x - 64), Math.round(y - 64)); g.globalAlpha = 1; }      // the night steps back behind a face
function twMirror(g, sc) {
  const tw = sc.tw, a = tw.him, c = a > 0.02 && tw.who >= 0 && twFace(tw.shock > 0 ? 'alarmed' : 'suspicious');
  if (!c) return;
  const o = twNearAt(sc, tw.who);
  twBack(g, o.x, o.y + 2, 0.75 * a);
  const jig = tw.shock > 0 && !REDUCED ? ((G.t * 40) | 0) % 3 - 1 : 0;
  maAdd(g, 0.8 * a, () => g.drawImage(c, Math.round(o.x - c.width / 2 + jig), Math.round(o.y - 46 + (1 - a) * 6)));
}

// ---- things in the cab -------------------------------------------------------------------
// Nine paper strips, one a signal, in the order of the band. They lift at every draught.
function twStripArt(sc, k) {                                           // the painted slip, lit by the painted lamp, with something written on it
  const q = sc.tw.at.slips[k], c = makeCanvas(q[2], q[3]), g = c.getContext('2d'), w = q[2], h = q[3], im = Assets.img(sc.art);
  R(g, 0, 0, w, h, '#b98a4e'); if (im) g.drawImage(im, q[0], q[1], w, h, 0, 0, w, h);
  g.globalAlpha = 0.2; R(g, 0, 0, w, h, '#f2c98c'); g.globalAlpha = 1; R(g, 0, 0, w, 1, '#ecc98e');
  R(g, 0, 0, 3, h, k % 2 ? '#3a6488' : '#a03c28'); R(g, 0, 0, 3, 1, k % 2 ? '#6f9dc4' : '#d86a4e');
  txt(g, 'CH ' + (k + 1), 6, (h - 9) >> 1, 'ui', '#24160e');
  return c;
}
function twStrips(g, sc) {
  const tw = sc.tw, st = sc.st, L = tw.at.slips;
  for (let k = 0; k < 9 && k < L.length; k++) {
    const q = L[k], c = tw.slip[k] || (tw.slip[k] = twStripArt(sc, k)), s = st.stations[k], T0 = tw.slipT[k], hot = st.lock === k && s.state === 'open', n = 8, w = Math.ceil(q[2] / n);
    if (s.state === 'cut') { R(g, q[0] - 1, q[1], q[2] + 2, q[3], '#120d09'); R(g, q[0], q[1] + q[3] - 2, q[2], 1, '#3a2a18'); continue; }                // torn out: the empty slot
    const up = hot ? 2 : 0, wind = REDUCED ? 0 : 0.5 + 2.2 * tw.gust + (hot ? 1.2 : 0);
    for (let i = 0; i < n; i++) {
      const lift = Math.max(0, Math.sin(G.t * (2.1 + (k % 3) * 0.5) + k * 1.9 - i * 0.4)) * wind * (i / (n - 1)) * (s.state === 'logged' ? 0.25 : 1), y = Math.round(q[1] - up - lift), sw = Math.min(w, q[2] - i * w);
      if (sw <= 0) break;
      if (lift + up > 0.6) R(g, q[0] + i * w, q[1] + q[3] - Math.round(lift + up), sw, Math.round(lift + up), '#0d0a08');
      g.drawImage(c, i * w, 0, sw, q[3], q[0] + i * w, y, sw, q[3]);
      if (lift > 1.2) { g.globalAlpha = 0.35; R(g, q[0] + i * w, y, sw, 1, '#ffffff'); g.globalAlpha = 1; }
      if (hot) { g.globalCompositeOperation = 'lighter'; R(g, q[0] + i * w, y, sw, q[3], '#241b10'); g.globalCompositeOperation = 'source-over'; }
    }
    if (s.state === 'logged') {                                        // his tick, in green
      const x = q[0] + q[2] - 9, y = q[1] + (q[3] >> 1), u = clamp(T0 / 0.18, 0, 1);
      for (let i = 0; i < 2; i++) { line(g, x, y + i, x + 2, y + 3 + i, '#1f8a47'); if (u > 0.4) line(g, x + 2, y + 3 + i, x + 7, y - 4 + i, '#1f8a47'); }
    }
  }
}
function twFalling(g, sc) {                                           // strips on their way to the floor
  sc.tw.fall.forEach((f) => {
    const c = sc.tw.slip[f.k];
    if (!c) return;
    g.save(); g.translate(Math.round(f.x), Math.round(f.y)); g.rotate(Math.sin(f.t * 5) * 0.5 + f.t * 0.6); g.scale(1, 0.35 + 0.65 * Math.abs(Math.cos(f.t * 7)));
    g.drawImage(c, -c.width / 2, -c.height / 2); line(g, -c.width / 2 + 2, -c.height / 2 + 2, c.width / 2 - 3, c.height / 2 - 2, RED); line(g, -c.width / 2 + 2, c.height / 2 - 2, c.width / 2 - 3, -c.height / 2 + 2, RED); g.restore();
  });
}
function twSteam(g, sc) {                                              // his coffee is the only thing here that is on time
  const q = sc.tw.at.mug, t = REDUCED ? 1 : G.t;
  for (let k = 0; k < 2; k++) for (let i = 0; i < 9; i++) {
    const u = mod(i / 9 + t * 0.16, 1), x = q[0] - 4 + k * 8 + Math.sin(t * 1.3 + u * 5 + k * 2) * (1 + u * 3);
    g.globalAlpha = 0.13 * Math.sin(u * Math.PI); R(g, Math.round(x), Math.round(q[1] - u * 26), 2 + Math.round(u * 2), 3, '#dfe8f4');
  }
  g.globalAlpha = 1;
}
// The number of planes that are up. A set of wheels; they hardly ever move.
function twCounter(g, sc) {
  const tw = sc.tw, q = tw.at.count, x0 = q[0], y0 = q[1], h = q[3], hot = tw.bump < 0.5 ? 1 - tw.bump * 2 : 0, dh = h - 4;
  R(g, x0 - 1, y0 + 1, q[2] + 2, h - 1, '#05060b'); R(g, x0, y0, q[2], h, '#1a1d28'); R(g, x0, y0, q[2], 1, '#4a5470'); R(g, x0, y0 + h - 1, q[2], 1, '#0a0b12');
  let x = x0 + 4;
  for (let p = 3; p >= 0; p--) {
    const ten = Math.pow(10, p), v = tw.shown / ten + 1e-7, b = Math.floor(v), f = p ? clamp((v - b) * ten - (ten - 1), 0, 1) : v - b, cy = y0 + 2 + ((dh - 15) >> 1);
    R(g, x, y0 + 2, 14, dh, '#07070c');
    g.save(); g.beginPath(); g.rect(x, y0 + 2, 14, dh); g.clip();
    txt(g, String(b % 10), x + 7, cy - f * dh, 'body', PAPER, { align: 'c' }); if (f > 0) txt(g, String((b + 1) % 10), x + 7, cy + (1 - f) * dh, 'body', PAPER, { align: 'c' });
    g.globalAlpha = 0.45; R(g, x, y0 + 2, 14, 2, '#000000'); R(g, x, y0 + h - 4, 14, 2, '#000000'); g.globalAlpha = 1;
    g.restore();
    x += 15;
    if (p === 3) { R(g, x, y0 + h - 7, 2, 3, PAPER); R(g, x, y0 + h - 4, 1, 2, PAPER); x += 4; }
  }
  txt(g, 'UP', x + 2, y0 + ((h - 10) >> 1), 'ui', AMBER);
  if (sc.black > 0) { g.globalAlpha = 0.72; R(g, x0 - 1, y0, q[2] + 2, h, '#05060b'); g.globalAlpha = 1; } else glow(g, x0 + q[2] / 2, y0 + h / 2, 56, AMBER, 0.08 + 0.26 * hot);
}

// ---- the end -------------------------------------------------------------------------------
// All are accounted for. The circles open into one line, the first one touches down, and the tower breathes out.
function twRunway(g, sc) {
  const tw = sc.tw, A = tw.at, on = clamp(tw.line * 1.6, 0, 1), y = A.glide[3] + 1;
  if (on <= 0) return;
  for (let x = A.glide[2] - 14, i = 0; x < A.roll + 22; x += 7, i++) {
    const v = clamp(on * 12 - i, 0, 1), run = i < 4 && !REDUCED && (Math.floor(G.t * 9) + i) % 8 === 0;
    g.globalAlpha = v * 0.85; R(g, Math.round(x), y, 1, 1, i < 3 ? '#8dff9e' : '#ffe9b8'); g.globalAlpha = 1;
    if (run) twDot(g, x, y, 3, '#ffffff', 0.9 * v);
  }
}
function twBreath(g, sc, fogged) {                                             // he has been holding it too: his face in the glass, a long breath, a patch of fog
  const tw = sc.tw, u = sc.endT - TW_DOWN - TW_LOOK, A = tw.at.breath;
  if (!sc.st.done || u < 0) return;
  const c = twFace('tired', u > 0.35 && u < 1.7 ? 1.8 : 0), a = Math.min(1, u / 0.5) * (1 - clamp((u - 0.7) / 2, 0, 1)), k = 1 - Math.pow(1 - clamp((u - 0.35) / 1.2, 0, 1), 2);
  if (c && !fogged) { twBack(g, A[0], A[1] - 10, 0.7 * Math.min(1, u / 0.4)); maAdd(g, 0.66 * Math.min(1, u / 0.4), () => g.drawImage(c, A[0] - 48, A[1] - 62)); }
  if (!fogged || u < 0.35 || a <= 0) return;
  const fog = shade('twfog', 96, 56, '#a9bdd4', (s, t) => { const d = Math.hypot(s * 2 - 1, t * 2 - 1); return d < 1 ? Math.pow(1 - d, 0.7) * 0.9 : 0; });
  g.globalAlpha = 0.5 * a; g.drawImage(fog, Math.round(A[0] - 8 - 50 * k), Math.round(A[1] - 26 * k), Math.round(100 * k) + 1, Math.round(54 * k) + 1); g.globalAlpha = 1;
}

// Everything beyond the glass, drawn again after the light: no lamp in here reaches out there.
function twOutside(g, sc) {
  const tw = sc.tw, near = (fn) => { for (let k = 0; k < 9; k++) { const s = sc.st.stations[k]; if (tw.near[k] > 0.04 && s.state !== 'cut') { const o = twNearAt(sc, k); o.k = s.real ? (s.state === 'logged' && !REDUCED && tw.slipT[k] < 0.5 && ((tw.slipT[k] * 8) | 0) % 2 ? 0.2 : 1) : 1 - 0.9 * tw.him; fn(g, o); } } };          // logged: it flashes its lamps twice
  g.save(); twGlass(g, tw);
  drawImg(g, sc.art, 0, 0, TW_TOP);
  twField(g, sc); near(twHull);
  twBreath(g, sc, 0);
  twFieldLights(g, sc); twRunway(g, sc); twLander(g, sc); twLights(g, sc); near(twLamps);
  twMirror(g, sc); twBreath(g, sc, 1);
  g.restore();
}
function twOver(g, sc) {                                               // one passes low over the roof: its lamps rake the cab from end to end
  const tw = sc.tw;
  if (tw.over >= 0 || REDUCED) return;
  const u = clamp(-tw.over / 1.9, 0, 1), a = Math.sin(u * Math.PI), x = Math.round(lerp(-240, W + 60, u));
  g.save(); g.transform(1, 0, -0.35, 1, 60, 0); maAdd(g, 0.3 * a, () => g.drawImage(maBeam(190, H, '#9fbfff'), x, 0)); g.restore();
}

// ---- the view that 16f calls --------------------------------------------------------------------
const TOWER = {
  jingle: TW_DOWN,
  rest(sc) { const tw = sc.tw; if (!tw.rest && G.press.a && sc.endT > TW_DOWN - 0.4) tw.rest = sc.endT; return tw.rest || TW_REST; },      // A goes straight to the card, but not before the plane has been seen
  enter(sc) {
    const st = sc.st, at = {}, fleet = twFleet(st), n = fleet.length, slot = new Int16Array(n), said = String(sc.def.line || '').match(/\d[\d,]{2,}/);
    Object.keys(TW_ROOM).forEach((k) => { at[k] = Assets.rect(sc.art, k) || TW_ROOM[k]; });
    let q = 0;
    st.stations.forEach((s, k) => { slot[k] = s.real ? q++ : 99; });
    for (let k = 9; k < n; k++) slot[k] = q++;                         // the accounted ones first, then everybody else
    const base = sc.cfg.up || (said ? parseInt(said[0].replace(/,/g, ''), 10) : 3100);
    sc.tw = { at: at, fleet: fleet, slot: slot, turn: 0.1, crowd: 0, most: 0, line: 0, queue: -3, near: new Float32Array(9), nose: { x: 0, y: 0, s: 0, a: 0, k: 1, tilt: 0 }, ex: new Float32Array(n * 4), ey: new Float32Array(n * 4), seen: new Uint8Array(n), hx: new Float32Array(9), hy: new Float32Array(9),
      tube: twTube(sc.S[2], sc.S[3]), fuzz: 1, power: 1, base: base, shown: base, bump: 9, him: 0, who: -1, shock: 0, pop: null, gust: 0, slip: [], slipT: new Float32Array(9).fill(9), fall: [], over: 9, down: 0, rest: 0, warm: 0 };
  },
  event(sc, name, k) {
    const tw = sc.tw, st = sc.st, s = typeof k === 'number' && name !== 'fact' ? st.stations[k] : null, p = s && tw.fleet[k];
    if (name === 'lock') sfx('radar', { vol: 0.5, rate: 1.12 });
    else if (name === 'logged') { p.b = s.base; p.a = 0.012 + 0.03 * s.clear; p.u = s.ph; tw.slipT[k] = 0; tw.gust = 1; tw.bump = 0; sfx('page', { vol: 0.5 }); }
    else if (name === 'cut' || name === 'fooled') {
      const q = tw.at.slips[k];
      tw.pop = { x: tw.hx[k], y: tw.hy[k], t: 0 }; tw.shock = 0.55; tw.gust = 1; sfx('tear', { vol: 0.7 });
      if (q) tw.fall.push({ k: k, x: q[0] + q[2] / 2, y: q[1], vx: (k % 2 ? 1 : -1) * 26, vy: -70, t: 0 });
    } else if (name === 'lost') { tw.power = 0; tw.gust = 1; tw.bump = 0; tw.fall.length = 0; } else if (name === 'done') { stopSong(); tw.line = 0.0001; tw.queue = -3; }
  },
  step(sc, dt) {
    const tw = sc.tw, st = sc.st, L = tw.fleet, turn = dt / TW_TURN, R0 = tw.tube.R;
    tw.turn += turn; tw.bump += dt;
    if (sc.intro && tw.warm < 5) { const n = tw.warm++; if (n < 4) twFace(['suspicious', 'alarmed', 'tired', 'tired'][n], n === 3 ? 1.8 : 0); else maBeam(190, H, '#9fbfff'); }      // made ahead while he reads his note, one a frame
    tw.crowd += ((st.done ? 0.2 : clamp(Math.max(st.t / TW_FULL, st.jam), 0, 1)) - tw.crowd) * Math.min(1, dt * 1.6); tw.most = Math.max(tw.most, tw.crowd);
    tw.power += ((sc.black > 0 ? 0 : 1) - tw.power) * Math.min(1, dt * 7);
    let S0 = 0;                                                        // how close the needle is to anything: the clutter clears as it comes
    st.stations.forEach((s) => { if (s.state === 'open') S0 = Math.max(S0, 1 - Math.abs(st.x - s.pos) / 0.06); });
    if (!st.done) tw.fuzz += ((1 - S0 * 0.8) - tw.fuzz) * Math.min(1, dt * 6);
    if (st.done) {
      st.jam = Math.max(0, st.jam - dt * 0.7); tw.fuzz = Math.max(0, tw.fuzz - dt * 0.6);
      sc.shine += ((sc.endT < TW_DOWN ? 0.35 : 1 + 0.9 * Math.sin(clamp((sc.endT - TW_DOWN) / 1.9, 0, 1) * Math.PI)) - sc.shine) * Math.min(1, dt * 5);      // the lights hold their breath too
      tw.line = Math.min(1, tw.line + (sc.endT > TW_CALM * 0.3 ? dt / 1.5 : 0));
      const was = tw.queue, e = sc.endT;
      tw.queue = e < TW_DOWN ? lerp(-3, 0, ease(clamp((e - TW_CALM) / (TW_DOWN - TW_CALM), 0, 1)) * 0.35 + clamp((e - TW_CALM) / (TW_DOWN - TW_CALM), 0, 1) * 0.65) : (e - TW_DOWN) / 1.15;
      if (was < 0 && tw.queue >= 0) { tw.down = 1; sfx('thump', { vol: 0.6, rate: 0.7 }); sfx('steam', { vol: 0.34, rate: 0.62 }); fx('smoke', tw.at.glide[2], tw.at.glide[3], { n: 4, pow: 0.3, col: ['#8fa2bd', '#5a6a86'] }); tw.gust = 1; }
    }
    for (let k = 0; k < L.length; k++) {
      const p = L[k];
      p.u += p.w * dt;
      if (twGone(sc, k)) continue;
      twWhere(sc, k);
      if (mod(tw.turn - TW_AT.b, 1) < turn) {                          // the sweep has just gone over it
        const a = (TW_AT.b - 0.25) * TW_TAU, r = TW_AT.r * R0, i = k * 4;
        for (let j = 3; j > 0; j--) { tw.ex[i + j] = tw.ex[i + j - 1]; tw.ey[i + j] = tw.ey[i + j - 1]; }
        tw.ex[i] = Math.cos(a) * r; tw.ey[i] = Math.sin(a) * r; if (tw.seen[k] < 4) tw.seen[k]++;
        if (k < 9 && !st.done && !sc.intro) {                          // the sweep finds the one he listens to, and everyone he has logged: from the fourth on they play his tune
          if (st.lock === k) sfx('radar', { vol: 1, pan: Math.cos(a) * 0.5 });
          else if (st.stations[k].state === 'logged') { let n = 0; for (let j = 0; j < k; j++) if (st.stations[j].state === 'logged') n++; sfx('radar', { vol: 0.55, rate: TW_TUNE[n % 4], pan: Math.cos(a) * 0.5 }); }
        }
      }
    }
    if (st.lock < 0 && !st.done && !sc.intro && mod(tw.turn, 1) < turn) sfx('radar', { vol: 0.4, rate: 0.84 });
    let hi = 0;
    for (let k = 0; k < 9; k++) {
      const s = st.stations[k], hot = st.lock === k && s.state === 'open' && !st.done, to = hot ? 0.22 + 0.78 * Math.min(1, s.clear / SIG_READ) : 0;
      tw.near[k] += (to - tw.near[k]) * Math.min(1, dt * (to > tw.near[k] ? 2.6 : (s.state === 'cut' ? 9 : 2.4)));
      if (hot && !s.real) { const q = clamp((s.clear - 0.7) / 0.26, 0, 1); if (q > 0) { hi = q; tw.who = k; } }
      if (tw.slipT[k] < 9) tw.slipT[k] += dt;
    }
    if (tw.shock > 0) { tw.shock -= dt; hi = tw.him > 0.3 ? 1 : 0; }
    tw.him += (hi - tw.him) * Math.min(1, dt * (hi > tw.him ? 5 : 4));
    if (tw.pop) { tw.pop.t += dt; if (tw.pop.t > 0.6) tw.pop = null; }
    // the number: one less for each he logs; once the first is down the wheels run by themselves
    const goal = tw.base - st.logged - (tw.down ? Math.floor(Math.pow(Math.max(0, sc.endT - TW_DOWN), 2.6) * 5) + 1 : 0);
    if (tw.shown !== goal) {
      const v = Math.max(3.4, Math.abs(goal - tw.shown) * 6) * dt, was = Math.ceil(tw.shown);
      tw.shown = Math.abs(goal - tw.shown) <= v ? goal : tw.shown + Math.sign(goal - tw.shown) * v;
      if (Math.ceil(tw.shown) !== was) sfx('flap', { vol: 0.7 });
    }
    tw.gust = Math.max(0, tw.gust - dt * 0.9);
    if (!st.done && !sc.intro) {                                       // now and then one goes right over the roof
      tw.over -= dt;
      if (tw.over < -1.9) tw.over = 11 + hash01(Math.floor(tw.turn)) * 9;
      else if (tw.over < 0 && tw.over + dt >= 0) { sfx('quake', { vol: 0.32, rate: 0.6 }); kick(2, 1.4); }
      if (tw.over < 0) tw.gust = Math.max(tw.gust, Math.sin(clamp(-tw.over / 1.9, 0, 1) * Math.PI));
    }
    tw.fall = tw.fall.filter((f) => { f.t += dt; f.vy = Math.min(f.vy + 260 * dt, 64); f.x += (f.vx + Math.sin(f.t * 5) * 46) * dt; f.y += f.vy * dt; return f.y < H + 20; });
  },
  back(g, sc) {                                                        // what the light of the room falls on
    const b = sc.B;
    for (let y = 0; y < b[3]; y++) { g.globalAlpha = Math.max(0.12, 0.5 - y * 0.036); R(g, b[0], b[1] + y, b[2], 1, '#1a0902'); }      // the strip of light as dim as the plane's: the marks have to stand out
    g.globalAlpha = 1;
    twStrips(g, sc);
    return 0;
  },
  light(sc, k) {                                                       // inside the light buffer
    const tw = sc.tw, A = tw.at, over = tw.over < 0 ? Math.sin(clamp(-tw.over / 1.9, 0, 1) * Math.PI) : 0;
    Light.point(A.sky[0] + A.sky[2] * 0.25, 60, 260, '#a9c6ff', 0.75); Light.point(A.sky[0] + A.sky[2] * 0.75, 60, 260, '#a9c6ff', 0.75);
    Light.point(A.lamp[0], A.lamp[1], 150, '#ffd9a0', k ? 0.95 * k : 0.2);
    for (let i = 0; i < 9; i++) if (tw.near[i] > 0.1) { const o = twNearAt(sc, i), e = tw.near[i] * tw.near[i]; Light.point(o.x, o.y + 40, 120 + 170 * e, '#dfeaff', 0.85 * e * (sc.st.stations[i].real ? 1 : 1 - 0.6 * tw.him)); }
    if (over > 0) { const u = clamp(-tw.over / 1.9, 0, 1), x = lerp(-80, W + 80, u); Light.point(x, 40, 230, '#eaf2ff', over); Light.point(x - 30, 190, 170, '#eaf2ff', 0.5 * over); }
  },
  knob(g, sc) {                                                        // the painted one turns: the ribs run round the lit rim, a line runs round the cap
    const q = sc.K, cx = q[0] + q[2] / 2 - 0.4, cy = q[1] + q[3] / 2 + 0.3, a = (sc.nx - 0.5) * 11 - 1.57, c = sc.st.lock >= 0 ? '#8dff9e' : '#ffb347', ca = Math.cos(a), sa = Math.sin(a);
    R(g, cx - 1, cy - 20, 3, 6, '#0b0c10');                            // the painted mark
    for (let k = 0; k < 24; k++) { const b = a + k * TW_TAU / 24, sb = Math.sin(b); if (sb < 0.45) { R(g, Math.round(cx + Math.cos(b) * 22.4) - 1, Math.round(cy + sb * 22) - 1, 2, 2, '#080605'); if (sb < 0) R(g, Math.round(cx + Math.cos(b + 0.13) * 22.4), Math.round(cy + Math.sin(b + 0.13) * 22), 1, 1, '#ffcf86'); } }
    g.globalAlpha = 0.6; line(g, cx - ca * 15, cy - sa * 15, cx + ca * 5, cy + sa * 5, '#2a2d38'); line(g, cx - ca * 15 + sa, cy - sa * 15 - ca, cx + ca * 5 + sa, cy + sa * 5 - ca, '#04050a'); g.globalAlpha = 1;
    line(g, cx + ca * 8, cy + sa * 8, cx + ca * 18, cy + sa * 18, '#fff6d0'); line(g, cx + ca * 8 + 1, cy + sa * 8, cx + ca * 18 + 1, cy + sa * 18, c);
  },
  scope(g, sc) { twOutside(g, sc); twScope(g, sc); },
  front(g, sc) { twCounter(g, sc); twSteam(g, sc); twFalling(g, sc); twOver(g, sc); },
  bare(g, sc) {                                                        // the painting did not arrive: the same room in plain boxes
    const box3 = (q, m, c) => { R(g, q[0] - m, q[1] - m, q[2] + m * 2, q[3] + m * 2, '#262c3a'); R(g, q[0] - m, q[1] - m, q[2] + m * 2, 1, '#48536b'); R(g, q[0], q[1], q[2], q[3], c); };
    for (let y = 0; y < 176; y += 4) R(g, 0, y, W, 4, mixHex(y < 84 ? '#081224' : '#0b1524', y < 84 ? '#1b3658' : '#070d18', y < 84 ? y / 84 : (y - 84) / 92));
    R(g, 0, 0, W, 8, '#0b0d14'); R(g, 0, 176, W, H - 176, '#171b26'); R(g, 0, 176, W, 2, '#3a4358'); R(g, 0, 226, W, 1, '#0a0c12'); R(g, 0, 292, W, 28, '#10131b');
    line(g, 451, 8, 412, 176, '#0b0d14'); for (let k = 0; k < 18; k++) line(g, 442 + k, 8, 403 + k, 176, '#0b0d14');
    box3(sc.S, 6, '#0b0d14'); box3(sc.P, 6, '#090e16'); box3(sc.B, 5, '#a8641e'); sc.tw.at.slips.forEach((q) => R(g, q[0], q[1], q[2], q[3], '#b98a4e')); box3([190, 230, 106, 60], 0, '#222838');
  },
};
SIG_ROOM.scene_tower = Object.assign({}, SIG_ROOM.scene_plane, { amb: '#8f97b4', keyB: [155, 250], keyA: [330, 250], keys: [[193, 234], [277, 234]], view: TOWER,
  rects: { scope: [11, 53, 112, 112], panel: [142, 24, 208, 109], band: [64, 195, 352, 24], knob: [218, 230, 50, 50] } });
