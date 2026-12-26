// ---------------------------------------------------------------------------
// FEED levels. He is inside the screen and the endless scroll falls on him:
// move, catch what is true, flag what is false with B before it bites. Three
// scrolls, then the one post the story is about. stepFeed is a pure function of
// its state (world units), so the test bots can replay it; everything after it
// is only for show. Three looks: 'market' (glossy listings), 'wire' (telex) and
// 'log' (green-bar printouts from a records cellar).
// ---------------------------------------------------------------------------
const FEED_W = 64, FEED_H = 20, FEED_Y = 132, FEED_REACH = 12;       // world units: a card, the catching line, his reach
const FEED_OY = -12, FEED_FLOOR = 300;                               // px: the glass floor lies 20 px above the bottom edge
const FEED_TOP = 42, FEED_TOPU = (FEED_TOP - FEED_OY) / S;           // the bar the cards slide out from under: px, and the same height in world units
const FEED_GAP = 6, FEED_BEAT = 1.1;                                 // clear columns beside a fact or the prize; seconds that must lie between it and a card above or below it
const MA_DT = 1 / 60;

// ---- the rules -------------------------------------------------------------------
function feedRng(st) {
  st.seed = (st.seed + 0x6D2B79F5) | 0;
  let t = Math.imul(st.seed ^ (st.seed >>> 15), 1 | st.seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function newFeedState(def, hero, seed) {
  return {
    t: 0, seed: seed | 0, wave: 0, waveT: 0, phase: 'wave', spawnT: 0.3, rest: 1.7, hush: 0, said: -1, combo: 0, best: 0,
    p: { x: VW / 2, hp: hero.hp, maxHp: hero.hp, inv: 0, cd: 0, face: 1, frenzy: 0, pt: false, moving: 0 },
    speed: hero.speed, tossCd: hero.tossCd, items: [], flags: [],
    score: 0, kos: 0, deaths: 0, hits: 0, done: false, sim: false, ev: [],
    facts: (def.facts || []).slice(), tries: {}, got: {}, prizeOut: false, misses: 0,
  };
}
function emitF(st, name, x, y, extra, more) { if (!st.sim) st.ev.push([name, x, y, extra, more]); }

// Every card falls at a steady speed, so the moment one appears it is known whether two of them will ever get in each
// other's way: sharing columns, one covers the other on the way down, or both reach his hands within `beat` seconds.
function feedMeets(a, b, beat) {
  if (a.x >= b.x + b.w + FEED_GAP || b.x >= a.x + a.w + FEED_GAP) return false;
  const line = FEED_Y + 2, ta = (line - a.h - a.y) / a.v, tb = (line - b.h - b.y) / b.v;
  if (Math.abs(ta - tb) < beat) return true;
  const end = Math.max(0, Math.min((FEED_Y + 16 - a.y) / a.v, (FEED_Y + 16 - b.y) / b.v)), d0 = a.y - b.y, d1 = d0 + (a.v - b.v) * end;
  return (d0 > 0) !== (d1 > 0) || (d0 > -a.h - 3 && d0 < b.h + 3) || (d1 > -a.h - 3 && d1 < b.h + 3);
}
function feedBig(it) { return it.kind === 'fact' || it.kind === 'prize'; }
// 2: it would hide or crowd a fact or the prize (never allowed). 1: it would cover an ordinary card. 0: all clear.
function feedClash(st, it) {
  let worst = 0;
  for (let i = 0; i < st.items.length; i++) {
    const o = st.items[i];
    if (feedBig(it) || feedBig(o)) { if (feedMeets(it, o, FEED_BEAT)) return 2; } else if (!worst && feedMeets(it, o, 0)) worst = 1;
  }
  return worst;
}
// Puts a new card where it may fall. False when there is no such place right now: the caller waits a moment.
function feedPlace(st, it) {
  const span = VW - it.w - 8;
  let x = -1;
  for (let k = 0; k < 8; k++) {
    it.x = 4 + Math.floor(feedRng(st) * span);
    const c = feedClash(st, it);
    if (c === 0) return true;
    if (c === 1 && x < 0) x = it.x;
  }
  for (let k = 0, n = Math.floor(span / 4) + 1, from = Math.floor(feedRng(st) * n); x < 0 && k < n; k++) { it.x = 4 + ((from + k) % n) * 4; if (feedClash(st, it) < 2) x = it.x; }
  it.x = x;
  return x >= 0;
}
function feedSpawn(st, def, kind, label) {                            // the new card, or null when nothing may fall yet
  const cfg = def.feed, w = cfg.waves[Math.min(st.wave, cfg.waves.length - 1)], prize = kind === 'prize', ch = prize ? 28 : FEED_H;
  const it = { kind: kind, label: label || '', x: 4, y: -ch - 2, w: prize ? 104 : (kind === 'cocoa' || kind === 'yarn' ? 24 : FEED_W), h: ch,
    v: prize ? 22 : (kind === 'fact' ? w.speed * 0.85 : w.speed * (0.9 + feedRng(st) * 0.3)), fact: null, t: 0 };
  if (prize) {                                                        // to one side, so the fakes have room beside it
    const left = feedRng(st) < 0.5, off = 8 + Math.round(feedRng(st) * 28);
    it.x = left ? off : VW - it.w - off;
    if (feedClash(st, it) === 2) { it.x = VW - it.w - it.x; if (feedClash(st, it) === 2) return null; }
  } else if (!feedPlace(st, it)) return null;
  st.items.push(it);
  return it;
}
// A label at random. With `deal: true` in the pack they come in the order they stand there, so that nobody sees one six times and another never.
function pickLabel(st, list, cfg) {
  const r = Math.floor(feedRng(st) * list.length) % list.length;
  if (!cfg.deal) return list[r];
  const k = list === cfg.junk ? 'dealJ' : 'dealS', n = st[k] || 0;
  st[k] = n + 1;
  return list[n % list.length];
}

function stepFeed(def, st, inp, dt) {
  const cfg = def.feed, p = st.p;
  st.t += dt;
  if (st.done) return;
  const want = (inp.r ? 1 : 0) - (inp.l ? 1 : 0);
  p.x = clamp(p.x + want * 132 * st.speed * (p.frenzy > 0 ? 1.2 : 1) * dt, 10, VW - 10);
  if (want) p.face = want;
  p.moving = want;
  if (p.inv > 0) p.inv -= dt;
  if (p.cd > 0) p.cd -= dt;
  if (p.frenzy > 0) p.frenzy -= dt;
  const tp = inp.t && !p.pt; p.pt = !!inp.t;
  if (tp && p.cd <= 0) { st.flags.push({ x: p.x, y: FEED_Y - 4 }); p.cd = st.tossCd * 1.4; emitF(st, 'toss', p.x, FEED_Y); }
  if (st.rest > 0) st.rest -= dt;

  // the scrolls, then the post itself
  if (st.phase === 'wave') {
    const w = cfg.waves[st.wave];
    if (st.said !== st.wave) { st.said = st.wave; emitF(st, 'wave', 0, 0, st.wave); if (cfg.thoughts[st.wave]) emitF(st, 'thought', 0, 0, st.wave); }
    if (st.rest <= 0) st.waveT += dt;
    const fi = st.facts[st.wave];
    if (fi !== undefined && !st.got[fi]) {                            // one true detail per scroll, with one second chance
      const tries = st.tries[fi] || 0;
      if ((tries === 0 && st.waveT > w.dur * 0.42) || (tries === 1 && st.waveT > w.dur * 0.78 && !st.items.some((it) => it.kind === 'fact'))) {
        const it = feedSpawn(st, def, 'fact', cfg.factLabel || 'TRUE|DETAIL');
        if (it) { it.fact = fi; st.tries[fi] = tries + 1; }
      }
    }
    if (st.waveT < w.dur && st.rest <= 0) {
      st.spawnT -= dt;
      if (st.spawnT <= 0) {
        st.spawnT = w.every * (0.8 + feedRng(st) * 0.4);
        const r = feedRng(st);
        const it = r < 0.05 && p.hp < p.maxHp ? feedSpawn(st, def, 'cocoa', 'COCOA') : (r < 0.08 && st.wave > 0 ? feedSpawn(st, def, 'yarn', 'YARN')
          : (r < 0.52 ? feedSpawn(st, def, 'scam', pickLabel(st, cfg.scams, cfg)) : feedSpawn(st, def, 'junk', pickLabel(st, cfg.junk, cfg))));
        if (!it) st.spawnT = 0.2;
      }
    } else if (st.waveT >= w.dur && !st.items.some((it) => it.kind === 'fact')) {
      st.wave++; st.waveT = 0; st.spawnT = 0.5; st.rest = 1.9;
      if (st.wave >= cfg.waves.length) {
        st.phase = 'prize'; st.wave = cfg.waves.length - 1; st.hush = 1.5; st.rest = 0; st.spawnT = 2.6;
        emitF(st, 'hush', 0, 0); emitF(st, 'thought', 0, 0, cfg.waves.length);
      }
    }
  } else if (st.hush > 0) {                                           // everything slows; then the rest of the feed goes dark
    st.hush -= dt;
    if (st.hush <= 0) { const old = st.items; st.items = []; st.flags = []; emitF(st, 'sweep', 0, 0, old); }
  } else {
    if (!st.prizeOut && st.rest <= 0) {
      const it = feedSpawn(st, def, 'prize', cfg.prize.join('|'));
      if (it) { st.prizeOut = true; emitF(st, 'prizeIn', it.x + it.w / 2, 0); }
    }
    st.spawnT -= dt;
    if (st.spawnT <= 0) { st.spawnT = 1.5 + feedRng(st) * 0.6; if (!feedSpawn(st, def, 'scam', pickLabel(st, cfg.scams, cfg))) st.spawnT = 0.2; }
  }

  // cards fall; he meets them at the bottom
  const keep = [], slow = st.hush > 0 ? 0.2 : 1;
  for (let i = 0; i < st.items.length; i++) {
    const it = st.items[i];
    it.y += it.v * slow * dt; it.t += dt;
    const caught = it.y + it.h >= FEED_Y + 2 && it.y <= FEED_Y + 14 && it.x < p.x + FEED_REACH && it.x + it.w > p.x - FEED_REACH;
    if (caught) {
      const cx = Math.round(it.x + it.w / 2);
      if (it.kind === 'scam') {
        if (p.inv > 0) { keep.push(it); continue; }
        p.hp--; p.inv = 1.2; st.hits++; st.combo = 0; emitF(st, 'hurt', cx, it.y, it);
      } else if (it.kind === 'junk') { if (cfg.popReal) st.score += 20; else { st.score = Math.max(0, st.score - 20); st.combo = 0; } emitF(st, 'junk', cx, it.y, it); }          // popReal: here the grey ones are true as well
      else if (it.kind === 'fact') { st.got[it.fact] = true; st.score += 300; st.combo++; emitF(st, 'fact', cx, it.y, it.fact, it); }
      else if (it.kind === 'cocoa') { p.hp = Math.min(p.maxHp, p.hp + 2); emitF(st, 'cocoa', cx, it.y); }
      else if (it.kind === 'yarn') { p.frenzy = 6; emitF(st, 'frenzy', cx, it.y); }
      else if (it.kind === 'prize') { st.score += 1000; st.done = true; emitF(st, 'prize', cx, it.y, it); }
      st.best = Math.max(st.best, st.combo);
      continue;
    }
    if (it.y > VH + 2) {
      if (it.kind === 'prize') { st.prizeOut = false; st.misses++; st.rest = 1; emitF(st, 'miss', 0, 0); }
      continue;
    }
    keep.push(it);
  }
  st.items = keep;

  // flags fly up and hit the first card in their way
  const flags = [];
  for (let i = 0; i < st.flags.length; i++) {
    const f = st.flags[i];
    f.y -= 230 * dt;
    let hit = -1;
    for (let k = 0; k < st.items.length; k++) {
      const it = st.items[k];
      if (f.x >= it.x && f.x <= it.x + it.w && f.y <= it.y + it.h && f.y >= it.y - 4) { hit = k; break; }
    }
    if (hit >= 0) {
      const it = st.items[hit], cx = Math.round(it.x + it.w / 2);
      if (it.kind === 'scam') {
        const pts = 150 + 25 * Math.min(6, st.combo);
        st.items.splice(hit, 1); st.kos++; st.combo++; st.best = Math.max(st.best, st.combo); st.score += pts;
        emitF(st, 'flagged', cx, it.y, it, pts);
        if (p.frenzy <= 0) continue;
      } else if (it.kind === 'junk') { st.items.splice(hit, 1); st.combo = 0; st.score = Math.max(0, st.score - 40); emitF(st, 'falseflag', cx, it.y, it); continue; }
    }
    if (f.y > FEED_TOPU) flags.push(f);                               // nothing is flagged that cannot be seen yet
  }
  st.flags = flags;

  if (p.hp <= 0) {                                                    // wiped out: this scroll starts over, found facts stay found
    st.deaths++; st.combo = 0; p.hp = p.maxHp; p.inv = 2.4; st.items = []; st.flags = []; st.rest = 1.9; st.spawnT = 0.4;
    if (st.phase === 'wave') { st.waveT = 0; st.facts.forEach((k) => { if (!st.got[k]) st.tries[k] = 0; }); } else { st.prizeOut = false; st.hush = 0; st.spawnT = 3; }
    emitF(st, 'die', p.x, FEED_Y);
  }
}
HOOKS.newFeedState = newFeedState; HOOKS.stepFeed = stepFeed; HOOKS.maText = { txtW: txtW, wrapTxt: wrapTxt };

// ---- bits every mode of mine shares ------------------------------------------------
// Pictures first: a scene waits on its loading line until everything it draws has arrived.
function maReady(sc) { if (!sc.ok) sc.ok = Assets.ready(sc.need); return sc.ok; }
function maFrozen(dt) { if (G.stop <= 0) return false; G.stop = Math.max(0, G.stop - dt); return true; }      // hit-stop
function maPaused(st) {
  if (G.press.start && !st.done) { G.paused = !G.paused; sfx('move'); }
  if (Sound.lowpass) Sound.lowpass(G.paused);
  return G.paused;
}
function maPops() { return typeof Pops === 'function' ? new Pops() : Pops; }
function maBlink(hz) { return ((G.t * hz) | 0) % 2 === 0; }
function maFactsFound(def) { return (def.facts || []).filter((k) => factFound(k)).length; }
function maFinish(sc) {
  const r = G.run, st = sc.st;
  if (Sound.lowpass) Sound.lowpass(false);
  Sound.rate = 1;
  r.deaths += st.deaths; r.kos += st.kos; r.hits += st.hits; r.time += sc.time; r.score += st.score;
  nextLevel(sc.i);
}
function maClearStep(sc, dt) {                                         // the end card; its stamp lands with a thud
  const was = sc.cleared;
  sc.cleared += dt;
  if (was < CLEAR_HIT && sc.cleared >= CLEAR_HIT) { sfx('stamp'); kick(5, 0.2); }
}
function maThink(sc, k, face) {                                       // his k-th thought of this level, spoken
  const th = sc.cfg.thoughts || [];
  if (th[k]) sc.cap = new Caption(th[k], face || 'suspicious', 'l' + sc.i + 't' + k);
}
// A soft column of light, dithered, made once per size and colour.
const MA_BEAM = {};
function maBeam(w, h, col, up) {
  const key = w + 'x' + h + col + (up ? 'u' : '');
  if (MA_BEAM[key]) return MA_BEAM[key];
  const c = makeCanvas(w, h), g = c.getContext('2d'), im = g.createImageData(w, h), d = im.data, q = hexRgb(col);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const fy = up ? y / h : 1 - y / h, ex = 1 - Math.abs((x + 0.5) / w * 2 - 1), f = fy * fy * Math.min(1, ex * 2.4) * 8;
    const b = Math.floor(f), v = Math.min(8, b + ((f - b) * 16 > LDITHER[(x & 3) + ((y & 3) << 2)] ? 1 : 0)) / 8, i = (y * w + x) * 4;
    d[i] = q[0]; d[i + 1] = q[1]; d[i + 2] = q[2]; d[i + 3] = v * 255;
  }
  g.putImageData(im, 0, 0);
  return (MA_BEAM[key] = c);
}
// The light covers the whole glass, whatever the shake is doing.
function maLightEnd(g) { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); Light.end(g); g.restore(); }
function maPrompt(g, k, word, x, y, lit) {                            // a control hint on its own dark plate, centred. lit: now is the moment
  const w = 16 + 5 + txtW(word, 'ui') + 14, x0 = Math.round(x - w / 2), c = k === 'A' ? '#ff5a6c' : '#fff1c9';
  if (lit) glow(g, x, y + 8, 46, c, 0.5);
  g.fillStyle = lit ? '#1b1430' : 'rgba(6,5,14,.8)'; g.fillRect(x0, y - 3, w, 22); g.fillRect(x0 - 1, y - 2, w + 2, 20);
  if (lit) { R(g, x0, y - 4, w, 1, c); R(g, x0, y + 19, w, 1, c); R(g, x0 - 2, y - 2, 1, 20, c); R(g, x0 + w + 1, y - 2, 1, 20, c); }
  prompts(g, [[k, word]], x, y, 'c', lit ? '#ffffff' : PAPER);
}
function maAdd(g, a, fn) { const op = g.globalCompositeOperation, ga = g.globalAlpha; g.globalCompositeOperation = 'lighter'; g.globalAlpha = Math.min(1, a); fn(); g.globalCompositeOperation = op; g.globalAlpha = ga; }
// Pieces of a picture flying apart: a card, a sheet of paper.
function maShatter(list, c, x, y, o) {
  const q = o || {}, s = q.size || 8, n = Math.ceil(c.width / s), m = Math.ceil(c.height / s);
  if (list.length > 380) list.splice(0, list.length - 200);
  for (let r = 0; r < m; r++) for (let k = 0; k < n; k++) {
    const h = hash01(k * 31 + r * 17 + c.width), h2 = hash01(k * 13 + r * 71 + 5);
    list.push({ c: c, sx: k * s, sy: r * s, s: s, x: x + k * s, y: y + r * s, vx: (k - n / 2) * (q.spread || 13) + (h - 0.5) * 90 + (q.vx || 0), vy: (r - m / 2) * 16 - 60 - h2 * 110 + (q.vy || 0), t: -h * 0.05, l: 0.45 + h2 * 0.4, g: q.g === undefined ? 460 : q.g });
  }
}
function maStepBits(list, dt) {
  let k = 0;
  for (let i = 0; i < list.length; i++) { const b = list[i]; b.t += dt; if (b.t >= b.l) continue; if (b.t > 0) { b.vy += b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; } list[k++] = b; }
  list.length = k;
}
function maDrawBits(g, list) {
  for (let i = 0; i < list.length; i++) {
    const b = list[i], k = clamp(b.t / b.l, 0, 1), s = Math.max(2, Math.round(b.s * (1 - k * 0.6)));
    g.drawImage(b.c, b.sx, b.sy, b.s, b.s, Math.round(b.x), Math.round(b.y), s, s);
  }
}

