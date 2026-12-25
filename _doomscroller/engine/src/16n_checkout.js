// ---------------------------------------------------------------------------
// THE CHECKOUT: the stamp level with another look (stamp.look: 'checkout').
// A supermarket till at 3 a.m. Goods ride in on a wet belt and stop above the
// scanner, each under a big price label with one sentence on it. A scans it: a
// red line runs over the label, the barcode answers, the thing goes to the bags.
// B voids it: a slip prints across it and it drops into the bin, steaming.
// Everything comes out of a freezer: the ice under the label is the time he
// has, and the display counts degrees, not money, from -18 up to 50.
// The rules, the timing and the words' places are the desk's (16g_scene_stamp.js);
// the room is painted (scene_checkout, with its named areas), the goods are not.
// ---------------------------------------------------------------------------
// ---- a tiny painter ------------------------------------------------------------------
// The goods are drawn by rule: for every point a function says how high the thing stands there, its colour and its shine.
// The painter lights that from the tube over the belt, shrinks it to true pixels and snaps it to a few shades.
const CO_N = new Float32Array(4096), coSq = Math.sqrt;
function coDist(x, y) { return coSq(x * x + y * y); }
function coStep(a, b, x) { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); }
function coNoise(x, y) {                                              // smooth, 0..1, repeats every 64
  if (!CO_N[1]) for (let i = 0; i < 4096; i++) CO_N[i] = hash01(i * 7 + 13);
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = ix & 63, b = (ix + 1) & 63, c = (iy & 63) << 6, d = ((iy + 1) & 63) << 6, p = CO_N[a + c], q = CO_N[a + d], r = p + (CO_N[b + c] - p) * u;
  return r + (q + (CO_N[b + d] - q) * u - r) * v;
}
function coFbm(x, y) { return coNoise(x, y) * 0.55 + coNoise(x * 2.1 + 9, y * 2.1) * 0.29 + coNoise(x * 4.3, y * 4.3 + 5) * 0.16; }
const CO_CELL = [0, 0, 0, 0, 0];                                      // the nearest seed: its distance, the next one's, its number, and where it lies from here
function coCells(x, y, s, jit) {
  const cx = Math.floor(x / s), cy = Math.floor(y / s);
  let d1 = 1e9, d2 = 1e9, id = 0, ux = 0, uy = 0;
  for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) {
    const n = ((cx + i) & 63) + (((cy + j) & 63) << 6), dx = (cx + i + 0.5 + ((cy + j) & 1 ? 0.5 : 0) + (CO_N[n] - 0.5) * jit) * s - x, dy = (cy + j + 0.5 + (CO_N[(n * 5 + 77) & 4095] - 0.5) * jit) * s - y, d = dx * dx + dy * dy;
    if (d < d1) { d2 = d1; d1 = d; id = n; ux = dx; uy = dy; } else if (d < d2) d2 = d;
  }
  CO_CELL[0] = coSq(d1); CO_CELL[1] = coSq(d2); CO_CELL[2] = id; CO_CELL[3] = ux; CO_CELL[4] = uy;
  return CO_CELL[0];
}
const CO_P = { a: 0, h: 0, r: 0, g: 0, b: 0, s: 0, e: 0 }, CO_BUF = {};           // one point: there or not, height, colour, shine, extra light
function coPaint(w, h, fn) {
  const w2 = w * 2, h2 = h * 2, n = w2 * h2, o = CO_P, B = CO_BUF.n >= n ? CO_BUF : Object.assign(CO_BUF, { n: n, H: new Float32Array(n), Q: new Float32Array(n), T: new Float32Array(n), C: new Float32Array(n * 5), A: new Uint8Array(n) }), Z = B.H, Q = B.Q, T = B.T, C = B.C, A = B.A, R0 = 7;
  for (let y = 0, i = 0; y < h2; y++) for (let x = 0; x < w2; x++, i++) {
    o.a = o.h = o.s = o.e = 0;
    fn((x + 0.5) / 2, (y + 0.5) / 2, o);
    A[i] = o.a; Z[i] = o.a ? o.h : 0; const k = i * 5; C[k] = o.r; C[k + 1] = o.g; C[k + 2] = o.b; C[k + 3] = o.s; C[k + 4] = o.e;
  }
  // the mean height round about: whatever lies under it is in the shade
  for (let y = 0; y < h2; y++) { let s = 0; const r = y * w2; for (let x = -R0; x < w2; x++) { if (x + R0 < w2) s += Z[r + x + R0]; if (x - R0 - 1 >= 0) s -= Z[r + x - R0 - 1]; if (x >= 0) T[r + x] = s / 15; } }
  for (let x = 0; x < w2; x++) { let s = 0; for (let y = -R0; y < h2; y++) { if (y + R0 < h2) s += T[(y + R0) * w2 + x]; if (y - R0 - 1 >= 0) s -= T[(y - R0 - 1) * w2 + x]; if (y >= 0) Q[y * w2 + x] = s / 15; } }
  const c = makeCanvas(w, h), g = c.getContext('2d'), im = g.createImageData(w, h), d = im.data, on = (X, Y) => X >= 0 && Y >= 0 && X < w2 && (Y >= h2 || A[Y * w2 + X] > 0);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let r = 0, gg = 0, b = 0, m = 0;
    for (let q = 0; q < 4; q++) {
      const X = x * 2 + (q & 1), Y = y * 2 + (q >> 1), i = Y * w2 + X;
      if (!A[i]) continue;
      const nx = (X ? Z[i - 1] : 0) - (X < w2 - 1 ? Z[i + 1] : 0), ny = (Y ? Z[i - w2] : 0) - (Y < h2 - 1 ? Z[i + w2] : Z[i]), l = 1 / coSq(nx * nx + ny * ny + 1), k = i * 5;
      const key = Math.max(0, (-0.42 * nx - 0.6 * ny + 0.68) * l), back = Math.max(0, (0.62 * nx + 0.5 * ny + 0.6) * l), ao = clamp(1 - (Q[i] - Z[i]) * 0.075, 0.35, 1.12);
      let sp = Math.max(0, (-0.226 * nx - 0.323 * ny + 0.919) * l); sp *= sp; sp *= sp; sp *= sp; sp *= sp; sp = sp * sp * C[k + 3] * 200 + C[k + 4];
      r += C[k] * (0.2 + key * 0.98 + back * 0.05) * ao + sp; gg += C[k + 1] * (0.22 + key * 0.98 + back * 0.09) * ao + sp; b += C[k + 2] * (0.27 + key * 0.96 + back * 0.2) * ao + sp; m++;
    }
    if (m < 2) continue;
    const e = (!on(x * 2, y * 2 + 3) || !on(x * 2 + 3, y * 2) ? 0.4 : (!on(x * 2, y * 2 - 2) || !on(x * 2 - 2, y * 2) ? 0.72 : 1)) / m;                 // a dark line round it, thinner on the lit side
    r *= e; gg *= e; b *= e;
    const lum = Math.max(1, r * 0.3 + gg * 0.55 + b * 0.15), z = Math.floor(lum / 17 + LDITHER[(x & 3) + ((y & 3) << 2)] * 0.034 + 0.2) * 17 / lum, j = (y * w + x) * 4;
    d[j] = r * z; d[j + 1] = gg * z; d[j + 2] = b * z; d[j + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  c.px = d;
  return c;
}
// ---- the goods ---------------------------------------------------------------------------
// Each is CO_W x CO_H; the label is stuck on it CO_UP below its top, so only the upper part has to say what it is.
const CO_W = 200, CO_H = 112, CO_UP = 77, CO_LOOSE = [15, 66, 28, 77, 184, 58, 176, 74];
function coInk(o, r, g, b, k) { const q = k || 1; o.a = 1; o.r = r * q; o.g = g * q; o.b = b * q; }
function coTint(o, r, g, b) { o.r *= r; o.g *= g; o.b *= b; }
const CO_GOODS = {
  peas(x, y, o) {
    for (let k = 0; k < 8; k += 2) { const dx = x - CO_LOOSE[k], dy = y - CO_LOOSE[k + 1], d = dx * dx + dy * dy; if (d < 39) { coInk(o, 128, 205, 62); o.h = coSq(40 - d) * 0.9; o.s = 0.5; return; } }
    const v = (y - 18) / 100, hw = 73 - 6 * Math.sin(clamp(v, 0, 1) * 3.1) + coNoise(y * 0.13, 3) * 2, u = Math.abs((x - 100) / hw);
    if (u > 1 || y < 8 + (Math.abs(mod(x, 6) - 3) > 1.4 ? 1.6 : 0)) return;
    if (y < 18) { coInk(o, 40, 128, 66); o.h = y > 15.4 ? 1.4 : 2.4 + Math.sin(x * 1.57) * 0.5; o.s = 0.3; return; }
    const fold = 1 - coStep(0.03, 0.42, v), wob = coNoise(x * 0.06 + 20, y * 0.06);
    o.h = 2 + 19 * Math.pow(coStep(0, 0.42, v), 0.7) * coSq(1 - u * u * u) + fold * 2.6 * (coNoise(x * 0.13 + 3, y * 0.03) + 0.4 * coNoise(x * 0.3, y * 0.05 + 7) - 0.7) + 5 * Math.abs(wob - 0.5); o.s = 0.6;
    const edge = 47 + 7 * Math.sin((x - 40) * 0.045) - 5 * u;
    if (y < edge) {
      const ax = (x - 100) / 32, ay = (y - 31 + ax * ax * 5) / 6.6;               // a pod on it, so nobody has to read
      if (y > edge - 3.4) coInk(o, 226, 236, 218); else if (y > edge - 6 && y < edge - 4.6) coInk(o, 150, 214, 84);
      else if (ax * ax + ay * ay < 1) { coInk(o, 104, 178, 62); for (let k = -2; k < 3; k++) { const d = coDist(x - 100 - k * 10, y - 31 + k * k * 0.5); if (d < 4.2) { coInk(o, 176, 226, 96); o.h += 1.2 - d * 0.2; } else if (d < 5.1) coInk(o, 44, 104, 34); } }
      else coInk(o, 24, 112, 54, 0.86 + 0.3 * coNoise(x * 0.1, y * 0.1));
      return;
    }
    const d = coCells(x, y, 11.4, 0.34);
    if (d < 5.9) { const q = 0.84 + CO_N[(CO_CELL[2] * 3) & 4095] * 0.34; coInk(o, 122 * q, 202 * q, 56 * q); o.h += coSq(35 - d * d) * 0.62; } else coInk(o, 38, 78, 26);
    const f = (x - 50 - 5 * Math.sin(y * 0.07)) / 3, f2 = (x - 146 - 4 * Math.sin(y * 0.09 + 2)) / 2; if (f * f < 9) o.e = 100 * Math.exp(-f * f) * coStep(0.3, 0.6, coNoise(x * 0.1, y * 0.09 + 30)); else if (f2 * f2 < 9) o.e = 70 * Math.exp(-f2 * f2) * coStep(0.4, 0.7, coNoise(x * 0.1, y * 0.12 + 12));       // clear plastic
  },
  milk(x, y, o) {
    const X = (x - 100) * 0.996 + (y - 66) * 0.087 + 100, Y = (y - 66) * 0.996 - (x - 100) * 0.087 + 60, l = 52, r = 142, u = (X - l) / (r - l);
    if (X < l || Y < 6 || X > 158) return;
    if (X > r) { const k = (X - r) / 16; if (Y < 19 + k * 18) return; if (Y > 66) coInk(o, 34, 84, 168, 0.6); else coInk(o, 150, 172, 196, 0.62 - k * 0.12); o.h = 14 - k * 13; o.s = 0.1; return; }
    if (Y < 19) { if (Y > 8 && Y < 12) coInk(o, 46, 110, 205); else coInk(o, 226, 234, 238); o.h = 12 + (Y > 17.4 ? -4 : 0) - (Math.abs(mod(Y, 4) - 2) < 0.7 ? 0.8 : 0); o.s = 0.25; return; }
    if (Y < 46) {                                                    // the slope of the roof, with its cap
      const d = coDist(X - 118, (Y - 33) * 1.08);
      o.h = 5 + (Y - 19) * 0.4; coInk(o, 206, 220, 230, d < 16 ? 0.72 : 1); o.s = 0.15;
      if (d < 12.5) { coInk(o, 40, 104, 206); o.h = 20 + (d < 9.4 ? 1.6 : 0) - (d > 11 ? (d - 11) * 3 : 0) + (d > 9.4 && d < 12.2 ? Math.sin(Math.atan2(Y - 33, X - 118) * 22) * 0.7 : 0); o.s = 0.7; }
      return;
    }
    const w = Math.abs(u * 2 - 1), wave = 70 + 6 * Math.sin(X * 0.085) + 2.4 * Math.sin(X * 0.21 + 1), dx = Math.abs(X - 97) / 9.5, dy = (Y - 60) / 12;
    o.h = 16 - (Y < 47.6 ? 1 : 0) - (w > 0.9 ? (w - 0.9) * (w - 0.9) * 260 : 0); o.s = 0.12;
    if (Y > wave) coInk(o, 38, 102, 204, 0.9 + 0.14 * coNoise(X * 0.08, Y * 0.08)); else if (Y > wave - 2.2) coInk(o, 128, 182, 238); else coInk(o, 236, 242, 244, 0.97 + 0.05 * coNoise(X * 0.2, Y * 0.2));
    if (dy > -1 && (dy < 0 ? dx < (1 + dy) * 0.95 : dx * dx + dy * dy * 1.1 < 1)) { coInk(o, 56, 128, 222); if (coDist(X - 94, Y - 62) < 2.6) coInk(o, 214, 234, 250); }
  },
  cheese(x, y, o) {
    const cx = 96, cy = 58, u = (x - cx) / 88, v = (y - cy) / 47, a = Math.atan2(v, u), rr = coDist(u, v), a0 = -0.62, a1 = 0.24, notch = a > a0 && a < a1;
    if (Math.abs(u) >= 1) return;
    if (rr < 1 && !notch) {
      const rind = coStep(0.9, 1, rr);
      coInk(o, 246, 186, 58, 0.93 + 0.12 * coFbm(x * 0.05, y * 0.08)); o.h = 26 - rind * 5; o.s = 0.4; if (rr > 0.93) coTint(o, 0.86, 0.72, 0.5);
      if (rr < 0.84) { const q = coCells(x * 0.9 + 40, y * 1.7, 30, 0.9) / 30; if (q < 0.2 && CO_N[(CO_CELL[2] * 11) & 4095] > 0.35) { o.h -= (1 - q * 5) * 4; coTint(o, 1, 0.86, 0.7); } }
      return;
    }
    // the cut: one side of it looks at us, pale and full of holes
    const k = (x - cx) / 71.6, down = y - cy + 27.3 * k;
    if (k > 0 && k <= 1 && down >= 0 && down < 24 && !(a >= a1 && rr < 1)) {
      if (k > 0.955) coInk(o, 214, 140, 40); else coInk(o, 255, 232, 150, 1.18 - down * 0.012); o.h = 15 - down * 0.06; o.s = 0.3;
      const q = coCells(x + 40, y * 1.05, 14, 0.9) / 14; if (q < 0.36 && CO_N[(CO_CELL[2] * 11) & 4095] > 0.3) { o.h -= (0.36 - q) * 11; coTint(o, 0.94, 0.78, 0.5); }
      return;
    }
    const t = (y - cy - 47 * coSq(1 - u * u)) / 24;                  // the rind below the edge
    if (t > 0 && t < 1) { coInk(o, 206, 126, 34, 1 - t * 0.35); o.h = 18 - t * 8; o.s = 0.35; }
  },
  fish(x, y, o) {
    const s = (x - 12) / 146, mid = 46 + 5 * Math.sin(s * 2.6), half = s > 0 && s < 1 ? 23 * Math.pow(Math.sin(Math.pow(s, 0.62) * 3.05), 0.8) + 2.2 : 0, ty = y - mid, dy = half ? ty / half : 9;
    if (dy > -1 && dy < 1) {
      const z = coSq(1 - dy * dy), back = coStep(0.25, -0.35, dy);
      o.h = 10 + z * 15; o.s = 0.95; coInk(o, lerp(212, 66, back), lerp(222, 120, back), lerp(226, 138, back)); if (dy > 0.45) { o.r += 14; o.g -= 6; o.b -= 6; }
      if (s > 0.235 + 0.05 * dy * dy) {
        if (dy < -0.12 && Math.sin(x * 0.42 + Math.sin(y * 0.5) * 1.3 + coNoise(x * 0.1, y * 0.2) * 3) > 0.1) coTint(o, 0.42, 0.5, 0.56);
        o.h += coCells(x, y * 1.25, 5, 0) < 2.4 ? 0.5 : -0.3; if (Math.abs(dy - 0.02 - 0.05 * Math.sin(s * 5)) < 0.035) coTint(o, 0.7, 0.72, 0.75);
      } else {
        const e = coDist(x - 33, ty + 5);
        if (Math.abs(s - 0.2 - 0.05 * dy * dy) < 0.012) { o.h -= 3; coTint(o, 0.5, 0.45, 0.45); }
        if (x < 30 && Math.abs(ty - 5 - (x - 12) * 0.12) < 0.9) { coInk(o, 40, 30, 34); o.h -= 2; }
        if (e < 6.8) { o.h += 1.5; o.s = 0.2; if (e > 5.7) coInk(o, 52, 62, 70); else if (e > 3.9) coInk(o, 236, 220, 160); else coInk(o, 10, 10, 16); if (coDist(x - 31.6, ty + 6.6) < 1.5) o.e = 210; }
      }
      if (coDist((x - 66) / 15, (ty - 9 - (x - 66) * 0.25) / 4.5) < 1) { o.h += 2; coInk(o, 176, 186, 184, Math.sin(ty * 2.4) > 0 ? 0.8 : 1); }
      return;
    }
    const k = (s - 0.94) / 0.3, up = Math.abs(ty - 1);
    if (k > 0 && k < 1 && up < 3 + k * 25 && up > (k - 0.45) * 26) { coInk(o, 118, 146, 152, Math.sin(Math.atan2(ty - 1, x - 146) * 26) > 0 ? 0.72 : 1); o.h = 10; o.s = 0.5; return; }
    if (ty < 0 && s > 0.34 && s < 0.64 && -ty < half + 9 * Math.sin((s - 0.34) * 10.3)) { coInk(o, 92, 122, 132, Math.sin(x * 1.1 + y * 0.3) > 0 ? 0.66 : 1); o.h = 9; o.s = 0.4; return; }
    // a tray of broken ice
    let ex = (x - 100) / 97, ey = (y - 62) / 54; ex *= ex; ex *= ex; ex *= ex; ey *= ey; ey *= ey; ey *= ey; const box = ex + ey;
    if (box > 1) return;
    if (box > 0.6) { coInk(o, 196, 208, 218); o.h = 9 - (box > 0.9 ? 4 : 0); o.s = 0.1; return; }
    coCells(x + coNoise(x * 0.2, y * 0.2) * 5, y + coNoise(x * 0.2 + 9, y * 0.2) * 5, 12, 1.1);
    const e = CO_CELL[1] - CO_CELL[0], q = CO_N[(CO_CELL[2] * 7) & 4095], an = q * 25;
    coInk(o, 128 + q * 70, 176 + q * 54, 206 + q * 40); o.h = 4 + q * 6 - (CO_CELL[3] * Math.cos(an) + CO_CELL[4] * Math.sin(an)) * 0.55 - (e < 1 ? 2 : 0); o.s = 1;
  },
  lolly(x, y, o) {
    const X = (x - 100) * 0.985 - (y - 52) * 0.17 + 100, Y = (y - 52) * 0.985 + (x - 100) * 0.17, ay = Math.abs(Y);
    const q = X < 42 ? coDist((42 - X) / 30, Y / 29.5) : Math.max(ay / 29.5, X > 132 ? coDist((X - 132) / 9, Math.max(0, ay - 20) / 9.5) : 0);
    if (q < 1) {
      const z = coSq(1 - q * q * q), gv = Math.abs(ay - 10), deep = 0.68 + 0.46 * coFbm(X * 0.05, Y * 0.07 + 9);
      o.h = 8 + 15 * z - (X > 24 && X < 128 && gv < 3.4 ? (1 - gv / 3.4) * 3.6 : 0) + coNoise(X * 0.16, Y * 0.16 + 9) * 1.6; o.s = 1;
      if (q > 0.88) coInk(o, 236, 46, 56); else coInk(o, 218 * deep, 12 + 26 * (1 - z), 30 + 22 * (1 - z));
      return;
    }
    if (X >= 138 && X < 194 && ay < 7.2 - Math.max(0, X - 189) * 0.8) { coInk(o, 216, 172, 112, 0.88 + 0.16 * coNoise(X * 0.05, Y * 0.9 + 60)); if (X < 147) coTint(o, 0.9, 0.5, 0.5); o.h = 5 + 2 * coSq(1 - ay * ay / 55); o.s = 0.1; }
  },
  box(x, y, o) {
    const X = (x - 100) * 0.998 + (y - 63) * 0.05 + 100, Y = (y - 63) * 0.998 - (x - 100) * 0.05 + 60, ax = Math.abs(X - 100), tape = Math.abs(X - 84);
    if (ax > 76 || Y < 9) return;
    coInk(o, 178, 132, 82, 0.9 + 0.14 * coNoise(X * 0.03, Y * 0.35) + 0.08 * coNoise(X * 0.9, Y * 0.9)); o.h = 16 - (Math.abs(Y - 50) < 0.8 ? 5 : 0) - (ax > 73 ? (ax - 73) * 1.3 : 0) - (Y < 11 ? 2 : 0) + 0.12 * Math.sin(Y * 1.5); o.s = 0.05;
    if (X > 116 && X < 173 && Y > 49 - (X - 116) * 0.15 && Y < 50.8) { coInk(o, 10, 8, 12); o.h = 5; return; }        // one flap does not lie quite flat
    const wet = coStep(0.52, 0.6, coFbm(X * 0.035 + 4, Y * 0.05 + 8) + (Y - 60) * 0.006);
    if (tape < 11) { coInk(o, 206, 170, 116, 0.88 + 0.14 * coNoise(X * 0.5, Y * 0.06) - wet * 0.1); o.h += tape > 9.8 ? 0.2 : 0.8; o.s = 0.85; return; }
    if (X > 34 && X < 68 && Y > 18 && Y < 43) { coInk(o, 226, 224, 214); if (Y > 24 && Y < 40 && mod(Y - 24, 6) < 0.9 && X > 38 && X < 64) coInk(o, 150, 150, 150); o.h += 0.6; return; }                      // the label for the name. No name
    const a1 = Math.min(Math.abs(X - 128), Math.abs(X - 150)), yy = Y - 19;
    if ((yy > 0 && yy < 8 && a1 < yy * 0.9) || (yy >= 8 && yy < 18 && a1 < 2.2) || (Y > 40 && Y < 42 && X > 119 && X < 159)) coInk(o, 92, 56, 30);
    if (wet > 0) { coTint(o, 1 - wet * 0.42, 1 - wet * 0.45, 1 - wet * 0.42); o.s = wet * 0.45; }
  },
  bar(x, y, o) {                                                      // what lies between two customers
    const v = (y - 74) / 13;
    if (x < 8 || x > 192 || Math.abs(v) > 1) return;
    if (x < 17 || x > 183) coInk(o, 40, 44, 54); else if (mod(x + y, 26) < 13) coInk(o, 206, 40, 52); else coInk(o, 226, 230, 232);
    o.h = 14 - (v < -0.1 ? (-0.1 - v) * 11 : (v + 0.1) * 5); o.s = 0.5;
  },
};
// ---- made once ---------------------------------------------------------------------------
const CO_MADE = {}, CO_KINDS = ['peas', 'fish', 'milk', 'lolly', 'cheese', 'box'];
// What drips off it while it thaws: the drop, its light and its dark side.
const CO_MELT = { peas: ['#bfe8cf', '#f2fff6', '#4f8f72'], milk: ['#eef4f2', '#ffffff', '#93a9ad'], cheese: ['#ecd58a', '#fff6cf', '#9a7a34'], fish: ['#b9dcec', '#f4fcff', '#4c7f99'], lolly: ['#d3182c', '#ff8d95', '#6e0714'], box: ['#2b2036', '#7a5f96', '#0c0812'], bar: ['#bfe0ee', '#f4fcff', '#4c7f99'] };
function coSil(c, col) { const q = makeCanvas(c.width, c.height), g = q.getContext('2d'); g.drawImage(c, 0, 0); g.globalCompositeOperation = 'source-in'; R(g, 0, 0, c.width, c.height, col); return q; }
// Hoarfrost: for every pixel, how long it holds out. fn(x, y) > 0 is frozen at the start, 1 is the last to go.
function coFrost(w, h, fn) {
  const c = makeCanvas(w, h), g = c.getContext('2d'), m = new Uint8Array(w * h), n = new Uint8Array(w * h);
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
    m[i] = Math.round(clamp(fn(x, y), 0, 1) * 255); if (!m[i]) continue;
    const v = Math.abs(coNoise(x * 0.17 + 40, y * 0.17) - 0.5) + Math.abs(coNoise(x * 0.33 + y * 0.1, y * 0.29 + 20) - 0.5) * 0.5; n[i] = v < 0.07 ? 0 : (v < 0.17 ? 1 : 2);
  }
  return { c: c, g: g, im: g.createImageData(w, h), m: m, n: n, q: -1, w: w };
}
const CO_ICE = [[138, 180, 208], [184, 214, 231], [222, 238, 246]];
function coThaw(F, left) {                                            // the frost that is left, redrawn only when it has changed
  const q = Math.ceil(clamp(left, 0, 1) * 44);
  if (F.q === q) return F.c;
  F.q = q;
  const d = F.im.data, m = F.m, cut = (1 - q / 44) * 255;
  for (let i = 0, j = 0; i < m.length; i++, j += 4) {
    const v = m[i] - cut;
    if (!m[i] || v <= 0) { d[j + 3] = 0; continue; }
    const x = i % F.w, y = (i / F.w) | 0, e = v + LDITHER[(x & 3) + ((y & 3) << 2)] * 4, k = CO_ICE[Math.min(F.n[i], e > 110 ? 2 : (e > 50 ? 1 : 0))];
    d[j] = k[0]; d[j + 1] = k[1]; d[j + 2] = k[2]; d[j + 3] = e > 84 ? 238 : (e > 38 ? 176 : 92);
  }
  F.g.putImageData(F.im, 0, 0);
  return F.c;
}
function coGood(kind) {
  const c = coPaint(CO_W, CO_H, CO_GOODS[kind]), px = c.px, at = (x, y) => x >= 0 && y >= 0 && x < CO_W && (y >= CO_H || px[(y * CO_W + x) * 4 + 3] > 0), sd = kind.length * 17;
  const f = coFrost(CO_W, CO_H, (x, y) => (at(x, y) ? coFbm(x * 0.075 + sd, y * 0.1) * 1.9 - 0.86 + (at(x, y - 4) && at(x - 4, y) && at(x + 4, y) ? 0 : 0.34) - y * 0.0035 : 0));
  c.px = null;
  return (CO_MADE[kind] = { c: c, f: f, s: coSil(c, '#030406') });
}
// The label: thermal paper off a roll, cut at both ends, one black band and room for a sentence.
function coBlank() {
  const c = makeCanvas(STAMP_W, STAMP_H), g = c.getContext('2d'), w = STAMP_W, h = STAMP_H;
  R(g, 0, 2, w, h - 4, '#cbd6cd'); R(g, 0, 2, w, 1, '#e6efe8'); R(g, 0, 2, 1, h - 4, '#dbe5dd'); R(g, w - 1, 2, 1, h - 4, '#93a29a'); R(g, 0, h - 5, w, 2, '#a3b1a8');
  for (let x = 0; x < w; x += 4) { R(g, x, 0, 2, 2, '#d6e0d8'); R(g, x + 2, h - 3, 2, 2, '#93a29a'); }                    // where it was torn off
  for (let y = 4; y < h - 5; y++) { if (hash01(y * 7) > 0.72) { g.globalAlpha = 0.05 + hash01(y) * 0.06; R(g, 1, y, w - 2, 1, '#5f7c74'); } }
  for (let k = 0; k < 60; k++) { const x = hash01(k * 3) * w, y = 26 + hash01(k * 5) * 112; g.globalAlpha = 0.09; R(g, x | 0, y | 0, 3 + hash01(k * 9) * 16, 1, '#527068'); }
  g.globalAlpha = 0.2; for (let k = 0; k < 6; k++) R(g, w - 1 - (k + 1) * (k + 1), 3, 2 * k + 1, h - 8, k < 3 ? '#6d857c' : '#a9bab1'); g.globalAlpha = 1;              // it still wants to roll up
  R(g, 8, 8, w - 16, 17, '#16171d'); R(g, 8, 8, w - 16, 1, '#3a3d46'); for (let x = 9; x < w - 9; x++) if (hash01(x * 11) > 0.86) R(g, x, 9 + ((hash01(x) * 14) | 0), 1, 2, '#6b7072');       // a tired print head
  return c;
}
function coBars(g, x, y, w, h, seed, col) { g.fillStyle = col; for (let q = 0, k = 0; q < w - 3; k++) { const b = 1 + ((hash01(seed * 53 + k) * 3) | 0), s = 1 + ((hash01(seed * 31 + k * 7) * 2.6) | 0); g.fillRect(x + q, y, b, h); q += b + s; } }
function coHead(g, sc, x, y, tail) {                                   // the black band: which chain, which link, and three stars: keep it below eighteen
  txt(g, (sc.cfg.title || 'CHECKOUT') + tail, x + 15, y + 11, 'ui', '#dfe9e2', { sp: 1 });
  for (let k = 0; k < 3; k++) coStar(g, x + STAMP_W - 17 - k * 10, y + 16, '#dfe9e2');
}
function coStar(g, x, y, col) { for (let k = -3; k < 4; k++) { R(g, x + k, y, 1, 1, col); if (k) R(g, x, y + k, 1, 1, col); if (Math.abs(k) < 3) { R(g, x + k, y + k, 1, 1, col); R(g, x + k, y - k, 1, 1, col); } } }
const CO_BAR = [15, 121, 132, 14];                                    // where the barcode sits on the label
// What sentence d is stuck on. The writer may ask for something (goods: 'peas'); the rest come in turn, never the same twice running.
function coKind(sc, d) {
  const c = sc.co, next = sc.cfg.docs[sc.st.queue[0]], known = CO_KINDS.indexOf(d.goods) >= 0;
  let k = d.goods;
  for (let n = 0; !known && n < 4; n++) { k = CO_KINDS[c.goods++ % 6]; if (k !== c.last && !(next && next.goods === k)) break; }
  c.last = k; c.dealt[k] = (c.dealt[k] || 0) + 1;
  return k;
}
function coLabel(sc, i) {                                             // the finished label for sentence i, and where its words are
  if (sc.sheets[i]) return sc.sheets[i];
  const d = sc.cfg.docs[i], c = makeCanvas(STAMP_W, STAMP_H), g = c.getContext('2d'), t = stampText(sc, d), ty = 36 + Math.max(0, Math.round((4 - t.lines.length) * 7)), kind = coKind(sc, d);
  g.drawImage(CO_MADE.label, 0, 0);
  coHead(g, sc, 0, 0, ' ' + ('0' + (i * 7 % 23 + 11)).slice(-2));
  para(g, t.lines, t.x, ty, t.w, t.font, '#14121b', { lh: t.lh });
  const bar = t.lines.length < 5; if (bar) coBars(g, CO_BAR[0], CO_BAR[1], CO_BAR[2], CO_BAR[3], i + 3, '#1c1c24');
  return (sc.sheets[i] = { c: c, t: t, ty: ty, bar: bar, kind: kind, flip: sc.co.dealt[kind] % 2 === 0 });       // the second one of a kind lies the other way
}
function coSlip(word) {                                               // what the printer thinks of it
  const w = 176, h = 42, c = makeCanvas(w, h), g = c.getContext('2d');
  R(g, 3, 0, w - 6, h, '#e2eae4'); for (let y = 0; y < h; y += 4) { R(g, 1, y, 2, 2, '#e2eae4'); R(g, w - 3, y + 1, 2, 2, '#aebab3'); }
  R(g, 3, 0, w - 6, 1, '#ffffff'); R(g, 3, h - 2, w - 6, 2, '#9fada5'); R(g, 7, 4, w - 14, h - 9, '#17161d'); for (let x = 8; x < w - 8; x++) if (hash01(x * 19) > 0.8) R(g, x, 5 + ((hash01(x * 3) * 30) | 0), 1, 3, '#4d5054');
  const q = txtW(word, 'big', 4); txt(g, word, w / 2, 4 + Math.round((h - 9 - fontCap('big')) / 2), 'big', '#f1f6f2', { align: 'c', sp: 4 });
  for (let k = 0; k < 4; k++) { const o = q / 2 + 13 + k * 11; if (o < w / 2 - 12) { coStar(g, Math.round(w / 2 - o), 20, '#f1f6f2'); coStar(g, Math.round(w / 2 + o), 20, '#f1f6f2'); } }
  return c;
}
function coMake() {                                                   // one piece a frame, while the pictures load
  for (const k in CO_GOODS) if (!CO_MADE[k]) { coGood(k); return false; }
  if (CO_MADE.label) return true;
  CO_MADE.label = coBlank();
  CO_MADE.rime = coFrost(STAMP_W, STAMP_H, (x, y) => {                 // it creeps in from the edges and stops short of the words
    const e = Math.min((x + 1) * 1.65, (STAMP_W - x) * 1.3, (y + 1) * 0.85, (STAMP_H - y) * 1.1), a = Math.abs(coNoise(x * 0.11, y * 0.11) - 0.5) * 2, n = coFbm(x * 0.16 + 31, y * 0.16), reach = 9 + n * 12 + (a < 0.13 ? 9 : 0);
    return 1.02 - e / reach;
  });
  return false;
}

