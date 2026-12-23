/* ---------- 2. The forest: ground, trees, stream, camp, and the Christmas hiding in it ---------- */
const EDGE = 35.5;                                             // how far he can walk from the fire
const FIRE = { x: 0, z: .6 }, PILE = { x: 1.9, z: -5.6 }, STOCKS = { x: 6.3, z: .2 }, RAIL = { x: -6.7, z: 1 }, BIGTREE = { x: -2.6, z: -7.4, h: 7.2 };
const GLADES = Array.from({ length: 7 }, (_, i) => { const a = .45 + i / 7 * TAU, r = 24 + (i % 3) * 3; return { x: Math.cos(a) * r, z: Math.sin(a) * r, r: 5.4 }; });
const STREAM = [[-46, -17], [-34, -13], [-24, -17], [-13, -14.5], [-3, -18], [9, -17], [18, -11.5], [28, -14], [46, -8]].map(p => V(p[0], 0, p[1]));
const streamPts = new T.CatmullRomCurve3(STREAM).getSpacedPoints(110);
function streamD(x, z) { let b = 1e9; for (const p of streamPts) { const d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < b) b = d; } return Math.sqrt(b); }
function groundH(x, z) {
  const d = Math.hypot(x, z), h = (fbm(x * .085 + 40, z * .085 + 40, 3) - .45) * 1.5 * sstep(8, 17, d) + sstep(32, 48, d) * 1.6;
  return h * sstep(1, 5, streamD(x, z)) - .3 * (1 - sstep(.5, 1.7, streamD(x, z)));
}
const lift = (x, z) => groundH(x, z) + U.uSnow.value * .13;       // top of the snow, for small things that sit on it

const forest = { scene: null, solids: [], sets: {}, trees: [], keep: [], flames: [], lamps: [], perch: [] };

/* One spruce. Returns the tips of its boughs, where candles and baubles go. */
function spruce(B, x, y, z, h, o = {}) {
  B.add('bark', cyl(h * .026 + .05, h * .006, h * .9, 8), mat4(x, y + h * .45, z), 0x7a5a3e);
  const tiers = o.tiers || 9, low = o.low === undefined ? .13 : o.low, tips = [];
  // a bough: a card with a ridge down the middle, hanging at its sides and drooping toward the tip
  const bough = (yy, a, len, wid, dr, k, rise) => {
    const g = new T.PlaneGeometry(wid, len, 2, o.lite ? 2 : 3), p = g.attributes.position, u = g.attributes.uv, nn = g.attributes.normal, ca = Math.cos(a), sa = Math.sin(a);
    for (let q = 0; q < p.count; q++) { const sx = p.getX(q), v = p.getY(q) / len + .5, r = v * len * .98 + .02, d = rise * len * v - dr * len * v * v - Math.abs(sx) * .55; p.setXYZ(q, ca * r - sa * sx, d, sa * r + ca * sx); u.setXY(q, .004 + u.getX(q) * .488, u.getY(q)); const e = Math.sign(sx) * .35; nn.setXYZ(q, ca * .62 - sa * e, .72, sa * .62 + ca * e); }
    B.add('fir', g, mat4(x, yy, z), [0xffffff, k], { uv: 1, shade: (X, Y, Z) => mix(.34, 1.16, clamp(Math.hypot(X, Z) / len)) });
  };
  for (let t = 0; t < tiers; t++) {
    const f = t / (tiers - 1), yy = y + h * mix(low + .07, .95, f), len = h * mix(o.w || .32, .06, Math.pow(f, .86)) * R(.93, 1.07), n = Math.round(mix(o.full || 9, 4, f)), a0 = R(TAU), k = mix(.72, 1.1, f);
    // the dark mass inside, with a ragged hem
    const s = new T.ConeGeometry(len * .66, h / tiers * 2, o.lite ? 7 : 9, 1, true), sp = s.attributes.position, su = s.attributes.uv, sn = s.attributes.normal;
    for (let i = 0; i < sp.count; i++) { if (sp.getY(i) < 0) { const j = R(.8, 1.2); sp.setXYZ(i, sp.getX(i) * j, sp.getY(i) * R(.8, 1.2), sp.getZ(i) * j); } su.setXY(i, .53 + su.getX(i) * .45, .02 + su.getY(i) * .5); sn.setXYZ(i, sn.getX(i), .5, sn.getZ(i)); }
    B.add('fir', s, mat4(x, yy + h / tiers * .2, z, 0, R(TAU), 0), [0xffffff, k * .42], { uv: 1 });
    for (let i = 0; i < n; i++) {
      const a = a0 + i / n * TAU + R(-.16, .16), dr = R(.34, .56), L = len * R(.9, 1.1); bough(yy, a, L * 1.08, Math.max(L * .92, .24), dr, k, .06);
      if (!o.lite || i % 2) bough(yy - h / tiers * R(.3, .5), a + Math.PI / n, L * R(.78, .95), Math.max(L * .8, .2), dr + .12, k * .8, 0);
      tips.push([x + Math.cos(a) * len * .93, yy - (dr - .06) * len * .9, z + Math.sin(a) * len * .93, f]);
    }
  }
  for (let i = 0; i < 3; i++) { const g = new T.PlaneGeometry(h * .075, h * .2); g.translate(0, h * .06, 0); const u = g.attributes.uv; for (let q = 0; q < 4; q++) u.setXY(q, .13 + u.getX(q) * .24, .62 + u.getY(q) * .38); g.attributes.normal.array.fill(.57); B.add('fir', g, mat4(x, y + h * .9, z, 0, i * 1.05, 0), [0xffffff, 1.1], { uv: 1 }); }
  return tips;
}
function birch(B, h) {
  const bend = R(-.5, .5), top = V(bend, h, R(-.4, .4)), at = t => V(bend * t * t, h * t, top.z * t * t);
  B.add('birch', tube([0, .25, .5, .75, 1].map(at), t => mix(.17, .035, Math.pow(t, .8)), 10, 7), null, 0xffffff);
  B.add('birch', lumpy(cyl(.24, .15, .22, 8), .3), mat4(0, .1, 0), 0x5a4a40);
  for (let i = 0; i < 11; i++) {
    const t = mix(.36, .97, i / 10), o = at(t), a = i * 2.4 + R(.6), l = h * mix(.27, .1, t) * R(.8, 1.2), e = V(o.x + Math.cos(a) * l * .8, o.y + l * .85, o.z + Math.sin(a) * l * .8), mid = o.clone().lerp(e, .5).add(V(Math.cos(a) * l * .1, -l * .06, Math.sin(a) * l * .1));
    B.add('birch', tube([o, mid, e], q => mix(.045, .012, q), 4, 4), null, 0xb7a394);
    for (let k = 0; k < 4; k++) { const c = o.clone().lerp(e, .42 + k * .2), s = h * R(.17, .25), g = new T.PlaneGeometry(s, s); g.translate(0, s * .42, 0); const u = g.attributes.uv, n = g.attributes.normal; for (let q = 0; q < u.count; q++) { u.setXY(q, .5 + u.getX(q) * .5, .5 + u.getY(q) * .5); n.setXYZ(q, Math.cos(a) * .4, .85, Math.sin(a) * .4); } B.add('twig', g, mat4(c.x, c.y, c.z, R(-.9, .9), R(TAU), R(-.7, .7)), [0xffffff, R(.8, 1.25)], { uv: 1 }); }
  }
}
const plantCard = (cell, w, h) => { const g = new T.PlaneGeometry(w, h); g.translate(0, h / 2, 0); const u = g.attributes.uv, n = g.attributes.normal; for (let q = 0; q < u.count; q++) { u.setXY(q, (cell % 2) * .5 + .005 + u.getX(q) * .49, (cell < 2 ? .5 : 0) + .005 + u.getY(q) * .49); n.setXYZ(q, 0, 1, .25); } return g; };

