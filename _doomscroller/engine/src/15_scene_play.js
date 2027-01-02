// ---------------------------------------------------------------------------
// The platform levels and the boss rooms: runs the simulation, turns its events
// into sound, light and impact, keeps the camera, and puts the picture together.
// ---------------------------------------------------------------------------
// Dust and footsteps by what the ground is made of (theme.surface).
const SURFACE = {
  snow: { fx: 'snow', col: null }, dirt: { fx: 'dust', col: ['#8a6a48', '#5f4630', '#b08a5e'] }, grass: { fx: 'dust', col: ['#6f8a4a', '#4a6034', '#9ab06a'] },
  metal: { fx: 'dust', col: ['#93a6ba', '#66788c', '#c3d2e0'] }, tile: { fx: 'dust', col: ['#b9b4c9', '#8f8aa6', '#dedaea'] },
  moon: { fx: 'dust', col: ['#c9cdd8', '#9499a8', '#e9ecf2'] }, concrete: { fx: 'dust', col: ['#a9a59a', '#7d7a70', '#cfcbbf'] },
};
// What an enemy bursts into: paper and ink for whatever he dreamed up, shards and sparks for machines.
const POP = {
  cart: ['shard', ['#dfe8f4', '#8f9bb0', '#ff5a5a']], bag: ['paper', ['#ffd35a', '#5fe3ff', '#f3ead2']], pplane: ['paper', ['#f3ead2', '#fffaf0', '#b9c4e0']], peas: ['shard', ['#7ed957', '#b7ff8a', '#cfe4ff']],
  marmot: ['paper', ['#f3ead2', '#b98a5a', '#fffaf0']], pheasant: ['paper', ['#c8552b', '#2f7a6a', '#f3ead2']], flea: ['paper', ['#f3ead2', '#8a5a32']],
  suit: ['paper', null], guard: ['paper', null], hazmat: ['paper', ['#ffd35a', '#fffaf0', '#c98a2b']],
  germ: ['ink', ['#2f7a34', '#7ed957', '#d2ffab', '#123018']], dust: ['ink', ['#5a5562', '#8f8a98', '#2c2932']],
  minirover: ['shard', ['#e8c15a', '#8f9bb0', '#dfe8f4']], robodog: ['shard', ['#8f9bb0', '#59647a', '#dfe8f4']], drone: ['shard', ['#8f9bb0', '#59647a', '#ff5a5a']], orb: ['shard', ['#dfe8f4', '#8f9bb0', '#ff5a68']],
  kernel: ['shard', ['#fff2b0', '#ffd35a', '#fffaf0']], rock: ['shard', ['#9499a8', '#5f6472', '#cfe4ff']], can: ['shard', ['#dfe8f4', '#c23a3a', '#8f9bb0']],
};
const BOX_WORDS = ['WHO?', 'WHY?', 'SOURCE?', 'HMM.', 'WRITE IT DOWN', 'FOLLOW IT', 'JUST ASKING', 'CONVENIENT.'];
const PRINTS = { snow: '#7f92c8', moon: '#565b68', dirt: '#1c120c' };          // what a footprint looks like on soft ground

let WORLD_C = null, WORLD_G = null, SHAPE_C = null, SHAPE_G = null;       // the world on its own layer, and a copy of its outline for the light
function worldLayer() {
  if (WORLD_C) return;
  WORLD_C = makeCanvas(W, H); WORLD_G = WORLD_C.getContext('2d'); WORLD_G.imageSmoothingEnabled = false;
  SHAPE_C = makeCanvas(W, H); SHAPE_G = SHAPE_C.getContext('2d'); SHAPE_G.imageSmoothingEnabled = false;
}

function firstPlatform() { for (let i = 0; i < levelCount(); i++) if (levelMode(i) === 'platform') return i; return -1; }
function PlayScene(i) { this.i = i; }
PlayScene.prototype.enter = function () {
  const boss = this.isBoss = isBossLevel(this.i), d = levelDef(this.i);
  this.bossDef = boss ? d : null;
  this.def = boss ? { theme: d.theme, music: d.music, amb: d.amb, chunks: ['arena'], slots: {}, rules: d.rules, toss: d.toss, skins: d.skins, facts: d.facts || [], thoughts: d.thought ? [{ at: 0, text: d.thought, face: d.thoughtFace || 'suspicious' }] : [] } : d;
  this.look = boss ? bossLook(d) : null;
  this.lv = buildLevel(this.def);
  this.st = newState(this.lv, G.hero, this.bossDef);
  this.facts = this.def.facts || [];
  this.lv.factsTotal = this.facts.length; this.lv.factsSeen = 0;
  this.V = null; this.A = newHeroView(); this.B = newBossView();
  this.need = levelAssets(this.i); Assets.need(this.need);
  this.acc = 0; this.time = 0; this.endT = 0; this.wait = 0; this.card = null; this.cap = null; this.next = null; this.msg = null;
  this.camX = 0; this.off = 0; this.lookDir = 1; this.turnT = 0; this.humT = 0; this.boltN = Math.floor(G.t / 19); this.vy = 0; this.slow = 0; this.slowK = 1; this.held = { j: false, t: false }; this.corpses = []; this.fly = []; this.prints = []; this.printN = 0; this.breathT = 1; this.thin = 0; this.jingled = false; this.tickT = 0.6; this.used = 0;
  this.teach = !boss && firstPlatform() === this.i ? { t: 0, a: 0, shown: 0, first: true } : null; this.warped = false; this.stamped = false; this.revealed = 0; this.due = 0;
  playSong(this.def.music);
  if (typeof ambience === 'function') ambience(this.def.amb || null);
};
PlayScene.prototype.leave = function () {
  freeView(this.V); this.V = null;
  Sound.rate = 1;
  if (Sound.lowpass) Sound.lowpass(false);
  if (typeof ambience === 'function') ambience(null);
  freeRims();
};
// Everything that needs the pictures waits for them.
PlayScene.prototype.build = function () {
  this.V = buildView(this.lv, this.def.theme, EPISODE.number * 100 + this.i * 7 + 1);
  if (this.lv.vents && this.lv.vents.length && JET_SHAPE[this.lv.vent]) jetSheet(this.lv.vent);     // made now, so the first burst does not stutter
  this.surface = SURFACE[this.V.T.surface] ? this.V.T.surface : 'concrete'; WAVE_FLOOR = this.def.theme;
  this.mood();
  this.off = this.wantOff(); this.placeCam();
  this.ruleCall('build');
};
// The tricks a level brings along draw and sound through these. k is the name of a function in RULES.x.view.
PlayScene.prototype.ruleCall = function (k, a) { const L = this.lv.rules; let took = false; for (let i = 0; i < L.length; i++) { const v = L[i].view; if (v && v[k] && v[k](this, a)) took = true; } return took; };
PlayScene.prototype.ruleDraw = function (k, g, cam, t) { const L = this.lv.rules; for (let i = 0; i < L.length; i++) { const v = L[i].view; if (v && v[k]) v[k](g, this.lv, this.st, cam, t, this); } };
PlayScene.prototype.mood = function () {
  const pale = this.surface === 'snow' || this.surface === 'moon';           // bright ground glows by itself: with more bloom it loses its texture
  if (this.st.p.frenzy > 0) Post.set({ warp: 1, sat: 1.35, bloom: 0.6, tint: [1.14, 0.9, 0.94] });
  else Post.set(this.def.dark ? { bloom: 0.5, vignette: 0.5, sat: 1.1 } : { bloom: pale ? 0.28 : 0.36 });
};

