// ---------------------------------------------------------------------------
// The other eye, as a pure simulation: a wall of nine screens, and he is on
// all of them. One screen at a time opens an eye and sweeps the floor with its
// light. A roll of tape that hits the open eye shuts that screen for good. In
// between, the wall throws its words, sends an orb, or puts a third of the
// floor under current. The bottom row goes first, then the top row; the last
// three pass one eye around among them. The picture is in 16k_boss_screens.js.
// The state holds plain numbers only, so bots may copy it.
// ---------------------------------------------------------------------------
// The nine screens, in units, bottom-centre like every other box. The painter's json says where they hang.
const SCR = [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => {
  const r = Assets.rect('arena_eyes', 's' + i) || [98 + (i % 3) * 100, 34 + Math.floor(i / 3) * 63, 84, 54];
  return { px: r, x: (r[0] + r[2] / 2) / S, y: (r[1] + r[3]) / S, w: r[2] / S, h: r[3] / S };
});
const SCR_GROUPS = [[7, 8, 6], [1, 2, 0], [5, 3, 4]];            // who may open an eye in each third of the fight; one that was missed goes to the back
const SCR_MOVES = [['bubbles', 'eye', 'germs', 'eye'], ['shock', 'eye', 'bubbles', 'eye', 'germs', 'shock', 'eye'], ['shock', 'eye', 'bubbles', 'eye', 'germs', 'shock', 'bubbles', 'eye']];
const SCR_AIM = [0.62, 0.56, 0.5], SCR_WARM = 0.72;               // the lid trembles, then the eye is open (and can be hit), then its light gets hot
const SCR_SWEEP = [68, 86, 96], SCR_PASS = [1, 2, 2];            // how fast the light runs along the floor, and how often
const SCR_POOL = 8, SCR_LOW = 14;                                // half the width of the hot spot, and how high it reaches
const SCR_STAY = 1.55, SCR_HOP = 0.42;                           // the last three: how long the eye stays on one screen, and how long it is on its way
const SCR_ZAP = 0.3, SCR_THIRD = VW / 3;                         // how long the current is on, and how wide a third of the floor is
const SCR_ARM = 56, SCR_REACH = 140;                             // how far up and how far across he can throw a roll and still hit what he looks at
// After the last hit, in seconds: it goes dark, it will not stay dark, the tape lets go, a fact is read, the picture clears,
// he walks up to it, and the picture moves in.
const SCR_END = { dark: 0.55, back: 1.45, walk: 1.7, peel: 2.0, card: 3.0, clear: 3.25, push: 4.9, near: 6.3, over: 11 };

CHUNKS.arena_screens = ['...............', '...............', '...............', '...............', '...............', '...............',
  '===.........===', '.....P.........', '###############', '###############'];
['eyes', 'copies'].forEach((n) => { (THEMES[n] = THEMES[n] || {}).chunk = 'arena_screens'; });

