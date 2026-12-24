// ---------------------------------------------------------------------------
// Story kit: the stationery of the menu and story scenes. Torn clippings, his
// red marker, tape, pins, red string, rubber stamps, stars and foil hats.
// Colours mean something here: red marker is him, the blue stamp is the record.
// ---------------------------------------------------------------------------
const UI_BLUE = '#23407e', UI_NEWS = '#e4d9bb', UI_INK = '#14121f', UI_MARK = '#cf1f30';          // newsprint, not white: the tube blooms

// Every text of these screens names the box it must stay in. A test can switch the log on and collect them.
const UI_LOG = { on: false, list: [] };
function uiLogText(s, x, y, w, font, b, o, g) {
  const sc = (o && o.scale) || 1, a = o && o.align, x0 = a === 'c' ? x - w / 2 : (a === 'r' ? x - w : x);
  UI_LOG.list.push({ scene: G.sceneName, ep: EPISODE.number, s: String(s), x0: Math.round(x0), y0: Math.round(y), x1: Math.round(x0 + w), y1: Math.round(y + fontCap(font) * sc), box: b.slice(), screen: !g || g === G.ctx });
}
function uiTxt(g, b, s, x, y, font, col, o) {
  const w = txt(g, s, x, y, font, col, o);
  if (UI_LOG.on) uiLogText(s, x, y, w, font, b, o, g);
  return w;
}
function uiPara(g, b, lines, x, y, font, col, o) {               // lines are already wrapped
  const h = para(g, lines, x, y, 0, font, col, o);
  if (UI_LOG.on) lines.forEach((l, i) => uiLogText(l, x, y + i * ((o && o.lh) || fontLh(font)), txtW(l, font), font, b, o, g));
  return h;
}
HOOKS.uiLog = (on) => { UI_LOG.on = !!on; UI_LOG.list = []; };
HOOKS.uiTexts = () => UI_LOG.list.splice(0);
HOOKS.uiVoiceLen = (id) => { const v = VOICE['ep' + EPISODE.number], l = (v && v.lines) || {}; return Object.keys(l).filter((k) => k.indexOf(id) === 0).reduce((a, k) => a + l[k][1], 0); };
// Tests can jump straight to a screen: uiGoto('card', 1), uiGoto('fact', 0) ...
HOOKS.titleDraw = (g) => TitleScene.draw(g);
HOOKS.uiGoto = (name, i) => {
  const S = { title: () => TitleScene, board: () => BoardScene, ident: () => IdentScene, coldopen: () => ColdOpenScene, crawl: () => CrawlScene, select: () => SelectScene,
    stageintro: () => new StageIntroScene(i || 0), ending: () => new EndingScene(), reality: () => new RealityScene(), results: () => new ResultsScene() }[name];
  if (S) setScene(name, S());
  return !!S;
};

