// How hard is a level for somebody who has never played it and is in a hurry? The planner in ds_bots.js never makes a
// mistake, so it cannot say. This one runs right, jumps late (and sometimes too short), looks up to a hazard only when it
// is right in front of him, forgets that there is a B, and now and then stops to look around.
//
//   node test_beginner.js [--eps 7,8,9] [--runs 40] [--json] [--where]
//
// Every platform level and every boss room is played by 40 such people with each of the three heroes. Printed per level:
//   end      how many of them get to the end within four minutes of play
//   1st life how far the first set of hats carries them (100 = to the end of the level)
//   wipeouts, hats   lost in one run, on average; min = minutes of play
//   why      what costs the most hats, and with --where also in which chunk
// The levels of the first six episodes are the yardstick: a new level (a lost tape, or --new 7,8,9) fails when it costs
// more wipeouts, or lets fewer people through, than the hardest of them. In a boss room B is allowed, or nobody could win:
// there he throws a moment after the room says NOW. Ends with FAILS: n.
const api = require('./ds_load.js')(), T = 16;
const args = process.argv.slice(2), opt = (n, d) => { const i = args.indexOf(n); return i < 0 ? d : args[i + 1]; }, has = (n) => args.indexOf(n) >= 0;
const RUNS = +opt('--runs', 40), LIMIT = 240 * 60, OLD = [1, 2, 3, 4, 5, 6], fails = [];
const EPS = String(opt('--eps', '') || api.EPISODES.map((e) => e.number).join(',')).split(',').map(Number);

function dice(seed) { let a = (seed * 48271 + 11) % 2147483647; const r = () => { a = (a * 16807) % 2147483647; return a / 2147483647; }; for (let i = 0; i < 5; i++) r(); return r; }
function bell(r) { return (r() + r() + r() + r() - 2) * 1.75; }           // about a normal spread, one wide

