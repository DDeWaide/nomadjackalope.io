// ---------------------------------------------------------------------------
// SIGNAL levels. A band of static with a few signals drifting in it. Hold the
// needle on one until it comes clear, read it, then judge it: A logs what is
// real, B cuts what is only his own voice. Stay on a voice a little longer and
// it turns into his red marker. Voices left on the air slowly jam the band.
// stepSignal is a pure function of its state, so the test bots can replay it.
// ---------------------------------------------------------------------------
const SIG_SPEED = 0.42, SIG_WIN = 0.022, SIG_CLEAR = 3.0, SIG_READ = 0.6, SIG_JAM = 0.006;

// ---- the rules -------------------------------------------------------------------
function newSignalState(def, hero, seed) {
  const d = def.signal, rnd = maSeeded(seed), n = d.stations.length, order = maShuffle(d.stations.map((s, k) => k), rnd);
  const stations = order.map((si, slot) => {
    const s = d.stations[si], mid = (slot + 0.5) / n;
    return { id: s.id, head: s.head, text: s.text, debunk: s.debunk || '', real: !s.debunk, slot: slot, mid: mid, base: mid + (rnd() - 0.5) * 0.02, pos: mid,
      ph: rnd() * 6.28, w: 0.9 + rnd() * 0.7, hop: rnd() < 0.5 ? -1 : 1, clear: 0, hopped: false, state: 'open' };
  });
  return { t: 0, x: 0.02, tx: null, stations: stations, lock: -1, hp: hero.hp, maxHp: hero.hp, jam: 0, logged: 0, told: false, streak: 0, best: 0,
    score: 0, kos: 0, deaths: 0, hits: 0, slips: 0, done: false, sim: false, ev: [], note: null };
}
function emitS(st, name, a, b) { if (!st.sim) st.ev.push([name, a, b]); }
function sigOpen(st, real) { return st.stations.filter((s) => s.state === 'open' && s.real === real).length; }
function sigHurt(st, why) {
  st.hp--; st.hits++; st.slips++; st.streak = 0;
  emitS(st, 'hurt', why);
  if (st.hp > 0) return;
  st.deaths++; st.hp = st.maxHp; st.jam = 0; st.logged = 0; st.told = false;      // the log is wiped; what was cut stays cut
  st.stations.forEach((s) => { if (s.state === 'logged') { s.state = 'open'; s.clear = 0; s.hopped = false; } });
  st.note = { kind: 'bad', head: 'SIGNAL LOST', text: 'THE LOG IS WIPED. WHAT YOU CUT STAYS CUT.' };
  emitS(st, 'lost');
}
function sigCheckDone(st) {
  if (sigOpen(st, true) > 0) return;
  if (sigOpen(st, false) > 0) {
    if (!st.told) { st.told = true; st.note = { kind: 'info', head: 'ALL REAL ONES LOGGED', text: 'WHAT IS LEFT IS ONLY ME. CUT IT.' }; }
    return;
  }
  st.done = true;
  if (st.slips === 0) { st.score += 500; emitS(st, 'clean'); }
  emitS(st, 'done');
}
// inp: { l, r } held, { a, b } pressed this step, tx (optional) a spot on the band to glide to.
function stepSignal(def, st, inp, dt) {
  st.t += dt;
  if (st.done) return;
  const want = (inp.r ? 1 : 0) - (inp.l ? 1 : 0);
  if (want) st.tx = null;
  else if (inp.tx !== undefined && inp.tx !== null) st.tx = clamp(inp.tx, 0.02, 0.98);
  let mv = want;
  if (!want && st.tx !== null) {
    const dx = st.tx - st.x;
    if (Math.abs(dx) <= SIG_SPEED * dt) { st.x = st.tx; st.tx = null; } else mv = dx > 0 ? 1 : -1;
  }
  st.x = clamp(st.x + mv * SIG_SPEED * dt, 0.02, 0.98);

  // every open signal drifts; the clearer it gets, the harder it pulls away
  let lock = -1, best = SIG_WIN;
  for (let k = 0; k < st.stations.length; k++) {
    const s = st.stations[k];
    if (s.state !== 'open') continue;
    s.ph += dt * s.w * (1 + 0.6 * s.clear);
    s.pos = s.base + (0.012 + 0.03 * s.clear) * Math.sin(s.ph);
    const d = Math.abs(st.x - s.pos);
    if (d < best) { best = d; lock = k; }
  }
  if (lock !== st.lock) emitS(st, lock >= 0 ? 'lock' : 'unlock', lock);
  st.lock = lock;
  if (lock >= 0) {
    const s = st.stations[lock], before = s.clear;
    s.clear = Math.min(1, s.clear + dt / SIG_CLEAR);
    if (before < SIG_READ && s.clear >= SIG_READ) emitS(st, 'clear', lock);
    if (!s.hopped && s.clear >= 0.35) { s.hopped = true; s.base = s.mid + s.hop * 0.025; emitS(st, 'slip', lock); }      // it slips away once; find it again
  }

  if (inp.a || inp.b) {
    const s = lock >= 0 ? st.stations[lock] : null;
    if (!s) { st.note = { kind: 'info', head: 'ONLY STATIC', text: 'TUNE UNTIL SOMETHING COMES THROUGH.' }; emitS(st, 'nope'); }
    else if (s.clear < SIG_READ) { st.note = { kind: 'info', head: 'NOT CLEAR YET', text: 'STAY ON IT.' }; emitS(st, 'nope'); }
    else if (inp.a) {
      if (s.real) {
        s.state = 'logged'; st.logged++; st.streak++; st.best = Math.max(st.best, st.streak); st.score += 200;
        st.note = { kind: 'good', head: 'LOGGED: ' + s.head, text: s.text };
        emitS(st, 'logged', lock);
        const fi = (def.signal.factAt || {})[s.id];
        if (fi !== undefined) emitS(st, 'fact', fi);
      } else {                                                       // logging a theory: it goes, and it costs him
        s.state = 'cut';
        st.note = { kind: 'bad', head: 'THAT ONE WAS ME.', text: s.debunk };
        emitS(st, 'fooled', lock);
        sigHurt(st, 'fooled');
      }
      sigCheckDone(st);
    } else if (!s.real) {
      s.state = 'cut'; st.kos++; st.streak++; st.best = Math.max(st.best, st.streak); st.score += 150;
      st.note = { kind: 'good', head: 'CUT: ' + s.head, text: s.debunk };
      emitS(st, 'cut', lock);
      sigCheckDone(st);
    } else {
      st.note = { kind: 'bad', head: 'THAT ONE IS REAL', text: 'IT IS STILL ON THE AIR. LOG IT.' };
      sigHurt(st, 'wrongcut');
    }
  }
  if (st.done) return;
  const voices = sigOpen(st, false);
  if (voices > 0) {
    st.jam += dt * SIG_JAM * voices;
    if (st.jam >= 1) {
      st.jam = 0; st.note = { kind: 'bad', head: 'THE BAND JAMMED', text: 'I DROWNED IT OUT. FIND ME. CUT ME.' };
      emitS(st, 'jam'); sigHurt(st, 'jam');
    }
  } else st.jam = Math.max(0, st.jam - dt * 0.3);
}
HOOKS.newSignalState = newSignalState; HOOKS.stepSignal = stepSignal;

