// ---------------------------------------------------------------------------
// The body of a level. Ground, platforms and set dressing are painted once into
// canvas strips of at most 2048 px; only what moves (hazards, vanishing blocks,
// lifts, vents) is drawn live. Everything here is in world pixels (units x S).
// ---------------------------------------------------------------------------
const TPX = TILE * S, STRIP_W = 2048, STRIP_PAD = TPX;       // the strips start one tile left of the level, so shake never shows an end
const GROUND_ROW = 8, GROUND_Y = GROUND_ROW * TPX;

function themePic(T, kind) {                              // 'tiles' -> 'tiles_street'
  const l = (T && T.assets) || [];
  for (let i = 0; i < l.length; i++) if (l[i].indexOf(kind + '_') === 0) return l[i];
  return '';
}

// ---- dithered shadows -----------------------------------------------------------
const SHADES = {};
function shade(key, w, h, col, fn) {                      // fn(u, v) says how dark, 0..1, at u, v = 0..1
  if (SHADES[key]) return SHADES[key];
  const c = makeCanvas(w, h), g = c.getContext('2d'), im = g.createImageData(w, h), d = im.data, q = hexRgb(col);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const f = clamp(fn((x + 0.5) / w, (y + 0.5) / h), 0, 1) * 6, b = Math.floor(f), up = (f - b) * 16 > LDITHER[(x & 3) + ((y & 3) << 2)] ? 1 : 0, i = (y * w + x) * 4;
    d[i] = q[0]; d[i + 1] = q[1]; d[i + 2] = q[2]; d[i + 3] = Math.round((b + up) / 6 * 255);
  }
  g.putImageData(im, 0, 0);
  SHADES[key] = c;
  return c;
}
// The soft patch under anything that stands on the ground; w in px, rounded to a handful of sizes.
function footShade(w) {
  const k = Math.max(12, Math.min(144, Math.round(w / 12) * 12));
  return shade('foot' + k, k, 7, '#05040c', (u, v) => 0.75 * Math.sqrt(Math.max(0, 1 - Math.pow(u * 2 - 1, 2))) * (1 - v));
}

