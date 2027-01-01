// ---------------------------------------------------------------------------
// 11:59, as a pure simulation: a split-flap departure board as wide as the wall,
// and under it a clock with nine minutes left. The board talks in flaps, lets them
// rain, slides a row out for him to stand on, sends boarding passes, and in its last
// three minutes prints his own name and lets his shadows run. After each of these the
// last digit of the clock jams halfway: a printout or his hat knocks it on by one
// minute. The picture is in 16l_boss_board.js. The state holds plain numbers only,
// so bots may copy it.
// ---------------------------------------------------------------------------
const BRD_X = 120, BRD_Y = 97, BRD_W = 60, BRD_H = 22;            // the clock, set into the lower edge of the board: middle, lower edge, size. Final: the hall's opening for it is [184, 154, 112, 36] px
const BRD_L = 22.5, BRD_LOW = 86;                                 // the board: where its flaps begin, and its lower edge
const BRD_LEDGE = [55, 185], BRD_LEDGE_Y = 96, BRD_LEDGE_W = 65;  // the two short rows beside the clock: where they stand when they are out
const BRD_MOVES = [['talk', 'rain', 'ledge', 'planes', 'rain', 'talk', 'ledge'], ['planes', 'ledge', 'talk', 'planes', 'rain', 'talk', 'ledge', 'rain'], ['names', 'planes', 'rain', 'ledge', 'names', 'planes', 'talk', 'rain']];
const BRD_JAM = [2.4, 2.1, 1.9];                                  // how long the clock stays jammed, in each third of the fight
const BRD_RATTLE = [0.95, 0.85, 0.8], BRD_FALL = 0.41;            // flaps: they rattle first; so long do they fall
const BRD_OUT = 0.9, BRD_WAVE = 1.6, BRD_SHAKE = 0.6;             // a ledge comes out, the floor starts to turn; so long does the ledge shake before it snaps back
const BRD_WGAP = [0.95, 0.72, 0.5];                               // the time between two waves of the floor, in each third
const BRD_RUN = 1.2, BRD_GAP = 0.86;                              // his shadows: the first one starts, and the time between two
// After the last hit, in seconds: everything stops, one long wave of flaps, the second line, the light, and life goes on.
const BRD_END = { stop: 0.5, wave: 2.4, second: 4.55, light: 4.6, next: 8.1, over: 10.1 };

CHUNKS.arena_board = ['...............', '...............', '...............', '...............', '...............', '...............',
  '...............', '..P............', '###############', '###############'];
['gatehall', 'records'].forEach((n) => { (THEMES[n] = THEMES[n] || {}).chunk = 'arena_board'; });          // the halls it can hang in

const BRD_MORE = {};                                              // attacks that other modules add: { start(st, b, p, ph), step(lv, st, b, p, t0, dt, ph) } by name; a pack asks for them in boss.moves

function brdNext(b, s) { b.state = s; b.t = 0; b.n = 0; }
function brdJam(st, b) { brdNext(b, 'dizzy'); emit(st, 'dizzy', BRD_X, BRD_Y - 11); }
function brdFar(p) { return p.x < BRD_X ? 1 : -1; }               // the side he is not on: 1 right, -1 left
// Where the flaps come down: the middles of up to six patches of floor, 36 units wide each. The first volley looks for him,
// the last third is a curtain across the hall with one hole in it (b.hole), a step or two away from where he stands.
function brdZones(b, p, ph, k) {
  const z = [], at = clamp(p.x, 18, 222);
  b.hole = 0;
  if (ph === 2 && k % 2 === 0) {
    const me = clamp(Math.floor((p.x - 12) / 36), 0, 5), to = me + ((b.seq + k) % 4 < 2 ? 1 : -1), hole = to < 0 ? 1 : (to > 5 ? 4 : to);
    for (let i = 0; i < 6; i++) if (i !== hole) z.push(30 + i * 36); else b.hole = 30 + i * 36;
    return z;
  }
  z.push(at);
  for (let i = 1; i < (ph === 0 ? 2 : 3); i++) { let x = at + (i === 1 ? 84 : -84) * ((b.seq + k) % 2 ? 1 : -1); if (x < 14) x += 168; if (x > 226) x -= 168; if (x > 14 && x < 226 && z.every((q) => Math.abs(q - x) > 60)) z.push(x); }
  return z;
}
function brdVolleys(ph) { return ph === 0 ? 2 : 3; }
function brdWaves(ph) { return 2 + ph; }
function brdShakeAt(ph) { return BRD_WAVE + (brdWaves(ph) - 1) * BRD_WGAP[ph] + 1.35; }          // the last wave has gone by

