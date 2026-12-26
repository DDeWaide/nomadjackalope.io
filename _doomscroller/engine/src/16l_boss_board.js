// ---------------------------------------------------------------------------
// The departure board: its flaps, its clock, what it says, and Saturday. It plays
// inside the common play scene through BOSS_LOOKS.board; the fight is in
// 08j_board_sim.js, the hall in 04_theme_gatehall.js. Every row is a small canvas
// of its own, and only flaps that are turning are painted again.
// It has a second job in episode 10, in 04_theme_records.js: the shredders of
// 08k_shred_sim.js are drawn here, and with finale 'newyear' fireworks take the
// place of Saturday morning.
// ---------------------------------------------------------------------------
// What stands on it. The pack may bring its own words as boss.says. A long row has 30 flaps, the short ones beside the clock have 10.
const BRD_SAYS = { dests: ['ELSEWHERE', 'THE MOON', 'IOWA', 'NOWHERE', '1960', 'YESTERDAY', 'BASEMENT', 'HOME', 'DOOMSDAY'], gate: '13', late: 'DELAYED', board: 'BOARDING', run: 'RUNNING',
  mid: 'LOCAL TIME', right: 'NO REFUNDS', step: 'STAND HERE', off: 'GOODBYE', phase: ['PLEASE DO NOT|LOOK AT|THE CLOCK.', 'THERE IS NO|LATER FLIGHT.'], today: 'FRI 13 NOV', then: 'SAT 14 NOV', end: ['SATURDAY 14 NOV', 'ON TIME'],
  head: 'DEPARTURES', icon: 'plane', finale: 'dawn', saved: '' };          // head and icon: the strip on top. finale: dawn or newyear. saved: what a hit writes behind the first row before it leaves
const BRD_INK = ['#ffb347', '#f3ead2', '#ff4456', '#ffe07a', '#8dff9e', '#6f5a38'];          // amber, bone, red, gold, green, dim
const BRD_FW = 12, BRD_FH = 19, BRD_PX = 13, BRD_PY = 20;         // a pair of flaps, and from one pair to the next
const BRD_X0 = 45, BRD_Y0 = 44, BRD_N = 30, BRD_SY = 149;         // the rows: left edge, first row, how many flaps; the two short rows beside the clock
const BRD_FR = 0.034;                                             // how long one of the three pictures of a turning flap stands
const BRD_CLOCK = [184, 154, 112, 36], BRD_DX = [184, 208, 249, 273];          // the clock's opening in the painted hall, and its four digits
// M and W are wider than a flap: here they are drawn in.
const BRD_SLIM = { M: ['###.....###', '####...####', '#####.#####', '###########', '###########', '###.###.###', '###.###.###', '###..#..###', '###..#..###', '###.....###', '###.....###', '###.....###', '###.....###', '###.....###', '###.....###'],
  W: ['###.....###', '###.....###', '###.....###', '###.....###', '###.....###', '###.....###', '###..#..###', '###..#..###', '###.###.###', '###.###.###', '###########', '###########', '#####.#####', '####...####', '.##.....##.'] };

// ---- flaps ------------------------------------------------------------------------------
// A code is a letter plus 128 times its ink. 32 is an empty pair of flaps, 1 the bare works behind a pair that came off,
// from 4096 on they are the pieces of the big letters at the end.
const BRD_SHEET = [], BRD_AT = { c: null, x: 0, y: 0 };
function brdBlank(g, x, y) {
  R(g, x, y, BRD_FW, 9, '#211f25'); R(g, x, y, BRD_FW, 1, '#38343f'); R(g, x, y + 9, BRD_FW, 1, '#050407'); R(g, x, y + 10, BRD_FW, 9, '#18161b'); R(g, x, y + 10, BRD_FW, 1, '#26232b');
  for (let i = 0; i < 4; i++) R(g, x + (i & 1) * 11, y + (i >> 1) * 18, 1, 1, '#08070a');
}
function brdTile(code) {                                          // fills BRD_AT with the place of this picture
  const T = BRD_AT;
  if (code >= 4096) { const n = code - 4096; T.c = brdBig(); T.x = (n % BRD_N) * BRD_PX; T.y = Math.floor(n / BRD_N) * BRD_PY; return T; }
  const k = code >> 7, ch = code & 127, A = BRD_SHEET[k] || (BRD_SHEET[k] = { c: makeCanvas(96 * BRD_FW, BRD_FH), on: {} }), x = (ch < 32 ? 95 : ch - 32) * BRD_FW;
  T.c = A.c; T.x = x; T.y = 0;
  if (A.on[ch]) return T;
  A.on[ch] = true;
  const g = A.c.getContext('2d'), s = String.fromCharCode(ch), col = BRD_INK[k], slim = BRD_SLIM[s];
  if (ch < 32) { R(g, x, 0, BRD_FW, BRD_FH, '#040306'); R(g, x + 1, 9, 10, 1, '#4a4452'); R(g, x + 1, 10, 10, 1, '#1c1920'); R(g, x + 2, 7, 1, 5, '#35303c'); R(g, x + 9, 7, 1, 5, '#35303c'); return T; }
  brdBlank(g, x, 0);
  if (ch === 32) return T;
  if (slim) slim.forEach((row, j) => { for (let i = 0; i < 11; i++) if (row[i] === '#') R(g, x + i, 2 + j, 1, 1, col); });
  else { const q = glyphOf(FONT_DATA.body, s); g.save(); g.beginPath(); g.rect(x, 0, BRD_FW, BRD_FH); g.clip(); txt(g, s, x + ((BRD_FW - q[1]) >> 1) - q[3], 2, 'body', col); g.restore(); }
  g.globalAlpha = 0.13; R(g, x, 10, BRD_FW, 9, '#000000'); g.globalAlpha = 0.7; R(g, x, 9, BRD_FW, 1, '#050407'); g.globalAlpha = 1;          // the lower flap hangs in its own shade; the cut goes through the letter
  return T;
}
// The last two lines: letters four pairs of flaps large, painted once and cut up. They sit a little right of the middle, or the cuts
// would run down the stems of T, I and 1.
let BRD_BIG = null, BRD_BIGT = null;
function brdBig() {
  if (BRD_BIG) return BRD_BIG;
  const c = BRD_BIG = makeCanvas(BRD_N * BRD_PX, 4 * BRD_PY), g = c.getContext('2d'), t = BRD_BIGT = makeCanvas(c.width, c.height), q = t.getContext('2d');
  for (let r = 0; r < 4; r++) for (let i = 0; i < BRD_N; i++) brdBlank(g, i * BRD_PX, r * BRD_PY);
  brdSays(G.scene, 'end').forEach((s, n) => {
    const x0 = Math.round((BRD_N - s.length * 2) / 2) * BRD_PX;
    for (let i = 0; i < s.length; i++) { const f = glyphOf(FONT_DATA.big, s[i]); txt(q, s[i], x0 + i * 26 + ((25 - f[1]) >> 1) - f[3] + 3, n * 2 * BRD_PY + 7, 'big', BRD_INK[n ? 4 : 1]); }
  });
  g.drawImage(t, 0, 0);
  for (let r = 0; r < 4; r++) { g.globalAlpha = 0.12; R(g, 0, r * BRD_PY + 10, c.width, 9, '#000000'); g.globalAlpha = 0.6; R(g, 0, r * BRD_PY + 9, c.width, 1, '#050407'); g.globalAlpha = 1; }
  return c;
}
// One pair of flaps at rest (f = 0) or on its way from a to b: the upper flap falls (1), stands on edge (2), lies down over the lower one (3).
function brdPair(g, x, y, a, b, f) {
  let T = brdTile(a);
  if (f < 1) { g.drawImage(T.c, T.x, T.y, BRD_FW, BRD_FH, x, y, BRD_FW, BRD_FH); return; }
  g.drawImage(T.c, T.x, T.y + 9, BRD_FW, 10, x, y + 9, BRD_FW, 10);
  if (f === 1) { T = brdTile(b); g.drawImage(T.c, T.x, T.y, BRD_FW, 9, x, y, BRD_FW, 9); R(g, x, y + 3, BRD_FW, 1, '#07060a'); T = brdTile(a); g.drawImage(T.c, T.x, T.y, BRD_FW, 9, x, y + 4, BRD_FW, 5); R(g, x, y + 4, BRD_FW, 1, '#6a6474'); return; }
  T = brdTile(b); g.drawImage(T.c, T.x, T.y, BRD_FW, 9, x, y, BRD_FW, 9);
  if (f === 2) { R(g, x, y + 8, BRD_FW, 2, '#7d7688'); R(g, x, y + 10, BRD_FW, 2, '#060508'); } else { g.drawImage(T.c, T.x, T.y + 10, BRD_FW, 9, x, y + 10, BRD_FW, 5); R(g, x, y + 15, BRD_FW, 1, '#6a6474'); R(g, x, y + 16, BRD_FW, 1, '#060508'); }
}
// A row: what stands there (a), what is turning up (b), what shall stand there (to), flaps still to go through (left), its clock (t), its picture (f, -1 at rest, 0 waiting).
function brdRow(x, y, n) {
  const c = makeCanvas(n * BRD_PX, BRD_PY), g = c.getContext('2d'), r = { x: x, y: y, n: n, c: c, g: g, a: new Int16Array(n).fill(32), b: new Int16Array(n), to: new Int16Array(n).fill(32), left: new Int8Array(n), t: new Float32Array(n), f: new Int8Array(n).fill(-1), busy: 0, k: y };
  g.imageSmoothingEnabled = false; R(g, 0, 0, c.width, BRD_PY, '#060508');
  for (let i = 0; i < n; i++) brdPair(g, i * BRD_PX, 0, 32, 32, 0);
  return r;
}
function brdTo(r, i, code, wait, turns) {
  if (r.to[i] === code && (r.f[i] >= 0 || !turns || REDUCED)) return;
  r.to[i] = code; r.left[i] = REDUCED ? 0 : turns;
  if (r.f[i] < 0) { r.f[i] = 0; r.busy++; }
  if (r.f[i] === 0) r.t[i] = -wait;
}
function brdStep(r, dt) {                                         // returns how many flaps fell down in this frame
  if (!r.busy) return 0;
  let fell = 0;
  for (let i = 0; i < r.n; i++) {
    if (r.f[i] < 0) continue;
    if ((r.t[i] += dt) < 0) continue;
    if (r.f[i] === 0) r.b[i] = r.left[i] > 0 ? 48 + (hash2(++r.k, i * 7) % 43) + 128 * ((r.to[i] < 4096 ? r.to[i] : 128) >> 7) : r.to[i];
    const f = 1 + Math.floor(r.t[i] / BRD_FR);
    if (f < 4) { if (f !== r.f[i]) { r.f[i] = f; brdPair(r.g, i * BRD_PX, 0, r.a[i], r.b[i], f); } continue; }
    r.a[i] = r.b[i]; fell++;
    brdPair(r.g, i * BRD_PX, 0, r.a[i], 0, 0);
    if (r.a[i] === r.to[i] && r.left[i] <= 0) { r.f[i] = -1; r.busy--; } else { r.left[i]--; r.f[i] = 0; r.t[i] = Math.min(r.t[i] - 3 * BRD_FR, BRD_FR * 0.9); }
  }
  return fell;
}
// Writes a line on a row. ink: a number, or a function of the flap's place. The wave starts after `at` seconds and moves on by `step` a flap (negative: from the right).
function brdLine(r, s, ink, at, step, turns) {
  for (let i = 0; i < r.n; i++) {
    const ch = i < s.length ? s.charCodeAt(i) : 32, k = typeof ink === 'function' ? ink(i) : ink;
    brdTo(r, i, ch === 32 ? 32 : ch + 128 * k, at + (step < 0 ? (i - r.n + 1) : i) * step, turns);
  }
}
function brdMid(s, n) { return ' '.repeat(Math.max(0, (n - s.length) >> 1)) + s; }
function brdEnd(s, n) { return ' '.repeat(Math.max(0, n - s.length)) + s; }

