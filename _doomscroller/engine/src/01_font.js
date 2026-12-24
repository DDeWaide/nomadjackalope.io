// ---------------------------------------------------------------------------
// Text. Proportional one-bit fonts drawn from 01_fontdata.js. y is always the
// top of the capitals. Styles: ui, body, head, big, mono, hand (his marker),
// scrawl (his marker, larger).
// ---------------------------------------------------------------------------
const FONT_BASE = {}, FONT_TINT = {};
function fontBase(name) {
  if (FONT_BASE[name]) return FONT_BASE[name];
  const f = FONT_DATA[name], bin = atob(f.b), stride = f.w >> 3;
  const c = makeCanvas(f.w, f.h), g = c.getContext('2d'), im = g.createImageData(f.w, f.h), d = im.data;
  for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) {
    if (bin.charCodeAt(y * stride + (x >> 3)) & (128 >> (x & 7))) { const i = (y * f.w + x) * 4; d[i] = d[i + 1] = d[i + 2] = d[i + 3] = 255; }
  }
  g.putImageData(im, 0, 0);
  FONT_BASE[name] = c;
  return c;
}
function fontIn(name, col) {
  const k = name + col;
  if (FONT_TINT[k]) return FONT_TINT[k];
  const b = fontBase(name), c = makeCanvas(b.width, b.height), g = c.getContext('2d');
  g.drawImage(b, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, c.width, c.height);
  FONT_TINT[k] = c;
  return c;
}
const TXT_FIX = { '\u2018': "'", '\u2019': "'", '\u201c': '"', '\u201d': '"', '\u2013': '-', '\u2014': '-', '\u00a0': ' ' };
function glyphOf(f, ch) { return f.g[ch] || f.g[TXT_FIX[ch]] || f.g['?']; }
function fontCap(font) { return FONT_DATA[font].cap; }
function fontLh(font) { return FONT_DATA[font].lh; }
function txtW(str, font, sp, scale) {
  const f = FONT_DATA[font || 'body'];
  let w = 0;
  str = String(str);
  for (let i = 0; i < str.length; i++) w += glyphOf(f, str[i])[5] + (sp || 0);
  return Math.max(0, w - (sp || 0)) * (scale || 1);
}
function blitText(g, atlas, f, str, x, y, sp, sc, n) {
  let px = x;
  const m = n === undefined ? str.length : Math.min(str.length, n);
  for (let i = 0; i < m; i++) {
    const q = glyphOf(f, str[i]);
    if (q[1]) g.drawImage(atlas, q[0], 0, q[1], q[2], px + q[3] * sc, y + q[4] * sc, q[1] * sc, q[2] * sc);
    px += (q[5] + sp) * sc;
  }
}
function txt(g, str, x, y, font, col, o) {
  const f = FONT_DATA[font], sp = (o && o.sp) || 0, sc = (o && o.scale) || 1, w = txtW(str, font, sp, sc);
  str = String(str);
  let px = Math.round(x);
  const py = Math.round(y), n = o ? o.n : undefined;
  if (o && o.align === 'c') px = Math.round(x - w / 2); else if (o && o.align === 'r') px = Math.round(x - w);
  const ga = g.globalAlpha;
  if (o && o.a !== undefined) g.globalAlpha = ga * o.a;
  if (o && o.outline) {
    const at = fontIn(font, o.outline);
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (dx || dy) blitText(g, at, f, str, px + dx * sc, py + dy * sc, sp, sc, n);
  }
  if (o && o.shadow) blitText(g, fontIn(font, o.shadow), f, str, px + sc, py + 2 * sc, sp, sc, n);
  blitText(g, fontIn(font, col), f, str, px, py, sp, sc, n);
  g.globalAlpha = ga;
  return w;
}
function wrapTxt(str, font, maxW, sp) {
  const out = [];
  String(str).split('\n').forEach((par) => {
    let ln = '';
    par.split(' ').forEach((w) => {
      const t = ln ? ln + ' ' + w : w;
      if (!ln || txtW(t, font, sp) <= maxW) ln = t; else { out.push(ln); ln = w; }
    });
    out.push(ln);
  });
  return out;
}
// Wrapped text; o.n reveals only the first n letters (typewriter). Returns the height used.
function para(g, str, x, y, maxW, font, col, o) {
  const lines = Array.isArray(str) ? str : wrapTxt(str, font, maxW, o && o.sp), lh = (o && o.lh) || fontLh(font);
  let left = o && o.n !== undefined ? o.n : 1e9;
  const q = Object.assign({}, o);
  for (let i = 0; i < lines.length && left > 0; i++) {
    q.n = left;
    txt(g, lines[i], x, y + i * lh, font, col, q);
    left -= lines[i].length;
  }
  return lines.length * lh;
}