function stepBoard(lv, st, inp, dt, def) {
  const b = st.boss, p = st.p;
  if (p.x > 229) { p.x = 229; if (p.vx > 0) p.vx = 0; }
  if (p.x < 11) { p.x = 11; if (p.vx < 0) p.vx = 0; }              // never half out of the picture
  if (b.ph === undefined) { b.ph = 0; b.sd = 1; b.li = -1; b.lo = 0; b.on = 0; b.z = []; b.hole = 0; b.wind = 0; }
  if (b.inv > 0) b.inv -= dt;
  if (b.flash > 0) b.flash -= dt;
  const t0 = b.t;
  b.t += dt;
  if (b.state === 'down') { b.lo = 0; stepBoardDown(st, b, p, t0, dt); return; }
  const ph = bossPhase(b), f = [1, 1.12, 1.24][ph];
  if (ph !== b.ph) { b.ph = ph; b.seq = 0; brdNext(b, 'calm'); emit(st, 'phase', BRD_X, 50, ph); }
  if (b.state !== 'ledge' && b.lo > 0) b.lo = Math.max(0, b.lo - dt / 0.12);
  brdStand(st, b, p, dt);
  brdAir(st, dt);

  if (b.state === 'intro') { if (b.t > 2.7) brdNext(b, 'idle'); }
  else if (b.state === 'calm') { if (b.t > 3) brdNext(b, 'idle'); }
  else if (b.state === 'idle') {
    if (b.t > 1.25 / f) {
      const moves = (def.moves || BRD_MOVES)[ph], m = moves[b.seq % moves.length];
      b.seq++;
      brdStart(st, b, p, m, ph);
    }
  } else if (b.state === 'dizzy') {
    if (b.t > BRD_JAM[ph]) { brdNext(b, 'idle'); emit(st, 'shut', BRD_X, BRD_Y); }
    else if (p.dead <= 0 && b.inv <= 0 && overlap(p.x, p.y, PW, PH, b.x, b.y, b.w, b.h)) {          // his hat will do as well: from below, like any other box
      const up = p.vy < 0;
      if (damageBoss(st, 1)) { p.vy = up ? 50 : -190; p.jumping = false; p.ground = false; emit(st, 'bonk', p.x, p.y - PH); }
    }
  } else if (b.state === 'talk') {                                // the words stand on the board on the far side, drop off it one by one and come at him
    const words = def.taunts[b.taunt % def.taunts.length].split(' '), count = Math.max(3, words.length) + (ph === 2 ? 1 : 0), gap = 0.8 / f;
    if (b.n < count && b.t > 0.75 + b.n * gap) {
      const up = p.y < 104, sd = ph === 2 && b.n % 2 ? -b.sd : b.sd, row = b.n % 3;
      bossBubble(st, def, BRD_X + 76 * sd, 51.5 + 10 * row, 0, b.n);
      const s = st.shots[st.shots.length - 1];
      s.look = 'flapword'; s.wait = 0.34; s.v = -128 * f * sd; s.life = 4;
      s.lane = ph > 0 && b.n === count - 1 ? (up ? 93 : 127) : (b.n % 2 === 0 ? 127 : (up ? 94 : 105));          // later on, the last word is meant for him
      b.n++; emit(st, 'bubble', s.x, s.y, row);
    }
    if (b.t > 0.75 + count * gap + 0.55) { b.taunt++; brdJam(st, b); }
  } else if (b.state === 'rain') {
    if (t0 <= b.wind && b.t > b.wind) {
      for (let i = 0; i < b.z.length; i++) for (let k = 0; k < 4; k++) {
        const to = b.z[i] - 13.5 + k * 9, x = clamp(to, BRD_L + 3, 237 - BRD_L - 3);
        st.shots.push({ type: 'flap', x: x, y: BRD_LOW - 6 + ((i * 3 + k * 5) % 7), vx: (to - x) / BRD_FALL, vy: 12 + ((i + k * 3) % 4) * 6, life: 2, w: 9, h: 5, look: 'flap', n: i * 4 + k });
      }
      emit(st, 'shed', BRD_X, BRD_LOW, b.n);
    }
    if (b.t > b.wind + 0.5) {
      b.n++;
      if (b.n < brdVolleys(ph)) { b.t = 0; b.z = brdZones(b, p, ph, b.n); emit(st, 'rattle', BRD_X, BRD_LOW, b.n); }
      else if (b.t > b.wind + 0.9) brdJam(st, b);
    }
  } else if (b.state === 'ledge') brdLedgeMove(st, b, t0, dt, ph);
  else if (BRD_MORE[b.state]) BRD_MORE[b.state].step(lv, st, b, p, t0, dt, ph);
  else if (b.state === 'planes') {
    const n = ph === 0 ? 2 : 3;
    if (b.n < n && b.t > 0.85 + b.n * 0.5) {
      const d = b.n % 2 ? -b.sd : b.sd, e = makeEnemy(def.summon || 'pplane', clamp(p.x + d * (74 + b.n * 8), 22, 218), 0);
      e.d = -d; e.x0 = e.x; e.k = 0; e.life = 12; e.y0 = 62 - b.n * 5; e.lo = b.n === 1 ? 104 : 126; brdFly(st, e, 0);
      st.ents.push(e); b.n++; emit(st, 'board', e.x, e.y0, b.n);
    }
    if (b.t > 0.85 + n * 0.5 + 0.7) brdNext(b, 'idle');
  } else if (b.state === 'names') {
    const n = 4;
    if (b.n < n && b.t > BRD_RUN + b.n * BRD_GAP) {
      st.shots.push({ type: 'shade', x: BRD_X + (b.n ? 130 : 113) * b.sd, y: 128, vx: -138 * b.sd, vy: 0, life: 2.1, w: 9, h: 16, look: 'himself', n: b.n });
      b.n++; emit(st, 'shade', BRD_X + 116 * b.sd, 128, b.n);
    }
    if (b.t > BRD_RUN + (n - 1) * BRD_GAP + 1.75) brdJam(st, b);
  }
}
// Everything an attack needs to know when it begins. Also used by the test page to look at one of them.
function brdStart(st, b, p, m, ph) {
  brdNext(b, m); b.sd = brdFar(p);
  if (m === 'rain') { b.wind = BRD_RATTLE[ph]; b.z = brdZones(b, p, ph, 0); emit(st, 'rattle', BRD_X, BRD_LOW, 0); }
  else if (BRD_MORE[m]) BRD_MORE[m].start(st, b, p, ph);
  else if (m === 'ledge') { b.li = p.x < BRD_X ? 0 : 1; b.wind = 0; emit(st, 'aim', BRD_LEDGE[b.li], BRD_LOW, b.li); }
  else emit(st, m, BRD_X, BRD_LOW, b.sd);
}

