// ---------------------------------------------------------------------------
// STAMP levels. His desk at night. Papers ride in on a belt, one sentence each.
// A slams the REAL stamp on what happened, B feeds what he made up to the
// shredder. A wrong call costs a layer of foil and says why; a paper that was
// real after all comes back taped. Three piles with a breath between them.
// stepStamp is a pure function of its state, so the test bots can replay it.
// The same rules can wear another look: stamp.look names one of STAMP_LOOKS, and
// that module draws the place, the thing with the sentence and both verdicts.
// ---------------------------------------------------------------------------
const STAMP_IN = 0.36, STAMP_ACT = 0.4, STAMP_WHY = 3.4;             // seconds: sliding in, the verdict, reading why

// ---- the rules -------------------------------------------------------------------
function maSeeded(seed) { const st = { seed: seed | 0 }; return () => feedRng(st); }
function maShuffle(list, rnd) { for (let k = list.length - 1; k > 0; k--) { const j = Math.floor(rnd() * (k + 1)), t = list[k]; list[k] = list[j]; list[j] = t; } return list; }
// Three piles, each half his and half real, one fact in each, never three of a kind in a row.
function stampDeal(docs, rnd) {
  const real = [], fake = [], facts = [], n = docs.length, piles = [[], [], []];
  docs.forEach((d, i) => { if (!d.real) fake.push(i); else if (d.fact !== undefined) facts.push(i); else real.push(i); });
  const all = fake.length;
  maShuffle(real, rnd); maShuffle(fake, rnd);
  facts.forEach((f, k) => piles[k % 3].push(f));
  piles.forEach((p, w) => {
    const size = Math.floor((n + w) / 3), nf = w < 2 ? Math.min(fake.length, Math.round(size * all / n)) : fake.length;
    for (let k = 0; k < nf; k++) p.push(fake.pop());
    while (p.length < size && real.length) p.push(real.pop());
  });
  while (real.length) piles[2].push(real.pop());
  return piles.map((p) => stampOrder(p, docs, rnd));
}
function stampOrder(pile, docs, rnd) {
  const p = pile.slice();
  for (let k = 0; k < 40; k++) { maShuffle(p, rnd); if (!p.some((d, i) => i > 1 && docs[d].real === docs[p[i - 1]].real && docs[d].real === docs[p[i - 2]].real)) break; }
  return p;
}
function newStampState(def, hero, seed) {
  const docs = def.stamp.docs, rnd = maSeeded(seed);
  return { t: 0, seed: seed | 0, piles: stampDeal(docs, rnd), wave: 0, queue: [], phase: 'rest', pt: 0, restT: 3.6, cur: -1, limit: 1, left: 1, buf: '', call: '', why: null, seen: 0, answered: 0,
    hp: hero.hp, maxHp: hero.hp, streak: 0, best: 0, filed: 0, kos: 0, score: 0, hits: 0, slips: 0, deaths: 0, mark: { score: 0, filed: 0, kos: 0, answered: 0 }, taped: {}, begun: false, done: false, sim: false, ev: [] };
}
function emitP(st, name, a, b) { if (!st.sim) st.ev.push([name, a, b]); }
function stampMult(st) { return 1 + Math.min(3, Math.floor(st.streak / 3)); }
function stampPile(def, st) {                                          // a breath, then the next pile
  st.phase = 'rest'; st.pt = 0; st.cur = -1; st.queue = st.piles[st.wave].slice(); st.restT = st.wave === 0 && !st.deaths ? 3.6 : 2.1;
  st.mark = { score: st.score, filed: st.filed, kos: st.kos, answered: st.answered };
  emitP(st, 'pile', st.wave);
}
function stampNext(def, st) {
  if (!st.queue.length) {
    st.wave++;
    if (st.wave < st.piles.length) { stampPile(def, st); return; }
    st.wave = st.piles.length - 1; st.done = true; st.cur = -1;
    if (st.slips === 0) { st.score += 500; emitP(st, 'clean'); }
    emitP(st, 'done');
    return;
  }
  st.cur = st.queue.shift(); st.phase = 'in'; st.pt = 0; st.buf = '';
  const n = def.stamp.docs.length, k = Math.min(1, st.answered / n);
  st.limit = (3.7 + def.stamp.docs[st.cur].text.length * 0.052) * lerp(1.3, 0.82, k) * (st.seen === 0 ? 1.8 : 1);      // less time as the pile grows, and no hurry on the first
  st.left = st.limit; st.seen++;
  emitP(st, 'deal', st.cur);
}
function stampCall(def, st, key) {
  const d = def.stamp.docs[st.cur], right = key === 'a' ? !!d.real : !d.real;
  st.call = key;
  if (!right) { stampWrong(def, st, key === 'a' ? 'mine' : 'real'); return; }
  st.streak++; st.best = Math.max(st.best, st.streak); st.answered++;
  const pts = (100 + Math.round(60 * st.left / st.limit)) * stampMult(st);
  st.score += pts; st.phase = 'act'; st.pt = 0;
  if (key === 'a') { st.filed++; emitP(st, 'stamp', st.cur, pts); if (d.fact !== undefined) emitP(st, 'fact', d.fact); } else { st.kos++; emitP(st, 'shred', st.cur, pts); }
}
function stampWrong(def, st, kind) {
  st.hp--; st.hits++; st.slips++; st.streak = 0; st.phase = 'why'; st.pt = 0; st.why = kind;
  if (kind === 'mine') st.answered++; else { st.queue.push(st.cur); st.taped[st.cur] = kind === 'real'; }      // a real one, or one he let go by, comes round again
  emitP(st, 'wrong', kind, st.cur);
}
// inp: { a, b } pressed this step.
function stepStamp(def, st, inp, dt) {
  st.t += dt;
  if (st.done) return;
  if (!st.begun) { st.begun = true; stampPile(def, st); }
  st.pt += dt;
  const key = inp.a ? 'a' : (inp.b ? 'b' : '');
  if (st.phase === 'rest') { if (st.pt >= st.restT || (key && st.pt > 0.7)) stampNext(def, st); return; }
  if (st.phase === 'in') { if (key && st.pt > 0.14) st.buf = key; if (st.pt >= STAMP_IN) { st.phase = 'read'; st.pt = 0; } return; }
  if (st.phase === 'read') {
    const k = st.buf || key;
    st.buf = '';
    if (k) stampCall(def, st, k); else { st.left -= dt; if (st.left <= 0) { st.left = 0; st.call = ''; stampWrong(def, st, 'late'); } }
    return;
  }
  if (st.phase === 'act') { if (st.pt >= STAMP_ACT) stampNext(def, st); return; }
  if (st.pt < STAMP_WHY && !(key && st.pt > 0.8)) return;              // 'why': one line, read at his own pace
  if (st.hp > 0) { stampNext(def, st); return; }
  st.deaths++; st.hp = st.maxHp; st.streak = 0;                        // foil gone: this pile is dealt again, never a dead end
  st.score = st.mark.score; st.filed = st.mark.filed; st.kos = st.mark.kos; st.answered = st.mark.answered;
  st.piles[st.wave] = stampOrder(st.piles[st.wave], def.stamp.docs, maSeeded(st.seed + st.deaths * 977));
  emitP(st, 'lost');
  stampPile(def, st);
}
HOOKS.newStampState = newStampState; HOOKS.stepStamp = stepStamp; HOOKS.stampMult = stampMult;

