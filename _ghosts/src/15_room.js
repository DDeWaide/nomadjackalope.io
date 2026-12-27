/* ---------- The house ----------
   In a headset it is the player's own. What is known about one storey of it is kept on a flat map, ten centimetres to a field and 29 metres across, and comes from three places, each of which may be missing:
   the headset's distance camera (17_see.js: where there is floor, where something stands), flat pieces from a room scan, and the plain fact that somebody just walked here.
   A haunting is only put where there is floor, nothing on it, and a way to it on foot. On a screen the practice house stands in (data/house). */
const CELL = .1, GN = 288, WIN = 192, HALF = GN * CELL / 2, grid = () => new Uint8Array(GN * GN);
const ROOM = GH.room = { real: false, planes: [], boxes: [], rooms: [], path: [], samples: [], past: [], floor: 0, solid: grid(), walk: grid(), open: grid(), known: grid(), seen: grid(), tall: grid(), top: grid(), high: grid(), deep: grid(), edge: grid(), flat: grid(), dirty: true, steps: 0, far: 0, area: 0, has: { planes: false, meshes: false, rays: false, depth: false, wide: false, map: false } };
const cell = (x, z) => { const i = floor((x + HALF) / CELL), j = floor((z + HALF) / CELL); return i < 0 || j < 0 || i >= GN || j >= GN ? -1 : j * GN + i; };
const disc = (A, x, z, r, v) => { const n = Math.ceil(r / CELL); for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) if (i * i + j * j <= n * n + .2) { const c = cell(x + i * CELL, z + j * CELL); if (c >= 0 && A[c] < v) A[c] = v; } ROOM.dirty = true; };
/* what belongs to one storey and is forgotten on another */
const LAYERS = ['seen', 'tall', 'top', 'high', 'open', 'walk', 'deep', 'edge', 'flat'];
/* solid: something stands here. known: what the room scan says (or the practice house), seen: what the distance camera or a ray has met, edge: here it goes down. Where somebody walked there is nothing */
const settle = c => { const s = max(ROOM.known[c], ROOM.seen[c], ROOM.edge[c]); ROOM.solid[c] = ROOM.walk[c] > 200 && s < 250 ? min(s, 40) : s; };
ROOM.isFree = (x, z, r = .22) => { const n = Math.ceil(r / CELL); for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) { if (i * i + j * j > n * n + 1) continue; const c = cell(x + i * CELL, z + j * CELL); if (c < 0 || ROOM.solid[c] > 90) return false; } return true; };
/* floor that one has seen or stood on */
ROOM.ground = (x, z) => { const c = cell(x, z); return c >= 0 && (ROOM.walk[c] > 0 || ROOM.open[c] > 0); };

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
  /* what the distance camera has met: the map is asked field by field. Low things only stop what is low */
  if (ROOM.has.map) { const l = hypot(d.x, d.z); if (l > .05) for (let t = .15; t < best; t += CELL * .7 / l) { const y = o.y + d.y * t - ROOM.floor, c = cell(o.x + d.x * t, o.z + d.z * t); if (c < 0) break; if (y < 2.1 && y > .06 && ROOM.walk[c] < 201 && (y > 1.15 ? ROOM.tall[c] > 120 : ROOM.seen[c] > 120)) { best = t; hit = { t, n: new V3(-d.x / l, 0, -d.z / l), label: y > 1.15 ? 'wall' : 'thing' }; break; } } }
  if (hit) hit.p = d.clone().multiplyScalar(hit.t).add(o); return hit;
};
ROOM.sees = (a, b) => { _a.copy(b).sub(a); const l = _a.length(); if (l < .05) return true; const h = ROOM.ray(a, _a.multiplyScalar(1 / l).clone(), l); return !h || h.t > l - .2; };

