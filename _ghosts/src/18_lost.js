/* ---------- When the headset loses its place ----------
   In a dark room, before a big moving picture, or when it says that somebody has gone too far, a headset can lose track of where it is. It may ask for a new boundary, and afterwards it counts from another
   point and its anchors are gone. Everything that was put somewhere then lies wrong, and a page can do nothing against it. So the game keeps a map of its own and finds itself again by it: what is seen now is
   laid over the map from before, turned and shifted until the two fit, and the hunt goes on where it stopped. While it is in doubt nothing is drawn on the map, the hunt waits and the rooms get light. Only if
   nothing fits is the map thrown away, and the same hunt begins afresh.
   The same comparison holds the world in place where there are no anchors at all (they go when somebody switches the headset's boundary off). */

/* ---- faces: for every field of the map in which something upright was seen, the mean place of its face and which way it looks. The first looks count most, so it stays where it was */
const F4 = n => new Float32Array(n), NN = GN * GN, FACE = GH.face = { x: F4(NN), z: F4(NN), a: F4(NN), b: F4(NN), n: grid() };
FACE.add = (c, x, z, a, b) => { const F = FACE, n = F.n[c]; if (n && F.a[c] * a + F.b[c] * b < .4) { /* another face in the same field: the one that is seen more often stays */ if (n < 8) F.n[c] = n - 1; return; } /* forty looks, then it is fixed: a map that follows every step cannot hold anybody back */ if (n > 39) return; const k = 1 / (n + 1); F.x[c] += (x - F.x[c]) * k; F.z[c] += (z - F.z[c]) * k; F.a[c] += (a - F.a[c]) * k; F.b[c] += (b - F.b[c]) * k; F.n[c] = n + 1; };

/* ---- the map as it was while all was well, copied every few seconds, a little in each frame. sort: 3 something stands here, 2 right beside it, 1 free floor, 0 not known. big: the same on fields of 20 cm, as points for the search */
const copyOf = () => { const K = { L: {}, x: F4(NN), z: F4(NN), a: F4(NN), b: F4(NN), n: grid(), raw: grid(), sort: grid(), big: new Int8Array(WN * WN), at: -99 }; for (const k of LAYERS) K.L[k] = grid(); return K; };
const KEEP = GH.keep = { now: null, two: null, step: -1, at: -99 };
KEEP.reset = () => { KEEP.two = KEEP.two || [copyOf(), copyOf()]; KEEP.now = null; KEEP.step = -1; KEEP.at = -99; };
KEEP.part = s => {
  const K = KEEP.two[KEEP.now === KEEP.two[0] ? 1 : 0]; if (s === 0) { for (const k of LAYERS) K.L[k].set(ROOM[k]); return; } if (s === 1) { K.x.set(FACE.x); K.z.set(FACE.z); return; } if (s === 2) { K.a.set(FACE.a); K.b.set(FACE.b); K.n.set(FACE.n); return; }
  const third = GN / 3; if (s < 6) { const S = K.L.seen, W = K.L.walk, O = K.L.open; for (let c = (s - 3) * third * GN, e = c + third * GN; c < e; c++) K.raw[c] = W[c] > 200 ? 1 : S[c] > 90 ? 3 : O[c] || W[c] ? 1 : 0; return; }
  if (s < 9) { const R = K.raw, T = K.sort; for (let c = (s - 6) * third * GN, e = c + third * GN; c < e; c++) { const v = R[c]; T[c] = v; if (v === 3 || c < GN + 1 || c > NN - GN - 2) continue; if (R[c - 1] === 3 || R[c + 1] === 3 || R[c - GN] === 3 || R[c + GN] === 3 || R[c - GN - 1] === 3 || R[c - GN + 1] === 3 || R[c + GN - 1] === 3 || R[c + GN + 1] === 3) T[c] = 2; } return; }
  const T = K.sort; for (let j = 0; j < WN; j++) for (let i = 0; i < WN; i++) { const c = j * 2 * GN + i * 2, a = T[c], b = T[c + 1], d = T[c + GN], e = T[c + GN + 1], m = max(a, b, d, e); K.big[j * WN + i] = m === 3 ? 10 : m === 2 ? 6 : m === 1 ? -6 : -1; }
  K.at = GH.now; KEEP.now = K; KEEP.at = GH.now;
};
KEEP.go = () => { if (KEEP.step >= 0) { KEEP.part(KEEP.step); KEEP.step = KEEP.step >= 9 ? -1 : KEEP.step + 1; } else if (GH.now - KEEP.at > (KEEP.now ? (LOST.good ? 5 : 25) : 1) && GH.now - FEET.ok < .6) { /* only while what is seen lies where it should: a map that has just slipped must not become the one to go by */ KEEP.at = GH.now; KEEP.step = 0; } };
KEEP.all = () => { for (let s = 0; s < 10; s++) KEEP.part(s); KEEP.step = -1; };
/* whatever was drawn on the map since then is forgotten */
KEEP.back = () => { const K = KEEP.now; if (!K) return; for (const k of LAYERS) ROOM[k].set(K.L[k]); FACE.x.set(K.x); FACE.z.set(K.z); FACE.a.set(K.a); FACE.b.set(K.b); FACE.n.set(K.n); for (let c = 0; c < NN; c++) settle(c); ROOM.dirty = true; ROOM.samples = []; way.at = -9; };

