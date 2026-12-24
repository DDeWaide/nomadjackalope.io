// ---------------------------------------------------------------------------
// Vents: timed jets that rise three tiles from the ground. The clock is in
// 06_chunks.js; here is what each kind looks and sounds like. The fixture is part
// of the world and takes the light; the warning and the jet make their own light
// and are drawn after it.
//   steam (white-green), blast (a controlled detonation), arc (a climbing spark
//   between two rods), laser (a beam between two heads), geyser (pale gas and ice)
// ---------------------------------------------------------------------------
const VENT_LOOK = {
  steam: { light: '#a8ffd8', warn: '#ffd23a', p: 0.7, ramp: ['#2c5247', '#4f8a74', '#86c4a8', '#bdeed3', '#e6fff1', '#ffffff'], snd: 'vent_steam', cols: ['#b4ebcf', '#e9fff2', '#7dbfa2'] },
  blast: { light: '#ff9a3c', warn: '#ff3b4e', p: 1, ramp: ['#2b1114', '#6b1c14', '#b53a14', '#ee7a1c', '#ffbf45', '#fff4c4'], snd: 'vent_blast', cols: null },
  arc: { light: '#7fe4ff', warn: '#7fe4ff', p: 0.95, ramp: null, snd: 'vent_arc', cols: ['#ffffff', '#7fe4ff', '#3f8dff'] },
  laser: { light: '#ff2f45', warn: '#ff2f45', p: 0.8, ramp: null, snd: 'laser', cols: ['#ffd0d4', '#ff5a68', '#ff2f45'] },
  geyser: { light: '#cfe2ff', warn: '#9fc4ff', p: 0.6, ramp: ['#33425f', '#5a75a0', '#8fabd3', '#c0d5ef', '#e8f2ff', '#ffffff'], snd: 'vent_steam', cols: ['#dff0ff', '#9fc8f0', '#ffffff'] },
};
const JET_W = 80, JET_H = 128, JET_N = 12, JET_P = 7, JETS = {};
// w0, w1: half the width at the nozzle and at the top; rough: how torn the edge is; thin: where it starts to fray;
// tall: how far the billows are pulled out along the stream; a: how much of the scene shows through its body
const JET_SHAPE = {
  steam: { w0: 4.5, w1: 27, wp: 0.75, rough: 1.5, thin: 0.66, tall: 1, a: 236 },
  blast: { w0: 7, w1: 29, wp: 0.6, rough: 1.4, thin: 0.72, tall: 1, a: 255 },
  geyser: { w0: 4, w1: 31, wp: 0.95, rough: 1.8, thin: 0.55, tall: 0.55, a: 190 },
};
let JET_LAT = null;
function ventDisc(g, x, y, r, col) {                     // a hard-edged disc, no smoothing
  g.fillStyle = col;
  for (let dy = -Math.floor(r); dy <= r; dy++) { const hw = Math.floor(Math.sqrt(r * r - dy * dy) + 0.4); g.fillRect(Math.round(x) - hw, Math.round(y) + dy, hw * 2 + 1, 1); }
}
function jetNoise(u, v, per) {                           // smooth noise that repeats every `per` cells along v
  const x = Math.floor(u), y = Math.floor(v), a = u - x, b = v - y, p = a * a * (3 - 2 * a), q = b * b * (3 - 2 * b), r0 = mod(y, per) << 6, r1 = mod(y + 1, per) << 6, x0 = x & 63, x1 = (x + 1) & 63;
  return lerp(lerp(JET_LAT[r0 | x0], JET_LAT[r0 | x1], p), lerp(JET_LAT[r1 | x0], JET_LAT[r1 | x1], p), q);
}
// Twelve looping frames of a rushing column, computed once. Its body is turbulence that runs up the stream and grows as
// it climbs; the loop closes because the noise repeats every JET_P cells. The density is then read as a surface, lit
// from the upper left, and the steps between tones are dithered. Fire is coloured by its heat, steam and gas by the light.
function jetSheet(kind) {
  if (JETS[kind]) return JETS[kind];
  if (!JET_LAT) { JET_LAT = new Float32Array(4096); for (let i = 0; i < 4096; i++) JET_LAT[i] = hash01(i * 3 + 11); }
  const ramp = VENT_LOOK[kind].ramp.map(hexRgb), n = ramp.length, c = makeCanvas(JET_W * JET_N, JET_H), g = c.getContext('2d'), im = g.createImageData(JET_W * JET_N, JET_H), d = im.data;
  const Q = JET_SHAPE[kind], fire = kind === 'blast', D = new Float32Array(JET_W * JET_H), B = new Float32Array(JET_W * JET_H), Z = new Float32Array(JET_W * JET_H);
  for (let f = 0; f < JET_N; f++) {
    const go = (f / JET_N) * JET_P, turn = (f / JET_N) * Math.PI * 2;
    for (let y = 0; y < JET_H; y++) {
      const up = (JET_H - 3 - y) / (JET_H - 3), hi = Math.max(0, up), w = Q.w0 + (Q.w1 - Q.w0) * Math.pow(hi, Q.wp), cx = JET_W / 2 + Math.sin(hi * 5 - turn) * hi * 3, v = (Q.tall * 6 * Math.log(1 + 1.4 * hi)) / 0.875 - go, fine = clamp(hi * 3 - 0.3, 0, 1);
      for (let x = 0; x < JET_W; x++) {
        const o = y * JET_W + x, u = (x + 0.5 - cx) / w;
        if (up < 0 || Math.abs(u) > 1.5) { D[o] = -1; Z[o] = 0; continue; }
        const u1 = u * 1.5 + 20, bend = (jetNoise(u1 * 0.8 + 9, v, JET_P) - 0.5) * 0.9;
        const n1 = Math.abs(jetNoise(u1 + bend, v + bend, JET_P) * 2 - 1), n2 = Math.abs(jetNoise(u1 * 2 + bend + 7, v * 2 + bend, JET_P * 2) * 2 - 1), n3 = Math.abs(jetNoise(u1 * 4 + 3, v * 4, JET_P * 4) * 2 - 1);
        const b = n1 * 0.62 + n2 * 0.34 + n3 * 0.2 * fine;                                        // round lobes with sharp creases between them
        B[o] = b;
        D[o] = 1.02 - Math.pow(Math.abs(u), 1.8) + (b - 0.42) * Q.rough * (0.3 + hi) - Math.max(0, hi - Q.thin) * (0.6 / (1 - Q.thin)) - Math.max(0, hi - 0.82) * 9;
        Z[o] = Math.sqrt(clamp(D[o], 0, 1.4));
      }
    }
    for (let y = 0; y < JET_H; y++) for (let x = 0; x < JET_W; x++) {
      const q = y * JET_W + x, den = D[q], th = LDITHER[(x & 3) + ((y & 3) << 2)] / 16;
      if (den < 0.16 + th * 0.2) continue;                                                             // the edge breaks up into single pixels
      const up = (JET_H - 3 - y) / (JET_H - 3), nx = ((x < JET_W - 1 ? Z[q + 1] : 0) - (x ? Z[q - 1] : 0)) * 3.2, ny = ((y < JET_H - 1 ? Z[q + JET_W] : Z[q]) - (y ? Z[q - JET_W] : 0)) * 3.2;
      const lit = clamp((0.5 * nx + 0.62 * ny + 0.6) / Math.sqrt(nx * nx + ny * ny + 1), 0, 1);
      const core = Math.max(0, 1 - Math.abs((x + 0.5 - JET_W / 2) / (Q.w0 + 7 * up))) * Math.pow(1 - Math.max(0, up), 1.6);
      const tone = fire ? 1.12 - up * 1.18 + (den - 0.7) * 0.34 + (lit - 0.5) * 0.4 + core * 0.3 : 0.1 + lit * 0.72 + core * 0.5 + (B[q] - 0.4) * 0.35;
      const v = clamp(tone, 0, 1) * (n - 1), k = Math.floor(v), i = Math.min(n - 1, k + (v - k > th ? 1 : 0)), o = (y * JET_W * JET_N + f * JET_W + x) * 4;
      d[o] = ramp[i][0]; d[o + 1] = ramp[i][1]; d[o + 2] = ramp[i][2]; d[o + 3] = den > 0.5 + th * 0.15 ? Q.a : Q.a * 0.62;
    }
  }
  g.putImageData(im, 0, 0);
  JETS[kind] = c;
  return c;
}
function ventPhase(v, t) {                               // 0 quiet, 1 warning, 2 on
  const c = ventClock(v, t);
  return c < VENT_OFF ? 0 : (c < VENT_OFF + VENT_WARN ? 1 : 2);
}

