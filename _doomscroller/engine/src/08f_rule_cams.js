// ---------------------------------------------------------------------------
// Rule 'cams' (Blind Spot, episode 8): cameras that sweep the floor with a cone of light.
// In the light a meter fills in 0.4 s. Full means SEEN: one hat, and every lens burns red
// for a second. Tape on a lens blinds it for five seconds. What a camera sees and what the
// screen shows come from the same rays, so the picture never lies.
//   letter K        a camera, turning about the middle of its tile (06d_chunks_cams.js)
//   st.x.seen       the meter, 0..1        st.x.who   which camera has him, -1 = none
//   st.x.bl[i]      seconds camera i stays blind      st.x.red   seconds of alarm left      st.x.n   lenses he has taped so far
//   st.x.top, last  how full it got, and by which camera      st.x.paid[i]   1 = scored for taping it, 2 = scored for getting away
//   events          seen i, missed i (it nearly had him), taped i, campeel i, camback i, camzap i
// ---------------------------------------------------------------------------
const CAM = { len: 88, turn: 4.2, rest: 0.6, soft: 0.12, fill: 0.4, empty: 0.6, blind: 5, peel: 1, red: 1, reach: 150 };
const CAM_ARC = 38 * Math.PI / 180, CAM_HALF = 13 * Math.PI / 180, CAM_TAN = Math.tan(CAM_HALF);
const CAM_TIP = 14.5, CAM_FOC = CAM_TIP - 2 / CAM_TAN, CAM_END = CAM_TIP + CAM.len;      // from the hinge, in units: the glass; the point the cone opens from, a little behind it; the end of the light
const CAM_BODY = [4, 10, 16];                              // three points of him, units above the floor: two in the light count as seen
const CAM_LEDGE = 5;                                       // how thick a ledge is, for the light
// Per chunk, from left to right: where in its turn each camera begins (0 = staring left, 0.5 = staring right), 'x' = taped shut long ago.
const CAM_CAST = { cam_hall: ['x', 0], cam_gap: [0], cam_pair: [0, 0.5], cam_stairs: [0.25], cam_cage: [0.5], cam_run: [0, 0.6, 0.2, 0.8],
  road_first: [0.25], road_truck: [0, 0.5], road_stop: [0.25], road_twins: [0.5, 0], road_bridge: [0, 0.35], road_rush: [0, 0.6, 0.2, 0.8] };

CHUNK_MARKS.K = (lv, px, py) => { (lv.cams = lv.cams || []).push({ x: px + 8, y: py + 5, ph: 0, old: false }); };

// Which way it looks at time t, in radians: 0 = straight down, minus = left. It turns at one speed, stops, stares, turns back.
function camAngle(c, t) {
  const h = CAM.turn / 2, u = mod(t + c.ph * CAM.turn, CAM.turn), back = u >= h, e = CAM.soft, s = clamp(((back ? u - h : u) - CAM.rest / 2) / (h - CAM.rest), 0, 1);
  const k = s < e ? s * s / (2 * e * (1 - e)) : (s > 1 - e ? 1 - (1 - s) * (1 - s) / (2 * e * (1 - e)) : (s - e / 2) / (1 - e));
  return (back ? 1 - 2 * k : 2 * k - 1) * CAM_ARC;
}
// How far a ray gets from (x, y) along the unit vector (dx, dy), dy > 0, before ground, a box or a ledge stops it.
function camRay(lv, st, x, y, dx, dy, max) {
  let tx = Math.floor(x / TILE), ty = Math.floor(y / TILE), r = 0;
  const step = dx < 0 ? -1 : 1, ax = dx ? TILE / Math.abs(dx) : 1e9, ay = TILE / dy;
  let nx = dx ? (dx > 0 ? (tx + 1) * TILE - x : x - tx * TILE) / Math.abs(dx) : 1e9, ny = ((ty + 1) * TILE - y) / dy;
  for (;;) {
    if (nx < ny) { r = nx; nx += ax; tx += step; } else { r = ny; ny += ay; ty++; }
    if (r >= max) return max;
    const q = tileAt(lv, tx, ty);
    if (q === T_SOLID || q === T_BOX || q === T_PUDDLE) return r;
    if ((q === T_ONEWAY || (q === T_VANISH && !vanishGone(st, lv, tx, ty))) && y + dy * r - ty * TILE < CAM_LEDGE) return r;
  }
}
function camSees(lv, st, c, a) {
  const p = st.p, sx = Math.sin(a), sy = Math.cos(a), x = c.x + sx * CAM_FOC, y = c.y + sy * CAM_FOC, dx = p.x - x;
  let n = 0;
  for (let k = 0; k < 3; k++) {
    const dy = p.y - CAM_BODY[k] - y, along = dx * sx + dy * sy, r = Math.sqrt(dx * dx + dy * dy);
    if (dy > 2 && r <= CAM_END - CAM_FOC && Math.abs(dx * sy - dy * sx) <= along * CAM_TAN && camRay(lv, st, x, y, dx / r, dy / r, r) >= r) n++;
  }
  return n > 1;
}
// The lens a throw would go for: the nearest one ahead of him that is not dark.
function camTarget(lv, st) {
  const p = st.p, C = lv.cams;
  let best = -1, bd = CAM.reach;
  for (let i = 0; i < C.length; i++) {
    const d = (C[i].x - p.x) * p.face;
    if (!C[i].old && d > -8 && d < bd && C[i].y < p.y - 24 && st.x.bl[i] <= CAM.peel) { bd = d; best = i; }
  }
  return best;
}
// Turns a throw so that it passes through (x, y). Also good for other things worth taping shut.
function tapeTo(s, x, y, g) {
  const T = clamp(Math.abs(x - s.x) / 200, 0.26, 0.62);
  s.vx = (x - s.x) / T; s.vy = (y + 3 - s.y - 0.5 * g * T * T) / T;
}
// He has done this before. Somebody right in front of him gets it flat, like a printout; then the nearest open lens; then whoever is further off.
function tapeAim(lv, st, s) {
  const p = st.p, i = camTarget(lv, st), T = lv.toss || TOSS;
  let near = 1e9;
  for (let k = 0; k < st.ents.length; k++) { const e = st.ents[k], d = (e.x - p.x) * p.face; if (d > 2 && d < near && Math.abs(e.y - p.y) < 26) near = d; }
  if (near < 64 || (i < 0 && near < 118)) { s.vx = p.face * TOSS.vx + p.vx * 0.25; s.vy = TOSS.vy; } else if (i >= 0) tapeTo(s, lv.cams[i].x, lv.cams[i].y + 3, T.g);
}

