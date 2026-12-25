// ---------------------------------------------------------------------------
// Rule 'crowd' (Gate 13, episode 9): every ten seconds the crowd behind him doubles, and they are all him.
// They are a recording. Whatever he runs is taped, and the tape plays right behind him. While he gets on, it
// keeps its distance. When he stops, it stands still too and jerks closer, four jerks, `gap` seconds in all:
// then the first one has him (one hat), and the tape winds back 1.6 s. So: stopping is the danger, running is safe.
//
// The whole state is one Float32Array, st.x.crowd: a few numbers, then a ring of the last 512 units of his way.
// The way is kept by the place, not by the clock: for every 4 units of ground when he crossed it (seconds of
// running), how high he was and whether he was in the air. Standing about, hopping on the spot and running back
// are not on it. That is what makes them come by the shortest way.
//   events   heads n (it doubled, 2^n now), jerk k (4 = the last), himself, reads (one of them caught a printout)
// ---------------------------------------------------------------------------
const CROWD = { every: 10, col: 4, ring: 128, jerks: 4, back: 1.6, wind: 3.2, belt: 38, read: 1.5, draw: 13 };
// Places in the array: S where the first one is and HEAD where he is, both in seconds along the way; C0 and C1 the ends of the way
// in columns; EL since the last column; PX, PY him one step ago; BEAT until the next jerk; GO what is left of a jerk; BACK and READ
// timers; MODE 0 nobody, 1 playing, 2 standing, 3 winding back; X, Y the first one; K his column; GAP, LAG and what they were made
// for; NOM seconds a column takes at a run; SELF how often he has caught himself; WAY the ring, two numbers a column.
const CW_S = 0, CW_HEAD = 1, CW_C0 = 2, CW_C1 = 3, CW_EL = 4, CW_PX = 5, CW_PY = 6, CW_BEAT = 7, CW_GO = 8, CW_BACK = 9, CW_READ = 10, CW_MODE = 11, CW_X = 12, CW_Y = 13, CW_K = 14, CW_GAP = 15, CW_LAG = 16, CW_KEY = 17, CW_NOM = 18, CW_SELF = 19, CW_WAY = 20;
const CW_AIR = 1000;                                          // added to a height: he was in the air there
function crowdSlot(c) { return CW_WAY + ((c & (CROWD.ring - 1)) << 1); }
function crowdY(q, c) { const y = q[crowdSlot(c)]; return y > CW_AIR / 2 ? y - CW_AIR : y; }
function crowdT(q, c) { return q[crowdSlot(c) + 1]; }
function crowdNear(q) { return clamp(1 - (q[CW_HEAD] - q[CW_S] - 2 * q[CW_NOM]) / (q[CW_LAG] - 2 * q[CW_NOM]), 0, 1); }       // 0 = as far away as at a run, 1 = he has him: two columns are arm's length
function crowdDoubled(t) { return Math.max(0, Math.floor(t / CROWD.every + 1e-6)); }

// A new tape: flat ground to his left, him at its end.
function crowdBlank(q, x, y) {
  const c = Math.floor(x / CROWD.col), from = c - 100;
  for (let k = from; k <= c; k++) { const i = crowdSlot(k); q[i] = y; q[i + 1] = 10 + (k - from) * q[CW_NOM]; }
  q[CW_C0] = from; q[CW_C1] = c; q[CW_EL] = 0; q[CW_PX] = x; q[CW_PY] = y; q[CW_K] = c;
  crowdHead(q, x);
  q[CW_S] = q[CW_HEAD];
}
function crowdHead(q, x) { q[CW_HEAD] = crowdT(q, q[CW_C1]) + clamp(x / CROWD.col - q[CW_C1], 0, 1) * q[CW_NOM]; }
// Tape one step of him. A column takes as long as it took him, but no longer than a run or a clean jump would. The moment he
// crosses its edge is worked out between two steps, or everybody behind him would shiver.
function crowdTape(q, p, dt) {
  const x0 = q[CW_PX], y0 = q[CW_PY], c = Math.floor(p.x / CROWD.col), nom = q[CW_NOM], c1 = q[CW_C1];
  let done = 0;                                             // how much of this step is on the tape
  if (c > c1) {
    for (let k = c1 + 1; k <= c; k++) {
      const f = clamp((k * CROWD.col - x0) / ((p.x - x0) || 1), done, 1), y = y0 + (p.y - y0) * f, i = crowdSlot(k), rise = Math.abs(y - crowdY(q, k - 1));
      const t = crowdT(q, k - 1);
      q[i] = y + (p.ground ? 0 : CW_AIR); q[i + 1] = t + clamp(q[CW_EL] + (f - done) * dt, nom * 0.6, Math.max(nom * 1.3, rise / 240));
      q[CW_EL] = 0; done = f;
    }
    q[CW_C1] = c;
    if (q[CW_C0] < c - CROWD.ring + 2) q[CW_C0] = c - CROWD.ring + 2;
  } else if (c < c1) {
    if (c <= q[CW_C0]) { const s = q[CW_HEAD] - q[CW_S]; crowdBlank(q, p.x, p.y); q[CW_S] -= s; } else { q[CW_C1] = c; q[CW_EL] = nom; }
  }
  q[CW_EL] += (1 - done) * dt;
  // On the ground his own height counts, not the one at which he once crossed this column. Or the first one would hang in the
  // air above him for good, out of reach, when he has run back below an old jump or slid down a wall.
  if (p.ground) {
    const k = q[CW_C1], i = crowdSlot(k);
    if (Math.abs(crowdY(q, k) - p.y) > 0.5) { q[i] = p.y; q[i + 1] = Math.max(q[i + 1], crowdT(q, k - 1) + Math.abs(p.y - crowdY(q, k - 1)) / 240); }
  }
  q[CW_PX] = p.x; q[CW_PY] = p.y;
  crowdHead(q, p.x);
}
// Where is somebody who is s seconds along the way? Fills CROWD_AT; near = a column to start looking from. Returns the column.
const CROWD_AT = { x: 0, y: 0, air: false, vy: 0 };
function crowdAt(q, s, near) {
  const A = CROWD_AT, c0 = q[CW_C0], c1 = q[CW_C1];
  let k = near < c0 ? c0 : (near > c1 ? c1 : near);
  while (k < c1 && crowdT(q, k + 1) <= s) k++;
  while (k > c0 && crowdT(q, k) > s) k--;
  const t = crowdT(q, k), y = crowdY(q, k), last = k >= c1;
  const n = last ? q[CW_NOM] : crowdT(q, k + 1) - t, f = clamp((s - t) / n, 0, 1), y1 = last ? q[CW_PY] : crowdY(q, k + 1);
  A.x = last ? Math.min(q[CW_PX], (k + f) * CROWD.col) : (k + f) * CROWD.col;
  if (s < t) A.x -= (t - s) * PHYS.run;                       // before the beginning of the tape: straight on to the left
  A.y = y + (y1 - y) * f; A.vy = (y1 - y) / n;
  A.air = Math.abs(A.vy) > 130 || (q[crowdSlot(k)] > CW_AIR / 2 && (last || q[crowdSlot(k + 1)] > CW_AIR / 2));
  return k;
}
// The longer it goes on, the closer they run and the sooner they have him. Whoever gets caught a lot is given more time again:
// two doublings back for a life, less than one for a hat. The headcount itself never goes down.
function crowdPace(lv, st, q) {
  const n = crowdDoubled(st.t), hot = lv.crowdHot && st.p.x > lv.crowdHot[0] && st.p.x < lv.crowdHot[1] ? 1 : 0, soft = 2 * st.deaths + Math.floor(q[CW_SELF] * 0.7), key = n * 200 + soft * 2 + hot;
  if (q[CW_KEY] === key) return;
  q[CW_KEY] = key;
  const k = Math.max(0, n - 1 - soft);
  q[CW_GAP] = 1.1 + 3.4 * Math.pow(0.74, k); q[CW_LAG] = 0.46 + 0.22 * Math.pow(0.8, k);
  if (hot) { q[CW_GAP] = Math.max(1, q[CW_GAP] * 0.72); q[CW_LAG] = 0.38; }
}

