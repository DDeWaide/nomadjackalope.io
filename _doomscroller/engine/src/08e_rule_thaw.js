// ---------------------------------------------------------------------------
// Rule 'thaw' (episode 007, Aisle Nine). Somebody turned the shop's cold off. Meltwater stands on the floor with a live
// cable in it. A thermostat he touches, or hits with a printout, freezes its zone: a wave of frost, six seconds of ice,
// then cracks, drips and water again. The chunks are in 06c_chunks_market.js.
// ---------------------------------------------------------------------------
const THAW_HOLD = 6, THAW_LAST = 1.5;                     // seconds the ice holds; how long before the end it begins to go
const THAW_GRIP = 430;                                    // how hard his slippers brake on ice (on a floor: 1100)
const THAW_RUN = 575;                                     // how fast the frost runs, units a second

CHUNK_MARKS.T = (lv, px, py) => { (lv.thermo || (lv.thermo = [])).push({ x: px + 8, y: py + TILE }); };
CHUNK_MARKS.w = (lv, px, py, gx, y) => { lv.tiles[y * lv.w + gx] = T_PUDDLE; };
CHUNK_MARKS.u = (lv, px, py, gx, y) => { lv.tiles[y * lv.w + gx] = T_ICE; };

// The water between two thermostats of a chunk is one zone, and both of them freeze it. So a thermostat in the middle of
// a run answers for the water behind him and the water ahead.
function thawZones(lv) {
  const T = lv.thermo || (lv.thermo = []), water = (a, b) => { for (let i = 0; i < lv.h; i++) for (let x = a; x < b; x++) { const t = lv.tiles[i * lv.w + x]; if (t === T_PUDDLE || t === T_ICE) return true; } return false; };
  lv.zone = new Int16Array(lv.w).fill(-1); lv.zones = [];
  T.sort((a, b) => a.x - b.x);
  T.forEach((q) => {
    q.zs = []; q.c = lv.starts.length - 1;
    while (q.c > 0 && lv.starts[q.c] * TILE > q.x) q.c--;
    const tx = Math.floor(q.x / TILE);
    let ty = Math.floor(q.y / TILE);
    while (ty < lv.h && !solidT(lv.tiles[ty * lv.w + tx]) && lv.tiles[ty * lv.w + tx] !== T_ONEWAY) ty++;
    q.floor = ty * TILE; q.top = q.y - 24;                  // the box and its post: nobody jumps over it by accident
  });
  lv.starts.forEach((a, c) => {
    const L = T.filter((q) => q.c === c), b = c + 1 < lv.starts.length ? lv.starts[c + 1] : lv.w, n = Math.max(1, L.length - 1);
    if (!L.length) return;
    for (let i = 0; i < n; i++) {
      const x0 = i ? Math.floor(L[i].x / TILE) : a, x1 = i === n - 1 ? b : Math.floor(L[i + 1].x / TILE);
      if (!water(x0, x1)) continue;
      const z = lv.zones.length;
      lv.zones.push({ x0: x0, x1: x1, c: c }); lv.zone.fill(z, x0, x1);
      L[i].zs.push(z); if (L[i + 1]) L[i + 1].zs.push(z);
    }
  });
}
// Thermostat k goes off. Water starts a new wave from here; ice that still holds only gets its six seconds back.
function thawHit(lv, st, k, fresh) {
  const X = st.x, T = lv.thermo[k];
  let wet = 0;
  for (let i = 0; i < T.zs.length; i++) {
    const z = T.zs[i];
    if (X.fr[z] <= 0) { X.ft[z] = 0; X.fx[z] = T.x; wet++; }
    X.fr[z] = THAW_HOLD;
    if (fresh) { X.rt[z] = 0; X.rx[z] = T.x; }
  }
  if (fresh) { X.tk[k] = 0; emit(st, 'freeze', T.x, T.y - 12, st.sim ? null : { k: k, wet: wet }); }
}
function thawUnder(lv, x, y) { const t = tileAt(lv, Math.floor(x / TILE), Math.floor((y + 2) / TILE)); return t === T_PUDDLE || t === T_ICE ? t : 0; }

RULES.thaw = {
  build: thawZones,
  // Per zone: fr seconds the ice still holds (below zero: how long it has been water again), ft and fx when and where its wave
  // began, rt and rx the same for the last top-up. Per thermostat: tt he is touching it, tk seconds since it went off.
  start(lv, st) {
    const X = st.x, nz = lv.zones.length, nt = lv.thermo.length, f = (n, v) => { const a = []; for (let i = 0; i < n; i++) a.push(v); return a; };
    X.fr = f(nz, -9); X.ft = f(nz, 9); X.fx = f(nz, 0); X.rt = f(nz, 9); X.rx = f(nz, 0); X.tt = f(nt, 0); X.tk = f(nt, 9); X.vx = 0;
  },
  before(lv, st, inp, dt) {
    const X = st.x;
    X.vx = st.p.vx;
    for (let z = 0; z < X.fr.length; z++) {
      const was = X.fr[z], now = X.fr[z] = Math.max(-9, was - dt);
      if (X.ft[z] < 9) X.ft[z] += dt;
      if (X.rt[z] < 9) X.rt[z] += dt;
      if (was > THAW_LAST && now <= THAW_LAST) emit(st, 'crack', lv.zones[z].x0 * TILE, 128, z);
      else if (was > 0 && now <= 0) emit(st, 'melt', lv.zones[z].x0 * TILE, 128, z);
    }
    for (let k = 0; k < X.tk.length; k++) if (X.tk[k] < 9) X.tk[k] += dt;
  },
  after(lv, st, inp, dt) {
    const X = st.x, p = st.p;
    for (let k = 0; k < lv.thermo.length; k++) {
      const T = lv.thermo[k], on = p.dead <= 0 && Math.abs(p.x - T.x) < 9 + PW / 2 && p.y > T.top && p.y - PH < T.floor;
      if (on) thawHit(lv, st, k, !X.tt[k]);                  // as long as he touches it, the clock stands at six
      X.tt[k] = on ? 1 : 0;
    }
    // Whoever still stands in the water when it freezes is lifted out: the ice comes up under his slippers as the frost gets to him.
    const wx = Math.floor(p.x / TILE), wy = Math.floor((p.y - 0.02) / TILE), wz = lv.zone[wx];
    if (p.dead <= 0 && p.vy >= 0 && tileAt(lv, wx, wy) === T_PUDDLE && iceHolds(lv, st, wx) && X.ft[wz] * THAW_RUN >= Math.abs(p.x - X.fx[wz])) { p.y = Math.max(wy * TILE, p.y - 170 * dt); p.vy = 0; p.ground = true; }
    // ice is slippery: he slides a little when he lets go
    if (p.ground && p.dead <= 0 && p.stun <= 0 && !st.done && !!inp.l === !!inp.r && p.vx && thawUnder(lv, p.x, p.y)) {
      const v = Math.abs(X.vx) - THAW_GRIP * dt;
      p.vx = v > 0 ? Math.sign(X.vx) * Math.min(v, PHYS.run * 1.3) : 0;
    }
    for (let i = 0; i < st.ents.length; i++) {
      const e = st.ents[i];
      if (e.kind !== 'marmot' || Math.abs(e.x - p.x) > 220) continue;
      const tx = Math.floor(e.x / TILE), t = thawUnder(lv, e.x, e.y);
      if (t && iceHolds(lv, st, tx)) {                       // and carts run away on it
        const fx = e.x + e.dir * 10, fy = Math.floor((e.y + 2) / TILE);
        if (!solidT(tileAt(lv, Math.floor(fx / TILE), fy - 1)) && standable(lv, st, Math.floor(fx / TILE), fy)) e.x += e.dir * 26 * dt;
      } else if (t === T_ICE || e.fall) {                    // the bridge is gone: so is whoever was on it
        e.fall = (e.fall || 0) + 900 * dt; e.y += e.fall * dt;
        if (e.y > lv.h * TILE + 24) e.gone = true;
      }
    }
  },
  // After a fall he gets up at the thermostat before the gap, and it goes off as he does.
  moved(lv, st, why) {
    const X = st.x, p = st.p;
    for (let k = 0; k < X.tt.length; k++) X.tt[k] = 0;
    if (why !== 'fall') return;
    let best = null, d = 1e9, c = lv.starts.length - 1;
    while (c > 0 && lv.starts[c] * TILE > p.x) c--;
    lv.thermo.forEach((T) => { const q = Math.abs(T.x - p.x) + (T.x > p.x ? 48 : 0); if (T.c === c && T.floor === p.y && q < d) { d = q; best = T; } });
    if (best && d < 240) { p.x = p.safeX = best.x; }
  },
  shot(lv, st, s) {
    for (let k = 0; k < lv.thermo.length; k++) {
      const T = lv.thermo[k];
      if (Math.abs(s.x - T.x) < 12 && s.y > T.top && s.y - 6 < T.y + 2) { thawHit(lv, st, k, true); return true; }
    }
    return false;
  },
};

