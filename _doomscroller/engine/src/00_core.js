// ---------------------------------------------------------------------------
// Constants, tiny helpers and the picture loader. Screen pixels are W x H; the
// simulation keeps its own world units (VW x VH, 16-unit tiles), S px each.
// ---------------------------------------------------------------------------
const S = 2, W = 480, H = 320;
const VW = 240, VH = 160, TILE = 16;

const PACKS = [];                         // every episode pack pushes itself here
const THEMES = {};                        // every 04_theme_*.js registers its place here
const LEVEL_MODES = {};                   // mode name -> function (levelIndex) returning [sceneName, scene]

const REDUCED = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

// The shared palette. Places bring their own colours; these are the ones that mean something.
const INK = '#14121f', PAPER = '#f3ead2', RED = '#ff3b4e', GREEN = '#8dff9e', AMBER = '#ffb347', CYAN = '#5fe3ff',
  PINK = '#ff4fa0', GOLD = '#ffd35a', GREY = '#8f93ad', DIM = '#5a5f7d', WHITE = '#fffaf0';

function rng(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function hash2(x, y) {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = (h ^ (h >>> 13)) * 1274126177;
  return ((h ^ (h >>> 16)) >>> 0);
}
function hash01(n) { return hash2(n | 0, 77) / 4294967296; }        // a stable random number for index n
function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
function lerp(a, b, k) { return a + (b - a) * k; }
function ease(k) { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }
function mod(a, n) { return ((a % n) + n) % n; }
function pad3(n) { return ('00' + n).slice(-3); }
function fmtTime(sec) {
  const s = Math.floor(sec), m = Math.floor(s / 60), r = s % 60;
  return m + ':' + (r < 10 ? '0' : '') + r;
}

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, w | 0); c.height = Math.max(1, h | 0);
  return c;
}
function R(g, x, y, w, h, col) { g.fillStyle = col; g.fillRect(x, y, w, h); }
function box(g, x, y, w, h, fill, border) {
  if (border) { R(g, x, y, w, h, border); R(g, x + 1, y + 1, w - 2, h - 2, fill); }
  else R(g, x, y, w, h, fill);
}
function dim(g, a, col) { g.globalAlpha = a; R(g, 0, 0, W, H, col || '#000000'); g.globalAlpha = 1; }
function line(g, x0, y0, x1, y1, col) {           // crisp 1px line
  x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let err = dx + dy, n = 0;
  g.fillStyle = col;
  while (n++ < 1200) {
    g.fillRect(x0, y0, 1, 1);
    if (x0 === x1 && y0 === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) { err += dy; x0 += sx; }
    if (e2 <= dx) { err += dx; y0 += sy; }
  }
}
// Red string: hangs between two pins, two pixels thick with a lit upper edge.
function rope(g, x0, y0, x1, y1, sag, col, thick) {
  const n = Math.max(8, Math.round(Math.hypot(x1 - x0, y1 - y0) / 6)), c = col || RED, th = thick || 2;
  let px = x0, py = y0;
  for (let i = 1; i <= n; i++) {
    const k = i / n, x = lerp(x0, x1, k), y = lerp(y0, y1, k) + Math.sin(k * Math.PI) * (sag || 0);
    if (th > 1) line(g, px, py + 1, x, y + 1, '#7d1424');
    line(g, px, py, x, y, c);
    px = x; py = y;
  }
}

// ---- pictures and sounds -----------------------------------------------------
// MANIFEST comes from the build: { files: {'mus_wall.mp3': 'a/mus_wall.1a2b3c4d.mp3'}, art: {name: {u, w, h, m}} }.
function assetUrl(file) { return (MANIFEST.files && MANIFEST.files[file]) || ''; }
const Assets = {
  got: {}, asked: {}, bad: {}, tint: {},
  need(names) {
    (names || []).forEach((n) => {
      if (!n || Assets.asked[n]) return;
      Assets.asked[n] = true;
      const a = MANIFEST.art[n];
      if (!a) { Assets.bad[n] = 'not in this build'; return; }
      const im = new Image();
      im.onload = () => { Assets.got[n] = im; };
      im.onerror = () => { Assets.bad[n] = 'could not load'; if ((a.tries = (a.tries || 0) + 1) < 3) { Assets.asked[n] = false; delete Assets.bad[n]; setTimeout(() => Assets.need([n]), 700 * a.tries); } };
      im.src = a.u;
    });
  },
  ready(names) { return (names || []).every((n) => !n || Assets.got[n] || Assets.bad[n]); },
  progress(names) { const l = (names || []).filter(Boolean); return l.length ? l.filter((n) => Assets.got[n] || Assets.bad[n]).length / l.length : 1; },
  img(n) { if (!Assets.asked[n]) Assets.need([n]); return Assets.got[n] || null; },
  meta(n) { const a = MANIFEST.art[n]; return (a && a.m) || null; },
  size(n) { const a = MANIFEST.art[n]; return a ? [a.w, a.h] : [0, 0]; },
  rect(n, key) { const m = Assets.meta(n); return (m && m.rects && m.rects[key]) || null; },          // a named area of a scene picture
  // a one-colour copy of a sheet: hit flashes, silhouettes, after-images
  flat(n, col) {
    const k = n + col;
    if (Assets.tint[k]) return Assets.tint[k];
    const im = Assets.img(n);
    if (!im) return null;
    const c = makeCanvas(im.width, im.height), g = c.getContext('2d');
    g.drawImage(im, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, c.width, c.height);
    Assets.tint[k] = c;
    return c;
  },
};
// Pictures a theme needs, and everything an episode needs before its first level.
function themeAssets(name) { const t = THEMES[name]; return t ? (t.assets || []).slice() : []; }
// Things a module wants to show to the test bots: HOOKS.name = fn.
const HOOKS = {};
