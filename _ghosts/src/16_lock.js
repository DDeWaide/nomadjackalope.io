/* ---------- Holding on to the real house ----------
   While somebody walks from room to room, a headset keeps correcting its idea of where it is, and with it moves the point that every place is counted from. What had been put
   on the floor then slides along. So stakes are driven into the real house every few steps (anchors: the headset keeps track of them for us), and in every frame the game's
   own world is laid over them again. "Base" is what the headset counts in, "game" is where things were put. The stakes near the player count most.
   A headset without anchors gets the walls of its room scan as stakes, and at last its own map (18_lost.js).
   From the wide space a Quest is reported to refuse anchors ("Anchor creation failed"). So the place of a stake is told from another space: the local one, or the head itself. Whichever is taken is kept. */
const LOCK = GH.lock = { L: [], yaw: 0, p: new V3(), busy: false, next: 0, bad: 0, most: 0, sum: 0, jumps: 0, how: 'none', set: false, walls: new Map(), hold: false, alive: 0, now: [], from: [], way: 0 };
const yawOf = q => atan2(2 * (q.w * q.y - q.x * q.z), 1 - 2 * (q.y * q.y + q.z * q.z));
LOCK.spaces = async (s, wide) => { const L = wide ? [] : [['', null]]; for (const k of ['local', 'viewer']) try { const q = await s.requestReferenceSpace(k); L.push([k, q]); } catch (e) { } if (wide) L.push(['', null]); if (GH.xr === s) { LOCK.from = L; LOCK.way = 0; } };
/* the headset says itself by how much it counts from another point now: the game's world stays where it was. T: where the new point lies, seen from the old one */
LOCK.shift = T => { const q = T.position; LOCK.p.copy(LOCK.game(q.x, q.y, q.z)); LOCK.yaw += yawOf(T.orientation); };
/* a place from base to game, and a turn */
LOCK.game = (x, y, z, o = new V3()) => { const c = cos(LOCK.yaw), s = sin(LOCK.yaw); return o.set(c * x + s * z + LOCK.p.x, y + LOCK.p.y, -s * x + c * z + LOCK.p.z); };
LOCK.reset = () => { for (const s of LOCK.L) try { s.a && s.a.delete && s.a.delete(); } catch (e) { } LOCK.L = []; LOCK.walls.clear(); LOCK.yaw = 0; LOCK.p.set(0, 0, 0); LOCK.busy = false; LOCK.coming = null; LOCK.next = 0; LOCK.bad = 0; LOCK.why = ''; LOCK.most = LOCK.sum = LOCK.jumps = 0; LOCK.how = 'none'; LOCK.set = false; LOCK.hold = false; LOCK.alive = 0; LOCK.now = []; LOCK.from = []; LOCK.way = 0; };
/* all stakes out: they belong to a house that is counted differently now */
LOCK.pull = () => { for (const s of LOCK.L) try { s.a && s.a.delete && s.a.delete(); } catch (e) { } LOCK.L = []; LOCK.now = []; LOCK.alive = 0; LOCK.coming = null; LOCK.busy = false; LOCK.bad = min(LOCK.bad, 2); LOCK.next = GH.now + 1; };
/* the game's world turned and shifted on the floor, and where the stakes that can still be seen would put it */
LOCK.turn = M => { const c = cos(M.yaw), s = sin(M.yaw), x = LOCK.p.x, z = LOCK.p.z; LOCK.p.x = c * x + s * z + M.x; LOCK.p.z = -s * x + c * z + M.z; LOCK.yaw += M.yaw; };
/* the stakes stay, but they stand for the places where they are seen from now on */
LOCK.seat = () => { for (const s of LOCK.now) { const g = LOCK.game(s.bx, s.by, s.bz); s.x = g.x; s.y = g.y; s.z = g.z; s.yaw = s.byaw + LOCK.yaw; } LOCK.L = LOCK.L.filter(s => LOCK.now.includes(s)); };
LOCK.guess = before => { /* only stakes from before the trouble can tell */ const old = LOCK.now.filter(s => s.born < before), M = old.length ? solve(old) : null; if (!M) return null; const yaw = turnTo(LOCK.yaw, M.yaw), c = cos(yaw), s = sin(yaw); return { yaw, x: M.x - (c * LOCK.p.x + s * LOCK.p.z), z: M.z - (-s * LOCK.p.x + c * LOCK.p.z) }; };
/* everything goes up or down together: once, when the floor has been found */
LOCK.lift = d => { LOCK.p.y += d; for (const s of [...LOCK.L, ...LOCK.walls.values(), ...(LOCK.coming ? [LOCK.coming] : [])]) s.y += d; };

