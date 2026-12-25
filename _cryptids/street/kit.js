/* House kit: a card (plain facts about one house) in, parts out.
   No 3D library in here, so the same file runs in the page, in a worker and in Node.
   Lengths in meters. y is up, the street runs along -z. */

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* keep the part of a convex polygon where ax*x + ay*y <= c */
export function clip(poly, ax, ay, c) {
  const out = [];
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i], q = poly[(i + 1) % poly.length];
    const dp = ax * p[0] + ay * p[1] - c, dq = ax * q[0] + ay * q[1] - c;
    if (dp <= 1e-9) out.push(p);
    if ((dp < -1e-9 && dq > 1e-9) || (dp > 1e-9 && dq < -1e-9)) {
      const t = dp / (dp - dq);
      out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
    }
  }
  return out;
}
export function area(poly) {
  let s = 0;
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i], q = poly[(i + 1) % poly.length];
    s += p[0] * q[1] - q[0] * p[1];
  }
  return s / 2;
}
export function centroid(poly) {
  let x = 0, y = 0, a = 0;
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i], q = poly[(i + 1) % poly.length], k = p[0] * q[1] - q[0] * p[1];
    x += (p[0] + q[0]) * k; y += (p[1] + q[1]) * k; a += k;
  }
  return a ? [x / (3 * a), y / (3 * a)] : poly[0];
}
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

/* the four walls of a box footprint, seen from outside: s runs left to right, n points out */
export function frame(card, side) {
  const [x0, x1] = card.x, [za, zb] = card.z;           /* za is the far end */
  if (side === 'W') return { o: [x0, 0, za], u: [0, 0, 1], v: [0, 1, 0], n: [-1, 0, 0], len: zb - za };
  if (side === 'E') return { o: [x1, 0, zb], u: [0, 0, -1], v: [0, 1, 0], n: [1, 0, 0], len: zb - za };
  if (side === 'S') return { o: [x0, 0, zb], u: [1, 0, 0], v: [0, 1, 0], n: [0, 0, 1], len: x1 - x0 };
  return { o: [x1, 0, za], u: [-1, 0, 0], v: [0, 1, 0], n: [0, 0, -1], len: x1 - x0 };
}
const at = (f, s, y, d = 0) => [0, 1, 2].map(i => f.o[i] + f.u[i] * s + f.v[i] * y + f.n[i] * d);

function wallPoly(card, side) {
  const f = frame(card, side), gable = (card.ridge === 'x') === (side === 'W' || side === 'E');
  const p = [[0, card.base], [f.len, card.base], [f.len, card.eave]];
  if (gable) p.push([f.len / 2, card.top]);
  p.push([0, card.eave]);
  return p;
}

/* one flat, convex piece: poly lies in the plane (u, v) around c, t is its thickness along n */
function piece(f, poly, d, t, kind, color, more) {
  const m = centroid(poly);
  return Object.assign({ kind, color, t, c: at(f, m[0], m[1], d), u: f.u, v: f.v, n: f.n,
    poly: poly.map(p => [p[0] - m[0], p[1] - m[1]]) }, more);
}
const bar = (f, s0, y0, s1, y1, d, t, kind, color, more) => piece(f, rect(s0, y0, s1, y1), d, t, kind, color, more);

function lines(from, to, step, extra) {
  const l = [from, to, ...extra.filter(v => v > from + 0.02 && v < to - 0.02)].sort((a, b) => a - b), out = [];
  for (let i = 0; i < l.length; i++) {
    out.push(l[i]);
    if (i + 1 < l.length) {
      const n = Math.max(1, Math.round((l[i + 1] - l[i]) / step));
      for (let k = 1; k < n; k++) out.push(l[i] + (l[i + 1] - l[i]) * k / n);
    }
  }
  return out.filter((v, i) => i === 0 || v - out[i - 1] > 0.02);
}

export function openings(card, side) { return (card.openings || []).filter(o => o.side === side); }

/* the four inner sides of a hole */
function liner(f, o, card) {
  const T = card.thick ?? 0.32, deep = o.type === 'door' ? (o.deep ?? 0.2) : 0.13, col = o.trim ? card.trim : card.wall, e = 0.012, out = [];
  const side = (s, y, u, len, n) => { const g = { o: at(f, s, y), u, v: f.n.map(k => -k), n }; out.push(piece(g, rect(0, 0, len, deep), 0, e, 'liner', col, { opening: o })); };
  const neg = a => a.map(k => -k), arch = o.arch || 0;
  side(o.s0, o.y0, f.v, o.y1 - o.y0 - arch, f.u); side(o.s1, o.y0, f.v, o.y1 - o.y0 - arch, neg(f.u));
  side(o.s0, o.y0, f.u, o.s1 - o.s0, f.v); if (!arch) side(o.s0, o.y1, f.u, o.s1 - o.s0, neg(f.v));
  if (arch) { const r = (o.s1 - o.s0) / 2, m = (o.s0 + o.s1) / 2, N = 12, P = k => { const a = Math.PI * k / N; return [m - r * Math.cos(a), o.y1 - arch + arch * Math.sin(a)]; };
    for (let k = 0; k < N; k++) { const a = P(k), b = P(k + 1), L = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
      side(a[0], a[1], [0, 1, 2].map(i => f.u[i] * d[0] + f.v[i] * d[1]), L + 0.01, [0, 1, 2].map(i => f.u[i] * d[1] - f.v[i] * d[0])); } }
  return out;
}