// ---- what the board says ------------------------------------------------------------------
function brdSays(sc, k) { const q = sc && sc.bossDef && sc.bossDef.says; return (q && q[k]) || BRD_SAYS[k]; }
function brdNewYear(sc) { return brdSays(sc, 'finale') === 'newyear'; }
function brdSaved(sc) { return brdSays(sc, 'saved') || (brdNewYear(sc) ? 'SAVED' : ''); }
// The line at the top is out of danger: its last word turns green.
function brdSave(sc, K) {
  if (!brdSaved(sc) || K.page.indexOf('table') !== 0) return;
  const w = (brdSaved(sc) + '         ').slice(0, 9);
  for (let i = 0; i < 9; i++) brdTo(K.rows[0], 21 + i, w[i] === ' ' ? 32 : w.charCodeAt(i) + 128 * 4, i * 0.012, 1);
  K.save = 0.62; descSfx(['stamp', 'lockA'], { vol: 0.5 });
}
function brdTime(k) { return k < 9 ? '11:' + (51 + k) : '12:0' + (k - 9); }          // k = minutes since 11:51
const brdInk = (i) => (i < 5 || i === 18 || i === 19 ? 1 : (i > 20 ? 2 : 0));
function brdTable(sc, K, hits, at, turns, late) {                 // what still departs before midnight. Everything is late, the end of the world too
  const D = brdSays(sc, 'dests');
  for (let r = 0; r < 5; r++) {
    const k = hits + r + 1, d = D[k - 1];
    brdLine(K.rows[r], d && k < 10 ? brdTime(k) + ' ' + (d + '            ').slice(0, 12) + brdSays(sc, 'gate') + ' ' + (late || brdSays(sc, 'late')) : '', late ? (i) => (i > 20 ? 3 : brdInk(i)) : brdInk, at + r * 0.05, 0.012, turns);
  }
}
function brdLow(K, l, r, ink) { brdLine(K.low[0], l, ink, 0, 0.025, 1); brdLine(K.low[1], brdEnd(r, 10), ink, 0, -0.025, 1); }          // the two short rows, from the walls towards the clock
function brdCalm(sc, K) { brdLow(K, brdSays(sc, 'mid'), brdSays(sc, 'right'), 5); }
function brdWord(K, n, w, sd) {                                   // word n of a taunt, on the side it will come from
  const r = K.rows[2 + n % 3];
  brdLine(r, sd > 0 ? brdEnd(w, BRD_N) : w, 1, 0.05 + (n % 3) * 0.1, sd > 0 ? -0.018 : 0.018, 2);
}
function brdPage(sc, K, b, page) {
  const hits = b.maxHp - b.hp, was = K.page;
  K.page = page;
  if (page === 'off') return;
  if (was === 'off') descSfx(['flap_all'], { vol: 0.8, rate: 1.2 });
  if (page === 'talk') {
    const T = sc.bossDef.taunts, w = K.words = T[b.taunt % T.length].split(' ');
    K.count = Math.max(3, w.length) + (b.ph === 2 ? 1 : 0);
    brdLine(K.rows[0], '', 0, 0, 0.01, 0); brdLine(K.rows[1], '', 0, 0, 0.01, 0);
    for (let n = 0; n < 3; n++) brdWord(K, n, w[n % w.length], b.ph === 2 && n % 2 ? -b.sd : b.sd);
  } else if (page === 'names') {
    const n = String(G.hero.name).replace(/^THE /, '').slice(0, 12), s = brdTime(hits) + ' ' + (n + '            ').slice(0, 13) + brdSays(sc, 'gate') + ' ' + brdSays(sc, 'run');
    for (let r = 0; r < 5; r++) brdLine(K.rows[r], s, (i) => (i < 5 || i === 19 || i === 20 ? 0 : (i > 21 ? 2 : 1)), r * 0.03, b.sd > 0 ? -0.02 : 0.02, 3);
    const a = (b.sd > 0 ? '<' : '>').repeat(10);
    brdLow(K, a, a, 2);
  } else if (page === 'calm') {
    const L = String(brdSays(sc, 'phase')[b.ph - 1] || '').split('|'), top = L.length > 2 ? 1 : 2;
    for (let r = 0; r < 5; r++) brdLine(K.rows[r], brdMid(L[r - top] || '', BRD_N), 2, hash01(r + 5) * 0.15, 0.012, 7);
    brdLow(K, '', '', 0);
  } else if (page === 'end') brdLast(sc, K);
  else brdTable(sc, K, hits, 0, was === 'off' ? 3 : 1, page.indexOf('planes') === 0 ? brdSays(sc, 'board') : '');
}
// The last page: one long wave from left to right. The first line lands behind it, the second takes its time.
function brdLast(sc, K) {
  const w = brdSays(sc, 'end')[1].length * 2, x0 = Math.round((BRD_N - w) / 2);
  for (let r = 0; r < 5; r++) for (let i = 0; i < BRD_N; i++) {
    const big = r < 2 ? 4096 + r * BRD_N + i : (r > 2 && i >= x0 && i < x0 + w ? 4096 + (r - 1) * BRD_N + i : 32);
    brdTo(K.rows[r], i, big, i * 0.05 + r * 0.03, r > 2 ? 9 : 4);
  }
  K.low.forEach((q, j) => { for (let i = 0; i < q.n; i++) brdTo(q, i, 32, (j * 20 + i) * 0.05 + 0.16, 4); });
}

