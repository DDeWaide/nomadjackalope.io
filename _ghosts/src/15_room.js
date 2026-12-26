/* ---------- The house ----------
   In a headset it is the player's own. What is known about it comes in three ways, and each may be missing: flat pieces from the room scan (planes, with a word for what
   they are), rays that ask how far it is to whatever is really there, and the plain fact that somebody just walked here. Where somebody walked it is safe to walk again:
   that is where most hauntings are put. On a screen, or in a headset on a PC, the practice house stands in (data/house). */
const CELL = .1, GN = 192, HALF = GN * CELL / 2;
const ROOM = GH.room = { real: false, planes: [], boxes: [], rooms: [], path: [], samples: [], floor: 0, floorSeen: 0, solid: new Uint8Array(GN * GN), walk: new Uint8Array(GN * GN), open: new Uint8Array(GN * GN), dirty: true, steps: 0, far: 0, has: { planes: false, meshes: false, rays: false, depth: false, wide: false } };
const cell = (x, z) => { const i = floor((x + HALF) / CELL), j = floor((z + HALF) / CELL); return i < 0 || j < 0 || i >= GN || j >= GN ? -1 : j * GN + i; };
const disc = (A, x, z, r, v) => { const n = Math.ceil(r / CELL); for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) if (i * i + j * j <= n * n + .2) { const c = cell(x + i * CELL, z + j * CELL); if (c >= 0 && A[c] < v) A[c] = v; } ROOM.dirty = true; };
ROOM.isWalk = (x, z) => { const c = cell(x, z); return c >= 0 && ROOM.walk[c] > 0; };
ROOM.isFree = (x, z, r = .22) => { const n = Math.ceil(r / CELL); for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) { const c = cell(x + i * CELL, z + j * CELL); if (c < 0 || ROOM.solid[c] > 90) return false; } return true; };

/* a straight line through what is known: { t, p, n, label } or null. Used by the ball, the hiding places and the light on the walls */
const inPoly = (P, x, z) => { let c = false; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) if ((P[i + 1] > z) !== (P[j + 1] > z) && x < (P[j] - P[i]) * (z - P[i + 1]) / (P[j + 1] - P[i + 1]) + P[i]) c = !c; return c; };
ROOM.ray = (o, d, far = 12, skip = '') => {
  let best = far, hit = null;
  for (const b of ROOM.boxes) {
    if (skip && skip.includes(b.label)) continue; let t0 = 0, t1 = best, ax = -1, sg = 0; const lo = b.lo, hi = b.hi, O = [o.x, o.y, o.z], D = [d.x, d.y, d.z];
    for (let k = 0; k < 3 && t0 <= t1; k++) { if (abs(D[k]) < 1e-7) { if (O[k] < lo[k] || O[k] > hi[k]) t0 = 1e9; continue; } let a = (lo[k] - O[k]) / D[k], c = (hi[k] - O[k]) / D[k], s = -1; if (a > c) { const q = a; a = c; c = q; s = 1; } if (a > t0) { t0 = a; ax = k; sg = s; } t1 = min(t1, c); }
    if (t0 <= t1 && ax >= 0 && t0 < best) { best = t0; hit = { t: t0, n: new V3(ax === 0 ? sg : 0, ax === 1 ? sg : 0, ax === 2 ? sg : 0), label: b.label }; }
  }
  if (ROOM.real) for (const p of ROOM.planes) {
    if (!p.poly || (skip && skip.includes(p.label))) continue; const den = p.n.dot(d); if (abs(den) < 1e-4) continue; const t = _d.copy(p.c).sub(o).dot(p.n) / den; if (t < .002 || t >= best) continue;
    _d.copy(d).multiplyScalar(t).add(o).applyMatrix4(p.inv); if (inPoly(p.poly, _d.x, _d.z)) { best = t; hit = { t, n: p.n.clone().multiplyScalar(den < 0 ? 1 : -1), label: p.label }; }
  }
  else if (d.y < -1e-5) { const t = (ROOM.floor - o.y) / d.y; if (t > 0 && t < best) { best = t; hit = { t, n: UP.clone(), label: 'floor' }; } }
  if (hit) hit.p = d.clone().multiplyScalar(hit.t).add(o); return hit;
};
ROOM.sees = (a, b) => { _a.copy(b).sub(a); const l = _a.length(); if (l < .05) return true; const h = ROOM.ray(a, _a.multiplyScalar(1 / l).clone(), l); return !h || h.t > l - .12; };