// ---- other looks (the first is 16n_checkout.js) ----------------------------------------
// STAMP_LOOKS.name = { assets: [names], and its words: keys, says, pile, kos (see STAMP_DESK); enter(sc); make(sc) -> true once everything it draws
//   itself is there; on(sc, event) -> true if it has dealt with it; anim(sc, dt); draw(sc, ctx): the picture, without the counters }
const STAMP_LOOKS = {};
function stampLook(def) { return STAMP_LOOKS[def.stamp.look] || null; }
// ---- the desk ----------------------------------------------------------------------
LEVEL_MODES.stamp = (i) => ['stamp', new StampScene(i)];
const STAMP_DESK = { keys: [['A', 'STAMP IT. IT HAPPENED'], ['B', 'SHRED IT. I MADE IT UP']], pile: 'PILE', kos: 'THEORIES SHREDDED',
  says: { mine: ['NOT REAL. I WROTE THAT.', 'Nobody reported that.'], real: ['THAT ONE HAPPENED.', 'It is on the record. Taped up, back in the pile.'], late: ['TOO SLOW.', 'It went right by. It will come round again.'] } };
PAUSE_KEYS.stamp = STAMP_DESK.keys;
LEVEL_ASSETS.stamp = (def) => (stampLook(def) ? stampLook(def).assets : [stampDesk(def), 'stamp_parts']);
function stampDesk(def) { const c = def.stamp; return c.art || (/INBOX|ALERT|MAIL/.test((c.title || '') + ' ' + (def.name || '')) ? 'scene_desk_inbox' : 'scene_desk'); }
// Everybody stamps in his own sleeve: the blue towelling of the painting is mapped to the hero's colours once.
const STAMP_SLEEVE = { researcher: ['#0c1730', '#5c80bd'], lurker: ['#0a231d', '#4fa384'], reseller: ['#33240a', '#d9a93c'], spotter: ['#1a2412', '#7f9a5a'], unplugger: ['#0b0c14', '#575c78'], astronaut: ['#3d4352', '#eceff5'], patcher: ['#0e2546', '#5f9fe6'],
  cover: ['#1c1a24', '#7d7a90'], agronomist: ['#2a1d0e', '#b08a4e'], digger: ['#251a10', '#a5803f'], prepper: ['#1a2114', '#7a8a56'], hazmat: ['#3a3208', '#e6cf3e'], counter: ['#3f1a06', '#ef8a34'], canner: ['#30131a', '#c25a6e'] };
