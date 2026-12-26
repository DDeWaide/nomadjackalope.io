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
   There the pixels are sorted: sky, leaves, darkness, or something built. How much of the front is built is how much of the house can be seen; the color most of its wall has is the color of the house.
   A picture is { w, h, d } with d as from getImageData. Meters: x east, y north, z up, with the camera at z = 0 and the street about 2 m below it. */

/* card: as the photo library sends it. raw: trust the position of the GPS, not the one the library worked out later (which of the two fits the road better is decided for each drive) */
function eye(card, xy, raw = true) {
  const g = (raw && card.geometry || card.computed_geometry || card.geometry).coordinates, [x0, y0] = xy(g[1], g[0]), W = card.width || 4, H = card.height || 3, S = Math.max(W, H), c = card.camera_parameters || [], pano = !!card.is_pano || /spher|equi/.test(card.camera_type || ''), f = c[0] || .6, k1 = c[1] || 0, k2 = c[2] || 0; let R = card.computed_rotation;
  if (R && R.length === 3) { const t = Math.hypot(R[0], R[1], R[2]) || 1e-9, x = R[0] / t, y = R[1] / t, z = R[2] / t, a = Math.cos(t), s = Math.sin(t), q = 1 - a; R = [[q * x * x + a, q * x * y - s * z, q * x * z + s * y], [q * x * y + s * z, q * y * y + a, q * y * z - s * x], [q * x * z - s * y, q * y * z + s * x, q * z * z + a]]; }
  else { const a = (card.computed_compass_angle ?? card.compass_angle ?? 0) * Math.PI / 180; R = [[Math.cos(a), -Math.sin(a), 0], [0, 0, -1], [Math.sin(a), Math.cos(a), 0]]; }
  const see = (x, y, z) => { const a = x - x0, b = y - y0, X = R[0][0] * a + R[0][1] * b + R[0][2] * z, Y = R[1][0] * a + R[1][1] * b + R[1][2] * z, Z = R[2][0] * a + R[2][1] * b + R[2][2] * z; if (pano) return [.5 + Math.atan2(X, Z) / (2 * Math.PI), .5 + Math.atan2(Y, Math.hypot(X, Z)) / Math.PI, Math.hypot(X, Y, Z)]; if (Z < .5) return null; const u = X / Z, v = Y / Z, r = u * u + v * v; if (r > 5) return null; const d = 1 + r * (k1 + k2 * r); if (1 + 3 * r * k1 + 5 * r * r * k2 <= 0) return null; return [.5 + f * u * d * S / W, .5 + f * v * d * S / H, Z]; };
  return { x: x0, y: y0, pano, see };
}

/* the sky comes down from the upper edge: for each column the first row that is not sky any more. A white house below its roof is not sky, however white it is */
function skyline(im) {
  if (im.sky) return im.sky; const { w, h, d } = im, S = im.sky = new Int16Array(w), gap = Math.max(1, Math.round(h / 90));
  for (let x = 0; x < w; x++) { let y = 0, miss = 0, last = 0; for (; y < h; y++) { const o = (y * w + x) * 4, r = d[o], g = d[o + 1], b = d[o + 2], l = (r + g + b) / 765; if (l > .4 && b >= r - 6 && 2 * g - r - b < 14 && (l > .62 || b > r + 8)) { miss = 0; last = y + 1; } else if (++miss > gap) break; } S[x] = last; }
  return S;
}

/* one pixel: 0 built, 1 sky, 2 leaves and grass, 3 too dark to tell */
const kind = (im, S, x, y) => { if (y < S[x]) return 1; const o = (y * im.w + x) * 4, r = im.d[o], g = im.d[o + 1], b = im.d[o + 2], s = r + g + b + 1, e = (2 * g - r - b) / s, l = s / 766; if (l < .12) return 3; /* leaves are a strong green; a pale green can be paint */ if (e > (l > .48 ? .095 : .045) && g > r * .97) return 2; if (e > .02 && l < .32) return 2; return 0; };
const rough = (im, x, y) => { const { w, h, d } = im, L = (a, b) => { const o = (Math.max(0, Math.min(h - 1, b)) * w + Math.max(0, Math.min(w - 1, a))) * 4; return d[o] + d[o + 1] + d[o + 2]; }; return (Math.abs(L(x - 1, y) - L(x + 1, y)) + Math.abs(L(x, y - 1) - L(x, y + 1))) / 765; };