/* Stairs that lead down: something that faces up was seen well below the floor, more than once. Half a metre round it nothing is put and no way leads there */
ROOM.falls = (x, z) => { const c = cell(x, z); if (c < 0 || ROOM.deep[c] >= 120) return; if ((ROOM.deep[c] += 40) < 120) return; for (let j = -5; j <= 5; j++) for (let i = -5; i <= 5; i++) if (i * i + j * j < 27) { const q = cell(x + i * CELL, z + j * CELL); if (q >= 0 && !ROOM.edge[q]) { ROOM.edge[q] = 140; settle(q); } } ROOM.dirty = true; };
ROOM.brink = (x, z) => { const c = cell(x, z); return c >= 0 && ROOM.edge[c] > 0; };

/* ---------- flat pieces from the headset's room scan, if there is one ---------- */
const known = new Map(), kinds = l => String(l || '').toLowerCase().replace(/_/g, ' '), rigM = new M4(); let scans = 0;
ROOM.scan = (xf, space) => {
  if (++scans % 12) return; let changed = false, set = null; try { set = xf.detectedPlanes; } catch (e) { } if (!set) return; rigM.copy(rigG.matrixWorld);
  try { for (const p of set) { let k = known.get(p); if (k && k.time === p.lastChangedTime && (scans / 12 + k.i | 0) % 20) continue; const s = xf.getPose(p.planeSpace, space); if (!s) continue; const M = _m.fromArray(s.transform.matrix).premultiply(rigM); if (!k) { k = { i: known.size }; known.set(p, k); }
    if (k.time !== p.lastChangedTime || !k.mat || abs(k.mat.elements[12] - M.elements[12]) + abs(k.mat.elements[13] - M.elements[13]) + abs(k.mat.elements[14] - M.elements[14]) > .05) { changed = true; k.mat = M.clone(); } k.time = p.lastChangedTime; k.src = p; k.label = kinds(p.semanticLabel); }
    for (const p of [...known.keys()]) if (!set.has(p)) { known.delete(p); changed = true; } } catch (e) { GH.fault('room scan', e); } if (changed) ROOM.build();
};
ROOM.build = () => {
  ROOM.planes = []; ROOM.boxes = []; ROOM.version = (ROOM.version || 0) + 1;
  for (const k of known.values()) {
    const pg = k.src.polygon; if (!pg || pg.length < 3) continue; const poly = new Float32Array(pg.length * 2); let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; pg.forEach((q, i) => { poly[i * 2] = q.x; poly[i * 2 + 1] = q.z; x0 = min(x0, q.x); x1 = max(x1, q.x); z0 = min(z0, q.z); z1 = max(z1, q.z); });
    const n = new V3().setFromMatrixColumn(k.mat, 1).normalize(), c = new V3((x0 + x1) / 2, 0, (z0 + z1) / 2).applyMatrix4(k.mat), P = { label: k.label, n, c, poly, mat: k.mat, inv: k.mat.clone().invert(), up: abs(n.y) > .7 };
    if (P.up) { P.w = x1 - x0; P.h = z1 - z0; } else { /* a wall: how wide along the floor, how high */ const X = new V3().setFromMatrixColumn(k.mat, 0), flat = abs(X.y) < .5; P.w = flat ? x1 - x0 : z1 - z0; P.h = flat ? z1 - z0 : x1 - x0; } P.side = new V3().crossVectors(UP, n).normalize(); ROOM.planes.push(P);
    if (!P.label) P.label = P.up ? (n.y > 0 ? (c.y < .15 ? 'floor' : 'table') : 'ceiling') : 'wall';
    /* a scan can hold a whole house: what belongs to another storey is left out */
    const y = c.y - ROOM.floor; if (ROOM.floorKnown && !(P.up ? (n.y > 0 ? y > -.35 && y < 1.9 : y > 1.7 && y < 4) : y - P.h / 2 < 1.4 && y + P.h / 2 > .5)) ROOM.planes.pop();
  }
  ROOM.has.planes = ROOM.planes.length > 0; if (ROOM.has.planes && !ROOM.has.map) { const f = ROOM.planes.filter(p => p.label === 'floor'); if (f.length) ROOM.foundFloor(f.reduce((a, b) => abs(b.c.y - ROOM.floor) < abs(a.c.y - ROOM.floor) ? b : a).c.y); } ROOM.stamp(); ROOM.geo && ROOM.geo();
};
/* walls and furniture of the scan (or of the practice house) go onto the map. It starts afresh every time, so that nothing old stays behind */
ROOM.stamp = () => {
  const K = ROOM.known; K.fill(0); const put = (x, z, v) => { const c = cell(x, z); if (c >= 0 && K[c] < v) K[c] = v; };
  for (const p of ROOM.planes) if (!p.up && /wall|window|screen/.test(p.label)) for (let u = -p.w / 2; u <= p.w / 2; u += CELL * .7) { const x = p.c.x + p.side.x * u, z = p.c.z + p.side.z * u; if (!ROOM.planes.some(q => q.label === 'door' && abs(q.n.dot(p.n)) > .9 && hypot(q.c.x - x, q.c.z - z) < q.w / 2)) put(x, z, ROOM.has.map ? 150 : 255); }
  for (const b of ROOM.boxes) if (b.lo[1] < 1.6 && b.hi[1] > .2 && b.label !== 'ceiling') { const w = b.label === 'wall' ? 255 : 170; for (let x = b.lo[0]; x <= b.hi[0] + .001; x += CELL * .8) for (let z = b.lo[2]; z <= b.hi[2] + .001; z += CELL * .8) put(x, z, w === 255 || x - b.lo[0] < CELL || b.hi[0] - x < CELL || z - b.lo[2] < CELL || b.hi[2] - z < CELL ? w : 95); }
  if (ROOM.real) { if (!ROOM.has.map) for (const p of ROOM.planes) if (p.label === 'floor' && p.poly) for (let j = 0; j < GN; j++) for (let i = 0; i < GN; i++) { _a.set((i + .5) * CELL - HALF, p.c.y, (j + .5) * CELL - HALF).applyMatrix4(p.inv); if (inPoly(p.poly, _a.x, _a.z)) ROOM.open[j * GN + i] = 1; } }
  else for (let j = 0; j < GN; j++) for (let i = 0; i < GN; i++) { const x = (i + .5) * CELL - HALF, z = (j + .5) * CELL - HALF; ROOM.open[j * GN + i] = ROOM.rooms.some(q => x > q[0] && x < q[1] && z > q[2] && z < q[3]) || (abs(z) < .34 && ROOM.rooms.some(q => abs(x - q[0]) < .2)) ? 1 : 0; }
  for (let c = 0; c < GN * GN; c++) settle(c); ROOM.dirty = true;
};
/* four looks from the forehead. Only for a headset without a distance camera */
const FAN = [[-34, -4], [0, -4], [34, -4], [0, -52]]; let fan = [];
ROOM.listen = async session => { fan = []; if (!session.requestHitTestSource) return; try { const view = await session.requestReferenceSpace('viewer'); for (const [y, p] of FAN) { const a = y * DEG, b = p * DEG; fan.push({ p, src: await session.requestHitTestSource({ space: view, offsetRay: new XRRay({ x: 0, y: 0, z: 0, w: 1 }, { x: sin(a) * cos(b), y: sin(b), z: -cos(a) * cos(b), w: 0 }) }) }); } ROOM.has.rays = true; } catch (e) { fan = []; ROOM.why = String(e && e.message || e); } };
ROOM.deaf = () => { for (const f of fan) try { f.src.cancel(); } catch (e) { } fan = []; ROOM.has.rays = false; };
ROOM.feel = (xf, space) => {
  if (!fan.length) return; const f = fan[GH.frameN % fan.length]; let r; try { r = xf.getHitTestResults(f.src); } catch (e) { return; } if (!r || !r.length) return; const s = r[0].getPose(space); if (!s) return;
  _m.fromArray(s.transform.matrix).premultiply(rigG.matrixWorld); const p = new V3().setFromMatrixPosition(_m), n = new V3().setFromMatrixColumn(_m, 1).normalize(), h = p.y - ROOM.floor, d = flat2(p, you.head);
  if (n.y > .8 && f.p < -30 && p.y < you.head.y - .75 && d < 2.2) { ROOM.ahead = p.y; if (!ROOM.floorKnown && (ROOM.lowAt = min(ROOM.lowAt === undefined ? 9 : ROOM.lowAt, p.y)) && (ROOM.lowN = (ROOM.lowN || 0) + 1) > 12) ROOM.foundFloor(ROOM.lowAt); }
  if (h > .22 && h < 2.1 && abs(n.y) < .7) { const c = cell(p.x, p.z); if (c >= 0) { ROOM.seen[c] = min(250, ROOM.seen[c] + 70); if (h > 1.1) ROOM.tall[c] = min(250, ROOM.tall[c] + 70); settle(c); ROOM.dirty = true; } if (abs(n.y) < .25 && h > .5) ROOM.keep(p, n); }
  const L = max(0, d - .3); for (let t = .3; t < L; t += .12) clearAt(you.head.x + (p.x - you.head.x) / d * t, you.head.z + (p.z - you.head.z) / d * t, 12, true);
};
/* the line of sight is open ground */
const clearAt = (x, z, by, floor_) => { const c = cell(x, z); if (c < 0) return; if (floor_) ROOM.open[c] = 1; if (ROOM.seen[c]) { ROOM.seen[c] = max(0, ROOM.seen[c] - by); ROOM.tall[c] = max(0, ROOM.tall[c] - by); settle(c); } };
/* points on upright things, to find bare walls among them */
ROOM.keep = (p, n) => { ROOM.samples.push({ p, n: n.setY(0).normalize() }); if (ROOM.samples.length > 1500) ROOM.samples.splice(0, 150); };
/* the whole game comes along to this height: here the floor is from now on, and the map starts afresh */
const moveTo = y => { LOCK.lift(-y); you.head.y -= y; ROOM.floor = 0; for (const k of LAYERS) ROOM[k].fill(0); ROOM.path = []; ROOM.samples = []; ROOM.past = []; ROOM.bad = []; way.at = -9; LOST.forget(); for (const k of known.values()) if (k.mat) k.mat.elements[13] -= y; if (known.size) ROOM.build(); else ROOM.stamp(); };
/* where the floor is. The first time the whole world is moved there, afterwards only what is put on it */
ROOM.foundFloor = y => { if (!ROOM.floorKnown && GH.live) { ROOM.floorKnown = true; moveTo(y); GH.diaryNote && GH.diaryNote('floor found'); } else if (abs(y - ROOM.floor) < .25) ROOM.floor = y; };
/* the first look took something else for the floor, a table perhaps: a look all round knows better */
ROOM.level = y => { GH.diaryNote && GH.diaryNote('floor corrected by ' + round(y * 100) + ' cm'); moveTo(y); you.tall = clamp(you.head.y, .85, 2); };
/* up or down the stairs, to another floor */
ROOM.storey = y => { GH.floorSp = null; GH.diaryNote && GH.diaryNote('another storey, ' + round(y * 100) + ' cm'); ROOM.storeys = (ROOM.storeys || 0) + 1; moveTo(y); };