RULES.crowd = {
  build(lv, stage) {
    const hot = lv.chunks.lastIndexOf('last_call'), i = (stage.thoughts || []).findIndex((t) => t.on === 'seats');
    lv.belt = lv.belt || {}; lv.gate = lv.gate || [];
    if (hot >= 0) lv.crowdHot = [lv.starts[hot] * TILE + 16, lv.starts[hot + 1] * TILE];
    // What he thinks at the first seats is about the one behind him. So it waits, or comes early, until there is one.
    const k = lv.thoughts.findIndex((t) => t.i === i);
    if (k >= 0) lv.crowdLine = lv.thoughts.splice(k, 1)[0];
  },
  start(lv, st, hero) {
    const q = st.x.crowd = new Float32Array(CW_WAY + CROWD.ring * 2);
    q[CW_NOM] = CROWD.col / (PHYS.run * hero.speed); q[CW_KEY] = -1;
    crowdBlank(q, st.p.x, st.p.y); crowdPace(lv, st, q);
  },
  before(lv, st, inp, dt) {                                 // belts carry whoever stands on them
    const p = st.p;
    if (!p.ground || p.dead > 0 || p.ride >= 0) return;
    const b = lv.belt[Math.floor((p.y + 1) / TILE) * lv.w + Math.floor(p.x / TILE)];
    if (!b) return;
    const x = p.x + b * CROWD.belt * dt;
    if (!solidT(tileAt(lv, Math.floor((x + b * PW / 2) / TILE), Math.floor((p.y - 1) / TILE)))) p.x = x;
  },
  after(lv, st, inp, dt) {
    const q = st.x.crowd, p = st.p, n = crowdDoubled(st.t), was = q[CW_HEAD], X = lv.exit;
    if (st.done) return;
    // Nobody turns round for a door with himself at his heels: whoever would jump over the way out drops into it.
    if (X && !p.ground && p.x > X.x && q[CW_PX] <= X.x) { p.x = X.x; p.vx = 0; }
    crowdTape(q, p, dt);
    crowdPace(lv, st, q);
    if (n > crowdDoubled(st.t - dt)) {
      emit(st, 'heads', p.x, p.y, n);
      if (n === 1) { q[CW_S] = q[CW_HEAD] - q[CW_LAG] - 0.9; q[CW_BEAT] = q[CW_GAP] / CROWD.jerks; }          // the first one comes in from the left
    }
    this.safe(lv, st);
    if (n < 1) return;
    const lag = q[CW_LAG], want = q[CW_HEAD] - lag, beat = q[CW_GAP] / CROWD.jerks, got = q[CW_HEAD] - was, runs = got >= 0.5 * dt;
    if (q[CW_BACK] > 0) {                                      // winding back, then for a moment nothing
      const d = Math.min(q[CW_BACK], dt * CROWD.wind);
      q[CW_BACK] -= d; q[CW_S] -= d; q[CW_MODE] = 3; q[CW_BEAT] = beat; q[CW_GO] = 0;
    } else if (q[CW_READ] > 0) { q[CW_READ] -= dt; q[CW_MODE] = 2; q[CW_BEAT] = beat; q[CW_GO] = 0; }
    else if (want > q[CW_S] + (runs ? 1e-4 : 0.02)) {          // he runs, or they still have to come up: the tape plays, a little faster when it is behind
      q[CW_S] = Math.min(want, q[CW_S] + dt * (1 + clamp((want - q[CW_S]) * 1.3, 0, 0.75))); q[CW_MODE] = 1; q[CW_BEAT] = beat; q[CW_GO] = 0;
    } else {
      q[CW_MODE] = 2;
      if (!runs && got > 0) q[CW_S] += got;                    // a moving walkway carries all of them
      if (q[CW_GO] > 0) { const d = Math.min(q[CW_GO], dt * 1.15); q[CW_S] += d; q[CW_GO] -= d; }
      if (!runs && p.inv <= 0 && p.stun <= 0 && (q[CW_BEAT] -= dt) <= 0) {      // he does not get on: closer
        const step = (lag - 2 * q[CW_NOM]) / CROWD.jerks;
        q[CW_BEAT] += beat; q[CW_GO] += step;
        emit(st, 'jerk', q[CW_X], q[CW_Y], Math.min(CROWD.jerks, Math.round(CROWD.jerks * crowdNear(q) + q[CW_GO] / step)));
      }
    }
    if (q[CW_S] > q[CW_HEAD]) q[CW_S] = q[CW_HEAD];
    q[CW_K] = crowdAt(q, q[CW_S], q[CW_K]); q[CW_X] = CROWD_AT.x; q[CW_Y] = CROWD_AT.y;
    if (q[CW_MODE] !== 3 && p.dead <= 0 && overlap(p.x, p.y, PW, PH, q[CW_X], q[CW_Y], 8, 18) && (p.frenzy > 0 || hurtPlayer(lv, st, 1, p.x - 6, 'himself'))) {
      q[CW_BACK] = CROWD.back; q[CW_READ] = 0; q[CW_MODE] = 3; q[CW_SELF]++;
      emit(st, 'himself', q[CW_X], q[CW_Y]);
    }
  },
  // The blocks this rule brings are safe ground as well: after a fall he should not start before the plane again.
  safe(lv, st) {
    const p = st.p, x = Math.floor(p.x / TILE), y = Math.floor(p.y / TILE);
    if (p.ground && p.ride < 0 && tileAt(lv, x, y) === T_BOX && solidT(tileAt(lv, x - 1, y)) && solidT(tileAt(lv, x + 1, y))) { p.safeX = x * TILE + 8; p.safeY = y * TILE; }
  },
  // He was put somewhere else. After a fall the tape is cut at that place, after a new start it is blank.
  moved(lv, st, why) {
    const q = st.x.crowd, p = st.p, c = Math.floor(p.x / CROWD.col), old = q[CW_HEAD] - q[CW_S];
    q[CW_READ] = q[CW_GO] = 0; q[CW_MODE] = 3;
    if (why === 'fall' && c > q[CW_C0] + 60 && c <= q[CW_C1] && Math.abs(crowdY(q, c) - p.y) < 4) {
      const s = q[CW_S];
      q[CW_C1] = c; q[CW_PX] = p.x; q[CW_PY] = p.y; q[CW_EL] = 0; crowdHead(q, p.x);
      q[CW_S] = Math.min(s, q[CW_HEAD] - 0.25); q[CW_BACK] = CROWD.back;
      return;
    }
    crowdBlank(q, p.x, p.y);
    q[CW_S] = q[CW_HEAD] - Math.max(old, q[CW_LAG] + CROWD.back); q[CW_BACK] = why === 'fall' ? 0.6 : 1.5;
  },
  // A printout in the face of the first one: he stops to read it. Of course he does.
  shot(lv, st, s) {
    const q = st.x.crowd;
    if (st.t < CROWD.every || q[CW_MODE] === 3 || q[CW_READ] > 0 || !overlap(s.x, s.y, 6, 6, q[CW_X], q[CW_Y], 14, 22)) return false;
    q[CW_READ] = CROWD.read;
    emit(st, 'reads', q[CW_X], q[CW_Y]); addScore(st, 50, q[CW_X], q[CW_Y] - 26);
    return true;
  },
};

