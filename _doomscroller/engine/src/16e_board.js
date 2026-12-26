// ---------------------------------------------------------------------------
// The wall: every story from the last three months, pinned under one bulb. The
// newest is the big one in the middle; older ones hang around it, tied in
// order with sagging red string. A loose thread runs from the chosen card to
// the strip below, and A pulls it. The tapes he found lately hang in their own
// weeks: water-stained, with a strip of old tape that says so.
// Below the screen: the full dated list, and notes for the story in view.
// ---------------------------------------------------------------------------
const BOARD_DAYS = 91;
const BOARD_AREA = [66, 50, 334, 222], BOARD_STRIP = 250;         // plain cork on the painting; the strip owns the rest
// A crowded wall: places measured by hand around the big card (172 to 296, 56 to 154), newest first, down the left side and
// up the right. Nothing hangs on anything. Each list serves as many stories as it has places.
const BOARD_RINGS = [
  { kind: 'mid', w: 76, h: 64, at: [[90, 42], [62, 111], [84, 181], [165, 172], [244, 184], [328, 184], [308, 108], [329, 38]] },
  { kind: 'tall', w: 53, h: 72, at: [[115, 44], [60, 54], [61, 144], [124, 173], [207, 167], [291, 173], [353, 144], [354, 54], [300, 44]] },
  { kind: 'tall', w: 53, h: 72, at: [[115, 44], [60, 54], [61, 144], [118, 173], [177, 167], [236, 173], [295, 167], [353, 144], [354, 54], [300, 44]] },
  { kind: 'slim', w: 53, h: 62, at: [[115, 43], [60, 40], [61, 112], [60, 184], [118, 176], [207, 180], [296, 176], [354, 184], [353, 112], [354, 40], [299, 43]] },
  { kind: 'slim', w: 53, h: 62, at: [[115, 43], [60, 40], [61, 112], [60, 184], [118, 178], [178, 171], [236, 180], [296, 176], [354, 184], [353, 112], [354, 40], [299, 43]] },
  { kind: 'slim', w: 53, h: 62, at: [[116, 42], [60, 40], [61, 112], [117, 114], [60, 184], [118, 185], [178, 173], [236, 180], [296, 176], [354, 184], [353, 112], [354, 40], [299, 43]] },
  { kind: 'slim', w: 53, h: 62, at: [[116, 42], [60, 40], [61, 112], [117, 114], [60, 184], [118, 185], [178, 173], [236, 180], [296, 185], [354, 184], [299, 114], [355, 112], [354, 40], [299, 42]] },
];
// Few cards, or more than any list holds, take the first of these sizes at which all find a place. gap < 0: corners may overlap.
const BOARD_TIERS = [{ kind: 'note', w: 90, h: 76, gap: 3 }, { kind: 'tag', w: 60, h: 52, gap: -5 }, { kind: 'pin', w: 44, h: 37, gap: -3 }];

// Tonight's story first, then back through the weeks. A lost tape hangs until this device has played it, however old its story is.
function boardEpisodes() {
  const top = newestEp(), d0 = epDay(top);
  return [top].concat(EPISODES.slice().reverse().filter((ep) => ep !== top && (d0 - epDay(ep) < BOARD_DAYS || (ep.lost && (ep === EPISODE || !tapePlayed(ep))))));
}
function isFresh(ep) { return !ep.lost && epDay(newestEp()) - epDay(ep) < 7; }
function rectsHit(a, b, m) { return a.x < b.x + b.w + m && a.x + a.w + m > b.x && a.y < b.y + b.h + m && a.y + a.h + m > b.y; }
function shortDate(ep) { return String(ep.date).replace(/, \d{4}$/, ''); }

