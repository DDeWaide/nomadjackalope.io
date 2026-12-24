// ---------------------------------------------------------------------------
// The ride down: its picture, sound and shaking. The ride itself is a pure
// simulation in 08c_descent_sim.js, the rooms are in 04_theme_shaft.js. His
// feet, blows, captions and counters are those of the play scene.
// ---------------------------------------------------------------------------
const DESC_OUT = 4.4;                                              // seconds at the bottom before the file card comes in
const DESC_POOL = [];                                              // sparks of the guide shoes, drawn here because they fly upward with the wind

// The first of these sounds that exists in this build.
function descSfx(names, o) { for (let i = 0; i < names.length; i++) if (SFX.clips && SFX.clips[names[i]]) return sfx(names[i], o); return null; }
function mixHex(a, b, k) {
  const p = hexRgb(a), q = hexRgb(b);
  let s = '#';
  for (let i = 0; i < 3; i++) s += ('0' + Math.round(lerp(p[i], q[i], clamp(k, 0, 1))).toString(16)).slice(-2);
  return s;
}

// The heavy lids of the eye in the last room, by the clock of the ride: shut, open on him, half shut again; shut with the power
// cut, wide open in the dark, bored once more, narrow whenever it sends something, wide when the cable goes.
const DESC_LID = [[77.9, 0], [78.6, 0.95], [78.95, 0.95], [79.3, 0.5], [79.45, 0], [80.3, 0], [81, 1], [81.7, 1], [82.2, 0.5], [82.6, 0.3], [83.4, 0.5], [84.4, 0.3], [85.2, 0.5], [85.95, 0.5], [86.2, 1]];
function descLid(T) {
  if (T <= DESC_LID[0][0]) return 0;
  for (let i = 1; i < DESC_LID.length; i++) if (T < DESC_LID[i][0]) {
    const a = DESC_LID[i - 1], b = DESC_LID[i], v = lerp(a[1], b[1], ease((T - a[0]) / (b[0] - a[0])));
    return a[1] === b[1] && T > 81 && mod(T, 1.9) < 0.09 ? 0 : v;
  }
  return 1;
}
function DescentScene(i) { this.i = i; }
DescentScene.prototype = Object.create(PlayScene.prototype);
DescentScene.prototype.enter = function () {
  const d = this.def = levelDef(this.i), c = d.descent || {};
  this.isBoss = false; this.bossDef = null; this.look = null;
  this.lv = descLevel().deck;
  this.st = newDescentState(d, G.hero, 1 + (G.run ? G.run.deaths : 0));
  this.facts = d.facts || [];
  this.lv.factsTotal = this.facts.length; this.lv.factsSeen = 0;
  this.signs = {}; (c.floors || []).forEach((f) => { this.signs[f.room] = f; });
  this.words = c.thoughts || []; this.said = {};
  this.V = null; this.A = newHeroView(); this.B = newBossView();
  this.need = levelAssets(this.i); Assets.need(this.need);
  this.acc = 0; this.time = 0; this.endT = 0; this.wait = 0; this.card = null; this.cap = null; this.next = null; this.msg = null;
  this.camX = 0; this.off = 0; this.vy = 0; this.slow = 0; this.slowK = 1; this.held = { j: false, t: false }; this.corpses = []; this.fly = []; this.jingled = false; this.tickT = 0.6; this.used = 0;
  this.hintT = 0; this.warped = false; this.stamped = false; this.revealed = 0; this.due = 0; this.hud = { right: '' };
  Object.defineProperty(this.hud, 'time', { get() { return undefined; }, set() {} });        // no clock down here: the depth counts instead, and the signs need the room
  this.depth = 0; this.v = 0; this.back = null; this.tilt = 0; this.tiltV = 0; this.jolt = 0; this.dark = 0; this.act = -1; this.rateT = 0; this.cutT = 9; this.snapT = -1; this.shut = 0;
  this.eye = { hx: 240, hy: 200, ring: 0, strike: 9, wake: 0, lid: 0, gx: 0, gy: 5 };
  DESC_POOL.length = 0;
  playSong(d.music);
  if (typeof ambience === 'function') ambience(d.amb || null);
};
DescentScene.prototype.build = function () {
  this.V = { T: THEMES.shaft, name: 'shaft', strips: [], lights: [], haz: [], van: [], props: [], arena: null };
  this.surface = 'metal';
  this.mood();
};
DescentScene.prototype.actNow = function () { const T = this.st.d.T; return this.st.done ? 4 : T >= DESC_CUT ? 3 : (T >= 59.6 ? 2 : (T >= 31.4 ? 1 : 0)); };
// The deeper, the sicker: colour drains, the tape slows down.
DescentScene.prototype.mood = function () {
  const a = this.actNow();
  Post.set([{ bloom: 0.6 }, { bloom: 0.62, tint: [0.97, 1, 1.02], vignette: 0.46 }, { bloom: 0.66, sat: 0.92, tint: [0.95, 1.01, 0.99], vignette: 0.52, grain: 0.03 }, { bloom: 0.64, sat: 1.05, tint: [1.08, 0.93, 0.93], vignette: 0.56, grain: 0.04, warp: 0.25 },
    { bloom: 0.55, sat: 0.96, tint: [1.01, 0.98, 0.98], vignette: 0.5, grain: 0.03 }][a]);
  this.act = a;
};
DescentScene.prototype.checkFacts = function () {};                 // here they lie in folders that ride past

