import fs from 'fs'; import { look, spots, tiles } from './finder.js';
let a = 11; const R = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const now = Date.UTC(2026, 11, 25), Y = y => now - y * 31557600000, houses = [], streets = [], photos = [];
const house = (x, y, turn) => { const w = 11 + R() * 5, d = 8 + R() * 3, c = Math.cos(turn), s = Math.sin(turn); houses.push({ id: houses.length, p: [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(q => [x + q[0] * c - q[1] * s, y + q[0] * s + q[1] * c]) }); };
/* a town 5 km wide: neighborhoods of different size, each its own street grid */
const hood = (name, X, Yy, nx, ny, bx, by, lot) => { const list = [];
  for (let j = 0; j <= ny; j++) { const y = Yy + j * by; streets.push([X, y, X + nx * bx, y]); list.push([X, y, X + nx * bx, y]); for (let x = X + lot; x < X + nx * bx - lot / 2; x += lot) { if ((x - X) % bx < 14 || (x - X) % bx > bx - 14) continue; if (R() < 0.94) house(x, y + 17 + R() * 3, (R() - 0.5) * 0.08); if (R() < 0.94) house(x, y - 17 - R() * 3, Math.PI + (R() - 0.5) * 0.08); } }
  for (let i = 0; i <= nx; i++) { const x = X + i * bx; streets.push([x, Yy, x, Yy + ny * by]); list.push([x, Yy, x, Yy + ny * by]); } return list; };
const drive = (s, gap, o) => { const L = Math.hypot(s[2] - s[0], s[3] - s[1]), ux = (s[2] - s[0]) / L, uy = (s[3] - s[1]) / L; for (let d = 0; d < L; d += gap) photos.push({ id: photos.length, x: s[0] + ux * d + (R() - 0.5) * 2, y: s[1] + uy * d + (R() - 0.5) * 2, h: ((Math.atan2(ux, uy) * 180 / Math.PI + (o.look || 0)) % 360 + 360) % 360, pano: !!o.pano, q: o.q ?? 0.75, t: Y(o.age ?? 2) }); };
const big = hood('the biggest, no photos', 200, 2300, 9, 9, 180, 100, 21), good = hood('driven with a 360 camera', 2900, 2500, 5, 6, 170, 95, 22), fwd = hood('driven looking ahead', 600, 500, 5, 6, 180, 100, 22), stale = hood('photos 15 years old', 2300, 400, 5, 7, 170, 95, 22), blur = hood('blurred photos', 3900, 700, 4, 6, 170, 95, 22);
good.forEach(s => drive(s, 8, { pano: true })); fwd.forEach(s => drive(s, 9, {})); stale.forEach(s => drive(s, 6, { pano: true, age: 15 })); blur.forEach(s => drive(s, 6, { pano: true, q: 0.15 }));
/* the trap: a highway with more photos than anywhere else and no houses */
const hw = [0, 2050, 5000, 2050]; streets.push(hw); for (let k = 0; k < 6; k++) drive(hw, 5, { pano: true });
const t0 = performance.now(), shown = look(houses, photos, { now }), t1 = performance.now(), best = spots(houses, shown), t2 = performance.now();
const inside = (b, x0, y0, x1, y1) => b.x > x0 && b.x < x1 && b.y > y0 && b.y < y1;
console.log('houses', houses.length, 'photos', photos.length, 'seen', shown.filter(Boolean).length, 'look ms', Math.round(t1 - t0), 'spots ms', Math.round(t2 - t1));
best.forEach((b, i) => console.log(i + 1, JSON.stringify({ x: Math.round(b.x), y: Math.round(b.y), houses: b.houses, known: b.known, share: +b.share.toFixed(2) }), inside(b, 2800, 2400, 3850, 3170) ? 'in the 360 neighborhood' : inside(b, 500, 400, 1600, 1200) ? 'in the looking-ahead neighborhood' : 'ELSEWHERE'));
/* second opinion, the slow and plain way: count every square directly */
let top = null; for (let x = 0; x < 5000; x += 25) for (let y = 0; y < 3600; y += 25) { let n = 0, k = 0; houses.forEach((h, i) => { const mx = (h.p[0][0] + h.p[2][0]) / 2, my = (h.p[0][1] + h.p[2][1]) / 2; if (Math.abs(mx - x) <= 150 && Math.abs(my - y) <= 150) { n++; if (shown[i]) k++; } }); if (n >= 30 && k / n >= 0.7) { const s = k * (k / n) ** 2; if (!top || s > top.s) top = { x, y, n, k, s }; } }
console.log('counted directly', JSON.stringify(top), 'finder score', best[0].score.toFixed(1));
console.log('no photos at all ->', JSON.stringify(spots(houses, look(houses, [], { now }))));
const T = tiles(42.84, -88.21, 42.93, -88.06); console.log('map tiles for a box around Muskego', T.length, 'per day at 50,000:', Math.floor(50000 / T.length), 'zip codes');
fs.writeFileSync('town.json', JSON.stringify({ houses: houses.map((h, i) => [h.p, shown[i] ? 1 : 0]), streets, photos: photos.map(f => [f.x, f.y, f.t < Y(12) || f.q < 0.3 ? 1 : 0]), best }));