RULES.cams = {
  build(lv, stage) {
    const C = lv.cams = (lv.cams || []).sort((a, b) => a.x - b.x), n = {};
    C.forEach((c) => {
      let k = lv.starts.length - 1;
      while (k > 0 && lv.starts[k] * TILE > c.x) k--;
      const q = (CAM_CAST[lv.chunks[k]] || [0]), i = n[k] = n[k] === undefined ? 0 : n[k] + 1, v = q[i % q.length];
      c.old = v === 'x'; c.ph = c.old ? 0.3 : v;
      c.no = C.indexOf(c) + 1;
    });
    if (!stage.vent) lv.vent = 'laser';                    // what burns in a hall like this
    // The door stands eight steps into its room, and a runner is gone before he has finished his sentence about it. So he begins right behind the last pit.
    const T = lv.thoughts, last = T[T.length - 1];
    if (last && lv.exit && T.length > 1 && lv.exit.x - last.x < 240) last.x = Math.max(T[T.length - 2].x + 24, lv.exit.x - 240);
  },
  start(lv, st) { const q = st.x; q.seen = 0; q.red = 0; q.who = -1; q.n = 0; q.top = 0; q.last = 0; q.bl = lv.cams.map(() => 0); q.paid = lv.cams.map(() => 0); },
  after(lv, st, inp, dt) {
    const q = st.x, p = st.p, C = lv.cams;
    let who = -1;
    if (q.red > 0) q.red = Math.max(0, q.red - dt);
    for (let i = 0; i < C.length; i++) {
      const c = C[i], b = q.bl[i];
      if (b > 0) {                                         // blind
        q.bl[i] = Math.max(0, b - dt);
        if (b > CAM.peel && q.bl[i] <= CAM.peel) emit(st, 'campeel', c.x, c.y, i);
        if (q.bl[i] <= 0) emit(st, 'camback', c.x, c.y, i);
        continue;
      }
      if (who >= 0 || c.old || st.done || p.x > c.x + 84 || p.x < c.x - 84 || !camSees(lv, st, c, camAngle(c, st.t))) continue;
      if (p.frenzy > 0) {                                  // nothing can touch him: the lens gives up first
        q.bl[i] = CAM.blind; emit(st, 'camzap', c.x, c.y, i);
        if (!(q.paid[i] & 1)) { q.paid[i] |= 1; addScore(st, 200, c.x, c.y - 6); }
      } else if (p.inv <= 0) who = i;
    }
    q.who = who;
    q.seen = who < 0 ? Math.max(0, q.seen - dt / CAM.empty) : q.seen + dt / CAM.fill;
    if (who >= 0) { q.last = who; q.top = Math.max(q.top, q.seen); } else if (q.seen <= 0 && q.top > 0) {
      if (q.top >= 0.5 && q.bl[q.last] <= 0 && !(q.paid[q.last] & 2) && p.dead <= 0) { q.paid[q.last] |= 2; emit(st, 'missed', p.x, p.y, q.last); addScore(st, 50, p.x, p.y - 34); }      // that was close, and it counts, once per lens
      q.top = 0;
    }
    if (q.seen >= 1) {
      q.seen = 0; q.top = 0; q.who = -1; q.red = CAM.red;
      emit(st, 'seen', p.x, p.y, who);
      hurtPlayer(lv, st, 1, C[who].x, 'cam');
    }
  },
  moved(lv, st, why) { const q = st.x; q.seen = 0; q.top = 0; q.who = -1; if (why === 'respawn') { q.red = 0; for (let i = 0; i < q.bl.length; i++) q.bl[i] = 0; } },
  shot(lv, st, s) {
    const q = st.x, C = lv.cams;
    if (!s.aim) { s.aim = 1; tapeAim(lv, st, s); }
    for (let i = 0; i < C.length; i++) {
      const c = C[i];
      if (c.old || Math.abs(s.x - c.x) > 10 || Math.abs(s.y - 6 - c.y) > 10) continue;
      q.bl[i] = CAM.blind; q.n++;
      if (q.who === i) q.who = -1;
      emit(st, 'taped', c.x, c.y, i);
      if (!(q.paid[i] & 1)) { q.paid[i] |= 1; addScore(st, 100, c.x, c.y - 6); }      // each lens pays once
      return true;
    }
    return false;
  },
};