/* does the outline p stand between (x, y) and (a, b)? */
const between = (p, x, y, a, b) => { for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const c = p[j], d = p[i], s = (a - x) * (c[1] - y) - (b - y) * (c[0] - x), t = (a - x) * (d[1] - y) - (b - y) * (d[0] - x); if (s * t >= 0) continue; const u = (d[0] - c[0]) * (y - c[1]) - (d[1] - c[1]) * (x - c[0]), v = (d[0] - c[0]) * (b - c[1]) - (d[1] - c[1]) * (a - c[0]); if (u * v < 0) return true; } return false; };

/* w: { p: outline in meters }, o.others: the outlines that could stand in front of it. Gives how much of the walls that face the camera can be seen (0 to 1), how wide that is in the picture (0 to 1), and the color of the wall */
function front(im, e, w, o = {}) {
  const TOP = o.top ?? 9, S = skyline(im), n = w.p.length, base = -(o.up ?? 2), wall = []; let cols = 0, ok = 0, u0 = 1e9, u1 = -1e9, uu = null, out = 0;
  for (let k = 0; k < n; k++) { const p = w.p[k], q = w.p[(k + 1) % n], nx = q[1] - p[1], ny = p[0] - q[0], L = Math.hypot(nx, ny); if (L < 1.5) continue; const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2, D = Math.hypot(e.x - mx, e.y - my); if (((e.x - mx) * nx + (e.y - my) * ny) / (L * D) < .12) continue; const N = Math.max(2, Math.ceil(L / .3)); let last = -99;
    for (let i = 0; i <= N; i++) { const x = p[0] + (q[0] - p[0]) * i / N, y = p[1] + (q[1] - p[1]) * i / N, a = e.see(x, y, base), t = e.see(x, y, base + TOP); if (!a || !t) continue; if (e.pano) { if (uu === null) uu = a[0]; for (const v of [a, t]) { while (v[0] - uu > .5) v[0]--; while (v[0] - uu < -.5) v[0]++; } } const X = a[0] * im.w; if (Math.abs(X - last) < .95) continue; last = X; cols++; if (!e.pano && (a[0] < .004 || a[0] > .996)) { out++; continue; } if (o.others && o.others.some(q => q !== w.p && between(q, e.x, e.y, x + (e.x - x) * .01, y + (e.y - y) * .01))) continue; u0 = Math.min(u0, a[0]); u1 = Math.max(u1, a[0]);
      const m = Math.max(5, Math.round(Math.abs(t[1] - a[1]) * im.h)), one = TOP / m; let run = 0, skip = 0, from = 0, best = 0, b0 = 0, b1 = 0;
      for (let s = 0; s <= m; s++) { const f = s / m, Y = Math.round((a[1] + (t[1] - a[1]) * f) * im.h); let XX = Math.round((a[0] + (t[0] - a[0]) * f) * im.w); if (e.pano) XX = ((XX % im.w) + im.w) % im.w; if (XX < 0 || Y < 0 || XX >= im.w || Y >= im.h || f * TOP < .4) continue; const c = kind(im, S, XX, Y); if (c === 0) { if (!run) from = s; run += rough(im, XX, Y) < .16 ? 1 : .55; skip = 0; if (run > best) { best = run; b0 = from; b1 = s; } } else if (c === 3) { if (run && ++skip > m * .06 + 1) run = 0; } else if (run && ++skip > m * .02 + 1) run = 0; }
      if (best * one < 1.9) continue; ok++;
      /* the wall is the lower part of what was found; above it comes the roof */
      const hi = Math.min(b1, b0 + Math.max(2, Math.round(2.7 / one))); for (let s = b0 + (hi - b0 > 4 ? 1 : 0); s <= hi; s++) { const f = s / m, Y = Math.round((a[1] + (t[1] - a[1]) * f) * im.h); let XX = Math.round((a[0] + (t[0] - a[0]) * f) * im.w); if (e.pano) XX = ((XX % im.w) + im.w) % im.w; if (XX < 0 || Y < 0 || XX >= im.w || Y >= im.h || kind(im, S, XX, Y) !== 0) continue; const z = (Y * im.w + XX) * 4; wall.push(im.d[z], im.d[z + 1], im.d[z + 2], rough(im, XX, Y) < .1 ? 1 : .3); }
    } }
  const r = { seen: cols ? ok / cols : 0, wide: u1 > u0 ? u1 - u0 : 0, u0, u1, cols, out }; if (wall.length >= 24 * 4 / 4) r.color = paint(wall); return r;
}