/* ---------- from the headset ---------- */
const known = new Map(), kinds = l => String(l || '').toLowerCase().replace(/_/g, ' ');
ROOM.scan = (xf, space) => {
  if (GH.frameN % 9) return; let changed = false; const take = (set, isMesh) => { for (const p of set) {
    let k = known.get(p); if (k && k.time === p.lastChangedTime && (GH.frameN / 9 + k.i | 0) % 12) continue; const s = xf.getPose(isMesh ? p.meshSpace : p.planeSpace, space); if (!s) continue; const M = _m.fromArray(s.transform.matrix); if (!k) { k = { i: known.size, isMesh }; known.set(p, k); }
    if (k.time !== p.lastChangedTime || !k.mat || abs(k.mat.elements[12] - M.elements[12]) + abs(k.mat.elements[13] - M.elements[13]) + abs(k.mat.elements[14] - M.elements[14]) > .01) changed = true; k.time = p.lastChangedTime; k.mat = M.clone(); k.src = p; k.label = kinds(p.semanticLabel);
  } for (const [p, k] of known) if (k.isMesh === isMesh && !set.has(p)) { known.delete(p); changed = true; } };
  try { if (xf.detectedPlanes) take(xf.detectedPlanes, false); if (xf.detectedMeshes) take(xf.detectedMeshes, true); } catch (e) { GH.fault('room scan', e); } if (changed) ROOM.build();
};
/* planes and boxes out of what the headset named; a mesh is kept as the box round it, turned the way it stands */
ROOM.build = () => {
  ROOM.planes = []; ROOM.boxes = []; ROOM.version = (ROOM.version || 0) + 1; const D = new V3(1, 1, 1);
  for (const k of known.values()) if (!k.isMesh) {
    const pg = k.src.polygon; if (!pg || pg.length < 3) continue; const poly = new Float32Array(pg.length * 2); let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; pg.forEach((q, i) => { poly[i * 2] = q.x; poly[i * 2 + 1] = q.z; x0 = min(x0, q.x); x1 = max(x1, q.x); z0 = min(z0, q.z); z1 = max(z1, q.z); });
    const n = new V3().setFromMatrixColumn(k.mat, 1).normalize(), c = new V3((x0 + x1) / 2, 0, (z0 + z1) / 2).applyMatrix4(k.mat), P = { label: k.label, n, c, poly, mat: k.mat, inv: k.mat.clone().invert(), up: abs(n.y) > .7 };
    if (P.up) { P.w = x1 - x0; P.h = z1 - z0; } else { /* a wall: how wide along the floor, how high */ const X = new V3().setFromMatrixColumn(k.mat, 0), flat = abs(X.y) < .5; P.w = flat ? x1 - x0 : z1 - z0; P.h = flat ? z1 - z0 : x1 - x0; } P.side = new V3().crossVectors(UP, n).normalize(); ROOM.planes.push(P);
    if (!P.label) P.label = P.up ? (n.y > 0 ? (c.y < .15 ? 'floor' : 'table') : 'ceiling') : 'wall';
  }
  for (const k of known.values()) if (k.isMesh && !/global|wall|floor|ceiling/.test(k.label) && k.src.vertices) { const v = k.src.vertices, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < v.length; i += 3) { _a.set(v[i], v[i + 1], v[i + 2]).applyMatrix4(k.mat); [_a.x, _a.y, _a.z].forEach((q, j) => { lo[j] = min(lo[j], q); hi[j] = max(hi[j], q); }); } ROOM.boxes.push({ label: k.label || 'other', lo, hi }); }
  const f = ROOM.planes.filter(p => p.label === 'floor'); if (f.length) { const near = f.reduce((a, b) => abs(b.c.y - ROOM.floor) < abs(a.c.y - ROOM.floor) ? b : a); if (abs(near.c.y - ROOM.floor) < .35) ROOM.floor = near.c.y; }
  ROOM.has.planes = ROOM.planes.length > 0; ROOM.has.meshes = ROOM.boxes.length > 0; ROOM.stamp(); ROOM.geo && ROOM.geo();
};
/* the map on the glass knows the walls and the furniture */
ROOM.stamp = () => {
  for (const p of ROOM.planes) if (!p.up && /wall|window|door|screen|art/.test(p.label) === true && !/door|art/.test(p.label)) for (let u = -p.w / 2; u <= p.w / 2; u += CELL * .7) { const x = p.c.x + p.side.x * u, z = p.c.z + p.side.z * u; if (ROOM.planes.some(q => q.label === 'door' && abs(q.n.dot(p.n)) > .9 && hypot(q.c.x - x, q.c.z - z) < q.w / 2)) continue; const c = cell(x, z); if (c >= 0) ROOM.solid[c] = 255; }
  for (const b of ROOM.boxes) if (b.lo[1] < 1.6 && b.hi[1] > .2 && b.label !== 'ceiling') { const w = b.label === 'wall' ? 255 : 170; for (let x = b.lo[0]; x <= b.hi[0] + .001; x += CELL * .8) for (let z = b.lo[2]; z <= b.hi[2] + .001; z += CELL * .8) if (w === 255 || x - b.lo[0] < CELL || b.hi[0] - x < CELL || z - b.lo[2] < CELL || b.hi[2] - z < CELL) { const c = cell(x, z); if (c >= 0) ROOM.solid[c] = max(ROOM.solid[c], w); } else { const c = cell(x, z); if (c >= 0) ROOM.solid[c] = max(ROOM.solid[c], 95); } }
  ROOM.dirty = true;
};
/* four looks from the forehead: how far to whatever stands there. The kid turns the head, and the map draws itself */
const FAN = [[-34, -4], [0, -4], [34, -4], [0, -52]]; let fan = [];
ROOM.listen = async session => { fan = []; ROOM.aim = null; if (!session.requestHitTestSource) return; try { const view = await session.requestReferenceSpace('viewer'); for (const [y, p] of FAN) { const a = y * DEG, b = p * DEG; fan.push({ p, src: await session.requestHitTestSource({ space: view, offsetRay: new XRRay({ x: 0, y: 0, z: 0, w: 1 }, { x: sin(a) * cos(b), y: sin(b), z: -cos(a) * cos(b), w: 0 }) }) }); } ROOM.has.rays = true; } catch (e) { fan = []; ROOM.why = String(e && e.message || e); } };
ROOM.feel = (xf, space) => {
  if (!fan.length) return; const f = fan[GH.frameN % fan.length]; let r; try { r = xf.getHitTestResults(f.src); } catch (e) { return; } if (!r || !r.length) return; const s = r[0].getPose(space); if (!s) return;
  _m.fromArray(s.transform.matrix); const p = new V3().setFromMatrixPosition(_m), n = new V3().setFromMatrixColumn(_m, 1).normalize(), h = p.y - ROOM.floor, d = flat2(p, you.head);
  if (f === fan[1]) ROOM.front = { p: p.clone(), n: n.clone(), d, at: GH.now }; if (n.y > .8 && f.p < -30 && p.y < you.head.y - .75 && d < 2.2) { /* the ground ahead */ const low = p.y; if (abs(low - ROOM.floor) < .25) ROOM.floorSeen++; ROOM.ahead = low; }
  if (h > .22 && h < 2.1 && abs(n.y) < .7) { const c = cell(p.x, p.z); if (c >= 0 && ROOM.solid[c] < 250) { ROOM.solid[c] = min(250, ROOM.solid[c] + 70); ROOM.dirty = true; } if (abs(n.y) < .25 && h > .5) { ROOM.samples.push({ p, n: n.setY(0).normalize() }); if (ROOM.samples.length > 260) ROOM.samples.splice(0, 40); } }
  /* the line of sight is open ground */ const L = max(0, d - .3); for (let t = .3; t < L; t += .12) { const c = cell(you.head.x + (p.x - you.head.x) / d * t, you.head.z + (p.z - you.head.z) / d * t); if (c >= 0) { ROOM.open[c] = 1; if (ROOM.solid[c] && ROOM.solid[c] < 250) ROOM.solid[c] = max(0, ROOM.solid[c] - 12); } }
};