// ---- the look: pictures made once -------------------------------------------------------------------------------------
const THAW_V = THAW_RUN * S, THAW_GROW = 84;              // the same in px a second, and over how many px behind its front the ice swells up
const THAW_PAD = 14, THAW_TOP = 10;                       // a piece of ice may reach that far over its ends and above its surface
const THAW_PIPE = 40, THAW_FALL = 226;                    // where a burst pipe hangs, and how far its water falls
const THAW_ICE = ['#0c2238', '#113654', '#1b557b', '#2f7fa8', '#58aecf', '#8fd5e9', '#c9f1f9', '#ffffff'];
const THAW_WET = ['#04090f', '#07141d', '#0a222e', '#113746', '#1b5564', '#357f8a', '#7cc4c8', '#dffcf8'];
let THAW_TEX = null;
// tone(x, y) picks a colour of the ramp, dithered between two steps; below zero there is nothing. alpha(x, y) is optional.
function thawPix(w, h, ramp, tone, alpha) {
  const c = makeCanvas(w, h), g = c.getContext('2d'), im = g.createImageData(w, h), d = im.data, C = ramp.map(hexRgb), n = C.length - 1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const v = tone(x, y);
    if (v < 0) continue;
    const q = Math.min(n, v), b = Math.floor(q), k = Math.min(n, b + ((q - b) * 16 > LDITHER[(x & 3) + ((y & 3) << 2)] ? 1 : 0)), i = (y * w + x) * 4;
    d[i] = C[k][0]; d[i + 1] = C[k][1]; d[i + 2] = C[k][2]; d[i + 3] = alpha ? alpha(x, y) : 255;
  }
  g.putImageData(im, 0, 0);
  return c;
}
function thawNoise(u, v, per) {                            // smooth, and the same again after `per` cells along u
  const x = Math.floor(u), y = Math.floor(v), a = u - x, b = v - y, p = a * a * (3 - 2 * a), q = b * b * (3 - 2 * b), h = (i, j) => (hash2(mod(i, per), j) & 1023) / 1023;
  return lerp(lerp(h(x, y), h(x + 1, y), p), lerp(h(x, y + 1), h(x + 1, y + 1), p), q);
}
// Which of n cells across 256 px a pixel is in: its number, the place inside it, and how far the next cell is.
const THAW_CELL = { id: 0, x: 0, y: 0, seam: 0 };
function thawCell(x, y, n, ch, flat, seed) {
  const cw = 256 / n, gx = Math.floor(x / cw), gy = Math.floor(y / ch), o = THAW_CELL;
  let a = 1e9, b = 1e9;
  for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) {
    const q = hash2(mod(gx + i, n) + 31, gy + j + seed), dx = x + 0.5 - (gx + i + 0.12 + 0.76 * (q & 255) / 255) * cw, dy = (y + 0.5 - (gy + j + 0.12 + 0.76 * ((q >> 8) & 255) / 255) * ch) * flat, m = dx * dx + dy * dy;
    if (m < a) { b = a; a = m; o.id = q; o.x = dx; o.y = dy; } else if (m < b) b = m;
  }
  o.seam = Math.sqrt(b) - Math.sqrt(a);
  return o;
}
// The inside of ice, h px thick: crystals side by side, each leaning its own way, seams that catch the light, long
// slanting gleams, air bubbles. Light falls in from above and is gone at the bottom.
function thawBlock(h) {
  return thawPix(256, h, THAW_ICE, (x, y) => {
    const v = y / h, c = thawCell(x, y, 13, 12, 1.25, h * 9), turn = ((c.id >> 16) & 255) / 40.6, gleam = thawNoise((x + y * 0.62) / 8, 3, 32);
    let k = 4.9 - 4.3 * Math.pow(v, 0.75) + (((c.id >> 4) & 15) / 15 - 0.5) * 1.1 + (c.x * Math.cos(turn) + c.y * Math.sin(turn)) * 0.075;
    if (c.seam < 1.1) k += 1.1 * (1 - v * 0.7);
    if (gleam > 0.68) k += 1.5 * (1 - v * 0.8);
    if (thawNoise(x / 16, y / 9 + 40, 16) > 0.62 && (hash2(x, y + 900) & 31) === 0) k += 2.4;                            // bubbles
    return clamp(k, 0.4, 7);
  }, (x, y) => 255 - Math.round(70 * clamp((y - 9) / (h - 9), 0, 1)));
}
function thawTex() {
  if (THAW_TEX) return THAW_TEX;
  const X = THAW_TEX = { deep: thawBlock(32), thin: thawBlock(22), cracks: [] };
  X.wet = thawPix(256, 32, THAW_WET, (x, y) => 4.1 - 3.6 * Math.pow(y / 32, 0.6) + (thawNoise(x / 32, y / 6, 8) - 0.5) * 0.9);
  // light that the surface throws on the bottom: a web of thin lines
  X.web = thawPix(256, 26, ['#2f7f8c', '#6fd0d2', '#c8fff6'], (x, y) => { const c = thawCell(x + Math.sin(y * 0.6) * 1.5, y, 11, 8, 2.4, 77).seam; return c < 1.9 ? 2.2 - c * 1.2 : -1; });
  // the surface, eight frames that loop: a dim line at the back, a bright broken one in front
  const n = 8, s = X.surf = makeCanvas(256, 9 * n), g = s.getContext('2d');
  for (let f = 0; f < n; f++) for (let x = 0; x < 256; x++) {
    const p = f / n * 6.2832, u = x / 256 * 6.2832, w = Math.sin(u * 6 + p) + Math.sin(u * 9 - p + 1) * 0.8, y = f * 9 + 3 + Math.round(w * 0.55), hi = Math.sin(u * 5 + p) + Math.sin(u * 13 - p * 2 + 2) * 0.8;
    R(g, x, f * 9 + 1, 1, 1, hi > 0.4 ? '#2f7f8c' : '#1b5564');
    R(g, x, y, 1, 1, hi > 1.05 ? '#f2fffd' : (hi > 0.1 ? '#8fe0df' : '#3f939c')); R(g, x, y + 1, 1, 1, hi > 1.05 ? '#8fe0df' : '#1d5a68'); if (hi > 0.6) R(g, x, y + 2, 1, 1, '#1b5564');
  }
  for (let k = 0; k < 3; k++) {                              // cracks in three stages: each has the older ones, grown longer, and more
    const c = makeCanvas(256, 32), q = c.getContext('2d'), r = rng(5);
    for (let i = 0; i < 7 + k * 6; i++) {
      let x = (i * 97 + r() * 40) % 256, y = 0; const d = r() < 0.5 ? -1 : 1, m = 3 + Math.floor(r() * 3) + (i < 7 ? k : 0);
      for (let j = 0; j < m; j++) {
        const nx = x + d * (1 + r() * 7) * (r() < 0.2 ? -1 : 1), ny = y + 2 + r() * 7;
        for (let o = -256; o < 257; o += 256) { q.globalAlpha = 0.85; line(q, x + 1 + o, y, nx + 1 + o, ny, '#eafcff'); q.globalAlpha = 1; line(q, x + o, y, nx + o, ny, '#0a2740'); if (j === 1) line(q, x + o, y, x - d * (3 + (i % 5)) + o, y + 5 + (i % 4), '#113f60'); }
        x = nx; y = ny;
      }
      for (let o = -256; o < 257; o += 256) R(q, Math.round((i * 97) % 256) + o, 0, 3, 1, '#0a2740');
    }
    X.cracks.push(c);
  }
  X.lens = thawPix(150, 110, THAW_ICE, (x, y) => {           // frost in a corner of the picture tube, feathering inwards
    const d = Math.hypot(x / 150, y / 110) + (thawNoise(x / 9 + y / 14, y / 7, 1e6) - 0.5) * 0.36 + (thawNoise((x - y) / 3.2, (x + y) / 22, 1e6) - 0.5) * 0.4;
    return d > 0.62 || (0.62 - d) * 5 < LDITHER[(x & 3) + ((y & 3) << 2)] / 16 ? -1 : clamp(6.9 - d * 6, 3, 6.6);
  });
  X.rime = thawPix(256, 14, ['#6fb7d4', '#b9e8f4', '#ffffff'], (x, y) => {                // frost on the floor around it
    const m = thawNoise(x / 12.8, 7, 20) * 0.7 + thawNoise(x / 4, 11, 64) * 0.3, top = 4 - Math.round(m * 3.4), v = y - 4, deep = 1.5 + m * 9;
    if (y < top) return -1;
    return v < 0 ? 1.7 : (v > deep || (v > 1 && v / deep > LDITHER[(x & 3) + ((y & 3) << 2)] / 14.5 + 0.15) ? -1 : 2 - v * 0.26);
  });
  // water that falls from a burst pipe, 64 px of it over and over; and the same water standing still
  X.flow = thawPix(26, 64, THAW_WET, (x, y) => {
    const u = Math.abs(x - 12.5), a = thawNoise(y / 32, x * 0.9, 2), b = thawNoise(y / 8, x * 1.6 + 20, 8), e = 7 + 4 * thawNoise(y / 8, 77, 8);
    return u > e ? -1 : clamp(3.2 + 5 * a * a + 2.8 * (b - 0.4) + (u > e - 1.4 ? 1.1 : 0), 3, 7);
  }, (x) => 236 - Math.abs(x - 12.5) * 8);
  X.pillar = [0, 1].map((k) => {                            // a bundle of long icicles, grown together
    const r = rng(k * 9 + 3), L = [];
    for (let i = 0; i < 13; i++) { const c = 28 + (i - 6) * 1.9 + (r() - 0.5) * 3, up = i > 8; L.push([c, 2.4 + r() * 2.6, up ? THAW_FALL * (0.55 + r() * 0.35) : 0, up || i < 4 ? THAW_FALL : THAW_FALL * (0.25 + r() * 0.75), r() * 6, (r() - 0.5) * 1.6]); }
    L.sort(() => r() - 0.5);
    return thawPix(56, THAW_FALL, THAW_ICE, (x, y) => {
      for (let i = 0; i < L.length; i++) {
        const q = L[i], tip = q[2] ? clamp((y - q[2]) / 40, 0, 1) : clamp((q[3] - y) / 46, 0, 1), flare = 1 + 0.9 * Math.exp(-y / 8) + 1.1 * Math.exp(-(THAW_FALL - y) / 7), c = 28 + (q[0] - 28) * flare + Math.sin(y * 0.03 + q[4]) * 1.3, e = q[1] * flare * Math.pow(tip, 0.6) * (0.86 + 0.28 * thawNoise(y / 7, i + 60 + k * 20, 1e6)), u = (x + 0.5 - c) / e;
        if (tip <= 0 || Math.abs(u) > 1) continue;
        return clamp(1.7 + q[5] + 1.5 * Math.sqrt(1 - u * u) - 1.3 * u + (u > -0.6 && u < -0.15 ? 1.6 : 0) - (Math.abs(u) > 0.8 ? 1.3 : 0) + (thawNoise(y / 23, i * 7 + k, 1e6) - 0.5) * 1.6, 0.2, 6);          // calmer than the ice he runs on
      }
      return -1;
    });
  });
  return X;
}
function thawLoop(g, tex, sx, sy, h, x, y, w) {             // a strip of a picture that repeats every 256 px
  for (let o = 0; o < w;) { const s = mod(sx + o, 256), n = Math.min(256 - s, w - o); g.drawImage(tex, s, sy, n, h, x + o, y, n, h); o += n; }
}
function thawSpike(g, x, y, big, flip) {                    // an icicle, its root at x, y
  if (drawPart(g, 'rule_thaw', big ? 'icicle' : 'icicle_b', x, y, flip ? { flip: true } : undefined) || drawPart(g, 'rule_thaw', 'icicle', x, y)) return;
  const L = big ? 26 : 15, hw = big ? 4 : 3;
  for (let d = -hw; d <= hw; d++) R(g, x + d, y, 1, Math.round(L * Math.pow(1 - Math.abs(d) / (hw + 0.6), 1.2)), d < 0 ? '#8fd5e9' : (d ? '#2f7fa8' : '#ffffff'));
}
function thawPea(g, x, y) { R(g, x, y - 1, 4, 3, '#1d4a1c'); R(g, x, y - 1, 3, 2, '#5fae3c'); R(g, x + 1, y - 1, 1, 1, '#d2ff9a'); }
// The ice of one stretch of water, whole. Puddles freeze to the bottom; a bridge is a slab that has grown along the cable.
function thawPiece(q) {
  const X = thawTex(), w = q.w + THAW_PAD * 2, c = makeCanvas(w, THAW_TOP + (q.air ? 62 : 32)), g = c.getContext('2d'), r = rng(q.x * 3 + q.y), T0 = THAW_TOP, x0 = THAW_PAD, end = x0 + q.w, L = !q.air || q.L, E = !q.air || q.R;
  if (q.air) {
    const bot = new Uint8Array(w), b = makeCanvas(w, 40), k = b.getContext('2d'), grip = (d, on) => (on ? 11 * Math.pow(clamp(1 - d / 15, 0, 1), 1.6) : -9 * Math.pow(clamp(1 - d / 12, 0, 1), 2));
    for (let x = x0; x < end; x++) bot[x] = Math.round(14 + 7 * thawNoise((q.x + x) / 13, 5, 1e6) + grip(x - x0, L) + grip(end - 1 - x, E));
    for (let x = x0 + 7 + r() * 8; x < end - 5; x += 9 + r() * 15) thawSpike(g, Math.round(x), T0 + bot[Math.round(x)] - 6 - Math.round(r() * 7), r() < 0.5, r() < 0.5);
    for (let x = x0; x < end; x++) g.clearRect(x, 0, 1, T0 + bot[x] - 2);
    thawLoop(k, X.thin, q.x, 0, 22, x0, 0, q.w); thawLoop(k, X.thin, q.x + 90, 6, 16, x0, 22, q.w);
    for (let x = x0; x < end; x++) { k.clearRect(x, bot[x], 1, 40); R(k, x, bot[x] - 1, 1, 1, '#0c2238'); R(k, x, bot[x] - 2, 1, 1, x % 7 < 3 ? '#58aecf' : '#1b557b'); }
    g.drawImage(b, 0, T0);
  } else thawLoop(g, X.deep, q.x, 0, 32, x0, T0, q.w);
  // the top: a white crust, a little higher where it has crept over the edge
  for (let x = x0 - (L ? THAW_PAD - 2 : 0); x < end + (E ? THAW_PAD - 2 : 0); x++) {
    const out = Math.max(0, x0 - x, x - end + 1), near = Math.max(L ? clamp(1 - Math.abs(x - x0) / 26, 0, 1) : 0, E ? clamp(1 - Math.abs(x - end) / 26, 0, 1) : 0), m = thawNoise((q.x + x) / 5, 21, 1e6), b = Math.round(m * 1.5 + near * 2.6 * (1 - out / THAW_PAD) * (0.5 + m));
    if (out && m < out / THAW_PAD) continue;
    if (b > 0) { R(g, x, T0 - b, 1, b, '#c9f1f9'); if (b > 1) R(g, x, T0 - b, 1, 1, '#ffffff'); }
    R(g, x, T0, 1, out ? 1 + Math.round(3 * m) : 2, '#ffffff');
    if (!out) { R(g, x, T0 + 2, 1, 1, '#dff7fc'); if (m > 0.45) R(g, x, T0 + 3, 1, 1, '#c9f1f9'); }
  }
  for (let i = 0; i < q.peas.length; i++) thawPea(g, x0 + q.peas[i][0], T0 + 5 + (i % 3) * 2);
  return c;
}

