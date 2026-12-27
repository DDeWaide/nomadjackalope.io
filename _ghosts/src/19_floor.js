/* ---------- What the player stands on ----------
   The height of the floor is not settled for good. A headset counts it anew when it has lost its place or asked about a boundary, the first look may have taken a couch for it, and a house can have stairs. What tells
   them apart lies under the player's own feet: everything within two metres of them that faces up, sorted by height, and the last half second counts most.
   If the floor is only counted from another height, the whole game goes along without a word. Stairs are stairs only when the ground under the feet goes up or down step by step and the head with it, or when the eyes
   are where no chair and no knee brings them. (Before that, a headset that had put its floor a hand's breadth elsewhere made the game cry "Stairs!" all evening.) */
const FEET = GH.feet = { b: new Float32Array(240), w: new Float32Array(240), doubt: false, room: 0, there: 0, wide: 0, sum: 0, here: 0, y: undefined, share: 0, last: 0, fresh: false, ok: -99, was: 9, same: 0, jump: -99, far: 0, climb: 0, steps: 0, at: -99 };
FEET.reset = () => { const F = FEET; F.b.fill(0); F.w.fill(0); F.doubt = false; F.fresh = false; F.ok = F.at = -99; F.jump = GH.now; F.was = 9; F.same = F.far = F.climb = F.steps = F.sum = F.here = 0; F.y = undefined; };
/* a point that faces up, h over the floor as it is believed to be. near: close to the feet. The others tell what the rest of the room says */
FEET.add = (h, near) => { const k = floor((h + 3.6) * 50); if (k < 0 || k >= 240) return; FEET.w[k]++; if (near) FEET.b[k]++; };
/* after every picture: how much lies where the floor should be, and which is the lowest height with a good share of all? */
FEET.look = () => {
  const F = FEET, B = F.b, S = i => (B[i - 2] || 0) + (B[i - 1] || 0) + B[i] + (B[i + 1] || 0) + (B[i + 2] || 0); let sum = 0, best = 0, zero = 0; for (let i = 0; i < 240; i++) { sum += B[i]; best = max(best, S(i)); if (i > 174 && i < 185) zero += B[i]; }
  F.sum = sum; F.here = sum ? zero / sum : 0; F.y = undefined; if (sum > 40) { let i = 0; while (i < 239 && S(i) <= best * .35) i++; while (i < 239 && S(i + 1) > S(i)) i++; F.y = (i + .5) / 50 - 3.6; F.share = S(i) / sum; }
  /* does the whole room lie at that other height? Then it is no bed and no step: the floor is counted from elsewhere */ const W = F.w; let all = 0, at0 = 0, at = 0; const n = F.y === undefined ? -9 : floor((F.y + 3.6) * 50); for (let i = 0; i < 240; i++) { all += W[i]; if (i > 174 && i < 185) at0 += W[i]; if (abs(i - n) < 5) at += W[i]; } F.wide = all; F.room = all ? at0 / all : 1; F.there = all ? at / all : 0; F.doubt = sum > 40 && F.here < .1 && GH.now - F.ok > .7;
  const t = GH.now - (F.seen || 0); F.seen = GH.now; const k = exp(-min(t, 1) / .4); for (let i = 0; i < 240; i++) { B[i] *= k; W[i] *= k; } F.fresh = true;
};
/* the whole game comes along to this height. The map stays: it is the same room, only counted differently. But what looked like a hole in the floor meanwhile was none */
FEET.shift = (y, why) => {
  const F = FEET; GH.diaryNote && GH.diaryNote('the floor, ' + why + ': ' + round(y * 100) + ' cm'); if (why === 'taken for something else') { moveTo(y); you.tall = clamp(you.head.y, .85, 2); } else { LOCK.lift(-y); you.head.y -= y; for (const k of known.values()) if (k.mat) k.mat.elements[13] -= y; /* and what was drawn on the map since then lies at the wrong height */ if (why === 'counted anew' && KEEP.now) KEEP.back(); ROOM.deep.fill(0); ROOM.edges(); way.at = -9; }
  LOST.last = null; F.b.fill(0); F.w.fill(0); F.doubt = false; F.was = 9; F.same = 0; F.ok = GH.now; F.fresh = false; if (/step|storey/.test(why)) { F.climb += y; F.steps++; F.at = GH.now; }
};
FEET.step = dt => {
  const F = FEET, h = you.head, e = h.y - ROOM.floor; F.far += you.vel * dt; if (!GH.live || !ROOM.floorKnown || LOST.on || !F.fresh) return; F.fresh = false; const t = min(.6, GH.now - F.last), y = F.y; F.last = GH.now;
  if (GH.now > (F.next || 0)) { F.next = GH.now + 1.5; ROOM.edges(); } if (y === undefined) return; if (F.here > .2) { F.ok = GH.now; F.far = 0; F.same = 0; F.was = 9; return; } if (abs(y) < .09) { F.same = 0; return; }
  if (abs(y - F.was) > .06) { F.was = y; F.same = 0; } else F.same += t; const up = e - y, stands = abs(up - you.tall), nothing = GH.now - F.ok, stairs = STAIR.on;
  /* the headset has just counted anew, or it is the beginning */ if (GH.now - F.jump < 25) { /* whoever stands on it as before is believed at once. Otherwise it could be the couch somebody stands before: then only after a few steps, and if nothing in sight lies where the floor was */ if ((stands < .25 && F.same > .6) || (F.same > 2.5 && up > .7 && up < 2.15 && F.far > .8 && F.wide > 90 && F.room < .07 && F.there > .4)) { FEET.shift(y, 'counted anew'); if (up > you.tall) you.tall = clamp(up, .85, 2); } return; }
  /* the whole room at another height, and nothing where the floor should be. More than a metre, although the headset has not counted anew: that was a staircase nobody looked at */ if (!stairs && F.wide > 90 && F.room < .07 && F.there > .3 && stands < .3 && F.same > 1) { FEET.shift(y, abs(y + F.climb) > 1.2 ? 'another storey' : 'counted anew'); return; }
  /* one step, or several that went by unseen */ if (abs(y) < .34 && stands < .26 && F.same > .2) FEET.shift(y, 'a step'); else if (stands < .36 && F.same > (stairs ? .5 : .8) && (stairs || abs(y + F.climb) > 1.2)) FEET.shift(y, 'another storey');
  /* nothing of the floor for long, and firm ground elsewhere: the first look had taken something else for it. Higher up it can be a bed: only somebody who walks on and on up there is believed */
  else if (nothing > (F.room < .07 && F.there > .35 ? 2.5 : 6) && F.same > 2 && F.share > .5 && up > .8 && up < 2.15 && (y < 0 || (nothing > 15 && F.far > 4))) FEET.shift(y, 'taken for something else');
};
/* Where it goes down. Something that faces up was seen well below the floor from close by, more than once, a good piece of it, and never any floor there: half a metre round it nothing is put and no way leads there.
   Worked out anew again and again, so that a mistake does not stay */
ROOM.edges = () => {
  const D = ROOM.deep, E = ROOM.edge, L = []; let had = false; for (let c = 0; c < GN * GN; c++) { if (D[c] >= 120) L.push(c); if (E[c]) had = true; } if (!L.length && !had) return; const was = E.slice(); E.fill(0);
  for (const c of L) { const x = c % GN, z = floor(c / GN); if (x < 6 || z < 6 || x > GN - 7 || z > GN - 7) continue; let n = 0; for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) if (D[c + j * GN + i] >= 120) n++; if (n > 8) for (let j = -5; j <= 5; j++) for (let i = -5; i <= 5; i++) if (i * i + j * j < 27) E[c + j * GN + i] = 140; }
  let any = false; for (let c = 0; c < GN * GN; c++) if (E[c] !== was[c]) { settle(c); any = true; } if (any) ROOM.dirty = true;
};
