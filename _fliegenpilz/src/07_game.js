/* ---------- 7. The game: Act 1 in the forest, the take-off, Act 2 over the roofs ---------- */
const G = { mode: 'boot', t: 0, wood: 0, deer: 0, mush: 0, trip: 0, tripT: 0, winter: 0, boost: 0, snap: 1, trauma: 0, mushT: 6, herd: null, sneak: false, sled: false, parked: false, toys: 0, ready: 0, airT: 0, laughT: 9, said: {}, seen: {}, gentle: CALM };
const K = { x: .6, z: 4.4, y: 0, vx: 0, vz: 0, rot: 0, act: null, carry: 0, creep: 0, sa: 0, sx: 0, sz: 0, foot: 0, side: 1, trail: [], lead: [], still: 0 };
const In = { x: 0, z: 0, keys: {}, axe: 0, creep: 0, go: null, to: null };   // go: something he was sent to. to: a point he is walking toward
const F = { want: null, boost: 0, surge: 0, rush: 0, roll: 0, barrel: 0, bdir: 1, star: 0, stars: 0, gold: 0, lap: 0, p: 0, s: 0, s0: 0, lat: 0, v: 0, alt: 0, spin: 0, t: 0, gifts: [], streak: 0, best: 0, cool: 0, missed: 0 };
let man, sled, sleigh, logsM, sun, hemi, fireL, manL, moonL, vHemi, vLamp, flamesF;
const shrooms = [], logs = [], groups = [], facing = a => V(Math.sin(a), 0, Math.cos(a));
const reached = (k) => G.said[k];
const trip01 = () => clamp(G.mush / TUNE.mushNeed);

/* ---------- captions: one tradition at a time ---------- */
const sayQ = [];
function tradition(name, sub) { if (G.said[name]) return; G.said[name] = 1; sayQ.push([name, sub]); }
function laughNow(kind = 'idle', force = 0) { const L = Snd.say(kind, force); if (stage() && (L || force)) man.laugh = Math.max(man.laugh, L || .9); return L; }   // the plain woodsman grumbles, he does not laugh
const hasSled = () => G.sled && !G.parked;

/* What is still to do, counted fresh every time it is asked for. One thing at a time; the counters show the rest. */
const herdHomeN = () => DEER.list.filter(d => d.st === 'home').length, todo = () => ({ wood: Math.max(0, (G.sled ? WOOD_ALL : TUNE.sledLogs) - G.wood), deer: Math.max(0, TUNE.deerNeeded - G.deer), gift: Math.max(0, TUNE.giftNeed - G.toys), mush: Math.max(0, TUNE.mushNeed - G.mush) });
function goal() {
  if (G.mode !== 'play') return ''; const q = todo(), pl = (n, a, b) => `${n} more ${n === 1 ? a : b}`, coming = logs.reduce((n, l) => n + (l.st === 'toPile'), 0), w = Math.max(0, q.wood - coming - K.carry), d = Math.max(0, q.deer - herdHomeN() - K.lead.length);
  if (G.ready) return 'Climb into the sleigh'; if (K.lead.length && d && G.herd) return `Sneak up on the next one, or lead ${K.lead.length === 1 ? 'it' : 'them'} home`; if (K.lead.length) return d ? `Lead ${K.lead.length === 1 ? 'it' : 'them'} home, then ${pl(d, 'reindeer', 'reindeer')}` : `Lead ${K.lead.length === 1 ? 'it' : 'them'} home to the rail`;
  if (!G.sled) return w ? pl(w, 'log', 'logs') + ' for a sled' : 'Take the wood home to the fire'; if (q.wood - coming > 0) return w ? pl(w, 'log', 'logs') + ' for the sleigh' : 'Take the wood home to the fire'; if (d) return 'Sneak up on ' + pl(d, 'reindeer', 'reindeer'); if (q.gift) return `Find ${pl(q.gift, 'present', 'presents')} for the sack`; if (q.mush) return `Eat ${pl(q.mush, 'mushroom', 'mushrooms')} to become Santa`; return 'Almost there';
}

/* ---------- trees and logs ---------- */
function setTree(t, m) { for (const s of t.set) { s.setMatrixAt(t.i, m); s.instanceMatrix.needsUpdate = true; } }
function nearestTree(r) { let b = null, bs = 1e9; for (const t of forest.trees) { if (t.st) continue; const dx = t.x - K.x, dz = t.z - K.z, d = Math.hypot(dx, dz) - t.r; if (d > r) continue; const s = d + Math.abs(angDiff(K.rot, Math.atan2(dx, dz))) * .55; if (s < bs) { bs = s; b = t; } } return b; }
function beat() { // a tap in time with the axe makes a clean stroke
  const A = K.act; if (!A || A.k !== 'chop' || !A.tree || A.sweet) return false; const at = TUNE.chopTime * .56, d = A.t - at; if (d < 0) { if (d > -.17) A.good = 1; else A.early = 1; } else if (d < .13 && A.hit) sweet(A); return true;
}
function sweet(A) { A.sweet = 1; const tr = A.tree; tr.hp--; tr.shake = 1.5; G.combo = (G.combo || 0) + 1; Snd.play('crack'); Snd.ring('deck', { v: 1.25 }); G.trauma = Math.min(1, G.trauma + .16); const p = V(tr.x + (K.x - tr.x) * .32, K.y + .95, tr.z + (K.z - tr.z) * .32); Bits.burst(0, p, 14, 6, { s: .09, t: 1.3, c: () => _c.clone().set(mpick([0xf2cf95, 0xe0b070])) }); Bits.burst(1, p, 10, 5, { s: .05, t: .7, c: gold }); if (tr.hp <= 0 && !tr.st) fell(tr); }
function axe() { // the axe button, on the ground
  if (K.act) { beat(); return; } const t = nearestTree(1.75);
  if (!t) { const keep = forest.keep.concat([{ ...BIGTREE }]).find(q => Math.hypot(q.x - K.x, q.z - K.z) < 2.3); if (keep) hint('Not this one. It looks as if it is waiting for something.', 'keep'); K.act = { k: 'chop', t: 0, tree: null }; Snd.play('swing'); return; }
  K.act = { k: 'chop', t: 0, tree: t };
}
function fell(t) {
  push(t, Math.atan2(t.x - K.x, t.z - K.z) + MR(-.12, .12)); G.chain = 1; if (Math.random() < .75 || G.wood < 5) laughNow('timber', 1); if (t.kind[0] === 's' && Math.random() < .5) Snd.play('squirrel');
}
function push(t, a) { t.st = 'fall'; t.f = 0; t.ax = V(Math.cos(a), 0, -Math.sin(a)); t.dir = V(Math.sin(a), 0, Math.cos(a)); t.ang = a; t.hit = 0; Snd.play('creak', { v: G.chain > 1 ? .6 : 1, x: t.x }); }
function domino(t) { // a falling tree takes down whatever it lands on
  const len = (t.kind[0] === 'b' ? 5.2 : 4.9) * t.s; for (const q of forest.trees) { if (q.st || q === t) continue; const dx = q.x - t.x, dz = q.z - t.z, along = dx * t.dir.x + dz * t.dir.z, side = Math.abs(dx * t.dir.z - dz * t.dir.x); if (along > .9 && along < len && side < .95 && Math.hypot(q.x - K.x, q.z - K.z) > 1.3) { G.chain = (G.chain || 1) + 1; push(q, t.ang + MR(-.3, .3)); G.trauma = Math.min(1, G.trauma + .25); Snd.play('crack', { v: .7 }); Snd.ring('deck', { v: 1.3 }); if (G.chain > 1) { say(['', '', 'Two at once', 'Three at once', 'Four at once'][G.chain] || G.chain + ' at once'); G.sayT = 1.5; if (G.chain === 2) laughNow('chain', 2); } if (G.chain > 4) return; return; } }
}
function stepTrees(dt) {
  for (const t of forest.trees) {
    if (t.shake > 0) { t.shake = Math.max(0, t.shake - dt * 3.4); if (!t.st) { _q.setFromAxisAngle(_v.set(1, 0, .4).normalize(), Math.sin(t.shake * 26) * t.shake * .035); setTree(t, _m.compose(_v.set(t.x, t.y, t.z), _q.multiply(new T.Quaternion().setFromAxisAngle(V(0, 1, 0), t.ry)), _s.setScalar(t.s))); } }
    if (t.st === 'fall') {
      t.f += dt / 1.25; const u = Math.min(1, t.f), ang = 1.5 * Math.pow(u, 2.7) + (u >= 1 ? 0 : Math.sin(u * 20) * .012 * (1 - u)); const q = new T.Quaternion().setFromAxisAngle(t.ax, ang).multiply(new T.Quaternion().setFromAxisAngle(V(0, 1, 0), t.ry)); setTree(t, _m.compose(_v.set(t.x, t.y + .25 * u, t.z), q, _s.setScalar(t.s))); if (!t.hit && u > .8) { t.hit = 1; domino(t); }
      if (u >= 1) {
        t.st = 'down'; t.f = 0; t.q = q; Snd.play('crash', { x: t.x }); G.trauma = Math.min(1, G.trauma + .42); if (Math.random() < .55) hide(t.x + t.dir.x * 1.5 + t.dir.z * .9, t.z + t.dir.z * 1.5 - t.dir.x * .9); scare(t.x, t.z, 9); const st = forest.stumps; st.setMatrixAt(st.count++, mat4(t.x, t.y, t.z, 0, t.ry, 0, t.s)); st.instanceMatrix.needsUpdate = true; const len = 4.6 * t.s, birchy = t.kind[0] === 'b';
        for (let i = 0; i < 7; i++) { const d = .7 + i / 6 * len, p = V(t.x + t.dir.x * d, groundH(t.x, t.z) + .35, t.z + t.dir.z * d); if (U.uSnow.value > .12) Bits.burst(2, p, 9, 3.2, { s: .13, t: 1.1, c: 0xe8f0ff, spread: .5 }); Bits.burst(3, p, 5, 2.6, { s: .1, t: 1.8, c: () => _c.clone().set(birchy ? mpick([0xd89a2c, 0xe2b04a]) : mpick([0x2f4a26, 0x3c5a2c, 0x6b4a22])), spread: .6 }); }
        for (let i = 0; i < TUNE.logsPerTree; i++) { const d = 1.1 + i * .82; let lx = t.x + t.dir.x * d + MR(-.12, .12), lz = t.z + t.dir.z * d + MR(-.12, .12); { const r = Math.hypot(lx, lz), e = EDGE - .8; if (r > e) { lx *= e / r; lz *= e / r; } } logs.push({ st: 'ground', x: lx, z: lz, y: .5, vy: MR(1.4, 2.4), ry: Math.atan2(t.dir.x, t.dir.z) + MR(-.35, .35), age: -i * .05, g: groundH(t.x + t.dir.x * d, t.z + t.dir.z * d) }); }
      }
    } else if (t.st === 'down') { t.f += dt * 2.2; const k = Math.max(.0001, 1 - t.f); setTree(t, _m.compose(_v.set(t.x + t.dir.x * t.f * 1.2, t.y + .25 - t.f * .3, t.z + t.dir.z * t.f * 1.2), t.q, _s.set(t.s * k, t.s * mix(1, k, .5), t.s * k))); if (t.f >= 1) t.st = 'gone'; }
  }
}
const cap = () => hasSled() ? TUNE.carrySled : TUNE.carryBack, onWay = () => logs.reduce((n, l) => n + (l.st === 'toMe'), 0);
function stepLogs(dt) {
  const inCamp = Math.hypot(K.x, K.z) < 9.4, room = cap() - K.carry - onWay(); let free = G.parked ? 0 : room, full = 0;
  for (const l of logs) {
    l.age += dt; if (l.age < 0) continue;
    if (l.st === 'ground') { l.vy -= 11 * dt; l.y += l.vy * dt; const f = .1 + U.uSnow.value * .1; if (l.y < f) { l.y = f; if (l.vy < -1) Snd.play('log', { v: .5, n: 3 }); l.vy = Math.abs(l.vy) * .32; if (l.vy < .4) l.vy = 0; } if (G.mode === 'play' && l.age > .4) { const d = Math.min(Math.hypot(l.x - K.x, l.z - K.z), hasSled() ? Math.hypot(l.x - K.sx, l.z - K.sz) : 9); if (d < 1.9) { if (free > 0) { free--; l.st = 'toMe'; l.f = 0; l.o = V(l.x, l.g + l.y, l.z); l.slot = cap() - free - 1; } else full = 1; } } }
    else if (l.st === 'toMe') { l.f += dt * 3.4; if (l.f >= 1) { l.st = 'dead'; K.carry++; pulse('cW'); Snd.play('log', { n: K.carry }); if (K.carry === cap()) hint(hasSled() ? 'The sled is full. Push it home to the fire.' : 'That is all he can carry. Take it home to the fire.', 'full'); } }
    else if (l.st === 'toPile') { l.f += dt * 2.3; if (l.f >= 1) { l.st = 'dead'; G.wood++; G.pile++; pulse('cW'); Snd.play('log', { n: G.wood + 2, v: 1.1 }); woodIn(); } }
  }
  if (full && K.full === undefined) K.full = 0; for (let i = logs.length - 1; i >= 0; i--) if (logs[i].st === 'dead') logs.splice(i, 1);
  if (G.mode === 'play' && inCamp && K.carry > 0) { K.give = (K.give || 0) - dt; if (K.give <= 0) { const coming = logs.reduce((n, l) => n + (l.st === 'toPile'), 0); if (G.wood + coming < WOOD_ALL) { K.give = .085; K.carry--; const p = hasSled() ? V(K.sx, K.y + .6, K.sz) : V(K.x, K.y + 1.1, K.z); logs.push({ st: 'toPile', age: 0, f: 0, o: p, slot: G.pile + coming, ry: K.rot, x: 0, z: 0, y: 0, g: 0 }); } else K.carry = 0; if (!K.carry && Math.random() < .5) laughNow('home', 0); } }
  if (G.sled && !G.parked && G.wood >= WOOD_ALL && !K.carry) { G.parked = true; hint('That is all the wood. The sled can rest.', 'enough', 5); }
}
function woodIn() {
  if (!G.sled && G.wood >= TUNE.sledLogs) { G.sled = true; G.pile -= TUNE.sledLogs; sled.visible = true; sled.userData.t = 0; K.sx = K.x + 1.4; K.sz = K.z; Snd.play('hammer'); Snd.play('hammer', { delay: .5 }); Bits.burst(0, V(K.sx, K.y + .4, K.sz), 18, 3, { s: .07, c: 0xe0b070 }); hint('A push sled. It carries sixteen logs at a time.', 'sled', 6); laughNow('home', 1); }
  hud.dirty = 1; checkSleigh();
}
function checkSleigh() { // logs, reindeer, presents and mushrooms: the sleigh flies when it has all four
  const q = todo(), all = !q.wood && !q.deer && !q.gift && !q.mush && G.sled; for (const [k, t] of [['wood', 'The sleigh is built'], ['deer', 'Eight reindeer'], ['gift', 'The sack is full']]) if (G.sled && !q[k] && !G.said['done' + k]) { G.said['done' + k] = 1; if (!all) { say(t); G.sayT = 2; Snd.play('born'); } }
  if (all && !G.ready) { G.ready = 1; tradition('The Sleigh', 'Climb in'); hint('The sleigh is ready. Climb in.', 'climb', 9); }
}
function drawLogs() {
  let c = 0; const put = (m) => { if (c < logsM.instanceMatrix.count) logsM.setMatrixAt(c++, m); }, up = V(0, 1, 0), home = new T.Matrix4();
  const carrySlot = i => { if (hasSled()) { const s = SLED_SLOT(i); return home.multiplyMatrices(sled.matrixWorld, mat4(s[0], s[1], s[2] + .02)); } const b = man.n.back; return home.multiplyMatrices(b.matrixWorld, mat4((i % 2 - .5) * .2, (i >> 1) * .19, 0, Math.PI / 2 - .12, 0, 0)); };
  for (const l of logs) { if (l.age < 0) continue; if (l.st === 'ground') put(_m.compose(_v.set(l.x, l.g + l.y, l.z), _q.setFromAxisAngle(up, l.ry), _s.setScalar(1.05))); else { let e; if (l.st === 'toMe') e = V().setFromMatrixPosition(carrySlot(Math.min(l.slot, cap() - 1))); else { const p = PILE_SLOT(Math.min(l.slot, 55)); e = V(...p); } const f = clamp(l.f), p = l.o.clone().lerp(e, f); p.y += Math.sin(f * Math.PI) * 1.3; put(_m.compose(p, _q.setFromEuler(_e.set(f * 6, mix(l.ry, 0, f), 0)), _s.setScalar(1))); } }
  for (let i = 0; i < K.carry; i++) put(carrySlot(i)); for (let i = 0; i < Math.min(G.pile, 56); i++) { const p = PILE_SLOT(i); put(mat4(p[0], p[1], p[2])); } logsM.count = c; logsM.instanceMatrix.needsUpdate = true;
}