// ---- the stage: what there is to draw in this level --------------------------------------------------------------------
function thawBuild(sc) {
  const lv = sc.lv, m = lv.chunks.indexOf('meltdown'), V = sc.thaw = { runs: [], rime: [], zap: 0, last: 9, lens: 0, breath: 1, step: 0, siren: 0, red: m < 0 ? null : [lv.starts[m] * TPX, (lv.starts[m + 1] || lv.w) * TPX] }, at = (x, y) => (x < 0 || x >= lv.w || y < 0 || y >= lv.h ? T_SOLID : lv.tiles[y * lv.w + x]);
  thawTex();
  for (let y = 0; y < lv.h; y++) for (let x = 0; x < lv.w;) {
    const t = at(x, y), a = x;
    if (t !== T_PUDDLE && t !== T_ICE) { x++; continue; }
    while (x < lv.w && at(x, y) === t) x++;
    // p: the part of it that is ice, all: the whole of it is
    const q = { air: t === T_ICE, x: a * TPX, y: y * TPX, w: (x - a) * TPX, z: lv.zone[a], L: solidT(at(a - 1, y)), R: solidT(at(x, y)), peas: [], ends: [], ph: hash01(a * 7 + y), fall: 0, p: null, all: false };
    if (!q.air) {
      for (let i = 14 + hash01(a) * 20; i < q.w - 12; i += 16 + hash01(a + i) * 52) q.peas.push([Math.round(i), hash01(i * 3 + a) * 6.28]);
      const n = Math.max(1, Math.round(q.w / 150));         // loose ends of the cable, from the left and from the right in turn
      for (let i = 0; i < n; i++) q.ends.push({ x: Math.round(q.x + (n === 1 ? 0.5 : (i + 0.5) / n) * q.w), d: i % 2 ? -1 : 1, ph: hash01(a * 5 + i) * 1.3, was: false });
      if (q.w > 5 * TPX) q.fall = Math.round(q.x + q.w * (q.ph < 0.5 ? 0.3 : 0.64));
    }
    q.ice = thawPiece(q);
    V.runs.push(q);
  }
  V.top = new Int16Array(lv.w);                            // how high the frost runs in each column, 0 where there is nothing to run on
  for (let x = 0; x < lv.w; x++) { let y = GROUND_ROW; const firm = (t) => t === T_SOLID || t === T_PUDDLE || t === T_ICE; if (firm(at(x, y))) { while (y > 1 && firm(at(x, y - 1))) y--; V.top[x] = y * TPX; } }
  for (let y = 1; y <= GROUND_ROW; y++) for (let x = 0; x < lv.w;) {            // rime creeps over every top inside a zone
    const z = lv.zone[x], a = x, ok = (i) => i < lv.w && lv.zone[i] === z && z >= 0 && (at(i, y) === T_SOLID || at(i, y) === T_ONEWAY) && at(i, y - 1) !== T_SOLID;
    if (!ok(x)) { x++; continue; }
    while (ok(x)) x++;
    V.rime.push({ x: a * TPX, w: (x - a) * TPX, y: y * TPX, z: z });
  }
}
function thawSeen(sc, cam, fn) { const L = sc.thaw ? sc.thaw.runs : []; for (let i = 0; i < L.length; i++) if (L[i].x - cam < W + 40 && L[i].x + L[i].w - cam > -40) fn(L[i]); }
// How far the frost has come in zone z, in px from where it began, and which part of a stretch that is.
function thawReach(X, z) { return X.ft[z] > 1.5 ? 1e6 : X.ft[z] * THAW_V; }
function thawPart(X, z, x, w) {
  if (X.fr[z] <= 0) return null;
  const D = thawReach(X, z), f = X.fx[z] * S, a = Math.max(x, f - D), b = Math.min(x + w, f + D);
  return b > a ? [Math.floor(a), Math.ceil(b)] : null;
}
function thawWet(q, x) { return !q.p || x < q.p[0] || x > q.p[1]; }                      // is it still water at this spot?

