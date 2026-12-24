// ---------------------------------------------------------------------------
// The ride down, as a pure simulation. Time is the script: where the lift is
// and what rolls, falls or drops onto it all follow from st.d.T. A wipe-out
// winds T back to the start of the current third. The deck is an ordinary level
// of 15 x 10 tiles with a wall at each end, so he moves exactly as anywhere else.
// Needs the room table of 04_theme_shaft.js. No DOM, no randomness: bots clone it.
// ---------------------------------------------------------------------------
const DESC_CUT = 79.4, DESC_SNAP = 86.6, DESC_SLAM = 88.4;        // the light goes, the cable goes, the lift arrives
const DESC_CP = [0.6, 16, 31.4, 44, 59.6, 76.6];                  // where he starts again, in seconds: never more than three rooms back
// [seconds, room, px past the level position]: rooms go by slowly, the rock between them fast.
const DESC_KEYS = [[0, 'lobby', 0], [1.5, 'lobby', 0], [4.6, 'lobby', 60],
  [6.8, 'cinema', -62], [11.8, 'cinema', 48], [13.7, 'dogpark', -34], [15.5, 'dogpark', 40], [16.8, 'bowling', -60], [22.5, 'bowling', 50],
  [24.6, 'pool', -34], [25.5, 'pool', 0], [29.7, 'pool', 0], [31, 'pool', 42],
  [33.6, 'garden', -62], [39.6, 'garden', 50], [41.5, 'armoury', -34], [43.3, 'armoury', 40], [44.6, 'cellar', -60], [50.6, 'cellar', 52], [52.7, 'pantry', -60], [59, 'pantry', 52],
  [62, 'medbay', -60], [68.4, 'medbay', 50], [70.2, 'staff', -34], [71, 'staff', 0], [75.4, 'staff', 0], [77.7, 'servers', -56], [79, 'servers', -20], [79.4, 'servers', -18], [86.7, 'servers', -18]]
  .map((k) => [k[0], SHAFT_BY[k[1]].q + k[2]]);
const DESC_M = DESC_KEYS.map((k, i) => {                          // a slope at every key that can never overshoot
  if (!i || i === DESC_KEYS.length - 1) return 0;
  const p = DESC_KEYS[i - 1], n = DESC_KEYS[i + 1], a = (k[1] - p[1]) / (k[0] - p[0]), b = (n[1] - k[1]) / (n[0] - k[0]);
  return a * b <= 0 ? 0 : 2 * a * b / (a + b);
});
const DESC_HANG = SHAFT_BY.servers.q - 18, DESC_G = 2 * (SHAFT_BOTTOM - DESC_HANG) / Math.pow(DESC_SLAM - DESC_SNAP, 2);
function descDepth(t) {                                           // px of strip above the lift
  if (t >= DESC_SNAP) { const k = Math.min(t, DESC_SLAM) - DESC_SNAP; return DESC_HANG + 0.5 * DESC_G * k * k; }
  if (t <= 0) return 0;
  let i = 0;
  while (i < DESC_KEYS.length - 2 && t > DESC_KEYS[i + 1][0]) i++;
  const a = DESC_KEYS[i], b = DESC_KEYS[i + 1], h = b[0] - a[0], s = clamp((t - a[0]) / h, 0, 1), s2 = s * s, s3 = s2 * s;
  return (2 * s3 - 3 * s2 + 1) * a[1] + (s3 - 2 * s2 + s) * h * DESC_M[i] + (3 * s2 - 2 * s3) * b[1] + (s3 - s2) * h * DESC_M[i + 1];
}
function descSpeed(t) { return (descDepth(t + 0.02) - descDepth(t - 0.02)) / 0.04; }

