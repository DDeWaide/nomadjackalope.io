// ---------------------------------------------------------------------------
// Screen furniture every level shares: the counters along the top, his captions
// along the bottom, floating score text, the pause card and the end-of-level
// file card. All of it is drawn last, unlit, in screen pixels.
// ---------------------------------------------------------------------------

// ---- little helpers -------------------------------------------------------------
// A soft dark edge, dithered, so white text reads over a bright sky.
const HUD_BANDS = {};
function hudBand(h, up) {
  const k = h + (up ? 'u' : 'd');
  if (HUD_BANDS[k]) return HUD_BANDS[k];
  const c = makeCanvas(W, h), g = c.getContext('2d'), im = g.createImageData(W, h), d = im.data;
  for (let y = 0; y < h; y++) {
    const f = Math.pow(1 - (up ? h - 1 - y : y) / h, up ? 1.5 : 0.8) * 8;
    for (let x = 0; x < W; x++) {
      const base = Math.floor(f), v = base + ((f - base) * 16 > LDITHER[(x & 3) + ((y & 3) << 2)] ? 1 : 0);
      const i = (y * W + x) * 4;
      d[i] = 7; d[i + 1] = 5; d[i + 2] = 14; d[i + 3] = Math.round(v / 8 * (up ? 150 : 196));
    }
  }
  g.putImageData(im, 0, 0);
  HUD_BANDS[k] = c;
  return c;
}
// Draw something bigger or smaller around a point (pops and bumps).
function hudZoom(g, x, y, k, fn) {
  if (Math.abs(k - 1) < 0.02) { fn(x, y); return; }
  g.save(); g.translate(Math.round(x), Math.round(y)); g.scale(k, k); fn(0, 0); g.restore();
}
function hudPart(g, part, x, y, o) {                    // x, y: the middle of the icon, whatever its anchor
  const im = Assets.img('hud'), m = Assets.meta('hud'), p = m && m.parts && m.parts[part];
  if (!im || !p) return false;
  blitCell(g, 'hud', im, p[0], p[1], p[2], p[3], p[2] >> 1, p[3] >> 1, x, y, o || NO_OPTS);
  return true;
}
function hudHat(g, x, y, on, o) {                      // a tin-foil hat: one heart of his health
  if (hudPart(g, on ? 'hp_on' : 'hp_off', x, y, o)) return;
  const c = on ? ['#dfe9f5', '#93a4bd', '#ffffff'] : ['#3a3f58', '#2a2d42', '#4d5371'];
  for (let i = 0; i < 9; i++) { const w = 2 + i * 1.5; R(g, Math.round(x - w / 2), Math.round(y - 6 + i), Math.round(w), 1, i % 3 === 1 ? c[1] : c[0]); }
  R(g, x - 8, y + 3, 16, 3, c[1]); R(g, x - 8, y + 3, 16, 1, c[2]); R(g, x - 1, y - 8, 2, 2, c[2]);
}
function hudClueIcon(g, kind, x, y) {
  if (kind !== 'ice' && kind !== 'pick_ice' && hudPart(g, 'clue', x, y)) return;
  const ice = kind === 'ice' || kind === 'pick_ice';
  if (ice && Assets.img('pick_ice') && Assets.meta('pick_ice')) { drawSpr(g, 'pick_ice', 'idle', 0, x, y, { sx: 0.6, sy: 0.6 }); return; }
  R(g, x - 4, y - 5, 8, 7, ice ? '#9fe8ff' : RED); R(g, x - 3, y - 4, 3, 2, '#ffffff'); R(g, x - 1, y + 2, 2, 5, ice ? '#5fb6d8' : '#c9cbd6');
}