// ---- the clock ------------------------------------------------------------------------------
const BRD_DIG = {};
const BRD_DW = 23, BRD_DU = 17, BRD_DH = 36;                      // a digit's flaps: width, height of the upper one, both with the cut between them
function brdDigit(ch, col) {                                      // one digit on its two flaps
  const k = ch + col;
  if (BRD_DIG[k]) return BRD_DIG[k];
  const c = BRD_DIG[k] = makeCanvas(BRD_DW, BRD_DH), g = c.getContext('2d'), q = glyphOf(FONT_DATA.big, ch), lo = BRD_DU + 1;
  R(g, 0, 0, BRD_DW, BRD_DU, '#26242b'); R(g, 0, 0, BRD_DW, 1, '#403c48'); R(g, 0, lo, BRD_DW, 18, '#1a181e'); R(g, 0, lo, BRD_DW, 1, '#2a2730');
  txt(g, ch, ((BRD_DW - q[1]) >> 1) - q[3], 5, 'big', col);
  g.globalAlpha = 0.14; R(g, 0, lo, BRD_DW, 18, '#000000'); g.globalAlpha = 0.75; R(g, 0, BRD_DU, BRD_DW, 1, '#050407'); g.globalAlpha = 1;
  return c;
}
// k: how far the upper flap has turned, 0..1. Stuck between two minutes it hangs near 0.4 and shivers.
function brdTurn(g, x, y, a, b, k, col, edge) {
  const A = brdDigit(a, col), B = brdDigit(b, col);
  if (k <= 0 || k >= 1) { g.drawImage(k <= 0 ? A : B, x, y); return; }
  const w = BRD_DW, u = BRD_DU, h = Math.round(Math.abs(Math.cos(k * Math.PI)) * u);
  g.drawImage(B, 0, 0, w, u, x, y, w, u); g.drawImage(A, 0, u, w, BRD_DH - u, x, y + u, w, BRD_DH - u);
  if (k < 0.5) { R(g, x, y + u - 1 - h, w, 1, '#050407'); if (h > 0) g.drawImage(A, 0, 0, w, u, x, y + u - h, w, h); R(g, x, y + u - h, w, 1, edge || '#8d8698'); }
  else { if (h > 0) g.drawImage(B, 0, u + 1, w, BRD_DH - u - 1, x, y + u + 1, w, h); R(g, x, y + u + 1 + h, w, 1, edge || '#8d8698'); R(g, x, y + u + 2 + h, w, 1, '#050407'); }
}
function brdSetClock(K, s) { [0, 1, 3, 4].forEach((q, i) => { const d = K.dig[i]; if (d.b !== s[q]) { d.a = d.b; d.b = s[q]; d.t = -i * 0.03; } }); }
function brdClock(g, ox, oy, K, b, t) {
  const y = BRD_CLOCK[1] + oy, jam = b.state === 'dizzy', col = jam || K.hit > 0 ? BRD_INK[3] : (b.ph === 2 && b.state !== 'down' ? '#ff7a6a' : BRD_INK[1]);
  R(g, BRD_CLOCK[0] + ox, y, BRD_CLOCK[2], BRD_CLOCK[3], '#060508');
  for (let i = 0; i < 4; i++) {
    const d = K.dig[i], x = BRD_DX[i] + ox;
    if (jam && i === 3) {                                         // stuck halfway: the next minute shows behind it, and light comes through
      const n = brdTime(b.maxHp - b.hp + 1)[4], w = REDUCED ? 0 : Math.sin(t * 61) * 0.035 + Math.sin(t * 23) * 0.03;
      brdTurn(g, x, y, d.b, n, 0.37 + w, col, '#fff6c8');
    } else brdTurn(g, x, y, d.a, d.b, d.t < 0 ? 0 : clamp(Math.floor(d.t / 0.04 + 1) / 5, 0, 1), col);
  }
  const on = b.state === 'down' || jam || mod(t, 1) < 0.55;
  R(g, 238 + ox, y + 10, 5, 5, on ? col : '#2c2730'); R(g, 238 + ox, y + 21, 5, 5, on ? col : '#2c2730');
}

// ---- its state of mind, once a frame -----------------------------------------------------------
function brdView(sc) {
  if (sc.K) return sc.K;
  const K = sc.K = { rows: [], low: [], page: 'off', dig: ['1', '1', '5', '1'].map((c) => ({ a: c, b: c, t: 9 })), fly: 0, clack: 0, k: 0, rat: [], hole: 0, jam: 0, hit: 0, red: 0, dim: 0, warm: 0, spark: 0, still: [], words: [], count: 0, date: 0, head: null, headDate: -1, quiet: false, tick: 0, save: 0, belt: 0 };
  for (let r = 0; r < 5; r++) K.rows.push(brdRow(BRD_X0, BRD_Y0 + r * BRD_PY, BRD_N));
  for (let i = 0; i < 2; i++) K.low.push(brdRow(BRD_X0 + i * 20 * BRD_PX, BRD_SY, 10));
  if (hasSheet(heroArt())) { Assets.flat(heroArt(), BRD_HO.sil); rimSheet(heroArt(), BRD_EDGE, 0); }          // his shadow is cut out now, under the fade, so nothing stutters later
  return K;
}
function brdUpdate(sc, dt) {
  const st = sc.st, b = st.boss, K = brdView(sc), ph = b.ph || 0, down = b.state === 'down', hits = b.maxHp - b.hp;
  let page = (b.state === 'planes' ? 'planes' : 'table') + hits;
  if (b.state === 'intro' && b.t < 0.5) page = 'off';
  else if (b.state === 'talk') page = 'talk';
  else if (b.state === 'names') page = 'names';
  else if (b.state === 'calm' && b.t < 2.7) page = 'calm';
  else if (down) page = b.t < BRD_END.wave ? K.page : 'end';
  if ((K.save -= dt) > 0 && page.indexOf('table') === 0) page = K.page;          // the line that was saved stands a moment longer
  if (page !== K.page) { const was = K.page; brdPage(sc, K, b, page); if (page.indexOf('table') === 0 && b.state !== 'dizzy' && (was === 'off' || was === 'names' || was === 'calm')) brdCalm(sc, K); }
  brdSetClock(K, down && b.t > BRD_END.next ? brdTime(hits + 1) : brdTime(hits));
  for (let i = 0; i < 4; i++) K.dig[i].t += dt;
  let fell = 0;
  for (let i = 0; i < 5; i++) fell += brdStep(K.rows[i], dt);
  for (let i = 0; i < 2; i++) fell += brdStep(K.low[i], dt);
  if (K.hole > 0 && (K.hole -= dt) <= 0 && page.indexOf('table') === 0) { brdTable(sc, K, hits, 0, 1); if (b.state === 'rain' || b.state === 'idle') brdCalm(sc, K); }          // new flaps come up where some were lost
  // the clatter: a click now and then for one flap, a rattle for a whole row
  const loose = b.state === 'rain' && b.t < b.wind, stuck = b.state === 'dizzy';
  if ((K.clack -= dt) <= 0 && (fell || loose || stuck)) { K.clack = stuck ? 0.09 : (loose ? 0.075 : 0.045); descSfx(['flap', 'type'], { vol: down ? 0.3 : clamp(0.14 + fell * 0.02 + (loose ? 0.25 : 0) + (stuck ? 0.2 : 0), 0, 0.55), rate: (stuck ? 1.5 : 0.85) + hash01(++K.k) * 0.4 }); }
  if (ph === 2 && !down && Math.floor(G.t) !== K.tick) { K.tick = Math.floor(G.t); descSfx(['flap', 'type'], { vol: 0.55, rate: 0.55 }); }          // the last minutes can be heard
  K.hit = Math.max(0, K.hit - dt);
  K.jam += ((b.state === 'dizzy' ? 1 : 0) - K.jam) * Math.min(1, dt * 14);
  K.red += ((!down && (ph === 2 || b.state === 'calm') ? 1 : 0) - K.red) * Math.min(1, dt * 4);
  K.dim += ((b.state === 'names' ? 1 : 0) - K.dim) * Math.min(1, dt * 5);
  K.fly += ((!down && st.ents.some((e) => e.type === 'pplane') ? 1 : 0) - K.fly) * Math.min(1, dt * 5);
  if (b.state === 'dizzy' && !REDUCED && (K.spark -= dt) <= 0) { K.spark = 0.16; fx('spark', BRD_DX[3] + 11, 170, { n: 2, pow: 0.7 }); }
  // it rests, and the short rows go back to their own business
  if (b.state === 'idle' && !K.quiet) brdCalm(sc, K);
  K.quiet = b.state === 'idle';
  if (down) {
    const E = BRD_END, t = b.t, A = sc.A, w = clamp((t - E.light) / 3.4, 0, 1);
    K.warm = w * w * (3 - 2 * w);
    K.date = t > E.wave + 1.2 ? 1 : 0;
    A.pose = !st.p.ground && t < 1.2 ? '' : 'idle'; A.poseT = t < E.second ? 0 : G.t;          // nobody cheers. Nobody even breathes
    brdStill(K, t, dt);
    if (K.boom !== undefined) shrBooms(K, t - E.light);
  }
}
// At midnight everything stops: what the last blow knocked loose hangs in the air until the board moves again.
function brdStill(K, t, dt) {
  for (let i = 0; i < K.still.length; i++) {
    const q = K.still[i];
    if (t < BRD_END.stop) { q.x += q.vx * dt; q.y += q.vy * dt; q.vx *= 1 - dt * 3.4; q.vy = q.vy * (1 - dt * 3) + 60 * dt; q.a += dt * 9; }
    else if (t > BRD_END.wave + 0.1 + i * 0.06 && q.y < 256) { q.vy = q.vy > 0 ? q.vy + 700 * dt : 20; q.y += q.vy * dt; q.a += dt * 11; if (q.y >= 254) { q.y = 257; q.a = 1; descSfx(['flap', 'tick'], { vol: 0.25 }); } }
  }
}