// ---------------------------------------------------------------------------
// The picture. Every one of them is his own sheet, on his own way, a little later: a mass of mere shapes, then three rows,
// the first of them last. While the tape stands still or winds back, all of it is torn into strips, as on a worn cassette.
// ---------------------------------------------------------------------------
const CROWD_GAP = [0, 0, 0.2, 0.13, 0.082, 0.074, 0.07, 0.066, 0.062];      // seconds between two of them, by doublings
const CROWD_MASS = [0, 0, 0, 0, 7, 12, 17, 20, 22];                          // heads behind them that are only a shape
const CROWD_SHIFT = [0, 36, 42, 50, 58, 64, 68, 70, 72];                    // px he is moved over, so that they have room
// Where the glasses are in each frame of his sheet (idle, run, jump, fall, land, toss): x and y from his feet, facing right.
const CROWD_EYES = {
  researcher: [4, -46, 4, -47, 4, -47, 4, -46, 12, -45, 12, -43, 12, -44, 12, -45, 12, -44, 12, -42, 12, -43, 12, -44, -4, -47, 4, -44, -6, -46, -6, -43, 4, -26, -1, -45, 4, -41],
  counter: [4, -44, 4, -45, 4, -45, 4, -44, 8, -43, 8, -41, 8, -42, 8, -43, 8, -43, 8, -41, 8, -42, 8, -43, 2, -52, 2, -39, -2, -42, 2, -39, 8, -29, 6, -42, 2, -41],
  spotter: [1, -48, 1, -49, 1, -49, 1, -48, 9, -47, 9, -45, 9, -46, 9, -47, 9, -47, 9, -45, 9, -46, 9, -47, 2, -50, 2, -37, 1, -43, 2, -38, 4, -25, -1, -46, 4, -41],
};
const CROWD_SORRY = ['EXCUSE ME.', 'SORRY, ME.', 'AFTER ME.', 'WAS I NEXT?'];
let CROWD_L = null;                                         // a layer of their own, for the moments when the picture tears
const CROWD_EDGE = ['#86c5ff', '#ff5468'];                  // the light on them: cold while they keep their distance, red as they close in
// His sheet, five times over: the further back, the colder and darker, down to a mere shape, and each with a thin lit edge. They
// lie with the other rims (14f_rim.js), which are thrown away when the level is left.
const CROWD_TONE = [['#1a3678', 0.42, 0.5], ['#132860', 0.57, 0.42], ['#0c1a44', 0.68, 0.34], ['#070f2a', 0.8, 0.26], ['#0a1328', 1, 0.2]];      // colour, how much of it, how strong the edge
function crowdSheet(name, k) {
  const key = 'crowd' + name + k;
  if (RIMS[key]) return RIMS[key];
  const im = Assets.img(name), e = rimSheet(name, CROWD_EDGE[0], -1), T = CROWD_TONE[k], c = makeCanvas(im.width, im.height), g = c.getContext('2d');
  g.drawImage(im, 0, 0); g.globalCompositeOperation = 'source-atop'; g.globalAlpha = T[1]; g.fillStyle = T[0]; g.fillRect(0, 0, c.width, c.height);
  if (e) { g.globalCompositeOperation = 'source-over'; g.globalAlpha = T[2]; g.drawImage(e, 0, 0); }
  return (RIMS[key] = c);
}
function crowdSpan(n) { return Math.max(crowdDrawn(n) * CROWD_GAP[Math.min(8, n + 1)], CROWD_MASS[Math.min(8, n)] * 0.046 + 0.12); }      // seconds from the first to the last
function crowdLaps(n) { return n > 4 ? 2 : 1; }               // how often that row goes through the door at the end
function crowdInto(q, s, n) { const k = s > q[CW_HEAD] ? Math.floor((s - q[CW_HEAD]) / crowdSpan(n)) + 1 : 0; return k && k < crowdLaps(n) ? s - k * crowdSpan(n) : s; }
function crowdDrawn(n) { return n < 1 ? 0 : Math.min(CROWD.draw + 1, Math.pow(2, n) - 1); }
function crowdRow(i, n) { return n < 3 ? 0 : (n < 4 ? i % 2 : i % 3); }       // which of the three rows number i runs in
function crowdBehind(i, n) {                                // seconds behind the first one; the order is never quite even
  const g = CROWD_GAP[Math.min(8, n + 1)];
  return i ? i * g + (hash01(i * 13 + 5) - 0.5) * g * 0.8 : 0;
}
// Number i of them now. When the crowd doubles, each new one steps out of one who was there before.
function crowdPlace(C, i) {
  const n = C.n, b = crowdBehind(i, n), k = C.nT / 0.7;
  if (k >= 1 || n < 2) return b;
  return lerp(crowdBehind(i % crowdDrawn(n - 1), n - 1), b, ease(k));
}
const CROWD_POSE = { anim: 'run', frame: 0, t: 0 };
function crowdPose(q, first, t) {                           // of whoever crowdAt was asked for last
  const A = CROWD_AT, P = CROWD_POSE;
  P.t = 0;
  if (first && q[CW_READ] > 0) { P.anim = 'idle'; P.frame = undefined; P.t = t; }
  else if (A.air) { P.anim = A.vy < 40 ? 'jump' : 'fall'; P.frame = A.vy < 40 ? (A.vy < -70 ? 0 : 1) : (A.x >> 4) & 1; }
  else if (first && q[CW_MODE] === 2 && q[CW_HEAD] - q[CW_S] < q[CW_LAG] * 0.62) { P.anim = 'toss'; P.frame = 1; }          // he can nearly touch himself
  else { P.anim = 'run'; P.frame = mod(Math.floor(A.x * S / 14.5), 8); }
  return P;
}
// Where each of them is in this frame, in screen px, how many seconds behind the first one, and which picture of the sheet he shows (-1 = not to be seen).
// 0..13 are the ones who are drawn, 16.. the heads in the mass.
const CROWD_MAX = 40, CROWD_COLS = new Int32Array(CROWD_MAX), CROWD_X = new Int32Array(CROWD_MAX), CROWD_Y = new Int32Array(CROWD_MAX), CROWD_F = new Int32Array(CROWD_MAX), CROWD_D = new Float32Array(CROWD_MAX);
function crowdWhere(scene, st, cam, t) {
  const C = scene.crowd, q = st.x.crowd, n = C.n, name = heroArt(), count = crowdDrawn(n), m = Assets.meta(name), exit = scene.lv.exit ? scene.lv.exit.x : 1e9, mass = CROWD_MASS[Math.min(8, n)];
  C.x0 = 1e9; C.x1 = -1e9; C.y0 = 1e9; C.y1 = -1e9;
  if (!count || C.out > 0.999 || !hasSheet(name) || (q[CW_X] * S - cam < -70 && !C.go)) return false;
  const hx = Math.round(st.p.x * S) - cam;                  // counted from him, and both rounded alike: at a run nobody trembles
  for (let k = 0; k < 16 + mass; k++) {
    if (k === count) k = 16;
    if (k >= 16 + mass) break;
    const j = k - 16, s0 = q[CW_S] + C.go - (k < 16 ? crowdPlace(C, k) : 0.1 + j * 0.046 + hash01(j * 7 + 2) * 0.04), s = C.go ? crowdInto(q, s0, n) : s0;
    CROWD_COLS[k] = crowdAt(q, s, CROWD_COLS[k]);
    const x = hx - Math.round((st.p.x - CROWD_AT.x) * S), y = Math.round(CROWD_AT.y * S) - (k < 16 ? crowdRow(k, n) * 3 : 8 + Math.round(hash01(j * 5 + 1) * 12));
    CROWD_X[k] = x; CROWD_Y[k] = y; CROWD_F[k] = -1; CROWD_D[k] = Math.min(q[CW_S] + C.go, q[CW_HEAD]) - s;
    if (x < -44 || CROWD_AT.x > exit || (C.go && s > q[CW_HEAD])) continue;
    const P = crowdPose(q, k === 0, t);
    CROWD_F[k] = animFrame(m, P.anim, P.t, P.frame);
    if (x < C.x0) C.x0 = x; if (x > C.x1) C.x1 = x; if (y < C.y0) C.y0 = y; if (y > C.y1) C.y1 = y;
  }
  if (C.x1 < C.x0) return false;
  C.x0 -= 42; C.x1 += 42; C.y0 -= 68; C.y1 += 8;
  return true;
}
function crowdCell(g, im, m, k) { const f = CROWD_F[k]; g.drawImage(im, (f % m.cols) * m.cell[0], Math.floor(f / m.cols) * m.cell[1], m.cell[0], m.cell[1], CROWD_X[k] - m.anchor[0], CROWD_Y[k] - m.anchor[1], m.cell[0], m.cell[1]); }
function crowdPaint(g, scene, st, cam, t) {
  const C = scene.crowd, q = st.x.crowd, n = C.n, name = heroArt(), count = crowdDrawn(n), m = Assets.meta(name), exit = scene.lv.exit ? scene.lv.exit.x * S - cam : 1e9, shape = crowdSheet(name, 4), E = CROWD_EYES[name.slice(5)] || CROWD_EYES.researcher;
  // the mass: shapes, half a head taller, two glints where the glasses are
  for (let k = 15 + CROWD_MASS[Math.min(8, n)]; k >= 16; k--) {
    if (CROWD_F[k] < 0) continue;
    crowdCell(g, shape, m, k);
    if (mod(t * 0.6 + k * 0.37, 2.4) > 0.09) { const c = C.heat > 0.12 ? '#ff6a78' : '#8fc4ff', f = CROWD_F[k] * 2, x = CROWD_X[k] + (E[f] || 4), y = CROWD_Y[k] + (E[f + 1] || -45); R(g, x, y, 2, 1, c); R(g, x + 4, y, 2, 1, c); }
  }
  for (let row = 2; row >= 0; row--) for (let i = count - 1; i >= 0; i--) {
    if (crowdRow(i, n) !== row || CROWD_F[i] < 0) continue;
    const x = CROWD_X[i], y = CROWD_Y[i], d = CROWD_D[i], tone = (d < 0.06 ? 0 : (d < 0.36 ? 1 : (d < 0.72 ? 2 : 3))) + row, light = (n > 1 && C.nT < 0.16 && i >= crowdDrawn(n - 1)) || (C.go && exit - x < 18);        // new, or one step before the door: only light
    crowdCell(g, light ? Assets.flat(name, '#ffffff') : crowdSheet(name, Math.min(3, tone)), m, i);
    if (!i && q[CW_READ] > 0) { R(g, x + 7, y - 39, 9, 11, '#0a0814'); R(g, x + 8, y - 38, 7, 9, '#efe6cf'); for (let k = 0; k < 3; k++) R(g, x + 9, y - 36 + k * 2, 5 - (k & 1), 1, '#8d8468'); }
  }
}
// While the tape does not run they are painted on the layer first, and that is laid down in torn strips.
function crowdTorn(g, scene, st, cam, t) {
  const C = scene.crowd, x = Math.max(0, C.x0 - 14), w = Math.min(W, C.x1 + 14) - x, y0 = Math.max(0, C.y0), y1 = Math.min(H, C.y1);
  if (w <= 0) return;
  if (!CROWD_L) CROWD_L = makeCanvas(W, H);
  const l = CROWD_L.getContext('2d');
  l.imageSmoothingEnabled = false; l.clearRect(x, y0, w, y1 - y0);
  l.save(); l.beginPath(); l.rect(x, y0, w, y1 - y0); l.clip(); crowdPaint(l, scene, st, cam, t); l.restore();
  for (let i = 0, y = y0; y < y1; i++) {
    const h = Math.min(y1 - y, 5 + Math.floor(hash01(i * 7 + 1) * 13)), o = hash01(i * 31 + C.beat * 17) < 0.45 ? Math.round((hash01(i * 11 + C.beat * 5) - 0.5) * 2 * C.tear) : 0;
    g.drawImage(CROWD_L, x, y, w, h, x + o, y, w, h);
    y += h;
  }
}