/* ---------- the practice house ---------- */
ROOM.practice = async () => {
  const S = await GH.shapes('house'), j = S.j, tx = await GH.pic('house.jpg', { sharp: 4 }); ROOM.real = false; ROOM.rooms = j.rooms; ROOM.boxes = j.boxes.map(b => ({ label: b[6], lo: [b[0], b[2], b[4]], hi: [b[1], b[3], b[5]] }));
  ROOM.planes = j.planes.map(p => { const n = new V3(...p.n), c = new V3(...p.c), up = abs(n.y) > .7; return { label: p.label, n, c, up, w: p.w, h: p.h, side: up ? new V3(1, 0, 0) : new V3().crossVectors(UP, n).normalize() }; });
  const m = ROOM.house = new THREE.Mesh(S.geo.house, GH.mat(V_STD, `in vec3 vP, vN; in vec2 vU; uniform sampler2D tHouse; void main(){ vec3 c = texture(tHouse, vU).rgb; o = vec4(c + (nz(gl_FragCoord.xy / 256.).a - .5) / 200., 1.); }`, { tHouse: { value: tx } })); m.renderOrder = -100; m.frustumCulled = false; GH.scene.add(m); ROOM.stamp(); ROOM.has.planes = true;
};

/* ---------- where somebody walks ---------- */
ROOM.step = (dt, xf, space) => {
  if (xf && GH.live) { ROOM.scan(xf, space); if (!ROOM.has.map) ROOM.feel(xf, space); if (!ROOM.floorKnown && GH.heads > 20) { /* no floor seen yet: after a while the headset is asked for its own idea of it, and at last it is taken to be where it was guessed */ ROOM.wait += dt; if (ROOM.wait > 3.5 && GH.canFloor && !ROOM.asked) { ROOM.asked = true; const me = GH.xr; me.requestReferenceSpace('local-floor').then(s => { if (GH.xr === me) GH.floorSp = s; }, () => { }); } if (ROOM.wait > 6) ROOM.foundFloor(ROOM.floor); } }
  const h = you.head, P = ROOM.path, l = P[P.length - 1]; if (!l || flat2(l, h) > .3) { if (l && GH.now > 1) { const d = flat2(l, h); if (d < 1.5) ROOM.steps += d; } P.push({ x: h.x, y: ROOM.floor, z: h.z, t: GH.now }); if (P.length > 900) P.splice(0, 100); if (!GH.live || (ROOM.floorKnown && !STAIR.on)) { disc(ROOM.walk, h.x, h.z, .3, 255); for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) { const c = cell(h.x + i * CELL, h.z + j * CELL); if (c >= 0) settle(c); } } let far = 0; for (let i = 0; i < P.length; i += 3) far = max(far, flat2(P[i], h)); ROOM.far = max(ROOM.far, far); }
};