// ---- cards -----------------------------------------------------------------------
// Which painted thumbnail goes with a label. First match wins; anything unknown gets a stand-in of its kind.
const FEED_ICONS = {
  market: { sheet: 'thumbs_ep3', fact: 'lens', scam: ['ufo', 'coin', 'map', 'alien'], junk: ['toaster', 'tv', 'gnome', 'couch', 'lamp'], words: [
    ['console', /PS ?\d|XBOX|CONSOLE|GAME/], ['phone', /PHONE|TABLET/], ['treadmill', /TREAD|GYM|ELLIPT|WEIGHT/], ['tire', /TIRE|TYRE|RIMS|HUBCAP/], ['fishtank', /FISH|TANK|AQUA/],
    ['gold', /GOLD|BULLION/], ['moonrock', /ROCK|METEOR|DUST|CRATER|CHEESE/], ['watch', /WATCH|ROLEX|CLOCK/], ['coin', /COIN|CRYPTO|NFT|CASH|MONEY|LOTTO/], ['jetpack', /JET|ROCKET|THRUST|BOOSTER/],
    ['raygun', /\bRAY|LASER|BLASTER|\bGUN/], ['alien', /ALIEN|MARTIAN|\bEGG|SPECIMEN/], ['ufo', /UFO|SAUCER|SPACESHIP|\bORB|PROBE/], ['helmet', /HELMET|SUIT|ASTRO|NASA|VISOR/], ['map', /\bMAP|TREASURE|DEED|ACRE|\bLOT\b/],
    ['couch', /COUCH|SOFA|CHAIR|FUTON|BED\b|DESK/], ['lamp', /LAMP|LIGHT/], ['bike', /BIKE|SCOOTER|TRIKE/], ['cables', /CABLE|CORD|WIRES|CHARGER|ROPE|HOSE/], ['toaster', /TOAST|BREAD|OVEN|MICROWAVE|FRYER|BLENDER/],
    ['guitar', /GUITAR|DRUM|BANJO|PIANO|UKULELE/], ['tv', /\bTV|MONITOR|VCR|SCREEN|RADIO/], ['gnome', /GNOME|LAWN|GARDEN|STATUE|DOLL/]] },
  wire: { sheet: 'thumbs_ep4', fact: 'mic', scam: ['censored', 'siren', 'cloud', 'gasmask'], junk: ['news', 'dice', 'umbrella', 'quiz'], words: [
    ['gasmask', /MASK|HAZMAT/], ['cloud', /CLOUD|FALLOUT|\bGAS\b|SMOKE|HAZE|PLUME/], ['pills', /IODINE|PILL|VITAMIN/], ['tower', /REACTOR|TOWER|MELT|\bCORE|COOLING/], ['globe', /SNOW|GLOW|GREEN/],
    ['burntmap', /CITY|ERASED|TOWN|CRATER|VANISH/], ['map', /\bMAP/], ['bomb', /BOMB|TEST|NUKE|BLAST|WARHEAD|BOOM|MISSILE/], ['censored', /COVER|SECRET|FILE|LEAK|MEMO|REDACT|THEY LIED/], ['siren', /SIREN|ALARM|ALERT|EVAC|PANIC/],
    ['fish', /FISH|MUTANT|COW|EYES|FROG/], ['barrel', /BARREL|GOO|SLUDGE|WASTE|WATER/], ['hatch', /TUNNEL|HATCH|DOOR|BUNKER|VAULT|\bBASE/], ['cat', /\bCAT|KITTEN|\bDOG|\bPET/], ['soup', /SOUP|RECIPE|LUNCH|CHILI|STEW|CASSEROLE|\bPIE/],
    ['ball', /SPORT|SOCCER|GOAL|SCORE|HOCKEY|\bCUP|MATCH|LEAGUE/], ['cold', /WEATHER|COLD|FROST|\bTEMP/], ['traffic', /TRAFFIC|ROAD|DETOUR/], ['socks', /SOCK|SWEATER|SALE|MITTEN/], ['quiz', /QUIZ|POLL|SURVEY|\bLIST/],
    ['news', /CROSSWORD|HOROSCOPE|SUDOKU|COMIC|PUZZLE|OBIT/], ['dice', /LOTTO|LOTTERY|DICE|BINGO|ODDS|CASINO|WINNER/], ['cactus', /CACTUS|GARDEN|TOMATO|FLOWER|PLANT/], ['umbrella', /RAIN|UMBRELLA|DRIZZLE/]] },
  log: { sheet: 'thumbs_ep10', fact: 'stamp', scam: ['eye', 'bulb', 'hat'], junk: ['pile', 'folder', 'keys'], words: [
    ['soup', /SOUP/], ['robe', /ROBE/], ['hat', /\bHAT|TIN\b/], ['eye', /KNOWS|SEES|STARES/], ['moon', /QUIET|NIGHT|SLEEP/], ['slipper', /SLIPPER|SOCK/], ['dish', /DISH|SIGNAL/], ['clock', /UP AT|\bLATE|CLOCK/], ['foil', /FOIL/], ['abacus', /COUNT/],
    ['radio', /\bHUM|RADIO|NOISE/], ['heart', /MISS|LOVE|CARE/], ['bulb', /GENIUS|SMART|IDEA/], ['keys', /ASDF|TYPO|QWERTY/], ['ask', /IDK|WHY|\?/], ['lock', /NUNYA|NONE|PRIVATE/], ['duck', /LOL|HAHA/], ['lens', /NOSEY|LOOK/],
    ['binocs', /SNOOP|FISHING/], ['mug', /WORK|SHIFT/], ['cat', /CURIOUS/], ['gavel', /BECAUSE|SAID SO/], ['pile', /OTHER|INFO/], ['folder', /\b\d\d+\b/], ['zero', /\b0\b/], ['one', /\b1\b/], ['plate', /PLATE|\bCAR\b/]] },
};
function feedIcon(skin, kind, label) {
  const F = FEED_ICONS[skin];
  if (kind === 'fact') return F.fact;
  const l = label.replace('|', ' '), m = F.words.find((w) => w[1].test(l));
  if (m) return m[0];
  let h = 7;
  for (let i = 0; i < l.length; i++) h = (h * 33 + l.charCodeAt(i)) | 0;
  const pool = F[kind] || F.junk;
  return pool[Math.abs(h) % pool.length];
}
const FEED_INKS = {
  market: { junk: ['#d6e0f3', '#a9bbdd', '#7f97c6', '#3a5590', '#7086b4', '#3d5488'], scam: ['#f6dbe8', '#e3a5c5', '#ff2f8a', '#c4125c', '#8a1a6a', '#3c0c3c'], fact: ['#fbf0c8', '#eec766', '#ffd35a', '#1f6a3c', '#f0b23a', '#8a4f12'] },
  wire: { junk: ['#c9bca0', '#a5977a', '#7d6f58', '#6d5a4a', '#8d7f68', '#5c5042'], scam: ['#e3d5b4', '#c9b388', '#ff2f6a', '#b3142e', '#a88a72', '#4a1420'], fact: ['#f8edcb', '#e6cf95', '#ffd35a', '#1f6b43', '#dcb35a', '#6a4a1a'] },
  log: { junk: ['#c3cbb8', '#a3bb9f', '#83997f', '#3b4a41', '#a9baa4', '#8ba088'], scam: ['#fbeef0', '#f7b9cd', '#ff2f6a', '#c40f45', '#c2688a', '#4a1028'], fact: ['#fdf3cd', '#f0d27c', '#ffd35a', '#1f6b43', '#e6b84a', '#7a541a'] },
};
const FEED_CARD_W = 134, FEED_CARD_H = 46;                            // px; the card overhangs its hitbox by 3
function feedThumb(g, skin, part, x, y, w, h, kind) {
  const I = part === 'grin' ? FEED_INKS.market.scam : FEED_INKS[skin][kind];
  for (let r = 0; r < h; r += 2) R(g, x, y + r, w, 2, r / h < 0.35 ? I[4] : (r / h < 0.7 ? mixHex(I[4], I[5], 0.45) : I[5]));
  if (kind !== 'junk') {                                              // a cheap sunburst behind anything that wants attention
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.globalAlpha = 0.28; g.fillStyle = I[2];
    for (let a = 0; a < 8; a++) { const t = a * 0.785 + 0.2; g.beginPath(); g.moveTo(x + w / 2, y + h / 2); g.lineTo(x + w / 2 + Math.cos(t) * 40, y + h / 2 + Math.sin(t) * 40); g.lineTo(x + w / 2 + Math.cos(t + 0.34) * 40, y + h / 2 + Math.sin(t + 0.34) * 40); g.fill(); }
    g.restore();
  }
  drawPart(g, FEED_ICONS[skin].sheet, part, x + (w >> 1), y + (h >> 1));
  if (skin === 'wire' && part !== 'grin') feedHalftone(g, x, y, w, h);
  if (skin === 'log' && kind === 'junk') feedPrint(g, x, y, w, h);
  R(g, x, y, w, 1, 'rgba(255,255,255,.4)'); R(g, x, y + h - 1, w, 1, 'rgba(0,0,0,.45)');
}
function mixHex(a, b, k) { const p = hexRgb(a), q = hexRgb(b); return '#' + [0, 1, 2].map((i) => ('0' + Math.round(lerp(p[i], q[i], k)).toString(16)).slice(-2)).join(''); }
// Newsprint: four inks in an ordered screen, with red kept as a second plate.
function feedHalftone(g, x, y, w, h) {
  let im;
  try { im = g.getImageData(x, y, w, h); } catch (err) { return; }
  const d = im.data, inks = [[26, 18, 22], [98, 74, 66], [176, 152, 122], [242, 230, 204]], red = [[74, 12, 24], [196, 34, 54]];
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const k = (j * w + i) * 4, r = d[k], v = (r * 0.36 + d[k + 1] * 0.52 + d[k + 2] * 0.12) / 255 * 1.22 * 3, b = Math.floor(v);
    const n = clamp(b + ((v - b) * 16 > LDITHER[(i & 3) + ((j & 3) << 2)] ? 1 : 0), 0, 3), hot = r > 120 && r > d[k + 1] * 1.9 && r > d[k + 2] * 1.5;
    const c = hot ? red[n > 0 ? 1 : 0] : inks[n];
    d[k] = c[0]; d[k + 1] = c[1]; d[k + 2] = c[2];
  }
  g.putImageData(im, x, y);
}
// What a line printer makes of a picture: one ribbon, four strengths. Only what is really in the log is printed; the fakes and the facts are in colour.
function feedPrint(g, x, y, w, h) {
  let im;
  try { im = g.getImageData(x, y, w, h); } catch (err) { return; }
  const d = im.data, inks = [[38, 52, 45], [86, 108, 94], [134, 156, 134], [190, 203, 180]];
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const k = (j * w + i) * 4, v = clamp((d[k] * 0.3 + d[k + 1] * 0.56 + d[k + 2] * 0.14) / 255 * 1.16, 0, 1) * 3, b = Math.floor(v), c = inks[clamp(b + ((v - b) * 16 > LDITHER[(i & 3) + ((j & 3) << 2)] ? 1 : 0), 0, 3)];
    d[k] = c[0]; d[k + 1] = c[1]; d[k + 2] = c[2];
  }
  g.putImageData(im, x, y);
}
function feedPlate(g, w, h, I) {                                      // the glossy listing: clipped corners, three tones, a lit top edge
  R(g, 2, 0, w - 4, h, I[2]); R(g, 1, 1, w - 2, h - 2, I[2]); R(g, 0, 2, w, h - 4, I[2]);
  R(g, 2, 1, w - 4, h - 2, I[0]); R(g, 1, 2, w - 2, h - 4, I[0]);
  R(g, 1, Math.round(h * 0.55), w - 2, Math.round(h * 0.45) - 2, mixHex(I[0], I[1], 0.5)); R(g, 2, h - 8, w - 4, 6, I[1]); R(g, 2, 1, w - 4, 1, mixHex(I[0], '#ffffff', 0.6));
}
function feedStrip(g, w, h, I, seed) {                                // the telex: torn at both ends, punched along the top
  for (let y = 0; y < h; y++) {
    const a = hash01(seed + (y >> 1)) * 5 | 0, b = hash01(seed + 90 + (y >> 1)) * 5 | 0;
    R(g, a, y, w - a - b, 1, y < 2 ? mixHex(I[0], '#ffffff', 0.5) : (y > h - 3 ? I[1] : I[0])); R(g, a, y, 1, 1, I[1]); R(g, w - b - 1, y, 1, 1, I[2]);
  }
  for (let x = 10; x < w - 8; x += 7) R(g, x, 3, 2, 2, I[1]);
}
const FEED_TRACTOR = 8;                                               // px: the strip with the sprocket holes, on either side
function feedFold(g, w, h, I) {                                       // the log: green-bar paper, punched along both sides, torn off at the folds
  const m = FEED_TRACTOR, white = mixHex(I[0], '#ffffff', 0.55), band = Math.round(h / 5);
  R(g, 0, 0, w, h, I[0]);
  for (let y = band; y < h; y += band * 2) { R(g, m + 1, y, w - m * 2 - 2, Math.min(band, h - y), I[1]); R(g, m + 1, y, w - m * 2 - 2, 1, mixHex(I[1], I[2], 0.35)); }
  R(g, 0, 1, w, 1, white); R(g, 0, h - 3, w, 3, mixHex(I[0], I[2], 0.45)); R(g, m + 1, h - 3, w - m * 2 - 2, 3, mixHex(I[1], I[2], 0.5));
  R(g, 0, 0, 1, h, white); R(g, w - 1, 0, 1, h, mixHex(I[0], I[2], 0.6));
  for (let y = 1; y < h; y += 3) { R(g, m, y, 1, 2, I[2]); R(g, w - m - 1, y, 1, 2, I[2]); }                             // where the strips tear off
  for (let y = 5; y < h - 5; y += 8) for (let k = 0; k < 2; k++) { const x = k ? w - 6 : 2; g.clearRect(x, y, 4, 4); R(g, x, y, 1, 1, I[0]); R(g, x + 3, y, 1, 1, I[0]); R(g, x, y + 3, 1, 1, I[0]); R(g, x + 3, y + 3, 1, 1, I[0]); R(g, x + 1, y + 4, 2, 1, white); }
  for (let x = 1; x < w; x += 4) { g.clearRect(x, 0, 2, 1); g.clearRect(x, h - 1, 2, 1); }                               // the teeth of the fold
}
function feedCardArt(sc, kind, label) {                               // a finished card, kept: {c, hot, x} where hot is the unmasked version
  const key = kind + label;
  if (sc.cards[key]) return sc.cards[key];
  const skin = sc.skin, log = skin === 'log', I = FEED_INKS[skin][kind], w = FEED_CARD_W, h = FEED_CARD_H, part = feedIcon(skin, kind, label), l = label.split('|');
  const paint = (hot) => {
    const c = makeCanvas(w, h), g = c.getContext('2d'), tx = log ? 51 : 53;
    if (skin === 'wire') feedStrip(g, w, h, I, label.length * 13 + l[0].charCodeAt(0)); else if (log) feedFold(g, w, h, I); else feedPlate(g, w, h, I);
    const ty = skin === 'wire' ? 7 : 4;
    if (log) feedThumb(g, skin, hot ? 'grin' : part, 10, 4, 38, h - 9, kind); else feedThumb(g, skin, hot ? 'grin' : part, 5, ty, 44, h - ty - 4, kind);
    if (log) {                                                         // a form: what the field is called, and below it what somebody typed
      const field = /^(REASON|CASE NO\.)$/.test(l[0]), ink = kind === 'junk' ? '#2f3d35' : (kind === 'fact' ? '#1c1a10' : I[3]);
      if (field) txt(g, l[0], tx, 7, 'ui', kind === 'junk' ? '#5d6f61' : mixHex(I[3], I[0], 0.25)); else for (let k = 0; k < 2; k++) txt(g, l[0], tx + k, 8, 'mono', ink);
      const v = l[1] || '', air = txtW(v, 'mono', 1) <= 71 ? { sp: 1 } : NO_OPTS;       // struck twice, so the letters need air between them where there is room
      for (let k = 0; k < 2; k++) txt(g, v, tx + k, 25, 'mono', kind === 'fact' ? I[3] : ink, air);
    } else if (skin === 'wire') {
      R(g, tx, 8, 72, 1, I[2]);
      const ink = kind === 'junk' ? '#4a3f34' : '#1c1218';
      for (let k = 0; k < 2; k++) { txt(g, l[0], tx + k, 12, 'mono', ink); txt(g, l[1] || '', tx + k, 27, 'mono', I[3]); }        // struck twice, like a tired telex
    } else {
      const f0 = txtW(l[0], 'body') <= (kind === 'junk' ? 64 : 76) ? 'body' : 'ui', f1 = txtW(l[1] || '', 'body') <= 68 ? 'body' : 'ui', pw = Math.min(w - tx - 3, txtW(l[1] || '', f1) + 8), big = f1 === 'body', py = 22, ph = big ? 19 : 15;
      txt(g, l[0], tx, f0 === 'body' ? 4 : 7, f0, kind === 'junk' ? '#2c3a5e' : '#14122b');
      if (l[1]) { R(g, tx - 1, py, pw, ph, I[3]); R(g, tx - 1, py, pw, 1, mixHex(I[3], '#ffffff', 0.4)); R(g, tx - 2, py + 1, 1, ph - 2, I[3]); R(g, tx - 1 + pw, py + 1, 1, ph - 2, I[3]); txt(g, l[1], tx + 3, py + 2, f1, '#ffffff'); }
      if (tx + pw < w - 24) { R(g, tx + pw + 5, py + 4, Math.min(30, w - tx - pw - 12), 2, I[2]); R(g, tx + pw + 5, py + 10, Math.min(18, w - tx - pw - 16), 2, mixHex(I[2], I[0], 0.4)); }
      if (kind === 'junk') for (let k = 0; k < 3; k++) R(g, w - 14 + k * 4, 6, 2, 2, I[2]);
    }
    if (kind === 'scam') { const bx = log ? 8 : 2, by = ty - 3; R(g, bx, by, 10, 12, I[3]); R(g, bx - 1, by + 1, 12, 10, I[3]); R(g, bx + 4, by + 2, 2, 5, '#ffffff'); R(g, bx + 4, by + 8, 2, 2, '#ffffff'); }      // the badge sits on the picture, clear of the words
    return c;
  };
  const tone = (c, col) => { const o = makeCanvas(w, h), g = o.getContext('2d'); g.drawImage(c, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, w, h); return o; };
  const c = paint(false), a = { c: c, hot: kind === 'scam' ? paint(true) : c, white: tone(c, '#ffffff') };
  if (kind === 'scam') { a.red = tone(c, '#ff2f8a'); a.cyan = tone(c, '#38e0ff'); }
  return (sc.cards[key] = a);
}
function feedPrizeArt(sc) {
  if (sc.prizeC) return sc.prizeC;
  const w = 216, h = 64, c = makeCanvas(w, h), g = c.getContext('2d'), skin = sc.skin, I = FEED_INKS[skin].fact, l = sc.cfg.prize;
  if (skin === 'log') {                                              // his plate, and a number that is not in yet
    feedFold(g, w, h, I);
    R(g, 11, 5, 94, h - 11, '#0a1712'); R(g, 11, 5, 94, 2, '#1f4a38'); maAdd(g, 0.5, () => { g.drawImage(lightSprite(48, '#ffcf8a'), 10, 0, 96, 64); });
    drawPart(g, FEED_ICONS.log.sheet, 'plate_foil', 58, 32);
    txt(g, l[0], 110, 8, 'body', '#1c1a10'); txt(g, (l[1] || '').replace(/\d+/, '?'), 110, 29, 'ui', '#1f6b43');
    return (sc.prizeC = c);
  }
  if (skin === 'wire') feedStrip(g, w, h, I, 77); else feedPlate(g, w, h, I);
  R(g, 5, 7, 98, h - 13, '#120f24'); R(g, 5, 7, 98, 2, '#2f2a55');
  maAdd(g, 0.5, () => { g.drawImage(lightSprite(48, skin === 'wire' ? '#b9a88a' : '#5f9bff'), 6, 0, 96, 64); });
  drawPart(g, FEED_ICONS[skin].sheet, skin === 'wire' ? 'plane' : 'wheel', 54, 33);
  if (skin === 'wire') feedHalftone(g, 5, 9, 98, h - 15);
  const f = txtW(l[0], 'body') <= 104 ? 'body' : 'ui';
  txt(g, l[0], 109, 9, f, '#14122b'); txt(g, l[1] || '', 109, 29, txtW(l[1] || '', 'body') <= 100 ? 'body' : 'ui', skin === 'wire' ? '#b3202e' : '#d8196a');
  return (sc.prizeC = c);
}