// ---- the fixture on the ground -------------------------------------------------------
function drawVentBase(g, kind, x, y, ph, c, t) {          // x, y: middle of its foot, in screen px
  const lamp = ph === 2 || (ph === 1 && ((t * 13) | 0) % 2 === 0), sh = ph === 1 && !REDUCED ? ((t * 40) | 0) % 2 : 0;
  if (kind === 'laser') {
    R(g, x - 1, y - 104, 3, 104, '#1b1c26'); R(g, x - 1, y - 104, 1, 104, '#4d5268');
    for (let k = 0; k < 2; k++) {                          // a head above, a head below, both looking at each other
      const hy = k ? y - 10 : y - 106;
      R(g, x - 9, hy, 18, 10, '#14141d'); R(g, x - 8, hy + 1, 16, 8, '#3c3f52'); R(g, x - 8, hy + 1, 16, 1, '#767c96'); R(g, x - 8, hy + 8, 16, 1, '#23242f');
      R(g, x - 3, k ? hy - 2 : hy + 10, 6, 2, '#14141d'); R(g, x - 2, k ? hy - 2 : hy + 10, 4, 1, lamp ? '#ffd0d4' : '#7d1424');
      R(g, x + 5, hy + 3, 2, 2, lamp ? '#ff5a68' : '#5a1420'); R(g, x - 7, hy + 4, 7, 1, '#23242f');
    }
    R(g, x - 13, y - 2, 26, 3, '#14141d'); R(g, x - 12, y - 2, 24, 1, '#565b73');
  } else if (kind === 'arc') {
    for (let k = 0; k < 86; k += 2) {                       // two brass rods that lean apart, on ribbed insulators
      const d = 5 + k * 0.095, yy = y - 14 - k, a = Math.round(x - d) - 1, b = Math.round(x + d) - 1, rib = k < 12;
      R(g, a - (rib ? 1 : 0), yy, rib ? 6 : 4, 2, '#10141f'); R(g, b - (rib ? 1 : 0), yy, rib ? 6 : 4, 2, '#10141f');
      R(g, a + 1, yy, 1, 2, rib ? (k % 4 ? '#8b95a8' : '#d5dce8') : '#e8b878'); R(g, a + 2, yy, 1, 2, rib ? '#5d687e' : '#9a6a38'); R(g, b + 1, yy, 1, 2, rib ? (k % 4 ? '#8b95a8' : '#d5dce8') : '#d8a868'); R(g, b + 2, yy, 1, 2, rib ? '#5d687e' : '#7d5228');
    }
    ventDisc(g, x - 13, y - 101, 2, '#e8b878'); ventDisc(g, x + 13, y - 101, 2, '#d8a868');
    R(g, x - 13, y - 10, 26, 10, '#10141f'); R(g, x - 12, y - 9, 24, 8, '#2f3a4e'); R(g, x - 12, y - 9, 24, 1, '#6d7f9c');
    for (let k = 0; k < 4; k++) R(g, x - 10 + k * 6, y - 13, 3, 4, k % 2 ? '#b0703a' : '#d8944c');
    R(g, x - 9, y - 6, 6, 3, '#10141f'); R(g, x + 6, y - 6, 3, 3, lamp ? '#dffaff' : '#1d5a78');
  } else if (kind === 'blast') {
    g.drawImage(footShade(48), Math.round(x - 24), y - 1);
    R(g, x - 10, y - 9 + sh, 20, 9, '#1a120c'); R(g, x - 9, y - 8 + sh, 18, 7, '#7a4a22'); R(g, x - 9, y - 8 + sh, 18, 1, '#c98a48');
    for (let k = 0; k < 3; k++) { R(g, x - 8 + k * 6, y - 13 + sh, 5, 11, '#8f1f22'); R(g, x - 8 + k * 6, y - 13 + sh, 1, 11, '#d8474a'); R(g, x - 8 + k * 6, y - 13 + sh, 5, 2, '#e8d9b0'); }
    R(g, x - 9, y - 7 + sh, 18, 2, '#1a120c'); R(g, x - 2, y - 7 + sh, 5, 2, lamp ? '#ff5a4e' : '#5a1814');
    R(g, x + 13, y - 24, 1, 24, '#c9c0a4'); R(g, x + 14, y - 24, 8, 6, RED); R(g, x + 14, y - 24, 8, 1, '#ff9aa4'); R(g, x + 20, y - 20, 2, 2, '#a3182a');
  } else if (kind === 'geyser') {
    for (let k = 0; k < 7; k++) { const w = 30 - k * 3; R(g, Math.round(x - w / 2), y - k, w, 1, ['#3b3d49', '#4a4d5b', '#5b5e6e', '#6d7182', '#868b9d', '#a3a9bb', '#c9cfde'][k]); }
    R(g, x - 5, y - 7, 10, 2, '#14151d'); R(g, x - 11, y - 3, 3, 1, '#dcecff'); R(g, x + 7, y - 4, 3, 1, '#dcecff'); R(g, x - 3, y - 6, 6, 1, ph ? '#cfe2ff' : '#23252f');
  } else {                                                 // steam: a grated valve in a hazard collar
    R(g, x - 15, y - 4, 30, 5, '#101814'); R(g, x - 14, y - 3, 28, 2, '#8aa396'); R(g, x - 14, y - 3, 28, 1, '#c6ddd0');
    R(g, x - 11, y - 8 + sh, 22, 5, '#101814'); R(g, x - 10, y - 7 + sh, 20, 3, '#4c6157'); R(g, x - 10, y - 7 + sh, 20, 1, '#93ad9e');
    for (let k = 0; k < 5; k++) R(g, x - 8 + k * 4, y - 6 + sh, 2, 2, ph === 2 ? '#f6fff8' : '#0b1310');
    R(g, x - 14, y - 6, 2, 2, lamp ? '#ffe37a' : '#5a4712'); R(g, x + 12, y - 6, 2, 2, lamp ? '#ffe37a' : '#5a4712');
  }
}

