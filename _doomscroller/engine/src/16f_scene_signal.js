// ---------------------------------------------------------------------------
// SIGNAL levels. A band of static with a few signals drifting in it. Hold the
// needle on one until it comes clear, read it, then judge it: A logs a real
// transmission, B cuts one that is only his own voice. Voices left on the air
// slowly jam the band. The state is pure so the test bot can replay it.
// ---------------------------------------------------------------------------
const SIG_SPEED = 0.42, SIG_WIN = 0.022, SIG_CLEAR = 3.0, SIG_READ = 0.6, SIG_JAM = 0.006;
const SIG_X0 = 14, SIG_W = 212, SIG_BY = 98;             // where the band sits on screen

function newSignalState(def, hero, seed) {
  const d = def.signal, rnd = dedRng(seed), n = d.stations.length;
  const order = d.stations.map((s, k) => k);
  for (let k = n - 1; k > 0; k--) { const j = Math.floor(rnd() * (k + 1)); const tmp = order[k]; order[k] = order[j]; order[j] = tmp; }
  const stations = order.map((si, slot) => {
    const s = d.stations[si], mid = (slot + 0.5) / n;
    return { id: s.id, head: s.head, text: s.text, debunk: s.debunk || '', real: !s.debunk, slot: slot, mid: mid,
      base: mid + (rnd() - 0.5) * 0.02, pos: mid, ph: rnd() * 6.28, w: 0.9 + rnd() * 0.7, hop: rnd() < 0.5 ? -1 : 1,
      clear: 0, hopped: false, state: 'open' };
  });
  return { t: 0, x: 0.02, tx: null, stations: stations, lock: -1, hp: hero.hp, maxHp: hero.hp, jam: 0, logged: 0, told: false,
    score: 0, kos: 0, deaths: 0, hits: 0, slips: 0, done: false, sim: false, ev: [], note: null };
}
function emitS(st, name, a, b) { if (!st.sim) st.ev.push([name, a, b]); }
function sigOpen(st, real) { return st.stations.filter((s) => s.state === 'open' && s.real === real).length; }
function sigHurt(st, why) {
  st.hp--; st.hits++; st.slips++;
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
    if (!st.told) { st.told = true; st.note = { kind: 'info', head: 'EVERYTHING REAL IS LOGGED', text: 'NOW CUT WHAT IS ONLY HIS OWN VOICE. B CUTS A SIGNAL.' }; }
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
  else if (inp.tx !== undefined && inp.tx !== null) st.tx = Math.max(0.02, Math.min(0.98, inp.tx));
  let mv = want;
  if (!want && st.tx !== null) {
    const dx = st.tx - st.x;
    if (Math.abs(dx) <= SIG_SPEED * dt) { st.x = st.tx; st.tx = null; } else mv = dx > 0 ? 1 : -1;
  }
  st.x = Math.max(0.02, Math.min(0.98, st.x + mv * SIG_SPEED * dt));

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
  st.lock = lock;
  if (lock >= 0) {
    const s = st.stations[lock], before = s.clear;
    s.clear = Math.min(1, s.clear + dt / SIG_CLEAR);
    if (before < SIG_READ && s.clear >= SIG_READ) emitS(st, 'clear', lock);
    if (!s.hopped && s.clear >= 0.35) {                    // it slips away once; find it again
      s.hopped = true; s.base = s.mid + s.hop * 0.025;
      emitS(st, 'slip', lock);
    }
  }

  if (inp.a || inp.b) {
    const s = lock >= 0 ? st.stations[lock] : null;
    if (!s) { st.note = { kind: 'info', head: 'ONLY STATIC', text: 'SWEEP WITH < > UNTIL SOMETHING COMES THROUGH.' }; emitS(st, 'nope'); }
    else if (s.clear < SIG_READ) { st.note = { kind: 'info', head: 'NOT CLEAR YET', text: 'STAY ON IT A LITTLE LONGER.' }; emitS(st, 'nope'); }
    else if (inp.a) {
      if (s.real) {
        s.state = 'logged'; st.logged++; st.score += 200;
        st.note = { kind: 'good', head: 'LOGGED: ' + s.head, text: s.text };
        emitS(st, 'logged', lock);
        const fi = (def.signal.factAt || {})[s.id];
        if (fi !== undefined) emitS(st, 'fact', fi);
      } else {                                             // logging a theory: it goes, and it costs him
        s.state = 'cut';
        st.note = { kind: 'bad', head: 'THAT WAS HIS OWN VOICE', text: s.debunk };
        emitS(st, 'fooled', lock);
        sigHurt(st, 'fooled');
      }
      sigCheckDone(st);
    } else if (!s.real) {
      s.state = 'cut'; st.kos++; st.score += 150;
      st.note = { kind: 'good', head: 'CUT: ' + s.head, text: s.debunk };
      emitS(st, 'cut', lock);
      sigCheckDone(st);
    } else {
      st.note = { kind: 'bad', head: 'THAT ONE WAS REAL', text: 'IT STAYS ON THE AIR. LOG IT WITH A.' };
      sigHurt(st, 'wrongcut');
    }
  }
  if (st.done) return;

  const voices = sigOpen(st, false);
  if (voices > 0) {
    st.jam += dt * SIG_JAM * voices;
    if (st.jam >= 1) {
      st.jam = 0;
      st.note = { kind: 'bad', head: 'THE BAND JAMMED', text: 'HIS OWN VOICE IS DROWNING OUT THE REST. FIND IT AND CUT IT WITH B.' };
      emitS(st, 'jam');
      sigHurt(st, 'jam');
    }
  } else st.jam = Math.max(0, st.jam - dt * 0.3);
}

