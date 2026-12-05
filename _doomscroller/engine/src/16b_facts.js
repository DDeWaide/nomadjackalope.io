// ---------------------------------------------------------------------------
// Facts. Each level hides a few real, sourced facts about the story. Finding
// one stops the action for a beat so it can be read, and pins it to the run.
// The notes under the screen list every fact with its source.
// ---------------------------------------------------------------------------
function factFound(idx) { return !!(G.run && G.run.found && G.run.found[idx]); }
function foundCount() { return G.run && G.run.found ? Object.keys(G.run.found).length : 0; }

function FactCard(idx) {
  this.idx = idx; this.t = 0;
  this.lines = wrapText(EPISODE.facts[idx].text, 34);
  this.n = foundCount(); this.total = EPISODE.facts.length;
  this.src = EPISODE.facts[idx].src.map((k) => EPISODE.sources[k].name).join(', ');
}
FactCard.prototype.update = function (dt) {             // false once it has been read (or after a while)
  this.t += dt;
  if (this.t > 0.7 && (G.press.a || G.press.start || G.tap)) return false;
  return this.t < 8;
};
FactCard.prototype.draw = function (ctx) {
  dim(ctx, 0.55);
  const h = 34 + this.lines.length * 9, y = Math.max(4, Math.round((VH - h) / 2) - 8);
  box(ctx, 12, y, 216, h, '#f4f1e8', '#7ed957');
  R(ctx, 13, y + 1, 214, 11, '#101426');
  drawText(ctx, 'FACT UNCOVERED', 18, y + 3, '#7ed957');
  drawText(ctx, this.n + '/' + this.total, 222, y + 3, '#ffffff', { align: 'right' });
  drawTextBlock(ctx, this.lines, 18, y + 17, '#101426');
  drawText(ctx, 'SOURCE: ' + this.src, 18, y + h - 11, '#6b6450');
  if (this.t > 0.7 && ((this.t * 2) | 0) % 2 === 0) drawText(ctx, 'A', 220, y + h - 11, '#2f6bff');
};

// Pins a fact to the run and returns the card to show (null if it was already found).
function uncoverFact(idx) {
  if (idx === undefined || idx === null || !G.run || !hasFacts(EPISODE) || !EPISODE.facts[idx]) return null;
  if (!G.run.found) G.run.found = {};
  if (G.run.found[idx]) return null;
  G.run.found[idx] = true;
  sfx('checkpoint');
  try { markNoteFact(idx); } catch (err) { /* notes are optional */ }
  return new FactCard(idx);
}

// Five-point pixel stars for the board and the results card. fill: 0 empty, 1 half, 2 full.
const STAR_PX = ['..#..', '.###.', '#####', '.###.', '.#.#.'];
function drawStar(ctx, x, y, fill, on, off, scale) {
  const s = scale || 1;
  for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) {
    if (STAR_PX[r][c] !== '#') continue;
    const lit = fill === 2 || (fill === 1 && c <= 2);
    R(ctx, x + c * s, y + r * s, s, s, lit ? on : off);
  }
}
function drawStars(ctx, x, y, avg, off) {             // 0-5, rounded to the nearest half star
  const h = Math.round(avg * 2);
  for (let k = 0; k < 5; k++) drawStar(ctx, x + k * 6, y, h >= (k + 1) * 2 ? 2 : (h === k * 2 + 1 ? 1 : 0), '#f2c230', off || '#b9b09a');
}
