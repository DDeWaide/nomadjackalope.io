/* ---------- Ears: in god mode and in first person every sound comes from where it happens ----------
   Beside the chest nothing changes: there everything comes out of the box (VR.hear in 48_warm.js). In the two open views the listener is
   the player's head, in the units of the game's world, and a sound stands where its cause stands. About two dozen panners (HRTF) are
   made once and used again and again; a sound close by is never louder than it was before.

   For everybody:

     const n = VR.soundAt(x, y, z, { v, ref, roll, hold, who, up, dull });
       A place in the current game's world to connect to, or null while there is no sound yet (then make none). Example:
         const n = VR.soundAt(p.x, p.y, p.z, { v: .3, hold: 1 }); if (n) { const o = n.context.createOscillator(); o.connect(n); o.start(); o.stop(n.context.currentTime + .2); }
       v: how loud (1). ref: metres from the ear up to which it is as loud as it was made (2). roll: how fast it fades beyond that (1).
       hold: seconds until the place may be given to another sound (2). who: something with x and z (and y) that moves; the sound goes
       along, up metres above it. dull: 0 clear to 1 behind a wall. Leave the node's own gain alone: the distance is in it.

     VR.airOf('kn')  ->  { wind, from, inside, node }
       The air of a game. wind: 0..1, how hard it blows this moment, from: out of which direction (radians, 0 is +z, a quarter turn +x),
       inside: 0..1, indoors. Let things sway with it and he sees the gust that he hears. node: for sounds that are all round him.

     VR.tone.get('jingle', i)  ->  a short sound made in code, as an AudioBuffer (48_tones.js has the list).

   Everything ends in the game's own Snd.out, so "Sound: off" and the pause silence it. ?ears=0 gives back the sound as it was.
   What each game does with this: kn/zz_ears.js, fp/zz_ears.js. How to listen without ears: test/ears.py. */