/* ---------- toys, presents and glass baubles lying about the forest. Twelve fill the sack. ---------- */
const finds = [], TOYS = ['A tin star', 'A silver bell', 'A wooden horse', 'A spinning top', 'A little drum', 'A rag doll', 'A candle', 'A nutcracker', 'A red bauble', 'A gold bauble', 'A blue bauble', 'A green bauble', 'A violet bauble', 'A present', 'A present', 'A present', 'A present', 'A present'];
function toyGeos() {
  const mk = fn => { const b = new Batch(); fn((g, c, m) => b.add('toy', g, m, c, { exact: 1 })); return b.geo('toy'); }, P = Math.PI; return [
    mk(a => a(starGeo(.3, .1), 0xf0bd4a, mat4(0, .3, 0))), mk(a => { a(lathe([[.03, .5], [.1, .47], [.15, .3], [.19, .14], [.25, .06], [.24, .03]], 16), 0xd8e0ea); a(ball(.06), 0xb9862e, mat4(0, .04, 0)); a(new T.TorusGeometry(.05, .015, 6, 12), 0xc8161c, mat4(0, .54, 0)); }),
    mk(a => { a(rbox(.4, .2, .16, .05), 0xc98a4a, mat4(0, .32, 0)); a(rbox(.13, .28, .12, .04), 0xc98a4a, mat4(.2, .5, 0, 0, 0, -.35)); a(rbox(.24, .12, .11, .04), 0xc98a4a, mat4(.32, .62, 0, 0, 0, -.3)); for (const x of [-.14, .14]) for (const z of [-.05, .05]) a(cyl(.022, .026, .24, 6), 0xa06a34, mat4(x, .14, z)); for (const z of [-.08, .08]) a(new T.TorusGeometry(.32, .02, 5, 14, 1.5), 0xc8161c, mat4(0, .34, z, 0, 0, -P / 2 - .75)); a(rbox(.16, .06, .19, .02), 0xc8161c, mat4(-.02, .44, 0)); a(rbox(.06, .22, .05, .02), 0x3a2414, mat4(.13, .6, 0, 0, 0, -.3)); }),
    mk(a => { a(lathe([[.01, 0], [.05, .06], [.24, .24], [.25, .3], [.1, .38], [.03, .4], [.03, .52], [.05, .54]], 18), 0x2f6fb0); a(cyl(.252, .252, .035, 18), 0xf0bd4a, mat4(0, .27, 0)); a(cyl(.19, .22, .03, 18), 0xc8161c, mat4(0, .2, 0)); }),
    mk(a => { a(cyl(.22, .22, .24, 18), 0xb3161c, mat4(0, .2, 0)); for (const y of [.09, .31]) a(cyl(.235, .235, .045, 18), 0xf0bd4a, mat4(0, y, 0)); a(cyl(.21, .21, .02, 18), 0xf4ead2, mat4(0, .335, 0)); for (const s of [-1, 1]) { a(cyl(.014, .014, .42, 5), 0xc98a4a, mat4(s * .05, .38, 0, 0, s * .5, P / 2 + s * .1)); a(ball(.03, 7), 0xc98a4a, mat4(s * .24, .38 + .02, -s * .1)); } }),
    mk(a => { a(lathe([[.2, .02], [.17, .18], [.08, .34], [.05, .37]], 14), 0x4a7a4a); a(ball(.11, 12), 0xf0c8a0, mat4(0, .46, 0)); a(ball(.118, 12), 0xb0602a, mat4(0, .485, -.025)); for (const s of [-1, 1]) { a(ball(.045, 8), 0xb0602a, mat4(s * .12, .44, 0)); a(cyl(.03, .04, .2, 7), 0xf4ead2, mat4(s * .14, .28, 0, 0, 0, s * .9)); a(ball(.014, 6), 0x20140c, mat4(s * .04, .47, .1)); } }),
    mk(a => { a(cyl(.055, .06, .34, 12), 0xfff0d0, mat4(0, .24, 0)); a(lathe([[.0, .02], [.17, .03], [.19, .07], [.17, .05], [.05, .07]], 16), 0xf0bd4a); a(cone(.03, .1, 8), 0xffb040, mat4(0, .47, 0)); }),
    mk(a => { a(rbox(.18, .24, .13, .03), 0xc8161c, mat4(0, .34, 0)); a(rbox(.15, .16, .13, .03), 0xf0c8a0, mat4(0, .54, 0)); a(cyl(.085, .09, .17, 12), 0x1c1a24, mat4(0, .7, 0)); a(cyl(.092, .092, .03, 12), 0xf0bd4a, mat4(0, .63, 0)); a(rbox(.1, .07, .03, .01), 0xffffff, mat4(0, .5, .06)); a(rbox(.1, .09, .05, .02), 0xf4f0e8, mat4(0, .44, .05)); for (const s of [-1, 1]) { a(cyl(.04, .035, .24, 8), 0x24407a, mat4(s * .05, .13, 0)); a(rbox(.08, .05, .13, .02), 0x14100e, mat4(s * .05, .025, .02)); a(cyl(.032, .032, .22, 8), 0xc8161c, mat4(s * .125, .35, 0)); a(ball(.05, 8), 0xf0bd4a, mat4(s * .1, .45, 0)); a(ball(.014, 6), 0x14100e, mat4(s * .035, .57, .066)); } }) ]; }
const baubleGeo = c => { const b = new Batch(); b.add('toy', ball(.24, 20), mat4(0, .25, 0), c, { exact: 1 }); b.add('toy', cyl(.07, .08, .08, 12), mat4(0, .51, 0), 0xf0bd4a, { exact: 1 }); b.add('toy', new T.TorusGeometry(.05, .013, 6, 14), mat4(0, .58, 0), 0xf0bd4a, { exact: 1 }); for (const y of [.17, .33]) b.add('toy', new T.TorusGeometry(Math.sqrt(.0576 - (y - .25) * (y - .25)) + .004, .014, 6, 24), mat4(0, y, 0, Math.PI / 2, 0, 0), 0xffe9b0, { exact: 1 }); return b.geo('toy'); };
function initToys() {
  const g = toyGeos().concat([0xd01218, 0xf2b632, 0x2a6fd6, 0x1f9a4c, 0x9a3fd0].map(baubleGeo)); forest.toys = g.map(q => new T.Mesh(q, M.toy)).concat([0, 1, 2, 3, 4].map(k => { const m = present(k); m.userData.big = 1.75; return m; }));
  const gl = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: smallU(), vertexShader: SMALL_GLSL + 'varying vec2 vU; varying float vI; void main(){ vU = uv * 2. - 1.; vec4 c = viewMatrix * modelMatrix * vec4(0., .42, 0., 1.); vI = modelMatrix[3].x + modelMatrix[3].z; c.xy += position.xy * 2.6; c.z += .7; gl_Position = projectionMatrix * bend(c); }', fragmentShader: SMALL_GLSL + 'varying vec2 vU; varying float vI; void main(){ float d = length(vU), p = .75 + .25 * sin(uTime * 2.4 + vI); float ray = max(0., 1. - abs(vU.x * vU.y) * 90.) * smoothstep(.95, .1, d) * pow(.5 + .5 * sin(uTime * 1.7 + vI * 1.7), 6.); gl_FragColor = vec4(vec3(1.25, .78, .25) * (pow(max(1. - d, 0.), 2.2) * .62 * p + ray * .55), 1.); }' }), pl = new T.PlaneGeometry(1, 1);
  forest.toys.forEach(m => { m.castShadow = true; m.visible = false; forest.scene.add(m); const h = m.userData.halo = new T.Mesh(pl, gl); h.renderOrder = 7; h.visible = false; h.frustumCulled = false; forest.scene.add(h); }); strew();
}
const nextToy = () => { const L = forest.toys.map((m, i) => i).filter(i => !forest.toys[i].userData.used); return L.length ? mpick(L) : -1; };
function hide(x, z) { const i = nextToy(); if (i < 0 || Math.hypot(x, z) > EDGE - 1.5) return false; const m = forest.toys[i]; m.userData.used = 1; m.visible = m.userData.halo.visible = true; m.userData.halo.position.set(x, lift(x, z), z); m.scale.setScalar(m.userData.big || .95); finds.push({ m, i, x, z, t: 0, st: 'lie', ry: MR(TAU) }); return true; }
function strew(n = 13) { // spread evenly round the forest, clear of trunks and water, some near and some far
  for (let i = 0; i < n; i++) for (let k = 0; k < 40; k++) { const a = (i + MR(.15, .85)) / n * TAU, r = i < 3 ? MR(11.5, 14) : MR(13, 31), x = Math.sin(a * 5 % TAU) * r, z = Math.cos(a * 5 % TAU) * r; if (streamD(x, z) < 1.6 || forest.trees.some(t => !t.st && (Math.hypot(t.x - x, t.z - z) < 1.8 || (Math.abs(t.x - x) < 1.5 && t.z > z && t.z - z < 4))) || forest.solids.some(q => Math.hypot(q.x - x, q.z - z) < q.r + .8) || finds.some(q => Math.hypot(q.x - x, q.z - z) < 5)) continue; if (hide(x, z)) break; }
}
function stepFinds(dt) {
  for (let i = finds.length - 1; i >= 0; i--) { const f = finds[i]; f.t += dt; if (f.st === 'lie') { f.m.position.set(f.x, lift(f.x, f.z) - .02, f.z); f.m.rotation.set(-.5, f.ry, .28); if (Math.random() < dt * 9) Bits.one(1, f.x + MR(-.35, .35), f.m.position.y + MR(.2, .9), f.z + MR(-.35, .35), 0, .7, 0, .04, 1.1, gold()); if (G.mode === 'play' && !K.act && Math.hypot(f.x - K.x, f.z - K.z) < 1.15) { f.st = 'up'; f.t = 0; f.m.userData.halo.visible = false; K.act = { k: 'find', t: G.toys ? .12 : 0, quick: G.toys > 0, f, face: Math.atan2(f.x - K.x, f.z - K.z) }; } } }
}
function pocket(f) { G.toys++; hud.dirty = 1; f.m.visible = false; finds.splice(finds.indexOf(f), 1); pulse('cT'); if (G.toys === 1) hint('Presents for the sack. The sleigh needs twelve.', 'sack', 6); checkSleigh(); }

