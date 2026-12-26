// ---------------------------------------------------------------------------
// Game core: shared state, input, scene switching, camera shake, typewriter.
// ---------------------------------------------------------------------------
const G = {
  canvas: null, buf: null, ctx: null, t: 0, scene: null, sceneName: '',
  held: { l: false, r: false, j: false, t: false, start: false },
  prev: { l: false, r: false, j: false, t: false, start: false },
  queued: { l: false, r: false, j: false, t: false, start: false },
  inp: { l: false, r: false, j: false, t: false, start: false },
  press: { l: false, r: false, a: false, b: false, start: false },
  tap: null,                        // {x, y} in screen pixels (480x320) for one frame
  hero: null, run: null, paused: false,
  shake: { a: 0, t: 0, d: 1 }, stop: 0, flash: { c: '#ffffff', a: 0, t: 0, d: 1 }, fade: 0, fadeD: 0.22,
};

function newRun() {
  return { stage: 0, clues: 0, cluesTotal: 0, deaths: 0, kos: 0, time: 0, hits: 0, score: 0, found: {} };
}
function setScene(name, scene) {
  if (G.scene && G.scene.leave) G.scene.leave();
  G.scene = scene; G.sceneName = name; G.paused = false;
  FX.clear(); G.shake.t = 0; G.stop = 0; G.flash.t = 0;
  G.fade = REDUCED ? 0.12 : 0.22; G.fadeD = G.fade;
  Post.set(); Post.glitch(0.55, 0.22);
  if (scene.enter) scene.enter();
  if (window.njStat) {                                  // site stats (stats.js); off for test bots
    const ep = 'doomscroller/ep' + pad3(EPISODE.number), lab = 'Doomscroller #' + pad3(EPISODE.number) + ': ';
    if (name === 'stageintro') njStat(ep + '/stage-' + (scene.i + 1), lab + 'reached stage ' + (scene.i + 1));
    else if (name === 'ending') njStat(ep + (EPISODE.boss ? '/boss-beaten' : '/levels-done'), lab + (EPISODE.boss ? 'beat the boss' : 'cleared every level'));
    else if (name === 'results') njStat(ep + '/finished', lab + 'finished');
  }
}
// A key that goes down and up between two frames still counts for one frame.
function pollInput() {
  const h = G.held, q = G.queued, i = G.inp, p = G.prev, pr = G.press;
  i.l = h.l || q.l; i.r = h.r || q.r; i.j = h.j || q.j; i.t = h.t || q.t; i.start = h.start || q.start;
  q.l = q.r = q.j = q.t = q.start = false;
  pr.l = i.l && !p.l; pr.r = i.r && !p.r;
  pr.a = (i.j && !p.j) || (i.start && !p.start) || !!G.tap;
  pr.b = i.t && !p.t; pr.start = i.start && !p.start;
  p.l = i.l; p.r = i.r; p.j = i.j; p.t = i.t; p.start = i.start;
}
function keyDown(k) { G.held[k] = true; G.queued[k] = true; }
function keyUp(k) { G.held[k] = false; }

// ---- impact ------------------------------------------------------------------
function kick(px, sec) { if (REDUCED) return; const s = G.shake; if (px >= s.a * (s.t / s.d || 0)) { s.a = px; s.t = s.d = sec || 0.25; } }
function shakeX() { const s = G.shake; return s.t > 0 ? Math.round(Math.sin(G.t * 83) * s.a * (s.t / s.d)) : 0; }
function shakeY() { const s = G.shake; return s.t > 0 ? Math.round(Math.sin(G.t * 71 + 2) * s.a * 0.7 * (s.t / s.d)) : 0; }
function hitStop(sec) { if (!REDUCED) G.stop = Math.max(G.stop, sec); }        // freezes the simulation for a beat
function flash(col, a, sec) { const f = G.flash; f.c = col || '#ffffff'; f.a = REDUCED ? Math.min(0.25, a || 0.5) : (a || 0.5); f.t = f.d = sec || 0.15; }

// ---- typewriter: reveals wrapped lines a letter at a time ----------------------
function Typer(text, font, maxW, cps, snd) {
  this.font = font; this.lines = wrapTxt(text, font, maxW); this.total = this.lines.join('').length;
  this.n = 0; this.cps = cps || 46; this.snd = snd || 'type'; this.acc = 0;
}
Typer.prototype.update = function (dt) {                 // false once everything is out
  if (this.n >= this.total) return false;
  this.acc += dt * this.cps;
  const add = this.acc | 0;
  if (add > 0) {
    this.acc -= add;
    const was = this.n;
    this.n = Math.min(this.total, this.n + add);
    if (((was / 2) | 0) !== ((this.n / 2) | 0)) sfx(this.snd);
  }
  return true;
};
Typer.prototype.finish = function () { this.n = this.total; };
Typer.prototype.done = function () { return this.n >= this.total; };
Typer.prototype.draw = function (g, x, y, col, o) { return para(g, this.lines, x, y, 0, this.font, col, Object.assign({ n: this.n }, o)); };
Typer.prototype.height = function () { return this.lines.length * fontLh(this.font); };

// ---- shared bits of every level ----------------------------------------------
// Which level is a boss room, which scene plays a level, and what comes next.
function levelCount() { return EPISODE.stages.length + (EPISODE.boss ? 1 : 0); }
function isBossLevel(i) { return !!EPISODE.boss && i >= EPISODE.stages.length; }
function levelDef(i) { return isBossLevel(i) ? EPISODE.boss : EPISODE.stages[i]; }
function levelMode(i) { const d = levelDef(i); return isBossLevel(i) ? (d.mode || 'boss') : ((d && d.mode) || 'platform'); }
function makeLevelScene(i) { return LEVEL_MODES[levelMode(i)](i); }
function nextLevel(i) {
  if (i + 1 < levelCount()) setScene('stageintro', new StageIntroScene(i + 1));
  else setScene('ending', new EndingScene());
}
// Everything an episode's level needs before it starts. Modes add theirs through LEVEL_ASSETS[mode](def).
const LEVEL_ASSETS = {};
const CORE_ASSETS = ['pick_clue', 'pick_cocoa', 'pick_yarn', 'paper', 'box_q', 'spring', 'lift', 'checkpoint', 'exit', 'hud', 'faces'];
function levelAssets(i) {
  const d = levelDef(i), m = levelMode(i), l = CORE_ASSETS.concat(EPISODE.heroes.map((h) => 'hero_' + h.id));
  if (d.theme) l.push.apply(l, themeAssets(d.theme));
  if (LEVEL_ASSETS[m]) l.push.apply(l, LEVEL_ASSETS[m](d));
  (d.rules || []).forEach((n) => { const v = RULES[n] && RULES[n].view; if (v && v.assets) l.push.apply(l, v.assets); });
  return l;
}
// A thin loading line while pictures arrive. Scenes call it when something they need is not there yet.
function drawBuffering(g, names) {
  R(g, 0, 0, W, H, '#07060d');
  const k = Assets.progress(names);
  txt(g, 'BUFFERING', W / 2, 146, 'ui', GREEN, { align: 'c', sp: 2 });
  R(g, 180, 164, 120, 4, '#1b2a22'); R(g, 180, 164, Math.round(120 * k), 4, GREEN);
}
