// Bots for Doomscroller levels. Each function is passed to page.evaluate as a
// string; they read window.__ds and drive either a pure simulation or the real
// scene through the same input fields a player's keys set.

// ---- platform: the original planner, run on a cloned world ----------------
window.__botPlatform = function (args) {
  const d = window.__ds, E = d.EPISODE;
  const boss = args.stage >= E.stages.length;
  const def = boss ? { theme: E.boss.theme, chunks: ['arena'], slots: {}, thoughts: [] } : E.stages[args.stage];
  const bossDef = boss ? E.boss : null;
  const lv = args.live ? d.G.scene.lv : d.buildLevel(def);
  const hero = E.heroes[args.hero];
  let st = args.live ? d.G.scene.st : d.newState(lv, hero, bossDef);
  if (!args.live) st.sim = true;
  const A = boss
    ? [{}, { t: 1 }, { j: 1 }, { j: 1, t: 1 }, { l: 1 }, { r: 1 }, { l: 1, j: 1 }, { r: 1, j: 1 }, { r: 1, t: 1 }, { r: 1, j: 1, t: 1 }]
    : [{ r: 1 }, { r: 1, j: 1 }, {}, { j: 1 }, { l: 1 }, { l: 1, j: 1 }, { r: 1, t: 1 }, { r: 1, j: 1, t: 1 }];
  const inp = (a) => ({ l: !!a.l, r: !!a.r, j: !!a.j, t: !!a.t });
  const clone = (s) => { const c = JSON.parse(JSON.stringify(s)); c.sim = true; c.ev = []; return c; };
  const score = (s) => {
    if (boss) return -s.boss.hp * 120 + s.p.hp * 60 - s.deaths * 3000 + (s.done ? 1e6 : 0) - Math.abs(s.p.x - 90) * 0.2;
    return s.p.x + s.p.hp * 60 - s.deaths * 2000 + s.clues * 3 + (s.done ? 1e6 : 0) - (s.p.dead > 0 ? 1500 : 0);
  };
  const H1 = 8, H2 = 8, H3 = 12, TAIL = boss ? 24 : 40;
  let frames = 0, bestX = 0, bestAt = 0, stuck = false, cards = 0;
  const limit = (boss ? 240 : 420) * 60;
  const run = (s, a, n) => { for (let f = 0; f < n && !s.done; f++) d.stepWorld(lv, s, a, bossDef); };
  // live mode: one frame of the real scene with these keys held
  const live = (a) => {
    const G = d.G;
    while (G.scene.card) {                                  // a fact card: wait, read, dismiss
      G.held.l = G.held.r = G.held.j = G.held.t = false;
      if (G.scene.card.t > 0.75) G.queued.start = true;
      d.tick(1 / 60); cards++;
      if (cards > 5000) return;
    }
    G.held.l = a.l; G.held.r = a.r; G.held.j = a.j; G.held.t = a.t;
    d.tick(1 / 60);
  };
  while (!st.done && frames < limit) {
    if (args.live && d.G.sceneName !== 'play') break;
    let best = -1e18, bi = 0, bk = 0, bm = 0;
    for (let i = 0; i < A.length; i++) {
      const s1 = clone(st);
      run(s1, inp(A[i]), H1);
      for (let k = 0; k < A.length; k++) {
        const s2 = clone(s1);
        run(s2, inp(A[k]), H2);
        for (let m = 0; m < A.length; m++) {
          const s3 = clone(s2);
          run(s3, inp(A[m]), H3);
          const dir = A[m].r ? 1 : (A[m].l ? -1 : 0);
          for (let f = 0; f < TAIL && !s3.done; f++) {
            const air = !s3.p.ground;
            d.stepWorld(lv, s3, { l: air && dir < 0, r: air && dir > 0, j: false, t: false }, bossDef);
          }
          for (let f = 0; f < 90 && !s3.done && !s3.p.ground && s3.p.dead <= 0; f++) d.stepWorld(lv, s3, { l: false, r: false, j: false, t: false }, bossDef);
          const sc = score(s3) + (s3.p.ground ? 12 : 0) + s1.p.x * 0.02;
          if (sc > best) { best = sc; bi = i; bk = k; bm = m; }
        }
      }
    }
    [[bi, H1], [bk, H2], [bm, H3]].forEach((seg) => {
      const a = inp(A[seg[0]]);
      for (let f = 0; f < seg[1] && !st.done; f++) {
        if (args.live) { live(a); st = d.G.scene.st || st; } else d.stepWorld(lv, st, a, bossDef);
        frames++;
      }
    });
    if (!boss) {
      if (st.p.x > bestX + 8) { bestX = st.p.x; bestAt = frames; }
      else if (frames - bestAt > 25 * 60) { stuck = true; break; }
    }
  }
  if (args.live) { const G = d.G; G.held.l = G.held.r = G.held.j = G.held.t = false; }
  return { stage: args.stage, hero: hero.id, done: st.done, stuck: stuck, hp: st.p.hp, sec: +(frames / 60).toFixed(1), deaths: st.deaths,
    hits: st.hits, clues: st.clues + '/' + lv.cluesTotal, kos: st.kos, x: Math.round(st.p.x), w: lv.w * 16, factCards: cards ? 'yes' : 'no' };
};

