// Bots for the platform levels and the boss rooms, and the checks on an episode's
// text. The other modes bring theirs in bots_modes_a.js (feed, stamp, signal) and
// bots_modes_b.js (descent). They read window.__ds and either run a pure
// simulation (also in Node, see ds_sim.js) or play the scene on screen through the
// same input fields a player's keys set.

// A fast copy of the state: plain data only. Also used by test_same.js, which proves that a copy plays on like the original.
window.__copyState = function (s) {
  const plain = (o) => { const c = {}; for (const k in o) { const v = o[k]; c[k] = v && typeof v === 'object' ? (Array.isArray(v) ? v.map((q) => (q && typeof q === 'object' ? plain(q) : q)) : plain(v)) : v; } return c; };
  const c = Object.assign({}, s);
  c.sim = true; c.ev = []; c.p = Object.assign({}, s.p);
  c.ents = s.ents.map((e) => Object.assign({}, e)); c.shots = s.shots.map((e) => Object.assign({}, e));
  c.taken = s.taken.slice(); c.spr = s.spr.slice(); c.van = plain(s.van); c.boxes = plain(s.boxes);
  if (s.boss) c.boss = plain(s.boss);
  c.x = {}; for (const k in s.x) { const v = s.x[k]; c.x[k] = v && v.slice ? v.slice() : (v && typeof v === 'object' ? plain(v) : v); }      // what the level's rules keep
  return c;
};

