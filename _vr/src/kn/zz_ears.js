/* ---------- The village and its eight houses, for the ears ----------
   The flat game calls most of its sounds without a place. Here every call gets one: from the villager who is struck, the thing that
   breaks, the door that opens, the hoof that comes down, the tower. What nobody called for is new: the air of the place, the steps of the
   others, and the body he sits in. Only in god mode and in first person; the shared part and its rules are in 49_ears.js. */
{
  const A = VR.ears, dice = A.dice; let E = null;
  const on = () => E && E.open && E.c === Snd.ctx, first = () => E.first, HEAD = V(), HANDS = [V(), V()], MOB = V(), CHOIR = V(), BELL = V(), HOUSE = V(), p0 = V(); let mobN = 0, choirN = 0;

  /* --- where is it? What the game is busy with just now, or what the call says, or what lies nearest --- */
  const stack = Array.from({ length: 14 }, () => ({ x: 0, y: 0, z: 0, who: null, up: 0, ref: 2 })), W = { x: 0, y: 0, z: 0, o: { v: 1, ref: 2, roll: 1, hold: .5, who: null, up: 0, dull: 0 } }; let top = -1, cur = null, curP = null;
  const spot = (x, y, z, ref = 2, roll = 1, who = null, up = 0, dull = 0) => { W.x = x; W.y = y; W.z = z; const o = W.o; o.ref = ref; o.roll = roll; o.who = who; o.up = up; o.dull = dull; o.v = 1; return W; };
  const busy = (x, y, z, who, up, ref, f, self, a, b, c, d, e, g) => { if (!on() || top > 11) return f.call(self, a, b, c, d, e, g); const q = stack[++top]; q.x = x; q.y = y; q.z = z; q.who = who; q.up = up; q.ref = ref; try { return f.call(self, a, b, c, d, e, g); } finally { top--; } };
  const body = f => f.b.root.position, floor = o => G.floorAt(o.x, o.z), high = f => f.isLimp ? .35 : 1.25;
  { const f0 = strike; strike = (f, a, b, c, d, e) => busy(f.x, floor(f) + 1.2, f.z, body(f), 1.2, 2.2, f0, null, f, a, b, c, d, e); }
  { const f0 = sever; sever = (f, a, b, c) => busy(f.x, floor(f) + 1.2, f.z, body(f), high(f), 2.2, f0, null, f, a, b, c); }
  { const f0 = kill; kill = (f, a, b) => busy(f.x, floor(f) + 1.1, f.z, body(f), high(f), 2.2, f0, null, f, a, b); }
  { const f0 = smash; smash = (l, a, b) => { const p = l.o.position; return busy(p.x, p.y, p.z, null, 0, 3, f0, null, l, a, b); }; }
  { const f0 = smashProp; smashProp = (r, p, a, b, c) => busy(p.x, .5, p.z, null, 0, 2.6, f0, null, r, p, a, b, c); }
  { const f0 = Kid.prototype.squeal; Kid.prototype.squeal = function (a, b) { const p = this.root.position; return busy(p.x, p.y + .5, p.z, p, .5, 2.4, f0, this, a, b); }; }
  { const f0 = Snd.cry; Snd.cry = function (f, how) { if (!on() || !f || !f.b) return f0.call(this, f, how); const p = body(f); cur = spot(p.x, p.y + 1.4, p.z, 3.4, 1.05, p, high(f)); curP = null; try { return f0.call(this, f, how); } finally { cur = curP = null; } }; }
  for (const [k, ref, h] of [['hit', 2.4, .5], ['crash', 3, .5], ['topple', 9, .6]]) { const f0 = Wreck[k]; Wreck[k] = function (t, a, b, c) { return busy(t.x, floor(t) + (t.y || Math.min(t.top || 1.4, 7) * h), t.z, null, 0, ref, f0, this, t, a, b, c); }; }
  { const f0 = Wreck.stepFall; Wreck.stepFall = function (dt) { const F = this.fall, t = F.th; return busy(t.x + F.s * 4.6, floor(t) + .8, t.z, null, 0, 9, f0, this, dt); }; }
  { const f0 = enter; enter = h => busy(h.at[0] - h.out[0] * 1.1, floor(h) + 1.2, h.at[1] - h.out[1] * 1.1, null, 0, 3, f0, null, h); }
  { const f0 = leave; leave = () => busy(0, 1.2, G.room.D / 2, null, 0, 3, f0, null); }
  { const f0 = hurtKrampus; hurtKrampus = (d, f) => busy(K.x + (f.x - K.x) * .4, K.y + 1.5, K.z + (f.z - K.z) * .4, null, 0, 2, f0, null, d, f); }
  /* his own hoof: which one, where, and on what */
  let under = '', left = 0; const paved = (x, z) => !!(VkN.paved && VkN.paved.has(Math.floor(x / .4) + ',' + Math.floor(z / .4)));
  { const f0 = footfall; footfall = (q, run) => { if (!on()) return f0(q, run); const s = Math.cos(K.rot), n = Math.sin(K.rot), x = K.x + s * .25 * q + n * .42, z = K.z - n * .25 * q + s * .42; under = G.room ? 'wood' : paved(x, z) ? 'stone' : 'snow'; left = q > 0 ? 1 : 0; try { busy(x, K.y + .05, z, null, 0, first() ? 3 : 2, f0, null, q, run); if (first()) stride(x, z, run); } finally { under = ''; } }; }

  const nearestFoe = () => { let b = null, d = 1e9; for (const f of foes) { const p = body(f), l = (p.x - K.x) ** 2 + (p.z - K.z) ** 2; if (l < d) { d = l; b = f; } } return d < 30 ? b : null; };
  const where = (k, o) => {
    const q = top >= 0 ? stack[top] : null;
    switch (k) {
      case 'chain': if (q && under) return spot(K.x, K.y + 1.05, K.z, 2.4); if (first() && VkC.st >= 2 && VkC.st < 5 && VkC.kid) { const p = VkC.kid.root.position; return spot(p.x, p.y + .5, p.z, 2, 1, p, .5); } return spot(HANDS[0].x, HANDS[0].y, HANDS[0].z, 2, 1, HANDS[0]);
      case 'swing': case 'whip': case 'lash': { if (q) return spot(q.x, q.y, q.z, 2, 1, q.who, q.up); const h = HANDS[K.atk && (K.atk.by === 0 || K.atk.k === 'chain') ? 0 : 1]; return spot(h.x, h.y, h.z, 2, 1, h); }
      case 'bell': return tower();
      case 'mmph': return first() ? spot(HEAD.x, HEAD.y - .55, HEAD.z, 2, 1, SACK) : spot(K.x, K.y + 1.5, K.z, 2);
      case 'timber': return q ? spot(q.x, q.y + 2, q.z, 9) : spot(K.x, K.y + 2, K.z, 9);
      case 'thud': { for (const l of loose) if (l.foe && l.v.y < -3) { const p = l.o.position; return spot(p.x, p.y, p.z, 2.2); } break; }
      case 'growl': case 'roar': case 'grunt': return spot(HEAD.x, HEAD.y, HEAD.z, 3, 1, HEAD);
      case 'knock': case 'step': if (!q && first() && VkC.st >= 6) { const f = VR.me.flat; return spot(K.x + f.x * VkC.d, floor(K) + .1, K.z + f.z * VkC.d, 2); }
    }
    if (q) return spot(q.x, q.y, q.z, q.ref, 1, q.who, q.up); if (o && o.x !== undefined) for (const t of G.place.things) if (t.x === o.x) return spot(t.x, floor(t) + 1, t.z, 3);
    const f = nearestFoe(); if (f) { const p = body(f); return spot(p.x, p.y + 1, p.z, 2.2); } return spot(K.x, K.y + 1.2, K.z, 2.2);
  };
  /* a place in the village as it lies from inside this house: its door looks along +z in here */
  const outside = (x, y, z, v) => { const h = G.room && village.houses[G.room.idx]; if (!h) return v.set(x, y, z); const dx = x - h.x, dz = z - h.z, s = Math.sin(h.r), c = Math.cos(h.r); return v.set(dx * c - dz * s, y, dx * s + dz * c); };
  const tower = () => { const b = DATA.village.bell; outside(b[0], b[1], b[2], p0); const w = spot(p0.x, p0.y, p0.z, 24, .9, null, 0, G.room ? .62 : 0); if (G.room) w.o.v = .6; return w; };

  { const f0 = Snd.play; Snd.play = function (k, o) { if (!on()) return f0.call(this, k, o); const c = cur, p = curP; cur = where(k, o); curP = null; try { return f0.call(this, k, o); } finally { cur = c; curP = p; } }; }
  /* one recording: it goes to its place instead of the bus. What comes out of his own mouth stays in his own head */
  const MOUTH = { growl: 1, roar: 1, grunt: 1 }, GROUND = { stone: { snow: .20, hoof: 3.2 }, wood: { hoof: 1 }, snow: { snow: 1, hoof: 1 } };
  { const f0 = Snd.clip; Snd.clip = function (name, o = {}) {
    if (!on()) return f0.call(this, name, o); const own = MOUTH[name], ground = under && GROUND[under][name]; let P = own ? E.mouth : curP; if (!P) { const w = cur || where(name, o); w.o.hold = .4; P = E.take(w.x, w.y, w.z, w.o); curP = cur ? P : null; }
    const fx = this.fx, wet = this.wet, in_ = !!G.room && E.room, near = own ? 1 : Math.sqrt(Math.min(1, P.now)); this.fx = P.g || P; if (in_) this.wet = E.room; let d = 0; const v = (o.v === undefined ? 1 : o.v) * (ground || 1) * (name === 'kid' ? .8 : 1);
    try { d = f0.call(this, name, { ...o, x: undefined, v, wet: in_ ? Math.max(.10, (o.wet || 0) * .8) * near : (o.wet || 0) * near * (own ? .5 : .75) }); } finally { this.fx = fx; this.wet = wet; } if (d && P.keep) P.keep(this.ctx.currentTime + (o.delay || 0) + d + .1); return d;
  }; }
  /* where each tune stands, so that others can fall in */
  const beat = {}; { const f0 = Snd.cue; Snd.cue = function (k, at = 0) { if (k === 'indoors' && on() && E.boxT !== undefined && this.map) at = ((this.ctx.currentTime - E.boxT) % this.map.music.indoors[1]); f0.call(this, k, at); if (this.ctx) { beat[k] = { t: this.ctx.currentTime, at }; if (on()) sing(k); } }; }

  /* ---------- the body he sits in ---------- */
  const SACK = { x: 0, y: 0, z: 0 }; let shake = [0, 0], spd = [0, 0], rest = [0, 0], step_ = 0;
  /* a step: board, stone or snow, and what he wears answers it */
  const stride = (x, z, run) => {
    if (!E.live) return; const n = ++step_, v = .45 + .55 * run; if (under !== 'snow') { const P = E.take(x, K.y + .05, z, { ref: 3, hold: .4 }); if (under === 'stone') E.tone('stone', n * 3 + (dice(2) | 0), P, .15 * v, dice(.92, 1.08)); else E.tone('board', n * 2 + (dice(2) | 0), P, .34 * v, dice(.9, 1.1)); }
    /* bells on the right wrist, the broken chain at the belt: the bells a little after the hoof */
    E.tone('jingle', n + (dice(3) | 0), E.belt, (.030 + .055 * run) * dice(.6, 1.2), dice(.94, 1.06), .03 + dice(.05));
  };
  const breathe = () => { /* with the cloud that others see before his mouth; in a house, where it is warm, by itself */
    const q = VkBreath.at.get(kr), t = E.c.currentTime, work = K.atk || Math.hypot(K.vx, K.vz) > 3 ? 1 : 0; let out = 0; E.puff = E.puff || { n: 0, t: t + 1, in: 0 }; if (G.room) { if (t > E.puff.t) { out = 1; E.puff.t = t + (work ? .85 : 2.1) * dice(.85, 1.2); } } else if (q) { if (q.n === 3 && E.puff.n !== 3) out = 1; E.puff.n = q.n; }
    if (!out) { if (E.puff.in && t > E.puff.in) { E.puff.in = 0; E.tone('breath', 3 + (dice(3) | 0), E.chest, work ? .050 : .032, work ? 1.25 : dice(.94, 1.04)); } return; } E.tone('breath', dice(3) | 0, E.chest, (work ? .13 : .075) * dice(.85, 1.15), work ? 1.35 : dice(.94, 1.05)); E.puff.in = t + (work ? .42 : 1.15);
  };
  /* bells and chain hang on his wrists: they sound when a hand really moves */
  const wrists = dt => { for (let i = 0; i < 2; i++) { const h = VR.hand3[i]; if (!h.on || !(dt > 0)) { spd[i] = 0; continue; } const a = Math.abs(h.spd - spd[i]) / dt; spd[i] = h.spd; shake[i] += (Math.min(60, a) - shake[i]) * Math.min(1, dt * 14); rest[i] -= dt; if (shake[i] > 9 && rest[i] <= 0) { const k = Math.min(1, (shake[i] - 9) / 26); rest[i] = .11 + .10 * (1 - k); if (i) E.tone('jingle', dice(6) | 0, E.wrist, .03 + .13 * k, dice(.95, 1.12)); else { cur = spot(HANDS[0].x, HANDS[0].y, HANDS[0].z, 2, 1, HANDS[0]); curP = null; Snd.clip('chain', { v: .10 + .20 * k, gap: .16, max: .45 }); cur = curP = null; } } } };

  /* ---------- the feet of the others ----------
     The three villagers on their way who are nearest to him keep a place each: he hears them come through the snow, also behind his back */
  const WALK = [null, null, null], FOOT = [0, 0, 0], snows = [], away = f => Math.hypot(f.x - K.x, f.z - K.z), goes = f => f.standing && f.st !== 'sing' && f.st !== 'skate';
  const crunch = () => { const b = Snd.buf; if (!snows.length) for (const [at, d] of Snd.map.clips.snow) { const h = b.sampleRate, n = Math.min(d, .36) * h | 0, q = new AudioBuffer({ numberOfChannels: 1, length: n, sampleRate: h }), y = q.getChannelData(0), x = b.getChannelData(0), o = at * h | 0; for (let j = 0; j < n; j++) y[j] = x[o + j] * Math.min(1, (n - j) / 1800); snows.push(q); } return snows[dice(snows.length) | 0]; };
  const walkers = () => { for (let i = 0; i < 3; i++) { const f = WALK[i]; if (f && (!goes(f) || away(f) > 13 || foes.indexOf(f) < 0)) WALK[i] = null; }
    for (const f of foes) { if (!goes(f) || WALK.indexOf(f) >= 0) continue; let k = -1, m = away(f); if (m > 11) continue; for (let i = 0; i < 3; i++) { if (!WALK[i]) { k = i; break; } const q = away(WALK[i]) - 1.5; if (q > m) { m = q; k = i; } } if (k < 0) continue; WALK[k] = f; FOOT[k] = Math.sin(f.ph) > 0 ? 1 : 0; const P = E.feet[k]; P.renew(); P.who = body(f); P.up = .05; } };
  const steps = () => { for (let i = 0; i < 3; i++) { const f = WALK[i]; if (!f) continue; const s = Math.sin(f.ph) > 0 ? 1 : 0; if (s === FOOT[i]) continue; FOOT[i] = s; const v = Math.hypot(f.vx, f.vz), k = clamp(v / 3.2, .35, 1.25) * dice(.7, 1.1), P = E.feet[i]; if (v < .5 || !f.standing) continue;
    if (G.room) E.tone('board', dice(2) | 0, P, .34 * k, dice(1.25, 1.5)); else if (paved(f.x, f.z)) { E.tone('stone', dice(4) | 0, P, .07 * k, dice(.62, .74)); E.play(crunch(), P, .20 * k, dice(1.3, 1.5)); } else E.play(crunch(), P, .50 * k, dice(1.12, 1.4)); } };

  /* ---------- the air ---------- */
  const dogAt = (a, r, v) => { p0.set(Math.sin(a) * r, 2, -.6 + Math.cos(a) * r); return E.take(p0.x, p0.y, p0.z, { ref: 15, v, dull: .42, hold: 4 }); };
  const bark = (a, kind, n, v, wait = 0) => { const P = dogAt(a, 46 + dice(20), v); if (!P) return 0; let t = wait; for (let i = 0; i < n; i++) { E.tone('dog', kind, P, dice(.75, 1), dice(.95, 1.05) * (kind === 3 ? .97 : 1), t); t += dice(.26, .5) + (dice() < .2 ? .7 : 0); } P.keep(E.c.currentTime + t + 1); return t; };
  /* a wall of a house near him, or a beam over his head */
  const beam = () => { if (G.room) return p0.set(dice(-.45, .45) * G.room.W, dice(2.6, 4.2), dice(-.45, .45) * G.room.D); let L = village.houses.filter(h => Math.hypot(h.x - K.x, h.z - K.z) < 13); if (!L.length) return null; const h = L[dice(L.length) | 0], u = dice(-.5, .5) * h.w, w = dice() < .6 ? h.d / 2 : -h.d / 2, c = Math.cos(h.r), s = Math.sin(h.r); return p0.set(h.x + c * u + s * w, floor(h) + dice(1, 4), h.z - s * u + c * w); };
  /* wall clocks: which wall, where along it, how high. The burgomaster has a tall one that stands */
  const CLOCK = { baker: ['r', -1.4, 2.3], toymaker: ['r', .9, 2.55], smith: ['r', -1, 2.5], weaver: ['l', 2.2, 2.4], inn: ['r', -1, 2.75], widow: ['l', -1, 2.6], shepherd: ['r', -.4, 2.45] };
  const clockAt = r => { const c = CLOCK[r.kind]; if (c) return p0.set((c[0] === 'r' ? 1 : -1) * (r.W / 2 - .2), c[2], c[1]); const t = r.things.find(q => q.k === 'clock' && !q.dead); return t ? p0.set(t.x, 1.7, t.z) : null; };
  const lit = () => { let b = null, d = 1e9; const e = first() ? VR.me.eye : K; for (const h of village.houses) if (!h.cleared) { const l = Math.hypot(h.at[0] - e.x, h.at[1] - e.z) - (h === E.home ? .8 : 0); if (l < d) { d = l; b = h; } } E.homeD = d; return b; };
  /* people who sing: round the great tree with the carol that is being played, behind their walls what the music box plays inside */
  const SONG = {};
  const sing = k => { if (k !== 'calm' || !SONG.calm || !E.tree) return; if (E.hum) { const h = E.hum; h.g.gain.setTargetAtTime(0, E.c.currentTime, .05); setTimeout(() => h.stop(), 400); E.runs.splice(E.runs.indexOf(h), 1); E.hum = null; } const b = beat.calm; if (b) E.hum = E.loop(SONG.calm, E.tree, b.at + E.c.currentTime - b.t); };

  /* what needs the recordings: at once, or as soon as they are there */
  const fill = () => {
    const one = E.first, m = Snd.map; if (E.whole || !Snd.buf || !m) return; E.whole = 1; E.fireS = E.slices(E.thin(E.fire, 130), Snd.buf, m.loops.fire[0], m.loops.fire[1], { lo: 2, hi: 4.2, fade: .7 }); E.crowd = E.fix(0, 1, 0, { ref: 4, who: MOB, up: 1.3 }); E.crowdS = E.slices(E.crowd, Snd.buf, m.loops.mob[0], m.loops.mob[1], { lo: 2.4, hi: 4.4 });
    E.often(4, 15, () => { const p = beam(); if (!p) return 2; const n = dice() < .25 ? 2 : 1; const P = E.take(p.x, p.y, p.z, { ref: 2.6, hold: .8 }); if (P) for (let i = 0; i < n; i++) E.tone('tick', dice(5) | 0, P, dice(.05, .16), dice(.8, 1.25), i * dice(.1, .4), .3); });
    if (!E.rich) return; E.windOn(); E.grit = E.slices(E.thin(E.W[0].P, 95), Snd.buf, m.loops.wind[0], m.loops.wind[1], { lo: 3, hi: 6, fade: 1.4 }); E.grit2 = E.slices(E.thin(E.W[1].P, 95), Snd.buf, m.loops.wind[0], m.loops.wind[1], { lo: 3, hi: 6, fade: 1.4, rate: .92 }); E.roar = E.voice(E.fire, 'lowpass', { take: 1, rate: .8, hz: 130 });
    E.hush = E.voice(E.round, 'highpass', { tone: 'hush', hz: 2600 }); E.flue = E.voice(E.W[2].P, 'bandpass', { take: 0, rate: .7, hz: 170, q: 6 }); if (one) { E.belt = E.fix(K.x, 1, K.z, { ref: 3, who: K, up: 1.05 }); E.wrist = E.fix(0, 0, 0, { ref: 2, who: HANDS[1] }); } E.clock = E.fix(0, 0, 0, { ref: 1.8, v: 0 });
    E.feet = WALK.map((f, i) => { WALK[i] = null; return E.fix(0, 0, 0, { ref: 2 }); }); E.tree = E.fix(0, 0, 0, { ref: 3.2, roll: 1.1, who: CHOIR, up: 1.4 }); sing('calm'); E.inn = E.fix(0, 0, 0, { ref: 2.6, roll: 1.5, v: 0 });
    /* his voice comes back from the mountains */
    const c = E.c; E.call = E.gain(0); for (const [s, a, v] of [[.78, -2.6, .7], [1.32, 2.3, .42]]) { const d = c.createDelay(2), P = E.fix(Math.sin(a) * 60, 9, Math.cos(a) * 60, { ref: 1e9, dull: .72, v }); d.delayTime.value = s; E.call.connect(d); d.connect(P.g); } (E.mouth.g || E.mouth).connect(E.call);
    E.often(26, 64, () => { if (G.room || G.dawn > .5) return 8; const a = dice(TAU), k = dice(4) | 0, w = bark(a, k, 2 + (dice(4) | 0), .5); if (dice() < .6) bark(a + dice(1.4, 4.6), (k + 1 + (dice(2) | 0)) % 4, 1 + (dice(4) | 0), .4, w + dice(.6, 2.2)); });
    /* a gust: somewhere a shutter works on its hinges, and the glass in the great tree touches */
    E.often(5, 13, () => { const g = A.gust(E.c.currentTime), p = !G.room && g > .4 && beam(); if (!p) return 1.3; E.tone('creak', dice(3) | 0, E.take(p.x, p.y + 1, p.z, { ref: 2.6, hold: 1.6 }), dice(.05, .11) * (.5 + g), dice(1.1, 1.5), 0, .2); });
    const big = village.things.find(q => q.k === 'greattree'); if (big) E.often(2, 6, () => { const g = A.gust(E.c.currentTime - .4); if (G.room || big.dead || g < .45) return 1.1; const a = dice(TAU), P = E.take(big.x + Math.sin(a) * 1.6, floor(big) + dice(2, 7), big.z + Math.cos(a) * 1.6, { ref: 3, hold: 1 }); for (let i = 0; i < 2; i++) E.tone('jingle', dice(6) | 0, P, dice(.02, .05) * (.5 + g), dice(1.35, 1.8), i * dice(.08, .3)); });
    E.often(34, 80, () => { if (G.room || G.dawn > .4) return 9; const a = dice(TAU), P = E.take(Math.sin(a) * 38, 9, -.6 + Math.cos(a) * 31, { ref: 13, v: .30, dull: .12, hold: 6 }); E.tone('owl', dice(3) | 0, P, 1, dice(.97, 1.02), 0, .5); });
  };
  A.game.kn = {
    open(e, B) {
      E = e; const one = E.first; E.out.gain.value = one ? .62 : .80; E.head.gain.value = .60;   /* as loud as the box was, no louder */ E.boxT = undefined; E.home = null; E.hum = E.puff = null; E.set = undefined; E.homeV = 0; E.hidden = one ? hidden : null;
      E.chest = E.gain(1, E.head); E.mouth = one ? E.gain(1, E.head) : E.fix(K.x, 2, K.z, { ref: 3, who: HEAD, v: .72 }); B.fx = one ? E.head : E.mouth;
      E.fire = E.fix(0, 1, 0, { ref: 2.4, roll: 1.2 }); E.feet = null; E.whole = 0; fill();
    },
    close() { E.boxT = undefined; },
    step(e, dt, t) {
      const one = E.first, m = VR.me; if (one) { HEAD.copy(m.eye); for (let i = 0; i < 2; i++) { const a = VkMe.arm[i], h = VR.hand3[i]; HANDS[i].copy(a && h.on ? a.tip : h.p); } HANDS[0].copy(VR.hand3[0].p); const c = Math.cos(VkMe.body), s = Math.sin(VkMe.body); SACK.x = HEAD.x - .42 * c + .30 * s; SACK.y = HEAD.y - .55; SACK.z = HEAD.z + .42 * s + .30 * c; } else { const s = Math.sin(K.rot), c = Math.cos(K.rot); HEAD.set(K.x, K.y + 2.1, K.z); HANDS[1].set(K.x + s * .9 - c * .4, K.y + 1.4, K.z + c * .9 + s * .4); HANDS[0].set(K.x + s * .9 + c * .4, K.y + 1.4, K.z + c * .9 - s * .4); }
      if (E.set !== G.place) { E.set = G.place; E.fresh = 1; } if (E.feet) steps(); if (one && E.rich && G.mode === 'play') { breathe(); wrists(dt); }
      /* who stands against him, who still sings */
      let n = 0, x = 0, z = 0, q = 0, X = 0, Z = 0; for (const f of foes) { if (f.st === 'sing') { q++; X += f.x; Z += f.z; } else if (f.st === 'skate') { const s = Math.sin(f.ph) > 0 ? 1 : 0; if (f.vkEdge !== s) { f.vkEdge = s; if (E.rich && Math.hypot(f.x - E.eye.x, f.z - E.eye.z) < 24 * (one ? 1 : 2)) E.tone('skate', dice(3) | 0, E.take(f.x, floor(f), f.z, { ref: 2.6, who: body(f), hold: .5 }), dice(.05, .085), dice(.9, 1.1)); } } else if (f.standing && f.kind !== 'lamp') { const d = Math.hypot(f.x - K.x, f.z - K.z); if (d < 14) { n++; x += f.x; z += f.z; } } }
      mobN = n; choirN = q; const k = E.fresh ? 1 : 1 - Math.exp(-dt * 3); if (n) { MOB.x += (x / n - MOB.x) * k; MOB.z += (z / n - MOB.z) * k; } if (q) { CHOIR.x += (X / q - CHOIR.x) * k; CHOIR.z += (Z / q - CHOIR.z) * k; }
      /* tick, tock: when the pendulum that he sees goes through the middle */
      if (G.room && E.clock && E.clock.v) { const w = Math.floor((U.uTime.value * 3.1 + 4.4) / Math.PI); if (w !== E.beat) { E.beat = w; E.tone('clock', w & 1, E.clock, .16); } const u = (U.uTime.value / 15 + G.room.idx * 3.41) % 1; if (G.room.kind !== 'burgomaster' && u < E.bird) { E.birds = (E.birds || 0) + 1; if (E.birds % 3 === 1) for (const w of [.12, 1.13]) E.tone('cuckoo', 0, E.clock, .11, 1, w); } E.bird = u; }
      E.fresh = 0;
    },
    slow(e, t) {
      if (!E.whole) { fill(); if (!E.whole) return; } const r = G.room, one = E.first, a = E.air, f = G.place.fires[0]; a.inside = r ? 1 : 0; const rough = .55 + .45 * A.slow(t / .37, 5) + .35 * A.slow(t / .13, 6);
      if (f) { E.fire.x = f.x; E.fire.y = f.y + (r ? .5 : 1.1); E.fire.z = f.z; E.fire.ref = r ? 1.7 : 2.6; } E.fireS && E.fireS.set(f ? (r ? (one ? .62 : .74) : .80) : 0); E.roar && E.roar.set(f ? (r ? .05 : .13) * rough : 0, 110 + 60 * rough, 0, .09); E.crowdS && E.crowdS.set(Math.min(.46, mobN * .075));
      const near = E.home ? clamp(1.25 - E.homeD / 8) : 0; E.tune.gain.setTargetAtTime(Snd.mood === 'fight' ? .96 : r ? (one ? .82 : .95) : (one ? .80 : .88) * (1 - .55 * near), t, .5); E.out.gain.setTargetAtTime(one ? .62 : r ? .96 : .80, t, .3); if (!E.rich) return; if (E.feet) walkers();
      const up_ = one ? .25 : .85; if (!r) { E.windStep(t, one ? .34 : .40, up_); const g = A.gust(t), h = A.gust(t - 1.3); E.grit.set((one ? .15 : .18) * (.22 + 1.15 * g)); E.grit2.set((one ? .11 : .13) * (.22 + 1.15 * h)); E.hush.set(.055 * (1 - .4 * g)); E.flue.set(0); E.clock.v = 0; E.clocked = 0; }
      else { /* the storm stands before the door and in the chimney */ E.windStep(t, .30, 0, .8, w => { w[0].P.x = 0; w[0].P.y = 1.3; w[0].P.z = r.D / 2 + 1; w[1].P.x = r.W / 2 * (r.idx % 2 ? 1 : -1); w[1].P.y = 2; w[1].P.z = -1; w[2].P.x = f ? f.x : 0; w[2].P.y = 3.6; w[2].P.z = f ? f.z : -5; }); const g = A.gust(t), h = A.gust(t - .7); E.grit.set(.10 * (.4 + g)); E.grit2.set(.07 * (.4 + h)); E.hush.set(0); E.flue.set(.10 + .34 * g * g, 150 + 95 * g + 18 * Math.sin(t * .9), 6 + 3 * g); if (!E.clocked) { E.clocked = 1; const p = clockAt(r); if (p) { E.clock.x = p.x; E.clock.y = p.y; E.clock.z = p.z; E.clock.v = 1; } E.bird = 2; } }
      E.W[0].P.dull = E.W[1].P.dull = r ? .55 : 0; E.call.gain.setTargetAtTime(r ? 0 : .20, t, .1);
      /* the carol round the tree is sung as long as somebody stands there and has not seen him */
      if (!E.hum && SONG.calm && beat.calm) sing('calm'); if (E.hum) E.hum.g.gain.setTargetAtTime(!r && Snd.mood !== 'fight' ? .42 * Math.min(1, choirN / 5) : 0, t, choirN ? .5 : .12);
      /* the nearest house that still has its star: they sing in there, until the door flies open */
      if (r || G.mode !== 'play') { if (E.voices) E.voices.g.gain.setTargetAtTime(0, t, .06); if (E.chime) E.chime.g.gain.setTargetAtTime(0, t, .10); E.home = null; E.homeV = 0; if (r) E.inn.v = 0; }
      else { const h = lit(); if (h !== E.home) { E.homeV *= .55; if (E.homeV < .03 || !E.home) { E.home = h; E.homeV = 0; if (h) { E.inn.x = h.at[0] - h.out[0] * 1.5; E.inn.z = h.at[1] - h.out[1] * 1.5; E.inn.y = floor(h) + 1.6; } } } else E.homeV += (1 - E.homeV) * .12; E.inn.v = E.homeV; if (h && E.boxT === undefined && SONG.box && Snd.mus.indoors) { E.boxT = t; E.low = E.c.createBiquadFilter(); E.low.type = 'lowpass'; E.low.frequency.value = 620; E.low.Q.value = -3; E.low.connect(E.inn.g); E.voices = E.loop(SONG.box, E.low, 0); const m = Snd.map.music.indoors; E.chime = E.loop(Snd.mus.indoors, E.low, 0, m[0], m[1]); }
        if (E.voices) { const d = E.home && village.things.find(q => q.k === 'door' && q.house === E.home.idx), open = d && d.dead; E.low.frequency.setTargetAtTime(open ? 2100 : 560, t, .2); E.voices.g.gain.setTargetAtTime(.60, t, .3); E.chime.g.gain.setTargetAtTime(.45, t, .3); } }
    }
  };
  /* does a house stand between his ear and it? 0 no, 1 yes, less for a corner */
  const hidden = (e, P) => { if (G.room || P.y > 7) return 0; let s = 0; for (const h of village.houses) { const c = Math.cos(h.r), n = Math.sin(h.r), ax = (e.x - h.x) * c - (e.z - h.z) * n, az = (e.x - h.x) * n + (e.z - h.z) * c, bx = (P.x - h.x) * c - (P.z - h.z) * n, bz = (P.x - h.x) * n + (P.z - h.z) * c; let a = 0, b = 1; for (let i = 0; i < 2; i++) { const p = i ? az : ax, d = (i ? bz : bx) - p, m = (i ? h.d : h.w) / 2 - .4; if (Math.abs(d) < 1e-6) { if (Math.abs(p) > m) b = -1; continue; } const u = (-m - p) / d, v = (m - p) / d; a = Math.max(a, Math.min(u, v)); b = Math.min(b, Math.max(u, v)); } if (b > a) s = Math.max(s, Math.min(1, (b - a) * Math.hypot(bx - ax, bz - az) / 2.4)); } return s; };

  { const f0 = Snd.build; Snd.build = function () { A.cap(this, () => f0.call(this)); }; }
  /* ---------- made while the title says "packing" ---------- */
  const notes = (s, at, bpm, by = 0) => { const N = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, L = []; let b = 0; for (const w of s.split(' ')) { const [p, d] = w.split(':'), n = +d; if (p !== 'r') { const k = /^([A-G])([#b]?)(\d)$/.exec(p); L.push([at + b * 60 / bpm, N[k[1]] + (k[2] === '#' ? 1 : k[2] === 'b' ? -1 : 0) + 12 * (+k[3] + 1) + by, n * 60 / bpm]); } b += n; } return L; };
  /* the tunes, note for note as the orchestra plays them (_krampusnacht/audio/score.py) */
  const TANN = 'C4:.5 F4:.75 F4:.25 F4:1.5 G4:.5 A4:.75 A4:.25 A4:1.5 A4:.5 G4:.5 A4:.5 Bb4:1 E4:1 G4:1 F4:1 r:.5 C5:.5 C5:.5 A4:.5 D5:1.5 C5:.5 C5:.5 Bb4:.5 Bb4:1.5 Bb4:.5 Bb4:.5 G4:.5 C5:1.5 Bb4:.5 Bb4:.5 A4:.5 A4:1.5 C4:.5 F4:.75 F4:.25 F4:1.5 G4:.5 A4:.75 A4:.25 A4:1.5 A4:.5 G4:.5 A4:.5 Bb4:1 E4:1 G4:1 F4:1.5';
  const REST = 'E4:1 E4:1 B4:1 B4:1 A4:1 G4:1 F#4:1 E4:1 D4:1 E4:1 F#4:1 G4:1 A4:1 B4:3 E4:1 E4:1 B4:1 B4:1 A4:1 G4:1 F#4:1 E4:1 D4:1 E4:1 F#4:1 G4:1 A4:1 B4:3 B4:1 C5:1 A4:1 B4:1 C5:1 D5:1 E5:1 B4:1 A4:1 G4:1 E4:1 F#4:1 G4:1 A4:2 G4:1 A4:1 B4:2 C5:1 B4:1 B4:1 A4:1 G4:1 F#4:1 E4:2 G4:.5 F#4:.5 E4:1 A4:2 G4:1 A4:1 B4:1 C5:1 D5:1 E5:1 B4:1 A4:1 G4:1 F#4:1 E4:3';
  const DECK = 'C5:1.5 Bb4:.5 A4:1 G4:1 F4:1 G4:1 A4:1 F4:1 G4:.5 A4:.5 Bb4:.5 G4:.5 A4:1.5 G4:.5 F4:1 E4:1 F4:2 C5:1.5 Bb4:.5 A4:1 G4:1 F4:1 G4:1 A4:1 F4:1 G4:.5 A4:.5 Bb4:.5 G4:.5 A4:1.5 G4:.5 F4:1 E4:1 F4:2 G4:1.5 A4:.5 Bb4:1 G4:1 A4:1.5 Bb4:.5 C5:1 G4:1 A4:.5 B4:.5 C5:1 D5:.5 E5:.5 F5:1 E5:1 D5:1 C5:2 C5:1.5 Bb4:.5 A4:1 G4:1 F4:1 G4:1 A4:1 F4:1 D5:.5 D5:.5 D5:.5 D5:.5 C5:1.5 Bb4:.5 A4:1 G4:1 F4:2';
  const WISH = 'D4:1 G4:1 G4:.5 A4:.5 G4:.5 F#4:.5 E4:1 E4:1 E4:1 A4:1 A4:.5 B4:.5 A4:.5 G4:.5 F#4:1 D4:1 D4:1 B4:1 B4:.5 C5:.5 B4:.5 A4:.5 G4:1 E4:1 D4:.5 D4:.5 E4:1 A4:1 F#4:1 G4:2', TIDE = 'D4:1 G4:1 G4:1 G4:1 F#4:2 F#4:1 G4:1 F#4:1 E4:1 D4:2 A4:1 B4:1 A4:1 G4:1 D5:1 D4:1 D4:.5 D4:.5 E4:1 A4:1 F#4:1 G4:2';
  const STILL = 'G4:1.5 A4:.5 G4:1 E4:3 G4:1.5 A4:.5 G4:1 E4:3 D5:2 D5:1 B4:3 C5:2 C5:1 G4:3 A4:2 A4:1 C5:1.5 B4:.5 A4:1 G4:1.5 A4:.5 G4:1 E4:3 A4:2 A4:1 C5:1.5 B4:.5 A4:1 G4:1.5 A4:.5 G4:1 E4:3 D5:2 D5:1 F5:1.5 D5:.5 B4:1 C5:3 E5:3 C5:1 G4:1 E4:1 G4:1.5 F4:.5 D4:1 C4:6';
  { const f0 = vkPrepare; vkPrepare = async tell => {
    if (A.on && !SONG.done) { SONG.done = 1; const rich = VR.tier.id === 'high'; await VR.tone.make(rich ? ['noise', 'hush', 'owl', 'dog', 'breath', 'tick', 'clock', 'cuckoo', 'stone', 'board', 'jingle', 'skate', 'ring', 'creak'] : ['noise', 'tick']); if (rich) (async () => {   /* the singers take a second or two: they are made beside the packing */
      const b = 60, a2 = .4 + 36 * b / 98, p2 = a2 + 36 * b / 98 + .35, p3 = p2 + 75.5 * b / 124, p4 = p3 + 64 * b / 138 + .05, w = b / 164;
      SONG.calm = await VR.tone.choir([...notes(TANN, .4 - .5 * b / 98, 98), ...notes(TANN, a2 - .5 * b / 98, 98), ...notes(REST, p2 - b / 124, 124, -2), ...notes(DECK, p3, 138), ...notes(WISH, p4 - w, 164, -2), ...notes(TIDE, p4 + 23 * w, 164, -2), ...notes(WISH, p4 + 47 * w, 164, -2)].filter(n => n[0] >= 0), 136.4814, { sr: 12000, seed: 5, vowel: .55, who: [[0, 1], [0, .8], [0, .7], [-12, 1], [-12, .85]], rms: .1 });
      const s2 = .5 + 72 * b / 138 + .2; SONG.box = await VR.tone.choir([...notes(STILL, .5, 138), ...notes(STILL, s2, 134)], 65.1432, { sr: 8000, seed: 9, vowel: .25, who: [[0, 1], [0, .7], [-12, .9], [-12, .8], [-12, .5]], rms: .1 }); })().catch(e => VR.fault('singers', e)); }
    return f0(tell); }; }
}
