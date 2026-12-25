// ---------------------------------------------------------------------------
// POLYGRAPH levels. Three in the morning, a cone of light, a steel table. He
// types a question, the machine in the other chair answers, and four pens write
// it all down. A says it is true, B says it is a lie. When it lies the pens jump
// just before it has finished: one sharp spike and a tremor. A broad double hump
// on all four at once is only him, hitting the table with his knee.
// Three sets of four, in the order of the pack, each faster than the last.
// stepPoly and polyPen are pure functions of the state, so the test bots can
// replay it, and even read the paper.
// ---------------------------------------------------------------------------
// By set: letters a second he types, the pause before it answers, letters a second it says (it takes its time), seconds
// of paper once it has finished, px a second the paper runs, and how far the pens jump.
const POLY_SET = [
  { ask: 30, think: 0.9, say: 15, left: 4.4, run: 44, jump: 2.6 },
  { ask: 38, think: 0.7, say: 18, left: 3.2, run: 54, jump: 2.4 },
  { ask: 46, think: 0.5, say: 22, left: 2.4, run: 66, jump: 2.2 },
];
const POLY_LOOK = 1.1, POLY_HEAR = 1.8;                                   // for whoever is in a hurry: seconds each shape of the trial run and each spoken thought of his gets at least
const POLY_DEAF = 0.3, POLY_SLIP = [0.5, 0.12], POLY_TURN = 0.85, POLY_KNEE = 0.92, POLY_TRIAL = [0, 2.5, 5, 7.6];      // it hears no key this soon after it begins; the strip with the verdict comes this long after a right call and after a wrong one, and no key takes it away before its own A shows; how long his knee lasts; the trial run: calm, a spike, his knee, and off

// ---- the rules -------------------------------------------------------------------
function newPolyState(def, hero, seed) {
  const n = Math.ceil(def.poly.rounds.length / 3), sets = [0, 1, 2].map((w) => def.poly.rounds.map((d, i) => i).slice(w * n, (w + 1) * n));
  return { t: 0, seed: seed | 0, sets: sets, wave: 0, queue: [], phase: 'rest', pt: 0, restT: 6, card: 'rules', cur: -1, seen: 0, again: {}, knee: false, demo: 0,
    askT: 1, thinkT: 1, sayT: 1, at: 0, tell: 1, bump: 99, limit: 1, left: 1, hold: 1, jumped: false, bumped: false, spikeT: -9, joltT: -9, call: '', early: false, why: null,
    hp: hero.hp, maxHp: hero.hp, streak: 0, best: 0, trues: 0, kos: 0, score: 0, hits: 0, slips: 0, deaths: 0, mark: { score: 0, trues: 0, kos: 0 }, begun: false, done: false, sim: false, ev: [] };
}
function emitY(st, name, a, b) { if (!st.sim) st.ev.push([name, a, b]); }
function polyMult(st) { return 1 + Math.min(3, Math.floor(st.streak / 3)); }
function polyRead(s) { return Math.max(3.4, 1.9 + String(s || '').length * 0.062); }                    // seconds a line stays up by itself: the stamp and the red pencil take the first of them
function polyTalk(def, k) { const q = (def.poly.thoughts || [])[k]; return q ? 2 + String(q.text || q).length * 0.055 : 0; }        // seconds he needs for a thought of his
// It breathes after a full stop, and a little after a comma: how much each letter weighs in its time.
function polyBeat(a, i) { const c = a[i]; return i + 1 < a.length && a[i + 1] === ' ' ? (c === ',' ? 4 : (/[.?!]/.test(c) ? 8 : 1)) : 1; }
function polyLong(a) { let n = 0; for (let i = 0; i < a.length; i++) n += polyBeat(a, i); return n; }
function polyOut(st, a) {                                              // letters of the answer that are out
  if (st.phase !== 'say') return st.phase === 'ask' || st.phase === 'think' || st.phase === 'rest' ? 0 : a.length;
  let left = polyLong(a) * st.at / st.sayT + 0.001, i = 0;
  while (i < a.length && left >= 1) left -= polyBeat(a, i++);
  return i;
}
function polySet(def, st, back) {                                     // a breath, then the next four questions
  const first = st.wave === 0 && !st.deaths;
  st.phase = 'rest'; st.pt = 0; st.cur = -1; st.queue = st.sets[st.wave].slice(); st.card = back ? 'again' : (first ? 'rules' : 'set'); st.restT = back ? 1.6 : (first ? POLY_TRIAL[3] : 2);
  st.mark = { score: st.score, trues: st.trues, kos: st.kos };
  emitY(st, 'set', st.wave);
}
function polyNext(def, st) {
  if (st.bumped && !st.knee) {                                         // the first time it was his knee he owns up, before the next question
    st.knee = true; st.bumped = false; st.phase = 'rest'; st.pt = 0; st.restT = Math.max(0.4, polyTalk(def, 1)); st.card = ''; st.cur = -1;
    emitY(st, 'knee');
    return;
  }
  if (!st.queue.length) {
    st.wave++;
    if (st.wave < st.sets.length) { polySet(def, st, false); return; }
    st.wave = st.sets.length - 1; st.done = true; st.cur = -1;
    if (st.slips === 0) { st.score += 500; emitY(st, 'clean'); }
    emitY(st, 'done');
    return;
  }
  st.cur = st.queue.shift();
  const w = POLY_SET[st.wave], d = def.poly.rounds[st.cur], again = st.again[st.cur] || 0, roll = hash01(st.seed + st.cur * 131 + st.deaths * 17 + again * 7);
  st.phase = 'ask'; st.pt = 0; st.at = 0; st.call = ''; st.early = st.jumped = st.bumped = false;
  st.askT = 0.3 + d.q.length / (w.ask * (again ? 1.7 : 1));
  st.thinkT = st.seen === 0 ? Math.max(w.think, polyTalk(def, 0)) : w.think;      // the first pause is a long one: he has something to say about it
  st.sayT = Math.max(1.4, polyLong(d.a) / w.say); st.tell = st.sayT * 0.8;
  // his knee: somewhere in a true answer, later and nastier in the later sets. Before a lie it comes first, so the two never blur.
  st.bump = !d.jolt ? 99 : (d.lie ? -0.2 : st.sayT * (st.wave ? 0.3 + 0.55 * roll : 0.35));
  st.limit = st.left = w.left * (0.82 + 0.004 * (d.q.length + d.a.length)) * (st.seen === 0 ? 1.7 : 1);
  st.seen++;
  emitY(st, 'ask', st.cur);
}
function polyJump(st) { st.jumped = true; st.spikeT = st.t; emitY(st, 'spike'); }
function polyBump(st) { st.bumped = true; st.joltT = st.t; emitY(st, 'jolt'); }
function polyCall(def, st, key) {
  const d = def.poly.rounds[st.cur], lie = !!d.lie;
  st.call = key; st.early = st.at < st.tell;
  if (lie && !st.jumped) polyJump(st);                                 // called before the pens moved: they own up at once
  if ((key === 'b') !== lie) { polyWrong(def, st, lie ? 'fooled' : 'true'); return; }
  st.streak++; st.best = Math.max(st.best, st.streak);
  const pts = (100 + Math.round(60 * st.left / st.limit) + (st.early ? 50 : 0)) * polyMult(st);
  st.score += pts; st.phase = 'act'; st.pt = 0; st.why = null; st.hold = lie ? polyRead(d.why) : 1.2;
  if (lie) st.kos++; else st.trues++;
  emitY(st, 'right', st.cur, pts);
  if (!lie && d.fact !== undefined) emitY(st, 'fact', d.fact);
}
function polyWrong(def, st, kind) {
  st.hp--; st.hits++; st.slips++; st.streak = 0; st.phase = 'why'; st.pt = 0; st.why = kind; st.hold = kind === 'fooled' ? polyRead(def.poly.rounds[st.cur].why) : 3.2;
  if (kind !== 'fooled') {                                             // a true one he doubted, or one he let go by, is asked again. The very last question stays the last
    const q = st.queue, at = st.wave === st.sets.length - 1 && q.length > 1 ? q.length - 1 : q.length;
    q.splice(at, 0, st.cur); st.again[st.cur] = (st.again[st.cur] || 0) + 1;
  }
  emitY(st, 'wrong', kind, st.cur);
}
// inp: { a, b } pressed this step.
function stepPoly(def, st, inp, dt) {
  st.t += dt;
  if (st.done) return;
  if (!st.begun) { st.begun = true; polySet(def, st, false); }
  st.pt += dt;
  const key = inp.a ? 'a' : (inp.b ? 'b' : ''), d = st.cur >= 0 ? def.poly.rounds[st.cur] : null;
  if (st.phase === 'rest') {
    if (st.card === 'rules') {                                         // the instrument is tried out first. A key goes on to the next shape, but not before this one could be read, so nobody misses one by accident
      if (key && st.pt > POLY_TRIAL[st.demo] + POLY_LOOK) st.pt = POLY_TRIAL[st.demo + 1] + 0.001;
      if (st.demo < 2 && st.pt > POLY_TRIAL[st.demo + 1]) { st.demo++; if (st.demo === 1) st.spikeT = st.t; else st.joltT = st.t; emitY(st, st.demo === 1 ? 'spike' : 'jolt', 1); }
      if (st.pt >= st.restT) polyNext(def, st);
    } else if (st.pt >= st.restT || (key && st.pt > (st.card ? 0.9 : POLY_HEAR))) polyNext(def, st);
    return;
  }
  if (st.phase === 'ask') {
    if (key && st.pt > 0.2) st.pt = Math.max(st.pt, st.askT);          // a key finishes his typing for him
    if (st.pt >= st.askT) { st.phase = 'think'; st.pt = 0; emitY(st, 'think', st.seen); }
    return;
  }
  if (st.phase === 'think') {
    if (key && st.thinkT > 1.5 && st.pt > POLY_HEAR && st.pt < st.thinkT - 0.3) st.thinkT = st.pt + 0.3;
    st.at = st.pt - st.thinkT;
    if (!st.bumped && st.at >= st.bump) polyBump(st);
    if (st.at >= 0) { st.phase = 'say'; st.pt = 0; emitY(st, 'say', st.cur); }
    return;
  }
  if (st.phase === 'say' || st.phase === 'wait') {
    st.at += dt;
    if (!st.bumped && st.at >= st.bump) polyBump(st);
    if (d.lie && !st.jumped && st.at >= st.tell) polyJump(st);
    if (key && st.at > POLY_DEAF) { polyCall(def, st, key); return; }
    if (st.phase === 'say') { if (st.at >= st.sayT) { st.phase = 'wait'; st.pt = 0; emitY(st, 'said', st.cur); } return; }
    st.left -= dt;
    if (st.left <= 0) { st.left = 0; polyWrong(def, st, 'late'); }
    return;
  }
  if (st.phase === 'act') { if (st.pt >= st.hold || (key && st.pt > (d.lie ? POLY_SLIP[0] + POLY_TURN : (d.fact !== undefined ? 0.75 : 0.45)))) polyNext(def, st); return; }
  if (st.pt < st.hold && !(key && st.pt > POLY_SLIP[1] + POLY_TURN)) return;                // 'why': one line, read at his own pace
  if (st.hp > 0) { polyNext(def, st); return; }
  st.deaths++; st.hp = st.maxHp; st.streak = 0;                        // foil gone: the same four again, never a dead end
  st.score = st.mark.score; st.trues = st.mark.trues; st.kos = st.mark.kos; st.again = {};
  emitY(st, 'lost');
  polySet(def, st, true);
}

