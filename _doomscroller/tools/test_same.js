// Do two versions of the engine play the same levels exactly alike? Run it after touching the simulation.
//
//   git archive <commit> _doomscroller/engine _doomscroller/art/out | tar -x -C /tmp/old
//   node test_same.js /tmp/old/_doomscroller (or a built index.html) [--eps 1,2,6] [--seeds 8] [--no-planner] [--new <another _doomscroller>]
//
// Both versions run side by side on the same keys and their whole state and every event are compared after every step:
//   1. the keys the planner bot plays every platform level and every boss with, recorded on the old version (so every
//      level is walked from end to end);
//   2. random keys from the start, and dropped into the middle of every chunk, with every hero;
//   3. the ride down (descent) under random keys, and what the bots of the feed, stamp and signal levels score.
// Only what the old version knows is compared: new episodes and new fields that no old level fills do not count.
//   4. for every platform level and boss of the new version, new episodes too: a copy of the state taken in the middle plays
//      on exactly like the original (the bots and the hit-stop in the real scene rely on it), and nothing changes the level.
//      With `-` instead of an old version only this part runs.
// Ends with FAILS: n.
const path = require('path'), fs = require('fs'), load = require('./ds_load.js');
const args = process.argv.slice(2), opt = (n, d) => { const i = args.indexOf(n); return i < 0 ? d : args[i + 1]; };
const OLD = args[0] === '-' ? null : load(path.resolve(args[0])), NEW = load(opt('--new', '') ? path.resolve(opt('--new', '')) : undefined), SEEDS = +opt('--seeds', 8), fails = [];
const EPS = String(opt('--eps', '') || (OLD || NEW).EPISODES.map((e) => e.number).join(',')).split(',').map(Number);
const PLAN = args.indexOf('--no-planner') < 0;

function ok(cond, msg) { console.log((cond ? 'PASS ' : 'FAIL ') + msg); if (!cond) fails.push(msg); }
function use(n) { [OLD, NEW].forEach((d) => { const e = d && d.EPISODES.find((q) => q.number === n); if (e) d.useEpisode(e); }); }
function bots(api, dir) {                                            // the same bots, once for each engine
  global.window = { __ds: api };
  ['ds_bots.js', 'bots_modes_a.js', 'bots_modes_b.js', 'bots_modes_c.js'].forEach((f) => { const p = path.join(dir, f); if (fs.existsSync(p)) (0, eval)(fs.readFileSync(p, 'utf8')); });
  return global.window;
}
// What an old level cannot have filled is left out; if it is filled after all, it shows up as a difference.
function text(st) {
  const c = Object.assign({}, st);
  if (c.x && !Object.keys(c.x).length) delete c.x;
  return JSON.stringify(c);
}
function levelText(lv) {
  const c = Object.assign({}, lv);
  if (c.rules && !c.rules.length) delete c.rules;
  if (c.toss === null) delete c.toss;
  return JSON.stringify(c);
}
// The first field in which two states differ, for the report.
function where(a, b, at) {
  if (a === null || b === null || typeof a !== 'object' || typeof b !== 'object') return at + ': ' + JSON.stringify(a) + ' became ' + JSON.stringify(b);
  for (const k of new Set(Object.keys(a).concat(Object.keys(b)))) if (JSON.stringify(a[k]) !== JSON.stringify(b[k])) return where(a[k] === undefined ? null : a[k], b[k] === undefined ? null : b[k], at ? at + '.' + k : k);
  return at;
}
const key = (n) => ({ l: !!(n & 1), r: !!(n & 2), j: !!(n & 4), t: !!(n & 8) });
function randomKeys(seed, n) {                                        // leans to the right, holds keys for a while
  const out = []; let a = seed * 7919 + 17, k = 2;
  const r = () => { a = (a * 16807) % 2147483647; return a / 2147483647; };
  while (out.length < n) { const h = 4 + Math.floor(r() * 26); k = (r() < 0.14 ? 1 : (r() < 0.86 ? 2 : 0)) | (r() < 0.5 ? 4 : 0) | (r() < 0.22 ? 8 : 0); for (let i = 0; i < h; i++) out.push(k); }
  return out;
}
function defs(d, i) {
  const E = d.EPISODE, boss = d.isBossLevel(i);
  return [boss ? { theme: E.boss.theme, chunks: ['arena'], slots: {}, thoughts: [], rules: E.boss.rules, toss: E.boss.toss } : E.stages[i], boss ? E.boss : null];
}
// Runs both; put: where to drop him at the start. Returns how many steps were alike, or throws with the first difference.
function both(i, hero, keys, put, cont) {
  const S = [OLD, NEW].map((d) => { const q = defs(d, i), lv = d.buildLevel(q[0]), st = d.newState(lv, d.EPISODE.heroes[hero], q[1]); return { d: d, def: q[1], lv: lv, st: st }; });
  if (put) S.forEach((s) => { Object.assign(s.st.p, put); });
  let n = 0;
  for (; n < keys.length; n++) {
    S.forEach((s) => s.d.stepWorld(s.lv, s.st, key(keys[n]), s.def));
    const a = text(S[0].st), b = text(S[1].st);
    if (a !== b) throw new Error('step ' + n + ' (' + (n / 60).toFixed(1) + ' s): ' + where(JSON.parse(a), JSON.parse(b), ''));
    S.forEach((s) => { s.st.ev.length = 0; });
    if (S[0].st.done && !cont) break;
  }
  return { n: n, st: S[0].st };
}
// The planner's keys on the old version: listen to what it does with the one state that is not a copy.
function record(i, hero) {
  const w = bots(OLD, path.join(path.resolve(args[0]), 'tools')), keys = [], ns = OLD.newState, sw = OLD.stepWorld;
  let main = null;
  OLD.newState = (lv, h, b) => { const s = ns(lv, h, b); if (!main) main = s; return s; };
  OLD.stepWorld = (lv, s, inp, b) => { if (s === main) keys.push((inp.l ? 1 : 0) | (inp.r ? 2 : 0) | (inp.j ? 4 : 0) | (inp.t ? 8 : 0)); return sw(lv, s, inp, b); };
  const r = w.__botPlatform({ stage: i, hero: hero, live: false, offset: 0 });
  OLD.newState = ns; OLD.stepWorld = sw;
  return { keys: keys, r: r };
}