// ---- the counters ------------------------------------------------------------------
// h: {hp, maxHp, score, combo, time, clues, cluesTotal, facts, factsTotal, clueIcon, right: 'text',
//     boss: {name, hp, maxHp, open}}. Anything left out is not drawn. It remembers the last values, so every
// change can kick: a lost hat falls off, a found clue makes its counter jump.
const HUD = { scene: null, at: 0, hp: 0, hpT: 9, hpUp: 9, score: 0, clues: 0, clueT: 9, facts: 0, factT: 9, combo: 0, comboT: 9, boss: 0, bossT: 9 };
const HUD_CLUE = { x: W - 14, y: 15 }, HUD_FACT = { x: W - 14, y: 33 };       // where flying pickups land (the icon's middle; see drawHud)
function hudKick(what) { if (what === 'clue') HUD.clueT = 0; else if (what === 'fact') HUD.factT = 0; }
function drawHud(g, h) {
  const M = HUD, dt = clamp(G.t - M.at, 0, 0.1);
  M.at = G.t;
  if (M.scene !== G.scene) {
    Object.assign(M, { scene: G.scene, hp: h.hp, hpT: 9, hpUp: 9, score: h.score || 0, clues: h.clues || 0, clueT: 9, facts: h.facts || 0, factT: 9, combo: 0, comboT: 9,
      boss: h.boss ? h.boss.hp : 0, bossT: 9 });
  }
  if (h.hp < M.hp) M.hpT = 0; else if (h.hp > M.hp) M.hpUp = 0;
  if ((h.clues || 0) > M.clues && M.clueT > 0.2) M.clueT = 0;
  if ((h.facts || 0) > M.facts) M.factT = 0;
  if ((h.combo || 0) > 1 && h.combo !== M.combo) M.comboT = 0;
  if (h.boss && h.boss.hp < M.boss) M.bossT = 0;
  if ((h.combo || 0) > 1) M.combo = h.combo;
  M.hp = h.hp; M.clues = h.clues || 0; M.facts = h.facts || 0; M.boss = h.boss ? h.boss.hp : 0;
  M.hpT += dt; M.hpUp += dt; M.clueT += dt; M.factT += dt; M.comboT += dt; M.bossT += dt;
  const want = h.score || 0;
  M.score += (want - M.score) * Math.min(1, dt * 11);
  if (Math.abs(want - M.score) < 2) M.score = want;

  g.drawImage(hudBand(58), 0, 0);
  // and a darker patch in both corners: a full moon may stand right behind the numbers
  const fall = (u, v) => 0.9 * Math.min(1, (1 - u) * 2.4) * Math.min(1, (1 - v) * 2.2);
  g.drawImage(shade('hudL', 116, 48, '#07050e', fall), 0, 0); g.drawImage(shade('hudR', 104, 48, '#07050e', (u, v) => fall(1 - u, v)), W - 104, 0);
  // his health, in hats
  if (h.maxHp) {
    const low = h.hp === 1 && h.maxHp > 1 && !REDUCED && ((G.t * 5) | 0) % 2;
    for (let i = 0; i < h.maxHp; i++) {
      const x = 16 + i * 18, on = i < h.hp;
      let y = 14;
      if (on && M.hpUp < 0.25 && i === h.hp - 1) { hudZoom(g, x, y, 1.9 - M.hpUp * 3.6, (a, b) => hudHat(g, a, b, true)); continue; }
      if (!on && i === h.hp && M.hpT < 0.6) {            // the hat that just went: it tips off and drops
        hudHat(g, x, y, false);
        const k = M.hpT;
        hudHat(g, Math.round(x + k * 16), Math.round(y - 40 * k + 240 * k * k), true, { rot: k * 5, a: k > 0.42 ? 0.5 : 1, flash: k < 0.08 });
        continue;
      }
      if (on && low) y -= 1;
      hudHat(g, x, y, on, on && low ? { flash: true } : undefined);
    }
  }
  if (h.score !== undefined) {
    const s = String(Math.round(M.score)), z = '000000'.slice(Math.min(6, s.length));
    const w = txt(g, z, 8, 26, 'ui', '#6d6a8c', { shadow: '#05040b' });
    txt(g, s, 8 + w + (z ? 1 : 0), 26, 'ui', want - M.score > 1 ? GOLD : PAPER, { shadow: '#05040b' });
  }
  if (M.comboT < 1.1 && M.combo > 1) {                   // the chain: bigger and hotter the longer it gets
    const c = M.combo >= 5 ? PINK : (M.combo >= 3 ? AMBER : GOLD), k = M.comboT < 0.12 ? 1.8 - M.comboT * 6.6 : 1;
    if (M.comboT < 0.8 || ((G.t * 14) | 0) % 2) hudZoom(g, 66, 32, k, (a, b) => txt(g, 'x' + M.combo, a, b - 8, 'body', c, { outline: '#05040b' }));
  }
  if (h.time !== undefined && !h.boss) txt(g, fmtTime(h.time), W / 2, 9, 'ui', '#b9b4cf', { align: 'c', shadow: '#05040b', sp: 1 });

  // clues, then facts, down the right edge
  let y = 9;
  if (h.cluesTotal) {
    const s = h.clues + '/' + h.cluesTotal, w = txtW(s, 'ui');
    HUD_CLUE.x = W - 21 - w; HUD_CLUE.y = y + 5;
    txt(g, s, W - 8, y, 'ui', M.clueT < 0.18 ? '#ffffff' : (h.clues >= h.cluesTotal ? GOLD : PAPER), { align: 'r', shadow: '#05040b' });
    hudZoom(g, HUD_CLUE.x, HUD_CLUE.y, M.clueT < 0.2 ? 1.7 - M.clueT * 3.5 : 1, (a, b) => hudClueIcon(g, h.clueIcon, a, b));
    y += 18;
  }
  if (h.factsTotal) {                                     // one index card per fact: dark until it is freed
    const n = h.factsTotal, x0 = W - 8 - n * 12 + 2;
    for (let i = 0; i < n; i++) {
      const on = i < (h.facts || 0), hot = on && i === h.facts - 1 && M.factT < 0.5, x = x0 + i * 12, yy = y + (hot ? -Math.round(Math.sin(M.factT * 6.28) * 4) : 0);
      R(g, x, yy + 1, 10, 11, '#05040b');
      R(g, x, yy, 10, 11, on ? (hot ? '#ffffff' : GREEN) : '#5a5780');
      if (on) { R(g, x + 2, yy + 3, 6, 1, '#1b4d2c'); R(g, x + 2, yy + 5, 5, 1, '#1b4d2c'); R(g, x + 2, yy + 7, 6, 1, '#1b4d2c'); }
      else R(g, x + 1, yy + 1, 8, 9, '#171427');
    }
    HUD_FACT.x = x0 - 13; HUD_FACT.y = y + 5;
    hudPart(g, 'fact', HUD_FACT.x, HUD_FACT.y);
    y += 17;
  }
  if (h.right) txt(g, h.right, W - 8, y, 'ui', '#b9b4cf', { align: 'r', shadow: '#05040b' });
  if (h.boss) drawBossBar(g, h.boss);
}
function drawBossBar(g, b) {
  const M = HUD, n = b.maxHp, sw = clamp(Math.floor(190 / n) - 2, 8, 22), w = n * (sw + 2) + 2, x = Math.round(W / 2 - w / 2), y = 23;
  const beat = b.open && ((G.t * 9) | 0) % 2;
  txt(g, b.name, W / 2, 8, 'ui', b.open ? (beat ? '#ffffff' : GOLD) : PAPER, { align: 'c', sp: 2, shadow: '#05040b' });
  R(g, x - 2, y - 2, w + 4, 13, '#05040b'); R(g, x - 1, y - 1, w + 2, 11, b.open ? GOLD : '#4d4878'); R(g, x, y, w, 9, '#0d0b18');
  for (let i = 0; i < n; i++) {
    const sx = x + 2 + i * (sw + 2), on = i < b.hp;
    if (on) {
      R(g, sx, y + 2, sw, 5, b.open ? (beat ? '#fff2b0' : GOLD) : RED); R(g, sx, y + 2, sw, 1, b.open ? '#ffffff' : '#ff8b96'); R(g, sx, y + 6, sw, 1, b.open ? '#d99a2b' : '#a3182a');
    } else {
      R(g, sx, y + 2, sw, 5, '#241f3a');
      if (i === b.hp && M.bossT < 0.5) { const k = M.bossT; g.globalAlpha = 1 - k * 1.6; R(g, sx + Math.round(k * 10), y + 2 + Math.round(k * k * 90), sw, 5, '#ffffff'); g.globalAlpha = 1; }
    }
  }
}