// ---- one frame -----------------------------------------------------------------------------
DescentScene.prototype.update = function (dt) {
  const st = this.st;
  if (!this.V) { if (Assets.ready(this.need)) this.build(); return; }
  if (this.card) { if (!this.card.update(dt)) { this.card = null; hudKick('fact'); } return; }
  if (G.press.start && !st.done) { G.paused = !G.paused; sfx(G.paused ? 'back' : 'select'); if (Sound.lowpass) Sound.lowpass(G.paused); }
  if (G.paused) return;
  this.held.j = this.held.j || G.inp.j; this.held.t = this.held.t || G.inp.t;
  if (G.stop > 0) { G.stop = Math.max(0, G.stop - dt); return; }
  if (this.slow > 0) { this.slow -= dt; dt *= this.slowK; }
  const inp = this.inp || (this.inp = { l: false, r: false, j: false, t: false });
  this.acc = Math.min(this.acc + dt, 0.1);
  while (this.acc >= PHYS.dt - 1e-9) {
    this.acc -= PHYS.dt;
    inp.l = G.inp.l; inp.r = G.inp.r; inp.j = G.inp.j || this.held.j; inp.t = G.inp.t || this.held.t;
    this.held.j = this.held.t = false;
    this.lastX = st.p.x;
    stepDescent(this.def, st, inp);
    for (let i = 0; i < st.ev.length; i++) this.onEvent(st.ev[i]);
    st.ev.length = 0;
    if (!st.done) this.time += PHYS.dt;
    if (G.stop > 0 || this.card) break;
  }
  if (inp.l || inp.r) this.used |= 1;
  const r = Sound.speed;                                           // the play scene would set the tape back to full speed every frame
  Sound.speed = 1; this.stepLook(dt); Sound.speed = r;
  this.stepRide(dt);
  if (st.done) this.stepEnd(dt);
};
DescentScene.prototype.stepRide = function (dt) {
  const st = this.st, d = st.d, p = st.p, E = this.eye, was = this.depth;
  let to = descDepth(d.T);
  if (this.back) {                                                 // after a wipe-out the whole shaft runs backwards for a moment
    this.back.t += dt;
    const k = this.back.t / 0.6;
    if (k >= 1) this.back = null; else to = lerp(this.back.from, to, ease(k));
  }
  this.depth = to; this.v = dt > 0 ? (to - was) / dt : 0;
  E.hx = p.x * S; E.hy = p.y * S - 30; E.ring = Math.max(0, E.ring - dt); E.strike += dt; E.wake = d.T >= DESC_CUT ? 1 : 0; E.lid = descLid(d.T);
  { const ex = E.hx - SHAFT_EYE_AT[0], ey = E.hy - this.eyeY(), l = Math.max(30, Math.hypot(ex, ey)), k = Math.min(1, dt * 6); E.gx += (ex / l * 10 - E.gx) * k; E.gy += (ey / l * 7 - E.gy) * k; }          // it looks at him, unhurried
  this.cutT += dt;
  if (this.snapT >= 0) this.snapT += dt;
  if (this.actNow() !== this.act) this.mood();
  this.dark += ((d.T >= DESC_CUT && !st.done ? 1 : (st.done ? 0.62 : 0)) - this.dark) * Math.min(1, dt * (d.T >= DESC_CUT ? 14 : 3));
  // the deck hangs on chains: every jolt swings it a little
  const lean = d.T >= DESC_SNAP && !st.done ? -0.05 : 0;
  this.tiltV += ((lean - this.tilt) * 90 - this.tiltV * 7) * dt; this.tilt += this.tiltV * dt;
  if (Math.abs(this.tilt) < 0.0012 && Math.abs(this.tiltV) < 0.01 && !lean) { this.tilt = 0; }
  this.jolt = Math.max(0, this.jolt - dt * 2.2);
  const v = Math.abs(this.v), falling = d.T >= DESC_SNAP && !st.done;
  if (v > 8 && !st.done) sfx('lift_run', { rate: clamp(0.62 + v / 420, 0.62, 1.7), vol: clamp(0.35 + v / 300, 0.35, 1.2), hold: 0.25 });
  if (this.dark > 0.5 && !st.done && this.cutT > 1.1) { this.alarmT = (this.alarmT || 0) - dt; if (this.alarmT <= 0) { this.alarmT = 1.5; sfx('alarm', { vol: 0.55 }); } }
  if (falling && !REDUCED) { kick(5 + (d.T - DESC_SNAP) * 5, 0.2); }
  // sparks where the shoes bite the rails: fast, braking, or falling
  if (!REDUCED && (v > 170 || this.jolt > 0.25 || falling)) {
    const n = falling ? 5 : (v > 170 ? 1 : 2);
    for (let i = 0; i < n; i++) { const L = (DESC_POOL.length + i) % 2, h = hash01(Math.floor(G.t * 997) + i * 7); if (h < (falling ? 0.9 : 0.5)) DESC_POOL.push({ x: L ? 456 : 24, y: 286 + h * 26, vx: (L ? -1 : 1) * (20 + h * 110), vy: -90 - v * (0.4 + h * 0.6), t: 0, l: 0.25 + h * 0.35 }); }
    if (DESC_POOL.length > 90) DESC_POOL.splice(0, DESC_POOL.length - 90);
  }
  let k = 0;
  for (let i = 0; i < DESC_POOL.length; i++) { const s = DESC_POOL[i]; s.t += dt; if (s.t >= s.l) continue; s.vy += 260 * dt; s.x += s.vx * dt; s.y += s.vy * dt; DESC_POOL[k++] = s; }
  DESC_POOL.length = k;
  // the music rots on the way down
  this.rateT -= dt;
  if (this.rateT <= 0) {
    this.rateT = 0.12;
    const base = falling ? 0.5 : [1, 0.95, 0.87, 0.74, 1][this.act], wob = REDUCED ? 0 : Math.sin(G.t * 2.1) * 0.006 * this.act + Math.sin(G.t * 5.3) * 0.004 * this.act;
    if (!st.done) Sound.rate = Math.round((base + wob) * 500) / 500;
  }
  if (this.cutT < 9 && this.cutT > 1.3 && this.muff) { this.muff = false; if (Sound.lowpass) Sound.lowpass(false); }
  if (st.done && this.endT > -DESC_OUT + 1.5 && !this.opened) { this.opened = true; descSfx(['door_roll', 'door_big'], { vol: 0.9 }); kick(3, 0.5); }
  if (this.opened) this.shut = Math.min(1, this.shut + dt / 1.9);
};
DescentScene.prototype.eyeY = function () { return SHAFT_BY.servers.q - this.depth + SHAFT_TOP + SHAFT_EYE_AT[1]; };       // the eye of the last room, on screen
DescentScene.prototype.swing = function (a) { if (!REDUCED) this.tiltV += a; };

