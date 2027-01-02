/* can this creature hurt the other player? A dummy stands on the open road 2.2, 5 and 10 m before it; every power once, claws too; counts what reaches it */
const A = WD.me, V3 = THREE.Vector3, K = WD.in.keys, clampd = v => Math.round(v * 100) / 100; const tick = n => { for (let i = 0; i < n; i++) { window.SINCE = performance.now(); WD.sim(1 / 72); window.BEAT++; } };
const hand = i => ({ i, on: false, p: new V3(), q: new THREE.Quaternion(), v: new V3(), last: new V3(), lv: new V3(), rd: new V3(0, 0, -1), grip: 0, trig: 0, g: false, t: false, held: null, play: null });
const R = { as: 'mothman', s: 1.17, H: 2.4, eye: new V3(), q: new THREE.Quaternion(), fwd: new V3(0, 0, -1), face: 0, yaw: 0, p: new V3(), v: new V3(), speed: 0, mode: 'walk', run: 0, shown: 0, air: 0, lean: 0, bank: 0, open: [0, 0], beat: [0, 0], hands: [hand(0), hand(1)], first: false, cam: new V3(), act: null, act_: { n: '', t: 0 }, life: 1, stare: 0, snap: [], seen: true, body: null, other: true };
let got = [], now = 0, t0 = 0; const H = WD.hitters.find(q => q.name === 'rival'), was = H.hit; H.hit = h => { const r = was(h); if (r) got.push([h.kind, h.power, (WD.U.uTime.value - t0)]); return r; };
let cast = []; if (WD.net && WD.net.cast) { const c = WD.net.cast; WD.net.cast = (n, ...a) => { cast.push(n); try { return c(n, ...a); } catch (e) { } }; }
const X0 = WD.me.p.x, Z0 = WD.me.p.z, F0 = WD.me.face; const put = D => { WD.rival = R; WD.place_(X0, Z0, 0); A.charge = 1; const f = F0; R.p.set(X0 - Math.sin(f) * D, 0, Z0 - Math.cos(f) * D); R.p.y = WD.touch.floor(R.p.x, R.p.z, 3).y; R.eye.set(R.p.x, R.p.y + 2.2, R.p.z); R.face = f + Math.PI; R.fwd.set(Math.sin(f), 0, Math.cos(f)); WD.you.yaw = Math.atan2(-(R.p.x - X0), -(R.p.z - Z0)); WD.you.pitch = -.04; };
const out = {}; const run = (name, D, f, after) => { window.WHAT = name + ' ' + D; put(D); tick(40); A.charge = 1; got = []; cast = []; t0 = WD.U.uTime.value; f(); tick(after); const p = got.reduce((s, g) => s + g[1], 0); (out[name] = out[name] || []).push(D + 'm: ' + (got.length ? got.length + ' hits, power ' + clampd(p) + ', first after ' + clampd(got[0][2]) + ' s (' + [...new Set(got.map(g => g[0]))].join(',') + ')' : cast.length ? 'no blow, tells: ' + [...new Set(cast)].join(',') : 'nothing')); };
for (const D of [2.2, 5, 10]) {
  if (D < 5) run('claws', clampd(.6 + 1.0 * A.s), () => { for (let k = 0; k < 4; k++) { K.Digit1 = 1; tick(3); K.Digit1 = 0; tick(18); K.Digit2 = 1; tick(3); K.Digit2 = 0; tick(18); } }, 20);
  run('first', D, () => { K.KeyR = 1; tick(90); K.KeyR = 0; }, 160); tick(150);
  run('second', D, () => { K.KeyF = 1; tick(50); K.KeyF = 0; }, 200); tick(150);
  run('second held, going forward', D, () => { K.KeyF = 1; K.KeyW = 1; tick(200); K.KeyF = 0; K.KeyW = 0; }, 120); tick(150);
  run('last', D, () => { K.KeyB = 1; tick(4); K.KeyB = 0; }, 900); tick(500);
  await new Promise(q => setTimeout(q, 0)); }
for (const k in out) console.log('FOE', A.as, k, '|', out[k].join(' | ')); console.log('FAULTS', WD.faults.length, WD.faults.slice(0, 3).join(' + ').slice(0, 300)); return 1;