// ---- his captions ----------------------------------------------------------------------
// new Caption(text, face, voiceId): types itself out over the ground, speaks if the voice is there.
// update(dt) is false once it is over; early(): he has finished, typing and speaking, so the next one may take its place.
function Caption(text, face, voiceId) {
  if (!(this instanceof Caption)) return new Caption(text, face, voiceId);
  this.text = String(text); this.face = face || 'neutral'; this.t = 0; this.bye = 0;
  const d = this.said = voiceId ? (say(voiceId) || 0) : 0;           // seconds of speech, 0 when silent
  const l = typeof uiSay === 'function' ? uiSay(this.text, 'body', 398) : [];               // breaks at a full stop where it can
  this.typer = new Typer(l.length && l.length < 3 ? l.join('\n') : this.text, 'body', 398, d ? clamp(this.text.length / Math.max(0.5, d * 0.85), 24, 60) : 50, d ? '' : 'type');
  this.life = Math.max(this.text.length / this.typer.cps + 1.5 + this.text.length * 0.03, d + 0.7);
}
Caption.prototype.update = function (dt) {
  this.t += dt;
  this.typer.update(dt);
  if (this.t > this.life) this.bye += dt;
  return this.bye < 0.16;
};
Caption.prototype.early = function () { return this.typer.done() && this.t > Math.max(this.life * 0.6, this.said); };
// top: he speaks from under the numbers instead, because the danger is on the floor.
// thin 0..1: how far the panel gives way to what lies under it (a pit, a pool), so the ground can still be read
Caption.prototype.draw = function (g, thin) {
  const k = Math.min(1, this.t / 0.14) * (1 - Math.min(1, this.bye / 0.16)), off = Math.round((1 - ease(k)) * 56), y = this.top ? 48 - off : 268 + off;
  if (y >= H) return;
  const q = this.top ? 0 : thin || 0;
  g.globalAlpha = 1 - q * 0.8; if (!this.top) g.drawImage(hudBand(64, true), 0, H - 64); else g.globalAlpha = k;
  R(g, 8, y + 2, 464, 44, '#05040b');
  g.globalAlpha = 0.92 - q * 0.4; R(g, 6, y, 464, 44, '#0f0c1b'); g.globalAlpha = 1;
  R(g, 6, y, 464, 1, '#4d4878'); R(g, 6, y + 43, 464, 1, '#221e38'); R(g, 469, y + 1, 1, 42, '#221e38');
  capFace(g, this.face, 6, y, 44, !this.typer.done());
  const n = this.typer.lines.length, ty = y + (n > 1 ? 5 : 14);
  this.typer.draw(g, 62, ty, PAPER, q > 0.3 ? { outline: '#05040b', lh: 18 } : { shadow: '#05040b', lh: 18 });
  if (!this.typer.done() && ((G.t * 10) | 0) % 2) {      // the cursor of a man typing his own subtitles
    let left = this.typer.n, l = 0;
    while (l < n - 1 && left > this.typer.lines[l].length) { left -= this.typer.lines[l].length; l++; }
    R(g, 64 + txtW(this.typer.lines[l].slice(0, left), 'body'), ty + l * 18 + 1, 6, 13, GREEN);
  }
};
// His face in a small lit window. Used by captions; s = window size (at most the 48 px cell).
function capFace(g, face, x, y, s, talking) {
  R(g, x, y, s, s, '#1d1a33');
  for (let i = 0; i < 4; i++) { g.globalAlpha = 0.16; R(g, x, y + (s >> 2) * i, s, s - (s >> 2) * i, '#5fe3ff'); }
  g.globalAlpha = 1;
  const im = Assets.img('faces'), m = Assets.meta('faces');
  if (im && m && m.anims) {
    const f = animFrame(m, m.anims[face] ? face : 'neutral', G.t), cw = m.cell[0], ch = m.cell[1], cols = m.cols || 1, o = (cw - s) >> 1;
    const up = talking && !REDUCED && ((G.t * 9) | 0) % 2 ? 1 : 0;
    const pop = ch - s;                                    // the tip of his hat sticks out of the window
    g.drawImage(im, (f % cols) * cw + o, Math.floor(f / cols) * ch, s, ch - up, x, y - pop + up, s, ch - up);
  } else {                                               // no portrait yet: a hat and two tired eyes
    hudHat(g, x + (s >> 1), y + 12, true); R(g, x + 12, y + 20, s - 24, 18, '#c99a78');
    R(g, x + 15, y + 25, 5, 4, '#ffffff'); R(g, x + s - 20, y + 25, 5, 4, '#ffffff'); R(g, x + 18, y + 26, 2, 2, INK); R(g, x + s - 17, y + 26, 2, 2, INK);
  }
  R(g, x, y, s, 1, '#6f69a6'); R(g, x + s - 1, y, 1, s, '#37335a'); R(g, x, y, 2, s, RED);
}

