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
function crosses(a, b, p) {                       /* does the line a-b run through outline p? */
  for (let i = 0; i < p.length; i++) {
    const c = p[i], d = p[(i + 1) % p.length];
    const s = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]), t = (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]);
    const u = (d[0] - c[0]) * (a[1] - c[1]) - (d[1] - c[1]) * (a[0] - c[0]), v = (d[0] - c[0]) * (b[1] - c[1]) - (d[1] - c[1]) * (b[0] - c[0]);
    if (s * t < 0 && u * v < 0) return true;
  }
  return false;
}

/* For every house, the photo that shows its front best. A photo counts when it stands 5 to 40 m away,
   looks toward the wall, sees it at a fair angle and has no other house in between. */
export function look(houses, photos, o = {}) {
  const near = o.near ?? 5, far = o.far ?? 40, half = o.half ?? 34, minQ = o.minQ ?? 0.3, now = o.now ?? Date.now(), old = o.years ?? 12;
  const c = houses.map(h => mid(h.p)), around = grid(houses, h => mid(h.p)), bestOf = houses.map(() => null);
  for (const f of photos) {
    if ((f.q ?? 0.6) < minQ || (now - f.t) / 31557600000 > old) continue;
    const cand = around(f.x, f.y, far + 15);
    for (const n of cand) {
      const p = houses[n].p; let top = 0, side = -1;
      for (let i = 0; i < p.length; i++) {
        const a = p[i], b = p[(i + 1) % p.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 3) continue;
        const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], dx = m[0] - f.x, dy = m[1] - f.y, d = Math.hypot(dx, dy); if (d < near || d > far) continue;
        const face = -((b[1] - a[1]) * dx - (b[0] - a[0]) * dy) / (L * d); if (face < 0.26) continue;        /* edge-on or from behind */
        if (!f.pano) { let g = Math.abs(((Math.atan2(dx, dy) * 180 / Math.PI - f.h) % 360 + 540) % 360 - 180); if (g > half) continue; }
        const s = (f.q ?? 0.6) * face * Math.min(1, 14 / d) * L; if (s <= top) continue;
        if (cand.some(k => k !== n && Math.hypot(c[k][0] - f.x, c[k][1] - f.y) < d + 25 && crosses([f.x, f.y], [m[0] - dx / d * 0.3, m[1] - dy / d * 0.3], houses[k].p))) continue;
        top = s; side = i;
      }
      if (side >= 0 && (!bestOf[n] || top > bestOf[n].score)) bestOf[n] = { photo: f.id, side, score: top };
    }
  }
  return bestOf;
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
