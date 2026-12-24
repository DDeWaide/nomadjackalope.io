// ---------------------------------------------------------------------------
// Facts. Each level hides a few real, sourced facts about the story. Finding
// one stops the fever for a moment: colour drains, the music goes under water,
// and a plain sheet of paper says what is true. It is pinned to the run, and
// the notes under the screen list it with its source.
// ---------------------------------------------------------------------------
// A run's facts count only for the story it was played in: on the wall another one may already be in view.
function runFacts() { return (G.run && (G.run.ep === undefined || G.run.ep === EPISODE.number) && G.run.found) || {}; }
function factFound(idx) { return !!runFacts()[idx]; }
function foundCount() { return Object.keys(runFacts()).length; }

const FACT_W = 404;
let factStamp = null;
function FactCard(idx) {
  const f = EPISODE.facts[idx];
  this.idx = idx; this.t = 0; this.hit = false;
  this.lines = wrapTxt(f.text, 'body', FACT_W - 48);
  this.n = foundCount(); this.total = EPISODE.facts.length;
  this.src = wrapTxt(f.src.map((k) => (EPISODE.sources[k] || { name: '' }).name).filter(Boolean).join(', '), 'ui', FACT_W - 48 - 150);
  this.h = 48 + this.lines.length * 20 + 16 + (this.src.length > 1 ? 28 + this.src.length * 13 : 40);
  this.long = Math.max(6, f.text.length * 0.065 + 2.5);
  if (!factStamp) factStamp = uiStampArt('ON RECORD', '#2b54a8', 'body', -0.06);
  this.was = Post.want;
  Post.set({ bloom: 0.08, vignette: 0.25, grain: 0.008, scan: 0.05 });
  if (Sound.lowpass) Sound.lowpass(true);
  sfx('fact');
}
FactCard.prototype.close = function () {
  Post.want = this.was;
  if (Sound.lowpass) Sound.lowpass(false);
  uiSfx('paper', { vol: 0.6 });
  return false;
};
FactCard.prototype.update = function (dt) {             // false once it has been read (or after a while)
  this.t += dt;
  if (!this.hit && this.t > 0.42) { this.hit = true; sfx('stamp', { vol: 0.8 }); kick(2, 0.12); }
  if (this.t > 0.5 && (G.press.a || G.press.b || G.press.start || G.tap)) return this.close();
  return this.t < this.long ? true : this.close();
};
FactCard.prototype.draw = function (g) {
  const k = uiOut(this.t / 0.2), w = FACT_W, h = this.h, x = Math.round((W - w) / 2) + shakeX(), y = Math.round(lerp(H + 8, (H - h) / 2 - 8, k)) + shakeY(), box = [x + 16, y + 8, w - 32, h - 12], ink = '#14161f', soft = '#5d6272';
  g.globalCompositeOperation = 'saturation'; g.globalAlpha = 0.85 * k; R(g, 0, 0, W, H, '#808080'); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;       // the fever loses its colour
  dim(g, 0.62 * k, '#070a14');
  g.globalAlpha = 0.5; R(g, x + 6, y + 8, w, h, '#000000'); g.globalAlpha = 1;
  R(g, x, y, w, h, '#ece8da'); R(g, x, y, w, 1, '#ffffff'); R(g, x + w - 1, y, 1, h, '#cfcaba'); R(g, x, y + h - 1, w, 1, '#b9b3a0');
  uiTxt(g, box, 'FACT', x + 24, y + 13, 'body', ink, { sp: 1 });
  const s = this.n + ' OF ' + this.total;
  uiTxt(g, box, s, x + w - 24, y + 17, 'ui', soft, { align: 'r' });
  for (let i = 0; i < this.total; i++) { const px = x + w - 30 - txtW(s, 'ui') - (this.total - i) * 9; R(g, px, y + 19, 6, 6, i < this.n ? '#2b54a8' : '#d9d5c6'); }
  R(g, x + 24, y + 35, w - 48, 2, ink); R(g, x + 24, y + 39, w - 48, 1, ink);
  uiPara(g, [x + 20, y + 42, w - 40, this.lines.length * 20 + 8], this.lines, x + 24, y + 49, 'body', ink, { lh: 20 });
  const fy = y + 48 + this.lines.length * 20 + 12;
  R(g, x + 24, fy, w - 48, 1, '#c9c4b4');
  uiTxt(g, box, 'SOURCE', x + 24, fy + 9, 'ui', soft, { sp: 1 });
  uiPara(g, [x + 20, fy + 6, w - 40 - 140, h - (fy - y) - 8], this.src, x + 24, fy + 23, 'ui', '#2b54a8', { lh: 13 });
  if (this.t > 0.42) uiStampHit(g, factStamp, x + w - 82, y + h - 24, this.t - 0.42);
  if (this.t > 0.5) { g.globalAlpha = clamp((this.t - 0.5) / 0.2, 0, 1); prompts(g, [['A', 'KEEP IT']], W / 2, Math.min(H - 20, y + h + 12), 'c'); g.globalAlpha = 1; }
};

// Pins a fact to the run and returns the card to show (null if it was already found).
function uncoverFact(idx) {
  if (idx === undefined || idx === null || !G.run || !hasFacts(EPISODE) || !EPISODE.facts[idx]) return null;
  if (!G.run.found) G.run.found = {};
  if (G.run.found[idx]) return null;
  G.run.found[idx] = true; G.run.ep = EPISODE.number;
  try { markNoteFact(idx); } catch (err) { /* notes are optional */ }
  return new FactCard(idx);
}