// ---- what the script does to the senses ----------------------------------------------------------
DescentScene.prototype.onEvent = function (e) {
  const st = this.st, d = st.d, k = e[0], x = e[1] * S, y = e[2] * S, q = e[3], pan = clamp((x - 240) / 300, -0.7, 0.7);
  switch (k) {
    case 'floor': {
      const id = q, now = id !== 'servers';                        // the last room keeps its thought until the light is gone
      if (now) this.think(id);
      if (id !== 'lobby') descSfx(['ding'], { vol: 0.35, rate: 1 - 0.03 * SHAFT_BY[id].n });
    } break;
    case 'ding': descSfx(['ding', 'rate'], { vol: 0.8 }); break;
    case 'go': descSfx(['lift_go', 'lift_start'], { vol: 0.9 }); kick(3, 0.3); this.jolt = 0.7; this.swing(0.5); break;
    case 'stop': sfx('lift_stop'); kick(5, 0.4); this.jolt = 1; this.swing(-0.8); fx('dust', 60, 254, { n: 6 }); fx('dust', 420, 254, { n: 6 }); break;
    case 'orb': descSfx(['summon'], { vol: 0.35, rate: 1.4, pan: pan }); fx('ring', x, y, { r: 26, col: '#ff8b96' }); break;
    case 'drone': descSfx(['servo'], { pan: pan }); break;
    case 'warn': descSfx(q === 'ball' ? ['roll', 'quake'] : ['laser_on', 'vent_warn'], { vol: q === 'ball' ? 0.3 : 0.6, rate: q === 'ball' ? 1.7 : 1.2, pan: pan }); break;
    case 'roll': descSfx(['roll', 'bossjump'], { vol: 0.7, rate: 0.7, pan: pan }); kick(1.5, 0.2); break;
    case 'gutter': if (q > 0) { this.eye.strike = 0; descSfx(['strike', 'crumble'], { vol: 0.8, pan: 0.5 }); Pops.pop(400, 150, 'STRIKE', PINK, 1); } break;
    case 'bounce': sfx('stomp', { pan: pan }); squash(this.A, 0.78, 1.26, 0.2); fx('ring', x, y, { r: 20 }); kick(2, 0.1); break;
    case 'line': descSfx(['laser_hit', 'laser'], { vol: 0.9 }); kick(1.5, 0.1); break;
    case 'post': sfx('laser', { rate: 0.8, pan: pan }); break;
    case 'tin': descSfx(['tin', 'mug'], { rate: 0.9 + hash01(Math.round(x)) * 0.3, pan: pan }); fx('shard', x, y - 6, { n: 5, col: ['#e8803a', '#dfe8f4', '#8f9bb0'], pow: 0.8 }); kick(1.2, 0.08); break;
    case 'creak': descSfx(['metal_creak', 'lift_stop'], { rate: 0.6, vol: 0.7 }); if (d.T > DESC_CUT) { kick(4, 0.6); this.swing(0.6); fx('dust', 60, 6, { n: 12, pow: 1.4 }); } break;
    case 'whoosh': descSfx(['whoosh', 'bossjump'], { rate: 0.75, pan: pan }); kick(3, 0.25); for (let i = 0; i < 4; i++) fx('dust', x - 40 + i * 26, 250, { n: 3, dir: q, pow: 1.8 }); break;
    case 'servo': descSfx(['servo'], { rate: 0.9 }); break;
    case 'lock': descSfx(['lockA'], { vol: 1 }); break;
    case 'claw': descSfx(['slam', 'quake'], { rate: 1.2 }); kick(6, 0.26); fx('spark', x, 254, { n: 16, pow: 1.3 }); this.kickUp(x + 24, 256, 1, 6, 1.4); this.kickUp(x - 24, 256, -1, 6, 1.4); this.swing(x < 240 ? -0.7 : 0.7); break;
    case 'thump': sfx('land'); sfx('step_metal'); kick(4, 0.2); this.kickUp(x + 10, 256, 1, 6, 1.3); this.kickUp(x - 10, 256, -1, 6, 1.3); this.swing(x < 240 ? -0.35 : 0.35); break;
    case 'bells': this.eye.ring = 1.7; descSfx(['bells', 'rate'], { rate: 1.3 }); setTimeoutTick(this, 0.22, () => descSfx(['bells', 'rate'], { rate: 1.12 })); break;
    case 'file': {
      const f = this.facts[q];
      this.lv.factsSeen = Math.min(this.facts.length, this.lv.factsSeen + 1);
      fx('gold', x, y, { n: 14 }); fx('ring', x, y, { r: 40, col: GOLD });
      if (f !== undefined) this.card = uncoverFact(f);
      if (!this.card) hudKick('fact');
    } break;
    case 'cut': descSfx(['power_down', 'crt_off']); this.cutT = 0; Post.glitch(1, 0.5); flash('#000000', 1, 0.5); kick(5, 0.5); this.swing(0.9); this.jolt = 1; this.muff = true; if (Sound.lowpass) Sound.lowpass(true); this.think('servers', 0.9); break;
    case 'snap':
      descSfx(['cable_snap', 'thunder']); sfx('crumble'); this.snapT = 0; hitStop(0.16); kick(13, 0.9); flash('#ffd9a0', 0.7, 0.2); Post.glitch(0.9, 0.4); this.swing(-2.6); stopSong(true);
      fx('spark', 60, 40, { n: 26, pow: 1.7 }); fx('ring', 60, 40, { r: 80, col: '#ffd9a0' }); this.cap = this.next = null; this.shout('GOING DOWN.', RED, 1.3); break;
    case 'slam':
      descSfx(['crash', 'bossdown']); sfx('quake'); hitStop(0.26); this.slowmo(0.35, 0.5); kick(15, 1); flash('#ffffff', 0.8, 0.22); Post.glitch(0.8, 0.4); this.swing(3); this.jolt = 1; this.endT = -DESC_OUT;
      for (let i = 0; i < 9; i++) { fx('dust', 40 + i * 50, 262, { n: 5, pow: 2, col: ['#6f6a70', '#4a464c', '#8f8a92'] }); if (i % 2) fx('smoke', 40 + i * 50, 270, { n: 4, pow: 1.3 }); }
      fx('spark', 60, 300, { n: 18, pow: 1.8 }); fx('spark', 420, 300, { n: 18, pow: 1.8 });
      this.rows = [['DEPTH', shaftNum(shaftFeet(SHAFT_BOTTOM)) + ' FT'], ['CLUES', st.clues + '/' + this.lv.cluesTotal], ['FACTS', this.lv.factsSeen + '/' + this.lv.factsTotal], ['WIPEOUTS', String(st.deaths)]];
      this.A.pose = 'idle'; this.mood(); break;
    case 'respawn': PlayScene.prototype.onEvent.call(this, e); this.back = { from: this.depth, t: 0 }; descSfx(['shred', 'glitch'], { vol: 0.5 }); this.snapT = -1; this.cutT = 9;
      playSong(this.def.music);                                    // the snap may have cut it off just before
      if (this.muff) { this.muff = false; if (Sound.lowpass) Sound.lowpass(false); }
      if (this.later && this.later.length) { this.later.length = 0; if (d.T < DESC_CUT) this.said.servers = false; }          // a thought that never got its turn may come again
      break;
    default: PlayScene.prototype.onEvent.call(this, e);
  }
};
// A second ring of the bell: a small delayed call that lives in the scene, not on the clock of the browser.
function setTimeoutTick(sc, sec, fn) { (sc.later || (sc.later = [])).push({ t: sec, fn: fn }); }
DescentScene.prototype.stepLook = function (dt) {
  PlayScene.prototype.stepLook.call(this, dt);
  const L = this.later;
  if (L) for (let i = L.length - 1; i >= 0; i--) if ((L[i].t -= dt) <= 0) { const q = L.splice(i, 1)[0]; q.fn(); }
};
DescentScene.prototype.think = function (id, wait) {
  const i = this.words.findIndex((w) => w.on === id);
  if (i < 0 || this.said[id]) return;
  this.said[id] = true;
  const w = this.words[i], go = () => { if (!this.st.done) this.say(w.text, w.face, 'l' + this.i + 't' + i); };
  if (wait) setTimeoutTick(this, wait, go); else go();
};