/* everything that sits in a hole of a wall */
function fitting(f, o, card) {
  const out = liner(f, o, card), T = card.trim, W = o.s1 - o.s0, H = o.y1 - o.y0, tr = o.trim ?? 0;
  const sash = o.sash || card.sash, id = { opening: o };
  if (tr) {
    out.push(bar(f, o.s0 - tr, o.y1, o.s1 + tr, o.y1 + tr, 0.02, 0.05, 'trim', T, id));
    out.push(bar(f, o.s0 - tr, o.y0 - tr, o.s1 + tr, o.y0, 0.02, 0.05, 'trim', T, id));
    out.push(bar(f, o.s0 - tr, o.y0, o.s0, o.y1, 0.02, 0.05, 'trim', T, id));
    out.push(bar(f, o.s1, o.y0, o.s1 + tr, o.y1, 0.02, 0.05, 'trim', T, id));
  }
  if (o.type === 'door') {
    out.push(bar(f, o.s0, o.y0, o.s1, o.y1, -(o.deep ?? 0.2), 0.08, 'door', o.color, id));
    return out;
  }
  const b = 0.07, d = -0.1;
  out.push(bar(f, o.s0, o.y0, o.s1, o.y1, d - 0.03, 0.02, 'glass', o.lit ? '#ffc56b' : (o.glass || card.glass || '#59636b'), Object.assign({ lit: !!o.lit }, id)));
  out.push(bar(f, o.s0, o.y0, o.s0 + b, o.y1, d, 0.07, 'sash', sash, id));
  out.push(bar(f, o.s1 - b, o.y0, o.s1, o.y1, d, 0.07, 'sash', sash, id));
  out.push(bar(f, o.s0, o.y0, o.s1, o.y0 + b, d, 0.07, 'sash', sash, id));
  out.push(bar(f, o.s0, o.y1 - b, o.s1, o.y1, d, 0.07, 'sash', sash, id));
  const [cols, rows] = o.panes || [2, 3];
  for (let i = 1; i < cols; i++) {
    const s = o.s0 + W * i / cols, w = o.wide === i ? 0.055 : 0.022;
    out.push(bar(f, s - w, o.y0, s + w, o.y1, d + 0.01, 0.05, 'sash', sash, id));
  }
  for (let i = 1; i < rows; i++) {
    const y = o.y0 + H * i / rows;
    out.push(bar(f, o.s0, y - 0.022, o.s1, y + 0.022, d + 0.01, 0.045, 'sash', sash, id));
  }
  out.push(bar(f, o.s0 - 0.04, o.y0 - 0.06, o.s1 + 0.04, o.y0, 0.05, 0.14, 'sill', o.sill || sash, id));
  return out;
}