// ---- what it does to the senses ----------------------------------------------------------------
function brdOver(r, z) {                                          // the flaps of a row above a patch of floor
  const out = [];
  for (let i = 0; i < r.n; i++) { const x = r.x + i * BRD_PX + 6; if (z.some((q) => Math.abs(q * S - x) < 36)) out.push(i); }
  return out;
}
function brdOn(sc, e) {
  const K = brdView(sc), name = e[0], x = e[1] * S, y = e[2] * S, q = e[3], st = sc.st, b = st.boss, pan = clamp((x - 240) / 300, -0.7, 0.7);
  switch (name) {
    case 'dizzy':
      descSfx(['jam', 'glitch'], { vol: 1.1 }); descSfx(['deflect']); sc.shout('NOW.', GOLD, 0.9); K.spark = 0; kick(3, 0.18);
      fx('spark', BRD_DX[3] + 11, 172, { n: 16, pow: 1.2 }); fx('ring', 240, 172, { r: 72, col: GOLD });
      brdLow(K, '>>>>>>>>>>', '<<<<<<<<<<', 3); return true;
    case 'shut': descSfx(['flap', 'type'], { vol: 0.9 }); return true;
    case 'bosshit':
      sfx('bosshit'); descSfx(['flap', 'type'], { vol: 1, rate: 0.7 }); hitStop(0.12); sc.slowmo(0.5, 0.18); kick(7, 0.32); flash('#ffffff', 0.3, 0.1); Post.glitch(0.35, 0.14);
      K.hit = 0.45;
      brdSave(sc, K);
      fx('spark', 240, 176, { n: 16, pow: 1.4 }); fx('shard', 280, 176, { n: 8, col: ['#f3ead2', '#26242b', '#ffe07a'] }); fx('ring', 240, 172, { r: 84 }); sc.due = 0.5; return true;
    case 'bossdown':                                              // midnight
      sfx('bosshit'); descSfx(['slam', 'quake'], { vol: 0.8 }); hitStop(0.3); sc.slowmo(0.3, 0.5); kick(9, 0.5); flash('#ffffff', 0.7, 0.25); Post.glitch(0.7, 0.3); stopSong(true);
      fx('ring', 240, 172, { r: 130 }); fx('spark', 240, 176, { n: 18, pow: 1.5 }); K.hit = 0.3; sc.cap = sc.next = sc.msg = null; sc.due = 0.42; brdCalm(sc, K); brdSave(sc, K);
      for (let i = 0; i < 14; i++) { const h = hash01(i * 3 + 1), h2 = hash01(i * 3 + 2), a = -Math.PI * (0.05 + 0.9 * i / 13); K.still.push({ x: 240 + Math.cos(a) * 30, y: 188 + Math.sin(a) * 8, vx: Math.cos(a) * (190 + h * 270), vy: Math.sin(a) * (70 + h2 * 160), a: h * 6, n: 48 + (i % 10) }); }
      return true;
    case 'bonk': sfx('bump'); squash(sc.A, 1.2, 0.8, 0.16); fx('gold', x, y, { n: 7 }); return true;
    case 'phase':
      sfx('alarm'); descSfx(['flap_all'], { vol: 0.8, rate: 1.1 }); Post.glitch(0.7, 0.4); kick(6, 0.5); flash('#ff2a3f', 0.25, 0.4); for (let i = 0; i < 6; i++) fx('dust', 72 + i * 67, 178, { n: 3, pow: 1.3, col: ['#8a8478', '#5f5a52'] });
      Post.set({ bloom: 0.34 + 0.03 * q, sat: 1.04 + 0.05 * q }); return true;
    case 'talk': descSfx(['chime', 'ding'], { vol: 0.6 }); return true;
    case 'bubble': {                                              // the word is torn off its row; another may be waiting for the place
      const r = K.rows[2 + q], n = b.n - 1, w = K.words[n % Math.max(1, K.words.length)] || '';
      for (let i = 0; i < BRD_N; i++) if (r.to[i] !== 32) brdTo(r, i, 1, 0, 0);
      if (n + 3 < K.count) brdWord(K, n + 3, K.words[(n + 3) % K.words.length], b.ph === 2 && (n + 3) % 2 ? -b.sd : b.sd);
      descSfx(['whoosh', 'bubble'], { vol: 0.5, rate: 1.3, pan: pan }); descSfx(['flap', 'bubble'], { pan: pan }); fx('shard', x, y, { n: 5, pow: 0.7, col: ['#26242b', '#4a4452', '#ffb347'] }); kick(1.5, 0.1); return w !== '';
    }
    case 'rattle': {
      if (q > 0) { brdTable(sc, K, b.maxHp - b.hp, 0, 0); brdCalm(sc, K); }
      K.hole = 0; K.rat = b.z.slice();
      [K.rows[4]].concat(K.low).forEach((r) => brdOver(r, K.rat).forEach((i, j) => brdTo(r, i, 86 + 128 * 2, 0.02 * (j % 6), 1)));
      if (b.hole) { const at = clamp(Math.round((b.hole * S - BRD_X0) / BRD_PX) - 2, 0, 26); [72, 69, 82, 69].forEach((c, i) => brdTo(K.rows[4], at + i, c + 128 * 4, 0.02 * i, 1)); }          // HERE, it says, where nothing comes down
      descSfx(['metal_creak'], { vol: 0.5, rate: 1.7 }); descSfx(['vent_warn'], { vol: 0.35 }); return true;
    }
    case 'shed':
      [K.rows[4]].concat(K.low).forEach((r) => brdOver(r, K.rat).forEach((i) => brdTo(r, i, 1, 0, 0)));
      K.rat.forEach((z) => { fx('dust', z * S, 172, { n: 4, pow: 0.9, col: ['#8a8478', '#5f5a52'] }); fx('shard', z * S, 168, { n: 3, pow: 0.6, col: ['#26242b', '#4a4452'] }); });
      K.hole = 0.7; descSfx(['crumble', 'drop'], { rate: 1.2 }); kick(3, 0.16); return true;
    case 'clack': descSfx(['flap', 'tick'], { vol: 0.5, rate: 0.7 + hash01(q) * 0.3, pan: pan }); fx('shard', x, 254, { n: 2, pow: 0.7, col: ['#26242b', '#6a6474', '#ff4456'] }); if (q % 4 === 1) kick(3, 0.12); return true;
    case 'aim': brdLine(K.low[q ? 1 : 0], brdSays(sc, 'step'), 4, 0, 0.02, 1); descSfx(['servo_cam', 'servo'], { vol: 0.9 }); return true;
    case 'out': descSfx(['slam', 'piston'], { vol: 0.7, rate: 1.25, pan: pan }); kick(4, 0.18); fx('dust', x - 50, 206, { n: 4, col: ['#8a8478', '#5f5a52'] }); fx('dust', x + 50, 206, { n: 4, col: ['#8a8478', '#5f5a52'] }); return true;
    case 'turn': descSfx(['flap_all', 'roll'], { vol: 0.55, rate: 1.5, pan: pan }); descSfx(['whoosh'], { vol: 0.35, rate: 0.8, pan: pan }); return true;
    case 'shake': brdLine(K.low[q ? 1 : 0], brdMid(brdSays(sc, 'off'), 10), 2, 0, 0.02, 1); descSfx(['metal_creak'], { vol: 0.7, rate: 1.3, pan: pan }); return true;
    case 'snap': descSfx(['slam', 'quake'], { vol: 1 }); kick(7, 0.28); fx('dust', x - 40, 172, { n: 5, col: ['#8a8478', '#5f5a52'] }); fx('dust', x + 40, 172, { n: 5, col: ['#8a8478', '#5f5a52'] }); return true;
    case 'shredwarn': {
      brdLine(K.low[q > 0 ? 1 : 0], q > 0 ? brdEnd('SHREDDER', 10) : 'SHREDDER', 2, 0, 0.02, 1); brdLine(K.low[q > 0 ? 0 : 1], q > 0 ? '<<THIS WAY' : 'THIS WAY>>', 4, 0, 0.02, 1); descSfx(['alarm'], { vol: 0.45, rate: 1.25, pan: q * 0.6 }); descSfx(['lift_start', 'servo'], { vol: 0.7, rate: 1.1, pan: q * 0.6 }); return true;
    }
    case 'shredon': descSfx(['piston', 'slam'], { vol: 0.6, pan: q * 0.6 }); sc.shout('OTHER WAY.', RED, 0.9); kick(3, 0.3); return true;
    case 'bale': descSfx(['roll', 'whoosh'], { vol: 0.8, pan: pan }); return true;
    case 'eaten': descSfx(['shred', 'tear'], { vol: 0.9, pan: pan }); fx('paper', x < 240 ? 30 : 450, 236, { n: 16, pow: 1.5, col: REC_STRIP }); kick(3, 0.2); return true;
    case 'chew': descSfx(['shred', 'crumble'], { vol: 1, rate: 1.3, pan: q * 0.6 }); fx('spark', x, y, { n: 9, pow: 1.1 }); fx('paper', x, y, { n: 8, pow: 1.2, col: REC_STRIP }); kick(5, 0.25); return true;
    case 'shredoff': descSfx(['lift_stop', 'power_down'], { vol: 0.6, pan: q * 0.6 }); return true;
    case 'planes': descSfx(['ding'], { vol: 0.7, rate: 1.2 }); return true;
    case 'board': descSfx(['paper', 'page'], { pan: pan }); fx('paper', x, y, { n: 4, pow: 0.7 }); return true;
    case 'names': descSfx(['power_down'], { vol: 0.6 }); descSfx(['crowd']); Post.glitch(0.5, 0.3); return true;
    case 'shade': descSfx(['crowd'], { hold: 1.5, vol: 1.2 }); descSfx(['whoosh', 'bossjump'], { vol: 0.5, rate: 0.8, pan: pan }); kick(1.5, 0.12); return true;
    case 'stop': if (typeof ambience === 'function') ambience(null); brdBig(); if (!brdNewYear(sc)) brdSky(); return true;          // nothing moves: the moment to paint Saturday
    case 'flapall': descSfx(['flap_all'], { vol: 1.2, rate: 0.82 }); return true;
    case 'ontime': descSfx(['chime', 'ding'], { vol: 0.8 }); kick(1.5, 0.12); return true;
    case 'light': if (brdNewYear(sc)) { K.boom = 0; Post.set({ bloom: 0.42, vignette: 0.34, sat: 1.12 }); return true; }
      if (typeof ambience === 'function') ambience('morning'); Post.set({ bloom: 0.2, vignette: 0.3, sat: 1.08, tint: [1.05, 1, 0.95] }); return true;
    case 'next': descSfx(['flap', 'type'], { vol: 0.9 }); return true;
    case 'score': if (b.state !== 'down') Pops.pop(x, y, q, '#fffaf0'); return true;          // white, or it would be one more word on the board. No points for midnight
    default: return false;
  }
}