/* the color that most of the wall has: the fullest corner of the color space, and the middle of what lies in it. Windows, doors and trim are fewer */
function paint(a) {
  const B = 20, H = new Map(), n = a.length / 4; for (let i = 0; i < a.length; i += 4) { const k = [a[i], a[i + 1], a[i + 2]].map(v => Math.floor(v / B)); for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) { const q = (k[0] + x) * 10000 + (k[1] + y) * 100 + k[2] + z; H.set(q, (H.get(q) || 0) + a[i + 3] * (x || y || z ? .5 : 1)); } }
  let top = 0, at = 0; for (const [k, v] of H) { const l = Math.floor(k / 10000) + Math.floor(k / 100) % 100 + k % 100, t = v * (l < 9 ? .5 : 1); if (t > top) { top = t; at = k; } } const c = [Math.floor(at / 10000), Math.floor(at / 100) % 100, at % 100].map(v => (v + .5) * B), s = [0, 0, 0]; let m = 0;
  for (let i = 0; i < a.length; i += 4) { if (Math.max(Math.abs(a[i] - c[0]), Math.abs(a[i + 1] - c[1]), Math.abs(a[i + 2] - c[2])) > B * 1.5) continue; const w = a[i + 3]; s[0] += a[i] * w; s[1] += a[i + 1] * w; s[2] += a[i + 2] * w; m += w; }
  return m ? { rgb: s.map(v => Math.round(v / m)), sure: +(m / n).toFixed(2), n } : null;
}

/* Runs beside the page as a Web Worker, so that the museum never stutters while it reads.
   A zip code goes in. Out comes the square of 300 m in which the most houses have a street photo of their front:
   1. the outline of the zip code (U.S. Census)
   2. which streets were photographed at all (Mapillary's coarse tiles: lines)
   3. where the houses stand (OpenStreetMap) and which of them lie at such a street: a handful of squares worth a closer look
   4. in those squares every photo and every wall: from where could which front be seen?
   5. in the best of them the photos themselves: is there a house at that spot in the picture, or a tree? And what color is it? The square with the most houses that can really be seen wins.
   build.py puts finder.js and eye.js in front of this file and writes them all as cryptids/scout.js. */

