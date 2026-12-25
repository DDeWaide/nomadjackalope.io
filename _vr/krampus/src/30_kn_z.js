
/* ---------- Part Z: the adapter ---------- */
{ const f0 = finish; finish = k => { if (G.mode !== 'end' && G.mode !== 'ending') { vkS.end = k; vkS.endT = G.t; } f0(k); }; }
{ const play0 = Snd.play.bind(Snd), feel = { flesh: [.55, 45], rip: [.8, 70], bite: [.9, 90], stomp: [1, 160], smash: [.6, 60], crack: [.45, 45], crump: [.35, 40], stone: [.7, 70], glass: [.4, 40], hurt: [.7, 90], timber: [1, 420], mmph: [.45, 60], whip: [.4, 40], lash: [.35, 30], door: [.4, 80], bell: [.35, 220] }; let last = 0; Snd.play = (n, o) => { const f = feel[n], t = performance.now(); if (f && VR.mode === 'play' && VR.buzz && G.mode !== 'title' && t - last > 45) { last = t; VR.buzz(f[0] * (o && o.v !== undefined ? Math.min(1, o.v) : 1), f[1]); } return play0(n, o); }; }

/* --- the wand: he goes where it points, strikes what it touches --- */
function vkNear(ray, x, y0, y1, z) { let b = 1e9; for (let i = 0; i <= 3; i++) { vkA.set(x, mix(y0, y1, i / 3), z).sub(ray.o); const t = vkA.dot(ray.d); if (t < 0) continue; vkB.copy(ray.d).multiplyScalar(t); b = Math.min(b, vkA.distanceTo(vkB)); } return b; }
function vkGround(ray) { const o = ray.o, d = ray.d; if (d.y > -.02) return null; let h = K.y; for (let i = 0; i < 3; i++) { const t = (h - o.y) / d.y; h = G.floorAt(o.x + d.x * t, o.z + d.z * t); } const t = (h - o.y) / d.y; return { x: o.x + d.x * t, z: o.z + d.z * t }; }
function vkPick(ray) {
  let b = null, bs = 1; const see = (k, o, x, z, y0, y1, r, w = 1) => { const s = vkNear(ray, x, y0, y1, z) / r * w; if (s < bs) { bs = s; b = { k, o, x, z }; } };
  for (const f of foes) if (f.standing) { const h = G.floorAt(f.x, f.z); see('foe', f, f.x, f.z, h + .2, h + 1.8, 1.15, .6); } if (G.room) for (const k of G.room.kids) if (!['gone', 'grab'].includes(k.st)) see('kid', k, k.x, k.z, .1, 1.1, .95, .55);
  if (!G.room) for (const h of village.houses) if (!h.cleared) see('door', h, h.at[0], h.at[1], .2, 2.2, 1.5, .7); for (const t of G.place.things) if (Wreck.live(t)) { const h = G.floorAt(t.x, t.z); see('thing', t, t.x, t.z, h, h + Math.min(t.top || 1.5, 7), Math.max(.6, Math.min(t.r, 2.4)), .95); } return b;
}
/* the way there: distances spread over the ground he can walk, then he runs downhill */
function vkRoute(x, z) { const n = NAV.get(G.room), i0 = clamp(Math.round((x - n.x0) / CELL), 0, n.nx - 1), j0 = clamp(Math.round((z - n.z0) / CELL), 0, n.nz - 1); let s = -1, b = 1e9; const R_ = 22; for (let j = Math.max(0, j0 - R_); j <= Math.min(n.nz - 1, j0 + R_); j++) for (let i = Math.max(0, i0 - R_); i <= Math.min(n.nx - 1, i0 + R_); i++) { const k = j * n.nx + i; if (n.open[k]) { const d = (i - i0) ** 2 + (j - j0) ** 2; if (d < b) { b = d; s = k; } } } if (s < 0) return null;
  const D = new Uint16Array(n.open.length).fill(65535), q = new Int32Array(n.open.length); let a = 0, e = 0; q[e++] = s; D[s] = 0; while (a < e) { const k = q[a++], i = k % n.nx, d = D[k] + 1; for (const m of [i > 0 ? k - 1 : -1, i < n.nx - 1 ? k + 1 : -1, k - n.nx, k + n.nx]) if (m >= 0 && m < D.length && n.open[m] && D[m] === 65535) { D[m] = d; q[e++] = m; } } return { n, D }; }