// The first font in the list that fits, or the last one.
function uiFit(s, maxW, fonts) { for (let i = 0; i < fonts.length; i++) if (txtW(s, fonts[i]) <= maxW) return fonts[i]; return fonts[fonts.length - 1]; }
// Wrapped into as few lines as fit, then drawn in until those lines are about equally long: no lonely last words.
function uiWrap(s, font, maxW, sp) {
  const L = wrapTxt(s, font, maxW, sp), n = L.length;
  if (n < 2) return L;
  let lo = maxW * 0.45, hi = maxW;
  while (hi - lo > 4) { const m = (lo + hi) / 2; if (wrapTxt(s, font, m, sp).length > n) lo = m; else hi = m; }
  const out = wrapTxt(s, font, hi, sp);
  return out.some((l) => txtW(l, font, sp) > maxW) ? L : out;
}
// The way he talks: when a line needs two rows it breaks at a full stop, so each fragment stands on its own.
function uiSay(s, font, maxW) {
  s = String(s || '');
  if (txtW(s, font) <= maxW) return [s];
  const re = /[.?!]"?\s+(?=\S)/g;
  let m, best = null, bw = 1e9;
  while ((m = re.exec(s))) {
    const at = m.index + m[0].length, a = s.slice(0, at).trim(), b = s.slice(at), w = Math.max(txtW(a, font), txtW(b, font));
    if (w <= maxW && w < bw) { bw = w; best = [a, b]; }
  }
  return best || uiWrap(s, font, maxW);
}
// A named place in a painting: the first of the names it has, otherwise the measured default.
function uiRect(name, keys, dflt) {
  const l = Array.isArray(keys) ? keys : [keys];
  for (let i = 0; i < l.length; i++) { const r = Assets.rect(name, l[i]); if (r) return r; }
  return dflt;
}
function uiFlat(g, name, col, x, y) { const c = Assets.flat(name, col); if (c) g.drawImage(c, Math.round(x), Math.round(y)); }
// Pictures a screen cannot start without. A lost one never holds a screen up for more than six seconds.
function uiReady(sc, names) {
  if (sc.go) return true;
  sc.waited = (sc.waited || 0) + 1 / 60;
  if (Assets.ready(names) || sc.waited > 6) sc.go = true;
  return !!sc.go;
}
// Runs fn once, the first time the scene's clock passes `at`.
function uiCue(sc, id, at, fn) { if (sc.t >= at && !sc.cues[id]) { sc.cues[id] = 1; fn(); } }
function uiOut(k) { k = 1 - clamp(k, 0, 1); return 1 - k * k * k; }
// A tired tube: mostly steady, now and then a dip.
function uiFlick(t, seed) { return REDUCED ? 1 : 0.9 + 0.07 * hash01(Math.floor(t * 21) + seed) + 0.03 * Math.sin(t * 5.1 + seed) - (hash01(Math.floor(t * 6) + seed * 7) > 0.95 ? 0.22 : 0); }

// Sounds by what happens on screen: the first take in the list that this build carries.
const UI_SND = { card: ['card', 'page'], crack: ['crack', 'crumble'], cut: ['cut', 'glitch'], door: ['door_mom'], glass: ['glass', 'crumble'], lamp: ['lamp', 'lockA'], marker: ['scribble'], paper: ['page'], pin: ['pinup'],
  shutter: ['shutter', 'tick'], slam: ['slam', 'bosshit'], thump: ['thump', 'bump'], star: ['rate'], tear: ['tear', 'shred'], tube: ['crt_on'], tubeoff: ['crt_off'], whoosh: ['whoosh', 'toss'] };
function uiSfx(name, o) { const l = UI_SND[name] || [name]; for (let i = 0; i < l.length; i++) if (SFX.clips && SFX.clips[l[i]]) return sfx(l[i], o); return null; }