const LAT = 111320, YEAR = 31557600000;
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
   cards([id ...]) -> the photos' cards; pixels(card) -> { w, h, d } a small copy of the photo */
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

  /* 2. the photographed streets, from the coarse tiles */
  say('roads'); let z = 12, T = tiles(...box, z); if (T.length > 30) T = tiles(...box, z = 11); if (T.length > 30) { const n = 2 ** z, X = (at.lon + 180) / 360 * n, Y = (1 - Math.asinh(Math.tan(at.lat * Math.PI / 180)) / Math.PI) / 2 * n; T = T.sort((a, b) => Math.hypot(a[1] + .5 - X, a[2] + .5 - Y) - Math.hypot(b[1] + .5 - X, b[2] + .5 - Y)).slice(0, 30); }
  const CL = 20, seen = new Set(), key = (x, y) => (Math.floor(x / CL) + 5000) * 10007 + Math.floor(y / CL) + 5000, roads = []; let bx0 = 1e9, by0 = 1e9, bx1 = -1e9, by1 = -1e9, km = 0;
  (await many(T, 6, async q => [q, await get(q)])).forEach(([[zz, X, Y], buf]) => { if (!buf) return; read(buf, 'sequence', (p, lines, E) => { if (p.captured_at && (now - p.captured_at) / YEAR > old) return; const ll = at_(zz, X, Y, E);
    for (const l of lines) { const w = []; for (let i = 0; i < l.length; i += 2) w.push(P.xy(...ll(l[i], l[i + 1]))); let fresh = 0; for (let i = 0; i < w.length; i++) { const a = w[i], b = w[i + 1] || a, L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L > 2000) continue; for (let d = 0; d <= L; d += 10) { const u = L ? d / L : 0, x = a[0] + (b[0] - a[0]) * u, y = a[1] + (b[1] - a[1]) * u; if (Math.abs(x) > 2.4 * WIDE || Math.abs(y) > 2.4 * WIDE) continue; const k = key(x, y); if (seen.has(k) || !inside(x, y)) continue; seen.add(k); fresh++; bx0 = Math.min(bx0, x); by0 = Math.min(by0, y); bx1 = Math.max(bx1, x); by1 = Math.max(by1, y); } } if (fresh) { km += fresh * CL / 1000; roads.push(w); } } }); });
  if (!seen.size) return { zip: job.zip, none: 'photos', did };

  /* 3. the houses, and which of them lie at such a street */
  say('houses'); const A = P.ll(bx0 - 60, by0 - 60), B = P.ll(bx1 + 60, by1 + 60), C = (await net.centers([A[0], A[1], B[0], B[1]])).map(q => P.xy(q[0], q[1])).filter(q => inside(q[0], q[1]));
  const near = C.map(([x, y]) => { for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) if (seen.has(key(x + i * CL, y + j * CL))) return 1; return 0; }), H = C.map(q => ({ p: [q] }));
  let S = []; for (const [min, share] of [[30, .7], [24, .5], [16, .35], [8, .2], [3, 0]]) { S = S.concat(spots(H, near, { size: SIZE, step: 25, min, share, top: 8 }).filter(s => S.every(t => Math.max(Math.abs(t.x - s.x), Math.abs(t.y - s.y)) >= SIZE))); if (S.length >= 5) break; }
  S = S.slice(0, 8); Object.assign(did, { km: Math.round(km), all: C.length, near: near.reduce((a, b) => a + b, 0), looked: S.length });
  if (!S.length) return { zip: job.zip, none: 'houses', did, roads: [] };

  /* 4. every photo and every wall there */
  say('photos'); const RIM = 75, want = new Map(); for (const s of S) for (const t of tiles(...P.box(s.x, s.y, SIZE / 2 + RIM + 45), 14)) want.set(t.join(), t);
  const [raw, walls] = await Promise.all([many([...want.values()].slice(0, 24), 6, async q => [q, await get(q)]), net.walls(S.map(s => P.box(s.x, s.y, SIZE / 2 + RIM + 40)))]);
  const best = new Map(); raw.forEach(([[zz, X, Y], buf]) => { if (!buf) return; read(buf, 'image', (p, lines, E) => { const [x, y] = P.xy(...at_(zz, X, Y, E)(lines[0][0], lines[0][1])); if (!S.some(s => Math.max(Math.abs(s.x - x), Math.abs(s.y - y)) < SIZE / 2 + RIM + 45)) return; const f = { id: String(p.id), x, y, h: +p.compass_angle || 0, pano: !!p.is_pano, q: typeof p.quality_score === 'number' ? p.quality_score : .6, t: +p.captured_at || now };
    /* where cars passed a hundred times, one photo every few meters and in every direction is enough */
    const k = Math.floor(x / 4) + ',' + Math.floor(y / 4) + ',' + (f.pano ? 9 : Math.floor(f.h / 45)), g = best.get(k), v = f.q - (now - f.t) / YEAR * .04; if (!g || v > g.v) best.set(k, Object.assign(f, { v })); }); });
  const F = [...best.values()], W = walls.filter(w => !w.road).map(w => { let p = w.p.map(q => P.xy(q[0], q[1])); if (p.length > 3 && Math.hypot(p[0][0] - p[p.length - 1][0], p[0][1] - p[p.length - 1][1]) < .01) p.pop(); let a = 0; p.forEach((q, i) => { const r = p[(i + 1) % p.length]; a += q[0] * r[1] - r[0] * q[1]; }); if (a < 0) p.reverse(); let x = 0, y = 0; for (const c of p) { x += c[0] / p.length; y += c[1] / p.length; } return { id: w.id, p, a: Math.abs(a) / 2, c: [x, y] }; }).filter(w => w.p.length > 2 && w.a > 12), RD = walls.filter(w => w.road).map(w => ({ name: w.name || '', p: w.p.map(q => P.xy(q[0], q[1])) }));
  const L = look(W, F, { now, years: old, keep: 4 }), within = (w, s, r) => Math.abs(w.c[0] - s.x) <= r && Math.abs(w.c[1] - s.y) <= r; let Q = [];
  for (const s of S) { const idx = W.map((w, i) => i).filter(i => within(W[i], s, SIZE / 2 + RIM + 5)), hs = idx.map(i => W[i]), kn = idx.map(i => L[i]);
    for (const [min, share] of [[30, .5], [12, .3], [3, 0]]) { const r = spots(hs, kn, { size: SIZE, step: 10, min, share, top: 1, ok: (x, y) => Math.abs(x - s.x) <= RIM + 1 && Math.abs(y - s.y) <= RIM + 1 })[0]; if (r) { Q.push(r); break; } } }
  Q.sort((a, b) => b.score - a.score); Object.assign(did, { photos: F.length, walls: W.length, geo: Q.map(c => c.known + '/' + c.houses) }); if (!Q.length) return { zip: job.zip, none: 'houses', did, roads: [] };

  /* 5. open the photos. The best squares first, until enough photos were looked at */
  say('fronts'); const byId = new Map(F.map(f => [f.id, f])), E = new Map(), dist = (x, y) => { let m = 1e9, name = ''; for (const r of RD) for (let i = 1; i < r.p.length; i++) { const a = r.p[i - 1], b = r.p[i], dx = b[0] - a[0], dy = b[1] - a[1], q = dx * dx + dy * dy, t = q ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / q)) : 0, d = Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t); if (d < m - (r.name ? 0 : 3)) { m = d; name = r.name; } } return [m, name]; };
  let top = null, spent = 0; const ROOM = 330;
  for (const s of Q) { if (top && top.known && (spent >= ROOM || s.known <= top.known) || spent >= ROOM * 2.2) break; const mine = W.map((w, i) => i).filter(i => within(W[i], s, SIZE / 2)), ids = new Map(), some = mine.filter(i => L[i]);
    /* few photos: look at all that are near. Many: the four that should show each house best */
    const close = F.filter(f => Math.max(Math.abs(f.x - s.x), Math.abs(f.y - s.y)) < SIZE / 2 + 55); if (close.length <= 120) close.forEach(f => ids.set(f.id, 1)); else for (let r = 0; r < 4; r++) for (const i of some) { const a = r ? L[i].more[r - 1] : L[i]; if (a && ids.size < ROOM) ids.set(a.photo, 1); }
    const fresh = [...ids.keys()].filter(i => !E.has(i)), packs = []; for (let i = 0; i < fresh.length; i += 50) packs.push(fresh.slice(i, i + 50)); const cards = (await many(packs, 4, p => net.cards(p))).flat(); spent += cards.length;
    /* the GPS or the position worked out later: whichever keeps to the road, for each drive */
    const drive = new Map(); for (const c of cards) { const k = c.sequence || '?', d = drive.get(k) || { g: [], c: [] }; drive.set(k, d); const at = o => { const [lon, lat] = o.coordinates; return dist(...P.xy(lat, lon))[0]; }; if (c.geometry) d.g.push(at(c.geometry)); if (c.computed_geometry) d.c.push(at(c.computed_geometry)); } const med = a => a.length ? a.sort((x, y) => x - y)[a.length >> 1] : 1e9, raw = k => { const d = drive.get(k); return med(d.g) <= med(d.c) + 1; };
    await many(cards, 16, async c => { let im = null; try { im = await net.pixels(c); did.opened = (did.opened || 0) + 1; } catch (e) { did.lost = (did.lost || 0) + 1; } if (im) E.set(String(c.id), { im, e: eye(c, P.xy, raw(c.sequence || '?')), t: +c.captured_at || byId.get(String(c.id))?.t || now }); });
    const got = []; for (const i of mine) { const w = W[i], others = W.filter(o => o !== w && Math.abs(o.c[0] - w.c[0]) < 90 && Math.abs(o.c[1] - w.c[1]) < 90).map(o => o.p); let b = null; for (const id of ids.keys()) { const v = E.get(id); if (!v) continue; const d = Math.hypot(w.c[0] - v.e.x, w.c[1] - v.e.y); if (d > 85 || d < 4) continue; const f = front(v.im, v.e, w, { others }); if (f.cols < 3 || f.seen < .3 || f.out > f.cols * .5) continue; const m = f.seen * Math.min(f.wide * v.im.w, 90) * (f.color ? .4 + .6 * f.color.sure : .2); if (!b || m > b.m) b = { m, id, f, d }; } if (b) got.push({ i, w, ...b }); }
    const r = { x: s.x, y: s.y, houses: mine.length, known: got.length, geo: some.length, got, mine, score: got.length * Math.pow(got.length / Math.max(1, mine.length), .5) }; if (!top || r.score > top.score) top = r; }
  Object.assign(did, { looked: spent, ms: Date.now() - t0 }); if (!top.known && !top.geo) return { zip: job.zip, none: 'houses', did, roads: [] };
  const shots = top.got.map(g => E.get(g.id)), when = (shots.length ? shots : top.mine.filter(i => L[i]).map(i => byId.get(L[i].photo))).map(f => f.t).sort((a, b) => a - b), [lat, lon] = P.ll(top.x, top.y), r5 = v => Math.round(v * 1e5) / 1e5, hex = c => c ? c.rgb.map(v => v.toString(16).padStart(2, '0')).join('') : '';
  const names = {}; for (const v of shots) { const n = dist(v.e.x, v.e.y)[1]; if (n) names[n] = (names[n] || 0) + 1; } const street = Object.entries(names).sort((a, b) => b[1] - a[1]).slice(0, 2).map(a => a[0]);
  /* the photographed streets around it, for the map: only what can be seen on the table */
  const drawn = new Set(), lines = []; for (const w of roads) { let run = []; const end = () => { if (run.length > 1) lines.push(run.map(q => P.ll(q[0], q[1]).map(r5))); run = []; }; for (let i = 0; i < w.length - 1; i++) { const a = w[i], b = w[i + 1], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 12)); for (let k = 0; k <= n; k++) { const x = a[0] + (b[0] - a[0]) * k / n, y = a[1] + (b[1] - a[1]) * k / n; if (Math.max(Math.abs(x - top.x), Math.abs(y - top.y)) > 470 || !inside(x, y)) { end(); continue; } const q = Math.floor(x / 9) + ',' + Math.floor(y / 9), dup = drawn.has(q); drawn.add(q); const l = run[run.length - 1]; if (dup) { if (run.length && run.length < 2) run = []; else end(); continue; } if (!l || Math.hypot(l[0] - x, l[1] - y) > 11) run.push([x, y]); } } end(); if (lines.length > 260) break; }
  /* the month most of the photos were taken in, if one stands out */
  const by = {}; for (const t of when) { const d = new Date(t), k = d.getUTCFullYear() + '-' + (d.getUTCMonth() + 1); by[k] = (by[k] || 0) + 1; } const m = Object.entries(by).sort((a, b) => b[1] - a[1])[0], month = m && m[1] > when.length * .5 ? m[0] : '';
  const pct = (a, q) => a.length ? a[Math.min(a.length - 1, Math.floor(a.length * q))] : 0;
  return { zip: job.zip, lat: +lat.toFixed(6), lon: +lon.toFixed(6), size: SIZE, houses: top.houses, known: top.known, near: top.geo, street, when: pct(when, .5), first: when[0] || 0, last: when[when.length - 1] || 0, most: month, round: shots.length ? +(shots.filter(v => v.e.pano).length / shots.length).toFixed(2) : 0,
    seen: top.got.map(g => [g.w.id, hex(g.f.color), g.id, +g.f.seen.toFixed(2)]), roads: lines, did };
}

