// ---------------------------------------------------------------------------
// The chest freezer, as a pure simulation. It has a lid, a cord and a temper.
// It hops, and its landings send frost along the floor. It leaps to the other
// end of the room, over his head. It slams its lid until the ceiling lets go of
// its icicles (the last one always falls on itself). It chatters words, and it
// holds its breath until frozen peas come out. Each time it overdoes it the lid
// jams open: steam, warm light, and one throw counts. After every third hit it
// turns its back and sulks. The picture is in 16j_boss_freezer.js. The state
// holds plain numbers only, so bots may copy it.
// ---------------------------------------------------------------------------
const FRZ_X = [45, 195], FRZ_FLOOR = 128, FRZ_EDGE = 12;         // its two places; how close he can come to the walls
const FRZ_W = 58, FRZ_H = 38, FRZ_GAPE = 52;                     // its size, and its height with the lid jammed open
const FRZ_ROOF = 36;                                             // where the tips of the icicles hang
const FRZ_FLY = 0.94, FRZ_ARC = 66;                              // the leap: seconds in the air and how high
const FRZ_MOVES = [['hop', 'words', 'peas', 'cross', 'slam'], ['slam', 'peas', 'words', 'cross', 'hop'], ['cross', 'peas', 'slam', 'hop', 'words']];
const FRZ_TELL = { hop: 0.8, words: 0.85, cross: 0.95, slam: 0.9, peas: 1.15 };          // how long it announces each move, seconds
const FRZ_HOPS = [1, 2, 3], FRZ_PEAS = [2, 2, 3], FRZ_THAW = 7.5;             // small hops in a row, bags of peas, and how long a bag lasts before it is soup
const FRZ_JAM = [2.5, 2.2, 1.95];                                // how long the lid stays jammed, in each third of the fight
const FRZ_SULK = 2.7;                                            // how long it sulks after every third hit
// After the last hit, in seconds: it rattles, its motor dies (hush), a fact is read (card), something under it gives way and the lid falls
// shut (clunk). Nothing for a while. Then the lid rises by itself (lid, open), the picture moves in (push, near), something comes up on the
// steam (dish, up), and its label thaws, first one word, then the year (word, ding).
const FRZ_END = { hush: 1.55, card: 2, walk: 1.75, clunk: 2.35, lid: 3.05, open: 4.25, push: 3.35, near: 4.95, dish: 3.95, up: 5.1, word: 4.95, ding: 5.95, over: 8.4 };          // a key may end it 1.6 s before it is over: by then the year has been read

CHUNKS.arena_freezer = ['...............', '...............', '...............', '...............', '...............', '...............', '...............',
  '.....P.........', '###############', '###############'];
if (!THEMES.walkin || THEMES.walkin === THEMES.bunker) Object.defineProperty(THEMES, 'walkin', { configurable: true, enumerable: true, writable: true, value: Object.assign({}, THEMES.bunker) });          // until its painter delivers
THEMES.walkin.chunk = 'arena_freezer';

function frzGo(b, s, wait) { b.state = s; b.t = 0; b.n = 0; b.wait = wait || 0; }
function frzOther(b) { return b.x > 120 ? FRZ_X[0] : FRZ_X[1]; }
function frzWave(st, x, v, life) { st.shots.push({ type: 'wave', look: 'frost', x: x, y: FRZ_FLOOR, vx: v, vy: 0, life: life, w: 10, h: 9 }); }
function frzWaves(st, b, f) {                                    // both ways; the one toward the near wall soon runs out of floor
  frzWave(st, b.x - 27, -116 * f, Math.max(0.05, (b.x - 28) / (116 * f)));
  frzWave(st, b.x + 27, 116 * f, Math.max(0.05, (VW - 28 - b.x) / (116 * f)));
}
// An icicle hangs, shivers and falls after `wait` seconds; until then it is out of everybody's reach. own: this one is going to land on the freezer.
function frzIcicle(st, x, wait, own) { st.shots.push({ type: 'icicle', look: 'icicle', x: clamp(x, 14, VW - 14), y: -60, vx: 0, vy: 0, life: 9, w: 7, h: 17, wait: wait, full: wait, own: own ? 1 : 0 }); }