/* ---------- fly agarics: a white-warted button, then a red dome, then an open cap ---------- */
const openTo = (m, g) => { const I = m.morphTargetInfluences; I[0] = g < .5 ? g * 2 : 2 - g * 2; I[1] = Math.max(0, g * 2 - 1); };
function initShrooms() {
  const keep = seed, all = [1, 2, 3].map(k => { const L = [0, .5, 1].map(o => { seed = 90 + k; return agaricGeo(true, { open: o, egg: 1 }); }), g = L[0]; g.morphAttributes.position = [L[1].attributes.position, L[2].attributes.position]; g.morphAttributes.normal = [L[1].attributes.normal, L[2].attributes.normal]; return g; }); seed = keep;
  for (let i = 0; i < 9; i++) { const m = new T.Mesh(all[i % 3], M.agaric); m.castShadow = m.receiveShadow = true; m.visible = false; m.frustumCulled = false; forest.scene.add(m); shrooms.push({ mesh: m, st: 'off', t: 0, x: 0, z: 0, g: 0 }); } forest.heroGeo = all;
}
function sprout(x, z) { // one pushes up within sight, close to a birch or a spruce, always clear of the camp
  const s = shrooms.find(q => q.st === 'off'); if (!s) return; if (x === undefined) { let best = null, bs = -1e9; for (let i = 0; i < 60; i++) { const a = MR(TAU), r = MR(3.2, 6.2), px = K.x + Math.sin(a) * r * (camera.aspect < 1 ? .62 : 1), pz = K.z + Math.cos(a) * r; if (Math.hypot(px, pz) > EDGE - 2 || Math.hypot(px, pz) < 10 || streamD(px, pz) < 1.7) continue; let near = 9, bad = 0; for (const t of forest.trees) if (!t.st) { const d = Math.hypot(t.x - px, t.z - pz); near = Math.min(near, d); if (d < .75) bad = 1; } if (bad || forest.solids.some(q => Math.hypot(q.x - px, q.z - pz) < q.r + .5) || shrooms.some(q => q.st !== 'off' && Math.hypot(q.x - px, q.z - pz) < 1.6)) continue; const sc = -Math.abs(near - 1.2) - Math.abs(a - Math.PI) * .12 + MR(.6); if (sc > bs) { bs = sc; best = [px, pz]; } } if (!best) return false; [x, z] = best; }
  Object.assign(s, { st: 'up', t: 0, g: 0, hop: 0, x, z, ry: MR(TAU), s: MR(.86, 1.08), tilt: MR(-.12, .12) }); s.mesh.visible = true; Snd.play('pop', { x }); const p = V(x, lift(x, z) + .1, z); Bits.burst(U.uSnow.value > .3 ? 2 : 3, p, 12, 2.4, { s: .07, t: .9, c: U.uSnow.value > .3 ? 0xeaf2ff : 0x8a5a2a }); Bits.burst(1, p, 8, 1.6, { s: .03, t: 1.1, c: () => glowPal(2) });
  if (G.trip > .55) for (let i = 0; i < 3; i++) Bits.burst(4, p, 3, 1.4, { s: .07, t: 1.4, c: () => glowPal(2) });
  hint('A fly agaric is coming up. He needs twelve to become Santa Claus.', 'mush', 7); if (Math.random() < .4) laughNow('spy'); return true;
}
function stepShrooms(dt) {
  if (G.mode === 'play' && !K.act) { G.mushT -= dt; if (G.mushT <= 0) { // they come as fast as the work goes, so the change lasts the whole of the forest
    const up = shrooms.filter(s => s.st === 'up').length, q = todo(), p = (1 - q.wood / WOOD_ALL * (G.sled ? 1 : 0) - (G.sled ? 0 : 1)) * .4 + (1 - q.deer / TUNE.deerNeeded) * .3 + (1 - q.gift / TUNE.giftNeed) * .3, last = !q.wood && !q.deer && !q.gift, let_ = last ? TUNE.mushNeed : Math.min(TUNE.mushNeed, 2.2 + p * 11.5); G.mushT = up >= (last ? 3 : TUNE.mushMax) || G.mush + up + 1 > let_ ? .8 : sprout() ? (last ? 2.2 : TUNE.mushEvery * MR(.8, 1.1)) : 1; } }
  for (const s of shrooms) { // it swells in little hops you can watch
    if (s.st !== 'up') continue; s.t += dt; const m = s.mesh, far = Math.hypot(s.x - K.x, s.z - K.z), N = 7, q = clamp((s.t - .9) / TUNE.mushGrow) * N, n = Math.floor(q), f = q - n, up = sstep(.72, .98, f), was = s.g; s.g = Math.min(1, (n + up) / N); if (n + (f > .72) > s.hop && s.g < 1) { s.hop = n + 1; if (far < 13) { Snd.play('pop', { x: s.x, v: .22, rate: 1.5 - s.g * .5 }); Bits.burst(1, _v.set(s.x, lift(s.x, s.z) + .4, s.z), 4, 1.2, { s: .025, t: .7, c: () => glowPal(1.6) }); } }
    openTo(m, s.g); const k = spring(clamp(s.t / .9)), sq = Math.sin(clamp((f - .72) / .28) * Math.PI) * (s.g < 1 ? .16 : 0), big = s.s * mix(.62, 1.12, s.g) * k, w = 1 + G.trip * 2 + (s.g >= 1 ? .8 : 0); m.position.set(s.x, lift(s.x, s.z) - .3 * (1 - Math.min(1, s.t * 3)), s.z); m.rotation.set(s.tilt + Math.sin(s.t * 2.1) * .03 * w, s.ry, Math.sin(s.t * 1.7) * .03 * w); m.scale.set(big * (1 - sq * .7), big * (1 + sq), big * (1 - sq * .7));
    if (s.g >= 1 && was < 1 && far < 15) { Snd.play('find', { v: .6 }); Bits.burst(4, _v.set(s.x, m.position.y + 1, s.z), 8, 2.2, { s: .07, t: 1.1, c: () => glowPal(2) }); }
    if (Math.random() < dt * (2.2 + (s.g >= 1 ? 4 : 0))) Bits.one(1, s.x + MR(-.35, .35), m.position.y + .7, s.z + MR(-.35, .35), 0, .4, 0, .024, 1.2, glowPal(1.6)); if (far > 34) { s.st = 'off'; m.visible = false; } }
}
function swallow() {
  const was = stage(); G.mush++; const now = stage(), up = now > was; G.tripT = trip01(); G.boost = TUNE.boostTime; Object.assign(U.uPulse.value, { x: K.x, y: K.z, z: 0, w: 1 }); pulse('cM'); hud.dirty = 1; const p = V(K.x, K.y + 1.6, K.z); Bits.burst(4, p, (PHONE ? 14 : 22) * (up ? 1.8 : 1), up ? 5 : 3.2, { s: up ? .14 : .1, t: 1.7, c: () => glowPal(2.2), spread: .3 }); man.jolly = up ? 2.6 : 1.4;
  if (up) { // one step nearer: a banner, a swell from the orchestra, and a different man
    say(STAGE_NAMES[now], ['', 'He has begun to laugh', 'He cannot stop laughing', 'He is not himself any more', 'All twelve mushrooms'][now]); G.sayT = 3.4; G.said[STAGE_NAMES[now]] = 1; if (now === 4) stat('santa', 'all twelve mushrooms'); Snd.play('stage', { i: now }); Bits.burst(1, p, 40, 6, { s: .07, t: 1.5, c: gold, spread: .5 }); G.trauma = .35; G.laughT = 9;
  } else Snd.play('shimmer');
  const m = G.mush; setTimeout(() => { if (G.mode === 'play') laughNow(up ? 'up' + now : m === 10 ? 'beard' : 'eat', up ? 2 : 1); }, up ? 700 : 160);
  if (m === 1) hint('Quick feet for a while. The reindeer still hear him run.', 'boost', 6); checkSleigh();
}