function vkSteer(r) { const n = r.n, i0 = Math.round((K.x - n.x0) / CELL), j0 = Math.round((K.z - n.z0) / CELL); let b = 1e9, bx = 0, bz = 0; for (const [R_, w] of [[7, 1], [4, .6], [2, .3]]) for (let a = 0; a < 24; a++) { const t = a / 24 * TAU, dx = Math.cos(t), dz = Math.sin(t); let ok = 1, d = 65535; for (let s = 1; s <= R_; s++) { const i = Math.round(i0 + dx * s), j = Math.round(j0 + dz * s), k = j * n.nx + i; if (i < 0 || j < 0 || i >= n.nx || j >= n.nz || !n.open[k]) { ok = 0; break; } d = r.D[k]; } if (ok && d - w * R_ * .1 < b) { b = d - w * R_ * .1; bx = dx; bz = dz; } } return b < 65000 ? [bx, bz] : null; }
function vkSend(g) { g.r = vkRoute(g.x, g.z); g.t = 0; g.best = 1e9; vkS.goal = g; }
let vkOver = false;
function vkTap(ray, spot) {
  const g = spot ? { x: spot.x, z: spot.z } : vkGround(ray), q = vkPick(ray); if (q && q.k === 'foe' && dist(q.o, K) < 5) { vkS.goal = null; attack(q); return; } if (q && q.k === 'kid' && Math.hypot(q.x - K.x, q.z - K.z) < 2.7) { vkS.goal = null; grab(); return; }
  if (q && q.k === 'thing' && Wreck.gap(q.o, K.x, K.z)[0] < 2.1) { vkS.goal = null; const [, dx, dz] = Wreck.gap(q.o, K.x, K.z); attack({ x: K.x + dx, z: K.z + dz }); return; } if (q) vkSend(q); else if (g) { if (G.room && g.z > G.room.D / 2 - .3 && Math.abs(g.x) < 2) { g.x = 0; g.z = G.room.D / 2 + 1; g.out = 1; } vkSend({ k: 'spot', ...g }); }
}
function vkWalk(dt) { /* each moment on the way to where the wand sent him */
  const g = vkS.goal; if (!g) return; if (G.mode !== 'play' || G.fade || g.place !== undefined && g.place !== G.room) { vkS.goal = null; In.x = In.z = 0; return; } g.place = G.room; g.t += dt; const o = g.o; if (g.k === 'foe' || g.k === 'kid') { if (g.k === 'foe' ? !o.standing : ['gone', 'grab'].includes(o.st)) { vkS.goal = null; In.x = In.z = 0; return; } if (Math.hypot(o.x - g.x, o.z - g.z) > 1) { g.x = o.x; g.z = o.z; g.r = vkRoute(g.x, g.z); } }
  const d = Math.hypot(g.x - K.x, g.z - K.z), gap = g.k === 'thing' ? Wreck.gap(o, K.x, K.z)[0] : d, near_ = { foe: 4.2, kid: 2.4, thing: 1.7, door: .3, spot: g.out ? .1 : .4 }[g.k]; if (gap < near_ || g.t > 14) { vkS.goal = null; In.x = In.z = 0; if (g.t <= 14) { if (g.k === 'foe') attack(o); else if (g.k === 'kid') grab(); else if (g.k === 'thing' && Wreck.live(o)) { const [, dx, dz] = Wreck.gap(o, K.x, K.z); attack({ x: K.x + dx, z: K.z + dz }); } } return; }
  let v = d > 1.1 && g.r ? vkSteer(g.r) : null; if (!v || (g.out && K.z > G.room.D / 2 - 1.2 && Math.abs(K.x) < 1)) v = [(g.x - K.x) / d, (g.z - K.z) / d]; const f = g.out || g.k === 'door' ? 1 : clamp(d / 1.2, .35, 1); In.x = v[0] * f; In.z = v[1] * f;
}