// ---- the light --------------------------------------------------------------------------
// Each lens on the screen gets a small field of 184 x 110 light pixels (2 screen px each), filled anew every frame from
// CF_N rays: once as light that falls on things, once as haze in the air. The dither stays put while the beam turns.
const CF_W = 184, CF_H = 110, CF_N = 72, CF_HOT = 6, CF_AIR = 12, CF_LIT = 8;
const CF_FAR = CAM_END - CAM_FOC + 8, CF_NEAR = CAM_TIP - CAM_FOC;       // along the beam, from the point it opens from
const CF = { slots: [], air: null, lit: null, noise: null, n: 0 };
const CAM_CALM = ['#5a2408', '#a24a10', '#e0801e', '#ffb347', '#ffd98a', '#fff4d6'], CAM_ALARM = ['#4a0412', '#940f24', '#e0263a', '#ff5560', '#ff9a98', '#ffe6e0'];
function camRamp(list, k) { k = clamp(k, 0, 1) * (list.length - 1); const i = Math.min(list.length - 2, Math.floor(k)), a = hexRgb(list[i]), b = hexRgb(list[i + 1]); return [0, 1, 2].map((q) => lerp(a[q], b[q], k - i)); }
function camTables() {
  if (CF.air) return;
  const pack = (c, a) => ((Math.round(clamp(a, 0, 1) * 255) << 24) | (Math.round(c[2]) << 16) | (Math.round(c[1]) << 8) | Math.round(c[0])) >>> 0;
  CF.air = new Uint32Array(CF_HOT * (CF_AIR + 1)); CF.lit = new Uint32Array(CF_HOT * (CF_LIT + 1));
  for (let h = 0; h < CF_HOT; h++) {
    const q = h / (CF_HOT - 1);
    for (let l = 1; l <= CF_AIR; l++) { const k = l / CF_AIR, a = camRamp(CAM_CALM, 0.18 + k * 0.8), b = camRamp(CAM_ALARM, 0.18 + k * 0.8); CF.air[h * (CF_AIR + 1) + l] = pack([0, 1, 2].map((i) => lerp(a[i], b[i], q)), 0.1 + k * 0.8); }
    for (let l = 1; l <= CF_LIT; l++) CF.lit[h * (CF_LIT + 1) + l] = pack([255, lerp(222, 104, q), lerp(160, 96, q)], l / CF_LIT);
  }
  const N = CF.noise = new Float32Array(4096), r = rng(8), oct = (cell, amp) => {            // drifting dust and smoke, 64 x 64, without a seam
    const n = 64 / cell, v = []; for (let i = 0; i < n * n; i++) v.push(r());
    for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
      const u = x / cell, w = y / cell, x0 = Math.floor(u), y0 = Math.floor(w), a = ease(u - x0), b = ease(w - y0), at = (i, k) => v[((k + n) % n) * n + ((i + n) % n)];
      N[y * 64 + x] += amp * lerp(lerp(at(x0, y0), at(x0 + 1, y0), a), lerp(at(x0, y0 + 1), at(x0 + 1, y0 + 1), a), b);
    }
  };
  oct(16, 0.6); oct(8, 0.4);
}
function camSlot(k) {
  if (CF.slots[k]) return CF.slots[k];
  const mk = () => { const c = makeCanvas(CF_W, CF_H), g = c.getContext('2d', { willReadFrequently: true }), im = g.createImageData(CF_W, CF_H); return { c: c, g: g, im: im, px: new Uint32Array(im.data.buffer) }; };
  return CF.slots[k] = { air: mk(), lit: mk(), D: new Float32Array(CF_N), H: new Float32Array(CF_N), F: new Float32Array(CF_N), i: 0, a: 0, hot: 0, pow: 0, x: 0, y: 0, gy: 0, spots: [] };
}
// Where each ray ends: D on ground or a ledge (F = its height, 0 = in the air), H on somebody who stands in the light. All along the beam.
function camCast(lv, st, c, a, q) {
  const sx = Math.sin(a), sy = Math.cos(a), x = c.x + sx * CAM_FOC, y = c.y + sy * CAM_FOC, p = st.p;
  q.a = a; q.x = x; q.y = y; q.gy = c.y;
  for (let i = 0; i < CF_N; i++) {
    const v = ((i + 0.5) / CF_N * 2 - 1) * CAM_TAN, m = Math.sqrt(1 + v * v), dx = (sx + v * sy) / m, dy = (sy - v * sx) / m, r = camRay(lv, st, x, y, dx, dy, CF_FAR * m), yy = y + dy * r;
    q.D[i] = r / m; q.F[i] = r < CF_FAR * m && Math.abs(yy - Math.round(yy / TILE) * TILE) < 0.05 ? Math.round(yy) : 0; q.H[i] = 1e9;
    if (p.dead <= 0) camBlock(q, i, dx, dy, m, p.x - 5, p.x + 5, p.y - 25, p.y);
    for (let k = 0; k < st.ents.length; k++) { const e = st.ents[k]; if (Math.abs(e.x - c.x) < 90) camBlock(q, i, dx, dy, m, e.x - e.w / 2, e.x + e.w / 2, e.y - e.h, e.y); }
  }
  // the lit stretches of floor, [left, right, height], in units
  let n = 0;
  for (let i = 0; i < CF_N; i++) {
    if (!q.F[i] || q.H[i] < q.D[i]) continue;
    const j = i;
    while (i + 1 < CF_N && q.F[i + 1] === q.F[j] && q.H[i + 1] >= q.D[i + 1]) i++;
    const s = q.spots[n] || (q.spots[n] = [0, 0, 0, 0]), at = (k) => { const v = (k / CF_N * 2 - 1) * CAM_TAN; return x + (sx + v * sy) / (sy - v * sx) * (q.F[j] - y); };
    s[0] = at(j); s[1] = at(i + 1); s[2] = q.F[j]; s[3] = clamp((CF_FAR - (q.F[j] - y) / Math.cos(a)) / 22, 0, 1); n++;
  }
  q.spots.length = n;
}
function camBlock(q, i, dx, dy, m, x0, x1, y0, y1) {
  let a = (y0 - q.y) / dy, b = (y1 - q.y) / dy;
  if (dx) { const u = (x0 - q.x) / dx, w = (x1 - q.x) / dx; a = Math.max(a, Math.min(u, w)); b = Math.min(b, Math.max(u, w)); } else if (q.x < x0 || q.x > x1) return;
  if (a < b && a > 0) q.H[i] = Math.min(q.H[i], a / m);
}
function camPaint(q, t) {
  const A = q.air.px, L = q.lit.px, N = CF.noise, sx = Math.sin(q.a), sy = Math.cos(q.a), fx = CF_W / 2 + sx * CAM_FOC, fy = sy * CAM_FOC, tl = Math.tan(q.a - CAM_HALF), tr = Math.tan(q.a + CAM_HALF);
  const h = Math.round(q.hot * (CF_HOT - 1)), ah = h * (CF_AIR + 1), lh = h * (CF_LIT + 1), n1 = Math.floor(t * 7), n2 = Math.floor(t * 4), wx = Math.floor(q.x) & 63, pow = q.pow;
  A.fill(0); L.fill(0);
  for (let y = Math.max(0, Math.floor(fy + sy * CF_NEAR) - 4); y < CF_H; y++) {
    const deep = q.gy + y - 130, pit = deep > 0 ? Math.max(0, 1 - deep / 28) : 1;       // a pit swallows it
    const dy = y + 0.5 - fy, x0 = Math.max(0, Math.floor(fx + dy * tl) - 1), x1 = Math.min(CF_W - 1, Math.ceil(fx + dy * tr) + 1);
    for (let x = x0; x <= x1; x++) {
      const dx = x + 0.5 - fx, l = dx * sx + dy * sy;
      if (l < CF_NEAR || l > CF_FAR) continue;
      const wide = l * CAM_TAN, v = (dx * sy - dy * sx) / wide, u = v < 0 ? -v : v;
      if (u >= 1) continue;
      const i = ((v + 1) * 0.5 * CF_N) | 0, d = q.D[i], o = y * CF_W + x, th = LDITHER[(x & 3) + ((y & 3) << 2)] / 16;
      if (l > d + 3) continue;
      const edge = Math.min(1, (1 - u) * wide * 0.7), end = Math.min(1, (CF_FAR - l) / 24), dark = l > q.H[i] + 5;
      let f = edge * (0.4 + 0.6 * end) * (l > q.H[i] + 9 ? 0.1 : (dark ? 0.5 : 1)) * (l > d ? 0.8 : 1) * pit * pow * CF_LIT * 0.96, b = Math.floor(f);
      if (f - b > th) b++;
      L[o] = CF.lit[lh + Math.min(CF_LIT, b)];
      if (l > d) continue;
      const z = N[((x + wx + n1) & 63) | (((y - n2) & 63) << 6)] * 0.55 + N[((x + wx - n2) & 63) | (((y + n1 + 23) & 63) << 6)] * 0.45, near = d - l;
      f = (0.27 + 0.82 * Math.exp((CF_NEAR - l) / 18) + (near < 10 && d < CF_FAR ? (1 - near / 10) * 0.16 : 0)) * (0.5 + 0.5 * (1 - u * u)) * (0.45 + z * 1.1) * (0.74 + 0.52 * N[1088 + ((v * 19 + 40 + n2 * 0.25) & 63)]) * edge * (0.25 + 0.75 * end) * (dark ? 0.22 : 1) * pit * pow * CF_AIR; b = Math.floor(f);
      if (f - b > th) b++;
      A[o] = CF.air[ah + Math.min(CF_AIR, b)];
    }
  }
  q.air.g.putImageData(q.air.im, 0, 0); q.lit.g.putImageData(q.lit.im, 0, 0);
}