// ---- the scene ---------------------------------------------------------------------
function feedSkin(def) { const c = def.feed; return c.skin || (/WIRE|NEWS|BULLETIN|TELEX/.test((c.title || '') + ' ' + (c.waveWord || '')) ? 'wire' : 'market'); }
LEVEL_MODES.feed = (i) => ['feed', new FeedScene(i)];
PAUSE_KEYS.feed = [['<>', 'CATCH WHAT IS TRUE'], ['B', 'FLAG THE FAKES']];
LEVEL_ASSETS.feed = (def) => { const s = feedSkin(def); return ['feed_' + s, FEED_ICONS[s].sheet]; };

function FeedScene(i) { this.i = i; }
FeedScene.prototype.enter = function () {
  this.def = levelDef(this.i); this.cfg = this.def.feed; this.skin = feedSkin(this.def);
  this.st = newFeedState(this.def, G.hero, (EPISODE.number * 7919 + this.i * 104729) | 0);
  this.need = levelAssets(this.i); Assets.need(this.need); this.ok = false;
  this.acc = 0; this.time = 0; this.endT = 0; this.card = null; this.cap = null; this.msg = null; this.banner = null; this.openT = 0; this.openF = null; this.reveal = 0;
  this.cards = {}; this.prizeC = null; this.bits = []; this.ghosts = []; this.ripples = []; this.pops = maPops(); this.scroll = 0; this.heat = 0; this.pose = null; this.bite = 0; this.dark = 0;
  this.hintT = 9; this.missed = false; this.jingled = false; this.cleared = 0;
  G.paused = false; this.mood();
  playSong(this.def.music || 'feed'); ambience(this.def.amb || null);
};
FeedScene.prototype.leave = function () { Sound.rate = 1; };
FeedScene.prototype.mood = function () {                              // the glass warms up scroll by scroll
  const n = this.cfg.waves.length - 1, h = this.st.phase === 'prize' ? 0.4 : this.st.wave / Math.max(1, n);
  this.hot = h;
  Post.set({ bloom: 0.17 + 0.1 * h, vignette: 0.42 + 0.12 * h, warp: 0.42 * h, sat: 1.04 + 0.08 * h, tint: [1 + 0.05 * h, 1 - 0.02 * h, 1 - 0.09 * h] });
  Sound.rate = 1 + 0.045 * (this.st.phase === 'prize' ? 1 : this.st.wave);
};
function feedPx(y) { return y * S + FEED_OY; }
FeedScene.prototype.ghost = function (it, mode, x) {                  // what is left of a card once the rules have taken it away
  const a = feedCardArt(this, it.kind, it.label);
  this.ghosts.push({ a: a, mode: mode, x: Math.round(it.x * S) - 3, y: Math.round(feedPx(it.y)) - 3, t: 0, dir: x || 1 });
};
FeedScene.prototype.onEvent = function (e) {
  const st = this.st, cfg = this.cfg, x = e[1] * S, y = feedPx(e[2]), pan = (x - W / 2) / W * 1.2;
  switch (e[0]) {
    case 'toss': sfx('toss', { pan: pan }); this.pose = { a: 'toss', t: 0, l: 0.17 }; break;
    case 'hurt': sfx('hurt', { pan: pan }); sfx('glitch', { vol: 0.7 }); kick(8, 0.35); hitStop(0.07); Post.glitch(0.9, 0.35); flash(PINK, 0.35, 0.18); this.bite = 0.42; this.pose = { a: 'hurt', t: 0, l: 0.4 };
      this.ghost(e[3], 'bite'); fx('blood', x, y + 30, { n: 14, col: [PINK, '#ffd0e6', '#a3185a'] }); this.pops.pop(x, y - 4, cfg.popHurt || 'SCAMMED!', PINK); break;
    case 'flagged': sfx('hit', { pan: pan }); if (st.combo > 2) sfx('combo', { rate: 0.94 + Math.min(8, st.combo) * 0.05, vol: 0.7 }); hitStop(0.035); kick(3, 0.14);
      this.ghost(e[3], 'flag'); this.pops.pop(x, y + 2, '+' + e[4], GOLD); this.hintT = Math.min(this.hintT, 2.5); break;
    case 'falseflag': sfx('bump'); this.ghost(e[3], 'drop', st.p.face); this.pops.pop(x, y + 4, cfg.popFalse || 'THAT WAS A COUCH. -40', '#c9d6f5'); break;
    case 'junk': if (cfg.popReal) { descSfx(['paper', 'page'], { pan: pan }); this.ghost(e[3], 'drop', st.p.face); this.pops.pop(x, y, cfg.popReal, '#cfe6c4'); break; }
      sfx('bump', { pan: pan }); kick(2, 0.1); this.ghost(e[3], 'drop', st.p.face); fx('dust', x, y + 40, { n: 6 }); this.pops.pop(x, y, '-20', '#c9d6f5'); break;
    case 'fact': sfx('clue'); sfx('heart', { vol: 0.6 }); flash(GOLD, 0.4, 0.2); kick(3, 0.18); this.openT = 0.0001; this.openF = { fact: e[3], x: x, y: y, a: feedCardArt(this, 'fact', e[4].label) }; this.pose = { a: 'win', t: 0, l: 0.6 };
      fx('gold', x, y + 20, { n: 22 }); fx('ring', x, y + 20, { r: 70, col: GOLD }); this.pops.pop(st.p.x * S, FEED_FLOOR - 66, '+300', GOLD); break;
    case 'cocoa': sfx('cocoa'); fx('smoke', x, y, { n: 5, col: ['#fff4e2', '#d9c0a0'] }); fx('star', x, y + 10, { n: 8, col: ['#fff4e2', AMBER] }); this.pops.pop(x, y, '+2', GREEN); break;
    case 'frenzy': sfx('frenzy'); Post.glitch(0.4, 0.3); this.msg = { text: 'I SEE IT. ALL OF IT.', t: 1.8 }; break;
    case 'hush': Sound.rate = 0.62; sfx('drop', { rate: 0.6 }); Post.set({ bloom: 0.2, vignette: 0.85, sat: 0.55 }); break;
    case 'sweep': this.drum(); e[3].forEach((it) => { if (it.kind !== 'cocoa' && it.kind !== 'yarn') this.ghost(it, 'sweep'); }); break;
    case 'prizeIn': if (st.misses || st.deaths) sfx('quake', { vol: 0.6 }); break;
    case 'miss': sfx('drop'); Post.glitch(0.7, 0.4); if (this.missed) this.msg = { text: 'REFRESH.', t: 1.2 }; else { this.missed = true; this.cap = new Caption(cfg.missThought || 'GONE. NO. REFRESH. IT IS STILL THERE.', 'alarmed'); } break;
    case 'prize': sfx('exit'); sfx('quake', { vol: 0.8 }); hitStop(0.14); kick(10, 0.5); flash('#ffffff', 0.85, 0.4); this.reveal = 0.0001; this.pose = { a: 'win', t: 0, l: 99 }; Sound.rate = 1;
      fx('gold', x, y + 20, { n: 60, pow: 1.7 }); fx('star', x, y + 20, { n: 30, pow: 1.6 }); fx('ring', x, y + 20, { r: 150 });
      st.items.forEach((it) => { if (it.kind === 'scam' || it.kind === 'junk') this.ghost(it, 'sweep'); }); st.items = []; break;
    case 'die': sfx('die'); kick(12, 0.6); Post.glitch(1, 0.7); flash(RED, 0.5, 0.4); this.pose = { a: 'die', t: 0, l: 1.5 }; this.msg = { text: 'THEY GOT ME. REFRESH.', t: 1.9 }; break;
    case 'wave': this.banner = { t: 0, n: e[3], typed: 0 }; if (e[3] > 0) sfx('select'); this.mood(); break;
    case 'thought': maThink(this, e[3], ['neutral', 'suspicious', 'alarmed', 'eureka'][Math.min(3, e[3])]); break;
    default: break;
  }
};
FeedScene.prototype.drum = function () { sfx('quake'); sfx('bosshit', { rate: 0.6 }); kick(9, 0.5); flash('#ffffff', 0.5, 0.25); Post.glitch(0.6, 0.3); this.mood(); this.found = 1.9; };
FeedScene.prototype.update = function (dt) {
  if (!maReady(this)) return;
  if (this.card) { if (!this.card.update(dt)) this.card = null; return; }
  const st = this.st;
  if (maPaused(st)) return;
  if (maFrozen(dt)) return;
  if (this.openT > 0) {                                               // the gold card swells and opens; then it is read
    this.openT += dt; FX.step(dt); maStepBits(this.bits, dt); this.pops.step(dt);
    if (this.openT > 0.55) { this.openT = 0; this.card = uncoverFact(this.openF.fact); }
    return;
  }
  this.acc = Math.min(this.acc + dt, 0.1);
  while (this.acc >= MA_DT - 1e-9) {
    this.acc -= MA_DT;
    stepFeed(this.def, st, G.inp, MA_DT);
    for (let k = 0; k < st.ev.length; k++) this.onEvent(st.ev[k]);
    st.ev.length = 0;
    if (!st.done) this.time += MA_DT;
    if (this.openT > 0 || G.stop > 0) { this.acc = 0; break; }
  }
  const slow = st.hush > 0 ? 0.2 : 1;
  this.scroll += dt * slow * (1 + this.hot * 0.9);
  this.heat += (this.hot - this.heat) * Math.min(1, dt * 1.5);
  this.dark += ((st.hush > 0 ? 0.75 : (st.phase === 'prize' && !st.done ? 0.42 : 0)) - this.dark) * Math.min(1, dt * 4);
  FX.step(dt); maStepBits(this.bits, dt); this.pops.step(dt); this.stepGhosts(dt);
  for (let k = 0; k < st.items.length; k++) {                          // what nobody caught hits the glass
    const it = st.items[k], big = it.kind === 'prize';
    if (it.land !== undefined || feedPx(it.y + it.h) < FEED_FLOOR - 1) continue;
    const cx = it.x * S + it.w;
    it.land = st.t; this.ripples.push({ x: cx, t: 0, w: it.w }); sfx(big ? 'stomp' : 'land', { vol: big ? 1 : 0.55, rate: big ? 0.7 : 0.8, pan: (cx - W / 2) / W });
    fx('dust', cx - it.w * 0.7, FEED_FLOOR, { n: big ? 9 : 4, dir: -1 }); fx('dust', cx + it.w * 0.7, FEED_FLOOR, { n: big ? 9 : 4, dir: 1 }); if (big) kick(6, 0.3);
  }
  this.ripples = this.ripples.filter((q) => { q.t += dt; return q.t < 0.5; });
  if (this.pose) { this.pose.t += dt; if (this.pose.t > this.pose.l) this.pose = null; }
  if (this.bite > 0) this.bite -= dt;
  if (this.hintT > 0 && st.rest <= 0) this.hintT -= dt;
  if (this.found > 0) this.found -= dt;
  if (this.msg) { this.msg.t -= dt; if (this.msg.t <= 0) this.msg = null; }
  if (this.banner) { const b = this.banner, was = b.typed; b.t += dt; b.typed = Math.min((this.cfg.search || '').length, Math.floor(b.t * 26)); if (b.typed > was) sfx('type'); if (b.t > 2) this.banner = null; }
  if (this.cap && !this.cap.update(dt)) this.cap = null;
  if (st.p.moving && ((G.t * 8) | 0) !== this.stepN) { this.stepN = (G.t * 8) | 0; if (this.stepN % 2) sfx('step_tile', { vol: 0.35 }); }
  if (this.heat > 0.7 && !REDUCED && ((G.t * 12) | 0) !== this.emN) { this.emN = (G.t * 12) | 0; fx('ember', hash01(this.emN) * W, FEED_FLOOR, { n: 1 }); }
  if (st.done) {
    this.endT += dt; this.reveal += dt;
    const late = this.skin === 'log' ? FEED_ZERO + 1.9 : 0;             // the log answers in its own time, and nobody plays a fanfare for it
    if (late) this.stepZero(dt);
    if (!this.jingled) { this.jingled = true; stopSong(); if (!late) playSong('clear'); }
    if (this.endT > (late || 1.9)) { if (late && !this.cleared) playSong('clear'); maClearStep(this, dt); }
    if (this.endT > 8 || (G.press.a && this.cleared > 1.2)) maFinish(this);
  }
};
// The log's own ending. His plate is found: light, gold, his arms are up. Then everything goes quiet, and the printer types the number.
const FEED_ZERO = 1.35;                                              // seconds after the catch: the first letter
FeedScene.prototype.stepZero = function (dt) {
  const t = this.reveal, was = t - dt, n = (this.cfg.prize[1] || '').length, at = (q) => was < q && t >= q;
  if (at(0.75)) { sfx('drop', { rate: 0.55, vol: 0.7 }); Post.set({ bloom: 0.14, vignette: 0.8, sat: 0.6 }); this.pose = { a: 'idle', t: 0, l: 99 }; if (typeof ambience === 'function') ambience(null); }
  for (let k = 0; k < n; k++) if (at(FEED_ZERO + k * 0.055)) sfx('type', { vol: 0.8, rate: k ? 1 : 0.8 });
  if (at(FEED_ZERO + n * 0.055 + 0.06)) { sfx('stamp', { vol: 0.5, rate: 0.7 }); kick(2, 0.12); }
};
FeedScene.prototype.stepGhosts = function (dt) {
  const L = this.ghosts;
  let k = 0;
  for (let i = 0; i < L.length; i++) {
    const q = L[i];
    q.t += dt;
    if (q.mode === 'flag' && q.t > 0.17) { sfx('poof'); maShatter(this.bits, q.a.hot, q.x, q.y, { size: 7 }); fx('spark', q.x + 67, q.y + 23, { n: 8 }); continue; }
    if (q.mode === 'sweep') { maShatter(this.bits, q.a.c, q.x, q.y, { g: -60 }); continue; }
    if (q.mode === 'bite' && q.t > 0.3) { maShatter(this.bits, q.a.hot, q.x, q.y); continue; }
    if (q.mode === 'drop' && q.t > 0.7) continue;
    L[k++] = q;
  }
  L.length = k;
};

