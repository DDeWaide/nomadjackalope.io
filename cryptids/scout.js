/* built by _cryptids/build.py from _cryptids/street. Do not edit */
'use strict';
/* Which few blocks of a zip code were photographed best?
   houses: [{ id, p: [[x, y], ...] }]   outlines in meters, counterclockwise
   photos: [{ id, x, y, h, pano, q, t }]  h = compass direction in degrees, q = quality 0..1, t = milliseconds
   Pure functions, no network: the same file runs in a Cloudflare Worker, in a browser and in Node. */

const CELL = 60;
const key = (i, j) => i * 100003 + j;
function grid(items, xy) {
  const g = new Map();
  items.forEach((o, n) => { const [x, y] = xy(o), k = key(Math.floor(x / CELL), Math.floor(y / CELL)); (g.get(k) || g.set(k, []).get(k)).push(n); });
  return (x, y, r) => { const out = [], i0 = Math.floor((x - r) / CELL), i1 = Math.floor((x + r) / CELL), j0 = Math.floor((y - r) / CELL), j1 = Math.floor((y + r) / CELL);
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const a = g.get(key(i, j)); if (a) out.push(...a); } return out; };
}
const mid = p => { let x = 0, y = 0; for (const q of p) { x += q[0]; y += q[1]; } return [x / p.length, y / p.length]; };
/* For every house, the photos that show it best. From each photo a ray goes out every half degree: the first wall it meets is the one that is seen, whatever stands behind is hidden.
   A house counts as shown when at least `wide` degrees of it are seen in the picture, up to `far` meters away. For each house: { photo, side, wide, d, score, more: the next best ones }.
   Other houses hide a house here; trees do not, they are not on any map: whether a tree stands in front, eye.js finds out in the photo itself. */
const RAYS = 720, STEP = 360 / RAYS;
function look(houses, photos, o = {}) {
  const near = o.near ?? 4, far = o.far ?? 75, half = o.half ?? 38, minQ = o.minQ ?? 0.2, now = o.now ?? Date.now(), old = o.years ?? 12, wide = o.wide ?? 4, keep = o.keep ?? 3;
  const around = grid(houses, h => mid(h.p)), bestOf = houses.map(() => []), D = new Float32Array(RAYS), own = new Int32Array(RAYS), sd = new Int16Array(RAYS), seen = new Map();
  for (const f of photos) {
    if ((f.q ?? 0.6) < minQ || (now - f.t) / 31557600000 > old) continue;
    const cand = around(f.x, f.y, far + 25); if (!cand.length) continue; D.fill(1e9); own.fill(-1);
    for (const n of cand) { const p = houses[n].p, m = p.length;
      for (let i = 0; i < m; i++) {
        const a = p[i], b = p[(i + 1) % m], ax = a[0] - f.x, ay = a[1] - f.y, bx = b[0] - f.x, by = b[1] - f.y, ex = bx - ax, ey = by - ay, cr = ax * by - ay * bx;
        if (cr >= 0) continue;                    /* seen from inside or from behind: the outlines run counterclockwise */
        let A = Math.atan2(ax, ay) * 180 / Math.PI, B = Math.atan2(bx, by) * 180 / Math.PI; if (B < A) B += 360; if (B - A > 180) continue;
        for (let k = Math.ceil(A / STEP); k <= B / STEP; k++) { const g = ((k % RAYS) + RAYS) % RAYS, t = k * STEP * Math.PI / 180, dx = Math.sin(t), dy = Math.cos(t), den = dx * ey - dy * ex; if (Math.abs(den) < 1e-9) continue; const r = (ax * ey - ay * ex) / den; if (r > 0.5 && r < D[g]) { D[g] = r; own[g] = n; sd[g] = i; } }
      } }
    seen.clear(); for (let g = 0; g < RAYS; g++) { const n = own[g]; if (n < 0 || D[g] < near || D[g] > far) continue; if (!f.pano) { const w = Math.abs(((g * STEP - f.h) % 360 + 540) % 360 - 180); if (w > half) continue; } let e = seen.get(n); if (!e) seen.set(n, e = { k: 0, d: 0, s: new Map() }); e.k++; e.d += D[g]; e.s.set(sd[g], (e.s.get(sd[g]) || 0) + 1); }
    for (const [n, e] of seen) { const deg = e.k * STEP; if (deg < wide) continue; let side = 0, top = 0; for (const [i, k] of e.s) if (k > top) { top = k; side = i; } const d = e.d / e.k, score = (f.q ?? 0.6) * Math.min(deg, 40) * Math.min(1, 25 / d) * (1 - Math.min(0.3, (now - f.t) / 31557600000 * 0.02)); const L = bestOf[n]; if (L.length < keep || score > L[L.length - 1].score) { L.push({ photo: f.id, side, wide: deg, d, score }); L.sort((a, b) => b.score - a.score); if (L.length > keep) L.pop(); } }
  }
  return bestOf.map(L => L.length ? Object.assign({}, L[0], { more: L.slice(1) }) : null);
}

/* Slide a square over the zip code. Many known houses is good, few gaps is better. ok(x, y) can rule out a middle. */
function spots(houses, shown, o = {}) {
  const size = o.size ?? 300, step = o.step ?? 25, min = o.min ?? 30, share = o.share ?? 0.7, want = o.top ?? 3, ok = o.ok;
  if (!houses.length) return []; const c = houses.map(h => mid(h.p)); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y] of c) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); } x0 -= size; y0 -= size;
  const W = Math.ceil((x1 + size - x0) / step) + 1, H = Math.ceil((y1 + size - y0) / step) + 1;
  const A = new Int32Array((W + 1) * (H + 1)), K = new Int32Array((W + 1) * (H + 1));
  c.forEach((q, n) => { const k = (Math.floor((q[1] - y0) / step) + 1) * (W + 1) + Math.floor((q[0] - x0) / step) + 1; A[k]++; if (shown[n]) K[k]++; });
  for (const S of [A, K]) for (let j = 1; j <= H; j++) for (let i = 1; i <= W; i++) S[j * (W + 1) + i] += S[(j - 1) * (W + 1) + i] + S[j * (W + 1) + i - 1] - S[(j - 1) * (W + 1) + i - 1];
  const w = Math.round(size / step), sum = (S, i, j) => S[(j + w) * (W + 1) + i + w] - S[j * (W + 1) + i + w] - S[(j + w) * (W + 1) + i] + S[j * (W + 1) + i], all = [];
  for (let j = 0; j + w <= H; j++) for (let i = 0; i + w <= W; i++) {
    const n = sum(A, i, j), k = sum(K, i, j); if (n < min || !k || k / n < share) continue; const x = x0 + (i + w / 2) * step, y = y0 + (j + w / 2) * step; if (ok && !ok(x, y)) continue;
    all.push({ x, y, houses: n, known: k, share: k / n, score: k * Math.pow(k / n, 2) });
  }
  all.sort((a, b) => b.score - a.score); const out = [];
  for (const s of all) { if (out.every(t => Math.max(Math.abs(t.x - s.x), Math.abs(t.y - s.y)) >= size)) out.push(s); if (out.length === want) break; }
  return out;
}

/* Mapillary keeps its photo points in map tiles of zoom 14: which ones cover this box? */
function tiles(south, west, north, east, z = 14) {
  const n = 2 ** z, X = l => Math.floor((l + 180) / 360 * n), Y = l => Math.floor((1 - Math.asinh(Math.tan(l * Math.PI / 180)) / Math.PI) / 2 * n), out = [];
  for (let x = X(west); x <= X(east); x++) for (let y = Y(north); y <= Y(south); y++) out.push([z, x, y]);
  return out;
}

/* What does a street photo show at the spot where a house stands? The photo's card says where the camera was, how it was turned and what lens it had, so every corner of a house on the map has its place in the picture.
   There the picture is sorted, square by square: built, leaves, sky, ground, car. How much of the front is built is how much of the house can be seen; the color most of its wall has is the color of the house.
   A picture is { w, h, d } with d as from getImageData, best 512 pixels wide (a panorama 2048). A strip of a picture also says { y0, H }: how many rows are missing above it, and how high the whole would be. Meters: x east, y north, z up, with the camera at z = 0 and the street about 2 m below it. */