// ---- the board over his head: a split-flap counter ------------------------------------------------------------------
const FLAP_W = 18, FLAP_H = 25, FLAPS = {};
function flapCell(ch) {                                     // one plate with one character, painted once
  if (FLAPS[ch]) return FLAPS[ch];
  const c = makeCanvas(FLAP_W, FLAP_H), g = c.getContext('2d'), m = FLAP_H >> 1;
  R(g, 0, 0, FLAP_W, FLAP_H, '#05070d'); R(g, 1, 1, FLAP_W - 2, m - 1, '#232b3b'); R(g, 1, 1, FLAP_W - 2, 1, '#46536c'); R(g, 1, m + 1, FLAP_W - 2, m - 1, '#181e2b'); R(g, 1, m + 1, FLAP_W - 2, 1, '#2c3548');
  if (ch !== ' ') txt(g, ch, Math.floor(FLAP_W / 2) + 1, 3, 'head', '#ffe7b0', { align: 'c' });
  g.globalAlpha = 0.14; R(g, 1, m + 1, FLAP_W - 2, m, '#05070d'); g.globalAlpha = 1;       // the lower half lies in the shade of the upper one
  R(g, 0, m, FLAP_W, 1, '#05070d'); R(g, 0, m - 1, 1, 3, '#7d8aa4'); R(g, FLAP_W - 1, m - 1, 1, 3, '#7d8aa4');
  return (FLAPS[ch] = c);
}
function flapText(heads) { return heads >= 1048576 ? 'FULL' : String(heads); }
function flapTo(C, s, quick) {                              // turn the board to s: every cell runs through a few plates first, or goes straight there
  while (s.length < Math.max(2, C.cells.length)) s = ' ' + s;
  while (C.cells.length < s.length) C.cells.unshift({ a: ' ', b: ' ', k: 1, left: 0, to: ' ' });
  C.cells.forEach((q, i) => { if (q.to !== s[i]) { q.to = s[i]; q.left = quick ? 1 : 3 + (s.length - 1 - i) * 2; } });
}
function flapStep(C, dt) {
  let on = false;
  C.cells.forEach((q, i) => {
    if (q.k < 1) { q.k += dt / 0.06; on = true; }
    if (q.k >= 1) { q.k = 1; q.a = q.b; if (q.left > 0) { q.left--; q.k = 0; q.b = q.left ? '0123456789'[Math.floor(hash01(C.flips++ * 7 + i) * 10)] : q.to; } }
  });
  if (on && (C.clack -= dt) <= 0) { C.clack = 0.06; sfx('flap', { vol: 0.5 }); }
}
function flapDraw(g, q, x, y) {
  const m = (FLAP_H >> 1) + 1, a = flapCell(q.a), b = flapCell(q.b);
  if (q.k >= 1) { g.drawImage(b, x, y); return; }
  g.drawImage(b, 0, 0, FLAP_W, m, x, y, FLAP_W, m); g.drawImage(a, 0, m, FLAP_W, FLAP_H - m, x, y + m, FLAP_W, FLAP_H - m);
  if (q.k < 0.5) { const h = Math.max(1, Math.round(m * (1 - q.k * 2))); g.drawImage(a, 0, 0, FLAP_W, m, x, y + m - h, FLAP_W, h); }
  else { const h = Math.max(1, Math.round((FLAP_H - m) * (q.k * 2 - 1))); g.drawImage(b, 0, m, FLAP_W, FLAP_H - m, x, y + m, FLAP_W, h); }
}
const BOARDS = {};
function boardCase(cells, red, lit) {                       // the case with its label, painted once for every width and state
  const key = cells + (red ? 'r' : '') + (lit ? 'l' : '');
  if (BOARDS[key]) return BOARDS[key];
  const w = txtW('HEADCOUNT', 'ui', 1) + 8 + cells * (FLAP_W + 1), h = FLAP_H, x = 8, y = 11, c = makeCanvas(w + 16, h + 18), g = c.getContext('2d');
  R(g, 0, y - 5, w + 16, h + 12, '#05060b');
  R(g, 1, y - 4, w + 14, h + 10, red ? '#9b1b30' : '#333f54'); R(g, 1, y - 4, w + 14, 1, '#6d7f9e'); R(g, 2, y - 3, w + 12, h + 8, '#0b0e17');
  for (let i = 0; i < 2; i++) { const rx = i ? x + w - 9 : x + 8; R(g, rx, 0, 2, y - 4, '#0a0d15'); R(g, rx, 0, 1, y - 4, '#3a465c'); }
  txt(g, 'HEADCOUNT', x, y + 3, 'ui', lit ? '#ffffff' : AMBER, { sp: 1 });
  for (let i = 0; i < 4; i++) { R(g, x + i * 11, y + 17, 8, 4, '#05070d'); R(g, x + i * 11 + 1, y + 18, 6, 2, '#2b2436'); }
  R(g, 2, y + h + 3, w + 12, 2, '#1c1a22');
  return (BOARDS[key] = c);
}
function crowdBoard(g, C, st, t) {                          // hangs where other levels show the clock: here the heads are the clock
  const n = C.cells.length, near = C.heat * 4, c = boardCase(n, (C.jerkT < 0.5 || C.touchT < 1) && ((t * 12) | 0) % 2 === 1, C.nT < 0.9 && ((t * 10) | 0) % 2 === 1), x = Math.round(W / 2 - c.width / 2) + 8, y = 11;
  g.drawImage(c, x - 8, 0);
  for (let i = 0; i < 4; i++) if (near > i + 0.55) R(g, x + i * 11 + 1, y + 18, 6, 2, near > 2.6 && ((t * 9) | 0) % 2 ? '#ffffff' : RED);          // four lamps: how many jerks they are nearer already
  for (let i = 0; i < n; i++) flapDraw(g, C.cells[i], x + c.width - 16 - (n - i) * (FLAP_W + 1) + 1, y);
  if (!st.done) R(g, x - 6, y + FLAP_H + 3, Math.round((c.width - 4) * mod(st.t, CROWD.every) / CROWD.every), 2, '#b87a24');                       // runs full: then it doubles
}

