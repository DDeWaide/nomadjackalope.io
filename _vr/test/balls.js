/* Throws thirty snowballs in all directions, in both games, in first person and in god mode, with made-up hands, and looks whether anything
   that counts has changed and whether all of it is gone afterwards. Run it with
     T=600 slot.sh python3 _vr/test/look.py /tmp/x/z.png "$(cat _vr/test/balls.js)" 300 300 'q=high&hold=1&room=0'
   (ONLY = 'kn' or 'fp' in front of it for one of them). Good is: ok true everywhere, faults empty. */
const Z = (n, d = 1 / 60) => { VR.blind = true; for (let i = 0; i < n; i++) VR.tick(d); VR.blind = false; }, SN = VR.snow, F = flatHand, rest = [{ ...F[0] }, { ...F[1] }], out = {}, which = typeof ONLY === 'undefined' ? ['kn', 'fp'] : [ONLY];
const e = s => VR.cur.test.eval(s), at = (i, o) => { hand3[i].rest = .5; /* a hand that jumps is not a blow */ Object.assign(F[i], o); }, home = () => { for (const i of [0, 1]) at(i, { ...rest[i], grip: 0, trig: 0 }); };
/* what counts. Villagers who hunt him are sent away first, and none come: only the balls are left to do something */
const calm = { kn: 'for (const f of foes) if (f.st !== "sing" && f.st !== "skate") f.b.root.removeFromParent(); foes = foes.filter(f => f.st === "sing" || f.st === "skate"); G.spawnT = 1e9; In.x = In.z = 0;', fp: 'G.herd = null;' };
const state = { kn: 'JSON.stringify([G.mode, G.kids, G.kills, G.smashed || 0, Math.round(G.hp), !!K.atk, K.x.toFixed(2), K.z.toFixed(2), foes.map(f => [f.kind, f.hp, f.st === "dead"]), village.things.map(t => [t.hp, !!t.dead]), rooms.map(r => r.kids.map(k => k.st === "gone"))])',
  fp: 'JSON.stringify([G.mode, G.wood, G.deer, G.mush, G.toys, !!K.act, K.carry || 0, K.x.toFixed(2), K.z.toFixed(2), forest.trees.map(t => [t.hp, t.st || 0, t.x.toFixed(2)]), DEER.list.map(d => d.st), finds.map(f => f.st)])' };
/* what it costs the page: the same step with much and with nothing of it about, in thousandths of a millisecond */
const T0 = { busy: [0, 0], idle: [0, 0] }; { const v0 = VR.viewStep; VR.viewStep = dt => { const c = SN.count(), k = c.bits > 60 ? T0.busy : c.bits + c.fly + c.flat + c.air + c.hands + c.leaves ? null : T0.idle, t = performance.now(); v0(dt); if (k) { k[0] += performance.now() - t; k[1]++; } }; }
for (const id of which) {
  await VR.pack(id); VR.busy = false; VR.mode = 'doors'; VR.choose(id); Z(70, .05); if (id === 'fp') { VR.cur.test.win(1); Z(50, .05); }
  for (const view of ['first', 'god']) {
    /* away from the ice: there is nothing to pick up on it */ e(id === 'kn' ? view === 'god' ? 'K.x = 11; K.z = 4; G.snap = 1;' : 'K.x = -8.6; K.z = 1.2; G.snap = 1;' : 'K.x = 4.6; K.z = 6.6; G.snap = 1;'); VR.setPersp(view, true); home(); flatLook.yaw = 0; flatLook.pitch = view === 'god' ? -.9 : -.1; Z(20); e(calm[id]); Z(4);
    const was = e(state[id]), n0 = SN.thrown, l0 = SN.landed, met = {}; let worst = 0, taken = 0, seen_ = 0;
    for (let k = 0; k < 30; k++) {
      const i = view === 'god' ? 1 : k & 1, a = k / 30 * Math.PI * 2, up = [-.1, .25, .6][k % 3], v = [2.5, 6, 10][(k * 7) % 3]; flatLook.yaw = a;
      if (view === 'god') { flatLook.pitch = -.95; at(i, { x: .1, y: -.62, z: -.4 }); Z(3); for (let q = 0; q < 60 && VR.touch[i].p.y > SN.floorAt(VR.touch[i].p.x, VR.touch[i].p.z) + .05; q++) { F[i].y -= .025; Z(1); } }
      else { at(i, { x: i ? .25 : -.25, y: -.95, z: -.2 }); Z(3); }
      at(i, { grip: 1 }); Z(1); if (SN.hands[i].st) { taken++; if (SN.drawn()) seen_++; } Z(view === 'god' ? 40 : 38); const y0 = view === 'god' ? F[i].y + .1 : -.1; at(i, { y: y0, z: -.15 }); Z(4);
      for (let q = 1; q <= 6; q++) { at(i, { y: y0 + q * up * v / 60 * .8, z: -.15 - q * v / 60 }); Z(1); } at(i, { grip: 0 }); Z(1); worst = Math.max(worst, Object.values(SN.count()).reduce((p, q) => p + q, 0)); for (let q = 0; q < 160 && SN.count().fly; q++) Z(1); if (SN.last) met[SN.last.on] = (met[SN.last.on] || 0) + 1; home(); Z(6);
    }
    const now = e(state[id]); Z(60 * 18, 1 / 60); const left = SN.count(), end = e(state[id]);
    out[id + ' ' + view] = { taken, seen: seen_, thrown: SN.thrown - n0, landed: SN.landed - l0, met, most: worst, same: was === now && now === end, left: JSON.stringify(left), drawn: SN.drawn(), ok: taken === 30 && seen_ === 30 && was === now && now === end && !Object.values(left).some(v => v) && !SN.drawn() && !VR.faults.length }; if (was !== now) { let k = 0; while (was[k] === now[k]) k++; out[id + ' ' + view].diff = [was.slice(Math.max(0, k - 30), k + 60), now.slice(Math.max(0, k - 30), k + 60)]; }
  }
  if (which.length > 1) { VR.setPersp('chest', true); VR.stage = false; VR.cur = null; }
}
out.cost = Object.fromEntries(Object.entries(T0).map(([k, [a, n]]) => [k, [Math.round(a / Math.max(1, n) * 1000), n]])); out.faults = VR.faults; return out;
