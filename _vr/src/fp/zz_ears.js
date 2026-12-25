/* ---------- The woods, the camp and the flight, for the ears ----------
   The same as kn/zz_ears.js does for the village: each call of the flat game's Snd gets a place (the trunk that is struck, the crown that
   comes down, the deer that bolts, the chimney below), and the place gets an air of its own: wind in the crowns, leaves, later snow, a
   brook, the kettle over the fire; in the sleigh the wind at both ears and the team ahead, and over the clouds nothing at all. */
{
  const A = VR.ears, dice = A.dice, C = CLIPS.beds; let E = null;
  const on = () => E && E.open && E.c === Snd.ctx, wood = () => scene === forest.scene, HEAD = V(), HAND = V(), OTHER = V(), SLED = V(), NEAR = V(), FAR_ = V(), BROOK = V(), p0 = V(), ROUND = { round: 1 };

  /* --- where is it? --- */
  const stack = Array.from({ length: 14 }, () => ({ x: 0, y: 0, z: 0, who: null, up: 0, ref: 2 })), W = { x: 0, y: 0, z: 0, o: { v: 1, ref: 2, roll: 1, hold: .5, who: null, up: 0, dull: 0 } }; let top = -1, cur = null, curP = null;
  const spot = (x, y, z, ref = 2, roll = 1, who = null, up = 0, dull = 0) => { W.x = x; W.y = y; W.z = z; const o = W.o; o.ref = ref; o.roll = roll; o.who = who; o.up = up; o.dull = dull; return W; };
  const busy = (x, y, z, who, up, ref, f, a, b, c) => { if (!on() || top > 11) return f(a, b, c); const q = stack[++top]; q.x = x; q.y = y; q.z = z; q.who = who; q.up = up; q.ref = ref; try { return f(a, b, c); } finally { top--; } };
  /* the crown of a tree on its way down: the sound goes with it */
  const falling = []; const crown = t => { let q = falling.find(f => f.t === t); if (!q) { q = { t, x: t.x, y: t.y + 1, z: t.z }; if (falling.length > 5) falling.shift(); falling.push(q); } return q; };
  const dropCrowns = () => { for (let i = falling.length - 1; i >= 0; i--) { const q = falling[i], t = q.t; if (t.st !== 'fall') { if (t.st === 'gone' || !t.st) falling.splice(i, 1); continue; } const a = 1.5 * Math.pow(Math.min(1, t.f), 2.7), h = 3.1 * t.s; q.x = t.x + t.dir.x * Math.sin(a) * h; q.z = t.z + t.dir.z * Math.sin(a) * h; q.y = t.y + .4 + Math.cos(a) * h * Math.min(1, .3 + t.f); } };
  { const f0 = sweet; sweet = a => { const t = a.tree; return busy(t.x + (K.x - t.x) * .32, K.y + .95, t.z + (K.z - t.z) * .32, null, 0, 2, f0, a); }; }
  { const f0 = fell; fell = t => busy(t.x, t.y + 3.2 * t.s, t.z, null, 0, 2.6, f0, t); }
  { const f0 = push; push = (t, a) => { if (!on()) return f0(t, a); const q = crown(t); return busy(q.x, q.y, q.z, q, 0, 5, f0, t, a); }; }
  { const f0 = domino; domino = t => { if (!on()) return f0(t); const q = crown(t); return busy(q.x, q.y, q.z, null, 0, 4, f0, t); }; }
  { const f0 = woodIn; woodIn = () => busy(K.sx || K.x, K.y + .4, K.sz || K.z, null, 0, 2.4, f0); }
  { const f0 = roped; roped = d => busy(d.x, d.y + 1, d.z, d.root.position, 1, 2.4, f0, d); }

  const deerAt = x => DEER.list.find(d => d.x === x), some = (L, f) => { let b = null, m = 1e9; for (const q of L) { if (!f(q)) continue; const d = Math.hypot(q.x - K.x, q.z - K.z); if (d < m) { m = d; b = q; } } return b; };
  const team = (ref = 3.4) => spot(NEAR.x, NEAR.y, NEAR.z, ref, 1, NEAR), feet = () => spot(K.x + Math.cos(K.rot) * .13 * K.side, K.y + .05, K.z - Math.sin(K.rot) * .13 * K.side, 2.4), inHand = () => spot(HAND.x, HAND.y, HAND.z, 2, 1, HAND);
  const steeple = () => { const f = village.foot; return f && !wood() ? spot(f.x, f.y + 10, f.z, 34, .8, null, 0, G.mode === 'end' ? .35 : 0) : ROUND; };
  const where = (k, o) => {
    const q = top >= 0 ? stack[top] : null, tr = K.act && K.act.tree, x = o && o.x;
    switch (k) {
      case 'riser': case 'stage': case 'shimmer': case 'born': return ROUND;
      case 'step': case 'splash': return feet(); case 'swing': case 'rope': case 'pick': case 'gift': case 'glass': return inHand(); case 'munch': return spot(HEAD.x, HEAD.y - .12, HEAD.z, 2, 1, HEAD);
      case 'chop': return tr ? spot(tr.x + (K.x - tr.x) * .32, K.y + .95, tr.z + (K.z - tr.z) * .32, 2.4) : inHand();
      case 'crash': { const t = forest.trees.find(t => t.x === x); if (t && t.dir) return spot(t.x + t.dir.x * 2.8 * t.s, t.y + .4, t.z + t.dir.z * 2.8 * t.s, 5); break; }
      case 'log': if (o && o.v === .5) { const l = logs.find(l => l.st === 'ground' && l.vy < -1 && l.y < .22); if (l) return spot(l.x, l.g + .2, l.z, 2.2); } else if (o && o.v === 1.1) return spot(PILE.x + 1.6, groundH(PILE.x + 1.5, PILE.z) + .8, PILE.z, 2.4); return spot(HEAD.x, HEAD.y - .5, HEAD.z, 2, 1, HEAD, -.5);
      case 'pop': case 'find': { if (K.act && K.act.k === 'find' && k === 'find') return inHand(); const s = shrooms.find(s => s.x === x && s.st === 'up') || some(shrooms, s => s.st === 'up' && s.g >= 1); if (s) return spot(s.x, lift(s.x, s.z) + .4, s.z, 2.2); break; }
      case 'snort': case 'grunt': { const d = deerAt(x); if (d) return spot(d.x, d.y + 1.2, d.z, k === 'snort' ? 4 : 3, 1, d.root.position, 1.2); break; }
      case 'got': break; case 'bells': case 'hooves': if (!wood() || G.mode === 'launch') return team(5); if (!q) return spot(RAIL.x - 1.25, groundH(RAIL.x, RAIL.z) + 1.1, RAIL.z, 3); break;
      case 'hammer': if (!q) return spot(STOCKS.x, groundH(STOCKS.x, STOCKS.z) + .9, STOCKS.z, 3); break;
      case 'drop': { const g = F.gifts[F.gifts.length - 1]; if (g) return spot(g.p.x, g.p.y, g.p.z, 3, 1, g.m.position); break; }
      case 'chime': case 'miss': { const g = F.gifts.find(g => g.end && g.t === 0); if (g) return k === 'chime' && g.h ? spot(g.h.top.x, g.h.top.y, g.h.top.z, 11, .85) : spot(g.e.x, g.e.y, g.e.z, 7, 1); break; }
      case 'bigbell': return steeple(); case 'owl': { const a = dice(TAU), r = dice(20, 34); return spot(K.x * .5 + Math.sin(a) * r, 7, K.z * .5 + Math.cos(a) * r, 12, 1); }
    }
    if (q) return spot(q.x, q.y, q.z, q.ref, 1, q.who, q.up); return spot(HEAD.x, HEAD.y - .5, HEAD.z, 2, 1, HEAD, -.5);
  };
  { const f0 = Snd.play; Snd.play = function (k, o) { if (!on()) return f0.call(this, k, o); const c = cur, p = curP; cur = c === ROUND ? ROUND : where(k, o); curP = null; try { const r = f0.call(this, k, o); if (k === 'step' && curP && E.first && E.rich && dice() < .11) E.tone('tick', dice(5) | 0, curP, dice(.10, .22), dice(1.15, 1.7), dice(.05), .15); /* a twig under his boot */ return r; } finally { cur = c; curP = p; } }; }
  /* one recording: to its place instead of the bus. The small bells of the flight are called without a word before them */
  { const f0 = Snd.clip; Snd.clip = function (bank, k, o = {}) {
    if (!on() || bank !== 'sfx') return f0.call(this, bank, k, o); let P = curP; if (!P) { const w = cur || (/^(bell|ding)/.test(k) && !wood() ? team() : where('', o)); if (w === ROUND) P = E.magic; else { w.o.hold = .4; P = E.take(w.x, w.y, w.z, w.o); } if (cur) curP = P; }
    const pan = this.pan, near = P.now === undefined ? 1 : Math.sqrt(Math.min(1, P.now)); this.pan = 0; let r = null; try { r = f0.call(this, bank, k, { ...o, to: P.g || P, wet: (o.wet || 0) * near * .85 }); } finally { this.pan = pan; } if (r && P.keep) P.keep(this.ctx.currentTime + (o.delay || 0) + r.d + .1); return r;
  }; }

  /* ---------- the flight: the wind at each ear, and the team ahead --- */
  const rush = () => {
    const c = E.c, m = c.createChannelMerger(2); m.connect(E.bus); const b = Snd.buf.beds; E.rush = [0, 1].map(i => { const lp = c.createBiquadFilter(), g = E.gain(0), fl = E.gain(1); lp.type = 'lowpass'; lp.frequency.value = 900; lp.Q.value = -3; lp.connect(g); g.connect(fl); fl.connect(m, 0, i);
      const s = E.slices(lp, b, C.wind[0], C.wind[1], { lo: 2.2, hi: 4.4, fade: 1 }), n = E.voice(lp, 'bandpass', { take: i, rate: 1.1 + i * .13, hz: 700, q: .5 }), lo = E.voice(g, 'lowpass', { take: 1 - i, rate: .9, hz: 120, q: 1 });
      /* it beats: a slow noise pulls at the loudness */
      const f = E.voice(E.gain(0), 'lowpass', { take: i, rate: .55 + i * .08, hz: 7, q: 1 }); f.g.disconnect(); f.g.connect(fl.gain); return { lp, g, s, n, lo, f, v: 0 }; });
  };
  const fly = { v: 0, x: 0, y: 0, z: 0, hush: 0, beat: [0, 0, 0, 0], n: 0 };
  const rushStep = (dt, t) => {
    const p = sleigh.root.position, one = E.first, air = !wood() || (G.mode === 'launch' && Lq.t > 1.7); let v = 0; if (air && dt > .002) { v = Math.hypot(p.x - fly.x, p.y - fly.y, p.z - fly.z) / dt; if (v > 60) v = fly.v; } fly.x = p.x; fly.y = p.y; fly.z = p.z; fly.v += (v - fly.v) * (1 - Math.exp(-dt * 3.2));
    /* over the clouds: high at the beginning, for a breath on the crests of the way, and for good before the moon */
    const moon = G.mode === 'moon' || G.mode === 'end', over = !air ? 0 : moon ? (Mn.sh ? 1 : sstep(1.2, 3.4, Mn.t)) : G.mode === 'fly' ? Math.max(sstep(9, 22, F.alt), .55 * sstep(6.4, 8.2, hump(F.s))) : 0; fly.hush += (over - fly.hush) * (1 - Math.exp(-dt * (over > fly.hush ? 3.4 : 2)));
    const w = air && !(moon && Mn.sh) ? Math.pow(clamp(fly.v / 17, 0, 1.5), 1.5) * (1 - .97 * fly.hush) * (one ? 1 : .42) : 0; fly.w = w; E.air.wind = Math.max(E.air.wind, clamp(w)); if (!E.rush) return;
    /* the ear that is turned into the wind hears more of it, and the other lies in the lee of his head */
    const m = VR.me.yaw, r = sleigh.root.rotation.y, side = Math.sin(m + Math.PI - r); for (let i = 0; i < 2; i++) { const e = E.rush[i], face = clamp(.62 + (i ? 1 : -1) * side * .48, .14, 1.1), k = w * face; if (Math.abs(k - e.v) > .004) { e.v = k; e.g.gain.setTargetAtTime(k, t, .10); e.lp.frequency.setTargetAtTime(420 + 2900 * Math.min(1.2, w) * face, t, .12); } }
  };
  let lean = 0; const FOUR = [0, 1, 4, 5], teamStep = t => {
    const T_ = G.team, up = !wood() || G.mode === 'launch'; if (!up || !T_ || T_.length < 6) return; const a = T_[0].root.position, b = T_[1].root.position, c = T_[4].root.position, d = T_[5].root.position; NEAR.set((a.x + b.x) / 2, (a.y + b.y) / 2 + .8, (a.z + b.z) / 2); FAR_.set((c.x + d.x) / 2, (c.y + d.y) / 2 + .8, (c.z + d.z) / 2); if (!E.rich || G.mode === 'title') return; { const s = Math.abs(In.x) > .5 ? Math.sign(In.x) : 0; if (s !== lean) { lean = s; if (s) for (let i = 0; i < 3; i++) E.play(Snd.buf.sfx && bell(), i ? E.near : E.far, dice(.08, .16), dice(.9, 1.1), i * dice(.05, .13)); } }
    for (let i = 0; i < 4; i++) { const q = T_[FOUR[i]], n = Math.floor(q.phase / TAU); if (n === fly.beat[i]) continue; fly.beat[i] = n; const P = i < 2 ? E.near : E.far, k = clamp(fly.v / 13, .25, 1) * (E.first ? 1 : .7); E.tone('gallop', dice(3) | 0, P, .22 * k * dice(.7, 1), dice(.9, 1.15), dice(.04)); if (dice() < .72) E.play(Snd.buf.sfx && bell(), P, .13 * k * dice(.5, 1.1), dice(.95, 1.12), dice(.10)); }
  };
  /* one of the five recorded harness bells, cut out of the long tape once */
  const bells = []; const bell = () => { if (!bells.length) { const b = Snd.buf.sfx; if (!b) return null; /* not there yet */ const r = b.sampleRate; for (let i = 0; i < 5; i++) { const [at, d] = CLIPS.sfx['bell_' + i], n = d * r | 0, q = new AudioBuffer({ numberOfChannels: 1, length: n, sampleRate: r }), y = q.getChannelData(0), x = b.getChannelData(0), o = at * r | 0; for (let j = 0; j < n; j++) y[j] = x[o + j] * Math.min(1, (n - j) / 900); bells.push(q); } } return bells[dice(5) | 0]; };

  A.game.fp = {
    open(e, B) {
      E = e; const one = E.first; E.out.gain.value = one ? .52 : .68; E.head.gain.value = .62; E.magic = E.gain(.50, Snd.out);   /* as loud as the box was, no louder */ E.sneak = 0; E.rush = null; E.made = 0; E.grass = 0; fly.v = fly.w = 0;
      E.mouth = one ? E.head : E.fix(HEAD.x, HEAD.y, HEAD.z, { ref: 3, who: HEAD, v: .78 }); B.vox = E.mouth; B.fx = E.magic; if (E.rich) { E.windOn(); E.fire = E.fix(FIRE.x, .55, FIRE.z, { ref: 2, roll: 1.2 }); E.pot = E.fix(FIRE.x, 1.1, FIRE.z, { ref: 1.3, roll: 1.4 }); E.brook = E.fix(0, 0, 0, { ref: 2.2, roll: 1.25, who: BROOK }); E.sledP = E.fix(0, 0, 0, { ref: 2, who: SLED }); E.near = E.fix(0, 0, 0, { ref: 3.2, who: NEAR }); E.far = E.fix(0, 0, 0, { ref: 3.2, who: FAR_ }); }
      else E.fire = E.fix(FIRE.x, .55, FIRE.z, { ref: 2, roll: 1.2 });
      E.often(6, 17, () => { if (!wood() || G.mode !== 'play') return 5; const snow = U.uSnow.value, a = dice(TAU), r = dice(5, 13); if (dice() < snow) { const P = E.take(K.x + Math.sin(a) * r, dice(1.5, 6), K.z + Math.cos(a) * r, { ref: 3, hold: .8 }); E.tone('tick', dice(5) | 0, P, dice(.06, .18), dice(.7, 1.1), 0, .3); } else { const P = E.take(K.x + Math.sin(a) * r, 5, K.z + Math.cos(a) * r, { ref: 4, hold: 2 }); E.tone('creak', dice(3) | 0, P, dice(.03, .07), dice(.7, .95), 0, .25); } });
      /* the herds: a soft snort here and there. At the rail and on the rope they wear bells */
      E.often(5, 13, () => { if (!wood() || G.mode !== 'play') return 5; const L = DEER.list.filter(d => !d.gone && Math.hypot(d.x - K.x, d.z - K.z) < 26); if (!L.length) return 6; const d = L[dice(L.length) | 0], tame = d.st === 'rail' || d.st === 'lead'; cur = spot(d.x, d.y + 1.3, d.z, 2.6, 1, d.root.position, 1.3); curP = null; Snd.clip('sfx', 'grunt_0', { v: dice(.05, .10), rate: dice(1.15, 1.5) }); if (tame) E.play(bell(), curP, .10, dice(.9, 1.1), dice(.3)); cur = curP = null; });
      E.often(3, 8, () => { if (!wood() || !G.deer || !E.rich) return 6; const d = DEER.list.filter(d => d.st === 'rail')[dice(G.deer) | 0]; if (d) E.play(Snd.buf.sfx && bell(), E.take(d.x, d.y + 1.2, d.z, { ref: 2.4 }), dice(.04, .10), dice(.9, 1.1)); });
      /* the sleigh works in its joints, more when he leans on a rein, and then the team shakes its bells */
      E.often(2.4, 7, () => { if (wood() && G.mode !== 'launch' || G.mode === 'end' || !E.rich) return 4; const p = sleigh.root.position; E.tone('creak', 3, E.take(p.x, p.y + .5, p.z, { ref: 2, who: p, up: .5 }), dice(.03, .07) * (1 + Math.abs(In.x)), dice(.8, 1.15)); });
    },
    close() { const B = Snd.beds; if (E && E.sneak && B.sneak) { try { B.sneak.disconnect(E.round); } catch (x) { } B.sneak.connect(Snd.bed); E.sneak = 0; } if (E && E.magic) { const m = E.magic; setTimeout(() => m.disconnect(), 3000); } },
    step(e, dt, t) {
      const one = E.first, m = VR.me; if (one) { HEAD.copy(m.eye); HAND.copy(VR.hand3[1].p); OTHER.copy(VR.hand3[0].p); } else if (wood() && G.mode === 'play') { HEAD.set(K.x, K.y + 1.6, K.z); HAND.set(K.x + Math.sin(K.rot) * .4, K.y + 1.1, K.z + Math.cos(K.rot) * .4); } else { const p = sleigh.root.position; HEAD.set(p.x, p.y + 1.7, p.z); HAND.copy(HEAD); }
      dropCrowns(); if (E.sledP) { SLED.set(K.sx || 0, K.y + .15, K.sz || 0); } rushStep(dt, t); teamStep(t);
      for (const d of K.lead) { d.vkGo = (d.vkGo || 0) + d.v * dt; if (d.vkGo > .95) { d.vkGo = 0; if (E.rich && Snd.buf.sfx) E.play(bell(), E.take(d.x, d.y + 1.1, d.z, { ref: 2.4, who: d.root.position, up: 1.1, hold: .8 }), dice(.05, .11), dice(.92, 1.1)); } }
    },
    slow(e, t) {
      const b = Snd.buf.beds, B = Snd.beds, w = wood(), one = E.first, snow = U.uSnow.value, play = w && G.mode !== 'launch'; if (b && !E.made) { E.made = 1; E.fireS = E.slices(E.fire, b, C.fire[0], C.fire[1], { lo: 2, hi: 4, fade: .7 }); if (E.rich) { const W_ = E.W; E.leafS = [0, 1].map(i => E.slices(W_[i].P, b, C.autumn[0], C.autumn[1], { lo: 3.5, hi: 7, fade: 1.6 })); E.snowS = [0, 1].map(i => E.slices(W_[i].P, b, C.winter[0], C.winter[1], { lo: 3.5, hi: 7, fade: 1.6 })); E.sledS = E.slices(E.sledP, b, C.sled[0], C.sled[1], { lo: 1.8, hi: 3, fade: .5 }); rush(); E.leaf = E.voice(W_[2].P, 'highpass', { tone: 'leaves', hz: 1500 }); E.water = E.voice(E.brook, 'lowpass', { tone: 'brook', hz: 5200 }); E.simmer = E.voice(E.pot, 'lowpass', { tone: 'kettle', hz: 7000 }); E.hush = E.voice(E.round, 'highpass', { tone: 'hush', hz: 2600 }); } }
      if (B.sneak && !E.sneak) { E.sneak = 1; try { B.sneak.disconnect(Snd.bed); } catch (x) { } B.sneak.connect(E.round); }
      E.tune.gain.setTargetAtTime(w ? (one ? .86 : .90) * (G.sneak ? .8 : 1) : .86 + .14 * fly.hush, t, .5); if (!E.made) return; E.fireS.set(play ? (one ? .56 : .90) : 0); if (!E.rich) return;
      /* before the flight begins the wind is in the crowns; up there it is his own */
      E.windStep(t, play ? (one ? .26 : .32) : !w && !one ? .16 * (1 - fly.hush) : 0, one ? .55 : .9); const g = A.gust(t), h = A.gust(t - 1.3), q = play ? (one ? .20 : .24) : 0; E.leafS[0].set(q * (1 - snow) * (.36 + 1.0 * g)); E.leafS[1].set(q * .8 * (1 - snow) * (.36 + 1.0 * h)); E.snowS[0].set(q * 1.1 * snow * (.28 + 1.05 * g)); E.snowS[1].set(q * .9 * snow * (.28 + 1.05 * h));
      E.leaf.set(play ? (1 - snow) * (.05 + .55 * A.gust(t - .4)) : 0); E.hush.set(play ? .05 * sstep(.35, .9, snow) : 0); E.simmer.set(play ? (one ? .42 : .20) : 0); E.sledS.set(play && G.mode === 'play' && hasSled() && !K.behind ? .50 * clamp(Math.hypot(K.vx, K.vz) / 8) : 0);
      let bd = 1e9, bp = null; const ex = E.eye.x, ez = E.eye.z; if (play) for (let i = 0; i < streamPts.length; i++) { const p = streamPts[i], d = (p.x - ex) * (p.x - ex) + (p.z - ez) * (p.z - ez); if (d < bd) { bd = d; bp = p; } } if (bp) { BROOK.x += (bp.x - BROOK.x) * .35; BROOK.z += (bp.z - BROOK.z) * .35; BROOK.y = groundH(bp.x, bp.z); } E.water.set(play ? (one ? .85 : .60) * (1 - sstep(.45, .8, snow)) : 0);
      /* the roofs he passes push the air aside: each one brushes by on its own side */
      if (one && G.mode === 'fly' && fly.v > 5) for (const h of village.all) { const x = alongTo(h, F.s), n = F.lap; if (F.t < 1) h.vkBy = -1; if (x < 1 || x > 8 || h.vkBy === n) continue; h.vkBy = n; const p = sleigh.root.position, d = Math.hypot(h.lat - F.lat, p.y - h.top.y); if (d < 9) E.tone('swish', dice(2) | 0, E.take(h.top.x, h.top.y - .6, h.top.z, { ref: 4, roll: 1.3, hold: 1.6 }), .34, dice(.85, 1.15), Math.max(0, x / fly.v - .45)); }
      for (const r of E.rush) { const k = !w || G.mode === 'launch' ? 1 : 0; r.s.set(k * .42); r.n.set(k * .46, 520 + 500 * Math.min(1.3, fly.w)); r.lo.set(k * .42, 90 + 60 * fly.w); r.f.set(k * 2.4); }
    }
  };
  { const f0 = Snd.build; Snd.build = function () { A.cap(this, () => f0.call(this)); }; }
  /* ---------- made while the title says "packing" ---------- */
  { const L = vkFirst.land, f0 = L && L.load; if (f0) L.load = async function () { const r = await f0.apply(this, arguments); if (A.on) await VR.tone.make(VR.tier.id === 'high' ? ['noise', 'hush', 'leaves', 'brook', 'kettle', 'tick', 'creak', 'gallop', 'ring', 'swish'] : ['noise', 'tick']); return r; }; }
}