// ---- the place: what the chunks of 06e_chunks_gate.js put there -----------------------------------------------------
// The dresser of the levels does not know these blocks. Whatever he has put behind one of them is taken away again.
function gateTidy(V, lv) {
  const gone = [];
  V.props.forEach((p, i) => { if (lv.gate.some((q) => q[3] === 7 && p.x - p.w / 2 < q[2] * TPX + 5 && p.x + p.w / 2 > q[1] * TPX - 5)) gone.push(i); });
  gone.forEach((i) => {
    const p = V.props[i], a = Math.floor(p.x - p.w / 2) - 2, w = Math.ceil(p.w) + 4;
    gateOnStrips(V, a, a + w, (g) => {
      g.clearRect(a, GROUND_Y - p.h - 2, w, p.h + 2);
      if (V.tiles) for (let tx = Math.floor(a / TPX); tx <= Math.floor((a + w) / TPX); tx++) { const x = Math.max(a, tx * TPX), e = Math.min(a + w, (tx + 1) * TPX); if (e > x) g.drawImage(V.tiles, mod(x, 256), 0, e - x, 16, x, GROUND_Y - 16, e - x, 16); }
    });
  });
  V.lights = V.lights.filter((l) => gone.indexOf((l.s - 3) / 7) < 0);
  V.props = V.props.filter((p, i) => gone.indexOf(i) < 0);
}
function gateOnStrips(V, a, b, fn) {                        // paint into the finished level, in world px
  for (let i = 0; i < V.strips.length; i++) {
    const o = i * STRIP_W - STRIP_PAD;
    if (b < o || a > o + V.strips[i].width) continue;
    const g = V.strips[i].getContext('2d');
    g.save(); g.setTransform(1, 0, 0, 1, -o, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; fn(g); g.restore();
  }
}
// The ropes run zigzag over the shining floor, from the posts he has to jump to a second row further back.
function gateMaze(V, x0) {
  const back = [1.2, 8.5, 15.5, 22.6], front = [5, 12, 19], pts = [];
  back.forEach((b, i) => { pts.push([x0 + b * TPX, 237, 211]); if (front[i] !== undefined) pts.push([x0 + (front[i] + 0.5) * TPX, 256, 227]); });
  gateOnStrips(V, x0, x0 + 26 * TPX, (g) => {
    for (let i = 0; i + 1 < pts.length; i++) {
      const a = pts[i], b = pts[i + 1], n = Math.round((b[0] - a[0]) / 4);
      for (let k = 0; k <= n; k++) { const u = k / n, x = Math.round(lerp(a[0], b[0], u)), y = Math.round(lerp(a[2], b[2], u) + Math.sin(u * Math.PI) * 5); R(g, x, y, 4, 4, '#4f1420'); R(g, x, y, 4, 1, '#7c2130'); R(g, x, Math.round(lerp(a[1], b[1], u)) + 1, 4, 1, 'rgba(4,6,12,0.35)'); }
    }
    pts.forEach((q, i) => { if (i % 2) return; const x = Math.round(q[0]); R(g, x - 6, q[1], 13, 2, '#1b2434'); R(g, x - 4, q[1] - 1, 9, 1, '#33425a'); R(g, x - 1, q[2] - 2, 3, q[1] - q[2] + 2, '#2a3548'); R(g, x - 1, q[2] - 2, 1, q[1] - q[2] + 2, '#5f7596'); R(g, x - 2, q[2] - 3, 5, 2, '#6f86a8'); });
  });
}
// A moving walkway: ridges and amber arrows that run with it, a comb at both ends, and behind him the glass with its handrail.
let GATE_WALK = null;                                       // 156 px of the running floor and 192 px of glass, painted once
function gateWalkArt() {
  if (GATE_WALK) return GATE_WALK;
  const f = makeCanvas(156, 11), g = f.getContext('2d'), r = makeCanvas(192, 40), q = r.getContext('2d');
  R(g, 0, 0, 156, 11, '#0a0d15'); R(g, 0, 0, 156, 1, '#c9dcff'); R(g, 0, 10, 156, 1, '#39465e');
  for (let k = 0; k < 26; k++) R(g, k * 6, 2, 2, 7, '#1d2636');
  for (let k = 0; k < 3; k++) for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) { R(g, k * 52 + 6 + j * 6 + i, 2 + i, 2, 1, '#ffb347'); R(g, k * 52 + 6 + j * 6 + i, 8 - i, 2, 1, '#ffb347'); }
  q.globalAlpha = 0.13; R(q, 0, 6, 192, 29, '#9cc4ff'); q.globalAlpha = 0.1;
  for (let k = 0; k < 2; k++) for (let i = 0; i < 29; i += 2) R(q, k * 96 + 40 - (i >> 1), 6 + i, 9, 2, '#e4f1ff');
  q.globalAlpha = 1; R(q, 0, 35, 192, 5, '#101725'); R(q, 0, 35, 192, 1, '#4a5c7c');
  for (let k = 0; k < 3; k++) R(q, k * 64, 6, 1, 29, '#4a5c7c');
  R(q, 0, 0, 192, 6, '#05070c'); R(q, 0, 0, 192, 1, '#56678a');
  return (GATE_WALK = { floor: f, rail: r });
}
function gateRibbon(g, im, a, b, from, y) {                 // im again and again from a to b; from: where on the screen its first pixel lies
  for (let x = a; x < b;) { const sx = mod(x - from, im.width), w = Math.min(im.width - sx, b - x); g.drawImage(im, sx, 0, w, im.height, x, y, w, im.height); x += w; }
}
function gateWalk(g, q, cam, t) {
  const x = q[1] * TPX - cam, w = (q[2] - q[1]) * TPX, a = Math.max(0, x), b = Math.min(W, x + w), s = REDUCED ? 0 : Math.round(t * CROWD.belt * S), A = gateWalkArt(), y = GROUND_Y;
  if (b <= a) return;
  gateRibbon(g, A.rail, a, b, x, 211); gateRibbon(g, A.floor, a, b, x + s, y);
  if (x > -6) { R(g, x - 5, 211, 5, 6, '#05070c'); R(g, x - 4, 211, 4, 1, '#56678a'); } if (x + w < W) { R(g, x + w, 211, 5, 6, '#05070c'); R(g, x + w, 211, 4, 1, '#56678a'); }
  for (let k = Math.floor((a - x - s) / 46); x + s + k * 46 < b; k++) { const gx = x + s + k * 46; if (gx > a && gx + 9 < b) R(g, gx, 212, 9, 1, '#93a8cc'); }          // the handrail runs too
  for (let e = 0; e < 2; e++) { const ex = e ? x + w - 9 : x; if (ex < -10 || ex > W) continue; R(g, ex, y, 9, 11, '#c98f1e'); R(g, ex, y, 9, 1, '#ffe08a'); for (let i = 0; i < 9; i += 2) R(g, ex + i, y + 3, 1, 8, '#6d4a0c'); }
}
const GATE_SIGNS = { queue: [[8.4, 'NO STOPPING']], last_call: [[4.6, 'LAST CALL'], [21, 'NO STOPPING']] };
function gateSign(g, s, cam, lit) {                         // hangs from the ceiling: black glass, amber letters, two arrows
  const w = txtW(s.text, 'body', 1) + 48, x = Math.round(s.x - cam - w / 2), y = 51;          // between the headcount and whatever is shouted at him
  if (x > W || x + w < 0) return;
  if (!lit) {
    R(g, x + 10, 0, 2, y, '#0a0d15'); R(g, x + 10, 0, 1, y, '#33425a'); R(g, x + w - 12, 0, 2, y, '#0a0d15'); R(g, x + w - 12, 0, 1, y, '#33425a');
    R(g, x - 1, y - 1, w + 2, 27, '#05060b'); R(g, x, y, w, 25, '#34425a'); R(g, x + 1, y + 1, w - 2, 1, '#8093b5'); R(g, x + 2, y + 2, w - 4, 21, '#0a0c14'); R(g, x + 2, y + 2, w - 4, 1, '#1b2233');
    return;
  }
  const c = '#ffb52e';
  txt(g, s.text, x + 9, y + 5, 'body', c, { sp: 1 });
  for (let j = 0; j < 2; j++) for (let i = 0; i < 6; i++) { R(g, x + w - 28 + j * 9 + i, y + 7 + i, 3, 1, c); R(g, x + w - 28 + j * 9 + i, y + 17 - i, 3, 1, c); }
  glow(g, x + w / 2, y + 12, 64, '#ff9a2e', 0.16);
}

