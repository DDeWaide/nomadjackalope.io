// ---------------------------------------------------------------------------
// The board: every story from the last three months, pinned. The latest week
// sits in the middle with NEW on its corner; older ones scatter around it,
// tied together with red yarn. Stars are the players' average rating.
// Below the screen: the full dated list, and notes for the story in view.
// ---------------------------------------------------------------------------
const BOARD_DAYS = 91;
const BOARD_AREA = { x: 4, y: 18, w: 232, h: 96 };
const BOARD_CX = 120, BOARD_CY = 66;

function boardEpisodes() {
  const all = EPISODES.slice().reverse(), d0 = epDay(all[0]);
  return all.filter((ep) => d0 - epDay(ep) < BOARD_DAYS);
}
function isFresh(ep) { return epDay(EPISODES[EPISODES.length - 1]) - epDay(ep) < 7; }
function rectsHit(a, b, m) { return a.x < b.x + b.w + m && a.x + a.w + m > b.x && a.y < b.y + b.h + m && a.y + a.h + m > b.y; }
function shortDate(ep) { return String(ep.date).replace(/, \d{4}$/, ''); }

function boardLayout(list) {
  const A = BOARD_AREA, out = [];
  const fresh = list.filter(isFresh), rest = list.slice(fresh.length);
  // the latest week, in the middle: one big card, or a small cluster
  const L = fresh.length, w = L === 1 ? 88 : (L === 2 ? 74 : 60), cols = Math.min(3, L), chars = Math.floor((w - 10) / 6);
  const rows = [];
  for (let k = 0; k < L; k += cols) rows.push(fresh.slice(k, k + cols));
  const maxLines = L > 3 ? 2 : (L > 1 ? 3 : 4);
  const cardH = (ep) => 14 + Math.min(maxLines, wrapText(ep.title, chars).length) * 8 + 11;
  const rowH = rows.map((r) => Math.max.apply(null, r.map(cardH)));
  let y = Math.round(BOARD_CY - (rowH.reduce((a, b) => a + b, 0) + (rows.length - 1) * 5) / 2);
  rows.forEach((r, ri) => {
    let x = Math.round(BOARD_CX - (r.length * w + (r.length - 1) * 6) / 2);
    r.forEach((ep) => { out.push({ ep: ep, x: x, y: y, w: w, h: rowH[ri], kind: 'big', lines: maxLines, chars: chars }); x += w + 6; });
    y += rowH[ri] + 5;
  });
  // everything older, scattered around it, newest closest; smaller notes once the board fills up
  const tiers = [{ w: 52, h: 30, kind: 'note' }, { w: 38, h: 21, kind: 'tag' }, { w: 24, h: 12, kind: 'pin' }];
  for (let ti = 0; ti < tiers.length; ti++) {
    const T = tiers[ti], placed = out.slice(), res = [];
    let ok = true;
    for (let i = 0; i < rest.length; i++) {
      const ang = 2.75 + i * 2.39996, rad = 1 + i * 0.07;
      const tx = BOARD_CX + Math.cos(ang) * 74 * rad, ty = BOARD_CY + Math.sin(ang) * 30 * rad;
      let best = null, bd = Infinity;
      for (let yy = A.y; yy + T.h <= A.y + A.h; yy += 3) {
        for (let xx = A.x; xx + T.w <= A.x + A.w; xx += 3) {
          const r = { x: xx, y: yy, w: T.w, h: T.h };
          let hit = false;
          for (let k = 0; k < placed.length && !hit; k++) hit = rectsHit(placed[k], r, 3);
          if (hit) continue;
          const d = Math.pow(xx + T.w / 2 - tx, 2) + Math.pow((yy + T.h / 2 - ty) * 1.7, 2);
          if (d < bd) { bd = d; best = r; }
        }
      }
      if (!best) { ok = false; break; }
      best.ep = rest[i]; best.kind = T.kind;
      best.x += ((rest[i].number * 37) % 3) - 1; best.y += ((rest[i].number * 53) % 3) - 1;   // a little scatter
      placed.push(best); res.push(best);
    }
    if (ok || ti === tiers.length - 1) { out.push.apply(out, res); break; }
  }
  return out;
}