// ---- warning and jet, drawn after the light -----------------------------------------------
function ventBolt(g, x, y, k, seed, t, wide) {               // one spark across the rods at height k (0..1)
  const yy = y - 12 - k * 84, d = 5 + k * 8, n = Math.floor(t * 26), pts = 5;
  let px = x - d, py = yy;
  for (let i = 1; i <= pts; i++) {
    const nx = x - d + (d * 2 * i) / pts, ny = yy + (i === pts ? 0 : (hash01(seed + n * 17 + i * 5) - 0.5) * (wide ? 22 : 9));
    line(g, px, py + 1, nx, ny + 1, '#3f8dff'); if (wide) line(g, px, py - 1, nx, ny - 1, '#7fe4ff'); line(g, px, py, nx, ny, '#f2feff');
    px = nx; py = ny;
  }
}
function drawVentJet(g, kind, x, y, v, st, t) {
  const c = ventClock(v, st.t), L = VENT_LOOK[kind], ph = ventPhase(v, st.t), seed = Math.round(v.x);
  if (ph === 1) {
    const k = (c - VENT_OFF) / VENT_WARN, beat = ((t * 15) | 0) % 2;
    glow(g, x, y - 8, 14 + k * 12, L.warn, 0.25 + k * 0.4);
    if (kind === 'laser') { for (let i = 6; i < 96; i += 6) if (((i / 6) | 0) % 2 === beat) R(g, x, y - 6 - i, 1, 3, k > 0.6 ? '#ff8b96' : '#a3182a'); }        // the aiming line
    else if (kind === 'arc') { if (beat) ventBolt(g, x, y, 0.02 + 0.16 * k, seed, t, false); }
    else for (let i = 0; i < 5; i++) {                      // first wisps
      const q = (t * 2.6 + i / 5) % 1, wy = y - 8 - q * (16 + k * 34), wx = x + Math.sin(i * 2.4 + t * 6) * (3 + q * 5);
      g.globalAlpha = (1 - q) * 0.8; const s = 2 + Math.round(q * 3 * k + k); R(g, Math.round(wx - s / 2), Math.round(wy), s, s, kind === 'blast' ? (i % 2 ? '#ffd98a' : '#ff8a3a') : L.ramp[3 + (i % 2)]);
    }
    g.globalAlpha = 1;
    return;
  }
  if (ph === 2) {
    const k = c - VENT_OFF - VENT_WARN, rise = Math.min(1, k / 0.07), fl = REDUCED ? 1 : 0.82 + 0.18 * hash01(Math.floor(t * 30) + seed);
    if (kind === 'laser') {
      const w = k < 0.06 ? 12 : (((t * 24) | 0) % 3 ? 6 : 8);
      glow(g, x, y - 52, 54, '#ff2f45', 0.55 * fl);
      R(g, x - (w >> 1) - 2, y - 96, w + 4, 86, '#7d1424'); R(g, x - (w >> 1), y - 96, w, 86, '#ff2f45'); R(g, x - (w >> 2), y - 96, Math.max(2, w >> 1), 86, '#ffd9dc'); R(g, x - 1, y - 96, 2, 86, '#ffffff');
      glow(g, x, y - 12, 22, '#ff5a68', 0.8); glow(g, x, y - 96, 22, '#ff5a68', 0.8);
      return;
    }
    if (kind === 'arc') {
      glow(g, x, y - 50, 62, '#5fc8ff', 0.5 * fl);
      for (let i = 0; i < 4; i++) ventBolt(g, x, y, (k * 1.9 + i * 0.27) % 1, seed + i * 31, t, true);
      const n = Math.floor(t * 26);                           // and one long one, straight up the middle
      let px = x, py = y - 12;
      for (let i = 1; i <= 7; i++) { const nx = x + (hash01(seed + n * 11 + i * 7) - 0.5) * 20, ny = y - 12 - i * 12; line(g, px + 1, py, nx + 1, ny, '#7fe4ff'); line(g, px, py, nx, ny, '#ffffff'); px = nx; py = ny; }
      return;
    }
    const s = jetSheet(kind), f = Math.floor(t * 24 + seed) % JET_N, h = Math.round(JET_H * rise);
    glow(g, x, y - 46, 66, L.light, (kind === 'blast' ? 0.6 : 0.26) * fl);
    if (kind === 'blast' && k < 0.12) { g.globalAlpha = 1 - k * 5; ventDisc(g, x, y - 16, 16 + k * 180, '#fff6d8'); g.globalAlpha = 1; }
    g.drawImage(s, f * JET_W, 0, JET_W, JET_H, x - JET_W / 2, y + 2 - h, JET_W, h);              // it shoots up squashed and stretches to full height
    return;
  }
  if (c < 0.34 && st.t > 1 && L.ramp) {                      // what is left of it drifts up and thins out: harmless
    const s = jetSheet(kind), q = c / 0.34, f = Math.floor(t * 24 + seed) % JET_N, end = JET_H - Math.round(q * 70), x0 = Math.round(x - JET_W / 2), y0 = Math.round(y - JET_H - q * 26);
    for (let k = 0; k < 8; k++) {                            // the whole of it, then its foot in ever thinner slices
      const a = k ? end - 42 + (k - 1) * 6 : 0, h = k ? 6 : end - 42;
      g.globalAlpha = 0.5 * (1 - q) * (1 - k / 8); g.drawImage(s, f * JET_W, a, JET_W, h, x0, y0 + a, JET_W, h);
    }
    g.globalAlpha = 1;
  }
}
function lightVent(kind, x, y, v, st) {
  const ph = ventPhase(v, st.t), L = VENT_LOOK[kind];
  if (ph === 1) Light.point(x, y - 8, 40, L.warn, 0.5);
  else if (ph === 2) { Light.point(x, y - 50, 150, L.light, L.p); Light.point(x, y - 10, 90, L.light, L.p); }
}