// Where pen c stands right now: 0 is its line, 1 half a lane up. Two for breath, one for skin, one for a pulse, or whatever a machine has instead.
const POLY_LAG = [0.1, 0, 0.05, 0.13], POLY_AMP = [0.45, 1, 0.9, 0.35];      // a lie starts in one pen and runs through the others
function polySpike(u) {                                                // up, down, and the hand that trembles after it
  if (u < 0.05) return u / 0.05;
  if (u < 0.14) return 1 - (u - 0.05) / 0.09 * 1.65;
  if (u < 0.2) return -0.65 + (u - 0.14) / 0.06 * 0.95;
  return 0.3 * Math.exp((0.2 - u) * 2.2) * Math.cos((u - 0.2) * 66);
}
function polyHump(u) { const h = (v) => (v > 0 && v < 0.42 ? Math.sin(v / 0.42 * Math.PI) : 0), a = h(u), b = h(u - 0.5); return a * a + 0.86 * b * b; }
function polyPen(st, c) {
  const t = st.t, q = 1 + 0.12 * st.wave, j = t - st.joltT, u = t - st.spikeT - POLY_LAG[c];
  let v = (hash01(Math.floor(t * 30) * 7 + c * 1009) - 0.5) * 0.07;
  if (c === 0) v += Math.sin(t * 1.9 * q) * 0.4 + Math.sin(t * 3.8 * q + 1) * 0.05;
  else if (c === 1) v += Math.sin(t * 1.9 * q - 0.8) * 0.3;
  else if (c === 2) v += Math.sin(t * 0.53) * 0.2 + Math.sin(t * 1.31 + 2) * 0.1;
  else { const p = mod(t * 1.08 * q, 1); v += p < 0.07 ? p / 0.07 * 0.42 : (p < 0.16 ? 0.42 - (p - 0.07) / 0.09 * 0.62 : (p < 0.22 ? -0.2 + (p - 0.16) / 0.06 * 0.2 : (p > 0.36 && p < 0.56 ? 0.12 * Math.sin((p - 0.36) / 0.2 * Math.PI) : 0))); }
  if (j >= 0 && j < POLY_KNEE) v = v * 0.35 + 1.15 * polyHump(j);
  if (u >= 0 && u < 1.8) v += POLY_AMP[c] * POLY_SET[st.wave].jump * polySpike(u);
  return v;
}
HOOKS.newPolyState = newPolyState; HOOKS.stepPoly = stepPoly; HOOKS.polyMult = polyMult; HOOKS.polyPen = polyPen;

// ---- the table ---------------------------------------------------------------------
LEVEL_MODES.poly = (i) => ['poly', new PolyScene(i)];
LEVEL_MODES.poly.hints = [['A', 'IT IS TRUE'], ['B', 'IT IS A LIE']];
PAUSE_KEYS.poly = [['A', 'TRUE. THE PENS STAY CALM'], ['B', 'A LIE. THE PENS JUMP']];
LEVEL_ASSETS.poly = () => ['scene_poly'];
// What the instrument and he say by themselves. A pack may bring its own as poly.says.
const POLY_SAYS = {
  calm: ['CALM.', 'THAT IS TRUE.'], spike: ['A SPIKE.', 'THAT IS A LIE.'], knee: ['TWO HUMPS.', 'THAT IS MY KNEE.'], faster: 'FASTER.', last: 'LAST FOUR.', again: 'THE SAME FOUR.', end: ['NO FURTHER', 'QUESTIONS.'],
  caught: 'CAUGHT IT.', early: 'BEFORE THE PEN.', fooled: 'IT LIED. I BELIEVED IT.', doubted: 'THAT WAS TRUE.', kneed: 'THAT WAS MY KNEE.', late: 'OUT OF PAPER.',
  doubtedText: 'The pens never moved. It gets asked again.', kneedText: 'The answer was true. It gets asked again.', lateText: 'No verdict. It gets asked again.',
};
// Where things are comes from the painting's own json; this is the same table, should the painting ever fail to load.
const POLY_AT = { screen: [88, 34, 304, 82], chart: [92, 138, 272, 84], pens: [391, 151, 170, 189, 208], grille: [412, 58, 48, 48], lamp: [438, 40, 9, 9] };
const POLY_INK = ['#1f3f9a', '#146068', '#8f1a30', '#1a1626'], POLY_WATER = [4, 122, 34, 74], POLY_LANE = 9.5, POLY_NOTE = [46, 388];      // his glass of water; half a lane in px; left edge and width of the verdict