// ---- tilt: a turn made of whole-pixel shears, so type on a crooked clipping stays crisp ----
function uiTilt(src, k) {
  if (!k) { src.tk = 0; src.ox = 0; src.oy = 0; return src; }
  const w = src.width, h = src.height, oy = Math.ceil(Math.abs(k) * w / 2), h2 = h + oy * 2, ox = Math.ceil(Math.abs(k) * h2 / 2);
  const mid = makeCanvas(w, h2), mg = mid.getContext('2d'), out = makeCanvas(w + ox * 2, h2), g = out.getContext('2d');
  for (let x = 0; x < w;) {
    const d = Math.round(k * (x - w / 2));
    let n = 1;
    while (x + n < w && Math.round(k * (x + n - w / 2)) === d) n++;
    mg.drawImage(src, x, 0, n, h, x, d + oy, n, h);
    x += n;
  }
  for (let y = 0; y < h2;) {
    const d = Math.round(-k * (y - h2 / 2));
    let n = 1;
    while (y + n < h2 && Math.round(-k * (y + n - h2 / 2)) === d) n++;
    g.drawImage(mid, 0, y, w, n, d + ox, y, w, n);
    y += n;
  }
  out.tk = k; out.ox = ox; out.oy = oy; out.sw = w; out.sh = h;
  return out;
}
// Where a point of the straight picture ends up on the tilted one.
function uiTiltPt(c, x, y) {
  if (!c.tk) return [x, y];
  const y1 = y + c.tk * (x - c.sw / 2) + c.oy;
  return [Math.round(x - c.tk * (y1 - c.height / 2) + c.ox), Math.round(y1)];
}
function uiShade(src, col) {                                        // a one-colour copy, for shadows and flashes
  const c = makeCanvas(src.width, src.height), g = c.getContext('2d');
  g.drawImage(src, 0, 0); g.globalCompositeOperation = 'source-in'; R(g, 0, 0, c.width, c.height, col);
  return c;
}
// Draws a canvas about its middle, squashed or turned while it is in motion, with a hard shadow.
function uiPut(g, c, cx, cy, o) {
  const q = o || NO_OPTS, s = q.s || 1, ga = g.globalAlpha, w = Math.round(c.width * s), h = Math.round(c.height * s), x = Math.round(cx - w / 2), y = Math.round(cy - h / 2);
  if (q.sh !== undefined) {
    if (!c.shade) c.shade = uiShade(c, '#05030a');
    g.globalAlpha = ga * (q.sa === undefined ? 0.5 : q.sa) * (q.a === undefined ? 1 : q.a);
    g.drawImage(c.shade, x + Math.round(q.sh * 0.6), y + q.sh, w, h);
  }
  g.globalAlpha = ga * (q.a === undefined ? 1 : q.a);
  if (q.rot) { g.save(); g.translate(Math.round(cx), Math.round(cy)); g.rotate(q.rot); g.drawImage(c, -w / 2, -h / 2, w, h); g.restore(); } else g.drawImage(c, x, y, w, h);
  g.globalAlpha = ga;
}