function scrDark(b, i) { return !!(b.dark & (1 << i)); }
function scrLeft(b) { let n = 0; for (let i = 0; i < 9; i++) if (!scrDark(b, i)) n++; return n; }
// The next screen to open its eye: the first group with a screen alive, one after the other. not: the one it is leaving.
function scrPick(b, not) {
  for (let k = 0; k < 3; k++) {
    const g = SCR_GROUPS[k];
    let only = -1;
    for (let i = 0; i < 3; i++) { const q = g[(b.oi + i) % 3]; if (scrDark(b, q)) continue; if (q !== not) { b.oi = (b.oi + i + 1) % 3; return q; } only = q; }
    if (only >= 0) return only;
  }
  return 4;
}
function scrAim(b, i) { const q = SCR[i]; b.x = q.x; b.y = q.y + 2; b.w = q.w + 4; b.h = q.h + 4; }      // tape counts anywhere on the glass, and a little beyond
function scrOff(b) { b.w = b.h = 0; b.y = -200; }
function scrNext(b, s) { b.state = s; b.t = 0; b.n = 0; b.zone = 0; if (s !== 'dizzy') { scrOff(b); if (s !== 'aim') b.eye = -1; } }
function scrThird(x) { return clamp(Math.floor(x / SCR_THIRD), 0, 2); }
// He has practised on cameras: with an open eye ahead of him the roll goes there, if his arm reaches that high. The top row is
// too high from the floor: it takes a ledge or a jump.
function scrThrow(lv, b, p, s) {
  s.aim = 1;
  if (b.state !== 'dizzy' || b.hop > 0) return;
  const q = SCR[b.eye], G2 = (lv.toss || TOSS).g, dx = q.x - s.x, up = s.y - 3 - (q.y - q.h / 2);
  if (dx * p.face < -8 || Math.abs(dx) > SCR_REACH || up > SCR_ARM) return;
  const T = clamp(Math.max(Math.abs(dx) / 210, Math.sqrt(2 * Math.max(0, up) / G2)), 0.2, 0.6);
  s.vx = dx / T; s.vy = -up / T - G2 * T / 2;
}