/* ---------- Amanita muscaria, the fly agaric ----------
   Scarlet dome with raised white patches in rings, crowded white gills, a ragged skirt, a stem with a scaly bulb at the foot.
   The cap is 1 unit across before scaling. hi: the ones he picks and the title. */
function agaricGeo(hi, o = {}) {
  const B = new Batch(), open = o.open === undefined ? 1 : o.open, by = (a, b, c) => open < .5 ? mix(a, b, open * 2) : mix(b, c, open * 2 - 1), Rc = o.egg ? by(.25, .37, .52) : .5 * mix(.62, 1, open), H = o.egg ? by(.3, .56, .86) : mix(.62, .86, open), dome = o.egg ? by(.4, .47, .33) : mix(.46, .33, open), veil = o.egg ? by(1.55, 1.22, 1) : mix(1.12, 1, open), seg = hi ? 44 : 14, rows = hi ? 14 : 5;
  const capAt = a => { const s = Math.sin(a), c = Math.cos(a); return [Rc * Math.pow(s, .94), H + dome * Math.pow(Math.max(c, 0), .82)]; };
  // stem: bulb with broken rings of scales, slim neck
  B.add('agaric', lathe([[.0, -.06], [.12, -.05], [.165, .03], [.16, .1], [.115, .2], [.088, .34], [.08, H * .7], [.085, H + .04]], hi ? 18 : 7), null, 0xfff6e6, { exact: 1, shade: (x, y) => mix(.72, 1, sstep(0, .4, y)) * mix(1, .74, sstep(H * .6, H, y)) });
  if (hi) for (let r = 0; r < 3; r++) for (let i = 0; i < 11; i++) { const a = i / 11 * TAU + r * .4, q = [.168, .15, .122][r]; B.add('agaric', lumpy(new T.IcosahedronGeometry(.03, 0), .8, 19), mat4(Math.cos(a) * q, .07 + r * .06, Math.sin(a) * q, R(1), R(3), 0, 1, .6, .8), 0xffefd2); }
  // skirt
  { const g = lathe([[.086, H * .74], [.13, H * .7], [.175, H * .6], [.18, H * .585]], hi ? 30 : 8), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y < H * .65) { const a = Math.atan2(p.getZ(i), p.getX(i)); p.setY(i, y - (Math.sin(a * 7) * .5 + Math.sin(a * 13 + 1) * .5) * .022); } } B.add('agaric', g, null, 0xfff3dc, { exact: 1 }); const g2 = lathe([[.084, H * .73], [.13, H * .685], [.172, H * .58]], hi ? 30 : 8), n = g2.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -Math.abs(n.getY(i)), -n.getZ(i)); if (g2.index) { const ix = g2.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; } } B.add('agaric', g2, null, [0xe9d6b4, .8]); }
  // gills
  { const n = hi ? 120 : 14, g = lathe([[Rc * .985, H + .012], [Rc * .8, H + .05], [Rc * .4, H + .075], [.07, H + .03]], n), p = g.attributes.position, nn = g.attributes.normal; for (let i = 0; i < p.count; i++) nn.setXYZ(i, nn.getX(i) * .3, -1, nn.getZ(i) * .3); if (g.index) { const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; } } B.add('agaric', g, null, 0xfff0d6, { exact: 1, tint: (x, y, z) => { const k = Math.round((Math.atan2(z, x) / TAU + 1) * n) % 2 ? .95 : .62; return [k, k * .9, k * .74]; } }); }
  // cap: deep scarlet crown, warmer and a little orange toward the grooved rim
  { const pr = []; for (let i = 0; i <= rows; i++) pr.push(capAt(i / rows * Math.PI * .5)); pr.push([Rc * .992, H - .012], [Rc * .965, H + .004]); const g = lathe(pr, seg), p = g.attributes.position; g.computeVertexNormals(); { const N = g.attributes.normal, st = pr.length; for (let j = 0; j < st; j++) { const a = j, b = seg * st + j, x = N.getX(a) + N.getX(b), y = N.getY(a) + N.getY(b), z = N.getZ(a) + N.getZ(b), l = Math.hypot(x, y, z) || 1; N.setXYZ(a, x / l, y / l, z / l); N.setXYZ(b, x / l, y / l, z / l); } }
    B.add('agaric', g, null, 0xffffff, { exact: 1, tint: (x, y, z) => { const r = Math.hypot(x, z) / Rc, a = Math.atan2(z, x), n = vnoise(x * 9 + 5, z * 9 + 5), e = sstep(.55, 1, r), gr = 1 - .16 * sstep(.82, 1, r) * (.5 + .5 * Math.sin(a * 48)); return [mix(.62, .86, e) * (.86 + n * .22) * gr, mix(.012, .075, e) * (.8 + n * .5) * gr, mix(.008, .012, e) * gr]; } }); }
  // the white patches: broken pieces of its veil, big and crowded on the crown, smaller at the rim
  const rings = hi ? [[.05, 1, .078], [.36, 5, .07], [.68, 8, .062], [.98, 11, .052], [1.22, 14, .04], [1.42, 15, .027]] : [[.05, 1, .11], [.55, 5, .092], [1.0, 7, .075], [1.32, 7, .055]];
  for (const [a0, n, s0] of rings) for (let i = 0; i < n; i++) {
    const a = clamp(a0 + R(-.07, .07), 0, 1.5), b = i / n * TAU + R(-.5, .5) / Math.max(1, n) * 3 + a0 * 5, [r, y] = capAt(a), [r2, y2] = capAt(a + .02), [r0, yq] = capAt(Math.max(0, a - .02)), s = s0 * R(.68, 1.3) * veil;
    if (hi && R() < .06 && a0 > .5) continue;
    const g = hi ? new T.SphereGeometry(1, 11, 7) : new T.SphereGeometry(1, 5, 3), p = g.attributes.position, sd = R(99); for (let k = 0; k < p.count; k++) { const x = p.getX(k), Y = p.getY(k), z = p.getZ(k), an = Math.atan2(z, x), w = 1 + (vnoise(Math.cos(an) * 1.7 + sd, Math.sin(an) * 1.7 + sd) - .5) * .95; p.setXYZ(k, x * w, Y > 0 ? Math.min(Y, .62) * (1 + (vnoise(x * 3 + sd, z * 3) - .5) * .7) : Y * .4, z * w); } g.computeVertexNormals();
    const tilt = Math.atan2(yq - y2, Math.max(1e-4, r2 - r0)); const m = new T.Matrix4().makeRotationY(-b).multiply(mat4(r, y, 0, 0, 0, -tilt, s, s * .42, s * R(.75, 1.05))); B.add('agaric', g, m, [0xfff3dc, 1.05]);
  }
  return B.geo('agaric');
}