/* ---------- reindeer: heads down, heads up, gone ---------- */
function initDeer() {
  DEER.init(14); DEER.to(forest.scene); let i = 0;
  [3, 3, 3, 3, 2].forEach((n, g) => { const gl = [0, 2, 3, 5, 6][g], gr = { g: gl, d: [], st: 'graze', t: MR(1, 4), notice: 0 }; for (let k = 0; k < n; k++) { const d = DEER.list[i++]; d.gr = gr; gr.d.push(d); } groups.push(gr); }); herdHome();
}
function herdHome() { [0, 2, 3, 5, 6].forEach((gl, g) => { const gr = groups[g]; Object.assign(gr, { g: gl, x: GLADES[gl].x, z: GLADES[gl].z, st: 'graze', t: MR(1, 4), notice: 0, up: 0 }); gr.d.forEach((d, k) => { const a = k / gr.d.length * TAU + g; Object.assign(d, { st: 'graze', x: GLADES[gl].x + Math.cos(a) * 1.9, z: GLADES[gl].z + Math.sin(a) * 1.9, rot: a + 1.4 + k, up: 0, tackS: 0, v: 0, gone: false, look: 0, slot: -1 }); }); }); }
function bolt(gr) { // to the emptiest glade far from him
  let b = -1, bs = -1e9; GLADES.forEach((g, i) => { if (i === gr.g) return; const s = Math.hypot(g.x - K.x, g.z - K.z) - (groups.some(q => q !== gr && q.g === i && q.d.some(d => d.st !== 'rail' && d.st !== 'lead')) ? 40 : 0) - Math.hypot(g.x - GLADES[gr.g].x, g.z - GLADES[gr.g].z) * .35; if (s > bs) { bs = s; b = i; } });
  flee(gr, GLADES[b].x, GLADES[b].z); gr.g = b; { const q = gr.d.find(d => d.st === 'bolt') || K; Snd.play('snort', { x: q.x }); } if (stage() < 2 || Math.random() < .5) setTimeout(() => { if (G.mode === 'play') laughNow('lost', 1); }, 700); hint('They bolted. Creep, and stand quite still when their heads come up.', 'bolted', 6);
}
function flee(gr, x, z) { gr.x = x; gr.z = z; gr.st = 'bolt'; gr.notice = 0; gr.t = 0; let k = 0; for (const d of gr.d) if (d.st === 'graze' || d.st === 'bolt') { d.st = 'bolt'; d.to = V(x + Math.cos(k * 2.3) * 1.9, 0, z + Math.sin(k * 2.3) * 1.9); d.wait = k++ * .08; } }
function scare(x, z, r) { for (const gr of groups) if (gr.d.some(d => d.st === 'graze' && Math.hypot(d.x - x, d.z - z) < r)) bolt(gr); }
function steer(d, tx, tz, v, dt) { // walk or run toward a point, round the trees
  let dx = tx - d.x, dz = tz - d.z; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; for (const t of forest.trees) { if (t.st) continue; const ex = d.x - t.x, ez = d.z - t.z, e = Math.hypot(ex, ez); if (e < 1.7) { const k = (1.7 - e) * 1.5; dx += ex / e * k; dz += ez / e * k; } } const a = Math.atan2(dx, dz); d.rot = dampAng(d.rot, a, 7, dt); d.v = damp(d.v, v, 5, dt); d.x += Math.sin(d.rot) * d.v * dt; d.z += Math.cos(d.rot) * d.v * dt; return l;
}
function stepDeer(dt) {
  const sp = Math.hypot(K.vx, K.vz), A = K.act, loud = sp > 2.7 || (A && A.k === 'chop' && A.tree); let nb = null, nd = 1e9;   // running and chopping carry; nothing he has eaten makes him quiet
  for (const gr of groups) {
    const wild = gr.d.filter(d => d.st === 'graze'); gr.near = 1e9; if (!wild.length) { if (gr.st === 'bolt' && !gr.d.some(d => d.st === 'bolt')) gr.st = 'graze'; continue; }
    let near = 1e9; for (const d of wild) near = Math.min(near, Math.hypot(d.x - K.x, d.z - K.z)); gr.near = near; gr.t -= dt; if (near < nd) { nd = near; nb = gr; }
    if (gr.t <= 0) { gr.st = gr.st === 'look' ? 'graze' : 'look'; const q = gr.st === 'look' ? TUNE.lookT : TUNE.grazeT; gr.t = MR(q[0], q[1]); if (gr.st === 'look' && near < 14) Snd.play('grunt', { v: .8, x: wild[0].x }); }
    gr.up = damp(gr.up || 0, gr.st === 'look' ? 1 : 0, 6, dt); const seen = gr.st === 'look' && gr.up > .6 && sp > .7 && near < TUNE.sight, heard = loud && near < TUNE.earshot; const rate = (seen ? mix(1.3, .8, near / TUNE.sight) : 0) + (heard ? mix(1.5, .75, near / TUNE.earshot) : 0);
    if (G.mode === 'play') { if (rate) gr.notice += rate * dt / TUNE.noticeT; else gr.notice = Math.max(0, gr.notice - dt * .8); if (gr.notice >= 1) { bolt(gr); continue; } } else gr.notice = 0;
    if (near < 13 && wanted()) hint(TOUCH() ? 'Hold Creep while their heads are down. Let go when they look up.' : 'Hold the button to creep while their heads are down. Let go when they look up.', 'creep', 8); if (near < 8 && K.creep > .5 && (G.whis || 0) < G.t) { G.whis = G.t + 40; laughNow('creep', 1); }
  }
  G.herd = G.mode === 'play' && wanted() && nd < 14 ? nb : null; G.sneak = !!G.herd && nd < 12 && sp < 2.7 && !A && (K.creep > .4 || G.sneak);
  for (const d of DEER.list) {
    if (d.gone) continue; let look = 0;
    if (d.st === 'graze') { d.up = damp(d.up, d.gr.st === 'look' ? 1 : 0, 5 + d.i % 3, dt); const dist = Math.hypot(d.x - K.x, d.z - K.z), toMe = Math.atan2(K.x - d.x, K.z - d.z); if (d.up > .5) look = clamp(angDiff(d.rot, toMe), -1.1, 1.1); if (d.up < .3 && Math.sin(G.t * .35 + d.i * 2.1) > .55) { const h = d.gr; steer(d, h.x + Math.cos(d.i * 2.4 + G.t * .05) * 2.4, h.z + Math.sin(d.i * 2.4 + G.t * .05) * 2.4, .45, dt); } else d.v = damp(d.v, 0, 6, dt); for (const e of DEER.list) if (e !== d && e.st === 'graze') { const x = d.x - e.x, z = d.z - e.z, l = Math.hypot(x, z); if (l < 1.5 && l > .01) { d.x += x / l * dt * (1.5 - l); d.z += z / l * dt * (1.5 - l); } } }
    else if (d.st === 'bolt') { d.wait -= dt; d.up = damp(d.up, 1, 12, dt); if (d.wait < 0) { const l = steer(d, d.to.x, d.to.z, 9.2, dt); d.bt = (d.bt || 0) + dt; if (l < 1.8 || d.bt > 14) { d.bt = 0; d.st = 'graze'; if (!d.gr.d.some(e => e.st === 'bolt')) { d.gr.st = 'look'; d.gr.t = 1.2; } } if (Math.random() < dt * 7) Bits.burst(U.uSnow.value > .3 ? 2 : 3, V(d.x, groundH(d.x, d.z) + .1, d.z), 3, 2, { s: .08, t: .7, c: U.uSnow.value > .3 ? 0xeaf2ff : 0x8a5a2a }); } }
    else if (d.st === 'lead') { const k = K.lead.indexOf(d), gap = (hasSled() && K.behind ? 3 : 1.9) + k * 2.1; let L = 0, p = V(K.x, 0, K.z), tx = K.x, tz = K.z; for (let i = K.trail.length - 1; i >= 0; i--) { const q = K.trail[i], s = Math.hypot(q[0] - p.x, q[1] - p.z); L += s; p.set(q[0], 0, q[1]); tx = q[0]; tz = q[1]; if (L >= gap) break; } const l = Math.hypot(tx - d.x, tz - d.z); d.up = damp(d.up, 1, 5, dt); if (l > .35) steer(d, tx, tz, Math.min(7.6, l * 2.6), dt); else d.v = damp(d.v, 0, 8, dt); if (Math.hypot(d.x, d.z) < 9.6 && Math.hypot(K.x, K.z) < 9.6) { d.st = 'home'; d.slot = nextSlot(); K.lead.splice(k, 1); } }
    else if (d.st === 'home') { const tx = RAIL.x - 1.25, tz = RAIL.z - 3.9 + d.slot * 1.1, far = d.x > RAIL.x - .6; const gx = far ? RAIL.x + .3 : tx, gz = far ? RAIL.z + (d.z > RAIL.z ? 6 : -5.6) : tz; const round = far && Math.abs(d.z - gz) > .9; const l = steer(d, round ? gx + .6 : (far ? RAIL.x - 1.6 : tx), round ? gz : (far ? gz : tz), 4.2, dt); d.up = 1; d.ht = (d.ht || 0) + dt; if ((!far && l < .5) || d.ht > 6) { d.st = 'rail'; d.ht = 0; G.deer++; pulse('cD'); hud.dirty = 1; Snd.play('bells', { n: 8 }); Bits.burst(1, V(d.x, d.y + 1.3, d.z), 14, 2, { s: .03, c: gold }); if (G.deer === 1) tradition('The Bells'); laughNow('home'); checkSleigh(); } }
    else if (d.st === 'rail') { const tx = RAIL.x - 1.25, tz = RAIL.z - 3.9 + d.slot * 1.1; d.x = damp(d.x, tx, 5, dt); d.z = damp(d.z, tz, 5, dt); d.rot = dampAng(d.rot, Math.PI / 2, 6, dt); d.v = 0; d.up = damp(d.up, Math.sin(G.t * .4 + d.i * 1.9) > -.2 ? 1 : .15, 3, dt); d.tackS = damp(d.tackS, 1, 6, dt); look = Math.sin(G.t * .5 + d.i * 3) * .5; }
    if (d.st !== 'team') { d.y = groundH(d.x, d.z) + U.uSnow.value * .05; d.root.position.set(d.x, d.y, d.z); d.root.rotation.set(0, d.rot, 0); DEER.pose(d, dt, d.v, { look }); d.trk = (d.trk || 0) + d.v * dt; if (d.trk > .42) { d.trk = 0; const s = (d.hs = -(d.hs || 1)); Stamps.add(d.x + Math.cos(d.rot) * .13 * s, d.z - Math.sin(d.rot) * .13 * s, .13, .15, d.rot, 1, .8); } }
  }
}
const nextSlot = () => { const used = DEER.list.map(d => d.slot); for (const i of [4, 3, 5, 2, 6, 1, 7, 0]) if (!used.includes(i)) return i; return 0; };

/* ---------- one button: whatever makes sense where he stands ---------- */
const wanted = () => G.deer + K.lead.length + DEER.list.filter(d => d.st === 'home').length < TUNE.deerNeeded;
function target() {
  if (G.mode !== 'play' || K.act) return null; if (G.ready && Math.hypot(K.x - STOCKS.x, K.z - STOCKS.z) < 3.6) return { k: 'climb', x: STOCKS.x, y: 2.4, z: STOCKS.z };
  let b = null, bd = 2.1; for (const s of shrooms) if (s.st === 'up' && s.t > .35) { const d = Math.hypot(s.x - K.x, s.z - K.z); if (d < bd) { bd = d; b = { k: 'mush', s, x: s.x, y: lift(s.x, s.z) + 1.35, z: s.z }; } } if (b) return b;
  bd = TUNE.ropeR; if (wanted()) for (const d of DEER.list) if (d.st === 'graze') { const l = Math.hypot(d.x - K.x, d.z - K.z); if (l < bd) { bd = l; b = { k: 'deer', d, x: d.x, y: d.y + 2.3, z: d.z }; } } return b;
}
function grab() {
  const t = target(); if (!t) return false; K.rot0 = Math.atan2(t.x - K.x, t.z - K.z); In.go = null;
  if (t.k === 'climb') { launch(); return true; } if (t.k === 'mush') { K.act = { k: 'eat', t: 0, s: t.s, face: K.rot0 }; t.s.st = 'held'; Snd.play('pick'); if (!G.mush) laughNow('smell', 2); } else { K.act = { k: 'rope', t: 0, d: t.d, face: K.rot0 }; Snd.play('rope'); } return true;
}
const nearHerd = () => { let b = null, bd = 14; if (G.mode === 'play' && wanted()) for (const d of DEER.list) if (d.st === 'graze') { const l = Math.hypot(d.x - K.x, d.z - K.z); if (l < bd) { bd = l; b = d; } } return b; };
function act() { if (G.mode !== 'play') return; if (K.act) { beat(); return; } if (grab()) return; const d = context() === 'creep' && nearHerd(); if (d) { send({ k: 'stalk', o: d, x: d.x, z: d.z }); return; } axe(); }
const letGo = () => { if (In.go && In.go.k === 'stalk') { In.go = null; } };   // let go of Creep and he stands still
const context = () => { const t = target(); if (t) return t.k; if (K.act && K.act.k === 'chop') return 'chop'; const tr = nearestTree(1.75), h = nearHerd(); if (h && !(tr && Math.hypot(h.x - K.x, h.z - K.z) > 11.5)) return 'creep'; return tr ? 'chop' : 'axe'; };

/* Sent by a tap or a click: he finds a way there by himself and does what the thing is for.
   The forest is a grid of half-unit cells; the way is the shortest one (A*), then pulled straight. */
