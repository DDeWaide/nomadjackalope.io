// Bots for the platform levels and the boss rooms, and the checks on an episode's
// text. The other modes bring theirs in bots_modes_a.js (feed, stamp, signal) and
// bots_modes_b.js (descent). They read window.__ds and either run a pure
// simulation (also in Node, see ds_sim.js) or play the scene on screen through the
// same input fields a player's keys set.

// ---- platform and boss: a planner that tries every short series of keys on copies of the world ----
window.__botPlatform = function (args) {
  const d = window.__ds, E = d.EPISODE, boss = d.isBossLevel(args.stage);
  const def = boss ? { theme: E.boss.theme, chunks: ['arena'], slots: {}, thoughts: [] } : E.stages[args.stage];
  const bossDef = boss ? E.boss : null, hero = E.heroes[args.hero], NO = { l: false, r: false, j: false, t: false };
  const lv = args.live ? d.G.scene.lv : d.buildLevel(def);
  let st = args.live ? d.G.scene.st : d.newState(lv, hero, bossDef);
  if (!args.live) { st.sim = true; for (let f = 0; f < (args.offset || 0); f++) d.stepWorld(lv, st, NO, bossDef); }
  const A = (boss
    ? [{}, { t: 1 }, { j: 1 }, { j: 1, t: 1 }, { l: 1 }, { r: 1 }, { l: 1, j: 1 }, { r: 1, j: 1 }, { r: 1, t: 1 }, { r: 1, j: 1, t: 1 }]
    : [{ r: 1 }, { r: 1, j: 1 }, {}, { j: 1 }, { l: 1 }, { l: 1, j: 1 }, { r: 1, t: 1 }, { r: 1, j: 1, t: 1 }]).map((a) => ({ l: !!a.l, r: !!a.r, j: !!a.j, t: !!a.t }));
  const plain = (o) => { const c = {}; for (const k in o) { const v = o[k]; c[k] = v && typeof v === 'object' ? (Array.isArray(v) ? v.map((q) => (q && typeof q === 'object' ? plain(q) : q)) : plain(v)) : v; } return c; };
  const clone = (s) => {                                  // a fast copy of the state: plain data only
    const c = Object.assign({}, s);
    c.sim = true; c.ev = []; c.p = Object.assign({}, s.p);
    c.ents = s.ents.map((e) => Object.assign({}, e)); c.shots = s.shots.map((e) => Object.assign({}, e));
    c.taken = s.taken.slice(); c.spr = s.spr.slice(); c.van = plain(s.van); c.boxes = plain(s.boxes);
    if (s.boss) c.boss = plain(s.boss);
    return c;
  };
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
  const d = window.__ds, s = d.levelDef(stage), bad = [], C = s.chunks || [];
  if (C[0] !== 'start' || C[C.length - 1] !== 'exit') bad.push('chunks must run from start to exit');
  C.forEach((c) => { if (!d.CHUNKS[c]) bad.push('no chunk ' + c); });
  if (C.filter((c) => c === 'checkpoint').length < 2) bad.push('fewer than two checkpoints');
  if (!(s.thoughts || []).length) bad.push('no thoughts');
  (s.thoughts || []).forEach((t) => { const n = String(t.on || '').split('#'); if (t.on && C.filter((c) => c === n[0]).length < (+n[1] || 1)) bad.push('thought on ' + t.on + ', which this level does not have'); if (String(t.text).length > 66) bad.push('thought too long: ' + t.text); if (d.wrapTxt(t.text, 'body', 400).length > 2) bad.push('thought takes three lines: ' + t.text); });
  return bad;
};
window.__checkBoss = function (stage) {
  const d = window.__ds, b = d.levelDef(stage), bad = [];
  if (!b.taunts || b.taunts.length < 3) bad.push('fewer than three taunts');
  if (!(b.hp > 0)) bad.push('hp'); if (!b.thought) bad.push('no thought');
  return bad;
};