// Somebody's hands. Asked for one step of keys at a time; it only looks at what is on the screen around him.
function Beginner(lv, boss, r) {
  this.lv = lv; this.boss = boss; this.r = r;
  this.hold = 0; this.pause = 0; this.next = 2.5 + r() * 5; this.back = 0; this.tries = 0; this.farX = 0; this.farT = 0;
  this.nerve = {}; this.know = {}; this.hop = 3 + r() * 5; this.goal = 0; this.t = 0; this.fire = 0; this.dir = 1; this.side = 0; this.was = 0;
}
Beginner.prototype.chunk = function (x) { let c = this.lv.starts.length - 1; while (c > 0 && this.lv.starts[c] * T > x) c--; return c; };
// Whoever has fallen into a hole once looks at it more closely the next time.
Beginner.prototype.learn = function (x) { const c = this.chunk(x); this.know[c] = (this.know[c] || 0) + 1; this.nerve = {}; };
Beginner.prototype.care = function (x) { return Math.pow(0.72, Math.min(6, this.know[this.chunk(x)] || 0)); };
// How near he lets a thing come before he jumps: drawn once for every thing, so he does not think twice about it.
Beginner.prototype.dare = function (id, mean, wide, x) { if (this.nerve[id] === undefined) this.nerve[id] = mean + bell(this.r) * wide * this.care(x); return this.nerve[id]; };
Beginner.prototype.jump = function (x) { this.hold = this.r() < 1 - 0.24 * this.care(x) ? 0.22 + this.r() * 0.12 : 0.04 + this.r() * 0.12; };      // mostly held, sometimes only tapped
Beginner.prototype.solid = function (tx, ty) { const t = api.tileAt(this.lv, tx, ty); return t === 1 || t === 5; };
function wet(lv, st, tx) { const z = lv.zone ? lv.zone[tx] : -1; return !(z >= 0 && st.x && st.x.fr && st.x.fr[z] > 0); }
Beginner.prototype.bad = function (st, tx, ty) { const t = api.tileAt(this.lv, tx, ty); return t === 3 || (t === 6 && wet(this.lv, st, tx)); };
Beginner.prototype.spot = function (st, tx, ty) { return api.standable(this.lv, st, tx, ty) && !this.bad(st, tx, ty) && !this.solid(tx, ty - 1) && !this.bad(st, tx, ty - 1); };
// Somewhere to land within one jump beyond the edge at ex? Floating platforms, the far side, a lift that has come near.
Beginner.prototype.landing = function (st, ex, ty, not) {
  const moon = this.lv.phys.g < 600, far = moon ? 6 : 4, up = moon ? 3 : 2, tx = Math.floor(ex / T);
  for (let x = tx; x < tx + far; x++) for (let y = ty - up; y <= Math.min(9, ty + 4); y++) if (this.spot(st, x, y)) return true;
  for (let i = 0; i < this.lv.movers.length; i++) { const q = api.moverAt(this.lv.movers[i], st.t); if (i !== not && q[0] + 48 > ex - 6 && q[0] < ex + 42 && q[1] > ty * T - 34 && q[1] < ty * T + 40) return true; }
  return false;
};
// Is there a wall within the next four tiles that no jump gets over? And the nearest thing to climb on, as a column: a ledge one or two
// rows up, not further away than he could see at a glance, the one closest to the wall first.
Beginner.prototype.high = function (tx, ty) { for (let x = tx + 1; x <= tx + 6; x++) if (this.solid(x, ty - 1)) return this.solid(x, ty - 2) && this.solid(x, ty - 3); return false; };
Beginner.prototype.step = function (st, tx, ty) {
  for (let x = tx + 5; x >= tx - 7; x--) for (let y = ty - 2; y < ty; y++) if (this.spot(st, x, y) && !this.solid(x, y)) return x;
  return null;
};
Beginner.prototype.keys = function (st) {
  const p = st.p, lv = this.lv, k = { l: false, r: false, j: false, t: false }, r = this.r, dt = 1 / 60;
  this.t += dt;
  if (st.hits > this.was) { this.was = st.hits; this.learn(p.x); }
  if (p.dead > 0) { this.hold = 0; this.goal = 0; this.pause = 0.3; this.back = 0; this.farX = 0; this.farT = this.t; return k; }      // a new life
  if (p.stun > 0) { this.hold = 0; return k; }
  if (this.boss) return this.fight(st, k);
  const ty = Math.round(p.y / T), tx = Math.floor(p.x / T);
  if (p.x > this.farX + 6) { this.farX = p.x; this.farT = this.t; this.tries = 0; }
  // now and then he stops: to look, to breathe, to read the caption
  if (this.pause > 0) { this.pause -= dt; if (p.ground) return k; }
  if ((this.next -= dt) <= 0 && p.ground) { this.next = 4 + r() * 6; this.pause = 0.25 + r() * 0.9; return k; }
  // no way forward for a while: back a few steps, then again with a jump
  if (this.back > 0) {
    this.back -= dt; k.l = true;
    if (this.hold > 0) { this.hold -= dt; k.j = true; } else if (p.ground && (this.solid(tx - 1, ty - 1) || !this.spot(st, tx - 1, ty) || r() < 0.03)) this.jump(p.x);
    return k;
  }
  if (this.t - this.farT > 2.2 + this.tries * 0.8 && p.ground && p.ride < 0) { this.tries++; this.farT = this.t; this.back = 0.25 + r() * 0.35 * Math.min(6, this.tries); if (this.tries > 3) this.farX = p.x; return k; }
  k.r = true;
  if (this.hold > 0) { this.hold -= dt; k.j = true; return k; }
  if (p.ride >= 0) {                                                         // on a lift: stay until the other side, or the next lift, is near
    const q = api.moverAt(lv.movers[p.ride], st.t);
    if (p.x < q[0] + Math.min(46, this.dare('l' + p.ride, 41, 3, p.x))) return k;
    k.r = false;
    if (this.landing(st, q[0] + 48, Math.floor((q[1] + 8) / T), p.ride) && r() < 0.1) { this.jump(p.x); k.r = true; k.j = true; }
    return k;
  }
  if (!p.ground) return k;
  // a spring ahead is there to be stepped on; one that he has run past, at the foot of a high wall, is worth going back for
  const near = lv.springs.some((q) => q.x > p.x - 6 && q.x < p.x + 60 && Math.abs(q.y - p.y) < 6) && (this.tries > 0 || this.dare('S' + this.chunk(p.x), 0.6, 1, p.x) > 0);
  if (this.solid(tx + 1, ty - 1) && this.solid(tx + 1, ty - 2) && this.solid(tx + 1, ty - 3)) for (const q of lv.springs) if (q.x < p.x && q.x > p.x - 100 && Math.abs(q.y - p.y) < 6) { if (r() < 0.04) { this.back = (p.x - q.x + 34) / 100; this.tries++; } return k; }
  if (near) return k;
  // a wall he cannot jump: up by whatever hangs near it, one step at a time. No step in sight: back to the last thermostat, he saw what it did
  if (p.ground && this.high(tx, ty) && !lv.springs.some((q) => q.x < p.x && q.x > p.x - 160)) {
    const to = this.step(st, tx, ty);
    if (to === null) { const q = (lv.thermo || []).filter((o) => o.x < p.x && o.x > p.x - 240 && st.x.fr && st.x.fr[o.zs[0]] < 2).pop(); if (q) { this.goal = q.x; } else if (r() < 0.02) this.jump(p.x); }
    else { const d = to * T + 8 - p.x; k.r = d > 5; k.l = d < -5; if (Math.abs(d) < 14 + bell(r) * 3) { this.jump(p.x); k.j = true; } return k; }
  }
  if (this.goal) { k.r = false; k.l = p.x > this.goal; if (p.x <= this.goal + 3) this.goal = 0; else if (p.ground && this.solid(tx - 1, ty - 1)) { this.jump(p.x); k.j = true; } return k; }
  // spikes all along the floor: he looks for something to climb on
  let long = 0;
  for (let x = tx + 1; x <= tx + 10; x++) if (this.bad(st, x, ty - 1) || this.bad(st, x, ty)) long++;
  if (long > 3) for (let x = tx + 1; x <= tx + 3; x++) for (let y = ty - 2; y < ty; y++) if (this.spot(st, x, y) && !this.solid(x, y) && x * T - p.x < this.dare('p' + x + y, 24, 8, p.x)) { this.jump(p.x); k.j = true; return k; }
  // what is on the ground in front of him
  for (let x = tx; x <= tx + 3; x++) {
    const d = x * T - p.x;
    if (this.solid(x, ty - 1)) { if (d < this.dare('w' + x + ty, 16, 7, p.x)) this.jump(p.x); break; }
    if (this.bad(st, x, ty - 1) || this.bad(st, x, ty)) { if (d < this.dare('b' + x + ty, 15, 8, p.x)) this.jump(p.x); break; }
    if (!this.spot(st, x, ty)) {
      if (this.spot(st, x, ty + 1) || this.spot(st, x, ty + 2)) break;        // only a step down: run on
      if (!this.landing(st, x * T, ty) && r() > 0.004) { if (d < 12) k.r = false; break; }      // nothing to land on yet: he waits at the edge
      if (d < this.dare('g' + x + ty, 5, 7, p.x)) this.jump(p.x);
      break;
    }
  }
  if (this.hold <= 0) for (let i = 0; i < st.ents.length; i++) {              // somebody in the way
    const e = st.ents[i], d = e.x - p.x;
    if (d > 6 && d < 60 && Math.abs(e.y - p.y) < 14 && (e.kind !== 'germ' || r() < 0.02) && d < this.dare('e' + Math.round(e.ox || 0) + e.type + i, 27, 9, p.x)) { this.jump(p.x); break; }
  }
  for (const v of lv.vents) {                                                 // a jet: half of the time he sees it in time
    const d = v.x - p.x, c = api.ventClock(v, st.t);
    if (d > 8 && d < 26 && c > 1.5 && this.dare('v' + v.x + Math.floor(st.t / 3), 0, 1, p.x) > 0) k.r = false;
  }
  for (const sp of lv.springs) if (Math.abs(sp.x - p.x) < 14 && Math.abs(sp.y - p.y) < 6 && (this.tries > 1 || this.dare('s' + sp.x, 0, 1, p.x) > 0)) k.j = true;      // about to be thrown: he hangs on to A
  if (this.look) this.look(st, k);
  if (this.hold <= 0 && (this.hop -= dt) <= 0) { this.hop = 2 + r() * 5; this.jump(p.x); }                      // and now and then he just jumps
  if (this.hold > 0) k.j = true;
  return k;
};
// A boss room: he paces about, hops when something comes low, and throws a moment after it opens.
Beginner.prototype.fight = function (st, k) {
  const p = st.p, b = st.boss, r = this.r, dt = 1 / 60;
  const half = b.w / 2 + 30, lo = b.w && b.x < 100 ? b.x + half : 26, hi = b.w && b.x > 140 ? b.x - half : 214;      // he keeps out of its way, wherever it stands
  if ((this.side -= dt) <= 0 || (this.dir && (p.x < lo - 12 || p.x > hi + 12))) { this.side = 0.35 + r() * 0.9; const q = r(); this.dir = p.x < lo ? 1 : (p.x > hi ? -1 : (q < 0.34 ? -1 : (q < 0.7 ? 1 : 0))); }
  k.l = this.dir < 0; k.r = this.dir > 0;
  if (this.hold > 0) { this.hold -= dt; k.j = true; }
  else if (p.ground) {
    for (const s of st.shots) { if (s.type === 'paper' || s.type === 'bar') continue; const d = s.x - p.x; if (Math.sign(d) === -Math.sign(s.vx) && Math.abs(d) < this.dare('s' + Math.round(s.life * 1000 + s.vx) + s.type, 30, 12, p.x) && s.y > p.y - 26) { this.jump(p.x); break; } }
    if (this.hold <= 0) for (const e of st.ents) { const d = Math.abs(e.x - p.x); if (d < 30 && e.y > p.y - 22 && r() < 0.05) { this.jump(p.x); break; } }
    if (this.hold <= 0 && (this.hop -= dt) <= 0) { this.hop = 0.8 + r() * 1.8; this.jump(p.x); }
    if (this.hold > 0) k.j = true;
  }
  const open = b.state === 'dizzy' || (api.BOSS_LOOKS[this.boss.look] || {}).always;
  this.fire = open ? this.fire + dt : 0;
  if (this.fire > 0.3 + 0.25 * r()) { if (p.x < b.x && !k.l) p.face = p.face; if (b.x > p.x === p.face > 0) k.t = ((this.t * 60) | 0) % 14 < 3; else { k.l = b.x < p.x; k.r = b.x > p.x; } }
  else if (r() < 0.01) k.t = true;
  return k;
};