/* walls cut into blocks of about `step` meters, holes left open */
export function wallPieces(card, side, step = 0.95) {
  const f = frame(card, side), poly = wallPoly(card, side), T = card.thick ?? 0.32, os = openings(card, side), out = [];
  const plinth = card.plinth ? card.plinth.top : null;
  const S = lines(0, f.len, step, os.flatMap(o => [o.s0, o.s1]));
  const top = Math.max(...poly.map(p => p[1]));
  const Y = lines(card.base, top, step, [...os.flatMap(o => [o.y0, o.y1]), card.eave, ...(plinth === null ? [] : [plinth])]);
  for (let i = 0; i + 1 < S.length; i++) for (let j = 0; j + 1 < Y.length; j++) {
    const cs = (S[i] + S[i + 1]) / 2, cy = (Y[j] + Y[j + 1]) / 2;
    if (os.some(o => cs > o.s0 && cs < o.s1 && cy > o.y0 && cy < o.y1)) continue;
    let q = rect(S[i], Y[j], S[i + 1], Y[j + 1]);
    for (let k = 0; k < poly.length && q.length; k++) {
      const a = poly[k], b = poly[(k + 1) % poly.length], nx = b[1] - a[1], ny = a[0] - b[0];
      q = clip(q, nx, ny, nx * a[0] + ny * a[1]);
    }
    if (q.length < 3 || Math.abs(area(q)) < 0.01) continue;
    const low = plinth !== null && cy < plinth;
    const rim = q.map((p, k) => { const r = q[(k + 1) % q.length]; return poly.some((a, m) => { const b = poly[(m + 1) % poly.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (b[1] - a[1]) / L, ny = (a[0] - b[0]) / L, D = p => Math.abs(nx * (p[0] - a[0]) + ny * (p[1] - a[1])); return D(p) < 1e-4 && D(r) < 1e-4; }); });
    out.push(piece(f, q, -T / 2 + (low ? 0.04 : 0), T, low ? 'plinth' : 'wall', low ? card.plinth.color : card.wall, { side, rim, inner: card.inner || '#8d4a35' }));
  }
  /* the head of an arch: small filled corners */
  for (const o of os) if (o.arch) {
    const r = (o.s1 - o.s0) / 2, m = (o.s0 + o.s1) / 2, N = 6, h = o.arch;
    for (const dir of [-1, 1]) for (let k = 0; k < N; k++) {
      const a0 = Math.PI / 2 * k / N, a1 = Math.PI / 2 * (k + 1) / N;
      const xa = m + dir * r * Math.sin(a0), xb = m + dir * r * Math.sin(a1);
      const ya = o.y1 - h + h * Math.cos(a0), yb = o.y1 - h + h * Math.cos(a1);
      const q = dir > 0 ? [[xa, ya], [xb, yb], [xb, o.y1], [xa, o.y1]] : [[xb, yb], [xa, ya], [xa, o.y1], [xb, o.y1]];
      if (Math.abs(area(q)) > 0.0015) out.push(piece(f, q, -T / 2, T, 'wall', card.wall, { side, inner: card.inner || '#8d4a35' }));
    }
  }
  for (const o of os) out.push(...fitting(f, o, card));
  return out;
}

/* roof slopes. ridge 'z' runs along the street, 'x' across it */
export function slopes(card) {
  const [x0, x1] = card.x, [za, zb] = card.z, over = card.over ?? 0.22, out = [];
  const run = (card.ridge === 'x' ? zb - za : x1 - x0) / 2, rise = card.top - card.eave, L = Math.hypot(run, rise);
  const c = run / L, s = rise / L, len = card.ridge === 'x' ? x1 - x0 : zb - za, g = card.gableOver ?? 0.12, lift = 0.05;
  const mk = (o, u, v, n) => ({ o, u, v, n, len: len + 2 * g, L: L + over, reach: card.reach || null });
  if (card.ridge === 'x') {
    out.push(Object.assign(mk([x0 - g, card.eave - s * over + lift, zb + c * over], [1, 0, 0], [0, s, -c], [0, c, s]), { name: 'S' }));
    out.push(Object.assign(mk([x1 + g, card.eave - s * over + lift, za - c * over], [-1, 0, 0], [0, s, c], [0, c, -s]), { name: 'N' }));
  } else {
    out.push(Object.assign(mk([x0 - c * over, card.eave - s * over + lift, za - g], [0, 0, 1], [c, s, 0], [-s, c, 0]), { name: 'W' }));
    out.push(Object.assign(mk([x1 + c * over, card.eave - s * over + lift, zb + g], [0, 0, -1], [-c, s, 0], [s, c, 0]), { name: 'E' }));
  }
  return out;
}
export function slopePoly(f) {
  /* reach: the ridge runs on into the neighbor's roof, which makes a valley */
  if (f.reach && f.name === 'W') return [[0, 0], [f.len, 0], [f.len, f.L], [-f.reach, f.L]];
  if (f.reach && f.name === 'E') return [[0, 0], [f.len, 0], [f.len + f.reach, f.L], [0, f.L]];
  return rect(0, 0, f.len, f.L);
}
export function roofPieces(card, wide = 0.62, long = 1.7) {
  const out = [], R = card.roof;
  for (const f of slopes(card)) {
    const P = slopePoly(f), s0 = Math.min(...P.map(p => p[0])), s1 = Math.max(...P.map(p => p[0]));
    const n = Math.round((s1 - s0) / wide), m = Math.max(1, Math.round(f.L / long));
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
      let q = rect(s0 + (s1 - s0) * i / n, f.L * j / m, s0 + (s1 - s0) * (i + 1) / n, f.L * (j + 1) / m);
      for (let k = 0; k < P.length && q.length; k++) {
        const a = P[k], b = P[(k + 1) % P.length], nx = b[1] - a[1], ny = a[0] - b[0];
        q = clip(q, nx, ny, nx * a[0] + ny * a[1]);
      }
      if (q.length > 2 && Math.abs(area(q)) > 0.01) out.push(piece(f, q, 0.03, 0.06, 'roof', R.color, { side: f.name, inner: '#5a4632' }));
    }
    for (let i = 0; i <= n; i++) {
      const s = s0 + (s1 - s0) * i / n;
      let q = rect(s - 0.018, 0, s + 0.018, f.L);
      for (let k = 0; k < P.length && q.length; k++) {
        const a = P[k], b = P[(k + 1) % P.length], nx = b[1] - a[1], ny = a[0] - b[0];
        q = clip(q, nx, ny, nx * a[0] + ny * a[1]);
      }
      if (q.length > 2) out.push(piece(f, q, 0.08, 0.05, 'seam', R.color, { side: f.name }));
    }
    out.push(piece(f, rect(Math.max(s0, 0), -0.1, s1, 0.05), 0.02, 0.12, 'gutter', R.gutter || R.color, { side: f.name }));
  }
  return out;
}

