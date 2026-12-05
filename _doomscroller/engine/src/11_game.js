// ---------------------------------------------------------------------------
// Game core: shared state, input, scene switching, small drawing helpers.
// ---------------------------------------------------------------------------
const G = {
  canvas: null, ctx: null, t: 0, scene: null, sceneName: '',
  held: { l: false, r: false, j: false, t: false, start: false },
  prev: { l: false, r: false, j: false, t: false, start: false },
  queued: { l: false, r: false, j: false, t: false, start: false },
  inp: { l: false, r: false, j: false, t: false, start: false },
  press: { l: false, r: false, a: false, b: false, start: false },
  tap: null,                        // {x, y} in screen pixels for one frame
  hero: null, heroSpr: null, heroSprites: {},
  run: null, paused: false, particles: [], shake: 0,
};

const REDUCED = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

function newRun() {
  return { stage: 0, clues: 0, cluesTotal: 0, deaths: 0, kos: 0, time: 0, hits: 0, score: 0, found: {} };
}
function setScene(name, scene) {
  G.scene = scene; G.sceneName = name; G.particles = []; G.shake = 0; G.fade = REDUCED ? 0 : 0.2;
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

function box(ctx, x, y, w, h, fill, border) {
  if (border) { R(ctx, x, y, w, h, border); R(ctx, x + 1, y + 1, w - 2, h - 2, fill); }
  else R(ctx, x, y, w, h, fill);
}
function dim(ctx, a) {
  ctx.globalAlpha = a; R(ctx, 0, 0, VW, VH, '#000000'); ctx.globalAlpha = 1;
}
function line(ctx, x0, y0, x1, y1, col) {       // crisp 1px line
  x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let err = dx + dy, n = 0;
  ctx.fillStyle = col;
  while (n++ < 600) {
    ctx.fillRect(x0, y0, 1, 1);
    if (x0 === x1 && y0 === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) { err += dy; x0 += sx; }
    if (e2 <= dx) { err += dx; y0 += sy; }
  }
}

// Typewriter: reveals wrapped lines a character at a time.
function Typer(text, width, cps, blip) {
  this.lines = wrapText(text, width);
  this.total = this.lines.join('').length;
  this.n = 0; this.cps = cps || 40; this.blip = blip || 'blip'; this.acc = 0;
}
Typer.prototype.update = function (dt) {
  if (this.n >= this.total) return false;
  this.acc += dt * this.cps;
  const add = this.acc | 0;
  if (add > 0) {
    this.acc -= add;
    const before = this.n;
    this.n = Math.min(this.total, this.n + add);
    if (((before / 2) | 0) !== ((this.n / 2) | 0)) sfx(this.blip);
  }
  return true;
};
Typer.prototype.finish = function () { this.n = this.total; };
Typer.prototype.done = function () { return this.n >= this.total; };
Typer.prototype.draw = function (ctx, x, y, color, opts) {
  let left = this.n;
  const o = opts || {};
  const lh = (o.lineHeight || 9) * (o.scale || 1);
  for (let i = 0; i < this.lines.length && left > 0; i++) {
    const ln = this.lines[i];
    drawText(ctx, ln.slice(0, left), x, y + i * lh, color, o);
    left -= ln.length;
  }
};

function burst(x, y, n, cols, speed, life, grav) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.283 + (i * 1.7), s = speed * (0.4 + ((i * 37) % 10) / 10);
    G.particles.push({ x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 20, life: life * (0.6 + ((i * 13) % 10) / 20),
      max: life, col: cols[i % cols.length], g: grav === undefined ? 200 : grav });
  }
}
function stepParticles(dt) {
  for (let i = 0; i < G.particles.length; i++) {
    const q = G.particles[i];
    q.life -= dt; q.vy += q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt;
  }
  G.particles = G.particles.filter((q) => q.life > 0);
}
function drawParticles(ctx, camX) {
  for (let i = 0; i < G.particles.length; i++) {
    const q = G.particles[i];
    R(ctx, Math.round(q.x - camX), Math.round(q.y), q.life > q.max * 0.5 ? 2 : 1, q.life > q.max * 0.5 ? 2 : 1, q.col);
  }
}

function fmtTime(sec) {
  const s = Math.floor(sec), m = Math.floor(s / 60), r = s % 60;
  return m + ':' + (r < 10 ? '0' : '') + r;
}
function pad3(n) { return ('00' + n).slice(-3); }