// What happens when. floor: he reaches a room. The rest is danger; every one shows itself before it can hurt.
const DESC_EV = [
  [0.4, 'ding'], [0.7, 'floor', 'lobby'], [1.5, 'go'],
  [6.6, 'floor', 'cinema'], [7.5, 'orb', 38, 50, 24, 11, 8], [8.9, 'orb', 38, 50, 34, 7, 7], [10.4, 'orb', 38, 50, 40, 14, 6],
  [13.6, 'floor', 'dogpark'], [14.3, 'leap', 'robodog', -10, 78, 74, -90],
  [16, 'cp', 1], [16.6, 'floor', 'bowling'], [17, 'ball', -1, 84], [18.5, 'ball', 1, 90], [19.8, 'ball', -1, 96], [20.6, 'ball', -1, 96], [21.8, 'ball', 1, 104],
  [24.8, 'floor', 'pool'], [25.4, 'stop'], [25.5, 'ding'], [25.8, 'leap', 'guard', 166, 43, 0, -70], [27.4, 'drone', -16, 70, 48, 7], [29.7, 'go'],
  [31.4, 'cp', 2],
  [33.4, 'floor', 'garden'], [34.2, 'line', 121, 1.3], [36, 'line', 121], [36.6, 'orb', 236, 62, -26, 9, 6], [37.3, 'line', 99], [38.6, 'line', 121], [39.9, 'line', 121],
  [41.4, 'floor', 'armoury'],
  [44, 'cp', 3], [44.5, 'floor', 'cellar'], [45.2, 'weight', 51.5],
  [52.5, 'floor', 'pantry'], [53.7, 'tin', 120], [54, 'tin', 62], [54.4, 'tin', 178], [54.8, 'tin', 98], [55.1, 'tin', 204], [55.4, 'tin', 40], [55.8, 'tin', 146], [56.1, 'tin', 80],
  [56.7, 'tin', 122, 1], [57.4, 'tin', 164], [57.7, 'tin', 208], [58.3, 'tin', 34],
  [59.6, 'cp', 4],
  [61.8, 'floor', 'medbay'], [63.4, 'arm'], [65.3, 'arm'], [67, 'arm'],
  [70.3, 'floor', 'staff'], [70.9, 'stop'], [71, 'bells'], [71.3, 'leap', 'guard', 54, 43, 0, -70], [72.2, 'leap', 'guard', 186, 43, 0, -70], [75.4, 'go'],
  [76.6, 'cp', 5], [77.6, 'floor', 'servers'], [DESC_CUT, 'cut'], [80.4, 'drone', -16, 66, 50, 6], [81.6, 'drone', 256, 172, 44, 5], [82.5, 'post', -1, 84], [84.4, 'post', 1, 92],
  [86, 'creak'], [DESC_SNAP, 'snap'], [DESC_SLAM, 'slam'],
];
// Things that ride past. a: how high they hang (world units) while their room is level with the deck. file n: the n-th fact.
const DESC_ITEMS = [
  ['clue', 60, 'lobby', 100], ['clue', 178, 'lobby', 92], ['clue', 96, 'cinema', 94], ['clue', 200, 'cinema', 100],
  ['file', 120, 'dogpark', 100, 0], ['clue', 58, 'dogpark', 96], ['clue', 184, 'dogpark', 88], ['clue', 120, 'bowling', 84], ['clue', 44, 'bowling', 100], ['file', 150, 'bowling', 131, 0],
  ['clue', 40, 'pool', 88], ['clue', 204, 'pool', 84], ['clue', 72, 'garden', 92], ['clue', 168, 'garden', 92],
  ['file', 96, 'armoury', 100, 1], ['cocoa', 164, 'armoury', 96], ['clue', 44, 'armoury', 90], ['clue', 44, 'cellar', 92], ['clue', 84, 'cellar', 86], ['clue', 196, 'cellar', 92], ['file', 196, 'cellar', 133, 1],
  ['cocoa', 120, 'pantry', 108], ['clue', 60, 'pantry', 94], ['clue', 190, 'pantry', 94], ['file', 120, 'medbay', 80, 2], ['clue', 46, 'medbay', 98], ['clue', 200, 'medbay', 98],
  ['clue', 120, 'staff', 82], ['cocoa', 200, 'staff', 98], ['clue', 64, 'servers', 80], ['clue', 178, 'servers', 80], ['file', 154, 'servers', 88, 2],
].map((k) => ({ type: k[0], x: k[1], q: SHAFT_BY[k[2]].q, a: k[3], n: k[4] === undefined ? -1 : k[4] }));
const DESC_CLUES = DESC_ITEMS.filter((k) => k.type === 'clue').length;
function descItemY(k, depth) { return k.a - (depth - k.q) / S; }
function descItemOut(st, i, y) { const k = DESC_ITEMS[i]; return !!st.d.got[i] || y > 132 || y < -12 || (k.n >= 0 && (st.d.files >> k.n) & 1); }          // taken, out of sight, or a file he has already read

