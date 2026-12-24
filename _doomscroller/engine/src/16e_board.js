// ---------------------------------------------------------------------------
// The wall: every story from the last three months, pinned under one bulb. The
// newest is the big one in the middle; older ones scatter around it, tied in
// order with sagging red string. A loose thread runs from the chosen card to
// the strip below, and A pulls it.
// Below the screen: the full dated list, and notes for the story in view.
// ---------------------------------------------------------------------------
const BOARD_DAYS = 91;
const BOARD_AREA = [66, 50, 334, 222], BOARD_STRIP = 250;         // plain cork on the painting; the strip owns the rest
// Card sizes, from roomy to crowded. The board takes the first size at which everything fits. gap < 0: corners may overlap.
const BOARD_TIERS = [{ kind: 'note', w: 90, h: 76, gap: 3 }, { kind: 'mid', w: 76, h: 64, gap: 2 }, { kind: 'tag', w: 60, h: 52, gap: -5 }, { kind: 'pin', w: 44, h: 37, gap: -3 }];

function boardEpisodes() {
  const all = EPISODES.slice().reverse(), d0 = epDay(all[0]);
  return all.filter((ep) => d0 - epDay(ep) < BOARD_DAYS);
}
function isFresh(ep) { return epDay(EPISODES[EPISODES.length - 1]) - epDay(ep) < 7; }
function rectsHit(a, b, m) { return a.x < b.x + b.w + m && a.x + a.w + m > b.x && a.y < b.y + b.h + m && a.y + a.h + m > b.y; }
function shortDate(ep) { return String(ep.date).replace(/, \d{4}$/, ''); }