let steps = 0;
if (OLD) for (const n of EPS) {
  if (!OLD.EPISODES.some((e) => e.number === n)) continue;
  use(n);
  for (let i = 0; i < OLD.levelCount(); i++) {
    const mode = OLD.levelMode(i), name = 'ep ' + n + ' level ' + (i + 1) + ' (' + mode + ', ' + OLD.levelDef(i).name + ')';
    if (mode === 'platform' || mode === 'boss') {
      const a = OLD.buildLevel(defs(OLD, i)[0]), b = NEW.buildLevel(defs(NEW, i)[0]);
      ok(levelText(a) === levelText(b), name + ': the same map' + (levelText(a) === levelText(b) ? '' : ', ' + where(JSON.parse(levelText(a)), JSON.parse(levelText(b)), '')));
      let bad = '', count = 0, runs = 0;
      const go = (what, hero, keys, put) => { if (bad) return; try { const r = both(i, hero, keys, put, mode === 'boss'); count += r.n; runs++; return r; } catch (e) { bad = what + ', hero ' + hero + ', ' + e.message; } };
      if (PLAN) {
        const h = (n + i) % 3, rec = record(i, h), r = go('planner', h, rec.keys.concat(mode === 'boss' ? new Array(900).fill(0) : []), null);
        ok(rec.r.done && !!r && r.st.done && !bad, name + ': ' + rec.keys.length + ' recorded steps of the planner (' + OLD.EPISODE.heroes[h].id + ', ' + rec.r.sec + ' s to the end) replay alike, step by step' + (bad ? ': ' + bad : ''));
        bad = '';
      }
      for (let h = 0; h < 3; h++) for (let s = 1; s <= SEEDS; s++) go('random keys, seed ' + s, h, randomKeys(s * 31 + h * 7 + n * 101, 60 * 75), null);
      if (mode === 'platform') a.starts.forEach((x, c) => { for (let s = 1; s <= SEEDS; s++) go('dropped into chunk ' + c + ' ' + a.chunks[c] + ', seed ' + s, s % 3, randomKeys(s * 131 + c, 60 * 14), { x: x * 16 + 24, y: 60, safeX: x * 16 + 24, safeY: 128 }); });
      steps += count;
      ok(!bad, name + ': ' + runs + ' runs with random keys, ' + count + ' steps alike' + (bad ? ', then: ' + bad : ''));
    } else if (mode === 'descent') {
      let bad = '', count = 0;
      for (let h = 0; h < 3 && !bad; h++) for (let s = 1; s <= SEEDS && !bad; s++) {
        const S = [OLD, NEW].map((d) => ({ d: d, def: d.levelDef(i), st: d.HOOKS.newDescentState(d.levelDef(i), d.EPISODE.heroes[h], s) })), keys = randomKeys(s * 77 + h, 60 * 95);
        for (let f = 0; f < keys.length; f++) {
          S.forEach((q) => { q.d.HOOKS.stepDescent(q.def, q.st, key(keys[f])); });
          const a = text(S[0].st), b = text(S[1].st);
          if (a !== b) { bad = 'hero ' + h + ', seed ' + s + ', step ' + f + ': ' + where(JSON.parse(a), JSON.parse(b), ''); break; }
          S.forEach((q) => { q.st.ev.length = 0; }); count++;
        }
      }
      steps += count;
      ok(!bad, name + ': ' + count + ' steps of the ride alike' + (bad ? ', then: ' + bad : ''));
    } else {
      const f = { feed: '__botFeed', stamp: '__botStamp', signal: '__botSignal' }[mode], res = [], dir = path.join(path.resolve(args[0]), 'tools');
      [OLD, NEW].forEach((d) => { const w = bots(d, dir), l = []; for (let h = 0; h < 3; h++) for (const how of ['clean', 'sloppy']) l.push(w[f]({ stage: i, hero: h, seed: 11 + h, live: false, mode: how })); res.push(l); });
      ok(JSON.stringify(res[0]) === JSON.stringify(res[1]), name + ': six bot runs end alike' + (JSON.stringify(res[0]) === JSON.stringify(res[1]) ? ' ' + JSON.stringify(res[0].map((r) => r.score)) : ', ' + where(res[0], res[1], '')));
    }
  }
}
// ---- 4. copies ----
{
  const w = bots(NEW, __dirname), all = opt('--eps', '') ? EPS : NEW.EPISODES.map((e) => e.number);
  for (const n of all) {
    use(n);
    for (let i = 0; i < NEW.levelCount(); i++) {
      const mode = NEW.levelMode(i); if (mode !== 'platform' && mode !== 'boss') continue;
      const name = 'ep ' + n + ' level ' + (i + 1) + ' (' + mode + ', ' + NEW.levelDef(i).name + ')', q = defs(NEW, i);
      let bad = '', count = 0;
      try {
        for (let s = 1; s <= 3 && !bad; s++) {
          const lv = NEW.buildLevel(q[0]), st = NEW.newState(lv, NEW.EPISODE.heroes[s % 3], q[1]), before = JSON.stringify(lv), keys = randomKeys(s * 53 + n, 60 * 80), copies = [];
          // random keys rarely get far: set him down in one chunk after the other, and let the clock run so that crowds and bosses wake up
          for (let f = 0; f < keys.length && !bad; f++) {
            if (mode === 'platform' && f % 300 === 0) { const c = (f / 300) % lv.chunks.length; st.p.x = lv.starts[c] * 16 + 30; st.p.y = 100; st.p.vy = 0; st.p.hp = st.p.maxHp; }
            if (mode === 'boss') { st.p.hp = Math.max(st.p.hp, 2); if (st.boss.state === 'dizzy' && f % 7 === 0) NEW.damageBoss(st, 1); }
            for (const c of copies) { if (mode === 'boss') { c.st.p.hp = Math.max(c.st.p.hp, 2); if (c.st.boss.state === 'dizzy' && f % 7 === 0) NEW.damageBoss(c.st, 1); } if (mode === 'platform' && f % 300 === 0) { const k = (f / 300) % lv.chunks.length; c.st.p.x = lv.starts[k] * 16 + 30; c.st.p.y = 100; c.st.p.vy = 0; c.st.p.hp = c.st.p.maxHp; } NEW.stepWorld(lv, c.st, key(keys[f]), q[1]); }
            NEW.stepWorld(lv, st, key(keys[f]), q[1]); st.ev.length = 0; count++;
            for (const c of copies) if (f === c.end) { const a = JSON.stringify(Object.assign({}, st, { sim: 0, ev: 0 })), b = JSON.stringify(Object.assign({}, c.st, { sim: 0, ev: 0 })); if (a !== b) bad = 'a copy taken at step ' + c.at + ' differs 100 steps later: ' + where(JSON.parse(a), JSON.parse(b), ''); }
            while (copies.length && copies[0].end <= f) copies.shift();
            if (f % 60 === 17) copies.push({ st: w.__copyState(st), at: f, end: f + 100 });
          }
          if (!bad && JSON.stringify(lv) !== before) bad = 'the level itself was changed while playing: ' + where(JSON.parse(before), JSON.parse(JSON.stringify(lv)), '');
        }
      } catch (e) { bad = 'broke off: ' + e.message; }
      steps += count;
      ok(!bad, name + ': copies of the state play on like the original' + (bad ? ', but ' + bad : ''));
    }
  }
}
console.log(steps + ' steps compared');
console.log('FAILS: ' + fails.length);
fails.forEach((f) => console.log('  - ' + f));
process.exit(fails.length ? 1 : 0);