function stepScreens(lv, st, inp, dt, def) {
  const b = st.boss, p = st.p;
  if (p.x < 13) { p.x = 13; if (p.vx < 0) p.vx = 0; }             // never half out of the picture
  if (p.x > VW - 13) { p.x = VW - 13; if (p.vx > 0) p.vx = 0; }
  if (b.ph === undefined) { b.ph = 0; b.dark = 0; b.eye = -1; b.from = -1; b.was = b.hp; b.oi = 0; b.bx = 0; b.bd = 1; b.pass = 0; b.stay = 0; b.hop = 0; b.zone = 0; b.wind = 0; b.side = 1; b.last = -1; b.walk = 0; scrOff(b); }
  if (b.inv > 0) b.inv -= dt;
  if (b.flash > 0) b.flash -= dt;
  if (b.hp < b.was) {                                             // the tape found the eye a moment ago (stepShots)
    b.was = b.hp;
    if (b.state === 'down') { b.last = b.eye; if (def.moves) copyHome(st, b); scrOff(b); emit(st, 'last', SCR[b.last].x, SCR[b.last].y - 14, b.last); return; }
    b.dark |= 1 << b.eye; emit(st, 'taped', SCR[b.eye].x, SCR[b.eye].y - 14, b.eye);
    scrNext(b, 'idle'); b.t = -0.35;
  }
  const t0 = b.t;
  b.t += dt;
  if (b.state === 'down') { stepScreensDown(st, b, p, t0, dt); return; }
  const ph = bossPhase(b), f = [1, 1.12, 1.24][ph];
  if (ph !== b.ph) { if (def.moves) copyHome(st, b); b.ph = ph; b.seq = 0; b.oi = 0; scrNext(b, 'calm'); emit(st, 'phase', 120, 60, ph); }
  // what is already in the air: words sink to their lane, orbs take their places
  for (let i = 0; i < st.shots.length; i++) { const s = st.shots[i]; if (s.lane !== undefined) s.y += clamp(s.lane - s.y, -240 * dt, 240 * dt); else if (s.type === 'paper' && !s.aim) scrThrow(lv, b, p, s); }
  for (let i = 0; i < st.ents.length; i++) { const e = st.ents[i]; if (e.tx !== undefined) { const k = Math.min(1, dt * 1.7); e.ox += (e.tx - e.ox) * k; e.oy += (e.ty - e.oy) * k; } }

  if (def.moves) copyStep(lv, st, b, p, dt, ph);                   // one of the nine may be out (08l_copy_sim.js)

  if (b.state === 'intro') { if (b.t > 2.7) scrNext(b, 'idle'); }
  else if (b.state === 'calm') { if (b.t > 2) scrNext(b, 'idle'); }
  else if (b.state === 'idle') {
    if (b.t > 1.05 / f) {
      const moves = (def.moves || SCR_MOVES)[ph];
      let m = moves[b.seq % moves.length];
      b.seq++;
      if ((m === 'germs' && st.ents.length > 1) || (m === 'copy' && b.cl > 0)) { m = moves[b.seq % moves.length]; b.seq++; }
      if (m === 'eye') {
        scrNext(b, 'aim'); b.eye = scrPick(b, -1); b.bd = p.x < VW / 2 ? -1 : 1; b.bx = b.bd < 0 ? VW - 8 : 8; b.pass = 0;       // the light starts on the far side
        emit(st, 'aim', b.bx, 128, b.eye);
      } else {
        scrNext(b, m);
        if (m === 'bubbles') { b.side = p.x < VW / 2 ? 1 : -1; emit(st, 'words', 120, 60, b.taunt); }
        else if (m === 'shock') scrCharge(st, b, p, ph, (ph === 2 ? 1.28 : 1.12) / f);
        else if (m === 'copy') emit(st, 'copysoon', 120, 60, b.co);
      }
    }
  } else if (b.state === 'aim') {
    if (b.t > SCR_AIM[ph]) { scrNext(b, 'dizzy'); scrAim(b, b.eye); b.stay = SCR_STAY + 0.2; b.hop = 0; emit(st, 'dizzy', SCR[b.eye].x, SCR[b.eye].y - 14, b.eye); }
  } else if (b.state === 'dizzy') stepScreensEye(lv, st, b, p, t0, dt, ph);
  else if (b.state === 'bubbles') {
    const words = def.taunts[b.taunt % def.taunts.length].split(' '), count = Math.max(3, words.length) + (ph === 2 ? 1 : 0), gap = 0.76 / f;
    if (b.n < count && b.t > 0.85 + b.n * gap) {
      const up = p.y < 104, lane = b.n % 2 === 0 ? 127 : (up ? 95 : 105), q = SCR[(b.n % Math.max(2, words.length)) * 3 % 9 + (b.side > 0 ? 2 : 0)];
      bossBubble(st, def, q.x + b.side * 25, q.y - 8, -122 * f * b.side, b.n);                              // from the far edge of the wall
      st.shots[st.shots.length - 1].lane = ph > 0 && b.n === count - 1 ? (up ? 93 : 127) : lane;          // later on, the last word is meant for him
      b.n++; emit(st, 'bubble', q.x, q.y - 14, b.n - 1);
    }
    if (b.t > 0.85 + count * gap + 0.2) { b.taunt++; scrNext(b, 'idle'); }
  } else if (b.state === 'germs') {
    if (b.n === 0 && b.t > 0.75) {
      const n = ph === 0 ? 1 : 2, s = p.x < VW / 2 ? 1 : -1, at = [[s * 58, 82], [-s * 44, 62]];
      let q = b.seq % 2 ? 3 : 5;
      for (let i = 0; i < n; i++) {                                  // out of a screen that is still alive
        for (let k = 0; k < 9 && scrDark(b, q); k++) q = (q + 2) % 9;
        const e = makeEnemy(def.summon || 'orb', SCR[q].x, SCR[q].y - 8);
        e.tx = clamp(p.x + at[i][0], 24, VW - 24); e.ty = at[i][1]; e.life = 7; st.ents.push(e); emit(st, 'summon', SCR[q].x, SCR[q].y - 14, q); q = (q + 2) % 9;
      }
      b.n = 1;
    }
    if (b.t > 1.7) scrNext(b, 'idle');
  } else if (b.state === 'copy') {
    if (b.n === 0 && b.t > 0.7) { b.n = 1; copyOut(st, b, p, ph); }
    if (b.t > 1.5) scrNext(b, 'idle');
  } else if (b.state === 'shock') {
    const w = b.wind;
    if (t0 <= w && b.t > w) emit(st, 'zap', 120, 128, b.zone);
    if (b.t > w && b.t < w + SCR_ZAP && p.dead <= 0 && p.y > 128 - 7 && (b.zone & (1 << scrThird(p.x)))) hurtPlayer(lv, st, 1, (scrThird(p.x) + 0.5) * SCR_THIRD, 'zap');
    if (b.t > w + SCR_ZAP + 0.3) { b.n++; if (b.n < ph) { const n = b.n; b.t = 0; scrCharge(st, b, p, ph, 1.14 / f); b.n = n; } else scrNext(b, 'idle'); }          // in the last third it comes twice
  }
}
// The floor under him lights up; in the last third of the fight also the third beside it, so that only one place is left (or a ledge, or a jump).
function scrCharge(st, b, p, ph, wind) {
  const c = scrThird(p.x);
  b.zone = 1 << c; b.wind = wind;
  if (ph === 2) b.zone |= 1 << (c === 1 ? (p.x < VW / 2 ? 0 : 2) : 1);
  emit(st, 'charge', 120, 128, b.zone);
}
// An open eye: its light warms up, runs along the floor, comes back. Whoever stands in the hot spot has been seen.
function stepScreensEye(lv, st, b, p, t0, dt, ph) {
  if (t0 <= SCR_WARM && b.t > SCR_WARM) emit(st, 'sweep', b.bx, 124, b.bd);
  if (b.t > SCR_WARM) {
    b.bx += b.bd * SCR_SWEEP[ph] * dt;
    if (p.dead <= 0 && Math.abs(p.x - b.bx) < SCR_POOL && p.y > 128 - SCR_LOW) hurtPlayer(lv, st, 1, b.bx - b.bd, 'beam');
    if (b.bx < 5 || b.bx > VW - 5) {
      b.pass++;
      if (b.pass >= SCR_PASS[ph]) { const e = b.eye; scrNext(b, 'idle'); emit(st, 'shut', SCR[e].x, SCR[e].y - 14, e); return; }
      b.bd = -b.bd; b.bx = clamp(b.bx, 6, VW - 6); emit(st, 'turn', b.bx, 124, b.bd);
    }
  }
  if (ph < 2) return;
  if (b.hop > 0) { b.hop -= dt; if (b.hop <= 0) { b.hop = 0; b.stay = SCR_STAY; scrAim(b, b.eye); emit(st, 'arrive', SCR[b.eye].x, SCR[b.eye].y - 14, b.eye); } }
  else if ((b.stay -= dt) <= 0) { b.from = b.eye; b.eye = scrPick(b, b.eye); b.hop = SCR_HOP; scrOff(b); emit(st, 'hop', SCR[b.eye].x, SCR[b.eye].y - 14, [b.from, b.eye]); }
}