/* ---------- decoration that swells out of the forest as uXmas climbs ---------- */
const BAUBLE = [0xc8161c, 0xe0aa3a, 0xc8161c, 0x2f6fb0, 0xf0ead8, 0x1c7a4a, 0xe0aa3a, 0xb04a9a];
function starGeo(r, d) { const s = new T.Shape(); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU + Math.PI / 2, q = i % 2 ? r * .36 : i % 4 ? r * .66 : r; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } s.closePath(); const g = new T.ExtrudeGeometry(s, { depth: d * .3, bevelEnabled: true, bevelSize: r * .05, bevelThickness: d * .4, bevelSegments: 1 }); g.translate(0, 0, -d * .15); return g; }
const white = g => { g.setAttribute('color', new T.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3)); return g; };
const Decor = {
  b: [], g: [], s: [],                                         // baubles, garland tufts, stars: [x, y, z, size, threshold, colour]
  bauble(p, t, r = .1) { this.b.push([p.x, p.y, p.z, r * R(.8, 1.25), t, pick(BAUBLE)]); },
  rope(a, b, sag, t0, t1, fl) { const L = a.distanceTo(b), n = Math.ceil(L / .15); for (let i = 0; i <= n; i++) { const q = i / n, p = a.clone().lerp(b, q); p.y -= sag * 4 * q * (1 - q); const t = mix(t0, t1, q); this.g.push([p.x, p.y, p.z, R(.36, .54), t, R(.75, 1.2)]); if (i % 7 === 3) this.bauble(V(p.x, p.y - .16, p.z), t + .05, .09); if (i % 7 === 6) fl.push({ x: p.x, y: p.y + .1, z: p.z, s: .3, t: t + .06 }); } },
  build(sc) {
    const mk = (geo, mat, L, fn) => { const m = inst(geo, mat, L.length, { aT: 1, cast: false }); L.forEach((q, i) => { fn(q); m.setMatrixAt(i, _m); m.aT.setX(i, q[4]); if (typeof q[5] === 'number' && q[5] < 9) _c.setScalar(q[5]); else _c.set(q[5]); m.setColorAt(i, _c); }); sc.add(m); return m; };
    const tuft = new Batch(); for (let i = 0; i < 3; i++) { const g = new T.PlaneGeometry(.8, 1); g.translate(0, .4, 0); const u = g.attributes.uv, n = g.attributes.normal; for (let q = 0; q < u.count; q++) { u.setX(q, u.getX(q) * .49); n.setXYZ(q, 0, 1, .2); } tuft.add('fir', g, mat4(0, 0, 0, i * 2.1 + .4, i * 1.3, 0), 0xffffff, { uv: 1 }); }
    if (this.b.length) mk(white(ball(1, PHONE ? 7 : 10)), M.bauble, this.b, q => _m.compose(_v.set(q[0], q[1], q[2]), _q.identity(), _s.setScalar(q[3])));
    if (this.g.length) mk(tuft.geo('fir'), M.garland, this.g, q => _m.compose(_v.set(q[0], q[1], q[2]), _q.setFromEuler(_e.set(R(TAU), R(TAU), R(TAU))), _s.setScalar(q[3])));
    if (this.s.length) mk(white(starGeo(1, .5)), M.bauble, this.s, q => _m.compose(_v.set(q[0], q[1], q[2]), _q.setFromEuler(_e.set(-.35, 0, 0)), _s.setScalar(q[3])));
    this.b = []; this.g = []; this.s = [];
  }
};
function dressTree(tips, m, t, fl, k = 1) { // candles and glass on one spruce. m places the tree.
  const kk = _v.setFromMatrixScale(m).x; tips.forEach((q, i) => { const p = V(q[0], q[1], q[2]).applyMatrix4(m), at = t + q[3] * .12 + R(.03); if (i % 2 === 0) fl.push({ x: p.x, y: p.y + .06, z: p.z, s: .34 * k, t: at }); else Decor.bauble(V(p.x, p.y - .1 * kk, p.z), at, .105 * k); });
}