// A short row slides out beside him. Then the floor turns over like a row of flaps, from the far wall, two to four times: up there he
// is out of its way. It shakes, it snaps back, and the bang is what jams the clock.
function brdLedgeMove(st, b, t0, dt, ph) {
  const n = brdWaves(ph), v = 150, end = brdShakeAt(ph), snap = end + BRD_SHAKE;
  if (t0 <= BRD_OUT && b.t > BRD_OUT) emit(st, 'out', BRD_LEDGE[b.li], BRD_LEDGE_Y, b.li);
  if (b.t > BRD_OUT && b.t < snap) b.lo = Math.min(1, b.lo + dt / 0.16);
  if (b.n < n && b.t > BRD_WAVE + b.n * BRD_WGAP[ph]) {
    st.shots.push({ type: 'wave', x: b.li ? -4 : 244, y: 128, vx: b.li ? v : -v, vy: 0, life: 1.7, w: 10, h: 9, look: 'floorflap' });
    b.n++; emit(st, 'turn', b.li ? 8 : 232, 128, b.n);
  }
  if (t0 <= end && b.t > end) emit(st, 'shake', BRD_LEDGE[b.li], BRD_LEDGE_Y, b.li);
  if (b.t > snap) {
    b.lo = Math.max(0, b.lo - dt / 0.12);
    if (b.lo <= 0) { emit(st, 'snap', BRD_LEDGE[b.li], BRD_LOW, b.li); brdJam(st, b); }
  }
}
// The ledge holds him up like any one-way platform, but only while it is out all the way.
function brdStand(st, b, p, dt) {
  const was = b.on;
  b.on = 0;
  if (b.lo < 1 || p.dead > 0 || p.ground || p.vy < 0 || Math.abs(p.x - BRD_LEDGE[b.li]) > (BRD_LEDGE_W + PW) / 2 - 2) return;
  if (p.y < BRD_LEDGE_Y || p.y - p.vy * dt > BRD_LEDGE_Y + 0.5) return;
  const v = p.vy;
  p.y = BRD_LEDGE_Y; p.vy = 0; p.ground = true; p.coyote = PHYS.coyote; st.combo = 0; b.on = 1;
  if (!was && v > 60) emit(st, 'land', p.x, p.y, st.sim ? null : { v: Math.max(v, 155), on: T_ONEWAY });
}
// What is already in the air: words drop to their lane and wait a moment before they fly, flaps tumble, boarding passes swoop.
function brdAir(st, dt) {
  for (let i = 0; i < st.shots.length; i++) {
    const s = st.shots[i];
    if (s.lane !== undefined) { s.y += clamp(s.lane - s.y, -240 * dt, 240 * dt); if (s.wait > 0 && (s.wait -= dt) <= 0) s.vx = s.v; }
    else if (s.type === 'flap') { s.vy += 520 * dt; if (s.y >= 126 && s.life > 0) { s.life = 0; emit(st, 'clack', s.x, 128, s.n); } }
  }
  for (let i = 0; i < st.ents.length; i++) { const e = st.ents[i]; if (e.k !== undefined) brdFly(st, e, dt); }
}
// A paper plane unfolds beside the board, then it swoops: down where he stood, up again, and out. The common floater bobs by itself;
// its own movement is taken out here, so the path is exact and it always looks where it flies.
const BRD_FOLD = 0.55, BRD_ARC = 2.3;                             // seconds it unfolds, seconds from the board down to the floor and up again
function brdSwoop(e, q) { const s = Math.sin(Math.min(q / BRD_ARC, 1) * Math.PI), k = s * s; return e.y0 + (e.lo - e.y0) * k * k; }
function brdFly(st, e, dt) {
  e.k += dt;
  const q = Math.max(0, e.k - BRD_FOLD), x = e.x0 + e.d * 68 * q, y = brdSwoop(e, q) + (q > 0 ? 0 : Math.sin(e.k * 12) * 2);
  if (x < -14 || x > 254) { e.gone = true; return; }
  e.ph = (e.d > 0 ? 0 : Math.PI) - (st.t + PHYS.dt) * 1.1;
  e.ox = x; e.oy = y - Math.sin((st.t + PHYS.dt) * 1.7 + e.ph * 2) * 8;
}