const ears = VR.ears = { on: VR.q.get('ears') !== '0', game: {}, airs: {}, POOL: 11, SMALL: 7, MAKEUP: .636 };
{
  const NONE = {}, clamp01 = x => x < 0 ? 0 : x > 1 ? 1 : x, qh = new Q4(), qy = new Q4(), fwd = new V3(), upv = new V3(), pt = new V3(), eyeRig = new V3();
  VR.airOf = id => ears.airs[id] || (ears.airs[id] = { wind: 0, from: 0, inside: 0, node: null });

  /* dice for time: the same moment always throws the same number, so a gust can be asked for a second later on the other side */
  const cast = i => { i = Math.imul(i ^ 0x27d4eb2d, 0x9E3779B1); i ^= i >>> 15; i = Math.imul(i, 0x85EBCA6B); i ^= i >>> 13; return (i >>> 0) / 4294967296; };
  const slow = ears.slow = (t, s) => { const i = Math.floor(t), f = t - i, u = f * f * (3 - 2 * f), a = cast(i * 7919 + s * 104729); return a + (cast((i + 1) * 7919 + s * 104729) - a) * u; };
  /* 0 a lull, 1 a gust. They come every ten seconds or so, with smaller ones in them */
  ears.gust = t => clamp01(1.1 * (.95 * slow(t / 9.5, 1) + .42 * slow(t / 3.7, 2) + .16 * slow(t / 1.15, 3) - .46));
  ears.dice = tone.dice(77);   /* its own, so that the games' dice fall as they always did */
  const RISE = new Float32Array(33).map((_, i) => Math.sin(i / 32 * Math.PI / 2)), FALL = new Float32Array(33).map((_, i) => Math.cos(i / 32 * Math.PI / 2));

  /* ---------- a place: gain (loudness and distance), a filter (far away, behind something), the direction ---------- */
  class Place {
    constructor(E, to) {
      const c = E.c; this.E = E; this.g = c.createGain(); this.lp = c.createBiquadFilter(); this.pan = c.createPanner(); this.g.gain.value = 0; this.lp.type = 'lowpass'; this.lp.frequency.value = 19000; this.lp.Q.value = -3;
      this.pan.panningModel = E.model; this.pan.distanceModel = 'inverse'; this.pan.rolloffFactor = 0; this.g.connect(this.lp); this.lp.connect(this.pan); this.pan.connect(to);
      this.x = this.y = this.z = this.py = this.pz = 0; this.px = 1e9; this.v = 1; this.ref = 2; this.roll = 1; this.dull = 0; this.shut = 0; this.who = null; this.up = 0; this.until = 0; this.fresh = true; this.now = 0; this.hz = 0; this.d = 1; this.look = 0; this.rq = this.kq = -1; this.rv = this.kv = 1;
    }
    /* sets it down somewhere at once */
    at(x, y, z, o = NONE) { this.x = x; this.y = y; this.z = z; this.v = o.v === undefined ? 1 : o.v; this.ref = o.ref || 2; this.roll = o.roll === undefined ? 1 : o.roll; this.dull = o.dull || 0; this.who = o.who || null; this.up = o.up || 0; this.set(this.E.c.currentTime, true); return this; }
    /* where it is, how far, how loud. snap: from this sample on; otherwise it glides */
    set(t, snap) {
      const E = this.E, w = this.who; if (w) { this.x = w.x; this.z = w.z; this.y = (w.y || 0) + this.up; } let x = this.x, y = this.y, z = this.z; if (!isFinite(x + y + z)) return;
      const e = E.eye, dx = x - e.x, dy = y - e.y, dz = z - e.z, d = this.d = Math.sqrt(dx * dx + dy * dy + dz * dz) / E.u, wide = this.ref > 1e6; let ref = this.ref, roll = this.roll;
      if (!E.first && !wide) { if (this.rq !== ref) { this.rq = ref; this.rv = 1.2 * Math.pow(ref / 2, .35); } ref = this.rv; roll = .85; }   /* a small world close by: all of it is near, and quiet things are not lost */
      if (E.first && !wide && E.hidden) { if (snap || --this.look < 0) { this.look = 9; this.shut = E.hidden(e, this); } } else this.shut = 0;
      const s = this.shut, q = Math.max(this.dull, s * .72); if (this.kq !== q) { this.kq = q; this.kv = Math.pow(.028, q); } const g = this.v * (d > ref ? ref / (ref + roll * (d - ref)) : 1) * (1 - .5 * s), hz = Math.max(170, 19000 / (1 + (wide ? 0 : d) / 45) * this.kv), G = this.g.gain, F = this.lp.frequency;
      if (snap) { G.cancelScheduledValues(t); G.setValueAtTime(g, t); F.cancelScheduledValues(t); F.setValueAtTime(hz, t); this.now = g; this.hz = hz; }
      else { if (Math.abs(g - this.now) > .008 * this.now + 1e-5) { G.setTargetAtTime(g, t, .03); this.now = g; } if (Math.abs(hz - this.hz) > .02 * this.hz) { F.setTargetAtTime(hz, t, .06); this.hz = hz; } }
      if (!E.open) { pt.set(x, y, z).applyMatrix4(VR.u.vrBox.value); x = pt.x; y = pt.y; z = pt.z; }   /* beside the chest the listener stands in the room, in metres */
      if (snap || Math.abs(x - this.px) + Math.abs(y - this.py) + Math.abs(z - this.pz) > .002) { this.px = x; this.py = y; this.pz = z; const p = this.pan; if (p.positionX) { p.positionX.value = x; p.positionY.value = y; p.positionZ.value = z; } else p.setPosition(x, y, z); }
    }
    keep(t) { if (t > this.until) this.until = t; }
    /* A panner glides from its old direction to a new one in a twentieth of a second, and the first moment is what tells the ear where a
       thing is. So a used one is given a new head while it rests */
    renew() { const p = this.pan; if (this.E.model === 'HRTF') { p.panningModel = 'equalpower'; p.panningModel = 'HRTF'; } this.fresh = true; }
  }

  /* ---------- the ears of one game's sound engine ---------- */
  class Ears {
    constructor(S, id) {
      const c = S.ctx, g = (v, to) => { const n = c.createGain(); n.gain.value = v; if (to) n.connect(to); return n; };
      this.snd = S; this.c = c; this.id = id; this.rich = VR.tier.id === 'high'; this.model = this.rich ? 'HRTF' : 'equalpower'; this.open = this.first = false; this.eye = new V3(); this.u = 1; this.hidden = null; this.slowT = 0; this.air = VR.airOf(id); this.bus = this.W = this.lampP = null;
      /* blows, cries and falling things that come in heaps are held down a little, so that they do not bury the carols. What is
         quiet stays as it was. The gain behind it takes back what the browser adds by itself (its "makeup"). ?press=0 leaves them alone */
      let sum = S.out; if (VR.q.get('press') !== '0' && c.createDynamicsCompressor) { const p = this.press = c.createDynamicsCompressor(); p.threshold.value = -17; p.knee.value = 8; p.ratio.value = 2; p.attack.value = .010; p.release.value = .20; p.connect(g(ears.MAKEUP, S.out)); sum = p; }
      this.out = g(1, sum);        /* what stands at a place */
      this.head = g(1, sum);       /* what sounds inside his own head */
      this.round = g(1, S.out);    /* what is all round him */
      this.tune = g(1);            /* the carols, turned down a little where the place has its own voice */
      this.tune.connect(S.out); if (S.echo) this.out.connect(S.echo); this.air.node = this.round;
      this.list = []; this.fixed = []; this.runs = []; this.later = []; for (let i = 0; i < (this.rich ? ears.POOL : ears.SMALL); i++) this.list.push(new Place(this, this.out));
      /* the echo of a room of wood and wool: a few early walls, then short, warm, quickly gone */
      if (this.rich) { const r = c.sampleRate, n = r * .42 | 0, b = c.createBuffer(2, n, r); for (let k = 0; k < 2; k++) { const y = b.getChannelData(k), R = tone.dice(5 + k); let s = 0; for (const [t, a] of [[.0043, .8], [.0071, -.67], [.0113, .64], [.0162, -.53], [.0215, .48], [.0291, -.38]]) y[(t + R(.0012)) * r | 0] += a; for (let i = r * .004 | 0; i < n; i++) { const t = i / n; s += (R(-1, 1) - s) * (.62 - .50 * t); y[i] += s * Math.pow(1 - t, 3.4) * .5; } } const v = c.createConvolver(); v.buffer = b; this.room = g(1, v); v.connect(g(.55, S.out)); }
    }
    get live() { return this.snd.on && this.c.state === 'running'; }
    gain(v, to) { const n = this.c.createGain(); n.gain.value = v; if (to) n.connect(to.g || to); return n; }
    /* a place out of the pool. All taken: the sound goes along with its nearest neighbour */
    take(x, y, z, o = NONE) {
      const t = this.c.currentTime, L = this.list, till = t + (o.hold === undefined ? 2 : o.hold); let P = null, N = null, n = 1e18;
      for (let i = 0; i < L.length; i++) { const q = L[i]; if (q.until > t) { const d = (q.x - x) * (q.x - x) + (q.y - y) * (q.y - y) + (q.z - z) * (q.z - z); if (d < n) { n = d; N = q; } } else if (!P || (q.fresh && !P.fresh)) P = q; }
      if (!P) { if (N) N.keep(till); return N; } P.until = till; P.fresh = false; P.look = 0; return P.at(x, y, z, o);
    }
    /* a place that belongs to one thing for as long as the view is open */
    fix(x, y, z, o) { const P = new Place(this, this.bus); this.fixed.push(P); P.until = 1e18; return P.at(x, y, z, o); }
    /* plays a buffer at a place, or into any node. v: loud, r: fast, wait: seconds, wet: how much of it goes into the game's echo */
    play(b, to, v = 1, r = 1, wait = 0, wet = 0) { if (!b || !to || !this.live) return 0; const c = this.c, s = c.createBufferSource(), g = c.createGain(), t = c.currentTime + wait; s.buffer = b; s.playbackRate.value = r; g.gain.value = v; s.connect(g); g.connect(to.g || to); if (wet && this.snd.wet) g.connect(this.gain(wet * (to.now === undefined ? 1 : to.now), this.snd.wet)); s.onended = () => g.disconnect(); s.start(t); if (to.keep) to.keep(t + b.duration / r + .1); return b.duration / r; }
    tone(k, i, to, v, r, wait, wet) { return this.play(tone.get(k, i), to, v, r, wait, wet); }
    /* a tune that goes round, begun somewhere in the middle. from, len: which part of the recording */
    loop(b, to, at = 0, from = 0, len = b.duration) { const c = this.c, s = c.createBufferSource(), g = this.gain(0, to); s.buffer = b; s.loop = true; s.loopStart = from; s.loopEnd = Math.min(b.duration, from + len); s.connect(g); s.start(c.currentTime, from + ((at % len) + len) % len); const V = { g, stop() { try { s.stop(); } catch (e) { } g.disconnect(); } }; this.runs.push(V); return V; }

    /* --- what goes on and on --- */
    /* noise through a filter that moves: set(v, hz, q, glide) */
    voice(to, type, o = NONE) {
      const c = this.c, s = c.createBufferSource(), f = c.createBiquadFilter(), g = this.gain(0, to), b = tone.get(o.tone || 'noise', o.take || 0); s.buffer = b; s.loop = true; s.playbackRate.value = o.rate || 1; f.type = type; f.frequency.value = o.hz || 400; f.Q.value = o.q || .7; s.connect(f); f.connect(g); s.start(c.currentTime, b ? ears.dice(b.duration) : 0);
      const V = { s, f, g, v: 0, stop() { try { s.stop(); } catch (e) { } g.disconnect(); }, set(v, hz, q, k = .22) { const t = c.currentTime; if (Math.abs(v - V.v) > .004 * V.v + 1e-6) { g.gain.setTargetAtTime(v, t, k); V.v = v; } if (hz) f.frequency.setTargetAtTime(hz, t, k); if (q) f.Q.setTargetAtTime(q, t, k); } }; this.runs.push(V); return V;
    }
    /* a recording that is not played as it is, but in slices from anywhere in it, each fading into the next: nobody hears it come round */
    slices(to, b, from, len, o = NONE) {
      const c = this.c, V = { v: 0, g: this.gain(0, to), next: c.currentTime + .02, stop() { V.v = 0; V.next = 1e18; V.g.disconnect(); }, set(v, k = .3) { if (Math.abs(v - V.v) > .004 * V.v + 1e-6) { V.g.gain.setTargetAtTime(v, c.currentTime, k); V.v = v; } },
        step(t) { if (V.v <= 0 && V.next < t + 1.2) { V.next = t + .05; return; } if (V.next > t + .6) return; const f = o.fade || 1.1, d = Math.min(len - .05, ears.dice(o.lo || 2.6, o.hi || 4.8)), r = ears.dice(.95, 1.05) * (o.rate || 1), at = Math.max(t + .01, V.next), s = c.createBufferSource(), g = c.createGain(), w = d / r; s.buffer = b; s.playbackRate.value = r; g.gain.setValueAtTime(0, t); g.gain.setValueCurveAtTime(RISE, at, f); g.gain.setValueCurveAtTime(FALL, at + w - f, f); s.connect(g); g.connect(V.g); s.onended = () => g.disconnect(); s.start(at, from + ears.dice(len - d), d); V.next = at + w - f; } }; this.runs.push(V); return V;
    }
    /* takes the rumble out of a recording on its way to a place: a fire crackles, a wind breathes, and neither drones */
    thin(to, hz) { const f = this.c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = hz; f.Q.value = -3; f.connect(to.g || to); return f; }
    /* something that happens now and then, every lo to hi seconds. f may give back when it wants to be asked again */
    often(lo, hi, f) { const J = { t: this.c.currentTime + ears.dice(lo * .3, hi * .7), lo, hi, f }; this.later.push(J); return J; }

    /* --- the wind: three voices. A gust comes from one side, goes over the roofs and leaves on the other --- */
    windOn() { this.W = [0, 1, 2].map(i => { const P = this.fix(0, 0, 0, { ref: 1e9 }); return { P, V: this.voice(this.thin(P, 130), i < 2 ? 'lowpass' : 'bandpass', { take: i, rate: [1, .87, 1.06][i], hz: 300, q: [.6, .6, 2][i] }) }; }); this.flute = this.voice(this.W[2].P, 'bandpass', { take: 1, rate: 1.21, hz: 600, q: 14 }); }
    /* k: how much of it there is. high: 0 at the foot of a wall, 1 over the roofs. dull: 0 outside, 1 behind walls. put(W): sets the three places by hand */
    windStep(t, k, high, dull = 0, put) {
      const W = this.W, A = this.air, e = this.eye, R_ = 14 * this.u, a = ears.gust(t), b = ears.gust(t - 1.3), h = ears.gust(t - .6), from = A.from = .6 + 1.1 * (slow(t / 47, 9) - .5); A.wind = a * (k > 0 ? 1 - .8 * dull : 0); if (!W) return;
      if (put) put(W); else for (let i = 0; i < 3; i++) { const P = W[i].P, q = from + [0, 2.5, .5][i], y = i === 0 ? .12 : i === 1 ? .05 : .30 + 1.1 * (1 - high); P.x = e.x + Math.sin(q) * R_; P.z = e.z + Math.cos(q) * R_; P.y = e.y + y * R_; }
      const L = k * (1 - .55 * dull), D = 1 - .5 * dull; W[0].V.set(L * (.05 + .66 * a * a + .07 * high), (230 + 640 * a) * D); W[1].V.set(L * (.04 + .54 * b * b + .06 * high), (210 + 500 * b) * D); W[2].V.set(L * (1 - dull) * (.05 + .40 * h) * (.35 + .65 * high), 520 + 780 * h, .8 + .8 * h); this.flute.set(L * (1 - dull) * Math.max(0, h - .45) * .55 * (.3 + .7 * high), 470 + 420 * h + 60 * Math.sin(t * .7), 14);
    }

    /* --- god mode: the lantern in his free hand (14_lamp.js). Its ring creaks at every turn of a hard swing, and the flame flutters in the draught --- */
    lantern(dt, t) {
      if (typeof lamp === 'undefined' || this.first || !this.rich || !(dt > .001)) return; const L = lamp, on = L.k > .5; let P = this.lampP; if (!P) { if (!on) return; const p = VR.u.vrLamp.value; P = this.lampP = this.fix(p.x, p.y, p.z, { ref: .8 }); this.flame = this.voice(P, 'bandpass', { take: 1, rate: .85, hz: 420, q: .8 }); this.swung = { x: L.d.x, y: L.d.y, z: L.d.z, w: 0, low: 0, t: 0, f: 0 }; }
      const p = VR.u.vrLamp.value, q = this.swung; P.x = p.x; P.y = p.y; P.z = p.z; const w = on ? Math.min(14, Math.hypot(L.d.x - q.x, L.d.y - q.y, L.d.z - q.z) / dt) : 0; q.x = L.d.x; q.y = L.d.y; q.z = L.d.z; q.w += (w - q.w) * (1 - Math.exp(-dt * 26));
      q.low = Math.min(q.low, q.w); if (q.w > 2.4 && q.w > q.low + 1.4 && t > q.t) { q.low = q.w; q.t = t + .3; const k = Math.min(1, (q.w - 2.4) / 5); this.tone('ring', ears.dice(4) | 0, P, .018 + .05 * k, ears.dice(.88, 1.1)); }
      if (t > q.f) { q.f = t + .035; this.flame.set(on ? (.020 + .10 * Math.min(1, q.w / 6)) * (.45 + 1.1 * slow(t * 8.5, 31)) : 0, 330 + 420 * slow(t * 5, 32), 0, .035); }
    }

    /* --- once a frame --- */
    /* nine numbers for the browser's sound, and each costs a thirtieth of a millisecond: a third of them in every picture, all of them only at the start */
    listen(p, turn, all) {
      const L = this.c.listener; if (turn) { qy.setFromAxisAngle(UPY, seen.yaw); qh.copy(qy).multiply(headR.q); } else qh.copy(headR.q); fwd.set(0, 0, -1).applyQuaternion(qh); upv.set(0, 1, 0).applyQuaternion(qh); if (!isFinite(p.x + p.y + p.z + fwd.x)) return;
      const k = this.turnNo = ((this.turnNo || 0) + 1) % 3; if (L.positionX) { if (all || k === 0) { L.positionX.value = p.x; L.positionY.value = p.y; L.positionZ.value = p.z; } if (all || k === 1) { L.forwardX.value = fwd.x; L.forwardY.value = fwd.y; L.forwardZ.value = fwd.z; } if (all || k === 2) { L.upX.value = upv.x; L.upY.value = upv.y; L.upZ.value = upv.z; } } else { L.setPosition(p.x, p.y, p.z); L.setOrientation(fwd.x, fwd.y, fwd.z, upv.x, upv.y, upv.z); }
    }
    step(dt) {
      const t = this.c.currentTime, L = this.list, F = this.fixed, G = ears.game[this.id] || NONE; this.u = VR.S || 1; this.eye.copy(VR.u.vrHead.value); if (this.open) this.listen(this.eye, true); else if (!VR.xr) this.listen(eyeRig.copy(headR.p), false);
      if (this.open) { if (G.step) G.step(this, dt, t); this.lantern(dt, t); } let one = 1; for (let i = 0; i < L.length; i++) { const P = L[i]; if (P.until > t) P.set(t, false); else if (!P.fresh && one && P.until < t - .08) { P.renew(); one = 0; } } for (let i = 0; i < F.length; i++) F[i].set(t, false);
      if (!this.open || t < this.slowT) return; this.slowT = t + .11; for (let i = 0; i < this.runs.length; i++) if (this.runs[i].step) this.runs[i].step(t);
      if (this.live) for (let i = 0; i < this.later.length; i++) { const J = this.later[i]; if (t >= J.t) { const w = J.f(this); J.t = t + (w > 0 ? w : ears.dice(J.lo, J.hi)); } } if (G.slow) G.slow(this, t);
    }

    /* --- in and out of the open views --- */
    wire(open) {
      const S = this.snd, c = this.c, t = c.currentTime, G = ears.game[this.id] || NONE, box = S.vrBox || S.out; if (open) { this.open = true; this.first = VR.persp === 'first'; this.u = VR.S || 1; this.eye.copy(VR.u.vrHead.value); this.listen(this.eye, true, true); this.bus = this.gain(0, S.out); this.bus.gain.setValueAtTime(0, t); this.bus.gain.linearRampToValueAtTime(1, t + .8); }
      /* the game's three busses: what has no place of its own, the voice, and what runs all the time */
      const B = this.B = open ? { fx: this.head, vox: this.head, bed: this.gain(0) } : this.B; if (open && G.open) G.open(this, B); for (const k of ['fx', 'vox', 'bed']) if (S[k]) { try { S[k].disconnect(open ? box : B[k].g || B[k]); } catch (e) { } S[k].connect(open ? B[k].g || B[k] : box); }
      const m = S.duck || S.song; try { m.disconnect(open ? S.out : this.tune); } catch (e) { } m.connect(open ? this.tune : S.out); if (open) return;
      this.open = this.first = false; if (G.close) G.close(this); const R = this.runs, F = this.fixed, bus = this.bus; this.runs = []; this.fixed = []; this.later = []; this.W = this.flute = this.bus = this.lampP = null; this.air.wind = this.air.inside = 0; for (const P of this.list) P.until = 0; if (bus) { bus.gain.cancelScheduledValues(t); bus.gain.setTargetAtTime(0, t, .04); } setTimeout(() => { for (const V of R) V.stop(); for (const P of F) P.pan.disconnect(); if (bus) bus.disconnect(); }, 350);
    }
  }

  /* The games' own limiter lets the first thousandths of a blow through, higher than a loudspeaker can go. So the very last node bends such
     peaks over instead of having them cut off: up to .7 nothing is changed, and nothing gets above .89. S.build() ends in ctx.destination,
     and for that moment this node answers to the name */
  ears.cap = (S, build) => {
    const c = S.ctx; if (!ears.on || !c) return build(); const n = 2049, y = new Float32Array(n), w = c.createWaveShaper(), g = c.createGain(); for (let i = 0; i < n; i++) { const x = (i / (n - 1) * 2 - 1) * 2, a = Math.abs(x); y[i] = Math.sign(x) * (a < .7 ? a : .7 + .19 * Math.tanh((a - .7) / .19)); } w.curve = y; g.gain.value = .5; g.connect(w); w.connect(c.destination);
    try { Object.defineProperty(c, 'destination', { configurable: true, get: () => g }); } catch (e) { } try { build(); } finally { delete c.destination; }
  };

  ears.of = () => { const g = VR.cur, S = g && g.Snd; if (!ears.on || !S || !S.ctx || !S.out || !S.fx || !VR.stage) return null; let E = S.vkEars; if (!E || E.c !== S.ctx) E = S.vkEars = new Ears(S, g.id); return E; };
  VR.soundAt = (x, y, z, o) => { const E = ears.of(), P = E && E.take(x, y, z, o); return P ? P.g : null; };

  const box = VR.hear; let was = 0;
  VR.hear = () => {
    const E = ears.of(); if (!E) { if (!ears.on) box(); return; } const dt = Math.min(.1, Math.max(0, VR.now - was)); was = VR.now;
    try { const want = !!VR.im; if (E.open && (!want || (VR.persp === 'first') !== E.first)) E.wire(false); if (want && !E.open) E.wire(true); if (!E.open) box(); E.step(dt); }
    catch (e) { VR.fault('ears', e); ears.on = false; try { if (E.open) E.wire(false); } catch (x) { } }
  };
}