function play(E, i, hero, seed, note) {                       // note: write down every key, so somebody else can play the same run
  const boss = api.isBossLevel(i) ? E.boss : null, def = boss ? { theme: boss.theme, chunks: ['arena'], slots: {}, thoughts: [], rules: boss.rules, toss: boss.toss } : E.stages[i];
  const lv = api.buildLevel(def), st = api.newState(lv, E.heroes[hero], boss), man = new Beginner(lv, boss, dice(seed * 1009 + hero * 97 + i * 13 + 5));
  const why = {}, at = {}, end = lv.exit ? lv.exit.x : 1, keys = []; let far = 0, first = 0, n = 0, d0 = 0;
  const chunk = (x) => { let c = lv.starts.length - 1; while (c > 0 && lv.starts[c] * T > x) c--; return c; };
  for (; n < LIMIT && !st.done; n++) {
    const x = st.p.x, k = man.keys(st);
    if (note) keys.push((k.l ? 1 : 0) | (k.r ? 2 : 0) | (k.j ? 4 : 0) | (k.t ? 8 : 0));
    api.stepWorld(lv, st, k, boss);
    for (const e of st.ev) if (e[0] === 'hurt' || e[0] === 'die' || e[0] === 'fall') { const by = (e[3] && e[3].by) || 'pit', c = lv.chunks[chunk(x)]; why[by] = (why[by] || 0) + 1; at[c + ': ' + by] = (at[c + ': ' + by] || 0) + 1; }
    st.ev.length = 0;
    far = Math.max(far, st.p.x);
    if (st.deaths > d0 && d0 === 0) first = boss ? 1 - st.boss.hp / st.boss.maxHp : Math.min(1, far / end);
    d0 = st.deaths;
  }
  return { done: st.done, deaths: st.deaths, hits: st.hits, score: st.score, sec: n / 60, first: st.deaths ? first : 1, far: boss ? 1 - st.boss.hp / st.boss.maxHp : Math.min(1, far / end), stop: lv.chunks[chunk(st.p.x)], why: why, at: at, keys: keys };
}

