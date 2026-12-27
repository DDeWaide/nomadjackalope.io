/* The store as plain boxes with colours, for the light baker and its test page.   node boxes.mjs OUTDIR  ->  boxes.bin (12 floats each), boxes.json, height.bin, sun directions are in bake.c
   kinds: 0 solid, 1 lets light through (r = how much), 2 milky plastic of the garden centre: shines by daylight */
import fs from 'node:fs'; import { load } from '../../test/load.mjs';
const out = process.argv[2] || '/tmp/light', { SL, CAT, LAY } = load(['05_base.js', '12_catalog.js', '15_layout.js']), B = [];
const add = (x0, y0, z0, x1, y1, z1, c, rough = .8, kind = 0) => { if (x1 - x0 > 1e-4 && y1 - y0 > 1e-4 && z1 - z0 > 1e-4) B.push([x0, y0, z0, x1, y1, z1, c[0], c[1], c[2], kind, rough, 0]); };
const box = (o, c, rough, kind) => add(o.x - o.w / 2, o.y - o.h / 2, o.z - o.d / 2, o.x + o.w / 2, o.y + o.h / 2, o.z + o.d / 2, c, rough, kind);
const lin = h => [1, 3, 5].map(i => { const v = parseInt(h.slice(i, i + 2), 16) / 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; });
const STEEL = [.42, .42, .40], WHITE = [.62, .61, .58], WALL = [.60, .59, .55], WOOD = [.30, .20, .12];
/* floor and roof */
add(-30.1, -.2, -31.1, 30.1, 0, 25.1, [.44, .43, .40], .16); add(30.1, -.2, -21.1, 44.1, 0, 3.1, [.28, .275, .26], .7);
{ const holes = LAY.lights.roof.map(w => [w.x - w.w / 2, w.z - w.d / 2, w.x + w.w / 2, w.z + w.d / 2]), zs = [...new Set([-31.1, 21.1, ...holes.flatMap(h => [h[1], h[3]])])].sort((a, b) => a - b);
  for (let i = 0; i + 1 < zs.length; i++) { const m = (zs[i] + zs[i + 1]) / 2, H = holes.filter(h => h[1] < m && h[3] > m).sort((a, b) => a[0] - b[0]); let x = -30.1; for (const h of H) { add(x, 5.8, zs[i], h[0], 6.1, zs[i + 1], [.50, .49, .47]); x = h[2]; } add(x, 5.8, zs[i], 30.1, 6.1, zs[i + 1], [.50, .49, .47]); } }