/* ---------- building ---------- */
function placeAll() { // where every tree, stone and bush stands
  const S = forest, out = [], ok = (x, z, gap) => { for (const t of out) if (Math.hypot(t.x - x, t.z - z) < gap + t.gap) return false; return true; };
  const open = (x, z, m = 0) => Math.hypot(x, z) > 12.2 + m && GLADES.every(g => Math.hypot(g.x - x, g.z - z) > g.r + m) && streamD(x, z) > 1.9 + m && !(Math.abs(x - STOCKS.x) < 3.2 && z < 0 && z > -30);
  // spruces that will be dressed: around the clearing and on the way to each glade
  const kp = [[-9.6, -8.6], [-11.8, -1.6], [-10.4, 8.8], [-3.6, 11.6], [4.4, 12.2], [11.2, 8.4], [12.6, .6], [11.2, -7.6]]; for (const g of GLADES) kp.push([g.x * .72 + g.z * .1, g.z * .72 - g.x * .1]);
  for (const [x, z] of kp) if (streamD(x, z) > 1.6) { out.push({ x, z, kind: 'keep', gap: 1.6, s: R(.85, 1.15) }); }
  let tries = 0; const want = PHONE ? 165 : 200; while (out.length < want && tries++ < 9000) { const a = R(TAU), r = Math.sqrt(R(.1, 1)) * 36, x = Math.cos(a) * r, z = Math.sin(a) * r; if (!open(x, z) || !ok(x, z, 1.15)) continue; const n = vnoise(x * .11 + 7, z * .11 + 3); if (n < .33 && R() < .7) continue; out.push({ x, z, kind: vnoise(x * .09 + 60, z * .09 + 20) > .53 ? pick(['birchA', 'birchB']) : pick(['sprA', 'sprA', 'sprB']), gap: 1.15, s: R(.82, 1.25) }); }
  return { out, open };
}
function buildForest() {
  const S = forest, sc = S.scene = new T.Scene(), { out, open } = placeAll(), Bs = new Batch(), fl = S.flames;

  // ground, and a small map of bare earth, moss and shade
  U.uMask.value = canvasTex(256, 256, (g, w) => {
    const X = x => (x + 45) / 90 * w, soft = (x, z, r, c, a) => { const q = g.createRadialGradient(X(x), X(z), 0, X(x), X(z), r / 90 * w); q.addColorStop(0, c + a + ')'); q.addColorStop(.6, c + a * .8 + ')'); q.addColorStop(1, c + '0)'); g.fillStyle = q; g.fillRect(0, 0, w, w); };
    pixels(g, w, w, (x, y) => [0, clamp(fbm(x * .04 + 3, y * .04 + 8, 3) * 1.5 - .3) * 255, 0]); g.globalCompositeOperation = 'lighter';
    for (const t of out) soft(t.x, t.z, t.kind[0] === 'b' ? 1.6 : 2.6, 'rgba(0,0,255,', .6); for (const p of streamPts) soft(p.x, p.z, 3.4, 'rgba(0,120,0,', .14);
    g.lineCap = 'round'; for (const G of GLADES) { g.strokeStyle = 'rgba(200,0,0,.5)'; g.lineWidth = 3.4; g.beginPath(); g.moveTo(X(0), X(0)); g.quadraticCurveTo(X(G.x * .5 - G.z * .12), X(G.z * .5 + G.x * .12), X(G.x), X(G.z)); g.stroke(); } soft(0, 0, 12, 'rgba(255,0,0,', .75); soft(FIRE.x, FIRE.z, 3, 'rgba(255,0,0,', .6);
  }, { data: true, clamp: true });
  { const n = PHONE ? 130 : 170, g = new T.PlaneGeometry(124, 124, n, n); g.rotateX(-Math.PI / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, groundH(p.getX(i), p.getZ(i))); g.computeVertexNormals(); const m = new T.Mesh(g, M.ground); m.receiveShadow = true; sc.add(m); }
  { // stream: a ribbon with length along u
    const n = streamPts.length, p = [], u = [], ix = []; let L = 0; streamPts.forEach((c, i) => { const a = streamPts[Math.max(0, i - 1)], b = streamPts[Math.min(n - 1, i + 1)], dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz), w = 1.15 + Math.sin(i * .7) * .22; if (i) L += c.distanceTo(streamPts[i - 1]); for (const s of [-1, 1]) { p.push(c.x - dz / l * w * s, -.13, c.z + dx / l * w * s); u.push(L, s * .5 + .5); } if (i < n - 1) { const k = i * 2; ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.setIndex(ix); g.computeVertexNormals(); white(g); if (g.attributes.normal.getY(0) < 0) { const a = g.index.array; for (let i = 0; i < a.length; i += 3) { const t = a[i]; a[i] = a[i + 1]; a[i + 1] = t; } g.computeVertexNormals(); } const m = new T.Mesh(g, M.stream); m.receiveShadow = true; m.renderOrder = 1; sc.add(m);
  }

  // trees: a few shapes, many copies
  const shapes = {
    sprA: b => spruce(b, 0, 0, 0, 5.8, { tiers: 9, full: 8, w: .29, lite: PHONE }), sprB: b => spruce(b, 0, 0, 0, 4.6, { tiers: 8, full: 8, w: .34, lite: PHONE }), birchA: b => birch(b, 6.2), birchB: b => birch(b, 5.2),
    keep: b => spruce(b, 0, 0, 0, 4, { tiers: 8, full: 11, w: .37, low: .08 }), giant: b => spruce(b, 0, 0, 0, 10.5, { tiers: 9, full: 7, w: .27, low: .2, lite: 1 })
  };
  const ring = []; for (let i = 0; i < 118; i++) { const a = i / 118 * TAU + R(-.02, .02), r = [37.2, 40, 43.5][i % 3] + R(-.7, .7); if (Math.abs(Math.cos(a) * r - STOCKS.x) < 3.1 && Math.sin(a) < 0) continue; ring.push({ x: Math.cos(a) * r, z: Math.sin(a) * r, kind: 'giant', s: R(.8, 1.25), edge: 1 }); }
  const all = out.concat(ring); S.tips = {};
  for (const k in shapes) {
    const L = all.filter(t => t.kind === k), b = new Batch(); S.tips[k] = shapes[k](b); const set = S.sets[k] = [];
    for (const mt in b.b) { const m = inst(b.geo(mt), M[mt], L.length, { cast: !(PHONE && k === 'giant') }); sc.add(m); set.push(m); }
    L.forEach((t, i) => { t.i = i; t.set = set; t.ry = R(TAU); t.y = groundH(t.x, t.z) - .04; t.hp = TUNE.chops; t.r = (k === 'giant' ? .8 : .3) * t.s; t.shake = 0; t.m = mat4(t.x, t.y, t.z, 0, t.ry, 0, t.s); set.forEach(m => m.setMatrixAt(i, t.m)); });
  }
  S.trees = out.filter(t => t.kind !== 'keep'); S.keep = out.filter(t => t.kind === 'keep');
  S.keep.sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z)).forEach((t, i) => { t.at = .36 + i * .034; dressTree(S.tips.keep, t.m, t.at, fl, 1.05); S.lamps.push({ x: t.x, z: t.z, r: 5, k: 1 }); Decor.s.push([t.x, t.y + 4.12 * t.s, t.z, .24, t.at + .12, 0xffcf52]); S.solids.push({ x: t.x, z: t.z, r: .5 * t.s }); });
  S.stumps = inst(stumpGeo(), M.wood, S.trees.length, { count: 0 }); sc.add(S.stumps);

  // saplings, bracken, grass, stones, holly, drifts
  const scatter = (n, gap, fn, near) => { let k = 0, t = 0; while (k < n && t++ < n * 30) { const a = R(TAU), r = Math.sqrt(R(near ? .02 : .1, 1)) * 38, x = Math.cos(a) * r, z = Math.sin(a) * r; if (near ? Math.hypot(x, z) < 9 || streamD(x, z) < 1.5 : !open(x, z, gap)) continue; fn(k++, x, z); } return k; };
  const many = (geo, mat, n, gap, s0, s1, near, o) => { const m = inst(geo, mat, n, o); m.count = scatter(n, gap, (i, x, z) => { const s = R(s0, s1); m.setMatrixAt(i, _m.compose(_v.set(x, groundH(x, z) - .02, z), _q.setFromEuler(_e.set(R(-.08, .08), R(TAU), R(-.08, .08))), _s.set(s, s * R(.85, 1.2), s))); }, near); sc.add(m); return m; };
  { const b = new Batch(); spruce(b, 0, 0, 0, 1.5, { tiers: 5, full: 6, w: .4, low: .02 }); many(b.geo('fir'), M.fir, PHONE ? 60 : 100, -.6, .5, 1.05); }
  { const b = new Batch(); for (let i = 0; i < 6; i++) b.add('plant', plantCard(0, .52, .85), mat4(0, 0, 0, .75 + R(.25), i / 6 * TAU, 0, 1).premultiply(mat4(0, 0, 0)), [0xffffff, R(.75, 1.15)], { uv: 1 }); const g = b.geo('plant'); many(g, M.plant, PHONE ? 130 : 220, -1, .7, 1.25); }
  { const b = new Batch(); for (let i = 0; i < 3; i++) b.add('plant', plantCard(2, .6, .5), mat4(0, 0, 0, 0, i / 3 * Math.PI, 0), [0xffffff, R(.8, 1.1)], { uv: 1 }); many(b.geo('plant'), M.plant, PHONE ? 240 : 420, 0, .55, 1.2, 1, { cast: false }); }
  { const g = lumpy(new T.IcosahedronGeometry(1, 2), .9, 1.6), b = new Batch(); b.add('stone', g, mat4(0, .2, 0, 0, 0, 0, 1, .72, .9), 0x8a8478); const m = inst(b.geo('stone'), M.stone, 60); let k = 0; m.count = scatter(60, -.8, (i, x, z) => { const s = i < 18 ? R(.55, 1.15) : R(.14, .34); m.setMatrixAt(i, _m.compose(_v.set(x, groundH(x, z), z), _q.setFromEuler(_e.set(0, R(TAU), 0)), _s.setScalar(s))); if (s > .5) { S.solids.push({ x, z, r: s * .95 }); S.perch.push(V(x, groundH(x, z) + s * .9, z)); } }); sc.add(m); }
  { const b = new Batch(); for (let i = 0; i < 7; i++) b.add('holly', plantCard(3, .95, .95), mat4(R(-.12, .12), 0, R(-.12, .12), R(-.1, .45), i / 7 * TAU, 0), [0xffffff, R(.75, 1.2)], { uv: 1 }); for (let i = 0; i < 26; i++) { const a = R(TAU), r = R(.16, .42), y = R(.25, .85); b.add('berry', new T.IcosahedronGeometry(.045, PHONE ? 0 : 1), mat4(Math.cos(a) * r, y, Math.sin(a) * r), 0xe01515); } const gh = b.geo('holly'), gb = b.geo('berry'), P = []; scatter(22, -.4, (i, x, z) => P.push([x, z])); P.push([-8.8, -5.6], [9.6, 4.8], [-7.4, 7.6]); const mh = inst(gh, M.holly, P.length), mb = inst(gb, M.berry, P.length, { cast: false }); P.forEach(([x, z], i) => { const m = mat4(x, groundH(x, z), z, 0, R(TAU), 0, R(.8, 1.3)); mh.setMatrixAt(i, m); mb.setMatrixAt(i, m); }); sc.add(mh, mb); }
  { const g = white(new T.SphereGeometry(1, 14, 7, 0, TAU, 0, Math.PI / 2)), m = inst(g, M.drift, 90); let k = 0; for (const t of S.trees) { if (k >= 80 || R() < .45) continue; const a = R(TAU), d = R(.3, .9); m.setMatrixAt(k++, _m.compose(_v.set(t.x + Math.cos(a) * d, t.y, t.z + Math.sin(a) * d), _q.setFromEuler(_e.set(0, R(TAU), 0)), _s.set(R(.9, 1.7), R(.28, .5), R(.7, 1.2)))); } m.count = k; m.castShadow = false; sc.add(m); }
  // rings and strays of small fly agarics, more of them the more he has eaten
  { const m = inst(agaricGeo(false), M.agaricS, PHONE ? 70 : 120, { aT: 1, cast: !PHONE }); let k = 0; const put = (x, z, t) => { if (k >= m.instanceMatrix.count) return; const s = R(.22, .42); m.aT.setX(k, t); m.setMatrixAt(k++, _m.compose(_v.set(x, groundH(x, z) + .06, z), _q.setFromEuler(_e.set(R(-.16, .16), R(TAU), R(-.16, .16))), _s.setScalar(s))); }; for (const g of GLADES.slice(0, PHONE ? 3 : 5)) { const n = 11, t = R(.4, .62); for (let i = 0; i < n; i++) { const a = i / n * TAU; put(g.x + Math.cos(a) * 3.4 + R(-.2, .2), g.z + Math.sin(a) * 3.4 + R(-.2, .2), t + i * .012); } } for (const t of S.trees) { if (R() < .55) { const a = R(TAU); put(t.x + Math.cos(a) * .8, t.z + Math.sin(a) * .8, R(.12, .9)); } } m.count = k; sc.add(m); }

  buildCamp(Bs, fl); Bs.build(sc);
  // garlands: post to post round the clearing, then between the giants at the back
  { const n = 8, P = []; for (let i = 0; i < n; i++) { const a = i / n * TAU + .2, x = Math.cos(a) * 11, z = Math.sin(a) * 11; P.push(V(x, groundH(x, z) + 3.1, z)); } for (let i = 0; i < n; i++) { if (i === 5 || i === 6) continue; Decor.rope(P[i], P[(i + 1) % n], .9, .3 + i * .05, .36 + i * .05, fl); } S.posts = P; const b = new Batch(); for (const p of P) { b.add('bark', cyl(.09, .07, 3.3, 7), mat4(p.x, p.y - 1.55, p.z), 0x7a5a3c); S.solids.push({ x: p.x, z: p.z, r: .16 }); } b.build(sc); }
  { const t = S.trees, near = t.filter(a => Math.hypot(a.x, a.z) < 30); let k = 0; for (const a of ring) { const c = ring.find(b => b !== a && Math.hypot(b.x - a.x, b.z - a.z) < 5.5 && b.i > a.i); if (c && k < 14 && a.i % 7 === 0) { k++; Decor.rope(V(a.x * .97, a.y + 3.6, a.z * .97), V(c.x * .97, c.y + 3.6, c.z * .97), .8, .55 + k * .02, .6 + k * .02, fl); } } }
  { const tips = []; const b = new Batch(), T0 = spruce(b, 0, 0, 0, BIGTREE.h, { tiers: 11, full: 13, w: .34, low: .07 }); b.top = mat4(); b.build(S.big = G3(sc, BIGTREE.x, groundH(BIGTREE.x, BIGTREE.z), BIGTREE.z)); S.big.updateMatrixWorld(); dressTree(T0, S.big.matrixWorld, .22, fl, 1.25); Decor.s.push([BIGTREE.x, S.big.position.y + BIGTREE.h + .1, BIGTREE.z, .5, .3, 0xffcf52]); S.solids.push({ x: BIGTREE.x, z: BIGTREE.z, r: 1 }); S.lamps.push({ x: BIGTREE.x, z: BIGTREE.z, r: 9, k: 1 }); }
  Decor.build(sc);
  // robins: they turn up once the berries are red
  { const b = new Batch(); b.add('matte', loft([[0, 0, -.13, .02, .02], [0, .01, -.08, .07, .065], [0, .02, 0, .1, .1], [0, .05, .07, .085, .09], [0, .09, .12, .03, .03]], 9), null, 0x6b5138); b.add('matte', ball(.078, 9), mat4(0, .025, .055), 0xe04818); b.add('matte', ball(.066, 9), mat4(0, .125, .075), 0x7a5c40); b.add('matte', ball(.045, 8), mat4(0, .11, .115), 0xe04818); b.add('matte', cone(.014, .05, 5), mat4(0, .12, .165, Math.PI / 2, 0, 0), 0x2a1a10); b.add('matte', rbox(.05, .012, .14, .005), mat4(0, .01, -.18, .2, 0, 0), 0x4a3624); for (const s of [-1, 1]) { b.add('matte', ball(.009, 5), mat4(s * .038, .138, .12), 0x0c0806); b.add('matte', cyl(.006, .006, .09, 4), mat4(s * .03, -.1, .02), 0x3a2418); } const g = b.geo('matte'); S.robins = []; const at = [V(PILE.x + 1.2, 1.5, PILE.z), V(RAIL.x, 1.02, RAIL.z + 3.2), V(3, .62, 2.2), V(-5.2, 2.35, -4.4), V(6, 1.2, 4), ...S.perch.slice(0, 5)]; for (const p of at) { const m = new T.Mesh(g, M.matte); m.castShadow = true; m.position.copy(p); m.position.y += .1; m.visible = false; m.userData = { y: m.position.y, t: R(5), at: .3 + S.robins.length * .05 }; sc.add(m); S.robins.push(m); } }
  bakeLF(S);
}
function stumpGeo() { const b = new Batch(); b.add('wood', lumpy(cyl(.3, .24, .4, 10), .22), mat4(0, .16, 0), 0x6a4c34); b.add('wood', cyl(.215, .215, .03, 10), mat4(0, .365, 0), 0xe6bd80); b.add('wood', cyl(.11, .11, .035, 10), mat4(.01, .367, 0), 0xc4925a); return b.geo('wood'); }
function bakeLF(S) { // candlelight on the ground, one small picture
  S.lf = canvasTex(256, 256, (g, w) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, w); g.globalCompositeOperation = 'lighter'; for (const l of S.lamps) { const X = (l.x + 45) / 90 * w, Z = (l.z + 45) / 90 * w, r = l.r / 90 * w, q = g.createRadialGradient(X, Z, 0, X, Z, r); q.addColorStop(0, `rgba(210,0,0,${l.k})`); q.addColorStop(.35, `rgba(120,0,0,${l.k})`); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(X - r, Z - r, 2 * r, 2 * r); } }, { data: true, clamp: true });
}