// The paper really runs: with every step it moves on by whole pixels, the pens ink the column under them, and fresh paper comes in on the right.
function PolyPaper(tile, w, h, pen) {
  this.w = w; this.h = h; this.pen = pen; this.tile = tile; this.a = makeCanvas(w, h); this.b = makeCanvas(w, h);
  this.off = 0; this.frac = 0; this.y = [0, 0, 0, 0]; this.down = false; this.end = this.start = 1e9;      // columns: the sheet ends at `end`, the next one begins at `start`
  const g = this.a.getContext('2d');
  for (let x = 0; x < w; x += tile.width || 240) g.drawImage(tile, x, 0);
}
PolyPaper.prototype.bare = function (col) { return col >= this.end && col < this.start; };
PolyPaper.prototype.now = function () { return this.off + this.pen; };                                       // the column under the pens
PolyPaper.prototype.run = function (px, pens, down) {
  this.frac += px;
  const n = Math.min(this.w, Math.floor(this.frac)), x0 = this.off + this.w, tw = this.tile.width;
  this.frac -= Math.floor(this.frac);
  if (n > 0) {
    const g = this.b.getContext('2d'), t = this.a;
    g.clearRect(0, 0, this.w, this.h); g.drawImage(this.a, -n, 0);
    for (let k = 0; k < n; k++) if (!this.bare(x0 + k)) g.drawImage(this.tile, mod(x0 + k, tw), 0, 1, this.h, this.w - n + k, 0, 1, this.h);
    this.a = this.b; this.b = t; this.off += n;
  }
  const g = this.a.getContext('2d'), m = Math.max(1, n), ink = down && !this.bare(this.now());
  for (let c = 0; c < 4; c++) {
    if (ink && this.down) for (let k = 1; k <= m; k++) {
      const p = lerp(this.y[c], pens[c], (k - 1) / m), q = lerp(this.y[c], pens[c], k / m), top = Math.round(Math.min(p, q)), low = Math.round(Math.max(p, q));
      const h = low - top; R(g, this.pen - m + k - (h > 9 ? 1 : 0), top, h > 9 ? 3 : (h > 4 ? 2 : 1), h + 2, POLY_INK[c]);      // a pen that jumps presses harder
    }
    this.y[c] = pens[c];
  }
  this.down = ink;
  if (this.end < this.off - 2 && this.start <= this.off + this.w) this.end = this.start = 1e9;                // the gap between two sheets has gone by
};
PolyPaper.prototype.next = function () { if (this.end < 1e9 && this.start === 1e9) this.start = Math.max(this.end + 3, this.off + this.w); };      // hang in a new sheet