// ---- the camera, the strip, the roll ------------------------------------------------------
// The painted camera looks right. It is turned at four times its size and brought back to hard pixels in its own colours, once per step of two degrees.
const CAM_ART = 'rule_cams', CAM_TURNS = {};
function camTurn(part, n, from, step, size) {               // n pictures of a part, turned about its anchor: radians from, from + step, ...
  const key = part + n;
  if (CAM_TURNS[key]) return CAM_TURNS[key];
  const c = makeCanvas(size * n, size), g = c.getContext('2d', { willReadFrequently: true }), k = 4, big = makeCanvas(size * k, size * k), b = big.getContext('2d');
  g.imageSmoothingEnabled = true;
  for (let i = 0; i < n; i++) {
    b.setTransform(1, 0, 0, 1, 0, 0); b.clearRect(0, 0, size * k, size * k); b.imageSmoothingEnabled = false;
    b.translate(size * k / 2, size * k / 2); b.rotate(from + step * i); b.scale(k, k); drawPart(b, CAM_ART, part, 0, 0);
    g.drawImage(big, 0, 0, size * k, size * k, i * size, 0, size, size);
  }
  try {                                                     // a browser may refuse to read pixels: then the edges stay soft
    const own = makeCanvas(size, size), q = own.getContext('2d', { willReadFrequently: true }); drawPart(q, CAM_ART, part, size >> 1, size >> 1);
    const s = q.getImageData(0, 0, size, size).data, seen = {}, pal = [];
    for (let i = 0; i < s.length; i += 4) if (s[i + 3] > 200) { const v = (s[i] << 16) | (s[i + 1] << 8) | s[i + 2]; if (!seen[v]) { seen[v] = 1; pal.push([s[i], s[i + 1], s[i + 2]]); } }
    const im = g.getImageData(0, 0, size * n, size), d = im.data;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 118 || !pal.length) { d[i + 3] = 0; continue; }
      let best = pal[0], bd = 1e9;
      for (let j = 0; j < pal.length; j++) { const p = pal[j], e = (p[0] - d[i]) * (p[0] - d[i]) + (p[1] - d[i + 1]) * (p[1] - d[i + 1]) + (p[2] - d[i + 2]) * (p[2] - d[i + 2]); if (e < bd) { bd = e; best = p; } }
      d[i] = best[0]; d[i + 1] = best[1]; d[i + 2] = best[2]; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
  } catch (e) { /* soft edges */ }
  return (CAM_TURNS[key] = c);
}
const CAM_STEPS = 39, CAM_SIZE = 76;
function drawCam(g, x, y, a, taped) {                        // x, y: its hinge, in px
  const i = clamp(Math.round((CAM_ARC - a) / (CAM_ARC * 2) * (CAM_STEPS - 1)), 0, CAM_STEPS - 1);
  if (hasSheet(CAM_ART)) { g.drawImage(camTurn(taped ? 'cam_taped' : 'cam', CAM_STEPS, Math.PI / 2 - CAM_ARC, CAM_ARC * 2 / (CAM_STEPS - 1), CAM_SIZE), i * CAM_SIZE, 0, CAM_SIZE, CAM_SIZE, x - CAM_SIZE / 2, y - CAM_SIZE / 2, CAM_SIZE, CAM_SIZE); return; }
  g.save(); g.translate(x, y); g.rotate(Math.PI / 2 - a);     // no picture yet: a grey box with a glass
  R(g, 3, -8, 24, 16, '#0b0f18'); R(g, 4, -7, 22, 14, '#8b98ad'); R(g, 4, -7, 22, 3, '#d5dee9'); R(g, 26, -6, 6, 12, '#1a2230'); if (taped) R(g, 24, -8, 8, 16, '#c9d6e6');
  g.restore();
}
function camMount(g, lv, c, x, y) {                          // from the ceiling, or from whatever hangs right above it
  let top = 0;
  const tx = Math.floor(c.x / TILE);
  for (let ty = Math.floor(c.y / TILE) - 1; ty >= 0; ty--) if (tileAt(lv, tx, ty) !== T_EMPTY) { top = ty * TPX + (tileAt(lv, tx, ty) === T_ONEWAY ? 12 : TPX); break; }
  if (!hasSheet(CAM_ART)) { R(g, x - 2, top, 4, y - 8 - top, '#2a3342'); R(g, x - 9, y - 13, 18, 5, '#59667a'); return; }
  const p = Assets.meta(CAM_ART).parts.rod, im = Assets.img(CAM_ART), end = y - 13;
  if (p) for (let b = end; b > top; b -= p[3]) { const h = Math.min(p[3], b - top); g.drawImage(im, p[0], p[1] + p[3] - h, p[2], h, x - 4, b - h, p[2], h); }
}

// ---- what flies: a roll that spins and pays out its ribbon ---------------------------------
const TAPE_G = 620, TAPE_COL = ['#f2f7fc', '#b9c5d4', '#7c899c'];
function tapeLook(g, s, x, y, t) {
  const age = Math.max(0, 1.3 - s.life), n = Math.min(11, Math.floor(age / 0.016)), cy = y - 6;
  let px = x, py = cy;
  for (let i = 1; i <= n; i++) {                            // where it was a moment ago is known exactly, so the ribbon hangs on its path
    const b = i * 0.016, w = REDUCED ? 0 : Math.sin(t * 34 - i * 0.9) * 0.34 * i, nx = x - s.vx * b * S, ny = cy - s.vy * b * S + 0.5 * TAPE_G * b * b * S + w, up = Math.sin(t * 34 - i * 0.9 + 1) > 0;
    line(g, px, py + 3, nx, ny + 3, '#1d2230'); line(g, px, py + 2, nx, ny + 2, TAPE_COL[2]); line(g, px, py + 1, nx, ny + 1, up ? TAPE_COL[0] : TAPE_COL[1]); line(g, px, py, nx, ny, up ? TAPE_COL[1] : TAPE_COL[0]);
    px = nx; py = ny;
  }
  const f = mod(Math.floor(age * 30) * (s.vx < 0 ? -1 : 1), 12);
  if (hasSheet(CAM_ART)) g.drawImage(camTurn('tape_roll', 12, 0, Math.PI / 6, 28), f * 28, 0, 28, 28, x - 14, cy - 14, 28, 28);
  else { ventDisc(g, x, cy, 6, '#8b98ad'); ventDisc(g, x, cy, 5, '#c9d6e6'); ventDisc(g, x, cy, 2, '#4a2e18'); }
}
// SHOT_LOOKS is made in 14_draw_world.js, which loads after this file. So the look is entered as soon as every file has run.
Promise.resolve().then(() => { SHOT_LOOKS.tape = tapeLook; }).catch(() => {});