function drawOutlined(ctx, text, x, y, col, edge) {
  [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach((o) => drawText(ctx, text, x + o[0], y + o[1], edge));
  drawText(ctx, text, x, y, col);
}
function drawTick(ctx, x, y, col) {
  [[0, 2], [1, 3], [2, 4], [3, 3], [4, 2], [5, 1], [6, 0]].forEach((p) => R(ctx, x + p[0], y + p[1], 1, 2, col));
}
function drawBoardCard(ctx, c, on, best, t) {
  const ep = c.ep, lift = on ? -2 : 0, x = c.x, y = c.y + lift, rt = ratingFor(ep.number), avg = rt ? rt.avg : 0;
  R(ctx, c.x + 2, c.y + 3, c.w, c.h, '#4a3018');
  box(ctx, x, y, c.w, c.h, on ? '#ffffff' : '#ece6d2', on ? '#f2c230' : '#b9b09a');
  if (c.kind === 'pin') { drawText(ctx, pad3(ep.number), x + c.w / 2, y + 3, '#101426', { align: 'center' }); return; }
  if (c.kind === 'tag') {
    drawText(ctx, '#' + pad3(ep.number), x + 4, y + 3, '#101426');
    drawStars(ctx, x + 4, y + 13, avg, '#b9b09a');
    if (best) drawTick(ctx, x + c.w - 9, y + 3, '#3b8f6b');
    return;
  }
  R(ctx, x + 3, y + 3, c.w - 6, 8, '#101426');
  drawText(ctx, 'EP ' + pad3(ep.number), x + 5, y + 4, '#f2c230');
  if (c.kind === 'note') {
    drawText(ctx, shortDate(ep), x + 5, y + 13, '#6b6450');
    drawStars(ctx, x + 5, y + 22, avg, '#b9b09a');
    if (best) drawTick(ctx, x + c.w - 11, y + 13, '#3b8f6b');
    return;
  }
  if (c.w >= 80) drawText(ctx, shortDate(ep), x + c.w - 5, y + 4, '#b9c6ea', { align: 'right' });
  drawTextBlock(ctx, wrapText(ep.title, c.chars).slice(0, c.lines), x + 5, y + 14, '#101426', { lineHeight: 8 });
  drawStars(ctx, x + 5, y + c.h - 9, avg, '#b9b09a');
  if (rt && rt.n && c.w >= 74) drawText(ctx, '(' + rt.n + ')', x + 38, y + c.h - 10, '#6b6450');
  if (best) drawTick(ctx, x + c.w - 11, y + c.h - 9, '#3b8f6b');
}

const BoardScene = {
  enter() {
    this.t = 0; this.best = loadBest();
    this.list = boardEpisodes();
    this.cards = boardLayout(this.list);
    this.sel = Math.max(0, this.list.indexOf(EPISODE));
    if (EPISODE !== this.list[this.sel]) useEpisode(this.list[this.sel]);
    playSong('board');
  },
  pick(i) {
    if (i === this.sel || i < 0 || i >= this.list.length) return;
    this.sel = i; sfx('move');
    useEpisode(this.list[i]);                              // the notes below follow the story in view
  },
  open() {
    sfx('select');
    useEpisode(this.list[this.sel]);
    G.run = newRun();
    setScene('ident', IdentScene);
  },
  update(dt) {
    this.t += dt;
    if (G.tap) {
      let hit = null;
      for (let k = this.cards.length - 1; k >= 0 && !hit; k--) {
        const c = this.cards[k];
        if (G.tap.x >= c.x - 1 && G.tap.x < c.x + c.w + 1 && G.tap.y >= c.y - 1 && G.tap.y < c.y + c.h + 1) hit = c;
      }
      if (!hit && G.tap.y >= 117 && G.tap.y < 147 && this.t > 0.3) { this.open(); return; }
      if (!hit) return;
      const i = this.list.indexOf(hit.ep);
      if (i !== this.sel) { this.pick(i); return; }
      if (this.t > 0.3) this.open();
      return;
    }
    if (G.press.l) this.pick(this.sel - 1);                 // newer
    if (G.press.r) this.pick(this.sel + 1);                 // older
    if ((G.press.a || G.press.start) && this.t > 0.3) this.open();
  },
  draw(ctx) {
    drawCork(ctx);
    const pos = {};
    this.cards.forEach((c) => { pos[c.ep.number] = c; });
    for (let k = 0; k + 1 < this.list.length; k++) {        // red yarn, newest to oldest, pin to pin
      const a = pos[this.list[k].number], b = pos[this.list[k + 1].number];
      if (a && b) drawYarn(ctx, a.x + a.w / 2, a.y + 2, b.x + b.w / 2, b.y + 2);
    }
    const selEp = this.list[this.sel];
    this.cards.forEach((c) => { if (c.ep !== selEp) drawBoardCard(ctx, c, false, this.best[String(c.ep.number)], this.t); });
    this.cards.forEach((c) => { if (c.ep === selEp) drawBoardCard(ctx, c, true, this.best[String(c.ep.number)], this.t); });
    this.cards.forEach((c) => {
      const lift = c.ep === selEp ? -2 : 0;
      R(ctx, c.x + c.w / 2 - 2, c.y + lift, 4, 4, '#e02f3f'); R(ctx, c.x + c.w / 2 - 1, c.y + lift, 1, 1, '#ff9a9a');
      if (isFresh(c.ep)) drawOutlined(ctx, 'NEW', c.x + c.w - 13, c.y - 4 + lift, '#e02f3f', '#ffffff');
    });
    box(ctx, 62, 3, 116, 12, '#101426', '#e02f3f');
    drawText(ctx, 'THE EVIDENCE WALL', VW / 2, 6, '#ffffff', { align: 'center' });
    // the story in view
    const ep = selEp, rt = ratingFor(ep.number), b = this.best[String(ep.number)];
    box(ctx, 4, 117, 232, 30, '#101426', '#2a2850');
    drawText(ctx, 'EP ' + pad3(ep.number) + '  ' + ep.date, 9, 120, '#f2c230');
    const tag = rt ? (rt.n ? rt.avg.toFixed(1) + ' (' + rt.n + ')' : 'YOU') : 'NOT RATED';
    drawText(ctx, tag, 231, 120, '#b9c6ea', { align: 'right' });
    drawStars(ctx, 231 - textWidth(tag) - 34, 121, rt ? rt.avg : 0, '#4a4f6b');
    const hl = wrapText(ep.board || ep.title, 37);
    drawTextBlock(ctx, hl.slice(0, 2), 9, 129, '#ffffff');
    if (hl.length < 2 && b) drawText(ctx, 'YOUR BEST: ' + b.rank, 9, 138, '#7ed957');
    R(ctx, 0, 149, VW, 11, '#101426');
    drawText(ctx, this.list.length > 1 ? '< > PICK A THREAD    A: PULL IT' : 'A: PULL THE THREAD', VW / 2, 151, ((this.t * 2) | 0) % 2 ? '#ffffff' : '#b9c6ea', { align: 'center' });
  },
};

// ---- under the screen: the episode list, the notes, ratings ----------------
const FACTS_KEY = 'doomscroller.facts.v1';
let NOTES_ALL = false;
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
      el('span', { cls: 'ep-date' }, [niceDate(ep) + ' · EP ' + pad3(ep.number), isFresh(ep) ? el('span', { cls: 'ep-new', text: 'NEW' }) : null]),
      title,
      el('span', { cls: 'ep-meta' }, [starsEl(r ? r.avg : 0), ' ' + ratingWords(r) + (link ? ' · ' + link.name : '') + (best ? ' · your best: ' + niceTitle(best.rank) : '')]),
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
function refreshEpisodeList() { renderEpisodeList(); renderRating(); }
function showRated() { refreshEpisodeList(); }

function renderNotes(ep) {
  const box = document.getElementById('ds-notes');
  if (!box) return;
  box.textContent = '';
  const link = storyLink(ep);
  box.appendChild(el('h2', {}, ['EP ' + pad3(ep.number) + ': ', link ? extLink(niceTitle(ep.title), link.url) : niceTitle(ep.title)]));
  box.appendChild(el('p', { cls: 'ep-line' }, [niceDate(ep) + '. ', link ? el('span', {}, ['The story: ', extLink(link.name, link.url), '.']) : null]));
  box.appendChild(el('p', { cls: 'ep-line', id: 'ds-rate' }));
  box.appendChild(el('h3', { text: 'What actually happened' }));
  box.appendChild(el('p', { text: (ep.notes && ep.notes.text) || '' }));
  const srcs = (ep.notes && ep.notes.sources) || ep.sources || [];
  if (hasFacts(ep)) {
    const got = ep.facts.filter((f, i) => factKnown(ep, i)).length;
    box.appendChild(el('h3', { text: 'Facts you have dug up: ' + got + ' of ' + ep.facts.length }));
    const ol = el('ol', { cls: 'facts' }), hidden = [];
    ep.facts.forEach((f, i) => {
      if (!NOTES_ALL && !factKnown(ep, i)) {
        const lvl = ep.stages.findIndex((s) => (s.facts || []).indexOf(i) >= 0);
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
      const where = hidden.map((h) => h.n + ' in ' + (h.lvl >= 0 ? niceTitle(ep.stages[h.lvl].name) : 'the episode'));
      const btn = el('button', { type: 'button', cls: 'linkish', text: 'Show me anyway' });
      btn.addEventListener('click', () => { NOTES_ALL = true; renderNotes(EPISODE); });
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
  G.run = newRun(); G.paused = false;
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