function stepFreezer(lv, st, inp, dt, def) {
  const b = st.boss, p = st.p;
  if (p.x < FRZ_EDGE) { p.x = FRZ_EDGE; if (p.vx < 0) p.vx = 0; }              // never half out of the picture
  if (p.x > VW - FRZ_EDGE) { p.x = VW - FRZ_EDGE; if (p.vx > 0) p.vx = 0; }
  if (b.ph === undefined) { b.ph = 0; b.dir = -1; b.wait = 0; b.from = b.x; b.mark = 0; b.was = b.hp; b.walk = 0; }
  if (b.inv > 0) b.inv -= dt;
  if (b.flash > 0) b.flash -= dt;
  const t0 = b.t;
  b.t += dt;
  if (b.state === 'down') { stepFreezerDown(st, b, p, t0, dt); return; }
  stepFreezerAir(st, b, dt, (lv.toss || TOSS).g);
  if (b.hp < b.was) { b.was = b.hp; frzGo(b, 'hurt'); }                       // damageBoss made it idle: first it has to take that in
  const ph = b.ph, f = [1, 1.12, 1.24][ph];

  if (b.state === 'intro') { if (b.t > 2.7) frzGo(b, 'idle'); }
  else if (b.state === 'idle') { if (b.t > 1.45 / f) frzPick(st, b, f); }
  else if (b.state === 'hurt') {
    if (b.t > 0.85) { const q = bossPhase(b); if (q !== ph) { b.ph = q; b.seq = 0; b.dir = b.x > 120 ? 1 : -1; frzGo(b, 'sulk'); emit(st, 'sulk', b.x, 90, q); } else frzGo(b, 'idle'); }
  } else if (b.state === 'sulk') {                                            // face to the wall. Then it has had enough of that
    if (t0 <= FRZ_SULK - 0.75 && b.t > FRZ_SULK - 0.75) { b.dir = b.x > 120 ? -1 : 1; emit(st, 'phase', b.x, 90, ph); }
    if (b.t > FRZ_SULK) { frzGo(b, 'idle'); b.t = 0.5; }
  } else if (b.state === 'dizzy') { if (b.t > FRZ_JAM[ph]) { frzGo(b, 'idle'); emit(st, 'shut', b.x, b.y - FRZ_H); } }
  else if (b.state === 'words') {
    const words = def.taunts[b.taunt % def.taunts.length].split(' '), count = Math.max(3, words.length) + (ph === 2 ? 1 : 0), gap = 0.8 / f;
    if (b.n < count && b.t > b.wait + b.n * gap) {
      const low = ph === 0 ? b.n % 2 === 0 : (ph === 1 ? b.n % 3 !== 1 : b.n % 3 !== 0);          // along the floor: jump. Over his hat: stay down
      bossBubble(st, def, b.x + b.dir * 24, b.y - 30, b.dir * 124 * f, b.n);
      const s = st.shots[st.shots.length - 1]; s.lane = low ? 127 : 101; s.look = 'frzword';
      b.n++; emit(st, 'bubble', b.x + b.dir * 24, b.y - 34);
    }
    if (b.t > b.wait + count * gap + 0.4) { b.taunt++; frzJam(st, b); }
  } else if (b.state === 'hop') {
    const hops = FRZ_HOPS[ph];
    if (!b.air) {
      if (b.t > b.wait) { if (b.n < hops) { b.air = true; b.vy = -238; emit(st, 'bossjump', b.x, b.y, 0); } else frzJam(st, b); }
    } else {
      b.vy += 900 * dt; b.y += b.vy * dt;
      if (b.y >= FRZ_FLOOR) { frzLand(st, b, f); b.wait = b.n < hops ? 0.42 / f : 0.6; }
    }
  } else if (b.state === 'cross') {
    const leaps = ph === 2 ? 2 : 1;                                           // in the last third it comes straight back
    if (!b.air) {
      if (b.t > b.wait) { if (b.n < leaps) { b.air = true; b.t = 0; b.from = b.x; emit(st, 'bossjump', b.x, b.y, 1); } else frzJam(st, b); }
    } else {
      const k = Math.min(1, b.t / FRZ_FLY), q = 2 * Math.pow(k, 1.3) - 1;     // it hangs up there, then it drops
      b.x = lerp(b.from, b.mark, k); b.y = FRZ_FLOOR - FRZ_ARC * (1 - q * q);
      if (k > 0.55) b.dir = b.mark < 120 ? 1 : -1;
      if (k >= 1) {
        b.x = b.mark; frzLand(st, b, f); b.wait = 0.6;
        if (ph === 2) { frzIcicle(st, p.x, 0.62); frzIcicle(st, p.x + (p.x > 120 ? -40 : 40), 0.8); }          // the ceiling has had enough, too
        if (b.n < leaps) { b.mark = frzOther(b); b.wait = 0.95; emit(st, 'tell', b.x, b.y, 'cross'); }
      }
    }
  } else if (b.state === 'slam') {
    if (t0 <= b.wait && b.t > b.wait) {
      b.n = 1; b.wait2 = b.wait + frzShake(st, b, p, ph, f);
      emit(st, 'slam', b.x, b.y - FRZ_H);
    }
    if (b.n === 2) frzJam(st, b);                                             // that was its own icicle, on its own lid
    else if (b.n === 1 && b.t > b.wait2 + 1) frzJam(st, b);
  } else if (b.state === 'peas') {
    const count = FRZ_PEAS[ph], gap = 0.24;
    if (b.n < count && b.t > b.wait + b.n * gap) {
      const e = makeEnemy(def.summon || 'peas', b.x + b.dir * 22, b.y - 30);
      e.air = true; e.dir = b.dir; e.vx = b.dir * (62 + b.n * 34); e.vy = -190 - b.n * 26; e.life = FRZ_THAW;
      st.ents.push(e); b.n++; emit(st, 'spit', b.x + b.dir * 24, b.y - 32, b.dir);
    }
    if (b.t > b.wait + count * gap + 0.75) frzGo(b, 'idle');
  }

  // its body. The lid throws him off; everything else about it is just cold and heavy, unless it is jammed: then it only stands in the way.
  // Whatever happens, he ends up on the open side.
  b.h = b.state === 'dizzy' ? FRZ_GAPE : FRZ_H;
  if (p.dead <= 0 && overlap(p.x, p.y, PW, PH, b.x, b.y, b.w, b.h)) {
    const side = b.air ? (p.x < b.x ? -1 : 1) : (b.x > 120 ? -1 : 1);
    if (p.y < b.y - 25) {
      if (!damageBoss(st, 1)) emit(st, 'lidhop', p.x, p.y);
      p.vy = -255; p.jumping = false; p.ground = false; p.vx = side * 95;
      emit(st, 'stomp', p.x, b.y - b.h, st.sim ? null : { type: 'boss', combo: 0, dir: p.face });
    } else if (b.state === 'dizzy') { if (p.vx * side < 0) p.vx = 0; p.x += side * 150 * dt; }
    else hurtPlayer(lv, st, 1, p.x - side, 'boss');
  }
}