// ---- where the set dressing goes ----------------------------------------------------
// Props stand behind him on free, flat ground: never over an edge, a hazard, a vent, a spring, a checkpoint or the
// exit, and not behind a pickup or the spot where an enemy waits. Lamps are placed first, in an even rhythm.
// The first screen shows him clearly: nothing there in the colours of any of the episode's three heroes.
const START_CLEAR = {
  street: ['car', 'wood', 'stop'], lab: ['drum', 'gas', 'cage', 'crt', 'trolley'], farm: ['tractor', 'hay', 'crow', 'corn'], plant: ['barrier', 'cart', 'bags', 'blink'],
  moon: ['flag', 'dish', 'slab', 'boulder', 'crate', 'sensor', 'camera'], closed: ['barrier', 'barrels', 'radsign', 'sandbags', 'mosaic'],
  servers: ['coil', 'bed', 'mop', 'rack', 'laptop'], compound: ['bucket', 'mast', 'hose', 'tarp', 'barrier', 'sign', 'mixer'],
};
function placeProps(lv, T, sheet, seed, notFirst) {
  const out = [], list = (T.props || []).filter((p) => partSize(sheet, p.part)[0]);
  if (!list.length) return out;
  const n = lv.w, flat = new Uint8Array(n), roof = new Uint8Array(n);        // flat: 1 = usable ground, roof: lowest thing hanging over it (row)
  for (let x = 0; x < n; x++) {
    flat[x] = lv.tiles[GROUND_ROW * n + x] === T_SOLID ? 1 : 0;
    for (let y = 0; y < GROUND_ROW; y++) {
      const t = lv.tiles[y * n + x];
      if (t === T_SOLID || t === T_HAZARD) flat[x] = 0;
      if (t !== T_EMPTY) roof[x] = y + 1;
    }
  }
  const spoil = (x, r) => { const c = Math.floor(x / TILE); for (let k = c - r; k <= c + r; k++) if (k >= 0 && k < n) flat[k] = 0; };
  lv.vents.forEach((v) => spoil(v.x, 1)); lv.springs.forEach((v) => spoil(v.x, 1)); lv.checkpoints.forEach((v) => spoil(v.x, 1));
  if (lv.exit) spoil(lv.exit.x, 2);
  spoil(lv.start.x, 0);
  const r = rng(seed), taken = [];
  const cost = (x, w, h) => {                             // how bad this spot is, 99 = impossible
    const a = Math.floor((x - w / 2 + 3) / TPX), b = Math.floor((x + w / 2 - 3) / TPX);
    if (a < 1 || b > n - 2) return 99;
    for (let k = a; k <= b; k++) if (!flat[k]) return 99;
    if (lv.tiles[GROUND_ROW * n + a - 1] !== T_SOLID || lv.tiles[GROUND_ROW * n + b + 1] !== T_SOLID) { if (w > 30) return 99; }
    for (let k = 0; k < taken.length; k++) if (x + w / 2 + 5 > taken[k][0] && x - w / 2 - 5 < taken[k][1]) return 99;
    let c = 0;
    for (let k = 0; k < lv.pickups.length; k++) { const q = lv.pickups[k]; if (Math.abs(q.x * S - x) < w / 2 + 12 && q.y * S > GROUND_Y - h - 14) c += w < 30 ? 1.5 : 5; }
    for (let k = 0; k < lv.spawns.length; k++) { const q = lv.spawns[k]; if (Math.abs(q.x * S - x) < w / 2 + 10 && q.y * S > GROUND_Y - h) c += 2.5; }
    for (let k = a; k <= b; k++) if (roof[k] && roof[k] * TPX > GROUND_Y - h) c += 1.2;
    return c;
  };
  const put = (p, first) => {
    const s = partSize(sheet, p.part), w = s[0], h = s[1];
    let at = first ? 4 + r() * p.every * 0.6 : r() * p.every;
    while (at < n - 2) {
      let best = 6, bx = -1;
      for (let k = 0; k < 9; k++) {
        const x = Math.round((at + ((k & 1) ? 1 : -1) * ((k + 1) >> 1) * 0.8 + 0.5) * TPX), c = cost(x, w, h) + k * 0.25;
        if (notFirst && x - w / 2 < 6.5 * TPX && notFirst.indexOf(p.part) >= 0) continue;
        if (c < best) { best = c; bx = x; }
      }
      if (bx > 0) {
        const flip = !p.light && !/sign|mosaic|flag|mail/.test(p.part) && r() < 0.5;
        out.push({ part: p.part, x: bx, w: w, h: h, flip: flip, light: p.light || null });
        taken.push([bx - w / 2, bx + w / 2]);
      }
      at += p.every * (0.78 + r() * 0.44);
    }
  };
  list.filter((p) => p.light).forEach((p, i) => put(p, i === 0));
  list.filter((p) => !p.light).forEach((p) => put(p, false));
  return out.sort((a, b) => a.x - b.x);
}