// ---- camera -------------------------------------------------------------------------
// The camera is kept as its distance from him, so while he runs at full speed he does not shiver on the screen.
PlayScene.prototype.wantOff = function () {
  const p = this.st.p;
  return this.isBoss ? 0 : ((this.lookDir || 1) > 0 ? 176 : 262) - clamp(p.vx * 0.22, -26, 26);
};
PlayScene.prototype.placeCam = function () {
  const max = Math.max(0, this.lv.w * TPX - W), x = Math.round(this.st.p.x * S);
  this.camX = clamp(x - Math.round(this.off), 0, max);
};
PlayScene.prototype.stepCam = function (dt) {
  const p = this.st.p;
  this.turnT = p.face === (this.lookDir || 1) || Math.abs(p.vx) < 30 ? 0 : this.turnT + dt;        // a quick step back does not swing the view round
  if (this.turnT > 0.24) { this.lookDir = p.face; this.turnT = 0; }
  const d = this.wantOff() - this.off, k = Math.abs(d) > 150 ? 6 : 2.7;
  this.off += d * Math.min(1, dt * k);
  this.placeCam();
  const up = this.isBoss ? 0 : clamp((196 - p.y * S) * 0.17, 0, 17);          // he climbs: look up a little
  this.vy += (up - this.vy) * Math.min(1, dt * 3.2);
};
PlayScene.prototype.jumpCam = function (was) { this.off += this.st.p.x * S - was; };       // he was moved: keep the view, then follow

// ---- his feet ----------------------------------------------------------------------------
PlayScene.prototype.surfaceAt = function () {
  const p = this.st.p;
  if (p.ride >= 0) return 'metal';
  const t = tileAt(this.lv, Math.floor(p.x / TILE), Math.floor((p.y + 1) / TILE));
  return t === T_BOX ? 'tile' : (t === T_ONEWAY && this.V && this.V.T.platSurface) || this.surface;
};
PlayScene.prototype.kickUp = function (x, y, dir, n, pow) {
  const s = SURFACE[this.surfaceAt()] || SURFACE.concrete;
  fx(s.fx, x, y - 1, { n: n, dir: dir, pow: pow, col: s.col || undefined });
};
PlayScene.prototype.footfall = function (x, y) {
  const s = this.surfaceAt();
  if (PRINTS[s] && y === GROUND_Y) { const q = this.prints[this.printN % 44] || (this.prints[this.printN % 44] = {}); q.x = Math.round(x); q.n = this.printN++; }       // slippers leave tracks
  sfx('step_' + this.surfaceAt(), { vol: 0.75 });
  if (!REDUCED) this.kickUp(x, y, -this.st.p.face, 2, 0.6);
};
PlayScene.prototype.thump = function (x, y) { sfx('land'); kick(3, 0.15); this.kickUp(x, y, 1, 4, 1); this.kickUp(x, y, -1, 4, 1); };
PlayScene.prototype.slowmo = function (k, sec) { if (REDUCED) return; this.slow = sec; this.slowK = k; };
PlayScene.prototype.say = function (text, face, voice) {
  if (this.teach && (this.teach.first || this.teach.a > 0) || this.cap && !this.cap.early()) { this.next = [text, face, voice]; return; }
  this.cap = new Caption(text, face, voice);
};
PlayScene.prototype.shout = function (text, col, sec, snd, sub) { this.msg = { s: text, c: col || PAPER, t: 0, l: sec || 1.4, sub: sub }; if (snd) sfx(snd); };        // sub: a small second line that says what it does