// ---- water -----------------------------------------------------------------------------------------------------------------
function thawSpark(e, t) {                                    // 0: quiet, else how hard this loose end is sparking
  if (mod(t + e.ph, 1.25) > 0.42) return 0;
  return REDUCED ? 0.6 : 0.45 + 0.55 * hash01(Math.floor(t * 30) + Math.round(e.ph * 90));
}
function thawWater(g, q, cam, t) {
  const X = thawTex(), x = q.x - cam, y = q.y, still = REDUCED ? 0 : 1;
  g.globalAlpha = 0.86; thawLoop(g, X.wet, q.x, 0, 30, x, y + 3, q.w); g.globalAlpha = 1;
  if (!q.all) {
    g.globalAlpha = 0.2; thawLoop(g, X.web, q.x + Math.round(t * 5 * still), 0, 22, x, y + 7, q.w); g.globalAlpha = 0.13; thawLoop(g, X.web, q.x + 77 - Math.round(t * 7 * still), 0, 22, x, y + 7, q.w); g.globalAlpha = 1;
  }
  for (let i = 0; i < q.ends.length; i++) thawCable(g, q, q.ends[i], cam);
  if (q.all) return;
  for (let i = 0; i < q.peas.length; i++) thawPea(g, x + q.peas[i][0], y + 3 + Math.round(Math.sin(t * 1.9 + q.peas[i][1]) * 0.8 * still));
  thawLoop(g, X.surf, q.x, (Math.floor(t * 7) % 8) * 9 * still, 9, x, y, q.w);
  thawDrip(g, q, x, t);
}
function thawCable(g, q, e, cam) {
  const x = e.x - cam, y = q.y + 31, from = (e.d > 0 ? q.x : q.x + q.w) - cam, n = Math.abs(x - e.d * 20 - from);
  for (let i = 0; i < n; i += 2) {                             // it lies along the bottom, in lazy curves
    const px = e.d > 0 ? from + i : from - i - 2, py = y - 6 - Math.round(1.5 + 1.5 * Math.sin(i * 0.07 + e.ph));
    R(g, px, py, 2, 6, '#14181d'); R(g, px, py + 1, 2, 3, '#333c44'); R(g, px, py + 1, 2, 1, '#5c6a72');
  }
  if (!drawPart(g, 'rule_thaw', 'cable', x, y, e.d < 0 ? { flip: true } : undefined)) { R(g, x - 4, y - 8, 8, 5, '#333c44'); for (let i = 0; i < 4; i++) R(g, x + e.d * (4 + i), y - 10 + i * 2, 4, 1, '#d8843a'); }
}
// Something overhead still drips. Their places follow from the time, so nobody has to remember the drops.
function thawDrip(g, q, x, t) {
  const n = Math.max(1, Math.round(q.w / 110));
  for (let i = 0; i < n; i++) {
    const c = t / (1.7 + hash01(i + q.x) * 1.4) + q.ph + i * 0.37, k = c - Math.floor(c), px = Math.round(x + 10 + hash01(Math.floor(c) * 13 + i * 7 + q.x) * (q.w - 20));
    if (k < 0.32) { g.globalAlpha = 0.75; R(g, px, Math.round(30 + k * k * 9.8 * (q.y - 30)) - 5, 1, 5, '#bff3f4'); }
    else if (k < 0.75) { const f = (k - 0.32) / 0.43, w = Math.round(3 + f * 19); g.globalAlpha = (1 - f) * 0.9; R(g, px - w, q.y + 3, 5, 1, '#dffcf8'); R(g, px + w - 5, q.y + 3, 5, 1, '#dffcf8'); if (f < 0.25) { R(g, px - 3, q.y - 3, 1, 2, '#dffcf8'); R(g, px + 3, q.y - 4, 1, 2, '#dffcf8'); R(g, px, q.y - 6, 1, 2, '#dffcf8'); } }
  }
  g.globalAlpha = 1;
}
// A pipe has burst under the ceiling. Its water falls behind him, and frost climbs up it as far as the pipe.
function thawFall(g, q, X, cam, t) {
  const T = THAW_TEX, x = Math.round(q.fall - cam), left = X.fr[q.z], y0 = THAW_PIPE + 6, base = q.y + 4, H0 = Math.min(THAW_FALL, base + 2 - y0), cut = THAW_FALL - H0;
  if (!onScreen(x, 60)) return;
  const k = left > 0 ? clamp((thawReach(X, q.z) - Math.abs(q.fall - X.fx[q.z] * S)) / 260, 0, 1) : 0, fresh = left > 0 ? 1 : clamp((-left - 0.35) / 0.4, 0, 1), P = T.pillar[q.ph < 0.5 ? 0 : 1];
  if (k < 1 && fresh > 0) {                                    // running water; after a thaw it comes down from the pipe again
    const end = y0 + (base - y0) * fresh * (1 - k), o = REDUCED ? 0 : Math.floor(t * 380) % 64;
    for (let y = y0 - 64 + o; y < end; y += 64) { const a = Math.max(0, y0 - y), h = Math.min(64, end - y) - a; if (h > 0) g.drawImage(T.flow, 0, a, 26, h, x - 13, y + a, 26, h); }
  }
  if (k > 0) {                                                 // frozen, from the floor up
    const h = Math.round(H0 * k), sh = left < 0.6 && !REDUCED ? (Math.floor(t * 26) % 3) - 1 : 0;
    g.drawImage(P, 0, THAW_FALL - h, 56, h, x - 28 + sh, base - h + 2, 56, h);
  } else if (left > -0.55 && left <= 0) for (let i = cut, d = -left; i < THAW_FALL; i += 14) {            // it comes down in pieces
    const v = hash01(i + q.x), dy = Math.round(60 * d * v + 900 * d * d * (0.7 + v * 0.5)), y = base + 2 - THAW_FALL + i + dy;
    if (y < base) { g.globalAlpha = 1 - d; g.drawImage(P, 0, i, 56, 14, x - 28 + Math.round((v - 0.5) * 60 * d), y, 56, 14); }
  }
  g.globalAlpha = 1;
  for (let i = 0; i < 2; i++) { const hx = x + (i ? 27 : -29); R(g, hx, -20, 3, THAW_PIPE + 18, '#0a0e13'); R(g, hx, -20, 1, THAW_PIPE + 18, '#3a4751'); }
  R(g, x - 40, THAW_PIPE - 6, 80, 13, '#070a0e'); R(g, x - 40, THAW_PIPE - 5, 80, 10, '#26323b'); R(g, x - 40, THAW_PIPE - 4, 80, 2, '#5c6d78'); R(g, x - 40, THAW_PIPE + 2, 80, 3, '#161e25');
  for (let i = 0; i < 3; i++) { const fx0 = x + [-34, 28, -3][i], w = i < 2 ? 6 : 8; R(g, fx0 - 1, THAW_PIPE - 8, w + 2, 17, '#070a0e'); R(g, fx0, THAW_PIPE - 7, w, 15, i < 2 ? '#34424c' : '#4a2f22'); R(g, fx0, THAW_PIPE - 7, w, 1, i < 2 ? '#7f929e' : '#8a5a3c'); }
  if (left <= 0 && fresh > 0.9) for (let i = 0; i < 7; i++) {  // foam where it lands
    const c = mod(t * 2.3 + i / 7, 1), h = hash01(i + Math.floor(t * 2.3 + i / 7) * 9); g.globalAlpha = 1 - c; R(g, Math.round(x + (h - 0.5) * (14 + c * 34)), Math.round(q.y - 2 - Math.sin(c * 3.1) * (4 + h * 9)), h > 0.5 ? 3 : 2, 2, '#dffcf8');
  }
  g.globalAlpha = 1;
}
// Where a bridge will be: a wet cable across the gap. A free end hangs from the ceiling.
function thawLine(g, q, cam, t) {
  const x = q.x - cam, y = q.y + 5, sag = Math.min(20, 5 + q.w * 0.05), n = Math.ceil(q.w / 4), hang = (px) => Math.sin((px - x) / q.w * Math.PI) * sag;
  for (let k = 0; k < 2; k++) if (k ? !q.R : !q.L) { const px = k ? x + q.w - 4 : x + 2; R(g, px - 1, -20, 4, y + 20, '#0c1016'); R(g, px, -20, 1, y + 20, '#3f4a54'); }
  if (q.all) return;
  for (let i = 0; i < n; i++) {
    if (!thawWet(q, q.x + i * 4 + 2)) continue;
    const px = x + i * 4, py = Math.round(y + hang(px + 2)), wet = mod(i * 4 - t * 46, 44) < 7;
    R(g, px, py - 1, 4, 6, '#0c1016'); R(g, px, py, 4, 3, '#39434c'); R(g, px, py, 4, 1, wet ? '#dffcf8' : '#7d8d96'); R(g, px, py + 4, 4, 1, wet ? '#bff3f4' : '#2f7f8c');
  }
  for (let i = 0; i * 26 < q.w - 16; i++) {                   // it drips along its whole length
    const c = t * 0.8 + hash01(i + q.x), k = c - Math.floor(c), px = Math.round(x + 12 + i * 26 + hash01(i * 3 + q.x) * 10), top = y + 5 + hang(px);
    if (!thawWet(q, px + cam)) continue;
    g.globalAlpha = k < 0.35 ? 0.9 : Math.max(0, 0.9 - (k - 0.35) * 1.5);
    if (k < 0.35) R(g, px, Math.round(top), 1, 1 + Math.round(k * 9), '#bff3f4'); else R(g, px, Math.round(top + 3 + 170 * (k - 0.35) * (k - 0.35)), 1, 4, '#bff3f4');
  }
  g.globalAlpha = 1;
}