// ---- floating score text -----------------------------------------------------------------
// World pixels. big: 0 small, 1 larger, 2 huge; it swells in, floats, then blinks out.
// Near the top edge they would all come to rest at one height and print over each other. So from the top down, whatever
// would lie on the one above it is pushed below it. A pop rests 42 px above its start, never above its own limit m.
const popTall = (q) => (q.b > 1 ? 30 : (q.b ? 21 : 16)), popRest = (q) => Math.max(q.m, q.y - 42);
function settlePops(L) {
  const Q = L.slice().sort((a, b) => popRest(a) - popRest(b) || a.y - b.y);
  for (let i = 1; i < Q.length; i++) for (let j = 0; j < i; j++) {
    const a = Q[j], b = Q[i], to = popRest(a) + popTall(a) + 1;
    if (Math.abs(a.x - b.x) < (a.w + b.w) / 2 + 4 && popRest(b) < to && popRest(b) + popTall(b) > popRest(a)) { b.m = to; b.y = Math.max(b.y, to + 42); }
  }
}
const Pops = {
  list: [], scene: null,
  pop(x, y, text, col, big) {
    if (Pops.scene !== G.scene) { Pops.scene = G.scene; Pops.list.length = 0; }
    if (Pops.list.length > 14) Pops.list.shift();
    const tall = (b) => (b > 1 ? 30 : (b ? 21 : 16)), h = tall(big || 0), w = txtW(String(text), big > 1 ? 'big' : (big ? 'head' : 'body'));
    for (let n = 0; n < 6; n++) {                          // go up until nothing young is in the way, and push what is below off the top edge
      const q = Pops.list.find((o) => o.t < 0.6 && Math.abs(o.x - x) < (o.w + w) / 2 + 4 && Math.abs(o.y - y) < (tall(o.b) + h) / 2);
      if (!q) break;
      y = q.y - (tall(q.b) + h) / 2 - 1; q.m += h + 1;
    }
    Pops.list.push({ x: x, y: y, t: 0, s: String(text), c: col || GOLD, b: big || 0, w: w, m: 40 });
  },
  step(dt) {
    if (Pops.scene !== G.scene) { Pops.scene = G.scene; Pops.list.length = 0; }
    const L = Pops.list;
    let k = 0;
    for (let i = 0; i < L.length; i++) { L[i].t += dt; if (L[i].t < 0.95) L[k++] = L[i]; }
    L.length = k;
    if (k > 1) settlePops(L);
  },
  clear() { Pops.list.length = 0; },
  draw(g, cam) {
    if (Pops.scene !== G.scene) return;
    for (let i = 0; i < Pops.list.length; i++) {
      const q = Pops.list[i], x = clamp(q.x - (cam || 0), 24, W - 24);
      if (q.x - (cam || 0) < -60 || q.x - (cam || 0) > W + 60) continue;
      if (q.t > 0.72 && ((q.t * 26) | 0) % 2) continue;
      const y = Math.max(q.m, q.y - 16 - Math.round((1 - Math.pow(1 - Math.min(1, q.t / 0.6), 3)) * 26)), f = q.b > 1 ? 'big' : (q.b ? 'head' : 'body');
      const k = q.t < 0.1 ? 1.7 - q.t * 7 : 1, hot = q.t < 0.07 ? '#ffffff' : q.c;
      hudZoom(g, x, y + 8, k, (a, b) => txt(g, q.s, a, b - 8, f, hot, { align: 'c', outline: '#0a0814' }));
    }
  },
};