// ---- the picture ---------------------------------------------------------------------------------
const BRD_PLANE = ['.........###', '........####', '##.....####.', '.####.####..', '..#######...', '....#####...', '...######...', '#.###.###...', '####..###...', '.###...##...', '..##....#...'];
const BRD_EYE = ['............', '....####....', '..########..', '.###....###.', '##..####..##', '##..#..#..##', '##..####..##', '.###....###.', '..########..', '....####....', '............'];
function brdHead(sc, K) {                                         // the strip along the top: what this is, and what day it is
  const c = K.head = makeCanvas(390, 17), g = c.getContext('2d');
  txt(g, brdSays(sc, 'head'), 19, 4, 'ui', '#f3ead2');
  (brdSays(sc, 'icon') === 'eye' ? BRD_EYE : BRD_PLANE).forEach((row, j) => { for (let i = 0; i < row.length; i++) if (row[i] === '#') R(g, 2 + i, 3 + j, 1, 1, '#ffb347'); });
  txt(g, brdSays(sc, K.date ? 'then' : 'today'), 388, 4, 'ui', K.date ? '#f3ead2' : '#ffb347', { align: 'r', sp: 1 });
  K.headDate = K.date;
}
function brdBack(g, ox, oy, t) {
  const sc = G.scene, b = sc && sc.st && sc.st.boss;
  if (!b) return;
  const K = brdView(sc), loose = b.state === 'rain' && b.t < b.wind;
  if (K.warm > 0 && !brdNewYear(sc)) brdDawn(g, ox, oy, K, b, t);
  if (K.dim > 0.02) { g.globalAlpha = 0.62 * K.dim; R(g, 0, 0, W, H, '#04030a'); g.globalAlpha = 1; }
  R(g, 40 + ox, 22 + oy, 400, 150, '#08070a');
  R(g, 43 + ox, 42 + oy, 394, 1, '#2b2833'); R(g, 43 + ox, 145 + oy, 394, 2, '#24212b'); R(g, 43 + ox, 145 + oy, 394, 1, '#3a3643');
  if (K.page !== 'off') { if (!K.head || K.headDate !== K.date) brdHead(sc, K); g.drawImage(K.head, 45 + ox, 24 + oy); }
  for (let i = 0; i < 5; i++) g.drawImage(K.rows[i].c, K.rows[i].x + ox, K.rows[i].y + oy);
  if (K.fly > 0.02) { g.globalAlpha = 0.46 * K.fly; R(g, 43 + ox, 43 + oy, 394, 102, '#08070a'); g.globalAlpha = 1; }          // paper planes in the air: the letters behind them step back
  if (sc.msg && b.state !== 'down') {                             // what is shouted stands across the third row: its flaps are blank behind it, or nobody could read either
    const q = sc.msg, w = txtW(q.s, 'head') / 2 + 9, r = K.rows[2], T = brdTile(32);
    g.globalAlpha = 0.92 * clamp((q.l - q.t) * 6, 0, 1);
    for (let i = 0; i < r.n; i++) { const x = r.x + i * BRD_PX; if (Math.abs(x + 6 - W / 2) < w) g.drawImage(T.c, T.x, T.y, BRD_FW, BRD_FH, x + ox, r.y + oy, BRD_FW, BRD_FH); }
    g.globalAlpha = 1;
  }
  if (K.page === 'end' && BRD_BIGT) for (let n = 0; n < 2; n++) {          // once a line stands, the light closes the cuts in its letters
    const k = clamp((b.t - (n ? 4.75 : 4.45)) / 0.5, 0, 1), y = n * 2 * BRD_PY;
    if (k > 0) { g.globalAlpha = 0.5 * k; g.drawImage(BRD_BIGT, 0, y, BRD_BIGT.width, 2 * BRD_PY, BRD_X0 + ox, BRD_Y0 + n * 3 * BRD_PY + oy, BRD_BIGT.width, 2 * BRD_PY); g.globalAlpha = 1; }
  }
  for (let i = 0; i < 2; i++) {
    const r = K.low[i];
    if (b.lo > 0 && i === b.li) { R(g, r.x + ox, r.y + oy, 130, 20, '#030205'); R(g, r.x + 14 + ox, r.y + oy, 4, 22, '#2b2833'); R(g, r.x + 112 + ox, r.y + oy, 4, 22, '#2b2833'); continue; }          // its place is empty: two rails
    const sh = b.state === 'ledge' && i === b.li && b.t < BRD_OUT && b.t > 0.35 && !REDUCED ? Math.round(Math.sin(t * 75)) : 0;
    g.drawImage(r.c, r.x + ox + sh, r.y + oy);
  }
  if (loose && !REDUCED) [K.rows[4]].concat(K.low).forEach((r) => {          // loose flaps shake in their row
    for (let i = 0; i < r.n; i++) { const x = r.x + i * BRD_PX; if (!K.rat.some((z) => Math.abs(z * S - x - 6) < 36)) continue; const dy = Math.round(Math.sin(t * 70 + i * 2.1) * 1.4); R(g, x + ox, r.y + oy, 12, 19, '#060508'); g.drawImage(r.c, i * BRD_PX, 0, 12, 19, x + ox, r.y + oy + dy, 12, 19); }
  });
  brdClock(g, ox, oy, K, b, t);
  if (K.red > 0) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = K.red * (REDUCED ? 0.05 : 0.03 + 0.06 * Math.max(0, Math.sin(t * 5.2))); R(g, 0, 0, W, H, '#ff2030'); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
}
// Morning, but only behind the glass: a warm sky cut to the panes, a low sun, and one plane that leaves.
let BRD_SKY = null, BRD_GO = null;
const BRD_JET = ['.......................###', '....................######', '.................########.', '..............########....', '#..........########.......', '##......#########.........', '.##..##########...........', '..##########.##...........', '...#####...###............', '....##....###.............', '.........###..............', '........##................'];
function brdSky() {
  if (BRD_SKY) return BRD_SKY;
  const c = BRD_SKY = makeCanvas(W, 256), q = c.getContext('2d'), near = Assets.img('arena_gatehall_near');
  q.drawImage(shade('dawnA', W, 236, '#e2703a', (u, v) => 0.12 + 0.78 * Math.pow(v, 2.2)), 0, 0);
  q.globalCompositeOperation = 'lighter'; q.drawImage(shade('dawnB', W, 236, '#ffc060', (u, v) => 0.5 * Math.pow(Math.max(0, 1 - Math.hypot((u - 0.31) * 2.1, (v - 0.97) * 1.5)), 1.6)), 0, 0); q.globalCompositeOperation = 'source-over';
  const n = c.night = makeCanvas(W, 256), m = n.getContext('2d'); R(m, 0, 0, W, 256, '#6d5a66');          // the same panes once more, to take the blue of the night out first: or the light on top of it would only turn white
  [q, m].forEach((g) => { if (near) { g.globalCompositeOperation = 'destination-out'; g.drawImage(near, 0, 0); g.globalCompositeOperation = 'source-over'; } else g.clearRect(34, 16, 412, 162); });
  return c;
}
function brdDawn(g, ox, oy, K, b, t) {
  g.globalCompositeOperation = 'multiply'; g.globalAlpha = 0.7 * K.warm; g.drawImage(brdSky().night, ox, oy);
  g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.84 * K.warm; g.drawImage(brdSky(), ox, oy); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  const k = (b.t - BRD_END.light - 0.7) / 3.6, near = Assets.img('arena_gatehall_near');
  if (k <= 0 || k >= 1 || !near) return;
  const x = Math.round(34 + 176 * k * (0.45 + 0.55 * k)), y = Math.round(222 - 52 * Math.pow(k, 1.7)), w = 30, h = 16;
  if (!BRD_GO) BRD_GO = makeCanvas(w, h);
  const q = BRD_GO.getContext('2d');                              // cut to the glass: it passes behind the posts, the parked planes and the board
  q.globalCompositeOperation = 'source-over'; q.clearRect(0, 0, w, h);
  BRD_JET.forEach((row, j) => { for (let i = 0; i < row.length; i++) if (row[i] === '#') R(q, 2 + i, 2 + j, 1, 1, '#3a2a34'); });
  if (REDUCED || mod(t, 0.9) < 0.12) R(q, 2, 5, 2, 2, '#ffffff'); if (REDUCED || mod(t + 0.4, 1.1) < 0.2) R(q, 10, 13, 2, 1, '#ff3a3a');
  q.globalCompositeOperation = 'destination-out'; q.drawImage(near, x, y, w, h, 0, 0, w, h);
  g.drawImage(BRD_GO, x + ox, y + oy);
}