const NAV = { n: 148, c: .5, b: new Uint8Array(148 * 148), g: new Float32Array(148 * 148), from: new Int32Array(148 * 148), at: v => clamp(Math.floor(v / .5) + 74, 0, 147), pos: i => (i - 73.5) * .5 };
function navMap() { const { n, c, b } = NAV; b.fill(0); const put = (x, z, r) => { const R_ = r + .4, i0 = NAV.at(x - R_), i1 = NAV.at(x + R_), j0 = NAV.at(z - R_), j1 = NAV.at(z + R_); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (Math.hypot(NAV.pos(i) - x, NAV.pos(j) - z) < R_) b[j * n + i] = 1; }; for (const t of forest.trees) if (!t.st) put(t.x, t.z, t.r); for (const q of forest.solids) put(q.x, q.z, q.r); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if (Math.hypot(NAV.pos(i), NAV.pos(j)) > EDGE + .3) b[j * n + i] = 1; }
function clearLine(x0, z0, x1, z1) { const l = Math.hypot(x1 - x0, z1 - z0), k = Math.ceil(l / .22); for (let i = 1; i < k; i++) { const t = i / k; if (NAV.b[NAV.at(mix(z0, z1, t)) * NAV.n + NAV.at(mix(x0, x1, t))]) return false; } return true; }
function route(x1, z1, stop) {
  const { n, b, g, from } = NAV, x0 = K.x, z0 = K.z; navMap(); if (clearLine(x0, z0, x1, z1)) return [[x1, z1]]; let si = NAV.at(x0), sj = NAV.at(z0); if (b[sj * n + si]) { let bd = 1e9, q = null; for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) { const I = si + i, J = sj + j; if (I < 0 || J < 0 || I >= n || J >= n || b[J * n + I]) continue; const d = i * i + j * j; if (d < bd) { bd = d; q = [I, J]; } } if (q) [si, sj] = q; }
  g.fill(1e9); const heap = [], push_ = (k, f) => { let i = heap.length; heap.push([f, k]); while (i) { const p = i - 1 >> 1; if (heap[p][0] <= f) break; heap[i] = heap[p]; heap[p] = [f, k]; i = p; } }, pop = () => { const r = heap[0], l = heap.pop(); if (heap.length) { let i = 0; for (;;) { let c = i * 2 + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[c][0] >= l[0]) break; heap[i] = heap[c]; i = c; } heap[i] = l; } return r; };
  const s = sj * n + si; g[s] = 0; from[s] = -1; const H = (i, j) => Math.hypot(NAV.pos(i) - x1, NAV.pos(j) - z1); push_(s, H(si, sj)); let end = -1, best = s, bh = 1e9, it = 0; while (heap.length && it++ < 16000) { const [f, k] = pop(), i = k % n, j = (k - i) / n, h = H(i, j); if (f > g[k] + h + 1e-3) continue; if (h < bh) { bh = h; best = k; } if (h <= Math.max(.36, stop * .85)) { end = k; break; } for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { if (!di && !dj) continue; const I = i + di, J = j + dj; if (I < 0 || J < 0 || I >= n || J >= n) continue; const q = J * n + I; if (b[q] || (di && dj && (b[j * n + I] || b[J * n + i]))) continue; const c = g[k] + (di && dj ? .7071 : .5); if (c < g[q] - 1e-4) { g[q] = c; from[q] = k; push_(q, c + H(I, J)); } } }
  const raw = []; for (let k = end >= 0 ? end : best; k >= 0; k = from[k]) raw.push([NAV.pos(k % n), NAV.pos((k - k % n) / n)]); raw.reverse(); if (end >= 0 && clearLine(raw[raw.length - 1][0], raw[raw.length - 1][1], x1, z1)) raw.push([x1, z1]); const out = []; let i = 0; while (i < raw.length - 1) { let j = raw.length - 1; while (j > i + 1 && !clearLine(raw[i][0], raw[i][1], raw[j][0], raw[j][1])) j--; out.push(raw[j]); i = j; } return out.length ? out : raw;
}
function send(go) { In.go = go; Object.assign(go, { t: 0, far: 1e9, stuck: 0, way: null, i: 0, again: 0 }); }
function autoWalk(dt) {
  const g = In.go; if (!g) return null; g.t += dt; let x = g.x, z = g.z, stop = .3; const done = () => { In.go = null; return null; };
  if (g.k === 'tree') { if (g.o.st) return done(); stop = g.o.r + 1.0; } else if (g.k === 'mush') { if (g.o.st !== 'up') return done(); stop = 1.1; } else if (g.k === 'deer' || g.k === 'stalk') { if (g.o.st !== 'graze' || !wanted()) return done(); x = g.o.x; z = g.o.z; stop = g.k === 'deer' ? TUNE.earshot + 1.2 : TUNE.ropeR - .3; } else if (g.k === 'climb') stop = 2.9; else if (g.k === 'find') { if (g.o.st !== 'lie') return done(); }
  const l = Math.hypot(x - K.x, z - K.z); if (l < stop) { K.rot = Math.atan2(x - K.x, z - K.z); if (g.k === 'tree') { axe(); return [0, 0, 0]; } if (g.k === 'deer' && l < TUNE.ropeR) grab(); else if (g.k === 'deer') hint(TOUCH() ? 'Close enough. Now hold Creep, and let go when they look up.' : 'Close enough. Now hold the button to creep, and let go when they look up.', 'edge', 6); if (g.k === 'mush' || g.k === 'stalk' || g.k === 'climb') grab(); return done(); }
  g.again -= dt; if (!g.way || ((g.k === 'deer' || g.k === 'stalk') && g.again < 0 && Math.hypot(x - g.wx, z - g.wz) > .8) || g.stuck > .7) { if (g.stuck > .7 && ++g.tries > 4) return done(); g.tries = g.tries || 0; g.way = route(x, z, stop); g.i = 0; g.again = .8; g.wx = x; g.wz = z; g.stuck = 0; }
  while (g.i < g.way.length && Math.hypot(g.way[g.i][0] - K.x, g.way[g.i][1] - K.z) < .32) g.i++; const p = g.way[g.i]; if (!p) { if (g.k === 'spot' || g.k === 'find' || g.ends) return done(); g.ends = 1; g.way = null; return [0, 0, 0]; }
  let m = 1; if (g.k === 'stalk') m = .5; else if (l < 1) m = .75;
  const v = Math.hypot(K.vx, K.vz), mv = Math.hypot(K.x - (g.px === undefined ? 1e9 : g.px), K.z - (g.pz || 0)); if (m && dt > 0 && mv < .3 * dt * (m < .62 ? TUNE.creep : TUNE.run)) g.stuck += dt; else g.stuck = Math.max(0, g.stuck - dt); g.px = K.x; g.pz = K.z; const dx = p[0] - K.x, dz = p[1] - K.z, n = Math.hypot(dx, dz) || 1; return [dx / n, dz / n, m];
}
const gr_near = gr => gr.d.filter(q => q.st === 'graze').map(q => [Math.hypot(q.x - K.x, q.z - K.z), q]).sort((a, b) => a[0] - b[0]).map(q => q[1])[0];
function roped(d) { d.st = 'lead'; K.lead.push(d); { const gr = d.gr; gr.st = 'graze'; gr.t = Math.max(gr.t, 2.4); gr.notice = 0; }   // the rest go on grazing: he can take the whole herd if he keeps sneaking
  if (In.axe && wanted()) { const o = gr_near(d.gr); if (o) send({ k: 'stalk', o, x: o.x, z: o.z }); } Snd.play('got'); Snd.play('bells', { n: 4 }); man.jolly = .8; hint(wanted() && gr_near(d.gr) ? 'Got one. Keep sneaking and he can take the others too.' : 'Lead them home to the rail by the fire.', wanted() && gr_near(d.gr) ? 'got' : 'gothome', 6); laughNow('got', 2); }

/* ---------- the woodsman, step by step ---------- */
function collide(o, r) {
  const push = (x, z, R_) => { const dx = o.x - x, dz = o.z - z, d = Math.hypot(dx, dz), m = R_ + r; if (d < m && d > 1e-4) { o.x = x + dx / d * m; o.z = z + dz / d * m; } };
  for (const s of forest.solids) push(s.x, s.z, s.r); for (const t of forest.trees) if (!t.st) push(t.x, t.z, t.r); const d = Math.hypot(o.x, o.z); if (d > EDGE) { o.x *= EDGE / d; o.z *= EDGE / d; }
}
function stepMan(dt) {
  const n = man.n, A = K.act; let mx = In.x, mz = In.z, m = Math.min(1, Math.hypot(mx, mz)); if (m > .05) In.go = null; else if (In.to) { mx = In.to[0] - K.x; mz = In.to[1] - K.z; const l_ = Math.hypot(mx, mz); m = l_ < .45 ? 0 : l_ < 2.3 || (G.herd && G.herd.near < TUNE.earshot + 1.5) ? .5 : 1; In.go = null; } else if (In.go && !A && G.mode === 'play') { const w = autoWalk(dt); if (K.act) return stepMan(0); if (w) { mx = w[0]; mz = w[1]; m = w[2]; } } if (G.mode !== 'play') m = 0; const creep = m > 0 && (In.creep || m < .62); K.creep = damp(K.creep, creep ? 1 : 0, 10, dt); let top = creep ? TUNE.creep : G.boost > 0 ? TUNE.boostRun : TUNE.run; if (K.lead.length) top = Math.min(top, 5.2);
  // running straight with the sled, he hops on the back and rides
  { const turn = m ? Math.abs(angDiff(K.rot, Math.atan2(mx, mz))) : 9, go = hasSled() && !A && !creep && m > .9 && !K.lead.length && !K.behind && Math.hypot(K.vx, K.vz) > 4.2; if (go && turn < (K.ride > 0 ? 1.1 : .5)) K.str = (K.str || 0) + dt; else K.str = 0; const on = K.str > TUNE.rideAfter; if (on && !K.on) { Snd.play('swing'); if ((G.wheeT || 0) < G.t) { G.wheeT = G.t + 16; laughNow('ride', 1); } hint('Hop on! Run straight and the sled carries him.', 'ride', 4); } K.on = on; K.ride = damp(K.ride || 0, on ? 1 : 0, 7, dt); if (K.ride > .02) top = mix(top, TUNE.ride, K.ride); if (on && Math.random() < dt * 40) for (const q of [-1, 1]) Bits.one(U.uSnow.value > .25 ? 2 : 3, K.sx + Math.cos(K.rot) * .35 * q, K.y + .1, K.sz - Math.sin(K.rot) * .35 * q, Math.cos(K.rot) * q * 1.6 - K.vx * .1, MR(.8, 2), -Math.sin(K.rot) * q * 1.6 - K.vz * .1, MR(.04, .09), .7, U.uSnow.value > .25 ? 0xeaf2ff : 0xb0702c); }
  if (A) m = 0; const l = Math.hypot(mx, mz) || 1, k = A ? 16 : 11; K.vx = damp(K.vx, m ? mx / l * top : 0, k, dt); K.vz = damp(K.vz, m ? mz / l * top : 0, k, dt); K.x += K.vx * dt; K.z += K.vz * dt; if (m) K.rot = dampAng(K.rot, Math.atan2(mx, mz), 12, dt); collide(K, .32); K.y = groundH(K.x, K.z) + U.uSnow.value * .05; const v = Math.hypot(K.vx, K.vz); K.still = v < .3 ? K.still + dt : 0;
  const tl = K.trail[K.trail.length - 1]; if (!tl || Math.hypot(tl[0] - K.x, tl[1] - K.z) > .22) { K.trail.push([K.x, K.z]); if (K.trail.length > 160) K.trail.shift(); }
  // tracks and footsteps
  if (K.ride < .5 || !K.ride) K.foot += v * dt; if (K.foot > (creep ? .42 : .74)) { K.foot = 0; K.side *= -1; const wet = streamD(K.x, K.z) < 1.2 && U.uSnow.value < .5; Snd.play(wet ? 'splash' : 'step', { snow: U.uSnow.value, v: creep ? .3 : 1 }); Stamps.add(K.x + Math.cos(K.rot) * .13 * K.side, K.z - Math.sin(K.rot) * .13 * K.side, .3, .34, K.rot, 0, 1); if (!creep) Bits.burst(U.uSnow.value > .25 ? 2 : 3, V(K.x, K.y + .08, K.z), U.uSnow.value > .25 ? 3 : 1, 1.3, { s: .055, t: .6, c: U.uSnow.value > .25 ? 0xeaf2ff : 0xa8702c }); }
  // the push sled swings round him: in front to push, behind when he creeps, ropes a deer or chops
  if (G.parked) { sled.userData.t = 1; const P = V(PILE.x + 2.6, 0, PILE.z + 1.5); K.sx = damp(K.sx, P.x, 2.2, dt); K.sz = damp(K.sz, P.z, 2.2, dt); sled.userData.r = dampAng(sled.userData.r || 0, .5, 3, dt); sled.position.set(K.sx, groundH(K.sx, K.sz) + U.uSnow.value * .1, K.sz); sled.rotation.set(0, sled.userData.r, 0); sled.scale.setScalar(1); sled.updateMatrixWorld(true); }
  if (hasSled()) { K.behind = K.creep > .5 || (A && A.k !== 'eat') || (K.still > .2 && K.behind); const want = K.rot + (K.behind ? Math.PI : 0), old = [K.sx, K.sz]; K.sa = dampAng(K.sa, want, K.behind ? 5 : 8, dt); const o = { x: K.x + Math.sin(K.sa) * 1.42, z: K.z + Math.cos(K.sa) * 1.42 }; collide(o, .3); K.sx = damp(K.sx, o.x, 18, dt); K.sz = damp(K.sz, o.z, 18, dt); sled.userData.t = Math.min(1, (sled.userData.t || 0) + dt * 1.5); const h = groundH(K.sx, K.sz) + U.uSnow.value * .1, r = Math.atan2(K.sx - K.x, K.sz - K.z) + (K.behind ? Math.PI : 0); sled.userData.r = dampAng(sled.userData.r === undefined ? r : sled.userData.r, r, 12, dt); sled.position.set(K.sx, h, K.sz); const f = facing(sled.userData.r); sled.rotation.set(Math.atan2(groundH(K.sx - f.x * .6, K.sz - f.z * .6) - groundH(K.sx + f.x * .6, K.sz + f.z * .6), 1.2), sled.userData.r, 0, 'YXZ'); sled.scale.setScalar(Math.max(.01, spring(sled.userData.t))); sled.updateMatrixWorld(true); K.sl = (K.sl || 0) + Math.hypot(K.sx - old[0], K.sz - old[1]); if (K.sl > .3) { K.sl = 0; for (const s of [-1, 1]) Stamps.add(K.sx + Math.cos(sled.userData.r) * .33 * s, K.sz - Math.sin(sled.userData.r) * .33 * s, .42, .4, sled.userData.r, 2, .85); } }
  man.root.position.set(K.x, K.y, K.z); man.root.rotation.y = K.rot; n.axe.visible = true;
  // poses
  man.jolly = Math.max(0, man.jolly - dt); man.laugh = Math.max(0, man.laugh - dt); const lg = man.laugh > 0 ? 1 : 0, hop = lg * (.2 + Snd.mouthV) * Math.abs(Math.sin(G.t * 15)) * .035, pushing = hasSled() && !K.behind && !A; const P = { mo: lg && !Snd.live() ? .7 + .35 * Math.sin(G.t * 22) : .1 };
  if (A) {
    A.t += dt; const t = A.t; if (A.face !== undefined) K.rot = dampAng(K.rot, A.face, 14, dt);
    if (A.k === 'chop') {
      const T0 = TUNE.chopTime, tr = A.tree, u = t / T0; if (tr && !tr.st) { const a = Math.atan2(tr.x - K.x, tr.z - K.z); K.rot = dampAng(K.rot, a, 18, dt); const d = Math.hypot(tr.x - K.x, tr.z - K.z), w = tr.r + .86; K.x += Math.sin(a) * (d - w) * Math.min(1, dt * 12); K.z += Math.cos(a) * (d - w) * Math.min(1, dt * 12); }
      const back = u < .5, q = back ? sstep(0, .42, u) : 1 - sstep(.5, .64, u); Object.assign(P, { tw: mix(.42, -.95, q), lean: mix(.2, -.06, q), rx: mix(-1.42, -1.75, q), rz: mix(.42, -.5, q), rf: mix(-.12, -1.05, q), lx: mix(-1.35, -1.5, q), lz: mix(-.5, -.62, q), lf: mix(-.25, -.9, q), ax: mix(3.35, 2.5, q), az: mix(-1.35, -.9, q), ll: -.32, ls: .3, rl: .3, rs: .22, y: -.05, hy: mix(-.3, .6, q) });
      if (!A.hit && u > .56) { A.hit = 1; if (tr && !tr.st) { tr.hp--; tr.shake = 1; Snd.play('chop'); G.trauma = Math.min(1, G.trauma + .1); const p = V(tr.x + (K.x - tr.x) * .32, K.y + .95, tr.z + (K.z - tr.z) * .32), dir = V(K.x - tr.x, 1.2, K.z - tr.z).normalize(); Bits.burst(0, p, 9, 4.4, { dir, wide: .6, s: .07, t: 1.2, c: () => _c.clone().set(mpick([0xe8bd80, 0xd8a562, 0x7a5636])) }); Bits.burst(U.uSnow.value > .2 ? 2 : 3, V(tr.x, K.y + 2.6, tr.z), 7, 1.2, { s: .09, t: 1.6, spread: 1, c: U.uSnow.value > .2 ? 0xeaf2ff : tr.kind[0] === 'b' ? 0xd89a2c : 0x3a5a28 }); if (A.good && !A.early) sweet(A); else if (!A.good) G.combo = 0; if (tr.hp <= 0) { if (!tr.st) fell(tr); hint('Timber! Walk over the logs to pick them up.', 'fell'); } else if (G.wood < 9) hint('Tap again just as the axe lands: one clean stroke does the work of two.', 'beat', 6); } }
      if (u >= 1) { K.act = null; if ((In.axe || (In.go && In.go.k === 'tree' && !In.go.o.st)) && nearestTree(1.75)) axe(); }
      man.set(P, dt, back ? 20 : 34);
    } else if (A.k === 'eat') {
      const m = A.s.mesh; openTo(m, A.s.g); if (t < .42) { Object.assign(P, { y: -.34, lean: .85, ll: -1.15, ls: 1.35, rl: -.35, rs: 1.3, lx: -1.15, lz: .1, lf: -.25, hx: -.1 }); if (t > .28 && !A.up) { A.up = 1; } } else { const c = Math.sin(t * 26) * .5 + .5; Object.assign(P, { lean: -.06, lx: -1.12, lz: -.42, lf: -1.72, hx: -.12 + c * .1, mo: .25 + c * .7 }); }
      if (A.up) { n.handL.getWorldPosition(_v); m.position.lerp(_v.setY(_v.y - .02), Math.min(1, dt * 16)); m.rotation.set(-.4, K.rot, 0); const s = A.s.s * mix(mix(.4, .62, A.s.g), 0, A.b ? A.b / 3 : 0); m.scale.setScalar(Math.max(.001, damp(m.scale.x, s, 14, dt))); }
      for (const [i, at] of [[1, .68], [2, .9], [3, 1.1]]) if (t > at && (A.b || 0) < i) { A.b = i; Snd.play('munch', { i }); n.head.getWorldPosition(_v); Bits.burst(0, _v.clone().add(facing(K.rot).multiplyScalar(.3)), 5, 1.6, { s: .035, t: .7, c: () => _c.clone().set(mpick([0xd81a12, 0xfff3dc])) }); }
      if (t > 1.24) { m.visible = false; A.s.st = 'off'; K.act = null; swallow(); } man.set(P, dt, 15);
    } else if (A.k === 'find') { // stoop, then hold it up and laugh
      const m = A.f.m, up = sstep(.42, .62, t); if (t < .42) Object.assign(P, { y: -.34, lean: .85, ll: -1.15, ls: 1.35, rl: -.35, rs: 1.3, lx: -1.15, lz: .1, lf: -.25, hx: -.1 }); else Object.assign(P, { lean: -.12, lx: -2.75, lz: .1, lf: -.25, hx: -.42, y: Math.abs(Math.sin(t * 9)) * .06 * lg, ax: 1.42, rx: -.55, rf: -2, rz: -.12 }); n.handL.getWorldPosition(_v); if (t > .3) { m.position.lerp(_v.setY(_v.y + .06 * up), Math.min(1, dt * 18)); m.rotation.set(0, mix(m.rotation.y, K.rot + Math.sin(t * 3) * .5, .2), 0); m.scale.setScalar(damp(m.scale.x, (m.userData.big || .95) * .9, 10, dt)); }
      if (t > .46 && !A.said) { A.said = 1; if (!A.quick || (G.sayT || 0) < .2) { say(TOYS[A.f.i], `${G.toys + 1} of ${TUNE.giftNeed} for the sack`); G.sayT = 1.5; } Snd.play(A.f.i > 12 ? 'gift' : A.f.i > 7 ? 'glass' : 'find'); Snd.ring('joy', { v: 1, delay: .1 }); if (A.quick) { if (Math.random() < .45) laughNow('found', 0); } else laughNow('first', 2); Bits.burst(1, _v, 18, 3, { s: .035, t: 1.1, c: gold }); } if (t > (A.quick ? .95 : 1.7)) { K.act = null; pocket(A.f); } man.set(P, dt, 14);
    } else if (A.k === 'rope') { const q = t < .3 ? 1 : 0; Object.assign(P, { rx: q ? -2.6 : -1.35, rf: q ? -.7 : -.1, rz: q ? -.4 : 0, lx: -.6, lf: -.7, tw: q ? -.45 : .3, lean: q ? -.05 : .16, ll: -.25, rl: .25, ax: 1.5 }); n.axe.visible = false; A.u = clamp((t - .26) / .2); if (t > .52) { K.act = null; if (A.d.st === 'graze') roped(A.d); } man.set(P, dt, 18); }
  } else {
    man.phase += v * dt * mix(2.05, 3.3, K.creep); const p = man.phase, w = clamp(v / 4.6), s = Math.sin(p), c = Math.cos(p), cr = K.creep, idle = Math.sin(G.t * 1.6); const j = man.jolly > 0 ? 1 : 0;
    Object.assign(P, { y: Math.abs(c) * .055 * w - cr * .16 + hop + idle * .004, lean: .15 * w + cr * .46 + (pushing ? .16 : 0) - lg * .1, tw: s * .12 * w, roll: s * .03 * w + (G.trip > .5 ? Math.sin(G.t * 2) * .04 * G.trip : 0), ll: -s * .78 * w - cr * .3, ls: Math.max(0, c) * 1.0 * w + cr * .5, rl: s * .78 * w - cr * .3, rs: Math.max(0, -c) * 1.0 * w + cr * .5, hx: -cr * .38 - .06 * w - lg * .3, hy: (1 - w) * Math.sin(G.t * .5) * .3, lx: s * .75 * w - cr * .55, lf: -.35 - .5 * w - cr * .5, lz: .16 + cr * .2, sk: -Math.abs(s) * .05 * w });
    if (pushing && K.ride > .3) { const kick = Math.max(0, Math.sin(G.t * 5)); Object.assign(P, { y: .2 + Math.abs(Math.sin(G.t * 11)) * .02, lean: .34, ll: -.25, ls: .3, rl: .55 * kick, rs: .5 * kick, lx: -1.2, lf: -.3, lz: -.05, rx: -1.2, rf: -.3, rz: .05, hx: -.4, tw: 0, sk: -.2 }); } else if (pushing) Object.assign(P, { lx: -1.02, lf: -.42, lz: -.05, rx: -1.02, rf: -.42, rz: .05 }); else Object.assign(P, { rx: -.55 - s * .1 * w, rf: -2.0, rz: -.12, ax: 1.42 }); if (pushing || K.lead.length) n.axe.visible = false; if (K.lead.length && !pushing) Object.assign(P, { rx: .35, rf: -.5, rz: -.3 }); if (j && v < 1) Object.assign(P, { lx: -2.5, lz: .5, lf: -.3 + Math.sin(G.t * 14) * .2, y: Math.abs(Math.sin(G.t * 9)) * .12 }); man.set(P, dt, 16);
  }
  man.root.updateMatrixWorld(true);
}