// list: newest first. The newest hangs in the middle; the others go around it in order, so the string runs
// round the board like a clock hand. Each takes the free place nearest to its own point on that ring.
function boardLayout(list) {
  const r0 = uiRect('scene_wall', ['cards', 'board'], BOARD_AREA), A = { x: r0[0] - 4, y: r0[1] - 4, x1: r0[0] + r0[2] + 6, y1: Math.min(r0[1] + r0[3], BOARD_STRIP - 2) };
  const rest = list.slice(1), n = rest.length, many = n > 5, bw = many ? 124 : 146, bh = many ? 98 : 108, cx = Math.round((A.x + A.x1) / 2), top = r0[1] + 6;
  const out = [{ ep: list[0], x: cx - (bw >> 1), y: top, w: bw, h: bh, kind: 'big' }], cy = top + bh / 2;
  for (let ti = 0; ti < BOARD_TIERS.length; ti++) {
    const T = BOARD_TIERS[ti], placed = out.slice(), res = [];
    let ok = true;
    for (let i = 0; i < n; i++) {
      const ang = 3.75 - (n > 1 ? (i / (n - 1)) * 4.35 : 0), rad = many ? (i % 2 ? 1.1 : 0.84) : 1, tx = cx + Math.cos(ang) * 132 * rad, ty = cy + 16 + Math.sin(ang) * 82 * rad;
      let best = null, bd = Infinity;
      for (let yy = A.y; yy + T.h <= A.y1; yy += 3) for (let xx = A.x; xx + T.w <= A.x1; xx += 3) {
        const r = { x: xx, y: yy, w: T.w, h: T.h };
        let hit = false;
        for (let k = 0; k < placed.length && !hit; k++) hit = rectsHit(placed[k], r, k ? T.gap : Math.max(3, T.gap));
        if (hit) continue;
        const d = Math.pow(xx + T.w / 2 - tx, 2) + Math.pow((yy + T.h / 2 - ty) * 1.3, 2);
        if (d < bd) { bd = d; best = r; }
      }
      if (!best) { ok = false; break; }
      best.ep = rest[i]; best.kind = T.kind;
      placed.push(best); res.push(best);
    }
    if (ok || ti === BOARD_TIERS.length - 1) { out.push.apply(out, res); break; }
  }
  out.forEach((c, i) => {                                            // the picture's place inside the card
    c.m = i ? 4 : 6; c.pw = c.w - c.m * 2; c.ph = { big: c.h - 43, note: 41, mid: 34, tag: 28, pin: 18 }[c.kind];
  });
  out.forEach((c, i) => { const m = c.ep.number; c.tilt = i ? [0.04, -0.034, 0.028, -0.045, 0.036][m % 5] : -0.014; c.pin = Math.round(c.w / 2 + ((m * 37) % 9) - 4); c.lift = 0; });
  return out;
}
// The arrows read the wall like a page: along a row to the nearest card on that side, and from the end of a row to the
// start of the next, round and round, so that either key alone visits every card. Returns the cards' numbers from left
// to right, row by row. The cards hang anyhow; the rows are the split of the wall that asks for the least climbing.
function boardOrder(cards) {
  const by = cards.map((c, i) => ({ i: i, x: c.x + c.w / 2, y: c.y + c.h / 2 })).sort((a, b) => a.y - b.y || a.x - b.x), n = by.length, best = [{ cost: 0 }], out = [];
  for (let b = 1; b <= n; b++) for (let a = 0; a < b; a++) {         // the cards a to b-1, seen from the top, as one row
    const row = by.slice(a, b).sort((p, q) => p.x - q.x);
    let cost = best[a].cost + 260 + (row.length < 2 && n > 2 ? 200 : 0);
    for (let k = 1; k < row.length; k++) { const dx = row[k].x - row[k - 1].x, dy = Math.abs(row[k].y - row[k - 1].y); cost += dx < 24 ? 400 : dx + 2 * dy + (dy > dx * 1.6 ? 250 : 0); }       // up or down is no step to the side
    if (!best[b] || cost < best[b].cost) best[b] = { cost: cost, from: a, row: row };
  }
  for (let b = n; b > 0; b = best[b].from) out.unshift(best[b].row.map((q) => q.i));
  return [].concat.apply([], out);
}
const UI_STAR7 = ['...#...', '...#...', '#######', '.#####.', '.#####.', '.##.##.', '#.....#'];
function boardStars(g, x, y, avg) {
  const h = Math.round((avg || 0) * 2);
  for (let k = 0; k < 5; k++) UI_STAR7.forEach((r, j) => { for (let i = 0; i < 7; i++) if (r[i] === '#') R(g, x + k * 8 + i, y + j, 1, 1, h >= (k + 1) * 2 || (h === k * 2 + 1 && i < 4) ? '#b9780c' : '#c6b893'); });
}
// One clipping: the story's picture, its number and date, the stars, and a tick when he has been through it.
// The paper is tilted first and the words are printed after, so they stay crisp.
function boardCardArt(c, best) {
  const ep = c.ep, big = c.kind === 'big', w = c.w, h = c.h, rt = ratingFor(ep.number), avg = rt ? rt.avg : 0, src = uiPaper(w, h, { base: big ? '#e6dcbf' : '#d8cdad', seed: ep.number * 13 + 3, grain: 0.7 }), g = src.getContext('2d');
  const m = c.m, pw = c.pw, ph = c.ph, from = uiThumbName(ep, pw, ph), pic = uiThumb(ep, pw, ph), y = m + ph;
  R(g, m, m, pw, ph, '#1a1622');
  if (pic) g.drawImage(pic, m, m);
  R(g, m, m, pw, 1, '#0b0912'); R(g, m, m, 1, ph, '#0b0912');
  const print = (cv) => {
    const q = cv.getContext('2d'), at = (x, yy) => uiTiltPt(cv, x, yy), num = pad3(ep.number), full = [0, 0, cv.width, cv.height], word = (s, x, yy, font, col, al) => { const p = at(x, yy); uiTxt(q, full, s, p[0], p[1], font, col, { align: al }); };
    if (big) { word(num, m + 2, y + 5, 'body', UI_INK); word(shortDate(ep), w - m - 2, y + 8, 'ui', '#5c4f39', 'r'); }
    else { word(num, c.kind === 'pin' ? w / 2 : m + 1, y + (c.kind === 'note' ? 6 : 4), 'ui', UI_INK, c.kind === 'pin' ? 'c' : 'l'); if (c.kind === 'note') word(shortDate(ep), w - m - 2, y + 6, 'ui', '#5c4f39', 'r'); }
    const st = at(m + 1, y + (big ? 24 : (c.kind === 'note' ? 20 : 17))), tk = at(w - m - 14, y + (big ? 24 : (c.kind === 'note' ? 18 : 4)));
    if (big) uiStars(q, st[0], st[1], avg, 'pale'); else if (c.kind === 'note' || c.kind === 'mid') boardStars(q, st[0], st[1], avg);
    if (best && c.kind !== 'pin') uiTick(q, tk[0], tk[1], '#1f7a4d');
    return cv;
  };
  const tilted = print(uiTilt(src, c.tilt));
  return { flat: print(src), tilted: tilted, from: from };
}

