// ---------------------------------------------------------------------------
// 5x7 bitmap font. Each glyph is 7 rows of 5 bits (16 = leftmost pixel).
// ---------------------------------------------------------------------------
const FONT = {
  ' ': [0, 0, 0, 0, 0, 0, 0],
  A: [14, 17, 17, 31, 17, 17, 17], B: [30, 17, 17, 30, 17, 17, 30],
  C: [14, 17, 16, 16, 16, 17, 14], D: [30, 17, 17, 17, 17, 17, 30],
  E: [31, 16, 16, 30, 16, 16, 31], F: [31, 16, 16, 30, 16, 16, 16],
  G: [14, 17, 16, 23, 17, 17, 15], H: [17, 17, 17, 31, 17, 17, 17],
  I: [14, 4, 4, 4, 4, 4, 14], J: [7, 2, 2, 2, 2, 18, 12],
  K: [17, 18, 20, 24, 20, 18, 17], L: [16, 16, 16, 16, 16, 16, 31],
  M: [17, 27, 21, 21, 17, 17, 17], N: [17, 25, 21, 19, 17, 17, 17],
  O: [14, 17, 17, 17, 17, 17, 14], P: [30, 17, 17, 30, 16, 16, 16],
  Q: [14, 17, 17, 17, 21, 18, 13], R: [30, 17, 17, 30, 20, 18, 17],
  S: [15, 16, 16, 14, 1, 1, 30], T: [31, 4, 4, 4, 4, 4, 4],
  U: [17, 17, 17, 17, 17, 17, 14], V: [17, 17, 17, 17, 17, 10, 4],
  W: [17, 17, 17, 21, 21, 27, 17], X: [17, 17, 10, 4, 10, 17, 17],
  Y: [17, 17, 10, 4, 4, 4, 4], Z: [31, 1, 2, 4, 8, 16, 31],
  0: [14, 17, 19, 21, 25, 17, 14], 1: [4, 12, 4, 4, 4, 4, 14],
  2: [14, 17, 1, 2, 4, 8, 31], 3: [14, 17, 1, 6, 1, 17, 14],
  4: [2, 6, 10, 18, 31, 2, 2], 5: [31, 16, 30, 1, 1, 17, 14],
  6: [6, 8, 16, 30, 17, 17, 14], 7: [31, 1, 2, 4, 8, 8, 8],
  8: [14, 17, 17, 14, 17, 17, 14], 9: [14, 17, 17, 15, 1, 2, 12],
  '.': [0, 0, 0, 0, 0, 12, 12], ',': [0, 0, 0, 0, 12, 4, 8],
  '!': [4, 4, 4, 4, 4, 0, 4], '?': [14, 17, 1, 2, 4, 0, 4],
  ':': [0, 12, 12, 0, 12, 12, 0], ';': [0, 12, 12, 0, 12, 4, 8],
  "'": [12, 4, 8, 0, 0, 0, 0], '"': [10, 10, 10, 0, 0, 0, 0],
  '-': [0, 0, 0, 31, 0, 0, 0], '+': [0, 4, 4, 31, 4, 4, 0],
  '/': [0, 1, 2, 4, 8, 16, 0], '(': [2, 4, 8, 8, 8, 4, 2],
  ')': [8, 4, 2, 2, 2, 4, 8], '[': [14, 8, 8, 8, 8, 8, 14],
  ']': [14, 2, 2, 2, 2, 2, 14], '#': [10, 10, 31, 10, 31, 10, 10],
  '%': [24, 25, 2, 4, 8, 19, 3], '&': [12, 18, 20, 8, 21, 18, 13],
  '*': [0, 4, 21, 14, 21, 4, 0], '=': [0, 0, 31, 0, 31, 0, 0],
  '<': [2, 4, 8, 16, 8, 4, 2], '>': [8, 4, 2, 1, 2, 4, 8],
  '_': [0, 0, 0, 0, 0, 0, 31], '@': [14, 17, 1, 13, 21, 21, 14],
  '$': [4, 15, 20, 14, 5, 30, 4],
};
const FONT_KEYS = Object.keys(FONT);
const FONT_INDEX = {};
FONT_KEYS.forEach((k, i) => { FONT_INDEX[k] = i; });
const FONT_W = 6, FONT_H = 8;           // cell size (5x7 glyph + 1px gap)

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, w | 0); c.height = Math.max(1, h | 0);
  return c;
}

const fontAtlases = {};
function fontAtlas(color) {
  let a = fontAtlases[color];
  if (a) return a;
  a = makeCanvas(FONT_KEYS.length * FONT_W, FONT_H);
  const g = a.getContext('2d');
  g.fillStyle = color;
  FONT_KEYS.forEach((k, i) => {
    const rows = FONT[k];
    for (let y = 0; y < 7; y++) {
      for (let x = 0; x < 5; x++) {
        if (rows[y] & (16 >> x)) g.fillRect(i * FONT_W + x, y, 1, 1);
      }
    }
  });
  fontAtlases[color] = a;
  return a;
}

function textWidth(str, scale) {
  const s = scale || 1;
  return str.length ? (str.length * FONT_W - 1) * s : 0;
}

// opts: {scale, align: 'left'|'center'|'right', shadow: color}
function drawText(ctx, str, x, y, color, opts) {
  const o = opts || {};
  const s = o.scale || 1;
  str = String(str).toUpperCase();
  let px = Math.round(x);
  const py = Math.round(y);
  if (o.align === 'center') px -= Math.round(textWidth(str, s) / 2);
  else if (o.align === 'right') px -= textWidth(str, s);
  if (o.shadow) {
    const sh = fontAtlas(o.shadow);
    for (let i = 0; i < str.length; i++) {
      const gi = FONT_INDEX[str[i]];
      if (gi === undefined || str[i] === ' ') continue;
      ctx.drawImage(sh, gi * FONT_W, 0, 5, 7, px + i * FONT_W * s + s, py + s, 5 * s, 7 * s);
    }
  }
  const at = fontAtlas(color);
  for (let i = 0; i < str.length; i++) {
    const gi = FONT_INDEX[str[i]];
    if (gi === undefined || str[i] === ' ') continue;
    ctx.drawImage(at, gi * FONT_W, 0, 5, 7, px + i * FONT_W * s, py, 5 * s, 7 * s);
  }
}

function wrapText(str, maxChars) {
  const out = [];
  String(str).split('\n').forEach((para) => {
    const words = para.split(' ');
    let line = '';
    words.forEach((w) => {
      if (!line.length) line = w;
      else if ((line + ' ' + w).length <= maxChars) line += ' ' + w;
      else { out.push(line); line = w; }
    });
    out.push(line);
  });
  return out;
}

function drawTextBlock(ctx, lines, x, y, color, opts) {
  const o = opts || {};
  const lh = (o.lineHeight || 9) * (o.scale || 1);
  lines.forEach((ln, i) => drawText(ctx, ln, x, y + i * lh, color, o));
  return lines.length * lh;
}

