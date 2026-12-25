// Runs the game's simulations in Node, without a browser: the same modules, the same bots.
// Usage: node ds_sim.js <ep> <stage index> <hero index> <seed or start offset> [clean|sloppy|noB|onlyright]
//        node ds_sim.js --list            every episode, its levels and modes, as JSON
//        node ds_sim.js --check <ep>      what does not fit or is missing in that episode's levels, as JSON
//        node ds_sim.js --sounds          sounds the engine asks for by name that nobody has made, as JSON
// noB and onlyright are for the platform planner: it may not throw, or it may only run right and jump.
// Prints one line of JSON.
const fs = require('fs'), path = require('path'), api = require('./ds_load.js')();
global.window = { __ds: api };
['ds_bots.js', 'bots_modes_a.js', 'bots_modes_b.js', 'bots_modes_c.js'].forEach((f) => {
  const p = path.join(__dirname, f);
  if (fs.existsSync(p)) try { (0, eval)(fs.readFileSync(p, 'utf8')); } catch (e) { api.STALE.push(f + ': ' + e.message); process.stderr.write(f + ' does not load: ' + e.message + '\n'); }
});
const W = global.window, args = process.argv.slice(2);
const BOT = { platform: '__botPlatform', boss: '__botPlatform', feed: '__botFeed', stamp: '__botStamp', signal: '__botSignal', descent: '__botDescent', poly: '__botPoly' };
const CHECK = { feed: '__checkFeed', stamp: '__checkStamp', signal: '__checkSignal', descent: '__checkDescent', poly: '__checkPoly', platform: '__checkPlatform', boss: '__checkBoss' };
function use(n) { const e = api.EPISODES.find((q) => q.number === n); if (!e) { console.error('episode ' + n + ' is not in this build'); process.exit(2); } api.useEpisode(e); return e; }

if (args[0] === '--list') {
  console.log(JSON.stringify(api.EPISODES.map((e) => { api.useEpisode(e); const m = []; for (let i = 0; i < api.levelCount(); i++) { const d = api.levelDef(i); m.push({ mode: api.levelMode(i), name: d.name, look: d.look, rules: d.rules || [] }); } return { number: e.number, title: e.title, iso: e.iso, lost: !!e.lost, levels: m, heroes: e.heroes.map((h) => h.id), facts: (e.facts || []).length }; })));
} else if (args[0] === '--check') {
  const e = use(+args[1]);
  let bad = api.STALE.map((s) => 'module with a syntax error, an older copy was tested: ' + s).concat(W.__checkPack ? W.__checkPack() : []);
  for (let i = 0; i < api.levelCount(); i++) {
    const m = api.levelMode(i), f = W[CHECK[m]], at = 'level ' + (i + 1) + ' (' + m + '): ';
    if (!f) { bad.push(at + 'nothing checks this mode (' + CHECK[m] + ' is missing)'); continue; }
    try { bad = bad.concat(f(i).map((s) => at + s)); } catch (err) { bad.push(at + 'the check broke off: ' + err.message); }
  }
  console.log(JSON.stringify({ number: e.number, bad: bad }));
} else if (args[0] === '--sounds') {
  const bad = {}, clips = (api.SFX && api.SFX.clips) || {};
  Object.keys(api.TEXTS).forEach((f) => { const re = /\bsfx\(\s*'([A-Za-z0-9_]+)'\s*[,)]/g; let m; while ((m = re.exec(api.TEXTS[f]))) if (!clips[m[1]]) (bad[m[1]] = bad[m[1]] || []).push(f); });
  console.log(JSON.stringify({ bad: Object.keys(bad).map((n) => n + ' (' + Array.from(new Set(bad[n])).join(', ') + ')') }));
} else {
  const e = use(+args[0]), stage = +args[1], mode = api.levelMode(stage), f = W[BOT[mode]], t0 = Date.now();
  if (!f) { console.log(JSON.stringify({ done: false, note: 'no bot for ' + mode })); process.exit(0); }
  const r = f({ stage: stage, hero: +args[2], seed: +args[3] || 0, offset: +args[3] || 0, mode: args[4] || 'clean', live: false });
  console.log(JSON.stringify(Object.assign({ ep: e.number, level: stage + 1, kind: mode, hero: e.heroes[+args[2]].id, seed: +args[3] || 0, play: args[4] || 'clean' }, r, { wall: +((Date.now() - t0) / 1000).toFixed(1) })));
}