let boardRev = 0;                                                   // goes up when ratings change, so the cards are drawn again
const BoardScene = {
  enter() {
    this.t = 0; this.go = false; this.waited = 0; this.best = loadBest(); this.pull = -1; this.swing = 1; this.typed = 0; this.cues = {};
    this.list = boardEpisodes(); this.cards = null; this.rev = boardRev;
    this.sel = Math.max(0, this.list.indexOf(EPISODE));
    if (EPISODE !== this.list[this.sel]) useEpisode(this.list[this.sel]);
    Assets.need(['scene_wall', 'stringset', 'logo_small'].concat(this.list.map(epCard), [epArt(EPISODE), epArt(this.list[0])]));
    playSong('wall'); ambience('basement'); needAudio(['ident', 'coldopen']);
    Post.set({ bloom: 0.2, vignette: 0.55 });
  },
  layout() { this.cards = boardLayout(this.list); this.order = boardOrder(this.cards); const p = this.pinOf(this.cards[this.sel]); this.end = [p[0], p[1]]; },
  pinOf(c) { return [c.x + c.pin, c.y + 3 - Math.round(c.lift * 6)]; },
  pick(i) {
    if (i === this.sel || i < 0 || i >= this.list.length || this.pull >= 0) return;
    this.sel = i; this.swing = 1; this.typed = 0; sfx('move'); uiSfx('paper', { vol: 0.4 });
    useEpisode(this.list[i]); Assets.need([epArt(this.list[i])]);   // the notes below follow the story in view
  },
  step(d) { const o = this.order, n = o.length; this.pick(o[(o.indexOf(this.sel) + d + n) % n]); },
  open() {
    if (this.pull >= 0) return;
    this.pull = 0; sfx('string'); sfx('select'); kick(4, 0.2);
    useEpisode(this.list[this.sel]);
    G.run = newRun(); G.hero = EPISODE.heroes[0];
  },
  update(dt) {
    if (!this.cards) { if (!uiReady(this, ['scene_wall'])) return; this.layout(); }
    this.t += dt; this.typed += dt * 90; this.swing = Math.max(0, this.swing - dt * 0.9); FX.step(dt);
    if (this.rev !== boardRev) { this.rev = boardRev; this.cards.forEach((c) => { c.art = null; }); }
    this.cards.forEach((c, i) => { c.lift = clamp(c.lift + (this.list[this.sel] === c.ep ? dt : -dt) / 0.12, 0, 1); uiCue(this, 'pin' + i, 0.05 + i * 0.055, () => { if (i < 7) uiSfx('pin', { vol: 0.5, rate: 0.9 + i * 0.05 }); }); });
    const p = this.pinOf(this.cards[this.sel]), k = Math.min(1, dt * 16);
    this.end[0] += (p[0] - this.end[0]) * k; this.end[1] += (p[1] - this.end[1]) * k;
    if (this.pull >= 0) { this.pull += dt; if (this.pull > 0.5) { setScene('ident', IdentScene); flash('#ffffff', 0.9, 0.2); } return; }
    if (G.tap) {
      let hit = null;
      for (let q = this.cards.length - 1; q >= 0 && !hit; q--) { const c = this.cards[q]; if (G.tap.x >= c.x - 3 && G.tap.x < c.x + c.w + 3 && G.tap.y >= c.y - 5 && G.tap.y < c.y + c.h + 3) hit = c; }
      if (!hit && G.tap.y >= BOARD_STRIP && this.t > 0.2) { this.open(); return; }
      if (!hit) return;
      const i = this.list.indexOf(hit.ep);
      if (i !== this.sel) this.pick(i); else if (this.t > 0.2) this.open();
      return;
    }
    if (G.press.l) this.step(-1);
    if (G.press.r) this.step(1);
    if ((G.press.a || G.press.start) && this.t > 0.2) this.open();
  },
  draw(g) {
    const t = this.t, bulb = uiRect('scene_wall', 'bulb', [226, 26, 20, 24]), bx = bulb[0] + bulb[2] / 2, by = bulb[1] + bulb[3] / 2;
    g.save(); g.translate(shakeX(), shakeY());
    R(g, -12, -12, W + 24, H + 24, '#140c08');
    drawImg(g, 'scene_wall', 0, 0);
    if (!this.cards) { g.restore(); return; }
    const cur = this.cards[this.sel], order = this.cards.filter((c) => c !== cur);
    this.drawStrings(g, t, false); this.drawThread(g, t);
    order.forEach((c) => this.drawCard(g, c, t));
    Light.begin(this.pull >= 0 ? '#4a4654' : '#9b94a2');
    const f = uiFlick(t, 17);
    Light.point(bx, by + 10, 330, '#ffe2b4', 0.86 * f); Light.point(bx, by, 90, '#fff2d8', f);
    Light.end(g);
    glow(g, bx, by, 46, '#ffb45a', 0.34 * f);
    this.drawMoth(g, bx, by, t);
    if (this.pull < 0) { glow(g, cur.x + cur.w / 2, cur.y + cur.h / 2, Math.max(cur.w, cur.h) * 0.95, '#ffcf8a', 0.2 * cur.lift); this.drawCard(g, cur, t); }
    this.drawStrings(g, t, true);
    this.cards.forEach((c, i) => { if (t < 0.05 + i * 0.055) return; const p = this.pinOf(c); uiPin(g, p[0], p[1]); if (isFresh(c.ep)) this.drawNew(g, c, t); });
    this.drawStrip(g, t);
    if (this.pull >= 0) this.drawPull(g, cur);
    g.restore();
  },
  drawCard(g, c, t) {
    const i = this.cards.indexOf(c), a = clamp((t - 0.05 - i * 0.055) / 0.1, 0, 1);
    if (a <= 0) return;
    if (!c.art || c.art.from !== uiThumbName(c.ep, c.pw, c.ph)) c.art = boardCardArt(c, this.best[String(c.ep.number)]);
    const up = c.lift > 0.5, im = up ? c.art.flat : c.art.tilted;
    uiPut(g, im, c.x + c.w / 2, c.y + c.h / 2 - Math.round(c.lift * 6), { s: a < 1 ? lerp(1.5, 1, a * a) : 1, a: a, sh: 4 + Math.round(c.lift * 9), sa: 0.55 });
    if (up && a === 1) { const x = c.x - 2, y = c.y - 2 - Math.round(c.lift * 6), w = c.w + 4, h = c.h + 4; R(g, x, y, w, 1, '#ffe2a0'); R(g, x, y + h - 1, w, 1, '#c98a35'); R(g, x, y, 1, h, '#ffe2a0'); R(g, x + w - 1, y, 1, h, '#c98a35'); }
  },
  drawNew(g, c, t) {                                                // a little red flag on the corner of this week's stories
    const x = c.x + c.w - 24, y = c.y - 8 - Math.round(c.lift * 6) + (REDUCED ? 0 : Math.round(Math.sin(t * 3 + c.x)));
    if (!drawPart(g, 'stringset', 'new_tag', x + 17, y + 8)) { R(g, x, y, 32, 14, '#d81f38'); R(g, x, y, 32, 1, '#ff7f8c'); }
    txt(g, 'NEW', x + 3, y + 3, 'ui', '#fff6ea', { sp: -1 });
  },
  // Newest to oldest, pin to pin. Between cards at the same height the string runs along their top edges, in front;
  // on the way up or down the board it goes behind the paper, so it never crosses a picture or a date.
  drawStrings(g, t, front) {
    const taut = this.pull >= 0 ? Math.max(0, 1 - this.pull * 9) : 1;
    for (let k = 0; k + 1 < this.cards.length; k++) {
      if (t < 0.2 + k * 0.05) return;
      const a = this.pinOf(this.cards[k]), b = this.pinOf(this.cards[k + 1]), level = Math.abs(this.cards[k].y - this.cards[k + 1].y) < 16;
      if (level !== front) continue;
      const d = Math.hypot(a[0] - b[0], a[1] - b[1]), sway = REDUCED ? 0 : Math.sin(t * 7 + k * 1.7) * this.swing * (level ? 2 : 6) + Math.sin(t * 1.3 + k) * 0.8;
      rope(g, a[0], a[1], b[0], b[1], ((level ? 3 : 8 + d * 0.1) + sway) * taut, RED, 2);
    }
  },
  drawThread(g, t) {                                                // from the chosen card down to the strip
    const y = BOARD_STRIP + 9, yank = this.pull >= 0 ? clamp(this.pull * 6, 0, 1) : 0, sway = REDUCED ? 0 : Math.sin(t * 6) * this.swing * 5;
    rope(g, this.end[0], this.end[1], 16, y + yank * 40, (16 + sway) * (1 - yank), '#ff5a6a', 2);
  },
  drawMoth(g, bx, by, t) {
    if (REDUCED) return;
    const a = t * 2.3, x = Math.round(bx + Math.cos(a) * (20 + Math.sin(t * 0.7) * 9) + Math.sin(t * 5.3) * 4), y = Math.round(by + 2 + Math.sin(a * 1.4) * 13), w = Math.floor(t * 22) % 2;
    R(g, x, y, 1, 3, '#2a1c12'); R(g, x - (w ? 3 : 2), y - (w ? 1 : 0), w ? 3 : 2, 2, '#c9b48a'); R(g, x + 1, y - (w ? 1 : 0), w ? 3 : 2, 2, '#a8936a');
  },
  drawStrip(g, t) {
    const y = BOARD_STRIP + Math.round((1 - uiOut(t / 0.2)) * 76), ep = this.list[this.sel], rt = ratingFor(ep.number), b = this.best[String(ep.number)], box = [26, y + 2, 448, H - y - 6];
    g.globalAlpha = 0.95; R(g, -12, y, W + 24, H - y + 12, '#0a0811'); g.globalAlpha = 1;
    R(g, -12, y, W + 24, 1, '#5a1522'); R(g, -12, y + 1, W + 24, 1, '#1f1a2c');
    uiPin(g, 16, y + 9);
    const e = 'EP ' + pad3(ep.number);
    uiTxt(g, box, e, 30, y + 5, 'ui', GOLD); uiTxt(g, box, ep.date, 30 + txtW(e, 'ui') + 9, y + 5, 'ui', GREY);
    const tag = rt ? (rt.n ? rt.avg.toFixed(1) + ' (' + rt.n + ')' : 'YOURS') : 'NOT RATED', tw = txtW(tag, 'ui');
    uiTxt(g, box, tag, 470, y + 5, 'ui', rt ? PAPER : DIM, { align: 'r' }); uiStars(g, 470 - tw - 8 - 63, y + 4, rt ? rt.avg : 0, 'dim');
    if (b && b.rank) { const x = 30 + txtW(e, 'ui') + 9 + txtW(ep.date, 'ui') + 12; uiTick(g, x, y + 4, '#5fd08a'); uiTxt(g, [x, y + 2, 470 - tw - 74 - x, 16], b.rank, x + 15, y + 5, 'ui', '#8fdcab'); }
    uiTxt(g, box, ep.title, 30, y + 20, uiFit(ep.title, 440, ['body', 'ui']), '#fff8ea', { n: Math.floor(this.typed) });
    const hl = wrapTxt(ep.board || '', 'ui', 292).slice(0, 2);
    uiPara(g, [26, y + 36, 298, 30], hl, 30, y + 40, 'ui', '#c3bdd2', { lh: 13 });
    prompts(g, this.list.length > 1 ? [['<>', 'PICK'], ['A', 'PULL IT']] : [['A', 'PULL IT']], 470, y + 42, 'r');
  },
  drawPull(g, c) {                                                  // the card comes off the wall and into his face
    const k = clamp(this.pull / 0.42, 0, 1), e = k * k * k, s = 1 + e * 3.2, im = c.art ? c.art.flat : null;
    dim(g, 0.75 * k, '#05040a');
    if (im) uiPut(g, im, lerp(c.x + c.w / 2, W / 2, e), lerp(c.y + c.h / 2, H / 2 + 30, e), { s: s, rot: REDUCED ? 0 : -0.1 * Math.sin(k * Math.PI) });
  },
};