// ---- what a scene remembers about its cameras -----------------------------------------------
function camView(scene) {
  if (scene.CV) return scene.CV;
  const f = (v) => new Float32Array(scene.lv.cams.length).fill(v);
  return (scene.CV = { on: f(1), hot: f(0), slap: f(9), mov: f(0), lx: f(0), ly: f(1), strips: [], eye: 0, eyeA: 0, lock: -1, lockT: 0, tick: 0, still: null, stillT: 9, shot: 0 });
}
function camMix(a, b, k) { return k <= 0 ? a : (k >= 1 ? b : mixHex(a, b, Math.round(k * 5) / 5)); }
// The angle on the screen: the true one, plus a shudder when it has him or when a roll has just hit it.
function camShown(V, i, c, st, t) {
  const a = camAngle(c, st.t), k = V.slap[i];
  return REDUCED ? a : a + (st.x.who === i ? Math.sin(t * 71) * 0.014 * st.x.seen : 0) + (k < 0.6 ? Math.sin(k * 46) * 0.16 * Math.exp(-k * 8) : 0);
}
function camStrip(g, x, y, rot, o) { if (hasSheet(CAM_ART)) drawPart(g, CAM_ART, 'strip', x, y, Object.assign({ rot: rot }, o)); else { g.save(); g.translate(Math.round(x), Math.round(y)); g.rotate(rot); R(g, -11, -3, 22, 6, '#b9c5d4'); g.restore(); } }

// ---- the small eye among the counters: it opens as the meter fills ---------------------------
function camEye(g, x, y, open, hot, look, a) {
  const ga = g.globalAlpha, rim = camMix('#ffb347', '#ff3b4e', hot), low = camMix('#8a5016', '#8f1426', hot), W0 = 18, awake = open > 0.1;
  const up = (dx) => Math.round((1 - (dx / W0) * (dx / W0)) * 9 * open), dn = (dx) => Math.round((1 - (dx / W0) * (dx / W0)) * (awake ? 6 * open : 4));
  g.globalAlpha = ga * a;
  for (let dx = -W0 - 1; dx <= W0 + 1; dx++) { const q = clamp(dx, -W0, W0); R(g, x + dx, y - up(q) - 3, 1, up(q) + dn(q) + 7, '#07050e'); }
  if (awake) {
    for (let dx = -W0; dx <= W0; dx++) { const e = Math.abs(dx); R(g, x + dx, y - up(dx), 1, up(dx) + dn(dx), e > 15 ? '#5b4a63' : (e > 11 ? '#9a8c9c' : '#cfc4c0')); }
    const ix = Math.round(look * 5), r0 = 6;
    for (let dx = -r0; dx <= r0; dx++) {
      const X = clamp(ix + dx, -W0, W0), h = Math.round(Math.sqrt(r0 * r0 - dx * dx) + 0.3), t0 = Math.max(-h, -up(X)), b0 = Math.min(h, dn(X));
      if (b0 <= t0) continue;
      R(g, x + X, y + t0, 1, b0 - t0, Math.abs(dx) > 4 ? low : rim);
      const p = Math.abs(dx) < 3 ? (Math.abs(dx) === 2 ? 2 : 3) : 0, t1 = Math.max(-p, t0), b1 = Math.min(p, b0);
      if (p && b1 > t1) R(g, x + X, y + t1, 1, b1 - t1, '#0a0610');
    }
    if (up(ix + 2) > 3) R(g, x + ix + 2, y - 3, 2, 2, '#ffffff');
  }
  for (let dx = -W0; dx <= W0; dx++) {                       // the lids. Shut, there is only the lower one
    if (awake) { R(g, x + dx, y - up(dx) - 1, 1, 2, rim); R(g, x + dx, y + dn(dx), 1, 1, low); } else R(g, x + dx, y + dn(dx) - 2, 1, 2, rim);
  }
  for (let i = -2; i <= 2; i++) for (let q = 1; q < 4; q++) { const dx = i * 7 + Math.round(i * q * 0.45); R(g, x + dx, awake ? y - up(i * 7) - 1 - q : y + dn(i * 7) - 1 + q, 1, 1, rim); }
  g.globalAlpha = ga;
}
// How long the tape will hold: five small strips under the lens, one for every second. The last one gets nervous.
function camCount(g, x, y, left, t) {
  const n = Math.ceil(left - 0.001), x0 = Math.round(x) - 18, y0 = Math.round(y);
  R(g, x0 - 1, y0 - 1, 37, 6, '#07050e');
  for (let k = 0; k < 5; k++) R(g, x0 + 1 + k * 7, y0, 5, 4, k >= n ? '#2b2a38' : (n === 1 && (REDUCED || ((t * 9) | 0) % 2) ? '#ffb347' : TAPE_COL[0]));
}
function camCorners(g, x0, y0, x1, y1, n, col, a) {          // the four corners of a viewfinder, with a dark line around them
  const ga = g.globalAlpha;
  x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
  for (let k = 0; k < 2; k++) {
    g.globalAlpha = ga * a * (k ? 1 : 0.7); const c = k ? col : '#07050e', o = k ? 0 : 1;
    for (let i = 0; i < 4; i++) { const r = i & 1, b = i & 2, X = r ? x1 : x0, Y = b ? y1 : y0; R(g, (r ? X - n : X) - o, (b ? Y - 2 : Y) - o, n + o * 2, 2 + o * 2, c); R(g, (r ? X - 2 : X) - o, (b ? Y - n : Y) - o, 2 + o * 2, n + o * 2, c); }
  }
  g.globalAlpha = ga;
}
// Caught on tape: the place as it was a moment ago, dim, and him in the middle of it, bright. Grey-green, with a number and a red dot.
function camStill(scene, i) {
  if (!G.buf) return null;
  const w = 92, h = 74, st = scene.st, p = st.p, A = scene.A, c = CAM_TURNS.still || (CAM_TURNS.still = makeCanvas(w, h)), g = c.getContext('2d'), wx = Math.round(p.x * S), x = clamp(wx - scene.camX - w / 2, 0, W - w), y = clamp(Math.round(p.y * S + scene.vy - 66), 0, H - h);
  g.globalCompositeOperation = 'source-over'; g.imageSmoothingEnabled = false; g.drawImage(G.buf, x, y, w, h, 0, 0, w, h);
  g.globalAlpha = 0.42; R(g, 0, 0, w, h, '#020806'); g.globalAlpha = 1;
  const was = [A.hit, A.pose, A.poseT, A.poseF];            // as he was before it hurt
  A.hit = 9; A.pose = A.idle > 0 ? 'idle' : 'run'; A.poseT = 0; A.poseF = A.idle > 0 ? 0 : Math.floor(A.stride) % 8;
  for (let k = 0; k < 2; k++) { g.globalCompositeOperation = k ? 'lighter' : 'source-over'; g.save(); g.translate(0, Math.round(scene.vy) - y); drawHero(g, st, A, scene.camX + x, G.t); g.restore(); }
  A.hit = was[0]; A.pose = was[1]; A.poseT = was[2]; A.poseF = was[3];
  g.globalCompositeOperation = 'color'; R(g, 0, 0, w, h, '#7fae98'); g.globalCompositeOperation = 'source-over';
  g.globalAlpha = 0.24; for (let k = 0; k < h; k += 2) R(g, 0, k, w, 1, '#04100a');
  g.globalAlpha = 1; const hx = wx - scene.camX - x, hy = Math.round(p.y * S + scene.vy) - y; camCorners(g, hx - 20, hy - 61, hx + 20, hy + 4, 6, '#eafff2', 0.95);
  txt(g, 'CAM', 4, 4, 'ui', '#eafff2', { shadow: '#04100a' }); txt(g, String(scene.lv.cams[i].no), 4, 17, 'ui', '#eafff2', { shadow: '#04100a' });
  return c;
}