// list: tonight's first. It hangs in the middle; the others go around it in order, so the string runs round the board like
// a clock hand. Without a measured place each takes the free one nearest to its own point on that ring.
function boardLayout(list) {
  const r0 = uiRect('scene_wall', ['cards', 'board'], BOARD_AREA), A = { x: r0[0] - 4, y: r0[1] - 4, x1: r0[0] + r0[2] + 6, y1: Math.min(r0[1] + r0[3], BOARD_STRIP - 2) };
  const rest = list.slice(1), n = rest.length, many = n > 5, bw = many ? 124 : 146, bh = many ? 98 : 108, cx = Math.round((A.x + A.x1) / 2), top = r0[1] + 6;
  const out = [{ ep: list[0], x: cx - (bw >> 1), y: top, w: bw, h: bh, kind: 'big' }], cy = top + bh / 2, ring = many && BOARD_RINGS.find((r) => r.at.length >= n);
  if (ring) {
    const last = ring.at.length - 1;
    rest.forEach((ep, i) => { const q = ring.at[Math.round((i * last) / (n - 1))]; out.push({ ep: ep, kind: ring.kind, x: q[0], y: q[1], w: ring.w, h: ring.h }); });
  } else for (let ti = 0; ti < BOARD_TIERS.length; ti++) {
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
  out.forEach((c, i) => {                                            // the picture's place inside the card. A recovered one is stuck on lower, under its tape
    const slim = c.kind === 'tall' || c.kind === 'slim', small = c.kind === 'tag' || c.kind === 'pin';
    c.tape = !!c.ep.lost && !small; c.m = i ? (slim ? 3 : 4) : 6; c.fresh = isFresh(c.ep); c.top = c.tape && i ? 13 : c.m; c.pw = c.w - c.m * 2;
    c.ph = { big: c.h - 43, note: c.tape ? 43 : 41, mid: c.tape ? 34 : 32, tall: c.tape ? 32 : 41, slim: c.tape ? 22 : 31, tag: 28, pin: 18 }[c.kind];
  });
  out.forEach((c, i) => { const m = c.ep.number; c.tilt = i ? [0.04, -0.034, 0.028, -0.045, 0.036][m % 5] : -0.014; c.pin = Math.round(c.w / 2 + ((m * 37) % 9) - 4); c.lift = 0; });
  // a pin's head sticks up over the edge of its card: move it along until it covers nobody's words
  const words = (c) => { const y = c.y + c.top + c.ph + 2, two = c.kind === 'mid' && !c.tape, w = txtW(shortDate(c.ep), 'ui') + 4; return [c.kind === 'big' || c.tape && c.kind === 'mid' ? [c.x + 2, y, c.w - 4, 13] : [c.x + 2, two ? y + 12 : y, Math.min(c.w - 4, w), c.y + c.h - y - (two ? 12 : 0)]]; };
  out.forEach((c, i) => {
    if (!i) return;
    const at = c.tape ? c.pin - Math.round(c.w * 0.2) : c.pin, free = (p) => p > 4 && p < c.w - (c.tape ? 26 : 10) && out.every((o) => o === c || words(o).every((r) => c.x + p + 10 < r[0] || c.x + p - 2 > r[0] + r[2] || c.y + 5 < r[1] || c.y - 8 >= r[1] + r[3]));
    c.pin = at;                                                      // the right end of a tape is the high one: no pin through the writing
    for (let d = 0; d < c.w; d += 3) { if (free(at - d)) { c.pin = at - d; break; } if (free(at + d)) { c.pin = at + d; break; } }
  });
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
// ---- old tape ---------------------------------------------------------------------------
// His marker, made small: a little pixel is ink when enough of the big letters lies under it.
const tapeWords = {};
function tapeWord(text, k, col) {
  const id = text + k + col;
  if (tapeWords[id]) return tapeWords[id];
  const w = txtW(text, 'hand') + 8, h = fontCap('hand') + 12, big = makeCanvas(w, h), bg = big.getContext('2d');
  txt(bg, text, 4, 5, 'hand', '#ffffff');
  const a = bg.getImageData(0, 0, w, h).data, c = makeCanvas(Math.ceil(w * k), Math.ceil(h * k)), g = c.getContext('2d');
  for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) {
    const x0 = x / k, x1 = Math.min(w, (x + 1) / k), y0 = y / k, y1 = Math.min(h, (y + 1) / k);
    let sum = 0;
    for (let v = Math.floor(y0); v < y1; v++) for (let u = Math.floor(x0); u < x1; u++) if (a[(v * w + u) * 4 + 3]) sum += (Math.min(x1, u + 1) - Math.max(x0, u)) * (Math.min(y1, v + 1) - Math.max(y0, v));
    if (sum * k * k > 0.56) R(g, x, y, 1, 1, col);
  }
  tapeWords[id] = c;
  return c;
}
// A strip of yellowed tape with his writing on it: torn ends, brown edges, a few creases. k: how large the writing is, tilt as in uiTilt.
const tapeStrips = {};
function tapeStrip(text, k, seed, tilt, wide) {                      // wide: its length, for a strip without words
  const id = [text, k, seed, tilt, wide].join('|');
  if (tapeStrips[id]) return tapeStrips[id];
  const word = tapeWord(text, k, '#a8142a'), w = wide || word.width + (k < 0.5 ? 2 : 4), h = Math.round(18 * k) + 6, c = makeCanvas(w, h), g = c.getContext('2d'), im = g.createImageData(w, h), d = im.data, teeth = [0, 2, 1, 3, 1, 2, 0, 3, 1, 2, 0, 2, 1, 3, 1, 0];
  const cr = [0, 1, 2].map((i) => Math.round(w * (0.16 + 0.34 * i) + hash01(seed * 5 + i) * w * 0.1));
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const l = teeth[(y + seed) % 16], r = w - 1 - teeth[(y + seed * 3 + 6) % 16], e = Math.min(x - l, r - x), i = (y * w + x) * 4;
    if (e < 0) continue;
    let v = y === 0 ? 1.13 : (y === h - 1 ? 0.6 : (y === h - 2 ? 0.86 : 1));
    if (e === 0) v *= 0.72; else if (e < 4) v *= 0.9;
    cr.forEach((q, j) => { const at = x - q - Math.round(y * (j % 2 ? 0.4 : -0.3)); if (at === 0) v *= 0.84; else if (at === 1) v *= 1.07; });
    if (Math.sin(x * 0.19 + seed) + Math.sin(y * 0.6 + x * 0.07 + seed) > 1.15) v *= 0.93;
    if (hash01(x * 7 + y * 131 + seed * 977) > 0.92) v *= 0.93;
    d[i] = clamp(216 * v, 0, 255); d[i + 1] = clamp(184 * v, 0, 255); d[i + 2] = clamp(104 * v, 0, 255); d[i + 3] = 244;
  }
  g.putImageData(im, 0, 0); g.drawImage(word, (w - word.width) >> 1, Math.round((h - word.height) / 2));
  return (tapeStrips[id] = uiTilt(c, tilt));
}
// Water has been here: the ink is washed out inside, and a brown tide line shows how far it came. Twice.
function boardStain(g, w, h, seed, low) {                            // low: from here down there are words, so it stays faint
  const im = g.getImageData(0, 0, w, h), d = im.data, ph = seed * 1.7;
  [[w * 0.86, h * 0.6, Math.min(w, h) * 0.62], [w * 0.2, h * 0.92, Math.min(w, h) * 0.4]].forEach((b, n) => {
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const dx = x - b[0], dy = (y - b[1]) * 1.15, a = Math.atan2(dy, dx), r = b[2] * (1 + 0.16 * Math.sin(a * 2 + ph + n) + 0.09 * Math.sin(a * 3 + ph * 2) + 0.05 * Math.sin(a * 7 + ph)), q = Math.hypot(dx, dy) - r + Math.sin(x * 0.37 + ph) * Math.sin(y * 0.31 + ph * 2) * 2.4 + Math.sin(x * 0.9 + y * 0.7 + ph) * 0.7, i = (y * w + x) * 4;
      if (q > 1 || !d[i + 3]) continue;
      const line = q > -1 ? 0.5 : (q > -2.2 ? 0.8 : (q > -7 && q < -5.6 ? 0.78 : 0)), m = (d[i] + d[i + 1] + d[i + 2]) / 3;
      if (line) { const f = lerp(line + (hash01(x * 3 + y * 57 + seed) > 0.8 ? 0.12 : 0), 1, y > low ? 0.65 : 0); d[i] *= f; d[i + 1] *= lerp(f, 1, -0.12); d[i + 2] *= lerp(f, 1, -0.3); continue; }
      const k = y > low ? 0.2 : 0.42;                                  // paler, browner
      d[i] = lerp(d[i], m * 0.5 + 118, k); d[i + 1] = lerp(d[i + 1], m * 0.5 + 98, k); d[i + 2] = lerp(d[i + 2], m * 0.5 + 62, k);
    }
  });
  g.putImageData(im, 0, 0);
}
// One clipping: the story's picture, its number and date, the stars, and a tick when he has been through it.
// The paper is tilted first and the words are printed after, so they stay crisp.
function boardCardArt(c, best) {
  const ep = c.ep, k = c.kind, big = k === 'big', slim = k === 'tall' || k === 'slim', w = c.w, h = c.h, rt = ratingFor(ep.number), avg = rt ? rt.avg : 0, src = uiPaper(w, h, { base: c.tape ? '#d0bd8b' : (big ? '#e6dcbf' : '#d8cdad'), seed: ep.number * 13 + 3, grain: 0.7 }), g = src.getContext('2d');
  const m = c.m, pw = c.pw, ph = c.ph, from = uiThumbName(ep, pw, ph), pic = uiThumb(ep, pw, ph), y = c.top + ph;
  R(g, m, c.top, pw, ph, '#1a1622');
  if (pic) g.drawImage(pic, m, c.top);
  R(g, m, c.top, pw, 1, '#0b0912'); R(g, m, c.top, 1, ph, '#0b0912');
  if (c.tape) boardStain(g, w, h, ep.number, y);
  const print = (cv) => {
    const q = cv.getContext('2d'), at = (x, yy) => uiTiltPt(cv, x, yy), num = pad3(ep.number), full = [0, 0, cv.width, cv.height], word = (s, x, yy, font, col, al, sp) => { const p = at(x, yy); uiTxt(q, full, s, p[0], p[1], font, col, { align: al, sp: sp || 0 }); };
    const day = shortDate(ep), soft = c.tape ? '#46361f' : '#5c4f39';
    if (big) { word(num, m + 2, y + 5, 'body', UI_INK); word(day, w - m - 2, y + 8, 'ui', soft, 'r'); }
    else if (slim) { word(num, m + 1, y + 3, 'ui', UI_INK); word(day, m + 1, y + 15, 'ui', soft, 'l', txtW(day, 'ui') > pw - 2 ? -1 : 0); }
    else if (k === 'mid') { word(num, c.tape ? 3 : m + 1, y + 3, 'ui', UI_INK); if (c.tape) word(day, w - 3, y + 3, 'ui', soft, 'r'); else word(day, m + 1, y + 16, 'ui', soft); }
    else { word(num, k === 'pin' ? w / 2 : m + 1, y + (k === 'note' ? 6 : 4), 'ui', UI_INK, k === 'pin' ? 'c' : 'l'); if (k === 'note') word(day, w - m - 2, y + 6, 'ui', soft, 'r'); }
    if (big) { const p = at(m + 1, y + 24); uiStars(q, p[0], p[1], avg, 'pale'); } else if (!c.tape && (k === 'note' || k === 'mid')) { const p = k === 'note' ? at(m + 1, y + 20) : at(w - m - 40, y + 5); boardStars(q, p[0], p[1], avg); }
    if (best && k !== 'pin') {
      const p = c.tape && !big && !slim ? at(w - m - 14, y - 13) : at(w - m - (slim ? 12 : 14), y + (big ? 24 : (k === 'note' ? 18 : (k === 'mid' ? 16 : (slim ? 3 : 4)))));
      if (c.tape && !big && !slim) [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach((o) => uiTick(q, p[0] + o[0], p[1] + o[1], '#efe4c4'));       // on the picture it needs an edge
      uiTick(q, p[0], p[1], '#1f7a4d');
    }
    return cv;
  };
  const strip = c.tape ? tapeStrip('RECOVERED', big || k === 'note' ? 0.6 : (slim ? 0.48 : 0.56), ep.number, -0.15) : null;
  const tilted = print(uiTilt(src, c.tilt));                         // before the straight one: the paper it is cut from must still be blank
  return { flat: print(src), tilted: tilted, from: from, strip: strip };
}

// ---- the machine that takes the lost tapes ---------------------------------------------
// Painted here once, in a few shades with a grain between them, and lit afterwards like the paintings. TapeScene (12_scene_open.js) plays with it.
const TAPE_SLOT = [66, 86, 320, 46], TAPE_MID = 226, TAPE_IN = 0.82, TAPE_ON = 1.05, TAPE_END = 1.57;       // slot x, y, w, h; the middle of it; the flap falls; the picture comes; over
const TAPE_METAL = ['#090807', '#110f0d', '#1a1714', '#25211c', '#322d26', '#423b32', '#564d41', '#6e6454', '#8a7e6a', '#ad9f87', '#d2c5a9'];
const TAPE_BLACK = ['#050508', '#0a0a0e', '#101015', '#17171e', '#1f1f28', '#2a2a34', '#383842', '#4b4b55', '#66656c', '#8d8a8c'];
const TAPE_WOOD = ['#060403', '#0e0906', '#18100b', '#241810', '#322116', '#432d1d', '#573b26', '#704d31', '#8f6642'];
const TAPE_PAPER = ['#5c4a2e', '#7d6842', '#a08a5e', '#bfa878', '#d6c293', '#e5d5ab', '#efe3c2', '#f6eed6'];
function tapePaint(g, x0, y0, w, h, ramp, fn) {                      // fn(x, y) gives a brightness from 0 to 1, or less than 0 for nothing
  const c = makeCanvas(w, h), cg = c.getContext('2d'), im = cg.createImageData(w, h), d = im.data, pal = ramp.map(hexRgb), n = ramp.length - 1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const v = fn(x, y);
    if (v < 0) continue;
    const f = clamp(v, 0, 1) * n, b = Math.floor(f), q = pal[Math.min(n, b + (f - b > 0.15 + 0.7 * hash01(x * 3 + y * 613) ? 1 : 0))], i = (y * w + x) * 4;
    d[i] = q[0]; d[i + 1] = q[1]; d[i + 2] = q[2]; d[i + 3] = 255;
  }
  cg.putImageData(im, 0, 0); g.drawImage(c, x0, y0);
}
const tapeRows = {};
function tapeStreak(x, y, s) {                                       // brushed metal, one hair at a time
  const r = tapeRows[s * 400 + y] || (tapeRows[s * 400 + y] = [hash01(y * 5 + s) * 50, 12 + hash01(y * 7 + s) * 34]);
  return hash01(y * 131 + s + Math.floor((x + r[0]) / r[1]) * 17);
}
const tapeKit = { box: null, flap: null, top: null, spine: {}, step: 0 };
// The wall calls this now and then while it stands still, a piece at a time, so that nothing hitches when a tape is pulled.
function tapeWarm() { if (tapeKit.step < TAPE_STEPS.length) tapeMachine(tapeKit.step + 1); else if (!tapeKit.flap) tapeFlap(); else tapeTop(); }
function tapeMachine(upTo) {
  if (!tapeKit.box) { tapeKit.box = makeCanvas(W, H); R(tapeKit.box.getContext('2d'), 0, 0, W, H, '#050406'); }
  while (tapeKit.step < (upTo || TAPE_STEPS.length)) TAPE_STEPS[tapeKit.step++](tapeKit.box.getContext('2d'));
  return tapeKit.box;
}
const TAPE_STEPS = [(g) => {                                         // the shelf, and the shadow the machine throws on it
  tapePaint(g, 0, 208, W, 112, TAPE_WOOD, (x, y) => {
    const grain = Math.sin(y * 1.1 + Math.sin(x * 0.013 + 2) * 5 + Math.sin(x * 0.041) * 1.6) * 0.07 + (tapeStreak(x, y, 9) - 0.5) * 0.16, board = (y === 47 || y === 96) ? -0.22 : (y === 48 || y === 97 ? 0.1 : 0), near = y / 112;
    return y < 6 ? 0.02 : 0.3 + near * 0.24 + grain + board - Math.max(0, 1 - (y - 6) / 22) * 0.3;
  });
  tapePaint(g, 330, 258, 112, 46, TAPE_WOOD, (x, y) => { const r = Math.hypot(x - 55, (y - 22) * 2.45) + Math.sin(x * 0.4) * 0.8, a = Math.atan2(y - 22, x - 55); return r > 52 || r < 47 || Math.sin(a * 1.5 + 0.6) > 0.82 ? -1 : 0.16 + 0.05 * Math.sin(a * 9); });       // where the mug stood
}, (g) => {                                                          // front: a metal face with a black inlay for the slot and the clock
  tapePaint(g, 0, 56, W, 154, TAPE_METAL, (x, y) => {
    if (y < 4) return y === 3 ? 0.62 : 0.1 + 0.05 * tapeStreak(x, y, 3);                                       // the lid, edge on
    if (y > 147) return y > 150 ? 0.03 : 0.12;
    const s = tapeStreak(x, y, 3), smear = Math.sin(x * 0.021 + y * 0.05) * 0.03;
    let v = 0.47 + (s - 0.5) * 0.17 + smear - (y / 154) * 0.1;
    if (y === 4) v = 0.86; else if (y === 5) v = 0.7; else if (y > 144) v -= (y - 144) * 0.09;
    if (y === 93) v = 0.13; else if (y === 94) v = 0.72;                                                       // the seam between inlay and keys
    return v;
  });
}, (g) => {
  const S0 = TAPE_SLOT, sx = S0[0], sy = S0[1], sw = S0[2], sh = S0[3];
  tapePaint(g, 34, 66, 440, 78, TAPE_BLACK, (x, y) => {
    const e = Math.min(x, y, 439 - x, 77 - y);
    if (e < 1) return (y > 38) === (x < 0) ? 0.1 : (y < 2 ? 0.05 : 0.55);
    if (e < 2) return 0.12;
    return 0.27 + (hash01(x * 7 + y * 191) - 0.5) * 0.05 + (tapeStreak(x, y, 21) - 0.5) * 0.05 - y * 0.001;
  });
  // the opening: a bevelled frame and the dark behind the flap
  tapePaint(g, sx - 7, sy - 7, sw + 14, sh + 14, TAPE_BLACK, (x, y) => {
    const w = sw + 14, h = sh + 14, e = Math.min(x, y, w - 1 - x, h - 1 - y), top = y === e, bot = h - 1 - y === e;
    if (e < 6) return (top ? 0.2 : (bot ? 0.62 : (x === e ? 0.3 : 0.44))) - (e === 0 ? 0.12 : 0) + (e === 5 && bot ? 0.2 : 0);
    const yy = y - 7, xx = x - 7;
    return Math.max(0, 0.02 + (yy > sh - 9 ? 0.14 * (yy - sh + 9) / 9 : 0) + (xx < 6 || xx > sw - 7 ? 0.1 : 0));
  });
}, (g) => {                                                          // keys: back, play, forward, stop, eject
  [0, 1, 2, 3, 4].forEach((k) => {
    const x = 74 + k * 50, y = 164, w = 44, h = 24;
    tapePaint(g, x - 2, y - 2, w + 4, h + 5, TAPE_METAL, (u, v) => (u === 0 || v === 0 || u === w + 3 || v > h + 2 ? 0.08 : (v === 1 ? 0.92 : (u === 1 ? 0.72 : (v > h - 1 ? 0.2 : (u === w + 2 ? 0.26 : 0.56 + (tapeStreak(u, v, 40 + k) - 0.5) * 0.12 - v * 0.005))))));
    const ink = '#1a1714', cx = x + 21, cy = y + 11, tri = (a, dir) => { for (let i = 0; i < 6; i++) R(g, dir > 0 ? a + i : a - i, cy - 5 + i, 1, 11 - i * 2, ink); };
    if (k === 0) { tri(cx + 1, -1); tri(cx + 8, -1); } else if (k === 1) tri(cx - 2, 1); else if (k === 2) { tri(cx - 7, 1); tri(cx, 1); } else if (k === 3) R(g, cx - 5, cy - 5, 11, 11, ink); else { for (let i = 0; i < 6; i++) R(g, cx - i, cy - 5 + i, 1 + i * 2, 1, ink); R(g, cx - 5, cy + 3, 11, 2, ink); }
  });
  // the clock window
  tapePaint(g, 398, 82, 70, 46, TAPE_BLACK, (x, y) => { const e = Math.min(x, y, 69 - x, 45 - y); return e < 2 ? (y < 2 ? 0.1 : (y > 43 ? 0.6 : 0.34)) : 0.05 + (x - y * 0.8 > 34 && x - y * 0.8 < 48 ? 0.07 : 0) + (x - y * 0.8 > 52 && x - y * 0.8 < 55 ? 0.05 : 0); });
  // an eye for the remote control. He has seen to that
  tapePaint(g, 400, 162, 34, 22, TAPE_BLACK, (x, y) => (Math.min(x, y, 33 - x, 21 - y) < 1 ? 0.5 : 0.08));
  R(g, 402, 164, 30, 18, '#2a0a10'); R(g, 402, 164, 30, 2, '#4a141c');
  g.drawImage(tapeStrip('', 0.78, 11, -0.1, 42), 395, 161);
  // the tracking wheel
  tapePaint(g, 444, 160, 25, 26, TAPE_METAL, (x, y) => { const r = Math.hypot(x - 12, y - 12), a = Math.atan2(y - 12, x - 12); return r > 12.4 ? (r < 13.4 && y > 12 ? 0.05 : -1) : (r > 10.5 ? 0.3 + 0.3 * Math.sin(a * 14) - y * 0.01 : (r > 9.5 ? 0.12 : 0.6 - 0.25 * Math.cos(a - 2.2) - (Math.abs(x - 12) < 1.2 && y < 9 ? 0.6 : 0))); });
  [[14, 76], [14, 196], [466, 196]].forEach((p) => tapePaint(g, p[0] - 4, p[1] - 4, 9, 9, TAPE_METAL, (x, y) => { const r = Math.hypot(x - 4, y - 4); return r > 4.3 ? -1 : (Math.abs(x + y - 8) < 1 ? 0.06 : 0.62 - (x + y) * 0.035); }));
  for (let i = 0; i < 26; i++) {                                     // scratches
    const x = Math.floor(hash01(i + 700) * 470), y = 62 + Math.floor(hash01(i + 730) * 140), l = 3 + Math.floor(hash01(i + 760) * 12), s = hash01(i + 790) > 0.5 ? 1 : -1;
    if (x > 34 && x < 474 && y > 60 && y < 146) continue;
    g.globalAlpha = 0.35; for (let k = 0; k < l; k++) R(g, x + k, y + Math.round(k * 0.3 * s), 1, 1, k % 3 ? '#a2957d' : '#d2c5a9'); g.globalAlpha = 1;
  }
}];
function tapeFlap() {                                                // hangs from its upper edge
  if (tapeKit.flap) return tapeKit.flap;
  const w = TAPE_SLOT[2], h = TAPE_SLOT[3], c = tapeKit.flap = makeCanvas(w, h);
  tapePaint(c.getContext('2d'), 0, 0, w, h, TAPE_BLACK, (x, y) => (y < 1 ? 0.5 : (y > h - 3 ? 0.62 - (h - 1 - y) * 0.12 : (x < 1 || x > w - 2 ? 0.14 : 0.33 + (tapeStreak(x, y, 60) - 0.5) * 0.06 - y * 0.003 + (y === 6 || y === 8 ? -0.12 : 0) + (y === 7 || y === 9 ? 0.06 : 0)))));
  return c;
}
// The shell from above, foreshortened: ridges, two windows with the reels in them, a bare patch where a label was.
const TAPE_W = 336, TAPE_D = 74, TAPE_H = 50;
function tapeTop() {
  if (tapeKit.top) return tapeKit.top;
  const w = TAPE_W, h = TAPE_D, c = tapeKit.top = makeCanvas(w, h), g = c.getContext('2d');
  tapePaint(g, 0, 0, w, h, TAPE_BLACK, (x, y) => {
    const e = Math.min(x, w - 1 - x);
    if (y > h - 3) return 0.95;
    if (e < 2) return 0.66;
    let v = 0.52 + (hash01(x * 5 + y * 77) - 0.5) * 0.09;
    if (e > 5 && e < 26 && y > 8 && y < h - 10) v += (x % 5 === 0 ? 0.16 : (x % 5 === 1 ? -0.16 : 0));                       // ridges for the thumbs
    if (y === 6 || x === 31 || x === w - 32) v -= 0.2; if (y === 7 || x === 32 || x === w - 31) v += 0.12;
    return v;
  });
  [84, w - 84].forEach((cx, n) => {
    const ww = 88, hh = 40, x0 = cx - 44, y0 = 18;
    tapePaint(g, x0, y0, ww, hh, TAPE_BLACK, (x, y) => (Math.min(x, y, ww - 1 - x, hh - 1 - y) < 1 ? (y > 20 ? 0.62 : 0.1) : 0.09));
    tapePaint(g, x0 + 1, y0 + 1, ww - 2, hh - 2, TAPE_WOOD, (x, y) => {                                      // the pack of tape: more on the left, he never got far
      const r = Math.hypot(x - 43, (y - 19) * 2.05), R1 = n ? 30 : 41;
      return r > R1 ? -1 : (r < 19 ? -1 : 0.3 + 0.1 * Math.sin(r * 2.1) + 0.16 * Math.max(0, Math.cos(Math.atan2(y - 19, x - 43) * 2 + 0.6)));
    });
    tapePaint(g, x0 + 1, y0 + 1, ww - 2, hh - 2, TAPE_PAPER, (x, y) => {                                     // the hub, with its teeth
      const dx = x - 43, dy = (y - 19) * 2.05, r = Math.hypot(dx, dy), a = Math.atan2(dy, dx) + n * 0.4;
      return r > 18 ? -1 : (r > 11 ? 0.62 - y * 0.008 : (r > 8 && Math.cos(a * 6) > 0.45 ? 0.72 : -1));
    });
    g.globalAlpha = 0.14; for (let k = 0; k < 14; k++) R(g, x0 + 18 + k - (k >> 1), y0 + 2 + k * 2, 10, 2, '#cfe4ff'); g.globalAlpha = 1;       // glare
  });
  tapePaint(g, w / 2 - 34, 16, 68, 44, TAPE_BLACK, (x, y) => (Math.min(x, y, 67 - x, 43 - y) < 1 ? 0.28 : 0.5 + (hash01(x * 11 + y * 57) - 0.5) * 0.12 + (Math.sin(x * 0.3) + Math.sin(y * 0.5 + x * 0.1) > 1.1 ? 0.12 : 0)));
  for (let i = 0; i < 7; i++) R(g, w / 2 - 3 + i - (i > 3 ? (i - 3) * 2 : 0) + (i > 3 ? 3 : 0), 24 + i, 1, 1, '#66656c');
  return c;
}
// The side that faces him: black plastic and a paper label that has been wet, with the day in his hand.
function tapeSpine(ep) {
  const k = ep.number;
  if (tapeKit.spine[k]) return tapeKit.spine[k];
  const w = TAPE_W, h = TAPE_H, c = tapeKit.spine[k] = makeCanvas(w, h), g = c.getContext('2d'), lx = 50, lw = 236, lh = 38, day = shortDate(ep), f = txtW(day, 'scrawl') < lw - 60 ? 'scrawl' : 'hand';
  tapePaint(g, 0, 0, w, h, TAPE_BLACK, (x, y) => {
    const e = Math.min(x, w - 1 - x);
    if (y < 2) return 1 - y * 0.24;
    if (y > h - 3) return 0.06;
    if (e < 2) return 0.5;
    let v = 0.46 - y * 0.003 + (hash01(x * 5 + y * 77) - 0.5) * 0.06;
    if (e > 7 && e < 40 && y > 9 && y < h - 10) v += (y % 5 === 0 ? 0.2 : (y % 5 === 1 ? -0.14 : 0));
    return v;
  });
  const p = uiPaper(lw, lh, { base: '#dccb9c', seed: 40 + k, grain: 0.9, age: 16 }), q = p.getContext('2d');
  R(q, 0, 0, lw, 3, '#b3404a'); R(q, 6, lh - 7, lw - 12, 1, '#8c9bb4'); R(q, 6, 9, 20, 1, '#8c9bb4'); R(q, lw - 34, 9, 28, 1, '#8c9bb4');
  const wx = Math.round((lw - txtW(day, f)) / 2) - 6;
  txt(q, day, wx + 1, 8, f, '#7d1020'); txt(q, day, wx, 7, f, UI_MARK);
  boardStain(q, lw, lh, k * 3 + 1, -1);
  g.drawImage(p, lx, 6);
  R(g, lx, 6 + lh, lw, 1, '#050508'); R(g, lx + lw, 7, 1, lh, '#050508');
  g.fillStyle = '#0a0a0e'; g.beginPath(); g.moveTo(lx + lw + 1, 5); g.lineTo(lx + lw - 11, 5); g.lineTo(lx + lw + 1, 15); g.fill();                    // a corner has let go
  for (let i = 0; i < 9; i++) R(g, lx + lw - 11 + i, 7 + i, 10 - i > 0 ? 3 : 1, 1, i % 2 ? '#c9b684' : '#efe3c2');
  return c;
}
// d: how far it still sticks out, in pixels. Nearer things are a little larger.
function drawTapeShell(g, ep, d, dark) {
  const S0 = TAPE_SLOT, lip = S0[1] + 4, near = 0.893 * (1 + d * 0.00105), y1 = lip + d, y0 = y1 - 62 * (1 + d * 0.0008), top = tapeTop(), sp = tapeSpine(ep);
  const wide = (y) => TAPE_W * 0.893 * (1 + Math.max(0, y - lip) * 0.00105), from = Math.max(lip, Math.round(y0));
  for (let y = from; y < Math.round(y1); y++) { const w = Math.round(wide(y)), v = Math.floor((y - y0) / (y1 - y0) * TAPE_D); g.drawImage(top, 0, clamp(v, 0, TAPE_D - 1), TAPE_W, 1, Math.round(TAPE_MID - w / 2), y, w, 1); }
  const w = Math.round(TAPE_W * near), h = Math.round(TAPE_H * near), x = Math.round(TAPE_MID - w / 2), y = Math.round(y1);
  g.drawImage(sp, 0, 0, TAPE_W, TAPE_H, x, y, w, h);
  if (dark > 0) { g.globalAlpha = dark; R(g, x, y, w, h, '#020204'); g.globalAlpha = 1; }
  return [x, y, w, h];
}