// Sounds and flying bits, when a vent near him changes its mind. was[] remembers each vent's last phase.
function stepVentFx(lv, st, V, dt) {
  const was = V.ventWas || (V.ventWas = lv.vents.map(() => 0)), kind = lv.vent, L = VENT_LOOK[kind] || VENT_LOOK.steam;
  for (let i = 0; i < lv.vents.length; i++) {
    const v = lv.vents[i], d = v.x - st.p.x;
    if (Math.abs(d) > 210) continue;
    const ph = ventPhase(v, st.t), x = v.x * S, y = v.y * S, vol = clamp(1.15 - Math.abs(d) / 200, 0.12, 1), pan = clamp(d / 140, -0.8, 0.8);
    if (ph !== was[i]) {
      was[i] = ph;
      if (ph === 1) sfx('vent_warn', { vol: vol * 0.8, pan: pan });
      else if (ph === 2) {
        sfx(L.snd, { vol: vol, pan: pan });
        if (kind === 'blast') { fx('shard', x, y - 6, { n: 12, col: ['#5a4630', '#7d6242', '#33271b'], pow: 1.7 }); fx('ember', x, y - 20, { n: 10, pow: 1.6 }); fx('ring', x, y - 14, { r: 46, col: '#ffd98a' }); if (Math.abs(d) < 120) kick(3, 0.2); }
        else if (kind === 'geyser') fx('shard', x, y - 20, { n: 7, pow: 1.1, col: L.cols });
        else fx('spark', x, y - 12, { n: 6, col: L.cols || undefined });
      } else if (kind === 'blast') fx('smoke', x, y - 50, { n: 8, col: ['#4a3728', '#6b5040', '#2e211a'] });
    } else if (ph === 2 && hash01(Math.floor(st.t * 60) * 7 + i) < 0.3) {
      if (kind === 'laser' || kind === 'arc') fx('spark', x, y - (hash01(Math.floor(st.t * 60) + i) < 0.5 ? 12 : 92), { n: 2, col: L.cols, pow: 0.7 });
      else fx(kind === 'blast' ? 'ember' : 'dust', x + (hash01(Math.floor(st.t * 60) + i * 3) - 0.5) * 22, y - 96, { n: 2, pow: 1.4, col: L.cols || undefined });
    }
  }
}
