// Loads the engine's modules into Node, without a browser: nothing is drawn or heard, everything else is the real game.
//   const api = require('./ds_load.js')(root)            root: a _doomscroller folder, this one if left out
// A module that somebody has just broken is replaced by the last copy that worked (tools/build.py --dev keeps them in
// /tmp/ds_last_good), so many people can work at once; api.STALE names it, and ds_sim.js --check reports it as a fault.
const fs = require('fs'), path = require('path');
const GOOD = '/tmp/ds_last_good';
const NAMES = ['EPISODES', 'PACKS', 'useEpisode', 'CHUNKS', 'CHUNK_MARKS', 'RULES', 'PHYS', 'THEMES', 'HOOKS', 'G', 'LEVEL_MODES', 'LEVEL_ASSETS', 'BOSS_LOOKS', 'SONGS', 'AMB', 'SFX', 'ENEMY_KIND', 'buildLevel', 'newState', 'stepWorld',
  'levelCount', 'isBossLevel', 'levelDef', 'levelMode', 'levelAssets', 'newRun', 'txtW', 'wrapTxt', 'MANIFEST', 'damageBoss', 'standable', 'tileAt', 'moverAt', 'ventClock', 'bossFactsDue'];

// Just enough of a page for the modules to load.
const blank = new Proxy(function () {}, {
  get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : (k === 'length' ? 0 : blank)), set: () => true, apply: () => blank, construct: () => blank,
});

function pictures(root) {                                           // sizes and named areas, which some layouts read
  const art = {}, dir = path.join(root, 'art', 'out');
  if (fs.existsSync(dir)) fs.readdirSync(dir).filter((f) => f.endsWith('.png')).forEach((f) => {
    const b = Buffer.alloc(24), h = fs.openSync(path.join(dir, f), 'r');
    fs.readSync(h, b, 0, 24, 0); fs.closeSync(h);
    const meta = path.join(dir, f.replace(/\.png$/, '.json'));
    let m;
    if (fs.existsSync(meta)) try { m = JSON.parse(fs.readFileSync(meta, 'utf8')); } catch (e) { m = undefined; }       // it is being written right now
    art[f.slice(0, -4)] = { u: f, w: b.readUInt32BE(16), h: b.readUInt32BE(20), m: m };
  });
  return art;
}

module.exports = function load(root) {
  root = root || path.join(__dirname, '..');
  const src = path.join(root, 'engine', 'src'), stale = [];
  const mods = fs.readdirSync(src).filter((f) => f.endsWith('.js') && f !== '17_main.js').sort();
  const texts = mods.map((f) => {
    const text = fs.readFileSync(path.join(src, f), 'utf8');
    try { new Function(text); return text; } catch (e) {
      const old = path.join(GOOD, f);
      stale.push(f + ': ' + e.message);
      if (!fs.existsSync(old)) throw new Error(f + ' has a syntax error: ' + e.message);
      process.stderr.write('SYNTAX ERROR in ' + f + ': ' + e.message + ' (using its last good copy)\n');
      return fs.readFileSync(old, 'utf8');
    }
  });
  const js = 'const MANIFEST = ' + JSON.stringify({ files: {}, art: pictures(root) }) + ';\n' + texts.join('\n') +
    '\nreturn { get EPISODE() { return EPISODE; }, tick() {}, foundCount: () => 0, ' + NAMES.map((n) => n + ": typeof " + n + " === 'undefined' ? undefined : " + n).join(', ') + ' };';
  const win = { matchMedia: () => ({ matches: false }) }, store = { getItem: () => null, setItem() {}, removeItem() {} };
  const doc = { createElement: () => blank, getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], createTextNode: () => blank, addEventListener() {} };
  let run;
  try { run = new Function('window', 'document', 'localStorage', 'Image', 'setTimeout', js); } catch (e) {
    const name = (/'([^']+)' has already been declared/.exec(e.message) || [])[1];                                     // the usual trouble in a shared scope
    const where = name ? mods.filter((f, i) => new RegExp('^(const|let|var|function|class)\\s+([^=]*[\\s,])?' + name.replace(/\$/g, '\\$') + '\\b', 'm').test(texts[i])) : [];
    throw new Error('the modules do not fit together: ' + e.message + (where.length ? ' (in ' + where.join(' and ') + ')' : ''));
  }
  const api = run(win, doc, store, function () {}, () => 0);
  api.STALE = stale;
  api.TEXTS = {}; mods.forEach((f, i) => { api.TEXTS[f] = texts[i]; });
  return api;
};