// ---- the till -------------------------------------------------------------------------------
STAMP_LOOKS.checkout = {
  assets: ['scene_checkout', 'stamp_parts'], pile: 'CART', kos: 'THEORIES VOIDED',
  keys: [['A', 'SCAN IT. IT HAPPENED'], ['B', 'VOID IT. I MADE IT UP']],
  says: { mine: ['NOT REAL. I WROTE THAT.', 'Nobody reported that.'], real: ['THAT ONE HAPPENED.', 'It is on the record. Refrozen, back on the belt.'], late: ['TOO SLOW.', 'It thawed on the belt. It will come round again.'] },
  enter: coEnter, make: coMake, on: coOn, anim: coAnim, draw: coDraw,
};
const CO_ROLL = 310, CO_COLD = -18, CO_WARM = 50;                     // px between two things on the belt; the degrees it starts and ends with
// Every cart is warmer than the last: the light over all, the lamp, the light on the label, the freezer window.
const CO_HEAT = [['#75838b', '#dcffe9', '#f0fff8', '#5fe8ff'], ['#7f8482', '#f0ffdc', '#fbfff0', '#8fd8c8'], ['#887a70', '#fff0c8', '#fff3e0', '#ff9a5a']];
function coEnter(sc) {
  sc.art = 'scene_checkout'; sc.inbox = false;
  const q = (k, d) => Assets.rect(sc.art, k) || d, p = q('paper', [118, 84, 244, 146]), M = Assets.meta(sc.art) || {};
  sc.co = { P: { cx: p[0] + p[2] / 2, cy: p[1] + p[3] / 2 + 7, belt: q('belt', [130, 33, 214, 180]), bin: q('shredder', [36, 60, 66, 111]), bag: q('file', [386, 110, 94, 80]), floor: q('floor', [0, 228, 114, 92]),
    scan: q('scanner', [170, 243, 132, 55]), show: q('display', [396, 53, 67, 18]), tube: q('tube', [70, 20, 341, 13]), mouth: (M.quads && M.quads.mouth) || [[36, 60], [104, 60], [102, 171], [15, 171]] },
    beam: null, slip: null, note: null, on: -1, off: -1, offLeft: 0, goods: 0, last: '', dealt: {}, move: 9, moveD: 1, roll: 0, temp: CO_COLD, hot: false, ok: 0, steam: 0, puffT: 0, dropT: 0, seq: 0, drops: [], puffs: [], print: coSlip(sc.cfg.no || 'VOID') };
}
function coHot(st) { return st.phase === 'read' && st.left < st.limit * 0.3; }
function coLeft(st) { return st.phase === 'in' || st.cur < 0 ? 1 : st.left / st.limit; }         // how much of its ice the thing on the belt still has
// The belt takes one step: what lay above the scanner goes, what comes next takes its place, and the slats go with them.
function coGo(c, sec) { c.roll += CO_ROLL; c.move = 0; c.moveD = sec; }
function coK(c) { return 1 - Math.pow(1 - clamp(c.move / c.moveD, 0, 1), 3); }
function coOn(sc, e) {
  const st = sc.st, c = sc.co, left = coLeft(st);
  switch (e[0]) {
    case 'pile': c.off = c.on; c.on = -1; c.note = { t: 0, first: st.wave === 0 && !st.deaths, again: sc.again, wave: st.wave, out: false }; coGo(c, 0.4); return false;
    case 'deal': c.off = c.on; c.on = e[1]; if (c.note) c.note.out = true; sc.again = false; coGo(c, STAMP_IN); coLabel(sc, e[1]); return true;
    case 'stamp': c.beam = { t: 0, i: e[1], pts: e[2], m: stampMult(st), good: true, left: left, bar: coLabel(sc, e[1]).bar }; return true;
    case 'shred': c.slip = { t: 0, i: e[1], pts: e[2], m: stampMult(st), good: true, left: left }; sc.hand = { t: 0 }; c.on = -1; descSfx(['void', 'shred']); return true;
    case 'wrong': sc.why = e[1]; sc.whyDoc = e[2]; c.offLeft = left;
      if (e[1] === 'mine') c.beam = { t: 0, i: e[2], m: 1, good: false }; else if (e[1] === 'real') { c.slip = { t: 0, i: e[2], m: 1, good: false, left: left }; sc.hand = { t: 0 }; descSfx(['void', 'shred']); } else { sc.sting(); sfx('melt', { vol: 0.8 }); }
      return true;
    case 'done': c.off = c.on; c.on = -1; coGo(c, 0.5); return false;
    default: return false;
  }
}
function coWin(sc, x, y, pts, m, px) {                                 // a right call: the points, and the chain. They rise beside the label (px): on it they would lie over the next sentence
  sc.pops.pop(px, 126, '+' + pts, GOLD); sc.multT = 0;
  if (m > 1) { sfx('combo', { rate: 0.9 + m * 0.1, vol: 0.7 }); fx('gold', x, y + 16, { n: 4 + m * 4 }); }
}
const CO_HIT = 0.13, CO_OFF = 0.26;                                   // the line reaches the barcode; the thing leaves the belt
function coBeep(sc, b) {
  const P = sc.co.P;
  b.hit = true;
  if (!b.good) { sc.sting(); return; }
  descSfx(['beep', 'select']); kick(2 + b.m * 0.5, 0.12); hitStop(0.03); sc.co.ok = 0.45;
  coWin(sc, P.cx + 88, P.cy + 22, b.pts, b.m, P.bag[0] + P.bag[2] / 2 + 2);
}
function coPuffAt(c, x, y, vx, vy, l, a) { if (c.puffs.length > 36) c.puffs.shift(); c.puffs.push({ x: x, y: y, vx: vx, vy: vy, t: 0, l: l, a: a, v: ++c.seq % 3 }); }
function coAnim(sc, dt) {
  const st = sc.st, c = sc.co, P = c.P, was = coK(c), read = st.phase === 'read', left = coLeft(st), n = sc.cfg.docs.length;
  c.move += dt; if (c.move >= c.moveD) c.off = -1;
  sc.run = (coK(c) - was) * CO_ROLL / Math.max(dt, 0.001) / 860; if (sc.run > 0.12) sfx('belt', { vol: Math.min(1, sc.run), rate: 1 + st.wave * 0.08 });
  if (c.note) { c.note.t += dt; if (c.note.out && c.move >= c.moveD) c.note = null; }
  sc.lamp += ((st.done ? 1.1 : 1) - sc.lamp) * Math.min(1, dt * 5);
  if (sc.multT < 9) sc.multT += dt; if (sc.heapT < 9) sc.heapT += dt; if (sc.clean > 0) sc.clean -= dt; if (c.ok > 0) c.ok -= dt; if (c.steam > 0) c.steam -= dt;
  // the total: it creeps up while a thing lies there thawing, and takes a step with every thing he is done with
  const want = lerp(CO_COLD, CO_WARM, Math.min(1, (st.answered + (read ? (1 - left) * 0.75 : 0)) / n)), d = want - c.temp;
  c.temp = Math.abs(d) < 0.06 ? want : c.temp + d * Math.min(1, dt * 6);
  coScan(sc, dt); coVoid(sc, dt); coThawing(sc, dt, read, left);
}
function coScan(sc, dt) {                                              // A: the red line, the beep, and off to the bags
  const c = sc.co, B = c.P.bag, b = c.beam;
  if (b) {
    b.t += dt;
    if (!b.hit && b.t > CO_HIT) coBeep(sc, b);
    if (b.good && b.i >= 0 && b.t >= CO_OFF) {
      const m = sc.stack.length, col = m % 2, row = (m >> 1) % 4;
      sc.fly.push({ i: b.i, t: 0, x1: B[0] + B[2] * (col ? 0.7 : 0.32) + (hash01(m * 3) - 0.5) * 9, y1: B[1] + B[3] * (0.72 - row * 0.2) + (hash01(m * 5) - 0.5) * 6, r: (hash01(m * 7) - 0.5) * 0.5, fact: sc.pendFact, left: b.left });
      sc.pendFact = null; if (c.on === b.i) c.on = -1; b.i = -1; sfx('toss', { vol: 0.5 });
    }
    if (b.t > 0.5) c.beam = null;
  }
  sc.fly = sc.fly.filter((f) => {
    f.t += dt;
    if (f.t < 0.3) return true;
    sc.stack.push({ i: f.i, x: f.x1, y: f.y1, r: f.r }); descSfx(['thump', 'land'], { vol: 0.8 }); fx('dust', f.x1, f.y1 + 14, { n: 4 });
    if (f.fact !== null && f.fact !== undefined) sc.card = uncoverFact(f.fact);
    return false;
  });
}
function coVoid(sc, dt) {                                              // B: the slip, the hand, the bin
  const c = sc.co, B = c.P.bin, s = c.slip;
  if (s) {
    s.t += dt;
    if (!s.on && s.t > 0.12) { s.on = true; kick(3, 0.2); if (s.good) coWin(sc, 158, 104, s.pts, s.m, B[0] + B[2] / 2 - 2); else sc.sting(); }
    if (s.good && !s.in && s.t > 0.55) {
      s.in = true; sc.heap++; sc.heapT = 0; c.steam = 1; kick(2, 0.15); sfx('vent_steam', { vol: 0.35, rate: 1.1 });
      for (let k = 0; k < 16; k++) { const h = hash01(c.seq * 7 + k), h2 = hash01(c.seq * 3 + k * 5); coPuffAt(c, B[0] + 2 + h * (B[2] - 8), B[1] + B[3] * (0.45 + h2 * 0.4), (h - 0.5) * 50, -34 - h2 * 74, 0.7 + h * 0.9, 0.85); }
    }
    if (s.t > 0.8) c.slip = null;
  }
  if (sc.hand) { sc.hand.t += dt; if (sc.hand.t > 0.6) sc.hand = null; }
}
function coThawing(sc, dt, read, left) {                               // the less time, the faster it drips; and the cold smokes
  const c = sc.co, P = c.P, hot = coHot(sc.st);
  if (hot && !c.hot) sfx('drip', { vol: 0.8 });
  c.hot = hot;
  if (read && c.on >= 0) {
    c.dropT += dt * lerp(1.6, 13, Math.pow(1 - left, 1.6));
    while (c.dropT > 1) {
      c.dropT -= 1; if (c.drops.length > 40) c.drops.shift();
      const front = STAMP_W * left, x = P.cx - STAMP_W / 2 + (hash01(++c.seq * 7) < 0.45 ? front + 1 : front + (STAMP_W - 6 - front) * hash01(c.seq * 3));
      c.drops.push({ x: x, y: P.cy + STAMP_H / 2 + 3, v: 20, t: 0, land: P.scan[1] + 6 + hash01(c.seq * 11) * (P.scan[3] - 12), k: coLabel(sc, c.on).kind });
    }
  }
  let m = 0;
  for (let i = 0; i < c.drops.length; i++) {
    const q = c.drops[i];
    if (q.v < 0) { q.t += dt; if (q.t < 0.36) c.drops[m++] = q; continue; }                                    // down: only its ring is left
    q.v += 760 * dt; q.y += q.v * dt; if (q.y >= q.land) { q.y = q.land; q.v = -1; fx('splash', q.x, q.y, { n: 2, pow: 0.7, col: CO_MELT[q.k].slice(0, 2) }); }
    c.drops[m++] = q;
  }
  c.drops.length = m;
  c.puffT += dt;
  if (c.puffT > 0.42) { c.puffT = 0; const h = hash01(c.seq * 5 + 1); coPuffAt(c, P.bin[0] + 14 + h * 34, P.bin[1] + P.bin[3] * 0.8, (h - 0.5) * 8, -20 - h * 14, 2.6, 0.24); if (c.on >= 0 && read && left > 0.4) coPuffAt(c, P.cx + (h < 0.5 ? -1 : 1) * (70 + h * 24), P.cy - 78, (h - 0.5) * 20, 5, 1.5, 0.3 * left); }
  let j = 0;
  for (let i = 0; i < c.puffs.length; i++) { const q = c.puffs[i]; q.t += dt; if (q.t >= q.l) continue; q.vx *= 1 - dt * 1.1; q.vy *= 1 - dt * 0.7; q.x += q.vx * dt; q.y += q.vy * dt; c.puffs[j++] = q; }
  c.puffs.length = j;
}