/* ---------- light, snow and mood follow the two dials ---------- */
const col = h => new T.Color(h), MOOD = [
  { at: 0, sun: col(0xffbe78), si: 7.4, sky: col(0x9db6d2), gr: col(0x6b5636), hi: 1.5, haze: col(0xb39464), rim: col(0x8a7038), ex: 1.12, tint: V(1.02, 1, .97) },
  { at: .3, sun: col(0xffdcb4), si: 4.9, sky: col(0xa9c0dc), gr: col(0x6f6a62), hi: 1.45, haze: col(0x9aa0a6), rim: col(0x8a8a80), ex: 1.06, tint: V(1.01, 1, 1) },
  { at: .62, sun: col(0xffc27a), si: 2.6, sky: col(0x86a4cc), gr: col(0x54604f), hi: 1.05, haze: col(0x3d4f66), rim: col(0x9a7c48), ex: 1.04, tint: V(1.02, 1, .98) },
  { at: 1, sun: col(0x8fb0ff), si: 1.25, sky: col(0x3a5cc8), gr: col(0x223274), hi: .62, haze: col(0x0f1f48), rim: col(0x4a6ec0), ex: 1.14, tint: V(.97, 1, 1.06) }
];
/* in the trip it gets darker and the light turns to candlelight: so the lamps glow, and red on the snow is red. On blue moonlight it was pink */
const CANDLE = col(0xffd9a0);
function mood() {
  const w = clamp(G.winter); let i = 0; while (i < MOOD.length - 2 && w > MOOD[i + 1].at) i++; const a = MOOD[i], b = MOOD[i + 1], t = sstep(0, 1, (w - a.at) / (b.at - a.at)), c = (k, o) => o.copy(a[k]).lerp(b[k], t);
  c('sun', sun.color); sun.intensity = mix(a.si, b.si, t); c('sky', hemi.color); c('gr', hemi.groundColor); hemi.intensity = mix(a.hi, b.hi, t); { const k = G.trip * G.trip * U.uGent.value, d = 1 - .42 * k; sun.intensity *= d; hemi.intensity *= d; sun.color.lerp(CANDLE, .7 * k); hemi.color.lerp(CANDLE, .55 * k); hemi.groundColor.lerp(CANDLE, .3 * k); } c('haze', U.uHaze.value); c('rim', U.uRim.value); U.uRim.value.lerp(CANDLE, .5 * G.trip); Post.fin.uniforms.uExp.value = mix(a.ex, b.ex, t); Post.fin.uniforms.uTint.value.copy(a.tint).lerp(b.tint, t);
  U.uSnow.value = w; U.uXmas.value = clamp(w * .62 + G.trip * .5); U.uLFOn.value = sstep(.3, .75, U.uXmas.value) * (.45 + .55 * w); fireL.intensity = (20 - w * 8) * (.93 + .07 * Math.sin(U.uTime.value * 9) * Math.sin(U.uTime.value * 5.3)); manL.intensity = 4 + w * 1.5;
}
const winterOf = () => Math.min(1, Math.min(G.wood, WOOD_ALL) / WOOD_ALL * .3 + Math.min(G.deer, TUNE.deerNeeded) / TUNE.deerNeeded * .25 + Math.min(G.toys, TUNE.giftNeed) / TUNE.giftNeed * .2 + Math.min(G.mush, TUNE.mushNeed) / TUNE.mushNeed * .25);
function stepWorld(dt) { // shared by every mode
  G.trip = damp(G.trip, G.tripT, .55, dt); if (Math.abs(G.trip - G.tripT) < .002) G.trip = G.tripT; const want = G.mode === 'title' ? 0 : winterOf(); if (G.mode === 'play' || G.mode === 'title') G.winter = damp(G.winter, want, .35, dt);
  U.uTrip.value = G.trip; U.uGent.value = damp(U.uGent.value, G.gentle ? .3 : 1, 3, dt); man.grow(G.trip); const p = U.uPulse.value; if (p.w > 0) { p.z += dt * 13; p.w = Math.max(0, 1 - p.z / 34); } G.trauma = Math.max(0, G.trauma - dt * 1.9);
  if (G.trip >= .3 && U.uXmas.value > .3) tradition('The Tree');
}