// ---- events from the simulation -------------------------------------------------------------
PlayScene.prototype.onEvent = function (e) {
  if (this.look && this.look.on && this.look.on(this, e)) return;             // a boss look may take an event for itself
  if (this.ruleCall('on', e)) return;
  const st = this.st, p = st.p, A = this.A, name = e[0], x = e[1] * S, y = e[2] * S, d = e[3];
  const pan = clamp((x - this.camX - W / 2) / 300, -0.7, 0.7);
  switch (name) {
    case 'jump': sfx('jump'); squash(A, 0.8, 1.22, 0.17); this.kickUp(x, y, -1, 2, 0.7); this.kickUp(x, y, 1, 2, 0.7); this.used |= 2; break;
    case 'land': {
      const hard = clamp((d.v - 150) / 270, 0, 1);
      sfx('land', { vol: 0.55 + hard * 0.45 }); sfx('step_' + this.surfaceAt(), { vol: 0.9 });
      squash(A, 1.12 + hard * 0.2, 0.88 - hard * 0.18, 0.15); A.land = 0; A.hard = hard;
      this.kickUp(x - 6, y, -1, 2 + Math.round(hard * 4), 0.8 + hard * 0.7); this.kickUp(x + 6, y, 1, 2 + Math.round(hard * 4), 0.8 + hard * 0.7);
      if (hard > 0.85) kick(2, 0.12);
    } break;
    case 'spring': sfx('spring', { pan: pan }); squash(A, 0.72, 1.36, 0.26); fx('star', x, y, { n: 6, col: ['#ffffff', '#ff8b96'] }); fx('ring', x, y, { r: 24, col: '#ffb3ba' }); break;
    case 'toss': sfx('toss'); this.used |= 4; break;
    case 'thud': sfx('bump'); kick(1.5, 0.08); break;
    case 'box': sfx('bump'); sfx('box'); kick(2, 0.1); fx('gold', x, y, { n: 7 });
      if (d > 0) { Pops.pop(x, y - 16, BOX_WORDS[(d - 1) % BOX_WORDS.length], PAPER, 1); Pops.pop(x, y + 2, '200', GOLD); } break;
    case 'boxheal': sfx('cocoa'); fx('gold', x, y - 10, { n: 10, col: ['#ffffff', '#ffb347'] }); break;
    case 'score': Pops.pop(x, y, d, GOLD); break;
    case 'stomp':
      sfx('stomp', { pan: pan }); squash(A, 0.78, 1.26, 0.2); hitStop(0.055); kick(2.5, 0.13);
      fx('ring', x, y + 2, { r: 22 }); fx('star', x, y, { n: 6, pow: 1.2 });
      if (d.combo > 1) { sfx('combo', { rate: 1 + Math.min(6, d.combo - 2) * 0.12 }); Pops.pop(x, y - 34, 'x' + d.combo, d.combo >= 5 ? PINK : (d.combo >= 3 ? AMBER : GOLD), d.combo >= 4 ? 2 : 1); } break;
    case 'hit': sfx('hit', { pan: pan }); hitStop(0.03); fx('spark', x, y, { n: 7, dir: d.dir }); break;
    case 'poof': this.popEnemy(e, x, y, d, pan); break;
    case 'tick': sfx('tick', { pan: pan }); fx('paper', x, y - 6, { n: 3, pow: 0.5 }); break;
    case 'hurt':
      sfx('hurt'); A.hit = 0; hitStop(0.085); kick(6, 0.3); flash('#ff2a3f', 0.28, 0.16); Post.glitch(0.45, 0.16);
      fx('spark', x, y - 26, { n: 10, dir: d.dir, pow: 1.1 }); fx('shard', x, y - 50, { n: 6, dir: d.dir, col: ['#dfe9f5', '#93a4bd', '#ffffff'] });       // a piece of the hat
      squash(A, 1.18, 0.84, 0.16); break;
    case 'die':
      sfx('die'); A.hit = 0; A.dead = 0; A.dy = 0; A.dv = d && d.by === 'pit' ? 0 : -190; hitStop(0.13); this.slowmo(0.32, 0.5); kick(9, 0.5); flash('#ffffff', 0.5, 0.12); Post.glitch(1, 0.4);
      fx('spark', x, y - 26, { n: 14, pow: 1.3 }); fx('shard', x, y - 50, { n: 10, col: ['#dfe9f5', '#93a4bd', '#ffffff'] }); fx('paper', x, y - 24, { n: 10 });
      this.cap = this.next = null; this.torn = false; this.shout('THAT IS WHAT THEY WANT.', RED, 1.5); break;
    case 'respawn': if (Math.abs(p.x - this.lastX) * S > 420) this.off = this.wantOff(); else this.jumpCam(this.lastX * S); A.hit = 9; A.dead = 0; A.dy = 0; Post.glitch(0.7, 0.25); fx('ring', x, y - 24, { r: 50, col: '#8dff9e' }); this.kickUp(x, y, 1, 5, 1); this.kickUp(x, y, -1, 5, 1); squash(A, 0.7, 1.4, 0.24); sfx('checkpoint', { vol: 0.35 }); break;
    case 'fall': this.jumpCam(this.lastX * S); sfx('fall'); A.hit = 0; kick(4, 0.25); flash('#ff2a3f', 0.25, 0.16); Post.glitch(0.8, 0.25); fx('ring', x, y - 24, { r: 40, col: '#ffffff' }); break;
    case 'clue':
      sfx('clue', { pan: pan }); fx('star', x, y, { n: 8, col: this.lv.clueArt === 'ice' ? ['#9fe8ff', '#ffffff'] : ['#ff5a6a', '#ffffff', '#ffd0d4'] });
      this.fly.push({ x: x - this.camX, y: y + this.vy, t: 0, k: 'clue' }); this.checkFacts(); break;
    case 'cocoa': sfx('cocoa'); fx('gold', x, y, { n: 12, col: ['#ffffff', '#ffb347', '#ffe0a8'] }); fx('ring', x, y, { r: 34, col: '#ffd9a0' }); flash('#ffb347', 0.12, 0.2); break;
    case 'frenzy':
      sfx('frenzy'); hitStop(0.12); this.slowmo(0.45, 0.3); kick(5, 0.4); flash('#ff2a3f', 0.4, 0.3); Post.glitch(0.7, 0.25); this.mood(); this.warped = true;
      fx('ring', x, y, { r: 90, col: RED }); fx('spark', x, y, { n: 14, col: ['#ff3b4e', '#ffb3ba', '#ffffff'] }); this.shout(EPISODE.snap || "IT'S ALL CONNECTED.", RED, 1.7, null, 'NOTHING CAN TOUCH ME.'); break;
    case 'frenzyEnd': sfx('frenzyEnd'); this.warped = false; this.mood(); break;
    case 'checkpoint': sfx('checkpoint'); fx('ring', x, y - 36, { r: 56, col: GREEN }); fx('star', x, y - 40, { n: 14, col: [GREEN, '#ffffff', '#e6ffea'], pow: 1.3 }); Pops.pop(x, y - 62, 'PINNED.', GREEN, 1); break;
    case 'crumble': sfx('crumble', { pan: pan }); fx(this.V.name === 'lab' || this.V.name === 'testlab' || this.V.name === 'street' || this.V.name === 'moon' || this.V.name === 'servers' ? 'shard' : 'dust', x, y + 10, { n: 4, pow: 0.6 }); break;
    case 'drop': sfx('drop', { pan: pan }); break;
    case 'spray': sfx('spray', { pan: pan }); fx('ink', x + d.dir * 40, y - 24, { n: 9, dir: d.dir, pow: 0.8 }); break;
    case 'thought': this.say(d.text, d.face, this.isBoss ? 'bosst' : 'l' + this.i + 't' + d.i); break;
    case 'exit': sfx('exit'); this.slowmo(0.4, 0.35); flash('#9fc0ff', 0.35, 0.35); fx('ring', x, y - 30, { r: 80, col: '#9fc0ff' }); fx('gold', x, y - 40, { n: 16, pow: 1.2 }); this.cap = this.next = null; break;
    // the boss
    case 'deflect': sfx('deflect', { pan: pan }); fx('paper', x, y - 6, { n: 4 }); fx('spark', x, y - 6, { n: 4, dir: -1 }); if (!this.msg) this.shout(this.look.hint || 'WAIT FOR THE BAR TO SLIP.', PAPER, 1.4); break;
    case 'dizzy': sfx('drop'); this.shout('NOW.', GOLD, 0.9); break;
    case 'bosshit':
      sfx('bosshit'); hitStop(0.12); this.slowmo(0.5, 0.18); kick(7, 0.32); flash('#ffffff', 0.35, 0.1); Post.glitch(0.35, 0.14);
      fx('spark', x, y - 20, { n: 14, pow: 1.3 }); fx('paper', x, y - 20, { n: 12, pow: 1.2 }); fx('ring', x, y - 20, { r: 60 }); this.due = 0.5; break;
    case 'bossdown': sfx('bossdown'); hitStop(0.3); this.slowmo(0.25, 0.9); kick(10, 0.7); flash('#ffffff', 0.85, 0.35); Post.glitch(0.8, 0.4); stopSong(true); fx('ring', x, y - 20, { r: 130 }); fx('paper', x, y - 20, { n: 22, pow: 1.5 }); this.cap = this.next = this.msg = null; this.due = 0.42; break;
    case 'bossjump': sfx('bossjump'); this.kickUp(x, y, 1, 5, 1.2); this.kickUp(x, y, -1, 5, 1.2); break;
    case 'quake': sfx('quake'); this.B.land = 0; kick(8, 0.4); this.kickUp(x + 30, y, 1, 9, 1.8); this.kickUp(x - 30, y, -1, 9, 1.8); fx('ring', x, y - 4, { r: 70, col: '#e8d9b0' }); break;
    case 'bubble': sfx('bubble', { pan: pan }); this.B.shout = 0.24; break;
    case 'summon': sfx('summon'); this.B.shout = 0.6; kick(2, 0.3); break;
    default: break;
  }
};
PlayScene.prototype.popEnemy = function (e, x, y, d, pan) {
  const P = POP[d.type] || POP.suit, flat = d.by === 'stomp';
  sfx('poof', { pan: pan });
  if (d.by !== 'fade') {
    this.corpses.push({ type: d.type, kind: d.kind, face: d.face, flat: flat, x: x, y: d.y * S, h: (ENEMY_KIND[d.type] === 'suit' ? 18 : 10), vx: d.dir * (120 + hash01(Math.round(x)) * 70), vy: -230, rot: 0, vr: d.dir * 11, t: 0, l: flat ? 0.13 : 0.55 });
    if (!flat) { hitStop(d.by === 'yarn' ? 0.02 : 0.045); kick(2, 0.1); fx('spark', x, y, { n: 6, dir: d.dir }); }
  }
  fx(P[0], x, y, { n: 11, col: P[1] || undefined, pow: 1.1 });
  fx('ink', x, y, { n: P[0] === 'ink' ? 5 : 6, pow: 0.8 });
  if (P[0] === 'shard') fx('spark', x, y, { n: 6 });
  fx('smoke', x, y, { n: 3 });
};