function stampSkin(id) {
  const key = 'stamp_parts@' + id, ramp = STAMP_SLEEVE[id], im = Assets.img('stamp_parts');
  if (MANIFEST.art[key]) return key;
  if (!ramp || !im) return 'stamp_parts';
  try {
    const c = makeCanvas(im.width, im.height), g = c.getContext('2d'), lo = hexRgb(ramp[0]), hi = hexRgb(ramp[1]);
    g.drawImage(im, 0, 0);
    const px = g.getImageData(0, 0, c.width, c.height), d = px.data;
    for (let i = 0; i < d.length; i += 4) {
      if (!d[i + 3] || d[i + 2] <= d[i] * 1.12) continue;
      const k = Math.min(1, (d[i] * 0.3 + d[i + 1] * 0.55 + d[i + 2] * 0.15) / 62);
      for (let q = 0; q < 3; q++) d[i + q] = lo[q] * (k < 0.25 ? k * 4 : 1) + (hi[q] - lo[q]) * k;
    }
    g.putImageData(px, 0, 0);
    Assets.got[key] = c; Assets.asked[key] = true; MANIFEST.art[key] = { w: c.width, h: c.height, m: MANIFEST.art.stamp_parts.m };
    return key;
  } catch (err) { return 'stamp_parts'; }
}
// A worn rubber mark: two frames, a word, and patches that never took the ink.
function maInk(word, col, font) {
  const f = font || 'big', w = txtW(word, f, 1) + 26, h = fontCap(f) + 18, c = makeCanvas(w, h), g = c.getContext('2d');
  R(g, 2, 0, w - 4, h, col); R(g, 0, 2, w, h - 4, col); g.clearRect(3, 3, w - 6, h - 6);
  R(g, 5, 5, w - 10, 1, col); R(g, 5, h - 6, w - 10, 1, col); R(g, 5, 5, 1, h - 10, col); R(g, w - 6, 5, 1, h - 10, col);
  txt(g, word, w / 2, 9, f, col, { align: 'c', sp: 1 });
  try {
    const im = g.getImageData(0, 0, w, h), d = im.data;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const n = hash01(x * 5 + y * 173 + w), b = Math.sin(x * 0.17 + 1) + Math.sin(y * 0.33 + x * 0.06) + Math.sin((x - y) * 0.09); if (n > 0.95 || (b > 1.5 && n > 0.5)) d[(y * w + x) * 4 + 3] = 0; }
    g.putImageData(im, 0, 0);
  } catch (err) { /* a clean mark will do */ }
  return c;
}
const STAMP_W = 244, STAMP_H = 146, STAMP_X = 240, STAMP_Y = 157;     // the sheet, and where its middle comes to rest
function stampText(sc, d) {                                          // the sentence, in the largest type that fits the sheet
  const inbox = sc.inbox, w = inbox ? 194 : 214, body = wrapTxt(d.text, 'body', w);
  return { lines: body, font: 'body', lh: body.length > 4 ? 18 : 20, x: inbox ? 25 : 15, w: w };
}
function stampBlank(sc) {                                           // an empty sheet
  if (sc.blank) return sc.blank;
  const c = sc.blank = makeCanvas(STAMP_W, STAMP_H), P = Assets.meta('stamp_parts').parts[sc.inbox ? 'fanfold' : 'sheet'];
  c.getContext('2d').drawImage(Assets.img('stamp_parts'), P[0], P[1], P[2], P[3], 0, 0, STAMP_W, STAMP_H);
  return c;
}
function stampSheet(sc, i) {                                         // the finished paper for document i
  if (sc.sheets[i]) return sc.sheets[i];
  const d = sc.cfg.docs[i], c = makeCanvas(STAMP_W, STAMP_H), g = c.getContext('2d'), v = i % 4, t = stampText(sc, d), no = ('0' + (i * 7 % 23 + 11)).slice(-2), P = Assets.meta('stamp_parts').parts[sc.inbox ? 'fanfold' : 'sheet'];
  g.save(); g.translate(STAMP_W / 2, STAMP_H / 2); g.scale(sc.inbox ? 1 : (v & 1 ? -1 : 1), sc.inbox ? 1 : (v & 2 ? -1 : 1)); g.drawImage(Assets.img('stamp_parts'), P[0], P[1], P[2], P[3], -STAMP_W / 2, -STAMP_H / 2, STAMP_W, STAMP_H); g.restore();
  g.globalCompositeOperation = 'source-atop'; g.globalAlpha = 0.13; R(g, 0, 0, STAMP_W, STAMP_H, sc.inbox ? '#1c2a20' : '#4a2c0c'); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';      // lamp light, not daylight
  const x = t.x, soft = sc.inbox ? '#355240' : '#6f5227', ink = '#17111f', top = sc.inbox ? 14 : 13;
  txt(g, (sc.cfg.title || 'FILE') + ' ' + no, x, top, 'ui', soft, { sp: 1 });
  R(g, x, top + 14, t.w, 1, soft); R(g, x, top + 16, t.w, 1, mixHex(soft, '#efe3c4', 0.55));
  if (sc.inbox) for (let k = 0; k < 3; k++) R(g, x + t.w - 22 + k * 8, top + 2, 6, 8, k < 2 ? '#b8323c' : '#d7c9a8'); else for (let k = 0; k < 14; k++) { const q = hash01(i * 9 + k); if (q > 0.3) R(g, x + t.w - 40 + k * 3, top, q > 0.7 ? 2 : 1, 10, soft); }
  para(g, t.lines, x, top + 25 + Math.max(0, Math.round((4 - t.lines.length) * 6)), t.w, t.font, ink, { lh: t.lh });
  return (sc.sheets[i] = { c: c, t: t, ty: top + 25 + Math.max(0, Math.round((4 - t.lines.length) * 6)) });
}