// ---- pause ---------------------------------------------------------------------------------
// Other modes put their own keys here: PAUSE_KEYS.signal = [['<>', 'TUNE'], ...] (by scene name).
const PAUSE_KEYS = { play: [['<>', 'RUN'], ['A', 'JUMP. HOLD TO GO HIGHER'], ['B', 'THROW A PRINTOUT']] };
// A level with a rule of its own says here what its keys are good for.
const PAUSE_RULES = { thaw: { B: 'HIT A DIAL. SIX SECONDS OF ICE' }, cams: { B: 'TAPE A LENS. FIVE SECONDS DARK' }, crowd: { '<>': 'RUN. HE IS RIGHT BEHIND YOU' } };
function pauseKeys() {
  const d = G.sceneName === 'play' && G.scene.def || {}, own = PAUSE_RULES[(d.rules || [])[0]] || {}, tape = d.toss && d.toss.look === 'tape';
  return (PAUSE_KEYS[G.sceneName] || []).map((k) => [k[0], own[k[0]] || (tape && k[0] === 'B' ? 'THROW TAPE' : k[1])]);
}
function drawPauseMenu(g) {
  dim(g, 0.72, '#05040b');
  for (let y = 0; y < H; y += 3) { g.globalAlpha = 0.18; R(g, 0, y, W, 1, '#000000'); }
  g.globalAlpha = 1;
  const j = REDUCED ? 0 : (((G.t * 2.3) | 0) % 5 === 0 ? ((G.t * 30) | 0) % 3 : 0);
  txt(g, 'PAUSED.', W / 2 - 2 - j, 82, 'big', CYAN, { align: 'c', a: 0.5 }); txt(g, 'PAUSED.', W / 2 + 2 + j, 82, 'big', RED, { align: 'c', a: 0.6 });
  txt(g, 'PAUSED.', W / 2, 82, 'big', PAPER, { align: 'c' });
  txt(g, 'THEY ARE NOT.', W / 2, 114, 'hand', RED, { align: 'c' });
  const keys = pauseKeys();
  let w = 0;
  keys.forEach((k) => { w = Math.max(w, 38 + txtW(k[1], 'ui')); });
  const x = Math.round(W / 2 - w / 2);
  keys.forEach((k, i) => { const y = 154 + i * 22; keycap(g, k[0], x + (k[0] === '<>' ? 0 : 7), y); txt(g, k[1], x + 40, y + 3, 'ui', PAPER, { shadow: '#000000' }); });
  prompts(g, [['START', 'KEEP DIGGING']], W / 2, 154 + keys.length * 22 + 14, 'c');
}