// ---- feed: a short-horizon planner over the pure feed step ----------------
window.__botFeed = function (args) {
  const d = window.__ds, G = d.G;
  const A = [{ l: 1 }, { r: 1 }, {}, { t: 1 }, { l: 1, t: 1 }, { r: 1, t: 1 }];
  const B = [{ l: 1 }, { r: 1 }, {}];
  const H1 = 8, H2 = 26, dt = 1 / 60;
  const inp = (a, first) => ({ l: !!a.l, r: !!a.r, j: false, t: !!a.t && first, start: false });
  const clone = (s) => { const c = JSON.parse(JSON.stringify(s)); c.sim = true; c.ev = []; return c; };
  const got = (s) => Object.keys(s.got).length;
  const value = (s, s0) => {
    const p = s.p;
    let v = -(s.deaths - s0.deaths) * 40000 - (s0.p.hp - p.hp) * 5000 + (got(s) - got(s0)) * 6000 + (s.done ? 90000 : 0) + (s.score - s0.score) * 0.4;
    let tgt = null;
    for (const it of s.items) {
      const pri = it.kind === 'wheel' ? 3 : (it.kind === 'fact' ? 2 : ((it.kind === 'cocoa' && p.hp < p.maxHp) ? 1 : 0));
      if (pri && (!tgt || pri > tgt.pri || (pri === tgt.pri && it.y > tgt.y))) tgt = { pri: pri, x: it.x + it.w / 2, y: it.y };
    }
    v -= tgt ? Math.abs(p.x - tgt.x) * 8 : Math.abs(p.x - 120) * 0.6;
    return v;
  };
  let frames = 0, cards = 0;
  const step = (a, first) => {
    G.held.l = !!a.l; G.held.r = !!a.r; G.held.t = !!a.t && first; G.held.j = false;
    d.tick(dt); frames++;
  };
  while (frames < args.limit && G.sceneName === 'feed') {
    const sc = G.scene;
    if (sc.card) { G.held.l = G.held.r = G.held.t = false; if (sc.card.t > 0.75) G.queued.j = true; d.tick(dt); frames++; cards++; continue; }
    if (sc.st.done) { G.held.l = G.held.r = G.held.t = false; if (sc.endT > 1.1) G.queued.j = true; d.tick(dt); frames++; continue; }
    const s0 = sc.st;
    let best = -1e18, bi = 2;
    for (let i = 0; i < A.length; i++) {
      if (A[i].t && (s0.p.cd > 0)) continue;
      const s1 = clone(s0);
      for (let f = 0; f < H1 && !s1.done; f++) d.stepFeed(sc.def, s1, inp(A[i], f === 0), dt);
      for (let k = 0; k < B.length; k++) {
        const s2 = clone(s1);
        for (let f = 0; f < H2 && !s2.done; f++) d.stepFeed(sc.def, s2, inp(B[k], false), dt);
        const v = value(s2, s0) + (A[i].t ? -2 : 0);
        if (v > best) { best = v; bi = i; }
      }
    }
    for (let f = 0; f < H1 && G.sceneName === 'feed' && !G.scene.card && !G.scene.st.done; f++) step(A[bi], f === 0);
  }
  G.held.l = G.held.r = G.held.t = false;
  const st = G.sceneName === 'feed' ? G.scene.st : null;
  return { scene: G.sceneName, sec: +(frames / 60).toFixed(1), factCards: cards > 0, found: d.foundCount(), run: JSON.parse(JSON.stringify(G.run)),
    st: st ? { hp: st.p.hp, deaths: st.deaths, wave: st.wave, phase: st.phase, got: Object.keys(st.got) } : null };
};