// The next move. No second helping of peas while the first is still about.
function frzPick(st, b, f) {
  const moves = FRZ_MOVES[b.ph];
  let m = moves[b.seq++ % moves.length];
  if (m === 'peas' && st.ents.length > 1) m = moves[b.seq++ % moves.length];
  frzGo(b, m, FRZ_TELL[m] / f);
  if (m === 'cross') b.mark = frzOther(b);
  emit(st, 'tell', b.x, b.y, m);
}
function frzJam(st, b) { frzGo(b, 'dizzy'); emit(st, 'dizzy', b.x, b.y - 50); }
function frzLand(st, b, f) { b.y = FRZ_FLOOR; b.vy = 0; b.air = false; b.t = 0; b.n++; frzWaves(st, b, f); emit(st, 'quake', b.x, b.y); }
// The slam shakes icicles loose: one over his head, the others where he might step. In the last third they come down in a row, from his
// side towards the freezer. The very last falls on its own lid. Returns when that one lands.
function frzShake(st, b, p, ph, f) {
  const wait = 0.95 / f, lo = b.x > 120 ? 14 : FRZ_X[0] + 48, hi = b.x > 120 ? FRZ_X[1] - 48 : VW - 14;
  let last = wait;
  if (ph < 2) {
    const n = ph === 0 ? 3 : 4, gap = 40, x0 = clamp(p.x, lo, hi);
    let k = 0;
    for (let i = 0; i < 9 && k < n; i++) {
      const x = x0 + (i % 2 ? 1 : -1) * ((i + 1) >> 1) * gap;                 // 0, +1, -1, +2, -2 ...
      if (x < lo - 4 || x > hi + 4) continue;
      frzIcicle(st, x, wait + k * 0.12); last = wait + k * 0.12; k++;
    }
  } else {
    const d = b.x > 120 ? 1 : -1, x0 = b.x > 120 ? lo : hi, n = 4, gap = Math.abs(hi - lo) / (n - 0.6);
    for (let i = 0; i < n; i++) { frzIcicle(st, x0 + d * i * gap, wait + i * 0.2); last = wait + i * 0.2; }
  }
  frzIcicle(st, b.x + b.dir * 9, last + 0.42, true);
  return last + 0.42 + 0.5;
}
// Whatever is in the air already: words sink to their lane, icicles let go, peas thaw.
function stepFreezerAir(st, b, dt, g) {
  for (let i = 0; i < st.shots.length; i++) {
    const s = st.shots[i];
    if (s.type === 'paper' && !s.aim) {                              // NOW means now: with the lid stuck open his arm reaches it from the far wall too
      s.aim = 1;
      const dx = b.x - s.x, T = Math.abs(dx) / 210;
      if (b.state === 'dizzy' && dx * s.vx > 0 && Math.abs(dx) > 62) { s.vx = dx / T; s.vy = (b.y - FRZ_H * 0.7 - s.y) / T - g * T / 2; }
      continue;
    }
    if (s.lane !== undefined) s.y += clamp(s.lane - s.y, -165 * dt, 165 * dt);
    else if (s.type === 'icicle') {
      if (s.wait > 0) { s.wait -= dt; if (s.wait <= 0) { s.y = FRZ_ROOF; emit(st, 'letgo', s.x, s.y); } continue; }
      s.vy = Math.min(420, s.vy + 780 * dt);
      if (s.own ? s.y >= b.y - FRZ_H : s.y >= FRZ_FLOOR) {
        if (s.own) { s.y = b.y - FRZ_H; if (b.state === 'slam') b.n = 2; }
        s.life = 0; emit(st, 'shatter', s.x, s.own ? s.y : FRZ_FLOOR, s.own);
      }
    }
  }
  for (let i = 0; i < st.ents.length; i++) {
    const e = st.ents[i];
    if (e.life > 0 && e.kind === 'hopper' && !e.gone) { e.life -= dt; if (e.life <= 0) frzThaw(st, e); }
  }
}
function frzThaw(st, e) { e.gone = true; emit(st, 'poof', e.x, e.y - 5, st.sim ? null : { type: e.type, kind: e.kind, y: e.y, face: e.dir || 1, dir: 1, by: 'fade' }); }