// ---- the bake -------------------------------------------------------------------------
// How platforms are held up: on posts from the ground, or on rods from the ceiling. Colours: dark, lit edge.
const HOLD = {
  street: ['post', '#241a2c', '#4a3a55'], farm: ['post', '#1a1512', '#40352b'], plant: ['post', '#24211a', '#565040'], closed: ['post', '#1b1a22', '#3c3c4a'],
  compound: ['post', '#1a1c26', '#424a5c'], moon: ['post', '#101116', '#3a3d48'], lab: ['rod', '#0d1a14', '#35543f'], servers: ['rod', '#0b141d', '#2c4a5e'],
};
// The light on the edge of a cliff: colour and strength. The Moon has hard sun and black rock, so there it has to be strong.
const CLIFF = { any: ['#8f93b8', 0.3], moon: ['#c3c9d8', 0.85], closed: ['#8fa3c8', 0.4], compound: ['#c2563c', 0.35], farm: ['#8a6f52', 0.35], plant: ['#b0a888', 0.35], street: ['#8fa0e0', 0.25] };
const ONE_WAY_ART = { lab: 1, servers: 1 };                                       // stripes and pipes that must not be mirrored
// How much darker each of the three rows of fill ends than it begins (measured in the tile sheets). Where a tall wall repeats
// a row, the repeat is darkened at its top by as much, or a line would show every 32 px.
const ROW_FALL = { street: [0.27, 0.49, 0.2], lab: [0, 0.47, 0.42], farm: [0.32, 0.52, 0.15], plant: [0.34, 0.4, 0.24], moon: [0.62, 0.37, 0.5], closed: [0.63, 0.35, 0.47], servers: [0.17, 0.25, 0.34], compound: [0.3, 0.24, 0.07] };
// Returns what the play scene draws from: strips, lamp lights, and lists of the live tiles.
function buildView(lv, name, seed) {
  const T = THEMES[name] || {}, tiles = themePic(T, 'tiles'), props = themePic(T, 'props'), im = Assets.img(tiles);
  const V = { T: T, name: name, tiles: im, w: lv.w * TPX, strips: [], lights: [], haz: [], van: [], props: [], arena: T.arena || null };
  const at = (tx, ty) => lv.tiles[ty * lv.w + clamp(tx, 0, lv.w - 1)];
  for (let ty = 0; ty < lv.h; ty++) for (let tx = 0; tx < lv.w; tx++) {
    const t = at(tx, ty);
    if (t === T_HAZARD) V.haz.push([tx, ty]); else if (t === T_VANISH) V.van.push([tx, ty]);
  }
  V.haz.sort((a, b) => a[0] - b[0]); V.van.sort((a, b) => a[0] - b[0]);
  if (!V.arena) V.props = placeProps(lv, T, props, seed || 1, START_CLEAR[name]);
  V.edges = V.arena ? [] : walkEdges(lv); V.low = lowDanger(lv); V.tilesName = tiles;          // for 14f_rim.js
  V.props.forEach((p, i) => { if (p.light) { const l = p.light; V.lights.push({ x: p.x + l.dx, y: GROUND_Y + l.dy, r: l.r, col: l.col, p: l.p === undefined ? 1 : l.p, f: l.flicker || 0, s: i * 7 + 3 }); } });
  // a mirrored copy of the ground texture: every 256 px one of the two, so the eye finds no pattern
  let flip = null;
  if (im) { flip = makeCanvas(256, 144); const g = flip.getContext('2d'); g.translate(256, 0); g.scale(-1, 1); g.drawImage(im, 0, 0, 256, 144, 0, 0, 256, 144); }
  const src = (tx) => (im && !ONE_WAY_ART[name] && hash2(tx >> 3, 41 + (seed || 0)) % 5 < 2 ? flip : im);
  const total = V.w + STRIP_PAD * 2;
  for (let o = 0; o < total; o += STRIP_W) {
    const w = Math.min(STRIP_W, total - o), c = makeCanvas(w, H), g = c.getContext('2d');
    g.imageSmoothingEnabled = false; g.translate(STRIP_PAD - o, 0);
    paintStrip(g, lv, V, at, src, props, Math.floor((o - STRIP_PAD) / TPX) - 5, Math.ceil((o + w - STRIP_PAD) / TPX) + 5);
    V.strips.push(c);
  }
  if (T.glowFx) {                                          // where the world hides the little lights behind it: one flag per 4 x 4 px
    const cw = Math.ceil(total / 4), ch = H / 4, small = makeCanvas(cw, ch), q = small.getContext('2d', { willReadFrequently: true });
    q.imageSmoothingEnabled = false;
    V.strips.forEach((c, i) => q.drawImage(c, (i * STRIP_W) / 4, 0, c.width / 4, ch));
    try {                                                  // a browser may refuse to read pixels: then the lights simply show in front too
      const px = q.getImageData(0, 0, cw, ch).data;
      V.mask = new Uint8Array(cw * ch); V.maskW = cw;
      for (let i = 0; i < V.mask.length; i++) V.mask[i] = px[i * 4 + 3] > 110 ? 1 : 0;
    } catch (e) { V.mask = null; }
  }
  return V;
}
// Is something of the world in front of this spot on the screen? For the lights of a dark theme (glowFx).
let COVER_V = null, COVER_X = 0, COVER_Y = 0;
function covered(x, y) {
  const V = COVER_V, cx = (x + COVER_X + STRIP_PAD) >> 2, cy = (y - COVER_Y) >> 2;
  return !!(V && V.mask && cx >= 0 && cx < V.maskW && cy >= 0 && cy < H / 4 && V.mask[cy * V.maskW + cx]);
}
function freeView(V) { if (V) { V.strips.forEach((c) => { c.width = c.height = 1; }); V.strips.length = 0; } }     // phones keep canvas memory otherwise

