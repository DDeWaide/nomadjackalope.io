/* ---------- Things that are just out there: skulls, bones, shells, agates, fossils, a horseshoe, and bison. Nothing to do with them but see them.
   Each is put together from rounded lumps and turned shapes, stands where its kind would lie, and is the same at the same spot every visit ---------- */
function turn3(part, ax, ay, az, tx = 0, ty = 0, tz = 0) {        /* turn a part about its own middle (x, then y, then z), then move it */
  const cx = Math.cos(ax), sx = Math.sin(ax), cy = Math.cos(ay), sy = Math.sin(ay), cz = Math.cos(az), sz = Math.sin(az), R = v => { let [x, y, z] = v, t = y * cx - z * sx; z = y * sx + z * cx; y = t; t = x * cy + z * sy; z = -x * sy + z * cy; x = t; t = x * cz - y * sz; y = x * sz + y * cz; x = t; return [x, y, z]; };
  part.P = part.P.map(v => { const r = R(v); return [r[0] + tx, r[1] + ty, r[2] + tz]; }); part.N = part.N.map(R); return part;
}
/* a shape turned on a lathe round the y axis. prof: [radius, height] from the bottom up. col(i, a): colour of ring i at angle a */
function lathe(prof, n, col) {
  const P = [], N = [], C = [], F = [], m = prof.length;
  for (let i = 0; i < m; i++) { const a = prof[Math.max(0, i - 1)], b = prof[Math.min(m - 1, i + 1)], dr = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dr, dy) || 1; for (let j = 0; j < n; j++) { const t = j / n * 2 * Math.PI, c = Math.cos(t), s = Math.sin(t), k = col(i, t); P.push([prof[i][0] * c, prof[i][1], prof[i][0] * s]); N.push([c * dy / l, -dr / l, s * dy / l]); C.push([k.x, k.y, k.z]); } }
  for (let i = 0; i < m - 1; i++) for (let j = 0; j < n; j++) { const a = i * n + j, b = i * n + (j + 1) % n, c = a + n, d = b + n; F.push([a, c, b], [b, c, d]); } return { P, N, C, F };
}
const paint = (part, fn) => { part.C = part.P.map((v, i) => { const c = fn(v, i); return [c.x, c.y, c.z]; }); return part; };
const shade = (c, k) => new V3(c.x * k, c.y * k, c.z * k);

