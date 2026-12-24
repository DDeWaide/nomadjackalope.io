// ---------------------------------------------------------------------------
// The last door, as a pure simulation: a vault door with one eye and very good
// manners. Its words fly out of it, it stamps the floor with two pistons, it
// sends for help, it scans him, and each time it apologizes so hard that the
// eye jams open. Then he throws. The picture is in 04_theme_vault.js and
// 16i_boss_door.js. The state holds plain numbers only, so bots may copy it.
// ---------------------------------------------------------------------------
const DOOR_X = 162.5, DOOR_Y = 68, DOOR_ROPE = 148;              // the middle of the eye, and where the velvet rope stops him
const DOOR_PIST = [58, 132], DOOR_PORT = [88, 61];               // the two pistons; the porthole the orbs come out of
const DOOR_MOVES = [['bubbles', 'germs', 'stomp', 'bubbles', 'stomp'], ['germs', 'bubbles', 'scan', 'stomp', 'bubbles', 'stomp'], ['scan', 'germs', 'stomp', 'bubbles', 'scan', 'bubbles', 'stomp']];
const DOOR_STARE = [2.2, 1.9, 1.65];                             // how long the eye stays jammed open, in each third of the fight
const DOOR_FALL = 0.09, DOOR_REST = 0.34, DOOR_RISE = 0.34;      // a piston: down, stays, up again
// After the last hit, in seconds: it says it is updating, it dies, ten bolts draw back, a fact is read, it rolls aside,
// he walks up to the light, and the picture moves in.
const DOOR_END = { update: 0.9, dead: 3.6, bolts: 4.2, bolt: 0.25, card: 6.95, roll: 7.15, open: 10, walk: 9.7, push: 12.1, over: 13.7 };

CHUNKS.arena_door = ['...............', '...............', '...............', '...............', '...............', '...............',
  '.....===.......', '..P............', '###############', '###############'];
if (!THEMES.vault) THEMES.vault = {};
THEMES.vault.chunk = 'arena_door';

function doorWave(st, x, v, life) { st.shots.push({ type: 'wave', x: x, y: 128, vx: v, vy: 0, life: life, w: 10, h: 9 }); }
// How far piston i is out, 0..1, and whether it is about to come down.
function doorPiston(b, i) {
  if (b.state !== 'stomp' || !(b.who & (1 << i))) return 0;
  const w = b.wind;
  if (b.t < w) return 0.06 * Math.min(1, b.t / 0.2);
  if (b.t < w + DOOR_FALL) return 0.06 + 0.94 * (b.t - w) / DOOR_FALL;
  return b.t < w + DOOR_FALL + DOOR_REST ? 1 : Math.max(0, 1 - (b.t - w - DOOR_FALL - DOOR_REST) / DOOR_RISE);
}
function doorSlams(ph) { return ph === 0 ? [2] : (ph === 1 ? [2, 1] : [3, 2]); }          // which pistons, one entry per blow: 1 left, 2 right, 3 both

