// Bots and content checks for the feed, stamp and signal levels. A plain script: load it into the page (or into Node
// with the rules attached to window.__ds) and call
//   __botFeed / __botStamp / __botSignal ({ stage, hero, seed, live, mode: 'clean' | 'sloppy' })
//     live false: the pure rules, no scene. live true: the scene on screen, through the keys a player has.
//     'sloppy' makes every kind of mistake at least once, runs out of foil once, and still finishes.
//     -> { done, deaths, hits, sec, score, facts, note }
//   __checkFeed / __checkStamp / __checkSignal (stage) -> a list of content faults, empty when all is well
(function () {
  const DT = 1 / 60;
  const copy = (s) => { const c = JSON.parse(JSON.stringify(s)); c.ev = []; return c; };
  const ds = () => window.__ds;
  const found = (def) => { const f = (ds().G.run && ds().G.run.found) || {}; return (def.facts || []).filter((k) => f[k]).length; };
  const keysUp = () => { const h = ds().G.held; h.l = h.r = h.j = h.t = h.start = false; };

  // Everything a live run shares: loading, fact cards, the closing card, and a frame limit.
  // play(sc, st) is asked for one frame of keys: { l, r } held, { a, b } tapped.
  function liveRun(scene, limit, play) {
    const d = ds(), G = d.G, sc = G.scene, def = d.levelDef(sc.i);
    let frames = 0, cards = 0, last = null;
    const tick = () => { d.tick(DT); frames++; };
    if (G.sceneName !== scene) return { done: false, deaths: 0, hits: 0, sec: 0, score: 0, facts: 0, note: 'the scene on screen is ' + G.sceneName };
    for (let k = 0; k < 30 && sc.ok === false; k++) tick();
    if (sc.ok === false) return { done: false, deaths: 0, hits: 0, sec: 0, score: 0, facts: 0, note: 'pictures are not loaded yet: wait, then call again' };
    while (G.sceneName === scene && frames < limit) {
      const st = G.scene.st;
      last = { deaths: st.deaths, hits: st.hits, score: st.score, over: st.done };
      if (G.scene.card) { keysUp(); if (G.scene.card.t > 0.75) G.queued.j = true; tick(); cards++; continue; }
      if (st.done) { keysUp(); if (G.scene.cleared > 1.3) G.queued.j = true; tick(); continue; }
      if (G.scene.intro) { keysUp(); tick(); continue; }                        // his note at the start: read it
      const k = play(G.scene, st) || {};
      G.held.l = !!k.l; G.held.r = !!k.r;
      if (k.a) G.queued.j = true;
      if (k.b) G.queued.t = true;
      tick();
    }
    keysUp();
    return { done: G.sceneName !== scene && !!(last && last.over), deaths: last.deaths, hits: last.hits, sec: +(frames * DT).toFixed(1), score: last.score, facts: found(def), note: (cards ? 'read fact cards' : 'no fact card') + ', now in ' + G.sceneName };
  }

  // ---- feed: looks half a second ahead with the real rules ----------------------------------
  const ACTS = [{ l: 1 }, { r: 1 }, {}, { t: 1 }, { l: 1, t: 1 }, { r: 1, t: 1 }], AFTER = [{ l: 1 }, { r: 1 }, {}];
  const had = (s, name) => s.ev.some((e) => e[0] === name);
  // want: what this moment is about. 'win' plays well; 'junk', 'falseflag', 'die' and 'miss' go looking for that mistake.
  function feedWorth(s, s0, want) {
    const p = s.p, near = (kind) => { let t = null; s.items.forEach((it) => { if (it.kind === kind && it.y < 146 && (!t || it.y > t.y)) t = it; }); return t; };
    let v = 0, t = null;
    if (want === 'die') { v = (s0.p.hp - p.hp) * 5000 + (s.deaths - s0.deaths) * 40000; t = near('scam'); }
    else if (want === 'junk') { v = (had(s, 'junk') ? 20000 : 0) - (s0.p.hp - p.hp) * 3000; t = near('junk'); }
    else if (want === 'falseflag') { v = (had(s, 'falseflag') ? 20000 : 0) - (s0.p.hp - p.hp) * 3000; t = near('junk'); }
    else if (want === 'miss') { v = (had(s, 'miss') ? 20000 : 0) - (s0.p.hp - p.hp) * 5000 - (s.done ? 90000 : 0); const z = near('prize'); return v + (z ? Math.abs(p.x - z.x - z.w / 2) * 8 : 0); }
    else {
      v = -(s.deaths - s0.deaths) * 40000 - (s0.p.hp - p.hp) * 5000 + (Object.keys(s.got).length - Object.keys(s0.got).length) * 6000 + (s.done ? 90000 : 0) + (s.score - s0.score) * 0.4;
      t = near('prize') || near('fact') || (p.hp < p.maxHp ? near('cocoa') : null);
    }
    return v - (t ? Math.abs(p.x - t.x - t.w / 2) * 8 : Math.abs(p.x - 120) * 0.6);
  }
  function feedPlan(def, s0, want) {
    const step = ds().HOOKS.stepFeed;
    let best = -1e18, pick = 2;
    for (let i = 0; i < ACTS.length; i++) {
      if (ACTS[i].t && (s0.p.cd > 0 || s0.p.pt)) continue;
      const s1 = copy(s0); s1.sim = false;
      for (let f = 0; f < 8 && !s1.done; f++) step(def, s1, { l: !!ACTS[i].l, r: !!ACTS[i].r, t: !!ACTS[i].t && f === 0 }, DT);
      for (let k = 0; k < AFTER.length; k++) {
        const s2 = JSON.parse(JSON.stringify(s1));
        for (let f = 0; f < 26 && !s2.done; f++) step(def, s2, { l: !!AFTER[k].l, r: !!AFTER[k].r, t: false }, DT);
        const v = feedWorth(s2, s0, want) - (ACTS[i].t ? 2 : 0);
        if (v > best) { best = v; pick = i; }
      }
    }
    return ACTS[pick];
  }
  function feedWant(st, mode, seen) {                       // the next mistake a sloppy player still owes
    if (mode !== 'sloppy') return 'win';
    if (st.phase === 'prize') return seen.miss ? 'win' : 'miss';
    if (!seen.junk) return 'junk';
    if (!seen.falseflag) return 'falseflag';
    return seen.die ? 'win' : 'die';
  }
  window.__botFeed = function (args) {
    const d = ds(), def = d.EPISODE.stages[args.stage], hero = d.EPISODE.heroes[args.hero || 0], seen = {}, note = [];
    let plan = null, left = 0;
    const look = (list) => list.forEach((e) => { if (e[0] === 'junk' || e[0] === 'falseflag' || e[0] === 'miss' || e[0] === 'die') { if (!seen[e[0]]) note.push(e[0]); seen[e[0]] = true; } });
    if (args.live) {
      let was = null;
      const r = liveRun('feed', 60 * 420, (sc, st) => {      // the scene swallows its events, so a mistake is read off the counters
        if (was) { if (st.deaths > was.deaths) look([['die']]); if (st.misses > was.misses) look([['miss']]); if (st.score === Math.max(0, was.score - 20) && was.score > 20) look([['junk']]); if (st.score === Math.max(0, was.score - 40) && was.score > 40) look([['falseflag']]); }
        if (sc.time > 60) { seen.junk = seen.falseflag = true; }
        was = { deaths: st.deaths, misses: st.misses, score: st.score };
        if (left <= 0) { plan = feedPlan(def, st, feedWant(st, args.mode, seen)); left = 8; }
        left--;
        return { l: plan.l, r: plan.r, b: plan.t && left === 7 };
      });
      if (note.length) r.note += '; mistakes: ' + note.join(', ');
      return r;
    }
    const st = d.HOOKS.newFeedState(def, hero, args.seed || 0);
    let frames = 0;
    while (!st.done && frames < 60 * 420) {
      if (left <= 0) { plan = feedPlan(def, st, feedWant(st, args.mode, seen)); left = 8; }
      left--;
      d.HOOKS.stepFeed(def, st, { l: !!plan.l, r: !!plan.r, t: !!plan.t && left === 7 }, DT); frames++;
      look(st.ev); st.ev.length = 0;
    }
    return { done: st.done, deaths: st.deaths, hits: st.hits, sec: +(frames * DT).toFixed(1), score: st.score, facts: Object.keys(st.got).length, note: note.length ? 'mistakes: ' + note.join(', ') : '' };
  };

  // ---- stamp: knows the record -----------------------------------------------------------------
  // A sloppy hand calls the first papers wrong both ways, lets one burn down, and goes on until the foil is gone.
  function stampHand(mode, seen, note) {
    return (def, st) => {
      const docs = def.stamp.docs;
      if (st.deaths > (seen.deaths || 0)) { seen.deaths = st.deaths; note.push('out of foil'); }
      if (st.phase === 'why') { if (!seen[st.why]) { seen[st.why] = true; note.push(st.why); } return st.pt > 0.95 ? 'a' : ''; }
      if (st.phase !== 'read' || st.pt < 0.3) return '';
      const real = !!docs[st.cur].real, right = real ? 'a' : 'b';
      if (mode !== 'sloppy' || st.deaths > 0) return right;
      if (!seen.late && seen.mine && seen.real) return '';                        // watch the string burn
      return real ? 'b' : 'a';
    };
  }
  window.__botStamp = function (args) {
    const d = ds(), def = d.EPISODE.stages[args.stage], hero = d.EPISODE.heroes[args.hero || 0], seen = {}, note = [], hand = stampHand(args.mode, seen, note);
    if (args.live) {
      const r = liveRun('stamp', 60 * 420, (sc, st) => { const k = hand(def, st); return { a: k === 'a', b: k === 'b' }; });
      if (note.length) r.note += '; mistakes: ' + note.join(', ');
      return r;
    }
    const st = d.HOOKS.newStampState(def, hero, args.seed || 0), got = {};
    let frames = 0;
    while (!st.done && frames < 60 * 420) {
      const k = hand(def, st);
      d.HOOKS.stepStamp(def, st, { a: k === 'a', b: k === 'b' }, DT); frames++;
      st.ev.forEach((e) => { if (e[0] === 'fact') got[e[1]] = true; }); st.ev.length = 0;
    }
    return { done: st.done, deaths: st.deaths, hits: st.hits, sec: +(frames * DT).toFixed(1), score: st.score, facts: Object.keys(got).length, note: note.length ? 'mistakes: ' + note.join(', ') : '' };
  };

  // ---- signal: steers to a station, waits for it to clear, judges it ---------------------------------
  function signalHand(mode, note) {
    let aim = -1, step = 0, wait = 0, done = {};
    const say = (s) => { if (!done[s]) { done[s] = true; note.push(s); } };
    const tune = (st, k) => { const dx = st.stations[k].pos - st.x; return { l: dx < -0.006, r: dx > 0.006 }; };
    return (def, st) => {
      const S = st.stations, open = S.map((s, k) => k).filter((k) => S[k].state === 'open');
      if (mode === 'sloppy') { if (st.jam > 0.5) done.waited = true; else if (done.waited && st.jam < 0.02) say('jammed'); if (st.deaths > 0) say('out of foil'); }
      if (wait > 0) { wait--; return {}; }
      if (mode === 'sloppy' && st.deaths === 0) {
        const real = open.find((k) => S[k].real), voice = open.filter((k) => !S[k].real);
        if (step === 0) { step = 1; wait = 6; say('A on static'); return { a: true }; }
        if (step === 1) { if (st.lock === real && S[real].clear < 0.55) { step = 2; wait = 6; say('B too early'); return { b: true }; } if (S[real].clear >= 0.55) { step = 2; return {}; } return tune(st, real); }
        if (step === 2) { if (st.lock === real && S[real].clear >= 0.62) { step = 3; wait = 20; say('cut a real one'); return { b: true }; } return tune(st, real); }
        if (step === 3) { if (st.hp <= 1 || voice.length < 2) { step = 4; return {}; } const v = voice[0]; if (st.lock === v && S[v].clear >= 0.62) { step = 4; wait = 20; say('logged a voice'); return { a: true }; } return tune(st, v); }
        if (step === 4) { if (done.jammed) { step = 5; return {}; } if (st.x > 0.95 || st.lock < 0) return {}; return { r: true }; }
        // keep cutting what is real until the foil is gone
        if (st.lock === real && S[real].clear >= 0.62) { wait = 12; return { b: true }; }
        return tune(st, real);
      }
      if (!open.length) return {};
      if (aim < 0 || S[aim].state !== 'open') { const f = open.find((k) => !S[k].real); aim = f !== undefined ? f : open[0]; }
      if (st.lock === aim && S[aim].clear >= 0.62) { const r = S[aim].real; wait = 4; aim = -1; return r ? { a: true } : { b: true }; }
      return tune(st, aim);
    };
  }
  window.__botSignal = function (args) {
    const d = ds(), def = d.EPISODE.stages[args.stage], hero = d.EPISODE.heroes[args.hero || 0], note = [], hand = signalHand(args.mode, note);
    if (args.live) {
      const r = liveRun('signal', 60 * 420, (sc, st) => hand(def, st));
      if (note.length) r.note += '; mistakes: ' + note.join(', ');
      return r;
    }
    const st = d.HOOKS.newSignalState(def, hero, args.seed || 0), got = {};
    let frames = 0;
    while (!st.done && frames < 60 * 420) {
      const k = hand(def, st);
      d.HOOKS.stepSignal(def, st, { l: !!k.l, r: !!k.r, a: !!k.a, b: !!k.b }, DT); frames++;
      st.ev.forEach((e) => { if (e[0] === 'fact') got[e[1]] = true; }); st.ev.length = 0;
    }
    return { done: st.done, deaths: st.deaths, hits: st.hits, sec: +(frames * DT).toFixed(1), score: st.score, facts: Object.keys(got).length, note: note.length ? 'mistakes: ' + note.join(', ') : '' };
  };

  // ---- content -------------------------------------------------------------------------------------
  const width = (s, f, sp) => (ds().txtW || ds().HOOKS.maText.txtW)(s, f, sp), wrap = (s, f, w, sp) => (ds().wrapTxt || ds().HOOKS.maText.wrapTxt)(s, f, w, sp);
  function common(def, cfg, thoughts, bad) {
    const E = ds().EPISODE, F = def.facts || [];
    if (F.length !== 3) bad.push('facts: ' + F.length + ' listed, 3 expected');
    F.forEach((k) => { if (!E.facts[k]) bad.push('fact ' + k + ' does not exist'); });
    for (let k = 0; k < thoughts; k++) {
      const t = (cfg.thoughts || [])[k];
      if (!t) bad.push('thought ' + k + ' is missing'); else if (wrap(t, 'body', 398).length > 2) bad.push('thought ' + k + ' needs more than two lines: ' + t);
    }
  }
  const fits = (bad, what, s, font, max) => { if (width(s, font) > max) bad.push(what + ' is ' + width(s, font) + ' px wide, ' + max + ' fit: ' + s); };
  window.__checkFeed = function (stage) {
    const def = ds().EPISODE.stages[stage], c = def.feed, bad = [], wire = /WIRE|NEWS|BULLETIN|TELEX/.test((c.title || '') + ' ' + (c.waveWord || '')) || c.skin === 'wire' || c.skin === 'log';
    common(def, c, 4, bad);
    if ((c.waves || []).length !== 3 || c.waves.some((w) => !(w.dur > 0 && w.speed > 0 && w.every > 0))) bad.push('waves: three of { dur, speed, every } expected');
    const card = (kind, l) => {
      const p = String(l).split('|');
      if (p.length !== 2 || !p[0] || !p[1]) bad.push(kind + ' label is not TOP|BOTTOM: ' + l);
      p.forEach((q, i) => { if (q.length > 11) bad.push(kind + ' label has ' + q.length + ' letters a line: ' + q); fits(bad, kind + ' label', q, wire ? 'mono' : 'ui', wire ? 75 : (i ? 73 : 78)); });
    };
    if ((c.scams || []).length < 5) bad.push('fewer than 5 fakes'); if ((c.junk || []).length < 5) bad.push('fewer than 5 pieces of junk');
    (c.scams || []).forEach((l) => card('fake', l)); (c.junk || []).forEach((l) => card('junk', l)); card('fact', c.factLabel || 'TRUE|DETAIL');
    if (!Array.isArray(c.prize) || c.prize.length !== 2) bad.push('prize: two lines expected'); else { fits(bad, 'prize', c.prize[0], 'ui', 104); fits(bad, 'prize', c.prize[1], 'ui', 104); fits(bad, 'prize, large', c.prize[0], 'big', 450); }
    fits(bad, 'prizeNote', c.prizeNote || '', 'ui', 104); fits(bad, 'search', c.search || '', wire ? 'mono' : 'body', 262); fits(bad, 'found', c.found || '', 'scrawl', 450); fits(bad, 'waveWord', (c.waveWord || '') + ' 3 OF 3', 'head', 440);
    fits(bad, 'popHurt', c.popHurt || '', 'body', 300); fits(bad, 'popFalse', c.popFalse || '', 'body', 300); fits(bad, 'flagged', c.flagged || '', 'ui', 170);
    // nothing may hide a fact or the prize, share its columns and arrive within a second of it, over 60 runs of the feed
    let hid = 0, near = 0, seen = 0;
    for (let seed = 0; seed < 60; seed++) {
      const d = ds(), st = d.HOOKS.newFeedState(def, { hp: 9, speed: 1, tossCd: 0.2 }, seed * 7717 + 5), all = new Map();
      for (let f = 0; f < 60 * 130 && !st.done && st.misses < 2; f++) {
        st.p.hp = 9; st.p.x = 10; d.HOOKS.stepFeed(def, st, {}, DT); st.ev.length = 0;
        st.items.forEach((it) => { if (!all.has(it)) all.set(it, { it: it, t: st.t, y: it.y, x: it.x, w: it.w, h: it.h, v: it.v, big: it.kind === 'fact' || it.kind === 'prize' }); });
      }
      const L = Array.from(all.values()), at = (q, t) => q.y + q.v * (t - q.t), hits = (q) => q.t + (134 - q.h - q.y) / q.v, gone = (q) => q.t + (148 - q.y) / q.v;
      L.filter((q) => q.big).forEach((q) => {
        seen++;
        L.forEach((o) => {
          if (o === q || o.x >= q.x + q.w || q.x >= o.x + o.w) return;
          const t0 = Math.max(q.t, o.t), t1 = Math.min(gone(q), gone(o));
          if (t1 <= t0) return;
          for (let t = t0; t < t1; t += 0.05) { const a = at(q, t), b = at(o, t); if (a < b + o.h && b < a + q.h) { hid++; break; } }
          if (Math.abs(hits(q) - hits(o)) < 1) near++;
        });
      });
    }
    if (seen < 150) bad.push('only ' + seen + ' facts and prizes fell in 60 runs'); if (hid) bad.push('a fact or the prize was covered ' + hid + ' times in 60 runs'); if (near) bad.push('a card arrived within a second of a fact or the prize, in its columns, ' + near + ' times in 60 runs');
    if (!c.missThought) bad.push('missThought is missing'); else if (wrap(c.missThought, 'body', 398).length > 2) bad.push('missThought needs more than two lines');
    return bad;
  };
  window.__checkStamp = function (stage) {
    const d = ds(), def = d.EPISODE.stages[stage], c = def.stamp, bad = [], docs = c.docs || [], inbox = /INBOX|ALERT|MAIL/.test((c.title || '') + ' ' + (def.name || ''));
    common(def, c, 2, bad);
    const real = docs.filter((q) => q.real), facts = real.filter((q) => q.fact !== undefined);
    if (docs.length !== 14 || real.length !== 7) bad.push('documents: ' + docs.length + ' with ' + real.length + ' real, 14 with 7 real expected');
    if (facts.length !== 3) bad.push(facts.length + ' documents carry a fact, 3 expected');
    facts.forEach((q) => { if ((def.facts || []).indexOf(q.fact) < 0) bad.push('document points at fact ' + q.fact + ', which this level does not own'); });
    docs.forEach((q) => {
      const w = inbox ? 194 : 214, l = wrap(q.text, 'body', w);
      if (l.length > 5) bad.push('document needs ' + l.length + ' lines, 5 fit: ' + q.text);
      l.forEach((s) => fits(bad, 'a word in a document', s, 'body', w));
      if (q.real && q.why) bad.push('a real document has a why: ' + q.text); if (!q.real && !q.why) bad.push('no why for: ' + q.text); if (!q.real && q.fact !== undefined) bad.push('a made-up document carries a fact: ' + q.text);
      if (q.why && wrap(q.why, 'body', 384).length > 2) bad.push('why needs more than two lines: ' + q.why);
    });
    fits(bad, 'title', (c.title || '') + ' 88', 'ui', 130); fits(bad, 'yes', c.yes || '', 'big', 120); fits(bad, 'no', c.no || '', 'ui', 70);
    let runs = 0, lost = 0;
    for (let seed = 0; seed < 300; seed++) {
      const st = d.HOOKS.newStampState(def, d.EPISODE.heroes[0], seed * 7919 + 3);
      st.piles.forEach((p) => { for (let k = 2; k < p.length; k++) if (!!docs[p[k]].real === !!docs[p[k - 1]].real && !!docs[p[k]].real === !!docs[p[k - 2]].real) runs++; if (!p.some((k) => docs[k].fact !== undefined)) lost++; });
      if (st.piles.reduce((a, p) => a.concat(p), []).sort((a, b) => a - b).some((k, i) => k !== i)) { bad.push('a deal lost or doubled a document (seed ' + seed + ')'); break; }
    }
    if (runs) bad.push('three of a kind in a row, ' + runs + ' times in 300 deals'); if (lost) bad.push('a pile without a fact, ' + lost + ' times in 300 deals');
    return bad;
  };
  window.__checkSignal = function (stage) {
    const def = ds().EPISODE.stages[stage], c = def.signal, bad = [], S = c.stations || [], w = c.art === 'scene_logs' ? 204 : 194, real = S.filter((s) => !s.debunk);
    common(def, c, 2, bad);
    if (S.length !== 9 || real.length !== 6) bad.push('stations: ' + S.length + ' with ' + real.length + ' real, 9 with 6 real expected');
    S.forEach((s) => {
      if (S.filter((q) => q.id === s.id).length > 1) bad.push('station id used twice: ' + s.id);
      if (width(s.head, 'ui') + width('CLEAR', 'ui') + 10 > w || width('LOGGED: ' + s.head, 'ui') > w) bad.push('head does not fit: ' + s.head);
      [s.text, s.debunk].filter(Boolean).forEach((t) => { const l = wrap(t, 'mono', w, 1); if (l.length > 5) bad.push('text needs ' + l.length + ' lines, 5 fit: ' + t); l.forEach((q) => { if (width(q, 'mono', 1) > w) bad.push('a word too long for the display: ' + q); }); });
    });
    const at = c.factAt || {}, ids = Object.keys(at);
    if (ids.length !== 3) bad.push('factAt: ' + ids.length + ' entries, 3 expected');
    ids.forEach((id) => { const s = S.find((q) => q.id === id); if (!s) bad.push('factAt points at no station: ' + id); else if (s.debunk) bad.push('factAt points at his own voice: ' + id); if ((def.facts || []).indexOf(at[id]) < 0) bad.push('factAt ' + id + ' points at fact ' + at[id] + ', which this level does not own'); });
    if (!c.idle || wrap(c.idle, 'mono', w, 1).length > 4) bad.push('idle is missing or too long'); if (!c.done || wrap(c.done, 'head', w).length > 3) bad.push('done is missing or too long');
    return bad;
  };
})();