add(-6.1, 3.2, 20.95, 6.1, 3.35, 25.1, WHITE);
add(-14, 2.7, -31, 8, 2.75, -27, WHITE);
add(30, 4.2, -21.05, 44.05, 4.25, 3.05, [.75, .75, .72], .5, 2);
/* solids */
const skip = new Set(['gondola', 'endcap', 'rack', 'ctable', 'platform', 'palletload', 'bench', 'leanrack', 'gridwall', 'pegwall', 'stockrack', 'cooler', 'ptable', 'lane']);
for (const o of LAY.solids) {
  if (o.k === 'glass') box(o, [.85, .85, .85], .1, 1); else if (o.k === 'grille') box(o, [.55, .55, .55], .5, 1); else if (o.k === 'polywall') box(o, [.7, .7, .68], .5, 2);
  else if (o.k === 'freezer') { add(o.x - o.w / 2, 0, o.z - .45, o.x + o.w / 2, o.y + o.h / 2, o.z - .35, WHITE); add(o.x - o.w / 2, 1.95, o.z - .45, o.x + o.w / 2, 2.15, o.z + .45, STEEL); add(o.x - o.w / 2, 0, o.z - .45, o.x + o.w / 2, .16, o.z + .45, STEEL); }
  else if (o.k === 'cooler') { add(o.x - .45, 0, o.z - o.d / 2, o.x - .35, 2.1, o.z + o.d / 2, WHITE); add(o.x - .45, 1.95, o.z - o.d / 2, o.x + .45, 2.1, o.z + o.d / 2, STEEL); add(o.x - .45, 0, o.z - o.d / 2, o.x + .45, .28, o.z + o.d / 2, STEEL); }
  else if (o.k === 'gondola') { add(o.x - .04, 0, o.z - o.d / 2, o.x + .04, o.h, o.z + o.d / 2, STEEL); add(o.x - .5, 0, o.z - o.d / 2, o.x + .5, .15, o.z + o.d / 2, STEEL); }
  else if (o.k === 'endcap') { const s = LAY.solids.find(g => g.k === 'gondola' && Math.abs(g.x - o.x) < .01 && Math.abs(Math.abs(g.z - o.z) - g.d / 2 - .21) < .02), z = o.z + Math.sign(s.z - o.z) * .2; add(o.x - .48, 0, z - .03, o.x + .48, o.h, z + .03, STEEL); add(o.x - .48, 0, o.z - .21, o.x + .48, .15, o.z + .21, STEEL); }
  else if (o.k === 'ptable') { add(o.x - 1.2, .55, o.z - .85, o.x + 1.2, .72, o.z + .85, WOOD); add(o.x - 1.1, 0, o.z - .7, o.x + 1.1, .55, o.z + .7, [.05, .12, .11]); }
  else if (o.k === 'lane') { add(o.x - .4, 0, o.z - 1.8, o.x + .4, .8, o.z + 1.8, [.05, .14, .13]); add(o.x - .4, .8, o.z - 1.8, o.x + .4, .94, o.z + 1.8, [.06, .06, .06], .4); }
  else if (o.k === 'platform') box(o, WOOD); else if (o.k === 'ctable' || o.k === 'bench') { const t = o.y + o.h / 2; add(o.x - o.w / 2, t - .06, o.z - o.d / 2, o.x + o.w / 2, t, o.z + o.d / 2, WOOD); for (const s of [-1, 1]) add(o.x + s * (o.w / 2 - .1) - .04, 0, o.z - o.d / 2 + .05, o.x + s * (o.w / 2 - .1) + .04, t - .06, o.z + o.d / 2 - .05, WOOD); }
  else if (o.k === 'rack') { for (let k = 0; k < 4; k++) { const c = Math.cos(k * Math.PI / 2), s = Math.sin(k * Math.PI / 2), x = o.x + s * .36, z = o.z + c * .36, w = Math.abs(c) * .4 + Math.abs(s) * .2, d = Math.abs(s) * .4 + Math.abs(c) * .2; add(x - w, .6, z - d, x + w, 1.45, z + d, [[.05, .07, .12], [.3, .05, .04], [.08, .12, .07], [.25, .2, .12]][k]); } add(o.x - .02, 0, o.z - .02, o.x + .02, 1.5, o.z + .02, STEEL); }
  else if (o.k === 'gridwall') add(o.x + .1, 0, o.z - o.d / 2, o.x + .15, 2.2, o.z + o.d / 2, STEEL); else if (o.k === 'pegwall') box(o, WHITE);
  else if (o.k === 'palletload' || o.k === 'leanrack' || o.k === 'stockrack') { if (o.k === 'palletload') add(o.x - .6, 0, o.z - .5, o.x + .6, .14, o.z + .5, WOOD); if (o.k === 'stockrack') { for (const y of [.16, 1.4, 2.7]) add(o.x - o.w / 2, y - .08, o.z - .55, o.x + o.w / 2, y, o.z + .55, [.35, .16, .03]); } }
  else if (!skip.has(o.k)) box(o, o.k === 'pillar' ? WALL : o.k === 'wall' ? WALL : o.k === 'partition' ? WHITE : o.k === 'service' || o.k === 'pharmacy' ? [.05, .16, .15] : [.4, .4, .38], .7);
}
/* shelf boards */
for (const b of LAY.bays) { if (!['gondola', 'endcap', 'cooler', 'freezer', 'backwall', 'impulse', 'gridwall'].includes(b.kind)) continue; const c = Math.cos(b.a), s = Math.sin(b.a), w = Math.abs(c) * b.w / 2 + Math.abs(s) * b.dep / 2, d = Math.abs(s) * b.w / 2 + Math.abs(c) * b.dep / 2, x = b.x - s * b.dep / 2, z = b.z - c * b.dep / 2; for (const q of b.shelves) if (q.y > .3) add(x - w, q.y - .03, z - d, x + w, q.y, z + d, b.kind === 'cooler' ? WHITE : STEEL, .5); }
/* goods: one box per block, shorter where most are gone */
for (const s of SL.stock(1).slots) { if (!s.n) continue; const p = CAT[s.p], per = s.cols * s.up, rows = Math.ceil(s.n / per), c = Math.cos(s.a), sn = Math.sin(s.a); if (s.hang || s.peg) continue; const wx = s.cols * s.dx, dz = Math.min(rows, 8) * s.dz, inn = (s.deep - rows) * s.dz, lx = (s.cols - 1) * s.dx / 2, lz = -(inn + dz / 2 - p.d / 2), x = s.x + lx * c + lz * sn, z = s.z - lx * sn + lz * c, w = Math.abs(c) * wx / 2 + Math.abs(sn) * dz / 2, d = Math.abs(sn) * wx / 2 + Math.abs(c) * dz / 2, h = Math.min(s.flat ? s.up * p.d : s.up * p.h, s.lean ? 2.2 : 9) * (rows > 1 ? 1 : Math.max(1 / s.up, (s.n % per || per) / per)), a = p.art.map(lin), col = [0, 1, 2].map(i => Math.min(.75, .7 * a[0][i] + .15 * a[1][i] + .15 * a[2][i])); add(x - w, s.y, z - d, x + w, s.y + h, z + d, col, .5); }
fs.mkdirSync(out, { recursive: true }); fs.writeFileSync(out + '/boxes.bin', Buffer.from(new Float32Array(B.flat()).buffer)); fs.writeFileSync(out + '/boxes.json', JSON.stringify(B.map(b => b.map(v => +v.toFixed(4)))));
/* heights: what stands on the floor, 12.5 cm cells, r = top / 6 m. gondolas and walls are not in it (the shader knows shelves by formula), only the low things and what stands alone */
const W = 592, H = 448, h = new Uint8Array(W * H), S = 4, acc = new Float32Array(W * H);
for (const o of LAY.solids) { if (['wall', 'glass', 'grille', 'polywall', 'gondola', 'endcap', 'partition', 'dockdoor', 'steeldoor', 'pegwall', 'platform'].includes(o.k)) continue; const top = o.y + o.h / 2, x0 = (o.x - o.w / 2 + 30) * 8, x1 = (o.x + o.w / 2 + 30) * 8, z0 = (o.z - o.d / 2 + 31) * 8, z1 = (o.z + o.d / 2 + 31) * 8; for (let j = Math.max(0, Math.floor(z0)); j < Math.min(H, z1); j++) for (let i = Math.max(0, Math.floor(x0)); i < Math.min(W, x1); i++) { const cov = Math.min(1, Math.min(i + 1, x1) - Math.max(i, x0)) * Math.min(1, Math.min(j + 1, z1) - Math.max(j, z0)); acc[j * W + i] = Math.max(acc[j * W + i], top * cov); } }
for (let i = 0; i < W * H; i++) h[i] = Math.min(255, Math.round(acc[i] / 6 * 255)); fs.writeFileSync(out + '/height.bin', h);
console.log(B.length, 'boxes');