function stepScreensDown(st, b, p, t0, dt) {
  const E = SCR_END, at = (t) => t0 < t && b.t >= t, q = SCR[b.last < 0 ? 4 : b.last];
  if (at(E.dark)) emit(st, 'dead', q.x, q.y - 14, b.last);
  if (at(E.back)) emit(st, 'back', q.x, q.y - 14, b.last);
  if (at(E.peel)) emit(st, 'peel', q.x, q.y - 14, b.last);
  if (at(E.card)) emit(st, 'lastcard', q.x, q.y);
  if (at(E.clear)) emit(st, 'clear', q.x, q.y - 14, b.last);
  if (at(E.push)) emit(st, 'push', q.x, q.y - 14);
  b.walk = 0;
  const d = q.x - 12 - p.x;                                       // he comes to stand under it
  if (b.t > E.walk && b.t < E.near && p.ground) {
    if (Math.abs(d) > 1.5) { p.x += Math.sign(d) * Math.min(Math.abs(d), 62 * dt); p.face = d < 0 ? -1 : 1; b.walk = 1; } else p.face = 1;
  }
}

BOSS_LOOKS.screens = { x: 120, y: -200, w: 0, h: 0, step: stepScreens, hint: 'TAPE THE OPEN EYE.', downFor: SCR_END.over, assets: ['boss_screens', 'reveal_asleep', 'rule_cams'] };
