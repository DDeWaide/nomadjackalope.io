/* What does a street photo show at the spot where a house stands? The photo's card says where the camera was, how it was turned and what lens it had, so every corner of a house on the map has its place in the picture.
   There the pixels are sorted: sky, leaves, darkness, or something built. How much of the front is built is how much of the house can be seen; the color most of its wall has is the color of the house.
   A picture is { w, h, d } with d as from getImageData. Meters: x east, y north, z up, with the camera at z = 0 and the street about 2 m below it. */

/* card: as the photo library sends it. raw: trust the position of the GPS, not the one the library worked out later (which of the two fits the road better is decided for each drive) */
export function eye(card, xy, raw = true) {
  const g = (raw && card.geometry || card.computed_geometry || card.geometry).coordinates, [x0, y0] = xy(g[1], g[0]), W = card.width || 4, H = card.height || 3, S = Math.max(W, H), c = card.camera_parameters || [], pano = !!card.is_pano || /spher|equi/.test(card.camera_type || ''), f = c[0] || .6, k1 = c[1] || 0, k2 = c[2] || 0; let R = card.computed_rotation;
  if (R && R.length === 3) { const t = Math.hypot(R[0], R[1], R[2]) || 1e-9, x = R[0] / t, y = R[1] / t, z = R[2] / t, a = Math.cos(t), s = Math.sin(t), q = 1 - a; R = [[q * x * x + a, q * x * y - s * z, q * x * z + s * y], [q * x * y + s * z, q * y * y + a, q * y * z - s * x], [q * x * z - s * y, q * y * z + s * x, q * z * z + a]]; }
  else { const a = (card.computed_compass_angle ?? card.compass_angle ?? 0) * Math.PI / 180; R = [[Math.cos(a), -Math.sin(a), 0], [0, 0, -1], [Math.sin(a), Math.cos(a), 0]]; }
  const see = (x, y, z) => { const a = x - x0, b = y - y0, X = R[0][0] * a + R[0][1] * b + R[0][2] * z, Y = R[1][0] * a + R[1][1] * b + R[1][2] * z, Z = R[2][0] * a + R[2][1] * b + R[2][2] * z; if (pano) return [.5 + Math.atan2(X, Z) / (2 * Math.PI), .5 + Math.atan2(Y, Math.hypot(X, Z)) / Math.PI, Math.hypot(X, Y, Z)]; if (Z < .5) return null; const u = X / Z, v = Y / Z, r = u * u + v * v; if (r > 5) return null; const d = 1 + r * (k1 + k2 * r); if (1 + 3 * r * k1 + 5 * r * r * k2 <= 0) return null; return [.5 + f * u * d * S / W, .5 + f * v * d * S / H, Z]; };
  return { x: x0, y: y0, pano, see };
}

/* the sky comes down from the upper edge: for each column the first row that is not sky any more. A white house below its roof is not sky, however white it is */
export function skyline(im) {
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
export function front(im, e, w, o = {}) {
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
export function paint(a) {
  const B = 20, H = new Map(), n = a.length / 4; for (let i = 0; i < a.length; i += 4) { const k = [a[i], a[i + 1], a[i + 2]].map(v => Math.floor(v / B)); for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) { const q = (k[0] + x) * 10000 + (k[1] + y) * 100 + k[2] + z; H.set(q, (H.get(q) || 0) + a[i + 3] * (x || y || z ? .5 : 1)); } }
  let top = 0, at = 0; for (const [k, v] of H) { const l = Math.floor(k / 10000) + Math.floor(k / 100) % 100 + k % 100, t = v * (l < 9 ? .5 : 1); if (t > top) { top = t; at = k; } } const c = [Math.floor(at / 10000), Math.floor(at / 100) % 100, at % 100].map(v => (v + .5) * B), s = [0, 0, 0]; let m = 0;
  for (let i = 0; i < a.length; i += 4) { if (Math.max(Math.abs(a[i] - c[0]), Math.abs(a[i + 1] - c[1]), Math.abs(a[i + 2] - c[2])) > B * 1.5) continue; const w = a[i + 3]; s[0] += a[i] * w; s[1] += a[i + 1] * w; s[2] += a[i + 2] * w; m += w; }
  return m ? { rgb: s.map(v => Math.round(v / m)), sure: +(m / n).toFixed(2), n } : null;
}