// ---- the end of a level ------------------------------------------------------------------------
// A file card slides in, the numbers are typed on it, then the stamp comes down. t = seconds since it began.
let CLEAR_STAMP = null;
function clearStamp() {
  if (CLEAR_STAMP) return CLEAR_STAMP;
  const s = 'LINK FOLLOWED', w = txtW(s, 'head', 1) + 26, h = 37, a = makeCanvas(w, h), g = a.getContext('2d');
  R(g, 0, 0, w, h, '#d11f35'); g.clearRect(3, 3, w - 6, h - 6);
  R(g, 5, 5, w - 10, 1, '#d11f35'); R(g, 5, h - 6, w - 10, 1, '#d11f35'); R(g, 5, 5, 1, h - 10, '#d11f35'); R(g, w - 6, 5, 1, h - 10, '#d11f35');
  txt(g, s, w / 2, 9, 'head', '#d11f35', { align: 'c', sp: 1 });
  g.globalCompositeOperation = 'destination-out';          // dry ink: specks and a worn corner
  const r = rng(77);
  for (let i = 0; i < 300; i++) { const x = r() * w, y = r() * h; R(g, x | 0, y | 0, r() < 0.15 ? 2 : 1, 1, '#000000'); }
  for (let i = 0; i < 90; i++) R(g, (w - 40 + r() * 40) | 0, (h - 16 + r() * 16) | 0, 2, 1, '#000000');
  const c = makeCanvas(w + 16, h + 30), q = c.getContext('2d');
  q.imageSmoothingEnabled = false; q.translate(c.width / 2, c.height / 2); q.rotate(-0.075); q.drawImage(a, -w / 2, -h / 2);
  CLEAR_STAMP = c;
  return c;
}
const CLEAR_HIT = 0.95;                                     // when the stamp lands (scenes may shake then)
// note: a few words in his own hand under the numbers (optional)
function drawClear(g, t, rows, note) {
  const n = rows.length, h = 66 + n * 20 + (note ? 32 : 10), w = 268, x = (W - w) >> 1, k = 1 - Math.pow(1 - clamp(t / 0.32, 0, 1), 3);
  const top = Math.round((H - 34 - h) / 2), y = Math.round(lerp(-h - 20, top, k));
  dim(g, 0.6 * Math.min(1, t / 0.25), '#05040b');
  if (Post.want.bloom > 0.14) Post.want.bloom = 0.14;       // a big pale sheet: keep the tube from burning it out. The next scene sets its own
  g.globalAlpha = 0.5; R(g, x + 6, y + 8, w, h, '#000000'); g.globalAlpha = 1;
  R(g, x, y, w, h, paperCol('#efe5cb', '#d2c7ac')); R(g, x, y, w, 2, paperCol('#fffaf0', '#e6dcc4')); R(g, x, y + h - 2, w, 2, '#b3a582'); R(g, x + w - 2, y, 2, h, paperCol('#d9ccab', '#bfb290'));
  for (let i = 0; i < n; i++) R(g, x + 6, y + 81 + i * 20, w - 12, 1, '#a9c0d6');
  R(g, x + 26, y + 2, 1, h - 4, '#e0a0a0');
  R(g, x + (w >> 1) - 5, y - 4, 10, 9, '#7d1424'); R(g, x + (w >> 1) - 5, y - 5, 10, 8, RED); R(g, x + (w >> 1) - 3, y - 4, 3, 2, '#ffb3ba');       // the pin
  rows.forEach((r, i) => {
    const a = (t - 0.4 - i * 0.12) / 0.14;
    if (a <= 0) return;
    const yy = y + 66 + i * 20, v = String(r[1]), vx = x + w - 14, lw = txtW(r[0], 'ui');
    txt(g, r[0], x + 34, yy + 3, 'ui', '#3a3448');
    const vw = txt(g, v, vx, yy - 1, 'body', a < 1 ? '#ffffff' : '#1c1830', { align: 'r' });
    for (let px = x + 40 + lw; px < vx - vw - 6; px += 5) R(g, px, yy + 11, 2, 1, '#9c8f72');
  });
  if (note && t > 1.25) txt(g, note, x + w - 16, y + h - 27, 'hand', '#c4202f', { align: 'r', n: Math.floor((t - 1.25) * 40) });
  if (t > CLEAR_HIT - 0.09) {
    const s = clearStamp(), q = clamp((t - CLEAR_HIT + 0.09) / 0.09, 0, 1), z = REDUCED ? 1 : lerp(2.2, 1, q);
    g.globalAlpha = lerp(0.2, 0.94, q);
    g.drawImage(s, Math.round(W / 2 - s.width * z / 2), Math.round(y + 33 - s.height * z / 2), Math.round(s.width * z), Math.round(s.height * z));
    g.globalAlpha = 1;
  }
  if (t > 1.5) prompts(g, [['A', 'NEXT LINK']], W / 2, y + h + 14, 'c');
}