// ---- under the screen: the episode list, the notes, ratings ----------------
const FACTS_KEY = 'doomscroller.facts.v1';
const NOTES_OPEN = {};                                              // episodes whose facts the reader asked to see anyway
function seenFacts(num) { try { return (JSON.parse(localStorage.getItem(FACTS_KEY) || '{}') || {})[String(num)] || []; } catch (err) { return []; } }
function markNoteFact(idx) {
  try {
    const all = JSON.parse(localStorage.getItem(FACTS_KEY) || '{}') || {}, k = String(EPISODE.number), got = all[k] || [];
    if (got.indexOf(idx) < 0) { got.push(idx); all[k] = got; localStorage.setItem(FACTS_KEY, JSON.stringify(all)); }
  } catch (err) { /* private mode: the notes still show this run */ }
  renderNotes(EPISODE);
}
function factKnown(ep, idx) { return (ep === EPISODE && factFound(idx)) || seenFacts(ep.number).indexOf(idx) >= 0; }

function el(tag, attrs, kids) {
  const e = document.createElement(tag);
  Object.keys(attrs || {}).forEach((k) => {
    if (k === 'text') e.textContent = attrs[k];
    else if (k === 'cls') e.className = attrs[k];
    else e.setAttribute(k, attrs[k]);
  });
  (kids || []).forEach((c) => { if (c !== null && c !== undefined) e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
  return e;
}
function extLink(text, url) { return el('a', { href: url, target: '_blank', rel: 'noopener', text: text }); }
const SMALL_WORDS = ['a', 'an', 'and', 'at', 'by', 'for', 'in', 'of', 'on', 'or', 'the', 'to'];
const KEEP_UPPER = ['AI', 'CIA', 'DOJ', 'FBI', 'NASA', 'UFO'];          // stay capitals in titles
function niceTitle(s) {
  return String(s).split(' ').map((raw, i) => {
    if (KEEP_UPPER.indexOf(raw.replace(/[^A-Za-z]/g, '').toUpperCase()) >= 0) return raw.toUpperCase();
    const w = raw.toLowerCase();
    if (i > 0 && SMALL_WORDS.indexOf(w) >= 0) return w;
    return w.replace(/[a-z]/, (c) => c.toUpperCase()).replace(/-([a-z])/g, (m, c) => '-' + c.toUpperCase());
  }).join(' ');
}
function niceDate(ep) {
  const p = String(ep.iso || '').split('-').map(Number);
  const m = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][(p[1] || 1) - 1];
  return p.length === 3 ? m + ' ' + p[2] + ', ' + p[0] : niceTitle(ep.date);
}
function starsEl(avg) {
  const half = Math.round(avg * 2) / 2;
  return el('span', { cls: 'ds-stars', role: 'img', 'aria-label': half ? half + ' out of 5 stars' : 'No stars yet' },
    [el('span', { cls: 'ds-stars-fill', style: 'width:' + (Math.floor(half) * 12 + (half % 1 ? 6 : 0)) + 'px' })]);
}
function ratingWords(r) {
  if (!r) return 'Not rated yet';
  if (!r.n) return 'Your rating';
  return r.avg.toFixed(1) + ' from ' + r.n + (r.n === 1 ? ' player' : ' players');
}
function storyLink(ep) { return ep.link || (ep.notes && ep.notes.sources && ep.notes.sources[0]) || (ep.sources && ep.sources[0]) || null; }

function renderEpisodeList() {
  const ol = document.getElementById('ds-eplist-items'), lab = document.querySelector('#ds-eplist .eplist-label');
  if (!ol) return;
  ol.textContent = '';
  EPISODES.slice().reverse().forEach((ep) => {
    const r = ratingFor(ep.number), link = storyLink(ep), best = loadBest()[String(ep.number)];
    const title = link ? extLink(niceTitle(ep.title), link.url) : el('span', { text: niceTitle(ep.title) });
    title.classList.add('ep-title');
    ol.appendChild(el('li', { cls: 'ep-row' + (ep === EPISODE ? ' is-current' : '') }, [
      el('span', { cls: 'ep-date' }, [niceDate(ep) + ' \u00b7 EP ' + pad3(ep.number), isFresh(ep) ? el('span', { cls: 'ep-new', text: 'NEW' }) : null]),
      title,
      el('span', { cls: 'ep-meta' }, [starsEl(r ? r.avg : 0), ' ' + ratingWords(r) + (link ? ' \u00b7 ' + link.name : '') + (best ? ' \u00b7 your best: ' + niceTitle(best.rank) : '')]),
      el('button', { type: 'button', cls: 'ep-play', 'data-ep': String(ep.number), 'aria-label': 'Play episode ' + pad3(ep.number) + ': ' + niceTitle(ep.title), text: 'Play' }),
    ]));
  });
  if (lab) lab.textContent = 'All episodes (' + EPISODES.length + ')';
}
function renderRating() {
  const span = document.getElementById('ds-rate');
  if (!span) return;
  const r = ratingFor(EPISODE.number), mine = myRating(EPISODE.number);
  span.textContent = '';
  span.appendChild(starsEl(r ? r.avg : 0));
  span.appendChild(document.createTextNode(' ' + ratingWords(r) + (mine ? '. You gave it ' + mine + (mine === 1 ? ' star.' : ' stars.') : '. Finish it to rate it.')));
}
function refreshEpisodeList() { boardRev++; renderEpisodeList(); renderRating(); }
function showRated() { refreshEpisodeList(); }

function renderNotes(ep) {
  const box = document.getElementById('ds-notes');
  if (!box) return;
  box.textContent = '';
  const link = storyLink(ep);
  box.appendChild(el('h2', {}, ['EP ' + pad3(ep.number) + ': ', link ? extLink(niceTitle(ep.title), link.url) : niceTitle(ep.title)]));
  box.appendChild(el('p', { cls: 'ep-line' }, [niceDate(ep) + '. ', link ? el('span', {}, ['The story: ', extLink(link.name, link.url), '.']) : null]));
  box.appendChild(el('p', { cls: 'ep-line', id: 'ds-rate' }));
  box.appendChild(el('h3', { text: 'What is real' }));
  box.appendChild(el('p', { text: (ep.notes && ep.notes.text) || '' }));
  const srcs = (ep.notes && ep.notes.sources) || ep.sources || [];
  if (hasFacts(ep)) {
    const got = ep.facts.filter((f, i) => factKnown(ep, i)).length;
    box.appendChild(el('h3', { text: 'Facts you have dug up: ' + got + ' of ' + ep.facts.length }));
    const ol = el('ol', { cls: 'facts' }), hidden = [], levels = ep.stages.concat(ep.boss ? [ep.boss] : []);
    ep.facts.forEach((f, i) => {
      if (!NOTES_OPEN[ep.number] && !factKnown(ep, i)) {
        const lvl = levels.findIndex((s) => (s.facts || []).indexOf(i) >= 0);
        const last = hidden[hidden.length - 1];
        if (last && last.lvl === lvl) last.n++; else hidden.push({ lvl: lvl, n: 1 });
        return;
      }
      const kids = [f.text + ' '];
      f.src.forEach((k, j) => { if (srcs[k]) { kids.push(j ? ', ' : '('); kids.push(extLink(srcs[k].name, srcs[k].url)); } });
      if (f.src.length) kids.push(')');
      ol.appendChild(el('li', {}, kids));
    });
    if (ol.childNodes.length) box.appendChild(ol);
    if (hidden.length) {
      const where = hidden.map((h) => h.n + ' in ' + (h.lvl >= 0 ? niceTitle(levels[h.lvl].name) : 'the episode'));
      const btn = el('button', { type: 'button', cls: 'linkish', text: 'Show me anyway' });
      btn.addEventListener('click', () => { NOTES_OPEN[ep.number] = true; renderNotes(ep); });
      box.appendChild(el('p', { cls: 'fact-locked' }, ['Still buried: ' + where.join(', ') + '. ', btn]));
    }
  }
  if (srcs.length) {
    const kids = ['Sources: '];
    srcs.forEach((s, i) => { if (i) kids.push(', '); kids.push(extLink(s.name, s.url)); });
    kids.push('.');
    box.appendChild(el('p', {}, kids));
  }
  renderRating();
  const cur = document.querySelectorAll('#ds-eplist-items .ep-row');
  cur.forEach((li) => { const b = li.querySelector('.ep-play'); li.classList.toggle('is-current', !!b && b.getAttribute('data-ep') === String(ep.number)); });
}

function playEpisode(num) {
  const ep = EPISODES.find((e) => e.number === num);
  if (!ep) return;
  audioInit();
  useEpisode(ep);
  G.run = newRun(); G.hero = ep.heroes[0]; G.paused = false;
  stopSong();
  setScene('ident', IdentScene);
  const list = document.getElementById('ds-eplist');
  if (list) list.open = false;
  try { G.canvas.scrollIntoView({ behavior: REDUCED ? 'auto' : 'smooth', block: 'center' }); } catch (err) { /* old browsers */ }
}
function wireEpisodeList() {
  const ol = document.getElementById('ds-eplist-items');
  if (!ol) return;
  ol.addEventListener('click', (e) => {
    const b = e.target && e.target.closest ? e.target.closest('.ep-play') : null;
    if (!b) return;
    e.preventDefault(); b.blur();
    playEpisode(Number(b.getAttribute('data-ep')));
  });
}