/* card: as the photo library sends it. raw: trust the position of the GPS, not the one the library worked out later (which of the two fits the road better is decided for each drive) */
function eye(card, xy, raw = true) {
  const g = (raw && card.geometry || card.computed_geometry || card.geometry).coordinates, [x0, y0] = xy(g[1], g[0]), W = card.width || 4, H = card.height || 3, S = Math.max(W, H), c = card.camera_parameters || [], pano = !!card.is_pano || /spher|equi/.test(card.camera_type || ''), f = c[0] || .6, k1 = c[1] || 0, k2 = c[2] || 0, PI = Math.PI; let R = card.computed_rotation;
  if (R && R.length === 3) { const t = Math.hypot(R[0], R[1], R[2]) || 1e-9, x = R[0] / t, y = R[1] / t, z = R[2] / t, a = Math.cos(t), s = Math.sin(t), q = 1 - a; R = [[q * x * x + a, q * x * y - s * z, q * x * z + s * y], [q * x * y + s * z, q * y * y + a, q * y * z - s * x], [q * x * z - s * y, q * y * z + s * x, q * z * z + a]]; }
  else { const a = (card.computed_compass_angle ?? card.compass_angle ?? 0) * PI / 180; R = [[Math.cos(a), -Math.sin(a), 0], [0, 0, -1], [Math.sin(a), Math.cos(a), 0]]; }
  /* a camera can hang upside down or stand on its side. The library's numbers belong to the picture as the camera took it, but the small copies are already turned upright: turn the places in the picture the same way */
  const ux = R[0][2], uy = R[1][2], turn = pano ? 0 : Math.abs(uy) >= Math.abs(ux) ? uy > 0 ? 2 : 0 : ux > 0 ? 1 : 3, put = (u, v, d) => turn === 0 ? [u, v, d] : turn === 2 ? [1 - u, 1 - v, d] : turn === 1 ? [v, 1 - u, d] : [1 - v, u, d];
  const see = (x, y, z) => { const a = x - x0, b = y - y0, X = R[0][0] * a + R[0][1] * b + R[0][2] * z, Y = R[1][0] * a + R[1][1] * b + R[1][2] * z, Z = R[2][0] * a + R[2][1] * b + R[2][2] * z; if (pano) return [.5 + Math.atan2(X, Z) / (2 * PI), .5 + Math.atan2(Y, Math.hypot(X, Z)) / PI, Math.hypot(X, Y, Z)]; if (Z < .5) return null; const u = X / Z, v = Y / Z, r = u * u + v * v; if (r > 5) return null; const d = 1 + r * (k1 + k2 * r); if (1 + 3 * r * k1 + 5 * r * r * k2 <= 0) return null; return put(.5 + f * u * d * S / W, .5 + f * v * d * S / H, Z); };
  /* and back: how high above the horizon does this place in the picture lie (degrees)? */
  const high = (u, v) => { let x, y, z = 1; if (turn === 2) { u = 1 - u; v = 1 - v; } else if (turn === 1) [u, v] = [1 - v, u]; else if (turn === 3) [u, v] = [v, 1 - u]; if (pano) { const l = (u - .5) * 2 * PI, b = (v - .5) * PI; x = Math.sin(l) * Math.cos(b); y = Math.sin(b); z = Math.cos(l) * Math.cos(b); } else { const X = (u - .5) * W / S / f, Y = (v - .5) * H / S / f; x = X; y = Y; for (let i = 0; i < 5; i++) { const r = x * x + y * y, d = Math.max(.3, 1 + r * (k1 + k2 * r)); x = X / d; y = Y / d; } } return Math.asin(Math.max(-1, Math.min(1, (R[0][2] * x + R[1][2] * y + R[2][2] * z) / Math.hypot(x, y, z)))) * 180 / PI; };
  return { x: x0, y: y0, pano, turn, see, high };
}

/* ---- what is where in the picture ---- */
/* The net: 52 numbers go in for each square, 16 in the middle, 5 come out. It was trained on about 100,000 squares that were labeled by eye in some 400 photos from about 30 towns, in summer, autumn and winter, and on a few drawn scenes. mean and dev are in hundredths, w in fiftieths */
const NET = { mid: 16, mean: '-71 -230 -30 -8 -206 57 75 42 58 34 -69 -185 -30 -8 -195 58 77 38 58 34 -68 -164 -29 -8 -191 59 78 36 58 34 -66 -139 -29 -6 -186 60 79 32 58 34 20 34 110 55 7 57 55 -188 -5 58 54 -175', dev: '56 109 62 101 129 19 16 29 35 44 51 99 58 96 116 16 14 28 31 41 48 90 55 92 109 15 13 26 29 40 43 77 51 87 97 14 12 24 27 38 138 37 90 50 35 68 34 129 35 67 32 109',
  w: `-4 -7 -2 5 10 3 6 5 -1 -1 24 1 -6 21 1 2 -10 4 0 -17 26 5 8 3 -11 8 -20 7 4 -12 52 8 9 -26 2 -8 -27 -4 -40 22 10 -41 -10 -17 15 -2 -2 0 -16 2 -41 -34 0 15 14 21 -15 0 -4 5 0 1 -11 13 -4 5 -1 -4 -2 9 0 5 -15 9 7 -22 0 -6 14 5 8 -2 -23 12 -15
    -6 47 10 24 8 -3 -4 -33 -19 -11 -6 -30 15 -21 -18 15 0 13 -10 2 -10 -10 -18 16 1 3 3 -3 3 -24 3 12 -6 8 -3 4 -7 0 4 -36 21 17 0 -18 -8 12 -5 4 20 -7 8 9 32 -19 0 -3 -12 22 -4 -34 -15 -3 0 9 0 -10 -4 3 -3 -6 3 0 2 -12 8 8 1 -2 8 4 3 -4 -15 -2
    3 -4 -1 -21 9 4 -18 16 -3 2 -2 -10 1 19 14 12 -5 -23 -6 4 12 -11 8 -9 14 35 13 -7 -18 18 17 -7 -1 -25 -11 0 -8 1 27 4 16 -2 -3 -6 5 -7 -7 -1 -7 -19 17 -9 9 -7 12 16 -14 6 0 -20 16 -15 0 15 25 -8 -2 -3 -17 36 2 -20 -22 -19 31 -12 -11 -4 -11
    -26 -5 21 -7 -4 18 -22 -17 -5 -6 -3 -2 7 -8 -17 -8 10 0 8 -4 1 -8 -18 -4 -24 -22 -6 0 11 -8 3 -2 -9 11 -3 7 -1 -11 -1 -21 2 7 0 21 39 8 -40 -39 55 -28 16 13 -2 -20 -2 0 -8 3 7 9 -1 1 4 -12 1 -9 10 -6 14 0 -6 -3 5 6 -8 17 7 1 0 -6 -7 -8 2 1
    -18 11 -13 14 -13 -8 -13 3 -3 14 8 -14 12 2 -55 0 -19 -5 -27 5 14 18 -41 -9 0 -9 -6 -20 1 -4 2 1 16 14 -17 9 13 5 7 -16 3 -5 11 -22 4 -9 7 16 15 -5 -11 5 -9 -23 5 -11 30 2 13 7 -7 -3 -13 12 -29 -4 26 23 -10 0 1 -6 32 18 -20 0 6 -23 -8 -7 -3
    -7 24 20 -8 -8 -7 -11 -3 -1 -3 5 -7 0 -14 0 4 -1 3 -5 1 5 -8 -1 4 -15 -3 -8 20 -14 -2 11 -19 -2 12 -5 -2 7 -2 2 12 9 -24 -11 -43 -4 12 8 -4 -2 -14 -2 3 -14 0 -17 4 7 5 12 10 2 1 -2 -1 6 2 11 12 28 24 13 -1 5 8 4 6 2 -6 21 31 4 -8 4 7 -5 -2
    13 10 -14 55 7 4 4 4 10 13 -10 -4 -5 10 -8 23 22 -9 -8 1 0 -1 -19 -10 -19 7 6 -2 1 -5 4 10 -8 -2 -27 -2 3 0 -4 -1 5 -15 -5 0 -8 1 13 -9 -4 -13 3 11 -10 3 -9 40 1 -30 3 -18 -15 18 -3 -11 -12 9 0 17 32 10 -9 -2 -3 -16 0 10 -7 10 3 -1 -10 11 0
    -29 -10 19 -9 12 -1 -3 0 3 -12 -16 -25 14 -21 18 4 -11 0 11 5 -28 -29 -31 1 47 17 6 4 9 13 14 51 7 7 -10 13 15 21 19 -9 25 -2 -1 4 0 0 -5 3 4 0 -2 -2 12 -4 -11 0 6 -1 0 -1 0 1 2 -1 -1 0 24 5 -2 5 -5 5 -19 1 31 -12 15 -10 8 6 10 -2 -136 3 -12
    -6 3 13 -17 3 -9 -9 -3 -31 -1 -7 0 -4 -8 2 2 6 -9 3 -5 -1 5 10 -7 -1 9 2 -11 0 4 -12 16 11 -1 -3 -11 -2 5 -14 21 -8 -3 0 -17 -4 37 -1 27 20 31 14 19 5 13 3 12 1 -11 6 -4 -23 15 -13 -1 -6 5 -3 -4 -3 -4 5 19 16 -1 -2 10 5 34 0 1 14 30 -34 4 4
    -16 3 15 -8 7 0 -13 4 -13 4 21 -17 -26 -6 8 6 -30 -2 5 -3 -3 -3 18 30 18 -6 7 -21 8 0 10 13 0 -3 -1 2 7 -9 22 -14 8 2 -6 6 12 -1 -4 0 -2 -10 -6 -16 -18 12 17 8 7 3 -2 2 19 -27 -25 3 1 2 1 -14 3 -11 -40 -5 8 -8 18 2 19 7 9 4 -8 62 55 -52 35
    -24 31 55 43 -49 -7 42 -43 115 -7 -29 18 69 17 -22 -13 -71 -43 -26 -55 21 47 22 -49 40 -5 48 0 -21 -6 -65 11 39 54 96 -20 -28 46 -22 -34 -69 -54 -18 29 -9 -77 24 -14 36 24 30 -45 8 -26 -92 -73 -16 27 28 43 -57 88 69 -28 3 -42 -6 49 -71 -33
    93 102 -24 62 -42 -77 4 -19 9 53 10 1 -73 62 55 -52 -16 38 69 -13 -29 45 24 -19 19 -65` };
/* how sure it is that a front in a photo is really a house: how much of it is built, in how many columns, how much of it is leaves or sky, how far away; learned from 164 fronts looked at by eye */
const SURE = [2.89, 1.97, -2.03, -2.21, -1.03, 0.13];
/* which group of color on a wall is the paint: see below */
const HUE = [-0.06, 1.08, 2.18, -0.32, 2.18, 0.16, -0.38, 0.83, -0.02, 0.82, -0.79];
let net_ = null, L_ = new Float32Array(0), S_ = new Float64Array(0), F_ = new Float32Array(0);
const room = (a, n) => a.length >= n ? a : new a.constructor(Math.ceil(n * 1.1));