function sigHash(n) { const v = Math.sin(n * 12.9898) * 43758.5453; return v - Math.floor(v); }
// What has come through so far: clear text up to a point, static after it.
function sigGarble(lines, clear, tick) {
  const total = lines.join('').length, show = Math.floor(total * Math.min(1, clear / SIG_READ)), glyph = '#%*=+/<>:|';
  let seen = 0;
  return lines.map((ln) => {
    let out = '';
    for (let i = 0; i < ln.length; i++, seen++) out += (seen < show || ln[i] === ' ') ? ln[i] : glyph[Math.floor(sigHash(seen * 7 + tick * 13) * glyph.length) % glyph.length];
    return out;
  });
}

// ---- the places --------------------------------------------------------------------
// Where things are comes from the picture's own rectangles; this is how each room's glass and light behave.
// A room may bring a `view` (16o_tower.js): its own scope, windows and light. The rules, the band and the text stay these.
const SIG_ROOM = {
  scene_plane: { round: true, trace: '#8dff9e', fg: '#a9ffb6', soft: '#4f9a66', glass: '#03100a', head: '#8dff9e', lamp: '#ffb347', amb: '#a3a6b8', pip: ['#4a1a04', '#fff6d0'], keyB: [143, 246], keyA: [336, 246], keys: [[193, 233], [277, 233]], knob: '#17171c', rects: { scope: [17, 36, 112, 112], panel: [164, 29, 208, 109], band: [66, 172, 352, 24], port: [402, 23, 69, 105], knob: [221, 219, 45, 45] } },
  scene_logs: { round: false, trace: '#ffb347', fg: '#ffcf86', soft: '#a8702c', glass: '#160c02', head: '#ffb347', lamp: '#ffb347', amb: '#9aa3c4', pip: ['#6a3a08', '#ffd98a'], keyB: [68, 236], keyA: [352, 236], keys: [[159, 237], [245, 237]], knob: '#1c1a1e', rects: { scope: [46, 77, 71, 60], panel: [158, 26, 218, 115], band: [63, 177, 328, 27], knob: [185, 238, 48, 14] } },
};
LEVEL_MODES.signal = (i) => ['signal', new SignalScene(i)];
LEVEL_ASSETS.signal = (def) => [def.signal.art || 'scene_plane', 'stamp_parts'];
const SIG_NOTE = 4.4;                                                // seconds his note stays up; a key takes it down once it is written
PAUSE_KEYS.signal = [['<>', 'TUNE'], ['A', 'LOG WHAT IS REAL'], ['B', 'CUT WHAT IS ONLY ME']];