function stepDoor(lv, st, inp, dt, def) {
  const b = st.boss, p = st.p;
  if (p.x > DOOR_ROPE) { p.x = DOOR_ROPE; if (p.vx > 0) p.vx = 0; }
  if (p.x < 13) { p.x = 13; if (p.vx < 0) p.vx = 0; }              // never half out of the picture
  if (b.ph === undefined) { b.ph = 0; b.who = 0; b.wind = 0; b.hitn = 0; b.sx = 0; b.sd = 0; b.sn = 0; b.stare = 0; b.walk = 0; }
  if (b.inv > 0) b.inv -= dt;
  if (b.flash > 0) b.flash -= dt;
  const t0 = b.t;
  b.t += dt;
  if (b.state === 'down') { stepDoorDown(st, b, p, t0, dt); return; }
  const ph = bossPhase(b), f = [1, 1.13, 1.26][ph];
  if (ph !== b.ph) { b.ph = ph; b.seq = 0; b.state = 'calm'; b.t = 0; emit(st, 'phase', DOOR_X, DOOR_Y, ph); }
  // what is already in the air: words sink to their lane, orbs take their places
  for (let i = 0; i < st.shots.length; i++) { const s = st.shots[i]; if (s.lane !== undefined) s.y += clamp(s.lane - s.y, -165 * dt, 165 * dt); }
  for (let i = 0; i < st.ents.length; i++) { const e = st.ents[i]; if (e.tx !== undefined) { const k = Math.min(1, dt * 1.7); e.ox += (e.tx - e.ox) * k; e.oy += (e.ty - e.oy) * k; } }

  if (b.state === 'intro') { if (b.t > 2.6) doorNext(b, 'idle'); }
  else if (b.state === 'calm') { if (b.t > 2) doorNext(b, 'idle'); }
  else if (b.state === 'idle') {
    if (b.t > 1.4 / f) {
      const moves = DOOR_MOVES[ph];
      let m = moves[b.seq % moves.length];
      b.seq++;
      if (m === 'germs' && st.ents.length > 2) { m = moves[b.seq % moves.length]; b.seq++; }
      doorNext(b, m);
      if (m === 'stomp') { b.who = doorSlams(ph)[0]; b.wind = 0.78 / f; emit(st, 'piston', b.who & 2 ? DOOR_PIST[1] : DOOR_PIST[0], 30, b.who); }
      else if (m === 'scan') { b.sx = 142; b.sd = -1; b.sn = 0; emit(st, 'aim', 142, 120); }
    }
  } else if (b.state === 'dizzy') { if (b.t > DOOR_STARE[ph]) { doorNext(b, 'idle'); emit(st, 'shut', DOOR_X, DOOR_Y); } }
  else if (b.state === 'bubbles') {
    const words = def.taunts[b.taunt % def.taunts.length].split(' '), count = Math.max(3, words.length) + (ph === 2 ? 1 : 0), gap = 0.74 / f;
    if (b.n < count && b.t > 0.6 + b.n * gap) {
      const up = p.y < 104, lane = b.n % 2 === 0 ? 127 : (up ? 95 : 105);
      bossBubble(st, def, 140, 76, -126 * f, b.n);
      st.shots[st.shots.length - 1].lane = ph > 0 && b.n === count - 1 ? (up ? 93 : 127) : lane;          // later on, the last word is meant for him
      b.n++; emit(st, 'bubble', 146, 72);
    }
    if (b.t > 0.6 + count * gap + 0.45) { b.taunt++; doorJam(st, b); }
  } else if (b.state === 'stomp') {
    const w = b.wind, list = doorSlams(ph);
    for (let i = 0; i < 2; i++) {
      if (!(b.who & (1 << i))) continue;
      const px = DOOR_PIST[i];
      if (p.dead <= 0 && b.t > w && b.t < w + DOOR_FALL + 0.08 && Math.abs(p.x - px) < 22 && p.y - PH < 20 + 108 * doorPiston(b, i)) hurtPlayer(lv, st, 1, px + (p.x < px ? 1 : -1), 'piston');
    }
    if (t0 <= w + DOOR_FALL && b.t > w + DOOR_FALL) {
      if (b.who & 2) { doorWave(st, DOOR_PIST[1] - 18, -114 * f, 2.6); }
      if (b.who & 1) { doorWave(st, DOOR_PIST[0] + 18, 114 * f, 0.72); doorWave(st, DOOR_PIST[0] - 18, -114 * f, 0.7); }
      emit(st, 'slam', b.who === 1 ? DOOR_PIST[0] : DOOR_PIST[1], 128, b.who);
    }
    if (b.t > w + DOOR_FALL + DOOR_REST + DOOR_RISE) {
      b.n++;
      if (b.n < list.length) { b.who = list[b.n]; b.wind = 0.62 / f; b.t = 0; emit(st, 'piston', b.who & 2 ? DOOR_PIST[1] : DOOR_PIST[0], 30, b.who); } else doorJam(st, b);
    }
  } else if (b.state === 'germs') {
    if (b.n === 0 && b.t > 0.55) {
      const n = ph === 0 ? 2 : 3, at = [[46, 84], [112, 58], [84, 96]];
      for (let i = 0; i < n; i++) { const e = makeEnemy(def.summon || 'orb', DOOR_PORT[0], DOOR_PORT[1]); e.tx = at[i][0] + ((b.seq * 17) % 16) - 8; e.ty = at[i][1]; e.life = 7; st.ents.push(e); }
      b.n = 1; emit(st, 'summon', DOOR_PORT[0], DOOR_PORT[1]);
    }
    if (b.t > 1.7) doorNext(b, 'idle');
  } else if (b.state === 'scan') {                                // a low wall of light runs along the floor; in the last third it comes back
    const tell = b.sn === 0 ? 1.05 : 0.42, v = 92 * f;
    if (t0 <= tell && b.t > tell) emit(st, 'scan', b.sx, 122, b.sd);
    if (b.t > tell) {
      b.sx += b.sd * v * dt;
      if (p.dead <= 0 && Math.abs(p.x - b.sx) < 6.5 && p.y > 128 - 14) hurtPlayer(lv, st, 1, b.sx, 'laser');
      if (b.sx < 3 || b.sx > 146) { b.sn++; if (ph === 2 && b.sn < 2) { b.sd = -b.sd; b.sx = clamp(b.sx, 4, 145); b.t = 0; } else if (ph === 2) doorJam(st, b); else doorNext(b, 'idle'); }      // the first scans are a rule to learn, not a chance
    }
  }
}
function doorNext(b, s) { b.state = s; b.t = 0; b.n = 0; b.who = 0; }
function doorJam(st, b) { doorNext(b, 'dizzy'); emit(st, 'dizzy', DOOR_X, DOOR_Y - 20); }        // it is so sorry that the lids spring open

function stepDoorDown(st, b, p, t0, dt) {
  const E = DOOR_END, at = (t) => t0 < t && b.t >= t;
  if (at(E.update)) emit(st, 'update', DOOR_X, DOOR_Y);
  if (at(E.dead)) emit(st, 'dead', DOOR_X, DOOR_Y);
  for (let i = 0; i < 10; i++) if (at(E.bolts + i * E.bolt)) emit(st, 'bolt', DOOR_X, DOOR_Y, i);
  if (at(E.card)) emit(st, 'lastcard', DOOR_X, DOOR_Y);
  if (at(E.roll)) emit(st, 'roll', DOOR_X, 128);
  if (at(E.open)) emit(st, 'open', DOOR_X, DOOR_Y);
  if (at(E.push)) emit(st, 'push', DOOR_X, DOOR_Y);
  b.walk = 0;
  if (b.t > 0.35) p.face = 1;                                     // he cannot look away
  if (b.t > E.walk && b.t < E.push && p.ground && p.x < 144) { p.x = Math.min(144, p.x + 36 * dt); b.walk = 1; }
}

BOSS_LOOKS.door = { x: DOOR_X, y: 98, w: 44, h: 60, step: stepDoor, hint: 'WAIT UNTIL IT STARES.', downFor: DOOR_END.over, assets: ['boss_door'] };