// ---- the hooks (see 15_scene_play.js) ----------------------------------------------------------------------------------
RULES.crowd.view = {
  assets: [],
  build(scene) {
    const lv = scene.lv, V = scene.V, own = scene.wantOff, name = heroArt(), C = scene.crowd = { n: 0, nT: 9, jerkT: 9, jerk: 0, touchT: 9, shift: 0, tear: 0, heat: 0, clock: 0, beat: 0, foot: 0, go: 0, out: 0, nth: 0, said: -1, told: 0, on: false,
      mur: 0, clack: 0, flips: 0, cells: [{ a: ' ', b: ' ', k: 1, left: 0, to: ' ' }, { a: '1', b: '1', k: 1, left: 0, to: '1' }], signs: [], high: {}, x0: 0, x1: -1, y0: 0, y1: 0 };
    scene.wantOff = function () { return own.call(this) + ((this.lookDir || 1) > 0 ? C.shift : 0); };         // he is moved over: they need the room
    scene.cardAt = () => (C.n ? 1.15 + 0.6 * crowdLaps(C.n) : 0.55);              // first they all follow him in, then the file card
    const lamps = scene.lampGlow;                            // a lamp somebody stands in front of does not shine through him
    scene.lampGlow = function (g, cam, t) {
      if (!C.on) { lamps.call(this, g, cam, t); return; }
      V.lights.forEach((l) => { const x = l.x - cam; l.own = l.p; if (x > C.x0 + 8 && x < C.x1 - 8 && l.y > C.y0) l.p *= 0.22; });
      lamps.call(this, g, cam, t); V.lights.forEach((l) => { l.p = l.own; });
    };
    if (hasSheet(name)) { for (let k = 0; k < 5; k++) crowdSheet(name, k); rimSheet(name, CROWD_EDGE[1], -1); }          // made now, so that the first doubling does not stutter
    gateTidy(V, lv);
    lv.gate.forEach((q) => { if (q[3] === 7) V.edges.push([q[1] * TPX, q[2] * TPX, q[3] * TPX, true, true, true]); });
    lv.chunks.forEach((c, i) => {
      if (c === 'queue') gateMaze(V, lv.starts[i] * TPX);
      (GATE_SIGNS[c] || []).forEach((s) => C.signs.push({ x: (lv.starts[i] + s[0]) * TPX, text: s[1] }));
    });
  },
  update(scene, dt) {
    const C = scene.crowd, st = scene.st, q = st.x.crowd, p = st.p, n = crowdDoubled(st.t), far = q[CW_HEAD] - q[CW_S] - q[CW_LAG];
    if (!C) return;
    C.nT += dt; C.jerkT += dt; C.touchT += dt; C.clock += dt; C.beat = Math.floor(C.clock * 14);
    if (C.n !== n && !st.done) { C.n = n; C.nT = 0; flapTo(C, flapText(Math.pow(2, n))); }
    C.tear = q[CW_MODE] === 3 ? 11 : (C.nT < 0.3 && n > 1 ? 7 : (q[CW_MODE] === 2 && n > 0 && !st.done ? (C.jerkT < 0.14 ? 8 : 2.6) : 0));
    const near = n < 1 ? 0 : clamp(1.15 - far, 0, 1), hot = q[CW_MODE] === 2 && n > 0 && !st.done && !(q[CW_READ] > 0) ? crowdNear(q) : 0;
    C.heat += (hot - C.heat) * Math.min(1, dt * (hot > C.heat ? 14 : 5));
    if (!st.done) C.shift += (CROWD_SHIFT[Math.min(8, n)] * (0.35 + 0.65 * near) - C.shift) * Math.min(1, dt * 1.3);
    flapStep(C, dt);
    if (C.said > 0 && (C.said -= dt) <= 0 && scene.lv.crowdLine && p.dead <= 0) { const l = scene.lv.crowdLine; scene.say(l.text, l.face, 'l' + scene.i + 't' + l.i); }
    if (st.done) { this.pour(scene, C, dt); return; }
    if (p.dead > 0) C.tear = Math.min(C.tear, 3);
    if (n < 1 || p.dead > 0) return;
    // their feet, all of them at once: heard from the first one on, felt from the second doubling on
    const f = Math.floor(q[CW_X] * S / 14.5);
    if (f !== C.foot) {
      C.foot = f;
      if (q[CW_MODE] === 1 && (f & 3) === 1 && near > 0.2) {
        sfx('step_' + scene.surface, { vol: 0.3 + 0.35 * near, pan: -0.45, rate: 0.82 });
        if (n > 1) kick(0.5 + 0.2 * Math.min(7, n - 1), 0.12);
        if (n > 2 && !REDUCED) fx('dust', q[CW_X] * S - hash01(f) * 90, q[CW_Y] * S - 1, { n: 1 + (n > 4 ? 1 : 0), pow: 0.7, dir: -1, col: SURFACE.tile.col });
      }
    }
    const c = SFX.clips && SFX.clips.crowd;                  // the murmur
    if (c && (C.mur -= dt) <= 0) { C.mur = c.loop ? 0 : Math.max(0.4, c.t[0][1] * 0.8); sfx('crowd', { vol: Math.min(1, 0.12 + n * 0.13) * (0.35 + 0.65 * near), pan: -0.4 }); }
  },
  // The way out is a link. He follows it, and then every single one of them does.
  pour(scene, C, dt) {
    const st = scene.st, q = st.x.crowd, A = scene.A, x = scene.lv.exit.x, k = clamp((scene.endT - 0.12) / 0.3, 0, 1);
    if (!C.n) return;
    if (!A.hide) { A.pose = 'run'; A.poseF = Math.floor(scene.endT * 14) % 8; A.poseT = 0; A.ox = (x - st.p.x) * S * k; if (k >= 1) { A.hide = true; flash('#9fc0ff', 0.2, 0.15); fx('ring', x * S, st.p.y * S - 30, { r: 40, col: '#9fc0ff' }); } }
    if (scene.endT < 0.3) return;
    C.go += dt * 1.6; C.tear = 0;
    const heads = Math.pow(2, C.n), wait = q[CW_HEAD] - q[CW_S] - 0.05, in1 = clamp((C.go - wait) / (crowdSpan(C.n) * crowdLaps(C.n) - 0.06), 0, 1), nth = Math.floor(in1 * 12);
    if (nth === C.nth) return;
    C.nth = nth; flapTo(C, flapText(Math.floor(heads * (1 - in1))), true); C.out = in1;
    if (nth) { fx('ring', x * S, st.p.y * S - 30, { r: 24 + (nth % 3) * 9, col: '#7fb0ff' }); fx('star', x * S, st.p.y * S - 26, { n: 3, col: ['#ffffff', '#9fc8ff'] }); kick(1.4, 0.1); sfx('step_' + scene.surface, { vol: 0.8, rate: 0.85 + in1 * 0.5 }); }
  },
  on(scene, e) {
    const C = scene.crowd, st = scene.st, q = st.x.crowd, x = e[1] * S, y = e[2] * S;
    if (!C) return false;
    switch (e[0]) {
      case 'heads':
        C.n = e[3]; C.nT = 0; C.jerk = 0; flapTo(C, flapText(Math.pow(2, C.n)));
        sfx('chime'); kick(1 + 0.5 * Math.min(6, C.n), 0.35);
        if (C.n === 1) C.said = 1.4;
        return true;
      case 'jerk':
        C.jerk = e[3]; C.jerkT = 0;
        if (x < scene.camX - 60) return true;
        sfx('land', { vol: 0.35 + 0.12 * C.jerk, pan: -0.4, rate: 0.72 }); sfx('step_' + scene.surface, { vol: 0.7, pan: -0.4, rate: 0.7 });
        kick(0.8 + 0.5 * C.jerk, 0.13); fx('dust', x, y - 1, { n: 2, dir: 1, pow: 0.7, col: SURFACE.tile.col });
        if (C.jerk > 1 && C.told < 2 && !scene.msg) { C.told++; scene.shout('KEEP MOVING.', RED, 1.2); }
        return true;
      case 'himself':
        C.touchT = 0; C.jerkT = 9;
        Post.glitch(1, 0.4); sfx('glitch', { vol: 1.2 });
        if (st.p.dead > 0) return true;
        if (q[CW_SELF] > 1) Pops.pop(x, y - 64, CROWD_SORRY[q[CW_SELF] % CROWD_SORRY.length], '#a9cfff', 0); else scene.shout('I CAUGHT ME.', RED, 2, null, 'ONLY WHEN I STOP.');
        return true;
      case 'reads': sfx('page', { pan: -0.4 }); fx('paper', x, y - 34, { n: 3, pow: 0.4 }); Pops.pop(x, y - 60, 'HMM. GO ON.', PAPER, 0); return true;
      default: return false;
    }
  },
  tiles(g, lv, st, cam, t, scene) {
    const C = scene.crowd;
    if (scene.V.T.posters) scene.V.T.posters(g, scene.V, cam);
    C.signs.forEach((s) => gateSign(g, s, cam, false));
    for (let i = 0; i < lv.gate.length; i++) {
      const q = lv.gate[i], belt = q[0] === 'belt';
      if (q[1] * TPX - cam > W + 70 || q[2] * TPX - cam < -70) continue;
      if (belt && q[3] === GROUND_ROW) { gateWalk(g, q, cam, t); continue; }
      const dir = belt ? lv.belt[q[3] * lv.w + q[1]] : 0;
      let ok = false;
      if (typeof drawGateBlock === 'function') {             // painted by the artist of the gate (04_theme_gate.js), who thinks of belts on the floor
        if (belt && q[3] < 7) { g.save(); g.translate(0, (q[3] - 7) * TPX); ok = drawGateBlock(g, C.high[i] || (C.high[i] = ['belt', q[1], q[2], 7]), cam, t, dir); g.restore(); } else ok = drawGateBlock(g, q, cam, t, dir);
      }
      if (ok) continue;
      R(g, q[1] * TPX - cam, q[3] * TPX, (q[2] - q[1]) * TPX, belt ? 20 : TPX, '#3a4660'); R(g, q[1] * TPX - cam, q[3] * TPX, (q[2] - q[1]) * TPX, 3, '#c9dcff');
    }
  },
  mid(g, lv, st, cam, t, scene) {
    const C = scene.crowd;
    C.on = crowdWhere(scene, st, cam, t);
    if (!C.on) return;
    // the dark they bring along, and their shadows
    const w = 440, pool = shade('crowdPool', w, 190, '#04050b', (u, v) => { const b = (1 - u) * w - 26; return Math.pow(clamp(b / 130, 0, 1), 0.9) * clamp((w - 26 - b) / 110, 0, 1) * clamp(Math.sin(Math.min(1, v * 1.25) * 1.5708) * 1.15, 0, 1) * (v > 0.9 ? (1 - v) * 10 : 1); });
    g.globalAlpha = clamp(0.25 + C.n * 0.12, 0, 0.9) * (1 - C.out); g.drawImage(pool, Math.round(C.x1 - w), 74); g.globalAlpha = 1;
    for (let i = Math.min(5, crowdDrawn(C.n)) - 1; i >= 0; i--) if (CROWD_F[i] >= 0) dropShade(g, lv, (CROWD_X[i] + cam) / S, (CROWD_Y[i] + crowdRow(i, C.n) * 3) / S, 30, cam);
    if (C.tear > 0.6 && !REDUCED) crowdTorn(g, scene, st, cam, t); else crowdPaint(g, scene, st, cam, t);
  },
  light(L, lv, st, cam, t, scene) {
    const C = scene.crowd, q = st.x.crowd;
    if (st.p.dead <= 0 && C.n) Light.point(st.p.x * S - cam, st.p.y * S - 28, 120, '#ffcf96', 0.4);          // he is the warm one
    if (C.on) { const x = q[CW_X] * S - cam, y = q[CW_Y] * S - 26; Light.point(x, y, 96, C.heat > 0.5 ? '#ffa9a9' : '#a9c6ff', 0.5); Light.point(x - 70, y - 4, 190, '#6f93e6', 0.3 + 0.05 * Math.min(6, C.n)); }
    for (let i = 0; i < C.signs.length; i++) Light.point(C.signs[i].x - cam, 63, 90, '#ffb347', 0.5);
    for (let i = 0; i < lv.gate.length; i++) { const b = lv.gate[i]; if (b[3] !== GROUND_ROW) continue; for (let x = b[1] * TPX + 60; x < b[2] * TPX; x += 190) Light.point(x - cam, GROUND_Y - 4, 124, '#ffcf8a', 0.42); }
  },
  glow(g, lv, st, cam, t, scene) {
    const C = scene.crowd, q = st.x.crowd;
    C.signs.forEach((s) => gateSign(g, s, cam, true));
    if (!C.on) return;
    const name = heroArt(), m = Assets.meta(name);           // the light on the first ones again, where the lamps cannot dim it
    for (let i = Math.min(12, crowdDrawn(C.n)) - 1; i >= 0; i--) {
      if (CROWD_F[i] < 0 || crowdRow(i, C.n)) continue;
      const hot = C.heat > 0.3 + i * 0.09, e = rimSheet(name, CROWD_EDGE[hot ? 1 : 0], -1);
      if (e) { g.globalAlpha = (hot ? 0.85 : 0.62) * clamp(1 - i * 0.07, 0.3, 1); crowdCell(g, e, m, i); }
    }
    g.globalAlpha = 1;
    if (C.tear > 1 && !REDUCED) for (let i = 0; i < 4; i++) {         // the noise a tape shows when it does not run
      const h = hash01(C.beat * 13 + i * 3), y = Math.round(lerp(C.y0 + 8, C.y1, h));
      let x = C.x0 + hash01(C.beat * 5 + i) * 40;
      while (x < C.x1) { const w = 2 + hash01(x * 3 + C.beat) * 16; g.globalAlpha = (C.tear > 4 ? 0.5 : 0.24) * hash01(x + C.beat * 3); R(g, Math.round(x), y, Math.round(w), i & 1 ? 1 : 2, '#dcebff'); x += w + 3 + hash01(x * 7) * 22; }
      g.globalAlpha = 1;
    }
  },
  hud(g, lv, st, cam, t, scene) {
    const C = scene.crowd;
    if (st.done && scene.endT > scene.cardAt()) return;
    if (C.nT < 0.22 && !REDUCED) hudZoom(g, W / 2, 23, 1 + (0.22 - C.nT) * 1.4, (a, b) => { g.translate(a - W / 2, b - 23); crowdBoard(g, C, st, t); }); else crowdBoard(g, C, st, t);
  },
};
