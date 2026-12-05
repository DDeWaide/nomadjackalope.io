// ---------------------------------------------------------------------------
// DEDUCE levels. The evidence board: real records and his own theories pinned
// side by side. String the real ones in the order they happened (A) and tear
// the theories down (B). A wrong move costs yarn; run out and the string comes
// down (torn theories stay torn). The state is pure so the test bot can solve it.
// ---------------------------------------------------------------------------
const DED_W = 72, DED_H = 24, DED_X = [6, 84, 162], DED_Y = [26, 52, 78];

function dedRng(seed) {
  let s = seed | 0;
  return function () {
    s = (s + 0x6D2B79F5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function newDeduceState(def, hero, seed) {
  const d = def.deduce, rnd = dedRng(seed), ids = d.cards.map((c) => c.id);
  let order = ids.map((c, k) => k);
  for (let tries = 0; tries < 30; tries++) {                // shuffle, but never leave the story in reading order
    order = ids.map((c, k) => k);
    for (let k = order.length - 1; k > 0; k--) { const j = Math.floor(rnd() * (k + 1)); const tmp = order[k]; order[k] = order[j]; order[j] = tmp; }
    const pos = d.chain.map((id) => order.indexOf(ids.indexOf(id)));
    if (pos.some((p, k) => k > 0 && p < pos[k - 1])) break;
  }
  const cards = order.map((ci, slot) => {
    const c = d.cards[ci];
    return { id: c.id, head: c.head, text: c.text, debunk: c.debunk || '', real: d.chain.indexOf(c.id) >= 0, slot: slot,
      state: 'open', n: 0, jx: Math.round((rnd() - 0.5) * 4), jy: Math.round((rnd() - 0.5) * 3) };
  });
  return { t: 0, cards: cards, chain: d.chain.slice(), next: 0, cur: 0, hp: hero.hp, maxHp: hero.hp,
    score: 0, kos: 0, deaths: 0, hits: 0, slips: 0, done: false, sim: false, ev: [], note: null };
}
function emitD(st, name, a, b) { if (!st.sim) st.ev.push([name, a, b]); }
function dedOpenTheories(st) { return st.cards.filter((c) => !c.real && c.state === 'open').length; }
function dedCardXY(c) { return { x: DED_X[c.slot % 3] + c.jx, y: DED_Y[(c.slot / 3) | 0] + c.jy }; }
function dedSlotAt(x, y) {
  for (let s = 0; s < 9; s++) {
    const cx = DED_X[s % 3], cy = DED_Y[(s / 3) | 0];
    if (x >= cx - 2 && x < cx + DED_W + 2 && y >= cy - 2 && y < cy + DED_H + 2) return s;
  }
  return -1;
}
function dedHurt(st) {
  st.hp--; st.hits++; st.slips++;
  emitD(st, 'hurt', st.cur);
  if (st.hp > 0) return;
  st.deaths++; st.hp = st.maxHp; st.next = 0;               // the yarn tangles: the string comes down
  st.cards.forEach((c) => { if (c.state === 'strung') { c.state = 'open'; c.n = 0; } });
  st.note = { kind: 'bad', head: 'THE YARN TANGLED', text: 'EVERYTHING COMES OFF THE STRING. THE TORN ONES STAY TORN.' };
  emitD(st, 'tangle');
}
function dedCheckDone(def, st) {
  if (st.next < st.chain.length) return;
  if (dedOpenTheories(st) > 0) {
    st.note = { kind: 'info', head: 'THE STRING IS DONE', text: 'NOW TEAR DOWN WHAT IS NOT EVIDENCE. B TEARS A CARD DOWN.' };
    return;
  }
  st.done = true;
  if (st.slips === 0) { st.score += 500; emitD(st, 'clean'); }
  emitD(st, 'done');
}
// act: 'l', 'r', 'a' (string it), 'b' (tear it down), or a slot number to point at.
function dedAct(def, st, act) {
  if (st.done) return;
  const n = st.cards.length;
  if (typeof act === 'number') { if (act !== st.cur) { st.cur = act; st.note = null; emitD(st, 'move'); } return; }
  if (act === 'l' || act === 'r') { st.cur = (st.cur + (act === 'l' ? n - 1 : 1)) % n; st.note = null; emitD(st, 'move'); return; }
  const c = st.cards[st.cur];
  if (c.state !== 'open') {
    st.note = { kind: 'info', head: c.state === 'strung' ? 'ALREADY ON THE STRING' : 'ALREADY TORN DOWN', text: 'PICK ANOTHER CARD WITH < >.' };
    emitD(st, 'nope'); return;
  }
  if (act === 'a') {
    if (!c.real) {                                          // stringing a theory: it falls apart, and so do you
      c.state = 'torn';
      st.note = { kind: 'bad', head: 'THAT IS NOT EVIDENCE', text: c.debunk };
      dedHurt(st);
      dedCheckDone(def, st);
      return;
    }
    const k = st.chain.indexOf(c.id), early = k - st.next;
    if (early > 0) {
      st.note = { kind: 'bad', head: 'TOO SOON', text: st.next === 0 ? 'START WITH THE THING ITSELF.' :
        (early === 1 ? 'ONE THING HAPPENED BEFORE THIS.' : early + ' THINGS HAPPENED BEFORE THIS.') };
      dedHurt(st); return;
    }
    c.state = 'strung'; st.next++; c.n = st.next; st.score += 200;
    st.note = { kind: 'good', head: 'STRUNG #' + c.n, text: c.text };
    emitD(st, 'strung', st.cur);
    const fi = (def.deduce.factAt || {})[c.id];
    if (fi !== undefined) emitD(st, 'fact', fi);
    dedCheckDone(def, st);
    return;
  }
  if (act === 'b') {
    if (c.real) {
      st.note = { kind: 'bad', head: 'THAT ONE IS REAL', text: 'IT STAYS ON THE BOARD. STRING IT WITH A.' };
      dedHurt(st); return;
    }
    c.state = 'torn'; st.kos++; st.score += 150;
    st.note = { kind: 'good', head: 'DEBUNKED', text: c.debunk };
    emitD(st, 'torn', st.cur);
    dedCheckDone(def, st);
  }
}

function DeduceScene(i) { this.i = i; }
DeduceScene.prototype.enter = function () {
  this.def = EPISODE.stages[this.i];
  this.st = newDeduceState(this.def, G.hero, (EPISODE.number * 2654435761 + this.i * 40503) | 0);
  this.time = 0; this.endT = 0; this.pops = []; this.msg = null; this.card = null; this.jingled = false;
  this.said = 0; this.toast = null; this.noteT = 0;
  G.paused = false;
  this.think(0);
  playSong(this.def.music || 'deduce');
};
DeduceScene.prototype.think = function (k) {
  const th = this.def.deduce.thoughts || [];
  if (th[k]) { this.toast = { typer: new Typer(th[k], 31, 44, 'blip'), life: 0 }; this.said = k + 1; }
};
DeduceScene.prototype.pop = function (x, y, text, col) { this.pops.push({ x: x, y: y, t: 0, text: text, col: col }); };
DeduceScene.prototype.onEvent = function (e) {
  const st = this.st, c = typeof e[1] === 'number' ? st.cards[e[1]] : null, xy = c ? dedCardXY(c) : null;
  switch (e[0]) {
    case 'move': sfx('move'); break;
    case 'nope': sfx('bump'); break;
    case 'strung': sfx('string'); sfx('clue'); burst(xy.x + DED_W / 2, xy.y + 3, 10, ['#e02f3f', '#ffffff'], 50, 0.45, 0); this.pop(xy.x + DED_W / 2, xy.y + 4, '+200', '#f2c230'); break;
    case 'torn': sfx('poof'); burst(xy.x + DED_W / 2, xy.y + 11, 14, ['#ece6d2', '#b9b09a', '#e02f3f'], 70, 0.5); this.pop(xy.x + DED_W / 2, xy.y + 4, 'DEBUNKED +150', '#7ed957'); break;
    case 'hurt': sfx('hurt'); G.shake = 0.3; if (xy) burst(xy.x + DED_W / 2, xy.y + 11, 8, ['#e02f3f', '#ffffff'], 60, 0.4); break;
    case 'tangle': sfx('die'); G.shake = 0.6; this.msg = { text: 'THE YARN TANGLED. STRING IT AGAIN.', t: 2.4 }; break;
    case 'fact': this.card = uncoverFact(e[1]); break;
    case 'clean': this.msg = { text: 'NO MISTAKES. +500', t: 2.4 }; break;
    case 'done': sfx('exit'); break;
    default: break;
  }
};
DeduceScene.prototype.finish = function () {
  const r = G.run, st = this.st;
  r.deaths += st.deaths; r.kos += st.kos; r.hits += st.hits; r.time += this.time; r.score += st.score;
  nextLevel(this.i);
};
DeduceScene.prototype.update = function (dt) {
  if (this.card) { if (!this.card.update(dt)) this.card = null; return; }
  const st = this.st;
  if (G.press.start && !st.done) { G.paused = !G.paused; sfx('move'); }
  if (G.paused) return;
  st.t += dt;
  if (!st.done) {
    let act = null;
    if (G.tap) {
      const s = dedSlotAt(G.tap.x, G.tap.y);
      if (s >= 0) act = s === st.cur ? 'a' : s;
    } else if (G.press.l) act = 'l';
    else if (G.press.r) act = 'r';
    else if (G.press.b) act = 'b';
    else if (G.press.a && !G.press.start) act = 'a';
    if (act !== null) {
      this.toast = null;
      dedAct(this.def, st, act);
      if (st.note) this.noteT = 5;
      for (let k = 0; k < st.ev.length; k++) this.onEvent(st.ev[k]);
      st.ev.length = 0;
      if (this.said === 1 && (st.hits > 0 || st.kos > 0)) this.think(1);
    }
    if (this.said === 1 && st.t > 14) this.think(1);
    this.time += dt;
  }
  stepParticles(dt);
  for (let k = 0; k < this.pops.length; k++) this.pops[k].t += dt;
  this.pops = this.pops.filter((q) => q.t < 0.9);
  if (G.shake > 0) G.shake = Math.max(0, G.shake - dt);
  if (this.noteT > 0) { this.noteT -= dt; if (this.noteT <= 0) st.note = null; }
  if (this.msg) { this.msg.t -= dt; if (this.msg.t <= 0) this.msg = null; }
  if (this.toast) { const tp = this.toast; if (!tp.typer.update(dt)) { tp.life += dt; if (tp.life > 3.2) this.toast = null; } }
  if (st.done) {
    this.endT += dt;
    if (!this.jingled) { this.jingled = true; stopSong(); playSong('clear'); }
    if (this.endT > 3.4 || (G.press.a && this.endT > 1.0)) this.finish();
  }
};

function drawCork(ctx) {
  R(ctx, 0, 0, VW, VH, '#6b4a2a');
  R(ctx, 2, 2, VW - 4, VH - 4, '#a9793f');
  for (let y = 4; y < VH - 4; y += 3) for (let x = 4 + (y % 2); x < VW - 4; x += 5) R(ctx, x, y, 1, 1, ((x * 7 + y * 3) % 5) ? '#9a6c36' : '#b98a4c');
}
function drawYarn(ctx, x0, y0, x1, y1) {
  line(ctx, x0, y0 + 1, x1, y1 + 1, '#8f1524');
  line(ctx, x0, y0, x1, y1, '#e02f3f');
}
DeduceScene.prototype.draw = function (ctx) {
  const st = this.st;
  const sh = G.shake > 0 && !REDUCED ? Math.round(Math.sin(G.t * 90) * Math.min(3, G.shake * 5)) : 0;
  drawCork(ctx);
  // cards
  const pinAt = {};
  st.cards.forEach((c, k) => {
    const p = dedCardXY(c), on = k === st.cur && !st.done, lift = on ? -2 : 0, x = p.x + sh, y = p.y + lift;
    R(ctx, p.x + 2 + sh, p.y + 3, DED_W, DED_H, '#4a3018');
    if (c.state === 'torn') {
      box(ctx, x, y, DED_W, DED_H, '#8f7f62', on ? '#f2c230' : '#6b5d45');
      line(ctx, x + 3, y + 3, x + DED_W - 4, y + DED_H - 4, '#5a4d38');
      drawText(ctx, c.head, x + DED_W / 2, y + 8, '#4a3f2e', { align: 'center' });
      R(ctx, x + DED_W - 29, y + 15, 27, 8, '#7ed957');
      drawText(ctx, 'FAKE', x + DED_W - 27, y + 16, '#101426');
    } else {
      const strung = c.state === 'strung';
      box(ctx, x, y, DED_W, DED_H, on ? '#ffffff' : (strung ? '#fff6dc' : '#ece6d2'), on ? '#f2c230' : (strung ? '#e02f3f' : '#b9b09a'));
      drawText(ctx, c.head, x + DED_W / 2, y + 8, '#101426', { align: 'center' });
      if (strung) { R(ctx, x + 2, y + 15, 11, 8, '#e02f3f'); drawText(ctx, String(c.n), x + 5, y + 16, '#ffffff'); }
      else for (let d = 6; d < DED_W - 6; d += 3) R(ctx, x + d, y + 19, 1, 1, '#c9c0a6');
    }
    pinAt[c.n] = { x: x + DED_W / 2, y: y + 2 };
    c._px = x + DED_W / 2; c._py = y + 2;
  });
  // the string, pin to pin, then a loose end reaching for the card under the cursor
  for (let k = 1; k < st.next; k++) if (pinAt[k] && pinAt[k + 1]) drawYarn(ctx, pinAt[k].x, pinAt[k].y, pinAt[k + 1].x, pinAt[k + 1].y);
  const cur = st.cards[st.cur];
  if (st.next > 0 && !st.done && cur.state === 'open' && pinAt[st.next] && ((G.t * 3) | 0) % 2 === 0) {
    const a = pinAt[st.next], dx = cur._px - a.x, dy = cur._py - a.y, len = Math.max(1, Math.hypot(dx, dy));
    for (let d = 0; d < len; d += 4) R(ctx, Math.round(a.x + (dx * d) / len), Math.round(a.y + (dy * d) / len), 1, 1, '#ff9a9a');
  }
  st.cards.forEach((c) => {                                  // pins on top of the yarn
    R(ctx, c._px - 2, c._py - 1, 4, 4, c.state === 'torn' ? '#6b5d45' : '#e02f3f'); R(ctx, c._px - 1, c._py - 1, 1, 1, '#ff9a9a');
  });
  drawParticles(ctx, 0);
  for (let k = 0; k < this.pops.length; k++) {
    const q = this.pops[k];
    if (q.t > 0.6 && ((G.t * 16) | 0) % 2) continue;
    drawText(ctx, q.text, Math.max(40, Math.min(VW - 40, Math.round(q.x))), Math.round(q.y - 6 - q.t * 20), q.col, { align: 'center', shadow: '#07060c' });
  }
  // header and HUD
  R(ctx, 0, 0, VW, 13, '#101426'); R(ctx, 0, 13, VW, 1, '#2a2850');
  drawText(ctx, 'EVIDENCE BOARD', 6, 3, '#ffffff');
  drawText(ctx, 'STRING ' + st.next + '/' + st.chain.length, VW - 5, 3, '#f2c230', { align: 'right' });
  R(ctx, 0, 14, VW, 10, 'rgba(7,6,12,0.55)');
  for (let k = 0; k < st.maxHp; k++) ctx.drawImage(k < st.hp ? SPR.heart : SPR.heartEmpty, 4 + k * 8, 15);
  const fs = this.def.facts || [];
  drawText(ctx, 'FACTS ' + fs.filter((k) => factFound(k)).length + '/' + fs.length, VW / 2, 16, '#7ed957', { align: 'center' });
  drawText(ctx, ('00000' + ((G.run ? G.run.score : 0) + st.score)).slice(-6), VW - 4, 16, '#ffffff', { align: 'right' });
  // the panel: a thought, the last verdict, or the card under the cursor
  if (this.toast) {
    ctx.globalAlpha = 0.92; R(ctx, 4, 104, 232, 42, '#07060c'); ctx.globalAlpha = 1;
    R(ctx, 4, 104, 232, 1, '#7ed957');
    ctx.drawImage(G.heroSpr.portrait, 0, 0, 16, 10, 6, 112, 32, 20);
    this.toast.typer.draw(ctx, 42, 109, '#d2ffab');
  } else {
    const nt = st.note, c = st.cards[st.cur];
    let head, text, col, fill = '#f4f1e8';
    if (nt) { head = nt.head; text = nt.text; col = nt.kind === 'bad' ? '#c4202f' : (nt.kind === 'good' ? '#2f7a4a' : '#2f4fa0'); }
    else if (c.state === 'torn') { head = c.head + ': DEBUNKED'; text = c.debunk; col = '#2f7a4a'; fill = '#e6ead8'; }
    else { head = c.head + (c.state === 'strung' ? '  (STRUNG #' + c.n + ')' : ''); text = c.text; col = '#6b4a2a'; }
    box(ctx, 4, 104, 232, 42, fill, '#101426');
    drawText(ctx, head, 10, 108, col);
    drawTextBlock(ctx, wrapText(text, 36).slice(0, 3), 10, 118, '#101426');
  }
  R(ctx, 0, 148, VW, 12, '#101426');
  if (this.msg) drawText(ctx, this.msg.text, VW / 2, 151, ((G.t * 8) | 0) % 2 ? '#ffffff' : '#f2c230', { align: 'center' });
  else drawText(ctx, '< > PICK   A: STRING IT   B: TEAR DOWN', VW / 2, 151, '#b9c6ea', { align: 'center' });
  if (st.done && this.endT > 0.5) {
    dim(ctx, 0.55);
    box(ctx, 44, 40, 152, 74, '#0a0818', '#2f6bff');
    drawText(ctx, 'CASE CLOSED', VW / 2, 48, '#ffffff', { align: 'center' });
    R(ctx, 60, 59, 120, 1, '#2f6bff');
    drawText(ctx, 'FACTS', 60, 66, '#b9c6ea'); drawText(ctx, fs.filter((k) => factFound(k)).length + '/' + fs.length, 180, 66, '#f2c230', { align: 'right' });
    drawText(ctx, 'DEBUNKED', 60, 78, '#b9c6ea'); drawText(ctx, st.kos + '/' + st.cards.filter((c) => !c.real).length, 180, 78, '#f2c230', { align: 'right' });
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