// ---- the picture ------------------------------------------------------------------------------------
DescentScene.prototype.draw = function (g) {
  if (!this.V) { drawBuffering(g, this.need); return; }
  const st = this.st, t = G.t, sx = shakeX(), sy = shakeY(), depth = this.depth, bayY = Math.round(SHAFT_BOTTOM - depth);
  R(g, 0, 0, W, H, '#08070d');
  // 1. the ground and the rooms cut into it
  g.save(); g.translate(sx, sy);
  drawShaftStrip(g, depth, t, this.eye, this.signs);
  this.drawGantries(g, depth, t);
  if (bayY < H + 20) this.drawBay(g, bayY, t);
  g.restore();
  const rails = () => { if (bayY > 40) { g.save(); g.translate(sx, sy); drawShaftRails(g, Math.min(depth, SHAFT_BOTTOM)); g.restore(); } };
  if (this.dark > 0.02) { rails(); this.darkStrip(g, depth, t, sx, sy); } else { g.globalAlpha = 0.14; R(g, 0, 0, W, H, '#06060c'); g.globalAlpha = 1; rails(); }          // without power the steel sinks into the dark as well
  drawShaftWind(g, this.v, t);
  // 2. the lift and everybody on it, on a layer of its own that takes the light of the rooms
  worldLayer();
  const w = WORLD_G;
  w.setTransform(1, 0, 0, 1, 0, 0); w.globalCompositeOperation = 'source-over'; w.globalAlpha = 1; w.clearRect(0, 0, W, H); w.translate(sx, sy);
  this.drawDeck(w, depth, t);
  SHAPE_G.globalCompositeOperation = 'copy'; SHAPE_G.drawImage(WORLD_C, 0, 0);
  this.lightDeck(depth, t, sx, sy);
  w.setTransform(1, 0, 0, 1, 0, 0);
  w.globalCompositeOperation = 'destination-over'; R(w, 0, 0, W, H, '#000000');            // black behind, or half-clear pixels soak up the light's own colour and he turns into a grey ghost when he blinks
  Light.end(w);
  const lay = (x, y) => { g.globalCompositeOperation = 'destination-out'; g.drawImage(SHAPE_C, x, y); g.globalCompositeOperation = 'lighter'; g.drawImage(WORLD_C, x, y); g.globalCompositeOperation = 'source-over'; };       // first its outline is taken out of the picture, then it goes in
  const a = REDUCED ? 0 : Math.round(this.tilt * 800) / 800;
  if (a) { g.save(); g.translate(240, 262); g.rotate(a); lay(-240, -262); this.glowDeck(g, depth, t, -240 + sx, -262 + sy); g.restore(); }
  else { lay(0, 0); g.save(); this.glowDeck(g, depth, t, sx, sy); g.restore(); }
  // 3. sparks, dust and what passes close to the eye
  g.save(); g.translate(sx, sy);
  for (let i = 0; i < DESC_POOL.length; i++) { const s = DESC_POOL[i], c = s.t / s.l; R(g, Math.round(s.x), Math.round(s.y), 1, 2 + Math.round(Math.abs(s.vy) / 90), c < 0.35 ? '#fff6c8' : (c < 0.7 ? '#ffc04a' : '#d9622a')); if (i % 7 === 0) glow(g, s.x, s.y, 14, '#ff9a3a', 0.35); }
  FX.draw(g, 0);
  if (!st.done) drawShaftNear(g, depth, this.dark < 0.5 ? 1 : 0);
  Pops.draw(g, 0);
  g.restore();
  this.drawTop(g, t);
};
// The indicator of the lift: amber digits on a brass plate, an arrow that runs while it moves, red when the power is gone.
DescentScene.prototype.drawTop = function (g, t) {
  const f = shaftNum(shaftFeet(this.depth)) + ' FT', x = 402, y = 42, w = 72, red = this.dark > 0.5, col = red ? '#ff5a4a' : '#ffb347', mv = Math.abs(this.v) > 6, up = this.v < 0;
  R(g, x, y, w, 17, '#05050a'); R(g, x + 1, y + 1, w - 2, 15, red ? '#5a2420' : '#8a6a34'); R(g, x + 1, y + 1, w - 2, 1, red ? '#a04a40' : '#d9b26a'); R(g, x + 2, y + 2, w - 4, 13, '#0c0a0e');
  txt(g, f, x + w - 5, y + 4, 'ui', col, { align: 'r' });
  if (mv || ((t * 2) | 0) % 2) { const o = mv && !REDUCED ? Math.floor(mod(t * 9 * (up ? -1 : 1), 4)) : 1; for (let i = 0; i < 3; i++) R(g, x + 5 + i, y + 5 + o + (up ? 2 - i : i), 5 - i * 2, 1, col); }
  glow(g, x + w / 2, y + 8, 34, col, 0.16);
  PlayScene.prototype.drawTop.call(this, g, t);
};
// Steel balconies on two of the floors, with somebody waiting on them.
const DESC_GANTRY = [['pool', 332], ['staff', 108], ['staff', 372]];
DescentScene.prototype.drawGantries = function (g, depth, t) {
  const T = this.st.d.T;
  for (let i = 0; i < DESC_GANTRY.length; i++) {
    const q = DESC_GANTRY[i], y = Math.round(SHAFT_BY[q[0]].q - depth + SHAFT_TOP) + 30;
    if (y < -70 || y > H + 60) continue;
    drawPart(g, 'shaft_parts', 'gantry', q[1], y);
    for (let k = 0; k < DESC_EV.length; k++) {
      const e = DESC_EV[k];
      if (e[1] !== 'leap' || e[2] !== 'guard' || Math.abs(e[3] * S - q[1]) > 20 || T >= e[0] || T < e[0] - 4) continue;
      drawSpr(g, 'en_guard', 'walk', 0, q[1], y - 1, { flip: q[1] > 240, frame: 0 });
    }
  }
};
DescentScene.prototype.drawBay = function (g, y, t) {
  drawPart(g, 'shaft_bay', 'room', 0, y);
  const h = Assets.rect('shaft_bay', 'hole') || [157, 33, 166, 222], seam = (Assets.rect('shaft_bay', 'seam') || [241])[0], o = Math.round(ease(this.shut) * 92);
  g.save(); g.beginPath(); g.rect(h[0], y + h[1], h[2], h[3]); g.clip();
  drawPart(g, 'shaft_bay', 'leaf_l', seam - o, y + h[1]); drawPart(g, 'shaft_bay', 'leaf_r', seam + o, y + h[1]);
  if (o > 2) {                                                     // nothing in there answers the light
    for (let i = 0; i < 10; i++) { g.globalAlpha = 0.55 - i * 0.05; R(g, seam - o, y + h[1], 2 + i, h[3], '#000000'); R(g, seam + o - 2 - i, y + h[1], 2 + i, h[3], '#000000'); }
    g.globalAlpha = 1;
  }
  g.restore();
  if (this.shut > 0) for (let i = 0; i < 5; i++) { const k = mod(t * 0.09 + i / 5, 1), bw = 150 + (i % 3) * 60; fogBank(g, 240 - bw / 2 + Math.sin(t * 0.4 + i * 2) * 20, y + 196 + k * 52, bw, 34, '#8f9ab8', 0.36 * this.shut * Math.sin(k * 3.14)); }
  const p = 0.55 + 0.2 * Math.sin(t * 2.4);
  glow(g, 65, y + 31, 60, '#ff3a2a', p); glow(g, 414, y + 31, 60, '#ff3a2a', p);
};
// Power cut: the rooms sink into black, two red lamps turn, his torch cuts across.
DescentScene.prototype.lampAng = function (t) { return t * 4.4; };
DescentScene.prototype.darkStrip = function (g, depth, t, sx, sy) {
  const k = this.dark, on = clamp((this.cutT - 0.9) * 3, 0, 1), done = this.st.done, pulse = REDUCED ? 0.5 : 0.5 + 0.5 * Math.sin(this.lampAng(t));
  Light.begin(done ? mixHex('#ffffff', '#6a6474', k) : mixHex('#ffffff', mixHex('#07060c', mixHex('#1a0f18', '#5a1a20', pulse), on), k));
  if (!done) {
    if (on > 0) for (let i = 0; i < 2; i++) { const x = i ? 440 : 40, a = this.lampAng(t) + i * 3.14; Light.point(x, 70, 150, '#ff3a3a', 0.6 * on); if (!REDUCED) Light.cone(x, 70, a, 420, 0.3, '#ff4a3a', 0.9 * on); }
    Light.point(SHAFT_EYE_AT[0], this.eyeY(), 150, SHAFT_EYE_COL, 0.75 * this.eye.lid);
    lightTorch();
  } else { Light.point(65, 40, 190, '#ff6a5a', 0.7); Light.point(414, 40, 190, '#ff6a5a', 0.7); Light.point(this.st.p.x * S, 200, 150, '#ffe9c8', 0.6); }
  Light.end(g);
  if (!done) {                                                     // the machine keeps its own lights on
    const r = SHAFT_BY.servers, y = r.q - Math.round(depth) + SHAFT_TOP;
    if (y < H && y > -SHAFT_RH) { g.save(); g.translate(sx, sy); SHAFT_LIFE.servers(g, 0, y, t, this.eye); g.restore(); }
  }
};