// The lit surface of the Moon, turned on its side for a cliff: k = 0 the left edge, 1 the right. It darkens as it turns away
// and then dissolves into the rock behind it; on a top tile it begins below the bright lip.
let FOLD = null;
function foldedRock(im, sx, k, d) {
  const c = FOLD || (FOLD = makeCanvas(27, 32)), q = c.getContext('2d'), side = (u) => (k ? 1 - u : u);
  q.globalCompositeOperation = 'source-over'; q.clearRect(0, 0, 27, 32); q.imageSmoothingEnabled = false;
  q.save(); q.translate(k ? 27 : 0, k ? 0 : 32); q.rotate(k ? Math.PI / 2 : -Math.PI / 2); q.drawImage(im, sx, 17, 32, 27, 0, 0, 32, 27); q.restore();
  q.drawImage(shade('fold' + k, 27, 32, '#05040c', (u) => 0.7 * Math.pow(side(u), 1.4)), 0, 0);
  q.globalCompositeOperation = 'destination-out';
  q.drawImage(shade('foldIn' + k, 27, 32, '#000000', (u) => clamp((side(u) - 0.4) / 0.55, 0, 1)), 0, 0);
  if (!d) q.drawImage(shade('foldTop', 27, 32, '#000000', (u, v) => clamp((0.62 - v) / 0.28, 0, 1)), 0, 0);
  return c;
}