// ---- the wall itself -------------------------------------------------------------------
let boardRev = 0;                                                   // goes up when ratings change, so the cards are drawn again
const BoardScene = {
  enter() {
    this.t = 0; this.go = false; this.waited = 0; this.best = loadBest(); this.pull = -1; this.swing = 1; this.typed = 0; this.cues = {};
    this.list = boardEpisodes(); this.cards = null; this.rev = boardRev;
    this.sel = Math.max(0, this.list.indexOf(EPISODE));
    if (EPISODE !== this.list[this.sel]) useEpisode(this.list[this.sel]);
    this.warm = this.list.some((ep) => ep.lost) ? 1.4 : Infinity;    // when to start painting the machine that takes the tapes
    Assets.need(['scene_wall', 'stringset', 'logo_small'].concat(this.list.map(epCard), [epArt(EPISODE), epArt(this.list[0])], this.warm < 9 ? ['scene_monitor'] : []));
    playSong('wall'); ambience('basement'); needAudio(['ident', 'coldopen']);
    Post.set({ bloom: 0.2, vignette: 0.55 });
  },
  layout() { this.cards = boardLayout(this.list); this.order = boardOrder(this.cards); this.tapes = this.cards.filter((c) => c.tape).sort((a, b) => a.x - b.x); const p = this.pinOf(this.cards[this.sel]); this.end = [p[0], p[1]]; },
  up(c) { return Math.round(c.lift * (this.cards.length > 6 ? 4 : 6)); },       // how far the chosen card comes up: less where the wall is full
  pinOf(c) { return [c.x + c.pin, c.y + 3 - this.up(c)]; },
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
    if (this.t > this.warm && this.pull < 0) { this.warm = this.t + 0.12; tapeWarm(); }
    this.t += dt; this.typed += dt * 90; this.swing = Math.max(0, this.swing - dt * 0.9); FX.step(dt);
    if (this.rev !== boardRev) { this.rev = boardRev; this.cards.forEach((c) => { c.art = null; }); }
    this.cards.forEach((c, i) => { c.lift = clamp(c.lift + (this.list[this.sel] === c.ep ? dt : -dt) / 0.12, 0, 1); uiCue(this, 'pin' + i, 0.05 + i * 0.055, () => { if (i < 7) uiSfx('pin', { vol: 0.5, rate: 0.9 + i * 0.05 }); }); });
    const p = this.pinOf(this.cards[this.sel]), k = Math.min(1, dt * 16);
    this.end[0] += (p[0] - this.end[0]) * k; this.end[1] += (p[1] - this.end[1]) * k;
    if (this.pull >= 0) { this.pull += dt; if (this.pull > 0.5 && !openEpisode()) flash('#ffffff', 0.9, 0.2); return; }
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
    this.tapes.forEach((c) => { if (c !== cur) this.drawTape(g, c, t); });       // longer than the cards, so they go on last, and from the left: that keeps every first letter
    Light.begin(this.pull >= 0 ? '#4a4654' : '#9b94a2');
    const f = uiFlick(t, 17);
    Light.point(bx, by + 10, 330, '#ffe2b4', 0.86 * f); Light.point(bx, by, 90, '#fff2d8', f);
    Light.end(g);
    glow(g, bx, by, 46, '#ffb45a', 0.34 * f);
    this.drawMoth(g, bx, by, t);
    if (this.pull < 0) { glow(g, cur.x + cur.w / 2, cur.y + cur.h / 2, Math.max(cur.w, cur.h) * 0.95, '#ffcf8a', 0.2 * cur.lift); this.drawCard(g, cur, t); this.drawTape(g, cur, t); }
    this.drawStrings(g, t, true);
    this.cards.forEach((c, i) => { if (t < 0.05 + i * 0.055) return; const p = this.pinOf(c); uiPin(g, p[0], p[1]); if (c.fresh) this.drawNew(g, c, t); });
    this.drawStrip(g, t);
    if (this.pull >= 0) this.drawPull(g, cur);
    g.restore();
  },
  drawCard(g, c, t) {
    const a = this.landed(c, t);
    if (a <= 0) return;
    if (!c.art || c.art.from !== uiThumbName(c.ep, c.pw, c.ph)) c.art = boardCardArt(c, this.best[String(c.ep.number)]);
    const up = c.lift > 0.5, im = up ? c.art.flat : c.art.tilted;
    uiPut(g, im, c.x + c.w / 2, c.y + c.h / 2 - this.up(c), { s: a < 1 ? lerp(1.5, 1, a * a) : 1, a: a, sh: 4 + Math.round(c.lift * 9), sa: 0.55 });
    if (up && a === 1) { const x = c.x - 2, y = c.y - 2 - this.up(c), w = c.w + 4, h = c.h + 4; R(g, x, y, w, 1, '#ffe2a0'); R(g, x, y + h - 1, w, 1, '#c98a35'); R(g, x, y, 1, h, '#ffe2a0'); R(g, x + w - 1, y, 1, h, '#c98a35'); }
  },
  landed(c, t) { return clamp((t - 0.05 - this.cards.indexOf(c) * 0.055) / 0.1, 0, 1); },
  // The strip across the top of a recovered card. It is longer than the card, so it goes on after all of them.
  drawTape(g, c, t, at) {                                           // at: [x, y, scale, turn] while the card flies
    const a = this.landed(c, t);
    if (!c.art || !c.art.strip || a <= 0) return;
    const q = at || [c.x + c.w / 2, c.y + c.h / 2 - this.up(c), a < 1 ? lerp(1.5, 1, a * a) : 1, 0], ox = c.w > 70 ? -3 * q[2] : 0, oy = (9 - c.h / 2) * q[2];
    uiPut(g, c.art.strip, q[0] + ox * Math.cos(q[3]) - oy * Math.sin(q[3]), q[1] + ox * Math.sin(q[3]) + oy * Math.cos(q[3]), { s: q[2], rot: q[3], a: a, sh: 2, sa: 0.4 });
  },
  drawNew(g, c, t) {                                                // a little red flag on the corner of this week's stories
    const x = c.x + c.w - 32, y = c.y - 8 - this.up(c) + (REDUCED ? 0 : Math.round(Math.sin(t * 3 + c.x)));
    if (!drawPart(g, 'stringset', 'new_tag', x + 17, y + 8)) { R(g, x, y, 32, 14, '#d81f38'); R(g, x, y, 32, 1, '#ff7f8c'); }
    txt(g, 'NEW', x + 3, y + 3, 'ui', '#fff6ea', { sp: -1 });
  },
  // Newest to oldest, pin to pin. Between cards at the same height the string runs along their top edges, in front;
  // on the way up or down the board it goes behind the paper, so it never crosses a picture or a date.
  drawStrings(g, t, front) {
    const taut = this.pull >= 0 ? Math.max(0, 1 - this.pull * 9) : 1;
    for (let k = 0; k + 1 < this.cards.length; k++) {
      if (t < 0.2 + k * 0.05) return;
      const a = this.pinOf(this.cards[k]), b = this.pinOf(this.cards[k + 1]), level = Math.abs(this.cards[k].y - this.cards[k + 1].y) < 16 && !this.cards[k].tape && !this.cards[k + 1].tape;       // never over the writing on a tape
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
    const k = clamp(this.pull / 0.42, 0, 1), e = k * k * k, s = 1 + e * 3.2, im = c.art ? c.art.flat : null, x = lerp(c.x + c.w / 2, W / 2, e), y = lerp(c.y + c.h / 2, H / 2 + 30, e), rot = REDUCED ? 0 : -0.1 * Math.sin(k * Math.PI);
    dim(g, 0.75 * k, '#05040a');
    if (im) { uiPut(g, im, x, y, { s: s, rot: rot }); this.drawTape(g, c, this.t, [x, y, s, rot]); }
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
const SMALL_WORDS = ['a', 'an', 'and', 'as', 'at', 'by', 'for', 'in', 'of', 'on', 'or', 'the', 'to'];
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
      el('span', { cls: 'ep-date' }, [niceDate(ep) + ' \u00b7 EP\u00a0' + pad3(ep.number) + ' ', ep.lost || isFresh(ep) ? el('span', { cls: 'ep-new', style: 'margin-left:0' + (ep.lost ? ';color:#7d0d20;background:#dcbf74' : ''), text: ep.lost ? 'RECOVERED' : 'NEW' }) : null]),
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
  box.appendChild(el('p', { cls: 'ep-line' }, [niceDate(ep) + (ep.lost ? '. Recovered tape. ' : '. '), link ? el('span', {}, ['The story: ', extLink(link.name, link.url), '.']) : null]));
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
  openEpisode();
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