/* ---------- the practice house ---------- */
ROOM.practice = async () => {
  const S = await GH.shapes('house'), j = S.j, tx = await GH.pic('house.jpg', { sharp: 4 }); ROOM.real = false; ROOM.rooms = j.rooms; ROOM.boxes = j.boxes.map(b => ({ label: b[6], lo: [b[0], b[2], b[4]], hi: [b[1], b[3], b[5]] }));
  ROOM.planes = j.planes.map(p => { const n = new V3(...p.n), c = new V3(...p.c), up = abs(n.y) > .7; return { label: p.label, n, c, up, w: p.w, h: p.h, side: up ? new V3(1, 0, 0) : new V3().crossVectors(UP, n).normalize() }; });
  const m = ROOM.house = new THREE.Mesh(S.geo.house, GH.mat(V_STD, `in vec3 vP, vN; in vec2 vU; uniform sampler2D tHouse; void main(){ vec3 c = texture(tHouse, vU).rgb; o = vec4(c + (nz(gl_FragCoord.xy / 256.).a - .5) / 200., 1.); }`, { tHouse: { value: tx } })); m.renderOrder = -100; m.frustumCulled = false; GH.scene.add(m); ROOM.stamp(); ROOM.has.planes = true;
};

/* ---------- where somebody walks ---------- */
ROOM.step = (dt, xf, space) => {
  if (xf && GH.live) { ROOM.scan(xf, space); ROOM.feel(xf, space); }
  const h = you.head, P = ROOM.path, l = P[P.length - 1]; if (!l || flat2(l, h) > .3) { if (l && GH.now > 1) { const d = flat2(l, h); if (d < 1.5) ROOM.steps += d; } P.push({ x: h.x, y: ROOM.floor, z: h.z, t: GH.now }); disc(ROOM.walk, h.x, h.z, .42, 255); let far = 0; for (let i = 0; i < P.length; i += 3) far = max(far, flat2(P[i], h)); ROOM.far = max(ROOM.far, far); }
};
/* is this ground that one can stand on? Somebody has stood there, a look has passed over it, or the room scan says that it is floor */
ROOM.ground = (x, z) => { const c = cell(x, z); if (c < 0) return false; if (!ROOM.real) return ROOM.rooms.some(q => x > q[0] && x < q[1] && z > q[2] && z < q[3]); return ROOM.walk[c] > 0 || ROOM.open[c] > 0 || ROOM.planes.some(p => { if (p.label !== 'floor' || !p.poly) return false; _a.set(x, p.c.y, z).applyMatrix4(p.inv); return inPoly(p.poly, _a.x, _a.z); }); };
/* a place for something: near and far from the player, away from others, out of sight if asked, always where one can get to. Never null: at worst it is a step away */
const taken = ROOM.taken = [];
ROOM.spot = (o = {}) => {
  const h = you.head, near = o.near || 1.4, far = o.far || 6, C = [], add = (x, z, w) => { const d = hypot(x - h.x, z - h.z); if (d < near || d > far || !ROOM.isFree(x, z, o.room || .2)) return; for (const t of taken) if (hypot(t.x - x, t.z - z) < (o.apart || 1.2)) return; const a = abs(turnTo(atan2(-you.fwd.x, -you.fwd.z), atan2(-(x - h.x), -(z - h.z)))), seen = a < 55 * DEG && ROOM.sees(h, _c.set(x, ROOM.floor + .8, z)); let s = w + random() * .8; if (o.hidden) s += seen ? -2 : 1; if (o.shown) s += seen ? 1.5 : -1; if (o.want) s -= abs(d - o.want) * .5; if (o.like) s += o.like(x, z) || 0; C.push([s, x, z]); };
  const P = ROOM.path; for (let i = 0; i < P.length; i += P.length > 160 ? 3 : 1) { add(P[i].x, P[i].z, .5); const a = random() * TAU, r = .35 + random() * .35, x = P[i].x + cos(a) * r, z = P[i].z + sin(a) * r, c = cell(x, z); if (c >= 0 && (ROOM.open[c] || ROOM.walk[c] || !ROOM.real)) add(x, z, .7); }
  /* the floor of the room the player stands in is known: anywhere on it */
  for (let i = 0; i < 46; i++) { const a = random() * TAU, r = near + random() * (min(far, 4.5) - near), x = h.x + cos(a) * r, z = h.z + sin(a) * r, c = cell(x, z); if (c < 0) continue; const known = ROOM.real ? ROOM.ground(x, z) : ROOM.rooms.some(q => x > q[0] + .3 && x < q[1] - .3 && z > q[2] + .3 && z < q[3] - .3); if (known && ROOM.sees(_b.copy(h), _c.set(x, ROOM.floor + .6, z))) add(x, z, .45); }
  C.sort((a, b) => b[0] - a[0]); const c = C[floor(random() * min(3, C.length))]; if (c) return new V3(c[1], ROOM.floor, c[2]); if (!o.last) return ROOM.spot(Object.assign({}, o, { near: near * .7, far: far + 2, apart: .5, room: .1, last: (o.lax || 0) > 1, lax: (o.lax || 0) + 1 }));
  const y = atan2(-you.fwd.x, -you.fwd.z) + rand(-.6, .6), r = min(near, 1.5); return new V3(h.x - sin(y) * r, ROOM.floor, h.z - cos(y) * r);
};
/* a bare piece of wall: { p, n, side, w, h }, p at the height asked for. o.at: near there; o.w: how much room it needs */
ROOM.wall = (o = {}) => {
  const at = o.at || you.head, W = o.w || 1, y = ROOM.floor + (o.y || 1.35), out = [];
  for (const p of ROOM.planes) if (p.label === 'wall' && p.w > W) { const u0 = _a.copy(at).sub(p.c).dot(p.side), lim = p.w / 2 - W / 2; for (const u of [clamp(u0, -lim, lim), ...[-.8, -.45, 0, .45, .8].map(k => k * lim)]) for (const sg of ROOM.real ? [1, -1] : [1]) {
    /* a scanned wall does not say which of its sides is the room: it is the one with ground before it */ const n = p.n.clone().multiplyScalar(sg), q = p.c.clone().addScaledVector(p.side, u); q.y = y; const front = _b.copy(q).addScaledVector(n, .8); if (!ROOM.ground(front.x, front.z) || !ROOM.isFree(front.x, front.z, .15) || (ROOM.real && n.dot(_c.copy(you.head).sub(q)) < 0 && o.behind !== true)) continue;
    if (ROOM.planes.some(r => !r.up && r !== p && r.label !== 'wall' && abs(r.n.dot(n)) > .9 && abs(_c.copy(r.c).sub(p.c).dot(n)) < .25 && abs(_c.copy(r.c).sub(q).dot(p.side)) < r.w / 2 + W / 2 && abs(r.c.y - y) < r.h / 2 + W * .4)) continue;
    if (ROOM.boxes.some(b => b.label !== 'wall' && b.lo[1] < y + .3 && b.hi[1] > (o.low || .7) + ROOM.floor && _c.copy(q).addScaledVector(n, .12) && _c.x > b.lo[0] - W / 2 && _c.x < b.hi[0] + W / 2 && _c.z > b.lo[2] - W / 2 && _c.z < b.hi[2] + W / 2)) continue;
    const d = q.distanceTo(at), s = -abs(d - (o.want || 2)) + (d < (o.near || .8) ? -3 : 0) + random() * .5; if (d < (o.far || 7)) out.push([s, { p: q, n, side: new V3().crossVectors(UP, n).normalize(), w: p.w, h: p.h }]); } }
  if (!out.length && ROOM.real) for (const s of ROOM.samples) if (abs(s.p.y - y) < .6) { let n = 0, l = 0, r = 0; for (const t of ROOM.samples) if (t.n.dot(s.n) > .95 && abs(_a.copy(t.p).sub(s.p).dot(s.n)) < .06) { const e = _a.dot(_b.crossVectors(UP, s.n)); if (abs(e) < W * .8) { n++; if (e < -.1) l++; if (e > .1) r++; } } if (n > 5 && l && r) { const q = s.p.clone(); q.y = y; const d = q.distanceTo(at); if (d > .7 && d < (o.far || 7)) out.push([-abs(d - (o.want || 2)) + n * .02, { p: q, n: s.n.clone(), side: new V3().crossVectors(UP, s.n), w: W, h: 2 }]); } }
  if (!out.length && ROOM.real && ROOM.front && GH.now - ROOM.front.at < 1 && abs(ROOM.front.n.y) < .3 && ROOM.front.d > .9 && ROOM.front.d < (o.far || 7)) { const n = ROOM.front.n.clone().setY(0).normalize(), q = ROOM.front.p.clone(); q.y = y; out.push([0, { p: q, n, side: new V3().crossVectors(UP, n), w: W, h: 2 }]); }
  out.sort((a, b) => b[0] - a[0]); return out.length ? out[0][1] : null;
};
/* tops of tables, shelves, couches: things can stand on them */
ROOM.tops = () => ROOM.planes.filter(p => p.up && p.n.y > 0 && /table|desk|shelf|couch|bed|storage/.test(p.label) && p.c.y - ROOM.floor > .2 && p.c.y - ROOM.floor < 1.3);