// ---- on the lift -----------------------------------------------------------------------------------------
const DESC_CH = 19;
function descChain(g, x, y0, y1, sway, t) {                          // links from y0 down to y1
  for (let y = y1 - DESC_CH, i = 0; y > y0 - DESC_CH; y -= DESC_CH, i++) drawPart(g, 'shaft_parts', 'chain', x + Math.round(Math.sin(t * 37 + i * 0.9) * sway * Math.sin(Math.min(1, i / 6) * 1.57)), y);
}
DescentScene.prototype.drawDeck = function (g, depth, t) {
  const st = this.st, d = st.d, p = st.p, sway = REDUCED ? 0 : clamp(Math.abs(this.v) / 260, 0, 1.4) + this.jolt * 2;
  // chains; when the cable snaps the left one whips away
  descChain(g, 424, -20, 252, sway, t);
  if (this.snapT < 0) descChain(g, 56, -20, 252, sway, t);
  else { const k = this.snapT, up = 120 - k * 900; if (up > -40) { descChain(g, 56 + Math.round(Math.sin(k * 30) * 14), -60, up, 3, t); drawPart(g, 'shaft_parts', 'fray', 56 + Math.round(Math.sin(k * 30) * 14), up); } const dn = 150 + k * k * 700; if (dn < 250) descChain(g, 56, dn, 252, 4, t); }
  // things that ride past, behind the deck
  for (let i = 0; i < DESC_ITEMS.length; i++) {
    const q = DESC_ITEMS[i], y = descItemY(q, depth);
    if (descItemOut(st, i, y)) continue;
    const by = Math.round(y * S + Math.sin(t * 3.4 + q.x * 0.1) * 3), x = q.x * S;
    if (q.type === 'file') { const k = Math.sin(t * 2.2) * 0.08; drawPart(g, 'shaft_parts', 'folder', x, by, { rot: k }); } else drawPickup(g, this.lv, q.type, x, by, t + q.x * 0.012);
  }
  drawPart(g, 'shaft_lift', 'lift', 240, 256);
  if (this.dark > 0.3 && !st.done) { drawPart(g, 'shaft_parts', 'lamp', 40, 52); drawPart(g, 'shaft_parts', 'lamp', 440, 52); }
  for (let i = 0; i < d.hz.length; i++) if (d.hz[i].k === 'arm' || d.hz[i].k === 'weight') this.drawHazard(g, d.hz[i], depth, t);
  drawCorpses(g, this.corpses, 0, null);
  for (let i = 0; i < d.up.length; i++) {
    const q = d.up[i], n = 'en_' + q.type, x = Math.round(q.x * S), y = Math.round(q.y * S);
    if (q.w > 0 && q.type !== 'guard') continue;
    this.mark(g, clamp(q.x + q.vx * 0.5, 26, 214) * S, q.w > 0 ? 0.35 : 1, 40);
    drawSpr(g, n, 'walk', 0, x, y, { flip: (q.vx || p.x - q.x) < 0, frame: 1, sy: q.w > 0 ? 0.86 : 1.1, sx: q.w > 0 ? 1.12 : 0.94 });
    if (q.w > 0) txt(g, '!', x, y - 72, 'head', ((t * 16) | 0) % 2 ? '#ffffff' : RED, { align: 'c', outline: '#0a0814' });
  }
  drawEnemies(g, this.lv, st, 0, t, null);
  if (p.dead <= 0 || this.A.dy < 90) dropShade(g, this.lv, p.x, p.y, 26, 0);
  drawHero(g, st, this.A, 0, t);
  drawShots(g, st, 0, t);
  for (let i = 0; i < d.hz.length; i++) if (d.hz[i].k === 'ball' || d.hz[i].k === 'tin' || d.hz[i].k === 'line' || d.hz[i].k === 'post') this.drawHazard(g, d.hz[i], depth, t);
};
DescentScene.prototype.mark = function (g, x, k, w) {                 // a shadow on the deck says where something is about to land
  const n = Math.round(w * (0.4 + 0.6 * k));
  g.globalAlpha = 0.3 + 0.5 * k; R(g, Math.round(x - n / 2), 256, n, 3, '#000000'); R(g, Math.round(x - n / 2) + 3, 255, n - 6, 1, '#000000');
  g.globalAlpha = 1;
};
DescentScene.prototype.drawHazard = function (g, h, depth, t) {
  const blink = ((t * 14) | 0) % 2;
  if (h.k === 'ball') {
    const x = Math.round(h.x * S);
    if (h.w > 0) { const s = h.d > 0 ? 30 : 450; for (let i = 0; i < 3; i++) if (REDUCED || ((t * 9) | 0) % 3 === i) for (let r = 0; r < 9; r++) R(g, s + h.d * (i * 12 + (r < 5 ? r : 8 - r)), 236 + r, 4, 1, i ? '#ffd35a' : '#ff8a3a'); return; }
    g.drawImage(footShade(24), x - 12, 255);
    drawPart(g, 'shaft_parts', 'ball', x, 244, { rot: h.x * S / 12 });
  } else if (h.k === 'tin') {
    const x = Math.round(h.x * S), k = clamp(1 - h.w / 0.5, 0, 1);
    this.mark(g, x, k * 0.6 + clamp(h.y / 128, 0, 1) * 0.4, 26);
    if (h.w <= 0) drawPart(g, 'shaft_parts', 'tin', x, Math.round(h.y * S) - 11, { rot: h.y * 0.05 });
    else if (blink) { R(g, x - 1, 238, 3, 9, '#ff8a3a'); R(g, x - 1, 249, 3, 3, '#ff8a3a'); }
  } else if (h.k === 'line') {
    const y = h.y * S, s = h.w > 0 ? clamp((h.W - h.w) / 0.15, 0, 1) : clamp((h.on + DESC_LINE[2]) / 0.1, 0, 1), o = Math.round((1 - s) * 22);
    drawPart(g, 'shaft_parts', 'emitter', 38 - o, y); drawPart(g, 'shaft_parts', 'emitter', 442 + o, y, { flip: true });
  } else if (h.k === 'post') {
    const x = Math.round(h.x * S);
    drawPart(g, 'shaft_parts', 'emitter', x, 252, { rot: -1.5708 });
  } else if (h.k === 'weight') {
    const a = descWeight(h, this.st.d.T), L = (DESC_W.r - 54) * S, px = DESC_W.x * S, py = Math.round((DESC_W.y - descWeightUp(h, this.st.d.T)) * S), sa = Math.sin(a), ca = Math.cos(a), x = px + L * sa, y = py + L * ca;
    if (x < -90 || x > W + 90) return;
    for (let r = L - DESC_CH; r > 0; r -= DESC_CH) { const cx = px + r * sa, cy = py + r * ca; if (cy < -24) break; drawPart(g, 'shaft_parts', 'chain', cx, cy, { rot: -a }); }
    g.globalAlpha = 0.35; R(g, Math.round(px + DESC_W.r * S * sa) - 24, 256, 48, 3, '#000000'); g.globalAlpha = 1;
    drawPart(g, 'shaft_parts', 'weight', x, y, { rot: -a });
  } else if (h.k === 'arm') {
    const tip = descClawY(h) * S, x = h.x * S + (h.ph === 1 && !REDUCED ? (blink ? 1 : -1) : 0), wy = tip - 56, by = SHAFT_BY.medbay.q - depth + SHAFT_TOP + 66, bx = 240;
    const dx = x - bx, dy = wy - by, D = Math.max(20, Math.hypot(dx, dy)), l = Math.max(87, D / 2 + 3), a0 = Math.atan2(dy, dx), b = Math.acos(clamp(D / 2 / l, -1, 1)) * (dx < 0 ? 1 : -1), e0 = a0 + b, ex = bx + Math.cos(e0) * l, ey = by + Math.sin(e0) * l;
    this.mark(g, x, h.ph === 0 ? 0.3 : 0.9, 52);
    drawPart(g, 'shaft_parts', 'arm_b', ex, ey, { rot: Math.atan2(wy - ey, x - ex), sx: l / 87 });
    drawPart(g, 'shaft_parts', 'arm_a', bx, by, { rot: e0, sx: l / 87 });
    drawPart(g, 'shaft_parts', 'claw', x, wy, { sx: h.ph === 3 ? 0.9 : 1, flash: h.ph === 1 && blink && h.t > 0.2 });
  }
};
DescentScene.prototype.lightDeck = function (depth, t, sx, sy) {
  const st = this.st, d = st.d, p = st.p, x = p.x * S, y = p.y * S - 28, on = clamp((this.cutT - 0.9) * 3, 0, 1);
  let near = 0, amb = '#7a7fa2';
  for (let i = 0; i < SHAFT_ROOMS.length; i++) { const r = SHAFT_ROOMS[i], k = clamp(1.25 - Math.abs(depth - r.q) / 170, 0, 1); if (k > near) { near = k; amb = mixHex('#7a7fa2', r.amb, k); } }
  if (this.dark > 0.02) amb = mixHex(amb, st.done ? '#7a6a78' : mixHex('#0d0b14', '#3c2430', on), this.dark);
  Light.begin(amb);
  Light.g.save(); Light.g.translate(Math.round(sx / 2), Math.round(sy / 2));
  if (this.dark < 0.7) for (let i = 0; i < SHAFT_ROOMS.length; i++) {        // each room throws its light across the deck as it goes by
    const r = SHAFT_ROOMS[i], ry = r.q - depth + SHAFT_TOP;
    if (ry > H + 60 || ry < -SHAFT_RH - 60) continue;
    for (let k = 0; k < r.lights.length; k++) { const l = r.lights[k]; Light.point(l[0], ry + l[1], l[2] * 1.3, l[3], l[4] * 0.62 * shaftFlick(t, i * 7 + k, l[5]) * (1 - this.dark)); }
  }
  // the lift's own lamps
  const ba = REDUCED ? 0.6 : 0.5 + 0.5 * Math.sin(t * 5);
  if (this.dark < 0.5) { Light.point(23, 208, 90, '#ffa53a', 0.3 + 0.5 * ba); if (!REDUCED) Light.cone(23, 208, t * 2.5 % 6.2832, 300, 0.2, '#ffb860', 0.7); Light.point(240, 288, 70, '#ffe2a8', 0.7); }
  else if (!st.done && on > 0) for (let i = 0; i < 2; i++) { const lx = i ? 440 : 40; Light.point(lx, 66, 120, '#ff4a4a', 0.7 * on); if (!REDUCED) Light.cone(lx, 70, this.lampAng(t) + i * 3.14, 420, 0.3, '#ff5a4a', 0.95 * on); }
  if (this.dark > 0.5 && !st.done) Light.point(SHAFT_EYE_AT[0], this.eyeY(), 210, SHAFT_EYE_COL, 0.45 * this.eye.lid);          // the eye's cold light on the deck and on him
  if (st.done) { Light.point(65, 40, 190, '#ff7a6a', 0.6); Light.point(414, 40, 190, '#ff7a6a', 0.6); }
  // him, always readable
  if (this.dark > 0.4 && !st.done) { if (p.dead <= 0) { Light.point(x, y, 130, '#ffe9c8', 0.85 * TORCH.on); Light.point(x, y + 4, 70, '#fff2dc', 0.7 * TORCH.on); } lightTorch(); }
  else { Light.point(x, y, 110, '#ffe6c4', 0.42); Light.point(x, y, 54, '#ffffff', 0.32); }
  for (let i = 0; i < DESC_ITEMS.length; i++) { const q = DESC_ITEMS[i], iy = descItemY(q, depth); if (!descItemOut(st, i, iy)) Light.point(q.x * S, iy * S, 46, q.type === 'file' ? '#ffd98a' : PICK_GLOW[q.type], 0.65); }
  for (let i = 0; i < d.hz.length; i++) {
    const h = d.hz[i];
    if (h.k === 'line' && h.w <= 0) for (let q = 0; q < 6; q++) Light.point(40 + q * 80, h.y * S, 80, '#ff3a3a', 0.8);
    else if (h.k === 'post' && h.w <= 0) Light.point(h.x * S, 240, 80, '#ff3a3a', 0.9);
    else if (h.k === 'arm') Light.point(h.x * S, descClawY(h) * S - 20, 80, h.ph === 0 ? '#7ff0ff' : '#ff5a5a', 0.6);
    else if (h.k === 'weight') { const a = descWeight(h, d.T); Light.point(DESC_W.x * S + DESC_W.r * S * Math.sin(a), (DESC_W.y - descWeightUp(h, d.T)) * S + (DESC_W.r - 24) * S * Math.cos(a), 110, '#d8dcf0', 0.6); }
  }
  for (let i = 0; i < st.ents.length; i++) { const e = st.ents[i]; if (e.kind === 'germ') Light.point(e.x * S, e.y * S - 10, 60, '#ff7a88', 0.55); else if (e.kind === 'drone') Light.point(e.x * S, e.y * S, 54, '#ffd0c0', 0.45); }
  for (let i = 0; i < st.shots.length; i++) { const s = st.shots[i]; if (s.type === 'paper') Light.point(s.x * S, s.y * S - 8, 44, '#fff2dc', 0.5); }
  Light.g.restore();
};
// Everything that shines by itself. ox, oy: where the deck's own pixel 0,0 is now.
DescentScene.prototype.glowDeck = function (g, depth, t, ox, oy) {
  const st = this.st, d = st.d, on = clamp((this.cutT - 0.9) * 3, 0, 1), ba = REDUCED ? 0.6 : 0.5 + 0.5 * Math.sin(t * 5);
  g.translate(ox, oy);
  // glow() skips what is off the canvas by its own coordinates, so with a tilted deck it still works: ox, oy only shift by a few px
  const gl = (x, y, r, c, p) => { const op = g.globalCompositeOperation, ga = g.globalAlpha; g.globalCompositeOperation = 'lighter'; g.globalAlpha = Math.min(1, p); g.drawImage(lightSprite(lightBucket(r / 2), c), Math.round(x - r), Math.round(y - r), r * 2, r * 2); g.globalCompositeOperation = op; g.globalAlpha = ga; };
  if (this.dark < 0.5) { gl(23, 208, 34, '#ffa53a', 0.25 + 0.6 * ba); gl(240, 288, 30, '#ffe2a8', 0.6); gl(455, 233, 8, '#5fff7a', 0.6); }
  else if (!st.done && on > 0) for (let i = 0; i < 2; i++) { const k = REDUCED ? 0.7 : 0.55 + 0.45 * Math.sin(this.lampAng(t) + i * 3.14); gl(i ? 440 : 40, 66, 34, '#ff3a3a', on * k * 0.62); }          // the cage of the lamp stays visible
  for (let i = 0; i < DESC_ITEMS.length; i++) {
    const q = DESC_ITEMS[i], y = descItemY(q, depth);
    if (descItemOut(st, i, y)) continue;
    const py = y * S + Math.sin(t * 3.4 + q.x * 0.1) * 3;
    gl(q.x * S, py, q.type === 'file' ? 34 : (q.type === 'clue' ? 17 : 24), q.type === 'file' ? '#ffd35a' : PICK_GLOW[q.type], q.type === 'file' ? 0.4 + 0.14 * Math.sin(t * 5) : 0.32);
    if (q.type === 'file') { const a = mod(t * 1.1, 1.4); if (a < 0.2) { const r = a < 0.1 ? 3 : 6; R(g, q.x * S + 10 - r, Math.round(py) - 8, r * 2 + 1, 1, '#ffffff'); R(g, q.x * S + 10, Math.round(py) - 8 - r, 1, r * 2 + 1, '#ffffff'); } }
  }
  for (let i = 0; i < d.hz.length; i++) {
    const h = d.hz[i];
    if (h.k === 'line') {
      const y = h.y * S;
      if (h.w > 0) { if (h.w < h.W - 0.16) { g.globalAlpha = REDUCED ? 0.8 : (((t * 20) | 0) % 2 ? 1 : 0.55); for (let x = 50; x < 430; x += 10) R(g, x, y - 1, 6, 2, '#ffb347'); g.globalAlpha = 1; } gl(50, y, 12, '#ff9a3a', 0.7); gl(430, y, 12, '#ff9a3a', 0.7); }          // amber warns, red burns
      else {
        const k = h.on > 0 ? 1 : 1 + h.on / DESC_LINE[2], n = h.on > 0 ? 3 : Math.round(k * 2);          // thinner while it fades
        for (let x = 60; x < 440; x += 40) gl(x, y, 26, '#ff2a3a', 0.42 * k);
        R(g, 48, y - n, 384, n * 2 + 1, h.on > 0 ? '#ff2a3a' : '#a01a2a'); if (h.on > 0) { R(g, 48, y - 2, 384, 5, '#ff8b7a'); R(g, 48, y - 1, 384, 3, '#fff4e8'); }
        gl(50, y, 22, '#ff8b7a', 0.9 * k); gl(430, y, 22, '#ff8b7a', 0.9 * k);
      }
    } else if (h.k === 'post') {
      const x = Math.round(h.x * S);
      if (h.w > 0) { g.globalAlpha = ((t * 20) | 0) % 2 ? 0.8 : 0.3; for (let y = 214; y < 242; y += 5) R(g, x, y, 1, 3, '#ffb347'); g.globalAlpha = 1; gl(x, 242, 12, '#ff9a3a', 0.7); }
      else { const j = REDUCED ? 0 : ((t * 40) | 0) % 2; gl(x, 230, 30, '#ff2a3a', 0.6); R(g, x - 3, 213 - j, 7, 30 + j, '#ff2a3a'); R(g, x - 2, 214, 5, 28, '#ff8b7a'); R(g, x - 1, 215, 3, 27, '#fff4e8'); R(g, x - 5, 212 - j, 11, 2, '#ffb3a8'); }
    } else if (h.k === 'weight' && !h.out) {                         // the deck says where not to stand while it comes through
      const ph = descSwing(h, d.T), left = mod(1.5708 - ph, 3.1416) / DESC_W.w, k = clamp(1 - (left - 0.12) / 0.95, 0, 1);
      if (k > 0) {
        g.globalAlpha = REDUCED ? 0.8 * k : (((t * (6 + k * 8)) | 0) % 2 ? 0.95 : 0.4) * Math.min(1, k * 2);
        for (let x = 176; x < 300; x += 12) R(g, x, 255, 7, 2, '#ff8a4a');
        R(g, 173, 246, 2, 11, '#ff8a4a'); R(g, 305, 246, 2, 11, '#ff8a4a');
        for (let i = 0; i < 5; i++) { R(g, 164 - i, 247 + i, 2, 1, '#ffd35a'); R(g, 164 - i, 255 - i, 2, 1, '#ffd35a'); R(g, 314 + i, 247 + i, 2, 1, '#ffd35a'); R(g, 314 + i, 255 - i, 2, 1, '#ffd35a'); }
        g.globalAlpha = 1; gl(240, 254, 60, '#ff6a3a', 0.22 * k);
      }
    } else if (h.k === 'arm' && h.ph < 2) {                          // the light it aims with
      const x = h.x * S, y = descClawY(h) * S - 26, c = h.ph ? '#ff4a4a' : '#6fe8ff';
      g.globalCompositeOperation = 'lighter'; g.fillStyle = c;
      for (let k = 0; k < 3; k++) { g.globalAlpha = 0.07; g.beginPath(); g.moveTo(x - 3, y); g.lineTo(x + 3, y); g.lineTo(x + 28 - k * 6, 256); g.lineTo(x - 28 + k * 6, 256); g.closePath(); g.fill(); }
      g.globalCompositeOperation = 'source-over'; g.globalAlpha = h.ph ? (((t * 18) | 0) % 2 ? 1 : 0.4) : 0.8;
      R(g, Math.round(x) - 26, 254, 14, 2, c); R(g, Math.round(x) + 13, 254, 14, 2, c); R(g, Math.round(x) - 26, 246, 2, 10, c); R(g, Math.round(x) + 25, 246, 2, 10, c); g.globalAlpha = 1;
    }
  }
  if (this.dark > 0.4 && !st.done) { drawTorchAir(g, 0, t); drawEyes(g, st, 0, t, null); }
};

DescentScene.prototype.finish = PlayScene.prototype.finish;
PAUSE_KEYS.descent = PAUSE_KEYS.play;
LEVEL_MODES.descent = (i) => ['descent', new DescentScene(i)];
LEVEL_ASSETS.descent = () => ['en_orb', 'en_drone', 'en_guard', 'en_robodog', 'en_can'];