// ---- paper -------------------------------------------------------------------
// o: base colour, torn (px of raggedness), seed, grain 0..1, greek: [x, y, w, h, columns] grey lines of unreadable print
function uiPaper(w, h, o) {
  const q = o || NO_OPTS, c = makeCanvas(w, h), g = c.getContext('2d'), base = hexRgb(q.base || UI_NEWS), torn = q.torn || 0, seed = q.seed || 1, im = g.createImageData(w, h), d = im.data;
  const edge = (i, s) => torn ? Math.floor(torn * (0.5 + 0.3 * Math.sin(i * 0.31 + s) + 0.2 * Math.sin(i * 0.93 + s * 3)) * (0.45 + 0.55 * hash01(i + s * 97))) : 0;
  const T = [], B = [], L = [], Rr = [];
  for (let x = 0; x < w; x++) { T[x] = edge(x, seed); B[x] = h - 1 - edge(x, seed + 11); }
  for (let y = 0; y < h; y++) { L[y] = edge(y, seed + 23); Rr[y] = w - 1 - edge(y, seed + 37); }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (y < T[x] || y > B[x] || x < L[y] || x > Rr[y]) continue;
    const i = (y * w + x) * 4, n = hash01(x * 7 + y * 131 + seed * 977), lip = Math.min(y - T[x], x - L[y]), low = Math.min(B[x] - y, Rr[y] - x);
    const rim = Math.max(0, 1 - Math.min(x, y, w - 1 - x, h - 1 - y) / (q.age || 30));
    let k = 1.02 - 0.12 * rim * rim - 0.03 * (y / h);              // aged: darker towards the edges
    if (n > 0.94) k -= 0.055 * (q.grain === undefined ? 1 : q.grain); else if (n < 0.05) k += 0.03;
    if (torn && (lip < 2 || low < 2)) k = 1.0; else if (lip === 0) k = 1.07; else if (low === 0) k = 0.72; else if (low === 1) k = 0.88;
    d[i] = clamp(base[0] * k, 0, 255); d[i + 1] = clamp(base[1] * k, 0, 255); d[i + 2] = clamp(base[2] * k, 0, 255); d[i + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  if (q.greek) {
    const G0 = q.greek, n = G0[4] || 1, cw = Math.floor((G0[2] - (n - 1) * 8) / n);
    for (let k = 0; k < n; k++) for (let y = 0, r = 0; y < G0[3]; y += 4, r++) {
      let x = G0[0] + k * (cw + 8);
      const end = x + ((r % 6) === 5 ? cw * (0.4 + 0.4 * hash01(r + k * 9 + seed)) : cw);
      g.globalAlpha = 0.3;
      for (let i = 0; x < end; i++) { const l = 3 + Math.round(hash01(r * 31 + i + k * 77 + seed) * 11); R(g, x, G0[1] + y, Math.min(l, end - x), 2, '#4a4550'); x += l + 2; }
    }
    g.globalAlpha = 1;
  }
  return c;
}
function uiPin(g, x, y) {                                           // a round-headed pin, lit from above
  x = Math.round(x); y = Math.round(y);
  if (drawPart(g, 'stringset', 'pin', x, y)) return;
  g.globalAlpha = 0.4; R(g, x - 1, y + 3, 7, 3, '#000000'); g.globalAlpha = 1;
  R(g, x - 2, y - 3, 5, 7, '#7d1424'); R(g, x - 3, y - 2, 7, 5, '#7d1424');
  R(g, x - 2, y - 2, 5, 5, RED); R(g, x - 2, y - 3, 4, 2, '#ff6a78'); R(g, x - 1, y - 2, 2, 1, '#ffd9dc');
}

// ---- marker -------------------------------------------------------------------
// Lays the first k (0..1) of a stroke down as square dabs, with a drier, darker streak along its lower edge.
function uiStroke(g, pts, k, col, th) {
  const n = pts.length - 1, m = clamp(k, 0, 1) * n, t = th || 4;
  for (let pass = 0; pass < 2; pass++) {
    g.fillStyle = pass ? '#9c1424' : col || UI_MARK;
    for (let i = 0; i < m; i++) {
      const a = pts[i], b = pts[i + 1], f = Math.min(1, m - i), len = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * f));
      if (pass && hash01(i * 13 + n) < 0.35) continue;
      for (let j = 0; j <= len; j++) { const q = (j / len) * f, x = Math.round(lerp(a[0], b[0], q) - t / 2), y = Math.round(lerp(a[1], b[1], q) - t / 2); if (pass) g.fillRect(x + 1, y + t - 1, t - 2, 1); else g.fillRect(x, y, t, t); }
    }
  }
}
// One and a third turns around a box, never quite closing where it began.
function uiRing(x, y, w, h, seed) {
  const pts = [], cx = x + w / 2, cy = y + h / 2, n = 46;
  for (let i = 0; i <= n; i++) {
    const a = -2.5 + (i / n) * 8.1, gr = 1 + 0.05 * (i / n) + 0.02 * Math.sin(i * 1.3 + seed), sq = Math.pow(Math.abs(Math.cos(a)), 0.72) * Math.sign(Math.cos(a));
    pts.push([cx + sq * (w / 2 + 6) * gr + (i / n) * 2, cy + 1 + Math.sin(a) * (h / 2 + 5) * gr - (i / n) * 1.5]);
  }
  return pts;
}
// Where a phrase sits inside wrapped lines: one box per line it touches.
function uiPhrase(lines, phrase, font, x, y, lh) {
  const all = lines.join(' '), at = all.toLowerCase().indexOf(String(phrase || '').toLowerCase());
  if (!phrase || at < 0) return [];
  const out = [], end = at + phrase.length;
  let pos = 0;
  lines.forEach((l, i) => {
    const a = Math.max(at, pos), b = Math.min(end, pos + l.length);
    if (b > a) { const x0 = txtW(l.slice(0, a - pos), font) + (a > pos ? 1 : 0); out.push([x + x0, y + i * lh, txtW(l.slice(a - pos, b - pos).replace(/\s+$/, ''), font), fontCap(font)]); }
    pos += l.length + 1;
  });
  return out;
}