function stepFreezerDown(st, b, p, t0, dt) {
  const E = FRZ_END, at = (t) => t0 < t && b.t >= t, side = b.x > 120 ? -1 : 1;
  if (t0 === 0) { b.dir = side; b.h = FRZ_H; b.was = 0; for (let i = 0; i < st.ents.length; i++) if (!st.ents[i].gone) frzThaw(st, st.ents[i]); }
  if (at(E.hush)) emit(st, 'hush', b.x, 100);
  if (at(E.card)) emit(st, 'lastcard', b.x, 100);
  if (at(E.clunk)) emit(st, 'clunk', b.x, 92);
  if (at(E.lid)) emit(st, 'lidup', b.x, 92);
  if (at(E.dish)) emit(st, 'dish', b.x, 80);
  if (at(E.ding)) emit(st, 'ding', b.x, 70);
  b.walk = 0;
  if (!p.ground || b.t < 0.4) return;
  const to = b.x + side * 48, d = to - p.x;                                   // he comes closer, or makes room for the lid
  p.face = -side;
  if (b.t > E.walk && Math.abs(d) > 1) { const v = clamp(Math.abs(d) / Math.max(0.25, E.lid + 0.3 - b.t), 26, 84) * dt; p.x += clamp(d, -v, v); b.walk = d * side < 0 ? 1 : -1; }
}

BOSS_LOOKS.freezer = { x: FRZ_X[1], y: FRZ_FLOOR, w: FRZ_W, h: FRZ_H, step: stepFreezer, hint: 'WAIT FOR THE LID.', downFor: FRZ_END.over, assets: ['boss_freezer', 'reveal_lasagna', 'scene_basement'] };