// ---- ice --------------------------------------------------------------------------------------------------------------------
function thawIceRun(g, q, X, cam, t) {
  const left = X.fr[q.z], tex = THAW_TEX, x = q.x - cam, H0 = q.ice.height;
  if (left <= 0) {                                             // gone: the pieces go under
    const k = -left / 0.5;
    if (k < 1) for (let i = 0; i < q.w; i += 16) {
      const h = hash01(i * 3 + q.x), n = Math.min(16, q.w - i), dy = Math.round(q.air ? 14 * k + 420 * k * k * (0.6 + h * 0.6) : 4 * k + (10 + h * 14) * k * k), hh = q.air ? H0 : Math.max(1, H0 - dy);
      g.globalAlpha = 1 - k; g.drawImage(q.ice, THAW_PAD + i, 0, n, hh, x + i + Math.round((h - 0.5) * 8 * k), q.y - THAW_TOP + dy, n, hh);
    }
    g.globalAlpha = 1;
    return;
  }
  const part = thawPart(X, q.z, q.x - THAW_PAD, q.w + THAW_PAD * 2);
  if (!part) return;
  const D = thawReach(X, q.z), f = X.fx[q.z] * S, go = left < THAW_LAST ? 1 - left / THAW_LAST : 0;
  if (D < 1e5) for (let px = part[0] - mod(part[0], 8); px < part[1]; px += 8) {               // it swells up behind the front, slice by slice
    const k = clamp((D - Math.abs(px + 4 - f)) / THAW_GROW, 0, 1), l = Math.max(part[0], px), n = Math.min(part[1], px + 8) - l;
    if (k <= 0 || n <= 0) continue;
    const up = k < 0.6 ? Math.round((1 - k / 0.6) * 11) : -Math.round(3 * Math.sin((k - 0.6) / 0.4 * Math.PI)), h = q.air ? H0 : H0 - Math.max(0, up);
    g.drawImage(q.ice, l - q.x + THAW_PAD, 0, n, h, l - cam, q.y - THAW_TOP + up, n, q.air ? Math.max(4, Math.round(H0 * Math.min(1, k * 1.15))) : h);
  } else if (go < 0.62 || REDUCED) g.drawImage(q.ice, x - THAW_PAD, q.y - THAW_TOP);
  else for (let i = -THAW_PAD; i < q.w + THAW_PAD; i += 32) {      // about to go: every piece shivers by itself
    const n = Math.min(32, q.w + THAW_PAD - i), dy = (Math.floor(t * 24) + (hash2(i, q.x) & 3)) % 3 - 1, h = H0 - Math.max(0, dy);
    g.drawImage(q.ice, i + THAW_PAD, 0, n, h, x + i, q.y - THAW_TOP + dy, n, h);
  }
  if (go > 0) {
    g.globalAlpha = 0.95; thawLoop(g, tex.cracks[Math.min(2, Math.floor(go * 3))], q.x, 0, q.air ? 14 : 30, x, q.y, q.w);
    g.globalAlpha = go * 0.75; thawLoop(g, tex.surf, q.x, (Math.floor(t * 9) % 8) * 9, 9, x, q.y - 2, q.w);                  // meltwater on top of it
    if (q.air) for (let i = 9; i < q.w; i += 17) { const c = mod(t * 1.9 + hash01(i + q.x), 1); g.globalAlpha = 0.9 * (1 - c); R(g, x + i + (i % 5), Math.round(q.y + 26 + c * c * 90), 1, 5, '#dffcf8'); }       // and it runs off the icicles
    g.globalAlpha = 1;
  }
}
function thawRime(g, X, V, cam) {
  for (let i = 0; i < V.rime.length; i++) {
    const q = V.rime[i], left = X.fr[q.z];
    if (left <= -1 || q.x - cam > W || q.x + q.w < cam) continue;
    const p = left > 0 ? thawPart(X, q.z, q.x, q.w) : [q.x, q.x + q.w];
    if (!p) continue;
    g.globalAlpha = left > THAW_LAST ? 0.9 : (left > 0 ? 0.35 + 0.55 * left / THAW_LAST : 0.35 * (1 + left));
    thawLoop(g, THAW_TEX.rime, p[0], 0, 14, p[0] - cam, q.y - 4, p[1] - p[0]);
  }
  g.globalAlpha = 1;
}

// ---- the thermostat ------------------------------------------------------------------------------------------------------------
const THAW_SEG = { 0: 63, 1: 6, 2: 91, 3: 79, 4: 102, 5: 109, 6: 125, 7: 7, 8: 127, 9: 111, '-': 64 };
// LED figures, w x h px with bars b px thick. dead: the colour of the bars that are off.
function thawSeg(g, s, x, y, w, h, b, col, dead) {
  const m = (h - b) >> 1;
  for (let i = 0; i < s.length; i++, x += w + 1) {
    if (s[i] === '+') { R(g, x + ((w - b) >> 1), y + m + (b >> 1) - (w >> 1), b, w, col); R(g, x, y + m, w, b, col); continue; }
    for (let lit = dead ? 0 : 1; lit < 2; lit++) {
      const k = lit ? THAW_SEG[s[i]] || 0 : 127, bar = (n, a, c, p, q) => { if (k & n) R(g, x + a, y + c, p, q, lit ? col : dead); };
      bar(1, 0, 0, w, b); bar(64, 0, m, w, b); bar(8, 0, h - b, w, b);
      bar(32, 0, 0, b, m + b); bar(2, w - b, 0, b, m + b); bar(16, 0, m, b, h - m); bar(4, w - b, m, b, h - m);
    }
  }
}
// What a thermostat shows: the ice it has made. With water on both sides it counts for the side that goes first.
function thawLeft(lv, X, k) { let v = 9; const zs = lv.thermo[k].zs; for (let i = 0; i < zs.length; i++) v = Math.min(v, X.fr[zs[i]]); return zs.length ? v : -9; }
function thawTemp(left, tk) {                                  // +50 rolls down to -18 when it is hit, and back up when the cold is gone
  const v = left > 0 ? (tk < 0.42 ? Math.round(50 - 68 * tk / 0.42) : -18) : (left > -0.8 ? Math.round(-18 + 68 * -left / 0.8) : 50);
  return (v < 0 ? '-' : '+') + ('0' + Math.abs(v)).slice(-2);
}
function thawThermo(g, lv, X, k, cam, t) {
  const T = lv.thermo[k], x0 = Math.round(T.x * S - cam), up = (T.floor - T.y) * S, left = thawLeft(lv, X, k), on = left > 0, hit = X.tk[k], sh = hit < 0.3 && !REDUCED ? Math.round(Math.sin(hit * 70) * 3 * (1 - hit / 0.3)) : 0, y = T.y * S, o = hit < 0.06 ? { flash: true } : undefined;
  g.drawImage(footShade(36), x0 - 18, T.floor * S - 1);
  if (partSize('rule_thaw', 'thermo')[0]) {
    for (let u = 0; u < up; u += 32) if (!drawPart(g, 'rule_thaw', on ? 'stand_on' : 'stand', x0, T.floor * S - u, o)) R(g, x0 - 3, T.floor * S - u - 32, 6, 32, '#5b6068');
    drawPart(g, 'rule_thaw', on ? 'thermo_on' : 'thermo', x0 + sh, y, o);
  } else {
    R(g, x0 - 3, y - 20, 6, 20 + up, '#0a0e14'); R(g, x0 - 2, y - 20, 3, 20 + up, '#8a9098');
    R(g, x0 - 18 + sh, y - 50, 36, 31, '#0a0e14'); R(g, x0 - 17 + sh, y - 49, 34, 29, on ? '#cfe6f2' : '#d8d2c4'); R(g, x0 - 17 + sh, y - 49, 34, 2, '#ffffff');
  }
  const d = (Assets.meta('rule_thaw') || {}).display || [-11, -43, 22, 16], x = x0 + sh + d[0], yy = y + d[1], s = thawTemp(left, hit), cold = s[0] === '-';
  R(g, x, yy, d[2], d[3], '#07060a');
  thawSeg(g, s, x + ((d[2] - 20) >> 1), yy + ((d[3] - 12) >> 1), 6, 12, 2, cold ? '#9ff0ff' : '#ff6a3c', cold ? '#0d2a33' : '#33100c');
}