/* ---- what is seen just now: one point for each field, the mean of all looks at it */
const SCAN = () => { const S = { x: F4(900), z: F4(900), a: F4(900), b: F4(900), w: new Uint8Array(900), n: 0, looks: 0, at: new Uint16Array(NN), dirs: new Set() }; S.clear = () => { S.n = S.looks = 0; S.at.fill(0); S.dirs.clear(); return S; };
  S.add = (x, z, a, b) => { const c = cell(x, z); if (c < 0) return; let i = S.at[c]; if (!i) { if (S.n >= 900) return; i = S.at[c] = ++S.n; S.w[i - 1] = 0; } i--; const w = S.w[i]; if (w && S.a[i] * a + S.b[i] * b < .3) return; const k = 1 / (min(w, 40) + 1); S.x[i] += (x - S.x[i]) * k; S.z[i] += (z - S.z[i]) * k; S.a[i] += (a - S.a[i]) * k; S.b[i] += (b - S.b[i]) * k; S.w[i] = min(w + 1, 200); }; return S; };

/* ---- a turn and a shift on the floor, the same way round as LOCK's: x' = c x + s z + X, z' = -s x + c z + Z */
const STAY = { yaw: 0, x: 0, z: 0 }, about = (yaw, hx, hz, X, Z) => { const c = cos(yaw), s = sin(yaw); return { yaw, x: X - (c * hx + s * hz), z: Z - (-s * hx + c * hz) }; }, moved = (M, x, z) => { const c = cos(M.yaw), s = sin(M.yaw); return [c * x + s * z + M.x, -s * x + c * z + M.z]; };
/* how well do the points lie on the map when they are moved so? on: they lie on a face that looks the same way. off: they hang over free floor. near: something is there, but it looks another way */
const rate = (S, M, K) => {
  const c = cos(M.yaw), s = sin(M.yaw); let on = 0, off = 0, near = 0; for (let i = 0; i < S.n; i++) { const x = c * S.x[i] + s * S.z[i] + M.x, z = -s * S.x[i] + c * S.z[i] + M.z, k = cell(x, z); if (k < GN + 1 || k > NN - GN - 2) continue; const v = K.sort[k]; if (v === 0) continue; if (v === 1) { off++; continue; }
    const na = c * S.a[i] + s * S.b[i], nb = -s * S.a[i] + c * S.b[i]; let hit = false; for (let j = -1; j <= 1 && !hit; j++) for (let q = k + j * GN - 1, e = q + 3; q < e; q++) { if (K.n[q] < 3) continue; const a = K.a[q], b = K.b[q], l = hypot(a, b) || 1; if (a * na + b * nb > .6 * l && abs((x - K.x[q]) * a + (z - K.z[q]) * b) < .08 * l) { hit = true; break; } } if (hit) on++; else near++; }
  const known_ = on + off + near; return { on, off, near, known: known_, fit: on / max(1, on + off + near * .6), score: (on - .8 * off - .25 * near) / max(1, S.n), part: on / max(1, S.n) };
};
/* moved a little until every point lies as close as it can to the face it belongs to. hx, hz: where the head is */
const polish = (S, M, K, hx, hz, turns = 8, wide = 2) => {
  let { yaw, x: tx, z: tz } = M, n = 0; for (let it = 0; it < turns; it++) {
    const c = cos(yaw), s = sin(yaw), px = c * hx + s * hz + tx, pz = -s * hx + c * hz + tz, R = it < 3 ? wide : 1; let A = 0, B = 0, C = 0, D = 0, E = 0, F = 0, g0 = 0, g1 = 0, g2 = 0; n = 0;
    for (let i = 0; i < S.n; i++) { const x = c * S.x[i] + s * S.z[i] + tx, z = -s * S.x[i] + c * S.z[i] + tz, k = cell(x, z); if (k < 4 * GN || k > NN - 4 * GN) continue; const na = c * S.a[i] + s * S.b[i], nb = -s * S.a[i] + c * S.b[i]; let best = 9, q0 = -1; for (let j = -R; j <= R; j++) for (let q = k + j * GN - R, e = q + 2 * R; q <= e; q++) { if (K.n[q] < 3 || K.a[q] * na + K.b[q] * nb < .6) continue; const d = (x - K.x[q]) ** 2 + (z - K.z[q]) ** 2; if (d < best) { best = d; q0 = q; } } if (q0 < 0) continue;
      const l = hypot(K.a[q0], K.b[q0]), a = K.a[q0] / l, b = K.b[q0] / l, r = (x - K.x[q0]) * a + (z - K.z[q0]) * b, w = 1 / (1 + (r / .06) ** 2), j0 = a * (z - pz) - b * (x - px); n++; A += w * j0 * j0; B += w * j0 * a; C += w * j0 * b; D += w * a * a; E += w * a * b; F += w * b * b; g0 -= w * j0 * r; g1 -= w * a * r; g2 -= w * b * r; }
    if (n < 12) break; const e = .02 * n + .2; A += e; D += e; F += e; /* three unknowns: the turn and the two shifts */ const d = A * (D * F - E * E) - B * (B * F - E * C) + C * (B * E - D * C); if (abs(d) < 1e-9) break;
    const u = (g0 * (D * F - E * E) - B * (g1 * F - E * g2) + C * (g1 * E - D * g2)) / d, v = (A * (g1 * F - E * g2) - g0 * (B * F - E * C) + C * (B * g2 - g1 * C)) / d, w_ = (A * (D * g2 - g1 * E) - B * (B * g2 - g1 * C) + g0 * (B * E - D * C)) / d;
    const m = about(yaw + clamp(u, -.15, .15), hx, hz, px + clamp(v, -.25, .25), pz + clamp(w_, -.25, .25)); yaw = m.yaw; tx = m.x; tz = m.z; if (it > 2 && abs(u) < .0004 && hypot(v, w_) < .0006) break;
  } return { yaw, x: tx, z: tz, n };
};
/* every way to stand within so many metres of (X, Z), turned any way round. Roughly on fields of 20 cm first, the best of them more and more closely. A little in each frame */
const seek = function* (S, K, hx, hz, X, Z, reach) {
  const B = K.big, st = max(1, floor(S.n / 100)), P = []; for (let i = 0; i < S.n; i += st) P.push(S.x[i] - hx, S.z[i] - hz); const n = P.length / 2, u = new Int32Array(n), v = new Int32Array(n), R = Math.ceil(reach / WC), cx = floor((X + HALF) / WC), cz = floor((Z + HALF) / WC); let top = [], low = -1e9;
  for (let y = 0; y < 72; y++) { const yaw = y * TAU / 72, c = cos(yaw), s = sin(yaw); for (let q = 0; q < n; q++) { u[q] = round((c * P[q * 2] + s * P[q * 2 + 1]) / WC); v[q] = round((-s * P[q * 2] + c * P[q * 2 + 1]) / WC); }
    for (let j = -R; j <= R; j += 2) for (let i = -R; i <= R; i += 2) { const a = cx + i, b = cz + j; if (a < 1 || b < 1 || a >= WN - 1 || b >= WN - 1 || /* nobody stands in a wall */ B[b * WN + a] > 8) continue; let t = 0; for (let q = 0; q < n; q++) { const e = a + u[q], f = b + v[q]; if (e >= 0 && f >= 0 && e < WN && f < WN) t += B[f * WN + e]; } if (t > low) { top.push([t, yaw, (a + .5) * WC - HALF, (b + .5) * WC - HALF]); if (top.length > 160) { top.sort((p, q) => q[0] - p[0]); top.length = 80; low = top[79][0]; } } }
    if (y % 3 === 2) yield; }
  top.sort((p, q) => q[0] - p[0]); const few = []; for (const t of top) { if (few.every(q => hypot(q[2] - t[2], q[3] - t[3]) > .3 || abs(turnTo(q[1], t[1])) > .12)) few.push(t); if (few.length >= 36) break; }
  const quick = (M, lim = 220) => { const c = cos(M.yaw), s = sin(M.yaw), d = max(1, floor(S.n / lim)); let t = 0; for (let i = 0; i < S.n; i += d) { const k = cell(c * S.x[i] + s * S.z[i] + M.x, -s * S.x[i] + c * S.z[i] + M.z); if (k < 0) continue; const w = K.sort[k]; t += w === 3 ? 1 : w === 2 ? .7 : w === 1 ? -.8 : -.1; } return t; };
  const fine = []; let k = 0; for (const [, yaw, a, b] of few) { let best = null, m = -1e9; for (const dy of [-.05, 0, .05]) for (const dx of [-.2, -.07, .07, .2]) for (const dz of [-.2, -.07, .07, .2]) { const M = about(yaw + dy, hx, hz, a + dx, b + dz), t = quick(M); if (t > m) { m = t; best = M; } } fine.push([m, best]); if (++k % 4 === 0) yield; }
  fine.sort((p, q) => q[0] - p[0]); const end = []; for (const [, M] of fine.slice(0, 12)) { const q = polish(S, M, K, hx, hz, 12), r = rate(S, q, K), [x, z] = moved(q, hx, hz); if (end.every(e => hypot(e.at[0] - x, e.at[1] - z) > .25 || abs(turnTo(e.M.yaw, q.yaw)) > .1)) end.push({ M: q, r, at: [x, z] }); yield; } end.sort((p, q) => q.r.score - p.r.score); return end;
};

