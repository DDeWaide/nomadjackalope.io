// ---------------------------------------------------------------------------
// One more attack for the board, as a pure simulation: the shredders (episode 10).
// The floor of the records hall is a belt that carries paper to a shredder at each
// wall. A lamp warns, then the belt runs toward one of them, and he has to run
// against it. Now and then a round bale comes along: over it. At the wall its teeth
// cost a hat and throw him back. When the last bale is eaten the clock jams, as
// after everything else the board does. A pack asks for it with 'shred' in boss.moves.
//   b.belt   how fast the floor runs, units a second, minus = to the left
//   b.bo     how far it has come, for the picture        b.te   how far the teeth are out, 0..1
//   events   shredwarn sd, shredon sd, bale n, chew, eaten, shredoff
// ---------------------------------------------------------------------------
const SHR = { warn: [1.2, 1.1, 1.0], run: [2.4, 2.7, 2.9], v: [44, 50, 56], roll: [98, 108, 118], bales: [1, 1, 2], first: 0.25, gap: 0.95, up: 0.3 };
const SHR_TEETH = 20, SHR_TALL = 34;                              // how far the mouth reaches into the hall, and how high, in units

BRD_MORE.shred = {
  // The first time the far one starts: he sees how it works from a distance. Later it is sometimes the one beside him.
  start(st, b, p, ph) { if (ph > 0 && b.seq % 2 === 0) b.sd = -b.sd; b.wind = SHR.warn[ph]; b.belt = 0; b.te = 0; b.bo = b.bo || 0; emit(st, 'shredwarn', b.sd > 0 ? 232 : 8, 100, b.sd); },
  step(lv, st, b, p, t0, dt, ph) {
    const t = b.t - b.wind, end = SHR.run[ph], on = t > 0;
    let bales = 0;
    for (let i = 0; i < st.shots.length; i++) {
      const s = st.shots[i];
      if (s.type !== 'bale') continue;
      if (b.sd > 0 ? s.x > 229 : s.x < 11) { s.life = 0; emit(st, 'eaten', s.x, 118, s.n); } else if (s.life > 0) bales++;
    }
    const run = on && (t < end || bales > 0);
    if (t0 <= b.wind && on) emit(st, 'shredon', b.sd > 0 ? 226 : 14, 110, b.sd);
    b.te = clamp(b.te + (run ? dt / 0.2 : -dt / 0.25), 0, 1);
    b.belt = b.sd * SHR.v[ph] * (run ? clamp(t / SHR.up, 0, 1) : Math.max(0, Math.abs(b.belt) / SHR.v[ph] - dt / SHR.up));
    b.bo += b.belt * dt;
    if (on && b.n < SHR.bales[ph] && t > SHR.first + b.n * SHR.gap) {
      st.shots.push({ type: 'bale', x: b.sd > 0 ? -8 : 248, y: 128, vx: b.sd * SHR.roll[ph], vy: 0, life: 6, w: 12, h: 11, look: 'bale', n: b.n });
      b.n++; emit(st, 'bale', b.sd > 0 ? 4 : 236, 120, b.n);
    }
    if (p.dead <= 0) {
      if (p.ground && !b.on) p.x = clamp(p.x + b.belt * dt, 11, 229);
      if (b.te > 0.6 && run && p.y > 128 - SHR_TALL && (b.sd > 0 ? p.x > 240 - SHR_TEETH : p.x < SHR_TEETH)) {
        if (!hurtPlayer(lv, st, 1, b.sd > 0 ? 240 : 0, 'teeth') && p.dead <= 0) { p.vx = -b.sd * 110; p.vy = -170; p.ground = false; p.jumping = false; p.stun = 0.22; }          // a second bite costs nothing, but he flies all the same
        emit(st, 'chew', b.sd > 0 ? 226 : 14, p.y - 8, b.sd);
      }
    }
    if (on && !run && b.te <= 0) { b.belt = 0; emit(st, 'shredoff', BRD_X, 128, b.sd); brdJam(st, b); }
  },
};