function paintStrip(g, lv, V, at, src, props, a, b) {
  const im = V.tiles, solid = (x, y) => at(x, y) === T_SOLID, hold = HOLD[V.name];
  // posts and rods, behind everything
  if (hold && !V.arena) for (let ty = 1; ty < lv.h; ty++) for (let tx = a; tx < b; tx++) {
    if (at(tx, ty) !== T_ONEWAY || tx < 0 || tx >= lv.w) continue;
    const L = at(tx - 1, ty) !== T_ONEWAY, Rr = at(tx + 1, ty) !== T_ONEWAY;
    if (L) holdUp(g, lv, at, hold, tx, ty, tx * TPX + 7);
    if (Rr) holdUp(g, lv, at, hold, tx, ty, tx * TPX + TPX - 11);
  }
  V.props.forEach((p) => {
    if (p.x + p.w < a * TPX || p.x - p.w > b * TPX) return;
    drawPart(g, props, p.part, p.x, GROUND_Y + 2, { flip: p.flip });
  });
  // how far into the ground a tile lies: 0 = surface, then 1..3 = ever darker rows of the fill, by the distance to open air on any side
  const deep = (tx, ty) => {
    if (ty === 0 || !solid(tx, ty - 1)) return 0;
    for (let r = 1; r < 4; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) === r && ty + dy >= 0 && ty + dy < lv.h && !solid(tx + dx, ty + dy)) return Math.max(1, r - 1);
    }
    return 3;
  };
  const under = (tx, ty) => { let n = 0; while (ty - n - 1 >= 0 && solid(tx, ty - n - 1)) n++; return n; };
  if (!V.arena) for (let ty = 0; ty < lv.h; ty++) for (let tx = a; tx < b; tx++) {
    if (!solid(tx, ty)) continue;
    const x = tx * TPX, y = ty * TPX, d = deep(tx, ty);
    if (!im) { R(g, x, y, TPX, TPX, d ? '#1b1830' : '#2c2848'); if (!d) R(g, x, y, TPX, 3, '#6d6a92'); continue; }
    if (d) g.drawImage(src(tx), mod(x + (under(tx, ty) - 1) * 96, 256), 48 + (d - 1) * 32, 32, 32, x, y, 32, 32);       // each row of a wall starts elsewhere in the picture
    else g.drawImage(src(tx), mod(x, 256), 16, 32, 32, x, y, 32, 32);
  }
  if (!V.arena && im) for (let ty = 0; ty < lv.h; ty++) for (let tx = a; tx < b; tx++) {
    if (!solid(tx, ty)) continue;
    const x = tx * TPX, y = ty * TPX, d = deep(tx, ty), dl = solid(tx - 1, ty) ? deep(tx - 1, ty) - d : 0, dr = solid(tx + 1, ty) ? deep(tx + 1, ty) - d : 0;
    // the dark inside a hill spreads into the lighter tile beside it, so no straight edge shows
    if (dl > 0) g.drawImage(shade('inL' + dl, 32, 32, '#05040c', (u) => (0.46 + 0.2 * dl) * Math.pow(1 - u, 1.4)), x, y);
    if (dr > 0) g.drawImage(shade('inR' + dr, 32, 32, '#05040c', (u) => (0.46 + 0.2 * dr) * Math.pow(u, 1.4)), x, y);
    const dt = ty > 0 && solid(tx, ty - 1) ? deep(tx, ty - 1) - d : 0, db = ty < lv.h - 1 && solid(tx, ty + 1) ? deep(tx, ty + 1) - d : 0;
    const fall = d && dt === 0 && ty > 0 && solid(tx, ty - 1) && ROW_FALL[V.name] ? ROW_FALL[V.name][d - 1] : 0;
    if (fall) g.drawImage(shade('again' + fall, 32, 32, '#05040c', (u, v) => fall * Math.pow(1 - v, 1.1)), x, y);
    if (dt > 0) g.drawImage(shade('inT' + dt, 32, 32, '#05040c', (u, v) => (0.3 + 0.2 * dt) * Math.pow(1 - v, 1.4)), x, y);
    if (db > 1) g.drawImage(shade('inB' + db, 32, 32, '#05040c', (u, v) => (0.2 * db) * Math.pow(v, 1.4)), x, y);
    // cliffs: the artist's edge, and light that catches on it. On the Moon the lit surface itself is folded over the edge.
    const rim = CLIFF[V.name] || CLIFF.any;
    if (V.name === 'moon' && d < 2) for (let k = 0; k < 2; k++) if (!solid(tx + (k ? 1 : -1), ty)) g.drawImage(foldedRock(im, mod(tx * 64 + ty * 32 + k * 96, 224), k, d), k ? x + 5 : x, y);
    if (!solid(tx - 1, ty)) { g.drawImage(im, 128, 192, 16, 32, x, y, 16, 32); g.globalAlpha = rim[1]; g.drawImage(shade('rimL' + V.name, 12, 32, rim[0], (u) => Math.pow(1 - u, 2)), x, y); g.globalAlpha = 1; }
    if (!solid(tx + 1, ty)) { g.drawImage(im, 144, 192, 16, 32, x + 16, y, 16, 32); g.globalAlpha = rim[1]; g.drawImage(shade('rimR' + V.name, 12, 32, rim[0], (u) => Math.pow(u, 2)), x + 20, y); g.globalAlpha = 1; }
    if (d === 0 && ty > 0) g.drawImage(src(tx), mod(x, 256), 0, 32, 16, x, y - 16, 32, 16);
  }
  V.props.forEach((p) => {
    if (p.x + p.w < a * TPX || p.x - p.w > b * TPX) return;
    const s = footShade(p.w * 0.94);
    g.drawImage(s, Math.round(p.x - s.width / 2), GROUND_Y + 1);
  });
  // one-way platforms, each with the shadow it drops
  for (let ty = 0; ty < lv.h; ty++) for (let tx = Math.max(0, a); tx < Math.min(lv.w, b); tx++) {
    if (at(tx, ty) !== T_ONEWAY) continue;
    const x = tx * TPX, y = ty * TPX, L = tx > 0 && at(tx - 1, ty) === T_ONEWAY, Rr = tx < lv.w - 1 && at(tx + 1, ty) === T_ONEWAY;
    g.globalAlpha = 0.55; g.drawImage(shade('under', 32, 22, '#05040c', (u, v) => 0.7 * (1 - v)), x, y + 14); g.globalAlpha = 1;
    if (!im) { R(g, x, y, TPX, 8, '#4a4670'); R(g, x, y, TPX, 2, '#a9a4d6'); continue; }
    g.drawImage(im, L && Rr ? (hash2(tx, ty) & 1 ? 64 : 32) : (L ? 96 : (Rr ? 0 : 128)), 144, 32, 32, x, y - 8, 32, 32);
  }
  // a pit has no bottom
  if (!V.arena) for (let tx = Math.max(0, a); tx < Math.min(lv.w, b); tx++) {
    if (at(tx, lv.h - 1) !== T_EMPTY || solid(tx, lv.h - 2)) continue;
    g.drawImage(shade('pit', 32, 84, '#04030a', (u, v) => Math.pow(v, 0.8) * 1.25), tx * TPX, H - 84);
  }
}
function holdUp(g, lv, at, hold, tx, ty, x) {
  const y = ty * TPX;
  if (hold[0] === 'rod') {                                 // hangs from the ceiling
    let top = 0;
    for (let k = ty - 1; k >= 0; k--) if (at(tx, k) !== T_EMPTY) { top = (k + 1) * TPX; break; }
    R(g, x, top, 3, y - top, hold[1]); R(g, x, top, 1, y - top, hold[2]);
    for (let k = top + 14; k < y - 8; k += 46) { R(g, x - 1, k, 5, 4, hold[1]); R(g, x - 1, k, 5, 1, hold[2]); }
    return;
  }
  let bot = H;
  for (let k = ty + 1; k < lv.h; k++) if (at(tx, k) === T_SOLID) { bot = k * TPX + 3; break; }
  R(g, x, y + 4, 4, bot - y - 4, hold[1]); R(g, x, y + 4, 1, bot - y - 4, hold[2]);
  for (let k = y + 26; k < Math.min(bot, GROUND_Y) - 10; k += 40) { R(g, x - 1, k, 6, 3, hold[1]); R(g, x - 1, k, 6, 1, hold[2]); }
}