function SignalScene(i) { this.i = i; }
SignalScene.prototype.enter = function () {
  this.def = levelDef(this.i); this.cfg = this.def.signal; this.art = this.cfg.art || 'scene_plane'; this.room = SIG_ROOM[this.art] || SIG_ROOM.scene_plane;
  this.st = newSignalState(this.def, G.hero, (EPISODE.number * 2246822519 + this.i * 3266489917) | 0);
  this.need = levelAssets(this.i); Assets.need(this.need); this.ok = false;
  this.acc = 0; this.time = 0; this.endT = 0; this.cleared = 0; this.card = null; this.cap = null; this.said = 0; this.noteT = 0; this.lastNote = null; this.pops = maPops();
  this.nx = this.st.x; this.nv = 0; this.det = 0; this.sig = 0; this.collapse = 9; this.black = 0; this.mood = -1; this.bump = 7; this.shine = 1; this.flags = []; this.hintT = 14; this.jingled = false; this.clean = 0; this.lines = {};
  const R0 = this.room.rects, get = (k) => Assets.rect(this.art, k) || R0[k];
  this.S = get('scope'); this.P = get('panel'); this.B = get('band'); this.K = get('knob'); this.port = R0.port ? get('port') : null;
  this.scope = makeCanvas(this.S[2], this.S[3]);
  this.view = this.room.view || null; if (this.view) this.view.enter(this);
  this.intro = { t: 0, out: -1 }; this.inbox = this.art === 'scene_logs'; this.blank = null; this.paper = null;
  G.paused = false; Post.set({ bloom: 0.1, vignette: 0.5 });          // white paper first: no bloom until the note is gone
  maThink(this, 0, 'suspicious'); this.said = 1;
  playSong(this.def.music || 'signal'); ambience(this.def.amb || null);
};
SignalScene.prototype.leave = function () { Sound.rate = 1; };
SignalScene.prototype.bx = function (v) { return Math.round(this.B[0] + 5 + v * (this.B[2] - 10)); };
SignalScene.prototype.onEvent = function (e) {
  const st = this.st, s = typeof e[1] === 'number' && e[0] !== 'fact' ? st.stations[e[1]] : null, x = s ? this.bx(s.pos) : W / 2, y = this.B[1] + this.B[3] / 2;
  switch (e[0]) {
    case 'nope': sfx('bump', { vol: 0.7 }); break;
    case 'lock': sfx('lockA', { vol: 0.8 }); this.nv += 0.05; break;
    case 'clear': sfx('lockB'); fx('star', x, y, { n: 6, col: [this.room.trace, '#ffffff'], pow: 0.6 }); break;
    case 'slip': sfx('drop', { rate: 1.3, vol: 0.7 }); Post.glitch(0.25, 0.15); this.nv -= s.hop * 0.25; break;
    case 'logged': sfx('stamp', { vol: 0.7 }); sfx('clue'); hitStop(0.04); kick(3, 0.14); this.flags.push({ x: x, t: 0, good: true, id: s.id }); this.pops.pop(x, this.B[1] - 2, '+200', GOLD); fx('gold', x, y, { n: 14 }); this.shine = 1.7; break;
    case 'cut': sfx('crt_off'); sfx('poof', { vol: 0.6 }); hitStop(0.05); kick(4, 0.18); this.collapse = 0; this.flags.push({ x: x, t: 0, good: false, id: s.id }); this.pops.pop(x, this.B[1] - 2, 'CUT +150', GREEN); fx('spark', x, y, { n: 16, col: [RED, '#ffffff', '#ff8b96'] }); break;
    case 'fooled': this.flags.push({ x: x, t: 0, good: false, id: s.id }); this.collapse = 0; break;
    case 'hurt': sfx('hurt'); sfx('glitch'); Post.glitch(0.95, 0.45); flash(RED, 0.4, 0.25); kick(7, 0.35); this.shine = 0.3; break;
    case 'jam': sfx('alarm'); break;
    case 'lost': sfx('die'); this.black = 1.1; this.flags = this.flags.filter((f) => !f.good); break;
    case 'fact': this.card = uncoverFact(e[1]); break;
    case 'clean': this.clean = 2.6; break;
    case 'done': sfx('exit'); this.shine = 1.6; break;
    default: break;
  }
  if (this.view) this.view.event(this, e[0], e[1]);
};
SignalScene.prototype.update = function (dt) {
  if (!maReady(this)) return;
  if (this.card) { if (!this.card.update(dt)) this.card = null; return; }
  const st = this.st, kb = this.room.keyB, ka = this.room.keyA;
  if (maPaused(st)) return;
  if (maFrozen(dt)) return;
  if (this.intro) {                                                    // his note to himself. Nothing runs, and no press counts, until it is out of the way
    const n = this.intro;
    if (n.t === 0) sfx('page');
    n.t += dt;
    if (n.out < 0 && (n.t > SIG_NOTE || (n.t > 1.3 && (G.press.a || G.press.b || G.tap)))) { n.out = 0; sfx('page', { rate: 0.8 }); }
    if (n.out >= 0) { n.out += dt; if (n.out > 0.3) { this.intro = null; this.mood = -1; } }
    this.anim(dt);
    return;
  }
  if (!st.done) {
    const T = G.tap, near = (q) => !!T && Math.abs(T.x - q[0]) < 62 && Math.abs(T.y - q[1] - 6) < 24;
    let pa = (G.press.a && !G.press.start && !T) || near(ka), pb = G.press.b || near(kb), tx = null;
    if (T && !near(ka) && !near(kb) && T.y > this.B[1] - 18 && T.y < this.B[1] + this.B[3] + 14) tx = (T.x - this.B[0] - 5) / (this.B[2] - 10);      // tap the band to send the needle there
    this.acc = Math.min(this.acc + dt, 0.1);
    while (this.acc >= MA_DT - 1e-9) {
      this.acc -= MA_DT;
      stepSignal(this.def, st, { l: G.inp.l, r: G.inp.r, a: pa, b: pb, tx: tx }, MA_DT);
      pa = pb = false; tx = null;
      for (let k = 0; k < st.ev.length; k++) this.onEvent(st.ev[k]);
      st.ev.length = 0;
      if (!st.done) this.time += MA_DT;
      if (this.card || st.done || G.stop > 0) { this.acc = 0; break; }
    }
    if (st.note !== this.lastNote) { this.lastNote = st.note; if (st.note) this.noteT = Math.max(2.4, 1.6 + st.note.text.length * 0.045); }
    if (this.said === 1 && !this.cap && (st.kos > 0 || st.hits > 0 || st.t > 26)) { maThink(this, 1, 'alarmed'); this.said = 2; }
  }
  this.anim(dt);
  if (st.done) {
    const V = this.view, rest = V ? V.rest(this) : 1.7;                  // a view may have something to show before the card comes
    this.endT += dt;
    if (!this.jingled && this.endT > (V ? Math.min(V.jingle, rest) : 0)) { this.jingled = true; stopSong(); playSong('clear'); }
    if (this.endT > rest) maClearStep(this, dt);
    if (this.endT > rest + 6.3 || (G.press.a && this.cleared > 1.2)) maFinish(this);
  }
};
SignalScene.prototype.anim = function (dt) {
  const st = this.st, lk = st.lock >= 0 ? st.stations[st.lock] : null, cl = lk ? Math.min(1, lk.clear / SIG_READ) : 0;
  FX.step(dt); this.pops.step(dt);
  if (this.cap && !this.cap.update(dt)) this.cap = null;
  if (this.noteT > 0 && !st.done) { this.noteT -= dt; if (this.noteT <= 0) { st.note = null; this.lastNote = null; } }
  this.nv += ((st.x - this.nx) * 900 - this.nv * 46) * dt; this.nx += this.nv * dt;                        // the needle has mass
  const d = Math.floor(st.x * 46);
  if (d !== this.det && !st.done) { this.det = d; sfx('tick', { vol: 0.32, rate: 1.5 }); }                 // detents under the knob
  this.sig += (cl - this.sig) * Math.min(1, dt * 5); this.shine += (1 - this.shine) * Math.min(1, dt * 3.4);
  if (this.collapse < 9) this.collapse += dt;
  if (this.black > 0) { this.black -= dt; if (this.black <= 0) sfx('crt_on', { vol: 0.8 }); }
  if (this.clean > 0) this.clean -= dt;
  if (this.hintT > 0) this.hintT -= dt;
  this.flags.forEach((f) => { f.t += dt; });
  if (!st.done) sfx('radio', { vol: (1 - this.sig * 0.85) * (0.75 + st.jam * 0.5), rate: 0.92 + this.sig * 0.25 + st.jam * 0.2 });
  const m = Math.round(this.sig * 3) + Math.round(st.jam * 5) * 10;
  if (m !== this.mood && !this.intro) { this.mood = m; const j = st.jam, s = this.sig; Post.set({ bloom: 0.5 + 0.3 * s, vignette: 0.5 + 0.25 * j, warp: Math.max(0, j - 0.4) * 0.8, tint: [1 + 0.14 * j, 1 - 0.1 * j, 1 - 0.1 * j] }); Sound.rate = 1 + 0.06 * j; }
  if (this.view) this.view.step(this, dt);
  if (this.port) {                                                     // turbulence, now and then
    this.bump -= dt;
    if (this.bump <= 0) { this.bump = 8 + sigHash(Math.floor(G.t)) * 9; kick(3, 0.7); sfx('stomp', { vol: 0.35, rate: 0.55 }); this.shine = 0.55; }
  }
};