/* ---------- ways on foot ----------
   From where the player stands over everything that is floor and free, on a map of 20 centimetre fields. Gives how far it is to each field, and the way there */
const WN = GN / 2, WC = CELL * 2, way = { d: new Uint16Array(WN * WN), from: new Int32Array(WN * WN), at: -9, x: 0, z: 0 };
const field = (x, z) => { const i = floor((x + HALF) / WC), j = floor((z + HALF) / WC); return i < 0 || j < 0 || i >= WN || j >= WN ? -1 : j * WN + i; };
const fieldX = k => (k % WN + .5) * WC - HALF, fieldZ = k => (floor(k / WN) + .5) * WC - HALF;
const passable = k => { const i = (k % WN) * 2, j = floor(k / WN) * 2; let f = 0; for (const c of [j * GN + i, j * GN + i + 1, (j + 1) * GN + i, (j + 1) * GN + i + 1]) { if (ROOM.solid[c] > 90) return false; if (ROOM.walk[c] || ROOM.open[c]) f = 1; } return f > 0; };
ROOM.ways = (fresh = .8) => {
  const h = you.head, W = way; if (GH.now - W.at < fresh && hypot(h.x - W.x, h.z - W.z) < .5) return W; W.at = GH.now; W.x = h.x; W.z = h.z; W.d.fill(65535); W.from.fill(-1); let k0 = field(h.x, h.z), n = 0; if (k0 < 0) return W;
  const Q = [[], [], [], [], [], [], [], []]; W.d[k0] = 0; Q[0].push(k0); let left = 1; const N8 = [[1, 0, 5], [-1, 0, 5], [0, 1, 5], [0, -1, 5], [1, 1, 7], [1, -1, 7], [-1, 1, 7], [-1, -1, 7]];
  for (let d = 0; left > 0 && d < 1500; d++) { const L = Q[d & 7]; if (!L.length) continue; Q[d & 7] = []; for (const k of L) { left--; if (W.d[k] !== d) continue; n++; const i = k % WN, j = floor(k / WN); for (const [a, b, c] of N8) { const x = i + a, z = j + b; if (x < 1 || z < 1 || x >= WN - 1 || z >= WN - 1) continue; const q = z * WN + x, e = d + c; if (e >= W.d[q] || !passable(q) || (c === 7 && (!passable(j * WN + x) || !passable(z * WN + i)))) continue; W.d[q] = e; W.from[q] = k; Q[e & 7].push(q); left++; } } }
  ROOM.area = n * WC * WC; return W;
};
/* metres on foot, or Infinity */
ROOM.walkTo = (x, z) => { const W = ROOM.ways(), k = field(x, z); return k < 0 || W.d[k] === 65535 ? Infinity : W.d[k] / 5 * WC; };
/* the nearest field to a place that one can get to, not further off than r */
const reachNear = (x, z, r = .7) => { const W = ROOM.ways(), n = Math.ceil(r / WC); let best = -1, m = 1e9; for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) { const k = field(x + i * WC, z + j * WC); if (k < 0 || W.d[k] === 65535) continue; const e = hypot(fieldX(k) - x, fieldZ(k) - z); if (e < m && e <= r) { m = e; best = k; } } return best; };
const clearLine = (ax, az, bx, bz) => { const l = hypot(bx - ax, bz - az), n = Math.ceil(l / .1); for (let i = 1; i < n; i++) { const c = cell(ax + (bx - ax) * i / n, az + (bz - az) * i / n); if (c < 0 || ROOM.solid[c] > 90 || !(ROOM.open[c] || ROOM.walk[c])) return false; } return true; };
/* the way there: a few corners, the first where the player stands. Straight if none is known */
ROOM.route = (x, z) => { const W = ROOM.ways(), k = reachNear(x, z, 1.3), h = you.head; if (k < 0) return [{ x: h.x, z: h.z }, { x, z }]; const L = []; for (let q = k, n = 0; q >= 0 && n < 900; q = W.from[q], n++) L.push({ x: fieldX(q), z: fieldZ(q) }); L.push({ x: h.x, z: h.z }); L.reverse(); if (hypot(x - fieldX(k), z - fieldZ(k)) > .15) L.push({ x, z }); const out = [L[0]]; let i = 0; while (i < L.length - 1) { let j = min(L.length - 1, i + 40); while (j > i + 1 && !clearLine(L[i].x, L[i].z, L[j].x, L[j].z)) j--; out.push(L[j]); i = j; } return out; };

