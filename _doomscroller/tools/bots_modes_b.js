// Bots and content checks for the lift ride (mode 'descent') and for the door that is a boss. A plain script, loaded
// after ds_bots.js into the page or into Node (ds_sim.js):
//   __botDescent ({ stage, hero, seed, live, mode: 'clean' | 'sloppy' }) -> { done, deaths, hits, sec, score, facts, note }
//     live false: the pure ride, no scene. live true: the scene on screen, through the keys a player has.
//     'sloppy' walks into every kind of danger once, runs out of foil at least once, and still arrives.
//   __checkDescent (stage) -> a list of content faults, empty when all is well
// It also teaches __checkBoss to read what the door has to say.
(function () {
  const ds = () => window.__ds, KEYS = (s) => ({ l: s.indexOf('l') >= 0, r: s.indexOf('r') >= 0, j: s.indexOf('j') >= 0, t: s.indexOf('t') >= 0 });
  const NO = KEYS(''), FIRST = ['', 'j', 'l', 'r', 'lj', 'rj', 't', 'lt', 'rt', 'jt'].map(KEYS), THEN = ['', 'j', 'l', 'r', 'lj', 'rj'].map(KEYS);
  const each = (a) => a.map((q) => Object.assign({}, q));
  function copy(s, quiet) {                                       // plain data only, so a copy is a possible future
    const c = Object.assign({}, s), e = s.d;
    c.sim = quiet; c.ev = []; c.p = Object.assign({}, s.p); c.ents = each(s.ents); c.shots = each(s.shots);
    c.taken = s.taken.slice(); c.spr = s.spr.slice(); c.van = {}; c.boxes = {};
    c.d = Object.assign({}, e, { got: e.got.slice(), hz: each(e.hz), up: each(e.up) });
    return c;
  }
  const bits = (n) => (n & 1) + (n >> 1 & 1) + (n >> 2 & 1);
  // What can hurt him after each checkpoint. A sloppy player owes every one of them ('bar' is what a drone drops).
  const OWED = [['orb', 'robodog'], ['ball', 'guard'], ['laser'], ['weight', 'tin'], ['claw'], ['bar']];

  // How good a future is. want: null plays well; a kind of danger goes looking for it; 'die' takes every blow there is.
  function worth(H, s, s0, want) {
    const p = s.p, D = H.descent, depth = D.depth(s.d.T);
    let v = (s.done ? 1e5 : 0) + (p.ground ? 8 : 0) - Math.abs(p.x - 120) * 0.05;
    if (want) {
      let got = 0, other = 0;
      s.ev.forEach((e) => { if (e[0] !== 'hurt' && e[0] !== 'die') return; if (want === 'die' || (e[3] && e[3].by === want)) got++; else other++; });
      v += got * 9000 - other * 2500;
      const at = [];                                              // stand where it will come down, and do not shoot it
      if (want === 'weight') at.push(120);
      s.d.hz.forEach((h) => { if ((h.k === want && h.k !== 'weight') || (h.k === 'arm' && want === 'claw') || ((h.k === 'line' || h.k === 'post') && want === 'laser')) at.push(h.k === 'line' ? p.x : h.x); });
      s.ents.forEach((e) => { if (e.type === want || want === 'die') at.push(e.x); });
      if (at.length) v -= Math.min.apply(null, at.map((x) => Math.abs(x - p.x))) * 3;
      if (want !== 'die') v += s.ents.filter((e) => e.type === want).length * 400;
      return v;
    }
    v -= (s.deaths - s0.deaths) * 60000 + (s.hits - s0.hits) * 7000;
    v += (bits(s.d.files) - bits(s0.d.files)) * 9000 + (s.clues - s0.clues) * 1200 + (p.hp > s0.p.hp ? 2500 : 0) + (s.score - s0.score) * 0.4;
    let pull = 0;
    for (let i = 0; i < D.items.length; i++) {                    // be near whatever rides past next
      const k = D.items[i], y = D.itemY(k, depth);
      if (y < 62 || y > 150 || s.d.got[i] || D.itemOut(s, i, Math.min(y, 131))) continue;
      const w = k.type === 'file' ? 90 : (k.type === 'cocoa' ? (p.hp < p.maxHp ? 50 : 10) : 22);
      pull = Math.max(pull, w * (1 - Math.min(1, Math.abs(k.x - p.x) / 200)));
    }
    return v + pull * 4;
  }
  function plan(def, st, want) {
    const H = ds().HOOKS, step = H.stepDescent;
    let best = -1e18, pick = 0;
    for (let i = 0; i < FIRST.length; i++) {
      if (want && FIRST[i].t) continue;
      const s1 = copy(st, !want);
      for (let f = 0; f < 8 && !s1.done; f++) step(def, s1, FIRST[i]);
      for (let k = 0; k < THEN.length; k++) {
        const s2 = copy(s1, !want), a = THEN[k], glide = { l: a.l, r: a.r, j: false, t: false };
        s2.ev = s1.ev.slice();
        for (let f = 0; f < 15 && !s2.done; f++) step(def, s2, a);
        for (let f = 0; f < 44 && !s2.done; f++) step(def, s2, s2.p.ground ? NO : glide);
        const v = worth(H, s2, st, want) - (FIRST[i].t ? 3 : 0);
        if (v > best) { best = v; pick = i; }
      }
    }
    return FIRST[pick];
  }

  window.__botDescent = function (args) {
    const d = ds(), H = d.HOOKS, def = d.levelDef(args.stage), hero = d.EPISODE.heroes[args.hero || 0], G = d.G, live = !!args.live, note = [];
    if (live && G.sceneName !== 'descent') return { done: false, deaths: 0, hits: 0, sec: 0, score: 0, facts: 0, note: 'the scene on screen is ' + G.sceneName };
    const st = live ? G.scene.st : H.newDescentState(def, hero, args.seed || 0), had = {}, limit = 60 * 700;
    let frames = 0, cards = 0, last = null, deaths = 0;
    const keys = (a) => { G.held.l = a.l; G.held.r = a.r; G.held.j = a.j; G.held.t = a.t; };
    const watch = (ev) => ev.forEach((e) => { if ((e[0] === 'hurt' || e[0] === 'die') && e[3] && !had[e[3].by]) { had[e[3].by] = true; note.push(e[3].by); } });
    if (live) {                                                   // the scene empties its list of events: listen on the way
      const sc = G.scene, on = sc.onEvent;
      sc.onEvent = function (e) { watch([e]); return on.call(this, e); };
    }
    // one step of the ride; hit-stop, slow motion and fact cards stretch it over several frames on screen
    const go = (a) => {
      if (!live) { H.stepDescent(def, st, a); watch(st.ev); st.ev.length = 0; frames++; return; }
      const sc = G.scene, was = st.t;
      for (let k = 0; k < 600 && G.scene === sc && !st.done && st.t === was; k++) {
        if (sc.card) { keys(NO); if (sc.card.t > 0.75) G.queued.start = true; cards++; } else keys(a);
        d.tick(1 / 60);
      }
      frames++;
    };
    const wants = () => {
      if (args.mode !== 'sloppy' || st.p.dead > 0) return null;
      return (OWED[st.d.cp] || []).find((k) => !had[k]) || (st.deaths === 0 && st.d.cp > 0 ? 'die' : null);
    };
    while (!st.done && frames < limit) {
      if (live && G.sceneName !== 'descent') break;
      const a = st.p.dead > 0 ? NO : plan(def, st, wants());
      for (let f = 0; f < 7 && !st.done; f++) go(a);
      if (st.deaths > deaths) { deaths = st.deaths; note.push('wiped out at ' + Math.round(st.d.T) + ' s'); }
    }
    const res = { done: st.done, deaths: st.deaths, hits: st.hits, sec: +(frames / 60).toFixed(1), score: st.score, facts: bits(st.d.files), clues: st.clues + '/' + H.descent.clues, note: '' };
    if (live) {                                                   // the slam, the bay door, the file card, and away
      for (let n = 0; n < 60 * 40 && G.sceneName === 'descent'; n++) { keys(NO); if (G.scene.endT > 1.9) G.queued.j = true; d.tick(1 / 60); }
      res.after = G.sceneName; res.done = res.done && G.sceneName !== 'descent'; res.cards = cards > 0;
    }
    res.note = (res.done ? '' : 'not finished, at ' + Math.round(st.d.T) + ' s; ') + (note.length ? 'hurt by: ' + note.join(', ') : '');
    return res;
  };

  // ---- do the words fit the rooms? ------------------------------------------------------------------------------
  window.__checkDescent = function (stage) {
    const d = ds(), def = d.levelDef(stage), c = def.descent || {}, R = d.HOOKS.descent.rooms, bad = [], by = {}, w = (s, f) => d.txtW(String(s), f);
    const floors = c.floors || [];
    floors.forEach((f) => { by[f.room] = f; if (!R.some((r) => r.id === f.room)) bad.push('there is no room ' + f.room); });
    R.forEach((r, i) => {
      const art = d.MANIFEST.art[r.sheet], f = by[r.id];
      if (!art || !art.m || !art.m.parts || !art.m.parts[r.id]) bad.push('room ' + r.id + ' is not painted (' + r.sheet + ')');
      if (!f) { bad.push('floor ' + (i + 1) + ' (' + r.id + ') has no sign'); return; }
      if (!f.sign) bad.push('floor ' + (i + 1) + ' (' + r.id + ') has no sign');
      else if (w('B' + (i + 1), 'ui') + 7 + w(f.sign, 'ui') > 138) bad.push('the sign does not fit its plate: ' + f.sign);
      if (!f.line) bad.push('floor ' + (i + 1) + ' (' + r.id + ') has nothing written under its sign');
      else if (w(f.line, 'ui') > 300) bad.push('the line under the sign is ' + w(f.line, 'ui') + ' px wide, 300 at most: ' + f.line);
    });
    const T = c.thoughts || [];
    if (T.length < 3) bad.push('only ' + T.length + ' thoughts on the way down');
    T.forEach((t) => {
      if (!R.some((r) => r.id === t.on)) bad.push('a thought on ' + t.on + ', which is no room');
      if (T.filter((q) => q.on === t.on).length > 1 && T.find((q) => q.on === t.on) !== t) bad.push('two thoughts in room ' + t.on);
      if (!t.text) bad.push('an empty thought in ' + t.on); else if (d.wrapTxt(t.text, 'body', 400).length > 2) bad.push('thought takes three lines: ' + t.text);
    });
    if ((def.facts || []).length !== 3) bad.push('the ride carries three facts, the pack gives ' + (def.facts || []).length);
    return bad;
  };
  // The door speaks on a lit plate and in bubbles.
  const boss = window.__checkBoss;
  window.__checkBoss = function (stage) {
    const d = ds(), b = d.levelDef(stage), bad = boss ? boss(stage) : [];
    if (b.look !== 'door') return bad;
    const q = b.says || {}, on = (k, s) => { if (!s) bad.push('the door has no words for ' + k); else if (d.txtW(s, 'mono') > 161) bad.push('the plate shows only a part of: ' + s); };
    ['hello', 'stomp', 'summon', 'scan', 'sorry', 'update', 'dead'].forEach((k) => on(k, q[k]));
    if (!Array.isArray(q.phase) || q.phase.length < 2) bad.push('the door needs two lines for its worse moods'); else q.phase.forEach((s) => on('phase', s));
    (b.taunts || []).forEach((s) => { on('a taunt', s + '.'); if (s.split(' ').length > 4) bad.push('more than four words fly at once: ' + s); });
    if ((b.facts || []).length !== 3) bad.push('the door shows three facts, the pack gives ' + (b.facts || []).length);
    return bad;
  };
})();
