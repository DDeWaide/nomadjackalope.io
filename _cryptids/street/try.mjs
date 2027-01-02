import fs from 'fs'; import { look, spots, tiles } from './finder.js';
import { town } from './town.mjs'; const { now, Y, houses, streets, photos } = town();
const t0 = performance.now(), shown = look(houses, photos, { now }), t1 = performance.now(), best = spots(houses, shown), t2 = performance.now();
const inside = (b, x0, y0, x1, y1) => b.x > x0 && b.x < x1 && b.y > y0 && b.y < y1;
console.log('houses', houses.length, 'photos', photos.length, 'seen', shown.filter(Boolean).length, 'look ms', Math.round(t1 - t0), 'spots ms', Math.round(t2 - t1));
best.forEach((b, i) => console.log(i + 1, JSON.stringify({ x: Math.round(b.x), y: Math.round(b.y), houses: b.houses, known: b.known, share: +b.share.toFixed(2) }), inside(b, 2800, 2400, 3850, 3170) ? 'in the 360 neighborhood' : inside(b, 500, 400, 1600, 1200) ? 'in the looking-ahead neighborhood' : 'ELSEWHERE'));
/* second opinion, the slow and plain way: count every square directly */
let top = null; for (let x = 0; x < 5000; x += 25) for (let y = 0; y < 3600; y += 25) { let n = 0, k = 0; houses.forEach((h, i) => { const mx = (h.p[0][0] + h.p[2][0]) / 2, my = (h.p[0][1] + h.p[2][1]) / 2; if (Math.abs(mx - x) <= 150 && Math.abs(my - y) <= 150) { n++; if (shown[i]) k++; } }); if (n >= 30 && k / n >= 0.7) { const s = k * (k / n) ** 2; if (!top || s > top.s) top = { x, y, n, k, s }; } }
console.log('counted directly', JSON.stringify(top), 'finder score', best[0].score.toFixed(1));
console.log('no photos at all ->', JSON.stringify(spots(houses, look(houses, [], { now }))));
const T = tiles(42.84, -88.21, 42.93, -88.06); console.log('map tiles for a box around Muskego', T.length, 'per day at 50,000:', Math.floor(50000 / T.length), 'zip codes');
if (process.argv[2]) fs.writeFileSync(process.argv[2], JSON.stringify({ houses: houses.map((h, i) => [h.p, shown[i] ? 1 : 0]), streets, photos: photos.map(f => [f.x, f.y, f.t < Y(12) || f.q < 0.3 ? 1 : 0]), best }));