// ---- platform and boss: a planner that tries every short series of keys on copies of the world ----
// args: { stage, hero, live, offset: steps it stands still first, mode: 'clean', 'noB' (never throws) or 'onlyright' (never stops or turns) }
window.__botPlatform = function (args) {
  const d = window.__ds, E = d.EPISODE, boss = d.isBossLevel(args.stage);
  const def = boss ? { theme: E.boss.theme, chunks: ['arena'], slots: {}, thoughts: [], rules: E.boss.rules, toss: E.boss.toss } : E.stages[args.stage];
  const bossDef = boss ? E.boss : null, hero = E.heroes[args.hero], NO = { l: false, r: false, j: false, t: false };
  const lv = args.live ? d.G.scene.lv : d.buildLevel(def);
  let st = args.live ? d.G.scene.st : d.newState(lv, hero, bossDef);
  if (!args.live) { st.sim = true; for (let f = 0; f < (args.offset || 0); f++) d.stepWorld(lv, st, NO, bossDef); }
  const A = (boss
    ? [{}, { t: 1 }, { j: 1 }, { j: 1, t: 1 }, { l: 1 }, { r: 1 }, { l: 1, j: 1 }, { r: 1, j: 1 }, { r: 1, t: 1 }, { r: 1, j: 1, t: 1 }]
    : [{ r: 1 }, { r: 1, j: 1 }, {}, { j: 1 }, { l: 1 }, { l: 1, j: 1 }, { r: 1, t: 1 }, { r: 1, j: 1, t: 1 }]).map((a) => ({ l: !!a.l, r: !!a.r, j: !!a.j, t: !!a.t }))
    .filter((a) => (args.mode === 'noB' ? !a.t : (args.mode === 'onlyright' ? a.r && !a.t : true)));          // may it be done without B? without ever stopping?
  const clone = window.__copyState;
  // High walls: the way up counts as progress, or the planner stands at their foot for ever.
  const walls = [];
  const top = (tx) => { for (let y = 0; y < lv.h; y++) if (lv.tiles[y * lv.w + tx] === 1) return y; return lv.h; };
  for (let x = 1; x < lv.w; x++) { const a = top(x - 1), b = top(x); if (a < lv.h && a - b >= 3) walls.push({ x: x * 16, base: a * 16, h: (a - b) * 16 }); }
  const climb = (s) => { let v = 0; for (const q of walls) { if (s.p.x > q.x) v += q.h; else if (s.p.x > q.x - 64) v += Math.max(0, Math.min(q.h, q.base - s.p.y)) * 0.9; } return v; };
  const score = (s) => (boss
    ? -s.boss.hp * 120 + s.p.hp * 60 - s.deaths * 3000 + (s.done ? 1e6 : 0) - Math.abs(s.p.x - 90) * 0.2
    : s.p.x + climb(s) + s.p.hp * 60 - s.deaths * 2000 + s.clues * 3 + (s.done ? 1e6 : 0) - (s.p.dead > 0 ? 1500 : 0));
  const H1 = 8, H2 = 8, H3 = 12, TAIL = boss ? 24 : 40, limit = (boss ? 240 : 420) * 60;
  const run = (s, a, n) => { for (let f = 0; f < n && !s.done; f++) d.stepWorld(lv, s, a, bossDef); };
  let frames = 0, bestX = 0, bestAt = 0, stuck = false, cards = 0;
  // live: hold these keys until the simulation has moved one step (hit-stop and slow motion stretch a step over several frames)
  const live = (a) => {
    const G = d.G, sc = G.scene, was = sc.st.t;
    for (let k = 0; k < 400 && G.scene === sc && !sc.st.done && sc.st.t === was; k++) {
      if (sc.card) { G.held.l = G.held.r = G.held.j = G.held.t = false; if (sc.card.t > 0.75) G.queued.start = true; cards++; d.tick(1 / 60); continue; }
      G.held.l = a.l; G.held.r = a.r; G.held.j = a.j; G.held.t = a.t;
      d.tick(1 / 60);
    }
  };
  while (!st.done && frames < limit) {
    if (args.live && d.G.sceneName !== 'play') break;
    let best = -1e18, bi = 0, bk = 0, bm = 0;
    for (let i = 0; i < A.length; i++) {
      const s1 = clone(st);
      run(s1, A[i], H1);
      for (let k = 0; k < A.length; k++) {
        const s2 = clone(s1);
        run(s2, A[k], H2);
        for (let m = 0; m < A.length; m++) {
          const s3 = clone(s2);
          run(s3, A[m], H3);
          const dir = A[m].r ? 1 : (A[m].l ? -1 : 0);
          for (let f = 0; f < TAIL && !s3.done; f++) { const air = !s3.p.ground; d.stepWorld(lv, s3, { l: air && dir < 0, r: air && dir > 0, j: false, t: false }, bossDef); }
          for (let f = 0; f < 90 && !s3.done && !s3.p.ground && s3.p.dead <= 0; f++) d.stepWorld(lv, s3, NO, bossDef);
          const sc = score(s3) + (s3.p.ground ? 12 : 0) + s1.p.x * 0.02;
          if (sc > best) { best = sc; bi = i; bk = k; bm = m; }
        }
      }
    }
    [[bi, H1], [bk, H2], [bm, H3]].forEach((seg) => {
      for (let f = 0; f < seg[1] && !st.done; f++) { if (args.live) live(A[seg[0]]); else d.stepWorld(lv, st, A[seg[0]], bossDef); frames++; }
    });
    if (!boss) {
      if (st.p.x > bestX + 8) { bestX = st.p.x; bestAt = frames; } else if (frames - bestAt > 25 * 60) { stuck = true; break; }
    }
  }
  const res = { done: st.done, deaths: st.deaths, hits: st.hits, sec: +(frames / 60).toFixed(1), score: st.score, hp: st.p.hp,
    clues: boss ? undefined : st.clues + '/' + lv.cluesTotal, note: st.done ? '' : (stuck ? 'stuck' : 'out of time') + ' at tile ' + Math.round(st.p.x / 16) + (lv.chunks ? ' in ' + chunkAt(lv, st.p.x / 16) : '') };
  if (args.live) {                                          // fact cards and the clear card, then the next scene
    const G = d.G; G.held.l = G.held.r = G.held.j = G.held.t = false;
    for (let n = 0; n < 60 * 40 && G.sceneName === 'play'; n++) {
      const sc = G.scene;
      if (sc.card) { cards++; if (sc.card.t > 0.75) G.queued.start = true; } else if (sc.st.done && sc.endT > (boss ? 6 : 1.8)) G.queued.j = true;
      d.tick(1 / 60);
    }
    res.facts = d.foundCount(); res.cards = cards > 0; res.after = G.sceneName;
  }
  return res;
  function chunkAt(l, tx) { let i = l.starts.length - 1; while (i > 0 && l.starts[i] > tx) i--; return l.chunks[i]; }
};