/* For every square of 8 pixels: brightness, contrast, tint, how many edges there are, how straight, how level, how much is smooth or green, all this in four sizes of neighborhood; its height above the horizon; what lies above and below it. From that the net says what it is. Gives { nx, ny, P }: five shares for each square, built, leaves, sky, ground, car */
function squares(im, e) {
  if (im.map) return im.map; let { w, h, d } = im, y0 = im.y0 || 0, H = im.H || h; const div = e.pano ? 1 : Math.max(1, Math.round(w / 512));
  /* a square should always cover about the same: a larger picture is made smaller first */
  if (div > 1) { const W = Math.floor(w / div), Q = Math.floor(h / div), D = new Uint8ClampedArray(W * Q * 4); for (let y = 0; y < Q; y++) for (let x = 0; x < W; x++) for (let c = 0; c < 3; c++) { let s = 0; for (let b = 0; b < div; b++) for (let a = 0; a < div; a++) s += d[((y * div + b) * w + x * div + a) * 4 + c]; D[(y * W + x) * 4 + c] = s / div / div; } y0 /= div; H /= div; w = W; h = Q; d = D; }
  const nx = w >> 3, ny = h >> 3, M = 15, sx = nx + 1, L = L_ = room(L_, w * h), S = S_ = room(S_, sx * (ny + 1) * M), hist = new Uint32Array(256), lg = Math.log; for (let i = 0, o = 0; i < w * h; i++, o += 4) { const l = (d[o] * 2 + d[o + 1] * 5 + d[o + 2]) / 8; L[i] = l; hist[l | 0]++; } let q = w * h * .03, W = 255; while (W > 60 && (q -= hist[W]) > 0) W--;
  const a = new Float64Array(M), cx = new Float64Array(8), row = new Float64Array(M), s = new Float64Array(M), sky = new Int16Array(nx).fill(-1); S.fill(0, 0, sx * M);
  for (let j = 0; j < ny; j++) { row.fill(0); S.fill(0, (j + 1) * sx * M, ((j + 1) * sx + 1) * M); for (let i = 0; i < nx; i++) { a.fill(0); cx.fill(0); for (let y = j * 8; y < j * 8 + 8; y++) { let r0 = 0; for (let x = i * 8; x < i * 8 + 8; x++) { const k = y * w + x, l = L[k], gx = (x + 1 < w ? L[k + 1] : l) - (x ? L[k - 1] : l), gy = (y + 1 < h ? L[k + w] : l) - (y ? L[k - w] : l), o = k * 4, r = d[o], g = d[o + 1], b = d[o + 2], ax = Math.abs(gx), ay = Math.abs(gy); a[0] += l; a[1] += l * l; a[2] += r; a[3] += g; a[4] += b; a[5] += ax; a[6] += ay; a[9] += gx * gx; a[10] += gy * gy; a[11] += gx * gy; if (ax + ay < 8 + .05 * l) a[12]++; if (2 * g - r - b > .05 * (r + g + b)) a[13]++; if (l < 28) a[14]++; cx[x & 7] += gx; r0 += gy; if ((x & 3) === 3) { a[8] += Math.abs(r0); r0 = 0; } } } for (let c = 0; c < 8; c++) a[7] += Math.abs(cx[c]);
    if (sky[i] < 0 && !(a[0] > .42 * W * 64 && a[4] > a[2] - 256 && 2 * a[3] - a[2] - a[4] < 896 && a[12] > 40)) sky[i] = j; const o = ((j + 1) * sx + i + 1) * M, u = (j * sx + i + 1) * M; for (let m = 0; m < M; m++) { row[m] += a[m]; S[o + m] = S[u + m] + row[m]; } } } for (let i = 0; i < nx; i++) if (sky[i] < 0) sky[i] = ny;
  const box = (x0, y0, x1, y1) => { x0 = Math.max(0, x0); y0 = Math.max(0, y0); x1 = Math.min(nx - 1, x1); y1 = Math.min(ny - 1, y1); if (x1 < x0 || y1 < y0) return 0; const p = (y0 * sx + x0) * M, q = (y0 * sx + x1 + 1) * M, r = ((y1 + 1) * sx + x0) * M, t = ((y1 + 1) * sx + x1 + 1) * M; for (let m = 0; m < M; m++) s[m] = S[t + m] - S[r + m] - S[q + m] + S[p + m]; return (x1 - x0 + 1) * (y1 - y0 + 1) * 64; };
  if (!net_) { const f = (t, k) => t.trim().split(/\s+/).map(v => v / k), mean = f(NET.mean, 100), dev = f(NET.dev, 100), v = f(NET.w, 50), K = mean.length, B = K * NET.mid; for (let m = 0; m < NET.mid; m++) for (let k = 0; k < K; k++) { v[m * K + k] /= dev[k]; v[B + m] -= v[m * K + k] * mean[k]; } net_ = { K, B, m: NET.mid, v: Float64Array.from(v) }; }
  const { K, B, m: Q, v } = net_, C2 = B + Q, C3 = C2 + Q * 5, F = F_ = room(F_, K), z = new Float64Array(Q), P = new Float32Array(nx * ny * 5), t5 = [0, 0, 0, 0, 0];
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const el = e.high((i + .5) * 8 / w, ((j + .5) * 8 + y0) / H) / 10; if (el > 3.4 || el < -2.4) { P[(j * nx + i) * 5 + (el > 0 ? 2 : 3)] = 1; continue; } let o = 0, l0 = 0, c1 = 0, c2 = 0; for (let R = 0; R < 5; R += R > 1 ? 2 : 1) { const n = box(i - R, j - R, i + R, j + R), l = s[0] / n, t = s[2] + s[3] + s[4] + n, a1 = (s[2] - s[3]) / t * 10, a2 = (s[4] - (s[2] + s[3]) / 2) / t * 10; if (R === 1) { l0 = l; c1 = a1; c2 = a2; } F[o++] = lg((l + 4) / (W + 4)); F[o++] = lg((Math.sqrt(Math.max(0, s[1] / n - l * l)) + 2) / (l + 8)); F[o++] = a1; F[o++] = a2; F[o++] = lg(((s[5] + s[6]) / n + 1) / (l + 8)); F[o++] = (s[7] + n * .3) / (s[5] + n * .6); F[o++] = (s[8] + n * .3) / (s[6] + n * .6); F[o++] = Math.hypot(s[9] - s[10], 2 * s[11]) / (s[9] + s[10] + n * 4); F[o++] = s[12] / n; F[o++] = s[13] / n; }
    F[o++] = Math.max(-3, Math.min(3, el)); F[o++] = Math.exp(-el * el * 2); F[o++] = Math.max(-1, Math.min(2, (j - sky[i]) / 10)); F[o++] = sky[i] ? 1 : 0; for (let r = 0; r < 2; r++) { const n = box(i - 1, j + (r ? 3 : -5), i + 1, j + (r ? 5 : -3)); if (!n) { F[o++] = 0; F[o++] = 0; F[o++] = 0; F[o++] = 0; continue; } const l = s[0] / n, t = s[2] + s[3] + s[4] + n; F[o++] = lg((l + 8) / (l0 + 8)); F[o++] = Math.abs((s[2] - s[3]) / t * 10 - c1) + Math.abs((s[4] - (s[2] + s[3]) / 2) / t * 10 - c2); F[o++] = s[12] / n; F[o++] = lg(((s[5] + s[6]) / n + 1) / (l + 8)); }
    for (let m = 0; m < Q; m++) { let y = v[B + m]; for (let k = 0, c = m * K; k < K; k++) y += v[c + k] * F[k]; z[m] = Math.tanh(y); } let t = 0; for (let c = 0; c < 5; c++) { let y = v[C3 + c]; for (let m = 0; m < Q; m++) y += v[C2 + c * Q + m] * z[m]; t += t5[c] = Math.exp(Math.min(30, y)); } for (let c = 0; c < 5; c++) P[(j * nx + i) * 5 + c] = t5[c] / t; }
  return im.map = { nx, ny, P, sx: w / 8, sy: H / 8, oy: y0 / 8, size: 8 * div };
}
/* the share of kind k at a place in the picture, smooth between the squares */
const share = (m, u, v, k) => { const x = Math.max(0, Math.min(m.nx - 1.001, u * m.sx - .5)), y = Math.max(0, Math.min(m.ny - 1.001, v * m.sy - m.oy - .5)), i = x | 0, j = y | 0, a = x - i, b = y - j, P = m.P, o = (j * m.nx + i) * 5 + k, n = m.nx * 5; return (P[o] * (1 - a) + P[o + 5] * a) * (1 - b) + (P[o + n] * (1 - a) + P[o + n + 5] * a) * b; };

/* does the outline p stand between (x, y) and (a, b)? */
const between = (p, x, y, a, b) => { for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const c = p[j], d = p[i], s = (a - x) * (c[1] - y) - (b - y) * (c[0] - x), t = (a - x) * (d[1] - y) - (b - y) * (d[0] - x); if (s * t >= 0) continue; const u = (d[0] - c[0]) * (y - c[1]) - (d[1] - c[1]) * (x - c[0]), v = (d[0] - c[0]) * (b - c[1]) - (d[1] - c[1]) * (a - c[0]); if (u * v < 0) return true; } return false; };
/* the walls that face the camera and have no other house in front, every so many meters: each(x, y, distance, how squarely it is seen, index) */
const along = (e, w, others, step, each) => { const near = (others || []).filter(q => q !== w.p), n = w.p.length; let all = 0; for (let k = 0; k < n; k++) { const p = w.p[k], q = w.p[(k + 1) % n], nx = q[1] - p[1], ny = p[0] - q[0], L = Math.hypot(nx, ny); if (L < 1) continue; const N = Math.max(2, Math.round(L / step)); for (let i = 0; i < N; i++) { const x = p[0] + (q[0] - p[0]) * (i + .5) / N, y = p[1] + (q[1] - p[1]) * (i + .5) / N, D = Math.hypot(e.x - x, e.y - y), c = ((e.x - x) * nx + (e.y - y) * ny) / (L * D); if (c < .1) continue; all++; if (near.some(o => between(o, e.x, e.y, x + (e.x - x) * .02, y + (e.y - y) * .02))) continue; each(x, y, D, c); } } return all; };