/* ---------- take-off ---------- */
const Lq = { t: 0 };
function hopY(t) { // height of the runners during the run-up: three bounds, then up
  const h = [1.0, 1.7, 2.7]; if (t < 0) return 0; const i = Math.floor(t / .78); if (i < 3) return Math.sin((t / .78 - i) * Math.PI) * h[i]; const u = t - 2.34; return u * 2.4 + u * u * 2.2;
}
function launch() {
  if (G.mode !== 'play') return; G.mode = 'launch'; stat('fly', 'take-off'); G.airT = G.t; Lq.t = 0; Lq.from = []; Lq.z = STOCKS.z; Lq.v = 0; In.axe = 0; $('hud').classList.remove('on'); hideHint(); const team = DEER.list.filter(d => d.st === 'rail').slice(0, 8); DEER.list.forEach(d => { if (!team.includes(d) && d.st !== 'graze') d.gone = true; }); team.forEach((d, i) => { d.st = 'team'; d.k = i; Lq.from[i] = [d.x, d.y, d.z, d.rot]; }); G.team = team; Lq.k0 = [K.x, K.y, K.z, K.rot]; sleigh.sack.scale.setScalar(.001); Lq.cam = null; Lq.v1 = 0; In.go = In.to = null; F.want = null; laughNow('up4', 2); Snd.play('riser'); Snd.play('bells', { n: 10 }); G.tripT = 1; clearSave();
}
/* Eight reindeer in pairs ahead of the sleigh. at(d) gives the place on the path d units ahead of it. */
function placeTeam(dt, at, fly, v) {
  G.team.forEach((d, i) => { const k = i >> 1, s = i % 2 ? -1 : 1, o = at(2.75 + k * 1.62), rx = Math.cos(o.rot), rz = -Math.sin(o.rot); { const r = o.roll || 0, c = Math.cos(r) * s * .56, h = Math.sin(r) * s * .56; d.root.position.set(o.x + rx * c, o.y + .12 + h + Math.sin(U.uTime.value * 3.1 + k * .9) * .1 * fly, o.z + rz * c); } d.root.rotation.set(o.pitch || 0, o.rot, o.roll || 0, 'YXZ'); d.up = 1; d.tackS = 1; if (fly > .5) DEER.pose(d, dt, v, { fly: 1 }); else DEER.pose(d, dt, v); });
}
function reins() { const p = (x, y, z, o) => V(x, y, z).applyMatrix4(o); const hl = man.n.handL.getWorldPosition(V()), hr = man.n.handR.getWorldPosition(V()); G.team.forEach((d, i) => { const s = i % 2 ? -1 : 1, m = d.n.body.matrixWorld; const c = p(-s * .1, .22, .55, m); if (i < 2) Ropes.add(s > 0 ? hl : hr, c, .1, .016); else Ropes.add(p(-s * .1, .22, .5, G.team[i - 2].n.body.matrixWorld), c, .03, .016); if (i < 2) Ropes.add(p(s * .3, .5, 2.0, sleigh.root.matrixWorld), p(s * .2, -.02, -.4, m), .04, .022); }); }
function sit(dt, wild) { // he rides, and cannot keep still
  const t = U.uTime.value, lg = man.laugh > 0 ? 1 : 0; man.laugh = Math.max(0, man.laugh - dt); man.jolly = Math.max(0, man.jolly - dt); const up = man.jolly > 0 ? 1 : 0; const n = man.n; n.axe.visible = false; man.root.position.set(0, .2 + Math.abs(Math.sin(t * 5.2)) * .05 * wild, -.1); man.root.rotation.set(0, 0, 0);
  man.set({ ll: -1.4, ls: 1.15, rl: -1.4, rs: 1.15, lean: -.05 + Math.sin(t * 2.6) * .07 * wild - lg * .14, tw: Math.sin(t * 1.7) * .22 * wild, roll: Math.sin(t * 2.1) * .1 * wild, lx: up ? -2.8 + Math.sin(t * 15) * .3 : -1.05 + Math.sin(t * 5) * .1, lz: up ? .45 : .1, lf: up ? -.2 : -.5, rx: F.throw > 0 ? -.4 : up ? -2.7 - Math.sin(t * 15) * .3 : -1.05 - Math.sin(t * 5) * .1, rz: F.throw > 0 ? -1.5 : up ? -.45 : -.1, rf: F.throw > 0 ? -.1 : up ? -.2 : -.5, hx: -.08 - lg * .32, hy: Math.sin(t * .9) * .4 * wild, hz: Math.sin(t * 2.3) * .08 * wild, mo: lg && !Snd.live() ? .7 + .4 * Math.sin(t * 22) : .15, sk: .5 }, dt, 13);
}
function stepLaunch(dt) {
  Lq.t += dt; const t = Lq.t, t0 = 1.75; const go = t - t0; if (go > 0) Lq.v = Math.min(15, Lq.v + dt * (go < 2.4 ? 4.2 : 6)); Lq.z -= Lq.v * dt; const y0 = groundH(STOCKS.x, STOCKS.z) + .52; const ground = z => groundH(STOCKS.x, z) + .1;
  const at = d => { const q = go + d / Math.max(6, Lq.v + 3) * (go > 0 ? 1 : 0), z = Lq.z - d, h = hopY(q); const b = d < 1.5 && go < .2 ? y0 * (1 - sstep(0, .2, go)) + ground(z) * sstep(0, .2, go) : ground(Math.max(z, -12)); return { x: STOCKS.x, y: Math.max(ground(Math.max(z, -12)) * (h > 3 ? 0 : 1), 0) * 0 + b + h, z, rot: Math.PI, pitch: 0 }; };
  const o = at(0), o2 = at(1.4); const pitch = go > 0 ? clamp(-(hopY(go + .12) - hopY(go - .02)) / .14 / Math.max(6, Lq.v) * .8, -.6, .5) : 0; sleigh.root.position.set(o.x, o.y, o.z); sleigh.root.rotation.set(-pitch * -1, Math.PI, 0, 'YXZ'); sleigh.step(dt, 99); sleigh.sack.scale.setScalar(Math.max(.001, spring(clamp((t - .5) / .9))));
  if (t < .55) { const f = sstep(0, .5, t), a = Lq.k0; man.root.position.set(mix(a[0], o.x, f), mix(a[1], o.y + .2, f) + Math.sin(f * Math.PI) * 1.2, mix(a[2], o.z, f)); man.root.rotation.y = a[3] + angDiff(a[3], Math.PI) * f; man.set({ ll: -.9, rl: -.4, ls: .9, rs: .9, lx: -2.6, rx: -2.4, rf: -.3 }, dt, 14); man.n.axe.visible = false; } else { if (man.root.parent !== sleigh.root) { sleigh.root.add(man.root); man.jolly = 1; } sit(dt, clamp((t - 1) / 2)); }
  placeTeam(dt, at, clamp((go - 1.8) / .8), go > 0 ? Math.max(4, Lq.v) : 0); if (t < 1.5) G.team.forEach((d, i) => { const f = sstep(.05 + i * .05, .95 + i * .06, t), a = Lq.from[i], p = d.root.position, r = d.root.rotation.y; d.root.position.set(mix(a[0], p.x, f), mix(a[1], p.y, f) + Math.sin(f * Math.PI) * 1.6, mix(a[2], p.z, f)); d.root.rotation.y = a[3] + angDiff(a[3], r) * f; if (f > 0 && f < 1) { DEER.pose(d, dt, 6); if (Math.random() < dt * 30) Bits.one(4, d.root.position.x, d.root.position.y + 1, d.root.position.z, MR(-1, 1), MR(1), MR(-1, 1), .07, .9, glowPal(2)); } });
  for (const [i, at_] of [[0, t0], [1, t0 + .78], [2, t0 + 1.56], [3, t0 + 2.34]]) if (t > at_ && (Lq.n || 0) <= i) { Lq.n = i + 1; Snd.play('hooves'); Snd.play('bells', { n: 6 }); if (i < 3) { Bits.burst(2, V(STOCKS.x, ground(Lq.z) + .1, Lq.z), 26, 4, { s: .14, t: 1.2, c: 0xeaf2ff, spread: .9 }); G.trauma = .3; } else { tradition('The Flying Reindeer'); laughNow('off', 2); man.jolly = 2.4; } }
  if (go > .4 && Math.random() < dt * 60) Bits.one(4, o.x + MR(-.7, .7), o.y + MR(.6), o.z + 1.4, MR(-.5, .5), MR(-.4, .4), 3, MR(.05, .11), 1.4, glowPal(2.4));
  if (t > 1.7 && !Lq.v1) { Lq.v1 = 1; laughNow('fly', 2); }
  G.winter = damp(G.winter, 1, 1.2, dt); if (t > 8) { Lq.n = 0; Lq.lg = 0; startFlight(); }
}