/* The scout's way out of the house: who is asked, how long we wait, and what the page is told */
const CENSUS = 'https://tigerweb.geo.census.gov/arcgis/rest/services/Census2020/PUMA_TAD_TAZ_UGA_ZCTA/MapServer/2/query', OSM = ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter'];
const get = async (u, ms, kind, o) => { const c = new AbortController(), t = setTimeout(() => c.abort(), ms); try { const r = await fetch(u, Object.assign({ signal: c.signal }, o)); if (r.status === 204 || r.status === 404) return null; if (!r.ok) throw new Error(r.status + ' ' + (await r.text().catch(() => '')).slice(0, 60)); return await r[kind](); } finally { clearTimeout(t); } };
/* two houses keep the same map: when one is busy, the other is asked */
const osm = async (q, ms, kind) => { let bad; for (const u of OSM) try { return await get(u, ms, kind, { method: 'POST', body: new URLSearchParams({ data: q }) }); } catch (e) { bad = e; } throw new Error('the house map did not answer: ' + String(bad && bad.message || bad).slice(0, 60)); };
const five = b => b.map(v => v.toFixed(5)).join(',');
const net = base => ({
  tile: async (z, x, y) => { let bad; for (let i = 0; i < 2; i++) try { return await get(`${base}/mly/${z}/${x}/${y}?v=2`, 14000, 'arrayBuffer'); } catch (e) { bad = e; if (/^(403|429|503)/.test(e.message)) break; } throw new Error('the photo library did not answer: ' + bad.message); },
  shape: async zip => { const j = await get(`${CENSUS}?where=BASENAME%3D%27${zip}%27&outFields=BASENAME&returnGeometry=true&outSR=4326&geometryPrecision=5&maxAllowableOffset=0.0002&f=json`, 7000, 'json'), f = j && j.features && j.features[0]; return f && f.geometry && f.geometry.rings || null; },
  centers: async b => (await osm(`[out:csv(::lat,::lon;false;" ")][timeout:25];way["building"](${five(b)});out center 60000;`, 28000, 'text') || '').trim().split('\n').map(l => l.split(' ').map(Number)).filter(q => q.length === 2 && isFinite(q[0]) && isFinite(q[1])),
  towns: async b => ((await osm(`[out:json][timeout:15];node["place"~"^(city|town|village|hamlet|suburb)$"](${five(b)});out body 400;`, 18000, 'json') || {}).elements || []).map(e => ({ lat: e.lat, lon: e.lon, name: (e.tags || {}).name, place: (e.tags || {}).place })),
  /* the houses and the roads in one question */
  walls: async bs => ((await osm(`[out:json][timeout:25];(${bs.map(b => `way["building"](${five(b)});way["highway"~"^(motorway|trunk|primary|secondary|tertiary|unclassified|residential|living_street|service)(_link)?$"](${five(b)});`).join('')});out tags geom 14000;`, 28000, 'json') || {}).elements || []).filter(e => e.geometry && e.geometry.length > ((e.tags || {}).building ? 3 : 1)).map(e => ({ id: e.id, road: !(e.tags || {}).building, name: (e.tags || {}).name, p: e.geometry.map(q => [q.lat, q.lon]) })),
  cards: async ids => await get(`${base}/mly/photos/${ids.join(',')}`, 16000, 'json') || [],
  pixels: async c => { const b = await createImageBitmap(await get(c.thumb_256_url, 12000, 'blob')), k = new OffscreenCanvas(b.width, b.height), g = k.getContext('2d', { willReadFrequently: true }); g.drawImage(b, 0, 0); b.close(); return { w: k.width, h: k.height, d: g.getImageData(0, 0, k.width, k.height).data }; }
});
self.onmessage = async m => { const { n, job, base } = m.data; try { self.postMessage({ n, done: await scout(job, net(base), say => self.postMessage({ n, say })) }); } catch (e) { self.postMessage({ n, bad: String(e && e.message || e).slice(0, 200) }); } };