let DESC_LV = null;
function descLevel() {                                            // the deck, once: with ordinary gravity and with none to speak of
  if (DESC_LV) return DESC_LV;
  const wall = '#.............#', rows = [];
  for (let y = 0; y < 7; y++) rows.push(wall);
  rows.push('#...P.........#', '###############', '###############');
  CHUNKS.lift_deck = rows;
  const lv = buildLevel({ theme: 'shaft', chunks: ['lift_deck'], slots: {} });
  delete CHUNKS.lift_deck;                                        // not a piece for other levels
  lv.cluesTotal = DESC_CLUES;
  DESC_LV = { deck: lv, fall: Object.assign({}, lv, { phys: Object.assign({}, PHYS, { g: 34, holdG: 34, jumpV: 30, maxFall: 40 }) }) };
  return DESC_LV;
}
function newDescentState(def, hero, seed) {
  const st = newState(descLevel().deck, hero, null);
  st.d = { T: 0, ei: 0, cp: 0, files: 0, got: DESC_ITEMS.map(() => 0), hz: [], up: [], j: (seed || 0) % 7 };
  st.t = ((seed || 0) % 13) * 0.21;                               // only shifts how the orbs sway
  return st;
}

// ---- the script speaks ------------------------------------------------------------------
function descFire(st, e) {
  const d = st.d, p = st.p, k = e[1];
  if (k === 'orb') { const q = makeEnemy('orb', e[2], e[3]); q.dvx = e[4]; q.dvy = e[5]; q.life = e[6]; st.ents.push(q); emit(st, 'orb', e[2], e[3]); }
  else if (k === 'drone') { const q = makeEnemy('drone', e[3], e[4]); q.x = e[2]; q.ttl = e[5]; st.ents.push(q); emit(st, 'drone', e[2], e[4]); }
  else if (k === 'leap') { let n = 0; for (let i = 0; i < st.ents.length; i++) if (st.ents[i].kind !== 'germ' && st.ents[i].kind !== 'drone') n++; if (n < 3) d.up.push({ type: e[2], x: e[3], y: e[4], vx: e[5], vy: e[6], w: e[5] ? 0.12 : 0.62 }); }
  else if (k === 'ball') { d.hz.push({ k: 'ball', d: e[2], v: e[3], x: e[2] > 0 ? -8 : 248, w: 0.7, b: 0 }); emit(st, 'warn', e[2] > 0 ? 24 : 216, 118, 'ball'); }
  else if (k === 'line') { d.hz.push({ k: 'line', y: e[2], w: e[3] || DESC_LINE[0], W: e[3] || DESC_LINE[0], on: DESC_LINE[1] }); emit(st, 'warn', 120, e[2], 'line'); }
  else if (k === 'post') { d.hz.push({ k: 'post', d: e[2], v: e[3], x: e[2] > 0 ? 20 : 220, w: 0.85 }); emit(st, 'warn', e[2] > 0 ? 20 : 220, 118, 'post'); }
  else if (k === 'tin') d.hz.push({ k: 'tin', x: e[2] + ((d.j * 5) % 7) - 3, y: -14, vy: 0, w: 0.5, h: e[3] || 0 });
  else if (k === 'arm') { d.hz.push({ k: 'arm', ph: 0, t: 0, x: p.x < 120 ? 170 : 70 }); emit(st, 'servo', p.x, 40); }
  else if (k === 'weight') { d.hz.push({ k: 'weight', a: e[0], z: e[2], s: -1 }); emit(st, 'creak', 20, 20); }
  else if (k === 'cp') { d.cp = e[2]; p.hp = p.maxHp; emit(st, 'checkpoint', p.x, p.y, e[2]); }
  else if (k === 'stop' || k === 'go') { if (p.ground && p.dead <= 0) { p.vy = k === 'stop' ? -46 : -30; p.ground = false; } emit(st, k, 120, 128); }       // the jolt lifts him off his slippers
  else if (k === 'snap') {
    st.ents.forEach((q) => emit(st, 'poof', q.x, q.y - q.h / 2, st.sim ? null : { type: q.type, kind: q.kind, y: q.y, face: q.dir || 1, dir: q.x < 120 ? -1 : 1, by: 'box' }));
    st.ents = []; st.shots = []; d.hz = []; d.up = [];
    if (p.dead <= 0) { p.vy = -50; p.ground = false; p.stun = 0; }
    emit(st, 'snap', 34, 10);
  } else if (k === 'slam') {
    if (p.dead > 0) { p.dead = 0; p.hp = 1; }
    p.vy = 330; p.jumping = false; st.done = true;
    emit(st, 'slam', 120, 128); addScore(st, 1000, 120, 70, 'BOTTOM +1000');
  } else emit(st, k, 120, 60, e[2]);
}
function descRewind(st) {                                         // back up to where this third began
  const d = st.d;
  d.T = DESC_CP[d.cp]; d.hz = []; d.up = []; st.ents = []; st.shots = [];
  d.ei = 0;
  while (d.ei < DESC_EV.length && DESC_EV[d.ei][0] <= d.T) d.ei++;
}