/* ---------- the flight: a rail through the night. Chimneys are the only thing to do up here ---------- */
function startFlight() {
  G.mode = 'fly'; for (let i = sayQ.length - 1; i >= 0; i--) if (sayQ[i][0] !== 'The Flying Reindeer') sayQ.splice(i, 1); scene = village.scene; for (const o of [sleigh.root, Ropes.mesh]) scene.add(o); DEER.to(scene); Bits.to(scene); DEER.list.forEach(d => d.gone = !G.team.includes(d)); villageDark(); U.uLF.value = village.lf; U.uLFr.value.set(-190, -190, 380, 380); U.uLFOn.value = 1; U.uSnow.value = 1; U.uXmas.value = 1; G.winter = 1; G.trip = G.tripT = 1; U.uTrip.value = 1; man.grow(1); if (man.root.parent !== sleigh.root) sleigh.root.add(man.root); sleigh.step(9, 99); sleigh.sack.scale.setScalar(1);
  F.gifts.forEach(g => g.m.removeFromParent()); const s0 = segL() * 7.7; Object.assign(F, { s: s0, s0, lat: 0, v: 0, alt: 34, spin: 0, t: 0, gifts: [], streak: 0, best: 0, cool: 0, missed: 0, throw: 0, laughT: 4, roll: 0, done: 0, aimY: 4, want: null, boost: 0, barrel: 0, dives: 0, lap: 0 });
  U.uFly.value = 1; $('oC').textContent = ' of ' + TUNE.houses; $('hud').classList.add('on'); document.body.classList.add('flying'); hud.dirty = 1; G.snap = 1; hint(TOUCH() ? 'Slide a finger to steer. Tap to drop a present when the ring turns gold.' : 'He follows the mouse. Click to drop a present when the ring turns gold.', 'fly', 7);
}
const speed = () => course.L / TUNE.lapTime * (1 + .5 * F.boost), railY = s => course.at(s).y + hump(s);
function aimAt() { return { s: F.s + 8 + Math.min(1, F.boost) * 2, lat: F.lat + F.v * .2 }; }     // a little ahead: just under the runners on screen, so he sees the house wake
function alongTo(h, s) { const L = course.L; return ((h.s - s) % L + L * 1.5) % L - L * .5; }
function chimneyIn(a, k = 1) { let b = null, bs = 1e9; for (const h of village.all) { if (h.lit || h.aimed) continue; const x = alongTo(h, a.s), y = h.lat - a.lat; if (Math.abs(x) < TUNE.hitAlong * k && Math.abs(y) < TUNE.hitAcross * k) { const q = Math.abs(x) + Math.abs(y); if (q < bs) { bs = q; b = h; } } } return b; }
function drop() {
  if (G.mode !== 'fly' || F.cool > 0 || F.done || hump(F.s) > 4.5) return; F.cool = .24; F.throw = .22; const a = aimAt(), h = chimneyIn(a);
  const m = present(Math.random() * 5 | 0), p = sleigh.root.localToWorld(V(-.8, 1, -.5)); m.position.copy(p); m.scale.setScalar(1.7); m.castShadow = false; scene.add(m); let e; if (h) { h.aimed = 1; e = h.top.clone(); } else { const c = course.at(a.s); e = V(c.x + c.rx * a.lat, 0, c.z + c.rz * a.lat); e.y = vilH(e.x, e.z) + .2; for (const q of village.houses) if (Math.hypot(q.x - e.x, q.z - e.z) < 2.8) e.y = q.y + 4.3; }
  F.gifts.push({ m, p, e, h, t: 0, T: h ? .42 : .6, c: glowPal(2.2), r: V(MR(3, 8), MR(3, 8), MR(-4, 4)) }); Snd.play('drop');
}
function stepGifts(dt) {
  for (let i = F.gifts.length - 1; i >= 0; i--) { const g = F.gifts[i]; g.t += dt; const u = Math.min(1, g.t / g.T); if (!g.end) { g.m.position.lerpVectors(g.p, g.e, u); g.m.position.y = mix(g.p.y, g.e.y, u * u) + (g.h ? Math.sin(u * Math.PI) * .8 : 0); g.m.rotation.set(g.r.x * g.t, g.r.y * g.t, g.r.z * g.t); if (g.h) g.m.scale.setScalar(1.7 * mix(1, .7, sstep(.6, 1, u))); if (Math.random() < .6) Bits.one(1, g.m.position.x + MR(-.1, .1), g.m.position.y + MR(-.1, .1), g.m.position.z + MR(-.1, .1), MR(-.3, .3), .2, MR(-.3, .3), MR(.05, .1), .8, g.c); }
    if (u >= 1 && !g.end) { g.end = 1; g.t = 0; if (g.h) { const h = g.h; h.aimed = 0; F.streak++; F.best = Math.max(F.best, F.streak); const great = wakeHouse(h); Snd.play('chime'); Bits.burst(1, h.top, PHONE ? 16 : 26, 6.5, { s: .1, t: 1.2, c: gold, wide: .5, spread: .3 }); pulse('cC'); hud.dirty = 1; Object.assign(U.uPulse.value, { x: h.top.x, y: h.top.z, z: 0, w: .8 }); if (village.lit === 1) tradition('The Chimney'); if (great) { say('The Village Wakes'); Snd.play('bigbell'); } if (F.streak % 5 === 0) { laughNow('bull', 1); man.jolly = 1.4; } else if (Math.random() < .3) laughNow(Math.random() < .5 ? 'drop' : 'bull', 0); g.m.visible = false; } else { if (F.streak) hud.dirty = 1; F.streak = 0; F.missed++; Snd.play('miss'); Bits.burst(2, g.e, 16, 3.4, { s: .16, t: 1, c: 0xeaf2ff, spread: .4 }); } }
    if (g.end && g.t > (g.h ? .05 : 5)) { g.m.removeFromParent(); F.gifts.splice(i, 1); } }
}
function sleighAt(d, o = {}) { const s = F.s + d, c = course.at(s), lat = F.lat + F.v * d * .045, dip = Math.sin(s * .1) * .5; o.x = c.x + c.rx * lat; o.z = c.z + c.rz * lat; o.y = c.y + hump(s) + F.alt + dip; o.rot = Math.atan2(c.tx, c.tz) - F.v * .028; const br = F.barrel > 0 ? sstep(0, 1, clamp(1 - F.barrel / 1.05 + d * .022)) * TAU * F.bdir : 0; o.roll = F.roll + br; o.pitch = -Math.atan2(railY(s + 1) - railY(s) + (F.vy || 0) * .06, 1) * .85; return o; }
function stepFly(dt) {
  F.t += dt; const L = course.L, S = village; const lap = Math.floor((F.s - F.s0) / L + .001); if (lap > F.lap && lap < TUNE.laps) { F.lap = lap; const n = CHIMNEYS - S.lit; if (n) { say('Once more round', n === 1 ? 'one chimney is still dark' : n + ' chimneys are still dark'); laughNow('idle', 1); } }
  let next = 1e9; for (const h of S.all) if (!h.lit && !h.aimed) { const x = alongTo(h, F.s + 6); if (x > -4 && x < next) next = x; } const hurry = F.lap > 0 && F.alt < 3 ? sstep(26, 60, Math.min(next, 60)) * 1.9 : 0;   // the second time round he hurries past the lit houses
  F.boost = damp(F.boost, Math.max(hurry, hump(F.s) > hump(F.s + 2) + .3 ? .55 : 0), 3, dt); F.s += speed() * dt;
  let inx = clamp(In.x, -1, 1); { let near = null, nx = 26; for (const h of S.all) if (!h.lit && !h.aimed) { const x = alongTo(h, F.s + 8); if (x > -3 && x < nx) { nx = x; near = h; } } // close to a chimney, a gentle hand on the reins
    if (Math.abs(inx) < .05) { if (F.want !== null) { const w = near ? F.want + clamp(near.lat - F.want, -TUNE.nudge, TUNE.nudge) * sstep(26, 12, nx) : F.want; inx = clamp((w - F.lat) * .5, -1, 1); } else if (near && Math.abs(near.lat - F.lat) < TUNE.nudge * 2) inx = clamp((near.lat - F.lat) * .3, -.5, .5); } }
  F.v = damp(F.v, inx * 12.5, 5, dt); F.lat += F.v * dt; if (Math.abs(F.lat) > TUNE.latMax) { F.lat = clamp(F.lat, -TUNE.latMax, TUNE.latMax); F.v *= .8; } const wasA = F.alt; F.alt = damp(F.alt, 0, 1.15, dt); F.vy = (F.alt - wasA) / Math.max(dt, .001); F.roll = damp(F.roll, clamp(F.v * .055, -.7, .7), 6, dt); F.cool -= dt; F.throw -= dt; F.barrel = Math.max(0, F.barrel - dt);
  { const top = hump(F.s) > 7.5 && hump(F.s + 3) < hump(F.s); if (top && !F.top) { F.top = 1; if (F.dives++ % 2 === 0) { F.barrel = 1.05; F.bdir = F.v >= 0 ? 1 : -1; } Snd.play('bells', { n: 10 }); laughNow('whee', 1); man.jolly = 1.6; } else if (hump(F.s) < 1) F.top = 0; }   // over the top of every hill of air, and now and then right round
  const o = sleighAt(0); sleigh.root.position.set(o.x, o.y, o.z); sleigh.root.rotation.set(o.pitch, o.rot, o.roll, 'YXZ'); placeTeam(dt, d => sleighAt(d), 1, 9 + F.boost * 3); sit(dt, 1); F.laughT -= dt; if (F.laughT < 0) { F.laughT = MR(4, 7); laughNow(); if (Math.random() < .45) man.jolly = MR(.8, 1.7); }
  const a = aimAt(), h = chimneyIn(a), c = course.at(a.s), ax = c.x + c.rx * a.lat, az = c.z + c.rz * a.lat; const ay = h ? h.top.y + .3 : 6.6; F.aimY = damp(F.aimY, ay, 9, dt); S.aim.position.set(ax, F.aimY, az); S.aim.material.uniforms.uHot.value = damp(S.aim.material.uniforms.uHot.value, h ? 1 : 0, 20, dt); S.aim.visible = F.alt < 6 && !F.done && hump(F.s) < 4; F.hot = !!h;
  if (Math.random() < dt * 13) { const q = sleigh.root.localToWorld(V(MR(-.7, .7), MR(.3, 1), -1.6)); Bits.one(4, q.x, q.y, q.z, MR(-.5, .5), MR(-.6, .3), MR(-.5, .5), MR(.07, .13), 1.2, glowPal(1.9)); }
  stepGifts(dt); stepVillage(dt); const p = (F.s - F.s0) / (L * TUNE.laps); F.p = S.lit / CHIMNEYS; if (!F.done && (p >= 1 || S.lit >= CHIMNEYS)) { F.done = .001; if (S.lit >= CHIMNEYS) say('Every Chimney'); } if (F.done) { F.done += dt; if (F.done > 2.6) startMoon(); }
}

/* ---------- across the moon ---------- */
const Mn = { t: 0 };
function startMoon() {
  G.mode = 'moon'; Mn.t = 0; Mn.sh = 0; const c = course.at(F.s), o = sleighAt(0); Mn.p = V(o.x, o.y, o.z); Mn.rot = Math.atan2(c.tx, c.tz); Mn.lat = F.v; village.aim.visible = false; $('hud').classList.remove('on'); hideHint(); Mn.m0 = Sky.u.uMoon.value.clone(); Mn.dir = V(c.tx, .42, c.tz).normalize(); laughNow('merry', 2); Snd.play('bells', { n: 12 }); F.roll = 0;
}
function stepMoon(dt) {
  Mn.t += dt; const t = Mn.t, u = Sky.u; if (!Mn.sh) { // climb toward it as it rises
    const f = sstep(0, 5, t), sp = speed() * 1.25, fx = Math.sin(Mn.rot), fz = Math.cos(Mn.rot), up = .42 * sstep(0, 2.2, t); Mn.p.x += fx * sp * dt; Mn.p.z += fz * sp * dt; Mn.p.y += up * sp * 1.15 * dt; u.uMoon.value.copy(Mn.m0).lerp(Mn.dir, sstep(0, 1.4, t)).normalize(); u.uMoonS.value = mix(.0014, .03, f);
    const at = d => ({ x: Mn.p.x + fx * d, y: Mn.p.y + up * d * .95, z: Mn.p.z + fz * d, rot: Mn.rot, pitch: -Math.atan(up * 1.1), roll: 0 }), o = at(0); sleigh.root.position.set(o.x, o.y, o.z); sleigh.root.rotation.set(o.pitch, o.rot, Math.sin(t * 1.5) * .06, 'YXZ'); placeTeam(dt, at, 1, 9); if (t > 5.2) { Mn.sh = 1; Mn.t = 0; Mn.c = V(Mn.p.x, 95, Mn.p.z); }
  } else { // side on, a silhouette crossing the disc again and again
    const f = Mn.dir, h = V(f.x, 0, f.z).normalize(), r = V(-h.z, 0, h.x); u.uMoon.value.copy(V(h.x, .2, h.z).normalize()); u.uMoonS.value = camera.aspect < 1 ? .021 : .036; const w = .34, amp = camera.aspect < 1 ? 11 : 17, ph = -Math.PI / 2 + .3 + t * w, dirn = Math.cos(ph) >= 0 ? 1 : -1, y = 6 + Math.sin(ph * 2) * 1.8; const pos = q => { const X = Math.sin(ph) * amp + q * dirn - dirn * 2.5; return { x: Mn.c.x + h.x * 30 + r.x * X, y: Mn.c.y + y + Math.sin(X * .16 + t) * 1.1, z: Mn.c.z + h.z * 30 + r.z * X, rot: Math.atan2(r.x * dirn, r.z * dirn), pitch: -Math.cos(X * .16 + t) * .17, roll: 0 }; }, o = pos(0); sleigh.root.position.set(o.x, o.y, o.z); sleigh.root.rotation.set(o.pitch, o.rot, 0, 'YXZ'); placeTeam(dt, pos, 1, 9); if (t > 3.6 && G.mode === 'moon') finish();
  }
  sit(dt, 1); if (Math.random() < dt * 30) { const q = sleigh.root.localToWorld(V(MR(-.6, .6), MR(.2, 1), -1.7)); Bits.one(4, q.x, q.y, q.z, MR(-.4, .4), MR(-1, 0), MR(-.4, .4), MR(.1, .2), 2.2, glowPal(2.4)); } F.laughT -= dt; if (F.laughT < 0) { F.laughT = MR(4, 8); laughNow(); man.jolly = 1.2; } stepGifts(dt); stepVillage(dt);
}

/* ---------- one step of everything. No drawing here, so the game can be fast-forwarded. ---------- */
function step(real) {
  const dt = Math.min(real, .05); if (G.mode === 'boot' || G.mode === 'pause') return; U.uTime.value += dt; stepWorld(dt); const forestOn = scene === forest.scene;
  if (G.mode === 'play') { G.t += dt; G.boost = Math.max(0, G.boost - dt); G.laughT -= dt; if (G.laughT < 0) { const q = [[15, 24], [11, 17], [7, 11], [10, 15], [7, 11]][stage()]; G.laughT = MR(q[0], q[1]); if (!G.sneak) laughNow(); } }
  if (forestOn) { if (G.mode === 'play' || G.mode === 'title') { if (G.mode === 'title') { G.t += dt; titlePose(dt); } else stepMan(dt); stepLogs(dt); if (G.mode === 'play') { const hit = sleigh.step(dt, G.wood - TUNE.sledLogs); sleigh.sack.scale.setScalar(damp(sleigh.sack.scale.x, G.toys && G.wood - TUNE.sledLogs >= 20 ? mix(.45, 1, clamp(G.toys / TUNE.giftNeed)) : .001, 4, dt)); if (hit) { Snd.play('hammer'); Bits.burst(0, V(STOCKS.x, 1.2, STOCKS.z), 14, 3, { s: .07, c: 0xe0b070, spread: .8 }); } } } stepTrees(dt); stepShrooms(dt); stepFinds(dt); stepDeer(dt); if (G.mode === 'launch') stepLaunch(dt); mood(); for (const r of forest.robins) { const u = r.userData, on = U.uXmas.value > u.at + .18; r.visible = on; if (on) { u.t -= dt; if (u.t < 0) { u.t = MR(.8, 3.4); u.h = 1; r.rotation.y += MR(-1.4, 1.4); } u.h = Math.max(0, (u.h || 0) - dt * 4); r.position.y = u.y + Math.sin(u.h * Math.PI) * .13; } } }
  if (G.mode === 'fly') stepFly(dt); else if (G.mode === 'moon' || G.mode === 'end') stepMoon(dt);
  Bits.step(dt, forestOn ? groundH : vilH); const fd = Math.hypot(K.x - FIRE.x, K.z - FIRE.z); Snd.tick(dt, { stage: G.mode === 'fly' || (G.mode === 'launch' && Lq.t > 1.6) ? 'fly' : G.mode === 'moon' || G.mode === 'end' ? 'end' : G.mode === 'launch' ? 'launch' : 'woods', rush: F.boost || 0, sneak: G.mode === 'play' && G.sneak, sled: G.mode === 'play' && hasSled() && !K.behind ? clamp(Math.hypot(K.vx, K.vz) / 8) : 0, trip: G.trip, fly: G.mode === 'fly' || G.mode === 'moon' || G.mode === 'end' ? 1 : G.mode === 'launch' ? clamp((Lq.t - 3) / 3) : 0, winter: G.winter, fire: forestOn && G.mode !== 'launch' ? clamp(1.25 - fd / 11) : 0, water: forestOn && G.mode === 'play' ? clamp(1 - streamD(K.x, K.z) / 7) : 0 });
}