function StampScene(i) { this.i = i; }
StampScene.prototype.enter = function () {
  this.def = levelDef(this.i); this.cfg = this.def.stamp; this.art = stampDesk(this.def); this.inbox = this.art === 'scene_desk_inbox';
  this.st = newStampState(this.def, G.hero, (EPISODE.number * 40503 + this.i * 977) | 0);
  this.need = levelAssets(this.i); Assets.need(this.need); this.ok = false;
  this.acc = 0; this.time = 0; this.endT = 0; this.cleared = 0; this.card = null; this.cap = null; this.sheets = {}; this.bits = []; this.pops = maPops();
  this.fly = []; this.eat = null; this.stack = []; this.strips = []; this.heap = 0; this.heapT = 9; this.arm = { x: 420, y: 300, t: 9, down: 0 }; this.hand = null; this.sway = 0; this.swayV = 0; this.belt = 0; this.run = 0; this.lamp = 1; this.pendFact = null; this.said = 0; this.note = 0; this.tickN = 0; this.jingled = false; this.grind = 0; this.multT = 9; this.tie = 0;
  this.again = false; this.clean = 0;
  this.look = stampLook(this.def); this.says = this.look || STAMP_DESK; PAUSE_KEYS.stamp = this.says.keys;
  if (this.look) this.look.enter(this); else this.ink = maInk(this.cfg.yes || 'REAL', '#c41c30');
  G.paused = false; Post.set({ bloom: 0.1, vignette: 0.5 });                    // print has to stay print: hardly any bloom on white paper
  playSong(this.def.music || 'desk'); ambience(this.def.amb || null);
};
StampScene.prototype.leave = function () { Sound.rate = 1; };
StampScene.prototype.onEvent = function (e) {
  if (this.look && this.look.on(this, e)) return;
  const st = this.st, docs = this.cfg.docs, yes = { x: STAMP_X + 52, y: STAMP_Y + 34 };
  switch (e[0]) {
    case 'pile': sfx(e[1] ? 'select' : 'page'); if (this.said === 0) { maThink(this, 0, 'neutral'); this.said = 1; } else if (this.said === 1 && e[1] === 1) { maThink(this, 1, 'alarmed'); this.said = 2; }
      Sound.rate = 1 + 0.04 * e[1]; this.stack.length = Math.min(this.stack.length, st.filed); break;
    case 'deal': this.again = false; stampSheet(this, e[1]); sfx('page', { vol: 0.6, rate: 1.1 }); break;
    case 'stamp': {
      const m = stampMult(st);
      this.arm.t = 0; this.arm.hit = false; this.arm.i = e[1]; this.arm.pts = e[2]; this.arm.m = m; this.arm.good = true;
      break;
    }
    case 'fact': this.pendFact = e[1]; break;
    case 'shred': this.eat = { i: e[1], t: 0, pts: e[2], good: true, n: 0 }; this.hand = { t: 0 }; break;
    case 'wrong': this.why = e[1]; this.whyDoc = e[2];
      if (e[1] === 'mine') { this.arm.t = 0; this.arm.hit = false; this.arm.i = e[2]; this.arm.good = false; }
      else if (e[1] === 'real') { this.eat = { i: e[2], t: 0, good: false, n: 0 }; this.hand = { t: 0 }; } else this.sting();
      break;
    case 'lost': sfx('die'); kick(10, 0.6); Post.glitch(1, 0.8); flash(RED, 0.45, 0.4); this.stack.length = st.filed; this.heap = Math.min(this.heap, st.kos); this.again = true; break;
    case 'clean': this.clean = 2.6; break;
    case 'done': sfx('exit'); this.lamp = 1.3; break;
    default: break;
  }
};
StampScene.prototype.sting = function () {                             // the moment a wrong call lands
  sfx('hurt'); sfx('glitch', { vol: 0.8 }); Post.glitch(0.85, 0.4); flash(RED, 0.4, 0.22); kick(7, 0.35); this.swayV += 2; this.lamp = 0.2;
};
StampScene.prototype.slam = function () {                              // rubber meets paper
  const a = this.arm, x = STAMP_X + 52, y = STAMP_Y + 34, m = a.m || 1;
  a.hit = true; sfx('stamp', { rate: 1 + (m - 1) * 0.04 }); kick(5 + m, 0.2); hitStop(0.05); this.swayV += (a.good ? 2.6 : 3.4);
  fx('ink', x, y + 8, { n: 9 + m * 3, col: ['#c41c30', '#7d1424', '#e8556a'], pow: 0.9 }); fx('dust', x - 30, y + 18, { n: 5, dir: -1 }); fx('dust', x + 34, y + 18, { n: 5, dir: 1 });
  if (a.good) {
    this.pops.pop(x, y - 22, '+' + a.pts, GOLD); if (m > 1) { sfx('combo', { rate: 0.9 + m * 0.1, vol: 0.7 }); fx('gold', x, y, { n: 4 + m * 4 }); } this.multT = 0;
  } else this.sting();
};
StampScene.prototype.update = function (dt) {
  if (!this.ok && this.look && !this.look.make(this)) return;
  if (!maReady(this)) return;
  if (this.card) { if (!this.card.update(dt)) this.card = null; return; }
  const st = this.st;
  if (maPaused(st)) return;
  if (maFrozen(dt)) return;
  let pa = (G.press.a && !G.press.start && !G.tap) || (!!G.tap && G.tap.x >= W / 2 && G.tap.y > 24) || G.press.r, pb = G.press.b || (!!G.tap && G.tap.x < W / 2 && G.tap.y > 24) || G.press.l;
  this.acc = Math.min(this.acc + dt, 0.1);
  while (this.acc >= MA_DT - 1e-9) {
    this.acc -= MA_DT;
    stepStamp(this.def, st, { a: pa, b: pb }, MA_DT);
    pa = pb = false;
    for (let k = 0; k < st.ev.length; k++) this.onEvent(st.ev[k]);
    st.ev.length = 0;
    if (!st.done) this.time += MA_DT;
  }
  this.anim(dt);
  FX.step(dt); maStepBits(this.bits, dt); this.pops.step(dt);
  if (this.cap && !this.cap.update(dt)) this.cap = null;
  if (st.phase === 'read' && st.left < st.limit * 0.42) {               // the clock gets into his ears
    const n = Math.floor((st.limit * 0.42 - st.left) * (st.left < 1.2 ? 7 : 3.5));
    if (n !== this.tickN) { this.tickN = n; sfx('tick', { vol: 0.6, rate: 0.9 }); }
  }
  if (st.done) {
    this.endT += dt; this.tie = Math.min(1, this.endT / 0.7);
    if (!this.jingled && this.endT > 0.4) { this.jingled = true; stopSong(); playSong('clear'); }
    if (this.endT > 1.5) maClearStep(this, dt);
    if (this.endT > 8 || (G.press.a && this.cleared > 1.2)) maFinish(this);
  }
};
StampScene.prototype.anim = function (dt) {
  if (this.look) { this.look.anim(this, dt); return; }
  const st = this.st, a = this.arm, sliding = st.phase === 'in' || (st.phase === 'rest' && st.pt < 0.4);
  this.run += ((sliding || this.eat ? 1 : 0) - this.run) * Math.min(1, dt * 12);
  this.belt += this.run * dt * 640; if (this.run > 0.25) sfx('belt', { vol: this.run, rate: 1 + st.wave * 0.08 });
  this.swayV += (-this.sway * 46 - this.swayV * 3.2) * dt; this.sway += this.swayV * dt;                 // the lamp on its arm
  this.lamp += ((st.done ? 1.12 : 1) - this.lamp) * Math.min(1, dt * 5);
  if (this.multT < 9) this.multT += dt; if (this.heapT < 9) this.heapT += dt; if (this.clean > 0) this.clean -= dt; if (this.grind > 0) this.grind -= dt;
  // the right arm: hover, drop, press, lift
  a.t += dt;
  const tx = STAMP_X + 52, ty = STAMP_Y + 34, hx = st.phase === 'rest' || st.done ? 432 : 398, hy = (st.phase === 'rest' || st.done ? 300 : 270) + Math.sin(G.t * 2.1) * 2;
  if (a.t < 0.07) { const k = a.t / 0.07; a.x = lerp(hx, tx, k); a.y = lerp(hy, ty - 26, k * k); a.down = 0; }
  else if (a.t < 0.21) { if (!a.hit) this.slam(); a.x = tx; a.y = ty; a.down = 1; }
  else { a.down = 0; const k = Math.min(1, dt * 11); a.x += (hx - a.x) * k; a.y += (hy - a.y) * k; }
  if (a.hit && a.t >= 0.21 && a.good && a.i !== undefined) {                                           // stamped: off to the file
    const q = Assets.rect(this.art, 'file') || [374, 114, 106, 100], n = this.stack.length;
    this.fly.push({ i: a.i, t: 0, x1: q[0] + q[2] * 0.52 + (hash01(n * 3) - 0.5) * 10, y1: q[1] + q[3] * 0.5 - n * 1.5 + (hash01(n * 5) - 0.5) * 8, r: (hash01(n * 7) - 0.5) * 0.4, fact: this.pendFact }); this.pendFact = null; a.i = undefined; sfx('toss', { vol: 0.5 });
  }
  this.fly = this.fly.filter((f) => {
    f.t += dt;
    if (f.t < 0.3) return true;
    this.stack.push({ i: f.i, x: f.x1, y: f.y1, r: f.r }); sfx('page', { vol: 0.8 }); fx('dust', f.x1, f.y1 + 20, { n: 4 });
    if (f.fact !== null && f.fact !== undefined) this.card = uncoverFact(f.fact);
    return false;
  });
  // the shredder
  const e = this.eat;
  if (e) {
    e.t += dt;
    const slot = Assets.rect(this.art, 'shredder') || [59, 40, 16, 139];
    if (e.t > 0.13 && !e.on) { e.on = true; sfx('shred'); kick(3, 0.4); if (e.good) this.pops.pop(150, 92, '+' + e.pts, GOLD); this.multT = stampMult(st) > 1 && e.good ? 0 : this.multT; if (!e.good) this.sting(); }
    if (e.t > 0.13) {
      this.grind = 0.1; const n = Math.floor(e.t * 34);
      if (n !== e.n) { e.n = n; fx('paper', slot[0] + 8, slot[1] + hash01(n) * slot[3], { n: 1, pow: 0.7, dir: 1 }); if (e.good || n % 3 === 0) this.strips.push({ k: n % 5, x: 20 + hash01(n * 3) * 62, y: 212, vx: (hash01(n * 5) - 0.5) * 40, vy: 30 + hash01(n) * 50, r: hash01(n * 9) * 6, vr: (hash01(n * 11) - 0.5) * 12 }); }
    }
    if (e.good && e.t > 0.72) { this.eat = null; this.heap++; this.heapT = 0; } else if (!e.good && e.t > 0.75) this.eat = null;
  }
  const fl = Assets.rect(this.art, 'floor') || [0, 226, 100, 94];
  this.strips = this.strips.filter((s) => { s.vy += 420 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.r += s.vr * dt; return s.y < fl[1] + fl[3] - 18; });
  if (this.hand) { this.hand.t += dt; if (this.hand.t > 0.6) this.hand = null; }
};