/* a place on the floor for something: free all round, to be reached on foot, neither too near nor too far, away from others and, if asked, out of sight. Never null: at worst it is a step ahead */
const taken = ROOM.taken = [];
/* bad: places nobody got to (a closed door, a gate, a map that is wrong there). close: how often that has happened in this hunt. Each time the next place lies nearer, and rather where the player has already walked */
ROOM.bad = []; const closer = (v, a, b) => TALE.close ? min(v, max(.7, a - b * TALE.close)) : v, shut = (x, z) => ROOM.bad.some(q => hypot(q.x - x, q.z - z) < 1.2);
ROOM.spot = (o = {}) => {
  const h = you.head, near = closer(o.near || 1.4, 1.4, .25), far = closer(o.far || 6, 3.4, .6), want = closer(o.want || 2.6, 2, .4), W = ROOM.ways(0), C = [], look = atan2(-you.fwd.x, -you.fwd.z);
  for (let k = 0; k < WN * WN; k++) { if (W.d[k] === 65535) continue; const m = W.d[k] / 5 * WC; if (m > far || m < near) continue; const x = fieldX(k), z = fieldZ(k), e = hypot(x - h.x, z - h.z); if (e < near * .85) continue; let s = random() * .7 - abs(m - want) * .4; let bad = shut(x, z); if (TALE.close && ROOM.walk[cell(x, z)] > 200) s += .8; for (const t of taken) if (hypot(t.x - x, t.z - z) < (o.apart || 1)) bad = true; if (bad) continue; for (const q of ROOM.past) s -= .8 * exp(-((q.x - x) ** 2 + (q.z - z) ** 2) / 1.6); if (o.like) s += o.like(x, z) || 0; C.push([s, x, z, k]); }
  C.sort((a, b) => b[0] - a[0]); const good = []; for (const c of C.slice(0, 90)) { const [, x, z] = c, r = o.room || .25; if (!ROOM.isFree(x, z, r)) continue; if (ROOM.isFree(x, z, r + .2)) c[0] += .4; if (o.hidden || o.shown) { const seen = abs(turnTo(look, atan2(h.x - x, h.z - z))) < 50 * DEG && ROOM.sees(h, _c.set(x, ROOM.floor + .8, z)); c[0] += seen === !!o.shown ? 1 : -1; } good.push(c); if (good.length > 40) break; }
  good.sort((a, b) => b[0] - a[0]); const c = good[floor(random() * min(3, good.length))]; if (c) return new V3(c[1], ROOM.floor, c[2]);
  if (!o.last) return ROOM.spot(Object.assign({}, o, { near: near * .7, far: far + 2, apart: .5, room: .15, last: (o.lax || 0) > 0, lax: (o.lax || 0) + 1 }));
  /* nothing is known yet: ahead, as far as nothing stands there */ let best = null, m = -1; for (const a of [0, .4, -.4, .8, -.8, 1.5, -1.5, PI]) { const y = look + a, dx = -sin(y), dz = -cos(y), q = ROOM.ray(_c.set(h.x, ROOM.floor + .6, h.z).clone(), new V3(dx, 0, dz), 3), t = min(near, (q ? q.t : 3) - .35); if (t > m + .15) { m = t; best = [h.x + dx * t, h.z + dz * t]; } } return new V3(best[0], ROOM.floor, best[1]);
};

