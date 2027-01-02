// ---------------------------------------------------------------------------
// The copy: an attack for the wall of nine screens (08i_screens_sim.js). A pack
// asks for it in boss.moves. One of the nine climbs out of his screen and runs
// where he ran, a good second later: every step, every jump. It means no harm.
// It only wants to be where he was. So: whoever stands still is caught up with,
// and whoever turns round meets himself and had better jump.
// It is soft while it drops to the floor and a moment longer, the first one of a fight for so long that there is time to
// read what he says about it. It goes home after a few seconds,
// after it has touched him once, and between the rounds.
// What it keeps, all plain numbers on the boss, because bots copy them: a ring of
// his last places (cpx, cpy, cpf), how many were written (cpn), cl seconds left
// (0: all nine are at home), co how many have been out, ct its age, ci its screen, cx cy cf where it is.
//   events   copysoon n (the nth is about to come), copy i (out of screen i), copyland, copyhome i
// ---------------------------------------------------------------------------
const COPY = { hz: 20, ring: 34, lag: [1.35, 1.25, 1.1], stay: [4.6, 5, 5.4], fall: 0.75, soft: [1.7, 0.35], near: 6, high: 12 };

function copyTape(b, p, dt) {
  if (!b.cpx) { b.cpx = []; b.cpy = []; b.cpf = []; for (let i = 0; i < COPY.ring; i++) { b.cpx.push(p.x); b.cpy.push(p.y); b.cpf.push(p.face); } b.cpn = 0; b.cpa = 0; b.cl = 0; b.co = 0; b.ct = 0; b.ci = -1; b.cx = b.cy = 0; b.cf = 1; }
  b.cpa += dt;
  while (b.cpa >= 1 / COPY.hz) { b.cpa -= 1 / COPY.hz; const k = ++b.cpn % COPY.ring; b.cpx[k] = p.x; b.cpy[k] = p.y; b.cpf[k] = p.face; }
}
// Where he was `sec` ago, between two entries of the ring.
function copyPast(b, sec) {
  const at = b.cpn + b.cpa * COPY.hz - sec * COPY.hz, a = Math.max(b.cpn - COPY.ring + 1, Math.floor(at)), u = clamp(at - a, 0, 1), i = mod(a, COPY.ring), j = mod(Math.min(b.cpn, a + 1), COPY.ring);
  const far = Math.abs(b.cpx[j] - b.cpx[i]) > 40;                 // he was put back on his feet somewhere else: no gliding there
  b.cx = far ? b.cpx[j] : lerp(b.cpx[i], b.cpx[j], u); b.cy = far ? b.cpy[j] : lerp(b.cpy[i], b.cpy[j], u); b.cf = b.cpf[i];
}
function copySoft(b) { return COPY.soft[b.co > 1 ? 1 : 0]; }
function copyIsSoft(b) { return b.ct < COPY.fall + copySoft(b); }
function copyHome(st, b) { if (b.cl > 0) { b.cl = 0; emit(st, 'copyhome', b.cx, b.cy, b.ci); } }
// Out of a screen that is alive, as far from him as there is one.
function copyOut(st, b, p, ph) {
  let best = -1, far = -1;
  for (let i = 0; i < 9; i++) { const d = Math.abs(SCR[i].x - p.x) + (i > 5 ? 30 : 0); if (!scrDark(b, i) && d > far) { far = d; best = i; } }
  if (best < 0) return;
  b.co++; b.ci = best; b.ct = 0; b.cl = COPY.stay[ph] + copySoft(b) - COPY.soft[1]; b.cx = SCR[best].x; b.cy = SCR[best].y; b.cf = p.x < b.cx ? -1 : 1;
  emit(st, 'copy', b.cx, b.cy - 10, best);
}
function copyStep(lv, st, b, p, dt, ph) {
  copyTape(b, p, dt);
  if (b.cl <= 0) return;
  if (p.dead > 0) { copyHome(st, b); return; }
  const was = b.ct;
  b.ct += dt; b.cl -= dt;
  copyPast(b, COPY.lag[ph]);
  if (b.ct < COPY.fall) {                                         // down from the screen to where he will start
    const k = b.ct / COPY.fall, q = SCR[b.ci];
    b.cx = lerp(q.x, b.cx, k * k * (3 - 2 * k)); b.cy = lerp(q.y, b.cy, k * k);
    return;
  }
  if (was < COPY.fall) emit(st, 'copyland', b.cx, b.cy);
  if (!copyIsSoft(b) && Math.abs(p.x - b.cx) < COPY.near && Math.abs(p.y - b.cy) < COPY.high && p.inv <= 0) { hurtPlayer(lv, st, 1, b.cx, 'copy'); copyHome(st, b); return; }
  if (b.cl <= 0) { b.cl = 0; emit(st, 'copyhome', b.cx, b.cy, b.ci); }
}