/* By the map alone, before the photo is opened: how good a view of this house will it be? 0 to about 1; null when the house is not in the picture */
function view(e, w, others) {
  let ok = 0, u0 = 9, u1 = -9, inc = 0, d = 0, uu = null; const n = along(e, w, others, 1.2, (x, y, D, c) => { const a = e.see(x, y, 0); if (!a || a[1] < .02 || a[1] > .98) return; let u = a[0]; if (e.pano) { if (uu === null) uu = u; while (u - uu > .5) u--; while (u - uu < -.5) u++; } else if (u < .02 || u > .98) return; ok++; u0 = Math.min(u0, u); u1 = Math.max(u1, u); inc += c; d += D; });
  if (!ok) return null; const px = (u1 - u0) * 512 * (e.pano ? 4 : 1), s = ok / n; inc /= ok; d /= ok; return { s: Math.min(px, 180) / 180 * (.3 + .7 * inc) * Math.min(1, 18 / d) * Math.sqrt(s), px, d, share: s };
}

/* w: { p: outline in meters }, o.others: the outlines that could stand in front of it. Gives how much of the walls that face the camera can be seen (0 to 1), how sure it is that this is a house at all (0 to 1), how wide that is in the picture (0 to 1), and the color of the wall */
function front(im, e, w, o = {}) {
  const m = squares(im, e), Z = [-1.2, -.6, 0, .6, 1.2, 1.8, 2.4, 3], r = { seen: 0, sure: 0, wide: 0, u0: 9, u1: -9, cols: 0, out: 0 }; let ok = 0, top = 0, leaf = 0, sky = 0, n = 0, d = 0, uu = null;
  along(e, w, o.others, .6, (x, y, D) => { const pb = []; let a0 = null; for (const z of Z) { const a = e.see(x, y, z); if (!a || a[1] <= 0 || a[1] >= 1 || (!e.pano && (a[0] <= 0 || a[0] >= 1))) continue; const u = ((a[0] % 1) + 1) % 1; a0 ||= a; pb.push(share(m, u, a[1], 0)); leaf += share(m, u, a[1], 1); sky += share(m, u, a[1], 2); n++; } r.cols++; if (!a0) { r.out++; return; } d += D; pb.sort((a, b) => b - a); const k = Math.min(3, pb.length), h = (pb[0] + (pb[1] || 0) + (pb[2] || 0)) / k; top += h; if (h > .5) ok++; let u = a0[0]; if (e.pano) { if (uu === null) uu = u; while (u - uu > .5) u--; while (u - uu < -.5) u++; } r.u0 = Math.min(r.u0, u); r.u1 = Math.max(r.u1, u); });
  const c = r.cols - r.out; if (!c) return r; r.seen = ok / c; r.wide = Math.max(0, r.u1 - r.u0); const [a, b, l, s, q, z] = SURE; r.sure = 1 / (1 + Math.exp(-(a * top / c + b * ok / c + l * leaf / n + s * sky / n + q * d / c / 30 + z))); if (r.sure > .4 && r.seen > .15 && o.paint !== 0) r.color = paint(im, e, w, o.others); return r;
}

/* ---- color ---- */
const lin = v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4, unlin = v => { v = Math.max(0, Math.min(1, v)); return Math.round(255 * (v <= .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055)); };
/* a color the way the eye sees it: brightness 0 to 100, green to red, blue to yellow; and back */
const seen = c => { const r = lin(c[0]), g = lin(c[1]), b = lin(c[2]), q = v => v > .008856 ? Math.cbrt(v) : 7.787 * v + 16 / 116, x = q((.4124 * r + .3576 * g + .1805 * b) / .9505), y = q(.2126 * r + .7152 * g + .0722 * b), z = q((.0193 * r + .1192 * g + .9505 * b) / 1.089); return [116 * y - 16, 500 * (x - y), 200 * (y - z)]; };
const shown = L => { const y = (L[0] + 16) / 116, x = y + L[1] / 500, z = y - L[2] / 200, q = v => v > .206897 ? v ** 3 : (v - 16 / 116) / 7.787, X = .9505 * q(x), Y = q(y), Z = 1.089 * q(z); return [unlin(3.2406 * X - 1.5372 * Y - .4986 * Z), unlin(-.9689 * X + 1.8758 * Y + .0415 * Z), unlin(.0557 * X - .204 * Y + 1.057 * Z)]; };

/* road and clouds have no color of their own: what tint they show is the tint of the light or of the camera. Gives three factors that take it away */
function light(im, e) {
  if (im.lit) return im.lit; const m = squares(im, e), { w, d } = im, A = [], B = []; for (let j = 0; j < m.ny; j++) for (let i = 0; i < m.nx; i++) { const o = (j * m.nx + i) * 5, road = m.P[o + 3] >= .6; if (!road && m.P[o + 2] < .7) continue; let r = 1, g = 1, b = 1; for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const q = (Math.floor((j + y / 4) * m.size) * w + Math.floor((i + x / 4) * m.size)) * 4; r += d[q] / 16; g += d[q + 1] / 16; b += d[q + 2] / 16; } const l = (r + g + b) / 3, p = r / g, q = b / g; if (road) { if (l > 40 && q > .8 && q < 1.4 && p > .62 && p < 1.3) A.push([p, q]); /* grass and dirt have little blue */ } else if (l > 185 && l < 252 && q < 1.09 && p > .7) B.push([p, q]); }
  const mid = (a, k) => { const s = a.map(v => v[k]).sort((x, y) => x - y); return s[s.length >> 1]; }, k = [1, 1, 1], a = Math.min(1, A.length / 60), b = Math.min(1, B.length / 80) * .5; if (a + b > .15) { const f = .9 * Math.min(1, a + b), p = ((A.length ? mid(A, 0) * a : 0) + (B.length ? mid(B, 0) * b : 0)) / (a + b), q = ((A.length ? mid(A, 1) * a : 0) + (B.length ? mid(B, 1) * b : 0)) / (a + b); k[0] = Math.max(.75, Math.min(1.5, 1.02 / p)) ** f; k[2] = Math.max(.7, Math.min(1.35, .97 / q)) ** f; } return im.lit = k;
}

/* The paint of one house. Column by column from where the building begins to where it ends; the lower part of that is wall, the rest is roof. The wall's pixels fall into six groups of color. Windows and shadows are dark, bushes are green, doors and trim are few: the largest group that is none of these is the paint.
   A house in the shade is lit by the blue sky and looks dark and blue: its own brightest part (trim, frames, a door) says how much */
function paint(im, e, w, others) {
  const m = squares(im, e), lit = light(im, e), d = im.d, y0 = im.y0 || 0, H = im.H || im.h, px = []; let last = -9, uu = null, u0 = 9, u1 = -9;
  along(e, w, others, .12, (x, y) => { const a = e.see(x, y, -1.8); if (!a || (!e.pano && (a[0] < 0 || a[0] >= 1))) return; const X = (((a[0] % 1) + 1) % 1) * im.w | 0; if (X === last) return; last = X; const run = []; let gap = 0; for (let z = -1.8; z < 8.2; z += .2) { const t = e.see(x, y, z); if (!t || t[1] * H < y0 || t[1] * H >= y0 + im.h) { if (run.length) break; continue; } const u = ((t[0] % 1) + 1) % 1, b = share(m, u, t[1], 0); if (b > .45 && share(m, u, t[1], 4) < b * .6 && share(m, u, t[1], 2) < .2) { gap = 0; run.push([u, t[1], z, b]); } else if (run.length) { if (++gap > 4) break; run.push([u, t[1], z, 0]); } else if (z > 2.6) break; } while (run.length && !run[run.length - 1][3]) run.pop(); if (run.length < 6) return; let U = a[0]; if (e.pano) { if (uu === null) uu = U; while (U - uu > .5) U--; while (U - uu < -.5) U++; } u0 = Math.min(u0, U); u1 = Math.max(u1, U);
    const h = run.length * .2, top = Math.max(1.4, h * (h < 6 ? .58 : h < 8.4 ? .72 : 1)), z0 = run[0][2]; let prev = -1; for (const r of run) { if (!r[3] || r[2] - z0 > top) continue; const q = Math.min(im.w - 2, Math.max(1, Math.round(r[0] * im.w))), v = Math.min(im.h - 2, Math.max(1, Math.round(r[1] * H - y0))); if (v === prev) continue; prev = v; const o = (v * im.w + q) * 4, g = d[o + 1], edge = Math.abs(d[o + 5] - d[o - 3]) + Math.abs(d[o + im.w * 4 + 1] - d[o - im.w * 4 + 1]); px.push([d[o] * lit[0], g, d[o + 2] * lit[2], r[3] * r[3] * (edge < 14 + g * .12 ? 1 : .35), U]); } });
  if (px.length < 24) return null; for (const q of px) { const t = (q[4] - u0) / (u1 - u0 + 1e-6) * 2 - 1; q[3] *= 1 - .65 * t * t; } const br = px.map(q => [q[0] + 2 * q[1] + q[2], q]).sort((a, b) => b[0] - a[0]), nb = Math.max(6, Math.floor(br.length * .08)), t = [0, 0, 0]; for (let i = 0; i < nb; i++) for (let k = 0; k < 3; k++) t[k] += Math.min(255, br[i][1][k]) / nb;
  /* a strong blue or brown there is paint, not light */
  const T0 = seen(t), C0 = Math.hypot(T0[1], T0[2]), sh = T0[2] < -2 && T0[0] < 88 ? .9 * Math.max(0, Math.min(1, (16 - C0) / 6)) : 0, mean = (t[0] + 2 * t[1] + t[2]) / 4, k2 = t.map(v => (mean / v) ** sh), gain = Math.max(1, Math.min(2.4, 208 * 4 / (t[0] * k2[0] + 2 * t[1] * k2[1] + t[2] * k2[2]))) ** (.85 * 2.2 * (T0[2] > 0 ? Math.max(.3, Math.min(1, (20 - C0) / 8)) : 1)), st = Math.max(1, Math.floor(px.length / 600)), T = []; for (let i = 0; i < px.length; i += st) { const q = px[i]; T.push([...seen([0, 1, 2].map(k => unlin(lin(Math.min(255, q[k] * k2[k])) * gain))), q[3]]); }
  const far = (a, c) => ((a[0] - c[0]) * .55) ** 2 + (a[1] - c[1]) ** 2 + (a[2] - c[2]) ** 2, C = [T[T.length >> 1].slice(0, 3)], own = new Int8Array(T.length); while (C.length < 6) { let f = T[0], fd = -1; for (const t of T) { let q = 1e9; for (const c of C) q = Math.min(q, far(t, c)); if (q * t[3] > fd) { fd = q * t[3]; f = t; } } C.push(f.slice(0, 3)); }
  const G = C.map(() => null); let tot = 0; for (let it = 0; it < 8; it++) { const s = C.map(() => [0, 0, 0, 0]); T.forEach((t, i) => { let b = 0, bd = 1e9; for (let k = 0; k < 6; k++) { const q = far(t, C[k]); if (q < bd) { bd = q; b = k; } } own[i] = b; for (let k = 0; k < 3; k++) s[b][k] += t[k] * t[3]; s[b][3] += t[3]; }); tot = 0; s.forEach((q, k) => { tot += q[3]; if (q[3] > 0) { C[k] = [q[0] / q[3], q[1] / q[3], q[2] / q[3]]; G[k] = { c: C[k], w: q[3] }; } else G[k] = null; }); }
  /* which of them is it? Weighed by numbers learned from 200 houses whose color was named by eye: how much there is of it and of its like, how bright, how strong a color, whether it is the green of leaves */
  const A = G.filter(g => g && g.w > tot * .02), Lm = Math.max(1, ...A.filter(g => g.w > tot * .08).map(g => g.c[0])); let big = 0, sum = 0; for (const g of A) { g.s = 0; for (const q of A) g.s += q.w / tot * Math.exp(-((g.c[1] - q.c[1]) ** 2 + (g.c[2] - q.c[2]) ** 2) / 72 - (g.c[0] - q.c[0]) ** 2 / 392); big = Math.max(big, g.s); }
  for (const g of A) { const [L, a, b] = g.c, c = Math.hypot(a, b), x = [Math.log(g.s), Math.log(g.w / tot), L / 100, Math.max(0, (32 - L) / 32), (L - Lm) / 100, c / 30, b > 0 ? Math.max(0, Math.min(1, -a / 14)) : 0, L > 80 && c < 9 ? 1 : 0, g.s === big ? 1 : 0, a > 5 && c > 12 ? 1 : 0, Math.max(0, -b / 20)]; let v = 0; x.forEach((q, k) => v += q * HUE[k]); sum += g.p = Math.exp(v); }
  /* the same paint in light and in shade counts together. All that it may be are given back, the likeliest first: several photos of a house decide together */
  const may = A.map(t => { const L = [0, 0, 0]; let ws = 0; for (const q of A) { if (Math.hypot(t.c[1] - q.c[1], t.c[2] - q.c[2]) > 6 || Math.abs(t.c[0] - q.c[0]) > 13) continue; const v = q.w * (q === t ? 1.5 : 1); ws += v; for (let k = 0; k < 3; k++) L[k] += q.c[k] * v; } return { lab: L.map(v => v / ws), p: t.p / sum }; }).sort((a, b) => b.p - a.p); return { rgb: shown(may[0].lab), lab: may[0].lab, sure: +may[0].p.toFixed(2), may, n: px.length };
}

