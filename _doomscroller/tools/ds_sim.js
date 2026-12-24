// Runs the game's simulations in Node, without a browser: the same modules, the same bots.
// Usage: node ds_sim.js <ep> <stage index> <hero index> <seed or start offset> [clean|sloppy]
//        node ds_sim.js --list            every episode, its levels and modes, as JSON
//        node ds_sim.js --check <ep>      what does not fit or is missing in that episode's levels, as JSON
// Prints one line of JSON.
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), SRC = path.join(ROOT, 'engine', 'src');

// Just enough of a page for the modules to load. Nothing is drawn or heard.
const blank = new Proxy(function () {}, {
  get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : (k === 'length' ? 0 : blank)), set: () => true, apply: () => blank, construct: () => blank,
});
function load() {
  const manifest = { files: {}, art: {} };
  const dir = path.join(ROOT, 'art', 'out');
  if (fs.existsSync(dir)) fs.readdirSync(dir).filter((f) => f.endsWith('.png')).forEach((f) => {       // sizes and named areas, which some layouts read
    const b = Buffer.alloc(24), h = fs.openSync(path.join(dir, f), 'r');
    fs.readSync(h, b, 0, 24, 0); fs.closeSync(h);
    const meta = path.join(dir, f.replace(/\.png$/, '.json'));
    manifest.art[f.slice(0, -4)] = { u: f, w: b.readUInt32BE(16), h: b.readUInt32BE(20), m: fs.existsSync(meta) ? JSON.parse(fs.readFileSync(meta, 'utf8')) : undefined };
  });
  const mods = fs.readdirSync(SRC).filter((f) => f.endsWith('.js') && f !== '17_main.js').sort();
  const js = 'const MANIFEST = ' + JSON.stringify(manifest) + ';\n' + mods.map((f) => fs.readFileSync(path.join(SRC, f), 'utf8')).join('\n') +
    `\nreturn { get EPISODE() { return EPISODE; }, EPISODES, PACKS, useEpisode, CHUNKS, PHYS, THEMES, HOOKS, G, LEVEL_MODES, buildLevel, newState, stepWorld,
      levelCount, isBossLevel, levelDef, levelMode, levelAssets, newRun, txtW, wrapTxt, MANIFEST, tick() {}, foundCount: () => 0 };`;
  const win = { matchMedia: () => ({ matches: false }) };
  const store = { getItem: () => null, setItem() {}, removeItem() {} };
  return new Function('window', 'document', 'localStorage', 'Image', 'setTimeout', js)(win, { createElement: () => blank, getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], createTextNode: () => blank, addEventListener() {} }, store, function () {}, () => 0);
}
const api = load();
global.window = { __ds: api };
['ds_bots.js', 'bots_modes_a.js', 'bots_modes_b.js'].forEach((f) => { const p = path.join(__dirname, f); if (fs.existsSync(p)) (0, eval)(fs.readFileSync(p, 'utf8')); });
const W = global.window, args = process.argv.slice(2);
const BOT = { platform: '__botPlatform', boss: '__botPlatform', feed: '__botFeed', stamp: '__botStamp', signal: '__botSignal', descent: '__botDescent' };
const CHECK = { feed: '__checkFeed', stamp: '__checkStamp', signal: '__checkSignal', descent: '__checkDescent', platform: '__checkPlatform', boss: '__checkBoss' };
function use(n) { const e = api.EPISODES.find((q) => q.number === n); if (!e) { console.error('episode ' + n + ' is not in this build'); process.exit(2); } api.useEpisode(e); return e; }

if (args[0] === '--list') {
  console.log(JSON.stringify(api.EPISODES.map((e) => { api.useEpisode(e); const m = []; for (let i = 0; i < api.levelCount(); i++) m.push({ mode: api.levelMode(i), name: api.levelDef(i).name }); return { number: e.number, title: e.title, levels: m, heroes: e.heroes.map((h) => h.id), facts: (e.facts || []).length }; })));
} else if (args[0] === '--check') {
  const e = use(+args[1]);
  let bad = W.__checkPack ? W.__checkPack() : [];
  for (let i = 0; i < api.levelCount(); i++) { const m = api.levelMode(i), f = W[CHECK[m]]; if (f) bad = bad.concat(f(i).map((s) => 'level ' + (i + 1) + ' (' + m + '): ' + s)); }
  console.log(JSON.stringify({ number: e.number, bad: bad }));
} else {
  const e = use(+args[0]), stage = +args[1], mode = api.levelMode(stage), f = W[BOT[mode]], t0 = Date.now();
  if (!f) { console.log(JSON.stringify({ done: false, note: 'no bot for ' + mode })); process.exit(0); }
  const r = f({ stage: stage, hero: +args[2], seed: +args[3] || 0, offset: +args[3] || 0, mode: args[4] || 'clean', live: false });
  console.log(JSON.stringify(Object.assign({ ep: e.number, level: stage + 1, kind: mode, hero: e.heroes[+args[2]].id, seed: +args[3] || 0, play: args[4] || 'clean' }, r, { wall: +((Date.now() - t0) / 1000).toFixed(1) })));
}