module.exports = { Beginner: Beginner, dice: dice, play: play, api: api };
if (require.main !== module) return;
if (has('--keys')) {                                                   // --keys <ep> <level> [hero]: two recorded runs that got there, for test_speed.py and test_episode.py
  const at = args.indexOf('--keys'), E = api.EPISODES.find((e) => e.number === +args[at + 1]), i = +args[at + 2] - 1, h = +args[at + 3] || 0; let best = null, hard = null;
  api.useEpisode(E);
  for (let s = 1; s <= 24; s++) { const q = play(E, i, h, s, true); if (!q.done || q.sec > 170) continue; if (!best || q.sec < best.sec) best = q; if (!hard || q.hits > hard.hits) hard = q; }
  const out = (q) => ({ sec: q.sec, deaths: q.deaths, hits: q.hits, score: q.score, keys: q.keys.map((k) => k.toString(16)).join('') });      // the quickest, and the one that took the most punishment
  console.log(JSON.stringify(best ? Object.assign(out(best), { hard: out(hard) }) : { note: 'nobody got to the end' }));
  process.exit(0);
}
const mean = (a) => a.reduce((s, q) => s + q, 0) / a.length, mid = (a) => a.slice().sort((x, y) => x - y)[a.length >> 1];
const top = (list, key, n) => { const s = {}; let all = 0; list.forEach((q) => { for (const k in q[key]) { s[k] = (s[k] || 0) + q[key][k]; all += q[key][k]; } }); return Object.keys(s).sort((a, b) => s[b] - s[a]).slice(0, n).map((k) => k + ' ' + Math.round(100 * s[k] / all) + '%').join(', '); };
const rows = [];
for (const E of api.EPISODES) {
  if (EPS.indexOf(E.number) < 0 && !(OLD.indexOf(E.number) >= 0)) continue;
  api.useEpisode(E);
  for (let i = 0; i < api.levelCount(); i++) {
    const mode = api.levelMode(i); if (mode !== 'platform' && mode !== 'boss') continue;
    const all = []; let broken = '';
    try { for (let h = 0; h < 3; h++) for (let s = 1; s <= RUNS; s++) all.push(play(E, i, h, s)); } catch (e) { broken = e.message; }
    const row = { ep: E.number, level: i + 1, mode: mode, name: api.levelDef(i).name, fresh: OLD.indexOf(E.number) < 0, broken: broken };
    if (!broken) Object.assign(row, { end: mean(all.map((q) => (q.done ? 1 : 0))), first: mid(all.map((q) => q.first)), far: mid(all.map((q) => q.far)), deaths: mean(all.map((q) => q.deaths)), hits: mean(all.map((q) => q.hits)), min: mean(all.map((q) => q.sec)) / 60,
      why: top(all, 'why', 4), at: top(all, 'at', 6), stops: top(all.filter((q) => !q.done).map((q) => ({ s: { [q.stop]: 1 } })), 's', 3) });
    rows.push(row);
  }
}
if (has('--json')) console.log(JSON.stringify(rows));
else {
  console.log('ep level  mode      name                    end   1st life  wipeouts  hats   min  why');
  rows.forEach((q) => { if (q.broken) { console.log(' ' + q.ep + '  ' + q.level + '      ' + q.mode.padEnd(9) + ' ' + q.name.padEnd(22) + ' cannot be played yet: ' + q.broken); return; }
    console.log(' ' + q.ep + '  ' + q.level + '      ' + q.mode.padEnd(9) + ' ' + q.name.padEnd(22) + (Math.round(q.end * 100) + '%').padStart(5) + (Math.round(q.first * 100) + '%').padStart(9) + q.deaths.toFixed(1).padStart(10) + q.hits.toFixed(1).padStart(7) + q.min.toFixed(1).padStart(6) + '  ' + q.why + (q.stops ? '; gave up in ' + q.stops : ''));
    if (has('--where')) console.log('                                                                         ' + q.at); });
}
for (const mode of ['platform', 'boss']) {
  const base = rows.filter((q) => q.mode === mode && !q.fresh && !q.broken), hard = base.reduce((a, q) => (q.deaths > a.deaths ? q : a), base[0]), low = Math.min.apply(null, base.map((q) => q.end));
  if (base.length) console.log('hardest old ' + mode + ' level: ep ' + hard.ep + ' level ' + hard.level + ' with ' + hard.deaths.toFixed(1) + ' wipeouts a run; fewest get through: ' + Math.round(low * 100) + '%');
  rows.filter((q) => q.mode === mode && q.fresh).forEach((q) => {
    if (q.broken) { fails.push('ep ' + q.ep + ' level ' + q.level + ' cannot be played: ' + q.broken); return; }
    if (q.deaths > hard.deaths + 0.05) fails.push('ep ' + q.ep + ' level ' + q.level + ' (' + q.name + ') costs a beginner ' + q.deaths.toFixed(1) + ' wipeouts, the hardest old one ' + hard.deaths.toFixed(1));
    if (q.end < low - 0.02) fails.push('ep ' + q.ep + ' level ' + q.level + ' (' + q.name + ') lets only ' + Math.round(q.end * 100) + '% of beginners through, the worst old one ' + Math.round(low * 100) + '%');
  });
}
console.log('FAILS: ' + fails.length); fails.forEach((f) => console.log('  - ' + f));
process.exit(fails.length ? 1 : 0);