// ---- rubber stamp ---------------------------------------------------------------
const uiStampFont = (s) => uiFit(s, 208, ['head', 'body', 'ui']);
// The words of a stamp. Worn ones lose single pixels along the edges of thick strokes and take the ink unevenly, but
// nothing is ever taken from inside a letter: the word has to read on a small phone.
function uiStampWords(text, worn, font, col, w, h, sub) {
  const f = font || uiStampFont(text), W2 = w || txtW(text, f) + 26, H2 = h || fontCap(f) + 20, c = makeCanvas(W2, H2), g = c.getContext('2d');
  txt(g, text, W2 / 2, 10, f, col || UI_MARK, { align: 'c' });
  if (sub) txt(g, sub, W2 / 2, 14 + fontCap(f), 'ui', col || UI_MARK, { align: 'c' });
  c.font = f;
  if (!worn) return c;
  const im = g.getImageData(0, 0, W2, H2), d = im.data, ink = new Uint8Array(W2 * H2);                 // 1 ink, 2 worn off
  for (let i = 0; i < ink.length; i++) ink[i] = d[i * 4 + 3] ? 1 : 0;
  const at = (x, y) => (x < 0 || y < 0 || x >= W2 || y >= H2 ? 0 : ink[y * W2 + x]);
  const thick = (x, y, dx, dy) => !at(x - dx, y - dy) && at(x + dx, y + dy) === 1 && at(x + 2 * dx, y + 2 * dy) === 1;       // an edge with ink two deep behind it
  const rate = fontCap(f) > 18 ? 0.93 : 0.97;                                // small letters have less to give
  const worn4 = (x, y) => { for (let v = y - 4; v <= y; v++) for (let u = x - 4; u <= x + 4; u++) if (at(u, v) === 2) return true; return false; };       // never two close together
  for (let y = 0; y < H2; y++) for (let x = 0; x < W2; x++) {
    if (!at(x, y)) continue;
    const i = y * W2 + x, blot = Math.sin(x * 0.13 + W2) + Math.sin(y * 0.21 + x * 0.05) + Math.sin((x + y) * 0.07 + 2);
    if (hash01(x * 3 + y * 211 + W2) > rate && !worn4(x, y) && (thick(x, y, 1, 0) || thick(x, y, -1, 0) || thick(x, y, 0, 1) || thick(x, y, 0, -1))) { ink[i] = 2; d[i * 4 + 3] = 0; }
    else if (blot > 1.2) d[i * 4 + 3] = 205;
  }
  g.putImageData(im, 0, 0);
  return c;
}
HOOKS.uiStampWords = (text, worn) => uiStampWords(text, worn);
function uiStampArt(text, col, font, k, sub) {
  const f = font || 'big', w = txtW(text, f) + 26, sw = sub ? txtW(sub, 'ui') + 16 : 0, W2 = Math.max(w, sw + 16), h = fontCap(f) + 20 + (sub ? 14 : 0), c = makeCanvas(W2, h), g = c.getContext('2d');
  R(g, 2, 0, W2 - 4, h, col); R(g, 0, 2, W2, h - 4, col);
  g.clearRect(3, 3, W2 - 6, h - 6);
  R(g, 5, 5, W2 - 10, 1, col); R(g, 5, h - 6, W2 - 10, 1, col); R(g, 5, 5, 1, h - 10, col); R(g, W2 - 6, 5, 1, h - 10, col);
  const im = g.getImageData(0, 0, W2, h), d = im.data;                       // the frame is worn right through: patches that never took the ink
  for (let y = 0; y < h; y++) for (let x = 0; x < W2; x++) {
    const n = hash01(x * 3 + y * 211 + W2), blot = Math.sin(x * 0.13 + W2) + Math.sin(y * 0.21 + x * 0.05) + Math.sin((x + y) * 0.07 + 2);
    if (n > 0.93 || (blot > 1.75 && n > 0.45) || (blot > 2.3 && n > 0.2)) d[(y * W2 + x) * 4 + 3] = 0;
  }
  g.putImageData(im, 0, 0);
  g.drawImage(uiStampWords(text, true, f, col, W2, h, sub), 0, 0);
  return uiTilt(c, k || 0);
}
// Comes down hard: big and faint, then the mark. t counts from the blow.
function uiStampHit(g, c, x, y, t) {
  if (t < 0) return;
  const k = clamp(t / 0.09, 0, 1);
  uiPut(g, c, x, y, { s: lerp(2.1, 1, k * k), a: k < 1 ? 0.35 + 0.4 * k : 0.94 });
}