// ---- drawing it --------------------------------------------------------------------------
function drawStrips(g, V, cam) {
  const c = cam + STRIP_PAD;
  for (let i = Math.max(0, Math.floor(c / STRIP_W)); i < V.strips.length && i * STRIP_W < c + W; i++) {
    const s = V.strips[i], sx = Math.max(0, c - i * STRIP_W), w = Math.min(W, s.width - sx);
    if (w > 0) g.drawImage(s, sx, 0, w, H, i * STRIP_W + sx - c, 0, w, H);
  }
}
function drawLoop(g, l, cam, dy) {                         // one endless background layer
  const im = Assets.img(l.img);
  if (!im) return false;
  const w = im.width, ga = g.globalAlpha;
  if (l.a !== undefined) g.globalAlpha = ga * l.a;
  for (let x = -mod(Math.round(cam * l.f), w); x < W; x += w) g.drawImage(im, x, (l.y || 0) + (dy || 0));
  g.globalAlpha = ga;
  return true;
}

// Hazards breathe through four frames; vanishing blocks crack, drop and come back.
function drawLiveTiles(g, V, st, lv, cam, t) {
  const im = V.tiles, fr = Math.floor(t * 7);
  for (let i = 0; i < V.haz.length; i++) {
    const q = V.haz[i], x = q[0] * TPX - cam;
    if (x < -TPX || x > W) continue;
    if (im) g.drawImage(im, ((fr + q[0]) & 3) * 32, 176, 32, 48, x, q[1] * TPX - 16, 32, 48);
    else for (let k = 0; k < 4; k++) R(g, x + k * 8 + 2, q[1] * TPX + 14, 4, 18, k & 1 ? '#ff8b96' : RED);
  }
  for (let i = 0; i < V.van.length; i++) {
    const q = V.van[i], x = q[0] * TPX - cam, y = q[1] * TPX - 8;
    if (x < -TPX || x > W) continue;
    const v = st.van[q[1] * lv.w + q[0]];
    if (!v) { if (im) g.drawImage(im, 160, 144, 32, 32, x, y, 32, 32); else R(g, x, y + 8, TPX, 12, '#8a86b8'); continue; }
    if (v.ph === 1) {                                      // under his feet: cracked, shaking
      const sh = REDUCED ? 0 : ((((t * 38) | 0) + q[0]) & 1 ? 1 : -1);
      if (im) g.drawImage(im, 192, 144, 32, 32, x + sh, y + (v.t < 0.2 ? 1 : 0), 32, 32); else R(g, x + sh, y + 8, TPX, 12, '#ffb3b3');
      continue;
    }
    const gone = 2.6 - v.t;
    if (gone < 0.5 && im) { g.globalAlpha = 1 - gone * 2; g.drawImage(im, 192, 144, 32, 32, x, Math.round(y + 30 * gone + 620 * gone * gone), 32, 32); g.globalAlpha = 1; }
    if (v.t < 0.55 && im) {                                // on its way back
      g.globalAlpha = ((t * 16) | 0) & 1 ? 0.65 : 0.25; g.drawImage(im, 160, 144, 32, 32, x, y, 32, 32); g.globalAlpha = 1;
    } else { g.globalAlpha = 0.4; for (let k = 1; k < 32; k += 6) R(g, x + k, y + 9, 3, 1, '#c9c4ea'); g.globalAlpha = 1; }
  }
}