function stepBoardDown(st, b, p, t0, dt) {
  const E = BRD_END, at = (t) => t0 < t && b.t >= t;
  if (at(E.stop)) emit(st, 'stop', BRD_X, BRD_Y);
  if (at(E.wave)) emit(st, 'flapall', BRD_X, 50);
  if (at(E.second)) emit(st, 'ontime', BRD_X, 70);
  if (at(E.light)) emit(st, 'light', BRD_X, 70);
  if (at(E.next)) emit(st, 'next', BRD_X, BRD_Y);
  if (b.t > 0.35) p.face = p.x < BRD_X ? 1 : -1;                  // he cannot look away
  const k = b.t < E.stop ? 1 - b.t / E.stop : (b.t < E.wave ? 0 : 1);          // boarding passes stop in the air as well, and fly on when the board moves
  for (let i = 0; i < st.ents.length; i++) { const e = st.ents[i]; if (e.k !== undefined) brdFly(st, e, dt * k); }
}

BOSS_LOOKS.board = { x: BRD_X, y: BRD_Y, w: BRD_W, h: BRD_H, step: stepBoard, hint: 'WAIT UNTIL IT JAMS.', downFor: BRD_END.over, assets: [] };
HOOKS.board = (m) => { const st = G.scene.st, b = st.boss; brdStart(st, b, st.p, m, bossPhase(b)); };          // the test page looks at one attack at a time