/* ---- what happens when. why: what gave it away. ok: how long it has been seeing again */
const LOST = GH.lost = { on: false, why: '', t: 0, ok: 0, blind: 0, tells: 0, flag: '', sour: 0, n: 0, stage: 0, last: null, from: null, S: null, live: null, job: null, base: new V3(), fit: undefined, off: 0, held: 0, fails: 0, again: 0, list: [], said: {} };
LOST.reset = () => { const L = LOST; L.S = L.S || SCAN(); L.live = L.live || SCAN(); L.S.clear(); L.live.clear(); L.on = false; L.flag = ''; L.why = ''; L.last = L.from = L.job = null; L.t = L.ok = L.blind = L.tells = L.sour = L.n = L.fails = L.held = L.off = L.far = L.near = 0; L.odd = []; L.first = null; L.usual = .85; L.tests = 0; L.good = true; L.fit = undefined; L.list = []; SEE.hold = LOCK.hold = false; KEEP.reset(); FACE.n.fill(0); };
/* the floor has another height or the map begins afresh: what was kept is of no use any more */
LOST.forget = () => { KEEP.reset(); FACE.n.fill(0); if (LOST.live) LOST.live.clear(); LOST.sour = 0; LOST.last = null; };
const cannotSee = pose => !pose || (pose.emulatedPosition && LOST.tells > 60);
/* called in every frame in the player's own house, before anything is counted from the headset's numbers */
LOST.sense = (dt, raw, pose) => {
  const L = LOST; if (pose && !pose.emulatedPosition) L.tells++; if (pose) { L.base.copy(pose.transform.position); /* how far from the headset's own centre: it is said to have a leash of about 20 metres */ const d = hypot(L.base.x, L.base.z); if (L.first === null) L.first = d; if (!L.on) L.near = d; L.far = max(L.far, d); } if (cannotSee(pose)) { L.blind += dt; if (!L.on && L.blind > .3) L.begin('it could not see'); return; } if (!L.on) L.blind = 0;
  if (!L.on && raw > 1.5 && GH.heads > 90) L.begin('the picture stood still for ' + raw.toFixed(1) + ' s');
};
/* only the height has jumped, faster than anybody rises or falls: the headset has put its floor elsewhere. The game goes along in the same moment. (Anchors that hold do that by themselves) */
LOST.level = pose => {
  const L = LOST, l = L.last; if (!pose || L.on || LOCK.alive || cannotSee(pose) || !l || GH.frameN - l.f > 3 || !ROOM.floorKnown) return; const p = pose.transform.position, g = LOCK.game(p.x, p.y, p.z, _d), dy = g.y - l.y, k = 4 * (GH.raw || 0) * max(1, GH.speed || 1);
  if (abs(dy) < max(.12, k) || hypot(g.x - l.x, g.z - l.z) > max(.2, k)) return; LOCK.p.y -= dy; you.y = LOCK.p.y; /* a stake that was being driven in at this moment stands at the wrong height */ LOCK.coming = null; LOCK.busy = false; FEET.jump = GH.now; GH.diaryNote && GH.diaryNote('the headset counts heights anew, ' + round(dy * 100) + ' cm');
};
/* and after the head has got its place in the game: has the ground jumped away under it? */
LOST.after = pose => {
  const L = LOST, h = you.head; if (L.on || cannotSee(pose) || !ROOM.floorKnown) return; const y = atan2(-you.fwd.x, -you.fwd.z), l = L.last; if (l && GH.frameN - l.f < 4) { const d = hypot(h.x - l.x, h.z - l.z), a = abs(turnTo(l.yaw, y)); if (d > max(.35, 4 * (GH.raw || 0)) || abs(h.y - l.y) > .5) { L.begin('its place jumped by ' + round(max(d, abs(h.y - l.y)) * 100) + ' cm'); return; } if (a > max(.7, 8 * (GH.raw || 0)) && abs(you.fwd.y) < .8) { L.begin('it turned by ' + round(a / DEG) + ' degrees at once'); return; } }
  if (L.flag) { L.begin(L.flag); return; } L.last = { x: h.x, y: h.y, z: h.z, yaw: y, f: GH.frameN, t: GH.now };
};
LOST.begin = why => {
  const L = LOST; L.flag = ''; if (L.on || !GH.playing || !GH.live || !ROOM.floorKnown) return; L.on = true; L.why = why; L.t = L.ok = L.stage = L.tries = 0; L.job = L.wait = null; L.best = ''; L.said = {}; L.n++; L.from = L.last || { x: you.head.x, y: you.head.y, z: you.head.z, yaw: atan2(-you.fwd.x, -you.fwd.z), t: GH.now - 1 }; /* a stake that is just being driven in stands for the wrong place */ LOCK.coming = null; LOCK.busy = false; L.S.clear(); L.card = TOOL.card.next !== null ? TOOL.card.next : TOOL.card.text; L.was = TALE.pause; TALE.pause = 'lost'; SEE.hold = LOCK.hold = true; SEE.asks = false; L.sour = 0; if (TALE.sure) { if (KEEP.now) KEEP.back(); else KEEP.all(); } GH.diaryNote && GH.diaryNote('LOST: ' + why); GH.soon(['m1', 'm3', 'm2', 'm4']);
};
const over_ = how => { const L = LOST; L.on = false; L.job = null; SEE.hold = LOCK.hold = false; SEE.asks = false; L.last = null; L.blind = 0; L.live.clear(); L.flag = ''; FEET.b.fill(0); FEET.w.fill(0); FEET.jump = GH.now; const s = `${round(ST.all.t)} s, ${L.why} (${L.near.toFixed(1)} m from the headset's own centre): ${how}, after ${L.t.toFixed(1)} s`; L.list.push(s); if (L.list.length > 12) L.list.shift(); GH.diaryNote && GH.diaryNote('FOUND: ' + how); };
/* counted from a new point, the floor can lie at another height as well: it has to be in view once before the hunt goes on */
LOST.accept = (M, how, pull) => { const L = LOST; if (pull && SEE.level === undefined && L.ok < 12) { L.wait = [M, how, pull]; TOOL.say('Now look at the floor.'); return; } L.found(M, how, pull); };
/* found: the game's world is laid where it belongs, and the hunt goes on */
LOST.found = (M, how, pull) => {
  const L = LOST, [x, z] = moved(M, you.head.x, you.head.z), d = hypot(x - you.head.x, z - you.head.z), y = SEE.level; LOCK.turn(M); if (pull) { LOCK.pull(); /* the floor may be counted from another height now */ if (y !== undefined && abs(ROOM.floor - y) > .03 && abs(ROOM.floor - y) < 4) LOCK.p.y += ROOM.floor - y; } you.x = LOCK.p.x; you.y = LOCK.p.y; you.z = LOCK.p.z; you.yaw = LOCK.yaw; TALE.pause = L.was === 'lost' ? null : L.was; TOOL.say(L.card); if (L.said.look || L.said.dark) GH.say('m2'); over_(`${how}${pull ? `, moved ${round(d * 100)} cm and ${round(abs(turnTo(0, M.yaw)) / DEG)} degrees` : ''}`); L.calm = GH.now + (pull ? 3 : 20);
};
/* nothing fits: a new map, and the same hunt once more */
LOST.anew = why => {
  const L = LOST, h = L.base; LOCK.pull(); LOCK.walls.clear(); LOCK.yaw = 0; LOCK.p.set(-h.x, h.y > .7 && h.y < 2.2 ? 0 : 1.35 - h.y, -h.z); LOCK.next = GH.now + 1; you.x = LOCK.p.x; you.y = LOCK.p.y; you.z = LOCK.p.z; you.yaw = 0; for (const k of ['solid', 'known', ...LAYERS]) ROOM[k].fill(0); known.clear(); ROOM.planes = []; ROOM.boxes = []; ROOM.path = []; ROOM.samples = []; ROOM.past = []; ROOM.stamp(); ROOM.floor = 0; ROOM.floorKnown = false; ROOM.wait = 0; ROOM.asked = true; GH.floorSp = null; way.at = -9; over_(why); L.forget(); SEE.need = 4; SEE.clean(); TALE.pause = null; L.fresh = true; L.again++; GH.anew();
};
/* once a frame, while it is lost and while it is not */
LOST.step = (dt, pose) => {
  const L = LOST, h = you.head; if (!GH.live || !GH.playing) return; if (!L.on) { if (TALE.sure && ROOM.has.map && !TALE.pause) { KEEP.go(); if (L.live.looks >= 5) L.check(); } return; }
  L.t += dt; TALE.pause = 'lost'; if (cannotSee(pose) || GH.asleep) { L.ok = 0; L.stage = 0; L.job = L.wait = null; if (!GH.asleep && L.blind > 1.2 && !L.said.dark) { L.said.dark = true; TOOL.say('I can\'t see. Switch a real lamp on.'); GH.say('m1'); } if (L.blind > 5 && !GH.asleep && GH.now > (L.ask || 0)) { L.ask = GH.now + 5; GH.newSpace && GH.newSpace(); } return; }
  L.ok += dt; if (L.ok < .35) return; if (L.stage === 0) { /* it sees again */ L.stage = 1; L.S.clear(); SEE.ask(4); return; } if (L.wait) { if (SEE.level !== undefined || L.ok > 12) L.found(...L.wait); return; }
  if (!ROOM.has.map || !TALE.sure) { /* there is no map to go by yet */ if (L.ok < 1.2) return; const d = hypot(h.x - L.from.x, h.z - L.from.z), a = LOCK.guess(L.from.t - .3); if (a || d < 1.5) L.found(a || STAY, a ? 'by its anchors' : 'it had not moved', false); else L.anew('a new start, there was no map yet'); return; }
  const S = L.S, K = KEEP.now; if (L.stage === 1) {
    if ((S.looks < 5 || S.n < 90) && L.ok < 2.2) return; /* first the easy answers: nothing has changed, the anchors are still there, or only the counting began anew */
    const C = [['nothing had changed', STAY, false]], a = LOCK.guess(L.from.t - .3); if (a) C.push(['by its anchors', a, false]); C.push(['by the map', about(0, h.x, h.z, L.from.x, L.from.z), true], ['by the map', about(turnTo(atan2(-you.fwd.x, -you.fwd.z), L.from.yaw), h.x, h.z, L.from.x, L.from.z), true]); let best = null; for (const [how, M, pull] of C) { const q = pull ? polish(S, M, K, h.x, h.z, 10) : M, r = rate(S, q, K); if (!best || r.score > best.r.score + .03) best = { how, M: q, r, pull }; }
    /* anchors that agree with where everything stands need less proof */ const r0 = rate(S, STAY, K), near_ = a && hypot(a.x, a.z) < .15 && abs(a.yaw) < .04 && (r0.known < 60 || r0.fit > L.usual * .66); if (near_ || (best.r.fit > L.usual * .88 && best.r.on > 45)) { L.accept(near_ ? STAY : best.M, near_ ? 'by its anchors' : `${best.how}, fits to ${round(best.r.fit * 100)} %`, !near_ && best.pull); return; }
    L.stage = 2; L.said.look = true; TOOL.say('Look slowly all around.'); GH.say('m3'); return;
  }
  /* then every way it could be. The more of the room has been looked at, the surer the answer */
  S.dirs.add(floor((atan2(you.fwd.x, you.fwd.z) / TAU + .5) * 8) % 8); if (S.looks !== L.seen) { /* with every look: is it perhaps still where it was? */ L.seen = S.looks; const r = rate(S, STAY, K); if (r.on > 60 && r.fit > L.usual * .88) { L.found(STAY, `nothing had changed, fits to ${round(r.fit * 100)} %`, false); return; } } if (!L.job) { const enough = S.n > 130 && (S.dirs.size > 3 + L.tries * 2 || L.ok > 5 + L.tries * 4); if (enough) { L.tries++; L.hx = h.x; L.hz = h.z; L.job = seek(S, K, h.x, h.z, L.from.x, L.from.z, 5.5); } else if (L.ok > 16) L.anew('a new map, too little could be seen'); return; }
  const t0 = performance.now(); let r; do { r = L.job.next(); } while (!r.done && performance.now() - t0 < 2.5); if (!r.done) return; L.job = null; const [a, b] = r.value, clear = a && (!b || (a.r.score - b.r.score > .075 * L.usual && /* two answers that fit nearly as well: it has to look further round */ (a.r.fit - b.r.fit > .05 || L.tries > 2))); if (a) L.best = `${round(a.r.fit * 100)} %, ${a.r.on} of ${S.n}${b ? ', the next ' + round(b.r.fit * 100) + ' %' : ''}`; const same = a && hypot(a.at[0] - h.x, a.at[1] - h.z) < .3 && abs(turnTo(0, a.M.yaw)) < .1; if (a && clear && a.r.fit > L.usual * (same ? .55 : .77) && a.r.on > 60 && a.r.part > .3) { L.accept(a.M, `by the map, fits to ${L.best}`, true); return; } if (L.tries >= 3 || L.ok > 16) L.anew('a new map, nothing fitted (' + (L.best || '-') + ')');
};
/* while all is well: does what is seen still lie on the map? And where no anchor holds the world, the walls do */
LOST.check = () => {
  const L = LOST, S = L.live, K = KEEP.now, h = you.head; if (!K || S.n < 50) { S.clear(); L.good = true; return; } const t = GH.now - (L.checked || GH.now); L.checked = GH.now; const r = rate(S, STAY, K); /* how well it fits in this house when all is well: real walls are measured less exactly than simulated ones. The mean of the first looks, then it follows slowly */ if (r.known > 45) { if (L.tests < 8) L.usual = (L.usual * L.tests + r.fit) / ++L.tests; else if (r.fit > L.usual * .55) L.usual += (r.fit - L.usual) * (LOCK.alive > 1 || r.fit > L.usual * .8 ? .04 : .008); L.usual = clamp(L.usual, .5, .97); } L.good = r.known < 45 || r.fit > L.usual * .8; if (r.known > 45) { L.fit = L.fit === undefined ? r.fit : L.fit * .8 + r.fit * .2; L.sour = r.fit < L.usual * .46 ? L.sour + min(t, 1) : max(0, L.sour - 2 * min(t, 1)); if (L.sour > (LOCK.alive ? 7 : 2.4) && GH.now > (L.calm || 0)) { S.clear(); L.begin('what it saw did not fit the map any more'); return; } }
  if (r.known > 45) { const M = polish(S, STAY, K, h.x, h.z, 7, 3), q = rate(S, M, K), [x, z] = moved(M, h.x, h.z), d = hypot(x - h.x, z - h.z), all = d + abs(M.yaw) * 2; if (all > .08) L.good = false; if (M.n > 50 && q.on > 45 && q.fit > L.usual * .77 && d < .7 && abs(M.yaw) < .25) {
    const put = k => { if (all > .1) KEEP.back(); LOCK.turn(about(M.yaw * k, h.x, h.z, h.x + (x - h.x) * k, h.z + (z - h.z) * k)); L.held += d * k; L.last = null; }; L.off = L.off * .9 + d * .1;
    /* no anchor holds: a part of the way each time, so that nothing twitches. Anchors that hold, but in the wrong place: the walls are right */
    if (!LOCK.alive) { put(all > .08 ? .9 : .6); LOCK.how = 'its own map'; } else { /* three looks in a row that say the same */ const W = L.odd = L.odd || [], e = [x - h.x, z - h.z, M.yaw * 2]; W.push(e); if (W.length > 3) W.shift(); const m = [0, 1, 2].map(i => W.reduce((s, q) => s + q[i], 0) / W.length), big = hypot(...m); if (W.length > 2 && big > .06 && W.every(q => hypot(q[0] - m[0], q[1] - m[1], q[2] - m[2]) < big * .45)) { W.length = 0; put(1); LOCK.seat(); GH.diaryNote && GH.diaryNote('the walls put it right by ' + round(d * 100) + ' cm, ' + (abs(M.yaw) / DEG).toFixed(1) + ' degrees'); } }
  } else if (L.odd) L.odd.length = 0; } S.clear();
};