// ---- stars, hats, faces ------------------------------------------------------------
const UI_STAR = ['.....#.....', '.....#.....', '....###....', '....###....', '###########', '.#########.', '..#######..', '..#######..', '.####.####.', '.##.....##.', '#.........#'];
const uiStarArt = {};
function uiStarCell(on, half) {
  const k = on + half;
  if (uiStarArt[k]) return uiStarArt[k];
  const c = makeCanvas(11, 11), g = c.getContext('2d');
  UI_STAR.forEach((r, y) => { for (let x = 0; x < 11; x++) if (r[x] === '#') R(g, x, y, 1, 1, on === 'on' && (!half || x < 6) ? (y < 5 ? '#ffe28a' : (y < 8 ? GOLD : '#d99a2b')) : (on === 'pale' ? '#b9ab8a' : '#3f3a58')); });
  uiStarArt[k] = c;
  return c;
}
// A row of five small stars, to the nearest half. off: 'dim' on dark, 'pale' on paper.
function uiStars(g, x, y, avg, off) {
  const h = Math.round((avg || 0) * 2);
  for (let k = 0; k < 5; k++) {
    const px = Math.round(x + k * 13), full = h >= (k + 1) * 2, half = !full && h === k * 2 + 1;
    g.drawImage(uiStarCell(full ? 'on' : off || 'dim', ''), px, y);
    if (half) g.drawImage(uiStarCell('on', 'h'), 0, 0, 6, 11, px, y, 6, 11);
  }
  return 63;
}
// The painted star at twice its size, for the one screen that asks for a rating. pop: 0..1, just chosen.
function uiBigStar(g, x, y, on, pop) {
  const s = 2 + (REDUCED ? 0 : pop * 0.7);
  if (!drawPart(g, 'hud', on ? 'star_on' : 'star_off', x + 16 - 8 * s, y + 16 - 8 * s, { sx: s, sy: s, a: on ? 1 : 0.42 })) g.drawImage(uiStarCell(on ? 'on' : 'pale', ''), x + 5, y + 5, 22, 22);
}
function uiTick(g, x, y, col) { [[0, 4], [1, 5], [2, 6], [3, 7], [4, 6], [5, 5], [6, 4], [7, 3], [8, 2], [9, 1], [10, 0]].forEach((p) => R(g, x + p[0], y + p[1], 1, 3, col)); }
function uiHat(g, x, y, on) {                                       // one foil hat of health, 16 x 14
  if (drawPart(g, 'hud', on ? 'hp_on' : 'hp_off', x, y)) return;
  const a = on ? '#dfe9f2' : '#3a3d52', b = on ? '#8fa3b8' : '#2b2d40', c = on ? '#ffffff' : '#474b63';
  for (let r = 0; r < 10; r++) { const w = 1 + r * 1.2; R(g, Math.round(x + 8 - w / 2), y + 1 + r, Math.round(w), 1, r % 3 ? a : b); }
  R(g, x + 6, y + 6, 2, 3, c); R(g, x + 1, y + 11, 14, 2, b); R(g, x + 1, y + 10, 14, 1, a);
}
// Portraits. Him and Mom come from the faces sheet; the rest of the cast is cut from its own art. False when there is no picture.
function uiFace(g, x, y, size, face, t, who) {                      // x, y: top left
  const im = Assets.img('faces'), m = Assets.meta('faces'), frame = (col, back) => { R(g, x - 2, y - 2, size + 4, size + 4, '#05040b'); R(g, x - 1, y - 1, size + 2, size + 2, col); R(g, x, y, size, size, back || '#12101f'); if (back) { g.globalAlpha = 0.35; for (let i = 0; i < 6; i++) R(g, x, y + size - 6 * (i + 1), size, 6 * (i + 1), '#07060d'); g.globalAlpha = 1; } };
  if (who === 'DOOR') {
    const p = Assets.meta('boss_door'), e = p && p.parts.eye, d = Assets.img('boss_door'), cx = x + size / 2, cy = y + size / 2, open = REDUCED || mod(t, 3.1) > 0.12, look = Math.round(Math.sin(t * 0.9) * 4);
    frame('#6b2a30');
    if (e && d) g.drawImage(d, e[0] + ((e[2] - size) >> 1), e[1] + ((e[3] - size) >> 1), size, size, x, y, size, size);
    if (open) { [[15, '#4a0b14'], [13, '#b81a2e'], [10, '#ff4055'], [6, '#0a0407']].forEach((q) => { for (let r = -q[0]; r <= q[0]; r++) { const w = Math.round(Math.sqrt(q[0] * q[0] - r * r)); R(g, cx - w + look, cy + r, w * 2, 1, q[1]); } }); R(g, cx - 7 + look, cy - 7, 4, 4, '#ffd9dc'); glow(g, cx + look, cy, 24, '#ff2a40', 0.4); } else R(g, cx - 15, cy, 30, 2, '#b81a2e');
    return true;
  }
  if (who && who !== 'HIM' && who !== 'MOM' && !(m && m.anims && m.anims[face])) {
    const n = { MARMOT: 'reveal_marmots', CORN: 'reveal_corn' }[who], q = n && Assets.meta(n), pic = n && Assets.img(n), r = q && (q.face || [((q.cell || [48, 48])[0] - size) >> 1, 0, size, size]);
    if (!pic) return false;
    frame('#6d5a3c');
    g.drawImage(pic, r[0], r[1], r[2], r[3], x, y, size, size);
    return true;
  }
  if (who === 'MOM') frame('#a8703a', '#7a4420'); else frame('#4a6a8a', '#2c5a6c');          // she brings the hall light, he has the tube
  if (im && m && m.anims) {
    const f = animFrame(m, m.anims[face] ? face : (who === 'MOM' || /^mom/.test(face) ? 'mom' : 'neutral'), t || 0), cw = m.cell[0], ch = m.cell[1], cols = m.cols || 1, sw = Math.min(cw, size), sh = Math.min(ch, size);
    g.drawImage(im, (f % cols) * cw + ((cw - sw) >> 1), Math.floor(f / cols) * ch + (ch - sh), sw, sh, x + ((size - sw) >> 1), y + size - sh, sw, sh);
  }
  return true;
}
function uiLogo(g, cx, y, small, o) {                               // the painted logo, or the words set big until it arrives
  const n = small ? 'logo_small' : 'logo', s = Assets.size(n);
  if (s[0] && drawImg(g, n, cx - s[0] / 2, y, o)) return s;
  txt(g, 'DOOMSCROLLER', cx, y + 8, small ? 'head' : 'big', PAPER, { align: 'c', shadow: '#000000', scale: small ? 1 : 2, sp: 1 });
  return small ? [200, 30] : [330, 70];
}