// ---- deduce: through the real scene, with real key presses -----------------
// mode 'clean': tear down theories, then string in order. 'sloppy': make each kind of mistake first.
window.__botDeduce = function (args) {
  const d = window.__ds, G = d.G, dt = 1 / 60;
  const notes = [];
  let frames = 0, cards = 0;
  const tick = (n) => { for (let k = 0; k < (n || 1); k++) { d.tick(dt); frames++; } };
  const press = (k) => { G.queued[k] = true; tick(3); };
  const readCards = () => {
    while (G.sceneName === 'deduce' && G.scene.card) { if (G.scene.card.t > 0.75) G.queued.start = true; tick(1); cards++; }
  };
  const goTo = (idx) => { let n = 0; while (G.scene.st.cur !== idx && n++ < 20) press('r'); };
  const sc0 = G.scene;
  const def = sc0.def, chain = sc0.st.chain;
  if (args.mode === 'sloppy') {
    const st = G.scene.st;
    const later = st.cards.findIndex((c) => c.id === chain[2]);
    goTo(later); press('j'); readCards();
    notes.push({ after: 'too soon', hp: st.hp, note: st.note && st.note.head + ': ' + st.note.text });
    const real = st.cards.findIndex((c) => c.id === chain[0]);
    goTo(real); press('t'); readCards();
    notes.push({ after: 'tear a real one', hp: st.hp, note: st.note && st.note.head });
    const theory = st.cards.findIndex((c) => !c.real && c.state === 'open');
    goTo(theory); press('j'); readCards();
    notes.push({ after: 'string a theory', hp: st.hp, torn: st.cards[theory].state, note: st.note && st.note.head + ': ' + st.note.text });
  }
  let guard = 0;
  while (G.sceneName === 'deduce' && guard++ < 200) {
    readCards();
    const st = G.scene.st;
    if (st.done) break;
    const theory = st.cards.findIndex((c) => !c.real && c.state === 'open');
    if (args.mode !== 'stringfirst' && theory >= 0) { goTo(theory); press('t'); continue; }
    if (st.next < st.chain.length) {
      const k = st.cards.findIndex((c) => c.id === st.chain[st.next]);
      goTo(k); press('j');
      if (G.sceneName === 'deduce' && G.scene.st.note) notes.push({ strung: st.chain[st.next - 1], note: G.scene.st.note.head, facts: d.foundCount() });
      continue;
    }
    if (theory >= 0) { notes.push({ chainDone: true, note: st.note && st.note.head }); goTo(theory); press('t'); }
  }
  readCards();
  const st = G.sceneName === 'deduce' ? G.scene.st : null;
  const res = { done: st ? st.done : null, hp: st && st.hp, deaths: st && st.deaths, slips: st && st.slips, kos: st && st.kos, score: st && st.score, cards: cards > 0, found: d.foundCount(), notes: notes };
  // let the level wrap up
  let n = 0;
  while (G.sceneName === 'deduce' && n++ < 600) { if (G.scene.endT > 1.1) G.queued.j = true; tick(1); }
  res.after = G.sceneName;
  return res;
};

// ---- signal: through the real scene, with real key presses ------------------
// mode 'clean': cut his voices first, then log what is real. 'sloppy': make each kind of
// mistake first. 'sweep': take the signals in the order they sit on the band.
window.__botSignal = function (args) {
  const d = window.__ds, G = d.G, dt = 1 / 60;
  const notes = [];
  let frames = 0, cards = 0;
  const tick = () => { d.tick(dt); frames++; };
  const still = () => { G.held.l = G.held.r = false; };
  const readCards = () => {
    while (G.sceneName === 'signal' && G.scene.card) { still(); if (G.scene.card.t > 0.75) G.queued.start = true; tick(); cards++; }
  };
  // steer to a signal and stay on it until it has come clear
  const tune = (k) => {
    let n = 0;
    while (G.sceneName === 'signal' && n++ < 60 * 40) {
      readCards();
      const st = G.scene.st, s = st.stations[k];
      if (st.done || s.state !== 'open') break;
      const dx = s.pos - st.x;
      G.held.l = dx < -0.006; G.held.r = dx > 0.006;
      if (st.lock === k && s.clear >= 0.6) break;
      tick();
    }
    still();
    return G.sceneName === 'signal' && G.scene.st.lock === k;
  };
  const press = (key) => { G.queued[key] = true; tick(); tick(); readCards(); };
  const note = (after) => { const st = G.scene.st; notes.push({ after: after, hp: st.hp, note: st.note && st.note.head }); };
  if (args.mode === 'sloppy') {
    press('j'); note('A on static');
    const st = G.scene.st;
    const real = st.stations.findIndex((s) => s.real && s.state === 'open');
    st.x = Math.max(0.02, st.stations[real].pos - 0.08);
    for (let k = 0; k < 20; k++) { G.held.r = true; tick(); if (G.scene.st.lock === real) break; }
    still(); press('t'); note('B before it is clear');
    if (tune(real)) { press('t'); note('cut a real one'); }
    const fake = G.scene.st.stations.findIndex((s) => !s.real && s.state === 'open');
    if (tune(fake)) { press('j'); note('log his own voice'); }
  }
  let guard = 0;
  while (G.sceneName === 'signal' && guard++ < 80) {
    readCards();
    const st = G.scene.st;
    if (st.done) break;
    const open = st.stations.map((s, k) => k).filter((k) => st.stations[k].state === 'open');
    if (!open.length) break;
    let k = open[0];
    if (args.mode !== 'sweep') { const f = open.find((q) => !st.stations[q].real); if (f !== undefined) k = f; }
    if (!tune(k)) continue;
    press(st.stations[k].real ? 'j' : 't');
  }
  readCards();
  const st = G.sceneName === 'signal' ? G.scene.st : null;
  const res = { done: st ? st.done : null, hp: st && st.hp, deaths: st && st.deaths, slips: st && st.slips, kos: st && st.kos, logged: st && st.logged,
    score: st && st.score, jam: st && +st.jam.toFixed(2), sec: +(frames / 60).toFixed(1), cards: cards > 0, found: d.foundCount(), notes: notes };
  let n = 0;                                                // let the level wrap up
  while (G.sceneName === 'signal' && n++ < 600) { if (G.scene.endT > 1.1) G.queued.j = true; tick(); }
  res.after = G.sceneName;
  return res;
};