const DESC_LINE = [0.8, 0.18, 0.12];                              // a laser line: seconds of warning, of burning, of afterglow
// ---- the dangers that are not enemies ------------------------------------------------------
// The counterweight: a pendulum that brushes his hat in the middle and passes high over both rails. It is let down first,
// at the end of its swing, so that everybody sees it before it moves, and drawn up again when its time is over.
const DESC_W = { x: 120, y: -38, r: 150, a: 0.78, w: 1.5, let: 1.1, up: 0.8 };
function descSwing(h, T) { return DESC_W.w * Math.max(0, (h.out || T) - h.a - DESC_W.let); }          // how far the pendulum has got
function descWeight(h, T) { return h.s * DESC_W.a * Math.cos(descSwing(h, T)); }
function descWeightUp(h, T) { const k = h.out ? clamp((T - h.out) / DESC_W.up, 0, 1) : clamp(1 - (T - h.a) / DESC_W.let, 0, 1); return k * k * 130; }
const DESC_ARM = [1.05, 0.6, 0.09, 0.42, 0.45];                   // it follows him, it locks, it strikes, it stays, it goes
function descClawY(h) {                                           // the claw's tips above the deck, world units
  if (h.ph < 2) return 70 - (h.ph === 0 ? 22 * (1 - Math.min(1, h.t * 3)) : 0);
  if (h.ph === 2) return 70 + 58 * (h.t / DESC_ARM[2]);
  return h.ph === 3 ? 128 : 128 - 150 * (h.t / DESC_ARM[4]);
}
function descHazards(lv, st, inp, dt) {
  const d = st.d, p = st.p, L = d.hz, alive = p.dead <= 0;
  for (let i = 0; i < L.length; i++) {
    const h = L[i];
    if (h.k === 'ball') {
      if (h.w > 0) { h.w -= dt; if (h.w <= 0) emit(st, 'roll', h.x, 122, h.d); continue; }
      h.x += h.d * h.v * dt;
      if (h.x < -10 || h.x > 250) { h.gone = 1; emit(st, 'gutter', h.x, 122, h.d); continue; }
      if (alive && overlap(p.x, p.y, PW, PH, h.x, 128, 10, 11)) {
        if (p.vy > 30 && p.y - p.vy * dt <= 126) {               // he runs across it like a circus bear
          p.vy = inp.j ? -PHYS.jumpV : -190; p.jumping = !!inp.j; p.hold = 0; p.ground = false;
          if (!h.b) { h.b = 1; addScore(st, 150, h.x, 108); }
          emit(st, 'bounce', h.x, 117);
        } else hurtPlayer(lv, st, 1, h.x, 'ball');
      }
    } else if (h.k === 'line') {
      if (h.w > 0) { h.w -= dt; if (h.w <= 0) emit(st, 'line', 120, h.y); continue; }
      h.on -= dt;
      if (h.on <= 0) { if (h.on < -DESC_LINE[2]) h.gone = 1; continue; }          // it fades, and no longer bites
      if (alive && p.y > h.y - 1 && p.y - PH + 2 < h.y + 1) hurtPlayer(lv, st, 1, p.x + p.face * 6, 'laser');
    } else if (h.k === 'post') {
      if (h.w > 0) { h.w -= dt; if (h.w <= 0) emit(st, 'post', h.x, 122, h.d); continue; }
      h.x += h.d * h.v * dt;
      if (h.x < 12 || h.x > 228) { h.gone = 1; continue; }
      if (alive && Math.abs(p.x - h.x) < 6 && p.y > 128 - 14) hurtPlayer(lv, st, 1, h.x, 'laser');
    } else if (h.k === 'tin') {
      if (h.w > 0) { h.w -= dt; continue; }
      h.vy = Math.min(h.vy + 700 * dt, 280); h.y += h.vy * dt;
      if (alive && overlap(p.x, p.y, PW - 2, PH - 2, h.x, h.y, 9, 10)) { hurtPlayer(lv, st, 1, h.x, 'tin'); h.gone = 1; emit(st, 'tin', h.x, h.y); continue; }
      if (h.y >= 128) { h.gone = 1; emit(st, 'tin', h.x, 128); if (h.h) st.ents.push(makeEnemy('can', h.x, 128)); }
    } else if (h.k === 'weight') {
      const a = descWeight(h, d.T), up = descWeightUp(h, d.T), x = DESC_W.x + DESC_W.r * Math.sin(a), y = DESC_W.y + DESC_W.r * Math.cos(a) - up, v = Math.abs(Math.sin(descSwing(h, d.T)));
      if (!h.out && d.T > h.z && Math.abs(a) > DESC_W.a * 0.985) h.out = d.T;
      if (h.out && d.T > h.out + DESC_W.up) { h.gone = 1; continue; }
      const side = x < 120 ? -1 : 1;
      if (side !== h.last) { if (h.last) emit(st, 'whoosh', x, y - 24, side); h.last = side; }
      if (alive && up < 3 && v > 0.2 && overlap(p.x, p.y, PW - 2, PH - 2, x, y - 1, 20, 42)) hurtPlayer(lv, st, 1, x - side * 4, 'weight');
    } else if (h.k === 'arm') {
      h.t += dt;
      if (h.ph === 0) { const dx = p.x - h.x; h.x += clamp(dx, -86 * dt, 86 * dt); }
      if (h.t >= DESC_ARM[h.ph]) {
        h.t = 0; h.ph++;
        if (h.ph === 1) emit(st, 'lock', h.x, 100); else if (h.ph === 3) emit(st, 'claw', h.x, 128); else if (h.ph === 4) emit(st, 'servo', h.x, 90); else if (h.ph > 4) { h.gone = 1; continue; }
      }
      if (alive && (h.ph === 2 || (h.ph === 3 && h.t < 0.1)) && Math.abs(p.x - h.x) < 15 && p.y > descClawY(h) - 30 && p.y - PH < descClawY(h)) hurtPlayer(lv, st, 1, h.x + (p.x < h.x ? 1 : -1), 'claw');
    }
  }
  d.hz = L.filter((h) => !h.gone);
  for (let i = 0; i < d.up.length; i++) {                          // whoever jumps down onto the deck
    const q = d.up[i];
    if (q.w > 0) { q.w -= dt; continue; }
    q.vy += 640 * dt; q.y += q.vy * dt; q.x += q.vx * dt;
    if (q.y >= 128) { q.gone = 1; const e = makeEnemy(q.type, clamp(q.x, 26, 214), 128); e.dir = p.x < q.x ? -1 : 1; st.ents.push(e); emit(st, 'thump', e.x, 128); }
  }
  d.up = d.up.filter((q) => !q.gone);
}