/* a bare piece of wall: { p, n, side, w, h }, p at the height asked for. o.at: near there; o.w: how much room it needs.
   The points that the distance camera has collected say where a wall really is, and whether something stands or hangs before it */
const flatPart = (q, n, W, y) => {
  const L = [], side = _b.crossVectors(UP, n).normalize().clone(), hits = [0, 0, 0, 0]; let before = 0, behind = 0, sx = 0, sz = 0;
  for (const s of ROOM.samples) { _a.copy(s.p).sub(q); const u = _a.dot(side), v = s.p.y - y, d = _a.dot(n); if (abs(u) > W * .55 + .05 || abs(v) > .6) continue; if (d > .09 && d < .7) before++; else if (d < -.2 && d > -1.5) behind++; else if (abs(d) <= .09 && s.n.dot(n) > .82) { L.push([s.p.x, s.p.z]); hits[clamp(floor((u / (W * 1.1 + .1) + .5) * 4), 0, 3)]++; sx += s.p.x; sz += s.p.z; } }
  if (L.length < 9 || hits.some(k => k < 1)) return { n: L.length, before, behind }; sx /= L.length; sz /= L.length; let a = 0, b = 0, c = 0; for (const [x, z] of L) { a += (x - sx) ** 2; b += (x - sx) * (z - sz); c += (z - sz) ** 2; } const th = .5 * atan2(2 * b, a - c), t = new V3(cos(th), 0, sin(th)), m = new V3(-t.z, 0, t.x); if (m.dot(n) < 0) m.negate(); return { n: L.length, before, behind, m, x: sx, z: sz };
};
ROOM.wall = (o = {}) => {
  const at = o.at || you.head, W = o.w || 1, y = ROOM.floor + (o.y || 1.35), out = [], front = (q, n) => { const k = reachNear(q.x + n.x * .8, q.z + n.z * .8, .55); return k >= 0; }, rate = d => -abs(d - closer(o.want || 2, 1.8, .3)) + (d < (o.near || .8) ? -3 : 0) + random() * .5, far = closer(o.far || 7, 3.4, .5), no = q => TALE.close && shut(q.x, q.z);
  for (const p of ROOM.planes) if (p.label === 'wall' && p.w > W) { const u0 = _a.copy(at).sub(p.c).dot(p.side), lim = p.w / 2 - W / 2; for (const u of [clamp(u0, -lim, lim), ...[-.8, -.45, 0, .45, .8].map(k => k * lim)]) for (const sg of ROOM.real ? [1, -1] : [1]) {
    /* a scanned wall does not say which of its sides is the room: it is the one with ground before it */ let n = p.n.clone().multiplyScalar(sg), q = p.c.clone().addScaledVector(p.side, u); q.y = y; if (!front(q, n) || (ROOM.real && n.dot(_c.copy(you.head).sub(q)) < 0 && o.behind !== true)) continue;
    if (ROOM.planes.some(r => !r.up && r !== p && r.label !== 'wall' && abs(r.n.dot(n)) > .9 && abs(_c.copy(r.c).sub(p.c).dot(n)) < .25 && abs(_c.copy(r.c).sub(q).dot(p.side)) < r.w / 2 + W / 2 && abs(r.c.y - y) < r.h / 2 + W * .4)) continue;
    if (ROOM.boxes.some(b => b.label !== 'wall' && b.lo[1] < y + .3 && b.hi[1] > (o.low || .7) + ROOM.floor && _c.copy(q).addScaledVector(n, .12) && _c.x > b.lo[0] - W / 2 && _c.x < b.hi[0] + W / 2 && _c.z > b.lo[2] - W / 2 && _c.z < b.hi[2] + W / 2)) continue;
    let extra = 0; if (ROOM.has.map) { const f = flatPart(q, n, W, y); if (f.m) { const e = (f.x - q.x) * f.m.x + (f.z - q.z) * f.m.z; q = q.addScaledVector(f.m, e); n = f.m; extra = .8; } if (f.before > f.n * .35 + 3 || f.behind > f.n + 4) continue; }
    const d = q.distanceTo(at); if (d < far && !no(q)) out.push([rate(d) + extra, { p: q, n, side: new V3().crossVectors(UP, n).normalize(), w: p.w, h: p.h }]); } }
  /* from the points alone */
  const S = ROOM.samples; if (ROOM.real && S.length > 40) for (let i = 0; i < 46; i++) { const s = S[floor(random() * S.length)]; if (abs(s.p.y - y) > .5) continue; const q = s.p.clone(); q.y = y; const d = q.distanceTo(at); if (d > far || d < .5) continue; const f = flatPart(q, s.n, W, y); if (!f.m || f.before > f.n * .3 + 2 || !front(q, f.m) || no(q)) continue; const e = (f.x - q.x) * f.m.x + (f.z - q.z) * f.m.z; q.addScaledVector(f.m, e); out.push([rate(d) + min(1, f.n * .02), { p: q, n: f.m, side: new V3().crossVectors(UP, f.m).normalize(), w: W, h: 2 }]); }
  out.sort((a, b) => b[0] - a[0]); return out.length ? out[0][1] : null;
};
/* tops of tables, shelves, couches that things can stand on: { x, y, z } or null */
ROOM.table = (ok = () => true) => { const L = []; for (const p of ROOM.planes) if (p.up && p.n.y > 0 && /table|desk|shelf|couch|bed|storage/.test(p.label) && p.c.y - ROOM.floor > .2 && p.c.y - ROOM.floor < 1.3) { _a.set(you.head.x - p.c.x, 0, you.head.z - p.c.z).normalize(); L.push(p.c.clone().addScaledVector(_a, clamp(min(p.w, p.h) * .5 - .16, 0, .3))); }
  if (ROOM.has.map) for (let c = 0; c < GN * GN; c++) { const t = ROOM.top[c]; if (t < 35 || t > 115) continue; const x = c % GN, z = floor(c / GN); if (x < 3 || z < 3 || x > GN - 4 || z > GN - 4) continue; let n = 0; for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) if (abs(ROOM.top[(z + j) * GN + x + k] - t) <= 3) n++; if (n > 7) L.push(new V3((x + .5) * CELL - HALF, ROOM.floor + t * .01, (z + .5) * CELL - HALF)); }
  const G = L.filter(p => reachNear(p.x, p.z, .75) >= 0 && ok(p)); return G.length ? pick(G) : null; };