// ---- pictures of an episode -----------------------------------------------------------
function epArt(ep) { return 'ep' + ep.number + '_art'; }
function epCard(ep) { return 'ep' + ep.number + '_card'; }
const uiThumbs = {};
// Which picture serves for a thumbnail right now: the painted card when it is big enough, otherwise the cover. Until the
// right one has arrived the other stands in, so keep the name with whatever is drawn from it and compare it later.
function uiThumbName(ep, w, h) {
  const s = Assets.size(epCard(ep)), l = s[0] >= w && s[1] >= h ? [epCard(ep), epArt(ep)] : [epArt(ep), epCard(ep)];
  return Assets.img(l[0]) ? l[0] : (Assets.got[l[1]] ? l[1] : '');
}
// The episode's picture at any size: cut from the painted card at its own pixels, or shrunk from the cover.
function uiThumb(ep, w, h) {
  const name = uiThumbName(ep, w, h), k = name + ' ' + w + 'x' + h, im = Assets.got[name];
  if (!im || uiThumbs[k]) return uiThumbs[k] || null;
  const c = makeCanvas(w, h), g = c.getContext('2d'), s = im.width >= w && im.height >= h && im.width < w * 1.5 ? 1 : Math.max(w / im.width, h / im.height), sw = w / s, sh = h / s;
  g.imageSmoothingEnabled = s < 1; if (s < 1) g.imageSmoothingQuality = 'high';
  g.drawImage(im, Math.round((im.width - sw) / 2), Math.round((im.height - sh) * 0.45), sw, sh, 0, 0, w, h);
  uiThumbs[k] = c;
  return c;
}