// ---- one step ---------------------------------------------------------------------------------
function stepDescent(def, st, inp) {
  const dt = PHYS.dt, d = st.d, p = st.p, L = descLevel();
  st.t += dt; d.T += dt;
  while (d.ei < DESC_EV.length && DESC_EV[d.ei][0] <= d.T) descFire(st, DESC_EV[d.ei++]);
  const lv = d.T >= DESC_SNAP && !st.done ? L.fall : L.deck, was = p.dead;
  stepPlayer(lv, st, inp, dt);
  if (st.done) return;
  if (was > 0 && p.dead <= 0) { descRewind(st); return; }
  if (p.dead > 0) { stepShots(lv, st, dt); return; }
  for (let i = 0; i < st.ents.length; i++) {                       // flyers cross the shaft instead of keeping to one place
    const e = st.ents[i];
    if (e.dvx !== undefined) { e.ox += e.dvx * dt; e.oy += (e.oy < 112 ? e.dvy : 0) * dt; if (e.ox < 28 || e.ox > 212) e.dvx = e.ox < 120 ? Math.abs(e.dvx) : -Math.abs(e.dvx); }
    if (e.ttl !== undefined && (e.ttl -= dt) <= 0) { e.ox = e.x < 120 ? -400 : 640; e.x += (e.x < 120 ? -70 : 70) * dt; if (e.x < -24 || e.x > 264) e.gone = true; }
  }
  stepEnemies(lv, st, inp, dt);
  stepShots(lv, st, dt);
  descHazards(lv, st, inp, dt);
  const depth = descDepth(d.T);
  for (let i = 0; i < DESC_ITEMS.length; i++) {
    const k = DESC_ITEMS[i];
    if (Math.abs(k.x - p.x) >= 10) continue;
    const y = descItemY(k, depth);
    if (Math.abs(y - (p.y - 10)) >= 14 || descItemOut(st, i, y)) continue;
    d.got[i] = 1;
    if (k.type === 'clue') { st.clues++; st.score += 100; emit(st, 'clue', k.x, y, i); }
    else if (k.type === 'cocoa') { p.hp = Math.min(p.maxHp, p.hp + 2); emit(st, 'cocoa', k.x, y, i); addScore(st, 300, k.x, y - 8); }
    else { d.files |= 1 << k.n; emit(st, 'file', k.x, y, k.n); }
  }
}
HOOKS.newDescentState = newDescentState;                          // (def, hero, seed)
HOOKS.stepDescent = stepDescent;                                  // (def, st, inp): one sixtieth of a second
HOOKS.descent = { depth: descDepth, items: DESC_ITEMS, itemY: descItemY, itemOut: descItemOut, events: DESC_EV, clues: DESC_CLUES, rooms: SHAFT_ROOMS, checkpoints: DESC_CP, end: DESC_SLAM, level: () => descLevel().deck };