// ---- the picture ----------------------------------------------------------------------------
function coRoom(g, sc) {
  const c = sc.co, B = c.P.belt, im = Assets.img(sc.art);
  if (!im) { R(g, 0, 0, W, H, '#0b0e11'); R(g, B[0], B[1], B[2], B[3], '#050607'); return; }
  g.drawImage(im, 0, 0);
  const off = Math.round(mod(c.roll + CO_ROLL * coK(c), (Assets.meta(sc.art) || {}).period || 15));
  if (off) g.drawImage(im, B[0], B[1], B[2], B[3] - off, B[0], B[1] + off, B[2], B[3] - off);
}
function coBlit(g, c, x, y, s, r, a) { const ga = g.globalAlpha; g.save(); g.translate(Math.round(x), Math.round(y)); if (r) g.rotate(r); if (s !== 1) g.scale(s, s); g.globalAlpha = ga * (a === undefined ? 1 : a); g.drawImage(c, -c.width / 2, -c.height / 2); g.restore(); }
function coRime(g, x0, y0, i, left) {                                 // the frost on label i; every other one wears it the other way round
  const F = coThaw(CO_MADE.rime, left);
  if (i & 1) { g.save(); g.translate(x0 + STAMP_W, y0); g.scale(-1, 1); g.drawImage(F, 0, 0); g.restore(); } else g.drawImage(F, x0, y0);
}
// The thing itself. x, y: its top left corner; dx, dy: how far its shadow falls; ice: how solid the frost is.
function coPiece(g, L, x, y, left, dx, dy, ice) {
  const M = CO_MADE[L.kind], ga = g.globalAlpha;
  if (L.flip) { g.save(); g.translate(x * 2 + CO_W, 0); g.scale(-1, 1); dx = -dx; }
  g.globalAlpha = ga * 0.48; g.drawImage(M.s, x + dx, y + dy); g.globalAlpha = ga; g.drawImage(M.c, x, y);
  if (left > 0) { g.globalAlpha = ga * ice; g.drawImage(coThaw(M.f, left), x, y); }
  if (L.flip) g.restore();
  g.globalAlpha = ga;
}
// A thing with its label stuck on it. x0, y0: the label's top left corner. left: how much of the ice is still there.
function coThing(g, sc, i, x0, y0, left, wet) {
  const L = coLabel(sc, i);
  coPiece(g, L, x0 + 22, y0 - CO_UP, left, 6, 8, 1);
  g.globalAlpha = 0.5; R(g, x0 + 5, y0 + 66, STAMP_W - 2, STAMP_H - 61, '#030406'); R(g, x0 + STAMP_W, y0 + 7, 3, 60, '#030406'); g.globalAlpha = 0.45; R(g, x0 + 4, y0 - 2, STAMP_W - 8, 2, '#030406'); g.globalAlpha = 1;
  g.drawImage(L.c, x0, y0);
  if (wet) coRuns(g, x0, y0, i, left);
  coRime(g, x0, y0, i, left);
}
function coRuns(g, x0, y0, i, left) {                                 // meltwater finding its way down the paper
  for (let k = 0; k < 8; k++) {
    const go = 0.92 - k * 0.11, q = clamp((go - left) / 0.17, 0, 1), x = 8 + mod(hash01(k * 13 + i * 5) * 230 + k * 61, STAMP_W - 18);
    if (q <= 0) continue;
    const y = 4 + q * (STAMP_H - 8), dry = clamp((go - 0.17 - left) / 0.3, 0, 1);
    g.fillStyle = '#4d7274'; g.globalAlpha = 0.2 * (1 - dry * 0.6);
    for (let r = 4; r < y; r += 6) g.fillRect(Math.round(x0 + x + Math.sin(r * 0.09 + k) * 2), y0 + r, 2, 6);
    g.globalAlpha = 1;
    if (q < 1) { const hx = Math.round(x0 + x + Math.sin(y * 0.09 + k) * 2), hy = Math.round(y0 + y); R(g, hx - 1, hy - 3, 4, 5, '#7fa3a6'); R(g, hx, hy - 4, 2, 7, '#7fa3a6'); R(g, hx, hy - 2, 1, 2, '#ffffff'); R(g, hx, hy + 2, 3, 1, '#4d7274'); }
  }
}
// The ledge of ice under the label. What is left of it is the time he has: it goes from the right, drop by drop.
const CO_COLD3 = ['#eefaff', '#b9dff0', '#86bdd8'], CO_WARM3 = ['#ffe3e6', '#ff9aa4', '#ff9aa4'];
function coSpike(g, i, x, y, room, col) {                             // icicle number i, thinner the less ice there is behind it
  const n = Math.round((5 + hash01(i * 13 + 5) * 9 + (i % 4 === 1 ? 4 : 0)) * clamp(room / 30, 0.2, 1)), w = Math.min(7, room);
  for (let r = 0; r < n; r++) { const q = Math.max(1, Math.round(w * (1 - r / n))); R(g, x + ((w - q) >> 1), y + r, q, 1, col[r < 3 ? 0 : (r < n * 0.6 ? 1 : 2)]); }
  if (n > 5) R(g, x + 2, y + 1, 1, n - 4, '#ffffff');
}
function coLedge(g, sc, x0, y) {
  const st = sc.st, w = STAMP_W, n = Math.round(w * coLeft(st)), hot = coHot(st), col = hot && maBlink(8) ? CO_WARM3 : CO_COLD3, whole = Math.max(0, Math.floor((n - 30) / 7));
  g.globalAlpha = 0.5; for (let q = n - (n % 5); q < w; q += 5) R(g, x0 + q, y + 1, 2, 1, '#5c7a86'); g.globalAlpha = 1;
  if (!CO_MADE.ledge) { const c = CO_MADE.ledge = makeCanvas(w, 20), q = c.getContext('2d'); for (let i = 0; i * 7 < w; i++) coSpike(q, i, i * 7, 0, 99, CO_COLD3); }
  if (col === CO_COLD3) { if (whole) g.drawImage(CO_MADE.ledge, 0, 0, whole * 7, 20, x0, y, whole * 7, 20); } else for (let i = 0; i < whole; i++) coSpike(g, i, x0 + i * 7, y, 99, col);
  for (let i = whole; i * 7 < n; i++) coSpike(g, i, x0 + i * 7, y, n - i * 7, col);
  R(g, x0, y - 3, n, 3, '#f4fcff'); R(g, x0, y - 3, n, 1, '#ffffff'); R(g, x0, y, n, 1, '#cfeaf6');
  if (st.phase === 'read') { glow(g, x0 + n, y + 2, hot ? 32 : 22, hot ? '#ff4a5c' : '#8fe0ff', 0.7); R(g, x0 + n - 1, y - 1, 4, 5, '#ffffff'); R(g, x0 + n, y + 4, 2, 2, '#bfe9ff'); }
}
function coNote(g, sc, x0, y0) {                                      // between two carts: his rules, or what comes next
  const N = sc.co.note, n = Math.max(0, Math.round((N.t - 0.35) * 46)), M = CO_MADE.bar, pile = sc.look.pile, mid = x0 + STAMP_W / 2;
  g.globalAlpha = 0.5; g.drawImage(M.s, x0 + 28, y0 - CO_UP + 8); R(g, x0 + 5, y0 + 7, STAMP_W - 2, STAMP_H - 2, '#030406'); g.globalAlpha = 1;
  g.drawImage(M.c, x0 + 22, y0 - CO_UP); g.drawImage(CO_MADE.label, x0, y0); coHead(g, sc, x0, y0, '');
  if (N.first) stampRule(g, x0 + 22, y0 + 9, n);
  else { txt(g, N.again ? 'AGAIN.' : pile + ' ' + (N.wave + 1) + ' OF ' + sc.st.piles.length, mid, y0 + 42, 'scrawl', '#d81f38', { align: 'c', n: n }); txt(g, N.again ? 'SAME ' + pile + '.' : (N.wave > 1 ? 'LAST ONE.' : 'WARMER.'), mid, y0 + 94, 'hand', '#1b1526', { align: 'c', n: Math.max(0, n - 10) }); }
  coRime(g, x0, y0, 0, 0.6);
}
function coBack(g, sc, x0, y0) {                                      // it was real after all: half the slip is still on it, and he has struck it out
  const q = sc.co.print;
  g.save(); g.translate(x0 + 186, y0 + STAMP_H - 24); g.rotate(-0.08);
  g.globalAlpha = 0.4; R(g, -46, -16, 96, 42, '#030406'); g.globalAlpha = 1; g.drawImage(q, 0, 0, 98, 42, -50, -21, 98, 42); for (let k = 0; k < 42; k += 3) R(g, 47 - ((hash01(k) * 6) | 0), -21 + k, 7, 3, k & 1 ? '#c3cec7' : '#e2eae4');
  for (let k = 0; k < 92; k += 2) { const y = Math.sin(k * 0.12) * 2 - k * 0.09; R(g, -44 + k, y + 2, 3, 4, '#e0263c'); R(g, -40 + k * 0.94, 9 - k * 0.16 + Math.sin(k * 0.2), 3, 3, '#e0263c'); }
  [[-62, -12], [38, -4]].forEach((t) => { g.globalAlpha = 0.62; R(g, t[0], t[1], 26, 14, '#d3dcb4'); g.globalAlpha = 0.8; R(g, t[0], t[1], 26, 1, '#f8fbe6'); R(g, t[0], t[1] + 13, 26, 1, '#8f9a78'); });
  g.restore(); g.globalAlpha = 1;
}
function coOnBelt(g, sc) {
  const st = sc.st, c = sc.co, P = c.P, k = coK(c), late = coHot(st) && !REDUCED && maBlink(22) ? 1 : 0, x0 = P.cx - STAMP_W / 2, y1 = P.cy - STAMP_H / 2, y0 = y1 + Math.round((k - 1) * CO_ROLL), out = y1 + Math.round(k * CO_ROLL), i = c.on;
  if (c.note) coNote(g, sc, x0, c.note.out ? out : y0);
  if (c.off >= 0) coThing(g, sc, c.off, x0, out, c.offLeft, false);
  if (i < 0 || (c.slip && c.slip.i === i)) return;
  coThing(g, sc, i, x0 + late, y0, coLeft(st), true);
  if (st.taped[i]) coBack(g, sc, x0 + late, y0);
  if (st.phase !== 'why') coLedge(g, sc, x0, y0 + STAMP_H - 2);
  g.save(); g.translate(0, P.cy - STAMP_Y);                            // his own hand, where it is on the desk
  if (st.phase === 'read') sc.drawTell(g, i, coLabel(sc, i)); else if (st.phase === 'why' && sc.why === 'mine' && (!c.beam || c.beam.hit)) sc.drawMine(g, coLabel(sc, i));
  g.restore();
}
function coMini(sc, i) {                                              // what it looks like among the bags
  const L = coLabel(sc, i);
  if (L.mini) return L.mini;
  const w = CO_W * 0.4, h = Math.round(CO_H * 0.4), m = L.mini = makeCanvas(w, h), g = m.getContext('2d'), x = w / 2 - 15;
  g.save(); g.imageSmoothingEnabled = true; if (L.flip) { g.translate(w, 0); g.scale(-1, 1); } g.drawImage(CO_MADE[L.kind].c, 0, 0, w, h); g.restore();
  R(g, x, h - 19, 30, 17, '#c3cec7'); R(g, x, h - 19, 30, 1, '#e6efe8'); R(g, x + 2, h - 17, 26, 3, '#1c1c24'); R(g, x + 2, h - 12, 22, 1, '#4a4a55'); R(g, x + 2, h - 10, 17, 1, '#4a4a55'); coBars(g, x + 2, h - 7, 20, 4, i, '#1c1c24');
  L.miniS = coSil(m, '#030406');
  return m;
}
function coSides(g, sc) {                                             // the goods on the bags, the slips on the floor
  const c = sc.co, F = c.P.floor, n = Math.min(7, sc.heap);
  sc.stack.forEach((q) => { const m = coMini(sc, q.i); coBlit(g, coLabel(sc, q.i).miniS, q.x + 3, q.y + 4, 1, q.r, 0.5); coBlit(g, m, q.x, q.y, 1, q.r); });
  if (n) coPool(g, F[0] + F[2] * 0.55, F[1] + F[3] * 0.52, 22 + n * 4, 7 + n, CO_MELT.fish, 0.42);
  for (let i = 0; i < n; i++) { const drop = i === n - 1 && sc.heapT < 0.12 ? (0.12 - sc.heapT) * 120 : 0; coBlit(g, c.print, F[0] + 28 + hash01(i * 17 + 3) * 60, F[1] + 24 + hash01(i * 23 + 1) * 36 - drop, 0.34, hash01(i * 5) * 2.2 - 1.1); }
}
function coPool(g, x, y, rx, ry, m, a) {                              // a puddle: a skin of water, a lit upper rim, two glints
  x = Math.round(x); y = Math.round(y); ry = Math.max(2, Math.round(ry));
  const wide = (r) => (Math.abs(r) > ry ? 0 : Math.round(rx * Math.sqrt(1 - (r / (ry + 0.6)) * (r / (ry + 0.6))) * (0.84 + 0.32 * coNoise(r * 0.45 + x, 7))));
  for (let r = -ry; r <= ry; r++) {
    const w = wide(r), up = wide(r - 1), dn = wide(r + 1), k = Math.round(rx * 0.1 * coNoise(r * 0.7, y));
    g.globalAlpha = a * 0.34; R(g, x - w + k, y + r, w * 2, 1, m[0]); g.globalAlpha = a * 0.5; R(g, x - w + k + 3, y + r, Math.max(0, w * 2 - 6), 1, m[2]);
    g.globalAlpha = a * 0.9; if (w > up) { R(g, x - w + k, y + r, w - up, 1, m[0]); R(g, x + up + k, y + r, w - up, 1, m[0]); } if (w > dn) { g.globalAlpha = a * 0.45; R(g, x - w + k, y + r, w - dn, 1, m[0]); R(g, x + dn + k, y + r, w - dn, 1, m[1]); }
  }
  g.globalAlpha = a; if (rx > 14) { for (let k = 0; k < 3; k++) R(g, x - Math.round(rx * 0.52) + k * 4, y - Math.round(ry * 0.45) + k, Math.max(1, Math.round(rx * 0.26) - k * 2), 1, m[1]); R(g, x + Math.round(rx * 0.28), y + Math.round(ry * 0.4), Math.round(rx * 0.26), 1, m[0]); }
  g.globalAlpha = 1;
}
function coFlights(g, sc) {
  const c = sc.co, P = c.P, hw = STAMP_W / 2, hh = STAMP_H / 2;
  sc.fly.forEach((f) => {                                             // to the bags: the thing grows small, its label smaller still
    const k = ease(f.t / 0.3), L = coLabel(sc, f.i), up = Math.sin(k * Math.PI) * 34, x = lerp(P.cx, f.x1, k), y = lerp(P.cy - hh - CO_UP + CO_H / 2, f.y1, k) - up, s = lerp(1, 0.4, k), r = f.r * k - 0.25 * Math.sin(k * 3);
    const z = lerp(1, 0.13, k);
    g.save(); g.translate(Math.round(x), Math.round(y)); g.rotate(r); g.scale(s, s); coPiece(g, L, -CO_W / 2, -CO_H / 2, f.left, 6, 9, 1 - k); g.restore();
    g.save(); g.translate(Math.round(x), Math.round(lerp(P.cy, f.y1 + 10, k) - up)); g.rotate(r); g.scale(z, z); g.drawImage(L.c, -hw, -hh); g.globalAlpha = 1 - k; coRime(g, -hw, -hh, f.i, f.left); g.restore();
  });
  const s = c.slip;
  if (!s || (s.good && s.t > 0.57)) return;
  // to the bin: the slip prints, then the hand sweeps the lot over the edge. One that was real slips back
  const L = coLabel(sc, s.i), pr = clamp(s.t / 0.12, 0, 1), k = clamp((s.t - 0.14) / 0.42, 0, 1), q = s.good ? k * k * (2 - k) : (s.t < 0.3 ? ease((s.t - 0.12) / 0.18) * 0.3 : 0.3 * (1 - ease((s.t - 0.3) / 0.34)));
  const x = lerp(P.cx, P.bin[0] + P.bin[2] * 0.42, q), y = lerp(P.cy, P.bin[1] + P.bin[3] * 0.68, q) - Math.sin(q * Math.PI) * (s.good ? 26 : 8), z = s.good ? lerp(1, 0.2, q * q) : 1, w = Math.round(c.print.width * pr);
  g.save();
  if (s.good && q > 0.72) { g.beginPath(); P.mouth.forEach((p, i) => (i ? g.lineTo(p[0], p[1] - (i < 2 ? 60 : 0)) : g.moveTo(p[0], p[1] - 60))); g.closePath(); g.clip(); }                 // past the edge of the bin nothing of it is seen
  g.translate(Math.round(x), Math.round(y)); g.rotate(s.good ? -1.1 * q * q : -0.12 * q); g.scale(z, z);
  coPiece(g, L, -100, -hh - CO_UP, s.left, 6, 8, 1); g.globalAlpha = 0.45; R(g, -hw + 6, -hh + 8, STAMP_W - 2, STAMP_H - 2, '#030406'); g.globalAlpha = 1; g.drawImage(L.c, -hw, -hh); coRime(g, -hw, -hh, s.i, s.left);
  g.rotate(-0.13); g.globalAlpha = 0.45; R(g, -66, -10, w, 42, '#030406'); g.globalAlpha = 1; g.drawImage(c.print, 0, 0, w, 42, -70, -17, w, 42); if (pr < 1) R(g, -70 + w, -19, 3, 46, '#ffffff');
  g.restore();
}
function coHands(g, sc) {                                             // the left hand that feeds the shredder on the desk
  const k = sc.skin || (sc.skin = stampSkin(G.hero.id)), h = sc.hand;
  if (!h) return;
  const q = h.t < 0.1 ? h.t / 0.1 : 1, m = ease((h.t - 0.12) / 0.3), o = clamp((h.t - 0.4) / 0.2, 0, 1), x = lerp(lerp(-70, 152, q), 96, m) - o * 190, y = lerp(lerp(340, 214, q), 164, m) + o * 150;
  drawPart(g, k, 'hand', x + 7, y + 10, { sil: '#05030a', a: 0.35 }); drawPart(g, k, 'hand', x, y);
}
// Seven bars to a digit, the unlit ones just visible.
const CO_SEG = { 0: 63, 1: 6, 2: 91, 3: 79, 4: 102, 5: 109, 6: 125, 7: 7, 8: 127, 9: 111 }, CO_SEGS = [[1, 0, 6, 2], [6, 1, 2, 6], [6, 7, 2, 6], [1, 12, 6, 2], [0, 7, 2, 6], [0, 1, 2, 6], [1, 6, 6, 2]];
function coDigit(g, ch, x, y, on, off) { const b = CO_SEG[ch] || 0; for (let k = 0; k < 7; k++) { const q = CO_SEGS[k]; R(g, x + q[0], y + q[1], q[2], q[3], b >> k & 1 ? on : off); } }
function coBad(sc) { const c = sc.co; return sc.st.phase === 'why' && !sc.st.done && (sc.why === 'late' || (sc.why === 'mine' ? !c.beam || c.beam.hit : !c.slip || c.slip.on)); }
function coTemp(v) { return v < 0 ? ['#7dffd9', '#0a2522', '#03110f'] : (v < 28 ? ['#ffd35a', '#2a2208', '#110d03'] : ['#ff7a4a', '#33130a', '#140603']); }          // its colour, the unlit bars, the glass
function coShow(g, sc) {                                              // the customer's display: degrees, or a cry for help
  const c = sc.co, D = c.P.show, st = sc.st, w = D[2], h = D[3], v = Math.round(c.temp * 10) / 10, q = coTemp(v);
  if (coBad(sc)) { const s = (st.pt % 1) < 0.5 ? 'CALL' : 'MANAGER'; R(g, D[0], D[1], w, h, maBlink(5) ? '#5a0a14' : '#2a0509'); txt(g, s, D[0] + (w >> 1), D[1] + Math.round((h - fontCap('ui')) / 2), 'ui', '#ffd9dc', { align: 'c', sp: s.length > 5 ? 0 : 2 }); return; }
  const s = Math.abs(v).toFixed(1), on = c.ok > 0 && maBlink(14) ? '#ffffff' : q[0], y = D[1] + ((h - 14) >> 1);
  let x = D[0] + w - 17;                                               // set from the right, like money
  R(g, D[0], D[1], w, h, q[2]); R(g, x + 2, y, 4, 4, on); R(g, x + 3, y + 1, 2, 2, q[2]); R(g, x + 8, y + 4, 5, 2, on); R(g, x + 8, y + 4, 2, 10, on); R(g, x + 8, y + 12, 5, 2, on);
  x -= 9; coDigit(g, s[s.length - 1], x, y, on, q[1]); x -= 4; R(g, x, y + 12, 2, 2, on);
  for (let k = s.length - 3, n = 0; n < 2; k--, n++) { x -= 10; coDigit(g, k >= 0 ? s[k] : ' ', x, y, on, q[1]); }
  if (v < 0) R(g, x - 8, y + 6, 6, 2, on);
}
function coBill(g, sc) {                                              // everything scanned: the bill, in degrees
  const D = sc.co.P.show, full = 158, h = Math.min(full, Math.round((sc.endT - 0.25) * 190)), x = D[0] + 10, y = D[1] + D[3] + 9, w = 52;
  if (!sc.st.done || h < 4) return;
  g.save(); g.beginPath(); g.rect(x - 2, y, w + 10, h); g.clip();
  g.globalAlpha = 0.5; R(g, x + 5, y, w, h, '#030406'); g.globalAlpha = 1; R(g, x, y, w, h - 2, '#cbd6cd'); R(g, x, y, 1, h, '#e6efe8'); R(g, x + w - 1, y, 1, h, '#93a29a');
  for (let k = 0; k < 14; k++) { const n = 10 + hash01(k * 5) * 16; R(g, x + 5, y + 8 + k * 8, n, 2, '#4b4d58'); R(g, x + w - 14, y + 8 + k * 8, 9, 2, '#4b4d58'); }
  R(g, x + 5, y + 122, w - 10, 1, '#1c1c24'); R(g, x + 5, y + 124, w - 10, 1, '#1c1c24'); txt(g, 'C', x + w - 6, y + 132, 'ui', '#c41c30', { align: 'r' }); R(g, x + w - 19, y + 132, 4, 4, '#c41c30'); R(g, x + w - 18, y + 133, 2, 2, '#cbd6cd'); txt(g, String(Math.round(sc.co.temp)), x + w - 21, y + 132, 'ui', '#c41c30', { align: 'r' });
  g.restore(); for (let k = 0; k < w; k += 4) R(g, x + k, y + h - 2, 2, 3, '#cbd6cd');
}
// The lamp stutters now and then, as they do.
function coBuzz() { return !REDUCED && hash01(Math.floor(G.t * 11) * 7) > 0.965 ? 0.66 : 1; }
function coLight(g, sc) {
  const st = sc.st, c = sc.co, P = c.P, q = CO_HEAT[Math.min(2, st.wave)], m = stampMult(st), f = sc.lamp * coBuzz(), b = c.beam, red = b ? clamp(1 - Math.abs(b.t - CO_HIT) / 0.2, 0, 1) : 0, S0 = P.scan;
  Light.begin(q[0]);
  Light.point(P.cx, 60, 300, q[1], 0.75 * f); Light.point(P.cx, P.cy, 260, coHot(st) ? '#ffe2dc' : q[2], 0.95 * f); Light.point(P.cx, P.cy, 200, q[2], 0.7 * f);
  Light.point(2, 80, 130, q[3], 0.5); Light.point(P.bag[0] + 44, P.bag[1] + 44, 110, '#ffe2b4', 0.42 * f); Light.point(S0[0] + S0[2] / 2, S0[1] + S0[3] / 2, 100, '#ff3a4a', 0.35 + red * 0.6 + (coBad(sc) && maBlink(5) ? 0.4 : 0));
  if (c.steam > 0) Light.point(P.bin[0] + 30, P.bin[1] + 60, 110, '#a9e8f4', 0.6 * c.steam); if (m > 1) Light.point(P.cx, P.cy, 240, '#ffd98a', 0.1 * m);
  maLightEnd(g);
}
// What shines by itself, after the light: the lamp (over whatever rides under it), the display, the scanner.
function coGlow(g, sc) {
  const st = sc.st, c = sc.co, P = c.P, S0 = P.scan, T = P.tube, D = P.show, f = clamp(sc.lamp * coBuzz(), 0, 1.1), bad = coBad(sc), heat = Math.min(2, st.wave), im = Assets.img(sc.art), col = CO_HEAT[heat][1];
  if (im) g.drawImage(im, T[0], T[1], T[2], T[3], T[0], T[1], T[2], T[3]);
  if (f < 1) { g.globalAlpha = 0.85 * (1 - f); R(g, T[0], T[1], T[2], T[3], '#04060a'); g.globalAlpha = 1; }
  for (let k = -2; k < 3; k++) glow(g, P.cx + k * 52 - 6, T[1] + 6, 44, col, 0.2 * f);
  maAdd(g, 0.08 * f, () => g.drawImage(maBeam(250, 150, col), P.cx - 125, T[1] + 10));
  if (heat > 1) glow(g, 0, 70, 90, '#ff6a2a', 0.3);
  coShow(g, sc); glow(g, D[0] + D[2] / 2, D[1] + D[3] / 2, 46, bad ? '#ff3b4e' : coTemp(c.temp)[0], bad && maBlink(5) ? 0.45 : 0.2);
  // two lines wait in the glass
  const w = REDUCED ? 0 : Math.sin(G.t * 5.2) * 2, L = c.beam;
  g.save(); g.beginPath(); g.rect(S0[0], S0[1], S0[2], S0[3]); g.clip(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = L ? 0.9 : 0.42;
  R(g, S0[0], Math.round(S0[1] + S0[3] * 0.62 + w), S0[2], 1, '#ff3a4a'); R(g, Math.round(S0[0] + S0[2] / 2 - w * 3), S0[1], 1, S0[3], '#ff3a4a'); g.restore();
  if (L) coLaser(g, sc, L);
}
let CO_BAND = null;
function coLaser(g, sc, b) {                                          // it runs down the label to the barcode, and the barcode answers
  const P = sc.co.P, S0 = P.scan, x0 = P.cx - STAMP_W / 2, y0 = P.cy - STAMP_H / 2, by = y0 + CO_BAR[1] + 7, a = b.t < CO_OFF ? 1 : clamp(1 - (b.t - CO_OFF) / 0.06, 0, 1), y = Math.round(lerp(y0 - 6, by, ease(b.t / CO_HIT))), gx = S0[0] + S0[2] / 2, hit = b.t > CO_HIT;
  if (a <= 0) return;
  if (!CO_BAND) { const c = CO_BAND = makeCanvas(STAMP_W + 12, 40), q = c.getContext('2d'); for (let r = 0; r < 40; r += 2) for (let x = 0; x < c.width; x += 2) { const v = Math.pow(r / 40, 2) * 6, k = Math.floor(v) + ((v % 1) * 16 > LDITHER[((x >> 1) & 3) + (((r >> 1) & 3) << 2)] ? 1 : 0); if (k > 0) { q.globalAlpha = k / 6; R(q, x, r, 2, 2, '#ff2a3c'); } } }
  maAdd(g, 0.09 * a, () => { g.fillStyle = '#ff2a3c'; for (let q = 0; q < 3; q++) { g.beginPath(); g.moveTo(gx - 26 + q * 9, S0[1] + 30); g.lineTo(gx + 26 - q * 9, S0[1] + 30); g.lineTo(x0 + STAMP_W + 6 - q * 26, y); g.lineTo(x0 - 6 + q * 26, y); g.closePath(); g.fill(); } });
  g.save(); g.beginPath(); g.rect(0, y0 - 60, W, H); g.clip(); maAdd(g, 0.62 * a * (hit ? 0.5 : 1), () => g.drawImage(CO_BAND, x0 - 6, y - 40)); g.restore();
  if (hit && b.bar && b.t < CO_OFF) {                                 // white, red, white: the bars themselves light up and jump out
    const q = clamp((b.t - CO_HIT) / (CO_OFF - CO_HIT), 0, 1), s = 1 + q * 0.6, w = Math.round(CO_BAR[2] * s), h = Math.round((CO_BAR[3] + 6) * s), bx = x0 + CO_BAR[0] + CO_BAR[2] / 2;
    R(g, x0 + CO_BAR[0] - 5, by - 11, CO_BAR[2] + 10, 22, maBlink(26) ? '#ffffff' : '#ff4a5c'); coBars(g, x0 + CO_BAR[0], by - 7, CO_BAR[2], CO_BAR[3], b.i < 0 ? 3 : b.i + 3, '#1c0408');
    maAdd(g, 0.9 * (1 - q), () => coBars(g, Math.round(bx - w / 2), Math.round(by - h / 2), w, h, b.i < 0 ? 3 : b.i + 3, '#ff6a74')); glow(g, bx, by, 80, '#ff5a6a', 0.7 * (1 - q));
  }
  g.globalAlpha = a; R(g, x0 - 8, y - 1, STAMP_W + 16, 3, '#ff2a3c'); R(g, x0 - 4, y, STAMP_W + 8, 1, '#ffe9e6'); g.globalAlpha = 1;
  glow(g, x0 - 6, y, 26, '#ff2a3c', 0.8 * a); glow(g, x0 + STAMP_W + 6, y, 26, '#ff2a3c', 0.8 * a);
}
const CO_PUFF = {}, CO_PUFFS = [11, 16, 22, 30];
function coPuff(r, v) {                                               // a ball of cold steam, made once per size
  const key = r * 4 + v;
  if (CO_PUFF[key]) return CO_PUFF[key];
  const n = r * 2, c = CO_PUFF[key] = makeCanvas(n, n), g = c.getContext('2d'), im = g.createImageData(n, n), d = im.data;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const dx = (x + 0.5 - r) / r, dy = (y + 0.5 - r) / r, e = clamp((1 - Math.sqrt(dx * dx + dy * dy)) * 2 - coFbm(x * 3 / r + v * 9, y * 3 / r) * 1.5 + 0.25, 0, 1) * 4, k = Math.floor(e) + ((e % 1) * 16 > LDITHER[(x & 3) + ((y & 3) << 2)] ? 1 : 0), l = clamp(0.55 - dx * 0.25 - dy * 0.4, 0, 1), i = (y * n + x) * 4;
    d[i] = 92 + 132 * l; d[i + 1] = 128 + 116 * l; d[i + 2] = 140 + 108 * l; d[i + 3] = Math.min(4, k) * 52;
  }
  g.putImageData(im, 0, 0);
  return c;
}
function coAir(g, sc) {                                               // steam, drops and what glitters
  const c = sc.co, P = c.P, st = sc.st;
  for (let i = 0; i < c.puffs.length; i++) { const q = c.puffs[i], k = q.t / q.l, s = coPuff(CO_PUFFS[Math.min(3, Math.floor(k * 4))], q.v); g.globalAlpha = q.a * Math.sin(Math.pow(k, 0.6) * Math.PI); g.drawImage(s, Math.round(q.x - s.width / 2), Math.round(q.y - s.height / 2)); }
  g.globalAlpha = 1;
  for (let i = 0; i < c.drops.length; i++) {
    const q = c.drops[i], m = CO_MELT[q.k], x = Math.round(q.x), y = Math.round(q.y);
    if (q.v < 0) { const r = 2 + q.t * 26; g.globalAlpha = 0.7 * (1 - q.t / 0.36); g.strokeStyle = m[0]; g.lineWidth = 1; g.beginPath(); g.ellipse(x + 0.5, y + 0.5, r, r * 0.42, 0, 0, 6.2832); g.stroke(); g.globalAlpha = 1; continue; }
    R(g, x, y - 5, 1, 3, m[0]); R(g, x - 1, y - 3, 3, 4, m[0]); R(g, x - 1, y - 2, 1, 2, m[1]); R(g, x, y + 1, 1, 1, m[2]);
  }
  if (c.on >= 0 && c.move >= c.moveD && !REDUCED) {                    // frost catches the lamp here and there
    const L = coLabel(sc, c.on), M = CO_MADE[L.kind].f, cut = (1 - coLeft(st)) * 255;
    // what thaws, wakes: two lights in the gap of the box, for whoever waits long enough
    if (L.kind === 'box' && cut > 90 && G.t % 2.7 > 0.14) for (let k = 0; k < 2; k++) { const x = 154 + k * 7 + (G.t % 5.4 > 3 ? 2 : 0); R(g, P.cx - 100 + (L.flip ? CO_W - 2 - x : x), P.cy - STAMP_H / 2 - CO_UP + 51, 2, 2, '#e8b04a'); }
    for (let k = 0; k < 6; k++) {
      const t = G.t * 1.7 + k / 6, n = Math.floor(t) * 6 + k, x = (hash01(n * 3) * CO_W) | 0, y = 26 + ((hash01(n * 5) * 52) | 0), r = Math.round(Math.sin((t % 1) * Math.PI) * 3), gx = P.cx - 100 + (L.flip ? CO_W - 1 - x : x), gy = P.cy - STAMP_H / 2 - CO_UP + y;
      if (M.m[y * CO_W + x] > cut + 30) { R(g, gx - r, gy, r * 2 + 1, 1, '#ffffff'); R(g, gx, gy - r, 1, r * 2 + 1, '#ffffff'); }
    }
  }
}
function coDraw(sc, ctx) {
  const st = sc.st, c = sc.co, P = c.P, S0 = P.scan, thaw = c.on >= 0 && st.phase !== 'in' ? 1 - coLeft(st) : 0;
  R(ctx, 0, 0, W, H, '#050608'); drawImg(ctx, sc.art, 0, 0);             // an unshaken copy, so a kick never bares the edge
  ctx.save(); ctx.translate(shakeX(), shakeY());
  coRoom(ctx, sc); coSides(ctx, sc);
  if (thaw > 0.1) { ctx.save(); ctx.beginPath(); ctx.rect(S0[0], S0[1], S0[2], S0[3]); ctx.clip(); coPool(ctx, S0[0] + S0[2] / 2 + 6, S0[1] + S0[3] * 0.6, 6 + 54 * thaw, 1 + 15 * thaw, CO_MELT[coLabel(sc, c.on).kind], 0.85); ctx.restore(); }       // what has run off it so far, on the glass
  coOnBelt(ctx, sc); coFlights(ctx, sc); coBill(ctx, sc); coHands(ctx, sc);
  coLight(ctx, sc); coGlow(ctx, sc); coAir(ctx, sc);
  FX.draw(ctx, 0);
  if (sc.multT < 1.1 && stampMult(st) > 1) { const k = sc.multT < 0.12 ? 1.6 - sc.multT * 5 : 1; txt(ctx, 'x' + stampMult(st), P.bag[0] - 4, P.bag[1] - 26 - Math.round((k - 1) * 10), 'big', maBlink(12) ? '#ffffff' : GOLD, { outline: '#3a0a12', align: 'c' }); }
  sc.pops.draw(ctx, 0);
  const on = (st.phase === 'read' || st.phase === 'in') && !REDUCED ? Math.round(Math.abs(Math.sin(G.t * 4)) * 1.4) : 0;
  if (!st.done) { maPrompt(ctx, 'B', sc.cfg.no || 'VOID', P.bin[0] + 26, P.bin[1] + P.bin[3] + 22 - on); maPrompt(ctx, 'A', sc.cfg.yes || 'SCAN', P.bag[0] + 44, P.bag[1] + P.bag[3] + 9 - on); }
  if (G.paused) { ctx.globalAlpha = 0.88; R(ctx, P.cx - STAMP_W / 2 - 2, P.cy - STAMP_H / 2 - 2, STAMP_W + 4, STAMP_H + 14, '#081319'); ctx.globalAlpha = 1; }          // the label goes dark: its words would run into the pause card's, and nobody reads on while the clock stands
  ctx.restore();
}