// ---- the picture -------------------------------------------------------------------
function stampBlit(g, c, cx, cy, s, r, a) {                            // a sheet about its middle, with a hard shadow
  const w = c.width, h = c.height, ga = g.globalAlpha;
  g.save(); g.translate(Math.round(cx), Math.round(cy)); if (r) g.rotate(r); if (s !== 1) g.scale(s, s);
  g.globalAlpha = ga * 0.42 * (a === undefined ? 1 : a); R(g, -w / 2 + 5, -h / 2 + 7, w - 2, h - 2, '#04030a');
  g.globalAlpha = ga * (a === undefined ? 1 : a); g.drawImage(c, -w / 2, -h / 2); g.restore(); g.globalAlpha = ga;
}
StampScene.prototype.marked = function (g, i, s) { const c = this.ink, k = s || 1; g.save(); g.translate(STAMP_X + 52, STAMP_Y + 34); g.rotate(-0.14); g.scale(k, k); g.globalAlpha = 0.9; g.drawImage(c, -c.width / 2, -c.height / 2); g.restore(); };
StampScene.prototype.drawRoom = function (g) {
  const B = Assets.rect(this.art, 'belt') || [130, 34, 214, 286], im = Assets.img(this.art), S0 = Assets.rect(this.art, 'shredder') || [59, 40, 16, 139], M = Assets.meta(this.art) || {};
  if (!im) { R(g, 0, 0, W, H, '#1a130e'); return; }
  g.drawImage(im, 0, 0);
  const off = Math.round(mod(this.belt, 15));
  if (this.run > 0.04 && off) g.drawImage(im, B[0] + 4, B[1], B[2] - 8, B[3] - off, B[0] + 4, B[1] + off, B[2] - 8, B[3] - off);
  (M.leds || []).forEach((q, k) => { if (!REDUCED && hash01(k * 5 + Math.floor(G.t * 4 + k)) > 0.6) R(g, q[0], q[1], q[2], q[3], '#0c1712'); });
  // the machine shakes while it eats, its teeth turn, its lamp goes red
  if (this.grind > 0) {
    const jx = maBlink(40) ? 1 : -1, jy = maBlink(27) ? 1 : 0;
    g.drawImage(im, 0, 26, 104, 194, jx, 26 + jy, 104, 194);
    R(g, S0[0], S0[1], S0[2], S0[3], '#0a0810');
    for (let y = 0; y < S0[3]; y += 4) { const p = (y / 4 + Math.floor(G.t * 40)) % 3; R(g, S0[0] + 2 + p * 2, S0[1] + y, 7, 2, p ? '#6f7486' : '#c9cedc'); R(g, S0[0] + S0[2] - 6 - p, S0[1] + y + 2, 4, 1, '#3d4152'); }
  }
  const L = M.led;
  if (L) { const c = this.grind > 0 ? RED : GREEN; R(g, L[0] - 2, L[1] - 2, 5, 5, c); R(g, L[0] - 1, L[1] - 2, 2, 2, '#ffffff'); }
};
StampScene.prototype.drawSide = function (g) {                         // the file on the right, the floor on the left
  const f = this.inbox ? 0.35 : 0.43;
  this.stack.forEach((q) => {
    const s = stampSheet(this, q.i);
    if (!s.mini) {
      const w = Math.round(STAMP_W * f), h = Math.round(STAMP_H * f), m = makeCanvas(w, h), c = m.getContext('2d');
      c.imageSmoothingEnabled = true; c.drawImage(s.c, 0, 0, w, h); c.translate((STAMP_W / 2 + 52) * f, (STAMP_H / 2 + 34) * f); c.rotate(-0.14); c.scale(f, f); c.drawImage(this.ink, -this.ink.width / 2, -this.ink.height / 2); s.mini = m;
    }
    stampBlit(g, s.mini, q.x, q.y, 1, q.r);
  });
  if (this.tie > 0 && this.stack.length) {                             // case closed: tied up in red string, with a bow
    const q = Assets.rect(this.art, 'file') || [374, 114, 106, 100], x0 = q[0] - 4, x1 = Math.min(W + 4, q[0] + q[2] + 4), y0 = q[1] - 4, y1 = q[1] + q[3] + 4, mx = Math.round(Math.min(W - 40, q[0] + q[2] / 2)), my = Math.round(q[1] + q[3] / 2), k = this.tie;
    g.globalAlpha = 0.4; R(g, x0, my + 4, Math.round((x1 - x0) * Math.min(1, k * 2)), 3, '#05030a'); if (k > 0.5) R(g, mx + 3, y0, 3, Math.round((y1 - y0) * (k - 0.5) * 2), '#05030a'); g.globalAlpha = 1;
    rope(g, x0, my, lerp(x0, x1, Math.min(1, k * 2)), my, 2, RED, 2); if (k > 0.5) { const y = lerp(y0, y1, (k - 0.5) * 2); for (let j = 0; j < 3; j++) line(g, mx + j, y0, mx + j, y, j === 1 ? RED : '#7d1424'); }
    if (k >= 1) { for (let s = -1; s < 2; s += 2) { g.strokeStyle = '#7d1424'; g.lineWidth = 4; g.beginPath(); g.ellipse(mx + 1 + s * 9, my - 3, 9, 5, s * -0.35, 0, 6.3); g.stroke(); g.strokeStyle = RED; g.lineWidth = 2; g.beginPath(); g.ellipse(mx + 1 + s * 9, my - 4, 9, 5, s * -0.35, 0, 6.3); g.stroke(); rope(g, mx + 1, my + 1, mx + 1 + s * 13, my + 17, 3, RED, 2); } R(g, mx - 2, my - 3, 7, 6, '#7d1424'); R(g, mx - 2, my - 4, 6, 5, '#ff6a78'); }
  }
  const fl = Assets.rect(this.art, 'floor') || [0, 226, 100, 94], n = this.heap;
  if (n > 0) { const k = this.heapT < 0.16 ? 1 + 0.16 * (1 - this.heapT / 0.16) : 1; drawPart(g, 'stamp_parts', n > 4 ? 'heap3' : (n > 2 ? 'heap2' : 'heap1'), fl[0] + 52, fl[1] + fl[3] - 8, k === 1 ? null : { sy: k, sx: 2 - k }); if (n > 6) drawPart(g, 'stamp_parts', 'heap1', fl[0] + 84, fl[1] + fl[3] - 3, { flip: true }); }
  this.strips.forEach((s) => drawPart(g, 'stamp_parts', 'strip' + s.k, s.x, s.y, { rot: s.r }));
};
StampScene.prototype.drawPaper = function (g) {
  const st = this.st, top = this.inbox ? 61 : 0;
  g.save(); g.beginPath(); g.rect(0, top, W, H - top); g.clip();
  if (st.phase === 'rest' && !st.done) this.drawNote(g);
  const i = st.cur;
  if (i >= 0 && !st.done && (st.phase === 'in' || st.phase === 'read' || st.phase === 'act' || st.phase === 'why') && !(this.eat && this.eat.i === i) && !(st.phase === 'act' && this.arm.i === undefined)) {
    const s = stampSheet(this, i), k = st.phase === 'in' ? 1 - Math.pow(1 - clamp(st.pt / STAMP_IN, 0, 1), 3) : 1, late = st.phase === 'read' && st.left < st.limit * 0.3;
    const j = late && !REDUCED ? (maBlink(22) ? 1 : 0) : 0, y = lerp(-86, STAMP_Y, k) + (this.arm.down ? 2 : 0), out = st.phase === 'why' ? clamp((st.pt - (STAMP_WHY - 0.24)) / 0.24, 0, 1) : 0;
    stampBlit(g, s.c, STAMP_X + j, y + out * 190, 1, k < 0.96 ? (1 - k) * -0.09 : 0);
    if (st.phase !== 'in') this.drawTell(g, i, s);
    if (!this.arm.down && ((st.phase === 'act' && this.arm.hit && this.arm.i === i) || (st.phase === 'why' && this.why === 'mine' && this.arm.hit))) this.marked(g, i);
    if (st.taped[i]) this.drawTape(g, y);
    if (st.phase === 'why' && this.why === 'mine' && this.arm.hit) this.drawMine(g, s);
  }
  g.restore();
  this.fly.forEach((f) => {                                           // from the belt to the file, end over end
    const k = ease(f.t / 0.3), s = stampSheet(this, f.i), x = lerp(STAMP_X, f.x1, k), y = lerp(STAMP_Y, f.y1, k) - Math.sin(k * Math.PI) * 46;
    if (!s.done) { s.done = makeCanvas(STAMP_W, STAMP_H); const h = s.done.getContext('2d'); h.drawImage(s.c, 0, 0); h.save(); h.translate(STAMP_W / 2 + 52, STAMP_H / 2 + 34); h.rotate(-0.14); h.drawImage(this.ink, -this.ink.width / 2, -this.ink.height / 2); h.restore(); }
    stampBlit(g, s.done, x, y, lerp(1, this.inbox ? 0.35 : 0.43, k), f.r + (1 - k) * -0.3 * Math.sin(k * 3));
  });
};
StampScene.prototype.drawEat = function (g) {                          // dragged to the slot; what crosses the teeth is gone
  const e = this.eat;
  if (!e) return;
  const S0 = Assets.rect(this.art, 'shredder') || [59, 40, 16, 139], s = stampSheet(this, e.i), slot = S0[0] + 6, cy = S0[1] + S0[3] / 2 + 2, k = clamp((e.t - 0.06) / 0.62, 0, 1), jam = !e.good;
  let x = lerp(STAMP_X, slot - STAMP_W / 2, k * k * (2 - k)), y = lerp(STAMP_Y, cy, ease(k * 2.4));
  if (jam) { const q = e.t < 0.36 ? ease(e.t / 0.36) : 1 - ease((e.t - 0.36) / 0.3); x = lerp(STAMP_X, slot + 96, q); y = lerp(STAMP_Y, cy + 12, q); }
  g.save(); g.beginPath(); g.rect(slot, 24, W, H); g.clip();
  stampBlit(g, s.c, x + (this.grind > 0 && maBlink(36) ? 1 : 0), y, 1, jam ? 0 : -0.03 * Math.sin(k * 3));
  g.restore();
  if (x - STAMP_W / 2 < slot) for (let q = 0; q < 9; q++) R(g, slot - 1, y - 66 + q * 16 + (maBlink(30) ? 2 : 0), 3, 9, '#fffaf0');     // the bite line
};
StampScene.prototype.drawTell = function (g, i, s) {                   // stare long enough and he knows his own hand
  const st = this.st, d = this.cfg.docs[i];
  if (st.phase !== 'read' || d.real) return;
  const k = clamp((0.46 - st.left / st.limit) / 0.3, 0, 1), x0 = STAMP_X - STAMP_W / 2 + s.t.x, y0 = STAMP_Y - STAMP_H / 2 + s.ty;
  if (k <= 0) return;
  g.fillStyle = '#e0263c';
  s.t.lines.forEach((l, q) => { const w = txtW(l, s.t.font), n = Math.round(w * clamp(k * s.t.lines.length - q, 0, 1)); for (let x = 0; x < n; x += 2) g.fillRect(x0 + x, y0 + q * s.t.lh + 16 + Math.round(Math.sin(x * 0.21 + q) * 1.2), 3, 2); });
  if (k > 0.7) txt(g, 'MINE?', STAMP_X + 112, STAMP_Y + 46, 'hand', '#e0263c', { align: 'r' });
};
StampScene.prototype.drawMine = function (g, s) {                      // the verdict was wrong: the type turns into his marker
  const x0 = STAMP_X - STAMP_W / 2 + s.t.x, y0 = STAMP_Y - STAMP_H / 2 + s.ty, n = Math.round(this.st.pt * 90);
  para(g, s.t.lines, x0, y0, s.t.w, s.t.font, '#e0263c', { lh: s.t.lh, n: n });
};
StampScene.prototype.drawTape = function (g, y) {                      // it was real; it has been through the teeth and back
  const x = STAMP_X - STAMP_W / 2, t = y - STAMP_H / 2;
  for (let k = 0; k < 4; k++) { const yy = t + 18 + k * 32; g.globalAlpha = 0.5; R(g, x + 1, yy + 6, 76, 1, '#6a5636'); g.globalAlpha = 0.6; R(g, x + 10 + (k % 2) * 22, yy, 34, 13, '#e6d79a'); g.globalAlpha = 0.45; R(g, x + 10 + (k % 2) * 22, yy, 34, 1, '#fffbe0'); }
  g.globalAlpha = 1;
};
// His two rules, in marker, n letters of them. The signal level opens with the same card.
function stampRule(g, x, y, n) {
  keycap(g, 'A', x, y + 28); txt(g, 'IT HAPPENED.', x + 26, y + 24, 'hand', '#1b1526', { n: n });
  keycap(g, 'B', x, y + 74); txt(g, 'I MADE IT UP.', x + 26, y + 70, 'hand', '#d81f38', { n: Math.max(0, n - 14) });
}
StampScene.prototype.drawNote = function (g) {                         // between piles: his own note to himself, in marker
  const st = this.st, inn = clamp(st.pt / 0.4, 0, 1), out = clamp((st.pt - (st.restT - 0.25)) / 0.25, 0, 1), y = lerp(-90, STAMP_Y, 1 - Math.pow(1 - inn, 3)) + out * out * 260, first = st.wave === 0 && !st.deaths;
  stampBlit(g, stampBlank(this), STAMP_X, y, 1, 0);
  const l = STAMP_X - 100, n = Math.max(0, Math.round((st.pt - 0.35) * 46)), t = Math.round(y - STAMP_H / 2), red = '#d81f38', head = first ? '' : (this.again ? 'AGAIN.' : 'PILE ' + (st.wave + 1) + ' OF ' + st.piles.length);
  if (first) {
    stampRule(g, l, t, n);
  } else { txt(g, head, STAMP_X, t + 32, 'scrawl', red, { align: 'c', n: n }); txt(g, st.why && this.again ? 'SAME PILE.' : (st.wave > 1 ? 'LAST ONE.' : 'FASTER.'), STAMP_X, t + 84, 'hand', '#1b1526', { align: 'c', n: Math.max(0, n - 10) }); }
};
StampScene.prototype.drawFuse = function (g) {                         // the time left: a red string burning toward him
  const st = this.st;
  if (st.phase !== 'read' && st.phase !== 'in') return;
  const k = st.left / st.limit, x = STAMP_X - 118, y = STAMP_Y + STAMP_H / 2 + 9, w = 236, n = Math.round(w * k), hot = k < 0.3;
  g.globalAlpha = 0.55; R(g, x - 4, y - 4, w + 8, 10, '#05040a'); g.globalAlpha = 0.5; for (let q = 0; q < w; q += 5) R(g, x + q, y + 1, 2, 1, '#5a4a44'); g.globalAlpha = 1;
  for (let q = 0; q < n; q += 2) { const d = Math.round(Math.sin(q * 0.16 + 1) * 1.2); R(g, x + q, y + d, 2, 3, hot && maBlink(9) ? '#ff8b96' : ((q >> 2) & 1 ? '#ff3b4e' : '#c41c30')); R(g, x + q, y + d + 2, 2, 1, '#7d1424'); }
  if (st.phase === 'read') { glow(g, x + n, y + 1, hot ? 34 : 24, '#ffb347', 0.75); R(g, x + n - 1, y - 1, 4, 4, '#fff6c8'); if (maBlink(18)) fx('spark', x + n, y + 1, { n: 1, pow: 0.45 }); }
};
StampScene.prototype.drawArms = function (g) {
  const a = this.arm, k = this.skin || (this.skin = stampSkin(G.hero.id)), h = this.hand;
  if (h) {                                                             // the left hand sweeps the sheet away
    const q = h.t < 0.08 ? h.t / 0.08 : 1, m = ease((h.t - 0.08) / 0.3), o = clamp((h.t - 0.38) / 0.2, 0, 1), x = lerp(lerp(-70, 168, q), 96, m) - o * 190, y = lerp(lerp(330, 186, q), 142, m) + o * 150;
    drawPart(g, k, 'hand', x + 7, y + 10, { sil: '#05030a', a: 0.35 }); drawPart(g, k, 'hand', x, y);
  }
  const d = a.down ? 3 : 14;
  drawPart(g, k, a.down ? 'arm_down' : 'arm_up', a.x + d, a.y + d + 2, { sil: '#05030a', a: a.down ? 0.45 : 0.28 }); drawPart(g, k, a.down ? 'arm_down' : 'arm_up', a.x, a.y);
};
StampScene.prototype.drawLight = function (g) {
  const M = Assets.meta(this.art) || {}, l = (M.lamps && M.lamps[0]) || [240, 40, '#ffc46a'], sx = REDUCED ? 0 : this.sway * 34, f = this.lamp * (REDUCED ? 1 : 0.97 + 0.03 * Math.sin(G.t * 13) * hash01(Math.floor(G.t * 8))), st = this.st, m = stampMult(st), hot = st.phase === 'read' && st.left < st.limit * 0.3;
  Light.begin(this.inbox ? '#66807c' : '#6c6a8e');
  const c = this.inbox ? '#d8ffe8' : (hot ? '#ffcfae' : '#ffedcf');
  Light.point(240 + sx, 132, 270, c, 0.95 * f); Light.point(240 + sx * 1.4, 160, 200, c, 0.75 * f); Light.point(428, 160, 100, this.inbox ? '#8fd8ff' : '#ffd9a0', 0.4 * f); if (this.grind > 0) Light.point(60, 120, 120, '#ff5a5a', 0.7);
  if (m > 1) Light.point(240, 157, 240, '#ffd98a', 0.12 * m);
  maLightEnd(g);
  glow(g, l[0] + sx * 0.4, l[1] - 8, 64, l[2], 0.3 * f); maAdd(g, (this.inbox ? 0.05 : 0.09) * f, () => g.drawImage(maBeam(250, 190, l[2]), Math.round(115 + sx), l[1] - 4));
};
StampScene.prototype.draw = function (ctx) {
  if (!this.ok) { drawBuffering(ctx, this.need); return; }
  if (this.look) this.look.draw(this, ctx); else this.drawDesk(ctx);
  this.drawOver(ctx);
};
StampScene.prototype.drawDesk = function (ctx) {
  const st = this.st;
  R(ctx, 0, 0, W, H, '#050408'); drawImg(ctx, this.art, 0, 0);            // an unshaken copy, so a kick never bares the edge
  ctx.save(); ctx.translate(shakeX(), shakeY());
  this.drawRoom(ctx); this.drawSide(ctx); this.drawPaper(ctx); this.drawEat(ctx);
  if (!this.inbox) this.drawLamp(ctx);
  this.drawArms(ctx); this.drawLight(ctx);
  Weather.draw(ctx, 'dust', 0, G.t);
  this.drawFuse(ctx); maDrawBits(ctx, this.bits); FX.draw(ctx, 0);
  if (this.multT < 1.1 && stampMult(st) > 1) { const k = this.multT < 0.12 ? 1.6 - this.multT * 5 : 1; txt(ctx, 'x' + stampMult(st), STAMP_X + 150, 52 - Math.round((k - 1) * 10), 'big', maBlink(12) ? '#ffffff' : GOLD, { outline: '#3a0a12' }); }
  this.pops.draw(ctx, 0);
  const on = (st.phase === 'read' || st.phase === 'in') && !REDUCED ? Math.round(Math.abs(Math.sin(G.t * 4)) * 1.4) : 0;
  maPrompt(ctx, 'B', this.cfg.no || 'SHRED', 52, 199 - on); maPrompt(ctx, 'A', this.cfg.yes || 'REAL', 430, 223 - on);
  ctx.restore();
};
StampScene.prototype.drawOver = function (ctx) {                       // the words and counters, the same over every look
  const st = this.st, P = this.says;
  if (st.phase === 'why' && !st.done) this.drawWhy(ctx); else if (this.cap) this.cap.draw(ctx);
  if (this.clean > 0 && st.done) txt(ctx, 'NOT ONE MISTAKE. +500', W / 2, 60, 'body', maBlink(8) ? '#ffffff' : GOLD, { align: 'c', outline: '#07060c' });
  drawHud(ctx, { hp: st.hp, maxHp: st.maxHp, score: ((G.run && G.run.score) || 0) + st.score, time: this.time, facts: maFactsFound(this.def), factsTotal: (this.def.facts || []).length, right: P.pile + ' ' + (st.wave + 1) + '/' + st.piles.length });
  if (this.cleared > 0) drawClear(ctx, this.cleared, [['FACTS', maFactsFound(this.def) + '/' + (this.def.facts || []).length], [P.kos, st.kos + '/' + this.cfg.docs.filter((d) => !d.real).length], ['BEST STREAK', st.best], ['MISTAKES', st.slips], ['TIME', fmtTime(this.time)]]);
  if (G.paused) drawPauseMenu(ctx);
  if (this.card) this.card.draw(ctx);
};
StampScene.prototype.drawLamp = function (g) {                         // the shade hangs over the belt, so papers pass beneath it
  const im = Assets.img(this.art);
  if (!im) return;
  if (!this.shade) {
    const c = this.shade = makeCanvas(200, 40), q = c.getContext('2d');
    q.save(); q.beginPath(); q.ellipse(235.5 - 136, 3, 94, 31.5, 0, 0, 6.2832); q.clip(); q.drawImage(im, 136, 0, 200, 40, 0, 0, 200, 40); q.restore();
  }
  g.globalAlpha = 0.4; g.drawImage(Assets.tint.shadeS || (Assets.tint.shadeS = (() => { const c = makeCanvas(200, 40), q = c.getContext('2d'); q.drawImage(this.shade, 0, 0); q.globalCompositeOperation = 'source-in'; R(q, 0, 0, 200, 40, '#05030a'); return c; })()), 136, 9); g.globalAlpha = 1;
  g.drawImage(this.shade, 136, 0);
};
StampScene.prototype.drawWhy = function (g) {                          // one line, and whose fault it was
  const st = this.st, k = ease(clamp((st.pt - 0.12) / 0.18, 0, 1)), d = this.cfg.docs[st.cur], x = 34, w = W - 68, y = Math.round(lerp(H + 6, 250, k));
  const w2 = this.says.says[this.why], head = w2[0], text = (this.why === 'mine' && d && d.why) || w2[1];
  const lines = wrapTxt(text, 'body', w - 28);
  panel(g, x, y, w, 26 + lines.length * 19, 'alert');
  txt(g, head, x + 14, y + 8, 'ui', '#ff8b96', { sp: 1 }); para(g, lines, x + 14, y + 23, w - 28, 'body', PAPER);
  if (st.pt > 0.9 && maBlink(2.5)) prompts(g, [['A', 'OK']], x + w - 10, y + 5, 'r');
};