BL.initThings = async () => {
  const bone = lin(228, 218, 198), boneLo = lin(168, 154, 132), dark = lin(52, 44, 36), rust = lin(126, 76, 46), rustLo = lin(74, 46, 32), clay = lin(200, 188, 164), horn = lin(128, 104, 76), hornLo = lin(70, 56, 42), fos = lin(156, 132, 106), fosLo = lin(104, 88, 70);
  const b = (d, cx, cy, cz, rx, ry, rz, top, bot, seed, rough = .12) => blob(d, cx, cy, cz, rx, ry, rz, rough, top, bot, seed);
  /* where a thing may lie: s.g grass, s.w wash, s.big how big the wash, s.j juniper, s.sl slope in degrees, s.ft feet above the sea */
  const S = {}, O = {}, site = (x, z) => { if (!inMap(x, z)) return null; const o = W.spot(x, z, 0, O), fx = (x + W.hx) / W.cell - .5, fz = (z + W.hz) / W.cell - .5, nx = bil4(W.nrm, W.w, W.h, fx, fz, 0) * 2.00787 - 1.00787, nz = bil4(W.nrm, W.w, W.h, fx, fz, 1) * 2.00787 - 1.00787;
    S.g = o.grass; S.w = o.wash; S.big = o.size; S.j = o.jun; S.sl = Math.asin(Math.min(1, Math.hypot(nx, nz))) / DEG; S.ft = (o.h0 + W.base) * 3.28084; S.trail = o.trail; S.sd = o.sd; return S; };
  const flat = s => s.sl < 7 && s.w < .25 && s.trail > 3 && Math.abs(s.sd) > 6, bare = s => 1 - sstep(.15, .5, s.g), size = h => .85 + .3 * fract(h * 61.3);
  const put = (geo, o) => { const inner = o.pick, most = o.most === undefined ? .13 : o.most; o.pick = (x, z, h) => h > most ? 0 : inner(x, z, h); return scatter(Object.assign({ geo, max: 400, range: 70, reach: 45, batch: 3000, redo: 8, grain: .22 }, o)); };   /* most: no square is likelier than this to hold one, so the ground is looked at only where the square's own number is below it */

  /* a bison's skull, bleached: the long face, the horn cores, the dark of the eyes */
  { const p = [b(1, 0, .09, .02, .125, .085, .19, bone, boneLo, 31), b(0, 0, .06, -.23, .07, .05, .13, bone, boneLo, 32), b(0, 0, .035, -.34, .05, .035, .05, boneLo, boneLo, 33)];
    for (const s of [-1, 1]) p.push(b(0, s * .15, .125, .09, .06, .036, .042, bone, boneLo, 34), b(0, s * .235, .16, .09, .045, .04, .036, bone, boneLo, 35), b(0, s * .295, .225, .08, .026, .055, .026, boneLo, bone, 36), b(0, s * .088, .10, -.055, .032, .03, .04, dark, dark, 37, 0));
    put(shape(p.map(q => turn3(q, .08, 0, .12, 0, -.012, 0))), { cell: 70, salt: 101, pick: (x, z, h) => { const s = site(x, z); return s && flat(s) && h < .05 * bare(s) + .016 + .05 * sstep(.05, .25, s.w) ? size(h) : 0; } }); }
  /* a bighorn ram's skull with both curls of horn */
  { const p = [b(1, 0, .13, 0, .08, .075, .13, bone, boneLo, 41), b(0, 0, .10, -.16, .045, .04, .09, bone, boneLo, 42)];
    for (const s of [-1, 1]) { for (let k = 0; k < 11; k++) { const f = k / 10, a = f * 1.45 * Math.PI, r = mix(.046, .011, f); p.push(b(0, s * (.085 + .075 * f), .15 + .125 * Math.cos(a), .02 + .125 * Math.sin(a), r, r, r * 1.25, k % 2 ? horn : hornLo, hornLo, 43 + k, .1)); } p.push(b(0, s * .055, .14, -.06, .022, .022, .028, dark, dark, 55, 0)); }
    put(shape(p.map(q => turn3(q, -.1, 0, -.18))), { cell: 105, salt: 103, pick: (x, z, h) => { const s = site(x, z); return s && s.trail > 3 && s.sl > 5 && s.sl < 15 && s.w < .2 && h < .06 * bare(s) ? size(h) : 0; } }); }
  /* a bison's backbone on stony ground, a few ribs still by it */
  { const p = []; for (let k = 0; k < 11; k++) { const z = (k - 5) * .086, w = 1 - Math.abs(k - 5) * .05; p.push(b(0, .006 * Math.sin(k * 1.7), .034, z, .032 * w, .03 * w, .036, bone, boneLo, 60 + k), b(0, .01 * Math.sin(k * 1.7), .085 * w, z, .008, .05 * w, .02, bone, boneLo, 75 + k)); }
    for (const [k, s, len] of [[2, 1, 6], [4, -1, 7], [5, 1, 7], [7, -1, 6], [8, 1, 5]]) for (let i = 1; i <= len; i++) { const f = i / len; p.push(b(0, s * (.03 + .26 * f), .02 + .028 * Math.sin(f * 3.1), (k - 5) * .086 + .11 * f * f, .026, .011, .013, bone, boneLo, 90 + k * 9 + i, .05)); }
    put(shape(p), { cell: 95, salt: 105, pick: (x, z, h) => { const s = site(x, z); return s && flat(s) && h < .045 * bare(s) + .008 ? size(h) : 0; } }); }
  /* an old artillery shell, nose down in the ground, rusted through its paint; the band near its base has gone green */
  { const verd = lin(96, 124, 104), body = lathe([[.0, 0], [.047, 0], [.0525, .012], [.0525, .045], [.056, .05], [.056, .068], [.0525, .073], [.0525, .25], [.049, .30], [.041, .35], [.029, .395], [.014, .425], [0, .432]], 12, (i, a) => i === 4 || i === 5 ? verd : shade(hash12(i * 3.1, Math.floor(a * 2)) > .5 ? rust : rustLo, .8 + .5 * hash12(i * 7.7, a * 5)));
    put(shape([turn3(body, 2.25, 0, .2, 0, .19, 0)]), { cell: 120, salt: 107, pick: (x, z, h) => { const s = site(x, z); return s && flat(s) && h < .05 ? .9 + .7 * fract(h * 91.7) : 0; } }); }
  /* a horseshoe, rusted thin */
  { const p = []; for (let k = 0; k <= 12; k++) { const a = (k / 12 - .5) * 1.5 * Math.PI, r = .058; p.push(turn3(b(0, 0, 0, 0, .0105, .0055, .017, rust, rustLo, 120 + k, .2), 0, -a, 0, Math.sin(a) * r * .9, .006, -Math.cos(a) * r)); }
    put(shape(p.map(q => turn3(q, .1, 0, .05))), { cell: 130, salt: 109, range: 40, reach: 20, pick: (x, z, h) => { const s = site(x, z); return s && flat(s) && h < .05 ? 1 : 0; } }); }
  /* Fairburn agates: banded stones, each on the little foot of clay the rain has left under it */
  { const cols = [lin(150, 58, 40), lin(214, 132, 64), lin(238, 228, 212), lin(62, 40, 34), lin(206, 150, 128), lin(176, 84, 52), lin(240, 214, 170)];
    const stone = seed => paint(b(2, 0, .058, 0, .042, .03, .036, bone, bone, seed, .2), v => { const d = Math.hypot(v[0] - .02, (v[1] - .05) * 1.4, v[2] + .012) * 46 + 2.2 * hash12(v[0] * 40 + seed, v[2] * 40); return cols[Math.floor(d + seed) % cols.length]; });
    const foot = lathe([[.034, -.02], [.03, .0], [.022, .022], [.02, .034]], 8, () => clay);
    for (const [seed, salt] of [[1, 111], [4, 113]]) put(shape([stone(seed), foot]), { cell: 8, salt, max: 300, range: 34, reach: 16, gloss: .7, grain: .05, pick: (x, z, h) => { const s = site(x, z); return s && s.sl < 9 && s.trail > 1.5 && h < .03 * bare(s) * (1 - sstep(.5, .8, s.w)) + .05 * sstep(.25, .45, s.w) * sstep(.2, .4, s.big) * (1 - sstep(.7, .9, s.w)) ? .7 + 1.1 * fract(h * 77.1) : 0; } }); }
  /* a fossil turtle: the dome of its shell, in plates, weathering out of the clay */
  { const dome = paint(b(2, 0, .012, 0, .17, .085, .21, fos, fosLo, 131, .05), v => { const u = v[0] * 17, w = v[2] * 15 + (Math.floor(u) % 2) * .5, seam = Math.min(Math.abs(u - Math.round(u)), Math.abs(w - Math.round(w))); return shade(v[1] > .05 ? fos : fosLo, seam < .09 ? .5 : .9 + .2 * hash12(Math.round(u), Math.round(w))); });
    put(shape([turn3(dome, .12, 0, -.1)]), { cell: 62, salt: 115, pick: (x, z, h) => { const s = site(x, z); return s && s.trail > 3 && s.sl > 2 && s.sl < 15 && s.w < .2 && s.ft < 2930 && h < .055 * bare(s) ? .7 + .6 * fract(h * 37.9) : 0; } }); }
  /* a piece of jaw with its teeth still in it */
  { const p = [], en = lin(64, 50, 44), tip = lin(196, 190, 180); for (let k = 0; k < 8; k++) { const a = (k / 7 - .5) * .9, x = Math.sin(a) * .16, z = (1 - Math.cos(a)) * .16; p.push(b(0, x, .022, z, .026, .02, .02, fos, fosLo, 140 + k)); if (k > 0 && k < 7) p.push(b(0, x, .05, z - .004, .012, .016, .012, tip, en, 150 + k, .2)); }
    put(shape(p.map(q => turn3(q, 0, .4, .08))), { cell: 75, salt: 117, range: 45, reach: 20, pick: (x, z, h) => { const s = site(x, z); return s && s.trail > 3 && s.sl > 2 && s.sl < 15 && s.w < .2 && s.ft < 2930 && h < .05 * bare(s) ? .8 + .6 * fract(h * 53.3) : 0; } }); }
  await BL.breath();
  /* bison: a few herds on the grass and a bull here and there by himself. They stand and graze; for now they do not move */
  { const top = lin(92, 66, 46), lo = lin(40, 30, 24), hd = lin(52, 38, 30), hn = lin(44, 40, 36), herd = (x, z) => { const ci = Math.floor(x / 800), cj = Math.floor(z / 800); if (hash2i(ci, cj, 301) > .42) return 9; const hx = (ci + .25 + .5 * hash2i(ci, cj, 302)) * 800, hz = (cj + .25 + .5 * hash2i(ci, cj, 303)) * 800; return Math.hypot(x - hx, z - hz) / 75; };
    const bison = up => { const hy = up ? 1.22 : .60, hz = up ? -1.30 : -1.26, p = [b(1, 0, 1.05, .25, .42, .50, .95, top, lo, 201, .1), b(1, 0, 1.40, -.45, .40, .54, .56, top, lo, 202, .12), b(0, 0, 1.0, 1.05, .36, .42, .42, top, lo, 203, .1), b(0, 0, (1.15 + hy) / 2, -.98, .30, .40, .40, hd, lo, 204, .12), b(1, 0, hy, hz, .24, .29, .35, hd, lo, 205, .1), b(0, 0, hy - .26, hz + .04, .10, .17, .14, lo, lo, 206, .2), b(0, 0, .82, 1.50, .03, .30, .03, lo, lo, 207, .1)];
      for (const s of [-1, 1]) p.push(b(0, s * .29, hy + .16, hz + .08, .05, .08, .05, hn, hn, 208, .05), b(0, s * .345, hy + .27, hz + .08, .03, .075, .03, hn, hn, 209, .05), b(0, s * .2, .40, -.42, .085, .42, .10, lo, lo, 210, .08), b(0, s * .2, .40, .95, .085, .42, .11, lo, lo, 211, .08)); return shape(p); };
    const pick = (salt, lone) => (x, z, h) => { const d = herd(x, z); if (h >= (d < 1 ? .2 * (1 - d * .7) : lone)) return 0; const s = site(x, z); return s && s.g >= .8 && s.sl <= 5 && s.w <= .2 && s.trail >= 12 ? .86 + .3 * fract(h * 23.7) : 0; };
    put(bison(false), { most: 1, rad: 1.9, cell: 17, salt: 131, max: 500, range: BL.tier.treeRange, reach: 200, batch: 6000, redo: 30, grain: .6, rag: .35, pick: pick(131, .0007) });
    put(bison(true), { most: 1, rad: 1.9, cell: 23, salt: 133, max: 300, range: BL.tier.treeRange, reach: 200, batch: 6000, redo: 30, grain: .6, rag: .35, pick: pick(133, .0006) }); }
};