/* Runs beside the page as a Web Worker, so that the museum never stutters while it reads.
   A zip code goes in. Out comes the square of 300 m in which the most houses have a street photo of their front:
   1. the outline of the zip code (U.S. Census)
   2. which streets were photographed at all (Mapillary's coarse tiles: lines)
   3. where the houses stand (OpenStreetMap) and which of them lie at such a street: a handful of squares worth a closer look
   4. in those squares every photo and every wall: from where could which front be seen?
   5. in the best of them the photos themselves: is there a house at that spot in the picture, or a tree? And what color is it? The square with the most houses that can really be seen wins.
   build.py puts finder.js and eye.js in front of this file and writes them all as cryptids/scout.js. */

const LAT = 111320, YEAR = 31557600000, SAFE = .68, SURELY = .82;
const plane = (lat0, lon0) => { const k = LAT * Math.cos(lat0 * Math.PI / 180); return { xy: (lat, lon) => [(lon - lon0) * k, (lat - lat0) * LAT], ll: (x, y) => [lat0 + y / LAT, lon0 + x / k], box: (x, y, r) => [lat0 + (y - r) / LAT, lon0 + (x - r) / k, lat0 + (y + r) / LAT, lon0 + (x + r) / k] }; };

/* A map tile (Mapbox Vector Tile 2.1): calls each(properties, lines) for everything in one layer; a line is [x, y, x, y ...] in tile units, a point is a line of one */
function read(buf, layer, each) {
  const b = new Uint8Array(buf), V = new DataView(b.buffer, b.byteOffset, b.byteLength), T = new TextDecoder(); let i = 0;
  const num = () => { let r = 0, m = 1, c; do { c = b[i++]; r += (c & 127) * m; m *= 128; } while (c > 127 && i <= b.length); return r; };
  /* the number of a photo can be longer than a JavaScript number is exact: then it stays text */
  const long = () => { let r = 0n, s = 0n, c; do { c = b[i++]; r |= BigInt(c & 127) << s; s += 7n; } while (c > 127 && i <= b.length); r = BigInt.asIntN(64, r); return r <= 9007199254740991n && r >= -9007199254740991n ? Number(r) : String(r); };
  const skip = w => { if (w === 0) num(); else if (w === 1) i += 8; else if (w === 5) i += 4; else if (w === 2) { const n = num(); i += n; } else throw new Error('this is no map tile'); };
  const text = n => { const t = T.decode(b.subarray(i, i + n)); i += n; return t; };
  let extent = 4096;
  while (i < b.length) {
    const h = num(); if (h !== 26) { skip(h & 7); continue; }
    const n = num(), end = i + n, keys = [], vals = [], at = []; let name = ''; extent = 4096;
    while (i < end) {
      const f = num();
      if (f === 10) name = text(num()); else if (f === 18) { const m = num(); at.push(i, i + m); i += m; } else if (f === 26) keys.push(text(num())); else if (f === 40) extent = num();
      else if (f === 34) { const m = num(), z = i + m; let v = null; while (i < z) { const g = num(); if (g === 10) v = text(num()); else if (g === 21) { v = V.getFloat32(i, true); i += 4; } else if (g === 25) { v = V.getFloat64(i, true); i += 8; } else if (g === 32 || g === 40) v = long(); else if (g === 48) { const q = num(); v = q % 2 ? -(q + 1) / 2 : q / 2; } else if (g === 56) v = !!num(); else skip(g & 7); } vals.push(v); }
      else skip(f & 7);
    }
    if (name === layer) for (let q = 0; q < at.length; q += 2) {
      i = at[q]; const p = {}; let g0 = 0, g1 = 0;
      while (i < at[q + 1]) { const f = num(); if (f === 18) { const m = num(), z = i + m; while (i < z) { const k = num(), v = num(); p[keys[k]] = vals[v]; } } else if (f === 34) { const m = num(); g0 = i; g1 = i += m; } else skip(f & 7); }
      i = g0; let x = 0, y = 0, line = null; const lines = [];
      while (i < g1) { const c = num(), op = c & 7, m = c >> 3; if (op === 7) continue; for (let k = 0; k < m; k++) { const u = num(), v = num(); x += (u >> 1) ^ -(u & 1); y += (v >> 1) ^ -(v & 1); if (op === 1) lines.push(line = [x, y]); else if (line) line.push(x, y); } }
      each(p, lines, extent);
    }
    i = end;
  }
  return extent;
}
const at_ = (z, X, Y, E) => (x, y) => [Math.atan(Math.sinh(Math.PI * (1 - 2 * (Y + y / E) / 2 ** z))) * 180 / Math.PI, (X + x / E) / 2 ** z * 360 - 180];

/* job: { zip, name, at: { lat, lon } where to start, mid: { lat, lon } the middle of the zip code, others: [[lat, lon] ...] the middles of the zip codes around it, now }
   net: how to ask. tile(z, x, y) -> ArrayBuffer or null; shape(zip) -> rings of [lon, lat] or null; centers(box) -> [[lat, lon] ...]; walls(boxes) -> [{ id, p: [[lat, lon] ...], road, name }] houses and roads; towns(box) -> [{ lat, lon, name, place }];
   cards([id ...]) -> the photos' cards; pixels(card) -> { w, h, d } a copy of the photo, 512 pixels wide */
