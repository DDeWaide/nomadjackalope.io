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
export function look(houses, photos, o = {}) {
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
export function spots(houses, shown, o = {}) {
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
export function tiles(south, west, north, east, z = 14) {
  const n = 2 ** z, X = l => Math.floor((l + 180) / 360 * n), Y = l => Math.floor((1 - Math.asinh(Math.tan(l * Math.PI / 180)) / Math.PI) / 2 * n), out = [];
  for (let x = X(west); x <= X(east); x++) for (let y = Y(north); y <= Y(south); y++) out.push([z, x, y]);
  return out;
}