// ---- light, and what shines by itself ------------------------------------------------------------------------------------------
function thawLights(lv, X, cam, t, sc) {
  if (!sc.thaw) return;
  thawSeen(sc, cam, (q) => {
    const x = q.x - cam, left = X.fr[q.z], p = q.p;
    if (p) for (let i = Math.max(p[0], cam - 40) + 24; i < Math.min(p[1], cam + W + 40); i += 64) Light.point(i - cam, q.y + 4, 92, '#a9e4ff', left > THAW_LAST ? 0.5 : 0.2 + 0.3 * left / THAW_LAST);
    if (q.fall) for (let i = 0; i < 3; i++) Light.point(q.fall - cam, 84 + i * 66, 74, p && !thawWet(q, q.fall) ? '#8fd0ee' : '#a8f0f6', p ? 0.32 : 0.62);
    if (q.all) return;
    for (let i = 30; i < q.w; i += 84) if (thawWet(q, q.x + i)) Light.point(x + i, q.y + 12, 66, '#2fa6b8', q.air ? 0.35 : 0.4);
    for (let i = 0; i < q.ends.length; i++) { const e = q.ends[i], s = thawWet(q, e.x) ? thawSpark(e, t) : 0, px = e.x + e.d * 18 - cam; if (s) { Light.point(px, q.y + 6, 150, '#7fe9ff', s); Light.point(px, q.y - 2, 60, '#ffc27a', s * 0.8); } }
  });
  thawBeacons(sc.thaw, cam, (x, a) => { const c = Math.cos(a), p = sc.thaw.siren; Light.point(x, 70, 170, '#ff3b3b', p * (0.35 + 0.5 * Math.max(0, Math.sin(a)))); Light.cone(x, 60, c > 0 ? 0.32 : Math.PI - 0.32, 330, 0.34, '#ff4a4a', 1.5 * p * Math.abs(c)); });
  thawCarts(sc.st, cam, (x, y, a, d, p) => { Light.cone(x, y, a, 170, 0.24, THAW_LAMP, 1.6 * p); Light.point(x + d * 78, y + 22, 74, THAW_LAMP, 0.95 * p); });
  for (let k = 0; k < lv.thermo.length; k++) {
    const T = lv.thermo[k], x = T.x * S - cam, y = T.y * S - 34, on = thawLeft(lv, X, k) > 0;
    if (onScreen(x, 140)) { Light.point(x, y, on ? 130 : 84, on ? '#9fe8ff' : '#ff8a55', 0.8); Light.point(x, T.floor * S - 8, 66, on ? '#9fe8ff' : '#ff9a6a', 0.4); }
  }
}
// The last stretch has beacons under the ceiling. Seen from the side: the beam turns left, into his face, right, away.
function thawBeacons(V, cam, fn) { if (V.siren > 0) for (let x = V.red[0] + 250; x < V.red[1]; x += 430) if (x - cam > -330 && x - cam < W + 330) fn(Math.round(x - cam), (REDUCED ? 0.8 : G.t * 4.2) + x); }
// A cart in a shop is furniture, until it has its lamps on: whoever sees that light on the wet floor knows that something is
// rolling, and from where.
const THAW_LAMP = '#ff9a3c';
function thawCarts(st, cam, fn) {
  for (let i = 0; i < st.ents.length; i++) {
    const e = st.ents[i], x = Math.round(e.x * S - cam), d = e.dir < 0 ? -1 : 1;
    if (e.type === 'cart' && !e.gone && !e.fall && x > -170 && x < W + 170) fn(x + d * 17, Math.round(e.y * S) - 23, d > 0 ? 0.2 : Math.PI - 0.2, d, REDUCED ? 1 : (hash01(Math.floor(G.t * 14) + i * 31) < 0.07 ? 0.55 : 1));
  }
}
// Lightning from the bare copper: under water it is wide and blue, above it thin and white.
function thawBolt(g, x0, y0, x1, y1, seed, col) {
  let px = x0, py = y0;
  for (let i = 1; i <= 5; i++) {
    const k = i / 5, nx = lerp(x0, x1, k) + (i < 5 ? (hash01(seed + i * 7) - 0.5) * 11 : 0), ny = lerp(y0, y1, k) + (i < 5 ? (hash01(seed + i * 13) - 0.5) * 8 : 0);
    line(g, px, py + 1, nx, ny + 1, col); line(g, px, py, nx, ny, '#f4ffff'); px = nx; py = ny;
  }
}
// Wet is what throws the picture back: the strip above the floor, as it has just been painted, upside down. In water it
// drifts in slices and reaches deep, on ice it is a dull shine near the surface.
let THAW_MIR = null;
function thawMirror(g, sc, cam, t) {
  let at = -1;
  thawSeen(sc, cam, (q) => {
    if (q.air && (!q.p || q.y !== GROUND_Y)) return;
    const a = Math.max(0, q.x - cam), b = Math.min(W, q.x + q.w - cam), deep = q.air ? 9 : (q.p ? 15 : 26), p = q.p ? 0.34 : 0.75;
    if (b - a < 4) return;
    if (q.y !== at) {
      const c = THAW_MIR || (THAW_MIR = makeCanvas(W, 96)), m = c.getContext('2d');
      at = q.y; m.imageSmoothingEnabled = false; m.globalCompositeOperation = 'copy';
      m.setTransform(1, 0, 0, -1, 0, 96); m.drawImage(G.buf, 0, at + Math.round(sc.vy) + shakeY() - 98, W, 96, 0, 0, W, 96); m.setTransform(1, 0, 0, 1, 0, 0);
    }
    g.globalCompositeOperation = 'lighter';
    for (let d = 0; d < deep; d += 2) {
      const dx = q.p || REDUCED ? 0 : Math.round(Math.sin(t * 2.1 + d * 0.55) * (0.7 + d * 0.09) + Math.sin(t * 1.3 - d * 0.9) * 0.6), l = Math.max(a, a + dx), r = Math.min(b, b + dx);
      g.globalAlpha = p * (1 - d / (deep + 5)); g.drawImage(THAW_MIR, l - dx, Math.round(d * 3.5), r - l, 7, l, q.y + 3 + d, r - l, 2);
    }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  });
}
function thawGlowWater(g, q, cam, t) {
  const x = q.x - cam, n30 = Math.floor(t * 30);
  if (!q.air && !q.p) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.34; thawLoop(g, THAW_TEX.surf, q.x, (REDUCED ? 0 : Math.floor(t * 7) % 8) * 9, 9, x, q.y, q.w); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
  for (let i = 0; i < q.ends.length; i++) {
    const e = q.ends[i];
    if (!thawWet(q, e.x)) continue;
    const s = thawSpark(e, t), px = e.x + e.d * 17 - cam, py = q.y + 19, sd = n30 * 11 + e.x;
    glow(g, px, py, 14, '#ff9a4a', 0.3 + 0.1 * Math.sin(t * 9 + i));
    if (!s) continue;
    glow(g, px, py, 46, '#5fdcff', 0.75 * s); glow(g, px, q.y + 2, 30, '#bff6ff', 0.4 * s);
    for (let j = 0; j < 3; j++) thawBolt(g, px, py, clamp(px + (j % 2 ? -1 : 1) * (18 + hash01(sd + j * 31) * 46), x + 3, x + q.w - 3), q.y + 4 + hash01(sd + j) * 18, sd + j * 57, '#3fb4ff');
    if (hash01(sd) < 0.5) thawBolt(g, px, py, px + (hash01(sd + 3) - 0.5) * 30, q.y - 8 - hash01(sd + 4) * 16, sd + 91, '#7fe4ff');
  }
}
function thawGlowIce(g, q, left, cam, t) {
  for (let i = q.p[0] - mod(q.p[0], 22); i < q.p[1]; i += 22) {          // glints that wake and die on the crust
    const h = hash01(i * 3 + 5), c = mod(t * 0.55 + h, 1), px = Math.round(i + h * 20 - cam), py = q.y + (h > 0.6 ? 1 : 4), r = c < 0.05 || c > 0.11 ? 1 : (h > 0.7 ? 4 : 2);
    if (px + cam > q.p[1] || c > 0.16) continue;
    R(g, px - r, py, r * 2 + 1, 1, '#ffffff'); R(g, px, py - r, 1, r * 2 + 1, '#ffffff'); if (r > 2) glow(g, px, py, 9, '#cfefff', 0.6);
  }
  if (left < THAW_LAST && (REDUCED || ((t * (left < 0.7 ? 14 : 7)) | 0) % 2)) { g.globalAlpha = 0.95; R(g, q.p[0] - cam, q.y, q.p[1] - q.p[0], 2, left < 0.7 ? '#ff5a4a' : '#ffb347'); g.globalAlpha = 1; }
}
// The front: blades of ice shoot up where it passes and sink back. k = 1: only the light that runs over ice which got its time back.
function thawTop(V, x) { return V.top[clamp(Math.floor(x / TPX), 0, V.top.length - 1)]; }
function thawWave(g, V, x0, x1, from, age, cam, k) {
  for (let d = -1; d < 2; d += 2) {
    const D = age * THAW_V, px = from + d * D, y0 = thawTop(V, px);
    if (px > x0 - 8 && px < x1 + 8 && y0) { glow(g, px - cam, y0 - 6, k ? 24 : 30, '#7fe6ff', k ? 0.45 : 0.6); glow(g, px - cam, y0 - 2, k ? 9 : 13, '#ffffff', k ? 0.4 : 0.95); }
    if (!k) for (let i = Math.floor(D / 7), n = 0; i > 0 && n < 28; i--, n++) {
      const X = from + d * i * 7, y = thawTop(V, X), a = (D - i * 7) / THAW_V, h = hash01(Math.round(X) + 3), l = Math.round((7 + h * h * 24) * (a < 0.03 ? a / 0.03 : Math.max(0, 1 - (a - 0.03) / 0.14)));
      if (!y || X < x0 || X > x1 || l < 2 || X < cam - 20 || X > cam + W + 20) continue;
      for (let j = 0; j < l; j += 2) { const w = Math.max(1, Math.round(5 * (1 - j / l))); R(g, Math.round(X - cam + d * j * 0.4 - w / 2), y - 2 - j, w, 2, j > l * 0.55 ? '#ffffff' : (h > 0.5 ? '#9fe8fb' : '#5fc4e4')); }
    }
  }
}
function thawGlow(g, lv, st, cam, t, sc) {
  const X = st.x, V = sc.thaw, p = st.p;
  if (!V) return;
  thawBeacons(V, cam, (x, a) => { const c = Math.cos(a), b = Math.max(0, Math.sin(a)); lightBeam(g, x, 58, c > 0 ? 0.32 : Math.PI - 0.32, 300, 0.24, '#ff3a3a', 0.3 * V.siren * Math.abs(c)); glow(g, x, 58, 16 + b * 30, '#ff3a3a', V.siren * (0.4 + 0.5 * b)); });
  thawMirror(g, sc, cam, t);
  thawCarts(st, cam, (x, y, a, d, p) => { lightBeam(g, x, y, a, 132, 0.2, THAW_LAMP, 0.62 * p); glow(g, x, y, 15, '#ffd08a', 0.4 * p); for (let i = 0; i < 3; i++) { const w = 54 - i * 15; g.globalAlpha = 0.13 * p; R(g, x + d * 86 - w, y + 23 + i, w * 2, 1, '#ffd9a0'); } g.globalAlpha = 1; });
  thawSeen(sc, cam, (q) => { if (!q.all) thawGlowWater(g, q, cam, t); if (q.p) thawGlowIce(g, q, X.fr[q.z], cam, t); });
  for (let z = 0; z < lv.zones.length; z++) {
    const Z = lv.zones[z], x0 = Z.x0 * TPX, x1 = Z.x1 * TPX;
    if (x1 < cam - 40 || x0 > cam + W + 40 || X.fr[z] <= 0) continue;
    for (let i = 0; i < 26; i++) {                                       // the air itself glitters
      const h = hash01(i * 5 + z * 91), h2 = hash01(i * 9 + z * 17 + 3), wx = x0 + mod(h * (x1 - x0) + Math.sin(t * 0.7 + i) * 8 + t * 5, x1 - x0), k = Math.sin(t * (3 + h * 4) + i * 2);
      if (k < 0.45 || Math.abs(wx - X.fx[z] * S) > thawReach(X, z)) continue;
      g.globalAlpha = Math.min(1, (k - 0.45) * 2) * Math.min(1, X.fr[z]); R(g, Math.round(wx - cam), Math.round(250 - mod(h2 * 150 - t * (7 + h * 9), 150)), h2 > 0.7 ? 2 : 1, h2 > 0.7 ? 2 : 1, '#e9fbff');
    }
    g.globalAlpha = 1;
    if (X.ft[z] < 1.2) thawWave(g, V, x0, x1, X.fx[z] * S, X.ft[z], cam, 0); else if (X.rt[z] < 1) thawWave(g, V, x0, x1, X.rx[z] * S, X.rt[z], cam, 1);
  }
  for (let k = 0; k < lv.thermo.length; k++) {
    const T = lv.thermo[k], x = Math.round(T.x * S - cam), left = thawLeft(lv, X, k), on = left > 0, y = T.y * S;
    if (!onScreen(x, 40)) continue;
    glow(g, x, y - 35, 26, on ? '#7fe6ff' : '#ff5a3a', on ? 0.42 : 0.32 + (REDUCED ? 0 : 0.08 * Math.sin(t * 6)));
    if (X.tk[k] < 0.3) glow(g, x, y - 35, 50, '#8fe4ff', 0.6 * (1 - X.tk[k] / 0.3));
    if (left > -0.45 && left < 9) {                                      // the six seconds, for everybody to see
      const s = String(Math.max(0, Math.ceil(left))), fr = left > 0 ? left - Math.floor(left) : 0, late = left < THAW_LAST, col = late ? (REDUCED || ((t * 10) | 0) % 2 ? '#ffb347' : '#ff5a4a') : '#c8f6ff';
      hudZoom(g, x, y - 70, fr > 0.86 ? 1 + (fr - 0.86) * 3 : 1, (a, b) => { a = Math.round(a) - (s === '1' ? 14 : 8); thawSeg(g, s, a - 1, Math.round(b) - 12, 18, 27, 4, '#04141c'); thawSeg(g, s, a, Math.round(b) - 13, 16, 27, 4, col); });
      glow(g, x, y - 70, 30, late ? '#ff8a3a' : '#6fe0ff', 0.4);
    }
  }
  if (V.zap > 0) {                                                       // he has it in him now
    const x = p.x * S - cam, y = p.y * S - 24, n30 = Math.floor(t * 30);
    glow(g, x, y, 56, '#7fe9ff', V.zap / 0.36);
    for (let j = 0; j < 4; j++) { const h = hash01(n30 * 7 + j), b = h * 6.28; thawBolt(g, x + Math.cos(b) * 6, y + Math.sin(b) * 10, x + Math.cos(b) * (18 + h * 16), y + Math.sin(b) * 30, n30 * 3 + j * 19, '#5fc8ff'); }
  }
}