// Clues shake the level's facts loose: the first at a quarter of the clues, the last at about two thirds.
PlayScene.prototype.checkFacts = function () {
  const F = this.facts.length, N = this.lv.cluesTotal;
  if (!F || this.card) return;
  const k = this.lv.factsSeen;
  if (k >= F) return;
  const need = Math.max(1, Math.ceil(N * (0.25 + (F > 1 ? 0.4 * k / (F - 1) : 0))));
  if (this.st.clues >= need) { this.lv.factsSeen++; this.card = uncoverFact(this.facts[k]); }
};

// A boss hands its facts out as it comes apart: evenly over its hits, the last one with the last hit, before the reveal.
function bossFactsDue(hits, maxHp, n) { return n ? Math.floor(hits * n / maxHp + 1e-6) : 0; }
PlayScene.prototype.checkBossFacts = function () {
  const b = this.st.boss, F = this.facts.length;
  while (!this.card && this.lv.factsSeen < Math.min(F, bossFactsDue(b.maxHp - b.hp, b.maxHp, F))) this.card = uncoverFact(this.facts[this.lv.factsSeen++]);
};

PlayScene.prototype.finish = function () {
  const r = G.run, st = this.st;
  r.clues += st.clues; r.cluesTotal += this.lv.cluesTotal; r.deaths += st.deaths; r.kos += st.kos;
  r.hits += st.hits; r.time += this.time; r.score += st.score;
  nextLevel(this.i);
};