// On the world layer: the row that has come out, and what hangs in the air at midnight.
function brdDraw(g, st, def, B, cam, t, sc) {
  const b = st.boss, K = brdView(sc);
  if (b.lo > 0) {
    const r = K.low[b.li], k = b.state === 'ledge' && b.t < BRD_OUT + 0.4 ? 1 - Math.pow(1 - b.lo, 2) + Math.sin(clamp((b.t - BRD_OUT - 0.16) / 0.2, 0, 1) * Math.PI) * 0.05 : b.lo;
    const sh = b.state === 'ledge' && b.t > brdShakeAt(b.ph) && !REDUCED ? Math.round(Math.sin(t * 80) * 1.4) : 0, x = r.x - cam + sh, y = Math.round(lerp(BRD_SY, BRD_LEDGE_Y * S + 1, k));
    for (let i = 0; i < 2; i++) { const ax = x + 14 + i * 98; R(g, ax, 168, 4, Math.max(0, y - 166), '#1a1820'); R(g, ax, 168, 1, Math.max(0, y - 166), '#6a6474'); R(g, ax - 1, y - 6, 6, 6, '#3a3643'); }
    R(g, x - 3, y - 1, 136, 23, '#0a090d'); g.drawImage(r.c, x, y + 1);
    R(g, x - 3, y - 1, 136, 2, '#e6e9f2'); R(g, x - 3, y + 1, 136, 1, '#6a6474'); R(g, x - 3, y + 21, 136, 1, '#24212b');
    if (b.on) g.drawImage(footShade(30), Math.round(st.p.x * S - cam) - 15, y);
  }
  if (b.state === 'names' && b.t < BRD_RUN && b.t > 0.25) brdShade(g, b.sd > 0 ? 466 : 14, -b.sd, false, t, 0);          // the first of them is already there
  if (def.moves) shrBelt(g, b, cam, t);
  for (let i = 0; i < K.still.length; i++) {
    const q = K.still[i], x = Math.round(q.x - cam), w = 7 + (i * 5) % 7;
    if (q.y < 256) brdBit(g, x, Math.round(q.y), q.a, q.n + 128, 1);
    else { R(g, x - 1, 253 - i % 2, w + 2, 4 + i % 2, '#050408'); R(g, x, 254 - i % 2, w, 1 + i % 2, i % 3 ? '#a49daf' : '#d8cdb9'); }          // it lies where it fell
  }
}
// A loose flap: face, edge, back, edge. The back is pale, so it flickers as it falls. code: the letter on it.
function brdBit(g, x, y, a, code, big) {
  const f = Math.floor(mod(a, 4)), w = big ? 12 : 18, h = big ? 9 : 10, x0 = x - (w >> 1);
  if (f === 1 || f === 3) { R(g, x0 - 1, y - 5, w + 2, 4, '#050408'); R(g, x0, y - 4, w, 2, '#a49daf'); return; }
  R(g, x0 - 1, y - h - 1, w + 2, h + 2, '#050408');
  if (f === 2) { R(g, x0, y - h, w, h, '#c9bfae'); R(g, x0, y - 2, w, 2, '#8d8474'); R(g, x0 + 2, y - h + 2, 2, 2, '#6f6759'); R(g, x0 + w - 4, y - h + 2, 2, 2, '#6f6759'); return; }
  const T = brdTile(code);
  g.drawImage(T.c, T.x, T.y + 10, BRD_FW, 9, x0, y - h, w, h); R(g, x0, y - h, w, 1, '#a49daf');
}
SHOT_LOOKS.flap = (g, s, x, y, t) => { if (y > 258) return; g.globalAlpha = 0.3; R(g, x - 7, y - 32, 1, 18, '#ff8a80'); R(g, x + 6, y - 28, 1, 14, '#ff8a80'); g.globalAlpha = 1; brdBit(g, x, y, (2 - s.life) * 15 + s.n * 1.7, 86 + 256); };
SHOT_LOOKS.flapword = () => {};                                   // words are drawn after the light, see brdGlow
// The floor turns over like a row of flaps: they are always there, 8 px apart, and stand up while the wave goes through.
SHOT_LOOKS.floorflap = (g, s, x, y, t) => {
  const d = s.vx > 0 ? 1 : -1, a = Math.floor((x - 40) / 8), y0 = 256;
  for (let i = a; i < a + 11; i++) {
    const fx0 = i * 8, u = (fx0 + 4 - x) * d, k = u > 0 ? Math.max(0, 1 - u / 16) : Math.max(0, 1 + u / 34), h = Math.round(20 * Math.sin(k * 1.571));
    if (h < 2) continue;
    const lean = Math.round((1 - k) * 5) * (u > 0 ? d : -d);
    for (let j = 0; j < h; j += 2) { const lx = fx0 + Math.round(lean * j / h); R(g, lx - 1, y0 - j - 2, 9, 2, '#050408'); R(g, lx, y0 - j - 2, 7, 2, u > 0 ? '#2c2833' : '#141217'); R(g, lx, y0 - j - 2, 1, 2, '#6a6474'); }
    R(g, fx0 + lean - 1, y0 - h - 1, 9, 1, '#050408'); R(g, fx0 + lean, y0 - h, 7, 2, u > 6 ? '#a49daf' : '#ffd27a');
    if (h > 11) { R(g, fx0 + Math.round(lean / 2) + 1, y0 - (h >> 1) - 3, 5, 2, '#ff4456'); R(g, fx0 + Math.round(lean / 2) + 2, y0 - (h >> 1) - 1, 3, 2, '#ff4456'); }
  }
};
// Him, without the light. The lit edge comes after the light, in brdGlow.
const BRD_HO = { flip: false, flash: false, a: 1, sx: 1, sy: 1, rot: 0, frame: undefined, sil: '#07060d' }, BRD_EDGE = '#ff5a68';
function brdShade(g, x, dir, run, t, rim) {
  const n = heroArt(), o = BRD_HO;
  if (!hasSheet(n)) { R(g, x - 9, 206, 18, 50, rim ? '#ff4456' : '#07060d'); return; }
  o.flip = dir < 0; o.frame = run ? Math.floor(mod(x * dir / 14.5, 8)) : undefined;
  if (rim) drawRim(g, n, run ? 'run' : 'idle', t, x, 256, o, BRD_EDGE, rim, 0); else drawSpr(g, n, run ? 'run' : 'idle', t, x, 256, o);
}
SHOT_LOOKS.himself = (g, s, x, y, t) => brdShade(g, x, s.vx, true, t, 0);