async function scout(job, net, say = () => { }) {
  const now = job.now ?? Date.now(), SIZE = 300, WIDE = 11000, old = 12, t0 = Date.now(), did = { tiles: 0, bytes: 0 };
  const many = async (list, n, f) => { const out = []; let k = 0; await Promise.all(Array.from({ length: Math.min(n, list.length) }, async () => { while (k < list.length) { const j = k++; out[j] = await f(list[j]); } })); return out; };
  const get = async ([z, x, y]) => { const b = await net.tile(z, x, y); did.tiles++; did.bytes += b ? b.byteLength : 0; return b && b.byteLength ? b : null; };

  /* 1. the outline; without it, a place belongs to the zip code whose middle is nearest. A zip code wider than 22 km is only looked at around its town */
  let rings = null, at = job.at; try { rings = await net.shape(job.zip); } catch (e) { did.noShape = String(e && e.message || e).slice(0, 80); }
  const hit = (R, x, y) => { let c = false; for (const r of R) for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const a = r[i], b = r[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; }, span = R => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const r of R) for (const [x, y] of r) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); } return [x0, y0, x1, y1]; };
  if (rings && rings.length) { const [w, s, e, n] = span(rings), k = Math.cos((s + n) / 2 * Math.PI / 180); if (Math.max(n - s, (e - w) * k) * LAT > 2 * WIDE && net.towns) try { const size = { city: 9, town: 8, village: 5, suburb: 4, hamlet: 2 }, me = String(job.name || '').split(',')[0].toLowerCase(); let top = -99; for (const t of await net.towns([s, w, n, e])) { if (!hit(rings, t.lon, t.lat)) continue; const v = (size[t.place] || 0) + (String(t.name || '').toLowerCase() === me ? 12 : 0) - Math.hypot((t.lat - job.at.lat), (t.lon - job.at.lon) * k) * LAT / 1000 * .08; if (v > top) { top = v; at = { lat: t.lat, lon: t.lon }; did.town = t.name; } } } catch (e) { did.noTown = 1; } }
  const P = plane(at.lat, at.lon), M = P.xy(job.mid.lat, job.mid.lon); let box = P.box(0, 0, WIDE), inside;
  if (rings && rings.length) { const R = rings.map(r => r.map(([lon, lat]) => P.xy(lat, lon))); let [x0, y0, x1, y1] = span(R); inside = (x, y) => x >= x0 && x <= x1 && y >= y0 && y <= y1 && hit(R, x, y); const cx = Math.max(x0, Math.min(x1, 0)), cy = Math.max(y0, Math.min(y1, 0)); x0 = Math.max(x0, cx - WIDE); x1 = Math.min(x1, cx + WIDE); y0 = Math.max(y0, cy - WIDE); y1 = Math.min(y1, cy + WIDE); const a = P.ll(x0, y0), b = P.ll(x1, y1); box = [a[0], a[1], b[0], b[1]]; }
  else { const O = (job.others || []).map(q => P.xy(q[0], q[1])).filter(q => Math.hypot(q[0] - M[0], q[1] - M[1]) > 200); inside = (x, y) => { const d = Math.hypot(x - M[0], y - M[1]); return d < WIDE && O.every(q => Math.hypot(x - q[0], y - q[1]) >= d); }; }

  /* nobody photographed it, or only where no houses are: then at least the square in which most houses stand, around the largest place of the zip code. Its middle alone is often a field */
  const crowd = async none => { const r = { zip: job.zip, none, did, roads: [] }; try { say('homes'); let c = [0, 0]; if (net.towns) { const size = { city: 9, town: 8, village: 5, suburb: 4, hamlet: 2 }; let top = -99; for (const t of await net.towns(box)) { const p = P.xy(t.lat, t.lon); if (!inside(...p)) continue; const v = (size[t.place] || 0) - Math.hypot(p[0] - M[0], p[1] - M[1]) / 1000 * .08; if (v > top) { top = v; c = p; r.town = t.name; } } if (top > -99) [r.lat, r.lon] = P.ll(...c); }
    let C = []; for (const reach of [1300, 5000]) { C = (await net.centers(P.box(c[0], c[1], reach))).map(q => P.xy(q[0], q[1])).filter(q => inside(q[0], q[1])); if (C.length > 9) break; } let top = 0, at_ = null; const all = (x, y) => C.filter(q => Math.abs(q[0] - x) < SIZE / 2 && Math.abs(q[1] - y) < SIZE / 2); for (let i = 0; i < C.length; i += Math.max(1, Math.floor(C.length / 700))) { const n = all(...C[i]).length - Math.hypot(C[i][0] - c[0], C[i][1] - c[1]) / 400; if (n > top) { top = n; at_ = C[i]; } } if (at_) { const L = all(...at_), x = L.reduce((s, q) => s + q[0], 0) / L.length, y = L.reduce((s, q) => s + q[1], 0) / L.length; [r.lat, r.lon] = P.ll(x, y); r.houses = all(x, y).length; } } catch (e) { did.noCrowd = String(e && e.message || e).slice(0, 60); } return r; };

  /* 2. the photographed streets, from the coarse tiles */
  say('roads'); let z = 12, T = tiles(...box, z); if (T.length > 30) T = tiles(...box, z = 11); if (T.length > 30) { const n = 2 ** z, X = (at.lon + 180) / 360 * n, Y = (1 - Math.asinh(Math.tan(at.lat * Math.PI / 180)) / Math.PI) / 2 * n; T = T.sort((a, b) => Math.hypot(a[1] + .5 - X, a[2] + .5 - Y) - Math.hypot(b[1] + .5 - X, b[2] + .5 - Y)).slice(0, 30); }
  const CL = 20, seen = new Set(), key = (x, y) => (Math.floor(x / CL) + 5000) * 10007 + Math.floor(y / CL) + 5000, roads = []; let bx0 = 1e9, by0 = 1e9, bx1 = -1e9, by1 = -1e9, km = 0;
  (await many(T, 6, async q => [q, await get(q)])).forEach(([[zz, X, Y], buf]) => { if (!buf) return; read(buf, 'sequence', (p, lines, E) => { if (p.captured_at && (now - p.captured_at) / YEAR > old) return; const ll = at_(zz, X, Y, E);
    for (const l of lines) { const w = []; for (let i = 0; i < l.length; i += 2) w.push(P.xy(...ll(l[i], l[i + 1]))); let fresh = 0; for (let i = 0; i < w.length; i++) { const a = w[i], b = w[i + 1] || a, L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L > 2000) continue; for (let d = 0; d <= L; d += 10) { const u = L ? d / L : 0, x = a[0] + (b[0] - a[0]) * u, y = a[1] + (b[1] - a[1]) * u; if (Math.abs(x) > 2.4 * WIDE || Math.abs(y) > 2.4 * WIDE) continue; const k = key(x, y); if (seen.has(k) || !inside(x, y)) continue; seen.add(k); fresh++; bx0 = Math.min(bx0, x); by0 = Math.min(by0, y); bx1 = Math.max(bx1, x); by1 = Math.max(by1, y); } } if (fresh) { km += fresh * CL / 1000; roads.push(w); } } }); });
  if (!seen.size) return crowd('photos');

  /* 3. the houses, and which of them lie at such a street */
  say('houses'); const A = P.ll(bx0 - 60, by0 - 60), B = P.ll(bx1 + 60, by1 + 60), C = (await net.centers([A[0], A[1], B[0], B[1]])).map(q => P.xy(q[0], q[1])).filter(q => inside(q[0], q[1]));
  const near = C.map(([x, y]) => { for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) if (seen.has(key(x + i * CL, y + j * CL))) return 1; return 0; }), H = C.map(q => ({ p: [q] }));
  let S = []; for (const [min, share] of [[30, .7], [24, .5], [16, .35], [8, .2], [3, 0]]) { S = S.concat(spots(H, near, { size: SIZE, step: 25, min, share, top: 8 }).filter(s => S.every(t => Math.max(Math.abs(t.x - s.x), Math.abs(t.y - s.y)) >= SIZE))); if (S.length >= 5) break; }
  S = S.slice(0, 8); Object.assign(did, { km: Math.round(km), all: C.length, near: near.reduce((a, b) => a + b, 0), looked: S.length });
  if (!S.length) return crowd('houses');

  /* 4. every photo and every wall there */
  say('photos'); const RIM = 75, want = new Map(); for (const s of S) for (const t of tiles(...P.box(s.x, s.y, SIZE / 2 + RIM + 45), 14)) want.set(t.join(), t);
  const [raw, walls] = await Promise.all([many([...want.values()].slice(0, 24), 6, async q => [q, await get(q)]), net.walls(S.map(s => P.box(s.x, s.y, SIZE / 2 + RIM + 40)))]);
  const best = new Map(); raw.forEach(([[zz, X, Y], buf]) => { if (!buf) return; read(buf, 'image', (p, lines, E) => { const [x, y] = P.xy(...at_(zz, X, Y, E)(lines[0][0], lines[0][1])); if (!S.some(s => Math.max(Math.abs(s.x - x), Math.abs(s.y - y)) < SIZE / 2 + RIM + 45)) return; const f = { id: String(p.id), x, y, h: +p.compass_angle || 0, pano: !!p.is_pano, q: typeof p.quality_score === 'number' ? p.quality_score : .6, t: +p.captured_at || now };
    /* where cars passed a hundred times, one photo every few meters and in every direction is enough */
    const k = Math.floor(x / 4) + ',' + Math.floor(y / 4) + ',' + (f.pano ? 9 : Math.floor(f.h / 45)), g = best.get(k), v = f.q - (now - f.t) / YEAR * .04; if (!g || v > g.v) best.set(k, Object.assign(f, { v })); }); });
  /* where they passed even more often, fewer still: more than 7,000 only take time */
  for (let c = 6; best.size > 7000 && c < 20; c += 3) { const B = new Map(); for (const f of best.values()) { const k = Math.floor(f.x / c) + ',' + Math.floor(f.y / c) + ',' + (f.pano ? 9 : Math.floor(f.h / 60)), g = B.get(k); if (!g || f.v > g.v) B.set(k, f); } best.clear(); for (const [k, f] of B) best.set(k, f); }
  const F = [...best.values()], W = walls.filter(w => !w.road).map(w => { let p = w.p.map(q => P.xy(q[0], q[1])); if (p.length > 3 && Math.hypot(p[0][0] - p[p.length - 1][0], p[0][1] - p[p.length - 1][1]) < .01) p.pop(); let a = 0; p.forEach((q, i) => { const r = p[(i + 1) % p.length]; a += q[0] * r[1] - r[0] * q[1]; }); if (a < 0) p.reverse(); let x = 0, y = 0; for (const c of p) { x += c[0] / p.length; y += c[1] / p.length; } return { id: w.id, p, a: Math.abs(a) / 2, c: [x, y] }; }).filter(w => w.p.length > 2 && w.a > 12), RD = walls.filter(w => w.road).map(w => ({ name: w.name || '', p: w.p.map(q => P.xy(q[0], q[1])) }));
  const L = look(W, F, { now, years: old, keep: 4, far: 50, half: 36 }), within = (w, s, r) => Math.abs(w.c[0] - s.x) <= r && Math.abs(w.c[1] - s.y) <= r; let Q = [];
  for (const s of S) { const idx = W.map((w, i) => i).filter(i => within(W[i], s, SIZE / 2 + RIM + 5)), hs = idx.map(i => W[i]), kn = idx.map(i => L[i]);
    for (const [min, share] of [[30, .5], [12, .3], [3, 0]]) { const r = spots(hs, kn, { size: SIZE, step: 10, min, share, top: 1, ok: (x, y) => Math.abs(x - s.x) <= RIM + 1 && Math.abs(y - s.y) <= RIM + 1 })[0]; if (r) { Q.push(r); break; } } }
  Q.sort((a, b) => b.score - a.score); Object.assign(did, { photos: F.length, walls: W.length, geo: Q.map(c => c.known + '/' + c.houses) }); if (!Q.length) return crowd('houses');

  /* 5. open the photos. Every photo's card says how it was turned and what lens it had: only the few that show a house best are opened, and each is read once for all houses in it. The best squares first, three at a time, until no other can have more */
  say('fronts'); const byId = new Map(F.map(f => [f.id, f])), CARD = new Map(), E = new Map(), GOT = new Map(), t5 = Date.now(), dist = (x, y) => { let m = 1e9, name = ''; for (const r of RD) for (let i = 1; i < r.p.length; i++) { const a = r.p[i - 1], b = r.p[i], dx = b[0] - a[0], dy = b[1] - a[1], q = dx * dx + dy * dy, t = q ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / q)) : 0, d = Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t); if (d < m - (r.name ? 0 : 3)) { m = d; name = r.name; } } return [m, name]; };
  const ROOM = 260, BIG = 60, around = (x, y, r) => { const o = []; for (let i = 0; i < W.length; i++) if (Math.abs(W[i].c[0] - x) < r && Math.abs(W[i].c[1] - y) < r) o.push(i); return o; }, hid = new Map(), hide = i => { let o = hid.get(i); if (!o) hid.set(i, o = around(W[i].c[0], W[i].c[1], 70).filter(k => k !== i).map(k => W[k].p)); return o; }; let spent = 0, top = null;
  /* the GPS or the position worked out later: whichever keeps to the road, for each drive */
  const med = a => a.length ? a.sort((x, y) => x - y)[a.length >> 1] : 1e9, meet = async ids => { const fresh = [...new Set(ids)].filter(i => !CARD.has(i)), packs = []; for (let i = 0; i < fresh.length; i += 24) packs.push(fresh.slice(i, i + 24)); const cards = (await many(packs, 16, p => net.cards(p))).flat(), drive = new Map(), at = o => { const [lon, lat] = o.coordinates; return dist(...P.xy(lat, lon))[0]; }; for (const c of cards) { CARD.set(String(c.id), c); const k = c.sequence || '?', d = drive.get(k) || { g: [], c: [] }; drive.set(k, d); if (c.geometry) d.g.push(at(c.geometry)); if (c.computed_geometry) d.c.push(at(c.computed_geometry)); } for (const d of drive.values()) { const g = med(d.g), k = med(d.c); d.raw = g <= k + 1; d.off = Math.min(g, k) > 9; } for (const c of cards) if (!drive.get(c.sequence || '?').off) E.set(String(c.id), { e: eye(c, P.xy, drive.get(c.sequence || '?').raw), t: +c.captured_at || byId.get(String(c.id))?.t || now }); };
  /* which of the known photos show house i, the best first */
  const views = new Map(), show = i => { let v = views.get(i); if (v) return v; views.set(i, v = []); const w = W[i], o = hide(i); for (const [id, { e }] of E) { const d = Math.hypot(w.c[0] - e.x, w.c[1] - e.y); if (d > 62 || d < 3) continue; if (!e.pano) { const c = e.see(w.c[0], w.c[1], 0); if (!c || c[0] < -.35 || c[0] > 1.35) continue; } const q = view(e, w, o); if (q && q.px >= 16 && q.d <= 48 && q.share > .3) v.push({ id, s: q.s, px: q.px, d: q.d }); } return v.sort((a, b) => b.s - a.s); };
  const open = async ids => { const L = [...new Set(ids)].filter(id => !E.get(id).read).slice(0, Math.max(0, ROOM * 1.6 - spent)); L.forEach(id => E.get(id).read = 1); spent += L.length; await many(L, 48, async id => { const v = E.get(id); let im = null; try { im = await net.pixels(CARD.get(id)); did.opened = (did.opened || 0) + 1; } catch (x) { did.lost = (did.lost || 0) + 1; } if (!im) return; const wide = im.w / (im.H || im.h); if (!v.e.pano && v.e.turn & 1 && CARD.get(id).width && Math.abs(Math.log(wide * CARD.get(id).width / CARD.get(id).height)) > .3) return; const T = []; for (const i of around(v.e.x, v.e.y, 60)) { if (!v.e.pano) { const c = v.e.see(W[i].c[0], W[i].c[1], 0); if (!c || c[0] < -.35 || c[0] > 1.35) continue; } const q = view(v.e, W[i], hide(i)); if (q && q.px >= 16 && q.d <= 50 && q.share > .3 && q.s > .03) T.push([q, i]); } T.sort((a, b) => b[0].s - a[0].s); for (const [q, i] of T.slice(0, v.e.pano ? 12 : 6)) { const f = front(im, v.e, W[i], { others: hide(i) }); if (f.cols - f.out < 2) continue; let g = GOT.get(i); if (!g) GOT.set(i, g = []); g.push({ id, s: q.s, px: q.px, d: q.d, share: q.share, f }); } im.map = im.d = null; }); };
  /* one good photo for each house, and as few photos as possible: again and again the one that shows the most houses that have none yet */
  const cover = (is, cap, part) => { const by = new Map(), out = []; for (const i of is) { const v = show(i); if (!v.length || v.some(a => E.get(a.id).read && a.s > v[0].s * part)) continue; for (const a of v) if (a.s > v[0].s * part) { let m = by.get(a.id); if (!m) by.set(a.id, m = new Map()); m.set(i, a.s / v[0].s); } } while (by.size && out.length < cap) { let b = null, bs = 0; for (const [id, m] of by) { let s = 0; for (const x of m.values()) s += x; if (s > bs) { bs = s; b = id; } } const done = by.get(b); out.push(b); by.delete(b); for (const [id, m] of by) { for (const i of done.keys()) m.delete(i); if (!m.size) by.delete(id); } } return out; };
  /* what do all photos of a house say together? One that is sure is enough, or two from different places that agree */
  const verdict = i => { const all = (GOT.get(i) || []).filter(a => a.share > .42 && a.s > .05), g = all.filter(a => a.f.color).sort((a, b) => b.f.sure * Math.sqrt(b.s) - a.f.sure * Math.sqrt(a.s)); if (!g.length) return null; const b = g[0], two = g.find(a => a !== b && Math.hypot(E.get(a.id).e.x - E.get(b.id).e.x, E.get(a.id).e.y - E.get(b.id).e.y) > 4 && a.f.sure > .55); if (!(b.f.sure >= SURELY || two && b.f.sure >= SAFE) || b.f.seen < .3) return null;
    /* one place alone sees a house, while another with as good a view, or two others, see none: then it is not believed */
    const at = []; for (const a of all.sort((a, b) => b.f.sure - a.f.sure)) { const e = E.get(a.id).e, c = at.find(c => Math.hypot(c.e.x - e.x, c.e.y - e.y) < 8); if (c) c.s = Math.max(c.s, a.s); else at.push({ e, p: a.f.sure, s: a.s }); } const no = k => at.filter(c => c.p < .5 && c.s >= at[0].s * k).length; if (at.filter(c => c.p >= .55).length < 2 && (no(.5) > 1 || no(.9))) return null;
    /* its color: the paint shows in every photo, while doors, cars, trees and neighbors change from one to the next */
    const c = g.filter(a => a.f.sure >= b.f.sure * .7).slice(0, 6).map(a => ({ a, w: a.f.sure ** 2 * Math.sqrt(Math.min(a.px, 160) * a.s) })), like = (p, q) => Math.exp(-(((p[0] - q[0]) * .35) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2) / 128); let m = null, mb = -1; for (const p of c) for (const o of p.a.f.color.may) { let s = 0; for (const q of c) { let h = 0; for (const r of q.a.f.color.may) h = Math.max(h, r.p ** 1.5 * like(o.lab, r.lab)); s += q.w * h; } if (s > mb) { mb = s; m = { o, a: p.a }; } } const L = [0, 0, 0]; let ws = 0; for (const q of c) for (const r of q.a.f.color.may) { const v = q.w * r.p * like(m.o.lab, r.lab) ** 2; ws += v; for (let k = 0; k < 3; k++) L[k] += r.lab[k] * v; }
    return { b: m.a.f.sure > b.f.sure * .85 && m.a.f.seen >= .3 ? m.a : b, rgb: shown(L.map(v => v / ws)), n: c.length, sure: b.f.sure }; };
  const count = s => { const mine = around(s.x, s.y, SIZE / 2 + .01).filter(i => within(W[i], s, SIZE / 2)), got = []; for (const i of mine) { const v = verdict(i); if (v) got.push({ i, w: W[i], id: v.b.id, f: v.b.f, d: v.b.d, rgb: v.rgb, n: v.n, sure: v.sure }); } /* and before the second look: how many could it become? */ let hope = 0; for (const i of mine) { let m = 0; for (const a of GOT.get(i) || []) if (a.share > .35 && a.f.color) m = Math.max(m, a.f.sure); if (m > .55) hope += m; } return { x: s.x, y: s.y, houses: mine.length, known: got.length, hope, geo: mine.filter(i => L[i]).length, got, mine, score: hope * Math.pow(hope / Math.max(1, mine.length), .5) }; };
  for (let k = 0; k < Q.length;) { const best = top ? top.hope : 0; if (top && best && (spent >= ROOM || Q[k].known <= best * 1.1 || best >= 40) || spent >= ROOM * 1.6) break; const wave = Q.slice(k, k + (Q[k].known >= BIG ? 1 : 3)).filter(s => s.known > best); k += Q[k].known >= BIG ? 1 : 3; if (!wave.length) continue;
    const ids = []; for (const s of wave) { const close = F.filter(f => Math.max(Math.abs(f.x - s.x), Math.abs(f.y - s.y)) < SIZE / 2 + 45); if (close.length <= 150) close.forEach(f => ids.push(f.id)); else { const some = around(s.x, s.y, SIZE / 2).filter(i => L[i]); for (let r = 0; r < 4; r++) for (const i of some) { const a = r ? L[i].more[r - 1] : L[i]; if (a) ids.push(a.photo); } } } await meet([...new Set(ids)].slice(0, 380)); views.clear();
    const list = cover(wave.flatMap(s => around(s.x, s.y, SIZE / 2)), 130, wave[0].known > 120 ? .5 : .7), try_ = wave[0].known >= BIG ? 36 : 999; await open(list.slice(0, try_)); if (list.length > try_ && count(wave[0]).hope > 4) await open(list.slice(try_)); for (const s of wave) { const r = count(s); if (!top || r.score > top.score) top = Object.assign(r, { s }); } }
  /* a second and third look at the houses of the best square: from another place, so that no tree stands in front */
  if (top && top.s) for (let r = 0; r < 2; r++) { const more = new Set(), sure = new Set(top.got.filter(g => g.n > 1 || g.sure > .93 && r).map(g => g.i)); for (const i of top.mine) { if (sure.has(i)) continue; const v = show(i), a = v.find(a => !E.get(a.id).read && a.s > v[0].s * .35); if (a) more.add(a.id); } if (!more.size || spent > ROOM * 1.4) break; await open([...more].slice(0, r ? 40 : 90)); top = Object.assign(count(top.s), { s: top.s }); }
  if (!top) top = count(Q[0]);
  Object.assign(did, { looked: spent, cards: CARD.size, look: Date.now() - t5, ms: Date.now() - t0 }); if (!top.known && !top.geo) return crowd('houses');
  const shots = top.got.map(g => E.get(g.id)), when = (shots.length ? shots : top.mine.filter(i => L[i]).map(i => byId.get(L[i].photo))).map(f => f.t).sort((a, b) => a - b), [lat, lon] = P.ll(top.x, top.y), r5 = v => Math.round(v * 1e5) / 1e5, hex = c => c ? c.map(v => v.toString(16).padStart(2, '0')).join('') : '';
  const names = {}; for (const v of shots) { const n = dist(v.e.x, v.e.y)[1]; if (n) names[n] = (names[n] || 0) + 1; } const street = Object.entries(names).sort((a, b) => b[1] - a[1]).slice(0, 2).map(a => a[0]);
  /* the photographed streets around it, for the map: only what can be seen on the table */
  const drawn = new Set(), lines = []; for (const w of roads) { let run = []; const end = () => { if (run.length > 1) lines.push(run.map(q => P.ll(q[0], q[1]).map(r5))); run = []; }; for (let i = 0; i < w.length - 1; i++) { const a = w[i], b = w[i + 1], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 12)); for (let k = 0; k <= n; k++) { const x = a[0] + (b[0] - a[0]) * k / n, y = a[1] + (b[1] - a[1]) * k / n; if (Math.max(Math.abs(x - top.x), Math.abs(y - top.y)) > 470 || !inside(x, y)) { end(); continue; } const q = Math.floor(x / 9) + ',' + Math.floor(y / 9), dup = drawn.has(q); drawn.add(q); const l = run[run.length - 1]; if (dup) { if (run.length && run.length < 2) run = []; else end(); continue; } if (!l || Math.hypot(l[0] - x, l[1] - y) > 11) run.push([x, y]); } } end(); if (lines.length > 260) break; }
  /* the month most of the photos were taken in, if one stands out */
  const by = {}; for (const t of when) { const d = new Date(t), k = d.getUTCFullYear() + '-' + (d.getUTCMonth() + 1); by[k] = (by[k] || 0) + 1; } const m = Object.entries(by).sort((a, b) => b[1] - a[1])[0], month = m && m[1] > when.length * .5 ? m[0] : '';
  const pct = (a, q) => a.length ? a[Math.min(a.length - 1, Math.floor(a.length * q))] : 0;
  return { zip: job.zip, lat: +lat.toFixed(6), lon: +lon.toFixed(6), size: SIZE, houses: top.houses, known: top.known, near: top.geo, street, when: pct(when, .5), first: when[0] || 0, last: when[when.length - 1] || 0, most: month, round: shots.length ? +(shots.filter(v => v.e.pano).length / shots.length).toFixed(2) : 0,
    seen: top.got.map(g => [g.w.id, hex(g.rgb), g.id, +g.f.seen.toFixed(2)]), roads: lines, did };
}