function PolyScene(i) { this.i = i; }
PolyScene.prototype.enter = function () {
  this.setup(levelDef(this.i), G.hero);
  this.need = levelAssets(this.i); Assets.need(this.need); this.ok = false;
  G.paused = false; Post.set({ bloom: 0.09, vignette: 0.5 });                    // print has to stay print
  playSong(this.def.music || 'poly'); ambience(this.def.amb || null);
};
PolyScene.prototype.setup = function (def, hero) {
  this.def = def; this.cfg = def.poly; this.st = newPolyState(def, hero, (EPISODE.number * 40503 + this.i * 977) | 0);
  const M = Assets.meta('scene_poly') || {}, at = this.at = {};
  Object.keys(POLY_AT).forEach((k) => { at[k] = (M.rects && M.rects[k]) || POLY_AT[k]; });
  this.tip = M.tip || 340; this.hub = M.hub || [384, -9, 16, 18]; this.dials = M.dials || [[109, 256], [158, 256], [206, 256], [254, 256]]; this.rows = at.pens.slice(1).map((y) => y - at.chart[1]);
  this.paper = null; this.pens = this.rows.slice(); this.v = 0; this.feed = 0; this.marks = []; this.spun = 0;
  this.acc = 0; this.time = 0; this.endT = 0; this.cleared = 0; this.card = null; this.cap = null; this.pops = maPops(); this.pend = null;
  this.word = null; this.said = null; this.dark = 0; this.tint = 0; this.tintCol = GREEN; this.lamp = 1; this.sway = 0; this.swayV = 0; this.talk = 0; this.eye = 0.6; this.slosh = 0; this.letters = 0; this.typed = 0; this.note = null; this.noteT = 0; this.spikeCol = 0; this.humpCol = 0; this.hit = { k: '', t: 9 };
  this.multT = 9; this.tickN = 0; this.clean = 0; this.jingled = false; this.wraps = {}; this.bg = null;
};
PolyScene.prototype.leave = function () { Sound.rate = 1; sfxStop('pen'); };
PolyScene.prototype.says = function (k) { return (this.cfg.says && this.cfg.says[k]) || POLY_SAYS[k]; };
PolyScene.prototype.think = function (k, face) {                        // his k-th thought, spoken: a string, or { text, face }
  const q = (this.cfg.thoughts || [])[k];
  if (q) this.cap = new Caption(q.text || q, q.face || face, 'l' + this.i + 't' + k);
};
PolyScene.prototype.wrap = function (s, font, w) { const k = font + w + s; return this.wraps[k] || (this.wraps[k] = uiSay(s, font, w)); };      // breaks at a full stop where it can
PolyScene.prototype.onEvent = function (e) {
  const st = this.st, P = this.paper, d = typeof e[1] === 'number' && e[0] !== 'fact' ? this.cfg.rounds[e[1]] : null;
  switch (e[0]) {
    case 'set': Sound.rate = 1 + 0.04 * e[1]; P.next(); sfx(st.card === 'rules' ? 'crt_on' : 'select'); if (st.card !== 'rules') this.feed = 280; break;
    case 'ask': this.typed = this.letters = 0; this.said = d; if (P.end < 1e9) { P.next(); this.feed = 60; } this.marks.push({ k: 'no', col: P.now() + 3, t: 0, s: String(e[1] + 1) }); break;
    case 'think': if (e[1] === 1) this.think(0, 'suspicious'); break;
    case 'say': if (this.cap) this.cap.life = Math.min(this.cap.life, this.cap.t); sfx('lockA', { vol: 0.7 }); break;
    case 'spike': this.spikeCol = P.now(); sfx('pen_jump'); if (e[1]) this.marks.push({ k: 'word', col: this.spikeCol - 10, t: -0.9, s: 'LIE' }); break;
    case 'jolt': this.humpCol = P.now(); this.slosh = 1; this.swayV += 3.4; sfx('thump'); sfx('bump', { vol: 0.9 }); sfx('mug', { vol: 0.5, rate: 1.6 }); kick(6, 0.3);
      fx('dust', 60, 290, { n: 5 }); fx('dust', 416, 290, { n: 5 }); if (e[1]) this.marks.push({ k: 'word', col: this.humpCol - 8, t: -1.2, s: 'ME' }); break;
    case 'right': this.verdict(d, e[2]); break;
    case 'fact': this.pend = { i: e[1], t: 0.8 }; break;
    case 'wrong': this.wrong(e[1], this.cfg.rounds[e[2]]); break;
    case 'knee': this.think(1, 'tired'); break;
    case 'lost': sfx('die'); kick(10, 0.6); Post.glitch(1, 0.8); flash(RED, 0.45, 0.4); this.lamp = 0; this.note = null; break;
    case 'clean': this.clean = 2.6; break;
    case 'done': sfx('exit'); break;
    default: break;
  }
};
PolyScene.prototype.verdict = function (d, pts) {                       // he was right: the room goes dark and the word falls on the paper as light
  const st = this.st, lie = !!d.lie, m = polyMult(st), c = this.at.chart, x = c[0] + c[2] / 2, y = c[1] + 14;
  this.word = { s: lie ? 'LIE' : 'TRUE', t: 0 }; this.dark = 1; this.tintCol = lie ? '#ff3b4e' : '#8dff9e'; this.tint = 1; this.hit = { k: lie ? 'B' : 'A', t: 0 };
  sfx('stamp', { rate: 1 + (m - 1) * 0.04 }); sfx('lamp', { vol: 0.8 }); kick(4 + m, 0.18); hitStop(0.05); this.swayV += 1.6;
  const p = '+' + pts, own = st.early ? this.says('early') : '';           // side by side, in the free band between the glass and the paper
  this.pops.pop(own ? x - txtW(own, 'body') / 2 - 6 : x, y + 4, p, GOLD); if (own) this.pops.pop(x + txtW(p, 'body') / 2 + 6, y + 4, own, GREEN);
  if (m > 1) { sfx('combo', { rate: 0.9 + m * 0.1, vol: 0.7 }); this.multT = 0; }
  this.paper.next();
  if (!lie) return;
  this.eye = 0; this.marks.push({ k: 'ring', col: this.spikeCol, t: -0.95 });
  this.note = this.lines({ head: this.says('caught'), text: d.why, wait: POLY_SLIP[0], strike: 0.62 }); this.noteT = 0;
};
PolyScene.prototype.wrong = function (kind, d) {                        // he was not: the lamp shivers, and one line says why
  const st = this.st, kneed = kind === 'true' && st.bumped, k = kind === 'fooled' ? 'fooled' : (kind === 'late' ? 'late' : (kneed ? 'kneed' : 'doubted'));
  sfx('hurt'); sfx('glitch', { vol: 0.8 }); Post.glitch(0.85, 0.4); flash(RED, 0.4, 0.22); kick(7, 0.35); this.swayV += 2; this.lamp = 0.25; this.tintCol = '#ff3b4e'; this.tint = 0.8; this.hit = { k: st.call === 'a' ? 'A' : (st.call === 'b' ? 'B' : ''), t: 0 };
  if (kind !== 'late') this.paper.next(); else { sfx('deflect', { vol: 0.7 }); this.pens.forEach((y) => fx('spark', this.tip, this.at.chart[1] + y, { n: 3, pow: 0.6 })); }      // four pens on bare metal
  if (kind === 'fooled') this.marks.push({ k: 'ring', col: this.spikeCol, t: -0.8 }); else if (kneed) this.marks.push({ k: 'ring', col: this.humpCol, t: -0.5, w: 42, s: 'ME' });
  this.note = this.lines({ bad: true, head: this.says(k), text: kind === 'fooled' ? d.why : this.says(k + 'Text'), wait: POLY_SLIP[1], strike: kind === 'fooled' ? 0.4 : 0 }); this.noteT = 0;
};
PolyScene.prototype.lines = function (q) { q.body = this.wrap(q.text || '', 'body', POLY_NOTE[1] - 38); q.h = 38 + q.body.length * 19; return q; };
PolyScene.prototype.update = function (dt) {
  if (!maReady(this)) return;
  if (!this.paper) this.hang();
  if (this.card) { if (!this.card.update(dt)) this.card = null; return; }
  const st = this.st;
  if (maPaused(st)) return;
  if (maFrozen(dt)) return;
  let pa = (G.press.a && !G.press.start && !G.tap) || (!!G.tap && G.tap.x >= W / 2 && G.tap.y > 24) || G.press.r, pb = G.press.b || (!!G.tap && G.tap.x < W / 2 && G.tap.y > 24) || G.press.l;
  this.acc = Math.min(this.acc + dt, 0.1);
  while (this.acc >= MA_DT - 1e-9) {
    this.acc -= MA_DT;
    stepPoly(this.def, st, { a: pa, b: pb }, MA_DT);
    pa = pb = false;
    for (let k = 0; k < st.ev.length; k++) this.onEvent(st.ev[k]);
    st.ev.length = 0;
    this.write(MA_DT);
    if (!st.done) this.time += MA_DT;
  }
  this.anim(dt);
  FX.step(dt); this.pops.step(dt);
  if (this.cap && !this.cap.update(dt)) this.cap = null;
  if (this.pend) { this.pend.t -= dt; if (this.pend.t <= 0) { this.card = uncoverFact(this.pend.i); this.pend = null; } }
  if (st.phase === 'wait' && st.left < st.limit * 0.42) {               // the clock gets into his ears
    const n = Math.floor((st.limit * 0.42 - st.left) * (st.left < 1 ? 7 : 3.5));
    if (n !== this.tickN) { this.tickN = n; sfx('tick', { vol: 0.6, rate: 0.9 }); }
  }
  if (st.done) {
    this.endT += dt;
    if (!this.jingled && this.endT > 0.6) { this.jingled = true; stopSong(); playSong('clear'); }
    if (this.endT > 2.7) maClearStep(this, dt);
    if (this.endT > 10 || (G.press.a && this.cleared > 1.2)) maFinish(this);
  }
};
PolyScene.prototype.hang = function () {                                // the first sheet: the painted one, which repeats every 40 px
  const c = this.at.chart, t = makeCanvas(240, c[3]), g = t.getContext('2d'), im = Assets.img('scene_poly');
  if (im) g.drawImage(im, c[0], c[1], 240, c[3], 0, 0, 240, c[3]);
  else { R(g, 0, 0, 240, c[3], '#b9ad90'); for (let x = 4; x < 240; x += 8) R(g, x, 0, 1, c[3], x % 40 === 20 ? '#8f866f' : '#a99e83'); this.rows.forEach((y) => R(g, 0, y, 240, 1, '#a87362')); }
  g.globalCompositeOperation = 'lighter'; R(g, 0, 0, 240, c[3], '#0c0b08'); g.globalCompositeOperation = 'source-over';                         // a little whiter than painted: it lies right under the lamp
  this.paper = new PolyPaper(t, c[2], c[3], this.tip - c[0]);
};
PolyScene.prototype.write = function (dt) {                             // one step of motor, pens and paper
  const st = this.st, P = this.paper, w = POLY_SET[st.wave], ph = st.phase, live = ph === 'say' || ph === 'wait', lie = st.cur >= 0 && !!this.cfg.rounds[st.cur].lie;
  const stop = st.done || (ph === 'act' && lie && st.t - st.spikeT > 0.7) || (ph === 'why' && st.pt > (st.why === 'fooled' ? 0.7 : 0.4));      // a lie is held under the light
  let v = this.v = live ? w.run : this.v + ((stop ? 0 : w.run) - this.v) * Math.min(1, dt * 14);
  if (this.feed > 0) { v = 460; this.feed -= v * dt; sfx('belt', { vol: 1.2, rate: 1.7 }); }
  if (ph === 'wait' && P.end === 1e9 && st.left * w.run < P.w - P.pen) P.end = P.now() + Math.round(st.left * w.run);                        // the sheet ends when his time does
  for (let c = 0; c < 4; c++) this.pens[c] = this.rows[c] - polyPen(st, c) * POLY_LANE;
  P.run(v * dt, this.pens, v < 400 && v > 4);
  this.spun += v * dt;
};
PolyScene.prototype.anim = function (dt) {
  const st = this.st, d = st.cur >= 0 ? this.cfg.rounds[st.cur] : null, k = Math.min(1, dt * 5);
  if (!REDUCED) { this.swayV += (-this.sway * 40 - this.swayV * 2.6) * dt; this.sway += this.swayV * dt; }                                   // the lamp on its cord
  if (this.word) { this.word.t += dt; if (this.word.t > 0.95) this.word = null; }
  this.dark = Math.max(0, this.dark - (this.word && this.word.t < 0.5 ? 0 : dt * 3.6)); this.tint = Math.max(0, this.tint - dt * (this.word ? 0 : 1.1));
  for (let i = 0; i < this.marks.length; i++) this.marks[i].t += dt;
  this.lamp += (1 - this.lamp) * k; this.slosh = Math.max(0, this.slosh - dt * 0.9); this.hit.t += dt; if (this.multT < 9) this.multT += dt; if (this.clean > 0) this.clean -= dt;
  const show = this.note && !st.done && (st.phase === 'act' || st.phase === 'why') && st.pt > this.note.wait;
  this.noteT = clamp(this.noteT + (show ? dt : -dt) / 0.16, 0, 1);
  if (!show && this.noteT <= 0 && (st.done || (st.phase !== 'act' && st.phase !== 'why'))) this.note = null;
  if (d && st.phase === 'ask') {                                       // his keys
    const n = Math.floor(clamp((st.pt - 0.15) / Math.max(0.01, st.askT - 0.3), 0, 1) * d.q.length);
    if ((n >> 1) !== (this.typed >> 1)) sfx('type');
    this.typed = n;
  }
  const out = d ? polyOut(st, d.a) : 0;
  if (st.phase === 'say') for (let i = this.letters; i < out; i++) {   // it speaks in syllables: one low note where a vowel begins
    const on = /[aeiouy]/i, v = on.test(d.a[i]) && !(i && on.test(d.a[i - 1]));
    if (v) { this.talk = 1; sfx('blipLow', { vol: 0.5, rate: 0.7 + 0.1 * hash01(i * 7 + st.cur) }); } else if (d.a[i] !== ' ') this.talk = Math.max(this.talk, 0.4);
  }
  this.letters = out; this.talk = Math.max(0, this.talk - dt * 4.2);
  const e = this.endT, nod = st.done && ((e > 1.35 && e < 1.6) || (e > 1.85 && e < 2.1));                                                       // nothing left to ask. Its lamp nods twice, and rests
  if (nod && this.eye < 0.3) sfx('blipLow', { vol: 0.45, rate: e < 1.7 ? 0.62 : 0.7 });
  const want = st.done ? (nod ? 1.1 : 0.1) : (st.phase === 'act' && d && d.lie ? 0.06 : (st.phase === 'why' ? 1 : 0.42 + 0.1 * Math.sin(G.t * 1.7) + this.talk * 0.7));
  this.eye += (want - this.eye) * Math.min(1, dt * 12);
  if (!st.done && this.v > 6) sfx('pen', { vol: 0.8 + 0.1 * st.wave, rate: 0.8 + this.v * 0.004 });
};