function brdLight(st, cam, sc) {
  const b = st.boss, K = brdView(sc), t = G.t, k = 1 - 0.6 * K.dim;
  Light.point(240, 170, 330, '#ffd9a0', 0.3 * k);
  if (K.jam > 0.05) Light.point(240, 180, 210, '#ffd35a', 0.75 * K.jam);
  if (K.red > 0) { const a = REDUCED ? 0.5 : 0.5 + 0.5 * Math.sin(t * 5.2); Light.point(90, 60, 240, '#ff3a3a', 0.3 * K.red * a); Light.point(390, 60, 240, '#ff3a3a', 0.3 * K.red * a); }
  if (b.lo > 0) Light.point(BRD_LEDGE[b.li] * S, 190, 110, '#e6ffe9', 0.5 * b.lo);
  if (b.state === 'rain' && b.t < b.wind) for (let i = 0; i < b.z.length; i++) Light.point(b.z[i] * S, 232, 90, '#ff6a4a', 0.5 * b.t / b.wind);
  for (let i = 0; i < st.shots.length; i++) { const s = st.shots[i]; if (s.type === 'flap') Light.point(s.x * S, s.y * S - 6, 40, '#ffd0c0', 0.6); }
  if (K.warm > 0 && brdNewYear(sc)) shrShowLight(st, b, K);
  else if (K.warm > 0) { Light.point(150, 200, 420, '#ffb070', 0.8 * K.warm); Light.point(st.p.x * S, 226, 150, '#ffc890', 0.3 * K.warm); }
}
// ---- what shines by itself: the clock when it jams, warnings on the floor, words, the edges of his shadows ----
const BRD_PLATES = {};
function brdPlate(w, red) {
  const key = w + (red ? '!' : '');
  if (BRD_PLATES[key]) return BRD_PLATES[key];
  const c = BRD_PLATES[key] = makeCanvas(w.length * BRD_PX + 5, 25), g = c.getContext('2d'), W1 = c.width;
  R(g, 1, 0, W1 - 2, 25, '#050408'); R(g, 0, 1, W1, 23, '#050408'); R(g, 1, 1, W1 - 2, 23, red ? '#b8323f' : '#a3702a'); R(g, 1, 1, W1 - 2, 1, red ? '#ff9a90' : '#ffe2a0'); R(g, 2, 2, W1 - 4, 21, '#060508');
  for (let i = 0; i < w.length; i++) brdPair(g, 3 + i * BRD_PX, 3, w.charCodeAt(i) + (red ? 256 : 0), 0, 0);
  return c;
}
function brdArrow(g, x, y, d, col) { for (let i = 0; i < 8; i++) R(g, x + (d > 0 ? i : -i) - (d > 0 ? 0 : 2), y - 8 + i, 3, 17 - i * 2, col); }          // a wedge, pointing right (1) or left (-1)
function brdGlow(g, st, cam, sc) {
  const b = st.boss, K = brdView(sc), t = G.t, blink = REDUCED || ((t * 10) | 0) % 2;
  if (b.state === 'dizzy') {                                      // here. Four corners close in on it, again and again
    const p = REDUCED ? 2 : Math.round(mod(t * 2.6, 1) * 6), x0 = 177 - 8 + p, x1 = 303 + 8 - p, y0 = 147 - 8 + p, y1 = 197 + 8 - p;
    glow(g, 240, 172, 96, '#ffb347', 0.26 + 0.12 * Math.sin(t * 12)); glow(g, BRD_DX[3] + 11, 170, 28, '#fff2b0', 0.4 + 0.2 * Math.sin(t * 19));
    [[x0, y0, 1, 1], [x1, y0, -1, 1], [x0, y1, 1, -1], [x1, y1, -1, -1]].forEach((q) => { R(g, q[2] > 0 ? q[0] : q[0] - 11, q[3] > 0 ? q[1] : q[1] - 3, 11, 3, GOLD); R(g, q[2] > 0 ? q[0] : q[0] - 3, q[3] > 0 ? q[1] : q[1] - 11, 3, 11, GOLD); });
    if (b.hp === b.maxHp) { g.globalAlpha = clamp(b.t * 5 - 1, 0, 1); prompts(g, [['B', 'THROW']], W / 2, 286, 'c'); g.globalAlpha = 1; }          // now what? Until he has done it once
  }
  if (b.state === 'rain' && b.t < b.wind + 0.36) {                // the patches of floor to stay out of
    const k = clamp(b.t / 0.3, 0, 1);
    for (let i = 0; i < b.z.length; i++) {
      const x = b.z[i] * S, w = Math.round(36 * k);
      glow(g, x, 252, 48, '#ff4a3a', 0.35 * k);
      g.globalAlpha = blink ? 1 : 0.5; for (let q = -w; q < w; q += 9) R(g, x + q, 256, 6, 2, '#ff6a5a'); R(g, x - w - 1, 247, 2, 11, '#ff6a5a'); R(g, x + w - 1, 247, 2, 11, '#ff6a5a'); g.globalAlpha = 1;
    }
  }
  if (b.state === 'rain' && b.hole && b.t < b.wind + 0.36) {
    const x = b.hole * S, w = Math.round(33 * clamp(b.t / 0.3, 0, 1));
    glow(g, x, 250, 44, '#4dff8a', 0.3); R(g, x - w, 256, w * 2, 2, '#8dff9e'); R(g, x - w, 247, 2, 11, '#8dff9e'); R(g, x + w - 2, 247, 2, 11, '#8dff9e');
  }
  if (b.state === 'ledge') {
    const lx = BRD_LEDGE[b.li] * S;
    if (b.t < BRD_WAVE && !b.on) { const a = mod(t * 1.8, 1); for (let i = 0; i < 2; i++) { const q = mod(a + i * 0.5, 1), y = 246 - Math.round(q * 34); g.globalAlpha = Math.min(1, (1 - q) * 2) * clamp(b.t * 4, 0, 1); for (let j = 0; j < 7; j++) { R(g, lx - 2 - j * 2, y + j, 3, 4, '#8dff9e'); R(g, lx + j * 2, y + j, 3, 4, '#8dff9e'); } } g.globalAlpha = 1; }
    if (b.lo > 0) glow(g, lx, 196, 70, b.t > BRD_WAVE ? '#8dff9e' : '#b8ffc4', 0.1);
    if (b.t > BRD_OUT - 0.2 && b.t < BRD_WAVE + 0.1) { const x = b.li ? 10 : 470; glow(g, x, 244, 44, '#ff4a3a', 0.5); if (blink) brdArrow(g, x, 246, b.li ? 1 : -1, '#ff6a5a'); }
  }
  if (b.state === 'names') {
    const e = b.sd > 0 ? 466 : 14;
    if (b.t < BRD_RUN) { const k = clamp((b.t - 0.25) * 3, 0, 1); glow(g, e, 232, 60, '#ff3a4a', 0.45 * k); brdShade(g, e, -b.sd, false, t, k); if (blink) brdArrow(g, e - b.sd * 38, 246, -b.sd, '#ff6a5a'); }
  }
  for (let i = 0; i < st.ents.length; i++) {                      // a boarding pass shows its route first, like the map in the seat pocket
    const e = st.ents[i];
    if (e.k === undefined || b.state === 'down') continue;
    const a = clamp(e.k * 4, 0, 1), low = Math.round((e.x0 + e.d * 34 * BRD_ARC) * S);
    for (let q = 0.1; q < BRD_ARC; q += 0.055) { if (q < e.k - BRD_FOLD + 0.16) continue; const y = brdSwoop(e, q), hot = y > 95; g.globalAlpha = a * (hot ? 1 : 0.6); R(g, Math.round((e.x0 + e.d * 68 * q) * S) - 1, Math.round(y * S) - 13, hot ? 3 : 2, hot ? 3 : 2, hot ? '#ff6a5a' : '#f3ead2'); }
    if (e.lo > 110 && e.k < BRD_FOLD + 1.3) { g.globalAlpha = a * (blink ? 1 : 0.5); for (let q = -40; q < 40; q += 9) R(g, low + q, 256, 6, 2, '#ff6a5a'); R(g, low - 41, 247, 2, 11, '#ff6a5a'); R(g, low + 39, 247, 2, 11, '#ff6a5a'); glow(g, low, 252, 42, '#ff4a3a', 0.22 * a); }
    g.globalAlpha = 1;
  }
  for (let i = 0; i < st.shots.length; i++) {
    const s = st.shots[i], x = s.x * S;
    if (s.type === 'flap') { if (s.y < 129) glow(g, x, s.y * S - 5, 15, '#ff4456', 0.28); }
    else if (s.type === 'shade') { glow(g, x, 230, 38, '#ff3a4a', 0.2); brdShade(g, Math.round(x), s.vx, true, t, 0.95); }
    else if (s.type === 'wave') glow(g, x, 248, 30, '#ffb347', 0.35);
    else if (s.type === 'bubble') {
      const c = brdPlate(s.word, K.red > 0.4), wait = s.wait > 0, j = REDUCED ? 0 : Math.round(wait ? Math.sin(t * 60) * 1.5 : Math.sin(t * 13 + x * 0.02));
      if (!wait) { g.globalAlpha = 0.3; for (let q = 0; q < 3; q++) R(g, Math.round(s.vx < 0 ? x + c.width / 2 + 5 + q * 9 : x - c.width / 2 - 12 - q * 9), Math.round(s.y * S) - 18 + q * 5, 7, 2, '#ffb347'); g.globalAlpha = 1; }
      g.drawImage(c, clamp(Math.round(x - c.width / 2), wait ? 4 : -400, wait ? W - 4 - c.width : 800), Math.round(s.y * S) - 24 + j); glow(g, x, s.y * S - 12, 44, K.red > 0.4 ? '#ff5a4a' : '#ffb347', 0.2);
    }
  }
  if (b.state === 'shred') shrWarn(g, st, b, t, blink);
  if (K.warm > 0) { if (brdNewYear(sc)) shrConfetti(g, st, b, K); else brdMorning(g, K, t); }
}
// The light comes through the panes, lies down on the floor and reaches his slippers.
function brdMorning(g, K, t) {
  const k = K.warm;
  g.globalCompositeOperation = 'lighter'; g.fillStyle = '#ff9a4a';
  for (let i = 0; i < 5; i++) { const x = 104 + i * 70, r = Math.max(0, k * 1.15 - i * 0.04); g.globalAlpha = 0.17 * Math.min(1, r); g.beginPath(); g.moveTo(x, 236); g.lineTo(x + 62, 236); g.lineTo(x + 62 + 34 * r, 236 + 21 * r); g.lineTo(x + 14 * r, 236 + 21 * r); g.closePath(); g.fill(); }
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  glow(g, 149, 226, 150, '#ff9a4a', 0.09 * k); glow(g, 149, 236, 46, '#ffd9a0', 0.07 * k);
  for (let i = 0; i < 24; i++) { const h = hash01(i + 900), h2 = hash01(i + 960); g.globalAlpha = k * (0.15 + 0.35 * h); R(g, Math.round(mod(h * 480 + t * (4 + h2 * 7), 480)), Math.round(182 + h2 * 70 + Math.sin(t * 0.7 + i) * 6), h > 0.7 ? 2 : 1, 1, '#ffe2b0'); }
  g.globalAlpha = 1;
}