function sigHash(n) { const v = Math.sin(n * 12.9898) * 43758.5453; return v - Math.floor(v); }
function sigBandX(v) { return Math.round(SIG_X0 + v * SIG_W); }
// What has come through so far: clear text up to a point, static after it.
function sigGarble(lines, clear, tick) {
  const total = lines.join('').length, show = Math.floor(total * Math.min(1, clear / SIG_READ));
  const glyph = '#%*=+/<>';
  let seen = 0;
  return lines.map((ln) => {
    let out = '';
    for (let i = 0; i < ln.length; i++, seen++) {
      const ch = ln[i];
      out += (seen < show || ch === ' ') ? ch : glyph[Math.floor(sigHash(seen * 7 + tick * 13) * glyph.length) % glyph.length];
    }
    return out;
  });
}

function SignalScene(i) { this.i = i; }
SignalScene.prototype.enter = function () {
  this.def = EPISODE.stages[this.i];
  this.st = newSignalState(this.def, G.hero, (EPISODE.number * 2246822519 + this.i * 3266489917) | 0);
  this.acc = 0; this.time = 0; this.endT = 0; this.pops = []; this.msg = null; this.card = null; this.jingled = false;
  this.said = 0; this.toast = null; this.noteT = 0; this.lastNote = null; this.humT = 0;
  G.paused = false;
  this.think(0);
  playSong(this.def.music || 'signal');
};
SignalScene.prototype.think = function (k) {
  const th = this.def.signal.thoughts || [];
  if (th[k]) { this.toast = { typer: new Typer(th[k], 31, 44, 'blip'), life: 0 }; this.said = k + 1; }
};
SignalScene.prototype.pop = function (x, y, text, col) { this.pops.push({ x: x, y: y, t: 0, text: text, col: col }); };
SignalScene.prototype.onEvent = function (e) {
  const st = this.st, s = typeof e[1] === 'number' ? st.stations[e[1]] : null, x = s ? sigBandX(s.pos) : VW / 2;
  switch (e[0]) {
    case 'nope': sfx('bump'); break;
    case 'clear': sfx('select'); break;
    case 'slip': sfx('drop'); break;
    case 'logged': sfx('clue'); burst(x, SIG_BY - 4, 10, ['#7ed957', '#ffffff'], 50, 0.45, 0); this.pop(x, SIG_BY - 8, '+200', '#f2c230'); break;
    case 'cut': sfx('poof'); burst(x, SIG_BY - 4, 14, ['#b9c6ea', '#5a6370', '#e02f3f'], 70, 0.5); this.pop(x, SIG_BY - 8, 'CUT +150', '#7ed957'); break;
    case 'fooled': sfx('poof'); break;
    case 'hurt': sfx('hurt'); G.shake = 0.3; break;
    case 'jam': sfx('glitch'); break;
    case 'lost': sfx('die'); G.shake = 0.6; this.msg = { text: 'SIGNAL LOST. LOG IT AGAIN.', t: 2.4 }; break;
    case 'fact': this.card = uncoverFact(e[1]); break;
    case 'clean': this.msg = { text: 'NO MISTAKES. +500', t: 2.4 }; break;
    case 'done': sfx('exit'); break;
    default: break;
  }
};
SignalScene.prototype.finish = function () {
  const r = G.run, st = this.st;
  r.deaths += st.deaths; r.kos += st.kos; r.hits += st.hits; r.time += this.time; r.score += st.score;
  nextLevel(this.i);
};
SignalScene.prototype.update = function (dt) {
  if (this.card) { if (!this.card.update(dt)) this.card = null; return; }
  const st = this.st;
  if (G.press.start && !st.done) { G.paused = !G.paused; sfx('move'); }
  if (G.paused) return;
  if (!st.done) {
    let pa = G.press.a && !G.press.start && !G.tap, pb = G.press.b, tx = null;
    if (G.tap && G.tap.y > 24 && G.tap.y < 104) tx = (G.tap.x - SIG_X0) / SIG_W;      // tap the band to send the needle there
    this.acc = Math.min(this.acc + dt, 0.1);
    while (this.acc >= PHYS.dt - 1e-9) {
      this.acc -= PHYS.dt;
      stepSignal(this.def, st, { l: G.inp.l, r: G.inp.r, a: pa, b: pb, tx: tx }, PHYS.dt);
      pa = pb = false; tx = null;
      for (let k = 0; k < st.ev.length; k++) this.onEvent(st.ev[k]);
      st.ev.length = 0;
      if (!st.done) this.time += PHYS.dt;
      if (this.card || st.done) { this.acc = 0; break; }
    }
    if (st.note !== this.lastNote) { this.lastNote = st.note; if (st.note) this.noteT = 5; }
    if (this.said === 1 && (st.hits > 0 || st.kos > 0 || st.logged > 0 || st.t > 16)) this.think(1);
    this.humT -= dt;                                       // static between signals, a tone on one
    if (this.humT <= 0) {
      if (st.lock >= 0) { sfx(st.stations[st.lock].clear >= SIG_READ ? 'lockB' : 'lockA'); this.humT = 0.3; }
      else { sfx('static'); this.humT = 0.12; }
    }
  }
  stepParticles(dt);
  for (let k = 0; k < this.pops.length; k++) this.pops[k].t += dt;
  this.pops = this.pops.filter((q) => q.t < 0.9);
  if (G.shake > 0) G.shake = Math.max(0, G.shake - dt);
  if (this.noteT > 0) { this.noteT -= dt; if (this.noteT <= 0) { st.note = null; this.lastNote = null; } }
  if (this.msg) { this.msg.t -= dt; if (this.msg.t <= 0) this.msg = null; }
  if (this.toast) { const tp = this.toast; if (!tp.typer.update(dt)) { tp.life += dt; if (tp.life > 3.2) this.toast = null; } }
  if (st.done) {
    this.endT += dt;
    if (!this.jingled) { this.jingled = true; stopSong(); playSong('clear'); }
    if (this.endT > 3.4 || (G.press.a && this.endT > 1.0)) this.finish();
  }
};