// ---- the picture -------------------------------------------------------------------
SignalScene.prototype.drawPort = function (g) {                        // cloud sliding past the moon; returns how much moonlight gets in
  const q = this.port, im = Assets.img(this.art), t = G.t, cover = 0.5 + 0.5 * Math.sin(t * 0.23 + 1.2) * Math.sin(t * 0.11);
  if (!q || !im) return 0;
  g.save(); g.beginPath(); g.ellipse(q[0] + q[2] / 2, q[1] + q[3] / 2, q[2] / 2 - 1, q[3] / 2 - 1, 0, 0, 6.2832); g.clip();
  const y0 = q[1] + 42, h = 34, off = Math.round(Math.sin(t * 0.12) * 5);
  g.drawImage(im, q[0], y0, q[2], h, q[0] + off, y0, q[2], h);
  for (let k = 0; k < 7; k++) {
    const h1 = hash01(k + 31), x = q[0] + mod(h1 * 150 - t * (9 + k * 3.2), 150) - 40, y = q[1] + 14 + hash01(k * 7) * 62, w = 30 + hash01(k * 3) * 34;
    g.globalAlpha = 0.2 + 0.24 * cover * (y < q[1] + 46 ? 1 : 0.5);
    for (let r = 0; r < 5; r++) { const a = Math.sin((r + 0.6) / 5.4 * 3.14); R(g, Math.round(x + (1 - a) * w * 0.4 + (r % 2) * 3), Math.round(y + r * 2), Math.round(w * a), 2, r < 2 ? '#7f9cc4' : '#33486e'); }
  }
  g.globalAlpha = 1; g.restore();
  return 1 - 0.55 * cover;
};
SignalScene.prototype.wave = function (k, w, fr, near, S) {            // height of the trace at column k, -1..1
  const st = this.st, cl = near ? near.clear : 0, noise = (1 - S * (0.32 + 0.66 * Math.min(1, cl / SIG_READ))) * 0.5 + st.jam * 0.22, n = (sigHash(k * 31 + fr * 17) - 0.5) * 2 * noise;
  if (!near) return n;
  const t = G.t, u = k / w, env = Math.sin(u * 3.1416);
  const v = near.real ? Math.sin(u * 25 + t * 7) * (0.72 + 0.28 * Math.sin(u * 6 + t * 1.3)) : Math.sin(u * 60 + t * 11) * Math.abs(Math.sin(u * 9 - t * 3.1)) * (0.5 + 0.5 * Math.sin(t * 5.3 + u * 4)) * 1.25;      // a carrier hums; a voice talks
  return v * S * (0.22 + 0.62 * Math.min(1, cl / SIG_READ)) * env + n;
};
SignalScene.prototype.drawScope = function (g) {
  const st = this.st, q = this.S, w = q[2], h = q[3], c = this.scope.getContext('2d'), fr = Math.floor(G.t * (REDUCED ? 6 : 30)), T = this.room;
  let S = 0, near = null;
  st.stations.forEach((s) => { if (s.state !== 'open') return; const v = 1 - Math.abs(st.x - s.pos) / 0.09; if (v > S) { S = v; near = s; } });
  const his = near && !near.real ? clamp((near.clear - 0.72) / 0.28, 0, 1) : 0, col = his > 0.35 ? '#ff4a5c' : T.trace;
  c.globalCompositeOperation = 'source-over'; c.globalAlpha = 0.26; R(c, 0, 0, w, h, '#000000'); c.globalAlpha = 1;       // phosphor: the old trace fades
  if (this.collapse < 0.42) {                                          // cut: the tube folds to a line, then to a dot
    const k = this.collapse, a = Math.max(2, Math.round(w * 0.9 * (k < 0.16 ? 1 : 1 - (k - 0.16) / 0.26)));
    R(c, (w - a) >> 1, h >> 1, a, k < 0.08 ? 5 : 2, '#ffffff');
  } else if (this.black <= 0) {
    let py = null;
    for (let k = 3; k < w - 3; k++) {
      const y = Math.round(h / 2 + clamp(this.wave(k, w, fr, S > 0 ? near : null, S), -0.92, 0.92) * h * 0.44);
      R(c, k, py === null ? y : Math.min(py, y), 1, py === null ? 1 : Math.abs(y - py) + 1, col); if (st.lock >= 0 && k % 3 === 0) R(c, k, y, 1, 1, '#ffffff');
      py = y;
    }
  }
  g.save(); g.beginPath(); if (T.round) g.arc(q[0] + w / 2, q[1] + h / 2, w / 2 - 1, 0, 6.2832); else g.rect(q[0] + 1, q[1] + 1, w - 2, h - 2); g.clip();
  maAdd(g, 1, () => g.drawImage(this.scope, q[0], q[1]));
  if (st.jam > 0.3) { g.globalAlpha = (st.jam - 0.3) * 0.5; R(g, q[0], q[1], w, h, '#c4102a'); g.globalAlpha = 1; }
  g.restore();
  glow(g, q[0] + w / 2, q[1] + h / 2, w * 0.95, col, (0.12 + 0.3 * this.sig) * this.shine);
  return col;
};
SignalScene.prototype.drawBand = function (g) {
  const st = this.st, b = this.B, T = this.room, x0 = b[0], y0 = b[1], w = b[2], h = b[3], base = y0 + h - 3, J = st.jam;
  g.save(); g.beginPath(); g.rect(x0, y0, w, h); g.clip();
  for (let k = 0; k < w; k += 3) {                                     // the floor of the spectrum, breathing
    let v = 0.1 + sigHash(k + Math.floor(G.t * (REDUCED ? 3 : 14)) * 7) * 0.16;
    for (let i = 0; i < st.stations.length; i++) { const s = st.stations[i]; if (s.state !== 'open') continue; const d = (k / w - s.pos) * 34; if (d > -3 && d < 3) v += Math.exp(-d * d) * (0.34 + 0.3 * s.clear); }
    const y = Math.round(Math.min(1, v) * (h - 7)); g.globalAlpha = 0.5; R(g, x0 + k, base - y, 2, y + 2, T.pip[0]); g.globalAlpha = 1;
  }
  st.stations.forEach((s, k) => {
    const x = this.bx(s.pos), on = st.lock === k, read = s.clear >= SIG_READ;
    if (s.state !== 'open') return;
    const p = REDUCED ? 0.5 : 0.5 + 0.5 * Math.sin(G.t * 3.2 + k * 1.3), hh = Math.round((h - 9) * (0.42 + 0.2 * p + (read ? 0.38 : s.clear * 0.4)));
    R(g, x - 2, base - hh - 1, 5, hh + 3, T.pip[0]); R(g, x - 1, base - hh, 3, hh + 1, read ? '#ffffff' : T.pip[1]); R(g, x, base - hh - 2, 1, 2, T.pip[1]);
    if (on || read) glow(g, x, base - hh / 2, on ? 26 : 16, read ? GOLD : T.trace, on ? 0.8 : 0.45);
  });
  if (J > 0.02) {                                                      // his voice eats the band from both ends
    const e = Math.round(J * w / 2);
    for (let k = 0; k < e; k += 2) { const n = sigHash(k * 3 + Math.floor(G.t * (REDUCED ? 4 : 22))), a = Math.min(1, (e - k) / 26) * (0.35 + 0.5 * n); g.globalAlpha = a; const hh = Math.round(h * (0.3 + n * 0.7)), y = y0 + Math.round((h - hh) * sigHash(k + 5)); R(g, x0 + k, y, 2, hh, n > 0.8 ? '#ff8b96' : '#c4102a'); R(g, x0 + w - 2 - k, y, 2, hh, n > 0.7 ? '#ff8b96' : '#c4102a'); }
    g.globalAlpha = 1;
  }
  g.restore();
  this.flags.forEach((f) => {                                          // what has been judged stays marked on the frame
    const k = f.t < 0.12 ? 2 - f.t * 8.4 : 1, y = y0 - 5;
    if (f.good) { hudZoom(g, f.x, y, k, (a, c) => { R(g, a - 3, c - 3, 7, 6, '#0b2a16'); R(g, a - 2, c - 2, 5, 4, GREEN); R(g, a - 2, c - 2, 2, 1, '#ffffff'); }); glow(g, f.x, y, 14, GREEN, 0.6); }
    else { line(g, f.x - 4, y0 + 3, f.x + 4, y0 + h - 4, '#7d1424'); line(g, f.x - 3, y0 + 3, f.x + 5, y0 + h - 4, RED); line(g, f.x + 4, y0 + 3, f.x - 4, y0 + h - 4, '#7d1424'); line(g, f.x + 5, y0 + 3, f.x - 3, y0 + h - 4, RED); }
  });
  const nx = this.bx(this.nx), hot = st.lock >= 0;                     // the needle
  g.globalAlpha = 0.4; R(g, nx + 3, y0 + 1, 2, h - 1, '#000000'); g.globalAlpha = 1;
  R(g, nx - 1, y0 - 4, 3, h + 8, '#7d0f1e'); R(g, nx, y0 - 4, 1, h + 8, hot ? '#ffffff' : '#ff4a5c');
  for (let k = 0; k < 5; k++) R(g, nx - 4 + k, y0 - 9 + k, 9 - k * 2, 1, k ? RED : '#ff8b96');
  glow(g, nx, y0 + h / 2, hot ? 34 : 22, RED, hot ? 0.55 : 0.35);
};
SignalScene.prototype.drawKnob = function (g) {
  const q = this.K, cx = q[0] + q[2] / 2, cy = q[1] + q[3] / 2, a = (this.nx - 0.5) * 11 - 1.57, T = this.room, c = this.st.lock >= 0 ? T.trace : T.lamp;
  if (T.round) {
    const r = q[2] / 2;
    g.fillStyle = '#0c0b10'; g.beginPath(); g.arc(cx, cy, r, 0, 6.3); g.fill(); g.fillStyle = T.knob; g.beginPath(); g.arc(cx, cy, r - 2, 0, 6.3); g.fill();
    g.globalAlpha = 0.5; for (let k = 0; k < 2; k++) line(g, cx + Math.cos(0.9 + k * 3.14) * (r - 4), cy + Math.sin(0.9 + k * 3.14) * (r - 4), cx, cy, '#3b3942'); g.globalAlpha = 1;
    for (let k = 0; k < 20; k++) { const b = a + k * 0.314; R(g, cx + Math.cos(b) * (r - 1) - 1, cy + Math.sin(b) * (r - 1) - 1, 2, 2, k % 2 ? '#2b2a33' : '#5a5763'); }
    line(g, cx + Math.cos(a) * 8, cy + Math.sin(a) * 8, cx + Math.cos(a) * (r - 4), cy + Math.sin(a) * (r - 4), '#fff6d0'); line(g, cx + Math.cos(a) * 8 + 1, cy + Math.sin(a) * 8, cx + Math.cos(a) * (r - 4) + 1, cy + Math.sin(a) * (r - 4), c);
  } else {
    const rx = q[2] / 2 - 3, ry = q[3] / 2 - 2;
    line(g, cx + Math.cos(a) * rx * 0.3, cy + Math.sin(a) * ry * 0.3, cx + Math.cos(a) * rx, cy + Math.sin(a) * ry, '#fff6d0'); R(g, cx + Math.cos(a) * rx - 1, cy + Math.sin(a) * ry - 1, 3, 3, c);
    for (let k = 0; k < 12; k++) { const b = a * 1.02 + k * 0.5236, s = Math.sin(b); if (s > 0) R(g, cx + Math.cos(b) * (q[2] / 2), q[1] + q[3] - 3 + s * 3, 1, 9, '#5a5450'); }
  }
};
SignalScene.prototype.wrapFor = function (text) { return this.lines[text] || (this.lines[text] = wrapTxt(text, 'mono', this.P[2] - 14, 1)); };      // a pixel of air between the letters, or the double strike closes them up
// The text display: the last verdict, or what is coming through.
SignalScene.prototype.drawPanel = function (g) {
  const st = this.st, q = this.P, T = this.room, x = q[0] + 7, w = q[2] - 14, lk = st.lock >= 0 ? st.stations[st.lock] : null, nt = st.note, bad = nt && nt.kind === 'bad';
  g.save(); g.beginPath(); g.rect(q[0], q[1], q[2], q[3]); g.clip();
  g.globalAlpha = T.round ? 0.55 : 0.35; R(g, q[0] + 2, q[1] + 2, q[2] - 4, q[3] - 4, bad ? '#2a0509' : T.glass); g.globalAlpha = 1;
  if (!REDUCED) { g.globalAlpha = 0.07; R(g, q[0], q[1] + mod(G.t * 26, q[3] + 30) - 15, q[2], 14, T.fg); g.globalAlpha = 1; }      // the slow roll bar of an old tube
  if (this.black > 0) { g.restore(); return; }
  let head = '', right = '', lines, col = T.fg, hc = T.head, red = 0;
  const y = q[1] + 6;
  if (st.done) { head = this.clean > 0 ? 'NO MISTAKES. +500' : 'DONE'; lines = wrapTxt(this.cfg.done || 'ALL OF IT LOGGED', 'head', w); }
  else if (nt) { head = nt.head; lines = this.wrapFor(nt.text); hc = bad ? '#ff8b96' : (nt.kind === 'good' ? GREEN : T.head); col = bad ? '#ffd9dc' : (nt.kind === 'good' ? '#eafff0' : T.fg); }
  else if (lk) {
    const read = lk.clear >= SIG_READ; red = lk.real ? 0 : clamp((lk.clear - 0.7) / 0.3, 0, 1);
    head = read ? lk.head : 'CH ' + (lk.slot + 1); right = read ? 'CLEAR' : Math.round(lk.clear / SIG_READ * 100) + '%'; hc = red > 0.9 ? '#ff4a5c' : (read ? GOLD : T.head);
    lines = sigGarble(this.wrapFor(lk.text), lk.clear, REDUCED ? 0 : Math.floor(G.t * 12));
  } else { head = this.cfg.title || 'STATIC'; right = 'STATIC'; lines = this.wrapFor(this.cfg.idle || 'TUNE. HOLD. LISTEN.'); col = T.soft; hc = T.soft; }
  txt(g, head, x, y, 'ui', hc); if (right) txt(g, right, x + w, y, 'ui', lk && lk.clear >= SIG_READ ? GOLD : T.soft, { align: 'r' });
  R(g, x, y + 13, w, 1, T.soft);
  if (lk && !nt && !st.done) R(g, x, y + 13, Math.round(w * Math.min(1, lk.clear / SIG_READ)), 2, lk.clear >= SIG_READ ? GOLD : T.trace);
  if (st.done) { lines.forEach((l, i) => txt(g, l, q[0] + q[2] / 2, y + 28 + i * 26, 'head', maBlink(3) ? '#ffffff' : T.fg, { align: 'c' })); g.restore(); return; }
  const lh = lines.length > 4 ? 14 : (lines.length > 3 ? 15 : 17), n = lines.join('').length, upto = Math.floor(n * red), ty = y + 20;
  let seen = 0;
  lines.forEach((l, i) => {                                            // struck twice so thin type holds on a small screen; his own words turn to red marker, letter by letter
    const c = clamp(upto - seen, 0, l.length);
    if (c > 0) for (let k = 0; k < 2; k++) txt(g, l.slice(0, c), x + k, ty + i * lh, 'mono', '#ff4a5c', { sp: 1 });
    if (c < l.length) for (let k = 0; k < 2; k++) txt(g, l.slice(c), x + c * 9 + k, ty + i * lh, 'mono', col, { sp: 1 });
    if (red >= 1) { const lw = l.length * 9; for (let u = 0; u < lw; u += 2) R(g, x + u, ty + i * lh + 14 + Math.round(Math.sin(u * 0.2 + i)), 3, 1, '#ff4a5c'); }
    seen += l.length;
  });
  if (red >= 1) txt(g, 'THAT IS ME.', x + w, q[1] + q[3] - 22, 'hand', '#ff4a5c', { align: 'r', outline: T.glass });
  g.restore();
};
SignalScene.prototype.drawLight = function (g, moon) {
  const st = this.st, T = this.room, k = this.shine * (REDUCED ? 1 : 0.97 + 0.03 * Math.sin(G.t * 23)), S0 = this.S, P = this.P, B = this.B, M = Assets.meta(this.art) || {}, J = st.jam;
  Light.begin(this.black > 0 ? '#15161f' : T.amb);
  if (this.black <= 0) {
    Light.point(S0[0] + S0[2] / 2, S0[1] + S0[3] / 2, 150, T.trace, 0.42 * k + 0.3 * this.sig); Light.point(P[0] + P[2] / 2, P[1] + P[3] / 2, 210, '#ffffff', (0.4 + 0.35 * this.sig) * k); Light.point(B[0] + B[2] / 2, B[1] + 12, 250, T.lamp, 0.75 * k); Light.point(B[0] + 60, B[1] + 20, 160, T.lamp, 0.5 * k); Light.point(B[0] + B[2] - 60, B[1] + 20, 160, T.lamp, 0.5 * k);
    if (this.view) this.view.light(this, k); else if (this.port) Light.point(this.port[0] + 30, this.port[1] + 50, 190, '#9fc4ff', moon); else Light.point(99, 14, 130, '#7fc4ff', hash01(Math.floor(G.t * 7)) > 0.93 && !REDUCED ? 0.1 : 0.8);
    if (J > 0.3) Light.point(240, 180, 330, '#ff2a3c', (J - 0.3) * (0.7 + 0.3 * Math.sin(G.t * 9)));
  } else if (this.view) this.view.light(this, 0); else if (this.port) Light.point(this.port[0] + 30, this.port[1] + 50, 150, '#9fc4ff', 0.8);
  maLightEnd(g);
  if (this.black > 0) return;
  glow(g, B[0] + B[2] / 2, B[1] + B[3] / 2, 190, T.lamp, 0.13 * k); glow(g, P[0] + P[2] / 2, P[1] + P[3] / 2, 170, T.fg, 0.05 + 0.13 * this.sig * k);
  (M.lamps || []).forEach((l, i) => { const f = i === 2 ? (J > 0.5 ? (maBlink(5) ? 1 : 0.1) : 0.25) : 0.55 + 0.2 * Math.sin(G.t * 2 + i * 2); glow(g, l[0], l[1], 22, l[2], f * k); });
};
SignalScene.prototype.drawIntro = function (g) {                       // the same two rules as on his desk, held up in front of the set
  const n = this.intro, k = 1 - Math.pow(1 - clamp(n.t / 0.4, 0, 1), 3), o = clamp(n.out / 0.3, 0, 1), y = Math.round(lerp(-90, 122, k) + o * o * 300);
  if (!this.paper) { const c = this.paper = makeCanvas(STAMP_W, STAMP_H), q = c.getContext('2d'); q.drawImage(stampBlank(this), 0, 0); q.globalCompositeOperation = 'source-atop'; q.globalAlpha = 0.16; R(q, 0, 0, STAMP_W, STAMP_H, this.inbox ? '#2a1a06' : '#0c2a1a'); }
  dim(g, 0.5 * k * (1 - o), '#04050a');
  stampBlit(g, this.paper, STAMP_X, y, 1, 0); stampRule(g, STAMP_X - 100, y - (STAMP_H >> 1), Math.max(0, Math.round((n.t - 0.35) * 46)));
};
SignalScene.prototype.draw = function (ctx) {
  if (!this.ok) { drawBuffering(ctx, this.need); return; }
  const st = this.st, T = this.room, M = Assets.meta(this.art) || {}, B = this.B, V = this.view;
  if (!drawImg(ctx, this.art, 0, 0) && V) V.bare(ctx, this);            // an unshaken copy, so a kick never bares the edge
  ctx.save(); ctx.translate(shakeX(), shakeY()); if (!drawImg(ctx, this.art, 0, 0) && V) V.bare(ctx, this);
  (M.leds || []).forEach((q, k) => { const n = hash01(k * 9 + Math.floor(G.t * (1.5 + (k % 5)) + k)); if (!REDUCED && n > 0.62) R(ctx, q[0], q[1], q[2], q[3], '#0a1220'); else if (n < 0.08) glow(ctx, q[0] + 1, q[1] + 1, 10, q[4], 0.7); });
  const moon = V ? V.back(ctx, this) : this.drawPort(ctx);
  if (V) V.knob(ctx, this); else this.drawKnob(ctx);
  this.drawLight(ctx, moon);
  if (V) V.scope(ctx, this); else this.drawScope(ctx);
  this.drawBand(ctx); this.drawPanel(ctx); if (V) V.front(ctx, this);
  Weather.draw(ctx, 'dust', 0, G.t);
  FX.draw(ctx, 0); this.pops.draw(ctx, 0);
  if (this.intro) this.drawIntro(ctx);
  if (!st.done && this.black <= 0) {
    const lk = st.lock >= 0 ? st.stations[st.lock] : null, on = lk && lk.clear >= SIG_READ, up = on && !REDUCED ? Math.round(Math.abs(Math.sin(G.t * 6)) * 3) : 0;
    const n = this.intro, wA = n ? n.t > 0.4 && n.t < 1.1 : on, wB = n ? n.t >= 0.75 && n.t < 1.9 : on, hop = n && !REDUCED ? 3 : 0;      // while the note is being written, each key answers to its line
    maPrompt(ctx, 'B', 'CUT IT', T.keyB[0], T.keyB[1] - (n ? (wB ? hop : 0) : up), wB); maPrompt(ctx, 'A', 'LOG IT', T.keyA[0], T.keyA[1] - (n ? (wA ? hop : 0) : up), wA);
    if (!this.intro && (this.hintT > 0 || !lk)) { const n = maBlink(2.4) ? 2 : 0; ctx.globalAlpha = this.hintT > 0 ? 1 : 0.55; keycap(ctx, '<', T.keys[0][0] - n, T.keys[0][1]); keycap(ctx, '>', T.keys[1][0] + n, T.keys[1][1]); ctx.globalAlpha = 1; }
    if (st.jam > 0.5) { const s = 'JAM ' + Math.round(st.jam * 100) + '%', w = txtW(s, 'ui') + 12, x = Math.round(B[0] + B[2] / 2 - w / 2); R(ctx, x, B[1] + B[3] + 3, w, 15, '#2a0509'); R(ctx, x, B[1] + B[3] + 3, w, 1, RED); txt(ctx, s, B[0] + B[2] / 2, B[1] + B[3] + 6, 'ui', maBlink(5) ? '#ffffff' : '#ff8b96', { align: 'c' }); }
  }
  ctx.restore();
  if (st.jam > 0.35) maAdd(ctx, (st.jam - 0.35) * 0.55, () => { ctx.drawImage(maBeam(W + 200, 150, '#c4102a', true), -100, H - 150); ctx.drawImage(maBeam(W + 200, 130, '#c4102a'), -100, 0); });      // the wash
  if (this.cap && !this.card) this.cap.draw(ctx);
  drawHud(ctx, { hp: st.hp, maxHp: st.maxHp, score: ((G.run && G.run.score) || 0) + st.score, time: this.time, facts: maFactsFound(this.def), factsTotal: (this.def.facts || []).length, right: 'LOGGED ' + st.logged + '/' + st.stations.filter((s) => s.real).length });
  if (this.cleared > 0) drawClear(ctx, this.cleared, [['FACTS', maFactsFound(this.def) + '/' + (this.def.facts || []).length], ['VOICES CUT', st.kos + '/' + st.stations.filter((s) => !s.real).length], ['MISTAKES', st.slips], ['TIME', fmtTime(this.time)]]);
  if (G.paused) drawPauseMenu(ctx);
  if (this.card) this.card.draw(ctx);
};