// ---- one frame -----------------------------------------------------------------------------------
PlayScene.prototype.update = function (dt) {
  const st = this.st;
  if (!this.V) { if (Assets.ready(this.need)) this.build(); return; }
  if (this.card) { if (!this.card.update(dt)) { this.card = null; hudKick('fact'); if (this.isBoss) this.checkBossFacts(); else this.checkFacts(); } return; }
  if (G.press.start && !st.done) { G.paused = !G.paused; sfx(G.paused ? 'back' : 'select'); if (Sound.lowpass) Sound.lowpass(G.paused); }
  if (G.paused) return;
  this.held.j = this.held.j || G.inp.j; this.held.t = this.held.t || G.inp.t;         // a press during a freeze still counts
  if (G.stop > 0) { G.stop = Math.max(0, G.stop - dt); return; }
  if (this.slow > 0) { this.slow -= dt; dt *= this.slowK; }
  const inp = this.inp || (this.inp = { l: false, r: false, j: false, t: false });
  this.acc = Math.min(this.acc + dt, 0.1);
  while (this.acc >= PHYS.dt - 1e-9) {
    this.acc -= PHYS.dt;
    inp.l = G.inp.l; inp.r = G.inp.r; inp.j = G.inp.j || this.held.j; inp.t = G.inp.t || this.held.t;
    this.held.j = this.held.t = false;
    this.lastX = st.p.x;
    stepWorld(this.lv, st, inp, this.bossDef);
    for (let i = 0; i < st.ev.length; i++) this.onEvent(st.ev[i]);
    st.ev.length = 0;
    if (!st.done) this.time += PHYS.dt;
    if (G.stop > 0) break;
  }
  if (inp.l || inp.r) this.used |= 1;
  this.stepLook(dt);
  if (this.due > 0 && (this.due -= dt) <= 0) this.checkBossFacts();
  if (st.done) this.stepEnd(dt);
};
PlayScene.prototype.stepLook = function (dt) {
  if (this.look && this.look.update) this.look.update(this, dt);
  this.ruleCall('update', dt);
  const st = this.st, p = st.p, B = this.B;
  Sound.rate = p.frenzy > 0 ? 1.15 : 1;
  stepHeroView(this.A, st, this.lv, dt, this);
  B.shout = Math.max(0, B.shout - dt); B.land += dt;
  this.stepCam(dt);
  this.stepHum(dt);
  if (this.def.dark) this.tickClues(dt);
  if (this.V.T.weather === 'snow' && p.dead <= 0 && (this.breathT -= dt) <= 0) {          // thirty below: he breathes
    this.breathT = 1.7 + hash01(Math.round(p.x)) * 0.5;
    for (let i = 0; i < 3; i++) fx('smoke', p.x * S + p.face * (13 + i * 3), p.y * S - 40, { n: 1, col: ['#c9d3f2', '#aab8e0'], pow: 0.35, dir: p.face });
  }
  aimTorch(st, this.A, this.camX, G.t, dt);
  stepVentFx(this.lv, st, this.V, dt);
  FX.step(dt); Pops.step(dt);
  if (p.dead > 0 && p.dead < 0.22 && !this.torn) { this.torn = true; Post.glitch(1, 0.4); flash('#000000', 0.9, 0.22); }
  if (this.A.skid > 0.02 && !REDUCED && ((G.t * 30) | 0) % 2) this.kickUp(p.x * S + p.face * 8, p.y * S, p.face, 1, 0.8);
  if (p.frenzy > 0 && !REDUCED && ((G.t * 30) | 0) % 2) fx('spark', p.x * S, p.y * S - 20, { n: 1, col: ['#ff3b4e', '#ff8b96'], pow: 0.5 });
  let k = 0;
  for (let i = 0; i < this.corpses.length; i++) {
    const c = this.corpses[i];
    c.t += dt;
    if (!c.flat) { c.vy += 900 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.rot += c.vr * dt; }
    if (c.t < c.l) this.corpses[k++] = c;
  }
  this.corpses.length = k; k = 0;
  for (let i = 0; i < this.fly.length; i++) { const f = this.fly[i]; f.t += dt / 0.42; if (f.t < 1) this.fly[k++] = f; else hudKick(f.k); }
  this.fly.length = k;
  this.stepTeach(dt);
  this.thin += ((this.openGround() ? 1 : 0) - this.thin) * Math.min(1, dt * 7);
  if (this.msg) { this.msg.t += dt; if (this.msg.t > this.msg.l) this.msg = null; }
  if (this.cap && !this.cap.update(dt)) this.cap = null;
  if (this.next && (!this.cap || this.cap.early()) && !(this.teach && (this.teach.first || this.teach.a > 0))) { this.cap = new Caption(this.next[0], this.next[1], this.next[2]); this.next = null; }
};
// The keys on the first level of an episode: first the keys, then his words, never both. Keys he has not tried come back later.
PlayScene.prototype.stepTeach = function (dt) {
  const T = this.teach;
  if (!T) return;
  T.t += dt;
  T.first = T.t < (this.used & 1 ? 1.7 : 4.4) && !this.st.done;
  const want = T.t > 0.45 && this.used !== 7 && !this.cap && !this.st.done && (T.first || !this.next) && T.shown < 14;
  T.a = clamp(T.a + (want ? dt * 5 : -dt * 8), 0, 1);
  if (T.a > 0) T.shown += dt; else if (!T.first && (this.used === 7 || T.shown >= 14)) this.teach = null;
};
PlayScene.prototype.drawTeach = function (g) {
  const T = this.teach, l = [];
  if (!T || T.a <= 0) return;
  if (T.first || !(this.used & 1)) l.push(['<>', 'RUN']);
  if (T.first || !(this.used & 2)) l.push(['A', 'JUMP. HOLD FOR HIGHER']);
  if (T.first || !(this.used & 4)) l.push(['B', 'THROW']);
  g.globalAlpha = T.a; g.drawImage(hudBand(64, true), 0, H - 64);
  if (l.length) prompts(g, l, W / 2, 286 + Math.round((1 - T.a) * 10), 'c');
  g.globalAlpha = 1;
};
// Small sounds that belong to the place: the lift he rides, machines close by, his heart when one hat is left, thunder after lightning.
PlayScene.prototype.stepHum = function (dt) {
  const st = this.st, p = st.p;
  if (p.ride >= 0 && !st.done) { const m = this.lv.movers[p.ride], q = Math.abs(Math.sin(st.t * m.w)); sfx('lift_run', { vol: 0.25 + q * 0.4, rate: 0.75 + q * 0.4 }); }
  if (this.V.name === 'compound') { const n = Math.floor((G.t - 0.9) / 19); if (n > this.boltN) { this.boltN = n; sfx('thunder', { vol: 0.5, pan: hash01(n) - 0.5 }); } }
  if ((this.humT -= dt) > 0 || p.dead > 0 || st.done) return;
  this.humT = 1.05;
  if (p.hp === 1 && p.maxHp > 1) sfx('heart', { vol: 0.8 });
  for (let i = 0; i < st.ents.length; i++) { const e = st.ents[i], d = e.x - p.x; if ((e.type === 'robodog' || e.type === 'minirover') && Math.abs(d) < 110) { sfx('servo', { vol: 0.75 * (1 - Math.abs(d) / 120), pan: d / 160 }); break; } }
};
// In the dark his counter ticks faster near a clue.
PlayScene.prototype.tickClues = function (dt) {
  const st = this.st;
  if (st.done || st.p.dead > 0 || (this.tickT -= dt) > 0) return;
  let near = 1e9;
  for (let k = 0; k < this.lv.pickups.length; k++) {
    const q = this.lv.pickups[k];
    if (!st.taken[k] && q.type === 'clue') near = Math.min(near, Math.hypot(q.x - st.p.x, q.y - (st.p.y - 10)));
  }
  sfx('geiger', { vol: near > 150 ? 0.5 : 1 });
  this.tickT = (near > 150 ? 1.1 : 0.07 + (near / 150) * 0.6) * (0.75 + ((G.t * 997) % 1) * 0.5);
};
// Is there a pit or a pool in the ground just around or ahead of him? Then the caption must not hide it.
PlayScene.prototype.openGround = function () {
  const lv = this.lv, tx = Math.floor(this.st.p.x / TILE), f = this.st.p.face;
  for (let k = -3; k < 9; k++) if (tileAt(lv, tx + k * f, GROUND_ROW) !== T_SOLID) return true;
  return false;
};
PlayScene.prototype.stepEnd = function (dt) {
  const st = this.st;
  this.endT += dt;
  if (this.isBoss) {
    const at = this.look.downFor ? 1e9 : bossDownLen(this.bossDef), k = st.boss.t, x = st.boss.x * S, y = 256;
    if (!this.look.downFor) {
      this.A.pose = k > BOSS_SHUDDER + 0.2 ? 'idle' : null;                     // his victory dance dies as the coat does
      if (k > BOSS_HOLD && this.revealed === 0) { this.revealed = 1; sfx('crumble'); }
      if (k > BOSS_SHUDDER && this.revealed === 1) { this.revealed = 2; sfx('crumble', { rate: 0.7 }); fx('dust', x, y - 40, { n: 10, col: ['#b9a27a', '#8a7450', '#e0cfa8'], pow: 1.4 }); }
      if (k > at && this.revealed === 2) { this.revealed = 3; sfx('poof'); kick(3, 0.2); fx('smoke', x, y - 14, { n: 9, col: ['#6a6070', '#8a8094'] }); fx('dust', x - 30, y - 4, { n: 8, dir: -1, pow: 1.5 }); fx('dust', x + 30, y - 4, { n: 8, dir: 1, pow: 1.5 }); }
      if (k > at + 0.75 && this.revealed === 3) { this.revealed = 4; sfx('lockA'); }      // somebody works the spotlight
      if (k > at + 1.5 && this.revealed === 4) { this.revealed = 5; Pops.pop(st.p.x * S, st.p.y * S - 62, '...', PAPER, 1); }
    }
    const end = this.look.downFor || at + 3.6;
    if (k > end || (G.press.a && k > end - 1.6)) this.finish();
    return;
  }
  if (isHatch(this.lv)) this.dropIn(this.endT);
  if (!this.jingled && this.endT > 0.12) { this.jingled = true; stopSong(); playSong('clear'); }
  if (!this.stamped && this.endT - this.cardAt() > CLEAR_HIT) { this.stamped = true; sfx('stamp'); kick(5, 0.2); }
  if (this.endT > this.cardAt() + 4.7 || (G.press.a && this.endT > this.cardAt() + 1.15)) this.finish();
};