SignalScene.prototype.draw = function (ctx) {
  const st = this.st, cfg = this.def.signal;
  const sh = G.shake > 0 && !REDUCED ? Math.round(Math.sin(G.t * 90) * Math.min(3, G.shake * 5)) : 0;
  R(ctx, 0, 0, VW, VH, '#050908');

  // the scope: noise until the needle sits on something
  const sx = 6 + sh, sy = 27, sw = 228, shh = 46, mid = sy + (shh >> 1);
  box(ctx, sx, sy, sw, shh, '#04110b', '#1d4a33');
  for (let gx = 1; gx < 8; gx++) R(ctx, sx + Math.round((sw * gx) / 8), sy + 1, 1, shh - 2, '#082016');
  R(ctx, sx + 1, mid, sw - 2, 1, '#082016');
  let S = 0, near = null;
  st.stations.forEach((s) => { if (s.state !== 'open') return; const v = 1 - Math.abs(st.x - s.pos) / 0.09; if (v > S) { S = v; near = s; } });
  const cl = near ? near.clear : 0, amp = S * (5 + 9 * cl), noise = (1 - S * (0.35 + 0.65 * cl)) * 14 + st.jam * 4;
  const fr = REDUCED ? ((G.t * 6) | 0) : ((G.t * 30) | 0), wave = st.lock >= 0 ? '#7ed957' : '#3f8f5a';
  let py = null;
  for (let k = 0; k < sw - 4; k++) {
    const y = Math.round(mid + Math.sin(k * 0.21 + G.t * 7) * amp + (sigHash(k * 31 + fr * 17) - 0.5) * 2 * noise);
    const yy = Math.max(sy + 2, Math.min(sy + shh - 3, y));
    if (py === null) R(ctx, sx + 2 + k, yy, 1, 1, wave);
    else R(ctx, sx + 2 + k, Math.min(py, yy), 1, Math.abs(yy - py) + 1, wave);
    py = yy;
  }
  const lk = st.lock >= 0 ? st.stations[st.lock] : null;
  drawText(ctx, lk ? 'CH ' + (lk.slot + 1) : (S > 0.25 ? 'SOMETHING...' : 'STATIC'), sx + 4, sy + 3, lk ? '#d2ffab' : '#3f8f5a');
  if (lk) drawText(ctx, lk.clear >= SIG_READ ? 'CLEAR' : 'CLEARING ' + Math.round((lk.clear / SIG_READ) * 100) + '%', sx + sw - 4, sy + 3,
    lk.clear >= SIG_READ ? '#f2c230' : '#d2ffab', { align: 'right' });
  R(ctx, sx, sy + shh + 1, sw, 3, '#0b2a1c');               // how clear it is
  if (lk) R(ctx, sx, sy + shh + 1, Math.round(sw * Math.min(1, lk.clear / SIG_READ)), 3, lk.clear >= SIG_READ ? '#f2c230' : '#7ed957');

  // the band: every signal as a blip, and the needle
  R(ctx, SIG_X0 - 6, SIG_BY + 1, SIG_W + 12, 1, '#1d4a33');
  for (let k = 0; k <= 10; k++) R(ctx, sigBandX(k / 10), SIG_BY + 2, 1, k % 5 === 0 ? 3 : 2, '#1d4a33');
  st.stations.forEach((s, k) => {
    const x = sigBandX(s.pos) + sh;
    if (s.state === 'logged') { R(ctx, x - 1, SIG_BY - 7, 3, 8, '#7ed957'); R(ctx, x + 2, SIG_BY - 7, 4, 3, '#7ed957'); }
    else if (s.state === 'cut') { line(ctx, x - 2, SIG_BY - 4, x + 2, SIG_BY, '#5a6370'); line(ctx, x + 2, SIG_BY - 4, x - 2, SIG_BY, '#5a6370'); }
    else {
      const h = 3 + Math.round(Math.abs(Math.sin(G.t * 3 + k * 1.3)) * 3) + (s.clear >= SIG_READ ? 2 : 0);
      const col = s.clear >= SIG_READ ? '#f2c230' : (st.lock === k ? '#d2ffab' : '#b9c6ea');
      R(ctx, x - 1, SIG_BY - h + 1, 3, h, col); R(ctx, x, SIG_BY - h, 1, 1, col);
    }
  });
  const nx = sigBandX(st.x) + sh;
  if (cfg.needle === 'plane') {
    ctx.drawImage(SPR.plane, nx - 7, 81 + Math.round(Math.sin(G.t * 3)));
    for (let y = 90; y < SIG_BY; y += 2) R(ctx, nx, y, 1, 1, '#f2c230');
  } else {
    R(ctx, nx, 80, 1, SIG_BY - 79, '#f2c230'); R(ctx, nx - 2, 80, 5, 1, '#f2c230'); R(ctx, nx - 1, 81, 3, 1, '#f2c230');
  }
  drawParticles(ctx, 0);
  for (let k = 0; k < this.pops.length; k++) {
    const q = this.pops[k];
    if (q.t > 0.6 && ((G.t * 16) | 0) % 2) continue;
    drawText(ctx, q.text, Math.max(40, Math.min(VW - 40, Math.round(q.x))), Math.round(q.y - 6 - q.t * 20), q.col, { align: 'center', shadow: '#07060c' });
  }

  // header and HUD
  R(ctx, 0, 0, VW, 13, '#0c1a14'); R(ctx, 0, 13, VW, 1, '#1d4a33');
  drawText(ctx, cfg.title || 'SIGNAL', 6, 3, '#ffffff');
  const reals = st.stations.filter((s) => s.real).length;
  drawText(ctx, 'LOGGED ' + st.logged + '/' + reals, VW - 5, 3, '#f2c230', { align: 'right' });
  const hot = st.jam > 0.7 && ((G.t * 6) | 0) % 2;
  box(ctx, 90, 2, 66, 9, '#050908', hot ? '#e02f3f' : '#1d4a33');
  drawText(ctx, 'JAM', 93, 3, hot ? '#ff9a9a' : '#3f8f5a');
  R(ctx, 113, 4, Math.round(40 * Math.min(1, st.jam)), 5, st.jam > 0.7 ? '#e02f3f' : '#8a5a1f');
  R(ctx, 0, 14, VW, 10, 'rgba(7,6,12,0.55)');
  for (let k = 0; k < st.maxHp; k++) ctx.drawImage(k < st.hp ? SPR.heart : SPR.heartEmpty, 4 + k * 8, 15);
  const fs = this.def.facts || [];
  drawText(ctx, 'FACTS ' + fs.filter((k) => factFound(k)).length + '/' + fs.length, VW / 2, 16, '#7ed957', { align: 'center' });
  drawText(ctx, ('00000' + ((G.run ? G.run.score : 0) + st.score)).slice(-6), VW - 4, 16, '#ffffff', { align: 'right' });

  // his thoughts go over the scope so the panel below stays readable
  if (this.toast) {
    ctx.globalAlpha = 0.9; R(ctx, 7, 40, 226, 32, '#07060c'); ctx.globalAlpha = 1;
    R(ctx, 7, 40, 226, 1, '#7ed957');
    ctx.drawImage(G.heroSpr.portrait, 0, 0, 16, 10, 8, 46, 32, 20);
    this.toast.typer.draw(ctx, 44, 44, '#d2ffab');
  }
  // the panel: the last verdict, or what is coming through
  {
    const nt = st.note;
    let head, lines, col, fill = '#f4f1e8';
    if (nt) { head = nt.head; lines = wrapText(nt.text, 36); col = nt.kind === 'bad' ? '#c4202f' : (nt.kind === 'good' ? '#2f7a4a' : '#2f4fa0'); }
    else if (lk) {
      head = 'CH ' + (lk.slot + 1) + (lk.clear >= SIG_READ ? ':  A LOGS IT.  B CUTS IT.' : ':  COMING THROUGH...');
      lines = sigGarble(wrapText(lk.text, 36), lk.clear, REDUCED ? 0 : (G.t * 10) | 0); col = lk.clear >= SIG_READ ? '#8a5a1f' : '#2f4fa0';
    } else { head = 'STATIC'; lines = wrapText(cfg.idle || 'SWEEP WITH < >. STAY ON A SIGNAL UNTIL IT COMES CLEAR.', 36); col = '#4b5160'; fill = '#dfe3e0'; }
    box(ctx, 4, 104, 232, 42, fill, '#101426');
    drawText(ctx, head, 10, 108, col);
    drawTextBlock(ctx, lines.slice(0, 3), 10, 118, '#101426');
  }
  R(ctx, 0, 148, VW, 12, '#0c1a14');
  if (this.msg) drawText(ctx, this.msg.text, VW / 2, 151, ((G.t * 8) | 0) % 2 ? '#ffffff' : '#f2c230', { align: 'center' });
  else drawText(ctx, cfg.footer || '< > TUNE   A: LOG IT   B: CUT IT', VW / 2, 151, '#b9c6ea', { align: 'center' });
  if (st.done && this.endT > 0.5) {
    dim(ctx, 0.55);
    box(ctx, 44, 40, 152, 74, '#0a0818', '#2f6bff');
    drawText(ctx, cfg.doneTitle || 'ALL OF IT LOGGED', VW / 2, 48, '#ffffff', { align: 'center' });
    R(ctx, 60, 59, 120, 1, '#2f6bff');
    drawText(ctx, 'FACTS', 60, 66, '#b9c6ea'); drawText(ctx, fs.filter((k) => factFound(k)).length + '/' + fs.length, 180, 66, '#f2c230', { align: 'right' });
    drawText(ctx, 'CUT', 60, 78, '#b9c6ea'); drawText(ctx, st.kos + '/' + st.stations.filter((s) => !s.real).length, 180, 78, '#f2c230', { align: 'right' });
    drawText(ctx, 'MISTAKES', 60, 90, '#b9c6ea'); drawText(ctx, String(st.slips), 180, 90, '#f2c230', { align: 'right' });
    drawText(ctx, 'TIME', 60, 102, '#b9c6ea'); drawText(ctx, fmtTime(this.time), 180, 102, '#f2c230', { align: 'right' });
  }
  if (G.paused) {
    dim(ctx, 0.6);
    drawText(ctx, 'PAUSED', VW / 2, 64, '#ffffff', { scale: 2, align: 'center' });
    drawText(ctx, 'START TO RESUME', VW / 2, 90, '#b9c6ea', { align: 'center' });
  }
  if (this.card) this.card.draw(ctx);
};