/* The scout's way out of the house: who is asked, how long we wait, and what the page is told */
const CENSUS = 'https://tigerweb.geo.census.gov/arcgis/rest/services/Census2020/PUMA_TAD_TAZ_UGA_ZCTA/MapServer/2/query', OSM = ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter'];
const get = async (u, ms, kind, o, c = new AbortController()) => { const t = setTimeout(() => c.abort(), ms); try { const r = await fetch(u, Object.assign({ signal: c.signal }, o)); if (r.status === 204 || r.status === 404) return null; if (!r.ok) throw new Error(r.status + ' ' + (await r.text().catch(() => '')).slice(0, 60)); return await r[kind](); } finally { clearTimeout(t); } };
/* two houses keep the same map. When one is busy or has said nothing for three seconds, the other is asked too; the first answer counts, and who gave it is asked first the next time. When both are busy, they are asked once more */
const osm = (q, ms, kind) => new Promise((ok, no) => { const L = OSM.slice(), C = []; let i = 0, open = 0, t = 0, again = 1; const next = () => { clearTimeout(t); if (i >= L.length) return; const u = L[i++], c = new AbortController(); C.push(c); open++; if (i < L.length) t = setTimeout(next, 3000); get(u, ms, kind, { method: 'POST', body: new URLSearchParams({ data: q }) }, c).then(r => { clearTimeout(t); i = L.length; again = 0; for (const x of C) if (x !== c) x.abort(); OSM.splice(OSM.indexOf(u), 1); OSM.unshift(u); ok(r); }, e => { open--; next(); if (open) return; if (again) { again = i = 0; t = setTimeout(next, 1500); return; } no(new Error('the house map did not answer: ' + String(e && e.message || e).slice(0, 60))); }); }; next(); });
let pad = null;
const five = b => b.map(v => v.toFixed(5)).join(',');
const net = base => ({
  tile: async (z, x, y) => { let bad; for (let i = 0; i < 2; i++) try { return await get(`${base}/mly/${z}/${x}/${y}?v=2`, 14000, 'arrayBuffer'); } catch (e) { bad = e; if (/^(403|429|503)/.test(e.message)) break; } throw new Error('the photo library did not answer: ' + bad.message); },
  shape: async zip => { const j = await get(`${CENSUS}?where=BASENAME%3D%27${zip}%27&outFields=BASENAME&returnGeometry=true&outSR=4326&geometryPrecision=5&maxAllowableOffset=0.0002&f=json`, 7000, 'json'), f = j && j.features && j.features[0]; return f && f.geometry && f.geometry.rings || null; },
  centers: async b => (await osm(`[out:csv(::lat,::lon;false;" ")][timeout:25];way["building"](${five(b)});out center 60000;`, 28000, 'text') || '').trim().split('\n').map(l => l.split(' ').map(Number)).filter(q => q.length === 2 && isFinite(q[0]) && isFinite(q[1])),
  towns: async b => ((await osm(`[out:json][timeout:15];node["place"~"^(city|town|village|hamlet|suburb)$"](${five(b)});out body 400;`, 18000, 'json') || {}).elements || []).map(e => ({ lat: e.lat, lon: e.lon, name: (e.tags || {}).name, place: (e.tags || {}).place })),
  /* the houses and the roads in one question */
  walls: async bs => ((await osm(`[out:json][timeout:25];(${bs.map(b => `way["building"](${five(b)});way["highway"~"^(motorway|trunk|primary|secondary|tertiary|unclassified|residential|living_street|service)(_link)?$"](${five(b)});`).join('')});out tags geom 14000;`, 28000, 'json') || {}).elements || []).filter(e => e.geometry && e.geometry.length > ((e.tags || {}).building ? 3 : 1)).map(e => ({ id: e.id, road: !(e.tags || {}).building, name: (e.tags || {}).name, kind: (e.tags || {}).highway || (e.tags || {}).building, lanes: (e.tags || {}).lanes, p: e.geometry.map(q => [q.lat, q.lon]) })),
  cards: async ids => await get(`${base}/mly/photos/${ids.join(',')}`, 16000, 'json') || [],
  /* a copy of the photo, 512 pixels wide. Of a panorama only the strip around the horizon, but four times as wide: there it takes that many to show a house as large */
  pixels: async c => { const f = await get(c.is_pano && c.thumb_2048_url || c.thumb_1024_url || c.thumb_256_url, 12000, 'blob'), b = await createImageBitmap(f, c.is_pano ? {} : { resizeWidth: 512, resizeQuality: 'medium' }), H = b.height, y0 = c.is_pano ? Math.round(H * .3) : 0, h = c.is_pano ? Math.round(H * .36) : H; if (!pad) pad = new OffscreenCanvas(16, 16); pad.width = b.width; pad.height = h; const g = pad.getContext('2d', { willReadFrequently: true }); g.drawImage(b, 0, -y0); const r = { w: b.width, h, d: g.getImageData(0, 0, b.width, h).data, y0, H }; b.close(); return r; }
});
self.onmessage = async m => { const { n, job, base } = m.data; try { self.postMessage({ n, done: await scout(job, net(base), say => self.postMessage({ n, say })) }); } catch (e) { self.postMessage({ n, bad: String(e && e.message || e).slice(0, 200) }); } };