/* The camp: fire, shelter, chopping block, wood rack, hitching rail, and the stocks the sleigh grows on */
function buildCamp(B, fl) {
  const S = forest.solids, at = (x, z) => groundH(x, z), log = (x, y, z, l, r, ry, c = 0x7d5b3e, rz = Math.PI / 2) => { B.add('bark', cyl(r, r * .94, l, 9), mat4(x, y, z, 0, ry, rz), c); for (const s of [-1, 1]) { const d = l / 2 + .004; B.add('wood', cyl(r * .9, r * .9, .012, 9), mat4(x + Math.cos(ry) * d * s, y, z - Math.sin(ry) * d * s, 0, ry, rz), 0xdcae72); } };
  // fire
  for (let i = 0; i < 13; i++) { const a = i / 13 * TAU; B.add('stone', lumpy(new T.IcosahedronGeometry(.19, 1), .7, 5), mat4(FIRE.x + Math.cos(a) * .82, .07, FIRE.z + Math.sin(a) * .82, R(3), R(3), 0), 0x7b756c); }
  for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; B.add('wood', cyl(.075, .06, .95, 7), mat4(FIRE.x + Math.cos(a) * .2, .26, FIRE.z + Math.sin(a) * .2, Math.sin(a) * -.75, 0, Math.cos(a) * .75), 0x33231a); } B.add('glow', cyl(.42, .3, .05, 10), mat4(FIRE.x, .06, FIRE.z), [0xff5a14, 1.7], { exact: 1 });
  for (const [x, y, z, s] of [[0, .1, 0, 1.5], [.24, .08, .1, 1], [-.22, .08, -.08, 1.05], [.06, .08, -.24, .9], [-.12, .08, .24, .85]]) fl.push({ x: FIRE.x + x, y, z: FIRE.z + z, s, t: -1 }); fl.push({ x: FIRE.x, y: .55, z: FIRE.z, s: 1.5, halo: 1, t: -1 });
  for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + .5; B.add('wood', cyl(.035, .028, 2.2, 6), mat4(FIRE.x + Math.cos(a) * .52, .98, FIRE.z + Math.sin(a) * .52, Math.sin(a) * -.5, 0, Math.cos(a) * .5), 0x5a4028); } B.add('metal', lathe([[.02, .82], [.19, .86], [.24, 1], [.2, 1.15], [.215, 1.17]], 12), mat4(FIRE.x, .06, FIRE.z), 0x2a2624); B.add('metal', new T.TorusGeometry(.19, .012, 5, 14, Math.PI), mat4(FIRE.x, 1.22, FIRE.z), 0x2a2624);
  log(FIRE.x - .2, .22, FIRE.z + 2.3, 2.3, .22, .12); log(FIRE.x - 2.4, .2, FIRE.z - .5, 1.9, .2, 1.5); S.push({ x: FIRE.x, z: FIRE.z, r: 1.05 }, { x: -.9, z: 2.95, r: .4 }, { x: .5, z: 2.8, r: .4 }, { x: -2.4, z: -.3, r: .5 }, { x: -2.4, z: .7, r: .4 });
  // chopping block
  { const x = 3, z = 2.2, y = at(x, z); B.add('bark', cyl(.36, .34, .56, 12), mat4(x, y + .28, z), 0x7d5b3e); B.add('wood', cyl(.325, .325, .03, 12), mat4(x, y + .57, z), 0xe2b679); for (let i = 0; i < 16; i++) { const a = R(TAU), r = R(.45, 1); B.add('wood', rbox(.16, .03, .06, .01), mat4(x + Math.cos(a) * r, y + .02, z + Math.sin(a) * r, 0, R(TAU), R(-.3, .3)), 0xe6be84); } S.push({ x, z, r: .42 }); }
  // log shelter with a sod roof and a lantern
  { const x = -5.6, z = -5, ry = .55; B.top = mat4(x, at(x, z), z, 0, ry, 0); const w = 3.3, d = 2.1; for (let i = 0; i < 9; i++) { const y = .13 + i * .22; B.add('bark', cyl(.125, .125, w + .5, 8), mat4(0, y, -d / 2, 0, 0, Math.PI / 2), 0x86623f); for (const s of [-1, 1]) B.add('bark', cyl(.12, .12, d + .4, 8), mat4(s * w / 2, y + .1, 0, Math.PI / 2, 0, 0), 0x7c5a3a); }
    for (const s of [-1, 1]) B.add('bark', cyl(.09, .08, 2.3, 7), mat4(s * w / 2, 1.15, d / 2 + .1), 0x6e4f34); for (let i = 0; i < 15; i++) B.add('wood', rbox(.24, .06, d + 1.1, .02, .006), mat4(-w / 2 - .12 + i * .255, 2.24, .05, .22, 0, 0), 0x7a5a3a); for (let i = 0; i < 26; i++) B.add('stone', lumpy(ball(R(.16, .3), 7), .5), mat4(R(-w / 2, w / 2), 2.32 + R(.06), R(-.9, .9), .2, R(3), 0, 1, .3, 1), 0x5d6e30);
    B.add('cloth', rbox(1.5, .16, .8, .07), mat4(-.7, .42, -.4), 0x9b3a2c); B.add('wood', rbox(1.6, .3, .9, .03), mat4(-.7, .2, -.4), 0x6b4a2d); B.add('cloth', rbox(.4, .16, .55, .07), mat4(-1.25, .52, -.4), 0xe5d8bd); B.add('wood', cyl(.24, .24, .62, 12), mat4(1.1, .31, .1), 0x7e5631); for (const y of [.12, .5]) B.add('metal', cyl(.25, .25, .04, 12), mat4(1.1, y, .1), 0x3a3634); B.add('wood', rbox(.55, .4, .42, .02), mat4(.45, .2, -.6), 0x8a6238);
    lantern(B, -1.5, 1.85, d / 2 + .22, 1); B.top = mat4(); fl.push({ x: x + Math.cos(ry) * -1.5 + Math.sin(ry) * 1.27, y: at(x, z) + 1.75, z: z + Math.sin(ry) * 1.5 + Math.cos(ry) * 1.27, s: .8, halo: 1, t: -1 }); forest.lamps.push({ x: x - .6, z: z + 1.9, r: 4.5, k: 1.2 }); for (const [a, b] of [[-1.5, -.6], [-.7, -1], [.2, -1], [1.1, -1], [1.6, -.4], [1.6, .6], [-1.6, .5]]) S.push({ x: x + Math.cos(ry) * a + Math.sin(ry) * b, z: z - Math.sin(ry) * a + Math.cos(ry) * b, r: .5 }); }
  // wood rack
  { const y = at(PILE.x + 1.5, PILE.z), w = 3.5; for (const s of [0, 1]) for (const d of [-.3, .3]) B.add('wood', cyl(.06, .05, 1.5, 7), mat4(PILE.x - .25 + s * (w + .1), y + .75, PILE.z + d), 0x5f4229); for (const d of [-.3, .3]) B.add('wood', cyl(.05, .05, w + .3, 7), mat4(PILE.x + w / 2 - .2, y + .06, PILE.z + d, 0, 0, Math.PI / 2), 0x5f4229); B.add('wood', rbox(w + .8, .05, 1.3, .02), mat4(PILE.x + w / 2 - .2, y + 1.62, PILE.z, .16, 0, 0), 0x7a5a3a); for (let i = 0; i < 4; i++) S.push({ x: PILE.x + .2 + i, z: PILE.z, r: .55 }); }
  // hitching rail, eight places
  { const y = at(RAIL.x, RAIL.z); for (let i = 0; i < 5; i++) B.add('bark', cyl(.09, .075, 1.15, 7), mat4(RAIL.x, y + .56, RAIL.z - 4.2 + i * 2.1), 0x715237); B.add('bark', cyl(.065, .06, 9, 7), mat4(RAIL.x, y + .95, RAIL.z, Math.PI / 2, 0, 0), 0x8a6443); for (let i = 0; i < 10; i++) S.push({ x: RAIL.x, z: RAIL.z - 4.3 + i * .96, r: .3 }); for (let i = 0; i < 3; i++) B.add('plant', plantCard(2, 1.2, .5), mat4(RAIL.x + .4, y, RAIL.z - 3 + i * 3, -.6, 1.2 + i, 0), [0xffffff, 1.3], { uv: 1 }); }
  // the stocks: two trestles
  { const y = at(STOCKS.x, STOCKS.z); for (const d of [-.95, .95]) { B.add('wood', rbox(2, .16, .2, .03), mat4(STOCKS.x, y + .42, STOCKS.z + d), 0x7a5836); for (const s of [-1, 1]) for (const q of [-1, 1]) B.add('wood', rbox(.1, .5, .1, .02), mat4(STOCKS.x + s * .75, y + .2, STOCKS.z + d + q * .16, q * .3, 0, s * -.12), 0x694a2c); } B.add('wood', rbox(1.3, .09, .5, .02), mat4(STOCKS.x + 2, y + .62, STOCKS.z + 1.5, 0, .3, 0), 0x8f683f); for (const s of [-1, 1]) B.add('wood', rbox(.08, .6, .4, .02), mat4(STOCKS.x + 2 + s * .5, y + .3, STOCKS.z + 1.5 - s * .15, 0, .3, 0), 0x694a2c); B.add('metal', rbox(.06, .06, .34, .02), mat4(STOCKS.x + 1.8, y + .7, STOCKS.z + 1.5, 0, .9, 0), 0x55585c); S.push({ x: STOCKS.x, z: STOCKS.z - .9, r: .85 }, { x: STOCKS.x, z: STOCKS.z + .7, r: .85 }, { x: STOCKS.x + 2, z: STOCKS.z + 1.5, r: .6 }); }
}
function lantern(B, x, y, z, s = 1) {
  B.add('metal', cone(.15 * s, .13 * s, 6), mat4(x, y + .2 * s, z), 0x3a3432); B.add('metal', cyl(.12 * s, .12 * s, .04 * s, 6), mat4(x, y - .15 * s, z), 0x3a3432); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; B.add('metal', cyl(.012 * s, .012 * s, .3 * s, 4), mat4(x + Math.cos(a) * .105 * s, y, z + Math.sin(a) * .105 * s), 0x3a3432); }
  B.add('glow', cyl(.075 * s, .085 * s, .25 * s, 6), mat4(x, y, z), [0xffa040, 2.4], { exact: 1 });
}