// The three most telling corners of a cover, brightest and most colourful first, not all in one place.
const uiSpots = {};
function uiCoverSpot(ep, i) {
  const im = Assets.img(epArt(ep));
  if (!im) return [120, 80];
  if (!uiSpots[ep.number]) {
    const c = makeCanvas(48, 32), g = c.getContext('2d'), out = [], v = new Float32Array(48 * 32);
    g.imageSmoothingEnabled = true; g.drawImage(im, 0, 0, 48, 32);
    const d = g.getImageData(0, 0, 48, 32).data;
    for (let k = 0; k < v.length; k++) { const r = d[k * 4], q = d[k * 4 + 1], u = d[k * 4 + 2]; v[k] = (r + q + u) / 3 + 0.8 * (Math.max(r, q, u) - Math.min(r, q, u)); }
    for (let n = 0; n < 3; n++) {
      let best = null;
      for (let y = 0; y <= 15; y++) for (let x = 0; x <= 23; x++) {
        let sum = 0;
        for (let yy = 0; yy < 16; yy += 2) for (let xx = 8; xx < 24; xx += 2) sum += v[(y + yy) * 48 + x + xx];       // the right side counts: the words cover the left
        out.forEach((o) => { const near = 1 - Math.hypot(o[0] - x * 10, (o[1] - y * 10) * 1.4) / 130; if (near > 0) sum *= 1 - near * 0.8; });
        if (!best || sum > best[2]) best = [x * 10, y * 10, sum];           // the third number says how bright the corner is
      }
      out.push(best);
    }
    uiSpots[ep.number] = out;
  }
  return uiSpots[ep.number][i % 3];
}
// The cover as a slow, close, dark backdrop: twice as large, drifting, never the subject.
function uiCover(g, ep, t, i, a) {
  const im = Assets.img(epArt(ep));
  R(g, -12, -12, W + 24, H + 24, '#07060d');
  if (!im) return;
  const q = uiCoverSpot(ep, i), x = clamp(q[0] + (q[0] > 120 ? -1 : 1) * t * 2.6, 0, im.width - 242), y = clamp(q[1] + (q[1] > 80 ? -1 : 1) * t * 1.7, 0, im.height - 162), xi = Math.floor(x), yi = Math.floor(y);
  const put = () => g.drawImage(im, xi, yi, 242, 162, -Math.round((x - xi) * 2), -Math.round((y - yi) * 2), 484, 324), lift = clamp(1.25 - (q[2] || 0) / 64 / 90, 0, 1);
  g.globalAlpha = a; put();
  if (lift > 0.05) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = lift; put(); g.globalCompositeOperation = 'source-over'; }       // a night cover needs a longer exposure
  g.globalAlpha = 1;
}
function uiVeil(g, y0, y1, col, a0, a1) {                           // a dithered shade from a0 at y0 to a1 at y1
  const n = Math.max(1, Math.round((y1 - y0) / 4)), ga = g.globalAlpha;
  for (let i = 0; i < n; i++) { g.globalAlpha = ga * lerp(a0, a1, i / Math.max(1, n - 1)); R(g, 0, Math.round(y0 + i * 4), W, 4, col); }
  g.globalAlpha = ga;
}