export function extras(card) {
  const out = [], X = { u: [1, 0, 0], v: [0, 1, 0], n: [0, 0, 1], o: [0, 0, 0] };
  for (const c of card.chimneys || []) {
    const f = Object.assign({}, X, { o: [c.at[0], 0, c.at[1]] }), rows = Math.max(2, Math.round((c.y1 - c.y0) / 0.42));
    for (let i = 0; i < rows; i++) out.push(bar(f, -c.w / 2, c.y0 + (c.y1 - c.y0) * i / rows, c.w / 2, c.y0 + (c.y1 - c.y0) * (i + 1) / rows, 0, c.d ?? c.w * 0.8, 'chimney', c.color, { inner: '#6d5a4c' }));
    out.push(bar(f, -c.w / 2 - 0.07, c.y1, c.w / 2 + 0.07, c.y1 + 0.12, 0, (c.d ?? c.w * 0.8) + 0.14, 'chimney', c.cap || c.color, { inner: '#6d5a4c' }));
    if (c.pipe) out.push(bar(f, -0.16, c.y1 + 0.12, 0.16, c.y1 + 0.75, 0, 0.32, 'pipe', c.pipe));
  }
  for (const d of card.spouts || []) {
    const f = frame(card, d.side);
    out.push(bar(f, d.s - 0.06, d.y0, d.s + 0.06, d.y1, 0.1, 0.12, 'spout', d.color));
    out.push(piece(f, [[d.s - 0.06, d.y1], [d.s + 0.06, d.y1], [d.s + 0.17, d.y1 + 0.38], [d.s - 0.17, d.y1 + 0.38]], 0.12, 0.26, 'spout', d.color));
  }
  for (const b of card.bands || []) {
    const f = frame(card, b.side); out.push(bar(f, -0.02, b.y0, f.len + 0.02, b.y1, b.d / 2, b.d, 'band', b.color));
    out.push(bar(f, -0.02, b.y0 - 0.14, f.len + 0.02, b.y0, b.d / 4, b.d / 2, 'band', b.color));
  }
  return out;
}

export function allPieces(card, step) {
  return [...['W', 'E', 'S', 'N'].flatMap(s => wallPieces(card, s, step)), ...roofPieces(card), ...extras(card)];
}

/* break one piece into smaller ones along random cuts */
export function shatter(p, n, R) {
  let list = [p.poly];
  while (list.length < n) {
    list.sort((a, b) => Math.abs(area(b)) - Math.abs(area(a)));
    const q = list.shift(), m = centroid(q), a = R() * Math.PI, nx = Math.cos(a), ny = Math.sin(a), c = nx * m[0] + ny * m[1];
    const A = clip(q, nx, ny, c), B = clip(q, -nx, -ny, -c);
    if (A.length < 3 || B.length < 3) { list.push(q); break; }
    list.push(A, B);
  }
  return list.filter(q => Math.abs(area(q)) > 0.004).map(q => {
    const m = centroid(q);
    return Object.assign({}, p, { rim: null, poly: q.map(v => [v[0] - m[0], v[1] - m[1]]), c: [0, 1, 2].map(i => p.c[i] + p.u[i] * m[0] + p.v[i] * m[1]) });
  });
}

/* triangles a prism costs */
export const tris = p => (p.poly.length - 2) * 2 + p.poly.length * 2;
export { wallPoly, at, rect };

/* triangles of the same house while nobody has touched it: outer faces only, walls in one piece */
export function lightTris(card, cut) {
  let n = 0;
  for (const side of ['W', 'E', 'S', 'N']) {
    const os = openings(card, side), P = wallPoly(card, side);
    n += cut(P, os.map(o => rect(o.s0, o.y0, o.s1, o.y1)));
    for (const o of os) n += fitting(frame(card, side), o, card).reduce((a, p) => a + (p.kind === 'liner' || p.kind === 'glass' || p.kind === 'door' ? 2 : p.kind === 'sash' ? 2 : 10), 0);
  }
  n += slopes(card).length * (2 + 8 + 10) + extras(card).length * 10;
  return n;
}