// ---- does the text fit, and is everything there? --------------------------------------------------
// Limits from the pack format (README): one list of faults for the whole episode, empty when all is well.
window.__checkPack = function () {
  const d = window.__ds, E = d.EPISODE, bad = [], len = (s) => String(s === undefined ? '' : s).length;
  const max = (what, s, n) => { if (s === undefined || s === null || s === '') bad.push(what + ' is missing'); else if (len(s) > n) bad.push(what + ' is ' + len(s) + ' characters, ' + n + ' at most: ' + s); };
  max('title', E.title, 38); max('board headline', E.board, 44); max('snap', E.snap, 24); max('line-up title', E.select, 24);
  if (!/^\d{4}-\d\d-\d\d$/.test(E.iso)) bad.push('iso date ' + E.iso);
  else if (['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'][+E.iso.slice(5, 7) - 1] + ' ' + (+E.iso.slice(8)) + ', ' + E.iso.slice(0, 4) !== E.date) bad.push('date ' + E.date + ' is not iso ' + E.iso);
  if (d.EPISODES.some((q) => q !== E && (q.number === E.number || q.iso === E.iso))) bad.push('another episode has the same number or day');
  if (E.lost && !d.EPISODES.some((q) => !q.lost && q.iso > E.iso)) bad.push('a lost tape must be older than the newest story, or the wall opens with it');
  if (!E.link || !/^https:/.test(E.link.url)) bad.push('main story link');
  if (!E.sources || E.sources.length < 2) bad.push('fewer than two sources'); (E.sources || []).forEach((s) => { if (!s.name || !/^https:/.test(s.url)) bad.push('source ' + JSON.stringify(s)); });
  if (!E.facts || E.facts.length < 6 || E.facts.length > 9) bad.push('facts: ' + (E.facts || []).length + ', should be 6 to 9');
  (E.facts || []).forEach((f, i) => { max('fact ' + i, f.text, 120); if (!f.src || !f.src.length || f.src.some((s) => !E.sources[s])) bad.push('fact ' + i + ' has no valid source'); });
  if (!E.cold || E.cold.length !== 4) bad.push('cold open needs exactly 4 clippings');
  (E.cold || []).forEach((c, i) => { max('clipping ' + i, c.head, 64); max('scrawl ' + i, c.note, 34); if (c.ring && c.head.indexOf(c.ring) < 0) bad.push('clipping ' + i + ': the ringed words are not in the headline'); });
  if (!E.crawl || E.crawl.length !== 3) bad.push('overture needs 3 paragraphs'); else if (E.crawl.join(' ').split(/\s+/).length > 62) bad.push('overture has ' + E.crawl.join(' ').split(/\s+/).length + ' words, 60 at most');
  if (!E.heroes || E.heroes.length !== 3) bad.push('three heroes'); (E.heroes || []).forEach((h) => { max('hero ' + h.id + ' name', h.name, 16); max('hero ' + h.id + ' tag', h.tag, 36); if (!d.MANIFEST.art['hero_' + h.id]) bad.push('no picture hero_' + h.id); });
  if (d.levelCount() !== 3) bad.push('three levels, not ' + d.levelCount());
  const hidden = [];
  for (let i = 0; i < d.levelCount(); i++) {
    const s = d.levelDef(i), m = d.levelMode(i); max('level ' + (i + 1) + ' name', s.name, 20); max('level ' + (i + 1) + ' line', s.line, 46);
    (s.facts || []).forEach((f) => { hidden.push(f); if (!E.facts[f]) bad.push('level ' + (i + 1) + ' hides fact ' + f + ', which does not exist'); });
    if (s.theme && !d.THEMES[s.theme]) bad.push('no theme ' + s.theme);
    if (d.SONGS && !d.SONGS[s.music]) bad.push('level ' + (i + 1) + ': no music ' + s.music);
    if (d.AMB && s.amb && !d.AMB[s.amb]) bad.push('level ' + (i + 1) + ': no room tone ' + s.amb);
    d.levelAssets(i).filter(Boolean).forEach((n) => { if (!d.MANIFEST.art[n]) bad.push('level ' + (i + 1) + ' (' + m + ') needs the picture ' + n); });
  }
  (E.facts || []).forEach((f, i) => { if (hidden.indexOf(i) < 0) bad.push('fact ' + i + ' is not hidden in any level'); if (hidden.indexOf(i) !== hidden.lastIndexOf(i)) bad.push('fact ' + i + ' is hidden twice'); });
  if (!E.ending || E.ending.length < 3 || E.ending.length > 7) bad.push('ending lines: ' + (E.ending || []).length); (E.ending || []).forEach((l, i) => max('ending line ' + i, l.text, 64));
  const r = E.reality || {}; if (!r.real || r.real.length < 3) bad.push('what is real'); (r.real || []).forEach((t, i) => max('real ' + i, t, 78)); (r.fake || []).forEach((t, i) => max('made up ' + i, t, 66)); max('open question', r.open, 92);
  if (!E.notes || !E.notes.text) bad.push('page notes'); else if (E.notes.text.split(/\s+/).length > 100) bad.push('page notes: ' + E.notes.text.split(/\s+/).length + ' words, 90 at most');
  if (!E.ranks || E.ranks.length < 4 || E.ranks[E.ranks.length - 1].max < 101) bad.push('ranks'); (E.ranks || []).forEach((q) => max('rank', q.name, 18));
  const all = JSON.stringify(E), odd = all.match(/[^\x20-\x7e]/g); if (odd) bad.push('characters the pixel font does not have: ' + Array.from(new Set(odd)).join(' '));
  return bad;
};
window.__checkPlatform = function (stage) {
  const d = window.__ds, s = d.levelDef(stage), bad = [], C = s.chunks || [], rules = s.rules || [];
  if (C[0] !== 'start' || C[C.length - 1] !== 'exit') bad.push('chunks must run from start to exit');
  C.forEach((c) => { if (!d.CHUNKS[c]) bad.push('no chunk ' + c); });
  if (C.filter((c) => c === 'checkpoint').length < 2) bad.push('fewer than two checkpoints');
  if (!(s.thoughts || []).length) bad.push('no thoughts');
  (s.thoughts || []).forEach((t) => { const n = String(t.on || '').split('#'); if (t.on && C.filter((c) => c === n[0]).length < (+n[1] || 1)) bad.push('thought on ' + t.on + ', which this level does not have'); if (String(t.text).length > 66) bad.push('thought too long: ' + t.text); if (d.wrapTxt(t.text, 'body', 400).length > 2) bad.push('thought takes three lines: ' + t.text); });
  rules.forEach((r) => { if (!d.RULES[r]) bad.push('no rule ' + r); });
  if (s.toss && !(s.toss.g > 0 && s.toss.vx > 0)) bad.push('toss needs vx, vy and g');
  // every chunk: letters that mean something here, and firm ground at both ends, so any chunk can follow any other
  const OWN = { T: 'thaw', w: 'thaw', u: 'thaw', K: 'cams', r: 'crowd', s: 'crowd', g: 'crowd', j: 'crowd', n: 'crowd', '}': 'crowd', '{': 'crowd' }, marks = d.CHUNK_MARKS;
  C.filter((c, i) => d.CHUNKS[c] && C.indexOf(c) === i).forEach((c) => {
    const rows = (s.phys && s.phys.g < 600 && d.CHUNKS[c + '_low']) || d.CHUNKS[c], w = rows[0].length, text = rows.join('');
    if (rows.length !== 10 || rows.some((r) => r.length !== w)) { bad.push('chunk ' + c + ' is not ten rows of the same length'); return; }
    [0, 1, w - 2, w - 1].forEach((x) => { if (rows[8][x] !== '#') bad.push('chunk ' + c + ' has no firm ground at its ' + (x < 2 ? 'beginning' : 'end') + ' (column ' + x + ')'); });
    for (let y = 0; y < 8; y++) if ('#?!'.indexOf(rows[y][0]) >= 0) { bad.push('chunk ' + c + ' begins with a wall'); break; }
    Array.from(new Set(text)).forEach((q) => {
      if ('.#=~^oHYCPEv?!S<>AV'.indexOf(q) >= 0) return;
      if ('abcdh'.indexOf(q) >= 0 && !(marks && marks[q])) { if (!(s.slots || {})[q]) bad.push('chunk ' + c + ' wants an enemy ' + q + ', and this level has none'); return; }
      if (marks && !marks[q]) bad.push('chunk ' + c + ': nobody knows the letter ' + q); else if (OWN[q] && rules.indexOf(OWN[q]) < 0) bad.push('chunk ' + c + ' has a ' + q + ', which needs the rule ' + OWN[q]);
    });
  });
  if (bad.some((b) => /^no chunk|^no rule|ten rows/.test(b))) return bad;
  const lv = d.buildLevel(s);
  if (rules.indexOf('thaw') >= 0) checkThaw(d, s, lv, bad);
  if (rules.indexOf('cams') >= 0) checkCams(d, s, lv, bad);
  if (rules.indexOf('crowd') >= 0) C.forEach((c, i) => { const m = d.CHUNKS[c].join('').match(/[<>AVvKT~]/); if (m && C.indexOf(c) === i) bad.push('chunk ' + c + ' has a ' + m[0] + ' in it: he would have to wait for it, and himself is right behind him'); });
  return bad;
  function slowest() { return Math.min.apply(null, d.EPISODE.heroes.map((h) => h.speed)) * d.PHYS.run; }

  // Water that hurts, bridges that are not there: a thermostat before each of them and one behind it, near enough for the slowest of the three.
  function checkThaw(d, s, lv, bad) {
    const T = lv.thermo || [], wet = [], name = (x) => { let c = lv.starts.length - 1; while (c > 0 && lv.starts[c] > x) c--; return lv.chunks[c] + ' (column ' + (x - lv.starts[c]) + ')'; };
    for (let x = 0; x < lv.w; x++) for (let y = 0; y < lv.h; y++) { const t = lv.tiles[y * lv.w + x]; if (t === 6 || t === 7) { wet.push(x); break; } }
    if (!T.length || !wet.length) { bad.push('the rule thaw needs thermostats and water'); return; }
    const holds = (x) => T.filter((q) => (q.zs || []).indexOf(lv.zone[x]) >= 0), said = {};
    wet.forEach((x) => {
      const near = lv.zone[x] < 0 ? [] : holds(x), px = x * 16, before = near.filter((q) => q.x < px), after = near.filter((q) => q.x > px + 16), k = name(x).split(' ')[0];
      const say = (what) => { const q = k + what.slice(0, 12); if (!said[q]) { said[q] = true; bad.push(name(x) + ': ' + what); } };
      if (!before.length) say('no thermostat before this water in the same zone');
      if (!after.length) say('no thermostat on the far side of this water');
      if (before.length && (px + 16 - Math.max.apply(null, before.map((q) => q.x))) / slowest() > 5) say('too far from its thermostat: ' + ((px + 16 - before[0].x) / slowest()).toFixed(1) + ' s at a run, and the ice holds for six');
    });
  }
  // Is there a place before and behind every camera where he can stand as long as he likes? Asked of the rule itself: somebody
  // stands still for two and a half sweeps on every bit of floor, with everybody else sent home.
  function checkCams(d, s, lv, bad) {
    const K = (lv.cams || []).slice().sort((a, b) => a.x - b.x), free = window.__camSpots(lv, d.EPISODE.heroes[0]);
    if (!K.length) { bad.push('the rule cams needs cameras'); return; }
    const chunk = (x) => { let c = lv.starts.length - 1; while (c > 0 && lv.starts[c] * 16 > x) c--; return c; };
    K.forEach((q, i) => {
      if (q.old) return;                                                      // taped shut long ago
      const c = chunk(q.x), a = Math.max(lv.starts[c] * 16 - 32, i ? K[i - 1].x : 0), b = Math.min((c + 1 < lv.starts.length ? lv.starts[c + 1] : lv.w) * 16 + 32, i + 1 < K.length ? K[i + 1].x : 1e9);
      if (!free.some((x) => x > a && x < q.x)) bad.push('camera ' + (i + 1) + ' in ' + lv.chunks[c] + ' leaves no safe spot before it');
      if (!free.some((x) => x > q.x && x < b)) bad.push('camera ' + (i + 1) + ' in ' + lv.chunks[c] + ' leaves no safe spot behind it');
    });
  }
};
// All the places (units from the left, every half tile, on every floor) where no camera ever sees somebody who stands still.
window.__camSpots = function (lv, hero) {
  const d = window.__ds, NO = { l: false, r: false, j: false, t: false }, out = [];
  for (let x = 12; x < lv.w * 16 - 12; x += 8) {
    for (let y = 1; y < 9; y++) {
      const t = lv.tiles[y * lv.w + (x >> 4)], up = lv.tiles[(y - 1) * lv.w + (x >> 4)];
      if ((t !== 1 && t !== 2 && t !== 5) || up === 1 || up === 5 || up === 3) continue;
      const st = d.newState(lv, hero, null);
      st.sim = true; st.ents = []; st.p.x = x; st.p.y = y * 16; st.p.ground = true;
      let lit = false;
      for (let f = 0; f < 630 && !lit; f++) { st.p.inv = 0; st.p.vx = 0; st.p.x = x; d.stepWorld(lv, st, NO, null); lit = st.x.seen > 0.35 || st.hits > 0; }      // a glance does no harm
      if (!lit) { out.push(x); break; }
    }
  }
  return out;
};
window.__checkBoss = function (stage) {
  const d = window.__ds, b = d.levelDef(stage), bad = [], T = b.taunts || [];
  if (T.length < 3) bad.push('fewer than three taunts');
  if (!(b.hp > 0)) bad.push('hp'); if (!b.thought) bad.push('no thought'); else if (d.wrapTxt(b.thought, 'body', 400).length > 2) bad.push('the thought takes three lines: ' + b.thought);
  if (d.BOSS_LOOKS && !d.BOSS_LOOKS[b.look]) bad.push('nobody knows the look ' + b.look + ': it would come in the coat');
  T.forEach((t) => { if (t.split(' ').length > 4) bad.push('more than four words fly at once: ' + t); });
  if (['freezer', 'screens', 'board'].indexOf(b.look) >= 0 && (b.facts || []).length !== 3) bad.push('this boss shows three facts, the pack gives ' + (b.facts || []).length);
  if (b.look === 'screens' && b.moves && (b.moves.length !== 3 || b.moves.some((m) => !m.length || m.indexOf('eye') < 0 || m.some((k) => ['bubbles', 'eye', 'germs', 'shock', 'copy'].indexOf(k) < 0)))) bad.push('moves: three lists of bubbles, eye, germs, shock, copy, each with an eye');
  if (b.look === 'board' && b.says) {                                       // a row of the board has 30 flaps, the short ones beside the clock have 10
    const q = b.says, on = (k, n) => { if (q[k] !== undefined && String(q[k]).length > n) bad.push('the board cuts off ' + k + ' after ' + n + ' letters: ' + q[k]); };
    [['gate', 2], ['late', 8], ['board', 8], ['run', 8], ['mid', 10], ['right', 10], ['step', 10], ['off', 10], ['today', 10], ['then', 10]].forEach((k) => on(k[0], k[1]));
    if (b.moves && (b.moves.length !== 3 || b.moves.some((m) => !m.length || m.some((k) => ['talk', 'rain', 'ledge', 'planes', 'names', 'shred'].indexOf(k) < 0)))) bad.push('moves: three lists of talk, rain, ledge, planes, names, shred');
    if (q.head && q.head.length > 18) bad.push('the heading of the board holds 18 letters: ' + q.head);
    if (q.dests && q.dests.length !== 9) bad.push('the board needs nine destinations, one for each minute, not ' + q.dests.length);
    (q.dests || []).forEach((s) => { if (s.length > 11) bad.push('destination of more than 11 letters: ' + s); });
    (q.phase || []).forEach((s) => s.split('|').forEach((l) => { if (l.length > 30) bad.push('a row of the board holds 30 letters: ' + l); }));
    (q.end || []).forEach((s) => { if (s.length > 15) bad.push('the last page holds 15 big letters: ' + s); });
  }
  return bad;
};
