// Bot and content check for the polygraph levels (mode 'poly', 16m_scene_poly.js). A plain script, loaded after
// ds_bots.js into the page or into Node (ds_sim.js):
//   __botPoly ({ stage, hero, seed, live, mode }) -> { done, deaths, hits, sec, score, facts, note }
//     live false: the pure rules, no scene. live true: the scene on screen, through the keys a player has.
//     'clean' knows the answers and lets the machine finish. 'sloppy' believes a lie, doubts a true answer and lets the
//     paper run out, goes on until the foil is gone, and still finishes. 'reader' cannot read: it only watches the four
//     pens. 'hasty' never waits for them.
//   __checkPoly (stage) -> a list of content faults, empty when all is well
(function () {
  const DT = 1 / 60, ds = () => window.__ds;
  const found = (def) => { const f = (ds().G.run && ds().G.run.found) || {}; return (def.facts || []).filter((k) => f[k]).length; };

  // What the paper alone gives away. A lie: one pen leaps further in one step than anything calm or any knee ever does.
  function paperEye() {
    let was = null, leap = -1, knee = -1;
    return {
      look(st) {
        const v = [0, 1, 2, 3].map((c) => ds().HOOKS.polyPen(st, c));
        if (was) {
          const d = v.map((q, c) => q - was[c]);
          if (leap < 0 && Math.max(Math.abs(d[1]), Math.abs(d[2])) > 0.4) leap = st.t;
          if (knee < 0 && d.every((q) => q > 0.05 && q < 0.4)) knee = st.t;
        }
        was = v;
      },
      leap: () => leap, knee: () => knee, forget() { was = null; leap = knee = -1; },
    };
  }
  // One hand on the two keys. It answers with 'a', 'b' or nothing for this frame.
  function polyHand(mode, note) {
    const seen = {}, eye = paperEye(), say = (s) => { if (!seen[s]) { seen[s] = true; note.push(s); } };
    let asked = -1;
    return (def, st) => {
      const live = st.phase === 'say' || st.phase === 'wait', d = st.cur >= 0 ? def.poly.rounds[st.cur] : null;
      if (st.deaths > (seen.deaths || 0)) { seen.deaths = st.deaths; note.push('out of foil'); }
      if (st.phase === 'why') { say(st.why); return st.pt > 0.95 ? 'a' : ''; }
      if (st.seen !== asked) { asked = st.seen; eye.forget(); }
      if (!live) return '';
      eye.look(st);
      const right = d.lie ? 'b' : 'a', wrong = d.lie ? 'a' : 'b';
      if (mode === 'hasty') return st.at > 0.45 ? right : '';
      if (mode === 'reader') return eye.leap() >= 0 ? (st.t - eye.leap() > 0.25 ? 'b' : '') : (st.phase === 'wait' && st.pt > 0.3 ? 'a' : '');
      if (st.phase !== 'wait' || st.pt < 0.3) return '';
      if (mode !== 'sloppy' || st.deaths > 0) return right;
      if (!seen.late && seen.fooled && seen.true) return '';                      // watch the paper run out
      return wrong;
    };
  }
  window.__botPoly = function (args) {
    const d = ds(), def = d.EPISODE.stages[args.stage], hero = d.EPISODE.heroes[args.hero || 0], note = [], hand = polyHand(args.mode || 'clean', note), G = d.G, limit = 60 * 420, got = {};
    const tell = (s) => s + (note.length ? (s ? '; ' : '') + 'mistakes: ' + note.join(', ') : '');
    let frames = 0;
    if (!args.live) {
      const st = d.HOOKS.newPolyState(def, hero, args.seed || 0);
      while (!st.done && frames < limit) {
        const k = hand(def, st);
        d.HOOKS.stepPoly(def, st, { a: k === 'a', b: k === 'b' }, DT); frames++;
        st.ev.forEach((e) => { if (e[0] === 'fact') got[e[1]] = true; }); st.ev.length = 0;
      }
      return { done: st.done, deaths: st.deaths, hits: st.hits, sec: +(frames * DT).toFixed(1), score: st.score, facts: Object.keys(got).length, note: tell('') };
    }
    const no = (s) => ({ done: false, deaths: 0, hits: 0, sec: 0, score: 0, facts: 0, note: s }), tick = () => { d.tick(DT); frames++; }, sc = G.scene;
    if (G.sceneName !== 'poly') return no('the scene on screen is ' + G.sceneName);
    for (let k = 0; k < 30 && sc.ok === false; k++) tick();
    if (sc.ok === false) return no('pictures are not loaded yet: wait, then call again');
    let cards = 0, last = null, was = -1;
    G.held.l = G.held.r = G.held.j = G.held.t = G.held.start = false;
    while (G.sceneName === 'poly' && frames < limit) {
      const s = G.scene, st = s.st;
      last = { deaths: st.deaths, hits: st.hits, score: st.score, over: st.done };
      if (s.card) { if (s.card.t > 0.75) G.queued.j = true; cards++; tick(); continue; }
      if (st.done) { if (s.cleared > 1.3) G.queued.j = true; tick(); continue; }
      if (st.t !== was) {                                                       // hit-stop holds the clock: one key per step of the rules
        was = st.t;
        const k = hand(def, st);
        if (k === 'a') G.queued.j = true; else if (k === 'b') G.queued.t = true;
      }
      tick();
    }
    return { done: G.sceneName !== 'poly' && !!(last && last.over), deaths: last.deaths, hits: last.hits, sec: +(frames * DT).toFixed(1), score: last.score, facts: found(def), note: tell((cards ? 'read fact cards' : 'no fact card') + ', now in ' + G.sceneName) };
  };

  // ---- content -------------------------------------------------------------------------------------
  window.__checkPoly = function (stage) {
    const d = ds(), E = d.EPISODE, def = E.stages[stage], c = def.poly || {}, bad = [], Q = c.rounds || [], F = def.facts || [], lies = Q.filter((q) => q.lie), real = Q.filter((q) => !q.lie), facts = real.filter((q) => q.fact !== undefined);
    const max = (what, s, n) => { if (!s) bad.push(what + ' is missing'); else if (String(s).length > n) bad.push(what + ' is ' + String(s).length + ' characters, ' + n + ' at most: ' + s); };
    if (F.length !== 3) bad.push('facts: ' + F.length + ' listed, 3 expected');
    F.forEach((k) => { if (!E.facts[k]) bad.push('fact ' + k + ' does not exist'); });
    if (Q.length !== 12) bad.push('rounds: ' + Q.length + ', 12 expected');
    if (lies.length !== 6 || real.length !== 6) bad.push('rounds: ' + real.length + ' true and ' + lies.length + ' lies, 6 and 6 expected');
    if (facts.length !== 3) bad.push(facts.length + ' true answers carry a fact, 3 expected');
    facts.forEach((q) => { if (F.indexOf(q.fact) < 0) bad.push('an answer points at fact ' + q.fact + ', which this level does not own'); if (facts.filter((o) => o.fact === q.fact).length > 1) bad.push('fact ' + q.fact + ' is given out twice'); });
    max('title', c.title, 24);
    Q.forEach((q, i) => {
      const n = 'round ' + (i + 1);
      max(n + ': the question', q.q, 44); max(n + ': the answer', q.a, 44);
      if (typeof q.lie !== 'boolean') bad.push(n + ' does not say whether it is a lie');
      if (q.lie) max(n + ': the why', q.why, 56); else if (q.why) bad.push(n + ' is true and has a why');
      if (q.lie && q.fact !== undefined) bad.push(n + ' is a lie and carries a fact');
      if (Q.some((o, k) => k < i && o.q === q.q)) bad.push(n + ' asks the same as an earlier one: ' + q.q);
    });
    // they are asked in this order, four to a set: every set needs both kinds, and the first answer shows what calm looks like
    for (let w = 0; w * 4 < Q.length; w++) { const s = Q.slice(w * 4, w * 4 + 4); if (!s.some((q) => q.lie) || s.every((q) => q.lie)) bad.push('set ' + (w + 1) + ' has only one kind of answer'); }
    for (let i = 2; i < Q.length; i++) if (!!Q[i].lie === !!Q[i - 1].lie && !!Q[i].lie === !!Q[i - 2].lie && !!Q[i].lie === !!(Q[i - 3] || {}).lie) bad.push('four of a kind in a row up to round ' + (i + 1));
    if (Q[0] && (Q[0].lie || Q[0].jolt)) bad.push('the first answer should be true and calm');
    if (real.filter((q) => q.jolt).length < 1) bad.push('his knee (jolt) never hits the table during a true answer');
    for (let k = 0; k < 2; k++) { const t = (c.thoughts || [])[k], s = t && (t.text || t); if (!s) bad.push('thought ' + k + ' is missing'); else { max('thought ' + k, s, 66); if (d.wrapTxt(s, 'body', 398).length > 2) bad.push('thought ' + k + ' needs more than two lines: ' + s); } }
    if (c.says && c.says.early && d.txtW(c.says.early, 'body') > 380) bad.push('says.early is too wide to float over the paper: ' + c.says.early);
    // every word on the glass and on the strip, each with the box it must stay in: drawn by the scene itself, read from the text log
    d.HOOKS.polyTexts(def).forEach((t) => {
      const b = t.box, out = t.x0 < b[0] - 1 || t.y0 < b[1] - 1 || t.x1 > b[0] + b[2] + 1 || t.y1 > b[1] + b[3] + 1;
      if (out || t.x0 < 2 || t.x1 > 478 || t.y0 < 2 || t.y1 > 318) bad.push('leaves its box (' + t.x0 + '..' + t.x1 + ', ' + t.y0 + '..' + t.y1 + ' in ' + b.join(' ') + '): ' + t.s);
    });
    if (bad.length) return bad;
    // the paper alone must be enough: a bot that cannot read gets every call right, whatever his knee does
    for (let seed = 0; seed < 12; seed++) { const r = window.__botPoly({ stage: stage, hero: seed % E.heroes.length, seed: seed * 7919 + 3, mode: 'reader' }); if (!r.done || r.hits || r.facts !== 3) { bad.push('the pens mislead: ' + r.hits + ' wrong calls by looking at the paper alone (seed ' + seed + ')'); break; } }
    return bad;
  };
})();