function vkDraw(real) { /* what the flat page's draw() did, without the last pass */
  moveCamera(real); if (!G.room) { const z = -cam.v / SP; snowF[0].material.uniforms.uC.value.set(cam.x, 11, z); } const px = VR.eyeH || vkS.eye; for (const m of [...snowF, twinkles.m]) m.material.uniforms.uPx.value = px;
  for (const [p, o, r] of Bodies.pend.splice(0, 3)) Bodies.stamp(p, o, r); Bodies.flush(); Stage.body(); Bits.draw(); vkFigures(); VkBreath.step(Math.min(real, .05)); Stamps.flush(G.surf); const w = (2 * cam.hw + 5) * (VR.im ? 1.5 : 1); blobs.draw(cam.x, -cam.v / SP, w, Math.max(w * .8, 2 * cam.hv / SP + 5));
}
/* the red bauble: the next lit house, the way out, or a child who hides */
const vkNext = V(); let vkHasNext = false;
function vkGuide() {
  vkHasNext = false; if (G.mode !== 'play') return; if (G.room) { const l = G.room.kids.filter(k => k.st !== 'gone' && k.st !== 'grab'); if (!l.length) { vkNext.set(0, .5, G.room.D / 2 + .9); vkHasNext = true; } else if (G.roomT > 5 && !(vkFirst.on ? VkC.aim || VkC.st : reachable()) && !K.atk) { const q = l.sort((a, b) => Math.hypot(a.x - K.x, a.z - K.z) - Math.hypot(b.x - K.x, b.z - K.z))[0]; if (q.st === 'hid') { vkNext.set(q.x, 1.15, q.z); vkHasNext = true; } } }
  else { let b = 1e9; for (const h of village.houses) if (!h.cleared) { const d = Math.hypot(h.at[0] - K.x, h.at[1] - K.z); if (d < b) { b = d; vkNext.set(h.at[0], 1.4, h.at[1]); vkHasNext = true; } } }
}
const vkHud = { kids: 0, total: 17, hp: 100, t: 0, say: null, hint: '', mode: 'title', room: -1, next: null, act: 'Strike', act2: null, end: null, kills: 0 };
const VkSides = ['village', ...Array.from({ length: 8 }, (_, i) => 'room' + i)];
const vkText = id => { const e = $(id); return e ? e.textContent : ''; };
/* what the player's own eyes and hands need. Filled by the files in _vr/src/kn/, used by 13_view.js */
const vkFirst = { early: [] };
/* @parts */
return {
  id: 'kn', title: 'Krampusnacht', first: vkFirst, get bits() { return Bits.all; }, G, K, In, U, Snd, Wreck, Stage, village, rooms, VkWorld, vkS, get foes() { return foes; }, get loose() { return loose; }, get scn() { return scene; }, get kr() { return kr; },
  test: { eval: c => VR.q.get('hold') ? eval(c) : 0, run(n, dt = 1 / 45) { for (let i = 0; i < n; i++) guard(() => step(dt)); } },
  async load(tell) {
    const names = ['village', ...Array.from({ length: 8 }, (_, i) => 'room' + i)], tick0 = Files.tick; Files.tick = function () { tick0.call(this); tell && tell(Math.min(.8, this.done / Math.max(40, this.total) * .8)); }; const shapes = names.map(n => VkWorld.get(n)); shapes.push(VkWorld.img('leaf.webp'), VkWorld.img('peaks.webp'), ...VkSides.flatMap(n => [VkWorld.img(n + '_s.webp'), VkWorld.img(n + '_sl.webp'), VkWorld.img(n + '_k.webp')])); shapes.forEach(p => p.catch(() => { }));
    await boot(); if (!G.ready) throw new Error($('loadmsg').textContent || 'Krampusnacht did not start'); await Promise.all(shapes); const rest = () => new Promise(ok => setTimeout(ok, 0)), pics = [VkWorld.leaf.value = vkTex(VkWorld.pics['leaf.webp'], { mip: 1 }), VkSky.peaks.value = vkTex(VkWorld.pics['peaks.webp'], { mip: 1 })];
    for (const [i, p] of [village, ...rooms].entries()) { const n = names[i]; p.side = ['_s', '_sl', '_k'].map(k => VkWorld.pics[n + k + '.webp']); if (p.tex) for (const t of p.tex) if (t) t.dispose(); p.tex = vkTexs(p); pics.push(...p.tex.filter(t => t)); VkWorld.build(p, n); for (const t of [p.lutT, p.darkT]) renderer.initTexture(t); Bodies.target(p); Stamps.flush(p.surf); VkRest.of(p); tell && tell(.82 + .008 * i); await rest(); }
    await vkFill(pics, f => tell && tell(.89 + .08 * f)); await vkPrepare(f => tell && tell(.97 + .03 * f)); VkWorld.pics = {}; Stage.open(Stage.cur); if (VR.still) VR.still(scene); else scene.matrixAutoUpdate = false; vkS.ready = 1; tell && tell(1);
  },
  start(fresh) { vkS.end = null; vkS.goal = null; if (!fresh && G.mode === 'pause') { pause(); return; } if (G.mode !== 'title') { $('end').hidden = $('pause').hidden = true; if (Snd.ctx) Snd.ctx.resume(); G.mode = 'title'; } begin0(); },
  step(dt) {
    if (!vkS.ready || G.mode === 'pause') return; const real = Math.min(dt, .1); vkWalk(real); if (In.atk && !K.atk && G.mode === 'play' && !vkS.goal) attack(null); const n = real > .036 ? Math.min(3, Math.ceil(real / .034)) : 1; for (let i = 0; i < n; i++) guard(() => step(real / n)); guard(() => vkDraw(real));
    if (vkS.sayT > 0 && (vkS.sayT -= real) <= 0) vkS.say = null; if (vkS.hintT > 0 && (vkS.hintT -= real) <= 0) vkS.hint = ''; if (G.mode === 'play' && !G.seen.grab && vkS.hintT <= 0 && (vkFirst.on ? VkC.aim : reachable())) hint('Squeeze the grip to put the child in the sack'); vkGuide();
  },
  /* every kind of thing that can ever be drawn stands there once, before play: a fight, thrown pieces, the fallen, the great tree on its way down */
  warm() {
    const o = {}, see = () => { this.view(o); vkDraw(.016); this.view(o); for (const m of Bits.all) m.count = Math.max(1, m.count); vkStars.count = Math.max(1, vkStars.count); };
    return [
      { go: () => { place(null); K.x = 0; K.z = 3; G.snap = 1; const F = ['fork', 'torch', 'axe'].map((k, i) => new Foe(k, i * 1.4 - 1.4, 1)); for (const k of [0, 1, 2, 3]) Bits.burst(k, V(0, 1, 3), V(0, 1, 0), 3, 1, 1, .05); { const q = new Body(0).root; q.position.set(1, 1, 3); scene.add(q); hang(q, 0, V(), V()); } Bodies.stamp(village, new Body(1).root, 1.5); Stamps.add(G.surf, 0, 3, 1, 1, 0, 3, .5); wallMark(0, 1, 3, .5); for (const t of trails) for (let i = 0; i < 4; i++) t.step(.001, 1, V(i * .1, 1, 3), V(i * .1, 1.5, 3)); for (let i = 0; i < 3; i++) step(.016); see(); }, extra: () => vkFirst.early.flatMap(f => f('out') || []) },
      { go: () => { place(rooms[0]); K.x = 0; K.z = 3; G.snap = 1; Bodies.stamp(rooms[0], new Body(2).root, 1.5); Stamps.add(G.surf, 0, 2, 1, 1, 0, 3, .5); wallMark(0, 1, 2, .5); step(.016); see(); }, extra: () => vkFirst.early.flatMap(f => f('in') || []) },
      { last: 1, go: () => { reset(); G.mode = 'title'; populate(); G.snap = 1; vkS.end = null; vkS.goal = null; vkS.say = null; vkS.hint = ''; step(.016); see(); } }
    ];
  },
  scene: () => scene, sun: () => Stage.sun, sky: () => VkSky.mat || VkSky.make(),
  view(o) {
    o.s = 2 * cam.hv / SP; const s = vkS.calm || CALM ? 0 : G.trauma * G.trauma, t = performance.now() * .001; o.x = cam.x + Math.sin(t * 71) * s * .09; o.z = -cam.v / SP + Math.sin(t * 83 + 2) * s * .07; o.y = 0; o.yaw = 0; o.dim = G.fade ? (G.fade.t < .26 ? G.fade.t / .26 : clamp(1 - (G.fade.t - .3) / .26)) : 0; if (vkS.place !== Stage.cur) { vkS.place = Stage.cur; o.snap = 1; } { const s_ = Math.max(o.s, VR.S || 0); VkWorld.cull({ x: o.x, z: o.z, s: s_ }); VkGlow.cull(o.x, o.z, s_); }
    Stage.u.uWin.value.set(o.x, o.z, VR.im ? 400 : Math.max(o.s, VR.S || 0)); vkTopple(); Stage.u.uFront.value = VR.im ? 1e4 : o.z + .5 * Math.max(o.s, VR.S || 0); VkSky.step(); if (VR.u) VR.u.vrHero.value.w = 0;
  },
  input(i) {
    if (G.mode !== 'play') { In.x = In.z = In.atk = 0; vkS.goal = null; return; } const m = Math.hypot(i.mx, i.mz); if (m > .05) { In.x = i.mx; In.z = i.mz; vkS.goal = null; } else if (!vkS.goal) In.x = In.z = 0;
    if (i.ray && m < .1) { if (VR.frameN % 3 === 0) vkOver = !!vkPick(i.ray); i.on = vkOver; } if (i.pick && i.ray) vkTap(i.ray, i.spot); else if (i.act) { vkS.goal = null; attack(null); } else if (i.actHeld && i.ray && m < .05 && (vkS.goal === null || vkS.goal.k === 'spot') && !K.atk) { const g = i.spot ? { x: i.spot.x, z: i.spot.z } : vkGround(i.ray); vkS.held = (vkS.held || 0) + 1; if (g && vkS.held % 9 === 0 && Math.hypot(g.x - K.x, g.z - K.z) > .8) vkSend({ k: 'spot', ...g }); } if (!i.actHeld) vkS.held = 0;
    if (i.act2) { vkS.goal = null; grab(); } In.atk = i.actHeld && (!i.ray || m >= .1) && !vkS.goal ? 1 : 0;
  },
  hud() {
    const h = vkHud; h.kids = G.kids; h.total = KIDS_TOTAL; h.hp = G.hp; h.t = clamp(G.t / NIGHT); h.say = vkS.say; h.hint = vkS.hint; h.mode = G.mode; h.room = G.room ? G.room.idx : -1; h.next = vkHasNext ? vkNext : null; h.kills = G.kills; const k = G.mode === 'play' ? vkFirst.on ? VkC.aim : reachable() : null; h.act = 'Strike'; h.act2 = k && !K.atk ? vkFirst.on ? 'Throw the chain' : 'Into the sack' : null; h.mob = G.mob || 0; h.dawn = G.dawn; h.hurt = G.hurt;
    h.end = G.mode === 'end' ? h.end || { kind: vkS.end, title: vkText('eTitle'), lines: [vkText('eText'), `${G.kids} of ${KIDS_TOTAL} children taken`, `${G.kills} villagers felled, ${G.smashed || 0} things smashed`], time: vkText('eTime') } : null; return h;
  },
  pause(on) { if ((G.mode === 'pause') !== on && (G.mode === 'play' || G.mode === 'pause')) pause(); }, sound(on) { if (on !== undefined && Snd.on !== on) sound(); return Snd.on; }, gentle(on) { if (on !== undefined) vkS.calm = !!on; return vkS.calm || CALM; }, quit() { quit(); if (Snd.ctx) Snd.ctx.suspend(); },
};