/* where the base has to lie so that every stake is where it was driven in: the best turn and shift for all of them together */
const solve = L => {
  let W = 0, bx = 0, by = 0, bz = 0, gx = 0, gy = 0, gz = 0, C = 0, S = 0;
  for (const s of L) { W += s.w; bx += s.w * s.bx; by += s.w * s.by; bz += s.w * s.bz; gx += s.w * s.x; gy += s.w * s.y; gz += s.w * s.z; }
  if (!(W > 0)) return null; bx /= W; by /= W; bz /= W; gx /= W; gy /= W; gz /= W;
  for (const s of L) { const a = s.bx - bx, b = s.bz - bz, c = s.x - gx, d = s.z - gz, t = s.yaw - s.byaw; C += s.w * (c * a + d * b + .8 * cos(t)); S += s.w * (c * b - d * a + .8 * sin(t)); }
  const yaw = atan2(S, C), c = cos(yaw), s = sin(yaw); return { yaw, x: gx - (c * bx + s * bz), y: gy - by, z: gz - (-s * bx + c * bz) };
};
const missBy = (s, M) => { const c = cos(M.yaw), n = sin(M.yaw); return hypot(c * s.bx + n * s.bz + M.x - s.x, -n * s.bx + c * s.bz + M.z - s.z); };
LOCK.step = (dt, xf, space, pose) => { LOCK.find(dt, xf, space, pose); you.x = LOCK.p.x; you.y = LOCK.p.y; you.z = LOCK.p.z; you.yaw = LOCK.yaw; };
LOCK.find = (dt, xf, space, pose) => {
  const h = pose.transform.position;
  if (!LOCK.set) { /* the first look: the floor is near nought, or somewhere under the head */ LOCK.set = true; LOCK.p.y = h.y > .7 && h.y < 2.2 ? 0 : 1.35 - h.y; }
  const near = (s, p, yaw) => { s.bx = p.x; s.by = p.y; s.bz = p.z; s.byaw = yaw; const d = (p.x - h.x) ** 2 + (p.z - h.z) ** 2; s.d = sqrt(d); s.w = 1 / (d + .5) ** 2; };
  /* while the headset does not know where it is, nothing is moved */ if (pose.emulatedPosition) { LOCK.alive = 0; LOCK.now = []; return; }
  let L = []; for (const s of LOCK.L) { let q = null; try { q = xf.getPose(s.a.anchorSpace, space); } catch (e) { s.dead = true; } if (!q) continue; near(s, q.transform.position, yawOf(q.transform.orientation)); L.push(s); }
  LOCK.L = LOCK.L.filter(s => !s.dead);
  if (!L.length && (LOCK.bad > 3 || !GH.canStake)) L = wallStakes(xf, space, near);
  LOCK.now = L; LOCK.alive = L.length; if (LOCK.hold) return;
  if (L.length) {
    let M = solve(L); if (M && L.length > 2) { const good = L.filter(s => missBy(s, M) < .15); if (good.length > 1 && good.length < L.length) M = solve(good) || M; }
    if (M) { /* by how much the world has to be moved under the player's feet */ const c = cos(M.yaw), s = sin(M.yaw); LOCK.game(h.x, h.y, h.z, _a); const m = hypot(c * h.x + s * h.z + M.x - _a.x, h.y + M.y - _a.y, -s * h.x + c * h.z + M.z - _a.z); if (m > .0004 || abs(turnTo(LOCK.yaw, M.yaw)) > .0002) { LOCK.yaw = M.yaw; LOCK.p.set(M.x, M.y, M.z); LOCK.sum += m; if (m > .03) { LOCK.jumps++; GH.diaryNote && GH.diaryNote('moved back ' + round(m * 100) + ' cm'); } LOCK.most = max(LOCK.most, m); } }
  }
  /* anchors are handed out, but none of them has a place (the headset's room features may be off): the walls have to do, and it is asked again later */ if (!L.length && LOCK.L.length > 4) { LOCK.pull(); LOCK.next = GH.now + 25; LOCK.why = 'anchors without a place'; }
  /* a new stake where there is none yet */
  if (GH.canStake && !LOCK.busy && LOCK.bad < 9 && GH.now > LOCK.next && xf.createAnchor && GH.heads > 20) { const d = L.reduce((m, s) => min(m, s.d), 1e9); if (d > (LOCK.L.length < 4 ? 1.3 : 2.2)) drive(xf, space, h); }
};
const drive = (xf, space, h) => {
  const y = h.y - 1.1, g = LOCK.game(h.x, y, h.z), s = { x: g.x, y: g.y, z: g.z, yaw: LOCK.yaw, a: null, w: 0, d: 0, born: GH.now }, me = GH.xr, [name, from] = LOCK.from[LOCK.way % max(1, LOCK.from.length)] || ['', null]; LOCK.busy = true; LOCK.coming = s; LOCK.next = GH.now + .5; let p; try { let at = { x: h.x, y, z: h.z }, o; if (from) { const q = xf.getPose(space, from); if (!q) throw new Error('no way to the ' + name + ' space'); _c.set(h.x, y, h.z).applyMatrix4(_m.fromArray(q.transform.matrix)); at = { x: _c.x, y: _c.y, z: _c.z }; o = q.transform.orientation; } p = xf.createAnchor(o ? new XRRigidTransform(at, o) : new XRRigidTransform(at), from || space); } catch (e) { p = Promise.reject(e); }
  p.then(a => { if (GH.xr !== me || LOCK.coming !== s) { try { a.delete(); } catch (e) { } return; } LOCK.busy = false; LOCK.coming = null; s.a = a; LOCK.L.push(s); LOCK.how = 'anchors' + (name && ' by the ' + name + ' space'); LOCK.bad = 0; if (LOCK.L.length > 40) { const f = LOCK.L.reduce((m, q) => q.d > m.d ? q : m); try { f.a.delete(); } catch (e) { } LOCK.L.splice(LOCK.L.indexOf(f), 1); } }, e => { if (LOCK.coming !== s) return; LOCK.busy = false; LOCK.coming = null; LOCK.bad++; LOCK.way++; LOCK.why = (name || 'main') + ' space: ' + String(e && e.message || e).slice(0, 80); LOCK.next = GH.now + (LOCK.bad < LOCK.from.length ? .3 : min(20, .5 * 2 ** (LOCK.bad - LOCK.from.length))); });
};
/* the walls of the room scan. One that was measured anew is taken as it is now */
const wallStakes = (xf, space, near) => { const out = []; let set = null; try { set = xf.detectedPlanes; } catch (e) { } if (!set) return out; for (const p of set) { const q = xf.getPose(p.planeSpace, space); if (!q) continue; const o = q.transform.orientation, nx = 2 * (o.x * o.y - o.w * o.z), ny = 1 - 2 * (o.x * o.x + o.z * o.z), nz_ = 2 * (o.y * o.z + o.w * o.x); if (abs(ny) > .3) continue; let s = LOCK.walls.get(p); const a = atan2(nx, nz_), P = q.transform.position; if (!s || s.time !== p.lastChangedTime) { const g = LOCK.game(P.x, P.y, P.z); s = { x: g.x, y: g.y, z: g.z, yaw: a + LOCK.yaw, time: p.lastChangedTime }; LOCK.walls.set(p, s); } near(s, P, a); out.push(s); } if (out.length) LOCK.how = 'walls'; return out; };