// ---- the picture -------------------------------------------------------------------
// Older posts, long since scrolled past: small, dim, and falling at three depths behind the game.
FeedScene.prototype.makeMinis = function () {
  if (this.skin === 'log') { this.makeFolds(); return; }
  const wire = this.skin === 'wire', sheet = FEED_ICONS[this.skin].sheet, words = FEED_ICONS[this.skin].words;
  const size = wire ? [[8, 24], [15, 44], [28, 76]] : [[11, 14], [20, 26], [36, 47]], body = wire ? ['#7a3a30', '#96695a', '#8a7262'] : ['#38608d', '#3f5c8a', '#33415f'], ink = wire ? ['#481a18', '#4a2a24', '#30201c'] : ['#28486f', '#20365c', '#131b31'];
  this.minis = size.map((q, d) => [0, 1, 2, 3, 4, 5].map((k) => {
    const w = q[0], h = q[1], c = makeCanvas(w, h), g = c.getContext('2d');
    if (wire) {                                                        // a paper ribbon: it curls, so each row shifts, narrows and changes shade
      const amp = w * 0.24, pw = w - amp * 2;
      for (let y = 0; y < h; y++) {
        const a = y / h * (3.4 + k * 0.5) + k * 1.7, q = Math.max(2, Math.round(pw * (0.72 + 0.28 * Math.abs(Math.cos(a * 0.9))))), x = Math.round(w / 2 - q / 2 + Math.sin(a) * amp), lit = Math.cos(a) * 0.5 + 0.5;
        if (y > h - 5 && hash01(y * 5 + k) > 0.6) continue;
        R(g, x, y, q, 1, mixHex(ink[d], body[d], 0.35 + lit * 0.65)); if (y % 3 === 1 && y > 3 && y < h - 5 && q > 3) R(g, x + 1, y, Math.max(1, Math.round((q - 2) * (0.4 + hash01(k * 9 + y) * 0.6))), 1, ink[d]);
      }
    } else {
      R(g, 0, 0, w, h, body[d]); R(g, 0, 0, w, 1, mixHex(body[d], '#ffffff', 0.25));
      const th = Math.round(h * 0.6), im = Assets.flat(sheet, ink[d]), m = Assets.meta(sheet), p = m && m.parts[words[(k * 5 + d * 3) % words.length][0]];
      R(g, 1, 2, w - 2, th, mixHex(body[d], ink[d], 0.35));
      if (im && p) { const s = Math.min((w - 4) / p[2], (th - 2) / p[3]); g.drawImage(im, p[0], p[1], p[2], p[3], Math.round((w - p[2] * s) / 2), 2 + Math.round((th - p[3] * s) / 2), Math.round(p[2] * s), Math.round(p[3] * s)); }
      for (let y = th + 4; y < h - 1; y += 3) R(g, 2, y, Math.round((w - 4) * (0.5 + hash01(k + y) * 0.5)), d ? 2 : 1, ink[d]);
      if (d === 2) R(g, w - 6, 3, 3, 3, '#a03a62');
    }
    return c;
  }));
};
// The log's: pieces of fan-fold paper. Every page leans the other way, so the light changes at each fold.
FeedScene.prototype.makeFolds = function () {
  const size = [[9, 27, 9], [17, 48, 12], [30, 84, 21]], paper = ['#6d8a72', '#8ba58b', '#7f957f'], bar = ['#33604a', '#417a58', '#3a6a4e'], ink = ['#1d3a2e', '#22402f', '#1b3024'];
  this.minis = size.map((q, d) => [0, 1, 2, 3, 4, 5].map((k) => {
    const w = q[0], h = q[1] - (k % 3) * q[2] * (d ? 1 : 0) / 1, c = makeCanvas(w, q[1]), g = c.getContext('2d'), lean = Math.max(1, Math.round(w * 0.13)), b = d === 0 ? 2 : (d === 1 ? 3 : 4);
    for (let y = 0; y < h; y++) {
      const page = Math.floor(y / q[2]) + k, f = (y % q[2]) / q[2], up = page % 2, x = Math.round((up ? 1 - f : f) * lean), pw = w - lean, dark = up ? 0.42 : 0.04, green = Math.floor(y / b) % 2;
      R(g, x, y, pw, 1, mixHex(green ? bar[d] : paper[d], ink[d], dark + f * 0.14));
      if (d && !green && y % b === 1 && hash01(k * 31 + y) > 0.2) R(g, x + 3, y, Math.round((pw - 7) * (0.35 + hash01(k * 9 + y) * 0.6)), 1, mixHex(ink[d], paper[d], 0.2 + dark * 0.3));
      if (d) { R(g, x, y, 1, 1, mixHex(paper[d], ink[d], dark * 0.6)); if (y % 3 === 1) { R(g, x + 1, y, 1, 1, '#07100c'); R(g, x + pw - 2, y, 1, 1, '#07100c'); } }
      if (y % q[2] === 0 && y) R(g, x, y, pw, 1, mixHex(paper[d], ink[d], 0.7));
    }
    return c;
  }));
};
FeedScene.prototype.drawDeep = function (g) {
  const wire = this.skin === 'wire', log = this.skin === 'log', bg = 'feed_' + this.skin, im = Assets.img(bg), t = this.scroll, m = Assets.meta(bg), leds = (m && m.leds) || [];
  if (!im) { R(g, 0, 0, W, H, log ? '#06120e' : (wire ? '#1a0a0a' : '#0b1a30')); return; }
  g.drawImage(im, 0, 0);
  for (let i = 0; i < leds.length; i++) if (!REDUCED && hash01(i * 7 + Math.floor(G.t * (1.4 + hash01(i) * 3) + i) * 13) > 0.7) R(g, leds[i][0], leds[i][1], leds[i][2], leds[i][3], log ? '#0f3524' : (wire ? '#4a2418' : '#12243d'));
  if (!this.minis) this.makeMinis();
  for (let d = 0; d < 3; d++) {
    const n = (log ? [8, 6, 5] : [13, 9, 6])[d], v = [9, 19, 38][d], span = H + 90;
    g.globalAlpha = (log ? [0.45, 0.6, 0.88] : [0.6, 0.8, 0.94])[d];
    for (let i = 0; i < n; i++) {
      const h = hash01(i * 7 + d * 131), h2 = hash01(i * 13 + d * 57 + 3), y = mod(h2 * span + t * v * (0.85 + h * 0.3), span) - 70, turn = Math.floor((h2 * span + t * v * (0.85 + h * 0.3)) / span);
      const r = hash01(i + turn * 17 + d * 5), x = d === 0 ? 172 + r * 128 : (d === 1 ? 118 + r * 236 : (i % 2 ? 6 + r * 74 : 400 + r * 52));
      g.drawImage(this.minis[d][(i + turn) % 6], Math.round(x + Math.sin(t * 0.8 + i * 2) * (wire ? 7 : (log ? 5 : 2)) * (d + 1) * 0.5), Math.round(y));
    }
  }
  g.globalAlpha = 1;
  const y = Math.round(mod(t * 74, H + 240) - 110);                      // the scan light, sliding down the walls in soft steps
  for (let k = 0; k < 9; k++) { const q = y + k * 9, a = Math.sin((k + 0.5) / 9 * Math.PI); if (q > -9 && q < H) maAdd(g, a * a * 0.85, () => g.drawImage(im, 0, Math.max(0, q), W, Math.min(9, H - q), 0, Math.max(0, q), W, Math.min(9, H - q))); }
  const c = wire ? '#ff5a4a' : '#9fd0ff', br = REDUCED ? 0 : Math.sin(G.t * 1.7) * 0.04;
  if (log) {                                                          // the one lamp down here, and it is tired
    const k = REDUCED || hash01(Math.floor(G.t * 12)) > (mod(G.t, 13) < 0.9 ? 0.5 : 0.015) ? 1 : 0.35;
    maAdd(g, (0.3 + br) * k, () => g.drawImage(maBeam(150, 210, '#ffb45a'), 165, 78)); glow(g, W / 2, 74, 34, '#ffc27a', 0.5 * k); glow(g, W / 2, 76, 90, '#ff9a3c', 0.2 * k);
    if (k < 1) { g.globalAlpha = 0.6; R(g, 236, 71, 9, 7, '#6a4a24'); g.globalAlpha = 1; }
  } else { maAdd(g, 0.2 + br, () => g.drawImage(maBeam(70, 290, c), 204, 0)); maAdd(g, 0.1 - br, () => g.drawImage(maBeam(230, 250, c), 118, 0)); }
  if (this.heat > 0.02) maAdd(g, this.heat * 0.42, () => g.drawImage(maBeam(W + 160, 230, log ? '#c8641a' : (wire ? '#c43a10' : '#ff3a5a'), true), -80, H - 230));
  if (this.dark > 0.01) dim(g, this.dark, '#03030a');
};
function feedLine(skin) { return skin === 'wire' ? '#ff6a55' : (skin === 'log' ? '#6dffa8' : CYAN); }         // the colour of the glass
FeedScene.prototype.drawFloor = function (g) {
  const c = feedLine(this.skin), p = this.st.p, x = p.x * S;
  g.globalAlpha = 0.8; R(g, -12, FEED_FLOOR, W + 24, 34, { wire: '#0d0406', log: '#030d09' }[this.skin] || '#030914'); g.globalAlpha = 1;
  g.save(); g.beginPath(); g.rect(-12, FEED_FLOOR + 1, W + 24, 30); g.clip();
  this.hero(g, x, FEED_FLOOR + 2, { sy: -1, a: 0.3 });
  g.restore();
  g.globalAlpha = 0.16;
  for (let k = -9; k <= 9; k++) line(g, W / 2 + k * 27, FEED_FLOOR + 1, W / 2 + k * 44, H, c);
  g.globalAlpha = 0.9; R(g, -12, FEED_FLOOR, W + 24, 1, c); g.globalAlpha = 0.22; R(g, -12, FEED_FLOOR + 1, W + 24, 2, c); g.globalAlpha = 1;
  this.ripples.forEach((q) => { const k = q.t / 0.5, w = Math.round(q.w * 1.6 + k * 190); g.globalAlpha = (1 - k) * 0.9; R(g, Math.round(q.x - w / 2), FEED_FLOOR, w, k < 0.3 ? 3 : 2, '#ffffff'); g.globalAlpha = 1; });
};
FeedScene.prototype.hero = function (g, x, y, o) {
  const p = this.st.p, q = Object.assign({ flip: p.face < 0 }, o), ps = this.pose;
  let a = p.moving ? 'run' : 'idle', t = G.t;
  if (ps && !(ps.a === 'die' && ps.t > 0.9 && p.moving)) { a = ps.a; t = ps.t; }
  if (!drawSpr(g, 'hero_' + G.hero.id, a, t, x, y, q)) R(g, x - 10, y - 46, 20, 46, '#4a6fb5');
};
FeedScene.prototype.drawHim = function (g) {
  const p = this.st.p, x = Math.round(p.x * S), c = this.skin === 'wire' ? '#ff8a6a' : feedLine(this.skin), y = FEED_FLOOR, r = FEED_REACH * S;
  maAdd(g, 0.26 + (REDUCED ? 0 : 0.05 * Math.sin(G.t * 5)), () => g.drawImage(maBeam(r * 2 + 8, 74, c, true), x - r - 4, y - 74));
  R(g, x - r, y - 1, r * 2, 2, c); R(g, x - r, y - 7, 2, 7, c); R(g, x + r - 2, y - 7, 2, 7, c);            // how far he can reach
  if (p.frenzy > 0) for (let k = 2; k > 0; k--) this.hero(g, x - p.face * k * 9 * (p.moving ? 1 : 0.4), y, { sil: RED, a: 0.3 / k });
  if (!(p.inv > 0 && !(this.pose && this.pose.a === 'die') && maBlink(16))) this.hero(g, x, y);
};
FeedScene.prototype.drawAim = function (g) {                           // a dotted sight from his hat to the first card in its way
  const p = this.st.p;
  let hit = null;
  this.st.items.forEach((it) => { if (it.y < FEED_Y - 34 && it.y > FEED_TOPU - 12 && p.x >= it.x && p.x <= it.x + it.w && (!hit || it.y > hit.y)) hit = it; });
  if (!hit || this.st.done || (hit.kind !== 'scam' && hit.kind !== 'junk')) return null;
  const y0 = FEED_FLOOR - 70, y1 = feedPx(hit.y + hit.h) + 4, x = Math.round(p.x * S);
  g.globalAlpha = 0.5;
  for (let y = y0 - Math.round(mod(G.t * 40, 10)); y > y1; y -= 10) R(g, x, y, 1, 4, hit.kind === 'scam' ? '#ff9ac4' : '#8fa6cf');
  g.globalAlpha = 1;
  return hit;
};
FeedScene.prototype.drawItem = function (g, it, aimed) {
  const cx = it.x * S + it.w, ph = it.x * 0.7, raw = feedPx(it.y);
  if (it.kind === 'cocoa' || it.kind === 'yarn') {
    const y = raw + 20 + Math.round(Math.sin(it.t * 3) * 2), col = it.kind === 'cocoa' ? AMBER : RED;
    glow(g, cx, y, 40, col, 0.4); panel(g, cx - 21, y - 19, 42, 38, 'card'); R(g, cx - 19, y - 17, 38, 1, col);
    drawSpr(g, 'pick_' + it.kind, 'idle', G.t, cx, y);
    return;
  }
  if (it.kind === 'prize') { this.drawPrize(g, it, cx, raw); return; }
  const a = feedCardArt(this, it.kind, it.label), w = FEED_CARD_W, h = FEED_CARD_H, st = this.st, rest = FEED_FLOOR - h + 1, x = Math.round(it.x * S - 3 + Math.sin(it.t * 1.9 + ph) * 3);
  let y = raw - 3;
  if (y > rest) y = rest + Math.round(Math.pow(clamp(((y - rest) / 54 - 0.34) / 0.66, 0, 1), 1.6) * h);      // it lands with a thump, lies there a moment, sinks through the glass
  const vis = Math.min(h, FEED_FLOOR - y), sq = it.land !== undefined && st.t - it.land < 0.09 ? 6 : 0;      // a beat of squash
  if (vis <= 0) return;
  if (sq) y += sq;
  const near = raw > 150, hot = it.kind === 'scam' && (near || mod(it.t * 0.8 + ph, 1.7) < 0.2), jit = hot && !REDUCED;
  if (it.kind === 'fact') {
    glow(g, cx, y + 23, 92, GOLD, 0.34 + 0.12 * Math.sin(G.t * 6)); maAdd(g, 0.3, () => g.drawImage(maBeam(96, 120, GOLD), cx - 48, y - 96, 96, 110));
    if (maBlink(7)) fx('gold', x + hash01(G.t * 60 | 0) * w, y + hash01(G.t * 47 | 0) * h, { n: 1, pow: 0.3 });
  } else if (hot) glow(g, cx, y + 23, 78, PINK, near ? 0.32 : 0.2);
  g.globalAlpha = 0.4; R(g, x + 5, y + 6, w - 4, Math.max(0, vis - 5), '#000000'); g.globalAlpha = 1;
  const tilt = Math.sin(it.t * 1.9 + ph + 0.9) * 1.4;
  if (jit) {                                                          // the mask slips: torn into bands, bleeding red and cyan
    const n = Math.floor(G.t * 22);
    g.globalAlpha = 0.6; g.drawImage(a.red, 0, 0, w, vis, x - 3, y, w, vis); g.drawImage(a.cyan, 0, 0, w, vis, x + 3, y + 1, w, vis); g.globalAlpha = 1;
    for (let b = 0; b < 6; b++) { const y0 = Math.round(b * h / 6), bh = Math.min(vis, Math.round((b + 1) * h / 6)) - y0, dx = hash01(n * 7 + b * 31 + it.x) > 0.62 ? Math.round((hash01(n + b * 5) - 0.5) * 18) : 0; if (bh > 0) g.drawImage(a.hot, 0, y0, w, bh, x + dx, y + y0, w, bh); }
  } else for (let s = 0; s < 6; s++) { const x0 = Math.round(s * w / 6), sw = Math.round((s + 1) * w / 6) - x0, dy = Math.round(tilt * (s - 2.5) / 2.5); g.drawImage(hot ? a.hot : a.c, x0, 0, sw, vis, x + x0, y + dy, sw, vis - sq); }
  if (aimed) { g.globalAlpha = it.kind === 'scam' ? 0.22 : 0.1; g.drawImage(a.white, 0, 0, w, vis, x, y, w, vis); g.globalAlpha = 1; }
  if (st.hush > 0) { g.globalAlpha = 0.5; g.drawImage(a.white, 0, 0, w, 2, x, y + Math.round(mod(G.t * 50, h)), w, 2); g.globalAlpha = 1; }
};
FeedScene.prototype.drawPrize = function (g, it, cx, raw) {
  const c = feedPrizeArt(this), w = c.width, h = c.height, x = Math.round(cx - w / 2 + Math.sin(it.t * 1.6) * 4), y = Math.min(raw - 4, FEED_FLOOR - h + 4), k = clamp((raw + 40) / 300, 0, 1);
  maAdd(g, 0.62, () => g.drawImage(maBeam(200, 200, '#ffe9b0'), cx - 130, 0, 260, Math.max(20, y + h + 20)));
  glow(g, cx, y + h / 2, 150, GOLD, 0.4 + 0.1 * Math.sin(G.t * 7));
  g.globalAlpha = 0.5; R(g, x + 6, y + 8, w - 4, h - 4, '#000000'); g.globalAlpha = 1;
  g.drawImage(c, x, y);
  const sh = mod(it.t * 170, w + 160) - 40;                            // a shine runs over it
  if (sh > 0 && sh < w - 14) { g.globalAlpha = 0.35; R(g, x + sh, y + 2, 9, h - 4, '#ffffff'); R(g, x + sh + 12, y + 2, 3, h - 4, '#ffffff'); g.globalAlpha = 1; }
  if (maBlink(4)) txt(g, this.cfg.prizeNote || 'DELETING...', x + (this.skin === 'log' ? 110 : 109), y + (this.skin === 'log' ? 44 : 46), 'ui', this.skin === 'wire' ? '#8a1a26' : (this.skin === 'log' ? '#7a541a' : '#8a1a6a'));
  R(g, x + 6, y + h + 2, w - 12, 4, '#1a1026'); R(g, x + 6, y + h + 2, Math.round((w - 12) * (1 - k)), 4, k > 0.6 ? RED : GOLD);      // how long it will still be there
  if (maBlink(12)) fx('gold', x + hash01(G.t * 60 | 0) * w, y + h, { n: 1, pow: 0.5 });
};
FeedScene.prototype.drawGhosts = function (g) {
  const sheet = FEED_ICONS[this.skin].sheet, w = FEED_CARD_W, h = FEED_CARD_H;
  this.ghosts.forEach((q) => {
    if (q.mode === 'flag') {                                           // the flag slaps down, the card goes white, then it bursts
      const k = q.t < 0.07 ? 1.9 - q.t * 13 : 1;
      g.drawImage(q.t < 0.05 || q.t > 0.14 ? q.a.white : q.a.hot, q.x, q.y); drawPart(g, sheet, 'flag', q.x + 58, q.y + 44, { sx: k, sy: k });
    } else if (q.mode === 'bite') { const k = 1 + q.t * 1.2, j = maBlink(30) ? 3 : -3; g.drawImage(maBlink(20) ? q.a.red : q.a.hot, Math.round(q.x - w * (k - 1) / 2 + j), Math.round(q.y - h * (k - 1) / 2), Math.round(w * k), Math.round(h * k)); }
    else if (q.mode === 'drop') {
      g.save(); g.globalAlpha = 1 - q.t / 0.7; g.translate(q.x + w / 2 - q.dir * q.t * 90, q.y + h / 2 - 30 * q.t + 210 * q.t * q.t); g.rotate(-q.dir * q.t * 1.6); g.drawImage(q.a.c, -w / 2, -h / 2); g.restore();
    }
  });
};
FeedScene.prototype.drawBanner = function (g) {                        // the search that starts each scroll
  const b = this.banner, cfg = this.cfg, k = b.t < 0.25 ? ease(b.t / 0.25) : (b.t > 1.75 ? 1 - ease((b.t - 1.75) / 0.25) : 1), y = Math.round(lerp(-70, 112, k)), wire = this.skin === 'wire', w = 316, x = (W - w) / 2;
  const s = (cfg.search || '').slice(0, b.typed), cur = maBlink(5) ? '_' : '', head = (cfg.waveWord || 'SCROLL') + ' ' + (b.n + 1) + ' OF ' + cfg.waves.length;
  g.globalAlpha = 0.5 * k; R(g, 0, y - 14, W, 92, '#03040c'); g.globalAlpha = 1;
  if (this.skin === 'log') {                                          // the head of a new page
    if (!this.headC) { this.headC = makeCanvas(w, 34); feedFold(this.headC.getContext('2d'), w, 34, FEED_INKS.log.junk.map((q, i) => (i < 2 ? mixHex(q, '#ffffff', 0.35) : q))); }
    g.globalAlpha = 0.45; R(g, x + 4, y + 5, w - 2, 32, '#000000'); g.globalAlpha = 1; g.drawImage(this.headC, x, y);
    for (let q = 0; q < 2; q++) txt(g, '> ' + s + cur, x + 18 + q, y + 12, 'mono', '#17402c', { sp: 1 });
  } else if (wire) { panel(g, x, y, w, 32, 'paper'); for (let q = x + 8; q < x + w - 6; q += 9) R(g, q, y + 4, 2, 2, '#b3a37c'); R(g, x + 6, y + 9, 3, 17, RED); txt(g, '/// ' + s + cur, x + 18, y + 11, 'mono', '#8a1622', { sp: 1 }); }
  else { panel(g, x, y, w, 32, 'paper'); R(g, x + 2, y + 2, w - 4, 28, '#f2f6ff'); g.strokeStyle = '#46639f'; g.lineWidth = 2; g.beginPath(); g.arc(x + 17, y + 14, 6, 0, 6.3); g.stroke(); line(g, x + 21, y + 19, x + 25, y + 23, '#46639f'); line(g, x + 22, y + 19, x + 26, y + 23, '#46639f'); txt(g, s + cur, x + 36, y + 9, 'body', '#14122b'); }
  txt(g, head, W / 2, y + 44, 'head', wire ? '#ffd9b8' : (this.skin === 'log' ? '#c9ffdc' : '#ffffff'), { align: 'c', shadow: '#000000' });
};
FeedScene.prototype.drawZero = function (g) {                          // the same moment in the log, where there is nothing to cheer about
  const t = this.reveal, l = this.cfg.prize, k = clamp(t / 0.28, 0, 1), s = k < 1 ? 0.25 + k * 0.9 : 1 + 0.12 * Math.max(0, 1 - (t - 0.28) * 6), hope = 1 - clamp((t - 0.7) / 0.35, 0, 1), cy = 116;
  dim(g, Math.min(0.72 + (1 - hope) * 0.14, t * 3), '#030a08');
  if (hope > 0) {
    g.save(); g.translate(W / 2, cy); g.fillStyle = GOLD; g.globalCompositeOperation = 'lighter';
    for (let a = 0; a < 12; a++) { const r = a * 0.5236 + (REDUCED ? 0 : t * 0.35); g.globalAlpha = (a % 2 ? 0.1 : 0.17) * hope; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(r) * 340, Math.sin(r) * 340); g.lineTo(Math.cos(r + 0.2) * 340, Math.sin(r + 0.2) * 340); g.fill(); }
    g.restore();
    glow(g, W / 2, cy, 170, '#ffe0a0', 0.5 * hope);
  }
  if (hope < 1) glow(g, W / 2, cy, 150, '#5fae8c', 0.22 * (1 - hope));
  drawPart(g, 'thumbs_ep10', 'plate_big', W / 2, cy + Math.round(Math.sin(G.t * 2) * 3 * hope), s === 1 ? null : { sx: s, sy: s });
  if (hope < 1) { g.globalAlpha = 0.3 * (1 - hope); R(g, 0, 40, W, 158, '#04100c'); g.globalAlpha = 1; }
  if (t > 0.3) txt(g, l[0], W / 2, 206, 'big', hope > 0.5 ? '#ffffff' : '#dfeadf', { align: 'c', outline: '#04100c' });
  const n = Math.floor((t - FEED_ZERO) / 0.055) + 1, w = txtW(l[1] || '', 'big'), x = Math.round((W - w) / 2);
  if (t > 0.95 && t < FEED_ZERO + 1.2 && n <= (l[1] || '').length && maBlink(5)) R(g, x + (n > 0 ? txtW((l[1] || '').slice(0, n), 'big') + 2 : 0), 242, 14, 20, '#6dffa8');          // the cursor waits
  if (n > 0) txt(g, l[1] || '', x, 240, 'big', '#6dffa8', { outline: '#04100c', n: n });
};
FeedScene.prototype.drawReveal = function (g) {                        // caught: it fills the screen
  if (this.skin === 'log') { this.drawZero(g); return; }
  const t = this.reveal, wire = this.skin === 'wire', k = clamp(t / 0.28, 0, 1), s = k < 1 ? 0.25 + k * 0.9 : 1 + 0.12 * Math.max(0, 1 - (t - 0.28) * 6), l = this.cfg.prize, cy = 128;
  dim(g, Math.min(0.72, t * 3), '#05040c');
  g.save(); g.translate(W / 2, cy); g.fillStyle = GOLD; g.globalCompositeOperation = 'lighter';
  for (let a = 0; a < 12; a++) { const r = a * 0.5236 + (REDUCED ? 0 : t * 0.35); g.globalAlpha = a % 2 ? 0.1 : 0.17; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(r) * 340, Math.sin(r) * 340); g.lineTo(Math.cos(r + 0.2) * 340, Math.sin(r + 0.2) * 340); g.fill(); }
  g.restore();
  glow(g, W / 2, cy, 170, wire ? '#ffb08a' : '#ffe0a0', 0.5);
  if (wire) drawPart(g, 'thumbs_ep4', 'plane_big', Math.round(lerp(-160, W / 2, ease(t / 0.5))), cy - Math.round(lerp(40, 0, ease(t / 0.5))) + Math.round(Math.sin(G.t * 2) * 3), t < 0.5 ? { rot: 0.06 } : null);
  else drawPart(g, 'thumbs_ep3', 'wheel_big', W / 2, cy + Math.round(Math.sin(G.t * 2) * 3), s === 1 ? null : { sx: s, sy: s });
  if (t > 0.3) { txt(g, l[0], W / 2, 214, 'big', '#ffffff', { align: 'c', outline: '#14080e' }); txt(g, l[1] || '', W / 2, 246, 'head', GOLD, { align: 'c', outline: '#14080e' }); }
};
FeedScene.prototype.draw = function (ctx) {
  if (!this.ok) { drawBuffering(ctx, this.need); return; }
  const st = this.st, p = st.p, cfg = this.cfg, wire = this.skin === 'wire', x = p.x * S;
  this.drawDeep(ctx);
  ctx.save(); ctx.translate(shakeX(), shakeY());
  this.drawFloor(ctx); this.drawHim(ctx);
  const log = this.skin === 'log';
  Light.begin(log ? '#a5bdac' : (wire ? '#c9a79c' : '#a9b9e6'));
  if (log) Light.point(W / 2, 74, 250, '#ffd9a0', 0.6); else Light.point(W / 2, 0, 260, wire ? '#ff8a6a' : '#cfe6ff', 0.6); Light.point(x, FEED_FLOOR - 26, 110, '#ffffff', 0.85);
  st.items.forEach((it) => { if (it.kind === 'fact' || it.kind === 'prize') Light.point(it.x * S + it.w, feedPx(it.y) + 24, 150, '#ffd98a', 0.8); else if (it.kind === 'scam' && it.y > 80) Light.point(it.x * S + it.w, feedPx(it.y) + 24, 90, '#ff5aa0', 0.5); });
  maLightEnd(ctx);
  if (!st.done) { ctx.globalAlpha = this.hintT > 0 ? 1 : 0.5; prompts(ctx, [['<>', 'CATCH FACTS'], ['B', 'FLAG FAKES']], W / 2, FEED_FLOOR + 3, 'c'); ctx.globalAlpha = 1; }      // the controls live in the glass, where no card ever covers them
  const aim = this.drawAim(ctx);
  st.items.forEach((it) => { if (!feedBig(it)) this.drawItem(ctx, it, it === aim); });
  st.items.forEach((it) => { if (feedBig(it)) this.drawItem(ctx, it, false); });      // what is true lies on top
  this.drawGhosts(ctx); maDrawBits(ctx, this.bits);
  st.flags.forEach((f) => { const fy = Math.round(feedPx(f.y)); ctx.globalAlpha = 0.5; R(ctx, f.x * S, fy + 14, 1, 16, RED); ctx.globalAlpha = 1; drawPart(ctx, FEED_ICONS[this.skin].sheet, 'flag_s', f.x * S - 2, fy + 16, { rot: -0.12 + 0.12 * Math.sin(G.t * 30) }); });
  FX.draw(ctx, 0);
  if (this.openT > 0) this.drawOpen(ctx);
  if (this.bite > 0) { const k = this.bite / 0.42; ctx.globalAlpha = (REDUCED ? 0.3 : 0.85) * Math.min(1, k * 1.6); drawPart(ctx, FEED_ICONS[this.skin].sheet, 'grin_big', W / 2 + (maBlink(26) ? 4 : -4), 140, { sx: 1.35 - k * 0.3, sy: 1.35 - k * 0.3 }); ctx.globalAlpha = 1; }
  if (st.done) this.drawReveal(ctx);
  this.pops.draw(ctx, 0);
  ctx.restore();
  if (st.done) FX.draw(ctx, 0);
  if (this.banner && !st.done) this.drawBanner(ctx);
  if (this.found > 0 && !st.done) { const k = this.found > 1.75 ? 1 + (this.found - 1.75) * 5 : 1; txt(ctx, cfg.found || 'FOUND IT', W / 2, 130 - Math.round((k - 1) * 14), 'scrawl', maBlink(9) ? '#ffffff' : GOLD, { align: 'c', outline: '#3a0a12', scale: 1 }); }
  if (this.msg) txt(ctx, this.msg.text, W / 2, 104, 'body', maBlink(8) ? '#ffffff' : GOLD, { align: 'c', outline: '#07060c' });
  if (this.cap) {                                                      // he stands where the caption usually sits, so it hangs under the bar instead
    ctx.save(); ctx.beginPath(); ctx.rect(0, FEED_TOP, W, 50); ctx.clip(); ctx.translate(0, FEED_TOP + 3 - 268); this.cap.draw(ctx); ctx.restore();
  }
  this.drawBar(ctx);
  drawHud(ctx, { hp: p.hp, maxHp: p.maxHp, score: ((G.run && G.run.score) || 0) + st.score, combo: st.combo, time: this.time, facts: maFactsFound(this.def), factsTotal: (this.def.facts || []).length,
    right: st.phase === 'prize' ? (cfg.found || 'FOUND IT') : (cfg.waveWord || 'SCROLL') + ' ' + (st.wave + 1) + '/' + cfg.waves.length });
  if (this.cleared > 0) drawClear(ctx, this.cleared, [['FACTS', maFactsFound(this.def) + '/' + (this.def.facts || []).length], [cfg.flagged || 'FAKES FLAGGED', st.kos], ['BEST STREAK', st.best], ['TIME', fmtTime(this.time)]]);
  if (G.paused) drawPauseMenu(ctx);
  if (this.card) this.card.draw(ctx);
};
// The bar along the top: glass for the market, the toothed tear bar of a telex for the wire. Cards slide out from under it,
// so the counters never lie on one. Once the prize is caught it draws back.
FeedScene.prototype.drawBar = function (g) {
  const wire = this.skin === 'wire', log = this.skin === 'log', h = FEED_TOP, up = this.st.done ? Math.round(ease(this.reveal * 2.4) * (h + 14)) : 0, c = feedLine(this.skin);
  if (up > h + 12) return;
  g.save(); g.translate(0, -up);
  for (let k = 0; k < 9; k++) { g.globalAlpha = 0.55 * (1 - k / 9); R(g, 0, h + (wire || log ? 3 : 0) + k, W, 1, '#020206'); }
  g.globalAlpha = 1; R(g, 0, 0, W, h, log ? '#08120f' : (wire ? '#170b0b' : '#060b17')); R(g, 0, h - 9, W, 9, log ? '#12201b' : (wire ? '#21100f' : '#0a1428'));
  if (log) {                                                          // the mouth of a printer: a steel bar with teeth, and the pins that pull the paper
    R(g, 0, h - 9, W, 1, '#2f4a40'); R(g, 0, h - 3, W, 3, '#5f7d70'); R(g, 0, h - 3, W, 1, '#b5d4c4');
    for (let x = 0; x < W; x += 4) { R(g, x, h, 3, 1, '#5f7d70'); R(g, x + 1, h + 1, 1, 1, '#3d564b'); }
    const go = Math.floor(this.scroll * 9) % 8;
    for (let x = go - 8; x < W; x += 8) { R(g, x, h - 7, 3, 3, '#4f6a5e'); R(g, x, h - 7, 2, 1, '#a9c9b8'); R(g, x + 1, h - 4, 3, 1, '#07100c'); }
  } else if (wire) {
    R(g, 0, h - 9, W, 1, '#3d211d'); R(g, 0, h - 2, W, 2, '#7a5a4e'); R(g, 0, h - 2, W, 1, '#c9a48e');
    for (let x = 0; x < W; x += 6) { R(g, x, h, 5, 1, '#7a5a4e'); R(g, x + 1, h + 1, 3, 1, '#5a3f38'); R(g, x + 2, h + 2, 1, 1, '#3d2925'); }
    for (let x = 12; x < W; x += 57) { R(g, x, h - 7, 3, 3, '#5a3a34'); R(g, x, h - 7, 2, 1, '#96695a'); }
  } else {
    g.globalAlpha = 0.14; for (let k = -9; k <= 9; k++) line(g, W / 2 + k * 40, h - 1, W / 2 + k * 27, h - 9, c);
    g.globalAlpha = 0.2; R(g, 0, h - 4, W, 2, c); g.globalAlpha = 0.95; R(g, 0, h - 2, W, 2, c); g.globalAlpha = 0.7; R(g, 0, h - 2, W, 1, '#ffffff');
  }
  g.globalAlpha = 1; glow(g, W / 2, h + 1 - up, 84, log ? '#7dffb0' : (wire ? '#ff5a4a' : '#9fd0ff'), log ? 0.16 : 0.34);
  g.restore();
};
FeedScene.prototype.drawOpen = function (g) {                          // a caught fact: up, twice the size, and open in gold
  const o = this.openF, k = ease(this.openT / 0.3), s = this.openT < 0.12 ? 1 : (this.openT < 0.24 ? 1.5 : 2), w = FEED_CARD_W * s, h = FEED_CARD_H * s, cx = lerp(o.x, W / 2, k), cy = lerp(o.y + 20, 146, k);
  dim(g, k * 0.5, '#05040a'); glow(g, cx, cy, 150, GOLD, 0.7 * k); maAdd(g, 0.5 * k, () => g.drawImage(maBeam(200, 200, GOLD), Math.round(cx - 130), 0, 260, Math.round(cy + 20)));
  g.drawImage(maBlink(24) && this.openT > 0.4 ? o.a.white : o.a.c, Math.round(cx - w / 2), Math.round(cy - h / 2), w, h);
};