// ---- him on it and in it ----------------------------------------------------------------------------------------------------------
function thawMid(g, lv, st, cam, t, sc) {                                 // his shadow on the ice: the common one falls through it
  const p = st.p, x = Math.round(p.x * S - cam), y = Math.round(p.y * S);
  if (p.dead <= 0) thawSeen(sc, cam, (q) => {
    if (y > q.y + 3 || y < q.y - 100 || p.x * S < q.x || p.x * S > q.x + q.w || thawWet(q, p.x * S)) return;
    const k = 1 - (q.y - y) / 100, s = footShade(26 * (0.6 + 0.4 * k)); g.globalAlpha = 0.2 + 0.4 * k; g.drawImage(s, x - (s.width >> 1), q.y); g.globalAlpha = 1;
  });
}
function thawFront(g, lv, st, cam, t, sc) {
  const X = st.x;
  thawSeen(sc, cam, (q) => {                                             // the near edge of the water, over wheels and slippers
    if (q.air || q.p) return;
    g.globalAlpha = 0.45; thawLoop(g, THAW_TEX.wet, q.x, 0, 12, q.x - cam, q.y + 4, q.w); g.globalAlpha = 0.9;
    thawLoop(g, THAW_TEX.surf, q.x, (REDUCED ? 0 : Math.floor(t * 7) % 8) * 9 + 2, 7, q.x - cam, q.y + 2, q.w); g.globalAlpha = 1;
  });
  for (let z = 0; z < lv.zones.length; z++) {                            // cold air lies on the floor
    const Z = lv.zones[z], x0 = Z.x0 * TPX, x1 = Z.x1 * TPX, a = Math.min(clamp((X.ft[z] - 0.25) / 0.8, 0, 1), clamp(X.fr[z] / 1.2, 0, 1)) * 0.2;
    if (a <= 0 || x1 < cam || x0 > cam + W) continue;
    for (let i = 0; i * 118 < x1 - x0; i++) { const w = 150 + (i % 3) * 40, wx = x0 + mod(i * 118 + t * (6 + (i % 3) * 4), x1 - x0) - w / 2; fogBank(g, wx - cam, 240 + (i % 3) * 4, w, 22, '#d9f6ff', a * clamp(Math.min(wx + w / 2 - x0, x1 - wx - w / 2) / 60, 0, 1)); }
  }
}