PlayScene.prototype.cardAt = function () { return isHatch(this.lv) ? 1 : 0.55; };          // seconds after the exit before the card comes in
// He hops up and lets himself fall into the hatch.
PlayScene.prototype.dropIn = function (t) {
  const A = this.A, k = clamp((t - 0.1) / 0.36, 0, 1), f = clamp((t - 0.46) / 0.3, 0, 1);
  A.pose = t < 0.1 ? 'land' : (t < 0.46 ? 'jump' : 'fall'); A.poseF = t < 0.1 ? 0 : (t < 0.28 ? 0 : (t < 0.46 ? 1 : undefined)); A.poseT = t;
  A.ox = (this.lv.exit.x - this.st.p.x) * S * ease(k); A.oy = -40 * Math.sin(Math.min(1, k) * 1.571) + f * f * 112;
  if (f >= 1 && !A.hide) { A.hide = true; sfx('land', { rate: 0.7, vol: 0.7 }); kick(3, 0.15); fx('ember', this.lv.exit.x * S, this.lv.exit.y * S - 18, { n: 16, pow: 1.5 }); }
};

// ---- the picture ---------------------------------------------------------------------------------------
PlayScene.prototype.draw = function (g) {
  if (!this.V) { drawBuffering(g, this.need); return; }
  const lv = this.lv, st = this.st, V = this.V, T = V.T, t = G.t, dark = !!this.def.dark, sx = shakeX(), sy = shakeY(), cam = this.camX + sx, vy = Math.round(this.vy) + sy;
  // 1. far away
  if (V.arena) { if (!drawImg(g, V.arena, -sx, sy)) R(g, 0, 0, W, H, '#14121f'); }
  else {
    R(g, 0, 0, W, H, '#0a0914');
    for (let i = 0; i < (T.layers || []).length; i++) drawLoop(g, T.layers[i], cam, 0);
  }
  if (T.back) T.back(g, cam, t);
  // 2. the world, on a layer of its own so the light falls on it and not on the sky
  worldLayer();
  const w = WORLD_G;
  w.setTransform(1, 0, 0, 1, 0, 0); w.globalCompositeOperation = 'source-over'; w.globalAlpha = 1; w.clearRect(0, 0, W, H); w.translate(0, vy);
  if (this.look && this.look.back) this.look.back(w, st, cam, this);
  this.ruleDraw('back', w, cam, t);
  drawStrips(w, V, cam);
  drawMovers(w, lv, st, cam, t);
  drawLiveTiles(w, V, st, lv, cam, t);
  for (let i = 0; i < this.prints.length; i++) { const q = this.prints[i], x = q.x - cam, age = this.printN - q.n; if (x > -6 && x < W + 6) { w.globalAlpha = clamp((44 - age) / 20, 0, 0.75); R(w, x - 3, GROUND_Y + 1, 6, 1, PRINTS[this.surface]); R(w, x - 2, GROUND_Y + 2, 3, 1, PRINTS[this.surface]); } }
  w.globalAlpha = 1;
  this.ruleDraw('tiles', w, cam, t);
  drawVentBases(w, lv, st, cam, t);
  drawBoxes(w, lv, st, cam, t);
  drawSprings(w, lv, st, cam);
  drawExit(w, lv, cam, t, st);
  drawCheckpoints(w, lv, st, cam, t);
  drawPickups(w, lv, st, cam, t);
  drawCorpses(w, this.corpses, cam, this.def.skins);
  const sep = V.arena ? null : sepOf(this.def.theme);
  if (sep) haloFigures(w, st, cam, sep);
  drawEnemies(w, lv, st, cam, t, this.def.skins);
  if (st.boss) {
    if (st.boss.state === 'down') (this.look.down || drawBossDown)(w, st, this.bossDef, this.B, cam, t, this);
    else (this.look.draw || drawBoss)(w, st, this.bossDef, this.B, cam, t, this);
  }
  if ((st.p.dead <= 0 || this.A.dy < 90) && !(st.done && isHatch(lv))) dropShade(w, lv, st.p.x, st.p.y, 26, cam, st);
  drawFrenzy(w, lv, st, cam, t);
  this.ruleDraw('mid', w, cam, t);
  if (st.done && isHatch(lv)) {                                // down behind the collar
    w.save(); w.beginPath(); w.rect(0, -60, W, lv.exit.y * S - HATCH_LIP + 62); w.clip(); drawHero(w, st, this.A, cam, t); w.restore(); drawHatchLip(w, lv, cam, t);
  } else drawHero(w, st, this.A, cam, t);
  drawShots(w, st, cam, t);
  this.ruleDraw('front', w, cam, t);
  // 3. light
  if (!dark) {
    SHAPE_G.globalCompositeOperation = 'copy'; SHAPE_G.drawImage(WORLD_C, 0, 0);
    this.lights(cam, vy, t, T.ambient || '#ffffff');
    w.setTransform(1, 0, 0, 1, 0, 0);
    w.globalCompositeOperation = 'destination-over'; R(w, 0, 0, W, H, '#000000');            // black behind, or half-clear pixels would soak up the light's own colour
    Light.end(w);
    w.globalCompositeOperation = 'destination-in'; w.drawImage(SHAPE_C, 0, 0); w.globalCompositeOperation = 'source-over';
  }
  g.drawImage(WORLD_C, 0, 0);
  if (dark) {
    for (let i = 0; i < (T.front || []).length; i++) drawLoop(g, T.front[i], cam, 0);
    Weather.draw(g, T.weather, cam, t);
    g.save(); g.translate(0, vy); FX.draw(g, cam); if (T.frontFx) T.frontFx(g, cam, t); g.restore();
    this.lights(cam, vy, t, T.dark || DARK_AMBIENT);
    Light.end(g);
    if (T.glowFx) { COVER_V = V; COVER_X = cam; COVER_Y = vy; T.glowFx(g, cam, t, st.p.x * S - cam, st.p.y * S + vy, covered); }
  }
  // 4. whatever makes its own light
  g.save(); g.translate(0, vy);
  if (dark) { drawTorchAir(g, cam, t); drawEyes(g, st, cam, t, this.def.skins); fxGlow(g, cam); }
  this.lampGlow(g, cam, t);
  if (sep) { drawEdges(g, V, st, lv, cam, t, sep); rimFigures(g, st, this.A, cam, t, sep, this.def.skins, dark); }
  glowThings(g, lv, st, cam, t);
  if (this.look && this.look.glow) this.look.glow(g, st, cam, this);
  this.ruleDraw('glow', g, cam, t);
  if (!dark) FX.draw(g, cam);
  if (!dark && T.frontFx) T.frontFx(g, cam, t);
  g.restore();
  // 5. in front of him
  if (!dark) {
    for (let i = 0; i < (T.front || []).length; i++) drawLoop(g, T.front[i], cam, 0);
    Weather.draw(g, T.weather, cam, t);
  }
  g.save(); g.translate(0, vy);
  if (!st.done) drawExitSign(g, lv, cam, t);
  Pops.draw(g, cam);
  g.restore();
  if (this.revealed >= 4 && !this.look.downFor) this.spotlight(g, vy);
  this.drawTop(g, t);
};
// The room goes dark around what was in the coat, and one lamp stays on it.
PlayScene.prototype.spotlight = function (g, vy) {
  const b = this.st.boss, k = ease((b.t - bossDownLen(this.bossDef) - 0.75) / 0.12), x = b.x * S, v = Math.round(lerp(255, 46, k)), h = ('0' + v.toString(16)).slice(-2), h2 = ('0' + Math.min(255, v + 14).toString(16)).slice(-2);
  Light.begin('#' + h + h + h2);
  Light.cone(x, -30 + vy, Math.PI / 2, 330, 0.26, '#fff2d8', 1.5 * k); Light.point(x, 236 + vy, 150, '#fff2d8', k); Light.point(x, 240 + vy, 90, '#ffffff', k);
  Light.end(g);
  if (!REDUCED) lightBeam(g, x, -20 + vy, Math.PI / 2, 290, 0.22, '#ffe9c0', 0.09 * k);
};
PlayScene.prototype.lights = function (cam, vy, t, ambient) {
  const V = this.V, T = V.T, st = this.st, p = st.p, dark = !!this.def.dark, x = p.x * S - cam, y = p.y * S - 28;
  Light.begin(ambient);
  Light.g.save(); Light.g.translate(0, Math.round(vy / 2));
  for (let i = 0; i < V.lights.length; i++) {
    const l = V.lights[i], lx = l.x - cam;
    if (lx < -l.r - 60 || lx > W + l.r + 60) continue;
    const k = l.p * (REDUCED ? 1 : 1 - l.f * hash01(Math.floor(t * 12) + l.s * 13));
    Light.point(lx, l.y, l.r * 1.25, l.col, k);
    if (l.y < GROUND_Y - 60) Light.point(lx, GROUND_Y - 12, l.r * 1.05, l.col, k * 0.55);          // and the pool it throws on the ground
  }
  if (Array.isArray(T.lights)) for (let i = 0; i < T.lights.length; i++) { const l = T.lights[i]; Light.point(l.x, l.y, l.r, l.col, l.p); } else if (T.lights) T.lights(cam, t);
  lightThings(this.lv, st, cam, t);
  if (dark) { if (p.dead <= 0) { Light.point(x, y, 130, '#ffe9c8', 0.85 * TORCH.on); Light.point(x, y + 4, 70, '#fff2dc', 0.7 * TORCH.on); } lightTorch(); }
  else { Light.point(x, y, 104, '#ffe6c4', 0.42); Light.point(x, y, 52, '#ffffff', 0.3); }          // enough on him that he always reads
  if (st.boss) (this.look.light || bossLight)(st, cam, this);
  this.ruleDraw('light', Light.g, cam, t);
  for (let i = 0; i < st.shots.length; i++) { const s = st.shots[i]; if (s.type === 'paper' || s.type === 'bubble' || s.type === 'wave') Light.point(s.x * S - cam, s.y * S - 8, 44, '#fff2dc', 0.5); }
  Light.g.restore();
};
function bossLight(st, cam) { const b = st.boss; Light.point(b.x * S - cam - 6, 170, 150, '#ffe9cf', b.state === 'intro' && b.t < 0.5 ? 0 : 0.6); }
PlayScene.prototype.lampGlow = function (g, cam, t) {
  const L = this.V.lights, p = this.st.p, hx = p.x * S - cam, hy = p.y * S - 26;
  for (let i = 0; i < L.length; i++) {
    const l = L[i], x = l.x - cam;
    if (x < -l.r || x > W + l.r) continue;
    let by = clamp(Math.hypot(x - hx, l.y - hy) / 80, 0.25, 1);             // a lamp right behind someone is covered by him: its glare must not wash him out
    for (let q = 0; q < this.st.ents.length; q++) { const e = this.st.ents[q], ex = e.x * S - cam; if (Math.abs(ex - x) < 60) by = Math.min(by, clamp(Math.hypot(x - ex, l.y - e.y * S + e.h) / 60, 0.3, 1)); }
    const k = by * (REDUCED ? 1 : 1 - l.f * hash01(Math.floor(t * 12) + l.s * 13));
    glow(g, x, l.y, l.r * 0.62, l.col, (l.r > 100 ? 0.26 : 0.38) * l.p * k);               // floodlights are bright enough as painted: the shader blooms them
    if (l.r <= 100) glow(g, x, l.y, l.r * 0.2, l.col, 0.3 * l.p * k);
  }
};
// Is there a pit, a pool or a floor that falls away on the next stretch? Then his captions go to the top of the screen.
PlayScene.prototype.floorDanger = function () {
  const low = this.V && this.V.low, lv = this.lv;
  if (!low || this.isBoss) return false;
  const a = Math.max(0, Math.floor(this.st.p.x / TILE) - 2), b = Math.min(lv.w - 3, a + (this.def.look || 15));          // look: how many columns ahead a caption must keep clear
  let pit = false;
  for (let x = a; x <= b; x++) { if (low[x] === 2) return true; if (low[x]) pit = true; }
  return pit && !lv.pickups.some((k, i) => !this.st.taken[i] && k.x > a * TILE && k.x < b * TILE && k.y < 3 * TILE);          // unless something worth seeing hangs up there
};
PlayScene.prototype.drawTop = function (g, t) {
  const st = this.st, lv = this.lv, b = st.boss;
  for (let i = 0; i < this.fly.length; i++) {              // found clues fly to their counter
    const f = this.fly[i], k = f.t * f.t, x = lerp(f.x, HUD_CLUE.x, k), y = lerp(f.y, HUD_CLUE.y, k) - Math.sin(f.t * Math.PI) * 26, s = 1 - k * 0.45;
    drawPickup(g, lv, f.k, x, y, t * 2, { sx: s, sy: s }); glow(g, x, y, 14, PICK_GLOW[lv.clueArt === 'ice' ? 'ice' : 'clue'], 0.5);
  }
  const h = this.hud || (this.hud = {});
  h.hp = st.p.hp; h.maxHp = st.p.maxHp; h.score = b ? undefined : (G.run ? G.run.score : 0) + st.score; h.combo = st.combo; h.time = this.time;
  h.clues = st.clues; h.cluesTotal = lv.cluesTotal; h.facts = lv.factsSeen; h.factsTotal = lv.factsTotal; h.clueIcon = lv.clueArt || 'clue';
  if (b) { const q = h.boss || (h.boss = {}); q.name = this.bossDef.bar || 'BOSS'; q.hp = b.hp; q.maxHp = b.maxHp; q.open = b.state === 'dizzy'; }
  if (!b || b.state !== 'down' || st.boss.t < 0.5) { drawHud(g, h); this.ruleDraw('hud', g, this.camX, t); }
  if (st.p.frenzy > 0) { const w = Math.round((st.p.frenzy / 7) * 86); R(g, 7, 43, 90, 6, '#05040b'); R(g, 9, 45, 86, 2, '#3a1420'); R(g, 9, 45, w, 2, st.p.frenzy < 1.4 && ((t * 10) | 0) % 2 ? '#ffffff' : RED); }
  if (this.cap) { if (this.cap.top === undefined) this.cap.top = this.floorDanger(); this.cap.draw(g, this.thin); }
  if (!G.paused && st.p.dead <= 0) this.drawTeach(g);
  if (this.msg) {
    const q = this.msg, k = q.t < 0.1 ? Math.min(1.5 - q.t * 5, 452 / txtW(q.s, 'head')) : 1, a = Math.min(1, (q.l - q.t) * 6), y = this.cap && this.cap.top ? 108 : 84;
    g.globalAlpha = Math.max(0, a); hudZoom(g, W / 2, y + 10, k, (cx, cy) => txt(g, q.s, cx, cy - 10, 'head', q.t < 0.07 ? '#ffffff' : q.c, { align: 'c', outline: '#0a0814' })); if (q.sub && q.t > 0.1) txt(g, q.sub, W / 2, y + 24, 'ui', PAPER, { align: 'c', outline: '#0a0814' }); g.globalAlpha = 1;
  }
  if (st.done && !this.isBoss && this.endT > this.cardAt()) { if (Pops.list.length) Pops.clear(); }          // nothing may stick out behind the card
  if (st.done && !this.isBoss && this.endT > this.cardAt()) drawClear(g, this.endT - this.cardAt(), this.rows || (this.rows = [['CLUES', st.clues + '/' + lv.cluesTotal], ['FACTS', lv.factsSeen + '/' + lv.factsTotal], ['TIME', fmtTime(this.time)], ['WIPEOUTS', String(st.deaths)]]),
    lv.cluesTotal - st.clues ? (lv.cluesTotal - st.clues === 1 ? 'ONE LEFT BEHIND.' : (lv.cluesTotal - st.clues) + ' LEFT BEHIND.') : 'NOT ONE LEFT.');
  if (G.paused) drawPauseMenu(g);
  if (this.card) this.card.draw(g);
};

LEVEL_MODES.platform = (i) => ['play', new PlayScene(i)];
LEVEL_MODES.boss = (i) => ['play', new PlayScene(i)];
// Enemy, boss and prop sheets a level needs on top of its theme.
function enemySheets(def) {
  const out = [], sk = def.skins || {};
  Object.keys(def.slots || {}).forEach((k) => { const n = 'en_' + (sk[def.slots[k]] || def.slots[k]); if (out.indexOf(n) < 0) out.push(n); });
  return out;
}
LEVEL_ASSETS.platform = (def) => enemySheets(def).concat(['pick_ice', def.exitArt === 'rover' ? 'rover' : '', def.exitArt === 'hatch' ? 'exit_hatch' : '']).filter(Boolean);
LEVEL_ASSETS.boss = (def) => { const L = bossLook(def), own = L.assets ? L.assets.map((n) => (def.reveal && /^reveal_/.test(n) ? bossRevealSheet(def) : n)) : [bossSheet(def), bossRevealSheet(def)]; return own.concat(def.summon ? ['en_' + ((def.skins || {})[def.summon] || def.summon)] : []); };