// ---- the picture -------------------------------------------------------------------
let POLY_CONE = null;
function polyCone() {                                                  // the cone of light, dithered, with an edge one can see
  if (POLY_CONE) return POLY_CONE;
  const c = POLY_CONE = makeCanvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
  for (let y = 2; y < H; y++) for (let x = 0; x < W; x++) {
    const u = Math.abs(x - 240) / (46 + y * 0.8);
    if (u >= 1) continue;
    const f = (0.42 + 0.58 * Math.pow(1 - u, 0.7)) * Math.min(1, (1 - u) * 14) * (1 - y / 380) * 8, b = Math.floor(f), i = (y * W + x) * 4;
    d[i] = 255; d[i + 1] = 214; d[i + 2] = 156; d[i + 3] = Math.min(8, b + ((f - b) * 16 > LDITHER[(x & 3) + ((y & 3) << 2)] ? 1 : 0)) * 31;
  }
  g.putImageData(im, 0, 0);
  return c;
}
function polyRod(g, x0, y0, x1, y1, th, col) {                         // a thin straight rod in level runs
  const n = Math.max(1, Math.round(x1 - x0));
  let s = 0, was = Math.round(y0);
  for (let x = 1; x <= n; x++) { const y = Math.round(lerp(y0, y1, x / n)); if (y !== was || x === n) { R(g, Math.round(x0) + s, was, x - s, th, col); s = x; was = y; } }
}
PolyScene.prototype.room = function () {                               // the painting, with the resting needles taken off the dials
  if (this.bg) return this.bg;
  const im = Assets.img('scene_poly'), c = this.bg = makeCanvas(W, H), g = c.getContext('2d');
  if (im) { g.drawImage(im, 0, 0); this.dials.forEach((q) => g.drawImage(im, q[0] + 2, q[1] - 5, 7, 8, q[0] - 7, q[1] - 5, 7, 8)); return c; }
  R(g, 0, 0, W, H, '#07070b'); R(g, 0, 143, W, 177, '#17181c'); R(g, 74, 18, 332, 110, '#3b3a33'); R(g, 74, 18, 332, 2, '#8d846a'); R(g, 88, 34, 304, 82, '#070b0e'); R(g, 66, 128, 346, 100, '#34332d'); R(g, 54, 228, 366, 55, '#2b2a26'); R(g, 54, 228, 366, 1, '#8d846a');
  g.fillStyle = '#4b4b4d'; g.beginPath(); g.arc(436, 82, 27, 0, 6.3); g.fill(); R(g, 432, 108, 9, 90, '#2a2a2e'); this.at.pens.slice(1).forEach((y) => R(g, 384, y - 8, 16, 16, '#8a7350')); this.dials.forEach((q) => { g.fillStyle = '#a39981'; g.beginPath(); g.arc(q[0], q[1], 12, 0, 6.3); g.fill(); });
  return c;
};
PolyScene.prototype.drawRoom = function (g) {
  const im = this.room(), q = POLY_WATER, j = REDUCED ? 0 : this.slosh;
  g.drawImage(im, 0, 0);
  if (j > 0) {                                                         // his knee: the glass walks, and the water in it takes a while to settle
    const dx = Math.round(Math.sin(G.t * 58) * j * 1.7), y0 = q[1] + 31;
    if (dx) g.drawImage(im, q[0], q[1], q[2], q[3], q[0] + dx, q[1], q[2], q[3]);
    for (let r = 0; r < 3; r++) { const k = mod(G.t * 1.7 + r / 3, 1), l = Math.round(12 * k); g.globalAlpha = Math.sin(k * Math.PI) * j * 0.8; R(g, 20 + dx - l, y0 + Math.round(Math.sin(G.t * 21 + r * 2) * j * 1.5), l * 2 + 1, 1, '#d9e2e6'); }
    g.globalAlpha = 1;
  }
  this.dials.forEach((p, k) => {                                       // the dials feel what the pens feel
    const a = -1.57 + clamp((this.rows[k] - this.pens[k]) / POLY_LANE, -1.6, 1.6) * 0.6;
    line(g, p[0], p[1] + 4, p[0] + Math.cos(a) * 11, p[1] + 4 + Math.sin(a) * 11, '#17130f'); R(g, p[0] - 1, p[1] + 3, 3, 3, '#17130f'); R(g, p[0], p[1] + 3, 1, 1, '#8f8a7c');
  });
};
PolyScene.prototype.drawPaper = function (g) {
  const c = this.at.chart, st = this.st;
  R(g, c[0], c[1], c[2], c[3], '#100f13'); for (let x = 2; x < c[2]; x += 6) R(g, c[0] + x, c[1], 1, c[3], '#1b1a1f');      // the bare bed, when a sheet has run out
  g.drawImage(this.paper.a, c[0], c[1]);
  g.drawImage(shade('polyfold', c[2], c[3], '#1a120c', (u, v) => 0.62 * Math.pow(Math.max(0, 1 - u * 11), 2) + 0.35 * Math.max(0, 1 - (1 - u) * 18) + 0.5 * Math.max(0, 1 - v * 14) + 0.14 * v), c[0], c[1]);
  if (st.phase === 'say' || st.phase === 'wait') {                     // the time left: the red stripe at the end of a roll
    const w = c[2] - 4, k = st.left / st.limit, x = c[0] + 2, len = Math.round(w * k), hot = k < 0.3, y = c[1] + c[3] - 1;
    R(g, x, y, w, 3, '#2a1c18'); R(g, x + w - len, y, len, 3, hot && maBlink(9) ? '#ff8b96' : '#d4203a'); R(g, x + w - len, y, len, 1, '#ff6a78');
  }
  const a = this.spun * 0.11;                                          // the roll takes it up
  for (let k = 0; k < 4; k++) { const t = mod(a / 6.2832 + k / 4, 1) * 6.2832; if (Math.sin(t) < 0) continue; const u = Math.cos(t) * -7; g.globalAlpha = 0.4 * Math.sin(t); for (let y = 0; y < 52; y += 4) R(g, Math.round(84 + u - y * 0.09), 144 + y, 1, 4, '#2c2118'); }
  g.globalAlpha = 1;
  for (let k = 0; k < 2; k++) { const t = a + k * 3.1416; R(g, Math.round(80 + Math.cos(t) * 5), Math.round(212 + Math.sin(t) * 5), 2, 2, '#5b4a34'); }
};
PolyScene.prototype.inkMarks = function () {                           // his marker, laid down on the paper stroke by stroke, and carried off with it
  const P = this.paper, g = P.a.getContext('2d');
  this.marks = this.marks.filter((m) => {
    if (m.t < 0) return true;
    const x = m.col - P.off, k = Math.min(1, m.t / 0.3), w = m.w || 24;
    if (x < -70) return false;
    if (m.k === 'no') { for (let y = 0; y < P.h; y += 3) R(g, x, y, 1, 1, '#5a4a3a'); txt(g, m.s, x + 3, P.h - 11, 'ui', '#6a5844'); return false; }
    if (!m.on) { m.on = true; sfx('scribble', { vol: 0.8 }); }
    if (m.k === 'word') txt(g, m.s, x, 34, 'hand', UI_MARK, { align: 'r', n: Math.ceil(m.s.length * k) });
    else { g.save(); g.translate(x - 2, 0); uiStroke(g, m.pts || (m.pts = uiRing(0, 15, w, 54, 3)), k, UI_MARK, 2); g.restore(); if (m.s && k >= 1) txt(g, m.s, x - 12, 34, 'hand', UI_MARK, { align: 'r' }); }
    return m.t < 0.34;
  });
};
PolyScene.prototype.drawPens = function (g) {
  const c = this.at.chart, tx = this.tip, px = this.at.pens[0], q = this.hub;
  for (let k = 0; k < 4; k++) {
    const y = c[1] + this.pens[k], py = this.at.pens[k + 1], at = (x) => lerp(y, py, (x - tx) / (px - tx));
    g.globalAlpha = 0.36; polyRod(g, tx + 4, y + 5, px, py + 5, 2, '#0d0907'); g.globalAlpha = 1;
    polyRod(g, tx + 19, at(tx + 19) - 1, px, py - 1, 1, '#d2ccba'); polyRod(g, tx + 19, at(tx + 19), px, py, 1, '#807a6b'); polyRod(g, tx + 19, at(tx + 19) + 1, px, py + 1, 1, '#23211e');
    polyRod(g, tx + 7, at(tx + 7) - 1, tx + 19, at(tx + 19) - 1, 1, '#e0693f'); polyRod(g, tx + 7, at(tx + 7), tx + 19, at(tx + 19), 2, '#7a2417'); polyRod(g, tx, y, tx + 7, at(tx + 7), 1, '#17130f'); R(g, tx - 1, Math.round(y), 2, 2, POLY_INK[k]);
  }
  for (let k = 1; k < 5; k++) g.drawImage(this.room(), q[0], this.at.pens[k] + q[1], q[2], q[3], q[0], this.at.pens[k] + q[1], q[2], q[3]);      // their ends go under the brass
};
PolyScene.prototype.drawLight = function (g) {
  const st = this.st, D = REDUCED ? this.dark * 0.8 : this.dark, k = 1 - D, sx = this.sway * 26, f = this.lamp * (REDUCED ? 1 : 0.975 + 0.025 * Math.sin(G.t * 13) * hash01(Math.floor(G.t * 8))), low = st.phase === 'wait' ? clamp((0.5 - st.left / st.limit) / 0.5, 0, 1) : 0, V = this.word, c = this.at.chart, cx = c[0] + c[2] / 2, cy = c[1] + c[3] / 2, q = this.at.grille;
  Light.begin(mixHex(mixHex(['#a2a5bb', '#8f91aa', '#7c7e98'][st.wave], '#4b4d63', low * 0.8), '#0b0a12', D));                    // it gets later with every set
  Light.point(240 + sx * 0.5, 90, 280, '#ffeccb', 0.5 * f * k); Light.point(240 + sx, cy, 280, '#ffeccb', 0.7 * f * k * (1 - this.tint * 0.7)); Light.point(this.tip - 14 + sx * 0.6, cy, 110, '#fff4dc', 0.35 * f * k);
  if (this.tint > 0) Light.point(cx, cy + 10, 340, this.tintCol, 0.75 * this.tint * k);
  Light.point(q[0] + 24, q[1] + 20, 90, '#ffb060', 0.25 + 0.55 * this.eye);
  if (V) {                                                             // the word itself: a stencil in front of the lamp
    const a = V.t < 0.5 ? 1 : Math.max(0, 1 - (V.t - 0.5) / 0.4), z = REDUCED || V.t > 0.09 ? 1 : 1.7 - V.t * 7.8, L = Light.g, col = V.s === 'LIE' ? '#ff5262' : '#b4ffc0';
    L.save(); L.translate(Math.round(cx / 2), Math.round(cy / 2)); L.scale(z, z); L.globalAlpha = a; for (let n = 0; n < 2; n++) txt(L, V.s, 0, -13, 'big', col, { align: 'c', sp: 2 }); L.restore(); L.globalAlpha = 1;
    Light.point(cx, cy, 220, col, 0.3 * a);
  }
  maLightEnd(g);
  if (V && V.t < 0.9) { const a = V.t < 0.5 ? 1 : 1 - (V.t - 0.5) / 0.4, z = REDUCED || V.t > 0.09 ? 2 : 3.4 - V.t * 15.6; maAdd(g, 0.34 * a, () => { g.save(); g.translate(Math.round(cx / 2) * 2, Math.round(cy / 2) * 2); g.scale(z, z); txt(g, V.s, 0, -13, 'big', V.s === 'LIE' ? '#ff3b4e' : '#5fd67a', { align: 'c', sp: 2 }); g.restore(); }); }
  maAdd(g, (REDUCED ? 0.2 : 0.2 + 0.012 * Math.sin(G.t * 1.1)) * f * k, () => g.drawImage(polyCone(), Math.round(sx), 0));
};
PolyScene.prototype.drawVoice = function (g) {                         // the other chair: a grille and a lamp, and nobody behind them
  const q = this.at.grille, cx = Math.round(q[0] + q[2] / 2), cy = Math.round(q[1] + q[3] / 2), r = q[2] / 2, k = this.talk, t = G.t;
  if (k > 0.03) {
    for (let y = -r + 2; y <= r - 2; y += 4) for (let x = -r + 2 + ((((y + r) / 4) | 0) & 1) * 2; x <= r - 2; x += 4) { const d = Math.hypot(x, y); if (d > r - 2) continue; const v = k * (0.55 + 0.45 * Math.sin(d * 0.55 - t * 26)); if (v > 0.3) { g.globalAlpha = Math.min(1, v); R(g, cx + Math.round(x), cy + Math.round(y), 2, 2, v > 0.7 ? '#fff0c8' : '#ff9d3c'); } }
    g.globalAlpha = 1; glow(g, cx, cy, 54, '#ff9d3c', 0.45 * k);
  }
  if (this.st.phase === 'say') for (let i = 0; i < 3; i++) { const p = mod(t * 1.5 + i / 3, 1), R1 = r + 7 + p * 26; g.globalAlpha = (1 - p) * 0.55; for (let a = 0.6; a < 2.55; a += 0.07) R(g, Math.round(cx + Math.cos(a) * R1), Math.round(cy + Math.sin(a) * R1), 2, 1, '#ffc070'); }
  g.globalAlpha = 1;
};
// Both lamps hang in the dark band behind the counters, so they are lit once more on top of it.
PolyScene.prototype.drawLamps = function (g) {
  const L = this.at.lamp, x = L[0] + (L[2] || 1) / 2, y = L[1] + (L[3] || 1) / 2, e = this.eye, k = (1 - this.dark) * this.lamp;
  g.save(); g.translate(shakeX(), shakeY());
  g.save(); g.beginPath(); g.ellipse(240, 0, 57, 8, 0, 0, 6.2832); g.clip(); g.globalAlpha = 0.3 + 0.7 * k; g.drawImage(this.room(), 180, 0, 120, 18, 180, 0, 120, 18); g.restore();
  glow(g, 240, 3, 44, '#ffd98a', 0.75 * k); glow(g, 240, 3, 120, '#ffb95a', 0.34 * k);
  glow(g, x, y, 10 + 24 * e, '#ff8a2a', 0.2 + 0.8 * e); if (e > 0.3) R(g, x - 1, y - 1, 3, 3, e > 0.8 ? '#ffffff' : '#ffe2a8');
  g.restore();
};
PolyScene.prototype.drawSign = function (g, b, lines, cx, y, font, col, lh, n) { let left = n === undefined ? 1e9 : n; lines.forEach((l, i) => { if (left > 0) uiTxt(g, b, l, cx, y + i * lh, font, col, { align: 'c', n: left }); left -= l.length; }); };
PolyScene.prototype.drawGlass = function (g) {                         // the small screen: what he asks in green, and under it what the machine says, in calm letters
  const st = this.st, q = this.at.screen, x = q[0] + 11, w = q[2] - 22, b = [q[0] + 4, q[1] + 3, q[2] - 8, q[3] - 6], d = st.cur >= 0 ? this.cfg.rounds[st.cur] : null, k = 1 - this.dark * 0.8, cx = q[0] + q[2] / 2;
  g.save(); g.beginPath(); g.rect(q[0], q[1], q[2], q[3]); g.clip();
  if (!REDUCED) { g.globalAlpha = 0.05 * k; R(g, q[0], q[1] + mod(G.t * 26, q[3] + 30) - 15, q[2], 14, '#a9ffb6'); }
  g.globalAlpha = 0.16 * k; for (let y = q[1] + 1; y < q[1] + q[3]; y += 3) R(g, q[0], y, q[2], 1, '#000000');
  g.globalAlpha = k;
  if (st.done) this.drawSign(g, b, this.says('end'), cx, q[1] + 18, 'head', '#a9ffb6', 25, Math.floor(this.endT * 30));
  else if (d) this.drawTalk(g, b, d, x, w, q[1]);
  else if (st.phase === 'rest' && !st.card && this.said) { g.globalAlpha = 0.45 * k; this.drawTalk(g, b, this.said, x, w, q[1]); }      // still up while he owns up to his knee
  else if (st.card === 'rules') {
    const s = st.demo, T = this.says(['calm', 'spike', 'knee'][s]), t0 = st.pt - POLY_TRIAL[s] - (s ? 0 : 0.3);
    if (t0 > 0) { this.drawSign(g, b, T, cx + (s < 2 ? 12 : 0), q[1] + 18, 'head', ['#a9ffb6', '#ff8b96', '#ffcf86'][s], 25, Math.floor(t0 * 44)); if (s < 2) keycap(g, s ? 'B' : 'A', q[0] + 30, q[1] + 32); }
  } else if (st.card) {
    const back = st.card === 'again', s = back ? this.says('again') : this.says(st.wave === st.sets.length - 1 ? 'last' : 'faster');
    uiTxt(g, b, back ? 'NO HATS LEFT' : 'SET ' + (st.wave + 1) + ' OF ' + st.sets.length, cx, q[1] + 18, 'ui', back ? '#ff8b96' : '#4f9a66', { align: 'c', sp: 1 });
    uiTxt(g, b, s, cx, q[1] + 36, back ? 'head' : 'big', back ? '#ff8b96' : '#a9ffb6', { align: 'c', n: Math.floor(st.pt * 30) });
  }
  g.restore();
  glow(g, cx, q[1] + q[3] / 2, 170, st.card === 'again' && st.phase === 'rest' ? '#ff3b4e' : '#8dff9e', 0.07 * k);
};
PolyScene.prototype.drawTalk = function (g, b, d, x, w, y0) {
  const st = this.st, Q = this.wrap(d.q, 'body', w), A = this.wrap(d.a, 'body', w), yq = y0 + (Q.length > 1 ? 5 : 12), ya = y0 + (A.length > 1 ? 44 : 51), out = st.phase === 'rest' ? 99 : polyOut(st, d.a), ask = st.phase === 'ask';
  uiPara(g, b, Q, x, yq, 'body', ask ? '#a9ffb6' : '#63c081', { lh: 17, n: ask ? this.typed : 1e9 });
  if (ask && ((G.t * 7) | 0) % 2) { let left = this.typed, i = 0; while (i < Q.length - 1 && left > Q[i].length) left -= Q[i++].length; R(g, x + txtW(Q[i].slice(0, left), 'body') + 2, yq + i * 17 + 1, 7, 13, '#a9ffb6'); }
  if (st.again[st.cur] && (st.phase === 'ask' || st.phase === 'think')) uiTxt(g, b, 'ASKED AGAIN', x + w, y0 + 66, 'ui', AMBER, { align: 'r' });
  if (st.phase === 'think' && st.pt > 0.15) for (let k = 0; k < 3; k++) if (mod(st.pt * 3.2, 4) > k + 0.5) R(g, x + 1 + k * 9, y0 + 54, 4, 4, '#ffcf86');
  if (UI_LOG.on) uiPara(g, b, A, x, ya, 'body', '#ffe7bd', { lh: 18, n: out });
  para(g, A, x, ya, 0, 'body', '#b98a4c', { lh: 18, n: out }); para(g, A, x, ya, 0, 'body', '#ffe7bd', { lh: 18, n: st.phase === 'say' ? out - 2 : out });      // the newest letters are still warming up
  const N = this.note;
  if (!N || !N.strike || st.pt < N.strike || (st.phase !== 'act' && st.phase !== 'why')) return;
  if (!N.struck) { N.struck = true; sfx('scribble'); }
  A.forEach((l, i) => {                                                // a lie does not stay up: his marker goes through it
    const lw = txtW(l, 'body') + 10, m = Math.round(lw * clamp((st.pt - N.strike - i * 0.16) / 0.18, 0, 1));
    for (let u = 0; u < m; u++) { const y = ya + i * 18 + 7 + Math.round(Math.sin(u * 0.07 + i) * 1.4 - u * 0.008); R(g, x - 5 + u, y, 1, 3, u % 9 === 4 ? '#c4202f' : '#ff3b4e'); }
  });
};
PolyScene.prototype.drawNote = function (g) {                          // the verdict, on a strip torn off the roll: his marker first, then what is on record
  const q = this.note, st = this.st;
  if (!q || this.noteT <= 0) return;
  const k = 1 - Math.pow(1 - this.noteT, 3), w = POLY_NOTE[1], h = q.h, x = POLY_NOTE[0], y = Math.round(lerp(H + 8, H - 7 - h, k)), b = [x + 8, Math.max(y, H - 83) + 4, w - 16, h - 8], S0 = this.strips || (this.strips = {});
  if (!S0[h]) { const c = S0[h] = uiPaper(w, h, { base: '#d2c5a2', torn: 4, seed: 9 + h, grain: 0.7, age: 18 }), p = c.getContext('2d'); p.globalCompositeOperation = 'source-atop'; p.globalAlpha = 0.5; for (let u = 6; u < w; u += 8) R(p, u, 0, 1, h, u % 40 === 6 ? '#a59a7e' : '#c0b390'); p.globalAlpha = 1; }
  uiPut(g, S0[h], x + w / 2, y + h / 2, { sh: 6 });
  uiTxt(g, b, q.head, x + 19, y + 7, 'hand', UI_MARK, { n: Math.floor((st.pt - q.wait) * 60) + 2 });
  uiPara(g, b, q.body, x + 19, y + 32, 'body', '#17111f', { lh: 19 });
  if (st.pt > q.wait + POLY_TURN && (st.pt < q.wait + POLY_TURN + 0.25 || maBlink(2.5))) keycap(g, 'A', x + w - 32, y + 9);
};
// Above each key lies a snip of the roll: a level line is true, a leap is a lie. The trial run puts them there, and there they stay,
// for whoever pressed on before he had read it.
const POLY_SNIPS = {};
function polySnip(lie) {
  const key = lie ? 'b' : 'a', w = 48, h = 24;
  if (POLY_SNIPS[key]) return POLY_SNIPS[key];
  const c = POLY_SNIPS[key] = uiPaper(w, h, { base: '#b3a786', torn: 3, seed: lie ? 5 : 12, grain: 0.7, age: 9 }), g = c.getContext('2d');
  g.globalCompositeOperation = 'source-atop'; g.globalAlpha = 0.6; for (let x = 5; x < w; x += 8) R(g, x, 0, 1, h, '#93886c'); g.globalAlpha = 1;
  for (let x = 0, was = 12; x < w; x++) { const y = Math.round(12 - (lie ? (x < 15 ? 0 : polySpike((x - 14) / 44) * 9) : Math.sin(x * 0.17) * 1.6)); R(g, x, Math.min(y, was), 1, Math.abs(y - was) + 2, POLY_INK[0]); was = y; }
  g.globalCompositeOperation = 'source-over';
  return c;
}
PolyScene.prototype.drawSnips = function (g) {
  const st = this.st, trial = st.phase === 'rest' && st.card === 'rules';
  for (let i = 0; i < 2; i++) {
    const t = trial ? st.pt - POLY_TRIAL[i] - 0.35 : 9, k = REDUCED ? 1 : clamp(t / 0.14, 0, 1);
    if (t > 0) uiPut(g, polySnip(i === 1), i ? 31 : 446, 223 - Math.round((1 - k) * 9), { sh: 3, a: (0.4 + 0.6 * k) * (1 - 0.7 * this.dark) });
  }
};
PolyScene.prototype.draw = function (ctx) {
  if (!this.ok || !this.paper) { drawBuffering(ctx, this.need); return; }
  const st = this.st, live = st.phase === 'say' || st.phase === 'wait', all = this.cfg.rounds.length;
  this.inkMarks();
  R(ctx, 0, 0, W, H, '#050408'); ctx.drawImage(this.room(), 0, 0);       // an unshaken copy, so a kick never bares the edge
  ctx.save(); ctx.translate(shakeX(), shakeY());
  this.drawRoom(ctx); this.drawPaper(ctx); this.drawPens(ctx); this.drawLight(ctx);
  Weather.draw(ctx, 'dust', 0, G.t);
  this.drawGlass(ctx); this.drawVoice(ctx); FX.draw(ctx, 0);
  if (this.multT < 1.1 && polyMult(st) > 1) { const k = this.multT < 0.12 ? 1.6 - this.multT * 5 : 1; hudZoom(ctx, 38, 84, k, (a, c) => txt(ctx, 'x' + polyMult(st), a, c, 'big', maBlink(12) ? '#ffffff' : GOLD, { align: 'c', outline: '#3a0a12' })); }
  const step = st.phase === 'rest' && st.card === 'rules' ? ['A', 'B', ''][st.demo] : '', on = live && !REDUCED ? Math.round(Math.abs(Math.sin(G.t * 4)) * 1.4) : 0, lit = (k) => step === k || (this.hit.k === k && this.hit.t < 0.3);
  if (!st.done && this.noteT <= 0) { maPrompt(ctx, 'B', 'LIE', 31, 240 - on, lit('B')); maPrompt(ctx, 'A', 'TRUE', 446, 240 - on, lit('A')); this.drawSnips(ctx); }
  this.pops.draw(ctx, 0);
  ctx.restore();
  this.drawNote(ctx);
  if (this.cap && this.noteT <= 0) this.cap.draw(ctx);
  if (this.clean > 0 && st.done && this.noteT <= 0) txt(ctx, 'NOT ONE MISTAKE. +500', W / 2, 294, 'body', maBlink(8) ? '#ffffff' : GOLD, { align: 'c', outline: '#07060c' });
  drawHud(ctx, { hp: st.hp, maxHp: st.maxHp, score: ((G.run && G.run.score) || 0) + st.score, facts: maFactsFound(this.def), factsTotal: (this.def.facts || []).length, right: st.seen ? 'Q ' + clamp(st.kos + st.trues + (st.phase === 'act' || st.done || (st.phase === 'rest' && !st.card) ? 0 : 1), 1, all) + '/' + all : '' });
  this.drawLamps(ctx);
  if (this.cleared > 0) drawClear(ctx, this.cleared, [['FACTS', maFactsFound(this.def) + '/' + (this.def.facts || []).length], ['LIES CAUGHT', st.kos + '/' + this.cfg.rounds.filter((d) => d.lie).length], ['BEST STREAK', st.best], ['MISTAKES', st.slips], ['TIME', fmtTime(this.time)]]);
  if (G.paused) drawPauseMenu(ctx);
  if (this.card) this.card.draw(ctx);
};
// Every text of a level in its longest state, with the box it has to stay in: for the content check. None of it reaches the screen.
HOOKS.polyTexts = (def) => {
  const sc = new PolyScene(0), g = makeCanvas(W, H).getContext('2d'), was = [UI_LOG.on, UI_LOG.list];
  sc.setup(def, { hp: 3 });
  const st = sc.st, show = (o) => { Object.assign(st, o); sc.drawGlass(g); }, strip = (head, text) => { sc.note = sc.lines({ head: sc.says(head), text: text, wait: 0 }); sc.noteT = 1; sc.drawNote(g); };
  UI_LOG.on = true; UI_LOG.list = []; sc.endT = 9;
  [[9, 'rules', 0, 0], [9, 'rules', 0, 1], [9, 'rules', 0, 2], [2, 'set', 1, 2], [2, 'set', 2, 2], [2, 'again', 1, 2]].forEach((q) => show({ phase: 'rest', cur: -1, pt: q[0], card: q[1], wave: q[2], demo: q[3] }));
  def.poly.rounds.forEach((d, i) => { show({ phase: 'wait', cur: i, pt: 9, again: {} }); if (d.lie) { strip('caught', d.why); strip('fooled', d.why); } });
  ['doubted', 'kneed', 'late'].forEach((k) => strip(k, sc.says(k + 'Text')));
  show({ phase: 'think', cur: 0, again: { 0: 1 } }); show({ done: true });
  const out = UI_LOG.list;
  UI_LOG.on = was[0]; UI_LOG.list = was[1];
  return out;
};