// ---- what it does to the senses -------------------------------------------------------------------------------------------------------
function thawPan(sc, x) { return clamp((x - sc.camX - W / 2) / 300, -0.8, 0.8); }
function thawOn(sc, e) {
  const k = e[0], x = e[1] * S, y = e[2] * S, d = e[3], p = sc.st.p, V = sc.thaw, pan = thawPan(sc, x);
  if (!V) return false;
  if (k === 'freeze') {
    descSfx(['thermo', 'lockA'], { pan: pan });
    if (d.wet) V.lens = 1;
    fx('ring', x, y - 30, { r: 44, col: '#c8f4ff' }); fx('star', x, y - 30, { n: 10, col: ['#ffffff', '#9fe8ff', '#c8f4ff'], pow: 1.3 });
    descSfx(['freeze', 'glass'], d.wet ? { pan: pan } : { vol: 0.35, rate: 1.25, pan: pan });
    if (d.wet) { hitStop(0.05); kick(3.2, 0.2); flash('#c8f0ff', 0.2, 0.16); fx('snow', x, y - 24, { n: 14, pow: 1.5 }); }
    return true;
  }
  if (k === 'crack' || k === 'melt') {
    const Z = sc.lv.zones[d], near = Math.abs(clamp(p.x, Z.x0 * TILE, Z.x1 * TILE) - p.x);
    if (near > 250) return true;
    if (k === 'crack') { descSfx(['thaw', 'crack'], { vol: 0.9 }); return true; }
    descSfx(['melt', 'crash'], { vol: near < 30 ? 1 : 0.6 }); if (near < 30) kick(3, 0.2);
    thawSeen(sc, sc.camX, (q) => {
      if (q.z === d) for (let px = q.x + 12; px < q.x + q.w; px += 30) if (px > sc.camX - 20 && px < sc.camX + W + 20) { fx('shard', px, q.y + 2, { n: 4, pow: 0.9, col: ['#ffffff', '#bfeaf6', '#58aecf'] }); fx('splash', px, q.y + 2, { n: 3, pow: 1.3 }); }
    });
    return true;
  }
  if ((k === 'hurt' || k === 'die') && d && d.by === 'puddle') {
    V.zap = 0.36; descSfx(['zap', 'vent_arc'], { vol: 1.1 }); flash('#8fe9ff', 0.45, 0.12);
    fx('spark', x, y - 20, { n: 14, col: ['#ffffff', '#7fe4ff', '#3f8dff'], pow: 1.3 }); fx('splash', x, y - 2, { n: 12, pow: 1.7 });
  }
  return false;
}
function thawUpdate(sc, dt) {
  const V = sc.thaw, X = sc.st.x, lv = sc.lv, p = sc.st.p, cam = sc.camX;
  if (!V) return false;
  V.zap = Math.max(0, V.zap - dt); V.lens = Math.max(0, V.lens - dt / 1.1);
  const px = p.x * S, py = p.y * S, tx = Math.floor(p.x / TILE), z = lv.zone[tx], left = z >= 0 ? X.fr[z] : 9, u = thawUnder(lv, p.x, p.y), alive = p.dead <= 0 && !sc.st.done;
  const red = V.red && px > V.red[0] - 60 && px < V.red[1];
  if (red && V.siren < 1 && !V.rang) sfx('alarm', { vol: 0.2 }); else if (V.siren >= 1) V.rang = true;                    // it only howls as he comes in
  if (V.red) V.siren = clamp(V.siren + (red ? dt * 0.4 : -dt), 0, 1);
  if (alive && left > 0 && left < 9 && (V.breath -= dt) <= 0) { V.breath = 1.3; for (let i = 0; i < 3; i++) fx('smoke', px + p.face * (13 + i * 3), py - 40, { n: 1, col: ['#c9e6f2', '#a4c9dc'], pow: 0.35, dir: p.face }); }
  if (alive && p.ground && u && Math.abs(p.vx) > 40 && (V.step += Math.abs(p.vx) * dt) > 13) { V.step = 0; fx('shard', px - p.face * 6, py, { n: 2, pow: 0.42, dir: -p.face, col: ['#ffffff', '#c9f1f9'] }); }          // chips fly
  if (alive && left <= 0 && tileAt(lv, tx, Math.floor((p.y - 3) / TILE)) === T_PUDDLE && (V.step += dt * 60) > 9) { V.step = 0; fx('splash', px, Math.floor((p.y - 3) / TILE) * TPX + 4, { n: 5, pow: 1.4 }); }
  for (let z = 0; z < lv.zones.length; z++) if (X.ft[z] < 1.2 && X.fr[z] > 0) for (let d = -1; d < 2; d += 2) {          // frost flies up where the front runs
    const wx = X.fx[z] * S + d * X.ft[z] * THAW_V, y = thawTop(V, wx);
    if (y && wx > lv.zones[z].x0 * TPX && wx < lv.zones[z].x1 * TPX && wx > cam - 10 && wx < cam + W + 10) { fx('snow', wx, y - 4, { n: 3, pow: 1.25, dir: d }); fx('star', wx, y - 12, { n: 1, col: ['#ffffff', '#bff0ff'] }); }
  }
  thawSeen(sc, cam, (q) => {                                             // sparks: heard when he is near
    for (let i = 0; i < q.ends.length; i++) {
      const e = q.ends[i], s = X.fr[q.z] <= 0 && thawSpark(e, G.t) > 0, far = Math.abs(e.x - p.x * S);
      if (s && !e.was) { if (far < 330) descSfx(['zap', 'vent_arc'], { vol: 0.42 * (1 - far / 360), rate: 1.2, pan: thawPan(sc, e.x) }); fx('spark', e.x + e.d * 17, q.y + 2, { n: 5, pow: 0.8, col: ['#fff6c8', '#ffb347', '#7fe4ff'] }); }
      e.was = s;
    }
  });
  // the last three seconds rise from under his feet
  const n = left > 0 && left <= 3 ? Math.ceil(left) : 9;
  if (n < V.last && alive) for (let y = Math.max(0, Math.floor((p.y + 2) / TILE)); y < lv.h; y++) {
    const q = lv.tiles[y * lv.w + tx];
    if (q === T_PUDDLE || q === T_ICE) { Pops.pop(px, py - 60, String(n), n > 2 ? '#c8f6ff' : (n > 1 ? AMBER : RED), 1); sfx('tick', { vol: 0.6, rate: 1.5 - n * 0.12 }); break; }
    if (q !== T_EMPTY) break;
  }
  V.last = n;
  return false;
}

RULES.thaw.view = {
  assets: ['rule_thaw'], build: thawBuild, update: thawUpdate, on: thawOn, mid: thawMid, front: thawFront, glow: thawGlow,
  back(g, lv, st, cam, t, sc) {                                          // before the floor: the holes in it, and what comes down behind
    thawSeen(sc, cam, (q) => {
      q.p = thawPart(st.x, q.z, q.x, q.w); q.all = !!q.p && q.p[0] <= q.x && q.p[1] >= q.x + q.w;
      if (!q.air) R(g, q.x - cam, q.y, q.w, 34, '#05080c');
      if (q.fall) thawFall(g, q, st.x, cam, t);
    });
    if (sc.thaw) thawBeacons(sc.thaw, cam, (x) => { R(g, x - 1, -20, 2, 72, '#0a0e13'); R(g, x - 7, 51, 14, 4, '#26323b'); R(g, x - 7, 51, 14, 1, '#5c6d78'); R(g, x - 5, 55, 10, 8, '#7d1424'); R(g, x - 4, 55, 8, 6, '#ff3b4e'); R(g, x - 3, 56, 2, 3, '#ffb3ba'); });
  },
  tiles(g, lv, st, cam, t, sc) {
    const X = st.x, V = sc.thaw;
    if (!V) return;
    thawSeen(sc, cam, (q) => { if (q.air) thawLine(g, q, cam, t); else thawWater(g, q, cam, t); });
    thawRime(g, X, V, cam);
    thawSeen(sc, cam, (q) => { thawIceRun(g, q, X, cam, t); });
    for (let k = 0; k < lv.thermo.length; k++) if (onScreen(lv.thermo[k].x * S - cam, 40)) thawThermo(g, lv, X, k, cam, t);
  },
  light(g, lv, st, cam, t, sc) { thawLights(lv, st.x, cam, t, sc); },
  hud(g, lv, st, cam, t, sc) {                                           // for a second the picture tube itself frosts over at the corners
    const V = sc.thaw, L = THAW_TEX && THAW_TEX.lens;
    if (!V || V.lens <= 0 || REDUCED) return;
    for (let i = 0; i < 4; i++) { g.save(); g.globalAlpha = (i & 2 ? 0.52 : 0.28) * Math.min(1, V.lens * 1.5); g.translate(i & 1 ? W : 0, i & 2 ? H : 0); g.scale(i & 1 ? -1 : 1, i & 2 ? -1 : 1); g.drawImage(L, 0, 0); g.restore(); }
    g.globalAlpha = 1;
  },
};
