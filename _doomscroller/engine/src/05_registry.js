// ---------------------------------------------------------------------------
// The episode registry: every pack by its day, best results kept on this
// device, the lost tapes he has not played yet, and star ratings.
// ---------------------------------------------------------------------------
const EPISODES = PACKS.slice().sort((a, b) => (a.iso === b.iso ? a.number - b.number : (a.iso < b.iso ? -1 : 1)));      // by day: a tape that turns up late hangs where it belongs
// Tonight's story: the latest one that is not a lost tape. A tape found later has a higher number and an older day.
function newestEp() {
  for (let i = EPISODES.length - 1; i >= 0; i--) if (!EPISODES[i].lost) return EPISODES[i];
  return EPISODES[EPISODES.length - 1];
}
let EPISODE = newestEp();
function useEpisode(ep) {
  EPISODE = ep;
  try {
    const lab = document.getElementById('ds-ep');
    if (lab) lab.textContent = 'EP ' + pad3(ep.number);
    renderNotes(ep);
  } catch (err) { /* page furniture is optional */ }
}
function epDay(ep) {
  const p = String(ep.iso || '2026-01-01').split('-').map(Number);
  return Math.round(Date.UTC(p[0], p[1] - 1, p[2]) / 86400000);
}
function hasFacts(ep) { return !!(ep && ep.facts && ep.facts.length); }

// Best result per episode, kept on this device only.
const BEST_KEY = 'doomscroller.best.v1';
function loadBest() { try { return JSON.parse(localStorage.getItem(BEST_KEY) || '{}') || {}; } catch (err) { return {}; } }
function saveBest(ep, run, rank) {
  try {
    const all = loadBest(), k = String(ep.number), old = all[k];
    const cur = { clues: run.clues, total: run.cluesTotal, time: Math.round(run.time), rank: rank, score: run.score || 0 };
    const hi = Math.max(cur.score, (old && old.score) || 0);
    if (!old || cur.clues > old.clues || (cur.clues === old.clues && cur.time < old.time)) all[k] = cur;
    all[k].score = hi;
    localStorage.setItem(BEST_KEY, JSON.stringify(all));
  } catch (err) { /* private mode: nothing kept */ }
}

// Lost tapes. The title and the wall point at the ones this device has not played: played means that his own version of
// it has begun (the first level card), or that anything of it is on file here.
const TAPES_KEY = 'doomscroller.tapes.v1';
function savedAt(key, num) { try { return (JSON.parse(localStorage.getItem(key) || '{}') || {})[String(num)]; } catch (err) { return undefined; } }
function tapePlayed(ep) { return !!(savedAt(TAPES_KEY, ep.number) || savedAt(BEST_KEY, ep.number) || savedAt(RATED_KEY, ep.number)); }
function markTape(ep) {
  if (!ep.lost || savedAt(TAPES_KEY, ep.number)) return;
  try {
    const all = JSON.parse(localStorage.getItem(TAPES_KEY) || '{}') || {};
    all[String(ep.number)] = 1;
    localStorage.setItem(TAPES_KEY, JSON.stringify(all));
  } catch (err) { /* private mode: it stays lost */ }
}
function lostTapes() { return EPISODES.filter((ep) => ep.lost && !tapePlayed(ep)); }

// Ratings. Everyone's stars are pooled by a tiny service that keeps only a sum and a
// count per episode; this device remembers its own rating so it rates each episode once.
// If the service can't be reached the board shows your own stars instead.
const RATINGS_URL = 'https://api.nomadjackalope.io/doomscroller';
const RATED_KEY = 'doomscroller.rated.v1';
let RATINGS = {}, RATINGS_LIVE = false;
function myRatings() { try { return JSON.parse(localStorage.getItem(RATED_KEY) || '{}') || {}; } catch (err) { return {}; } }
function myRating(num) { return myRatings()[String(num)] | 0; }
function ratingFor(num) {
  const r = RATINGS_LIVE ? RATINGS[String(num)] : null, mine = myRating(num);
  if (r && r.n > 0) return { avg: r.sum / r.n, n: r.n, mine: mine };
  return mine ? { avg: mine, n: 0, mine: mine } : null;
}
function fetchRatings() {
  if (!RATINGS_URL || typeof fetch !== 'function') return;
  try {
    fetch(RATINGS_URL + '/ratings', { mode: 'cors', credentials: 'omit' })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => { if (j && typeof j === 'object') { RATINGS = j; RATINGS_LIVE = true; refreshEpisodeList(); } })
      .catch(() => {});
  } catch (err) { /* offline, or a sandbox that blocks requests */ }
}
function submitRating(num, stars) {
  stars = Math.max(1, Math.min(5, stars | 0));
  const k = String(num), mine = myRatings();
  if (mine[k]) return;                                   // one rating per episode per device
  mine[k] = stars;
  try { localStorage.setItem(RATED_KEY, JSON.stringify(mine)); } catch (err) { /* private mode */ }
  if (RATINGS_LIVE) { const r = RATINGS[k] || { sum: 0, n: 0 }; RATINGS[k] = { sum: r.sum + stars, n: r.n + 1 }; }
  refreshEpisodeList();
  if (window.njStat) njStat('doomscroller/ep' + pad3(num) + '/rated-' + stars, 'Doomscroller #' + pad3(num) + ': rated ' + stars + ' of 5');
  if (!RATINGS_URL || typeof fetch !== 'function') return;
  try {
    fetch(RATINGS_URL + '/rate', { method: 'POST', mode: 'cors', credentials: 'omit',
      headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ep: num, stars: stars }) })
      .then((x) => (x.ok ? x.json() : null))
      .then((j) => { if (j && j.n) { RATINGS[k] = { sum: j.sum, n: j.n }; RATINGS_LIVE = true; refreshEpisodeList(); } })
      .catch(() => {});
  } catch (err) { /* offline */ }
}