RULES.cams.view = {
  assets: [CAM_ART],
  build(scene) {
    camTables(); camView(scene);
    if (hasSheet(CAM_ART)) { drawCam(WORLD_G || G.ctx, -200, -200, 0, true); drawCam(WORLD_G || G.ctx, -200, -200, 0, false); camTurn('tape_roll', 12, 0, Math.PI / 6, 28); }      // turned now, so the first throw does not stutter
  },
  update(scene, dt) {
    const V = camView(scene), lv = scene.lv, st = scene.st, q = st.x, p = st.p, C = lv.cams;
    let loud = 0, pan = 0, fast = 0, near = false;
    for (let i = 0; i < C.length; i++) {
      const c = C[i], d = Math.abs(c.x - p.x), hot = q.red > 0 ? 1 : (q.who === i ? 0.2 + 0.8 * q.seen : 0), a = camAngle(c, st.t), w = Math.abs(camAngle(c, st.t + 0.02) - a) * 50;
      V.slap[i] += dt;
      V.on[i] += clamp((c.old || q.bl[i] > 0 ? 0 : 1) - V.on[i], -dt * 11, dt * 3.4);
      V.hot[i] += clamp(hot - V.hot[i], -dt * 3, dt * 16);
      if (d > 190) continue;
      if (!c.old) near = true;
      let lx = Math.sin(a), ly = Math.cos(a);                // the lens looks where the light goes, until it has him: then it looks at him
      if (q.who === i || q.red > 0) { const ex = p.x - c.x, ey = p.y - 14 - c.y, r = Math.max(1, Math.hypot(ex, ey)); lx = ex / r; ly = ey / r; }
      const k = Math.min(1, dt * 14); V.lx[i] += (lx - V.lx[i]) * k; V.ly[i] += (ly - V.ly[i]) * k;
      const go = w > 0.08 ? 1 : 0, l = (1 - d / 200) * (c.old ? 0.5 : 1);
      if (go && l > loud) { loud = l; pan = clamp((c.x - p.x) / 150, -0.8, 0.8); fast = w; }
      if (go && !V.mov[i] && !camLoops()) descSfx(['servo_cam', 'servo'], { vol: 0.75 * l, pan: clamp((c.x - p.x) / 150, -0.8, 0.8) });
      V.mov[i] = go;
    }
    if (loud > 0 && camLoops() && p.dead <= 0) sfx('servo_cam', { vol: 0.8 * loud, rate: 0.86 + fast * 0.16, pan: pan });
    if (q.who >= 0 && q.seen > 0.6) kick(1, 0.06);
    if (q.who >= 0 && (V.tick -= dt) <= 0) { V.tick = lerp(0.085, 0.034, q.seen); sfx('geiger', { vol: 0.7 + q.seen, rate: 0.9 + q.seen * 0.7 }); }
    V.eye += (Math.max(q.red > 0 ? 1 : 0, q.seen) - V.eye) * Math.min(1, dt * (q.red > 0 || q.who >= 0 ? 26 : 9));
    V.eyeA = clamp(V.eyeA + (near && !st.done ? dt * 4 : -dt * 2.5), 0, 1);
    const lock = p.dead > 0 || st.done ? -1 : camTarget(lv, st);
    if (lock !== V.lock) { V.lock = lock; V.lockT = 0; } else V.lockT += dt;
    V.stillT += dt;
    let n = 0;
    for (let i = 0; i < V.strips.length; i++) {              // strips that let go: they flutter down and lie there for a while
      const s = V.strips[i];
      s.t += dt;
      if (!s.rest) { s.vy = Math.min(s.vy + 420 * dt, 96); s.x += (s.vx + Math.sin(s.t * 8 + s.p) * 34) * dt; s.y += s.vy * dt; s.r += Math.cos(s.t * 8 + s.p) * 5 * dt; const gy = groundBelow(lv, s.x / S, s.y / S - 2); if (gy >= 0 && s.y > gy - 3) { s.rest = true; s.y = gy - 2; s.r = 0; s.t = 0; } }
      if (s.y < H + 20 && !(s.rest && s.t > 4)) V.strips[n++] = s;
    }
    V.strips.length = n;
  },
  on(scene, e) {
    const V = camView(scene), k = e[0], i = e[3], x = e[1] * S, y = e[2] * S, pan = clamp((x - scene.camX - W / 2) / 300, -0.7, 0.7);
    const c = scene.lv.cams[i], a = c ? camAngle(c, scene.st.t) : 0, lx = x + Math.sin(a) * 30, ly = y + Math.cos(a) * 30;          // the glass
    if (k === 'taped') {
      V.slap[i] = 0; descSfx(['tape', 'stamp'], { pan: pan }); hitStop(0.05); kick(2, 0.12);
      fx('ring', lx, ly, { r: 30, col: '#dfe8f2' }); fx('paper', lx, ly, { n: 6, col: TAPE_COL, pow: 0.9 }); fx('star', lx, ly, { n: 6, col: ['#ffffff', '#ffd98a'], pow: 1.1 }); return true;
    }
    if (k === 'campeel') { descSfx(['peel', 'page'], { vol: 0.9, pan: pan }); return true; }
    if (k === 'camback') {
      V.strips.push({ x: lx, y: ly + 12, vx: 8, vy: 10, r: 1.4, p: i * 2, t: 0, rest: false });
      descSfx(['lamp', 'lockA'], { vol: 0.5, pan: pan }); return true;
    }
    if (k === 'camzap') { V.slap[i] = 0; descSfx(['zap', 'vent_arc'], { pan: pan }); fx('spark', lx, ly, { n: 16, pow: 1.3 }); fx('shard', lx, ly, { n: 8, col: ['#ffd98a', '#ffffff', '#8b98ad'] }); fx('ring', lx, ly, { r: 40, col: '#ff8b96' }); kick(3, 0.15); return true; }
    if (k === 'missed') { descSfx(['combo'], { vol: 0.7, rate: 0.9 }); Pops.pop(x, y - 66, 'MISSED ME.', '#ffd98a', 1); return true; }
    if (k === 'seen') {
      descSfx(['seen', 'alarm'], { vol: 1 }); V.still = camStill(scene, i); V.stillT = 0; V.shot = i; V.eye = 1;
      Post.glitch(0.6, 0.3); scene.shout('SEEN.', RED, 0.9); return true;
    }
    return false;
  },
  tiles(g, lv, st, cam, t, scene) {
    const V = camView(scene), q = st.x;
    for (let i = 0; i < lv.cams.length; i++) {
      const c = lv.cams[i], x = Math.round(c.x * S - cam), y = c.y * S, b = q.bl[i];
      if (!onScreen(x, 60)) continue;
      const a = camShown(V, i, c, st, t), sx = Math.sin(a), sy = Math.cos(a), peel = b > 0 && b <= CAM.peel ? 1 - b / CAM.peel : 0;
      if (scene.V.T.camPost) scene.V.T.camPost(g, lv, c, x, y, t); else camMount(g, lv, c, x, y);          // under the open sky a place brings its own poles
      drawCam(g, x, y, a, c.old || b > CAM.peel);
      if (hasSheet(CAM_ART)) drawPart(g, CAM_ART, 'mount', x, y);
      const ex = x + sx * 30, ey = y + sy * 30;
      if (peel) {                                            // one end has let go: it sags, flutters, hangs by a thread
        const w = REDUCED ? 0 : Math.sin(t * 26 + i) * 0.16 * (0.3 + peel), r = lerp(-a, 1.45, ease(peel * 1.15)) + w, kx = ex - sy * 8, ky = ey + sx * 8;
        camStrip(g, kx + Math.cos(r) * 10, ky + Math.sin(r) * 10, r);
      } else if (b > CAM.peel && b < 2.7) {                  // before that, a corner lifts
        const k = 1 - (b - CAM.peel) / 1.7, r = -a + 0.15 + k * 0.8 + (REDUCED ? 0 : Math.sin(t * 19 + i) * 0.12 * k); camStrip(g, ex + sy * 6 + Math.cos(r) * 4, ey - sx * 6 + Math.sin(r) * 4, r, { sx: 0.5 });
      } else if (c.old) { const r = 1.25 + (REDUCED ? 0 : Math.sin(t * 1.7) * 0.12 + Math.sin(t * 4.1) * 0.05); camStrip(g, ex - sy * 7 + Math.cos(r) * 8, ey + sx * 7 + Math.sin(r) * 8, r, { sx: 0.8 }); }
      if (V.slap[i] < 0.09) camStrip(g, ex, ey, -a, { flash: true, sx: 1.5 - V.slap[i] * 4, sy: 1.6 });
    }
    for (let i = 0; i < V.strips.length; i++) { const s = V.strips[i]; g.globalAlpha = s.rest ? clamp((4 - s.t) * 2, 0, 1) : 1; camStrip(g, s.x - cam, s.y, s.r, { sy: s.rest ? 0.5 : 1 }); }
    g.globalAlpha = 1;
  },
  light(g, lv, st, cam, t, scene) {
    const V = camView(scene), q = st.x;
    camTables(); CF.n = 0;
    for (let i = 0; i < lv.cams.length; i++) {
      const c = lv.cams[i], x = c.x * S - cam, b = q.bl[i], peel = b > 0 && b <= CAM.peel ? 1 - b / CAM.peel : 0;
      if (!onScreen(x, 190)) continue;
      Light.point(x, c.y * S + 14, 74, '#e4ecff', 0.42);     // it wants to be seen, too
      const pow = Math.max(V.on[i] * (V.on[i] < 1 && !REDUCED ? 0.45 + 0.55 * hash01(Math.floor(t * 34) + i) : 1), REDUCED ? peel * 0.3 : peel * peel * 0.5 * hash01(Math.floor(t * 24) + i * 7));
      if (pow < 0.03 || CF.n > 4) continue;
      const s = camSlot(CF.n++), hot = V.hot[i];
      s.i = i; s.hot = hot; s.pow = pow * (REDUCED ? 1 : 1 - (0.03 + 0.3 * hot * (q.red > 0 ? 1 : q.seen)) * hash01(Math.floor(t * 30) + i * 13));
      camCast(lv, st, c, camShown(V, i, c, st, t), s); camPaint(s, t);
      g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.drawImage(s.lit.c, Math.round(x / 2) - CF_W / 2, Math.round(c.y)); g.globalCompositeOperation = 'lighter';
      const col = camMix('#ffc878', '#ff5560', hot);
      for (let k = 0; k < s.spots.length; k++) { const p = s.spots[k]; Light.point((p[0] + p[1]) / 2 * S - cam, p[2] * S - 6, 60 + (p[1] - p[0]) * 0.8, col, 0.42 * s.pow * p[3]); }
    }
  },
  glow(g, lv, st, cam, t, scene) {
    const V = camView(scene), q = st.x, p = st.p;
    for (let n = 0; n < CF.n; n++) {
      const s = CF.slots[n], c = lv.cams[s.i], x = Math.round(c.x * S - cam), y = c.y * S, hot = s.hot, sx = Math.sin(s.a), sy = Math.cos(s.a), c0 = camMix('#ff9a2e', '#ff2f45', hot), c1 = camMix('#ffd98a', '#ff9a98', hot);
      g.globalCompositeOperation = 'lighter'; g.globalAlpha = 1; g.drawImage(s.air.c, x - CF_W, y, CF_W * 2, CF_H * 2);
      for (let k = 0; k < s.spots.length; k++) {             // where it meets the floor
        const u = s.spots[k], x0 = Math.round(u[0] * S - cam), w = Math.round((u[1] - u[0]) * S), fy = u[2] * S, a = s.pow * u[3];
        if (w < 3) continue;
        g.globalAlpha = 0.5 * a; g.drawImage(lightSprite(34, c0), x0 - 16, fy - 11, w + 32, 24);
        g.globalAlpha = 0.75 * a; R(g, x0 + 1, fy - 1, w - 2, 2, c0); g.globalAlpha = 0.8 * a; R(g, x0 + Math.round(w * 0.16), fy - 1, Math.round(w * 0.68), 1, c1); g.globalAlpha = 0.9 * a; R(g, x0 + Math.round(w * 0.32), fy, Math.round(w * 0.36), 1, '#fff6e0');
      }
      for (let k = 0; k < 40; k++) {                         // dust: it is always there, only the light shows it
        const h = hash01(k * 7 + c.no * 131), h2 = hash01(k * 5 + c.no * 77 + 9), mx = mod(h * 190 + (REDUCED ? 0 : t * (2 + h2 * 5)), 190) - 95, my = 14 + mod(h2 * 84 + (REDUCED ? 0 : t * (1 + h * 4)), 84);
        const dx = mx - sx * CAM_FOC, dy = my - sy * CAM_FOC, l = dx * sx + dy * sy, v = (dx * sy - dy * sx) / (l * CAM_TAN);
        if (l < CF_NEAR || v <= -0.94 || v >= 0.94) continue;
        const j = ((v + 1) * 0.5 * CF_N) | 0;
        if (l > s.D[j] || l > s.H[j]) continue;
        g.globalAlpha = s.pow * (0.4 + 0.6 * Math.abs(Math.sin(t * (0.8 + h * 1.6) + k * 2))) * (1.05 - l / 150); R(g, Math.round(x + mx * S), Math.round(y + my * S), h > 0.7 ? 2 : 1, h > 0.7 ? 2 : 1, c1);
      }
      g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
      const gx = x + sx * 30, gy = y + sy * 30, big = 1 + 0.5 * hot;
      glow(g, gx, gy, 26 * big, c0, 0.55 * s.pow); glow(g, gx, gy, 12 * big, c1, 0.8 * s.pow);
      if (s.pow > 0.3) { ventDisc(g, gx, gy, 3, camMix('#ffe9b8', '#ffc9c4', hot)); R(g, Math.round(gx + V.lx[s.i] * 2), Math.round(gy + V.ly[s.i] * 2), 2, 2, camMix('#3a1c08', '#4a0412', hot)); }
    }
    for (let i = 0; i < lv.cams.length; i++) {               // the little light that says: recording
      const c = lv.cams[i], x = Math.round(c.x * S - cam);
      if (!onScreen(x, 30)) continue;
      const a = camShown(V, i, c, st, t), sx = Math.sin(a), sy = Math.cos(a), lx = x + sx * 10 + sy * 3, ly = c.y * S + sy * 10 - sx * 3, dark = c.old || q.bl[i] > 0;
      if (dark ? mod(t, 1.6) < 0.12 : (q.who === i || q.red > 0 ? ((t * 14) | 0) % 2 : mod(t + i * 0.4, 1.3) < 0.8)) { R(g, Math.round(lx), Math.round(ly), 2, 2, dark ? '#7d1424' : '#ff5a68'); if (!dark) glow(g, lx + 1, ly + 1, 8, '#ff3b4e', 0.6); }
      if (q.bl[i] > 0 && st.p.dead <= 0) camCount(g, x, c.y * S + 56, q.bl[i], t);
      if (c.old || q.bl[i] > CAM.peel) glow(g, x + sx * 32, c.y * S + sy * 32, 12, '#ff9a2e', (c.old ? 0.3 : 0.2) + 0.08 * Math.sin(t * 3.1 + i));        // it is still burning in there
    }
    if (V.stillT < 0.14 && !REDUCED) {                        // it takes his picture, with a flash
      const c = lv.cams[V.shot], a = camAngle(c, st.t), x = Math.round(c.x * S - cam + Math.sin(a) * 31), y = Math.round(c.y * S + Math.cos(a) * 31), k = 1 - V.stillT / 0.14, l = Math.round(34 * k);
      glow(g, x, y, 20 + 34 * k, '#ffffff', 0.8 * k); R(g, x - l, y - 1, l * 2, 2, '#ffffff'); R(g, x - 1, y - l, 2, l * 2, '#ffffff'); R(g, x - (l >> 1), y - 2, l, 4, '#ffffff'); R(g, x - 2, y - (l >> 1), 4, l, '#ffffff');
    }
    if (V.lock >= 0 && q.bl[V.lock] <= 0 && q.red <= 0) {                  // in reach: a throw from here will find it
      const c = lv.cams[V.lock], a = camAngle(c, st.t), x = c.x * S - cam + Math.sin(a) * 16, y = c.y * S + Math.cos(a) * 16, k = Math.min(1, V.lockT * 7), m = 26 + (1 - ease(k)) * 16 + (REDUCED ? 0 : Math.sin(t * 5));
      camCorners(g, x - m, y - m, x + m, y + m, 6, PAPER, 0.75 * k);
      if (!q.n && V.lockT > 0.3 && lv.cams[V.lock].no < 4) keycap(g, 'B', Math.round(x + m + 24 > W ? x - m - 22 : x + m + 6), Math.round(y) - 8 + (REDUCED ? 0 : Math.round(Math.sin(t * 5) * 1.5)));
    }
    const e = Math.max(q.seen, q.red > 0.7 ? 1 : 0);
    if (e > 0.02 && p.dead <= 0) {                           // and what it looks like from up there
      const x = p.x * S - cam, y = p.y * S, m = lerp(26, 3, ease(e)), blink = q.red > 0 && ((t * 16) | 0) % 2;
      camCorners(g, x - 16 - m, y - 58 - m, x + 16 + m, y + 3 + m * 0.4, 9, blink ? '#ffffff' : camMix('#ffb347', '#ff3b4e', e), clamp(e * 5, 0, 1));
    }
  },
  hud(g, lv, st, camX, t, scene) {
    const V = camView(scene), q = st.x, edge = st.p.dead > 0 ? 0 : Math.max(q.seen * q.seen * 0.6, q.red * 0.3);
    if (edge > 0.02) {                                       // the edges of the picture close in on him
      const c = shade('camEdge', 84, H, '#ff2436', (u) => 0.8 * Math.pow(1 - u, 1.7));
      g.globalAlpha = Math.min(0.6, edge); g.drawImage(c, 0, 0); g.save(); g.translate(W, 0); g.scale(-1, 1); g.drawImage(c, 0, 0); g.restore(); g.globalAlpha = 1;
    }
    if (V.eyeA > 0) {
      const hot = q.red > 0 ? 1 : clamp(q.seen * 1.2, 0, 1), j = REDUCED || V.eye < 0.5 ? 0 : (((t * 30) | 0) % 2 ? 1 : 0);
      let look = 0; if (q.who >= 0) look = clamp((lv.cams[q.who].x - st.p.x) / 40, -1, 1); else look = Math.sin(t * 0.9) * 0.6;
      camEye(g, W / 2 + j, 34, clamp(V.eye, 0, 1), hot, look, V.eyeA * (V.eye > 0.04 || q.red > 0 ? 1 : 0.55));
    }
    if (V.still && V.stillT < 2 && !(scene.cap && scene.cap.top)) {
      const k = V.stillT, x = Math.round(8 - 108 * (1 - ease(k / 0.14)) - 108 * ease((k - 1.8) / 0.18)), y = 48, w = V.still.width, h = V.still.height;
      R(g, x - 1, y + 2, w + 4, h + 3, '#05040b'); R(g, x - 2, y - 2, w + 4, h + 4, '#0d1712'); R(g, x - 1, y - 1, w + 2, h + 2, '#8fb8a4'); g.drawImage(V.still, x, y);
      if (k < 0.1) { g.globalAlpha = 1 - k * 9; R(g, x, y, w, h, '#ffffff'); g.globalAlpha = 1; }
      if (((t * 5) | 0) % 2) R(g, x + w - 10, y + 5, 5, 5, '#ff3b4e');
    }
  },
};
function camLoops() { const c = SFX.clips && SFX.clips.servo_cam; return !!(c && c.loop); }