// ---- the shredders (08k_shred_sim.js) ----------------------------------------------------------------
// The floor is a belt with paper on it. It lies still most of the time; b.bo says how far it has come.
function shrBelt(g, b, cam, t) {
  const o = (b.bo || 0) * S, v = b.belt || 0;
  for (let x = mod(o, 24) - 24 - cam; x < W + 24; x += 24) { const q = Math.round(x); R(g, q, 257, 3, 5, '#5f7a74'); R(g, q + 3, 257, 1, 5, '#080d0e'); R(g, q + 12, 259, 5, 1, '#33453f'); }
  for (let i = 0; i < 15; i++) {                                  // the rollers under it
    const x = 8 + i * 33 - cam, a = o / 6 + i;
    ventDisc(g, x, 269, 6, '#0b1112'); ventDisc(g, x, 269, 5, '#41534f'); ventDisc(g, x, 269, 2, '#0b1112'); R(g, Math.round(x + Math.cos(a) * 3.4) - 1, Math.round(269 + Math.sin(a) * 3.4) - 1, 2, 2, '#9db3ac'); R(g, Math.round(x - Math.cos(a) * 3.4) - 1, Math.round(269 - Math.sin(a) * 3.4) - 1, 2, 2, '#22302e');
  }
  for (let i = 0; i < 64; i++) {                                  // what lies on it: strips, a corner of a page now and then
    const h = hash01(i + 3000), h2 = hash01(i + 3100), x = Math.round(mod(h * 560 + o, 560) - 40 - cam), w = 3 + Math.floor(h2 * 7), up = v ? Math.round(Math.abs(Math.sin(t * 13 + i)) * 2 * h2) : 0, y = 255 - (i % 3) - up;
    if (i % 9 === 0) { R(g, x, y - 2, 11, 3, '#0b1112'); R(g, x, y - 3, 10, 3, '#c9c6b0'); R(g, x + 1, y - 2, 6, 1, '#7a8478'); } else { R(g, x, y, w, 1, REC_STRIP[i % 4]); if (h2 > 0.6) R(g, x + w - 1, y - 1, 1, 1, REC_STRIP[i % 4]); }
  }
}
// The lamp turns, and arrows run along the belt the way it goes. Where the teeth reach, the floor is marked like every other bad place.
function shrWarn(g, st, b, t, blink) {
  const sd = b.sd, x = sd > 0 ? W : 0, w = SHR_TEETH * S, k = clamp(b.t / 0.3, 0, 1), on = b.t > b.wind;
  glow(g, x, 236, 96, '#ff3a34', (on ? 0.5 : 0.35) * k);
  g.globalAlpha = blink ? 1 : 0.5; for (let q = 2; q < w * k; q += 9) R(g, sd > 0 ? W - q - 6 : q, 256, 6, 2, '#ff6a5a'); R(g, sd > 0 ? W - w : w - 2, 245, 2, 13, '#ff6a5a'); g.globalAlpha = 1;
  const o = REDUCED ? 0 : mod((on ? b.bo * S : t * 60 * sd), 60);
  for (let i = -1; i < 9; i++) {
    const cx = i * 60 + o + 10, near = sd > 0 ? cx / W : 1 - cx / W;
    if (cx < 4 || cx > W - 4) continue;
    g.globalAlpha = k * (0.35 + 0.65 * near) * (on || blink ? 1 : 0.5);
    for (let q = 0; q < 2; q++) for (let j = 0; j < 5; j++) R(g, Math.round(cx - (q * 8 + (j < 3 ? j : 4 - j) * 2) * sd), 266 + j * 2, 3, 2, q ? '#8dff9e' : '#3f9a5a');          // they point the way out, not the way in
  }
  g.globalAlpha = 1;
  st.shots.forEach((s) => { if (s.type === 'bale') glow(g, s.x * S, 242, 34, '#ffe9b0', 0.16); });
}
SHOT_LOOKS.bale = (g, s, x, y, t) => {
  g.globalAlpha = 0.7; g.drawImage(footShade(36), Math.round(x) - 18, 255); g.globalAlpha = 1;
  drawPart(g, 'arena_records_parts', 'bale', Math.round(x), 241 - (REDUCED ? 0 : Math.round(Math.abs(Math.sin(s.life * 9)) * 2)), { rot: s.x * S / 15 });
  for (let i = 0; i < 3; i++) { const h = hash01(i + Math.floor(t * 20) * 7); R(g, Math.round(x - Math.sign(s.vx) * (14 + h * 22)), Math.round(254 - h * 14), 3 + (i & 1) * 2, 1, REC_STRIP[i]); }
};

// ---- midnight in the records hall ---------------------------------------------------------------------
function shrBooms(K, go) {                                        // muffled by the ground: a thump for the near ones, a crackle for the rest
  while (K.boom < REC_SHOW.length && go >= REC_SHOW[K.boom][0]) { const q = REC_SHOW[K.boom], pan = clamp((q[1] - 240) / 260, -0.8, 0.8); descSfx(['thunder', 'thump'], { vol: 0.16 + 0.1 * hash01(K.boom), rate: 1.5 + hash01(K.boom + 9) * 0.7, pan: pan }); if (K.boom % 2) descSfx(['static', 'spray'], { vol: 0.1, rate: 1.6, pan: pan }); K.boom++; }
}
function shrShowLight(st, b, K) {
  const L = recShow(b.t - BRD_END.light);
  for (let i = 0; i < L.length; i += 2) { const q = L[i], a = Math.max(0, 1 - L[i + 1] / 1.5); Light.point(q[1], 214, 260, REC_FIRE[q[3]], 0.8 * a); Light.point(q[1] < 240 ? 150 : 330, 250, 220, REC_FIRE[q[3]], 0.6 * a); } Light.point(st.p.x * S, 226, 130, '#ffe8c8', 0.35 * K.warm);
}
// The strips came from the ceiling all night. Now they are confetti. Coloured light lies on the floor under the windows.
function shrConfetti(g, st, b, K) {
  const go = b.t - BRD_END.light, L = recShow(go);
  g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < L.length; i += 2) {
    const q = L[i], a = Math.max(0, 1 - L[i + 1] / 1.4) * 0.26, x0 = q[1] < 240 ? 48 : 310;
    g.fillStyle = REC_FIRE[q[3]];
    for (let k = 0; k < 4; k++) { const x = x0 + k * 32, s = (x + 14 - 240) * 0.09; g.globalAlpha = a; g.beginPath(); g.moveTo(x, 240); g.lineTo(x + 26, 240); g.lineTo(x + 28 + s, 256); g.lineTo(x - 2 + s, 256); g.closePath(); g.fill(); }
  }
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  const n = 170;
  for (let i = 0; i < n; i++) {
    const h = hash01(i + 4000), h2 = hash01(i + 4200), t0 = h * 3.2, a = go - t0;
    if (a < 0) continue;
    const v = 46 + 34 * h2, y0 = -8, floor = 251 + (i % 5), y = Math.min(floor, y0 + v * a), rest = y >= floor, u = rest ? (floor - y0) / v : a, x = Math.round(h2 * 500 - 10 + Math.sin(u * (1.6 + h) + i) * 13), f = rest ? 1 : Math.abs(Math.sin(u * (4 + h2 * 4) + i));
    const col = i % 3 ? REC_STRIP[i % 4] : REC_FIRE[i % 5], w = i % 4 === 0 ? 8 : 5;
    R(g, x, Math.round(y), Math.max(1, Math.round(w * (rest ? 1 : 0.3 + 0.7 * f))), rest || f > 0.6 ? 1 : 3, col);
  }
}

['gatehall', 'records'].forEach((n) => {                          // the board is part of the wall: it is painted with the hall, before the light falls
  const T = THEMES[n], was = T.back;
  T.back = function (g, cam, t) { if (was) was.call(T, g, cam, t); brdBack(g, -cam, shakeY(), t); };
});
Object.assign(BOSS_LOOKS.board, { draw: brdDraw, down: brdDraw, light: brdLight, glow: brdGlow, on: brdOn, update: brdUpdate, assets: [] });
